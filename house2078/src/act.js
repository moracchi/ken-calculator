// けんちゃんの うごき（歩く・見る・さわる・持つ・置く）
import { THREE, scene, camera, V3, clamp, lerp, rnd, tween, ease, later, save, store, highlight, count, canvasTex, U } from './core.js';
import { R, TO, DOOR, EXIT, HALL, WIN, FIT, FIT_D, BATH, BATH_D, EXT, EXT_D, solids, surfs, doorSolid, C, zoneAt, zoneBox, floorState, stairY } from './room.js';
import { sfx } from './audio.js';
export const EYE = 1.2;
export const P = { x: 0, y: 0, z: 2.95, yaw: 0, pitch: 0, vy: 0, eye: EYE, eyeT: EYE, size: 1, crouch: false, lock: false, ui: false, bob: 0, ground: true, tilt: 0, shake: 0, fov: 60, fovT: 60, walked: 0, seated: null };
export const H = { focus: null, held: null, target: null, edit: false, onFocus() { }, onTap() { }, onNothing() { }, moved() { }, cur: [0, 0], placed() { }, picked() { }, step() { }, onJump() { } };
/* ---------- さわれる物の とうろく ---------- */
export const items = new Map(); const hits = []; const hidM = new THREE.MeshBasicMaterial({ visible: false });
const bb = new THREE.Box3(), v1 = V3(0, 0, 0), v2 = V3(0, 0, 0), q1 = new THREE.Quaternion();
export function reg(id, o, d) {
  const it = Object.defineProperties({ id, o, name: '', hold: false, on: true }, Object.getOwnPropertyDescriptors(d)); o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(); bb.makeEmpty();
  if (d.box) { const [w, h, dp, x, y, z] = d.box; bb.min.set(x - w / 2, y - h / 2, z - dp / 2); bb.max.set(x + w / 2, y + h / 2, z + dp / 2); }
  else o.traverse(c => { if (!c.isMesh || c.userData.blob || c.userData.surf || c.userData.hit || c.userData.nohl || (c.userData.noline && c.material.isShaderMaterial)) return; if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(c.matrixWorld)); bb.union(b); });
  const s = bb.getSize(V3(0, 0, 0)), c = bb.getCenter(V3(0, 0, 0)), pad = d.pad ?? .02; it.size = s.clone(); it.mid = c.clone(); const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(s.x + pad, .07), Math.max(s.y + pad, .07), Math.max(s.z + pad, .05)), hidM); m.position.copy(c); m.userData = { hit: it, keep: true }; o.add(m); it.hit = m; hits.push(m); items.set(id, it); it.home = { p: o.position.clone(), r: o.rotation.clone() };
  const sv = save.place[id]; if (sv && it.hold && !it.furn) { o.position.set(...sv.p); o.rotation.set(...sv.r); } return it;
}
export function unreg(id) { const it = items.get(id); if (!it) return; hits.splice(hits.indexOf(it.hit), 1); items.delete(id); if (H.focus === it) setFocus(null); it.o.parent && it.o.parent.remove(it.o); }
export const visible = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const shown = it => (typeof it.on === 'function' ? it.on() : it.on) && visible(it.o) && (!it.furn || it.use);
/* ---------- 視線 ---------- */
const rc = new THREE.Raycaster(); rc.camera = camera; const nd = new THREE.Vector2();
function cast(x, y, list, far = 6) { nd.set(x, y); rc.setFromCamera(nd, camera); rc.far = far; return rc.intersectObjects(list, false); }
const inBox = (m, p) => { const g = m.geometry.parameters; m.worldToLocal(v1.copy(p)); return Math.abs(v1.x) < g.width / 2 + .01 && Math.abs(v1.y) < g.height / 2 + .01 && Math.abs(v1.z) < g.depth / 2 + .01; };
export function aim(x, y, tol = true) {
  const asp = innerWidth / innerHeight, px = 2 / Math.min(innerWidth, innerHeight), ring = [[0, 0]];
  if (tol) for (const r of [16, 34]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ring.push([Math.cos(a) * r * px / Math.max(1, asp), Math.sin(a) * r * px]); }
  const heldIt = H.held && H.held.it;
  const activeHits = hits.filter(m => m.userData.hit !== heldIt && shown(m.userData.hit));
  if (!activeHits.length) return null;
  const activeSurfs = surfs.filter(s => visible(s.parent));
  const prio = it => typeof it.prio === 'function' ? it.prio() : !!it.prio;       // prio＝数字・かくれたクリーパー・ふうせん等。ほかの物より 先にえらぶ
  let big = null, first = null;                                        // soft＝中に物がはいる 大きな判定（ベッド・ふくの引き出し・パパ）。中の小さい物を 先にえらぶ
  for (let i = 0; i < ring.length; i++) {
    const [dx, dy] = ring[i], h = cast(x + dx, y + dy, activeHits); if (!h.length) continue;
    const w = cast(x + dx, y + dy, activeSurfs)[0], clear = k => !(w && w.distance < k.distance - .03), ret = k => ({ it: k.object.userData.hit, p: k.point, d: k.distance });
    const top = h.find(k => prio(k.object.userData.hit) && clear(k)); if (top) return ret(top);
    if (first) continue;
    let f = h[0];
    if (f.object.userData.hit.thru && h.length > 1) { const k = h.find(q => !q.object.userData.hit.thru && clear(q)); if (k) f = k; }
    if (f.object.userData.hit.soft) { const k = h.find(k => !k.object.userData.hit.soft && inBox(f.object, k.point) && clear(k)); if (k) { first = ret(k); continue; } if (!big && clear(f)) big = { m: f.object, r: ret(f) }; continue; }
    if (!clear(f) || (big && !inBox(big.m, f.point))) continue; first = ret(f);
  } return first || (big && big.r);
}
export function setFocus(it) { if (H.focus === it) return; H.focus = it; highlight(it ? it.hl || it.o : null); H.onFocus(it); }
/* ---------- 置く場所 ---------- */
const ringT = canvasTex(128, 128, (g) => { g.strokeStyle = '#fff3b0'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,240,150,.25)'; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.fill(); });
export const ringM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, depthTest: false })); ringM.renderOrder = 9; ringM.visible = false; ringM.raycast = () => { }; ringM.userData.shared = true; scene.add(ringM);
export function spot(x, y, it) {
  const list = it.block ? [...surfs, ...hits.filter(h => h.userData.hit.block && h.userData.hit !== it)] : surfs; const h = cast(x, y, list.filter(s => visible(s.parent)), it.furn ? 9 : 4.2)[0]; if (!h) return null; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld), p = h.point.clone(), tag = h.object.userData.surf;
  if (it.furn) { if (n.y < .7 || tag !== 'floor') { const f = down(p.addScaledVector(n, .3)); if (!f || f.tag !== 'floor') return null; p.copy(f.p); } if (p.z < .1) return null; const c = Math.abs(Math.cos(it.o.rotation.y)) > .7, a = c ? it.furn.hx : it.furn.hz, b = c ? it.furn.hz : it.furn.hx; p.x = clamp(p.x, R.x0 + a + .02, R.x1 - b * 0 - a - .02); p.z = clamp(p.z, (p.x - a < C.x1 && p.x + a > C.x0 ? C.z1 : .9) + b + .04, R.z1 - b - .02); return { p, n: V3(0, 1, 0), tag: 'floor' }; }
  if (it.block) { const o = h.object.userData.hit; if (o) return { p: o.o.position.clone().addScaledVector(n.round(), .1), n, tag: 'block' }; const s = v => Math.round(v / .1) * .1; p.addScaledVector(n, .05); if (n.y > .5) { p.x = s(p.x); p.z = s(p.z); } else if (Math.abs(n.x) > .5) { p.y = s(p.y - .05) + .05; p.z = s(p.z); } else if (Math.abs(n.z) > .5) { p.x = s(p.x); p.y = s(p.y - .05) + .05; } return { p, n, tag }; }
  if (it.wallfix && tag !== 'wall') return null; if (n.y > .7) return { p, n, tag }; if (it.wall && tag === 'wall') return { p: p.addScaledVector(n, .004), n, tag }; if (it.wall && tag === 'ceil') return { p: p.addScaledVector(n, .004), n, tag };
  if (n.y < -.5) return null; const r = Math.max(it.size.x, it.size.z) / 2; return down(p.addScaledVector(n, Math.max(.06, r + .01)));
}
const dn = new THREE.Raycaster(); function down(p) { dn.set(p.clone().add(V3(0, .02, 0)), V3(0, -1, 0)); dn.far = 4; const h = dn.intersectObjects(surfs, false).find(h => h.face.normal.y > .5); return h ? { p: h.point.clone(), n: V3(0, 1, 0), tag: h.object.userData.surf } : null; }
/* ---------- 持つ・置く ---------- */
/** 影の絵の出し入れ。up=置いた面の向き（1=ゆか・つくえ、0=持っている、壁なら小さい値） */
const blobs = (o, up) => o.traverse(c => { if (c.userData.blob) c.visible = c.userData.stay ? up === 'w' || (up !== 0 && up <= .5) : up > .5; });
/** 家具に のっている物も いっしょに動かす */
let load = []; function pickLoad(f) { const v = V3(0, 0, 0); f.o.updateMatrixWorld(true); for (const it of items.values()) { if (it.furn || it.wallfix || !it.hold || it.o.parent !== scene || !visible(it.o)) continue; f.o.worldToLocal(v.copy(it.o.position)); if (v.y > .05 && Math.abs(v.x) < f.hx0 && Math.abs(v.z) < f.hz0) { f.o.attach(it.o); load.push(it); } } } function dropLoad() { for (const it of load) { scene.attach(it.o); if (!it.temp && !it.block) save.place[it.id] = { p: it.o.position.toArray().map(r3), r: [it.o.rotation.x, it.o.rotation.y, it.o.rotation.z].map(r3) }; H.moved(it); } load = []; store(); }
export function hold(it, from) {
  if (H.held || (H.guard && !H.guard(it))) return; it.parent0 = it.o.parent; const wp = it.o.getWorldPosition(V3(0, 0, 0)); if (it.o.parent !== scene) { scene.attach(it.o); } H.held = { it, t: 0, from: from || { p: it.o.position.clone(), r: it.o.rotation.clone() } }; blobs(it.o, 0); setFocus(null); if (it.furn) { it.furn.s.on = false; it.furn.hx0 = it.furn.hx + .03; it.furn.hz0 = it.furn.hz + .03; pickLoad(it.furn); } sfx('pick'); count('pick'); H.picked(it);
}
export function place(s, o = {}) {
  const h = H.held; if (!h || !s) return false; const { it } = h, ob = it.o; H.held = null; ringM.visible = false; const a = ob.position.clone(), ra = ob.quaternion.clone(); const yaw = it.block ? 0 : it.furn ? ob.rotation.y : it.flat ? 0 : o.yaw ?? P.yaw + (it.face || 0);
  if (Math.abs(s.n.y) < .5 && it.wall) { ob.rotation.set(0, Math.atan2(s.n.x, s.n.z), 0); } else if (it.wall && s.n.y < -.5) ob.rotation.set(Math.PI / 2, 0, P.yaw, 'YXZ'); else if (it.lay) { ob.rotation.set(-Math.PI / 2, 0, P.yaw, 'YXZ'); ob.rotation.reorder('XYZ'); s.p.y += .004; } else ob.rotation.set(0, yaw, 0); const rb = ob.quaternion.clone(); if (it.lay || (it.wall && s.n.y < -.5)) { ob.rotation.reorder('XYZ'); }
  const er = ob.rotation.clone(); tween(.22, k => { ob.position.lerpVectors(a, s.p, k); ob.position.y += Math.sin(k * Math.PI) * .03; ob.quaternion.slerpQuaternions(ra, rb, k); }).then(() => { ob.rotation.copy(er); ob.position.copy(s.p); blobs(ob, s.n.y); if (!it.temp && !it.block) { save.place[it.id] = { p: s.p.toArray().map(r3), r: [er.x, er.y, er.z].map(r3) }; store(); } if (it.furn) { ob.updateMatrixWorld(true); it.furn.s.on = true; dropLoad(); } sfx(it.putS || (it.wall ? 'paper' : 'put'), { pos: s.p }); H.placed(it, s); }); return true;
}
const r3 = v => Math.round(v * 1e3) / 1e3;
export function cancelHold() { const h = H.held; if (!h) return; H.held = null; ringM.visible = false; const o = h.it.o; const a = o.position.clone(); o.rotation.copy(h.from.r); tween(.3, k => o.position.lerpVectors(a, h.from.p, k)).then(() => { o.position.copy(h.from.p); if (h.it.furn) { o.updateMatrixWorld(true); h.it.furn.s.on = true; dropLoad(); } blobs(o, h.it.wall ? 'w' : 1); H.placed(h.it, null); }); }
/* ---------- かんたんな物理（なげる・ふきとぶ） ---------- */
export const bodies = new Set(); export const G = { g: 9.8 };
export function launch(o, v, d = {}) { const b = { o, v, w: V3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), r: d.r || .05, rest: 0, end: d.end, zone: zoneAt(o.position.x, o.position.z), base: d.base || 0, life: d.life || 9 }; bodies.add(b); return b; }
function phys(dt) {
  for (const b of bodies) {
    const p = b.o.position; b.life -= dt; b.v.y -= G.g * dt; p.addScaledVector(b.v, dt); b.o.rotation.x += b.w.x * dt; b.o.rotation.y += b.w.y * dt; b.o.rotation.z += b.w.z * dt; const r = b.r, bx = zoneBox(b.zone); let hit = 0; const bn = (ax, lo, hi) => { if (p[ax] < lo) { p[ax] = lo; if (b.v[ax] < 0) { hit = Math.max(hit, -b.v[ax]); b.v[ax] *= -.42; } } if (p[ax] > hi) { p[ax] = hi; if (b.v[ax] > 0) { hit = Math.max(hit, b.v[ax]); b.v[ax] *= -.42; } } }; bn('x', bx[0] + r, bx[1] - r); bn('z', bx[2] + r, bx[3] - r); bn('y', r, Math.min(bx[4], 12) - r);
    for (const s of solids) { if (!solidOn(s) || p.y - r > s.y1 || p.y + r < (s.y0 ?? -99) || p.x < s.x0 || p.x > s.x1 || p.z < s.z0 || p.z > s.z1) continue; const top = s.y1 + r - p.y, d = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], m = Math.min(...d); if (top < m || top < .14) { p.y = s.y1 + r; if (b.v.y < 0) { hit = Math.max(hit, -b.v.y); b.v.y *= -.4; } } else { const i = d.indexOf(m); if (i < 2) { p.x += i ? d[1] + r : -d[0] - r; b.v.x *= -.4; } else { p.z += i > 2 ? d[3] + r : -d[2] - r; b.v.z *= -.4; } } }
    if (hit > .5) { b.v.x *= .75; b.v.z *= .75; b.w.multiplyScalar(.6); if (hit > 1.2 && Math.random() < .5) sfx('bump', { pos: p, v: clamp(hit / 6, .1, .7), rate: rnd(.8, 1.5) }); }
    if (hit && Math.abs(b.v.y) < .7) { const q = Math.pow(.02, dt); b.v.x *= q; b.v.z *= q; b.w.multiplyScalar(q); }
    if (b.v.lengthSq() < .09 && Math.abs(b.v.y) < .25 && hit) b.rest += dt * 8; if (b.rest > .5 || b.life < 0) { bodies.delete(b); b.end && b.end(b); }
  }
}
export function toss() { const h = H.held; if (!h) return; const it = h.it, o = it.o; H.held = null; ringM.visible = false; const d = camera.getWorldDirection(V3(0, 0, 0)); launch(o, d.multiplyScalar(3.6).add(V3(0, 1.6, 0)), { r: .06, end: () => { const f = down(o.position.clone().add(V3(0, .1, 0))); const q = o.quaternion.clone(), er = new THREE.Euler(it.lay ? -Math.PI / 2 : 0, it.lay ? 0 : it.block ? 0 : o.rotation.y, 0); o.rotation.copy(er); const q2 = o.quaternion.clone(), a = o.position.clone(), y = f ? f.p.y + (it.block ? .05 : it.lay ? .004 : 0) : 0; tween(.25, k => { o.quaternion.slerpQuaternions(q, q2, k); o.position.y = lerp(a.y, y, k); }).then(() => { o.rotation.copy(er); blobs(o, 1); if (!it.temp && !it.block) { save.place[it.id] = { p: o.position.toArray().map(r3), r: [o.rotation.x, o.rotation.y, 0].map(r3) }; store(); } H.placed(it, { p: o.position, n: V3(0, 1, 0), tag: f && f.tag, toss: true }); }); } }); sfx('whoosh'); count('toss'); }
/* ---------- 歩く ---------- */
export const inp = { k: {}, jx: 0, jy: 0, run: false }; let stuck = 0, auto = null, stepD = 0, side = 0, lastTouch = 0;
const rad = .2;
const solidOn = s => s.on && (!s.fl || s.fl === floorState.fl);
export function standY(x, z, y) {
  let g = floorState.fl === 274 && zoneAt(x, z) === 'ext' ? stairY(x, z, y) : 0;
  for (const s of solids) if (solidOn(s) && x > s.x0 - .06 && x < s.x1 + .06 && z > s.z0 - .06 && z < s.z1 + .06 && y >= s.y1 - .18 && y >= (s.y0 ?? -99)) g = Math.max(g, s.y1);
  return g;
}
const ZONES_274 = [
  [R.x0, R.x1, R.z0, R.z1],                                             // メインのへや
  [DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, -.65, .55],                // トイレ入口
  [TO.x0, TO.x1, TO.z0, TO.z1],                                         // トイレ
  [R.x1 - .55, FIT.x0 + .55, FIT_D.z - FIT_D.w / 2, FIT_D.z + FIT_D.w / 2],     // 試着室入口
  [FIT.x0, FIT.x1, FIT.z0, FIT.z1],                                     // 試着室
  [R.x1 - .55, BATH.x0 + .55, BATH_D.z - BATH_D.w / 2, BATH_D.z + BATH_D.w / 2], // お風呂入口
  [BATH.x0, BATH.x1, BATH.z0, BATH.z1],                                 // お風呂
  [EXIT.x - EXIT.w / 2, EXIT.x + EXIT.w / 2, -.65, .55],                // 出口ドア
  [HALL.x0, HALL.vx1, HALL.vz0 - .55, HALL.z1],                         // 274F 玄関ホール
  [HALL.x0, HALL.x1, HALL.z0, HALL.vz0],                                // 274F エレベーター前ロビー
  [HALL.ex0, HALL.ex1, HALL.ez0, HALL.z0 + .55],                        // エレベーターかご内
  [HALL.x1 - .55, EXT.x0 + .55, EXT_D.z - EXT_D.w / 2, EXT_D.z + EXT_D.w / 2],  // 外階段 非常扉
  [EXT.x0, EXT.x1, EXT.z0, EXT.z1],                                     // 274F 外階段デッキ＆下り階段
];
const ZONES_STAIR_MID = [
  [EXT.x0, EXT.x1, EXT.z0, EXT.z1],                                     // 途中階の外階段のみ（部屋・ドアなし）
];
const ZONES_1F = [
  [HALL.ex0, HALL.ex1, HALL.ez0, HALL.z0 + .55],                        // 1F エレベーターかご内
  [-3.2, 4.2, HALL.z0, -.42],                                           // 1F エントランスホール
  [-1.8, 2.8, -.88, .15],                                               // 1F 自動ドア開口
  [-10.0, 11.0, -.42, 7.45],                                            // 1F 市川JCTまえ広場
];
const activeZones = () => floorState.fl === 1 ? ZONES_1F : floorState.stairFl < 274 ? ZONES_STAIR_MID : ZONES_274;
/** どれだけ めりこんでいるか（0以下なら ぶつかっていない） */
function pen(x, z) {
  let p = 9;
  for (const [x0, x1, z0, z1] of activeZones()) p = Math.min(p, Math.max(x0 + rad - x, x - x1 + rad, z0 + rad - z, z - z1 + rad));
  for (const s of solids) if (solidOn(s) && P.y < s.y1 - .18 && P.y + 1.4 > (s.y0 ?? -99)) { const dx = Math.max(s.x0 - x, 0, x - s.x1), dz = Math.max(s.z0 - z, 0, z - s.z1), d = Math.hypot(dx, dz); if (d > 0) p = Math.max(p, rad - d); else p = Math.max(p, rad + Math.min(x - s.x0, s.x1 - x, z - s.z0, s.z1 - z)); } return p;
}
const blocked = (x, z) => pen(x, z) > 1e-3;
/** ぶつからない、または めりこみが へる方向なら 動ける（はさまって動けなくならない） */
const canGo = (x, z) => { const q = pen(x, z); return q <= 1e-3 || q < pen(P.x, P.z) - 1e-5; };
export function unstick() { if (!blocked(P.x, P.z)) return; for (let r = .1; r < 3; r += .1)for (let a = 0; a < 6.3; a += .4) { const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!blocked(x, z)) { P.x = x; P.z = z; return; } } }
/** 物の近くまで歩いていく */
export function goTo(p, near, then) { auto = { p: p.clone(), near, then, t: 0, last: 9 }; }
export const stopAuto = () => { auto = null; }; export const freeLook = () => { if (auto) auto.look = 1; };
/** 向きを変えずに、すっと下がる */
export function slideTo(x, z) { const a = P.x, b = P.z; auto = null; tween(.35, k => { const nx = lerp(a, x, k), nz = lerp(b, z, k); if (canGo(nx, nz)) { P.x = nx; P.z = nz; } }); }
export function jump() { if (P.lock || !P.ground) return; P.vy = P.superJump ? 4.8 : 3.1; P.ground = false; sfx('hop', { v: .5, rate: P.superJump ? 1.15 : .8 }); count('jump'); if (P.sleep) P.sleep(); H.onJump(); }
export function movePlayer(dt, t) {
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw); let mx = 0, mz = 0; if (!P.lock && !P.ui) { const k = inp.k; mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + inp.jx; mz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + inp.jy; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } if (l > .05) auto = null; if (k.KeyQ) P.yaw += dt * 2; }
  let vx = c * mx + s * mz, vz = -s * mx + c * mz; const run = (inp.k.ShiftLeft || inp.run) ? 1.6 : 1;
  if (auto) { const dx = auto.p.x - P.x, dz = auto.p.z - P.z, d = Math.hypot(dx, dz); auto.t += dt; if (d < auto.near || auto.t > 3.5) { const f = auto.then; auto = null; f && f(); } else { vx = dx / d; vz = dz / d; const ty = Math.atan2(-dx, -dz); let e = ty - P.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); if (!auto.look) P.yaw += e * Math.min(1, dt * 5); if (auto.t > .5 && Math.abs(auto.last - d) < dt * .15) { const f = auto.then; auto = null; f && f(); } else auto.last = d; } }
  const sp = 1.55 * run * (P.crouch ? .55 : 1) * (.6 + .4 * P.size); const nx = P.x + vx * sp * dt, nz = P.z + vz * sp * dt, ox = P.x, oz = P.z; if (canGo(nx, nz)) { P.x = nx; P.z = nz; } else if (Math.abs(vx) > .25 && canGo(nx, P.z)) P.x = nx; else if (Math.abs(vz) > .25 && canGo(P.x, nz)) P.z = nz; else if (vx || vz) { const q = sp * dt * .8; for (const [ax, az] of [[-vz, vx], [vz, -vx]]) if (canGo(P.x + ax * q + vx * q * .3, P.z + az * q + vz * q * .3)) { P.x += ax * q + vx * q * .3; P.z += az * q + vz * q * .3; break; } } if (P.ground && pen(P.x, P.z) > .03) { if ((stuck += dt) > .25) { stuck = 0; unstick(); } } else stuck = 0;
  const mv = Math.hypot(P.x - ox, P.z - oz); const gy = standY(P.x, P.z, P.y);
  if (P.ground && P.vy <= 0 && P.y > gy && P.y - gy <= .24) { P.y = Math.max(gy, P.y - dt * 4.2); P.ground = true; }
  else if (P.y > gy + .001 || P.vy > 0) { P.vy -= 9.8 * dt; P.y += P.vy * dt; P.ground = false; if (P.y <= gy) { P.y = gy; if (P.vy < -1.4) { sfx('step1', { v: 1.6, rate: .8 }); P.tilt = .03; } P.vy = 0; P.ground = true; } }
  else { P.y = gy; P.ground = true; }
  if (P.ground && mv > 0) { stepD += mv; P.walked += mv; if (stepD > .52) { stepD = 0; side ^= 1; H.step(P); } } P.bob = lerp(P.bob, mv > dt * .3 ? 1 : 0, Math.min(1, dt * 8));
  const roof = zoneBox(zoneAt(P.x, P.z))[4], top = roof - P.y - .22; P.eyeT = Math.min((P.crouch ? .62 : EYE) * P.size, top); P.eye = lerp(P.eye, P.eyeT, Math.min(1, dt * 9)); P.tilt *= Math.pow(.02, dt); P.shake = Math.max(0, P.shake - dt * 1.3); P.fov = lerp(P.fov, P.fovT, Math.min(1, dt * 7));
}
let camO = null; export const camOver = o => { camO = o; };          // 演出用に カメラを うばう
export function applyCam(t) {
  const asp = innerWidth / innerHeight; let f = P.fov; if (asp < 1.25) f = Math.min(88, 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.25 / asp, 1.7)) * 180 / Math.PI); if (camera.fov !== f || camera.aspect !== asp) { camera.fov = f; camera.aspect = asp; camera.updateProjectionMatrix(); }
  const ph = P.walked * 6.04, b = P.bob * .011; const sh = P.shake ** 2 * .06; camera.position.set(P.x + Math.cos(P.yaw) * Math.sin(ph) * b * .8 + rnd(-sh, sh), P.y + P.eye + Math.abs(Math.cos(ph)) * b * 1.4 - b + rnd(-sh, sh), P.z - Math.sin(P.yaw) * Math.sin(ph) * b * .8); camera.rotation.set(P.pitch - P.tilt + rnd(-sh, sh), P.yaw, P.shake * .03 * Math.sin(t * 40)); if (camO) camO(camera); camera.updateMatrixWorld();
}
export async function camTo(x, y, z, yaw, pitch, d = .9, fov = 60) { P.lock = true; const a = [P.x, P.y + P.eye, P.z, P.yaw, P.pitch]; let dy = yaw - a[3]; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); P.fovT = fov; await tween(d, k => { camOver(c => { c.position.set(lerp(a[0], x, k), lerp(a[1], y, k), lerp(a[2], z, k)); c.rotation.set(lerp(a[4], pitch, k), a[3] + dy * k, 0); }); }, ease.io); return async () => { P.fovT = 60; await tween(d * .8, k => { camOver(c => { c.position.set(lerp(x, a[0], k), lerp(y, a[1], k), lerp(z, a[2], k)); c.rotation.set(lerp(pitch, a[4], k), a[3] + dy * (1 - k), 0); }); }, ease.io); camOver(null); P.lock = false; }; }
/* ---------- 毎フレーム：注目と 手に持った物 ---------- */
let ft = 0; const off = V3(0, 0, 0), qh = new THREE.Quaternion();
export function updateAct(dt, t) {
  phys(dt); const free = !P.lock && !P.ui; ft -= dt; if (free && ft <= 0) { ft = .08; if (H.held && !H.held.it.furn) { setFocus(null); } else if (!H.held) { const a = aim(H.cur[0], H.cur[1]); setFocus(a && a.d < 3.1 * Math.max(1, P.size) ? a.it : null); } } else if (!free) setFocus(null);
  const h = H.held; if (h) {
    const o = h.it.o; h.t = Math.min(1, h.t + dt * 4); if (free) { H.target = spot(H.cur[0], H.cur[1], h.it); if (H.target && !h.it.furn && H.target.p.distanceTo(camera.position) > 3.4) H.target = null; } const g = H.target; ringM.visible = !!g && free && !h.it.furn;
    if (g) { ringM.position.copy(g.p).addScaledVector(g.n, .006); const s = h.it.block ? .12 : clamp(Math.max(h.it.size.x, h.it.size.z) * 1.5, .1, .5); ringM.scale.setScalar(s * (1 + Math.sin(t * 6) * .05)); ringM.quaternion.setFromUnitVectors(V3(0, 0, 1), g.n); }
    if (h.it.furn) { if (g) { o.position.lerp(g.p, Math.min(1, dt * 12)); o.position.y = .05 + Math.sin(t * 5) * .012; } } else if (h.it.block && g) { o.position.lerp(g.p, Math.min(1, dt * 20)); o.rotation.set(0, 0, 0); }
    else { const asp = innerWidth / innerHeight, k = Math.min(1, .62 / Math.max(h.it.size.x, h.it.size.y, .3)); off.set(Math.min(.25, .17 * asp), -.25 - h.it.mid.y * .9 + (h.it.lift || 0) + Math.sin(t * 2) * .004, -.56).multiplyScalar(1); const w = off.applyQuaternion(camera.quaternion).add(camera.position); o.position.lerp(w, h.t < 1 ? Math.min(1, dt * 16) : 1); qh.setFromEuler(new THREE.Euler(h.it.tiltX ?? .12, (h.it.face || 0) - .3, 0)); o.quaternion.slerp(qh.premultiply(camera.quaternion), h.t < 1 ? Math.min(1, dt * 16) : 1); if (h.wob) { o.rotation.z += Math.sin(t * 30) * .02; } }
  }
}
