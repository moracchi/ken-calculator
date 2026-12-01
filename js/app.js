/**
 * けんちゃん専用計算機 メインロジック（45桁対応版）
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
  const F = (r) => Calc.format(r);
  const FB = (bi) => Calc.format(Calc.make(bi));
  const MAX_DIGITS = 45;     // 1つの数字で入力できる最大けた数（整数も小数も45けた）
  const MAX_TOKENS = 160;    // 1つの式で入力できる最大トークン数
  const BIN_HEX_LIMIT = 10n ** 60n;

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
    'ぼく カズくん！ 数字が だいすき！', '0 は インドで うまれたんだって', 'π は 45けた まで 見えるよ！',
    '1億 は 1 のあとに 0 が 8こ！', 'そすうは むげんに あるんだよ', '9 × 9 = 81！',
    '2 は ゆいいつの ぐうすうの そすう！', '数字キーを おすと ドレミが なるよ♪',
    '「ふしぎ」タブで 数を しらべてみて！', '777 を つくると いいこと あるかも…？',
    '2^100 を けいさん してみて！', '⌫ を ながおしすると ずーっと けせるよ',
  ];

  /* ---------- 状態 ---------- */
  const state = {
    tokens: [],
    justEvaluated: false,
    lastResult: null, // Calc の分数 {n: bigint, d: bigint}
    repeat: null,     // ＝れんぞく用：さいごの「演算子＋数」 {op: トークン, val: 分数}
    deg: true,
    tab: 'basic',
    busy: false,
    cardOpen: false,
    subAction: null,
    history: store.get('ken-history', []),
    voice: store.get('ken-voice', false),
  };

  /* ---------- 要素 ---------- */
  const els = {
    display: $('#display'),
    mainBox: $('#mainBox'),
    main: $('#mainLine'),
    expr: $('#exprLine'),
    sub: $('#subLine'),
    badge: $('#modeBadge'),
    digitBadge: $('#digitBadge'),
    btnCopy: $('#btnCopy'),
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
     表示用の整形
     ========================================================= */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /**
   * 文字列を見やすく折り返せるHTMLにする
   * - カンマの後ろに <wbr> を入れて、3けたの途中で割れないようにする
   * - 小数点以下は 5けたごとにうすく区切る（コピー時に空白は入らない）
   * - 指数（×10⁴⁵）は途中で割れないようにまとめる
   */
  function formatHtml(str) {
    const parts = [];
    const re = /×10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+|\.\d*|,|[+−×÷^]/g;
    let last = 0;
    let m;
    while ((m = re.exec(str))) {
      if (m.index > last) parts.push(esc(str.slice(last, m.index)));
      const tok = m[0];
      if (tok.startsWith('×10')) {
        parts.push(`<wbr><span class="exp">${esc(tok)}</span>`);
      } else if (tok === ',') {
        parts.push(',<wbr>');
      } else if (tok[0] === '.') {
        const fp = tok.slice(1);
        parts.push('<span class="dot">.</span>');
        if (fp) {
          const chunks = fp.match(/.{1,5}/g) || [];
          parts.push(chunks.map((c, idx) => `<span class="${idx ? 'dg dg-sp' : 'dg'}">${c}</span>`).join('<wbr>'));
        }
      } else {
        parts.push((m.index > 0 ? '<wbr>' : '') + esc(tok));
      }
      last = re.lastIndex;
    }
    if (last < str.length) parts.push(esc(str.slice(last)));
    return parts.join('');
  }

  /** カード内の大きな数字の文字サイズクラスをえらぶ */
  function answerSizeClass(str) {
    if (str.length > 26) return 'xs';
    if (str.length > 12) return 'sm';
    return '';
  }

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
  const segDigitCount = (seg) => (seg.startsWith('0.') ? seg.slice(2) : seg.replace('.', '')).length;
  const literal = (r) => ({ v: `{${Calc.serialize(r)}}`, d: F(r), kind: 'num' });

  /** 表示用に、入力中の数字の整数部分にカンマを入れる */
  function pretty(s) {
    return s.replace(/\d+(\.\d*)?/g, (m) => {
      const [a, b] = m.split('.');
      return Calc.commafy(a) + (b !== undefined ? '.' + b : '');
    });
  }

  function startFresh() {
    state.tokens = [];
    state.justEvaluated = false;
    state.repeat = null;
  }

  function continueFromResult() {
    state.tokens = state.lastResult != null ? [literal(state.lastResult)] : [];
    state.justEvaluated = false;
    state.repeat = null;
  }

  function inputDigit(d) {
    if (state.justEvaluated) startFresh();
    const seg = curNumberSeg();
    if (segDigitCount(seg) >= MAX_DIGITS || state.tokens.length >= MAX_TOKENS) return false;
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
    const rem = MAX_DIGITS - segDigitCount(seg);
    if (rem <= 0 || state.tokens.length >= MAX_TOKENS) return false;
    if (rem === 1) return inputDigit('0');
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
    setSub('', null);
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  /** 式の文字列をトークン列にして読み込む（豆知識の「けいさんしてみる」用） */
  function loadExpr(str) {
    startFresh();
    const funcKeys = ['sqrt(', 'sin(', 'cos(', 'tan(', 'log(', 'ln('];
    let i = 0;
    while (i < str.length) {
      const fn = funcKeys.find((f) => str.startsWith(f, i));
      if (fn) {
        state.tokens.push({ ...KEYMAP[fn] });
        i += fn.length;
        continue;
      }
      if (str.startsWith('pi', i)) {
        state.tokens.push({ ...KEYMAP.pi });
        i += 2;
        continue;
      }
      const c = str[i];
      if (/[0-9]/.test(c)) state.tokens.push({ v: c, d: c, kind: 'num' });
      else if (c === '.') state.tokens.push({ v: '.', d: '.', kind: 'num' });
      else if (c === '^') state.tokens.push({ ...KEYMAP.pow });
      else if (c === '!') state.tokens.push({ ...KEYMAP.fact });
      else if (KEYMAP[c]) state.tokens.push({ ...KEYMAP[c] });
      i++;
    }
    els.expr.textContent = '';
    render();
  }

  /* =========================================================
     表示・自動折り返し・桁数バッジ
     ========================================================= */
  function setSub(text, action, isError) {
    state.subAction = action || null;
    els.sub.textContent = text;
    els.sub.className = 'sub-line' + (isError ? ' error' : '') + (action ? ' clickable' : '');
  }

  /** 桁数バッジを更新する */
  function updateDigitBadge(r) {
    let label = '';
    if (r) {
      if (Calc.isInt(r)) {
        const len = Calc.intDigits(r);
        if (len >= 4) {
          const a = r.n < 0n ? -r.n : r.n;
          const tu = NumFun.topUnit(a);
          label = `${len}けた` + (tu && tu.k ? `・${tu.k}` : len > 72 ? '・超大きい' : '');
        }
      } else {
        const s = F(r);
        if (!s.includes('×10')) {
          const [ip, fp = ''] = s.replace(/[−,]/g, '').split('.');
          if (fp.length >= 4 && ip === '0') label = `小数${fp.length}けた`;
          else if (fp.length >= 4) label = `小数${fp.length}けた`;
          else if (ip.length >= 4) label = `${ip.length}けた`;
        } else {
          const exp = s.split('×10')[1] || '';
          label = `10${exp}`;
        }
      }
    } else if (state.tokens.length) {
      const seg = curNumberSeg();
      if (seg.includes('.')) {
        const [ip, fp] = seg.split('.');
        if (fp.length >= 4) label = `小数${fp.length}けた`;
        else if (ip.length >= 4) label = `${ip.length}けた`;
      } else if (seg.length >= 4) {
        label = `${seg.length}けた`;
      }
    }
    els.digitBadge.textContent = label;
    els.digitBadge.hidden = !label;
  }

  /** コピーボタンの表示を切り替える */
  function updateCopyBtn() {
    const hasVal = state.justEvaluated || state.tokens.length > 0;
    els.btnCopy.hidden = !hasVal;
  }

  /** 1行に収まれば大きく1行、長ければ見やすく複数行に折り返して文字サイズを合わせる */
  function fitMain() {
    const el = els.main;
    const box = els.mainBox;
    const boxW = box.clientWidth;
    const boxH = box.clientHeight;
    if (!boxW || !boxH) {
      el.style.fontSize = '48px';
      return;
    }

    // 1. まず1行でおさまるか試す
    el.classList.remove('wrap');
    const maxSize = Math.max(32, Math.min(96, Math.floor(boxH * 0.72)));
    const wrapThreshold = Math.max(24, Math.min(36, Math.floor(boxH * 0.34)));
    let size = maxSize;
    el.style.fontSize = size + 'px';
    while (el.scrollWidth > boxW + 1 && size > wrapThreshold) {
      size -= 2;
      el.style.fontSize = size + 'px';
    }

    // 2. まだはみ出すなら複数行に折り返す
    if (el.scrollWidth > boxW + 1) {
      el.classList.add('wrap');
      size = Math.max(20, Math.min(44, Math.floor(boxH * 0.44)));
      el.style.fontSize = size + 'px';
      while ((el.scrollHeight > boxH + 2 || el.scrollWidth > boxW + 2) && size > 15) {
        size -= 2;
        el.style.fontSize = size + 'px';
      }
      box.scrollTop = box.scrollHeight;
    } else {
      box.scrollTop = 0;
    }
  }

  function render() {
    if (state.justEvaluated) return;
    const txt = displayText() || '0';
    els.main.innerHTML = formatHtml(txt);
    els.main.classList.remove('result', 'rainbow', 'pop');
    updateDigitBadge(null);
    updateCopyBtn();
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
    setSub(preview, null);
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
    state.repeat = null;
    els.expr.textContent = exprText;
    els.main.innerHTML = formatHtml(F(r));
    els.main.classList.remove('rainbow');
    els.main.classList.add('result');
    restartAnim(els.main, 'pop');
    updateDigitBadge(r);
    updateCopyBtn();
    fitMain();

    const ms = NumFun.toManShin(r);
    if (ms) {
      setSub('よみかた： ' + ms, () => FUN.kanji(r));
    } else if (Calc.isInt(r) && Calc.intDigits(r) >= 73) {
      setSub(`${Calc.intDigits(r)}けた！ むりょうたいすう より 大きい数`, () => FUN.inspect(r));
    } else if (!Calc.isInt(r) && r.d <= 10000n) {
      setSub(`分数にすると： ${r.n} / ${r.d}`, () => FUN.inspect(r));
    } else {
      setSub('', null);
    }
  }

  function showError(msg) {
    Sound.error();
    restartAnim(els.display, 'shake');
    setSub('⚠️ ' + msg, null, true);
    mascotSay(msg, 'sad');
    vibrate([30, 40, 30]);
  }

  /**
   * 式のさいごの「演算子＋数」をとりだす（＝を つづけて おしたときに くりかえす計算）
   * 例：2×2 → {×, 2}、10−3 → {−, 3}、1+2×3 → {×, 3}
   */
  function findRepeat() {
    const t = state.tokens;
    // とじていないカッコは自動でとじるので、その分だけ内側にいるとして数える
    let depth = 0;
    for (const k of t) {
      if (k.kind === 'open' || k.kind === 'func') depth++;
      else if (k.kind === 'close') depth--;
    }
    for (let i = t.length - 1; i > 0; i--) {
      const k = t[i];
      if (k.kind === 'close') depth++;
      else if (k.kind === 'open' || k.kind === 'func') depth--;
      if (depth !== 0 || k.kind !== 'op') continue;
      const prev = t[i - 1];
      if (prev.kind === 'op' || prev.kind === 'open' || prev.kind === 'func') continue; // 2×−3 のマイナスは符号
      const rest = t.slice(i + 1);
      if (!rest.length) return null;
      try {
        return { op: k, val: Calc.evaluate(rest.map((x) => x.v).join(''), { deg: state.deg }) };
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  /** ＝を つづけて おしたとき：前の答えに、さいごの「演算子＋数」をもう一度つかう（4 → 8 → 16…） */
  function repeatEquals() {
    const { op, val } = state.repeat;
    const base = state.lastResult;
    const baseText = base.n < 0n && op.v === '^' ? `(${F(base)})` : F(base);
    const valText = val.n < 0n ? `(${F(val)})` : F(val);
    const exprText = `${baseText}${op.d}${valText}`;
    let r;
    try {
      r = Calc.evaluate(`{${Calc.serialize(base)}}${op.v}{${Calc.serialize(val)}}`, { deg: state.deg });
    } catch (e) {
      showError(e.message || 'けいさん できないよ');
      return;
    }
    const rep = state.repeat;
    showResult(r, exprText + ' =');
    state.repeat = rep;
    addHistory(exprText, r);
    celebrate(r);
    if (state.voice) speak(r, true);
  }

  function equals() {
    if (state.justEvaluated) {
      if (state.repeat && state.lastResult != null) {
        repeatEquals();
        return;
      }
      // くりかえす計算がないときは、もう一度おいわい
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
    const rep = findRepeat();
    showResult(r, exprText + ' =');
    state.repeat = rep;
    addHistory(exprText, r);
    celebrate(r);
    if (state.voice) speak(r, true);
  }

  /** 答えに合わせておいわいする */
  function celebrate(r, quiet) {
    const rect = els.display.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.7;
    const cy = rect.top + rect.height * 0.6;
    const glyphs = F(r).replace(/[^0-9]/g, '').slice(0, 20).split('');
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
      else if (/^[0-9]$|^00$/.test(k) && segDigitCount(curNumberSeg()) >= MAX_DIGITS) {
        mascotSay(`ひとつの数は ${MAX_DIGITS}けた まで だよ`, 'sad', 1800);
      }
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
    let holdTimer = null;
    let repeatTimer = null;
    const stopRepeat = () => {
      clearTimeout(holdTimer);
      clearInterval(repeatTimer);
      holdTimer = null;
      repeatTimer = null;
    };

    $$('[data-k]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        FX.ripple(btn, e.clientX, e.clientY);
        pressKey(btn.dataset.k, btn);
        // ⌫ を長押しすると連続で消せる
        if (btn.dataset.k === 'back') {
          stopRepeat();
          holdTimer = setTimeout(() => {
            repeatTimer = setInterval(() => {
              if (!back()) { stopRepeat(); return; }
              Sound.back();
              render();
            }, 65);
          }, 380);
        }
      });
      const up = () => {
        btn.classList.remove('pressed');
        if (btn.dataset.k === 'back') stopRepeat();
      };
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => btn.addEventListener(t, up));
    });

    // パソコン・iPad外付けキーボードでも使えるように
    const KB = {
      '+': '+', '-': '-', '*': '*', 'x': '*', '/': '/', '%': '%', '^': 'pow', '(': '(', ')': ')', '!': 'fact',
      '.': '.', 'Enter': '=', '=': '=', 'Backspace': 'back', 'Escape': 'clear', 'Delete': 'clear',
    };
    document.addEventListener('keydown', (e) => {
      if (state.cardOpen) {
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

    // 貼り付け（ペースト）で数字を入れられる
    document.addEventListener('paste', (e) => {
      if (state.cardOpen || state.busy) return;
      const raw = (e.clipboardData && e.clipboardData.getData('text')) || '';
      const norm = raw
        .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
        .replace(/[，,\s_]/g, '')
        .replace(/[−ー―]/g, '-')
        .replace(/．/g, '.');
      if (!/^-?\d+(\.\d+)?$/.test(norm)) return;
      e.preventDefault();
      if (state.justEvaluated) startFresh();
      if (norm[0] === '-') inputKey('-');
      const body = norm[0] === '-' ? norm.slice(1) : norm;
      let inserted = 0;
      for (const ch of body) {
        const ok = ch === '.' ? inputDot() : inputDigit(ch);
        if (ok) inserted++;
      }
      if (inserted) {
        Sound.pop();
        render();
        mascotSay('はりつけたよ！', 'happy', 1600);
      }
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
     履歴（旧バージョンの数値データとも互換）
     ========================================================= */
  function addHistory(exprText, r) {
    state.history.unshift({ e: exprText, r: Calc.serialize(r), t: F(r) });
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
      .map((h, i) => {
        const longCls = String(h.t).length > 18 ? ' long' : '';
        return `<button class="hist-item" data-i="${i}"><span class="he">${esc(h.e)} =</span><span class="hr${longCls}">${formatHtml(String(h.t))}</span></button>`;
      })
      .join('');
  }

  function bindHistory() {
    els.histList.addEventListener('click', (e) => {
      const b = e.target.closest('.hist-item');
      if (!b || state.busy) return;
      const h = state.history[Number(b.dataset.i)];
      if (!h) return;
      try {
        const val = Calc.parse(h.r);
        showResult(val, h.e + ' =');
        Sound.pop();
        mascotSay('りれきから よびだしたよ！', 'happy', 1800);
      } catch (err) {
        showError('りれきを よみこめなかったよ');
      }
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
    state.cardOpen = true;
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
    if (!state.cardOpen) return;
    state.cardOpen = false;
    els.card.classList.remove('show');
    Sound.back();
    closeTimer = setTimeout(() => { els.card.hidden = true; }, 230);
  }

  /* =========================================================
     ふしぎ（数あそび）
     ========================================================= */
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const chip = (text, i) => `<span class="chip" style="--cc:${DIGIT_COLORS[i % 10]};--d:${Math.min(i, 40) * 0.03}s">${text}</span>`;

  /** いまの数（Calc の分数オブジェクト） */
  function currentValue() {
    if (state.justEvaluated) return state.lastResult;
    if (state.tokens.length) {
      try {
        return Calc.evaluate(internal(), { deg: state.deg });
      } catch (e) {
        return null;
      }
    }
    return state.lastResult != null ? state.lastResult : Calc.ZERO;
  }

  /** 整数かチェックして BigInt を返す（ダメなら null） */
  function needInt(r, minBig, maxBig, what) {
    if (!Calc.isInt(r) || r.n < minBig) {
      mascotSay(`${what || (minBig >= 1n ? '1いじょうの せいすう' : '0いじょうの せいすう')}で ためしてね`, 'sad');
      Sound.nope();
      return null;
    }
    if (r.n > maxBig) {
      const limDigits = maxBig.toString().length;
      const msg = limDigits > 12 ? `${limDigits - 1}けた までの 数で ためしてね` : `${FB(maxBig)} までの 数で ためしてね`;
      mascotSay(msg, 'sad');
      Sound.nope();
      return null;
    }
    return r.n;
  }

  const FUN = {
    inspect(r) {
      const p = NumFun.properties(r);
      const yes = p.items.filter((x) => x.yes).length;
      const s = F(r);
      const html =
        `<div class="big-answer ${answerSizeClass(s)}">${formatHtml(s)}</div>` +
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

    prime(r) {
      const v = needInt(r, 0n, NumFun.PRIME_LIMIT);
      if (v === null) return;
      const s = FB(v);
      const next = NumFun.nextPrime(v);
      const prev = NumFun.prevPrime(v);
      const around = `<div class="kv"><span class="k">まえの そすう</span><span class="v">${prev !== null ? FB(prev) : 'なし'}</span><span class="k">つぎの そすう</span><span class="v">${FB(next)}</span></div>`;
      if (NumFun.isPrime(v)) {
        openCard('💎 そすう チェック',
          `<div class="big-answer ${answerSizeClass(s)}">${formatHtml(s)}</div><div class="verdict yes">⭕ そすう！</div>` +
          `<p>1 と ${s} でしか わりきれない <b>とくべつな数</b> だよ</p>${around}`);
        setTimeout(() => { Sound.fanfare(); FX.confetti(1); }, 150);
        mascotSay('そすう はっけん！ やったね！', 'wow');
      } else if (v < 2n) {
        openCard('💎 そすう チェック',
          `<div class="big-answer">${s}</div><div class="verdict no">❌ そすうじゃない</div>` +
          `<p>そすうは <b>2いじょう</b> の数で きまるんだ</p>${around}`);
        mascotSay('0 と 1 は そすうじゃ ないんだ', 'happy');
      } else {
        const res = NumFun.factorize(v, 500);
        const firstP = res.factors.length ? res.factors[0][0] : null;
        const desc = firstP
          ? `<p>${s} = <b>${FB(firstP)}</b> × <b>${FB(v / firstP)}</b> で わりきれるよ</p>`
          : `<p>1 と じぶん いがいにも わりきれる数が あるよ（大きすぎて さがし中！）</p>`;
        openCard('💎 そすう チェック',
          `<div class="big-answer ${answerSizeClass(s)}">${formatHtml(s)}</div><div class="verdict no">❌ そすうじゃない</div>${desc}${around}`);
        mascotSay('おしい！ でも つぎの そすうは ちかいよ', 'happy');
      }
    },

    factor(r) {
      const v = needInt(r, 2n, NumFun.FACTOR_LIMIT, '2いじょうの せいすう');
      if (v === null) return;
      const s = FB(v);
      const res = NumFun.factorize(v, 1000);
      const exprParts = res.factors.map(([p, e]) => FB(p) + (e > 1 ? Calc.toSuperscript(e) : ''));
      res.unknown.forEach((u) => exprParts.push(`(${FB(u)}?)`));
      const list = [];
      res.factors.forEach(([p, e]) => { for (let i = 0; i < e && list.length < 60; i++) list.push(FB(p)); });
      const chips = list.map((t, i) => chip(t, i)).join(' ');
      const isP = res.complete && res.factors.length === 1 && res.factors[0][1] === 1;
      const note = !res.complete
        ? 'すごく 大きい数だから、わかった ところまで わけたよ！'
        : isP
          ? 'そすう だから これいじょう わけられない！'
          : 'そすう（これいじょう わけられない数）の かけざんに したよ';
      openCard('🧩 そいんすう ぶんかい',
        `<div class="big-answer ${answerSizeClass(s) || 'sm'}">${formatHtml(s)}</div>` +
        `<div class="eq">= ${exprParts.join(' × ')}</div>` +
        (chips ? `<div class="chips">${chips}${res.unknown.length ? ' …' : ''}</div>` : '') +
        `<p class="note">${note}</p>`);
      mascotSay(!res.complete ? 'むずかしい数だね！' : isP ? 'これは そすう だね！' : `${list.length}この そすうで できてるよ！`, isP ? 'wow' : 'happy');
    },

    divisors(r) {
      const v = needInt(r, 1n, NumFun.FACTOR_LIMIT);
      if (v === null) return;
      const s = FB(v);
      const res = v === 1n ? { factors: [], complete: true, unknown: [] } : NumFun.factorize(v, 1000);
      if (!res.complete) {
        openCard('🍰 やくすう',
          `<div class="big-answer ${answerSizeClass(s) || 'sm'}">${formatHtml(s)}</div>` +
          `<p>この数は 大きくて むずかしすぎて、やくすうを ぜんぶ さがせなかったよ</p>`);
        mascotSay('ちょう むずかしい 数だね！', 'wow');
        return;
      }
      const total = NumFun.divisorCount(res.factors);
      let body = `<div class="big-answer ${answerSizeClass(s) || 'sm'}">${formatHtml(s)}</div><p>わりきれる数（やくすう）は <b>${FB(total)}こ</b></p>`;
      if (total <= 5000n) {
        const ds = NumFun.divisorsFrom(res.factors);
        const shown = ds.slice(0, 300);
        body += `<div class="chips">${shown.map((d, i) => chip(FB(d), i)).join('')}${ds.length > 300 ? ' …' : ''}</div>`;
        if (ds.length <= 40) {
          const half = Math.ceil(ds.length / 2);
          body += '<p class="note">かけざんの ペア</p><div class="chips">' +
            ds.slice(0, half).map((d, i) => chip(`${FB(d)} × ${FB(v / d)}`, i + 3)).join('') + '</div>';
        }
      } else {
        body += `<p class="note">やくすうが 多すぎて ぜんぶは ならべられないよ！ すごい！</p>`;
      }
      openCard('🍰 やくすう', body);
      mascotSay(`やくすうは ${FB(total)}こ あったよ！`, 'happy');
    },

    bin(r) {
      const v = needInt(r, 0n, BIN_HEX_LIMIT);
      if (v === null) return;
      const s = FB(v);
      const raw = v.toString(2);
      const padded = raw.padStart(Math.ceil(raw.length / 4) * 4, '0');
      const groups = padded.match(/.{4}/g);
      let bitsHtml = '';
      if (raw.length <= 128) {
        let idx = 0;
        bitsHtml = `<div class="bits">${groups.map((g) => `<div class="bit-group">${g.split('').map((ch) => `<span class="bit ${ch === '1' ? 'on' : ''}" style="--d:${Math.min(idx++, 60) * 0.015}s"></span>`).join('')}</div>`).join('')}</div>`;
      }
      const note = raw.length <= 128
        ? '2しんすうは 0 と 1 だけで あらわす数。コンピューターの ことば だよ！<br>ひかっている ライトが「1」だよ'
        : `${raw.length}けたの ながーい 2しんすう！ コンピューターの ことば だよ`;
      openCard('💡 2しんすう',
        `<div class="big-answer ${answerSizeClass(s) || 'sm'}">${formatHtml(s)}</div><div class="eq" style="${groups.length > 8 ? 'font-size:clamp(14px,2.5vmin,22px)' : ''}">= ${groups.join(' ')}</div>${bitsHtml}<p class="note">${note}</p>`);
      mascotSay(`${raw.length}けたの 2しんすう に なったよ`, 'happy');
    },

    hex(r) {
      const v = needInt(r, 0n, BIN_HEX_LIMIT);
      if (v === null) return;
      const hex = v.toString(16).toUpperCase();
      openCard('🤖 16しんすう',
        `<div class="big-answer mono ${answerSizeClass(hex)}">${hex}</div>` +
        `<div class="kv"><span class="k">10しんすう</span><span class="v">${FB(v)}</span><span class="k">16しんすう</span><span class="v">${hex}</span><span class="k">8しんすう</span><span class="v">${v.toString(8)}</span><span class="k">2しんすう</span><span class="v">${v.toString(2)}</span></div>` +
        `<p class="note">16しんすうは 0〜9 と A〜F の 16この もじで あらわすよ<br>A=10, B=11, C=12, D=13, E=14, F=15</p>`);
      mascotSay('ロボットの ことばみたい！', 'happy');
    },

    roman(r) {
      const v = needInt(r, 1n, 3999n);
      if (v === null) return;
      const ro = NumFun.toRoman(v);
      const chips = ro.parts.map(([n, s], i) => chip(`${s} = ${n}`, i)).join('');
      openCard('🏛️ ローマ数字',
        `<div class="big-answer">${ro.text}</div><div class="chips">${chips}</div>` +
        `<p class="note">I=1, V=5, X=10, L=50, C=100, D=500, M=1000<br>ローマ数字には 0 が ないんだよ</p>`);
      mascotSay('むかしの ローマの 数字だよ！', 'happy');
    },

    kanji(r) {
      const v = needInt(r, 0n, NumFun.KANJI_LIMIT - 1n);
      if (v === null) return;
      const kan = NumFun.toKanji(v);
      const yomi = NumFun.toYomi(v);
      const ms = NumFun.toManShin(v);
      openCard('✍️ かんすうじ',
        `<div class="big-answer ${answerSizeClass(kan)}">${kan}</div><div class="yomi">${yomi}</div>` +
        `<div class="kv"><span class="k">すうじ</span><span class="v">${FB(v)}</span>${ms ? `<span class="k">まぜがき</span><span class="v">${ms}</span>` : ''}</div>`,
        [{ label: '🗣️ よみあげる', fn: () => speak(r) }]);
      mascotSay('かんじで かくと こうなるよ', 'happy');
    },

    table(r) {
      const base = F(r);
      const longCls = base.length > 14 ? ' long' : '';
      const rows = [];
      for (let i = 1; i <= 9; i++) {
        const ans = F(Calc.mul(r, Calc.fromInt(i)));
        const rowCls = ans.length > 16 ? ' long' : longCls;
        rows.push(`<div class="kuku-row${rowCls}" style="--d:${i * 0.07}s"><span class="a">${esc(base)}</span>×<span class="b">${i}</span>=<span class="c">${esc(ans)}</span></div>`);
        Sound.note(i - 1, 0.1 + i * 0.07);
      }
      openCard(`📋 ${base.length > 16 ? base.slice(0, 14) + '…' : base} の だん`, `<div class="kuku">${rows.join('')}</div>`);
      mascotSay('かけざんの ひょうが できたよ！', 'happy');
    },

    speak(r) {
      if (!speak(r)) mascotSay('この きかいでは よみあげ できないみたい', 'sad');
      else mascotSay('よみあげるよ！ 🗣️', 'happy', 1800);
    },
  };

  function funAction(f) {
    if (state.busy) return;
    if (f === 'roulette') return roulette();
    if (f === 'trivia') return showTrivia();
    const v = currentValue();
    if (v == null) {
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
    setSub('', null);
    els.digitBadge.hidden = true;
    els.btnCopy.hidden = true;
    els.main.classList.remove('result', 'rainbow', 'pop');
    const target = 1 + Math.floor(Math.random() * 100);
    const targetR = Calc.fromInt(target);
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
        showResult(targetR, '🎰 ルーレット');
        addHistory('🎰 ルーレット', targetR);
        celebrate(targetR);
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
     コピー・サブラインタップ
     ========================================================= */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => copyFallback(text));
    }
    copyFallback(text);
    return Promise.resolve();
  }

  function copyFallback(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* 何もしない */ }
    ta.remove();
  }

  function bindDisplayActions() {
    els.btnCopy.addEventListener('click', () => {
      Sound.unlock();
      const raw = (els.main.textContent || '').replace(/,/g, '').replace(/−/g, '-');
      if (!raw) return;
      copyText(raw).then(() => {
        Sound.copy();
        const r = els.btnCopy.getBoundingClientRect();
        FX.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 10, speed: [2, 6], size: [6, 12], life: [25, 40] });
        mascotSay('コピー したよ！ 📋', 'happy', 1800);
      });
    });

    els.sub.addEventListener('click', () => {
      if (state.subAction && !state.busy) {
        Sound.unlock();
        state.subAction();
      }
    });
  }

  /* =========================================================
     よみあげ（音声合成）
     ========================================================= */
  const DIGIT_YOMI = ['ぜろ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
  const SUP_REV = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };

  function toSpeechText(r) {
    if (Calc.isInt(r)) {
      const a = r.n < 0n ? -r.n : r.n;
      const yomi = NumFun.toYomi(a);
      if (yomi) return (r.n < 0n ? 'マイナス、' : '') + yomi;
    }
    const s = F(r);
    const neg = s.startsWith('−');
    const body = neg ? s.slice(1) : s;
    const [mant, expSup] = body.split('×10');
    const [ipStr, fpStr] = mant.replace(/,/g, '').split('.');
    let out = (neg ? 'マイナス、' : '') + (NumFun.toYomi(BigInt(ipStr)) || ipStr);
    if (fpStr) {
      const head = fpStr.slice(0, 20).split('').map((d) => DIGIT_YOMI[Number(d)]).join(' ');
      out += ' てん ' + head + (fpStr.length > 20 ? '、てんてんてん' : '');
    }
    if (expSup) {
      const expStr = expSup.split('').map((c) => SUP_REV[c] || c).join('');
      const expNeg = expStr.startsWith('-');
      const expAbs = BigInt(expNeg ? expStr.slice(1) : expStr);
      out += ' かける じゅうの ' + (expNeg ? 'マイナス ' : '') + (NumFun.toYomi(expAbs) || expStr) + ' じょう';
    }
    return out;
  }

  function speak(r, isAnswer) {
    if (!('speechSynthesis' in window)) return false;
    let text = toSpeechText(r);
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

  /* ---------- 小物 ---------- */
  function vibrate(p) {
    if (navigator.vibrate) {
      try { navigator.vibrate(p); } catch (e) { /* 何もしない */ }
    }
  }

  function greet() {
    const h = new Date().getHours();
    const g = h >= 4 && h < 10 ? 'おはよう' : h < 17 ? 'こんにちは' : 'こんばんは';
    mascotSay(`けんちゃん、${g}！ 45けた まで けいさん できるよ！`, 'happy', 3500);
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
    bindDisplayActions();
    bindHeader();
    renderHistory();
    updateHeaderButtons();
    setTab(wideMQ.matches ? 'func' : 'basic', true);
    render();

    // オフラインでも動かせるように Service Worker を登録
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
    }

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
