// 部屋：壁・床・天井・照明・カウンター・窓・ドア・トイレの箱
import { THREE, scene, M, T, mat, glow, box, cyl, ball, plane, tube, group, bake, keep, mesh, boxUV, canvasTex, text, rr, sketch, V3, patch, U } from './core.js';
export const R = { x0: -1.9, x1: 2.02, z0: 0, z1: 4.6, h: 2.42 };
export const toilet = group(); scene.add(toilet);
export const TO = { x0: .84, x1: 2.12, z0: -2.0, z1: -.12, h: 2.3 };   // トイレ
export const DOOR = { x: 1.36, w: .87, h: 2.0 };
export const WIN = { x: -.6175, y: 1.351, w: .846, h: .76 };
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
  // 前の壁：窓とドアの穴をあける
  const sh = new THREE.Shape([[R.x0 - .15, 0], [R.x1 + .15, 0], [R.x1 + .15, R.h], [R.x0 - .15, R.h]].map(p => new THREE.Vector2(...p)));
  const hole = (x, y, w, h) => sh.holes.push(new THREE.Path([[x - w / 2, y], [x - w / 2, y + h], [x + w / 2, y + h], [x + w / 2, y]].map(p => new THREE.Vector2(...p))));
  hole(WIN.x, WIN.y - WIN.h / 2 + .02, WIN.w - .04, WIN.h - .04); hole(DOOR.x, 0, DOOR.w, DOOR.h);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }); g.translate(0, 0, -.12); g.computeVertexNormals(); boxUV(g, WS, false, .13, .3); st.add(mesh(g, M.wall));
  st.add(box(.12, R.h, D, M.wall, R.x0 - .06, R.h / 2, cz, { r: 0, s: WS }), box(.12, R.h, D, M.wall, R.x1 + .06, R.h / 2, cz, { r: 0, s: WS }), box(W, R.h, .12, M.wall, cx, R.h / 2, R.z1 + .06, { r: 0, s: WS }));
  // まわりぶち・はば木・はり
  st.add(box(W, .085, .05, M.trim, cx, 2.30, .025, { r: .008 }), box(W, .04, .07, M.trim, cx, 2.37, .035, { r: .006 }));
  st.add(box(W, .085, .05, M.trim, cx, 2.30, R.z1 - .025, { r: .008 }));
  for (const x of [R.x0 + .025, R.x1 - .025]) st.add(box(.05, .085, D, M.trim, x, 2.30, cz, { r: .008, rot: true }));
  for (const x of [R.x0 + .012, R.x1 - .012]) st.add(box(.024, .09, D, M.trim, x, .045, cz, { rot: true }));
  st.add(box(W, .09, .024, M.trim, cx, .045, R.z1 - .012), box(DOOR.x - DOOR.w / 2 - .78, .09, .024, M.trim, (DOOR.x - DOOR.w / 2 + .78) / 2, .045, .012));
  for (const x of [-1.45, -.42, .62, 1.62]) st.add(box(.09, .1, D, M.trim, x, 2.375, cz, { r: .006, rot: true }));
  // 壁の細いみぞ（板のつぎ目）
  const seam = mat(0x3a1a0c, { roughness: .9 }); for (const x of [-1.0, .42]) st.add(box(.004, 2.2, .002, seam, x, 1.2, .001, { r: 0 }));
  for (const z of [1.1, 2.3, 3.5]) for (const s of [R.x0 + .001, R.x1 - .001]) st.add(box(.002, 2.2, .004, seam, s, 1.2, z, { r: 0 }));
  for (const x of [-.7, .5]) st.add(box(.004, 2.2, .002, seam, x, 1.2, R.z1 - .001, { r: 0 }));
  surf(W + .2, .1, D + .2, cx, -.05, cz, 'floor');
  surf(.1, R.h, D, R.x0 - .05, R.h / 2, cz, 'wall'); surf(.1, R.h, D, R.x1 + .05, R.h / 2, cz, 'wall'); surf(W, R.h, .1, cx, R.h / 2, R.z1 + .05, 'wall'); surf(W, .1, D, cx, R.h + .05, cz, 'ceil');
  const dl = DOOR.x - DOOR.w / 2, wl = WIN.x - WIN.w / 2, wr = WIN.x + WIN.w / 2, wb = WIN.y - WIN.h / 2, wt = WIN.y + WIN.h / 2;
  const fw = (x0, x1, y0, y1) => surf(x1 - x0, y1 - y0, .1, (x0 + x1) / 2, (y0 + y1) / 2, -.05, 'wall');
  fw(R.x0, wl, 0, R.h); fw(wl, wr, wt, R.h); fw(wl, wr, 0, wb); fw(wr, dl, 0, R.h); fw(dl, DOOR.x + DOOR.w / 2, DOOR.h, R.h); fw(DOOR.x + DOOR.w / 2, R.x1, 0, R.h);
}
/* カウンター（つくえ） */
export const C = { x1: .83, d: .56, top: .92 };
{
  const L = R.x0, x1 = C.x1, d = C.d, top = C.top;
  // 天板：右の手前のかどは丸い
  const s = new THREE.Shape(), r = .07; s.moveTo(L, 0); s.lineTo(x1, 0); s.lineTo(x1, d - r); s.quadraticCurveTo(x1, d, x1 - r, d); s.lineTo(L, d);
  const g = new THREE.ExtrudeGeometry(s, { depth: .034, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(Math.PI / 2); g.translate(0, top - .006, 0); g.computeVertexNormals(); boxUV(g, .75, false, .2, .1); const tp = mesh(g, M.desk); st.add(tp);
  st.add(box(x1 - L, .055, .02, M.trim, (L + x1) / 2, top + .027, .01, { r: .004 }));           // 奥の立ち上がり
  const f = d - .03, by = .07, ty = top - .04;
  st.add(box(x1 - L - .03, by, f, M.post, (L + x1 - .03) / 2, by / 2, f / 2, { rot: true }));
  const post = (a, b) => st.add(box(b - a, ty - by, f, M.post, (a + b) / 2, (ty + by) / 2, f / 2));
  post(-1.4, -1.318); post(-.745, -.727); post(.58, x1 - .02); st.add(box(.016, ty - by, f, M.post, -.005, (ty + by) / 2, f / 2 - .002));
  st.add(box(.7, .018, f, M.trim, -.37, .5, f / 2), box(.57, .018, f, M.trim, .29, .5, f / 2), box(1.3, .02, f, M.trim, -.07, ty - .008, f / 2 - .004));
  st.add(box(x1 - L - .06, ty - by, .015, M.dark, (L + x1) / 2, (ty + by) / 2, .02, { r: 0 }));          // 背板
  st.add(box(.02, ty - by, f, M.post, L + .01, (ty + by) / 2, f / 2));
  surf(x1 - L, .1, d, (L + x1) / 2, top - .05, d / 2, 'desk'); surf(.56, .06, f, -1.03, .04, f / 2, 'niche');
  solid(L, x1 + .01, 0, d + .02, top);
}
/* 窓 */
export const glass = new THREE.MeshStandardMaterial({ color: 0x223044, transparent: true, opacity: .1, roughness: .03, metalness: .2, envMapIntensity: 2.2, depthWrite: false });
export let lampGhost;
{
  const { x, y, w, h } = WIN, b = M.blue, t = .042;
  const bar = (bw, bh, bx, by, bd = .07, bz = .008) => st.add(box(bw, bh, bd, b, x + bx, y + by, bz, { r: .006, seg: 2 }));
  bar(w, t, 0, h / 2 - t / 2, .1); bar(w, t, 0, -h / 2 + t / 2, .1); bar(t, h, -w / 2 + t / 2, 0, .1); bar(t, h, w / 2 - t / 2, 0, .1); bar(.022, h - .06, .012, 0, .04, -.03); bar(w - .06, .022, 0, .03, .04, -.03);
  st.add(box(w + .02, .02, .1, M.trim, x, y - h / 2 - .005, .05, { r: .004 }));
  const gl = keep(plane(w - .05, h - .05, glass, x, y, -.04)); gl.receiveShadow = false; gl.renderOrder = 6; gl.userData.noline = true; room.add(gl);
  // ガラスにうつる天井のあかり（鏡の位置に、ほんとうに置く）
  lampGhost = group(); for (const [lx, lz] of [[-1.08, .42], [.35, .42], [.1, 2.2]]) { const e = new THREE.Mesh(new THREE.CircleGeometry(.075, 24), new THREE.MeshBasicMaterial({ color: 0xffb56a, transparent: true, opacity: .75, depthTest: false })); e.rotation.x = Math.PI / 2; e.position.set(lx, 2.38, -lz - .08); e.userData.keep = e.userData.noline = true; e.raycast = () => { }; lampGhost.add(e); }
  room.add(sketch(w, h, [296, 352, 642, 704], x, y, .066));
}
/* 照明 */
const bulbM = glow(0xfff0d0); export const lights = {}; export const lampMats = [bulbM];
for (const [x, z] of [[-1.08, .42], [.35, .42], [.1, 2.2], [.1, 3.6]]) { st.add(cyl(.1, .1, .014, M.metal, x, 2.415, z)); const e = keep(cyl(.078, .078, .012, bulbM, x, 2.408, z)); e.castShadow = false; room.add(e); }
{
  const a = lights.hemi = new THREE.HemisphereLight(0xfff0dd, 0x7a5a40, .5); scene.add(a);
  const sp = lights.main = new THREE.SpotLight(0xffe8d0, 15, 8, 1.28, .5, 1.6); sp.position.set(.15, 2.36, 2.3); sp.target.position.set(.05, 0, 1.35); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0006; sp.shadow.normalBias = .012; sp.shadow.radius = 4; sp.shadow.camera.near = .15; sp.shadow.camera.far = 6; scene.add(sp, sp.target);
  const p = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.7); l.position.set(x, y, z); scene.add(l); return l; };
  lights.a = p(0xffd2a4, 1.3, 3.4, -1.08, 2.22, .42); lights.b = p(0xffd2a4, 1.4, 3.4, .35, 2.22, .46); lights.back = p(0xffe0bf, 2.4, 4.5, .1, 2.1, 3.7);
  lights.clock = p(0xa9c8ff, .1, 1.7, -.69, 1.98, .3); lights.toilet = p(0xfff2dd, 0, 3.4, 1.48, 2.0, -1.0); lights.fx = p(0xffaa44, 0, 6, 0, 1.2, 1.2);
  const s = lights.sun = new THREE.DirectionalLight(0xffe2b8, 0); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0006; s.shadow.normalBias = .01; const c = s.shadow.camera; c.left = c.bottom = -3; c.right = c.top = 3; c.near = .5; c.far = 14; s.target.position.set(WIN.x + .3, .4, 1.6); scene.add(s, s.target);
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
  surf(W, .1, D, cx, -.05, cz, 'floor'); surf(.1, h, D, x0 - .05, h / 2, cz, 'wall'); surf(.1, h, D, x1 + .05, h / 2, cz, 'wall'); surf(W, h, .1, cx, h / 2, z0 - .05, 'wall'); bake(st);
}
/* かどの うすい影（それらしく見せる） */
const aoT = canvasTex(8, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(20,6,0,.62)'); l.addColorStop(.3, 'rgba(20,6,0,.26)'); l.addColorStop(1, 'rgba(20,6,0,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
export const aoM = patch(new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), s => { s.fragmentShader = s.fragmentShader.replace('float pk=paintK();', 'float pk=paintK(); gl_FragColor.a*=1.-pk; pk=0.;'); });
function ao(w, h, x, y, z, rx, ry, rz) { const m = plane(w, h, aoM, x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); m.receiveShadow = false; st.add(m); }
{
  const cz = R.z1 / 2, D = R.z1, cx = (R.x0 + R.x1) / 2, W = R.x1 - R.x0;
  ao(D, .35, R.x0 + .175, .002, cz, -Math.PI / 2, Math.PI / 2, 0); ao(D, .35, R.x1 - .175, .002, cz, -Math.PI / 2, -Math.PI / 2, 0); ao(W, .35, cx, .002, D - .175, -Math.PI / 2, Math.PI, 0);
  ao(C.x1 - R.x0, .4, (C.x1 + R.x0) / 2, .002, C.d + .19, -Math.PI / 2, 0, 0);
  ao(W, .3, cx, 2.105, .003, 0, 0, 0); ao(D, .3, R.x0 + .003, 2.105, cz, 0, Math.PI / 2, 0); ao(D, .3, R.x1 - .003, 2.105, cz, 0, -Math.PI / 2, 0); ao(W, .3, cx, 2.105, D - .003, 0, Math.PI, 0);
  ao(C.x1 - R.x0, .12, (C.x1 + R.x0) / 2, C.top + .001, .08, -Math.PI / 2, 0, 0); ao(R.h, .25, R.x0 + .125, R.h / 2, .003, 0, 0, Math.PI / 2);
  ao(.56, .3, -1.03, .73, .031, 0, 0, 0); ao(.56, .25, .29, .37, .031, 0, 0, 0);
}
/* 物の下の まるい影 */
const blT = canvasTex(64, 64, (g) => { const l = g.createRadialGradient(32, 32, 4, 32, 32, 32); l.addColorStop(0, 'rgba(15,5,0,.6)'); l.addColorStop(.55, 'rgba(15,5,0,.32)'); l.addColorStop(1, 'rgba(15,5,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });
export const blobM = aoM.clone(); blobM.map = blT; blobM.onBeforeCompile = aoM.onBeforeCompile; blobM.polygonOffset = true; blobM.polygonOffsetFactor = -2;
export function blob(w, d) { const m = plane(w, d, blobM, 0, .0015, 0); m.rotation.x = -Math.PI / 2; m.userData = { keep: true, noline: true, nohl: true, blob: true }; m.receiveShadow = false; m.raycast = () => { }; return m; }
bake(st); room.add(st);
/* うつりこみ用の小さな部屋 */
export function makeEnv(renderer) {
  const s = new THREE.Scene(), b = (w, h, d, c, x, y, z, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(e || 1), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  b(4, 2.4, 4.6, 0x5a2c14, 0, 0, 0, .55); b(4, .02, 4.6, 0x3a1c0c, 0, -1.19, 0, .5); b(1.6, .02, .5, 0xffc890, 0, 1.17, -.6, 14); b(.5, .02, 1.4, 0xffc890, .6, 1.17, .9, 10); b(.85, .75, .02, 0x24406e, -.6, .15, -2.28, 1.3); b(1.4, 1.2, .02, 0xffa050, .3, .2, 2.28, .9); b(.02, 1.2, 1.2, 0xffb070, 1.98, .2, 0, .8);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
