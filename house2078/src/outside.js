// 窓の外：空・街・スカイツリー・天気・花火・ふしぎな のりもの
import { THREE, scene, camera, U, rnd, pick, clamp, lerp, canvasTex, group, box, ball, cyl, tween, ease, later, V3, text, rr } from './core.js';
import { WIN } from './room.js';
export const oscene = new THREE.Scene(); export const out = group(); oscene.add(out);
const C = h => new THREE.Color(h);
const u = { uTop: { value: C(0) }, uHor: { value: C(0) }, uSun: { value: V3(0, 1, 0) }, uSunC: { value: C(0) }, uMoon: { value: V3(0, 1, -1) }, uStar: { value: 1 }, uCloud: { value: .15 }, uMilky: { value: 0 }, uFlash: { value: 0 }, uNight: { value: 1 }, uAmb: { value: C(0) }, uLit: { value: .5 }, uFog: { value: 0 }, uT: U.uTime };
const NO = `float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*9.)*.08;}`;
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const add = m => { m.frustumCulled = false; m.raycast = () => { }; m.userData.noline = true; out.add(m); return m; };
/* 空 */
const sky = add(new THREE.Mesh(new THREE.SphereGeometry(800, 32, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 uTop,uHor,uSun,uSunC,uMoon; uniform float uStar,uCloud,uMilky,uFlash,uT,uNight; varying vec3 d; ${NO}
  void main(){ vec3 r=normalize(d); float h=clamp(r.y,0.,1.); vec3 c=mix(uHor,uTop,pow(h,.55)*1.35>1.?1.:pow(h,.55)*1.35);
   float sd=max(dot(r,uSun),0.); c+=uSunC*(pow(sd,900.)*6.+pow(sd,40.)*.35+pow(sd,6.)*.18);
   vec2 q=vec2(atan(r.x,-r.z),asin(clamp(r.y,-1.,1.)))*90.; vec2 g=floor(q),f=fract(q)-.5; float s=h1(g); if(s>.972){ vec2 o=(vec2(h1(g+3.),h1(g+9.))-.5)*.6; float tw=.65+.35*sin(uT*(1.+s*3.)+s*90.); c+=vec3(.9,.95,1.)*smoothstep(.13*(s-.96)*28.,0.,length(f-o))*uStar*tw*clamp(r.y*7.,0.,1.); }
   if(uMilky>0.){ vec2 m=r.xy/max(.2,-r.z); float b=exp(-pow((m.y-.38-m.x*.5)*5.5,2.)); float w=fbm(m*7.); c+=uMilky*b*(vec3(.22,.28,.6)*w*w*1.1+vec3(.6,.36,.55)*pow(w,5.)*1.3); vec2 q2=m*230.; float s2=h1(floor(q2)); c+=uMilky*b*step(.88,s2)*smoothstep(.45,0.,length(fract(q2)-.5))*1.3; }
   float md=dot(r,uMoon); c+=vec3(1.,.95,.8)*(smoothstep(.99955,.9997,md)*(.8+.35*fbm(r.xy*160.))+pow(max(md,0.),500.)*.25)*uNight;
   vec2 cp=r.xz/(r.y+.13)*.9+vec2(uT*.006,0.); float cl=smoothstep(.75-uCloud*.5,1.05-uCloud*.42,fbm(cp*1.4)*1.25)*smoothstep(.0,.12,r.y); vec3 cc=mix(uHor*1.05+uSunC*.25,vec3(1.),(1.-uNight)*.42*(1.-uCloud*.6)); c=mix(c,cc,cl*.85); c+=uFlash*vec3(.7,.75,1.);
   gl_FragColor=vec4(c,1.); ${END} }` })));
sky.renderOrder = 7;                      // いちばん最後に描く＝窓から見える所だけ計算すればよい
/* ビル（北側の元の構図はそのままに、外階段から見える東側・南東側にも高層街を追加） */
const N = 580, bl = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.ShaderMaterial({
  uniforms: u, vertexShader: 'attribute float sd; varying vec3 lp; varying vec3 n; varying float vs; varying float dst; void main(){ vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); lp=position*s; n=normal; vs=sd; vec4 w=instanceMatrix*vec4(position,1.); dst=length(w.xz); gl_Position=projectionMatrix*modelViewMatrix*w; }',
  fragmentShader: `uniform vec3 uHor,uAmb,uSunC; uniform float uNight,uLit,uFog,uFlash,uT; varying vec3 lp; varying vec3 n; varying float vs,dst; ${NO}
  void main(){ vec2 p=abs(n.x)>.5?lp.zy:lp.xy; vec2 cs=vec2(1.7,1.55); vec2 g=floor(p/cs+vs*50.),f=fract(p/cs+vs*50.); float win=step(.2,f.x)*step(f.x,.82)*step(.28,f.y)*step(f.y,.78)*step(abs(n.y),.5);
   float r=h1(g+vs*91.); float lit=step(1.-uLit*(.45+vs*.75),r)*uNight; vec3 wall=(vs>.8?vec3(.62,.36,.26):vs>.6?vec3(.34,.42,.52):mix(vec3(.34,.33,.33),vec3(.74,.71,.66),fract(vs*7.3)))*(abs(n.x)>.5?.55:n.y>.5?1.15:.95); vec3 c=wall*uAmb; c=mix(c,uHor*.55*uAmb+uHor*.18,win*(1.-uNight)*.75); c=mix(c,vec3(.012,.016,.028),win*uNight*.6);
   vec3 lc=mix(vec3(1.,.72,.36),vec3(.85,.93,1.),step(.72,h1(g.yx+vs*13.))); c+=win*lit*lc*(.5+.9*h1(g+5.)); c+=uFlash*.35*wall; float fg=1.-exp(-dst*(mix(.0007,.0011,uNight)+uFog*.008)); c=mix(c,uHor*(.8+.15*(1.-uNight)),fg*(uNight>.5?.55+uFog*.4:.9)); gl_FragColor=vec4(c,1.); ${END} }` }), N);
add(bl); bl.renderOrder = 5; const beacons = [];
{
  const m = new THREE.Matrix4(), sd = new Float32Array(N); let s = 2078; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let i = 0; const GY = -62;
  const put = (x, z, w, d, top, v) => { m.makeScale(w, top - GY, d); m.setPosition(x, GY, z); bl.setMatrixAt(i, m); sd[i++] = v; if (top > 2) for (const [a, b] of [[-1, 0], [1, 0]]) beacons.push([x + a * w * .46, top + .5, z + d / 2 + b]); };
  // 絵にある 左右2つの大きなビル
  put(-40, -122, 13, 12, 8.6, .62); put(-13.2, -122, 14, 12, 9, .7);
  while (i < 430) {
    const z = -70 - r() ** .8 * 520, x = (r() - .5) * -z * 2.3 - 18; const near = z > -150; let top = -14 - r() * 30 + (r() > .93 ? 18 : 0) + (z < -350 ? 12 : 0); if (near) top = -26 - r() * 22; const w = 7 + r() * 13;
    if (Math.abs(x + 26) < 26 && z > -170 && top > -24) top = -30 - r() * 14;
    put(x, z, w, 7 + r() * 13, top, r());
  }
  // 外階段から見える東側（+X）の2078年高層ビル群
  while (i < N) {
    const x = 68 + r() ** .8 * 480, z = (r() - .5) * x * 1.9 - 35; const near = x < 140;
    let top = -16 - r() * 28 + (r() > .9 ? 20 : 0) + (x > 300 ? 10 : 0); if (near) top = -28 - r() * 20;
    put(x, z, 8 + r() * 14, 8 + r() * 14, top, r());
  }
  bl.geometry.setAttribute('sd', new THREE.InstancedBufferAttribute(sd, 1));
}
const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2).translate(180, -62, -450), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform vec3 uHor,uAmb; uniform float uNight,uFog; varying vec3 w; void main(){ vec3 c=mix(vec3(.3,.33,.3)*uAmb,vec3(.02,.025,.04),uNight); float f=1.-exp(-length(w.xz)*(.002+uFog*.006)); gl_FragColor=vec4(mix(c,uHor*.85,f*(uNight>.5?.6:1.)),1.); ${END} }` })));
ground.renderOrder = 6;
/* 光の点（街あかり・赤いランプ・空とぶ車） */
function points(n, frag, extra = {}) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('col', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(n), 1)); return add(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u, uPx: { value: 1 }, ...extra }, vertexShader: frag, fragmentShader: 'varying vec3 c; varying float o; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c,1.)*smoothstep(.5,.05,d)*o; }' }))); }
export const pxU = [];
const lp = points(1250, 'attribute vec3 col; attribute float a; uniform float uNight,uT,uPx,uFog; varying vec3 c; varying float o; void main(){ c=col; o=uNight*(.55+.45*sin(uT*(.6+a)+a*80.))*(1.-uFog*.6); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=uPx*(1.4+a*1.6); }');
{ const p = lp.geometry.attributes.position, c = lp.geometry.attributes.col, a = lp.geometry.attributes.a; for (let i = 0; i < 1250; i++) { const east = i >= 900; const z = east ? (rnd() - .5) * 700 - 40 : -90 - (rnd() ** .7) * 520; const x = east ? 75 + (rnd() ** .7) * 480 : (rnd() - .5) * -z * 2.2 - 18; p.setXYZ(i, x, -55 + rnd(34) + ((east ? x > 280 : z < -300) ? 10 : 0), z); const k = pick([[1, .75, .4], [1, .86, .6], [.8, .9, 1], [1, .5, .3], [.5, .7, 1]]); c.setXYZ(i, ...k); a.setX(i, rnd()); } }
const bc = points(beacons.length, 'attribute vec3 col; uniform float uT,uPx,uNight; varying vec3 c; varying float o; void main(){ c=vec3(1.,.12,.06); o=uNight*(.35+.65*smoothstep(-.2,.5,sin(uT*2.2))); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=uPx*4.; }');
beacons.forEach((b, i) => bc.geometry.attributes.position.setXYZ(i, ...b));
const CARS = 40, cars = points(CARS, 'attribute vec3 col; attribute float a; uniform float uPx,uNight; varying vec3 c; varying float o; void main(){ c=col; o=.25+.75*uNight; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=uPx*(2.4+a); }');
const cd = [...Array(CARS)].map((_, i) => { const s = i % 2 ? 1 : -1, z = -170 - (i % 5) * 46 - (s > 0 ? 10 : 0); return { s, z, y: -16 + (i % 5) * 7 + rnd(-1, 1), x: rnd(-300, 260), v: rnd(14, 26) * s }; });
cd.forEach((c, i) => { cars.geometry.attributes.col.setXYZ(i, ...(c.s > 0 ? [1, .25, .2] : [.9, .95, 1])); cars.geometry.attributes.a.setX(i, rnd()); });
/* スカイツリー */
export const tower = group(); out.add(tower); tower.position.set(-63.5, -30, -300);
const tU = { ...u, uC1: { value: C(0xffffff) }, uC2: { value: C(0x9a7bff) }, uRain: { value: 0 }, uOn: { value: 1 } };
{
  const H = 82, lat = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 9; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); } g.lineWidth = 6; for (let j = 0; j < 8; j++) { const y = j * 64; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, y); g.lineTo(i * 64 + 64, y + 64); g.moveTo(i * 64 + 64, y); g.lineTo(i * 64, y + 64); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(0, y, w, 7); } }); lat.wrapS = lat.wrapT = THREE.RepeatWrapping;
  const tm = (solid) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: !solid, uniforms: { ...tU, map: { value: lat }, so: { value: solid ? 1 : 0 } }, vertexShader: 'varying vec2 v; varying vec3 p; varying vec3 n; void main(){ v=uv; p=position; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D map; uniform float so,uNight,uRain,uT,uOn,uFog,uFlash; uniform vec3 uC1,uC2,uAmb,uHor; varying vec2 v; varying vec3 p; varying vec3 n; vec3 hsv(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
   void main(){ float a=so>.5?1.:max(texture2D(map,v).a,.3); if(a<.05) discard; float y=p.y/82.; vec3 lc=mix(uC2,uC1,smoothstep(.12,.72,y)); if(uRain>.5) lc=mix(hsv(fract(y*1.3-uT*.25)),vec3(1.),.18); float s=.62+.38*n.x+.15*sin(p.y*3.); vec3 day=vec3(.78,.83,.9)*uAmb*(.6+.4*n.x); vec3 ng=lc*s*(so>.5?1.25:.95)*uOn+vec3(.03,.035,.05); vec3 c=mix(day,ng,uNight)+uFlash*.4; c=mix(c,uHor,(.08+uFog*.45)*(1.-uNight*.7)); gl_FragColor=vec4(c,a); ${END} }` });
  const cylG = (r0, r1, y0, y1, rep, vr) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 16, 6, true).translate(0, (y0 + y1) / 2, 0); const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * rep, a.getY(i) * vr); return g; };
  const L = tm(false), S = tm(true), A = (g, m) => { const o = new THREE.Mesh(g, m); o.raycast = () => { }; o.renderOrder = m === L ? 8 : 4; o.userData.noline = true; tower.add(o); };
  A(cylG(5.2, 3.1, 0, 26, 2, 3), L); A(cylG(3.1, 2.1, 26, 45, 2, 3), L); A(cylG(1.5, 1.2, 0, 45, 1, 1), S); A(cylG(2.1, 1.75, 49, 57, 1, 1), L); A(cylG(1.1, 1.0, 45, 60, 1, 1), S);
  A(cylG(2.2, 4.1, 43.5, 45.4, 1, 1), S); A(cylG(4.1, 3.8, 45.4, 48, 1, 1), S); A(cylG(3.8, 2, 48, 49, 1, 1), S); A(cylG(1.7, 2.9, 56.6, 57.6, 1, 1), S); A(cylG(2.9, 2.5, 57.6, 59.6, 1, 1), S); A(cylG(2.5, 1, 59.6, 60.4, 1, 1), S);
  A(cylG(.95, .8, 60, 71, 1, 2), S); A(cylG(1.15, 1.15, 63, 64, 1, 1), S); A(cylG(1.05, 1.05, 67, 68, 1, 1), S); A(cylG(.5, .25, 71, H, 1, 1), S);
  const gl = canvasTex(64, 128, (g, w, h) => { const l = g.createRadialGradient(32, 64, 2, 32, 64, 32); l.addColorStop(0, 'rgba(255,255,255,.5)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.scale(1, 2); g.translate(0, -32); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gl, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 })); sp.scale.set(34, 110, 1); sp.position.y = 42; sp.raycast = () => { }; tower.add(sp); tower.userData.halo = sp;
}
export const TOWER = [['auto', 'おまかせ'], ['miyabi', 'みやび（むらさき）', 0xffffff, 0x8f62ff], ['iki', 'いき（あお）', 0xe9f6ff, 0x2f8dff], ['nobori', 'のぼり（オレンジ）', 0xfff0d8, 0xff8a2a], ['midori', 'みどり', 0xf0ffe8, 0x35d873], ['sakura', 'さくら', 0xfff4fa, 0xff7fb8], ['red', 'あか', 0xffe8e0, 0xff3b30], ['rainbow', 'にじいろ', 0xffffff, 0xffffff]];
export let towerNow = 'miyabi';
export function setTower(id, force) { let k = id; if (k === 'auto') k = 'miyabi'; const t = TOWER.find(x => x[0] === k) || TOWER[1]; tU.uC1.value.set(t[2]); tU.uC2.value.set(t[3]); tU.uRain.value = k === 'rainbow' ? 1 : 0; tower.userData.halo.material.color.set(t[3]); towerNow = k; }
setTower('miyabi');
/* 天気 */
export let weather = 'clear'; let wK = { rain: 0, snow: 0, cloud: .15, fog: 0 }, wT = { ...wK };
export const WEATHER = [['clear', '☀️', 'はれ'], ['cloud', '☁️', 'くもり'], ['rain', '🌧️', 'あめ'], ['thunder', '⛈️', 'かみなり'], ['snow', '❄️', 'ゆき']];
export function setWeather(w) { weather = w; wT = { clear: { rain: 0, snow: 0, cloud: .15, fog: 0 }, cloud: { rain: 0, snow: 0, cloud: .8, fog: .15 }, rain: { rain: 1, snow: 0, cloud: .95, fog: .5 }, thunder: { rain: 1.3, snow: 0, cloud: 1, fog: .6 }, snow: { rain: 0, snow: 1, cloud: .9, fog: .6 } }[w]; }
const rainM = (() => { const n = 720, g = new THREE.BufferGeometry(), p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = rnd(-6, 7.5), y = rnd(8), z = -(rnd() ** 1.4) * 11 - .5; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); const m = add(new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, k: { value: 0 } }, vertexShader: 'attribute float e; uniform float uT; varying float o; void main(){ vec3 p=position; p.y=mod(p.y-uT*9.,8.)-3.; p.y+=e*(.22+.03*-p.z); p.x+=e*.02; o=.2+.8*e; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float k; uniform vec3 uHor; varying float o; void main(){ gl_FragColor=vec4(uHor*.8+vec3(.42,.47,.55),.55*k*o); }' }))); return m; })();
const snowM = points(920, 'attribute float a; attribute vec3 col; uniform float uT,k; uniform float uPx; varying vec3 c; varying float o; void main(){ vec3 p=position; p.y=mod(p.y-uT*(.35+a*.4),8.)-3.; p.x+=sin(uT*.8+a*30.)*.18; c=vec3(.9,.94,1.); o=k*.85; vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=uPx*clamp(34./max(.4,-q.z)*(.5+a*.6),3.,26.); }', { k: { value: 0 } });
{ const p = snowM.geometry.attributes.position, a = snowM.geometry.attributes.a; for (let i = 0; i < 920; i++) { p.setXYZ(i, rnd(-7, 7.5), rnd(8), -(rnd() ** 1.4) * 12 - .4); a.setX(i, rnd()); } }
/* 花火 */
const FN = 2400, fw = points(FN, 'attribute vec3 col; attribute float a; attribute vec3 vel; attribute float t0; uniform float uT,uPx; varying vec3 c; varying float o; void main(){ float t=uT-t0; float L=1.5+a*1.1; if(t<0.||t>L){ gl_Position=vec4(9.,9.,9.,1.); gl_PointSize=0.; o=0.; c=vec3(0.); return; } float k=(1.-exp(-t*2.4))/2.4; vec3 p=position+vel*k; p.y-=t*t*2.2; c=mix(vec3(1.),col,smoothstep(0.,.18,t)); o=pow(1.-t/L,.7)*(t>L*.55?(.45+.55*step(.5,fract(sin(a*99.+floor(uT*14.))*43.))):1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*(5.5+a*3.); }');
fw.geometry.setAttribute('vel', new THREE.BufferAttribute(new Float32Array(FN * 3), 3)); fw.geometry.setAttribute('t0', new THREE.BufferAttribute(new Float32Array(FN).fill(-99), 1)); let fi = 0;
export const onFire = { pop: () => { } };
let fwLast = -9; export function firework(o = {}) { fwLast = U.uTime.value;
  const g = fw.geometry.attributes, n = 150, x = o.x ?? rnd(-62, 2), y = o.y ?? rnd(16, 40), z = -150, h = Math.random(), c1 = new THREE.Color().setHSL(h, 1, .6), c2 = new THREE.Color().setHSL((h + rnd(.1, .5)) % 1, 1, .62), R = rnd(38, 66), type = o.type || pick(['kiku', 'kiku', 'ring', 'heart', 'star']);
  for (let i = 0; i < n; i++) { const j = fi++ % FN; let v; const a = i / n * 6.283; if (type === 'ring') v = [Math.cos(a) * R, Math.sin(a) * R * .9, Math.sin(a) * 8]; else if (type === 'heart') v = [16 * Math.sin(a) ** 3 * R / 17, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * R / 17, 0]; else if (type === 'star') { const q = a * 5 / 6.283, s = q % 1, k = Math.floor(q), p0 = [Math.sin(k * 2.513), Math.cos(k * 2.513)], p1 = [Math.sin((k + 1) * 2.513), Math.cos((k + 1) * 2.513)]; v = [lerp(p0[0], p1[0], s) * R, lerp(p0[1], p1[1], s) * R, 0]; } else { const p = Math.acos(rnd(-1, 1)), r = R * (i % 3 ? 1 : .55); v = [Math.sin(p) * Math.cos(a * 7) * r, Math.cos(p) * r, Math.sin(p) * Math.sin(a * 7) * r]; } g.position.setXYZ(j, x, y, z); g.vel.setXYZ(j, ...v); const c = i % 3 ? c1 : c2; g.col.setXYZ(j, c.r, c.g, c.b); g.a.setX(j, rnd()); g.t0.setX(j, U.uTime.value); }
  for (const k of ['position', 'vel', 'col', 'a', 't0']) g[k].needsUpdate = true; onFire.pop(x);
}
/* おえかき はなび：かいた絵の 点が、まんなかから とび出して 絵の形で しばらく とまる */
const AN = 2400, af = points(AN, 'attribute vec3 col; attribute float a; attribute vec3 off; uniform float uT,uPx,t0; varying vec3 c; varying float o; void main(){ float t=uT-t0; float L=4.2+a*1.3; if(t<0.||t>L){ gl_Position=vec4(9.,9.,9.,1.); gl_PointSize=0.; o=0.; c=vec3(0.); return; } float k=1.-exp(-t*3.2); float f=max(0.,t-2.6); vec3 p=position+off*(k+f*.05); p.y-=f*f*(3.+a*4.); c=mix(vec3(1.),col,smoothstep(.05,.5,t)); o=(1.-smoothstep(L-1.6,L,t))*(t>2.6?(.5+.5*step(.4,fract(sin(a*99.+floor(uT*13.))*43.))):.85+.15*sin(uT*9.+a*40.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*(6.4+a*3.); }', { t0: { value: -99 } });
af.geometry.setAttribute('off', new THREE.BufferAttribute(new Float32Array(AN * 3), 3)); af.visible = false;
const rk = new THREE.Mesh(new THREE.SphereGeometry(.9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })); add(rk); rk.visible = false;
/** pts=[x, y, r, g, b]（x,y は -1〜1、色は 0〜1）。のぼっていって ひらく */
export async function artFire(pts, x = -8, y = 50, R = 46) {
  rk.visible = true; await tween(1.25, k => { rk.position.set(x + Math.sin(k * 22) * .8, lerp(-42, y, k), -150); rk.scale.setScalar(1.2 - k * .6); fwLast = U.uTime.value; }, ease.out); rk.visible = false;
  const g = af.geometry.attributes, c = new THREE.Color(); for (let i = 0; i < AN; i++) { const p = pts[i]; g.position.setXYZ(i, x, y, -150); if (!p) { g.off.setXYZ(i, 0, 9999, 0); g.col.setXYZ(i, 0, 0, 0); continue; } g.off.setXYZ(i, p[0] * R + rnd(-.25, .25), p[1] * R + rnd(-.25, .25), rnd(-1, 1)); c.setRGB(p[2], p[3], p[4], THREE.SRGBColorSpace); g.col.setXYZ(i, c.r * 1.7, c.g * 1.7, c.b * 1.7); g.a.setX(i, rnd()); }
  for (const k of ['position', 'off', 'col', 'a']) g[k].needsUpdate = true; af.material.uniforms.t0.value = U.uTime.value; af.visible = true; fwLast = U.uTime.value + 2; onFire.pop(x);
}
export const ART_MAX = AN;
let show = 0, showT = 0; export function fireworks(sec) { show = Math.max(show, sec); } export const fwOn = () => show > 0;
/* 流れ星 */
const st = add(new THREE.Mesh(new THREE.PlaneGeometry(46, .7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float k; void main(){ gl_FragColor=vec4(vec3(.85,.93,1.)*pow(v.x,3.)*(1.-abs(v.y-.5)*2.)*k*1.6,1.); }' }))); st.visible = false;
export function shootingStar() { st.visible = true; const x = rnd(-160, -60), y = rnd(75, 105), s = rnd(-.45, -.3); st.rotation.z = s; return tween(1.1, k => { st.position.set(x + k * 150, y + k * 150 * Math.tan(s), -400); st.material.uniforms.k.value = Math.sin(k * Math.PI); }, ease.lin).then(() => { st.visible = false; }); }
/* とぶもの */
const flat = (c, e) => new THREE.MeshBasicMaterial({ color: c });
const makers = {
  ufo() { const g = group(ball(4, flat(0xb9c4cf)).translateY(0), ball(2, flat(0x7ff0d0), 0, 1.2)); g.children[0].scale.y = .26; for (let i = 0; i < 6; i++) g.add(ball(.42, flat([0xff5a5a, 0xffe14d, 0x59d4ff][i % 3]), Math.cos(i) * 3.4, -.35, Math.sin(i) * 3.4, 8, 6)); return g; },
  santa() { const g = group(), k = flat(0x3a1a12); for (let i = 0; i < 3; i++) { const d = group(box(2.6, 1.2, .8, flat(0x7a4a26), 0, 0, 0, { r: .2 }), box(.7, 1.4, .6, flat(0x7a4a26), 1.4, .9, 0, { r: .1 }), ball(.24, flat(i ? 0x201008 : 0xff2020), 2.1, 1.3, 0, 8, 6), box(.1, 1, .8, flat(0xd9b07a), 1.2, 2, 0, { r: 0 })); for (const x of [-1, 1]) d.add(box(.2, 1.3, .5, flat(0x5a3418), x, -1, 0, { r: 0 })); d.position.set(4 + i * 4, i * .25, 0); if (i === 2) d.children[2].material = flat(0xff3030); g.add(d); } g.add(box(4, 1.3, 1.8, flat(0xc0201c), -1.5, -.6, 0, { r: .3 }), box(4.6, .2, 1.6, flat(0xffd24a), -1.3, -1.6, 0, { r: 0 }), ball(1.1, flat(0xd8231e), -.6, .8), ball(.62, flat(0xf2c7a0), -.4, 2), cyl(.05, .6, 1.2, flat(0xd8231e), -.5, 2.9), ball(.5, flat(0xffffff), -.1, 1.6), ball(1.5, flat(0x8d6b3c), -2.8, .8)); return g; },
  airship() { const g = group(ball(6, flat(0xf3f0e6))); g.children[0].scale.set(1.9, .8, .8); const t = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#d8342c'; rr(c, 0, 0, w, h, 20); c.fill(); text(c, 'けんちゃん がんばれ！', w / 2, h / 2 + 4, 44, '#fff', { max: 480 }); }); g.add(new THREE.Mesh(new THREE.PlaneGeometry(15, 2.8), new THREE.MeshBasicMaterial({ map: t })), box(3.6, 1, 1.2, flat(0x55606b), 0, -5.2, 0, { r: .3 }), box(2.4, 3.2, .3, flat(0xd8342c), -10.6, 0, 0, { r: .1 })); g.children[1].position.z = 5; return g; },
  koi() { const g = group(cyl(.18, .18, 30, flat(0xd9d9d9), 0, -6)); [0x2a2f38, 0xd6382e, 0x2f77c9].forEach((c, i) => { const t = canvasTex(256, 96, (q, w, h) => { q.fillStyle = '#' + new THREE.Color(c).getHexString(); q.beginPath(); q.moveTo(0, 8); q.lineTo(200, 14); q.lineTo(256, 0); q.lineTo(232, 48); q.lineTo(256, 96); q.lineTo(200, 82); q.lineTo(0, 88); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc(34, 44, 16, 0, 7); q.fill(); q.fillStyle = '#111'; q.beginPath(); q.arc(34, 44, 8, 0, 7); q.fill(); q.strokeStyle = '#ffffffb0'; q.lineWidth = 5; for (let a = 0; a < 7; a++)for (let b = 0; b < 3; b++) { q.beginPath(); q.arc(74 + a * 20, 24 + b * 24, 11, -1.4, 1.4); q.stroke(); } }); const s = 10 - i * 2.2, m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .36, 14, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide })); m.position.set(s / 2 + .3, 7 - i * 3.8, 0); m.userData.koi = true; g.add(m); }); return g; },
  cat() { const k = flat(0x1a1a20), g = group(ball(.075, k), ball(.05, k, .085, .06)); g.children[0].scale.set(1.25, 1, .8); for (const s of [-1, 1]) { const e = mk(new THREE.ConeGeometry(.018, .035, 4), k, .085 + s * .028, .112, 0); g.add(e, ball(.0085, flat(0xffe65a), .085 + s * .018, .066, .045, 8, 6)); } g.add(mk(new THREE.TorusGeometry(.05, .009, 6, 12, 3), k, -.1, .03, 0)); return g; }
};
function mk(g, m, x, y, z) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; }
const fly = {};
export function getFly(id) { if (!fly[id]) { const g = fly[id] = makers[id](); g.traverse(o => { o.userData.noline = true; o.raycast = () => { }; }); g.visible = false; (id === 'cat' ? scene : out).add(g); } return fly[id]; }
export function pass(id, sec, y = 22, z = -140) { const g = getFly(id); g.visible = true; return tween(sec, k => { g.position.set(lerp(-125, 85, k), y + Math.sin(k * 14) * (id === 'ufo' ? 4 : 1.2) + (id === 'ufo' ? Math.sin(k * 40) * .6 : 0), z); if (id === 'ufo') g.rotation.y = k * 40; }, ease.lin).then(() => { g.visible = false; }); }
/* 時刻 → 空の色 */
const P = { night: [0x050a1c, 0x14203f], dawn: [0x24356e, 0xf08a5a], day: [0x1f74dc, 0xa9d8fa], dusk: [0x3a2f6e, 0xff7a3c] }; for (const k in P) P[k] = P[k].map(C);
export const sun = { day: 0, dusk: 0, alt: -1, dir: V3(0, 1, -1), col: C(0xffffff) };
export function setTime(min, month) {
  const s = Math.cos((month - 6.3) / 12 * 6.283), rise = 345 - s * 75, set = 1070 + s * 70, m = min % 1440, k = (m - rise) / (set - rise);
  const alt = k >= 0 && k <= 1 ? Math.sin(k * Math.PI) * 58 : -Math.sin(clamp(k < 0 ? -k : k - 1, 0, .5) * Math.PI) * 58; sun.alt = alt; const am = m < 720 && m > 60;
  const day = clamp((alt + 1) / 14, 0, 1), tw = clamp(1 - Math.abs(alt + 1) / 11, 0, 1), W = clamp((wK.cloud - .3) * 1.3, 0, .85), d = am ? P.dawn : P.dusk;
  for (const i of [0, 1]) { const c = u[i ? 'uHor' : 'uTop'].value; c.copy(P.night[i]).lerp(P.day[i], day).lerp(d[i], tw * (i ? .85 : .6)); const g = c.r * .3 + c.g * .5 + c.b * .2; c.lerp(C(0).setRGB(g * .95, g, g * 1.06), W * (1 - tw * .5)); if (!i) c.multiplyScalar(1 - W * .25); }
  const az = lerp(-.52, .3, clamp(k, -.1, 1.1)), a = alt / 57.3; sun.dir.set(Math.sin(az) * Math.cos(a), Math.sin(a), -Math.cos(az) * Math.cos(a)); u.uSun.value.copy(sun.dir); u.uSunC.value.set(am ? 0xffc890 : 0xffa860).lerp(C(0xfff4dc), day).multiplyScalar(clamp((alt + 6) / 8, 0, 1) * (1 - W)); sun.col.copy(u.uSunC.value);
  const mk = ((m + 1440 - 1080) % 1440) / 720; u.uMoon.value.set(Math.sin(lerp(-.62, .62, mk)) * .9, .12 + Math.sin(clamp(mk, 0, 1) * Math.PI) * .75, -1).normalize();
  sun.day = day; sun.dusk = tw; u.uNight.value = clamp(1 - (alt + 3) / 8, 0, 1) * (1 - 0); u.uStar.value = clamp(-(alt + 5) / 8, 0, 1) * (1 - W); u.uAmb.value.copy(u.uHor.value).lerp(C(0xffffff), .45).multiplyScalar(.06 + day * .95 + tw * .25); u.uLit.value = m < 330 || m >= 1380 ? .5 : m > 1020 ? .72 : .45; lampFade(u.uNight.value);
}
let lampFade = () => { }; export const setLampFade = f => { lampFade = f; };
export const setMilky = v => { u.uMilky.value = v; };
let fl = 0, thT = 6; export const onThunder = { hit: () => { } };
export function lightning() { fl = 1; onThunder.hit(); }
export const flashNow = () => u.uFlash.value;
export function updateOut(dt, px, t) {
  for (const k in wK) wK[k] += (wT[k] - wK[k]) * Math.min(1, dt * .9); u.uCloud.value = wK.cloud; u.uFog.value = wK.fog;
  rainM.visible = wK.rain > .02; rainM.material.uniforms.k.value = wK.rain; snowM.visible = wK.snow > .02; snowM.material.uniforms.k.value = wK.snow;
  fw.visible = U.uTime.value - fwLast < 4; if (af.visible && U.uTime.value - af.material.uniforms.t0.value > 6) af.visible = false;
  if (!groundMode) {
    const cp = cars.geometry.attributes.position; cd.forEach((c, i) => { c.x += c.v * dt; if (c.x > 260) c.x = -300; if (c.x < -300) c.x = 260; cp.setXYZ(i, c.x, c.y, c.z); }); cp.needsUpdate = true;
    tower.userData.halo.material.opacity = .42 * u.uNight.value * (1 - wK.fog * .3);
  }
  if (show > 0) { show -= dt; showT -= dt; if (showT <= 0) { showT = rnd(.25, .9); firework(); if (Math.random() < .3) firework(); } }
  if (weather === 'thunder' && (thT -= dt) < 0) { thT = rnd(7, 17); lightning(); }
  fl = Math.max(0, fl - dt * 1.9); u.uFlash.value = fl > 0 ? (fl > .85 || (fl > .5 && fl < .65) ? .9 : fl * .22) : 0;
  if (fly.koi && fly.koi.visible) fly.koi.traverse(o => { if (o.userData.koi) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * .9 - t * 4) * .5 * (p.getX(i) + 5) / 6); p.needsUpdate = true; } });
}

/* ---------- 窓の外を 小さな絵にして貼る ----------
   外の景色は 1秒に数回だけ 描き直し、部屋からは その絵を見る。見る向きから計算するので、歩いても ずれない。 */
const RT = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType }); const ocam = new THREE.PerspectiveCamera(60, 1, .4, 900); const rect = { value: new THREE.Vector4(-1, -1, 1, 1) };
export const pane = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w + .04, WIN.h + .04), new THREE.ShaderMaterial({ uniforms: { map: { value: RT.texture }, rect }, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `uniform sampler2D map; uniform vec4 rect; varying vec3 w; void main(){ vec3 d=w-cameraPosition; vec2 t=d.xy/max(.001,-d.z); vec2 u=(t-rect.xy)/(rect.zw-rect.xy); gl_FragColor=vec4(texture2D(map,clamp(u,.002,.998)).rgb,1.); ${END} }` })); pane.position.set(WIN.x, WIN.y, -.095); pane.raycast = () => { }; pane.userData.noline = pane.userData.keep = true; pane.renderOrder = 3; scene.add(pane);
let nextW = 0; const wb = new THREE.Box3(V3(WIN.x - WIN.w / 2, WIN.y - WIN.h / 2, -.1), V3(WIN.x + WIN.w / 2, WIN.y + WIN.h / 2, .05)), fr = new THREE.Frustum(), pm = new THREE.Matrix4();
export function drawWindow(rd, t, setPx) {
  const p = camera.position; if (p.z < .12) return; fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!fr.intersectsBox(wb)) return;
  const c = v => clamp(v, -2.4, 2.4), a = [c((wb.min.x - p.x) / p.z), c((wb.min.y - p.y) / p.z), c((wb.max.x - p.x) / p.z), c((wb.max.y - p.y) / p.z)], r = rect.value; const inside = a[0] >= r.x && a[1] >= r.y && a[2] <= r.z && a[3] <= r.w && (r.z - r.x) < (a[2] - a[0]) * 2.4; if (t < nextW && inside) return;
  nextW = t + (show > 0 || wK.rain > .1 || wK.snow > .1 || fl > 0 || U.uTime.value - fwLast < 4 ? .066 : .16); const mx = (a[2] - a[0]) * .22, my = (a[3] - a[1]) * .22; r.set(a[0] - mx, a[1] - my, a[2] + mx, a[3] + my); const n = ocam.near; ocam.projectionMatrix.makePerspective(r.x * n, r.z * n, r.w * n, r.y * n, n, ocam.far); ocam.projectionMatrixInverse.copy(ocam.projectionMatrix).invert(); ocam.position.set(WIN.x, 1.25, .05); setPx(512 / (r.w - r.y) * 1.155 / 760); rd.setRenderTarget(RT); rd.render(oscene, ocam); rd.setRenderTarget(null);
}
export function setPx(px) { for (const p of [lp, bc, cars, snowM, fw, af]) p.material.uniforms.uPx.value = px; }
/* 1F地上モード切替（274F高層ビル群・-62m地面を隠して空・星・雨雪・花火だけ残す）＆階段降下時の高度演出 */
const highCity = [bl, ground, lp, bc, cars, tower];
let groundMode = false;
export function setGroundMode(on) {
  groundMode = !!on;
  for (const o of highCity) o.visible = !groundMode;
  rainM.position.set(0, 0, groundMode ? 12 : 0);
  snowM.position.set(0, 0, groundMode ? 12 : 0);
  if (groundMode) setAltOffset(0);
}
export function setAltOffset(dy) {
  if (groundMode) return;
  for (const o of [bl, ground, lp, bc, cars]) o.position.y = dy;
  tower.position.y = -30 + dy * .75;
}
