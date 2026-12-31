/* ===== 06 場面: タイトル → お店 → 料理 → 食べてもらう → 図鑑 ===== */
const KEY = 'kenchan-shokudo-v1';
const save = { served: 0, zukan: {}, coins: 0, items: [], vol: { bgm: .7, se: .9, voice: 1 }, guests: [{ id: 'usagi', dish: 'hotcake' }, { id: 'neko', dish: 'curry' }, { id: 'pen', dish: 'tako' }] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
save.guests = save.guests.filter(g => GUEST[g.id] && REC[g.dish]); while (save.guests.length < 3) save.guests.push(newGuest());
Object.assign(A.vol, save.vol);
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
function newGuest() {
  const used = (save.guests || []).map(g => g.id), id = pick(Object.keys(GUEST).filter(k => !used.includes(k))), G = GUEST[id]; let ds = RECIPES.map(r => r.id).filter(k => !(save.guests || []).some(g => g.dish === k));
  if (G.wish) ds = ds.filter(k => REC[k].variants.some(v => v.tag === G.wish)); const fresh = ds.filter(k => !save.zukan[k]); return { id, dish: pick(fresh.length && Math.random() < .6 ? fresh : ds.length ? ds : ['curry']) };
}
/* お店にふえていく かざり */
const DECOR = [
  { n: 2, name: 'ちょうちん', draw(t) { for (const x of [-440, 440]) at(x, T + 100, () => { line([[0, -40], [0, 0]], 5, INK); paint(blob(38, 46, 1, .01), '#e8452c', '#b52e1b', { lw: 6 }); [-20, 0, 20].forEach(y => curve(`M-36 ${y}Q0 ${y + 8} 36 ${y}`, 3, '#b52e1b')); paint(rr(-20, -52, 40, 12, 4), INK, 0, { lw: 0 }); paint(rr(-20, 40, 40, 12, 4), INK, 0, { lw: 0 }); txt('食', 0, 0, 34, '#fff7e6'); }, Math.sin(t * 1.4 + x) * .05); } },
  { n: 4, name: 'まねきねこ', draw(t) { at(-448, 84, () => { paint(svg('M-34 40C-44 0 -30 -20 0 -20C30 -20 44 0 34 40Z'), '#fffaf0', '#dccfc0', { lw: 5 }); paint(svg('M-34 -56L-28 -82L-10 -70H10L28 -82L34 -56C40 -20 -40 -20 -34 -56Z'), '#fffaf0', '#dccfc0', { lw: 5 }); at(-32, -10, () => { line([[0, 0], [-4, -40]], 22, INK); line([[0, 0], [-4, -40]], 13, '#fffaf0'); }, Math.sin(t * 3) * .3); curve('M-16 -46Q-10 -54 -4 -46M6 -46Q12 -54 18 -46M-5 -36Q1 -30 7 -36', 4, INK); line([[-24, -20], [24, -20]], 9, '#e8452c'); paint(blob(15, 19, 1), '#ffd24a', '#e8a01c', { lw: 4 }); }); } },
  { n: 7, name: 'きんぎょばち', draw(t) { at(450, 78, () => { paint(blob(46, 40, 1, .01), '#c5edf5', '#93d1e0', { lw: 5 }); at(Math.sin(t * .9) * 18, 4 + Math.sin(t * 2) * 5, () => { paint(svg('M-14 0Q0 -12 14 0Q0 12 -14 0L-26 -9V9Z'), '#ff5a36', 0, { lw: 3 }); dot(7, -2, 2, INK); }, 0, Math.cos(t * .9) > 0 ? 1 : -1, 1); curve('M-40 -20Q0 -10 40 -20', 4, '#fff'); }); } },
  { n: 11, name: 'たいりょうばた', draw(t) { at(-300, T + 176, () => { paint(svg('M-100 -52Q-40 -64 0 -52T100 -52V46Q40 34 0 46T-100 46Z'), '#3d6fb4', '#28508a', { lw: 6 }); fill(svg('M-98 14Q-40 -4 0 14T98 14V44Q40 32 0 44T-98 44Z'), '#fff'); dot(-58, -20, 17, '#e8452c'); txt('大りょう', 22, -8, 32, '#ffe04a', { edge: INK, ew: 7 }); }, Math.sin(t) * .015); } },
  { n: 16, name: 'まほうの とけい', draw(t) { at(300, T + 172, () => { paint(blob(58, 58, 1, .004), '#ffd24a', '#e8a01c', { lw: 6 }); dot(0, 0, 44, '#fffaf0'); for (let i = 0; i < 12; i++) dot(Math.cos(i / 12 * TAU) * 35, Math.sin(i / 12 * TAU) * 35, 3, INK); const n = new Date(), m = n.getMinutes() / 60, h = (n.getHours() % 12 + m) / 12; line([[0, 0], [Math.sin(h * TAU) * 20, -Math.cos(h * TAU) * 20]], 7, INK); line([[0, 0], [Math.sin(m * TAU) * 31, -Math.cos(m * TAU) * 31]], 5, '#e8452c'); }); } },
  { n: 22, name: 'ミラーボール', draw(t) { at(0, T + 62, () => { line([[0, -60], [0, 0]], 5, INK); paint(blob(40, 40, 1, .004), '#dfe7ea', '#93a8b2', { lw: 5 }); for (let i = 0; i < 18; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + 3)) * 33; c.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 3 + i)); fill(rr(Math.cos(a) * r - 5, Math.sin(a) * r - 5, 10, 10, 2), ['#ff7a5c', '#ffd24a', '#7dd3e0', '#fff'][i % 4]); c.globalAlpha = 1; } }); for (let i = 0; i < 14; i++) { const a = t * .35 + i * 1.3; c.globalAlpha = .22; dot(Math.cos(a) * (120 + i * 34), T + 180 + Math.sin(a * 1.4) * 130, 15, ['#ff7a5c', '#ffe04a', '#a9f0ff'][i % 3]); c.globalAlpha = 1; } } },
];

let scene = null, now = 0, clockT = 0;
const Scene = {};
function goto(name, arg) { A.hush(); fx.length = 0; scene = Scene[name]; clockT = 0; document.body.dataset.scene = name; $('ok').hidden = true; $('panel').hidden = true; scene.enter && scene.enter(arg); }

/* --- タイトル --- */
Scene.title = {
  enter() { }, update() { },
  draw(t) {
    c.fillStyle = '#7fd0e3'; c.fillRect(L, T, R - L, B - T); for (let i = 0; i < 5; i++) { const x = L + ((hash(i) * (R - L) + t * 9) % (R - L + 300)) - 100; for (const [dx, dy, r] of [[-44, 8, 30], [0, 0, 44], [46, 9, 32]]) dot(x + dx, T + 60 + hash(i + 4) * 150 + dy, r, '#ffffff'); }
    for (let i = 0; i < 7; i++) oval(L + i * (R - L) / 6, 240, 190, 130 + hash(i) * 70, i % 2 ? '#5fb36a' : '#74c278'); c.fillStyle = '#d9b27a'; c.fillRect(L, 236, R - L, B - 236); c.fillStyle = '#c79a5c'; c.fillRect(L, 236, R - L, 10);
    /* 店がまえ */
    shadow(0, 262, 440, 26, .22); paint(rr(-390, -150, 780, 410, 10), '#e6ad63', '#c98a43', { lw: 8, d: 10 }); for (let i = 1; i < 6; i++) { c.globalAlpha = .3; line([[-386, -150 + i * 68], [386, -150 + i * 68]], 4, '#8a4d1f'); c.globalAlpha = 1; }
    paint(svg('M-450 -146L-392 -236H392L450 -146Q0 -122 -450 -146Z'), '#3f5f78', '#2a4459', { lw: 8, d: 10 }); for (let i = -9; i <= 9; i++) line([[i * 42, -230], [i * 47, -146]], 4, '#2a4459');
    paint(rr(-190, -80, 380, 340, 8), '#7a3f1c', '#5a2c10', { lw: 8 }); fill(rr(-176, -66, 352, 326, 4), '#ffdf8f'); at(0, 168, () => tencho(t, Math.sin(t * .8) > .3), 0, .94);
    for (const s of [-1, 1]) { paint(rr(s * 290 - 74, -60, 148, 130, 10), '#ffe9a8', '#ffcf66', { lw: 8 }); line([[s * 290, -60], [s * 290, 70]], 7, INK); line([[s * 290 - 74, 4], [s * 290 + 74, 4]], 7, INK); }
    for (let i = 0; i < 4; i++) { const x = -196 + i * 98, w = Math.sin(t * 1.8 + i) * 6; paint(svg(`M${x} -94H${x + 96}L${x + 97 + w} 4Q${x + 48 + w} 14 ${x + w} 4Z`), '#e8452c', '#bf3220', { lw: 6 }); txt('おいしい'[i], x + 48 + w * .6, -42, 46, '#fff7e6'); }
    at(-300, 200, () => guest('kuma', 'happy', t * .6), 0, .62); at(-408, 214, () => guest('usagi', 'normal', t, { seed: 2 }), 0, .5); at(300, 204, () => guest('neko', 'normal', t + 1), 0, .58); at(414, 210, () => guest('obake', 'happy', t * .5), 0, .54);
    /* かんばん */
    at(0, -238, () => { paint(rr(-372, -72, 744, 132, 26), '#fff3d2', '#e8cd97', { lw: 9, d: 8 }); txt('けんちゃんの しょくどう', 0, -4, 56, '#e8452c'); }, Math.sin(t * 1.2) * .006);
  },
};

/* --- お店(注文をえらぶ) --- */
const SEAT = [-315, 0, 315];
Scene.shop = {
  enter(o = {}) { A.play('shop', 5); this.newSeat = o.seat; if (o.decor) { setTimeout(() => { if (scene !== this) return; SE.fanfare(); word(o.decor + 'が ふえた!', 0, -60, 54); sparkle(0, -120, 26); A.say(o.decor + 'が ふえたのだ!'); }, 700); } else A.say(o.first ? 'けんちゃんの しょくどう、かいてんなのだ!' : 'つぎは だれの ちゅうもんを つくるのだ?'); this.going = null; A.ready('guide', ...save.guests.map(g => g.id + '-' + g.dish)); coinHud(); },
  update(dt) { const o = this.going; if (o && (o.t -= dt) <= 0) { this.going = null; startCook(o.g, o.i); } },
  draw(t) {
    bg('shop'); DECOR.forEach(d => { if (save.served >= d.n) d.draw(t); });
    save.guests.forEach((g, i) => { const inn = this.newSeat === i ? easeOut(clamp(t * .9)) : 1; at(SEAT[i] + (1 - inn) * (i < 1 ? -500 : 500), 40, () => guest(g.id, this.hot === i || (this.going && this.going.i === i) ? 'happy' : 'normal', t + i, { seed: i }), 0, .86); });
    bg('counter');
    save.guests.forEach((g, i) => { if (this.newSeat === i && t < 1) return; const G = GUEST[g.id], b = Math.sin(t * 2.6 + i * 1.4) * 5; at(SEAT[i], 206 + b, () => { const p = svg('M-118 -88H118Q142 -88 142 -64V74Q142 98 118 98H-118Q-142 98 -142 74V-64Q-142 -88 -118 -88H-18L0 -118L18 -88Z'); c.save(); c.translate(8, 12); fill(p, '#3a1c10', .2); c.restore(); paint(p, '#fffaf0', '#f0dfc2', { lw: 6, d: 6 }); stamp(sample(g.dish), 0, -18, .235); txt(REC[g.dish].name, 0, 68, 23); if (G.wish) at(0, 110, () => { paint(rr(-140, -20, 280, 42, 21), G.wish === 'burnt' ? '#5b4b8a' : G.wish === 'spicy' ? '#e8452c' : '#c9701a', 0, { lw: 5 }); txt(G.ask, 0, 1, 19, '#fff'); }); }, 0, easeBack(clamp((t - (this.newSeat === i ? 1 : i * .12)) * 3)) * (this.hot === i ? 1.06 : 1)); });
  },
  down(q) { if (this.going) { this.going.t = 0; return; } const i = SEAT.findIndex(x => Math.abs(q.x - x) < 152 && q.y > -240); if (i >= 0) { this.hot = i; SE.tap(); } },
  up() { const i = this.hot; this.hot = undefined; if (i === undefined || clockT < .4) return; const g = save.guests[i]; const n = orderVoice(g); if (!n) SE.voice(GUEST[g.id].vk); sparkle(SEAT[i], -60, 8); A.ready('guide-' + g.dish); this.going = { g, i, t: n ? Math.min(n + .15, 3.2) : .5 }; },
};

/* --- 料理 --- */
const Cook = {
  i: 0, st: 0, step: null, d: null, wait: 0, idle: 0, touched: false, pressed: false, okFn: null,
  tell(s) { $('say').textContent = s; const b = $('bubble'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); this.text = s; this.vd = A.say(s); },
  ok(fn, label) { this.okFn = fn; const b = $('ok'); b.textContent = label || 'できた!'; b.hidden = false; },
  load(i) {
    A.hush(); this.i = i; this.st = 0; this.wait = 0; this.idle = 0; this.touched = this.pressed = false; $('ok').hidden = true; this.okFn = null; const s = this.d.rec.steps[i], n = this.d.rec.steps.length;
    this.d.rec.prep && this.d.rec.prep(this.d, s); A.play(this.d.rec.song, 1 + Math.round(i / Math.max(1, n - 1) * 4)); this.step = STEP[s.t](s, this.d); this.tell(s.say);
    $('stepn').textContent = s.n ? `${i + 1} ${s.n}` : ''; $('dots').innerHTML = this.d.rec.steps.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('');
  },
  done(score) { score = clamp(score); if (this.wait) return; this.d.scores.push(score); this.wait = .001; $('ok').hidden = true; const g = score >= .84 ? 2 : score >= .55 ? 1 : 0; setTimeout(() => { if (scene !== Scene.cook) return; g ? SE.good(g) : SE.oops(); word(['おっとっと!', 'いいかんじ!', 'ぴったり!'][g], 0, 10, 84, ['#5d8fc4', '#1b8388', '#e8452c'][g], { life: 1.05 }); if (g === 2) sparkle(0, 0, 22); A.say(pick([['おっとっとなのだ!', 'それも おもしろいのだ!'], ['いいかんじなのだ!', 'そのちょうしなのだ!'], ['ぴったりなのだ!', 'ぴったりなのだ!', 'さすが てんちょうなのだ!', 'てんさいなのだ!', 'かんぺきなのだ!']][g])); }, 240); },
};
function startCook(g, seat) { Scene.cook.guest = g; Scene.cook.seat = seat; goto('cook'); }
Scene.cook = {
  enter() { const g = this.guest, G = GUEST[g.id]; Cook.d = newDish(g.dish); A.ready('guide-' + g.dish, g.id + '-' + g.dish); $('who').hidden = !G.wish; if (G.wish) $('who').textContent = `${G.name}「${G.ask}」`; Cook.load(0); },
  update(dt, t) {
    Cook.st += dt; if (!Cook.pressed) Cook.idle += dt; Cook.step.update && Cook.step.update(dt, t);
    if (Cook.wait) { Cook.wait += dt; if (Cook.wait > 1.75) { if (Cook.i + 1 < Cook.d.rec.steps.length) { SE.whoosh(0); Cook.load(Cook.i + 1); } else goto('serve'); } }
  },
  draw(t) {
    const s = Cook.step; bg(s.bg); const o = Cook.wait > 1.5 ? (((Cook.wait - 1.5) / .25) ** 2) * -1200 : Cook.i && Cook.st < .4 ? (1 - easeOut(Cook.st / .4)) * 1100 : 0; c.save(); c.translate(o, 0); s.draw(t); c.restore();
    if (!Cook.wait && !Cook.pressed && Cook.st > .9 && s.hint && !(s.busy && s.busy()) && (!Cook.touched || Cook.idle > 2.4)) { const h = s.hint(); if (h) gesture(h, t); }
  },
  down(q) { Cook.pressed = Cook.touched = true; Cook.idle = 0; if (!Cook.wait && Cook.st > .25) Cook.step.down && Cook.step.down(q); },
  move(q) { if (Cook.pressed && !Cook.wait) { Cook.idle = 0; Cook.step.move && Cook.step.move(q); } },
  up(q) { Cook.pressed = false; Cook.idle = 0; if (!Cook.wait) Cook.step.up && Cook.step.up(q); },
};

/* --- 食べてもらう --- */
Scene.serve = {
  enter() {
    const d = Cook.d, g = Scene.cook.guest, G = GUEST[g.id], avg = d.scores.reduce((a, b) => a + b, 0) / d.scores.length; A.play(d.rec.song, 5); this.g = g; this.wish = G.wish && d.tags.has(G.wish);
    const V = d.rec.variants, v = (this.wish && V.find(v => v.tag === G.wish)) || V.find(v => d.tags.has(v.tag) || (v.tag === 'perfect' && avg >= .86) || v.tag === 'normal'); this.v = v; this.avg = avg;
    this.miss = G.wish && !this.wish; this.stars = this.wish ? 3 : avg >= .8 ? (this.miss ? 2 : 3) : avg >= .52 ? 2 : 1; this.mood = v.mood || (v.tag === 'burnt' ? (this.wish ? 'love' : 'black') : v.tag === 'perfect' ? 'love' : this.stars < 2 ? 'wow' : 'happy'); if (this.wish && G.wish === 'spicy') this.mood = 'fire';
    this.full = sheet(620, 620, 1.3, () => d.rec.draw(d)); this.bare = sheet(620, 620, 1.3, () => d.rec.draw(d, { empty: 1 })); this.bites = 0; this.ph = 0; this.photo = null;
    try { this.photo = sheet(600, 600, .4, () => { c.fillStyle = '#f7d9a4'; c.fillRect(-300, -300, 600, 600); d.rec.draw(d); }).toDataURL('image/jpeg', .72); } catch (e) { }
    const Z = save.zukan[d.id] = save.zukan[d.id] || {}, old = Z[v.tag]; this.isNew = !old; Z[v.tag] = { n: (old ? old.n : 0) + 1, p: this.photo || (old && old.p) }; save.served++; this.coins = this.stars * 10 + (this.isNew ? 20 : 0) + (this.wish ? 20 : 0); save.coins += this.coins; this.decor = DECOR.find(x => x.n === save.served); save.guests[Scene.cook.seat] = null; save.guests = save.guests.map(x => x || {}); save.guests[Scene.cook.seat] = newGuest(); store();
    A.say(`おまたせなのだ! ${d.rec.name}なのだ!`); SE.ding(); this.line = (this.wish ? WISH_OK[0] : CAST[g.id].sig[0]) + ' ' + v.line; this.end = 99;
  },
  bite() { const o = this.full, x = o.getContext('2d'), k = 1.3; x.setTransform(k, 0, 0, k, o.width / 2, o.height / 2); x.globalCompositeOperation = 'destination-out'; const P = [[150, -60], [-150, 60], [0, 0], [120, 130], [-120, -140]], q = P[this.bites % 5]; const m = this.bites >= 3 ? 420 : 128; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; x.beginPath(); x.arc(q[0] + Math.cos(a) * m * .55, q[1] + Math.sin(a) * m * .55, m * .55, 0, TAU); x.fill(); } x.beginPath(); x.arc(q[0], q[1], m * .8, 0, TAU); x.fill(); this.bites++; SE[Cook.d.rec.eat](); burst(0, 40, 8, ['#ffe08a', '#c98a4a'], { v: 240, size: 7 }); word(Cook.d.rec.eat === 'slurp' ? 'ズズズッ' : pick(['もぐ', 'ぱくっ', 'もぐもぐ']), rnd(120, 200) * (this.bites % 2 ? 1 : -1), -70, 44); },
  update(dt, t) {
    const eats = [1.7, 2.5, 3.3, 4.1]; if (this.bites < 4 && t > eats[this.bites]) this.bite(); if (t < 1.6 && !Cook.d.rec.cold && Math.random() < dt * 9) steam(rnd(-90, 90), 170);
    if (this.ph === 0 && t > 5) { this.ph = 1; const G = GUEST[this.g.id]; if (this.mood === 'fire') { SE.flame(); word('ボオオオッ!!', 180, -190, 72); } else if (this.mood === 'black') { SE.poof(); for (let i = 0; i < 22; i++) smoke(rnd(-110, 110), rnd(-190, 30), 1.6); word('ボフンッ!', 160, -200, 66, '#4a403d'); } else if (this.mood === 'love') { SE.good(2); sparkle(0, -120, 34); } else SE.voice(G.vk, this.mood === 'wow' ? -.4 : 1); }
    if (this.ph === 1 && t > 5.5) { this.ph = 2; this.end = 5.5 + Math.max(1.9, A.say(this.line, this.g.id) + .35); }
    if (d_hanabi(t) && Math.random() < dt * 9) { const x = rnd(-380, 380), y = rnd(-300, -120); burst(x, y, 24, [['#ff7a5c', '#ffcf2e'], ['#7dd3e0', '#fff'], ['#ff8fb0', '#fff6c2']][Math.random() * 3 | 0], { k: 'star', v: 400, g: 260, size: 12 }); A.hiss({ f: 500, to: 150, q: .7, d: .35, g: .3 }); }
    if (this.mood === 'fire' && t > 5 && t < 8.5 && Math.random() < dt * 60) puff('dot', 0, -50, { vx: rnd(-160, 160), vy: rnd(60, 320), life: .7, size: rnd(14, 34), col: pick(['#ff7a1a', '#ffe04a', '#ff4a1a']) });
    if (this.ph === 2 && t > this.end) { this.ph = 3; result(this); }
  },
  draw(t) {
    bg('shop'); DECOR.forEach(d => { if (save.served > d.n) d.draw(t); }); at(-372, 70, () => tencho(t, t > 5), 0, .84); const m = t < 1.6 ? 'normal' : t < 5 ? 'eat' : this.mood; const fl = this.mood === 'love' && t > 5 ? Math.min(1, (t - 5) * .8) * (54 + Math.sin(t * 3) * 12) : 0; at(0, 48 - fl, () => guest(this.g.id, m, t), 0, 1.08); bg('counter');
    const x = (1 - easeOut(clamp(t * 1.5))) * -900; const sd = Cook.d.rec.side; at(x, sd ? 150 : 214, () => { stamp(this.bare, 0, 0, 1); stamp(this.full, 0, 0, 1); }, 0, .62, sd ? .62 : .42);
    if (this.ph >= 1 && t > 5.4) at(300, -178, () => { const L2 = wrapJa(this.line, 12), h = 34 * L2.length + 40; const p = svg(`M-150 ${-h / 2}H150Q176 ${-h / 2} 176 ${-h / 2 + 26}V${h / 2 - 26}Q176 ${h / 2} 150 ${h / 2}H-70L-160 ${h / 2 + 40}L-126 ${h / 2}H-150Q-176 ${h / 2} -176 ${h / 2 - 26}V${-h / 2 + 26}Q-176 ${-h / 2} -150 ${-h / 2}Z`); paint(p, '#fffaf0', '#f0dfc2', { lw: 6, d: 5 }); L2.forEach((q, i) => txt(q, 0, (i - (L2.length - 1) / 2) * 34, 25)); }, 0, easeBack(clamp((t - 5.4) * 4)));
  },
  down(q) { if (clockT > 5.9 && this.ph === 2) this.end = 0; },
};
function wrapJa(s, n) { const out = []; let l = ''; for (const w of s.split(' ')) { if ((l + w).length > n && l) { out.push(l); l = ''; } l += (l ? ' ' : '') + w; } if (l) out.push(l); return out; }

const d_hanabi = t => Cook.d.hanabi && t > 5 && t < 8.5;
const orderVoice = g => A.say(fillD(CAST[g.id].order[0], REC[g.dish].name), g.id);
function coinHud() { $('coins').textContent = save.coins; }
/* --- 結果の札 --- */
function result(s) {
  const d = Cook.d, p = $('panel'); p.className = 'result'; p.hidden = false;
  p.innerHTML = `<div class="card"><div class="stars">${[0, 1, 2].map(i => `<svg viewBox="-50 -50 100 100" class="${i < s.stars ? 'on' : ''}" style="--i:${i}"><path d="M0-44 12-14 44-13 19 7 28 38 0 20-28 38-19 7-44-13-12-14Z"/></svg>`).join('')}</div><h2></h2><p class="tags"><span class="coin">${COIN}+${s.coins}</span>${s.isNew ? '<span class="new">ずかんに のったのだ!</span>' : `<span>これで ${save.zukan[d.id][s.v.tag].n}かいめ</span>`}${s.wish ? '<span class="new">ちゅうもん ぴったり!</span>' : ''}</p>${s.miss ? `<p>${GUEST[s.g.id].name}「${CAST[s.g.id].miss[0]}」</p>` : ''}<p class="tip"><b>コツ</b>${d.rec.tip || ''}</p><div class="row"><button id="again" class="b2">もういちど つくる</button><button id="next">つぎの おきゃくさん</button></div></div>`;
  p.querySelector('h2').textContent = s.v.name; for (let i = 0; i < s.stars; i++) setTimeout(() => SE.star(i), 200 + i * 260); setTimeout(() => SE.coin(), 1000); const say = () => { if (scene === Scene.serve && !p.hidden) A.say(s.miss ? CAST[s.g.id].miss[0] : s.isNew && Math.random() < .5 ? 'あたらしい りょうりが ずかんに のったのだ!' : d.rec.tip, s.miss ? s.g.id : 'guide'); }; if (s.isNew) setTimeout(() => SE.fanfare(), 1100); setTimeout(say, s.isNew ? 2300 : 1400);
  $('next').onclick = () => { SE.tap(); goto('shop', { seat: Scene.cook.seat, decor: s.decor && s.decor.name }); }; $('again').onclick = () => { SE.tap(); startCook(s.g, Scene.cook.seat); };
}

/* --- メニュー・図鑑・設定 --- */
function openMenu() {
  SE.tap(); const p = $('panel'); p.className = 'sheet'; p.hidden = false; p.innerHTML = `<div class="card"><header><h2>メニュー</h2><button class="x" aria-label="とじる">×</button></header><div class="menu">${RECIPES.map(r => `<button data-id="${r.id}"><span class="pic"></span><b>${r.name}</b><small>やく${r.min}</small>${save.zukan[r.id] ? '' : '<i class="nw">あたらしい</i>'}</button>`).join('')}</div></div>`;
  p.querySelectorAll('[data-id]').forEach(b => { const im = sample(b.dataset.id), k = document.createElement('canvas'); k.width = k.height = 300; k.getContext('2d').drawImage(im, 0, 0, 300, 300); b.querySelector('.pic').append(k); b.onclick = () => { const seat = Math.random() * 3 | 0, others = Object.keys(GUEST).filter(x => !GUEST[x].wish); SE.pop(); startCook({ id: pick(others), dish: b.dataset.id }, seat); }; }); p.querySelector('.x').onclick = close_;
}
function openZukan() {
  SE.tap(); const all = RECIPES.reduce((n, r) => n + r.variants.length, 0), got = RECIPES.reduce((n, r) => n + r.variants.filter(v => (save.zukan[r.id] || {})[v.tag]).length, 0), p = $('panel'); p.className = 'sheet'; p.hidden = false;
  p.innerHTML = `<div class="card"><header><h2>りょうり ずかん</h2><span class="cnt">${got} / ${all}</span><button class="x" aria-label="とじる">×</button></header><div class="zk">${RECIPES.map(r => `<section><h3>${r.name}</h3><div>${[...r.variants].reverse().map(v => { const z = (save.zukan[r.id] || {})[v.tag]; return z ? `<figure>${z.p && /^data:image\/jpeg;base64,[\w+/=]+$/.test(z.p) ? `<img alt="" src="${z.p}">` : '<span class="q">◯</span>'}<figcaption>${v.name}</figcaption></figure>` : `<figure class="no"><span class="q">?</span><figcaption>${v.hint}</figcaption></figure>`; }).join('')}</div></section>`).join('')}</div></div>`; p.querySelector('.x').onclick = close_;
}
const COIN = '<svg class="ci" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13"/><path d="M16 9l2.1 4.6 5 .6-3.7 3.4 1 5L16 20.2l-4.4 2.4 1-5L8.9 14.2l5-.6z"/></svg>';
function openGift() {
  const p = $('panel'); p.className = 'sheet'; p.hidden = false;
  p.innerHTML = `<div class="card"><header><h2>ごほうび</h2><span class="cnt coin">${COIN}${save.coins}</span><button class="x" aria-label="とじる">×</button></header><p class="lead">コインで とくべつな トッピングを もらおう。もりつけの ときに、ほしの ボタンで つかえるよ。</p><div class="menu gift">${SPECIAL.map(s => { const own = save.items.includes(s.k); return `<button data-k="${s.k}" class="${own ? 'own' : save.coins < s.price ? 'poor' : ''}"><span class="pic"></span><b>${s.name}</b><small>${own ? 'もってる' : COIN + s.price}</small></button>`; }).join('')}</div></div>`;
  p.querySelectorAll('[data-k]').forEach(b => { const s = SPECIAL.find(x => x.k === b.dataset.k); b.querySelector('.pic').append(sheet(110, 100, 2, () => ITEM[s.k]())); b.onclick = () => { if (save.items.includes(s.k)) { SE.pop(1.2); return; } if (save.coins < s.price) { SE.nono(); A.say('コインが たりないのだ'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; } save.coins -= s.price; save.items.push(s.k); store(); coinHud(); openGift(); SE.fanfare(); A.say('ごほうびを ゲットなのだ!'); }; }); p.querySelector('.x').onclick = close_;
}
function close_() { SE.tap(); $('panel').hidden = true; }


/* ===== うごかす ===== */
let pid = null;
cv.addEventListener('pointerdown', e => { e.preventDefault(); A.boot(); pid = e.pointerId; scene && scene.down && scene.down(toStage(e)); });
addEventListener('pointermove', e => { if (e.pointerId !== pid || !scene || !scene.move) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (evs.length ? evs : [e]).forEach(v => scene.move(toStage(v))); });
const lift_ = e => { if (e.pointerId !== pid) return; pid = null; A.ac && A.boot(); scene && scene.up && scene.up(toStage(e)); };
addEventListener('pointerup', lift_); addEventListener('pointercancel', lift_);
for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick', 'contextmenu']) cv.addEventListener(n, e => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('resize', fit); fit();
document.addEventListener('visibilitychange', () => { if (!A.ac) return; if (document.hidden) { A.ac.suspend(); 'speechSynthesis' in window && speechSynthesis.cancel(); } else A.ac.resume(); });

$('start').onclick = () => { A.boot(); A.ready('guide'); SE.door(); goto('shop', { first: 1 }); };
$('back').onclick = () => { SE.tap(); goto('shop'); };
$('hear').onclick = () => { SE.tap(); A.say(Cook.text); };
$('ok').onclick = () => { if (Cook.okFn && !Cook.wait) { SE.ding(1.1); Cook.okFn(); } };
$('mMenu').onclick = openMenu; $('mZukan').onclick = openZukan; $('mGift').onclick = () => { SE.tap(); openGift(); };
$('gear').onclick = () => { SE.tap(); $('opts').hidden = !$('opts').hidden; };
for (const k of ['bgm', 'se', 'voice']) { const r = $('v-' + k); r.value = save.vol[k] * 100; r.oninput = () => { save.vol[k] = r.value / 100; A.setVol(k, save.vol[k]); store(); }; r.onchange = () => { if (k === 'se') SE.chop(.6, 2); if (k === 'voice') A.say('こえで あんないするのだ!'); }; }
$('credit').textContent = 'こえ ' + [...new Set(Object.values(CAST).map(x => 'VOICEVOX:' + x.cv))].join(' / ');
goto('title');

let prev = performance.now();
function frame(ms) {
  const dt = Math.min(.05, (ms - prev) / 1000); prev = ms; now += dt; clockT += dt;
  c.setTransform(DPR * S, 0, 0, DPR * S, OX * DPR, OY * DPR); c.globalAlpha = 1;
  scene.update(dt, clockT); fxStep(dt); scene.draw(clockT); fxDraw(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
