/**
 * 数あそび（ふしぎ）機能 ― 大きな数（BigInt）対応版
 * 素数・素因数分解・約数・漢数字・読み方（京〜無量大数）・ローマ数字・数の性質など
 */
(function (global) {
  'use strict';

  const Calc = global.Calc;
  const abs = (x) => (x < 0n ? -x : x);
  const PRIME_LIMIT = 10n ** 100n;   // そすう判定できる上限
  const FACTOR_LIMIT = 10n ** 60n;   // 素因数分解・約数の上限
  const KANJI_LIMIT = 10n ** 72n;    // 無量大数まで
  const MR_SURE = 3317044064679887385961981n; // これ未満ならミラー・ラビン判定は確実

  /* ---------- 小さな素数の表 ---------- */
  const SMALL_PRIMES = (() => {
    const N = 2000;
    const sieve = new Uint8Array(N + 1);
    const out = [];
    for (let i = 2; i <= N; i++) {
      if (sieve[i]) continue;
      out.push(BigInt(i));
      for (let j = i * i; j <= N; j += i) sieve[j] = 1;
    }
    return out;
  })();

  function modpow(b, e, m) {
    let r = 1n;
    b %= m;
    while (e > 0n) {
      if (e & 1n) r = (r * b) % m;
      b = (b * b) % m;
      e >>= 1n;
    }
    return r;
  }

  function gcd(a, b) {
    a = abs(a);
    b = abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  }

  /** 素数かどうか（ミラー・ラビン判定） */
  function isPrime(n) {
    if (n < 2n) return false;
    for (const p of SMALL_PRIMES) {
      if (n === p) return true;
      if (n % p === 0n) return false;
    }
    let d = n - 1n;
    let s = 0;
    while ((d & 1n) === 0n) { d >>= 1n; s++; }
    const bases = SMALL_PRIMES.slice(0, n < MR_SURE ? 13 : 30);
    outer: for (const a of bases) {
      let x = modpow(a, d, n);
      if (x === 1n || x === n - 1n) continue;
      for (let r = 1; r < s; r++) {
        x = (x * x) % n;
        if (x === n - 1n) continue outer;
      }
      return false;
    }
    return true;
  }

  const nextPrime = (n) => {
    let k = n < 2n ? 2n : n + 1n;
    while (!isPrime(k)) k++;
    return k;
  };
  const prevPrime = (n) => {
    let k = n - 1n;
    while (k >= 2n && !isPrime(k)) k--;
    return k >= 2n ? k : null;
  };

  /** ポラード・ロー法（ブレント版）で約数を1つさがす（st.budget 回・st.deadline まで） */
  function rho(n, st) {
    if (n % 2n === 0n) return 2n;
    const alive = () => st.budget > 0 && Date.now() < st.deadline;
    for (let c = 1n; c < 20n && alive(); c++) {
      const f = (v) => (v * v + c) % n;
      let y = 2n;
      let x = 2n;
      let ys = 2n;
      let g = 1n;
      let q = 1n;
      let r = 1;
      while (g === 1n && alive()) {
        x = y;
        for (let i = 0; i < r; i++) y = f(y);
        st.budget -= r;
        let k = 0;
        while (k < r && g === 1n && alive()) {
          ys = y;
          const lim = Math.min(64, r - k);
          for (let i = 0; i < lim; i++) {
            y = f(y);
            q = (q * abs(x - y)) % n;
          }
          g = gcd(q, n);
          k += lim;
          st.budget -= lim;
        }
        r *= 2;
      }
      if (g === n) {
        let guard = 0;
        do {
          ys = f(ys);
          g = gcd(abs(x - ys), n);
        } while (g === 1n && ++guard < 100000);
      }
      if (g !== n && g !== 1n) return g;
    }
    return null;
  }

  /**
   * 素因数分解
   * @param {bigint} n 2以上
   * @param {number} [ms] 探索の上限ミリ秒
   * @returns {{factors: [bigint, number][], complete: boolean, unknown: bigint[]}}
   */
  function factorize(n, ms = 1000) {
    const map = new Map();
    const unknown = [];
    const addF = (p) => map.set(p, (map.get(p) || 0) + 1);
    let m = n;
    for (const p of SMALL_PRIMES) {
      if (p * p > m) break;
      while (m % p === 0n) { addF(p); m /= p; }
    }
    const stack = m > 1n ? [m] : [];
    const st = { budget: 400000, deadline: Date.now() + ms };
    while (stack.length) {
      const x = stack.pop();
      if (x === 1n) continue;
      if (isPrime(x)) { addF(x); continue; }
      const f = rho(x, st);
      if (!f) { unknown.push(x); continue; }
      stack.push(f, x / f);
    }
    const factors = [...map.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    return { factors, complete: unknown.length === 0, unknown };
  }

  /** 約数の個数 */
  const divisorCount = (factors) => factors.reduce((s, [, e]) => s * BigInt(e + 1), 1n);

  /** 約数のリスト（小さい順） */
  function divisorsFrom(factors) {
    let ds = [1n];
    for (const [p, e] of factors) {
      const next = [];
      for (const d of ds) {
        let m = 1n;
        for (let k = 0; k <= e; k++) { next.push(d * m); m *= p; }
      }
      ds = next;
    }
    return ds.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  }

  /** 約数の和（σ） */
  const sigma = (factors) => factors.reduce((s, [p, e]) => s * ((p ** BigInt(e + 1) - 1n) / (p - 1n)), 1n);

  /* ---------- 整数の小道具 ---------- */
  function iroot(n, k) {
    if (n < 2n) return n;
    const K = BigInt(k);
    let x = 1n << BigInt(Math.ceil(n.toString(2).length / k) + 1);
    for (;;) {
      const y = ((K - 1n) * x + n / x ** (K - 1n)) / K;
      if (y >= x) break;
      x = y;
    }
    while (x ** K > n) x--;
    while ((x + 1n) ** K <= n) x++;
    return x;
  }
  const isSquare = (n) => { const q = iroot(n, 2); return q * q === n ? q : 0n; };
  const isCube = (n) => { const q = iroot(n, 3); return q * q * q === n ? q : 0n; };
  const isTriangular = (n) => {
    const s = isSquare(8n * n + 1n);
    return s ? (s - 1n) / 2n : 0n;
  };
  const isFib = (n) => {
    if (n === 0n || n === 1n) return true;
    let a = 1n;
    let b = 2n;
    while (b < n) [a, b] = [b, a + b];
    return b === n;
  };
  const pow2 = (n) => (n > 0n && (n & (n - 1n)) === 0n ? n.toString(2).length - 1 : -1);
  const factorialOf = (n) => {
    let f = 1n;
    let i = 1n;
    while (f < n) { i++; f *= i; }
    return f === n ? Number(i) : 0;
  };
  const isPalindrome = (s) => s.length >= 2 && s === s.split('').reverse().join('');
  const isRepdigit = (s) => s.length >= 2 && /^(\d)\1+$/.test(s);

  /* ---------- 数のよみかた ---------- */
  const UNITS_K = ['', '万', '億', '兆', '京', '垓', '秭', '穣', '溝', '澗', '正', '載', '極', '恒河沙', '阿僧祇', '那由他', '不可思議', '無量大数'];
  const UNITS_Y = ['', 'まん', 'おく', 'ちょう', 'けい', 'がい', 'じょ', 'じょう', 'こう', 'かん', 'せい', 'さい', 'ごく', 'ごうがしゃ', 'あそうぎ', 'なゆた', 'ふかしぎ', 'むりょうたいすう'];

  /** 4けたずつに区切る（下から） */
  function groups4(n) {
    const s = abs(n).toString();
    const out = [];
    for (let i = s.length; i > 0; i -= 4) out.push(Number(s.slice(Math.max(0, i - 4), i)));
    return out;
  }

  /** いちばん上の単位（例: 10^44 → 載） */
  function topUnit(n) {
    const g = groups4(n).length - 1;
    if (g >= UNITS_K.length) return null;
    return { k: UNITS_K[g], y: UNITS_Y[g] };
  }

  /** 漢数字（例: 12345 → 一万二千三百四十五） */
  function toKanji(n) {
    n = abs(n);
    if (n === 0n) return '零';
    if (n >= KANJI_LIMIT) return null;
    const D = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    const SU = ['', '十', '百', '千'];
    let out = '';
    groups4(n).forEach((g, k) => {
      if (!g) return;
      const ds = [Math.floor(g / 1000), Math.floor(g / 100) % 10, Math.floor(g / 10) % 10, g % 10];
      let gs = '';
      ds.forEach((d, i) => {
        const pos = 3 - i;
        if (!d) return;
        gs += (d === 1 && pos > 0 ? '' : D[d]) + SU[pos];
      });
      out = gs + UNITS_K[k] + out;
    });
    return out;
  }

  /** ひらがなの読み方（例: 300 → さんびゃく、1京 → いっけい） */
  function toYomi(n) {
    n = abs(n);
    if (n === 0n) return 'ぜろ';
    if (n >= KANJI_LIMIT) return null;
    const ON = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
    const TE = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
    const HU = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];
    const TH = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん'];
    let out = '';
    groups4(n).forEach((g, k) => {
      if (!g) return;
      const a = Math.floor(g / 1000);
      const b = Math.floor(g / 100) % 10;
      const c = Math.floor(g / 10) % 10;
      const d = g % 10;
      let s = TH[a] + HU[b] + TE[c] + ON[d];
      if (k >= 1 && g === 1000) s = 'いっせん';
      // 「ちょう」「けい」の前は音がかわる（いっちょう・はっちょう・じゅっちょう・ろっけい・ひゃっけい）
      if (k === 3 || k === 4) {
        if (d === 1) s = s.slice(0, -2) + 'いっ';
        else if (d === 8) s = s.slice(0, -2) + 'はっ';
        else if (k === 4 && d === 6) s = s.slice(0, -2) + 'ろっ';
        else if (d === 0 && c > 0) s = s.slice(0, -3) + 'じゅっ';
        else if (k === 4 && d === 0 && c === 0 && b > 0) s = s.slice(0, -1) + 'っ';
      }
      out = s + UNITS_Y[k] + out;
    });
    return out;
  }

  /**
   * 万・億・兆まじりの表記（例: 123456789 → 1億2345万6789）
   * @param {{n: bigint, d: bigint}|bigint} v
   */
  function toManShin(v) {
    let n;
    if (typeof v === 'bigint') n = v;
    else if (v && Calc.isInt(v)) n = v.n;
    else return null;
    const a = abs(n);
    if (a < 10000n || a >= KANJI_LIMIT) return null;
    let out = '';
    groups4(a).forEach((g, k) => {
      if (g) out = g + UNITS_K[k] + out;
    });
    return (n < 0n ? 'マイナス' : '') + out;
  }

  /** ローマ数字（1〜3999） */
  function toRoman(n) {
    const table = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
      [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
    ];
    const parts = [];
    let m = Number(n);
    for (const [v, s] of table) {
      while (m >= v) { parts.push([v, s]); m -= v; }
    }
    return { text: parts.map((p) => p[1]).join(''), parts };
  }

  /* ---------- 数の性質 ---------- */
  /**
   * 数の性質をしらべる
   * @param {{n: bigint, d: bigint}} r
   * @returns {{note: string, items: {k: string, v: string, yes: boolean}[]}}
   */
  function properties(r) {
    const F = Calc.format;
    const items = [];
    let note = '';

    if (!Calc.isInt(r)) {
      const nice = r.d.toString().length <= 6;
      items.push({ k: '分数にすると', v: nice ? `${r.n} / ${r.d}` : 'きれいな分数に ならない！', yes: nice });
      items.push({ k: 'せいすうの ぶぶん', v: F(Calc.make(Calc.truncBig(r))), yes: false });
      const fp = (F(r).split('.')[1] || '').replace(/×.*/, '');
      items.push({ k: '小数点いかの けた', v: `${fp.length} けた${fp.length >= Calc.SIG - 1 ? '（もっと つづく！）' : ''}`, yes: false });
      items.push({ k: 'ししゃごにゅう', v: F(Calc.make(Calc.roundBig(r))), yes: false });
      items.push({ k: 'ぎゃく数（1÷この数）', v: F(Calc.div(Calc.ONE, r)), yes: false });
      items.push({ k: '2ばい', v: F(Calc.mul(r, Calc.fromInt(2))), yes: false });
      if (Calc.cmp(Calc.abs(Calc.sub(r, Calc.pi())), Calc.make(1n, 10n ** 40n)) < 0) items.push({ k: 'とくべつ', v: 'えんしゅうりつ π！', yes: true });
      return { note: '小数だね！', items };
    }

    const a = abs(r.n);
    if (r.n < 0n) note = 'マイナスを とって しらべたよ';
    const s = a.toString();

    items.push({ k: 'けた数', v: `${s.length} けた`, yes: s.length >= 20 });
    items.push({ k: 'ぐうすう？ きすう？', v: a % 2n === 0n ? 'ぐうすう（2でわれる）' : 'きすう（2でわれない）', yes: false });

    if (a > PRIME_LIMIT) {
      items.push({ k: 'そすう？', v: '大きすぎて しらべられない', yes: false });
    } else if (a < 2n) {
      items.push({ k: 'そすう？', v: `${a} は そすうじゃない`, yes: false });
    } else if (isPrime(a)) {
      items.push({ k: 'そすう？', v: a >= MR_SURE ? 'そすう！ 💎（コンピューターの テストで）' : 'そすう！ 💎', yes: true });
    } else {
      items.push({ k: 'そすう？', v: 'ごうせいすう', yes: false });
    }

    if (a >= 1n && a <= FACTOR_LIMIT) {
      const f = a === 1n ? { factors: [], complete: true } : factorize(a, 350);
      if (f.complete) {
        items.push({ k: 'やくすうの数', v: `${divisorCount(f.factors)} こ`, yes: false });
        if (a > 1n && sigma(f.factors) === 2n * a) items.push({ k: 'かんぜん数', v: '約数をたすと じぶんになる！', yes: true });
      } else {
        items.push({ k: 'やくすうの数', v: 'むずかしすぎて わからない', yes: false });
      }
    }

    const sq = isSquare(a);
    items.push({ k: 'へいほう数', v: sq || a === 0n ? `${F(Calc.make(sq))} × ${F(Calc.make(sq))}` : 'ちがう', yes: sq > 1n });
    const cb = isCube(a);
    if (cb > 1n) items.push({ k: 'りっぽう数', v: `${F(Calc.make(cb))} × ${F(Calc.make(cb))} × ${F(Calc.make(cb))}`, yes: true });
    const tri = isTriangular(a);
    if (tri > 1n) items.push({ k: 'さんかく数', v: `1〜${F(Calc.make(tri))} をたした数`, yes: true });
    if (a > 1n && isFib(a)) items.push({ k: 'フィボナッチ数', v: '1,1,2,3,5,8… のなかま', yes: true });
    const p2 = pow2(a);
    if (p2 >= 2) items.push({ k: '2のべきじょう', v: `2 を ${p2} かい かけた数`, yes: true });
    const fa = factorialOf(a);
    if (fa >= 3) items.push({ k: 'かいじょう', v: `${fa}! = 1×2×…×${fa}`, yes: true });
    if (isRepdigit(s)) items.push({ k: 'ゾロ目', v: 'ぜんぶ おなじ数字！', yes: true });
    else if (isPalindrome(s)) items.push({ k: 'かいぶん数', v: 'まえから読んでも うしろから読んでも おなじ！', yes: true });

    const ds = s.split('').reduce((x, y) => x + Number(y), 0);
    let dsNote = '';
    if (ds % 9 === 0) dsNote = '（だから 9のばいすう！）';
    else if (ds % 3 === 0) dsNote = '（だから 3のばいすう！）';
    items.push({ k: 'かくけたの わ', v: `${ds}${dsNote}`, yes: false });
    const tu = topUnit(a);
    if (tu && tu.k) items.push({ k: 'いちばん上の くらい', v: `${tu.k}（${tu.y}）`, yes: s.length >= 17 });
    const kan = toKanji(a);
    items.push({ k: 'かんすうじ', v: kan || 'むりょうたいすう より 大きい！', yes: !kan });

    return { note, items };
  }

  /**
   * 答えが「とくべつな数」かどうか判定する
   * level: 0=ふつう(メッセージだけ) 1=小 2=中 3=大
   * @param {{n: bigint, d: bigint}} r
   */
  function special(r) {
    if (!Calc.isInt(r)) {
      const near = (c) => Calc.cmp(Calc.abs(Calc.sub(r, c)), Calc.make(1n, 10n ** 40n)) < 0;
      if (near(Calc.pi())) return { level: 2, msg: 'えんしゅうりつ π だ！ 3.14159…' };
      if (near(Calc.e())) return { level: 2, msg: 'ネイピア数 e だ！ 2.71828…' };
      return null;
    }
    const a = abs(r.n);
    const s = a.toString();
    if (/^7{3,}$/.test(s)) return { level: 3, msg: `🎰 ラッキーセブン！ ${s.length}こ ならんだ！！`, jackpot: true };
    if (s.length >= 4 && ('0123456789'.includes(s) || '9876543210'.includes(s))) {
      return { level: 3, msg: 'じゅんばんに ならんでる！ すごい！' };
    }
    if (s.length >= 3 && isRepdigit(s)) return { level: 3, msg: `ゾロ目だ！ ${s[0]} が ${s.length}こ！`, jackpot: true };
    if ([6n, 28n, 496n, 8128n, 33550336n, 8589869056n, 137438691328n, 2305843008139952128n].includes(a)) {
      return { level: 3, msg: 'かんぜん数だ！ 約数をたすと じぶんに なるよ' };
    }
    if (a === 0n) return { level: 1, msg: 'ゼロ！ なんにも ない！' };
    if (s.length >= 3 && /^10+$/.test(s)) {
      const tu = topUnit(a);
      return { level: 2, msg: tu && s.length >= 5 ? `きりのいい数！ ${toManShin(a)}（${tu.y}）！` : `きりのいい数！ ${s}` };
    }
    if (s.length >= 3 && isPalindrome(s)) return { level: 2, msg: `かいぶん数！ まえから読んでも うしろから読んでも おなじ！` };
    if (a === 42n) return { level: 2, msg: '42 は「宇宙のこたえ」って いわれてる数！' };
    if (a === 1729n) return { level: 2, msg: '1729 は タクシー数！ 1³+12³ = 9³+10³' };
    if (s.length <= 100 && isPrime(a)) {
      return { level: a >= 100n ? 2 : 1, msg: s.length > 12 ? `${s.length}けたの そすうだ！💎 すごい はっけん！` : `そすうだ！💎 1と ${s} でしか われないよ` };
    }
    const p2 = pow2(a);
    if (p2 >= 4) return { level: 1, msg: `2 を ${p2} かい かけた数だよ！` };
    if (s.length <= 200) {
      const sq = isSquare(a);
      if (a >= 4n && sq && s.length <= 12) return { level: 1, msg: `へいほう数！ ${sq}×${sq} = ${s}` };
      if (a >= 4n && sq) return { level: 1, msg: 'へいほう数！ おなじ数を 2かい かけた数だよ' };
      if (a >= 8n && isFib(a)) return { level: 1, msg: 'フィボナッチ数だ！ 1,1,2,3,5,8,13…' };
    }
    if (s.length >= 17) {
      const tu = topUnit(a);
      if (tu) return { level: 1, msg: `${s.length}けたの でっかい数！「${tu.k}（${tu.y}）」の くらいだ！` };
      return { level: 2, msg: `${s.length}けた！ むりょうたいすう より 大きい！！` };
    }
    if (r.n < 0n) return { level: 0, msg: 'マイナスの せかいへ ようこそ…！' };
    return null;
  }

  /** 数のひみつ（豆知識） */
  const TRIVIA = [
    { t: '142857 に 2〜6 を かけると、おなじ数字の ならびかえに なるよ！', expr: '142857*3' },
    { t: '12345679 × 9 は… 1 が 9こ ならぶよ！', expr: '12345679*9' },
    { t: '111111111 × 111111111 = 12345678987654321 ！ ピラミッドみたい！', expr: '111111111*111111111' },
    { t: '37 × 3 = 111、37 × 6 = 222、37 × 9 = 333 … ゾロ目が でてくるよ', expr: '37*6' },
    { t: '1 から 100 まで ぜんぶ たすと 5050！ ガウスという人が 子どもの ころに 気づいたんだって', expr: '50*101' },
    { t: '2520 は 1〜10 の どの数でも わりきれる いちばん小さい数！', expr: '2520/7' },
    { t: '1729 は「タクシー数」。1³+12³ と 9³+10³ の 2とおりで つくれるよ', expr: '1^3+12^3' },
    { t: '2 を 10かい かけると 1024。コンピューターの「キロ」は この数だよ', expr: '2^10' },
    { t: '9 のだんの こたえの 数字を たすと、ぜんぶ 9 に なるよ（例: 7×9=63 → 6+3=9）', expr: '9*7' },
    { t: '6174 は「カプレカ数」。4けたの数を ならべかえて ひき算を くりかえすと たどりつくよ', expr: '7641-1467' },
    { t: '0 は インドで うまれたと いわれているよ', expr: null },
    { t: 'そすうは むげんに あるんだ。いちばん大きい そすうは だれにも わからない！', expr: null },
    { t: '1 グーゴル = 10 の 100じょう。「グーグル」の なまえの もとになったよ', expr: '10^100' },
    { t: '日本の いちばん大きい 数の たんいは「むりょうたいすう」。10 の 68じょう！', expr: '10^68' },
    { t: 'えんしゅうりつ π は 3.14159265358979… と おわらずに ずっと つづくよ。45けたまで 見てみよう！', expr: 'pi' },
    { t: '6 の 約数 1,2,3 を たすと 6！ こういう数を「かんぜん数」というよ。つぎは 28', expr: '1+2+4+7+14' },
    { t: 'フィボナッチ数 1,1,2,3,5,8,13… は ひまわりの たねの ならびにも かくれているよ', expr: '8+13' },
    { t: '1 億 = 1万 × 1万。0 が 8こ つくよ', expr: '10000*10000' },
    { t: '1 から 9 までを かけると 362880。これを 9! （9の かいじょう）と かくよ', expr: '9!' },
    { t: '11 × 11 = 121、111 × 111 = 12321 … まんなかが ふえていくよ', expr: '1111*1111' },
    { t: '1 ÷ 7 = 0.142857142857… と「142857」が ずーっと くりかえすよ', expr: '1/7' },
    { t: '2 を 100かい かけると 31けたの数に！ 「穣（じょう）」の くらいだよ', expr: '2^100' },
    { t: '1京（けい）は 1兆の 1万ばい。0 が 16こ！', expr: '10^16' },
    { t: '25! （1から25まで ぜんぶ かける）は 26けたの 数に なるよ', expr: '25!' },
    { t: '√2 = 1.41421356… 「ひとよひとよに ひとみごろ」と おぼえるよ', expr: 'sqrt(2' },
  ];

  global.NumFun = {
    PRIME_LIMIT,
    FACTOR_LIMIT,
    KANJI_LIMIT,
    MR_SURE,
    isPrime,
    nextPrime,
    prevPrime,
    factorize,
    divisorCount,
    divisorsFrom,
    toRoman,
    toKanji,
    toYomi,
    toManShin,
    topUnit,
    properties,
    special,
    TRIVIA,
  };
})(window);
