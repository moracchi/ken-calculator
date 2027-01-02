/* =====================================================================
   world.js — Three.js 初期化・校舎3Dモデル・すいそう・ポスト・盤面・サイコロ
   ===================================================================== */
(function () {
  'use strict';

  const SG = window.SG;
  const { $, rand, randi, pick, lerp, rrect, rainbowFill, FONT, EMO, TT, GO_T, RE_T, PRIME, tween, after, eOut, FAST, SFX, vo } = SG;

  if (!window.THREE) {
    SG.NO_THREE = true;
    $('title').classList.remove('on');
    $('err').classList.add('on');
    return;
  }

  const V3 = (SG.V3 = THREE.Vector3);
  const tv = (SG.tv = new V3());
  const tv2 = (SG.tv2 = new V3());

  /* ---------- レンダラー・シーン・カメラ ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: false, powerPreference: 'high-performance' });
  SG.PR = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(SG.PR);

  const scene = new THREE.Scene();
  const BGC = 0xbfe6ff;
  scene.background = new THREE.Color(BGC);
  scene.fog = new THREE.Fog(BGC, 36, 100);

  const camera = new THREE.PerspectiveCamera(66, 1, 0.05, 150);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a68a, 0.85));
  const sun = new THREE.DirectionalLight(0xfff4e0, 0.5);
  sun.position.set(6, 8, 2);
  scene.add(sun);

  const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });

  /* ---------- ボクセル結合ビルダー ---------- */
  class GB {
    constructor() {
      this.p = [];
      this.n = [];
      this.c = [];
      this.i = [];
      this.v = 0;
      this._c = new THREE.Color();
    }
    box(x, y, z, w, h, d, col, j) {
      const c = this._c.set(col);
      let r = c.r, g = c.g, b = c.b;
      const jj = j === undefined ? 0.04 : j;
      if (jj) {
        const f = 1 + (Math.random() * 2 - 1) * jj;
        r = Math.min(1, r * f);
        g = Math.min(1, g * f);
        b = Math.min(1, b * f);
      }
      const X = w / 2, Y = h / 2, Z = d / 2;
      const F = [
        [1, 0, 0, [X, -Y, Z], [X, -Y, -Z], [X, Y, -Z], [X, Y, Z]],
        [-1, 0, 0, [-X, -Y, -Z], [-X, -Y, Z], [-X, Y, Z], [-X, Y, -Z]],
        [0, 1, 0, [-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z]],
        [0, -1, 0, [-X, -Y, -Z], [X, -Y, -Z], [X, -Y, Z], [-X, -Y, Z]],
        [0, 0, 1, [-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z]],
        [0, 0, -1, [X, -Y, -Z], [-X, -Y, -Z], [-X, Y, -Z], [X, Y, -Z]],
      ];
      for (const f of F) {
        for (let k = 3; k < 7; k++) {
          const q = f[k];
          this.p.push(x + q[0], y + q[1], z + q[2]);
          this.n.push(f[0], f[1], f[2]);
          this.c.push(r, g, b);
        }
        const o = this.v;
        this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
        this.v += 4;
      }
      return this;
    }
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setIndex(this.i);
      g.computeBoundingSphere();
      return g;
    }
  }

  /* ---------- Canvas テクスチャ生成 ---------- */
  function texCanvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }

  function fitText(g, text, maxW, size, weight) {
    let fs = size;
    g.font = `${weight || 800} ${fs}px ${FONT}`;
    while (g.measureText(text).width > maxW && fs > 14) {
      fs -= 2;
      g.font = `${weight || 800} ${fs}px ${FONT}`;
    }
    return fs;
  }

  function textPlane(tex, w, h) {
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  }

  /* ---------- 校舎のレイアウト定数 ---------- */
  const W = 4, HW = 2, H = 3, WT = 0.25, DW = 1.5, DH = 2.05;
  const Z0 = 1.5, ZEND = -160, POST_X = 0.8, POST_Z = -157.6, ENDX = -0.9;
  const CLASS_DOOR = -5;
  const CR = { x0: -9.25, x1: -HW - WT, z0: -9.8, z1: 1.2 };
  const SR = { x0: -6, x1: 4, z0: ZEND - 8, z1: ZEND - 0.2 };
  const SP = { z0: -146, z1: -149, x0: -12, zc: -147.5 };
  const AQ = { x0: -7, x1: -5, zb: -148.9, zf: -148.38, y0: 0.8, y1: 1.32, top: 0.74, xc: -6, zc: -148.64 };

  const ROOMS = [
    { id: 'ni1', name: '2ねん1くみ', z0: 1.5, z1: -10, doors: [-5] },
    { id: 'smile', name: 'スマイルルーム', z0: -10, z1: -23, doors: [-16.5] },
    { id: 'play', name: 'プレイルーム', z0: -23, z1: -49, doors: [-28.5, -43.5] },
    { id: 'k7', name: '7くみ', z0: -49, z1: -75, doors: [-54.5, -69.5] },
    { id: 'junbi', name: '7くみ じゅんびしつ', z0: -75, z1: -87, doors: [-81] },
    { id: 'suzu', name: 'すずのま', z0: -87, z1: -101, doors: [-94] },
    { id: 'souko', name: 'Aそうこ', z0: -101, z1: -113, doors: [-107] },
    { id: 'kocho', name: 'こうちょうしつ', z0: -113, z1: -127, doors: [-120] },
    { id: 'jimu', name: 'じむしつ', z0: -127, z1: -145, doors: [-134] },
  ];
  const DOORZ = [];
  ROOMS.forEach(r => r.doors.forEach(z => DOORZ.push(z)));

  const C = {
    wall: 0xf4ecd8, wain: 0xe0cfa8, base: 0x8a6a4a, frame: 0x8a5a2c,
    door: 0xc89a62, glass: 0xbfe3f2, niW: 0xe2d4b6, niF: 0xa98760,
    pillar: 0xeadfc6, sill: 0xd8b98a, mull: 0xe6e6e6, cork: 0xc49a6c,
  };
  const PANELS = [-19.5, -46, -78, -110, -141];
  const GRAY_Z = -23;
  const CLASS_DESKS = [];
  const STAFF_SEATS = [];

  /* ---------- 共通テクスチャ・マテリアル ---------- */
  const woodTex = texCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#cfa46e';
    g.fillRect(0, 0, w, h);
    const cs = ['#d4aa74', '#c99d66', '#d8b07c', '#c7996a'];
    for (let i = 0; i < 4; i++) {
      g.fillStyle = cs[i];
      g.fillRect(i * 64 + 1, 0, 62, h);
      g.fillStyle = 'rgba(120,75,35,.35)';
      g.fillRect(i * 64 + 1, (i % 2) * 128 + 40, 62, 3);
    }
    g.fillStyle = 'rgba(120,75,35,.45)';
    for (let i = 0; i <= 4; i++) g.fillRect(i * 64 - 1, 0, 2, h);
  });
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;

  const grayTex = texCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#9fa5ad';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? '#a9aeb5' : '#b2b7bd';
        g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
      }
    }
    g.strokeStyle = '#8f959d';
    g.lineWidth = 3;
    g.strokeRect(0, 0, w, h);
    g.beginPath();
    g.moveTo(128, 0); g.lineTo(128, 256);
    g.moveTo(0, 128); g.lineTo(256, 128);
    g.stroke();
  });
  grayTex.wrapS = grayTex.wrapT = THREE.RepeatWrapping;

  const skyTex = texCanvas(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#78bff7');
    gr.addColorStop(0.7, '#d4eeff');
    gr.addColorStop(1, '#e8f6ff');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    [[50, 46], [290, 78], [420, 34]].forEach(([x, y]) => {
      for (let i = 0; i < 5; i++) g.fillRect(x + i * 14, y + (i % 2) * 6, 30, 18);
    });
    for (let x = 0; x < w; x += 40) {
      const th = 58 + ((x * 37) % 34);
      g.fillStyle = '#5aa469'; g.fillRect(x + 3, h - th, 34, th - 30);
      g.fillStyle = '#4a8c58'; g.fillRect(x + 10, h - th + 12, 20, th - 44);
      g.fillStyle = '#8a5a2c'; g.fillRect(x + 17, h - 34, 6, 14);
    }
    g.fillStyle = '#c9b48a';
    g.fillRect(0, h - 22, w, 22);
  });
  skyTex.wrapS = THREE.RepeatWrapping;

  function windowSky(len) {
    const t = skyTex.clone();
    t.needsUpdate = true;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(len / 8, 1);
    return t;
  }

  function signTex(text) {
    return texCanvas(512, 128, (g, w, h) => {
      g.fillStyle = '#fffdf4';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2f5d4a';
      g.lineWidth = 12;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#2b2b2b';
      fitText(g, text, w - 60, 76);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 4);
    });
  }

  function posterTex(kind) {
    return texCanvas(256, 352, (g, w, h) => {
      const bg = { walk: '#fff7d6', aisatsu: '#ffe3ec', tearai: '#e3f4ff' }[kind];
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = { walk: '#e2483d', aisatsu: '#ff8fab', tearai: '#4fb0e8' }[kind];
      g.lineWidth = 12;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 42px ${FONT}`;
      const L = { walk: ['ろうかは', 'あるこう'], aisatsu: ['えがおで', 'あいさつ'], tearai: ['てを', 'あらおう'] }[kind];
      g.fillStyle = kind === 'walk' ? '#e2483d' : '#3b2a1a';
      g.fillText(L[0], w / 2, 62);
      g.fillText(L[1], w / 2, 112);
      g.lineCap = 'round';
      g.lineWidth = 9;
      g.strokeStyle = '#3b2a1a';
      if (kind === 'walk') {
        g.beginPath(); g.arc(128, 178, 22, 0, 7); g.stroke();
        g.beginPath();
        g.moveTo(128, 200); g.lineTo(128, 258);
        g.moveTo(128, 258); g.lineTo(108, 312);
        g.moveTo(128, 258); g.lineTo(150, 310);
        g.moveTo(128, 218); g.lineTo(102, 246);
        g.moveTo(128, 218); g.lineTo(156, 240);
        g.stroke();
        g.fillStyle = '#7bd389'; g.font = `800 40px ${FONT}`; g.fillText('◎', 200, 300);
      } else if (kind === 'aisatsu') {
        g.fillStyle = '#ffd166'; g.beginPath(); g.arc(128, 232, 62, 0, 7); g.fill();
        g.fillStyle = '#3b2a1a'; g.fillRect(104, 212, 12, 20); g.fillRect(140, 212, 12, 20);
        g.beginPath(); g.arc(128, 240, 30, 0.2, Math.PI - 0.2); g.stroke();
      } else {
        g.fillStyle = '#7ab8ff';
        for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(70 + i * 30, 200 + (i % 2) * 40, 14, 0, 7); g.fill(); }
        g.fillStyle = '#fff'; g.fillRect(90, 262, 76, 40); g.strokeRect(90, 262, 76, 40);
      }
    });
  }

  const postLabelTex = texCanvas(256, 64, (g, w, h) => {
    g.fillStyle = '#c8322b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    fitText(g, 'てがみポスト', w - 20, 40);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('てがみポスト', w / 2, h / 2 + 2);
  });

  const cautionTex = texCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#ffd23f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#3b2a1a';
    g.font = `800 30px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('すべるよ', 64, 40);
    g.font = `900 54px ${FONT}`;
    g.fillText('！', 64, 92);
  });

  const excTex = texCanvas(128, 128, g => {
    g.fillStyle = '#ffe066';
    g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill();
    g.lineWidth = 9; g.strokeStyle = '#e2483d'; g.stroke();
    g.fillStyle = '#e2483d'; g.font = `900 84px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('！', 64, 70);
  });
  const EXC_MAT = new THREE.SpriteMaterial({ map: excTex });

  const shadowTex = texCanvas(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,.32)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  });
  const SHADOW_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const SHADOW_MAT = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });

  function emojiTex(e, sz) {
    return texCanvas(sz || 128, sz || 128, (g, w, h) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `${Math.round(w * 0.78)}px ${EMO}`;
      g.fillText(e, w / 2, h / 2 + w * 0.06);
    });
  }
  const EMOJI_MAT = {};
  function emojiMat(e) {
    return EMOJI_MAT[e] || (EMOJI_MAT[e] = new THREE.SpriteMaterial({ map: emojiTex(e), transparent: true, depthWrite: false }));
  }

  /* ---------- 小物ジオメトリ（使用するものだけ厳選） ---------- */
  const STAR_GEO = (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.085 : 0.19;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i ? s.lineTo(x, y) : s.moveTo(x, y);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false });
    g.center();
    return g;
  })();

  const BALL_GEO = new THREE.IcosahedronGeometry(0.22, 1);
  BALL_GEO.computeVertexNormals();
  const BALL_MATS = [0xe2483d, 0x4f8fe8, 0xffc93c].map(c => new THREE.MeshLambertMaterial({ color: c }));

  const PLANE_GEO = (() => {
    const g = new GB();
    g.box(0, 0, 0, 0.05, 0.04, 0.36, 0xffffff, 0);
    g.box(-0.1, 0.01, -0.03, 0.16, 0.012, 0.24, 0xf4f4f4, 0);
    g.box(0.1, 0.01, -0.03, 0.16, 0.012, 0.24, 0xf4f4f4, 0);
    g.box(-0.17, 0.015, -0.08, 0.04, 0.012, 0.12, 0xffffff, 0);
    g.box(0.17, 0.015, -0.08, 0.04, 0.012, 0.12, 0xffffff, 0);
    return g.geo();
  })();

  const CART_GEO = (() => {
    const g = new GB();
    g.box(0, 0.16, 0, 0.7, 0.08, 1, 0x5b7aa0);
    [[-0.28, -0.42], [0.28, -0.42], [-0.28, 0.42], [0.28, 0.42]].forEach(([x, z]) => g.box(x, 0.06, z, 0.1, 0.12, 0.1, 0x333333, 0));
    g.box(0, 0.34, 0.12, 0.45, 0.28, 0.5, 0xc8955a);
    g.box(0.227, 0.34, 0.12, 0.005, 0.04, 0.5, 0xa87a45, 0);
    g.box(0.02, 0.55, 0.08, 0.3, 0.14, 0.3, 0xd8a868);
    g.box(-0.12, 0.3, 0.38, 0.2, 0.2, 0.2, 0x7bd389);
    g.box(0, 0.46, -0.48, 0.62, 0.62, 0.04, 0x8a9ab0);
    g.box(0, 0.79, -0.48, 0.66, 0.05, 0.07, 0x6a7a90);
    return g.geo();
  })();

  const CAUTION_GEO = (() => {
    const g = new GB();
    g.box(0, 0.36, 0, 0.44, 0.62, 0.04, 0xffd23f);
    g.box(-0.2, 0.03, 0, 0.06, 0.06, 0.3, 0xe0b020);
    g.box(0.2, 0.03, 0, 0.06, 0.06, 0.3, 0xe0b020);
    return g.geo();
  })();
  const CAUTION_PLANE = new THREE.PlaneGeometry(0.36, 0.36);
  const CAUTION_TMAT = new THREE.MeshBasicMaterial({ map: cautionTex });
  const WET_MAT = new THREE.MeshLambertMaterial({ color: 0x8fcfff, transparent: true, opacity: 0.5, depthWrite: false });
  const WET_GEO = new THREE.PlaneGeometry(1.6, 1.3).rotateX(-Math.PI / 2);

  // ver 4.0 新ギミック用ボクセルジオメトリ（宝箱・ロケット・虹の羽）
  const CHEST_GEO = (() => {
    const g = new GB();
    g.box(0, 0.22, 0, 0.72, 0.44, 0.48, 0x9c5a2b);
    g.box(0, 0.5, 0, 0.74, 0.16, 0.5, 0xb86d35);
    g.box(0, 0.44, 0, 0.76, 0.05, 0.52, 0xffd23f, 0);
    g.box(0, 0.38, 0.255, 0.14, 0.14, 0.04, 0xffd23f, 0);
    g.box(0, 0.38, 0.275, 0.05, 0.06, 0.02, 0x5a3a18, 0);
    [-0.24, 0.24].forEach(x => g.box(x, 0.32, 0, 0.06, 0.54, 0.52, 0xf2bc2c, 0));
    return g.geo();
  })();

  const ROCKET_GEO = (() => {
    const g = new GB();
    // 胴体
    g.box(0, 0.46, 0, 0.36, 0.64, 0.36, 0xfdfcf5, 0);
    g.box(0, 0.62, 0, 0.38, 0.12, 0.38, 0xe2483d, 0);
    // 先端コーン
    g.box(0, 0.86, 0, 0.28, 0.18, 0.28, 0xe2483d, 0);
    g.box(0, 1.0, 0, 0.16, 0.14, 0.16, 0xff6b5b, 0);
    g.box(0, 1.1, 0, 0.07, 0.09, 0.07, 0xffe066, 0);
    // 丸窓
    g.box(0, 0.44, 0.185, 0.16, 0.16, 0.03, 0x4fb0e8, 0);
    g.box(0, 0.44, 0.175, 0.22, 0.22, 0.02, 0x8a9ab0, 0);
    // 3方向フィン
    [-1, 1].forEach(s => g.box(s * 0.24, 0.22, 0, 0.14, 0.3, 0.08, 0xe2483d, 0));
    g.box(0, 0.22, -0.24, 0.08, 0.3, 0.14, 0xe2483d, 0);
    // ノズル＆炎
    g.box(0, 0.1, 0, 0.22, 0.1, 0.22, 0x4a5568, 0);
    g.box(0, 0.02, 0, 0.16, 0.12, 0.16, 0xff9f1c, 0);
    return g.geo();
  })();

  const WING_GEO = (() => {
    const g = new GB();
    const cols = [0xff7b9c, 0xffb347, 0xffe066, 0x7bd389, 0x4fb0e8, 0xc39bff];
    [-1, 1].forEach(s => {
      cols.forEach((c, i) => {
        g.box(s * (0.24 + i * 0.11), 0.1 + i * 0.045, -0.14, 0.13, 0.26 - i * 0.025, 0.04, c, 0);
      });
    });
    return g.geo();
  })();

  /* ---------- 校舎3D構築 ---------- */
  function board(S, side, z, w, h) {
    const s = side === 'L' ? 1 : -1;
    const x = side === 'L' ? -HW + 0.03 : HW - 0.11;
    S.box(x, 1.6, z, 0.04, h + 0.08, w + 0.08, C.frame);
    S.box(x + 0.02 * s, 1.6, z, 0.02, h, w, C.cork);
    const cols = [0xffffff, 0xffd6e0, 0xfff1a8, 0xd0f0c0, 0xcfe3ff, 0xffe0b8];
    const ink = [0xff7b6b, 0x7bd389, 0x7ab8ff, 0xffb347, 0xc39bff];
    const n = Math.max(2, Math.floor(w / 0.42));
    for (let i = 0; i < n; i++) {
      const pz = z - w / 2 + 0.24 + (i * (w - 0.48)) / (n - 1);
      const py = 1.6 + (i % 2 ? 0.2 : -0.16);
      S.box(x + 0.035 * s, py, pz, 0.012, 0.38, 0.3, pick(cols));
      S.box(x + 0.042 * s, py + 0.04, pz, 0.008, 0.14, 0.17, pick(ink));
      S.box(x + 0.042 * s, py - 0.1, pz, 0.008, 0.03, 0.2, 0x8a8a8a, 0);
    }
  }

  function segL(S, z1, z2) {
    const len = z1 - z2;
    if (len < 0.01) return;
    const zm = (z1 + z2) / 2;
    S.box(-HW - WT / 2, H / 2, zm, WT, H, len, C.wall);
    S.box(-HW + 0.01, 0.5, zm, 0.02, 1, len, C.wain);
    S.box(-HW + 0.02, 1.01, zm, 0.04, 0.03, len, C.sill);
    S.box(-HW + 0.015, 0.06, zm, 0.03, 0.12, len, C.base);
    if (len > 4.5) board(S, 'L', zm, Math.min(2.4, len - 2.2), 1);
  }

  function doorWay(S, dz, full) {
    const a = dz + DW / 2, b = dz - DW / 2, nd = 1.4, nx = -HW - WT - nd / 2;
    S.box(-HW - WT / 2, (DH + H) / 2, dz, WT, H - DH, DW, C.wall);
    S.box(-HW + 0.03, DH + 0.06, dz, 0.06, 0.12, DW + 0.14, C.frame);
    S.box(-HW + 0.03, DH / 2, a + 0.04, 0.06, DH, 0.08, C.frame);
    S.box(-HW + 0.03, DH / 2, b - 0.04, 0.06, DH, 0.08, C.frame);
    S.box(-HW - WT / 2, 0.006, dz, WT + 0.02, 0.012, DW, 0x9a7a55);
    if (full) return;
    S.box(nx, -0.01, dz, nd, 0.02, DW + 0.5, C.niF);
    S.box(nx - nd / 2 - 0.05, H / 2, dz, 0.1, H, DW + 0.7, C.niW);
    S.box(nx, H / 2, a + 0.3, nd + 0.1, H, 0.1, C.niW);
    S.box(nx, H / 2, b - 0.3, nd + 0.1, H, 0.1, C.niW);
    S.box(nx - nd / 2 + 0.24, 0.6, dz - 0.48, 0.36, 1.2, 0.5, 0xb08860);
    S.box(nx - nd / 2 + 0.24, 0.9, dz - 0.48, 0.38, 0.03, 0.46, 0x8a6a4a);
    S.box(nx - nd / 2 + 0.22, 1.05, dz - 0.6, 0.2, 0.26, 0.08, pick([0xff7b6b, 0x7ab8ff, 0x7bd389]));
    S.box(nx + 0.15, 0.36, dz + 0.45, 0.5, 0.04, 0.42, 0xd8b07a);
    S.box(nx + 0.15, 0.18, dz + 0.45, 0.06, 0.36, 0.06, 0x777777);
  }

  function plate(S, name, z) {
    S.box(-HW + 0.5, 2.6, z, 1.02, 0.3, 0.05, 0x8a5a2c, 0);
    S.box(-HW + 0.02, 2.6, z, 0.04, 0.12, 0.06, 0x666666, 0);
    const t = signTex(name);
    const a = textPlane(t, 0.96, 0.25);
    const b = textPlane(t, 0.96, 0.25);
    a.position.set(-HW + 0.5, 2.6, z + 0.027);
    b.position.set(-HW + 0.5, 2.6, z - 0.027);
    b.rotation.y = Math.PI;
    scene.add(a, b);
  }

  const PANEL_GEO = (() => {
    const g = new GB();
    g.box(0, 1, 0, 0.04, 2, 0.76, C.door);
    g.box(0, 1.42, 0, 0.05, 0.62, 0.54, C.glass, 0);
    g.box(0, 0.46, 0, 0.046, 0.5, 0.54, 0xb58852);
    g.box(0.03, 1, 0.3, 0.02, 0.14, 0.04, 0x555555, 0);
    g.box(-0.03, 1, 0.3, 0.02, 0.14, 0.04, 0x555555, 0);
    return g.geo();
  })();

  function makeDoor(z) {
    if (z === CLASS_DOOR) return;
    const a = new THREE.Mesh(PANEL_GEO, MAT);
    const b = new THREE.Mesh(PANEL_GEO, MAT);
    a.position.set(-HW - 0.08, 0, z + 0.375);
    b.position.set(-HW - 0.15, 0, z - 0.375);
    scene.add(a, b);
  }

  function sidePath(S, LG) {
    const { z0, z1, x0, zc } = SP;
    const x1 = -HW, len = x1 - x0, xm = (x0 + x1) / 2, w = z0 - z1;
    S.box(xm, -0.01, zc, len, 0.02, w, 0xb2b7bd);
    for (let x = x0 + 0.5; x < x1; x += 0.5) S.box(x, 0.001, zc, 0.012, 0.004, w, 0x9aa0a8, 0);
    S.box(x0 + 1.2, -0.004, zc, 2.4, 0.02, w, 0x8f8a80);
    S.box(-HW - WT / 2, 2.85, zc, WT, 0.3, w, C.wall);
    [[z0 + 0.1, z0 - 0.01, z0 - 0.015, z0 - 0.02], [z1 - 0.1, z1 + 0.01, z1 + 0.015, z1 + 0.02]].forEach(([wz, az, bz, rz]) => {
      S.box(xm, H / 2, wz, len, H, 0.2, C.wall);
      S.box(xm, 0.5, az, len, 1, 0.02, C.wain);
      S.box(xm, 0.06, bz, len, 0.12, 0.03, C.base);
      S.box(xm, 1.01, rz, len, 0.03, 0.04, C.sill);
    });
    const dw = 1.8;
    S.box(x0 - 0.1, H / 2, z0 - (w - dw) / 4, 0.2, H, (w - dw) / 2, C.wall);
    S.box(x0 - 0.1, H / 2, z1 + (w - dw) / 4, 0.2, H, (w - dw) / 2, C.wall);
    S.box(x0 - 0.1, (2.2 + H) / 2, zc, 0.2, H - 2.2, dw, C.wall);
    [[zc, 2.2, 0.06], [zc + dw / 2, 2.2, 0.06], [zc - dw / 2, 2.2, 0.06]].forEach(([z, h, t]) => S.box(x0 - 0.05, h / 2, z, 0.07, h, t, 0x9a9a9a, 0));
    const ok = new THREE.Mesh(new THREE.PlaneGeometry(dw, 2.2), new THREE.MeshBasicMaterial({ map: windowSky(dw) }));
    ok.rotation.y = Math.PI / 2; ok.position.set(x0 - 0.3, 1.1, zc); scene.add(ok);
    const gt = new THREE.Mesh(new THREE.PlaneGeometry(dw, 2.2), new THREE.MeshBasicMaterial({ color: 0xd6f2ff, transparent: true, opacity: 0.15, depthWrite: false }));
    gt.rotation.y = Math.PI / 2; gt.position.set(x0 - 0.06, 1.1, zc); scene.add(gt);
    S.box(x0 + 0.02, 2.55, zc, 0.04, 0.34, 1.9, 0x8a5a2c, 0);
    const pl = textPlane(signTex('せんせいの しょうこうぐち'), 1.84, 0.3);
    pl.rotation.y = Math.PI / 2; pl.position.set(x0 + 0.045, 2.55, zc); scene.add(pl);
    for (const [wz, s] of [[z0 - 0.22, -1], [z1 + 0.22, 1]]) {
      const bx = x0 + 1.7;
      S.box(bx, 0.8, wz, 2.2, 1.6, 0.42, 0xc8a070);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 6; c++) {
          const cx = bx - 1.1 + 0.2 + c * 0.36, cy = 0.2 + r * 0.38;
          S.box(cx, cy, wz + s * 0.2, 0.3, 0.3, 0.02, 0x5a4630, 0);
          if (Math.random() < 0.6) S.box(cx, cy - 0.08, wz + s * 0.19, 0.22, 0.08, 0.03, pick([0xffffff, 0x333333, 0x8a5a2c, 0x4f8fe8, 0xe2483d]), 0);
        }
      }
    }
    aquariumDesk(S, LG);
  }

  function aquariumDesk(S, LG) {
    const { x0, x1, zb, zf, y0, y1, xc, zc, top } = AQ;
    const w = x1 - x0, d = zf - zb, h = y1 - y0;
    const dz0 = SP.z1, dz1 = SP.z1 + 0.68, dzm = (dz0 + dz1) / 2, dl = x1 - x0 + 0.4;
    S.box(xc, top - 0.02, dzm, dl, 0.04, 0.68, 0xb08860);
    S.box(xc, top - 0.1, dzm, dl - 0.04, 0.12, 0.64, 0x9a7a55);
    [[x0 - 0.16, dz0 + 0.04], [x1 + 0.16, dz0 + 0.04], [x0 - 0.16, dz1 - 0.04], [x1 + 0.16, dz1 - 0.04]].forEach(([x, z]) =>
      S.box(x, (top - 0.04) / 2, z, 0.05, top - 0.04, 0.05, 0x8a6a4a)
    );
    S.box(xc, 0.14, dzm, dl - 0.1, 0.03, 0.58, 0x8a6a4a);
    S.box(x1 - 0.2, 0.22, dzm, 0.16, 0.13, 0.12, 0xffd166);
    S.box(xc, top + 0.03, zc, w + 0.05, 0.06, d + 0.05, 0x2a2a2a, 0);
    S.box(xc, y0 - 0.01, zc, w, 0.04, d, 0x1e3a4a, 0);
    S.box(xc, y0 + 0.03, zc, w - 0.01, 0.06, d - 0.01, 0xd8c08a);
    for (let i = 0; i < 18; i++) S.box(rand(x0 + 0.05, x1 - 0.05), y0 + 0.065, zc + rand(-d / 2 + 0.04, d / 2 - 0.04), 0.035, 0.015, 0.035, pick([0xffffff, 0xff9aa2, 0x9bd3ff, 0xc9b07a, 0x8a8a8a]), 0);
    [[0.35, 0.1], [-0.15, 0.18], [-0.6, 0.08], [0.75, 0.15], [0.05, 0.1]].forEach(([o, dz]) => {
      const hh = rand(0.14, 0.3);
      S.box(xc + o, y0 + 0.06 + hh / 2, zb + dz, 0.05, hh, 0.035, 0x3fa34d);
      S.box(xc + o + 0.02, y0 + 0.06 + hh * 0.35, zb + dz + 0.03, 0.045, hh * 0.6, 0.035, 0x5cc26a);
    });
    S.box(xc - 0.35, y0 + 0.11, zc, 0.18, 0.1, 0.16, 0x8a8a8a);
    S.box(xc, (y0 + y1) / 2, zb + 0.012, w, h, 0.01, 0x2f7fa8, 0);
    S.box(xc, y1 + 0.025, zc, w + 0.05, 0.05, d + 0.05, 0x2a2a2a, 0);
    LG.box(xc, y1 - 0.005, zc, w * 0.7, 0.01, d * 0.6, 0xe8f7ff, 0);
    [[x0, zb], [x1, zb], [x0, zf], [x1, zf]].forEach(([x, z]) => S.box(x, (y0 + y1) / 2, z, 0.025, h, 0.025, 0x2a2a2a, 0));
    const wm = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, h - 0.07, d - 0.02), new THREE.MeshBasicMaterial({ color: 0x6fc3ef, transparent: true, opacity: 0.2, depthWrite: false }));
    wm.position.set(xc, y0 + (h - 0.07) / 2 + 0.005, zc); scene.add(wm);
    const gm = new THREE.MeshBasicMaterial({ color: 0xd6f2ff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
    const g1 = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); g1.position.set(xc, (y0 + y1) / 2, zf);
    const g2 = new THREE.Mesh(new THREE.PlaneGeometry(d, h), gm); g2.rotation.y = Math.PI / 2; g2.position.set(x0, (y0 + y1) / 2, zc);
    const g3 = g2.clone(); g3.position.x = x1; scene.add(g1, g2, g3);
    S.box(xc, top - 0.11, dz1 + 0.005, 0.5, 0.1, 0.01, 0xfffdf4, 0);
    const lb = textPlane(signTex('すいそう'), 0.46, 0.11); lb.position.set(xc, top - 0.11, dz1 + 0.012); scene.add(lb);
  }

  function scribTex(k) {
    return texCanvas(256, 160, g => {
      g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 7;
      if (k === 0) {
        g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(128, 92, 48, 0, 7);
        g.moveTo(88, 60); g.lineTo(96, 22); g.lineTo(118, 46);
        g.moveTo(168, 60); g.lineTo(160, 22); g.lineTo(138, 46); g.stroke();
        g.fillStyle = '#fff'; g.fillRect(106, 80, 10, 12); g.fillRect(140, 80, 10, 12);
        g.beginPath(); g.moveTo(118, 108); g.quadraticCurveTo(128, 118, 138, 108); g.stroke();
      } else if (k === 1) {
        g.strokeStyle = '#ffb3c7';
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.arc(128 + Math.cos(a) * 26, 70 + Math.sin(a) * 26, 18, 0, 7); g.stroke(); }
        g.strokeStyle = '#fff066'; g.beginPath(); g.arc(128, 70, 12, 0, 7); g.stroke();
        g.strokeStyle = '#a8f0a0'; g.beginPath(); g.moveTo(128, 96); g.lineTo(128, 150); g.stroke();
      } else if (k === 2) {
        g.fillStyle = '#ffffff'; g.font = `800 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('あいうえお', 128, 80);
      } else {
        g.strokeStyle = '#fff066'; g.beginPath();
        for (let i = 0; i < 11; i++) { const r = i % 2 ? 22 : 52, a = (i / 10) * Math.PI * 2 - Math.PI / 2; i ? g.lineTo(90 + Math.cos(a) * r, 82 + Math.sin(a) * r) : g.moveTo(90 + Math.cos(a) * r, 82 + Math.sin(a) * r); }
        g.stroke();
        g.fillStyle = '#ffb3c7'; g.font = `800 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('すき', 196, 86);
      }
    });
  }

  function classroomShell(S) {
    const { x0, x1, z0, z1 } = CR, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    S.box(xm, -0.01, zm, w, 0.02, d, 0xc49a62);
    S.box(xm, H / 2, z1 + 0.1, w + 0.4, H, 0.2, C.wall);
    S.box(xm, H / 2, z0 - 0.1, w + 0.4, H, 0.2, C.wall);
    S.box(xm, 0.5, z0 + 0.01, w, 1, 0.02, C.wain);
    S.box(x0 - 0.1, 0.425, zm, 0.2, 0.85, d, C.wain);
    S.box(x0 - 0.1, 2.775, zm, 0.2, 0.45, d, C.wall);
    S.box(x0 + 0.03, 0.87, zm, 0.12, 0.04, d, C.sill);
    S.box(x0 - 0.05, 1.72, zm, 0.04, 0.04, d, C.mull);
    for (let z = z1 - 0.75; z > z0; z -= 1.5) S.box(x0 - 0.05, 1.7, z, 0.05, 1.7, 0.05, C.mull);
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(d, 1.7), new THREE.MeshBasicMaterial({ map: windowSky(d) }));
    sk.rotation.y = Math.PI / 2; sk.position.set(x0 - 0.12, 1.7, zm); scene.add(sk);
    // こくばん
    S.box(-5.75, 1.55, z1 - 0.02, 3.9, 1.25, 0.04, 0x8a5a2c, 0);
    S.box(-5.75, 1.55, z1 - 0.045, 3.7, 1.1, 0.02, 0x2f5d4a, 0);
    S.box(-5.75, 0.96, z1 - 0.09, 3.7, 0.04, 0.12, 0x8a5a2c, 0);
    [-4.4, -5.3, -6.2, -7.1].forEach((x, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.44), new THREE.MeshBasicMaterial({ map: scribTex(k), transparent: true, depthWrite: false }));
      m.rotation.y = Math.PI; m.position.set(x, 1.58, z1 - 0.06); scene.add(m);
    });
    // うしろのたな
    S.box(-5.75, 0.5, z0 + 0.25, 5, 1, 0.4, 0xb08860);
    for (let i = 0; i < 9; i++) S.box(-7.75 + i * 0.5, 0.82, z0 + 0.25, 0.36, 0.3, 0.3, pick([0xff7b6b, 0x7ab8ff, 0x7bd389, 0xffd166, 0xc39bff, 0xff8fab]));
    // つくえといす
    for (const x of [-4, -5.75, -7.5]) {
      for (const z of [-4.5, -6.4, -8.3]) {
        S.box(x, 0.68, z, 0.62, 0.04, 0.46, 0xd8b07a);
        S.box(x, 0.4, z, 0.56, 0.12, 0.4, 0x9a7a55);
        [[-0.27, -0.19], [0.27, -0.19], [-0.27, 0.19], [0.27, 0.19]].forEach(([a, b]) => S.box(x + a, 0.33, z + b, 0.03, 0.66, 0.03, 0x777777, 0));
        S.box(x, 0.36, z - 0.45, 0.4, 0.04, 0.38, 0xc89a62);
        S.box(x, 0.62, z - 0.65, 0.4, 0.42, 0.04, 0xc89a62);
        [[-0.17, -0.3], [0.17, -0.3], [-0.17, -0.6], [0.17, -0.6]].forEach(([a, b]) => S.box(x + a, 0.18, z + b, 0.03, 0.36, 0.03, 0x777777, 0));
        CLASS_DESKS.push({ x, z });
      }
    }
    S.box(CR.x1 - 0.02, 1.6, -1.6, 0.03, 0.9, 2, 0xc49a6c);
  }

  function staffShell(S) {
    const { x0, x1, z0, z1 } = SR, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    S.box(xm, -0.01, zm, w, 0.02, d, 0xb4ab98);
    S.box(x0 - 0.1, H / 2, zm, 0.2, H, d + 0.4, C.wall);
    S.box(x1 + 0.1, H / 2, zm, 0.2, H, d + 0.4, C.wall);
    S.box((x0 - HW) / 2, H / 2, ZEND - 0.1, -HW - x0, H, 0.2, C.wall);
    S.box((HW + x1) / 2, H / 2, ZEND - 0.1, x1 - HW, H, 0.2, C.wall);
    S.box(xm, 0.425, z0 - 0.1, w, 0.85, 0.2, C.wain);
    S.box(xm, 2.775, z0 - 0.1, w, 0.45, 0.2, C.wall);
    S.box(xm, 0.87, z0 + 0.03, w, 0.04, 0.12, C.sill);
    S.box(xm, 1.72, z0 - 0.05, w, 0.04, 0.04, C.mull);
    for (let x = x0 + 0.75; x < x1; x += 1.5) S.box(x, 1.7, z0 - 0.05, 0.05, 1.7, 0.05, C.mull);
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.7), new THREE.MeshBasicMaterial({ map: windowSky(w) }));
    sk.position.set(xm, 1.7, z0 - 0.12); scene.add(sk);
    for (const x of [-3, -1.8, -0.6]) {
      for (const [z, cz, yaw] of [[-163.3, -162.6, Math.PI], [-163.95, -164.65, 0]]) {
        S.box(x, 0.72, z, 1, 0.04, 0.62, 0xd0d0d0);
        S.box(x, 0.36, z, 0.94, 0.7, 0.56, 0x9aa0a8);
        S.box(x + 0.25, 0.95, z + (yaw ? -0.18 : 0.18), 0.4, 0.28, 0.04, 0x333333, 0);
        S.box(x - 0.2, 0.75, z, 0.3, 0.02, 0.22, 0xffffff, 0);
        S.box(x, 0.46, cz, 0.44, 0.05, 0.42, 0x4a5a7a);
        S.box(x, 0.75, cz + (yaw ? 0.2 : -0.2), 0.44, 0.5, 0.05, 0x4a5a7a);
        S.box(x, 0.22, cz, 0.06, 0.44, 0.06, 0x555555, 0);
        STAFF_SEATS.push({ x, z, cz, yaw });
      }
    }
    S.box(x0 + 0.03, 1.6, ZEND - 4, 0.04, 1.1, 2.4, 0xffffff, 0);
    S.box(3.75, 1, ZEND - 2.6, 0.4, 2, 2.4, 0xa07850);
    S.box(3, 0.5, ZEND - 7.3, 0.9, 1, 0.7, 0xe8e8e8);
    S.box(-5.3, 0.4, ZEND - 7.2, 0.9, 0.8, 0.6, 0xb08860);
  }

  function buildWorld() {
    const S = new GB(), LG = new GB(), L = Z0 - ZEND, zm = (Z0 + ZEND) / 2;
    skyTex.repeat.set(L / 8, 1);
    const LA = Z0 - GRAY_Z, LB = GRAY_Z - ZEND;
    woodTex.repeat.set(W, LA / 2);
    grayTex.repeat.set(W, LB);
    const fa = new THREE.Mesh(new THREE.PlaneGeometry(W, LA), new THREE.MeshLambertMaterial({ map: woodTex }));
    fa.rotation.x = -Math.PI / 2; fa.position.set(0, 0, (Z0 + GRAY_Z) / 2); scene.add(fa);
    const fb = new THREE.Mesh(new THREE.PlaneGeometry(W, LB), new THREE.MeshLambertMaterial({ map: grayTex }));
    fb.rotation.x = -Math.PI / 2; fb.position.set(0, 0, (GRAY_Z + ZEND) / 2); scene.add(fb);
    S.box(0, 0.004, GRAY_Z, W, 0.008, 0.06, 0x8f8f8f, 0);

    const ops = DOORZ.slice().sort((a, b) => b - a);
    let zc = Z0;
    for (const dz of ops) {
      segL(S, zc, dz + DW / 2);
      doorWay(S, dz, dz === CLASS_DOOR);
      zc = dz - DW / 2;
    }
    segL(S, zc, SP.z0);
    sidePath(S, LG);
    segL(S, SP.z1, ZEND);
    ROOMS.forEach((r, i) => { if (i > 0) S.box(-HW + 0.06, H / 2, r.z0, 0.12, H, 0.3, C.pillar); });
    S.box(-HW + 0.06, H / 2, -145, 0.12, H, 0.3, C.pillar);
    ROOMS.forEach(r => plate(S, r.name, r.doors[0]));

    // 右の窓
    S.box(HW + WT / 2, 0.425, zm, WT, 0.85, L, C.wain);
    S.box(HW - 0.03, 0.87, zm, 0.14, 0.04, L, C.sill);
    S.box(HW + WT / 2, 2.775, zm, WT, 0.45, L, C.wall);
    S.box(HW + 0.1, 1.72, zm, 0.04, 0.04, L, C.mull);
    S.box(HW - 0.015, 0.06, zm, 0.03, 0.12, L, C.base);
    for (let z = Z0 - 0.75; z > ZEND; z -= 1.5) S.box(HW + 0.1, 1.7, z, 0.05, 1.7, 0.05, C.mull);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.7), new THREE.MeshBasicMaterial({ map: skyTex }));
    gl.rotation.y = -Math.PI / 2; gl.position.set(HW + 0.14, 1.7, zm); scene.add(gl);

    PANELS.forEach(z => {
      S.box(HW + 0.06, H / 2, z, 0.3, H, 2.4, C.wall);
      S.box(HW - 0.1, 0.5, z, 0.02, 1, 2.4, C.wain);
      board(S, 'R', z, 2, 1);
    });
    const PK = ['walk', 'aisatsu', 'walk', 'tearai', 'walk'], PT = {};
    let pi = 0;
    for (let z = Z0 - 6; z > ZEND + 3; z -= 9) {
      if (PANELS.some(p => Math.abs(p - z) < 2.6)) continue;
      S.box(HW + 0.05, H / 2, z, 0.3, H, 0.9, C.pillar);
      const k = PK[pi++ % PK.length];
      PT[k] = PT[k] || posterTex(k);
      const m = textPlane(PT[k], 0.62, 0.85);
      m.rotation.y = -Math.PI / 2; m.position.set(HW - 0.106, 1.62, z); scene.add(m);
    }

    // 後ろの壁・職員室入り口
    S.box(0, H / 2, Z0 + 0.1, W + 0.6, H, 0.2, C.wall);
    S.box(0, 0.5, Z0 - 0.01, W, 1, 0.02, C.wain);
    S.box(1.3, 1.15, Z0 - 0.07, 0.55, 0.75, 0.12, 0xd63c3c);
    S.box(1.3, 1.25, Z0 - 0.14, 0.3, 0.3, 0.02, 0xf0c040, 0);

    const lx0 = -HW, lx1 = ENDX - DW / 2, rx0 = ENDX + DW / 2, rx1 = HW;
    S.box((lx0 + lx1) / 2, H / 2, ZEND - 0.1, lx1 - lx0, H, 0.2, C.wall);
    S.box((rx0 + rx1) / 2, H / 2, ZEND - 0.1, rx1 - rx0, H, 0.2, C.wall);
    S.box(ENDX, (DH + H) / 2, ZEND - 0.1, DW, H - DH, 0.2, C.wall);
    S.box((lx0 + lx1) / 2, 0.5, ZEND + 0.01, lx1 - lx0, 1, 0.02, C.wain);
    S.box((rx0 + rx1) / 2, 0.5, ZEND + 0.01, rx1 - rx0, 1, 0.02, C.wain);
    S.box(ENDX, DH + 0.06, ZEND + 0.03, DW + 0.14, 0.12, 0.06, C.frame);
    S.box(ENDX - DW / 2 - 0.04, DH / 2, ZEND + 0.03, 0.08, DH, 0.06, C.frame);
    S.box(ENDX + DW / 2 + 0.04, DH / 2, ZEND + 0.03, 0.08, DH, 0.06, C.frame);
    classroomShell(S);
    staffShell(S);
    S.box(ENDX, 2.45, ZEND + 0.02, 1.3, 0.34, 0.04, 0x8a5a2c, 0);
    const et = textPlane(signTex('しょくいんしつ'), 1.24, 0.3);
    et.position.set(ENDX, 2.45, ZEND + 0.045); scene.add(et);
    S.box(1.55, 0.55, ZEND + 0.35, 0.6, 1.1, 0.5, 0xc0c0c0);
    S.box(1.55, 1.12, ZEND + 0.35, 0.62, 0.05, 0.52, 0x9a9a9a);

    scene.add(new THREE.Mesh(S.geo(), MAT));
    scene.add(new THREE.Mesh(LG.geo(), new THREE.MeshBasicMaterial({ vertexColors: true })));
    DOORZ.forEach(makeDoor);
  }

  /* ---------- ポスト・手紙 ---------- */
  const post = new THREE.Group();
  post.position.set(POST_X, 0, POST_Z);
  const glowMat = new THREE.SpriteMaterial({
    map: texCanvas(128, 128, g => {
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.35, 'rgba(255,255,255,.55)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    }),
    transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Sprite(glowMat);
  const raysMat = new THREE.SpriteMaterial({
    map: texCanvas(256, 256, g => {
      g.translate(128, 128);
      for (let i = 0; i < 14; i++) {
        g.rotate((Math.PI * 2) / 14);
        const gr = g.createLinearGradient(0, 0, 0, -128);
        gr.addColorStop(0, 'rgba(255,255,255,.95)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(-14, -128); g.lineTo(14, -128); g.closePath(); g.fill();
      }
    }),
    transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const rays = new THREE.Sprite(raysMat);
  const postDoor = new THREE.Group();
  let postEnv = null;

  function envGeo(kind) {
    const g = new GB();
    if (kind === 'r') {
      [0xff7b9c, 0xffb347, 0xffe066, 0x7bd389, 0x7ab8ff, 0xc39bff].forEach((c, i) => g.box(0, -0.11 + 0.0183 + i * 0.0367, 0, 0.34, 0.0367, 0.012, c, 0));
    } else {
      g.box(0, 0, 0, 0.34, 0.22, 0.012, kind === 'g' ? 0xffd23f : 0xffffff, 0);
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      g.box(-0.17 + t * 0.17, 0.105 - t * 0.09, 0.007, 0.03, 0.012, 0.004, 0xb8a07a, 0);
      g.box(0.17 - t * 0.17, 0.105 - t * 0.09, 0.007, 0.03, 0.012, 0.004, 0xb8a07a, 0);
    }
    g.box(0, 0.015, 0.009, 0.05, 0.05, 0.004, 0xe2483d, 0);
    return g.geo();
  }
  const ENV_GEO = { n: envGeo('n'), g: envGeo('g'), r: envGeo('r') };

  function buildPost() {
    const g = new GB();
    g.box(0, 0.05, 0, 0.62, 0.1, 0.52, 0x5a2a24);
    g.box(0, 0.62, 0, 0.55, 1.04, 0.45, 0xd8392f);
    g.box(0, 1.18, 0, 0.63, 0.1, 0.53, 0xc8322b);
    g.box(0, 1.27, 0, 0.52, 0.08, 0.42, 0xd8392f);
    g.box(0, 1.33, 0, 0.38, 0.05, 0.3, 0xd8392f);
    g.box(0, 1.04, 0.226, 0.34, 0.045, 0.02, 0x2a1a1a, 0);
    g.box(0, 0.55, 0.227, 0.46, 0.5, 0.004, 0x1c1414, 0);
    post.add(new THREE.Mesh(g.geo(), MAT));
    const lab = textPlane(postLabelTex, 0.44, 0.11);
    lab.position.set(0, 0.9, 0.228); post.add(lab);
    const dg = new GB();
    dg.box(0.23, 0, 0.015, 0.46, 0.5, 0.03, 0xe04a3f);
    dg.box(0.4, 0, 0.035, 0.04, 0.12, 0.02, 0xf0d050, 0);
    postDoor.add(new THREE.Mesh(dg.geo(), MAT));
    postDoor.position.set(-0.23, 0.55, 0.232);
    post.add(postDoor);
    postEnv = new THREE.Mesh(ENV_GEO.n, MAT);
    postEnv.position.set(0, 0.5, 0.236);
    postEnv.visible = false;
    post.add(postEnv);
    SG.postEnv = postEnv;
    const sh = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT);
    sh.position.y = 0.012;
    post.add(sh);
    glow.position.set(0.08, 0.55, 0.36); glow.scale.setScalar(0.2); post.add(glow);
    rays.position.set(0, 0.95, 0.55); rays.scale.setScalar(2.6); post.add(rays);
    scene.add(post);
  }

  /* ---------- 盤面（マス）と表彰台 ---------- */
  const TILES = [];
  function addT(x, z, type, o) {
    const t = Object.assign({ x, z, type, i: TILES.length, w: 1.7, d: 2.3, via: [] }, o || {});
    TILES.push(t);
    return t;
  }
  addT(-8.0, -2.6, 'start', { w: 2.2, d: 2.2 });
  addT(-3.1, -3.1, 'star', { w: 1.6, d: 1.8 });
  const NG = GO_T.length;
  GO_T.forEach((t, k) => addT(-0.95, -8 + (-149 + 8) * (k / (NG - 1)), t, k === 0 ? { via: [[-3.0, -4.7], [-2.1, -5.0], [-1.3, -5.9]] } : null));
  const POSTI = TILES.length;
  addT(0.55, -155.2, 'post', { w: 2.2, d: 2.2 });
  RE_T.forEach((t, k) => addT(1.0, -149 + (149 - 9) * (k / (NG - 1)), t));
  const GOALI = TILES.length;
  addT(-5.2, -1.1, 'goal', { w: 2.4, d: 2.4, via: [[0.4, -6.4], [-1.1, -5.0], [-2.2, -5.0], [-3.1, -4.4], [-4.0, -2.6]] });

  TILES.forEach((t, i) => {
    t.side = i <= 1 || i === GOALI ? 'room' : i < POSTI ? 'go' : i === POSTI ? 'post' : 'ret';
    if (i === 0) t.cd = new V3(1, 0, -0.12).normalize();
    else if (i === 1) t.cd = new V3(0.35, 0, -1).normalize();
    else if (i <= POSTI) t.cd = new V3(0, 0, -1);
    else if (i === GOALI) t.cd = new V3(-1, 0, 0);
    else t.cd = new V3(0, 0, 1);
    t.td = i === GOALI ? new V3(0, 0, 1) : t.cd;
  });

  // 1〜3位は表彰台、4〜5位は台の横で拍手ポジション
  const PODIUM = [
    { x: -5.2, h: 0.5, z: 0.62 },
    { x: -6.45, h: 0.34, z: 0.62 },
    { x: -3.95, h: 0.2, z: 0.62 },
    { x: -7.55, h: 0.0, z: 0.45 },
    { x: -2.95, h: 0.0, z: 0.45 },
  ];

  const ROOF_E = { smile: '😊', play: '🤸', k7: '📚', junbi: '📦', suzu: '🔔', souko: '🧹', kocho: '👑', jimu: '🖨️' };
  const ROOF_C = { smile: '#ffd6e0', play: '#d6f0ff', k7: '#fff1a8', junbi: '#e6dcff', suzu: '#ffe4c4', souko: '#dff5d6', kocho: '#f6d9ff', jimu: '#d9f2f0' };

  function roofTex(r) {
    const L = r.z0 - r.z1;
    return texCanvas(256, Math.round((256 * L) / 7.2), (g, w, h) => {
      g.fillStyle = ROOF_C[r.id];
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.35)';
      for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 0 : 16; x < w; x += 32) g.fillRect(x, y, 14, 14);
      g.strokeStyle = 'rgba(0,0,0,.12)';
      g.lineWidth = 8;
      g.strokeRect(4, 4, w - 8, h - 8);
      const draw = (cy, rot) => {
        g.save(); g.translate(w / 2, cy); g.rotate(rot);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `64px ${EMO}`; g.fillText(ROOF_E[r.id] || '🏫', 0, -34);
        g.fillStyle = '#3b2a1a'; fitText(g, r.name, w - 30, 40); g.fillText(r.name, 0, 30);
        g.restore();
      };
      if (h > 420) { draw(h * 0.27, 0); draw(h * 0.73, Math.PI); }
      else draw(h / 2, 0);
    });
  }

  function tileTex(t) {
    const T = TT[t.type], W2 = 200, H2 = Math.round((200 * t.d) / t.w);
    return texCanvas(W2, H2, (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      g.fillStyle = T.c === 'rainbow' ? rainbowFill(g, 0, 0, w, h) : T.c;
      rrect(g, 3, 3, w - 6, h - 6, 26); g.fill();
      g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.95)';
      rrect(g, 12, 12, w - 24, h - 24, 20); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const big = t.type === 'start' || t.type === 'goal' || t.type === 'post';
      g.font = `${big ? 96 : 92}px ${EMO}`; g.fillText(T.e, w / 2, h * 0.43);
      g.fillStyle = T.fg || '#3b2a1a'; fitText(g, T.l, w - 34, big ? 40 : 30); g.fillText(T.l, w / 2, h * 0.8);
      if (!big) {
        const pm = PRIME(t.i);
        if (pm) {
          g.fillStyle = '#ff9f1c'; rrect(g, 16, 14, 132, 46, 23); g.fill();
          g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
          g.fillStyle = '#fff'; g.font = `900 25px ${FONT}`; g.fillText('そすう', 100, 38);
        }
        g.fillStyle = pm ? '#c2410c' : '#3b2a1a';
        g.beginPath(); g.arc(pm ? 38 : 34, pm ? 37 : 34, pm ? 24 : 22, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.font = `900 24px ${FONT}`; g.fillText(String(t.i), pm ? 38 : 34, pm ? 39 : 36);
      }
    });
  }

  /* ---------- すいそうの魚（通常6匹＋イベント用きんのさかな） ---------- */
  const FISH_COL = [0xff7f2a, 0xff5a36, 0xffb703, 0xf4f4f4, 0x333333, 0xff8fab, 0x9aa5b1];
  function fishGeo(c) {
    const g = new GB();
    g.box(0, 0, 0, 0.05, 0.09, 0.17, c, 0);
    g.box(0, -0.03, 0.01, 0.052, 0.03, 0.12, 0xffe8cc, 0);
    g.box(0, 0, -0.12, 0.02, 0.1, 0.07, c, 0);
    g.box(0, 0.055, -0.01, 0.015, 0.03, 0.07, c, 0);
    [-1, 1].forEach(sd => g.box(sd * 0.027, 0.015, 0.055, 0.008, 0.025, 0.025, 0x111111, 0));
    return g.geo();
  }

  const FISH = [];
  let goldFish = null;
  SG.fishExcited = false;

  const SPR = [];
  function buildBoard() {
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(260, 280), new THREE.MeshLambertMaterial({ color: 0x9bd47a }));
    gr.rotation.x = -Math.PI / 2; gr.position.set(-4, -0.05, -80); scene.add(gr);
    const O = new GB();
    for (let z = 6; z > -176; z -= 7) {
      const pl = [[rand(5.5, 8), z + rand(-2, 2)], [rand(10, 14), z + rand(-3, 3)], [rand(-14, -11), z + rand(-3, 3)]];
      for (const [x, zz] of pl) {
        if (x < 0 && zz > -12 && zz < 4) continue;
        if (x < 0 && zz < -140) continue;
        const s = rand(0.8, 1.25);
        O.box(x, 0.5 * s, zz, 0.3 * s, 1 * s, 0.3 * s, 0x8a5a2c);
        O.box(x, 1.35 * s, zz, 1.4 * s, 1 * s, 1.4 * s, pick([0x5aa469, 0x4f9a5e, 0x67b36f]));
        O.box(x, 2.05 * s, zz, 0.9 * s, 0.6 * s, 0.9 * s, pick([0x6cbf72, 0x5aa469]));
      }
    }
    for (let z = 4; z > -170; z -= 3.2) O.box(rand(3, 4.4), 0.15, z, rand(0.4, 0.8), 0.3, rand(0.4, 0.8), pick([0xff8fab, 0xffe066, 0xffffff, 0xc39bff]), 0);

    ROOMS.forEach(r => {
      if (r.id === 'ni1') return;
      const L = r.z0 - r.z1, zm = (r.z0 + r.z1) / 2, x0 = -9.3, x1 = -2.3, xm = (x0 + x1) / 2, w = x1 - x0;
      O.box(xm, 1.5, zm, w, 3, L, 0xf4ecd8);
      O.box(xm, 3.03, zm, w + 0.06, 0.06, L + 0.06, 0xc9b48a);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, L - 0.2), new THREE.MeshBasicMaterial({ map: roofTex(r) }));
      m.rotation.x = -Math.PI / 2; m.position.set(xm, 3.07, zm); scene.add(m);
    });

    const B = new GB();
    TILES.forEach(t => {
      const col = new THREE.Color(TT[t.type].c === 'rainbow' ? '#c39bff' : TT[t.type].c).multiplyScalar(0.72);
      B.box(t.x, 0.05, t.z, t.w + 0.08, 0.1, t.d + 0.08, col.getHex(), 0);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(t.w, t.d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tileTex(t) }));
      m.rotation.y = Math.atan2(-t.td.x, -t.td.z); m.position.set(t.x, 0.106, t.z); scene.add(m);
      t.mesh = m;
      const T = TT[t.type];
      if (t.type === 'star') {
        const s = new THREE.Mesh(STAR_GEO, new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x664400 }));
        s.scale.setScalar(1.6); s.position.set(t.x, 2.3, t.z); scene.add(s);
        SPR.push({ o: s, y: 2.3, ph: rand(0, 6), spin: 1, t });
      } else if (!['blank', 'start', 'goal', 'post'].includes(t.type)) {
        const s = new THREE.Sprite(emojiMat(T.e));
        s.scale.set(0.85, 0.85, 0.85); s.position.set(t.x, 2.45, t.z); scene.add(s);
        SPR.push({ o: s, y: 2.45, ph: rand(0, 6), t });
      }
    });

    // あしあと
    const D = new GB();
    for (let i = 0; i < GOALI; i++) {
      const a = TILES[i], b = TILES[i + 1];
      const pts = [[a.x, a.z], ...b.via, [b.x, b.z]];
      const col = i < POSTI ? 0x7ab8ff : 0xff8fab;
      for (let k = 0; k < pts.length - 1; k++) {
        const [x0, z0] = pts[k], [x1, z1] = pts[k + 1], L = Math.hypot(x1 - x0, z1 - z0);
        for (let s = 0.5; s < L; s += 0.55) {
          const u = s / L, x = lerp(x0, x1, u), z = lerp(z0, z1, u);
          const inA = Math.abs(x - a.x) < a.w / 2 + 0.15 && Math.abs(z - a.z) < a.d / 2 + 0.15;
          const inB = Math.abs(x - b.x) < b.w / 2 + 0.15 && Math.abs(z - b.z) < b.d / 2 + 0.15;
          if (inA || inB) continue;
          D.box(x, 0.012, z, 0.18, 0.012, 0.18, col, 0);
        }
      }
    }
    scene.add(new THREE.Mesh(D.geo(), new THREE.MeshBasicMaterial({ vertexColors: true })));

    // 1〜3位の表彰台
    PODIUM.slice(0, 3).forEach((p, k) => {
      B.box(p.x, p.h / 2, p.z, 1.15, p.h, 0.85, [0xffd23f, 0xd8dde3, 0xe0a46a][k]);
      B.box(p.x, p.h + 0.01, p.z, 1.17, 0.03, 0.87, 0xffffff, 0);
      const t = texCanvas(128, 64, g => {
        g.fillStyle = '#fff'; g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(k + 1), 64, 34);
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
      m.position.set(p.x, p.h * 0.5, p.z - 0.43); m.rotation.y = Math.PI; scene.add(m);
    });

    scene.add(new THREE.Mesh(B.geo(), MAT));
    scene.add(new THREE.Mesh(O.geo(), MAT));

    // すいそうの魚
    FISH.length = 0;
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(fishGeo(pick(FISH_COL)), MAT);
      m.scale.setScalar(0.85);
      m.position.set(rand(AQ.x0 + 0.12, AQ.x1 - 0.12), rand(AQ.y0 + 0.12, AQ.y1 - 0.12), rand(AQ.zb + 0.08, AQ.zf - 0.07));
      scene.add(m);
      FISH.push({ m, t: m.position.clone(), sp: rand(0.16, 0.26) });
    }
    // きんのさかな（すいそう大当たり用）
    goldFish = new THREE.Mesh(fishGeo(0xffd23f), new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x885500 }));
    goldFish.scale.setScalar(1.35);
    goldFish.position.set(AQ.xc, AQ.y0 + 0.25, AQ.zc);
    goldFish.visible = false;
    scene.add(goldFish);
    SG.goldFish = goldFish;
  }

  function updFish(dt) {
    const boost = SG.fishExcited ? 3.2 : 1;
    for (const f of FISH) {
      const p = f.m.position;
      const d = tv.copy(f.t).sub(p);
      const L = d.length();
      if (L < 0.04) {
        if (SG.fishExcited) {
          // エサやり中は水面中央に元気に集まる！
          f.t.set(AQ.xc + rand(-0.45, 0.45), AQ.y1 - rand(0.08, 0.16), AQ.zc + rand(-0.1, 0.1));
        } else {
          f.t.set(rand(AQ.x0 + 0.12, AQ.x1 - 0.12), rand(AQ.y0 + 0.12, AQ.y1 - 0.12), rand(AQ.zb + 0.08, AQ.zf - 0.07));
        }
      } else {
        p.addScaledVector(d, Math.min(f.sp * boost * dt, L) / L);
        f.m.rotation.y = Math.atan2(d.x, d.z);
      }
    }
  }

  /* ---------- 紙吹雪 ---------- */
  const CONF_N = 170, CF = [];
  const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), ONE = new V3(1, 1, 1);
  const confM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.045), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONF_N);
  confM.frustumCulled = false;
  {
    const cols = [0xff7b9c, 0xffd166, 0x7bd389, 0x7ab8ff, 0xc39bff, 0xffffff, 0xff8a70];
    const cc = new THREE.Color();
    for (let i = 0; i < CONF_N; i++) {
      CF.push({ a: false, p: new V3(), v: new V3(), r: new V3(), rv: new V3(), t: 0 });
      confM.setColorAt(i, cc.set(pick(cols)));
      confM.setMatrixAt(i, ZERO_M);
    }
  }
  scene.add(confM);
  let confDirty = false;

  function confetti(pos, n) {
    let c = 0;
    for (const f of CF) {
      if (c >= n) break;
      if (f.a) continue;
      f.a = true; f.t = 0;
      f.p.set(pos.x + rand(-0.3, 0.3), pos.y, pos.z + rand(-0.3, 0.3));
      f.v.set(rand(-2.2, 2.2), rand(2, 4.6), rand(-2.2, 2.2));
      f.r.set(rand(0, 6), rand(0, 6), rand(0, 6));
      f.rv.set(rand(-9, 9), rand(-9, 9), rand(-9, 9));
      c++;
    }
    confDirty = true;
  }

  function updConfetti(dt) {
    let any = false;
    for (let i = 0; i < CONF_N; i++) {
      const f = CF[i];
      if (!f.a) continue;
      any = true;
      f.t += dt;
      f.v.y -= 4.2 * dt;
      if (f.v.y < -1.1) f.v.y = -1.1;
      f.v.x *= 1 - 1.4 * dt;
      f.v.z *= 1 - 1.4 * dt;
      f.p.addScaledVector(f.v, dt);
      f.r.addScaledVector(f.rv, dt);
      if (f.p.y < 0.02) { f.p.y = 0.02; f.v.set(0, 0, 0); f.rv.set(0, 0, 0); }
      if (f.t > 3.2) { f.a = false; confM.setMatrixAt(i, ZERO_M); continue; }
      _q.setFromEuler(_e.set(f.r.x, f.r.y, f.r.z));
      _m.compose(f.p, _q, ONE);
      confM.setMatrixAt(i, _m);
    }
    if (any || confDirty) {
      confM.instanceMatrix.needsUpdate = true;
      confDirty = any;
    }
  }

  function clearConfetti() {
    for (let i = 0; i < CONF_N; i++) {
      CF[i].a = false;
      confM.setMatrixAt(i, ZERO_M);
    }
    confM.instanceMatrix.needsUpdate = true;
  }

  /* ---------- ラッキースター（盤面上に出現する3Dボーナス⭐） ---------- */
  const BSTARS = new Map();
  const BSTAR_MAT = new THREE.MeshLambertMaterial({ color: 0xffe066, emissive: 0xaa6600 });
  const BRING_GEO = new THREE.RingGeometry(0.45, 0.65, 24).rotateX(-Math.PI / 2);
  const BRING_MAT = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });

  function spawnBonusStar(idx) {
    if (BSTARS.has(idx) || !TILES[idx]) return false;
    const t = TILES[idx];
    const g = new THREE.Group();
    g.position.set(t.x, 0.12, t.z);
    const star = new THREE.Mesh(STAR_GEO, BSTAR_MAT);
    star.scale.setScalar(2.6);
    star.position.y = 1.25;
    g.add(star);
    const ring = new THREE.Mesh(BRING_GEO, BRING_MAT);
    ring.position.y = 0.04;
    g.add(ring);
    scene.add(g);
    BSTARS.set(idx, { g, star, ring, ph: rand(0, 6) });
    return true;
  }

  function removeBonusStar(idx) {
    const o = BSTARS.get(idx);
    if (!o) return false;
    scene.remove(o.g);
    BSTARS.delete(idx);
    return true;
  }

  function clearBonusStars() {
    BSTARS.forEach(o => scene.remove(o.g));
    BSTARS.clear();
  }

  function updBonusStars(T) {
    BSTARS.forEach(o => {
      o.star.rotation.y = T * 3.4 + o.ph;
      o.star.position.y = 1.15 + Math.sin(T * 4.2 + o.ph) * 0.22;
      const sc = 1 + Math.sin(T * 5 + o.ph) * 0.16;
      o.ring.scale.setScalar(sc);
    });
  }

  // フィーバー中の空色演出
  const SKY_NORMAL = new THREE.Color(BGC);
  const SKY_FEVER = new THREE.Color(0xffe7b8);
  let skyMix = 0;
  function updSky(dt, isFever) {
    const target = isFever ? 1 : 0;
    if (Math.abs(skyMix - target) < 0.002) return;
    skyMix += (target - skyMix) * (1 - Math.exp(-3 * dt));
    scene.background.copy(SKY_NORMAL).lerp(SKY_FEVER, skyMix);
    scene.fog.color.copy(scene.background);
  }

  /* ---------- 3D サイコロ ---------- */
  const dScene = new THREE.Scene();
  const dCam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  dCam.position.set(0, 2.9, 9.6);
  dCam.lookAt(0, 0, 0);
  dScene.add(new THREE.HemisphereLight(0xffffff, 0x99aabb, 0.95));
  { const l = new THREE.DirectionalLight(0xffffff, 0.65); l.position.set(2, 5, 4); dScene.add(l); }

  const PIPS = {
    1: [[64, 64]],
    2: [[36, 36], [92, 92]],
    3: [[32, 32], [64, 64], [96, 96]],
    4: [[36, 36], [92, 36], [36, 92], [92, 92]],
    5: [[34, 34], [94, 34], [64, 64], [34, 94], [94, 94]],
    6: [[38, 30], [90, 30], [38, 64], [90, 64], [38, 98], [90, 98]],
  };
  function pipTex(v) {
    return texCanvas(128, 128, (g, w, h) => {
      g.fillStyle = '#e9dcc4'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fffdf6'; rrect(g, 5, 5, w - 10, h - 10, 22); g.fill();
      PIPS[v].forEach(([x, y]) => {
        g.fillStyle = v === 1 ? '#e2483d' : '#2b2b2b';
        g.beginPath(); g.arc(x, y, v === 1 ? 22 : 11, 0, 7); g.fill();
      });
    });
  }
  const DVAL = [3, 4, 2, 5, 1, 6];
  const DNORM = {
    1: new V3(0, 0, 1), 6: new V3(0, 0, -1), 2: new V3(0, 1, 0),
    5: new V3(0, -1, 0), 3: new V3(1, 0, 0), 4: new V3(-1, 0, 0),
  };
  const dMats = DVAL.map(v => new THREE.MeshLambertMaterial({ map: pipTex(v) }));
  const DICE = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), dMats);
    m.visible = false;
    dScene.add(m);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4).rotateX(-Math.PI / 2), SHADOW_MAT);
    s.position.y = -0.55; s.visible = false;
    dScene.add(s);
    m.userData.sh = s;
    return m;
  });

  SG.DICE_VIS = false;
  const _qs = new THREE.Quaternion();
  const bounceY = t => (t < 0.45 ? 1 - Math.pow(t / 0.45, 2) : t < 0.68 ? 0.16 * Math.sin((Math.PI * (t - 0.45)) / 0.23) : t < 0.82 ? 0.05 * Math.sin((Math.PI * (t - 0.68)) / 0.14) : 0);

  function diceAnim(vals, bonus) {
    return new Promise(res => {
      SG.DICE_VIS = true;
      const n = vals.length;
      const cd = dCam.position.clone().normalize();
      vals.forEach((v, k) => {
        const m = DICE[k];
        m.visible = true; m.userData.sh.visible = true; m.scale.setScalar(1);
        const tg = cd.clone().add(new V3(rand(-0.2, 0.2), 0.18, 0)).normalize();
        const Qt = new THREE.Quaternion().setFromAxisAngle(tg, rand(-0.4, 0.4)).multiply(new THREE.Quaternion().setFromUnitVectors(DNORM[v], tg));
        const x1 = n === 1 ? 0 : k ? 0.8 : -0.8;
        Object.assign(m.userData, { Qt, ax: new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), ang: Math.PI * 2 * randi(3, 5) + rand(0, 6), x0: x1 + rand(-2.2, 2.2), x1 });
      });
      for (let k = n; k < 2; k++) { DICE[k].visible = false; DICE[k].userData.sh.visible = false; }
      SFX.dice();
      after((1.25 * 0.45) / FAST, () => SFX.thud());
      tween(
        1.25 / FAST,
        (e, raw) => {
          for (let k = 0; k < n; k++) {
            const m = DICE[k], u = m.userData;
            _qs.setFromAxisAngle(u.ax, u.ang * (1 - eOut(raw)));
            m.quaternion.copy(u.Qt).multiply(_qs);
            m.position.set(lerp(u.x0, u.x1, eOut(raw)), bounceY(raw) * 3.4, lerp(-2, 0, eOut(raw)));
            u.sh.position.x = m.position.x; u.sh.position.z = m.position.z;
            u.sh.scale.setScalar(1 - m.position.y * 0.15);
          }
        },
        () => {
          const sum = vals.reduce((p, q) => p + q, 0) + (bonus || 0);
          const el = $('dnum');
          if (bonus) {
            el.textContent = (n === 1 ? `${vals[0]}` : `${vals[0]}＋${vals[1]}`) + ` ＋👟${bonus} ＝ ${sum}`;
          } else {
            el.textContent = n === 1 ? String(vals[0]) : `${vals[0]} ＋ ${vals[1]} ＝ ${sum}`;
          }
          el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
          SFX.good();
          vo('z.d' + sum);
          after(0.9 / FAST, () => {
            tween(
              0.25,
              k => {
                for (let i = 0; i < n; i++) {
                  DICE[i].scale.setScalar(1 - k);
                  DICE[i].userData.sh.scale.setScalar(1 - k);
                }
              },
              () => {
                SG.DICE_VIS = false;
                DICE.forEach(m => { m.visible = false; m.userData.sh.visible = false; });
                res();
              }
            );
          });
        }
      );
    });
  }

  /* ---------- 公開 ---------- */
  SG.postEnv = null;
  SG.goldFish = null;
  Object.assign(SG, {
    renderer, scene, camera, MAT, GB,
    texCanvas, fitText, emojiMat,
    Z0, ZEND, POST_X, POST_Z, SP, AQ, ROOMS, ROOF_C,
    CLASS_DESKS, STAFF_SEATS,
    SHADOW_GEO, SHADOW_MAT, EXC_MAT,
    STAR_GEO, BALL_GEO, BALL_MATS, PLANE_GEO, CART_GEO,
    CHEST_GEO, ROCKET_GEO, WING_GEO,
    CAUTION_GEO, CAUTION_PLANE, CAUTION_TMAT, WET_MAT, WET_GEO,
    postDoor, glow, glowMat, rays, raysMat, ENV_GEO,
    TILES, POSTI, GOALI, PODIUM, SPR,
    buildWorld, buildPost, buildBoard, updFish,
    confetti, updConfetti, clearConfetti,
    BSTARS, spawnBonusStar, removeBonusStar, clearBonusStars, updBonusStars, updSky,
    dScene, dCam, DICE, diceAnim,
  });
})();
