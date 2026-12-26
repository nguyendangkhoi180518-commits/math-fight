// Chế độ online: giáo viên phải đăng nhập bằng mật khẩu, học sinh thì không vào được trang đáp án/thống kê.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';

const PORT = 3071;
const req = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, bad) => {
  const r = http.request({ host: '127.0.0.1', port: PORT, path, method, headers: { Host: 'math.example.com', ...headers } }, (res) => {
    let s = ''; res.on('data', (c) => { s += c; }); res.on('end', () => ok({ status: res.statusCode, headers: res.headers, text: s }));
  });
  r.on('error', bad); if (body) r.write(body); r.end();
});

test('online: giáo viên đăng nhập bằng mật khẩu mới xem được thống kê và đáp án', async () => {
  const srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(PORT), TEACHER_PASSWORD: 'mat-khau-thu' }, stdio: 'ignore' });
  try {
    for (let i = 0; i < 30; i++) { try { await req('/api/info'); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
    assert.equal((await req('/teacher')).status, 403);
    assert.equal((await req('/api/stats')).status, 403);
    assert.equal((await req('/api/set?id=x')).status, 403);
    assert.equal((await req('/api/login', { method: 'POST', body: '{"password":"sai"}' })).status, 403);
    const ok = await req('/api/login', { method: 'POST', body: '{"password":"mat-khau-thu"}', headers: { 'X-Forwarded-Proto': 'https' } });
    assert.equal(ok.status, 200);
    const cookie = ok.headers['set-cookie'][0];
    assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Strict/); assert.match(cookie, /Secure/);
    const c = { Cookie: cookie.split(';')[0] };
    assert.equal((await req('/teacher', { headers: c })).status, 200);
    assert.equal((await req('/api/stats', { headers: c })).status, 200);
    assert.equal((await req('/api/stats', { headers: { ...c, Origin: 'https://evil.example' } })).status, 403);
    assert.equal((await req('/play')).status, 200); // học sinh vẫn vào chơi bình thường
  } finally { srv.kill(); }
});

test('online: trang đăng nhập không chặn việc gõ phím (onkeydown không được trả về false)', async () => {
  const srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(PORT + 1), TEACHER_PASSWORD: 'x' }, stdio: 'ignore' });
  try {
    let html = '';
    for (let i = 0; i < 30 && !html; i++) {
      html = await new Promise((ok) => http.get({ host: '127.0.0.1', port: PORT + 1, path: '/teacher', headers: { Host: 'math.example.com' } }, (res) => { let s = ''; res.on('data', (c) => { s += c; }); res.on('end', () => ok(s)); }).on('error', () => ok('')));
      if (!html) await new Promise((r) => setTimeout(r, 200));
    }
    assert.match(html, /onkeydown=e=>\{if\(e\.key==="Enter"\)go\(\)\}/);
    assert.doesNotMatch(html, /onkeydown=e=>e\.key/);
  } finally { srv.kill(); }
});

test('online: giáo viên tải được toàn bộ bộ câu hỏi, học sinh thì không', async () => {
  const srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(PORT + 2), TEACHER_PASSWORD: 'mk' }, stdio: 'ignore' });
  const get = (path, headers = {}, method = 'GET', body) => new Promise((ok, bad) => { const r = http.request({ host: '127.0.0.1', port: PORT + 2, path, method, headers: { Host: 'math.example.com', ...headers } }, (res) => { let s = ''; res.on('data', (c) => { s += c; }); res.on('end', () => ok({ status: res.statusCode, headers: res.headers, text: s })); }); r.on('error', bad); if (body) r.write(body); r.end(); });
  try {
    for (let i = 0; i < 30; i++) { try { await get('/api/info'); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
    assert.equal((await get('/api/sets/export')).status, 403);
    const login = await get('/api/login', {}, 'POST', '{"password":"mk"}');
    const cookie = login.headers['set-cookie'][0].split(';')[0];
    const ex = await get('/api/sets/export', { Cookie: cookie });
    assert.equal(ex.status, 200); assert.match(ex.headers['content-disposition'], /attachment/);
    assert.ok(Array.isArray(JSON.parse(ex.text)));
  } finally { srv.kill(); }
});
