/* =====================================================================
   characters.js — 男キャラ3人・女キャラ2人・NPCのボクセルモデル＆ポートレート
   ===================================================================== */
(function () {
  'use strict';

  const SG = window.SG;
  if (SG.NO_THREE) return;

  const { THREE } = window;
  const {
    scene, MAT, GB, V3, SHADOW_GEO, SHADOW_MAT,
    damp, angDamp, shuffle, pick, rand,
    MEMBERS, CLASS_DESKS, STAFF_SEATS, TILES,
    CART_GEO, CHEST_GEO, ROCKET_GEO, CAUTION_GEO, CAUTION_PLANE, CAUTION_TMAT, WET_GEO, WET_MAT, BALL_GEO, BALL_MATS,
  } = SG;

  const SKIN = 0xf6d2b0;

  /* ---------- キャラクター外見定義 ---------- */
  const PTYPES = {
    // プレイアブル 5キャラ
    // 男キャラ：けんちゃん（元気な小学生男の子・青Tシャツ）
    ken: { kid: 1, hair: 0x261a12, style: 'boy', shirt: 0x4fb0e8, pants: 0x2d3e6e },
    // 女キャラ：みなみちゃん（かわいい女の子・ピンク服＆スカート＆ポニーテール＋リボン）
    minami: { kid: 1, hair: 0x2b1912, style: 'pony', ribbon: 0xff4d7d, shirt: 0xff8fab, skirt: 0x8a6ac8 },
    // 男キャラ：パパ（背の高い大人の男・さわやか緑シャツ＋白襟）
    papa: { kid: 0, hair: 0x221c18, style: 'short', shirt: 0x4eb86e, pants: 0x36414d, collar: 1 },
    // 女キャラ：ママ（優しい大人の女・コーラルオレンジ服＋ネックレス＋ベージュスカート）
    mama: { kid: 0, hair: 0x3f2618, style: 'mama', shirt: 0xff9f43, skirt: 0xd9b892, necklace: 1 },
    // 男キャラ：きくつぎ先輩（頼れるお兄さん男の子・メガネ＆てがみがかり腕章）
    senpai: { kid: 1, tall: 1.08, hair: 0x2a1a10, style: 'short', shirt: 0x627de8, pants: 0x2d3e6e, glasses: 1, armband: 1 },

    // NPC（クラスメイト・先生・校長先生・職員室）
    kidA: { kid: 1, hair: 0x2b1d14, style: 'short', shirt: 0x7bd389, pants: 0x3d5a80 },
    kidB: { kid: 1, hair: 0x3a2416, style: 'bob', shirt: 0xffb3c6, skirt: 0x6a4c93 },
    kidC: { kid: 1, hair: 0x20140e, style: 'bob', shirt: 0x9bb7ff, skirt: 0xc0392b },
    kidD: { kid: 1, hair: 0x2a1d15, style: 'short', shirt: 0xf4a261, pants: 0x3d405b },
    tA: { hair: 0x4a3020, style: 'bun', shirt: 0xe07a5f, skirt: 0x3d405b },
    tB: { hair: 0x222222, style: 'short', shirt: 0x6c8ebf, pants: 0x3a3a3a, glasses: 1 },
    tD: { hair: 0x6a6a6a, style: 'short', shirt: 0x8d6e63, pants: 0x4a4a4a, glasses: 1 },
    tE: { hair: 0x3a2416, style: 'pony', shirt: 0xffb4a2, pants: 0x5a5a7a },
    kocho: { hair: 0xd0d0d0, style: 'gray', shirt: 0x2c3550, pants: 0x2c3550, glasses: 1, tie: 0xc0392b },
    shokuin: { hair: 0x5c3b28, style: 'bob', shirt: 0xf2a7a7, pants: 0x50586b, lanyard: 1 },
  };

  const PGEO = {};

  function personGeos(o) {
    const k = o.kid;
    const sc = o.tall || 1;
    const legH = (k ? 0.4 : 0.8) * sc;
    const legW = (k ? 0.12 : 0.15) * sc;
    const legD = (k ? 0.13 : 0.16) * sc;
    const tH = (k ? 0.38 : 0.62) * sc;
    const tW = (k ? 0.32 : 0.44) * sc;
    const tD = (k ? 0.2 : 0.25) * sc;
    const hS = (k ? 0.34 : 0.31) * sc;
    const aL = (k ? 0.36 : 0.6) * sc;
    const aW = (k ? 0.1 : 0.12) * sc;

    const B = new GB();
    const ty = legH + tH / 2;
    const hy = legH + tH + hS / 2;
    const fz = hS / 2;

    // 胴体と服のディテール
    B.box(0, ty, 0, tW, tH, tD, o.shirt);
    if (o.skirt) B.box(0, legH - 0.03, 0, tW + 0.06, k ? 0.2 : 0.34, tD + 0.06, o.skirt);
    if (o.tie) {
      B.box(0, ty + tH * 0.32, tD / 2 + 0.004, 0.16, 0.1, 0.01, 0xffffff, 0);
      B.box(0, ty + 0.04, tD / 2 + 0.008, 0.06, tH * 0.55, 0.01, o.tie, 0);
    }
    if (o.collar) {
      B.box(0, ty + tH * 0.36, tD / 2 + 0.005, 0.2, 0.1, 0.012, 0xffffff, 0);
      B.box(0, ty + tH * 0.22, tD / 2 + 0.006, 0.04, 0.14, 0.01, 0x2f6f46, 0);
    }
    if (o.necklace) {
      B.box(0, ty + tH * 0.31, tD / 2 + 0.006, 0.18, 0.04, 0.012, 0xfff8e7, 0);
      B.box(0, ty + tH * 0.25, tD / 2 + 0.008, 0.055, 0.055, 0.015, 0xffd23f, 0);
    }
    if (o.lanyard) {
      B.box(0, ty - 0.02, tD / 2 + 0.008, 0.1, 0.13, 0.012, 0xffffff, 0);
      B.box(-0.06, ty + 0.14, tD / 2 + 0.006, 0.02, 0.2, 0.01, 0x4fb0e8, 0);
      B.box(0.06, ty + 0.14, tD / 2 + 0.006, 0.02, 0.2, 0.01, 0x4fb0e8, 0);
    }
    if (k) B.box(-0.07, ty + 0.08, tD / 2 + 0.005, 0.09, 0.06, 0.01, 0xffffff, 0);

    // 顔
    B.box(0, hy, 0, hS, hS, hS, SKIN);
    if (o.glasses) {
      [-1, 1].forEach(s => {
        B.box(s * hS * 0.2, hy + 0.02, fz + 0.003, 0.1, 0.085, 0.006, 0x333333, 0);
        B.box(s * hS * 0.2, hy + 0.02, fz + 0.006, 0.08, 0.065, 0.006, 0xdfefff, 0);
      });
    }
    [-1, 1].forEach(s => {
      B.box(s * hS * 0.2, hy + 0.02, fz + 0.01, 0.04, 0.055, 0.01, 0x222222, 0);
      B.box(s * hS * 0.31, hy - 0.055, fz + 0.005, 0.05, 0.03, 0.008, 0xff9aa2, 0);
    });
    B.box(0, hy - 0.085, fz + 0.006, 0.07, 0.02, 0.01, 0x9b3b3b, 0);

    // 髪型
    const hr = o.hair;
    const top = hy + hS / 2;
    if (o.style === 'gray') {
      B.box(0, top + 0.015, 0, hS * 0.7, 0.03, hS * 0.7, SKIN);
      B.box(0, hy + 0.03, -fz - 0.02, hS + 0.04, hS * 0.6, 0.05, hr);
      [-1, 1].forEach(s => B.box(s * (fz + 0.02), hy + 0.04, -0.02, 0.04, hS * 0.45, hS * 0.8, hr));
    } else {
      B.box(0, top + 0.03, 0, hS + 0.04, 0.07, hS + 0.04, hr);
      B.box(0, hy + 0.02, -fz - 0.02, hS + 0.04, hS * 0.78, 0.05, hr);
      B.box(0, top - 0.03, fz + 0.012, hS + 0.02, 0.07, 0.03, hr);
      const sh = o.style === 'bob' || o.style === 'mama' ? hS * 0.88 : hS * 0.5;
      [-1, 1].forEach(s => B.box(s * (fz + 0.02), top - sh / 2, -0.02, 0.04, sh, hS * 0.82, hr));
      if (o.style === 'pony') {
        B.box(0, hy + 0.02, -fz - 0.1, 0.1, 0.24, 0.1, hr);
        if (o.ribbon) {
          B.box(0, hy + 0.14, -fz - 0.07, 0.16, 0.06, 0.06, o.ribbon, 0);
          B.box(-0.09, top + 0.05, fz * 0.3, 0.07, 0.04, 0.04, o.ribbon, 0);
        }
      }
      if (o.style === 'mama') {
        B.box(0, hy - 0.06, -fz - 0.05, hS + 0.06, 0.14, 0.08, hr);
        B.box(0.11, top - 0.01, fz * 0.55, 0.07, 0.025, 0.03, 0xffd23f, 0);
      }
      if (o.style === 'bun') B.box(0, top + 0.08, -fz + 0.05, 0.14, 0.12, 0.14, hr);
      if (o.style === 'boy') {
        // 元気な男の子らしい少しツンとした前髪＆トップ
        B.box(-0.06, top + 0.08, 0.03, 0.08, 0.05, 0.08, hr);
        B.box(0.06, top + 0.09, -0.02, 0.08, 0.06, 0.08, hr);
      }
    }

    const A = new GB();
    A.box(0, -aL * 0.35, 0, aW, aL * 0.7, aW, o.shirt);
    if (o.armband) A.box(0, -aL * 0.2, 0, aW + 0.014, 0.07, aW + 0.014, 0xffd166, 0);
    A.box(0, -aL * 0.85, 0, aW * 0.95, aL * 0.3, aW * 0.95, SKIN);

    const Lg = new GB();
    const lc = o.skirt ? SKIN : o.pants;
    Lg.box(0, -legH * 0.45, 0, legW, legH * 0.9, legD, lc);
    Lg.box(0, -legH + 0.05, 0.02, legW + 0.02, 0.1, legD + 0.06, 0xffffff, 0);
    Lg.box(0, -legH + 0.09, -0.03, legW + 0.025, 0.03, legD, o.skirt ? 0xff8fab : 0x7ab8ff, 0);

    return { body: B.geo(), arm: A.geo(), leg: Lg.geo(), d: { legH, legW, tH, tW, aW }, h: legH + tH + hS, kid: !!k };
  }

  /* ---------- スポーン＆アニメーション ---------- */
  const PEOPLE = [];

  function spawnPerson(type) {
    const c = PGEO[type] || (PGEO[type] = personGeos(PTYPES[type]));
    const g = new THREE.Group();
    g.add(new THREE.Mesh(c.body, MAT));
    const aL = new THREE.Mesh(c.arm, MAT), aR = new THREE.Mesh(c.arm, MAT);
    const lL = new THREE.Mesh(c.leg, MAT), lR = new THREE.Mesh(c.leg, MAT);
    const sy = c.d.legH + c.d.tH - 0.03;
    const sx = c.d.tW / 2 + c.d.aW / 2;
    aL.position.set(sx, sy, 0); aR.position.set(-sx, sy, 0);
    lL.position.set(c.d.legW * 0.6, c.d.legH, 0); lR.position.set(-c.d.legW * 0.6, c.d.legH, 0);
    const sh = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT);
    const ss = c.kid ? 0.6 : 0.75;
    sh.scale.set(ss, 1, ss); sh.position.y = 0.013;
    g.add(aL, aR, lL, lR, sh);
    scene.add(g);

    const p = {
      g, type, aL, aR, lL, lR, h: c.h, legH: c.d.legH, seat: c.kid ? 0.34 : 0.47,
      anim: 'idle', at: 0, ph: Math.random() * 6, walk: 0, yaw: 0, seed: Math.random() * 6,
      last: new V3(),
      faceTo(x, z, k, dt) { this.faceYaw(Math.atan2(x - g.position.x, z - g.position.z), k, dt); },
      faceYaw(a, k, dt) { this.yaw = angDamp(this.yaw, a, k, dt); g.rotation.y = this.yaw; },
      setYaw(a) { this.yaw = a; g.rotation.y = a; },
      play(a) { this.anim = a; this.at = 0; },
      update(dt) {
        const pos = g.position;
        const rp = this.root ? this.root.position : pos;
        const sp = Math.hypot(rp.x - this.last.x, rp.z - this.last.z) / Math.max(dt, 1e-4);
        this.last.copy(rp);
        this.walk = damp(this.walk, Math.min(1, sp / 1.1), 10, dt);
        this.ph += dt * (3 + sp * 3.2);
        this.at += dt;
        const sw = Math.sin(this.ph) * 0.7 * this.walk;
        lL.rotation.x = sw; lR.rotation.x = -sw;
        aL.rotation.set(-sw * 0.8, 0, 0); aR.rotation.set(sw * 0.8, 0, 0);
        let lift = 0, tilt = 0;
        switch (this.anim) {
          case 'wave':
            aR.rotation.set(0, 0, -2.6 + Math.sin(this.at * 12) * 0.35);
            break;
          case 'hi5':
            aR.rotation.set(-2.9, 0, 0); aL.rotation.set(-2.9, 0, 0);
            lift = Math.max(0, Math.sin(this.at * 9)) * 0.14;
            if (this.at > 1.1) this.anim = 'idle';
            break;
          case 'bow':
            tilt = Math.sin(Math.min(1, this.at / 0.9) * Math.PI) * 0.35;
            if (this.at > 0.9) this.anim = 'idle';
            break;
          case 'cheer':
            lift = Math.abs(Math.sin(this.at * 7 + this.seed)) * 0.25;
            aL.rotation.set(0, 0, 2.5 + Math.sin(this.at * 14) * 0.3);
            aR.rotation.set(0, 0, -2.5 - Math.sin(this.at * 14) * 0.3);
            break;
          case 'point':
            aR.rotation.set(-1.6, 0, 0);
            if (this.at > 1.2) this.anim = 'idle';
            break;
          case 'sit':
            lL.rotation.x = lR.rotation.x = -1.45;
            aL.rotation.set(-0.8, 0, 0); aR.rotation.set(-0.8, 0, 0);
            lift = -(this.legH - this.seat);
            break;
        }
        pos.y = lift;
        g.rotation.x = tilt;
      },
      remove() {
        scene.remove(g);
        const i = PEOPLE.indexOf(this);
        if (i >= 0) PEOPLE.splice(i, 1);
      },
    };
    p.last.copy(g.position);
    PEOPLE.push(p);
    return p;
  }

  /* ---------- 5メンバーの顔ポートレート撮影 ---------- */
  function figure(type) {
    const c = PGEO[type] || (PGEO[type] = personGeos(PTYPES[type]));
    const g = new THREE.Group();
    g.add(new THREE.Mesh(c.body, MAT));
    const aL = new THREE.Mesh(c.arm, MAT), aR = new THREE.Mesh(c.arm, MAT);
    const lL = new THREE.Mesh(c.leg, MAT), lR = new THREE.Mesh(c.leg, MAT);
    const sy = c.d.legH + c.d.tH - 0.03;
    const sx = c.d.tW / 2 + c.d.aW / 2;
    aL.position.set(sx, sy, 0); aR.position.set(-sx, sy, 0);
    lL.position.set(c.d.legW * 0.6, c.d.legH, 0); lR.position.set(-c.d.legW * 0.6, c.d.legH, 0);
    aR.rotation.z = -2.5;
    g.add(aL, aR, lL, lR);
    return { g, h: c.h };
  }

  function makePortraits() {
    let r;
    try {
      r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    } catch (e) {
      r = null;
    }
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xffffff, 0xb9a68a, 1));
    const dl = new THREE.DirectionalLight(0xffffff, 0.55);
    dl.position.set(2, 3, 4);
    sc.add(dl);
    const cam = new THREE.PerspectiveCamera(28, 1, 0.05, 20);

    for (const m of MEMBERS) {
      if (!r) { m.img = ''; continue; }
      const f = figure(m.id);
      f.g.rotation.y = -0.38;
      sc.add(f.g);
      r.setSize(160, 160, false);
      cam.position.set(0, f.h * 0.66, f.h * 1.72);
      cam.lookAt(0, f.h * 0.6, 0);
      r.setClearColor(0x000000, 0);
      r.render(sc, cam);
      m.img = r.domElement.toDataURL('image/png');
      sc.remove(f.g);
      m.im = new Image();
      m.im.src = m.img;
    }
    if (r) {
      r.dispose();
      try { r.forceContextLoss(); } catch (e) {}
    }
  }

  /* ---------- NPC 配置 ---------- */
  const CLASSMATES = [];
  const TNPC = {};
  SG.CTEACH = null;
  SG.SHOKUIN = null;

  function npc(type, x, z, yaw, anim) {
    const p = spawnPerson(type);
    p.g.position.set(x, 0, z);
    p.last.copy(p.g.position);
    p.setYaw(yaw);
    if (anim) p.play(anim);
    SG.GOBJ.push({ kill() { p.remove(); } });
    return p;
  }

  function setupNPCs(players) {
    const used = new Set(players.map(p => p.id));
    CLASSMATES.length = 0;
    const kids = ['kidA', 'kidB', 'kidC', 'kidD'];
    shuffle(CLASS_DESKS.slice()).slice(0, 6).forEach((d, k) => {
      CLASSMATES.push(npc(kids[k % kids.length], d.x, d.z - 0.42, 0, 'sit'));
    });

    SG.CTEACH = npc('tE', -8.2, -0.3, Math.atan2(3, -1), null);
    SG.SHOKUIN = npc('shokuin', -0.95, -158.7, 0, null);
    shuffle(STAFF_SEATS.slice()).slice(0, 3).forEach((st, k) => npc(['tA', 'tB', 'tD'][k], st.x, st.cz, st.yaw, 'sit'));

    // きくつぎ先輩がプレイヤーとして参加中なら、なぞなぞ係はオレンジくん(kidD)が担当
    const riddleHost = used.has('senpai') ? 'kidD' : 'senpai';

    TILES.forEach(t => {
      if (t.side !== 'go' && t.side !== 'ret') return;
      const s = t.side === 'go' ? -1 : 1;
      const nx = t.side === 'go' ? -1.62 : 1.62;
      const nz = t.z + s * 1.95;
      const face = Math.atan2(t.x - nx, t.z - nz);

      if (t.type === 'kocho') TNPC[t.i] = npc('kocho', nx, nz, face);
      else if (t.type === 'teacher') TNPC[t.i] = npc('tB', nx, nz, face);
      else if (t.type === 'janken') TNPC[t.i] = npc(pick(kids), nx, nz, face);
      else if (t.type === 'riddle') TNPC[t.i] = npc(riddleHost, nx, nz, face);
      else if (t.type === 'cart') {
        const m = new THREE.Mesh(CART_GEO, MAT);
        m.position.set(nx, 0, nz); m.rotation.y = face; scene.add(m);
        SG.GOBJ.push({ kill() { scene.remove(m); } });
      } else if (t.type === 'wet') {
        const m = new THREE.Mesh(CAUTION_GEO, MAT);
        m.position.set(nx, 0, nz); m.rotation.y = face; scene.add(m);
        const tp = new THREE.Mesh(CAUTION_PLANE, CAUTION_TMAT);
        tp.position.set(0, 0.4, 0.025); m.add(tp);
        const w = new THREE.Mesh(WET_GEO, WET_MAT);
        w.position.set(t.x, 0.115, t.z); w.scale.set(0.9, 1, 1.3); scene.add(w);
        SG.GOBJ.push({ kill() { scene.remove(m); scene.remove(w); } });
      } else if (t.type === 'ball') {
        for (let i = 0; i < 3; i++) {
          const m = new THREE.Mesh(BALL_GEO, BALL_MATS[i]);
          m.position.set(nx + rand(-0.15, 0.15), 0.22, nz + i * 0.45 - 0.45);
          scene.add(m);
          SG.GOBJ.push({ kill() { scene.remove(m); } });
        }
      } else if (t.type === 'treasure') {
        const m = new THREE.Mesh(CHEST_GEO, MAT);
        m.position.set(nx, 0, nz);
        m.rotation.y = face;
        m.scale.setScalar(1.25);
        scene.add(m);
        SG.GOBJ.push({ kill() { scene.remove(m); } });
      } else if (t.type === 'rocket') {
        const m = new THREE.Mesh(ROCKET_GEO, MAT);
        m.position.set(nx, 0.06, nz);
        m.rotation.y = face;
        m.scale.setScalar(1.3);
        scene.add(m);
        SG.GOBJ.push({ kill() { scene.remove(m); } });
      }
    });
  }

  Object.assign(SG, {
    PTYPES, PEOPLE, CLASSMATES, TNPC,
    spawnPerson, makePortraits, setupNPCs,
  });
})();
