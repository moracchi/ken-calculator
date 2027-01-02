// はじまり：描画・操作・まいフレーム
import { THREE, scene, camera, U, loading, runJobs, save, store, count, clamp, lerp, rnd, tween, ease, wait, later, addLines, setLines, olMat, V3 } from './core.js';
import * as RM from './room.js'; import * as O from './outside.js'; import * as I from './items.js'; import * as F from './furniture.js'; import * as A from './act.js'; import * as GM from './game.js'; import * as NW from './news.js'; import * as UI from './ui.js'; import * as SND from './audio.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'; import { updateFx } from './fxs.js';
const { P, H, inp, items } = A, { $, api, toast } = UI, { S } = GM;
/* ---------- 描画 ---------- */
const cv = $('#c'); const rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = 1.06; rd.info.autoReset = false;
const mouse0 = matchMedia('(hover:hover) and (pointer:fine)').matches;
const oldPad = !mouse0 && (navigator.hardwareConcurrency || 4) <= 4;
let dpr = 1, want = 0; const devD = window.devicePixelRatio || 1; const mirrors = [];
function size() { rd.setPixelRatio(dpr); rd.setSize(innerWidth, innerHeight, false); }
api.quality = () => { const q = save.set.q; want = Math.min(devD, { 0: .75, 1: 1, 2: 1.65 }[q] || (mouse0 ? 1 : oldPad ? .95 : 1.15)); fa = 14; fn = 0; mirVis(); };
/** かるい画質では鏡をけす。ただし 試着室の大きな鏡（always）は きがえの主役なので いつもうつす */
const mirVis = () => mirrors.forEach(m => m.visible = save.set.q !== '0' || m.userData.always);
/* 重いときだけ 画質を1段ずつ下げる。古いiPadでも素早く追従して60fps寄りに保つ */
let fa = 14, fn = 0; function adapt(ms) { if (save.set.q !== 'auto' || ms > 120) return; fa = lerp(fa, ms, .05); if (++fn < 60) return; fn = 0; if (fa > 21 && dpr > .58) { want = Math.max(.58, dpr * .84); fa = 16; } }
addEventListener('resize', () => { want = want || dpr; rz = 1; }); let rz = 1;
/* ---------- かがみ ---------- */
/** 鏡をつくる。o.color=鏡面の色（明るいほど くっきり）、o.always=かるい画質でもけさない、o.zone=その空間にいる間は毎フレーム描く */
const tv2 = V3(0, 0, 0); let frameNo = 0;
function mkMirror(w, h, x, y, z, ry, par, px, o = {}) {
  const m = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: px, textureHeight: Math.round(px * h / w), clipBias: .003, color: o.color ?? 0x9a9a9a, multisample: 0 });
  m.position.set(x, y, z); m.rotation.y = ry; m.getReflectionCamera(camera).layers.enable(1); m.raycast = () => { };
  Object.assign(m.userData, { noline: true, keep: true, nohl: true, always: !!o.always });
  const f = m.onBeforeRender; let n = 0, seen = -9;
  m.onBeforeRender = (r, s, c) => {
    if (c !== camera) return;
    const fresh = frameNo - seen > 1; seen = frameNo;        // 見えはじめた 最初のフレームは かならず描く（古い映像を出さない）
    const fitEvery = (oldPad || dpr < .9 || save.set.q === '0') ? 2 : 1;
    const every = o.zone && RM.zoneAt(camera.position.x, camera.position.z) === o.zone ? fitEvery : camera.position.distanceTo(m.getWorldPosition(tv2)) > 2.6 ? 45 : 4;
    if (!fresh && n++ % every) return;
    olMat.visible = false; f.call(m, r, s, c); olMat.visible = true;
  };
  par.add(m); mirrors.push(m); return m;
}
/* ---------- ボタン ---------- */
const B = [$('#a1'), $('#a2'), $('#a3')]; let sig = '';
function acts() {
  const h = H.held; if (h) { const it = h.it, pl = { l: 'おく', f: () => { if (!A.place(H.target)) { toast('🤚', 'ここには おけないよ', 'つくえや ゆかを 見てね', { ms: 1200 }); } } }; const no = { l: 'やめる', f: A.cancelHold }; if (it.block) return [pl, { l: 'いろ', f: GM.blockUI }, { l: 'しまう', f: it.use3 }]; if (it.wallfix) return [pl, null, no]; return [pl, it.heldUse ? { l: it.heldL, f: it.heldUse } : null, it.use3 ? { l: it.use3L, f: it.use3 } : { l: 'なげる', f: A.toss }]; }
  const it = H.focus; if (!it) return []; const hd = it.hold && !it.furn && !it.wallfix ? { l: it.holdL || 'もつ', f: () => A.hold(it) } : null; if (!it.use) return [hd]; return [{ l: it.useL || 'さわる', f: () => it.use() }, it.use2 && it.can2() ? { l: it.use2L, f: it.use2 } : hd];
}
let lkv = null; function drawActs() { if (lkv !== P.lock) { lkv = P.lock; document.body.classList.toggle('lock', !!lkv); } const a = P.lock || P.ui ? [] : acts(), s = a.map(x => x ? x.l : '').join('|'); if (s === sig) return; sig = s; B.forEach((b, i) => { b.classList.toggle('on', !!a[i]); if (a[i]) { b.textContent = a[i].l; b.style.fontSize = a[i].l.length > 5 ? '17px' : ''; } }); const kb = ['クリック / E', '右クリック / F', 'G']; $('#keys').innerHTML = a.some(Boolean) ? a.map((x, i) => x ? `<kbd>${kb[i]}</kbd>${x.l}` : '').filter(Boolean).join('<br>') : '<kbd>W A S D</kbd>あるく　<kbd>マウス</kbd>見る　<kbd>Space</kbd>ぴょん　<kbd>C</kbd>しゃがむ'; }
const press = i => { if (P.lock || P.ui) return; const a = acts()[i]; if (a) { a.f(); sig = '?'; } }; const btn = (b, f) => { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SND.unlock(); f(); }); b.addEventListener('click', e => { if (!e.detail) f(); }); }; B.forEach((b, i) => btn(b, () => press(i)));     // 歩きながらでも押せるように、指がふれた時に反応する
H.onFocus = it => { const t = $('#tag'); t.classList.toggle('on', !!it); $('#ret').classList.toggle('on', !!it); if (it) t.textContent = it.name; };
function primary(it) { A.setFocus(it); sig = '?'; const h = H.held; if (h) { if (it.use) it.use(); return; } if (it.use) it.use(); else if (it.hold) A.hold(it); }
function tap(cx, cy) {
  if (S.bunk && !P.ui) return S.bunk(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2);
  if (P.lock || P.ui) return; const x = cx / innerWidth * 2 - 1, y = 1 - cy / innerHeight * 2, a = A.aim(x, y); const h = H.held;
  if (h) { if (a && a.it.use && !a.it.hold && a.d < 2.8) return a.it.use(); const s = A.spot(x, y, h.it); if (s) { if (s.p.distanceTo(camera.position) > 3.6) return A.goTo(s.p, 1.3, () => A.place(s)); A.place(s); } else SND.jingle('bad', { v: .5 }); return; }
  if (!a) return false; if (H.guard && S.busy && !a.it.furn && a.it.hold && !a.it.use) return true; const r = (a.it.reach || 3.15) * Math.max(.7, P.size); if (a.d > r) { SND.sfx('pick', { v: .6 }); A.goTo(a.p, 1.25, () => { if (!P.ui && !P.lock) primary(a.it); }); } else primary(a.it); return true;
}
/* ---------- タッチとマウス ---------- */
const lk = $('#look'), stick = $('#stick'), nub = $('#stick i'); const pt = new Map(); let mouse = matchMedia('(hover:hover) and (pointer:fine)').matches; document.body.classList.toggle('pc', mouse); let sx = 0, sy = 0;
const turn = (dx, dy, k) => { A.freeLook(); P.yaw -= dx * k * save.set.look; P.pitch = clamp(P.pitch - dy * k * save.set.look, -1.35, 1.35); }; const locked = () => document.pointerLockElement === lk;
/* マウスを つかまえていない時は、カーソルの下の物を 光らせる */
function cursor(e) { const on = mouse && !locked(); H.cur = on ? [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2] : [0, 0]; const t = $('#tag').style; t.left = on ? clamp(e.clientX, 90, innerWidth - 90) + 'px' : ''; t.top = on ? (e.clientY > innerHeight - 90 ? e.clientY - 58 : e.clientY + 26) + 'px' : ''; $('#ret').style.visibility = on ? 'hidden' : ''; } document.addEventListener('pointerlockchange', () => { H.cur = [0, 0]; $('#tag').style.cssText = ''; $('#ret').style.visibility = ''; });
lk.addEventListener('pointerdown', e => {
  e.preventDefault(); SND.unlock(); const ms = e.pointerType === 'mouse'; if (ms !== mouse) { mouse = ms; document.body.classList.toggle('pc', ms); } if (ms && locked()) { press(e.button === 2 ? 1 : 0); return; } if (ms && e.button === 2) { press(1); return; } try { lk.setPointerCapture(e.pointerId); } catch (x) { }
  const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, mv: 0, ms }; const r = stick.getBoundingClientRect(), near = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * .95; if (!ms && near && ![...pt.values()].some(q => q.j) && !P.lock) { p.j = 1; sx = r.left + r.width / 2; sy = r.top + r.height / 2; joy(p); } pt.set(e.pointerId, p);
});
function joy(p) { const R = stick.offsetWidth * .42; let dx = p.x - sx, dy = p.y - sy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } nub.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.max(0, d / R - .15) / .85, k = d ? Math.min(1, m) / Math.max(d, 1e-3) : 0; inp.jx = (p.x - sx) * k; inp.jy = (p.y - sy) * k; inp.run = d > R * 1.75; }
lk.addEventListener('pointermove', e => { if (locked()) return; const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.mv = Math.max(p.mv, Math.hypot(p.x - p.x0, p.y - p.y0)); if (p.j) return joy(p); if (P.lock && !S.view || P.ui) return; if (S.view) { S.look.y = clamp(S.look.y + dx * .0016, -.62, .62); S.look.p = clamp(S.look.p + dy * .0016, -.35, .55); return; } if (p.mv > (p.ms ? 5 : 10)) turn(dx, dy, .0052); });
const up = e => { const p = pt.get(e.pointerId); if (!p) return; pt.delete(e.pointerId); if (p.j) { inp.jx = inp.jy = 0; inp.run = false; nub.style.transform = ''; } if (e.type !== 'pointercancel' && !p.j && p.mv < (p.ms ? 8 : 16) && e.timeStamp - p.t < 1500) { const r = tap(p.x, p.y); if (r === false && p.ms && !P.ui && !P.lock) { try { const q = lk.requestPointerLock(); q && q.catch && q.catch(() => { }); } catch (x) { } } } }; lk.addEventListener('pointerup', up); lk.addEventListener('pointercancel', up);
document.addEventListener('mousemove', e => { cursor(e); if (locked() && !P.lock && !P.ui) turn(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), .0024); }); addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') e.preventDefault(); });
addEventListener('keydown', e => { if (P.ui || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || !playing) return; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; SND.unlock(); inp.k[e.code] = 1; if (e.code === 'KeyE') press(0); if (e.code === 'KeyF') press(1); if (e.code === 'KeyG') press(2); if (e.code === 'Space') A.jump(); if (e.code === 'KeyC') crouch(); }); addEventListener('keyup', e => { delete inp.k[e.code]; }); addEventListener('blur', () => { inp.k = {}; });
for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ev, e => e.preventDefault(), { passive: false }); document.addEventListener('touchmove', e => { if (!e.target.closest('.body,.tabs,.lcd,.sec,input,textarea')) e.preventDefault(); }, { passive: false });
const crouch = () => { P.crouch = !P.crouch; $('#mC').classList.toggle('on', P.crouch); $('#mC').textContent = P.crouch ? 'たつ' : 'しゃがむ'; }; btn($('#mJ'), () => A.jump()); btn($('#mC'), crouch);
$('#bBook').onclick = () => { if (!P.lock) { SND.sfx('page'); UI.book(); } }; $('#bSet').onclick = () => { if (!P.lock) UI.settings(); };
/* ---------- まいフレーム ---------- */
let playing = false, T0 = performance.now(), t = 0, still = 0; export function frame(now) {
  requestAnimationFrame(frame); const ms = now - T0; if (ms < 11.5) return; T0 = now; if (document.hidden) return; step(Math.min(.08, ms / 1000)); if (playing) adapt(ms);
}
export function step(dt) {
  if (rz || (want && want !== dpr)) { rz = 0; dpr = want || dpr; size(); }
  frameNo++;
  t += dt; U.uTime.value = t; runJobs(dt); A.movePlayer(dt, t); A.applyCam(t); if (S.view && S.look) { camera.rotation.y += S.look.y; camera.rotation.x += S.look.p; camera.updateMatrixWorld(); } if (playing) { A.updateAct(dt, t); GM.tick(dt, t); NW.tick(dt, t); drawActs(); } else GM.applyLight(dt, t); const H0 = rd.domElement.height; updateFx(dt, H0 * .9); O.updateOut(dt, 1, t);
  const z = camera.position.z, x = camera.position.x, cz = RM.zoneAt(x, z);
  const isF1 = RM.floorState.fl === 1, isMidStair = !isF1 && RM.floorState.stairFl < 274;
  if (isF1) {
    RM.room.visible = RM.toilet.visible = RM.hall.visible = RM.ext.visible = RM.fit.visible = RM.bath.visible = false;
    RM.floor1.visible = true; RM.elevCab.visible = true;
    rd.info.reset();
    O.setPx(H0 / 760); O.pane.visible = false; rd.autoClear = false; rd.clear(); rd.render(O.oscene, camera); rd.clearDepth(); rd.render(scene, camera); rd.autoClear = true;
  } else if (isMidStair) {
    RM.room.visible = RM.toilet.visible = RM.hall.visible = RM.fit.visible = RM.bath.visible = RM.elevCab.visible = RM.floor1.visible = false;
    RM.ext.visible = true;
    rd.info.reset();
    O.setPx(H0 / 760); O.pane.visible = false; rd.autoClear = false; rd.clear(); rd.render(O.oscene, camera); rd.clearDepth(); rd.render(scene, camera); rd.autoClear = true;
  } else {
    const inWC = cz === 'wc', inExt = cz === 'ext', inHall = cz === 'hall', inFit = cz === 'fit', inBath = cz === 'bath';
    RM.room.visible = true; RM.floor1.visible = false;
    RM.toilet.visible = inWC || (RM.door.rotation.y > .01 && !S.view);
    RM.hall.visible = inHall || inExt || (RM.exitDoor.rotation.y > .01 && !S.view);
    RM.elevCab.visible = RM.hall.visible;
    RM.ext.visible = inExt || inHall;
    RM.fit.visible = inFit || RM.fitCurtain.scale.z < .98;
    RM.bath.visible = inBath || Math.abs(RM.bathDoor.position.z - RM.BATH_D.z) > .01;
    rd.info.reset();
    const near = (S.view && z < .5) || (cz === 'room' && z < RM.C.z0 + .22) || inExt || inHall;
    if (near) { O.setPx(H0 / 760); O.pane.visible = false; rd.autoClear = false; rd.clear(); rd.render(O.oscene, camera); rd.clearDepth(); rd.render(scene, camera); rd.autoClear = true; } else { O.pane.visible = cz === 'room'; if (U.uPaint.value > 50 || U.uPaint.value > -.5) O.drawWindow(rd, t, O.setPx); rd.render(scene, camera); }
  }
  SND.tickAudio(dt);
}
const tv = V3(0, 0, 0);
/* ---------- はじまり ---------- */
async function boot() {
  const mSm = oldPad ? 160 : 200, mFit = oldPad ? 280 : 360;
  await Promise.all(loading); api.quality(); const [mx, my, mz, mw, mh] = F.wc.mhole; mkMirror(mw, mh, mx, my, mz, Math.PI / 2, RM.toilet, mSm); const [fx, fy, fz, fw, fh] = F.fitRoom.mhole; mkMirror(fw, fh, fx, fy, fz, -Math.PI / 2, RM.fit, mFit, { color: 0xc8c8c8, always: true, zone: 'fit' }); const [vx, vy, vz, vw, vh] = F.vanity.mhole; mkMirror(vw, vh, vx, vy, vz, -Math.PI / 2, scene, mSm, { color: 0xb8b8b8 }); mirVis();
  GM.setup(); NW.setup(); scene.updateMatrixWorld(true); addLines(scene); U.uPaint.value = -1; U.uPO.value.set(0, 1.2, 0); setLines(false); setLines(true); step(.016); GM.skyNow(); step(.016); const go = $('#go'); go.disabled = false; go.textContent = '絵の 中に はいる'; requestAnimationFrame(frame); go.onclick = enter; SND.prep(); window.__H = { step, A, GM, UI, O, I, F, RM, SND, U, save, rd, camera, scene, THREE };
}
async function enter() {
  $('#go').onclick = null; try { SND.unlock(); SND.loadVoice(); } catch (e) { console.error(e); } save.visits++; store(); const ti = $('#title'), sh = $('#sheet'), r = sh.getBoundingClientRect(); ti.style.setProperty('--zs', Math.max(innerWidth / r.width, innerHeight / r.height) * 1.12); ti.classList.add('in'); SND.sfx('page'); SND.sfx('whoosh', { at: .5 }); await wait(1.55); ti.style.transition = 'opacity .5s'; ti.style.opacity = 0; SND.sfx('crayon'); await wait(.7); ti.remove(); SND.say(save.visits > 1 ? 'back' : 'welcome', 2); await wait(save.visits > 1 ? .1 : .5); SND.jingle('magic'); SND.sfx('crayon', { at: .3, rate: .8 }); await tween(save.visits > 1 ? 2.2 : 3.4, k => { U.uPaint.value = -.3 + k * 7.7; }, k => k * k * .6 + k * .4); U.uPaint.value = 99; setLines(false); playing = true; $('#hud').classList.remove('off'); sig = '?'; SND.sfx('leverOn', { v: .4, pos: V3(0, 1.8, 0) });
  const d = new Date(); if (d.getMonth() === 0 && d.getDate() < 4) { later(2.5, () => { SND.say('newyear', 2); toast('🎍', 'あけまして おめでとう！', `${d.getFullYear()}年も いっぱい あそぼう`, { gold: 1 }); UI.confetti(90); }); }
  NW.hello(); if (save.visits < 3) { const L = mouse ? [['🖱️', 'クリックすると マウスで 見まわせる', 'W A S D で あるく'], ['✨', '光った 物に さわってみよう']] : [['🕹️', '左の まるで あるく', '右がわを なぞると 見まわせる'], ['👆', 'さわりたい 物を タップ！', '光ったら さわれる しるし']]; L.forEach(([a, b, c], i) => later(1.2 + i * 4.4, () => toast(a, b, c, { ms: 4200 }))); }
}
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); toast('🔄', 'もういちど ひらきなおすね'); setTimeout(() => location.reload(), 1500); });
boot().catch(e => { console.error(e); $('#go').textContent = 'うまく ひらけませんでした（' + e.message + '）'; });
