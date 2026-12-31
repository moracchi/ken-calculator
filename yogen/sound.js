/* ===== 音 =====
   声は voice.mp3 から切り出して鳴らす。効果音と音楽は、その場で合成する（音源ファイルなし） */
const Sound = (() => {
  let ac, master, voiceBus, sfx, music, hall, ana, raw, muted = false;
  const cache = {};
  const loading = fetch('voice.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { raw = b; }).catch(() => {});

  function unlock() {
    if (ac) { ac.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const g = (v, to) => { const x = ac.createGain(); x.gain.value = v; x.connect(to); return x; };
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 5; comp.connect(ac.destination);
    master = g(muted ? 0 : 1, comp);
    voiceBus = g(1.18, master); ana = ac.createAnalyser(); ana.fftSize = 512; voiceBus.connect(ana);
    sfx = g(.72, master); music = g(0, master);
    // 小さな劇場のひびき
    hall = ac.createConvolver(); const len = ac.sampleRate * 2.2, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    hall.buffer = ir; const wet = g(.22, master); hall.connect(wet);
    voiceBus.connect(g(.35, hall)); sfx.connect(g(.6, hall)); music.connect(g(.7, hall));
    ac.resume();
  }
  document.addEventListener('visibilitychange', () => { if (ac && !document.hidden) ac.resume(); });

  async function clip(id) {
    if (cache[id]) return cache[id];
    await loading; const v = VOICE[id]; if (!raw || !v || !ac) return null;
    const cut = raw.slice(v[0], v[0] + v[1]);
    return cache[id] = await new Promise(ok => { const p = ac.decodeAudioData(cut, ok, () => ok(null)); if (p && p.catch) p.catch(() => ok(null)); });
  }
  /* 声を鳴らして、始まった合図を返す。終わりの時刻は呼ぶ側が VOICE の秒数で待つ */
  async function speak(id) {
    const b = await clip(id); if (!b) return;
    const s = ac.createBufferSource(); s.buffer = b; s.connect(voiceBus); s.start();
    log.push(id);
  }
  const log = [];
  const buf = new Uint8Array(512);
  function level() { if (!ana) return 0; ana.getByteTimeDomainData(buf); let m = 0; for (const x of buf) m = Math.max(m, Math.abs(x - 128)); return m / 128; }

  /* ---- 合成の部品 ---- */
  function tone(f, t, d, o = {}) {
    const a = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + t; a.type = o.type || 'sine';
    a.frequency.setValueAtTime(f, T); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, T + d);
    g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(o.v || .2, T + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0001, T + d);
    let last = a; if (o.lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; a.connect(l); last = l; }
    last.connect(g); g.connect(o.bus || sfx); a.start(T); a.stop(T + d + .05);
  }
  let nb; function noise(t, d, o = {}) {
    if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), T = ac.currentTime + t;
    s.buffer = nb; s.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f || 2000, T); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, T + d);
    g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(o.v || .2, T + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0001, T + d);
    s.connect(f); f.connect(g); g.connect(o.bus || sfx); s.start(T, Math.random()); s.stop(T + d + .05);
  }
  const bell = (f, t, v = .12, d = 1.6, bus) => { tone(f, t, d, { v, bus }); tone(f * 2.76, t, d * .5, { v: v * .35, bus }); tone(f * 5.4, t, d * .2, { v: v * .15, bus }); };

  const FX = {
    tap() { tone(520, 0, .09, { type: 'triangle', v: .22 }); noise(0, .04, { f: 3000, v: .12 }); },
    heart(v = 1) { tone(62, 0, .2, { to: 38, v: .85 * v }); tone(150, 0, .07, { to: 60, v: .16 * v }); tone(54, .24, .24, { to: 34, v: .6 * v }); },
    curtain() { noise(0, 2.2, { f: 500, to: 1600, q: .6, v: .16, a: .5 }); for (let i = 0; i < 9; i++) noise(.15 + i * .2, .05, { f: 4200, q: 4, v: .05 }); },
    fanfare() { [[392, 0], [523, .14], [659, .28], [784, .42]].forEach(([f, t]) => { tone(f, t, .32, { type: 'sawtooth', v: .1, lp: 2200, a: .02 }); tone(f / 2, t, .32, { type: 'triangle', v: .12 }); }); },
    lower() { noise(0, .9, { f: 900, to: 400, v: .06, a: .2 }); bell(1318, .85, .09); bell(1976, 1, .06); },
    shimmer() { [1319, 1661, 1976, 2637, 3322].forEach((f, i) => bell(f, i * .09, .045, 1.3)); },
    deal(i = 0) { noise(i, .07, { f: 2600, to: 1200, q: 1.4, v: .22 }); },
    unroll() { noise(0, .5, { f: 1400, to: 3000, q: .8, v: .14, a: .1 }); },
    star(i) { bell([1175, 1319, 1568, 1760, 2093, 2349][i % 6], 0, .022, .7); },
    flash() { noise(0, .9, { type: 'highpass', f: 5000, v: .1 }); bell(880, 0, .14, 2.4); bell(1320, .02, .1, 2.2); },
    wrong() { tone(196, 0, .5, { type: 'triangle', to: 150, v: .25 }); noise(0, .7, { f: 1000, q: .4, v: .05, a: .1 }); },
    seal() { noise(0, .05, { f: 1800, q: 2, v: .7 }); noise(.06, .04, { f: 2800, q: 2, v: .4 }); noise(.22, .45, { f: 2600, to: 4200, q: .9, v: .16, a: .05 }); },
    slide() { noise(0, .8, { f: 1800, to: 3600, q: .8, v: .12, a: .15 }); },
    roll(sec) { const n = Math.floor(sec * 23); for (let i = 0; i < n; i++) { const p = i / n; noise(i / 23 + Math.random() * .008, .08, { f: 260 + p * 90, q: .9, v: .16 + p * p * .75 }); noise(i / 23, .05, { type: 'highpass', f: 4500, v: .015 + p * p * .09 }); } },
    crash() { noise(0, 2.6, { type: 'highpass', f: 4200, v: .42 }); tone(80, 0, .5, { to: 40, v: .8 }); },
    tada() { [[262, .34], [330, .34], [392, .34], [523, .34]].forEach(([f]) => tone(f, 0, .26, { type: 'sawtooth', v: .1, lp: 2600, a: .015 })); [262, 330, 392, 523, 659, 784].forEach(f => { tone(f, .3, 1.9, { type: 'sawtooth', v: .085, lp: 2800, a: .02 }); }); [1568, 2093, 2637, 3136].forEach((f, i) => bell(f, .4 + i * .1, .06, 1.6)); },
    clap(sec = 3.6) { for (let i = 0; i < sec * 95; i++) { const t = Math.random() * sec, e = Math.min(1, t * 2.5) * Math.min(1, (sec - t) / 1.4); noise(t, .03, { f: 900 + Math.random() * 1500, q: 1.6, v: .17 * e * (0.4 + Math.random()) + .002 }); } },
    sad() { [[311, 0, .35], [294, .38, .35], [277, .76, .35], [262, 1.14, 1.1]].forEach(([f, t, d]) => tone(f, t, d, { type: 'sawtooth', v: .13, lp: 1100, a: .03, to: d > 1 ? f * .94 : f })); },
  };
  const fx = (n, ...a) => { if (ac) FX[n](...a); };

  /* ---- 音楽：低いひびきと、ときどき鳴るオルゴール。問いかけの間は下げる ---- */
  let on = false, timer;
  const SC = [440, 523.25, 587.33, 659.25, 830.6, 880, 1046.5, 1318.5];
  function bgm(start) {
    if (!ac) return;
    if (start && !on) {
      on = true;
      const T = ac.currentTime, oscs = [110, 110.6, 164.8, 220.5].map((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 320; g.gain.value = i < 2 ? .05 : .06; o.connect(l); l.connect(g); g.connect(music); o.start(T); return o; });
      bgm.oscs = oscs; let i = 0;
      const step = () => { if (!on) return; i = Math.max(0, Math.min(SC.length - 1, i + (Math.random() * 5 | 0) - 2)); bell(SC[i], 0, .05, 2.2, music); if (Math.random() < .3) bell(SC[(i + 2) % SC.length], .3, .035, 2, music); timer = setTimeout(step, 900 + Math.random() * 1500); };
      // オルゴールは音楽の通り道に流し、間のときに一緒に消えるようにする
      timer = setTimeout(step, 900);
    }
    if (!start && on) { on = false; clearTimeout(timer); const o = bgm.oscs; setTimeout(() => o.forEach(x => { try { x.stop(); } catch (e) {} }), 1500); }
    vol(start ? 1 : 0, start ? 2 : .6);
  }
  function vol(v, sec = .5) { if (ac) { music.gain.cancelScheduledValues(ac.currentTime); music.gain.setTargetAtTime(v, ac.currentTime, sec / 3); } }
  function mute(m) { muted = m; if (ac) master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, .03); }
  return { unlock, loading, speak, clip, level, fx, bgm, vol, mute, log, get ready() { return !!raw; } };
})();
