// Math Fight: máy chủ không cần cài thêm gì (Node 18+). TV mở /tv, học sinh mở /play trên điện thoại cùng Wi-Fi.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readJson, writeJson } from './store.js';
import { createStats } from './stats.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const PORT = Number(process.env.PORT) || 3000;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.csv': 'text/csv; charset=utf-8', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const AVATAR_COUNT = 8; // số nhân vật trong public/fighter.js
const READY_MS = 3200, HIT_MS = 2300, MISS_MS = 2300;

const DATA_DIR = process.env.MATHFIGHT_DATA || path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const SETS_FILE = path.join(DATA_DIR, 'sets.json'), SETS_BACKUP = path.join(DATA_DIR, 'sets.backup.json');
const stats = createStats(path.join(DATA_DIR, 'stats.json'));
const SAMPLE = {
  id: 'mau-tieng-anh', name: 'Mẫu: Tiếng Anh cơ bản', seconds: 20,
  questions: [
    ['What color is the sky on a sunny day?', ['Blue', 'Green', 'Red', 'Black'], 0], ['"Dog" is a/an ...', ['animal', 'fruit', 'color', 'city'], 0],
    ['Choose the correct word: She ___ a student.', ['is', 'are', 'am', 'be'], 0], ['What is the plural of "child"?', ['childs', 'children', 'childes', 'child'], 1],
    ['I ___ breakfast every morning.', ['eats', 'eating', 'eat', 'eaten'], 2], ['Opposite of "hot" is ...', ['warm', 'cold', 'big', 'fast'], 1],
    ['How do you say "Xin chào" in English?', ['Goodbye', 'Thanks', 'Hello', 'Sorry'], 2], ['Which one is a fruit?', ['Carrot', 'Apple', 'Potato', 'Rice'], 1],
    ['They ___ playing football now.', ['is', 'am', 'are', 'be'], 2], ['"Big" means ...', ['nhỏ', 'lớn', 'nhanh', 'chậm'], 1],
  ].map(([q, options, answer]) => ({ q, options, answer })),
};
const cleanText = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
/** Làm sạch một bộ câu hỏi từ trình soạn. Trả về null nếu không dùng được. */
export function cleanSet(raw) {
  const name = cleanText(raw?.name, 60);
  const questions = (Array.isArray(raw?.questions) ? raw.questions : []).slice(0, 300).map((x) => {
    const q = cleanText(x?.q, 220);
    if (x?.kind === 'num') { // câu nhập số: học sinh gõ đáp án
      const n = Number(String(x.num ?? '').trim().replace(',', '.'));
      return q && String(x.num ?? '').trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 999999999 ? { q, kind: 'num', num: n } : null;
    }
    const options = (Array.isArray(x?.options) ? x.options : []).slice(0, 4).map((o) => cleanText(o, 80));
    const answer = Math.round(Number(x?.answer));
    if (!q || options.length !== 4 || !options.every(Boolean) || new Set(options.map((o) => o.toLowerCase())).size !== 4 || !(answer >= 0 && answer <= 3)) return null;
    return { q, options, answer };
  }).filter(Boolean);
  if (!name || !questions.length) return null;
  const seconds = Math.min(90, Math.max(5, Math.round(Number(raw?.seconds)) || 20));
  return { id: cleanText(raw?.id, 40).replace(/[^a-z0-9-]/gi, '') || crypto.randomUUID().slice(0, 8), name, seconds, questions };
}
const readSets = () => readJson(SETS_FILE, (d) => Array.isArray(d?.sets), SETS_BACKUP)?.sets ?? [SAMPLE];
const writeSets = (sets) => writeJson(SETS_FILE, { sets }, { backup: SETS_BACKUP, indent: 1 });

const rooms = new Map();
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (l) => l[Math.floor(Math.random() * l.length)];
/** Xáo trộn đều (Fisher–Yates), không sửa mảng gốc. */
export function shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export const DEFAULTS = { src: 'math', op: 'mul', level: 2, total: 10, seconds: 15, wrong: 'lock', bot: 0 };
// Máy chơi cùng: tỉ lệ đúng và thời điểm trả lời (tỉ lệ của thời gian mỗi câu).
const BOT = { 1: { acc: 0.55, from: 0.55, to: 0.95 }, 2: { acc: 0.75, from: 0.3, to: 0.7 }, 3: { acc: 0.92, from: 0.12, to: 0.4 } };

function clampSettings(s = {}) {
  const num = (v, lo, hi, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const src = s.src && s.src !== 'math' && readSets().some((x) => x.id === s.src) ? String(s.src) : 'math';
  return {
    src,
    op: ['add', 'sub', 'mul', 'div', 'mix'].includes(s.op) ? s.op : DEFAULTS.op,
    level: num(s.level, 1, 3, DEFAULTS.level),
    total: num(s.total, 3, 40, DEFAULTS.total),
    seconds: num(s.seconds, 5, 90, DEFAULTS.seconds),
    wrong: ['lock', 'hurt', 'foe'].includes(s.wrong) ? s.wrong : DEFAULTS.wrong,
    bot: [0, 1, 2, 3].includes(Number(s.bot)) ? Number(s.bot) : 0,
  };
}

/** Một câu hỏi: { text, answer }. Phép trừ không âm, phép chia chia hết. */
export function makeQuestion(op, level) {
  if (op === 'mix') op = pick(['add', 'sub', 'mul', 'div']);
  const range = { 1: [1, 10], 2: [10, 50], 3: [20, 99] }[level];
  const mulMax = { 1: 5, 2: 9, 3: 12 }[level];
  if (op === 'add') { const a = rnd(...range), b = rnd(...range); return { text: `${a} + ${b}`, answer: a + b }; }
  if (op === 'sub') { let a = rnd(...range), b = rnd(...range); if (b > a) [a, b] = [b, a]; return { text: `${a} − ${b}`, answer: a - b }; }
  const a = rnd(2, mulMax), b = rnd(level === 3 ? 2 : 1, level === 3 ? 12 : 10);
  if (op === 'mul') return { text: `${a} × ${b}`, answer: a * b };
  return { text: `${a * b} ÷ ${a}`, answer: b };
}

/** want: { code, hostKey } của tivi, để mở lại đúng mã phòng cũ sau khi máy chủ khởi động lại. */
function newRoom(want = {}) {
  let code = String(want.code || ''), hostKey = String(want.hostKey || '');
  if (!/^[A-Z]{4}$/.test(code) || !/^[0-9a-f-]{36}$/.test(hostKey) || rooms.has(code)) {
    hostKey = crypto.randomUUID();
    do { code = Array.from({ length: 4 }, () => pick([...'ABCDEFGHJKLMNPQRSTUVWXYZ'])).join(''); } while (rooms.has(code));
  }
  const room = { code, hostKey, settings: { ...DEFAULTS }, players: [], clients: new Set(), phase: 'lobby',
    qIndex: 0, q: null, deadline: 0, readyUntil: 0, event: { id: 0 }, result: null, timer: null, botTimer: null, seen: new Set(), wrongBy: new Set(), touched: Date.now() };
  rooms.set(code, room);
  return room;
}

const damageFor = (total) => Math.ceil(100 / Math.ceil(total / 2));

/** you: vị trí của người nhận trong phòng (-1 = không còn trong phòng). Vị trí có thể đổi khi người khác rời phòng. */
function snapshot(room, pid = '') {
  const open = room.phase === 'question';
  return {
    code: room.code, you: room.players.findIndex((p) => p.id === pid), phase: room.phase, settings: room.settings, serverNow: Date.now(),
    qIndex: room.qIndex, total: room.settings.total, damage: damageFor(room.settings.total),
    question: room.q?.text ?? null, kind: room.q?.kind ?? 'num', options: room.q?.options ?? null, plain: !!room.q?.plain, answer: room.q && !open ? room.q.answer : null,
    deadline: room.deadline, readyUntil: room.readyUntil, event: room.event, result: room.result,
    players: room.players.map((p) => ({ name: p.name, avatar: p.avatar || 0, hp: p.hp, score: p.score, combo: p.combo, connected: p.connected, lockUntil: p.lockUntil, bot: !!p.bot })),
  };
}

function push(room) {
  room.touched = Date.now();
  for (const c of room.clients) c.res.write(`data: ${JSON.stringify(snapshot(room, c.pid))}\n\n`);
}

function later(room, ms, fn) { clearTimeout(room.timer); clearTimeout(room.botTimer); room.timer = setTimeout(fn, ms); }

/** Bật/tắt "máy" làm người chơi 2 theo cài đặt: chỉ khi có đúng 1 người thật. */
function ensureBot(room) {
  const humans = room.players.filter((p) => !p.bot);
  room.players = room.players.filter((p) => !p.bot || (room.settings.bot > 0 && humans.length === 1));
  if (room.settings.bot > 0 && humans.length === 1 && !room.players.some((p) => p.bot)) {
    const avatar = pick(Array.from({ length: AVATAR_COUNT }, (_, i) => i).filter((i) => i !== humans[0].avatar));
    room.players.push({ id: 'bot-' + crypto.randomUUID(), bot: true, name: 'MÁY', avatar, hp: 100, score: 0, combo: 0, connected: true, lockUntil: 0 });
  }
}

/** Lên lịch cho máy trả lời câu hiện tại (có thể sai, nếu sai thì thử lại sau khi hết khóa). */
function planBot(room, retry = false) {
  const slot = room.players.findIndex((p) => p.bot); if (slot < 0 || room.phase !== 'question') return;
  const L = BOT[room.settings.bot] || BOT[2], tok = room.qIndex, secs = room.settings.seconds * 1000;
  const wait = (L.from + Math.random() * (L.to - L.from)) * secs * (retry ? 0.6 : 1) + (retry ? 2300 : 600);
  clearTimeout(room.botTimer);
  room.botTimer = setTimeout(() => {
    if (room.phase !== 'question' || room.qIndex !== tok) return;
    const q = room.q, ok = Math.random() < L.acc;
    let value = q.answer;
    if (!ok) {
      if (q.kind === 'choice') value = pick([0, 1, 2, 3].filter((i) => i !== q.answer));
      else { const d = pick([-10, -2, -1, 1, 2, 10]); value = q.answer + d < 0 ? q.answer + Math.abs(d) : q.answer + d; }
    }
    const r = answer(room, slot, value);
    if (r.ok && !r.correct && room.phase === 'question') planBot(room, true);
  }, Math.max(400, wait));
}

/** Chuẩn bị bộ câu hỏi cho trận: xáo trộn câu và đáp án. */
function buildDeck(room) {
  const set = room.settings.src === 'math' ? null : readSets().find((x) => x.id === room.settings.src);
  if (!set) { room.deck = null; return; }
  const order = shuffle(set.questions.map((_, i) => i));
  room.deck = order.map((i) => {
    const x = set.questions[i], ref = { set: set.id, name: set.name, q: x.q, a: x.kind === 'num' ? String(x.num) : x.options[x.answer] };
    if (x.kind === 'num') return { kind: 'num', plain: true, text: x.q, answer: x.num, ref };
    const opts0 = x.options.map((text, k) => ({ text, ok: k === x.answer })).filter((o) => o.text);
    const opts = shuffle(opts0);
    return { kind: 'choice', text: x.q, options: opts.map((o) => o.text), answer: opts.findIndex((o) => o.ok), ref };
  });
  room.settings = { ...room.settings, total: Math.min(room.settings.total, room.deck.length), seconds: room.settings.seconds };
}

function startGame(room) {
  buildDeck(room);
  room.players.forEach((p) => Object.assign(p, { hp: 100, score: 0, combo: 0, lockUntil: 0 }));
  room.qIndex = 0; room.q = null; room.result = null; room.seen = new Set();
  room.phase = 'ready'; room.readyUntil = Date.now() + READY_MS; room.deadline = 0;
  room.event = { id: room.event.id + 1, type: 'ready' };
  push(room);
  later(room, READY_MS, () => nextQuestion(room));
}

function nextQuestion(room) {
  const { op, level, seconds, total } = room.settings;
  if (room.qIndex >= total) return finish(room);
  let q, tries = 0;
  if (room.deck) q = room.deck[room.qIndex];
  else { do { q = { kind: 'num', ...makeQuestion(op, level) }; } while (room.seen.has(q.text) && ++tries < 20); q.ref = { set: 'math', name: 'Toán tự động', q: q.text, a: String(q.answer) }; }
  room.seen.add(q.text); room.wrongBy = new Set(); stats.record(q.ref, 'asked');
  room.q = q; room.qIndex += 1; room.phase = 'question';
  room.deadline = Date.now() + seconds * 1000;
  room.players.forEach((p) => { p.lockUntil = 0; });
  push(room);
  later(room, seconds * 1000 + 50, () => timeUp(room));
  planBot(room);
}

function timeUp(room) {
  if (room.phase !== 'question') return;
  room.phase = 'miss'; stats.record(room.q.ref, 'miss');
  room.players.forEach((p) => { p.combo = 0; });
  room.event = { id: room.event.id + 1, type: 'miss' };
  push(room);
  later(room, MISS_MS, () => nextQuestion(room));
}

function finish(room) {
  const [a, b] = room.players;
  const ko = a.hp <= 0 || b.hp <= 0;
  const winner = a.hp === b.hp ? null : a.hp > b.hp ? 0 : 1;
  clearTimeout(room.botTimer); room.phase = 'over'; room.deadline = 0;
  room.result = { winner, ko };
  room.event = { id: room.event.id + 1, type: 'over' };
  push(room);
}

/** slot ra đòn trúng đối thủ. reason: 'right' (trả lời đúng trước) hoặc 'wrong' (đối thủ chọn sai và bị phản đòn). */
function strike(room, slot, reason) {
  clearTimeout(room.timer);
  const p = room.players[slot], foe = room.players[1 - slot];
  const damage = damageFor(room.settings.total);
  if (reason === 'right') { p.score += 1; p.combo += 1; }
  foe.combo = 0;
  foe.hp = Math.max(0, foe.hp - damage);
  room.phase = 'hit';
  room.event = { id: room.event.id + 1, type: 'hit', reason, slot, damage, special: reason === 'right' && p.combo >= 3 && p.combo % 3 === 0, ko: foe.hp <= 0 };
  push(room);
  later(room, HIT_MS + (room.event.ko ? 900 : 0), () => (foe.hp <= 0 ? finish(room) : nextQuestion(room)));
}

function answer(room, slot, value) {
  const p = room.players[slot];
  const now = Date.now();
  if (room.phase !== 'question' || now > room.deadline || now < p.lockUntil) return { ok: false };
  if (value === '' || value == null || Number(value) !== room.q.answer) {
    p.combo = 0;
    if (!p.bot && !room.wrongBy.has(slot)) { // mỗi bạn chỉ tính sai 1 lần cho 1 câu
      room.wrongBy.add(slot);
      stats.record(room.q.ref, 'wrong', cleanText(room.q.kind === 'choice' ? room.q.options[value] : value, 80));
    }
    const rule = room.settings.wrong;
    if (rule === 'foe') { strike(room, 1 - slot, 'wrong'); return { ok: true, correct: false, rule }; }
    p.lockUntil = now + (room.q.kind === 'choice' ? 2000 : 1500);
    let lost = 0;
    if (rule === 'hurt') { // tự làm đau mình nửa đòn, nhưng không tự hạ gục mình (còn tối thiểu 1 HP)
      lost = Math.min(Math.max(1, Math.round(damageFor(room.settings.total) / 2)), Math.max(0, p.hp - 1));
      p.hp -= lost;
      room.event = { id: room.event.id + 1, type: 'self', slot, damage: lost };
    }
    push(room);
    return { ok: true, correct: false, rule, lost };
  }
  if (!p.bot) stats.record(room.q.ref, 'right');
  strike(room, slot, 'right');
  return { ok: true, correct: true };
}

// ---------- HTTP ----------
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const body = (req) => new Promise((ok) => { let s = ''; req.on('data', (c) => { s += c; if (s.length > 2e6) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { ok({}); } }); });

/** Địa chỉ mạng nội bộ, Wi-Fi/dây thật đứng trước, card mạng ảo (VirtualBox, WSL, VPN…) đứng sau. */
function lanIps() {
  const virtual = /virtual|vethernet|vmware|vmnet|vbox|wsl|docker|hyper-v|tailscale|zerotier|hamachi|radmin|vpn|tun|tap|bluetooth/i;
  const rank = ({ name, address }) => (virtual.test(name) ? 10 : 0) + (address.startsWith('169.254.') ? 20 : address.startsWith('192.168.') ? 0 : 1);
  return Object.entries(os.networkInterfaces()).flatMap(([name, l]) => (l || []).filter((i) => i.family === 'IPv4' && !i.internal).map((i) => ({ name, address: i.address })))
    .sort((a, b) => rank(a) - rank(b)).map((i) => i.address);
}

/** Chỉ đúng khi mở bằng localhost ngay trên máy chạy trò chơi, và không phải do trang web khác gọi hộ. */
function isLocalPc(req) {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i, { host = '', origin } = req.headers;
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) && local.test(host) && (!origin || origin === `http://${host}`);
}

const TEACHER_PW = (process.env.TEACHER_PASSWORD || '').trim();
const TOKEN = TEACHER_PW ? crypto.createHmac('sha256', TEACHER_PW).update('math-fight-teacher').digest('hex') : '';
const sameStr = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const cookieOf = (req, k) => (req.headers.cookie || '').split(/;\s*/).map((c) => c.split('=')).find((c) => c[0] === k)?.[1] || '';
/** Giáo viên: máy chạy game (localhost), hoặc đã đăng nhập bằng mật khẩu khi chạy online (đặt biến TEACHER_PASSWORD). */
function isTeacherPc(req) {
  if (isLocalPc(req)) return true;
  if (!TOKEN) return false;
  const { host = '', origin } = req.headers;
  if (origin && new URL(origin).host !== host) return false;
  return sameStr(cookieOf(req, 'mf_t'), TOKEN);
}
const LOGIN_PAGE = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Giáo viên đăng nhập</title><body style="font-family:system-ui;max-width:360px;margin:15vh auto;padding:16px"><h2>Dành cho giáo viên</h2><input id=p type=password placeholder="Mật khẩu" autofocus style="width:100%;padding:12px;font-size:18px;box-sizing:border-box"><button id=b style="margin-top:10px;padding:12px 20px;font-size:18px">Vào</button><p id=m style="color:#c00"></p><script>const go=async()=>{const r=await fetch("/api/login",{method:"POST",body:JSON.stringify({password:p.value})});if(r.ok)location.reload();else{const j=await r.json().catch(()=>({}));m.textContent=j.error||"Không đăng nhập được."}};b.onclick=go;p.onkeydown=e=>{if(e.key==="Enter")go()}</script>';
let loginFails = 0, loginReset = 0;
const TEACHER_ONLY = 'Chỉ mở được trên chính máy chạy trò chơi (máy nối tivi), bằng địa chỉ localhost.';

async function api(req, res, url) {
  const route = url.pathname.slice(5);
  if (route === 'login') {
    if (!TOKEN) return send(res, 404, { error: 'Chưa bật đăng nhập giáo viên.' });
    if (Date.now() > loginReset) { loginFails = 0; loginReset = Date.now() + 600e3; }
    if (loginFails >= 10) return send(res, 429, { error: 'Thử quá nhiều lần, đợi vài phút.' });
    const b = await body(req);
    if (typeof b.password !== 'string' || !sameStr(crypto.createHmac('sha256', b.password.trim()).update('math-fight-teacher').digest('hex'), TOKEN)) { loginFails++; return send(res, 403, { error: 'Sai mật khẩu.' }); }
    res.setHeader('Set-Cookie', `mf_t=${TOKEN}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`);
    return send(res, 200, { ok: true });
  }
  if (route === 'info') return send(res, 200, { ips: lanIps(), port: PORT });
  if (route === 'events') {
    const room = rooms.get((url.searchParams.get('code') || '').toUpperCase());
    if (!room) return send(res, 404, { error: 'Không có phòng này.' });
    const pid = url.searchParams.get('pid') || '';
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    const client = { res, pid };
    room.clients.add(client);
    const player = room.players.find((p) => p.id === pid);
    if (player) { player.connected = true; push(room); } else res.write(`data: ${JSON.stringify(snapshot(room, pid))}\n\n`);
    const beat = setInterval(() => res.write(': ping\n\n'), 15000);
    req.on('close', () => {
      clearInterval(beat); room.clients.delete(client);
      if (player && ![...room.clients].some((c) => c.pid === pid)) { player.connected = false; push(room); }
    });
    return;
  }
  if (route === 'sets') return send(res, 200, readSets().map((s) => ({ id: s.id, name: s.name, count: s.questions.length, seconds: s.seconds })));
  // Từ đây có đáp án: học sinh không được xem.
  if ((route === 'set' || /^(sets|stats)(\/|$)/.test(route)) && !isTeacherPc(req)) return send(res, 403, { error: TEACHER_ONLY });
  if (route === 'sets/export') { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="sets.json"', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify(readSets(), null, 1)); }
  if (route === 'set') { const s = readSets().find((x) => x.id === url.searchParams.get('id')); return s ? send(res, 200, s) : send(res, 404, { error: 'Không có bộ câu hỏi này.' }); }
  if (route === 'sets/save' || route === 'sets/delete') {
    const b = await body(req); const sets = readSets();
    if (route === 'sets/delete') { writeSets(sets.filter((x) => x.id !== b.id)); return send(res, 200, { ok: true }); }
    const set = cleanSet(b);
    if (!set) return send(res, 400, { error: 'Cần tên bộ câu hỏi và ít nhất 1 câu. Mỗi câu phải có đủ 4 đáp án khác nhau và 1 đáp án đúng.' });
    const i = sets.findIndex((x) => x.id === set.id);
    if (i >= 0) sets[i] = set; else sets.push(set);
    writeSets(sets); return send(res, 200, { ok: true, id: set.id });
  }
  if (route === 'stats') {
    const names = new Map(readSets().map((s) => [s.id, s.name]));
    return send(res, 200, stats.list().map((s) => ({ ...s, name: names.get(s.id) ?? (s.id === 'math' ? s.name : `${s.name} (đã xóa)`) })));
  }
  if (route === 'stats/reset' && req.method === 'POST') { stats.reset(String((await body(req)).id)); return send(res, 200, { ok: true }); }
  if (route === 'create') { const r = newRoom(req.method === 'POST' ? await body(req) : {}); return send(res, 200, { code: r.code, hostKey: r.hostKey }); }
  if (req.method !== 'POST') return send(res, 405, { error: 'POST' });
  const b = await body(req);
  const room = rooms.get(String(b.code || '').toUpperCase());
  if (!room) return send(res, 404, { error: 'Không tìm thấy phòng. Kiểm tra lại mã trên tivi.' });
  const host = b.hostKey === room.hostKey;

  if (route === 'resume') { // tải lại trang tivi / điện thoại: vào lại đúng phòng cũ
    const slot = room.players.findIndex((p) => p.id === b.pid);
    return host || slot >= 0 ? send(res, 200, { ok: true, slot }) : send(res, 404, { error: 'Bạn không còn trong phòng này.' });
  }
  if (route === 'leave') {
    if (room.phase !== 'lobby') return send(res, 409, { error: 'Đang trong trận, chưa rời phòng được.' });
    room.players = room.players.filter((p) => p.bot || p.id !== b.pid); ensureBot(room); push(room);
    return send(res, 200, { ok: true });
  }
  if (route === 'join') {
    const known = room.players.find((p) => p.id === b.pid);
    if (known) return send(res, 200, { pid: known.id, slot: room.players.indexOf(known) });
    if (room.phase !== 'lobby') return send(res, 409, { error: 'Trận đã bắt đầu rồi.' });
    if (room.players.length >= 2) return send(res, 409, { error: room.players.some((p) => p.bot) ? 'Phòng này đang chơi 1 người với máy.' : 'Phòng đã đủ 2 người.' });
    const name = String(b.name || '').trim().slice(0, 14) || `Bạn ${room.players.length + 1}`;
    const p = { id: crypto.randomUUID(), name, hp: 100, score: 0, combo: 0, connected: false, lockUntil: 0 };
    p.avatar = Math.min(AVATAR_COUNT - 1, Math.max(0, Math.round(Number(b.avatar)) || 0)); room.players.push(p); ensureBot(room); push(room);
    return send(res, 200, { pid: p.id, slot: room.players.indexOf(p) });
  }
  if (route === 'answer') {
    const slot = room.players.findIndex((p) => p.id === b.pid);
    if (slot < 0) return send(res, 403, { error: 'Bạn chưa vào phòng.' });
    return send(res, 200, answer(room, slot, b.value));
  }
  if (!host) return send(res, 403, { error: 'Chỉ màn hình tivi mới làm được việc này.' });
  if (route === 'settings' && room.phase === 'lobby') { room.settings = clampSettings(b.settings); ensureBot(room); push(room); return send(res, 200, { ok: true }); }
  if (route === 'start' && room.players.length === 2 && ['lobby', 'over'].includes(room.phase)) { startGame(room); return send(res, 200, { ok: true }); }
  if (route === 'lobby') { clearTimeout(room.timer); clearTimeout(room.botTimer); room.phase = 'lobby'; room.q = null; room.result = null; room.deadline = 0; room.players = b.kick ? [] : room.players.filter((p) => p.connected && !p.bot); ensureBot(room); push(room); return send(res, 200, { ok: true }); }
  return send(res, 400, { error: 'Lệnh không hợp lệ.' });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, res, url);
      let rel = url.pathname === '/' ? '/index.html' : url.pathname === '/teacher' ? '/editor.html' : url.pathname === '/stats' ? '/stats.html' : url.pathname === '/tv' ? '/tv.html' : url.pathname === '/play' ? '/play.html' : url.pathname;
      if ((rel === '/editor.html' || rel === '/stats.html') && !isTeacherPc(req)) {
        res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(TOKEN ? LOGIN_PAGE : '<meta charset=utf-8><p>' + TEACHER_ONLY);
      }
      const file = path.normalize(path.join(ROOT, rel));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    } catch (e) { send(res, 500, { error: String(e.message || e) }); }
  });
}

setInterval(() => { for (const [k, r] of rooms) if (!r.clients.size && Date.now() - r.touched > 6 * 3600e3) rooms.delete(k); }, 600e3).unref();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = createServer();
  server.on('error', (e) => {
    if (e.code !== 'EADDRINUSE') throw e;
    console.error(`\n  Cổng ${PORT} đang bận. Có thể Math Fight đã mở sẵn ở một cửa sổ đen khác.\n  Hãy dùng cửa sổ đó (http://localhost:${PORT}/tv), hoặc đóng nó rồi bấm lại START-GAME.bat.\n`);
    process.exit(1);
  });
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { stats.flush(); process.exit(0); });
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n  MATH FIGHT đang chạy.\n  Tivi / máy tính cô giáo:  http://localhost:${PORT}/tv`);
    for (const ip of lanIps()) console.log(`  Học sinh (điện thoại):    http://${ip}:${PORT}/play`);
    console.log('\n  Giữ cửa sổ này mở. Điện thoại phải cùng Wi-Fi.\n');
  });
}
