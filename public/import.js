// Đọc file câu hỏi của giáo viên (Excel .xlsx, CSV, TXT/TSV) thành danh sách câu trắc nghiệm.
// Cột: Câu hỏi | Đáp án A | Đáp án B | Đáp án C | Đáp án D | Đáp án đúng (A-D hoặc 1-4).
// Câu nhập số: để trống A-D và ghi số nguyên (≥ 0) vào cột Đáp án đúng.

/** Đọc CSV: tự nhận dấu phân cách , ; hoặc Tab (Excel tiếng Việt hay dùng ;), có ngoặc kép. */
export function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0] || '';
  const delim = [',', ';', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"' && cell === '') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const unescapeXml = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()];
});
const textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join('');

async function inflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Đọc sheet đầu tiên của file .xlsx thành mảng hàng × cột (chuỗi). Không cần thư viện ngoài. */
export async function readXlsxRows(buf) {
  const b = new Uint8Array(buf), dv = new DataView(buf);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Không phải file Excel (.xlsx) hợp lệ.');
  const count = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
  const files = {}, dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true), extra = dv.getUint16(p + 30, true), comment = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    const name = dec.decode(b.subarray(p + 46, p + 46 + nameLen));
    files[name] = { method, csize, lho };
    p += 46 + nameLen + extra + comment;
  }
  const read = async (name) => {
    const f = files[name]; if (!f) return null;
    const start = f.lho + 30 + dv.getUint16(f.lho + 26, true) + dv.getUint16(f.lho + 28, true);
    const data = b.subarray(start, start + f.csize);
    return dec.decode(f.method === 0 ? data : await inflateRaw(data));
  };
  const sheetName = files['xl/worksheets/sheet1.xml'] ? 'xl/worksheets/sheet1.xml' : Object.keys(files).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  if (!sheetName) throw new Error('Không thấy trang tính nào trong file Excel.');
  const shared = [...((await read('xl/sharedStrings.xml')) || '').matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  const sheet = await read(sheetName), rows = [];
  for (const rm of sheet.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const rIdx = Number((rm[1].match(/\br="(\d+)"/) || [])[1]) - 1;
    const cells = []; let next = 0;
    for (const cm of (rm[2] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = (cm[1].match(/\br="([A-Z]+)\d+"/) || [])[1];
      const col = ref ? [...ref].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : next;
      const type = (cm[1].match(/\bt="(\w+)"/) || [])[1], inner = cm[2] || '';
      const v = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      cells[col] = type === 's' ? shared[Number(v)] ?? '' : type === 'inlineStr' ? textOf(inner) : v !== undefined ? unescapeXml(v) : '';
      next = col + 1;
    }
    rows[Number.isInteger(rIdx) && rIdx >= 0 ? rIdx : rows.length] = Array.from(cells, (x) => x ?? '');
  }
  return Array.from(rows, (r) => r || []);
}

/** Đổi bảng (mảng hàng × cột) thành câu hỏi. Trả về { questions, errors, skippedHeader }. */
export function parseTable(rows) {
  const clean = rows.map((r, i) => ({ line: i + 1, cells: (r || []).map((c) => String(c ?? '').replace(/\s+/g, ' ').trim()) }))
    .filter((r) => r.cells.some(Boolean));
  const ansIndex = (a, opts) => {
    if (/^[1-4]$/.test(a)) return Number(a) - 1;
    if (/^[A-Da-d]$/.test(a)) return 'ABCD'.indexOf(a.toUpperCase());
    const k = opts.findIndex((o) => o.toLowerCase() === a.toLowerCase()); return a && k >= 0 ? k : -1; // cho phép ghi nguyên văn đáp án đúng
  };
  const numOf = (cells) => { // câu nhập số: A-D trống, cột F là số
    if (cells.slice(1, 5).some(Boolean)) return null;
    const t = (cells[5] || '').replace(',', '.'); return /^\d+(\.0+)?$/.test(t) ? Number(t) : null;
  };
  let skippedHeader = false;
  if (clean.length && numOf(clean[0].cells) == null && ansIndex(clean[0].cells[5] || '', clean[0].cells.slice(1, 5)) < 0) { clean.shift(); skippedHeader = true; }
  const questions = [], errors = [];
  for (const { line, cells } of clean) {
    const [q = '', ...rest] = cells, options = rest.slice(0, 4);
    if (!q) { errors.push(`Dòng ${line}: thiếu câu hỏi.`); continue; }
    if (!options.some(Boolean) && (rest[4] || '') !== '') {
      const n = numOf(cells);
      if (n == null || n > 999999999) { errors.push(`Dòng ${line}: câu nhập số cần ghi một số nguyên (0, 1, 2…) ở cột “Đáp án đúng”.`); continue; }
      questions.push({ q: q.slice(0, 220), kind: 'num', num: n }); continue;
    }
    if (options.length < 4 || options.some((o) => !o)) { errors.push(`Dòng ${line}: cần đủ 4 đáp án A, B, C, D.`); continue; }
    if (new Set(options.map((o) => o.toLowerCase())).size < 4) { errors.push(`Dòng ${line}: có 2 đáp án giống nhau.`); continue; }
    const answer = ansIndex(rest[4] || '', options);
    if (answer < 0) { errors.push(`Dòng ${line}: cột “Đáp án đúng” phải là A, B, C, D (hoặc 1-4).`); continue; }
    questions.push({ q: q.slice(0, 220), options: options.map((o) => o.slice(0, 80)), answer });
  }
  return { questions, errors, skippedHeader };
}

/** Đọc file người dùng chọn (xlsx / csv / txt). */
export async function readQuestionFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.xls')) throw new Error('File .xls (Excel cũ) chưa đọc được. Hãy mở file và “Lưu thành” .xlsx hoặc CSV UTF-8 rồi tải lên.');
  const rows = name.endsWith('.xlsx') ? await readXlsxRows(await file.arrayBuffer()) : parseCSV(await file.text());
  return parseTable(rows);
}
