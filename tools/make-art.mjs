// Vẽ sân đấu (tivi, điện thoại) và cúp thành file SVG: node tools/make-art.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const OUT = fileURLToPath(new URL('../public/assets/', import.meta.url)); mkdirSync(OUT, { recursive: true });
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const f = (n) => Math.round(n * 10) / 10;
const INK = '#0a1f2c';

// Mái cong: hai đầu hất lên. (cx, y) là giữa mép dưới mái, w nửa chiều rộng, h chiều cao.
const roof = (cx, y, w, h, top, fill, edge) => `<path d="M${cx - w} ${y - h * 0.35} Q${cx - w * 0.82} ${y} ${cx - w * 0.6} ${y} H${cx + w * 0.6} Q${cx + w * 0.82} ${y} ${cx + w} ${y - h * 0.35} Q${cx + w * 0.7} ${y - h * 0.42} ${cx + top} ${y - h} H${cx - top} Q${cx - w * 0.7} ${y - h * 0.42} ${cx - w} ${y - h * 0.35}Z" fill="${fill}"/><path d="M${cx - w} ${y - h * 0.35} Q${cx - w * 0.82} ${y} ${cx - w * 0.6} ${y} H${cx + w * 0.6} Q${cx + w * 0.82} ${y} ${cx + w} ${y - h * 0.35}" fill="none" stroke="${edge}" stroke-width="${f(h * 0.09)}" stroke-linecap="round"/>`;

// Khuê Văn Các (Văn Miếu, Hà Nội): biểu tượng của việc học, đứng trước mặt trời.
const gate = (cx, base, k) => {
  const X = (n) => f(cx + n * k), Y = (n) => f(base - n * k), W = (n) => f(n * k);
  const rays = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a); return `M${f(cx + c * 25 * k)} ${f(base - 205 * k + s * 25 * k)}L${f(cx + c * 40 * k)} ${f(base - 205 * k + s * 40 * k)}`; }).join('');
  return `<g><rect x="${X(-120)}" y="${Y(14)}" width="${W(240)}" height="${W(14)}" fill="#3b1a35"/>
  ${[-104, 72].map((x) => `<rect x="${X(x)}" y="${Y(142)}" width="${W(32)}" height="${W(130)}" fill="#6d2740"/><rect x="${X(x)}" y="${Y(142)}" width="${W(9)}" height="${W(130)}" fill="#8f3345"/>`).join('')}
  ${[-56, 38].map((x) => `<rect x="${X(x)}" y="${Y(142)}" width="${W(18)}" height="${W(130)}" fill="#501f3a"/>`).join('')}
  <rect x="${X(-116)}" y="${Y(156)}" width="${W(232)}" height="${W(16)}" fill="#8f3345"/>
  <rect x="${X(-78)}" y="${Y(252)}" width="${W(156)}" height="${W(98)}" fill="#a83a3f"/>
  <path d="M${X(-78)} ${Y(170)}H${X(78)}" stroke="#6d2740" stroke-width="${W(6)}"/>
  <circle cx="${cx}" cy="${Y(205)}" r="${W(41)}" fill="#ffd166"/><circle cx="${cx}" cy="${Y(205)}" r="${W(22)}" fill="none" stroke="#a83a3f" stroke-width="${W(6)}"/><path d="${rays}" stroke="#a83a3f" stroke-width="${W(5)}"/>
  ${[-78, 66].map((x) => `<rect x="${X(x)}" y="${Y(252)}" width="${W(12)}" height="${W(98)}" fill="#6d2740"/>`).join('')}
  ${roof(cx, base - 246 * k, 138 * k, 46 * k, 70 * k, '#4a1c3a', '#ff8a5c')}
  <rect x="${X(-60)}" y="${Y(312)}" width="${W(120)}" height="${W(24)}" fill="#8f3345"/>
  ${roof(cx, base - 306 * k, 104 * k, 50 * k, 44 * k, '#4a1c3a', '#ff8a5c')}
  <path d="M${X(-48)} ${Y(356)}q${W(4)} ${W(-16)} ${W(16)} ${W(-14)} M${X(48)} ${Y(356)}q${W(-4)} ${W(-16)} ${W(-16)} ${W(-14)}" stroke="#4a1c3a" stroke-width="${W(8)}" fill="none" stroke-linecap="round"/></g>`;
};
const lantern = (x, y, s, c = '#ff5a4e', d = '#c4313a') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -60V-34" stroke="#ffc53d" stroke-width="3"/><circle r="62" fill="#ff8a5c" opacity=".16"/><ellipse rx="36" ry="30" fill="${c}"/><path d="M-36 0A36 30 0 0 0 0 30A17 30 0 0 1 -17 0A17 30 0 0 1 0 -30A36 30 0 0 0 -36 0Z" fill="${d}"/><path d="M0 -30V30" stroke="${d}" stroke-width="3"/><rect x="-15" y="-37" width="30" height="9" rx="3" fill="#ffc53d"/><rect x="-15" y="28" width="30" height="9" rx="3" fill="#ffc53d"/><path d="M-8 38V60M0 38V68M8 38V60" stroke="#ffc53d" stroke-width="4" stroke-linecap="round"/></g>`;
// Khán giả: đầu + vai rời nhau, vài bạn đeo băng đầu hoặc giơ tay.
const crowd = (x0, x1, y, r, fill, slope) => { let s = '', band = ''; for (let x = x0; x < x1; x += r * 2.5) { const yy = y + slope(x) + rnd() * r * 0.7, rr = r * (0.8 + rnd() * 0.2);
  s += `<circle cx="${f(x)}" cy="${f(yy)}" r="${f(rr)}"/><path d="M${f(x - rr * 1.35)} ${f(yy + rr * 6)}V${f(yy + rr * 2)}Q${f(x - rr * 1.3)} ${f(yy + rr * 1.2)} ${f(x)} ${f(yy + rr * 1.2)}T${f(x + rr * 1.35)} ${f(yy + rr * 2)}V${f(yy + rr * 6)}Z"/>`;
  const q = rnd(); if (q < 0.3) { const d = rnd() < 0.5 ? -1 : 1; s += `<path d="M${f(x + d * rr)} ${f(yy + rr * 1.8)}L${f(x + d * rr * 1.75)} ${f(yy - rr * 1.1)}" stroke="${fill}" stroke-width="${f(rr * 0.6)}" stroke-linecap="round"/>`; }
  if (q > 0.5) band += `<path d="M${f(x - rr * 0.95)} ${f(yy - rr * 0.3)}H${f(x + rr * 0.95)}" stroke="${q > 0.75 ? '#c4505a' : '#d9a24a'}" stroke-width="${f(rr * 0.34)}" opacity=".75"/>`; }
  return `<g fill="${fill}">${s}${band}</g>`; };

function scene(W, H, floorY, { sun, k, stands, lanterns }) {
  const cx = W / 2, sy = floorY - sun * 0.62;
  const glow = [[2.9, '#123f52'], [2.25, '#1d5560'], [1.7, '#3f6a68'], [1.32, '#b8705a']].map(([m, c]) => `<circle cx="${cx}" cy="${f(sy)}" r="${f(sun * m)}" fill="${c}"/>`).join('');
  const stars = Array.from({ length: Math.round(W / 40) }, () => `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * floorY * 0.45)}" r="${f(1.2 + rnd() * 2.2)}"/>`).join('');
  let tiles = ''; const fh = H - floorY;
  for (let i = -14; i <= 14; i++) tiles += `M${f(cx + i * W * 0.055)} ${floorY}L${f(cx + i * W * 0.15)} ${H}`;
  for (const t of [0.1, 0.25, 0.47, 0.76]) tiles += `M0 ${f(floorY + fh * t)}H${W}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<defs><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0995f"/><stop offset=".35" stop-color="#b9694f"/><stop offset="1" stop-color="#5e2f42"/></linearGradient><linearGradient id="sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd166"/><stop offset="1" stop-color="#ff7a5c"/></linearGradient><clipPath id="sky"><rect width="${W}" height="${floorY}"/></clipPath></defs>
<rect width="${W}" height="${H}" fill="#0d2f42"/><g clip-path="url(#sky)">${glow}<g fill="#ffe9c2" opacity=".7">${stars}</g><circle cx="${cx}" cy="${f(sy)}" r="${sun}" fill="url(#sn)"/>
${gate(cx, floorY, k)}
${stands}</g>
<rect y="${floorY}" width="${W}" height="${fh}" fill="url(#fl)"/><path d="${tiles}" stroke="#5e2f42" stroke-width="3" opacity=".38" fill="none"/>
<ellipse cx="${cx}" cy="${f(floorY + fh * 0.5)}" rx="${f(W * 0.27)}" ry="${f(fh * 0.27)}" fill="none" stroke="#ffd166" stroke-width="7" opacity=".5"/>
<rect y="${floorY - 10}" width="${W}" height="16" fill="#ffc53d"/><rect y="${floorY + 2}" width="${W}" height="5" fill="#b8632f"/>
${lanterns}</svg>`;
}
// Khán đài hai bên cho màn hình tivi
const side = (dir) => { const mir = dir < 0 ? '' : ' transform="translate(1920 0) scale(-1 1)"'; const sl = (n) => (x) => (x / 640) * n;
  return `<g${mir}><path d="M0 430L640 640V770H0Z" fill="#15384a"/>${crowd(10, 600, 418, 21, '#1f4d5e', sl(190))}<path d="M0 535L650 690V770H0Z" fill="#0f2b3b"/>${crowd(0, 640, 520, 25, '#173d4e', sl(150))}<path d="M0 655L690 735V770H0Z" fill="#0a1f2c"/>${crowd(20, 660, 632, 29, '#0f2b3b', sl(80))}</g>`; };
const string = (pts, w) => `<path d="${pts}" stroke="#ffc53d" stroke-width="${w}" fill="none" opacity=".7"/>`;
writeFileSync(OUT + 'arena.svg', scene(1920, 1080, 760, { sun: 300, k: 1.12, stands: side(-1) + side(1),
  lanterns: string('M-20 150Q170 290 420 190M1940 150Q1750 290 1500 190', 4) + lantern(70, 262, 1) + lantern(215, 296, 1.15, '#ffc53d', '#e0912a') + lantern(350, 276, 0.9) + lantern(1850, 262, 1) + lantern(1705, 296, 1.15, '#ffc53d', '#e0912a') + lantern(1570, 276, 0.9) }));
writeFileSync(OUT + 'arena-phone.svg', scene(900, 1800, 1540, { sun: 330, k: 1.15,
  stands: `<path d="M0 1400L250 1500V1560H0ZM900 1400L650 1500V1560H900Z" fill="#0f2b3b"/>${crowd(0, 250, 1385, 24, '#173d4e', (x) => x * 0.4)}${crowd(660, 910, 1385, 24, '#173d4e', (x) => (900 - x) * 0.4)}`,
  lanterns: string('M-10 60Q120 170 290 -10M910 60Q780 170 610 -10', 4) + lantern(70, 170, 0.9) + lantern(185, 150, 0.75, '#ffc53d', '#e0912a') + lantern(830, 170, 0.9) + lantern(715, 150, 0.75, '#ffc53d', '#e0912a') }));

writeFileSync(OUT + 'trophy.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><g stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">
<path d="M66 58H34Q26 112 80 122M174 58H206Q214 112 160 122" fill="none" stroke-width="24"/><path d="M66 58H34Q26 112 80 122M174 58H206Q214 112 160 122" fill="none" stroke="#ffc53d" stroke-width="10"/>
<path d="M104 142H136L142 184H98Z" fill="#e0912a"/><path d="M60 34H180Q184 150 120 154Q56 150 60 34Z" fill="#ffc53d"/><path d="M72 184H168L176 214H64Z" fill="#ff5a4e"/></g>
<path d="M156 40H174Q176 130 126 147Q160 118 156 40Z" fill="#e0912a"/><path d="M76 46Q76 88 90 112" stroke="#fff6e3" stroke-width="9" stroke-linecap="round" fill="none" opacity=".85"/>
<path d="M120 58l10.500 21.500 23.500 3.300-17 16.600 4.100 23.500-21.100-11.200-21.100 11.200 4.100-23.500-17-16.600 23.500-3.300Z" fill="#fff6e3" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></svg>`);
console.log('Đã vẽ xong: arena.svg, arena-phone.svg, trophy.svg');
