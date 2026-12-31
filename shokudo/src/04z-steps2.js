/* ===== 04z 工程の部品 その2 =====
   choose=えらんで入れる / nigiru=にぎる / yukiri=湯切り / hida=ぎょうざのひだ
   gyoyaki=ぎょうざを焼く / spread=クレープを広げる / maki=たたむ / layers=グラスに重ねる / swirl=ソフトクリーム */

Object.assign(VEG, {
  naganegi: { w: 560, h: 120, hard: .35, draw() { for (const [a, y] of [[-.13, -12], [.02, 0], [.16, 12]]) at(150, y, () => paint(svg('M0 -20L122 -13Q132 0 122 13L0 20Z'), '#5fb548', '#3f8f38', { lw: 6 }), a); paint(svg('M-262 -30Q-60 -38 170 -34L170 34Q-60 38 -262 30Q-276 0 -262 -30Z'), '#f7fbe6', '#cfdcae', { lw: 7, d: 10 }); paint(svg('M20 -36L176 -34V34L20 36Q60 0 20 -36Z'), '#a9d873', '#86b850', { lw: 0, d: 8 }); for (const y of [-14, 4, 20]) { c.globalAlpha = .4; line([[-250, y], [160, y]], 4, '#a3b57c'); c.globalAlpha = 1; } for (let i = 0; i < 6; i++) line([[-264, -20 + i * 8], [-282, -28 + i * 11]], 3.5, '#c9b88a'); } },
  narutobo: { w: 460, h: 150, hard: .1, draw() { paint(rr(-225, -62, 450, 124, 34), '#fffdf8', '#e3d6cc', { lw: 7, d: 12 }); for (let i = 0; i < 6; i++) { c.globalAlpha = .5; line([[-205, -48 + i * 20], [205, -48 + i * 20]], 4, '#e0cfc4'); c.globalAlpha = 1; } at(205, 0, () => { c.scale(.52, 1); c.scale(1.86, 1.86); ITEM.naruto(); }); } },
  cabbage: { w: 420, h: 270, hard: .22, draw() { paint(blob(200, 126, 6, .05, 9), '#b9e08a', '#8cc05a', { lw: 7, d: 16 }); for (const [k, a] of [[.8, .1], [.58, -.2], [.36, .3]]) { c.globalAlpha = .6; at(-10, 0, () => { const p = blob(200 * k, 126 * k, 3, .06, 8); c.lineWidth = 6; c.strokeStyle = '#7fb04d'; c.stroke(p); }, a); c.globalAlpha = 1; } curve('M-180 0Q-60 -10 40 0M-90 -4Q-50 -50 -10 -74M-60 4Q-20 50 20 70', 7, '#eef8d2'); } },
});
Object.assign(ITEM, {
  ume() { paint(blob(31, 30, 4, .05), '#e8455a', '#b92a44', { lw: 4 }); curve('M-14 -6Q0 4 14 -8M-8 10Q2 16 12 8', 3.5, '#b92a44'); oval(-9, -12, 7, 5, '#ffb3bd'); },
  sake() { paint(svg('M-34 -12Q-10 -34 26 -24Q40 -10 32 10Q10 32 -24 24Q-42 8 -34 -12Z'), '#ff9b6e', '#e8764a', { lw: 4 }); for (const x of [-18, -2, 14]) curve(`M${x} -20Q${x + 9} 0 ${x - 2} 20`, 4, '#ffd9c2'); },
  obi() { paint(rr(-52, -74, 104, 148, 8), '#22402f', '#15291f', { lw: 4 }); c.globalAlpha = .3; line([[-36, -52], [20, -46]], 5, '#6f9c7d'); line([[-24, 8], [34, 16]], 5, '#6f9c7d'); c.globalAlpha = 1; },
  me() { oval(0, 0, 15, 20, '#17261d'); dot(-5, -7, 5, '#ffffff'); },
  kuchi() { curve('M-24 -6Q0 24 24 -6', 11, '#17261d'); },
  hoppe() { paint(blob(24, 21, 2), '#ffa0a8', '#f27a88', { lw: 0, d: 3 }); oval(-7, -7, 6, 4, '#ffd3d6'); },
  chashu() { paint(blob(48, 42, 5, .05), '#d99a6c', '#a9653c', { lw: 5, d: 7 }); paint(blob(34, 28, 3, .07), '#f0c3a0', '#dba47c', { lw: 0, d: 4 }); curve('M-22 4Q-6 -18 12 -4T26 6M-14 18Q4 8 18 18', 5, '#fff0dc'); },
  menma() { [[-12, -6, -.3], [2, 4, .1], [14, -4, .4]].forEach(([x, y, a]) => at(x, y, () => paint(rr(-8, -30, 16, 60, 5), '#e8bd6c', '#c0913e', { lw: 4, d: 4 }), a)); },
  cherry() { curve('M4 -4Q10 -30 26 -40', 5, INK); curve('M4 -4Q10 -30 26 -40', 2.5, '#5fb548'); paint(blob(24, 23, 3), '#f0304a', '#b81c38', { lw: 4 }); oval(-8, -8, 6, 5, '#ffc2cb'); },
  pocky() { at(0, 0, () => { paint(rr(-7, -62, 14, 88, 6), '#6d3b1e', '#4a2512', { lw: 3.5, d: 3 }); paint(rr(-7, 22, 14, 36, 5), '#f0c68a', '#cf9650', { lw: 3.5, d: 3 }); }, .3); },
  waffle() { paint(svg('M-30 34L-8 -38Q24 -36 34 -8L-18 38Z'), '#f0bd72', '#cc9140', { lw: 4 }); line([[-20, 6], [10, 14]], 3, '#b97a35'); line([[-12, -18], [26, -8]], 3, '#b97a35'); line([[6, -34], [-14, 30]], 3, '#b97a35'); },
  mint() { leaf(0, 20, .72, -.7, '#5fc070'); leaf(0, 20, .72, .7, '#5fc070'); leaf(0, 20, .8, 0, '#6fd080'); },
  ice() { paint(blob(38, 34, 5, .06), '#fff8e2', '#ead7ae', { lw: 5, d: 8 }); oval(-12, -14, 10, 6, '#ffffff'); },
  flakeb() { for (let i = 0; i < 8; i++) at(-22 + hash(i) * 44, -20 + hash(i + 5) * 40, () => paint(blob(13, 9, i % 5, .2, 6), '#f2b04e', '#cf8428', { lw: 3, d: 3 }), i); },
  jelly() { paint(rr(-30, -26, 60, 54, 13), '#8fe0a0', '#4fb870', { lw: 4 }); fill(rr(-21, -18, 14, 28, 6), '#e2ffe6', .8); },
  matcha() { paint(blob(34, 31, 4, .06), '#9cc45a', '#759a38', { lw: 5, d: 7 }); oval(-11, -12, 9, 5, '#d8eda8'); },
  ichigos() { bottle('#f0304a'); }, gomas() { shakerIcon('#3a3230', 'ごま'); }, goma() { shakerIcon('#3a3230', 'ごま'); }, rayu() { bottle('#e8501f'); }, creams() { bottle('#fffdf2'); }, shoyu() { bottle('#5a2c15'); }, misos() { bottle('#c98a35'); }, shios() { bottle('#f2e6b8'); }, karas() { bottle('#e8231a'); },
});
{ const f0 = flake; flake = function (k, s = 1) { if (k === 'goma') { oval(0, 0, 5 * s, 3 * s, pick2(['#2b2522', '#4a403a', '#f2e2bc'])); } else f0(k, s); }; }

const PALM = 'M-92 -14C-110 -34 -84 -58 -66 -40L-46 -24C-10 -34 40 -34 78 -22C100 -14 100 22 78 34C30 58 -40 54 -70 28Z';
const palm = () => { paint(svg(PALM), '#ffd9b8', '#f0b58c', { lw: 7, d: 12 }); curve('M30 -26Q44 0 34 30M58 -24Q72 2 60 28', 5, '#e09d72'); paint(rr(70, -30, 74, 66, 14), '#fff', '#dfe7ea', { lw: 7 }); };
/* ごはんのつぶ */
const grains = (rx, ry, n = 70, sd = 0) => { for (let i = 0; i < n; i++) { const a = hash(i + sd) * TAU, r = Math.sqrt(hash(i + 90 + sd)); oval(Math.cos(a) * r * rx, Math.sin(a) * r * ry, 9, 4.5, i % 3 ? '#fdfdfb' : '#d9d8d0', hash(i) * 3); } };
/* k=0 まる → 1 さんかく */
function tri(R, k, sq = 1) { const p = new Path2D(), n = 60; for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = R * (1 + k * .115 * Math.cos(3 * (a + Math.PI / 2)) + k * .03 * Math.cos(6 * (a + Math.PI / 2))) * (1 + (1 - k) * .02 * Math.sin(a * 7)); p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * sq); } p.closePath(); return p; }
function onigiri(R, k) { paint(tri(R, k), '#ffffff', '#e1e0d8', { lw: 7, d: 16 }); c.save(); c.clip(tri(R - 8, k)); grains(R * 1.05, R * 1.05, 120); c.restore(); }

/* ---- カードから1つ えらんで 入れる。cfg.scene(d, t, 進みぐあい) が絵 ---- */
STEP.choose = (cfg, d) => {
  const opt = cfg.choice.map((o, i) => ({ ...o, x: 392, y: (i - (cfg.choice.length - 1) / 2) * 132 })); let sel = null, k = 0, p = 0, end = false; const lp = cfg.pour && A.loop('pour');
  return {
    bg: cfg.bg || 'table', hint: () => sel ? null : { type: 'tap', x: opt[0].x, y: opt[0].y },
    down(q) { if (sel) return; const o = opt.find(o => dist(q.x, q.y, o.x, o.y) < 70); if (!o) return; sel = o; SE.whoosh(1); d[cfg.key] = o.k; if (o.col) d.soup = o.col; o.tag && d.tags.add(o.tag); },
    update(dt) { if (!sel) return; if (k < 1) { k = Math.min(1, k + dt * 2.6); if (k === 1) { cfg.pour ? SE.splash() : SE.plop(); word(o_say(sel), -60, -230, 52, '#c9701a'); burst(-60, 0, 10, sel.col || '#ffffff', { v: 280 }); } } else { p = Math.min(1, p + dt / (cfg.sec || .8)); if (lp) { lp.set(p < 1 ? .5 : 0, .7 + p * .7); if (Math.random() < dt * 14) steam(rnd(-200, 80), rnd(-100, 40)); } if (p >= 1 && !end) { end = true; cfg.after && cfg.after(); Cook.done(1); } } },
    draw(t) {
      at(-60, 4, () => cfg.scene(d, t, sel ? p : 0, sel && k >= 1 ? sel : null));
      opt.forEach(o => { if (o === sel) { if (k < 1) at(lerp(o.x, -60, easeOut(k)), lerp(o.y, cfg.ty || 0, k) - Math.sin(k * Math.PI) * 170, () => ITEM[o.k](), cfg.pour ? -k * 2 : k * 6, 1.3 + (cfg.pour ? .5 : 0)); return; } at(o.x, o.y, () => { c.globalAlpha = sel ? .35 : 1; paint(rr(-58, -58, 116, 116, 26), '#fffaf0', '#e0d2bd', { lw: 6 }); ITEM[o.k](); c.globalAlpha = 1; }, 0, sel ? .9 : 1 + Math.sin(t * 4 + o.y) * .025); });
    },
  };
};
const o_say = o => o.say || 'ぽとん!';

/* ---- にぎる: おして、みどりのところで はなす ---- */
STEP.nigiru = (cfg, d) => {
  let on = false, h = 0, p = 0, sq = 0, rot = 0, rt = 0, hard = 0, sum = 0, n = 0, end = false; const lp = A.loop('wet');
  return {
    bg: 'table', hint: () => ({ type: 'hold', x: 40, y: 60 }),
    down() { if (!end) { on = true; h = 0; } },
    up() {
      if (!on || end) return; on = false; lp.set(0); const g = h < .28 ? 0 : h < .85 ? 2 : h < 1.15 ? 1 : -1; n++; sum += g === 2 ? 1 : g === 1 ? .7 : .3; rt += TAU / 3;
      if (g > 0) { SE.squish(1 + n * .06); SE.good(0); word('ぎゅっ!', rnd(-60, 60), -210, 66); sparkle(0, 0, 6); p += .21; } else if (g < 0) { hard++; SE.splat(); word('ぎゅ〜〜っ!', 0, -210, 70, '#5d8fc4'); burst(0, 0, 14, '#ffffff', { v: 380, size: 7 }); p += .21; } else { SE.squish(.7); word('ふわっ', rnd(-60, 60), -210, 44, '#2a7f9c'); p += .1; }
      if (p >= 1) { end = true; if (hard >= 3) d.tags.add('gyu'); d.tri = 1; Cook.done(sum / n); }
    },
    update(dt) { if (on) { h += dt; lp.set(clamp(h) * .35, .8 + h * .5); } sq += ((on ? clamp(h * 1.3 + .25) : 0) - sq) * Math.min(1, dt * 12); rot += (rt - rot) * Math.min(1, dt * 9); },
    draw(t) {
      const k = clamp(p); shadow(10, 190, 190, 24, .2); at(0, 20, () => onigiri(lerp(172, 152, k) * (1 - sq * .07), k), rot, 1 - sq * .08, 1 + sq * .04);
      for (const s of [-1, 1]) at(s * (252 - sq * 62), 34, () => palm(), s > 0 ? -.55 : .55, s * 1.35, 1.35);
      /* にぎる強さの わっか */
      c.lineWidth = 24; c.lineCap = 'butt'; const arc = (a, b, col) => { c.beginPath(); c.arc(0, 20, 224, -Math.PI / 2 + a * TAU, -Math.PI / 2 + b * TAU); c.strokeStyle = col; c.stroke(); }; if (!end) { c.globalAlpha = .9; arc(0, 1, '#fffaf0'); arc(.2, .61, '#7dbb4a'); arc(.61, .82, '#ffcf2e'); arc(.82, 1, '#e8452c'); c.globalAlpha = 1; const q = -Math.PI / 2 + Math.min(1, h / 1.4) * TAU; if (on) at(Math.cos(q) * 224, 20 + Math.sin(q) * 224, () => { dot(0, 0, 22, INK); dot(0, 0, 14, '#fff'); }); }
      ringMeter(400, -230, k);
    },
  };
};

/* ---- 湯切り: 下へ いきおいよく チャッ!チャッ! ---- */
STEP.yukiri = (cfg, d) => {
  let y = -60, on = false, off = 0, ly = 0, run = 0, rt = 0, n = 0, end = false, wet = 1; const N = cfg.count || 5;
  return {
    bg: 'wall', hint: () => ({ type: 'cross', x: 0, y: 30, r: 100 }),
    down(q) { on = true; off = q.y - y; ly = q.y; run = 0; rt = q.t; }, up() { on = false; },
    move(q) {
      if (!on || end) return; const dy = q.y - ly; ly = q.y; y = clamp(q.y - off, -170, 110); if (dy < -1) { run = 0; rt = q.t; return; } if (dy > 0) run += dy;
      if (run > 105) { const quick = q.t - rt < .34; run = -9999; if (!quick) { word('もっと はやく!', 0, -230, 40, '#2a7f9c'); return; } n++; wet = 1 - n / N; A.hiss({ f: 2600, to: 900, q: .7, d: .16, g: .6 }); SE.splash(); A.tone(190, { to: 90, d: .1, g: .4 }); word('チャッ!', (n % 2 ? 1 : -1) * 190, -120, 62, '#2a7f9c'); burst(0, y + 110, 22, ['#cfeffa', '#ffffff'], { v: 520, dir: Math.PI / 2, size: 11 }); if (n >= N) { end = true; sparkle(0, 0, 16); Cook.done(1); } }
    },
    update(dt) { if (!on) y += (-60 - y) * Math.min(1, dt * 4); if (Math.random() < dt * 26 * wet) puff('dot', rnd(-70, 70), y + 130, { vy: 200, g: 900, life: .5, size: rnd(4, 8), col: '#bfeaf7' }); if (Math.random() < dt * 10) steam(rnd(-80, 80), y - 60, 1.1); },
    draw() {
      shadow(0, 196, 250, 22, .25); paint(svg('M-240 120L-200 196H200L240 120Z'), '#cfe0e6', '#97adb7', { lw: 7 }); fill(svg('M-226 128H226L214 150H-214Z'), '#a9e2f5');
      at(0, y, () => { line([[96, -28], [330, -150]], 34, INK); line([[96, -28], [330, -150]], 21, '#c98a4a'); at(0, -34, () => { c.scale(1, .5); nestDraw(d, 118); }); const p = svg('M-112 -30Q-108 112 0 120Q108 112 112 -30Q0 12 -112 -30Z'); paint(p, '#dfe7ea', '#a9b7bd', { lw: 7 }); c.save(); c.clip(p); c.globalAlpha = .55; for (let i = -9; i < 10; i++) { line([[i * 22 - 60, -40], [i * 22 + 60, 130]], 3.5, '#7d929c'); line([[i * 22 + 60, -40], [i * 22 - 60, 130]], 3.5, '#7d929c'); } c.globalAlpha = 1; c.restore(); });
      for (let i = 0; i < N; i++) dot((i - (N - 1) / 2) * 40, 174, 13, INK), dot((i - (N - 1) / 2) * 40, 174, 9, i < n ? '#ffcf2e' : '#ffffff');
    },
  };
};

/* ---- ぎょうざ ---- */
function gyoza(skin = '#fff3d8', pl = 7, bottom) { const p = svg('M-66 20Q-62 -34 0 -40Q62 -34 66 20Q0 46 -66 20Z'); paint(p, skin, mix(skin, INK, .2), { lw: 5, d: 8 }); if (bottom) { paint(svg('M-60 16Q-52 -18 0 -22Q52 -18 60 16Q0 38 -60 16Z'), bottom, mix(bottom, INK, .25), { lw: 0, d: 6 }); c.globalAlpha = .5; oval(-18, -6, 20, 5, '#fff0c4', -.1); c.globalAlpha = 1; } for (let i = 0; i < pl; i++) { const a = Math.PI * (1 + (i + .5) / 7); at(Math.cos(a) * 58, -2 + Math.sin(a) * 34, () => line([[0, 0], [-Math.cos(a) * 12 + 3, 13]], 4, mix(skin, INK, .42))); } }
STEP.hida = (cfg, d) => {
  const N = 7, G = cfg.count || 3; let g = 0, pl = [], on = false, tot = 0, fly = 0, end = false, made = [], last = null; const P = i => { const a = Math.PI * (1 + (i + .5) / N); return [Math.cos(a) * 236, 100 + Math.sin(a) * 214]; };
  const close = () => { if (fly) return; const k = pl.filter(Boolean).length; tot += k; made.push(k); fly = .001; on = false; SE.pop(1.2); word(k >= 6 ? 'きれい!' : k >= 4 ? 'できた!' : 'パンク!?', 0, -190, 60, k >= 4 ? '#e8452c' : '#5d8fc4'); if (k >= 6) sparkle(0, -40, 14); };
  return {
    bg: 'board', hint: () => { const i = Array.from({ length: N }, (_, i) => i).find(i => !pl[i]) || 0, q = P(i); return { type: 'move', x0: q[0], y0: q[1], x: P(N - 1)[0], y: P(N - 1)[1] }; },
    down(q) { on = true; last = q; this.move(q); }, up() { on = false; if (pl[N - 1] || pl.filter(Boolean).length >= N - 2) close(); },
    move(q) { if (!on || fly || end) return; const L0 = last || q, far = dist(q.x, q.y, L0.x, L0.y), sub = far < 210 ? Math.ceil(far / 25) + 1 : 1; last = q; for (let i = 0; i < N; i++) if (!pl[i] && Array.from({ length: sub }, (_, j) => j / sub).some(j => dist(lerp(q.x, L0.x, j), lerp(q.y, L0.y, j), ...P(i)) < 56)) { pl[i] = 1; const k = pl.filter(Boolean).length; A.tone(mtof([60, 62, 64, 67, 69, 72, 74][k - 1] + 12), { d: .16, g: .24, type: 'triangle' }); SE.squish(1.2 + k * .08); word('きゅっ', P(i)[0], P(i)[1] - 50, 30, '#c9701a', { life: .5 }); } if (pl.filter(Boolean).length === N) close(); },
    update(dt) { if (fly) { fly += dt * 3.2; if (fly >= 1) { fly = 0; pl = []; g++; if (g >= G && !end) { end = true; d.pleat = tot / (N * G); if (d.pleat < .62) d.tags.add('panku'); Cook.done(clamp(d.pleat + .03)); } } } },
    draw(t) {
      c.save(); c.translate(12, 16); c.globalAlpha = .2; fill(rr(-430, -262, 860, 540, 34), '#3a1c10'); c.restore(); paint(rr(-430, -262, 860, 540, 34), '#f7d9a4', '#dcb270', { lw: 7, d: 10 });
      for (let i = 0; i < 30; i++) { c.globalAlpha = .55; dot(-400 + hash(i) * 800, -236 + hash(i + 50) * 480, 3 + hash(i) * 6, '#fffaf0'); c.globalAlpha = 1; }
      made.forEach((k, i) => { if (i < g) at(-330 + i * 130, 216, () => gyoza('#fff3d8', k), 0, .85); });
      if (end) return; const k = easeOut(clamp(fly)); at(lerp(0, -330 + g * 130, k), lerp(0, 216, k) - Math.sin(k * Math.PI) * 90, () => {
        const pt = i => { const a = Math.PI * (1 + i / 28); return [Math.cos(a) * 236, 100 + Math.sin(a) * 214]; }; const out = new Path2D(); for (let i = 0; i <= 28; i++) out[i ? 'lineTo' : 'moveTo'](...pt(i)); out.quadraticCurveTo(0, 160, -236, 100); out.closePath();
        at(0, -16, () => paint(out, '#fff3d8', '#dcc79a', { lw: 7, d: 8 })); for (let i = 0; i < N; i++) if (!pl[i]) { const q = P(i); at(q[0] * .94, 100 + (q[1] - 100) * .94, () => { paint(blob(38, 28, i, .12, 7), '#e58d7c', '#bf5f50', { lw: 4, d: 6 }); dot(-8, -4, 6, '#8cc152'); dot(10, 5, 5, '#8cc152'); }, i); }
        const f = new Path2D(); for (let i = 0; i <= 28; i++) { const q = pt(i), op = pl[Math.min(N - 1, Math.floor(i / 28 * N))] ? 1 : .86; f[i ? 'lineTo' : 'moveTo'](q[0] * op, 100 + (q[1] - 100) * op); } f.quadraticCurveTo(0, 160, -236, 100); f.closePath(); paint(f, '#fff8e6', '#e6d3a8', { lw: 7, d: 14 });
        for (let i = 0; i < N; i++) { const q = P(i), a = Math.PI * (1 + (i + .5) / N); if (pl[i]) { curve(`M${q[0]} ${q[1]}q${-Math.cos(a) * 30 + 12} 24 ${-Math.cos(a) * 52} 58`, 7, '#c9ae78'); } else { c.globalAlpha = .6 + Math.sin(t * 6 + i) * .3; dot(q[0], q[1], 17, '#e8452c'); dot(q[0], q[1], 9, '#ffe04a'); c.globalAlpha = 1; } }
      }, 0, lerp(1, .24, k));
      for (let i = 0; i < G; i++) dot(330 + i * 38 - 38, -226, 14, INK), dot(330 + i * 38 - 38, -226, 9, i < g ? '#ffcf2e' : '#fffaf0');
    },
  };
};
STEP.gyoyaki = (cfg, d) => {
  let v = 0, ph = 'fry', s = 0, up = null, z = 0, vz = 0, rot = 0, cue = false, warn = 0, end = false, lid = 0, wob = 0; const sz = A.loop('sizzle'), bo = A.loop('boil'), fire = A.loop('fire'); fire.set(.12); SE.jyu(); const go = s => Cook.tell(s);
  return {
    bg: 'stove', hint: () => ph === 'fry' && v > .45 ? { type: 'tap', x: 40, y: 20 } : ph === 'open' ? { type: 'up', y: 0, r: 110 } : null, busy: () => ph === 'steam' || (ph === 'fry' && v < .45),
    down(q) { up = q; if (ph === 'fry') { if (v < .42) { wob = 1; word('まだだよ', 0, -190, 42, '#2a7f9c'); SE.nono(); A.say('まだなのだ!'); return; } ph = 'steam'; SE.jyu(); SE.splash(); SE.jyu(); word('ジュワァァ〜〜!!', 0, -200, 76); for (let i = 0; i < 26; i++) steam(rnd(-190, 190), rnd(-120, 120), 2.2); up = null; go('ふたを して むすのだ!'); } },
    up() { up = null; },
    move(q) { if (ph !== 'open' || !up || end) return; if (q.y > up.y) { up = q; return; } if (up.y - q.y > 78) { up = null; ph = 'fly'; vz = 1500; SE.whoosh(1); word('くるりんっ!', 0, -200, 64); } },
    update(dt, t) {
      wob *= 1 - dt * 6; if (ph === 'fry') { v += dt * .13; if (Math.random() < dt * (5 + v * 6)) (v > .98 ? smoke : steam)(rnd(-160, 160), rnd(-120, 60)); if (!cue && v > .56) { cue = true; SE.ready(); word('いまだ! みず!', 0, -235, 54, '#e8892a'); A.say('いまなのだ!'); } if (v > 1 && t - warn > 1.8) { warn = t; word('こげちゃう!', 0, -200, 46); SE.nono(); A.say('こげちゃうのだ!'); } }
      if (ph === 'steam') { s += dt; lid = Math.min(1, lid + dt * 5); if (Math.random() < dt * 22) steam(pick([-1, 1]) * rnd(180, 230), rnd(-60, 60), 1.5); if (Math.random() < dt * 9) A.tone(rnd(1800, 2500), { d: .04, g: .07 }); if (s > 3) { ph = 'open'; SE.poof(); SE.ding(); word('パカッ!', 0, -180, 76); for (let i = 0; i < 30; i++) steam(rnd(-170, 170), rnd(-140, 100), 2.4); go('うえに シュッと はらって、おさらに のせるのだ!'); } }
      if (ph === 'open' || ph === 'fly') lid = Math.max(0, lid - dt * 3);
      sz.set(ph === 'fry' ? .34 : ph === 'open' ? .2 : 0, .9 + v * .2); bo.set(ph === 'steam' ? .6 : 0, 1.1 + s * .08);
      if (ph === 'fly') { z += vz * dt; vz -= 2600 * dt; rot += dt * 5.4; if (vz < 0 && !end) { end = true; d.don = [v, v]; if (v > 1.12) d.tags.add('burnt'); Cook.done(v > 1.12 ? .15 : v > .95 ? .65 : v > .5 ? 1 : .8); } }
    },
    draw(t) {
      burner(244, true, t); pan(222); if (end) return; if (ph === 'steam') { fill(blob(214, 214, 3, .006), '#cfe8ee', .55); for (let i = 0; i < 22; i++) { const q = (t * 2 + hash(i)) % 1, a = hash(i + 3) * TAU, r = hash(i + 9) * 200; c.globalAlpha = 1 - q; dot(Math.cos(a) * r, Math.sin(a) * r, 5 + q * 14, '#fff'); c.globalAlpha = 1; } }
      const f = Math.cos(Math.min(Math.PI, rot)); at(Math.sin(t * 40) * wob * 8, -z * .55, () => { for (let i = 0; i < 5; i++) at((i - 2) * 78, Math.abs(i - 2) * 6, () => gyoza(ph === 'fry' ? '#fff3d8' : '#f7e6bd', 7, f < 0 ? cook(v) : 0), Math.PI / 2, 1.35, 1.2); if (ph === 'fry') for (let i = 0; i < 14; i++) { const q = (t * 2.4 + hash(i)) % 1; c.globalAlpha = 1 - q; dot((hash(i + 3) - .5) * 390, (hash(i + 8) - .5) * 200, 3 + q * 9, '#f3d08a'); c.globalAlpha = 1; } }, 0, 1 + z * .0007, (1 + z * .0007) * Math.max(.08, Math.abs(f)));
      if (lid > 0) at(Math.sin(t * 60) * 3 * (ph === 'steam' ? 1 : 0), -(1 - easeOut(lid)) * 560 + Math.sin(t * 47) * 2, () => { c.globalAlpha = .72; paint(blob(226, 226, 2, .004), '#d9ecf2', '#a9c6d0', { lw: 9, d: 16 }); c.globalAlpha = .8; c.beginPath(); c.arc(0, 0, 176, 3.4, 4.6); c.lineWidth = 17; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.stroke(); c.globalAlpha = 1; paint(blob(36, 36, 1), '#3a4a52', '#222e34', { lw: 6 }); });
      if (ph === 'fry') doneMeter(330, 10, v); if (ph === 'steam') ringMeter(320, -190, s / 3);
    },
  };
};

/* ---- クレープ: まるく まわして うすーく ---- */
STEP.spread = (cfg, d) => {
  let r = 62, on = false, last = null, sp = 0, da = 0, px = 80, py = 20, spin = 0, crazy = 0, hole = 0, end = false, acc = 0; const R1 = 214, sz = A.loop('sizzle'), rub = A.loop('wet'); SE.jyu();
  return {
    bg: 'stove', hint: () => ({ type: 'circle', r: 110 }), down(q) { on = true; last = q; px = q.x; py = q.y; }, up() { on = false; },
    move(q) { if (!on || end) return; const k = Math.min(1, 196 / Math.max(1, dist(q.x, q.y))); px = q.x * k; py = q.y * k; if (dist(q.x, q.y) > 24) { const a = wrap(Math.atan2(q.y, q.x) - Math.atan2(last.y, last.x)), b = Math.abs(a); da += b; spin += a; acc += b; r = Math.min(R1, r + b * 4.6); if (acc > 1.5) { acc = 0; SE.scrape(); } } last = q; },
    update(dt) { sp += (da / Math.max(dt, .001) - sp) * Math.min(1, dt * 7); da = 0; sz.set(.2); rub.set(clamp(sp / 12) * .3, 1); if (sp > 19 && !end) { crazy += dt; if (crazy > .8 && !hole) { hole = 1; d.tags.add('ana'); SE.pop(.6); word('ビリッ!', 60, -80, 62); } } if (hole) hole = Math.min(26, hole + dt * 70); if (Math.random() < dt * 5) steam(rnd(-r, r), rnd(-r, 0)); if (!end && r >= R1) { end = true; d.size = 212; sparkle(0, 0, 18); word('うす〜い!', 0, -220, 58); Cook.done(hole ? .6 : 1); } },
    draw(t) {
      burner(258, true, t); shadow(12, 16, 262, 258, .3); paint(blob(246, 246, 1, .004), '#4b575e', '#2f393e', { lw: 7, d: 10 }); fill(blob(230, 230, 1, .004), '#363f44'); paint(blob(r, r, 5, .03, 11), '#fbe6b0', '#ecd08c', { lw: 5, d: 6 }); c.save(); c.clip(blob(r, r, 5, .03, 11)); c.globalAlpha = .5; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(0, 0, 24 + i * 36, spin + i * .9, spin + i * .9 + 4.4); c.lineWidth = 9; c.strokeStyle = '#fff6d8'; c.lineCap = 'round'; c.stroke(); } c.globalAlpha = 1; c.restore();
      if (hole) [[60, -50, 1], [-70, 40, .8], [20, 90, .6], [-50, -80, .7]].forEach(([x, y, k], i) => at(x, y, () => paint(blob(hole * k, hole * .8 * k, i, .15), '#363f44', 0, { lw: 4, ink: '#d9b566' })));
      c.setLineDash([16, 13]); c.beginPath(); c.arc(0, 0, R1, 0, TAU); c.lineWidth = 6; c.strokeStyle = '#ffd24a'; c.stroke(); c.setLineDash([]); at(px, py, () => { line([[0, 0], [120, -190]], 24, INK); line([[0, 0], [120, -190]], 14, '#c98a4a'); at(0, 0, () => paint(rr(-86, -11, 172, 22, 10), '#e6ad63', '#b97a35', { lw: 6 }), Math.atan2(py, px) ); });
    },
  };
};
/* たたんで、くるくる、かみで つつむ */
STEP.maki = (cfg, d) => {
  let st = null, n = 0, a = 1, end = false, wob = 0; const back = '#f3cf86'; d.fold = 0; const say = ['パタン!', 'パタン!', 'くるりん!'];
  return {
    bg: 'table', busy: () => a < 1, hint: () => n === 1 ? { type: 'up', x: 60, y: 0, r: 110 } : { type: 'move', x0: -180, y0: 20, x: 180, y: 20 },
    down(q) { st = q; }, up() { st = null; }, move(q) { if (!st || a < 1 || end || dist(q.x, q.y, st.x, st.y) < 150) return; st = null; n++; a = 0; SE.whoosh(1); },
    update(dt) { wob *= 1 - dt * 6; if (a < 1) { a = Math.min(1, a + dt * 2.6); if (a === 1) { SE.slap(); SE.pop(.9 + n * .2); word(say[n - 1], 0, -220, 62); wob = 1; if (n === 3) { d.fold = 3; end = true; SE.good(2); sparkle(0, 0, 26); Cook.done(1); } } } },
    draw(t) {
      const flat = () => d.rec.draw(d), half = (x0, y0, w, h, fn) => { c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); fn(); c.restore(); }, bk = () => paint(blob(214, 214, 5, .03, 11), back, '#d9ad5c', { lw: 6, d: 8 }), e = Math.cos(a * Math.PI);
      at(0, 10, () => {
        if (n === 0) return flat(); if (n === 3) { if (a < 1) return at(0, 0, () => { half(0, -260, 300, 262, bk); }, a * 5, 1 - a * .5); return flat(); }
        if (n === 1) { half(0, -300, 320, 600, flat); if (a < 1 && e > 0) at(0, 0, () => half(-320, -300, 320, 600, flat), 0, e, 1); else half(0, -300, 320, 600, () => at(0, 0, bk, 0, a < 1 ? -e : 1, 1)); }
        if (n === 2) { half(0, -300, 320, 300, bk); if (a < 1 && e > 0) at(0, 0, () => half(0, 0, 320, 300, bk), 0, 1, e); else half(0, -300, 320, 300, () => at(0, 0, bk, 0, 1, a < 1 ? -e : 1)); line([[0, 0], [206, 0]], 6, INK); }
      }, 0, 1 + wob * .05);
      for (let i = 0; i < 3; i++) dot((i - 1) * 46, -290, 15, INK), dot((i - 1) * 46, -290, 10, i < n ? '#ffcf2e' : '#fffaf0');
    },
  };
};
function crepeCone(d) {
  const v = d.don ? d.don[1] : .6, col = cook(v * .8, '#fbe6b0'), dk = mix(col, INK, .22); shadow(16, 250, 90, 16, .2);
  paint(svg('M0 262L-172 -70Q-190 -196 -60 -206Q0 -232 60 -206Q190 -196 172 -70Z'), col, dk, { lw: 7, d: 14 });
  c.save(); c.clip(svg('M-158 -70Q-172 -182 -60 -190Q0 -214 60 -190Q172 -182 158 -70L70 60H-70Z')); fill(rr(-200, -240, 400, 330, 10), '#fff3d8'); for (let i = 0; i < 7; i++) at(-126 + i * 42, -96 + (i % 2) * 22, () => paint(blob(40, 36, i, .06), '#fffdf8', '#ead9cf', { lw: 4, d: 6 })); at(0, -78, () => { c.scale(.8, .74); if (d.layer) stamp(d.layer); }); c.restore();
  paint(svg('M0 262L-172 -70Q-120 -16 -40 6Q70 0 176 -84Z'), mix(col, '#fff6d8', .15), dk, { lw: 7, d: 12 }); for (let i = 0; i < 16; i++) { c.globalAlpha = .3; oval(-90 + hash(i) * 180, -10 + hash(i + 4) * 90, 9, 5, '#a86a24', i); c.globalAlpha = 1; }
  const p = svg('M0 276L-128 24L-60 48L0 26L60 48L128 24Z'); paint(p, '#fffaf0', '#e8d9c4', { lw: 7 }); c.save(); c.clip(p); for (let i = -4; i < 5; i++) { c.globalAlpha = .8; line([[i * 44 - 60, 0], [i * 44 + 60, 290]], 11, '#e8452c'); } c.globalAlpha = 1; c.restore();
}

/* ---- パフェ: グラスに かさねる ---- */
const LAY = { flakeb: '#f2b04e', ichigos: '#e8304a', jelly: '#7ed694', ice: '#fff8e2', matcha: '#9cc45a', chocos: '#5a2c15' };
const GLASS = 'M-128 -132L-92 118Q-84 150 -40 154H40Q84 150 92 118L128 -132Z';
function glassFill(d, grow = 1) {
  c.save(); c.clip(svg(GLASS)); fill(rr(-140, -140, 280, 300, 4), '#ffffff', .28); const L2 = d.layers || []; L2.forEach((k, i) => { const h = 60, y = 152 - (i + 1) * h, g = i === L2.length - 1 ? grow : 1, col = LAY[k], p = new Path2D(); p.moveTo(-140, y + h + 6); p.lineTo(-140, y + h * (1 - g)); for (let x = -140; x <= 140; x += 20) p.lineTo(x, y + h * (1 - g) + Math.sin(x * .05 + i * 2) * 5); p.lineTo(140, y + h + 6); p.closePath(); c.globalAlpha = k === 'jelly' ? .82 : 1; fill(p, col); c.globalAlpha = 1; c.save(); c.clip(p); if (k === 'flakeb') for (let j = 0; j < 26; j++) at(-120 + hash(j + i) * 240, y + hash(j + 7) * h, () => paint(blob(16, 10, j % 5, .2, 6), j % 2 ? '#ffca72' : '#e8983a', '#bf7420', { lw: 3, d: 3 }), j); else if (k === 'jelly') for (let j = 0; j < 8; j++) fill(rr(-110 + j * 30, y + 14 + (j % 2) * 16, 17, 17, 4), '#d8ffe0', .7); else for (let j = 0; j < 6; j++) oval(-100 + j * 42, y + 22 + (j % 3) * 9, 17, 5, '#ffffff', .1); c.restore(); }); c.restore();
}
function parfait(d, o = {}) {
  shadow(12, 252, 130, 18, .22); paint(svg('M-14 150L-18 214Q-86 224 -92 246H92Q86 224 18 214L14 150Z'), '#dff1f6', '#a9cbd6', { lw: 6 }); if (!o.empty) glassFill(d, o.grow); else { c.save(); c.clip(svg(GLASS)); fill(rr(-140, 110, 280, 60, 4), '#ffd9dc', .8); c.restore(); }
  c.globalAlpha = .3; fill(svg(GLASS), '#ffffff'); c.globalAlpha = .85; line([[-98, -106], [-72, 80]], 12, '#fff'); c.globalAlpha = 1; c.lineWidth = 8; c.strokeStyle = INK; c.stroke(svg(GLASS)); if (o.empty) return;
  (d.rings || []).forEach((q, i) => at(q[0], -128 - i * 32, () => { const w = 126 * (1 - i * .066); paint(blob(w, 32, 2 + i % 3, .03), '#fffdf6', '#e6d8cc', { lw: 6, d: 9 }); c.globalAlpha = .7; oval(-w * .4, -9, w * .2, 6, '#ffffff'); c.globalAlpha = 1; }, q[0] * .002));
  if (d.tip) { const n = d.rings.length, q = d.rings[n - 1]; at(q[0], -128 - n * 32 + 14, () => paint(svg('M-46 20Q-40 -8 -6 -20Q-2 -44 14 -54Q14 -26 34 -4Q48 14 40 22Q0 34 -46 20Z'), '#fffdf6', '#e6d8cc', { lw: 6 })); }
}
const parfK = d => { const h = 420 + ((d.rings || []).length + (d.tip ? 1.4 : 0)) * 32; return Math.min(1, 560 / h); };
STEP.layers = (cfg, d) => {
  const N = 4, opt = Object.keys(LAY).map((k, i) => ({ k, x: i < 3 ? -370 : 370, y: -150 + (i % 3) * 150 })); d.layers = []; let fl = null, g = 1, end = false;
  return {
    bg: 'wall', hint: () => ({ type: 'tap', x: 370, y: -150 + (d.layers.length % 3) * 150 }), busy: () => !!fl,
    down(q) { if (end || fl || g < 1) return; const o = opt.find(o => dist(q.x, q.y, o.x, o.y) < 76); if (o) { fl = { ...o, k2: 0 }; SE.whoosh(1); } },
    update(dt) { if (fl) { fl.k2 += dt * 2.8; if (fl.k2 >= 1) { d.layers.push(fl.k); fl = null; g = 0; SE.plop(); A.tone(mtof(60 + d.layers.length * 4), { d: .4, g: .22, type: 'triangle' }); word(['ザクザク!', 'とろ〜り!', 'ぷるん!', 'ひんやり!', 'まったり!', 'つや〜!'][Object.keys(LAY).indexOf(d.layers[d.layers.length - 1])], 0, -230, 54); } } if (g < 1) { g = Math.min(1, g + dt * 2.6); if (g === 1 && d.layers.length >= N && !end) { end = true; if (new Set(d.layers).size === 1) d.tags.add('onaji'); Cook.done(new Set(d.layers).size > 2 ? 1 : .86); } } },
    draw(t) { at(0, 0, () => parfait(d, { grow: easeOut(g) }), 0, .92); opt.forEach(o => at(o.x, o.y, () => { paint(rr(-62, -62, 124, 124, 28), '#fffaf0', '#e0d2bd', { lw: 6 }); at(0, 0, () => ITEM[o.k](), 0, 1.15); }, 0, 1 + Math.sin(t * 4 + o.y + o.x) * .02)); if (fl) at(lerp(fl.x, 0, easeOut(fl.k2)), lerp(fl.y, -60, fl.k2) - Math.sin(fl.k2 * Math.PI) * 150, () => ITEM[fl.k](), fl.k2 * 5, 1.4); for (let i = 0; i < N; i++) dot((i - 1.5) * 42, -286, 14, INK), dot((i - 1.5) * 42, -286, 9, i < d.layers.length ? '#ffcf2e' : '#fffaf0'); },
  };
};
STEP.swirl = (cfg, d) => {
  d.rings = []; let on = false, last = null, ang = 0, sx = 0, sn = 0, px = 0, py = 0, cam = 0, end = false, a0 = 0; const lp = A.loop('wet'), MX = 11;
  const fin = () => { if (end) return; end = true; on = false; d.tip = 1; SE.pop(1.4); const n = d.rings.length, x = Math.abs(d.rings[n - 1][0]); if (n >= 10) { d.tags.add('tower'); word('たか〜〜い!', 0, -200, 76); } else if (x > 58) { d.tags.add('naname'); word('かたむいてる〜!', 0, -200, 60); } Cook.done(x > 58 ? .75 : n >= 4 ? 1 : .8); };
  const arm = () => Cook.ok(() => { if (d.rings.length < 2) { word('もっと まわして!', 0, -190, 44, '#2a7f9c'); SE.nono(); return; } fin(); }); arm();
  return {
    bg: 'wall', hint: () => ({ type: 'circle', x: 0, y: 40, r: 90 }), down(q) { on = true; last = q; px = q.x; py = q.y; }, up() { on = false; last = null; },
    move(q) { if (!on || end) return; const b = Math.abs(wrap(Math.atan2(q.y - 40, q.x) - Math.atan2(last.y - 40, last.x))); last = q; px = q.x; py = q.y; if (dist(q.x, q.y, 0, 40) < 18) return; ang += Math.min(b, .8); a0 += Math.min(b, .8); sx += q.x; sn++; if (ang > TAU) { ang = 0; const p = d.rings.length ? d.rings[d.rings.length - 1][0] : 0; d.rings.push([clamp(p * .92 + clamp(sx / sn, -170, 170) * .13, -120, 120)]); sx = sn = 0; const n = d.rings.length; A.tone(mtof([60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 79][n - 1] + 12), { d: .22, g: .24, type: 'triangle' }); SE.squish(1.1); word(n + 'だん!', 190, -40, 46, '#c9701a'); if (n >= MX) fin(); } },
    update(dt) { cam += (d.rings.length * 32 - cam) * Math.min(1, dt * 6); lp.set(on && !end ? .4 : 0, 1.2); },
    draw(t) {
      const k = .92; at(0, 130 + cam * k, () => parfait(d), 0, k); const top = 130 + cam * k - (118 + d.rings.length * 32) * k, x = (d.rings.length ? d.rings[d.rings.length - 1][0] : 0) * k, w = Math.cos(a0) * 46;
      if (!end) { if (on) { const p = new Path2D(); p.moveTo(-13, -226); p.quadraticCurveTo(w * .4, -150, x + w - 16, top); p.lineTo(x + w + 16, top); p.quadraticCurveTo(w * .4 + 26, -150, 15, -226); p.closePath(); paint(p, '#fffdf6', '#e6d8cc', { lw: 5, d: 5 }); if (ang > .4) at(x, top - 4, () => { c.globalAlpha = .9; c.beginPath(); c.ellipse(0, 0, 112 - d.rings.length * 7, 26, 0, 0, ang); c.lineWidth = 34; c.lineCap = 'round'; c.strokeStyle = '#fffdf6'; c.stroke(); c.globalAlpha = 1; }); } }
      paint(rr(-74, -380, 148, 120, 18), '#e8452c', '#b52e1b', { lw: 7 }); paint(svg('M-40 -262H40L20 -218H-20Z'), '#dfe7ea', '#a9b7bd', { lw: 6 }); ringMeter(320, -190, d.rings.length / 6);
    },
  };
};
