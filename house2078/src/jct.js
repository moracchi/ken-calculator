// 1F エントランス＆目の前の 市川JCT（東京外環道 C3 × 京葉道路 E14 × 国道298号）
import { THREE, mergeGeometries, M, mat, glow, box, cyl, ball, plane, group, bake, keep, mesh, canvasTex, text, rr, V3, rnd, pick } from './core.js';
import { floor1, HALL, solid, surf } from './room.js';

export const jct = {};
floor1.userData.noline = true;
let built = false;
const traffic = [], specials = [];
const tmpP = V3(0, 0, 0), tmpN = V3(0, 0, 0), tmpCol = new THREE.Color(), dummy = new THREE.Object3D();
let vPools = null;
let sigLampG = null, sigLampY = null, sigLampR = null, pedLampG = null, pedLampR = null;
let trafficMul = 1;
const cross = { mode: 'idle', t: 0, onWalk: null, onDone: null };
let gCurveW2E = null, gCurveE2W = null, hwyCurveE14 = null;

/** 車両パーツ群を1つの BufferGeometry へ統合（InstancedMesh 用の頂点カラー対応） */
function mergeParts(parts, useVC = false) {
  const gs = parts.map(m => {
    m.updateMatrix();
    const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const a of Object.keys(q.attributes)) if (a !== 'position' && a !== 'normal') q.deleteAttribute(a);
    if (useVC) {
      const n = q.attributes.position.count, c = m.material.color, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      q.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    q.applyMatrix4(m.matrix);
    q.morphAttributes = {};
    q.clearGroups();
    return q;
  });
  return mergeGeometries(gs);
}

/** 44台の通常車両をわずか9ドローコール（3車種×本体/ガラスタイヤ/ライト）に集約する InstancedMesh プール */
function buildVehiclePools(counts) {
  const whM = mat(0xffffff, { roughness: .30 });
  const glassM = mat(0x1f2d3e, { roughness: .18 });
  const tireM = M.rubber;
  const hlM = glow(0xfffbe6), tlM = glow(0xff2a20);
  const bodyM = mat(0xffffff, { roughness: .30 });
  const trimM = mat(0xffffff, { roughness: .42, vertexColors: true });
  const glowM = glow(0xffffff, { vertexColors: true });
  const specs = {
    car() {
      const b = [
        box(1.74, .68, 3.9, whM, 0, .66, 0, { r: .10 }),
        box(1.50, .58, 2.0, whM, 0, 1.18, -.2, { r: .10 })
      ];
      const tr = [box(1.42, .44, 1.88, glassM, 0, 1.18, -.16, { r: .04 })];
      const gl = [];
      for (const s of [-.58, .58]) {
        gl.push(box(.28, .15, .07, hlM, s, .68, 1.96, { r: .01 }), box(.28, .15, .07, tlM, s, .68, -1.96, { r: .01 }));
        for (const tz of [-1.22, 1.22]) tr.push(cyl(.30, .30, .22, tireM, s * 1.36, .30, tz, 8).rotateZ(Math.PI / 2));
      }
      return [b, tr, gl];
    },
    truck() {
      const b = [box(2.0, 1.6, 1.6, whM, 0, 1.2, 2.45, { r: .08 })];
      const tr = [
        box(2.1, 2.3, 4.8, mat(0xf0f2f5, { roughness: .5 }), 0, 1.55, -.6, { r: .06 }),
        box(1.86, .7, .06, glassM, 0, 1.52, 3.25, { r: .01 }),
        box(2.0, .35, 6.2, mat(0x3a4048, { roughness: .7 }), 0, .55, .2, { r: .02 })
      ];
      const gl = [];
      for (const s of [-.72, .72]) {
        gl.push(box(.32, .18, .08, hlM, s, .78, 3.26, { r: .01 }), box(.30, .18, .08, tlM, s, .78, -3.02, { r: .01 }));
        for (const tz of [-2.1, -.6, 2.3]) tr.push(cyl(.40, .40, .28, tireM, s * 1.28, .40, tz, 8).rotateZ(Math.PI / 2));
      }
      return [b, tr, gl];
    },
    bus() {
      const b = [box(2.28, .48, 8.22, whM, 0, 1.05, 0, { r: .02 })];
      const tr = [
        box(2.25, 2.55, 8.2, mat(0xf6f7fa, { roughness: .32 }), 0, 1.68, 0, { r: .12 }),
        box(2.29, .92, 7.2, glassM, 0, 2.02, .15, { r: .02 })
      ];
      const gl = [];
      for (const s of [-.76, .76]) {
        gl.push(box(.34, .20, .08, hlM, s, .82, 4.12, { r: .01 }), box(.34, .22, .08, tlM, s, .86, -4.12, { r: .01 }));
        for (const tz of [-2.4, 2.4]) tr.push(cyl(.42, .42, .28, tireM, s * 1.32, .42, tz, 8).rotateZ(Math.PI / 2));
      }
      return [b, tr, gl];
    }
  };
  const pools = {};
  for (const kind of ['car', 'truck', 'bus']) {
    const n = counts[kind];
    if (!n) continue;
    const [bP, tP, gP] = specs[kind]();
    const mk = (geo, m) => {
      const im = new THREE.InstancedMesh(geo, m, n);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false; im.raycast = () => { }; im.userData.noline = true;
      floor1.add(im);
      return im;
    };
    pools[kind] = { body: mk(mergeParts(bP, false), bodyM), trim: mk(mergeParts(tP, true), trimM), glow: mk(mergeParts(gP, true), glowM), cur: 0 };
  }
  return pools;
}

/** 特別車両で使い回す発光マテリアル（生成ごとのリーク防止） */
const SP_HL = glow(0xfffbe6), SP_TL = glow(0xff2a20), SP_CY = glow(0x88f4ff), SP_OR = glow(0xff4028), SP_YL = glow(0xffdf66);

/** はたらくくるま・特別車両（パトカー・消防車・救急車・金のスーパーカー・路線バス：bake で低ドローコール化） */
function makeSpecialVehicle(kind) {
  const g = group();
  const hlM = SP_HL, tlM = SP_TL, glassM = mat(0x1f2d3e, { roughness: .15 }), tireM = M.rubber;
  const beaconL = glow(0xff2218), beaconR = glow(0xff2218);
  g.userData.beacons = [beaconL, beaconR];
  if (kind === 'police') {
    g.add(
      box(1.82, .42, 4.2, mat(0x181c22, { roughness: .3 }), 0, .52, 0, { r: .06 }),
      box(1.78, .36, 4.0, mat(0xf6f8fc, { roughness: .28 }), 0, .86, 0, { r: .06 }),
      box(1.52, .56, 2.0, mat(0xf6f8fc, { roughness: .28 }), 0, 1.24, -.15, { r: .08 }),
      box(1.44, .42, 1.88, glassM, 0, 1.24, -.12, { r: .03 }),
      // 屋根の赤色灯バー
      box(.95, .14, .22, mat(0x303640, { roughness: .4 }), 0, 1.56, -.05, { r: .03 }),
      keep(box(.32, .16, .20, beaconL, -.26, 1.62, -.05, { r: .04 })),
      keep(box(.32, .16, .20, beaconR, .26, 1.62, -.05, { r: .04 }))
    );
    for (const s of [-.60, .60]) {
      g.add(box(.30, .16, .08, hlM, s, .72, 2.11, { r: .01 }), box(.30, .16, .08, tlM, s, .72, -2.11, { r: .01 }));
      for (const tz of [-1.28, 1.28]) g.add(cyl(.32, .32, .24, tireM, s * 1.38, .32, tz, 8).rotateZ(Math.PI / 2));
    }
  } else if (kind === 'fire') {
    const redM = mat(0xdc2218, { roughness: .28 });
    g.add(
      box(2.2, 1.8, 5.4, redM, 0, 1.32, -.3, { r: .08 }),
      box(2.1, 1.5, 1.6, redM, 0, 1.25, 2.4, { r: .08 }),
      box(1.94, .68, .08, glassM, 0, 1.56, 3.21, { r: .01 }),
      // 銀色のはしご
      box(.72, .24, 5.6, M.metal, 0, 2.38, -.2, { r: .02 }),
      box(.12, .28, 5.6, M.metal, -.32, 2.42, -.2, { r: .01 }),
      box(.12, .28, 5.6, M.metal, .32, 2.42, -.2, { r: .01 }),
      keep(box(.38, .20, .24, beaconL, -.55, 2.12, 2.5, { r: .04 })),
      keep(box(.38, .20, .24, beaconR, .55, 2.12, 2.5, { r: .04 }))
    );
    for (const s of [-.76, .76]) {
      g.add(box(.34, .20, .08, hlM, s, .82, 3.22, { r: .01 }), box(.34, .20, .08, tlM, s, .82, -3.02, { r: .01 }));
      for (const tz of [-2.0, -.3, 2.2]) g.add(cyl(.40, .40, .28, tireM, s * 1.30, .40, tz, 8).rotateZ(Math.PI / 2));
    }
  } else if (kind === 'ambulance') {
    const whM = mat(0xfafcff, { roughness: .25 }), redLine = mat(0xe42620, { roughness: .3 });
    g.add(
      box(2.0, 1.95, 4.9, whM, 0, 1.35, 0, { r: .10 }),
      box(2.04, .28, 4.92, redLine, 0, 1.05, 0, { r: .01 }),
      box(1.86, .66, .08, glassM, 0, 1.62, 2.46, { r: .01 }),
      keep(box(.36, .18, .22, beaconL, -.45, 2.40, 1.65, { r: .04 })),
      keep(box(.36, .18, .22, beaconR, .45, 2.40, 1.65, { r: .04 }))
    );
    for (const s of [-.68, .68]) {
      g.add(box(.30, .18, .08, hlM, s, .78, 2.47, { r: .01 }), box(.30, .18, .08, tlM, s, .78, -2.47, { r: .01 }));
      for (const tz of [-1.5, 1.5]) g.add(cyl(.35, .35, .24, tireM, s * 1.36, .35, tz, 8).rotateZ(Math.PI / 2));
    }
  } else if (kind === 'gold') {
    const gM = mat(0xffd044, { roughness: .18, metalness: .92 });
    g.add(
      box(1.98, .54, 4.5, gM, 0, .56, 0, { r: .12 }),
      box(1.56, .48, 2.1, gM, 0, .98, -.25, { r: .12 }),
      box(1.48, .38, 1.9, glassM, 0, .98, -.18, { r: .04 }),
      box(1.96, .10, .38, mat(0x20242c, { roughness: .3 }), 0, 1.04, -1.92, { r: .02 }),
      box(.55, .14, .10, SP_CY, 0, .58, 2.26, { r: .02 }),
      box(.90, .14, .10, SP_OR, 0, .64, -2.26, { r: .02 })
    );
    beaconL.dispose(); beaconR.dispose(); g.userData.beacons = [];
    for (const s of [-.72, .72]) for (const tz of [-1.35, 1.35]) g.add(cyl(.32, .32, .26, tireM, s * 1.28, .32, tz, 8).rotateZ(Math.PI / 2));
  } else {
    // けんちゃんエクスプレス 2078（バス停にとまる路線バス！）
    const bodyM = mat(0x2482d8, { roughness: .3 }), topM = mat(0xf8fbff, { roughness: .3 });
    g.add(
      box(2.3, 1.4, 8.6, bodyM, 0, 1.1, 0, { r: .10 }),
      box(2.3, 1.3, 8.6, topM, 0, 2.4, 0, { r: .10 }),
      box(2.32, .92, 7.6, glassM, 0, 2.12, .15, { r: .02 }),
      box(1.5, .36, .08, SP_YL, 0, 2.80, 4.32, { r: .02 })
    );
    beaconL.dispose(); beaconR.dispose(); g.userData.beacons = [];
    for (const s of [-.78, .78]) {
      g.add(box(.36, .20, .08, hlM, s, .82, 4.32, { r: .01 }), box(.36, .22, .08, tlM, s, .86, -4.32, { r: .01 }));
      for (const tz of [-2.5, 2.5]) g.add(cyl(.44, .44, .28, tireM, s * 1.32, .44, tz, 8).rotateZ(Math.PI / 2));
    }
  }
  bake(g, 12);
  g.traverse(o => { o.raycast = () => { }; o.userData.noline = true; });
  return g;
}

/** 曲線に沿った立体高架橋（アスファルト路面＋防音壁・高欄＋コンクリート桁＋橋脚＋道路照明）を生成 */
function addViaduct(parent, pts, width, opts = {}) {
  const {
    segs = 36, deckH = 1.35, wallH = 1.12, roadTex, concM, sideM, lampM, lampPoleM,
    piers = [], lampStep = 6, openBothSides = true
  } = opts;
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V3(...p)));
  const UP = V3(0, 1, 0), hw = width / 2, wt = .38;
  const pos = [], norm = [], uv = [], idx = [];
  const cPos = [], cNorm = [], cIdx = [];
  const len = curve.getLength();
  const frames = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const tg = curve.getTangentAt(t);
    const horiz = V3(tg.x, 0, tg.z).normalize();
    const right = V3(0, 0, 0).crossVectors(horiz, UP).normalize();
    frames.push({ t, p, tg, right, dist: t * len });
  }
  // 1) アスファルト路面リボン
  for (let i = 0; i <= segs; i++) {
    const { p, right, dist } = frames[i];
    const L = p.clone().addScaledVector(right, -hw), R = p.clone().addScaledVector(right, hw);
    pos.push(L.x, L.y + .02, L.z, R.x, R.y + .02, R.z);
    norm.push(0, 1, 0, 0, 1, 0);
    uv.push(0, dist * .08, 1, dist * .08);
    if (i < segs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  rGeo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  rGeo.setIndex(idx);
  const roadM = mat(0xffffff, { map: roadTex, roughness: .88, side: THREE.DoubleSide });
  const rMesh = keep(mesh(rGeo, roadM));
  parent.add(rMesh);

  // 2) コンクリート箱桁＆左右の防音壁・高欄（側面＋底面）
  const pushStrip = (profile, normals) => {
    const m = profile.length;
    const base = cPos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const { p, right } = frames[i];
      for (let j = 0; j < m; j++) {
        const [rx, ry] = profile[j], [nx, ny] = normals[j];
        const v = p.clone().addScaledVector(right, rx); v.y += ry;
        const nn = right.clone().multiplyScalar(nx); nn.y += ny; nn.normalize();
        cPos.push(v.x, v.y, v.z);
        cNorm.push(nn.x, nn.y, nn.z);
      }
      if (i < segs) {
        for (let j = 0; j < m - 1; j++) {
          const a = base + i * m + j, b = a + 1, c = a + m, d = c + 1;
          cIdx.push(a, c, b, b, c, d);
        }
      }
    }
  };
  // 左壁外側 → 桁底 → 右壁外側
  pushStrip(
    [[-hw - wt, wallH], [-hw - wt, -deckH * .55], [-hw * .72, -deckH], [hw * .72, -deckH], [hw + wt, -deckH * .55], [hw + wt, wallH]],
    [[-1, 0], [-1, -.2], [-.3, -1], [.3, -1], [1, -.2], [1, 0]]
  );
  // 左右の壁の上端＆内側
  for (const s of [-1, 1]) {
    const xOut = s * (hw + wt), xIn = s * hw;
    pushStrip(
      s < 0 ? [[xIn, .02], [xIn, wallH], [xOut, wallH]] : [[xOut, wallH], [xIn, wallH], [xIn, .02]],
      s < 0 ? [[1, 0], [0, 1], [0, 1]] : [[0, 1], [0, 1], [-1, 0]]
    );
  }
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
  cGeo.setAttribute('normal', new THREE.Float32BufferAttribute(cNorm, 3));
  cGeo.setIndex(cIdx);
  parent.add(keep(mesh(cGeo, concM)));

  // 3) 橋脚（T字コンクリート橋脚）
  for (const t of piers) {
    const p = curve.getPointAt(t), tg = curve.getTangentAt(t);
    const ang = Math.atan2(tg.x, tg.z);
    const h = p.y - deckH;
    if (h < 1.2) continue;
    const pg = group();
    const colW = Math.min(2.4, width * .26);
    pg.add(
      box(colW, h, colW * 1.15, sideM, 0, h / 2, 0, { r: .06 }),
      // 橋脚フーチング根元
      box(colW + .7, .55, colW * 1.15 + .7, sideM, 0, .275, 0, { r: .04 }),
      // T字ハンマーヘッド張り出し梁
      box(width * .84, 1.05, colW * 1.12, sideM, 0, h - .42, 0, { r: .05 })
    );
    pg.position.set(p.x, 0, p.z); pg.rotation.y = ang;
    parent.add(pg);
  }

  // 4) 高速道路の照明灯（夜間も映える暖色LED！）
  if (lampStep > 0) {
    for (let i = 2; i < segs - 1; i += lampStep) {
      const { p, right } = frames[i];
      const sides = openBothSides ? [-1, 1] : [i % (lampStep * 2) < lampStep ? -1 : 1];
      for (const s of sides) {
        const bp = p.clone().addScaledVector(right, s * (hw + wt * .45));
        const lp = p.clone().addScaledVector(right, s * (hw - 1.15));
        parent.add(
          cyl(.08, .11, 4.4, lampPoleM, bp.x, bp.y + wallH + 2.1, bp.z, 6),
          box(.10, .10, 1.5, lampPoleM, (bp.x + lp.x) / 2, bp.y + wallH + 4.25, (bp.z + lp.z) / 2, { r: .01 }).rotateY(Math.atan2(lp.x - bp.x, lp.z - bp.z)),
          keep(box(.28, .12, .56, lampM, lp.x, bp.y + wallH + 4.18, lp.z, { r: .02 }))
        );
      }
    }
  }
  return curve;
}

/* ==================== 1F エントランス & 市川JCT を初回1F訪問時に遅延構築（古いiPad起動省メモリ化） ==================== */
export function initJct(onReady) {
  if (built) { onReady && onReady(); return; }
  built = true;
  floor1.userData.noline = true;
  const g = group(); floor1.add(g);

  // ---- 1) 1F エントランスホール（x = -3.2..4.2, z = -4.50..-0.50, h = 3.2） ----
  const lobT = canvasTex(256, 256, (q, W) => {
    q.fillStyle = '#d4d0c8'; q.fillRect(0, 0, W, W);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      q.fillStyle = (r + c) % 2 ? '#e6e2da' : '#dad5cc';
      q.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
    }
  }); lobT.wrapS = lobT.wrapT = THREE.RepeatWrapping;
  const lobFloorM = mat(0xffffff, { map: lobT, roughness: .32 });
  const lobWallM = mat(0xece8e0, { roughness: .68 });
  const lobBaseM = mat(0x525a66, { roughness: .5 });
  const lobCeilM = mat(0xf4f5f7, { roughness: .85 });
  const aluM = mat(0x3a424c, { roughness: .32, metalness: .72 });
  const glassM = new THREE.MeshBasicMaterial({ color: 0xbce0ff, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false });
  const lz0 = HALL.z0, lz1 = -.50, lh = 3.2, lx0 = -3.2, lx1 = 4.2, lW = lx1 - lx0, lD = lz1 - lz0, lcx = (lx0 + lx1) / 2, lcz = (lz0 + lz1) / 2;

  // 床・天井・LED照明パネル
  g.add(box(lW, .1, lD, lobFloorM, lcx, -.05, lcz, { r: 0, s: 1.0 }), box(lW, .1, lD, lobCeilM, lcx, lh + .05, lcz, { r: 0 }));
  for (const lx of [-1.8, .5, 2.7]) g.add(keep(box(.85, .02, 2.2, glow(0xfff7e8), lx, lh - .01, lcz, { r: .004 })));
  // 奥壁（z = -4.50：エレベーター開口 x = 0..0.90, y = 0..2.02 をくり抜く）
  const bw = new THREE.Shape([[lx0 - .1, 0], [lx1 + .1, 0], [lx1 + .1, lh], [lx0 - .1, lh]].map(p => new THREE.Vector2(...p)));
  bw.holes.push(new THREE.Path([[0, 0], [0, 2.02], [.90, 2.02], [.90, 0]].map(p => new THREE.Vector2(...p))));
  const bwGeo = new THREE.ExtrudeGeometry(bw, { depth: .12, bevelEnabled: false }); bwGeo.translate(0, 0, lz0 - .12); bwGeo.computeVertexNormals();
  g.add(mesh(bwGeo, lobWallM));
  // 西壁・東壁
  g.add(
    box(.14, lh, lD, lobWallM, lx0 - .07, lh / 2, lcz, { r: 0 }),
    box(.14, lh, lD, lobWallM, lx1 + .07, lh / 2, lcz, { r: 0 }),
    box(.04, .95, lD, lobBaseM, lx0 + .02, .475, lcz, { r: 0 }),
    box(.04, .95, lD, lobBaseM, lx1 - .02, .475, lcz, { r: 0 })
  );
  // 1F フロア案内ボード（エレベーター左：タップで274階ビルのひみつが読める！）
  const dirT = canvasTex(384, 288, (q) => {
    q.scale(384 / 512, 288 / 384); const W = 512, H = 384;
    q.fillStyle = '#1b2636'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#d4b46a'; q.lineWidth = 10; q.strokeRect(8, 8, W - 16, H - 16);
    text(q, 'けんちゃんハウス 2078', W / 2, 48, 34, '#ffe594', { max: 460 });
    text(q, '1F エントランス', W / 2, 96, 40, '#ffffff');
    q.fillStyle = '#2a3a52'; rr(q, 28, 134, W - 56, 64, 10); q.fill();
    text(q, '274F（さいじょうかい） けんちゃんハウス', W / 2, 166, 24, '#ffe885', { max: 430 });
    q.fillStyle = '#242d3a'; rr(q, 28, 210, W - 56, 56, 10); q.fill();
    text(q, '2F〜273F   かいだんのみ（へやなし）', W / 2, 238, 22, '#aebbd0', { max: 430 });
    q.fillStyle = '#0e6a40'; rr(q, 28, 278, W - 56, 70, 10); q.fill();
    text(q, '1F でぐち → 目のまえ 市川JCT！', W / 2, 313, 27, '#ffffff', { max: 430 });
  });
  const dirG = keep(group(box(1.18, .88, .03, M.black, 0, 0, 0, { r: .006 }), plane(1.12, .82, mat(0xffffff, { map: dirT, roughness: .35 }), 0, 0, .018)));
  dirG.position.set(-1.25, 1.56, lz0 + .018);
  floor1.add(dirG); jct.dirBoard = dirG;

  // 西壁の集合ポスト（27401号室だけピカピカの金色！タップでおたより＆お宝が届く！）
  const mbT = canvasTex(384, 256, (q, W, H) => {
    q.fillStyle = '#b4bcc6'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#555e6a'; q.lineWidth = 6; q.strokeRect(4, 4, W - 8, H - 8);
    text(q, 'ゆうびんポスト', W / 2, 34, 28, '#232a34');
    q.fillStyle = '#f0c450'; rr(q, 24, 62, W - 48, 76, 8); q.fill();
    q.strokeStyle = '#6b4810'; q.lineWidth = 4; rr(q, 24, 62, W - 48, 76, 8); q.stroke();
    text(q, '27401  けんちゃん', W / 2, 100, 34, '#241806');
    q.fillStyle = '#8b94a0'; rr(q, 24, 152, W - 48, 76, 8); q.fill();
    text(q, '（ほかの かいには へやが ありません）', W / 2, 190, 20, '#eef3f8', { max: 320 });
  });
  const mbG = keep(group());
  const mbPl = plane(.92, .62, mat(0xffffff, { map: mbT, roughness: .35 }), .046, 0, 0); mbPl.rotation.y = Math.PI / 2;
  mbG.add(box(.08, .68, .98, mat(0x7c8490, { roughness: .35, metalness: .6 }), 0, 0, 0, { r: .006 }), mbPl);
  mbG.position.set(lx0 + .02, 1.38, -2.5);
  floor1.add(mbG); jct.mailbox = mbG;

  // 東側の 1F 階段出口ドア（274Fから降りてくる外階段の 1F 出口！）
  const stDoor = keep(group());
  const sdM = mat(0x4a5460, { roughness: .42, metalness: .52 });
  stDoor.add(
    box(.96, 2.08, .08, aluM, 0, 1.04, 0, { r: .005 }),
    box(.86, 2.00, .05, sdM, 0, 1.00, .02, { r: .004 }),
    box(.03, .28, .04, M.metal, -.32, .96, .06, { r: .005 })
  );
  const st1T = canvasTex(384, 180, (q, W, H) => {
    q.fillStyle = '#146e42'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#e8fff0'; q.lineWidth = 8; q.strokeRect(6, 6, W - 12, H - 12);
    text(q, 'かいだん（1F でぐち）', W / 2, 54, 34, '#ffffff', { max: 350 });
    text(q, '274F さいじょうかい まで 4368だん', W / 2, 114, 24, '#ffe885', { max: 350 });
    text(q, 'とちゅうに へやは ありません', W / 2, 150, 20, '#d8f6ff', { max: 350 });
  });
  stDoor.add(
    plane(.76, .35, glow(0xffffff, { map: st1T, toneMapped: false }), 0, 2.28, .05),
    plane(.54, .25, mat(0xffffff, { map: st1T, roughness: .4 }), 0, 1.42, .05)
  );
  stDoor.position.set(2.75, 0, lz0 + .03);
  floor1.add(stDoor);
  jct.stairDoor = stDoor;

  // 南側ガラスファサード（x = -1.8..+2.8 は大きく開いた自動ドア！エレベーター降りた瞬間に市川JCTが見える！）
  g.add(
    // 枠・柱
    box(.12, lh, .14, aluM, lx0 + .06, lh / 2, lz1, { r: .005 }),
    box(.12, lh, .14, aluM, -1.80, lh / 2, lz1, { r: .005 }),
    box(.12, lh, .14, aluM, 2.80, lh / 2, lz1, { r: .005 }),
    box(.12, lh, .14, aluM, lx1 - .06, lh / 2, lz1, { r: .005 }),
    box(lW, .45, .14, aluM, lcx, lh - .225, lz1, { r: .005 }),
    // 開いた状態のガラス自動ドア戸袋
    box(1.38, .12, .10, aluM, -2.50, .06, lz1, { r: .003 }),
    box(1.38, .12, .10, aluM, 3.50, .06, lz1, { r: .003 }),
    // エントランスマット
    box(3.4, .012, .95, mat(0x3a485a, { roughness: .95 }), .50, .006, lz1 + .05, { r: .004 })
  );
  for (const gx of [-2.50, 3.50]) {
    const gp = keep(plane(1.34, 2.65, glassM, gx, 1.42, lz1));
    gp.userData.noline = true; floor1.add(gp);
  }
  // 入口上の案内（内側向き：エレベーターを降りたプレイヤー正面！）
  const outBannerT = canvasTex(512, 96, (q) => {
    q.scale(512 / 640, 96 / 120); const W = 640, H = 120;
    q.fillStyle = '#006e3c'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#ffffff'; q.lineWidth = 6; q.strokeRect(5, 5, W - 10, H - 10);
    text(q, '← そとへ →   目のまえ 市川JCT（C3 外環道 × E14 京葉道路）', W / 2, H / 2 + 2, 26, '#ffffff', { max: 600 });
  });
  const outBanner = keep(plane(3.4, .34, glow(0xffffff, { map: outBannerT, toneMapped: false }), .50, 3.01, lz1 - .08));
  outBanner.rotation.y = Math.PI; floor1.add(outBanner);

  // ---- 2) 背後そびえ立つ 274階建て超高層タワー（振り返って見上げると圧巻！） ----
  const twWallT = canvasTex(256, 512, (q, W, H) => {
    q.fillStyle = '#6f7986'; q.fillRect(0, 0, W, H);
    for (let r = 0; r < 16; r++) {
      q.fillStyle = r % 2 ? '#7b8594' : '#6a7482';
      q.fillRect(0, r * 32, W, 28);
      q.fillStyle = '#4c5460'; q.fillRect(0, r * 32 + 28, W, 4);
      // 途中の階は部屋がないので窓の灯りがなく、無地のスリットだけ！
      q.fillStyle = '#535c69';
      for (let c = 0; c < 4; c++) q.fillRect(c * 64 + 14, r * 32 + 8, 36, 14);
    }
  }); twWallT.wrapS = twWallT.wrapT = THREE.RepeatWrapping;
  const twM = mat(0xffffff, { map: twWallT, roughness: .62 });
  // 1F正面庇（ひさし）＆建物名看板（広場から振り返ると見える！）
  g.add(
    box(8.8, .32, 2.0, aluM, .50, 3.36, .45, { r: .02 }),
    box(.24, 3.3, .24, aluM, -3.5, 1.65, 1.25, { r: .02 }),
    box(.24, 3.3, .24, aluM, 4.5, 1.65, 1.25, { r: .02 }),
    // 1Fエントランス左右の重厚なマンション基壇外壁（ロビー壁 x=-3.34 / +4.34 と重ならないよう外側へオフセット）
    box(3.5, 3.3, 10.0, mat(0x5d6672, { roughness: .6 }), -5.22, 1.65, -5.5, { r: 0 }),
    box(3.5, 3.3, 10.0, mat(0x5d6672, { roughness: .6 }), 6.22, 1.65, -5.5, { r: 0 }),
    // 2F〜274F そびえ立つタワー本体（高さ220m！）
    box(15.2, 220, 12.0, twM, .5, 113.3, -6.5, { r: 0, s: .16 }),
    // タワー東側を274Fまで果てしなく登る外階段鉄骨シャフト
    box(2.4, 220, 2.6, mat(0x4c5664, { roughness: .5, metalness: .6 }), 9.2, 110, -4.5, { r: 0 })
  );
  // エントランス庇の正面看板（+Z向き：広場から振り返ると読める！）
  const entSignT = canvasTex(512, 94, (q) => {
    q.scale(512 / 768, 94 / 140); const W = 768, H = 140;
    q.fillStyle = '#1d2736'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#e5c16a'; q.lineWidth = 8; q.strokeRect(6, 6, W - 12, H - 12);
    text(q, 'けんちゃんハウス 2078   （274かいだて・さいじょうかい 274F）', W / 2, H / 2 + 3, 28, '#ffe79c', { max: 720 });
  });
  g.add(keep(plane(5.8, .92, glow(0xffffff, { map: entSignT, toneMapped: false }), .50, 3.92, 1.44)));

  // ---- 3) 1F 広場・歩道・ガードレール・植栽・自販機・展望案内板 ----
  const plazT = canvasTex(256, 256, (q, W) => {
    q.fillStyle = '#c8c4bc'; q.fillRect(0, 0, W, W);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      q.fillStyle = (r + c) % 2 ? '#d4d0c8' : '#c2beb5';
      q.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
    }
  }); plazT.wrapS = plazT.wrapT = THREE.RepeatWrapping;
  const plazM = mat(0xffffff, { map: plazT, roughness: .75 });
  const railW = mat(0xeef2f6, { roughness: .35, metalness: .45 });
  // 歩道・広場床（z = -0.5..7.65）＋縁石
  g.add(
    box(32, .14, 8.2, plazM, .5, -.07, 3.55, { r: 0, s: .55 }),
    box(32, .20, .28, mat(0x9ea2a8, { roughness: .8 }), .5, .04, 7.68, { r: .02 })
  );
  // 白い日本の道路ガードレール（z = 7.55）
  for (let x = -13; x <= 14; x += 2.2) g.add(cyl(.045, .045, .86, railW, x, .43, 7.55, 8));
  g.add(box(28, .22, .08, railW, .5, .64, 7.55, { r: .01 }), box(28, .06, .06, railW, .5, .36, 7.55, { r: .01 }));
  // 街路樹（歩道の左右に彩り）
  const trunkM = mat(0x5c422c, { roughness: .9 }), leafM = mat(0x3a7d44, { roughness: .85 });
  for (const tx of [-9.0, -6.2, 6.8, 9.6]) {
    g.add(
      box(1.1, .18, 1.1, mat(0x888c92, { roughness: .8 }), tx, .09, 6.45, { r: .02 }),
      cyl(.13, .17, 2.3, trunkM, tx, 1.15, 6.45, 8),
      ball(.92, leafM, tx, 2.75, 6.45, 10, 8),
      ball(.72, mat(0x4a9252, { roughness: .85 }), tx + .35, 3.15, 6.3, 8, 6)
    );
  }
  // 歩道の街灯（正面の標識や広場ギミックと被らないよう左右に配置）
  for (const sx of [-8.6, -6.5, 6.6, 9.2]) {
    g.add(cyl(.06, .08, 3.8, aluM, sx, 1.9, 7.1, 8), keep(ball(.18, glow(0xfff2cc), sx, 3.88, 7.1, 10, 8)));
  }
  // 街かどの自動販売機（左側歩道：本当にドリンクを選んで買える＋缶がポンッと出てくる！）
  const vm = keep(group());
  const vmT = canvasTex(256, 384, (q, W, H) => {
    q.fillStyle = '#e8ecf2'; q.fillRect(0, 0, W, H);
    q.fillStyle = '#d43028'; q.fillRect(0, 0, W, 56);
    text(q, 'じはんき', W / 2, 28, 30, '#ffffff');
    q.fillStyle = '#1d2b3a'; rr(q, 14, 68, W - 28, 190, 8); q.fill();
    const cols = ['#d84030', '#3488e0', '#48b860', '#f0b828', '#a83414', '#f4f0e0'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      q.fillStyle = cols[(r * 2 + c) % cols.length];
      rr(q, 24 + c * 35, 80 + r * 60, 26, 38, 4); q.fill();
      q.fillStyle = r === 0 ? '#e64232' : '#2a82e0';
      q.fillRect(24 + c * 35, 122 + r * 60, 26, 8);
    }
    q.fillStyle = '#2a303a'; rr(q, 22, 282, W - 44, 68, 8); q.fill();
    text(q, 'とりだしぐち', W / 2, 316, 22, '#9eb0c4');
  });
  jct.vendCanM = mat(0xd83a34, { roughness: .22, metalness: .55 });
  const can = keep(cyl(.045, .045, .14, jct.vendCanM, 0, .38, .44, 14));
  can.rotation.z = Math.PI / 2; can.visible = false;
  vm.add(
    box(1.06, 1.84, .72, mat(0xe6eaef, { roughness: .3 }), 0, .92, 0, { r: .02 }),
    keep(plane(.98, 1.72, glow(0xffffff, { map: vmT, toneMapped: false }), 0, .92, .368)),
    can
  );
  vm.position.set(-4.6, 0, 2.8); vm.rotation.y = Math.PI / 2;
  floor1.add(vm); jct.vend = vm; jct.vendCan = can;
  solid(-5.02, -4.18, 2.22, 3.38, 1.9, 1);

  // 1F広場 押しボタン式信号機（x = -5.2, z = 7.18：押すと信号が赤になり298号の車が止まる！）
  const cbG = keep(group());
  const cbYel = mat(0xf2c228, { roughness: .35 });
  const cbT = canvasTex(220, 280);
  jct.drawCrossBtn = on => cbT.redraw((q, W, H) => {
    q.fillStyle = '#f2c228'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#26282e'; q.lineWidth = 8; q.strokeRect(5, 5, W - 10, H - 10);
    q.fillStyle = on ? '#d83814' : '#202630'; rr(q, 18, 20, W - 36, 74, 10); q.fill();
    text(q, 'おまちください', W / 2, 57, 23, on ? '#fff5c4' : '#584c42', { max: 170 });
    q.fillStyle = '#ffffff'; rr(q, 18, 108, W - 36, 148, 12); q.fill();
    text(q, 'おしてください', W / 2, 142, 22, '#1b222c', { max: 170 });
    q.fillStyle = on ? '#ff6438' : '#d82820'; q.beginPath(); q.arc(W / 2, 206, 32, 0, 7); q.fill();
    q.strokeStyle = '#fff'; q.lineWidth = 4; q.stroke();
    text(q, 'PUSH', W / 2, 208, 18, '#fff');
  });
  jct.drawCrossBtn(false);
  cbG.add(
    cyl(.055, .065, 2.2, aluM, 0, 1.1, 0, 8),
    box(.28, .38, .18, cbYel, 0, 1.18, -.06, { r: .015 }),
    keep(plane(.25, .34, glow(0xffffff, { map: cbT, toneMapped: false }), 0, 1.18, -.156).rotateY(Math.PI))
  );
  cbG.position.set(-5.2, 0, 7.12);
  floor1.add(cbG); jct.crossBtn = cbG;
  solid(-5.45, -4.95, 6.88, 7.36, 2.0, 1);

  // 1F広場 日本の丸いバス停（「市川JCT・けんちゃんハウスまえ」：タップで路線バスが停車！）
  const bsG = keep(group());
  const bsDiscT = canvasTex(256, 256, (q, W, H) => {
    q.fillStyle = '#1868c8'; q.beginPath(); q.arc(128, 128, 122, 0, 7); q.fill();
    q.strokeStyle = '#ffffff'; q.lineWidth = 10; q.stroke();
    q.fillStyle = '#ffffff'; q.fillRect(14, 96, W - 28, 64);
    text(q, '🚌 バス停', 128, 56, 30, '#ffe885');
    text(q, '市川JCTまえ', 128, 128, 34, '#0f3868', { max: 214 });
    text(q, 'けんちゃんハウス', 128, 198, 22, '#ffffff', { max: 196 });
  });
  const bsTimeT = canvasTex(220, 260, (q, W, H) => {
    q.fillStyle = '#faf8f0'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#1868c8'; q.lineWidth = 8; q.strokeRect(5, 5, W - 10, H - 10);
    q.fillStyle = '#1868c8'; q.fillRect(8, 8, W - 16, 48);
    text(q, 'じこくひょう', W / 2, 32, 24, '#fff');
    text(q, '2078 急行バス', W / 2, 92, 24, '#1b2838');
    text(q, 'スカイツリー行', W / 2, 134, 22, '#2a62a8');
    text(q, '▶ タップで', W / 2, 186, 22, '#c83424');
    text(q, 'バスを よぶ！', W / 2, 220, 24, '#c83424');
  });
  const discM = mat(0xffffff, { map: bsDiscT, roughness: .35 });
  const discFront = keep(mesh(new THREE.CircleGeometry(.27, 24), discM, 0, 2.08, -.052)); discFront.rotation.y = Math.PI;
  const discBack = keep(mesh(new THREE.CircleGeometry(.27, 24), discM, 0, 2.08, .052));
  bsG.add(
    cyl(.24, .28, .12, mat(0x7c8490, { roughness: .7 }), 0, .06, 0, 14),
    cyl(.034, .038, 1.98, mat(0xf4f6f8, { roughness: .35 }), 0, 1.04, .01, 10),
    cyl(.28, .28, .092, mat(0x1868c8, { roughness: .35 }), 0, 2.08, 0, 20).rotateX(Math.PI / 2),
    discFront, discBack,
    box(.38, .44, .05, mat(0x1868c8, { roughness: .4 }), 0, 1.28, -.045, { r: .01 }),
    keep(plane(.34, .40, mat(0xffffff, { map: bsTimeT, roughness: .4 }), 0, 1.28, -.074).rotateY(Math.PI))
  );
  bsG.position.set(-2.6, 0, 7.05);
  floor1.add(bsG); jct.busStop = bsG;
  solid(-2.90, -2.30, 6.78, 7.32, 2.2, 1);

  // 1F広場 中央ガードレール前「はたらくくるま＆市川JCTスイッチ」（パトカー・消防車・救急車・花火・クラクション！）
  const carBtnG = keep(group());
  const carBtnT = canvasTex(440, 280, (q, W, H) => {
    q.fillStyle = '#1b2c44'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#ffcf48'; q.lineWidth = 10; q.strokeRect(8, 8, W - 16, H - 16);
    text(q, '🚗 市川JCT スイッチ', W / 2, 54, 34, '#ffe57a', { max: 400 });
    q.fillStyle = '#2d4668'; rr(q, 24, 92, W - 48, 78, 12); q.fill();
    text(q, '🚓 パトカー  🚒 しょうぼう  🚑 きゅうきゅう', W / 2, 131, 22, '#ffffff', { max: 380 });
    q.fillStyle = '#d64428'; rr(q, 24, 186, W - 48, 66, 12); q.fill();
    text(q, '📣 クラクション ・ 🎆 花火 ・ ⚡ 速度！', W / 2, 219, 23, '#fff', { max: 380 });
  });
  carBtnG.add(
    cyl(.045, .055, .88, aluM, 0, .44, .02, 8),
    box(.96, .62, .08, mat(0x1b2c44, { roughness: .35 }), 0, 1.18, 0, { r: .015 }),
    keep(plane(.90, .56, glow(0xffffff, { map: carBtnT, toneMapped: false }), 0, 1.18, -.048).rotateY(Math.PI))
  );
  carBtnG.position.set(.2, 0, 7.12);
  floor1.add(carBtnG); jct.carBtn = carBtnG;
  solid(-.34, .74, 6.88, 7.36, 1.6, 1);

  // 1F広場 展望そうがんきょう（x = 5.2, z = 6.95：市川JCTを望遠ズーム観察！）
  const scG = keep(group());
  const chromeM = mat(0xd8dee6, { roughness: .2, metalness: .88 });
  scG.add(
    cyl(.20, .24, .12, mat(0x5a626e, { roughness: .6 }), 0, .06, 0, 14),
    cyl(.06, .08, 1.18, chromeM, 0, .65, 0, 12),
    box(.28, .14, .34, chromeM, 0, 1.28, .02, { r: .03 }),
    cyl(.065, .052, .38, chromeM, -.08, 1.30, .14, 14).rotateX(Math.PI / 2),
    cyl(.065, .052, .38, chromeM, .08, 1.30, .14, 14).rotateX(Math.PI / 2),
    cyl(.038, .038, .10, M.rubber, -.08, 1.30, -.12, 12).rotateX(Math.PI / 2),
    cyl(.038, .038, .10, M.rubber, .08, 1.30, -.12, 12).rotateX(Math.PI / 2)
  );
  scG.position.set(5.2, 0, 6.95);
  floor1.add(scG); jct.scope = scG;
  solid(4.88, 5.52, 6.65, 7.25, 1.6, 1);

  // 広場ガードレール前の「市川JCT あんないばん」（タップで展望カメラ＆時間帯切替！）
  const infoG = keep(group());
  const infoT = canvasTex(384, 255, (q) => {
    q.scale(384 / 512, 255 / 340); const W = 512, H = 340;
    q.fillStyle = '#006e3c'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#ffffff'; q.lineWidth = 10; q.strokeRect(8, 8, W - 16, H - 16);
    text(q, '市川JCT（いちかわジャンクション）', W / 2, 56, 30, '#ffe885', { max: 460 });
    q.fillStyle = '#ffffff'; rr(q, 28, 92, 74, 44, 8); q.fill(); text(q, 'C3', 65, 114, 28, '#006e3c');
    text(q, '東京外環自動車道（三郷・高谷）', 286, 114, 23, '#ffffff', { max: 350 });
    q.fillStyle = '#ffffff'; rr(q, 28, 152, 74, 44, 8); q.fill(); text(q, 'E14', 65, 174, 26, '#006e3c');
    text(q, '京葉道路（東京・船橋・千葉）', 286, 174, 23, '#ffffff', { max: 350 });
    q.fillStyle = '#004e98'; rr(q, 28, 212, 74, 44, 8); q.fill(); text(q, '298', 65, 234, 24, '#ffffff');
    text(q, '国道298号（めのまえの どうろ）', 286, 234, 23, '#d8eeff', { max: 350 });
    text(q, '▶ タップで 市川JCTを じっくり ながめる！', W / 2, 296, 24, '#ffdf70', { max: 460 });
  });
  infoG.add(
    cyl(.04, .04, 1.8, aluM, -.52, .9, 0, 8), cyl(.04, .04, 1.8, aluM, .52, .9, 0, 8),
    box(1.38, .92, .06, mat(0x005c32, { roughness: .4 }), 0, 1.48, 0, { r: .01 }),
    keep(plane(1.30, .86, glow(0xffffff, { map: infoT, toneMapped: false }), 0, 1.48, -.034).rotateY(Math.PI))
  );
  infoG.position.set(3.2, 0, 6.95);
  floor1.add(infoG); jct.infoSign = infoG;
  solid(2.45, 3.95, 6.75, 7.20, 2.0, 1);

  // ---- 4) 地上道路（国道298号）＆ 広大なアスファルト都市地面 ----
  const asphGroundM = mat(0x282d34, { roughness: .92 });
  g.add(box(520, .06, 520, asphGroundM, 0, -.06, 130, { r: 0 }));
  // 国道298号（z = 7.8..20.4）の4車線ペイントテクスチャ
  const gRoadT = canvasTex(256, 128, (q) => {
    q.scale(.5, .5); const W = 512, H = 256;
    q.fillStyle = '#313740'; q.fillRect(0, 0, W, H);
    q.fillStyle = '#e8ecf0';
    q.fillRect(0, 8, W, 6); q.fillRect(0, H - 14, W, 6); // 外側白線
    q.fillStyle = '#f2b830'; q.fillRect(0, H / 2 - 5, W, 4); q.fillRect(0, H / 2 + 2, W, 4); // 中央線
    q.fillStyle = '#e8ecf0';
    for (let x = 0; x < W; x += 96) { q.fillRect(x, H * .25 - 2, 48, 4); q.fillRect(x, H * .75 - 2, 48, 4); }
  }); gRoadT.wrapS = gRoadT.wrapT = THREE.RepeatWrapping; gRoadT.repeat.set(22, 1);
  const gRoadP = plane(320, 12.6, mat(0xffffff, { map: gRoadT, roughness: .88 }), 0, .005, 14.1);
  gRoadP.rotation.x = -Math.PI / 2; g.add(gRoadP);
  // 交差点の横断歩道＆車両用＋歩行者用信号機
  for (let i = 0; i < 8; i++) g.add(box(2.6, .01, .62, mat(0xeef2f6, { roughness: .8 }), -6.8, .012, 8.8 + i * 1.45, { r: 0 }));
  g.add(cyl(.10, .12, 5.4, aluM, -8.8, 2.7, 7.9, 8), box(3.2, .12, .12, aluM, -7.2, 5.2, 7.9, { r: .01 }), box(1.25, .42, .28, mat(0x282e36, { roughness: .5 }), -6.2, 5.1, 7.9, { r: .02 }));
  // 歩行者用信号機（道路の向こう側、横断歩道の先に配置）
  g.add(cyl(.08, .10, 3.6, aluM, -6.8, 1.8, 20.6, 8), box(.44, .92, .24, mat(0x282e36, { roughness: .5 }), -6.8, 3.15, 20.4, { r: .02 }));
  sigLampG = glow(0x28ff88); sigLampY = glow(0x4a3c10); sigLampR = glow(0x4a1614);
  pedLampR = glow(0xff3428); pedLampG = glow(0x103824);
  floor1.add(
    keep(ball(.11, sigLampG, -5.85, 5.1, 7.74, 10, 8)),
    keep(ball(.11, sigLampY, -6.20, 5.1, 7.74, 10, 8)),
    keep(ball(.11, sigLampR, -6.55, 5.1, 7.74, 10, 8)),
    keep(box(.24, .24, .06, pedLampR, -6.8, 3.36, 20.26, { r: .02 })),
    keep(box(.24, .24, .06, pedLampG, -6.8, 2.94, 20.26, { r: .02 }))
  );

  // ---- 5) メインランドマーク：3D 市川JCT（多層高架橋・曲線ランプ・NEXCO緑の大型標識） ----
  const hwyTex = canvasTex(256, 256, (q, W, H) => {
    q.fillStyle = '#343a44'; q.fillRect(0, 0, W, H);
    q.fillStyle = '#e8edf2'; q.fillRect(10, 0, 8, H); q.fillRect(W - 18, 0, 8, H);
    q.fillStyle = '#f2c138'; q.fillRect(W / 2 - 4, 0, 8, H);
    q.fillStyle = '#e2e8f0';
    for (let y = 0; y < H; y += 64) { q.fillRect(W * .26 - 3, y, 6, 32); q.fillRect(W * .74 - 3, y, 6, 32); }
  }); hwyTex.wrapS = hwyTex.wrapT = THREE.RepeatWrapping;
  const rampTex = canvasTex(128, 256, (q, W, H) => {
    q.fillStyle = '#363d47'; q.fillRect(0, 0, W, H);
    q.fillStyle = '#e8edf2'; q.fillRect(8, 0, 6, H); q.fillRect(W - 14, 0, 6, H);
    for (let y = 0; y < H; y += 64) q.fillRect(W / 2 - 3, y, 6, 32);
  }); rampTex.wrapS = rampTex.wrapT = THREE.RepeatWrapping;
  const concM = mat(0x9ca2aa, { roughness: .82 });
  const sideM = mat(0x888f98, { roughness: .84 });
  const lampM = glow(0xffe0a6);
  const lampPoleM = mat(0x6c7480, { roughness: .4, metalness: .65 });
  const jctG = group(); floor1.add(jctG);

  // 高架1：E14 京葉道路（東西本線・y = 7.4m, z = 27.5m：正面ど真ん中を貫く大動脈！）
  const cE14 = addViaduct(jctG, [
    [-150, 7.4, 27.5], [-70, 7.4, 27.5], [0, 7.4, 27.5], [70, 7.4, 27.5], [150, 7.4, 27.5]
  ], 13.0, { segs: 36, deckH: 1.45, wallH: 1.25, roadTex: hwyTex, concM, sideM, lampM, lampPoleM, piers: [.16, .28, .41, .59, .72, .84], lampStep: 5 });

  // 高架2：C3 東京外環自動車道（上層本線・y = 14.4m：京葉道路をダイナミックに跨ぐ！）
  const cC3 = addViaduct(jctG, [
    [-140, 14.4, 42], [-58, 14.4, 34], [-14, 14.4, 30], [4, 14.4, 36], [10, 14.4, 72], [16, 14.4, 150]
  ], 12.6, { segs: 40, deckH: 1.5, wallH: 1.35, roadTex: hwyTex, concM, sideM, lampM, lampPoleM, piers: [.18, .35, .52, .68, .84], lampStep: 5 });

  // 高架3：市川JCT ランプA（右手前から華麗にカーブして上層C3へ合流！）
  const cRampA = addViaduct(jctG, [
    [125, 7.4, 25], [52, 8.2, 20.5], [25, 10.6, 23.5], [13, 13.4, 39], [12, 14.4, 76], [16, 14.4, 145]
  ], 7.4, { segs: 38, deckH: 1.15, wallH: 1.05, roadTex: rampTex, concM, sideM, lampM, lampPoleM, piers: [.20, .37, .55, .74], lampStep: 6, openBothSides: false });

  // 高架4：市川JCT ランプB（左手前から高架をくぐりつつ外環道へ大カーブ！）
  const cRampB = addViaduct(jctG, [
    [-125, 7.4, 30], [-46, 8.6, 21.5], [-19, 11.4, 26], [-4, 14.0, 46], [5, 14.4, 88], [12, 14.4, 145]
  ], 7.4, { segs: 38, deckH: 1.15, wallH: 1.05, roadTex: rampTex, concM, sideM, lampM, lampPoleM, piers: [.22, .40, .58, .76], lampStep: 6, openBothSides: false });

  // 高架5：最上段オーバーパス ランプC（地上19.4m！3層立体交差の圧巻シルエット！）
  const cRampC = addViaduct(jctG, [
    [-115, 11.8, 48], [-38, 17.5, 35.5], [0, 19.4, 34.5], [38, 17.2, 37.5], [115, 11.2, 52]
  ], 7.8, { segs: 38, deckH: 1.2, wallH: 1.1, roadTex: rampTex, concM, sideM, lampM, lampPoleM, piers: [.20, .38, .62, .80], lampStep: 6, openBothSides: false });

  // ---- 6) NEXCO 緑の大型道路標識ガントリー（エレベーター出た瞬間に「市川JCT」がドーンと見える！） ----
  const trussM = mat(0xb2bac4, { roughness: .35, metalness: .72 });
  // メインガントリー（z = 19.5m、中央x = 0.5：歩道・1Fエントランスから正面！）
  const gx = .5, gz = 19.5;
  for (const px of [gx - 8.2, gx + 8.2]) {
    jctG.add(cyl(.28, .34, 12.6, trussM, px, 6.3, gz, 10), box(.95, .6, .95, sideM, px, .3, gz, { r: .04 }));
  }
  jctG.add(
    box(16.8, .26, .26, trussM, gx, 11.9, gz, { r: .02 }),
    box(16.8, .26, .26, trussM, gx, 9.5, gz, { r: .02 })
  );
  for (let i = -7; i <= 7; i++) jctG.add(box(.12, 2.4, .12, trussM, gx + i * 1.1, 10.7, gz, { r: 0 }));

  const mainSignT = canvasTex(768, 315, (q) => {
    q.scale(.75, .75); const W = 1024, H = 420;
    // NEXCO 高速道路グリーン
    q.fillStyle = '#007542'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#ffffff'; q.lineWidth = 14; rr(q, 10, 10, W - 20, H - 20, 16); q.stroke();
    // 上部ヘッダー「市川JCT」
    q.fillStyle = '#005b32'; rr(q, 24, 24, W - 48, 112, 10); q.fill();
    text(q, '市川JCT', W / 2 - 155, 82, 82, '#ffffff');
    text(q, 'Ichikawa JCT', W / 2 + 215, 86, 38, '#d4f7e4');
    // 縦仕切り線
    q.fillStyle = '#ffffff'; q.fillRect(W / 2 - 4, 148, 8, H - 172);
    // 左側：C3 外環道
    q.fillStyle = '#ffffff'; rr(q, 42, 160, 88, 58, 10); q.fill();
    q.strokeStyle = '#007542'; q.lineWidth = 5; rr(q, 47, 165, 78, 48, 7); q.stroke();
    text(q, 'C3', 86, 191, 38, '#007542');
    text(q, '東京外環道', 310, 190, 44, '#ffffff');
    text(q, '↑ 三郷・松戸・大泉', 265, 266, 36, '#ffe885');
    text(q, '高谷JCT・湾岸線 ↗', 265, 336, 34, '#ffffff');
    // 右側：E14 京葉道路
    q.fillStyle = '#ffffff'; rr(q, W / 2 + 34, 160, 104, 58, 10); q.fill();
    q.strokeStyle = '#007542'; q.lineWidth = 5; rr(q, W / 2 + 39, 165, 94, 48, 7); q.stroke();
    text(q, 'E14', W / 2 + 86, 191, 36, '#007542');
    text(q, '京葉道路', W / 2 + 310, 190, 46, '#ffffff');
    text(q, '← 篠崎・東京', W / 2 + 250, 266, 36, '#ffffff');
    text(q, '船橋・千葉 →', W / 2 + 250, 336, 36, '#ffe885');
  });
  jctG.add(
    box(10.6, 4.35, .18, mat(0x1f3a2c, { roughness: .5 }), gx, 10.6, gz - .12, { r: .02 }),
    keep(plane(10.4, 4.2, glow(0xffffff, { map: mainSignT, toneMapped: false }), gx, 10.6, gz - .23).rotateY(Math.PI))
  );

  // 最上段ランプC上の高架標識（y = 22.0m, z = 34.0m）
  const topSignT = canvasTex(512, 148, (q) => {
    q.scale(512 / 768, 148 / 220); const W = 768, H = 220;
    q.fillStyle = '#007542'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#ffffff'; q.lineWidth = 12; rr(q, 8, 8, W - 16, H - 16, 14); q.stroke();
    q.fillStyle = '#ffffff'; rr(q, 32, 34, 90, 62, 10); q.fill();
    text(q, 'C3', 77, 67, 42, '#007542');
    text(q, '外環道   市川JCT', 430, 68, 56, '#ffffff');
    text(q, '← 三郷JCT・東北道     高谷JCT・東関東道 →', W / 2, 158, 30, '#ffe885', { max: 710 });
  });
  jctG.add(
    cyl(.16, .18, 3.6, trussM, -3.2, 21.0, 34.0, 8), cyl(.16, .18, 3.6, trussM, 4.2, 21.0, 34.0, 8),
    box(8.4, 2.4, .16, mat(0x1f3a2c, { roughness: .5 }), .5, 22.1, 33.9, { r: .02 }),
    keep(plane(8.2, 2.3, glow(0xffffff, { map: topSignT, toneMapped: false }), .5, 22.1, 33.78).rotateY(Math.PI))
  );

  // 国道298号の青い方面案内標識（地上道路中央分離帯：リアルな日本の交差点感！）
  const r298T = canvasTex(512, 220, (q, W, H) => {
    q.fillStyle = '#0052a5'; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#ffffff'; q.lineWidth = 10; rr(q, 8, 8, W - 16, H - 16, 14); q.stroke();
    text(q, '国道298号   市川JCT', W / 2, 68, 42, '#ffffff', { max: 460 });
    text(q, '← 松戸・三郷      市川塩浜・湾岸 →', W / 2, 148, 28, '#e8f4ff', { max: 460 });
  });
  jctG.add(
    cyl(.12, .15, 5.2, trussM, -6.2, 2.6, 13.8, 8), box(3.8, .14, .14, trussM, -4.4, 4.9, 13.8, { r: .01 }),
    box(3.8, 1.65, .10, mat(0x123058, { roughness: .5 }), -3.4, 4.9, 13.72, { r: .01 }),
    keep(plane(3.68, 1.56, glow(0xffffff, { map: r298T, toneMapped: false }), -3.4, 4.9, 13.65).rotateY(Math.PI))
  );

  // ---- 7) 周囲の遠景ビル群（市川市の街並みシルエット＋夜のビル明かり） ----
  const cityM1 = mat(0x525a66, { roughness: .85 }), cityM2 = mat(0x666e7a, { roughness: .85 });
  const winGlow = glow(0xffe09c);
  let seed = 2980; const rr0 = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 42; i++) {
    const ang = -1.25 + (i / 41) * 2.5;
    const dist = 78 + rr0() * 95;
    const bx = Math.sin(ang) * dist, bz = Math.cos(ang) * dist + 25;
    if (bz < 55 && Math.abs(bx) < 35) continue;
    const bw = 9 + rr0() * 14, bd = 9 + rr0() * 14, bh = 12 + rr0() * 34;
    jctG.add(box(bw, bh, bd, i % 2 ? cityM1 : cityM2, bx, bh / 2, bz, { r: 0 }));
    if (bh > 20) jctG.add(keep(box(bw * .7, .4, .2, winGlow, bx, bh - 3.2, bz - bd / 2 - .1, { r: 0 })));
  }

  bake(g, .7);
  bake(jctG, 1.8);
  surf(lW, .1, lD, lcx, -.05, lcz, 'floor', floor1);
  surf(32, .14, 8.2, .5, -.07, 3.55, 'floor', floor1);

  // ---- 8) 走る車・トラック・高速バス（InstancedMesh 9ドローコールで全44台を軽快描画！） ----
  gCurveW2E = new THREE.CatmullRomCurve3([V3(-130, 0, 10.6), V3(0, 0, 10.6), V3(130, 0, 10.6)]);
  gCurveE2W = new THREE.CatmullRomCurve3([V3(130, 0, 16.8), V3(0, 0, 16.8), V3(-130, 0, 16.8)]);
  hwyCurveE14 = cE14;
  const routes = [
    // 国道298号（地上2車線：ground: 1 = 信号赤で横断歩道まえに停車！）
    { curve: gCurveW2E, off: 0, sp: .048, n: 5, ground: 1 },
    { curve: gCurveE2W, off: 0, sp: .046, n: 5, ground: 2 },
    // E14 京葉道路（上下2車線）
    { curve: cE14, off: -3.2, sp: .058, n: 6, rev: false },
    { curve: cE14, off: 3.2, sp: .062, n: 6, rev: true },
    // C3 東京外環道
    { curve: cC3, off: -2.8, sp: .055, n: 5, rev: false },
    { curve: cC3, off: 2.8, sp: .052, n: 5, rev: true },
    // ランプ A・B・C（カーブを走る車列！）
    { curve: cRampA, off: 0, sp: .048, n: 4, rev: false },
    { curve: cRampB, off: 0, sp: .046, n: 4, rev: true },
    { curve: cRampC, off: 0, sp: .052, n: 4, rev: false },
  ];
  const counts = { car: 0, truck: 0, bus: 0 };
  const plan = [];
  for (const r of routes) {
    for (let i = 0; i < r.n; i++) {
      const kind = i % 5 === 0 ? 'truck' : i % 7 === 3 ? 'bus' : 'car';
      counts[kind]++;
      plan.push({ r, i, kind });
    }
  }
  vPools = buildVehiclePools(counts);
  const palettes = {
    car: [0xf2f4f8, 0xc2c8d2, 0x2d3540, 0xd83a34, 0x2a66b8, 0xe6b832, 0x4ca66b],
    truck: [0xeef2f6, 0x2f68a8, 0x3b8f5a, 0xd84434],
    bus: [0x2878c8, 0x2a9458, 0xe89428]
  };
  for (const { r, i, kind } of plan) {
    const pool = vPools[kind], idx = pool.cur++;
    tmpCol.set(pick(palettes[kind]));
    pool.body.setColorAt(idx, tmpCol);
    traffic.push({
      kind, idx, curve: r.curve, off: r.off, rev: !!r.rev, ground: r.ground || 0,
      u: (i / r.n + rnd(0, .08)) % 1,
      sp: r.sp * rnd(.88, 1.15), curSp: 1
    });
  }
  for (const k in vPools) if (vPools[k].body.instanceColor) vPools[k].body.instanceColor.needsUpdate = true;
  // 初期位置反映
  tickJct(0, 0);
  onReady && onReady();
}

export function setTrafficSpeed(mul) { trafficMul = mul; }
export function getTrafficSpeed() { return trafficMul; }
export function triggerCrosswalk(onWalk, onDone) {
  if (!built || cross.mode !== 'idle') return false;
  cross.mode = 'wait'; cross.t = 1.5; cross.onWalk = onWalk; cross.onDone = onDone;
  if (jct.drawCrossBtn) jct.drawCrossBtn(true);
  return true;
}
export function spawnSpecialVehicle(kind, onArrive) {
  if (!built) initJct();
  const m = makeSpecialVehicle(kind);
  floor1.add(m);
  const onHwy = kind === 'gold';
  const curve = onHwy ? hwyCurveE14 : gCurveW2E;
  specials.push({
    m, kind, curve, off: onHwy ? -3.2 : 0,
    u: onHwy ? .32 : .40, // すぐ目の前（右側）から颯爽と登場！
    sp: kind === 'gold' ? .12 : kind === 'busStop' ? .055 : .076,
    stopAt: kind === 'busStop' ? .49 : -1, // x = -2.6 (バス停の真ん前！)
    waitT: kind === 'busStop' ? 3.2 : 0,
    arrived: false, onArrive
  });
}

export function tickJct(dt, t) {
  if (!built || (!floor1.visible && dt > 0)) return;
  // 押しボタン式信号機ステート更新
  if (cross.mode !== 'idle') {
    cross.t -= dt;
    if (cross.mode === 'wait' && cross.t <= 0) {
      cross.mode = 'walk'; cross.t = 7.5;
      if (jct.drawCrossBtn) jct.drawCrossBtn(false);
      cross.onWalk && cross.onWalk();
    } else if (cross.mode === 'walk' && cross.t <= 0) {
      cross.mode = 'idle'; cross.t = 0;
      cross.onDone && cross.onDone();
    }
  }
  const carRed = cross.mode === 'walk';
  const carYellow = cross.mode === 'wait' && cross.t < .65;
  // 通常交通（InstancedMesh へ直接行列書き込み・毎フレームアロケーションゼロ！）
  for (let i = 0; i < traffic.length; i++) {
    const v = traffic[i];
    let wantSp = trafficMul;
    if (carRed && v.ground) {
      const stop = v.ground === 1 ? (v.u > .435 && v.u < .465) : (v.u > .485 && v.u < .518);
      if (stop) wantSp = 0;
    }
    v.curSp += (wantSp - v.curSp) * Math.min(1, dt * (wantSp === 0 ? 7 : 3.5));
    v.u = (v.u + dt * v.sp * v.curSp * (v.rev ? -1 : 1) + 1) % 1;
    v.curve.getPointAt(v.u, tmpP);
    v.curve.getTangentAt(v.u, tmpN);
    if (v.off) {
      const rx = -tmpN.z, rz = tmpN.x, rl = Math.hypot(rx, rz) || 1;
      tmpP.x += (rx / rl) * v.off;
      tmpP.z += (rz / rl) * v.off;
    }
    if (v.rev) tmpN.negate();
    dummy.position.set(tmpP.x, tmpP.y + .03, tmpP.z);
    dummy.rotation.set(0, Math.atan2(tmpN.x, tmpN.z), 0);
    dummy.updateMatrix();
    const pool = vPools[v.kind];
    pool.body.setMatrixAt(v.idx, dummy.matrix);
    pool.trim.setMatrixAt(v.idx, dummy.matrix);
    pool.glow.setMatrixAt(v.idx, dummy.matrix);
  }
  for (const k in vPools) {
    const pool = vPools[k];
    pool.body.instanceMatrix.needsUpdate = true;
    pool.trim.instanceMatrix.needsUpdate = true;
    pool.glow.instanceMatrix.needsUpdate = true;
  }
  // 特別車両（パトカー・消防車・救急車・金のスーパーカー・路線バス）
  for (let i = specials.length - 1; i >= 0; i--) {
    const s = specials[i];
    if (s.stopAt > 0 && !s.arrived && s.u >= s.stopAt) {
      s.arrived = true; s.onArrive && s.onArrive();
    }
    if (s.arrived && s.waitT > 0) {
      s.waitT -= dt;
    } else {
      s.u += dt * s.sp * Math.max(.75, trafficMul);
    }
    if (s.u >= .92) {
      floor1.remove(s.m);
      s.m.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      const bs = s.m.userData.beacons; if (bs) bs.forEach(m => m.dispose());
      specials.splice(i, 1); continue;
    }
    s.curve.getPointAt(s.u, tmpP);
    s.curve.getTangentAt(s.u, tmpN);
    if (s.off) {
      const rx = -tmpN.z, rz = tmpN.x, rl = Math.hypot(rx, rz) || 1;
      tmpP.x += (rx / rl) * s.off; tmpP.z += (rz / rl) * s.off;
    }
    s.m.position.set(tmpP.x, tmpP.y + .03, tmpP.z);
    s.m.rotation.set(0, Math.atan2(tmpN.x, tmpN.z), 0);
    // 赤色灯の交互フラッシュ！
    const bs = s.m.userData.beacons;
    if (bs && bs.length === 2) {
      const f = Math.floor(t * 10) % 2 === 0;
      bs[0].color.set(f ? 0xff2418 : 0x4a0c08);
      bs[1].color.set(f ? 0x4a0c08 : 0xff2418);
    }
  }
  // 地上道路の信号機＆歩行者信号ランプ更新
  if (sigLampG && sigLampR && sigLampY && pedLampG && pedLampR) {
    const autoGrn = cross.mode === 'idle' ? (t % 18) < 12 : false;
    const isRed = carRed || (cross.mode === 'idle' && !autoGrn);
    const isYel = carYellow;
    const isGrn = !isRed && !isYel;
    sigLampG.color.set(isGrn ? 0x28ff88 : 0x103824);
    sigLampY.color.set(isYel ? 0xffd028 : 0x4a3c10);
    sigLampR.color.set(isRed ? 0xff3428 : 0x4a1614);
    const pedBlink = carRed && cross.t < 2.2 ? (Math.floor(t * 6) % 2 === 0) : carRed;
    pedLampG.color.set(pedBlink ? 0x28ff88 : 0x103824);
    pedLampR.color.set(carRed ? 0x4a1614 : 0xff3428);
  }
}
