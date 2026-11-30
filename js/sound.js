/**
 * サウンドエンジン（Web Audio API で音をその場で合成）
 * 音声ファイルは使わないので、オフラインでも鳴ります。
 */
(function (global) {
  'use strict';

  let ctx = null;
  let master = null;
  let enabled = true;
  try { enabled = localStorage.getItem('ken-sound') !== 'off'; } catch (e) { /* 何もしない */ }

  // 0〜9 の数字キーに割り当てる音階（ドレミソラ の ペンタトニック）
  const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

  /** AudioContext を用意する */
  function ensure() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /** iOS 向け: ユーザー操作のタイミングで音のロックを解除する */
  function unlock() {
    const c = ensure();
    if (!c) return;
    if (c.state === 'running' && unlock.done) return;
    const b = c.createBuffer(1, 1, 22050);
    const s = c.createBufferSource();
    s.buffer = b;
    s.connect(c.destination);
    s.start(0);
    unlock.done = true;
  }

  /** 単音を鳴らす */
  function tone(freq, o = {}) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    const { type = 'sine', dur = 0.18, vol = 0.25, when = 0, slide = null, attack = 0.006 } = o;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** ノイズ（シュッという音） */
  function noise({ dur = 0.3, from = 2000, to = 400, vol = 0.2, when = 0 } = {}) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    const t0 = c.currentTime + when;
    f.frequency.setValueAtTime(from, t0);
    f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  const Sound = {
    unlock,

    /** 数字キー: 数字ごとに音の高さがかわる（メロディーが弾ける！） */
    digit(d) {
      const f = NOTES[d] || NOTES[0];
      tone(f, { type: 'triangle', dur: 0.24, vol: 0.32 });
      tone(f * 2, { type: 'sine', dur: 0.12, vol: 0.1 });
      tone(f * 4, { type: 'sine', dur: 0.05, vol: 0.04 });
    },
    op() {
      tone(520, { type: 'square', dur: 0.09, vol: 0.07, slide: 780 });
      tone(1040, { type: 'sine', dur: 0.06, vol: 0.06, when: 0.02 });
    },
    func() {
      tone(700, { type: 'sine', dur: 0.1, vol: 0.16, slide: 1050 });
      tone(1400, { type: 'triangle', dur: 0.08, vol: 0.05, when: 0.03 });
    },
    back() {
      tone(440, { type: 'triangle', dur: 0.09, vol: 0.2, slide: 260 });
    },
    clear() {
      noise({ dur: 0.32, from: 3500, to: 300, vol: 0.22 });
      tone(900, { type: 'sine', dur: 0.3, vol: 0.12, slide: 180 });
    },
    equals() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone(f, { type: 'triangle', dur: 0.26, vol: 0.22, when: i * 0.07 }));
    },
    fanfare() {
      [[523.25, 0], [659.25, 0.1], [783.99, 0.2], [1046.5, 0.3]].forEach(([f, w]) =>
        tone(f, { type: 'square', dur: 0.15, vol: 0.08, when: w }));
      [783.99, 1046.5, 1318.5].forEach((f) =>
        tone(f, { type: 'triangle', dur: 0.8, vol: 0.13, when: 0.42 }));
      for (let i = 0; i < 6; i++) {
        tone(1500 + Math.random() * 1800, { type: 'sine', dur: 0.12, vol: 0.05, when: 0.45 + i * 0.07 });
      }
    },
    coin(when = 0) {
      tone(987.77, { type: 'square', dur: 0.08, vol: 0.08, when });
      tone(1318.5, { type: 'square', dur: 0.35, vol: 0.08, when: when + 0.08 });
    },
    jackpot() {
      for (let i = 0; i < 4; i++) Sound.coin(i * 0.16);
      const up = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568];
      up.forEach((f, i) => tone(f, { type: 'triangle', dur: 0.12, vol: 0.12, when: 0.7 + i * 0.05 }));
      [1046.5, 1318.5, 1568, 2093].forEach((f) =>
        tone(f, { type: 'triangle', dur: 1.1, vol: 0.1, when: 1.2 }));
    },
    error() {
      tone(220, { type: 'square', dur: 0.15, vol: 0.1 });
      tone(160, { type: 'square', dur: 0.26, vol: 0.1, when: 0.15 });
    },
    nope() {
      tone(190, { type: 'triangle', dur: 0.09, vol: 0.18 });
    },
    tab() {
      tone(600, { type: 'sine', dur: 0.12, vol: 0.15, slide: 1100 });
    },
    pop() {
      tone(400, { type: 'sine', dur: 0.15, vol: 0.22, slide: 1200 });
      tone(1600, { type: 'triangle', dur: 0.1, vol: 0.05, when: 0.08 });
    },
    tick() {
      tone(1100 + Math.random() * 500, { type: 'square', dur: 0.03, vol: 0.05 });
    },
    boing() {
      tone(220, { type: 'sine', dur: 0.12, vol: 0.25, slide: 660 });
      tone(660, { type: 'sine', dur: 0.25, vol: 0.2, slide: 330, when: 0.12 });
    },
    sparkle() {
      for (let i = 0; i < 5; i++) {
        tone(1500 + Math.random() * 1500, { type: 'sine', dur: 0.12, vol: 0.06, when: i * 0.05 });
      }
    },
    copy() {
      tone(880, { type: 'triangle', dur: 0.09, vol: 0.18 });
      tone(1318.5, { type: 'triangle', dur: 0.14, vol: 0.18, when: 0.06 });
    },
    /** 音階で順番に鳴らす（かけざん表など） */
    note(i, when = 0) {
      const f = NOTES[i % 10] * (i >= 10 ? 2 : 1);
      tone(f, { type: 'triangle', dur: 0.2, vol: 0.2, when });
    },

    get enabled() { return enabled; },
    setEnabled(v) {
      enabled = !!v;
      try { localStorage.setItem('ken-sound', enabled ? 'on' : 'off'); } catch (e) { /* 何もしない */ }
    },
  };

  global.Sound = Sound;
})(window);
