// つくえと かべの 小物たち（元の画像の位置・色・大きさに合わせる）
import { THREE, scene, M, T, mat, rawMat, glow, box, cyl, ball, plane, tube, group, bake, keep, mesh, canvasTex, text, rr, sketch, V3, patch, U, rnd, FONT, save, lerp } from './core.js';
import { C, WIN, blob, surf, wallShade } from './room.js';
const TOP = C.top;
export const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; };
/* 金色の数字（7本の棒でできている） */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
export function digit(n, h = .07, m = M.gold) {
  const w = h * .52, t = h * .15, g = group(), s = String(SEG[n]), H = (y) => g.add(box(w, t, t * 1.1, m, 0, y, 0, { r: t * .3, seg: 2 })), V = (x, y) => g.add(box(t, h / 2, t * 1.1, m, x, y, 0, { r: t * .3, seg: 2 })), X = w / 2 - t / 2;
  if (s.includes('a')) H(h - t / 2); if (s.includes('g')) H(h / 2); if (s.includes('d')) H(t / 2); if (s.includes('b')) V(X, h * .74); if (s.includes('c')) V(X, h * .26); if (s.includes('f')) V(-X, h * .74); if (s.includes('e')) V(-X, h * .26); return bake(g);
}
/* クリーパーの ドット柄＆かお */
const CNOISE = [
  1, 3, 2, 0, 4, 2, 3, 1,
  3, 0, 4, 2, 1, 3, 0, 4,
  2, 3, 1, 4, 2, 0, 3, 2,
  4, 1, 2, 3, 0, 4, 1, 3,
  0, 4, 1, 2, 3, 1, 4, 0,
  2, 1, 4, 0, 2, 3, 2, 4,
  3, 2, 0, 3, 4, 1, 0, 2,
  1, 4, 2, 1, 0, 3, 4, 1,
];
function drawCreeperSkin(g, w, h, pal) {
  const cw = w / 8, ch = h / 8;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    g.fillStyle = pal[CNOISE[r * 8 + c]];
    g.fillRect(Math.floor(c * cw), Math.floor(r * ch), Math.ceil(cw), Math.ceil(ch));
  }
}
export const FACES = ['クリーパー', 'びっくり', 'ねむい', 'ウインク', 'わはは', 'おこ', 'きらきら', 'ぺろり', 'うるうる', 'サングラス', 'シューッ…', 'ハート'];
export function drawFace(g, w, h, id = 0, bg) {
  if (bg !== false) { g.clearRect(0, 0, w, h); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } }
  const cw = w / 8, ch = h / 8, K = '#101410', K2 = '#202b20';
  const px = (x, y, pw = 1, ph = 1, col = K) => { g.fillStyle = col; g.fillRect(Math.round(x * cw), Math.round(y * ch), Math.round(pw * cw), Math.round(ph * ch)); };
  const p16 = (x, y, pw = 1, ph = 1, col = K) => { g.fillStyle = col; g.fillRect(Math.round(x * w / 16), Math.round(y * h / 16), Math.round(pw * w / 16), Math.round(ph * h / 16)); };
  const mouth = () => { px(3, 4, 2, 1); px(2, 5, 4, 2); px(2, 7, 1, 1); px(5, 7, 1, 1); px(3, 5, 2, 1, K2); };
  switch (id) {
    case 1: // びっくり
      px(1, 1, 2, 3, '#fff'); px(5, 1, 2, 3, '#fff'); px(1.5, 2, 1, 1); px(5.5, 2, 1, 1);
      px(3, 5, 2, 2); px(3.5, 5.5, 1, 1, '#5a1620'); break;
    case 2: // ねむい
      px(1, 3, 2, .7); px(5, 3, 2, .7); px(3, 5, 2, 1); px(2, 6, 4, 1);
      p16(12, 1, 3, 1, '#1a381d'); p16(13, 2, 1, 1, '#1a381d'); p16(12, 3, 3, 1, '#1a381d'); break;
    case 3: // ウインク
      px(1, 2, 2, 2); px(5, 2.7, 2, .8); mouth(); break;
    case 4: // わはは
      px(1, 2, 2, 1); px(5, 2, 2, 1); px(2, 5, 4, 1); px(3, 6, 2, 1); px(3, 5, 2, 1, '#8c1d2c'); break;
    case 5: // おこ
      px(1, 1.5, 1, 1); px(2, 2, 1, 1); px(6, 1.5, 1, 1); px(5, 2, 1, 1);
      px(1, 2.5, 2, 1.5); px(5, 2.5, 2, 1.5); px(1.5, 3, 1, .6, '#ff3a2a'); px(5.5, 3, 1, .6, '#ff3a2a'); mouth(); break;
    case 6: // きらきら
      for (const ex of [2, 10]) { p16(ex + 1, 3, 2, 6, '#ffe040'); p16(ex, 5, 4, 2, '#ffe040'); p16(ex + 1, 5, 2, 2, '#fff9c0'); }
      px(3, 5, 2, 1); px(2, 6, 4, 1); break;
    case 7: // ぺろり
      px(1, 2, 2, 2); px(5, 2, 2, 2); px(2, 5, 4, 1.5); px(4, 6, 1.5, 1.5, '#ff6b82'); break;
    case 8: // うるうる
      px(1, 2, 2, 2); px(5, 2, 2, 2); p16(3, 5, 1, 1, '#fff'); p16(11, 5, 1, 1, '#fff');
      p16(2, 8, 2, 3, '#7ad0ff'); p16(12, 8, 2, 3, '#7ad0ff'); mouth(); break;
    case 9: // サングラス
      px(0, 2, 8, .7); px(1, 2, 2.5, 2); px(4.5, 2, 2.5, 2); p16(3, 5, 1, 1, '#8fd8ff'); p16(10, 5, 1, 1, '#8fd8ff');
      px(3, 5, 2, 1); px(5, 4.5, 1, 1); break;
    case 10: // シューッ…（帯電・爆発寸前！）
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 0, w, h);
      px(1, 2, 2, 2); px(5, 2, 2, 2); mouth(); break;
    case 11: // ハート
      for (const ex of [1, 9]) { p16(ex + 1, 4, 2, 1, '#ff4575'); p16(ex + 4, 4, 2, 1, '#ff4575'); p16(ex, 5, 7, 2, '#ff4575'); p16(ex + 1, 7, 5, 1, '#ff4575'); p16(ex + 2, 8, 3, 1, '#ff4575'); p16(ex + 3, 9, 1, 1, '#ff4575'); }
      mouth(); break;
    default: // クラシック クリーパーのかお
      px(1, 2, 2, 2); px(5, 2, 2, 2); mouth();
  }
}
/* ===== 九九ひょう ===== */
export function drawTable(g, W, H, a0, a1, title, hot) {
  g.fillStyle = '#f3e8d2'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(160,110,60,.07)'; for (let i = 0; i < 60; i++) g.fillRect(Math.sin(i * 91) * W / 2 + W / 2, 0, 2, H);
  text(g, title, W / 2, H * .085, H * .105, '#20150e'); const n = a1 - a0 + 2, x0 = W * .055, y0 = H * .165, cw = (W - x0 * 2) / 10, ch = (H * .97 - y0) / n;
  for (let r = 0; r < n; r++)for (let c = 0; c < 10; c++) { const x = x0 + c * cw, y = y0 + r * ch, head = !r || !c; g.fillStyle = hot === a0 + r - 1 && r ? '#ffe07a' : head ? '#ead8b4' : '#f8f0de'; g.fillRect(x, y, cw, ch); g.strokeStyle = '#6d5238'; g.lineWidth = H * .0028; g.strokeRect(x, y, cw, ch); const v = !r && !c ? '×' : !r ? c : !c ? a0 + r - 1 : (a0 + r - 1) * c; text(g, v, x + cw / 2, y + ch * .54, ch * .66, head ? '#8f2418' : '#20150e'); }
}
function board(id, x, y, a0, a1, title, rect) {
  const w = .612, h = .462, g = group(); const t = canvasTex(1024, 768, (q, W, H) => drawTable(q, W, H, a0, a1, title));
  for (const s of [1, -1]) g.add(box(w, .022, .024, M.trim, 0, s * (h / 2 - .011), .012, { r: .004 }), box(.022, h - .044, .024, M.trim, s * (w / 2 - .011), 0, .012, { r: .004, rot: true }));
  g.add(plane(w - .04, h - .04, mat(0xffffff, { map: t, roughness: .75 }), 0, 0, .012)); for (const a of [-1, 1])for (const b of [-1, 1]) { const s = ball(.0085, M.steel, a * (w / 2 - .037), b * (h / 2 - .037), .013, 10, 8); s.scale.z = .5; g.add(s); }
  bake(g); g.add(sketch(w, h, rect, 0, 0, .027), wallShade(w, h)); add(g, x, y, .002); return g;
}
export const kuku = board('kuku', -1.45, 1.998, 1, 9, '九九ひょう', [34, 116, 272, 342]);
export const juhachi = board('ju', -1.45, 1.473, 10, 18, '十のだんから 十八のだん', [44, 393, 264, 582]);
/* ===== デジタル時計 ===== */
export const clock = group(); export let clockTex;
{
  const w = .572, h = .34; clock.add(box(w, h, .05, M.black, 0, 0, 0, { r: .018, seg: 3 }), box(w - .03, h - .03, .01, mat(0x050608, { roughness: .12 }), 0, 0, .022, { r: .004 }));
  const link = new THREE.TorusGeometry(.0135, .0036, 6, 12); for (const x of [-.132, .132]) { for (let i = 0; i < 9; i++) { const l = mesh(link, M.metal, x, h / 2 + .012 + i * .0265, 0); l.scale.y = 1.35; l.rotation.y = i % 2 ? Math.PI / 2 : 0; clock.add(l); } clock.add(box(.06, .012, .06, M.steel, x, .408, 0), cyl(.012, .016, .02, M.steel, x, .397, 0)); }
  bake(clock); clockTex = canvasTex(640, 375); const s = keep(plane(w - .05, h - .05, glow(0xffffff, { map: clockTex, toneMapped: false }), 0, 0, .0285)); clock.add(s, sketch(w, h, [340, 136, 602, 312], 0, 0, .033)); clock.userData.screen = s; { const q = wallShade(w, h, .05); q.position.z = -.098; clock.add(q); } add(clock, -.68, 2.003, .1);
}
export function drawClock(g, W, H, t1, t2, blink, color = '#dfeaff', shade = '#6fa0ff', small) {
  g.fillStyle = '#030509'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(120,160,255,.05)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2); g.shadowColor = shade; g.shadowBlur = H * .057; const [a, b] = t1.split(':'); const s = H * .5, y = H * .36;
  text(g, a, W * .47, y, s, color, { a: 'right', w: 800 }); text(g, b, W * .53, y, s, color, { a: 'left', w: 800 }); if (blink) text(g, ':', W * .5, y - s * .06, s, color); g.shadowBlur = H * .033; text(g, t2, W / 2, H * .77, H * .165, color, { max: W * .92 }); if (small) text(g, small, W - H * .04, H * .06, H * .06, '#8fb2ff', { a: 'right' });
}
/* ===== 電気のレバー（出口の 上） ===== */
export const sw = group(); export const lever = group();
{
  const w = .45, h = .34; const t = canvasTex(1024, 816, (g, W, H) => { g.fillStyle = '#dcc9a2'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${120 + rnd(60)},${80 + rnd(40)},40,${rnd(.10)})`; g.beginPath(); g.arc(rnd(W), rnd(H), rnd(2, 22), 0, 7); g.fill(); } const l = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 700); l.addColorStop(0, 'rgba(90,50,10,0)'); l.addColorStop(1, 'rgba(80,40,5,.55)'); g.fillStyle = l; g.fillRect(0, 0, W, H); text(g, 'OFF', 215, H * .6, 165, '#1c1712', { max: 330 }); text(g, 'ON', 835, H * .635, 165, '#c81e14'); });
  const b = box(w, h, .03, mat(0xa58d66, { roughness: .45, metalness: .35 }), 0, 0, .015, { r: .012, seg: 3 }); sw.add(b, plane(w - .022, h - .022, mat(0xffffff, { map: t, roughness: .5, metalness: .15 }), 0, 0, .0306));
  for (const a of [-1, 1])for (const c of [-1, 1]) { const s = cyl(.012, .012, .008, M.steel, a * (w / 2 - .032), c * (h / 2 - .032), .033); s.rotation.x = Math.PI / 2; sw.add(s, box(.018, .003, .002, M.black, a * (w / 2 - .032), c * (h / 2 - .032), .0375)); }
  for (const [r, z] of [[.046, .036], [.036, .046], [.026, .056]]) sw.add(cyl(r, r, .012, r === .036 ? M.metal : M.steel, .026, -.03, z).rotateX(Math.PI / 2)); bake(sw); sw.add(sketch(w, h, [672, 240, 905, 388], 0, 0, .0345), wallShade(w, h, .025));
  lever.add(cyl(.0125, .0175, .28, mat(0x2a211c, { roughness: .35, metalness: .5 }), 0, .14, 0), cyl(.0205, .0185, .09, M.red, 0, .315, 0), ball(.0205, M.red, 0, .36, 0), cyl(.0215, .0215, .008, M.steel, 0, .27, 0), ball(.022, M.steel, 0, 0, 0)); bake(lever); keep(lever); lever.position.set(.026, -.03, .064); lever.rotation.set(.13, 0, -.47); sw.add(lever); add(sw, .16, 2.02, 0);
}
/* ===== 円しゅうりつ の 紙（壁かけ） ===== */
export const piPoster = group();
{
  const w = .34, h = .36;
  const pt = canvasTex(512, 540, (g, W, H) => {
    g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#332c24'; g.lineWidth = 10; g.strokeRect(10, 10, W - 20, H - 20);
    g.fillStyle = '#f2e6c8'; g.fillRect(16, 16, W - 32, 92);
    text(g, '円しゅうりつ', W / 2, 64, 54, '#1f1914', { max: W - 48 });
    const rows = ['3.1415926535', '8979323846', '2643383279', '5028841971', '6939937510', '5820974944', '5923078164'];
    rows.forEach((s, i) => text(g, s, W / 2, 148 + i * 52, 42, i === 0 ? '#c92e20' : '#2a241e', { max: W - 44 }));
  });
  piPoster.add(plane(w, h, mat(0xffffff, { map: pt, roughness: .85 }), 0, 0, .004), ball(.009, M.red, 0, h / 2 - .016, .008, 10, 8));
  bake(piPoster); piPoster.add(sketch(w, h, [968, 138, 1142, 308], 0, 0, .008), wallShade(w, h, .015)); piPoster.rotation.z = -.045; add(piPoster, .88, 1.98, .002);
}
/* ===== 日東紅茶（パックが いっぱい 入った箱） ===== */
export const teaBox = group();
{
  const w = .46, h = .24, d = .13, bx = mat(0xf6eedb, { roughness: .55 }), gld = mat(0xd8a838, { roughness: .42 });
  // 上部が開いた箱（底・背・左右・前）
  teaBox.add(
    box(w, .014, d, bx, 0, .007, d / 2, { r: .003 }),
    box(w, h, .012, bx, 0, h / 2, .006, { r: .003 }),
    box(.012, h, d, bx, -w / 2 + .006, h / 2, d / 2, { r: .003 }),
    box(.012, h, d, bx, w / 2 - .006, h / 2, d / 2, { r: .003 }),
    box(w, h, .012, bx, 0, h / 2, d - .006, { r: .003 }),
    box(w + .004, .018, d + .004, gld, 0, .016, d / 2, { r: .003 })
  );
  // 前面ラベル「日東紅茶」
  const lb = canvasTex(512, 260, (g, W, H) => {
    g.fillStyle = '#fbf5e4'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e5b83b'; g.fillRect(0, 0, W, 28); g.fillRect(0, H - 24, W, 24);
    g.strokeStyle = '#c8241b'; g.lineWidth = 8; g.strokeRect(14, 34, W - 28, H - 64);
    g.font = '800 104px "Hiragino Maru Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#cf241a';
    g.fillText('日東紅茶', W / 2, 118, W - 54);
    text(g, 'ティーパック いっぱい！', W / 2, 198, 28, '#5a3a18', { max: W - 60 });
  });
  teaBox.add(plane(w - .014, h - .016, mat(0xffffff, { map: lb, roughness: .48 }), 0, h / 2 + .004, d + .001));
  // 中にぎっしり入った ティーパック 14個＋ひも＋赤い「日」タグ
  const pckM = mat(0xfbfaf5, { roughness: .85 }), pckR = mat(0xd42b22, { roughness: .5 });
  const tagT = canvasTex(64, 64, (g, W, H) => { g.fillStyle = '#faf6ee'; g.fillRect(0, 0, W, H); g.strokeStyle = '#cc2218'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); text(g, '日', W / 2, H / 2 + 2, 36, '#cc2218'); });
  const tagM = mat(0xffffff, { map: tagT, roughness: .5, side: THREE.DoubleSide });
  for (let row = 0; row < 2; row++) {
    for (let c = 0; c < 7; c++) {
      const px = -.18 + c * .06 + (row ? .012 : -.01), pz = .038 + row * .05, py = h + .018 + ((c * 3 + row) % 3) * .009;
      const pk = group(
        box(.048, .064, .012, pckM, 0, -.016, 0, { r: .002 }),
        box(.048, .016, .013, pckR, 0, .014, 0, { r: .001 }),
        tube([[0, .022, 0], [.005, .048, .006], [.018, .036, .018]], .0018, M.white, 6, 4),
        plane(.022, .022, tagM, .018, .028, .020)
      );
      pk.position.set(px, py, pz);
      pk.rotation.set(rnd(-.12, .12), rnd(-.18, .18), rnd(-.16, .16));
      teaBox.add(pk);
    }
  }
  bake(teaBox); teaBox.add(sketch(w, h, [868, 342, 1122, 522], 0, h / 2, d + .005), wallShade(w, h, .02)); add(teaBox, .88, 1.32, .002);
}
/* ===== つくえの ティーパック 1こ（絵のマグカップ横） ===== */
export const teaPack = group();
{
  const pt = canvasTex(128, 160, (g, W, H) => { g.fillStyle = '#fbf5e4'; g.fillRect(0, 0, W, H); g.fillStyle = '#d42b22'; g.fillRect(0, 0, W, 38); g.strokeStyle = '#c8241b'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12); g.font = '800 32px "Hiragino Maru Gothic ProN","Yu Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#cf241a'; g.fillText('日東', W / 2, 78); g.fillText('紅茶', W / 2, 118); });
  teaPack.add(box(.056, .068, .01, mat(0xf6eedb, { roughness: .6 }), 0, .034, 0, { r: .002 }), plane(.052, .064, mat(0xffffff, { map: pt, roughness: .5 }), 0, .034, .0056), blob(.08, .06));
  bake(teaPack); add(teaPack, -.145, TOP, C.z0 + .34, .22);
}
/* ===== ノートPC「けんと」 ===== */
export const pc = group(); export let pcTex;
{
  const g = pc, sh = mat(0xc6c9cf, { roughness: .28, metalness: .65 }), dk = mat(0x23262c, { roughness: .42 }), keyM = mat(0x1b1d22, { roughness: .5 });
  // 本体ベース（キーボード側）
  g.add(box(.34, .015, .23, sh, 0, .0095, 0, { r: .0045, seg: 2 }));
  for (const x of [-.14, .14]) for (const z of [-.09, .09]) g.add(cyl(.009, .01, .003, M.rubber, x, .0015, z, 10));
  g.add(box(.052, .005, .008, dk, 0, .0155, .112, { r: .002 }));          // ふたのくぼみ
  g.add(box(.304, .002, .114, dk, 0, .0175, -.026, { r: .001 }));         // キーボードのくぼみ
  // 立体的なキートップの並び
  for (let r = 0; r < 5; r++) {
    const z = -.068 + r * .021, cols = r === 4 ? 7 : 12;
    for (let c = 0; c < cols; c++) {
      let kw = .021, kx = -.132 + c * .024;
      if (r === 4) { if (c === 3) { kw = .094; kx = 0; } else if (c < 3) kx = -.132 + c * .026; else kx = .078 + (c - 4) * .026; }
      g.add(box(kw, .0035, .016, keyM, kx, .0195, z, { r: .001 }));
    }
  }
  // トラックパッド＋電源ランプ＋サイド端子＋電源ケーブル
  const padT = canvasTex(256, 160, (q, W, H) => { q.fillStyle = '#aeb3bc'; q.fillRect(0, 0, W, H); q.strokeStyle = '#6c727c'; q.lineWidth = 5; rr(q, 4, 4, W - 8, H - 8, 12); q.stroke(); });
  g.add(plane(.102, .064, mat(0xffffff, { map: padT, roughness: .35, metalness: .35 }), 0, .0175, .072).rotateX(-Math.PI / 2));
  g.add(ball(.0032, glow(0x52ff96), .142, .018, -.088, 8, 6));
  for (const z of [-.06, -.035]) g.add(box(.003, .005, .013, M.black, -.1705, .0095, z, { r: 0 }));
  g.add(tube([[-.17, .01, -.06], [-.23, .006, -.09], [-.29, .005, -.05], [-.37, .005, -.1]], .0045, M.black, 18, 6));
  // ヒンジ
  g.add(cyl(.0065, .0065, .24, dk, 0, .019, -.108, 14).rotateZ(Math.PI / 2));
  // 画面ふた（うしろに 103度 ひらいたノートPCの液晶）
  const lid = group(); lid.position.set(0, .019, -.108); lid.rotation.x = -.22;
  lid.add(box(.34, .226, .009, sh, 0, .115, 0, { r: .0045, seg: 2 }));
  lid.add(box(.326, .212, .003, M.black, 0, .115, .0042, { r: .002 }));
  lid.add(ball(.0028, mat(0x2d4a6a, { roughness: .15 }), 0, .214, .006, 8, 6));  // ウェブカメラ
  // 背面ロゴ（棚と窓の間を歩いたときに見える！）
  const backT = canvasTex(256, 128, (q, W, H) => { q.clearRect(0, 0, W, H); q.fillStyle = '#e8edf5'; rr(q, 24, 24, W - 48, H - 48, 20); q.fill(); text(q, 'KENTO', W / 2, H / 2 + 2, 46, '#4a5566'); });
  const backLogo = plane(.092, .046, mat(0xffffff, { map: backT, transparent: true, roughness: .25, metalness: .4 }), 0, .122, -.0052); backLogo.rotation.y = Math.PI; lid.add(backLogo);
  pcTex = canvasTex(768, 512);
  lid.add(keep(plane(.304, .188, glow(0xffffff, { map: pcTex, toneMapped: false }), 0, .112, .0065)));
  lid.add(sketch(.33, .22, [26, 596, 178, 722], 0, .115, .009));
  g.add(lid); bake(g); g.add(blob(.44, .32)); add(g, -1.39, TOP, C.z0 + .28, .16);
}
/* ===== 電卓 ===== */
export function makeCalc(body = 0x1d1e22, key = 0xe9e6df, s = 1) {
  const g = group(), t = canvasTex(256, 380), G = o => { g.add(o); return o; }; G(box(.094 * s, .138 * s, .016, mat(body, { roughness: .35 }), 0, 0, 0, { r: .006, seg: 2 })); const k = mat(key, { roughness: .45 }), rk = mat(0xc8553a, { roughness: .45 }); for (let r = 0; r < 5; r++)for (let c = 0; c < 4; c++) G(box(.0155 * s, .0108 * s, .005, r === 4 && c === 0 ? rk : k, (-.03 + c * .02) * s, (.014 - r * .0165) * s, .0095, { r: .0018 }));
  bake(g); t.redraw((q, W, H) => { }); const lcd = canvasTex(256, 80, (q, W, H) => { q.fillStyle = '#aebf9c'; q.fillRect(0, 0, W, H); text(q, '0', W - 12, H / 2 + 4, 56, '#1c241a', { a: 'right' }); }); const l = keep(plane(.076 * s, .025 * s, mat(0xffffff, { map: lcd, roughness: .2 }), 0, .046 * s, .0085)); g.add(l); g.userData.lcd = lcd; return g;
}
export const calc = group(); { const c = makeCalc(); c.rotation.x = -.3; c.position.set(0, .069, 0); calc.add(c, box(.05, .05, .012, M.black, 0, .024, -.03), blob(.15, .1)); calc.userData.lcd = c.userData.lcd; add(calc, -1.135, TOP, C.z0 + .27, .12); }
/* ===== TNT ===== */
export function makeTNT(s = .145) {
  const g = group(), red = mat(0xd42018, { roughness: .32 }), t = canvasTex(1024, 256, (q, W, H) => { q.fillStyle = '#f7f3ea'; q.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) text(q, 'TNT', 128 + i * 256, 138, 128, '#17120f'); });
  g.add(box(s, s, s, red, 0, s / 2, 0, { r: s * .07, seg: 3 })); for (let i = -1; i <= 1; i++) { const m = mat(0xa81410, { roughness: .5 }); for (const y of [s * .16, s * .84]) g.add(box(s * .02, s * .3, s * 1.004, m, i * s * .25, y, 0, { r: 0 }), box(s * 1.004, s * .3, s * .02, m, 0, y, i * s * .25, { r: 0 })); }
  const bm = mat(0xffffff, { map: t, roughness: .6 }); for (let i = 0; i < 4; i++) { const p = plane(s * 1.012, s * .4, bm); p.geometry.attributes.uv.array.forEach((v, j, a) => { if (!(j % 2)) a[j] = v * .25 + i * .25; }); p.position.set(Math.sin(i * Math.PI / 2) * s * .507, s / 2, Math.cos(i * Math.PI / 2) * s * .507); p.rotation.y = i * Math.PI / 2; g.add(p); }
  g.add(cyl(s * .1, s * .12, s * .06, M.black, 0, s * 1.02, 0), tube([[0, s, 0], [s * .02, s * 1.18, 0], [s * .13, s * 1.27, s * .04], [s * .2, s * 1.4, 0]], s * .025, M.cream, 12, 6)); bake(g); g.userData.fuse = V3(s * .2, s * 1.42, 0); return g;
}
export const tnt = group(makeTNT(), blob(.22, .22)); tnt.add(sketch(.145, .145, [226, 664, 298, 734], 0, .0725, .0765)); tnt.userData.fuse = V3(.029, .206, 0); add(tnt, -.962, TOP, C.z0 + .29, -.13);
/* ===== マグカップ（クリーパーのマーク） ===== */
export const mug = group(); export const drinkM = mat(0x5a2c14, { roughness: .12, dyn: 1 });
{
  const r = .064, h = .152, L = [[0, .004], [r - .008, .004], [r - .002, .008], [r, .016], [r, h - .004], [r - .003, h], [r - .007, h - .003], [r - .009, .02], [0, .016]].map(p => new THREE.Vector2(...p));
  mug.add(mesh(new THREE.LatheGeometry(L, 40), M.white), (() => { const o = mesh(new THREE.TorusGeometry(.036, .0095, 10, 20, Math.PI * 1.12), M.white, r - .004, h * .52, 0); o.rotation.z = -Math.PI * .56; o.scale.y = 1.12; return o; })()); bake(mug);
  const ft = canvasTex(256, 256, (g, w, H) => {
    const pal = ['#2d7f31', '#3d9d3e', '#52ba4f', '#6fd066', '#8de07f'];
    g.fillStyle = '#256b29'; g.fillRect(0, 0, w, H);
    g.save(); g.translate(16, 16);
    const sz = w - 32;
    drawCreeperSkin(g, sz, sz, pal);
    drawFace(g, sz, sz, 0, false);
    g.restore();
    g.strokeStyle = '#1b4f1f'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, H - 8);
  });
  ft.magFilter = THREE.NearestFilter;
  const e = keep(mesh(new THREE.CylinderGeometry(r + .0006, r + .0006, .076, 14, 1, true, -.6, 1.2), mat(0xffffff, { map: ft, transparent: true, roughness: .35 }), 0, h * .5, 0)); mug.add(e);
  const d = keep(mesh(new THREE.CircleGeometry(r - .0085, 28), drinkM, 0, h - .018, 0)); d.rotation.x = -Math.PI / 2;
  // 紅茶のときだけ垂れる ティーバッグの赤いタグ
  const tTag = keep(group());
  const tt = canvasTex(64, 64, (g, W, H) => { g.fillStyle = '#faf6ee'; g.fillRect(0, 0, W, H); g.strokeStyle = '#cc2218'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); text(g, '日', W / 2, H / 2 + 2, 36, '#cc2218'); });
  tTag.add(tube([[.01, h - .022, .015], [.038, h + .005, .042], [.05, h - .025, .054], [.052, h - .072, .056]], .002, M.white, 10, 4), plane(.024, .024, mat(0xffffff, { map: tt, roughness: .5, side: THREE.DoubleSide }), .052, h - .085, .057));
  tTag.visible = false; mug.add(d, tTag, blob(.2, .2)); mug.userData.liq = d; mug.userData.tag = tTag; add(mug, -.03, TOP, C.z0 + .3, 0);
}
/* ===== 目ざまし時計 ===== */
export const alarm = group(); export const hands = {};
{
  const g = group(), cy = .108, R = .084; const rot = o => { o.rotation.x = Math.PI / 2; return o; };
  g.add(rot(cyl(R, R * .96, .05, M.cream, 0, cy, 0, 40)), mesh(new THREE.TorusGeometry(R, .0065, 10, 44), M.metal, 0, cy, .026), mesh(new THREE.TorusGeometry(R, .004, 8, 44), M.metal, 0, cy, -.024));
  for (const s of [-1, 1]) { const f = cyl(.0042, .0055, .058, M.metal, s * .063, .024, 0); f.rotation.z = s * .5; g.add(f, ball(.0065, M.metal, s * .077, .006, 0, 10, 8)); const b = mesh(new THREE.SphereGeometry(.038, 24, 12, 0, 7, 0, Math.PI * .5), M.cream, s * .057, cy + .083, 0); b.rotation.z = -s * .6; b.scale.y = .85; g.add(b); const st = cyl(.003, .003, .03, M.metal, s * .05, cy + .076, 0); st.rotation.z = -s * .6; g.add(st, ball(.0065, M.metal, s * .0765, cy + .1165, 0, 10, 8)); }
  g.add(tube([[-.074, cy + .113, 0], [-.062, cy + .14, 0], [-.03, cy + .15, 0], [.03, cy + .15, 0], [.062, cy + .14, 0], [.074, cy + .113, 0]], .0038, M.metal, 28)); bake(g);
  const ft = canvasTex(512, 512, (q, W) => { q.fillStyle = '#f7f0df'; q.fillRect(0, 0, W, W); q.translate(256, 256); for (let i = 0; i < 60; i++) { q.save(); q.rotate(i * Math.PI / 30); q.fillStyle = '#1d1a17'; q.fillRect(-(i % 5 ? 1.5 : 3), -240, i % 5 ? 3 : 6, i % 5 ? 10 : 18); q.restore(); } for (let i = 1; i <= 12; i++) text(q, i, Math.sin(i * Math.PI / 6) * 190, -Math.cos(i * Math.PI / 6) * 190, 58, '#1d1a17'); });
  const face = mesh(new THREE.CircleGeometry(R - .005, 40), mat(0xffffff, { map: ft, roughness: .4 }), 0, cy, .0258); g.add(keep(face));
  const hand = (n, l, w, m, z) => { const p = keep(group(box(w, l, .0014, m, 0, l * .42, 0, { r: 0 }))); p.position.set(0, cy, z); g.add(p); hands[n] = p; }; hand('al', .034, .0022, M.red, .0266); hand('h', .042, .0052, M.black, .0282); hand('m', .062, .0038, M.black, .0298); hand('s', .066, .0014, M.red, .0312); g.add(rot(cyl(.005, .005, .004, M.black, 0, cy, .032)));
  const hm = keep(group(cyl(.0022, .0022, .036, M.metal, 0, .018, 0), cyl(.0085, .0085, .01, M.metal, 0, .037, 0))); hm.position.set(0, cy + .078, 0); g.add(hm); hands.hammer = hm; 
  alarm.add(g, blob(.2, .1), sketch(.15, .15, [846, 582, 940, 690], 0, cy, .046)); alarm.userData.body = g; add(alarm, .262, TOP, C.z0 + .29, 0);
}
/* ===== クリーパーのあたま（みどりブロック） ===== */
export const mido = group();
export const creeperSkin = canvasTex(64, 64, (g, w, h) => drawCreeperSkin(g, w, h, ['#7a7a7a', '#9c9c9c', '#bcbcbc', '#dcdcdc', '#f7f7f7']));
creeperSkin.magFilter = THREE.NearestFilter; creeperSkin.minFilter = THREE.NearestFilter;
export const midoM = mat(0x62d65e, { map: creeperSkin, roughness: .48, dyn: 1 }); export let faceTex;
{
  const s = .145, b = group();
  b.add(keep(box(s, s, s, midoM, 0, s / 2, 0, { r: 0, uv: true })));
  faceTex = canvasTex(128, 128, (g, w, h) => drawFace(g, w, h, 0));
  faceTex.magFilter = THREE.NearestFilter;
  const f = keep(plane(s, s, mat(0xffffff, { map: faceTex, transparent: true, roughness: .48 }), 0, s / 2, s / 2 + .0008));
  b.add(f, sketch(s, s, [1026, 645, 1106, 716], 0, s / 2, s / 2 + .003));
  mido.add(b, blob(.22, .22)); mido.userData.body = b; add(mido, .565, TOP, C.z0 + .3, -.12);
}
/* ===== 引き出し ===== */
export const drawers = {};
function label(t) { return canvasTex(512, 170, (g, W, H) => { g.fillStyle = '#e9d9b8'; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,80,30,${rnd(.05)})`; g.fillRect(0, rnd(H), W, rnd(1, 5)); } g.strokeStyle = 'rgba(90,55,20,.5)'; g.lineWidth = 8; g.strokeRect(0, 0, W, H); for (const x of [24, W - 24])for (const y of [24, H - 24]) { g.fillStyle = '#7b6a55'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } text(g, t, W / 2, H * .54, H * .62, '#1c140d', { max: W * .84 }); }); }
function drawer(id, t, x0, x1, y0, y1, rect) {
  const w = x1 - x0 - .008, h = y1 - y0 - .008, d = C.d - .075, g = group(), i = M.dark, f = d / 2 + .004; const lw = t.length > 1 ? .24 : .25; 
  g.add(box(w, h, .022, M.drawer, 0, 0, f, { r: .005, seg: 2, s: .8 }), box(w - .03, .012, d, i, 0, -h / 2 + .02, 0, { r: 0 }), box(.012, h * .62, d, i, -w / 2 + .02, -h * .16, 0, { r: 0 }), box(.012, h * .62, d, i, w / 2 - .02, -h * .16, 0, { r: 0 }), box(w - .03, h * .62, .012, i, 0, -h * .16, -d / 2 + .006, { r: 0 }));
  const ly = h * .2, hy = -h * .13; g.add(box(lw, .084, .006, M.cream, 0, ly, f + .013, { r: .003 }), plane(lw - .004, .08, mat(0xffffff, { map: label(t), roughness: .5 }), 0, ly, f + .0165));
  g.add(box(.128, .014, .012, M.metal, 0, hy, f + .036, { r: .005, seg: 2 })); for (const s of [-1, 1]) g.add(box(.016, .024, .034, M.metal, s * .058, hy, f + .022, { r: .004, seg: 2 })); bake(g); g.add(sketch(w, h, rect, 0, 0, f + .0185));
  const z = C.z1 - .042 - d / 2; g.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); scene.add(g); drawers[id] = g; g.userData = { z0: z, w, h, d, open: 0, floor: -h / 2 + .027 }; return g;
}
drawer('fuku', 'ようふく', -.727, -.013, .511, .862, [415, 795, 730, 962]); drawer('den', 'でんたく', .003, .58, .511, .862, [718, 826, 932, 974]); drawer('hon', '本', -.727, -.013, .07, .49, [408, 964, 705, 1080]);
{
  // ようふく：たたんだ服とぼうし
  const f = drawers.fuku, F = f.userData.floor; let i = 0; for (const [c, x, z] of [[0xd8432f, -.22, .02], [0x2f69b5, -.22, .02], [0xf0c033, 0, -.03], [0x3f9a57, 0, -.03]]) { const y = F + .02 + (i++ % 2) * .032; f.add(box(.17, .03, .22, mat(c, { roughness: .95 }), x, y, z, { r: .012, seg: 3 })); }
  const cap = group(mesh(new THREE.SphereGeometry(.07, 20, 10, 0, 7, 0, 1.57), mat(0x1f7fd0, { roughness: .8 })), box(.09, .008, .07, mat(0x1f7fd0, { roughness: .8 }), 0, .004, .085, { r: .004 })); cap.position.set(.22, F + .005, 0); f.add(cap);
  // でんたく：4しゅるい
  const d = drawers.den, D = d.userData.floor; [[0xf08fb0, 0xffffff], [0x2d62b8, 0xffe37a], [0x3d3f46, 0x9be0c8], [0xd9a520, 0xfff6d0]].forEach(([b, k], n) => { const c = makeCalc(b, k, .95); c.rotation.x = -Math.PI / 2; c.rotation.z = rnd(-.15, .15); c.position.set(-.18 + n * .12, D + .014, .04 * (n % 2 ? 1 : -1)); d.add(c); });
  // 本
  const h = drawers.hon, H = h.userData.floor; h.userData.books = [['さんすう', 0xe2574c, -.2], ['クイズ', 0x3d7fc9, 0], ['ひみつ', 0x5b3a86, .2]].map(([t, c, x]) => { const b = group(box(.15, .034, .2, mat(c, { roughness: .6 }), 0, .017, 0, { r: .004 }), box(.144, .026, .196, mat(0xf6f0e2, { roughness: .9 }), .005, .017, .001, { r: 0 })); b.add(plane(.14, .19, mat(0xffffff, { map: canvasTex(256, 340, (g, W, HH) => { g.fillStyle = '#' + new THREE.Color(c).getHexString(); g.fillRect(0, 0, W, HH); g.fillStyle = '#fff6dc'; rr(g, 26, 40, W - 52, 92, 14); g.fill(); text(g, t, W / 2, 88, 50, '#3a2414', { max: 190 }); text(g, { さんすう: 'π', クイズ: '?', ひみつ: '★' }[t], W / 2, 230, 130, '#fff6dcd0'); }), roughness: .6 }), 0, .0348, 0)).children[2].rotation.x = -Math.PI / 2; b.position.set(x, H, .02); b.rotation.y = rnd(-.12, .12); h.add(b); return b; });
}
/* ===== コピー機 ===== */
export const copier = group(); export let copyTex; export const copyLamp = glow(0x3dff8a);
{
  const g = copier, w1 = mat(0xe9e7e2, { roughness: .4 }), gr = mat(0x8f9296, { roughness: .45 }), dk = mat(0x33363c, { roughness: .4 }); g.add(box(.44, .24, .36, w1, 0, .125, 0, { r: .01, seg: 2 }), box(.43, .03, .35, dk, 0, .255, -.004), box(.44, .03, .36, w1, 0, .285, 0, { r: .008, seg: 2 }), box(.24, .035, .26, w1, -.06, .315, -.03, { r: .01, seg: 2 }), box(.2, .012, .16, gr, -.06, .336, -.04), box(.42, .004, .003, gr, 0, .075, .181, { r: 0 }), box(.42, .004, .003, gr, 0, .035, .181, { r: 0 }), box(.12, .012, .012, gr, 0, .052, .181), box(.4, .012, .02, dk, 0, .005, .13));
  const pn = group(box(.145, .02, .085, dk, 0, 0, 0, { r: .006, seg: 2 })); pn.position.set(.15, .306, .16); pn.rotation.x = .55; g.add(pn); g.add(plane(.2, .062, mat(0xffffff, { roughness: .4, map: canvasTex(400, 124, (q, W, H) => { q.fillStyle = '#e9e7e2'; q.fillRect(0, 0, W, H); text(q, 'コピー', W / 2, H / 2 + 4, 100, '#24262b', { max: 380 }); }) }), 0, .165, .1815)); bake(g);
  copyTex = canvasTex(256, 160); const sc = keep(plane(.068, .05, glow(0xffffff, { map: copyTex, toneMapped: false }), .135, .3165, .1645)); sc.rotation.x = -Math.PI / 2 + .55; g.add(sc); const l = keep(ball(.005, copyLamp, .2, .3155, .163, 8, 6)); g.add(l, sketch(.44, .3, [686, 974, 930, 1080], 0, .15, .186)); add(g, .292, .072, C.z1 - .24, 0);
}
/* ===== お湯をわかすポット と 「カチッ」スイッチ ===== */
export const bag = group(); export const pot = bag; export const hook = group(); export const potLamp = glow(0x6e3418);
{
  const g = bag, trim = mat(0x3a3e46, { roughness: .35 }), hdl = mat(0x2d3037, { roughness: .42 });
  // 台座と本体
  g.add(cyl(.124, .132, .024, M.black, 0, .012, 0, 32), cyl(.122, .125, .008, M.metal, 0, .028, 0, 32));
  g.add(cyl(.108, .122, .295, M.white, 0, .179, 0, 36), cyl(.113, .109, .034, trim, 0, .342, 0, 36));
  // ふた・給湯ボタン・蒸気口
  g.add(cyl(.102, .112, .022, M.white, 0, .370, 0, 36), cyl(.113, .113, .006, M.metal, 0, .360, 0, 36));
  g.add(cyl(.042, .046, .012, M.red, 0, .385, .012, 24));
  g.add(cyl(.015, .017, .008, M.metal, 0, .383, -.056, 16), cyl(.007, .007, .009, M.black, 0, .384, -.056, 12));
  // 注ぎ口（左側）
  const sp = cyl(.016, .034, .095, M.white, -.122, .298, 0, 16); sp.rotation.z = .85; sp.scale.z = .72; g.add(sp);
  const lip = cyl(.017, .015, .012, M.metal, -.156, .326, 0, 16); lip.rotation.z = .85; lip.scale.z = .72; g.add(lip);
  const mouth = cyl(.012, .012, .006, M.black, -.160, .329, 0, 12); mouth.rotation.z = .85; mouth.scale.z = .72; g.add(mouth);
  // 取っ手と沸とうレバー（右側）
  g.add(tube([[.104, .318, 0], [.162, .310, 0], [.178, .255, 0], [.175, .175, 0], [.160, .108, 0], [.114, .098, 0]], .0135, hdl, 24, 10));
  g.add(box(.028, .014, .022, M.red, .148, .072, 0, { r: .004 }));
  // 前面の「おゆ」ラベル＆水量まど
  const pt = canvasTex(384, 320, (q, W, H) => {
    q.clearRect(0, 0, W, H);
    // 水量まど
    q.fillStyle = '#d7e6ee'; rr(q, 26, 26, 56, 266, 14); q.fill();
    const wl = q.createLinearGradient(0, 100, 0, 286); wl.addColorStop(0, '#5ec7f7'); wl.addColorStop(1, '#2684cf');
    q.fillStyle = wl; rr(q, 32, 92, 44, 194, 10); q.fill();
    q.fillStyle = 'rgba(255,255,255,.55)'; for (const [bx, by, br] of [[44, 245, 5], [60, 200, 4], [48, 150, 6], [58, 118, 3]]) { q.beginPath(); q.arc(bx, by, br, 0, 7); q.fill(); }
    q.strokeStyle = '#33424f'; q.lineWidth = 5; rr(q, 26, 26, 56, 266, 14); q.stroke();
    q.fillStyle = '#24313c'; for (const y of [76, 128, 180, 232]) q.fillRect(62, y, 16, 4);
    // 「おゆ」ラベル
    q.fillStyle = '#fbf6ea'; rr(q, 106, 36, 254, 246, 24); q.fill();
    q.strokeStyle = '#d6c8ad'; q.lineWidth = 5; rr(q, 106, 36, 254, 246, 24); q.stroke();
    text(q, 'おゆ', 233, 134, 108, '#281d16', { max: 224 });
    // 湯気マーク＋温度
    q.strokeStyle = '#e0482b'; q.lineWidth = 8; q.lineCap = 'round';
    for (const x of [175, 205, 235]) { q.beginPath(); q.moveTo(x, 252); q.bezierCurveTo(x - 10, 238, x + 10, 224, x, 210); q.stroke(); }
    q.fillStyle = '#e0482b'; rr(q, 256, 212, 86, 42, 12); q.fill();
    text(q, '100ど', 299, 234, 26, '#fff', { max: 78 });
  });
  const front = mesh(new THREE.CylinderGeometry(.1112, .1212, .21, 20, 1, true, -.82, 1.64), mat(0xffffff, { map: pt, transparent: true, roughness: .35 }), 0, .185, 0);
  g.add(front); bake(g);
  g.add(keep(ball(.011, potLamp, .045, .342, .111, 10, 8)), sketch(.28, .34, [90, 800, 250, 1075], 0, .2, .135), blob(.34, .34));
  add(g, -1.03, .072, C.z0 + .3, .05);

  // 壁の「カチッ」スイッチ＋コンセント（ポットの上）
  const st = canvasTex(192, 96, (q, W, H) => { q.fillStyle = '#efe5cf'; q.fillRect(0, 0, W, H); text(q, 'スイッチ', W / 2, H / 2 + 2, 42, '#3a2b1c', { max: 176 }); });
  hook.add(box(.125, .145, .016, M.cream, 0, 0, .008, { r: .006 }), plane(.102, .042, mat(0xffffff, { map: st, roughness: .5 }), 0, .042, .0166));
  for (const x of [-.032, -.016]) hook.add(box(.004, .022, .004, M.black, x, -.02, .016, { r: 0 }));
  for (const a of [-1, 1]) for (const b of [-1, 1]) hook.add(ball(.0035, M.steel, a * .05, b * .058, .016, 8, 6));
  const swKnob = keep(box(.034, .048, .02, M.red, .025, -.02, .02, { r: .005 })); swKnob.rotation.x = .22;
  hook.add(swKnob); hook.userData.knob = swKnob;
  hook.add(tube([[-.024, -.02, .018], [-.024, -.16, .032], [-.01, -.36, .04], [0, -.48, .12]], .005, M.black, 14, 6));
  bake(hook); hook.position.set(-1.03, .60, C.z0 + .032); scene.add(hook);
}
/* ===== ひみつの とびら と 金庫 ===== */
export const secret = group(), safe = group(); export let safeTex;
{
  const w = .478, h = .8; secret.position.set(-1.88, .475, C.z1 - .042); secret.add(box(w, h, .02, M.post, w / 2, 0, 0, { s: .8 })); scene.add(secret); const s = mat(0x39424e, { roughness: .35, metalness: .7 }); safe.add(box(.36, .36, .3, s, 0, .18, 0, { r: .012, seg: 2 }));
  bake(safe); const d = keep(group(box(.32, .32, .02, mat(0x4d5968, { roughness: .3, metalness: .7 }), .16, 0, 0, { r: .008, seg: 2 }), (() => { const o = mesh(new THREE.TorusGeometry(.04, .007, 8, 24), M.metal, .16, -.06, .026); return o; })(), box(.07, .008, .01, M.metal, .16, -.06, .022), box(.008, .07, .01, M.metal, .16, -.06, .022))); bake(d); safeTex = canvasTex(256, 96, (g, W, H) => { g.fillStyle = '#081108'; g.fillRect(0, 0, W, H); text(g, '? ? ?', W / 2, H / 2 + 4, 62, '#6dff8e'); }); d.add(plane(.15, .056, glow(0xffffff, { map: safeTex, toneMapped: false }), .16, .075, .0115)); d.position.set(-.16, .18, .152); safe.add(d); safe.userData.door = d; add(safe, -1.64, .075, C.z0 + .27);
}
/* ===== 湯気（マグカップ＆おゆポット） ===== */
export const steam = []; export const potSteam = []; export const steamG = group(); scene.add(steamG);
{
  const t = canvasTex(64, 64, g => { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); s.raycast = () => { }; s.userData.p = i / 12; steam.push(s); steamG.add(s); }
  for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); s.raycast = () => { }; s.userData.p = i / 10; potSteam.push(s); steamG.add(s); }
}
/* ===== 紙 ===== */
export function makePaper(tx, w = .2, h = .15) { const m = rawMat(0xffffff, { map: tx, side: THREE.DoubleSide }); const p = mesh(new THREE.PlaneGeometry(w, h, 6, 4), m); const a = p.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, .003 + (a.getX(i) / w) ** 2 * .012); p.geometry.computeVertexNormals(); return group(p); }
