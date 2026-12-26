import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
const DIR = process.env.MATHFIGHT_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'mf-feat-'));
const FILE = path.join(DIR, 'sets.json'), BACKUP = path.join(DIR, 'sets.backup.json');
const { createServer } = await import('../server.js');
const { createStats } = await import('../stats.js');

const srv = createServer();
await new Promise((r) => srv.listen(0, r));
const port = srv.address().port, base = `http://127.0.0.1:${port}`;
const post = (route, body) => fetch(`${base}/api/${route}`, { method: 'POST', body: JSON.stringify(body) }).then((r) => r.json());
const get = (route) => fetch(`${base}/api/${route}`).then((r) => r.json());
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function state(code, pid = '') {
  const ctl = new AbortController();
  const res = await fetch(`${base}/api/events?code=${code}&pid=${pid}`, { signal: ctl.signal });
  const { value } = await res.body.getReader().read(); ctl.abort();
  return JSON.parse(new TextDecoder().decode(value).split('\n\n')[0].replace(/^data: /, ''));
}
/** Gọi API với header tùy ý (fetch không cho đổi Host). */
const raw = (route, headers, method = 'GET') => new Promise((ok, no) => {
  http.request({ host: '127.0.0.1', port, path: `/api/${route}`, method, headers }, (r) => { r.resume(); ok(r.statusCode); }).on('error', no).end('{}');
});
const save = (name, n = 1) => post('sets/save', { name, questions: Array.from({ length: n }, (_, i) => ({ q: `Câu ${i}`, options: ['đúng', 'sai 1', 'sai 2', 'sai 3'], answer: 0 })) });
test.after(() => { srv.closeAllConnections(); srv.close(); });

test('đáp án và thống kê chỉ xem được trên máy giáo viên', async () => {
  for (const r of ['set?id=mau-tieng-anh', 'stats']) {
    assert.equal(await raw(r, { Host: `localhost:${port}` }), 200);
    assert.equal(await raw(r, { Host: `192.168.1.5:${port}` }), 403);
    assert.equal(await raw(r, { Host: 'game.example.com' }), 403, 'qua đường hầm Internet');
  }
  assert.equal(await raw('sets/delete', { Host: `localhost:${port}`, Origin: 'https://example.com' }, 'POST'), 403, 'trang web khác gọi hộ');
  const lan = Object.values(os.networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal);
  if (lan) assert.equal((await fetch(`http://${lan.address}:${port}/api/set?id=mau-tieng-anh`)).status, 403);
  const list = await get('sets'); assert.deepEqual(Object.keys(list[0]).sort(), ['count', 'id', 'name', 'seconds'], 'danh sách bộ không có câu hỏi');
});

test('sets.json hỏng: giữ lại file hỏng và lấy lại từ bản sao lưu', async () => {
  await save('Một'); await save('Hai'); await save('Ba');
  assert.equal(JSON.parse(fs.readFileSync(BACKUP)).sets.length, 3); // mẫu + Một + Hai
  const broken = fs.readFileSync(FILE, 'utf8').slice(0, -30); fs.writeFileSync(FILE, broken);
  assert.deepEqual((await get('sets')).map((s) => s.name).slice(1), ['Một', 'Hai']);
  const kept = fs.readdirSync(DIR).filter((f) => f.includes('.hong-'));
  assert.equal(kept.length, 1); assert.equal(fs.readFileSync(path.join(DIR, kept[0]), 'utf8'), broken);
  await save('Bốn'); assert.deepEqual((await get('sets')).map((s) => s.name).slice(1), ['Một', 'Hai', 'Bốn']);
});

test('tivi vào lại phòng cũ; máy chủ khởi động lại thì mở lại đúng mã', async () => {
  const r = await post('create', {});
  assert.equal((await post('resume', r)).ok, true);
  assert.ok((await post('resume', { code: r.code, hostKey: 'sai' })).error);
  const other = await post('create', { code: r.code, hostKey: crypto.randomUUID() });
  assert.notEqual(other.code, r.code, 'không chiếm được phòng đang mở');
  const old = { code: 'ZZQX', hostKey: crypto.randomUUID() };
  assert.deepEqual(await post('create', old), old);
});

test('rời phòng: người còn lại được báo vị trí mới', async () => {
  const { code } = await post('create', {});
  const a = await post('join', { code, name: 'A' }), b = await post('join', { code, name: 'B' });
  assert.equal((await post('resume', { code, pid: b.pid })).slot, 1);
  assert.equal((await state(code, b.pid)).you, 1);
  await post('leave', { code, pid: a.pid });
  assert.equal((await state(code, b.pid)).you, 0); assert.equal((await state(code, a.pid)).you, -1);
  assert.ok((await post('resume', { code, pid: a.pid })).error);
});

test('thống kê: đếm đúng, mỗi bạn sai 1 lần mỗi câu, xóa được', async () => {
  const { id } = await save('Thống kê', 3);
  const { code, hostKey } = await post('create', {});
  const a = await post('join', { code, name: 'A' }), b = await post('join', { code, name: 'B' });
  await post('settings', { code, hostKey, settings: { src: id, total: 3, seconds: 30, wrong: 'lock' } });
  await post('start', { code, hostKey }); await wait(3400);
  const s = await state(code), right = s.options.indexOf('đúng'), bad = (right + 1) % 4;
  await post('answer', { code, pid: a.pid, value: bad }); await wait(2100);
  await post('answer', { code, pid: a.pid, value: bad });
  await post('answer', { code, pid: b.pid, value: right });
  const find = async () => (await get('stats')).find((x) => x.id === id);
  assert.deepEqual((await find()).items, [{ q: s.question, a: 'đúng', asked: 1, right: 1, wrong: 1, miss: 0, picks: [[s.options[bad], 1]] }]);
  assert.ok(!JSON.stringify(await find()).includes('"A"'));
  await post('stats/reset', { id }); assert.equal(await find(), undefined);
  await post('lobby', { code, hostKey });
});

test('thống kê được lưu ra file và đọc lại; câu trùng đề nhưng khác đáp án được tách riêng', () => {
  const f = path.join(DIR, 'st.json'), s = createStats(f);
  s.record({ set: 'constructor', name: 'n', q: 'Chọn từ đúng', a: 'x' }, 'miss'); s.record({ set: 'constructor', name: 'n', q: 'Chọn từ đúng', a: 'y' }, 'right'); s.flush();
  const [r] = createStats(f).list(); assert.equal(r.items.length, 2); assert.equal(r.items[0].miss, 1);
});
