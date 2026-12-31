/* ===== 03 絵: 背景・食材・道具・お客さん ===== */

/* --- 背景(大きさが変わるまで使い回す) --- */
function bg(kind) {
  let o = bgCache[kind];
  if (!o) { o = bgCache[kind] = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const keep = c; c = o.getContext('2d'); c.setTransform(DPR * S, 0, 0, DPR * S, OX * DPR, OY * DPR); BG[kind](); c = keep; }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(o, 0, 0); c.restore();
}
function tiles(y0, y1, a, b, e, s = 74) {
  c.fillStyle = e; c.fillRect(L, y0, R - L, y1 - y0);
  for (let y = y1 - s, j = 0; y > y0 - s; y -= s, j++) for (let x = Math.floor(L / s) * s - (j % 2 ? s / 2 : 0), i = 0; x < R; x += s, i++) { const h = hash(i * 7 + j * 31); fill(rr(x + 3, y + 3, s - 6, s - 6, 9), mix(a, b, h)); fill(rr(x + 9, y + 9, s - 40, 8, 4), '#ffffff', .1 + h * .12); }
}
function planks(y0, y1, a, b, h = 96) {
  c.fillStyle = a; c.fillRect(L, y0, R - L, y1 - y0);
  for (let y = y0, j = 0; y < y1; y += h, j++) {
    c.fillStyle = mix(a, b, .15 + hash(j + 3) * .55); c.fillRect(L, y, R - L, h - 4);
    for (let i = 0; i < 9; i++) { const x = L + hash(i + j * 9) * (R - L), w = 80 + hash(i * 3 + j) * 260, yy = y + 12 + hash(i * 5 + j * 2) * (h - 28); c.globalAlpha = .16; curve(`M${x} ${yy}q${w / 2} ${hash(i) * 14 - 7} ${w} 0`, 3.5, '#8a4d1f'); c.globalAlpha = 1; }
    c.globalAlpha = .28; c.fillStyle = '#8a4d1f'; c.fillRect(L, y + h - 5, R - L, 5); c.globalAlpha = 1;
  }
}
function gingham(x, y, w, h, s = 38) {
  c.save(); c.clip(rr(x, y, w, h, 16)); c.fillStyle = '#fff7e6'; c.fillRect(x, y, w, h);
  c.globalAlpha = .42; c.fillStyle = '#e8452c'; for (let i = 0; i * s < w; i += 2) c.fillRect(x + i * s, y, s, h); for (let i = 0; i * s < h; i += 2) c.fillRect(x, y + i * s, w, s); c.globalAlpha = 1; c.restore();
}
const BG = {
  table() { planks(T, B, '#e6ad63', '#d79a4e'); c.save(); c.translate(10, 14); c.globalAlpha = .18; fill(rr(-470, -300, 940, 620, 22), '#5a2c10'); c.restore(); gingham(-470, -300, 940, 620); },
  board() { planks(T, B, '#d79548', '#c9853a'); },
  wall() {
    tiles(T, 190, '#2a9a9c', '#1b8388', '#14696e');
    shelfRow(-250);
    c.fillStyle = '#b9702c'; c.fillRect(L, 186, R - L, B - 186); planks(196, B, '#e6ad63', '#d79a4e', 62); c.fillStyle = '#f5cb8b'; c.fillRect(L, 186, R - L, 12);
  },
  stove() {
    tiles(T, -262, '#2a9a9c', '#1b8388', '#14696e'); c.fillStyle = '#4b5b63'; c.fillRect(L, -262, R - L, B + 262);
    c.fillStyle = '#5c6f78'; c.fillRect(L, -262, R - L, 16); for (let i = 0; i < 46; i++) { c.globalAlpha = .07; line([[lerp(L, R, hash(i)), -240 + hash(i + 50) * (B + 240)], [lerp(L, R, hash(i)) + 120, -240 + hash(i + 50) * (B + 240)]], 3, '#ffffff'); c.globalAlpha = 1; }
    for (const x of [L + 90, R - 90]) { dot(x, B - 70, 34, '#33424a'); dot(x, B - 73, 28, '#e9eef0'); line([[x, B - 73], [x, B - 94]], 7, '#e8452c'); }
  },
  oven() {
    c.fillStyle = '#b9562f'; c.fillRect(L, T, R - L, B - T);
    for (let y = T, j = 0; y < B; y += 50, j++) for (let x = L - (j % 2 ? 55 : 0), i = 0; x < R; x += 110, i++) fill(rr(x + 3, y + 3, 104, 44, 7), mix('#cf6a3c', '#a94a26', hash(i * 11 + j * 5)));
  },
  shop() {
    tiles(T, 130, '#2a9a9c', '#1b8388', '#14696e');
    /* 窓 */
    const w = rr(-150, T + 95, 300, 150, 18); fill(w, '#9fe0ef'); c.save(); c.clip(w); oval(-60, T + 260, 150, 60, '#6cc070'); oval(110, T + 270, 160, 74, '#4fae62'); dot(98, T + 134, 24, '#fff2a8'); oval(-70, T + 140, 44, 15, '#fff'); oval(-44, T + 131, 26, 16, '#fff'); c.restore(); c.lineWidth = 13; c.strokeStyle = '#a8602a'; c.stroke(w); line([[0, T + 95], [0, T + 245]], 10, '#a8602a');
    /* のれん */
    const n = Math.ceil((R - L) / 150) + 1; for (let i = 0; i < n; i++) { const x = L + i * 150 - 40; paint(svg(`M${x} ${T}H${x + 146}L${x + 150} ${T + 66}Q${x + 110} ${T + 80} ${x + 73} ${T + 68}Q${x + 35} ${T + 80} ${x - 4} ${T + 66}Z`), i % 2 ? '#e8452c' : '#f25a3e', '#bf3220', { lw: 0, d: 7 }); }
    c.fillStyle = '#8a4d1f'; c.fillRect(L, T - 4, R - L, 13);
  },
  counter() {
    c.fillStyle = '#c47a34'; c.fillRect(L, 122, R - L, 18); planks(138, B, '#e6ad63', '#d79a4e', 70); c.fillStyle = '#f7d093'; c.fillRect(L, 122, R - L, 10);
  },
};
function shelfRow(y) {
  c.fillStyle = '#a8602a'; c.fillRect(L, y, R - L, 15); c.globalAlpha = .2; c.fillStyle = '#062b2d'; c.fillRect(L, y + 15, R - L, 12); c.globalAlpha = 1;
  const cols = ['#e8452c', '#ffd24a', '#fff7e6', '#3d6fb4', '#7dbb4a']; let x = L + 40, i = 0;
  while (x < R - 40) { const h = 44 + hash(i + 2) * 34, w = 38 + hash(i * 3) * 24; if (Math.abs(x) > 330 || true) { paint(rr(x, y - h, w, h, 10), cols[i % 5], mix(cols[i % 5], '#4b2a1c', .3), { lw: 4, d: 5 }); fill(rr(x + 6, y - h * .62, w - 12, h * .34, 4), '#fff', .8); paint(rr(x + 4, y - h - 9, w - 8, 12, 4), '#a8602a', '#7d441b', { lw: 4, d: 2 }); } x += w + 22 + hash(i * 7) * 60; i++; }
}

/* --- 焼き色 --- */
const cook = (v, raw = '#f8e6b8') => ramp([[0, raw], [.42, mix(raw, '#f0b85a', .6)], [.7, '#d98b38'], [.98, '#9a5122'], [1.25, '#3b231b'], [9, '#2b1a16']], v);

/* --- 食材(だいたい半径34) --- */
const leaf = (x, y, r, a, col = '#4fa548') => at(x, y, () => { paint(svg('M0 0C-18 -14 -16 -38 0 -52C16 -38 18 -14 0 0Z'), col, mix(col, '#143d1a', .3), { lw: 3, d: 4 }); line([[0, -4], [0, -40]], 2.5, '#2b6e31'); }, a, r);
const ITEM = {
  negi() { [[-17, 6], [12, -13], [15, 17], [-8, -19]].forEach(([x, y], i) => { paint(blob(14, 13, i), '#b9e07a', '#8cc152', { lw: 3, d: 3 }); at(x, y, () => { paint(blob(14, 13, i + 3), '#b9e07a', '#8cc152', { lw: 3, d: 3 }); dot(0, 0, 6, '#f4ffd9'); }); }); },
  ebiten() { paint(svg('M-52 -8C-46 -30 -12 -28 12 -22C34 -18 46 -14 48 0C46 18 20 26 -8 26C-38 26 -58 14 -52 -8Z'), '#f4bb52', '#d98f2e', { d: 7 }); for (let i = 0; i < 12; i++) dot(-42 + hash(i) * 78, -14 + hash(i + 9) * 30, 5, i % 2 ? '#ffd98a' : '#e0983a'); paint(svg('M46 -4L76 -24L72 0L78 20Z'), '#f2583c', '#c93a24', { lw: 4 }); },
  nori() { paint(rr(-32, -38, 64, 76, 5), '#22402f', '#15291f', { lw: 3 }); c.globalAlpha = .3; line([[-20, -26], [14, -22]], 4, '#6f9c7d'); line([[-14, 6], [22, 10]], 4, '#6f9c7d'); c.globalAlpha = 1; },
  naruto() { const p = new Path2D(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, r = 32 + Math.cos(a * 12) * 3.4; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); paint(p, '#fff', '#eadfd6', { lw: 4 }); curve('M2 2C8 -6 16 4 6 11C-8 18 -20 4 -12 -9C-2 -24 22 -18 22 2', 6, '#f0648c'); },
  onsen() { paint(blob(38, 34, 4, .07), '#fffdf6', '#ecdfd0', { lw: 4 }); paint(blob(18, 17, 2), '#ffb52b', '#ef8a17', { lw: 0, d: 4 }); oval(-6, -7, 5, 4, '#fff0b8'); },
  tomato() { paint(blob(33, 32, 5), '#f04a32', '#c9301f', { lw: 4 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; at(Math.cos(a) * 16, Math.sin(a) * 16, () => { oval(0, 0, 9, 7, '#ff9a6b'); dot(-2, 0, 2.2, '#fff0b0'); dot(3, 1, 2.2, '#fff0b0'); }, a); } },
  basil() { leaf(2, 26, .95, -.5); leaf(-2, 26, .95, .5); },
  salami() { paint(blob(33, 33, 7), '#d9402e', '#aa2a1f', { lw: 4 }); [[-12, -10], [9, -15], [15, 8], [-6, 12], [-18, 4]].forEach(([x, y]) => dot(x, y, 4, '#f6a68c')); },
  piman() { c.lineWidth = 13; const p = blob(26, 24, 6, .12, 6); c.strokeStyle = INK; c.stroke(p); c.lineWidth = 7; c.strokeStyle = '#5fb548'; c.stroke(p); },
  corn() { [[-14, -10], [6, -16], [18, 4], [-2, 4], [-18, 12], [8, 18]].forEach(([x, y], i) => at(x, y, () => paint(blob(10, 9, i), '#ffd63a', '#f0a91c', { lw: 3, d: 3 }))); },
  ebi() { curve('M-20 20C-34 -6 -10 -32 14 -22C30 -14 28 4 14 8', 24, INK); curve('M-20 20C-34 -6 -10 -32 14 -22C30 -14 28 4 14 8', 16, '#ff9b78'); [[-25, 2], [-15, -17], [6, -25]].forEach(([x, y]) => dot(x, y, 4, '#ffd8c6')); paint(svg('M10 0L30 16L14 22Z'), '#f2583c', 0, { lw: 3 }); },
  kinoko() { paint(svg('M-10 6L-8 32Q0 38 8 32L10 6Z'), '#fff3dd', '#e6cfae', { lw: 4 }); paint(svg('M-34 8C-34 -22 -16 -32 0 -32C16 -32 34 -22 34 8C20 14 -20 14 -34 8Z'), '#c98a55', '#a56a3a', { lw: 4 }); },
  broccoli() { paint(svg('M-9 6L-7 32Q0 38 7 32L9 6Z'), '#bfe08a', '#93bd5a', { lw: 4 }); paint(svg('M-32 6C-42 -8 -28 -24 -18 -20C-14 -36 14 -36 18 -20C30 -24 42 -8 32 6C22 16 -20 16 -32 6Z'), '#4fa548', '#357c36', { lw: 4 }); [[-16, -6], [2, -18], [16, -4]].forEach(([x, y]) => dot(x, y, 5, '#79c665')); },
  ninjin() { paint(starFlower(32), '#ff9a3c', '#e6731c', { lw: 4 }); dot(0, 0, 7, '#ffc27a'); },
  potato() { [[-15, 4, -.3], [2, -6, .1], [17, 6, .4]].forEach(([x, y, a]) => at(x, y, () => paint(rr(-7, -32, 14, 62, 4), '#ffd766', '#eeb034', { lw: 4, d: 4 }), a)); },
  butter() { paint(rr(-25, -21, 50, 42, 7), '#ffe678', '#f3c534', { lw: 4 }); fill(rr(-17, -15, 24, 8, 4), '#fffad0'); },
  ichigo() { paint(svg('M0 36C-24 20 -34 0 -28 -14C-20 -26 20 -26 28 -14C34 0 24 20 0 36Z'), '#f0453f', '#c92b35', { lw: 4 }); [[-13, -4], [0, 4], [13, -4], [-7, 14], [8, 16]].forEach(([x, y]) => oval(x, y, 2, 3.4, '#ffe28a')); paint(svg('M-20 -18L-8 -14L0 -8L8 -14L20 -18L8 -26L0 -34L-8 -26Z'), '#5fb548', '#3f8f38', { lw: 3, d: 3 }); },
  blueberry() { [[-14, 6], [13, 8], [0, -13]].forEach(([x, y], i) => at(x, y, () => { paint(blob(16, 16, i), '#5966c4', '#3b4596', { lw: 4, d: 4 }); fill(starPath(6), '#2e3778'); })); },
  banana() { paint(blob(31, 29, 3), '#fff0a8', '#f3d364', { lw: 4 }); [0, 1, 2].forEach(i => at(0, 0, () => oval(0, -9, 3, 6, '#c9a24a'), i / 3 * TAU)); },
  cream() { paint(svg('M-32 20C-40 4 -28 -6 -20 -6C-22 -22 -6 -26 0 -40C4 -26 22 -20 20 -6C30 -6 40 6 32 20C20 32 -20 32 -32 20Z'), '#fffdf8', '#ead9cf', { lw: 4 }); curve('M-18 -4Q0 8 18 -6M-24 14Q0 26 24 12', 3, '#d9c4ba'); },
  tamago() { paint(blob(30, 36, 1), '#fffdf6', '#e8dccd', { lw: 4 }); paint(blob(15, 15, 2), '#ffb52b', '#ef8a17', { lw: 0, d: 4 }); },
  rakkyo() { [[-15, 6, -.4], [14, 4, .5], [0, -14, 0]].forEach(([x, y, a], i) => at(x, y, () => paint(svg('M0 -20C10 -10 14 2 10 12C6 20 -6 20 -10 12C-14 2 -10 -10 0 -20Z'), '#fbf3dc', '#dccfa6', { lw: 3, d: 4 }), a)); },
  fukujin() { [[-14, -8], [8, -14], [16, 8], [-4, 8], [-18, 14], [4, 22]].forEach(([x, y], i) => at(x, y, () => paint(rr(-9, -7, 18, 14, 4), '#e2402f', '#ab2820', { lw: 3, d: 3 }), i)); },
  katsu() { paint(rr(-26, -40, 52, 80, 14), '#e0983a', '#b8701f', { lw: 4 }); for (let i = 0; i < 12; i++) dot(-18 + hash(i) * 36, -30 + hash(i + 4) * 60, 4, '#f7c667'); },
  tako() { paint(svg('M-26 14C-34 -10 -14 -30 6 -26C28 -22 34 -2 24 10C18 18 12 8 6 16C0 24 -6 12 -12 18C-18 26 -24 24 -26 14Z'), '#e4567a', '#b8365a', { lw: 4 }); [[-12, -6], [4, -12], [14, 0]].forEach(([x, y]) => dot(x, y, 5, '#ffc2cf')); },
  cheese() { paint(svg('M-32 14L20 -26Q34 -14 32 14L30 24L-32 24Z'), '#ffd63a', '#f0a91c', { lw: 4 }); dot(6, 4, 6, '#e79a15'); dot(20, -8, 4, '#e79a15'); dot(-12, 15, 4, '#e79a15'); },
  roux() { paint(rr(-34, -26, 68, 52, 7), '#a5571f', '#7a3c12', { lw: 5 }); line([[0, -22], [0, 22]], 4, '#6b330f'); line([[-30, 0], [30, 0]], 4, '#6b330f'); },
  honey() { paint(svg('M-22 -14H22L26 26Q0 36 -26 26Z'), '#ffb52b', '#e88a12', { lw: 4 }); paint(rr(-25, -30, 50, 18, 6), '#fff7e6', '#e0cfb4', { lw: 4 }); fill(rr(-14, 0, 28, 15, 4), '#fff7e6'); },
  tougarashi() { paint(svg('M-24 -20C-6 -34 14 -22 18 0C20 16 26 24 34 30C12 34 -6 24 -10 6C-12 -6 -18 -10 -24 -20Z'), '#f0301f', '#b81912', { lw: 4 }); curve('M-24 -20C-30 -26 -32 -32 -28 -38', 8, INK); curve('M-24 -20C-30 -26 -32 -32 -28 -38', 4, '#5fb548'); },
  choco() { paint(rr(-26, -32, 52, 64, 6), '#6d3b1e', '#4a2512', { lw: 4 }); line([[0, -28], [0, 28]], 4, '#4a2512'); line([[-22, -11], [22, -11]], 4, '#4a2512'); line([[-22, 11], [22, 11]], 4, '#4a2512'); },
  ringo() { paint(svg('M0 -18C14 -30 36 -20 32 6C30 24 14 36 0 30C-14 36 -30 24 -32 6C-36 -20 -14 -30 0 -18Z'), '#f0453f', '#c42a30', { lw: 4 }); curve('M0 -18Q0 -30 8 -36', 5, '#7a3f1a'); oval(-14, -4, 6, 9, '#ffb3a0', .4); },
  mame() { [[-13, -8], [10, -13], [14, 9], [-6, 12]].forEach(([x, y], i) => at(x, y, () => paint(blob(13, 13, i), '#8ccf5e', '#5fa53a', { lw: 3, d: 3 }))); },
  hoshi() { paint(starPath(38, .52), '#ffd63a', '#f0a91c', { lw: 4 }); dot(-8, 2, 4, '#e79a15'); dot(9, -5, 3, '#e79a15'); },
  heart() { paint(svg('M0 34C-44 6 -38 -30 -14 -28C-4 -28 0 -18 0 -14C0 -18 4 -28 14 -28C38 -30 44 6 0 34Z'), '#ff8fb0', '#e8577f', { lw: 4 }); fill(svg('M0 20C-26 2 -24 -16 -12 -16C-4 -16 0 -8 0 -6C0 -8 4 -16 12 -16C24 -16 26 2 0 20Z'), '#fff'); },
  hata() { line([[-20, 38], [-20, -38]], 6, INK); line([[-20, 38], [-20, -38]], 3, '#f0cf96'); paint(svg('M-18 -38H34L24 -20L34 -2H-18Z'), '#fffaf0', '#e0d2bd', { lw: 4, d: 3 }); fill(starPath(12), '#e8452c'); at(4, -20, () => fill(starPath(12), '#e8452c')); },
  hanabi() { line([[0, 38], [0, -6]], 7, INK); line([[0, 38], [0, -6]], 3.5, '#5d8fc4'); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; at(0, -14, () => { line([[0, -8], [0, -22 - (i % 2) * 6]], 4, ['#ffcf2e', '#ff7a5c', '#ff8fb0'][i % 3]); }, a); } at(0, -14, () => fill(starPath(10), '#fff6c2')); },
  nijiiro() { shakerIcon('#ff9ac4', 'にじ'); }, kinpaku() { for (let i = 0; i < 7; i++) at(-18 + hash(i) * 36, -18 + hash(i + 8) * 36, () => { paint(rr(-9, -8, 18, 16, 3), '#ffe04a', '#e8a01c', { lw: 2.5, d: 3 }); }, i); },
  tab() { paint(starPath(34), '#fff6c2', '#ffcf2e', { lw: 5, ink: '#e8452c' }); }, tabback() { curve('M12 -22L-14 0L12 22', 11, INK); },
  /* ふりかけるもの(アイコン) */
  aonori() { shakerIcon('#4fa548', 'あお'); }, katsuo() { for (let i = 0; i < 6; i++) at(-14 + hash(i) * 30, -16 + i * 7, () => flake('katsuo', 1.7), hash(i + 5) * 3); },
  kona() { shakerIcon('#ffe08a', 'チーズ'); }, kechappu() { bottle('#e8331f'); }, sosu() { bottle('#6b2f14'); }, mayo() { bottle('#fff3c4'); }, demi() { bottle('#8a3d18'); }, syrup() { bottle('#c9741a'); }, chocos() { bottle('#5a2c15'); },
  pizzasauce() { ladle('#dd3b22'); }, currys() { ladle('#b8691f'); }, shichimi() { shakerIcon('#e2542c', '七味'); }, sugar() { shakerIcon('#ffffff', 'さとう'); }, tenkasu() { for (let i = 0; i < 9; i++) at(-20 + hash(i) * 40, -18 + hash(i + 8) * 38, () => flake('tenkasu', 1.5)); },
};
function starFlower(r) { const p = new Path2D(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, q = r * (.82 + .18 * Math.cos(a * 5)); p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); return p; }
function bottle(col) { at(0, 0, () => { paint(svg('M-5 -26L-3 -42H3L5 -26Z'), '#fff', '#e0d2c4', { lw: 4, d: 2 }); paint(svg('M-20 -10C-20 -24 -8 -26 0 -26C8 -26 20 -24 20 -10L18 32Q0 40 -18 32Z'), col, mix(col, '#2a120a', .28), { lw: 4 }); fill(rr(-13, -4, 26, 20, 5), '#fffaf0', .88); }); }
function ladle(col) { line([[12, -4], [32, -40]], 13, INK); line([[12, -4], [32, -40]], 6, '#cfd8dc'); paint(blob(28, 24, 2), '#e3eaed', '#a9b7bd', { lw: 4 }); oval(-1, 0, 20, 15, col); }
function shakerIcon(col, s) { paint(rr(-20, -16, 40, 52, 9), col, mix(col, '#3a1c10', .22), { lw: 4 }); paint(rr(-22, -34, 44, 20, 8), '#e8452c', '#b52e1b', { lw: 4, d: 3 }); fill(rr(-16, -4, 32, 24, 4), '#fffaf0', .92); txt(s, 0, 8, s.length > 2 ? 10 : 13); }
function flake(k, s = 1) {
  if (k === 'aonori') fill(rr(-4 * s, -2 * s, 8 * s, 4 * s, 1.5), pick2(['#3f9440', '#5fb548', '#2d7434']));
  else if (k === 'katsuo') { fill(svg('M-13 0C-8 -8 0 2 6 -5C12 -9 15 0 9 4C2 9 -9 9 -13 0Z'), pick2(['#e8a87a', '#d98b62', '#f2c3a0'])); }
  else if (k === 'kona') { c.lineWidth = 7 * s; c.lineCap = 'round'; c.strokeStyle = pick2(['#ffe58a', '#fff0b4', '#ffd95e']); c.beginPath(); c.moveTo(-9 * s, 0); c.lineTo(9 * s, 0); c.stroke(); }
  else if (k === 'shichimi') dot(0, 0, 2.8 * s, pick2(['#e2542c', '#c22f1c', '#f0a030']));
  else if (k === 'nijiiro') { c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = pick2(['#ff5a7a', '#ffcf2e', '#4fb8e0', '#6cc070', '#b07ae0']); c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.stroke(); }
  else if (k === 'kinpaku') { fill(rr(-9, -7, 18, 14, 2), pick2(['#ffd83a', '#ffec8a', '#f0b41c'])); fill(rr(-6, -5, 7, 3, 1), '#fffbe0'); }
  else if (k === 'sugar') dot(0, 0, 3.2 * s, '#ffffff');
  else if (k === 'tenkasu') paint(blob(7, 6, (Math.random() * 5 | 0), .2, 6), '#f7c667', '#dd9836', { lw: 2, d: 2 });
}
let pick2 = pick;

/* --- 道具 --- */
function burner(r, on, t) {
  dot(0, 0, r + 34, '#33424a'); dot(0, 0, r + 24, '#27343b');
  if (on) for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, h = 24 + 9 * Math.sin(t * 13 + i * 2.4); at(Math.cos(a) * (r + 2), Math.sin(a) * (r + 2), () => { fill(svg(`M-11 0Q-9 ${-h * .6} 0 ${-h}Q9 ${-h * .6} 11 0Z`), '#ff8a1f'); fill(svg(`M-6 0Q-5 ${-h * .35} 0 ${-h * .6}Q5 ${-h * .35} 6 0Z`), '#ffe04a'); }, a + Math.PI / 2); }
}
function pan(r) {
  shadow(12, 16, r + 16, r + 14, .3);
  at(r * .7, r * .7, () => { paint(rr(0, -21, 230, 42, 20), '#8a4d1f', '#63340f', { lw: 6 }); fill(rr(20, -12, 150, 8, 4), '#c98a4a', .7); }, .7);
  paint(blob(r + 15, r + 15, 2, .006), '#59666d', '#39444a', { lw: 6 }); fill(blob(r, r, 3, .006), '#2d3539'); c.globalAlpha = .3; c.beginPath(); c.arc(0, 0, r * .84, 3.5, 4.6); c.lineWidth = 10; c.strokeStyle = '#8fa3ad'; c.lineCap = 'round'; c.stroke(); c.globalAlpha = 1;
}
function pot(r, col = '#e8452c') {
  shadow(12, 18, r + 34, r + 30, .3);
  for (const s of [-1, 1]) { c.lineWidth = 32; c.strokeStyle = INK; const p = svg(`M${s * (r + 10)} -42Q${s * (r + 66)} 0 ${s * (r + 10)} 42`); c.lineCap = 'butt'; c.stroke(p); c.lineWidth = 21; c.strokeStyle = mix(col, '#4b2a1c', .25); c.stroke(p); }
  paint(blob(r + 22, r + 22, 1, .004), col, mix(col, '#3a120a', .35), { lw: 6 }); fill(blob(r + 5, r + 5, 1, .004), mix(col, '#3a120a', .5));
}
function bowlTop(r, col = '#fff7e6') { shadow(12, 18, r + 26, r + 22, .24); paint(blob(r + 22, r + 22, 1, .005), col, mix(col, '#8a5a3a', .3), { lw: 6, d: 10 }); fill(blob(r + 6, r + 6, 1, .005), mix(col, '#8a5a3a', .28)); }
function knife(press = 0) {
  at(0, press * 14, () => {
    c.save(); c.translate(16, 12); fill(svg('M-26 -210L30 -178V70H-26Z'), '#3a1c10', .22); c.restore();
    paint(svg('M-27 -205Q26 -190 30 -120V66H-27Z'), '#e9f0f3', '#b3c2ca', { lw: 6, d: 10 }); line([[-20, -180], [-20, 58]], 5, '#ffffff');
    paint(rr(-22, 64, 48, 142, 17), '#8a4d1f', '#5f3110', { lw: 6 }); [92, 130, 168].forEach(y => dot(2, y, 6, '#f5d9a8'));
  }, 0, 1 - press * .04);
}
function kettle(col, tilt = 0) { at(0, 0, () => { c.lineWidth = 30; c.strokeStyle = INK; c.beginPath(); c.arc(74, 0, 46, -1.5, 1.5); c.stroke(); c.lineWidth = 18; c.strokeStyle = '#c9d6db'; c.stroke(); paint(svg('M-62 -56L-100 -72L-70 -20L-62 60Q0 80 66 60L62 -56Q0 -72 -62 -56Z'), '#f2f7f8', '#b9c8ce', { lw: 6, d: 12 }); fill(svg('M-52 -10Q0 -2 54 -10L56 52Q0 68 -52 52Z'), col, .9); [6, 24, 42].forEach(y => line([[34, y], [48, y]], 4, INK)); }, -tilt * .85); }
function rollingPin(len) { c.save(); c.translate(10, 14); fill(rr(-len / 2, -20, len, 40, 18), '#3a1c10', .25); c.restore(); for (const s of [-1, 1]) paint(rr(s * len / 2 - (s < 0 ? 52 : 0), -13, 52, 26, 12), '#c98a4a', '#9a612a', { lw: 5 }); paint(rr(-len / 2, -25, len, 50, 15), '#f0c68a', '#cf9650', { lw: 6 }); fill(rr(-len / 2 + 20, -17, len - 40, 8, 4), '#fff1d2', .7); }
function tool(kind) {
  if (kind === 'whisk') { line([[20, -26], [110, -160]], 24, INK); line([[20, -26], [110, -160]], 14, '#c98a4a'); for (const k of [-24, -11, 0, 11, 24]) curve(`M20 -26Q${-28 + k} ${-30 + k} ${-6 + k * .5} ${12 + k * .4}Q${30 + k} ${16} 20 -26`, 4, '#eef3f5'); }
  else if (kind === 'hera') { line([[0, 0], [100, -170]], 26, INK); line([[0, 0], [100, -170]], 16, '#c98a4a'); at(0, 0, () => paint(rr(-30, -28, 60, 66, 20), '#e6ad63', '#b97a35', { lw: 6 }), .5); }
  else if (kind === 'otama') { line([[6, -10], [110, -170]], 20, INK); line([[6, -10], [110, -170]], 10, '#dfe7ea'); paint(blob(44, 38, 2), '#e3eaed', '#a9b7bd', { lw: 6 }); oval(-2, 0, 32, 25, '#8c9aa1'); }
  else if (kind === 'te') { at(0, 0, () => { paint(svg('M-46 10C-60 -16 -42 -34 -30 -22C-30 -50 -4 -54 -2 -28C6 -52 32 -46 28 -20C44 -32 58 -14 48 8C44 40 30 52 28 84H-26C-26 56 -38 40 -46 10Z'), '#ffd9b8', '#f0b58c', { lw: 6 }); paint(rr(-36, 78, 72, 60, 12), '#fff', '#dfe7ea', { lw: 6 }); }, .55); }
}

/* --- お客さん --- (0,0)が首もと。mood: normal happy eat wow fire black sad love */
const GUEST = {
  kuma: { name: 'くまさん', col: '#b87440', sh: '#935628', pitch: .7, vk: .7, back() { for (const s of [-1, 1]) at(s * 66, -172, () => { paint(blob(32, 32, 2), '#b87440', '#935628', { lw: 6 }); dot(0, 2, 16, '#f0c08c'); }); }, front() { paint(blob(40, 30, 3), '#f3d2a5', '#dcb07a', { lw: 0 }); }, wish: 'mori', ask: 'たっぷり のせてね!' },
  usagi: { name: 'うさぎさん', col: '#fff3ee', sh: '#e8cdc6', pitch: 1.7, vk: 1.5, back() { for (const s of [-1, 1]) at(s * 38, -180, () => { paint(svg('M-20 20C-34 -50 -22 -112 0 -112C22 -112 34 -50 20 20Z'), '#fff3ee', '#e8cdc6', { lw: 6 }); fill(svg('M-8 6C-16 -40 -10 -84 0 -84C10 -84 16 -40 8 6Z'), '#ffb3bd'); }, s * .16); } },
  neko: { name: 'ねこさん', col: '#f7a94a', sh: '#d9822a', pitch: 1.45, vk: 1.25, back() { for (const s of [-1, 1]) { paint(svg(`M${s * 84} -120L${s * 78} -206L${s * 18} -176Z`), '#f7a94a', '#d9822a', { lw: 6 }); fill(svg(`M${s * 72} -140L${s * 70} -186L${s * 36} -168Z`), '#ffc9b0'); } }, front() { for (const s of [-1, 1]) { line([[s * 52, 0], [s * 104, -8]], 4, INK); line([[s * 52, 12], [s * 102, 18]], 4, INK); } }, top() { for (const x of [-22, 0, 22]) line([[x, -88], [x * .8, -62]], 9, '#d9822a'); } },
  obake: { name: 'おばけくん', col: '#f3f0ff', sh: '#cfc8ee', pitch: 1.05, vk: .95, ghost: 1, wish: 'burnt', ask: 'まっくろに こがしてね〜', top() { at(0, -104, () => { fill(svg('M-15 0C-26 -20 -8 -28 -8 -48C10 -34 26 -20 15 0Z'), '#6fb8ff'); fill(svg('M-6 0C-12 -10 -3 -16 -2 -26C8 -16 12 -8 6 0Z'), '#d9f0ff'); }); } },
  robo: { name: 'ロボくん', col: '#9fc3d6', sh: '#6f98ae', pitch: .9, vk: 1.1, square: 1, back() { line([[0, -170], [0, -214]], 10, INK); paint(blob(15, 15, 1), '#ffd24a', '#e8a01c', { lw: 5 }); at(0, -218, () => paint(blob(15, 15, 1), '#ffd24a', '#e8a01c', { lw: 5 })); for (const s of [-1, 1]) paint(rr(s * 98 - 13, -118, 26, 52, 8), '#e8452c', '#b52e1b', { lw: 5 }); } },
  ryu: { name: 'りゅうのこ', col: '#6fc06a', sh: '#48994a', pitch: 1.25, vk: 1.05, wish: 'spicy', only: 'curry', ask: 'からーく してね!', back() { for (const s of [-1, 1]) paint(svg(`M${s * 28} -164Q${s * 34} -212 ${s * 72} -222Q${s * 66} -186 ${s * 66} -150Z`), '#ffe6a3', '#e3b95a', { lw: 6 }); }, front() { paint(blob(46, 28, 3), '#c9ecae', '#a2d284', { lw: 0 }); for (const s of [-1, 1]) dot(s * 14, -8, 5, '#48994a'); } },
  pen: { name: 'ペンギンさん', col: '#35507c', sh: '#233a5f', pitch: 1.5, vk: 1.35, face: '#fffaf2', beak: '#ffb52b' },
  kappa: { name: 'かっぱさん', col: '#8ccf5e', sh: '#63a93c', pitch: 1.15, vk: 1.15, beak: '#ffd24a', top() { for (let i = -3; i <= 3; i++) paint(svg(`M${i * 24 - 13} -92Q${i * 24} -60 ${i * 24 + 13} -92Z`), '#4b7a34', 0, { lw: 4 }); at(0, -88, () => { paint(blob(66, 20, 2, .02), '#eafcff', '#a9dbe8', { lw: 6 }); }); } },
};
function guest(id, mood = 'normal', t = 0, o = {}) {
  const g = GUEST[id], sooty = mood === 'black', col = mood === 'fire' ? mix(g.col, '#ff3a1a', .55) : g.col, sh = mood === 'fire' ? '#c22a12' : g.sh;
  const bob = mood === 'happy' || mood === 'love' ? -Math.abs(Math.sin(t * 7)) * 18 : mood === 'fire' ? Math.sin(t * 40) * 4 : Math.sin(t * 2.2 + (o.seed || 0)) * 3;
  c.save(); c.translate(0, bob);
  /* からだ */
  if (g.ghost) paint(svg('M-92 -60C-104 60 -96 110 -104 170H104C96 110 104 60 92 -60Z'), col, sh, { lw: 6 });
  else { paint(svg('M-74 -20C-104 20 -112 90 -112 170H112C112 90 104 20 74 -20Z'), col, sh, { lw: 6, d: 12 }); if (g.face) fill(svg('M-48 0C-70 50 -70 120 -70 170H70C70 120 70 50 48 0Z'), g.face); }
  if (mood === 'eat') for (const s of [-1, 1]) at(s * 60, 96 - Math.abs(Math.sin(t * 8)) * 30, () => paint(blob(24, 24, 3), col, sh, { lw: 6 }));
  if (mood === 'happy' || mood === 'love') for (const s of [-1, 1]) { line([[s * 92, 50], [s * 138, -20]], 42, INK); line([[s * 92, 50], [s * 138, -20]], 31, col); }
  g.back && g.back();
  at(0, -92, () => {
    const hd = g.square ? rr(-90, -78, 180, 156, 30) : blob(98, 88, 5, .015); paint(hd, col, sh, { lw: 6, d: 13 });
    if (g.face) { fill(svg('M0 -34C-20 -62 -72 -50 -72 0C-72 46 -40 66 0 66C40 66 72 46 72 0C72 -50 20 -62 0 -34Z'), g.face); }
    at(0, 22, () => g.front && g.front());
    if (sooty) { c.save(); c.clip(hd); c.globalAlpha = .42; for (const [x, y, r, q] of [[-58, 26, 30, 2], [50, -44, 26, 4], [66, 38, 22, 6], [-22, -62, 20, 8], [8, 58, 24, 3]]) at(x, y, () => fill(blob(r, r * .72, q, .16), '#6b625e'), q); c.globalAlpha = 1; c.restore(); }
    face(mood, t, g);
  });
  if (g.top) at(0, -92, () => { g.top(); });
  if (sooty) for (let i = 0; i < 3; i++) { const q = (t * .5 + i / 3) % 1; c.globalAlpha = .55 * (1 - q); dot((i - 1) * 30 + Math.sin(t * 3 + i) * 8, -190 - q * 90, 13 + q * 20, '#8d8480'); c.globalAlpha = 1; }
  c.restore();
}
function face(m, t, g) {
  const blink = (t % 3.7) < .13, ey = -10, ex = 38;
  c.globalAlpha = .5; for (const s of [-1, 1]) oval(s * 62, 18, 15, 10, '#ff7f7a'); c.globalAlpha = 1;
  for (const s of [-1, 1]) at(s * ex, ey, () => {
    if (m === 'happy' || m === 'eat') curve('M-13 5Q0 -12 13 5', 7, INK);
    else if (m === 'love') fill(starPath(22), '#ffcf2e');
    else if (m === 'fire' || m === 'wow') { dot(0, 0, 17, '#fff'); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); dot(0, 0, 5, INK); }
    else if (m === 'black') { const p = new Path2D(); for (let i = 0; i <= 26; i++) { const a = i * .5 + t * 3 * s, r = i * .62; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } curve(p, 4.5, INK); }
    else if (m === 'sad') curve(`M-12 ${-4 * s}L12 ${4 * s}`, 7, INK);
    else if (blink) line([[-10, 0], [10, 0]], 6, INK);
    else { oval(0, 0, 9, 12, INK); dot(-3, -4, 3.5, '#fff'); }
  });
  const my = 26;
  if (g.beak) { const open = m === 'eat' ? Math.abs(Math.sin(t * 12)) * 12 : m === 'fire' || m === 'wow' || m === 'love' ? 16 : m === 'happy' ? 9 : 0; if (open) paint(svg(`M-22 ${my}Q0 ${my + 14 + open * 1.6} 22 ${my}Z`), '#e8892a', 0, { lw: 5 }); paint(svg(`M-28 ${my + 2}Q0 ${my - 30} 28 ${my + 2}Q0 ${my + 14} -28 ${my + 2}Z`), g.beak, '#e8892a', { lw: 5, d: 4 }); return; }
  if (!g.square) oval(0, 10, 9, 6.5, INK);
  if (m === 'eat') { const o = Math.abs(Math.sin(t * 12)); oval(0, my + 5, 13, 4 + o * 9, INK); }
  else if (m === 'happy' || m === 'love') { fill(svg(`M-24 ${my - 4}Q0 ${my + 2} 24 ${my - 4}Q20 ${my + 28} 0 ${my + 28}Q-20 ${my + 28} -24 ${my - 4}Z`), INK); oval(0, my + 19, 11, 7, '#ff7f7a'); }
  else if (m === 'wow' || m === 'fire') oval(0, my + 10, 15, 17, INK);
  else if (m === 'black' || m === 'sad') curve(`M-20 ${my + 10}Q-10 ${my} 0 ${my + 8}T20 ${my + 6}`, 6, INK);
  else curve(`M-14 ${my}Q-7 ${my + 9} 0 ${my + 1}Q7 ${my + 9} 14 ${my}`, 6, INK);
}
/* 店長 */
function tencho(t = 0, happy = 0) {
  at(0, Math.sin(t * 2.4) * 3, () => {
    paint(svg('M-66 -14C-92 20 -98 90 -98 150H98C98 90 92 20 66 -14Z'), '#fff', '#d6e2e6', { lw: 6 }); paint(svg('M-46 -14Q0 26 46 -14L30 -30H-30Z'), '#e8452c', '#b52e1b', { lw: 5 });
    at(0, -84, () => {
      paint(blob(88, 80, 8, .02), '#3a2a26', '#241815', { lw: 6 });
      for (const s of [-1, 1]) at(s * 80, 10, () => paint(blob(15, 18, 1), '#ffd9b8', '#f0b58c', { lw: 6 }));
      paint(blob(82, 76, 5, .015), '#ffdfc2', '#f3bb95', { lw: 6, d: 11 }); fill(svg('M-76 -14C-80 -74 80 -74 76 -14C60 -40 34 -30 20 -42C0 -24 -50 -40 -76 -14Z'), '#3a2a26');
      face(happy ? 'happy' : 'normal', t, { square: 0 });
      paint(svg('M-58 -52C-104 -66 -92 -124 -52 -112C-42 -150 42 -150 52 -112C92 -124 104 -66 58 -52L54 -28Q0 -44 -54 -28Z'), '#ffffff', '#d3e0e5', { lw: 6 });
    });
  });
}
