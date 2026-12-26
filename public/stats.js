// Trang giáo viên: câu nào học sinh hay sai nhất.
const $ = (id) => document.getElementById(id);
const LIMIT = 100;
let sets = [];

function cell(text, cls = '') { const td = document.createElement('td'); td.textContent = text; td.className = cls; return td; }

function draw() {
  const set = sets.find((s) => s.id === $('set').value);
  const items = (set?.items || []).filter((x) => x.wrong + x.miss > 0)
    .sort((a, b) => (b.wrong + b.miss) - (a.wrong + a.miss) || a.right - b.right);
  $('reset').hidden = !set; $('table').hidden = !items.length;
  $('note').textContent = !set ? 'Chưa có thống kê. Hãy chơi một trận rồi quay lại đây.'
    : !items.length ? `Đã hỏi ${set.items.length} câu, chưa có câu nào bị sai.`
    : `Đã hỏi ${set.items.length} câu khác nhau, ${items.length} câu từng bị sai hoặc hết giờ.${items.length > LIMIT ? ` Dưới đây là ${LIMIT} câu hay sai nhất.` : ''}`;
  const most = Math.max(1, ...items.map((x) => x.wrong + x.miss)); // thanh dài nhất là câu bị sai hoặc hết giờ nhiều nhất
  $('rows').replaceChildren(...items.slice(0, LIMIT).map((x) => {
    const tr = document.createElement('tr'), picks = [...x.picks].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t, n]) => `${t} (${n} lần)`).join(', ');
    const q = cell(x.q), meter = document.createElement('div'); meter.className = 'meter'; meter.innerHTML = '<i></i>'; meter.firstChild.style.width = `${100 * (x.wrong + x.miss) / most}%`; q.append(meter);
    tr.append(q, cell(x.a), cell(x.asked, 'n'), cell(x.right, 'n'), cell(x.wrong, 'n bad'), cell(x.miss, 'n'), cell(picks || '–'));
    return tr;
  }));
}

async function load() {
  const r = await fetch('/api/stats').then((x) => x.json()).catch(() => ({ error: 'Không kết nối được máy chủ trò chơi.' }));
  if (r.error) { $('reset').hidden = $('table').hidden = true; $('note').textContent = r.error; return; }
  const cur = $('set').value;
  sets = r; $('set').replaceChildren(...sets.map((s) => new Option(s.name, s.id)));
  if (sets.some((s) => s.id === cur)) $('set').value = cur;
  draw();
}
$('set').onchange = draw;
$('reset').onclick = async () => {
  const set = sets.find((s) => s.id === $('set').value);
  if (!set || !confirm(`Xóa toàn bộ thống kê của "${set.name}"? Không lấy lại được.`)) return;
  await fetch('/api/stats/reset', { method: 'POST', body: JSON.stringify({ id: set.id }) }); load();
};
addEventListener('focus', load);
load();
