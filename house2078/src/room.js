// 部屋：壁・床・天井・照明・カウンター・窓・ドア・トイレの箱
import { THREE, scene, M, T, mat, glow, box, cyl, ball, plane, tube, group, bake, keep, mesh, boxUV, canvasTex, text, rr, sketch, V3, patch, U } from './core.js';
export const R = { x0: -2.56, x1: 2.38, z0: 0, z1: 5.7, h: 2.42 };
export const toilet = group(); scene.add(toilet);
export const hall = group(); scene.add(hall);
export const TO = { x0: 1.20, x1: 2.48, z0: -2.0, z1: -.12, h: 2.3 };   // トイレ
export const DOOR = { x: 1.72, w: .87, h: 2.0 };
export const EXIT = { x: .16, w: .68, h: 1.66 };                         // 出口（274かいへ）
export const WIN = { x: -.68, y: 1.351, w: .84, h: .76 };
export const HALL = { x0: -.22, x1: 2.60, vx1: 1.18, vz0: -2.05, z0: -4.50, z1: -.12, h: 2.35, ex0: -.08, ex1: .98, ez0: -5.65 };
export const solids = [];    // {x0,x1,z0,z1,y1,on} 歩けない場所
export const surfs = [];     // 物を置ける面（見えない箱）
const hid = new THREE.MeshBasicMaterial({ visible: false });
export function surf(w, h, d, x, y, z, tag, parent = scene) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hid); m.position.set(x, y, z); m.userData = { surf: tag, keep: true }; parent.add(m); surfs.push(m); return m; }
export const solid = (x0, x1, z0, z1, y1 = 2) => { const s = { x0, x1, z0, z1, y1, on: true }; solids.push(s); return s; };

export const room = group(); scene.add(room);
const st = group(), WS = 1.35;
/* 床・天井・壁 */
{
  const W = R.x1 - R.x0, D = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = D / 2;
  const f = box(W, .1, D, M.floor, cx, -.05, cz, { r: 0, s: .85 }); st.add(f);
  st.add(box(W + .3, .1, D + .3, M.ceil, cx, R.h + .05, cz, { r: 0, s: .9, rot: true }));
  // 前の壁：窓・出口・トイレドアの穴をあける
  const sh = new THREE.Shape([[R.x0 - .15, 0], [R.x1 + .15, 0], [R.x1 + .15, R.h], [R.x0 - .15, R.h]].map(p => new THREE.Vector2(...p)));
  const hole = (x, y, w, h) => sh.holes.push(new THREE.Path([[x - w / 2, y], [x - w / 2, y + h], [x + w / 2, y + h], [x + w / 2, y]].map(p => new THREE.Vector2(...p))));
  hole(WIN.x, WIN.y - WIN.h / 2 + .02, WIN.w - .04, WIN.h - .04); hole(EXIT.x, 0, EXIT.w, EXIT.h); hole(DOOR.x, 0, DOOR.w, DOOR.h);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }); g.translate(0, 0, -.12); g.computeVertexNormals(); boxUV(g, WS, false, .13, .3); st.add(mesh(g, M.wall));
  st.add(box(.12, R.h, D, M.wall, R.x0 - .06, R.h / 2, cz, { r: 0, s: WS }), box(.12, R.h, D, M.wall, R.x1 + .06, R.h / 2, cz, { r: 0, s: WS }), box(W, R.h, .12, M.wall, cx, R.h / 2, R.z1 + .06, { r: 0, s: WS }));
  // まわりぶち・はば木・はり
  st.add(box(W, .085, .05, M.trim, cx, 2.30, .025, { r: .008 }), box(W, .04, .07, M.trim, cx, 2.37, .035, { r: .006 }));
  st.add(box(W, .085, .05, M.trim, cx, 2.30, R.z1 - .025, { r: .008 }));
  for (const x of [R.x0 + .025, R.x1 - .025]) st.add(box(.05, .085, D, M.trim, x, 2.30, cz, { r: .008, rot: true }));
  for (const x of [R.x0 + .012, R.x1 - .012]) st.add(box(.024, .09, D, M.trim, x, .045, cz, { rot: true }));
  const el = EXIT.x - EXIT.w / 2, er = EXIT.x + EXIT.w / 2, dl0 = DOOR.x - DOOR.w / 2, dr0 = DOOR.x + DOOR.w / 2;
  st.add(box(W, .09, .024, M.trim, cx, .045, R.z1 - .012), box(el - R.x0, .09, .024, M.trim, (el + R.x0) / 2, .045, .012), box(dl0 - er, .09, .024, M.trim, (dl0 + er) / 2, .045, .012), box(R.x1 - dr0, .09, .024, M.trim, (R.x1 + dr0) / 2, .045, .012));
  for (const x of [-2.28, -1.45, -.42, .62, 1.56, 2.25]) st.add(box(.09, .1, D, M.trim, x, 2.375, cz, { r: .006, rot: true }));
  // 壁の細いみぞ（板のつぎ目）
  const seam = mat(0x3a1a0c, { roughness: .9 }); for (const x of [-2.0, -1.14, .58]) st.add(box(.004, 2.2, .002, seam, x, 1.2, .001, { r: 0 }));
  for (const z of [1.1, 2.3, 3.5, 4.6]) for (const s of [R.x0 + .001, R.x1 - .001]) st.add(box(.002, 2.2, .004, seam, s, 1.2, z, { r: 0 }));
  for (const x of [-1.6, -.6, .45, 1.5]) st.add(box(.004, 2.2, .002, seam, x, 1.2, R.z1 - .001, { r: 0 }));
  surf(W + .2, .1, D + .2, cx, -.05, cz, 'floor');
  surf(.1, R.h, D, R.x0 - .05, R.h / 2, cz, 'wall'); surf(.1, R.h, D, R.x1 + .05, R.h / 2, cz, 'wall'); surf(W, R.h, .1, cx, R.h / 2, R.z1 + .05, 'wall'); surf(W, .1, D, cx, R.h + .05, cz, 'ceil');
  const dl = DOOR.x - DOOR.w / 2, wl = WIN.x - WIN.w / 2, wr = WIN.x + WIN.w / 2, wb = WIN.y - WIN.h / 2, wt = WIN.y + WIN.h / 2;
  const fw = (x0, x1, y0, y1) => surf(x1 - x0, y1 - y0, .1, (x0 + x1) / 2, (y0 + y1) / 2, -.05, 'wall');
  fw(R.x0, wl, 0, R.h); fw(wl, wr, wt, R.h); fw(wl, wr, 0, wb); fw(wr, el, 0, R.h); fw(el, er, EXIT.h, R.h); fw(er, dl, 0, R.h); fw(dl, DOOR.x + DOOR.w / 2, DOOR.h, R.h); fw(DOOR.x + DOOR.w / 2, R.x1, 0, R.h);
}
/* カウンター（つくえ：窓との間に 通れるすき間をあける） */
export const C = { x0: -1.9, x1: .83, z0: .70, d: .56, z1: 1.26, top: .92 };
{
  const L = C.x0, x1 = C.x1, z0 = C.z0, d = C.d, z1 = C.z1, top = C.top;
  // 天板：手前の左右のかどを丸くして、まわりを歩きやすくする
  const s = new THREE.Shape(), r = .07, rl = .045;
  s.moveTo(L, 0); s.lineTo(x1, 0); s.lineTo(x1, d - r); s.quadraticCurveTo(x1, d, x1 - r, d); s.lineTo(L + rl, d); s.quadraticCurveTo(L, d, L, d - rl); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .034, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(Math.PI / 2); g.translate(0, top - .006, z0); g.computeVertexNormals(); boxUV(g, .75, false, .2, .1); const tp = mesh(g, M.desk); st.add(tp);
  st.add(box(x1 - L, .032, .018, M.trim, (L + x1) / 2, top + .016, z0 + .01, { r: .004 }));           // 奥の立ち上がり
  const f = d - .03, by = .07, ty = top - .04, zf = z0 + f / 2;
  st.add(box(x1 - L - .03, by, f, M.post, (L + x1 - .03) / 2, by / 2, zf, { rot: true }));
  const post = (a, b) => st.add(box(b - a, ty - by, f, M.post, (a + b) / 2, (ty + by) / 2, zf));
  post(-1.4, -1.318); post(-.745, -.727); post(.58, x1 - .02); st.add(box(.016, ty - by, f, M.post, -.005, (ty + by) / 2, zf - .002));
  st.add(box(.7, .018, f, M.trim, -.37, .5, zf), box(.57, .018, f, M.trim, .29, .5, zf), box(1.3, .02, f, M.trim, -.07, ty - .008, zf - .004));
  // 後ろから見ても きれいな木目の背板＋内側の暗い板
  st.add(box(x1 - L - .02, ty - by, .02, M.desk, (L + x1) / 2, (ty + by) / 2, z0 + .012, { r: .003, s: .8 }));
  st.add(box(x1 - L - .06, ty - by, .012, M.dark, (L + x1) / 2, (ty + by) / 2, z0 + .026, { r: 0 }));
  st.add(box(.024, ty - by, f, M.post, L + .012, (ty + by) / 2, zf));
  surf(x1 - L, .1, d, (L + x1) / 2, top - .05, z0 + d / 2, 'desk'); surf(.56, .06, f, -1.03, .04, zf, 'niche');
  solid(L, x1 + .01, z0, z1 + .02, top);
}
/* 窓 */
export const glass = new THREE.MeshBasicMaterial({ color: 0x9cc4ff, transparent: true, opacity: .045, depthWrite: false });
{
  const { x, y, w, h } = WIN, b = M.blue, t = .042;
  const bar = (bw, bh, bx, by, bd = .07, bz = .008) => st.add(box(bw, bh, bd, b, x + bx, y + by, bz, { r: .006, seg: 2 }));
  bar(w, t, 0, h / 2 - t / 2, .1); bar(w, t, 0, -h / 2 + t / 2, .1); bar(t, h, -w / 2 + t / 2, 0, .1); bar(t, h, w / 2 - t / 2, 0, .1); bar(.022, h - .06, .012, 0, .04, -.03); bar(w - .06, .022, 0, .03, .04, -.03);
  st.add(box(w + .02, .02, .1, M.trim, x, y - h / 2 - .005, .05, { r: .004 }));
  const gl = keep(plane(w - .05, h - .05, glass, x, y, -.04)); gl.renderOrder = 6; gl.userData.noline = true; room.add(gl);
  room.add(sketch(w, h, [296, 352, 642, 704], x, y, .066));
}
/* 照明 */
const bulbM = glow(0xfff0d0); export const lights = {}; export const lampMats = [bulbM];
for (const [x, z] of [[-1.12, .75], [.55, .75], [-.05, 2.7], [.5, 4.65]]) { st.add(cyl(.1, .1, .014, M.metal, x, 2.415, z)); const e = keep(cyl(.078, .078, .012, bulbM, x, 2.408, z)); room.add(e); }
{
  // 灯りの「置き場所と強さ」だけを持つ（計算は core.js の軽い照明）
  const p = (c, i, d, x, y, z, k = 1.7) => ({ color: new THREE.Color(c), intensity: i, distance: d, decay: k, position: V3(x, y, z) });
  lights.hemi = { color: new THREE.Color(0xfff0dd), ground: new THREE.Color(0x7a5a40), intensity: .8 };
  lights.main = p(0xffe8d0, 15, 9, -.05, 2.36, 2.7, 1.6); lights.a = p(0xffd2a4, 1.45, 3.8, -1.12, 2.22, .75); lights.b = p(0xffd2a4, 1.5, 4.0, .55, 2.22, .78); lights.back = p(0xffe4c6, 3.4, 5.8, .55, 2.2, 4.75);
  lights.win = p(0xbfd9ff, 0, 5, WIN.x - .03, 1.62, .5, 1.6); lights.toilet = p(0xfff2dd, 0, 3.4, (TO.x0 + TO.x1) / 2, 2.0, -1.0); lights.hall = p(0xf2f7ff, 3.8, 8.8, .95, 2.2, -3.0, 1.35); lights.list = [lights.main, lights.a, lights.b, lights.back, lights.win, lights.toilet, lights.hall];
}
/* 出口ドア（左ちょうつがい・274かいの ろうかへ 外開き） */
export const exitDoor = group(); exitDoor.position.set(EXIT.x - EXIT.w / 2, 0, -.10); export const exitSolid = solid(EXIT.x - EXIT.w / 2, EXIT.x + EXIT.w / 2, -.14, .03, 1.8);
{
  const w = EXIT.w, h = EXIT.h, x = EXIT.x, fr = (a, b, c, d) => st.add(box(a, b, .15, mat(0x464a50, { roughness: .45, metalness: .3 }), c, d, -.055, { r: .005 }));
  fr(.04, h + .04, x - w / 2 - .018, (h + .04) / 2); fr(.04, h + .04, x + w / 2 + .018, (h + .04) / 2); fr(w + .076, .04, x, h + .02);
  // 出口の看板（ドアの上）
  const sg = canvasTex(512, 160, (g, W, H) => { g.fillStyle = '#f2f0e6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2d3338'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14); text(g, '出  口', W / 2, H / 2 + 4, 108, '#1e2428'); });
  st.add(box(w + .04, .165, .022, mat(0x3a3e44, { roughness: .6 }), x, h + .115, .011, { r: .004 }), plane(w + .01, .145, mat(0xffffff, { map: sg, roughness: .82 }), x, h + .115, .023));
  // ドア本体（ダークグレーのマンション玄関ドア）
  const dm = mat(0x3b4048, { roughness: .42, metalness: .38 }), dm2 = mat(0x2d3239, { roughness: .45, metalness: .35 });
  const d = group(box(w - .01, h - .012, .042, dm, w / 2, h / 2, 0, { r: .004 }));
  d.add(box(w - .14, .58, .006, dm2, w / 2, 1.18, .022, { r: .003 }), box(w - .14, .54, .006, dm2, w / 2, .45, .022, { r: .003 }));
  d.add(cyl(.011, .011, .008, M.metal, w / 2, 1.32, .022).rotateX(Math.PI / 2), cyl(.006, .006, .01, M.black, w / 2, 1.32, .024).rotateX(Math.PI / 2)); // のぞき穴
  for (const s of [1, -1]) { d.add(box(.034, .12, .01, M.metal, w - .072, .88, s * .025, { r: .004 }), box(.095, .018, .018, M.metal, w - .102, .88, s * .054, { r: .005 }), cyl(.01, .01, .03, M.metal, w - .072, .88, s * .038).rotateX(Math.PI / 2)); }
  for (const y of [.26, 1.42]) d.add(cyl(.008, .008, .11, M.steel, -.004, y, -.022));
  // 廊下側から見た部屋番号プレート（27401）
  const pn = canvasTex(320, 128, (g, W, H) => { g.fillStyle = '#242930'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d4b46a'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); text(g, '27401', W / 2, 48, 52, '#f7e5b4'); text(g, 'けんちゃんハウス', W / 2, 98, 28, '#e8eef5', { max: 290 }); });
  const pl = plane(.24, .096, mat(0xffffff, { map: pn, roughness: .3 }), w / 2, 1.32, -.0225); pl.rotation.y = Math.PI; d.add(pl);
  bake(d); exitDoor.add(d); scene.add(exitDoor);
}
/* ドア（右がわに ちょうつがい） */
export const door = group(); door.position.set(DOOR.x + DOOR.w / 2, 0, -.02); export const doorSolid = solid(DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, -.12, .03, 2); 
{
  const w = DOOR.w, h = DOOR.h, x = DOOR.x, fr = (a, b, c, d) => st.add(box(a, b, .16, M.post, c, d, -.055, { r: .006 }));
  fr(.05, h + .05, x - w / 2 - .022, (h + .05) / 2); fr(.05, h + .05, x + w / 2 + .022, (h + .05) / 2); fr(w + .094, .05, x, h + .025);
  const d = group(box(w - .01, h - .012, .036, M.door, -w / 2, h / 2, 0, { r: .003, s: .75 }));
  for (const s of [1, -1]) { d.add(cyl(.034, .034, .008, M.metal, -w + .085, 1.075, s * .022).rotateX(Math.PI / 2), cyl(.012, .014, .035, M.metal, -w + .085, 1.075, s * .038).rotateX(Math.PI / 2)); const k = ball(.03, M.metal, -w + .085, 1.075, s * .064); k.scale.z = .72; d.add(k); }
  for (const y of [.3, 1.74]) d.add(cyl(.009, .009, .13, M.steel, .004, y, .022), box(.03, .12, .004, M.steel, -.014, y, .02));
  d.add(box(.182, .222, .008, M.white, -w / 2 - .01, 1.742, .022, { r: .004 }));
  const sign = canvasTex(256, 312, (g, W, H) => { g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, W, H); g.fillStyle = '#1247a8'; g.beginPath(); g.arc(128, 52, 24, 0, 7); g.fill(); rr(g, 86, 84, 84, 106, 22); g.fill(); rr(g, 68, 88, 20, 92, 10); g.fill(); rr(g, 168, 88, 20, 92, 10); g.fill(); rr(g, 97, 150, 28, 132, 9); g.fill(); rr(g, 131, 150, 28, 132, 9); g.fill(); });
  d.add(plane(.172, .212, mat(0xffffff, { map: sign, roughness: .4 }), -w / 2 - .01, 1.742, .0265)); bake(d); door.add(d, sketch(w - .02, h - .02, [1140, 318, 1470, 742], -w / 2, h / 2, .0285)); scene.add(door);
}
/* トイレの箱 */
{
  const tile = canvasTex(256, 256, (g, W) => { g.fillStyle = '#e4ecef'; g.fillRect(0, 0, W, W); g.fillStyle = '#f8fbfb'; for (let i = 0; i < 4; i++)for (let j = 0; j < 4; j++) { rr(g, i * 64 + 2, j * 64 + 2, 60, 60, 5); g.fill(); } }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  const ft = canvasTex(256, 256, (g, W) => { for (let i = 0; i < 4; i++)for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#9fc3d6' : '#eef4f5'; g.fillRect(i * 64, j * 64, 64, 64); } g.strokeStyle = '#cfdcdf'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 64, -9, 0, 300); g.strokeRect(-9, i * 64, 300, 0); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
  const tw = mat(0xffffff, { map: tile, roughness: .25 }), tf = mat(0xffffff, { map: ft, roughness: .3 }), up = mat(0xf1e6d2, { roughness: .9 }), o = { r: 0, s: 1.6 };
  const st = group(); toilet.add(st); const { x0, x1, z0, z1, h } = TO, W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hh = 1.15;
  st.add(box(W, .1, D, tf, cx, -.05, cz, { r: 0, s: 1.25 }), box(W, .1, D, up, cx, h + .05, cz, { r: 0 }));
  st.add(box(DOOR.w, .1, .14, M.trim, DOOR.x, -.048, -.06, { r: 0 }));
  { const pl = (hgt, y, m, k) => { const g = new THREE.PlaneGeometry(D, hgt); g.rotateY(Math.PI / 2); boxUV(g, k); st.add(mesh(g, m, x0, y, cz)); }; pl(hh, hh / 2, tw, 1.6); pl(h - hh, (h + hh) / 2, up, 1); pl(.04, hh + .001, M.trim, .9); st.children[st.children.length - 1].position.x += .004; }
  for (const [a, b, c, d, e] of [[.1, D, x1 + .05, cz, 0], [W, .1, cx, z0 - .05, 1]]) { st.add(box(a, hh, b, tw, c, hh / 2, d, o), box(a, h - hh, b, up, c, (h + hh) / 2, d, { r: 0 })); st.add(box(e ? W : .02, .04, e ? .02 : D, M.trim, c + (e ? 0 : Math.sign(cx - c) * .055), hh, d + (e ? .055 : 0))); }
  for (const [a, b] of [[x0, DOOR.x - DOOR.w / 2 - .04], [DOOR.x + DOOR.w / 2 + .04, x1]]) st.add(box(b - a, h, .01, up, (a + b) / 2, h / 2, z1 - .005, { r: 0 }));
  st.add(box(DOOR.w + .1, h - DOOR.h - .05, .01, up, DOOR.x, (h + DOOR.h + .05) / 2, z1 - .005, { r: 0 }));
  surf(W, .1, D, cx, -.05, cz, 'floor'); surf(.1, h, D, x0 - .05, h / 2, cz, 'wall'); surf(.1, h, D, x1 + .05, h / 2, cz, 'wall'); surf(W, h, .1, cx, h / 2, z0 - .05, 'wall'); bake(st, .34);
}
/* 274かいの ろうか（出口の そと：エレベーターホール＆階段ホール） */
{
  const flT = canvasTex(256, 256, (g, W) => { g.fillStyle = '#d4d8de'; g.fillRect(0, 0, W, W); for (let i = 0; i < 4; i++)for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#e4e7ec' : '#d8dde3'; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }); flT.wrapS = flT.wrapT = THREE.RepeatWrapping;
  const hw = mat(0xe6e4dc, { roughness: .75 }), hwl = mat(0xb8bec6, { roughness: .6 }), hf = mat(0xffffff, { map: flT, roughness: .38 }), hc = mat(0xf0f1f4, { roughness: .85 });
  const hs = group(); hall.add(hs); const { x0, x1, vx1, vz0, z0, z1, h, ex0, ex1, ez0 } = HALL;
  // 床（玄関ホール＋メインロビー ※右下の下り階段穴 [1.55..2.60, -4.50..-3.32] を避ける）
  const vW = vx1 - x0, vD = z1 - vz0, lW = x1 - x0, lD = vz0 - z0;
  hs.add(box(vW, .1, vD, hf, (x0 + vx1) / 2, -.05, (vz0 + z1) / 2, { r: 0, s: 1.2 }));
  hs.add(box(1.55 - x0, .1, lD, hf, (x0 + 1.55) / 2, -.05, (z0 + vz0) / 2, { r: 0, s: 1.2 }));
  hs.add(box(x1 - 1.55, .1, vz0 - (-3.32), hf, (1.55 + x1) / 2, -.05, (-3.32 + vz0) / 2, { r: 0, s: 1.2 }));
  hs.add(box(EXIT.w, .1, .14, hwl, EXIT.x, -.048, -.06, { r: 0 }));
  // 天井（廊下＋ロビー）
  hs.add(box(vW, .1, vD, hc, (x0 + vx1) / 2, h + .05, (vz0 + z1) / 2, { r: 0 }), box(lW, .1, lD, hc, (x0 + x1) / 2, h + .05, (z0 + vz0) / 2, { r: 0 }));
  // 廊下LED照明
  const hlm = glow(0xf5faff); for (const [lx, lz] of [[.45, -1.1], [.45, -3.2], [1.95, -3.2]]) hs.add(box(.56, .016, .18, hlm, lx, h - .008, lz, { r: .004 }));
  // 壁（左・玄関右・トイレ裏・ロビー右・入口まわり）
  const wallH = (w, d, x, z) => { hs.add(box(w, .95, d, hwl, x, .475, z, { r: 0 }), box(w, h - .95, d, hw, x, .95 + (h - .95) / 2, z, { r: 0 })); };
  wallH(.08, z1 - z0, x0 - .04, (z0 + z1) / 2);                    // 左壁
  wallH(.04, z1 - vz0, vx1 + .02, (vz0 + z1) / 2);                  // 玄関右壁（トイレの隣）
  wallH(x1 - vx1, .06, (vx1 + x1) / 2, vz0 + .03);                  // トイレ裏壁
  wallH(.08, vz0 - z0, x1 + .04, (z0 + vz0) / 2);                   // ロビー右壁
  // 入口まわりの裏壁（z = -.12）
  hs.add(box(EXIT.x - EXIT.w / 2 - x0, h, .02, hw, (x0 + EXIT.x - EXIT.w / 2) / 2, h / 2, z1 - .01, { r: 0 }));
  hs.add(box(vx1 - (EXIT.x + EXIT.w / 2), h, .02, hw, (vx1 + EXIT.x + EXIT.w / 2) / 2, h / 2, z1 - .01, { r: 0 }));
  hs.add(box(EXIT.w + .04, h - EXIT.h, .02, hw, EXIT.x, (h + EXIT.h) / 2, z1 - .01, { r: 0 }));
  // 奥の壁（エレベーター開口 x = 0.00..0.90, y = 0..2.02 をあける）
  const bw = new THREE.Shape([[x0 - .05, -1.8], [x1 + .05, -1.8], [x1 + .05, h], [x0 - .05, h]].map(p => new THREE.Vector2(...p)));
  bw.holes.push(new THREE.Path([[0, 0], [0, 2.02], [.9, 2.02], [.9, 0]].map(p => new THREE.Vector2(...p))));
  const bg = new THREE.ExtrudeGeometry(bw, { depth: .08, bevelEnabled: false }); bg.translate(0, 0, z0 - .08); bg.computeVertexNormals();
  hs.add(mesh(bg, hw));
  // 下り階段の深い壁（落ちないように見せる吹き抜け）
  hs.add(box(x1 - 1.55, 1.8, .06, hwl, (1.55 + x1) / 2, -.9, -3.32, { r: 0 }), box(.06, 1.8, -3.32 - z0, hwl, 1.55, -.9, (z0 - 3.32) / 2, { r: 0 }), box(.08, 1.8, -3.32 - z0, hwl, x1 + .04, -.9, (z0 - 3.32) / 2, { r: 0 }), box(x1 - 1.55, .1, -3.32 - z0, mat(0x5a606a), (1.55 + x1) / 2, -1.75, (z0 - 3.32) / 2, { r: 0 }));
  // エレベーターかご内部（x = -.08..0.98, z = -5.65..-4.50）
  const eW = ex1 - ex0, eD = z0 - ez0, ecx = (ex0 + ex1) / 2, ecz = (ez0 + z0) / 2, eh = 2.22;
  const ew = mat(0xd8ccb8, { roughness: .42 }), ef = mat(0x4c525c, { roughness: .55 });
  hs.add(box(eW, .1, eD, ef, ecx, -.05, ecz, { r: 0 }), box(eW, .1, eD, hc, ecx, eh + .05, ecz, { r: 0 }));
  hs.add(box(.06, eh, eD, ew, ex0 - .03, eh / 2, ecz, { r: 0 }), box(.06, eh, eD, ew, ex1 + .03, eh / 2, ecz, { r: 0 }), box(eW, eh, .06, ew, ecx, eh / 2, ez0 - .03, { r: 0 }));
  hs.add(box(.76, .014, .76, glow(0xfff8e6), ecx, eh - .008, ecz, { r: .004 }));
  // かご内の手すり
  hs.add(cyl(.014, .014, eW - .14, M.metal, ecx, .88, ez0 + .06).rotateZ(Math.PI / 2));
  surf(vW, .1, vD, (x0 + vx1) / 2, -.05, (vz0 + z1) / 2, 'floor', hall);
  surf(lW, .1, lD, (x0 + x1) / 2, -.05, (z0 + vz0) / 2, 'floor', hall);
  surf(eW, .1, eD, ecx, -.05, ecz, 'floor', hall);
  bake(hs, .25);
}
/* かどの うすい影（それらしく見せる） */
const aoT = canvasTex(8, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(20,6,0,.62)'); l.addColorStop(.3, 'rgba(20,6,0,.26)'); l.addColorStop(1, 'rgba(20,6,0,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
export const aoM = patch(new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), 'ao');
function ao(w, h, x, y, z, rx, ry, rz) { const m = plane(w, h, aoM, x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); st.add(m); }
{
  const cz = R.z1 / 2, D = R.z1, cx = (R.x0 + R.x1) / 2, W = R.x1 - R.x0, dl = DOOR.x - DOOR.w / 2;
  ao(D, .35, R.x0 + .175, .002, cz, -Math.PI / 2, Math.PI / 2, 0); ao(D, .35, R.x1 - .175, .002, cz, -Math.PI / 2, -Math.PI / 2, 0); ao(W, .35, cx, .002, D - .175, -Math.PI / 2, Math.PI, 0);
  ao(dl - R.x0, .32, (R.x0 + dl) / 2, .002, .16, -Math.PI / 2, 0, 0);
  ao(C.x1 - C.x0, .38, (C.x1 + C.x0) / 2, .002, C.z1 + .18, -Math.PI / 2, 0, 0);
  ao(C.x1 - C.x0, .28, (C.x1 + C.x0) / 2, .002, C.z0 - .14, -Math.PI / 2, Math.PI, 0);
  ao(C.d, .24, C.x0 - .12, .002, C.z0 + C.d / 2, -Math.PI / 2, -Math.PI / 2, 0);
  ao(C.d, .24, C.x1 + .12, .002, C.z0 + C.d / 2, -Math.PI / 2, Math.PI / 2, 0);
  ao(W, .3, cx, 2.105, .003, 0, 0, 0); ao(D, .3, R.x0 + .003, 2.105, cz, 0, Math.PI / 2, 0); ao(D, .3, R.x1 - .003, 2.105, cz, 0, -Math.PI / 2, 0); ao(W, .3, cx, 2.105, D - .003, 0, Math.PI, 0);
  ao(C.x1 - C.x0, .1, (C.x1 + C.x0) / 2, C.top + .001, C.z0 + .065, -Math.PI / 2, 0, 0); ao(R.h, .25, R.x0 + .125, R.h / 2, .003, 0, 0, Math.PI / 2);
  ao(.56, .3, -1.03, .73, C.z0 + .035, 0, 0, 0); ao(.56, .25, .29, .37, C.z0 + .035, 0, 0, 0);
}
/* 物の下の まるい影 */
const blT = canvasTex(64, 64, (g) => { const l = g.createRadialGradient(32, 32, 4, 32, 32, 32); l.addColorStop(0, 'rgba(15,5,0,.6)'); l.addColorStop(.55, 'rgba(15,5,0,.32)'); l.addColorStop(1, 'rgba(15,5,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });
export const blobM = patch(new THREE.MeshBasicMaterial({ map: blT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 'ao');
export const shadeM = patch(new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, g => { g.shadowColor = 'rgba(12,4,0,.75)'; g.shadowBlur = 9; g.shadowOffsetX = 100; g.fillRect(-88, 12, 40, 40); }), transparent: true, depthWrite: false }), 'ao');
/** 壁かけの物の うしろの影 */
export function wallShade(w, h, drop = .02) { const m = plane(w * 1.6, h * 1.6, shadeM, 0, -drop, .0015); m.userData = { keep: true, noline: true, nohl: true, blob: true, stay: true }; m.raycast = () => { }; return m; }
export function blob(w, d) { const m = plane(w, d, blobM, 0, .0015, 0); m.rotation.x = -Math.PI / 2; m.userData = { keep: true, noline: true, nohl: true, blob: true }; m.raycast = () => { }; return m; }
bake(st, .27); st.traverse(o => { if (o.isMesh) o.renderOrder = 1; }); room.add(st);        // 部屋の箱は、小物の あとに描く（重ね塗りをへらす）
