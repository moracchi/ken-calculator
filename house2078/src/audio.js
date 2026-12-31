// 音：ぜんぶ その場で計算して作る（木・金属・水・ばくはつ…）。声だけ voice.mp3
import { save, camera, clamp, rnd, pick, V3, later } from './core.js';
import VO from './voice-data.js';
let ctx, bus = {}, rev, SR = 44100; const B = {}, D = {};
const TAU = Math.PI * 2;
/* ---- 小さなDSP ---- */
const nz = () => Math.random() * 2 - 1;
const lp = f => { let y = 0; return (x, g = f) => y += (1 - Math.exp(-TAU * g / SR)) * (x - y); };
const hp = f => { const l = lp(f); return (x, g) => x - l(x, g); };
const bp = (f, q = 4) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x, g = f, qq = q) => { const w = TAU * Math.min(g, SR * .45) / SR, a = Math.sin(w) / (2 * qq), c = Math.cos(w); const y = (a * x - a * x2 + 2 * c * y1 - (1 - a) * y2) / (1 + a); x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
const env = (t, a, d) => t < 0 ? 0 : t < a ? t / a : Math.exp(-(t - a) / d);
const modes = (l, t0 = 0) => t => { t -= t0; if (t < 0) return 0; let s = 0; for (const [f, d, a] of l) s += Math.sin(TAU * f * t) * Math.exp(-t / d) * a; return s; };
const osc = () => { let p = 0; return f => { p += f / SR; p -= Math.floor(p); return p; }; };
const sq = p => p < .5 ? 1 : -1, tri = p => 4 * Math.abs(p - .5) - 1, sn = p => Math.sin(TAU * p);
const def = (n, dur, mk, o = {}) => { D[n] = { dur, mk, ...o }; };
function buf(n) {
  if (B[n]) return B[n]; const d = D[n], N = Math.ceil(d.dur * SR), b = new AudioBuffer({ length: N, numberOfChannels: 1, sampleRate: SR }), a = b.getChannelData(0), f = d.mk(); let mx = 0;
  for (let i = 0; i < N; i++) { const v = f(i / SR, i) || 0; a[i] = v; if (Math.abs(v) > mx) mx = Math.abs(v); }
  const g = (d.v || .6) / (mx || 1), fade = Math.min(N, SR * .02 | 0); for (let i = 0; i < N; i++) a[i] *= g; if (d.loop) { const x = Math.min(N >> 2, SR * .4 | 0); for (let i = 0; i < x; i++) { const k = i / x; a[i] = a[i] * Math.sqrt(k) + a[N - x + i] * Math.sqrt(1 - k); } const c = new AudioBuffer({ length: N - x, numberOfChannels: 1, sampleRate: SR }); c.getChannelData(0).set(a.subarray(0, N - x)); return B[n] = c; } for (let i = 0; i < fade; i++) a[N - 1 - i] *= i / fade; return B[n] = b;
}
/* ---- 足音・木 ---- */
const wood = (f, d = .05, k = 1) => { const m = modes([[f, d, 1], [f * 1.53, d * .7, .55], [f * 2.41, d * .45, .35], [f * 3.9, d * .25, .2]]), l = lp(1800); return t => (m(t) + l(nz()) * env(t, .001, .012) * 2.2 * k); };
for (let i = 0; i < 4; i++) { def('step' + i, .28, () => { const a = wood(92 + i * 11, .045, .7), b = wood(150 + i * 17, .03, .5), c = bp(620 + i * 130, 9); return t => a(t) + b(t - .035 - i * .006) * .5 * (t > .035) + c(nz()) * env(t - .02, .01, .03) * .5; }, { v: .3 }); def('tile' + i, .2, () => { const a = modes([[310 + i * 30, .02, 1], [880, .012, .6]]), l = hp(1500); return t => a(t) + l(nz()) * env(t, .001, .012) * .8; }, { v: .22 }); def('rug' + i, .22, () => { const l = lp(380 + i * 40); return t => l(nz()) * env(t, .008, .04); }, { v: .28 }); }
def('creak', .7, () => { const o = osc(), a = bp(700, 12), b = bp(1240, 14); return t => { const f = 62 + 30 * Math.sin(t * 5) + nz() * 6, p = o(f); const x = (p < .1 ? 1 : 0) - .1; return (a(x) + b(x) * .7) * Math.sin(Math.PI * t / .7); }; }, { v: .16 });
/* ---- レバー・ひきだし・ドア ---- */
const lev = up => () => { const thunk = modes([[58, .16, 1.3], [97, .1, .8], [171, .07, .5]], .16), cl = modes([[1180, .05, .5], [1893, .07, .35], [2870, .04, .25], [4210, .03, .15]], .16), rat = [0, .035, .068, .1, .128].map(q => modes([[1500 + q * 3000, .012, .4], [2600, .008, .3]], q)), n = lp(2600), hum = osc(), h2 = osc(); return t => { let s = thunk(t) + cl(t) * .75 + n(nz()) * env(t - .16, .001, .03) * 1.6; for (const r of rat) s += r(t) * .5; if (up) { const e = env(t - .22, .12, .5); s += (tri(hum(100)) * .25 + sn(h2(200 + Math.min(1, t) * 30)) * .1) * e; s += modes([[3300, .3, .05], [4950, .2, .03]], .2)(t); } else s += sn(hum(Math.max(24, 120 - t * 130))) * env(t - .18, .02, .25) * .4; return s; }; };
def('leverOn', 1.3, lev(true), { v: .85 }); def('leverOff', 1.1, lev(false), { v: .85 });
const draw = out => () => { const a = bp(330, 1.2), b = bp(900, 2), r = wood(84, .07), r2 = wood(130, .05), m = modes([[2100, .05, .3], [3400, .04, .2]], .01), D0 = out ? .42 : .34; let w = 0; return t => { const k = Math.min(1, t / D0), v = Math.sin(Math.PI * Math.min(1, k)) ** .8; w += (nz() - w) * .02; let s = (a(nz()) * 1.2 + b(nz()) * .35) * v * (.8 + w * 3) * (t < D0) + m(t) * (out ? .5 : 0); const q = t - D0 + .02; if (q > 0) s += r(q) * (out ? .45 : 1.1) + r2(q) * .4; return s; }; };
def('drawerO', .8, draw(true), { v: .55 }); def('drawerC', .75, draw(false), { v: .65 });
def('doorO', 1.3, () => { const l = modes([[720, .02, .7], [1650, .025, .5], [2900, .02, .4]]), l2 = modes([[520, .03, .8], [1320, .02, .5]], .09), o = osc(), a = bp(620, 14), b = bp(1100, 16), c = bp(1800, 14), n = lp(500); return t => { const x0 = clamp((t - .2) / .85, 0, 1), e = Math.sin(Math.PI * x0) ** .7 * (t > .2), p = o(38 + 46 * x0 + 18 * Math.sin(t * 9) + nz() * 5), x = (p < .08 ? 1 : 0) - .08; return l(t) * .6 + l2(t) * .6 + (a(x) + b(x) * .8 + c(x) * .4) * e * 1.6 + n(nz()) * e * .25; }; }, { v: .5 });
def('doorC', .9, () => { const th = modes([[66, .13, 1.5], [118, .09, .9], [205, .05, .5]], .16), cl = modes([[900, .02, .6], [1900, .02, .5], [3100, .015, .3]], .2), n = lp(900), w = lp(300); return t => w(nz()) * env(t, .12, .06) * 1.4 + th(t) + cl(t) + n(nz()) * env(t - .16, .001, .04) * 2; }, { v: .75 });
def('knock', .6, () => { const a = wood(210, .05), b = wood(222, .05), c = wood(205, .05); return t => a(t) * (t < .18) + (t > .18 ? b(t - .18) * (t < .36) : 0) + (t > .36 ? c(t - .36) : 0); }, { v: .6 });
/* ---- ボタン・時計 ---- */
def('key', .09, () => { const c = modes([[1900, .006, .7], [3300, .004, .5]]), o = osc(); return t => c(t) + (t < .05 ? sq(o(2093)) * .12 * env(t, .002, .03) : 0) + modes([[240, .012, .6]])(t); }, { v: .35 });
def('key2', .16, () => { const o = osc(); return t => sq(o(t < .05 ? 1568 : 2093)) * env(t, .002, .06); }, { v: .2 });
def('tick', .05, () => { const m = modes([[2600, .004, 1], [4100, .003, .7], [900, .006, .4]]); return m; }, { v: .1 }); def('tock', .05, () => modes([[2050, .004, 1], [3500, .003, .6], [760, .006, .5]]), { v: .09 });
def('bell', 1, () => { const o = osc(); const f1 = [2210, 5120, 7480], f2 = [2390, 5510, 7950]; let last = -1, t1 = -9, t2 = -9, n = 0; const h = hp(3000); return t => { const k = Math.floor(t * 26); if (k !== last) { last = k; if (n++ % 2) t1 = t; else t2 = t; } let s = 0; f1.forEach((f, i) => { s += Math.sin(TAU * f * t) * Math.exp(-(t - t1) / (.07 - i * .015)) / (i + 1); }); f2.forEach((f, i) => { s += Math.sin(TAU * f * t) * Math.exp(-(t - t2) / (.07 - i * .015)) / (i + 1); }); return s + h(nz()) * .25 * Math.exp(-Math.min(t - t1, t - t2) / .006); }; }, { loop: true, v: .42 });
/* ---- コピー機・紙 ---- */
def('copy', 3.2, () => { const o = osc(), o2 = osc(), a = bp(520, 3), b = bp(1500, 2), l = lp(260), h = hp(2500); return t => { const on = clamp(t / .25, 0, 1) * clamp((3.1 - t) / .3, 0, 1), sw = .5 + .5 * Math.sin(TAU * (t * .42 - .25)), f = 118 + 26 * sw; let s = (tri(o(f)) * .28 + sq(o2(f * 3.02)) * .06) * on + (a(nz(), 420 + sw * 500) * .7 + l(nz())) * on * .7; for (const q of [.12, .5, 1.62, 1.74, 2.5]) s += modes([[180, .03, .9], [640, .02, .5], [1900, .01, .3]], q)(t); s += h(nz()) * (t > 1.7 && t < 2.6 ? .22 * Math.sin(Math.PI * (t - 1.7) / .9) : 0); return s; }; }, { v: .42 });
def('beep', .35, () => { const o = osc(); return t => sn(o(t < .12 ? 1319 : 1760)) * (t < .1 || (t > .14 && t < .3) ? 1 : 0) * .8; }, { v: .22 });
def('paper', .35, () => { const h = bp(3800, 1.2), l = lp(9000); let w = 0; return t => { w += (Math.random() - w) * .03; return h(l(nz())) * (.3 + w * 1.4) * Math.sin(Math.PI * t / .35); }; }, { v: .28 });
def('roll', .5, () => { const w = bp(900, 3), h = bp(3500, 1); return t => { const k = (t * 22) % 1; return (w(nz()) * env(k / 22, .001, .008) * 1.6 + h(nz()) * .2) * Math.exp(-t * 3); }; }, { v: .35 });
def('page', .4, () => { const h = bp(2600, 1); return t => h(nz(), 1800 + t * 6000) * Math.sin(Math.PI * t / .4) ** 2; }, { v: .25 });
/* ---- もつ・おく・のむ ---- */
def('pick', .14, () => { const o = osc(); return t => sn(o(420 + t * 3600)) * env(t, .004, .05); }, { v: .22 }); def('put', .22, () => wood(160, .04, .8), { v: .5 }); def('putm', .3, () => { const m = modes([[1240, .05, .5], [2720, .04, .3], [4300, .02, .2]]), w = wood(170, .03); return t => m(t) + w(t); }, { v: .4 });
def('pour', 1.5, () => { const a = bp(700, 6), b = bp(1500, 5), l = lp(1200); let w = 0; return t => { w += (nz() - w) * .004; const f = 420 + t * 620; return (a(nz(), f + w * 2500) + b(nz(), f * 2.3 + w * 3000) * .4 + l(nz()) * .12) * clamp(t / .08, 0, 1) * clamp((1.45 - t) / .15, 0, 1); }; }, { v: .5 });
def('sip', .9, () => { const a = bp(2300, 3), o = osc(); return t => { if (t < .4) return a(nz(), 1800 + t * 3500) * Math.sin(Math.PI * t / .4) * .9; const q = t - .5; return q > 0 ? sn(o(170 + 260 * Math.exp(-q * 22))) * env(q, .01, .07) * 1.5 : 0; }; }, { v: .42 });
def('fizz', 1.2, () => { const h = hp(5000); return t => (h(nz()) * .35 + (Math.random() < .004 ? nz() * 2 : 0)) * Math.exp(-t * 2); }, { v: .22 });
/* ---- TNT ---- */
def('fuse', 1.5, () => { const h = hp(3200), b = bp(2400, 1); let w = 0; return () => { w += (Math.random() - w) * .002; return (h(nz()) * .6 + b(nz()) * .5) * (.4 + w * 1.6) + (Math.random() < .0015 ? nz() * 1.6 : 0); }; }, { loop: true, v: .2 });
const boom = (len, f0, br, tail) => () => { const o = osc(), l = lp(900), l2 = lp(140), o2 = osc(), rub = [...Array(12)].map(() => [rnd(.25, len * .75), rnd(140, 600), rnd(.02, .05), rnd(.15, .4)]); return t => { let s = sn(o(f0 * Math.exp(-t * 6) + 30)) * env(t, .003, .28) * 1.6 + l(nz(), 300 + 5200 * Math.exp(-t * 7)) * env(t, .002, .22) * br * 2 + l2(nz()) * env(t, .05, tail) * 3.5; s = Math.tanh(s * 1.4); for (const [q, f, d, a] of rub) if (t > q) s += Math.sin(TAU * f * (t - q)) * Math.exp(-(t - q) / d) * a * .6; return s; }; };
def('boomS', 1.4, boom(1.4, 190, .8, .2), { v: .7 }); def('boom', 2.4, boom(2.4, 150, 1, .5), { v: .95 }); def('boomL', 3.6, boom(3.6, 120, 1.2, .9), { v: 1 });
def('dud', .9, () => { const o = osc(), h = hp(1500), b = bp(300, 2); return t => h(nz()) * env(t, .02, .1) * .5 + (t > .25 ? (sq(o(150 - (t - .25) * 130 + Math.sin(t * 130) * 12)) * .3 + b(nz()) * .5) * env(t - .25, .02, .16) : 0); }, { v: .5 });
def('boing', .8, () => { const o = osc(); return t => tri(o(170 + 120 * Math.sin(TAU * t * (9 + t * 6)) * Math.exp(-t * 3) + t * 180)) * Math.exp(-t * 4); }, { v: .4 });
def('slide', .9, () => { const o = osc(); return t => sn(o(1500 - t * 1250 + Math.sin(t * 40) * 14)) * Math.sin(Math.PI * Math.min(1, t / .9)) ** .5; }, { v: .2 }); def('slideUp', .7, () => { const o = osc(); return t => sn(o(300 + t * t * 2600)) * Math.sin(Math.PI * t / .7) ** .5; }, { v: .2 });
def('rewind', 1.4, () => { const o = osc(), b = bp(1400, 2); return t => (sn(o(300 + 900 * (t / 1.4) ** 2 + 160 * Math.sin(t * 55))) * .5 + b(nz(), 500 + t * 2600) * .7) * Math.sin(Math.PI * t / 1.4); }, { v: .35 });
def('whoosh', .5, () => { const b = bp(700, 1.4); return t => b(nz(), 400 + 1800 * Math.sin(Math.PI * t / .5)) * Math.sin(Math.PI * t / .5); }, { v: .3 });
def('pop', .12, () => { const o = osc(); return t => sn(o(380 + 900 * Math.exp(-t * 60))) * env(t, .001, .03); }, { v: .35 }); def('bump', .16, () => wood(120, .03, .7), { v: .4 });
/* ---- 水まわり ---- */
def('flush', 5.2, () => { const l = lp(700), b = bp(420, 1.5), g = bp(260, 7), h = hp(2200), c = modes([[1400, .02, .6], [2500, .02, .4]]); let w = 0; return t => { w += (nz() - w) * .003; const e = clamp((t - .12) / .3, 0, 1) * (t < 2.4 ? 1 : Math.exp(-(t - 2.4) * 1.3)); const gu = t > 2.3 && t < 4 ? Math.sin(Math.PI * (t - 2.3) / 1.7) * (.5 + .5 * Math.sin(t * 46 + Math.sin(t * 13) * 3)) : 0; const fill = clamp((t - 3) / .6, 0, 1) * clamp((5.1 - t) / .5, 0, 1); return c(t) + (l(nz(), 500 + 700 * e) * 1.6 + b(nz(), 420 + w * 1600)) * e + g(nz(), 200 + w * 900) * gu * 4.5 + h(nz()) * fill * .14; }; }, { v: .75 });
def('tap', 2, () => { const h = hp(1400), b = bp(900, 2), l = lp(5200); let w = 0; return () => { w += (nz() - w) * .002; return l(h(nz())) * .5 + b(nz(), 800 + w * 5000) * .8; }; }, { loop: true, v: .3 });
def('swS', .09, () => modes([[1500, .008, 1], [2700, .006, .7], [420, .012, .7]]), { v: .35 });
/* ---- 外の音 ---- */
def('rain', 4, () => { const l = lp(6500), h = hp(500), b = bp(1100, .8); const drops = []; for (let i = 0; i < 90; i++) drops.push([rnd(4), rnd(900, 3400), rnd(.004, .012), rnd(.1, .5)]); return t => { let s = h(l(nz())) * .3 + b(nz()) * .22; for (const [q, f, d, a] of drops) if (t > q && t < q + .08) s += Math.sin(TAU * f * (t - q)) * Math.exp(-(t - q) / d) * a; return s; }; }, { loop: true, v: .4 });
def('city', 8, () => { const l = lp(170), l2 = lp(420), c = [[1.2, 1.6], [4.3, 2]].map(([a, d]) => { const b = bp(300, 1); return t => { const k = (t - a) / d; return k > 0 && k < 1 ? b(nz(), 420 - k * 200) * Math.sin(Math.PI * k) ** 2 * .5 : 0; }; }); return t => l(nz()) * 2 + l2(nz()) * .25 + c[0](t) + c[1](t); }, { loop: true, v: .2 });
def('room', 5, () => { const l = lp(95), o = osc(); return () => l(nz()) * 2 + sn(o(100)) * .06; }, { loop: true, v: .1 });
def('wind', 6, () => { const b = bp(420, 3); return t => b(nz(), 380 + 160 * Math.sin(t * TAU / 6) + 90 * Math.sin(t * TAU / 2)) * (.6 + .4 * Math.sin(t * TAU / 3)); }, { loop: true, v: .16 });
def('thunder', 4.5, () => { const l = lp(130), c = hp(900), cr = lp(3500); const r = [...Array(9)].map(() => [rnd(.1, 3), rnd(.15, .6), rnd(.4, 1)]); return t => { let e = 0; for (const [q, d, a] of r) e += t > q ? env(t - q, .03, d) * a : 0; return l(nz()) * e * 5 + cr(c(nz())) * env(t, .005, .09) * .5; }; }, { v: .75 });
def('fwUp', 1, () => { const o = osc(); return t => sn(o(700 + t * 900 + Math.sin(t * 90) * 30)) * Math.sin(Math.PI * t) * .7; }, { v: .06 });
def('fwPop', 1.8, () => { const o = osc(), l = lp(500), h = hp(3500); return t => sn(o(110 * Math.exp(-t * 9) + 38)) * env(t, .002, .16) + l(nz(), 200 + 2500 * Math.exp(-t * 12)) * env(t, .002, .12) * 2 + (t > .35 ? h(nz()) * (Math.random() < .05 ? 1 : .06) * Math.exp(-(t - .35) * 3) : 0); }, { v: .5 });
def('gong', 7, () => { const a = modes([[131, 3.2, 1], [262.5, 2.1, .5], [329, 1.6, .55], [393, 1.3, .3], [527, .9, .35], [712, .5, .25], [941, .3, .2]]), l = lp(700); return t => a(t) * (1 + .16 * Math.sin(t * 9)) + l(nz()) * env(t, .002, .02) * 2; }, { v: .75 });
def('birds', 6, () => { const o = osc(), c = []; for (let i = 0; i < 13; i++) c.push([rnd(5.6), rnd(2600, 4600), rnd(.05, .12), rnd(-1, 1), rnd(.3, 1)]); return t => { for (const [q, f, d, s, a] of c) { const k = (t - q) / d; if (k > 0 && k < 1) return sn(o(f + s * 1400 * k + Math.sin(k * 25) * 260)) * Math.sin(Math.PI * k) * a; } return 0; }; }, { loop: true, v: .09 });
def('bugs', 4, () => { const o = osc(), o2 = osc(); return t => sn(o(4300)) * (Math.sin(TAU * t * 28) > 0 ? 1 : 0) * (Math.sin(TAU * t * .75) > -.2 ? 1 : 0) * .6 + sn(o2(3350)) * (.5 + .5 * Math.sin(TAU * t * 17)) * (Math.sin(TAU * t * .5 + 2) > .1 ? .5 : 0); }, { loop: true, v: .05 });
/* ---- 生きもの・ロボ ---- */
def('squeak', .22, () => { const o = osc(); return t => (sn(o(720 + 620 * Math.sin(Math.PI * t / .22))) + .2 * nz() * Math.exp(-t * 60)) * Math.sin(Math.PI * t / .22); }, { v: .28 }); def('hop', .2, () => { const o = osc(); return t => sn(o(260 + t * 1700)) * env(t, .005, .06); }, { v: .22 }); def('robo', .5, () => { const o = osc(), f = [880, 1320, 1100, 1760, 1480]; return t => sq(o(f[t * 10 | 0] || 880)) * .5 * (t * 10 % 1 < .8 ? 1 : 0) * (t < .48); }, { v: .1 });
def('drone', 1, () => { const a = osc(), b = osc(); return t => tri(a(180 + 6 * Math.sin(t * TAU * 3))) * .5 + sq(b(364)) * .15 + nz() * .06; }, { loop: true, v: .12 });
def('snore', 2.8, () => { const b = bp(190, 5), b2 = bp(620, 4), o = osc(); return t => { const e = t < 1.1 ? Math.sin(Math.PI * t / 1.1) : 0, e2 = t > 1.5 ? Math.sin(Math.PI * (t - 1.5) / 1.3) : 0; const p = o(34 + 6 * Math.sin(t * 3)); const x = (p < .25 ? 1 : -.33) + nz() * .3; return (b(x) * 1.6 + b2(x) * .5) * e + b2(nz(), 900 - (t - 1.5) * 300) * e2 * .5; }; }, { v: .3 });
def('meow', .75, () => { const o = osc(), a = bp(900, 4), b = bp(1900, 5); return t => { const k = t / .75, x = 2 * o(430 + 260 * Math.sin(Math.PI * k ** .8)) - 1; return (a(x, 700 + 700 * Math.sin(Math.PI * k)) + b(x, 1600 + 900 * Math.sin(Math.PI * k)) * .6) * Math.sin(Math.PI * k) ** .6; }; }, { v: .25 });
def('quack', .5, () => { const o = osc(), a = bp(1100, 3), b = bp(2300, 4); return t => { const q = t % .25, x = 2 * o(260 - q * 380) - 1; return (a(x) + b(x) * .6) * env(q, .008, .07); }; }, { v: .4 });
def('dial', .06, () => modes([[2300, .006, 1], [3900, .005, .5], [700, .01, .5]]), { v: .28 }); def('safeO', 1.4, () => { const a = lev(true)(), o = osc(), b = bp(500, 10); return t => a(t) * .8 + (t > .5 ? b((o(50 + t * 30) < .1 ? 1 : 0) - .1) * Math.sin(Math.PI * clamp((t - .5) / .85, 0, 1)) * 2 : 0); }, { v: .6 });
def('crayon', 1.1, () => { const b = bp(2600, 1.2), l = lp(700); return t => { const k = Math.abs(Math.sin(t * 17)); return (b(nz(), 1700 + 1800 * k) * k + l(nz()) * .2) * Math.sin(Math.PI * t / 1.1) ** .4; }; }, { v: .25 });
/* ---- 音楽のつぶ ---- */
def('mb', 2.2, () => { const m = modes([[523.25, .7, 1], [1046.5, .32, .3], [2093 * 1.01, .14, .22], [3140, .06, .12]]), l = lp(3000); return t => m(t) + l(nz()) * env(t, .001, .003) * .4; }, { v: .5 }); def('pn', 2.6, () => { const f = 261.63, l = []; for (let k = 1; k < 9; k++) l.push([f * k * (1 + k * k * .0002), 1.5 / k, 1 / k ** 1.5]); const m = modes(l), n = lp(900); return t => m(t) * Math.min(1, t / .004) + n(nz()) * env(t, .002, .01) * .4; }, { v: .5 }); def('bs', 1.6, () => { const o = osc(); return t => (sn(o(65.4)) + tri((t * 65.4) % 1) * .2) * env(t, .01, .5); }, { v: .55 });
const N0 = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; export const nt = s => { const m = /([A-G])([#b]?)(\d)/.exec(s); return N0[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 5) * 12; };
const JING = { get: 'E5 G5 C6', num: 'C5 E5 G5 B5 C6', rare: 'C5 E5 G5 C6 E6 G6 C7', secret: 'G5 F#5 D#5 A4 G#4 E5 G#5 C6', good: 'G5 C6', bad: 'E4 D#4', fan: 'C5 C5 C5 E5 G5 E5 G5 C6 E6 C6 G6', ach: 'G5 A5 B5 D6 G6', magic: 'C5 D5 E5 G5 A5 C6 D6 E6 G6 A6 C7', down: 'G5 E5 C5 G4' };
export function jingle(n, o = {}) { if (!ctx) return; const s = JING[n].split(' '), d = o.d || ({ fan: .13, secret: .11, magic: .055, rare: .075 }[n] || .085); s.forEach((x, i) => { note(n === 'bad' ? 'pn' : 'mb', nt(x), ctx.currentTime + i * d, .55 * (o.v || 1), bus.sfx); if (n === 'fan') note('pn', nt(x) + 12, ctx.currentTime + i * d, .35, bus.sfx); }); }
export function note(b, semi, at, v, to = bus.bgm) { if (!ctx) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf(b); s.playbackRate.value = 2 ** ((semi + (b === 'pn' ? 12 : b === 'bs' ? 36 : 0)) / 12); g.gain.value = v; s.connect(g).connect(to); s.start(at); }
/* ---- 出力 ---- */
let dead = 0; export function unlock() { if (dead) return; try { unlock0(); } catch (e) { dead = 1; ctx = null; console.error(e); } }
function unlock0() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
  ctx = new (window.AudioContext || window.webkitAudioContext)(); const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(ctx.destination);
  for (const b of ['sfx', 'bgm', 'voice', 'amb']) { bus[b] = ctx.createGain(); bus[b].connect(cp); } rev = ctx.createConvolver(); const R = ctx.sampleRate, L = R * .75 | 0, ir = ctx.createBuffer(2, L, R); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c), f = lp(4200); for (let i = 0; i < L; i++) a[i] = f(nz()) * Math.exp(-i / R / .13) * (i < R * .004 ? 0 : 1); } try { rev.buffer = ir; } catch (e) { } const rg = ctx.createGain(); rg.gain.value = .5; bus.sfx.connect(rev); rev.connect(rg).connect(cp); applyVol(); ctx.resume(); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, SR); s.connect(ctx.destination); s.start(); nextAt = ctx.currentTime + .3;
}
export function applyVol() { if (!ctx) return; const s = save.set, t = ctx.currentTime; bus.sfx.gain.setTargetAtTime(s.sfx, t, .05); bus.bgm.gain.setTargetAtTime(s.bgm * .34, t, .05); bus.voice.gain.setTargetAtTime(s.voice, t, .05); bus.amb.gain.setTargetAtTime(s.amb, t, .05); }
export const running = () => ctx && ctx.state === 'running';
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
const tmp = V3(0, 0, 0); let live = 0;
/** 音を鳴らす。pos を渡すと、その場所から聞こえる */
export function sfx(n, o = {}) {
  if (!ctx || ctx.state !== 'running' || live > 30) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf(n); s.loop = !!D[n].loop; s.playbackRate.value = o.rate || 1; let v = o.v ?? 1, out = g; g.gain.value = v;
  if (o.pos) { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; tmp.copy(o.pos).applyMatrix4(camera.matrixWorldInverse); const d = tmp.length(); g.gain.value = v / (1 + Math.max(0, d - 1) * .38); if (p) { p.pan.value = clamp(tmp.x / (d + .4) * .75, -.8, .8); g.connect(p); out = p; } }
  s.connect(g); out.connect(o.bus ? bus[o.bus] : bus.sfx); s.start(ctx.currentTime + (o.at || 0)); live++; s.onended = () => live--; const h = { stop(f = .05) { try { g.gain.setTargetAtTime(0, ctx.currentTime, f / 3); s.stop(ctx.currentTime + f + .02); } catch (e) { } }, vol(x) { g.gain.setTargetAtTime(x, ctx.currentTime, .12); }, src: s }; return h;
}
/* 環境音（ずっと鳴る） */
const am = {}; export function ambient(n, v) { if (!ctx || ctx.state !== 'running') return; if (!am[n]) { if (v < .01) return; am[n] = sfx(n, { v: 0, bus: 'amb' }); if (!am[n]) return; } if (Math.abs((am[n].cur ?? -1) - v) > .01) { am[n].cur = v; am[n].vol(v); } }
/* ---- 声 ---- */
let vb = null, vcur = null, vlast = -99, vfile = null; const vc = {};
export function loadVoice() { if (!vfile) vfile = fetch('voice.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => { vb = b; }).catch(() => { vfile = null; }); return vfile; }
export let voiceHook = { on() { } };
/** pri: 0=ひかえめ(20秒あける) 1=ふつう 2=かならず */
export async function say(k, pri = 1) {
  if (!ctx || !VO[k] || save.set.voice <= 0 || ctx.state !== 'running') return 0; const now = ctx.currentTime; if (pri < 2 && (now - vlast < (pri ? 5 : 22) || vcur)) return 0; vlast = now; if (!vb) await loadVoice(); if (!vb) return 0;
  if (!vc[k]) { const [o, l] = VO[k]; try { vc[k] = await ctx.decodeAudioData(vb.slice(o, o + l)); } catch (e) { return 0; } } if (vcur) { try { vcur.stop(); } catch (e) { } } const s = ctx.createBufferSource(); s.buffer = vc[k]; s.connect(bus.voice); s.start(); vcur = s; duck = 1; s.onended = () => { if (vcur === s) { vcur = null; duck = 0; } }; vlast = ctx.currentTime + VO[k][2]; voiceHook.on(k); return VO[k][2];
}
let duck = 0;
/* ---- BGM：オルゴールとピアノ。昼と夜で曲がかわる ---- */
const TUNE = {
  night: { bpm: 72, ch: ['C4 E4 G4 B4', 'A3 C4 E4 G4', 'F3 A3 C4 E4', 'G3 B3 D4 F4', 'E3 G3 B3 D4', 'A3 C4 E4 G4', 'D3 F3 A3 C4', 'G3 B3 D4 F4'], ml: ['E5 - G5 - C6 - - B5', 'A5 - E5 - G5 - - -', 'F5 - A5 - C6 - B5 A5', 'G5 - - D5 F5 - - -', 'G5 - B5 - D6 - - C6', 'C6 - A5 - E5 - - -', 'F5 - E5 - D5 - A5 -', 'G5 - - - - - - -'] },
  day: { bpm: 104, ch: ['F3 A3 C4 E4', 'C4 E4 G4 C5', 'D3 F3 A3 C4', 'A#3 D4 F4 A4', 'F3 A3 C4 E4', 'C4 E4 G4 A#4', 'A#3 D4 F4 A4', 'C4 E4 G4 A#4'], ml: ['A5 C6 - A5 F5 - G5 -', 'G5 E5 - G5 C5 - - -', 'F5 A5 - F5 D5 - E5 F5', 'F5 - D5 - A#5 - A5 -', 'A5 C6 - A5 F5 - A5 C6', 'E6 - C6 - G5 - - -', 'D6 C6 A#5 A5 G5 F5 E5 -', 'F5 - - - C6 - F6 -'] },
  party: { bpm: 138, ch: ['C4 E4 G4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4', 'A3 C4 E4', 'F3 A3 C4', 'G3 B3 D4', 'C4 E4 G4'], ml: ['C6 G5 E5 G5 C6 E6 C6 -', 'A5 C6 A5 F5 A5 C6 F6 -', 'D6 B5 G5 B5 D6 F6 D6 -', 'E6 D6 C6 G5 C6 - - -', 'A5 A5 C6 E6 A6 - E6 -', 'F6 E6 D6 C6 A5 C6 - -', 'B5 C6 D6 F6 E6 D6 B5 -', 'C6 E6 G6 E6 C6 - C7 -'] }
};
let mode = 'night', nextAt = 0, stp = 0, partyT = 0; export const setBgm = m => { mode = m; }; export const party = s => { partyT = s; stp = 0; };
export function tickAudio(dt) {
  if (!ctx || ctx.state !== 'running') return; if (partyT > 0) partyT -= dt; const T = TUNE[partyT > 0 ? 'party' : mode], st = 60 / T.bpm / 2; if (nextAt < ctx.currentTime - .5) nextAt = ctx.currentTime + .1; bus.bgm.gain.setTargetAtTime(save.set.bgm * .34 * (duck ? .45 : 1), ctx.currentTime, .15); if (save.set.bgm <= 0) return;
  while (nextAt < ctx.currentTime + .25) { const bar = (stp / 8 | 0) % 8, i = stp % 8, pass = (stp / 64 | 0) % 3, c = T.ch[bar].split(' '), m = T.ml[bar].split(' ')[i]; const pt = partyT > 0; if (pass < 2 || pt) { if (m !== '-') note('mb', nt(m) + (pass === 1 && !pt && mode === 'night' ? 0 : 0), nextAt, .55); } note('pn', nt(c[[0, 2, 1, 2, 3, 2, 1, 2][i] % c.length]), nextAt, pt ? .3 : .2); if (i === 0 || (pt && i === 4)) note('bs', nt(c[0]) - 24 + 0, nextAt, .5); stp++; nextAt += st; }
}
export const chirp = (semi, v = .5, at = 0, b = 'mb') => ctx && note(b, semi, ctx.currentTime + at, v, bus.sfx);
/** 効果音の点検用（音が割れていない・無音でない） */
export function audit() { const r = {}; for (const n in D) { const a = buf(n).getChannelData(0); let m = 0, e = 0, bad = 0; for (const v of a) { m = Math.max(m, Math.abs(v)); e += v * v; if (!isFinite(v)) bad++; } r[n] = [m.toFixed(2), Math.sqrt(e / a.length).toFixed(3), bad]; } return r; }

/** タイトル画面のあいだに 音を先に作っておく（遊んでいる途中で ひっかからないように） */
export function prep() { const l = Object.keys(D).sort((a, b) => D[a].dur - D[b].dur); let i = 0; const go = () => { if (i < l.length) { try { buf(l[i++]); } catch (e) { } setTimeout(go, running() ? 140 : 4); } }; setTimeout(go, 50); }
