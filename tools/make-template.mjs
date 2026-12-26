// Tạo file mẫu cho giáo viên: public/mau-cau-hoi.xlsx và .csv. Chạy: node tools/make-template.mjs
import { writeFileSync } from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const header = ['Câu hỏi', 'Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D', 'Đáp án đúng (A/B/C/D)'];
const rows = [
  ['What color is the sky on a sunny day?', 'Blue', 'Green', 'Red', 'Black', 'A'],
  ['She ___ a student.', 'are', 'is', 'am', 'be', 'B'],
  ['What is the plural of "child"?', 'childs', 'childes', 'children', 'child', 'C'],
  ['Opposite of "hot" is ...', 'big', 'fast', 'slow', 'cold', 'D'],
  ['Nước sôi ở bao nhiêu độ C?', '100', '50', '0', '200', 'A'],
  ['Thủ đô của Việt Nam là gì?', 'Huế', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'B'],
  ['Câu nhập số: 7 × 8 = ?', '', '', '', '', '56'],
  ['Câu nhập số: Một tuần có bao nhiêu ngày?', '', '', '', '', '7'],
];
const notes = ['HƯỚNG DẪN (cột này không được đọc):', '1. Mỗi dòng là 1 câu hỏi, có ĐÚNG 4 đáp án A, B, C, D.', '2. Cột F ghi chữ cái đáp án đúng: A, B, C hoặc D.', '3. Xóa các dòng mẫu rồi nhập câu hỏi của bạn từ dòng 2.', '4. Dùng cho mọi môn: tiếng Anh, Toán, Khoa học…', '5. CÂU NHẬP SỐ (học sinh gõ số): để trống cột B-E, ghi số nguyên ở cột F (xem 2 dòng cuối).', '6. Lưu file, rồi vào Math Fight > Soạn câu hỏi > Tải file lên.'];

// ---- CSV (có BOM để Excel đọc đúng tiếng Việt)
const csvCell = (s) => (/[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
writeFileSync(path.join(out, 'mau-cau-hoi.csv'), '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n');

// ---- XLSX tối thiểu (zip tự viết, không cần thư viện)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const col = (i) => 'ABCDEFGH'[i];
const cell = (r, c, text, style = 0) => `<c r="${col(c)}${r}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${esc(text)}</t></is></c>`;
const sheetRows = [header, ...rows].map((r, i) => {
  const cells = r.map((t, c) => cell(i + 1, c, t, i === 0 ? 1 : 0)).join('');
  return `<row r="${i + 1}">${cells}${notes[i] ? cell(i + 1, 7, notes[i]) : ''}</row>`;
}).join('');
const files = {
  '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
  '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Cau hoi" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
  'xl/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE699"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`,
  'xl/worksheets/sheet1.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="48" customWidth="1"/><col min="2" max="5" width="18" customWidth="1"/><col min="6" max="6" width="24" customWidth="1"/><col min="7" max="7" width="3" customWidth="1"/><col min="8" max="8" width="70" customWidth="1"/></cols><sheetData>${sheetRows}</sheetData></worksheet>`,
};
const parts = [], central = []; let offset = 0;
for (const [name, text] of Object.entries(files)) {
  const nameB = Buffer.from(name), raw = Buffer.from(text), data = zlib.deflateRawSync(raw), crc = zlib.crc32(raw);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(nameB.length, 26);
  parts.push(local, nameB, data);
  const c = Buffer.alloc(46);
  c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
  c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nameB.length, 28); c.writeUInt32LE(offset, 42);
  central.push(c, nameB);
  offset += 30 + nameB.length + data.length;
}
const cd = Buffer.concat(central), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10);
end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
writeFileSync(path.join(out, 'mau-cau-hoi.xlsx'), Buffer.concat([...parts, cd, end]));
console.log('Đã tạo public/mau-cau-hoi.xlsx và mau-cau-hoi.csv');
