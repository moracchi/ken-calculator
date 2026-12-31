/* ===== 05 レシピ =====
   料理を足すときは RECIPES に1つ書き足すだけ。
   steps    : 工程の順番。t = 04-steps.js の部品の名前 / n = 工程の名前 / say = 案内(声と文字)
   draw     : できあがりの絵。o.empty = 食べ終わったお皿
   variants : 図鑑の種類。上から順に tag が合うものになる('perfect'は出来ばえ、'normal'はそれ以外)
              hint は図鑑の「？」に出るヒント */
const plate = (r = 268, col = '#fffaf0') => { shadow(12, 18, r + 4, r, .24); paint(blob(r, r, 1, .006), col, mix(col, '#a8835a', .28), { lw: 7, d: 10 }); c.globalAlpha = .4; c.beginPath(); c.arc(0, 0, r * .74, 0, TAU); c.lineWidth = 5; c.strokeStyle = '#d2bfa2'; c.stroke(); c.globalAlpha = 1; };
const layer = d => { if (d.layer) stamp(d.layer); };
const saus = (k, col, w) => ({ t: 'sauce', k, col, w }), item = (k, s) => ({ t: 'item', k, s }), spr = (k, col, n, spread) => ({ t: 'sprinkle', k, col, n, spread });

const RECIPES = [
  {
    id: 'hotcake', tip: 'ぷつぷつの あわが でたら、ひっくりかえす あいずなのだ!', name: 'ホットケーキ', song: 'yo', eat: 'munch', min: '1分',
    steps: [
      { t: 'egg', say: 'たまごを コンコン わるのだ!', n: 'たまごを わる' },
      { t: 'stir', say: 'ぐるぐる まぜるのだ!', n: 'まぜる', tool: 'whisk', turns: 7, col: ['#fff3cf', '#fbe2a0'], marble: '#ffc94a' },
      { t: 'pourpan', say: 'おしている あいだ でてくるのだ。まるく ながすのだ!', n: 'きじを ながす' },
      { t: 'pan', say: 'きつねいろに なったら、うえに シュッと はらって かえすのだ!', n: 'りょうめんを やく', food: 'hotcake', raw: '#fbe9b8', rate: .15 },
      { t: 'deco', say: 'すきなものを のせるのだ!', n: 'かざる', sea: 3000, tools: [item('butter', 1.15), saus('syrup', '#c9741a', 26), item('ichigo'), item('blueberry'), item('banana'), item('cream', 1.1)] },
    ],
    draw(d, o = {}) {
      plate(270, '#e8f3f5'); if (o.empty) { curve('M-60 40Q0 60 50 20', 12, '#d9a05a'); return; } const r = clamp(d.size || 155, 70, 215) * 1.06, v = Math.max(...(d.don || [.7, .7])), col = cook(v, '#fbe9b8');
      for (let i = 2; i >= 0; i--) at(0, i * 13 - 8, () => { paint(blob(r + 6, r + 6, 2 + i, .014), mix('#f7d68e', col, clamp(v - .8) * 1.5), '#d9a65a', { lw: 6, d: 7 }); if (!i) { fill(blob(r - 7, r - 7, 2, .015), col); c.globalAlpha = .25; c.beginPath(); c.arc(-r * .1, -r * .1, r * .7, 3.4, 4.7); c.lineWidth = 12; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.stroke(); c.globalAlpha = 1; } }); layer(d);
    },
    variants: [
      { tag: 'burnt', name: 'クレーター ホットケーキ', line: 'ガリッ! つきの あじが する…', hint: 'ずーっと やきつづけると…?' },
      { tag: 'mini', name: 'コイン ホットケーキ', line: 'ちっちゃ〜い! ひとくちで パクッ!', hint: 'きじを ちょっとだけ ながすと…?' },
      { tag: 'deka', name: 'フライパン いっぱい ホットケーキ', line: 'でっか〜い! かおより おおきい!', hint: 'きじを めいっぱい ながすと…?' },
      { tag: 'mori', name: 'パフェみたいな ホットケーキ', line: 'わあ〜! たからものの やまだ!', hint: 'トッピングを たくさん のせると…?' },
      { tag: 'sea', name: 'シロップの うみ ホットケーキ', line: 'あま〜い! およげそう!', hint: 'シロップを たっぷり…?' },
      { tag: 'perfect', name: 'でんせつの ふわふわ', line: 'ふわっふわ! くもを たべてる みたい!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'ホットケーキ', line: 'おいしい! ごちそうさま!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'tako', tip: 'ふちが かたまってから まわすと、まるく なるのだ!', name: 'たこやき', song: 'wa', eat: 'munch', min: '1分',
    steps: [
      { t: 'stir', say: 'きじを ぐるぐる まぜるのだ!', n: 'きじを まぜる', tool: 'whisk', turns: 6, col: ['#fff6da', '#f7e2ac'], marble: '#ffc94a', bits: [['negi', 9], ['beni', 7]] },
      { t: 'tako', say: 'おしたまま ゆびを うごかして、あなに きじを ながすのだ!', n: 'まるく やく' },
      { t: 'deco', say: 'ソースを かけて しあげるのだ!', n: 'しあげる', r: 170, rx: 282, sea: 3400, tools: [saus('sosu', '#6b2f14', 26), saus('mayo', '#fff3c4', 12), spr('aonori', '#4fa548', 3), { t: 'sprinkle', k: 'katsuo', col: '#e8a87a', n: 1, fs: 1.5 }, item('negi')], steam: 1 },
    ],
    draw(d, o = {}) {
      at(0, 0, () => boat(0, 14, .9)); if (o.empty) { line([[-80, 20], [60, -30]], 7, '#c98a4a'); return; } const b = d.balls || Array(8).fill(.75);
      b.forEach((v, i) => at(-165 + (i % 4) * 110, -44 + (i >> 2) * 90, () => { const cc = cook(v, '#fbe6b4'); shadow(6, 10, 54, 50, .25); paint(blob(55, 53, 3, .02), cc, mix(cc, INK, .28), { lw: 6, d: 10 }); oval(-20, -24, 14, 8, '#fff', -.5); })); layer(d);
    },
    variants: [
      { tag: 'burnt', name: 'いんせき たこやき', line: 'カチカチ! そらから おちてきたの?', hint: 'ひっくりかえさずに まっていると…?' },
      { tag: 'russia', name: 'ロシアン たこやき', line: 'つぎは なにが はいってるの〜!?', hint: 'なかみを いろいろ まぜると…?' },
      { tag: 'ichigo', name: 'いちごやき', line: 'あま〜い! デザートだったの!?', hint: 'たこの かわりに あれを ぜんぶ…?' },
      { tag: 'cheese', name: 'とろ〜り チーズやき', line: 'のび〜〜る! とまらない!', hint: 'のびる なかみを ぜんぶ…?' },
      { tag: 'mori', name: 'ねぎの もり たこやき', line: 'たこやきは どこに かくれてるの?', hint: 'ねぎを いっぱい のせると…?' },
      { tag: 'sea', name: 'ソースの うみ たこやき', line: 'ぷか〜! たこやきが うかんでる!', hint: 'ソースを たっぷり…?' },
      { tag: 'perfect', name: 'でんせつの たこやき', line: 'そとは カリッ! なかは トロ〜ッ!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'たこやき', line: 'はふはふ! おいしい!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'curry', tip: 'ルーは ひを とめてから いれると、きれいに とけるのだ!', name: 'カレーライス', song: 'yo', eat: 'munch', min: '2分',
    steps: [
      { t: 'chop', say: 'おてほんを きいて、おなじ リズムで きるのだ!', n: 'やさいを きる', tears: 1, items: [{ veg: 'ninjin', pat: [0, 1, 2, 3], bit: '#ff9a3c' }, { veg: 'jaga', pat: [0, 1, 2, 2.5, 3], bit: '#ffe08a' }, { veg: 'tama', pat: [0, .5, 1, 2, 2.5, 3], bit: '#fff3d6' }] },
      { t: 'stir', say: 'ジュージュー いためるのだ!', n: 'いためる', tool: 'hera', turns: 6, pan: 1, col: ['#3a464c', '#4a4038'], bits: [['niku', 6], ['ninjin', 7], ['jaga', 6], ['tama', 6]] },
      { t: 'pour', say: 'おしている あいだ、みずが でるのだ。てんせんで とめるのだ!', n: 'みずを いれる', ves: 'pot', col: '#9adcf2', alpha: .34, over: 'watery', back() { ['ninjin', 'jaga', 'niku', 'tama', 'jaga', 'ninjin', 'niku', 'jaga', 'ninjin', 'tama', 'jaga', 'niku'].forEach((k, i) => at(-150 + (i % 6) * 60, 134 - (i / 6 | 0) * 34, () => bit(k, .2), i, .95)); } },
      { t: 'pickin', say: 'カレールーを みっつ いれるのだ!', n: 'ルーを いれる', must: ['roux', 'roux', 'roux'], col: '#dcb673', choice: [{ k: 'honey', say: 'まろやか!' }, { k: 'ringo', say: 'フルーティー!' }, { k: 'choco', tag: 'choco', say: 'コクが でた!' }, { k: 'tougarashi', tag: 'spicy', say: 'から〜い!' }] },
      { t: 'stir', say: 'こげないように、ゆっくり まぜつづけるのだ!', n: 'にこむ', tool: 'otama', simmer: 1, sec: 10, pot: 1, col: ['#dcb673', '#b8691f'], bits: [['ninjin', 5], ['jaga', 5], ['niku', 5], ['tama', 3]], fast: 15 },
      { t: 'deco', say: 'ごはんに カレーを かけて、かざるのだ!', n: 'もりつける', main: 'currys', sea: 11000, steam: 1, tools: [{ t: 'sauce', k: 'currys', col: '#b8691f', w: 88, bits: ['ninjin', 'jaga', 'niku'] }, item('tamago'), item('fukujin'), item('rakkyo'), item('katsu', 1.25), item('broccoli')] },
    ],
    prep(d, s) { if (s.t === 'deco') s.tools[0].col = (d.burn || 0) > .95 ? '#2f1f1a' : d.tags.has('spicy') ? '#c23a14' : d.tags.has('choco') ? '#7d431a' : '#b8691f'; },
    draw(d, o = {}) { plate(272); if (o.empty) { curve('M-90 60Q0 90 80 40', 18, '#c98a4a'); return; } at(-66, -14, () => { shadow(10, 20, 150, 156, .14); paint(blob(150, 164, 4, .03), '#ffffff', '#e4e3dc', { lw: 6, d: 14 }); for (let i = 0; i < 70; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + 90)); oval(Math.cos(a) * r * 134, Math.sin(a) * r * 146, 9, 4.5, i % 3 ? '#fdfdfb' : '#d9d8d0', hash(i) * 3); } }); layer(d); },
    variants: [
      { tag: 'nomain', name: 'ただの ごはん', line: 'あれ? カレーは どこ…?', hint: 'カレーを かけわすれると…?' },
      { tag: 'burnt', name: 'まっくろ カレー', line: 'に、にが〜い! すみの あじ!', hint: 'なべを まぜないで いると…?' },
      { tag: 'spicy', name: 'ひを ふく カレー', line: 'か、からーーーい!!', hint: 'まっかな かくしあじを いれると…?', mood: 'fire' },
      { tag: 'goro', name: 'ゴロゴロ いわカレー', line: 'やさいが でっかい! かみごたえ まんてん!', hint: 'やさいを すこししか きらないと…?' },
      { tag: 'watery', name: 'スープカレー?', line: 'ずずず… のめる カレーだ!', hint: 'みずを いれすぎると…?' },
      { tag: 'mori', name: 'ぜんぶのせ カレー', line: 'やまもり! うれしすぎる〜!', hint: 'トッピングを たくさん のせると…?' },
      { tag: 'perfect', name: 'でんせつの カレー', line: 'おいしすぎて ちゅうに うきそう!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'choco', name: 'ひみつの チョコカレー', line: 'ふかい あじ! なにが はいってるの?', hint: 'ちゃいろい かくしあじを いれると…?' },
      { tag: 'normal', name: 'カレーライス', line: 'おいしい! おかわり したいな!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'soba', tip: 'つめたい みずで あらうと、つるつるに なるのだ!', name: '手打ちそば', song: 'wa', eat: 'slurp', min: '2分',
    steps: [
      { t: 'pour', say: 'そばこに みずを いれるのだ。てんせんで とめるのだ!', n: 'みずを いれる', ves: 'bowl', col: '#9fdcf0', alpha: .55, over: 'beta', back(lv) { fill(svg('M-230 200V90Q-140 40 -40 26Q80 20 230 100V200Z'), '#cdb692'); for (let i = 0; i < 40; i++) dot(-200 + hash(i) * 400, 80 + hash(i + 9) * 100, 4, '#8d6f48'); } },
      { t: 'stir', say: 'てで ぐるぐる こねるのだ!', n: 'こねる', tool: 'te', turns: 7, dough: 1, col: ['#cdb692', '#c2a67c'], spots: ['#a88a5e', '#b89a6c'], bowl: '#e8452c', fast: 22 },
      { t: 'roll', say: 'めんぼうで、たてと よこに のばすのだ!', n: 'のばす', col: '#c9b08a', spots: '#8d6f48' },
      { t: 'chop', say: 'かぞえたら、せんに あわせて トントン きるのだ!', n: 'きる', few: 'futo', items: [{ veg: 'soba', demo: 0, beats: 8, pat: [0, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5], bit: '#fff7e6' }] },
      { t: 'boil', say: 'あわが ふえたら タップで さしみず。ゆだったら うえに すくうのだ!', n: 'ゆでる' },
      { t: 'shake', say: 'つめたい みずで シャッシャッ! よこに ふるのだ!', n: 'みずで しめる', count: 9 },
      { t: 'pour', say: 'あつい つゆを そそぐのだ!', n: 'つゆを いれる', ves: 'don', col: '#8a4a1c', alpha: .72, hot: 1, over: 'umi', back(lv, d) { at(0, 84, () => { c.scale(1.05, .5); nestDraw(d, 168); }); } },
      { t: 'deco', say: 'すきな ぐを のせるのだ!', n: 'もりつける', r: 200, steam: 1, tools: [item('ebiten', 1.4), item('negi'), item('naruto'), item('onsen', 1.1), item('nori', 1.15), spr('shichimi', '#e2542c', 3, 34)] },
    ],
    draw(d, o = {}) {
      shadow(14, 20, 268, 262, .26); paint(blob(262, 262, 1, .005), '#3d6fb4', '#28508a', { lw: 7, d: 12 }); for (let i = 0; i < 16; i++) at(0, 0, () => curve('M226 -26Q250 0 226 26', 7, '#fff7e6'), i / 16 * TAU); paint(blob(212, 212, 2, .005), '#fff7e6', '#e0cfb4', { lw: 6, d: -8 }); const s = d.tags.has('umi') ? 208 : 196;
      if (o.empty) { fill(blob(120, 116, 2, .02), '#8a4a1c', .5); return; } fill(blob(s, s, 3, .006), '#8a4a1c'); fill(blob(s - 14, s - 14, 3, .006), '#a35d28'); c.save(); c.clip(blob(s, s, 3, .006)); nestDraw(d, 176); c.globalAlpha = .28; fill(blob(s, s, 3, .006), '#8a4a1c'); c.globalAlpha = .5; oval(-90, -110, 50, 14, '#fff', -.6); c.globalAlpha = 1; c.restore(); layer(d);
    },
    variants: [
      { tag: 'nobi', name: 'のびのび そば', line: 'ふにゃ〜ん… そばが おひるね してる', hint: 'ゆですぎると…?' },
      { tag: 'futo', name: 'うどんみたいな そば', line: 'ふっと〜い! これは もう うどん!', hint: 'すこししか きらないと…?' },
      { tag: 'umi', name: 'つゆの うみ そば', line: 'ざっぱ〜ん! つゆが たっぷり!', hint: 'つゆを いれすぎると…?' },
      { tag: 'mori', name: 'てんこもり そば', line: 'そばが みえな〜い! でも うれしい!', hint: 'ぐを たくさん のせると…?' },
      { tag: 'perfect', name: 'でんせつの 手打ちそば', line: 'ズズッ! つるつるで こしが ある!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: '手打ちそば', line: 'ずるずるっ! あったまる〜!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'hamburg', tip: 'まんなかを へこませると、なかまで やけやすいのだ!', name: 'ハンバーグ', song: 'yo', eat: 'munch', min: '1分半',
    steps: [
      { t: 'stir', say: 'おにくを ぎゅっぎゅっと こねるのだ!', n: 'こねる', tool: 'te', turns: 6, dough: 1, col: ['#ee9f8d', '#e58d7c'], spots: ['#fff0dc', '#ffe2b0', '#c9705f'], bowl: '#8fd0d6', fast: 22 },
      { t: 'pat', say: 'リズムに あわせて タップ! りょうてで パン、パンなのだ!', n: 'くうきを ぬく', count: 8 },
      { t: 'pan', say: 'きつねいろに なったら、うえに シュッと はらって かえすのだ!', n: 'りょうめんを やく', food: 'hamburg', raw: '#e58d7c', rate: .14 },
      { t: 'deco', say: 'ソースと つけあわせで しあげるのだ!', n: 'しあげる', steam: 1, sea: 4600, tools: [saus('demi', '#8a3d18', 36), saus('kechappu', '#e8331f', 18), item('tamago', 1.5), item('broccoli', 1.1), item('ninjin', 1.1), item('potato', 1.2)] },
    ],
    draw(d, o = {}) {
      plate(272, '#fff7e6'); if (o.empty) { curve('M-80 30Q0 70 90 10', 16, '#a55a2a'); return; } const v = Math.max(...(d.don || [.72, .72])), col = cook(v, '#e58d7c'), pet = d.tags.has('peta'); shadow(10, 24, 150, 122, .24);
      at(0, 10, () => { paint(blob(156, 124, 4, pet ? .13 : .035), col, mix(col, INK, .4), { lw: 7, d: 20 }); for (let i = 0; i < 20; i++) { const a = hash(i) * TAU, w = Math.sqrt(hash(i + 20)); oval(Math.cos(a) * w * 122, Math.sin(a) * w * 92 - 8, 10, 6, mix(col, INK, .22), a); } c.globalAlpha = .4; for (const s of [-66, 0, 66]) line([[s - 24, -72], [s + 24, 60]], 12, '#3b231b'); c.globalAlpha = .35; oval(-64, -62, 44, 13, '#fff', -.4); c.globalAlpha = 1; }); layer(d);
    },
    variants: [
      { tag: 'burnt', name: 'せきたん ハンバーグ', line: 'ガリガリ! きかんしゃが はしりそう!', hint: 'ずーっと やきつづけると…?' },
      { tag: 'peta', name: 'ぺちゃんこ ハンバーグ', line: 'ぺらぺら〜! かみひこうきみたい!', hint: 'パンパンを たくさん しっぱいすると…?' },
      { tag: 'mori', name: 'おこさま ランチの やま', line: 'わあい! ぜんぶ のってる!', hint: 'つけあわせを たくさん のせると…?' },
      { tag: 'sea', name: 'ソースの うみ ハンバーグ', line: 'とろとろ〜! パンも ほしい!', hint: 'ソースを たっぷり…?' },
      { tag: 'perfect', name: 'でんせつの にくじる ハンバーグ', line: 'じゅわ〜〜! にくじるの たき!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'ハンバーグ', line: 'ジューシー! おいしい!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'pizza', tip: 'ほんものの ピザがまは、1〜2ふんで やけるのだ!', name: 'ピザ', song: 'it', eat: 'munch', min: '1分半',
    steps: [
      { t: 'spin', say: 'きじを ぐるぐる まわして、おおきく するのだ!', n: 'のばす' },
      { t: 'deco', say: 'ソースを ぬって、すきなものを のせるのだ!', n: 'ぐを のせる', r: 196, sea: 9000, tools: [{ t: 'sauce', k: 'pizzasauce', col: '#dd3b22', w: 58 }, spr('kona', '#ffe58a', 3, 48), item('salami', 1.15), item('piman', 1.1), item('kinoko'), item('corn'), item('ebi')] },
      { t: 'oven', say: 'ゆびで まわして、まんべんなく やくのだ!', n: 'かまどで やく' },
      { t: 'slice', say: 'シャッと なぞって 3かい きるのだ!', n: 'きりわける' },
    ],
    draw(d, o = {}) {
      if (!o.inOven) { shadow(12, 18, 270, 266, .24); paint(blob(266, 266, 2, .01), '#e2b06a', '#b9813c', { lw: 7, d: 10 }); c.globalAlpha = .3; for (let i = -3; i < 4; i++) line([[-200, i * 60], [200, i * 60]], 4, '#8a5a24'); c.globalAlpha = 1; } if (o.empty) { for (let i = 0; i < 9; i++) dot(-90 + hash(i) * 180, -80 + hash(i + 7) * 160, 6, '#c98a4a'); return; }
      const v = d.bake, m = v ? v.reduce((a, b) => a + b, 0) / v.length : d.sample ? .7 : 0; at(0, 0, () => { paint(blob(222, 222, 3, .025, 10), cook(m, '#ffe9bf'), mix(cook(m, '#ffe9bf'), INK, .25), { lw: 7, d: 12 }); fill(blob(196, 196, 5, .025, 9), mix('#fff3d6', '#ecc27a', clamp(m))); }); layer(d);
      if (v) { for (let i = 0; i < v.length; i++) { const q = v[i]; if (q < .45) continue; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 214, i / 12 * TAU - .01, (i + 1) / 12 * TAU + .01); c.closePath(); c.globalAlpha = clamp((q - .45) * .22, 0, .12) + clamp((q - .95) * 1.7, 0, .78); c.fillStyle = q > .95 ? '#24140f' : '#c96a1e'; c.fill(); } c.globalAlpha = clamp(m * 1.2) * .8; for (let i = 0; i < 26; i++) { const a = hash(i) * TAU, r = hash(i + 5) * 170 + (i % 3 ? 0 : 34); dot(Math.cos(a) * r, Math.sin(a) * r, 3 + hash(i) * 6, i % 2 ? '#a8551c' : '#fff0b4'); } c.globalAlpha = 1; }
      if (d.tags.has('ana')) at(50, -30, () => paint(blob(32, 26, 4, .15), '#e2b06a', 0, { lw: 5 }));
      if (d.cuts) for (const [a, off] of d.cuts) at(-Math.sin(a) * off, Math.cos(a) * off, () => { const w = Math.sqrt(226 * 226 - off * off); line([[-w, 0], [w, 0]], 13, INK); line([[-w, 0], [w, 0]], 7, '#d9a25a'); }, a);
    },
    variants: [
      { tag: 'burnt', name: 'マンホール ピザ', line: 'カッチカチ! みちに おちてそう!', hint: 'かまどに いれっぱなしだと…?' },
      { tag: 'ana', name: 'あなあき ピザ', line: 'あなから むこうが みえるよ〜!', hint: 'ものすごい はやさで まわすと…?' },
      { tag: 'mura', name: 'はんぶん よる ピザ', line: 'こっちは ひる、こっちは よる!', hint: 'かまどで まわさずに いると…?' },
      { tag: 'mori', name: 'ぜんぶのせ ピザ', line: 'おもい! かたてじゃ もてない!', hint: 'ぐを たくさん のせると…?' },
      { tag: 'perfect', name: 'でんせつの かまやき ピザ', line: 'ボーノ! チーズが びよ〜ん!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'ピザ', line: 'アツアツ! おいしい!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'omu', name: 'オムライス', song: 'yo', eat: 'munch', min: '1分半', tip: 'たまごは つよすぎない ひで やくと、ふわふわなのだ!',
    steps: [
      { t: 'chop', say: 'おてほんを きいて、おなじ リズムで きるのだ!', n: 'ぐを きる', few: 'goro', items: [{ veg: 'ham', pat: [0, 1, 2, 2.5, 3], bit: '#f7a3a0' }, { veg: 'tama', pat: [0, .5, 1, 2, 3], bit: '#fff3d6' }] },
      { t: 'stir', say: 'ケチャップで ごはんを いためるのだ!', n: 'いためる', tool: 'hera', turns: 6, pan: 1, col: ['#3a464c', '#a8482a'], bits: [['rice', 80], ['ham', 8], ['tama', 7]] },
      { t: 'egg', say: 'たまごを コンコン わるのだ!', n: 'たまごを わる', bowl: 1 },
      { t: 'stir', say: 'たまごを シャカシャカ とくのだ!', n: 'たまごを とく', tool: 'whisk', turns: 5, col: ['#ffe9a0', '#ffd24a'], marble: '#ffa82e', bowl: '#8fd0d6' },
      { t: 'pan', say: 'かたまったら、うえに シュッと はらって ごはんに のせるのだ!', n: 'たまごを やく', food: 'omelet', once: 1, raw: '#ffe27a', rate: .13 },
      { t: 'open', say: 'まんなかを シャッと なぞって、ひらくのだ!', n: 'ひらく' },
      { t: 'deco', say: 'ケチャップで すきな えを かくのだ!', n: 'かざる', steam: 1, sea: 4200, tools: [saus('kechappu', '#e8331f', 18), saus('demi', '#8a3d18', 34), item('mame'), item('broccoli', 1.1), item('tomato', 1.1), item('ninjin', 1.05)] },
    ],
    draw(d, o = {}) {
      plate(272, '#e8f3f5'); if (o.empty) { curve('M-80 30Q0 60 80 10', 14, '#e8331f'); return; } const e = d.egg ? eggCol(d.don ? d.don[1] : .65) : 0, op = d.open || 0;
      at(0, 8, () => { shadow(10, 26, 196, 124, .2); paint(blob(188, 116, 4, .03), '#e8743a', '#b8481e', { lw: 6, d: 16 }); for (let i = 0; i < 90; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + 90)); oval(Math.cos(a) * r * 168, Math.sin(a) * r * 98, 9, 5, i % 3 ? '#f59a5c' : '#c9551f', hash(i) * 3); } });
      if (d.egg) { if (op < 1) at(0, -6, () => { paint(blob(172 + op * 30, 88 + op * 40, 5, .02), e, mix(e, '#8a4d1f', .4), { lw: 6, d: 16 }); c.globalAlpha = .55; oval(-60, -44, 52, 12, '#fff6c2', -.2); c.globalAlpha = 1; });
        if (op) at(0, 4, () => { paint(blob(206, 60 + 86 * op, 7, .045, 11), mix(e, '#fff0a0', .12), mix(e, '#8a4d1f', .32), { lw: 6, d: 12 }); for (let i = 0; i < 26; i++) { const a = hash(i * 3) * TAU, r = Math.sqrt(hash(i + 31)); at(Math.cos(a) * r * 158, Math.sin(a) * r * 100 * op, () => { c.globalAlpha = .8; fill(blob(34 + hash(i) * 22, 20 + hash(i) * 10, i % 7, .12), mix(e, i % 3 ? '#fff3a8' : '#ffb52b', .5)); c.globalAlpha = .6; oval(-6, -5, 9, 3.5, '#fffbe0'); c.globalAlpha = 1; }, a); } }); }
      layer(d);
    },
    variants: [
      { tag: 'burnt', name: 'かいじゅうの たまご オムライス', line: 'ゴツゴツ! かいじゅうが うまれそう!', hint: 'たまごを ずーっと やくと…?' },
      { tag: 'mori', name: 'おまつり オムライス', line: 'すごい! おまつり みたい!', hint: 'かざりを たくさん のせると…?' },
      { tag: 'sea', name: 'ケチャップの うみ オムライス', line: 'まっかっか! おくちも まっか!', hint: 'ケチャップを たっぷり…?' },
      { tag: 'toro', name: 'トロトロ オムライス', line: 'トロットロ! スプーンが とまらない!', hint: 'たまごを ほしの すこし まえで あげると…?' },
      { tag: 'perfect', name: 'でんせつの ふわとろ オムライス', line: 'ふわとろ〜! ほっぺが おちた!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'オムライス', line: 'たまごが やさしい あじ!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'onigiri', cold: 1, name: 'おにぎり', song: 'wa', eat: 'munch', min: '1分', tip: 'てを みずで ぬらして にぎると、くっつかないのだ!',
    steps: [
      { t: 'choose', key: 'fill', sec: 1, n: 'なかみを いれる', say: 'なかみを ひとつ えらぶのだ!', choice: [{ k: 'ume', say: 'すっぱい!' }, { k: 'sake', say: 'さけ!' }, { k: 'ebiten', tag: 'tenmusu', say: 'えびてん!' }, { k: 'ichigo', tag: 'ichigo', say: 'いちご!?' }], scene(d, t, p, o) { plate(236, '#3d6fb4'); paint(blob(178, 170, 4, .04), '#ffffff', '#e1e0d8', { lw: 7, d: 14 }); grains(160, 152, 90); oval(0, 0, 66, 54, '#d9d8d0'); if (o) at(0, 0, () => ITEM[o.k](), 0, 1.5); if (p > .25) at(0, 0, () => { paint(blob(150, 142, 6, .05), '#ffffff', '#e1e0d8', { lw: 7, d: 12 }); grains(132, 124, 60, 7); }, 0, easeBack(clamp((p - .25) * 1.6))); } },
      { t: 'nigiru', n: 'にぎる', say: 'おして、みどりの ところで はなすのだ。ぎゅっ、ぎゅっ!' },
      { t: 'deco', n: 'かおを つくる', say: 'のりや ぐで、すきな かおを つくるのだ!', r: 190, tools: [item('obi', 1), item('me'), item('kuchi'), item('hoppe'), item('ume', .8), spr('goma', '#3a3230', 3, 40)] },
    ],
    draw(d, o = {}) { plate(268, '#3d6fb4'); if (o.empty) { for (let i = 0; i < 6; i++) oval(-60 + hash(i) * 120, -30 + hash(i + 4) * 80, 9, 5, '#ffffff', i); return; } shadow(10, 26, 176, 168, .22); at(0, 14, () => onigiri(d.tags.has('gyu') ? 138 : 172, 1)); if (d.fill === 'ebiten') at(0, -168, () => { paint(svg('M-14 20L-34 -34L0 -22L34 -34L14 20Z'), '#f2583c', '#c93a24', { lw: 5 }); }); layer(d); },
    sample(d, h) { h.it('obi', 0, 118, 1); h.it('me', -48, -6, 1); h.it('me', 48, -6, 1); h.it('hoppe', -86, 34, .9); h.it('hoppe', 86, 34, .9); h.it('kuchi', 0, 22, .7); },
    variants: [
      { tag: 'gyu', name: 'カチカチ ストーン おにぎり', line: 'ゴリッ! はが かけちゃいそう!', hint: 'つよく にぎりすぎると…?' },
      { tag: 'mori', name: 'おばけやしき おにぎり', line: 'めが いっぱい! こっちを みてる〜!', hint: 'かおの パーツを たくさん のせると…?' },
      { tag: 'tenmusu', name: 'てんむす', line: 'しっぽが ぴょこん! えびが はいってた!', hint: 'しっぽの ある なかみを いれると…?' },
      { tag: 'ichigo', name: 'いちごだいふく おにぎり', line: 'あまずっぱ〜い! おやつかな?', hint: 'あかくて あまい なかみを いれると…?' },
      { tag: 'perfect', name: 'でんせつの おにぎり', line: 'ふんわり ほろほろ! せかいいち!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'おにぎり', line: 'おいしい! えんそくに いきたいな!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'ramen', name: 'ラーメン', song: 'cn', eat: 'slurp', min: '2分', men: '#f7d774', tip: 'おゆを しっかり きると、スープが うすまらないのだ!',
    steps: [
      { t: 'chop', n: 'ぐを きる', say: 'おてほんを きいて、おなじ リズムで きるのだ!', few: 'goro', items: [{ veg: 'naganegi', pat: [0, .5, 1, 1.5, 2, 2.5, 3], bit: '#b9e07a' }, { veg: 'narutobo', pat: [0, 1, 1.5, 2, 3], bit: '#ffffff' }] },
      { t: 'boil', n: 'めんを ゆでる', say: 'あわが ふえたら タップで さしみず。ゆだったら うえに すくうのだ!' },
      { t: 'yukiri', n: 'ゆを きる', say: 'したへ いきおいよく、チャッ、チャッと ゆを きるのだ!' },
      { t: 'choose', key: 'soupk', pour: 1, sec: 1.5, ty: -40, n: 'スープを いれる', say: 'スープを ひとつ えらぶのだ!', choice: [{ k: 'shoyu', col: '#9a5524', say: 'しょうゆ!' }, { k: 'misos', col: '#d59a45', say: 'みそ!' }, { k: 'shios', col: '#f0dc9c', say: 'しお!' }, { k: 'karas', col: '#d8301c', tag: 'spicy', say: 'げきから!!' }], scene(d, t, p, o) { ramenBowl(); c.save(); c.clip(blob(204, 204, 3, .006)); fill(blob(204, 204, 3, .006), '#fff7e6'); if (o) { c.globalAlpha = .95; dot(0, 0, 206 * easeOut(p), o.col); c.globalAlpha = 1; for (let i = 0; i < 9; i++) dot(Math.cos(i * 2.4) * 130 * p, Math.sin(i * 2.4) * 130 * p, 10 + i, mix(o.col, '#fff2b8', .45)); } at(0, 0, () => nestDraw(d, 168)); c.restore(); if (o && p < .8) line([[60, -300], [14, -20]], 26, o.col); } },
      { t: 'deco', n: 'もりつける', say: 'すきな ぐを のせるのだ!', r: 206, steam: 1, tools: [item('chashu', 1.25), item('negi'), item('naruto', 1.05), item('menma', 1.1), item('tamago', 1.1), item('nori', 1.2), item('corn')] },
    ],
    draw(d, o = {}) { ramenBowl(); if (o.empty) { fill(blob(200, 200, 3, .006), '#fff7e6'); fill(blob(110, 104, 2, .02), d.soup || '#9a5524', .6); return; } const s = d.soup || '#9a5524'; c.save(); c.clip(blob(204, 204, 3, .006)); fill(blob(204, 204, 3, .006), s); at(0, 0, () => nestDraw(d, 172)); fill(blob(204, 204, 3, .006), s, .3); for (let i = 0; i < 16; i++) { const a = hash(i) * TAU, r = 60 + hash(i + 3) * 130; c.globalAlpha = .5; dot(Math.cos(a) * r, Math.sin(a) * r, 6 + hash(i + 8) * 10, mix(s, '#fff2b8', .55)); c.globalAlpha = 1; } c.restore(); layer(d); },
    sample(d, h) { h.it('nori', 120, -110, 1.4, .3); h.it('chashu', -60, 30, 1.6); h.it('chashu', 10, 80, 1.6); h.it('naruto', 90, 30, 1.3); h.it('tamago', -40, -90, 1.3, .3); h.it('negi', 40, -50, 1.3); },
    variants: [
      { tag: 'nobi', name: 'のびのび ラーメン', line: 'にゅる〜ん… めんが スープを のんじゃった!', hint: 'ゆですぎると…?' },
      { tag: 'spicy', name: 'かざん ラーメン', line: 'か、かざんが ばくはつしたーー!', hint: 'まっかな スープを えらぶと…?', mood: 'fire' },
      { tag: 'goro', name: 'まるごと ねぎ ラーメン', line: 'ねぎが まるたみたい! ガブッ!', hint: 'ねぎを すこししか きらないと…?' },
      { tag: 'mori', name: 'マウンテン ラーメン', line: 'てっぺんが みえない! とざんかいし!', hint: 'ぐを たくさん のせると…?' },
      { tag: 'perfect', name: 'でんせつの ラーメン', line: 'ズズ〜ッ! スープまで ぜんぶ のんじゃう!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'ラーメン', line: 'ずるずる! からだが ぽっかぽか!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'gyoza', name: 'ぎょうざ', song: 'cn', eat: 'munch', min: '1分半', tip: 'みずを いれて ふたを すると、なかまで ふっくら むせるのだ!',
    steps: [
      { t: 'chop', n: 'キャベツを きる', say: 'おてほんを きいて、おなじ リズムで きるのだ!', few: 'goro', items: [{ veg: 'cabbage', pat: [0, .5, 1, 1.5, 2, 2.5, 3], bit: '#b9e08a' }] },
      { t: 'stir', n: 'あんを こねる', say: 'おにくを ぎゅっぎゅっと こねるのだ!', tool: 'te', turns: 5, dough: 1, col: ['#ee9f8d', '#e58d7c'], spots: ['#8cc152', '#b9e07a', '#fff0dc'], bowl: '#ffd24a', fast: 22 },
      { t: 'hida', n: 'つつむ', say: 'あかい てんを なぞって、ひだを つけるのだ!' },
      { t: 'gyoyaki', n: 'むしやきに する', say: 'きつねいろに なったら、タップで みずを いれるのだ!' },
      { t: 'deco', n: 'しあげる', say: 'ソースを かけて しあげるのだ!', steam: 1, sea: 3000, tools: [saus('shoyu', '#5a2c15', 22), saus('rayu', '#e8501f', 14), item('negi'), item('tougarashi', .8), item('tomato'), spr('goma', '#3a3230', 3, 44)] },
    ],
    draw(d, o = {}) { plate(272, '#fffaf0'); c.globalAlpha = .8; c.beginPath(); c.arc(0, 0, 240, 0, TAU); c.setLineDash([26, 14]); c.lineWidth = 12; c.strokeStyle = '#e8452c'; c.stroke(); c.setLineDash([]); c.globalAlpha = 1; if (o.empty) { curve('M-60 30Q0 50 60 20', 12, '#5a2c15'); return; } const v = d.don ? d.don[0] : .7, pk = d.tags.has('panku'); for (let i = 0; i < 5; i++) at((i - 2) * 80, 0, () => { shadow(10, 8, 76, 40, .2); if (pk) at(20, -34, () => paint(blob(36, 24, i, .14, 7), '#e58d7c', '#bf5f50', { lw: 4, d: 6 })); gyoza('#f7e6bd', pk ? 2 : 7, cook(v)); }, Math.PI / 2, 1.5, 1.25); layer(d); },
    sample(d, h) { h.it('negi', 0, 0, 1.2); h.it('negi', -90, 60, 1); h.sp('goma', 40, 170, 80); },
    variants: [
      { tag: 'burnt', name: 'くろヒョウ ぎょうざ', line: 'ガリガリッ! まっくろで つよそう!', hint: 'みずを いれずに やきつづけると…?' },
      { tag: 'panku', name: 'パンク ぎょうざ', line: 'なかみが とびだした! びっくりばこ!', hint: 'ひだを つけわすれると…?' },
      { tag: 'goro', name: 'まるごと キャベツ ぎょうざ', line: 'シャキーン! キャベツが まるごと!', hint: 'キャベツを すこししか きらないと…?' },
      { tag: 'mori', name: 'おまつり ぎょうざ', line: 'にぎやか! ぎょうざの パレードだ!', hint: 'トッピングを たくさん のせると…?' },
      { tag: 'sea', name: 'タレの うみ ぎょうざ', line: 'ちゃぷちゃぷ! ぎょうざが およいでる!', hint: 'ソースを たっぷり…?' },
      { tag: 'perfect', name: 'でんせつの はねつき ぎょうざ', line: 'パリッ! ジュワッ! とまらない〜!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'ぎょうざ', line: 'パリパリ! ごはんが ほしい!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'crepe', cold: 1, name: 'クレープ', song: 'it', eat: 'munch', min: '1分半', side: 1, tip: 'きじを すこし やすませると、やぶれにくく なるのだ!',
    steps: [
      { t: 'egg', n: 'たまごを わる', say: 'たまごを コンコン わるのだ!' },
      { t: 'stir', n: 'まぜる', say: 'ぐるぐる まぜるのだ!', tool: 'whisk', turns: 6, col: ['#fff3cf', '#fbe6b0'], marble: '#ffc94a' },
      { t: 'spread', n: 'うすく のばす', say: 'ぐるぐる まわして、うすーく のばすのだ!' },
      { t: 'pan', n: 'やく', say: 'きつねいろに なったら、うえに シュッと はらうのだ!', food: 'crepe', once: 1, raw: '#fbe6b0', rate: .17 },
      { t: 'deco', n: 'のせる', say: 'クリームや くだものを のせるのだ!', r: 206, sea: 4600, tools: [saus('creams', '#fffdf2', 40), saus('chocos', '#5a2c15', 18), item('ichigo', 1.1), item('banana', 1.1), item('blueberry', 1.05), item('ice', 1.2)] },
      { t: 'maki', n: 'まく', say: 'シュッと はらって、パタンと たたむのだ!' },
    ],
    draw(d, o = {}) { if (o.empty) { paint(svg('M0 180L-128 -72L-60 -48L0 -70L60 -48L128 -72Z'), '#fffaf0', '#e8d9c4', { lw: 7 }); return; } if (d.fold === 3) return crepeCone(d); shadow(10, 14, 216, 214, .2); const v = d.don ? d.don[1] : .6, col = cook(v * .8, '#fbe6b0'); paint(blob(214, 214, 5, .03, 11), col, mix(col, INK, .22), { lw: 6, d: 7 }); c.globalAlpha = .3; for (let i = 0; i < 18; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + 6)) * 190; oval(Math.cos(a) * r, Math.sin(a) * r, 13, 8, '#a86a24', i); } c.globalAlpha = 1; if (d.tags.has('ana')) [[60, -50, 1], [-70, 40, .8], [20, 90, .6]].forEach(([x, y, k], i) => at(x, y, () => paint(blob(28 * k, 22 * k, i, .15), '#d79a4e', 0, { lw: 4 }))); layer(d); },
    sample(d, h) { d.fold = 3; sauce({ w: 46, col: '#fffdf2', pts: [[-160, 0], [-60, -70], [40, 10], [150, -60]] }); h.it('ichigo', -110, -50, 1.7); h.it('banana', 0, -90, 1.6); h.it('ichigo', 100, -40, 1.7); h.it('blueberry', 20, 10, 1.4); },
    variants: [
      { tag: 'burnt', name: 'まじょの マント クレープ', line: 'まっくろ! まほうが つかえそう!', hint: 'ずーっと やきつづけると…?' },
      { tag: 'ana', name: 'あみあみ クレープ', line: 'あなから クリームが こんにちは!', hint: 'ものすごい はやさで のばすと…?' },
      { tag: 'mori', name: 'はなたば クレープ', line: 'わあっ! おはなの ブーケみたい!', hint: 'トッピングを たくさん のせると…?' },
      { tag: 'sea', name: 'クリーム なだれ クレープ', line: 'もふっ! はなに クリームが ついちゃった!', hint: 'クリームを たっぷり…?' },
      { tag: 'perfect', name: 'でんせつの クレープ', line: 'もちもち ふわ〜っ! パリに きたみたい!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'クレープ', line: 'あま〜い! しあわせ〜!', hint: 'ふつうに つくってみよう' },
    ],
  },
  {
    id: 'parfait', cold: 1, name: 'パフェ', song: 'yo', eat: 'munch', min: '1分', side: 1, tip: 'したから じゅんばんに かさねると、しましまが きれいなのだ!',
    steps: [
      { t: 'layers', n: 'かさねる', say: 'すきなものを よっつ かさねるのだ!' },
      { t: 'swirl', n: 'クリームを まく', say: 'おしたまま ぐるぐる まわして、ソフトクリームを まくのだ!' },
      { t: 'deco', n: 'かざる', say: 'すきなものを のせるのだ!', r: 290, sea: 3000, tools: [item('cherry', 1.05), item('ichigo'), item('banana'), item('pocky', 1.15), item('waffle', 1.1), item('mint'), saus('chocos', '#5a2c15', 16)] },
    ],
    draw(d, o = {}) { const k = parfK(d), h = ((d.rings || []).length + (d.tip ? 1.4 : 0)) * 32; at(0, 268 - 254 * k, () => parfait(d, o), 0, k); if (!o.empty) layer(d); },
    sample(d, h) { d.layers = ['flakeb', 'ice', 'ichigos', 'jelly']; d.rings = [[0], [2], [0], [-2], [1]]; d.tip = 1; h.it('ichigo', -70, -110, 1.1); h.it('pocky', 84, -160, 1.3); h.it('cherry', 6, -226, 1.1); h.it('mint', 40, -96, .9); },
    variants: [
      { tag: 'tower', name: 'うちゅうタワー パフェ', line: 'たか〜い! うちゅうまで とどいてる!', hint: 'ソフトクリームを 10だん まくと…?' },
      { tag: 'naname', name: 'ピサの しゃとう パフェ', line: 'わわわっ! たおれる〜! ぱくっ!', hint: 'はしっこの ほうで まわすと…?' },
      { tag: 'onaji', name: 'おなじ あじ パフェ', line: 'うえも したも ぜんぶ おなじ! だいすき!', hint: 'おなじものを よっつ かさねると…?' },
      { tag: 'mori', name: 'おうさま パフェ', line: 'キラキラ! おうさまに なった きぶん!', hint: 'かざりを たくさん のせると…?' },
      { tag: 'sea', name: 'チョコの たき パフェ', line: 'とろ〜り! チョコの シャワーだ!', hint: 'チョコを たっぷり…?' },
      { tag: 'perfect', name: 'でんせつの パフェ', line: 'ひんやり とろける! ゆめの あじ!', hint: 'ぜんぶ じょうずに できると…!' },
      { tag: 'normal', name: 'パフェ', line: 'つめた〜い! おいし〜い!', hint: 'ふつうに つくってみよう' },
    ],
  },
];
const ramenBowl = () => { shadow(14, 20, 268, 262, .26); paint(blob(262, 262, 1, .005), '#e8452c', '#b52e1b', { lw: 7, d: 12 }); for (let i = 0; i < 12; i++) at(0, 0, () => curve('M226 -34H246V-8H232V-22M226 34V14', 6, '#ffe04a'), i / 12 * TAU); paint(blob(212, 212, 2, .005), '#fff7e6', '#e0cfb4', { lw: 6, d: -8 }); };
const REC = Object.fromEntries(RECIPES.map(r => [r.id, r]));
/* コインで もらえる とくべつ トッピング(どの料理にも つかえる) */
const SPECIAL = [
  { k: 'hoshi', name: 'ほしチーズ', price: 60, t: 'item', s: 1.05 },
  { k: 'nijiiro', name: 'にじいろ スプレー', price: 80, t: 'sprinkle', col: '#ff7ab0', n: 3, spread: 46 },
  { k: 'heart', name: 'ハートの かまぼこ', price: 100, t: 'item', s: 1.05 },
  { k: 'hata', name: 'おこさま はた', price: 130, t: 'item', s: 1.3 },
  { k: 'kinpaku', name: 'きんぱく', price: 180, t: 'sprinkle', col: '#ffd24a', n: 1, spread: 46 },
  { k: 'hanabi', name: 'はなび', price: 240, t: 'item', s: 1.35 },
];
const eggCol = v => ramp([[0, '#ffe27a'], [.5, '#ffd53e'], [.85, '#f2b233'], [1.02, '#a8642a'], [1.25, '#3b231b'], [9, '#2b1a16']], v);
const newDish = id => ({ id, rec: REC[id], tags: new Set(), scores: [], t0: performance.now() });

/* メニューや注文に出す見本の絵 */
const sampleImg = {};
function sample(id) {
  if (sampleImg[id]) return sampleImg[id]; const r = REC[id], d = newDish(id), keep = pick2; d.sample = 1; pick2 = a => a[(d.q = (d.q || 0) + 1) % a.length]; newLayer(d);
  const zig = (k, col, w, x0, x1, y, h, n) => sauce({ w, col, pts: Array.from({ length: n * 6 + 1 }, (_, i) => [lerp(x0, x1, i / (n * 6)), y + Math.sin(i / 6 * Math.PI) * h]) }), it = (k, x, y, s = 1, a = 0) => at(x, y, () => ITEM[k](), a, s), sp = (k, n, rx, ry, f = 1) => { for (let i = 0; i < n; i++) at((hash(i * 3) - .5) * 2 * rx, (hash(i * 7 + 1) - .5) * 2 * ry, () => flake(k, f), hash(i) * 6); };
  onLayer(d, () => ({
    hotcake() { sauce({ w: 60, col: '#c9741a', pts: [[-70, -20], [-10, -60], [60, -20], [40, 50], [-40, 46], [-60, 0], [0, 0]] }); it('butter', 0, -10, 1.5, .2); it('ichigo', 92, 70, 1.1); it('ichigo', -100, 64, 1.1); },
    tako() { zig('s', '#6b2f14', 30, -200, 200, 0, 62, 9); zig('m', '#fff3c4', 12, -200, 200, 0, 70, 13); sp('aonori', 60, 210, 80); sp('katsuo', 16, 200, 70, 1.4); },
    curry() { sauce({ w: 110, col: '#b8691f', pts: [[110, -110], [150, -20], [120, 90], [60, 60], [90, -60], [20, 110], [150, 30]] });[['ninjin', 100, -80], ['jaga', 150, 10], ['niku', 70, 40], ['ninjin', 90, 110], ['jaga', 40, 90], ['niku', 140, -50]].forEach(([k, x, y], i) => at(x, y, () => bit(k), i, 1.1)); it('fukujin', -120, 90, 1.1); },
    soba() { it('ebiten', -20, 40, 1.7, -.3); it('naruto', 90, -60, 1.2); it('negi', -80, -80, 1.2); it('nori', 10, -120, 1.2, .2); },
    hamburg() { sauce({ w: 70, col: '#8a3d18', pts: [[-90, -10], [-20, -50], [70, -20], [40, 40], [-60, 40], [0, 0]] }); it('tamago', 0, -4, 1.9); it('broccoli', -160, -120, 1.3); it('ninjin', 160, -110, 1.3); it('potato', 170, 90, 1.4); },
    omu() { sauce({ w: 26, col: '#e8331f', pts: Array.from({ length: 43 }, (_, i) => [-150 + i * 7.1, 4 + Math.sin(i / 6 * Math.PI) * 62]) }); it('broccoli', -196, -110, 1.2); it('tomato', 200, -96, 1.2); },
    pizza() { sauce({ w: 90, col: '#dd3b22', pts: Array.from({ length: 40 }, (_, i) => [Math.cos(i * .5) * (30 + i * 3), Math.sin(i * .5) * (30 + i * 3)]) }); sp('kona', 90, 130, 130, 1.1);[[-90, -60], [60, -100], [110, 40], [-20, 90], [-110, 60], [10, -10]].forEach(([x, y], i) => it(i % 3 ? 'salami' : 'piman', x, y, 1.25)); sp('kona', 26, 130, 130); },
  }[id] || (() => r.sample && r.sample(d, { it, sp, zig })))());
  if (id === 'omu') { d.egg = d.open = 1; } if (id === 'pizza') { d.bake = new Float32Array(12).fill(.68); }
  const im = sheet(600, 600, .8, () => r.draw(d)); pick2 = keep; return sampleImg[id] = im;
}
