/* =====================================================================
   utils.js — 共通ユーティリティ・セーブデータ・ゲームマスタデータ・タイマー
   ===================================================================== */
(function () {
  'use strict';

  const SG = (window.SG = window.SG || {});
  SG.$ = id => document.getElementById(id);

  /* ---------- 実行設定・数学ユーティリティ ---------- */
  SG.VERSION = '4.0';
  SG.DEBUG = /[?&]debug/.test(location.search);
  SG.FAST = /[?&]fast/.test(location.search) ? 4 : 1;
  SG.DBGD = {
    next: 0,
    next2: 0,
    letter: null,
    mini: 0,
    ghost: 0,
    auto: /[?&]auto/.test(location.search),
  };

  SG.FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Kiwi Maru","Noto Sans JP",sans-serif';
  SG.EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  SG.rand = (a, b) => a + Math.random() * (b - a);
  SG.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  SG.pick = a => a[Math.floor(Math.random() * a.length)];
  SG.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  SG.lerp = (a, b, t) => a + (b - a) * t;
  SG.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  SG.wrapA = a => {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  };
  SG.angDamp = (a, b, k, dt) => a + SG.wrapA(b - a) * (1 - Math.exp(-k * dt));
  SG.shuffle = a => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  SG.ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  SG.eOut = k => 1 - Math.pow(1 - k, 3);
  SG.PRIME = n => {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
    return true;
  };
  SG.factor = n => {
    for (let i = 2; i * i <= n; i++) if (n % i === 0) return `${i}×${n / i}`;
    return '';
  };

  /* ---------- Canvas 2D 描画補助 ---------- */
  SG.rrect = (g, x, y, w, h, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  SG.rainbowFill = (g, x, y, w, h) => {
    const gr = g.createLinearGradient(x, y, x + w, y + h);
    ['#ff8fab', '#ffe066', '#7bd389', '#7ab8ff', '#c39bff'].forEach((c, i) => gr.addColorStop(i / 4, c));
    return gr;
  };

  /* ---------- 固定5メンバー定義（男3人・女2人） ---------- */
  SG.MEMBERS = [
    { id: 'ken', name: 'けんちゃん', sex: 'm', sexLabel: '♂ おとこ', col: '#4fb0e8', coln: 0x4fb0e8, desc: 'げんきな てがみがかり！' },
    { id: 'minami', name: 'みなみちゃん', sex: 'f', sexLabel: '♀ おんな', col: '#ff8fab', coln: 0xff8fab, desc: 'ニコニコ あかるいよ♪' },
    { id: 'papa', name: 'パパ', sex: 'm', sexLabel: '♂ おとこ', col: '#4eb86e', coln: 0x4eb86e, desc: 'たのもしい パパ！' },
    { id: 'mama', name: 'ママ', sex: 'f', sexLabel: '♀ おんな', col: '#ff9f43', coln: 0xff9f43, desc: 'やさしくて つよい ママ！' },
    { id: 'senpai', name: 'きくつぎせんぱい', sex: 'm', sexLabel: '♂ おとこ', col: '#7c6ce6', coln: 0x7c6ce6, desc: 'たよれる せんぱい！' },
  ];
  SG.MEMBER_BY = Object.fromEntries(SG.MEMBERS.map(m => [m.id, m]));

  /* ---------- どうぐ（アイテム）定義 ---------- */
  SG.ITEMS = {
    dash: { id: 'dash', e: '👟', n: 'ダッシュぐつ', d: 'サイコロの めに +2マス すすむ！', c: '#4fb0e8' },
    magnet: { id: 'magnet', e: '🧲', n: 'ほしじしゃく', d: 'みんなから ⭐を 1こずつ もらう（1にんは ⭐+3）', c: '#ff8fab' },
    guard: { id: 'guard', e: '🛡️', n: 'おまもり', d: 'つぎの わるいマスを 1かい じどうで ガード！', c: '#7bd389', passive: true },
    aim: { id: 'aim', e: '🎯', n: 'ねらいうち', d: '1〜6の すきな サイコロの めを えらべる！', c: '#f4b400' },
    double: { id: 'double', e: '🎲', n: 'ダブルダイス', d: '⭐を つかわずに サイコロを 2こ ふれる！', c: '#a78bfa' },
    whistle: { id: 'whistle', e: '👻', n: 'おばけよぶえ', d: 'ろうかおばけを よびだして ほししょうぶ！', c: '#8b5cf6' },
    wing: { id: 'wing', e: '🌈', n: 'にじのはね', d: 'そらを とんで いっきに 4マス すすむ！', c: '#ff7b9c' },
  };
  SG.ITEM_KEYS = Object.keys(SG.ITEMS);

  /* ---------- マス種別・盤面・なぞなぞ・手紙・ミニゲーム ---------- */
  SG.TT = {
    start: { e: '🏫', l: 'スタート', c: '#7bd389' },
    goal: { e: '🏁', l: 'ゴール', c: '#ffd23f' },
    post: { e: '📮', l: 'ポスト', c: '#ff6b5b', fg: '#fff' },
    blank: { e: '👣', l: 'てくてく', c: '#fff3d6', d: 'なにも おこらない。ひとやすみ' },
    star: { e: '⭐', l: 'ほし +1', c: '#fff0a0', d: 'ほしが 1こ もらえる' },
    item: { e: '🎒', l: 'どうぐ', c: '#c7f2d0', d: 'べんりな どうぐが 1こ もらえる！' },
    fish: { e: '🐟', l: 'すいそう', c: '#9de4ff', d: 'すいそうの おさかなに エサを あげよう！ ⭐が もらえるよ' },
    plane: { e: '✈️', l: '3マス すすむ', c: '#a9d0ff', d: 'かみひこうきに のって 3マス すすむ' },
    cart: { e: '🛒', l: '2マス すすむ', c: '#b4eeff', d: 'だいしゃに のせてもらって 2マス すすむ' },
    wet: { e: '💧', l: '2マス もどる', c: '#c3cfdb', d: 'ぬれた ゆかで つるん！ 2マス もどる' },
    teacher: { e: '👩‍🏫', l: '1かい やすみ', c: '#ffb3a7', d: 'せんせいに ちゅうい されて 1かい やすみ' },
    bell: { e: '🔔', l: 'もういっかい', c: '#ffd77a', d: 'すずが なったら もういっかい サイコロ' },
    janken: { e: '✊', l: 'じゃんけん', c: '#ffc6de', d: 'ともだちと じゃんけん。かったら 3マス すすむ' },
    riddle: { e: '❓', l: 'なぞなぞ', c: '#d9c2ff', d: 'なぞなぞ しょうぶ！ せいかいで 2マス すすむ' },
    lucky: { e: '🎁', l: 'ラッキー', c: 'rainbow', d: 'ルーレットで なにが でるかな？' },
    swap: { e: '🔄', l: 'いれかえ', c: '#c4f0ae', d: 'だれかと ばしょを いれかえる！' },
    kocho: { e: '👑', l: 'あいさつ', c: '#efdcff', d: 'こうちょうせんせいに タイミングよく あいさつ。⭐が もらえる' },
    ball: { e: '⚽', l: 'よけろ！', c: '#ffd6a8', d: 'ボールを ジャンプで よけよう。あたると 1マス もどる' },
    housou: { e: '📢', l: 'ほうそう', c: '#b2efeb', d: 'こうないほうそうで みんなに なにかが おこる！（フィーバーも！）' },
    wind: { e: '🌬️', l: '3マス もどる', c: '#dcefff', d: 'かぜで てがみが とばされた！ おいかけて 3マス もどる' },
    mini: { e: '🎮', l: 'ミニゲーム', c: '#ffb8e0', d: 'みんな どうじの ミニゲームが はじまる！（しゅさい ⭐+1）' },
    treasure: { e: '🧰', l: 'たからばこ', c: '#ffe29a', d: '3つの はこから えらぼう！ おおあたりが あるかも？' },
    rocket: { e: '🚀', l: 'ロケット', c: '#b8e0ff', d: 'ゆうきの チャレンジ！ せいこうで 5マス びゅーん！' },
  };

  // 行き20マス（20番目が3Dすいそう通路の目の前 z=-149 なので fish を配置！）
  SG.GO_T = [
    'star', 'blank', 'bell', 'treasure', 'item',
    'janken', 'plane', 'mini', 'wet', 'lucky',
    'kocho', 'teacher', 'riddle', 'rocket', 'swap',
    'cart', 'ball', 'housou', 'item', 'fish',
  ];
  // 帰り20マス
  SG.RE_T = [
    'star', 'wind', 'bell', 'janken', 'item',
    'plane', 'treasure', 'lucky', 'kocho', 'mini',
    'teacher', 'swap', 'riddle', 'rocket', 'cart',
    'wind', 'item', 'housou', 'ball', 'lucky',
  ];

  SG.RIDDLES = [
    { q: 'パンは パンでも\nたべられない パンは なーんだ？', a: 'フライパン', w: ['メロンパン', 'あんパン'] },
    { q: 'おとうさんが きらいな\nくだものは なーんだ？', a: 'パパイヤ', w: ['バナナ', 'いちご'] },
    { q: '「くるま」の なかに いる\nどうぶつは なーんだ？', a: 'くま', w: ['うし', 'ねこ'] },
    { q: 'さかさまに すると\nかるく なる どうぶつは？', a: 'イルカ', w: ['カバ', 'ラクダ'] },
    { q: 'てがみを いれると\nとどけて くれる あかい ものは？', a: 'ポスト', w: ['しょうぼうしゃ', 'りんご'] },
    { q: '「いす」が すきな\nとりは なーんだ？', a: 'うぐいす', w: ['すずめ', 'からす'] },
    { q: 'はくと しろく なる\nくろい ものは なーんだ？', a: 'いき', w: ['くつ', 'かみ'] },
    { q: 'つかうほど ちいさく なる\nぶんぼうぐは なーんだ？', a: 'けしゴム', w: ['じょうぎ', 'ノート'] },
    { q: 'いつも ねている\nどうぐは なーんだ？', a: 'ねじ', w: ['はさみ', 'ほうき'] },
    { q: '1から 10まで たすと\nいくつ？', a: '55', w: ['50', '45'] },
    { q: 'あしが 8ぽん ある\nうみの いきものは？', a: 'たこ', w: ['いか', 'かに'] },
    { q: 'うえは だいやで したは わたあめ\n…じゃなくて、さいころの\n1の うらは なに？', a: '6', w: ['2', '5'] },
  ];

  SG.LETTERS = {
    n: { n: 'てがみ', e: '✉️', st: 1, c: '#ffffff' },
    g: { n: 'きんの てがみ', e: '💛', st: 3, c: '#ffd23f' },
    r: { n: 'にじいろの てがみ', e: '🌈', st: 5, c: 'rainbow' },
  };

  SG.MINI = [
    { k: 1, t: '👊 れんだ たいけつ', d: 'じぶんの いろを たくさん たたこう！' },
    { k: 2, t: '⚡ はやおし たいけつ', d: '「いま！」の こえで おそう。ひっかけに ちゅうい！' },
    { k: 3, t: '⏱️ ぴったり 5びょう', d: '5びょう だと おもったら おそう！' },
    { k: 4, t: '🔢 そすう キャッチ', d: 'そすうが でたら おそう！ ちがう かずは がまん' },
    { k: 5, t: '🎈 ふうせん パチン！', d: '⭐や🌈の ふうせんが でたら おそう！ 💣は がまん' },
    { k: 6, t: '🚦 あか・あお ゴー！', d: '🟢すすむ で れんだ！ 🔴とまれ で ピタッと とまろう！' },
    { k: 7, t: '🔟 たして10 キャッチ！', d: 'たして 10に なる しきが でたら おそう！ ちがうのは がまん' },
    { k: 8, t: '🍱 きゅうしょく キャッチ！', d: 'おだいの たべものが でたら すばやく おそう！' },
    { k: 9, t: '🎯 ピタッと メーター！', d: 'ひかりが まんなかの 💯に きたら おそう！（3かい しょうぶ）' },
  ];
  SG.FAKES = ['🦑 いか！', '🍓 いちご！', '🍠 いも！', '🐶 いぬ！', '🪑 いす！', '🐗 いのしし！'];

  /* ---------- セーブデータ（旧バージョンからの安全な移行に対応） ---------- */
  const SAVE_KEY = 'tegami-sugoroku3d-v1';
  const defaultRoster = () => ({ ken: 'human', minami: 'off', papa: 'off', mama: 'off', senpai: 'off' });
  const blankSave = () => ({
    plays: 0,
    voice: true,
    sfx: true,
    bgm: true,
    wins: {},
    best: 0,
    roster: defaultRoster(),
    hist: [],
  });

  SG.SV = blankSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      SG.SV = Object.assign(blankSave(), parsed);
      // メンバー設定の整合性をチェックして不正値を修復
      const r = defaultRoster();
      if (parsed && parsed.roster && typeof parsed.roster === 'object') {
        for (const m of SG.MEMBERS) {
          const v = parsed.roster[m.id];
          if (v === 'human' || v === 'cpu' || v === 'off') r[m.id] = v;
        }
      }
      if (!Object.values(r).some(v => v !== 'off')) r.ken = 'human';
      SG.SV.roster = r;
    }
  } catch (e) {
    SG.SV = blankSave();
  }

  SG.persist = () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(SG.SV));
    } catch (e) {}
  };

  /* ---------- トゥイーン・安全タイマー ---------- */
  SG.TW = [];
  SG.gameGen = 0;

  SG.tween = (d, f, cb) => {
    const o = { t: 0, d: Math.max(0.001, d), f, cb };
    SG.TW.push(o);
    return o;
  };
  SG.after = (d, cb) => SG.tween(d, null, cb);
  SG.wait = s => new Promise(r => SG.after(s, r));
  SG.updTween = dt => {
    for (let i = SG.TW.length - 1; i >= 0; i--) {
      const o = SG.TW[i];
      if (!o) continue;
      o.t += dt;
      const k = Math.min(1, o.t / o.d);
      if (o.f) o.f(SG.ease(k), k);
      if (k >= 1) {
        const j = SG.TW.indexOf(o);
        if (j >= 0) SG.TW.splice(j, 1);
        if (o.cb) o.cb();
      }
    }
  };
  // ゲーム世代が変わったら発火しない安全な setTimeout
  SG.safeTimeout = (fn, ms) => {
    const gen = SG.gameGen;
    return setTimeout(() => {
      if (SG.gameGen === gen) fn();
    }, ms);
  };
})();
