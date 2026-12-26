// 8 võ sĩ chibi vẽ bằng SVG, có khớp tay chân. Hoạt ảnh nằm trong fighter.css.
// Mỗi nhân vật có màu, đầu, thân và kiểu tay chân riêng nhưng dùng chung bộ khớp, nên mọi đòn đánh chạy cho cả 8.
const INK = '#14202e';
const L = `stroke="${INK}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"`;
const l = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="none"`;
const dark = (d, o = 0.22) => `<path d="${d}" fill="#1a1147" opacity="${o}"/>`;
const lite = (d, w = 5, o = 0.5) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;

/* ---------- Khuôn mặt: mắt thường (e-n), đau (e-h), bất tỉnh (e-k), vui (e-w) và bốn kiểu miệng ---------- */
function face(x, y, { iris = ['#6b3f1d', '#2b1509'], lash = 0, mouth = true, blush = '#ff6b6b', brow = INK, my = 33, mx = 27, line = INK } = {}) {
  const a = x + 5, b = x + 41, ey = y + 6, cx = x + mx, cy = y + my;
  const eye = (ex, w, h) => `<path d="M${ex - w} ${ey + 1} C${ex - w} ${ey - h} ${ex + w} ${ey - h - 2} ${ex + w} ${ey + 1} C${ex + w} ${ey + h} ${ex - w} ${ey + h} ${ex - w} ${ey + 1}Z" fill="#fff"/>
    <ellipse cx="${ex + 1.5}" cy="${ey + 1}" rx="${w * 0.72}" ry="${h * 0.74}" fill="${iris[1]}"/><path d="M${ex + 1.5 - w * 0.6} ${ey + 3} A${w * 0.62} ${h * 0.6} 0 0 0 ${ex + 1.5 + w * 0.6} ${ey + 3} Q${ex + 1.5} ${ey + 5} ${ex + 1.5 - w * 0.6} ${ey + 3}Z" fill="${iris[0]}"/>
    <circle cx="${ex + 4.5}" cy="${ey - 4}" r="3.3" fill="#fff"/><circle cx="${ex - 2}" cy="${ey + 6}" r="1.7" fill="#fff" opacity=".85"/>
    <path d="M${ex - w - 1.5} ${ey - 1} C${ex - w + 1} ${ey - h - 1} ${ex + w - 1} ${ey - h - 3} ${ex + w + 1.5} ${ey - 2}" fill="none" stroke="${line}" stroke-width="4.6" stroke-linecap="round"/>${lash ? `<path d="M${ex + (ex === a ? -w - 1 : w + 1)} ${ey - 3} l${ex === a ? -6 : 6} -5" stroke="${line}" stroke-width="3.4" stroke-linecap="round"/>` : ''}`;
  const s = `fill="none" stroke="${line}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"`;
  return `<g class="face">
  ${blush ? `<ellipse cx="${x - 5}" cy="${y + 25}" rx="9" ry="5" fill="${blush}" opacity=".38"/><ellipse cx="${x + 54}" cy="${y + 24}" rx="7" ry="5" fill="${blush}" opacity=".38"/>` : ''}
  <g class="e-n">${eye(a, 10, 14)}${eye(b, 9, 14)}</g>
  <g class="e-h" ${s}><path d="M${a - 9} ${ey - 9} L${a + 7} ${ey} L${a - 9} ${ey + 9}"/><path d="M${b + 8} ${ey - 9} L${b - 7} ${ey} L${b + 8} ${ey + 9}"/></g>
  <g class="e-k" ${s}><path d="M${a - 7} ${ey - 7} l14 14 M${a + 7} ${ey - 7} l-14 14"/><path d="M${b - 7} ${ey - 7} l14 14 M${b + 7} ${ey - 7} l-14 14"/></g>
  <g class="e-w" ${s}><path d="M${a - 10} ${ey + 5} Q${a} ${ey - 12} ${a + 10} ${ey + 5}"/><path d="M${b - 9} ${ey + 5} Q${b} ${ey - 12} ${b + 9} ${ey + 5}"/></g>
  ${brow ? `<g class="brows" fill="${brow}"><path d="M${a - 12} ${ey - 20} Q${a} ${ey - 22} ${a + 13} ${ey - 13} Q${a + 1} ${ey - 16} ${a - 12} ${ey - 20}Z" stroke="${brow}" stroke-width="2.5" stroke-linejoin="round"/><path d="M${b - 10} ${ey - 13} Q${b} ${ey - 22} ${b + 11} ${ey - 21} Q${b + 1} ${ey - 16} ${b - 10} ${ey - 13}Z" stroke="${brow}" stroke-width="2.5" stroke-linejoin="round"/></g>` : ''}
  ${mouth ? `<path class="m-n" d="M${cx - 10} ${cy} Q${cx + 2} ${cy + 7} ${cx + 12} ${cy - 5}" fill="none" stroke="${line}" stroke-width="3.6" stroke-linecap="round"/>
  <g class="m-h"><path d="M${cx - 9} ${cy + 1} Q${cx + 1} ${cy - 13} ${cx + 11} ${cy} Q${cx + 10} ${cy + 13} ${cx} ${cy + 13} Q${cx - 9} ${cy + 12} ${cx - 9} ${cy + 1}Z" fill="#7a1a2c" ${L}/><path d="M${cx - 5} ${cy + 8} Q${cx + 1} ${cy + 3} ${cx + 7} ${cy + 8} Q${cx + 1} ${cy + 13} ${cx - 5} ${cy + 8}Z" fill="#ff7d86"/></g>
  <g class="m-w"><path d="M${cx - 14} ${cy - 5} Q${cx + 1} ${cy - 1} ${cx + 15} ${cy - 7} Q${cx + 12} ${cy + 14} ${cx} ${cy + 14} Q${cx - 12} ${cy + 13} ${cx - 14} ${cy - 5}Z" fill="#7a1a2c" ${L}/><path d="M${cx - 10} ${cy - 2.5} Q${cx + 1} ${cy + 1} ${cx + 11} ${cy - 4} L${cx + 10} ${cy + 1} Q${cx + 1} ${cy + 5} ${cx - 9} ${cy + 2}Z" fill="#fff"/><path d="M${cx - 6} ${cy + 9} Q${cx + 1} ${cy + 4} ${cx + 7} ${cy + 9} Q${cx} ${cy + 14} ${cx - 6} ${cy + 9}Z" fill="#ff7d86"/></g>
  <path class="m-k" d="M${cx - 13} ${cy + 2} q4 -8 9 0 t9 0 t9 0" fill="none" stroke="${line}" stroke-width="3.8" stroke-linecap="round"/>` : ''}
  </g>`;
}
const nose = (x, y, c = '#d98d66') => `<path d="M${x - 1} ${y + 1} q4 4 7 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
// Đầu người nhìn nghiêng 3/4 về bên phải, có tai và bóng dưới cằm
const HEAD = 'M70 82 C66 46 94 32 126 33 C162 34 183 58 180 88 C179 109 168 124 150 132 C141 136 131 137 122 135 C94 131 73 112 70 82Z';
const human = (g) => `<path d="${HEAD}" fill="${g('skin')}" ${L}/>${dark('M72 92 C80 116 104 126 126 125 C150 124 168 112 178 96 C175 113 165 125 150 131 C141 135 131 136 122 134 C97 130 78 114 72 92Z', 0.16)}
  <path d="M78 82 C66 74 56 84 60 98 C63 109 74 111 80 103Z" fill="${g('skin')}" ${L}/><path d="M66 90 q7 0 8 9" ${l}/>`;

/* ---------- Tay và chân ---------- */
const HANDS = {
  // Găng đấm bốc
  glove: (x, g) => `<path d="M${x - 21} 234 C${x - 25} 214 ${x - 12} 207 ${x + 2} 208 C${x + 19} 208 ${x + 27} 220 ${x + 24} 236 C${x + 21} 252 ${x + 8} 256 ${x - 3} 254 C${x - 14} 253 ${x - 20} 246 ${x - 21} 234Z" fill="${g('hand')}" ${L}/>
    ${dark(`M${x - 18} 238 Q${x} 250 ${x + 22} 238 Q${x + 18} 252 ${x} 253 Q${x - 14} 251 ${x - 18} 238Z`)}${lite(`M${x - 14} 226 Q${x - 12} 215 ${x - 1} 214`, 5, 0.65)}
    <path d="M${x + 1} 224 C${x + 9} 218 ${x + 20} 222 ${x + 18} 232 C${x + 15} 240 ${x + 5} 239 ${x} 235" fill="${g('hand')}" ${L}/>
    <path d="M${x - 14} 202 H${x + 14} L${x + 16} 214 Q${x} 219 ${x - 16} 214Z" fill="${g('cuff')}" ${L}/>`,
  // Nắm đấm trần, quấn băng cổ tay
  fist: (x, g) => `<path d="M${x - 17} 228 C${x - 18} 215 ${x - 8} 211 ${x + 2} 211 C${x + 16} 211 ${x + 21} 220 ${x + 19} 232 C${x + 17} 245 ${x + 6} 248 ${x - 3} 247 C${x - 13} 246 ${x - 17} 239 ${x - 17} 228Z" fill="${g('hand')}" ${L}/>
    ${dark(`M${x - 14} 233 Q${x} 243 ${x + 17} 233 Q${x + 13} 245 ${x} 245 Q${x - 11} 244 ${x - 14} 233Z`, 0.16)}<path d="M${x - 8} 246 v-7 M${x + 1} 247 v-8 M${x + 9} 245 v-7" ${l}/>
    <path d="M${x - 2} 222 C${x + 6} 217 ${x + 17} 221 ${x + 14} 229 C${x + 10} 234 ${x + 3} 233 ${x - 3} 231" fill="${g('hand')}" ${L}/>
    <path d="M${x - 12} 190 H${x + 12} L${x + 14} 213 Q${x} 218 ${x - 14} 213Z" fill="${g('cuff')}" ${L}/><path d="M${x - 12} 198 L${x + 12} 194 M${x - 13} 206 L${x + 13} 202" ${l} opacity=".55"/>`,
  // Bàn tay thú: tròn, có vuốt nhỏ
  paw: (x, g) => `<path d="M${x - 19} 230 C${x - 21} 214 ${x - 9} 209 ${x + 2} 209 C${x + 17} 209 ${x + 23} 219 ${x + 21} 233 C${x + 18} 247 ${x + 7} 250 ${x - 3} 249 C${x - 14} 248 ${x - 18} 241 ${x - 19} 230Z" fill="${g('hand')}" ${L}/>
    ${dark(`M${x - 16} 234 Q${x} 245 ${x + 19} 234 Q${x + 15} 247 ${x} 247 Q${x - 12} 246 ${x - 16} 234Z`, 0.16)}<path d="M${x - 8} 248 v-8 M${x + 2} 249 v-9 M${x + 11} 246 v-8" ${l}/>
    <path d="M${x - 13} 194 H${x + 13} L${x + 15} 211 Q${x} 216 ${x - 15} 211Z" fill="${g('cuff')}" ${L}/><path d="M${x - 13} 203 H${x + 14}" ${l} opacity=".5"/>`,
  // Nắm đấm máy
  robot: (x, g) => `<rect x="${x - 21}" y="211" width="43" height="38" rx="12" fill="${g('hand')}" ${L}/>${dark(`M${x - 19} 235 H${x + 20} V240 Q${x + 19} 247 ${x + 10} 247 H${x - 9} Q${x - 18} 247 ${x - 19} 240Z`)}
    <path d="M${x - 9} 249 V238 M${x + 1} 249 V238 M${x + 11} 249 V238" ${l}/><rect x="${x - 2}" y="218" width="22" height="13" rx="6" fill="${g('hand')}" ${L}/>${lite(`M${x - 14} 226 V221 Q${x - 13} 218 ${x - 9} 217`, 4, 0.8)}
    <path d="M${x - 16} 190 H${x + 16} L${x + 18} 212 H${x - 18}Z" fill="${g('cuff')}" ${L}/><path d="M${x - 8} 201 H${x + 9}" stroke="#4ff0ff" stroke-width="5" stroke-linecap="round"/>`,
};
const FEET = {
  boot: (x, g) => `<path d="M${x - 17} 300 V287 C${x - 17} 279 ${x - 14} 274 ${x - 13} 268 H${x + 13} C${x + 13} 278 ${x + 19} 282 ${x + 28} 285 C${x + 38} 288 ${x + 40} 294 ${x + 39} 300Z" fill="${g('shoe')}" ${L}/>${dark(`M${x - 15} 294 Q${x + 10} 288 ${x + 37} 295 V299 H${x - 15}Z`)}
    <path d="M${x - 19} 299 H${x + 40} V303 Q${x + 40} 306 ${x + 36} 306 H${x - 15} Q${x - 19} 306 ${x - 19} 302Z" fill="${g('sole')}" ${L}/><path d="M${x - 14} 262 H${x + 14} L${x + 15} 273 Q${x} 277 ${x - 15} 273Z" fill="${g('cuff')}" ${L}/>${lite(`M${x + 17} 288 Q${x + 26} 290 ${x + 31} 293`, 4)}`,
  bare: (x, g) => `<path d="M${x - 15} 305 C${x - 19} 292 ${x - 13} 284 ${x - 11} 274 H${x + 11} C${x + 11} 284 ${x + 20} 288 ${x + 29} 291 C${x + 39} 295 ${x + 38} 305 ${x + 32} 305Z" fill="${g('shoe')}" ${L}/>${dark(`M${x - 14} 299 Q${x + 10} 294 ${x + 35} 300 L${x + 31} 304 H${x - 14}Z`, 0.16)}<path d="M${x + 20} 304 v-6 M${x + 28} 304 v-6" ${l}/>
    <path d="M${x - 13} 262 H${x + 13} L${x + 14} 279 Q${x} 283 ${x - 14} 279Z" fill="${g('cuff')}" ${L}/><path d="M${x - 13} 268 L${x + 13} 272" ${l} opacity=".5"/>`,
  hoof: (x, g) => `<path d="M${x - 13} 270 H${x + 13} L${x + 19} 288 H${x - 15}Z" fill="${g('skin')}" ${L}/><path d="M${x - 16} 287 H${x + 21} L${x + 28} 306 H${x - 19}Z" fill="${g('shoe')}" ${L}/><path d="M${x + 9} 305 L${x + 6} 294" ${l}/>${lite(`M${x - 10} 292 L${x - 12} 299`, 4, 0.35)}`,
  robot: (x, g) => `<path d="M${x - 20} 304 V290 Q${x - 20} 276 ${x - 6} 276 H${x + 10} Q${x + 34} 280 ${x + 38} 304Z" fill="${g('shoe')}" ${L}/>${dark(`M${x - 18} 296 H${x + 35} L${x + 36} 302 H${x - 18}Z`)}<path d="M${x + 6} 286 H${x + 18}" stroke="#4ff0ff" stroke-width="5" stroke-linecap="round"/><rect x="${x - 15}" y="262" width="30" height="16" rx="7" fill="${g('cuff')}" ${L}/>`,
};

/* ---------- Thân ---------- */
const TORSO = 'M80 156 C79 136 90 127 106 125 H138 C154 127 164 136 163 156 C162 176 157 190 156 210 C145 219 98 219 86 210 C86 190 81 176 80 156Z';
const torsoShade = dark('M81 156 C80 140 88 131 98 127 C91 152 93 188 103 216 C96 215 90 213 87 210 C87 190 82 176 81 156Z');
const belt = (g, knot = true) => `<path d="M85 194 Q121 204 158 194 L157 211 Q121 221 86 211Z" fill="${g('belt')}" ${L}/>${lite('M96 203 Q108 206 116 206', 3.5, 0.45)}${knot ? `<path d="M130 209 C124 222 121 232 122 243 L134 245 C134 232 137 222 139 211Z M137 209 C142 218 148 226 153 238 L163 232 C158 221 152 212 146 206Z" fill="${g('belt')}" ${L}/><path d="M125 236 l10 1 M149 229 l9 -5" stroke="#fff" stroke-width="3" opacity=".7"/><rect x="126" y="194" width="21" height="19" rx="7" fill="${g('belt')}" ${L}/>` : ''}`;
// Vạt áo võ chéo
const lapel = (g) => `<path d="M103 126 C107 152 118 176 132 196 L147 196 C137 176 131 160 133 146 L142 126 H132 L123 144 L113 126Z" fill="${g('trim')}" ${L}/><path d="M133 146 L123 144" ${l}/>`;

/* ---------- 8 nhân vật ---------- */
const CHARS = [
  { name: 'Ninja', hand: 'fist', foot: 'boot',
    c: { skin: ['#ffe2c4', '#f3b98d'], hair: ['#3d4f8f', '#161b3a'], suit: ['#4a86ff', '#1c43b5'], sleeve: ['#5a94ff', '#234dc4'], pants: ['#2c4ba8', '#16265f'], belt: ['#ff6257', '#c3272f'], trim: ['#e9f1ff', '#b4c6ee'], hand: ['#ffe2c4', '#f0b487'], cuff: ['#eef3ff', '#bccbed'], shoe: ['#28356e', '#121a3d'], sole: ['#ff6257', '#c3272f'], metal: ['#f7fbff', '#93a6c4'] },
    back: (g) => `<g class="flap"><path d="M98 120 C66 112 40 122 12 104 C18 126 34 136 52 138 C40 146 28 146 18 144 C36 166 74 162 102 142Z" fill="${g('belt')}" ${L}/>${dark('M98 132 C74 140 50 140 30 130 C40 138 46 138 56 138 C46 146 36 148 26 148 C46 162 76 158 100 142Z')}</g>`,
    chest: (g) => `${lapel(g)}<path d="M84 142 L152 194 L157 186 L92 132Z" fill="#17234f" ${L}/><circle cx="112" cy="160" r="7" fill="${g('metal')}" ${L}/><path d="M84 124 C100 116 146 116 160 126 C160 140 144 147 122 146 C98 146 84 138 84 124Z" fill="${g('belt')}" ${L}/>${dark('M88 134 C104 144 142 144 158 132 C154 142 140 146 122 145 C102 145 90 141 88 134Z')}`,
    head: (g) => `${human(g)}
      <path d="M64 78 C52 70 44 74 34 66 C42 60 46 58 50 54 C44 48 42 42 40 32 C52 38 58 38 64 36 C64 26 66 18 74 8 C80 18 86 22 92 24 C96 14 104 6 118 0 C118 10 122 16 128 20 C138 12 150 10 164 12 C158 20 158 26 162 32 C172 32 180 36 188 46 C180 48 178 52 182 62 C184 70 184 78 180 84 C174 70 164 64 154 62 L146 70 L138 60 L124 72 L114 60 C102 62 92 68 86 78 L82 92 C74 92 68 86 64 78Z" fill="${g('hair')}" ${L}/>
      ${lite('M74 34 C78 28 84 34 92 34 M108 26 C112 20 120 28 130 30 M58 60 C62 54 68 54 72 50', 4.5, 0.32)}
      <path d="M68 76 C98 60 150 56 181 70 L181 84 C150 70 100 74 71 90Z" fill="${g('suit')}" ${L}/><path d="M104 63 C122 59 144 59 158 62 L158 78 C144 75 122 75 105 80Z" fill="${g('metal')}" ${L}/><path d="M131 63 l3 5 l5 1 l-4 4 l1 5 l-5 -3 l-5 3 l1 -5 l-4 -4 l6 -1Z" fill="#1c43b5"/>
      ${face(105, 92, { iris: ['#5aa8ff', '#143a8c'], my: 31 })}${nose(131, 111)}`,
  },
  { name: 'Hồng', hand: 'glove', foot: 'boot',
    c: { skin: ['#ffe9d6', '#f7c1a0'], hair: ['#a2467f', '#4b1649'], suit: ['#ffffff', '#ecd3e2'], sleeve: ['#ffffff', '#ecd3e2'], pants: ['#ffffff', '#e3c5d8'], belt: ['#ff5b93', '#c31f5c'], trim: ['#ff7fab', '#dc3b74'], hand: ['#ff6f9f', '#cc2a63'], cuff: ['#ffffff', '#e9cddd'], shoe: ['#ff6f9f', '#b8235a'], sole: ['#ffffff', '#e3c5d8'], gold: ['#ffe27a', '#e79a1e'] },
    back: (g) => `<g class="flap"><path d="M92 46 C54 22 18 44 20 84 C21 112 38 122 30 154 C52 148 66 128 64 106 C78 112 88 96 98 80Z" fill="${g('hair')}" ${L}/>${lite('M36 66 C32 86 46 104 46 124 M54 54 C46 70 54 84 58 94', 4.5, 0.28)}</g>`,
    chest: (g) => `${lapel(g)}<path d="M92 158 q6 -9 11 0 q9 3 2 9 q1 10 -7 6 q-8 4 -7 -5 q-7 -6 1 -10Z" fill="${g('trim')}" stroke="${INK}" stroke-width="2.2"/><circle cx="98" cy="164" r="2.6" fill="#ffe27a"/>`,
    head: (g) => `${human(g)}
      <path d="M72 100 C58 58 78 22 126 22 C170 22 192 54 180 96 C178 78 172 68 160 58 C158 68 150 74 140 76 C142 68 142 62 138 56 C126 72 104 76 90 74 C84 84 82 96 84 110 C78 110 74 106 72 100Z" fill="${g('hair')}" ${L}/>${lite('M88 50 C98 38 114 33 130 34', 6.5, 0.35)}<path d="M138 56 C134 48 128 44 120 42" ${l} opacity=".6"/>
      <path d="M92 44 C74 34 70 18 78 8 C92 10 102 22 102 36 C112 24 126 22 134 32 C130 46 112 52 98 48Z" fill="${g('belt')}" ${L}/><path d="M84 18 q8 8 12 20 M124 34 q-12 2 -22 8" ${l} opacity=".6"/><circle cx="98" cy="43" r="8" fill="${g('gold')}" ${L}/>
      ${face(105, 90, { iris: ['#ff8ec0', '#7a1f55'], lash: 1, brow: '#4b1649', blush: '#ff5b7f' })}${nose(131, 109)}<circle cx="70" cy="112" r="4.5" fill="${g('gold')}" stroke="${INK}" stroke-width="2.4"/>`,
  },
  { name: 'Robo', hand: 'robot', foot: 'robot',
    c: { skin: ['#8fa3bf', '#54678a'], hair: ['#ffffff', '#c3d1e4'], suit: ['#ffffff', '#b9c9de'], sleeve: ['#ff8a3c', '#d9541a'], pants: ['#7e92b0', '#44567a'], belt: ['#4a5c80', '#27355a'], trim: ['#ff9a4a', '#dd571b'], hand: ['#ffffff', '#b5c6dc'], cuff: ['#ff9a4a', '#d9541a'], shoe: ['#ffffff', '#aebfd8'], sole: ['#4a5c80', '#27355a'], glass: ['#1d3a66', '#081426'], core: ['#d9ffff', '#19c8ee'] },
    back: (g) => `<g class="flap"><path d="M52 134 H84 V194 H60 Q50 192 50 180Z" fill="${g('belt')}" ${L}/><path d="M56 148 H78 M56 160 H78" stroke="#4ff0ff" stroke-width="4" stroke-linecap="round" opacity=".8"/><path d="M58 194 l4 14 h12 l4 -14Z" fill="${g('trim')}" ${L}/></g>`,
    chest: (g) => `<path d="M94 140 Q121 132 150 140 L146 178 Q121 188 98 178Z" fill="${g('hair')}" ${L}/><circle cx="123" cy="158" r="14" fill="${g('belt')}" ${L}/><circle cx="123" cy="158" r="8.5" fill="${g('core')}"/><circle cx="120" cy="155" r="2.5" fill="#fff"/><path d="M100 184 H146" stroke="${INK}" stroke-width="2.4" opacity=".5"/>`,
    beltless: (g) => `<path d="M88 196 Q121 204 155 196 L153 211 Q121 220 90 211Z" fill="${g('belt')}" ${L}/><rect x="110" y="197" width="26" height="16" rx="5" fill="${g('trim')}" ${L}/>`,
    head: (g) => `<path d="M122 36 C120 24 116 20 110 14" fill="none" ${L} stroke-width="6"/><circle cx="108" cy="11" r="9" fill="${g('trim')}" ${L}/>${lite('M104 9 q2 -3 5 -3', 3, 0.8)}
      <path d="M66 86 C64 46 84 32 124 32 C166 32 186 48 184 86 C184 118 170 134 124 134 C82 134 68 118 66 86Z" fill="${g('hair')}" ${L}/>${dark('M68 98 C74 122 96 126 126 126 C158 126 178 118 183 96 C182 122 166 133 124 133 C86 133 70 120 68 98Z', 0.2)}
      <path d="M108 33 L112 52 H136 L142 33 C130 32 118 32 108 33Z" fill="${g('trim')}" ${L}/>
      <rect x="54" y="72" width="22" height="36" rx="9" fill="${g('trim')}" ${L}/><path d="M61 82 V98" ${l}/>
      <path d="M84 84 C83 64 96 58 132 58 C168 58 178 64 178 84 C178 108 168 117 132 117 C96 117 85 108 84 84Z" fill="${g('glass')}" ${L}/><path d="M94 74 C98 66 110 64 124 63" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/><path d="M150 112 L170 70 Q175 78 174 90 Q171 108 150 112Z" fill="#fff" opacity=".08"/>
      ${robotFace(110, 80)}${lite('M80 60 C86 48 96 43 104 42', 6, 0.9)}`,
  },
  { name: 'Mèo', hand: 'glove', foot: 'bare',
    c: { skin: ['#ffb65c', '#ee7d22'], hair: ['#fff6e6', '#f6d9ae'], suit: ['#35d3bd', '#0e8b83'], sleeve: ['#43dcc6', '#12968c'], pants: ['#13857f', '#0a5357'], belt: ['#ffd451', '#e09417'], trim: ['#fff6e6', '#efd3a2'], hand: ['#ff6a5b', '#c62a30'], cuff: ['#fff6e6', '#f0d5a8'], shoe: ['#fff6e6', '#f0cf9c'], sole: ['#fff6e6', '#f0cf9c'], pink: ['#ffb0b8', '#f4748a'] },
    back: (g) => `<g class="flap"><path d="M92 204 C50 214 14 196 14 160 C14 138 24 122 42 116 C50 128 46 138 42 148 C40 168 62 178 92 176Z" fill="${g('skin')}" ${L}/><path d="M16 146 C20 130 28 120 42 116 C49 126 47 136 43 144 C34 150 24 150 16 146Z" fill="${g('hair')}" ${L}/><path d="M22 178 l14 -8 M40 194 l10 -14 M62 202 l6 -16" stroke="#c85a12" stroke-width="6" stroke-linecap="round"/></g>`,
    chest: (g) => `${lapel(g)}`,
    head: (g) => `<path d="M72 74 C58 48 58 22 66 4 C86 10 104 26 112 44Z" fill="${g('skin')}" ${L}/><path d="M78 58 C70 42 70 30 73 20 C84 26 94 36 98 46Z" fill="${g('pink')}"/>
      <path d="M142 42 C154 22 172 8 192 4 C196 28 194 52 182 74Z" fill="${g('skin')}" ${L}/><path d="M154 44 C162 32 172 24 182 20 C184 36 182 48 176 60Z" fill="${g('pink')}"/>
      <path d="M64 92 L52 86 L62 80 C62 48 90 34 126 34 C162 34 190 50 189 84 L198 92 L186 98 C180 122 156 136 124 136 C90 136 68 120 64 92Z" fill="${g('skin')}" ${L}/>${dark('M66 98 C76 120 100 127 126 127 C152 127 176 118 186 98 C180 122 156 135 124 135 C92 135 72 120 66 98Z', 0.15)}
      <path d="M128 36 C124 48 126 56 131 62 C137 56 140 48 138 36Z M108 37 C106 46 110 52 116 57 C119 50 119 42 118 36Z M150 38 C150 46 148 52 146 57 C154 53 160 48 162 42Z M64 100 l16 -3 l-12 12Z M187 92 l-10 2 l7 8Z" fill="#c85a12"/>
      <path d="M100 114 C100 98 122 92 136 98 C152 91 170 98 168 113 C166 128 150 133 134 133 C116 133 101 127 100 114Z" fill="${g('hair')}"/>
      ${lite('M84 56 C90 48 98 45 104 44', 6, 0.5)}
      ${face(106, 82, { iris: ['#a6f06a', '#1c5a2c'], my: 38, mx: 28, blush: '#ff5b5b', brow: '#8a3a08' })}
      <path d="M128 102 C132 99 140 99 143 102 C143 107 138 110 135.5 110 C133 110 128 107 128 102Z" fill="#f4748a" ${L} stroke-width="2.6"/>
      <path d="M176 106 l24 -4 M175 113 l23 5 M90 110 l-26 -2 M91 117 l-23 7" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
    front: (g) => `<path d="M92 134 C108 144 142 144 156 134" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M92 134 C108 144 142 144 156 134" fill="none" stroke="#e23b3f" stroke-width="6.5" stroke-linecap="round"/><circle cx="130" cy="146" r="9" fill="${g('belt')}" ${L}/><path d="M124 146 h12 M130 148 v5" ${l}/>`,
  },
  { name: 'Rồng', hand: 'paw', foot: 'bare',
    c: { skin: ['#7ee06a', '#1f9a55'], hair: ['#fff3c0', '#f1c65e'], suit: ['#7ee06a', '#1f9a55'], sleeve: ['#8be877', '#27a35b'], pants: ['#e8413f', '#9c1a2f'], belt: ['#ffd451', '#e09417'], trim: ['#fff3c0', '#f0c96a'], hand: ['#8be877', '#27a35b'], cuff: ['#ffd451', '#de9018'], shoe: ['#7ee06a', '#1f9a55'], sole: ['#fff3c0', '#f1c65e'], fire: ['#ffb13d', '#ee4b2b'] },
    back: (g) => `<g class="flap"><path d="M94 206 C56 222 20 208 10 172 C24 182 34 178 40 170 C46 184 68 186 92 178Z" fill="${g('skin')}" ${L}/><path d="M10 172 C-2 164 0 148 8 138 C12 146 18 148 26 146 C28 156 24 168 10 172Z" fill="${g('fire')}" ${L}/></g>
      <path d="M92 140 C70 112 44 104 18 112 C26 120 28 126 26 134 C36 134 42 138 44 146 C54 144 60 150 62 158 C74 154 84 156 94 164Z" fill="${g('fire')}" ${L}/><path d="M88 146 C70 128 50 118 30 116 M84 152 C68 142 56 138 46 140" ${l} opacity=".5"/>`,
    chest: (g) => `<path d="M106 128 C102 160 106 190 114 214 H144 C152 188 152 156 144 128 C132 124 118 124 106 128Z" fill="${g('hair')}" ${L}/><path d="M105 148 Q126 156 148 148 M106 168 Q126 176 149 168 M110 187 Q126 194 147 187" ${l} opacity=".5"/>`,
    head: (g) => `<path d="M70 58 C56 48 46 48 34 38 C36 56 44 66 52 70 C42 74 36 82 32 94 C48 92 58 96 68 104 C66 112 68 120 74 126 L96 112 L92 52Z" fill="${g('fire')}" ${L}/><path d="M42 48 q14 10 28 14 M42 88 q14 -6 28 -2" ${l} opacity=".5"/>
      <path d="M92 48 C78 34 76 16 84 0 C98 6 112 20 114 40Z M146 40 C148 20 162 6 178 2 C184 18 180 36 164 50Z" fill="${g('hair')}" ${L}/><path d="M82 18 q9 3 14 -3 M84 32 q12 3 20 -5 M180 18 q-9 4 -14 -1 M176 34 q-10 3 -18 -4" ${l} opacity=".6"/>
      <path d="M70 80 C68 50 94 36 126 36 C160 36 180 52 180 78 C194 84 202 96 200 108 C197 128 170 138 134 137 C96 136 72 118 70 80Z" fill="${g('skin')}" ${L}/>
      <path d="M106 112 C112 100 134 98 150 96 C172 94 196 94 199 108 C197 127 170 137 136 136 C116 135 102 126 106 112Z" fill="${g('hair')}" ${L}/>${dark('M108 118 C130 130 176 128 198 112 C194 128 168 136 136 135 C120 135 108 128 108 118Z', 0.13)}
      <path d="M170 101 q5 -4 8 1 M186 101 q5 -3 7 2" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/>
      <path d="M118 40 l8 -9 l8 9 M92 118 a5 5 0 1 0 1 0 M84 104 a4 4 0 1 0 1 0" fill="#157a45" stroke="#157a45" stroke-width="2"/>${lite('M86 62 C92 50 102 46 110 45', 6, 0.5)}
      ${face(108, 74, { iris: ['#ffd23f', '#a03a10'], my: 45, mx: 44, blush: null, brow: '#0f5e38' })}<path d="M136 117 l4 7 l5 -6Z" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
  },
  { name: 'Trâu', hand: 'glove', foot: 'hoof', bulk: 1.12,
    c: { skin: ['#9a93b8', '#534a78'], hair: ['#5d3f86', '#2c1a4a'], suit: ['#c9763a', '#7c3a16'], sleeve: ['#9a93b8', '#574e7d'], pants: ['#4f6b3a', '#27401f'], belt: ['#ff5f52', '#b8242e'], trim: ['#ffe0a3', '#dba24c'], hand: ['#ff8a2e', '#c74a12'], cuff: ['#fff0cf', '#dcb878'], shoe: ['#4a3b57', '#211930'], sole: ['#4a3b57', '#211930'], horn: ['#fff6df', '#cdb084'], muzzle: ['#dcd2e6', '#a79bbf'], gold: ['#ffe27a', '#e08e17'] },
    back: (g) => `<g class="flap"><path d="M92 196 C64 200 44 190 34 168" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M92 196 C64 200 44 190 34 168" fill="none" stroke="#6d6492" stroke-width="6.5" stroke-linecap="round"/><path d="M38 174 C22 174 14 160 18 144 C30 146 42 156 42 168Z" fill="${g('hair')}" ${L}/></g>`,
    chest: (g) => `<path d="M104 126 C100 156 104 186 112 213 H140 C150 186 152 156 142 126Z" fill="${g('skin')}" ${L}/><path d="M108 156 Q124 164 144 155 M126 162 V196 M112 178 q14 5 30 0" ${l} opacity=".45"/><path d="M92 146 l4 40 M154 146 l-3 40" stroke="#ffe0a3" stroke-width="3" stroke-dasharray="5 5" opacity=".8"/>`,
    head: (g) => `<path d="M88 60 C56 66 26 50 20 12 C44 30 70 32 96 36Z" fill="${g('horn')}" ${L}/><path d="M158 36 C184 32 208 28 226 8 C224 48 200 66 166 62Z" fill="${g('horn')}" ${L}/><path d="M44 34 q-4 5 -3 10 M62 40 q-4 6 -3 11 M208 34 q5 6 3 14 M192 40 q5 8 3 18" ${l} opacity=".5"/>
      <path d="M76 74 C56 66 40 72 34 84 C46 96 64 98 80 92Z" fill="${g('skin')}" ${L}/><path d="M70 80 C58 76 50 80 46 84 C54 90 64 90 72 87Z" fill="#e8a0b0" opacity=".8"/>
      <path d="M70 78 C70 48 96 34 128 34 C162 34 184 50 182 80 C194 90 198 104 192 116 C182 134 158 140 132 139 C98 137 70 116 70 78Z" fill="${g('skin')}" ${L}/>
      <path d="M96 116 C96 102 118 97 144 97 C174 97 194 102 193 114 C190 132 162 139 136 138 C112 138 96 130 96 116Z" fill="${g('muzzle')}" ${L}/>${dark('M99 121 C122 134 172 132 191 118 C184 132 160 137 136 137 C116 137 102 131 99 121Z', 0.14)}
      <ellipse cx="134" cy="107" rx="5" ry="4" fill="${INK}"/><ellipse cx="164" cy="106" rx="5" ry="4" fill="${INK}"/><path d="M140 110 C138 124 160 124 158 109" fill="none" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/><path d="M140 110 C138 124 160 124 158 109" fill="none" stroke="#ffc53d" stroke-width="4" stroke-linecap="round"/>
      <path d="M94 56 C92 38 104 22 122 18 C120 24 122 28 126 30 C134 20 146 18 158 22 C152 28 152 32 156 38 C160 48 154 56 146 60 L138 50 L130 62 L120 50 L110 62Z" fill="${g('hair')}" ${L}/>${lite('M106 42 C110 34 116 30 120 30 M138 34 q6 -4 10 -3', 4.5, 0.3)}
      ${face(106, 74, { iris: ['#ffb35c', '#4a1f10'], my: 52, mx: 20, blush: null, brow: '#2c1a4a' })}`,
  },
  { name: 'Tí', hand: 'fist', foot: 'bare',
    c: { skin: ['#f6c596', '#d18a55'], hair: ['#4a372f', '#1c1210'], suit: ['#a5673f', '#5e3119'], sleeve: ['#b0714a', '#6a3a20'], pants: ['#3f3b52', '#1f1c30'], belt: ['#ffd451', '#df9216'], trim: ['#ffffff', '#d5dbe6'], hand: ['#f6c596', '#cf8851'], cuff: ['#fff6e3', '#dcc79c'], shoe: ['#f6c596', '#cf8851'], sole: ['#f6c596', '#cf8851'], hat: ['#fff0bd', '#d9a04a'], leaf: ['#8fdc5c', '#2f8f3f'] },
    back: () => '',
    chest: (g) => `<path d="M122 128 V214" ${l}/><g fill="${g('belt')}" stroke="${INK}" stroke-width="2.2"><circle cx="128" cy="160" r="3.6"/><circle cx="128" cy="176" r="3.6"/></g><path d="M136 172 h16 v13 q-8 5 -16 0Z" fill="${g('sleeve')}" stroke="${INK}" stroke-width="2.4"/>
      <path d="M86 126 C100 116 146 116 158 126 C160 140 144 148 122 148 C98 148 84 140 86 126Z" fill="${g('trim')}" ${L}/><path d="M92 124 l10 20 M104 121 l10 26 M117 120 l9 27 M130 120 l8 26 M143 122 l6 20 M88 134 C104 144 144 144 158 132 M94 125 C108 133 140 133 154 124" stroke="#2b3350" stroke-width="3" fill="none" opacity=".85"/>
      <path d="M100 144 L92 176 L106 180 L114 147Z" fill="${g('trim')}" ${L}/><path d="M97 156 l14 3 M95 166 l14 3 M104 146 l-6 32" stroke="#2b3350" stroke-width="2.8" opacity=".85"/>`,
    head: (g) => `${human(g)}
      <path d="M72 98 C62 70 74 50 100 46 H160 C178 54 184 72 179 92 C174 80 170 74 164 70 L156 78 L148 68 L136 78 L126 66 L112 78 L104 68 C94 74 86 86 84 104 C78 106 74 104 72 98Z" fill="${g('hair')}" ${L}/>
      ${face(105, 92, { iris: ['#b0713a', '#2f1608'], my: 31, blush: '#e8553f' })}${nose(131, 111, '#a9683c')}<path d="M88 116 h.1 M94 121 h.1 M100 116 h.1" stroke="#a35a30" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M36 74 C62 46 92 20 122 -4 C156 16 188 42 214 70 C180 58 146 54 122 56 C92 56 62 62 36 74Z" fill="${g('hat')}" ${L}/><path d="M122 -4 C104 20 84 44 64 63 M122 -4 C114 18 104 40 98 57 M122 -4 C126 16 130 36 132 55 M122 -4 C140 18 156 38 168 58" stroke="#a86f28" stroke-width="2.2" fill="none" opacity=".6"/><path d="M92 23 C112 17 134 16 152 20 M66 47 C100 36 146 34 184 46" stroke="#a86f28" stroke-width="2.6" fill="none" opacity=".7"/>
      ${lite('M84 36 C96 26 106 16 114 9', 5, 0.65)}<path d="M36 74 C62 62 92 56 122 56 C146 54 180 58 214 70 C184 66 150 64 122 65 C92 65 62 68 36 74Z" fill="#8a5620" ${L}/>
      <path d="M150 128 q18 -4 30 8 q-14 6 -30 -3Z" fill="${g('leaf')}" ${L} stroke-width="2.6"/><path d="M142 124 L160 131" stroke="#2f8f3f" stroke-width="3" stroke-linecap="round"/>`,
  },
  { name: 'Sao', hand: 'glove', foot: 'boot',
    c: { skin: ['#ffdcb8', '#eba679'], hair: ['#ffa04d', '#c2461a'], suit: ['#ffffff', '#c9cdec'], sleeve: ['#ffffff', '#c9cdec'], pants: ['#ffffff', '#bfc4e6'], belt: ['#8d63ff', '#4a27b8'], trim: ['#a37dff', '#5a34cf'], hand: ['#a37dff', '#5a34cf'], cuff: ['#ffd451', '#de9018'], shoe: ['#8d63ff', '#4322a8'], sole: ['#ffd451', '#de9018'], glass: ['#cdf3ff', '#6bb7ff'] },
    back: (g) => `<path d="M50 138 Q50 128 62 128 H94 V198 H64 Q50 198 50 186Z" fill="${g('trim')}" ${L}/><path d="M58 146 H84 M58 158 H84" ${l} opacity=".6"/><g class="flap"><path d="M56 198 H82 L78 208 H60Z" fill="${g('cuff')}" ${L}/><path d="M61 209 C58 222 62 230 69 240 C76 230 80 222 77 209Z" fill="#ff8a2e" stroke="${INK}" stroke-width="2.6"/><path d="M66 210 C65 218 67 224 69 229 C72 223 73 218 72 210Z" fill="#ffe27a"/></g>`,
    chest: (g) => `<path d="M100 152 h44 v30 q-22 8 -44 0Z" fill="${g('trim')}" ${L}/><circle cx="111" cy="166" r="5" fill="#ff5f62" stroke="${INK}" stroke-width="2.2"/><circle cx="125" cy="166" r="5" fill="#ffd451" stroke="${INK}" stroke-width="2.2"/><path d="M134 162 h6 M134 169 h6" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M88 182 l3 -7 l3 7 l7 1 l-5 5 l1 7 l-6 -4 l-6 4 l1 -7 l-5 -5Z" fill="#ffd451" stroke="${INK}" stroke-width="2"/>`,
    beltless: (g) => `<path d="M85 196 Q121 206 158 196 L157 211 Q121 221 86 211Z" fill="${g('trim')}" ${L}/><rect x="112" y="198" width="24" height="17" rx="5" fill="${g('cuff')}" ${L}/>`,
    head: (g) => `<ellipse cx="123" cy="80" rx="72" ry="66" fill="${g('suit')}" ${L}/><rect x="42" y="68" width="22" height="38" rx="10" fill="${g('trim')}" ${L}/>
      <path d="M62 82 C60 44 88 26 126 26 C166 26 188 48 187 82 C186 116 160 134 124 134 C88 134 64 116 62 82Z" fill="#2b2a63" ${L}/>
      <g transform="translate(9.5 9) scale(.92)"><path d="${HEAD}" fill="${g('skin')}" ${L}/><path d="M70 92 C56 58 78 30 126 30 C172 30 192 60 180 96 C176 80 168 68 156 62 C140 78 112 80 96 70 C86 80 82 96 84 114 C94 126 88 132 80 128 C72 118 70 104 70 92Z" fill="${g('hair')}" ${L}/>${lite('M88 54 C98 44 112 40 126 40', 6, 0.4)}
      ${face(105, 90, { iris: ['#7fe0c8', '#17545c'], lash: 1, brow: '#8a2f10' })}${nose(131, 109)}</g>
      <path d="M62 82 C60 44 88 26 126 26 C166 26 188 48 187 82 C186 116 160 134 124 134 C88 134 64 116 62 82Z" fill="${g('glass')}" opacity=".07"/><path d="M172 58 C178 70 180 84 176 98" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/><path d="M168 110 l-5 6" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>
      <path d="M96 22 C112 14 138 14 152 22" fill="none" stroke="#8d63ff" stroke-width="7" stroke-linecap="round"/>`,
    front: (g) => `<path d="M88 132 C104 144 144 144 158 132 L156 143 C142 153 106 153 91 143Z" fill="${g('cuff')}" ${L}/>`,
  },
];
// Mặt của Robo: mắt và miệng sáng trên màn hình
function robotFace(x, y) {
  const C = '#4ff0ff', a = x, b = x + 40, s = `fill="none" stroke="${C}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`;
  return `<g class="face"><g class="e-n"><rect x="${a - 8}" y="${y - 10}" width="16" height="22" rx="8" fill="${C}"/><rect x="${b - 8}" y="${y - 10}" width="16" height="22" rx="8" fill="${C}"/><circle cx="${a + 2}" cy="${y - 4}" r="3" fill="#fff"/><circle cx="${b + 2}" cy="${y - 4}" r="3" fill="#fff"/></g>
  <g class="e-h" ${s}><path d="M${a - 8} ${y - 8} l14 9 l-14 9 M${b + 8} ${y - 8} l-14 9 l14 9"/></g><g class="e-k" ${s}><path d="M${a - 7} ${y - 7} l14 14 m0 -14 l-14 14 M${b - 7} ${y - 7} l14 14 m0 -14 l-14 14"/></g>
  <g class="e-w" ${s}><path d="M${a - 9} ${y + 5} q9 -18 18 0 M${b - 9} ${y + 5} q9 -18 18 0"/></g>
  <path class="m-n" d="M${x + 12} ${y + 23} q8 6 16 0" ${s} stroke-width="4.5"/><ellipse class="m-h" cx="${x + 20}" cy="${y + 25}" rx="8" ry="6" fill="${C}"/><path class="m-w" d="M${x + 7} ${y + 19} h26 q-3 13 -13 13 q-10 0 -13 -13Z" fill="${C}"/><path class="m-k" d="M${x + 8} ${y + 26} q4 -7 8 0 t8 0 t8 0" ${s} stroke-width="4.5"/></g>`;
}
export const AVATARS = CHARS.map((c) => c.name);

let uid = 0;
/** Bảng màu chuyển sắc riêng cho từng hình, để hai hình cùng trang không dùng chung id. */
function palette(c) {
  const p = `f${++uid}`;
  return { defs: `<defs>${Object.entries(c.c).map(([k, [a, b]]) => `<linearGradient id="${p}${k}" x1=".3" y1="0" x2=".7" y2="1"><stop offset=".1" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>`, g: (k) => `url(#${p}${k})` };
}
const get = (i) => CHARS[((i % CHARS.length) + CHARS.length) % CHARS.length];

export function fighterSvg(i = 0) {
  const c = get(i), { defs, g } = palette(c), k = c.bulk || 1;
  const leg = (cls, x) => `<g class="${cls}"><g class="thigh"><path d="M${x - 17} 206 C${x - 10} 196 ${x + 10} 196 ${x + 17} 206 C${x + 19} 224 ${x + 16} 240 ${x + 14} 250 C${x + 6} 257 ${x - 6} 257 ${x - 14} 250 C${x - 17} 238 ${x - 19} 222 ${x - 17} 206Z" fill="${g('pants')}" ${L}/>
    <g class="shin"><path d="M${x - 14} 246 C${x - 8} 239 ${x + 8} 239 ${x + 14} 246 C${x + 17} 256 ${x + 15} 264 ${x + 13} 272 H${x - 13} C${x - 16} 264 ${x - 17} 255 ${x - 14} 246Z" fill="${g('pants')}" ${L}/>${dark(`M${x - 13} 247 Q${x - 8} 243 ${x - 4} 243 Q${x - 8} 258 ${x - 5} 271 H${x - 12} Q${x - 16} 258 ${x - 13} 247Z`)}<path d="M${x + 4} 250 q5 -1 8 -4" ${l} opacity=".5"/>${FEET[c.foot](x, g)}</g></g></g>`;
  const arm = (cls, x) => `<g class="${cls}"><g class="upper"><path d="M${x - 11} 150 H${x + 11} L${x + 10} 188 Q${x} 196 ${x - 10} 188Z" fill="${g('skin')}" ${L}/>
    <g class="fore"><path d="M${x - 11} 186 C${x - 8} 178 ${x + 8} 178 ${x + 11} 186 L${x + 10} 216 H${x - 10}Z" fill="${g('skin')}" ${L}/>${HANDS[c.hand](x, g)}</g>
    <path d="M${x - 16} 158 C${x - 17} 142 ${x - 8} 136 ${x} 136 C${x + 9} 136 ${x + 17} 142 ${x + 16} 158 L${x + 15} 176 Q${x} 183 ${x - 15} 176Z" fill="${g('sleeve')}" ${L}/>${dark(`M${x - 14} 168 Q${x} 176 ${x + 15} 166 L${x + 14} 175 Q${x} 181 ${x - 14} 175Z`)}${lite(`M${x - 8} 150 Q${x - 4} 143 ${x + 3} 142`, 4.5)}</g></g>`;
  return `<svg viewBox="0 0 240 320" aria-hidden="true">${defs}
  <ellipse class="shadow" cx="122" cy="306" rx="80" ry="10" fill="rgba(10,31,44,.4)"/>
  <g class="root">
    <g class="behind">${c.back(g)}</g>
    ${leg('legB', 106)}
    ${arm('armB', 94)}
    ${leg('legF', 136)}
    <g class="upper-body">
      <g transform="translate(${121 * (1 - k)} 0) scale(${k} 1)"><path d="${TORSO}" fill="${g('suit')}" ${L}/>${c.chest(g)}${torsoShade}${c.beltless ? c.beltless(g) : belt(g)}</g>
      <g class="head">${c.head(g)}</g>
      ${c.front ? c.front(g) : ''}
    </g>
    ${arm('armF', 148)}
  </g>
</svg>`;
}

/** Ảnh chân dung: đầu và vai, dùng cho ô chọn nhân vật và thanh máu. */
export function portraitSvg(i = 0) {
  const c = get(i), { defs, g } = palette(c);
  return `<svg viewBox="6 -10 232 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs}<g class="still">${c.back(g)}<path d="${TORSO}" fill="${g('suit')}" ${L}/>${c.chest(g)}${torsoShade}
    ${[94, 150].map((x) => `<path d="M${x - 16} 158 C${x - 17} 142 ${x - 8} 136 ${x} 136 C${x + 9} 136 ${x + 17} 142 ${x + 16} 158 L${x + 15} 190 H${x - 15}Z" fill="${g('sleeve')}" ${L}/>`).join('')}
    <g class="head">${c.head(g)}</g>${c.front ? c.front(g) : ''}</g></svg>`;
}
