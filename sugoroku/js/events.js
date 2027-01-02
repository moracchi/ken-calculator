/* =====================================================================
   events.js — マスイベント・新ギミック（どうぐ/すいそう/フィーバー）・ろうかおばけ
   ===================================================================== */
(function () {
  'use strict';

  const SG = window.SG;
  if (SG.NO_THREE) return;

  const { THREE } = window;
  const {
    $, rand, randi, pick, lerp, damp, shuffle,
    V3, FAST, DBGD, TT, ITEMS, ITEM_KEYS, RIDDLES, PRIME,
    tween, after, wait, safeTimeout,
    audioOn, SFX, vo, vdisp, vwait, VARS,
    scene, GB, MAT, AQ, TILES, POSTI, GOALI,
    SHADOW_GEO, SHADOW_MAT, EXC_MAT, BALL_GEO, BALL_MATS,
    emojiMat, confetti,
    TNPC,
  } = SG;

  /* ---------- どうぐ獲得＆おまもり自動ガード ---------- */
  async function giveItem(pl, itemId, silentCard) {
    const id = itemId || pick(ITEM_KEYS);
    const it = ITEMS[id];
    if (pl.items.length >= 3) {
      if (!silentCard) {
        await SG.card({ e: '🎒', t: 'どうぐが いっぱい！', s: 'かわりに ⭐+2！', c: '#ffe066', dur: 1.7, v: 'z.itemfull' });
      }
      SG.gainStars(pl, 2);
      return false;
    }
    pl.items.push(id);
    pl.st.items++;
    SFX.item();
    SG.updPlayers();
    SG.updShieldVis(pl);
    if (!silentCard) {
      await SG.card({ e: it.e, t: `${it.n} ゲット！`, s: it.d, c: it.c, dur: 2.0, v: 'z.item.' + id });
    }
    SG.ptext(pl, `${it.e} ${it.n}`, it.c);
    return true;
  }

  // わるいマスのときに「おまもり」を持っていれば自動ガード！
  async function tryGuard(pl, label) {
    const idx = pl.items.indexOf('guard');
    if (idx < 0) return false;
    pl.items.splice(idx, 1);
    pl.st.guards++;
    SG.updPlayers();
    SG.updShieldVis(pl);
    SFX.guard();
    confetti(pl.root.position.clone().setY(0.9), 40);
    SG.bigText('🛡️ おまもり ガード！', 'gold', 1.4);
    SG.plSay(pl, 'guard', 1.8);
    await SG.card({ e: '🛡️', t: 'おまもりが ひかった！', s: `${label} を ふせいだ！`, c: '#7bd389', dur: 1.9, v: 'z.use.guard' });
    return true;
  }

  /* ---------- ハイタッチ（キャラ同士の掛け合い！） ---------- */
  async function hi5(pl) {
    const t = SG.tileOf(pl);
    if (t.side === 'room' || t.type === 'post') return;
    const mates = SG.G.players.filter(q => q !== pl && !q.done && q.idx === pl.idx);
    if (!mates.length) return;
    SFX.clap();
    SG.bigText('ハイタッチ！ 🙌', 'gold', 1.3);
    vo('z.hi5');
    // 向き合ってハイタッチ＆順番に掛け合いセリフ！
    pl.piece.play('hi5');
    SG.plSay(pl, 'hi5', 1.6);
    mates.forEach((q, idx) => {
      q.piece.play('hi5');
      SG.gainStars(q, 1);
      q.st.hi5++;
      if (idx === 0) after(0.65 / FAST, () => SG.plSay(q, 'hi5', 1.6));
    });
    SG.gainStars(pl, 1);
    pl.st.hi5++;
    await wait(1.5 / FAST);
  }

  /* ---------- マス到着メインイベント ---------- */
  async function landEvent(pl) {
    const t = SG.tileOf(pl);
    const T = TT[t.type];
    await vwait(1.3);
    await hi5(pl);
    if (SG.G.ghost && SG.G.ghost.idx === pl.idx && !SG.G.ghost.away) await ghostMeet(pl);
    if (PRIME(t.i) && t.type !== 'post' && t.type !== 'goal') await primeEv(pl, t);

    switch (t.type) {
      case 'blank':
        vo('z.blank');
        SG.plSay(pl, 'walk', 1.8);
        SFX.squeak();
        await wait(0.6 / FAST);
        await vwait(3);
        break;
      case 'star':
        SFX.star();
        await SG.card({ e: '⭐', t: 'ほし ゲット！', s: '⭐ +1', c: '#ffe066', dur: 1.4, v: 'z.star' });
        SG.gainStars(pl, 1);
        if (Math.random() < 0.5) SG.plSay(pl, 'good');
        await wait(0.6 / FAST);
        break;
      case 'item':
        await itemEv(pl);
        break;
      case 'fish':
        await fishEv(pl);
        break;
      case 'plane':
        SFX.plane();
        await SG.card({ e: '✈️', t: 'かみひこうき！', s: 'のって 3マス すすむ！', c: T.c, dur: 1.7, v: 'z.plane' });
        SG.plSay(pl, 'good');
        await SG.moveBy(pl, 3, 'plane');
        break;
      case 'cart':
        await SG.card({ e: '🛒', t: 'だいしゃが きた！', s: 'のせてもらって 2マス すすむ', c: T.c, dur: 1.7, v: 'z.cart' });
        SG.plSay(pl, 'good');
        await SG.moveBy(pl, 2, 'cart');
        break;
      case 'wet':
        if (await tryGuard(pl, 'ぬれた ゆか')) break;
        SFX.slip();
        await SG.card({ e: '💧', t: 'つるーん！', s: 'ぬれた ゆかで すべって\n2マス もどる', c: T.c, dur: 1.7, v: 'z.wet' });
        SG.plSay(pl, 'bad');
        await SG.moveBy(pl, -2, 'slip');
        break;
      case 'wind': {
        if (await tryGuard(pl, 'つよい かぜ')) break;
        SFX.wind();
        await SG.card({ e: '🌬️', t: 'ぴゅーっ！ かぜ！', s: 'てがみが とばされた！\nおいかけて 3マス もどる', c: T.c, dur: 1.8, v: 'z.wind' });
        SG.plSay(pl, 'bad');
        const target = SG.clampTarget(pl, pl.idx - 3);
        const tt = TILES[target];
        const sp = new THREE.Sprite(emojiMat('✉️'));
        sp.scale.set(0.6, 0.6, 0.6);
        const fr = SG.headPos(pl, 0.2).clone();
        sp.position.copy(fr);
        scene.add(sp);
        pl.env.visible = false;
        tween(
          0.9 / FAST,
          (k, raw) => {
            sp.position.set(lerp(fr.x, tt.x, raw), fr.y + Math.sin(raw * Math.PI * 3) * 0.5, lerp(fr.z, tt.z, raw));
            sp.material.rotation = raw * 12;
          },
          () => scene.remove(sp)
        );
        await wait(0.5 / FAST);
        await SG.moveBy(pl, -3, 'wind');
        pl.env.visible = !!pl.letter;
        SFX.pick();
        SG.plSay(pl, 'catch', 1.4);
        break;
      }
      case 'teacher': {
        if (await tryGuard(pl, 'せんせいの ちゅうい')) break;
        const n = TNPC[t.i];
        if (n) {
          n.play('point');
          const ex = new THREE.Sprite(EXC_MAT);
          ex.scale.set(0.5, 0.5, 0.5);
          ex.position.set(0, n.h + 0.35, 0);
          n.g.add(ex);
          after(2.4, () => n.g.remove(ex));
          SG.say(n, 'scold', 2.2);
        }
        SFX.scold();
        pl.piece.play('bow');
        await SG.card({ e: '👩‍🏫', t: 'せんせいに ちゅうい！', s: '「ろうかは あるこうね」\n1かい やすみ', c: T.c, dur: 2.1, v: 'z.teacher' });
        pl.rest = 1;
        pl.zz.visible = true;
        break;
      }
      case 'bell':
        SFX.bell(0);
        safeTimeout(() => SFX.bell(1), 250);
        await SG.card({ e: '🔔', t: 'りんりーん！', s: 'すずが なった！\nもういっかい サイコロ！', c: T.c, dur: 1.7, v: 'z.bell' });
        pl.bonusRoll = true;
        break;
      case 'janken':
        await jankenEv(pl, t);
        break;
      case 'riddle':
        await riddleEv(pl, t);
        break;
      case 'lucky':
        await luckyEv(pl);
        break;
      case 'swap':
        await swapEv(pl);
        break;
      case 'kocho':
        await kochoEv(pl, t);
        break;
      case 'ball':
        await ballEv(pl, t);
        break;
      case 'housou':
        await housouEv(pl);
        break;
      case 'mini':
        await miniTileEv(pl);
        break;
      case 'treasure':
        await treasureEv(pl);
        break;
      case 'rocket':
        await rocketEv(pl);
        break;
    }
    SG.updPlayers();
  }

  /* ---------- そすうマス ---------- */
  async function primeEv(pl, t) {
    SFX.kira();
    const k = 'z.p' + t.i;
    await SG.card({ e: '🔢', t: `${t.i} は そすう！`, s: vdisp(k) + '\n⭐+1', c: '#ff9f1c', dur: 2.4, v: k });
    SG.gainStars(pl, 1);
    await wait(0.7 / FAST);
  }

  /* ---------- 新ギミック①：どうぐマス ---------- */
  async function itemEv(pl) {
    SFX.kira();
    if (pl.items.length >= 3) {
      await giveItem(pl, null, false);
      return;
    }
    vo('z.itembox');
    const list = ITEM_KEYS.map(id => ({ e: ITEMS[id].e, t: ITEMS[id].n, id }));
    // おまもりを既に持っている場合は別のどうぐを優先
    const pool = list.filter(x => !(x.id === 'guard' && pl.items.includes('guard')));
    const chosen = pick(pool.length ? pool : list);
    const winIdx = list.findIndex(x => x.id === chosen.id);
    await reel(list, winIdx, '🎒 どうぐ ボックス！');
    await giveItem(pl, chosen.id, false);
    SG.plSay(pl, 'good');
    await wait(0.5 / FAST);
  }

  /* ---------- 新ギミック②：すいそうマス（3Dすいそうの魚にエサやり！） ---------- */
  function fishTapUI(cpu) {
    return new Promise(res => {
      const el = $('fishUI'), btn = $('fiBtn'), lab = $('fiLab');
      el.classList.add('on');
      lab.textContent = 'すいそうの おさかなに エサを あげよう！';
      btn.textContent = '🐟 エサを あげる！';
      let done = false;
      const go = () => {
        if (done) return;
        done = true;
        btn.onclick = null;
        el.classList.remove('on');
        res();
      };
      btn.onclick = () => { audioOn(); if (!cpu) go(); };
      if (cpu) after(1.0 / FAST, go);
    });
  }

  async function fishEv(pl) {
    // カメラを3Dすいそう正面（脇道の内側）へズーム！
    SG.camFixed(new V3(AQ.xc + 0.5, 1.55, -146.45), new V3(AQ.xc, 1.05, AQ.zc), 3.2);
    SG.bigText('🐟 すいそう タイム！', 'gold', 1.4);
    vo('z.fish');
    await wait(1.0 / FAST);
    await fishTapUI(pl.cpu);

    SG.fishExcited = true;
    SFX.splash();
    SG.plSay(pl, 'fish', 1.8);
    confetti(new V3(AQ.xc, AQ.y1 + 0.15, AQ.zc), 35);

    const isGold = Math.random() < 0.38;
    const gf = SG.goldFish;
    if (isGold && gf) {
      gf.visible = true;
      tween(1.4 / FAST, (k, raw) => {
        gf.position.set(AQ.xc, AQ.y0 + 0.25 + Math.sin(raw * Math.PI) * 0.65, AQ.zc + 0.05);
        gf.rotation.y = raw * Math.PI * 4;
      }, () => { gf.visible = false; });
      SFX.fanfare('g');
      confetti(new V3(AQ.xc, AQ.y1 + 0.3, AQ.zc), 65);
      await SG.card({ e: '🐠', t: 'きんの おさかな！', s: 'だいあたり！ ⭐+3 ＆ どうぐ ゲット！', c: '#ffd23f', dur: 2.3, v: 'z.fishgold' });
      SG.gainStars(pl, 3);
      await wait(0.6 / FAST);
      await giveItem(pl, null, false);
    } else {
      SFX.good();
      await SG.card({ e: '🐟', t: 'おさかな よろこんでる！', s: 'エサを あげて ⭐+2！', c: '#9de4ff', dur: 2.0, v: 'z.fishok' });
      SG.gainStars(pl, 2);
    }
    SG.fishExcited = false;
    await wait(0.6 / FAST);
    SG.focus(pl);
  }

  /* ---------- じゃんけん・なぞなぞ ---------- */
  const HANDS = ['✊', '✌️', '✋'];
  const HANDN = ['グー', 'チョキ', 'パー'];

  async function jankenEv(pl, t) {
    const n = TNPC[t.i];
    if (n) { n.play('wave'); SG.say(n, 'janhi', 1.6); }
    await wait(0.6 / FAST);
    const jv = n ? SG.nv(n) : 'kidA';
    for (let round = 0; round < 3; round++) {
      const i = await SG.choose({
        who: 'ともだちと じゃんけん', wc: pl.col,
        t: round ? 'あいこで…' : 'じゃんけん…',
        s: 'かったら 3マス すすむ！',
        opts: HANDS.map((h, k) => `<span style="font-size:40px">${h}</span>${HANDN[k]}`),
        cpu: pl.cpu, cpuPick: () => randi(0, 2),
        v: jv + (round ? '.aiko' : '.janq'),
      });
      const o = randi(0, 2);
      const res = i === o ? 0 : (o - i + 3) % 3 === 1 ? 1 : -1;
      SG.bigText(`${HANDS[i]}  VS  ${HANDS[o]}`, '', 1.2);
      vo(jv + (round ? '.sho' : '.pon'), { now: 1 });
      SFX.clap();
      await wait(1.1 / FAST);
      if (res === 1) {
        SFX.win();
        if (n) { n.play('bow'); SG.say(n, 'janL', 1.6); }
        pl.piece.play('cheer');
        await SG.card({ e: '🎉', t: 'かったー！', s: '3マス すすむ！', c: '#ffc6de', dur: 1.5, v: 'z.janwin' });
        pl.piece.play('idle');
        SG.plSay(pl, 'good');
        await SG.moveBy(pl, 3, 'hop');
        return;
      }
      if (res === -1) {
        SFX.lose();
        if (n) { n.play('cheer'); SG.say(n, 'janW', 1.6); after(1.5, () => n.play('idle')); }
        await SG.card({ e: '😣', t: 'まけちゃった…', s: 'また こんど しょうぶ！', c: '#ffc6de', dur: 1.5, v: 'z.janlose' });
        return;
      }
      await wait(0.3 / FAST);
    }
    await SG.card({ e: '🤝', t: 'ずっと あいこ！', s: 'なかよしの ⭐+1', c: '#ffc6de', dur: 1.5, v: 'z.jandraw' });
    SG.gainStars(pl, 1);
  }

  async function riddleEv(pl, t) {
    const n = TNPC[t.i];
    if (n) { n.play('wave'); SG.say(n, 'ridhi', 1.6); }
    await wait(0.7 / FAST);
    const rv = n ? SG.nv(n) : 'kidD';
    SG.G.rid = SG.G.rid && SG.G.rid.length ? SG.G.rid : shuffle(RIDDLES.slice());
    const r = SG.G.rid.pop();
    const ri = RIDDLES.indexOf(r);
    const opts = shuffle([r.a, ...r.w]);
    const i = await SG.choose({
      who: '❓ なぞなぞ', wc: '#9d6bff', t: r.q, s: 'せいかいで 2マス すすむ！',
      opts, v: rv + '.rid' + ri, cpu: pl.cpu,
      cpuPick: () => (Math.random() < 0.6 ? opts.indexOf(r.a) : randi(0, 2)),
    });
    if (opts[i] === r.a) {
      SFX.good();
      if (n) { n.play('hi5'); SG.say(n, 'ridok', 1.6); }
      await SG.card({ e: '⭕', t: 'せいかい！', s: `こたえは「${r.a}」\n2マス すすむ！`, c: '#d9c2ff', dur: 1.8, v: 'z.ridok' });
      await SG.moveBy(pl, 2, 'hop');
    } else {
      SFX.empty();
      if (n) SG.say(n, 'ridng', 1.4);
      await SG.card({ e: '❌', t: 'ざんねん！', s: `こたえは「${r.a}」でした`, c: '#d9c2ff', dur: 2, v: 'z.ridng' + ri });
    }
  }

  /* ---------- ラッキーボックス（ルーレットに「どうぐ」「フィーバー」追加！） ---------- */
  const LUCKY = [
    { e: '🚀', t: '3マス すすむ', k: 'f3', w: 2.5 },
    { e: '⭐', t: 'ほし 3こ', k: 's3', w: 2.5 },
    { e: '🎒', t: 'どうぐ ゲット', k: 'item', w: 2.4 },
    { e: '🎲', t: 'もういっかい！', k: 'again', w: 2 },
    { e: '✨', t: 'フィーバー！', k: 'fever', w: 1.3 },
    { e: '🐌', t: '2マス もどる', k: 'b2', w: 1.6 },
    { e: '🌈', t: '5マス すすむ', k: 'f5', w: 1.1 },
    { e: '🎉', t: 'みんなに ⭐1', k: 'all1', w: 1.2 },
  ];

  function reel(items, win, titleText) {
    return new Promise(res => {
      const el = $('reel'), I = $('reelI');
      $('reelT').textContent = titleText || '🎁 ラッキーボックス！';
      el.classList.add('on');
      const L = items.length;
      const st = randi(0, L - 1);
      const N = 22 + (((win - st) % L) + L) % L;
      let s = 0;
      const show = k => {
        const it = items[k % L];
        I.innerHTML = `<span>${it.e}</span>${it.t}`;
      };
      const step = () => {
        show(st + s);
        SFX.roul();
        if (s >= N) {
          I.classList.remove('hit'); void I.offsetWidth; I.classList.add('hit');
          SFX.win();
          after(1 / FAST, () => { el.classList.remove('on'); res(); });
          return;
        }
        s++;
        const u = s / N;
        after((0.045 + u * u * 0.33) / FAST, step);
      };
      step();
    });
  }

  async function luckyEv(pl) {
    SFX.kira();
    vo('z.lucky');
    const act = SG.active();
    const isLast = SG.G.players.length > 1 && act.every(q => q === pl || q.idx >= pl.idx);
    const W = LUCKY.map(x => (x.k === 'b2' ? (isLast ? 0.35 : x.w) : x.k === 'f5' ? (isLast ? 2.2 : x.w) : x.w));
    let r = Math.random() * W.reduce((a, b) => a + b, 0);
    let k = 0;
    for (; k < W.length - 1; k++) { r -= W[k]; if (r <= 0) break; }
    const it = LUCKY[k];
    await reel(LUCKY, k, '🎁 ラッキーボックス！');
    vo('z.l.' + it.k);
    if (it.k !== 'all1' && it.k !== 'item') SG.plSay(pl, it.k === 'b2' ? 'bad' : 'good');
    if (it.k === 'f3') await SG.moveBy(pl, 3, 'jump');
    else if (it.k === 'f5') { SG.bigText('🌈 だいあたり！', 'rain', 1.4); await wait(0.6 / FAST); await SG.moveBy(pl, 5, 'jump'); }
    else if (it.k === 's3') { SG.gainStars(pl, 3); await wait(1.1 / FAST); }
    else if (it.k === 'item') { await giveItem(pl, null, false); SG.plSay(pl, 'good'); }
    else if (it.k === 'fever') {
      SFX.fever();
      SG.G.fever = Math.max(SG.G.fever, 2);
      SG.updFeverUI();
      SG.bigText('✨ フィーバー タイム！', 'rain', 1.6);
      await wait(1.1 / FAST);
    }
    else if (it.k === 'again') { pl.bonusRoll = true; await wait(0.5 / FAST); }
    else if (it.k === 'b2') { SFX.lose(); await SG.moveBy(pl, -2, 'hop'); }
    else { SFX.cheer(); act.forEach(q => SG.gainStars(q, 1)); await wait(1.2 / FAST); }
  }

  /* ---------- 入れ替え・校長あいさつ・ボールよけ・校内放送 ---------- */
  async function swapEv(pl) {
    const others = SG.active().filter(q => q !== pl);
    if (!others.length) {
      await SG.card({ e: '🔄', t: 'いれかえ マス', s: 'いれかえる あいてが いないので\n⭐+2', c: '#c4f0ae', dur: 1.8, v: 'z.swapnone' });
      SG.gainStars(pl, 2);
      return;
    }
    await SG.card({ e: '🔄', t: 'いれかえ マス！', s: 'だれと ばしょを いれかえる？', c: '#c4f0ae', dur: 1.5, v: 'z.swap' });
    const opts = others.map(q => `<img src="${SG.MEMBER_BY[q.id].img}" alt="">${q.name}<small style="font-size:15px">（${q.idx}ばん）</small>`);
    const best = others.reduce((a, b) => (b.idx > a.idx ? b : a), others[0]);
    const i = await SG.choose({ who: '🔄 いれかえ', wc: '#4c9a5a', t: 'だれと いれかえる？', opts, cpu: pl.cpu, cpuPick: () => others.indexOf(best) });
    const q = others[i];
    if (q.idx === pl.idx) {
      await SG.card({ e: '😆', t: 'おなじ ばしょ だった！', s: 'なにも かわらないね', dur: 1.6, v: 'z.swapsame' });
      return;
    }
    SFX.swap();
    vo('z.swapgo');
    SG.bigText('いれかえ〜！', 'rain', 1.4);
    SG.camFixed(
      new V3((pl.root.position.x + q.root.position.x) / 2 + 6, 9, (pl.root.position.z + q.root.position.z) / 2 + 4),
      new V3((pl.root.position.x + q.root.position.x) / 2, 0, (pl.root.position.z + q.root.position.z) / 2),
      2.5
    );
    const a = TILES[pl.idx], b = TILES[q.idx];
    pl.moving = q.moving = true;
    const d = Math.abs(pl.idx - q.idx);
    await Promise.all([
      SG.flyTo(pl, new V3(b.x, 0, b.z), (1.4 + d * 0.03) / FAST, 3 + d * 0.06),
      SG.flyTo(q, new V3(a.x, 0, a.z), (1.4 + d * 0.03) / FAST, 2.4 + d * 0.05),
    ]);
    const letterChanged = pl.letter !== q.letter;
    [pl.idx, q.idx] = [q.idx, pl.idx];
    [pl.letter, q.letter] = [q.letter, pl.letter];
    pl.env.visible = !!pl.letter; q.env.visible = !!q.letter;
    if (pl.letter) pl.env.geometry = SG.ENV_GEO[pl.letter];
    if (q.letter) q.env.geometry = SG.ENV_GEO[q.letter];
    pl.moving = q.moving = false;
    SG.layoutAll();
    confetti(pl.root.position.clone().setY(0.5), 25);
    confetti(q.root.position.clone().setY(0.5), 25);
    SFX.kira();
    SG.focus(pl);
    SG.updPlayers();
    if (letterChanged) { SG.toast('てがみも いっしょに いれかわったのだ！', 2.4); vo('z.swapletter'); }
    await wait(1.2 / FAST);
    for (const x of [pl, q]) if (!x.done && x.idx === POSTI && !x.letter) await SG.postSeq(x);
  }

  function timingGame(cpu) {
    return new Promise(res => {
      const el = $('tim'), ring = $('tRing'), btn = $('tBtn');
      el.classList.add('on');
      let s = 2.6, done = false;
      const D = 2.3 / Math.sqrt(FAST);
      const fin = gr => {
        if (done) return;
        done = true; btn.onclick = null;
        after(0.5, () => { el.classList.remove('on'); res(gr); });
      };
      const grade = () => { const d = Math.abs(s - 1); return d < 0.14 ? 'perfect' : d < 0.34 ? 'good' : 'miss'; };
      btn.onclick = () => { audioOn(); if (!cpu) { SFX.greet(); ring.style.borderColor = '#ffe066'; fin(grade()); } };
      ring.style.borderColor = '#ff6b5b';
      tween(D, (k, raw) => { if (done) return; s = lerp(2.6, 0.3, raw); ring.style.transform = `scale(${s})`; }, () => fin('miss'));
      if (cpu) {
        const tt = D * (1.6 / 2.3) + (rand(-0.28, 0.22) * D) / 2.3;
        after(tt, () => { if (!done) { SFX.greet(); fin(grade()); } });
      }
    });
  }

  async function kochoEv(pl, t) {
    const n = TNPC[t.i];
    if (n) {
      n.play('wave');
      const hiKey = VARS['kocho.hi.' + pl.id] ? 'hi.' + pl.id : 'hi';
      SG.say(n, hiKey, 1.9);
    }
    await SG.card({ e: '👑', t: 'こうちょうせんせい！', s: 'タイミングよく\nげんきに あいさつ しよう！', c: '#efdcff', dur: 1.8, v: 'z.kocho' });
    const gr = await timingGame(pl.cpu);
    if (gr === 'perfect') {
      SFX.fanfare('g');
      if (n) { n.play('bow'); SG.say(n, 'p3', 1.8); }
      pl.piece.play('cheer');
      await SG.card({ e: '💯', t: 'パーフェクト！', s: 'すばらしい あいさつ！ ⭐+3', c: '#ffd23f', dur: 1.7, v: 'z.koperfect' });
      pl.piece.play('idle');
      SG.gainStars(pl, 3);
    } else if (gr === 'good') {
      SFX.good();
      if (n) SG.say(n, 'p1', 1.6);
      await SG.card({ e: '😊', t: 'グッド！', s: '⭐+1', c: '#efdcff', dur: 1.4, v: 'z.kogood' });
      SG.gainStars(pl, 1);
    } else {
      SFX.empty();
      if (n) SG.say(n, 'p0', 1.8);
      await SG.card({ e: '🙊', t: 'あれれ…', s: 'つぎは げんきに あいさつ しよう', c: '#efdcff', dur: 1.6, v: 'z.komiss' });
    }
    await wait(0.5 / FAST);
  }

  async function ballEv(pl, t) {
    await SG.card({ e: '⚽', t: 'ボールが とんできた！', s: 'ジャンプで よけよう！', c: '#ffd6a8', dur: 1.4, v: 'z.ball' });
    return new Promise(res => {
      const dir = t.cd, r = pl.root.position;
      const start = new V3(r.x + dir.x * 9, 1.6, r.z + dir.z * 9);
      const end = new V3(r.x - dir.x * 6, 0.3, r.z - dir.z * 6);
      const ball = new THREE.Mesh(BALL_GEO, pick(BALL_MATS));
      ball.scale.setScalar(1.6);
      ball.position.copy(start);
      scene.add(ball);
      const el = $('qte'), btn = $('qBtn');
      el.classList.add('on');
      let jumped = false;
      const D = 1.9 / Math.sqrt(FAST);
      const doJump = () => {
        if (jumped) return;
        jumped = true; SFX.jump(); pl.piece.play('cheer');
        tween(0.3, k => { r.y = k * 1.5; });
      };
      btn.onclick = () => { audioOn(); if (!pl.cpu) { doJump(); el.classList.remove('on'); } };
      if (pl.cpu && Math.random() < 0.7) after((rand(0.6, 1.4) * D) / 1.9, () => { doJump(); el.classList.remove('on'); });
      tween(
        D,
        (k, raw) => {
          ball.position.set(lerp(start.x, r.x, raw), lerp(1.6, 0.35, raw) + Math.abs(Math.sin(raw * Math.PI * 2)) * 0.4, lerp(start.z, r.z, raw));
          // フレームレートに依存しない一定速度回転
          ball.rotation.x = raw * 18;
        },
        async () => {
          el.classList.remove('on'); btn.onclick = null;
          if (jumped) {
            SFX.good();
            after(0.25, () => tween(0.35, k => { r.y = 1.5 * (1 - k); }, () => { r.y = 0; SFX.land(); pl.piece.play('idle'); }));
            const s0 = ball.position.clone();
            tween(0.6, (k, raw) => { ball.position.lerpVectors(s0, end, raw); }, () => scene.remove(ball));
            SG.bigText('ナイス ジャンプ！', 'gold', 1.2);
            vo('z.ballok');
            await wait(1 / FAST);
            SG.gainStars(pl, 1);
            await wait(0.6 / FAST);
            res();
          } else {
            const s0 = ball.position.clone(), e2 = new V3(s0.x + rand(-2, 2), 0, s0.z + dir.z * 3);
            tween(0.7, (k, raw) => { ball.position.set(lerp(s0.x, e2.x, raw), 0.3 + Math.sin(raw * Math.PI) * 1.5, lerp(s0.z, e2.z, raw)); }, () => scene.remove(ball));
            if (await tryGuard(pl, 'ボール')) { res(); return; }
            SFX.bump(); SG.CAM.shake = 0.4; pl.piece.play('bow'); SG.plSay(pl, 'bad');
            await SG.card({ e: '💥', t: 'ぽこーん！', s: 'ボールに あたって 1マス もどる', c: '#ffd6a8', dur: 1.5, v: 'z.ballng' });
            await SG.moveBy(pl, -1, 'hop');
            res();
          }
        }
      );
    });
  }

  async function housouEv(pl) {
    SFX.housou();
    SG.bigText('📢 こうない ほうそう', 'gold', 1.6);
    await wait(1.2 / FAST);
    const act = SG.active();
    const solo = SG.G.players.length === 1;
    const opts = solo
      ? ['all2', 'allstar', 'again', 'fever', 'items', 'bstar', 'mini']
      : ['all2', 'last3', 'allstar', 'again', 'fever', 'items', 'bstar', 'mini', 'last3'];
    const k = pick(opts);
    if (k === 'fever') {
      SFX.fever();
      SG.G.fever = 2; // 2ラウンドの間、獲得⭐が2倍！
      SG.updFeverUI();
      await SG.card({ e: '✨', t: 'フィーバー タイム！', s: 'しばらく もらえる ⭐が 2ばいに なるよ！', c: 'rainbow', dur: 2.3, v: 'housou.fever' });
      vo('z.fever', { q: 1 });
    } else if (k === 'items') {
      SFX.item();
      await SG.card({ e: '🎁', t: 'みんなに どうぐ プレゼント！', s: 'べんりな どうぐが 1こずつ とどいたよ！', c: '#c7f2d0', dur: 2.2, v: 'housou.items' });
      for (const q of act) {
        if (!q.done) await giveItem(q, null, true);
      }
      await wait(0.9 / FAST);
    } else if (k === 'bstar') {
      SFX.bstar();
      await SG.card({ e: '🌟', t: 'ラッキースター だいはっせい！', s: 'ろうかに きらきら⭐が 2こ あらわれたよ！', c: '#ffe066', dur: 2.2, v: 'housou.bstar' });
      await triggerBonusStar(2, false);
      SG.focus(pl);
    } else if (k === 'mini') {
      SFX.fanfare('n');
      await SG.card({ e: '🎮', t: 'とつぜん ミニゲーム たいかい！', s: 'みんな どうじに しょうぶ しよう！', c: '#ffb8e0', dur: 2.2, v: 'housou.mini' });
      await SG.miniGame({ skipIntroCard: true });
      SG.focus(pl);
    } else if (k === 'all2') {
      await SG.card({ e: '📢', t: 'みんな 2マス すすむ！', s: '「みんな いそいで〜…じゃなくて あるいてね！」', c: '#b2efeb', dur: 2, v: 'housou.all2' });
      for (const q of act) if (!q.done) await SG.moveBy(q, 2, 'hop');
      SG.focus(pl);
    } else if (k === 'last3') {
      const mn = Math.min(...act.map(q => q.idx));
      const ls = act.filter(q => q.idx === mn);
      await SG.card({ e: '📢', t: 'いちばん うしろの ひとが\n3マス すすむ！', s: ls.map(q => q.name).join('・') + ' が すすむよ', c: '#b2efeb', dur: 2.2, v: 'housou.last3' });
      for (const q of ls) await SG.moveBy(q, 3, 'jump');
      SG.focus(pl);
    } else if (k === 'allstar') {
      await SG.card({ e: '📢', t: 'みんなに ⭐2こ プレゼント！', s: '「きょうも げんきに あいさつ ありがとう」', c: '#b2efeb', dur: 2, v: 'housou.star' });
      act.forEach(q => SG.gainStars(q, 2));
      await wait(1.2 / FAST);
    } else {
      SFX.chime();
      await SG.card({ e: '⏰', t: 'チャイムが なった！', s: `${pl.name} は もういっかい サイコロ！`, c: '#b2efeb', dur: 2, v: 'housou.again' });
      pl.bonusRoll = true;
    }
  }

  /* ---------- ver 4.0 新マス：ミニゲーム・たからばこ・ロケット ---------- */
  async function miniTileEv(pl) {
    SFX.fanfare('n');
    await SG.card({
      e: '🎮',
      t: 'ミニゲーム マス！',
      s: 'しゅさい ボーナス ⭐+1！\nみんな どうじに しょうぶ！',
      c: '#ffb8e0',
      dur: 2.0,
      v: 'z.minitile',
    });
    SG.gainStars(pl, 1);
    await wait(0.6 / FAST);
    await SG.miniGame({ skipIntroCard: true });
    SG.focus(pl);
  }

  async function treasureEv(pl) {
    SFX.treasure();
    SG.plSay(pl, 'treasure', 1.6);
    const i = await SG.choose({
      who: `🧰 ${pl.name} の たからばこ`,
      wc: '#d97706',
      t: '3つの はこから 1つ えらぼう！',
      s: 'おおあたりは ⭐+4 ＆ どうぐ！',
      opts: ['🔴 あかい はこ', '🔵 あおい はこ', '🟡 きいろい はこ'],
      cpu: pl.cpu,
      cpuPick: () => randi(0, 2),
      v: 'z.treasure',
    });
    pl.st.chal = (pl.st.chal || 0) + 1;
    const contents = shuffle(['jack', 'fly', 'bikkuri']);
    const hit = contents[i];
    SFX.drum();
    SG.bigText(['🔴 あかい はこ…！', '🔵 あおい はこ…！', '🟡 きいろい はこ…！'][i], 'gold', 1.0);
    await wait(1.0 / FAST);

    if (hit === 'jack') {
      SFX.fanfare('r');
      confetti(pl.root.position.clone().setY(1.0), 80);
      pl.piece.play('cheer');
      await SG.card({ e: '👑', t: 'おおあたりー！！', s: '⭐+4 ＆ べんりな どうぐ ゲット！', c: 'rainbow', dur: 2.2, v: 'z.tr.jack' });
      pl.piece.play('idle');
      SG.gainStars(pl, 4);
      SG.plSay(pl, 'good');
      await wait(0.5 / FAST);
      await giveItem(pl, null, false);
    } else if (hit === 'fly') {
      SFX.plane();
      await SG.card({ e: '🎈', t: 'ふうせん びゅーん！', s: 'ふわっと 3マス すすむ！', c: '#a9d0ff', dur: 1.8, v: 'z.tr.fly' });
      SG.plSay(pl, 'good');
      await SG.moveBy(pl, 3, 'jump');
    } else {
      SFX.spring();
      SG.CAM.shake = 0.25;
      await SG.card({ e: '🤡', t: 'びよーん！ びっくりばこ！', s: 'わらっちゃった！ えがおの ⭐+1', c: '#ffe29a', dur: 1.9, v: 'z.tr.bikkuri' });
      SG.gainStars(pl, 1);
    }
    await wait(0.5 / FAST);
  }

  async function rocketEv(pl) {
    const tgt = pl.letter ? GOALI : POSTI;
    const nearGoal = tgt - pl.idx <= 6;
    const i = await SG.choose({
      who: `🚀 ${pl.name} の ロケット`,
      wc: '#2563eb',
      t: 'どきどき ロケットに のる？',
      s: 'だいせいこう：5マス ぶっとぶ！\nしっぱい：1マス もどる',
      opts: ['🚀 のる！（チャレンジ！）', '🚶 やめておく（⭐+1）'],
      cpu: pl.cpu,
      cpuPick: () => (Math.random() < (nearGoal ? 0.85 : 0.68) ? 0 : 1),
      v: 'z.rocket',
    });
    if (i === 1) {
      SFX.good();
      await SG.card({ e: '🚶', t: 'あんぜん だいいち！', s: 'おちついて ⭐+1 ゲット', c: '#b8e0ff', dur: 1.7, v: 'z.rk.safe' });
      SG.gainStars(pl, 1);
      await wait(0.4 / FAST);
      return;
    }

    pl.st.chal = (pl.st.chal || 0) + 1;
    SG.plSay(pl, 'rocket', 1.6);
    SG.bigText('🚀 3… 2… 1… ゴー！', 'gold', 1.5);
    vo('z.rk.go');
    SFX.drum();
    SG.CAM.shake = 0.35;
    await wait(1.3 / FAST);

    const act = SG.active();
    const isLast = SG.G.players.length > 1 && act.every(q => q === pl || q.idx >= pl.idx);
    const ok = Math.random() < (isLast ? 0.82 : 0.7);
    if (ok) {
      SFX.rocket();
      confetti(pl.root.position.clone().setY(0.8), 75);
      await SG.card({ e: '🚀', t: 'だいせいこう！！', s: 'ロケットで 5マス ぶっとぶ！', c: 'rainbow', dur: 1.9, v: 'z.rk.ok' });
      await SG.moveBy(pl, 5, 'rocket');
    } else {
      if (await tryGuard(pl, 'ロケット しっぱい')) return;
      SFX.fizzle();
      SG.CAM.shake = 0.3;
      SG.plSay(pl, 'bad');
      await SG.card({ e: '💨', t: 'ぷしゅーっ…！', s: 'ざんねん！ 1マス もどっちゃう', c: '#c3cfdb', dur: 1.8, v: 'z.rk.ng' });
      await SG.moveBy(pl, -1, 'hop');
    }
  }

  /* ---------- ver 4.0 新ギミック：盤面ラッキースター（通過＆到着で⭐+3） ---------- */
  function pickBonusStarTile() {
    const busy = new Set([0, 1, POSTI, GOALI]);
    SG.active().forEach(q => busy.add(q.idx));
    if (SG.BSTARS) SG.BSTARS.forEach((_, idx) => busy.add(idx));
    // 進行中のプレイヤーたちの前方にあるマスを優先して配置
    const act = SG.active();
    const cands = [];
    for (let i = 2; i < GOALI; i++) {
      if (busy.has(i)) continue;
      const aheadOfSomeone = act.some(q => i > q.idx && i <= q.idx + 14 && (q.letter ? i > POSTI : i < POSTI));
      cands.push({ i, w: aheadOfSomeone ? 4 : 1 });
    }
    if (!cands.length) return -1;
    let r = Math.random() * cands.reduce((a, b) => a + b.w, 0);
    for (const c of cands) {
      r -= c.w;
      if (r <= 0) return c.i;
    }
    return cands[0].i;
  }

  async function triggerBonusStar(count, announce) {
    const spawned = [];
    for (let k = 0; k < (count || 1); k++) {
      if (SG.BSTARS && SG.BSTARS.size >= 3) break;
      const idx = pickBonusStarTile();
      if (idx >= 0 && SG.spawnBonusStar(idx)) spawned.push(idx);
    }
    if (!spawned.length) return;
    const t = TILES[spawned[0]];
    SG.camFixed(new V3(t.x + (t.side === 'go' ? 4.2 : -4.2), 5.2, t.z + (t.side === 'go' ? 4.5 : -4.5)), new V3(t.x, 0.8, t.z), 2.8);
    SFX.bstar();
    confetti(new V3(t.x, 1.3, t.z), 55);
    SG.bigText(spawned.length >= 2 ? '🌟 ラッキースター ×2！' : '🌟 ラッキースター！', 'rain', 1.6);
    if (announce) vo(spawned.length >= 2 ? 'z.bstar.pop2' : 'z.bstar.pop');
    SG.toast('ろうかの 🌟 を とおると ⭐+3 ゲット！', 2.8);
    await wait(1.5 / FAST);
  }

  async function collectBonusStar(pl, idx) {
    if (!SG.BSTARS || !SG.BSTARS.has(idx)) return;
    SG.removeBonusStar(idx);
    pl.st.bstar = (pl.st.bstar || 0) + 1;
    SFX.bstar();
    SFX.cheer();
    confetti(pl.root.position.clone().setY(1.0), 65);
    SG.bigText('🌟 ラッキースター ゲット！', 'rain', 1.5);
    vo('z.bstar.get');
    SG.plSay(pl, 'bstar', 1.7);
    SG.gainStars(pl, 3);
    await wait(0.95 / FAST);
  }

  /* ---------- ろうかおばけ ---------- */
  const GHOST_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.94, emissive: 0x5a5566 });
  const GHOST_GEO = (() => {
    const g = new GB();
    g.box(0, 0.5, 0, 0.56, 0.5, 0.42, 0xfdfbff, 0);
    g.box(0, 0.8, 0, 0.46, 0.14, 0.36, 0xfdfbff, 0);
    [-0.2, 0, 0.2].forEach((x, i) => g.box(x, 0.2 - (i % 2) * 0.04, 0, 0.14, 0.16, 0.36, 0xf1ecff, 0));
    [-1, 1].forEach(s => {
      g.box(s * 0.12, 0.6, 0.215, 0.075, 0.12, 0.02, 0x3a3150, 0);
      g.box(s * 0.105, 0.63, 0.228, 0.025, 0.035, 0.01, 0xffffff, 0);
      g.box(s * 0.21, 0.49, 0.214, 0.08, 0.045, 0.015, 0xffa9c4, 0);
      g.box(s * 0.33, 0.5, 0.1, 0.12, 0.12, 0.18, 0xfdfbff, 0);
    });
    g.box(0, 0.49, 0.215, 0.05, 0.05, 0.02, 0xd9698a, 0);
    g.box(0, 0.9, 0, 0.4, 0.1, 0.34, 0xffd23f, 0);
    g.box(0, 0.86, 0.2, 0.36, 0.03, 0.14, 0xf0b820, 0);
    return g.geo();
  })();

  const ghostTag = h => { h.tag.textContent = `👻 ⭐${h.pot}`; };
  const ghostPos = i => { const t = TILES[i]; return new V3(t.side === 'go' ? 0.12 : -0.08, 0, t.z); };
  const ghostOK = i => i >= 2 && i < GOALI && i !== POSTI;

  function makeGhost() {
    const root = new THREE.Group();
    const m = new THREE.Mesh(GHOST_GEO, GHOST_MAT);
    m.scale.setScalar(1.35); root.add(m);
    const sh = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT);
    sh.position.y = 0.125; sh.scale.setScalar(0.7); root.add(sh);
    scene.add(root);
    const tag = document.createElement('div');
    tag.className = 'tag'; tag.style.setProperty('--c', '#7a5cc0');
    $('layer').appendChild(tag);
    const h = { root, m, sh, tag, idx: SG.G.players.length === 1 ? 9 : 12, pot: 2, sleep: 1, away: true, yaw: 0, seen: false, vis: 0, lean: 0 };
    SG.G.ghost = h;
    h.root.position.copy(ghostPos(h.idx));
    ghostTag(h);
    SG.GOBJ.push({ kill() { scene.remove(root); tag.remove(); } });
  }

  function updGhost(d, T) {
    const h = SG.G.ghost;
    h.vis = damp(h.vis, h.away ? 0 : 1, 4, d);
    h.root.visible = h.vis > 0.02;
    h.m.scale.setScalar(1.35 * Math.max(0.01, h.vis));
    h.m.position.y = 0.32 + Math.sin(T * 2.4) * 0.1;
    h.m.rotation.set(0, h.yaw + Math.sin(T * 1.3) * 0.2, Math.sin(T * 1.9) * 0.08 + (h.lean || 0));
  }

  function ghostWarp(h) {
    const act = SG.active();
    let best = 12, bs = -1;
    for (let k = 0; k < 24; k++) {
      const i = randi(3, GOALI - 2);
      if (!ghostOK(i)) continue;
      const d = Math.min(...act.map(q => Math.abs(q.idx - i)));
      const s = d < 5 ? d - 20 : -Math.abs(d - 8) + rand(0, 3);
      if (s > bs || bs === -1) { bs = s; best = i; }
    }
    h.idx = best;
    h.root.position.copy(ghostPos(h.idx));
  }

  async function ghostTurn() {
    const h = SG.G.ghost;
    if (!h) return;
    if (h.sleep > 0) { h.sleep--; return; }
    const tg = SG.active().filter(q => ghostOK(q.idx));
    if (!tg.length) return;
    if (h.away) { ghostWarp(h); h.away = false; SFX.boo(); }
    const near = () => tg.reduce((a, b) => (Math.abs(b.idx - h.idx) < Math.abs(a.idx - h.idx) ? b : a), tg[0]);
    let q = near(), dist = Math.abs(q.idx - h.idx);
    if (dist > 13) { ghostWarp(h); q = near(); dist = Math.abs(q.idx - h.idx); }
    h.pot = Math.min(8, h.pot + 1);
    ghostTag(h);
    SG.focus(h);
    await wait(0.5 / FAST);
    if (!h.seen) {
      h.seen = true;
      SG.bigText('👻 ろうかおばけ！', 'gold', 1.6);
      vo('z.gfirst');
      SG.toast('おばけが ほしを もって うろうろ。ちかくに くるかも…？', 3.2);
      await wait(1.2 / FAST);
    } else if (dist <= 6 && Math.random() < 0.6) {
      vo('z.gcome');
    }
    SG.talk(h.root, 1.6, 'obake.move', 1.6);
    SFX.wind();
    const dir = Math.sign(q.idx - h.idx);
    let left = Math.min(dist, DBGD.ghost || randi(2, 6));
    while (left > 0) {
      let ni = h.idx + dir;
      if (ni === POSTI) ni += dir;
      if (!ghostOK(ni)) break;
      const a = h.root.position.clone(), b = ghostPos(ni);
      h.yaw = Math.atan2(b.x - a.x, b.z - a.z);
      await new Promise(res => tween(0.3 / FAST, k => { h.root.position.lerpVectors(a, b, k); }, res));
      h.idx = ni;
      left--;
      if (h.idx === q.idx) break;
    }
    const met = SG.active().find(p => p.idx === h.idx);
    if (met) { await wait(0.2 / FAST); await ghostMeet(met); }
    else { await vwait(1.8); await wait(0.2 / FAST); }
  }

  async function ghostMeet(pl) {
    const h = SG.G.ghost;
    const g = h.root.position;
    const dz = TILES[pl.idx].cd.z || -1;
    SG.camFixed(new V3(g.x + (pl.root.position.x > g.x ? -0.9 : 0.9), 2.5, g.z - dz * 4.3), new V3((g.x * 2 + pl.root.position.x) / 3, 0.55, g.z), 3);
    h.yaw = dz < 0 ? 0 : Math.PI;
    pl.piece.setYaw(Math.atan2(g.x - pl.root.position.x, -dz * 0.6));

    SFX.boo();
    SG.bigText('👻 ばったり！', 'gold', 1.3);
    vo('z.gmeet');
    SG.talk(h.root, 1.6, 'obake.hi', 1.8);
    await wait(0.8 / FAST);
    await vwait(3.6);

    const i = await SG.choose({
      who: `👻 ろうかおばけ と ${pl.name}`, wc: '#7a5cc0',
      t: 'ほしが あるのは どっちの て？',
      s: `あたり：⭐${h.pot}こ ぜんぶ もらえる！　はずれ：⭐1こ とられる`,
      opts: ['🤛 ひだり', 'みぎ 🤜'],
      cpu: pl.cpu, cpuPick: () => randi(0, 1),
      v: 'obake.q', low: 1,
    });
    // 選んだほうの手に合わせておばけが傾く演出
    h.lean = i === 0 ? 0.28 : -0.28;
    SFX.drum();
    SG.bigText(i === 0 ? 'ひだりの て…！' : 'みぎの て…！', '', 1);
    await wait(1 / FAST);
    h.lean = 0;

    // 子どもに優しい60%当選（どちらを選んでも60%でその手に星が入っている）
    const isWin = DBGD.gwin !== undefined ? DBGD.gwin : Math.random() < 0.6;
    if (isWin) {
      const n = h.pot;
      SFX.fanfare('g');
      confetti(pl.root.position.clone().setY(1), 60);
      SG.talk(h.root, 1.6, 'obake.win', 1.6);
      pl.piece.play('cheer');
      await SG.card({ e: '🌟', t: 'あたりー！', s: `おばけの ほしを ぜんぶ もらった！\n⭐+${n}`, c: '#cdb4ff', dur: 2, v: n >= 4 ? 'z.gjack' : 'z.gwin' });
      pl.piece.play('idle');
      SG.gainStars(pl, n);
      SG.plSay(pl, 'good');
      h.pot = 1;
    } else if (pl.stars > 0) {
      SFX.lose(); SG.CAM.shake = 0.3;
      SG.talk(h.root, 1.6, 'obake.lose', 1.8);
      pl.stars--; h.pot = Math.min(9, h.pot + 1);
      await SG.card({ e: '👻', t: 'べろべろ ばあ〜！', s: 'はずれ！ ⭐1こ とられちゃった', c: '#cdb4ff', dur: 2, v: 'z.glose' });
      SG.ptext(pl, '⭐−1', '#7a5cc0');
      SG.plSay(pl, 'bad');
    } else {
      SFX.boo();
      SG.talk(h.root, 1.6, 'obake.free', 1.8);
      await SG.card({ e: '😅', t: 'はずれ！ だけど…', s: 'ほしが ないから セーフ！', c: '#cdb4ff', dur: 2, v: 'z.gfree' });
    }
    ghostTag(h);
    SG.updPlayers();
    await wait(0.8 / FAST);
    SG.talk(h.root, 1.6, 'obake.bye', 1.2);
    await wait(0.7 / FAST);
    h.away = true; h.idx = -1; h.sleep = 1;
    SFX.fizzle();
    await wait(0.6 / FAST);
    // 向きを進行方向へ戻す
    const td = TILES[pl.idx].cd;
    pl.piece.setYaw(Math.atan2(td.x, td.z));
    SG.focus(pl);
  }

  /* ---------- 新どうぐ：おばけよぶえ（おばけを目の前に呼び出す！） ---------- */
  async function summonGhost(pl) {
    const h = SG.G.ghost;
    if (!h) return;
    h.sleep = 0;
    h.pot = Math.min(9, Math.max(2, h.pot + 1));
    ghostTag(h);
    const dest = ghostPos(pl.idx);
    if (h.away) {
      h.root.position.set(dest.x, 3.2, dest.z);
      h.away = false;
      h.vis = 0.2;
    }
    const start = h.root.position.clone();
    SFX.boo();
    await new Promise(res =>
      tween(0.75 / FAST, (k, raw) => {
        h.root.position.lerpVectors(start, dest, k);
        h.root.position.y = Math.sin(raw * Math.PI) * 1.4;
      }, () => { h.root.position.copy(dest); res(); })
    );
    h.idx = pl.idx;
    SG.talk(h.root, 1.6, 'obake.called', 1.6);
    await wait(0.7 / FAST);
    await ghostMeet(pl);
  }

  Object.assign(SG, {
    giveItem, tryGuard, hi5, landEvent,
    triggerBonusStar, collectBonusStar,
    makeGhost, updGhost, ghostTurn, ghostMeet, summonGhost,
  });
})();
