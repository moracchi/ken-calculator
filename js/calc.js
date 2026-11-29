/**
 * 数式エンジン
 * eval を使わない、安全な再帰下降パーサーで計算します。
 *
 * 内部表記:
 *   数字 / . / + - * / ^ ( ) ! %
 *   sin cos tan log ln sqrt  … 関数（直後に "(" が続く）
 *   pi e                     … 定数
 *   {1.23e-7}                … そのままの数値（前の答えなど）
 */
(function (global) {
  'use strict';

  class CalcError extends Error {}

  const FUNCS = ['sqrt', 'sin', 'cos', 'tan', 'log', 'ln'];

  /** 文字列をトークンに分解する */
  function lex(src) {
    const out = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === ' ') { i++; continue; }

      // {数値} リテラル
      if (c === '{') {
        const j = src.indexOf('}', i);
        if (j < 0) throw new CalcError('しきが へんだよ');
        const v = Number(src.slice(i + 1, j));
        if (Number.isNaN(v)) throw new CalcError('しきが へんだよ');
        out.push({ type: 'num', value: v });
        i = j + 1;
        continue;
      }

      // ふつうの数字
      if (/[0-9.]/.test(c)) {
        let j = i;
        while (j < src.length && /[0-9.]/.test(src[j])) j++;
        const s = src.slice(i, j);
        if (s === '.' || s.split('.').length > 2) throw new CalcError('すうじの かたちが へんだよ');
        out.push({ type: 'num', value: parseFloat(s) });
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
        out.push({ type: 'const', value: Math.PI });
        i += 2;
        continue;
      }
      if (c === 'e') {
        out.push({ type: 'const', value: Math.E });
        i++;
        continue;
      }
      throw new CalcError('しらない きごうが あるよ');
    }
    return out;
  }

  /** 12桁で丸める（浮動小数点のゴミを取る） */
  function round12(v) {
    return Number(v.toPrecision(12));
  }

  /** 三角関数の結果をきれいにする */
  function cleanTrig(v) {
    if (Math.abs(v) < 1e-12) return 0;
    return Math.round(v * 1e12) / 1e12;
  }

  /** 階乗 */
  function factorial(n) {
    const r = round12(n);
    if (r < 0 || !Number.isInteger(r)) throw new CalcError('「!」は 0いじょうの せいすう だけだよ');
    if (r > 170) throw new CalcError('大きすぎて けいさん できないよ');
    let out = 1;
    for (let i = 2; i <= r; i++) out *= i;
    return out;
  }

  /** 関数を適用する */
  function applyFunc(name, x, deg) {
    const rad = deg ? (x * Math.PI) / 180 : x;
    switch (name) {
      case 'sin': return cleanTrig(Math.sin(rad));
      case 'cos': return cleanTrig(Math.cos(rad));
      case 'tan': {
        if (deg) {
          const m = ((x % 180) + 180) % 180;
          if (Math.abs(m - 90) < 1e-9) throw new CalcError('tan の こたえが むげん大に なっちゃう');
        }
        return cleanTrig(Math.tan(rad));
      }
      case 'sqrt':
        if (x < 0) throw new CalcError('マイナスの √ は できないよ');
        return Math.sqrt(x);
      case 'log':
        if (x <= 0) throw new CalcError('log は プラスの数 だけだよ');
        return Math.log10(x);
      case 'ln':
        if (x <= 0) throw new CalcError('ln は プラスの数 だけだよ');
        return Math.log(x);
      default:
        throw new CalcError('しらない かんすう だよ');
    }
  }

  /**
   * 式を計算する
   * @param {string} src 内部表記の式
   * @param {{deg?: boolean}} opts
   * @returns {number}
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
        v = o === '+' ? v + r : v - r;
      }
      return v;
    }

    function parseTerm() {
      let v = parseUnary();
      for (;;) {
        if (isOp('*') || isOp('/')) {
          const o = t[p++].value;
          const r = parseUnary();
          if (o === '/') {
            if (r === 0) throw new CalcError('0 では われないよ');
            v /= r;
          } else {
            v *= r;
          }
        } else if (startsFactor()) {
          // 2π や 3(4+5) のような省略されたかけ算
          v *= parseUnary();
        } else {
          break;
        }
      }
      return v;
    }

    function parseUnary() {
      if (isOp('-')) { p++; return -parseUnary(); }
      if (isOp('+')) { p++; return parseUnary(); }
      return parsePower();
    }

    function parsePower() {
      const base = parsePostfix();
      if (isOp('^')) {
        p++;
        const ex = parseUnary();
        return Math.pow(base, ex);
      }
      return base;
    }

    function parsePostfix() {
      let v = parsePrimary();
      while (isOp('!') || isOp('%')) {
        const o = t[p++].value;
        v = o === '!' ? factorial(v) : v / 100;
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
    if (Number.isNaN(result)) throw new CalcError('こたえが 数に ならないよ');
    if (!Number.isFinite(result)) throw new CalcError('大きすぎて けいさん できないよ！');
    return result;
  }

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
   * 表示用に数値を整形する
   * @param {number} n
   * @returns {string}
   */
  function format(n) {
    if (!Number.isFinite(n)) return n > 0 ? '∞' : n < 0 ? '−∞' : '？';
    if (n === 0) return '0';
    const r = round12(n);
    const a = Math.abs(r);
    if (a >= 1e15 || a < 1e-6) {
      const [m, ex] = r.toExponential(9).split('e');
      const mant = m.includes('.') ? m.replace(/0+$/, '').replace(/\.$/, '') : m;
      return mant.replace('-', '−') + '×10' + toSuperscript(Number(ex));
    }
    const s = String(r);
    const neg = s[0] === '-';
    const body = neg ? s.slice(1) : s;
    const [ip, fp] = body.split('.');
    return (neg ? '−' : '') + commafy(ip) + (fp ? '.' + fp : '');
  }

  global.Calc = { evaluate, format, toSuperscript, commafy, CalcError };
})(window);
