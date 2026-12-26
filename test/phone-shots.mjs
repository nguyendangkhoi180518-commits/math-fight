// Chụp giao diện điện thoại ở vài cỡ màn hình: node test/phone-shots.mjs <thư mục>
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from '../server.js';
const out = process.argv[2] || 'shots-phone'; mkdirSync(out, { recursive: true });
const srv = createServer(); await new Promise((r) => srv.listen(0, r));
const base = `http://127.0.0.1:${srv.address().port}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const post = (route, body) => fetch(`${base}/api/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=9341', '--hide-scrollbars', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'mf-'))}`, 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 50 && !target; i++) { await wait(200); target = await fetch('http://127.0.0.1:9341/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const run = (expression) => send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }).then((d) => d.result?.result?.value);
const shot = async (name) => { const d = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, name + '.png'), Buffer.from(d.result.data, 'base64')); };
const sizes = (process.argv[3] || '390x844,360x640').split(',').map((s) => s.split('x').map(Number));
for (const [w, h] of sizes) {
  const tag = `${w}x${h}`;
  const room = await fetch(base + '/api/create').then((r) => r.json());
  await post('join', { code: room.code, name: 'AN', avatar: 1 });
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: base + '/play' }); await run('localStorage.clear();sessionStorage.clear()'); await send('Page.navigate', { url: base + '/play' }); await wait(1200); await shot(`${tag}-1-vao`);
  console.log(tag, 'vao: cao', await run('document.documentElement.scrollHeight'), '/', h);
  await run(`document.getElementById("code").value="${room.code}";document.getElementById("name").value="BÌNH";document.querySelector("#join button.go").click()`);
  await wait(700); await shot(`${tag}-2-cho`);
  console.log(tag, 'cho: cao', await run('document.documentElement.scrollHeight'), '/', h);
  await post('settings', { code: room.code, hostKey: room.hostKey, settings: { src: 'mau-tieng-anh', total: 5, seconds: 20 } });
  await post('start', { code: room.code, hostKey: room.hostKey }); await wait(4200);
  await shot(`${tag}-3-trac-nghiem`);
  console.log(tag, 'trac nghiem: cao', await run('document.documentElement.scrollHeight'), '/', h);
  const room2 = await fetch(base + '/api/create').then((r) => r.json());
  await post('join', { code: room2.code, name: 'AN', avatar: 1 });
  await run(`location.href="/play?ma=${room2.code}"`); await wait(1200);
  await run(`document.getElementById("code").value="${room2.code}";document.getElementById("name").value="BÌNH";document.querySelector("#join button.go").click()`); await wait(700);
  await post('settings', { code: room2.code, hostKey: room2.hostKey, settings: { src: 'math', op: 'mul', level: 2, total: 5, seconds: 20 } });
  await post('start', { code: room2.code, hostKey: room2.hostKey }); await wait(4200);
  await shot(`${tag}-4-nhap-so`);
  console.log(tag, 'nhap so: cao', await run('document.documentElement.scrollHeight'), '/', h);
}
proc.kill(); process.exit(0);
