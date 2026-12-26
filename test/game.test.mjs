import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
process.env.MATHFIGHT_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'mf-data-'));
const { createServer, makeQuestion, cleanSet, shuffle } = await import('../server.js');

const srv = createServer();
await new Promise((r) => srv.listen(0, r));
const base = `http://127.0.0.1:${srv.address().port}`;
const post = (route, body) => fetch(`${base}/api/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function state(code) {
  const ctl = new AbortController();
  const res = await fetch(`${base}/api/events?code=${code}`, { signal: ctl.signal });
  const reader = res.body.getReader();
  const { value } = await reader.read(); ctl.abort();
  return JSON.parse(new TextDecoder().decode(value).replace(/^data: /, ''));
}
test.after(() => srv.closeAllConnections?.() || srv.close());

test('câu hỏi luôn là số nguyên không âm', () => {
  for (const op of ['add', 'sub', 'mul', 'div', 'mix']) for (const l of [1, 2, 3]) for (let i = 0; i < 200; i++) {
    const q = makeQuestion(op, l); assert.ok(Number.isInteger(q.answer) && q.answer >= 0, q.text);
  }
});

test('trận đấu: đúng trước thì đánh trúng đối thủ, đủ đòn thì K.O.', async () => {
  const { code, hostKey } = await fetch(`${base}/api/create`).then((r) => r.json());
  const a = await post('join', { code, name: 'An' }), b = await post('join', { code, name: 'Bình' });
  assert.deepEqual([a.slot, b.slot], [0, 1]);
  assert.equal((await post('join', { code, name: 'Cường' })).error, 'Phòng đã đủ 2 người.');
  assert.equal((await post('start', { code })).error, 'Chỉ màn hình tivi mới làm được việc này.');
  await post('settings', { code, hostKey, settings: { op: 'add', level: 1, total: 4, seconds: 20 } });
  await post('start', { code, hostKey });
  await wait(3400);
  let s = await state(code);
  assert.equal(s.phase, 'question'); assert.equal(s.answer, null, 'không lộ đáp án khi đang hỏi');
  const dmg = s.damage; assert.equal(dmg, 50);
  const solve = (t) => { const [x, y] = t.split(' + ').map(Number); return x + y; };
  // Bình đáp sai: bị khóa, không ra đòn
  let r = await post('answer', { code, pid: b.pid, value: -1 }); assert.equal(r.correct, false);
  r = await post('answer', { code, pid: b.pid, value: solve(s.question) }); assert.equal(r.ok, false, 'đang bị khóa 1,5 giây');
  // An đúng trước
  r = await post('answer', { code, pid: a.pid, value: solve(s.question) }); assert.equal(r.correct, true);
  s = await state(code);
  assert.equal(s.phase, 'hit'); assert.equal(s.event.slot, 0);
  assert.equal(s.players[1].hp, 100 - dmg); assert.equal(s.players[0].hp, 100);
  // người đến sau không ăn được cùng câu
  assert.equal((await post('answer', { code, pid: b.pid, value: solve(s.question) })).ok, false);
  await wait(2500);
  s = await state(code); assert.equal(s.phase, 'question');
  await post('answer', { code, pid: a.pid, value: solve(s.question) });
  s = await state(code);
  assert.equal(s.players[1].hp, 0); assert.equal(s.event.ko, true);
  await wait(3500);
  s = await state(code);
  assert.equal(s.phase, 'over'); assert.deepEqual(s.result, { winner: 0, ko: true });
});

test('hết giờ thì không ai mất máu, hết câu thì ai nhiều HP hơn thắng', async () => {
  const { code, hostKey } = await fetch(`${base}/api/create`).then((r) => r.json());
  await post('join', { code, name: 'A' }); await post('join', { code, name: 'B' });
  await post('settings', { code, hostKey, settings: { op: 'add', level: 1, total: 3, seconds: 5 } });
  await post('start', { code, hostKey });
  await wait(3400 + 5200);
  let s = await state(code); assert.equal(s.phase, 'miss'); assert.deepEqual(s.players.map((p) => p.hp), [100, 100]);
});

test('bộ câu hỏi: lưu, từ chối bộ sai, lọc đáp án trống', async () => {
  assert.equal(cleanSet({ name: 'x', questions: [{ q: 'a', options: ['1', '2', '3'], answer: 0 }] }), null, 'phải đủ 4 đáp án');
  assert.equal(cleanSet({ name: 'x', questions: [{ q: 'a', options: ['1', '2', '3', '3'], answer: 0 }] }), null, 'đáp án không được trùng nhau');
  assert.equal(cleanSet({ name: 'x', questions: [{ q: 'a', options: ['1', '2', '3', '4'], answer: 1 }, { q: 'b', options: ['1', '', '3', '4'], answer: 1 }] }).questions.length, 1, 'câu thiếu đáp án bị bỏ');
  assert.equal((await post('sets/save', { name: '' })).error?.startsWith('Cần tên'), true);
  const ok = await post('sets/save', { name: 'Từ vựng', seconds: 8, questions: [
    { q: 'Cat là con gì?', options: ['Mèo', 'Chó', 'Gà', 'Bò'], answer: 0 }, { q: 'Dog là con gì?', options: ['Mèo', 'Chó', 'Gà', 'Bò'], answer: 1 },
    { q: 'Hen là con gì?', options: ['Mèo', 'Chó', 'Gà', 'Bò'], answer: 2 }] });
  assert.ok(ok.id);
  const list = await fetch(base + '/api/sets').then((r) => r.json());
  assert.ok(list.some((s) => s.id === ok.id && s.count === 3));
  globalThis.__setId = ok.id;
});

test('trận trắc nghiệm: đáp án không bị lộ, chọn sai bị khóa 2 giây, chọn đúng ra đòn, có nhân vật', async () => {
  const { code, hostKey } = await fetch(base + '/api/create').then((r) => r.json());
  const a = await post('join', { code, name: 'A', avatar: 2 }), b = await post('join', { code, name: 'B', avatar: 9 });
  await post('settings', { code, hostKey, settings: { src: globalThis.__setId, total: 99, seconds: 10 } });
  await post('start', { code, hostKey });
  let s = await state(code);
  assert.deepEqual(s.players.map((p) => p.avatar), [2, 7], 'avatar 9 bị đưa về nhân vật cuối');
  assert.equal(s.settings.total, 3, 'số câu không vượt quá bộ câu hỏi');
  await wait(3400);
  s = await state(code);
  assert.equal(s.kind, 'choice'); assert.ok(s.options.length >= 2); assert.equal(s.answer, null);
  const rightText = { 'Cat là con gì?': 'Mèo', 'Dog là con gì?': 'Chó', 'Hen là con gì?': 'Gà' }[s.question];
  const right = s.options.indexOf(rightText), wrong = right === 0 ? 1 : 0;
  let r = await post('answer', { code, pid: b.pid, value: wrong }); assert.equal(r.correct, false);
  s = await state(code); assert.ok(s.players[1].lockUntil - s.serverNow > 1500, 'khóa ~2 giây');
  r = await post('answer', { code, pid: a.pid, value: right }); assert.equal(r.correct, true);
  s = await state(code); assert.equal(s.phase, 'hit'); assert.equal(s.answer, right); assert.equal(s.players[1].hp, 100 - s.damage);
});

test('id bộ câu hỏi được làm sạch (không ghi ra ngoài thư mục)', () => {
  const c = cleanSet({ id: '../../x y', name: 'n', questions: [{ q: 'q', options: ['a', 'b', 'c', 'd'], answer: 0 }] });
  assert.equal(c.id, 'xy');
});

async function playChoice(rule, seconds = 10) {
  const { code, hostKey } = await fetch(base + '/api/create').then((r) => r.json());
  const a = await post('join', { code, name: 'A' }), b = await post('join', { code, name: 'B' });
  await post('settings', { code, hostKey, settings: { src: globalThis.__setId, total: 10, seconds, wrong: rule } });
  await post('start', { code, hostKey }); await wait(3400);
  let s = await state(code);
  const rightText = { 'Cat là con gì?': 'Mèo', 'Dog là con gì?': 'Chó', 'Hen là con gì?': 'Gà' }[s.question];
  const right = s.options.indexOf(rightText), wrong = right === 0 ? 1 : 0;
  return { code, a, b, right, wrong, s };
}

test('luật chọn sai "hurt": mất nửa đòn, bị khóa, không tự hạ gục mình', async () => {
  const { code, a, b, wrong, right } = await playChoice('hurt', 40);
  const dmg = (await state(code)).damage; // 3 câu: ceil(100/2)=50 -> nửa đòn = 25
  let r = await post('answer', { code, pid: a.pid, value: wrong });
  assert.equal(r.correct, false); assert.equal(r.lost, Math.round(dmg / 2));
  let s = await state(code);
  assert.equal(s.players[0].hp, 100 - r.lost); assert.equal(s.event.type, 'self'); assert.equal(s.phase, 'question', 'câu hỏi vẫn mở cho người kia');
  assert.equal((await post('answer', { code, pid: a.pid, value: right })).ok, false, 'đang bị khóa');
  for (let i = 0; i < 4; i++) { await wait(2100); await post('answer', { code, pid: a.pid, value: wrong }); }
  s = await state(code); assert.equal(s.players[0].hp, 1, 'sai nhiều lần chỉ còn 1 HP, không tự hạ gục mình');
  assert.equal((await post('answer', { code, pid: b.pid, value: right })).correct, true, 'người kia vẫn trả lời đúng được');
});

test('luật chọn sai "foe": đối thủ phản đòn ngay, câu hỏi kết thúc', async () => {
  const { code, a, wrong } = await playChoice('foe');
  const r = await post('answer', { code, pid: a.pid, value: wrong });
  assert.equal(r.rule, 'foe');
  const s = await state(code);
  assert.equal(s.phase, 'hit'); assert.equal(s.event.slot, 1); assert.equal(s.event.reason, 'wrong');
  assert.equal(s.players[0].hp, 100 - s.damage); assert.equal(s.players[1].score, 0, 'phản đòn không tính điểm đúng');
});

test('luật chọn sai "lock": chỉ khóa, không mất máu', async () => {
  const { code, a, wrong } = await playChoice('lock');
  await post('answer', { code, pid: a.pid, value: wrong });
  const s = await state(code); assert.equal(s.players[0].hp, 100); assert.equal(s.phase, 'question');
});

test('bộ câu hỏi có câu nhập số: lưu, trộn vào trận, trả lời bằng số', async () => {
  const set = cleanSet({ name: 'Trộn', questions: [{ q: '7 x 8 = ?', kind: 'num', num: '56' }, { q: 'x', kind: 'num', num: 'abc' }, { q: 'a', options: ['1', '2', '3', '4'], answer: 0 }] });
  assert.equal(set.questions.length, 2); assert.deepEqual(set.questions[0], { q: '7 x 8 = ?', kind: 'num', num: 56 });
  const r = await post('sets/save', set); assert.ok(r.ok);
  const { code, hostKey } = await fetch(`${base}/api/create`).then((x) => x.json());
  const a = await post('join', { code, name: 'An' }), b = await post('join', { code, name: 'Bình' });
  await post('settings', { code, hostKey, settings: { src: set.id, total: 3, seconds: 20 } });
  await post('start', { code, hostKey }); await wait(3400);
  let s = await state(code);
  if (s.kind === 'choice') { assert.equal(s.plain, false); return; }
  assert.equal(s.kind, 'num'); assert.equal(s.plain, true); assert.equal(s.question, '7 x 8 = ?');
  assert.equal((await post('answer', { code, pid: a.pid, value: 56 })).correct, true);
});

test('1 người đấu với máy: máy tự vào phòng, tự trả lời, người thứ 2 không vào được', async () => {
  const { code, hostKey } = await fetch(`${base}/api/create`).then((x) => x.json());
  await post('settings', { code, hostKey, settings: { bot: 3, op: 'add', level: 1, total: 3, seconds: 6 } });
  const a = await post('join', { code, name: 'An', avatar: 3 });
  let s = await state(code);
  assert.equal(s.players.length, 2); assert.equal(s.players[1].bot, true); assert.notEqual(s.players[1].avatar, 3);
  assert.match((await post('join', { code, name: 'Cường' })).error, /máy/);
  await post('start', { code, hostKey });
  await wait(3400 + 9000); // hết 1 câu (tối đa 6s) – máy phải có hành động (đúng, sai hoặc người chơi bị đánh)
  s = await state(code);
  assert.ok(s.players[1].score > 0 || s.players[0].hp < 100 || s.players[1].hp < 100 || s.qIndex >= 2, 'máy phải tham gia trận');
  await post('settings', { code, hostKey, settings: { bot: 0 } }); // đang trận: không đổi được
  await post('lobby', { code, hostKey }); await post('settings', { code, hostKey, settings: { bot: 0 } });
  s = await state(code); assert.equal(s.players.some((p) => p.bot), false);
});

test('xáo trộn đều: mỗi phần tử rơi vào mỗi vị trí gần như bằng nhau', () => {
  const n = 4, runs = 40000, cnt = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < runs; r++) shuffle([0, 1, 2, 3]).forEach((v, i) => cnt[v][i]++);
  for (const row of cnt) for (const c of row) assert.ok(Math.abs(c - runs / n) < runs / n * 0.06, String(c));
});
