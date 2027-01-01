// 部屋：壁・床・天井・照明・カウンター・窓・ドア・トイレ・試着室・お風呂・274階廊下＆外階段
import { THREE, scene, M, T, mat, glow, box, cyl, ball, plane, tube, group, bake, keep, mesh, boxUV, canvasTex, text, rr, sketch, V3, patch, U } from './core.js';
export const R = { x0: -2.56, x1: 2.38, z0: 0, z1: 5.7, h: 2.42 };
export const floorState = { fl: 274, stairFl: 274 };
export const toilet = group(); scene.add(toilet);
export const hall = group(); scene.add(hall);
export const fit = group(); scene.add(fit);       // 試着室
export const bath = group(); scene.add(bath);     // お風呂
export const ext = group(); scene.add(ext);       // 274階 外階段
export const extTopCap = group(); ext.add(extTopCap); // 274F 最上階専用パーツ
export const extMid = group(); extMid.visible = false; ext.add(extMid); // 途中階（部屋なし）パーツ
export const elevCab = group(); elevCab.userData.shared = true; scene.add(elevCab); // 274F/1F 共通エレベーターかご
export const floor1 = group(); floor1.visible = false; floor1.userData.shared = true; scene.add(floor1); // 1F エントランス＆市川JCT
export const TO = { x0: 1.20, x1: 2.48, z0: -2.0, z1: -.12, h: 2.3 };    // トイレ
export const DOOR = { x: 1.72, w: .87, h: 2.0 };
export const EXIT = { x: .16, w: .68, h: 1.66 };                          // 出口（274かいへ）
export const WIN = { x: -.68, y: 1.351, w: .84, h: .76 };
export const FIT_D = { z: 1.30, w: .86, h: 1.98 };                        // 試着室入口（東壁：中の大きな鏡と一直線）
export const FIT = { x0: 2.50, x1: 4.36, z0: .52, z1: 2.08, h: 2.32 };    // 試着室（奥行を広げて全身が鏡にうつる）
export const BATH_D = { z: 4.54, w: .80, h: 1.98 };                       // お風呂入口（東壁：棚とキッチンの間）
export const BATH = { x0: 2.50, x1: 5.18, z0: 3.12, z1: 5.68, h: 2.34 };  // お風呂
export const HALL = { x0: -.22, x1: 1.65, vx1: 1.18, vz0: -2.05, z0: -4.50, z1: -.12, h: 2.35, ex0: -.08, ex1: .98, ez0: -5.65 };
export const EXT_D = { z: -3.39, w: .84, h: 2.00 };                       // 外階段への非常扉（廊下東壁 x=1.65）
export const EXT = { x0: 1.77, x1: 4.78, z0: -4.55, z1: -2.12 };          // 274階 外階段デッキ＆下り階段
/** 座標 (x, z) が属する空間ID（room / wc / hall / ext / fit / bath / lobby1 / jct）を返す共通関数 */
export function zoneAt(x, z) {
  if (floorState.fl === 1) return z < -.46 ? 'lobby1' : 'jct';
  if (z < -.04) {
    if (x >= TO.x0 - .05 && x <= TO.x1 + .05 && z > TO.z0 - .05) return 'wc';
    if (z < -2.02 && x > HALL.x1 + .03) return 'ext';
    return 'hall';
  }
  if (x > R.x1 + .03) return z < 2.6 ? 'fit' : 'bath';
  return 'room';
}
/** 空間IDごとの境界ボックス [x0, x1, z0, z1, 天井高さ] */
export function zoneBox(id) {
  switch (id) {
    case 'wc': return [TO.x0, TO.x1, TO.z0, TO.z1, TO.h];
    case 'hall': return [HALL.x0, HALL.x1, HALL.z0, HALL.z1, HALL.h];
    case 'ext': return [EXT.x0, EXT.x1, EXT.z0, EXT.z1, 99];
    case 'fit': return [FIT.x0, FIT.x1, FIT.z0, FIT.z1, FIT.h];
    case 'bath': return [BATH.x0, BATH.x1, BATH.z0, BATH.z1, BATH.h];
    case 'lobby1': return [-3.2, 4.2, -5.65, -.46, 3.2];
    case 'jct': return [-10, 11, -.46, 7.5, 99];
    default: return [R.x0, R.x1, R.z0, R.z1, R.h];
  }
}
/** 外階段（下り専用折り返し18段 = 1フロア 2.88m）の床の高さ */
export function stairY(x, z, y) {
  if (x < 2.76) return y < -1.1 ? -2.88 : 0;
  if (x >= 4.02) return -1.44;
  if (z < -3.31) {
    const k = Math.max(0, Math.min(8, Math.floor((x - 2.76) / .14)));
    return -(k + 1) * .16;
  }
  const k = Math.max(0, Math.min(8, Math.floor((4.02 - x) / .14)));
  return -1.44 - (k + 1) * .16;
}
export const solids = [];    // {x0,x1,z0,z1,y1,fl,y0,on} 歩けない場所
export const surfs = [];     // 物を置ける面（見えない箱）
const hid = new THREE.MeshBasicMaterial({ visible: false });
export function surf(w, h, d, x, y, z, tag, parent = scene) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hid); m.position.set(x, y, z); m.userData = { surf: tag, keep: true }; parent.add(m); surfs.push(m); return m; }
export const solid = (x0, x1, z0, z1, y1 = 2, fl = 274, y0 = -99) => { const s = { x0, x1, z0, z1, y1, fl, y0, on: true }; solids.push(s); return s; };

export const room = group(); scene.add(room);
const st = group(), WS = 1.35;
/* 床・天井・壁 */
{
  const W = R.x1 - R.x0, D = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = D / 2;
  const f = box(W, .1, D, M.floor, cx, -.05, cz, { r: 0, s: .85 }); st.add(f);
  st.add(box(W + .3, .1, D + .3, M.ceil, cx, R.h + .05, cz, { r: 0, s: .9, rot: true }));
  // 前の壁：窓・出口・トイレドアの穴をあける
  const sh = new THREE.Shape([[R.x0 - .15, 0], [R.x1 + .15, 0], [R.x1 + .15, R.h], [R.x0 - .15, R.h]].map(p => new THREE.Vector2(...p)));
  const hole = (s, x, y, w, h) => s.holes.push(new THREE.Path([[x - w / 2, y], [x - w / 2, y + h], [x + w / 2, y + h], [x + w / 2, y]].map(p => new THREE.Vector2(...p))));
  hole(sh, WIN.x, WIN.y - WIN.h / 2 + .02, WIN.w - .04, WIN.h - .04); hole(sh, EXIT.x, 0, EXIT.w, EXIT.h); hole(sh, DOOR.x, 0, DOOR.w, DOOR.h);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }); g.translate(0, 0, -.12); g.computeVertexNormals(); boxUV(g, WS, false, .13, .3); st.add(mesh(g, M.wall));
  // 東の壁（x = R.x1）：試着室とお風呂の2つの開口部をあける
  const esh = new THREE.Shape([[0, 0], [D, 0], [D, R.h], [0, R.h]].map(p => new THREE.Vector2(...p)));
  hole(esh, FIT_D.z, 0, FIT_D.w, FIT_D.h);
  hole(esh, BATH_D.z, 0, BATH_D.w, BATH_D.h);
  const eg = new THREE.ExtrudeGeometry(esh, { depth: .12, bevelEnabled: false });
  eg.rotateY(-Math.PI / 2); eg.translate(R.x1 + .12, 0, 0); eg.computeVertexNormals(); boxUV(eg, WS, false, .27, .15); st.add(mesh(eg, M.wall));
  // 西の壁・後ろの壁
  st.add(box(.12, R.h, D, M.wall, R.x0 - .06, R.h / 2, cz, { r: 0, s: WS }), box(W, R.h, .12, M.wall, cx, R.h / 2, R.z1 + .06, { r: 0, s: WS }));
  // まわりぶち・はば木・はり
  st.add(box(W, .085, .05, M.trim, cx, 2.30, .025, { r: .008 }), box(W, .04, .07, M.trim, cx, 2.37, .035, { r: .006 }));
  st.add(box(W, .085, .05, M.trim, cx, 2.30, R.z1 - .025, { r: .008 }));
  for (const x of [R.x0 + .025, R.x1 - .025]) st.add(box(.05, .085, D, M.trim, x, 2.30, cz, { r: .008, rot: true }));
  st.add(box(.024, .09, D, M.trim, R.x0 + .012, .045, cz, { rot: true }));
  // 東壁のはば木（試着室・お風呂の開口をよける）
  const fl0 = FIT_D.z - FIT_D.w / 2, fr0 = FIT_D.z + FIT_D.w / 2, bl0 = BATH_D.z - BATH_D.w / 2, br0 = BATH_D.z + BATH_D.w / 2;
  st.add(
    box(.024, .09, fl0, M.trim, R.x1 - .012, .045, fl0 / 2, { rot: true }),
    box(.024, .09, bl0 - fr0, M.trim, R.x1 - .012, .045, (bl0 + fr0) / 2, { rot: true }),
    box(.024, .09, D - br0, M.trim, R.x1 - .012, .045, (D + br0) / 2, { rot: true })
  );
  const el = EXIT.x - EXIT.w / 2, er = EXIT.x + EXIT.w / 2, dl0 = DOOR.x - DOOR.w / 2, dr0 = DOOR.x + DOOR.w / 2;
  st.add(box(W, .09, .024, M.trim, cx, .045, R.z1 - .012), box(el - R.x0, .09, .024, M.trim, (el + R.x0) / 2, .045, .012), box(dl0 - er, .09, .024, M.trim, (dl0 + er) / 2, .045, .012), box(R.x1 - dr0, .09, .024, M.trim, (R.x1 + dr0) / 2, .045, .012));
  for (const x of [-2.28, -1.45, -.42, .62, 1.56, 2.25]) st.add(box(.09, .1, D, M.trim, x, 2.375, cz, { r: .006, rot: true }));
  // 壁の細いみぞ（板のつぎ目）
  const seam = mat(0x3a1a0c, { roughness: .9 }); for (const x of [-2.0, -1.14, .58]) st.add(box(.004, 2.2, .002, seam, x, 1.2, .001, { r: 0 }));
  for (const z of [1.1, 2.3, 3.5, 4.6]) st.add(box(.002, 2.2, .004, seam, R.x0 + .001, 1.2, z, { r: 0 }));
  for (const z of [2.3, 3.5]) st.add(box(.002, 2.2, .004, seam, R.x1 - .001, 1.2, z, { r: 0 }));
  for (const x of [-1.6, -.6, .45, 1.5]) st.add(box(.004, 2.2, .002, seam, x, 1.2, R.z1 - .001, { r: 0 }));
  surf(W + .2, .1, D + .2, cx, -.05, cz, 'floor');
  surf(.1, R.h, D, R.x0 - .05, R.h / 2, cz, 'wall'); surf(W, R.h, .1, cx, R.h / 2, R.z1 + .05, 'wall'); surf(W, .1, D, cx, R.h + .05, cz, 'ceil');
  // 東壁の置ける面（試着室・お風呂の開口をよける）
  const ew = (z0, z1, y0, y1) => surf(.1, y1 - y0, z1 - z0, R.x1 + .05, (y0 + y1) / 2, (z0 + z1) / 2, 'wall');
  ew(0, fl0, 0, R.h); ew(fl0, fr0, FIT_D.h, R.h); ew(fr0, bl0, 0, R.h); ew(bl0, br0, BATH_D.h, R.h); ew(br0, D, 0, R.h);
  const dl = DOOR.x - DOOR.w / 2, wl = WIN.x - WIN.w / 2, wr = WIN.x + WIN.w / 2, wb = WIN.y - WIN.h / 2, wt = WIN.y + WIN.h / 2;
  const fw = (x0, x1, y0, y1) => surf(x1 - x0, y1 - y0, .1, (x0 + x1) / 2, (y0 + y1) / 2, -.05, 'wall');
  fw(R.x0, wl, 0, R.h); fw(wl, wr, wt, R.h); fw(wl, wr, 0, wb); fw(wr, el, 0, R.h); fw(el, er, EXIT.h, R.h); fw(er, dl, 0, R.h); fw(dl, DOOR.x + DOOR.w / 2, DOOR.h, R.h); fw(DOOR.x + DOOR.w / 2, R.x1, 0, R.h);
}
/* カウンター（つくえ：窓との間に 通れるすき間をあける） */
export const C = { x0: -1.9, x1: .83, z0: .70, d: .56, z1: 1.26, top: .92 };
{
  const L = C.x0, x1 = C.x1, z0 = C.z0, d = C.d, z1 = C.z1, top = C.top;
  const s = new THREE.Shape(), r = .07, rl = .045;
  s.moveTo(L, 0); s.lineTo(x1, 0); s.lineTo(x1, d - r); s.quadraticCurveTo(x1, d, x1 - r, d); s.lineTo(L + rl, d); s.quadraticCurveTo(L, d, L, d - rl); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .034, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(Math.PI / 2); g.translate(0, top - .006, z0); g.computeVertexNormals(); boxUV(g, .75, false, .2, .1); const tp = mesh(g, M.desk); st.add(tp);
  st.add(box(x1 - L, .032, .018, M.trim, (L + x1) / 2, top + .016, z0 + .01, { r: .004 }));
  const f = d - .03, by = .07, ty = top - .04, zf = z0 + f / 2;
  st.add(box(x1 - L - .03, by, f, M.post, (L + x1 - .03) / 2, by / 2, zf, { rot: true }));
  const post = (a, b) => st.add(box(b - a, ty - by, f, M.post, (a + b) / 2, (ty + by) / 2, zf));
  post(-1.4, -1.318); post(-.745, -.727); post(.58, x1 - .02); st.add(box(.016, ty - by, f, M.post, -.005, (ty + by) / 2, zf - .002));
  st.add(box(.7, .018, f, M.trim, -.37, .5, zf), box(.57, .018, f, M.trim, .29, .5, zf), box(1.3, .02, f, M.trim, -.07, ty - .008, zf - .004));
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
/* 照明（10灯：メイン5 + トイレ + 廊下 + 試着室 + お風呂 + 外階段） */
const bulbM = glow(0xfff0d0); export const lights = {}; export const lampMats = [bulbM];
for (const [x, z] of [[-1.12, .75], [.55, .75], [-.05, 2.7], [.5, 4.65]]) { st.add(cyl(.1, .1, .014, M.metal, x, 2.415, z)); const e = keep(cyl(.078, .078, .012, bulbM, x, 2.408, z)); room.add(e); }
{
  const p = (c, i, d, x, y, z, k = 1.7) => ({ color: new THREE.Color(c), intensity: i, distance: d, decay: k, position: V3(x, y, z) });
  lights.hemi = { color: new THREE.Color(0xfff0dd), ground: new THREE.Color(0x7a5a40), intensity: .8 };
  lights.main = p(0xffe8d0, 15, 9, -.05, 2.36, 2.7, 1.6); lights.a = p(0xffd2a4, 1.45, 3.8, -1.12, 2.22, .75); lights.b = p(0xffd2a4, 1.5, 4.0, .55, 2.22, .78); lights.back = p(0xffe4c6, 3.4, 5.8, .55, 2.2, 4.75);
  lights.win = p(0xbfd9ff, 0, 5, WIN.x - .03, 1.62, .5, 1.6); lights.toilet = p(0xfff2dd, 0, 3.4, (TO.x0 + TO.x1) / 2, 2.0, -1.0); lights.hall = p(0xf2f7ff, 3.8, 8.8, .65, 2.2, -2.8, 1.35);
  lights.fit = p(0xfff2dd, 4.4, 5.2, 4.20, 1.80, 1.30, 1.45);   // 女優ミラーの手前上：鏡を見る自分を正面から照らす
  lights.bath = p(0xf0fbff, 5.4, 6.4, 3.84, 2.24, 4.40, 1.35);
  lights.ext = p(0xffe5b8, 3.6, 6.8, 1.96, 2.15, -3.41, 1.35);
  lights.list = [lights.main, lights.a, lights.b, lights.back, lights.win, lights.toilet, lights.hall, lights.fit, lights.bath, lights.ext];
}
/* 出口ドア（左ちょうつがい・274かいの ろうかへ 外開き） */
export const exitDoor = group(); exitDoor.position.set(EXIT.x - EXIT.w / 2, 0, -.10); export const exitSolid = solid(EXIT.x - EXIT.w / 2, EXIT.x + EXIT.w / 2, -.14, .03, 1.8);
{
  const w = EXIT.w, h = EXIT.h, x = EXIT.x, fr = (a, b, c, d) => st.add(box(a, b, .15, mat(0x464a50, { roughness: .45, metalness: .3 }), c, d, -.055, { r: .005 }));
  fr(.04, h + .04, x - w / 2 - .018, (h + .04) / 2); fr(.04, h + .04, x + w / 2 + .018, (h + .04) / 2); fr(w + .076, .04, x, h + .02);
  const sg = canvasTex(512, 160, (g, W, H) => { g.fillStyle = '#f2f0e6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2d3338'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14); text(g, '出  口', W / 2, H / 2 + 4, 108, '#1e2428'); });
  st.add(box(w + .04, .165, .022, mat(0x3a3e44, { roughness: .6 }), x, h + .115, .011, { r: .004 }), plane(w + .01, .145, mat(0xffffff, { map: sg, roughness: .82 }), x, h + .115, .023));
  const dm = mat(0x3b4048, { roughness: .42, metalness: .38 }), dm2 = mat(0x2d3239, { roughness: .45, metalness: .35 });
  const d = group(box(w - .01, h - .012, .042, dm, w / 2, h / 2, 0, { r: .004 }));
  d.add(box(w - .14, .58, .006, dm2, w / 2, 1.18, .022, { r: .003 }), box(w - .14, .54, .006, dm2, w / 2, .45, .022, { r: .003 }));
  d.add(cyl(.011, .011, .008, M.metal, w / 2, 1.32, .022).rotateX(Math.PI / 2), cyl(.006, .006, .01, M.black, w / 2, 1.32, .024).rotateX(Math.PI / 2));
  for (const s of [1, -1]) { d.add(box(.034, .12, .01, M.metal, w - .072, .88, s * .025, { r: .004 }), box(.095, .018, .018, M.metal, w - .102, .88, s * .054, { r: .005 }), cyl(.01, .01, .03, M.metal, w - .072, .88, s * .038).rotateX(Math.PI / 2)); }
  for (const y of [.26, 1.42]) d.add(cyl(.008, .008, .11, M.steel, -.004, y, -.022));
  const pn = canvasTex(320, 128, (g, W, H) => { g.fillStyle = '#242930'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d4b46a'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); text(g, '27401', W / 2, 48, 52, '#f7e5b4'); text(g, 'けんちゃんハウス', W / 2, 98, 28, '#e8eef5', { max: 290 }); });
  const pl = plane(.24, .096, mat(0xffffff, { map: pn, roughness: .3 }), w / 2, 1.32, -.0225); pl.rotation.y = Math.PI; d.add(pl);
  bake(d); exitDoor.add(d); scene.add(exitDoor);
}
/* ドア（トイレ・右がわに ちょうつがい） */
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
/* ===== 試着室の入口（カーテン）と 箱 ===== */
export const fitCurtain = group();
export const fitSolid = solid(R.x1 - .04, R.x1 + .16, FIT_D.z - FIT_D.w / 2 - .02, FIT_D.z + FIT_D.w / 2 + .02, 2.0);
export const fitLampM = glow(0xfff4dc);
{
  const { z, w, h } = FIT_D, z0 = z - w / 2, z1 = z + w / 2;
  // 東壁の入口枠＋「試着室」看板
  st.add(
    box(.15, h + .04, .045, M.post, R.x1 + .055, (h + .04) / 2, z0 - .02, { r: .006 }),
    box(.15, h + .04, .045, M.post, R.x1 + .055, (h + .04) / 2, z1 + .02, { r: .006 }),
    box(.15, .045, w + .085, M.post, R.x1 + .055, h + .022, z, { r: .006 })
  );
  const fsg = canvasTex(512, 160, (g, W, H) => {
    g.fillStyle = '#fbf4e2'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#9a5830'; g.lineWidth = 12; g.strokeRect(8, 8, W - 16, H - 16);
    // ハンガーアイコン
    g.strokeStyle = '#c84b36'; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.arc(82, 46, 14, Math.PI, Math.PI * 2.4); g.stroke();
    g.beginPath(); g.moveTo(82, 60); g.lineTo(36, 108); g.lineTo(128, 108); g.closePath(); g.stroke();
    text(g, '試着室', 310, H / 2 + 4, 84, '#4e2712', { max: 320 });
  });
  st.add(box(.022, .18, .66, M.trim, R.x1 - .011, h + .14, z, { r: .005 }));
  const fsp = plane(.63, .16, mat(0xffffff, { map: fsg, roughness: .55 }), R.x1 - .023, h + .14, z); fsp.rotation.y = -Math.PI / 2; st.add(fsp);
  // カーテンレール棒
  st.add(cyl(.011, .011, w + .02, M.metal, R.x1 + .04, h - .04, z, 14).rotateX(Math.PI / 2));
  // ドレープ付き開閉カーテン（北端 z0 を支点に scale.z で開閉）
  const curtT = canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = '#c94c3e'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,240,210,.22)';
    for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 8, H); g.fillRect(0, i * 32, W, 8); }
    g.fillStyle = 'rgba(65,20,14,.16)';
    for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32 + 12, 0, 14, H); }
  }); curtT.wrapS = curtT.wrapT = THREE.RepeatWrapping; curtT.repeat.set(2, 4);
  const curtM = mat(0xffffff, { map: curtT, roughness: .95, side: THREE.DoubleSide });
  // 波打つ布ジオメトリ（ローカル z: 0..w, y: 0..h-0.06）
  const cg = new THREE.PlaneGeometry(w - .02, h - .08, 22, 2);
  const cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const u = (cp.getX(i) + (w - .02) / 2) / (w - .02);
    cp.setZ(i, Math.sin(u * Math.PI * 10) * .026);
  }
  cg.computeVertexNormals(); cg.rotateY(Math.PI / 2); cg.translate(0, (h - .08) / 2 + .02, (w - .02) / 2);
  const cm = mesh(cg, curtM);
  fitCurtain.add(cm);
  for (let i = 0; i < 9; i++) {
    const rz = .03 + i * ((w - .06) / 8);
    const rg = mesh(new THREE.TorusGeometry(.016, .0035, 6, 12), M.metal, 0, h - .04, rz);
    fitCurtain.add(rg);
  }
  fitCurtain.position.set(R.x1 + .04, 0, z0 + .01);
  scene.add(fitCurtain);
  // 試着室内部の箱
  const fs = group(); fit.add(fs);
  const { x0, x1, z0: fz0, z1: fz1, h: fh } = FIT, fW = x1 - x0, fD = fz1 - fz0, fcx = (x0 + x1) / 2, fcz = (fz0 + fz1) / 2;
  const carpT = canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#efe2c8'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? 'rgba(180,145,100,.14)' : 'rgba(255,252,240,.22)'; g.fillRect((i * 73) % W, (i * 139) % W, 2, 3); }
    g.strokeStyle = '#d4b88c'; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, W - 20);
  }); carpT.wrapS = carpT.wrapT = THREE.RepeatWrapping;
  const wallT = canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#fbf5e8'; g.fillRect(0, 0, W, W);
    g.fillStyle = '#f2e4cc'; for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 14, W);
    g.fillStyle = '#e6c9a2'; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 14, 0, 2, W);
  }); wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping;
  const carpM = mat(0xffffff, { map: carpT, roughness: .98 }), fwm = mat(0xffffff, { map: wallT, roughness: .75 }), wain = mat(0xd0b08a, { map: T.desk, roughness: .55 }), ceilM = mat(0xfbf7ef, { roughness: .85 });
  const wh = .86;
  fs.add(box(fW, .1, fD, carpM, fcx, -.05, fcz, { r: 0, s: 1.5 }), box(.16, .1, w, M.trim, R.x1 + .06, -.048, z, { r: 0 }));
  fs.add(box(fW, .1, fD, ceilM, fcx, fh + .05, fcz, { r: 0 }));
  // 東壁・北壁・南壁（腰壁＋ストライプ壁紙）
  for (const [bw, bd, bx, bz] of [[.08, fD, x1 + .04, fcz], [fW, .08, fcx, fz0 - .04], [fW, .08, fcx, fz1 + .04]]) {
    fs.add(box(bw, wh, bd, wain, bx, wh / 2, bz, { r: 0, s: 1.1 }), box(bw, fh - wh, bd, fwm, bx, wh + (fh - wh) / 2, bz, { r: 0, s: 1.2 }));
    fs.add(box(bw === .08 ? .02 : fW, .035, bd === .08 ? .02 : fD, M.trim, bx + (bw === .08 ? -.045 : 0), wh, bz + (bd === .08 ? Math.sign(fcz - bz) * .045 : 0)));
  }
  // 西壁（開口の周囲を閉じる）
  fs.add(box(.015, fh, z0 - fz0, fwm, x0 + .007, fh / 2, (fz0 + z0) / 2, { r: 0 }));
  fs.add(box(.015, fh, fz1 - z1, fwm, x0 + .007, fh / 2, (z1 + fz1) / 2, { r: 0 }));
  fs.add(box(.015, fh - h, w + .04, fwm, x0 + .007, (fh + h) / 2, z, { r: 0 }));
  // 天井スポットライト器具
  fs.add(cyl(.15, .16, .03, M.metal, fcx, fh - .015, fcz));
  fit.add(keep(cyl(.12, .12, .016, fitLampM, fcx, fh - .028, fcz)));
  surf(fW, .1, fD, fcx, -.05, fcz, 'floor', fit);
  surf(.1, fh, fD, x1 + .05, fh / 2, fcz, 'wall', fit);
  surf(fW, fh, .1, fcx, fh / 2, fz0 - .05, 'wall', fit);
  surf(fW, fh, .1, fcx, fh / 2, fz1 + .05, 'wall', fit);
  bake(fs, .35);
}
/* ===== お風呂の入口（すりガラス引き戸）と 箱 ===== */
export const bathDoor = group();
export const bathSolid = solid(R.x1 - .04, R.x1 + .16, BATH_D.z - BATH_D.w / 2 - .02, BATH_D.z + BATH_D.w / 2 + .02, 2.0);
export const bathGlassM = glow(0x8899a2, { transparent: true, opacity: .88 });
export const bathLampM = glow(0xf2fbff);
{
  const { z, w, h } = BATH_D, z0 = z - w / 2, z1 = z + w / 2;
  const aluM = mat(0xc4ccd2, { roughness: .32, metalness: .65 });
  st.add(
    box(.15, h + .04, .045, M.post, R.x1 + .055, (h + .04) / 2, z0 - .02, { r: .006 }),
    box(.15, h + .04, .045, M.post, R.x1 + .055, (h + .04) / 2, z1 + .02, { r: .006 }),
    box(.15, .045, w + .09, M.post, R.x1 + .055, h + .022, z, { r: .006 })
  );
  // 「お風呂」のれん風看板
  const bsg = canvasTex(512, 160, (g, W, H) => {
    g.fillStyle = '#244b7a'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#efe2c0'; g.lineWidth = 10; g.strokeRect(8, 8, W - 16, H - 16);
    // 温泉マーク♨（丸＋湯気3本）
    g.strokeStyle = '#ff8e72'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.ellipse(84, 114, 34, 14, 0, 0, 7); g.stroke();
    for (const dx of [-18, 0, 18]) { g.beginPath(); g.moveTo(84 + dx, 94); g.bezierCurveTo(84 + dx - 10, 74, 84 + dx + 10, 56, 84 + dx, 36); g.stroke(); }
    text(g, 'お風呂', 310, H / 2 + 4, 84, '#fff8ea', { max: 320 });
  });
  st.add(box(.022, .18, .68, M.trim, R.x1 - .011, h + .14, z, { r: .005 }));
  const bsp = plane(.65, .16, mat(0xffffff, { map: bsg, roughness: .55 }), R.x1 - .023, h + .14, z); bsp.rotation.y = -Math.PI / 2; st.add(bsp);
  // スライド引き戸（壁の中 x = R.x1 + .055 を -Z 側へスライド）
  const d = group();
  d.add(
    box(.036, h - .02, .055, aluM, 0, (h - .02) / 2, -w / 2 + .025, { r: .004 }),
    box(.036, h - .02, .055, aluM, 0, (h - .02) / 2, w / 2 - .025, { r: .004 }),
    box(.036, .06, w, aluM, 0, h - .035, 0, { r: .004 }),
    box(.036, .14, w, aluM, 0, .07, 0, { r: .004 }),
    box(.036, .04, w - .08, aluM, 0, .94, 0, { r: .003 })
  );
  for (const s of [-1, 1]) d.add(box(.016, .26, .022, M.metal, s * .028, 1.02, w / 2 - .075, { r: .005 }));
  bake(d);
  // すりガラス面（中の明かりが透ける！）
  const glp = keep(box(.012, h - .22, w - .1, bathGlassM, 0, (h + .08) / 2, 0, { r: 0 }));
  glp.userData.noline = true;
  bathDoor.add(d, glp);
  bathDoor.position.set(R.x1 + .058, 0, z);
  scene.add(bathDoor);
  // お風呂内部の箱
  const bs = group(); bath.add(bs);
  const { x0, x1, z0: bz0, z1: bz1, h: bh } = BATH, bW = x1 - x0, bD = bz1 - bz0, bcx = (x0 + x1) / 2, bcz = (bz0 + bz1) / 2;
  // モザイク床タイル
  const bfT = canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#c8d6dc'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      g.fillStyle = (i + j) % 2 ? '#e8f1f4' : '#d8e7ee';
      rr(g, i * 32 + 2, j * 32 + 2, 28, 28, 3); g.fill();
    }
  }); bfT.wrapS = bfT.wrapT = THREE.RepeatWrapping;
  // 浴室白タイル（下壁）
  const bwT = canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#cfdce0'; g.fillRect(0, 0, W, W);
    g.fillStyle = '#f5fafb';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { rr(g, i * 64 + 2, j * 64 + 2, 60, 60, 4); g.fill(); }
  }); bwT.wrapS = bwT.wrapT = THREE.RepeatWrapping;
  // ヒノキ羽目板（上壁）
  const hinoT = canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#e4c79a'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#e9ce9f' : '#dfc08f'; g.fillRect(i * 32 + 2, 0, 29, W);
      g.fillStyle = '#b48d5a'; g.fillRect(i * 32, 0, 2, W);
    }
  }); hinoT.wrapS = hinoT.wrapT = THREE.RepeatWrapping;
  const bfM = mat(0xffffff, { map: bfT, roughness: .22 }), bwM = mat(0xffffff, { map: bwT, roughness: .2 }), hiM = mat(0xffffff, { map: hinoT, roughness: .6 }), bcM = mat(0xf2f6f7, { roughness: .7 });
  const th = 1.15;
  bs.add(box(bW, .1, bD, bfM, bcx, -.05, bcz, { r: 0, s: 1.5 }), box(.16, .1, w, aluM, R.x1 + .06, -.048, z, { r: 0 }));
  bs.add(box(bW, .1, bD, bcM, bcx, bh + .05, bcz, { r: 0 }));
  // 東壁・北壁・南壁
  for (const [ww, dd, xx, zz] of [[.08, bD, x1 + .04, bcz], [bW, .08, bcx, bz0 - .04], [bW, .08, bcx, bz1 + .04]]) {
    bs.add(box(ww, th, dd, bwM, xx, th / 2, zz, { r: 0, s: 1.4 }), box(ww, bh - th, dd, hiM, xx, th + (bh - th) / 2, zz, { r: 0, s: 1.2 }));
    bs.add(box(ww === .08 ? .02 : bW, .035, dd === .08 ? .02 : bD, M.trim, xx + (ww === .08 ? -.045 : 0), th, zz + (dd === .08 ? Math.sign(bcz - zz) * .045 : 0)));
  }
  // 西壁（引き戸開口の周囲）
  for (const [a, b] of [[bz0, z0], [z1, bz1]]) {
    bs.add(box(.016, th, b - a, bwM, x0 + .008, th / 2, (a + b) / 2, { r: 0, s: 1.4 }));
    bs.add(box(.016, bh - th, b - a, hiM, x0 + .008, th + (bh - th) / 2, (a + b) / 2, { r: 0, s: 1.2 }));
  }
  bs.add(box(.016, bh - h, w + .04, hiM, x0 + .008, (bh + h) / 2, z, { r: 0, s: 1.2 }));
  // 銭湯タイル壁画：「2078年の富士山とスカイツリー」（東奥壁 x = x1 - .004）
  const muralT = canvasTex(768, 384, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H * .72);
    sky.addColorStop(0, '#4ca6eb'); sky.addColorStop(.55, '#9ed7fa'); sky.addColorStop(1, '#ffe4b8');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // 太陽
    g.fillStyle = '#fff3b8'; g.beginPath(); g.arc(620, 86, 40, 0, 7); g.fill();
    // 雲
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const [cx, cy, r] of [[120, 74, 24], [148, 70, 30], [178, 76, 22], [470, 62, 22], [498, 58, 28], [526, 65, 20]]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
    // 富士山
    g.fillStyle = '#2d62a6';
    g.beginPath(); g.moveTo(60, H * .74); g.quadraticCurveTo(210, H * .56, 284, 96); g.lineTo(356, 96); g.quadraticCurveTo(430, H * .56, 580, H * .74); g.closePath(); g.fill();
    // 雪冠
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(284, 96); g.lineTo(356, 96); g.lineTo(394, 158); g.lineTo(364, 144); g.lineTo(342, 168); g.lineTo(320, 146); g.lineTo(296, 168); g.lineTo(274, 144); g.lineTo(248, 158); g.closePath(); g.fill();
    // 2078東京スカイツリー（右側）
    g.strokeStyle = '#6c7c9e'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(632, H * .74); g.lineTo(648, 86); g.lineTo(664, H * .74); g.stroke();
    g.fillStyle = '#9ac0e8'; g.fillRect(634, 168, 28, 12); g.fillRect(639, 134, 18, 9);
    g.beginPath(); g.moveTo(648, 86); g.lineTo(648, 52); g.stroke();
    // 湖面と波
    const lake = g.createLinearGradient(0, H * .74, 0, H);
    lake.addColorStop(0, '#3a8ad0'); lake.addColorStop(1, '#1e5c9a');
    g.fillStyle = lake; g.fillRect(0, H * .74, W, H * .26);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(40 + i * 115, H * .82 + (i % 2) * 20); g.lineTo(120 + i * 115, H * .82 + (i % 2) * 20); g.stroke(); }
    // タイル目地ライン
    g.strokeStyle = 'rgba(255,255,255,.26)'; g.lineWidth = 2;
    for (let x = 0; x <= W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  });
  const mp = plane(2.1, 1.05, mat(0xffffff, { map: muralT, roughness: .22 }), x1 - .004, 1.72, bcz); mp.rotation.y = -Math.PI / 2; bs.add(mp);
  // 浴室シーリングライト（防水ドーム型）
  bs.add(cyl(.18, .19, .025, M.white, bcx, bh - .012, bcz));
  bath.add(keep(ball(.15, bathLampM, bcx, bh - .03, bcz, 16, 10)));
  // 入口すのこ（ヒノキ）
  const snk = group();
  for (let i = 0; i < 7; i++) snk.add(box(.56, .016, .062, hiM, 2.86, .014, 4.22 + i * .09, { r: .003 }));
  for (const x of [2.66, 3.06]) snk.add(box(.03, .012, .62, M.trim, x, .006, 4.49, { r: .002 }));
  bs.add(snk);
  surf(bW, .1, bD, bcx, -.05, bcz, 'floor', bath);
  surf(.1, bh, bD, x1 + .05, bh / 2, bcz, 'wall', bath);
  surf(bW, bh, .1, bcx, bh / 2, bz0 - .05, 'wall', bath);
  surf(bW, bh, .1, bcx, bh / 2, bz1 + .05, 'wall', bath);
  bake(bs, .34);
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
/* ===== 274かいの ろうか（エレベーターへの廊下はそのまま、東壁に外階段ドア） ===== */
export const extDoor = group();
export const extSolid = solid(HALL.x1 - .04, HALL.x1 + .16, EXT_D.z - EXT_D.w / 2 - .02, EXT_D.z + EXT_D.w / 2 + .02, 2.1);
export const extLampM = glow(0xffe7b8);
{
  const flT = canvasTex(256, 256, (g, W) => { g.fillStyle = '#d4d8de'; g.fillRect(0, 0, W, W); for (let i = 0; i < 4; i++)for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#e4e7ec' : '#d8dde3'; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }); flT.wrapS = flT.wrapT = THREE.RepeatWrapping;
  const hw = mat(0xe6e4dc, { roughness: .75 }), hwl = mat(0xb8bec6, { roughness: .6 }), hf = mat(0xffffff, { map: flT, roughness: .38 }), hc = mat(0xf0f1f4, { roughness: .85 });
  const hs = group(); hall.add(hs); const { x0, x1, vx1, vz0, z0, z1, h, ex0, ex1, ez0 } = HALL;
  const vW = vx1 - x0, vD = z1 - vz0, lW = x1 - x0, lD = vz0 - z0;
  // 床（玄関ホール＋エレベーター前ロビー）
  hs.add(box(vW, .1, vD, hf, (x0 + vx1) / 2, -.05, (vz0 + z1) / 2, { r: 0, s: 1.2 }));
  hs.add(box(lW, .1, lD, hf, (x0 + x1) / 2, -.05, (z0 + vz0) / 2, { r: 0, s: 1.2 }));
  hs.add(box(EXIT.w, .1, .14, hwl, EXIT.x, -.048, -.06, { r: 0 }));
  // 天井（廊下＋ロビー）
  hs.add(box(vW, .1, vD, hc, (x0 + vx1) / 2, h + .05, (vz0 + z1) / 2, { r: 0 }), box(lW, .1, lD, hc, (x0 + x1) / 2, h + .05, (z0 + vz0) / 2, { r: 0 }));
  // 廊下LED照明
  const hlm = glow(0xf5faff); for (const [lx, lz] of [[.45, -1.1], [.45, -3.2], [1.2, -3.4]]) hs.add(box(.52, .016, .18, hlm, lx, h - .008, lz, { r: .004 }));
  // 壁（左・玄関右・トイレ裏・入口まわり）
  const wallH = (w, d, x, z) => { hs.add(box(w, .95, d, hwl, x, .475, z, { r: 0 }), box(w, h - .95, d, hw, x, .95 + (h - .95) / 2, z, { r: 0 })); };
  wallH(.08, z1 - z0, x0 - .04, (z0 + z1) / 2);                    // 左壁
  wallH(.04, z1 - vz0, vx1 + .02, (vz0 + z1) / 2);                  // 玄関右壁（トイレの隣）
  wallH(x1 - vx1, .06, (vx1 + x1) / 2, vz0 + .03);                  // トイレ裏壁
  // ロビー東壁（x = x1 = 1.65..1.74、外側 x = 1.74..1.77 は外階段側の外壁タイルとして分離し Z-fighting を防ぐ）
  const ed0 = EXT_D.z - EXT_D.w / 2, ed1 = EXT_D.z + EXT_D.w / 2;
  wallH(.09, ed0 - z0, x1 + .045, (z0 + ed0) / 2);
  wallH(.09, vz0 - ed1, x1 + .045, (ed1 + vz0) / 2);
  hs.add(box(.09, h - EXT_D.h, EXT_D.w + .02, hw, x1 + .045, (h + EXT_D.h) / 2, EXT_D.z, { r: 0 }));
  // 鉄製ドア枠＋光る非常口誘導灯「そとかいだん →」
  const frM = mat(0x464e58, { roughness: .4, metalness: .5 });
  hs.add(
    box(.14, EXT_D.h + .04, .045, frM, x1 + .06, (EXT_D.h + .04) / 2, ed0 - .02, { r: .004 }),
    box(.14, EXT_D.h + .04, .045, frM, x1 + .06, (EXT_D.h + .04) / 2, ed1 + .02, { r: .004 }),
    box(.14, .045, EXT_D.w + .085, frM, x1 + .06, EXT_D.h + .02, EXT_D.z, { r: .004 })
  );
  const exSign = canvasTex(512, 160, (g, W, H) => {
    g.fillStyle = '#14844c'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#e8fff2'; g.lineWidth = 10; g.strokeRect(6, 6, W - 12, H - 12);
    // 非常口ピクト＋文字
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(62, 46, 15, 0, 7); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.moveTo(62, 64); g.lineTo(54, 102); g.lineTo(36, 128); g.moveTo(54, 102); g.lineTo(82, 128); g.moveTo(36, 82); g.lineTo(86, 76); g.stroke();
    text(g, 'そとかいだん →', 302, H / 2 + 4, 52, '#ffffff', { max: 350 });
  });
  const exPl = plane(.58, .18, glow(0xffffff, { map: exSign, toneMapped: false }), x1 - .005, EXT_D.h + .15, EXT_D.z); exPl.rotation.y = -Math.PI / 2; hall.add(keep(exPl));
  // 入口まわりの裏壁（z = -.12）
  hs.add(box(EXIT.x - EXIT.w / 2 - x0, h, .02, hw, (x0 + EXIT.x - EXIT.w / 2) / 2, h / 2, z1 - .01, { r: 0 }));
  hs.add(box(vx1 - (EXIT.x + EXIT.w / 2), h, .02, hw, (vx1 + EXIT.x + EXIT.w / 2) / 2, h / 2, z1 - .01, { r: 0 }));
  hs.add(box(EXIT.w + .04, h - EXIT.h, .02, hw, EXIT.x, (h + EXIT.h) / 2, z1 - .01, { r: 0 }));
  // 奥の壁（エレベーター開口 x = 0.00..0.90, y = 0..2.02）
  const bw = new THREE.Shape([[x0 - .05, 0], [x1 + .14, 0], [x1 + .14, h], [x0 - .05, h]].map(p => new THREE.Vector2(...p)));
  bw.holes.push(new THREE.Path([[0, 0], [0, 2.02], [.9, 2.02], [.9, 0]].map(p => new THREE.Vector2(...p))));
  const bg = new THREE.ExtrudeGeometry(bw, { depth: .08, bevelEnabled: false }); bg.translate(0, 0, z0 - .08); bg.computeVertexNormals();
  hs.add(mesh(bg, hw));
  // エレベーターかご内部（x = -.08..0.98, z = -5.65..-4.50：274F/1F 共通の elevCab へ分離）
  const eW = ex1 - ex0, eD = z0 - ez0, ecx = (ex0 + ex1) / 2, ecz = (ez0 + z0) / 2, eh = 2.22;
  const ew = mat(0xd8ccb8, { roughness: .42 }), ef = mat(0x4c525c, { roughness: .55 });
  const ec = group(); elevCab.add(ec);
  ec.add(box(eW, .1, eD, ef, ecx, -.05, ecz, { r: 0 }), box(eW, .1, eD, hc, ecx, eh + .05, ecz, { r: 0 }));
  ec.add(box(.06, eh, eD, ew, ex0 - .03, eh / 2, ecz, { r: 0 }), box(.06, eh, eD, ew, ex1 + .03, eh / 2, ecz, { r: 0 }), box(eW, eh, .06, ew, ecx, eh / 2, ez0 - .03, { r: 0 }));
  ec.add(box(.76, .014, .76, glow(0xfff8e6), ecx, eh - .008, ecz, { r: .004 }));
  ec.add(cyl(.014, .014, eW - .14, M.metal, ecx, .88, ez0 + .06).rotateZ(Math.PI / 2));
  surf(eW, .1, eD, ecx, -.05, ecz, 'floor', elevCab);
  bake(ec, .25);
  surf(vW, .1, vD, (x0 + vx1) / 2, -.05, (vz0 + z1) / 2, 'floor', hall);
  surf(lW, .1, lD, (x0 + x1) / 2, -.05, (z0 + vz0) / 2, 'floor', hall);
  bake(hs, .25);

  // 鉄製非常扉（南端 z = ed1 ちょうつがい、外開き -2.95 rad で南側外壁沿いへ全開！北側パノラマも動線も邪魔しない！）
  const dm = mat(0x4e5864, { roughness: .38, metalness: .55 }), barM = mat(0xdce2e8, { roughness: .22, metalness: .85 });
  const dd = group(); const dw = EXT_D.w - .01, dh = EXT_D.h - .01;
  dd.add(
    box(.044, .98, dw, dm, 0, .49, -dw / 2, { r: .004 }),                               // 下半分スチールパネル
    box(.044, .18, dw, dm, 0, dh - .09, -dw / 2, { r: .004 }),                          // 上枠
    box(.044, dh - 1.14, .12, dm, 0, .98 + (dh - 1.14) / 2, -.06, { r: .004 }),         // 南縦枠
    box(.044, dh - 1.14, .12, dm, 0, .98 + (dh - 1.14) / 2, -dw + .06, { r: .004 })     // 北縦枠
  );
  // 網入りガラスの細い金属格子線
  const wireM = mat(0x98a4b0, { roughness: .4, metalness: .6 });
  for (let i = 1; i < 4; i++) dd.add(box(.004, dh - 1.16, .003, wireM, 0, .98 + (dh - 1.14) / 2, -.12 - i * (dw - .24) / 4, { r: 0 }));
  for (let j = 1; j < 5; j++) dd.add(box(.004, .003, dw - .24, wireM, 0, .98 + j * (dh - 1.16) / 5, -dw / 2, { r: 0 }));
  // 廊下側のパニック押し棒バー（押して外へ出る非常扉の象徴！）
  dd.add(box(.042, .048, dw - .16, barM, -.044, .92, -dw / 2, { r: .008 }), box(.035, .06, .05, M.black, -.03, .92, -.10, { r: .004 }), box(.035, .06, .05, M.black, -.03, .92, -dw + .10, { r: .004 }));
  // 外側のドアハンドル＆274Fプレート
  dd.add(box(.022, .22, .028, barM, .04, .92, -dw + .11, { r: .006 }));
  const op = canvasTex(256, 128, (g, W, H) => { g.fillStyle = '#1b2634'; g.fillRect(0, 0, W, H); g.strokeStyle = '#ffd97a'; g.lineWidth = 8; g.strokeRect(5, 5, W - 10, H - 10); text(g, '274F', W / 2, 46, 50, '#ffe38e'); text(g, 'そとかいだん', W / 2, 96, 28, '#fff'); });
  const opl = plane(.24, .12, mat(0xffffff, { map: op, roughness: .4 }), .024, .72, -dw / 2); opl.rotation.y = Math.PI / 2; dd.add(opl);
  bake(dd);
  const gPane = keep(plane(dw - .24, dh - 1.16, new THREE.MeshBasicMaterial({ color: 0xaad4ff, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }), 0, .98 + (dh - 1.14) / 2, -dw / 2));
  gPane.rotation.y = Math.PI / 2; gPane.userData.noline = true;
  extDoor.add(dd, gPane);
  extDoor.position.set(x1 + .10, 0, ed1 - .005);
  hall.add(extDoor);
}
/* ===== 274階 最上階 外階段の建築（上階なし・下り専用折り返し階段・途中階部屋なし） ===== */
{
  const es = group(); ext.add(es);
  const topG = group(); extTopCap.add(topG);
  const midG = group(); extMid.add(midG);
  // 滑り止め縞鋼板テクスチャ
  const deckT = canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#5a636e'; g.fillRect(0, 0, W, W);
    g.strokeStyle = '#75808d'; g.lineWidth = 4;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const x = i * 32 + 16, y = j * 32 + 16, a = (i + j) % 2 ? .78 : -.78;
      g.beginPath(); g.moveTo(x - Math.cos(a) * 8, y - Math.sin(a) * 8); g.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); g.stroke();
    }
    g.strokeStyle = '#3f464f'; g.lineWidth = 3; g.strokeRect(1, 1, W - 2, W - 2);
  }); deckT.wrapS = deckT.wrapT = THREE.RepeatWrapping;
  // マンション外壁タイルテクスチャ
  const outWallT = canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#8b939d'; g.fillRect(0, 0, W, W);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
      const ox = (r % 2) * 32;
      g.fillStyle = (r + c) % 3 === 0 ? '#a8b0ba' : '#9ca5b0';
      g.fillRect((c * 64 + ox) % W + 2, r * 32 + 2, 60, 28);
    }
  }); outWallT.wrapS = outWallT.wrapT = THREE.RepeatWrapping;
  const deckM = mat(0xffffff, { map: deckT, roughness: .48, metalness: .45 });
  const steelM = mat(0x505a66, { roughness: .38, metalness: .68 });
  const railM = mat(0x9ea8b4, { roughness: .3, metalness: .78 });
  const outWallM = mat(0xffffff, { map: outWallT, roughness: .65 });
  const copeM = mat(0xb8c0ca, { roughness: .3, metalness: .75 });
  const { x0, x1, z0, z1 } = EXT;
  // 西踊り場（y = 0）＋ 下階西踊り場（y = -2.88）＋ 東中間踊り場（y = -1.44）
  es.add(box(2.76 - x0, .1, z1 - z0, deckM, (x0 + 2.76) / 2, -.05, (z0 + z1) / 2, { r: 0, s: 1.5 }));
  es.add(box(.14, .1, EXT_D.w, deckM, HALL.x1 + .06, -.048, EXT_D.z, { r: 0 }));
  es.add(box(2.76 - x0, .1, z1 - z0, deckM, (x0 + 2.76) / 2, -2.93, (z0 + z1) / 2, { r: 0, s: 1.5 }));
  es.add(box(x1 - 4.02, .1, z1 - z0, deckM, (4.02 + x1) / 2, -1.49, (z0 + z1) / 2, { r: 0, s: 1.5 }));
  // 外梁（H鋼ビーム）
  es.add(
    box(2.76 - x0 + .08, .18, .08, steelM, (x0 + 2.76) / 2, -.14, z0 - .02, { r: .004 }),
    box(2.76 - x0 + .08, .18, .08, steelM, (x0 + 2.76) / 2, -.14, z1 + .02, { r: .004 }),
    box(x1 - 4.02 + .08, .18, .08, steelM, (4.02 + x1) / 2, -1.58, z0 - .02, { r: .004 }),
    box(x1 - 4.02 + .08, .18, .08, steelM, (4.02 + x1) / 2, -1.58, z1 + .02, { r: .004 }),
    box(.08, .18, z1 - z0 + .12, steelM, x1 + .02, -1.58, (z0 + z1) / 2, { r: .004 })
  );
  // 下層階マンション塔体＆下へ無限に続く外階段デッキ（273F・272F・271F…）
  es.add(
    box(3.4, 24, 2.7, outWallM, .05, -12.1, -3.25, { r: 0, s: .75 }),
    box(2.8, 24, 2.2, outWallM, 3.05, -12.1, -1.0, { r: 0, s: .75 }),
    // 下階西壁（y = -2.88..0 はドアなしコンクリート外壁）
    box(.04, 2.88, z1 - z0, outWallM, x0 - .02, -1.44, (z0 + z1) / 2, { r: 0, s: 1.1 })
  );
  for (const fy of [-5.76, -8.64, -11.52, -14.40]) {
    es.add(box(x1 - x0, .12, z1 - z0, steelM, (x0 + x1) / 2, fy, (z0 + z1) / 2, { r: 0 }));
    for (const [px, pz] of [[x1, z0], [x1, z1], [x0 + .05, z0]]) es.add(box(.08, 2.88, .08, steelM, px, fy + 1.44, pz, { r: .004 }));
  }
  // 階段柱（下向きに支える鉄骨柱：上階へは伸ばさない）
  for (const [px, pz] of [[x1 + .02, z0 - .02], [x1 + .02, z1 + .02], [x0 + .04, z0 - .02]]) {
    es.add(box(.09, 3.2, .09, steelM, px, -1.65, pz, { r: .004 }));
  }
  // 安全手すり＆縦格子フェンス生成ヘルパー
  const addFence = (target, ax, az, bx, bz, yBase = 0, hgt = 1.15) => {
    const len = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, ang = Math.atan2(bx - ax, bz - az);
    const fg = group();
    fg.add(box(.042, .042, len, railM, 0, yBase + hgt, 0, { r: .008 }), box(.026, .026, len, railM, 0, yBase + hgt * .52, 0, { r: .004 }), box(.026, .04, len, steelM, 0, yBase + .04, 0, { r: .003 }));
    const cnt = Math.max(2, Math.round(len / .15));
    for (let i = 0; i <= cnt; i++) fg.add(cyl(.0075, .0075, hgt, railM, 0, yBase + hgt / 2, -len / 2 + len * i / cnt, 6));
    fg.position.set(cx, 0, cz); fg.rotation.y = ang; target.add(fg);
  };
  // 上部西踊り場の手すり（北・南・南東の吹き抜け転落防止柵）
  addFence(es, x0 + .05, z0 + .02, 2.76, z0 + .02, 0, 1.15);
  addFence(es, x0 + .05, z1 - .02, 2.76, z1 - .02, 0, 1.15);
  addFence(es, 2.74, -3.38, 2.74, z1 - .02, 0, 1.15); // 南階段への落下防止手すり（下階からは下をくぐれる！）
  // 東中間踊り場の手すり（y = -1.44）
  addFence(es, 4.02, z0 + .02, x1, z0 + .02, -1.44, 1.15);
  addFence(es, x1, z0 + .02, x1, z1 - .02, -1.44, 1.15);
  addFence(es, 4.02, z1 - .02, x1, z1 - .02, -1.44, 1.15);
  // 下階西踊り場の手すり（y = -2.88）
  addFence(es, x0 + .05, z0 + .02, 2.76, z0 + .02, -2.88, 1.15);
  addFence(es, x0 + .05, z1 - .02, 2.76, z1 - .02, -2.88, 1.15);
  // 北階段・南階段の斜め外側ガード手すり
  es.add(
    tube([[2.76, 1.15, z0 + .02], [4.02, -.29, z0 + .02]], .024, railM, 10),
    tube([[2.76, .58, z0 + .02], [4.02, -.86, z0 + .02]], .018, railM, 10),
    tube([[4.02, -.29, z1 - .02], [2.76, -1.73, z1 - .02]], .024, railM, 10),
    tube([[4.02, -.86, z1 - .02], [2.76, -2.30, z1 - .02]], .018, railM, 10)
  );
  for (let i = 1; i <= 7; i++) {
    const k = i / 8;
    es.add(
      cyl(.008, .008, 1.15, railM, 2.76 + k * 1.26, .58 - k * 1.44, z0 + .02, 6),
      cyl(.008, .008, 1.15, railM, 4.02 - k * 1.26, -.86 - k * 1.44, z1 - .02, 6)
    );
  }
  // === 274F 最上階専用（上階なし・屋上パラペット笠木でピシッと終わる！） ===
  const ed0 = EXT_D.z - EXT_D.w / 2, ed1 = EXT_D.z + EXT_D.w / 2;
  topG.add(
    box(.03, 2.68, ed0 - z0, outWallM, x0 - .015, 1.34, (z0 + ed0) / 2, { r: 0, s: 1.2 }),
    box(.03, 2.68, z1 - ed1, outWallM, x0 - .015, 1.34, (ed1 + z1) / 2, { r: 0, s: 1.2 }),
    box(.03, .68, EXT_D.w + .04, outWallM, x0 - .015, EXT_D.h + .34, EXT_D.z, { r: 0, s: 1.2 }),
    // 南側外壁も 274F 屋上高さ（y = 2.68）で終了！
    box(3.15, 2.72, .08, outWallM, 3.28, 1.34, z1 + .06, { r: 0, s: 1.2 }),
    // 屋上パラペット笠木（最上階の屋根のふち）
    box(.16, .08, z1 - z0 + .22, copeM, x0 - .05, 2.70, (z0 + z1) / 2, { r: .006 }),
    box(3.22, .08, .18, copeM, 3.28, 2.70, z1 + .06, { r: .006 }),
    // エレベーター塔屋（最上階なので y = 2.95 でコンパクトに終了）
    box(.08, 3.1, 1.25, outWallM, 1.04, 1.45, -5.08, { r: 0, s: .9 }),
    box(.74, 2.72, .08, outWallM, 1.41, 1.34, -4.58, { r: 0, s: 1.1 }),
    box(1.18, .10, 1.35, copeM, .52, 3.0, -5.08, { r: .01 }),
    // 非常扉上の小さな雨よけひさし（空が広く見える！）
    box(.88, .12, z1 - z0 + .08, steelM, x0 + .43, 2.58, (z0 + z1) / 2, { r: .004 })
  );
  // === 途中階専用（273F〜2F：ドアも部屋もない無地の外壁＋頭上から降りてくる上階階段） ===
  midG.add(
    // 非常扉の位置を完全にふさぐ無地の外壁（途中に部屋は一切なし！）
    box(.14, 9.6, z1 - z0 + .2, outWallM, x0 - .06, 2.2, (z0 + z1) / 2, { r: 0, s: 1.1 }),
    box(3.15, 9.6, .08, outWallM, 3.28, 2.2, z1 + .06, { r: 0, s: 1.1 }),
    box(.90, 9.6, 1.35, outWallM, 1.35, 2.2, -5.08, { r: 0, s: .9 }),
    // 上の階（1フロア上 y = +2.88）の踊り場スラブ＆鉄骨柱（見上げると階段が上に続く！）
    box(2.76 - x0, .12, z1 - z0, steelM, (x0 + 2.76) / 2, 2.83, (z0 + z1) / 2, { r: 0 }),
    box(x1 - 4.02, .12, z1 - z0, steelM, (4.02 + x1) / 2, 1.39, (z0 + z1) / 2, { r: 0 })
  );
  for (const [px, pz] of [[x1 + .02, z0 - .02], [x1 + .02, z1 + .02], [x0 + .04, z0 - .02]]) {
    midG.add(box(.09, 6.2, .09, steelM, px, 2.9, pz, { r: .004 }));
  }
  // 頭上に降りてくる上の階からの階段（視覚表現：274Fから降りてきた階段）
  for (let i = 0; i < 9; i++) {
    const sy1 = 2.88 - (i + 1) * .16, sy2 = 1.44 - (i + 1) * .16;
    midG.add(
      box(.15, .04, 1.04, steelM, 2.76 + i * .14 + .07, sy1, -3.96, { r: .002 }),
      box(.15, .04, 1.04, steelM, 4.02 - i * .14 - .07, sy2, -2.68, { r: .002 })
    );
  }
  // 外階段マリンランプ（非常扉上・踊り場上の外灯）
  es.add(box(.14, .18, .14, steelM, x0 + .05, 2.18, EXT_D.z, { r: .008 }));
  ext.add(keep(ball(.065, extLampM, x0 + .12, 2.16, EXT_D.z, 12, 8)));
  surf(2.76 - x0, .1, z1 - z0, (x0 + 2.76) / 2, -.05, (z0 + z1) / 2, 'floor', ext);
  bake(es, .32); bake(topG, .32); bake(midG, .32);
}
/* かどの うすい影（それらしく見せる） */
const aoT = canvasTex(8, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(20,6,0,.62)'); l.addColorStop(.3, 'rgba(20,6,0,.26)'); l.addColorStop(1, 'rgba(20,6,0,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
export const aoM = patch(new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), 'ao');
function ao(w, h, x, y, z, rx, ry, rz) { const m = plane(w, h, aoM, x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); st.add(m); }
{
  const cz = R.z1 / 2, D = R.z1, cx = (R.x0 + R.x1) / 2, W = R.x1 - R.x0, dl = DOOR.x - DOOR.w / 2;
  const fl0 = FIT_D.z - FIT_D.w / 2, fr0 = FIT_D.z + FIT_D.w / 2, bl0 = BATH_D.z - BATH_D.w / 2, br0 = BATH_D.z + BATH_D.w / 2;
  ao(D, .35, R.x0 + .175, .002, cz, -Math.PI / 2, Math.PI / 2, 0);
  ao(fl0, .35, R.x1 - .175, .002, fl0 / 2, -Math.PI / 2, -Math.PI / 2, 0);
  ao(bl0 - fr0, .35, R.x1 - .175, .002, (bl0 + fr0) / 2, -Math.PI / 2, -Math.PI / 2, 0);
  ao(D - br0, .35, R.x1 - .175, .002, (D + br0) / 2, -Math.PI / 2, -Math.PI / 2, 0);
  ao(W, .35, cx, .002, D - .175, -Math.PI / 2, Math.PI, 0);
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
