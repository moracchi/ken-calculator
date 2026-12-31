/* ===== 02 音: すべてその場で合成(音声ファイルなし) ===== */
const SONGS = {
  /* chords: 8小節ぶんの [ルート音, 種類]。mel: 1小節=8分音符8つ */
  shop: { bpm: 104, ch: [[53, 'M'], [50, 'm'], [58, 'M'], [48, 'M'], [53, 'M'], [50, 'm'], [58, 'M'], [53, 'M']], mel: '72 0 69 0 65 0 69 0 74 0 72 69 0 0 0 0 70 0 74 0 77 0 74 0 72 0 0 67 0 0 0 0 72 0 69 0 77 0 76 0 74 0 72 0 69 0 0 0 70 69 67 0 64 0 67 0 65 0 72 0 65 0 0 0' },
  yo: { bpm: 120, ch: [[48, 'M'], [57, 'm'], [53, 'M'], [55, 'M'], [48, 'M'], [57, 'm'], [53, 'M'], [48, 'M']], mel: '67 64 67 0 72 0 67 0 69 0 72 0 69 67 64 0 65 0 69 0 72 0 69 0 67 69 67 65 62 0 0 0 67 64 67 0 72 0 76 0 74 72 69 0 72 0 69 0 65 69 72 0 74 71 67 0 72 0 67 0 72 0 0 0' },
  wa: { bpm: 118, taiko: 1, ch: [[55, '5'], [52, 'm'], [55, '5'], [50, '5'], [55, '5'], [52, 'm'], [48, 'M'], [55, '5']], mel: '74 0 71 69 71 0 69 67 69 0 67 64 62 0 0 0 67 0 69 71 74 0 71 0 69 71 69 67 69 0 0 0 74 0 76 74 71 0 69 0 71 69 67 64 67 0 0 0 62 64 67 69 71 0 69 67 67 0 71 0 67 0 0 0' },
  cn: { bpm: 122, ch: [[48, 'M'], [48, 'M'], [53, 'M'], [55, 'M'], [57, 'm'], [53, 'M'], [55, 'M'], [48, 'M']], mel: '76 0 79 76 74 72 74 0 69 72 74 0 76 0 74 0 72 74 76 79 81 0 79 0 76 74 72 69 67 0 0 0 79 0 81 79 76 0 74 76 72 0 69 72 74 0 0 0 76 79 76 74 72 69 67 69 72 0 72 0 72 0 0 0' },
  it: { bpm: 126, trem: 1, ch: [[57, 'm'], [57, 'm'], [52, 'M'], [57, 'm'], [50, 'm'], [57, 'm'], [52, 'M'], [57, 'm']], mel: '69 71 72 0 76 0 72 0 71 72 71 69 64 0 0 0 68 69 71 0 74 0 71 0 72 71 69 0 69 0 0 0 74 76 77 0 74 0 77 0 76 74 72 0 69 0 72 0 71 72 71 68 64 0 68 0 69 0 76 0 69 0 0 0' },
};
for (const k in SONGS) SONGS[k].mel = SONGS[k].mel.split(' ').map(Number);
/* 声を1ファイルにまとめた版で使う {名前:[はじまり, おわり]}。ふだんは null */
const ALLV = /*__ALLV__*/null;
const PACKS = new Set(Object.values(VOICE).map(v => v[0]));
const mtof = m => 440 * 2 ** ((m - 69) / 12);

const A = {
  ac: null, vol: { bgm: .7, se: .9, voice: 1 }, buf: {}, loops: new Set(), song: null, layers: 1, t0: 0, n16: 0, next: 0,
  boot() {
    if (this.ac) { if (this.ac.state !== 'running') this.ac.resume(); return; }
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    const ac = this.ac = new K({ latencyHint: 'interactive' }); ac.resume();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .18; comp.connect(ac.destination);
    const g = v => { const n = ac.createGain(); n.gain.value = v; return n; };
    this.se = g(this.vol.se * 1.05); this.se.connect(comp);
    this.duck = g(1); this.duck.connect(comp);
    this.mu = g(this.vol.bgm * .62); this.vo = g(this.vol.voice * 1.15); this.vo.connect(comp); this.mu.connect(this.duck);
    /* 台所のひびき */
    const rv = ac.createConvolver(); rv.buffer = this.bake(.7, 2, (d, sr) => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 5; });
    this.wet = g(.16); this.wet.connect(rv); rv.connect(comp); this.se.connect(this.wet);
    const m2 = g(.5); this.mu.connect(m2); m2.connect(this.wet);
    this.makeBuffers();
    if (this.song) { const s = this.song; this.song = null; this.play(s); }
    this.timer = setInterval(() => this.tick(), 25);
  },
  bake(dur, ch, fn) { const ac = this.ac, b = ac.createBuffer(ch, Math.ceil(dur * ac.sampleRate), ac.sampleRate); for (let i = 0; i < ch; i++) fn(b.getChannelData(i), ac.sampleRate); return b; },
  makeBuffers() {
    const B = this.buf, N = () => Math.random() * 2 - 1;
    const grains = (d, n, fn) => { for (let i = 0; i < n; i++) { const p = Math.random() * d.length | 0; fn(p); } };
    B.noise = this.bake(1.5, 1, d => { for (let i = 0; i < d.length; i++) d[i] = N(); });
    /* 油のはねる音: うすいサーッ + ランダムなパチパチ */
    B.sizzle = this.bake(3, 1, (d, sr) => {
      let y = 0, x0 = 0; for (let i = 0; i < d.length; i++) { const x = N(); y = .72 * (y + x - x0); x0 = x; d[i] = y * .16 * (1 + .35 * Math.sin(i / d.length * TAU * 5) * Math.sin(i / d.length * TAU * 13)); }
      grains(d, 620, p => { const a = Math.random() ** 3 * .95 + .08, l = sr * rnd(.0008, .006); for (let i = 0; i < l * 4; i++) d[(p + i) % d.length] += N() * a * Math.exp(-i / l); });
    });
    /* グツグツ: 下から上がる泡の音 */
    const bubbles = (d, sr, n, f0, f1, a0) => grains(d, n, p => { const f = rnd(f0, f1), l = rnd(.025, .09) * sr, a = rnd(.3, 1) * a0; let ph = 0; for (let i = 0; i < l; i++) { const q = i / l; ph += f * (1 + q * .9) / sr * TAU; d[(p + i) % d.length] += Math.sin(ph) * a * Math.sin(Math.PI * q) * (1 - q * .5); } });
    B.boil = this.bake(4, 1, (d, sr) => { let y = 0; for (let i = 0; i < d.length; i++) { y += (N() - y) * .02; d[i] = y * .35; } bubbles(d, sr, 95, 170, 520, .42); bubbles(d, sr, 50, 500, 1100, .14); });
    B.pour = this.bake(2, 1, (d, sr) => { let y = 0; for (let i = 0; i < d.length; i++) { y += (N() - y) * .22; d[i] = y * .16; } bubbles(d, sr, 210, 420, 1500, .2); bubbles(d, sr, 40, 200, 420, .25); });
    B.fire = this.bake(3, 1, (d, sr) => { let y = 0; for (let i = 0; i < d.length; i++) { y += (N() - y) * .035; d[i] = y * 1.1; } grains(d, 50, p => { const l = sr * rnd(.002, .008), a = Math.random() ** 2 * .5; for (let i = 0; i < l * 4; i++) d[(p + i) % d.length] += N() * a * Math.exp(-i / l); }); });
    B.rub = this.bake(2, 1, d => { let y = 0; for (let i = 0; i < d.length; i++) { y += (N() - y) * .12; d[i] = y * .8 * (.6 + .4 * Math.sin(i / d.length * TAU * 22)); } });
    B.wet = this.bake(2, 1, (d, sr) => { let y = 0; for (let i = 0; i < d.length; i++) { y += (N() - y) * .3; d[i] = y * .1; } bubbles(d, sr, 260, 260, 900, .22); });
  },
  now() { return this.ac ? this.ac.currentTime : performance.now() / 1000; },
  /* なりっぱなしの音。set(大きさ, 高さ) で指の速さや火かげんに合わせる */
  loop(name) {
    if (!this.ac) return { set() { }, stop() { } };
    const ac = this.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = this.buf[name]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.se); s.start(0, Math.random());
    const o = { set: (v, r = 1) => { const t = ac.currentTime; g.gain.setTargetAtTime(v, t, .05); s.playbackRate.setTargetAtTime(r, t, .06); }, stop: () => { this.loops.delete(o); g.gain.setTargetAtTime(0, ac.currentTime, .08); s.stop(ac.currentTime + .6); } };
    this.loops.add(o); return o;
  },
  hush() { [...this.loops].forEach(o => o.stop()); },
  tone(f, o = {}) {
    if (!this.ac) return; const ac = this.ac, t = Math.max(ac.currentTime, o.t || 0) + (o.at || 0), d = o.d || .15, s = ac.createOscillator(), g = ac.createGain();
    s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.td || d));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g ?? .3, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(g); g.connect(o.out || this.se); s.start(t); s.stop(t + d + .03);
  },
  hiss(o = {}) {
    if (!this.ac) return; const ac = this.ac, t = Math.max(ac.currentTime, o.t || 0) + (o.at || 0), d = o.d || .1, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.buf.noise; s.playbackRate.value = o.r || 1; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1500, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d); f.Q.value = o.q ?? 1;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g ?? .3, t + (o.a || .002)); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(f); f.connect(g); g.connect(o.out || this.se); s.start(t, Math.random() * .8, d + .1);
  },
  /* --- BGM: 楽器を重ねていく --- */
  play(name, layers = 1) {
    this.layers = layers; if (this.song === name) return; this.song = name;
    if (!this.ac) { this.t0 = this.now() + .1; return; }
    this.n16 = 0; this.next = this.t0 = this.ac.currentTime + .12;
  },
  get spb() { return 60 / (SONGS[this.song] || SONGS.yo).bpm; },
  beat(lat = 1) { const l = lat && this.ac ? Math.min(.12, this.ac.outputLatency || .02) : 0; return (this.now() - l - this.t0) / this.spb; },
  beatTime(b) { return this.t0 + b * this.spb; },
  tick() {
    if (!this.ac || !this.song || this.ac.state !== 'running') return;
    const now = this.ac.currentTime;
    if (this.next < now - .5) { const k = Math.ceil((now - this.t0) / (this.spb / 4)); this.n16 = k; this.next = this.t0 + k * this.spb / 4; }
    while (this.next < now + .14) { this.seq(this.n16, this.next); this.n16++; this.next = this.t0 + this.n16 * this.spb / 4; }
  },
  seq(n, t) {
    const s = SONGS[this.song], y = this.layers, bar = (n >> 4) % 8, k = n % 16, out = this.mu, [root, q] = s.ch[bar];
    if (k % 4 === 2 || (k % 2 === 0 && y > 2)) this.hiss({ t, f: 7500, type: 'highpass', d: .04, g: k % 4 === 2 ? .1 : .05, out });
    if (s.taiko) { if (k === 0 || k === 6 || k === 8 || (k === 14 && y > 3)) this.tone(k ? 120 : 95, { t, to: 60, d: .3, g: .5, out }); }
    else { if (k === 0 || k === 8) this.tone(120, { t, to: 45, d: .18, g: .5, out }); }
    if (y > 1) {
      if (k === 4 || k === 12) this.hiss({ t, f: 1700, q: .8, d: .1, g: y > 3 ? .24 : .13, out });
      if (k === 0 || k === 6 || k === 8 || k === 12) this.tone(mtof(root - 12 + (k === 12 ? 7 : 0)), { t, type: 'triangle', d: .28, g: .42, out });
    }
    if (y > 2 && k % 4 === 2) for (const i of q === 'M' ? [0, 4, 7] : q === 'm' ? [0, 3, 7] : [0, 7, 12]) this.tone(mtof(root + 12 + i), { t: t + i * .0015, type: 'triangle', d: .22, g: .12, out });
    if (k % 2 === 0) {
      const m = s.mel[bar * 8 + k / 2];
      if (m && y > 3) { const reps = s.trem ? 3 : 1; for (let i = 0; i < reps; i++) { this.tone(mtof(m), { t: t + i * this.spb / 6, d: .3, g: .26 / (1 + i * .6), out }); this.tone(mtof(m) * 4, { t: t + i * this.spb / 6, d: .07, g: .07, out }); } }
      if (m && y > 4) { this.tone(mtof(m + 12), { t, d: .5, g: .09, out }); this.tone(mtof(m - 5 + (q === 'm' ? 0 : 0)), { t, type: 'triangle', d: .24, g: .06, out }); }
    }
  },
  setVol(k, v) { this.vol[k] = v; if (!this.ac) return; const [n, m] = { bgm: [this.mu, .62], se: [this.se, 1.05], voice: [this.vo, 1.15] }[k]; n.gain.setTargetAtTime(v * m, this.ac.currentTime, .05); if (k === 'voice' && !v) this.quiet(); },
  /* --- 声: 用意した音声 → なければ端末の読み上げ --- */
  tk: 0, packs: new Map(), vs: null,
  pack(n) {
    if (this.packs.has(n)) { const p = this.packs.get(n); this.packs.delete(n); this.packs.set(n, p); return p; }
    const p = (ALLV ? (this.all = this.all || fetch('voice/all.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })).then(b => b.slice(...ALLV[n])) : fetch('voice/' + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })).then(b => new Promise((ok, no) => { const q = this.ac.decodeAudioData(b, ok, no); q && q.catch && q.catch(no); })).catch(() => { this.packs.delete(n); return null; });
    this.packs.set(n, p); if (this.packs.size > 16) for (const k of this.packs.keys()) if (k !== 'guide') { this.packs.delete(k); break; }
    return p;
  },
  ready(...names) { if (this.ac && this.vol.voice) for (const n of names) if (PACKS.has(n)) this.pack(n); },
  hold(v) { this.duck && this.duck.gain.setTargetAtTime(v, this.ac.currentTime, .1); },
  quiet() { this.tk++; clearTimeout(this.duckT); clearTimeout(this.sayT); if (this.vs) { const { s, g } = this.vs; g.gain.setTargetAtTime(0, this.ac.currentTime, .02); s.stop(this.ac.currentTime + .12); this.vs = null; } if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); this.hold(1); },
  /* 話す。もどり値はセリフの長さ(秒) */
  say(text, who = 'guide') {
    this.quiet(); if (!text || !this.vol.voice) return 0; const tk = this.tk, m = VOICE[who + '|' + text]; if (!m || !this.ac) { this.tts(text, who); return 1.8; }
    this.pack(m[0]).then(b => {
      if (tk !== this.tk) return; if (!b) return this.tts(text, who); const ac = this.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = 1; s.connect(g); g.connect(this.vo); s.start(0, m[1], m[2]); this.vs = { s, g }; this.lastVoice = who + '|' + text; this.hold(.42);
      s.onended = () => { if (tk === this.tk) { this.vs = null; this.hold(1); } };
    }); return m[2];
  },
  tts(text, who) {
    if (!('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(text.replace(/[〜~]/g, 'ー').replace(/\s+/g, ' ')); u.lang = 'ja-JP'; u.rate = 1.08; u.pitch = who === 'guide' ? 1.25 : GUEST[who].pitch; u.volume = Math.min(1, this.vol.voice);
    const v = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang)); u.voice = v.find(x => /kyoko|o-ren|google/i.test(x.name)) || v[0] || null; u.onstart = () => this.hold(.45); u.onend = u.onerror = () => this.hold(1); this.u = u; this.duckT = setTimeout(() => this.hold(1), 7000);
    this.sayT = setTimeout(() => speechSynthesis.speak(u), 60); /* iPadのSafariは、止めた直後に話すと無音になることがある */
  },
};

/* --- 効果音 --- */
const SE = {
  tap() { A.tone(620, { to: 900, d: .09, g: .22 }); },
  pop(k = 1) { A.tone(380 * k, { to: 980 * k, d: .1, g: .3 }); },
  chop(hard = .5, good = 1) { const r = rnd(.94, 1.06); A.tone(lerp(150, 210, hard) * r, { to: 78, d: .11, g: .7 }); A.hiss({ f: lerp(1100, 2300, hard) * r, q: 1.1, d: lerp(.09, .045, hard), g: .5 }); A.tone(lerp(640, 900, hard) * r, { d: .035, g: .16, type: 'triangle' }); if (good > 1) A.tone(1760, { at: .01, d: .2, g: .08 }); },
  crunch() { for (let i = 0; i < 4; i++) A.hiss({ at: i * .016 + rnd(.006), f: rnd(1800, 3800), q: 2, d: .035, g: 0.57 }); },
  wood(t, hi) { A.tone(hi ? 1250 : 880, { t, d: .06, g: .34, type: 'triangle' }); A.tone(hi ? 2500 : 1760, { t, d: .025, g: .12 }); },
  squish(k = 1) { A.hiss({ f: 420 * k, to: 1100 * k, q: 3, d: .13, g: .4 }); A.tone(130 * k, { to: 250 * k, d: .1, g: .2 }); },
  whisk() { A.hiss({ f: rnd(3000, 4400), q: 2.5, d: .07, g: 0.51 }); A.tone(rnd(2100, 2600), { d: .05, g: .03 }); },
  scrape() { A.hiss({ f: rnd(1700, 2300), to: 1200, q: 4, d: .12, g: 0.72 }); },
  slap() { A.hiss({ f: 1000, q: .7, d: .07, g: .75 }); A.hiss({ f: 2600, q: 1, d: .03, g: .4 }); A.tone(170, { to: 70, d: .1, g: .6 }); },
  splat() { A.hiss({ f: 700, to: 220, q: 1.5, d: .22, g: .55 }); A.tone(240, { to: 70, d: .22, g: .4 }); },
  plop() { A.tone(300, { to: 780, d: .12, g: .4 }); A.tone(520, { at: .09, to: 1150, d: .09, g: .2 }); A.hiss({ f: 900, d: .16, g: .14, at: .02 }); },
  splash() { A.hiss({ f: 1500, to: 600, q: .7, d: .28, g: 0.51 }); for (let i = 0; i < 4; i++) A.tone(rnd(500, 1100), { at: rnd(.2), to: rnd(1100, 1700), d: .06, g: .1 }); },
  jyu() { A.hiss({ f: 5200, to: 2600, type: 'highpass', d: .85, g: .42, a: .015 }); A.hiss({ f: 1500, d: .25, g: .2 }); for (let i = 0; i < 9; i++) A.hiss({ at: rnd(.6), f: rnd(2500, 6000), d: .012, g: rnd(.15, .4) }); },
  whoosh(up = 1) { A.hiss({ f: up ? 380 : 1700, to: up ? 1900 : 350, q: 1.6, d: .3, g: 1.02, a: .06 }); },
  crack(big) { for (let i = 0; i < (big ? 6 : 3); i++) A.hiss({ at: i * .013, f: rnd(2600, 5200), q: 2, d: .02, g: 0.75 }); A.tone(big ? 700 : 1100, { d: .04, g: .2, type: 'triangle' }); },
  roll() { A.tone(rnd(85, 110), { d: .1, g: .24 }); A.hiss({ f: 420, q: 2, d: .08, g: 0.24 }); },
  squeeze() { A.hiss({ f: rnd(500, 800), to: 1400, q: 5, d: .08, g: 0.98 }); },
  shaker() { A.hiss({ f: rnd(5000, 7500), q: 1, d: .03, g: 0.26 }); },
  slice() { A.hiss({ f: 2600, to: 900, q: 1.4, d: .2, g: 0.80 }); SE.crunch(); },
  ding(k = 1) { [1, 2.76, 5.4].forEach((m, i) => A.tone(1320 * k * m, { d: .9 / (i + 1), g: .2 / (i + 1) })); },
  ready() { [1047, 1568].forEach((f, i) => { A.tone(f, { at: i * .09, d: .45, g: .16 }); A.tone(f * 2, { at: i * .09, d: .2, g: .05 }); }); },
  good(n = 2) { [[523, 659], [523, 659, 784], [659, 784, 1047, 1319]][n].forEach((f, i) => { A.tone(f, { at: i * .075, d: .32, g: .22, type: 'triangle' }); A.tone(f * 2, { at: i * .075, d: .2, g: .07 }); }); },
  oops() { A.tone(330, { to: 262, d: .22, g: .24, type: 'triangle' }); A.tone(247, { at: .2, to: 165, d: .4, g: .24, type: 'triangle' }); },
  nono() { A.tone(300, { d: .09, g: .2, type: 'triangle' }); A.tone(240, { at: .1, d: .13, g: .2, type: 'triangle' }); },
  door() { A.hiss({ f: 700, q: .8, d: .55, g: 0.48, a: .05 }); for (let i = 0; i < 9; i++) A.tone(rnd(120, 170), { at: i * .055, d: .05, g: .2, type: 'triangle' }); A.tone(1320, { at: .55, d: .9, g: .16 }); A.tone(1047, { at: .75, d: 1.1, g: .16 }); },
  slurp() { for (let i = 0; i < 15; i++) A.hiss({ at: i * .043, f: 900 + i * 95, q: 3.5, d: .045, g: 1.16 }); A.tone(700, { at: .68, to: 1500, d: .07, g: .22 }); },
  munch() { for (let i = 0; i < 3; i++) { A.hiss({ at: i * .2, f: rnd(700, 1200), q: 1.4, d: .08, g: 0.64 }); A.hiss({ at: i * .2 + .02, f: rnd(2200, 3600), q: 2, d: .035, g: 0.26 }); A.tone(rnd(120, 160), { at: i * .2, d: .07, g: .22 }); } },
  flame() { A.hiss({ f: 260, to: 1300, q: .6, d: 1.3, g: .75, a: .12 }); A.tone(75, { d: 1.2, g: .4, a: .1 }); },
  poof() { A.hiss({ f: 900, to: 200, q: .6, d: .5, g: .5 }); A.tone(140, { to: 50, d: .35, g: .5 }); },
  coin() { A.tone(988, { d: .1, g: .18, type: 'square' }); A.tone(1319, { at: .08, d: .4, g: .14, type: 'square' }); },
  star(i) { const f = [784, 988, 1319][i]; A.tone(f, { d: .5, g: .28, type: 'triangle' }); A.tone(f * 2, { d: .5, g: .12 }); A.hiss({ f: 6500, type: 'highpass', d: .15, g: .08 }); },
  fanfare() { [[0, 523], [.12, 523], [.24, 523], [.36, 698], [.6, 659], [.72, 698], [.84, 880]].forEach(([at, f], i) => { [1, 1.26, 1.5].forEach(m => A.tone(f * m, { at, d: i === 6 ? 1 : .2, g: .12, type: 'triangle' })); A.tone(f * 2, { at, d: i === 6 ? 1 : .18, g: .07 }); }); },
  voice(k = 1, up = 1) { [0, .1, .21].forEach((at, i) => A.tone(330 * k * (1 + i * .12 * up), { at, to: 420 * k * (1 + i * .16 * up), d: .11, g: .16, type: 'triangle' })); },
};
