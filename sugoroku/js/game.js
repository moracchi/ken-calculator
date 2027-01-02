/* =====================================================================
   game.js — ゲーム進行・コマ移動・どうぐ使用・カメラ・ポスト・ゴール・結果
   ===================================================================== */
(function () {
  'use strict';

  const SG = window.SG;
  if (SG.NO_THREE) return;

  const { THREE } = window;
  const {
    $, rand, randi, clamp, lerp, damp, shuffle,
    V3, tv, tv2, FAST, DBGD, SV, persist,
    MEMBERS, MEMBER_BY, ITEMS, LETTERS, PRIME,
    TW, tween, after, wait, safeTimeout,
    audioOn, SFX, bgmOn, vo, voPlus, vload, vwait, hush, VARS,
    scene, camera, MAT, TILES, POSTI, GOALI, PODIUM,
    POST_X, POST_Z, ENV_GEO, PLANE_GEO, CART_GEO, ROCKET_GEO, WING_GEO,
    postDoor, glow, glowMat, raysMat, emojiMat,
    confetti, clearConfetti, diceAnim,
    BSTARS, spawnBonusStar, clearBonusStars,
    PEOPLE, CLASSMATES, TNPC, spawnPerson, setupNPCs,
  } = SG;

  /* ---------- 状態・カメラ ---------- */
  SG.state = 'title';
  SG.paused = false;
  SG.G = null;
  SG.GOBJ = [];

  const CAM = (SG.CAM = {
    mode: 'title',
    p: new V3(8, 12, 4),
    l: new V3(0, 0, -10),
    tp: new V3(),
    tl: new V3(),
    dir: new V3(0, 0, -1),
    focus: null,
    k: 3.5,
    shake: 0,
    over: false,
    prev: 'follow',
  });

  const MARK = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.4, 4).rotateX(Math.PI),
    new THREE.MeshLambertMaterial({ color: 0xffe066, emissive: 0x664400 })
  );
  MARK.visible = false;
  scene.add(MARK);
  SG.MARK = MARK;

  function focus(pl) {
    CAM.focus = pl;
    if (CAM.mode !== 'over') CAM.mode = 'follow';
  }
  function camFixed(p, l, k) {
    CAM.mode = 'fixed';
    CAM.tp.copy(p);
    CAM.tl.copy(l);
    CAM.k = k || 3.5;
  }
  function setOver(on) {
    CAM.over = on;
    $('bOver').classList.toggle('on', on);
    if (on) {
      CAM.prev = CAM.mode;
      CAM.mode = 'over';
      scene.fog.near = 300;
      scene.fog.far = 600;
      camera.far = 500;
    } else {
      CAM.mode = CAM.prev && CAM.prev !== 'over' ? CAM.prev : 'follow';
      scene.fog.near = 36;
      scene.fog.far = 100;
      camera.far = 150;
    }
    camera.updateProjectionMatrix();
  }

  function updCamera(dt, T) {
    if (CAM.mode === 'follow' && CAM.focus) {
      const r = CAM.focus.root.position;
      const td = TILES[CAM.focus.idx].cd;
      CAM.dir.lerp(td, 1 - Math.exp(-2.5 * dt)).normalize();
      CAM.tp.set(r.x - CAM.dir.x * 5.4, 6.2 + r.y * 0.4, r.z - CAM.dir.z * 5.4);
      CAM.tl.set(r.x + CAM.dir.x * 2.6, 0.4 + r.y * 0.5, r.z + CAM.dir.z * 2.6);
      CAM.k = 3.2;
    } else if (CAM.mode === 'over') {
      const f = CAM.focus;
      const z = f ? clamp(f.root.position.z, -150, -12) : -80;
      const d = camera.aspect > 1.2 ? 1 : 1.5;
      CAM.tp.set(16 * d, 30 * d, z + 2);
      CAM.tl.set(-2.5, 0, z);
      CAM.k = 2.2;
    } else if (CAM.mode === 'title') {
      const z = -20 - ((T * 2.2) % 140);
      CAM.tp.set(9, 13, z + 8);
      CAM.tl.set(-2, 0, z - 6);
      CAM.k = 1.2;
    }
    const k = CAM.k;
    CAM.p.x = damp(CAM.p.x, CAM.tp.x, k, dt);
    CAM.p.y = damp(CAM.p.y, CAM.tp.y, k, dt);
    CAM.p.z = damp(CAM.p.z, CAM.tp.z, k, dt);
    CAM.l.x = damp(CAM.l.x, CAM.tl.x, k * 1.3, dt);
    CAM.l.y = damp(CAM.l.y, CAM.tl.y, k * 1.3, dt);
    CAM.l.z = damp(CAM.l.z, CAM.tl.z, k * 1.3, dt);
    if (CAM.mode === 'title' && Math.abs(CAM.p.z - CAM.tp.z) > 30) {
      CAM.p.copy(CAM.tp);
      CAM.l.copy(CAM.tl);
    }
    camera.position.copy(CAM.p);
    if (CAM.shake > 0) {
      CAM.shake = Math.max(0, CAM.shake - dt);
      const s = CAM.shake * 0.35;
      camera.position.x += rand(-s, s);
      camera.position.y += rand(-s, s);
    }
    camera.lookAt(CAM.l);
  }

  /* ---------- プレイヤー（コマ）管理（1〜5人対応） ---------- */
  const active = () => (SG.G ? SG.G.players.filter(q => !q.done) : []);
  const tileOf = pl => TILES[pl.idx];
  const headPos = (pl, extra) => tv.copy(pl.root.position).setY(pl.root.position.y + (pl.piece.h + (extra || 0.5)) * 1.2);
  const scr = v => {
    tv2.copy(v).project(camera);
    return { x: (tv2.x * 0.5 + 0.5) * innerWidth, y: (-tv2.y * 0.5 + 0.5) * innerHeight, ok: tv2.z < 1 && tv2.z > -1 };
  };

  function makePlayer(i, memberId, isCpu) {
    const m = MEMBER_BY[memberId];
    const pl = {
      i,
      id: m.id,
      name: m.name,
      ch: m.id,
      cpu: isCpu,
      col: m.col,
      coln: m.coln,
      idx: 0,
      stars: 0,
      letter: null,
      rest: 0,
      done: false,
      rank: 0,
      turns: 0,
      bonusRoll: false,
      moving: false,
      items: [],
      dashBonus: 0,
      aimVal: 0,
      st: { six: 0, hi5: 0, back: 0, fwd: 0, rest: 0, zoro: 0, items: 0, guards: 0, miniW: 0, bstar: 0, chal: 0 },
    };

    const p = spawnPerson(m.id);
    const root = new THREE.Group();
    root.add(p.g);
    p.g.position.set(0, 0, 0);
    p.root = root;
    scene.add(root);
    // 大人キャラはそのまま存在感があるので少しだけ抑え、子どもは1.25倍で見やすく
    const sc = p.h > 1.5 ? 1.05 : 1.25;
    root.scale.setScalar(sc);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.42, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: pl.coln, transparent: true, opacity: 0.95, depthWrite: false })
    );
    ring.position.y = 0.13;
    root.add(ring);

    const env = new THREE.Mesh(ENV_GEO.n, MAT);
    env.position.y = p.h + 0.32;
    env.scale.setScalar(1.3);
    env.visible = false;
    root.add(env);

    const zz = new THREE.Sprite(emojiMat('💤'));
    zz.scale.set(0.5, 0.5, 0.5);
    zz.position.y = p.h + 0.45;
    zz.visible = false;
    root.add(zz);

    const shld = new THREE.Sprite(emojiMat('🛡️'));
    shld.scale.set(0.45, 0.45, 0.45);
    shld.position.set(0.34, p.h * 0.72, 0.1);
    shld.visible = false;
    root.add(shld);

    pl.piece = p; pl.root = root; pl.ring = ring; pl.env = env; pl.zz = zz; pl.shld = shld;
    const t = TILES[0];
    root.position.set(t.x, 0, t.z);
    p.setYaw(Math.atan2(t.cd.x, t.cd.z));
    p.last.copy(root.position);

    const tag = document.createElement('div');
    tag.className = 'tag';
    tag.style.setProperty('--c', pl.col);
    tag.textContent = (pl.cpu ? '🤖' : '') + pl.name;
    $('layer').appendChild(tag);
    pl.tag = tag;

    SG.GOBJ.push({
      kill() {
        if (root.parent) root.parent.remove(root);
        const k = PEOPLE.indexOf(p);
        if (k >= 0) PEOPLE.splice(k, 1);
        tag.remove();
      },
    });
    return pl;
  }

  function updShieldVis(pl) {
    if (pl.shld) pl.shld.visible = pl.items.includes('guard');
  }

  // 1〜5人が同じマスに重なったときの立ち位置オフセット
  const OFF = {
    1: [[0, 0]],
    2: [[0, -0.52], [0, 0.52]],
    3: [[-0.3, -0.68], [0.3, 0], [-0.3, 0.68]],
    4: [[-0.36, -0.62], [0.36, -0.62], [-0.36, 0.62], [0.36, 0.62]],
    5: [[-0.38, -0.74], [0.38, -0.74], [0, 0], [-0.38, 0.74], [0.38, 0.74]],
  };

  function slotPos(pl) {
    const t = tileOf(pl);
    const occ = SG.G.players.filter(q => !q.done && q.idx === pl.idx);
    const n = Math.min(5, occ.length);
    const k = Math.max(0, occ.indexOf(pl));
    const o = (OFF[n] || OFF[1])[Math.min(k, n - 1)];
    return new V3(t.x + o[0] * (t.side === 'room' ? 1.35 : 1), 0, t.z + o[1] * (t.side === 'room' ? 1.15 : 1));
  }

  function layoutAll(fast) {
    if (!SG.G) return;
    for (const q of SG.G.players) {
      if (q.done || q.moving) continue;
      const to = slotPos(q), r = q.root.position;
      if (fast) { r.copy(to); continue; }
      if (r.distanceTo(to) < 0.02) continue;
      const fr = r.clone();
      tween(0.25, k => { r.x = lerp(fr.x, to.x, k); r.z = lerp(fr.z, to.z, k); });
    }
  }

  /* ---------- 移動処理 ---------- */
  function segPts(a, b) {
    const A = TILES[a], B = TILES[b];
    if (b > a) return [...B.via.map(v => new V3(v[0], 0, v[1])), new V3(B.x, 0, B.z)];
    return [...A.via.slice().reverse().map(v => new V3(v[0], 0, v[1])), new V3(B.x, 0, B.z)];
  }

  function walkPoly(pl, pts, dur, h, o) {
    o = o || {};
    return new Promise(res => {
      const r = pl.root.position;
      const P = [r.clone().setY(0), ...pts];
      const L = [0];
      for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
      const tot = L[L.length - 1] || 1e-3;
      const y0 = o.y0 || 0;
      const yaw0 = pl.piece.yaw;
      tween(
        dur,
        (k, raw) => {
          const s = raw * tot;
          let i = 1;
          while (i < P.length - 1 && L[i] < s) i++;
          const u = (s - L[i - 1]) / Math.max(1e-4, L[i] - L[i - 1]);
          r.x = lerp(P[i - 1].x, P[i].x, u);
          r.z = lerp(P[i - 1].z, P[i].z, u);
          r.y = y0 + Math.sin(raw * Math.PI) * h;
          const dx = P[i].x - P[i - 1].x, dz = P[i].z - P[i - 1].z;
          // フレームレートに依存しない一定角速度の回転
          if (o.spin) pl.piece.setYaw(yaw0 + o.spin * raw * dur);
          else if (Math.hypot(dx, dz) > 1e-3) pl.piece.setYaw(Math.atan2(o.back ? -dx : dx, o.back ? -dz : dz));
        },
        () => { r.y = y0; res(); }
      );
    });
  }

  async function stepTo(pl, ni, dur, h, o) {
    pl.moving = true;
    const pts = segPts(pl.idx, ni);
    const many = pts.length > 1;
    await walkPoly(pl, pts, many ? dur * 2.6 : dur, many ? 0.18 : h, o);
    pl.idx = ni;
  }

  function flyTo(pl, to, dur, h, o) {
    o = o || {};
    return new Promise(res => {
      const r = pl.root.position, fr = r.clone();
      const yaw = Math.atan2(to.x - fr.x, to.z - fr.z);
      if (!o.keepYaw) pl.piece.setYaw(yaw);
      tween(
        dur,
        (k, raw) => {
          const e = o.lin ? raw : k;
          r.x = lerp(fr.x, to.x, e);
          r.z = lerp(fr.z, to.z, e);
          r.y = Math.sin(raw * Math.PI) * h;
          if (o.on) o.on(raw);
        },
        () => { r.y = 0; res(); }
      );
    });
  }

  function clampTarget(pl, t) {
    const lo = pl.letter ? POSTI : 0;
    const hi = pl.letter ? GOALI : POSTI;
    return clamp(t, lo, hi);
  }

  async function afterArrive(pl) {
    if (pl.done) return;
    if (pl.idx === POSTI && !pl.letter) { await postSeq(pl); return 'post'; }
    if (pl.idx === GOALI) { await goalSeq(pl); return 'goal'; }
  }

  async function moveByDice(pl, n) {
    const ahead = SG.G.players.filter(q => q !== pl && !q.done && q.idx > pl.idx);
    let s = 0;
    while (s < n) {
      if (pl.idx >= GOALI) break;
      const ni = pl.idx + 1;
      await stepTo(pl, ni, 0.3 / FAST, 0.6);
      s++;
      SG.countPop(pl, s);
      SFX.hop(s);
      if (BSTARS.has(ni)) await SG.collectBonusStar(pl, ni);
      if (ni === POSTI && !pl.letter) {
        if (s < n) { SG.bigText('ポストで ぴたっ！', 'gold', 1.3); SFX.boing(); }
        break;
      }
      if (ni === GOALI) break;
    }
    pl.moving = false;
    layoutAll();
    pl.st.fwd += s;

    // 追い越し＆追い越された掛け合い！
    const passed = ahead.filter(q => q.idx < pl.idx);
    if (passed.length) {
      SG.ptext(pl, 'おいこし！ 💨');
      SFX.pop();
      vo('z.pass.' + pl.id);
      SG.plSay(pl, 'pass', 1.5);
      after(0.8 / FAST, () => SG.plSay(passed[0], 'passed', 1.6));
    }
    return afterArrive(pl);
  }

  async function moveBy(pl, delta, style) {
    const target = clampTarget(pl, pl.idx + delta);
    if (target === pl.idx) {
      SG.toast(delta > 0 ? 'これいじょう すすめないのだ' : 'ここで ストップなのだ！', 1.6);
      vo(delta > 0 ? 'z.stopf' : 'z.stopb');
      await wait(1.4 / FAST);
      return;
    }
    focus(pl);
    await wait(0.25);
    const n = Math.abs(target - pl.idx), dir = Math.sign(target - pl.idx);
    if (delta < 0) pl.st.back += n; else pl.st.fwd += n;

    if (style === 'plane' || style === 'jump' || style === 'rocket' || style === 'wing') {
      pl.moving = true;
      const t = TILES[target];
      let prop = null;
      if (style === 'plane') {
        prop = new THREE.Mesh(PLANE_GEO, MAT);
        prop.scale.setScalar(4.2); prop.position.y = -0.05;
        prop.rotation.y = Math.atan2(t.x - pl.root.position.x, t.z - pl.root.position.z);
        pl.root.add(prop);
        SFX.plane(); SFX.whoosh(); pl.piece.play('cheer');
      } else if (style === 'rocket') {
        prop = new THREE.Mesh(ROCKET_GEO, MAT);
        prop.scale.setScalar(1.35); prop.position.set(0, 0.08, -0.22);
        prop.rotation.x = 0.55;
        pl.root.add(prop);
        SFX.rocket(); pl.piece.play('cheer');
        CAM.shake = 0.25;
      } else if (style === 'wing') {
        prop = new THREE.Mesh(WING_GEO, MAT);
        prop.scale.setScalar(1.25); prop.position.set(0, pl.piece.h * 0.55, 0);
        pl.root.add(prop);
        SFX.wing(); pl.piece.play('cheer');
      }
      const arcH = style === 'rocket' ? 4.4 + n * 0.28 : style === 'wing' ? 3.2 + n * 0.22 : 2.6 + n * 0.25;
      let nextSpark = 0.15;
      await flyTo(pl, new V3(t.x, 0, t.z), (1.2 + n * 0.18) / FAST, arcH, {
        on: raw => {
          if (style === 'plane' && prop) prop.rotation.z = Math.sin(raw * Math.PI * 2) * 0.25;
          if (style === 'wing' && prop) prop.scale.y = 1.25 + Math.sin(raw * Math.PI * 12) * 0.3;
          if ((style === 'rocket' || style === 'wing') && raw > nextSpark) {
            nextSpark += 0.16;
            confetti(pl.root.position.clone().setY(pl.root.position.y + 0.3), 12);
          }
        },
      });
      if (prop) pl.root.remove(prop);
      pl.piece.play('idle');
      pl.idx = target;
      SFX.land();
      confetti(pl.root.position.clone().setY(0.4), style === 'rocket' ? 45 : 22);
      if (BSTARS.has(pl.idx)) await SG.collectBonusStar(pl, pl.idx);
    } else {
      let cart = null;
      if (style === 'cart') {
        cart = new THREE.Mesh(CART_GEO, MAT);
        cart.scale.setScalar(1.15 / 1.25); cart.position.y = -0.42 / 1.25;
        pl.root.add(cart); pl.root.position.y = 0.42; SFX.rumble();
      }
      if (style === 'slip') { SFX.slip(); CAM.shake = 0.35; }
      if (style === 'wind') SFX.wind();
      while (pl.idx !== target) {
        const ni = pl.idx + dir, nt = TILES[ni];
        if (cart) cart.rotation.y = Math.atan2(nt.x - pl.root.position.x, nt.z - pl.root.position.z);
        await stepTo(pl, ni, (style === 'slip' ? 0.22 : 0.26) / FAST, style === 'cart' || style === 'slip' ? 0 : 0.45, {
          back: dir < 0 && style === 'hop',
          spin: style === 'slip' ? 14 : 0,
          y0: cart ? 0.42 : 0,
        });
        if (style === 'cart') SFX.tick(); else SFX.hop(1);
        if (BSTARS.has(ni)) await SG.collectBonusStar(pl, ni);
      }
      if (cart) { pl.root.remove(cart); pl.root.position.y = 0; }
    }
    pl.moving = false;
    layoutAll();
    await wait(0.2);
    return afterArrive(pl);
  }

  /* ---------- どうぐ使用処理 ---------- */
  async function useItem(pl, itemIdx) {
    const id = pl.items[itemIdx];
    if (!id) return false;
    const it = ITEMS[id];
    if (it.passive) {
      SG.toast('🛡️ おまもりは わるいマスで じどうで つかわれるよ！', 2.2);
      SFX.tick();
      return false;
    }

    if (id === 'dash') {
      if (pl.dashBonus > 0) { SG.toast('もう ダッシュぐつを はいてるよ！', 1.8); return false; }
      pl.items.splice(itemIdx, 1);
      pl.dashBonus = 2;
      SFX.item();
      SG.plSay(pl, 'item', 1.6);
      vo('z.use.dash');
      SG.ptext(pl, '👟 +2マス じゅんびOK！', it.c);
      SG.updPlayers();
      return false;
    }

    if (id === 'magnet') {
      pl.items.splice(itemIdx, 1);
      SFX.kira();
      SG.plSay(pl, 'item', 1.6);
      vo('z.use.magnet');
      const others = active().filter(q => q !== pl && q.stars > 0);
      let got = 0;
      if (others.length) {
        others.forEach(q => {
          q.stars--;
          got++;
          SG.ptext(q, '⭐−1 🧲', '#ff8fab');
        });
        SG.bigText(`🧲 ほしじしゃく！ ⭐+${got}`, 'gold', 1.4);
        SG.gainStars(pl, got);
      } else {
        SG.bigText('🧲 ほしじしゃく！ ⭐+3', 'gold', 1.4);
        SG.gainStars(pl, 3);
      }
      SG.updPlayers();
      await wait(1.0 / FAST);
      return false;
    }

    if (id === 'aim') {
      pl.items.splice(itemIdx, 1);
      SFX.item();
      SG.plSay(pl, 'item', 1.5);
      const bestDie = () => {
        const tgt = pl.letter ? GOALI : POSTI;
        const diff = tgt - pl.idx;
        if (diff >= 1 && diff <= 6) return diff;
        for (let d = 6; d >= 1; d--) if (PRIME(pl.idx + d)) return d;
        return 6;
      };
      const i = await SG.choose({
        who: `🎯 ${pl.name} の ねらいうち`, wc: pl.col,
        t: 'だしたい サイコロの めを えらぼう！',
        s: 'えらんだ めが かならず でるよ！',
        opts: ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'],
        cpu: pl.cpu, cpuPick: () => bestDie() - 1,
        v: 'z.use.aim',
      });
      pl.aimVal = i + 1;
      SG.updPlayers();
      return 'roll'; // そのままロールへ進む！
    }

    if (id === 'double') {
      pl.items.splice(itemIdx, 1);
      SFX.item();
      SG.plSay(pl, 'item', 1.5);
      vo('z.use.double');
      SG.ptext(pl, '🎲 サイコロ 2こ！', it.c);
      SG.updPlayers();
      await wait(0.45 / FAST);
      return 'double'; // ⭐消費なしでサイコロ2個振りへ！
    }

    if (id === 'whistle') {
      const okTile = pl.idx >= 2 && pl.idx < GOALI && pl.idx !== POSTI;
      if (!okTile) {
        SG.toast('👻 ろうかに でてから つかってね！', 2.0);
        SFX.tick();
        return false;
      }
      pl.items.splice(itemIdx, 1);
      SFX.whistle();
      SG.plSay(pl, 'whistle', 1.6);
      vo('z.use.whistle');
      SG.bigText('👻 ぴーっ！ おばけ よぶえ！', 'gold', 1.4);
      SG.updPlayers();
      await wait(0.85 / FAST);
      await SG.summonGhost(pl);
      SG.updPlayers();
      return false;
    }

    if (id === 'wing') {
      pl.items.splice(itemIdx, 1);
      SFX.wing();
      SG.plSay(pl, 'wing', 1.6);
      vo('z.use.wing');
      SG.bigText('🌈 にじの はね！ 4マス！', 'rain', 1.5);
      SG.updPlayers();
      await wait(0.55 / FAST);
      const arrived = await moveBy(pl, 4, 'wing');
      SG.updPlayers();
      if (pl.done || arrived === 'goal') return 'done';
      return false;
    }
    return false;
  }

  /* ---------- ターン・サイコロ ---------- */
  function banner(pl) {
    return new Promise(res => {
      const el = $('banner');
      el.style.setProperty('--c', pl.col);
      el.querySelector('img').src = MEMBER_BY[pl.id].img || '';
      el.querySelector('span').textContent = `${pl.name} の ばん！`;
      el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      SFX.turn();
      vo('z.turn.' + pl.id);
      after(1.45 / FAST, () => { el.classList.remove('on'); res(); });
    });
  }

  async function rollPhase(pl) {
    pl.dashBonus = 0;
    pl.aimVal = 0;

    // CPU のどうぐ・サイコロ判断
    if (pl.cpu) {
      await wait(0.6 / FAST);
      await vwait(1);
      const magIdx = pl.items.indexOf('magnet');
      if (magIdx >= 0) await useItem(pl, magIdx);
      const wingIdx = pl.items.indexOf('wing');
      if (wingIdx >= 0 && Math.random() < 0.78) {
        const wr = await useItem(pl, wingIdx);
        if (wr === 'done' || pl.done) return 0;
      }
      const whIdx = pl.items.indexOf('whistle');
      if (whIdx >= 0 && pl.idx >= 2 && pl.idx < GOALI && pl.idx !== POSTI && SG.G.ghost && SG.G.ghost.pot >= 3 && Math.random() < 0.7) {
        await useItem(pl, whIdx);
      }
      const dblIdx = pl.items.indexOf('double');
      if (dblIdx >= 0 && Math.random() < 0.8) {
        await useItem(pl, dblIdx);
        return doRoll(pl, true, true);
      }
      const aimIdx = pl.items.indexOf('aim');
      if (aimIdx >= 0 && Math.random() < 0.75) {
        await useItem(pl, aimIdx);
        return doRoll(pl, false, false);
      }
      const dashIdx = pl.items.indexOf('dash');
      if (dashIdx >= 0 && Math.random() < 0.7) await useItem(pl, dashIdx);
      return doRoll(pl, pl.stars >= 3 && Math.random() < 0.55, false);
    }

    return new Promise(res => {
      const box = $('rollBox');
      const bar = $('itemBar');
      box.style.setProperty('--c', pl.col);
      $('rollWho').textContent = `${pl.name} の ばん`;
      let open = true;
      let busy = false;

      const renderBar = () => {
        $('bRoll2').style.display = pl.stars >= 3 ? '' : 'none';
        bar.innerHTML = '';
        if (pl.dashBonus > 0) {
          const sp = document.createElement('button');
          sp.className = 'ibtn passive';
          sp.style.setProperty('--ic', '#4fb0e8');
          sp.textContent = '👟 +2マス じゅんびOK！';
          bar.appendChild(sp);
        }
        pl.items.forEach((id, idx) => {
          const it = ITEMS[id];
          const b = document.createElement('button');
          b.className = 'ibtn' + (it.passive ? ' passive' : '');
          b.style.setProperty('--ic', it.c);
          b.textContent = it.passive ? `${it.e} ${it.n}（じどう）` : `${it.e} ${it.n} をつかう`;
          b.onclick = async () => {
            audioOn();
            if (!open || busy) return;
            busy = true;
            box.classList.remove('on');
            const actRes = await useItem(pl, idx);
            busy = false;
            if (!open) return;
            if (actRes === 'done' || pl.done) {
              open = false;
              $('bRoll').onclick = $('bRoll2').onclick = null;
              res(0);
              return;
            }
            if (actRes === 'roll') { go(false, false); return; }
            if (actRes === 'double') { go(true, true); return; }
            renderBar();
            box.classList.add('on');
          };
          bar.appendChild(b);
        });
      };

      renderBar();
      box.classList.add('on');
      if (pl.stars >= 3 && !pl.told2) { pl.told2 = true; vo('z.two', { q: 1 }); }
      for (const s of [11, 24]) after(s, () => { if (open && !busy) vo('z.nudge'); });

      const go = (dbl, freeDbl) => {
        if (!open || busy) return;
        open = false;
        hush();
        box.classList.remove('on');
        $('bRoll').onclick = $('bRoll2').onclick = null;
        res(doRoll(pl, dbl, freeDbl));
      };
      $('bRoll').onclick = () => { audioOn(); go(false, false); };
      $('bRoll2').onclick = () => { audioOn(); go(true, false); };
    });
  }

  async function doRoll(pl, dbl, freeDbl) {
    if (dbl) {
      if (!freeDbl) {
        pl.stars -= 3;
        SG.updPlayers();
        SG.ptext(pl, '⭐−3 サイコロ 2こ！', '#f4b400');
        SFX.sticker();
        vo('z.dbl');
      } else {
        SFX.sticker();
      }
    } else if (!pl.aimVal) {
      SG.plSay(pl, 'roll', 1.2);
    }

    const a = pl.aimVal || DBGD.next || randi(1, 6);
    const b = dbl ? (DBGD.next2 || randi(1, 6)) : 0;
    const bonus = pl.dashBonus || 0;
    pl.aimVal = 0;
    pl.dashBonus = 0;
    DBGD.next = DBGD.next2 = 0;

    await diceAnim(dbl ? [a, b] : [a], bonus);

    if (a === 6 || b === 6) pl.st.six += (a === 6 ? 1 : 0) + (b === 6 ? 1 : 0);

    // 修正済み：6-6の最大12＆ゾロ目の特別演出に正しく到達する！
    if (dbl && a === b) {
      pl.st.zoro++;
      if (a === 6) {
        SG.bigText('🌈 さいだい12 ＆ ゾロめ！ ⭐+3', 'rain', 1.7);
        SFX.fanfare('g');
        SG.gainStars(pl, 3);
        SG.plSay(pl, 'six');
        await vwait(1);
        vo('z.zoro12');
        await wait(1.4 / FAST);
      } else {
        SG.bigText('ゾロめ！ ⭐+2', 'rain', 1.5);
        SFX.kira();
        SG.gainStars(pl, 2);
        await vwait(1);
        vo('z.zoro');
        await wait(1.2 / FAST);
      }
    } else if (!dbl && a === 6) {
      SG.bigText('6だ！ ぐーんと すすめ！', 'gold', 1.2);
      SFX.six();
      SG.plSay(pl, 'six');
      await wait(0.5 / FAST);
    }
    return a + b + bonus;
  }

  async function gameLoop(myG) {
    while (SG.G === myG && !SG.G.over) {
      const pl = SG.G.players[SG.G.cur];
      if (!pl.done) await playTurn(pl);
      if (SG.G !== myG) return;
      if (await checkEnd()) break;
      const was = SG.G.cur;
      let n = 0;
      do {
        SG.G.cur = (SG.G.cur + 1) % SG.G.players.length;
        n++;
      } while (SG.G.players[SG.G.cur].done && n <= SG.G.players.length);
      if (SG.G.cur <= was) {
        SG.G.round++;
        await SG.roundEnd();
        if (SG.G !== myG) return;
      }
    }
    if (SG.G === myG) showResult();
  }

  async function playTurn(pl) {
    const G = SG.G;
    G.turnN++;
    pl.turns++;
    if (CAM.over) setOver(false);
    focus(pl);
    SG.updPlayers();
    await vwait(1.6);
    if (!SG.G || !SG.G.players.includes(pl)) return;
    MARK.visible = true;
    await banner(pl);

    const lf = GOALI - pl.idx;
    if (pl.letter && !pl.rest) {
      if (!G.spurt && lf <= 10) {
        G.spurt = true;
        SG.bigText('🔥 ラストスパート！', 'gold', 1.5);
        vo('z.half', { q: 1 });
        SG.plSay(pl, 'spurt', 1.8);
      } else if (lf <= 6) {
        vo('z.near' + lf, { q: 1 });
      }
    }

    if (pl.rest > 0) {
      pl.rest--;
      pl.st.rest++;
      pl.zz.visible = pl.rest > 0;
      SFX.zzz();
      SG.updPlayers();
      await SG.card({ e: '😴', t: `${pl.name} は おやすみ`, s: 'つぎの ばんまで まってね', c: '#c9d6ff', dur: 1.9, v: 'z.rest.' + pl.id });
      SG.plSay(pl, 'rest');
      await wait(0.6 / FAST);
      return;
    }

    let rolls = 0;
    do {
      pl.bonusRoll = false;
      rolls++;
      if (rolls > 1) {
        SG.bigText('もういっかい！', 'gold', 1.1);
        await vwait(1.5);
        vo('z.again');
        await wait(0.8 / FAST);
      }
      const r = await rollPhase(pl);
      if (pl.done || r <= 0) break;
      const res = await moveByDice(pl, r);
      if (pl.done) break;
      if (!res) await SG.landEvent(pl);
      if (pl.done) break;
      SG.updPlayers();
    } while (pl.bonusRoll && rolls < 4);
    pl.bonusRoll = false;
    SG.updPlayers();
  }

  async function checkEnd() {
    const G = SG.G;
    const act = active(), n = G.players.length;
    if (!act.length) { G.over = true; return true; }
    if (n > 1 && act.length === 1 && !G.asked) {
      G.asked = true;
      const last = act[0];
      const i = await SG.choose({
        t: `のこりは ${last.name} だけ！\nさいごまで あそぶ？`,
        opts: ['🎲 さいごまで あそぶ', '🏆 けっかを みる'],
        cpu: false,
        v: 'z.last',
      });
      if (i === 1) {
        last.done = true; last.rank = ++G.finished; last.unfinished = true; G.over = true;
        return true;
      }
    }
    return false;
  }

  /* ---------- ポスト到着（名前呼び＋ビリ応援ギミック！） ---------- */
  function postUI(cpu) {
    return new Promise(res => {
      const el = $('postUI'), btn = $('poBtn'), lab = $('poLab');
      let n = 0;
      el.classList.add('on');
      lab.textContent = 'ポストを 3かい タップして あけよう！';
      btn.textContent = '📮 タップ！';
      vo('z.posttap');
      const tap = () => {
        n++; SFX.creak(n);
        postDoor.rotation.y = -n * 0.45;
        glowMat.opacity = n * 0.25;
        glow.scale.setScalar(0.2 + n * 0.25);
        CAM.shake = 0.12;
        lab.textContent = ['', 'ドキドキ…', 'あと 1かい！'][n] || '';
        if (n < 3) vo('z.post' + n);
        if (n >= 3) { btn.onclick = null; el.classList.remove('on'); res(); }
      };
      btn.onclick = () => { audioOn(); if (!cpu) tap(); };
      if (cpu) { after(0.7, tap); after(1.4, tap); after(2.1, tap); }
    });
  }

  async function postSeq(pl) {
    camFixed(new V3(-1.55, 2.5, -152.4), new V3(0.75, 0.75, -157.4), 3);
    pl.piece.setYaw(Math.atan2(POST_X - pl.root.position.x, POST_Z - pl.root.position.z));
    SFX.heart();
    SG.bigText('📮 ポスト とうちゃく！', 'gold', 1.4);
    await vwait(1);
    vo('z.post.' + pl.id);
    if (SG.SHOKUIN) {
      SG.SHOKUIN.play('wave');
      SG.say(SG.SHOKUIN, 'hi.' + (VARS['shokuin.hi.' + pl.id] ? pl.id : 'x'), 1.8);
    }
    await wait(1.2 / FAST);
    await vwait(3);
    SFX.drum();
    await postUI(pl.cpu);

    const r = Math.random();
    const kind = DBGD.letter || (r < 0.12 ? 'r' : r < 0.4 ? 'g' : 'n');
    DBGD.letter = null;
    const L = LETTERS[kind];
    raysMat.opacity = 1; glowMat.opacity = 1;
    SFX.fanfare(kind);
    SG.postEnv.geometry = ENV_GEO[kind];
    SG.postEnv.visible = true;
    const env = new THREE.Mesh(ENV_GEO[kind], MAT);
    env.position.set(POST_X, 0.55, POST_Z + 0.3);
    env.scale.setScalar(1.4);
    scene.add(env);
    confetti(new V3(POST_X, 1.2, POST_Z + 0.6), kind === 'n' ? 40 : 90);
    tween(1.3, (k, raw) => { env.position.y = 0.55 + raw * 1.0; env.rotation.y = raw * Math.PI * 4; raysMat.rotation = raw * 2; });

    await SG.card({
      e: L.e, t: `${L.n} ゲット！`,
      s: `⭐+${L.st}` + (kind === 'r' ? '\nさらに もういっかい サイコロ！' : '') + '\n2ねん1くみに もどろう！',
      c: L.c, dur: 2.4, v: 'z.letter.' + kind,
    });

    const fr = env.position.clone(), to = headPos(pl, 0.3).clone();
    tween(0.5, (k, raw) => { env.position.lerpVectors(fr, to, raw); }, () => scene.remove(env));
    await wait(0.5);
    pl.letter = kind;
    pl.env.geometry = ENV_GEO[kind];
    pl.env.visible = true;
    SG.gainStars(pl, L.st, '');
    if (kind === 'r') pl.bonusRoll = true;
    SG.plSay(pl, 'post', 1.8);
    if (SG.SHOKUIN) SG.say(SG.SHOKUIN, kind === 'n' ? 'n' : 'g', 1.8);
    tween(0.6, k => { postDoor.rotation.y = lerp(-1.35, 0, k); raysMat.opacity = 1 - k; glowMat.opacity = 1 - k; }, () => { SG.postEnv.visible = false; glow.scale.setScalar(0.2); });
    SG.updPlayers();
    await wait(1 / FAST);

    // 逆転応援ギミック：最初にポストへ着いたとき、大きく遅れている人にダッシュぐつを応援プレゼント！
    const G = SG.G;
    if (!G.helped && G.players.length > 1) {
      G.helped = true;
      const others = active().filter(q => q !== pl);
      if (others.length) {
        const tail = others.reduce((a, b) => (b.idx < a.idx ? b : a), others[0]);
        if (POSTI - tail.idx >= 9 && tail.items.length < 3) {
          focus(tail);
          await wait(0.5 / FAST);
          vo('z.help.' + tail.id);
          await SG.giveItem(tail, 'dash', false);
          await wait(0.6 / FAST);
        }
      }
    }
    focus(pl);
  }

  /* ---------- ゴール（1〜5人完全対応） ---------- */
  async function goalSeq(pl) {
    pl.done = true;
    pl.rank = ++SG.G.finished;
    SG.updPlayers();
    camFixed(new V3(-5.2, 3.9, -7.4), new V3(-5.2, 0.9, -0.4), 3);
    const rk = pl.rank;
    const md = ['🥇', '🥈', '🥉', '🎉', '🎉'][rk - 1] || '🏅';
    SFX.fanfare(rk === 1 ? 'r' : 'g');
    SFX.cheer();
    SG.bigText(`${md} ${rk}い で ゴール！`, rk === 1 ? 'rain' : 'gold', 2.4);
    vo((SG.G.players.length === 1 ? 'z.goal.' : `z.goal${Math.min(5, rk)}.`) + pl.id);
    shuffle(CLASSMATES.slice()).slice(0, 3).forEach((p, i) => voPlus(SG.nv(p) + '.okaeri', 0.38, 0.15 + i * 0.12));
    CLASSMATES.forEach((p, i) => after(i * 0.08, () => p.play('cheer')));
    if (SG.CTEACH) {
      SG.CTEACH.play('wave');
      SG.say(SG.CTEACH, 'goal.' + (VARS['tE.goal.' + pl.id] ? pl.id : 'x'), 2.6);
    }
    for (let i = 0; i < 4; i++) after(i * 0.45, () => { confetti(new V3(rand(-7.5, -3), 1.6, rand(-6, -1)), 45); SFX.kira(); });
    await wait(1.4 / FAST);

    const p = PODIUM[Math.min(PODIUM.length - 1, rk - 1)];
    const to = new V3(p.x, p.h, p.z);
    pl.moving = true;
    pl.env.visible = false;
    await flyTo(pl, to, 0.9, 1.4);
    pl.root.position.copy(to);
    pl.piece.setYaw(Math.PI);
    pl.piece.play('cheer');
    SFX.land();
    SG.plSay(pl, 'goal');
    confetti(to.clone().setY(1.5), 60);
    if (pl.letter) {
      const e = new THREE.Mesh(ENV_GEO[pl.letter], MAT);
      e.position.set(0, pl.piece.h * 0.62, 0.2);
      e.rotation.y = Math.PI;
      pl.piece.g.add(e);
    }
    await wait(2 / FAST);
    await vwait(4);
    CLASSMATES.forEach(q => q.play('sit'));
    pl.piece.play('wave');
    pl.moving = false;
    SG.updPlayers();
    MARK.visible = false;
  }

  /* ---------- 結果発表 ---------- */
  function showResult() {
    const G = SG.G;
    G.over = true;
    MARK.visible = false;
    SG.state = 'result';
    $('rollBox').classList.remove('on');
    $('feverBar').classList.remove('on');
    camFixed(new V3(-5.2, 2.3, -5.6), new V3(-5.2, 0.35, -0.5), 2.5);

    const pls = G.players.slice().sort((a, b) => a.rank - b.rank);
    const AW = [
      { t: '🏆 ゆうしょう', f: p => (p.rank === 1 && !p.unfinished ? 1 : 0) },
      { t: '⭐ スターはかせ', f: p => p.stars },
      { t: '🎮 ミニゲーム おう', f: p => p.st.miniW || 0 },
      { t: '🌟 スター キャッチャー', f: p => p.st.bstar || 0 },
      { t: '🚀 わくわく チャレンジャー', f: p => p.st.chal || 0 },
      { t: '🙌 なかよしで しょう', f: p => p.st.hi5 },
      { t: '🎲 サイコロ めいじん', f: p => p.st.six + p.st.zoro * 2 },
      { t: '🎒 どうぐ マスター', f: p => p.st.items + p.st.guards },
      { t: '🐌 がんばったで しょう', f: p => p.st.back },
      { t: '😴 おやすみ めいじん', f: p => p.st.rest },
      { t: '👟 てくてく めいじん', f: p => p.st.fwd },
    ];
    const got = new Map();
    for (const a of AW) {
      const cand = pls.filter(p => !got.has(p));
      if (!cand.length) break;
      const best = cand.reduce((x, y) => (a.f(y) > a.f(x) ? y : x), cand[0]);
      if (a.f(best) > 0) got.set(best, a.t);
    }
    pls.forEach(p => { if (!got.has(p)) got.set(p, '🎉 よく がんばったで しょう'); });

    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    const L = $('resL');
    L.innerHTML = '';
    pls.forEach((p, i) => {
      const d = document.createElement('div');
      d.className = 'rrow';
      d.style.setProperty('--c', p.col);
      d.style.animationDelay = i * 0.22 + 's';
      d.innerHTML = `<div class="md">${p.unfinished ? '🏃' : (medals[p.rank - 1] || '🏅')}</div><img src="${MEMBER_BY[p.id].img}" alt=""><div class="rn"><b></b><span class="aw"></span></div><div class="rs">⭐${p.stars}<br>${p.letter ? LETTERS[p.letter].e : ''}</div>`;
      d.querySelector('b').textContent = (p.cpu ? '🤖' : '') + p.name;
      d.querySelector('.aw').textContent = got.get(p);
      L.appendChild(d);
    });

    const solo = G.players.length === 1;
    const w = pls[0];
    $('resT').textContent = solo ? `🎉 ゴール！ ${G.turnN}ターン` : `🎉 ${w.name} の かち！`;
    SV.plays++;
    if (!solo && !w.cpu) SV.wins[w.name] = (SV.wins[w.name] || 0) + 1;
    let rec = false;
    if (solo && (!SV.best || G.turnN < SV.best)) { SV.best = G.turnN; rec = true; }
    SV.hist.unshift({ d: new Date().toLocaleDateString('ja-JP'), w: w.name, n: G.players.length, t: G.turnN });
    SV.hist = SV.hist.slice(0, 20);
    persist();

    // safeTimeout でゲーム切替後の誤発火を完全に防止
    safeTimeout(() => {
      if (SG.state !== 'result') return;
      $('result').classList.add('on');
      SFX.cheer();
      if (solo) {
        if (rec) vo('z.newrec');
        vo(VARS['z.t' + G.turnN] ? 'z.t' + G.turnN : 'z.tx', { q: 1 });
      } else {
        vo('z.win.' + w.id);
        vo(w.id + '.win');
      }
      if (rec) SG.bigText('🎊 しんきろく！', 'rain', 2.2);
      for (let i = 0; i < 5; i++) {
        safeTimeout(() => confetti(new V3(rand(-7, -3.4), 2.2, rand(-1, 1)), 40), i * 350);
      }
    }, 3200);

    CLASSMATES.forEach(p => p.play('cheer'));
    SG.bigText('🎉 けっか はっぴょう！', 'rain', 2.6);
    SFX.drum();
    vo('z.result');
    G.players.forEach(p => { p.tag.style.display = 'none'; });
  }

  /* ---------- ゲーム開始・リセット・イントロ ---------- */
  function clearGame() {
    SG.gameGen++; // 古い非同期タイマーを無効化
    TW.length = 0;
    SG.GOBJ.forEach(o => o.kill());
    SG.GOBJ.length = 0;
    SG.clearBubbles();
    for (const k in TNPC) delete TNPC[k];
    ['card', 'cho', 'reel', 'tim', 'qte', 'postUI', 'fishUI', 'mini', 'miniMenu', 'result', 'pause'].forEach(id => $(id).classList.remove('on'));
    if ($('mQuit')) $('mQuit').classList.remove('on');
    if ($('mMeter')) $('mMeter').classList.remove('on');
    $('rollBox').classList.remove('on');
    $('feverBar').classList.remove('on');
    $('plist').innerHTML = '';
    postDoor.rotation.y = 0;
    glowMat.opacity = 0;
    raysMat.opacity = 0;
    if (SG.postEnv) SG.postEnv.visible = false;
    if (SG.goldFish) SG.goldFish.visible = false;
    SG.fishExcited = false;
    clearBonusStars();
    clearConfetti();
    hush();
    SG.paused = false;
    SG.DICE_VIS = false;
    SG.DICE.forEach(m => { m.visible = false; m.userData.sh.visible = false; });
    if (CAM.over) setOver(false);
  }

  function selectedMembers() {
    return MEMBERS.filter(m => SV.roster[m.id] && SV.roster[m.id] !== 'off').map(m => ({
      id: m.id,
      cpu: SV.roster[m.id] === 'cpu',
    }));
  }

  function startGame() {
    audioOn();
    const list = selectedMembers();
    if (!list.length) return;
    clearGame();
    const G = (SG.G = {
      players: [], cur: 0, turnN: 0, finished: 0, over: false, asked: false,
      round: 0, ghost: null, mini: false, spurt: false, fever: 0, helped: false, mbag: [],
    });
    list.forEach(s => vload(s.id));
    list.forEach((s, i) => G.players.push(makePlayer(i, s.id, s.cpu)));
    setupNPCs(G.players);
    SG.makeGhost();
    // 最初のラッキースターを廊下の行きコースに1個配置！
    spawnBonusStar(randi(5, 19));
    layoutAll(true);
    G.players.forEach(pl => pl.piece.setYaw(Math.PI * 0.5));
    ['title', 'setup', 'result'].forEach(id => $(id).classList.remove('on'));
    document.body.classList.add('play');
    SG.state = 'play';
    SG.mapResize();
    SG.updPlayers();
    bgmOn();
    const myG = G;
    intro(myG).then(() => { if (SG.G === myG) gameLoop(myG); });
  }

  function intro(myG) {
    return new Promise(res => {
      const T = $('introT'), sk = $('skip');
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        T.classList.remove('on'); sk.classList.remove('on'); sk.onclick = null;
        hush();
        if (SG.G === myG) focus(SG.G.players[0]);
        res();
      };
      if (SV.plays >= 3 && SG.G.players.length === 1) {
        vo('z.start');
        after(Math.max(0.1, SG.voiceLeft()) / FAST, fin);
        return;
      }
      sk.classList.add('on');
      sk.onclick = () => { audioOn(); fin(); };
      const line = (t, s) => {
        T.textContent = t; T.classList.remove('on'); void T.offsetWidth; T.classList.add('on'); vo(s);
      };
      camFixed(new V3(-5.5, 6, -9.5), new V3(-5.5, 0.5, -1.2), 5);
      CAM.p.copy(CAM.tp); CAM.l.copy(CAM.tl);
      line('2ねん1くみから スタートなのだ！', 'z.intro1');
      SG.G.players.forEach(pl => pl.piece.play('wave'));
      after(2.6, () => {
        if (done) return;
        CAM.mode = 'fixed'; CAM.k = 1;
        tween(4.6, (k, raw) => { if (done) return; const z = lerp(-8, -150, raw); CAM.tp.set(7, 11, z + 6); CAM.tl.set(-1, 0, z - 8); });
        line('ろうかを どんどん すすんで…', 'z.intro2');
      });
      after(7.6, () => {
        if (done) return;
        camFixed(new V3(2.5, 4.2, -149), new V3(0.7, 0.7, -157.6), 3);
        line('ポストで てがみを とったら…', 'z.intro3');
        SFX.kira(); raysMat.opacity = 0.8;
        tween(1.6, k => { raysMat.rotation = k * 2; }, () => { raysMat.opacity = 0; });
      });
      after(10.6, () => {
        if (done) return;
        camFixed(new V3(-5.2, 5, -8.5), new V3(-5.2, 0.6, -0.8), 3);
        line('2ねん1くみに もどって ゴールなのだ！\nさきに ついた ひとの かちなのだ！', 'z.intro4');
        SFX.fanfare('n');
      });
      after(15.8, fin);
    });
  }

  function goTitle() {
    clearGame();
    SG.G = null;
    SG.state = 'title';
    CAM.mode = 'title';
    document.body.classList.remove('play');
    MARK.visible = false;
    $('title').classList.add('on');
    SG.refreshTitle();
    hush();
  }

  Object.assign(SG, {
    focus, camFixed, setOver, updCamera,
    active, tileOf, headPos, scr, updShieldVis, layoutAll,
    flyTo, clampTarget, moveBy, postSeq,
    selectedMembers, startGame, goTitle,
  });
})();
