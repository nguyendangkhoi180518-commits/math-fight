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
await shot('1-lobby');
const a = await post('join', { code, name: 'MINH' }), b = await post('join', { code, name: 'LAN' });
await wait(300); await shot('2-lobby-2-players');
const hostKey = await run('typeof hostKey'); // module scope: lấy khóa qua giao diện
await run('document.getElementById("total").value=6;document.getElementById("total").dispatchEvent(new Event("change"));document.getElementById("op").value="mul";document.getElementById("op").dispatchEvent(new Event("change"))');
await wait(300); await run('document.getElementById("start").click()');
await wait(1000); await shot('3-countdown');
await wait(2800);
const snap = async () => fetch(`${base}/api/events?code=${code}`).then(async (r) => { const rd = r.body.getReader(); const { value } = await rd.read(); rd.cancel(); return JSON.parse(new TextDecoder().decode(value).replace(/^data: /, '')); });
let s = await snap(); await shot('4-question');
const solve = (t) => { const [x, y] = t.split(' × ').map(Number); return x * y; };
await post('answer', { code, pid: a.pid, value: solve(s.question) });
await wait(330); await shot('5-hit-impact');
await wait(500); await shot('6-after-hit');
await wait(2400);
for (let i = 0; i < 4; i++) {
  s = await snap(); if (s.phase !== 'question') break;
  await post('answer', { code, pid: i === 2 ? b.pid : a.pid, value: solve(s.question) });
  await wait(i === 2 ? 700 : 2700);
}
await wait(1800); await shot('7-late');
await wait(2500); await shot('8-over');
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no browser errors');
proc.kill(); process.exit(0);
