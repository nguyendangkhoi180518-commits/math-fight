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
const proc = spawn(chrome, ['--headless=new', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=9342', '--hide-scrollbars', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'mf-'))}`, 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 50 && !target; i++) { await wait(200); target = await fetch('http://127.0.0.1:9342/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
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
await send('Page.navigate', { url: base + '/tv' }); await wait(1500);
const code = await run('document.getElementById("code").textContent');
await run('document.dispatchEvent(new Event("click")); window.dispatchEvent(new Event("pointerdown"))'); await wait(800);
console.log('lobby:', await run('__music.mode + " running=" + __music.running'));
await post('join', { code, name: 'A', avatar: 0 }); await post('join', { code, name: 'B', avatar: 3 });
await run('document.getElementById("start").click()'); await wait(4200);
console.log('battle:', await run('__music.mode + " running=" + __music.running'));
await wait(16000);
console.log('late:', await run('__music.mode'));
console.log(errors.length ? errors.join('\n') : 'no browser errors');
proc.kill(); srv.close(); process.exit(0);
