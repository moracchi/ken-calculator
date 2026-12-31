/* ===== 04 工程(ミニゲーム)の部品 =====
   どの料理からでも使える。STEP.名前 = (cfg, d) => { draw, update, down, move, up, hint }
   cfg = 05-recipes.js に書いた設定 / d = いま作っている料理の状態
   終わったら Cook.done(0〜1の出来ばえ) を呼ぶ */
const STEP = {};
const dist = (a, b, x = 0, y = 0) => Math.hypot(a - x, b - y);
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

/* ---- そそぐ: おしている間だけ出る。点線でとめる ---- */
STEP.pour = (cfg, d) => {
  let lv = 0, on = false, end = false, tilt = 0, warned = false; const lp = A.loop('pour'), y0 = 172, yT = -20, Y = v => y0 - (y0 - yT) * v;
  const pathIn = svg('M-226 -92L-196 120Q-184 176 -120 176H120Q184 176 196 120L226 -92Z');
  return {
    bg: 'wall', hint: () => ({ type: 'hold', x: 260, y: 40 }),
    down() { if (!end) on = true; }, up() {
      if (!on) return; on = false; if (end) return;
      if (lv < .84) { word('もうちょっと!', 0, -140, 40, '#2a7f9c'); A.say('もうちょっとなのだ!'); return; }
      end = true; if (lv > 1.2) d.tags.add(cfg.over || 'watery'); d.level = lv; Cook.done(1 - clamp((Math.abs(lv - 1) - .07) * 2.4));
    },
    update(dt, t) {
      tilt += ((on ? 1 : 0) - tilt) * Math.min(1, dt * 12); const go = on && tilt > .6;
      if (go) { lv = Math.min(1.42, lv + dt * .34); if (Math.random() < dt * 22) burst(20 + rnd(-10, 10), Y(Math.min(lv, 1.3)) - 4, 1, cfg.col, { dir: -Math.PI / 2, v: 190, size: 7 }); if (cfg.hot && Math.random() < dt * 9) steam(rnd(-120, 120), Y(lv) - 30); }
      if (lv > 1.12 && !warned) { warned = true; word('ストップ!', 0, -190, 54); SE.nono(); A.say('ストップなのだ!'); }
      if (lv >= 1.36 && go) { burst(pick([-228, 228]), -96, 2, cfg.col, { v: 200, dir: Math.PI / 2 }); }
      lp.set(go ? .5 : 0, .75 + lv * .75);
    },
    draw(t) {
      shadow(14, 184, 230, 20, .25);
      const X = cfg.x || 0; c.save(); c.translate(X, 0);
      if (cfg.ves === 'bowl') { fill(pathIn, '#e4f6f8', .5); }
      else { for (const s of [-1, 1]) { const p = svg(`M${s * 218} -40Q${s * 290} -20 ${s * 210} 40`); c.lineCap = 'butt'; if (cfg.ves === 'pot') { c.lineWidth = 32; c.strokeStyle = INK; c.stroke(p); c.lineWidth = 20; c.strokeStyle = '#c93a24'; c.stroke(p); } } fill(pathIn, cfg.ves === 'pot' ? '#6d2a20' : '#2f5d8c'); fill(svg('M-206 -88L-178 116Q-168 158 -112 158H112Q168 158 178 116L206 -88Z'), cfg.ves === 'pot' ? '#9c4636' : '#fff7e6'); }
      c.save(); c.clip(cfg.ves === 'bowl' ? pathIn : svg('M-206 -88L-178 116Q-168 158 -112 158H112Q168 158 178 116L206 -88Z'));
      cfg.back && cfg.back(lv, d);
      const y = Y(Math.min(lv, 1.36)) - 0; if (lv > .01) {
        const p = new Path2D(); p.moveTo(-260, 220); for (let x = -260; x <= 260; x += 20) p.lineTo(x, y + Math.sin(x * .04 + t * 5) * (on ? 5 : 2)); p.lineTo(260, 220); p.closePath();
        c.globalAlpha = cfg.alpha ?? .8; c.fillStyle = cfg.col; c.fill(p); c.globalAlpha = .45; c.lineWidth = 6; c.strokeStyle = '#fff'; c.stroke(p); c.globalAlpha = 1;
      }
      cfg.front && cfg.front(lv, d, t, y); c.restore();
      /* 点線の めやす */
      c.setLineDash([16, 13]); line([[-222, yT], [222, yT]], 6, '#e8452c'); c.setLineDash([]); at(-258, yT, () => { paint(svg('M44 0L18 -24H-54V24H18Z'), '#e8452c', '#b52e1b', { lw: 5, d: 4 }); txt('ここまで', -13, 1, 16, '#fff'); });
      c.lineWidth = 8; c.strokeStyle = INK; c.stroke(pathIn); if (cfg.ves === 'bowl') { c.globalAlpha = .7; line([[-190, -60], [-172, 70]], 11, '#fff'); c.globalAlpha = 1; } else line([[-232, -92], [232, -92]], 17, INK), line([[-230, -93], [230, -93]], 8, cfg.ves === 'pot' ? '#ff7a5c' : '#5d8fc4');
      c.restore();
      const jx = 128 - tilt * 6, jy = -214;
      if (on && tilt > .6) { const p = new Path2D(); const yy = Y(Math.min(lv, 1.36)); p.moveTo(16, -224); p.quadraticCurveTo(2, -210, 8 + Math.sin(t * 20) * 2, yy); p.lineTo(32 + Math.sin(t * 23) * 2, yy); p.quadraticCurveTo(34, -200, 36, -214); p.closePath(); c.globalAlpha = .92; c.fillStyle = cfg.col; c.fill(p); c.globalAlpha = 1; }
      at(jx, jy, () => kettle(cfg.col, tilt));
    },
  };
};

/* ---- まぜる・こねる・いためる・にこむ: ぐるぐる ---- */
STEP.stir = (cfg, d) => {
  const R0 = cfg.pan ? 205 : 200, turns = cfg.turns || 8; let p = 0, px = 90, py = 40, on = false, last = null, sp = 0, spin = 0, acc = 0, spl = 0, sq = 0, sqa = 0, end = false, burn = 0, warn = 0, tm = 0;
  const heat = cfg.pan || cfg.pot, sz = heat && A.loop(cfg.simmer ? 'boil' : 'sizzle'), rub = A.loop(cfg.tool === 'te' ? 'wet' : 'rub'), fire = heat && A.loop('fire');
  const bits = (cfg.bits || []).flatMap(([k, n], j) => Array.from({ length: n }, (_, i) => ({ k, a: hash(i * 3 + j * 17) * TAU, r: 30 + hash(i * 5 + j * 7) * (R0 - 66), rot: hash(i) * 6, s: .62 + hash(i + j) * .2, w: .7 + hash(i * 9) * .5 })));
  return {
    bg: heat ? 'stove' : 'table', hint: () => ({ type: 'circle', r: 105 }),
    down(q) { on = true; last = q; px = q.x; py = q.y; }, up() { on = false; last = null; },
    move(q) {
      if (!on || end) return; const k = Math.min(1, (R0 - 34) / Math.max(1, dist(q.x, q.y))); px = q.x * k; py = q.y * k;
      if (last && dist(q.x, q.y) > 24 && dist(last.x, last.y) > 24) {
        const da = Math.abs(wrap(Math.atan2(q.y, q.x) - Math.atan2(last.y, last.x))), sg = Math.sign(wrap(Math.atan2(q.y, q.x) - Math.atan2(last.y, last.x)));
        acc += da; spin += sg * da * .75; sq = Math.min(1, sq + da * .8); sqa = Math.atan2(py, px); if (!cfg.simmer) p += da / TAU / turns; this.da = (this.da || 0) + da;
        if (acc > (cfg.tool === 'te' ? 1.9 : 1.35)) { acc = 0; if (cfg.tool === 'whisk') SE.whisk(); else if (cfg.tool === 'te') SE.squish(rnd(.8, 1.25)); else SE.scrape(); if (cfg.pan) for (let i = 0; i < 2; i++) A.hiss({ at: rnd(.08), f: rnd(3000, 6000), d: .015, g: .25 }); }
      } last = q;
    },
    update(dt, t) {
      sp += ((this.da || 0) / Math.max(dt, .001) - sp) * Math.min(1, dt * 7); this.da = 0; sq *= 1 - dt * 5; rub.set(clamp(sp / 11) * (cfg.tool === 'te' ? .34 : .16), .8 + sp * .05);
      if (sp > (cfg.fast || 17) && !end) { spl += dt; if (Math.random() < dt * 16) { const a = rnd(TAU); burst(Math.cos(a) * R0, Math.sin(a) * R0, 3, cfg.col[1], { v: 380, size: 13 }); if (Math.random() < .3) { SE.splash(); word('ビチャッ', Math.cos(a) * 250, Math.sin(a) * 210, 36, '#2a7f9c'); } } }
      if (heat) { sz.set((cfg.simmer ? .55 : .3) + burn * .15, 1 + burn * .1 - (cfg.simmer ? p * .25 : 0)); fire.set(.14); if (Math.random() < dt * (cfg.simmer ? 8 : 6)) steam(rnd(-120, 120), rnd(-120, 40)); }
      if (cfg.simmer && !end) {
        tm += dt; p = clamp(tm / (cfg.sec || 10)); burn = clamp(burn + (sp < 1.2 ? dt / 4.2 : -dt / 2.2), 0, 1.4);
        if (burn > .42 && Math.random() < dt * 12) smoke(rnd(-130, 130), rnd(-80, 60));
        if (burn > .42 && t - warn > 2.2) { warn = t; word('こげちゃう!', 0, -120, 50); SE.nono(); A.say('こげちゃうのだ!'); }
        d.burn = Math.max(d.burn || 0, burn);
      }
      if (!end && p >= 1) { end = true; if (spl > 1.2) d.tags.add('splash'); let s = 1 - clamp(spl * .3, 0, .5); if (cfg.simmer) { if ((d.burn || 0) > .95) { d.tags.add('burnt'); s = .25; } else s -= clamp((d.burn || 0) - .45) * .6; } cfg.end && cfg.end(d); Cook.done(s); }
    },
    draw(t) {
      if (heat) burner(R0 + 26, true, t); if (cfg.pan) pan(R0 + 6); else if (cfg.pot) pot(R0 - 2); else bowlTop(R0 - 2, cfg.bowl || '#ffd24a');
      const col = mix(cfg.simmer ? mix(cfg.col[0], cfg.col[1], p) : mix(cfg.col[0], cfg.col[1], p), '#2b1a16', clamp((d.burn || 0) * (cfg.simmer ? 1 : 0) - .35) * 1.1);
      if (cfg.dough) {
        const cr = 1 - p; for (let i = 0; i < 26; i++) { const a = hash(i) * TAU + spin * .4, r = 120 + hash(i + 7) * 60 * (.5 + cr); if (hash(i + 3) < cr) at(Math.cos(a) * r, Math.sin(a) * r, () => paint(blob(18, 15, i % 6, .16, 6), cfg.col[0], mix(cfg.col[0], INK, .25), { lw: 3, d: 4 })); }
        at(Math.cos(sqa) * sq * 16, Math.sin(sqa) * sq * 16, () => { at(0, 0, () => { paint(blob(142, 142, 4 + (Math.floor(spin * 1.4) % 5 + 5) % 5,   .02 + cr * .07, 14), col, mix(col, INK, .22), { lw: 6, d: 16 }); if (cfg.spots) for (let i = 0; i < 20; i++) { const a = hash(i) * TAU + spin * .3, r = Math.sqrt(hash(i + 30)) * 118; at(Math.cos(a) * r, Math.sin(a) * r, () => paint(rr(-8, -6, 16, 12, 4), cfg.spots[i % cfg.spots.length], 0, { lw: 2 }), i); } c.globalAlpha = .3; for (let i = 0; i < 3; i++) curve(`M${-70 + i * 30} ${-40 + i * 42}q50 ${22 - i * 9} 92 -4`, 7, mix(col, INK, .4)); c.globalAlpha = 1; }, spin * .3); }, sqa, 1 - sq * .13, 1);
      } else {
        fill(blob(R0 - 7, R0 - 7, 1, .006), col); c.save(); c.clip(blob(R0 - 7, R0 - 7, 1, .006));
        if (p < 1 && !cfg.pan) { c.globalAlpha = (1 - p) * .85; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(0, 0, 30 + i * 28, spin * (1.3 - i * .13) + i * 1.9, spin * (1.3 - i * .13) + i * 1.9 + 2.2); c.lineWidth = 23; c.lineCap = 'round'; c.strokeStyle = cfg.marble || '#fffdf2'; c.stroke(); } c.globalAlpha = 1; }
        c.globalAlpha = .2; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, 46 + i * 40, spin + i, spin + i + 1.6); c.lineWidth = 8; c.lineCap = 'round'; c.strokeStyle = '#fff'; c.stroke(); } c.globalAlpha = 1;
        if (cfg.simmer) for (let i = 0; i < 12; i++) { const q = (t * 1.3 + hash(i)) % 1, a = hash(i + Math.floor(t * 1.3 + hash(i)) * 7) * TAU, r = hash(i * 3 + Math.floor(t * 1.3 + hash(i)) * 5) * (R0 - 30); c.globalAlpha = 1 - q; dot(Math.cos(a) * r, Math.sin(a) * r, 5 + q * 17, mix(col, '#ffffff', .28)); c.globalAlpha = 1; }
        for (const b of bits) { const a = b.a + spin * b.w, r = b.r + Math.sin(spin * 2 + b.rot) * 9; at(Math.cos(a) * r, Math.sin(a) * r, () => bit(b.k, cfg.pan ? p * .5 : 0, burn), b.rot + spin * .6, b.s); }
        c.restore();
      }
      if (cfg.simmer) ringMeter(300, -190, p, '#7dbb4a', burn > .42);
      else ringMeter(300, -190, p, '#7dbb4a');
      at(px, py, () => tool(cfg.tool || 'whisk'), Math.sin(spin * 3) * .07, 1, 1);
    },
  };
};
function bit(k, brown = 0, burn = 0) {
  const g = x => mix(mix(x, '#c07a2e', brown), '#2b1a16', clamp(burn - .4));
  if (k === 'ninjin') paint(rr(-20, -16, 40, 32, 8), g('#ff9a3c'), g('#e6731c'), { lw: 4, d: 5 });
  else if (k === 'jaga') paint(blob(26, 21, 2, .12, 6), g('#ffe08a'), g('#e8bb52'), { lw: 4, d: 5 });
  else if (k === 'tama') { curve('M-24 8Q0 -18 24 8', 15, INK); curve('M-24 8Q0 -18 24 8', 8, g('#fff3d6')); }
  else if (k === 'niku') paint(blob(26, 20, 5, .14, 6), g('#d67a68'), g('#a94f42'), { lw: 4, d: 5 });
  else if (k === 'rice') oval(0, 0, 13, 8, mix(g('#fffaf0'), '#f0803c', clamp(brown * 2.4)));
  else if (k === 'ham') paint(rr(-17, -14, 34, 28, 5), g('#f7a3a0'), g('#dd7a78'), { lw: 4, d: 4 });
  else if (k === 'negi') { dot(0, 0, 11, g('#8cc152')); dot(0, 0, 5, '#f4ffd9'); }
  else if (k === 'beni') paint(rr(-13, -4, 26, 8, 3), '#f0455a', 0, { lw: 2 });
  else if (k === 'roux') ITEM.roux();
}
/* すすみぐあいの まるいメーター(ふえると わらう) */
function ringMeter(x, y, p, col = '#7dbb4a', bad) {
  at(x, y, () => { dot(0, 0, 50, INK); dot(0, 0, 45, '#fffaf0'); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 41, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p)); c.closePath(); c.fillStyle = bad ? '#e8452c' : col; c.fill(); dot(0, 0, 29, '#fffaf0'); for (const s of [-1, 1]) dot(s * 9, -5, 4, INK); curve(bad ? 'M-9 11Q0 2 9 11' : p > .5 ? 'M-11 4Q0 18 11 4' : 'M-8 8H8', 4, INK); });
}

/* ---- リズムで切る: おてほんを聞いて、まねして トントン ---- */
const VEG = {
  ninjin: { w: 540, h: 170, hard: .8, draw() { for (const a of [-.5, 0, .5]) at(-250, 0, () => paint(svg('M10 0C-10 -16 -40 -22 -64 -8C-44 8 -12 14 10 0Z'), '#5fb548', '#3f8f38', { lw: 5 }), a); paint(svg('M-250 0C-250 -70 -190 -74 -120 -64C0 -52 160 -34 254 -8Q264 0 254 8C160 40 0 58 -120 66C-190 74 -250 70 -250 0Z'), '#ff9a3c', '#e6731c', { lw: 7, d: 14 }); [[-180, -34], [-90, 20], [-20, -22], [70, 12], [150, -8]].forEach(([x, y]) => curve(`M${x} ${y}q14 6 30 0`, 5, '#d9661a')); } },
  jaga: { w: 420, h: 230, hard: .6, draw() { paint(blob(200, 104, 6, .045, 8), '#e8bb62', '#c08f3a', { lw: 7, d: 16 }); [[-110, -30], [-30, 38], [40, -44], [110, 16], [-60, -60]].forEach(([x, y]) => oval(x, y, 9, 5, '#9c6f28', .4)); } },
  tama: { w: 400, h: 260, hard: .15, draw() { paint(svg('M196 0C176 -14 150 -40 118 -76C60 -134 -70 -136 -130 -76C-176 -30 -176 30 -130 76C-70 136 60 134 118 76C150 40 176 14 196 0Z'), '#fff6e0', '#e8d5ad', { lw: 7, d: 14 }); for (const k of [.78, .56, .34, .14]) { c.globalAlpha = .5; c.lineWidth = 5; c.strokeStyle = '#cdb27a'; c.stroke((() => { const p = new Path2D(); p.ellipse(-20, 0, 146 * k, 104 * k, 0, 0, TAU); return p; })()); c.globalAlpha = 1; } } },
  ham: { w: 440, h: 220, hard: .3, draw() { paint(rr(-210, -96, 420, 192, 54), '#f7a3a0', '#dd7a78', { lw: 7, d: 16 }); c.globalAlpha = .55; for (let i = 0; i < 16; i++) oval(-180 + hash(i) * 360, -70 + hash(i + 7) * 140, 15, 6, '#fff', hash(i) * 3); c.globalAlpha = 1; } },
  soba: { w: 560, h: 220, hard: .4, thin: 1, draw() { paint(rr(-270, -98, 540, 196, 20), '#c9b08a', '#a18660', { lw: 7, d: 12 }); for (let i = 0; i < 70; i++) dot(-256 + hash(i) * 512, -84 + hash(i + 80) * 168, 2.6, '#8d6f48'); c.globalAlpha = .55; for (const y of [-52, -8, 38]) line([[-262, y], [262, y]], 5, '#8d7148'); c.globalAlpha = 1; for (let i = 0; i < 26; i++) { c.globalAlpha = .5; dot(-250 + hash(i * 3) * 500, -90 + hash(i * 7) * 180, 6, '#fff7e6'); c.globalAlpha = 1; } } },
};
STEP.chop = (cfg, d) => {
  let i = 0, b0 = null, cuts = [], res = [], hit = 0, all = 0, ph = '', press = 0, img, V, len, tears = null, end = false, idle = 0, last = '';
  const load = () => { V = VEG[cfg.items[i].veg]; img = V.img || (V.img = sheet(V.w + 150, V.h + 60, Math.min(2, S * DPR * 1.1), V.draw)); len = cfg.items[i].beats || 4; cuts = []; res = []; last = ''; };
  const X = p => -V.w / 2 + V.w * (p + .5) / (len + .45);
  const begin = b => { b0 = b; load(); if (cfg.items[i].demo !== 0) for (const p of cfg.items[i].pat) if (p < 4) A.ac && SE.wood(A.beatTime(b0 + p), 1); if (cfg.items[i].demo === 0) for (let k = 0; k < 4; k++) A.ac && SE.wood(A.beatTime(b0 + k), k === 3); };
  load();
  return {
    bg: 'board', hint: () => tears ? { type: 'lr', x: 0, y: 0, r: 220 } : ph === 'play' ? { type: 'tap', x: 330, y: 170 } : null, busy: () => ph !== 'play' && !tears,
    down(q) {
      if (tears) return this.move(q); if (end || ph !== 'play') return;
      const bt = A.beat() - b0 - 4, pat = cfg.items[i].pat; if (bt < -.3 || bt > len + .2) return; const x = clamp(X(bt), -V.w / 2 + 6, V.w / 2 - 6);
      let bj = -1, be = 9; pat.forEach((p, j) => { if (res[j] === undefined && Math.abs(p - bt) < be) { be = Math.abs(p - bt); bj = j; } });
      const sec = be * A.spb, g = sec < .1 ? 2 : sec < .2 ? 1 : 0; if (g) { res[bj] = g; hit += g === 2 ? 1 : .7; cuts.push(X(pat[bj])); } else cuts.push(x);
      cuts.sort((a, b) => a - b); press = 1; SE.chop(V.hard, g); if (V.hard < .3) SE.crunch();
      word(g === 2 ? pick(['トン!', 'トントン!', 'サクッ!']) : g ? 'トン' : 'あれっ', x + rnd(-20, 20), -170, g === 2 ? 50 : 36, g === 2 ? '#e8452c' : g ? '#c9701a' : '#5d8fc4'); if (g === 2) sparkle(x, -110, 5);
      burst(x, 60, 4, cfg.items[i].bit || '#ffe08a', { v: 170, size: 6 });
    },
    move(q) { if (tears) for (const z of tears) if (!z.off && dist(q.x, q.y, z.x, z.y) < z.r + 30) { z.off = 1; SE.plop(); } },
    update(dt, t) {
      press = Math.max(0, press - dt * 9);
      if (tears) { tears.forEach(z => { z.y += dt * 14; if (z.off) z.off += dt * 5; }); idle += dt; if (!end && (tears.every(z => z.off) || idle > 7)) { end = true; fin(); } return; }
      if (end) return; if (b0 === null) { if (Cook.st > Math.max(.5, (Cook.vd || 0) - .3)) begin(Math.ceil(A.beat(0) / 4 + .12) * 4); return; }
      const bt = A.beat() - b0; const was = ph; ph = bt < 3.6 ? 'demo' : 'play'; if (was !== ph && ph === 'play') word('はい!', 330, -40, 54, '#1b8388');
      if (bt >= 4 + len - .06) {
        if (!cuts.length) { word('もういちど!', 0, -170, 50, '#1b8388'); A.say('もういちど やってみるのだ!'); begin(b0 + 4 + len); return; }
        const n = cfg.items[i].pat.length; all += n; (d.chop = d.chop || []).push(cuts.length / n); i++;
        if (i < cfg.items.length) begin(b0 + 4 + len);
        else if (cfg.tears) { SE.oops(); Cook.tell('たまねぎが めに しみるのだ〜! ゆびで ふくのだ!'); tears = [[-300, -90], [-80, 60], [140, -130], [330, 60], [-260, 190], [90, 210]].map(([x, y], k) => ({ x, y: y - 60, r: 96 + hash(k) * 34, off: 0 })); }
        else { end = true; fin(); }
      }
    },
    draw(t) {
      c.save(); c.translate(12, 16); c.globalAlpha = .22; fill(rr(-400, -190, 800, 420, 34), '#3a1c10'); c.restore(); paint(rr(-400, -190, 800, 420, 34), '#f7d9a4', '#dcb270', { lw: 7, d: 10 }); c.globalAlpha = .35; for (let k = 0; k < 7; k++) curve(`M${-370 + hash(k) * 160} ${-150 + k * 56}q200 ${hash(k + 4) * 24 - 12} 420 4`, 4, '#c98f48'); c.globalAlpha = 1; dot(350, -140, 21, '#b97a35'); dot(352, -137, 17, '#d79548');
      if (b0 === null || end && !tears) { if (!end) stamp(img, 0, 20); return; }
      const bt = A.beat() - b0, pat = cfg.items[Math.min(i, cfg.items.length - 1)].pat, slide = ph === 'demo' ? (1 - easeOut(clamp(bt * 1.4 + .2))) * 900 : 0;
      c.save(); c.translate(slide, 20); shadow(10, V.h * .36, V.w * .5, 34, .2);
      const e = [-(img.lw / 2), ...cuts, img.lw / 2], n = e.length - 1, k = img.width / img.lw;
      for (let j = 0; j < n; j++) { const w = e[j + 1] - e[j]; if (w < .5) continue; const off = (j - (n - 1) / 2) * (V.thin ? 5 : 11), a = n > 1 ? (hash(j + 2) - .5) * (V.thin ? .02 : .07) : 0; at(e[j] + w / 2 + off, n > 1 ? (hash(j) - .5) * 9 : 0, () => { c.drawImage(img, (e[j] + img.lw / 2) * k, 0, w * k, img.height, -w / 2, -img.lh / 2, w, img.lh); }, a); }
      /* 切るところの めじるし */
      if (!tears) pat.forEach((p, j) => { if (res[j]) return; const x = X(p), lit = ph === 'demo' && cfg.items[i].demo !== 0 && Math.abs(bt - p - .12) < .2; c.setLineDash([10, 12]); c.globalAlpha = lit ? 1 : .75; line([[x, -V.h / 2 - 14], [x, V.h / 2 + 14]], lit ? 11 : 5, lit ? '#e8452c' : '#7a4a26'); c.setLineDash([]); dot(x, -V.h / 2 - 30, lit ? 19 : 11, lit ? '#e8452c' : '#7a4a26'); if (lit) dot(x, -V.h / 2 - 30, 9, '#ffe04a'); c.globalAlpha = 1; });
      if (!tears) { const kx = ph === 'demo' ? -V.w / 2 - 80 : clamp(X(bt - 4), -V.w / 2 - 80, V.w / 2 + 40); at(kx, 30, () => knife(press)); }
      c.restore();
      if (ph === 'demo') { const cd = cfg.items[i].demo === 0 ? Math.floor(4 - bt) + (bt < 0 ? 0 : 0) : 0; at(0, -232, () => { paint(rr(-150, -32, 300, 60, 30), '#1b8388', '#125e62', { lw: 5, d: 4 }); txt(cfg.items[i].demo === 0 ? (bt < 0 ? 'いくよ…' : cd > 0 ? String(Math.min(4, cd)) : 'せーの!') : bt < 0 ? 'きいてね' : 'おてほん', 0, 0, 30, '#fff'); }); }
      if (tears) for (const z of tears) { if (z.off > 1) continue; at(z.x, z.y, () => { c.globalAlpha = .82 * (1 - clamp(z.off)); paint(svg(`M0 ${-z.r * 1.35}C${z.r * .5} ${-z.r * .6} ${z.r} ${-z.r * .1} ${z.r} ${z.r * .3}A${z.r} ${z.r} 0 0 1 ${-z.r} ${z.r * .3}C${-z.r} ${-z.r * .1} ${-z.r * .5} ${-z.r * .6} 0 ${-z.r * 1.35}Z`), '#a9e2f5', '#6cc0de', { lw: 6 }); oval(-z.r * .4, 0, z.r * .16, z.r * .34, '#fff', .3); c.globalAlpha = 1; }, 0, 1 + clamp(z.off) * .4); }
    },
  };
  function fin() { const q = d.chop.reduce((a, b) => a + Math.min(1, b), 0) / d.chop.length; if (q < .55) d.tags.add(cfg.few || 'goro'); Cook.done(clamp(hit / all + .08)); }
};

/* ---- のばす: めんぼうで たて・よこ ---- */
STEP.roll = (cfg, d) => {
  let a = 104, b = 96, px = 0, py = 0, on = false, last = null, ang = 0, ax = 0, ay = 1, acc = 0, end = false; const ta = cfg.w || 262, tb = cfg.h || 176, lp = A.loop('rub'); let sp = 0;
  return {
    bg: 'board', hint: () => ({ type: 'cross', r: 110 }),
    down(q) { on = true; last = q; px = q.x; py = q.y; }, up() { on = false; last = null; },
    move(q) {
      if (!on || end) return; const dx = q.x - last.x, dy = q.y - last.y, m = Math.hypot(dx, dy); last = q; px = clamp(q.x, -390, 390); py = clamp(q.y, -270, 270); sp += m; ax += (Math.abs(dx) - ax) * .2; ay += (Math.abs(dy) - ay) * .2;
      if (Math.abs(px) < a + 90 && Math.abs(py) < b + 90) { a = Math.min(ta * 1.16, a + Math.abs(dx) * .05); b = Math.min(tb * 1.18, b + Math.abs(dy) * .038); acc += m; if (acc > 92) { acc = 0; SE.roll(); burst(px + rnd(-60, 60), py, 2, '#fff7e6', { v: 90, size: 6, g: 60 }); if (Math.random() < .3) word('ゴロゴロ', px, py - 80, 34, '#a8602a'); } }
      if (a >= ta && b >= tb) { end = true; on = false; sparkle(0, 0, 16); Cook.done(1 - clamp(Math.max(a / ta, b / tb) - 1.03) * 1.6); }
    },
    update(dt) { ang += ((ax > ay * 1.15 ? Math.PI / 2 : 0) - ang) * Math.min(1, dt * 12); lp.set(clamp(sp / Math.max(dt, .001) / 2600) * .4, .6); sp = 0; },
    draw(t) {
      c.save(); c.translate(12, 16); c.globalAlpha = .2; fill(rr(-430, -262, 860, 540, 34), '#3a1c10'); c.restore(); paint(rr(-430, -262, 860, 540, 34), '#f7d9a4', '#dcb270', { lw: 7, d: 10 });
      for (let i = 0; i < 40; i++) { c.globalAlpha = .55; dot(-400 + hash(i) * 800, -236 + hash(i + 50) * 480, 3 + hash(i) * 6, '#fffaf0'); c.globalAlpha = 1; }
      shadow(8, 12, a + 4, b + 4, .16); const p = new Path2D(), n = 40, e = lerp(1, .55, clamp((a - 100) / 150)); for (let i = 0; i <= n; i++) { const q = i / n * TAU, C = Math.cos(q), Z = Math.sin(q), w = 1 + Math.sin(q * 5) * .012; p[i ? 'lineTo' : 'moveTo'](Math.sign(C) * Math.abs(C) ** e * a * w, Math.sign(Z) * Math.abs(Z) ** e * b * w); } p.closePath(); paint(p, cfg.col, mix(cfg.col, INK, .22), { lw: 6, d: 7 });
      if (cfg.spots) for (let i = 0; i < 46; i++) dot((hash(i) - .5) * 1.7 * a, (hash(i + 60) - .5) * 1.7 * b, 2.6, cfg.spots);
      c.setLineDash([18, 14]); c.lineWidth = 6; c.strokeStyle = '#e8452c'; c.stroke(rr(-ta, -tb, ta * 2, tb * 2, 60)); c.setLineDash([]);
      at(px, py, () => rollingPin(420), ang);
    },
  };
};

/* ---- ピザ生地を回して広げる ---- */
STEP.spin = (cfg, d) => {
  let r = 92, a = 0, v = 0, on = false, last = null, z = 0, vz = 0, tossed = 0, end = false, crazy = 0, hole = 0, wh = 0; const RT = 214, lp = A.loop('rub');
  const toss = () => { vz = 900; SE.whoosh(1); word('ビヨーン!', 0, -230, 52); };
  return {
    bg: 'table', hint: () => ({ type: 'circle', r: 120 }),
    down(q) { on = true; last = q; }, up() { on = false; last = null; },
    move(q) { if (!on || end) return; const da = wrap(Math.atan2(q.y, q.x) - Math.atan2(last.y, last.x)); last = q; if (dist(q.x, q.y) > 20) v += clamp(da, -.6, .6) * 2.2; v = clamp(v, -26, 26); },
    update(dt) {
      a += v * dt; v *= 1 - dt * (on ? 1.3 : .9); const s = Math.abs(v); lp.set(clamp(s / 20) * .35, .5 + s * .05); wh += s * dt; if (wh > TAU) { wh = 0; A.hiss({ f: 500 + s * 60, to: 300, q: 2, d: .16, g: .1 + s * .012, a: .05 }); }
      if (!end) { r = Math.min(RT, r + s * dt * 1.75); if (s > 21) { crazy += dt; if (crazy > 1.1 && !hole) { hole = 1; d.tags.add('ana'); SE.pop(.6); word('ビリッ!', 40, -60, 60); } } }
      if (hole) hole = Math.min(30, hole + dt * 80);
      const k = Math.floor((r - 92) / (RT - 92) * 3 + .001); if (k > tossed) { tossed = k; toss(); }
      z += vz * dt; vz -= 2400 * dt; if (z < 0) { if (vz < -300) { SE.slap(); burst(0, 90, 10, '#fff7e6', { v: 260, size: 8 }); } z = 0; vz = 0; if (tossed >= 3 && !end) { end = true; d.dough = r; sparkle(0, 0, 18); Cook.done(hole ? .6 : 1); } }
    },
    draw() {
      shadow(14 + z * .1, 22 + z * .3, r * (1 - z * .0006), r * .94 * (1 - z * .0006), .24);
      at(0, -z * .5, () => { paint(blob(r, r, 3, .03, 10), '#ffe9bf', '#e8c284', { lw: 6, d: 14 }); fill(blob(r - 26, r - 26, 5, .03, 9), '#fff3d6'); for (let i = 0; i < 22; i++) { const q = hash(i) * TAU, w = Math.sqrt(hash(i + 9)) * (r - 34); oval(Math.cos(q) * w, Math.sin(q) * w, 8, 4, '#f0d29a', q); } if (hole) { at(50, -30, () => paint(blob(hole, hole * .8, 4, .15), '#e98f7d', 0, { lw: 5 })); } }, a, 1 + z * .0011);
      ringMeter(310, -200, (r - 92) / (RT - 92));
    },
  };
};

/* ---- たまごをわる ---- */
STEP.egg = (cfg, d) => {
  let n = 0, op = 0, sh = 0, y = 0, end = false, dv = 0; const twin = Math.random() < .14;
  return {
    bg: 'table', hint: () => ({ type: 'tap', x: 40, y: -90 }),
    down() { if (end || n > 2) return; n++; sh = 1; if (n < 3) { SE.crack(); word(n === 1 ? 'コン!' : 'コンコン!', 120, -190, 48); burst(0, -40, 5, '#fff3dc', { v: 200, size: 6 }); } else { SE.crack(1); word('パカッ!', 130, -210, 62); } },
    update(dt) { sh = Math.max(0, sh - dt * 5); if (n > 2) { op = Math.min(1, op + dt * 3.2); if (op > .35 && !end) { dv += 1500 * dt; y += dv * dt; if (y > 170 && !end) { end = true; y = 170; SE.plop(); burst(0, 60, 8, ['#fff', '#ffcf4a'], { v: 220 }); d.twin = twin; if (twin) { word('ふたごの たまご!', 0, -60, 58, '#e8892a'); A.say('ふたごの たまごなのだ!'); SE.good(2); sparkle(0, 40, 20); } Cook.done(1); } } } },
    draw(t) {
      at(0, 90, () => { bowlTop(200, cfg.bowl ? '#8fd0d6' : '#ffd24a'); fill(blob(193, 193, 1, .006), cfg.bowl ? '#dff3f5' : '#fff3dc'); if (!cfg.bowl) for (let i = 0; i < 26; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + 7)) * 160; dot(Math.cos(a) * r, Math.sin(a) * r, 11 + hash(i) * 9, i % 2 ? '#fffaf0' : '#f5e3bd'); } });
      const yolk = (x, yy, k) => at(x, yy, () => { c.globalAlpha = .75; oval(0, 4, 64 * k, 42 * k, '#fff'); c.globalAlpha = 1; paint(blob(31 * k, 30 * k, 2), '#ffb52b', '#ef8a17', { lw: 5 }); oval(-9 * k, -10 * k, 8 * k, 6 * k, '#fff0b8'); });
      if (n > 2 && op > .2) { if (twin) { yolk(-34, -90 + y, .9); yolk(36, -84 + y, .9); } else yolk(0, -90 + y, 1.15); }
      if (y < 169 || !end) { const x = Math.sin(sh * 20) * 9 * sh; for (const s of [-1, 1]) at(x + s * op * 74, -118 - op * 34, () => { c.save(); c.clip(svg(s < 0 ? 'M-140 -140H-6L10 -100L-10 -60L12 -20L-8 20L10 60L-4 140H-140Z' : 'M140 -140H-6L10 -100L-10 -60L12 -20L-8 20L10 60L-4 140H140Z')); paint(svg('M0 -92C50 -92 78 -20 78 22C78 66 44 92 0 92C-44 92 -78 66 -78 22C-78 -20 -50 -92 0 -92Z'), '#ffe9d2', '#eabf98', { lw: 7, d: 12 }); c.restore(); if (n) curve(n === 1 ? 'M-10 -14L12 0L-6 18' : 'M2 -84L10 -60L-10 -34L12 -8L-8 20L10 52L-4 86', 5, INK); }, s * op * .9); at(-10, -30, () => hand(74, -40, 1, .9)); }
    },
  };
};

/* ---- フライパンに生地を流す: 大きさは自由 ---- */
STEP.pourpan = (cfg, d) => {
  let r = 0, on = false, end = false, t0 = 0; const lp = A.loop('pour'), sz = A.loop('sizzle');
  return {
    bg: 'stove', hint: () => ({ type: 'hold', x: 40, y: 20 }),
    down() { if (!end) { on = true; if (!r) SE.jyu(); } }, up() { if (!on || end) return; on = false; if (r < 52) { word('もっと!', 0, -150, 44, '#2a7f9c'); return; } end = true; d.size = r; if (r < 102) d.tags.add('mini'); if (r > 206) d.tags.add('deka'); word(r < 102 ? 'ちっちゃ!' : r > 206 ? 'でっかい!' : 'まんまる!', 0, -210, 56); Cook.done(r < 102 || r > 206 ? .7 : 1 - Math.abs(r - 155) / 260); },
    update(dt) { if (on) { r = Math.min(222, r + dt * (r < 60 ? 90 : 58)); if (r >= 222) this.up(); } lp.set(on ? .4 : 0, .7); sz.set(r ? .22 : .05); if (r && Math.random() < dt * 5) steam(rnd(-r, r), rnd(-r, 0)); },
    draw(t) {
      burner(244, true, t); pan(222); if (r) { c.save(); c.clip(blob(222, 222, 3, .006)); at(0, 0, () => paint(blob(r, r, 2, .02), '#fdeec2', '#efd595', { lw: 5, d: 8 })); c.restore(); }
      c.setLineDash([16, 13]); c.globalAlpha = .85; c.beginPath(); c.arc(0, 0, 155, 0, TAU); c.lineWidth = 6; c.strokeStyle = '#ffd24a'; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      if (on) line([[4, -210], [Math.sin(t * 18) * 3, 0]], 24, '#fdeec2'); at(26, -250, () => { at(0, 0, () => { line([[12, -10], [150, -70]], 26, INK); line([[12, -10], [150, -70]], 15, '#cfd8dc'); paint(blob(58, 44, 2), '#e3eaed', '#a9b7bd', { lw: 6 }); oval(-2, 0, 44, 30, '#fdeec2'); }); }, on ? -.35 : 0);
    },
  };
};

/* ---- 焼いて、上にはらって ひっくり返す ---- */
STEP.pan = (cfg, d) => {
  const omu = cfg.food === 'omelet', don = [cfg.once ? .7 : 0, 0], raw = cfg.raw, burger = cfg.food === 'hamburg'; let side = cfg.once ? 1 : 0, z = 0, vz = 0, rot = 0, vr = 0, air = false, leave = false, up = null, end = false, cue = false, wob = 0, jump = 0, warn = 0, face0 = 0; const sz = A.loop('sizzle'), fire = A.loop('fire'); fire.set(.12); let r = omu ? 176 : d.size || 150; const pet = d.tags.has('peta');
  SE.jyu();
  return {
    bg: 'stove', hint: () => don[side] > .45 && !air && !end ? { type: 'up', y: 0, r: 110 } : null, busy: () => don[side] < .45 || air,
    down(q) { up = q; }, up() { up = null; },
    move(q) {
      if (!up || air || end) return; if (q.y > up.y || q.t - up.t > .45) { if (q.y > up.y) up = q; else if (q.t - up.t > .45) up = { ...q }; return; } const dy = up.y - q.y; if (dy < 78) return; const vel = dy / Math.max(.03, q.t - up.t); up = null;
      if (don[side] < .42) { wob = 1; word('まだ なまだよ', 0, -150, 42, '#2a7f9c'); SE.nono(); A.say('まだ なまなのだ!'); return; }
      air = true; vz = clamp(vel * .55, 780, 2300); vr = Math.PI / (2 * vz / 2600); rot = 0; jump = vz; SE.whoosh(1); if (vz > 1750) word('ひゅ〜〜〜ん!', 0, -120, 60); if (side === 1) leave = true;
    },
    update(dt, t) {
      wob *= 1 - dt * 6; if (!air && !end) don[side] += dt * (cfg.rate || .13) * (don[side] > .85 ? .8 : 1); const v = don[side]; sz.set(air ? .08 : .3 + Math.min(.25, v * .2), .85 + v * .3); if (!air && Math.random() < dt * (5 + v * 8)) (v > .98 ? smoke : steam)(rnd(-r, r) * .8, rnd(-r, 0) * .8);
      if (!cue && v > .56 && !air) { cue = true; SE.ready(); word('いまだ!', 0, -235, 54, '#e8892a'); A.say('いまなのだ!'); } if (v > 1 && t - warn > 1.8 && !air) { warn = t; word('こげちゃう!', rnd(-60, 60), -200, 46); SE.nono(); A.say('こげちゃうのだ!'); }
      if (air) {
        z += vz * dt; vz -= 2600 * dt; rot += vr * dt; if (z <= 0) { z = 0; air = false; rot = 0; if (leave) { end = true; } else { side = 1; cue = false; SE.splat(); SE.jyu(); word(jump > 1750 ? '大ジャンプ!' : 'ジュワ〜!', 0, -190, 60); burst(0, 0, 14, ['#ffe9a8', '#fff'], { v: 380, size: 7 }); if (jump > 1750) { sparkle(0, 0, 18); d.jump = 1; A.say('だいジャンプなのだ!'); } } }
        if (leave && vz < 0 && !end) { end = true; d.don = don; d.egg = omu ? 1 : 0; if (omu && don[1] < .52) d.tags.add('toro'); const w = Math.max(...don); if (w > 1.12) d.tags.add('burnt'); const q = x => x > 1.12 ? .15 : x > .92 ? .6 : x > .5 ? 1 : .8; Cook.done((q(don[0]) + q(don[1])) / 2); }
      }
    },
    draw(t) {
      burner(244, true, t); pan(222); if (end && leave) return; const f = Math.cos(rot), top = side === 0 ? (rot > Math.PI / 2 ? don[0] : don[1]) : (rot > Math.PI / 2 ? don[1] : don[0]), topRaw = (side === 0 || cfg.food === 'crepe') && rot <= Math.PI / 2, k = 1 + z * .0009;
      shadow(10 + z * .15, 14 + z * .4, r * .98, r * .94, .35 / (1 + z * .003));
      at(Math.sin(t * 40) * wob * 9, -z * .55, () => {
        const col = cook(top, raw), edge = cook(don[side] * .9, raw); if (omu) { const e = eggCol(don[1]); paint(blob(r, r, 5, .03), e, mix(e, '#8a4d1f', .35), { lw: 6, d: 10 }); const q = clamp(1 - don[1] / .62); for (let i = 0; i < 24; i++) { const a = hash(i * 3) * TAU, w = Math.sqrt(hash(i + 31)) * (r - 40); at(Math.cos(a) * w + Math.sin(t * 3 + i) * 3 * q, Math.sin(a) * w, () => { c.globalAlpha = .25 + q * .6; fill(blob(30 + hash(i) * 20, 18 + hash(i) * 9, i % 7, .12), i % 3 ? '#fff3a8' : '#ffb52b'); c.globalAlpha = q * .7; oval(-5, -4, 8, 3, '#fffbe0'); c.globalAlpha = 1; }, a); } } else if (burger) paint(blob(r * 1.02, r * .86, 4, pet ? .13 : .035), topRaw ? mix(raw, cook(.5, raw), clamp(don[0] * .7)) : col, mix(edge, INK, .3), { lw: 6, d: 16 }); else { paint(blob(r + 5, r + 5, 2, .018), edge, mix(edge, INK, .2), { lw: 6, d: 6 }); fill(blob(r - 9, r - 9, 2, .02), topRaw ? '#fbe9b8' : col); }
        if (topRaw && !burger && !omu) for (let i = 0; i < 34; i++) { const q = clamp((don[0] - hash(i) * .5) * 4); if (q <= 0) continue; const a = hash(i + 4) * TAU, w = Math.sqrt(hash(i + 60)) * (r - 20); c.globalAlpha = q; dot(Math.cos(a) * w, Math.sin(a) * w, 4 + hash(i + 2) * 5, '#dcb968'); dot(Math.cos(a) * w - 1, Math.sin(a) * w - 1, 2, '#fff6d6'); c.globalAlpha = 1; }
        if (burger) { for (let i = 0; i < 16; i++) { const a = hash(i) * TAU, w = Math.sqrt(hash(i + 20)) * r * .78; oval(Math.cos(a) * w, Math.sin(a) * w * .84, 9, 6, mix(topRaw ? '#c9705f' : col, INK, .2), a); } if (!topRaw) for (const s of [-.45, 0, .45]) { c.globalAlpha = .35; line([[s * r - 30, -r * .5], [s * r + 30, r * .5]], 11, '#3b231b'); c.globalAlpha = 1; } }
      }, 0, k, k * Math.max(.06, Math.abs(f)));
      if (burger && !air) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 1, q = (t * 2.4 + hash(i)) % 1; c.globalAlpha = 1 - q; dot(Math.cos(a) * r * 1.1, Math.sin(a) * r * .95, 4 + q * 9, '#f3d08a'); c.globalAlpha = 1; }
      doneMeter(330, 10, don[side]);
    },
  };
};
/* 焼きかげんの めやす: 白→きつね色→黒 の帯 */
function doneMeter(x, y, v) {
  at(x, y, () => { const h = 300; c.save(); c.clip(rr(-20, -h / 2, 40, h, 20)); const g = c.createLinearGradient(0, h / 2, 0, -h / 2);[[0, '#fff3d0'], [.32, '#f7d58a'], [.45, '#ffb52b'], [.68, '#f08a24'], [.8, '#8a4520'], [1, '#2b1a16']].forEach(q => g.addColorStop(...q)); c.fillStyle = g; c.fillRect(-20, -h / 2, 40, h); c.restore(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(rr(-20, -h / 2, 40, h, 20)); at(38, h / 2 - h * .57, () => fill(starPath(18), '#ffe04a')); const yy = h / 2 - h * clamp(v / 1.25); at(-28, yy, () => { paint(svg('M18 0L-16 -20V20Z'), '#e8452c', '#b52e1b', { lw: 5, d: 3 }); }); });
}

/* ---- ハンバーグの空気ぬき: 両手で パン!パン! ---- */
STEP.pat = (cfg, d) => {
  let b0 = null, k = -1, res = {}, hits = 0, press = 0, flat = 0, end = false, good = 0; const N = cfg.count || 8;
  const pos = b => { const i = Math.floor(b), f = b - i, s = i % 2 ? 1 : -1; return { x: lerp(s * 190, -s * 190, f), y: 40 - Math.sin(f * Math.PI) * 170, r: f * Math.PI * (s > 0 ? -1 : 1) }; };
  return {
    bg: 'table', hint: () => ({ type: 'tap', x: k % 2 ? -190 : 190, y: 60 }),
    down() { if (b0 === null || end) return; const b = A.beat() - b0, i = Math.round(b), e = Math.abs(b - i) * A.spb; press = 1; if (i < 4 || i >= 4 + N || res[i]) return; if (e < .2) { res[i] = 1; hits++; good = 1; SE.slap(); const s = i % 2 ? 1 : -1; word(e < .1 ? 'パン!' : 'ぺち', s * 190, -90, e < .1 ? 66 : 44); burst(s * 190, 30, 7, ['#f2a493', '#fff'], { v: 270, size: 7 }); if (e < .1) sparkle(s * 190, 10, 6); } },
    update(dt) {
      press = Math.max(0, press - dt * 6); good = Math.max(0, good - dt * 5); if (end) return; if (b0 === null) { if (Cook.st > Math.max(.5, (Cook.vd || 0) - .3)) { b0 = Math.ceil(A.beat(0) / 4 + .12) * 4; for (let i = 0; i < 4; i++) A.ac && SE.wood(A.beatTime(b0 + i), i === 3); } return; }
      const b = A.beat() - b0, i = Math.floor(b - .42); if (i > k) { k = i; if (i >= 4 && i < 4 + N && !res[i]) { SE.splat(); flat = Math.min(1, flat + .2); word('ぺちょ…', (i % 2 ? 1 : -1) * 190, -70, 40, '#5d8fc4'); } }
      if (b > 4 + N - .4) { if (!hits) { b0 += 4 + N; k = -1; flat = 0; res = {}; word('もういちど!', 0, -200, 50, '#1b8388'); A.say('もういちど やってみるのだ!'); for (let i = 0; i < 4; i++) A.ac && SE.wood(A.beatTime(b0 + i), i === 3); return; } end = true; if (hits <= N * .4) d.tags.add('peta'); Cook.done(clamp(hits / N + .05)); }
    },
    draw(t) {
      const b = b0 === null ? 0 : A.beat() - b0, live = b0 !== null && b >= 0; const p = live ? pos(b) : { x: -190, y: 40, r: 0 }, i = Math.round(b);
      for (const s of [-1, 1]) { const near = live && (i % 2 ? 1 : -1) === s ? press : 0; at(s * 205, 96 - near * 16, () => { if (live && b > 3.5 && ((Math.ceil(b - .1) % 2) ? 1 : -1) === s) { const q = 1 - (b - .1 - Math.floor(b - .1)); c.globalAlpha = .8; c.beginPath(); c.arc(0, -30, 84 + q * 90, 0, TAU); c.lineWidth = 9; c.strokeStyle = '#ffb52b'; c.stroke(); c.globalAlpha = 1; } at(0, 0, () => { paint(svg('M-92 -14C-110 -34 -84 -58 -66 -40L-46 -24C-10 -34 40 -34 78 -22C100 -14 100 22 78 34C30 58 -40 54 -70 28Z'), '#ffd9b8', '#f0b58c', { lw: 7, d: 12 }); curve('M30 -26Q44 0 34 30M58 -24Q72 2 60 28', 5, '#e09d72'); paint(rr(70, -30, 74, 66, 14), '#fff', '#dfe7ea', { lw: 7 }); }, s > 0 ? .1 : -.1, s, 1); }); }
      shadow(p.x, 190, 90, 16, .2); at(p.x, p.y, () => { paint(blob(96 + flat * 34, 74 - flat * 26, 4 + Math.floor(flat * 4), .04 + flat * .1), '#e58d7c', '#bf5f50', { lw: 7, d: 14 }); for (let j = 0; j < 12; j++) oval((hash(j) - .5) * 140, (hash(j + 9) - .5) * 84, 7, 5, j % 3 ? '#fff0dc' : '#c9705f', j); }, p.r, 1 + good * .12, 1 - good * .2);
      if (live && b < 3.6) { at(0, -238, () => { paint(rr(-150, -32, 300, 60, 30), '#1b8388', '#125e62', { lw: 5, d: 4 }); txt(b < 3 ? String(4 - Math.floor(b)) : 'せーの!', 0, 0, 30, '#fff'); }); } else if (live) for (let j = 0; j < N; j++) { const x = (j - (N - 1) / 2) * 44; dot(x, -238, 16, INK); dot(x, -238, 11, res[j + 4] ? '#ffcf2e' : b > j + 4.4 ? '#9fb2ba' : '#fffaf0'); }
    },
  };
};

/* ---- そばをゆでる: ふきこぼれに さし水、よいときに すくう ---- */
STEP.boil = (cfg, d) => {
  let don = 0, foam = 0, up = null, end = false, lift = 0, cue = false, spill = 0, warn = 0; const lp = A.loop('boil'), fire = A.loop('fire');
  const N = Array.from({ length: d.tags.has('futo') ? 12 : 26 }, (_, i) => i);
  return {
    bg: 'stove', hint: () => foam > .55 ? { type: 'tap', x: 40, y: 0 } : don > .6 ? { type: 'up', r: 110 } : null, busy: () => foam < .55 && don < .6,
    down(q) { up = q; }, move(q) { if (up && !end && up.y - q.y > 90) { up = null; if (don < .5) { word('まだ かたいよ', 0, -150, 42, '#2a7f9c'); SE.nono(); A.say('まだ かたいのだ!'); return; } end = true; SE.splash(); SE.whoosh(1); word('ザバーッ!', 0, -170, 66); burst(0, 0, 18, '#d8f1f7', { v: 420 }); if (don > 1.12) d.tags.add('nobi'); if (spill > 1) d.tags.add('spill'); Cook.done((don > 1.12 ? .3 : don > .9 ? .75 : 1) - spill * .12); } },
    up() { if (up && !end) { if (foam > .25) { SE.splash(); A.hiss({ f: 3500, to: 900, d: .4, g: .25 }); word('ジュワッ', 40, -60, 44, '#2a7f9c'); foam = Math.max(0, foam - .6); burst(0, -20, 10, '#cfeffa', { v: 200 }); } } up = null; },
    update(dt, t) {
      if (end) { lift = Math.min(1, lift + dt * 2.2); lp.set(.2); return; } don += dt * .088; foam += dt * (.2 + foam * .1); lp.set(.45 + foam * .35, .9 + foam * .35); fire.set(.14); if (Math.random() < dt * 12) steam(rnd(-140, 140), rnd(-150, 0), 1.2);
      if (foam > .72 && t - warn > 1.7) { warn = t; word('ふきこぼれる!', 0, -200, 46); SE.nono(); A.say('ふきこぼれるのだ!'); } if (foam >= 1.05) { foam = .3; spill++; SE.jyu(); word('じゅわー!', 0, -120, 60); for (let i = 0; i < 5; i++) { const a = rnd(TAU); burst(Math.cos(a) * 210, Math.sin(a) * 210, 5, '#fff', { v: 160 }); } }
      if (!cue && don > .62) { cue = true; SE.ready(); word('いまだ! すくって!', 0, -245, 48, '#e8892a'); A.say('いまなのだ!'); }
    },
    draw(t) {
      burner(228, true, t); pot(200, '#5d8fc4'); fill(blob(196, 196, 1, .006), '#d9eee9'); c.save(); c.clip(blob(196, 196, 1, .006));
      const fat = d.tags.has('futo') ? 19 : 9, cc = d.rec.men ? mix('#e8c04e', d.rec.men, clamp(don)) : mix('#a98d62', '#c9b48c', clamp(don)); const nd = () => N.forEach(i => { const a = hash(i) * TAU + t * (.35 + hash(i + 2) * .25), r = 26 + hash(i + 11) * 130, w = Math.sin(t * 3 + i) * 26; const p = new Path2D(); p.moveTo(Math.cos(a) * r, Math.sin(a) * r); p.bezierCurveTo(Math.cos(a + .7) * (r + 30) + w, Math.sin(a + .7) * (r + 30), Math.cos(a + 1.4) * r, Math.sin(a + 1.4) * r - w, Math.cos(a + 2) * (r + 14), Math.sin(a + 2) * (r + 14)); curve(p, fat + 5, mix(cc, INK, .5)); curve(p, fat, cc); }); if (!end) nd();
      for (let i = 0; i < 26; i++) { const s = t * 1.5 + hash(i), q = s % 1, h = Math.floor(s) * 3 + i, a = hash(h) * TAU, r = Math.sqrt(hash(h + 40)) * 180; c.globalAlpha = .8 * (1 - q); dot(Math.cos(a) * r, Math.sin(a) * r, 5 + q * 15, '#ffffff'); c.globalAlpha = 1; }
      const F = clamp(foam); for (let i = 0; i < 46; i++) { const a = hash(i) * TAU + t * .2, r = lerp(214, lerp(200, 30, hash(i + 5)), F); if (F > .12) dot(Math.cos(a) * r, Math.sin(a) * r, 20 + F * 26 * hash(i + 9), i % 3 ? '#ffffff' : '#eefaf8'); } c.restore();
      if (foam > .8) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * .2; dot(Math.cos(a) * 208, Math.sin(a) * 208, 14 + 18 * (foam - .8) * 4 * hash(i), '#fff'); }
      if (end) at(0, -lift * 330, () => { zaru(t, 0); c.save(); c.scale(.8, .8); nestDraw(d, 120); c.restore(); }); else ringMeter(320, -190, don / .75, don > 1.05 ? '#e8452c' : '#7dbb4a', don > 1.05);
    },
  };
};
function zaru(t) { line([[120, 60], [300, 170]], 30, INK); line([[120, 60], [300, 170]], 18, '#c98a4a'); paint(blob(160, 150, 1, .008), '#e9d29a', '#c0a05a', { lw: 7, d: 10 }); c.globalAlpha = .55; c.save(); c.clip(blob(156, 146, 1, .008)); for (let i = -6; i <= 6; i++) { line([[i * 26, -160], [i * 26, 160]], 4, '#a07f3c'); line([[-160, i * 26], [160, i * 26]], 4, '#a07f3c'); } c.restore(); c.globalAlpha = 1; }
/* そばの かたまり */
function nestDraw(d, r) { const fat = d.tags.has('futo') ? 20 : 9, n = d.tags.has('futo') ? 11 : 24, col = d.rec.men ? (d.tags.has('nobi') ? '#fbeab4' : d.rec.men) : d.tags.has('nobi') ? '#d8c8a8' : '#b89a6c', w = d.tags.has('nobi') ? fat * 1.6 : fat; for (let i = 0; i < n; i++) { const a = hash(i * 3) * TAU, q = r * (.08 + hash(i + 4) * .84), p = new Path2D(); p.moveTo(Math.cos(a) * q, Math.sin(a) * q); p.bezierCurveTo(Math.cos(a + 1) * r, Math.sin(a + 1) * r, Math.cos(a + 2.1) * r * .5, Math.sin(a + 2.1) * r * .5, Math.cos(a + 3) * q, Math.sin(a + 3) * q); curve(p, w + 5, mix(col, INK, .55)); curve(p, w, mix(col, '#fff3d8', hash(i) * .35)); } }

/* ---- 冷たい水で シャッシャッ ---- */
STEP.shake = (cfg, d) => {
  let x = 0, on = false, lastX = 0, dir = 0, ext = 0, n = 0, end = false, off = 0; const N = cfg.count || 10, lp = A.loop('pour'); let sp = 0;
  return {
    bg: 'wall', hint: () => ({ type: 'lr', x: 0, y: 20, r: 120 }),
    down(q) { on = true; off = q.x - x; lastX = q.x; }, up() { on = false; },
    move(q) { if (!on || end) return; const dx = q.x - lastX; lastX = q.x; x = clamp(q.x - off, -170, 170); sp += Math.abs(dx); const s = Math.sign(dx); if (!s) return; if (s !== dir) { if (ext > 46) { n++; A.hiss({ f: 3000, to: 1300, q: .8, d: .13, g: .38 }); SE.splash(); word(pick(['シャッ', 'ザッ', 'シャッ']), x + s * -90, -130, 42, '#2a7f9c'); burst(x, 40, 9, ['#bfeaf7', '#fff'], { v: 330, dir: -Math.PI / 2 }); if (n >= N) { end = true; sparkle(0, 0, 14); Cook.done(1); } } dir = s; ext = 0; } ext += Math.abs(dx); },
    update(dt) { if (!on) x *= 1 - dt * 5; lp.set(.16 + clamp(sp / Math.max(dt, .001) / 1800) * .3, 1.2); sp = 0; },
    draw(t) {
      paint(rr(-26, -360, 52, 130, 12), '#dfe7ea', '#a9b7bd', { lw: 6 }); c.globalAlpha = .8; line([[Math.sin(t * 20) * 2, -232], [0, 60]], 34, '#bfeaf7'); c.globalAlpha = 1; line([[-6, -232], [-6, 60]], 6, '#fff');
      shadow(0, 196, 310, 24, .25); fill(svg('M-300 40L-262 176Q-256 200 -220 200H220Q256 200 262 176L300 40Z'), '#8fa6b0'); fill(svg('M-286 60H286L264 120H-264Z'), '#a9e2f5');
      at(x, 46 + Math.sin(x * .05) * 10, () => { line([[120, 0], [300, -70]], 30, INK); line([[120, 0], [300, -70]], 18, '#c98a4a'); paint(svg('M-160 -20Q-150 96 0 100Q150 96 160 -20Z'), '#e9d29a', '#c0a05a', { lw: 7 }); c.globalAlpha = .5; for (let i = -5; i <= 5; i++) curve(`M${i * 28} -14Q${i * 24} 60 ${i * 12} 94`, 4, '#a07f3c'); c.globalAlpha = 1; at(0, -34, () => { c.scale(1, .42); nestDraw(d, 146); }); }, x * .0011);
      const p = svg('M-300 96L-262 190Q-256 212 -220 212H220Q256 212 262 190L300 96Q200 116 100 98T-100 98T-300 96Z'); paint(p, '#cfe0e6', '#97adb7', { lw: 7 }); for (let i = 0; i < N; i++) dot((i - (N - 1) / 2) * 34, 164, 11, i < n ? '#ffcf2e' : '#ffffff');
    },
  };
};

/* ---- たこやき台: 流す → 中身 → くるん → 舟へ ---- */
STEP.tako = (cfg, d) => {
  const hs = Array.from({ length: 8 }, (_, i) => ({ x: -285 + (i % 4) * 150, y: -110 + (i >> 2) * 150, st: 0, v: 0, a: 0, b: 0, fl: 0, tr: 0, in: null, sh: 0 })), bx = -10, by = 262; let ph = 'pour', sel = 'tako', on = false, last = null, px = 0, py = -300, end = false, n = 0; const sz = A.loop('sizzle'), lp = A.loop('pour'), tray = ['tako', 'cheese', 'ichigo'];
  const TX = 410, TY = i => -140 + i * 118; let pouring = false;
  const go = (p, s) => { ph = p; Cook.tell(s); };
  return {
    bg: 'stove', hint: () => { if (ph === 'pour') { const h = hs.find(h => h.st < 1); return h && { type: 'hold', x: h.x, y: h.y }; } if (ph === 'in') { const h = hs.find(h => !h.in); return h && { type: 'tap', x: h.x, y: h.y }; } const h = hs.find(h => ph === 'flip' ? h.st === 1 && h.a > .42 : h.st === 2 && h.b > .4); return h && !h.fl ? { type: 'circle', x: h.x, y: h.y, r: 44 } : null; },
    down(q) { on = true; last = q; if (ph === 'in') tray.forEach((k, i) => { if (dist(q.x, q.y, TX, TY(i)) < 62) { sel = k; SE.tap(); } }); this.move(q); }, up() { on = false; last = null; hs.forEach(h => h.tr *= .6); },
    move(q) {
      if (!on) return; const m = last ? dist(q.x, q.y, last.x, last.y) : 0; last = q; px = q.x; py = q.y;
      const h = hs.find(h => dist(q.x, q.y, h.x, h.y) < 72); if (!h || end) return;
      if (ph === 'in' && !h.in) { h.in = sel; h.pop = 1; SE.plop(); word(sel === 'tako' ? 'ぽとん' : sel === 'cheese' ? 'とろ〜' : 'いちご!?', h.x, h.y - 60, 32, sel === 'ichigo' ? '#f0453f' : '#c9701a'); if (hs.every(h => h.in)) go('flip', 'きつねいろに なったら、ゆびで くるんと まわすのだ!'); }
      else if ((ph === 'flip' && h.st === 1) || (ph === 'out' && h.st === 2)) {
        if (h.fl) return; h.tr += m; if (h.tr < 105) return; h.tr = 0; const v = h.st === 1 ? h.a : h.b;
        if (v < (h.st === 1 ? .4 : .38)) { h.sh = 1; if (m) { word('まだ トロトロ', h.x, h.y - 60, 28, '#2a7f9c'); SE.squish(.8); } return; }
        if (h.st === 1) { h.fl = .001; SE.whoosh(1); A.tone(420 + hs.indexOf(h) * 45, { to: 840 + hs.indexOf(h) * 60, d: .14, g: .22 }); word('くるん!', h.x, h.y - 64, 36); }
        else { h.st = 3; h.go = .001; h.n = n++; SE.pop(1 + n * .06); word('ひょいっ', h.x, h.y - 64, 32, '#c9701a'); }
      }
    },
    update(dt, t) {
      const h0 = on && ph === 'pour' && hs.find(h => dist(px, py, h.x, h.y) < 82); pouring = on && ph === 'pour'; lp.set(pouring ? .38 : 0, .9); if (h0 && h0.v < 1) { if (!h0.v) SE.jyu(); h0.v = Math.min(1, h0.v + dt * 3.1); if (h0.v >= 1) { h0.st = 1; SE.tap(); } }
      if (ph === 'pour' && hs.every(h => h.st)) go('in', 'なかみを えらんで、あなに ぽとんと いれるのだ!');
      let f = 0; for (const h of hs) { h.sh *= 1 - dt * 6; if (h.pop) h.pop = Math.max(0, h.pop - dt * 4); if (h.v) f++; if (h.fl) { h.fl += dt * 3.4; if (h.fl >= 1) { h.fl = 0; h.st = 2; SE.jyu && A.hiss({ f: 4500, d: .35, g: .22 }); } } else if (h.st === 1) { h.a += dt * (ph === 'flip' ? .115 : .045); } else if (h.st === 2) h.b += dt * (ph === 'out' ? .11 : .1); if (h.go) h.go = Math.min(1, h.go + dt * 3); const v = h.st === 1 ? h.a : h.st === 2 ? h.b : 0; if (v > .95 && Math.random() < dt * 2) smoke(h.x, h.y - 20, .7); else if (v && Math.random() < dt * .9) steam(h.x, h.y - 20, .7); }
      sz.set(end ? 0 : f * .045, 1); if (ph === 'flip' && hs.every(h => h.st >= 2)) go('out', 'もういちど くるんして、ふねに のせるのだ!');
      if (!end && hs.every(h => h.st === 3 && h.go >= 1)) { end = true; d.balls = hs.map(h => Math.max(h.a, h.b)); const bad = d.balls.filter(v => v > 1.1).length; if (bad >= 3) d.tags.add('burnt'); const k = {}; hs.forEach(h => k[h.in] = (k[h.in] || 0) + 1); if (Object.keys(k).length > 1) d.tags.add('russia'); else if (k.ichigo) d.tags.add('ichigo'); else if (k.cheese) d.tags.add('cheese'); Cook.done(d.balls.reduce((s, v) => s + (v > 1.1 ? .15 : v > .9 ? .65 : 1), 0) / 8); }
    },
    draw(t) {
      for (let i = 0; i < 9; i++) at(-350 + i * 72, 172, () => { const h = 26 + 9 * Math.sin(t * 13 + i * 2); fill(svg(`M-15 0Q-13 ${-h * .6} 0 ${-h}Q13 ${-h * .6} 15 0Z`), '#ff8a1f'); });
      c.save(); c.translate(12, 16); c.globalAlpha = .3; fill(rr(-388, -210, 656, 348, 34), '#10181c'); c.restore(); paint(rr(-388, -210, 656, 348, 34), '#48555c', '#2c363b', { lw: 7, d: 10 });
      for (const h of hs) at(h.x, h.y, () => {
        dot(0, 0, 66, '#1f272b'); dot(2, 4, 60, '#333f45'); if (h.st === 3) return; const v = h.st === 2 ? h.a : h.a, bt = h.st === 2 ? h.b : h.a;
        if (h.st === 2) { shadow(5, 8, 57, 55, .3); at(Math.sin(t * 45) * h.sh * 6, 0, () => { paint(blob(56, 55, 3, .02), cook(h.a, '#fbe6b4'), mix(cook(h.a, '#fbe6b4'), INK, .28), { lw: 5, d: 9 }); c.beginPath(); c.arc(0, 0, 52, .4, 2.4); c.lineWidth = 9; c.strokeStyle = cook(h.b); c.lineCap = 'round'; c.stroke(); oval(-18, -22, 13, 8, '#fff', -.5); c.globalAlpha = 1; }); if (h.b > .4 && h.b < .92) at(40, -40, () => fill(starPath(11 + Math.sin(t * 7) * 2), '#ffe04a')); }
        else if (h.v) at(Math.sin(t * 45) * h.sh * 6, 0, () => { const q = h.fl; at(0, 0, () => { const flip = q > .5; dot(0, 0, 59 * h.v, flip ? cook(h.a, '#fbe6b4') : cook(bt * .95, '#fbe6b4')); if (!flip) { dot(0, 0, (h.a > .4 ? 47 : 53) * h.v, mix('#fdf0c8', '#f3d28c', clamp(h.a))); if (h.in) at(0, 0, () => ITEM[h.in](), .2, .78 + h.pop * .5); if (h.in) { c.globalAlpha = .28; dot(0, 0, 40, '#fdf0c8'); c.globalAlpha = 1; } } }, 0, 1, q ? Math.max(.12, Math.abs(Math.cos(q * Math.PI))) : 1); if (ph === 'flip' && h.a > .42 && h.a < .92 && !q) at(42, -42, () => fill(starPath(12 + Math.sin(t * 7) * 2), '#ffe04a')); });
      });
      if (ph === 'pour') hs.forEach(h => { if (!h.st) { c.setLineDash([9, 9]); c.beginPath(); c.arc(h.x, h.y, 58, 0, TAU); c.lineWidth = 5; c.strokeStyle = '#ffd24a'; c.stroke(); c.setLineDash([]); } });
      if (ph === 'in') tray.forEach((k, i) => at(TX, TY(i), () => { paint(rr(-52, -50, 104, 100, 24), sel === k ? '#ffd24a' : '#fffaf0', sel === k ? '#e8a01c' : '#e0d2bd', { lw: 6 }); ITEM[k](); }, 0, sel === k ? 1.1 : 1));
      if (ph === 'flip' || ph === 'out') { let v = 0; hs.forEach(h => { v = Math.max(v, h.st === 1 ? h.a : h.st === 2 ? h.b : 0); }); doneMeter(400, -36, v); }
      boat(bx, by, .62); hs.forEach(h => { if (h.st === 3) { const k = easeOut(h.go), tx = bx - 128 + (h.n % 4) * 85, ty = by - 26 + (h.n >> 2) * 44; at(lerp(h.x, tx, k), lerp(h.y, ty, k) - Math.sin(k * Math.PI) * 120, () => { const cc = cook(Math.max(h.a, h.b), '#fbe6b4'); paint(blob(56, 55, 3, .02), cc, mix(cc, INK, .28), { lw: 6, d: 9 }); oval(-18, -22, 13, 8, '#fff', -.5); }, 0, lerp(1, .7, k)); } });
      if (pouring) { line([[px + 4, py - 90], [px, py]], 16, '#fdeec2'); at(px + 84, py - 116, () => { c.scale(.62, .62); kettle('#fdeec2', .8); }); }
    },
  };
};
function boat(x, y, k = 1) { at(x, y, () => { shadow(10, 26, 320, 104, .24); paint(svg('M-330 -78L-262 92Q-256 104 -238 104H238Q256 104 262 92L330 -78Q300 -96 268 -84H-268Q-300 -96 -330 -78Z'), '#f0cf96', '#cfa25c', { lw: 7 / k * .8, d: 12 }); fill(svg('M-262 -66H262L224 78H-224Z'), '#dcb475'); c.globalAlpha = .4; for (const s of [-1, 1]) line([[s * 296, -70], [s * 246, 84]], 5, '#a8783a'); c.globalAlpha = 1; }, 0, k); }

/* ---- なべに 入れるものを えらぶ ---- */
STEP.pickin = (cfg, d) => {
  const inn = []; let end = false, wave = 0; const must = cfg.must.map((k, i) => ({ k, x: -400, y: -120 + i * 130, must: 1 })), opt = cfg.choice.map((o, i) => ({ ...o, x: 400, y: -190 + i * 124 })); let done0 = false; const lp = A.loop('boil');
  const drop = o => { o.go = .001; SE.whoosh(1); };
  return {
    bg: 'stove', hint: () => { const m = must.find(m => !m.go) || opt.find(o => !o.go); return m && !end ? { type: 'tap', x: m.x, y: m.y } : null; },
    down(q) { const m = must.find(m => !m.go && dist(q.x, q.y, m.x, m.y) < 70); if (m) return drop(m); if (must.every(m => m.go) && !opt.some(o => o.go)) { const o = opt.find(o => dist(q.x, q.y, o.x, o.y) < 66); if (o) { drop(o); d.secret = o.k; o.tag && d.tags.add(o.tag); } } },
    update(dt, t) { lp.set(.3); wave *= 1 - dt * 3; if (Math.random() < dt * 6) steam(rnd(-120, 120), rnd(-120, 0)); for (const o of [...must, ...opt]) if (o.go && o.go < 1) { o.go = Math.min(1, o.go + dt * 2.6); if (o.go === 1) { SE.plop(); wave = 1; word('ぽちゃん!', rnd(-60, 60), -120, 46, '#c9701a'); burst(o.tx = rnd(-80, 80), o.ty = rnd(-60, 60), 9, cfg.col, { v: 300, dir: -Math.PI / 2 }); if (o.say) word(o.say, 0, -220, 50); } }
      if (!done0 && must.every(m => m.go >= 1)) { done0 = true; Cook.tell('かくしあじを ひとつ えらぶのだ!'); } if (!end && opt.some(o => o.go >= 1)) { end = true; Cook.done(1); } },
    draw(t) {
      burner(226, true, t); pot(198); fill(blob(193, 193, 1, .006), cfg.col); c.save(); c.clip(blob(193, 193, 1, .006)); ['ninjin', 'jaga', 'tama', 'niku', 'jaga', 'ninjin', 'tama', 'niku', 'ninjin', 'jaga'].forEach((k, i) => at(Math.cos(i * 2.4 + t * .15) * (40 + i * 14), Math.sin(i * 2.4 + t * .15) * (40 + i * 14), () => bit(k), i, .8)); if (wave > .05) { c.globalAlpha = wave; c.beginPath(); c.arc(0, 0, 180 * (1 - wave) + 20, 0, TAU); c.lineWidth = 12; c.strokeStyle = '#fff'; c.stroke(); c.globalAlpha = 1; } must.forEach(o => { if (o.go >= 1) at(o.tx, o.ty, () => { c.globalAlpha = .9; ITEM.roux(); c.globalAlpha = 1; }, .4, .9); }); c.restore();
      const card = (o, dim) => { const k = o.go ? clamp(o.go) : 0; if (k >= 1) return; if (!k) at(o.x, o.y, () => { c.globalAlpha = dim ? .35 : 1; paint(rr(-52, -52, 104, 104, 24), '#fffaf0', '#e0d2bd', { lw: 6 }); ITEM[o.k](); c.globalAlpha = 1; }, 0, dim ? .9 : 1 + Math.sin(t * 4 + o.y) * .025); else at(lerp(o.x, 0, easeOut(k)), lerp(o.y, 0, k) - Math.sin(k * Math.PI) * 170, () => ITEM[o.k](), k * 6, 1.3 - k * .3); }; must.forEach(o => card(o)); opt.forEach(o => card(o, !done0 || opt.some(z => z.go)));
    },
  };
};

/* ---- 盛りつけ・かざり: ソースは指でかく、ふりかけは こすって、具は のせる ---- */
const LAYER = 640;
function newLayer(d) { const k = 1.4, o = document.createElement('canvas'); o.width = o.height = LAYER * k; o.lw = o.lh = LAYER; o.k = k; d.layer = o; }
function onLayer(d, fn) { const keep = c, k = d.layer.k; c = d.layer.getContext('2d'); c.setTransform(k, 0, 0, k, LAYER * k / 2, LAYER * k / 2); try { fn(); } finally { c = keep; } }
function sauce(s) {
  const p = new Path2D(), P = s.pts; p.moveTo(P[0][0], P[0][1]); if (P.length < 3) p.lineTo(P[P.length - 1][0] + .1, P[P.length - 1][1]); else for (let i = 1; i < P.length - 1; i++) p.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
  curve(p, s.w + 5, mix(s.col, '#2a120a', .45)); curve(p, s.w, s.col); c.save(); c.translate(-s.w * .16, -s.w * .2); c.globalAlpha = .38; curve(p, s.w * .16, '#ffffff'); c.globalAlpha = 1; c.restore();
}
STEP.deco = (cfg, d) => {
  if (!d.layer) newLayer(d); const mine = SPECIAL.filter(s => save.items.includes(s.k)), tab = k => ({ t: 'tab', k }), pages = mine.length ? [[...cfg.tools, tab('tab')], [...mine, tab('tabback')]] : [cfg.tools], K = cfg.k || 1, CX = -70, CY = 8; let page = 0, tools = pages[0], gap = Math.min(112, 640 / tools.length); let sel = 0, on = false, st = null, drag = null, last = null, sz = 0, acc = 0, used = {}, end = false, wob = 0; const lp = A.loop('wet'), IN = cfg.r || 262;
  d.items = d.items || 0; d.ink = d.ink || 0; const TX = 408, TY = i => (i - (tools.length - 1) / 2) * gap; const lc = q => [(q.x - CX) / K, (q.y - CY) / K], inside = (x, y) => (x / (cfg.rx || IN)) ** 2 + (y / IN) ** 2 < 1;
  const put = (x, y) => { const T0 = tools[sel]; onLayer(d, () => at(x, y, () => ITEM[T0.k](), rnd(-.3, .3), T0.s || 1)); d.items++; if (T0.k === 'hanabi') { d.hanabi = 1; SE.flame(); burst(x * K + CX, y * K + CY - 40, 26, ['#ffcf2e', '#ff7a5c', '#ff8fb0', '#fff6c2'], { k: 'star', v: 460, g: 300, size: 13 }); } used[T0.k] = (used[T0.k] || 0) + 1; SE.pop(rnd(.9, 1.3)); wob = 1; burst(x * K + CX, y * K + CY, 4, '#fff6c2', { k: 'star', v: 140, size: 9 }); if (d.items === 14) { word('もりもり!', CX, -200, 60); SE.good(1); A.say('もりもりなのだ!'); } };
  const act = q => {
    const T0 = tools[sel], [x, y] = lc(q); if (T0.t === 'sauce') { if (!inside(x, y)) { flush(); return; } if (!st) st = { w: T0.w || 20, col: T0.col, pts: [[x, y]], bits: T0.bits }; const P = st.pts[st.pts.length - 1], m = dist(x, y, P[0], P[1]); if (m > 5) { st.pts.push([x, y]); d.ink += m * st.w / 20; sz += m; acc += m; used[T0.k] = (used[T0.k] || 0) + m; if (acc > 60) { acc = 0; SE.squeeze(); } if (st.pts.length > 160) { const e = st.pts.slice(-2); flush(); st = { w: T0.w || 20, col: T0.col, pts: e, bits: T0.bits }; } } }
    else if (T0.t === 'sprinkle' && inside(x, y)) { const P = last || q, m = dist(q.x, q.y, P.x, P.y); acc += m + 3; if (acc > 9) { const n = Math.min(4, acc / 9 | 0); acc = 0; onLayer(d, () => { for (let i = 0; i < n * (T0.n || 2); i++) { const a = rnd(TAU), r = Math.sqrt(rnd()) * (T0.spread || 44); at(x + Math.cos(a) * r, y + Math.sin(a) * r, () => flake(T0.k, T0.fs || 1), rnd(TAU)); } }); used[T0.k] = (used[T0.k] || 0) + n; SE.shaker(); puff('flake', q.x + rnd(-20, 20), q.y - 60, { vy: 160, life: .3, size: 5, col: T0.col }); } }
    last = q;
  };
  const flush = () => { if (!st) return; const s = st; st = null; onLayer(d, () => { sauce(s); if (s.bits) for (let i = 6; i < s.pts.length; i += 13) at(s.pts[i][0] + rnd(-18, 18), s.pts[i][1] + rnd(-18, 18), () => bit(pick(s.bits), .1, (d.burn || 0) > .95 ? 1.2 : 0), rnd(TAU), .8); }); };
  Cook.ok(() => { if (end) return; flush(); end = true; const n = Object.keys(used).length; if (d.items >= 14) d.tags.add('mori'); if (d.ink > (cfg.sea || 2600)) d.tags.add('sea'); if (cfg.main && (used[cfg.main] || 0) < 130) d.tags.add('nomain'); Cook.done(cfg.main && !used[cfg.main] ? .4 : n > 1 ? 1 : n ? .85 : .6); });
  return {
    bg: 'table', hint: () => Object.keys(used).length ? null : tools[0].t === 'item' ? { type: 'move', x0: TX, y0: TY(0), x: CX, y: CY } : { type: 'draw', x: CX, y: CY, r: 120 },
    down(q) { const i = tools.findIndex((_, i) => Math.abs(q.x - TX) < 74 && Math.abs(q.y - TY(i)) < gap / 2); on = true; last = null; acc = 0; if (i >= 0) { if (tools[i].t === 'tab') { flush(); page = 1 - page; tools = pages[page]; gap = Math.min(112, 640 / tools.length); sel = 0; on = false; SE.pop(1.3); sparkle(TX, 0, 8); return; } sel = i; SE.tap(); if (tools[i].t === 'item') drag = { x: q.x, y: q.y, tray: 1 }; return; } if (tools[sel].t === 'item') drag = { x: q.x, y: q.y }; else act(q); },
    move(q) { if (!on) return; if (drag) { drag.x = q.x; drag.y = q.y; return; } if (q.x < TX - 70) act(q); },
    up(q) { on = false; if (drag) { const [x, y] = lc(drag); if (inside(x, y)) put(x, y); drag = null; } flush(); last = null; },
    update(dt, t) { wob *= 1 - dt * 7; lp.set(clamp(sz / Math.max(dt, .001) / 900) * .5, 1); sz *= 1 - Math.min(1, dt * 14); if (cfg.steam && Math.random() < dt * 4) steam(CX + rnd(-150, 150), CY + rnd(-120, 40), 1.1); },
    draw(t) {
      at(CX, CY, () => { d.rec.draw(d); if (st) sauce(st); }, 0, K * (1 + wob * .012));
      paint(rr(TX - 72, -tools.length * gap / 2 - 14, 160, tools.length * gap + 28, 34), '#8a4d1f', '#63340f', { lw: 6 });
      tools.forEach((T0, i) => at(TX + (i === sel ? -16 : 6), TY(i), () => { const h = gap - 12; paint(rr(-56, -h / 2, 112, h, 22), i === sel ? '#ffd24a' : '#fffaf0', i === sel ? '#e8a01c' : '#e0d2bd', { lw: i === sel ? 6 : 5, d: 5 }); ITEM[T0.k] && at(0, 0, () => ITEM[T0.k](), 0, Math.min(1.02, h / 92) * ({ ebiten: .8, obi: .55, chashu: .85, pocky: .72 }[T0.k] || 1)); }));
      if (drag) at(drag.x, drag.y - 14, () => { c.save(); c.translate(8, 20); shadow(0, 14, 30, 16, .25); c.restore(); ITEM[tools[sel].k](); }, 0, 1.15);
      else if (on && last && tools[sel].t === 'sauce') at(last.x + 26, last.y - 52, () => ITEM[tools[sel].k](), .45 + Math.PI * 0, 1.5);
      else if (on && last) at(last.x + 20, last.y - 84, () => ITEM[tools[sel].k](), 2.7 + Math.sin(t * 30) * .12, 1.3);
    },
  };
};

/* ---- かまど: 回しながら まんべんなく焼く ---- */
STEP.oven = (cfg, d) => {
  const N = 12, v = new Float32Array(N), don = () => v.reduce((a, b) => a + b, 0) / N; let a = 0, w = 0, on = false, last = null, cue = false, end = false, out = 0, warn = 0; const fire = A.loop('fire'), sz = A.loop('sizzle'); SE.flame(); d.bake = v; d.bakeA = 0;
  Cook.ok(() => { if (end) return; if (don() < .4) { word('まだ なまだよ', 0, -140, 46, '#2a7f9c'); SE.nono(); A.say('まだ なまなのだ!'); return; } end = true; SE.whoosh(0); word('とりだした!', 0, -190, 60); const mx = Math.max(...v), mn = Math.min(...v), m = don(); if (m > 1.05) d.tags.add('burnt'); if (mx - mn > .55) d.tags.add('mura'); Cook.done(m > 1.05 ? .2 : (m > .5 && m < .92 ? 1 : .7) - clamp(mx - mn - .25) * .6); }, 'とりだす!');
  return {
    bg: 'oven', hint: () => ({ type: 'circle', x: 60, y: 30, r: 120 }),
    down(q) { on = true; last = q; }, up() { on = false; }, move(q) { if (!on || end) return; const da = wrap(Math.atan2(q.y - 30, q.x - 60) - Math.atan2(last.y - 30, last.x - 60)); last = q; w = clamp(w + da * 1.6, -9, 9); a += da; },
    update(dt, t) {
      if (!on) a += w * dt * .4; w *= 1 - dt * 2.4; d.bakeA = a; if (end) { out += dt; return; } for (let i = 0; i < N; i++) { const q = Math.cos((i + .5) / N * TAU + a - Math.PI); v[i] += dt * (.052 + Math.max(0, q) * .16); }
      const m = don(); fire.set(.5 + Math.sin(t * 5) * .08, 1); sz.set(clamp(m) * .3, .8); if (!cue && m > .56) { cue = true; SE.ready(); word('いまだ!', 60, -190, 60, '#ffcf2e'); A.say('いまなのだ!'); } if (m > 1 && t - warn > 1.8) { warn = t; word('こげちゃう!', 60, -200, 50); SE.nono(); A.say('こげちゃうのだ!'); } if (Math.random() < dt * 5) (m > .95 ? smoke : steam)(60 + rnd(-140, 140), rnd(-80, 60)); if (Math.random() < dt * 14) puff('dot', -330 + rnd(-40, 60), rnd(0, 120), { vy: -170, vx: rnd(20, 90), life: .8, size: 5, col: '#ffd24a' });
    },
    draw(t) {
      paint(svg('M-470 330V-20C-470 -330 470 -330 470 -20V330Z'), '#8a4327', '#6d3018', { lw: 9 }); const p = svg('M-430 330V0C-430 -280 430 -280 430 0V330Z'); fill(p, '#2b1712'); c.save(); c.clip(p); const g = c.createRadialGradient(-360, 90, 30, -300, 90, 760); g.addColorStop(0, '#ff9d2e'); g.addColorStop(.35, '#a8431b'); g.addColorStop(1, '#3a1a12'); c.fillStyle = g; c.fillRect(-500, -330, 1000, 700);
      for (const [y, r] of [[160, -.2], [186, .25]]) at(-346, y, () => { paint(rr(-86, -17, 172, 34, 15), '#8a4d1f', '#5a2f10', { lw: 6 }); }, r); for (let i = 0; i < 9; i++) { const h = 110 + 60 * Math.sin(t * 7 + i * 1.9) + hash(i) * 80; at(-420 + i * 22, 176, () => { fill(svg(`M-28 0Q-30 ${-h * .5} ${Math.sin(t * 6 + i) * 12} ${-h}Q30 ${-h * .5} 28 0Z`), i % 2 ? '#ff7a1a' : '#ff9d2e'); fill(svg(`M-15 0Q-16 ${-h * .3} 0 ${-h * .58}Q16 ${-h * .3} 15 0Z`), '#ffe04a'); }); } c.restore();
      at(60 + easeOut(clamp(out * 1.6)) * 60, 30 + easeOut(clamp(out * 1.6)) * 420, () => { line([[0, 60], [30, 520]], 60, INK); line([[0, 60], [30, 520]], 46, '#c98a4a'); paint(blob(246, 246, 2, .01), '#e2b06a', '#b9813c', { lw: 7 }); at(0, 0, () => d.rec.draw(d, { inOven: 1 }), a, .98); });
      doneMeter(410, 20, don());
    },
  };
};

/* ---- ピザを切る: シャッ と 3回 ---- */
STEP.slice = (cfg, d) => {
  let st = null, cur = null, n = 0, end = false; d.cuts = []; const N = 3;
  return {
    bg: 'table', hint: () => ({ type: 'draw', x: 0, y: 0, r: 210 }),
    down(q) { st = q; cur = q; }, move(q) { if (!st || end) return; cur = q; if (dist(q.x, q.y, st.x, st.y) > 330) this.cut(); }, up() { if (st && cur && dist(cur.x, cur.y, st.x, st.y) > 200) this.cut(); st = null; },
    cut() { if (!st || end) return; const a = Math.atan2(cur.y - st.y, cur.x - st.x), nx = -Math.sin(a), ny = Math.cos(a), o = clamp((st.x * nx + st.y * ny), -120, 120); d.cuts.push([a, Math.abs(o) < 55 ? 0 : o]); st = null; n++; SE.slice(); word('ザクッ!', rnd(-80, 80), -190, 62); burst(0, 0, 12, ['#ffe58a', '#e8b06a'], { v: 360, size: 7 }); if (n >= N) { end = true; sparkle(0, 0, 18); Cook.done(1); } },
    update() { }, draw() { at(0, 10, () => d.rec.draw(d)); if (st && cur) { c.globalAlpha = .7; line([[st.x, st.y], [cur.x, cur.y]], 12, '#fff'); c.globalAlpha = 1; at(cur.x, cur.y, () => { line([[0, 0], [60, -120]], 30, INK); line([[0, 0], [60, -120]], 18, '#8a4d1f'); paint(blob(46, 46, 1, .004), '#e9f0f3', '#a9b7bd', { lw: 6 }); dot(0, 0, 9, INK); }); } for (let i = 0; i < N; i++) dot((i - 1) * 46, -290, 15, INK), dot((i - 1) * 46, -290, 10, i < n ? '#ffcf2e' : '#fffaf0'); },
  };
};

/* ---- オムライスを ひらく: ふわっと のせて、シャッと なぞると トロ〜リ ---- */
STEP.open = (cfg, d) => {
  let z = 520, vz = 0, st = null, cur = null, op = 0, go = false, end = false, wob = 0; d.open = 0;
  return {
    bg: 'table', busy: () => z > 0, hint: () => ({ type: 'draw', x: 0, y: 0, r: 190 }),
    down(q) { if (z <= 0 && !go) { st = q; cur = q; } }, up() { st = null; },
    move(q) { if (!st || go) return; cur = q; if (dist(q.x, q.y, st.x, st.y) > 250) { go = true; st = null; SE.slice(); A.hiss({ f: 500, to: 1300, q: 2, d: .7, g: .5, a: .2 }); word('トロ〜〜ッ!', 0, -200, 76, '#e8892a'); A.say('トロ〜リなのだ!'); } },
    update(dt) { wob *= 1 - dt * 5; if (z > 0) { vz += 2600 * dt; z -= vz * dt; if (z <= 0) { z = 0; wob = 1; SE.squish(.7); SE.slap(); word('ふわっ', 0, -190, 60); for (let i = 0; i < 8; i++) steam(rnd(-150, 150), rnd(-40, 40), 1.3); } } if (go) { op = Math.min(1, op + dt * 1.5); d.open = easeOut(op); if (Math.random() < dt * 26) steam(rnd(-170, 170), rnd(-60, 60), 1.5); if (op >= 1 && !end) { end = true; d.open = 1; sparkle(0, 0, 24); Cook.done(1); } } },
    draw(t) { at(0, 10, () => { const egg = d.egg; if (z > 0) { d.egg = 0; d.rec.draw(d); d.egg = egg; at(0, -z, () => { const e = eggCol(d.don ? d.don[1] : .6); paint(blob(172, 88, 5, .02), e, mix(e, '#8a4d1f', .4), { lw: 6, d: 16 }); }); } else at(0, 0, () => d.rec.draw(d), 0, 1 + wob * Math.sin(t * 30) * .03, 1 - wob * Math.sin(t * 30) * .04); }); if (st && cur) { c.globalAlpha = .8; line([[st.x, st.y], [cur.x, cur.y]], 12, '#fff'); c.globalAlpha = 1; at(cur.x, cur.y, () => { c.scale(.6, .6); knife(0); }, .5); } },
  };
};
