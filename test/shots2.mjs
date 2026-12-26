// Chụp màn hình tivi qua Chrome không giao diện: node test/shots.mjs <thư mục>
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from '../server.js';

const out = process.argv[2] || 'shots'; mkdirSync(out, { recursive: true });
const srv = createServer(); await new Promise((r) => srv.listen(0, r));
const base = `http://127.0.0.1:${srv.address().port}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const post = (route, body) => fetch(`${base}/api/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=9340', '--hide-scrollbars', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'mf-'))}`, 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 50 && !target; i++) { await wait(200); target = await fetch('http://127.0.0.1:9340/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let id = 0; const pending = new Map(), errors = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value).join(' ')); };
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
const shot = async (name) => writeFileSync(join(out, name + '.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: base + '/tv' }); await wait(1500);
const code = await run('document.getElementById("code").textContent');
const a = await post('join', { code, name: 'MINH', avatar: 0 }), b = await post('join', { code, name: 'LAN', avatar: 3 });
await wait(300);
await run('document.getElementById("src").value="mau-tieng-anh";document.getElementById("src").dispatchEvent(new Event("change"))');
await wait(400); await shot('q1-lobby');
await run('document.getElementById("start").click()'); await wait(3900);
const snap = async (c) => fetch(base + '/api/events?code=' + c).then(async (r) => { const rd = r.body.getReader(); const { value } = await rd.read(); rd.cancel(); return JSON.parse(new TextDecoder().decode(value).replace(/^data: /, '')); });
let s = await snap(code); await shot('q2-question');
const right = { 'What color is the sky on a sunny day?': 'Blue' };
await post('answer', { code, pid: b.pid, value: 99 });
await wait(2200); s = await snap(code);
// trả lời đúng bằng cách thử từng đáp án
for (let i = 0; i < s.options.length; i++) { const r = await post('answer', { code, pid: a.pid, value: i }); if (r.correct) break; await wait(2100); }
await wait(450); await shot('q3-hit');
await wait(2600);
// --- điện thoại ---
const room = await fetch(base + '/api/create').then((r) => r.json());
const pa = await post('join', { code: room.code, name: 'AN', avatar: 1 });
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: base + '/play' }); await wait(1200); await shot('p1-join');
await run('document.getElementById("code").value="' + room.code + '";document.getElementById("name").value="BÌNH";document.querySelectorAll("input[name=av]")[2].checked=true;document.querySelector("#join button.go").click()');
await wait(600);
await post('settings', { code: room.code, hostKey: room.hostKey, settings: { src: 'mau-tieng-anh', total: 5, seconds: 20 } });
await post('start', { code: room.code, hostKey: room.hostKey }); await wait(4000);
await shot('p2-question');
await run('document.querySelectorAll("#choices button")[0].click()'); await wait(500); await shot('p3-answered');
console.log(errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no browser errors');
proc.kill(); process.exit(0);
