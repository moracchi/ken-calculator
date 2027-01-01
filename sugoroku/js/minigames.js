/* =====================================================================
   minigames.js — みんな同時プレイ ミニゲーム 5種類（1〜5人対応）
   ===================================================================== */
(function () {
  'use strict';

  const SG = window.SG;
  if (SG.NO_THREE) return;

  const {
    $, rand, randi, shuffle, PRIME, factor,
    FAST, DBGD, MINI, FAKES, MEMBER_BY,
    tween, after, wait,
    audioOn, SFX, vo, vwait, vbuf, vready, VC, VARS, hush,
  } = SG;

  async function roundEnd() {
    const G = SG.G;
    if (!G || G.over) return;
    // フィーバータイムの残りラウンド更新
    if (G.fever > 0) {
      G.fever--;
      SG.updFeverUI();
      if (G.fever === 0) {
        SG.toast('フィーバータイム おわり！', 2.2);
        vo('z.feverend');
      }
    }
    const act = SG.active();
    const solo = G.players.length === 1;
    const triggerMini = DBGD.mini || (solo ? G.round % 4 === 3 : G.round % 3 === 2);
    if (triggerMini && act.some(q => !q.cpu)) {
      await miniGame();
      return;
    }
    if (!solo || G.round % 2 === 0) await SG.ghostTurn();
  }

  async function miniGame() {
    const G = SG.G;
    const ps = SG.active();
    const solo = ps.length === 1;
    G.mini = true;
    await vwait(1.5);
    SFX.fanfare('n');
    await SG.card({ e: '🎮', t: 'ミニゲーム！', s: solo ? 'ほしを ねらおう！' : 'みんな どうじに しょうぶ！', c: '#ff8fab', dur: 1.8, v: 'z.mtime' + (solo ? '#1' : '') });

    if (!G.mbag.length) G.mbag = shuffle(MINI.slice());
    const M = DBGD.mini ? MINI[DBGD.mini - 1] : G.mbag.pop();

    const el = $('mini'), Z = $('mZ'), B = $('mBig'), S = $('mSub'), go = $('mGo');
    $('mT').textContent = M.t;
    $('mD').textContent = M.d;
    B.textContent = ''; B.className = ''; S.textContent = ''; Z.innerHTML = '';
    // 1〜3人は横1列、4人は2×2グリッド、5人は3列グリッドで押しやすく！
    Z.className = ps.length === 4 ? 'grid4' : ps.length >= 5 ? 'grid' : '';

    let press = null;
    const big = (t, c) => {
      B.textContent = t; B.className = ''; void B.offsetWidth;
      B.className = 'pop' + (c ? ' ' + c : '');
    };

    const zs = ps.map(pl => {
      const d = document.createElement('div');
      d.className = 'mz';
      d.style.setProperty('--c', pl.col);
      d.innerHTML = '<div class="fill"></div><div class="mr"></div><img alt=""><b></b><div class="ms"></div>';
      d.querySelector('img').src = MEMBER_BY[pl.id].img || '';
      d.querySelector('b').textContent = (pl.cpu ? '🤖' : '') + pl.name;
      Z.appendChild(d);
      const z = { pl, d, ms: d.querySelector('.ms'), mr: d.querySelector('.mr'), fill: d.querySelector('.fill'), n: 0, t: null, foul: false, score: 0 };
      z.hit = () => {
        d.classList.add('dn');
        after(0.07, () => d.classList.remove('dn'));
        if (press && !SG.paused) press(z);
      };
      d.addEventListener('pointerdown', e => {
        e.preventDefault();
        audioOn();
        if (!pl.cpu) z.hit();
      });
      return z;
    });

    el.classList.add('on');
    go.style.display = '';
    vo('z.m' + M.k);
    if (M.k === 2) ['z.now', 'z.foul', ...(VARS['z.fake'] || [])].forEach(k => VC[k] && vready() && vbuf(k));

    await new Promise(res => {
      let ok = false;
      const f = () => { if (ok) return; ok = true; go.onclick = null; go.style.display = 'none'; res(); };
      go.onclick = () => { audioOn(); SFX.pick(); f(); };
      after(DBGD.auto ? 1 : 25, f);
    });

    vo('z.ready', { now: 1 });
    big('よーい…');
    await wait(1.3 / FAST);
    vo('z.go');
    big('スタート！');
    SFX.alert();

    let info = () => '';

    if (M.k === 1) {
      // 1. れんだ たいけつ
      let left = 5;
      press = z => {
        z.n++;
        z.ms.textContent = z.n;
        z.fill.style.height = Math.min(100, z.n * 2.2) + '%';
        SFX.combo(z.n);
      };
      zs.forEach(z => {
        z.ms.textContent = '0';
        if (z.pl.cpu) {
          const cps = rand(4.2, 6.6);
          const tk = () => { if (press) { z.hit(); after(rand(0.7, 1.3) / cps, tk); } };
          after(rand(0.1, 0.3), tk);
        }
      });
      await new Promise(res =>
        tween(5, (k, raw) => {
          const l = Math.ceil(5 - raw * 5);
          if (l !== left && l > 0) { left = l; big(String(l)); SFX.tick(); }
        }, res)
      );
      press = null;
      zs.forEach(z => (z.score = z.n));
      info = z => z.n + 'かい';
    } else if (M.k === 2) {
      // 2. はやおし たいけつ
      let live = 0;
      press = z => {
        if (z.t !== null || z.foul) return;
        if (!live) {
          z.foul = true; z.d.classList.add('foul'); z.ms.textContent = 'おてつき'; SFX.scold();
          if (!zs.some(q => q !== z && q.foul)) vo('z.foul', { q: 1 });
          return;
        }
        z.t = (performance.now() - live) / 1000;
        z.ms.textContent = z.t.toFixed(2) + 'びょう';
        SFX.good();
      };
      await wait(0.9);
      S.textContent = '「いま！」で おす！';
      big('…');
      const nf = randi(1, 3), used = shuffle([0, 1, 2, 3, 4, 5]);
      for (let i = 0; i < nf; i++) {
        await wait(rand(0.9, 2)); await vwait(2);
        const f = used[i];
        big(FAKES[f], 'ng');
        vo('z.fake#' + (f + 1), { now: 1 });
        zs.forEach(z => { if (z.pl.cpu && Math.random() < 0.09) after(rand(0.3, 0.6), z.hit); });
        await wait(0.9);
        big('…');
      }
      await wait(rand(0.8, 2)); await vwait(2);
      live = performance.now();
      big('いま！', 'now');
      vo('z.now', { now: 1 });
      SFX.bell(2);
      zs.forEach(z => { if (z.pl.cpu) after(rand(0.38, 0.85), z.hit); });
      for (let k = 0; k < 30 && zs.some(z => z.t === null && !z.foul); k++) await wait(0.1);
      press = null;
      zs.forEach(z => (z.score = z.foul ? -99 : z.t === null ? -50 : -Math.round(z.t * 100) / 100));
      info = z => (z.foul ? 'おてつき' : z.t === null ? 'おせなかった' : z.t.toFixed(2) + 'びょう');
    } else if (M.k === 3) {
      // 3. ぴったり 5びょう
      let el5 = 0, said = 0;
      press = z => { if (z.t !== null || el5 < 0.3) return; z.t = el5; z.ms.textContent = 'おした！'; SFX.pick(); };
      zs.forEach(z => { if (z.pl.cpu) after(5 + rand(-1.1, 1.1), z.hit); });
      await new Promise(res => {
        const o = tween(9.5, (k, raw) => {
          el5 = raw * 9.5;
          if (el5 < 2.5) B.textContent = el5.toFixed(1);
          else if (said < 3) { said = 3; big('？.？'); S.textContent = 'こころの なかで かぞえて…'; }
          if (el5 >= 1 && said < 1) { said = 1; vo('z.c1', { now: 1 }); }
          if (el5 >= 2 && said < 2) { said = 2; vo('z.c2', { now: 1 }); }
          if (o && zs.every(z => z.t !== null) && o.t < o.d - 0.01) o.t = o.d - 0.02;
        }, res);
      });
      press = null;
      S.textContent = ''; big('5.00！', 'ok');
      zs.forEach(z => {
        z.score = z.t === null ? -99 : -Math.round(Math.abs(z.t - 5) * 100) / 100;
        z.ms.textContent = z.t === null ? '—' : z.t.toFixed(2);
      });
      info = z => (z.t === null ? 'おせなかった' : Math.abs(z.score) < 0.005 ? 'ぴったり！！' : z.t.toFixed(2) + 'びょう');
    } else if (M.k === 4) {
      // 4. そすう キャッチ
      const pr = shuffle([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]).slice(0, 4);
      const co = shuffle([4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 22, 24, 25, 27, 33, 35, 39, 45, 49]).slice(0, 4);
      const ns = shuffle([...pr, ...co]);
      zs.forEach(z => (z.ms.textContent = '0'));
      await wait(0.9);
      for (const n of ns) {
        const p = PRIME(n);
        let first = true;
        zs.forEach(z => (z.t = null));
        press = z => {
          if (z.t !== null) return;
          z.t = 1;
          if (p) { z.n += first ? 2 : 1; first = false; SFX.starN(3); }
          else { z.n = Math.max(0, z.n - 1); SFX.scold(); }
          z.ms.textContent = z.n;
          z.d.classList.toggle('foul', !p);
        };
        S.textContent = ''; big(String(n)); SFX.boing();
        zs.forEach(z => { if (z.pl.cpu && Math.random() < (p ? 0.8 : 0.15)) after(rand(0.7, 1.6), z.hit); });
        await wait(1.9);
        press = null;
        big(p ? `${n} ⭕` : `${n} ＝ ${factor(n)}`, p ? 'ok' : 'ng');
        S.textContent = p ? 'そすう！' : 'そすうじゃ ない';
        await wait(1.05);
        zs.forEach(z => z.d.classList.remove('foul'));
      }
      zs.forEach(z => (z.score = z.n));
      S.textContent = '';
      info = z => z.n + 'てん';
    } else {
      // 5. 新ミニゲーム：🎈 ふうせん パチン！
      const deck = shuffle([
        { e: '⭐🎈', pt: 1, cls: 'ok', lb: '⭐ふうせん！ (+1)' },
        { e: '⭐🎈', pt: 1, cls: 'ok', lb: '⭐ふうせん！ (+1)' },
        { e: '⭐🎈', pt: 1, cls: 'ok', lb: '⭐ふうせん！ (+1)' },
        { e: '🌈🎈', pt: 2, cls: 'now', lb: '🌈にじふうせん！ (+2)' },
        { e: '🌈🎈', pt: 2, cls: 'now', lb: '🌈にじふうせん！ (+2)' },
        { e: '💣', pt: -1, cls: 'ng', lb: '💣ばくだん！ おしちゃダメ！' },
        { e: '💣', pt: -1, cls: 'ng', lb: '💣ばくだん！ おしちゃダメ！' },
        { e: '💣', pt: -1, cls: 'ng', lb: '💣ばくだん！ おしちゃダメ！' },
      ]);
      zs.forEach(z => (z.ms.textContent = '0'));
      await wait(0.8);
      for (const b of deck) {
        let first = true;
        zs.forEach(z => (z.t = null));
        press = z => {
          if (z.t !== null) return;
          z.t = 1;
          if (b.pt > 0) {
            z.n += b.pt + (first ? 1 : 0);
            first = false;
            SFX.pop();
            SFX.star();
          } else {
            z.n = Math.max(0, z.n - 1);
            SFX.bomb();
            z.d.classList.add('foul');
          }
          z.ms.textContent = z.n;
        };
        big(b.e, b.cls);
        S.textContent = b.pt > 0 ? 'おせー！' : 'おすな！';
        SFX.boing();
        zs.forEach(z => {
          if (z.pl.cpu && Math.random() < (b.pt > 0 ? 0.82 : 0.14)) after(rand(0.45, 1.15), z.hit);
        });
        await wait(1.55);
        press = null;
        S.textContent = b.lb;
        await wait(0.75);
        zs.forEach(z => z.d.classList.remove('foul'));
      }
      zs.forEach(z => (z.score = z.n));
      S.textContent = '';
      info = z => z.n + 'てん';
    }

    S.textContent = '';
    vo('z.end');
    big('おしまい！');
    SFX.cheer();
    await wait(1.5 / FAST);

    // 順位と報酬⭐計算（1〜5人対応）
    const sc = zs.map(z => z.score);
    const top = Math.max(...sc);
    const rewardTable = { 2: [3, 1], 3: [3, 2, 1], 4: [3, 2, 2, 1], 5: [4, 3, 2, 2, 1] };
    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    zs.forEach(z => {
      const rk = 1 + sc.filter(s => s > z.score).length;
      z.rk = rk;
      if (solo) {
        const s = z.score;
        z.st = M.k === 1 ? (s >= 28 ? 3 : s >= 16 ? 2 : 1)
          : M.k === 2 ? (s >= -0.55 ? 3 : s >= -1 ? 2 : 1)
          : M.k === 3 ? (s >= -0.35 ? 3 : s >= -1 ? 2 : 1)
          : M.k === 4 ? (s >= 7 ? 3 : s >= 4 ? 2 : 1)
          : (s >= 9 ? 3 : s >= 5 ? 2 : 1);
      } else {
        const tbl = rewardTable[zs.length] || [3, 2, 1];
        z.st = Math.max(1, tbl[rk - 1] || 1);
      }
      z.mr.textContent = (solo ? '' : (medals[rk - 1] || '🏅') + ' ') + `⭐+${z.st}`;
      z.mr.classList.add('on');
      z.d.classList.remove('foul');
      z.ms.textContent = info(z);
      if (z.score === top) z.d.classList.add('win');
    });

    const ws = zs.filter(z => z.score === top);
    SFX.fanfare('g');
    if (solo) {
      big('⭐'.repeat(zs[0].st));
      vo('z.ms' + zs[0].st);
    } else if (ws.length === 1) {
      big(`🏆 ${ws[0].pl.name}`);
      vo('z.mwin.' + ws[0].pl.id);
      vo(ws[0].pl.id + '.good');
      vo('z.mall', { q: 1 });
    } else {
      big('🤝 ひきわけ');
      vo('z.mdraw');
      vo('z.mall', { q: 1 });
    }

    await wait(1.6 / FAST);
    await new Promise(res => {
      let ok = false;
      const f = () => { if (ok) return; ok = true; el.onclick = null; res(); };
      el.onclick = () => { hush(); f(); };
      after(Math.max(2, SG.voiceLeft() + 0.3) / FAST, f);
    });
    el.classList.remove('on');
    G.mini = false;
    zs.forEach(z => SG.gainStars(z.pl, z.st));
    await wait(1.2 / FAST);
    SG.updPlayers();
  }

  Object.assign(SG, { roundEnd, miniGame });
})();
