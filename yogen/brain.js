/* ===== 数当ての頭脳 =====
   100個の候補それぞれに「もっともらしさ」を持たせ、答えのたびに更新する。
   ・答えが全部正しければ、7問以内で必ず1つに決まる
   ・どこかで答えまちがいがあっても、候補は消さずに「うすく」残すので、あとから立て直せる */
const Brain = (() => {
  const ALL = Array.from({ length: 100 }, (_, i) => i + 1);
  const ERR = 0.04;                                   // 1問あたり、答えまちがいが起きる見込み
  const digits = n => String(n).split('').map(Number);
  const has = set => n => digits(n).some(d => set.includes(d));

  /* 言葉の質問。yes / no はボタンの文字。答えの中身をボタンに書くので「はい・いいえ」の取りちがえが起きない */
  const VERBAL = [
    { id: 'par',  yes: ['きすう', '1・3・5・7・9'],          no: ['ぐうすう', '0・2・4・6・8'],   f: n => n % 2 === 1, ex: 'さいごの けたの 数字だよ' },
    { id: 'loop', yes: ['0・6・8・9 が ある', ''], no: ['ひとつも ない', ''],  f: has([0, 6, 8, 9]), ex: '0・6・8・9 が 入っている？' },
    { id: 'line', yes: ['1・4・7 が ある', ''], no: ['ひとつも ない', ''],  f: has([1, 4, 7]), ex: '1・4・7 が 入っている？' },
    { id: 'tail', yes: ['2・3・5 が ある', ''], no: ['ひとつも ない', ''],  f: has([2, 3, 5]), ex: '2・3・5 が 入っている？' },
    { id: 'age',  yes: ['51〜100さい', ''],                  no: ['1〜50さい', ''],             f: n => n > 50, ex: 'その数字と 同じ年の人は…' },
    { id: 'cal',  yes: ['いる', '1〜31'],                    no: ['いない', '32〜100'],         f: n => n <= 31, ex: 'カレンダーの 日にちに いる？' },
    { id: 'hand', yes: ['かた手で たりる', '0〜5'],           no: ['りょう手が いる', '6〜9'],    f: n => n % 10 <= 5, ex: 'さいごの けたの 数字だよ' },
    { id: 'back', yes: ['うしろが 大きい', ''],               no: ['前が 大きい', '同じ ときも こっち'], f: n => n % 10 > Math.floor(n / 10), ex: '前の数字と うしろの数字を くらべる', only: n => n > 9 && n < 100 },
  ];

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.random() * a.length | 0];

  function create(avoid = []) {
    const P = new Array(101).fill(1); P[0] = 0;
    return { P, asked: [], used: {}, avoid };         // avoid = 前回さいしょに使った質問
  }
  const live = s => { const m = Math.max(...s.P); return ALL.filter(n => s.P[n] >= m * 0.5); };
  const top = s => ALL.reduce((a, b) => s.P[b] > s.P[a] ? b : a);
  const sure = s => s.P[top(s)] / s.P.reduce((a, b) => a + b, 0);

  function card(s, cand) {
    const n = cand.length, u = s.used;
    let kind;
    if (n <= 8 && (u.hands || 0) < 1) kind = 'hands';
    else if (n > 10) kind = !u.sky ? 'sky' : 'paper';
    else kind = !u.fan ? 'fan' : !u.hands ? 'hands' : (u.fan <= (u.hands || 0) ? 'fan' : 'hands');
    const mix = shuffle(cand), h = n >> 1;
    const flip = Math.random() < .5;
    let A = mix.slice(0, h), B = mix.slice(h); if (flip) [A, B] = [B, A];
    const others = shuffle(ALL.filter(x => !cand.includes(x)));
    if (kind === 'hands') {
      const each = Math.max(5, A.length, B.length);
      while (A.length < each && others.length) A.push(others.pop());
      while (B.length < each && others.length) B.push(others.pop());
      A.sort((a, b) => a - b); B.sort((a, b) => a - b);
      return { id: 'hands', kind, A, B, f: x => A.includes(x), g: x => B.includes(x) };
    }
    const size = { sky: 22, paper: 24, fan: 9 }[kind];
    while (A.length < size && others.length) A.push(others.pop());
    A.sort((a, b) => a - b);
    return { id: kind, kind, A, f: x => A.includes(x) };
  }

  /* つぎの質問をえらぶ。null なら、もう質問はいらない */
  function next(s) {
    const L = live(s), k = s.asked.length;
    if (L.length === 1 || k >= 13) return null;
    const room = Math.pow(2, Math.max(0, 7 - k - 1));  // 残りの問数で絞りきれる上限
    const okV = VERBAL.filter(q => {
      if (s.used[q.id] || (q.only && !L.every(q.only))) return false;
      if (k === 0 && (s.avoid.includes(q.id) || q.id === 'cal' || q.id === 'age')) return false;
      if ((q.id === 'cal' && s.used.age) || (q.id === 'age' && s.used.cal)) return false;
      const y = L.filter(q.f).length, m = Math.max(y, L.length - y);
      return m <= room && m <= L.length * .7;
    });
    // 言葉→言葉→ふだ→言葉… と、同じ調子が続かないようにする
    const lastCard = k > 0 && !!s.asked[k - 1].q.kind;
    const wantV = k < 2 || (k < 7 && lastCard);
    if (okV.length && (wantV || Math.random() < .25)) return pick(okV);
    return card(s, L);
  }

  /* 答えを受けとる。a は 'yes' / 'no' / 'none'(どちらの手にもない) */
  function answer(s, q, a) {
    for (const n of ALL) {
      const real = q.f(n) ? 'yes' : q.g ? (q.g(n) ? 'no' : 'none') : 'no';
      s.P[n] *= real === a ? 1 - ERR : ERR;
    }
    s.asked.push({ q, a, left: live(s) });
    s.used[q.id] = (s.used[q.id] || 0) + 1;
  }

  /* 見せ場の「言い当て」。同時に、答えまちがいがなかったかの確かめにもなる */
  function claim(n) {
    if (n === 100) return { id: 'zz', f: x => x === 100 };
    if (n < 10) return { id: 'dbl' + 2 * n, form: ['□', '＋', '□', '＝', 2 * n], f: x => x === n };
    const t = digits(n).reduce((a, b) => a + b, 0);
    return { id: 'sum' + t, form: ['前', '＋', 'うしろ', '＝', t], f: x => x > 9 && x < 100 && digits(x).reduce((a, b) => a + b, 0) === t };
  }

  /* 言い当てが外れたあと：あやしい候補をもう一度しぼる */
  function retry(s, count) {
    if (sure(s) > .9 || count >= 6) return null;
    const order = ALL.slice().sort((a, b) => s.P[b] - s.P[a]);
    const tot = s.P.reduce((a, b) => a + b, 0);
    let A = [], B = [], a = 0, b = 0;
    for (const n of order.slice(0, 48)) { if (a <= b) { A.push(n); a += s.P[n]; } else { B.push(n); b += s.P[n]; } }
    if (Math.random() < .5) [A, B] = [B, A];
    if (order.slice(0, 12).reduce((t, n) => t + s.P[n], 0) / tot > .93 && count % 2 === 1) {
      const pA = A.filter(n => order.indexOf(n) < 12), pB = B.filter(n => order.indexOf(n) < 12);
      const rest = shuffle(order.slice(12, 60));
      while (pA.length < 6) pA.push(rest.pop()); while (pB.length < 6) pB.push(rest.pop());
      pA.sort((x, y) => x - y); pB.sort((x, y) => x - y);
      return { id: 'hands', kind: 'hands', A: pA, B: pB, f: x => pA.includes(x), g: x => pB.includes(x) };
    }
    // 数字が少ないとタネがばれるので、可能性のうすい数字をまぜて、いつも24個にそろえる
    A = A.slice(0, 24); const fill = shuffle(order.slice(12).filter(n => !A.includes(n) && !B.slice(0, 8).includes(n)));
    while (A.length < 24 && fill.length) A.push(fill.pop());
    A.sort((x, y) => x - y);
    return { id: 'paper', kind: 'paper', A, f: x => A.includes(x) };
  }

  /* 外れたとき：本当の数字と食いちがう答えをさがす */
  const conflicts = (s, n) => s.asked.filter(({ q, a }) => (q.f(n) ? 'yes' : q.g ? (q.g(n) ? 'no' : 'none') : 'no') !== a);

  return { ALL, VERBAL, create, next, answer, claim, retry, top, sure, live, conflicts };
})();
if (typeof module !== 'undefined') module.exports = Brain;
