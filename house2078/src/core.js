// 共通の道具：材質、形づくり、テクスチャ、保存
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { THREE };

if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r = 0) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };   // 古いiPad用
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(60, 1, 0.04, 900);
camera.rotation.order = 'YXZ';
export const U = { uPaint: { value: -1 }, uPO: { value: new THREE.Vector3(0, 1.2, 2.6) }, uTime: { value: 0 } };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const shuffle = a => { for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const wait = s => new Promise(r => later(s, r));
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- 時間のしかけ（ゲーム内の時間で動く） ---------- */
const jobs = new Set();
export const later = (s, f) => { const j = { t: s, f }; jobs.add(j); return j; };
export const cancel = j => jobs.delete(j);
export const ease = { out: t => 1 - (1 - t) ** 3, io: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, back: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, bounce: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; }, lin: t => t };
export const tween = (d, f, e = ease.out) => new Promise(r => jobs.add({ d, a: 0, step: f, e, r }));
export function runJobs(dt) {
  for (const j of [...jobs]) {
    if (j.step) { j.a += dt; const k = Math.min(1, j.a / j.d); j.step(j.e(k), k); if (k >= 1) { jobs.delete(j); j.r(); } }
    else if ((j.t -= dt) <= 0) { jobs.delete(j); j.f(); }
  }
}

/* ---------- 保存 ---------- */
const KEY = 'ken-house2078-v1';
const DEF = { got: {}, ach: {}, mid: {}, midN: 0, boom: {}, secret: {}, ev: {}, quiz: {}, place: {}, blocks: [], papers: [], cnt: {}, own: {}, wear: { hat: 'none', top: 'red' }, drink: 0, alarm: { h: 7, m: 0, on: false }, set: { bgm: .5, sfx: .9, voice: 1, amb: .6, q: 'auto', look: 1, tower: 'auto' }, visits: 0 };
let raw = {}; try { raw = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { }
export const save = { ...JSON.parse(JSON.stringify(DEF)), ...raw, set: { ...DEF.set, ...raw.set }, wear: { ...DEF.wear, ...raw.wear }, alarm: { ...DEF.alarm, ...raw.alarm } };
let dirty = 0;
export const store = () => { if (!dirty) dirty = setTimeout(flush, 600); };
export function flush() { clearTimeout(dirty); dirty = 0; if (wiped) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { while (save.papers.length > 6) save.papers.shift(); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e2) { } } }
let wiped = false; export function wipe() { wiped = true; try { localStorage.removeItem(KEY); } catch (e) { } }
addEventListener('pagehide', flush); addEventListener('visibilitychange', () => document.hidden && flush());
export const count = (k, n = 1) => { save.cnt[k] = (save.cnt[k] || 0) + n; store(); return save.cnt[k]; };

/* ---------- お絵かき ⇄ 本物 を切りかえる材質 ---------- */
export const GL_PAPER = /* glsl */`
uniform float uPaint; uniform vec3 uPO; varying vec3 vWP; varying vec3 vGN;
float ph(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+vec2(1,1)),f.x),f.y);}
float paintK(){ if(uPaint>50.) return 0.; float d=distance(vWP,uPO)+(pn(vWP.xy*7.+vWP.z*5.)-.5)*.35; return smoothstep(uPaint-.04,uPaint+.04,d); }
vec3 crayon(vec3 base){ vec3 a=abs(vGN); vec2 p=a.y>.6?vWP.xz:(a.x>.6?vWP.zy:vWP.xy);
  float n=pn(p*3.); float l=sin((p.x*.42+p.y)*210.+n*16.); float h=smoothstep(.1,.8,l)*smoothstep(.2,.62,pn(p*vec2(46.,38.)+3.))*smoothstep(.12,.6,pn(p*2.1+9.));
  vec3 pap=vec3(.968,.962,.945)-.035*pn(p*90.); vec3 b=pow(clamp(base,0.,1.),vec3(.4545)); float m=max(b.r,max(b.g,b.b)); b=mix(vec3(dot(b,vec3(.333))),b,1.35); b*=mix(1.,.86/max(m,.2),.5);
  return mix(pap,b,h*.62)*(.93+.07*a.y+.03*a.z); }
`;
const VERT_DECL = 'varying vec3 vWP; varying vec3 vGN;\n';
const VERT = `
#ifdef USE_INSTANCING
 vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vGN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
#else
 vWP=(modelMatrix*vec4(transformed,1.)).xyz; vGN=normalize(mat3(modelMatrix)*normal);
#endif
`;
export function patch(m, extra) {
  m.onBeforeCompile = s => {
    s.uniforms.uPaint = U.uPaint; s.uniforms.uPO = U.uPO;
    s.vertexShader = VERT_DECL + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT);
    s.fragmentShader = GL_PAPER + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float pk=paintK(); if(pk>0.){ gl_FragColor.rgb=mix(gl_FragColor.rgb,crayon(diffuseColor.rgb),pk); }
      if(uPaint<50.){ float rd=abs(distance(vWP,uPO)-uPaint); gl_FragColor.rgb+=vec3(1.,.75,.35)*smoothstep(.16,0.,rd)*.8*step(.05,uPaint); }`);
    if (extra) extra(s);
  };
  return m;
}
/** つやの いらない面(roughness .5以上)は 軽い計算の材質にする */
export const mat = (color, o = {}) => { const q = { roughness: .6, ...o }; if (q.roughness >= .5 && !q.metalness && !q.roughnessMap && !o.pbr) { const { roughness, envMapIntensity, ...r } = q; return patch(new THREE.MeshLambertMaterial({ color, ...r })); } const { pbr, ...r } = q; return patch(new THREE.MeshStandardMaterial({ color, ...r })); };
export const rawMat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
export const glow = (color, o = {}) => patch(new THREE.MeshBasicMaterial({ color, ...o }));

/* ---------- テクスチャ ---------- */
const tl = new THREE.TextureLoader(); export const loading = [];
export function tex(url, rep = true, srgb = true) {
  const t = new THREE.Texture(); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  loading.push(new Promise((ok, ng) => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; ok(); }; i.onerror = () => ng(new Error(url)); i.src = url; }));
  return t;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = f => { g.save(); (f || draw)(g, w, h); g.restore(); t.needsUpdate = true; }; if (draw) t.redraw(); t.g = g; return t;
}
export const FONT = '"MPR","Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic","Noto Sans CJK JP",sans-serif';
export function text(g, s, x, y, size, color = '#222', o = {}) {
  g.font = `${o.w || 800} ${size}px ${o.font || FONT}`; g.textAlign = o.a || 'center'; g.textBaseline = o.b || 'middle'; g.fillStyle = color;
  if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.lw || size * .2; g.lineJoin = 'round'; g.strokeText(s, x, y, o.max); } g.fillText(s, x, y, o.max);
}
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

export const T = { wall: tex('img/wall.webp'), desk: tex('img/desk.webp'), door: tex('img/door.webp'), floor: tex('img/floor.webp'), rough: tex('img/rough.webp', true, false), draw: tex('img/drawing.webp', false) };
export const M = {
  wall: mat(0xffffff, { map: T.wall, roughness: .55 }),
  trim: mat(0xc2b6aa, { map: T.desk, roughness: .42, roughnessMap: T.rough }),
  desk: mat(0xe6ddd4, { map: T.desk, roughness: .5, roughnessMap: T.rough, envMapIntensity: 1.7 }),
  drawer: mat(0xd8cfc6, { map: T.desk, roughness: .5 }),
  post: mat(0xc9bdb2, { map: T.wall, roughness: .5 }),
  dark: mat(0x7a6a5e, { map: T.wall, roughness: .8 }),
  door: mat(0xffffff, { map: T.door, roughness: .5 }),
  floor: mat(0xffffff, { map: T.floor, roughness: .8, roughnessMap: T.rough, envMapIntensity: 1.3 }),
  ceil: mat(0x8c7a6c, { map: T.floor, roughness: .8 }),
  metal: mat(0xd8d4cc, { metalness: 1, roughness: .28 }),
  steel: mat(0x8d8b88, { metalness: 1, roughness: .38 }),
  black: mat(0x17171a, { roughness: .35 }),
  rubber: mat(0x222225, { roughness: .8 }),
  white: mat(0xf4f1ea, { roughness: .28 }),
  cream: mat(0xe9dcc0, { roughness: .45 }),
  red: mat(0xd21f1a, { roughness: .25 }),
  gold: mat(0xffc83d, { metalness: .9, roughness: .22, emissive: 0x6b3f00, emissiveIntensity: .5 }),
  blue: mat(0x2a5fa8, { roughness: .4 }),
};

/* ---------- かたち ---------- */
/** 木目がのびないように、大きさ(m)どおりのUVをふる */
export function boxUV(g, s = 1, rot = false, ox = rnd(1), oy = rnd(1)) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v;
    if (az >= ax && az >= ay) { u = p.getX(i); v = p.getY(i); } else if (ax >= ay) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = -p.getZ(i); }
    if (rot) [u, v] = [v, u]; uv[i * 2] = u * s + ox; uv[i * 2 + 1] = v * s + oy;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
export function box(w, h, d, m, x = 0, y = 0, z = 0, o = {}) {
  const r = o.r === undefined ? Math.min(.004, w / 4, h / 4, d / 4) : o.r;
  const g = r ? new RoundedBoxGeometry(w, h, d, o.seg || 1, r) : new THREE.BoxGeometry(w, h, d);
  if (m.map && !o.uv) boxUV(g, o.s || .9, o.rot);
  return mesh(g, m, x, y, z);
}
export const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 24, open = false) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), m, x, y, z);
export const ball = (r, m, x = 0, y = 0, z = 0, a = 20, b = 14) => mesh(new THREE.SphereGeometry(r, a, b), m, x, y, z);
export const plane = (w, h, m, x = 0, y = 0, z = 0) => { const o = mesh(new THREE.PlaneGeometry(w, h), m, x, y, z); o.castShadow = false; return o; };
export const tube = (pts, r, m, seg = 24, rs = 8) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), seg, r, rs), m);
export const group = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g; };
/** 動かない部品を材質ごとに1つにまとめて軽くする */
export function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), rm = [];
  (function walk(o) { for (const c of [...o.children]) { if (c.userData.keep) continue; if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material)) { const k = c.material; if (!by.has(k)) by.set(k, []); by.get(k).push(c); rm.push(c); } walk(c); } })(g);
  for (const [m, l] of by) {
    if (l.length < 2) continue;
    const gs = l.map(c => { let q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.applyMatrix4(inv.clone().multiply(c.matrixWorld)); q.morphAttributes = {}; q.clearGroups(); return q; });
    const me = new THREE.Mesh(mergeGeometries(gs), m); me.castShadow = l.some(c => c.castShadow); me.receiveShadow = l.some(c => c.receiveShadow);
    l.forEach(c => c.parent.remove(c)); g.add(me);
  }
  return g;
}
export const keep = o => { o.userData.keep = true; return o; };

/* ---------- えんぴつの線（お絵かきモードで見える） ---------- */
export const lineMat = new THREE.ShaderMaterial({
  uniforms: { uPaint: U.uPaint, uPO: U.uPO }, vertexShader: 'varying vec3 vWP; varying vec3 vGN; void main(){ vWP=(modelMatrix*vec4(position,1.)).xyz; vGN=vec3(0,0,1); vec4 p=viewMatrix*vec4(vWP,1.); p.z+=.004; gl_Position=projectionMatrix*p; }',
  fragmentShader: GL_PAPER + 'void main(){ if(paintK()<.5||pn(vWP.xy*60.+vWP.z*50.)<.2) discard; gl_FragColor=vec4(vec3(.24)+.12*pn(vWP.xy*40.),1.); }'
});
export const lines = [];
export function addLines(root) {
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.noline || !o.material.onBeforeCompile || o.material.isShaderMaterial || o.material.visible === false || o.geometry.attributes.position.count > 40000) return; const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 38), lineMat); l.userData.keep = true; l.layers.mask = o.layers.mask; l.raycast = () => { }; o.add(l); lines.push(l); });
}
/** けんちゃんの絵の一部を、お絵かきモードのときだけ はる  rect=[x0,y0,x1,y1] 絵のピクセル */
const DW = 1536, DH = 1084;
export function sketch(w, h, rect, x = 0, y = 0, z = 0) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, [a, b, c, d] = rect;
  for (let i = 0; i < 4; i++) uv.setXY(i, lerp(a, c, uv.getX(i)) / DW, 1 - lerp(d, b, uv.getY(i)) / DH);
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: T.draw } }, vertexShader: 'varying vec3 vWP; varying vec3 vGN; varying vec2 vUv; void main(){ vUv=uv; vWP=(modelMatrix*vec4(position,1.)).xyz; vGN=vec3(0,0,1); gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.); }', fragmentShader: GL_PAPER + 'uniform sampler2D map; varying vec2 vUv; void main(){ if(paintK()<.5) discard; gl_FragColor=vec4(texture2D(map,vUv).rgb,1.); gl_FragColor=sRGBTransferOETF(gl_FragColor); }' });
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.userData.keep = o.userData.noline = true; o.raycast = () => { }; lines.push(o); return o;
}

/* ---------- 光る輪郭 ---------- */
const olMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uTime: U.uTime, w: { value: .0035 } }, vertexShader: 'attribute vec3 sn; uniform float w; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*sn); p.xyz+=n*w*(.6+-p.z*.9); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float uTime; void main(){ gl_FragColor=vec4(mix(vec3(1.,.82,.25),vec3(1.,.97,.75),.5+.5*sin(uTime*5.)),1.); }' });
let hl = null, hlM = [];
function smoothN(g) {
  if (g.attributes.sn) return; const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
  for (let i = 0; i < p.count; i++) { const q = k(i), a = m.get(q) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(q, a); }
  const s = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const a = m.get(k(i)); s.set(a, i * 3); } g.setAttribute('sn', new THREE.BufferAttribute(s, 3));
}
export function highlight(o) {
  if (hl === o) return; hlM.forEach(m => { m.parent && m.parent.remove(m); }); hlM = []; hl = o; if (!o) return;
  o.traverse(c => { if (c.isMesh && !c.isInstancedMesh && !c.userData.nohl && !c.userData.ol && c.material.visible !== false && !(c.geometry.type === 'PlaneGeometry') && c.geometry.attributes.normal) hlM.push(c); });
  hlM = hlM.map(c => { smoothN(c.geometry); const m = new THREE.Mesh(c.geometry, olMat); m.userData.ol = m.userData.keep = true; m.raycast = () => { }; c.add(m); return m; });
}
