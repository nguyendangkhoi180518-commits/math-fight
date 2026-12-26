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
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });

await send('Page.navigate', { url: base + '/tv' }); await wait(1200);
await run(`(async () => {
  const { fighterSvg } = await import('/fighter.js');
  document.body.innerHTML = '';
  document.body.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:0;overflow:hidden;background:#26225e';
  const states = ['', 'attack', 'kick', 'hurt', 'ko', 'win'].slice(0, 5);
  for (let av = 0; av < 4; av++) for (const st of ['', 'attack', 'hurt', 'ko', 'win']) {
    const cell = document.createElement('div'); cell.style.cssText = 'height:240px;display:grid;place-items:center;position:relative;overflow:hidden';
    const f = document.createElement('div'); f.className = 'fighter ' + st; f.style.cssText = 'width:150px;height:200px;--dir:1;--reach:0px;position:relative';
    f.innerHTML = fighterSvg(av); cell.append(f); document.body.append(cell);
  }
  await new Promise((r) => setTimeout(r, 100));
  document.getAnimations().forEach((a) => { const n = a.animationName; if (['p-up','p-fore','p-lean','p-leg'].includes(n)) { a.pause(); a.currentTime = 300; } });
})()`);
await wait(300); await shot('sheet');
console.log(errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no browser errors');
proc.kill(); process.exit(0);
