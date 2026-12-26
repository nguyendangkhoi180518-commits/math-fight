import { readQuestionFile } from './import.js';
const $ = (id) => document.getElementById(id);
let sets = [], cur = null; // cur: bộ đang sửa { id?, name, seconds, questions:[{q, options:[4], answer}] }
const blankQ = () => ({ q: '', kind: 'choice', options: ['', '', '', ''], answer: 0, num: '' });
const isNum = (x) => x.kind === 'num';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function refresh(selectId) {
  sets = await fetch('/api/sets').then((r) => r.json());
  $('list').innerHTML = sets.map((s) => `<button class="set ${s.id === (cur?.id) ? 'on' : ''}" data-id="${esc(s.id)}">${esc(s.name)}<br><small>${s.count} câu · ${s.seconds}s/câu</small></button>`).join('') || '<small>Chưa có bộ nào.</small>';
  $('list').querySelectorAll('.set').forEach((b) => b.addEventListener('click', () => open(b.dataset.id)));
  if (selectId) open(selectId);
}
async function open(id) { const got = await fetch('/api/set?id=' + encodeURIComponent(id)).then((r) => r.json()); if (got.error) { cur = null; $('editor').textContent = got.error; return; } cur = got; cur.questions.forEach((q) => { if (q.kind === 'num') { q.num = String(q.num); q.options = ['', '', '', '']; q.answer = 0; } else { q.kind = 'choice'; q.num = ''; while (q.options.length < 4) q.options.push(''); } }); draw(); refresh(); }
$('new').onclick = () => { cur = { name: '', seconds: 20, questions: [blankQ()] }; draw(); };
const uploadBox = () => `<div class="up"><b>Có sẵn file Excel? Tải lên cho nhanh</b>
  <div class="bar"><a class="btn alt" href="/mau-cau-hoi.xlsx" download>⬇ Tải file mẫu Excel</a><a class="btn alt" href="/mau-cau-hoi.csv" download>⬇ Mẫu CSV</a>
  <label class="btn green" style="cursor:pointer">⬆ Tải file lên<input type="file" id="file" accept=".xlsx,.csv,.txt,.tsv" hidden></label></div>
  <small>Điền theo mẫu (mỗi dòng 1 câu, 4 đáp án, cột cuối là đáp án đúng A/B/C/D), lưu lại rồi tải lên. <b>Câu nhập số</b> (học sinh gõ số): để trống 4 đáp án, ghi số ở cột cuối. Dùng được cho mọi môn.</small><div class="msg" id="upmsg"></div></div>`;
function bindUpload() {
  $('file').onchange = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const out = $('upmsg'); out.className = 'msg'; out.textContent = 'Đang đọc file…';
    try {
      const { questions, errors, skippedHeader } = await readQuestionFile(file);
      if (!questions.length) { out.className = 'msg err'; out.innerHTML = 'Không đọc được câu nào từ file.' + (errors.length ? '<br>' + errors.slice(0, 6).map(esc).join('<br>') : ' Hãy dùng đúng cột như file mẫu.'); return; }
      if (cur) sync(); else cur = { name: file.name.replace(/.[^.]+$/, ''), seconds: 20, questions: [] };
      cur.questions = cur.questions.filter((x) => x.q || x.num || x.options.some(Boolean)).concat(questions.map((x) => (x.kind === 'num' ? { q: x.q, kind: 'num', num: String(x.num), options: ['', '', '', ''], answer: 0 } : { ...x, kind: 'choice', num: '' }))).slice(0, 300);
      draw();
      const m = $('upmsg'); m.className = 'msg ' + (errors.length ? 'err' : 'ok');
      m.innerHTML = `Đã đọc ${questions.length} câu từ “${esc(file.name)}”${skippedHeader ? ' (bỏ dòng tiêu đề)' : ''}. Kiểm tra lại rồi bấm <b>Lưu bộ câu hỏi</b>.` + (errors.length ? `<br>Bỏ qua ${errors.length} dòng lỗi:<br>` + errors.slice(0, 8).map(esc).join('<br>') : '');
    } catch (err) { out.className = 'msg err'; out.textContent = err.message || 'Không đọc được file.'; }
  };
}
$('editor').innerHTML = '<p>Chọn một bộ câu hỏi bên trái, bấm “Bộ câu hỏi mới”, hoặc tải file lên:</p>' + uploadBox(); bindUpload();

function sync() { // đọc form vào cur
  cur.name = $('name').value; cur.seconds = Number($('secs').value) || 20;
  document.querySelectorAll('.q').forEach((box, i) => {
    cur.questions[i].q = box.querySelector('textarea').value;
    cur.questions[i].kind = box.querySelector('.kind').value;
    cur.questions[i].num = box.querySelector('.numin').value;
    cur.questions[i].options = [...box.querySelectorAll('.opt input[type=text]')].map((x) => x.value);
    cur.questions[i].answer = Number(box.querySelector('input[type=radio]:checked')?.value ?? 0);
  });
}
function draw() {
  $('editor').innerHTML = `
  ${uploadBox()}
  <div class="top"><label class="f">Tên bộ câu hỏi<input type="text" id="name" maxlength="60" placeholder="Ví dụ: Unit 3 – Từ vựng" value="${esc(cur.name)}"></label>
    <label class="f">Giây mỗi câu<input type="number" id="secs" min="5" max="90" value="${cur.seconds}"></label></div>
  <div id="qs">${cur.questions.map((x, i) => `
    <div class="q ${isNum(x) ? 'isnum' : ''}"><div class="head"><span>Câu ${i + 1}</span><select class="kind" data-i="${i}"><option value="choice" ${isNum(x) ? '' : 'selected'}>Trắc nghiệm 4 đáp án</option><option value="num" ${isNum(x) ? 'selected' : ''}>Nhập số</option></select><button class="btn alt del" data-i="${i}" type="button">Xóa câu</button></div>
      <textarea rows="2" maxlength="220" placeholder="Nhập câu hỏi…">${esc(x.q)}</textarea>
      <div class="numrow"><b>Đáp án (số)</b><input type="number" class="numin" min="0" max="999999999" step="1" placeholder="Ví dụ: 56" value="${esc(x.num ?? '')}"></div>
      ${[0, 1, 2, 3].map((k) => `<div class="opt o${k}"><b>${'ABCD'[k]}</b><input type="text" maxlength="80" placeholder="Đáp án ${'ABCD'[k]}" value="${esc(x.options[k] || '')}"><label><input type="radio" name="ans${i}" value="${k}" ${x.answer === k ? 'checked' : ''}>Đúng</label></div>`).join('')}
    </div>`).join('')}</div>
  <div class="bar"><button class="btn alt" id="add" type="button">+ Thêm câu hỏi</button><button class="btn green" id="save" type="button">Lưu bộ câu hỏi</button>
    ${cur.id ? '<button class="btn red" id="del" type="button">Xóa cả bộ</button>' : ''}</div>
  <div class="msg" id="msg"></div>
  <details><summary>Dán nhiều câu cùng lúc</summary>
    <p>Mỗi dòng một câu, các phần cách nhau bằng dấu <b>|</b>, cuối dòng là đáp án đúng (số 1-4 hoặc chữ A-D):</p>
    <pre>I ___ a student. | am | is | are | be | A
Opposite of "hot"? | cold | big | fast | slow | 1
7 x 8 = ? | 56   (câu nhập số: chỉ có câu hỏi và số)</pre>
    <textarea id="paste" rows="6" placeholder="Dán vào đây…"></textarea><div class="bar"><button class="btn" id="imp" type="button">Thêm các câu này vào bộ</button></div></details>`;
  bindUpload();
  $('add').onclick = () => { sync(); cur.questions.push(blankQ()); draw(); document.querySelector('.q:last-child textarea').focus(); };
  document.querySelectorAll('.del').forEach((b) => b.addEventListener('click', () => { sync(); cur.questions.splice(Number(b.dataset.i), 1); if (!cur.questions.length) cur.questions.push(blankQ()); draw(); }));
  document.querySelectorAll('.kind').forEach((s) => s.addEventListener('change', () => { sync(); draw(); }));
  $('save').onclick = save;
  if ($('del')) $('del').onclick = async () => { if (!confirm(`Xóa cả bộ "${cur.name}"?`)) return; await fetch('/api/sets/delete', { method: 'POST', body: JSON.stringify({ id: cur.id }) }); cur = null; $('editor').innerHTML = '<p>Đã xóa.</p>'; refresh(); };
  $('imp').onclick = () => {
    sync(); const added = [];
    for (const line of $('paste').value.split('\n')) {
      const p = line.split('|').map((x) => x.trim());
      if (p.length === 2 && p[0] && /^\d+$/.test(p[1])) { added.push({ q: p[0], kind: 'num', num: p[1], options: ['', '', '', ''], answer: 0 }); continue; }
      if (p.length < 4) continue;
      const ans = p.pop(); const k = /^[1-4]$/.test(ans) ? Number(ans) - 1 : 'ABCD'.indexOf(ans.toUpperCase());
      const options = p.slice(1, 5);
      if (options.length === 4 && options.every(Boolean) && k >= 0) added.push({ q: p[0], kind: 'choice', num: '', options, answer: k });
    }
    if (!added.length) return say('Không đọc được dòng nào. Mỗi dòng cần: câu hỏi | A | B | C | D | đáp án đúng (đủ 4 đáp án), hoặc câu nhập số: câu hỏi | số.', true);
    cur.questions = cur.questions.filter((x) => x.q || x.num || x.options.some(Boolean)).concat(added); draw(); say(`Đã thêm ${added.length} câu. Nhớ bấm “Lưu”.`);
  };
}
function say(t, err) { const m = $('msg'); m.textContent = t; m.className = 'msg ' + (err ? 'err' : 'ok'); }
async function save() {
  sync();
  if (!cur.name.trim()) return say('Hãy đặt tên cho bộ câu hỏi.', true);
  const badNum = cur.questions.findIndex((x) => isNum(x) && (!x.q.trim() || !/^\d{1,9}$/.test(String(x.num).trim())));
  if (badNum >= 0) return say(`Câu ${badNum + 1}: câu nhập số cần nội dung câu hỏi và đáp án là một số nguyên (0, 1, 2…).`, true);
  const bad = cur.questions.findIndex((x) => !isNum(x) && (!x.q.trim() || x.options.length !== 4 || x.options.some((o) => !o.trim())));
  if (bad >= 0) return say(`Câu ${bad + 1}: cần có nội dung câu hỏi và đủ 4 đáp án A, B, C, D.`, true);
  const dup = cur.questions.findIndex((x) => !isNum(x) && new Set(x.options.map((o) => o.trim().toLowerCase())).size < 4);
  if (dup >= 0) return say(`Câu ${dup + 1}: có 2 đáp án giống nhau.`, true);
  const r = await fetch('/api/sets/save', { method: 'POST', body: JSON.stringify(cur) }).then((x) => x.json());
  if (r.error) return say(r.error, true);
  cur.id = r.id; say('Đã lưu! Để thi: mở màn hình tivi, ở phòng chờ chọn bộ này trong ô “Nội dung”.'); $('msg').insertAdjacentHTML('beforeend', ' <a class="btn" href="/tv" target="_blank">Mở màn hình tivi</a>'); refresh(r.id);
}
refresh();
