import { fighterSvg, portraitSvg, AVATARS } from './fighter.js';
const $ = (id) => document.getElementById(id);
$('avatars').innerHTML = AVATARS.map((n, i) => `<label><input type="radio" name="av" value="${i}" ${i === 0 ? 'checked' : ''}><div class="mug">${portraitSvg(i)}</div>${n}</label>`).join('');
let chosen = -1;
let S = null, offset = 0, me = null, code = '', val = '', lastQ = '', lastEvent = 0;
const post = (route, extra) => fetch('/api/' + route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, ...extra }) }).then((r) => r.json());

// bàn phím số trên màn hình
const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];
$('pad').innerHTML = keys.map((k) => `<button type="button" data-k="${k}" class="${k === 'OK' ? 'ok' : ''}">${k}</button>`).join('');
$('pad').addEventListener('click', (e) => { const k = e.target.dataset?.k; if (k) press(k); });
addEventListener('keydown', (e) => {
  if (!me || $('game').classList.contains('hidden')) return;
  if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter') press('OK');
});

function press(k) {
  if (!canAnswer() || S.kind === 'choice') return;
  if (k === '⌫') val = val.slice(0, -1);
  else if (k === 'OK') return submit();
  else if (val.length < 9) val += k; // đáp án tối đa 9 chữ số, bằng giới hạn khi soạn
  $('display').textContent = val; $('display').className = 'display';
}
const wrongText = (r, s) => r.rule === 'foe' ? 'Sai rồi! Đối thủ phản đòn!' : r.rule === 'hurt' && r.lost ? `Sai rồi! Mất ${r.lost} HP, chờ ${s} giây…` : `Sai rồi! Chờ ${String(s).replace('.', ',')} giây…`;
async function choose(i) {
  if (!canAnswer()) return;
  chosen = i;
  const r = await post('answer', { pid: me.pid, value: i });
  if (!S) return;
  const msg = $('msg');
  if (r.ok && r.correct === false) { msg.className = 'msg lose'; msg.textContent = wrongText(r, 2); setTimeout(() => { if (S?.phase === 'question') { msg.textContent = ''; msg.className = 'msg'; drawChoices(); } }, 2000); }
  drawChoices();
}
function drawChoices() {
  const box = $('choices'), q = S.options || [];
  const locked = !canAnswer();
  if (box.dataset.key !== S.question + q.join('|')) {
    box.dataset.key = S.question + q.join('|');
    box.innerHTML = q.map((o, i) => `<button type="button" class="c${i}" data-i="${i}"><b>${'ABCD'[i]}</b><span></span></button>`).join('');
    box.querySelectorAll('span').forEach((s, i) => { s.textContent = q[i]; });
    box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => choose(Number(b.dataset.i))));
  }
  [...box.children].forEach((b, i) => {
    const reveal = S.phase !== 'question';
    b.disabled = locked && !reveal;
    b.classList.toggle('mine', i === chosen);
    b.classList.toggle('right', reveal && i === S.answer);
    b.classList.toggle('wrong', reveal && i === chosen && i !== S.answer);
  });
}
const canAnswer = () => S?.phase === 'question' && Date.now() + offset >= (S.players[me.slot]?.lockUntil || 0);

async function submit() {
  if (!val) return;
  const v = val; val = '';
  const r = await post('answer', { pid: me.pid, value: v });
  if (r.ok && r.correct === false) {
    $('display').textContent = v; $('display').className = 'display bad'; $('msg').className = 'msg lose'; $('msg').textContent = wrongText(r, 1.5);
    setTimeout(() => { if ($('display').classList.contains('bad')) { $('display').textContent = ''; $('display').className = 'display'; if (S?.phase === 'question') $('msg').textContent = ''; } }, 1500);
  } else if (r.ok && r.correct) { $('display').textContent = v; $('display').className = 'display good'; }
  else { $('display').textContent = ''; }
}

$('join').onsubmit = async (e) => {
  e.preventDefault();
  code = $('code').value.trim().toUpperCase();
  const saved = JSON.parse(localStorage.getItem('mf-' + code) || 'null');
  const r = await post('join', { name: $('name').value, pid: saved?.pid, avatar: document.querySelector('input[name=av]:checked')?.value });
  if (r.error) { $('err').textContent = r.error; return; }
  localStorage.setItem('mf-' + code, JSON.stringify(r));
  localStorage.setItem('mf-last', JSON.stringify({ code, name: $('name').value, avatar: document.querySelector('input[name=av]:checked')?.value }));
  enter(r);
};

let es = null;
function enter(player) {
  me = player; $('err').textContent = ''; $('join').classList.add('hidden');
  es?.close(); es = new EventSource(`/api/events?code=${code}&pid=${me.pid}`);
  es.onopen = () => $('net').classList.add('hidden');
  es.onmessage = (m) => {
    S = JSON.parse(m.data); offset = S.serverNow - Date.now();
    if (S.you < 0) return backToJoin('Bạn đã ra khỏi phòng. Xem mã phòng trên tivi để vào lại.');
    me.slot = S.you; render();
  };
  es.onerror = () => { $('net').classList.remove('hidden'); if (es.readyState === EventSource.CLOSED) recover(); };
}
/** Trình duyệt đã thôi tự nối lại: hỏi máy chủ xem mình còn trong phòng không. */
async function recover() {
  const r = await post('resume', { pid: me.pid }).catch(() => null);
  if (!r) setTimeout(recover, 2000);
  else if (r.error) backToJoin('Trò chơi vừa mở lại. Bấm “Vào phòng” để vào tiếp.');
  else enter(me);
}
function backToJoin(why) {
  es?.close(); es = null; localStorage.removeItem('mf-' + code);
  S = null; me = null; lastQ = ''; lastEvent = 0; $('code').value = code; $('err').textContent = why;
  ['wait', 'game', 'net'].forEach((id) => $(id).classList.add('hidden')); $('join').classList.remove('hidden');
}
$('leave').onclick = () => post('leave', { pid: me.pid });

// Mở trang: điền sẵn mã từ QR và tên lần trước; nếu vẫn còn trong phòng (vừa tải lại trang) thì vào thẳng.
(async () => {
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const last = read('mf-last'), scanned = (new URLSearchParams(location.search).get('ma') || '').toUpperCase().slice(0, 4);
  if (last) { $('name').value = last.name || ''; const av = document.querySelector(`input[name=av][value="${Number(last.avatar) || 0}"]`); if (av) av.checked = true; }
  $('code').value = scanned;
  const at = scanned || last?.code, saved = at && read('mf-' + at);
  if (!saved?.pid) return;
  code = at;
  const r = await post('resume', { pid: saved.pid }).catch(() => null);
  if (r?.ok && !me) enter(saved);
})();

function render() {
  const lobby = S.phase === 'lobby';
  $('wait').classList.toggle('hidden', !lobby);
  $('game').classList.toggle('hidden', lobby);
  if (lobby) { const av = S.players[me.slot]?.avatar || 0; if ($('hero').dataset.av !== String(av)) { $('hero').dataset.av = av; $('hero').innerHTML = fighterSvg(av); } $('waitMsg').textContent = `Xin chào ${S.players[me.slot]?.name || ''}! Bạn là người chơi ${me.slot + 1} (${me.slot ? 'ĐỎ' : 'XANH'}).${S.players[1]?.bot ? ' Bạn đấu với MÁY 🤖.' : ''}`; return; }
  const mine = S.players[me.slot], foe = S.players[1 - me.slot];
  [[0, mine], [1, foe]].forEach(([i, p]) => { const b = $('b' + i); b.querySelector('.n').textContent = p?.name || ''; b.querySelector('i').style.width = (p?.hp ?? 0) + '%'; b.querySelector('.h').textContent = p?.hp ?? ''; });
  document.querySelector('.bars').classList.toggle('red', me.slot === 1); // cùng màu góc đấu với tivi
  const msg = $('msg');
  const choice = S.kind === 'choice' && ['question', 'hit', 'miss'].includes(S.phase);
  $('choices').classList.toggle('hidden', !choice);
  $('display').classList.toggle('hidden', S.kind === 'choice');
  $('pad').classList.toggle('hidden', S.kind === 'choice');
  if (S.phase === 'ready') { chosen = -1; lastQ = ''; }
  if (S.phase === 'ready') { $('q').textContent = 'Sẵn sàng!'; $('s').textContent = ''; msg.textContent = ''; msg.className = 'msg'; }
  if (['question', 'hit', 'miss'].includes(S.phase)) {
    const isChoice = S.kind === 'choice';
    const wordy = isChoice || S.plain;
    const text = wordy ? (S.plain && S.phase !== 'question' ? `${S.question}  →  ${S.answer}` : S.question) : S.phase === 'question' ? `${S.question} = ?` : `${S.question} = ${S.answer}`;
    const qKey = `${S.qIndex}|${S.question}`; // có bộ nhiều câu trùng đề bài liền nhau
    if (isChoice) { if (S.phase === 'question' && lastQ !== qKey) { lastQ = qKey; chosen = -1; msg.textContent = ''; msg.className = 'msg'; } drawChoices(); }
    if (S.phase === 'question' && lastQ !== qKey) { lastQ = qKey; val = ''; $('display').textContent = ''; $('display').className = 'display'; msg.textContent = ''; msg.className = 'msg'; }
    $('q').textContent = text; $('q').style.fontSize = wordy ? (text.length < 40 ? '1.7rem' : text.length < 90 ? '1.35rem' : '1.1rem') : ''; $('q').style.whiteSpace = wordy ? 'normal' : ''; $('s').textContent = `Câu ${S.qIndex}/${S.total}`;
  }
  if (S.phase === 'hit') {
    const won = S.event.slot === me.slot;
    msg.className = 'msg ' + (won ? 'win' : 'lose');
    const byWrong = S.event.reason === 'wrong';
    msg.textContent = byWrong ? (won ? '😈 Đối thủ chọn sai, bạn phản đòn!' : 'Bạn chọn sai nên bị phản đòn!')
      : won ? '⚡ Bạn nhanh nhất! Ra đòn!' : `${S.players[S.event.slot].name} nhanh hơn, bạn bị đánh!`;
    if (S.event.id !== lastEvent && navigator.vibrate) navigator.vibrate(won ? 60 : [120, 40, 120]);
  }
  if (S.phase === 'miss') { msg.className = 'msg'; msg.textContent = 'Hết giờ! Chưa ai đúng.'; }
  if (S.phase === 'over') {
    const w = S.result.winner;
    msg.className = 'msg ' + (w === me.slot ? 'win' : w == null ? '' : 'lose');
    msg.textContent = w == null ? 'Hòa!' : w === me.slot ? '🏆 Bạn thắng!' : 'Bạn thua, cố lên!';
    $('s').textContent = 'Chờ cô giáo bấm đấu lại…';
  }
  lastEvent = S.event.id;
}

setInterval(() => {
  if (!S) return;
  const t = $('time');
  if (S.phase !== 'question') { t.style.width = S.phase === 'ready' ? '100%' : '0%'; return; }
  t.style.width = Math.max(0, ((S.deadline - (Date.now() + offset)) / (S.settings.seconds * 1000)) * 100) + '%';
}, 100);
