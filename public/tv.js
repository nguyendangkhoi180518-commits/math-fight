import { fighterSvg, portraitSvg } from './fighter.js';
import qrcode from './qrcode.js';
const $ = (id) => document.getElementById(id);
const stage = $('stage'), fighters = [$('f0'), $('f1')];
const setAvatar = (i, a) => { if (fighters[i].dataset.av !== String(a)) { fighters[i].dataset.av = a; fighters[i].innerHTML = fighterSvg(a); $('p' + i).innerHTML = portraitSvg(a); } };
setAvatar(0, 0); setAvatar(1, 1);
let sets = [];
async function loadSets() {
  sets = await fetch('/api/sets').then((r) => r.json()).catch(() => sets);
  const cur = $('src').value;
  $('src').replaceChildren(new Option('Toán tự động', 'math'), ...sets.map((s) => new Option(`${s.name} (${s.count} câu)`, s.id)));
  $('src').value = [...$('src').options].some((o) => o.value === cur) ? cur : 'math';
  syncOpts();
}
const syncOpts = () => document.querySelectorAll('.mathopt').forEach((l) => { l.style.display = $('src').value === 'math' ? '' : 'none'; });
addEventListener('focus', loadSets);
setInterval(() => { if (S && S.phase === 'lobby' && !(document.activeElement && document.activeElement.tagName === 'SELECT')) loadSets(); }, 4000); // bộ mới lưu tự hiện trong mục Nội dung

// ---- âm thanh (tạo bằng WebAudio, không cần file) ----
let ac;
const audio = () => { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); return ac; };
let muted = localStorage.getItem('mf-mute') === '1';
const unlock = () => { try { audio().resume(); } catch { /* bỏ qua */ } paintSnd(); };
['pointerdown', 'keydown', 'touchstart', 'click'].forEach((e) => addEventListener(e, unlock));
function paintSnd() {
  const b = $('snd'), off = muted, wait = !muted && ac && ac.state !== 'running';
  b.textContent = off ? '🔇' : wait ? '🔈' : '🔊'; b.classList.toggle('need', !!wait || !ac);
  b.title = off ? 'Âm thanh đang tắt (phím M)' : wait || !ac ? 'Bấm vào màn hình để bật âm thanh' : 'Âm thanh đang bật (phím M)';
}
function toggleSound() { muted = !muted; localStorage.setItem('mf-mute', muted ? '1' : '0'); if (muted) window.speechSynthesis && speechSynthesis.cancel(); else { unlock(); sfx.go(); } paintSnd(); }
$('snd').onclick = (e) => { e.stopPropagation(); toggleSound(); };
setInterval(paintSnd, 1000);
function say(text, rate = 1, pitch = 1.1) {
  if (muted || !window.speechSynthesis) return;
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate; u.pitch = pitch; u.volume = 1; speechSynthesis.speak(u); } catch { /* bỏ qua */ }
}
function tone(freq, dur, type = 'square', vol = 0.15, slide = 0, when = 0) {
  try {
    if (muted) return; const a = audio(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  } catch { /* âm thanh chưa mở khóa */ }
}
function noise(dur, vol = 0.3) {
  if (muted) return;
  try {
    const a = audio(), n = a.sampleRate * dur, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), g = a.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g).connect(a.destination); s.start();
  } catch { /* bỏ qua */ }
}
const sfx = {
  tick: (n = 0) => tone(700 + n * 90, 0.09, 'square', 0.16),
  go: () => { tone(523, 0.12, 'square', .2); tone(784, 0.3, 'square', .2, 0, .12); tone(1046, 0.3, 'triangle', .15, 0, .2); },
  ask: () => { tone(660, 0.1, 'triangle', .2); tone(990, 0.16, 'triangle', .2, 0, .09); },
  hit: () => { noise(0.2, 0.7); tone(160, 0.22, 'sawtooth', 0.4, -90); },
  special: () => { noise(0.4, 0.8); tone(120, 0.5, 'sawtooth', 0.45, -80); tone(660, 0.35, 'square', 0.2, 400, .05); },
  right: () => { tone(784, 0.1, 'square', .18); tone(1175, 0.2, 'square', .18, 0, .09); },
  wrong: () => { tone(300, 0.18, 'sawtooth', .22, -120); tone(200, 0.3, 'sawtooth', .22, -100, .16); },
  miss: () => { tone(260, 0.25, 'sawtooth', 0.2, -100); tone(180, 0.45, 'sawtooth', 0.2, -90, .22); },
  ko: () => { [440, 330, 247, 165].forEach((f, i) => tone(f, 0.3, 'square', 0.28, 0, i * .22)); },
  win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, 'square', 0.22, 0, i * .13)),
  low: () => tone(220, 0.12, 'sawtooth', 0.2),
};

// ---- nhạc nền kịch tính (tự tạo bằng WebAudio: trống, bass, arpeggio) ----
const music = (() => {
  let mode = 'off', step = 0, next = 0, timer = null, master = null, nbuf = null;
  const CH = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]]; // Am - F - G - E
  const BASS = [33, 29, 31, 28];
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const bpm = () => ({ menu: 104, battle: 140, tense: 162 }[mode] || 120);
  function out() { const a = audio(); if (!master) { master = a.createGain(); master.gain.value = 0; master.connect(a.destination); } return master; }
  function osc(type, f, t, dur, vol, f2) {
    const a = audio(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(out()); o.start(t); o.stop(t + dur + 0.02);
  }
  function hit(t, dur, vol, hp) {
    const a = audio();
    if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = nbuf; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out()); s.start(t); s.stop(t + dur + 0.02);
  }
  function play(n, t) {
    const bar = Math.floor(n / 16) % 4, s = n % 16, fight = mode !== 'menu', tense = mode === 'tense';
    if (fight ? s % 4 === 0 : s % 8 === 0) osc('sine', 160, t, 0.16, 0.5, 45);
    if (fight && (s === 4 || s === 12)) { hit(t, 0.14, 0.32, 1200); osc('triangle', 210, t, 0.1, 0.18); }
    if (fight ? (tense || s % 2 === 0) : false) hit(t, 0.04, s % 2 ? 0.07 : 0.14, 7000);
    if (n % 64 === 0 && fight) hit(t, 0.9, 0.3, 3000);
    const bn = BASS[bar] + (s % 4 === 2 ? 12 : 0);
    if (fight ? s % 2 === 0 : s % 4 === 0) osc(fight ? 'sawtooth' : 'triangle', hz(bn), t, fight ? 0.2 : 0.4, fight ? 0.16 : 0.2);
    if (fight || s % 2 === 0) osc(fight ? 'square' : 'triangle', hz(CH[bar][[0, 1, 2, 1][s % 4]] + 12), t, 0.11, tense ? 0.06 : fight ? 0.045 : 0.05);
    if (fight && bar === 3 && s % 4 === 0) osc('square', hz(CH[3][2] + 24), t, 0.2, 0.05); // câu lên cao cuối vòng
  }
  function pump() { const a = audio(); while (next < a.currentTime + 0.2) { play(step, next); next += 60 / bpm() / 4; step = (step + 1) % 64; } }
  return {
    get mode() { return mode; }, get running() { return !!timer; },
    set(m) {
      if (m === mode) return;
      const prev = mode; mode = m;
      if (!ac) return;
      const g = out().gain, now = audio().currentTime;
      if (m === 'off') { g.cancelScheduledValues(now); g.setTargetAtTime(0, now, 0.15); setTimeout(() => { if (mode === 'off') { clearInterval(timer); timer = null; } }, 900); return; }
      g.cancelScheduledValues(now); g.setTargetAtTime(0.5, now, 0.05);
      if (!timer) { step = 0; next = now + 0.05; timer = setInterval(pump, 40); } else if (prev === 'menu' || m === 'menu') step = 0;
    },
  };
})();
let overAt = 0;
function syncMusic() {
  let m = 'off';
  if (!muted && ac && ac.state === 'running' && S) {
    if (S.phase === 'lobby') m = 'menu';
    else if (S.phase === 'over') { if (!overAt) overAt = Date.now(); m = Date.now() - overAt > 4000 ? 'menu' : 'off'; }
    else if (S.phase === 'hit' && S.event.ko) m = 'off';
    else if (S.phase === 'question' && S.deadline - (Date.now() + offset) <= 5000) m = 'tense';
    else m = 'battle';
    if (S.phase !== 'over') overAt = 0;
  }
  music.set(m);
}
setInterval(syncMusic, 250);
window.__music = music; // để kiểm tra

// ---- kết nối ----
let S = null, offset = 0, lastEvent = 0, hostKey = '', code = '';
const post = (route, extra = {}) => fetch('/api/' + route, { method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ code, hostKey, ...extra }) }).then((r) => r.json());

let es = null, fresh = true, hosts = [], hostAt = 0; // fresh: chưa nhận trạng thái nào từ phòng này
function drawAddress() {
  const host = hosts[hostAt] || location.host, qr = qrcode(0, 'M');
  $('url').textContent = `${host}/play`;
  $('ipnext').hidden = hosts.length < 2; $('ipnext').textContent = `Điện thoại không vào được? Đổi địa chỉ (${hostAt + 1}/${hosts.length})`;
  if (!code) return;
  qr.addData(`http://${host}/play?ma=${code}`); qr.make();
  $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
}
$('ipnext').onclick = () => { hostAt = (hostAt + 1) % hosts.length; localStorage.setItem('mf-ip', hosts[hostAt]); drawAddress(); };

function connect(room) {
  ({ code, hostKey } = room); localStorage.setItem('mf-host', JSON.stringify({ code, hostKey }));
  $('code').textContent = code; drawAddress();
  es?.close(); fresh = true; es = new EventSource(`/api/events?code=${code}`);
  es.onopen = () => $('net').classList.add('hidden');
  es.onmessage = (m) => { S = JSON.parse(m.data); offset = S.serverNow - Date.now(); onState(); };
  es.onerror = () => { $('net').classList.remove('hidden'); if (es.readyState === EventSource.CLOSED) openRoom({ code, hostKey }, S?.settings); };
}
/** Vào lại phòng cũ nếu máy chủ còn giữ; nếu máy chủ vừa khởi động lại thì mở lại phòng với đúng mã cũ. */
async function openRoom(old, settings) {
  try {
    if (old?.code && (await post('resume', old)).ok) return connect(old);
    connect(await post('create', old || { code: '', hostKey: '' }));
    if (settings) post('settings', { settings });
  } catch { setTimeout(() => openRoom(old, settings), 2000); } // máy chủ chưa chạy lại
}
$('newroom').onclick = async () => {
  if (S?.players.some((p) => !p.bot) && !confirm('Mở phòng mới? Các bạn đang trong phòng sẽ phải vào lại bằng mã mới.')) return;
  await post('lobby', { kick: true }); openRoom(null, S?.settings);
};
$('quit').onclick = () => { if (confirm('Dừng trận này và về phòng chờ?')) post('lobby'); };

async function boot() {
  await loadSets();
  const info = await fetch('/api/info').then((r) => r.json());
  hosts = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? info.ips.map((ip) => `${ip}:${info.port}`) : [location.host];
  hostAt = Math.max(0, hosts.indexOf(localStorage.getItem('mf-ip')));
  let old = null; try { old = JSON.parse(localStorage.getItem('mf-host')); } catch { /* chưa có */ }
  await openRoom(old);
}

function settingsFromForm() {
  return { src: $('src').value, wrong: $('wrong').value, bot: $('bot').value, op: $('op').value, level: $('level').value, total: $('total').value, seconds: $('seconds').value };
}
$('src').addEventListener('change', () => {
  const s = sets.find((x) => x.id === $('src').value);
  if (s) { $('seconds').value = s.seconds; $('total').value = Math.min(10, s.count); }
  $('wrong').value = s ? 'hurt' : 'lock'; // trắc nghiệm 4 đáp án: đoán bừa phải bị phạt
  syncOpts(); post('settings', { settings: settingsFromForm() });
});
['op', 'level', 'total', 'seconds', 'wrong'].forEach((id) => $(id).addEventListener('change', () => post('settings', { settings: settingsFromForm() })));
$('bot').addEventListener('change', async () => {
  if (Number($('bot').value) > 0 && S && S.players.filter((p) => !p.bot).length > 1) {
    if (!confirm('Phòng đang có 2 người. Chơi với máy cần phòng chỉ có 1 người, nên 2 bạn phải vào lại bằng mã phòng. Tiếp tục?')) { $('bot').value = S.settings.bot || 0; return; }
    await post('lobby', { kick: true });
  }
  await post('settings', { settings: settingsFromForm() });
  await new Promise((r) => setTimeout(r, 400));
  if (S && Number($('bot').value) > 0 && !('bot' in S.settings)) alert('Máy chủ trò chơi đang chạy bản cũ. Hãy đóng cửa sổ đen, bấm START-GAME.bat để mở lại (mã phòng sẽ đổi).');
});
$('start').onclick = () => post('start');
$('again').onclick = () => post('start');
$('back').onclick = () => post('lobby');
addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'm' && e.target.tagName !== 'INPUT') toggleSound(); if (e.key.toLowerCase() === 'f' && e.target.tagName !== 'INPUT') document.fullscreenElement ? document.exitFullscreen() : (document.documentElement.requestFullscreen && document.documentElement.requestFullscreen()); });

// ---- hiển thị ----
const timeouts = [];
const after = (ms, fn) => timeouts.push(setTimeout(fn, ms));
const clearAfter = () => { while (timeouts.length) clearTimeout(timeouts.pop()); };

function fx(cls, html, x, y) {
  const d = document.createElement('div'); d.className = `fx ${cls}`; d.innerHTML = html;
  if (x != null) { d.style.left = x + 'px'; d.style.top = y + 'px'; }
  stage.append(d); setTimeout(() => d.remove(), 1600); return d;
}
const callout = (text, big = false, small = false) => fx(`callout${big ? ' big' : ''}${small ? ' small' : ''}`, text);

function updateHud() {
  if (!S) return;
  S.players.forEach((p, i) => {
    setAvatar(i, p.avatar);
    $('n' + i).textContent = p.name;
    const hp = $('hp' + i);
    hp.querySelector('.fill').style.transform = `scaleX(${p.hp / 100})`;
    hp.querySelector('.lag').style.transform = `scaleX(${p.hp / 100})`;
    hp.classList.toggle('low', p.hp > 0 && p.hp <= 30);
    $('m' + i).textContent = S.phase === 'lobby' ? '' : `Đúng: ${p.score}${p.combo >= 2 ? `  ·  Combo ×${p.combo}` : ''}`;
  });
}

function sizeReach() {
  const arena = $('arena').getBoundingClientRect(), fw = fighters[0].getBoundingClientRect().width;
  const reach = Math.max(80, arena.width * 0.72 - fw * 1.9);
  fighters.forEach((f) => f.style.setProperty('--reach', reach + 'px'));
}
addEventListener('resize', sizeReach);

function pose(el, cls, ms) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); if (ms) after(ms, () => el.classList.remove(cls)); }

function onEvent(ev) {
  if (ev.type === 'ready') {
    clearAfter();
    fighters.forEach((f) => f.classList.remove('ko', 'win', 'hurt', 'attack', 'kick'));
    $('over').classList.add('hidden');
    sizeReach();
    [['3', 0, 'three'], ['2', 800, 'two'], ['1', 1600, 'one']].forEach(([t, ms, w], i) => after(ms, () => { callout(t); sfx.tick(i); say(w, 1.1); }));
    after(2400, () => { callout('ĐẤU!', true); sfx.go(); say('Fight!', 1.0, 1.3); });
  }
  if (ev.type === 'hit') {
    const a = fighters[ev.slot], v = fighters[1 - ev.slot];
    sizeReach();
    pose(a, ev.special ? 'kick' : 'attack', ev.special ? 900 : 800);
    if (ev.special) callout('SIÊU ĐÒN!');
    after(280, () => {
      updateHud();
      pose(v, 'hurt', 650);
      (ev.special ? sfx.special : sfx.hit)();
      const r = v.getBoundingClientRect(), s = stage.getBoundingClientRect();
      const x = r.left - s.left + r.width / 2, y = r.top - s.top + r.height * 0.3;
      fx('burst', '', x, y); fx('dmg', `−${ev.damage}`, x - 40, y - 20);
      $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
      stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
    });
    if (!ev.ko) after(120, sfx.right);
    if (ev.ko) after(900, () => { v.classList.add('ko'); callout('K.O.!', true); sfx.ko(); say('K O!', 0.9, 0.8); });
    return;
  }
  if (ev.type === 'self') {
    const v = fighters[ev.slot]; pose(v, 'hurt', 650); sfx.wrong(); callout('SAI RỒI!', false, true);
    if (ev.damage > 0) {
      const r = v.getBoundingClientRect(), s = stage.getBoundingClientRect();
      fx('dmg', `−${ev.damage}`, r.left - s.left + r.width / 2 - 40, r.top - s.top + r.height * 0.3);
    }
    updateHud(); return;
  }
  if (ev.type === 'miss') { callout('HẾT GIỜ!'); sfx.miss(); }
  if (ev.type === 'over') {
    const { winner, ko } = S.result;
    if (winner != null) {
      fighters[winner].classList.add('win');
      if (!ko) fighters[1 - winner].classList.add('hurt');
    }
    after(400, sfx.win); after(1200, () => say(winner == null ? 'Draw!' : 'You win! Great job!', 1, 1.2));
    after(ko ? 1400 : 1000, () => {
      $('overTitle').textContent = ko ? 'K.O.' : winner == null ? 'HÒA' : 'HẾT TRẬN';
      $('winner').textContent = winner == null ? 'Hai bạn ngang tài ngang sức!' : `${S.players[winner].name} thắng!`;
      $('overScore').textContent = S.players.map((p) => `${p.name}: ${p.score} câu đúng, còn ${p.hp} HP`).join('   ·   ');
      $('over').classList.remove('hidden');
    });
  }
}

let wasLobby = true;
function onState() {
  const lobby = S.phase === 'lobby';
  if (lobby && !wasLobby) clearAfter(); // dừng trận giữa chừng: bỏ các hiệu ứng còn chờ
  wasLobby = lobby;
  if (fresh) { fresh = false; lastEvent = S.phase === 'over' ? -1 : S.event.id; } // vừa tải lại trang: không diễn lại đòn cũ
  $('quit').hidden = lobby || S.phase === 'over';
  $('lobby').classList.toggle('hidden', !lobby);
  if (lobby) {
    $('over').classList.add('hidden');
    S.players.forEach((p, i) => { const s = $('s' + i); s.textContent = p.bot ? `🤖 ${p.name} (đối thủ)` : `${p.connected ? '✔' : '…'} ${p.name}`; s.className = 'slot on'; });
    for (let i = S.players.length; i < 2; i++) {
      const bot = S.settings.bot > 0 && i === 1;
      $('s' + i).textContent = bot ? '🤖 MÁY sẽ vào khi bạn vào phòng' : `Chờ người chơi ${i + 1}…`; $('s' + i).className = 'slot off';
    }
    $('start').disabled = S.players.length < 2;
    const st = S.settings; if ([...$('src').options].some((o) => o.value === st.src)) $('src').value = st.src; syncOpts(); $('wrong').value = st.wrong; $('bot').value = st.bot || 0; $('op').value = st.op; $('level').value = st.level; $('total').value = st.total; $('seconds').value = st.seconds;
    fighters.forEach((f) => f.classList.remove('ko', 'win', 'hurt'));
  }
  const delayHp = S.event.type === 'hit' && S.event.id !== lastEvent;
  if (!delayHp) updateHud();
  if (S.event.id !== lastEvent) { lastEvent = S.event.id; onEvent(S.event); }

  const board = $('board'), show = ['question', 'hit', 'miss'].includes(S.phase);
  board.classList.toggle('hide', !show);
  if (show) {
    const choice = S.kind === 'choice', wordy = choice || S.plain;
    board.classList.toggle('quiz', wordy);
    const text = wordy ? S.question : S.phase === 'question' ? `${S.question} = ?` : `${S.question} = ${S.answer}`;
    if ($('q').textContent !== text) {
      $('q').textContent = text; if (S.phase === 'question') sfx.ask(); board.classList.remove('pop'); void board.offsetWidth; board.classList.add('pop');
      $('q').style.fontSize = wordy ? (text.length < 34 ? '5.8vh' : text.length < 75 ? '4.8vh' : text.length < 130 ? '4vh' : '3.4vh') : '';
    }
    $('q').style.whiteSpace = wordy ? 'normal' : '';
    const box = $('opts4'); box.hidden = !wordy; box.classList.toggle('one', !choice);
    if (S.plain) { const k = `plain|${S.question}|${S.phase === 'question'}`; if (box.dataset.key !== k) { box.dataset.key = k; box.innerHTML = S.phase === 'question' ? '<div class="o o2 ask"><b>?</b><span>Gõ số trên điện thoại</span></div>' : `<div class="o right"><b>✓</b><span>Đáp án: ${S.answer}</span></div>`; } }
    if (choice) {
      const key = S.question + S.options.join('|');
      if (box.dataset.key !== key) { box.dataset.key = key; box.innerHTML = S.options.map((o, i) => `<div class="o o${i}"><b>${'ABCD'[i]}</b><span></span></div>`).join(''); box.querySelectorAll('span').forEach((s, i) => { s.textContent = S.options[i]; }); }
      [...box.children].forEach((d, i) => { d.classList.toggle('right', S.phase !== 'question' && i === S.answer); d.classList.toggle('dim', S.phase !== 'question' && i !== S.answer); });
    }
    const ev = S.event, wrongHit = S.phase === 'hit' && ev.reason === 'wrong';
    $('sub').textContent = S.phase === 'miss' ? 'Chưa ai trả lời đúng!'
      : wrongHit ? `${S.players[1 - ev.slot].name} chọn sai! ${S.players[ev.slot].name} phản đòn!`
      : S.phase === 'hit' ? `${S.players[ev.slot].name} trả lời đúng trước!`
      : ev.type === 'self' ? `${S.players[ev.slot].name} chọn sai${ev.damage ? `, mất ${ev.damage} HP` : ''}!` : '';
  }
  $('round').textContent = ['question', 'hit', 'miss'].includes(S.phase) ? `Câu ${S.qIndex}/${S.total}` : S.phase === 'ready' ? 'Chuẩn bị!' : '';
}

let lastLeft = -1;
setInterval(() => {
  if (!S) return;
  const t = $('timer'), big = $('bigcount'), bar = $('tbar');
  if (S.phase !== 'question') { t.textContent = S.phase === 'ready' ? '' : '--'; t.classList.remove('urgent'); big.classList.remove('on'); bar.style.width = '0'; lastLeft = -1; return; }
  const ms = Math.max(0, S.deadline - (Date.now() + offset)), left = Math.ceil(ms / 1000);
  bar.style.width = (100 * ms / (S.settings.seconds * 1000)) + '%'; bar.classList.toggle('urgent', left <= 5);
  t.textContent = left; t.classList.toggle('urgent', left <= 5);
  if (left !== lastLeft) {
    lastLeft = left;
    if (left <= 5 && left > 0) {
      sfx.tick(5 - left); big.textContent = left; big.classList.remove('on'); void big.offsetWidth; big.classList.add('on');
      big.classList.toggle('last', left <= 3);
    } else big.classList.remove('on');
  }
}, 100);
paintSnd();

boot();
