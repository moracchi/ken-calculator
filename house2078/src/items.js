// つくえと かべの 小物たち（元の画像の位置・色・大きさに合わせる）
import { THREE, scene, M, T, mat, rawMat, glow, box, cyl, ball, plane, tube, group, bake, keep, mesh, canvasTex, text, rr, sketch, V3, patch, U, rnd, FONT, save, lerp } from './core.js';
import { C, WIN, blob, surf } from './room.js';
const TOP = C.top;
export const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; };
/* 金色の数字（7本の棒でできている） */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
export function digit(n, h = .07, m = M.gold) {
  const w = h * .52, t = h * .15, g = group(), s = String(SEG[n]), H = (y) => g.add(box(w, t, t * 1.1, m, 0, y, 0, { r: t * .3, seg: 2 })), V = (x, y) => g.add(box(t, h / 2, t * 1.1, m, x, y, 0, { r: t * .3, seg: 2 })), X = w / 2 - t / 2;
  if (s.includes('a')) H(h - t / 2); if (s.includes('g')) H(h / 2); if (s.includes('d')) H(t / 2); if (s.includes('b')) V(X, h * .74); if (s.includes('c')) V(X, h * .26); if (s.includes('f')) V(-X, h * .74); if (s.includes('e')) V(-X, h * .26); return bake(g);
}
/* みどりん の かお */
export const FACES = ['にこにこ', 'びっくり', 'ねむい', 'ウインク', 'わはは', 'むすっ', 'きらきら', 'ぺろり', 'うるうる', 'ドヤ', 'くるくる', 'ハート'];
export function drawFace(g, w, h, id = 0, bg) {
  g.clearRect(0, 0, w, h); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.save(); g.scale(w / 100, h / 100); g.lineCap = g.lineJoin = 'round'; const K = '#17331c';
  const eye = (x, r = 13, px = 0, py = 0, pr = .55) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 42, r, 0, 7); g.fill(); g.fillStyle = K; g.beginPath(); g.arc(x + px, 42 + py, r * pr, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px - r * .18, 42 + py - r * .2, r * .17, 0, 7); g.fill(); };
  const arc = (x, y, r, a, b, lw = 5, f) => { g.beginPath(); g.arc(x, y, r, a, b); if (f) { g.closePath(); g.fillStyle = f; g.fill(); } else { g.strokeStyle = K; g.lineWidth = lw; g.stroke(); } };
  const L = 29, Rr = 71, line = (a, b, c, d, lw = 5) => { g.strokeStyle = K; g.lineWidth = lw; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  g.fillStyle = 'rgba(255,140,150,.75)'; for (const x of [15, 85]) { g.beginPath(); g.ellipse(x, 60, 8, 5.5, 0, 0, 7); g.fill(); }
  switch (id) {
    case 1: eye(L, 15, 0, 0, .35); eye(Rr, 15, 0, 0, .35); arc(50, 74, 8, 0, 7, 5, '#7a1f2b'); break;
    case 2: arc(L, 40, 10, .2, 2.94); arc(Rr, 40, 10, .2, 2.94); arc(50, 70, 5, 0, 7, 4); g.fillStyle = '#17331c'; g.font = '800 15px ' + FONT; g.fillText('z', 82, 24); break;
    case 3: eye(L); arc(Rr, 46, 10, 3.4, 6.03); arc(50, 62, 13, .3, 2.84); break;
    case 4: arc(L, 46, 11, 3.3, 6.12); arc(Rr, 46, 11, 3.3, 6.12); arc(50, 62, 18, 0, Math.PI, 0, '#7a1f2b'); arc(50, 75, 8, 3.6, 5.8, 0, '#ff8a8a'); break;
    case 5: eye(L, 12, 2, 2); eye(Rr, 12, -2, 2); line(17, 26, 39, 33); line(83, 26, 61, 33); arc(50, 82, 13, 3.8, 5.6); break;
    case 6: for (const x of [L, Rr]) { g.fillStyle = '#ffd93b'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .628 - 1.57, r = i % 2 ? 7 : 16; g.lineTo(x + Math.cos(a) * r, 42 + Math.sin(a) * r); } g.fill(); } arc(50, 63, 14, 0, Math.PI, 0, '#7a1f2b'); break;
    case 7: eye(L); eye(Rr); arc(50, 60, 13, .1, 3.04); g.fillStyle = '#ff7b88'; rr(g, 50, 70, 13, 14, 6); g.fill(); break;
    case 8: eye(L, 15, 0, 3, .7); eye(Rr, 15, 0, 3, .7); g.fillStyle = '#8fd4ff'; for (const x of [20, 80]) { g.beginPath(); g.ellipse(x, 66, 4, 7, 0, 0, 7); g.fill(); } arc(50, 78, 8, 3.6, 5.8); break;
    case 9: line(17, 40, 41, 40, 6); line(59, 40, 83, 40, 6); g.fillStyle = K; for (const x of [L + 3, Rr + 3]) arc(x, 41, 7, 0, 3.14, 0, K); arc(54, 60, 13, .1, 2.2); break;
    case 10: for (const x of [L, Rr]) { g.strokeStyle = K; g.lineWidth = 4; g.beginPath(); for (let a = 0; a < 15; a += .3) g.lineTo(x + Math.cos(a) * a, 42 + Math.sin(a) * a); g.stroke(); } g.beginPath(); for (let x = 34; x <= 66; x += 2) g.lineTo(x, 72 + Math.sin(x * .6) * 3); g.stroke(); break;
    case 11: for (const x of [L, Rr]) { g.fillStyle = '#ff4d74'; g.beginPath(); g.moveTo(x, 56); g.bezierCurveTo(x - 26, 38, x - 12, 22, x, 34); g.bezierCurveTo(x + 12, 22, x + 26, 38, x, 56); g.fill(); } arc(50, 62, 14, .2, 2.94); break;
    default: eye(L); eye(Rr); arc(50, 58, 16, .25, 2.9);
  } g.restore();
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
  bake(g); g.add(sketch(w, h, rect, 0, 0, .027)); add(g, x, y, .002); return g;
}
export const kuku = board('kuku', -1.391, 1.998, 1, 9, '九九ひょう', [34, 116, 272, 342]);
export const juhachi = board('ju', -1.389, 1.473, 10, 18, '十のだんから 十八のだん', [44, 393, 264, 582]);
/* ===== デジタル時計 ===== */
export const clock = group(); export let clockTex;
{
  const w = .572, h = .34; clock.add(box(w, h, .05, M.black, 0, 0, 0, { r: .018, seg: 3 }), box(w - .03, h - .03, .01, mat(0x050608, { roughness: .12 }), 0, 0, .022, { r: .004 }));
  const link = new THREE.TorusGeometry(.0135, .0036, 6, 12); for (const x of [-.132, .132]) { for (let i = 0; i < 9; i++) { const l = mesh(link, M.metal, x, h / 2 + .012 + i * .0265, 0); l.scale.y = 1.35; l.rotation.y = i % 2 ? Math.PI / 2 : 0; clock.add(l); } clock.add(box(.06, .012, .06, M.steel, x, .408, 0), cyl(.012, .016, .02, M.steel, x, .397, 0)); }
  bake(clock); clockTex = canvasTex(640, 375); const s = keep(plane(w - .05, h - .05, glow(0xffffff, { map: clockTex, toneMapped: false }), 0, 0, .0285)); clock.add(s, sketch(w, h, [340, 136, 602, 312], 0, 0, .033)); clock.userData.screen = s; add(clock, -.688, 2.003, .1);
}
export function drawClock(g, W, H, t1, t2, blink, color = '#dfeaff', shade = '#6fa0ff', small) {
  g.fillStyle = '#030509'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(120,160,255,.05)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2); g.shadowColor = shade; g.shadowBlur = H * .057; const [a, b] = t1.split(':'); const s = H * .5, y = H * .36;
  text(g, a, W * .47, y, s, color, { a: 'right', w: 800 }); text(g, b, W * .53, y, s, color, { a: 'left', w: 800 }); if (blink) text(g, ':', W * .5, y - s * .06, s, color); g.shadowBlur = H * .033; text(g, t2, W / 2, H * .77, H * .165, color, { max: W * .92 }); if (small) text(g, small, W - H * .04, H * .06, H * .06, '#8fb2ff', { a: 'right' });
}
/* ===== 電気のレバー ===== */
export const sw = group(); export const lever = group();
{
  const w = .45, h = .358; const t = canvasTex(1024, 816, (g, W, H) => { g.fillStyle = '#dcc9a2'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${120 + rnd(60)},${80 + rnd(40)},40,${rnd(.10)})`; g.beginPath(); g.arc(rnd(W), rnd(H), rnd(2, 22), 0, 7); g.fill(); } const l = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 700); l.addColorStop(0, 'rgba(90,50,10,0)'); l.addColorStop(1, 'rgba(80,40,5,.55)'); g.fillStyle = l; g.fillRect(0, 0, W, H); text(g, 'OFF', 215, H * .6, 165, '#1c1712', { max: 330 }); text(g, 'ON', 835, H * .635, 165, '#c81e14'); });
  const b = box(w, h, .03, mat(0xa58d66, { roughness: .45, metalness: .35 }), 0, 0, .015, { r: .012, seg: 3 }); sw.add(b, plane(w - .022, h - .022, mat(0xffffff, { map: t, roughness: .5, metalness: .15 }), 0, 0, .0306));
  for (const a of [-1, 1])for (const c of [-1, 1]) { const s = cyl(.012, .012, .008, M.steel, a * (w / 2 - .032), c * (h / 2 - .032), .033); s.rotation.x = Math.PI / 2; sw.add(s, box(.018, .003, .002, M.black, a * (w / 2 - .032), c * (h / 2 - .032), .0375)); }
  for (const [r, z] of [[.046, .036], [.036, .046], [.026, .056]]) sw.add(cyl(r, r, .012, r === .036 ? M.metal : M.steel, .026, -.03, z).rotateX(Math.PI / 2)); bake(sw); sw.add(sketch(w, h, [672, 240, 905, 388], 0, 0, .0345));
  lever.add(cyl(.0125, .0175, .31, mat(0x2a211c, { roughness: .35, metalness: .5 }), 0, .155, 0), cyl(.0205, .0185, .095, M.red, 0, .345, 0), ball(.0205, M.red, 0, .392, 0), cyl(.0215, .0215, .008, M.steel, 0, .297, 0), ball(.022, M.steel, 0, 0, 0)); bake(lever); keep(lever); lever.position.set(.026, -.03, .064); lever.rotation.set(.13, 0, -.47); sw.add(lever); add(sw, .067, 1.783, 0);
}
/* ===== パソコン「けんと」 ===== */
export const pc = group(); export let pcTex;
{
  const g = pc, sh = mat(0xb9ada0, { roughness: .32, metalness: .55 }); g.add(box(.33, .262, .15, sh, 0, .162, -.02, { r: .034, seg: 4 }), box(.306, .216, .02, M.black, 0, .175, .05, { r: .014, seg: 3 }), box(.11, .02, .1, M.black, 0, .022, .01), box(.17, .012, .13, M.black, 0, .006, 0, { r: .005 }), cyl(.005, .005, .002, M.metal, 0, .05, .0555).rotateX(Math.PI / 2));
  for (const x of [.07, .085, .1]) g.add(box(.008, .004, .003, M.steel, x, .05, .0555)); g.add(tube([[-.13, .05, -.08], [-.2, .02, -.1], [-.26, .004, -.05], [-.36, .004, -.1]], .005, M.black)); bake(g);
  pcTex = canvasTex(768, 512); g.add(keep(plane(.274, .183, glow(0xffffff, { map: pcTex, toneMapped: false }), 0, .176, .0607)), sketch(.32, .25, [26, 596, 178, 722], 0, .165, .064), blob(.44, .3)); add(g, -1.39, TOP, .25, .16);
}
/* ===== 電卓 ===== */
export function makeCalc(body = 0x1d1e22, key = 0xe9e6df, s = 1) {
  const g = group(), t = canvasTex(256, 380), G = o => { g.add(o); return o; }; G(box(.094 * s, .138 * s, .016, mat(body, { roughness: .35 }), 0, 0, 0, { r: .006, seg: 2 })); const k = mat(key, { roughness: .45 }), rk = mat(0xc8553a, { roughness: .45 }); for (let r = 0; r < 5; r++)for (let c = 0; c < 4; c++) G(box(.0155 * s, .0108 * s, .005, r === 4 && c === 0 ? rk : k, (-.03 + c * .02) * s, (.014 - r * .0165) * s, .0095, { r: .0018 }));
  bake(g); t.redraw((q, W, H) => { }); const lcd = canvasTex(256, 80, (q, W, H) => { q.fillStyle = '#aebf9c'; q.fillRect(0, 0, W, H); text(q, '0', W - 12, H / 2 + 4, 56, '#1c241a', { a: 'right' }); }); const l = keep(plane(.076 * s, .025 * s, mat(0xffffff, { map: lcd, roughness: .2 }), 0, .046 * s, .0085)); g.add(l); g.userData.lcd = lcd; return g;
}
export const calc = group(); { const c = makeCalc(); c.rotation.x = -.3; c.position.set(0, .069, 0); calc.add(c, box(.05, .05, .012, M.black, 0, .024, -.03), blob(.15, .1)); calc.userData.lcd = c.userData.lcd; add(calc, -1.135, TOP, .27, .12); }
/* ===== TNT ===== */
export function makeTNT(s = .145) {
  const g = group(), red = mat(0xd42018, { roughness: .32 }), t = canvasTex(1024, 256, (q, W, H) => { q.fillStyle = '#f7f3ea'; q.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) text(q, 'TNT', 128 + i * 256, 138, 128, '#17120f'); });
  g.add(box(s, s, s, red, 0, s / 2, 0, { r: s * .07, seg: 3 })); for (let i = -1; i <= 1; i++) { const m = mat(0xa81410, { roughness: .5 }); for (const y of [s * .16, s * .84]) g.add(box(s * .02, s * .3, s * 1.004, m, i * s * .25, y, 0, { r: 0 }), box(s * 1.004, s * .3, s * .02, m, 0, y, i * s * .25, { r: 0 })); }
  const bm = mat(0xffffff, { map: t, roughness: .6 }); for (let i = 0; i < 4; i++) { const p = plane(s * 1.012, s * .4, bm); p.geometry.attributes.uv.array.forEach((v, j, a) => { if (!(j % 2)) a[j] = v * .25 + i * .25; }); p.position.set(Math.sin(i * Math.PI / 2) * s * .507, s / 2, Math.cos(i * Math.PI / 2) * s * .507); p.rotation.y = i * Math.PI / 2; g.add(p); }
  g.add(cyl(s * .1, s * .12, s * .06, M.black, 0, s * 1.02, 0), tube([[0, s, 0], [s * .02, s * 1.18, 0], [s * .13, s * 1.27, s * .04], [s * .2, s * 1.4, 0]], s * .025, M.cream, 12, 6)); bake(g); g.userData.fuse = V3(s * .2, s * 1.42, 0); return g;
}
export const tnt = group(makeTNT(), blob(.22, .22)); tnt.add(sketch(.145, .145, [226, 664, 298, 734], 0, .0725, .0765)); tnt.userData.fuse = V3(.029, .206, 0); add(tnt, -.962, TOP, .29, -.13);
/* ===== マグカップ ===== */
export const mug = group(); export const drinkM = mat(0x5a2c14, { roughness: .12 });
{
  const r = .064, h = .152, L = [[0, .004], [r - .008, .004], [r - .002, .008], [r, .016], [r, h - .004], [r - .003, h], [r - .007, h - .003], [r - .009, .02], [0, .016]].map(p => new THREE.Vector2(...p));
  mug.add(mesh(new THREE.LatheGeometry(L, 40), M.white), (() => { const o = mesh(new THREE.TorusGeometry(.036, .0095, 10, 20, Math.PI * 1.12), M.white, r - .004, h * .52, 0); o.rotation.z = -Math.PI * .56; o.scale.y = 1.12; return o; })()); bake(mug);
  const ft = canvasTex(256, 256, (g, w, H) => { g.fillStyle = '#3fae4b'; rr(g, 0, 0, w, H, 40); g.fill(); g.translate(26, 30); drawFaceIn(g, 204); }); function drawFaceIn(g, s) { const c = document.createElement('canvas'); c.width = c.height = s; drawFace(c.getContext('2d'), s, s, 0); g.drawImage(c, 0, 0); }
  const e = keep(mesh(new THREE.CylinderGeometry(r + .0006, r + .0006, .072, 12, 1, true, -.56, 1.12), mat(0xffffff, { map: ft, transparent: true, roughness: .35 }), 0, h * .5, 0)); e.castShadow = false; mug.add(e);
  const d = keep(mesh(new THREE.CircleGeometry(r - .0085, 28), drinkM, 0, h - .018, 0)); d.rotation.x = -Math.PI / 2; mug.add(d, blob(.2, .2)); mug.userData.liq = d; add(mug, -.03, TOP, .3, 0);
}
/* ===== 目ざまし時計 ===== */
export const alarm = group(); export const hands = {};
{
  const g = group(), cy = .108, R = .084; const rot = o => { o.rotation.x = Math.PI / 2; return o; };
  g.add(rot(cyl(R, R * .96, .05, M.cream, 0, cy, 0, 40)), mesh(new THREE.TorusGeometry(R, .0065, 10, 44), M.metal, 0, cy, .026), mesh(new THREE.TorusGeometry(R, .004, 8, 44), M.metal, 0, cy, -.024));
  for (const s of [-1, 1]) { const f = cyl(.0042, .0055, .058, M.metal, s * .063, .024, 0); f.rotation.z = s * .5; g.add(f, ball(.0065, M.metal, s * .077, .006, 0, 10, 8)); const b = mesh(new THREE.SphereGeometry(.038, 24, 12, 0, 7, 0, Math.PI * .5), M.cream, s * .057, cy + .083, 0); b.rotation.z = -s * .6; b.scale.y = .85; g.add(b); const st = cyl(.003, .003, .03, M.metal, s * .05, cy + .076, 0); st.rotation.z = -s * .6; g.add(st, ball(.0065, M.metal, s * .0765, cy + .1165, 0, 10, 8)); }
  g.add(tube([[-.074, cy + .113, 0], [-.062, cy + .14, 0], [-.03, cy + .15, 0], [.03, cy + .15, 0], [.062, cy + .14, 0], [.074, cy + .113, 0]], .0038, M.metal, 28)); bake(g);
  const ft = canvasTex(512, 512, (q, W) => { q.fillStyle = '#f7f0df'; q.fillRect(0, 0, W, W); q.translate(256, 256); for (let i = 0; i < 60; i++) { q.save(); q.rotate(i * Math.PI / 30); q.fillStyle = '#1d1a17'; q.fillRect(-(i % 5 ? 1.5 : 3), -240, i % 5 ? 3 : 6, i % 5 ? 10 : 18); q.restore(); } for (let i = 1; i <= 12; i++) text(q, i, Math.sin(i * Math.PI / 6) * 190, -Math.cos(i * Math.PI / 6) * 190, 58, '#1d1a17'); });
  const face = mesh(new THREE.CircleGeometry(R - .005, 40), mat(0xffffff, { map: ft, roughness: .4 }), 0, cy, .0258); face.castShadow = false; g.add(keep(face));
  const hand = (n, l, w, m, z) => { const p = keep(group(box(w, l, .0014, m, 0, l * .42, 0, { r: 0 }))); p.position.set(0, cy, z); g.add(p); hands[n] = p; }; hand('al', .034, .0022, M.red, .0266); hand('h', .042, .0052, M.black, .0282); hand('m', .062, .0038, M.black, .0298); hand('s', .066, .0014, M.red, .0312); g.add(rot(cyl(.005, .005, .004, M.black, 0, cy, .032)));
  const hm = keep(group(cyl(.0022, .0022, .036, M.metal, 0, .018, 0), cyl(.0085, .0085, .01, M.metal, 0, .037, 0))); hm.position.set(0, cy + .078, 0); g.add(hm); hands.hammer = hm; const gl = keep(mesh(new THREE.SphereGeometry(.16, 24, 8, 0, 7, 0, .51), new THREE.MeshStandardMaterial({ transparent: true, opacity: .1, roughness: .05, envMapIntensity: 2, depthWrite: false }), 0, cy, -.106)); gl.rotation.x = Math.PI / 2; gl.castShadow = false; gl.userData.noline = gl.userData.nohl = true; g.add(gl);
  alarm.add(g, blob(.2, .1), sketch(.15, .15, [846, 582, 940, 690], 0, cy, .046)); alarm.userData.body = g; add(alarm, .262, TOP, .29, 0);
}
/* ===== みどりん（緑色のブロック） ===== */
export const mido = group(); export const midoM = mat(0x45b84f, { roughness: .42, pbr: 1 }); export let faceTex;
{
  const s = .14, b = group(); b.add(box(s, s, s, midoM, 0, s / 2, 0, { r: .022, seg: 4 })); const lf = mat(0x7bd84a, { roughness: .5 }), g2 = mat(0x2f8f3c); b.add(cyl(.0035, .0045, .034, g2, 0, s + .014, 0, 8)); for (const k of [-1, 1]) { const l = ball(.021, lf, k * .02, s + .036, 0, 14, 8); l.scale.set(1.15, .3, .62); l.rotation.z = k * .5; b.add(l); } for (const x of [-.036, .036]) b.add(box(.034, .014, .04, g2, x, .005, .012, { r: .006 })); bake(b);
  faceTex = canvasTex(256, 256, (g, w, h) => drawFace(g, w, h, 0)); const f = keep(plane(s * .86, s * .86, mat(0xffffff, { map: faceTex, transparent: true, roughness: .4 }), 0, s / 2 - .002, s / 2 + .0008)); b.add(f, sketch(s, s, [1026, 645, 1106, 716], 0, s / 2, s / 2 + .003)); mido.add(b, blob(.22, .22)); mido.userData.body = b; add(mido, .565, TOP, .3, -.12);
}
/* ===== 引き出し ===== */
export const drawers = {};
function label(t) { return canvasTex(512, 170, (g, W, H) => { g.fillStyle = '#e9d9b8'; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,80,30,${rnd(.05)})`; g.fillRect(0, rnd(H), W, rnd(1, 5)); } g.strokeStyle = 'rgba(90,55,20,.5)'; g.lineWidth = 8; g.strokeRect(0, 0, W, H); for (const x of [24, W - 24])for (const y of [24, H - 24]) { g.fillStyle = '#7b6a55'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } text(g, t, W / 2, H * .54, H * .62, '#1c140d', { max: W * .84 }); }); }
function drawer(id, t, x0, x1, y0, y1, rect) {
  const w = x1 - x0 - .008, h = y1 - y0 - .008, d = C.d - .075, g = group(), i = M.dark, f = d / 2 + .004; const lw = t.length > 1 ? .24 : .25; 
  g.add(box(w, h, .022, M.drawer, 0, 0, f, { r: .005, seg: 2, s: .8 }), box(w - .03, .012, d, i, 0, -h / 2 + .02, 0, { r: 0 }), box(.012, h * .62, d, i, -w / 2 + .02, -h * .16, 0, { r: 0 }), box(.012, h * .62, d, i, w / 2 - .02, -h * .16, 0, { r: 0 }), box(w - .03, h * .62, .012, i, 0, -h * .16, -d / 2 + .006, { r: 0 }));
  const ly = h * .2, hy = -h * .13; g.add(box(lw, .084, .006, M.cream, 0, ly, f + .013, { r: .003 }), plane(lw - .004, .08, mat(0xffffff, { map: label(t), roughness: .5 }), 0, ly, f + .0165));
  g.add(box(.128, .014, .012, M.metal, 0, hy, f + .036, { r: .005, seg: 2 })); for (const s of [-1, 1]) g.add(box(.016, .024, .034, M.metal, s * .058, hy, f + .022, { r: .004, seg: 2 })); bake(g); g.add(sketch(w, h, rect, 0, 0, f + .0185));
  const z = C.d - .042 - d / 2; g.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); scene.add(g); drawers[id] = g; g.userData = { z0: z, w, h, d, open: 0, floor: -h / 2 + .027 }; return g;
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
  copyTex = canvasTex(256, 160); const sc = keep(plane(.068, .05, glow(0xffffff, { map: copyTex, toneMapped: false }), .135, .3165, .1645)); sc.rotation.x = -Math.PI / 2 + .55; g.add(sc); const l = keep(ball(.005, copyLamp, .2, .3155, .163, 8, 6)); g.add(l, sketch(.44, .3, [686, 974, 930, 1080], 0, .15, .186)); add(g, .292, .072, C.d - .24, 0);
}
/* ===== かばん と フック ===== */
export const bag = group(); export const hook = group();
{
  const t = canvasTex(512, 600, (g, W, H) => {
    g.fillStyle = '#e8dcc2'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(120,90,50,.05)'; for (let i = 0; i < W; i += 4) g.fillRect(i, 0, 1, H); for (let i = 0; i < H; i += 4) g.fillRect(0, i, W, 1); const N = '#1d3f73', B = '#5f8fc0', Wt = '#f4efe2';
    g.fillStyle = '#c9d6d6'; g.fillRect(0, 250, W, 200); g.fillStyle = N; g.beginPath(); g.moveTo(250, 430); g.lineTo(352, 318); g.lineTo(385, 318); g.lineTo(490, 430); g.fill(); g.fillStyle = Wt; g.beginPath(); g.moveTo(320, 354); g.lineTo(352, 318); g.lineTo(385, 318); g.lineTo(418, 354); g.lineTo(398, 346); g.lineTo(380, 364); g.lineTo(362, 344); g.lineTo(344, 362); g.fill();
    g.fillStyle = N; g.beginPath(); g.moveTo(0, 330); g.bezierCurveTo(40, 190, 170, 150, 262, 232); g.bezierCurveTo(290, 262, 262, 300, 232, 286); g.bezierCurveTo(180, 262, 170, 340, 260, 420); g.bezierCurveTo(340, 470, 440, 440, 512, 400); g.lineTo(512, 600); g.lineTo(0, 600); g.fill(); g.strokeStyle = B; g.lineWidth = 13; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-10, 390 + i * 44); g.bezierCurveTo(60 + i * 12, 250 + i * 46, 150, 300 + i * 40, 230, 440 + i * 30); g.bezierCurveTo(320, 500 + i * 28, 430, 480 + i * 26, 530, 440 + i * 34); g.stroke(); } g.fillStyle = Wt; for (let i = 0; i < 46; i++) { const a = i / 45, x = 20 + a * 250, y = 318 - Math.sin(a * 2.5) * 152 + (a > .8 ? (a - .8) * 260 : 0); g.beginPath(); g.arc(x, y, 9 + (i * 7 % 9), 0, 7); g.fill(); } for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(200 + i * 9 % 100, 296 + i * 13 % 60, 5 + i % 4, 0, 7); g.fill(); }
  });
  const bw = .33, bh = .39, geo = new THREE.BoxGeometry(bw, bh, .07, 10, 10, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = y / bh + .5; p.setXYZ(i, x * (1.04 - k * .1) + Math.sin(y * 16) * .003, y - Math.abs(x) * .03 + Math.sin(x * 14) * .004, z * (1.15 - k * .95) * (1 - (2 * x / bw) ** 4 * .4) + Math.sin(x * 22 + y * 9) * .003); } geo.computeVertexNormals();
  bag.add(mesh(geo, mat(0xffffff, { map: t, roughness: .95, side: THREE.DoubleSide }), 0, -.36, 0)); const cl = mat(0xd9c9a6, { roughness: .95 }); for (const z of [-.012, .014]) bag.add(tube([[-.075, -.18, z], [-.062, -.08, z], [-.02, -.012, z * .4], [0, -.002, z * .3], [.02, -.012, z * .4], [.062, -.08, z], [.075, -.18, z]], .0085, cl, 26, 6)); bake(bag);
  hook.add(box(.074, .074, .008, M.steel, 0, 0, .004, { r: .004 }), tube([[0, .006, .006], [0, .008, .034], [0, -.012, .046], [0, -.018, .06], [0, -.004, .066]], .0055, M.metal, 16)); for (const a of [-1, 1])for (const b of [-1, 1]) hook.add(ball(.004, M.metal, a * .027, b * .027, .009, 8, 6)); bake(hook); hook.position.set(-1.1, .66, .03); scene.add(hook); add(bag, -1.1, .652, .082); 
}
/* ===== ひみつの とびら と 金庫 ===== */
export const secret = group(), safe = group(); export let safeTex;
{
  const w = .478, h = .8; secret.position.set(-1.88, .475, C.d - .042); secret.add(box(w, h, .02, M.post, w / 2, 0, 0, { s: .8 })); scene.add(secret); const f = C.d - .05; const s = mat(0x39424e, { roughness: .35, metalness: .7 }); safe.add(box(.36, .36, .3, s, 0, .18, 0, { r: .012, seg: 2 }));
  bake(safe); const d = keep(group(box(.32, .32, .02, mat(0x4d5968, { roughness: .3, metalness: .7 }), .16, 0, 0, { r: .008, seg: 2 }), (() => { const o = mesh(new THREE.TorusGeometry(.04, .007, 8, 24), M.metal, .16, -.06, .026); return o; })(), box(.07, .008, .01, M.metal, .16, -.06, .022), box(.008, .07, .01, M.metal, .16, -.06, .022))); bake(d); safeTex = canvasTex(256, 96, (g, W, H) => { g.fillStyle = '#081108'; g.fillRect(0, 0, W, H); text(g, '? ? ?', W / 2, H / 2 + 4, 62, '#6dff8e'); }); d.add(plane(.15, .056, glow(0xffffff, { map: safeTex, toneMapped: false }), .16, .075, .0115)); d.position.set(-.16, .18, .152); safe.add(d); safe.userData.door = d; add(safe, -1.64, .075, .27);
}
/* ===== 湯気 ===== */
export const steam = []; export const steamG = group(); scene.add(steamG);
{ const t = canvasTex(64, 64, g => { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); }); for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); s.raycast = () => { }; s.userData.p = i / 12; steam.push(s); steamG.add(s); } }
/* ===== 紙 ===== */
export function makePaper(tx, w = .2, h = .15) { const m = rawMat(0xffffff, { map: tx, side: THREE.DoubleSide }); const p = mesh(new THREE.PlaneGeometry(w, h, 6, 4), m); const a = p.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, .003 + (a.getX(i) / w) ** 2 * .012); p.geometry.computeVertexNormals(); return group(p); }
