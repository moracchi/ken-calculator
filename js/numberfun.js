/**
 * 数あそび（ふしぎ）機能
 * 素数・素因数分解・約数・漢数字・読み方・ローマ数字・数の性質など
 */
(function (global) {
  'use strict';

  const MAX_SAFE = Number.MAX_SAFE_INTEGER;
  const PRIME_LIMIT = 1e12;

  /** 素数かどうか */
  function isPrime(n) {
    if (!Number.isInteger(n) || n < 2) return false;
    if (n < 4) return true;
    if (n % 2 === 0 || n % 3 === 0) return false;
    for (let i = 5; i * i <= n; i += 6) {
      if (n % i === 0 || n % (i + 2) === 0) return false;
    }
    return true;
  }

  /** つぎの素数 */
  function nextPrime(n) {
    let k = Math.max(2, Math.floor(n) + 1);
    while (!isPrime(k)) k++;
    return k;
  }

  /** まえの素数（なければ null） */
  function prevPrime(n) {
    let k = Math.ceil(n) - 1;
    while (k >= 2 && !isPrime(k)) k--;
    return k >= 2 ? k : null;
  }

  /** 素因数分解 [[素数, 指数], ...] */
  function factorize(n) {
    const f = [];
    let m = n;
    const take = (p) => {
      if (m % p === 0) {
        let e = 0;
        while (m % p === 0) { m /= p; e++; }
        f.push([p, e]);
      }
    };
    take(2);
    take(3);
    for (let i = 5; i * i <= m; i += 6) {
      take(i);
      take(i + 2);
    }
    if (m > 1) f.push([m, 1]);
    return f;
  }

  /** 約数のリスト（小さい順） */
  function divisors(n) {
    let ds = [1];
    for (const [p, e] of factorize(n)) {
      const next = [];
      for (const d of ds) {
        let m = 1;
        for (let k = 0; k <= e; k++) { next.push(d * m); m *= p; }
      }
      ds = next;
    }
    return ds.sort((a, b) => a - b);
  }

  /** ローマ数字 */
  function toRoman(n) {
    const table = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
      [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
    ];
    const parts = [];
    let m = n;
    for (const [v, s] of table) {
      while (m >= v) { parts.push([v, s]); m -= v; }
    }
    return { text: parts.map((p) => p[1]).join(''), parts };
  }

  /** 漢数字（例: 12345 → 一万二千三百四十五） */
  function toKanji(n) {
    if (n === 0) return '零';
    const D = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    const S = ['', '十', '百', '千'];
    const B = ['', '万', '億', '兆'];
    let out = '';
    let k = 0;
    let m = n;
    while (m > 0) {
      const g = m % 10000;
      m = Math.floor(m / 10000);
      if (g) {
        const ds = [Math.floor(g / 1000), Math.floor(g / 100) % 10, Math.floor(g / 10) % 10, g % 10];
        let gs = '';
        ds.forEach((d, i) => {
          const pos = 3 - i;
          if (!d) return;
          gs += (d === 1 && pos > 0 ? '' : D[d]) + S[pos];
        });
        out = gs + B[k] + out;
      }
      k++;
    }
    return out;
  }

  /** ひらがなの読み方（例: 300 → さんびゃく） */
  function toYomi(n) {
    if (n === 0) return 'ぜろ';
    const ON = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
    const TE = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
    const HU = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];
    const TH = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん'];
    const U = ['', 'まん', 'おく', 'ちょう'];
    let out = '';
    let k = 0;
    let m = n;
    while (m > 0) {
      const g = m % 10000;
      m = Math.floor(m / 10000);
      if (g) {
        const a = Math.floor(g / 1000);
        const b = Math.floor(g / 100) % 10;
        const c = Math.floor(g / 10) % 10;
        const d = g % 10;
        let s = TH[a] + HU[b] + TE[c] + ON[d];
        if (k >= 1 && g === 1000) s = 'いっせん';
        if (k === 3) {
          // 「ちょう」の前は音がかわる（いっちょう・はっちょう・じゅっちょう）
          if (d === 1) s = s.slice(0, -2) + 'いっ';
          else if (d === 8) s = s.slice(0, -2) + 'はっ';
          else if (d === 0 && c > 0) s = s.slice(0, -3) + 'じゅっ';
        }
        out = s + U[k] + out;
      }
      k++;
    }
    return out;
  }

  /** 万・億・兆まじりの表記（例: 123456789 → 1億2345万6789） */
  function toManShin(n) {
    if (!Number.isInteger(n)) return null;
    const a = Math.abs(n);
    if (a < 10000 || a > MAX_SAFE) return null;
    const U = ['', '万', '億', '兆'];
    let m = a;
    let k = 0;
    let out = '';
    while (m > 0) {
      const g = m % 10000;
      m = Math.floor(m / 10000);
      if (g) out = g + U[k] + out;
      k++;
    }
    return (n < 0 ? 'マイナス' : '') + out;
  }

  /** 小数を分数にする（連分数で近い分数をさがす） */
  function toFraction(x) {
    if (Number.isInteger(x) || !Number.isFinite(x)) return null;
    const neg = x < 0;
    const ax = Math.abs(x);
    let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = ax;
    for (let i = 0; i < 40; i++) {
      const a = Math.floor(b);
      const h2 = a * h1 + h0;
      const k2 = a * k1 + k0;
      if (k2 > 100000) break;
      h0 = h1; h1 = h2; k0 = k1; k1 = k2;
      if (Math.abs(ax - h1 / k1) < 1e-10) return { num: neg ? -h1 : h1, den: k1 };
      const frac = b - a;
      if (frac === 0) break;
      b = 1 / frac;
    }
    return null;
  }

  const isSquare = (n) => { const q = Math.round(Math.sqrt(n)); return q * q === n ? q : 0; };
  const isCube = (n) => { const q = Math.round(Math.cbrt(n)); return q * q * q === n ? q : 0; };
  const isTriangular = (n) => {
    const k = Math.round((Math.sqrt(8 * n + 1) - 1) / 2);
    return (k * (k + 1)) / 2 === n ? k : 0;
  };
  const isFib = (n) => {
    if (n === 0 || n === 1) return true;
    let a = 1, b = 2;
    while (b < n) [a, b] = [b, a + b];
    return b === n;
  };
  const pow2 = (n) => {
    if (n < 1) return -1;
    let m = n, k = 0;
    while (m % 2 === 0) { m /= 2; k++; }
    return m === 1 ? k : -1;
  };
  const factorialOf = (n) => {
    let f = 1, i = 1;
    while (f < n) { i++; f *= i; }
    return f === n ? i : 0;
  };
  const isPalindrome = (s) => s.length >= 2 && s === s.split('').reverse().join('');
  const isRepdigit = (s) => s.length >= 2 && /^(\d)\1+$/.test(s);

  /**
   * 数の性質をしらべる
   * @returns {{note: string, items: {k: string, v: string, yes: boolean}[]}}
   */
  function properties(v) {
    const F = global.Calc.format;
    const items = [];
    let note = '';

    if (!Number.isInteger(v)) {
      const fr = toFraction(v);
      items.push({ k: '分数にすると', v: fr ? `${fr.num} / ${fr.den}` : 'きれいな分数に ならない！', yes: !!fr });
      items.push({ k: 'せいすうの ぶぶん', v: F(Math.trunc(v)), yes: false });
      const dec = String(Number(v.toPrecision(12))).split('.')[1] || '';
      items.push({ k: '小数点いかの けた', v: `${dec.length} けた`, yes: false });
      items.push({ k: 'ししゃごにゅう', v: F(Math.round(v)), yes: false });
      items.push({ k: 'ぎゃく数（1÷この数）', v: F(1 / v), yes: false });
      items.push({ k: '2ばい', v: F(v * 2), yes: false });
      if (Math.abs(v - Math.PI) < 1e-9) items.push({ k: 'とくべつ', v: 'えんしゅうりつ π！', yes: true });
      return { note: '小数だね！', items };
    }

    const a = Math.abs(v);
    if (v < 0) note = 'マイナスを とって しらべたよ';
    if (a > MAX_SAFE) return { note: '大きすぎて くわしく しらべられないよ', items };
    const s = String(a);

    items.push({ k: 'けた数', v: `${s.length} けた`, yes: false });
    items.push({ k: 'ぐうすう？ きすう？', v: a % 2 === 0 ? 'ぐうすう（2でわれる）' : 'きすう（2でわれない）', yes: false });

    if (a <= PRIME_LIMIT) {
      if (a < 2) items.push({ k: 'そすう？', v: `${a} は そすうじゃない`, yes: false });
      else if (isPrime(a)) items.push({ k: 'そすう？', v: 'そすう！ 💎', yes: true });
      else items.push({ k: 'そすう？', v: 'ごうせいすう', yes: false });

      if (a >= 1) {
        const ds = divisors(a);
        items.push({ k: 'やくすうの数', v: `${ds.length} こ`, yes: false });
        const sum = ds.reduce((x, y) => x + y, 0) - a;
        if (a > 1 && sum === a) items.push({ k: 'かんぜん数', v: '約数をたすと じぶんになる！', yes: true });
      }
    } else {
      items.push({ k: 'そすう？', v: '大きすぎて しらべられない', yes: false });
    }

    const sq = isSquare(a);
    items.push({ k: 'へいほう数', v: sq || a === 0 ? `${F(sq)} × ${F(sq)}` : 'ちがう', yes: !!sq && a > 1 });
    const cb = isCube(a);
    if (cb && a > 1) items.push({ k: 'りっぽう数', v: `${F(cb)} × ${F(cb)} × ${F(cb)}`, yes: true });
    const tri = isTriangular(a);
    if (tri && a > 1) items.push({ k: 'さんかく数', v: `1〜${tri} をたした数`, yes: true });
    if (a > 1 && isFib(a)) items.push({ k: 'フィボナッチ数', v: '1,1,2,3,5,8… のなかま', yes: true });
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
    items.push({ k: 'かんすうじ', v: toKanji(a), yes: false });

    return { note, items };
  }

  /**
   * 答えが「とくべつな数」かどうか判定する
   * level: 0=ふつう(メッセージだけ) 1=小 2=中 3=大
   */
  function special(r) {
    if (!Number.isFinite(r)) return null;
    if (!Number.isInteger(r)) {
      if (Math.abs(r - Math.PI) < 1e-9) return { level: 2, msg: 'えんしゅうりつ π だ！ 3.14159…' };
      if (Math.abs(r - Math.E) < 1e-9) return { level: 2, msg: 'ネイピア数 e だ！ 2.71828…' };
      return null;
    }
    const a = Math.abs(r);
    if (a > MAX_SAFE) return { level: 2, msg: 'とんでもなく 大きい数だ！！' };
    const s = String(a);
    if (/^7{3,}$/.test(s)) return { level: 3, msg: `🎰 ラッキーセブン！ ${s} だ！！`, jackpot: true };
    if (s.length >= 4 && ('0123456789'.includes(s) || '9876543210'.includes(s))) {
      return { level: 3, msg: 'じゅんばんに ならんでる！ すごい！' };
    }
    if (s.length >= 3 && isRepdigit(s)) return { level: 3, msg: `ゾロ目だ！ ${s}！`, jackpot: true };
    if ([6, 28, 496, 8128, 33550336].includes(a)) return { level: 3, msg: 'かんぜん数だ！ 約数をたすと じぶんに なるよ' };
    if (a === 0) return { level: 1, msg: 'ゼロ！ なんにも ない！' };
    if (s.length >= 3 && /^10+$/.test(s)) return { level: 2, msg: `きりのいい数！ ${toManShin(a) || s}` };
    if (s.length >= 3 && isPalindrome(s)) return { level: 2, msg: `かいぶん数！ まえから読んでも うしろから読んでも ${s}` };
    if (a === 42) return { level: 2, msg: '42 は「宇宙のこたえ」って いわれてる数！' };
    if (a === 1729) return { level: 2, msg: '1729 は タクシー数！ 1³+12³ = 9³+10³' };
    if (a <= PRIME_LIMIT && isPrime(a)) return { level: a >= 100 ? 2 : 1, msg: `そすうだ！💎 1と ${s} でしか われないよ` };
    const p2 = pow2(a);
    if (p2 >= 4) return { level: 1, msg: `2 を ${p2} かい かけた数だよ！` };
    const sq = isSquare(a);
    if (a >= 4 && sq) return { level: 1, msg: `へいほう数！ ${sq}×${sq} = ${s}` };
    if (a >= 8 && isFib(a)) return { level: 1, msg: 'フィボナッチ数だ！ 1,1,2,3,5,8,13…' };
    if (r < 0) return { level: 0, msg: 'マイナスの せかいへ ようこそ…！' };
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
    { t: 'えんしゅうりつ π は 3.14159265358979… と おわらずに ずっと つづくよ', expr: 'pi' },
    { t: '6 の 約数 1,2,3 を たすと 6！ こういう数を「かんぜん数」というよ。つぎは 28', expr: '1+2+4+7+14' },
    { t: 'フィボナッチ数 1,1,2,3,5,8,13… は ひまわりの たねの ならびにも かくれているよ', expr: '8+13' },
    { t: '1 億 = 1万 × 1万。0 が 8こ つくよ', expr: '10000*10000' },
    { t: '1 から 9 までを かけると 362880。これを 9! （9の かいじょう）と かくよ', expr: '9!' },
    { t: '11 × 11 = 121、111 × 111 = 12321 … まんなかが ふえていくよ', expr: '1111*1111' },
  ];

  global.NumFun = {
    PRIME_LIMIT,
    MAX_SAFE,
    isPrime,
    nextPrime,
    prevPrime,
    factorize,
    divisors,
    toRoman,
    toKanji,
    toYomi,
    toManShin,
    toFraction,
    properties,
    special,
    TRIVIA,
  };
})(window);
