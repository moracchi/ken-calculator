/**
 * 数式エンジン（45桁対応版）
 *
 * - eval を使わない、安全な再帰下降パーサーです。
 * - 数は BigInt の「分数（有理数）」で正確に計算します。
 *   0.1 + 0.2 = 0.3、1 ÷ 3 × 3 = 1 のように誤差が出ません。
 * - sin・log・√ などは 90桁の精度で計算してから丸めます。
 * - 表示は有効数字 45桁まで。
 *
 * 内部表記:
 *   数字 / . / + - * / ^ ( ) ! %
 *   sin cos tan log ln sqrt  … 関数（直後に "(" が続く）
 *   pi e                     … 定数
 *   {分子/分母}              … そのままの数値（前の答えなど）
 */
(function (global) {
  'use strict';

  class CalcError extends Error {}

  /* ---------- 設定 ---------- */
  const SIG = 45;            // 表示する有効数字の桁数
  const WP = 90;             // 関数計算の内部精度（桁）
  const HP = 150;            // 角度を小さくするときの高精度（桁）
  const SNAP_DEC = 60;       // sin・log などの結果を丸める小数点以下の桁数
  const SNAP_SIG = 60;       // べき乗・√ の結果を丸める有効桁数
  const MAX_BITS = 60000;    // あつかえる大きさの上限（約1万8千桁）
  const COMPRESS_BITS = 1200; // 分母がこれより大きくなったら丸める
  const KEEP_SIG = 100;      // 丸めるときに残す有効桁数
  const MAX_FACT = 3000n;    // 階乗の上限

  /* ---------- BigInt の小道具 ---------- */
  const P10 = [];
  function pow10(k) {
    if (k < 0) throw new Error('pow10');
    if (k < 512) return P10[k] || (P10[k] = 10n ** BigInt(k));
    return 10n ** BigInt(k);
  }
  const S = pow10(WP);
  const abs = (x) => (x < 0n ? -x : x);
  function gcd(a, b) {
    a = abs(a);
    b = abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  }
  const bitlen = (x) => (x === 0n ? 0 : abs(x).toString(2).length);
  const roughBits = (x) => abs(x).toString(16).length * 4;
  const digitsLen = (x) => abs(x).toString().length;

  /** 四捨五入つきの割り算（b > 0） */
  function roundDiv(a, b) {
    if (a >= 0n) return (2n * a + b) / (2n * b);
    return -((2n * -a + b) / (2n * b));
  }

  /** 10^E <= n/d < 10^(E+1) となる E をもとめる（n > 0） */
  function exponent10(n, d) {
    const E = digitsLen(n) - digitsLen(d);
    const ge = E >= 0 ? n >= d * pow10(E) : n * pow10(-E) >= d;
    return ge ? E : E - 1;
  }

  /** 有効数字 keep 桁に丸める */
  function roundSig(n, d, keep) {
    if (n === 0n) return { n: 0n, d: 1n };
    const neg = n < 0n;
    const an = abs(n);
    const E = exponent10(an, d);
    if (E < -5000) throw new CalcError('小さすぎて けいさん できないよ');
    const k = keep - 1 - E;
    let m = k >= 0 ? roundDiv(an * pow10(k), d) : roundDiv(an, d * pow10(-k));
    if (neg) m = -m;
    if (k >= 0) {
      const dd = pow10(k);
      const g = gcd(m, dd);
      return { n: m / g, d: dd / g };
    }
    return { n: m * pow10(-k), d: 1n };
  }

  /* ---------- 有理数（分数） ---------- */
  /** 分数を作る（約分・大きさチェックつき） */
  function make(n, d = 1n) {
    if (d === 0n) throw new CalcError('0 では われないよ');
    if (d < 0n) { n = -n; d = -d; }
    if (n === 0n) return { n: 0n, d: 1n };
    if (d !== 1n) {
      const g = gcd(n, d);
      if (g !== 1n) { n /= g; d /= g; }
    }
    if (roughBits(n) > MAX_BITS) throw new CalcError('大きすぎて けいさん できないよ！');
    if (roughBits(d) > COMPRESS_BITS) return roundSig(n, d, KEEP_SIG);
    return { n, d };
  }

  const ZERO = { n: 0n, d: 1n };
  const ONE = { n: 1n, d: 1n };
  const HUNDRED = { n: 100n, d: 1n };
  const add = (a, b) => (a.d === b.d ? make(a.n + b.n, a.d) : make(a.n * b.d + b.n * a.d, a.d * b.d));
  const sub = (a, b) => (a.d === b.d ? make(a.n - b.n, a.d) : make(a.n * b.d - b.n * a.d, a.d * b.d));
  const mul = (a, b) => make(a.n * b.n, a.d * b.d);
  function div(a, b) {
    if (b.n === 0n) throw new CalcError('0 では われないよ');
    return make(a.n * b.d, a.d * b.n);
  }
  const neg = (a) => ({ n: -a.n, d: a.d });
  const absR = (a) => ({ n: abs(a.n), d: a.d });
  const isInt = (a) => a.d === 1n;
  function cmp(a, b) {
    const x = a.n * b.d - b.n * a.d;
    return x < 0n ? -1 : x > 0n ? 1 : 0;
  }
  const fromInt = (k) => make(BigInt(k));
  const floorBig = (a) => (a.n >= 0n ? a.n / a.d : -((-a.n + a.d - 1n) / a.d));
  const truncBig = (a) => a.n / a.d;
  const roundBig = (a) => roundDiv(a.n, a.d);

  /** x を m でわった あまり（0 〜 m未満） */
  function modR(x, m) {
    const M = make(BigInt(m));
    return sub(x, mul(M, make(floorBig(div(x, M)))));
  }

  /** "123.45" や "1.5e-7" を正確な分数にする */
  function parseDecimal(str) {
    const m = String(str).trim().match(/^([+-])?(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
    if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) throw new CalcError('すうじの かたちが へんだよ');
    const ip = m[2] || '0';
    const fp = m[3] || '';
    let n = BigInt(ip + fp);
    let d = pow10(fp.length);
    const ex = m[4] ? Number(m[4]) : 0;
    if (Math.abs(ex) > 5000) throw new CalcError('すうじが 大きすぎるよ');
    if (ex > 0) n *= pow10(ex);
    if (ex < 0) d *= pow10(-ex);
    if (m[1] === '-') n = -n;
    return make(n, d);
  }

  /** 保存用の文字列 ⇔ 分数 */
  const serialize = (a) => (a.d === 1n ? a.n.toString() : `${a.n}/${a.d}`);
  function parse(s) {
    if (typeof s === 'number') return fromNumber(s);
    const str = String(s);
    if (/^-?\d+(\/\d+)?$/.test(str)) {
      const [a, b] = str.split('/');
      return make(BigInt(a), b ? BigInt(b) : 1n);
    }
    return parseDecimal(str);
  }
  function fromNumber(x) {
    if (!Number.isFinite(x)) throw new CalcError('数じゃないよ');
    return parseDecimal(String(x));
  }

  /** ふつうの数（Number）にする（だいたいの値） */
  function toNumber(a) {
    if (a.n === 0n) return 0;
    if (roughBits(a.n) < 1000 && roughBits(a.d) < 1000) return Number(a.n) / Number(a.d);
    const an = abs(a.n);
    const E = exponent10(an, a.d);
    const k = 16 - E;
    const m = k >= 0 ? roundDiv(an * pow10(k), a.d) : roundDiv(an, a.d * pow10(-k));
    return parseFloat(`${a.n < 0n ? '-' : ''}${m}e${-k}`);
  }

  /* ---------- 固定小数点の関数たち（S = 10^90 倍した整数で計算） ---------- */

  /** atanh(z)（|z| が小さいとき） */
  function atanhF(z) {
    const z2 = (z * z) / S;
    let term = z;
    let sum = z;
    for (let k = 3n; ; k += 2n) {
      term = (term * z2) / S;
      if (term === 0n) break;
      sum += term / k;
    }
    return sum;
  }

  let C = null;
  /** 定数（π・e・ln2・ln10）をはじめて使うときに計算する */
  function consts() {
    if (C) return C;
    const SH = pow10(HP);
    const atanInv = (x) => {
      let term = SH / x;
      let sum = term;
      let k = 1n;
      let sign = -1n;
      const x2 = x * x;
      for (;;) {
        term /= x2;
        if (term === 0n) break;
        k += 2n;
        sum += sign * (term / k);
        sign = -sign;
      }
      return sum;
    };
    // マチンの公式: π = 16 atan(1/5) − 4 atan(1/239)
    const PI_HP = 16n * atanInv(5n) - 4n * atanInv(239n);
    const PI = roundDiv(PI_HP, pow10(HP - WP));
    let e = S;
    let term = S;
    for (let k = 1n; term > 0n; k++) {
      term /= k;
      e += term;
    }
    C = { PI_HP, PI, E: e, LN2: 2n * atanhF(S / 3n) };
    C.LN10 = lnIntF(10n);
    C.PI_R = make(PI, S);
    C.E_R = make(e, S);
    return C;
  }

  /** ln(m)（m は 1 以上の整数）を固定小数点で */
  function lnIntF(m) {
    if (m === 1n) return 0n;
    const b = bitlen(m) - 1; // m = 2^b × f（1 ≤ f < 2）
    const f = (m * S) >> BigInt(b);
    const z = ((f - S) * S) / (f + S);
    return 2n * atanhF(z) + BigInt(b) * consts().LN2;
  }

  /** ln(a)（a は正の分数）を固定小数点で */
  const lnF = (a) => lnIntF(a.n) - lnIntF(a.d);

  /** exp(y)（y は固定小数点）を分数で返す */
  function expR(y) {
    const { LN2 } = consts();
    if (y > 23000n * S) throw new CalcError('大きすぎて けいさん できないよ！');
    if (y < -23000n * S) throw new CalcError('小さすぎて けいさん できないよ');
    const k = roundDiv(y, LN2);
    const r = y - k * LN2;
    let sum = S;
    let term = S;
    for (let i = 1n; i < 1000n; i++) {
      term = (term * r) / S / i;
      if (term === 0n) break;
      sum += term;
    }
    return k >= 0n ? make(sum * (1n << k), S) : make(sum, S * (1n << -k));
  }

  /** 角度を −π〜π のラジアン（固定小数点）にする */
  function angleF(x, deg) {
    const { PI, PI_HP } = consts();
    if (deg) {
      const a = modR(x, 360); // 0〜360度
      let r = roundDiv(a.n * PI, a.d * 180n);
      if (r > PI) r -= 2n * PI;
      return r;
    }
    const X = roundDiv(x.n * pow10(HP), x.d);
    const k = roundDiv(X, 2n * PI_HP);
    return roundDiv(X - k * 2n * PI_HP, pow10(HP - WP));
  }

  function sinF(x) {
    const x2 = (x * x) / S;
    let term = x;
    let sum = x;
    for (let i = 1n; ; i++) {
      term = (-term * x2) / S / ((2n * i) * (2n * i + 1n));
      if (term === 0n) break;
      sum += term;
    }
    return sum;
  }

  function cosF(x) {
    const x2 = (x * x) / S;
    let term = S;
    let sum = S;
    for (let i = 1n; ; i++) {
      term = (-term * x2) / S / ((2n * i - 1n) * (2n * i));
      if (term === 0n) break;
      sum += term;
    }
    return sum;
  }

  /** 固定小数点の結果を 小数点以下60桁で丸めて分数にする（sin30° = 0.5 ちょうど になる） */
  const snapDec = (x) => make(roundDiv(x, pow10(WP - SNAP_DEC)), pow10(SNAP_DEC));
  const snapSig = (a) => { const r = roundSig(a.n, a.d, SNAP_SIG); return make(r.n, r.d); };

  /** 整数の k 乗根（切り捨て） */
  function iroot(n, k) {
    if (n < 2n) return n;
    const K = BigInt(k);
    let x = 1n << BigInt(Math.ceil(bitlen(n) / k) + 1);
    for (;;) {
      const y = ((K - 1n) * x + n / x ** (K - 1n)) / K;
      if (y >= x) break;
      x = y;
    }
    while (x ** K > n) x--;
    while ((x + 1n) ** K <= n) x++;
    return x;
  }

  function sqrtR(a) {
    if (a.n < 0n) throw new CalcError('マイナスの √ は できないよ');
    if (a.n === 0n) return ZERO;
    const p = a.n * a.d;
    const r = iroot(p, 2);
    if (r * r === p) return make(r, a.d); // ぴったり
    return snapSig(make(iroot(p * S * S, 2), a.d * S));
  }

  /** 整数乗 */
  function powInt(a, e) {
    if (e === 0n) return ONE;
    if (a.n === 0n) {
      if (e < 0n) throw new CalcError('0 では われないよ');
      return ZERO;
    }
    if (a.d === 1n && abs(a.n) === 1n) return make(a.n < 0n && (e & 1n) ? -1n : 1n);
    const ae = abs(e);
    const bits = Math.max(bitlen(a.n), bitlen(a.d));
    if (ae > 1000000n || bits * Number(ae) > MAX_BITS) throw new CalcError('大きすぎて けいさん できないよ！');
    const n = a.n ** ae;
    const d = a.d ** ae;
    return e < 0n ? make(d, n) : make(n, d);
  }

  /** べき乗 a^b */
  function power(a, b) {
    if (isInt(b)) return powInt(a, b.n);
    if (a.n < 0n) throw new CalcError('マイナスの数の 小数じょうは できないよ');
    if (a.n === 0n) {
      if (b.n < 0n) throw new CalcError('0 では われないよ');
      return ZERO;
    }
    // ぴったりの べき乗根なら正確に（例: 16^0.5 = 4、8^(1÷3) = 2）
    if (b.d <= 64n) {
      const q = Number(b.d);
      const rn = iroot(a.n, q);
      const rd = iroot(a.d, q);
      if (rn ** b.d === a.n && rd ** b.d === a.d) return powInt(make(rn, rd), b.n);
    }
    const y = (lnF(a) * b.n) / b.d;
    return snapSig(expR(y));
  }

  function factorial(a) {
    if (!isInt(a) || a.n < 0n) throw new CalcError('「!」は 0いじょうの せいすう だけだよ');
    if (a.n > MAX_FACT) throw new CalcError(`「!」は ${MAX_FACT} まで だよ`);
    let r = 1n;
    for (let i = 2n; i <= a.n; i++) r *= i;
    return make(r);
  }

  /** 関数を適用する */
  function applyFunc(name, x, deg) {
    switch (name) {
      case 'sin': return snapDec(sinF(angleF(x, deg)));
      case 'cos': return snapDec(cosF(angleF(x, deg)));
      case 'tan': {
        if (deg && cmp(modR(x, 180), make(90n)) === 0) throw new CalcError('tan の こたえが むげん大に なっちゃう');
        const a = angleF(x, deg);
        const c = cosF(a);
        if (c === 0n) throw new CalcError('tan の こたえが むげん大に なっちゃう');
        return snapDec((sinF(a) * S) / c);
      }
      case 'sqrt': return sqrtR(x);
      case 'log':
        if (x.n <= 0n) throw new CalcError('log は プラスの数 だけだよ');
        return snapDec((lnF(x) * S) / consts().LN10);
      case 'ln':
        if (x.n <= 0n) throw new CalcError('ln は プラスの数 だけだよ');
        return snapDec(lnF(x));
      default:
        throw new CalcError('しらない かんすう だよ');
    }
  }

  /* ---------- 字句解析 ---------- */
  const FUNCS = ['sqrt', 'sin', 'cos', 'tan', 'log', 'ln'];

  function lex(src) {
    const out = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === ' ') { i++; continue; }

      if (c === '{') {
        const j = src.indexOf('}', i);
        if (j < 0) throw new CalcError('しきが へんだよ');
        out.push({ type: 'num', value: parse(src.slice(i + 1, j)) });
        i = j + 1;
        continue;
      }

      if (/[0-9.]/.test(c)) {
        let j = i;
        while (j < src.length && /[0-9.]/.test(src[j])) j++;
        const s = src.slice(i, j);
        if (s === '.' || s.split('.').length > 2) throw new CalcError('すうじの かたちが へんだよ');
        out.push({ type: 'num', value: parseDecimal(s) });
        i = j;
        continue;
      }

      if ('+-*/^()!%'.includes(c)) {
        out.push({ type: 'op', value: c });
        i++;
        continue;
      }

      const fn = FUNCS.find((f) => src.startsWith(f, i));
      if (fn) {
        out.push({ type: 'func', value: fn });
        i += fn.length;
        continue;
      }
      if (src.startsWith('pi', i)) {
        out.push({ type: 'const', value: consts().PI_R });
        i += 2;
        continue;
      }
      if (c === 'e') {
        out.push({ type: 'const', value: consts().E_R });
        i++;
        continue;
      }
      throw new CalcError('しらない きごうが あるよ');
    }
    return out;
  }

  /**
   * 式を計算する
   * @param {string} src 内部表記の式
   * @param {{deg?: boolean}} opts
   * @returns {{n: bigint, d: bigint}} 分数
   */
  function evaluate(src, opts = {}) {
    const deg = opts.deg !== false;
    const t = lex(src);
    if (!t.length) throw new CalcError('しきが からっぽだよ');

    // カッコを自動で閉じる
    let depth = 0;
    for (const k of t) {
      if (k.type === 'op' && k.value === '(') depth++;
      if (k.type === 'op' && k.value === ')') depth--;
      if (depth < 0) throw new CalcError('カッコの かずが へんだよ');
    }
    while (depth-- > 0) t.push({ type: 'op', value: ')' });

    let p = 0;
    const peek = () => t[p];
    const isOp = (v) => p < t.length && t[p].type === 'op' && t[p].value === v;
    const expect = (v) => {
      if (!isOp(v)) throw new CalcError('しきが とちゅうだよ');
      p++;
    };
    const startsFactor = () => {
      const k = peek();
      if (!k) return false;
      return k.type === 'num' || k.type === 'const' || k.type === 'func' || (k.type === 'op' && k.value === '(');
    };

    function parseExpr() {
      let v = parseTerm();
      while (isOp('+') || isOp('-')) {
        const o = t[p++].value;
        const r = parseTerm();
        v = o === '+' ? add(v, r) : sub(v, r);
      }
      return v;
    }

    function parseTerm() {
      let v = parseUnary();
      for (;;) {
        if (isOp('*') || isOp('/')) {
          const o = t[p++].value;
          const r = parseUnary();
          v = o === '/' ? div(v, r) : mul(v, r);
        } else if (startsFactor()) {
          // 2π や 3(4+5) のような省略されたかけ算
          v = mul(v, parseUnary());
        } else {
          break;
        }
      }
      return v;
    }

    function parseUnary() {
      if (isOp('-')) { p++; return neg(parseUnary()); }
      if (isOp('+')) { p++; return parseUnary(); }
      return parsePower();
    }

    function parsePower() {
      const base = parsePostfix();
      if (isOp('^')) {
        p++;
        return power(base, parseUnary());
      }
      return base;
    }

    function parsePostfix() {
      let v = parsePrimary();
      while (isOp('!') || isOp('%')) {
        const o = t[p++].value;
        v = o === '!' ? factorial(v) : div(v, HUNDRED);
      }
      return v;
    }

    function parsePrimary() {
      const k = peek();
      if (!k) throw new CalcError('しきが とちゅうだよ');
      if (k.type === 'num' || k.type === 'const') {
        p++;
        return k.value;
      }
      if (k.type === 'func') {
        p++;
        expect('(');
        const a = parseExpr();
        expect(')');
        return applyFunc(k.value, a, deg);
      }
      if (k.type === 'op' && k.value === '(') {
        p++;
        const v = parseExpr();
        expect(')');
        return v;
      }
      throw new CalcError('しきが へんだよ');
    }

    const result = parseExpr();
    if (p < t.length) throw new CalcError('しきが へんだよ');
    return result;
  }

  /* ---------- 表示 ---------- */
  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };

  /** 数字を上付き文字にする */
  function toSuperscript(n) {
    return String(n).split('').map((ch) => SUP[ch] || ch).join('');
  }

  /** 3桁ごとにカンマを入れる */
  function commafy(intStr) {
    return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /**
   * 表示用に数を整形する（有効数字 sig 桁）
   * @param {{n: bigint, d: bigint}} a
   * @param {number} [sig]
   */
  function format(a, sig = SIG) {
    if (a.n === 0n) return '0';
    const sign = a.n < 0n ? '−' : '';
    const n = abs(a.n);
    const d = a.d;
    if (d === 1n) {
      const s = n.toString();
      if (s.length <= sig) return sign + commafy(s);
    }
    let E = exponent10(n, d);
    // 1未満の割り切れる小数は、小数点以下 sig 桁までそのまま表示（例: 1÷10^30 → 0.000...001）
    if (E < 0 && E >= -sig) {
      const scaled = n * pow10(sig);
      if (scaled % d === 0n) {
        const q = (scaled / d).toString().padStart(sig, '0').replace(/0+$/, '');
        return sign + '0.' + q;
      }
    }
    const shift = sig - 1 - E;
    let m = shift >= 0 ? roundDiv(n * pow10(shift), d) : roundDiv(n, d * pow10(-shift));
    if (m >= pow10(sig)) {
      E += 1;
      m = roundDiv(m, 10n);
    }
    const digits = m.toString();
    if (E >= sig || E < -15) {
      const frac = digits.slice(1).replace(/0+$/, '');
      return sign + digits[0] + (frac ? '.' + frac : '') + '×10' + toSuperscript(E);
    }
    let ip;
    let fp;
    if (E >= 0) {
      ip = digits.slice(0, E + 1);
      fp = digits.slice(E + 1);
    } else {
      ip = '0';
      fp = '0'.repeat(-E - 1) + digits;
    }
    fp = fp.replace(/0+$/, '');
    return sign + commafy(ip) + (fp ? '.' + fp : '');
  }

  /** 整数部分のけた数（マイナスは無視） */
  const intDigits = (a) => digitsLen(truncBig(a));

  global.Calc = {
    SIG,
    CalcError,
    evaluate,
    format,
    toSuperscript,
    commafy,
    // 分数の計算
    make, add, sub, mul, div, neg, abs: absR, cmp, isInt, fromInt, fromNumber,
    parse, serialize, toNumber, truncBig, roundBig, floorBig, intDigits,
    ZERO, ONE,
    pi: () => consts().PI_R,
    e: () => consts().E_R,
  };
})(window);
