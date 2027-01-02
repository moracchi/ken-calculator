// しかけ ぜんぶ
import { THREE, scene, camera, U, LU, setLines, save, store, count, clamp, lerp, rnd, pick, shuffle, later, cancel, tween, ease, wait, V3, M, mat, rawMat, glow, box, cyl, ball, plane, mesh, group, bake, keep, canvasTex, text, rr, lines, FONT, T as TX } from './core.js';
import * as RM from './room.js'; import * as O from './outside.js'; import * as I from './items.js'; import * as F from './furniture.js'; import * as JCT from './jct.js';
import { P, H, G, items, reg, unreg, hold, place, toss, cancelHold, launch, bodies, camTo, camOver, goTo, slideTo, aim, spot, unstick, standY, EYE, visible, ringM } from './act.js';
import { sfx, jingle, say, chirp, setBgm, party, ambient, setSpace, voiceHook } from './audio.js';
import { burst, glyphs, sparkle } from './fxs.js';
import * as UI from './ui.js'; import * as DT from './data.js'; import { toast, big, api, $ } from './ui.js';
const wp = o => o.getWorldPosition(V3(0, 0, 0)); const { DRINKS, HATS, TOPS, BATHS } = DT;
/* ================= きろく ================= */
function dot() { const b = $('#bBook'); b.dataset.n = (+b.dataset.n || 0) + 1; }
export function checkAch() { for (const [k, ic, n, s, f] of DT.ACH) if (!save.ach[k] && f(save)) { save.ach[k] = 1; store(); dot(); jingle('ach'); toast(ic, `しょうごう「${n}」`, s, { gold: 1 }); return later(1.5, checkAch); } if (!save.cnt.comp && UI.total().every(([a, b]) => a >= b)) { count('comp'); UI.confetti(160); say('comp', 2); later(1, checkAch); } }
export function got(k, src) { const nw = !save.got[k]; save.got[k] = (save.got[k] || 0) + 1; store(); const num = /^n\d$/.test(k), d = num ? ['🔟', `数字の カケラ「${k[1]}」`, DT.NUMS[+k[1]]] : DT.RARE[k]; if (nw) { dot(); jingle(num ? 'num' : 'rare'); toast(num ? `<span style="color:#d79a10">${k[1]}</span>` : d[0], d[1] + '！', src || (d[3] === 1 ? 'きがえに ふえたよ' : 'たからものだなに かざったよ'), { gold: !num }); if (num && [...'0123456789'].every(n => save.got['n' + n])) { say('num10', 2); UI.confetti(120); O.fireworks(8); } else if (num) say('num', 1); else say(d[3] === 1 || Math.random() < .5 ? 'rare' : pick(['find2', 'find3']), 1); fillShelf(); } else { jingle('get'); toast(d[0], d[1], `${save.got[k]}こめ！`); } later(1.6, checkAch); return nw; }
export function gotRare() { const un = Object.keys(DT.RARE).filter(k => DT.RARE[k][3] !== 2 && !save.got[k]); got(un.length && Math.random() < .85 ? pick(un) : pick(Object.keys(DT.RARE).filter(k => DT.RARE[k][3] !== 2))); }
export function secretOn(k) { const nw = !save.secret[k]; save.secret[k] = 1; store(); if (nw) { dot(); jingle('secret'); toast('🤫', `ひみつ「${DT.SECRETS[k][0]}」`, 'ずかんに のったよ', { gold: 1 }); later(2, checkAch); } return nw; }
export function evOn(k, voice, pri = 1) { const nw = !save.ev[k]; save.ev[k] = (save.ev[k] || 0) + 1; store(); toast(DT.EVENTS[k][0], DT.EVENTS[k][1], nw ? 'はじめて 見た！' : ''); if (nw) dot(); if (voice) say(voice, pri); later(2.5, checkAch); }
/* ひみつの じゅんばん */
const seq = []; const COMBO = { planet: ['off', 'clock', 'win'], orch: ['fuku', 'den', 'hon', 'copy'], ame: ['kuku', 'ju', 'calc'], dance: ['mug', 'alarm', 'mido'], disco: ['off', 'mug', 'pc'] };
function act(k) { seq.push(k); if (seq.length > 6) seq.shift(); for (const c in COMBO) { const l = COMBO[c]; if (seq.slice(-l.length).join() === l.join()) { seq.length = 0; later(.5, () => combos[c]()); return true; } } return false; }
/* ================= あかり ================= */
export const S = { lamp: 1, lampK: 1, wc: 0, wcK: 0, busy: 0, stream: 0, planet: 0, rainbow: 0, view: 0, dirty: 5, fitLight: 0, fitShow: 0, bathLight: 1, bathFan: 0, extLamp: 1, bathLevel: .47, bathType: 0, vanLight: 1, vanStream: 0, vanLevel: 0, vanBrushed: 0, vanDried: 0, washDoor: 0, washState: 0, washCourse: 0, washT: 0, washDur: 0, washDet: 0, papaAwake: 0, papaPoke: 0, papaCheer: 0, papaBounce: 0, papaScale: 1, papaScaleT: 1, floor: 274, stairFl: 274, stairStars: 0, jctCross: 0, jctCar: 0, pcMailFx: 0, mailUnread: 0, inKotatsu: 0, _ms: 1, _ps: 1, _cs: 1 };
const Lb = { hemi: .5, main: 15, a: 1.45, b: 1.5, back: 3.4 }; const L = RM.lights, cW = new THREE.Color(0xfff0d0), cO = new THREE.Color(0x2a231b), hsl = new THREE.Color();
const winL = L.win;
LU.uSd.value.set(-.1, -2.36, -.95).normalize();
export function applyLight(dt, t) {
  S.lampK = lerp(S.lampK, S.lamp, Math.min(1, dt * 11)); S.wcK = lerp(S.wcK, S.wc, Math.min(1, dt * 12)); const k = S.lampK * (S.flick > 0 ? (Math.sin(t * 60) > .2 ? 1 : .3) : 1), day = O.sun.day, dk = O.sun.dusk, fl = O.flashNow(); if (S.flick > 0) S.flick -= dt;
  for (const n of ['main', 'a', 'b', 'back']) L[n].intensity = Lb[n] * k; L.hemi.intensity = .8 * k + day * .5 + dk * .2 + .2 + fl * .9; L.hemi.color.set(0xfff0dd).lerp(hsl.set(0x9db8ff), (1 - k) * (1 - day * .7) * .8); if (S.rainbow > 0) { hsl.setHSL(t * .35 % 1, .9, .55); L.hemi.color.copy(hsl); L.main.color.copy(hsl); } else L.main.color.set(0xffe8d0);
  RM.lampMats[0].color.copy(cO).lerp(cW, k); winL.color.copy(O.sun.day > .2 || O.sun.dusk > .3 ? hsl.copy(uHor()).lerp(cW, .35) : hsl.set(0x7f98d8)); winL.intensity = day * 2.6 + dk * .9 + .1 + (1 - k) * .75 + fl * 7 + (O.fwOn() ? .8 * Math.random() : 0);
  L.toilet.intensity = 2.1 * S.wcK; if (S.boomL > 0) { S.boomL -= dt; L.b.intensity += Math.max(0, S.boomL) * 26; L.b.color.set(0xffa040); } else L.b.color.set(0xffd2a4); F.wc.lampM.color.set(0x3a332a).lerp(cW, S.wcK); const s = O.sun, i = clamp(s.alt / 9, 0, 1) * (O.weather === 'clear' ? 1 : .25); winL.intensity += i * 1.6;
  // 試着室スポットライト＆女優ミラー電球（ファッションショー時は虹色！）
  if (S.fitShow > 0) {
    S.fitShow -= dt;
    hsl.setHSL((t * .55) % 1, .9, .62);
    L.fit.color.copy(hsl); L.fit.intensity = 6.2 + Math.sin(t * 14) * 1.1;
    RM.fitLampM.color.copy(hsl); F.fitRoom.bulbM.color.copy(hsl).lerp(cW, .35);
  } else {
    const fc = [0xfff0d4, 0xf2f8ff, 0xffc6de, 0][S.fitLight];
    if (S.fitLight === 3) hsl.setHSL((t * .25) % 1, .82, .66); else hsl.set(fc);
    L.fit.color.copy(hsl); L.fit.intensity = 4.6;
    RM.fitLampM.color.copy(hsl); F.fitRoom.bulbM.color.copy(hsl);
  }
  // お風呂ライト＆すりガラス透け色（1=あかるい 2=おんせん暖色 3=にじいろ 0=けす）
  if (S.bathLight === 0) {
    L.bath.intensity = .35; L.bath.color.set(0x4a6680);
    RM.bathLampM.color.set(0x343a42); RM.bathGlassM.color.set(0x4e5a64);
  } else if (S.bathLight === 3) {
    hsl.setHSL((t * .22) % 1, .85, .64);
    L.bath.color.copy(hsl); L.bath.intensity = 5.4;
    RM.bathLampM.color.copy(hsl); RM.bathGlassM.color.copy(hsl).multiplyScalar(.72);
  } else {
    const bc = S.bathLight === 2 ? 0xffcb8c : 0xf0fbff;
    L.bath.color.set(bc); L.bath.intensity = S.bathLight === 2 ? 4.8 : 5.6;
    RM.bathLampM.color.set(bc); RM.bathGlassM.color.set(S.bathLight === 2 ? 0xc29e74 : 0x9cb4c0);
  }
  // 274階 外階段のマリンランプ＆1F 市川JCT の時間帯連動ライティング
  LU.uF1.value = S.floor === 1 ? 1 : 0;
  if (S.floor === 1) {
    L.hall.position.set(.5, 2.95, -2.5); L.hall.intensity = 5.4; L.hall.distance = 12; L.hall.color.set(0xfff5e4);
    L.ext.position.set(.5, 3.3, 1.8); L.ext.intensity = 4.6; L.ext.distance = 14; L.ext.color.set(0xffe9c4);
    // 夜間(24:00)でも高架橋と橋脚の立体感がくっきり映える月光＋高速道路の暖色バウンス！
    LU.uExtS.value.set(0x4a6494).lerp(hsl.copy(uHor()).lerp(cW, .35), clamp(day * .95 + dk * .6, 0, 1)).multiplyScalar(.62 + day * .58 + fl * .8);
    LU.uExtG.value.set(0x3a332a).lerp(hsl.set(0x5d6772), day * .85).multiplyScalar(.58 + day * .48 + fl * .5);
    LU.uSunD.value.copy(O.sun.alt > -2 ? O.sun.dir : V3(.32, .80, -.50).normalize());
    LU.uSunL.value.set(0x6480b8).lerp(hsl.set(0xffb874), dk * .85).lerp(cW, day * .95).multiplyScalar(.38 + day * .58 + dk * .25);
  } else {
    L.hall.position.set(.65, 2.2, -2.8); L.hall.intensity = 3.8; L.hall.distance = 8.8; L.hall.color.set(0xf2f7ff);
    L.ext.position.set(1.96, 2.15, -3.41); L.ext.distance = 6.8;
    L.ext.intensity = S.extLamp ? 3.8 : 0; L.ext.color.set(0xffe5b8);
    RM.extLampM.color.set(S.extLamp ? 0xffe8ba : 0x3b3832);
    LU.uExtS.value.set(0x1b2742).lerp(hsl.copy(uHor()).lerp(cW, .3), clamp(day * .95 + dk * .55, 0, 1)).multiplyScalar(.65 + day * .65 + fl * .9);
    LU.uExtG.value.set(0x121826).lerp(hsl.set(0x485668), day * .85).multiplyScalar(.55 + day * .5 + fl * .6);
  }
  LU.uLamp.value = k; LU.uHs.value.copy(L.hemi.color).multiplyScalar(L.hemi.intensity / Math.PI); LU.uHg.value.copy(L.hemi.ground).multiplyScalar(L.hemi.intensity / Math.PI); L.list.forEach((q, n) => { LU.uLp.value[n].copy(q.position); LU.uLc.value[n].copy(q.color).multiplyScalar(q.intensity / Math.PI); LU.uLd.value[n].set(q.distance, q.decay); });
}
let hor = new THREE.Color(); const uHor = () => hor; const skyM = O.out.children[0].material.uniforms; const syncHor = () => hor.copy(skyM.uHor.value);
/* ================= 時計 ================= */
export const T = { y: 2078, m: 12, d: 12, min: 1440, speed: 1 }; export const dim = (y, m) => [31, (y % 4 === 0 && y % 100) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; api.dim = dim;
let lastTxt = '', lastDay = '', fired = {}, cdLast = 0; const pad = n => String(n).padStart(2, '0');
const colon = new THREE.Mesh(new THREE.PlaneGeometry(.03, .13), new THREE.MeshBasicMaterial({ color: 0x030509 })); colon.position.set(0, .043, .0292); colon.raycast = () => { }; colon.userData.noline = colon.userData.keep = colon.userData.nohl = true; I.clock.add(colon); let clkAt = 0;
function drawClk(t) { const m = Math.floor(T.min); colon.visible = T.speed === 1 && t % 1 > .6 && U.uPaint.value > 50; const a = `${m === 1440 ? 24 : m / 60 | 0}:${pad(m % 60)}`, b = `${T.y}年${T.m}月${T.d}日`, k = a + b + T.speed; if (k === lastTxt || (T.speed > 60 && t - clkAt < .12 && t > clkAt)) return; lastTxt = k; clkAt = t; I.clockTex.redraw((g, w, h) => I.drawClock(g, w, h, a.padStart(5, m < 600 ? '0' : ''), b, true, undefined, undefined, T.speed > 1 ? '▶▶' : T.speed ? '' : 'II')); }
function dayChange() { const k = `${T.y}/${T.m}/${T.d}`; if (k === lastDay) return; lastDay = k; F.drawCal(T.y, T.m, T.d); fired = {}; const koi = T.m === 5 && T.d === 5; O.getFly('koi').visible = koi; O.getFly('koi').position.set(-9, 1.5, -58); if (T.m === 12 && (T.d === 24 || T.d === 25)) O.setWeather('snow'); }
export function skyNow() { O.setTime(T.min, T.m + (T.d - 1) / 30); syncHor(); O.setMilky(T.m === 7 && T.d === 7 && O.sun.alt < -6 ? 1 : 0); }
const inT = (a, b) => T.min >= a && T.min < b; const once = (k, f) => { if (!fired[k]) { fired[k] = 1; later(.6, f); } };
function dated() {
  const { m, d } = T; if (m === 12 && d === 12 && inT(732, 734)) once('d12', () => { evOn('d1212', 'd1212', 2); numRain(9, '144'); });
  if (m === 3 && d === 14 && inT(480, 1300)) once('pi', () => { evOn('pi', 'pi', 2); numRain(9, '314159265π'); }); if (m === 2 && d === 3 && inT(420, 1380)) once('b', () => { evOn('beans', 'setsubun', 2); for (let i = 0; i < 12; i++) later(i * .35, () => { burst(V3(rnd(-1.2, 1.4), 2.3, rnd(.7, 3)), 14, [0xd9b26a, 0xc99a4c, 0xe8c98a], 1.4, { s: .022, life: 4, up: .1 }); sfx('bump', { v: .25, rate: 2 }); }); });
  if (m === 5 && d === 5 && inT(480, 1060)) once('koi', () => evOn('koi', 'koi', 2)); if (m === 7 && d === 7 && O.sun.alt < -6 && inT(1100, 1440)) once('ta', () => { evOn('tanabata', 'tanabata', 2); if (!save.got.wish) later(4, () => got('wish')); }); if (m === 8 && inT(1140, 1260)) once('ha', () => { evOn('hanabi', 'hanabi', 2); O.fireworks(40); });
  if (m === 10 && d === 31 && inT(960, 1441)) once('hw', () => { evOn('halloween', 'halloween', 2); I.midoM.color.set(0xf28a1c); mi.pump = 1; face(4); }); if (m === 12 && (d === 24 || d === 25) && inT(1140, 1441)) once('sa', () => { evOn('santa', 'santa', 2); O.pass('santa', 13, 15, -72); sfx('mb'); for (let i = 0; i < 24; i++) chirp(i % 2 ? 19 : 24, .16, i * .25); if (!save.got.sock) later(8, () => got('sock')); });
  if (m === 1 && d === 1 && inT(417, 480)) once('su', () => { evOn('sunrise', 'newyear', 2); O.setWeather('clear'); jingle('magic'); });
}
function newYear() { T.speed = Math.min(T.speed, 1); evOn('newyear', 'newyear', 2); big(`${T.y + 1}年！`); O.fireworks(26); UI.confetti(140); party(24); O.setTower('rainbow'); for (let i = 0; i < 5; i++) later(1 + i * 4.2, () => sfx('gong', { v: .8, bus: 'amb' })); later(30, () => O.setTower(save.set.tower)); if (!save.got.bell) later(6, () => got('bell')); if (T.y + 1 === 2100) later(5, () => { evOn('c22', 'c22', 2); O.pass('ufo', 9, 18); big('22せいき！'); }); }
export function tickTime(dt, t) {
  const a = T.min; T.min += dt * T.speed / 60; if (T.m === 12 && T.d === 31 && T.speed <= 60) { const s = Math.ceil((1440 - T.min) * 60 / Math.max(1, T.speed)); if (T.min < 1440 && s <= 10 && s > 0 && s !== cdLast) { cdLast = s; big(s); say('c' + s, 2); sfx('key2'); } } if (a < 1440 && T.min >= 1440 && T.m === 12 && T.d === 31 && !fired.ny) { fired.ny = 1; newYear(); }
  while (T.min >= 1441) { T.min -= 1440; if (++T.d > dim(T.y, T.m)) { T.d = 1; if (++T.m > 12) { T.m = 1; T.y++; } } } dayChange(); drawClk(t); dated(); const al = save.alarm; if (al.on) { const g = al.h * 60 + al.m, m0 = a % 1440, m1 = T.min % 1440; if ((m0 < g || m0 > m1 + 700) && m1 >= g && m1 - g < 700 && !S.ring) api.ring(); }
  const s = T.min * 60, h = I.hands; const hr = T.min / 720 * -6.2832; h.h.rotation.z = hr; h.m.rotation.z = (T.min % 60) / 60 * -6.2832; h.al.rotation.z = -(al.h * 60 + al.m) / 720 * 6.2832; const sc = Math.floor(s); if (sc !== S.sec) { S.sec = sc; h.s.rotation.z = -(sc % 60) / 60 * 6.2832; if (T.speed > 0 && t - (S.tk || 0) > .09) { S.tk = t; sfx(sc % 2 ? 'tick' : 'tock', { pos: wp(I.alarm), v: 1.2 }); } }
}
api.jump = o => { Object.assign(T, o); fired = {}; cdLast = 0; if (o.min < 1440) fired.ny = 0; api.timeSet(); }; api.timeSet = c => { skyNow(); dayChange(); S.dirty = 5; lastTxt = ''; if (c) store(); };
/* ================= 目ざまし ================= */
api.alarmSet = () => { }; let bell = null; api.ring = () => { if (S.ring) return; S.ring = 1; bell = sfx('bell', { pos: wp(I.alarm) }); toast('⏰', 'ジリリリリ！', '時計を タップして とめよう'); if (papaHere()) later(1.2, () => { if (S.ring && papaHere()) { squash(F.papa, .12); toast('😳', 'うわっ！ 目ざましだ…むにゃむにゃ', 'ベッドの パパを つんつんして みよう！'); } }); later(40, () => S.ring && stopBell()); }; function stopBell() { S.ring = 0; bell && bell.stop(); bell = null; I.hands.hammer.rotation.z = 0; I.alarm.userData.body.rotation.z = 0; }
/* ================= レバー ================= */
export function pull(v, quiet) { if (S.lever) return; S.lever = 1; const a = I.lever.rotation.z, b = v ? -.47 : .52; sfx(v ? 'leverOn' : 'leverOff', { pos: wp(I.sw) }); tween(.17, k => { I.lever.rotation.z = lerp(a, b, k); }, k => k * k).then(() => { S.lamp = v; P.shake = Math.max(P.shake, .28); if (v) S.flick = .28; tween(.35, k => { I.lever.rotation.z = b + Math.sin(k * 18) * .05 * (1 - k); }).then(() => S.lever = 0); if (!v && !quiet && !save.cnt.dk) { count('dk'); later(.9, () => say('dark', 2)); } }); S.tei = 0; if (!quiet) { count('lever'); checkAch(); } }
/* ================= クリーパー（みどりん） ================= */
const mi = { face: 0, st: 'home', spot: -1, t: 35, gold: 0 }; const MH = V3(.565, RM.C.top, RM.C.z0 + .3); const face = f => { mi.face = f; I.faceTex.redraw((g, w, h) => I.drawFace(g, w, h, f)); };
const TCX = (RM.TO.x0 + RM.TO.x1) / 2;
const SP = [[null, -.16, .92, RM.C.z0 + .12, .2], [I.pc, .04, .022, .068, .2], [null, -.83, .07, RM.C.z0 + .4, -.3], [RM.toilet, TCX, .785, -1.89, 0], [F.bed, .1, 1.375, .35, 1.5], [F.bed, 0, .645, -.2, 1.5], [F.kotatsu, -.2, .418, -.1, 2.6], [F.shelf, .3, 1.5, 0, 0], [F.plant, -.24, 0, -.02, 2.6], [I.copier, -.05, .348, .08, 0], [F.blockBox, .05, .21, 0, 0], [I.clock, .1, .178, .02, .2], [null, -.42, .985, -.17, 0], [F.robo, 0, .092, 0, 0]];
const HARD = new Set([1, 9, 11, 13]);            // 「PCの上などを さける」で つかわない場所
/** かくれている間は クリーパーの さわれる はんいを 大きくする（せってい：さわりやすさ） */
function syncMidoHit() { const it = items.get('mido'); if (!it || !it.hit) return; const k = save.set.creTap ?? 1, s = mi.st === 'hide' ? [1.15, 1.65, 2.35][k] || 1.65 : 1; it.hit.scale.setScalar(s); } api.syncMido = syncMidoHit;
const squash = (o, a = .3) => tween(.5, k => { const s = Math.sin(k * 16) * (1 - k) * a; o.scale.set(1 - s * .6, 1 + s, 1 - s * .6); }).then(() => o.scale.set(1, 1, 1)); const seen = o => { const v = wp(o).project(camera); return v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; };
export function midoHide(n) { let l = SP.map((_, i) => i).filter(i => i !== mi.spot); if (n === undefined && save.set.creSafe) l = l.filter(i => !HARD.has(i)); const un = l.filter(i => !save.mid[i]), s = n !== undefined ? n : un.length && Math.random() < .7 ? pick(un) : pick(l); const o = I.mido; const [par, x, y, z, r] = SP[s]; sparkle(wp(o).add(V3(0, .1, 0)), 10); sfx('slideUp', { pos: wp(o), v: .5 }); (par || scene).add(o); o.position.set(x, y, z); o.rotation.set(0, r, 0); mi.st = 'hide'; mi.spot = s; mi.t = 6; mi.gold = Math.random() < .12 ? 1 : 0; I.midoM.color.set(mi.gold ? 0xffc21f : mi.pump ? 0xf28a1c : 0x62d65e); I.midoM.metalness = mi.gold ? .75 : 0; syncMidoHit(); const ht = save.set.creHint ? `ヒント：${DT.SPOT_HINTS[s]}` : 'どこに かくれたかな'; toast('🟩', 'あれ？ クリーパーが いない！', ht, { ms: 4200 }); say('lost', 0); S.dirty = 5; }
function midoFound() { const s = mi.spot, nw = !save.mid[s]; save.mid[s] = (save.mid[s] || 0) + 1; save.midN++; store(); mi.st = 'found'; mi.t = 6; syncMidoHit(); face(pick([4, 6, 11])); squash(I.mido, .4); sparkle(wp(I.mido).add(V3(0, .15, 0)), 22); jingle('get'); sfx('squeak', { pos: wp(I.mido) }); toast('🟩', 'クリーパー みーつけた！', `${DT.SPOTS[s]}（${save.midN}かいめ）${nw ? ' はじめての 場所！' : ''}`); if (nw) dot(); if (mi.gold) { later(.6, () => got('goldmid')); say('gold', 2); } else say(pick(['mitsuke1', 'mitsuke2']), 1); if (save.midN % 5 === 0) later(2, gotRare); later(2, checkAch); }
function midoHome() { sparkle(wp(I.mido), 10); scene.add(I.mido); I.mido.position.copy(MH); I.mido.rotation.set(0, -.12, 0); mi.st = 'home'; mi.t = rnd(45, 95); mi.gold = 0; syncMidoHit(); I.midoM.metalness = 0; I.midoM.color.set(mi.pump ? 0xf28a1c : 0x62d65e); face(0); sfx('pop', { pos: MH }); S.dirty = 5; }
let tapN = 0, tapT = 0; function midoTap() { if (mi.st === 'hide') return midoFound(); let f = Math.random() * 12 | 0; if (f === mi.face) f = (f + 1) % 12; face(f); squash(I.mido); sfx(f === 10 ? 'fizz' : 'squeak', { pos: wp(I.mido), rate: rnd(.85, 1.3) }); toast('🟩', I.FACES[f], '', { ms: 900 }); act('mido'); const now = performance.now(); if (now - tapT > 8000) tapN = 0; tapT = now; if (++tapN >= 5) { tapN = 0; creDance(); } }
function tickMido(dt) {
  if (S.busy || (H.held && H.held.it.id === 'mido')) return; mi.t -= dt; if (mi.st === 'home') { if (mi.t < 0) { if (Math.random() < .55 && save.cnt.play > 60 && !UI.isOpen()) { if (!seen(I.mido) || mi.t < -9) midoHide(); } else { mi.t = rnd(12, 30); const o = I.mido; if (o.parent !== scene || Math.abs(o.position.y - RM.C.top) > .02 || o.position.z > RM.C.z1 || o.position.z < RM.C.z0) return; const x = clamp(o.position.x + rnd(-.32, .32), .4, .74), z = rnd(RM.C.z0 + .2, RM.C.z0 + .42), a = o.position.clone(); if (Math.random() < .4) face(Math.random() * 12 | 0); sfx('squeak', { pos: a, v: .6 }); tween(.9, k => { const q = k * 3 % 1; o.position.set(lerp(a.x, x, k), a.y + Math.sin(q * Math.PI) * .055, lerp(a.z, z, k)); o.rotation.y = Math.sin(k * 6) * .3; S.dirty = 2; }, ease.lin).then(() => { o.position.set(x, a.y, z); if (save.place.mido) { delete save.place.mido; } }); } } } else if (mi.st === 'hide') { if (mi.t < 0) { mi.t = save.set.creHint ? rnd(5, 9) : rnd(9, 16); sfx('squeak', { pos: wp(I.mido), v: 1.4 }); squash(I.mido, .18); if (save.set.creHint) sparkle(wp(I.mido).add(V3(0, .14, 0)), 10); } } else if (mi.t < 0 && I.mido.parent) midoHome();
}
/* ================= マグカップ ================= */
let cup = 3; function setDrink(i, q) { save.drink = i; const d = DRINKS[i] || DRINKS[0]; I.drinkM.color.set(d[1]); cup = 3; I.mug.userData.liq.visible = true; if (I.mug.userData.tag) I.mug.userData.tag.visible = i === 8; liq(); if (!q) { sfx(d[2] === 2 ? 'fizz' : 'pour', { pos: wp(I.mug) }); sfx('pour', { pos: wp(I.mug), v: .7 }); jingle('good', { v: .5 }); store(); } } const liq = () => { const l = I.mug.userData.liq, a = l.position.y, b = [.02, .058, .096, .134][cup]; tween(.6, k => { l.position.y = lerp(a, b, k); const s = .8 + .2 * (l.position.y / .134); l.scale.set(s, s, 1); }).then(() => l.visible = cup > 0); };
function drinkUI() { UI.choose('マグカップの なかみ', DRINKS.map(([n, , , ic], i) => ({ ic, n, i, on: i === save.drink })), x => { UI.close(); later(.1, () => setDrink(x.i)); }, { m: 120 }); act('mug'); } function sip() { if (S.sip) return; if (!cup) { toast('☕', 'からっぽ！', 'なかみを えらんでね'); return drinkUI(); } S.sip = 1; const i = save.drink; sfx('sip'); later(.45, () => { cup--; liq(); later(.5, () => { S.sip = 0; count('dr' + i); glyphs(camera.localToWorld(V3(0, -.12, -.5)), 6, i === 7 ? '★✦' : '♥♪', { sp: .25, vy: .5, s: .05, life: .9 }); if (cup === 0) { toast(DRINKS[i][3], pick(['ぷはーっ！', 'おいしかった！', 'ごちそうさま！'])); say('oishii', 0); if (i === 7) later(.5, () => sizeUp(Math.random() < .5 ? 1.45 : .34, 12)); checkAch(); } }); }); }
export function sizeUp(s, sec) { sfx(s > 1 ? 'slideUp' : 'slide'); toast(s > 1 ? '🔺' : '🐜', s > 1 ? 'おおきく なった！' : 'ちいさく なった！'); say(s > 1 ? 'giant' : 'tiny', 1); const a = P.size; tween(.9, k => { P.size = lerp(a, s, k); }, ease.back); cancel(S.szJ); S.szJ = later(sec, () => { sfx(s > 1 ? 'slide' : 'slideUp'); const b = P.size; tween(.8, k => { P.size = lerp(b, 1, k); }); }); }
/* ================= 引き出し ================= */
function slide(id, v, q) { const d = I.drawers[id], u = d.userData; if (u.mv) return; u.mv = 1; u.open = v; const a = d.position.z, b = u.z0 + (v ? .33 : 0); if (!q) sfx(v ? 'drawerO' : 'drawerC', { pos: wp(d), rate: rnd(.94, 1.06) }); return tween(v ? .5 : .38, k => { d.position.z = lerp(a, b, k); S.dirty = 2; }, v ? ease.out : k => k * k).then(() => { u.mv = 0; }); }
function drawerUse(id) { const u = I.drawers[id].userData, v = u.open ? 0 : 1; if (P.z < RM.C.z1 + .65 && P.z > RM.C.z1 - .1 && v) slideTo(P.x, RM.C.z1 + .68); slide(id, v); if (v) { const c = act(id); count('drawer'); if (!c && Math.random() < .16 && !u.gem) later(.4, () => gem(I.drawers[id], V3(rnd(-.2, .2), .02, .13))); if (id === 'hon') { const b = u.books[2]; if (Object.keys(save.secret).length || Math.random() < .3) save.own.sbook = 1; b.visible = !!save.own.sbook; } } }
let gn = 0; function gem(par, p) { const o = group(ball(.026, mat(pick([0xff5fa8, 0x5fd0ff, 0xffe14d, 0x9d7bff]), { roughness: .08, metalness: .2, emissive: 0x442244 }), 0, 0, 0, 6, 4)); o.position.copy(p); par.add(o); const id = 'gem' + gn++; par.userData.gem = 1; reg(id, o, { name: 'きらきら？', useL: 'ひらく', use() { const q = wp(o); unreg(id); par.userData.gem = 0; sparkle(q, 26); gotRare(); } }); S.spin = S.spin || new Set(); S.spin.add(o); later(60, () => { if (items.has(id)) { unreg(id); par.userData.gem = 0; } }); return o; }
/* ================= きがえ（試着室・お風呂連動アイテム付き） ================= */
const hatMk = {
  none: () => group(),
  cap: () => group(mesh(new THREE.SphereGeometry(.17, 24, 10, 0, 7, 0, 1.57), mat(0x1f7fd0)), box(.2, .014, .15, mat(0x1668b0), 0, .0, .2, { r: .007 }).rotateX(.28)),
  straw: () => group(cyl(.29, .3, .012, mat(0xe3c069)), cyl(.13, .165, .11, mat(0xe3c069), 0, .05, 0), cyl(.167, .168, .03, M.red, 0, .02, 0)),
  prop: () => { const r = keep(box(.34, .008, .035, mat(0xffd43b), 0, .22, 0)); const g = group(mesh(new THREE.SphereGeometry(.165, 24, 10, 0, 7, 0, 1.57), mat(0xe2574c)), cyl(.006, .006, .06, M.steel, 0, .19, 0), r); g.userData.sp = r; return g; },
  ear: () => { const t = mesh(new THREE.TorusGeometry(.18, .014, 8, 24, Math.PI), M.black, 0, -.13, 0); return group(t, cyl(.055, .055, .04, M.red, -.18, -.15, 0).rotateZ(1.57), cyl(.055, .055, .04, M.red, .18, -.15, 0).rotateZ(1.57)); },
  witch: () => { const k = mat(0x3b2a63); const c = mesh(new THREE.ConeGeometry(.15, .34, 24), k, 0, .17, 0); c.rotation.z = .1; return group(cyl(.29, .29, .012, k), c, cyl(.146, .152, .035, M.gold, 0, .03, 0)); },
  santa: () => { const c = mesh(new THREE.ConeGeometry(.155, .3, 24), M.red, .02, .15, 0); c.rotation.z = -.2; return group(c, mesh(new THREE.TorusGeometry(.155, .035, 10, 28), M.white, 0, .01, 0).rotateX(1.57), ball(.045, M.white, .09, .3, 0)); },
  leaf: () => { const c = group(box(.24, .24, .24, mat(0x62d65e, { map: I.creeperSkin, roughness: .5 }), 0, .12, 0, { r: 0, uv: true })); const ft = canvasTex(128, 128, (q, w, h) => I.drawFace(q, w, h, 0)); ft.magFilter = THREE.NearestFilter; c.add(plane(.24, .24, mat(0xffffff, { map: ft, transparent: true }), 0, .12, .121)); return c; },
  // お風呂の定番「あたまタオル」
  towel: () => group(box(.22, .042, .16, mat(0xfbf8f0, { roughness: .98 }), 0, .032, 0, { r: .018, seg: 2 }), box(.21, .014, .15, mat(0xe6edf2, { roughness: .95 }), 0, .054, 0, { r: .006 })),
  // 試着室フォーマル「シルクハット」
  silkhat: () => group(cyl(.24, .24, .014, M.black, 0, .008, 0, 28), cyl(.145, .135, .24, M.black, 0, .13, 0, 28), cyl(.14, .14, .036, M.red, 0, .038, 0, 28)),
  crown: () => { const g = group(cyl(.15, .14, .07, M.gold, 0, .035, 0, 24, true)); M.gold.side = THREE.DoubleSide; for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(mesh(new THREE.ConeGeometry(.035, .09, 4), M.gold, Math.sin(a) * .142, .11, Math.cos(a) * .142), ball(.013, M.red, Math.sin(a) * .152, .035, Math.cos(a) * .152)); } return g; },
  space: () => { const s = mesh(new THREE.SphereGeometry(.25, 28, 18), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: .22 }), 0, -.13, 0); return group(s, mesh(new THREE.TorusGeometry(.19, .03, 10, 28), M.white, 0, -.3, 0).rotateX(1.57), box(.05, .1, .05, M.red, .25, -.13, 0)); }
};
const topTexCache = {};
export function dress() {
  const h = F.avatar.userData.hat; h.clear(); const g = (hatMk[save.wear.hat] || hatMk.none)(); h.add(g); h.userData.sp = g.userData.sp;
  const t = TOPS.find(x => x[0] === save.wear.top) || TOPS[0], m = F.wearM.top; m.map = null; m.metalness = t[0] === 'gold' ? .85 : 0; m.roughness = t[0] === 'gold' ? .25 : .9;
  if (t[2]) m.color.set(t[2]);
  else {
    m.color.set(0xffffff);
    if (!topTexCache[t[0]]) {
      topTexCache[t[0]] = canvasTex(256, 256, (g, w) => {
        if (t[0] === 'stripe') for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#2a5fa8'; g.fillRect(0, i * 32, w, 32); }
        else if (t[0] === 'yukata') {
          g.fillStyle = '#244675'; g.fillRect(0, 0, w, w);
          g.strokeStyle = '#7bb4e8'; g.lineWidth = 4;
          for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { g.beginPath(); g.arc(c * 48 + (r % 2) * 24, r * 44, 18, 0, Math.PI); g.stroke(); }
          g.fillStyle = '#d4483a'; g.fillRect(0, 178, w, 46); g.fillStyle = '#f8d26a'; g.fillRect(0, 198, w, 8);
        } else if (t[0] === 'tux') {
          g.fillStyle = '#1c1f26'; g.fillRect(0, 0, w, w);
          g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(86, 0); g.lineTo(170, 0); g.lineTo(128, 175); g.closePath(); g.fill();
          g.fillStyle = '#d22424'; g.beginPath(); g.moveTo(96, 36); g.lineTo(128, 52); g.lineTo(96, 68); g.moveTo(160, 36); g.lineTo(128, 52); g.lineTo(160, 68); g.fill();
          g.fillStyle = '#ffd55a'; for (const y of [100, 140, 190]) { g.beginPath(); g.arc(128, y, 7, 0, 7); g.fill(); }
        } else {
          g.fillStyle = t[0] === 'pi' ? '#fff3d6' : '#26324a'; g.fillRect(0, 0, w, w);
          if (t[0] === 'pi') text(g, 'π', 128, 128, 170, '#cf3222');
          else for (let i = 0; i < 16; i++) text(g, i * 7 % 10, (i % 4) * 64 + 32, (i >> 2) * 64 + 34, 48, `hsl(${i * 47} 90% 70%)`);
        }
      });
    }
    m.map = topTexCache[t[0]];
  }
  m.needsUpdate = true; h.traverse(o => { o.layers.set(1); o.frustumCulled = false; });
}
/** 試着室の大きなかがみで 足元から帽子まで 全身がうつる 立ち位置（鏡まで 約1.1m） */
const FIT_SPOT = V3(3.22, 0, 1.30);
/** 試着室にいるとき、大きな女優ミラー（東向き）へ滑らかに向き直す（少し下を向いて 足も見えるように） */
function faceFitMirror() {
  if (RM.zoneAt(P.x, P.z) !== 'fit') return;
  const a = P.yaw, d = Math.atan2(Math.sin(-Math.PI / 2 - a), Math.cos(-Math.PI / 2 - a)), p0 = P.pitch;
  tween(.55, k => { P.yaw = a + d * k; P.pitch = lerp(p0, -.1, k); });
}
/** 試着室のかがみの前へ あるいていく（おへやからなら カーテンをあけて はいる） */
function goFitMirror() {
  const z = RM.zoneAt(P.x, P.z);
  if (z === 'fit') return goTo(FIT_SPOT, .12, faceFitMirror);
  if (z !== 'room') return toast('🪞', '試着室の かがみは おへやから いけるよ', '', { ms: 1800 });
  goTo(V3(1.95, 0, RM.FIT_D.z), .2, () => { if (!fitOpen) fitCurtainUse(1); goTo(FIT_SPOT, .12, faceFitMirror); });
}
function wearUI(startTab = 0) {
  const inFit = RM.zoneAt(P.x, P.z) === 'fit';
  const mk = (l, k) => l.map(([id, n, a, b]) => { const lk = k === 'hat' ? b : (typeof b === 'string' ? b : null); return { id, n, k, ic: k === 'hat' ? a : (id === 'bathrobe' ? '🧖' : id === 'yukata' ? '👘' : id === 'tux' ? '🤵' : '👕'), sw: k === 'top' && a ? '#' + new THREE.Color(a).getHexString() : undefined, on: save.wear[k] === id, no: lk && !save.got[lk] }; });
  const go = tab => {
    const c = UI.choose('きがえる', mk(tab ? TOPS : HATS, tab ? 'top' : 'hat'), x => {
      save.wear[x.k] = x.id; count('wear'); store();
      sfx('rustle'); if (x.k === 'top') later(.18, () => sfx('zipper', { v: .8 })); chirp(7);
      dress(); checkAch(); go(tab);
    }, {
      top: `<div class="row"><button class="btn ${tab ? '' : 'on'}" data-t="0">ぼうし</button><button class="btn ${tab ? 'on' : ''}" data-t="1">ふく</button><span class="sub">${inFit ? '目のまえの 大きな かがみで 見えるよ' : '試着室の 大きな かがみで 見えるよ'}</span></div>`,
      bot: '<div class="row c" style="margin:16px 0 0"><button class="btn b" data-r>🎲 おまかせ</button><button class="btn p" data-m>かがみを 見る</button></div>'
    });
    c.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go(+b.dataset.t));
    c.querySelector('[data-r]').onclick = () => { UI.close(); fitRandom(); };
    c.querySelector('[data-m]').onclick = () => { UI.close(); goFitMirror(); };
  };
  go(startTab);
}
/* ================= 試着室 ギミック ================= */
let fitOpen = 0;
function fitCurtainUse(v = fitOpen ? 0 : 1, quiet = false, force = false) {
  if (S.fitMv || (S.fitShowBusy && !force)) return Promise.resolve();
  S.fitMv = 1; fitOpen = v;
  const a = RM.fitCurtain.scale.z, b = v ? .17 : 1;
  if (!quiet) sfx(v ? 'curtainO' : 'curtainC', { pos: V3(RM.R.x1 + .05, 1.6, RM.FIT_D.z) });
  RM.fitSolid.on = !v;
  return tween(v ? .72 : .8, k => { RM.fitCurtain.scale.z = lerp(a, b, k); S.dirty = 2; }, ease.io).then(() => {
    S.fitMv = 0;
    if (!v) unstick();
  });
}
function shakeHangers() {
  sfx('hanger', { pos: wp(F.fitRoom.rack) });
  F.fitRoom.hangers.children.forEach((h, i) => {
    const r0 = h.rotation.z;
    tween(.9 + i * .06, k => { h.rotation.z = r0 + Math.sin(k * 18 + i) * .16 * (1 - k); });
  });
}
function fitRandom() {
  const okH = HATS.filter(([, , , lk]) => !lk || save.got[lk]);
  const okT = TOPS.filter(([, , , lk]) => !lk || save.got[lk]);
  save.wear.hat = pick(okH)[0]; save.wear.top = pick(okT)[0];
  count('wear'); store(); dress();
  shakeHangers(); sfx('rustle'); later(.22, () => sfx('zipper'));
  faceFitMirror();
  sparkle(V3(3.3, 1.2, 1.3), 24);
  say('fit_rand', 1);
  toast('🎲', 'おまかせコーデ かんせい！', 'かがみで チェックしよう');
  checkAch();
}
function fitPose() {
  if (S.poseSpin > 0) return;
  faceFitMirror();
  S.poseSpin = 1.1;
  sfx('shutter'); UI.fx('wh', 260);
  sparkle(V3(3.85, 1.1, 1.3), 26);
  say('fit_pose', 1);
  toast('📸', 'パシャッ！', 'ばっちり きまったよ！', { ms: 1800 });
}
function fitLightNext() {
  S.fitLight = (S.fitLight + 1) % 4;
  sfx('swS', { pos: wp(F.fitRoom.panel) });
  toast('💡', ['あたたかい ライト', 'しろい ライト', 'ピンク ライト', 'にじいろ ライト'][S.fitLight], '', { ms: 1400 });
}
async function fitShow() {
  if (S.fitShowBusy || S.busy) return;
  S.fitShowBusy = 1;
  const inFit = RM.zoneAt(P.x, P.z) === 'fit';
  if (inFit) { slideTo(FIT_SPOT.x, FIT_SPOT.z); faceFitMirror(); }
  // カーテンを閉めてお着替え演出！
  if (fitOpen) await fitCurtainUse(0, false, true);
  sfx('rustle', { pos: V3(3.3, 1.2, 1.3) });
  later(.35, () => sfx('zipper', { pos: V3(3.3, 1.2, 1.3) }));
  later(.55, shakeHangers);
  const okH = HATS.filter(([id, , , lk]) => id !== 'none' && (!lk || save.got[lk]));
  const okT = TOPS.filter(([, , , lk]) => !lk || save.got[lk]);
  save.wear.hat = pick(okH)[0]; save.wear.top = pick(okT)[0];
  count('wear'); count('show'); store(); dress();
  await wait(.95);
  // じゃーん！カーテン勢いよくオープン＆ランウェイ開始！
  S.fitShow = 8.5;
  await fitCurtainUse(1, false, true);
  if (inFit) faceFitMirror();
  jingle('runway');
  say('fit_show', 2);
  S.poseSpin = 1.6;
  UI.confetti(95);
  sparkle(V3(3.5, 1.3, 1.3), 36);
  for (let i = 0; i < 3; i++) later(.35 + i * .55, () => { sfx('shutter'); UI.fx('wh', 180); });
  later(.9, () => sfx('applause', { v: .85 }));
  later(3.6, () => say('fit_nice', 1));
  secretOn('runway'); checkAch();
  if (!inFit) toast('✨', 'ファッションショー スタート！', '試着室の 大きな かがみを 見てね', { gold: 1 });
  later(2.5, () => { S.fitShowBusy = 0; });
}
function fitPanelUse() {
  UI.choose('試着室 ランウェイ', [
    { ic: '✨', n: 'ファッションショー！', f: fitShow },
    { ic: '🎲', n: 'おまかせ コーデ', f: fitRandom },
    { ic: '📸', n: 'かがみで ポーズ', f: fitPose },
    { ic: '👗', n: 'じぶんで きがえる', f: () => wearUI(0) },
    { ic: '💡', n: 'ライトを かえる', f: fitLightNext },
  ], x => { UI.close(); later(.08, x.f); }, { m: 125 });
}
/* ================= お風呂 ギミック ================= */
let bathOpen = 0, showerS = null, fillS = null;
function bathDoorUse(v = bathOpen ? 0 : 1) {
  if (S.bathMv) return;
  S.bathMv = 1; bathOpen = v;
  const a = RM.bathDoor.position.z, b = RM.BATH_D.z - (v ? .62 : 0);
  sfx(v ? 'slideDoorO' : 'slideDoorC', { pos: V3(RM.R.x1 + .06, 1.0, RM.BATH_D.z) });
  RM.bathSolid.on = !v;
  tween(v ? .72 : .62, k => { RM.bathDoor.position.z = lerp(a, b, k); S.dirty = 2; }, ease.io).then(() => {
    S.bathMv = 0;
    if (!v) unstick();
  });
}
function drawBathPanel(status = 'おふろが わきました') {
  const b = BATHS[S.bathType] || BATHS[0];
  F.bathRoom.panelTex.redraw((g, W, H) => {
    g.fillStyle = '#152534'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#6ec8e8'; g.lineWidth = 6; g.strokeRect(5, 5, W - 10, H - 10);
    text(g, '41℃', 78, 56, 56, '#7dffb8');
    text(g, b[1], 188, 54, 28, '#ffe685', { max: 112 });
    g.fillStyle = '#244662'; rr(g, 16, 102, W - 32, 52, 10); g.fill();
    text(g, status, W / 2, 128, 24, '#ffffff', { max: W - 44 });
  });
}
function setBathType(idx, quiet = false) {
  S.bathType = idx;
  const b = BATHS[idx] || BATHS[0];
  F.bathRoom.waterM.color.set(b[2]);
  F.bathRoom.yuzus.visible = b[0] === 'yuzu';
  F.bathRoom.foams.visible = b[0] === 'awa';
  drawBathPanel(b[1] + ' 41℃');
  if (quiet) return;
  const p = wp(F.bathRoom.tub);
  sfx('bathSlosh', { pos: p, bath: 1 }); sfx('bubble', { pos: p, bath: 1 });
  burst(p.clone().add(V3(0, .12, 0)), 22, [b[2], 0xffffff], 1.5, { s: .028, life: 1.4 });
  toast(b[3], `${b[1]}に なったよ！`, b[4]);
  if (b[0] === 'yuzu') say('bath_yuzu', 1);
  else if (b[0] === 'awa') { say('bath_awa', 1); glyphs(p.clone().add(V3(0, .2, 0)), 14, '✦★', { sp: .5, vy: .9, s: .09, hue: .55, l: .88 }); }
  else if (b[0] === 'rainbow') say('bath_rainbow', 1);
  else say('bath_ah', 0);
}
function bathSaltUI() {
  UI.choose('にゅうよくざい を えらぶ', BATHS.map(([id, n, c, ic], i) => ({ ic, n, i, on: i === S.bathType })), x => {
    UI.close(); later(.08, () => setBathType(x.i));
  }, { m: 120 });
}
async function bathFillUse() {
  if (S.bathFilling) return;
  S.bathFilling = 1;
  drawBathPanel('おゆはり ちゅう…');
  sfx('swS', { pos: wp(F.bathRoom.panel) });
  F.bathRoom.fillStream.visible = true;
  fillS = sfx('bathFill', { pos: wp(F.bathRoom.tub), bath: 1, v: .9 });
  toast('♨️', 'お湯はりを はじめるよ！', 'ボコボコ… あったかい お湯が たまるよ');
  S.bathLevel = .20;
  await tween(4.2, k => { S.bathLevel = lerp(.20, .47, k); }, ease.out);
  F.bathRoom.fillStream.visible = false;
  fillS && fillS.stop(.35); fillS = null;
  S.bathFilling = 0;
  drawBathPanel('おふろが わきました');
  jingle('bathReady', { v: .95 });
  later(1.7, () => say('bath_ready', 2));
  toast('🎵', 'ピロリロリン♪ おふろが わきました！', 'アヒルさんたちも まってるよ', { gold: 1 });
}
function bathShowerUse() {
  const b = F.bathRoom;
  if (S.bathShower) {
    S.bathShower = 0; b.showerStream.visible = false;
    showerS && showerS.stop(.25); showerS = null;
    sfx('swS', { pos: wp(b.shower) });
    return;
  }
  S.bathShower = 1; b.showerStream.visible = true;
  sfx('swS', { pos: wp(b.shower) });
  showerS = sfx('shower', { pos: wp(b.shower), bath: 1, v: .95 });
  say('bath_shower', 1);
  toast('🚿', 'シャーッ！ あったかい シャワー！', '', { ms: 2000 });
  later(15, () => S.bathShower && bathShowerUse());
}
function bathOkeUse() {
  const o = F.bathRoom.oke, p = wp(o);
  sfx('bathSlosh', { pos: p, bath: 1, v: .9 });
  later(.22, () => sfx('oke', { pos: p, bath: 1, v: 1.05 }));
  burst(p.clone().add(V3(0, .14, 0)), 18, [0xb8ecff, 0xffffff], 1.6, { s: .022, life: 1.1 });
  tween(.48, k => { o.position.y = Math.sin(k * Math.PI) * .18; o.rotation.z = Math.sin(k * Math.PI * 2) * .35; }).then(() => { o.position.y = 0; o.rotation.z = 0; });
  toast('🪣', 'ザバーッ！ カコォォーン！', 'おふろに ひびくね！', { ms: 1600 });
}
function bathShampooUse() {
  const p = wp(F.bathRoom.shampoo).add(V3(0, .18, 0));
  sfx('pump', { pos: p, bath: 1 }); later(.16, () => sfx('bubble', { pos: p, bath: 1 }));
  squash(F.bathRoom.shampoo, .14);
  glyphs(p, 16, '✦★', { sp: .55, vy: .85, s: .08, life: 1.8, hue: .54, l: .9 });
  burst(p, 16, [0xffffff, 0xdff6ff], 1.1, { s: .026, g: .6, life: 1.6 });
  toast('🧴', 'プシュッ！ あわあわ いいにおい！', '', { ms: 1600 });
}
function bathDuckTap(dk) {
  const p = wp(dk);
  sfx('squeakDuck', { pos: p, bath: 1, rate: rnd(.92, 1.15) });
  sfx('bubble', { pos: p, bath: 1, v: .6 });
  dk.userData.hop = 1;
  burst(p.clone().add(V3(0, .06, 0)), 10, [0xb8ecff, 0xffffff], 1.2, { s: .018, life: .9 });
  say('bath_duck', 0);
}
function bathSwUse() {
  UI.choose('おふろの スイッチ', [
    { ic: '☀️', n: 'あかるい ライト', on: S.bathLight === 1, f: () => { S.bathLight = 1; } },
    { ic: '🏮', n: 'おんせん 暖色ライト', on: S.bathLight === 2, f: () => { S.bathLight = 2; } },
    { ic: '🌈', n: 'にじいろ バスライト', on: S.bathLight === 3, f: () => { S.bathLight = 3; } },
    { ic: '🌙', n: 'ライトを けす', on: S.bathLight === 0, f: () => { S.bathLight = 0; } },
    { ic: '🌀', n: S.bathFan ? 'かんきせん OFF' : 'かんきせん ON', on: !!S.bathFan, f: () => { S.bathFan ^= 1; } },
  ], x => { UI.close(); sfx('swS', { pos: wp(F.bathRoom.sw) }); x.f(); }, { m: 120 });
}
async function bathEnter() {
  if (S.inTub || S.busy) return;
  S.inTub = 1; count('bath'); checkAch();
  const tubP = wp(F.bathRoom.tub);
  sfx('bathSplash', { pos: tubP, bath: 1, v: 1.15 });
  burst(tubP.clone().add(V3(0, .15, 0)), 26, [BATHS[S.bathType][2], 0xffffff], 1.8, { s: .024, life: 1.2 });
  const bk = await camTo(4.56, .88, 5.14, .18, -.08, 1.0, 62);
  say('bath_ah', 2);
  let counting = 0;
  const bar = () => '<div><button class="btn b" data-c>🔢 10まで かぞえる</button><button class="btn" data-p>💦 パシャパシャ</button><button class="btn" data-d>🦆 アヒルを ぎゅっ</button></div><div><button class="btn" data-r>🧖 バスローブで あがる</button><button class="btn p" data-o>あがる</button></div>';
  UI.winbar(bar(), async b => {
    const d = b.dataset;
    if (d.c !== undefined) {
      if (counting) return;
      counting = 1;
      const ks = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'bath_count10'];
      for (let i = 1; i <= 10; i++) {
        if (!S.inTub) return;
        big(i);
        say(ks[i - 1], 2);
        if (i % 3 === 0) sfx('bubble', { pos: tubP, bath: 1, v: .7 });
        await wait(i === 10 ? 1.6 : .85);
      }
      if (!S.inTub) return;
      counting = 0;
      jingle('good'); sparkle(V3(4.56, .8, 4.4), 24);
      secretOn('onsen');
      toast('♨️', '10まで かぞえたよ！', 'からだの しんまで ぽかぽか！', { gold: 1 });
      return;
    }
    if (d.p !== undefined) {
      sfx('bathSlosh', { pos: tubP, bath: 1, v: 1.1 });
      burst(V3(4.56, .55, 4.5), 22, [BATHS[S.bathType][2], 0xffffff], 1.7, { s: .022, life: 1.0 });
      F.bathRoom.ducks.forEach(dk => dk.userData.hop = .9);
      return;
    }
    if (d.d !== undefined) { bathDuckTap(F.bathRoom.ducks[0]); return; }
    if (d.r !== undefined || d.o !== undefined) {
      UI.winOff();
      if (d.r !== undefined) { save.wear.hat = 'towel'; save.wear.top = 'bathrobe'; store(); dress(); sfx('rustle'); }
      sfx('bathSplash', { pos: tubP, bath: 1, v: .95 });
      await bk(); S.inTub = 0;
      say('bath_out', 2);
      toast('🛁', 'さっぱりしたね！', d.r !== undefined ? 'あたまタオルと バスローブに きがえたよ' : 'つめたい のみもの のもうかな');
    }
  });
}
/* ================= 274階 外階段 ギミック ================= */
let extOpen = 0, chimeSwing = 0;
function extDoorUse(v = extOpen ? 0 : 1) {
  if (S.extD) return;
  S.extD = 1; extOpen = v;
  const a = RM.extDoor.rotation.y, b = v ? -2.92 : 0;
  sfx(v ? 'ironDoorO' : 'ironDoorC', { pos: V3(RM.HALL.x1 + .1, 1.0, RM.EXT_D.z) });
  RM.extSolid.on = !v;
  tween(v ? .92 : .42, k => { RM.extDoor.rotation.y = lerp(a, b, k); S.dirty = 2; }, v ? ease.io : k => k * k).then(() => {
    S.extD = 0;
    if (v && !S.extTip) { S.extTip = 1; toast('🌬️', '274かい さいじょうかい の そとかいだん！', 'うえには 行けないよ。下りかいだんは 1Fまで ずっと つづいてるよ！'); }
    if (!v) unstick();
  });
}
function extChimeUse() {
  chimeSwing = 1.1;
  sfx('chime', { pos: wp(F.stairs.chime), echo: true, v: .95 });
  say('ext_chime', 1);
  toast('🎐', 'チリリリ〜ン♪', '274かいの かぜに ゆれる ふうりん', { ms: 2000 });
}
async function extYahho() {
  if (S.view || S.busy) return;
  S.view = 1; $('#hud').classList.add('off');
  const bk = await camTo(2.26, 1.50, -4.34, .20, .02, .95, 62);
  S.look = { y: 0, p: 0 };
  const bar = () => `<div><button class="btn p" data-y>📣 ヤッホー！</button><button class="btn b" data-r>🔔 手すりを たたく</button><button class="btn" data-z>${P.fovT < 40 ? 'もとの 大きさ' : '🔭 ぼうえんきょう'}</button><button class="btn" data-o>もどる</button></div>`;
  const onB = async b => {
    const d = b.dataset;
    if (d.y !== undefined) {
      say('ext_yahho', 2, { echo: true });
      big('ヤッホー！', 1);
      glyphs(V3(2.1, 1.6, -5.2), 14, '♪★✦', { sp: .7, vy: .6, s: .14, life: 1.8 });
      secretOn('yahho');
      toast('🏔️', 'ヤッホー…ホー…ホー…', '274かいの ビル街から 山びこが かえってきた！', { gold: 1 });
    } else if (d.r !== undefined) {
      sfx('railHit', { echo: true, v: .9 });
    } else if (d.z !== undefined) {
      P.fovT = P.fovT < 40 ? 62 : 18;
      UI.winbar(bar(), onB);
    } else if (d.o !== undefined) {
      UI.winOff(); S.look = { y: 0, p: 0 }; P.fovT = 60; await bk(); $('#hud').classList.remove('off'); S.view = 0;
    }
  };
  UI.winbar(bar(), onB);
}
/* ================= コピー機 ＆ ママへメール・紙ひこうき ================= */
let pn = 0; function paperTex(src) { if (src === 'D') return TX.draw; const t = canvasTex(400, 300, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 300); }); if (src[0] === '~') t.redraw((g) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, 400, 300); const l = src.slice(1).split('\n'); l.forEach((s, i) => text(g, s, 200, 150 + (i - (l.length - 1) / 2) * 62, 46, '#33241a', { max: 370 })); }); else { const i = new Image(); i.onload = () => t.redraw((g) => g.drawImage(i, 0, 0, 400, 300)); i.src = src; } return t; }
// 共有の超軽量 3D 紙ひこうき（4ポリゴン・使い回しで古いiPad負荷ゼロ！）
const pPlaneM = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, .14, -.11, .016, -.09, -.016, -.005, -.08,
    0, 0, .14, .016, -.005, -.08, .11, .016, -.09,
    0, 0, .14, -.016, -.005, -.08, 0, -.036, -.085,
    0, 0, .14, 0, -.036, -.085, .016, -.005, -.08
  ], 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, rawMat(0xfffdf5, { side: THREE.DoubleSide }));
  m.visible = false; m.raycast = () => { }; m.userData.noline = m.userData.keep = true;
  scene.add(m); return m;
})();
function flyPaperPlane(it) {
  if (S.planeFly || S.busy) return;
  if (!H.held || H.held.it !== it) return;
  S.planeFly = 1;
  H.held = null; ringM.visible = false;
  const o = it.o; o.visible = false; it.on = false;
  const start = camera.localToWorld(V3(0, -.08, -.34));
  const dir = camera.getWorldDirection(V3(0, 0, 0));
  const fwd = V3(dir.x, 0, dir.z); if (fwd.lengthSq() < .01) fwd.set(0, 0, -1); fwd.normalize();
  const right = V3(-fwd.z, 0, fwd.x);
  const bx = RM.zoneBox(RM.zoneAt(P.x, P.z));
  const clampP = v => { v.x = clamp(v.x, bx[0] + .30, bx[1] - .30); v.z = clamp(v.z, bx[2] + .30, bx[3] - .30); v.y = clamp(v.y, .14, Math.min(bx[4] - .22, 2.2)); return v; };
  const p0 = clampP(start.clone());
  const p1 = clampP(p0.clone().addScaledVector(fwd, 1.55).addScaledVector(right, .45).add(V3(0, .38, 0)));
  const p2 = clampP(p0.clone().addScaledVector(fwd, 2.25).addScaledVector(right, -.55).add(V3(0, .18, 0)));
  const p3 = clampP(p0.clone().addScaledVector(fwd, 1.15).addScaledVector(right, -.18));
  const landY = standY(p3.x, p3.z, 1.5) + (Math.hypot(p3.x - .42, p3.z - 3.55) < .98 ? .016 : 0);
  p3.y = landY + .016;
  const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
  const pt = V3(0, 0, 0), tg = V3(0, 0, 0);
  pPlaneM.visible = true;
  sfx('paperFly', { pos: p0, v: 1.05 });
  toast('✈️', 'しゅーーっ！ 紙ひこうきが とんだよ！', '', { ms: 2000 });
  secretOn('paperPlane');
  let spT = 0;
  tween(2.15, k => {
    curve.getPointAt(k, pt);
    curve.getTangentAt(k, tg).normalize();
    pPlaneM.position.copy(pt);
    pPlaneM.lookAt(pt.x + tg.x, pt.y + tg.y, pt.z + tg.z);
    pPlaneM.rotateZ(Math.sin(k * Math.PI * 2) * .45);
    if (k - spT > .14) { spT = k; glyphs(pt, 2, '✦', { sp: .16, vy: .15, s: .05, life: .65, hue: .14 }); }
    S.dirty = 2;
  }, ease.out).then(() => {
    pPlaneM.visible = false;
    o.position.set(p3.x, landY + .008, p3.z); o.rotation.set(-Math.PI / 2, 0, Math.atan2(tg.x, tg.z));
    o.visible = true; it.on = true;
    sfx('paper', { pos: p3, v: .7 });
    if (it.rec) {
      it.rec.p = o.position.toArray().map(v => +v.toFixed(3));
      it.rec.r = [o.rotation.x, o.rotation.y, o.rotation.z].map(v => +v.toFixed(3));
      if (!save.papers.includes(it.rec)) save.papers.push(it.rec);
      store();
    }
    S.planeFly = 0;
  });
}
function mkPaper(rec) { const o = I.makePaper(paperTex(rec.i)); scene.add(o); const id = 'paper' + pn++; const it = reg(id, o, { name: rec.name || 'いんさつした 紙', hold: true, wall: true, lay: true, temp: true, holdL: 'とる', heldL: '✈️ とばす', heldUse() { flyPaperPlane(it); }, tiltX: 0, lift: .02, use3L: 'すてる', use3() { H.held = null; ringM.visible = false; const k = save.papers.indexOf(rec); if (k >= 0) save.papers.splice(k, 1); store(); sfx('paper'); const a = o.position.clone(); tween(.5, q => { o.scale.setScalar(1 - q * .95); o.position.y = a.y - q * .5; }).then(() => unreg(id)); }, box: [.2, .15, .02, 0, 0, 0] }); it.rec = rec; return it; }
const printQ = [];
let trayStack = 0;
function printOut(src, free, opts = {}) {
  if (S.copy) {
    if (opts.queue) { printQ.push([src, free, opts]); return; }
    return toast('📠', 'いま コピーちゅう…');
  }
  S.copy = 1; const c = I.copier; sfx('copy', { pos: wp(c), v: 1.2 }); let n = 0; const bk = () => { if (!S.copy) return; I.copyLamp.color.set(n++ % 2 ? 0xffc22e : 0x4a3a10); later(.15, bk); }; bk();
  later(1.7, () => {
    const rec = { i: src, p: null, r: null, name: opts.name }; const it = mkPaper(rec), o = it.o; it.on = false;
    const z = c.localToWorld(V3(0, .262, .16)), n0 = V3(0, 0, 1).applyQuaternion(c.quaternion);
    const onTray = [...items.values()].filter(q => q.rec && q !== it && q.o.position.distanceTo(z) < .32).length;
    trayStack = onTray ? (trayStack + 1) % 8 : 0;
    const yOff = .004 + (onTray ? (trayStack + 1) * .0035 : 0);
    const xOff = onTray ? rnd(-.014, .014) : 0;
    o.rotation.set(-1.45, 0, onTray ? rnd(-.07, .07) : 0);
    tween(1.3, k => { o.position.copy(z).addScaledVector(n0, -.08 + k * .17); o.position.x += xOff; o.position.y = z.y + yOff; S.dirty = 2; }, ease.lin).then(() => {
      it.on = true; S.copy = 0; I.copyLamp.color.set(0x3dff8a); sfx('beep', { pos: wp(c) });
      toast(opts.ic || '📄', opts.title || '紙が 出てきたよ', opts.sub || '「とる」で もって、かべに はったり 紙ひこうきで とばせるよ！', { gold: !!opts.gold });
      if (!free) { count('copy'); checkAch(); }
      while (items.size && [...items.values()].filter(q => q.rec).length > 24) { const f = [...items.values()].find(q => q.rec && q !== it); const k = save.papers.indexOf(f.rec); if (k >= 0) save.papers.splice(k, 1); unreg(f.id); }
      if (printQ.length) { const nxt = printQ.shift(); later(.35, () => printOut(...nxt)); }
    });
  });
}
/* ---- ノートPC「ママへメール」カード描画・送信・おへんじ＆2078リモコン ---- */
function renderMailCard(mail, isReply = false) {
  const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300;
  const g = cv.getContext('2d');
  const styles = {
    pink: { bg: '#fff5f8', bd: '#e26a8f', hd: '#f9d4e0', ink: '#42202d', acc: '#d43a68', st: '🌸' },
    sky: { bg: '#f2f9ff', bd: '#458ad6', hd: '#cfe6ff', ink: '#1d324d', acc: '#2266b8', st: '⭐' },
    tea: { bg: '#fbf6e8', bd: '#c48628', hd: '#f3dfb4', ink: '#452b10', acc: '#b6301a', st: '🫖' },
    cyber: { bg: '#0c1f44', bd: '#56c2ff', hd: '#16356b', ink: '#eaf6ff', acc: '#ffe066', st: '✨' },
    reply: { bg: '#fff6f9', bd: '#e05882', hd: '#ffdce8', ink: '#3d1c29', acc: '#cf2a5c', st: '💐' }
  };
  const st = styles[isReply ? 'reply' : (mail.theme || 'pink')] || styles.pink;
  g.fillStyle = st.bg; g.fillRect(0, 0, 400, 300);
  g.strokeStyle = st.bd; g.lineWidth = 8; rr(g, 8, 8, 384, 284, 16); g.stroke();
  g.fillStyle = st.hd; rr(g, 16, 16, 368, 54, 10); g.fill();
  text(g, isReply ? '💐 ママからの おへんじ' : '✉️ ママへの メール', 28, 43, 22, st.acc, { a: 'left' });
  // 274F 切手スタンプ
  g.fillStyle = st.bg; rr(g, 326, 22, 50, 42, 6); g.fill();
  g.strokeStyle = st.bd; g.lineWidth = 2.5; rr(g, 326, 22, 50, 42, 6); g.stroke();
  text(g, st.st, 351, 37, 18, st.acc); text(g, '274F', 351, 55, 11, st.ink);
  // 宛先・件名
  text(g, isReply ? 'けんちゃんへ' : 'あてさき：ママ', 26, 92, 16, st.acc, { a: 'left' });
  text(g, mail.date || '', 374, 92, 13, st.ink, { a: 'right' });
  text(g, (isReply ? 'Re: ' : '') + (mail.sub || ''), 26, 118, 20, st.ink, { a: 'left', max: 348 });
  g.fillStyle = st.bd + '55'; g.fillRect(24, 134, 352, 2);
  // 日本語本文を枠内にきれいに折り返し描画
  const body = (isReply ? mail.reply : mail.body) || '';
  g.font = `800 18px ${FONT}`; g.fillStyle = st.ink; g.textAlign = 'left'; g.textBaseline = 'middle';
  const linesOut = [];
  for (const para of body.split('\n')) {
    let cur = '';
    for (const ch of [...para]) {
      if (g.measureText(cur + ch).width > 346) { linesOut.push(cur); cur = ch; }
      else cur += ch;
    }
    if (cur || !linesOut.length) linesOut.push(cur);
  }
  linesOut.slice(0, 4).forEach((ln, idx) => g.fillText(ln, 26, 158 + idx * 27, 348));
  text(g, isReply ? 'ママより 💐' : 'けんちゃんより ❤️', 372, 272, 18, st.acc, { a: 'right' });
  let u = cv.toDataURL('image/webp', .82);
  if (!u.startsWith('data:image/webp')) u = cv.toDataURL('image/jpeg', .85);
  return u;
}
function makeMomReply(sub, body) {
  const s = `${sub} ${body}`;
  if (/だいすき|すき|ありがとう|❤️|💕/.test(s)) return 'けんちゃん ありがとう💕 ママも けんちゃんの こと 世界で いちばん だいすきだよ！';
  if (/おやつ|ケーキ|こうちゃ|紅茶|おなか|たべ|🍰|🫖/.test(s)) return 'きょうの おやつは イチゴケーキと あったか日東こうちゃに しようね🍰🫖 楽しみにしててね！';
  if (/市川|JCT|くるま|バス|パトカー|しょうぼう|かいだん|階段|274|🚒|🪜/.test(s)) return '274かいから かいだんや 市川JCTを たんけんしたの！？ すごいね！ また いっぱい おはなし きかせてね🛣️✨';
  if (/パパ/.test(s)) return 'パパ また こたつで のんびりしてない？😄 けんちゃん パパとも いっぱい あそんでね！';
  if (/はみがき|おふろ|せんたく|おてつだい|ピカピカ|🪥/.test(s)) return 'えらいね〜！！ ぴかぴか けんちゃんに ママから はなまる 100てんだよ💮✨';
  if (/さんすう|クイズ|144|円|π|けいさん/.test(s)) return 'さんすう がんばってるんだね！ けんちゃん はかせ みたいで かっこいいよ🎓💯';
  return pick([
    'すてきな メールを ありがとう💐 けんちゃんの おうち、とっても たのしそうだね！',
    'メール とどいたよ〜💌 けんちゃん 元気に あそんでるかな？ また おくってね❤️',
    '2078年の ノートPCから すごいね✨ ママ コピーしたお手紙 だいじに かざるね🌸'
  ]);
}
function printMail(mail, isReply = false) {
  const url = renderMailCard(mail, isReply);
  printOut(url, false, {
    queue: true, gold: true, ic: isReply ? '💐' : '🖨️',
    name: isReply ? 'ママからの おへんじ' : 'ママへの メール',
    title: isReply ? 'コピー機から ママのおへんじが 出てきたよ！' : 'コピー機から ママへのメールが 出てきたよ！',
    sub: 'つくえの 右したから とって、かべに はったり 紙ひこうきで とばせるよ！'
  });
}
function sendMomMail({ sub, body, theme }) {
  const date = `${T.y}年${T.m}月${T.d}日`;
  const rec = { id: Date.now(), sub, body, theme, date, reply: '', unread: false };
  save.mails = [rec, ...(save.mails || [])].slice(0, 20);
  count('mail'); store();
  const p = wp(I.pc);
  sfx('pcType', { pos: p, v: 1.0 });
  later(.38, () => sfx('mailSend', { pos: p, v: 1.05 }));
  sparkle(p.clone().add(V3(0, .18, 0)), 22);
  glyphs(p.clone().add(V3(0, .20, 0)), 8, '✉♥★', { sp: .45, vy: .95, s: .07, life: 1.3 });
  S.pcMailFx = 3.2; pcN = -1;
  toast('📤', 'ママへ メールを おくったよ！', 'コピー機から プリントアウト されるよ！', { gold: 1 });
  // すぐにコピー機からメールが印刷されて出てくる！
  later(.55, () => printMail(rec, false));
  // 4.5秒後にママから温かいおへんじが届く！
  later(4.8, () => {
    rec.reply = makeMomReply(sub, body);
    rec.unread = true;
    S.mailUnread = (save.mails || []).filter(m => m.reply && m.unread).length;
    store(); pcN = -1;
    const pcP = wp(I.pc);
    sfx('mailRecv', { pos: pcP, v: 1.1 });
    sparkle(pcP.clone().add(V3(0, .22, 0)), 26);
    glyphs(pcP.clone().add(V3(0, .22, 0)), 10, '♥★✦', { sp: .4, vy: .85, s: .08, life: 1.4, hue: .95 });
    toast('💌', 'ママから おへんじが とどいたよ！', 'ノートPCで よんで、コピー機で いんさつ できるよ！', { gold: 1, ms: 4600 });
    say('find1', 1);
  });
  secretOn('mamaMail');
  if (!save.got.mamaCharm) later(2.4, () => got('mamaCharm', 'ママへ メールを おくったよ'));
  checkAch();
}
function pcRemote(cmd) {
  sfx('beep', { pos: wp(I.pc) });
  if (cmd === 'party') {
    S.rainbow = 12; party(12); O.setTower('rainbow'); O.fireworks(12); UI.confetti(120); jingle('fan'); say('dance', 1);
    toast('🎉', '2078 パーティーモード スタート！', 'おへやも スカイツリーも にじいろに 光るよ！', { gold: 1 });
    later(13, () => O.setTower(save.set.tower));
  } else if (cmd === 'robo') {
    rb.x = clamp(P.x, RM.R.x0 + .35, RM.R.x1 - .35); rb.z = clamp(P.z, RM.C.z1 + .35, RM.R.z1 - .6); rb.go = 1;
    S.rob = 2.6;
    const rp = wp(F.robo);
    sfx('robo', { pos: rp, v: 1.1 }); sparkle(rp.clone().add(V3(0, .15, 0)), 22);
    const n = 2 + Math.random() * 98 | 0;
    toast('🤖', `そうじロボ「了解ロボ！ ${n}＝${isP(BigInt(n)) ? 'そすう' : factorS(n)} ロボ！」`, 'くるくるダンスしながら かけつけるよ！');
    if (Math.random() < .35) later(1.0, () => gem(scene, rp.clone().add(V3(0, .12, 0))));
  } else if (cmd === 'cat') {
    EV.cat[1]();
    toast('🐈‍⬛', 'まどの ねこを おやつで よんだよ！', 'まどの そとを 見てみてね！');
  } else if (cmd === 'ufo') {
    EV.ufo[1]();
    toast('🛸', 'UFOを そらに よんだよ！', 'まどの そとを とんでるよ！');
  } else if (cmd === 'fw') {
    O.fireworks(12); count('fw'); say('hanabi', 1);
    toast('🎆', 'ドーン！ スカイツリーの そらに 花火！', 'まどの そとを 見てみてね！', { gold: 1 });
  } else if (cmd === 'planet') combos.planet(); else if (cmd === 'disco') combos.disco(); else if (cmd === 'train') trainGo(); else if (cmd === 'balloon') balloonParty(); else if (cmd === 'creDance') creDance();
}
function pcUse() { act('pc') || openPcPanel(); }
function openPcPanel() {
  sfx('pcType', { pos: wp(I.pc), v: .7 });
  const startTab = S.mailUnread > 0 ? 1 : 0;
  UI.pcPanel({
    onSend: sendMomMail,
    onPrint: printMail,
    onReadInbox() {
      let ch = 0;
      for (const m of (save.mails || [])) if (m.unread) { m.unread = false; ch = 1; }
      if (ch) { S.mailUnread = 0; store(); pcN = -1; }
    },
    onRemote: pcRemote,
    onWeather(w) { O.setWeather(w); if (w === 'thunder') later(1.2, O.lightning); },
    onTime(m) { T.min = m; api.timeSet(); }
  }, startTab);
}
async function kotatsuEnter() {
  if (S.inKotatsu || S.busy || S.view || S.sit || S.inTub) return;
  S.inKotatsu = 1;
  sfx('rustle', { pos: wp(F.kotatsu) });
  secretOn('kotatsu'); checkAch();
  const bk = await camTo(1.06, .74, 3.55, Math.PI / 2, -.20, .95, 64);
  S.look = { y: 0, p: 0 };
  toast('🍊', 'ぽかぽか〜！ こたつに はいったよ', 'みかんや 日東こうちゃで ぬくぬく しよう！', { ms: 2600 });
  const bar = () => '<div><button class="btn" data-m>🍊 みかんを たべる</button><button class="btn" data-t>🫖 日東こうちゃ</button><button class="btn b" data-n>😌 ぬくぬくする</button><button class="btn p" data-o>でる</button></div>';
  UI.winbar(bar(), async b => {
    const d = b.dataset;
    if (d.m !== undefined) {
      sfx('pop'); sfx('sip', { rate: 1.3, v: .6 }); count('mikan');
      glyphs(V3(.42, .52, 3.55), 8, '🍊♥♪', { sp: .35, vy: .7, s: .06, life: 1.1 });
      toast('🍊', 'もぐもぐ… こたつの みかん さいこう！', '', { ms: 1800 });
      say('oishii', 0);
    } else if (d.t !== undefined) {
      sfx('sip'); glyphs(V3(.42, .55, 3.55), 8, '♨♥♪', { sp: .3, vy: .7, s: .06, life: 1.1 });
      toast('🫖', 'ずずっ… あったか 日東こうちゃ ほっとする〜！', '', { ms: 1800 });
    } else if (d.n !== undefined) {
      sfx('rustle', { v: .6 });
      sparkle(V3(.42, .55, 3.55), 16);
      toast('😌', pick([
        'こたつって 出られなく なるよね〜…',
        papaUpHere() ? 'パパ「けんちゃん、こたつ あったかいなあ〜」' : '274かいの おへやは ぽかぽか てんごく！',
        'ずんだもん「ぬくぬく さいこう なのだ〜！」'
      ]), '', { ms: 2200 });
    } else if (d.o !== undefined) {
      UI.winOff(); S.look = null; P.fovT = 60; sfx('rustle', { v: .7 });
      await bk(); S.inKotatsu = 0; unstick();
    }
  });
}
/* ================= ブロック ================= */
const bGeo = box(.1, .1, .1, M.white, 0, 0, 0, { r: .006 }).geometry, bT = canvasTex(64, 64, g => { for (let i = 0; i < 64; i++) { const v = 205 + (i * 73 % 50); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect((i % 8) * 8, (i >> 3) * 8, 8, 8); } }); bT.magFilter = THREE.NearestFilter; const bM = F.BLOCKC.map(c => mat(c, { map: bT, roughness: .75 })); let bn = 0, bcol = 0; { const p = bGeo.attributes.position, n = bGeo.attributes.normal, u = bGeo.attributes.uv; for (let i = 0; i < p.count; i++) { const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], m = a.indexOf(Math.max(...a)); u.setXY(i, (m === 0 ? p.getZ(i) : p.getX(i)) * 10 + .5, (m === 1 ? p.getZ(i) : p.getY(i)) * 10 + .5); } }
function mkBlock(c, p) { const o = group(mesh(bGeo, bM[c])); if (p) o.position.set(...p); scene.add(o); const id = 'b' + bn++; const it = reg(id, o, { name: 'ブロック', hold: true, block: true, pad: 0, use3L: 'しまう', use3() { H.held = null; unreg(id); saveBlocks(); sfx('put'); } }); it.c = c; return it; }
const blocks = () => [...items.values()].filter(i => i.block); function saveBlocks() { if (S.busy) return; save.blocks = blocks().filter(b => !(H.held && H.held.it === b)).map(b => [...b.o.position.toArray().map(v => Math.round(v * 1e3) / 1e3), b.c]); store(); }
function newBlock() { if (blocks().length >= 90) { toast('🧱', 'ブロックは 90こ まで', '「しまう」で へらせるよ'); return; } const it = mkBlock(bcol, wp(F.blockBox).add(V3(0, .35, 0)).toArray()); hold(it); } function blockUI() { UI.choose('なにいろの ブロック？', F.BLOCKC.map((c, i) => ({ sw: '#' + new THREE.Color(c).getHexString(), n: ['木', '石', '草', 'レンガ', '金', '空', '雪', 'まほう'][i], i })), x => { bcol = x.i; UI.close(); if (H.held && H.held.it.block) { const h = H.held.it; H.held = null; unreg(h.id); } later(.05, newBlock); }, { m: 100 }); }
/* ================= TNT ================= */
let fuseS = null; const sparkP = V3(0, 0, 0); export function ignite() {
  if (S.busy) return; S.busy = 1; const hd = H.held && H.held.it.id === 'tnt' ? H.held.from : null; S.tb = hd || { p: I.tnt.position.clone(), r: I.tnt.rotation.clone() }; count('tnt'); S.fuse = 3; fuseS = sfx('fuse', { pos: wp(I.tnt) }); sfx('swS'); const n = v => { big(v); say('c' + v, 2); sfx('key2', { rate: 1.1 + (3 - v) * .15 }); squash(I.tnt, .12); }; n(3); later(1, () => n(2)); later(2, () => n(1)); later(3, boomNow);
}
function rollBoom() { const e = Object.entries(DT.BOOMS); let s = e.reduce((a, [, x]) => a + x[2] * 1, 0), r = Math.random() * s; if (Math.random() < .35) { const un = e.filter(([k]) => !save.boom[k]); if (un.length) return pick(un)[0]; } for (const [k, x] of e) if ((r -= x[2]) < 0) return k; return 'don'; } export const force = { boom: null };
function boomNow() {
  const k = force.boom || rollBoom(), [ic, name] = DT.BOOMS[k]; S.fuse = 0; fuseS && fuseS.stop(); if (H.held && H.held.it.id === 'tnt') { const o = I.tnt; H.held = null; o.traverse(c => { if (c.userData.blob) c.visible = true; }); } bodies.forEach(b => { if (b.o === I.tnt) bodies.delete(b); }); const c = wp(I.tnt).add(V3(0, .08, 0)); force.boom = null; const nw = !save.boom[k]; save.boom[k] = (save.boom[k] || 0) + 1; store(); later(1.1, () => { toast(ic, name, nw ? 'ばくはつ ずかんに のったよ' : `${save.boom[k]}かいめ`); if (nw) dot(); checkAch(); });
  const Rr = [0xe0342a, 0xffc23d, 0xff7a2a, 0xffffff, 0x8a4e26]; if (k === 'dud') { sfx('dud', { pos: c }); burst(c, 14, [0x777777, 0xaaaaaa], .7, { g: -.4, life: 1.6, s: .05 }); say('dud', 2); return later(1.8, () => { S.busy = 0; }); }
  const pw = { pon: 1.4, don: 3.2, dokka: 4.6, super: 6, conf: 2.2, hanabi: 2.2, mikan: 2, nums: 2.6, zero: 1.5, afro: 3.4, rainbow: 2.6, doodle: 2, giant: 2, tiny: 2 }[k], loud = pw > 4 ? 'boomL' : pw > 2.1 ? 'boom' : 'boomS'; sfx(loud, { v: .9 }); if (pw > 2) later(.22, () => sfx('boing', { v: .5 })); P.shake = Math.min(1.25, .3 + pw * .16); UI.fx('wh', 700); burst(c, 40 + pw * 26, k === 'rainbow' || k === 'hanabi' ? [0xff4d4d, 0xffc23d, 0x59d66b, 0x4db4ff, 0xb06bff] : Rr, 1.5 + pw * .8, { s: .03 + pw * .006, life: 3.2 }); glyphs(c, 14, '★✦', { sp: pw * .6, vy: 2.4, s: .16, life: 1.4, hue: .12 }); S.boomL = .7;
  let hold0 = 2.6; if (k !== 'pon') blast(c, pw, k); else blast(c, 1.1, k, .7); if (k !== 'pon') later(.35, () => say(k === 'afro' ? 'afro' : k === 'zero' ? 'fuwa' : 'boom', 2));
  if (k === 'super') { UI.fx('wh', 700); later(.5, () => { P.shake = 1; sfx('boom', { v: .5 }); burst(V3(.2, 1.4, 2), 90, Rr, 5, { life: 3 }); }); hold0 = 3.6; }
  if (k === 'hanabi') { O.fireworks(7); for (let i = 0; i < 9; i++) later(.4 + i * .45, () => { const p = V3(rnd(-1.4, 1.5), rnd(1.1, 2.1), rnd(.9, 3)), h = Math.random(); burst(p, 26, [new THREE.Color().setHSL(h, 1, .6), new THREE.Color().setHSL((h + .15) % 1, 1, .65)], 2.4, { s: .022, g: 2.2, life: 1.3, up: 1 }); sfx('fwPop', { v: .35, pos: p, rate: 1.4 }); }); hold0 = 5; }
  if (k === 'conf') { UI.confetti(130); burst(V3(.1, 2.2, 1.8), 220, [0xff4d74, 0xffc23d, 0x59d66b, 0x4db4ff, 0xb06bff, 0xffffff], 1.8, { s: .05, g: .9, life: 6, flat: 1, up: .3, spread: 40 }); jingle('fan'); hold0 = 4; }
  if (k === 'mikan') { const l = []; for (let i = 0; i < 30; i++) later(.3 + i * .09, () => { const m = F.makeMikan(); m.position.set(rnd(-1.5, 1.6), 2.3, rnd(.7, 3.6)); scene.add(m); l.push(m); launch(m, V3(rnd(-1, 1), 0, rnd(-1, 1)), { r: .035, life: 5 }); }); later(6, () => l.forEach((m, i) => later(i * .03, () => { sparkle(m.position, 2); sfx('pop', { v: .25 }); scene.remove(m); }))); hold0 = 5.6; }
  if (k === 'nums') { glyphs(c, 110, '0123456789π', { sp: 2.6, vy: 3, s: .2, life: 4.5, g: 3.2, b: 1 }); for (let i = 0; i < 16; i++) chirp(pick([0, 4, 7, 12, 16, 19]), .35, .3 + i * .16); hold0 = 4; } if (k === 'zero') { G.g = -.25; later(6, () => { G.g = 9.8; sfx('slide'); }); hold0 = 7.6; sfx('slideUp'); } if (k === 'afro') { UI.fx('soot', 6000); UI.fx('afro', 6000, AFRO); hold0 = 3; } if (k === 'rainbow') { S.rainbow = 7; party(8); O.setTower('rainbow'); later(9, () => O.setTower(save.set.tower)); hold0 = 4; }
  if (k === 'doodle') { later(.5, () => doodle(1, true)); hold0 = 3; later(10, () => S.dood && !S.glass && doodle(0)); } if (k === 'giant') later(.8, () => sizeUp(1.45, 12)); if (k === 'tiny') later(.8, () => sizeUp(.34, 12)); later(hold0, restore);
}
const AFRO = `<svg viewBox="0 0 800 420">${Array.from({ length: 46 }, (_, i) => { const a = i / 46 * 3.4 - .13, r = 300 + (i * 37 % 26); return `<circle cx="${400 - Math.cos(a) * r * 1.2}" cy="${40 + Math.sin(a) * r}" r="${52 + i * 13 % 22}" fill="${i % 2 ? '#1d1512' : '#2a1e19'}"/>`; }).join('')}<ellipse cx="400" cy="20" rx="370" ry="318" fill="#231915"/></svg>`;
let home = []; function blast(c, pw, k, rad = 9) { home = []; for (const it of items.values()) { if (it.temp && !it.rec || !it.hold || it.furn || it.wallfix || (H.held && H.held.it === it) || !visible(it.o) || it.busy) continue; const o = it.o, p = wp(o), d = p.distanceTo(c); if (d > rad || (it.id === 'mido' && mi.st !== 'home')) continue; if (o.parent !== scene) scene.attach(o); home.push(it.id === 'tnt' ? [it, S.tb.p, S.tb.r] : [it, o.position.clone(), o.rotation.clone()]); o.traverse(q => { if (q.userData.blob) q.visible = false; }); const v = p.sub(c); if (it.id === 'tnt') v.set(rnd(-.4, .4), 1, 1); v.y = Math.abs(v.y) * .5 + .55; v.z = Math.abs(v.z) * .6 + .1; v.normalize().multiplyScalar(pw * rnd(.7, 1.15) / (1 + d * .3)); v.y += pw * .35; if (k === 'zero') v.multiplyScalar(.35); launch(o, v, { r: Math.max(.03, Math.min(it.size.x, it.size.y, it.size.z) / 2), life: 30 }); } if (pw > 1.3) { for (const id in I.drawers) if (!I.drawers[id].userData.open) later(rnd(.2), () => { slide(id, 1, 1); sfx('drawerO', { v: .4 }); }); for (const f of Object.values(F.furn)) { const o = f.o; tween(.5, q => { o.position.y = Math.abs(Math.sin(q * 9)) * .06 * (1 - q) * pw / 3; }).then(() => o.position.y = 0); } if (Math.random() < .5) S.flick = .8; I.clock.userData.sw = 1; } }
async function restore() { if (G.g < 0) return later(.5, restore); sfx('rewind'); const l = home; home = []; bodies.clear(); for (const id in I.drawers) if (I.drawers[id].userData.open) slide(id, 0, 1); await tween(1.15, () => { S.dirty = 2; }, ease.lin); const js = l.map(([it, p, r]) => { const o = it.o, a = o.position.clone(), q0 = o.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(r), d = rnd(.5, .9); return tween(d, k => { o.position.lerpVectors(a, p, k); o.position.y += Math.sin(k * Math.PI) * .25; o.quaternion.slerpQuaternions(q0, q1, k); S.dirty = 2; }, ease.io).then(() => { o.position.copy(p); o.rotation.copy(r); o.traverse(q => { if (q.userData.blob) q.visible = true; }); }); }); await Promise.all(js); jingle('good'); sparkle(wp(I.tnt).add(V3(0, .2, 0)), 14); say('moto', 1); S.busy = 0; if (Math.random() < .1) gotRare(); }
/* ================= 絵の世界 ================= */
export async function doodle(on, tmp) { if (S.dmv) return; S.dmv = 1; sfx('crayon'); U.uPO.value.copy(camera.position); if (on) { S.dood = 1; setLines(true); U.uPaint.value = 7; jingle('magic'); await tween(1.8, k => { U.uPaint.value = 8 * (1 - k) - 1; S.dirty = 2; }, ease.io); say('doodle', 1); if (!tmp) secretOn('doodle'); } else { jingle('down'); await tween(1.8, k => { U.uPaint.value = 8 * k - .5; }, ease.io); U.uPaint.value = 99; setLines(false); S.dood = 0; say('doodleoff', 0); } S.dmv = 0; }
api.doodle = () => { S.glass = S.dood ? 0 : 1; doodle(S.dood ? 0 : 1); };
/* ================= ひみつの演出 ================= */
export function numRain(sec, ch = '0123456789') { for (let i = 0; i < sec * 5; i++) later(i * .2, () => { glyphs(V3(.05, 2.3, 2), 5, ch, { area: 1.8, sp: .1, vy: 0, s: .17, g: 1.6, life: 3, b: 1 }); if (i % 3 === 0) chirp(pick([0, 2, 4, 7, 9, 12, 14, 16]), .25); }); }
const planetG = group(); planetG.visible = false; scene.add(planetG); { const PC = [[0xffd36b, .11, .0], [0xb8a08a, .03, .5], [0xe8b56a, .045, .72], [0x4d9bff, .05, .95], [0xe0603a, .04, 1.18], [0xd9a878, .095, 1.5], [0xe6cf9a, .08, 1.85]]; PC.forEach(([c, r, d], i) => { const p = group(); const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), i ? mat(c, { emissive: c, emissiveIntensity: .35 }) : new THREE.MeshBasicMaterial({ color: c })); b.position.x = d; p.add(b); if (i === 6) { const t = new THREE.Mesh(new THREE.RingGeometry(.105, .16, 40), new THREE.MeshBasicMaterial({ color: 0xd9c08a, side: THREE.DoubleSide, transparent: true, opacity: .8 })); t.rotation.x = 1.2; t.position.x = d; p.add(t); } p.userData.s = i ? 1.1 / (i + .6) : 0; planetG.add(p); }); const g = new THREE.BufferGeometry(), a = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const q = rnd(6.28), h = Math.acos(rnd(-.4, 1)), r = rnd(1.7, 2.1); a.set([Math.sin(h) * Math.cos(q) * r, Math.cos(h) * r * .55, Math.sin(h) * Math.sin(q) * r], i * 3); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); planetG.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfeaff, size: .013, transparent: true, depthWrite: false }))); planetG.position.set(.1, 1.45, 2.2); planetG.traverse(o => o.raycast = () => { }); }
const combos = {
  async planet() { secretOn('planet'); say('planet', 2); S.planet = 22; planetG.visible = true; jingle('magic'); await tween(1.4, k => planetG.scale.setScalar(k)); },
  async orch() { secretOn('orch'); say('orch', 2); party(15); const ids = ['fuku', 'den', 'hon']; await wait(.8); for (let i = 0; i < 20; i++) { const id = ids[i % 3], d = I.drawers[id], u = d.userData; if (!u.mv) { u.mv = 1; const b = d.position.z, v = u.open ? -.2 : .2; tween(.62, k => { d.position.z = b + Math.sin(k * Math.PI) * v; S.dirty = 2; }, ease.lin).then(() => u.mv = 0); } glyphs(wp(d).add(V3(0, .1, .35)), 4, '♪', { sp: .4, vy: 1, s: .11, life: 1.2 }); sfx('put', { v: .4, rate: 1 + i % 3 * .25 }); await wait(.435); } for (const id of ids) slide(id, 0); if (Math.random() < .5) gotRare(); },
  ame() { secretOn('ame'); say('ame', 2); numRain(9); }, async disco() { discoGo(); }, async dance() { secretOn('dance'); say('dance', 2); party(13); S.rainbow = 13; const l = [I.mug, I.alarm, I.mido, I.tnt, I.calc, I.pc, F.plant, F.robo]; for (let i = 0; i < 28; i++) { l.forEach((o, j) => { if (H.held && H.held.it.o === o) return; const y = o.position.y, r = o.rotation.y; tween(.4, k => { o.position.y = y + Math.abs(Math.sin(k * Math.PI)) * .05 * ((i + j) % 2 ? 1 : .4); o.rotation.y = r + Math.sin(k * 6.283) * .35 * (j % 2 ? 1 : -1); S.dirty = 2; }, ease.lin).then(() => { o.position.y = y; o.rotation.y = r; }); }); if (i % 4 === 0) glyphs(V3(0, 1.5, RM.C.z1 + .05), 6, '♪♥★', { area: .8, sp: .3, vy: .8, s: .12, life: 1.4 }); await wait(.435); } }
};
/* ================= トイレ・出口・274かい・キッチン ================= */
const openS = RM.solid(RM.DOOR.x + RM.DOOR.w / 2, RM.R.x1, .02, .84, 2); openS.on = false; let doorV = 0; export function doorUse(v = doorV ? 0 : 1) { if (S.door) return; S.door = 1; doorV = v; const a = RM.door.rotation.y, b = v ? 1.75 : 0; sfx(v ? 'doorO' : 'doorC', { pos: V3(RM.DOOR.x, 1, 0) }); if (v && P.z > 0 && P.z < .95 && P.x > RM.DOOR.x - .75) slideTo(Math.min(P.x, RM.DOOR.x - .05), 1.3); RM.doorSolid.on = !v; openS.on = !!v; tween(v ? .95 : .34, k => { RM.door.rotation.y = lerp(a, b, k); S.dirty = 2; }, v ? ease.io : k => k * k).then(() => { S.door = 0; if (!v) { P.shake = Math.max(P.shake, .15); unstick(); } }); }
let kn = 0, knT = 0; function knock() { sfx('knock', { pos: V3(RM.DOOR.x, 1.2, 0) }); const now = performance.now(); if (now - knT > 9000) kn = 0; knT = now; if (++kn >= 3) { kn = 0; later(1.3, () => { S.wc = 0; secretOn('hanako'); say('hanako', 2); toast('👻', '「は〜い…」', 'だれも いないはず なのに…'); later(2.2, () => { doorUse(1); S.wc = 1; sfx('swS', { pos: V3(TCX, 1, -1) }); }); }); } else later(1, () => { if (Math.random() < .5) say('haitte', 1); else toast('🚪', 'しーん…'); }); }
let fN = 0, fT = 0; function flushW() { if (S.fl) return; S.fl = 1; sfx('flush', { pos: V3(TCX, .5, -1.6), v: 1.2 }); const h = F.wc.flush; tween(.3, k => h.rotation.x = Math.sin(k * Math.PI) * .7); count('flush'); checkAch(); const w = F.wc.water, s = F.wc.swirl; tween(3.4, k => { s.rotation.z = -k * 26; s.material.opacity = Math.sin(k * Math.PI) * .85; w.position.y = .255 - Math.sin(clamp(k * 1.2, 0, 1) * Math.PI) * .06; s.position.y = w.position.y + .002; }, ease.lin).then(() => S.fl = 0); const n = performance.now(); if (n - fT > 14000) fN = 0; fT = n; if (++fN >= 3) { fN = 0; later(3.2, duckUp); } }
const duck = F.makeDuck(); duck.visible = false; scene.add(duck); function duckUp() { if (duck.visible) return; lidTo(1); secretOn('duck'); duck.visible = true; const c = V3(TCX, .3, -1.54); sfx('slideUp'); for (let i = 0; i < 4; i++) later(.5 + i * .7, () => sfx('quack', { pos: c, rate: rnd(.9, 1.2) })); say('duck', 2); burst(c, 30, [0x9fd4e8, 0xd8f1fa], 1.8, { s: .02, life: 1.2 }); tween(3.6, k => { duck.position.set(c.x + Math.sin(k * 20) * .04, c.y + Math.sin(k * Math.PI) * .55, c.z); duck.rotation.y = k * 14; }, ease.lin).then(() => { duck.visible = false; sfx('pop'); if (!save.got.duck) got('duck'); }); }
let lidV = 0; function lidTo(v) { if (lidV === v) return; lidV = v; const l = F.wc.lid, a = l.rotation.x, b = v ? -1.75 : 0; sfx('putm', { pos: V3(TCX, .5, -1.6), rate: v ? .8 : .6 }); tween(.45, k => l.rotation.x = lerp(a, b, k), v ? ease.out : ease.bounce); } function sit() { lidTo(1); S.sit = 1; let n = 0; later(.3, async () => { const bk = await camTo(TCX, .88, -1.42, Math.PI, -.05, .8); H.held || UI.winbar('<div><button class="btn p" data-u>ふんばる！</button><button class="btn" data-o>おりる</button></div>', async b => { if (b.dataset.o !== undefined) { UI.winOff(); await bk(); S.sit = 0; return; } n++; P.shake = .35; sfx('squeak', { rate: .5 + n * .1 }); big(['うーん！', 'うーーん！', 'もうちょっと！'][Math.min(2, n - 1)], 1); if (n >= 3) { UI.winOff(); later(.8, async () => { sfx('pop', { rate: .6 }); jingle('fan'); big('すっきり！', 1); say('sukkiri', 2); count('unchi'); glyphs(camera.localToWorld(V3(0, 0, -1)), 14, '★♪♥', { sp: .5, vy: .8, s: .13 }); await wait(1.4); await bk(); S.sit = 0; toast('🧻', 'つぎは…', 'ながして、手を あらおう！'); }); } }); }); }
// 出口ドア（274かい ろうかへ）
let exitV = 0;
function exitDoorUse(v = exitV ? 0 : 1) {
  if (S.exitD) return; S.exitD = 1; exitV = v;
  const a = RM.exitDoor.rotation.y, b = v ? 1.55 : 0;
  sfx(v ? 'doorO' : 'doorC', { pos: V3(RM.EXIT.x, 1, 0), rate: .95 });
  RM.exitSolid.on = !v;
  tween(v ? .85 : .36, k => { RM.exitDoor.rotation.y = lerp(a, b, k); S.dirty = 2; }, v ? ease.io : k => k * k).then(() => {
    S.exitD = 0;
    if (v && !S.hallTip) { S.hallTip = 1; toast('🚪', 'ここは 274かいの ろうか！', 'エレベーターと、外に出る そとかいだんが あるよ'); }
    if (!v) unstick();
  });
}
// 274F（最上階）⇄ 1F（市川JCTまえ）フロア切替＆エレベーター（274Fと1Fの2ボタンのみ）
let elevOpen = 0, elevFl = 274;
function drawElev(fl, dir = '') {
  const fn = (g, W, H) => { g.fillStyle = '#090d14'; g.fillRect(0, 0, W, H); text(g, `${dir ? dir + ' ' : ''}${fl}F`, W / 2, H / 2 + 3, 56, dir ? '#7dffb2' : '#ffcf5c', { max: W - 20 }); };
  F.elev.indTex.redraw(fn); F.elev.inTex.redraw(fn);
  if (!dir && F.elev.drawPanel) F.elev.drawPanel(fl);
}
function setFloor(fl, via = 'elev') {
  if (S.floor === fl && (fl === 1 || S.stairFl === 274)) return;
  const prev = S.floor;
  S.floor = fl; RM.floorState.fl = fl;
  if (fl === 1) {
    JCT.initJct(register1F);
    if (prev !== 1) {
      for (const c of scene.children) {
        if (c.userData.shared || c === RM.floor1 || c === RM.elevCab || (H.held && H.held.it.o === c)) continue;
        c.userData._v274 = c.visible; c.visible = false;
      }
    }
    RM.floor1.visible = true; RM.elevCab.visible = true;
    S.stairFl = 1; RM.floorState.stairFl = 1;
    updateStairHud(false, 1);
    count('jctVisit'); checkAch();
    O.setGroundMode(true);
    elevFl = 1; drawElev(1, '');
    if (via === 'stairs') {
      P.x = 2.75; P.y = 0; P.z = -3.25; P.yaw = Math.PI; P.pitch = .06;
    } else {
      P.x = clamp(P.x, .12, .78); P.y = 0; P.z = clamp(P.z, -5.42, -4.78); P.yaw = Math.PI; P.pitch = .04;
    }
  } else {
    RM.floor1.visible = false;
    for (const c of scene.children) {
      if (c.userData._v274 !== undefined) { c.visible = c.userData._v274; delete c.userData._v274; }
    }
    S.stairFl = 274; RM.floorState.stairFl = 274;
    RM.extTopCap.visible = true; RM.extMid.visible = false; RM.extDoor.visible = true;
    F.stairs.bonus.visible = false; updateStairHud(false, 274);
    O.setGroundMode(false); O.setAltOffset(0);
    elevFl = 274; drawElev(274, '');
    if (via === 'stairs') {
      P.x = 2.25; P.y = 0; P.z = -3.39; P.yaw = Math.PI / 2; P.pitch = 0;
    } else {
      P.x = clamp(P.x, .12, .78); P.y = 0; P.z = clamp(P.z, -5.42, -4.78); P.yaw = Math.PI; P.pitch = 0;
    }
  }
  P.vy = 0; P.ground = true; unstick(); S.dirty = 5;
}
async function elevDoor(v) {
  if (elevOpen === v && !S.elMv) return;
  elevOpen = v; const la = F.elev.doorL.position.x, ra = F.elev.doorR.position.x;
  const lb = v ? -.19 : .225, rb = v ? 1.09 : .675;
  sfx(v ? 'drawerO' : 'drawerC', { pos: V3(.45, 1, -4.5), rate: .75, v: .7 });
  if (v) F.elev.solid.on = false;
  await tween(.85, k => { F.elev.doorL.position.x = lerp(la, lb, k); F.elev.doorR.position.x = lerp(ra, rb, k); }, ease.io);
  if (!v) { F.elev.solid.on = true; unstick(); }
}
async function elevCall() {
  if (S.elMv) return;
  F.elev.callLamp.color.set(0xffcf40); sfx('beep', { pos: V3(.45, 1.5, -4.5) });
  if (!elevOpen) { await elevDoor(1); toast('🛗', `${S.floor}かいに とうちゃく！`, 'なかに はいって ボタンを おしてね'); }
  else { await elevDoor(0); }
  F.elev.callLamp.color.set(0x554822);
}
function elevPanel() {
  if (S.elMv) return;
  const FL = [
    { ic: '🏠', n: '274F（さいじょうかい）', fl: 274, msg: 'けんちゃんハウスの 最上階だよ！' },
    { ic: '🛣️', n: '1F（市川JCT）', fl: 1, msg: 'ドアの むこう、目のまえに 市川JCTが あるよ！' },
  ];
  UI.choose(`エレベーター（いま ${elevFl}F）`, FL, async x => {
    UI.close(); if (S.elMv) return;
    if (x.fl === elevFl) { if (!elevOpen) await elevDoor(1); return toast('🛗', `${x.fl}F に いるよ`, x.msg); }
    S.elMv = 1;
    // 外から押したときも安全にかごの中へ誘導してからドアを閉める
    if (P.z > -4.55) { P.x = .45; P.z = -5.05; }
    await elevDoor(0);
    const dir = x.fl > elevFl ? '▲' : '▼', from = elevFl, steps = 26;
    const s = sfx('drone', { v: .26, rate: dir === '▲' ? .85 : .68 });
    for (let i = 1; i <= steps; i++) {
      elevFl = Math.round(lerp(from, x.fl, i / steps)); drawElev(elevFl, dir);
      P.shake = Math.max(P.shake, .06); await wait(.08);
    }
    s && s.stop(.22);
    setFloor(x.fl, 'elev');
    sfx('beep', { v: .9 }); jingle('good', { v: .65 });
    toast('🛗', `${x.fl}F に とうちゃく！`, x.msg, { gold: x.fl === 1 });
    await elevDoor(1); S.elMv = 0;
  }, { m: 180 });
}
/* ================= 下り専用外階段 ＆ 1F 市川JCT ギミック ================= */
const STAIR_BONUS_SET = new Set([273, 270, 250, 222, 200, 144, 137, 111, 100, 77, 50, 25, 10, 5]);
const hasStairBonus = fl => fl > 1 && fl < 274 && (STAIR_BONUS_SET.has(fl) || fl % 15 === 0);
function stairCheer(fl) {
  if (fl >= 274) return '274F さいじょうかい！ 下へ おりてみるのだ！';
  if (fl === 144) return '12×12＝144F！ とくべつな かい なのだ！！';
  if (fl === 137) return 'ちょうど はんぶん きたのだ！ すごすぎるのだ！';
  if (fl === 77) return 'ラッキー77F なのだ！ いいこと あるのだ！';
  if (fl <= 5) return `あと ${fl - 1}かい！ ゴール めのまえ なのだ〜！！`;
  if (fl <= 10) return `カウントダウン！ あと ${fl - 1}かい なのだ〜！`;
  if (fl <= 30) return `あと ${fl - 1}かい！ あと すこし なのだ〜！`;
  if (fl <= 50) return `50F きったのだ！ もう すこし なのだ〜！`;
  if (fl <= 100) return `100F きったのだ！ いいペース なのだ〜！`;
  if (fl <= 137) return `はんぶん すぎたのだ！ どんどん おりるのだ！`;
  if (fl <= 200) return `200F きったのだ！ がんばってるのだ！`;
  if (fl % 10 === 0) return `キリばん ${fl}F なのだ！ ファイトなのだ！`;
  const pool = [
    `いま ${fl}F なのだ！ とちゅうに へやは ないのだ`,
    `あと ${fl - 1}かい！ けんちゃん ファイトなのだ！`,
    `1Fの 市川JCTめざして どんどん おりるのだ！`,
    `エレベーターより すごいチャレンジ なのだ！`
  ];
  return pool[fl % pool.length];
}
let stairHudKey = '';
function updateStairHud(show, fl) {
  const el = $('#stairHud'); if (!el) return;
  if (!show) {
    if (!el.classList.contains('off')) { el.classList.add('off'); stairHudKey = ''; }
    return;
  }
  const rem = Math.max(0, fl - 1), steps = Math.max(0, (274 - fl) * 16), pct = Math.min(100, Math.round((274 - fl) / 273 * 100));
  const msg = stairCheer(fl), key = `${fl}|${S.stairStars}`;
  if (key === stairHudKey && !el.classList.contains('off')) return;
  stairHudKey = key;
  const starTxt = S.stairStars ? ` ⭐${S.stairStars}` : '';
  el.innerHTML = `<div class="sh-top"><span class="sh-fl">🪜 ${fl}F</span><span class="sh-rem">あと ${rem}かい（${steps}だん）${starTxt}</span></div><div class="sh-bar"><i style="width:${pct}%"></i></div><div class="sh-msg">🫛 ${msg}</div>`;
  el.classList.remove('off');
}
function collectStairBonus() {
  if (!F.stairs.bonus.visible) return;
  F.stairs.bonus.visible = false;
  S.stairStars = (S.stairStars || 0) + 1;
  sparkle(wp(F.stairs.bonus), 26);
  sfx('starGet', { pos: wp(F.stairs.bonus), v: 1.05 });
  const mod = S.stairStars % 3;
  if (mod === 0) {
    say('rare', 1);
    toast('🌟', `階段スター ${S.stairStars}こめ！ ごほうび なのだ！`, 'レアアイテムを みつけたよ！', { gold: 1 });
    later(.7, gotRare);
  } else {
    say('find1', 0);
    toast('⭐', `階段スター ゲットなのだ！（${S.stairStars}こめ）`, `あと ${3 - mod}こで レアアイテムが もらえるよ！`);
  }
}
const STAIR_PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
function onStairFloorEntered(fl) {
  const msg = stairCheer(fl);
  F.stairs.drawMid(fl, msg);
  F.stairs.bonus.visible = hasStairBonus(fl);
  O.setAltOffset(Math.min(54, (274 - fl) * .20));
  updateStairHud(true, fl);
  count('stairWalk'); checkAch();
  chirp(STAIR_PENTA[(274 - fl) % 8], .14);
  const zoro = fl >= 11 && String(fl).split('').every(c => c === String(fl)[0]);
  if (fl <= 10 && fl >= 2) {
    say('c' + (fl - 1), 2);
    big(`あと ${fl - 1}かい！`, 1);
    sfx('stairMile', { v: .65, rate: 1 + (10 - fl) * .04 });
    toast('🔥', `いま ${fl}F！ あと すこし なのだ〜！`, `1F（市川JCT）まで あと ${fl - 1}かい！`, { gold: 1, ms: 2400 });
  } else if (fl === 144) {
    UI.confetti(70); sfx('stairMile', { v: 1.0 }); jingle('fan'); say('find3', 2);
    toast('✖️', '144F なのだ！！（12×12＝144）', 'さんすうの とくべつな かい なのだ！', { gold: 1 });
  } else if (fl === 137) {
    UI.confetti(85); sfx('stairMile', { v: 1.0 }); jingle('fan'); say('good', 2);
    toast('🎉', '137F！ ちょうど はんぶん きたのだ！！', 'あと はんぶん！ けんちゃん すごすぎるのだ！', { gold: 1 });
  } else if (fl === 77) {
    UI.confetti(70); sfx('stairMile', { v: 1.0 }); say('rare', 2);
    toast('🎰', 'ラッキー77F なのだ！！', 'お宝プレゼント なのだ〜！', { gold: 1 });
    later(.8, gotRare);
  } else if (fl === 250 || fl === 200 || fl === 100 || fl === 50 || fl === 30 || fl === 20) {
    if (fl === 100) UI.confetti(70);
    sfx('stairMile', { v: .95 }); say(fl === 100 ? 'find2' : 'good', 1);
    toast('🫛', `いま ${fl}F なのだ！`, msg, { gold: fl <= 100 });
  } else if (zoro) {
    sfx('stairMile', { v: .85, rate: 1.08 }); sparkle(V3(2.4, 1.2, -3.3), 18);
    toast('✨', `ぞろ目 ${fl}F なのだ！`, 'ラッキーフロア なのだ〜！', { gold: 1 });
  } else if (fl === 273) {
    toast('🪜', '273F なのだ！ とちゅうに へやは ないよ', 'おどりばの きらきらスターを ひろいながら おりよう！');
  } else if (fl % 5 === 0) {
    toast('🫛', `いま ${fl}F なのだ！`, msg, { ms: 2400 });
  }
}
async function stairJump10() {
  if (S.stairMv || S.busy) return;
  S.stairMv = 1; P.lock = true;
  const from = S.stairFl;
  // 特別フロア（144, 137, 100, 50, 10, 1）の手前ならちょうどそこに止まる！
  let target = Math.max(1, from - 10);
  for (const m of [250, 200, 144, 137, 100, 77, 50, 10]) if (from > m && target < m) { target = m; break; }
  sfx('whoosh', { v: .55, rate: 1.15 });
  toast('🚀', `${from}F → ${target}F びゅーん！`, '10かい まとめて かけおりるのだ！', { ms: 1800 });
  const steps = Math.min(6, Math.max(3, from - target));
  for (let i = 1; i <= steps; i++) {
    const f = Math.round(lerp(from, target, i / steps));
    sfx('metalStep' + (i % 4), { v: .85, rate: 1.15 + i * .03 });
    big(`${f}F`, 1);
    await wait(.20);
  }
  P.lock = false; S.stairMv = 0;
  if (target <= 1) {
    setFloor(1, 'stairs'); secretOn('stair1F'); jingle('fan'); UI.confetti(120); say('good', 2);
    toast('🛣️', '1F に とうちゃく なのだ！', 'そとに 出ると 目のまえに 市川JCTが あるよ！', { gold: 1 });
  } else {
    S.stairFl = target; RM.floorState.stairFl = target;
    P.x = 2.25; P.y = 0; P.z = -3.35;
    RM.extTopCap.visible = false; RM.extMid.visible = true; RM.extDoor.visible = false;
    onStairFloorEntered(target);
  }
}
async function stairFastDown() {
  if (S.stairMv || S.busy) return;
  S.stairMv = 1; P.lock = true;
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:5;background:#080d16;opacity:0;transition:opacity .45s;pointer-events:none';
  $('#fx').append(o);
  const startFl = S.stairFl;
  sfx('whoosh', { v: .6, rate: 1.05 });
  toast('🏃', 'ひたすら かいだんを おりるのだ！', 'とちゅうに へやは ひとつも ないよ…！', { ms: 2600 });
  const stops = [startFl, Math.round(startFl * .75), Math.round(startFl * .5), Math.round(startFl * .25), 10, 1].filter((v, i, a) => v >= 1 && (i === 0 || v < a[i - 1]));
  for (let i = 0; i < stops.length; i++) {
    sfx('metalStep' + (i % 4), { v: .9, rate: 1.15 });
    big(`${stops[i]}F`, 1);
    if (i === stops.length - 2) { o.offsetWidth; o.style.opacity = .92; }
    await wait(.38);
  }
  setFloor(1, 'stairs'); secretOn('stair1F');
  await wait(.25);
  o.style.opacity = 0; later(.55, () => o.remove());
  P.lock = false; S.stairMv = 0;
  jingle('good', { v: .8 }); say('good', 1);
  toast('🛣️', '1F に おりてきたのだ！', 'そとに 出ると 目のまえに 市川JCTが あるよ！', { gold: 1 });
}
async function stairBack274() {
  if (S.stairMv || S.busy) return;
  S.stairMv = 1; P.lock = true;
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:5;background:#080d16;opacity:0;transition:opacity .35s;pointer-events:none';
  $('#fx').append(o); o.offsetWidth; o.style.opacity = .9;
  for (let i = 0; i < 4; i++) { sfx('metalStep' + i, { v: .8, rate: 1.05 }); await wait(.2); }
  setFloor(274, 'stairs');
  await wait(.2); o.style.opacity = 0; later(.45, () => o.remove());
  P.lock = false; S.stairMv = 0;
  toast('🏠', '274F（さいじょうかい）に もどったのだ！', 'うえには 行けない 最上階だよ');
}
function stairMenu() {
  sfx('railHit', { pos: wp(S.stairFl < 274 ? F.stairs.midSign : F.stairs.sign), echo: true, v: .55 });
  const list = [
    { ic: '🚀', n: '10かい まとめて おりる！', f: stairJump10 },
    { ic: '🏃', n: '1F（市川JCT）まで いっきに おりる', f: stairFastDown },
  ];
  if (S.stairFl < 274) list.push({ ic: '🏠', n: '274F（さいじょうかい）へ もどる', f: stairBack274 });
  list.push({ ic: '🪜', n: S.stairFl < 274 ? 'まだまだ じぶんで おりる' : 'じぶんで おりてみる', f: () => toast('🪜', S.stairFl < 274 ? `いま ${S.stairFl}F なのだ！ あと ${S.stairFl - 1}かい！` : '北がわの 下りかいだんを おりてみよう！', 'とちゅうに へやは ないけど スターが あるのだ！') });
  UI.choose(S.stairFl < 274 ? `外階段 ${S.stairFl}F（あと ${S.stairFl - 1}かい）` : '274F さいじょうかい そとかいだん', list, x => { UI.close(); later(.05, x.f); }, { m: 150 });
}
function stairDoor1FUse() {
  UI.choose('1F かいだん（とちゅうに へやなし）', [
    { ic: '🏃', n: '274F（さいじょうかい）へ もどる', f: stairBack274 },
    { ic: '🛗', n: 'エレベーターを つかう', f: () => toast('🛗', '左の エレベーターが 274F ちょくつうだよ！', '274Fと 1Fの ボタンだけだよ') },
  ], x => { UI.close(); later(.05, x.f); }, { m: 160 });
}
/* ---- 1F エントランス＆市川JCT ギミック群 ---- */
function jctDirUse() {
  sfx('beep', { pos: wp(JCT.jct.dirBoard) });
  toast('🏢', pick([
    'けんちゃんハウス2078：高さ 約790mの 274かいだて！',
    'スカイツリー(634m)より 高い さいじょうかい 274F なのだ！',
    'エレベーターは 274Fと 1Fの ちょくつう！ かいだんは 4368だん！'
  ]), '1F マンション案内');
}
let mailN = 0;
function jctMailUse() {
  sfx('mailClank', { pos: wp(JCT.jct.mailbox), v: .95 });
  squash(JCT.jct.mailbox, .06);
  mailN++;
  const letters = [
    ['💌', '市川JCTからの おたより！', '「きょうも C3外環道と E14京葉道路が げんきに はしってるよ！」'],
    ['📰', '2078年 さんすう新聞', '「274 ＝ 2 × 137！ 階段の ちょうど半分は 137F なのだ！」'],
    ['📝', 'パパからの メモ', '「1Fの じはんきで あったか日東こうちゃ かってきてね♪」'],
    ['📮', 'ずんだもんからの ハガキ', '「274Fから 階段で おりてきたら すごいのだ！ 応援してるのだ！」'],
  ];
  const [ic, a, b] = letters[(mailN - 1) % letters.length];
  toast(ic, a, b);
  if (mailN === 2 || Math.random() < .22) {
    sparkle(wp(JCT.jct.mailbox).add(V3(.2, .1, 0)), 22);
    later(1.1, () => { toast('🎁', 'ポストの おくに おたからが 入ってたのだ！', ''); gotRare(); });
  }
}
const VEND_LIST = [
  { ic: '🫖', n: 'あったか 日東こうちゃ', col: 0xb83614, msg: 'あったか〜い 日東こうちゃ！ 市川JCTを 見ながら ほっとひといきなのだ' },
  { ic: '🍈', n: 'メロンソーダ', col: 0x38c95c, msg: 'シュワシュワ〜！ つめたくて おいしいのだ！' },
  { ic: '🌽', n: 'コーンスープ', col: 0xf4c842, msg: 'あつあつ コーンスープ！ つぶつぶ いっぱいなのだ' },
  { ic: '🍊', n: 'オレンジジュース', col: 0xff941a, msg: 'ゴクゴク… ぷはー！ げんき 100ばい なのだ！' },
  { ic: '⚡', n: '2078 サイバーサイダー', col: 0x4ad4ff, msg: 'ピカッ！！ 2078年の 未来サイダー！ 花火が あがったのだ！？', sp: 1 },
];
function jctVendUse() {
  const list = [...VEND_LIST, { ic: '🎲', n: 'おまかせ！', rand: 1 }];
  UI.choose('1F じはんき（どれを かう？）', list, x => {
    UI.close();
    const d = x.rand ? pick(VEND_LIST) : x;
    const p = wp(JCT.jct.vend);
    sfx('vendCoin', { pos: p, v: 1.0 });
    later(.18, () => sfx('beep', { pos: p }));
    later(.36, () => {
      sfx('vendDrop', { pos: p, v: 1.05 });
      JCT.jct.vendCanM.color.set(d.col);
      const can = JCT.jct.vendCan; can.visible = true; can.position.set(0, .44, .44);
      tween(.45, k => { can.position.y = .34 + Math.abs(Math.sin(k * Math.PI * 2)) * .12 * (1 - k); can.rotation.x = k * 8; });
      sparkle(p.clone().add(V3(.45, .45, 0)), 18);
      later(.45, () => sfx('canOpen', { v: .95 }));
      later(.88, () => {
        sfx('sip', { v: .85 }); say('oishii', 0);
        toast(d.ic, `ガタンッ！ ${d.n} を かったよ！`, d.msg, { gold: !!d.sp });
        if (d.sp) { O.fireworks(8); jingle('rare'); }
      });
      later(4.8, () => { can.visible = false; });
    });
  }, { m: 140 });
}
function jctCrossUse() {
  const p = wp(JCT.jct.crossBtn);
  sfx('crossBtnClick', { pos: p, v: 1.05 });
  if (!JCT.triggerCrosswalk(
    () => {
      sfx('crosswalk', { pos: V3(-6.2, 3.2, 10), v: 1.1 });
      later(2.4, () => S.floor === 1 && sfx('crosswalk', { pos: V3(-6.2, 3.2, 10), v: 1.0 }));
      later(4.8, () => S.floor === 1 && sfx('crosswalk', { pos: V3(-6.2, 3.2, 10), v: .9 }));
      S.jctCross = 1; if (S.jctCar) secretOn('jctHero');
      toast('🚶', 'ピヨピヨ♪ 青しんごうに なったのだ！', '国道298号の くるまが 横断歩道の まえで ピタッと とまったよ！', { gold: 1 });
    },
    () => {
      if (S.floor === 1) toast('🚦', 'くるまの しんごうが 青に もどったよ！', 'ブーン！ くるまたちが また はしりだした！', { ms: 2200 });
    }
  )) {
    toast('🚦', 'いま しんごう かわる とちゅうだよ！', 'すこし まってね', { ms: 1600 });
    return;
  }
  toast('🚦', 'ポチッ！ おまちください…', 'もうすぐ 国道298号の くるまが とまるよ！', { ms: 2000 });
}
function jctBusStopUse() {
  const p = wp(JCT.jct.busStop);
  sfx('beep', { pos: p });
  toast('🚌', 'けんちゃんエクスプレス 2078 を よんだよ！', '右から 路線バスが やってくるよ！', { ms: 2400 });
  JCT.spawnSpecialVehicle('busStop', () => {
    if (S.floor !== 1) return;
    sfx('airBrake', { pos: V3(-2.6, 1, 10.6), v: 1.05 });
    later(1.15, () => S.floor === 1 && sfx('truckHorn', { pos: V3(-2.6, 1, 10.6), v: .6, rate: 1.15 }));
    sparkle(V3(-2.6, 2.5, 10.6), 20);
    toast('🚌', 'プシューッ！ バス停に とうちゃく なのだ！', '「市川JCT・けんちゃんハウスまえ〜！ つぎは スカイツリー方面〜」', { gold: 1 });
  });
}
function spawnWorkCar(kind) {
  const info = {
    police: ['🚓', 'パトカー 出動なのだ！！', 'ウ〜ウ〜！ 赤色灯ピカピカで はしるよ！', 'sirenPolice'],
    fire: ['🚒', 'しょうぼうしゃ 出動なのだ！！', 'カンカンカン！ はしごの ついた まっかな しょうぼうしゃ！', 'sirenFire'],
    ambulance: ['🚑', 'きゅうきゅうしゃ 出動なのだ！！', 'ピーポーピーポー！ 市川JCTの まえを かけぬけるよ！', 'sirenAmb'],
    gold: ['✨', '金の 2078 スーパーカー とうじょう！！', '上の E14 京葉道路を びゅーん！ 超高速だよ！', 'superRev'],
  }[kind];
  if (kind === 'gold') { sfx('superRev', { pos: V3(0, 7.5, 27), v: 1.05 }); jingle('rare', { v: .75 }); }
  else sfx(info[3], { pos: V3(-4, 2, 12), v: .98 });
  JCT.spawnSpecialVehicle(kind);
  S.jctCar = 1; if (S.jctCross) secretOn('jctHero');
  toast(info[0], info[1], info[2], { gold: kind === 'gold' });
}
function jctCarBtnUse() {
  const sp = JCT.getTrafficSpeed();
  const spLabel = sp > 1.5 ? 'いま：びゅーん超高速 → ゆっくり' : sp < .7 ? 'いま：ゆっくり → ふつう' : 'いま：ふつう → びゅーん超高速！';
  UI.choose('市川JCT スイッチ', [
    { ic: '🚓', n: 'パトカーを よぶ', f: () => spawnWorkCar('police') },
    { ic: '🚒', n: 'しょうぼうしゃを よぶ', f: () => spawnWorkCar('fire') },
    { ic: '🚑', n: 'きゅうきゅうしゃを よぶ', f: () => spawnWorkCar('ambulance') },
    { ic: '✨', n: '金のスーパーカー', f: () => spawnWorkCar('gold') },
    { ic: '📣', n: 'くるまに てをふる！', f: () => { sfx('honk', { pos: V3(2, 4, 18), v: 1.0 }); later(.35, () => sfx('truckHorn', { pos: V3(-4, 7, 25), v: .85 })); sparkle(V3(.2, 2.2, 12), 20); toast('📣', 'プップー！ ファーン！', '市川JCTの くるまたちが クラクションで こたえてくれたのだ！'); } },
    { ic: '⚡', n: spLabel, f: () => { const nxt = sp > 1.5 ? .42 : sp < .7 ? 1 : 2.3; JCT.setTrafficSpeed(nxt); sfx('swS'); toast('⚡', nxt > 1.5 ? 'びゅーん！ 超高速モードなのだ！' : nxt < .7 ? 'ゆっくり 観察モードなのだ！' : 'ふつうの はやさに もどしたよ'); } },
    { ic: '🎆', n: '市川JCT はなび大会！', f: () => { O.fireworks(12); count('fw'); say('hanabi', 1); toast('🎆', 'ドーン！ 市川JCTの そらに 花火なのだ！', '夜にすると もっと きれいだよ！', { gold: 1 }); } },
  ], x => { UI.close(); later(.05, x.f); }, { m: 145 });
}
async function jctView(zoomed = false) {
  if (S.view || S.busy) return;
  S.view = 1; $('#hud').classList.add('off');
  const bk = await camTo(zoomed ? 5.2 : .5, zoomed ? 2.1 : 4.6, zoomed ? 6.5 : 5.2, Math.PI, zoomed ? .15 : .12, 1.0, zoomed ? 24 : 66);
  S.look = { y: 0, p: 0 };
  const bar = () => `<div><button class="btn" data-t="420">🌅 あさ</button><button class="btn" data-t="720">☀️ ひる</button><button class="btn" data-t="1020">🌇 ゆうがた</button><button class="btn" data-t="1320">🌃 よる</button><button class="btn b" data-car>🚓 はたらくくるま</button><button class="btn b" data-fw>🎆 はなび</button><button class="btn" data-z>${P.fovT < 40 ? 'もとの 大きさ' : '🔭 ズーム'}</button><button class="btn p" data-o>もどる</button></div>`;
  const onB = async b => {
    const d = b.dataset;
    if (d.t) { T.min = +d.t; api.timeSet(); sfx('swS'); return; }
    if (d.car !== undefined) { spawnWorkCar(pick(['police', 'fire', 'ambulance', 'gold'])); return; }
    if (d.fw !== undefined) { O.fireworks(10); say('hanabi', 0); return; }
    if (d.z !== undefined) { P.fovT = P.fovT < 40 ? 66 : 24; UI.winbar(bar(), onB); return; }
    if (d.o !== undefined) { UI.winOff(); S.look = null; P.fovT = 60; await bk(); $('#hud').classList.remove('off'); S.view = 0; }
  };
  UI.winbar(bar(), onB);
}
// キッチン（流し・コンロ・冷蔵庫）
let kTapS = null;
function kSink() {
  const k = F.kitchen;
  if (S.kStream) { S.kStream = 0; k.stream.visible = false; kTapS && kTapS.stop(.2); kTapS = null; return; }
  S.kStream = 1; k.stream.visible = true; kTapS = sfx('tap', { pos: wp(k.sink) });
  toast('🚰', 'ジャーッ！ おみずが 出たよ', '', { ms: 1600 });
  later(6, () => S.kStream && kSink());
}
function kStove() {
  const p = wp(F.kitchen.stove); sfx('swS', { pos: p }); sfx('fizz', { pos: p, v: 1.1 });
  S.cook = 8; F.kitchen.burnL.color.set(0xff5218); F.kitchen.burnR.color.set(0xff7a22);
  toast('🍳', pick(['ジュ〜ッ！ めだまやき できたよ！', 'グツグツ… カレーの いいにおい！', 'アツアツ！ おりょうり かんせい！']), 'おいしそう！');
}
let frV = 0;
function kFridge() {
  if (S.frMv) return; S.frMv = 1; frV ^= 1;
  const a = F.kitchen.fdoor.rotation.y, b = frV ? 1.6 : 0;
  sfx(frV ? 'doorO' : 'doorC', { pos: wp(F.kitchen.fridge), rate: 1.2, v: .75 });
  tween(frV ? .55 : .32, k => { F.kitchen.fdoor.rotation.y = lerp(a, b, k); }, ease.io).then(() => { S.frMv = 0; });
  if (frV) toast('🧊', 'ひんやり！', 'ぎゅうにゅう・プリン・りんご・ケーキが 入ってるよ');
}
// 日東紅茶
function teaUse() {
  squash(I.teaBox, .08); sfx('paper', { pos: wp(I.teaBox) });
  setDrink(8);
  toast('🫖', '日東こうちゃの パックを いれたよ！', 'マグカップで あったかい こうちゃを のんでね');
}
/* ================= 洗面台 ギミック ================= */
let vanTapS = null;
function vanSinkUse() {
  const v = F.vanity;
  if (S.vanStream) {
    S.vanStream = 0; v.stream.visible = false;
    vanTapS && vanTapS.stop(.2); vanTapS = null;
    sfx('swS', { pos: wp(v.sink) });
    return;
  }
  S.vanStream = 1; v.stream.visible = true; v.water.visible = true;
  sfx('swS', { pos: wp(v.sink) });
  vanTapS = sfx('tap', { pos: wp(v.sink), v: .9 });
  count('wash'); checkAch();
  const p = wp(v.sink);
  for (let i = 0; i < 5; i++) later(.35 + i * .55, () => S.vanStream && glyphs(p, 3, '✦', { sp: .22, vy: .45, s: .05, life: .9, hue: .55, l: .88 }));
  toast('🚰', 'ジャーッ！ きれいな おみず！', S.vanSoap ? 'あわあわで ピカピカの手に なったよ！' : 'ごしごし 手を あらおう', { ms: 2000 });
  S.vanSoap = 0;
  later(7, () => S.vanStream && vanSinkUse());
}
function vanFaceWash() {
  const p = wp(F.vanity.sink);
  sfx('bathSlosh', { pos: p, v: .9 });
  burst(p.clone().add(V3(-.1, .06, 0)), 18, [0xb8ecff, 0xffffff], 1.5, { s: .02, life: 1.0 });
  say('sukkiri', 1);
  toast('💦', 'パシャパシャ！ かおを あらったよ', 'すっきり 目が さめたね！', { ms: 2000 });
}
function vanSoapUse() {
  const s = F.vanity.soap, p = wp(s).add(V3(0, .14, 0));
  S.vanSoap = 1;
  squash(s, .16);
  sfx('pump', { pos: p }); later(.14, () => sfx('bubble', { pos: p }));
  burst(p, 16, [0xffffff, 0xd8f4ff], 1.1, { s: .024, g: .5, life: 1.5 });
  glyphs(p, 10, '✦★', { sp: .4, vy: .7, s: .07, life: 1.5, hue: .54, l: .92 });
  toast('🧼', 'プシュッ！ あわハンドソープ！', S.vanStream ? 'あわあわ ピカピカ！ きれいな手になったよ' : 'じゃぐちで 水を だして あらおう', { ms: 2000 });
}
function vanBrushUse() {
  if (S.vanBusy) return;
  S.vanBusy = 1;
  const br = F.vanity.brush, p = wp(br).add(V3(0, .12, 0)), rx0 = br.rotation.x, rz0 = br.rotation.z;
  sfx('brush', { pos: p, v: 1.05 });
  toast('🪥', 'シャカシャカ シャカシャカ…', 'おくばまで きれいに みがこう！', { ms: 1600 });
  tween(1.4, k => {
    br.position.y = .815 + Math.abs(Math.sin(k * Math.PI * 8)) * .05;
    br.rotation.z = rz0 + Math.sin(k * Math.PI * 12) * .22;
  }).then(() => {
    br.position.y = .815; br.rotation.set(rx0, 0, rz0);
    sfx('gargle', { pos: wp(F.vanity.sink), v: 1.0 });
    burst(wp(F.vanity.sink), 14, [0xb8ecff, 0xffffff], 1.3, { s: .018, life: .9 });
    later(1.2, () => {
      S.vanBusy = 0; S.vanBrushed = 1;
      count('brush');
      sparkle(p.clone().add(V3(0, .18, 0)), 22);
      jingle('good', { v: .7 });
      say('sukkiri', 1);
      toast('✨', 'ガラガラペッ！ 歯が ピカピカ！', 'むしばバイキン バイバイ！', { gold: 1 });
      if (S.vanDried) secretOn('pikaTooth');
      checkAch();
    });
  });
}
function vanDryerUse() {
  if (S.vanBusy) return;
  S.vanBusy = 1;
  const dr = F.vanity.dryer, p = wp(dr), x0 = dr.position.x, z0 = dr.position.z;
  sfx('dryer', { pos: p, v: .95 });
  toast('💨', 'ブォォォーン！ あったかい 風！', 'かみのけ さらさら に かわかそう', { ms: 2400 });
  for (let i = 0; i < 8; i++) later(.2 + i * .26, () => {
    glyphs(p.clone().add(V3(-.14, .02, 0)), 4, '✦★', { sp: .55, vy: .35, s: .06, life: .8, hue: .08, l: .88 });
  });
  tween(2.6, k => {
    dr.position.x = x0 + Math.sin(k * 90) * .005;
    dr.position.z = z0 + Math.cos(k * 75) * .005;
  }).then(() => {
    dr.position.x = x0; dr.position.z = z0;
    S.vanBusy = 0; S.vanDried = 1; count('dryer');
    toast('✨', 'さらさら フワフワ に なったよ！', '', { ms: 1800 });
    if (S.vanBrushed) secretOn('pikaTooth');
    checkAch();
  });
}
function vanMirUse() {
  S.vanLight ^= 1;
  F.vanity.ledM.color.set(S.vanLight ? 0xfff8e6 : 0x4a4842);
  sfx('swS', { pos: wp(F.vanity.mirror) });
  toast('💡', S.vanLight ? '洗面台の ライト ON！' : '洗面台の ライト OFF', S.vanLight ? 'かがみが ぱっと あかるいね' : '', { ms: 1400 });
}
/* ================= 洗濯機 ギミック ================= */
const WASH_COURSES = [
  { id: 0, ic: '🫧', n: 'ひょうじゅん', dur: 10, col: 0x5cc8ff, sub: 'しっかり あわあわ おせんたく！' },
  { id: 1, ic: '⚡', n: 'スピード', dur: 6, col: 0x62e89c, sub: 'あっというまに ピカピカ！' },
  { id: 2, ic: '🌸', n: 'ふわふわ かおり', dur: 10, col: 0xff9ec4, sub: 'おはなの いいかおり に なるよ' },
  { id: 3, ic: '🌈', n: 'にじいろ 2078', dur: 11, col: 0xb884ff, sub: 'みらいの キラキラ ウォッシュ！' }
];
let washSnd = null, washLastSec = -1;
function drawWashLcd(topTxt, subTxt, col = '#7dffb8') {
  F.washer.lcdTex.redraw((g, W, H) => {
    g.fillStyle = '#0c1824'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#3b6484'; g.lineWidth = 5; g.strokeRect(4, 4, W - 8, H - 8);
    text(g, topTxt, W / 2, 46, 42, col, { max: W - 26 });
    text(g, subTxt, W / 2, 96, 26, '#d8eefc', { max: W - 26 });
  });
}
function stopWashSnd() {
  if (washSnd) { washSnd.stop(.22); washSnd = null; }
}
function washDoorUse(v = S.washDoor ? 0 : 1, quiet = false) {
  if (S.washState > 0 && v) {
    sfx('beep', { pos: wp(F.washer.panel), rate: .8 });
    return toast('🌀', 'いま せんたく中 だよ！', 'おわるまで まとうね', { ms: 1600 });
  }
  if (S.washDoorMv) return Promise.resolve();
  S.washDoorMv = 1; S.washDoor = v;
  const a = F.washer.doorPivot.rotation.y, b = v ? -1.55 : 0;
  if (!quiet) sfx('washDoor', { pos: wp(F.washer.doorPivot), rate: v ? 1.05 : .92 });
  return tween(v ? .55 : .42, k => { F.washer.doorPivot.rotation.y = lerp(a, b, k); S.dirty = 2; }, ease.io).then(() => {
    S.washDoorMv = 0;
  });
}
function washDetUse() {
  const det = F.washer.detergent, p = wp(det);
  S.washDet = 1;
  squash(det, .1);
  sfx('pour', { pos: p, rate: 1.15, v: .8 });
  later(.3, () => sfx('bubble', { pos: wp(F.washer.panel) }));
  burst(wp(F.washer.panel).add(V3(-.1, .06, 0)), 14, [0xffffff, 0x8cd8ff, 0xffb8d4], 1.0, { s: .022, g: .7, life: 1.4 });
  toast('🧴', 'せんざいを トクトク いれたよ！', 'つぎの せんたくは あわあわ 2ばい！', { ms: 2400 });
}
async function washStart(courseId) {
  if (S.washState > 0 || S.washStarting) return;
  S.washStarting = 1;
  const c = WASH_COURSES[courseId] || WASH_COURSES[0];
  if (S.washDoor) await washDoorUse(0);
  S.washStarting = 0;
  S.washCourse = courseId;
  S.washDur = c.dur;
  S.washT = 0;
  S.washState = 1;
  S.washUsedDet = S.washDet ? 1 : 0;
  S.washDet = 0;
  washLastSec = -1;
  F.washer.foams.visible = true;
  F.washer.foams.scale.setScalar(S.washUsedDet ? 1.35 : .95);
  F.washer.ledM.color.set(0xffb830);
  F.washer.drumLightM.color.set(c.col);
  const p = wp(F.washer.panel);
  sfx('beep', { pos: p });
  stopWashSnd();
  washSnd = sfx('washFill', { pos: p, v: .9 });
  drawWashLcd('きゅうすい中', `${c.n}  あと${c.dur}びょう`, '#7de4ff');
  toast(c.ic, `${c.n} コース スタート！`, S.washUsedDet ? 'せんざいパワーで あわあわ 2ばい！' : c.sub);
}
function washStop(done = false) {
  stopWashSnd();
  const usedDet = S.washUsedDet, c = WASH_COURSES[S.washCourse] || WASH_COURSES[0];
  S.washState = 0; S.washT = 0; S.washUsedDet = 0;
  F.washer.foams.visible = false;
  F.washer.body.position.set(0, 0, 0);
  F.washer.ledM.color.set(0x3dff8a);
  F.washer.drumLightM.color.set(0x283444);
  if (!done) {
    sfx('swS', { pos: wp(F.washer.panel) });
    drawWashLcd('たいきちゅう', 'コースを えらんでね');
    return toast('🧺', 'せんたくを とめたよ', '', { ms: 1500 });
  }
  const p = wp(F.washer.panel);
  count('washM');
  drawWashLcd('かんりょう！', 'ふわふわ ピカピカ♪', '#ffe868');
  jingle('washDone', { v: .95 });
  later(1.2, () => say('good', 1));
  sparkle(p.clone().add(V3(-.25, -.1, 0)), 26);
  if (c.id === 2) glyphs(p.clone().add(V3(-.25, -.1, 0)), 18, '♥★✦', { sp: .7, vy: .9, s: .09, life: 2.0, hue: .92, l: .82 });
  if (c.id === 3) { UI.confetti(80); glyphs(p.clone().add(V3(-.25, -.1, 0)), 20, '★✦♪', { sp: .8, vy: 1.1, s: .1, life: 2.0 }); }
  toast('🧺', 'ピピピッ♪ せんたく かんりょう！', `${c.n}コースで ふわふわ ぴかぴか！`, { gold: 1 });
  if (usedDet) secretOn('bubbleWash');
  if (save.cnt.washM === 1 || Math.random() < .25) later(2.4, () => gotRare());
  checkAch();
  later(5.5, () => { if (S.washState === 0) drawWashLcd('たいきちゅう', 'コースを えらんでね'); });
}
function washPanelUse() {
  if (S.washState > 0) {
    const rem = Math.max(1, Math.ceil(S.washDur - S.washT));
    return UI.choose(`せんたく中（あと ${rem}びょう）`, [
      { ic: '⏹️', n: 'とめる', f: () => washStop(false) },
      { ic: '👀', n: 'そのまま みる', f: () => { } }
    ], x => { UI.close(); x.f(); }, { m: 140 });
  }
  UI.choose('洗濯機 コースを えらぶ', [
    ...WASH_COURSES.map(c => ({ ic: c.ic, n: c.n, f: () => washStart(c.id) })),
    { ic: '🧴', n: S.washDet ? 'せんざい OK！' : 'せんざいを いれる', f: washDetUse },
    { ic: '🚪', n: S.washDoor ? 'ドアを しめる' : 'ドアを あける', f: () => washDoorUse() }
  ], x => { UI.close(); later(.06, x.f); }, { m: 120 });
}
let tapS = null; function sink() { const w = F.wc; if (S.stream) { S.stream = 0; w.stream.visible = false; tapS && tapS.stop(.2); tapS = null; return; } S.stream = 1; w.stream.visible = true; tapS = sfx('tap', { pos: wp(w.sink).add(V3(0, .8, 0)) }); count('wash'); const p = wp(w.sink).add(V3(.02, .8, 0)); for (let i = 0; i < 5; i++) later(.4 + i * .5, () => S.stream && glyphs(p, 3, '✦', { sp: .2, vy: .5, s: .05, life: .9, hue: .55, l: .85 })); toast('🧼', 'ごしごし… ぴかぴか！', '', { ms: 1800 }); checkAch(); later(6, () => S.stream && sink()); }
let rl = 0; function rollP() { rl++; const w = F.wc, a = w.roll.rotation.x; sfx('roll', { pos: wp(w.paper), rate: rnd(.9, 1.1) }); const b = Math.min(5, 1 + rl * .4); tween(.45, k => { w.roll.rotation.x = a + k * 7; w.sheet.scale.y = lerp(w.sheet.scale.y, b, k); w.sheet.position.y = -.06 * w.sheet.scale.y; }); if (rl === 10) { toast('🧻', 'カラカラカラ…！', '100m でちゃった！'); sfx('slide'); later(1.5, () => { rl = 0; tween(.8, k => { w.roll.rotation.x -= .5; w.sheet.scale.y = lerp(w.sheet.scale.y, 1, k); w.sheet.position.y = -.06 * w.sheet.scale.y; }); }); } }
/* ================= 窓 ================= */
export async function lookOut() { if (S.view || act('win')) return; S.view = 1; $('#hud').classList.add('off'); const bk = await camTo(-.8, 1.2, .16, .1, .06, 1.1, 58); let page = 0; const html = () => `<div>${page ? O.TOWER.map(([k, n, , c]) => `<button class="btn ${save.set.tower === k ? 'on' : ''}" data-tw="${k}">${c !== undefined && k !== 'rainbow' ? `<i style="display:inline-block;width:14px;height:14px;border-radius:7px;margin-right:6px;background:#${c.toString(16).padStart(6, '0')}"></i>` : ''}${n}</button>`).join('') : O.WEATHER.map(([k, i, n]) => `<button class="btn ${O.weather === k ? 'on' : ''}" data-w="${k}">${i} ${n}</button>`).join('') + '<button class="btn b" data-f>🎆 はなび</button><button class="btn b" data-art>🖍️ おえかき はなび</button>'}</div><div><button class="btn" data-pg>${page ? 'てんき' : 'スカイツリーの いろ'}</button><button class="btn" data-z>${P.fovT < 40 ? 'もとの 大きさ' : 'ぼうえんきょう'}</button><button class="btn p" data-o>もどる</button></div>`;
  const f = async b => { const d = b.dataset; if (d.w) { O.setWeather(d.w); if (d.w === 'thunder') later(1.2, O.lightning); sfx('swS'); } if (d.tw) { save.set.tower = d.tw; O.setTower(d.tw); store(); jingle('good', { v: .6 }); } if (d.f !== undefined) { O.fireworks(12); count('fw'); say('hanabi', 0); } if (d.art !== undefined) { UI.winOff(); P.fovT = 60; await bk(); $('#hud').classList.remove('off'); S.view = 0; api.fwArt(); return; } if (d.pg !== undefined) page ^= 1; if (d.z !== undefined) P.fovT = P.fovT < 40 ? 58 : 17; if (d.o !== undefined) { UI.winOff(); P.fovT = 60; await bk(); $('#hud').classList.remove('off'); S.view = 0; return; } UI.winbar(html(), f); }; S.look = { y: 0, p: 0 }; UI.winbar(html(), f); }
/* ================= ベッド・パパ ================= */
const papaNight = () => !(T.min % 1440 > 450 && T.min % 1440 < 1140);
const papaHere = () => papaNight() && !S.papaAwake;
const papaUpHere = () => !papaNight() || !!S.papaAwake;
let zt = 0;
const MIKAN_P = [[.1, .47, .06], [.16, .47, .1], [.13, .52, .09], [-.2, .418, .1]];
// パパの起床・就寝切替（こたつで起きてる姿とベッドで寝てる姿を切替）
function papaWake(on = 1) {
  S.papaAwake = on ? 1 : 0; S.papaPoke = 0;
  const ph = papaHere(), pu = papaUpHere();
  F.papa.visible = ph; F.zzz.visible = ph;
  F.papaUp.visible = pu; F.papaSolid.on = pu;
  unstick(); S.dirty = 5;
  if (pu) { S.papaCheer = 1.6; sparkle(wp(F.papaUp).add(V3(0, .6, 0)), 18); }
  else { sparkle(wp(F.papa).add(V3(0, .4, 0)), 12); toast('😴', 'おやすみ〜 けんちゃん', 'パパは ベッドで ねたよ'); }
}
// ねてるパパをくすぐる（大笑いして起きてこたつへ！ポケットからレアアイテムのサプライズも）
function papaTickle() {
  if (!papaHere()) return;
  sfx('papaLaugh', { pos: wp(F.papa) });
  squash(F.papa, .16);
  glyphs(wp(F.papa).add(V3(0, .65, 0)), 10, '♪★♥', { sp: .4, vy: .9, s: .06, life: 1.1 });
  toast('😆', 'あははは！ くすぐったいよ〜！', 'パパが おきて こたつに きたよ！');
  if (!save.ev.papa) later(1.1, () => evOn('papa', 'papa2', 1));
  count('papaTickle');
  if (save.cnt.papaTickle === 1 || Math.random() < .35) {
    later(1.4, () => { toast('🎁', 'パパの ポケットから なにか ポロッ！', ''); gotRare(); });
  }
  later(.85, () => papaWake(1));
}
// ねてるパパをタップ（目ざまし鳴動中や3回つんつんで起床、飲み物・みかん持ちにも反応）
function papaUse() {
  if (!papaHere()) return;
  if (S.ring) {
    sfx('papaLaugh', { pos: wp(F.papa), rate: 1.1 }); squash(F.papa, .18);
    toast('⏰', 'うわっ！ もう朝か！？', '…なんだ、まだ夜かぁ（こたつへ いこう）');
    papaWake(1); return;
  }
  if (H.held && (H.held.it.id === 'mug' || /^mikan\d$/.test(H.held.it.id))) {
    squash(F.papa, .08); sfx('snore', { pos: wp(F.papa) });
    toast('😋', 'むにゃ… いいにおい…', '「くすぐる」で おこしてから わたしてみよう！');
    return;
  }
  S.papaPoke = (S.papaPoke || 0) + 1;
  if (S.papaPoke >= 3) return papaTickle();
  const s = pick(DT.NEGOTO); squash(F.papa, .06); sfx('snore', { pos: wp(F.papa) });
  toast('💤', s, S.papaPoke === 2 ? 'もう1かい つんつん（または くすぐる）と おきるかも！' : 'パパの ねごと');
  if (!save.ev.papa) later(1.5, () => evOn('papa', 'papa2', 1)); else say(pick(['papa', 'papa2']), 0);
}
// パパにマグカップの飲み物をあげる（全9種ごとにコメント、ひみつジュースで巨大化／ちびっこ化！）
function papaDrink() {
  if (!papaUpHere()) return;
  if (!cup) { toast('☕', 'マグカップが からっぽだよ！', 'なかみを いれてから わたしてね'); return; }
  const i = save.drink, d = DRINKS[i] || DRINKS[0];
  cup = Math.max(0, cup - 1); liq();
  sfx('sip', { pos: wp(F.papaUp), rate: .85 });
  S.papaCheer = 2.2; S.papaBounce = 1;
  glyphs(wp(F.papaUp).add(V3(0, .82, 0)), 10, i === 7 ? '★✦?' : '♥♪♨', { sp: .35, vy: .8, s: .06, life: 1.1 });
  const msgs = [
    'あったかココア、あまくて 最高だなあ！',
    'おおっ、パパの 大すきな コーヒーだ！ ありがとう',
    'さっぱり おいしい！ けんちゃん やさしいね',
    'シュワシュワ〜！ パパも メロンソーダ すきだよ',
    'ゴクゴク… ぷはー！ 元気が でたぞ！',
    'あまくて ふわふわ！ けんちゃんと おそろいだね',
    'あつあつ コーンスープ！ こたつに ぴったりだなあ',
    'うーん、ふしぎな あじ… あれれ！？',
    'わあ！ けんちゃんが かいた 日東こうちゃだ！ いいかおり〜'
  ];
  if (i === 7) {
    const bigP = Math.random() < .5;
    S.papaScaleT = bigP ? 1.52 : .48;
    sfx(bigP ? 'slideUp' : 'slide', { pos: wp(F.papaUp) });
    toast(bigP ? '🔺' : '🐜', bigP ? 'うわっ！ パパが 大きくなった！？' : 'あれっ！？ パパが ちっちゃくなった！', 'ひみつジュースの まほう！');
    cancel(S.papaSzJ);
    S.papaSzJ = later(10, () => { S.papaScaleT = 1; sfx(bigP ? 'slide' : 'slideUp', { pos: wp(F.papaUp) }); });
  } else {
    toast(d[3], msgs[i] || msgs[0], `パパに ${d[0]} を あげたよ`);
  }
  count('papa'); secretOn('papaTea'); checkAch();
}
// パパにみかんをあげる（手持ち優先、なければこたつのみかん）
function papaMikan() {
  if (!papaUpHere()) return;
  let idx = -1;
  if (H.held && /^mikan\d$/.test(H.held.it.id)) { idx = +H.held.it.id.slice(5); H.held = null; }
  else idx = F.mikans.findIndex(m => m.visible);
  if (idx < 0) { toast('🍊', 'みかん もう ないよ〜', 'すこし まつと また ふえるよ'); return; }
  const m = F.mikans[idx], [x, y, z] = MIKAN_P[idx];
  m.visible = false;
  later(45, () => { F.kotatsu.add(m); m.position.set(x, y, z); m.rotation.set(0, 0, 0); m.visible = true; });
  sfx('pop', { pos: wp(F.papaUp) }); sfx('sip', { pos: wp(F.papaUp), rate: 1.05, v: .65 });
  S.papaCheer = 2.0; S.papaBounce = 1;
  glyphs(wp(F.papaUp).add(V3(0, .82, 0)), 8, '🍊♥♪', { sp: .35, vy: .8, s: .06, life: 1.0 });
  toast('🍊', pick(['もぐもぐ… こたつの みかん 最高！', 'あまくて おいしいね けんちゃん！', 'ありがとう！ パパ もう1こ たべたくなっちゃうな']), 'パパが にっこり');
  count('papa'); if (Math.random() < .22) later(1.2, gotRare); checkAch();
}
// パパのたかいたかい！（天井付近まで持ち上げて部屋全体を見渡せる）
async function papaHigh() {
  if (S.busy || S.view || S.sit || S.inTub || P.lock || !papaUpHere()) return;
  S.busy = 1; S.view = 1; S.papaCheer = 3.5; $('#hud').classList.add('off');
  sfx('highUp', { pos: wp(F.papaUp) }); sfx('papaLaugh', { pos: wp(F.papaUp), v: .85 });
  count('papa'); secretOn('papaHigh'); checkAch();
  toast('🙌', 'たかいたかーい！！', 'てんじょうの ちかくから おへやが ぜんぶ 見えるよ！');
  const bk = await camTo(.12, 2.08, 3.55, .06, -.34, 1.05, 68);
  S.look = { y: 0, p: 0 };
  let bouncing = 0;
  UI.winbar('<div><button class="btn b" data-ag>🙌 もういっかい！</button><button class="btn p" data-o>おりる</button></div>', async b => {
    if (b.dataset.ag !== undefined) {
      if (bouncing) return;
      bouncing = 1; S.papaCheer = 2.8;
      sfx('highUp', { pos: wp(F.papaUp), rate: rnd(.96, 1.08) });
      sfx('papaLaugh', { pos: wp(F.papaUp), v: .75 });
      count('papa'); checkAch();
      toast('🙌', pick(['うわーい！ もっと たかーく！', 'てんじょうに とどきそう！', 'スーパー たかいたかーい！']), '');
      sparkle(V3(.12, 2.25, 3.1), 16);
      await tween(.85, k => {
        const lift = Math.sin(k * Math.PI) * .22;
        P.fovT = 68 + lift * 24;
        camOver(c => { c.position.set(.12, 2.08 + lift, 3.55); c.rotation.set(-.34, .06, 0); });
      });
      P.fovT = 68; bouncing = 0; return;
    }
    UI.winOff(); S.look = null; S.view = 0; P.fovT = 60;
    await bk(); $('#hud').classList.remove('off');
    S.busy = 0; S.papaCheer = .6; unstick();
  });
}
// パパとじゃんけん勝負！（3勝ごとにパパからごほうびレアアイテム）
function papaJankenPlay(me) {
  const pa = Math.random() * 3 | 0, ic = ['✊', '✌️', '🖐️'], nm = ['グー', 'チョキ', 'パー'];
  sfx('janken', { pos: wp(F.papaUp) }); S.papaBounce = 1; count('papa');
  const r = (me - pa + 3) % 3;
  if (r === 2) {
    S.papaCheer = 2.4; jingle('fan'); UI.confetti(55); count('papaWin');
    toast('🎉', `けんちゃんの かち！（${ic[me]} vs ${ic[pa]}）`, `パパは ${nm[pa]}！ つよいなあ（${save.cnt.papaWin}しょうめ）`, { gold: 1 });
    if (save.cnt.papaWin % 3 === 0) later(1.2, () => { toast('🎁', 'パパから ごほうび！', '3しょう おめでとう'); gotRare(); });
  } else if (r === 0) {
    S.papaCheer = 1.2; jingle('good', { v: .6 });
    toast('😄', `あいこ でしょ！（${ic[me]} vs ${ic[pa]}）`, '息ぴったりだね！ もう1かい やろう');
  } else {
    S.papaCheer = 1.4; sfx('papaLaugh', { pos: wp(F.papaUp), v: .8 });
    toast('😆', `パパの かち！（${ic[me]} vs ${ic[pa]}）`, `パパは ${nm[pa]}！ つぎは まけないでね`);
  }
  checkAch();
}
function papaJanken() {
  if (!papaUpHere()) return;
  UI.choose('パパと じゃんけん！', [
    { ic: '✊', n: 'グー', i: 0 },
    { ic: '✌️', n: 'チョキ', i: 1 },
    { ic: '🖐️', n: 'パー', i: 2 }
  ], x => { UI.close(); later(.06, () => papaJankenPlay(x.i)); }, { m: 120 });
}
// パパのけいさんクイズ
function papaQuiz() {
  if (!papaUpHere()) return;
  sfx('beep', { pos: wp(F.papaUp) }); S.papaCheer = 1.4; count('papa'); checkAch();
  toast('🧮', 'よし、パパと けいさん しょうぶだ！', 'がんばってね けんちゃん！', { ms: 2200 });
  later(.2, () => UI.quiz(pick(['d2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'mixA', 'div'])));
}
// パパとおはなし（今の服装・天気・おうちの出来事に合わせてほめてくれる）
function papaTalk() {
  if (!papaUpHere()) return;
  const hat = HATS.find(x => x[0] === save.wear.hat), top = TOPS.find(x => x[0] === save.wear.top);
  const wName = { rain: '雨', snow: '雪', thunder: 'かみなり' }[O.weather];
  const pool = [
    'けんちゃんが かいた 2078年の 家、パパ だーいすきだよ！',
    '12×12＝144、金庫の ひみつは もう 見つけた？',
    '日東こうちゃ いれてくれたら パパ うれしいなあ〜',
    'たまには 274かいの 外階段から スカイツリーを 見てみようか！',
    'こたつに 入ると ぽかぽかで つい ねむくなっちゃうね'
  ];
  if (hat && hat[0] !== 'none') pool.push(`その「${hat[1]}」、すごく にあってるよ！`);
  if (top && top[0] !== 'red') pool.push(`きょうの「${top[1]}」の ふく、かっこいいなあ！`);
  if (wName) pool.push(`そとは ${wName} だけど、おうちは あったかくて あんしんだね`);
  if (save.cnt.brush) pool.push('洗面台で はみがき がんばったね！ ぴかぴかだぞ！');
  if (save.cnt.washM) pool.push('洗濯機 まわしてくれて ありがとう！ いいにおい〜');
  if (Object.keys(save.got).length >= 5) pool.push('たからものだな、いっぱい 集まって すごいね！');
  sfx('papaLaugh', { pos: wp(F.papaUp), v: .65, rate: rnd(.96, 1.06) });
  S.papaCheer = 1.6; S.papaBounce = .8; count('papa'); checkAch();
  toast('👨', pick(pool), 'パパの おはなし');
}
// こたつで起きてるパパをタップ（飲み物・みかんを持っていれば直接渡せる！）
function papaUpUse() {
  if (!papaUpHere()) return;
  if (H.held && H.held.it.id === 'mug') return papaDrink();
  if (H.held && /^mikan\d$/.test(H.held.it.id)) return papaMikan();
  const list = [
    { ic: '🙌', n: 'たかいたかい！', f: papaHigh },
    { ic: '✊', n: 'じゃんけん', f: papaJanken },
    { ic: '🧮', n: 'けいさんクイズ', f: papaQuiz },
    { ic: '☕', n: 'のみものを あげる', f: papaDrink },
    { ic: '🍊', n: 'みかんを あげる', f: papaMikan },
    { ic: '💬', n: 'おはなし', f: papaTalk }
  ];
  if (papaNight()) list.push({ ic: '🛏️', n: 'ベッドで ねる', f: () => papaWake(0) });
  UI.choose('パパと あそぶ', list, x => { UI.close(); later(.06, x.f); }, { m: 120 });
}
async function sleepUse() { const b = F.bed, w = b.localToWorld(V3(0, 0, .72)); if (P.sleep) return; const q = b.rotation.y; count('sleep'); const n2 = items.has('num2'), bk = await camTo(w.x, 1.62, w.z, q, n2 ? -.1 : .35, 1.3); const pick2 = () => { const it = items.get('num2'); if (it) it.use(); const b = $('#winbar [data-n]'); b && b.remove(); };
  S.bunk = (x, y) => { const a = aim(x, y); if (!a || a.d > 2.2) return; if (a.it.id === 'num2') pick2(); else if (/^(gem|mido)/.test(a.it.id)) a.it.use(); };      // ベッドの上にいる間は 上の段の物を タップでひろえる
  UI.winbar(`<div>${n2 ? '<button class="btn p" data-n>2を ひろう</button>' : ''}<button class="btn${n2 ? '' : ' p'}" data-s>あさまで ねる</button><button class="btn" data-o>おりる</button></div>`, async e => { if (e.dataset.n !== undefined) return pick2(); S.bunk = null; UI.winOff(); if (e.dataset.s !== undefined) { S.lamp0 = S.lamp; if (S.lamp) pull(0, 1); await wait(.7); const o = document.createElement('div'); o.style.cssText = 'position:absolute;inset:0;background:#050309;opacity:0;transition:opacity .8s'; $('#fx').append(o); o.offsetWidth; o.style.opacity = 1; for (let i = 0; i < 3; i++) chirp([7, 4, 0][i], .4, i * .5); await wait(1.4); const m = T.min; T.min = 420; if (m >= 420) { if (++T.d > dim(T.y, T.m)) { T.d = 1; if (++T.m > 12) { T.m = 1; T.y++; } } } fired = {}; api.timeSet(); await wait(.8); o.style.opacity = 0; if (!S.lamp) pull(1, 1); later(1, () => o.remove()); jingle('good'); toast('🌅', 'おはよう！', `${T.m}月${T.d}日の あさだよ`); secretOn('sleep'); await wait(1); } await bk(); unstick(); }); }
/* ================= きまぐれな できごと ================= */
let evT = 70, evL = []; const night = () => O.sun.alt < -5, free = () => !S.busy && !UI.isOpen() && !S.view && !S.sit && !S.inTub && !S.inKotatsu && !P.lock; export const EV = {
  star: [() => night() && O.weather === 'clear', () => { evOn('star', 'star', 1); O.shootingStar(); later(1.5, O.shootingStar); chirp(24, .3); chirp(28, .3, .1); chirp(31, .3, .2); later(3, () => gem(scene, V3(-.62, RM.C.top + .05, RM.C.z0 + .4))); }], ufo: [() => night(), () => { evOn('ufo', 'ufo', 1); O.pass('ufo', 11, 12, -90); sfx('slideUp', { v: .6 }); }], airship: [() => O.sun.day > .6, () => { evOn('airship'); O.pass('airship', 26, 20, -150); }], cat: [() => true, () => { const c = O.getFly('cat'); evOn('cat', 'cat', 1); c.visible = true; sfx('meow', { pos: V3(-.6, 1.1, -.2) }); tween(9, k => { const x = k < .3 ? lerp(-1.15, -.62, k / .3) : k > .75 ? lerp(-.62, -.1, (k - .75) / .25) : -.62; c.position.set(x, 1.065 + Math.abs(Math.sin(k * 60)) * (k < .3 || k > .75 ? .012 : 0), -.19); c.rotation.y = k > .3 && k < .75 ? -1.1 : 0; }, ease.lin).then(() => c.visible = false); later(4.2, () => sfx('meow', { pos: V3(-.6, 1.1, -.2), rate: 1.15 })); }],
  butterfly: [() => true, butterfly], drone: [() => !items.has('gift'), droneIn], print: [() => !S.copy, () => { evOn('print'); printOut('~' + pick(DT.RIDDLE), true); }], teiden: [() => S.lamp && night(), () => { S.flick = 1.2; sfx('fizz'); later(1.2, () => { pull(0, 1); S.tei = 1; evOn('teiden', 'teiden', 1); }); }]
};
function butterfly() { const n = Math.random() * 10 | 0, o = group(); const dg = I.digit(n, .09, mat(new THREE.Color().setHSL(Math.random(), .85, .6), { roughness: .4, emissive: 0x332211 })); o.add(dg); const wm = mat(0xfff0a8, { side: THREE.DoubleSide, roughness: .6, transparent: true, opacity: .9, emissive: 0x554411 }), wg = new THREE.CircleGeometry(.055, 16); wg.scale(1, .75, 1); wg.translate(.055, 0, 0); const w = [1, -1].map(s => { const q = keep(new THREE.Mesh(wg, wm)); q.scale.x = s; q.position.set(s * .012, .055, -.01); o.add(q); return q; }); scene.add(o); evOn('butterfly'); let live = 1; const t0 = rnd(9), a = [-.1, 1.5, 1.4]; const id = 'bf'; if (items.has(id)) unreg(id); reg(id, o, { name: `${n} の ちょうちょ`, useL: 'つかまえる', box: [.2, .16, .1, 0, .05, 0], use() { live = 0; sparkle(wp(o), 26); unreg(id); jingle('get'); toast('🦋', `${n} の ちょうちょを つかまえた！`, n === 7 ? 'ラッキー7！' : ''); later(.8, gotRare); } }); tween(26, k => { if (!live) return; const t = t0 + k * 26; o.position.set(a[0] + Math.sin(t * .5) * 1.2, a[1] + Math.sin(t * 1.3) * .28 + (k > .93 ? (k - .93) * 20 : 0), a[2] + Math.cos(t * .37) * .75 + .3); o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z) + Math.sin(t * 2) * .35; w.forEach((q, i) => q.rotation.y = (i ? -1 : 1) * Math.sin(t * 16) * 1.0); }, ease.lin).then(() => live && unreg(id)); }
function droneIn() { evOn('drone', 'drone', 1); const d = F.makeDrone(), g = F.makeGift(); g.position.y = .13; d.add(g); scene.add(d); const s = sfx('drone', { pos: V3(.7, 1.6, RM.C.z0 + .5) }), e = V3(.735, RM.C.top - .128, RM.C.z0 + .43), a = V3(1.6, 2.6, 3.4); let run = 1; const sp = () => { if (!run) return; d.userData.rot.forEach((r, i) => r.rotation.y += .9 * (i % 2 ? 1 : -1)); later(.016, sp); }; sp(); tween(3.2, k => { d.position.lerpVectors(a, e, k); d.position.y = lerp(a.y, e.y, k ** 3) + (1 - k) * .1; d.rotation.y = (1 - k) * 2; S.dirty = 2; }, ease.io).then(async () => { scene.attach(g); g.rotation.set(0, 0, 0); g.position.y = RM.C.top; sfx('put', { pos: e }); reg('gift', g, { name: 'おとどけもの', useL: 'あける', use() { const p = wp(g).add(V3(0, .1, 0)); unreg('gift'); burst(p, 60, [0xff4d74, 0xffc23d, 0x59d66b, 0x4db4ff], 2, { s: .02, flat: 1, g: 2 }); jingle('fan'); later(.5, gotRare); } }); await wait(.5); tween(2.4, k => { d.position.lerpVectors(e, a, k * k); }, ease.lin).then(() => { run = 0; s && s.stop(.3); scene.remove(d); }); }); }
function tickEv(dt) { if (!free()) return; evT -= dt; if (evT > 0) return; const l = Object.keys(EV).filter(k => EV[k][0]() && !evL.includes(k)); if (!l.length) return; const k = pick(l.filter(k => !save.ev[k]).length && Math.random() < .5 ? l.filter(k => !save.ev[k]) : l); evL = [k, ...evL].slice(0, 3); evT = rnd(70, 130); EV[k][1](); }
/* ================= たな・数字のカケラ ================= */
const shG = group(); F.shelf.add(shG); export function fillShelf() { shG.clear(); let i = 0; const put = o => { const s = F.shelfSlots[i++]; if (!s) return; o.position.set(...s); shG.add(o); }; for (let n = 0; n < 10; n++) if (save.got['n' + n]) put(I.digit(n, .15)); for (const k in DT.RARE) if (save.got[k] && i < 24) { const g = group(plane(.14, .14, mat(0xffffff, { map: canvasTex(128, 128, q => { q.font = '100px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(DT.RARE[k][0], 64, 70); }), transparent: true, alphaTest: .3 }), 0, .085, 0), box(.09, .012, .05, M.gold, 0, .006, 0)); g.children[0].userData.noline = true; put(g); } S.dirty = 5; }
const NP = [[RM.toilet, TCX + .14, .785, -1.87, 0], [I.pc, -.06, 0, -.18, 0], [F.bed, -.2, 1.375, -.7, .8], [I.drawers.fuku, .24, -.142, .08, .2], [null, -.8, .072, RM.C.z0 + .14, .3], [F.kotatsu, .55, 0, -.42, 2.4], [I.sw, -.17, .181, .012, 0], [null, 1.49, 2.32, 1.35, .5], [I.drawers.hon, .30, -.178, .10, -.2], [null, RM.R.x1 - .04, .002, .34, -1.2]];
let jctRegged = false;
function register1F() {
  if (jctRegged) return; jctRegged = true;
  const R0 = (id, o, d) => reg(id, o, d);
  R0('jctStair', JCT.jct.stairDoor, { name: '1F かいだん（274Fまで 4368だん）', useL: 'あける', box: [.96, 2.08, .22, 0, 1.04, 0], use: stairDoor1FUse });
  R0('jctDir', JCT.jct.dirBoard, { name: '1F マンション案内', useL: '見る', box: [1.2, .9, .12, 0, 0, 0], use: jctDirUse });
  R0('jctMail', JCT.jct.mailbox, { name: '27401 ゆうびんポスト', useL: 'おたよりを見る', box: [.18, .72, 1.02, 0, 0, 0], use: jctMailUse });
  R0('jctInfo', JCT.jct.infoSign, { name: '市川JCT あんないばん', useL: 'ながめる', box: [1.4, 1.2, .35, 0, 1.45, 0], use: () => jctView(false) });
  R0('jctVend', JCT.jct.vend, { name: '1F じはんき', useL: 'のみものを かう', box: [1.1, 1.85, .8, 0, .92, 0], use: jctVendUse });
  R0('jctCross', JCT.jct.crossBtn, { name: '押しボタン式 しんごうき', useL: 'ボタンをおす', box: [.42, 1.6, .42, 0, 1.1, 0], use: jctCrossUse });
  R0('jctBus', JCT.jct.busStop, { name: '市川JCT バス停', useL: 'バスを よぶ', box: [.62, 2.35, .62, 0, 1.18, 0], use: jctBusStopUse });
  R0('jctCar', JCT.jct.carBtn, { name: '市川JCT スイッチ', useL: 'はたらくくるま・花火', box: [1.04, 1.55, .36, 0, .95, 0], use: jctCarBtnUse });
  R0('jctScope', JCT.jct.scope, { name: '展望そうがんきょう', useL: 'のぞいてみる', box: [.55, 1.45, .55, 0, .75, 0], use: () => jctView(true) });
}
export function setup() {
  // 旧バージョン（もようがえ）で保存された家具位置や旧向きPC位置が残っていれば掃除して新レイアウトを確実に反映
  for (const k of Object.keys(save.place)) if (k.startsWith('f_')) delete save.place[k];
  if (save.place.pc && save.place.pc.r && Math.abs(save.place.pc.r[1]) < 1.2) delete save.place.pc;
  S.mailUnread = (save.mails || []).filter(m => m.reply && m.unread).length;
  for (const n in NP) if (!save.got['n' + n]) { const [par, x, y, z, r] = NP[n], o = I.digit(+n, .075); o.position.set(x, y, z); o.rotation.y = r; (par || scene).add(o); reg('num' + n, o, { name: '？？？', useL: 'ひろう', pad: .05, prio: true, on: () => +n === 3 ? I.drawers.fuku.userData.open : +n === 8 ? I.drawers.hon.userData.open : true, use() { const p = wp(o); unreg('num' + n); sparkle(p, 24); got('n' + n, DT.NUMS[n]); S.dirty = 5; } }); }
  const R0 = (id, o, d) => reg(id, o, d);
  R0('sw', I.sw, { name: '電気の レバー', get useL() { return S.lamp ? 'OFFに する' : 'ONに する'; }, box: [.45, .34, .09, 0, 0, .035], use() { const v = S.lamp ? 0 : 1; pull(v); act(v ? 'on' : 'off'); } });
  R0('clock', I.clock, { name: 'デジタル時計', useL: '時間を かえる', hl: I.clock, box: [.58, .35, .08, 0, 0, 0], use() { act('clock') || later(.05, () => UI.clockPanel(T)); } }); R0('alarm', I.alarm, { name: '目ざまし時計', get useL() { return S.ring ? 'とめる！' : 'セットする'; }, hold: true, holdL: 'もつ', use() { if (S.ring) { stopBell(); sfx('putm'); count('stopb'); act('alarm'); return; } act('alarm') || UI.alarmPanel(T); } });
  R0('kuku', I.kuku, { name: '九九ひょう', useL: '大きく 見る', hold: true, wall: true, wallfix: true, use() { act('kuku'); UI.table(1, 9, '九九ひょう'); } }); R0('ju', I.juhachi, { name: '十のだんから 十八のだん', useL: '大きく 見る', hold: true, wall: true, wallfix: true, use() { act('ju'); UI.table(10, 18, '十のだんから 十八のだん'); } });
  const calcU = (n) => () => { if (act('calc')) return; UI.calcPad(n, (q, s) => { const L0 = n ? null : I.calc.userData.lcd; L0 && L0.redraw((g, W, HH) => { g.fillStyle = '#aebf9c'; g.fillRect(0, 0, W, HH); text(g, s, W - 12, HH / 2 + 4, 56, '#1c241a', { a: 'right', max: W - 20 }); }); if (q.d === 1n) { const v = q.n; if (v.toString().replace('-', '').length >= 20) count('bigNum'); if (v > 1n && v < 10n ** 24n && isP(v)) { count('prime'); } if (v === 2078n && secretOn('n2078')) { O.setTower('rainbow'); O.fireworks(10); UI.confetti(80); later(30, () => O.setTower(save.set.tower)); } api.calcVal && api.calcVal(v); if (v === 144n && secretOn('n144')) { UI.confetti(80); later(1.5, () => got('coin')); } if (n === 4) glyphs(camera.localToWorld(V3(0, .1, -.8)), 16, '★✦', { sp: .6, vy: 1, s: .1, hue: .13 }); } checkAch(); }); };
  R0('calc', I.calc, { name: '電卓', useL: 'けいさん', hold: true, use: calcU(0) }); R0('pc', I.pc, { name: 'けんとの ノートPC', get useL() { return S.mailUnread ? '💌 おへんじ' : 'メール・PC'; }, hold: true, box: [.38, .26, .26, 0, .12, 0], use: pcUse }); R0('tnt', I.tnt, { name: 'TNT', useL: 'スイッチ！', get hold() { return !S.fuse || true; }, use: ignite, heldUse: ignite, heldL: 'スイッチ！' });
  R0('mug', I.mug, { name: 'マグカップ', useL: 'なかみ', hold: true, use: drinkUI, heldUse: sip, get heldL() { return cup ? 'のむ' : 'なかみ'; }, putS: 'putm', face: -.5 }); R0('mido', I.mido, { name: 'クリーパー', get useL() { return mi.st === 'hide' ? 'みつけた！' : 'つんつん'; }, prio: () => mi.st === 'hide', hold: true, use: midoTap, heldUse: midoTap, heldL: 'つんつん' }); setDrink(save.drink, true);
  for (const [id, n] of [['fuku', '「ようふく」の ひきだし'], ['den', '「でんたく」の ひきだし'], ['hon', '「本」の ひきだし']]) { const d = I.drawers[id], u = d.userData; R0(id, d, { name: n, get useL() { return u.open ? 'しめる' : 'あける'; }, box: [u.w, u.h, .06, 0, 0, u.d / 2 + .02], use: () => drawerUse(id) }); }
  { const f = I.drawers.fuku, h = group(); f.add(h); R0('wear', h, { name: 'ふくと ぼうし', useL: 'きがえる', soft: true, hl: f, on: () => f.userData.open, box: [.44, .10, .26, -.10, -.10, .01], use: () => wearUI(0) }); const d = I.drawers.den; [1, 2, 3, 4].forEach((n, i) => { const h = group(); h.position.set(-.18 + i * .12, d.userData.floor + .02, i % 2 ? .04 : -.04); d.add(h); R0('calc' + n, h, { name: ['ドレミ電卓', 'ロボ電卓', 'スケルトン電卓', '金の 電卓'][i], useL: 'つかう', on: () => d.userData.open, box: [.095, .05, .14, 0, .01, 0], use: calcU(n) }); }); const bk = I.drawers.hon.userData.books; [['さんすうの本', () => UI.mathBook(Math.random() * DT.MATH.length | 0)], ['クイズの本', UI.quizMenu], ['ひみつの本', UI.secretBook]].forEach(([n, f], i) => R0('book' + i, bk[i], { name: n, useL: 'よむ', on: () => I.drawers.hon.userData.open, use() { sfx('page'); f(); } })); }
  R0('copy', I.copier, { name: 'コピー機', useL: 'コピーする', use() { act('copy') || UI.copyPanel(printOut, FONT); } }); R0('bag', I.bag, { name: 'おゆの ポット', useL: 'お湯を わかす', hold: true, putS: 'putm', box: [.34, .4, .28, 0, .2, 0], use: boilUse });
  R0('hook', I.hook, { name: 'ポットの スイッチ', useL: 'カチッ', pad: .05, box: [.14, .16, .06, 0, 0, .02], use: hookUse }); R0('secD', I.secret, { name: '…？', useL: 'おしてみる', box: [.44, .76, .03, .239, 0, 0], use() { if (save.own.sec) secDoor(S.secV ? 0 : 1); else { sfx('knock', { pos: wp(I.secret) }); toast('🤔', 'びくとも しない…', 'どこかに スイッチが あるのかな'); } } }); R0('safe', I.safe, { name: '金庫', get useL() { return save.secret.safe ? 'なかを 見る' : 'あける'; }, on: () => S.secV, use() { if (save.secret.safe) { UI.letter(); } else UI.safePad(); } }); if (save.own.sec) secDoor(1, true); if (save.secret.safe) openSafe(true);
  R0('win', (() => { const g = group(); g.position.set(RM.WIN.x, RM.WIN.y, 0); scene.add(g); return g; })(), { name: 'まど', useL: 'ながめる', thru: true, box: [.84, .74, .06, 0, 0, -.01], use: lookOut }); R0('door', RM.door, { name: '男子トイレの ドア', get useL() { return doorV ? 'しめる' : 'あける'; }, get use2L() { return 'ノック'; }, use2: () => knock(), can2: () => !doorV, box: [.87, 1.98, .08, -.435, 1, 0], use: () => doorUse() });
  R0('exitD', RM.exitDoor, { name: '出口（274かいへ）', get useL() { return exitV ? 'しめる' : 'あける'; }, box: [RM.EXIT.w, RM.EXIT.h, .1, RM.EXIT.w / 2, RM.EXIT.h / 2, 0], use: () => exitDoorUse() });
  // 試着室インタラクション登録（hl に実メッシュを指定して視線ハイライト対応）
  R0('fitCurt', RM.fitCurtain, { name: '試着室の カーテン', get useL() { return fitOpen ? 'しめる' : 'あける'; }, box: [.10, RM.FIT_D.h, RM.FIT_D.w, 0, RM.FIT_D.h / 2, RM.FIT_D.w / 2], use: () => fitCurtainUse() });
  R0('fitRack', F.fitRoom.rack, { name: 'ようふく ラック', useL: 'きがえる', use2L: 'おまかせ', use2: fitRandom, can2: () => true, hl: F.fitRoom.hangers, box: [1.05, 1.45, .36, 0, -.12, 0], use() { shakeHangers(); wearUI(1); } });
  R0('fitHats', F.fitRoom.hatShelf, { name: 'ぼうし だな', useL: 'ぼうしを えらぶ', box: [.76, .72, .32, 0, .06, 0], use() { sfx('hanger', { pos: wp(F.fitRoom.hatShelf) }); wearUI(0); } });
  R0('fitMir', F.fitRoom.mirror, { name: '大きな かがみ', useL: 'ポーズ！', use2L: 'きがえる', use2: () => wearUI(0), can2: () => true, hl: F.fitRoom.mirrorFrame, box: [.12, F.fitRoom.mh + .1, F.fitRoom.mw + .1, 0, 0, 0], use: fitPose });
  R0('fitPan', F.fitRoom.panel, { name: 'ランウェイ パネル', useL: 'ショー・せってい', pad: .05, use: fitPanelUse });
  // 洗面台インタラクション登録（お風呂ドアの左）
  R0('vanSink', F.vanity.sink, { name: '洗面台', get useL() { return S.vanStream ? '水を とめる' : '水を だす'; }, use2L: 'かおを あらう', use2: vanFaceWash, can2: () => true, box: [.44, .28, .38, 0, 0, 0], use: vanSinkUse });
  R0('vanSoap', F.vanity.soap, { name: 'あわハンドソープ', useL: 'あわを だす', pad: .05, box: [.12, .16, .12, 0, .08, 0], use: vanSoapUse });
  R0('vanBrush', F.vanity.brush, { name: 'はブラシセット', useL: 'はを みがく', pad: .05, box: [.15, .17, .15, 0, .08, 0], use: vanBrushUse });
  R0('vanDryer', F.vanity.dryer, { name: 'ドライヤー', useL: 'かぜを だす', pad: .06, box: [.16, .20, .18, 0, 0, 0], use: vanDryerUse });
  R0('vanMir', F.vanity.mirror, { name: '洗面台の かがみ', get useL() { return S.vanLight ? 'ライトを けす' : 'ライトを つける'; }, use2L: 'かおを あらう', use2: vanFaceWash, can2: () => true, box: [.50, .74, .08, 0, .02, 0], use: vanMirUse });
  // 洗濯機インタラクション登録（洗面台のとなり・左）
  R0('washer', F.washer.panel, { name: '洗濯機', get useL() { return S.washState ? 'せんたく中…' : 'せんたく する'; }, use2L: 'せんざい', use2: washDetUse, can2: () => S.washState === 0, hl: F.washer.body, box: [.64, .26, .42, 0, .02, .06], use: washPanelUse });
  R0('washDoor', F.washer.doorPivot, { name: '洗濯機の ドア', get useL() { return S.washDoor ? 'しめる' : 'あける'; }, box: [.44, .44, .12, .22, 0, 0], use: () => washDoorUse() });
  R0('washDet', F.washer.detergent, { name: 'せんざい・かご', useL: 'せんざいを いれる', pad: .05, box: [.64, .28, .26, 0, 0, 0], use: washDetUse });
  // お風呂インタラクション登録（bathD は壁厚2.38..2.50内に収め誤反応を防止、bathTub は湯面下でアヒルを邪魔しない）
  R0('bathD', RM.bathDoor, { name: 'お風呂の 引き戸', get useL() { return bathOpen ? 'しめる' : 'あける'; }, box: [.08, RM.BATH_D.h, RM.BATH_D.w, 0, RM.BATH_D.h / 2, 0], use: () => bathDoorUse() });
  R0('bathTub', F.bathRoom.tub, { name: 'おふろ（ゆぶね）', useL: 'おふろに はいる', use2L: 'にゅうよくざい', use2: bathSaltUI, can2: () => true, hl: F.bathRoom.tubBody, box: [1.14, .44, 2.34, 0, -.20, 0], use: bathEnter });
  R0('bathShw', F.bathRoom.shower, { name: 'シャワー', get useL() { return S.bathShower ? 'とめる' : 'シャワーを だす'; }, hl: F.bathRoom.showerHead, box: [.42, 1.15, .38, -.08, -.1, .06], use: bathShowerUse });
  R0('bathOke', F.bathRoom.oke, { name: 'ゆおけ', useL: 'ザバーッ！', pad: .06, use: bathOkeUse });
  R0('bathShp', F.bathRoom.shampoo, { name: 'シャンプー', useL: 'あわを だす', pad: .06, use: bathShampooUse });
  R0('bathSlt', F.bathRoom.salts, { name: 'にゅうよくざい', useL: 'お湯を かえる', pad: .06, use: bathSaltUI });
  R0('bathPan', F.bathRoom.panel, { name: 'きゅうとう リモコン', get useL() { return S.bathFilling ? 'おゆはり中…' : 'おゆはり・おいだき'; }, pad: .06, use: bathFillUse });
  R0('bathSw', F.bathRoom.sw, { name: 'おふろの スイッチ', useL: 'ライト・かんき', pad: .06, use: bathSwUse });
  F.bathRoom.ducks.forEach((dk, i) => R0('bDuck' + i, dk, { name: i === 0 ? 'アヒルたいちょう' : 'こアヒル', useL: 'ぎゅっ！', pad: .05, use: () => bathDuckTap(dk) }));
  // 274階 外階段＆エレベーター登録
  R0('extD', RM.extDoor, { name: 'そとかいだん の ドア', get useL() { return extOpen ? 'しめる' : '外に でる'; }, box: [.18, RM.EXT_D.h, RM.EXT_D.w, 0, RM.EXT_D.h / 2, -RM.EXT_D.w / 2], use: () => extDoorUse() });
  R0('extYah', F.stairs.yahho, { name: '274F てんぼう', useL: 'ヤッホー！', pad: .08, use: extYahho });
  R0('extChi', F.stairs.chime, { name: 'えど ふうりん', useL: 'ならす', pad: .08, box: [.14, .34, .14, 0, -.16, 0], use: extChimeUse });
  R0('extLmp', F.stairs.lampSw, { name: 'そとかいだん の 明かり', get useL() { return S.extLamp ? 'けす' : 'つける'; }, pad: .06, use() { S.extLamp ^= 1; sfx('swS', { pos: wp(F.stairs.lampSw) }); } });
  R0('teaBox', I.teaBox, { name: '日東こうちゃ', useL: 'いれる', box: [.48, .34, .18, 0, .17, .07], use: teaUse });
  R0('teaPack', I.teaPack, { name: 'こうちゃパック', useL: 'いれる', hold: true, use: teaUse });
  R0('piP', I.piPoster, { name: '円しゅうりつ', useL: '大きく 見る', use() { sfx('page'); UI.piCard(); } });
  R0('elCall', F.elev.call, { get name() { return `エレベーター（${S.floor}かい）`; }, get useL() { return elevOpen ? 'しめる' : 'よぶ'; }, pad: .06, use: elevCall });
  R0('elPan', F.elev.panel, { name: 'エレベーター（274F・1F）', useL: 'かいを えらぶ', pad: .06, use: elevPanel });
  R0('stSign', F.stairs.sign, { name: '274F さいじょうかい そとかいだん', useL: '1Fへ / 見る', pad: .08, use: stairMenu });
  R0('stMid', F.stairs.midSign, { get name() { return `${S.stairFl}F かいだん（へやなし）`; }, useL: '10かい / 1Fへ', pad: .1, use: stairMenu });
  R0('stStar', F.stairs.bonus, { name: '階段の きらきらスター', useL: 'ひろう！', pad: .12, use: collectStairBonus });
  R0('kSink', F.kitchen.sink, { name: 'キッチンの ながし', get useL() { return S.kStream ? 'とめる' : '水を だす'; }, box: [.5, .36, .42, 0, .1, 0], use: kSink });
  R0('kStove', F.kitchen.stove, { name: 'キッチンの コンロ', useL: 'りょうり する', box: [.58, .22, .46, 0, .06, 0], use: kStove });
  R0('kFridge', F.kitchen.fridge, { name: 'れいぞうこ', get useL() { return frV ? 'しめる' : 'あける'; }, box: [.5, 1.66, .56, 0, 0, 0], use: kFridge });
  drawElev(274); drawBathPanel(); drawWashLcd('たいきちゅう', 'コースを えらんでね');
  const w = F.wc; R0('wcsw', w.sw, { name: 'トイレの でんき', get useL() { return S.wc ? 'けす' : 'つける'; }, use() { S.wc ^= 1; sfx('swS', { pos: wp(w.sw) }); w.sw.children[w.sw.children.length - 1].rotation.x = S.wc ? .15 : -.15; } }); R0('lid', w.lid, { name: 'トイレ', useL: 'すわる', use: () => S.sit || sit(), use2L: 'ふた', use2: () => lidTo(lidV ? 0 : 1), can2: () => true, box: [.4, .3, .5, 0, -.15, .18] }); R0('flush', w.flush, { name: 'ながす レバー', useL: 'ながす', pad: .1, use: flushW }); R0('sink', w.sink, { name: '手あらい', get useL() { return S.stream ? 'とめる' : '手を あらう'; }, use: sink }); R0('roll', w.paper, { name: 'トイレットペーパー', useL: 'カラカラ', use: rollP }); R0('urinal', w.urinal, { name: '男子べんき', useL: 'シャー', use() { if (S.ur) return; S.ur = 1; sfx('tap', { pos: wp(w.urinal), v: .5 })?.stop(2.2); later(2.6, () => { sfx('beep', { pos: wp(w.urinal) }); sfx('flush', { pos: wp(w.urinal), rate: 1.5, v: .7 }); toast('✨', 'じどうで ながれます', '2078年の トイレ'); later(2.5, () => S.ur = 0); }); } });
  R0('frame', F.frame, { name: 'けんちゃんの 絵', get useL() { return S.dood && S.glass ? 'もとに もどる' : '見る'; }, use() { if (S.dood && S.glass) api.doodle(); else UI.picture(!!save.got.glasses); } }); R0('cal', F.cal, { name: 'カレンダー', useL: '日づけ', hold: true, wall: true, wallfix: true, use() { UI.clockPanel(T); } }); R0('papa', F.papa, { name: 'パパ（ねてる）', useL: 'つんつん', use2L: 'くすぐる', use2: papaTickle, can2: () => true, soft: true, on: papaHere, use: papaUse }); R0('papaUp', F.papaUp, { name: 'パパ', useL: 'あそぶ', use2L: 'たかいたかい', use2: papaHigh, can2: () => true, on: papaUpHere, box: [.48, .94, .48, 0, .47, 0], use: papaUpUse }); R0('bunk', (() => { const g = group(); F.bed.add(g); return g; })(), { name: 'けんちゃんの ベッド', useL: 'のぼって ねる', soft: true, hl: null, box: [.88, .16, 1.84, 0, 1.24, 0], use: sleepUse }); R0('robo', F.robo, { name: 'そうじロボ 2078ごう', useL: 'はなす', use() { sfx('robo', { pos: wp(F.robo) }); const n = 2 + Math.random() * 98 | 0; toast('🤖', `${n} は ${isP(BigInt(n)) ? 'そすう' : factorS(n)} ロボ！`); S.rob = 1.5; } });
  F.mikans.push(...MIKAN_P.map(([x, y, z], i) => { const m = F.makeMikan(); m.position.set(x, y, z); F.kotatsu.add(m); const id = 'mikan' + i, eat = () => { sfx('pop'); sfx('sip', { rate: 1.3, v: .6 }); if (H.held && H.held.it.id === id) H.held = null; m.visible = false; toast('🍊', 'もぐもぐ… あまい！', '', { ms: 1600 }); count('mikan'); later(45, () => { F.kotatsu.add(m); m.position.set(x, y, z); m.rotation.set(0, 0, 0); m.visible = true; }); }; R0(id, m, { name: 'みかん', useL: 'たべる', hold: true, temp: true, use: eat, heldUse: eat, heldL: 'たべる' }); return m; }));
  // 家具（固定配置：もようがえは一旦なし。たからものだなは上段のクリーパーを邪魔しない高さに限定）
  R0('f_kotatsu', F.kotatsu, { name: 'こたつ', useL: 'ぬくぬく はいる', soft: true, box: [.82, .42, .82, 0, .21, 0], use: kotatsuEnter });
  R0('f_blockBox', F.blockBox, { name: 'ブロックばこ', useL: 'ブロックを とる', use: blockUI });
  R0('f_plant', F.plant, { name: 'うえき', useL: 'さわる', use() { squash(F.plant, .08); sfx('paper', { pos: wp(F.plant) }); if (Math.random() < .12) gem(scene, wp(F.plant).add(V3(-.25, .05, 0))); } });
  R0('f_shelf', F.shelf, { name: 'たからものだな', useL: 'ずかん', box: [1.1, 1.49, .27, 0, .745, 0], use: () => UI.book() });
  for (const f of Object.values(F.furn)) F.syncSolid(f);
  save.blocks.forEach(([x, y, z, c]) => mkBlock(c, [x, y, z])); save.papers.forEach(r => { if (r.p) { const it = mkPaper(r); it.o.position.set(...r.p); it.o.rotation.set(...r.r); } });
  F.avatar.traverse(o => { o.layers.set(1); o.frustumCulled = false; }); dress(); fillShelf(); O.setTower(save.set.tower); O.setLampFade(() => { }); skyNow(); dayChange(); drawClk(0); drawPc(0); I.copyTex.redraw((g, W, HH) => { g.fillStyle = '#0a2a6a'; g.fillRect(0, 0, W, HH); g.fillStyle = '#5fb4ff'; rr(g, 70, 26, 116, 86, 8); g.fill(); text(g, 'コピー', W / 2, 136, 32, '#fff'); }); if (S.dood === undefined) S.dood = 0; if (save.own.sbook === undefined) I.drawers.hon.userData.books[2].visible = false;
  O.onFire.pop = () => { sfx('fwPop', { v: S.view || RM.zoneAt(P.x, P.z) === 'ext' ? .95 : .35, bus: 'amb', rate: rnd(.8, 1.2) }); }; O.onThunder.hit = () => later(rnd(.25, 1.1), () => sfx('thunder', { bus: 'amb', v: 1, rate: rnd(.85, 1.1) })); setupFun();
}
/* ================= ミラーボール・ミニ新幹線・ふうせん・クリーパー隊 ================= */
const mirror = group(); mirror.visible = false; scene.add(mirror); const beams = []; {
  mirror.add(cyl(.01, .01, .55, M.steel, 0, .28, 0, 8)); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 2), new THREE.MeshBasicMaterial({ color: 0xeaf6ff })), w = new THREE.Mesh(new THREE.IcosahedronGeometry(.173, 2), new THREE.MeshBasicMaterial({ color: 0x4db4ff, wireframe: true })); mirror.add(b, w);
  [0xff4d94, 0x4db4ff, 0xffe04d, 0x59ff9e].forEach((c, i) => { const g = new THREE.ConeGeometry(.42, 2.3, 12, 1, true); g.translate(0, -1.15, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false })); m.rotation.z = .55; m.rotation.y = i * Math.PI / 2; mirror.add(m); beams.push(m); });
  mirror.position.set(.1, 2.6, 2); mirror.traverse(o => o.raycast = () => { });
}
const train = group(); {
  const a = box(.055, .042, .12, mat(0xf6f9ff, { roughness: .2 }), 0, .024, 0, { r: .012 }), l = box(.058, .01, .115, mat(0x2a78e4, { emissive: 0x154080, emissiveIntensity: .6 }), 0, .024, 0), n = box(.057, .011, .035, mat(0x16243a, { roughness: .1 }), 0, .034, .03), b = box(.052, .04, .11, mat(0xf6f9ff, { roughness: .2 }), 0, .023, -.13, { r: .006 }), k = box(.054, .01, .105, mat(0x2a78e4, { emissive: 0x154080, emissiveIntensity: .6 }), 0, .023, -.13), h = ball(.009, glow(0xfff08a), 0, .022, .062, 6, 4);
  train.add(a, l, n, b, k, h); train.position.set(.74, RM.C.top, RM.C.z0 + .16); train.rotation.y = -.35; scene.add(train);
}
const TRH = { p: V3(.74, RM.C.top, RM.C.z0 + .16), ry: -.35 }; let balls = [], popN = 0, jumps = [];
async function discoGo() {
  if (S.disco > 0) return; secretOn('disco'); checkAch(); S.disco = 14; S.rainbow = 14; mirror.visible = true; mirror.position.y = 2.65; party(14); jingle('fan'); toast('🪩', '2078 ミラーボール タイム！', 'おへやが キラキラ ディスコに なったよ！', { gold: 1 });
  await tween(.9, k => { mirror.position.y = lerp(2.65, 2.05, k); }, ease.bounce); const l = [I.mug, I.alarm, I.calc, I.tnt, F.robo];
  for (let i = 0; i < 18 && S.disco > 0; i++) { glyphs(V3(.1, 1.9, 2), 5, '♪★✦', { sp: .7, vy: .6, s: .11, life: 1.2 }); l.forEach(o => { if (H.held && H.held.it.o === o) return; const y = o.position.y; tween(.32, k => { o.position.y = y + Math.sin(k * Math.PI) * .045; }, ease.lin).then(() => { o.position.y = y; }); }); await wait(.62); }
  await tween(.7, k => { mirror.position.y = lerp(2.05, 2.68, k); }, ease.io); mirror.visible = false; S.disco = 0;
}
function trainGo() {
  if (S.trainRun) return; S.trainRun = 1; S.trainT = 0; secretOn('train'); checkAch(); chirp(12, .22, 0); chirp(16, .28, .18); chirp(19, .35, .36); toast('🚅', '2078 ミニ新幹線 しゅっぱつ！', 'おへやの そらを ぐるぐる はしるよ！', { gold: 1 });
  later(9.5, () => { S.trainRun = 0; const a = train.position.clone(); tween(.8, k => { train.position.lerpVectors(a, TRH.p, k); train.rotation.set(0, lerp(train.rotation.y, TRH.ry, k), 0); }, ease.io).then(() => { train.position.copy(TRH.p); train.rotation.set(0, TRH.ry, 0); sparkle(TRH.p.clone().add(V3(0, .06, 0)), 14); if (Math.random() < .45) gem(scene, TRH.p.clone().add(V3(-.06, .04, .08))); }); });
}
function balloonParty() {
  if (balls.length > 0) { toast('🎈', 'ふうせんが もう うかんでるよ！', 'タップして わってみよう！', { ms: 1600 }); return; } popN = 0; const cs = [0xff4d6d, 0xffb703, 0x38b000, 0x00b4d8, 0x9b5de5, 0xff758f, 0x4cc9f0, 0xfee440]; sfx('slideUp', { v: .8 }); toast('🎈', 'ふうせん パーティー！', '5こ わると ぴょんぴょん パワーが でるよ！', { gold: 1 });
  cs.forEach((c, i) => {
    const g = group(), b = ball(.13, mat(c, { roughness: .22, emissive: c, emissiveIntensity: .18 }), 0, 0, 0, 12, 10); b.scale.set(1, 1.18, 1); const k = cyl(.015, .022, .025, mat(c), 0, -.15, 0, 6), s = cyl(.003, .003, .32, M.white, 0, -.31, 0, 4); g.add(b, k, s); const x = rnd(-1.35, 1.45), y = rnd(.95, 1.95), z = rnd(1.05, 3.2); g.position.set(x, .3, z); scene.add(g);
    const id = 'bal' + i + '_' + Date.now() % 10000, o = { id, g, bx: x, by: y, bz: z, ph: rnd(6.28), alive: 1 }; balls.push(o);
    reg(id, g, { name: 'ふわふわ ふうせん', useL: 'パンッ！', pad: .09, prio: true, use() { if (!o.alive) return; o.alive = 0; const p = wp(g); unreg(id); balls = balls.filter(q => q !== o); sfx('pop', { pos: p, rate: .95 + popN * .12, v: 1.1 }); chirp([0, 2, 4, 5, 7, 9, 11, 12][popN % 8], .32); burst(p, 20, [c, 0xffffff, 0xffe066], 1.7, { s: .025, life: 1.2 }); popN++; if (popN === 5) { secretOn('balloon'); checkAch(); jingle('fan'); UI.confetti(80); P.superJump = 1; toast('🎈', 'ふうせん めいじん！', '10びょうかん ぴょんが ちょうジャンプに なるよ！', { gold: 1 }); later(10, () => { P.superJump = 0; }); } } });
  }); later(28, () => { for (const o of [...balls]) if (o.alive) { o.alive = 0; unreg(o.id); } balls = []; });
}
async function creDance() {
  if (S.creDance) return; S.creDance = 1; if (mi.st !== 'home') midoHome(); secretOn('creDance'); checkAch(); party(8); jingle('fan'); toast('🟩', 'クリーパー ダンス隊 とうじょう！', 'みんなで ぴょんぴょん ダンス！', { gold: 1 }); const c = I.mido.position.clone(), mk = (x, col) => { const g = group(), m = mat(col, { roughness: .35, emissive: col, emissiveIntensity: .25 }); g.add(box(.07, .07, .07, m, 0, .145, 0), box(.05, .075, .04, m, 0, .072, 0), box(.06, .035, .06, m, 0, .018, 0)); g.position.set(c.x + x, c.y, c.z + .04); scene.add(g); return g; }, a = mk(-.14, 0x4de0ff), b = mk(.14, 0xffd24d);
  for (let i = 0; i < 16; i++) { chirp([0, 4, 7, 12, 7, 4, 9, 12][i % 8], .22); face(i % 12); [I.mido, a, b].forEach((o, n) => { const y = c.y; tween(.36, k => { o.position.y = y + Math.sin(k * Math.PI) * .09; o.rotation.y = Math.sin(k * Math.PI * 2) * .6 * (n === 1 ? -1 : 1); }, ease.lin).then(() => { o.position.y = y; }); }); if (i % 3 === 0) glyphs(c.clone().add(V3(0, .2, 0)), 5, '♪★', { sp: .4, vy: .7, s: .09, life: 1 }); await wait(.42); }
  sparkle(a.position, 10); sparkle(b.position, 10); scene.remove(a); scene.remove(b); face(0); S.creDance = 0;
}
/* ずかんの ヒントから よばれるもの */
api.hideUnfound = n => { if (n !== undefined) return midoHide(n); const l = DT.SPOTS.map((_, i) => i).filter(i => !save.mid[i] && (!save.set.creSafe || !HARD.has(i))); midoHide(l.length ? pick(l) : undefined); };
api.forceBoom = k => { if (!DT.BOOMS[k]) return; force.boom = k; const [ic, n] = DT.BOOMS[k]; toast('🧨', `つぎのTNTは「${ic} ${n}」！`, 'つくえの TNTスイッチを おしてみよう！', { gold: 1, ms: 4200 }); };
api.callDrone = () => { if (items.has('gift')) { toast('📦', 'つくえに もう とどいてるよ！', 'プレゼントを あけてみよう', { ms: 2400 }); return; } droneIn(); };
api.triggerEvent = k => {
  const m = DT.EVENT_META[k]; if (!m) return; if (m.mode === 'date') { api.jump({ y: m.y, m: m.m, d: m.d, min: m.min }); T.speed = 1; toast('🕒', `「${DT.EVENTS[k][1]}」の 日時に あわせたよ！`, 'まどの そとや おへやを 見てみよう！', { gold: 1, ms: 3800 }); return; }
  if (k === 'papa') { if (!papaHere()) api.jump({ min: 1320 }); later(.3, () => { evOn('papa'); toast('💤', pick(DT.NEGOTO), 'パパの ねごとを きいたよ！', { gold: 1 }); }); return; }
  if (k === 'star' || k === 'ufo' || k === 'teiden') { if (!night()) api.jump({ min: 1320 }); if (k === 'star') O.setWeather('clear'); if (k === 'teiden' && !S.lamp) pull(1, 1); } else if (k === 'airship' && O.sun.day <= .6) api.jump({ min: 720 }); if (EV[k]) later(.25, () => EV[k][1]());
};
function setupFun() {
  reg('miniTrain', train, { name: '2078 ミニ新幹線', useL: 'しゅっぱつ！', pad: .06, prio: true, use: trainGo });
  H.onJump = () => { if (S.floor !== 274 || RM.zoneAt(P.x, P.z) !== 'room') return; const n = performance.now(); jumps = jumps.filter(t => n - t < 3500); jumps.push(n); if (jumps.length >= 3) { jumps = []; balloonParty(); } };
}
function tickFun(dt, t) {
  if (S.disco > 0) { S.disco = Math.max(0, S.disco - dt); mirror.rotation.y += dt * 1.9; beams.forEach((m, i) => { m.rotation.z = .42 + Math.sin(t * 2.5 + i) * .25; }); }
  if (S.trainRun) { S.trainT = (S.trainT || 0) + dt * 1.35; const a = S.trainT, x = Math.cos(a) * 1.55, z = 2 + Math.sin(a) * 1.35, y = 1.92 + Math.sin(a * 2) * .12; train.position.set(x, y, z); train.rotation.set(0, Math.atan2(-Math.sin(a) * 1.55, Math.cos(a) * 1.35), 0); if (Math.random() < .35) sparkle(V3(x, y, z), 2); }
  if (balls.length) for (const o of balls) if (o.alive) { o.g.position.x = o.bx + Math.sin(t * 1.1 + o.ph) * .14; o.g.position.y = lerp(o.g.position.y, o.by + Math.sin(t * 1.7 + o.ph) * .12, Math.min(1, dt * 2.2)); o.g.position.z = o.bz + Math.cos(t * .9 + o.ph) * .12; }
}
const isP = n => { if (n < 2n) return false; for (let i = 2n; i * i <= n && i < 60000n; i++) if (n % i === 0n) return false; return true; }; const factorS = n => { const f = []; let m = n; for (let p = 2; p <= m; p++) while (m % p === 0) { f.push(p); m /= p; } return f.join('×'); };
/* ポットをわかす ＆ カチッ の スイッチ */
function boilUse() {
  const p = wp(I.bag); sfx('swS', { pos: p }); sfx('fizz', { pos: p, v: 1.1 }); later(.35, () => sfx('pour', { pos: p, v: .55, rate: 1.35 }));
  squash(I.bag, .08); S.boil = 9; I.potLamp.color.set(0xff4a1c);
  toast('♨️', pick(['ゴポゴポ… お湯が わいたよ！', 'あつあつ 100ど！', 'シュワ〜ッ！ お湯が できたよ！']), save.own.sec ? 'あったかい のみもの 作れそう' : '上の スイッチも 「カチッ」と おせそう…');
}
const kachi = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.TextureLoader().load('img/kachi.webp', t => t.colorSpace = THREE.SRGBColorSpace), transparent: true, opacity: 0, depthTest: false })); kachi.scale.set(.2, .145, 1); kachi.raycast = () => { }; kachi.renderOrder = 9; scene.add(kachi); const kbg = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 200, (g, w, h) => { g.fillStyle = '#fffdf2'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = i % 2 ? .78 : 1; g.lineTo(w / 2 + Math.cos(a) * w / 2 * r, h / 2 + Math.sin(a) * h / 2 * r); } g.fill(); }), transparent: true, opacity: 0, depthTest: false })); kbg.raycast = () => { }; kbg.renderOrder = 8; scene.add(kbg);
function hookUse() { const p = V3(-.96, .66, RM.C.z0 + .34); sfx('dial', { v: 2 }); sfx('swS', { v: 1.4 }); if (I.hook.userData.knob) I.hook.userData.knob.rotation.x *= -1; tween(1.9, k => { const s = ease.back(Math.min(1, k * 6)); kachi.position.copy(p); kbg.position.copy(p); kachi.scale.set(.2 * s, .145 * s, 1); kbg.scale.set(.3 * s, .23 * s, 1); kachi.material.opacity = kbg.material.opacity = k > .8 ? (1 - k) * 5 : 1; }, ease.lin); if (!save.own.sec) { save.own.sec = 1; store(); later(.7, () => { secDoor(1); secretOn('hook'); say('secret1', 2); }); } else { later(.4, () => secDoor(S.secV ? 0 : 1)); } }
function secDoor(v, q) { if (S.secV === v) return; S.secV = v; const a = I.secret.rotation.y, b = v ? -1.95 : 0; if (q) { I.secret.rotation.y = b; return; } sfx(v ? 'doorO' : 'doorC', { pos: wp(I.secret), rate: 1.3, v: .8 }); tween(v ? .9 : .4, k => { I.secret.rotation.y = lerp(a, b, k); S.dirty = 2; }, ease.io); }
function openSafe(q) { const d = I.safe.userData.door; I.safeTex.redraw((g, W, HH) => { g.fillStyle = '#081108'; g.fillRect(0, 0, W, HH); text(g, '1 4 4', W / 2, HH / 2 + 4, 62, '#6dff8e'); }); if (q) return; sfx('safeO', { pos: wp(I.safe) }); tween(1.3, k => { d.rotation.y = -1.7 * k; S.dirty = 2; }, ease.io); later(6, () => tween(.6, k => { d.rotation.y = -1.7 * (1 - k); })); }
api.safeOpen = () => { openSafe(); secretOn('safe'); say('safe', 2); later(2, () => { got('letter'); later(1.6, () => { got('glasses'); }); later(3.4, UI.letter); }); };
api.quizEnd = (pf, best, r) => { if (pf) { UI.confetti(150); jingle('fan'); say('perfect', 2); O.fireworks(9); if (best) later(3.2, () => say('record', 2)); if (Math.random() < .35) later(4, gotRare); } else { jingle('get'); if (r >= .7) say('good', 1); } later(2.5, checkAch); };
api.homeAll = () => { for (const it of items.values()) { if (it.block || it.rec || it.temp) continue; if (it.hold && it.home) { if (it.o.parent !== scene && !it.furn) continue; it.o.position.copy(it.home.p); it.o.rotation.copy(it.home.r); if (it.furn) F.syncSolid(it.furn); } } save.place = {}; store(); for (const f of Object.values(F.furn)) F.syncSolid(f); unstick(); S.dirty = 5; jingle('magic'); toast('🏠', 'もとの 絵の とおりに なったよ'); };
/* パソコンの画面：けんと（メール送信中・ママのおへんじ着信通知もリアルタイム表示！） */
let pcN = -1; function drawPc(t) {
  const fx = S.pcMailFx > 0 ? 1 : 0, ur = S.mailUnread > 0 ? 1 : 0;
  const k = `${Math.floor(t / 3)}|${fx}|${ur}|${(save.mails || []).length}`;
  if (k === pcN) return; pcN = k;
  I.pcTex.redraw((g, W, HH) => {
    const l = g.createLinearGradient(0, 0, 0, HH); l.addColorStop(0, '#0b2a5e'); l.addColorStop(1, '#061333'); g.fillStyle = l; g.fillRect(0, 0, W, HH);
    g.strokeStyle = 'rgba(110,190,255,.16)'; g.lineWidth = 2;
    for (let x = 0; x < W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, HH); g.stroke(); }
    for (let y = 0; y < HH; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    if (fx) {
      g.fillStyle = '#143c7a'; rr(g, 38, 84, W - 76, HH - 168, 28); g.fill();
      g.strokeStyle = '#6fe2ff'; g.lineWidth = 8; rr(g, 38, 84, W - 76, HH - 168, 28); g.stroke();
      text(g, '📤 ママへ そうしんちゅう…', W / 2, 185, 52, '#ffe87a', { max: W - 120 });
      text(g, '🖨️ コピー機から プリントされるよ！', W / 2, 275, 36, '#ffffff', { max: W - 120 });
      text(g, 'mama@house2078.jp', W / 2, 345, 32, '#8fd8ff');
      return;
    }
    g.shadowColor = '#4fb4ff'; g.shadowBlur = 22; text(g, 'けんと', 205, 102, 110, '#dff3ff'); g.shadowBlur = 0;
    if (ur) {
      g.fillStyle = '#d93868'; rr(g, 32, 174, 360, 62, 14); g.fill();
      text(g, '💌 ママから おへんじ！', 212, 206, 30, '#fff', { max: 340 });
    } else {
      g.fillStyle = '#1a4a8a'; rr(g, 32, 174, 360, 56, 14); g.fill();
      text(g, `✉️ ママへメール ${(save.mails || []).length}つう`, 212, 202, 28, '#ffe685', { max: 340 });
    }
    const tt = UI.total().reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
    text(g, 'ずかん', 36, 268, 34, '#8fd0ff', { a: 'left' });
    g.fillStyle = '#123a75'; rr(g, 36, 298, 340, 30, 10); g.fill();
    g.fillStyle = '#5fc4ff'; rr(g, 36, 298, Math.max(20, 340 * tt[0] / tt[1]), 30, 10); g.fill();
    text(g, `${tt[0]} / ${tt[1]}`, 36, 368, 42, '#fff', { a: 'left' });
    text(g, `クリーパー ${save.midN}かい`, 36, 434, 34, '#a5f0b0', { a: 'left' });
    g.strokeStyle = '#59c0ff'; g.lineWidth = 6; g.beginPath(); g.arc(566, 232, 142, 0, 7); g.stroke(); g.lineWidth = 2;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(566, 232, 142 * Math.abs(Math.sin(i * .8 + t * .3)), 142, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(566, 232, 142, 142 * i / 4, 0, 0, 7); g.stroke(); }
    const s = '3.14159265358979323846'; text(g, s.slice(0, 2 + Math.floor(t / 3) % 20), 566, 440, 36, '#8fd0ff', { max: 330 });
  });
}
/* 置いたとき＆床材ごとのリアル足音 */
H.placed = (it, s) => { S.dirty = 5; if (!s) return; if (it.block) { const x = s.toss ? it.o.position : null; if (x && !s.toss) return; count('block'); sfx('put', { rate: 1.5 }); saveBlocks(); checkAch(); if (!s.toss && !H.held) newBlock(); return; } if (it.rec) { it.rec.p = it.o.position.toArray().map(v => +v.toFixed(3)); it.rec.r = [it.o.rotation.x, it.o.rotation.y, it.o.rotation.z].map(v => +v.toFixed(3)); if (!save.papers.includes(it.rec)) save.papers.push(it.rec); store(); } if (it.furn) { F.syncSolid(it.furn); count('furn'); unstick(); sfx('drawerC', { v: .8 }); checkAch(); } if (it.id === 'mido') { mi.st = 'home'; mi.t = rnd(30, 60); squash(I.mido); sfx('squeak'); } }; H.picked = it => { if (it.block) saveBlocks(); if (it.id === 'mido' && mi.st === 'hide') midoFound(); S.dirty = 5; };
H.moved = it => { if (it.block) saveBlocks(); else if (it.rec) { it.rec.p = it.o.position.toArray().map(v => +v.toFixed(3)); it.rec.r = [it.o.rotation.x, it.o.rotation.y, it.o.rotation.z].map(v => +v.toFixed(3)); store(); } }; H.guard = it => !S.busy || (S.fuse > 0 && it.id === 'tnt') || it.furn;
H.step = p => {
  const v = p.crouch ? .5 : 1, i = Math.random() * 4 | 0, z = RM.zoneAt(p.x, p.z);
  if (z === 'ext') return sfx('metalStep' + i, { v: v * rnd(.9, 1.12), rate: rnd(.94, 1.06) });
  if (z === 'jct') return sfx('asphStep' + i, { v: v * rnd(.9, 1.12), rate: rnd(.94, 1.06) });
  if (z === 'lobby1') return sfx('tile' + i, { v: v * rnd(.85, 1.08), rate: rnd(.92, 1.05) });
  if (z === 'bath') return sfx('wetStep' + i, { v: v * rnd(.9, 1.1), rate: rnd(.94, 1.06) });
  if (z === 'fit') return sfx('carpet' + i, { v: v * rnd(.85, 1.08), rate: rnd(.95, 1.05) });
  const rug = z === 'room' && Math.hypot(p.x - .42, p.z - 3.55) < .92;
  sfx((z === 'wc' || z === 'hall' ? 'tile' : rug ? 'rug' : 'step') + i, { v: v * rnd(.85, 1.1), rate: rnd(.94, 1.06) });
  if (!rug && z === 'room' && Math.random() < .035) sfx('creak', { v: .8, rate: rnd(.8, 1.2) });
};
voiceHook.on = () => { };
/* ================= 毎フレーム ================= */
const rb = { x: .3, z: 2.1, a: 0, t: 2, go: 0 }; let ambT = 0, wk = 0, lastZone = 'room', chimeAutoT = 8;
export function tick(dt, t) {
  save.cnt.play = (save.cnt.play || 0) + dt; if (P.walked - wk > 5) { save.cnt.walk = (save.cnt.walk || 0) + P.walked - wk; wk = P.walked; store(); checkAch(); } tickTime(dt, t); if (T.speed > 1 || t % 5 < dt) { skyNow(); if (T.speed > 1 && O.sun.alt > -2) S.dirty = Math.max(S.dirty, 1); } else syncHor(); applyLight(dt, t);
  const zn = S.inTub ? 'bath' : RM.zoneAt(P.x, P.z);
  setSpace(zn);
  if (S.floor === 1) {
    JCT.tickJct(dt, t);
    if (zn !== lastZone) {
      lastZone = zn;
      if (zn === 'jct' && !S.jctSaid) { S.jctSaid = 1; toast('🛣️', '目のまえは 市川JCT！', 'C3 東京外環道 × E14 京葉道路の 立体交差だよ！', { gold: 1 }); }
    }
    const av = F.avatar;
    av.position.set(P.x, P.y, P.z); av.rotation.y = P.yaw + Math.PI; av.scale.set(P.size, P.size * (P.crouch ? .6 : 1), P.size);
    const hs = av.userData.hat.userData.sp; if (hs) hs.rotation.y += dt * 14;
    if ((ambT -= dt) < 0) {
      ambT = .25;
      const isJct = zn === 'jct', outGain = isJct ? 1.65 : .55, outLpf = isJct ? 16000 : 1800;
      const w = O.weather, al = O.sun.alt, sm = T.m >= 6 && T.m <= 9;
      ambient('jctAmb', isJct ? 1.35 : .42, isJct ? 16000 : 1400);
      ambient('city', isJct ? .75 : .28, outLpf);
      ambient('room', isJct ? 0 : .35, 3500);
      ambient('rain', (w === 'rain' ? .85 : w === 'thunder' ? 1.15 : 0) * outGain, outLpf);
      ambient('wind', (w === 'snow' ? 1 : w === 'thunder' ? .85 : .25) * outGain, outLpf);
      ambient('birds', w === 'clear' && al > -3 && T.min % 1440 < 660 ? .65 * outGain : 0, outLpf);
      ambient('bugs', w === 'clear' && al < -4 && sm ? .5 * outGain : 0, outLpf);
      ambient('highWind', 0, 1000); ambient('bathAmb', 0, 1000); ambient('bathFan', 0, 1000);
      setBgm(al > 4 ? 'day' : 'night');
    }
    return;
  }
  if (S.pcMailFx > 0) { S.pcMailFx = Math.max(0, S.pcMailFx - dt); if (S.pcMailFx <= 0) pcN = -1; }
  tickMido(dt); tickEv(dt); if (zn === 'room') drawPc(t); tickFun(dt, t);
  // 空間切替の検知（音響空間＋初回入室ボイス＆称号）
  if (zn !== lastZone) {
    lastZone = zn;
    if (zn === 'fit' && !S.fitSaid) { S.fitSaid = 1; say('fit_in', 1); }
    if (zn === 'bath' && !S.bathSaid) { S.bathSaid = 1; say('bath_in', 1); }
    if (zn === 'ext') {
      count('ext'); checkAch();
      if (!S.extSaid) { S.extSaid = 1; say('ext_out', 2); }
      else if (Math.random() < .45) say('ext_high', 0);
    }
  }
  // 下り専用外階段：常時カウンターHUD＋踊り場きらきらスター＋1フロア(18段)ごとの応援＆カウントダウン！
  updateStairHud(zn === 'ext' && (S.stairFl < 274 || P.y < -.08) && !S.view, S.stairFl);
  if (zn === 'ext' && F.stairs.bonus.visible) {
    const bs = F.stairs.bonus;
    bs.rotation.y += dt * 2.4; bs.children[1].rotation.x = t * 1.9;
    bs.position.y = -1.02 + Math.sin(t * 3.6) * .08;
    if (Math.hypot(P.x - 4.38, P.z - (-3.30)) < .72 && Math.abs(P.y - (-1.44)) < .7) collectStairBonus();
  }
  if (zn === 'ext' && P.y <= -2.62 && P.x < 2.72 && !S.stairMv) {
    if (S.stairFl > 2) {
      S.stairFl--; RM.floorState.stairFl = S.stairFl;
      P.y += 2.88; camera.position.y += 2.88;
      RM.extTopCap.visible = false; RM.extMid.visible = true; RM.extDoor.visible = false;
      sfx('metalStep0', { v: .85 });
      onStairFloorEntered(S.stairFl);
    } else {
      setFloor(1, 'stairs'); secretOn('stair1F');
      jingle('fan'); UI.confetti(160); say('perfect', 2);
      toast('🏆', '階段チャンピオン！！ 1Fに とうちゃく なのだ！！', '目のまえの 市川JCTへ ようこそ！ ごほうびプレゼント！', { gold: 1 });
      later(1.6, gotRare);
      return;
    }
  }
  // お風呂のアニメーション（波打つお湯・アヒル・ゆず・あわ・湯気・換気扇）
  if (RM.bath.visible) {
    const bm = F.bathRoom, wMesh = bm.water, pos = wMesh.geometry.attributes.position, base = wMesh.userData.baseY;
    wMesh.position.y = S.bathLevel;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3], bz = base[i * 3 + 2];
      pos.setY(i, Math.sin(bx * 7 + t * 2.4) * .005 + Math.cos(bz * 5 - t * 1.9) * .006);
    }
    pos.needsUpdate = true;
    if (S.bathType === 5) bm.waterM.color.setHSL((t * .14) % 1, .78, .66);
    bm.ducks.forEach(dk => {
      const u = dk.userData;
      if (u.hop > 0) u.hop = Math.max(0, u.hop - dt * 2.4);
      dk.position.y = S.bathLevel - .015 + Math.sin(t * 2.5 + u.ph) * .008 + Math.sin(u.hop * Math.PI) * .18;
      dk.rotation.y += dt * .22 * (u.ph > 3 ? -1 : 1);
      dk.rotation.z = Math.sin(t * 2.1 + u.ph) * .07;
    });
    if (bm.yuzus.visible) bm.yuzus.children.forEach(yz => { yz.position.y = S.bathLevel + Math.sin(t * 2.2 + yz.userData.ph) * .007; yz.rotation.y += dt * .35; });
    if (bm.foams.visible) bm.foams.children.forEach(fb => { fb.position.y = S.bathLevel + .01 + Math.sin(t * 1.8 + fb.userData.ph) * .006; });
    bm.steam.forEach((sp, i) => {
      const u = sp.userData; u.p = (u.p + dt * (S.bathShower ? .34 : .22)) % 1; const k = u.p;
      sp.position.set(4.56 + u.ox + Math.sin(k * 5 + i + t * .6) * .05, S.bathLevel + .08 + k * .78, 4.39 + u.oz + Math.cos(k * 4 + t * .5) * .05);
      sp.scale.setScalar(.12 + k * .26);
      sp.material.opacity = Math.sin(k * Math.PI) * (S.bathLight ? .32 : .14) * (U.uPaint.value > 50 ? 1 : 0);
    });
    if (S.bathFan) bm.fan.rotation.y += dt * 16;
  }
  // 洗面台ボウル水面のアニメーション
  if (S.vanStream || S.vanLevel > .001) {
    S.vanLevel = lerp(S.vanLevel, S.vanStream ? 1 : 0, Math.min(1, dt * (S.vanStream ? 1.8 : 1.2)));
    F.vanity.water.visible = S.vanLevel > .02;
    F.vanity.water.position.y = .725 + S.vanLevel * .045 + Math.sin(t * 7) * .002;
  }
  // 洗濯機の運転アニメーション（給水 → 洗い → すすぎ → 脱水 → 完了）
  if (S.washState > 0) {
    S.washT += dt;
    const p = S.washT / S.washDur, c = WASH_COURSES[S.washCourse] || WASH_COURSES[0], wpW = wp(F.washer.panel);
    const nextState = p < .20 ? 1 : p < .68 ? 2 : p < 1 ? 3 : 4;
    if (nextState !== S.washState) {
      S.washState = nextState;
      if (nextState === 2) { stopWashSnd(); washSnd = sfx('washSpin', { pos: wpW, v: .95 }); }
      else if (nextState === 3) { stopWashSnd(); washSnd = sfx('washDry', { pos: wpW, v: .95 }); }
      else if (nextState === 4) { washStop(true); }
    }
    if (S.washState > 0) {
      const rem = Math.max(1, Math.ceil(S.washDur - S.washT));
      if (rem !== washLastSec) {
        washLastSec = rem;
        const stName = S.washState === 1 ? 'きゅうすい中' : S.washState === 2 ? 'あらい中' : 'だっすい中！';
        const stCol = S.washState === 3 ? '#ffcf66' : '#7dffb8';
        drawWashLcd(stName, `${c.n}  あと${rem}びょう`, stCol);
      }
      // ドラム回転（洗い時は正逆交互回転、脱水時は超高速スピン！）
      const spd = S.washState === 1 ? 2.2 : S.washState === 2 ? Math.sin(S.washT * 1.6) * 5.2 : 24.0;
      F.washer.drum.rotation.z += spd * dt;
      // 泡のぷくぷくアニメーション
      F.washer.foams.children.forEach(fb => { fb.scale.setScalar(.85 + Math.sin(t * 6 + fb.userData.ph) * .22); });
      // にじいろコース時はドラム内ライトを虹色に変化
      if (c.id === 3) F.washer.drumLightM.color.setHSL((t * .45) % 1, .9, .62);
      // 脱水時は本体をブルブル振動！
      if (S.washState === 3) {
        F.washer.body.position.set(Math.sin(t * 88) * .0055, Math.abs(Math.sin(t * 64)) * .0035, Math.cos(t * 76) * .0045);
      } else {
        F.washer.body.position.set(0, 0, 0);
      }
    }
  }
  // 274階 外階段の江戸風鈴（風に揺れてときどき小さく鳴る！）
  if (RM.ext.visible && (zn === 'ext' || zn === 'hall')) {
    if (chimeSwing > 0) chimeSwing = Math.max(0, chimeSwing - dt * .65);
    const windP = O.weather === 'thunder' ? 1.5 : O.weather === 'snow' || O.weather === 'rain' ? 1.15 : .75;
    F.stairs.chime.rotation.z = Math.sin(t * 3.8) * (.09 * windP + chimeSwing * .35);
    F.stairs.chime.rotation.x = Math.cos(t * 2.9) * (.06 * windP + chimeSwing * .2);
    if (zn === 'ext' && (chimeAutoT -= dt) < 0) {
      chimeAutoT = rnd(9, 19);
      sfx('chime', { pos: wp(F.stairs.chime), v: .38, rate: rnd(.97, 1.04) });
    }
  }
  if (S.ring) { I.hands.hammer.rotation.z = Math.sin(t * 150) * .5; I.alarm.userData.body.rotation.z = Math.sin(t * 90) * .035; S.dirty = Math.max(S.dirty, 1); } if (S.fuse > 0) { S.fuse -= dt; const b = 1 + (3 - S.fuse) * .035 + Math.abs(Math.sin(t * (6 + (3 - S.fuse) * 8))) * .05; if (!bodies.size) I.tnt.scale.setScalar(b); I.tnt.localToWorld(sparkP.copy(I.tnt.userData.fuse)); burst(sparkP, 2, [0xffe27a, 0xffb02e, 0xffffff], .9, { s: .011, life: .35, g: 3 }); S.dirty = 2; if (S.fuse <= .02) I.tnt.scale.setScalar(1); } if (S.rainbow > 0) S.rainbow -= dt;
  if (S.planet > 0) { S.planet -= dt; planetG.children.forEach(p => { if (p.userData.s) p.rotation.y += p.userData.s * dt; }); if (S.planet <= 1) planetG.scale.setScalar(Math.max(.001, S.planet)); if (S.planet <= 0) planetG.visible = false; }
  const inRoom = zn === 'room';
  const hot = inRoom && DRINKS[save.drink][2] === 1 && cup > 0 && I.mug.visible;
  if (hot) {
    S._ms = 1;
    I.steam.forEach(s => { const u = s.userData; u.p = (u.p + dt * .28) % 1; const k = u.p; I.mug.localToWorld(s.position.set(Math.sin(k * 7 + u.p * 3 + t * .6) * .014 * (1 + k), .16 + k * .2, Math.cos(k * 5 + t * .5) * .01)); s.scale.setScalar(.035 + k * .075); s.material.opacity = Math.sin(k * Math.PI) * .42 * (.35 + S.lampK * .65) * (U.uPaint.value > 50 ? 1 : 0); });
  } else if (S._ms) { S._ms = 0; I.steam.forEach(s => { s.material.opacity = 0; }); }
  if (S.boil > 0) { S.boil = Math.max(0, S.boil - dt); if (S.boil <= 0) I.potLamp.color.set(0x6e3418); }
  if (inRoom && I.bag.visible) {
    S._ps = 1;
    const potSt = S.boil > 0 ? clamp(S.boil / 2, .25, 1) : .22;
    I.potSteam.forEach((s, i) => { const u = s.userData; u.p = (u.p + dt * (S.boil > 0 ? .55 : .22)) % 1; const k = u.p, sp = i % 2 === 0; I.bag.localToWorld(s.position.set((sp ? -.155 : 0) + Math.sin(k * 8 + i + t) * .015 * (1 + k), (sp ? .34 : .395) + k * (S.boil > 0 ? .28 : .14), (sp ? 0 : -.056) + Math.cos(k * 6 + t) * .01)); s.scale.setScalar(.03 + k * (S.boil > 0 ? .095 : .055)); s.material.opacity = Math.sin(k * Math.PI) * .45 * potSt * (.35 + S.lampK * .65) * (U.uPaint.value > 50 ? 1 : 0); });
  } else if (S._ps) { S._ps = 0; I.potSteam.forEach(s => { s.material.opacity = 0; }); }
  if (S.cook > 0) { S.cook = Math.max(0, S.cook - dt); if (S.cook <= 0) { F.kitchen.burnL.color.set(0x482218); F.kitchen.burnR.color.set(0x482218); } }
  if (S.cook > 0 && inRoom) {
    S._cs = 1;
    F.kitchen.steam.forEach((s, i) => { const u = s.userData; u.p = (u.p + dt * .48) % 1; const k = u.p, left = i % 2 === 0; s.position.set((left ? 1.85 : 2.11) + Math.sin(k * 7 + i + t) * .025, (left ? .93 : 1.0) + k * .32, RM.R.z1 - .28 + Math.cos(k * 5 + t) * .02); s.scale.setScalar(.04 + k * .11); s.material.opacity = Math.sin(k * Math.PI) * clamp(S.cook / 2, 0, 1) * .5 * (U.uPaint.value > 50 ? 1 : 0); });
  } else if (S._cs) { S._cs = 0; F.kitchen.steam.forEach(s => { s.material.opacity = 0; }); }
  S.spin && S.spin.forEach(o => { if (!o.parent) return S.spin.delete(o); o.rotation.y = t * 2; }); const cs = I.clock.userData; if (cs.sw > .01) { cs.sw *= Math.pow(.3, dt); I.clock.rotation.z = Math.sin(t * 5) * cs.sw * .09; S.dirty = Math.max(S.dirty, 1); } else if (cs.sw) { cs.sw = 0; I.clock.rotation.z = 0; }
  if (!papaNight() && S.papaAwake) S.papaAwake = 0;
  const ph = papaHere(), pu = papaUpHere();
  F.papa.visible = ph; F.zzz.visible = ph;
  F.papaUp.visible = pu; F.papaSolid.on = pu;
  if (ph) { F.papa.scale.y = 1 + Math.sin(t * 1.9) * .012; const k = (t * .33) % 1; F.zzz.position.set(.1 + k * .15, .72 + k * .35, .6); F.zzz.material.opacity = Math.sin(k * Math.PI) * .8; F.zzz.scale.setScalar(.05 + k * .08); if ((zt -= dt) < 0) { zt = rnd(9, 20); const d = Math.hypot(P.x - F.bed.position.x, P.z - F.bed.position.z); if (d < 2.6) sfx('snore', { pos: wp(F.papa), v: .5 }); } }
  if (pu) {
    S.papaScale = lerp(S.papaScale, S.papaScaleT, Math.min(1, dt * 6));
    if (S.papaBounce > 0) S.papaBounce = Math.max(0, S.papaBounce - dt * 2.2);
    const bn = S.papaBounce > 0 ? Math.sin((1 - S.papaBounce) * 14) * S.papaBounce * .11 : 0;
    const br = 1 + Math.sin(t * 2.1) * .012 + bn;
    F.papaUp.scale.set(S.papaScale * (1 - bn * .5), S.papaScale * br, S.papaScale * (1 - bn * .5));
    const u = F.papaUp.userData;
    const dx = P.x - F.papaUp.position.x, dz = P.z - F.papaUp.position.z, dist = Math.hypot(dx, dz);
    let ty = 0;
    if (dist < 2.8) {
      let dy = Math.atan2(dx, dz) - F.papaUp.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      ty = clamp(dy, -.8, .8);
    }
    u.head.rotation.y = lerp(u.head.rotation.y, ty, Math.min(1, dt * 5));
    if (S.papaCheer > 0) {
      S.papaCheer = Math.max(0, S.papaCheer - dt);
      u.armL.rotation.x = lerp(u.armL.rotation.x, -2.55 + Math.sin(t * 14) * .22, Math.min(1, dt * 12));
      u.armR.rotation.x = lerp(u.armR.rotation.x, -2.55 - Math.sin(t * 14) * .22, Math.min(1, dt * 12));
    } else {
      u.armL.rotation.x = lerp(u.armL.rotation.x, -.35 + Math.sin(t * 1.6) * .04, Math.min(1, dt * 6));
      u.armR.rotation.x = lerp(u.armR.rotation.x, -.35 - Math.sin(t * 1.6) * .04, Math.min(1, dt * 6));
    }
  }
  // そうじロボ
  const o = F.robo; if (!S.busy) { if (S.rob > 0) { S.rob -= dt; o.rotation.y += dt * 8; } else if (rb.go) { const dx = rb.x - o.position.x, dz = rb.z - o.position.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); let e = a - o.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); o.rotation.y += clamp(e, -dt * 2, dt * 2); if (Math.abs(e) < .2) { const s = dt * .26, nx = o.position.x + dx / d * s, nz = o.position.z + dz / d * s; const bl = RM.solids.some(q => q.on && nx > q.x0 - .17 && nx < q.x1 + .17 && nz > q.z0 - .17 && nz < q.z1 + .17) || Math.hypot(nx - P.x, nz - P.z) < .38; if (bl || d < .05) { rb.go = 0; rb.t = rnd(.5, 4); } else { o.position.x = nx; o.position.z = nz; } } } else if ((rb.t -= dt) < 0) { rb.x = rnd(RM.R.x0 + .3, RM.R.x1 - .3); rb.z = rnd(RM.C.z1 + .35, RM.R.z1 - .85); rb.go = 1; } }
  // アバター（試着室のポーズ＆ファッションショーでくるっとターン＋ジャンプ！）
  const av = F.avatar;
  let py = P.y, rAdd = 0;
  if (S.poseSpin > 0) { S.poseSpin = Math.max(0, S.poseSpin - dt); const k = 1 - S.poseSpin / 1.1; rAdd = clamp(k, 0, 1) * Math.PI * 2; py += Math.abs(Math.sin(clamp(k, 0, 1) * Math.PI * 2)) * .16; }
  av.position.set(P.x, py, P.z); av.rotation.y = P.yaw + Math.PI + rAdd; av.scale.set(P.size, P.size * (P.crouch ? .6 : 1), P.size);
  const hs = av.userData.hat.userData.sp; if (hs) hs.rotation.y += dt * 14;
  // 環境音（空間＆ドア開閉によるリアル遮音・開放感！）
  if ((ambT -= dt) < 0) {
    ambT = .25;
    const isExt = zn === 'ext', isBath = zn === 'bath', isFit = zn === 'fit', isHall = zn === 'hall';
    const outGain = isExt ? 1.45 : isHall ? (extOpen ? .85 : .22) : isFit ? (fitOpen ? .2 : .06) : isBath ? .12 : (S.view ? 1 : clamp(1.35 - Math.hypot(P.x - RM.WIN.x, P.z) * .34, .25, 1)) * (zn === 'wc' ? .25 : 1);
    const outLpf = isExt ? 16000 : isHall ? (extOpen ? 6500 : 750) : isFit ? 900 : 4800;
    const w = O.weather, al = O.sun.alt, sm = T.m >= 6 && T.m <= 9;
    const kLow = isExt ? (274 - S.stairFl) / 273 : 0;
    ambient('city', (.8 + kLow * .65) * outGain, outLpf);
    ambient('room', isExt ? 0 : isFit ? .35 : .68, 4000);
    ambient('rain', (w === 'rain' ? .85 : w === 'thunder' ? 1.15 : 0) * outGain, outLpf);
    ambient('wind', (w === 'snow' ? 1 : w === 'thunder' ? .85 : 0) * outGain, outLpf);
    ambient('birds', w === 'clear' && al > -3 && T.min % 1440 < 660 ? .95 * outGain : 0, outLpf);
    ambient('bugs', w === 'clear' && al < -4 && sm ? outGain : 0, outLpf);
    // 274階 外階段の高層ビル風（下へ降りるほど風が落ち着き、140F以下から地上・市川JCTの走行音が近づいてくる！）
    const hwV = isExt ? (w === 'thunder' ? 1.35 : w === 'snow' ? 1.15 : .92) * (1 - kLow * .72) : isHall ? (extOpen ? .48 : .10) : 0;
    ambient('highWind', hwV, isExt ? 16000 : extOpen ? 4800 : 620);
    ambient('jctAmb', isExt && S.stairFl < 140 ? clamp((140 - S.stairFl) / 140, 0, 1) * .72 : 0, 3200 + kLow * 9000);
    // お風呂の静かな水滴・湯面ゆらぎ＆換気扇
    ambient('bathAmb', isBath ? .95 : bathOpen ? .22 : 0, isBath ? 14000 : 1200);
    ambient('bathFan', S.bathFan ? (isBath ? .85 : bathOpen ? .28 : .06) : 0, isBath ? 8000 : 900);
    setBgm(al > 4 ? 'day' : 'night');
  }
}
export { mi, blocks, printOut, combos, blockUI, wearUI, papaUse, papaTickle, papaWake, papaUpUse, papaDrink, papaMikan, papaHigh, papaJanken, papaJankenPlay, papaQuiz, papaTalk, hookUse, droneIn, butterfly, sit, drawerUse, fitShow, bathEnter, extYahho, vanSinkUse, vanFaceWash, vanSoapUse, vanBrushUse, vanDryerUse, vanMirUse, washDoorUse, washDetUse, washStart, washStop, washPanelUse, setFloor, elevPanel, stairMenu, stairFastDown, jctView, openPcPanel, sendMomMail, kotatsuEnter };
