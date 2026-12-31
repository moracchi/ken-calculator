/* ===== 01 土台: 画面・指・絵の道具・エフェクト ===== */
const $ = id => document.getElementById(id);
const cv = $('cv');
let c = cv.getContext('2d');
const TAU = Math.PI * 2, INK = '#4b2a1c';
const FONT = '"Mochiy Pop One","Zen Maru Gothic","Hiragino Maru Gothic ProN","Noto Sans CJK JP",sans-serif';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const easeOut = t => 1 - (1 - t) ** 3;
const easeBack = t => { const k = 1.9; return 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))).toString(16).padStart(2, '0')).join(''); };
const ramp = (stops, v) => { for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops[stops.length - 1][1]; };

/* --- 画面。ステージは中心が(0,0)、横±500 縦±340 が必ず見える --- */
let W = 0, H = 0, DPR = 1, S = 1, OX = 0, OY = 0, L = -500, R = 500, T = -340, B = 340;
const bgCache = {};
function fit() {
  W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const top = Math.min(112, H * .15);
  S = Math.min(W / 1000, (H - top) / 690);
  OX = W / 2; OY = top + (H - top) / 2;
  L = -OX / S; R = (W - OX) / S; T = -OY / S; B = (H - OY) / S;
  for (const k in bgCache) delete bgCache[k];
}
function toStage(e) { return { x: (e.clientX - OX) / S, y: (e.clientY - OY) / S, t: performance.now() / 1000 }; }
/* 別の紙に絵を描いて画像として持っておく */
function sheet(w, h, k, fn) {
  const o = document.createElement('canvas'); o.width = Math.ceil(w * k); o.height = Math.ceil(h * k);
  const keep = c; c = o.getContext('2d'); c.scale(k, k); c.translate(w / 2, h / 2);
  try { fn(); } finally { c = keep; }
  o.lw = w; o.lh = h; return o;
}
const stamp = (o, x = 0, y = 0, k = 1) => c.drawImage(o, x - o.lw * k / 2, y - o.lh * k / 2, o.lw * k, o.lh * k);
function at(x, y, fn, r = 0, sx = 1, sy = sx) { c.save(); c.translate(x, y); if (r) c.rotate(r); if (sx !== 1 || sy !== 1) c.scale(sx, sy); fn(); c.restore(); }

/* --- 形 --- */
const memo = new Map();
function blob(rx, ry = rx, seed = 1, amp = .035, n = 9) {
  rx = Math.round(rx); ry = Math.round(ry); const key = [rx, ry, seed, amp.toFixed(3), n].join();
  let p = memo.get(key); if (p) return p;
  if (memo.size > 1500) memo.clear();
  p = new Path2D(); const P = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + (hash(seed * 13 + i) - .5) * 2 * amp; P.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]); }
  const k = 4 / 3 * Math.tan(Math.PI / 2 / n);
  for (let i = 0; i <= n; i++) {
    const a0 = P[(i - 1 + n) % n], a1 = P[i % n];
    if (!i) { p.moveTo(...a1); continue; }
    const t0 = (i - 1) / n * TAU, t1 = i / n * TAU;
    p.bezierCurveTo(a0[0] - Math.sin(t0) * rx * k, a0[1] + Math.cos(t0) * ry * k, a1[0] + Math.sin(t1) * rx * k, a1[1] - Math.cos(t1) * ry * k, a1[0], a1[1]);
  }
  p.closePath(); memo.set(key, p); return p;
}
function rr(x, y, w, h, r) {
  const p = new Path2D(); r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p;
}
const svgMemo = new Map();
const svg = d => { let p = svgMemo.get(d); if (!p) { if (svgMemo.size > 700) svgMemo.clear(); svgMemo.set(d, p = new Path2D(d)); } return p; };
/* 絵本ふうの塗り: 影の面 → 明るい面 → 茶色の線 */
function paint(p, base, shade, o = {}) {
  c.fillStyle = shade || base; c.fill(p);
  if (shade) { const d = o.d ?? 8; c.save(); c.clip(p); c.translate(-d, -d * 1.2); c.fillStyle = base; c.fill(p); c.restore(); }
  if (o.lw !== 0) { c.lineWidth = o.lw ?? 5; c.strokeStyle = o.ink || INK; c.lineJoin = 'round'; c.stroke(p); }
}
const fill = (p, col, a = 1) => { c.globalAlpha *= a; c.fillStyle = col; c.fill(p); c.globalAlpha /= a; };
const line = (pts, w, col, close) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (close) c.closePath(); c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const curve = (d, w, col) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? svg(d) : d); };
const dot = (x, y, r, col) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = col; c.fill(); };
const oval = (x, y, rx, ry, col, r = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), r, 0, TAU); c.fillStyle = col; c.fill(); };
const shadow = (x, y, rx, ry, a = .2) => { c.globalAlpha *= a; oval(x, y, rx, ry, '#3a1c10'); c.globalAlpha /= a; };
function txt(s, x, y, size, col = INK, o = {}) {
  c.font = `${size}px ${FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
  if (o.edge) { c.lineWidth = o.ew || size * .28; c.strokeStyle = o.edge; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
}
function starPath(r, k = .48, n = 5) { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); return p; }

/* --- とびちる・けむり・オノマトペ --- */
const fx = [];
function puff(k, x, y, o = {}) { if (fx.length < 260) fx.push({ k, x, y, vx: 0, vy: 0, g: 0, t: 0, life: 1, size: 10, col: '#fff', rot: 0, vr: 0, ...o }); }
const steam = (x, y, s = 1, col = '#ffffff') => puff('steam', x + rnd(-14, 14), y, { vx: rnd(-10, 10), vy: rnd(-75, -45), life: rnd(1, 1.7), size: rnd(14, 24) * s, col });
const smoke = (x, y, s = 1) => steam(x, y, s * 1.4, '#3b3230');
function burst(x, y, n, col, o = {}) { for (let i = 0; i < n; i++) { const a = o.dir === undefined ? rnd(TAU) : o.dir + rnd(-.7, .7), v = rnd(.4, 1) * (o.v || 300); puff(o.k || 'dot', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 700, life: rnd(.4, .9), size: rnd(.5, 1) * (o.size || 9), col: Array.isArray(col) ? pick(col) : col, rot: rnd(TAU), vr: rnd(-8, 8) }); } }
const sparkle = (x, y, n = 10) => burst(x, y, n, ['#ffe04a', '#fff6c2', '#ffb02e'], { k: 'star', v: 330, g: 200, size: 17 });
const word = (s, x, y, size = 44, col = '#e8452c', o = {}) => puff('text', x, y, { text: s, size, col, life: .85, vy: -40, rot: rnd(-.14, .14), ...o });
function fxStep(dt) {
  for (let i = fx.length; i--;) { const f = fx[i]; f.t += dt; if (f.t > f.life) { fx.splice(i, 1); continue; } f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; }
}
function fxDraw() {
  for (const f of fx) {
    const q = f.t / f.life;
    if (f.k === 'steam') { c.globalAlpha = .34 * Math.sin(Math.PI * Math.min(1, q * 1.1 + .06)); dot(f.x + Math.sin(f.t * 4 + f.y * .02) * 6, f.y, f.size * (1 + q * 1.6), f.col); }
    else if (f.k === 'dot') { c.globalAlpha = 1 - q ** 3; dot(f.x, f.y, f.size * (1 - q * .4), f.col); }
    else if (f.k === 'star') { c.globalAlpha = 1 - q ** 3; at(f.x, f.y, () => fill(starPath(f.size), f.col), f.rot, 1 - q * .5); }
    else if (f.k === 'flake') { c.globalAlpha = 1 - q ** 3; at(f.x, f.y, () => fill(rr(-f.size, -f.size / 3, f.size * 2, f.size * .7, 3), f.col), f.rot, 1, Math.cos(f.t * 9)); }
    else if (f.k === 'text') { c.globalAlpha = q > .7 ? (1 - q) / .3 : 1; at(f.x, f.y, () => txt(f.text, 0, 0, f.size, f.col, { edge: '#fffaf0' }), f.rot, easeBack(Math.min(1, f.t * 6))); }
  }
  c.globalAlpha = 1;
}

/* --- おてほんの手 --- */
function hand(x, y, down = 0, k = 1) {
  at(x, y, () => {
    const p = svg('M-13 6C-16 -10 14 -12 13 6L15 48C26 38 34 44 34 52C44 46 52 54 50 62C60 60 64 70 60 80C62 106 50 134 22 136C-8 138 -22 120 -34 100C-44 84 -50 70 -42 64C-34 58 -22 66 -13 78Z');
    c.save(); c.translate(7, 9); fill(p, '#3a1c10', .22); c.restore();
    paint(p, '#ffffff', '#ffe1c9', { lw: 5, d: 7 });
    curve('M34 56L34 74M50 66L49 82', 4, INK);
  }, -.35, k * (1 - down * .1));
}
function gesture(h, t) {
  const { type, x = 0, y = 0, r = 90 } = h; let a = t % 1.5 / 1.5;
  c.globalAlpha = .95;
  if (type === 'tap') { const d = a < .25 ? 1 : 0; if (d) { c.globalAlpha = .7; c.beginPath(); c.arc(x, y, 20 + a * 160, 0, TAU); c.lineWidth = 8; c.strokeStyle = '#fff'; c.stroke(); c.globalAlpha = .95; } hand(x, y + (d ? 0 : -14), d); }
  else if (type === 'hold') { const d = a > .15 ? 1 : 0; if (d) { c.globalAlpha = .55; dot(x, y, 34 + Math.sin(t * 9) * 5, '#fff'); c.globalAlpha = .95; } hand(x, y - (d ? 0 : 14), d); }
  else if (type === 'circle') { const q = t * 4.2; c.globalAlpha = .5; c.beginPath(); c.arc(x, y, r, q - 2.4, q); c.lineWidth = 16; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.stroke(); c.globalAlpha = .95; hand(x + Math.cos(q) * r, y + Math.sin(q) * r, 1); }
  else if (type === 'up') { const q = clamp(a * 1.7); c.globalAlpha = .5; line([[x, y + r], [x, y + r - q * r * 2]], 16, '#fff'); c.globalAlpha = .95; hand(x, y + r - easeOut(q) * r * 2, q < 1 ? 1 : 0); }
  else if (type === 'cross') { const q = Math.sin(t * 4); c.globalAlpha = .95; const v = Math.floor(t / 1.6) % 2; hand(x + (v ? q * r : 0), y + (v ? 0 : q * r), 1); }
  else if (type === 'lr') hand(x + Math.sin(t * 6) * r, y, 1);
  else if (type === 'draw') hand(x + Math.sin(t * 2.4) * r, y + Math.sin(t * 7) * r * .35, 1);
  else if (type === 'move') { const q = clamp(a * 1.4); hand(lerp(h.x0, x, easeOut(q)), lerp(h.y0, y, easeOut(q)), q < 1 ? 1 : 0); }
  c.globalAlpha = 1;
}
