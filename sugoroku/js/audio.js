/* =====================================================================
   audio.js — Web Audio API 効果音・BGMループ・VOICEVOX音声再生管理
   ===================================================================== */
(function () {
  'use strict';

  const SG = window.SG;
  const { SV, pick } = SG;

  /* ---------- Web Audio 初期化 ---------- */
  let AC = null, MG = null, NB = null, BGG = null, VG = null;
  SG.AC = null;

  function audioOn() {
    try {
      if (!AC) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        AC = SG.AC = new A();
        MG = AC.createGain();
        MG.gain.value = 0.6;
        MG.connect(AC.destination);
        BGG = AC.createGain();
        BGG.connect(MG);
        VG = AC.createGain();
        VG.gain.value = 1;
        VG.connect(AC.destination);
        // iOS Safari の自動再生制限解除用ダミー再生
        const b = AC.createBuffer(1, 1, 22050);
        const s = AC.createBufferSource();
        s.buffer = b;
        s.connect(MG);
        s.start(0);
      }
      if (AC.state !== 'running') {
        const p = AC.resume();
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) {}
  }

  function tone(f, d, type, v, w, f2) {
    if (!AC || !SV.sfx) return;
    try {
      const t = AC.currentTime + (w || 0);
      const o = AC.createOscillator();
      const g = AC.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v || 0.12, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(MG);
      o.start(t);
      o.stop(t + d + 0.05);
    } catch (e) {}
  }

  function noise(d, v, freq, w, type) {
    if (!AC || !SV.sfx) return;
    try {
      if (!NB) {
        NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
        const a = NB.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      }
      const t = AC.currentTime + (w || 0);
      const s = AC.createBufferSource();
      const f = AC.createBiquadFilter();
      const g = AC.createGain();
      s.buffer = NB;
      f.type = type || 'lowpass';
      f.frequency.value = freq || 1000;
      g.gain.setValueAtTime(v || 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f);
      f.connect(g);
      g.connect(MG);
      s.start(t, Math.random() * 0.5);
      s.stop(t + d + 0.05);
    } catch (e) {}
  }

  /* ---------- 効果音（重複を整理＋新ギミック音を追加） ---------- */
  const SFX = {
    jump() { tone(330, 0.16, 'square', 0.05, 0, 660); },
    land() { noise(0.06, 0.05, 380); },
    star() { tone(1318, 0.09, 'triangle', 0.11); tone(1975, 0.14, 'triangle', 0.09, 0.06); },
    greet() { tone(784, 0.12, 'sine', 0.13); tone(1046, 0.18, 'sine', 0.13, 0.1); },
    good() { tone(1046, 0.1, 'sine', 0.11); tone(1318, 0.1, 'sine', 0.11, 0.08); tone(1568, 0.18, 'sine', 0.11, 0.16); },
    clap() { noise(0.08, 0.3, 2400, 0, 'bandpass'); noise(0.06, 0.2, 3000, 0.07, 'bandpass'); },
    bell(i) {
      const f = [1568, 1760, 2093][i % 3];
      [1, 2.76, 5.4].forEach((m, k) => tone(f * m, 1.4 / (k + 1), 'sine', 0.1 / (k + 1)));
    },
    plane() { tone(500, 0.25, 'sine', 0.09, 0, 1400); tone(1568, 0.15, 'triangle', 0.09, 0.18); },
    bump() { tone(140, 0.22, 'sine', 0.25, 0, 60); noise(0.12, 0.18, 500); },
    scold() { tone(392, 0.18, 'square', 0.07); tone(311, 0.32, 'square', 0.07, 0.17); },
    slip() { tone(900, 0.55, 'triangle', 0.1, 0, 200); },
    alert() { tone(1400, 0.08, 'square', 0.06); tone(1400, 0.08, 'square', 0.06, 0.12); },
    drum() { for (let i = 0; i < 12; i++) noise(0.05, 0.05 + i * 0.008, 600, i * 0.08); },
    empty() { tone(523, 0.18, 'triangle', 0.1); tone(392, 0.34, 'triangle', 0.1, 0.18); },
    fanfare(k) {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'square', 0.06, i * 0.12));
      tone(1046, 0.7, 'triangle', 0.11, 0.5);
      tone(1318, 0.7, 'triangle', 0.09, 0.5);
      tone(1568, 0.7, 'triangle', 0.07, 0.5);
      if (k !== 'n') [1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, 'sine', 0.07, 1 + i * 0.1));
      if (k === 'r') [2093, 2349, 2637, 3136, 3520].forEach((f, i) => tone(f, 0.2, 'sine', 0.06, 1.4 + i * 0.08));
    },
    sticker() { [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.12, 'sine', 0.07, i * 0.06)); },
    cheer() {
      noise(1.4, 0.09, 1500, 0, 'bandpass');
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.1));
    },
    combo(n) { tone(600 + Math.min(n, 30) * 40, 0.07, 'sine', 0.05); },
    pick() { tone(880, 0.08, 'triangle', 0.09); tone(1320, 0.1, 'triangle', 0.09, 0.06); },
    rumble() { noise(0.7, 0.08, 300); },
    squeak() { tone(1800, 0.06, 'sine', 0.03, 0, 2400); },
    tick() { tone(1000, 0.03, 'square', 0.025); },
    starN(i) {
      const f = [784, 988, 1175, 1568, 2093][Math.min(i, 5) - 1];
      tone(f, 0.22, 'square', 0.07);
      tone(f * 1.5, 0.25, 'sine', 0.07, 0.05);
      if (i >= 4) [f * 2, f * 2.5].forEach((g, k) => tone(g, 0.3, 'sine', 0.06, 0.12 + k * 0.08));
    },
    fizzle() { tone(600, 0.5, 'triangle', 0.08, 0, 150); noise(0.3, 0.06, 600); },
    heart() { tone(120, 0.11, 'sine', 0.4, 0, 60); tone(105, 0.13, 'sine', 0.32, 0.17, 55); },
    creak(n) { tone(260 + n * 70, 0.28, 'sawtooth', 0.025, 0, 180 + n * 70); noise(0.12, 0.06, 1400); },
    kira() { [2093, 2637, 3136, 3951, 3136, 3951].forEach((f, i) => tone(f, 0.12, 'sine', 0.06, i * 0.07)); },
    boo() { tone(300, 0.16, 'square', 0.07, 0, 900); noise(0.12, 0.12, 1800); },
    housou() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.08, i * 0.28)); },
    chime() { [659, 523, 587, 392, 392, 587, 659, 523].forEach((f, i) => tone(f, 0.5, 'triangle', 0.08, i * 0.42)); },
    dice() { for (let i = 0; i < 10; i++) noise(0.035, 0.13, 1600 + Math.random() * 1800, i * 0.075, 'bandpass'); },
    thud() { tone(170, 0.16, 'sine', 0.28, 0, 80); noise(0.08, 0.16, 700); },
    hop(n) {
      const S = [523, 587, 659, 698, 784, 880, 988, 1046, 1175, 1318, 1397, 1568];
      const f = S[Math.min(n, 12) - 1] || 1568;
      tone(f, 0.12, 'triangle', 0.11);
      tone(f * 2, 0.06, 'sine', 0.04, 0.03);
    },
    pop() { tone(900, 0.07, 'sine', 0.1, 0, 1500); },
    whoosh() { noise(0.6, 0.12, 1400, 0, 'bandpass'); tone(300, 0.6, 'sine', 0.05, 0, 900); },
    boing() { tone(220, 0.35, 'sine', 0.18, 0, 660); },
    swap() { [523, 784, 659, 1046, 784, 1318].forEach((f, i) => tone(f, 0.1, 'square', 0.05, i * 0.07)); },
    roul() { tone(1500, 0.03, 'square', 0.04); },
    win() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.15, 'square', 0.07, i * 0.09)); tone(1568, 0.5, 'triangle', 0.1, 0.4); },
    lose() { tone(392, 0.2, 'triangle', 0.1); tone(330, 0.2, 'triangle', 0.1, 0.2); tone(262, 0.4, 'triangle', 0.1, 0.4); },
    zzz() { tone(400, 0.4, 'sine', 0.06, 0, 300); tone(350, 0.4, 'sine', 0.06, 0.45, 250); },
    turn() { tone(660, 0.08, 'square', 0.06); tone(990, 0.14, 'square', 0.06, 0.08); },
    six() { [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.1, 'square', 0.06, i * 0.05)); },
    wind() { noise(1.1, 0.15, 900, 0, 'bandpass'); tone(500, 1, 'sine', 0.03, 0, 250); },
    // 新ギミック用
    item() { [880, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.12, 'triangle', 0.09, i * 0.06)); },
    guard() { [784, 1046, 1568, 2093].forEach((f, i) => tone(f, 0.16, 'sine', 0.09, i * 0.05)); },
    splash() { [500, 680, 920].forEach((f, i) => tone(f, 0.1, 'sine', 0.08, i * 0.09, f * 1.6)); noise(0.18, 0.09, 2200, 0.05, 'bandpass'); },
    fever() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.14, 'square', 0.06, i * 0.07)); },
    bomb() { tone(120, 0.35, 'sawtooth', 0.18, 0, 45); noise(0.3, 0.22, 420); },
    // ver 4.0 新ギミック・新ミニゲーム用
    rocket() {
      noise(0.95, 0.2, 650, 0, 'bandpass');
      tone(160, 0.85, 'sawtooth', 0.08, 0, 1180);
      tone(440, 0.45, 'triangle', 0.09, 0.35, 1680);
    },
    whistle() {
      tone(1760, 0.16, 'sine', 0.11, 0, 2120);
      tone(2120, 0.26, 'sine', 0.1, 0.18, 1650);
    },
    wing() {
      [784, 1046, 1318, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.14, 'triangle', 0.08, i * 0.055));
      noise(0.28, 0.07, 2600, 0.04, 'bandpass');
    },
    treasure() {
      [659, 784, 988, 1318, 1568].forEach((f, i) => tone(f, 0.16, 'triangle', 0.09, i * 0.07));
    },
    spring() {
      tone(240, 0.16, 'sine', 0.16, 0, 740);
      tone(320, 0.18, 'sine', 0.14, 0.14, 920);
      tone(420, 0.22, 'sine', 0.12, 0.28, 1120);
    },
    stop() {
      tone(1480, 0.09, 'square', 0.08);
      tone(1100, 0.18, 'square', 0.08, 0.11);
    },
    meter(pt) {
      if (pt >= 3) {
        [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.12, 'sine', 0.1, i * 0.04));
      } else if (pt >= 2) {
        tone(880, 0.1, 'triangle', 0.1); tone(1318, 0.14, 'triangle', 0.1, 0.06);
      } else if (pt >= 1) {
        tone(660, 0.12, 'triangle', 0.09);
      } else {
        tone(240, 0.2, 'square', 0.07, 0, 160);
      }
    },
    bstar() {
      [1046, 1318, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.16, 'sine', 0.09, i * 0.055));
    },
  };

  /* ---------- BGM ループ ---------- */
  const BGM = { timer: null, next: 0, step: 0 };
  const MEL = [
    0, 4, 7, 4, 9, 7, 4, null, 5, 9, 12, 9, 7, null, 4, null,
    2, 5, 9, 5, 7, 5, 4, 2, 0, 4, 7, 12, 7, null, null, null,
    4, 7, 12, 7, 14, 12, 9, null, 9, 12, 16, 12, 14, null, 12, null,
    11, 9, 7, 5, 4, 2, 0, 2, 4, null, 0, null, null, null, null, null,
  ];
  const BAS = [
    -24, -17, -24, -17, -19, -12, -19, -12, -22, -15, -17, -10, -24, -17, -24, -24,
    -24, -17, -24, -17, -19, -12, -19, -12, -17, -10, -17, -10, -24, -17, -24, -24,
  ];

  function btone(f, d, type, v, t) {
    try {
      const o = AC.createOscillator();
      const g = AC.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(BGG);
      o.start(t);
      o.stop(t + d + 0.05);
    } catch (e) {}
  }

  function bgmTick() {
    if (!AC || !SV.bgm) return;
    const G = SG.G;
    const fastMode = G && (G.spurt || G.mini || G.fever > 0);
    const sp = fastMode ? 0.162 : 0.2;
    const shift = G && G.fever > 0 ? 2 : 0; // フィーバー中は半音2つ上げて盛り上げ！
    while (BGM.next < AC.currentTime + 0.3) {
      const s = BGM.step % MEL.length;
      const m = MEL[s];
      if (m !== null && m !== undefined) {
        btone(523.25 * Math.pow(2, (m + shift) / 12), sp * 0.9, 'square', 0.022, BGM.next);
      }
      if (s % 2 === 0) {
        const b = BAS[(s / 2) % BAS.length];
        btone(523.25 * Math.pow(2, (b + shift) / 12), sp * 1.7, 'triangle', 0.05, BGM.next);
      }
      if (s % 4 === 2) noise(0.03, 0.025, 5000, BGM.next - AC.currentTime, 'highpass');
      BGM.next += sp;
      BGM.step++;
    }
  }

  function bgmOn() {
    if (!AC || !SV.bgm || BGM.timer) return;
    BGM.next = AC.currentTime + 0.15;
    BGM.timer = setInterval(bgmTick, 80);
  }
  function bgmOff() {
    if (BGM.timer) {
      clearInterval(BGM.timer);
      BGM.timer = null;
    }
  }

  /* ---------- VOICEVOX 音声プレイヤー ---------- */
  const VC = window.VOICE || {};
  const VF = {};
  const VB = new Map();
  const VARS = {};
  const VLAST = {};
  const VLOG = [];
  const VMISS = [];

  Object.keys(VC).forEach(k => {
    const b = k.split('#')[0];
    (VARS[b] = VARS[b] || []).push(k);
    VARS[b === k ? k + '#1' : k] = [k];
  });

  const vfile = k => k.slice(0, k.indexOf('.'));
  const vdisp = k => (VC[k] && VC[k][3]) || '';

  function vload(f) {
    return (
      VF[f] ||
      (VF[f] = fetch('voice/' + f + '.mp3?v=' + (window.VOICE_V || '1'))
        .then(r => {
          if (!r.ok) throw 0;
          return r.arrayBuffer();
        })
        .catch(() => {
          delete VF[f];
          return null;
        }))
    );
  }

  function vbuf(k) {
    let p = VB.get(k);
    if (p) {
      VB.delete(k);
      VB.set(k, p);
      return p;
    }
    const m = VC[k];
    if (!m) return Promise.resolve(null);
    p = vload(vfile(k))
      .then(a =>
        a && AC
          ? new Promise((ok, no) => {
              const q = AC.decodeAudioData(a.slice(m[0], m[0] + m[1]), ok, no);
              if (q && q.catch) q.catch(() => {});
            })
          : null
      )
      .catch(() => null)
      .then(b => {
        if (!b) VB.delete(k);
        return b;
      });
    VB.set(k, p);
    if (VB.size > 48) VB.delete(VB.keys().next().value);
    return p;
  }

  // 同じ場面のバリエーションがあるときは前回と違うものを優先
  function vpick(id) {
    const a = VARS[id];
    if (!a) {
      VMISS.push(id);
      return null;
    }
    if (a.length < 2) return a[0];
    let k;
    do k = pick(a);
    while (k === VLAST[id]);
    VLAST[id] = k;
    return k;
  }

  let vq = [];
  let vNow = null;
  const vready = () => SV.voice && AC && AC.state === 'running';

  function voiceLeft() {
    if (!vready()) return 0;
    let s = 0;
    if (vNow) s += vNow.src ? Math.max(0, vNow.end - AC.currentTime) : VC[vNow.k][2];
    for (const k of vq) s += VC[k][2] + 0.05;
    return s;
  }

  function vstop() {
    const n = vNow;
    vNow = null;
    if (n && n.src) {
      try {
        n.src.onended = null;
        n.src.stop();
      } catch (e) {}
    }
  }

  function hush() {
    vq.length = 0;
    vstop();
    duck(false);
  }

  function duck(on) {
    if (BGG && AC) {
      try {
        BGG.gain.setTargetAtTime(on ? 0.32 : 1, AC.currentTime, on ? 0.05 : 0.35);
      } catch (e) {}
    }
  }

  function vnext() {
    if (vNow) return;
    const k = vq.shift();
    if (!k) {
      duck(false);
      return;
    }
    const me = (vNow = { k, src: null, end: 0 });
    const skip = () => {
      if (vNow === me) {
        vNow = null;
        vnext();
      }
    };
    // 回線が遅い環境でも初回ロードが間に合うよう 4 秒待機
    setTimeout(() => {
      if (!me.src) skip();
    }, 4000);
    vbuf(k).then(b => {
      if (vNow !== me) return;
      if (!b) {
        skip();
        return;
      }
      const s = AC.createBufferSource();
      s.buffer = b;
      s.connect(VG);
      s.onended = skip;
      me.src = s;
      me.end = AC.currentTime + b.duration;
      s.start();
      duck(true);
      if (SG.DEBUG) VLOG.push(k);
    });
  }

  function vo(id, o) {
    o = o || {};
    const k = vpick(id);
    if (!k || !vready()) return 0;
    if (o.now) hush();
    else if (vfile(k) === 'z' && !o.q) {
      vq = vq.filter(x => vfile(x) !== 'z');
      if (vNow && vfile(vNow.k) === 'z') vstop();
    } else if (vq.length > 3) {
      vq.shift();
    }
    vq.push(k);
    vnext();
    return voiceLeft();
  }

  function voPlus(id, vol, delay) {
    const k = vpick(id);
    if (!k || !vready()) return;
    vbuf(k).then(b => {
      if (!b) return;
      try {
        const s = AC.createBufferSource();
        const g = AC.createGain();
        s.buffer = b;
        g.gain.value = vol || 0.5;
        s.connect(g);
        g.connect(VG);
        s.start(AC.currentTime + (delay || 0));
        if (SG.DEBUG) VLOG.push(k);
      } catch (e) {}
    });
  }

  const vwait = max => {
    const s = Math.min(max === undefined ? 3 : max, voiceLeft());
    return s > 0.05 ? SG.wait(s / SG.FAST) : Promise.resolve();
  };

  function preloadVoices() {
    const files = [
      'z', 'ken', 'minami', 'papa', 'mama', 'senpai',
      'obake', 'housou', 'shokuin', 'tE', 'tB', 'kocho',
      'kidA', 'kidB', 'kidC', 'kidD',
    ];
    files.reduce((p, f) => p.then(() => vload(f)), Promise.resolve());
  }

  /* ---------- 公開 ---------- */
  Object.assign(SG, {
    audioOn,
    SFX,
    bgmOn,
    bgmOff,
    VC,
    VARS,
    VLOG,
    VMISS,
    vload,
    vbuf,
    vpick,
    vdisp,
    vready,
    voiceLeft,
    hush,
    vo,
    voPlus,
    vwait,
    preloadVoices,
  });
})();
