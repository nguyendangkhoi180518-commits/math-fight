import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AVATARS, fighterSvg, portraitSvg } from '../public/fighter.js';

test('số nhân vật ở máy chủ khớp với số nhân vật đã vẽ', () => {
  const n = Number(readFileSync(new URL('../server.js', import.meta.url), 'utf8').match(/AVATAR_COUNT = (\d+)/)[1]);
  assert.equal(n, AVATARS.length); assert.equal(new Set(AVATARS).size, AVATARS.length);
});

test('mỗi nhân vật vẽ đủ khớp tay chân và mọi màu dùng đều có khai báo', () => {
  AVATARS.forEach((name, i) => {
    const svg = fighterSvg(i);
    for (const part of ['legF', 'legB', 'armF', 'armB', 'upper-body', 'head', 'e-n', 'e-h', 'e-k', 'e-w', 'm-n', 'm-h', 'm-w', 'm-k']) assert.ok(svg.includes(`class="${part}"`), `${name} thiếu ${part}`);
    for (const s of [svg, portraitSvg(i)]) {
      assert.ok(!/undefined|NaN/.test(s), `${name} có giá trị hỏng`);
      const ids = new Set([...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
      for (const [, id] of s.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(id), `${name} dùng màu chưa khai báo: ${id}`);
    }
  });
});
