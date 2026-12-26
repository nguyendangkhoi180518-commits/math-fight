import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { parseCSV, parseTable, readXlsxRows } from '../public/import.js';

const ab = (buf) => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);

test('file mẫu .xlsx và .csv đọc ra cùng 8 câu (6 trắc nghiệm + 2 nhập số), không lỗi', async () => {
  const x = parseTable(await readXlsxRows(ab(fs.readFileSync('public/mau-cau-hoi.xlsx'))));
  const c = parseTable(parseCSV(fs.readFileSync('public/mau-cau-hoi.csv', 'utf8')));
  assert.equal(x.questions.length, 8); assert.deepEqual(x.errors, []); assert.equal(x.skippedHeader, true);
  assert.deepEqual(x.questions, c.questions);
  assert.equal(x.questions[1].options[x.questions[1].answer], 'is');
});

test('CSV: dấu chấm phẩy (Excel tiếng Việt), ngoặc kép, dấu phẩy trong ô, ghi đáp án 1-4 hoặc nguyên văn', () => {
  const csv = 'Câu hỏi;A;B;C;D;Đúng\r\n"Hello, world?";"x;y";b;c;d;1\r\nQ2;a;b;c;d;c\r\nQ3;đỏ;xanh;vàng;tím;Xanh\r\n';
  const { questions, errors } = parseTable(parseCSV(csv));
  assert.deepEqual(errors, []);
  assert.deepEqual(questions.map((q) => q.answer), [0, 2, 1]);
  assert.equal(questions[0].q, 'Hello, world?'); assert.equal(questions[0].options[0], 'x;y');
});

test('báo lỗi rõ theo số dòng và vẫn lấy các câu đúng', () => {
  const { questions, errors } = parseTable([['Câu hỏi', 'A', 'B', 'C', 'D', 'Đúng'], ['ok', 'a', 'b', 'c', 'd', 'A'], ['thiếu', 'a', 'b', '', 'd', 'A'], ['trùng', 'a', 'a', 'c', 'd', 'A'], ['sai đáp án', 'a', 'b', 'c', 'd', 'E'], ['', 'a', 'b', 'c', 'd', 'A'], ['', '', '', '', '', '']]);
  assert.equal(questions.length, 1);
  assert.deepEqual(errors.map((e) => e.slice(0, 6)), ['Dòng 3', 'Dòng 4', 'Dòng 5', 'Dòng 6']);
});

test('xlsx kiểu Excel thật: chuỗi dùng sharedStrings, số, ô trống, ký tự &', async () => {
  const files = {
    'xl/workbook.xml': '<workbook/>',
    'xl/sharedStrings.xml': '<sst><si><t>Q &amp; A?</t></si><si><r><t>Xin </t></r><r><t>chào</t></r></si><si><t>x</t></si><si><t>y</t></si><si><t>z</t></si><si><t>w</t></si></sst>',
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c><c r="E1" t="s"><v>4</v></c><c r="F1"><v>2</v></c></row></sheetData></worksheet>',
  };
  const parts = [], central = []; let off = 0;
  for (const [name, text] of Object.entries(files)) {
    const nb = Buffer.from(name), raw = Buffer.from(text), data = zlib.deflateRawSync(raw), crc = zlib.crc32(raw);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(crc, 14); l.writeUInt32LE(data.length, 18); l.writeUInt32LE(raw.length, 22); l.writeUInt16LE(nb.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    parts.push(l, nb, data); central.push(c, nb); off += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(3, 8); end.writeUInt16LE(3, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  const rows = await readXlsxRows(ab(Buffer.concat([...parts, cd, end])));
  assert.deepEqual(rows[0], ['Q & A?', 'Xin chào', 'x', 'y', 'z', '2']);
  assert.equal(parseTable(rows).questions[0].answer, 1, 'đáp án đúng là số 2 -> B');
});

test('file không phải xlsx thì báo lỗi dễ hiểu', async () => {
  await assert.rejects(() => readXlsxRows(ab(Buffer.from('hello world, not a zip file at all......'))), /Excel/);
});

test('câu nhập số: A-D trống, cột cuối là số; dòng đầu là số cũng không bị coi là tiêu đề', () => {
  const r = parseTable([['7 x 8 = ?', '', '', '', '', '56'], ['Hỏi', 'a', 'b', 'c', 'd', 'B'], ['Sai', '', '', '', '', 'abc'], ['Âm', '', '', '', '', '-3']]);
  assert.deepEqual(r.questions[0], { q: '7 x 8 = ?', kind: 'num', num: 56 });
  assert.equal(r.questions.length, 2); assert.equal(r.skippedHeader, false); assert.equal(r.errors.length, 2);
});
