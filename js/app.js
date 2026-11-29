/**
 * けんちゃん専用計算機 メインロジック
 */
(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  /* ---------- 保存（localStorage） ---------- */
  const store = {
    get(k, def) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? def : JSON.parse(v);
      } catch (e) {
        return def;
      }
    },
    set(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 何もしない */ }
    },
  };

  const DIGIT_COLORS = ['#ff4f84', '#ff6a3d', '#ffa41b', '#e5c800', '#34c759', '#18c2a5', '#1a9bf0', '#4f6bff', '#8a5cff', '#d34cf0'];
  const F = (n) => Calc.format(n);
  const MAX_TOKENS = 80;

  /* ---------- キーの定義 ---------- */
  // v: 計算用の内部表記 / d: 画面表示 / kind: 種類
  const KEYMAP = {
    '+': { v: '+', d: '+', kind: 'op' },
    '-': { v: '-', d: '−', kind: 'op' },
    '*': { v: '*', d: '×', kind: 'op' },
    '/': { v: '/', d: '÷', kind: 'op' },
    'pow': { v: '^', d: '^', kind: 'op' },
    '%': { v: '%', d: '%', kind: 'post' },
    'sq': { v: '^2', d: '²', kind: 'post' },
    'cube': { v: '^3', d: '³', kind: 'post' },
    'fact': { v: '!', d: '!', kind: 'post' },
    'inv': { v: '^(-1)', d: '⁻¹', kind: 'post' },
    'sin(': { v: 'sin(', d: 'sin(', kind: 'func' },
    'cos(': { v: 'cos(', d: 'cos(', kind: 'func' },
    'tan(': { v: 'tan(', d: 'tan(', kind: 'func' },
    'log(': { v: 'log(', d: 'log(', kind: 'func' },
    'ln(': { v: 'ln(', d: 'ln(', kind: 'func' },
    'sqrt(': { v: 'sqrt(', d: '√(', kind: 'func' },
    'tenpow': { v: '10^(', d: '10^(', kind: 'func' },
    'pi': { v: 'pi', d: 'π', kind: 'const' },
    'e': { v: 'e', d: 'e', kind: 'const' },
    '(': { v: '(', d: '(', kind: 'open' },
    ')': { v: ')', d: ')', kind: 'close' },
  };

  const CHEERS = [
    'できた！', 'さすが けんちゃん！', 'けいさん かんりょう！', 'すうじって たのしいね！',
    'かんぺき！', 'ばっちり！', 'けんちゃん てんさい！', 'いいかんじ！', 'すごいすごい！',
  ];
  const MASCOT_TALK = [
    'ぼく カズくん！ 数字が だいすき！', '0 は インドで うまれたんだって', 'π は ずーっと つづくよ 3.14159…',
    '1億 は 1 のあとに 0 が 8こ！', 'そすうは むげんに あるんだよ', '9 × 9 = 81！',
    '2 は ゆいいつの ぐうすうの そすう！', '数字キーを おすと ドレミが なるよ♪',
    '「ふしぎ」タブで 数を しらべてみて！', '777 を つくると いいこと あるかも…？',
  ];

  /* ---------- 状態 ---------- */
  const state = {
    tokens: [],
    justEvaluated: false,
    lastResult: null,
    deg: true,
    tab: 'basic',
    busy: false,
    history: store.get('ken-history', []),
    voice: store.get('ken-voice', false),
  };

  /* ---------- 要素 ---------- */
  const els = {
    display: $('#display'),
    main: $('#mainLine'),
    expr: $('#exprLine'),
    sub: $('#subLine'),
    badge: $('#modeBadge'),
    degKey: $('#degKey'),
    bubble: $('#bubble'),
    mascot: $('#mascot'),
    mascotWrap: $('#mascotWrap'),
    card: $('#card'),
    cardTitle: $('#cardTitle'),
    cardBody: $('#cardBody'),
    cardActions: $('#cardActions'),
    histList: $('#histList'),
    histClear: $('#histClear'),
    btnSound: $('#btnSound'),
    btnVoice: $('#btnVoice'),
  };

  const wideMQ = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 5/4)');

  /* =========================================================
     入力まわり
     ========================================================= */
  const lastTok = () => state.tokens[state.tokens.length - 1];
  const internal = () => state.tokens.map((t) => t.v).join('');
  const displayText = () => pretty(state.tokens.map((t) => t.d).join(''));
  const curNumberSeg = () => {
    const m = internal().match(/[0-9.]+$/);
    return m ? m[0] : '';
  };
  const literal = (n) => ({ v: `{${n}}`, d: F(n), kind: 'num' });

  /** 表示用に、入力中の数字にカンマを入れる */
  function pretty(s) {
    return s.replace(/\d+(\.\d*)?/g, (m) => {
      const [a, b] = m.split('.');
      return Calc.commafy(a) + (b !== undefined ? '.' + b : '');
    });
  }

  function startFresh() {
    state.tokens = [];
    state.justEvaluated = false;
  }

  function continueFromResult() {
    state.tokens = state.lastResult != null ? [literal(state.lastResult)] : [];
    state.justEvaluated = false;
  }

  function inputDigit(d) {
    if (state.justEvaluated) startFresh();
    const seg = curNumberSeg();
    if (seg.replace('.', '').length >= 15 || state.tokens.length >= MAX_TOKENS) return false;
    const lt = lastTok();
    if (seg === '0' && lt && lt.v === '0') state.tokens.pop(); // 先頭の 0 をおきかえる
    state.tokens.push({ v: d, d, kind: 'num' });
    return true;
  }

  function inputDoubleZero() {
    if (state.justEvaluated) startFresh();
    const seg = curNumberSeg();
    if (seg === '0') return false;
    if (seg === '') return inputDigit('0');
    if (seg.replace('.', '').length >= 14 || state.tokens.length >= MAX_TOKENS) return false;
    state.tokens.push({ v: '00', d: '00', kind: 'num' });
    return true;
  }

  function inputDot() {
    if (state.justEvaluated) startFresh();
    const seg = curNumberSeg();
    if (seg.includes('.') || state.tokens.length >= MAX_TOKENS) return false;
    state.tokens.push(seg === '' ? { v: '0.', d: '0.', kind: 'num' } : { v: '.', d: '.', kind: 'num' });
    return true;
  }

  function inputKey(k) {
    const def = KEYMAP[k];
    if (!def) return false;
    const tok = { v: def.v, d: def.d, kind: def.kind };
    if (state.tokens.length >= MAX_TOKENS && def.kind !== 'op') return false;

    switch (def.kind) {
      case 'op': {
        if (state.justEvaluated) continueFromResult();
        const lt = lastTok();
        if (!lt) {
          if (def.v === '-') { state.tokens.push(tok); return true; }
          state.tokens = state.lastResult != null ? [literal(state.lastResult)] : [{ v: '0', d: '0', kind: 'num' }];
          state.tokens.push(tok);
          return true;
        }
        if (lt.kind === 'op') {
          // 2×−3 のようなマイナスはOK
          if (def.v === '-' && (lt.v === '*' || lt.v === '/' || lt.v === '^')) { state.tokens.push(tok); return true; }
          const prev = state.tokens[state.tokens.length - 2];
          if (!prev || prev.kind === 'open' || prev.kind === 'func') {
            if (def.v === '-') { state.tokens[state.tokens.length - 1] = tok; return true; }
            return false;
          }
          if (prev.kind === 'op') { state.tokens.splice(-2, 2, tok); return true; }
          state.tokens[state.tokens.length - 1] = tok; // 演算子をおきかえる
          return true;
        }
        if (lt.kind === 'open' || lt.kind === 'func') {
          if (def.v === '-') { state.tokens.push(tok); return true; }
          return false;
        }
        state.tokens.push(tok);
        return true;
      }
      case 'post': {
        if (state.justEvaluated) continueFromResult();
        const lt = lastTok();
        if (!lt) {
          if (state.lastResult == null) return false;
          state.tokens = [literal(state.lastResult)];
        } else if (lt.kind === 'op' || lt.kind === 'open' || lt.kind === 'func') {
          return false;
        }
        state.tokens.push(tok);
        return true;
      }
      case 'func':
      case 'const':
      case 'open':
        if (state.justEvaluated) startFresh();
        state.tokens.push(tok);
        return true;
      case 'close': {
        if (state.justEvaluated) return false;
        const s = internal();
        const open = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length;
        const lt = lastTok();
        if (open <= 0 || !lt || lt.kind === 'op' || lt.kind === 'open' || lt.kind === 'func') return false;
        state.tokens.push(tok);
        return true;
      }
      default:
        return false;
    }
  }

  function insertAns() {
    if (state.lastResult == null) return false;
    if (state.justEvaluated) startFresh();
    state.tokens.push(literal(state.lastResult));
    return true;
  }

  function back() {
    if (state.justEvaluated) {
      startFresh();
      return true;
    }
    if (!state.tokens.length) return false;
    state.tokens.pop();
    return true;
  }

  function clearAll() {
    startFresh();
    els.expr.textContent = '';
    els.sub.textContent = '';
    els.sub.className = 'sub-line';
  }

  /** 式の文字列をトークン列にして読み込む（豆知識の「けいさんしてみる」用） */
  function loadExpr(str) {
    startFresh();
    let i = 0;
    while (i < str.length) {
      const c = str[i];
      if (/[0-9]/.test(c)) state.tokens.push({ v: c, d: c, kind: 'num' });
      else if (c === '.') state.tokens.push({ v: '.', d: '.', kind: 'num' });
      else if (c === '^') state.tokens.push({ ...KEYMAP.pow });
      else if (c === '!') state.tokens.push({ ...KEYMAP.fact });
      else if (str.startsWith('pi', i)) { state.tokens.push({ ...KEYMAP.pi }); i++; }
      else if (KEYMAP[c]) state.tokens.push({ ...KEYMAP[c] });
      i++;
    }
    els.expr.textContent = '';
    render();
  }

  /* =========================================================
     表示
     ========================================================= */
  function fitMain() {
    const el = els.main;
    let size = Math.max(34, Math.min(112, els.display.clientHeight * 0.4));
    el.style.fontSize = size + 'px';
    while (el.scrollWidth > el.clientWidth + 1 && size > 22) {
      size -= 3;
      el.style.fontSize = size + 'px';
    }
    el.scrollLeft = el.scrollWidth;
  }

  function render() {
    if (state.justEvaluated) return;
    els.main.textContent = displayText() || '0';
    els.main.classList.remove('result', 'rainbow', 'pop');
    fitMain();

    // 入力中の「こたえの予想」
    let preview = '';
    const iv = internal();
    const lt = lastTok();
    const singleNumber = /^[0-9.]*$/.test(iv) || /^\{[^}]*\}$/.test(iv);
    if (lt && !singleNumber && lt.kind !== 'op' && lt.kind !== 'func' && lt.kind !== 'open') {
      try {
        preview = '= ' + F(Calc.evaluate(iv, { deg: state.deg }));
      } catch (e) { /* 途中の式なので何もしない */ }
    }
    els.sub.textContent = preview;
    els.sub.className = 'sub-line';
  }

  function restartAnim(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function showResult(r, exprText) {
    state.lastResult = r;
    state.justEvaluated = true;
    state.tokens = [];
    els.expr.textContent = exprText;
    els.main.textContent = F(r);
    els.main.classList.remove('rainbow');
    els.main.classList.add('result');
    restartAnim(els.main, 'pop');
    fitMain();
    const ms = NumFun.toManShin(r);
    els.sub.textContent = ms ? 'よみかた： ' + ms : '';
    els.sub.className = 'sub-line';
  }

  function showError(msg) {
    Sound.error();
    restartAnim(els.display, 'shake');
    els.sub.textContent = '⚠️ ' + msg;
    els.sub.className = 'sub-line error';
    mascotSay(msg, 'sad');
    vibrate([30, 40, 30]);
  }

  function equals() {
    if (state.justEvaluated) {
      // もう一度おしたら、もう一度おいわい
      celebrate(state.lastResult, true);
      return;
    }
    if (!state.tokens.length) {
      Sound.nope();
      return;
    }
    const exprText = displayText();
    let r;
    try {
      r = Calc.evaluate(internal(), { deg: state.deg });
    } catch (e) {
      showError(e.message || 'けいさん できないよ');
      return;
    }
    r = Number(r.toPrecision(15));
    if (Object.is(r, -0)) r = 0;
    showResult(r, exprText + ' =');
    addHistory(exprText, r);
    celebrate(r);
    if (state.voice) speak(r, true);
  }

  /** 答えに合わせておいわいする */
  function celebrate(r, quiet) {
    const rect = els.display.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.7;
    const cy = rect.top + rect.height * 0.6;
    const glyphs = F(r).replace(/[^0-9]/g, '').split('');
    const sp = quiet ? null : NumFun.special(r);

    if (!sp || sp.level === 0) {
      Sound.equals();
      FX.burst(cx, cy, { count: 20, glyphs: glyphs.length ? glyphs : null });
      mascotSay(sp ? sp.msg : pick(CHEERS), 'happy');
      mascotAnim('jump');
      return;
    }
    if (sp.level === 1) {
      Sound.equals();
      setTimeout(() => Sound.sparkle(), 280);
      FX.burst(cx, cy, { count: 34, glyphs, speed: [4, 11] });
      mascotSay(sp.msg, 'wow');
      mascotAnim('jump');
      return;
    }
    // level 2 以上は にじいろ＋紙ふぶき
    els.main.classList.add('rainbow');
    restartAnim(els.display, 'flash');
    if (sp.jackpot || sp.level >= 3) Sound.jackpot();
    else Sound.fanfare();
    FX.burst(cx, cy, { count: 50, glyphs, speed: [5, 13] });
    FX.confetti(sp.level);
    mascotSay(sp.msg, 'wow', 3800);
    mascotAnim('spin');
    vibrate([20, 30, 20, 30, 60]);
  }

  /* =========================================================
     キー入力
     ========================================================= */
  function pressKey(k, btn) {
    if (state.busy) return;
    let ok = true;
    let kind = 'digit';

    if (/^[0-9]$/.test(k)) {
      ok = inputDigit(k);
    } else if (k === '00') {
      ok = inputDoubleZero();
    } else if (k === '.') {
      ok = inputDot();
      kind = 'sub';
    } else if (k === 'clear') {
      clearAll();
      kind = 'clear';
    } else if (k === 'back') {
      ok = back();
      kind = 'back';
    } else if (k === '=') {
      equals();
      return;
    } else if (k === 'deg') {
      toggleDeg();
      return;
    } else if (k === 'ans') {
      ok = insertAns();
      kind = 'func';
    } else {
      ok = inputKey(k);
      const def = KEYMAP[k];
      kind = def && (def.kind === 'op' || def.kind === 'post') ? 'op' : 'func';
    }

    if (!ok) {
      Sound.nope();
      if (btn) restartAnim(btn, 'nope');
      if (k === 'ans') mascotSay('まだ こたえが ないよ', 'sad', 1800);
      return;
    }

    // 音とエフェクト
    switch (kind) {
      case 'digit': {
        const n = k === '00' ? 0 : Number(k);
        Sound.digit(n);
        if (btn) {
          const r = btn.getBoundingClientRect();
          FX.floatText(r.left + r.width / 2, r.top + r.height * 0.3, k, DIGIT_COLORS[n]);
        }
        break;
      }
      case 'op': Sound.op(); break;
      case 'func': Sound.func(); break;
      case 'back': Sound.back(); break;
      case 'clear': {
        Sound.clear();
        const rect = els.display.getBoundingClientRect();
        FX.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, { count: 16, kinds: ['circle', 'star'], gravity: 0.05, speed: [2, 6] });
        if (Math.random() < 0.3) mascotSay('ぴかぴか！ きれいに なったよ', 'happy', 1600);
        break;
      }
      default: Sound.op();
    }
    if (btn && kind !== 'digit') {
      const r = btn.getBoundingClientRect();
      FX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 5, speed: [2, 5], size: [5, 10], life: [20, 35] });
    }
    mascotAnim('bob');
    vibrate(8);
    render();
  }

  function toggleDeg() {
    state.deg = !state.deg;
    const label = state.deg ? 'DEG' : 'RAD';
    els.badge.textContent = label;
    els.degKey.textContent = label;
    Sound.tab();
    mascotSay(state.deg ? 'かくどは「ど（°）」で けいさん するよ' : 'かくどは「ラジアン」で けいさん するよ', 'happy', 2200);
    render();
  }

  function bindKeys() {
    $$('[data-k]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        FX.ripple(btn, e.clientX, e.clientY);
        pressKey(btn.dataset.k, btn);
      });
      const up = () => btn.classList.remove('pressed');
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => btn.addEventListener(t, up));
    });

    // パソコンのキーボードでも使えるように
    const KB = {
      '+': '+', '-': '-', '*': '*', 'x': '*', '/': '/', '%': '%', '^': 'pow', '(': '(', ')': ')', '!': 'fact',
      '.': '.', 'Enter': '=', '=': '=', 'Backspace': 'back', 'Escape': 'clear', 'Delete': 'clear',
    };
    document.addEventListener('keydown', (e) => {
      if (!els.card.hidden) {
        if (e.key === 'Escape' || e.key === 'Enter') closeCard();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = /^[0-9]$/.test(e.key) ? e.key : KB[e.key];
      if (!k) return;
      e.preventDefault();
      Sound.unlock();
      const btn = document.querySelector(`[data-k="${k}"]`);
      const visible = btn && btn.offsetParent !== null ? btn : null;
      if (visible) {
        visible.classList.add('pressed');
        setTimeout(() => visible.classList.remove('pressed'), 120);
      }
      pressKey(k, visible);
    });
  }

  /* =========================================================
     マスコット「カズくん」
     ========================================================= */
  let bubbleTimer = null;
  function mascotSay(text, mood = 'happy', ms = 2600) {
    els.bubble.textContent = text;
    els.bubble.classList.remove('show');
    void els.bubble.offsetWidth;
    els.bubble.classList.add('show');
    els.mascotWrap.dataset.mood = mood;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      els.bubble.classList.remove('show');
      els.mascotWrap.dataset.mood = 'happy';
    }, ms);
  }

  function mascotAnim(cls) {
    const m = els.mascot;
    m.classList.remove('jump', 'bob', 'spin');
    void m.offsetWidth;
    m.classList.add(cls);
  }

  /* =========================================================
     タブ
     ========================================================= */
  function setTab(name, silent) {
    if (wideMQ.matches && name === 'basic') name = 'func';
    state.tab = name;
    document.body.dataset.tab = name;
    $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
    if (!silent) Sound.tab();
    requestAnimationFrame(fitMain);
  }

  function bindTabs() {
    $$('.tab').forEach((t) => {
      t.addEventListener('click', () => {
        if (t.dataset.tab === state.tab) return;
        setTab(t.dataset.tab);
      });
    });
    const onChange = () => {
      if (wideMQ.matches && state.tab === 'basic') setTab('func', true);
      requestAnimationFrame(fitMain);
    };
    if (wideMQ.addEventListener) wideMQ.addEventListener('change', onChange);
    else if (wideMQ.addListener) wideMQ.addListener(onChange);
  }

  /* =========================================================
     履歴
     ========================================================= */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function addHistory(exprText, r) {
    state.history.unshift({ e: exprText, r, t: F(r) });
    if (state.history.length > 50) state.history.length = 50;
    store.set('ken-history', state.history);
    renderHistory();
  }

  function renderHistory() {
    if (!state.history.length) {
      els.histList.innerHTML = '<div class="hist-empty">まだ けいさん してないよ<br>🧮</div>';
      return;
    }
    els.histList.innerHTML = state.history
      .map((h, i) => `<button class="hist-item" data-i="${i}"><span class="he">${esc(h.e)} =</span><span class="hr">${esc(h.t)}</span></button>`)
      .join('');
  }

  function bindHistory() {
    els.histList.addEventListener('click', (e) => {
      const b = e.target.closest('.hist-item');
      if (!b || state.busy) return;
      const h = state.history[Number(b.dataset.i)];
      if (!h) return;
      showResult(h.r, h.e + ' =');
      Sound.pop();
      mascotSay('りれきから よびだしたよ！', 'happy', 1800);
    });

    let confirmTimer = null;
    els.histClear.addEventListener('click', () => {
      if (!state.history.length) return;
      if (!els.histClear.classList.contains('confirm')) {
        els.histClear.classList.add('confirm');
        els.histClear.textContent = '⚠️ ほんとうに けす？ もういちど おしてね';
        Sound.nope();
        clearTimeout(confirmTimer);
        confirmTimer = setTimeout(resetClearBtn, 2500);
        return;
      }
      state.history = [];
      store.set('ken-history', state.history);
      renderHistory();
      resetClearBtn();
      Sound.clear();
      mascotSay('りれきを ぜんぶ けしたよ', 'happy', 1800);
    });
    function resetClearBtn() {
      els.histClear.classList.remove('confirm');
      els.histClear.textContent = '🗑️ りれきを ぜんぶけす';
    }
  }

  /* =========================================================
     カード（ポップアップ）
     ========================================================= */
  let closeTimer = null;
  function openCard(title, html, actions = []) {
    clearTimeout(closeTimer);
    els.cardTitle.textContent = title;
    els.cardBody.innerHTML = html;
    els.cardActions.innerHTML = '';
    actions.forEach((a) => {
      const b = document.createElement('button');
      b.className = 'card-btn';
      b.textContent = a.label;
      b.addEventListener('click', a.fn);
      els.cardActions.appendChild(b);
    });
    const close = document.createElement('button');
    close.className = 'card-btn' + (actions.length ? ' sub' : '');
    close.textContent = 'とじる';
    close.addEventListener('click', closeCard);
    els.cardActions.appendChild(close);
    els.card.hidden = false;
    els.card.querySelector('.card').scrollTop = 0;
    requestAnimationFrame(() => els.card.classList.add('show'));
    Sound.pop();
  }

  function closeCard() {
    if (els.card.hidden) return;
    els.card.classList.remove('show');
    Sound.back();
    closeTimer = setTimeout(() => { els.card.hidden = true; }, 230);
  }

  /* =========================================================
     ふしぎ（数あそび）
     ========================================================= */
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const chip = (text, i) => `<span class="chip" style="--cc:${DIGIT_COLORS[i % 10]};--d:${Math.min(i, 40) * 0.03}s">${text}</span>`;

  /** いまの数（答え or 入力中の式の値） */
  function currentValue() {
    if (state.justEvaluated) return state.lastResult;
    if (state.tokens.length) {
      try {
        return Number(Calc.evaluate(internal(), { deg: state.deg }).toPrecision(15));
      } catch (e) {
        return null;
      }
    }
    return state.lastResult != null ? state.lastResult : 0;
  }

  function needInt(v, min, max, what) {
    if (!Number.isInteger(v) || v < min) {
      mascotSay(`${what || (min >= 1 ? '1いじょうの せいすう' : '0いじょうの せいすう')}で ためしてね`, 'sad');
      Sound.nope();
      return false;
    }
    if (v > max) {
      mascotSay(`${F(max)} までの 数で ためしてね`, 'sad');
      Sound.nope();
      return false;
    }
    return true;
  }

  const FUN = {
    inspect(v) {
      const p = NumFun.properties(v);
      const yes = p.items.filter((x) => x.yes).length;
      const html =
        `<div class="big-answer">${F(v)}</div>` +
        (p.note ? `<p class="note">${esc(p.note)}</p>` : '') +
        `<div class="props">` +
        p.items.map((x, i) => `<div class="prop ${x.yes ? 'yes' : ''}" style="--d:${i * 0.04}s"><div class="pk">${x.yes ? '✨ ' : ''}${esc(x.k)}</div><div class="pv">${esc(x.v)}</div></div>`).join('') +
        `</div>`;
      openCard('🔍 数を しらべたよ', html);
      if (yes >= 2) {
        Sound.sparkle();
        mascotSay(`とくべつポイントが ${yes}こ も ある！`, 'wow');
      } else {
        mascotSay('いろんな ひみつが わかったね', 'happy');
      }
    },

    prime(v) {
      if (!needInt(v, 0, NumFun.PRIME_LIMIT)) return;
      const next = NumFun.nextPrime(v);
      const prev = NumFun.prevPrime(v);
      const around = `<div class="kv"><span class="k">まえの そすう</span><span class="v">${prev ? F(prev) : 'なし'}</span><span class="k">つぎの そすう</span><span class="v">${F(next)}</span></div>`;
      if (NumFun.isPrime(v)) {
        openCard('💎 そすう チェック', `<div class="big-answer">${F(v)}</div><div class="verdict yes">⭕ そすう！</div><p>1 と ${F(v)} でしか わりきれない <b>とくべつな数</b> だよ</p>${around}`);
        setTimeout(() => { Sound.fanfare(); FX.confetti(1); }, 150);
        mascotSay('そすう はっけん！ やったね！', 'wow');
      } else if (v < 2) {
        openCard('💎 そすう チェック', `<div class="big-answer">${F(v)}</div><div class="verdict no">❌ そすうじゃない</div><p>そすうは <b>2いじょう</b> の数で きまるんだ</p>${around}`);
        mascotSay('0 と 1 は そすうじゃ ないんだ', 'happy');
      } else {
        const p = NumFun.factorize(v)[0][0];
        openCard('💎 そすう チェック', `<div class="big-answer">${F(v)}</div><div class="verdict no">❌ そすうじゃない</div><p>${F(v)} = <b>${F(p)}</b> × <b>${F(v / p)}</b> で わりきれるよ</p>${around}`);
        mascotSay('おしい！ でも つぎの そすうは ちかいよ', 'happy');
      }
    },

    factor(v) {
      if (!needInt(v, 2, NumFun.PRIME_LIMIT, '2いじょうの せいすう')) return;
      const f = NumFun.factorize(v);
      const expr = f.map(([p, e]) => F(p) + (e > 1 ? Calc.toSuperscript(e) : '')).join(' × ');
      const list = [];
      f.forEach(([p, e]) => { for (let i = 0; i < e; i++) list.push(F(p)); });
      const chips = list.slice(0, 60).map((t, i) => chip(t, i)).join(' ');
      const isP = f.length === 1 && f[0][1] === 1;
      openCard('🧩 そいんすう ぶんかい',
        `<div class="big-answer sm">${F(v)}</div><div class="eq">= ${expr}</div><div class="chips">${chips}</div>` +
        `<p class="note">${isP ? 'そすう だから これいじょう わけられない！' : 'そすう（これいじょう わけられない数）の かけざんに したよ'}</p>`);
      mascotSay(isP ? 'これは そすう だね！' : `${list.length}この そすうで できてるよ！`, isP ? 'wow' : 'happy');
    },

    divisors(v) {
      if (!needInt(v, 1, NumFun.PRIME_LIMIT)) return;
      const ds = NumFun.divisors(v);
      const shown = ds.slice(0, 300);
      let pairs = '';
      if (ds.length <= 40) {
        const half = Math.ceil(ds.length / 2);
        pairs = '<p class="note">かけざんの ペア</p><div class="chips">' +
          ds.slice(0, half).map((d, i) => chip(`${F(d)} × ${F(v / d)}`, i + 3)).join('') + '</div>';
      }
      openCard('🍰 やくすう',
        `<div class="big-answer sm">${F(v)}</div><p>わりきれる数（やくすう）は <b>${ds.length}こ</b></p>` +
        `<div class="chips">${shown.map((d, i) => chip(F(d), i)).join('')}${ds.length > 300 ? ' …' : ''}</div>${pairs}`);
      mascotSay(`やくすうは ${ds.length}こ あったよ！`, 'happy');
    },

    bin(v) {
      if (!needInt(v, 0, NumFun.MAX_SAFE)) return;
      const raw = v.toString(2);
      const padded = raw.padStart(Math.ceil(raw.length / 4) * 4, '0');
      const groups = padded.match(/.{4}/g);
      let idx = 0;
      const bits = groups.map((g) => `<div class="bit-group">${g.split('').map((ch) => `<span class="bit ${ch === '1' ? 'on' : ''}" style="--d:${(idx++) * 0.02}s"></span>`).join('')}</div>`).join('');
      openCard('💡 2しんすう',
        `<div class="big-answer sm">${F(v)}</div><div class="eq">= ${groups.join(' ')}</div><div class="bits">${bits}</div>` +
        `<p class="note">2しんすうは 0 と 1 だけで あらわす数。コンピューターの ことば だよ！<br>ひかっている ライトが「1」だよ</p>`);
      mascotSay(`${raw.length}けたの 2しんすう に なったよ`, 'happy');
    },

    hex(v) {
      if (!needInt(v, 0, NumFun.MAX_SAFE)) return;
      const hex = v.toString(16).toUpperCase();
      openCard('🤖 16しんすう',
        `<div class="big-answer mono">${hex}</div>` +
        `<div class="kv"><span class="k">10しんすう</span><span class="v">${F(v)}</span><span class="k">16しんすう</span><span class="v">${hex}</span><span class="k">8しんすう</span><span class="v">${v.toString(8)}</span><span class="k">2しんすう</span><span class="v">${v.toString(2)}</span></div>` +
        `<p class="note">16しんすうは 0〜9 と A〜F の 16この もじで あらわすよ<br>A=10, B=11, C=12, D=13, E=14, F=15</p>`);
      mascotSay('ロボットの ことばみたい！', 'happy');
    },

    roman(v) {
      if (!needInt(v, 1, 3999)) return;
      const r = NumFun.toRoman(v);
      const chips = r.parts.map(([n, s], i) => chip(`${s} = ${n}`, i)).join('');
      openCard('🏛️ ローマ数字',
        `<div class="big-answer">${r.text}</div><div class="chips">${chips}</div>` +
        `<p class="note">I=1, V=5, X=10, L=50, C=100, D=500, M=1000<br>ローマ数字には 0 が ないんだよ</p>`);
      mascotSay('むかしの ローマの 数字だよ！', 'happy');
    },

    kanji(v) {
      if (!needInt(v, 0, NumFun.MAX_SAFE)) return;
      const kan = NumFun.toKanji(v);
      const yomi = NumFun.toYomi(v);
      const ms = NumFun.toManShin(v);
      openCard('✍️ かんすうじ',
        `<div class="big-answer ${kan.length > 10 ? 'sm' : ''}">${kan}</div><div class="yomi">${yomi}</div>` +
        `<div class="kv"><span class="k">すうじ</span><span class="v">${F(v)}</span>${ms ? `<span class="k">まぜがき</span><span class="v">${ms}</span>` : ''}</div>`,
        [{ label: '🗣️ よみあげる', fn: () => speak(v) }]);
      mascotSay('かんじで かくと こうなるよ', 'happy');
    },

    table(v) {
      if (!Number.isFinite(v)) return;
      const rows = [];
      for (let i = 1; i <= 9; i++) {
        const ans = Number((v * i).toPrecision(12));
        rows.push(`<div class="kuku-row" style="--d:${i * 0.07}s"><span class="a">${F(v)}</span>×<span class="b">${i}</span>=<span class="c">${F(ans)}</span></div>`);
        Sound.note(i - 1, 0.1 + i * 0.07);
      }
      openCard(`📋 ${F(v)} の だん`, `<div class="kuku">${rows.join('')}</div>`);
      mascotSay(`${F(v)} の だん、いえるかな？`, 'happy');
    },

    speak(v) {
      if (!speak(v)) mascotSay('この きかいでは よみあげ できないみたい', 'sad');
      else mascotSay('よみあげるよ！ 🗣️', 'happy', 1800);
    },
  };

  function funAction(f) {
    if (state.busy) return;
    if (f === 'roulette') return roulette();
    if (f === 'trivia') return showTrivia();
    const v = currentValue();
    if (v == null || !Number.isFinite(v)) {
      showError('いまの しきが へんだよ');
      return;
    }
    if (FUN[f]) FUN[f](v);
  }

  /** ルーレット: 1〜100 のどれかが でるよ */
  function roulette() {
    state.busy = true;
    startFresh();
    els.expr.textContent = '🎰 ルーレット';
    els.sub.textContent = '';
    els.main.classList.remove('result', 'rainbow', 'pop');
    const target = 1 + Math.floor(Math.random() * 100);
    let delay = 35;
    mascotSay('ドキドキ…！', 'wow', 4000);
    const tick = () => {
      els.main.textContent = String(1 + Math.floor(Math.random() * 100));
      fitMain();
      Sound.tick();
      delay *= 1.11;
      if (delay < 380) {
        setTimeout(tick, delay);
      } else {
        state.busy = false;
        showResult(target, '🎰 ルーレット');
        addHistory('🎰 ルーレット', target);
        celebrate(target);
      }
    };
    tick();
  }

  let lastTrivia = -1;
  function showTrivia() {
    let i;
    do { i = Math.floor(Math.random() * NumFun.TRIVIA.length); } while (i === lastTrivia && NumFun.TRIVIA.length > 1);
    lastTrivia = i;
    const t = NumFun.TRIVIA[i];
    const actions = [];
    if (t.expr) {
      actions.push({
        label: '🧮 けいさん してみる',
        fn: () => {
          closeCard();
          loadExpr(t.expr);
          mascotSay('「＝」を おしてみて！', 'wow', 3000);
        },
      });
    }
    actions.push({ label: '🔀 つぎの ひみつ', fn: () => showTrivia() });
    openCard('🌟 数の ひみつ', `<p style="font-weight:800;font-size:1.1em">${esc(t.t)}</p>`, actions);
    Sound.sparkle();
  }

  function bindFun() {
    $$('[data-f]').forEach((b) => {
      b.addEventListener('click', (e) => {
        Sound.unlock();
        const r = b.getBoundingClientRect();
        FX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 8, speed: [2, 6], size: [6, 12], life: [25, 45] });
        funAction(b.dataset.f);
        e.preventDefault();
      });
    });
    els.card.addEventListener('click', (e) => {
      if (e.target === els.card) closeCard();
    });
  }

  /* =========================================================
     よみあげ（音声合成）
     ========================================================= */
  function speak(v, isAnswer) {
    if (!('speechSynthesis' in window)) return false;
    let text;
    if (Number.isInteger(v) && Math.abs(v) <= NumFun.MAX_SAFE) {
      text = (v < 0 ? 'マイナス ' : '') + NumFun.toYomi(Math.abs(v));
    } else {
      text = String(Number(v.toPrecision(12))).replace('-', 'マイナス ');
    }
    if (isAnswer) text = 'こたえは、' + text;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = 1;
    u.pitch = 1.3;
    const voice = speechSynthesis.getVoices().find((x) => x.lang && x.lang.replace('_', '-').startsWith('ja'));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
    return true;
  }

  /* =========================================================
     ヘッダーボタン・マスコット
     ========================================================= */
  function updateHeaderButtons() {
    els.btnSound.textContent = Sound.enabled ? '🔊' : '🔇';
    els.btnSound.classList.toggle('off', !Sound.enabled);
    els.btnVoice.classList.toggle('off', !state.voice);
  }

  function bindHeader() {
    els.btnSound.addEventListener('click', () => {
      Sound.unlock();
      Sound.setEnabled(!Sound.enabled);
      updateHeaderButtons();
      if (Sound.enabled) {
        Sound.pop();
        mascotSay('おと オン！ 🎵', 'happy', 1600);
      } else {
        mascotSay('おと オフ… しーっ 🤫', 'happy', 1600);
      }
    });
    els.btnVoice.addEventListener('click', () => {
      state.voice = !state.voice;
      store.set('ken-voice', state.voice);
      updateHeaderButtons();
      Sound.tab();
      mascotSay(state.voice ? 'こたえを こえで よみあげるよ！' : 'よみあげは おやすみ', 'happy', 2000);
      if (state.voice && 'speechSynthesis' in window) {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance('よみあげ、オン！');
        u.lang = 'ja-JP';
        u.pitch = 1.3;
        speechSynthesis.speak(u);
      }
    });
    els.mascot.addEventListener('click', () => {
      Sound.unlock();
      Sound.boing();
      mascotAnim('jump');
      mascotSay(pick(MASCOT_TALK), 'wow', 3000);
      const r = els.mascot.getBoundingClientRect();
      FX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 14, glyphs: '123456789'.split(''), speed: [3, 7] });
    });
  }

  /* =========================================================
     ホーム画面用アイコンをその場で作る
     ========================================================= */
  function makeTouchIcon() {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 180;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 180, 180);
      grad.addColorStop(0, '#7c4dff');
      grad.addColorStop(1, '#ff5c8a');
      g.fillStyle = grad;
      g.fillRect(0, 0, 180, 180);
      g.fillStyle = '#ffd23f';
      g.beginPath();
      g.arc(90, 78, 52, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#2b2250';
      g.beginPath(); g.ellipse(72, 72, 7, 10, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(108, 72, 7, 10, 0, 0, Math.PI * 2); g.fill();
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.strokeStyle = '#2b2250';
      g.beginPath(); g.moveTo(74, 94); g.quadraticCurveTo(90, 110, 106, 94); g.stroke();
      g.fillStyle = '#fff';
      g.font = '800 34px "Hiragino Maru Gothic ProN", sans-serif';
      g.textAlign = 'center';
      g.fillText('1+2=3', 90, 166);
      $('#touchIcon').href = c.toDataURL('image/png');
    } catch (e) { /* 何もしない */ }
  }

  /* ---------- 小物 ---------- */
  function vibrate(p) {
    if (navigator.vibrate) {
      try { navigator.vibrate(p); } catch (e) { /* 何もしない */ }
    }
  }

  function greet() {
    const h = new Date().getHours();
    const g = h >= 4 && h < 10 ? 'おはよう' : h < 17 ? 'こんにちは' : 'こんばんは';
    mascotSay(`けんちゃん、${g}！ いっしょに けいさん しよう！`, 'happy', 3500);
    mascotAnim('jump');
  }

  /* =========================================================
     はじめる
     ========================================================= */
  function init() {
    FX.initBackground($('#bg'));
    bindKeys();
    bindTabs();
    bindHistory();
    bindFun();
    bindHeader();
    renderHistory();
    updateHeaderButtons();
    setTab(wideMQ.matches ? 'func' : 'basic', true);
    makeTouchIcon();
    render();

    // iOS の音のロック解除（最初にさわったとき）
    ['touchend', 'pointerup', 'click', 'keydown'].forEach((t) =>
      document.addEventListener(t, () => Sound.unlock(), { passive: true }));

    // ピンチ拡大・ダブルタップ拡大・長押しメニューをふせぐ
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => e.preventDefault());
    document.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('resize', () => requestAnimationFrame(fitMain));
    if ('speechSynthesis' in window) speechSynthesis.getVoices();

    setTimeout(greet, 400);
  }

  init();
})();
