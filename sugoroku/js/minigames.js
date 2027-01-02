/* =====================================================================
   minigames.js — みんな同時プレイ ミニゲーム 9種類（1〜5人対応）＆パーティーモード
   ===================================================================== */
(function () {
  'use strict';

  const SG = window.SG;
  if (SG.NO_THREE) return;

    const {
      $, rand, randi, shuffle, pick, PRIME, factor,
      FAST, DBGD, MINI, FAKES, MEMBER_BY,
      tween, after, wait,
      audioOn, SFX, vo, vload, vwait, vbuf, vready, VC, VARS, hush,
    } = SG;

  // きゅうしょくキャッチのお題リスト（VOICEVOX音声と1対1対応）
  const LUNCH_TARGETS = [
    { key: 'curry', e: '🍛', n: 'カレー' },
    { key: 'pudding', e: '🍮', n: 'プリン' },
    { key: 'berry', e: '🍓', n: 'いちご' },
    { key: 'cake', e: '🍰', n: 'ケーキ' },
  ];
  const LUNCH_OTHERS = ['🥛', '🍞', '🍊', '🥗', '🍜', '🍙', '🍎', '🍇'];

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
    // 盤面にラッキースターがなければ一定確率で出現！
    if (SG.BSTARS && SG.BSTARS.size === 0 && (G.round % 2 === 1 || Math.random() < 0.45)) {
      await SG.triggerBonusStar(1, true);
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

  /**
   * みんな同時ミニゲームを実行する。
   * @param {Object} [opts]
   *   - forcedKey: 1〜9のミニゲーム番号を指定
   *   - standalone: true のときタイトルからの「ミニゲームパーティー」単体起動
   *   - skipIntroCard: true のとき開始前の「ミニゲーム！」カードを省略
   */
  async function miniGame(opts) {
    opts = opts || {};
    const standalone = !!opts.standalone;
    const G = SG.G;

    let ps;
    if (standalone) {
      const sel = SG.selectedMembers();
      if (!sel.length) return;
      ps = sel.map(s => {
        const m = MEMBER_BY[s.id];
        return { id: m.id, name: m.name, col: m.col, cpu: s.cpu, st: { miniW: 0 } };
      });
      ps.forEach(p => vload(p.id));
      SG.state = 'mini';
      $('title').classList.remove('on');
    } else {
      if (!G) return;
      ps = SG.active();
      if (!ps.length) return;
      G.mini = true;
    }
    const myGen = SG.gameGen;
    const aborted = () => SG.gameGen !== myGen;

    const solo = ps.length === 1;
    if (!standalone && !opts.skipIntroCard) {
      await vwait(1.5);
      SFX.fanfare('n');
      await SG.card({
        e: '🎮',
        t: 'ミニゲーム！',
        s: solo ? 'ほしを ねらおう！' : 'みんな どうじに しょうぶ！',
        c: '#ff8fab',
        dur: 1.8,
        v: 'z.mtime' + (solo ? '#1' : ''),
      });
    }

    let M;
    if (opts.forcedKey) {
      M = MINI.find(x => x.k === opts.forcedKey) || MINI[0];
    } else if (DBGD.mini) {
      M = MINI[DBGD.mini - 1] || MINI[0];
    } else if (standalone) {
      M = pick(MINI);
    } else {
      if (!G.mbag.length) G.mbag = shuffle(MINI.slice());
      M = G.mbag.pop();
    }

    const el = $('mini'), Z = $('mZ'), B = $('mBig'), S = $('mSub'), go = $('mGo'), mq = $('mQuit');
    const meterBox = $('mMeter'), meterCur = $('mCur'), meterPins = $('mPins');
    $('mT').textContent = M.t;
    $('mD').textContent = M.d;
    B.textContent = ''; B.className = ''; S.textContent = ''; Z.innerHTML = '';
    if (meterBox) {
      meterBox.classList.remove('on');
      meterPins.innerHTML = '';
    }
    if (mq) {
      mq.classList.toggle('on', standalone);
      mq.onclick = standalone ? () => {
        audioOn();
        SFX.tick();
        SG.gameGen++;
        SG.TW.length = 0;
        hush();
        el.classList.remove('on');
        mq.classList.remove('on');
        if (meterBox) meterBox.classList.remove('on');
        SG.state = 'title';
        $('title').classList.add('on');
        if (typeof opts.onDone === 'function') opts.onDone(M);
      } : null;
    }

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
      const z = {
        pl, d,
        ms: d.querySelector('.ms'),
        mr: d.querySelector('.mr'),
        fill: d.querySelector('.fill'),
        n: 0, t: null, foul: false, stun: 0, score: 0,
      };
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
    if (M.k === 6) ['z.m6go', 'z.m6stop', 'z.foul'].forEach(k => VC[k] && vready() && vbuf(k));

    await new Promise(res => {
      let ok = false;
      const f = () => { if (ok) return; ok = true; go.onclick = null; go.style.display = 'none'; res(); };
      go.onclick = () => { audioOn(); SFX.pick(); f(); };
      after(DBGD.auto ? 1 : 25, f);
    });
    if (aborted()) return;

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

    } else if (M.k === 5) {
      // 5. 🎈 ふうせん パチン！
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

    } else if (M.k === 6) {
      // 6. 新ミニゲーム：🚦 あか・あお ゴー！（ストップ＆ゴー連打）
      let phase = 'go';
      let stopAt = 0;
      let activeRun = true;
      let stopSpokenFoul = false;
      zs.forEach(z => { z.ms.textContent = '0'; z.stun = 0; });

      press = z => {
        const now = performance.now();
        if (now < z.stun) return;
        if (phase === 'stop' && now - stopAt > 260) {
          z.n = Math.max(0, z.n - 3);
          z.stun = now + 900;
          z.d.classList.add('foul');
          z.ms.textContent = 'とまれ！';
          z.fill.style.height = Math.min(100, z.n * 2.5) + '%';
          SFX.scold();
          if (!stopSpokenFoul) { stopSpokenFoul = true; vo('z.foul', { q: 1 }); }
          after(0.9, () => {
            z.d.classList.remove('foul');
            if (activeRun) z.ms.textContent = String(z.n);
          });
          return;
        }
        z.n++;
        z.ms.textContent = String(z.n);
        z.fill.style.height = Math.min(100, z.n * 2.5) + '%';
        SFX.combo(z.n);
      };

      // CPUの信号反応タスク
      zs.forEach(z => {
        if (!z.pl.cpu) return;
        const cps = rand(3.8, 5.8);
        const tk = () => {
          if (!activeRun || !press) return;
          if (phase === 'go') {
            z.hit();
            after(rand(0.7, 1.25) / cps, tk);
          } else if (phase === 'warn') {
            if (Math.random() < 0.65) z.hit();
            after(rand(0.28, 0.48), tk);
          } else {
            after(0.18, tk);
          }
        };
        after(rand(0.15, 0.35), tk);
      });

      for (let cyc = 0; cyc < 3; cyc++) {
        if (aborted()) return;
        phase = 'go';
        big('🟢 すすめ！', 'ok');
        S.textContent = 'いまだ！ たくさん おそう！';
        SFX.pick();
        if (cyc > 0) vo('z.m6go', { now: 1 });
        await wait(rand(1.7, 2.4));

        phase = 'warn';
        big('🟡 もうすぐ…', 'now');
        S.textContent = 'とまる じゅんび！';
        SFX.tick();
        await wait(rand(0.55, 0.85));

        phase = 'stop';
        stopAt = performance.now();
        stopSpokenFoul = false;
        big('🔴 とまれ！', 'ng');
        S.textContent = 'おしちゃ ダメ！！';
        SFX.stop();
        vo('z.m6stop', { now: 1 });
        // CPUもたまに勢い余って赤で押してしまう愛嬌
        zs.forEach(z => {
          if (z.pl.cpu && Math.random() < 0.14) after(rand(0.32, 0.55), () => { if (phase === 'stop') z.hit(); });
        });
        await wait(rand(1.3, 1.65));
      }
      // ラスト1秒のダッシュ！
      phase = 'go';
      big('🟢 ラスト スパート！', 'ok');
      S.textContent = 'さいごの れんだー！';
      vo('z.m6go', { now: 1 });
      SFX.pick();
      await wait(1.3);

      activeRun = false;
      press = null;
      zs.forEach(z => { z.d.classList.remove('foul'); z.score = z.n; });
      S.textContent = '';
      info = z => z.n + 'ほ';

    } else if (M.k === 7) {
      // 7. 新ミニゲーム：🔟 たして10 キャッチ！（算数スピードキャッチ）
      const tens = shuffle([[1, 9], [2, 8], [3, 7], [4, 6], [5, 5], [6, 4], [7, 3], [8, 2], [9, 1]]).slice(0, 4);
      const nonTens = shuffle([[2, 7], [3, 6], [4, 5], [5, 4], [6, 3], [3, 8], [4, 7], [5, 6], [6, 5], [7, 4], [8, 3], [2, 6], [4, 4]]).slice(0, 4);
      const qs = shuffle([...tens, ...nonTens]);
      zs.forEach(z => (z.ms.textContent = '0'));
      await wait(0.8);
      for (const [a, b] of qs) {
        if (aborted()) return;
        const sum = a + b;
        const ok = sum === 10;
        let first = true;
        zs.forEach(z => (z.t = null));
        press = z => {
          if (z.t !== null) return;
          z.t = 1;
          if (ok) { z.n += first ? 2 : 1; first = false; SFX.starN(3); }
          else { z.n = Math.max(0, z.n - 1); SFX.scold(); z.d.classList.add('foul'); }
          z.ms.textContent = String(z.n);
        };
        S.textContent = 'たして 10 に なるかな？';
        big(`${a} ＋ ${b}`);
        SFX.boing();
        zs.forEach(z => {
          if (z.pl.cpu && Math.random() < (ok ? 0.82 : 0.14)) after(rand(0.65, 1.55), z.hit);
        });
        await wait(1.95);
        press = null;
        big(`${a} ＋ ${b} ＝ ${sum} ${ok ? '⭕' : '❌'}`, ok ? 'ok' : 'ng');
        S.textContent = ok ? 'ぴったり 10！' : '10じゃ ないよ！';
        await wait(0.95);
        zs.forEach(z => z.d.classList.remove('foul'));
      }
      zs.forEach(z => (z.score = z.n));
      S.textContent = '';
      info = z => z.n + 'てん';

    } else if (M.k === 8) {
      // 8. 新ミニゲーム：🍱 きゅうしょく キャッチ！（お題さがし早押し）
      const target = pick(LUNCH_TARGETS);
      const otherFoods = [
        ...LUNCH_TARGETS.filter(x => x.key !== target.key).map(x => x.e),
        ...LUNCH_OTHERS,
      ];
      $('mD').textContent = `🎯 きょうの おだい：${target.e} ${target.n} が でたら おそう！`;
      vo('z.m8.' + target.key, { now: 1 });
      big(`🎯 ${target.e} ${target.n}`, 'now');
      S.textContent = 'これを おぼえてね！';
      zs.forEach(z => (z.ms.textContent = '0'));
      await wait(1.9);

      const deck = shuffle([
        { e: target.e, ok: true, bonus: false },
        { e: target.e, ok: true, bonus: false },
        { e: target.e, ok: true, bonus: false },
        { e: target.e + '✨', ok: true, bonus: true },
        ...shuffle(otherFoods).slice(0, 5).map(e => ({ e, ok: false, bonus: false })),
      ]);

      for (const item of deck) {
        if (aborted()) return;
        let first = true;
        zs.forEach(z => (z.t = null));
        press = z => {
          if (z.t !== null) return;
          z.t = 1;
          if (item.ok) {
            const pt = (item.bonus ? 2 : 1) + (first ? 1 : 0);
            z.n += pt;
            first = false;
            SFX.pop();
            if (item.bonus) SFX.kira(); else SFX.star();
          } else {
            z.n = Math.max(0, z.n - 1);
            SFX.scold();
            z.d.classList.add('foul');
          }
          z.ms.textContent = String(z.n);
        };
        big(item.e, item.bonus ? 'now' : '');
        S.textContent = `🎯 おだい：${target.e} ${target.n}`;
        SFX.boing();
        zs.forEach(z => {
          if (z.pl.cpu && Math.random() < (item.ok ? 0.84 : 0.13)) after(rand(0.42, 1.1), z.hit);
        });
        await wait(1.4);
        press = null;
        if (item.ok) {
          big(item.bonus ? `${target.e}✨ とくせい！` : `${target.e} ⭕`, 'ok');
        }
        await wait(0.55);
        zs.forEach(z => z.d.classList.remove('foul'));
      }
      zs.forEach(z => (z.score = z.n));
      S.textContent = '';
      info = z => z.n + 'てん';

    } else {
      // 9. 新ミニゲーム：🎯 ピタッと メーター！（動く光のゲージ止め・3ラウンド）
      zs.forEach(z => (z.ms.textContent = '0'));
      if (meterBox) meterBox.classList.add('on');
      await wait(0.5);

      const rounds = [
        { title: '1かいめ！', speed: 0.88, mult: 1 },
        { title: '2かいめ！ スピードアップ！', speed: 1.2, mult: 1 },
        { title: '3かいめ！ とくてん 2ばい！', speed: 1.45, mult: 2 },
      ];

      for (let ri = 0; ri < rounds.length; ri++) {
        if (aborted()) return;
        const rd = rounds[ri];
        if (meterPins) meterPins.innerHTML = '';
        big(rd.title, rd.mult > 1 ? 'now' : '');
        S.textContent = rd.mult > 1 ? '🔥 まんなかで 6てん ゲット！' : 'まんなかの 💯 で おそう！';
        if (ri === 2) vo('z.m9r3', { now: 1 });
        await wait(1.05);

        let curPos = 0.05;
        let phase0 = Math.random() * Math.PI * 2;
        zs.forEach(z => (z.t = null));

        press = z => {
          if (z.t !== null) return;
          z.t = curPos;
          const dist = Math.abs(curPos - 0.5);
          const base = dist <= 0.085 ? 3 : dist <= 0.21 ? 2 : dist <= 0.36 ? 1 : 0;
          const pts = base * rd.mult;
          z.n += pts;
          z.ms.textContent = base === 3 ? `💯 +${pts}` : base > 0 ? `+${pts}` : 'はずれ';
          SFX.meter(base);
          if (meterPins) {
            const pin = document.createElement('div');
            pin.className = 'mpin' + (base === 3 ? ' bull' : '');
            pin.style.left = (curPos * 100) + '%';
            pin.style.setProperty('--c', z.pl.col);
            pin.textContent = base === 3 ? '💯' : z.pl.name.slice(0, 1);
            meterPins.appendChild(pin);
          }
        };

        // CPU は中央付近を通過する瞬間を狙う（少しブレあり）
        zs.forEach(z => {
          if (!z.pl.cpu) return;
          const err = rand(-0.22, 0.22);
          const targetDelay = rand(0.9, 2.3);
          after(targetDelay, () => {
            if (!press || z.t !== null) return;
            const waitNear = () => {
              if (!press || z.t !== null) return;
              if (Math.abs(curPos - (0.5 + err)) < 0.08) z.hit();
              else after(0.03, waitNear);
            };
            waitNear();
          });
        });

        await new Promise(res => {
          const dur = 4.6;
          const o = tween(dur, (k, raw) => {
            const t = raw * dur;
            curPos = 0.5 + 0.46 * Math.sin(phase0 + t * rd.speed * Math.PI * 2);
            if (meterCur) meterCur.style.left = (curPos * 100) + '%';
            if (o && zs.every(z => z.t !== null) && o.t < o.d - 0.05) o.t = o.d - 0.05;
          }, res);
        });
        press = null;
        await wait(0.85);
        zs.forEach(z => (z.ms.textContent = String(z.n)));
      }

      if (meterBox) meterBox.classList.remove('on');
      zs.forEach(z => (z.score = z.n));
      S.textContent = '';
      info = z => z.n + 'てん';
    }

    if (aborted()) return;
    S.textContent = '';
    if (meterBox) meterBox.classList.remove('on');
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
          : M.k === 5 ? (s >= 9 ? 3 : s >= 5 ? 2 : 1)
          : M.k === 6 ? (s >= 18 ? 3 : s >= 10 ? 2 : 1)
          : M.k === 7 ? (s >= 7 ? 3 : s >= 4 ? 2 : 1)
          : M.k === 8 ? (s >= 7 ? 3 : s >= 4 ? 2 : 1)
          : (s >= 8 ? 3 : s >= 5 ? 2 : 1);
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
    if (!standalone) {
      ws.forEach(w => { if (w.pl.st) w.pl.st.miniW = (w.pl.st.miniW || 0) + 1; });
    }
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
    if (aborted()) return;
    el.classList.remove('on');
    if (mq) { mq.classList.remove('on'); mq.onclick = null; }

    if (standalone) {
      // パーティーモードではタイトル背景と選択画面へ戻す
      SG.state = 'title';
      $('title').classList.add('on');
      if (typeof opts.onDone === 'function') opts.onDone(M);
      return;
    }

    G.mini = false;
    zs.forEach(z => SG.gainStars(z.pl, z.st));
    await wait(1.2 / FAST);
    SG.updPlayers();
  }

  Object.assign(SG, { roundEnd, miniGame });
})();
