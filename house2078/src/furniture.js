// 絵には うつっていない ところ：ベッド、こたつ、たな、トイレ、キッチン、試着室、お風呂、274階エレベーター＆外階段
import { THREE, scene, M, T, mat, rawMat, glow, box, cyl, ball, plane, tube, group, bake, keep, mesh, canvasTex, text, rr, V3, U, rnd, sketch } from './core.js';
import { R, TO, HALL, FIT, BATH, EXT, EXT_D, solid, surf, blob, toilet, hall, fit, bath, ext, extTopCap, extMid, elevCab, wallShade } from './room.js';
import { add } from './items.js';
export const furn = {};
/** 動かせる家具。half=[横半分,奥行半分] が あたり判定 */
function F(id, name, g, x, z, ry, hx, hz, y1 = 2) { add(g, x, 0, z, ry); const s = solid(0, 0, 0, 0, y1); furn[id] = { id, name, o: g, hx, hz, s }; g.userData.f = furn[id]; syncSolid(furn[id]); return g; }
export function syncSolid(f) { const c = Math.abs(Math.cos(f.o.rotation.y)) > .7, a = c ? f.hx : f.hz, b = c ? f.hz : f.hx, p = f.o.position; Object.assign(f.s, { x0: p.x - a, x1: p.x + a, z0: p.z - b, z1: p.z + b }); }
const cloth = (c, r = .95) => mat(c, { roughness: r });
const under = (g, w, d) => g.add(blob(w, d));
/* 二段ベッド：上がけんちゃん、下がパパ */
export const bed = group(); export const papa = group(); export let zzz;
{
  const L = 1.92, W = .92, p = (x, z) => bed.add(box(.06, 1.62, .06, M.post, x, .81, z, { r: .006 }));
  for (const x of [-1, 1])for (const z of [-1, 1]) p(x * (W / 2 - .03), z * (L / 2 - .03));
  for (const y of [.3, 1.2]) { for (const s of [-1, 1]) bed.add(box(.03, .13, L - .1, M.trim, s * (W / 2 - .02), y, 0, { rot: true }), box(W - .1, .13, .03, M.trim, 0, y, s * (L / 2 - .02))); bed.add(box(W - .06, .03, L - .06, M.dark, 0, y - .03, 0, { r: 0 }), box(W - .08, .1, L - .08, cloth(0xf5efe2), 0, y + .04, 0, { r: .03, seg: 3 })); }
  for (const s of [-1, 1]) for (const y of [1.42, 1.56]) bed.add(s < 0 ? box(.02, .04, L - .1, M.trim, s * (W / 2 - .025), y, 0, { rot: true }) : box(.02, .04, L * .62, M.trim, s * (W / 2 - .025), y, L * .16, { rot: true }));
  for (let i = 0; i < 5; i++) bed.add(box(.02, .03, .3, M.trim, W / 2 + .012, .22 + i * .27, -L / 2 + .22, { rot: true })); for (const z of [-L / 2 + .07, -L / 2 + .37]) bed.add(box(.022, 1.3, .035, M.post, W / 2 + .012, .7, z));
  bed.add(box(.5, .09, .28, cloth(0xffffff), 0, 1.34, L / 2 - .24, { r: .04, seg: 3 }), box(.5, .09, .28, cloth(0xdfe8f2), 0, .44, L / 2 - .24, { r: .04, seg: 3 }));
  const ft = canvasTex(256, 256, (g, w) => { g.fillStyle = '#4a9d5b'; g.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++)for (let j = 0; j < 8; j++) { g.fillStyle = ['#4a9d5b', '#5cb36c', '#3f8a50', '#6fc27e'][(i * 3 + j * 5) % 4]; g.fillRect(i * 32, j * 32, 32, 32); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
  bed.add(box(W - .1, .08, 1.24, mat(0xffffff, { map: ft, roughness: .95 }), 0, 1.33, -.26, { r: .035, seg: 3, s: 2 }));
  const fu = cloth(0x3c5f93); papa.add(box(W - .1, .07, 1.3, fu, 0, .43, -.24, { r: .03, seg: 3 })); const b = ball(.5, fu, 0, .44, -.2); b.scale.set(.52, .42, 1.12); papa.add(b); const hd = ball(.1, mat(0xf0c39c, { roughness: .6 }), 0, .53, .62); const hair = ball(.105, cloth(0x201712), 0, .55, .64); hair.scale.set(1, .85, 1); papa.add(hd, hair); const nose = ball(.018, mat(0xeab48c), 0, .635, .58); papa.add(nose); for (const s of [-1, 1]) papa.add(box(.032, .005, .005, M.black, s * .036, .625, .575, { r: 0 })); bake(papa); keep(papa); bake(bed); bed.add(papa);
  zzz = keep(new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, g => text(g, 'Z', 64, 68, 100, '#dff0ff', { stroke: '#4a6fa0', lw: 14 })), transparent: true, depthWrite: false }))); zzz.scale.setScalar(.12); zzz.raycast = () => { }; bed.add(zzz); under(bed, 1.3, 2.3);
  surf(W - .1, .04, L - .1, 0, 1.36, 0, 'bed', bed); F('bed', 'にだんベッド', bed, R.x0 + .5, 4.68, 0, .5, .98, 1.7);
}
/* ラグ と こたつ */
export const kotatsu = group(); export const mikans = [];
{
  const t = canvasTex(512, 512, (g, W) => { const c = ['#c9503f', '#e9b44c', '#f2e2c0', '#4f8f6b', '#f2e2c0', '#3f6fa3']; c.forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(256, 256, 254 - i * 40, 0, 7); g.fill(); }); g.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 6000; i++) g.fillRect(rnd(W), rnd(W), 2, 5); });
  const rug = mesh(new THREE.CylinderGeometry(.92, .92, .012, 48), [cloth(0xa8412f), mat(0xffffff, { map: t, roughness: 1 }), cloth(0x333333)], .42, .007, 3.55); rug.userData.noline = true; scene.add(rug);
  kotatsu.add(box(.78, .035, .78, M.desk, 0, .4, 0, { r: .012, seg: 3 }), box(.7, .03, .7, M.post, 0, .372, 0)); const q = new THREE.CylinderGeometry(.5, .72, .33, 4, 6, true), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i); const k = 1 + Math.sin(a * 16) * .02 * (.17 - y) * 3; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } q.computeVertexNormals(); const fm = mat(0xffffff, { roughness: 1, side: THREE.DoubleSide, map: canvasTex(256, 128, (g, W, H) => { g.fillStyle = '#c95a45'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f0d9a8'; g.lineWidth = 5; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, H); g.moveTo(0, i * 32); g.lineTo(W, i * 32); g.stroke(); } g.fillStyle = '#ffffff30'; for (let i = 0; i < 8; i += 2) g.fillRect(i * 32, 0, 32, H); }) }); fm.map.wrapS = fm.map.wrapT = THREE.RepeatWrapping; fm.map.repeat.set(4, 1.4); const sk = mesh(q, fm, 0, .2, 0); sk.rotation.y = Math.PI / 4; kotatsu.add(sk);
  const bk = mesh(new THREE.CylinderGeometry(.115, .08, .05, 20, 1, true), mat(0xb98a4e, { side: THREE.DoubleSide, roughness: .9 }), .12, .445, .08); kotatsu.add(bk, cyl(.08, .08, .006, mat(0xa87b40), .12, .423, .08)); bake(kotatsu); under(kotatsu, 1.5, 1.5);
  surf(.76, .04, .76, 0, .398, 0, 'table', kotatsu); F('kotatsu', 'こたつ', kotatsu, .42, 3.55, 0, .5, .5, .45);
}
/* 起きてこたつでくつろぐパパ（昼間、または夜に起こしたときに登場！） */
export const papaUp = group(); export let papaSolid;
{
  const sk = mat(0xf0c39c, { roughness: .6 }), hr = cloth(0x201712), topM = cloth(0x3c5f93), panM = cloth(0x2b394e);
  // 緑の座布団＋あぐら脚＋上半身
  const body = group();
  body.add(
    box(.44, .05, .44, cloth(0x4c8a62), 0, .025, 0, { r: .022, seg: 2 }),
    box(.36, .13, .26, panM, 0, .11, .04, { r: .045, seg: 2 }),
    box(.34, .42, .21, topM, 0, .37, -.02, { r: .06, seg: 3 }),
    cyl(.065, .072, .07, sk, 0, .60, -.01, 14)
  );
  bake(body); papaUp.add(body);
  // 動く頭（メガネ・にっこり笑顔・鼻・ほっぺ）
  const head = keep(group()); head.position.set(0, .62, -.01);
  head.add(
    ball(.14, sk, 0, .14, 0, 20, 14),
    ball(.146, hr, 0, .175, -.025, 18, 12),
    box(.25, .065, .08, hr, 0, .235, .075, { r: .025 }),
    ball(.02, mat(0xe6ae84), 0, .13, .138, 10, 8)
  );
  // 優しいメガネ＋にっこり目＆口
  for (const s of [-1, 1]) {
    head.add(
      mesh(new THREE.TorusGeometry(.032, .0042, 6, 16), M.black, s * .048, .155, .132),
      box(.03, .005, .005, M.black, s * .048, .156, .134, { r: 0 }),
      ball(.022, mat(0xf29a90), s * .082, .115, .112, 8, 6)
    );
  }
  head.add(box(.034, .005, .005, M.black, 0, .155, .134, { r: 0 }));
  const sm = mesh(new THREE.TorusGeometry(.032, .006, 6, 14, Math.PI), M.black, 0, .092, .128); sm.rotation.z = Math.PI;
  head.add(sm);
  bake(head); papaUp.add(head); papaUp.userData.head = head;
  // 動く両腕（バンザイ・手を振る用）
  const mkArm = s => {
    const a = keep(group(
      box(.095, .32, .10, topM, 0, -.14, 0, { r: .038, seg: 2 }),
      ball(.048, sk, 0, -.31, 0, 10, 8)
    ));
    bake(a); a.position.set(s * .22, .53, -.01); a.rotation.set(-.35, 0, s * .14);
    papaUp.add(a); return a;
  };
  papaUp.userData.armL = mkArm(-1); papaUp.userData.armR = mkArm(1);
  papaUp.add(blob(.65, .65));
  papaUp.visible = false;
  add(papaUp, -.24, 0, 3.55, Math.PI / 2);
  papaSolid = solid(-.46, -.02, 3.33, 3.77, 1.05); papaSolid.on = false;
}
export function makeMikan() { const g = group(ball(.036, mat(0xf58a1c, { roughness: .55 }), 0, .031, 0)); g.children[0].scale.y = .84; g.add(cyl(.005, .007, .005, M.midoL || (M.midoL = mat(0x3f7a35)), 0, .062, 0, 6)); return bake(g); }
/* コレクションだな */
export const shelf = group(); export const shelfSlots = [];
{
  const w = 1.1, h = 1.5, d = .27; for (const s of [-1, 1]) shelf.add(box(.022, h, d, M.post, s * (w / 2 - .011), h / 2, 0)); shelf.add(box(w - .02, h, .01, M.dark, 0, h / 2, -d / 2 + .006, { r: 0 }));
  for (const y of [.04, .4, .76, 1.12, 1.489]) shelf.add(box(w - .04, .022, d, M.trim, 0, y, 0)); shelf.add(box(.56, .1, .012, M.cream, 0, 1.56, .11, { r: .004 }));
  const t = canvasTex(700, 120, (g, W, H) => { g.fillStyle = '#efe0bd'; g.fillRect(0, 0, W, H); text(g, 'けんちゃんの たからもの', W / 2, H / 2 + 5, 56, '#5a2c14'); }); shelf.add(plane(.55, .092, mat(0xffffff, { map: t }), 0, 1.56, .1165)); bake(shelf); under(shelf, 1.5, .7);
  for (const y of [.051, .411, .771, 1.131]) surf(w - .06, .02, d - .02, 0, y - .01 + .002, 0, 'shelf', shelf); surf(w, .02, d, 0, 1.492, 0, 'shelf', shelf);
  for (let r = 0; r < 4; r++)for (let c = 0; c < 6; c++) shelfSlots.push([-.44 + c * .176, [1.132, .772, .412, .052][r], -.03]);
  // ベッドの横（西壁沿い・東向き）へ配置
  F('shelf', 'たからものだな', shelf, R.x0 + .15, 3.04, Math.PI / 2, .56, .15, 1.6);
}
/* ブロックばこ */
export const blockBox = group(); export const BLOCKC = [0x9a6a3c, 0x7a7f86, 0x4aa84f, 0xe2574c, 0xf0c033, 0x3d8fd9, 0xf4f1ea, 0x8f5cc9];
{ const w = .52, d = .36, h = .26; for (const s of [-1, 1]) blockBox.add(box(w, h, .018, M.drawer, 0, h / 2, s * d / 2), box(.018, h, d, M.drawer, s * w / 2, h / 2, 0)); blockBox.add(box(w, .015, d, M.dark, 0, .01, 0, { r: 0 })); let i = 0; for (let x = -2; x <= 2; x++)for (let z = -1; z <= 1; z++) { const b = box(.088, .088, .088, mat(BLOCKC[i++ % 8], { roughness: .7 }), x * .096, .17 + rnd(.05), z * .1, { r: .006 }); b.rotation.set(rnd(-.2, .2), rnd(-.4, .4), rnd(-.2, .2)); blockBox.add(b); } blockBox.add(plane(.36, .1, mat(0xffffff, { map: canvasTex(512, 142, (g, W, H) => { g.fillStyle = '#efe0bd'; g.fillRect(0, 0, W, H); text(g, 'ブロックばこ', W / 2, H / 2 + 5, 70, '#5a2c14'); }) }), 0, .13, d / 2 + .0105)); bake(blockBox); under(blockBox, .8, .6); F('blockBox', 'ブロックばこ', blockBox, -.72, 5.45, Math.PI, .28, .2, .3); }
/* かんようしょくぶつ */
export const plant = group(); { plant.add(cyl(.13, .1, .24, mat(0xd97b4a, { roughness: .8 }), 0, .12, 0), cyl(.12, .12, .01, mat(0x3b2616), 0, .236, 0)); const l = mat(0x3c8a46, { roughness: .6, side: THREE.DoubleSide }); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = .45 + (i % 4) * .12, s = mesh(new THREE.SphereGeometry(.15, 10, 6), l, Math.cos(a) * .13, .3 + q * .62, Math.sin(a) * .13); s.scale.set(.42, 1.25, .06); s.rotation.set(Math.sin(a) * .7, -a, -Math.cos(a) * .7 - .1); plant.add(s, tube([[0, .23, 0], [Math.cos(a) * .05, .3 + q * .3, Math.sin(a) * .05], [Math.cos(a) * .12, .28 + q * .6, Math.sin(a) * .12]], .005, l, 6, 5)); } bake(plant); under(plant, .55, .55); F('plant', 'うえき', plant, .14, 5.42, 0, .16, .16, 1); }
/* そうじロボ 2078ごう */
export const robo = group(); { robo.add(cyl(.15, .155, .07, M.white, 0, .045, 0, 36), cyl(.11, .11, .008, mat(0x2d3442, { roughness: .2 }), 0, .084, 0, 32), box(.19, .03, .02, M.black, 0, .045, .142, { r: .008 })); for (const s of [-1, 1]) robo.add(ball(.013, glow(0x74f3ff), s * .042, .062, .15, 10, 8)); robo.add(ball(.014, glow(0x74f3ff), 0, .088, 0, 10, 6)); const t = canvasTex(128, 128, (g) => { text(g, '2078', 64, 66, 46, '#9fe9ff'); }); const p = plane(.13, .13, mat(0xffffff, { map: t, transparent: true }), 0, .0885, .045); p.rotation.x = -Math.PI / 2; robo.add(p); bake(robo); under(robo, .42, .42); add(robo, .3, 0, 2.1); }
/* 額：けんちゃんの元の絵 */
export const frame = group(); { const w = 1.02, h = .72; for (const s of [-1, 1]) frame.add(box(w + .1, .05, .035, M.gold, 0, s * (h / 2 + .024), .017, { r: .01, seg: 2 }), box(.05, h, .035, M.gold, s * (w / 2 + .024), 0, .017, { r: .01, seg: 2 })); frame.add(plane(w, h, rawMat(0xffffff, { map: T.draw }), 0, 0, .008), box(.4, .06, .008, M.gold, 0, -h / 2 - .1, .004), plane(.38, .048, mat(0xffffff, { map: canvasTex(640, 84, (g, W, H) => { g.fillStyle = '#e8c25a'; g.fillRect(0, 0, W, H); text(g, 'けんちゃんハウス  さく：けんちゃん', W / 2, H / 2 + 3, 40, '#3a2408', { max: 610 }); }) }), 0, -h / 2 - .1, .0085)); bake(frame); frame.add(wallShade(w + .1, h + .1)); add(frame, -.72, 1.52, R.z1 - .001, Math.PI); }
/* カレンダー（試着室と洗濯機の間の壁） */
export const cal = group(); export let calTex; { calTex = canvasTex(512, 640); cal.add(plane(.3, .375, mat(0xffffff, { map: calTex, roughness: .8 }), 0, 0, .004), box(.3, .012, .012, M.steel, 0, .19, .004)); bake(cal); add(cal, R.x1 - .001, 1.52, 2.02, -Math.PI / 2); }
export function drawCal(y, m, d) { calTex.redraw((g, W, H) => { g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, W, H); g.fillStyle = ['#7fb7e0', '#f2a7b5', '#f5b7cf', '#f7c6d9', '#6fbf73', '#7f9fd9', '#4aa3df', '#ffa63d', '#d9b14a', '#e0803a', '#b5723c', '#c9382f'][m - 1]; g.fillRect(0, 0, W, 130); text(g, `${y}年 ${m}月`, W / 2, 70, 66, '#fff'); const f = new Date(0); f.setFullYear(y, m - 1, 1); f.setHours(0); const s = f.getDay(), z = new Date(0); z.setFullYear(y, m, 0); const n = z.getDate(); '日月火水木金土'.split('').forEach((c, i) => text(g, c, 44 + i * 71, 168, 34, i ? i === 6 ? '#2a62c0' : '#444' : '#d03a2a')); for (let i = 1; i <= n; i++) { const c = (i + s - 1) % 7, r = (i + s - 1) / 7 | 0, x = 44 + c * 71, yy = 228 + r * 66; if (i === d) { g.fillStyle = '#ffe07a'; g.beginPath(); g.arc(x, yy, 31, 0, 7); g.fill(); } if (m === 12 && i === 12) { g.strokeStyle = '#d92a1c'; g.lineWidth = 6; g.beginPath(); g.arc(x, yy, 32, .3, 6.9); g.stroke(); } text(g, i, x, yy + 2, 38, c ? c === 6 ? '#2a62c0' : '#333' : '#d03a2a'); } if (m === 12) text(g, '12×12 が カギ！', W - 20, H - 26, 32, '#d92a1c', { a: 'right' }); }); }
/* ===== 洗面台（お風呂のドアの左：z = 3.09..3.91, x = 1.90..2.38） ===== */
export const vanity = {};
{
  const root = group(); add(root, R.x1 - .24, 0, 3.50, -Math.PI / 2);
  vanity.root = root;
  const g = group();
  const cabM = mat(0xf4f1ea, { roughness: .35 }), woodM = M.desk, ceramic = mat(0xf9fbfc, { roughness: .14 }), bowlIn = mat(0xeaf2f6, { roughness: .12 });
  const W = .82, D = .48, H = .78;
  // 下部収納キャビネット（両開き扉＋シルバー取っ手＋けこみ）
  g.add(
    box(W - .04, .08, D - .06, M.dark, 0, .04, -.02, { r: .004 }),
    box(W, H - .08, D - .02, woodM, 0, .08 + (H - .08) / 2, -.01, { r: .006 }),
    box(.38, .60, .018, cabM, -.20, .42, D / 2 - .004, { r: .006 }),
    box(.38, .60, .018, cabM, .20, .42, D / 2 - .004, { r: .006 }),
    box(.016, .16, .018, M.metal, -.045, .52, D / 2 + .012, { r: .005 }),
    box(.016, .16, .018, M.metal, .045, .52, D / 2 + .012, { r: .005 })
  );
  // 洗面カウンター天板＋くぼみボウル（左右の縁・前後の縁・底面で立体ボウルを形成）
  g.add(
    box(W + .01, .035, .07, ceramic, 0, H + .018, D / 2 - .035, { r: .008 }),      // 前縁
    box(W + .01, .035, .13, ceramic, 0, H + .018, -D / 2 + .065, { r: .008 }),     // 奥縁（蛇口台）
    box(.17, .035, D - .18, ceramic, -.325, H + .018, .02, { r: .008 }),           // 左カウンター
    box(.17, .035, D - .18, ceramic, .325, H + .018, .02, { r: .008 }),            // 右カウンター
    // ボウル内壁＆底
    box(.50, .02, .30, bowlIn, 0, H - .075, .02, { r: .004 }),
    box(.50, .10, .02, bowlIn, 0, H - .025, .165, { r: .004 }),
    box(.50, .10, .02, bowlIn, 0, H - .025, -.115, { r: .004 }),
    box(.02, .10, .30, bowlIn, -.245, H - .025, .02, { r: .004 }),
    box(.02, .10, .30, bowlIn, .245, H - .025, .02, { r: .004 }),
    // 排水口＋バックガードパネル
    cyl(.026, .026, .006, M.metal, 0, H - .063, .01, 18),
    cyl(.016, .016, .008, M.black, 0, H - .062, .01, 14),
    box(W, .24, .018, ceramic, 0, H + .15, -D / 2 + .009, { r: .004 })
  );
  // 曲線メッキ蛇口＋温水/冷水ハンドル
  g.add(
    cyl(.022, .026, .045, M.metal, 0, H + .055, -.175, 16),
    tube([[0, H + .07, -.175], [0, H + .22, -.175], [0, H + .265, -.11], [0, H + .21, -.045]], .012, M.metal, 20),
    cyl(.016, .016, .024, M.metal, .055, H + .065, -.175, 12),
    box(.065, .012, .016, M.metal, .078, H + .082, -.16, { r: .004 }),
    ball(.005, M.red, .045, H + .074, -.158, 8, 6), ball(.005, M.blue, .065, H + .074, -.158, 8, 6)
  );
  // サイドタオルハンガー（お風呂側・右側面）＋水色フェイスタオル
  g.add(
    cyl(.008, .008, .26, M.metal, W / 2 + .028, .66, .02, 10).rotateX(Math.PI / 2),
    box(.035, .02, .02, M.metal, W / 2 + .012, .66, -.10), box(.035, .02, .02, M.metal, W / 2 + .012, .66, .14),
    box(.024, .28, .21, cloth(0x7ac4e8, .98), W / 2 + .03, .53, .02, { r: .012, seg: 2 })
  );
  // 上部鏡キャビネット枠＋左右小物ポケット＋タオル＆ボトル装飾
  const mw = .52, mh = .68, my = 1.45, mz = -.125;
  g.add(
    box(W, .82, .12, cabM, 0, my, -D / 2 + .06, { r: .006 }),
    box(mw + .04, mh + .04, .02, M.metal, 0, my, mz + .004, { r: .005 }),
    // 左ポケット（たたみタオル・小瓶）
    box(.13, .016, .11, M.white, -.34, 1.16, -.14), box(.13, .016, .11, M.white, -.34, 1.44, -.14),
    box(.10, .055, .09, cloth(0x8ed6f2), -.34, 1.195, -.14, { r: .016 }),
    cyl(.022, .024, .10, mat(0xffc0d4, { roughness: .25 }), -.35, 1.50, -.14, 12),
    cyl(.016, .018, .08, mat(0x9ce2b4, { roughness: .25 }), -.30, 1.49, -.15, 12),
    // 右ポケット（ドライヤー掛け用フック板）
    box(.13, .016, .11, M.white, .34, 1.44, -.14),
    box(.02, .05, .04, M.metal, .34, 1.24, -.11, { r: .004 })
  );
  // 鏡の上のLEDバーライト
  vanity.ledM = glow(0xfff8e6);
  const led = keep(box(.56, .024, .035, vanity.ledM, 0, my + mh / 2 + .055, -.085, { r: .006 }));
  root.add(led);
  // 洗面ボウル内の水流＆たまる水面
  vanity.stream = keep(cyl(.0075, .01, .24, mat(0xbfe8f8, { transparent: true, opacity: .75, roughness: .05 }), 0, H + .08, -.045, 10));
  vanity.stream.visible = false; root.add(vanity.stream);
  vanity.water = keep(mesh(new THREE.PlaneGeometry(.46, .26), mat(0x9ee0f8, { transparent: true, opacity: .68, roughness: .06 }), 0, H - .05, .02));
  vanity.water.rotation.x = -Math.PI / 2; vanity.water.visible = false; root.add(vanity.water);
  // 泡ハンドソープ（左カウンター）
  const soap = keep(group(
    cyl(.036, .04, .095, mat(0xffffff, { roughness: .25 }), 0, .048, 0, 16),
    cyl(.037, .038, .032, mat(0x5ac4f0, { roughness: .3 }), 0, .048, 0, 16),
    cyl(.011, .013, .032, M.white, 0, .11, 0, 12),
    box(.018, .014, .042, M.white, 0, .13, .015, { r: .004 })
  ));
  bake(soap); soap.position.set(-.32, H + .035, .04); root.add(soap); vanity.soap = soap;
  // 歯ブラシ立て＆カラフル歯ブラシ2本＆歯みがき粉＆うがいコップ（右カウンター）
  const br = keep(group());
  // うがいコップ
  br.add(mesh(new THREE.CylinderGeometry(.034, .028, .078, 18, 1, true), mat(0x7fd4f6, { roughness: .25, side: THREE.DoubleSide }), -.045, .039, .02), cyl(.028, .028, .006, mat(0x7fd4f6), -.045, .003, .02, 16));
  // 歯ブラシスタンド＋歯ブラシ2本（青・緑）＋歯みがき粉
  br.add(cyl(.028, .03, .072, M.white, .03, .036, -.01, 16));
  const tb1 = group(box(.008, .135, .008, mat(0x2d84e8), 0, .068, 0, { r: .003 }), box(.012, .024, .014, M.white, 0, .128, .006, { r: .002 }));
  tb1.position.set(.02, .015, -.01); tb1.rotation.z = .14; br.add(tb1);
  const tb2 = group(box(.008, .135, .008, mat(0x46b868), 0, .068, 0, { r: .003 }), box(.012, .024, .014, M.white, 0, .128, .006, { r: .002 }));
  tb2.position.set(.042, .015, -.015); tb2.rotation.z = -.16; br.add(tb2);
  br.add(box(.028, .095, .018, mat(0xf6f6f6), .03, .06, .042, { r: .006 }), cyl(.009, .009, .016, M.red, .03, .008, .042, 10));
  bake(br); br.position.set(.31, H + .035, .03); root.add(br); vanity.brush = br;
  // ドライヤー（鏡の右横フック）
  const dr = keep(group(
    cyl(.034, .03, .13, mat(0xf26d85, { roughness: .28 }), 0, .03, 0, 16).rotateX(Math.PI / 2),
    cyl(.026, .032, .028, M.black, 0, .03, .072, 14).rotateX(Math.PI / 2),
    cyl(.015, .013, .11, mat(0xf26d85, { roughness: .28 }), 0, -.035, -.018, 12).rotateX(-.22),
    ball(.006, M.white, 0, -.015, .002, 8, 6)
  ));
  bake(dr); dr.position.set(.34, 1.24, -.06); dr.rotation.y = -.25; root.add(dr); vanity.dryer = dr;
  // インタラクションアンカー（蛇口・鏡）
  vanity.sink = keep(group()); vanity.sink.position.set(0, H + .08, 0); root.add(vanity.sink);
  vanity.mirror = keep(group()); vanity.mirror.position.set(0, my, -.11); root.add(vanity.mirror);
  // 鏡 Reflector のワールド位置 [x, y, z, w, h]（東壁に背を向けて西向き）
  vanity.mhole = [R.x1 - .24 - (-.112), my, 3.50, mw, mh];
  bake(g); root.add(g); root.add(blob(W + .2, D + .2));
  solid(R.x1 - .50, R.x1, 3.08, 3.92, 1.90);
}
/* ===== 洗濯機（洗面台のとなり・左：z = 2.28..2.94, x = 1.78..2.38） ===== */
export const washer = {};
{
  const root = group(); add(root, R.x1 - .30, 0, 2.61, -Math.PI / 2);
  washer.root = root;
  const g = group();
  const W = .64, D = .58, H = .96;
  const panM = mat(0xeaecef, { roughness: .4 }), bodyM = mat(0xf7f8fa, { roughness: .24 }), trimM = mat(0xdfe4ea, { roughness: .32 }), darkIn = mat(0x28303a, { roughness: .45 });
  // 防水パン＆排水ホース（振動しない土台）
  g.add(
    box(W + .06, .036, D + .04, panM, 0, .018, 0, { r: .008 }),
    box(W + .02, .022, D, mat(0xd8dde3), 0, .026, 0, { r: .004 }),
    tube([[-.22, .04, -.26], [-.28, .03, -.26], [-.31, .03, -.16]], .016, mat(0xcfd4da), 10, 6)
  );
  bake(g); root.add(g); root.add(blob(W + .24, D + .24));
  // 洗濯機本体（脱水時にブルブル振動するグループ）
  const body = keep(group()); root.add(body); washer.body = body;
  const bg = group();
  bg.add(
    // 下部ボディ（ドラム窓の周囲を構成）
    box(W, .80, D - .04, bodyM, 0, .436, -.02, { r: .022, seg: 2 }),
    // 上部斜め操作パネル枠
    box(W, .16, D - .12, bodyM, 0, .90, -.06, { r: .018, seg: 2 }),
    box(W - .02, .14, .10, trimM, 0, .90, .20, { r: .014, seg: 2 }).rotateX(-.38),
    // 左上の洗剤ケース引き出し線
    box(.16, .09, .016, bodyM, -.20, .90, .248, { r: .005 }).rotateX(-.38),
    // ドラム槽の暗い奥面（丸窓の奥）
    cyl(.205, .205, .06, darkIn, 0, .49, .242, 28).rotateX(Math.PI / 2),
    // ドラム周囲のゴムパッキン
    mesh(new THREE.TorusGeometry(.205, .016, 10, 28), mat(0x525a64, { roughness: .7 }), 0, .49, .27)
  );
  bake(bg); body.add(bg);
  // ドラム内イルミLEDリング（コース色に合わせて光る！）
  washer.drumLightM = glow(0x283444);
  body.add(keep(mesh(new THREE.TorusGeometry(.192, .009, 8, 26), washer.drumLightM, 0, .49, .265)));
  // 回転ドラム（中のステンレス羽根＋色とりどりの洗濯物＋泡がぐるぐる回る！）
  const drum = keep(group()); drum.position.set(0, .49, .258); body.add(drum); washer.drum = drum;
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    drum.add(box(.022, .07, .025, M.steel, Math.cos(a) * .15, Math.sin(a) * .15, -.005).rotateZ(a));
  }
  const clothes = [
    [0xd8432f, -.07, -.05, .09, .065], [0x2f69b5, .06, -.06, .085, .06],
    [0xf0c033, 0, .06, .095, .055], [0x3f9a57, -.08, .05, .075, .055],
    [0xf284a8, .08, .03, .065, .05], [0xf6f2e8, .01, -.01, .08, .055]
  ];
  clothes.forEach(([c, cx, cy, cw, ch], i) => {
    const cl = box(cw, ch, .04, cloth(c, .95), cx, cy, .004, { r: .018, seg: 2 });
    cl.rotation.z = i * .7;
    drum.add(cl);
  });
  // 洗濯中のモコモコ泡（運転中に表示・洗剤投入で拡大！）
  const foams = keep(group());
  const fm = mat(0xffffff, { transparent: true, opacity: .88, roughness: .45 });
  for (let i = 0; i < 16; i++) {
    const a = i * 2.399, r = .03 + (i % 5) * .034;
    const fb = ball(.024 + (i % 3) * .01, fm, Math.cos(a) * r, Math.sin(a) * r, .018, 10, 8);
    fb.userData = { ph: i * 1.1 };
    foams.add(fb);
  }
  foams.visible = false; drum.add(foams); washer.foams = foams;
  // 開閉式・透明丸窓ドア（左端ヒンジ）
  const doorPivot = keep(group()); doorPivot.position.set(-.22, .49, .282); body.add(doorPivot); washer.doorPivot = doorPivot;
  const dg = group();
  dg.add(
    mesh(new THREE.TorusGeometry(.215, .022, 12, 32), M.metal, .22, 0, 0),
    mesh(new THREE.TorusGeometry(.192, .012, 10, 28), M.black, .22, 0, .008),
    box(.024, .11, .022, M.metal, .42, 0, .018, { r: .006 })
  );
  bake(dg);
  const wGlass = keep(mesh(new THREE.CircleGeometry(.188, 28), mat(0xcce8f8, { transparent: true, opacity: .24, roughness: .06, side: THREE.DoubleSide }), .22, 0, .012));
  wGlass.userData.noline = true;
  doorPivot.add(dg, wGlass);
  // 上部デジタル液晶パネル＆スタートLED
  washer.lcdTex = canvasTex(384, 128);
  const lcd = keep(plane(.24, .08, glow(0xffffff, { map: washer.lcdTex, toneMapped: false }), .04, .91, .258));
  lcd.rotation.x = -.38; body.add(lcd);
  washer.ledM = glow(0x3dff8a);
  body.add(keep(ball(.012, washer.ledM, .22, .915, .254, 10, 8)));
  washer.panel = keep(group()); washer.panel.position.set(0, .88, .10); body.add(washer.panel);
  // 洗濯機の上のランドリーラック（洗剤・柔軟剤・洗濯かご）
  const det = keep(group());
  det.add(
    box(.64, .024, .26, M.desk, 0, -.12, 0, { r: .005 }),
    box(.02, .16, .20, M.steel, -.26, -.20, -.03), box(.02, .16, .20, M.steel, .26, -.20, -.03),
    // 洗剤ボトル（青）＋柔軟剤ボトル（ピンク）＋漂白剤（白）
    box(.085, .17, .065, mat(0x2e82db, { roughness: .3 }), -.22, -.02, .01, { r: .012 }),
    cyl(.018, .02, .035, M.white, -.22, .08, .01, 12),
    box(.078, .155, .062, mat(0xf48cb2, { roughness: .3 }), -.11, -.028, .01, { r: .012 }),
    cyl(.016, .018, .03, M.white, -.11, .064, .01, 12),
    // 洗濯かご（木目調バスケット＋畳んだタオル）
    box(.28, .16, .20, mat(0xd4b282, { roughness: .8 }), .13, -.028, .01, { r: .014 }),
    box(.24, .045, .16, cloth(0xf7f5ee), .13, .055, .01, { r: .014 }),
    box(.22, .04, .15, cloth(0x88ccf0), .13, .092, .01, { r: .014 })
  );
  bake(det); det.position.set(0, 1.56, -.14); root.add(det); washer.detergent = det;
  // 洗濯機の天板（奥側）にも小物を置ける＋当たり判定（斜め操作パネル手前は空ける）
  surf(.42, .04, W - .04, R.x1 - .21, H - .02, 2.61, 'table');
  solid(R.x1 - .62, R.x1, 2.26, 2.96, 1.05);
}
/* ===== トイレの中 ===== */
export const wc = {}; const addT = (o, ...a) => { add(o, ...a); toilet.add(o); };
{
  const p = mat(0xf7f8f6, { roughness: .12 }), g = group(), cx = (TO.x0 + TO.x1) / 2, z = TO.z0; const lathe = (pts, sx = 1, sz = 1) => { const o = mesh(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 32), p); o.scale.set(sx, 1, sz); return o; };
  const bowl = lathe([[.1, 0], [.105, .02], [.085, .12], [.12, .24], [.175, .34], [.185, .385], [.15, .39], [.135, .35], [.09, .24], [.04, .2], [0, .2]], 1, 1.28); bowl.position.set(cx, 0, z + .46); g.add(bowl, box(.22, .3, .3, p, cx, .16, z + .18, { r: .03, seg: 3 }), box(.4, .34, .18, p, cx, .58, z + .11, { r: .03, seg: 3 }), box(.42, .035, .2, p, cx, .765, z + .11, { r: .014, seg: 3 }));
  bake(g); toilet.add(g); wc.base = g; const seat = mesh(new THREE.TorusGeometry(.15, .028, 10, 32), p, cx, .4, z + .46); seat.rotation.x = Math.PI / 2; seat.scale.set(1, 1.28, .5); toilet.add(seat);
  wc.water = mesh(new THREE.CircleGeometry(.1, 28), mat(0x9fd4e8, { roughness: .05, transparent: true, opacity: .85 }), cx, .255, z + .46); wc.water.rotation.x = -Math.PI / 2; toilet.add(wc.water); const sw = canvasTex(128, 128, g => { g.translate(64, 64); g.strokeStyle = '#ffffff'; g.lineWidth = 5; for (let k = 0; k < 4; k++) { g.beginPath(); for (let a = 0; a < 5; a += .2) g.lineTo(Math.cos(a + k * 1.57) * a * 12, Math.sin(a + k * 1.57) * a * 12); g.stroke(); } }); wc.swirl = mesh(new THREE.CircleGeometry(.1, 28), new THREE.MeshBasicMaterial({ map: sw, transparent: true, opacity: 0 }), cx, .257, z + .46); wc.swirl.rotation.x = -Math.PI / 2; toilet.add(wc.swirl);
  const lid = wc.lid = group(); { const l = mesh(new THREE.CylinderGeometry(.18, .18, .02, 32), p, 0, .006, .2); l.scale.set(1, 1, 1.28); lid.add(l); lid.position.set(cx, .42, z + .24); lid.rotation.x = 0; toilet.add(lid); }
  const fl = wc.flush = group(box(.06, .02, .03, M.metal, 0, 0, 0, { r: .006 }), cyl(.012, .012, .03, M.metal, -.03, 0, -.012).rotateX(Math.PI / 2)); fl.position.set(cx + .235, .66, z + .15); toilet.add(fl);
  const s = wc.sink = group(), sx = TO.x0 + .19, sz = -.98; const b2 = lathe([[.0, .0], [.05, .01], [.12, .05], [.17, .13], [.175, .145], [.155, .145], [.11, .075], [.04, .045], [0, .045]], 1, 1.1); b2.position.y = .66; s.add(b2, cyl(.045, .06, .66, p, -.04, .33, 0), box(.1, .05, .3, p, -.13, .78, 0, { r: .02 })); s.add(tube([[-.13, .8, 0], [-.13, .95, 0], [-.08, .98, 0], [-.02, .95, 0], [-.015, .92, 0]], .011, M.metal, 20), cyl(.018, .02, .03, M.metal, -.13, .815, .07), box(.05, .01, .014, M.metal, -.12, .833, .07)); bake(s); addT(s, sx, 0, sz);
  wc.stream = cyl(.007, .009, .19, mat(0xbfe6f5, { transparent: true, opacity: .7, roughness: .05 }), sx - .015, .815, sz, 10); wc.stream.visible = false; toilet.add(wc.stream);
  wc.mirror = group(); wc.mirror.add(box(.02, .54, .44, M.metal, 0, 0, 0, { r: .006 })); addT(wc.mirror, TO.x0 + .012, 1.32, sz); wc.mhole = [TO.x0 + .024, 1.32, sz, .4, .5];
  const u = wc.urinal = group(); { const q = lathe([[.12, 0], [.15, .08], [.155, .3], [.15, .5], [.12, .62], [.05, .66], [0, .66]], 1, .8); q.geometry = new THREE.LatheGeometry([[.12, 0], [.15, .06], [.16, .3], [.15, .5], [.12, .6], [.05, .65], [0, .66]].map(a => new THREE.Vector2(...a)), 28, Math.PI * .72, Math.PI * 1.56); q.material = mat(0xf7f8f6, { roughness: .12, side: THREE.DoubleSide }); const bt = cyl(.13, .1, .03, p, 0, .015, 0, 28); u.add(q, bt, box(.28, .72, .05, p, 0, .36, -.12, { r: .02 }), box(.05, .03, .02, M.metal, 0, .74, -.1), ball(.008, glow(0xff4040), 0, .74, -.088, 8, 6)); bake(u); } addT(u, TO.x1 - .15, .42, -.62, -Math.PI / 2);
  const tp = wc.paper = group(), r = keep(group(cyl(.05, .05, .1, mat(0xffffff, { roughness: 1 }), 0, 0, 0).rotateZ(Math.PI / 2), cyl(.018, .018, .104, mat(0xb8956a), 0, 0, 0).rotateZ(Math.PI / 2), box(.1, .0015, .02, mat(0xe4e4e4), 0, .0505, 0, { r: 0 }))); tp.add(r, box(.13, .02, .06, M.metal, 0, .062, -.02, { r: .004 })); const sh = keep(plane(.1, .12, mat(0xffffff, { side: THREE.DoubleSide, roughness: 1 }), 0, -.06, .05)); sh.geometry.translate(0, -.0, 0); tp.add(sh); wc.roll = r; wc.sheet = sh; addT(tp, TO.x1 - .07, .72, -1.45, -Math.PI / 2);
  wc.sw = group(box(.07, .11, .008, M.white, 0, 0, 0), keep(box(.03, .05, .012, M.cream, 0, 0, .006))); addT(wc.sw, TO.x0 + .006, 1.25, -.3, Math.PI / 2);
  wc.lampM = glow(0x554a3c); const l = cyl(.12, .12, .05, wc.lampM, cx, TO.h - .02, -1.0); toilet.add(l);
  const pos = canvasTex(360, 480, (g, W, H) => { g.fillStyle = '#fff8e6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1247a8'; g.lineWidth = 12; g.strokeRect(10, 10, W - 20, H - 20); text(g, 'トイレの', W / 2, 74, 46, '#1247a8'); text(g, 'おやくそく', W / 2, 130, 46, '#1247a8'); ['1 ながす', '2 手をあらう', '3 でんきをけす', '？ 3かい ながすと…'].forEach((s, i) => text(g, s, 38, 206 + i * 66, i > 2 ? 28 : 36, i > 2 ? '#c4402c' : '#333', { a: 'left', max: 300 })); }); const po = plane(.24, .32, mat(0xffffff, { map: pos, roughness: .8 }), cx, 1.5, z + .002); toilet.add(po);
  solid(cx - .22, cx + .22, z, z + .7, .8); solid(TO.x0, sx + .16, sz - .19, sz + .19, .9); solid(TO.x1 - .28, TO.x1, -.78, -.46, 1.2); solid(TO.x0 - .1, TO.x0, z, -.12); solid(TO.x1, TO.x1 + .1, z, -.12);
}
/* ===== 試着室の中（大型女優ミラー・ハンガーラック・帽子棚・スツール・ファッションショー盤） ===== */
export const fitRoom = {};
{
  const g = group(), { x0, x1, z0, z1 } = FIT, cz = (z0 + z1) / 2;
  // 東壁の大型全身女優ミラー（x = x1 - .035, z = 1.30：入口から一直線。足元から帽子まで全身がうつる大きさ）
  const mw = .92, mh = 1.66, my = .98, mx = x1 - .035;
  const fM = M.gold, bM = M.dark;
  const mf = keep(group(
    box(.03, mh + .12, .055, fM, mx, my, cz - mw / 2 - .025, { r: .008 }),
    box(.03, mh + .12, .055, fM, mx, my, cz + mw / 2 + .025, { r: .008 }),
    box(.03, .055, mw + .12, fM, mx, my + mh / 2 + .028, cz, { r: .008 }),
    box(.03, .055, mw + .12, fM, mx, my - mh / 2 - .028, cz, { r: .008 }),
    box(.015, mh, mw, bM, mx + .018, my, cz, { r: 0 })
  ));
  bake(mf); fit.add(mf); fitRoom.mirrorFrame = mf;
  // 女優ミラーの電球12個（色変更対応）
  fitRoom.bulbM = glow(0xfff5d8);
  const bulbs = group();
  for (let i = 0; i < 5; i++) {
    const by = my - .66 + i * .33;
    bulbs.add(ball(.02, fitRoom.bulbM, mx - .022, by, cz - mw / 2 - .025, 10, 8), ball(.02, fitRoom.bulbM, mx - .022, by, cz + mw / 2 + .025, 10, 8));
  }
  for (let i = 0; i < 5; i++) {
    const bz = cz - .36 + i * .18;
    bulbs.add(ball(.02, fitRoom.bulbM, mx - .022, my + mh / 2 + .028, bz, 10, 8));
  }
  fit.add(keep(bulbs));
  fitRoom.mhole = [mx - .018, my, cz, mw, mh]; fitRoom.mw = mw; fitRoom.mh = mh;
  fitRoom.mirror = keep(group()); fitRoom.mirror.position.set(mx - .02, my, cz); fit.add(fitRoom.mirror);
  // 鏡の手前のフットライト（ランウェイの はし）。ここより前へは進めないので、鏡に近づきすぎて顔や帽子が切れない
  const flx = x1 - .50;
  g.add(box(.06, .045, mw + .16, M.desk, flx, .023, cz, { r: .008 }));
  const foot = group();
  for (let i = 0; i < 6; i++) foot.add(ball(.014, fitRoom.bulbM, flx - .032, .03, cz - (mw + .04) / 2 + i * (mw + .04) / 5, 8, 6));
  fit.add(keep(foot));
  solid(flx - .02, x1, z0, z1, .75);
  // ハンガーラック（北壁 z = z0 + .18, x = 2.74..3.76）
  const rx0 = 2.78, rx1 = 3.74, rcx = (rx0 + rx1) / 2, rz = z0 + .22;
  g.add(
    box(rx1 - rx0 + .1, .035, .32, M.desk, rcx, .018, rz, { r: .006 }),
    cyl(.014, .014, 1.56, M.metal, rx0, .79, rz, 12),
    cyl(.014, .014, 1.56, M.metal, rx1, .79, rz, 12),
    cyl(.014, .014, rx1 - rx0 + .06, M.metal, rcx, 1.56, rz, 12).rotateZ(Math.PI / 2)
  );
  // ハンガーに掛かったカラフルな服たち（触ると揺れる！）
  const hg = keep(group()); hg.position.set(rcx, 1.56, rz);
  const cols = [0xd8432f, 0x2f69b5, 0xf0c033, 0x3f9a57, 0xf8f3eb, 0x23262e, 0xffc83d];
  cols.forEach((c, i) => {
    const hx = -.40 + i * .132;
    const h1 = group();
    h1.add(
      tube([[0, 0, 0], [0, -.04, 0], [0, -.09, -.11]], .004, M.metal, 6, 4),
      tube([[0, -.04, 0], [0, -.09, .11]], .004, M.metal, 6, 4),
      box(.042, .44, .26, cloth(c, .9), 0, -.32, 0, { r: .018, seg: 2 })
    );
    h1.position.set(hx, 0, 0);
    h1.rotation.z = rnd(-.04, .04);
    hg.add(h1);
  });
  fit.add(hg); fitRoom.hangers = hg;
  fitRoom.rack = keep(group()); fitRoom.rack.position.set(rcx, .95, rz); fit.add(fitRoom.rack);
  solid(rx0 - .06, rx1 + .06, z0, rz + .18, 1.65);
  // 帽子ディスプレイ棚（南壁 z = z1 - .17, x = 3.16..3.86）
  const hcx = 3.52, hz = z1 - .16;
  const hs = keep(group(
    box(.72, .026, .26, M.desk, 0, -.27, 0, { r: .005 }),
    box(.72, .026, .26, M.desk, 0, .23, 0, { r: .005 }),
    box(.025, .64, .24, M.post, -.34, -.03, 0), box(.025, .64, .24, M.post, .34, -.03, 0),
    mesh(new THREE.SphereGeometry(.09, 16, 8, 0, 7, 0, 1.57), mat(0x1f7fd0), -.2, -.25, 0),
    cyl(.14, .145, .01, mat(0xe3c069), .18, -.25, 0), cyl(.07, .085, .06, mat(0xe3c069), .18, -.22, 0),
    mesh(new THREE.ConeGeometry(.08, .2, 16), mat(0x3b2a63), -.18, .34, 0), cyl(.13, .13, .01, mat(0x3b2a63), -.18, .25, 0),
    cyl(.075, .07, .045, M.gold, .18, .27, 0, 16)
  ));
  bake(hs); hs.position.set(hcx, 1.15, hz); fit.add(hs); fitRoom.hatShelf = hs;
  // 試着用の丸スツール（南西寄り x = 2.86, z = 1.80）
  const stx = 2.90, stz = 1.88;
  g.add(cyl(.17, .17, .065, cloth(0xe46b68), stx, .40, stz, 24), cyl(.15, .15, .02, M.trim, stx, .36, stz, 20));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; g.add(cyl(.014, .011, .36, M.post, stx + Math.cos(a) * .11, .18, stz + Math.sin(a) * .11, 8)); }
  solid(stx - .20, stx + .20, stz - .20, z1, .48);
  // 入口のくつぬぎマット＆ちいさな靴
  g.add(cyl(.22, .22, .008, cloth(0x528068), 2.74, .005, 1.30, 24));
  // ファッションショー＆スポットライト操作パネル（西壁内側の南側 x = x0 + .02, z = 1.90, y = 1.24：入口の開口をよける）
  const spT = canvasTex(256, 320, (q, W, H) => {
    q.fillStyle = '#282230'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#ffd56b'; q.lineWidth = 8; q.strokeRect(6, 6, W - 12, H - 12);
    text(q, 'ランウェイ', W / 2, 42, 34, '#ffe68a');
    [['✨ ショー', '#e64d68'], ['🎲 おまかせ', '#3e8ae0'], ['💡 ライト', '#e8a830']].forEach(([l, c], i) => {
      q.fillStyle = c; rr(q, 24, 76 + i * 74, W - 48, 56, 14); q.fill();
      text(q, l, W / 2, 104 + i * 74, 30, '#fff');
    });
  });
  fitRoom.panel = keep(group(box(.024, .34, .27, M.black, 0, 0, 0, { r: .006 }), plane(.25, .31, glow(0xffffff, { map: spT, toneMapped: false }), .013, 0, 0).rotateY(Math.PI / 2)));
  fitRoom.panel.position.set(x0 + .02, 1.24, 1.90);
  fit.add(fitRoom.panel);
  bake(g); fit.add(g);
}
/* ===== お風呂の中（バスタブ・波打ちお湯・アヒル隊・ゆず・あわ・シャワー・湯桶・入浴剤・給湯リモコン） ===== */
export const bathRoom = {};
{
  const g = group(), { x0, x1, z0, z1 } = BATH;
  const tubM = mat(0xf7fafb, { roughness: .12 }), tubIn = mat(0xe8f4f8, { roughness: .15 });
  // ゆったり大型バスタブ（東側 x = 4.00..5.12, z = 3.22..5.56, 高さ 0.56）
  const tx0 = 4.00, tx1 = 5.12, tz0 = 3.22, tz1 = 5.56, tcx = (tx0 + tx1) / 2, tcz = (tz0 + tz1) / 2, tW = tx1 - tx0, tD = tz1 - tz0, tH = .56;
  const tb = keep(group(
    box(tW, .08, tD, tubIn, tcx, .04, tcz, { r: 0 }),                              // 底
    box(.09, tH, tD, tubM, tx0 + .045, tH / 2, tcz, { r: .022, seg: 2 }),          // 手前の縁
    box(.09, tH, tD, tubM, tx1 - .045, tH / 2, tcz, { r: .022, seg: 2 }),          // 奥の縁
    box(tW, tH, .10, tubM, tcx, tH / 2, tz0 + .05, { r: .022, seg: 2 }),           // 北の縁
    box(tW, tH, .10, tubM, tcx, tH / 2, tz1 - .05, { r: .022, seg: 2 }),           // 南の縁
    // 浴槽の蛇口（北壁寄り）＋給湯口
    tube([[tx0 + .28, tH + .08, tz0 + .03], [tx0 + .28, tH + .14, tz0 + .08], [tx0 + .28, tH + .13, tz0 + .18]], .015, M.metal, 14),
    cyl(.026, .028, .04, M.metal, tx0 + .28, tH + .08, tz0 + .02).rotateX(Math.PI / 2),
    cyl(.032, .032, .012, M.metal, tx0 + .10, .28, tz0 + .42).rotateZ(Math.PI / 2)
  ));
  bake(tb); bath.add(tb); bathRoom.tubBody = tb;
  // 浴槽へのお湯はり水流（蛇口から水位0.20まで届く長さ）
  bathRoom.fillStream = keep(cyl(.012, .018, .50, mat(0xd8f4ff, { transparent: true, opacity: .78, roughness: .05 }), tx0 + .28, .44, tz0 + .18, 12));
  bathRoom.fillStream.visible = false; bath.add(bathRoom.fillStream);
  // 波打つリアルタイム水面（色・波・水位を game.js で毎フレーム更新）
  const wGeo = new THREE.PlaneGeometry(tW - .18, tD - .20, 10, 18); wGeo.rotateX(-Math.PI / 2);
  bathRoom.waterM = mat(0x7dd4f0, { transparent: true, opacity: .78, roughness: .06, dyn: 1 });
  const wMesh = keep(mesh(wGeo, bathRoom.waterM, tcx, .47, tcz));
  wMesh.userData.noline = true; wMesh.userData.baseY = Float32Array.from(wGeo.attributes.position.array);
  bath.add(wMesh); bathRoom.water = wMesh;
  bathRoom.tub = keep(group()); bathRoom.tub.position.set(tcx, .42, tcz); bath.add(bathRoom.tub);
  solid(tx0 - .02, x1, tz0 - .02, tz1 + .02, .64);
  // 湯面に浮かぶアヒル隊（親アヒル1羽＋子アヒル2羽）
  bathRoom.ducks = [];
  [[tcx - .05, tcz - .18, 1.15, .4], [tcx + .14, tcz + .34, .72, 2.2], [tcx - .16, tcz + .52, .68, 4.1]].forEach(([dx, dz, sc, ry], i) => {
    const dk = makeDuck(); dk.scale.setScalar(sc); dk.position.set(dx, .46, dz); dk.rotation.y = ry;
    dk.userData = { bx: dx, bz: dz, ph: i * 2.1, hop: 0 };
    bath.add(keep(dk)); bathRoom.ducks.push(dk);
  });
  // ゆず湯用のゆず6個（ゆず湯モードで表示！）
  const yuzuG = keep(group()); const ym = mat(0xf6c424, { roughness: .42 }), yst = mat(0x4b7a2c);
  [[-.22, -.65], [.18, -.45], [-.15, .10], [.22, .25], [-.05, .68], [.16, -.82]].forEach(([ox, oz], i) => {
    const yz = group(ball(.044, ym, 0, 0, 0, 14, 10), cyl(.005, .007, .008, yst, 0, .042, 0, 6));
    yz.position.set(tcx + ox, .47, tcz + oz); yz.userData = { ph: i * 1.3, by: .47 };
    yuzuG.add(yz);
  });
  yuzuG.visible = false; bath.add(yuzuG); bathRoom.yuzus = yuzuG;
  // あわぶろ用のモコモコ泡（あわぶろモードで表示！）
  const foamG = keep(group()); const fm = mat(0xffffff, { roughness: .55, transparent: true, opacity: .92 });
  for (let i = 0; i < 34; i++) {
    const fx = tcx + rnd(-.38, .38), fz = tcz + rnd(-.92, .92), fr = rnd(.045, .095);
    const fb = ball(fr, fm, fx, .48 + rnd(-.01, .02), fz, 10, 8);
    fb.scale.y = .58; fb.userData = { ph: i * .9, by: fb.position.y };
    foamG.add(fb);
  }
  foamG.visible = false; bath.add(foamG); bathRoom.foams = foamG;
  // 浴槽から立ち上るふわふわ湯気14個
  bathRoom.steam = [];
  const stT = canvasTex(64, 64, q => { const l = q.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,.48)'); l.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = l; q.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: stT, transparent: true, depthWrite: false, opacity: 0 }));
    sp.raycast = () => { }; sp.userData = { p: i / 14, ox: rnd(-.35, .35), oz: rnd(-.85, .85) };
    bathRoom.steam.push(sp); bath.add(keep(sp));
  }
  // 洗い場（北壁 z = z0 + .02, x = 2.72..3.88）：カウンター・鏡・シャワー・カラン
  const ax = 3.30, az = z0 + .16;
  g.add(
    box(1.12, .045, .28, M.white, ax, .42, az, { r: .01 }),
    box(.06, .42, .24, M.white, ax - .48, .21, az), box(.06, .42, .24, M.white, ax + .48, .21, az),
    // 浴室くもり止め風ミラー（装飾）
    box(.56, .74, .016, M.metal, ax, 1.16, z0 + .018, { r: .006 }),
    plane(.52, .70, mat(0xcce2ec, { roughness: .08, metalness: .72 }), ax, 1.16, z0 + .028)
  );
  // 混合水栓（カラン）＋シャワーバー＋ホース＋ヘッド（視線ハイライト対応）
  const shHead = keep(group(
    box(.24, .045, .07, M.metal, ax, .56, z0 + .06, { r: .01 }),
    cyl(.014, .014, .18, M.metal, ax, .56, z0 + .15).rotateX(Math.PI / 2),
    cyl(.012, .012, .88, M.metal, ax + .34, 1.24, z0 + .08, 12),
    tube([[ax + .10, .54, z0 + .08], [ax + .26, .28, z0 + .14], [ax + .38, .66, z0 + .16], [ax + .34, 1.48, z0 + .14]], .009, M.white, 18, 6),
    cyl(.042, .018, .08, M.white, ax + .34, 1.54, z0 + .20, 16).rotateX(1.15)
  ));
  bake(shHead); bath.add(shHead); bathRoom.showerHead = shHead;
  // シャワーの水流（シャワーONで出る！）
  const shS = keep(group());
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI * 2 / 9, r = i === 0 ? 0 : .026;
    const beam = cyl(.0035, .014, 1.48, mat(0xd0f0ff, { transparent: true, opacity: .55, roughness: .05 }), ax + .34 + Math.cos(a) * r, .80, z0 + .34 + Math.sin(a) * r, 6);
    beam.rotation.x = .22; shS.add(beam);
  }
  shS.visible = false; bath.add(shS); bathRoom.showerStream = shS;
  bathRoom.shower = keep(group()); bathRoom.shower.position.set(ax + .28, 1.25, z0 + .18); bath.add(bathRoom.shower);
  solid(ax - .58, ax + .58, z0, z0 + .32, .55);
  // シャンプー・リンス・ボディソープ（カウンター上）
  const shp = keep(group());
  [[0x3a94e0, -.12, 'S'], [0xf088a8, 0, 'R'], [0x58c47a, .12, 'B']].forEach(([c, ox]) => {
    shp.add(box(.065, .14, .055, mat(c, { roughness: .3 }), ox, .07, 0, { r: .012 }), cyl(.008, .008, .04, M.white, ox, .155, 0), box(.016, .012, .045, M.white, ox, .178, .014, { r: .003 }));
  });
  shp.position.set(ax - .32, .445, az + .01); bath.add(shp); bathRoom.shampoo = shp;
  // ケロリン風の黄色い湯桶（床の上：触るとカコーン！）
  const oke = keep(group());
  const yM = mat(0xf6cf28, { roughness: .28, side: THREE.DoubleSide });
  oke.add(mesh(new THREE.CylinderGeometry(.115, .098, .11, 24, 1, true), yM, 0, .055, 0), cyl(.098, .098, .008, yM, 0, .005, 0, 24));
  oke.add(mesh(new THREE.CircleGeometry(.104, 20), mat(0x9ce2f8, { transparent: true, opacity: .7 }), 0, .078, 0).rotateX(-Math.PI / 2));
  oke.position.set(3.04, 0, 3.68); bath.add(oke); bathRoom.oke = oke;
  // ヒノキの木製風呂イス
  const hiW = mat(0xe6c794, { roughness: .55 });
  g.add(box(.28, .035, .20, hiW, 3.48, .26, 3.74, { r: .008 }), box(.035, .26, .19, hiW, 3.36, .13, 3.74, { r: .005 }), box(.035, .26, .19, hiW, 3.60, .13, 3.74, { r: .005 }));
  solid(3.30, 3.66, 3.60, 3.88, .32);
  // 入浴剤ボトルラック（南壁 z = z1 - .10, x = 3.24, y = 1.05）
  const sr = keep(group());
  sr.add(box(.64, .025, .14, M.white, 0, 0, 0, { r: .005 }));
  [[0x7dd4f0, -.25], [0xf6c424, -.15], [0xffffff, -.05], [0x48b86a, .05], [0xff9eb8, .15], [0xb47aff, .25]].forEach(([c, ox]) => {
    sr.add(cyl(.026, .028, .095, mat(c, { roughness: .22 }), ox, .06, 0, 12), cyl(.018, .018, .018, M.white, ox, .115, 0, 10));
  });
  sr.position.set(3.22, 1.02, z1 - .08); bath.add(sr); bathRoom.salts = sr;
  // デジタル給湯リモコン（南壁 z = z1 - .02, x = 3.78, y = 1.24）
  bathRoom.panelTex = canvasTex(256, 176);
  bathRoom.panel = keep(group(box(.24, .165, .024, M.white, 0, 0, 0, { r: .008 }), plane(.215, .142, glow(0xffffff, { map: bathRoom.panelTex, toneMapped: false }), 0, 0, -.013).rotateY(Math.PI)));
  bathRoom.panel.position.set(3.78, 1.24, z1 - .018); bath.add(bathRoom.panel);
  // 浴室照明・換気扇スイッチ（西壁入口わき x = x0 + .02, z = 3.96, y = 1.24）
  const bswT = canvasTex(192, 256, (q, W, H) => {
    q.fillStyle = '#f4f6f8'; q.fillRect(0, 0, W, H); q.strokeStyle = '#9aa8b4'; q.lineWidth = 8; q.strokeRect(4, 4, W - 8, H - 8);
    text(q, 'おふろ', W / 2, 36, 30, '#2a4a68');
    q.fillStyle = '#ffd966'; rr(q, 24, 62, W - 48, 72, 12); q.fill(); text(q, '💡 ライト', W / 2, 98, 28, '#2b2010');
    q.fillStyle = '#8ad4ea'; rr(q, 24, 152, W - 48, 72, 12); q.fill(); text(q, '🌀 かんき', W / 2, 188, 28, '#143040');
  });
  bathRoom.sw = keep(group(box(.02, .22, .16, M.white, 0, 0, 0, { r: .005 }), plane(.14, .20, mat(0xffffff, { map: bswT, roughness: .4 }), .011, 0, 0).rotateY(Math.PI / 2)));
  bathRoom.sw.position.set(x0 + .018, 1.24, 3.94); bath.add(bathRoom.sw);
  // 天井の換気扇（羽根が回転！）
  g.add(box(.32, .024, .32, M.white, 3.25, BATH.h - .012, 4.35, { r: .006 }), cyl(.11, .11, .016, M.black, 3.25, BATH.h - .018, 4.35, 18));
  const fan = keep(group());
  for (let i = 0; i < 4; i++) { const bl = box(.19, .006, .042, M.steel, 0, 0, 0); bl.rotation.y = i * Math.PI / 4; fan.add(bl); }
  fan.position.set(3.25, BATH.h - .022, 4.35); bath.add(fan); bathRoom.fan = fan;
  bake(g); bath.add(g);
}
/* ===== キッチン（トイレの 向かいがわ：z = 5.12..5.70, x = 0.46..2.36） ===== */
export const kitchen = {};
{
  const g = group(), kz = R.z1, topY = .86;
  const tile = canvasTex(256, 256, (q, W) => { q.fillStyle = '#dce4e8'; q.fillRect(0, 0, W, W); q.fillStyle = '#f8fbfc'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { rr(q, i * 64 + 3, j * 64 + 3, 58, 58, 4); q.fill(); } }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  const cabM = mat(0xf4efe6, { roughness: .42 }), topM = mat(0xdde2e6, { roughness: .22, metalness: .55 });
  const kw = 1.4, kx = 1.66, kd = .56, kzc = kz - kd / 2;
  g.add(box(kw, topY - .03, kd, cabM, kx, (topY - .03) / 2, kzc, { r: .006 }));
  g.add(box(kw + .02, .034, kd + .02, topM, kx, topY - .015, kzc - .005, { r: .006 }));
  for (let i = 0; i < 3; i++) {
    const dx = 1.19 + i * .47;
    g.add(box(.44, .7, .016, M.drawer, dx, .43, kz - kd - .006, { r: .004, s: .8 }), box(.12, .014, .016, M.metal, dx, .72, kz - kd - .022, { r: .004 }));
  }
  const bs = plane(kw, .82, mat(0xffffff, { map: tile, roughness: .28 }), kx, topY + .41, kz - .006); bs.rotation.y = Math.PI; g.add(bs);
  g.add(box(.74, .54, .34, cabM, 1.33, 1.96, kz - .17, { r: .008 }), box(.34, .48, .012, M.white, 1.15, 1.96, kz - .345, { r: .004 }), box(.34, .48, .012, M.white, 1.51, 1.96, kz - .345, { r: .004 }));
  g.add(box(.66, .014, .04, glow(0xfff4d8), 1.33, 1.685, kz - .28, { r: .004 }));
  g.add(box(.64, .18, .44, M.steel, 2.02, 1.78, kz - .22, { r: .006 }), box(.36, .46, .26, M.steel, 2.02, 2.1, kz - .13, { r: .006 }), box(.58, .012, .04, glow(0xfff4d8), 2.02, 1.685, kz - .32, { r: .004 }));
  const sx = 1.30, sz = kzc;
  g.add(box(.46, .012, .38, mat(0x7c848c, { roughness: .25, metalness: .7 }), sx, topY + .002, sz, { r: .004 }), box(.4, .014, .32, mat(0x464e56, { roughness: .35, metalness: .6 }), sx, topY + .004, sz, { r: .004 }));
  g.add(cyl(.02, .024, .04, M.metal, sx, topY + .02, kz - .08), tube([[sx, topY + .03, kz - .08], [sx, topY + .24, kz - .08], [sx, topY + .28, kz - .15], [sx, topY + .23, kz - .22]], .011, M.metal, 18));
  g.add(cyl(.026, .028, .12, mat(0x45b86a, { roughness: .3 }), sx - .26, topY + .06, kz - .11), box(.06, .028, .04, mat(0xffd23a, { roughness: .9 }), sx - .2, topY + .015, kz - .1));
  kitchen.stream = keep(cyl(.007, .01, .21, mat(0xbfe8f8, { transparent: true, opacity: .75, roughness: .05 }), sx, topY + .115, kz - .22, 10)); kitchen.stream.visible = false; scene.add(kitchen.stream);
  kitchen.sink = keep(group()); kitchen.sink.position.set(sx, topY + .08, sz); scene.add(kitchen.sink);
  const cx2 = 1.98, cz2 = kzc;
  g.add(box(.56, .016, .44, M.black, cx2, topY + .009, cz2, { r: .006 }));
  kitchen.burnL = glow(0x482218); kitchen.burnR = glow(0x482218);
  const r1 = keep(mesh(new THREE.RingGeometry(.055, .078, 28), kitchen.burnL, cx2 - .13, topY + .019, cz2 + .02)); r1.rotation.x = -Math.PI / 2;
  const r2 = keep(mesh(new THREE.RingGeometry(.048, .068, 28), kitchen.burnR, cx2 + .13, topY + .019, cz2 - .03)); r2.rotation.x = -Math.PI / 2;
  const pan = group(cyl(.105, .092, .034, mat(0x23262c, { roughness: .35, metalness: .6 }), 0, .017, 0, 24), cyl(.096, .086, .006, mat(0x16181c, { roughness: .3 }), 0, .022, 0, 24), box(.024, .014, .14, mat(0x2a2420, { roughness: .5 }), 0, .03, -.16, { r: .005 }));
  pan.add(cyl(.058, .06, .006, M.white, .01, .027, 0, 20), ball(.024, mat(0xffaa14, { roughness: .25 }), .015, .034, .005, 14, 10)); pan.children[4].scale.y = .55;
  pan.position.set(cx2 - .13, topY + .019, cz2 + .02); g.add(pan);
  g.add(cyl(.078, .074, .095, M.red, cx2 + .13, topY + .066, cz2 - .03, 24), cyl(.082, .082, .012, M.metal, cx2 + .13, topY + .116, cz2 - .03, 24), ball(.014, M.black, cx2 + .13, topY + .13, cz2 - .03, 10, 8));
  kitchen.stove = keep(group()); kitchen.stove.position.set(cx2, topY + .06, cz2); scene.add(kitchen.stove);
  const fx = .70, fw = .46, fd = .54, fz = kz - fd / 2;
  const fM = mat(0xf6f2e8, { roughness: .22 }), fIn = mat(0xdce6ee, { roughness: .4 });
  g.add(box(fw, .56, fd, fM, fx, .28, fz, { r: .012 }), box(.28, .016, .02, M.metal, fx, .51, kz - fd - .015, { r: .005 }));
  g.add(box(fw, 1.06, .04, fM, fx, 1.11, kz - .02, { r: .004 }), box(.035, 1.06, fd - .04, fM, fx - fw / 2 + .018, 1.11, fz + .02, { r: .004 }), box(.035, 1.06, fd - .04, fM, fx + fw / 2 - .018, 1.11, fz + .02, { r: .004 }), box(fw, .04, fd, fM, fx, 1.64, fz, { r: .01 }), box(fw - .06, .02, fd - .08, fIn, fx, .94, fz + .02), box(fw - .06, .02, fd - .08, fIn, fx, 1.28, fz + .02));
  g.add(box(.07, .17, .07, mat(0x2f7dd4, { roughness: .4 }), fx - .11, 1.04, fz + .02, { r: .004 }), box(.07, .05, .07, M.white, fx - .11, 1.14, fz + .02, { r: .003 }));
  g.add(cyl(.032, .04, .05, mat(0xffe066, { roughness: .3 }), fx + .02, .98, fz + .01, 16), cyl(.031, .033, .012, mat(0x6b3214, { roughness: .2 }), fx + .02, 1.008, fz + .01, 16));
  g.add(ball(.038, M.red, fx + .12, .99, fz + .02, 14, 10), cyl(.052, .054, .06, M.white, fx, 1.32, fz + .02, 20), ball(.014, M.red, fx, 1.36, fz + .02, 10, 8));
  const fdoor = keep(group()); fdoor.position.set(fx - fw / 2, 1.11, kz - fd);
  const memo = canvasTex(128, 128, (q, W, H) => { q.fillStyle = '#fff3a8'; q.fillRect(0, 0, W, H); text(q, 'おやつ', W / 2, 46, 30, '#3a2818'); text(q, 'プリン★', W / 2, 92, 28, '#c83424'); });
  const mp = plane(.11, .11, mat(0xffffff, { map: memo, roughness: .8 }), fw * .52, .18, -.024); mp.rotation.y = Math.PI;
  fdoor.add(box(fw, 1.05, .04, fM, fw / 2, 0, 0, { r: .01 }), box(.018, .28, .022, M.metal, fw - .04, -.06, -.03, { r: .005 }), mp, ball(.012, M.blue, fw * .52, .23, -.028, 10, 8));
  bake(fdoor); kitchen.fdoor = fdoor; scene.add(fdoor);
  kitchen.fridge = keep(group()); kitchen.fridge.position.set(fx, .85, fz); scene.add(kitchen.fridge);
  kitchen.steam = [];
  const stT = canvasTex(64, 64, q => { const l = q.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = l; q.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < 8; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: stT, transparent: true, depthWrite: false, opacity: 0 })); sp.raycast = () => { }; sp.userData.p = i / 8; kitchen.steam.push(sp); scene.add(sp); }
  bake(g); g.add(r1, r2); scene.add(g); kitchen.root = g;
  surf(kw, .06, kd, kx, topY - .03, kzc, 'desk');
  solid(.46, R.x1, kz - .58, kz, 1.72);
}
/* ===== 274F/1F 共通エレベーター（274Fと1Fの2ボタンのみ）＆ 下り専用外階段 ===== */
export const elev = {}; export const stairs = {};
{
  // 1) 274F廊下の階数表示プレート（最上階）
  const sg = group(), z0 = HALL.z0, ecx = .45;
  const fp = canvasTex(384, 240, (q, W, H) => { q.fillStyle = '#1f2836'; q.fillRect(0, 0, W, H); q.strokeStyle = '#d4b46a'; q.lineWidth = 10; q.strokeRect(8, 8, W - 16, H - 16); text(q, '274F', W / 2, 84, 108, '#ffe594'); text(q, 'さいじょうかい（上には 行けません）', W / 2, 164, 20, '#ffd8a8', { max: W - 36 }); text(q, 'エレベーター（1F直通）・下りそとかいだん', W / 2, 202, 19, '#e6eef8', { max: W - 36 }); });
  const fpM = mat(0xffffff, { map: fp, roughness: .35 });
  const sign1 = plane(.46, .28, fpM, HALL.vx1 - .005, 1.56, -1.25); sign1.rotation.y = -Math.PI / 2; sg.add(sign1);
  const sign2 = plane(.48, .3, fpM, -.212, 1.56, -3.2); sign2.rotation.y = Math.PI / 2; sg.add(sign2);
  bake(sg); hall.add(sg);

  // 2) エレベーター本体（274F・1F共通の elevCab へ配置）
  const g = group();
  const stM = mat(0x9ca4ae, { roughness: .28, metalness: .78 });
  g.add(box(.07, 2.06, .1, stM, -.02, 1.03, z0 + .01, { r: .004 }), box(.07, 2.06, .1, stM, .92, 1.03, z0 + .01, { r: .004 }), box(1.02, .08, .1, stM, ecx, 2.06, z0 + .01, { r: .004 }));
  elev.indTex = canvasTex(256, 96); elev.inTex = canvasTex(256, 96);
  g.add(box(.42, .14, .03, M.black, ecx, 2.2, z0 + .02, { r: .006 }));
  const indO = keep(plane(.36, .105, glow(0xffffff, { map: elev.indTex, toneMapped: false }), ecx, 2.2, z0 + .038));
  const indI = keep(plane(.32, .095, glow(0xffffff, { map: elev.inTex, toneMapped: false }), ecx, 2.06, HALL.ez0 + .035));
  const dM = mat(0xbcc3cc, { roughness: .25, metalness: .82 });
  elev.doorL = keep(box(.452, 2.01, .035, dM, .225, 1.005, z0 - .02, { r: .003 }));
  elev.doorR = keep(box(.452, 2.01, .035, dM, .675, 1.005, z0 - .02, { r: .003 }));
  elev.solid = solid(-.08, .98, z0 - .08, z0 + .06, 2.3, 0);
  elev.callLamp = glow(0x554822);
  elev.call = keep(group(box(.09, .2, .02, stM, 0, 0, 0, { r: .005 }), ball(.018, elev.callLamp, 0, .035, .014, 12, 8), ball(.018, glow(0x444448), 0, -.035, .014, 12, 8)));
  elev.call.position.set(1.06, 1.08, z0 + .012);
  // かご内操作パネル（274F と 1F の2ボタンのみ！）
  elev.panTex = canvasTex(192, 280);
  elev.drawPanel = fl => elev.panTex.redraw((q, W, H) => {
    q.fillStyle = '#20262f'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#6c7786'; q.lineWidth = 5; q.strokeRect(4, 4, W - 8, H - 8);
    text(q, 'エレベーター', W / 2, 34, 22, '#ffd978', { max: 168 });
    [['274F', 'さいじょうかい', 274], ['1F', '市川JCT', 1]].forEach(([label, sub, num], i) => {
      const y = 72 + i * 96, on = fl === num;
      q.fillStyle = on ? '#f0b132' : '#3a4452';
      rr(q, 18, y, W - 36, 76, 14); q.fill();
      q.strokeStyle = on ? '#fff2b0' : '#657285'; q.lineWidth = 4; rr(q, 18, y, W - 36, 76, 14); q.stroke();
      text(q, label, W / 2, y + 29, 34, on ? '#1d1404' : '#ffffff', { max: 145 });
      text(q, sub, W / 2, y + 58, 17, on ? '#3a2606' : '#c6d4e6', { max: 145 });
    });
  });
  elev.drawPanel(274);
  elev.panel = keep(group(box(.02, .34, .22, stM, 0, 0, 0, { r: .005 }), plane(.19, .30, mat(0xffffff, { map: elev.panTex, roughness: .35 }), -.012, 0, 0).rotateY(-Math.PI / 2)));
  elev.panel.position.set(HALL.ex1 - .015, 1.12, HALL.ez0 + .68);
  bake(g); elevCab.add(g, indO, indI, elev.doorL, elev.doorR, elev.call, elev.panel);

  // 3) 屋外の下り専用鉄骨外階段（ext グループ内：上り階段なし！下り18段折り返しでひたすら降りる！）
  const eg = group();
  const stepM = mat(0x646e7a, { roughness: .42, metalness: .65 }), noseM = mat(0xd8b238, { roughness: .55 }), beamM = mat(0x464f5a, { roughness: .4, metalness: .72 }), railM = mat(0xa2acb8, { roughness: .3, metalness: .78 });
  // 北側下り9段（x = 2.76..4.02, z = -4.50..-3.42, y = -0.16..-1.44）
  for (let i = 0; i < 9; i++) {
    const sx = 2.76 + i * .14, sy = -(i + 1) * .16;
    eg.add(box(.145, .04, 1.06, stepM, sx + .07, sy - .02, -3.96, { r: .002 }), box(.02, .008, 1.06, noseM, sx + .01, sy + .004, -3.96, { r: 0 }));
  }
  // 南側下り9段（x = 4.02..2.76, z = -3.22..-2.14, y = -1.60..-2.88）
  for (let i = 0; i < 9; i++) {
    const sx = 4.02 - i * .14, sy = -1.44 - (i + 1) * .16;
    eg.add(box(.145, .04, 1.06, stepM, sx - .07, sy - .02, -2.68, { r: .002 }), box(.02, .008, 1.06, noseM, sx - .01, sy + .004, -2.68, { r: 0 }));
  }
  // さらに下階へ続く下り階段の見た目（y = -2.88..-5.76：見下ろすと果てしなく続く！）
  for (let i = 0; i < 9; i++) {
    const sx1 = 2.76 + i * .14, sy1 = -2.88 - (i + 1) * .16;
    const sx2 = 4.02 - i * .14, sy2 = -4.32 - (i + 1) * .16;
    eg.add(
      box(.145, .04, 1.06, stepM, sx1 + .07, sy1 - .02, -3.96, { r: .002 }),
      box(.145, .04, 1.06, stepM, sx2 - .07, sy2 - .02, -2.68, { r: .002 })
    );
  }
  // ささら桁（斜め鉄骨フレーム）＆中央仕切り手すり
  for (const rz of [-4.49, -3.43]) eg.add(tube([[2.74, -.04, rz], [4.04, -1.48, rz]], .036, beamM, 8));
  for (const rz of [-3.21, -2.15]) eg.add(tube([[4.04, -1.48, rz], [2.74, -2.92, rz]], .036, beamM, 8));
  eg.add(
    tube([[2.76, .95, -3.38], [4.02, -.49, -3.38]], .022, railM, 10),
    tube([[4.02, -.49, -3.24], [2.76, -1.93, -3.24]], .022, railM, 10)
  );
  for (let i = 0; i <= 6; i++) {
    const k = i / 6;
    eg.add(
      cyl(.009, .009, .98, railM, 2.76 + k * 1.26, .46 - k * 1.44, -3.38, 6),
      cyl(.009, .009, .98, railM, 4.02 - k * 1.26, -.98 - k * 1.44, -3.24, 6)
    );
  }
  // 階段の当たり判定：中央仕切り柵（北と南を分ける）＋ 上階西デッキ南側の落下防止手すり（下階からは下をくぐれる！）
  solid(2.74, 4.02, -3.40, -3.22, 3.0, 274, -3.2);
  solid(2.68, 2.76, -3.40, -2.12, 1.25, 274, -.05);

  // 274F 最上階サイン（上には行けない＆ひたすら下りる階段の案内、タップで1F直通も可！）
  const stT = canvasTex(420, 260, (q, W, H) => {
    q.fillStyle = '#185e3c'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#eef8f0'; q.lineWidth = 10; q.strokeRect(8, 8, W - 16, H - 16);
    text(q, '274F さいじょうかい', W / 2, 50, 36, '#ffe885', { max: 380 });
    text(q, '✕ うえには いけません', W / 2, 114, 28, '#ffb8b8', { max: 380 });
    text(q, '↓ 1Fへ（ひたすら おりる）', W / 2, 174, 28, '#ffffff', { max: 380 });
    text(q, 'とちゅうに へやは ありません', W / 2, 220, 22, '#cdefff', { max: 380 });
  });
  stairs.sign = keep(group(box(.024, .34, .56, mat(0x185e3c, { roughness: .6 }), 0, 0, 0, { r: .005 }), plane(.53, .31, mat(0xffffff, { map: stT, roughness: .5 }), -.014, 0, 0).rotateY(-Math.PI / 2)));
  stairs.sign.position.set(2.70, 1.18, -2.74);
  // 途中階（273F〜2F）の壁面階数表示ボード（高度で色が変わり、素数・ぞろ目・ずんだもん応援つき！）
  const isPrimeN = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  stairs.midTex = canvasTex(440, 340);
  stairs.drawMid = (fl, cheer = '') => stairs.midTex.redraw((q, W, H) => {
    const bg = fl >= 200 ? '#1f2e42' : fl >= 100 ? '#1c3b34' : fl >= 20 ? '#4a2e1a' : '#521d24';
    const bd = fl <= 19 ? '#ff7866' : fl === 144 || fl === 137 || fl === 77 ? '#ffe14d' : '#ffd97a';
    q.fillStyle = bg; q.fillRect(0, 0, W, H);
    q.strokeStyle = bd; q.lineWidth = 10; q.strokeRect(8, 8, W - 16, H - 16);
    // 特別フロアバッジ（素数・ぞろ目・144・半分・ラストスパート！）
    const zoro = fl >= 11 && String(fl).split('').every(c => c === String(fl)[0]);
    const badge = fl === 144 ? '★ 12×12＝144！' : fl === 137 ? '★ ちょうど半分！' : fl <= 10 ? '🔥 あと すこし！' : zoro ? '✨ ぞろ目ラッキー！' : isPrimeN(fl) ? '🔢 そすうフロア！' : '';
    if (badge) {
      q.fillStyle = '#ffe57a'; rr(q, W - 178, 22, 156, 36, 10); q.fill();
      text(q, badge, W - 100, 40, 18, '#261804', { max: 146 });
    }
    text(q, `${fl}F`, badge ? 132 : W / 2, 82, 106, '#ffe58a');
    text(q, 'とちゅうに へやは ありません', W / 2, 154, 24, '#ffffff', { max: 400 });
    const msg = cheer || (fl <= 10 ? `あと ${fl - 1}かい！ もうすぐ 1Fなのだ〜！` : fl <= 30 ? `あと ${fl - 1}かい！ あと すこし なのだ〜！` : fl <= 137 ? `半分こえたのだ！ 1Fまで あと ${fl - 1}かい` : `↓ 1F（市川JCT）まで あと ${fl - 1}かいなのだ！`);
    q.fillStyle = 'rgba(255,255,255,.12)'; rr(q, 24, 182, W - 48, 54, 10); q.fill();
    text(q, `🫛 ${msg}`, W / 2, 209, 21, '#b8ffcf', { max: 376 });
    // ミニ進捗バー
    const pct = (274 - fl) / 273;
    q.fillStyle = 'rgba(255,255,255,.2)'; rr(q, 28, 252, W - 56, 18, 9); q.fill();
    q.fillStyle = '#ffd954'; rr(q, 28, 252, Math.max(18, (W - 56) * pct), 18, 9); q.fill();
    text(q, '▶ タップで 10かいジャンプ / 1Fへ / 274Fへ', W / 2, 302, 20, '#ffcf66', { max: 400 });
  });
  stairs.drawMid(273);
  stairs.midSign = keep(group(box(.025, .50, .66, mat(0x25313d, { roughness: .5 }), 0, 0, 0, { r: .006 }), plane(.63, .47, mat(0xffffff, { map: stairs.midTex, roughness: .4 }), .016, 0, 0).rotateY(Math.PI / 2)));
  stairs.midSign.position.set(EXT.x0 + .018, 1.38, -3.35);
  // 階段の踊り場に出現する「きらきら 応援スター」（歩くと拾えて3個ごとにレアアイテム！）
  const bs = keep(group());
  const starGeo = new THREE.OctahedronGeometry(.14, 0);
  const starM = glow(0xffe14d);
  bs.add(
    mesh(starGeo, starM, 0, 0, 0),
    mesh(new THREE.TorusGeometry(.20, .016, 8, 24), glow(0x88f4ff), 0, 0, 0)
  );
  bs.position.set(4.38, -1.02, -3.30);
  bs.visible = false;
  stairs.bonus = bs;
  // 274F 展望＆「ヤッホー！」スポット（北側手すり：最上階専用）
  const yhT = canvasTex(320, 144, (q, W, H) => { q.fillStyle = '#1a385c'; q.fillRect(0, 0, W, H); q.strokeStyle = '#ffe17a'; q.lineWidth = 8; q.strokeRect(6, 6, W - 12, H - 12); text(q, '274F てんぼう', W / 2, 46, 36, '#ffe58a'); text(q, '📣 ヤッホー！', W / 2, 102, 38, '#fff'); });
  stairs.yahho = keep(group(box(.38, .18, .02, mat(0x1a385c, { roughness: .4 }), 0, 0, 0, { r: .005 }), plane(.35, .155, mat(0xffffff, { map: yhT, roughness: .4 }), 0, 0, .012)));
  stairs.yahho.position.set(2.26, 1.06, EXT.z0 + .06);
  // 軒先の江戸風鈴（274階最上階の風でゆらゆら揺れてチリリリン♪）
  const ch = keep(group());
  const glB = mesh(new THREE.SphereGeometry(.045, 16, 12, 0, 7, 0, 2.15), mat(0x88e0ff, { transparent: true, opacity: .68, roughness: .08, side: THREE.DoubleSide }), 0, -.08, 0);
  const strip = plane(.034, .16, mat(0xf45b5b, { side: THREE.DoubleSide, roughness: .75 }), 0, -.22, 0);
  ch.add(cyl(.002, .002, .12, M.white, 0, -.04, 0, 6), glB, ball(.009, M.white, 0, -.12, 0, 8, 6), strip);
  ch.position.set(2.24, 2.50, -2.35);
  stairs.chime = ch;
  // 外階段マリンランプのスイッチ（非常扉の北側わき）
  stairs.lampSw = keep(group(box(.024, .13, .08, M.steel, 0, 0, 0, { r: .004 }), box(.016, .045, .035, M.red, .014, 0, 0, { r: .003 })));
  stairs.lampSw.position.set(EXT.x0 + .015, 1.24, -4.02);
  bake(eg); ext.add(eg, stairs.lampSw, stairs.bonus);
  extTopCap.add(stairs.sign, stairs.yahho, stairs.chime);
  extMid.add(stairs.midSign);
}
/* アヒル */
export function makeDuck() { const y = mat(0xffd21f, { roughness: .4 }), g = group(ball(.05, y, 0, .04, 0), ball(.033, y, .028, .095, 0), ball(.017, y, -.05, .06, 0), box(.022, .01, .024, mat(0xff7a1a), .064, .09, 0, { r: .004 })); g.children[0].scale.set(1.15, .8, .9); for (const s of [-1, 1]) g.add(ball(.0055, M.black, .049, .104, s * .017, 8, 6)); return bake(g); }
/* とどけものドローン */
export function makeDrone() { const g = group(box(.16, .05, .16, M.white, 0, .3, 0, { r: .02 }), ball(.012, glow(0xff5050), 0, .3, .085)); g.userData.rot = []; for (const x of [-1, 1])for (const z of [-1, 1]) { g.add(box(.09, .012, .012, M.steel, x * .1, .31, z * .1)); const r = keep(box(.13, .003, .014, M.black, x * .13, .33, z * .1, { r: 0 })); g.add(r); g.userData.rot.push(r); } bake(g); return g; }
export function makeGift() { const g = group(box(.17, .14, .17, mat(0xe0433a, { roughness: .4 }), 0, .07, 0, { r: .006 }), box(.174, .144, .03, M.gold, 0, .07, 0, { r: .003 }), box(.03, .144, .174, M.gold, 0, .07, 0, { r: .003 })); for (const s of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(.026, .008, 8, 16), M.gold, s * .025, .165, 0); t.rotation.z = s * .5; g.add(t); } return bake(g); }
/* けんちゃん（かがみに うつる） */
export const avatar = group(); avatar.userData.shared = true; export const wearM = {};
{
  const sk = mat(0xf3c8a2, { roughness: .6 }), hr = mat(0x1d1612, { roughness: .8 }); wearM.top = mat(0xd8432f, { roughness: .9, dyn: 1 }); const pn = mat(0x2d4a7a, { roughness: .9 });
  avatar.add(box(.29, .34, .17, wearM.top, 0, .67, 0, { r: .05, seg: 3 }), box(.27, .1, .17, pn, 0, .49, 0, { r: .03 })); for (const s of [-1, 1]) avatar.add(box(.115, .4, .13, pn, s * .072, .28, 0, { r: .03 }), box(.12, .07, .2, M.white, s * .072, .04, .02, { r: .025, seg: 2 }), box(.085, .3, .1, wearM.top, s * .19, .67, 0, { r: .035, seg: 2 }), ball(.045, sk, s * .19, .49, 0));
  const hd = group(); avatar.add(hd); hd.scale.setScalar(1.28); hd.position.y = -.245;
  hd.add(box(.3, .3, .27, sk, 0, 1.03, 0, { r: .1, seg: 5 }), box(.325, .14, .295, hr, 0, 1.15, -.012, { r: .065, seg: 4 }), box(.32, .22, .1, hr, 0, 1.06, -.105, { r: .045, seg: 3 })); for (let i = -2; i <= 2; i++) hd.add(box(.062, .055, .03, hr, i * .054, 1.105 - Math.abs(i) * .004, .128, { r: .014 })); for (const s of [-1, 1]) { hd.add(ball(.0185, M.black, s * .062, 1.02, .132, 12, 8), ball(.006, M.white, s * .062 + .006, 1.028, .149, 6, 6), ball(.035, sk, s * .152, 1.02, 0)); const c = ball(.026, mat(0xf59a92), s * .1, .975, .122); c.scale.z = .3; hd.add(c); } const m = mesh(new THREE.TorusGeometry(.028, .006, 6, 14, Math.PI), M.black, 0, .975, .136); m.rotation.z = Math.PI; hd.add(m); bake(avatar); avatar.userData.hat = keep(group()); avatar.userData.hat.position.y = 1.265; avatar.userData.hat.scale.setScalar(1.28); avatar.add(avatar.userData.hat); scene.add(avatar);
}
