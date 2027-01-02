// 音：ぜんぶ その場で計算して作る（木・金属・水・布・浴室残響・高層風・山びこ…）。声だけ voice.mp3
import { save, camera, clamp, lerp, rnd, pick, V3, later } from './core.js';
import VO from './voice-data.js';
let ctx, bus = {}, rev, bathRev, revG, bathG, vBathG, echoIn, SR = 44100; const B = {}, D = {};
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
// 物理的な気泡（ミナエルト共鳴：泡が水面へ近づくにつれ周波数が上昇する）
const bubbleDrop = (t0, f0, dur, amp, rise = 6.5) => t => { const q = t - t0; if (q < 0 || q > dur * 5) return 0; const ph = f0 * (q + .5 * rise * q * q); return Math.sin(TAU * ph) * Math.exp(-q / dur) * (1 - Math.exp(-q * 260)) * amp; };
const def = (n, dur, mk, o = {}) => { D[n] = { dur, mk, ...o }; };
function buf(n) {
  if (B[n]) return B[n]; const d = D[n], N = Math.ceil(d.dur * SR), mkB = len => ctx ? ctx.createBuffer(1, len, SR) : new AudioBuffer({ length: len, numberOfChannels: 1, sampleRate: SR }), b = mkB(N), a = b.getChannelData(0), f = d.mk(); let mx = 0;
  for (let i = 0; i < N; i++) { const v = f(i / SR, i) || 0; a[i] = v; if (Math.abs(v) > mx) mx = Math.abs(v); }
  const g = (d.v || .6) / (mx || 1), fade = Math.min(N, SR * .02 | 0); for (let i = 0; i < N; i++) a[i] *= g; if (d.loop) { const x = Math.min(N >> 2, SR * .4 | 0); for (let i = 0; i < x; i++) { const k = i / x; a[i] = a[i] * Math.sqrt(k) + a[N - x + i] * Math.sqrt(1 - k); } const c = mkB(N - x); c.getChannelData(0).set(a.subarray(0, N - x)); return B[n] = c; } for (let i = 0; i < fade; i++) a[N - 1 - i] *= i / fade; return B[n] = b;
}
/* ---- 足音・床材ごとの音（木・タイル・ラグ・カーペット・濡れタイル・鉄骨階段） ---- */
const wood = (f, d = .05, k = 1) => { const m = modes([[f, d, 1], [f * 1.53, d * .7, .55], [f * 2.41, d * .45, .35], [f * 3.9, d * .25, .2]]), l = lp(1800); return t => (m(t) + l(nz()) * env(t, .001, .012) * 2.2 * k); };
for (let i = 0; i < 4; i++) {
  def('step' + i, .28, () => { const a = wood(92 + i * 11, .045, .7), b = wood(150 + i * 17, .03, .5), c = bp(620 + i * 130, 9); return t => a(t) + b(t - .035 - i * .006) * .5 * (t > .035) + c(nz()) * env(t - .02, .01, .03) * .5; }, { v: .3 });
  def('tile' + i, .2, () => { const a = modes([[310 + i * 30, .02, 1], [880, .012, .6]]), l = hp(1500); return t => a(t) + l(nz()) * env(t, .001, .012) * .8; }, { v: .22 });
  def('rug' + i, .22, () => { const l = lp(380 + i * 40); return t => l(nz()) * env(t, .008, .04); }, { v: .28 });
  // 試着室ふかふかカーペットの足音（柔らかい踏み込み＋わずかな繊維スレ）
  def('carpet' + i, .22, () => { const l = lp(260 + i * 28), h = bp(2100 + i * 180, 2); return t => l(nz()) * env(t, .01, .048) * 1.3 + h(nz()) * env(t - .015, .012, .03) * .18; }, { v: .24 });
  // お風呂の濡れたタイル足音（硬いタイルのコツッ＋水膜が離れるピチャッ）
  def('wetStep' + i, .26, () => { const a = modes([[290 + i * 26, .022, .9], [820 + i * 40, .014, .55]]), s = bp(2400 + i * 260, 2.8), bb = bubbleDrop(.028, 720 + i * 110, .012, .32, 7); return t => a(t) + s(nz()) * env(t - .018, .004, .035) * 1.2 + bb(t); }, { v: .28 });
  // 274階 外階段の鉄骨・縞鋼板の足音（カンッ・ゴツンという鋼板の響き）
  def('metalStep' + i, .32, () => { const f0 = 158 + i * 14, m = modes([[f0, .09, 1], [f0 * 2.13, .065, .7], [f0 * 4.28, .04, .45], [1480 + i * 130, .028, .35], [2750 + i * 190, .018, .22]]), r = modes([[3200 + i * 240, .012, .25]], .028), l = bp(900, 1.8); return t => m(t) + r(t) + l(nz()) * env(t, .001, .015) * .9; }, { v: .38 });
  // 1F 市川JCTまえ舗装広場の足音（屋外の硬い石畳・砂利スレ）
  def('asphStep' + i, .24, () => { const th = modes([[145 + i * 16, .024, .95], [380 + i * 24, .014, .45]]), gr = bp(2800 + i * 320, 1.5), lo = lp(520); return t => th(t) + lo(nz()) * env(t, .002, .018) * .9 + gr(nz()) * env(t - .008, .004, .028) * .72; }, { v: .26 });
}
def('creak', .7, () => { const o = osc(), a = bp(700, 12), b = bp(1240, 14); return t => { const f = 62 + 30 * Math.sin(t * 5) + nz() * 6, p = o(f); const x = (p < .1 ? 1 : 0) - .1; return (a(x) + b(x) * .7) * Math.sin(Math.PI * t / .7); }; }, { v: .16 });
/* ---- レバー・ひきだし・ドア ---- */
const lev = up => () => { const thunk = modes([[58, .16, 1.3], [97, .1, .8], [171, .07, .5]], .16), cl = modes([[1180, .05, .5], [1893, .07, .35], [2870, .04, .25], [4210, .03, .15]], .16), rat = [0, .035, .068, .1, .128].map(q => modes([[1500 + q * 3000, .012, .4], [2600, .008, .3]], q)), n = lp(2600), hum = osc(), h2 = osc(); return t => { let s = thunk(t) + cl(t) * .75 + n(nz()) * env(t - .16, .001, .03) * 1.6; for (const r of rat) s += r(t) * .5; if (up) { const e = env(t - .22, .12, .5); s += (tri(hum(100)) * .25 + sn(h2(200 + Math.min(1, t) * 30)) * .1) * e; s += modes([[3300, .3, .05], [4950, .2, .03]], .2)(t); } else s += sn(hum(Math.max(24, 120 - t * 130))) * env(t - .18, .02, .25) * .4; return s; }; };
def('leverOn', 1.3, lev(true), { v: .85 }); def('leverOff', 1.1, lev(false), { v: .85 });
const draw = out => () => { const a = bp(330, 1.2), b = bp(900, 2), r = wood(84, .07), r2 = wood(130, .05), m = modes([[2100, .05, .3], [3400, .04, .2]], .01), D0 = out ? .42 : .34; let w = 0; return t => { const k = Math.min(1, t / D0), v = Math.sin(Math.PI * Math.min(1, k)) ** .8; w += (nz() - w) * .02; let s = (a(nz()) * 1.2 + b(nz()) * .35) * v * (.8 + w * 3) * (t < D0) + m(t) * (out ? .5 : 0); const q = t - D0 + .02; if (q > 0) s += r(q) * (out ? .45 : 1.1) + r2(q) * .4; return s; }; };
def('drawerO', .8, draw(true), { v: .55 }); def('drawerC', .75, draw(false), { v: .65 });
def('doorO', 1.3, () => { const l = modes([[720, .02, .7], [1650, .025, .5], [2900, .02, .4]]), l2 = modes([[520, .03, .8], [1320, .02, .5]], .09), o = osc(), a = bp(620, 14), b = bp(1100, 16), c = bp(1800, 14), n = lp(500); return t => { const x0 = clamp((t - .2) / .85, 0, 1), e = Math.sin(Math.PI * x0) ** .7 * (t > .2), p = o(38 + 46 * x0 + 18 * Math.sin(t * 9) + nz() * 5), x = (p < .08 ? 1 : 0) - .08; return l(t) * .6 + l2(t) * .6 + (a(x) + b(x) * .8 + c(x) * .4) * e * 1.6 + n(nz()) * e * .25; }; }, { v: .5 });
def('doorC', .9, () => { const th = modes([[66, .13, 1.5], [118, .09, .9], [205, .05, .5]], .16), cl = modes([[900, .02, .6], [1900, .02, .5], [3100, .015, .3]], .2), n = lp(900), w = lp(300); return t => w(nz()) * env(t, .12, .06) * 1.4 + th(t) + cl(t) + n(nz()) * env(t - .16, .001, .04) * 2; }, { v: .75 });
def('knock', .6, () => { const a = wood(210, .05), b = wood(222, .05), c = wood(205, .05); return t => a(t) * (t < .18) + (t > .18 ? b(t - .18) * (t < .36) : 0) + (t > .36 ? c(t - .36) : 0); }, { v: .6 });

/* ---- 試着室（カーテン・ハンガー・衣擦れ・ファスナー・シャッター・拍手） ---- */
const mkCurtain = open => () => {
  const dur = open ? .78 : .88;
  const rings = [];
  for (let i = 0; i < 11; i++) {
    const k = i / 10, t0 = .05 + (open ? k * k * .52 : Math.sqrt(k) * .62) + rnd(-.012, .012);
    const f = 3100 + i * 240 + rnd(-180, 180);
    rings.push(modes([[f, .022, .5], [f * 1.62, .014, .32], [f * 2.41, .009, .18]], Math.max(.02, t0)));
  }
  const slide = bp(2400, 1.8), cloth = bp(720, 1.1), rail = bp(5200, 4.5), stop = modes([[460, .035, .6], [1350, .02, .45], [2950, .015, .3]], dur - .08);
  let w = 0;
  return t => {
    const k = clamp(t / dur, 0, 1), e = Math.sin(Math.PI * k) ** .75 * (t < dur ? 1 : 0);
    w += (nz() - w) * .025;
    let s = (slide(nz(), open ? 1800 + k * 2100 : 3400 - k * 1400) * .55 + cloth(nz(), 520 + k * 380) * .8 + rail(nz()) * .25) * e * (.75 + w * 2.2);
    for (const r of rings) s += r(t) * .48;
    return s + stop(t) * .55;
  };
};
def('curtainO', .95, mkCurtain(true), { v: .52 });
def('curtainC', 1.05, mkCurtain(false), { v: .5 });
def('hanger', .85, () => {
  const hits = [
    modes([[1420, .045, .8], [2680, .03, .55], [4310, .018, .35], [610, .025, .4]], .02),
    modes([[1560, .04, .7], [2890, .025, .45], [4620, .016, .3]], .14),
    modes([[1340, .035, .5], [2480, .022, .35], [3980, .014, .22]], .27),
    modes([[1490, .03, .3], [2720, .018, .2]], .42),
  ];
  const cl = bp(1100, 1.4);
  return t => { let s = cl(nz()) * env(t, .02, .14) * .32; for (const h of hits) s += h(t); return s; };
}, { v: .48 });
def('rustle', .95, () => {
  const a = bp(920, 1.2), b = bp(2750, 1.6), l = lp(420);
  let w = 0;
  return t => {
    w += (nz() - w) * .018;
    const p1 = Math.sin(Math.PI * clamp(t / .36, 0, 1)) * (t < .36 ? 1 : 0);
    const p2 = Math.sin(Math.PI * clamp((t - .28) / .52, 0, 1)) * (t > .28 && t < .8 ? 1 : 0);
    const e = Math.max(p1 * .85, p2);
    return (a(nz(), 850 + w * 900) * .8 + b(nz(), 2400 + w * 1800) * .65 + l(nz()) * .3) * e;
  };
}, { v: .42 });
def('zipper', .68, () => {
  const o = osc(), b1 = bp(3200, 3.2), b2 = bp(5800, 4);
  const startC = modes([[1900, .015, .5], [3600, .01, .35]], .01), endC = modes([[2200, .022, .7], [4100, .015, .45]], .54);
  return t => {
    const on = t > .04 && t < .55 ? Math.sin(Math.PI * (t - .04) / .51) ** .35 : 0;
    const rate = 55 + 95 * clamp((t - .04) / .5, 0, 1);
    const tooth = o(rate) < .18 ? 1 : 0;
    const z = (tooth * (.65 + .35 * nz()) + nz() * .18) * on;
    return startC(t) + endC(t) + b1(z, 2800 + t * 2400) * 1.1 + b2(z) * .55;
  };
}, { v: .38 });
def('shutter', .48, () => {
  const c1 = modes([[1650, .012, .9], [3400, .009, .7], [5800, .006, .5], [320, .018, .6]], .005);
  const c2 = modes([[1920, .014, 1], [3950, .01, .8], [6400, .007, .55], [410, .015, .5]], .072);
  const n1 = hp(1800), o = osc(), m = bp(900, 3);
  return t => {
    const w = t > .14 && t < .38 ? (tri(o(240 + (t - .14) * 320)) * .16 + m(nz(), 850 + (t - .14) * 900) * .12) * Math.sin(Math.PI * (t - .14) / .24) : 0;
    return c1(t) + c2(t) + n1(nz()) * (env(t - .005, .001, .012) + env(t - .072, .001, .014)) * .9 + w;
  };
}, { v: .52 });
def('applause', 2.5, () => {
  const claps = [];
  for (let i = 0; i < 44; i++) {
    const t0 = .05 + (i / 44) * 2.0 + rnd(-.04, .04);
    claps.push([Math.max(0, t0), rnd(950, 2150), rnd(.012, .024), rnd(.4, 1.0)]);
  }
  const f1 = bp(1250, 1.4), f2 = bp(2450, 1.8);
  return t => {
    let e = 0;
    for (const [q, f, d, a] of claps) {
      const dt = t - q;
      if (dt > 0 && dt < .09) e += (env(dt, .001, d) + env(dt - .011, .001, d * .7) * .5) * a;
    }
    const shape = clamp(t / .2, 0, 1) * clamp((2.45 - t) / .7, 0, 1);
    const x = nz();
    return (f1(x) * .9 + f2(x) * .55) * Math.min(2.2, e) * shape;
  };
}, { v: .38 });

/* ---- お風呂（引き戸・入水・かき混ぜ・シャワー・お湯はり・桶・泡・アヒル・換気扇・水滴環境音） ---- */
const mkSlideDoor = open => () => {
  const dur = open ? .72 : .64;
  const roll = bp(380, 1.6), alu = bp(1450, 4.5), rail = bp(3200, 3), o = osc();
  const latch = modes([[1120, .025, .65], [2380, .018, .45], [520, .03, .5]], .015);
  const endTh = modes([[115, .07, 1.1], [240, .05, .7], [860, .025, .45], [1780, .018, .3]], dur - .04);
  return t => {
    const k = clamp((t - .06) / (dur - .1), 0, 1), on = t > .06 && t < dur - .04 ? Math.sin(Math.PI * k) ** .6 : 0;
    const wheel = .65 + .35 * sn(o(16 + 12 * Math.sin(Math.PI * k)));
    const x = nz();
    return latch(t) * (open ? .9 : .35) + (roll(x, 340 + k * 140) * 1.1 + alu(x) * .55 + rail(x) * .25) * on * wheel + endTh(t) * (open ? .65 : 1.15);
  };
};
def('slideDoorO', .92, mkSlideDoor(true), { v: .56 });
def('slideDoorC', .85, mkSlideDoor(false), { v: .62 });
def('bathSplash', 1.65, () => {
  const o = osc(), l = lp(420), m = bp(950, 1.1), h = hp(2400);
  const bs = [];
  for (let i = 0; i < 22; i++) bs.push(bubbleDrop(rnd(.08, 1.25), rnd(220, 950), rnd(.016, .048), rnd(.18, .55), rnd(4, 9)));
  return t => {
    let s = sn(o(125 * Math.exp(-t * 6.5) + 42)) * env(t, .006, .19) * 1.3;
    s += l(nz(), 220 + 680 * Math.exp(-t * 3.2)) * env(t, .012, .38) * 1.6;
    s += m(nz(), 650 + 1300 * Math.exp(-t * 2.5)) * env(t - .02, .03, .45) * 1.1;
    s += h(nz()) * env(t - .03, .02, .28) * .55;
    for (const b of bs) s += b(t) * .45;
    return Math.tanh(s * .9);
  };
}, { v: .8 });
def('bathSlosh', .95, () => {
  const b1 = bp(620, 1.4), b2 = bp(1850, 1.6), l = lp(360);
  const bs = Array.from({ length: 10 }, () => bubbleDrop(rnd(.05, .72), rnd(340, 1100), rnd(.012, .032), rnd(.15, .45), rnd(5, 10)));
  return t => {
    const w1 = Math.sin(Math.PI * clamp(t / .42, 0, 1)) * (t < .42 ? 1 : 0);
    const w2 = Math.sin(Math.PI * clamp((t - .34) / .5, 0, 1)) * (t > .34 && t < .84 ? 1 : 0);
    const e = Math.max(w1, w2 * .85);
    let s = (b1(nz(), 520 + e * 650) * 1.1 + b2(nz(), 1600 + e * 1200) * .65 + l(nz()) * .5) * e;
    for (const b of bs) s += b(t) * .45;
    return s;
  };
}, { v: .62 });
def('shower', 3.4, () => {
  const h = hp(1500), l = lp(7200), mid = bp(2400, .9), low = bp(310, 1.5);
  const drops = Array.from({ length: 130 }, () => [rnd(3.3), rnd(1400, 4800), rnd(.003, .009), rnd(.08, .28)]);
  let w = 0;
  return t => {
    w += (nz() - w) * .003;
    let s = l(h(nz())) * .48 + mid(nz(), 2200 + w * 1400) * .42 + low(nz()) * .36;
    for (const [q, f, d, a] of drops) if (t > q && t < q + .05) s += Math.sin(TAU * f * (t - q)) * Math.exp(-(t - q) / d) * a;
    return s;
  };
}, { loop: true, v: .42 });
def('bathFill', 2.8, () => {
  const l = lp(650), b = bp(460, 1.8), h = bp(1950, 1.4);
  const bs = Array.from({ length: 42 }, () => bubbleDrop(rnd(0, 2.7), rnd(170, 680), rnd(.018, .052), rnd(.25, .65), rnd(3.5, 7.5)));
  let w = 0;
  return t => {
    w += (nz() - w) * .004;
    let s = l(nz()) * .75 + b(nz(), 380 + w * 900) * .85 + h(nz(), 1700 + w * 1600) * .35;
    for (const bb of bs) s += bb(t) * .42;
    return s;
  };
}, { loop: true, v: .52 });
// 銭湯・お風呂名物の桶「カコーン！」（空洞プラスチック＆木桶の響き）
def('oke', .78, () => {
  const m1 = modes([[392, .16, 1.15], [776, .11, .78], [1285, .07, .48], [2160, .04, .28], [3380, .022, .15]], .005);
  const m2 = modes([[404, .11, .52], [798, .07, .35], [1310, .04, .2]], .155); // カ・コーンの軽いバウンド
  const hit = lp(1400);
  return t => m1(t) + m2(t) + hit(nz()) * (env(t - .005, .001, .012) * 1.1 + env(t - .155, .001, .009) * .45);
}, { v: .72 });
def('bubble', .62, () => {
  const bs = [
    bubbleDrop(.02, 420, .022, .75, 8.5),
    bubbleDrop(.11, 610, .018, .65, 9.5),
    bubbleDrop(.21, 520, .02, .7, 8.0),
    bubbleDrop(.32, 790, .015, .6, 10.5),
    bubbleDrop(.41, 980, .012, .5, 11.0),
  ];
  return t => { let s = 0; for (const b of bs) s += b(t); return s; };
}, { v: .48 });
def('pump', .36, () => {
  const c = modes([[820, .012, .5], [1900, .008, .3]], .01), a = bp(1800, 2.2), o = osc();
  return t => c(t) + a(nz(), 1400 + t * 2800) * env(t - .03, .015, .07) * 1.1 + (t > .06 && t < .2 ? sn(o(280 + (t - .06) * 900)) * env(t - .06, .01, .04) * .45 : 0);
}, { v: .42 });
def('squeakDuck', .38, () => {
  const o = osc(), a = bp(1180, 4.2), b = bp(2420, 4.5);
  return t => {
    const k = clamp(t / .32, 0, 1);
    const f = 520 + 480 * Math.sin(Math.PI * k ** .75) - k * 140;
    const x = 2 * o(f) - 1;
    return (a(x, 1050 + 550 * Math.sin(Math.PI * k)) + b(x, 2200 + 700 * Math.sin(Math.PI * k)) * .55) * Math.sin(Math.PI * k) ** .55;
  };
}, { v: .46 });
def('bathAmb', 6.0, () => {
  const l = lp(180), w1 = bp(360, 2);
  // 静かなお風呂に時折落ちる水滴「ポチャン…ピチョン…」
  const drops = [
    bubbleDrop(.85, 760, .018, .65, 10.5),
    bubbleDrop(2.35, 940, .015, .52, 11.5),
    bubbleDrop(4.15, 680, .021, .72, 9.5),
    bubbleDrop(4.24, 1180, .011, .28, 12.0),
  ];
  return t => {
    const sl = .55 + .45 * Math.sin(TAU * t / 3);
    let s = l(nz()) * .32 + w1(nz(), 310 + 90 * Math.sin(TAU * t / 6)) * .12 * sl;
    for (const d of drops) s += d(t) * .9;
    return s;
  };
}, { loop: true, v: .22 });
def('bathFan', 3.0, () => {
  const o = osc(), l = lp(380), b = bp(240, 2.5);
  return t => sn(o(108)) * .22 + tri(o(216)) * .06 + l(nz()) * .75 + b(nz()) * .35;
}, { loop: true, v: .14 });

/* ---- 洗面台・洗濯機（歯みがき・うがい・ドライヤー・ドア・給水・回転洗い・脱水・完了音） ---- */
// 歯みがきのシャカシャカ音（往復ブラシのこすれ）
def('brush', 1.6, () => {
  const b1 = bp(2600, 1.5), b2 = bp(5200, 2.2);
  return t => {
    const stroke = Math.abs(Math.sin(Math.PI * t * 5.2)) ** 1.3;
    const shape = clamp(t / .08, 0, 1) * clamp((1.55 - t) / .15, 0, 1);
    const x = nz();
    return (b1(x, 2200 + stroke * 1400) * .9 + b2(x) * .55) * (.18 + stroke * .95) * shape;
  };
}, { v: .42 });
// うがい（ガラガラ…ペッ！）
def('gargle', 1.35, () => {
  const o = osc(), a = bp(520, 3.2), b = bp(1280, 2.8);
  const spit = bubbleDrop(1.06, 420, .025, .9, 7.5);
  return t => {
    if (t < .92) {
      const m = .5 + .5 * sn(o(23 + 4 * Math.sin(t * 7)));
      const e = clamp(t / .08, 0, 1) * clamp((.92 - t) / .1, 0, 1);
      const x = nz() * .85 + tri(o(180 + m * 45)) * .25;
      return (a(x, 420 + m * 240) * 1.1 + b(x, 1100 + m * 450) * .55) * e * (.45 + .55 * m);
    }
    const q = t - 1.02;
    return q > 0 ? (bp(1800, 1.8)(nz()) * env(q, .005, .06) * 1.1 + spit(t)) : 0;
  };
}, { v: .52 });
// ドライヤーの温風（ファンのうなり＋あたたかい風切り音）
def('dryer', 2.8, () => {
  const o = osc(), o2 = osc(), l = lp(1900), b = bp(780, 1.4), h = bp(3100, 1.8);
  return t => {
    const up = clamp(t / .35, 0, 1), dn = clamp((2.75 - t) / .4, 0, 1), k = up * dn;
    const f = 140 + 185 * up - (1 - dn) * 130;
    const x = nz();
    return (tri(o(f)) * .22 + sn(o2(f * 2.01)) * .12 + l(x) * .85 + b(x, 650 + up * 260) * .6 + h(x) * .25) * k;
  };
}, { v: .46 });
// 洗濯機ドラムドアの開閉（ガチャン・カチッ）
def('washDoor', .45, () => {
  const c1 = modes([[340, .035, 1.0], [920, .025, .65], [2150, .018, .4]], .02);
  const c2 = modes([[1420, .02, .85], [2950, .014, .55], [4400, .01, .35]], .11);
  const n = lp(1500);
  return t => c1(t) + c2(t) + n(nz()) * env(t - .02, .001, .025) * 1.1;
}, { v: .58 });
// 洗濯機の給水（勢いよく水が入る音＋気泡）
def('washFill', 2.4, () => {
  const l = lp(1400), b = bp(880, 1.6), h = hp(2400);
  const bs = Array.from({ length: 24 }, () => bubbleDrop(rnd(0, 2.3), rnd(260, 820), rnd(.015, .04), rnd(.2, .5), rnd(5, 9)));
  let w = 0;
  return t => {
    w += (nz() - w) * .004;
    let s = l(nz()) * .6 + b(nz(), 760 + w * 1200) * .75 + h(nz()) * .25;
    for (const bb of bs) s += bb(t) * .35;
    return s;
  };
}, { loop: true, v: .46 });
// 洗濯機の回転洗い（モーターのうねり＋ジャブジャブ衣類が落ちる音）
def('washSpin', 3.2, () => {
  const o = osc(), w1 = bp(520, 1.3), w2 = bp(1550, 1.6), l = lp(240);
  const bs = Array.from({ length: 18 }, () => bubbleDrop(rnd(.1, 3.0), rnd(240, 760), rnd(.018, .042), rnd(.18, .48), rnd(4, 8)));
  return t => {
    const cyc = Math.max(0, Math.sin(TAU * t / 1.6));
    const slosh = Math.sin(TAU * t * 1.25) ** 2;
    const x = nz();
    let s = (tri(o(76 + cyc * 32)) * .32 + l(x) * .55) * (.35 + .65 * cyc);
    s += (w1(x, 420 + slosh * 380) * .85 + w2(x, 1200 + slosh * 700) * .45) * (.25 + .75 * slosh) * cyc;
    for (const bb of bs) s += bb(t) * .32;
    return s;
  };
}, { loop: true, v: .48 });
// 洗濯機の高速脱水（ウィーーンと高鳴るモーター＋軽快な振動音）
def('washDry', 3.0, () => {
  const o = osc(), o2 = osc(), b = bp(620, 2.2), l = lp(180);
  return t => {
    const f = 148 + 42 * Math.sin(TAU * t / 3);
    const vib = .72 + .28 * Math.sin(TAU * t * 14);
    const x = nz();
    return (tri(o(f)) * .28 + sn(o2(f * 2.02)) * .16 + b(x, 520 + f * 1.4) * .52 + l(x) * .65) * vib;
  };
}, { loop: true, v: .44 });
/* ---- パパのギミック音（くすぐり笑い・たかいたかい・じゃんけん） ---- */
def('papaLaugh', 1.2, () => {
  const o = osc(), b1 = bp(460, 3.5), b2 = bp(1120, 4);
  const bursts = [.02, .22, .42, .64, .88];
  return t => {
    let e = 0, f = 160;
    for (let i = 0; i < bursts.length; i++) {
      const q = t - bursts[i];
      if (q > 0 && q < .18) { e += Math.sin(Math.PI * q / .18) * (1 - i * .08); f = 185 - i * 10 + 28 * Math.sin(Math.PI * q / .18); }
    }
    const x = tri(o(f)) * .75 + nz() * .25;
    return (b1(x, 420 + e * 220) * 1.1 + b2(x, 980 + e * 380) * .6) * e;
  };
}, { v: .52 });
def('highUp', 1.15, () => {
  const o = osc(), o2 = osc();
  return t => {
    const k = clamp(t / 1.05, 0, 1);
    const f = 260 + 680 * (k * k);
    return (sn(o(f)) * .7 + tri(o2(f * 1.5)) * .28) * Math.sin(Math.PI * k) ** .6;
  };
}, { v: .42 });
def('janken', .55, () => {
  const m1 = modes([[523.25, .08, .9], [1046.5, .05, .4]], .02);
  const m2 = modes([[659.25, .08, .9], [1318.5, .05, .4]], .18);
  const m3 = modes([[783.99, .14, 1.1], [1568, .08, .55]], .34);
  return t => m1(t) + m2(t) + m3(t);
}, { v: .46 });

/* ---- 274階 外階段（鉄製非常扉・高層風・ガラス風鈴・手すり） ---- */
def('ironDoorO', 1.15, () => {
  // パニックバーの「ガチャン！」＋重い鉄扉の金属共振＋油圧アームのわずかな軋み
  const bar = modes([[520, .035, .95], [1180, .03, .7], [2340, .02, .5], [3850, .014, .3]], .02);
  const bar2 = modes([[440, .04, .85], [980, .028, .55], [1920, .018, .35]], .09);
  const body = modes([[88, .18, 1.3], [176, .12, .75], [342, .07, .4]], .08);
  const o = osc(), c1 = bp(520, 14), c2 = bp(960, 16), air = lp(650);
  return t => {
    const x0 = clamp((t - .22) / .78, 0, 1), e = Math.sin(Math.PI * x0) ** .7 * (t > .22 ? 1 : 0);
    const x = (o(34 + 32 * x0 + 12 * Math.sin(t * 7)) < .09 ? 1 : 0) - .09;
    return bar(t) + bar2(t) + body(t) * .65 + (c1(x) + c2(x) * .6) * e * .7 + air(nz()) * e * .35;
  };
}, { v: .68 });
def('ironDoorC', .92, () => {
  const closeAir = bp(1200, 1.4);
  const slam = modes([[62, .22, 1.8], [118, .14, 1.1], [238, .09, .7], [510, .05, .45], [1320, .03, .38], [2680, .02, .22]], .26);
  const latch = modes([[1480, .025, .65], [2950, .018, .45]], .31);
  const n = lp(1100);
  return t => closeAir(nz()) * (t < .26 ? Math.sin(Math.PI * t / .26) * .35 : 0) + slam(t) + latch(t) + n(nz()) * env(t - .26, .001, .045) * 1.9;
}, { v: .82 });
def('highWind', 7.0, () => {
  // 274階の超高層ビル風：重低音のうねり＋手すりを抜けるホイッスル成分
  const low = lp(220), mid = bp(420, 1.8), wh1 = bp(740, 10), wh2 = bp(1120, 12);
  return t => {
    const g1 = .58 + .42 * Math.sin(TAU * t / 7) + .18 * Math.sin(TAU * t * 2 / 7 + 1.1);
    const g2 = .5 + .5 * Math.sin(TAU * t / 3.5 + .6);
    const x = nz();
    return low(x) * 1.9 * g1 + mid(x, 340 + 200 * g1) * .85 * g1 + (wh1(x, 620 + 260 * g2) * .42 + wh2(x, 980 + 280 * g1) * .22) * g2;
  };
}, { loop: true, v: .34 });
// 江戸風鈴（透明ガラスの繊細な倍音）
def('chime', 2.4, () => {
  const ring = (t0, a = 1) => modes([[2680, .75, 1 * a], [4195, .48, .55 * a], [6380, .28, .35 * a], [8950, .14, .2 * a], [2692, .7, .45 * a]], t0);
  const r1 = ring(.02, 1), r2 = ring(.32, .78), r3 = ring(.58, .52), r4 = ring(1.05, .36);
  return t => r1(t) + r2(t) + r3(t) + r4(t);
}, { v: .42 });
def('railHit', .68, () => {
  const m = modes([[486, .22, 1], [1345, .14, .65], [2615, .07, .35], [4120, .03, .18]], .005);
  const n = lp(1800);
  return t => m(t) + n(nz()) * env(t - .005, .001, .01) * .8;
}, { v: .52 });
/* ---- 1F 市川JCT＆下り階段 こだわり効果音・環境音 ---- */
// 1F 市川JCT専用環境音：高速道路のタイヤ走行音＋高架橋継ぎ目の「ガタン・ゴトン」＋車のすれ違い
def('jctAmb', 7.5, () => {
  const low = lp(185), mid = bp(540, 1.0), air = bp(1350, 1.2);
  // 高架橋のジョイント音（ダダンッ…ダダンッ…と車の通過リズム）
  const joints = [
    [.45, 74, .09, .75], [.57, 68, .08, .62],
    [2.10, 82, .08, .68], [2.21, 76, .07, .55],
    [4.05, 66, .10, .85], [4.19, 62, .09, .72], [4.34, 70, .07, .48],
    [6.15, 78, .08, .65], [6.27, 72, .07, .52]
  ].map(([t0, f, d, a]) => modes([[f, d, a], [f * 1.9, d * .55, a * .45], [f * 3.1, d * .3, a * .22]], t0));
  const passes = [[.8, 2.2, 680, 230], [3.6, 2.5, 580, 190], [5.4, 1.9, 760, 260]].map(([a, d, f0, f1]) => {
    const b = bp(400, 1.15);
    return t => {
      const k = (t - a) / d;
      return k > 0 && k < 1 ? b(nz(), lerp(f0, f1, k)) * Math.sin(Math.PI * k) ** 1.6 * .85 : 0;
    };
  });
  return t => {
    const swell = .78 + .22 * Math.sin(TAU * t / 7.5) + .10 * Math.sin(TAU * t * 2 / 7.5 + .9);
    const x = nz();
    let s = (low(x) * 1.75 + mid(x) * .55 + air(x) * .20) * swell;
    for (const j of joints) s += j(t) * .42;
    for (const p of passes) s += p(t);
    return Math.tanh(s * .85);
  };
}, { loop: true, v: .28 });
// 日本の乗用車クラクション（400Hz＋500Hzの2音ホーンで「プップー！」）
def('honk', .52, () => {
  const o1 = osc(), o2 = osc(), f1 = bp(1120, 1.7), f2 = bp(2350, 2.2);
  return t => {
    const p1 = t > .01 && t < .14 ? clamp((t - .01) / .012, 0, 1) * clamp((.14 - t) / .02, 0, 1) : 0;
    const p2 = t > .20 && t < .48 ? clamp((t - .20) / .014, 0, 1) * clamp((.48 - t) / .035, 0, 1) : 0;
    const e = p1 * .85 + p2;
    if (!e) return 0;
    const raw = (2 * o1(400) - 1) * .55 + (2 * o2(504) - 1) * .52 + tri(o1(800)) * .18;
    return (f1(raw) * .9 + f2(raw) * .45 + raw * .22) * e;
  };
}, { v: .42 });
// トラック・大型バスのエアホーン（重厚な3和音＋エアー吹き出しの立ち上がり「ファーーーン！」）
def('truckHorn', .88, () => {
  const o1 = osc(), o2 = osc(), o3 = osc(), f = lp(1350), br = bp(680, 1.4), air = hp(1800);
  return t => {
    const e = clamp(t / .045, 0, 1) * clamp((.84 - t) / .16, 0, 1);
    const pitch = 1 - .025 * Math.exp(-t * 18);
    const raw = (2 * o1(185 * pitch) - 1) * .5 + (2 * o2(233 * pitch) - 1) * .48 + (2 * o3(277 * pitch) - 1) * .35;
    return (f(raw) * .7 + br(raw) * .55) * e + air(nz()) * env(t, .006, .035) * .25;
  };
}, { v: .48 });
// パトカー（日本のパトカー特有のうねるサイレン「ウ〜〜ウ〜〜！」）
def('sirenPolice', 2.2, () => {
  const o = osc(), o2 = osc(), horn = bp(1250, 1.6);
  return t => {
    const e = clamp(t / .10, 0, 1) * clamp((2.15 - t) / .28, 0, 1);
    const f = 680 + 270 * Math.sin(TAU * t * .68 - .6);
    const raw = sn(o(f)) * .68 + tri(o2(f * 2)) * .22 + sq(o(f)) * .08;
    return (raw * .6 + horn(raw) * .65) * e;
  };
}, { v: .36 });
// 消防車（うねるサイレン＋日本の消防車名物「カン！カン！カン！」警鐘ベル！）
def('sirenFire', 2.3, () => {
  const o = osc(), horn = bp(1180, 1.6);
  const bell = t0 => modes([[1120, .34, 1.0], [2285, .20, .62], [3540, .11, .35], [4920, .06, .18]], t0);
  const bs = [.12, .62, 1.12, 1.62].map(bell);
  return t => {
    const e = clamp(t / .10, 0, 1) * clamp((2.25 - t) / .28, 0, 1);
    const f = 640 + 250 * Math.sin(TAU * t * .62 - .4);
    const raw = sn(o(f)) * .65 + tri(o(f * 2)) * .18;
    let s = (raw * .55 + horn(raw) * .55) * e * .78;
    for (const b of bs) s += b(t) * .62;
    return s;
  };
}, { v: .40 });
// 救急車（日本の救急車そのままの「ピーポー・ピーポー！」960Hz ⇄ 770Hz）
def('sirenAmb', 2.1, () => {
  const o = osc(), o2 = osc(), horn = bp(1400, 1.8);
  return t => {
    const e = clamp(t / .05, 0, 1) * clamp((2.05 - t) / .20, 0, 1);
    const cyc = (t % .68) / .68;
    const f = cyc < .5 ? 960 : 770;
    const stepEnv = Math.min(1, ((cyc % .5) / .025)) * Math.min(1, ((.5 - (cyc % .5)) / .025));
    const raw = sn(o(f)) * .75 + tri(o2(f * 2)) * .18;
    return (raw * .55 + horn(raw) * .6) * e * (.75 + .25 * stepEnv);
  };
}, { v: .36 });
// 2078 金のスーパーカー（近未来タービン＆高速ドップラー通過音「フォオオオオン！」）
def('superRev', 1.65, () => {
  const o1 = osc(), o2 = osc(), o3 = osc(), b = bp(900, 1.6);
  return t => {
    const k = t / 1.65;
    const dop = k < .48 ? lerp(.82, 1.35, k / .48) : lerp(1.35, .58, (k - .48) / .52);
    const f = 210 * dop;
    const e = Math.sin(Math.PI * k) ** .85;
    const eng = (tri(o1(f)) * .5 + sq(o2(f * 1.5)) * .18 + sn(o3(f * 4.02)) * .28);
    return (eng * .75 + b(nz(), 600 + 1800 * e) * .55) * e;
  };
}, { v: .44 });
// 日本の視覚障害者用 音響信号機（澄んだ「ピヨ・ピヨ、ピヨ・ピヨ」メロディ）
def('crosswalk', 1.4, () => {
  const o = osc(), o2 = osc();
  const piyo = (t, t0, hi = 1) => {
    const q = t - t0; if (q < 0 || q > .21) return 0;
    const k = q / .21;
    const f = (2220 + Math.sin(Math.PI * k ** .85) * 640) * hi;
    return (sn(o(f)) * .82 + sn(o2(f * 2)) * .14) * Math.sin(Math.PI * k) ** .55;
  };
  return t => piyo(t, .04, 1) + piyo(t, .30, 1.04) + piyo(t, .72, 1) + piyo(t, .98, 1.04);
}, { v: .38 });
// 押しボタンの重厚な機械スイッチ音（カチッ＋ピッ）
def('crossBtnClick', .24, () => {
  const cl = modes([[640, .016, 1.0], [1680, .012, .7], [3200, .008, .45]], .005);
  const o = osc();
  return t => cl(t) * .85 + (t > .04 && t < .18 ? sn(o(1980)) * env(t - .04, .004, .05) * .65 : 0);
}, { v: .45 });
// 自販機：硬貨チャリン → 缶ゴトンッ → プルタブ「プシュッ！」
def('vendCoin', .36, () => {
  const c1 = modes([[4620, .09, 1.0], [7240, .06, .65], [9810, .035, .4]], .01);
  const c2 = modes([[4880, .12, .85], [7680, .08, .55], [10400, .045, .3]], .11);
  return t => c1(t) + c2(t);
}, { v: .42 });
def('vendDrop', .82, () => {
  const h1 = modes([[195, .07, 1.2], [580, .045, .7], [1480, .028, .5], [2680, .016, .3]], .04);
  const h2 = modes([[168, .09, 1.3], [510, .055, .75], [1290, .035, .55]], .27);
  const flap = modes([[280, .06, .8], [940, .035, .45]], .50);
  const n = lp(1500);
  return t => h1(t) + h2(t) + flap(t) + n(nz()) * (env(t - .04, .001, .025) + env(t - .27, .001, .035)) * 1.15;
}, { v: .68 });
def('canOpen', .48, () => {
  const tab = modes([[2400, .015, .9], [4850, .012, .7], [7600, .008, .45]], .01);
  const h = hp(3600), b = bp(5200, 1.2);
  return t => tab(t) + (t > .05 ? (h(nz()) * .65 + b(nz()) * .55) * env(t - .05, .012, .12) : 0);
}, { v: .46 });
// 路線バスの停車エアーブレーキ「プシューーッ！」＋ドア開扉チャイム「ピンポーン♪」
def('airBrake', 1.35, () => {
  const h = bp(2400, 1.1), l = hp(1150), o = osc();
  const ch1 = modes([[880, .28, .85], [1760, .14, .35]], .58);
  const ch2 = modes([[698.5, .36, .9], [1397, .18, .35]], .84);
  return t => {
    const hiss = (h(nz(), 2900 - t * 1100) * .9 + l(nz()) * .38) * clamp(t / .035, 0, 1) * Math.exp(-t * 3.4);
    const idle = sn(o(56)) * .16 * Math.exp(-t * 1.2);
    return hiss + idle + ch1(t) * .65 + ch2(t) * .65;
  };
}, { v: .48 });
// 1F ゆうびんポストの金属ふた開閉「カチャン・パタン！」
def('mailClank', .42, () => {
  const a = modes([[780, .045, .9], [1920, .03, .65], [3680, .018, .4]], .01);
  const b = modes([[520, .055, 1.0], [1420, .035, .6], [2850, .02, .35]], .18);
  const p = bp(2600, 1.2);
  return t => a(t) + b(t) + p(nz()) * env(t - .08, .015, .08) * .45;
}, { v: .48 });
// 階段のきらきら応援スター取得（澄んだグロッケン＋妖精のきらめき和音）
def('starGet', .95, () => {
  const g1 = modes([[1046.5, .35, .9], [2093, .22, .45], [3139.5, .12, .25]], .01);
  const g2 = modes([[1318.5, .35, .9], [2637, .22, .45]], .09);
  const g3 = modes([[1568.0, .38, .95], [3136, .24, .5]], .17);
  const g4 = modes([[2093.0, .52, 1.0], [4186, .28, .45]], .26);
  return t => g1(t) + g2(t) + g3(t) + g4(t);
}, { v: .46 });
// 階段のキリ番・特別階達成（あたたかいマリンバ＋ベル和音）
def('stairMile', 1.15, () => {
  const n1 = modes([[523.25, .35, .9], [1046.5, .18, .4]], .01);
  const n2 = modes([[659.25, .35, .9], [1318.5, .18, .4]], .09);
  const n3 = modes([[783.99, .38, .95], [1568.0, .20, .45]], .17);
  const n4 = modes([[1046.5, .52, 1.0], [2093.0, .26, .48]], .25);
  const n5 = modes([[1174.66, .48, .75], [2349.3, .24, .36]], .34);
  return t => n1(t) + n2(t) + n3(t) + n4(t) + n5(t);
}, { v: .48 });
/* ---- ノートPCメール＆紙ひこうき こだわり効果音 ---- */
// ノートPCの軽快なキーボード打鍵「カタカタカタ・タン！」
def('pcType', .58, () => {
  const hits = [.01, .09, .16, .24, .32, .44].map((t0, i) => {
    const enter = i === 5;
    return modes([[enter ? 680 : 1240 + (i % 3) * 180, enter ? .018 : .009, enter ? 1.15 : .85], [enter ? 2100 : 3200 + i * 190, .006, .55], [280, .012, enter ? .9 : .4]], t0);
  });
  const n = bp(2400, 1.6);
  return t => {
    let s = 0;
    for (const h of hits) s += h(t);
    return s + n(nz()) * (env(t - .01, .001, .008) + env(t - .16, .001, .008) + env(t - .44, .001, .015) * 1.4) * .45;
  };
}, { v: .44 });
// メール送信音（気持ちよい上昇シュワーン＋送信完了チャイム「シュィン♪ ピロリン！」）
def('mailSend', .95, () => {
  const b = bp(900, 1.8), o = osc();
  const c1 = modes([[880, .28, .85], [1760, .16, .4]], .22);
  const c2 = modes([[1174.66, .30, .9], [2349.3, .16, .42]], .33);
  const c3 = modes([[1760, .46, 1.0], [3520, .22, .45]], .44);
  return t => {
    const sw = t < .38 ? (b(nz(), 500 + t * 5200) * .75 + sn(o(380 + t * t * 3200)) * .35) * Math.sin(Math.PI * t / .38) : 0;
    return sw + (c1(t) + c2(t) + c3(t)) * .75;
  };
}, { v: .48 });
// ママからのおへんじ着信音（あたたかいベルの「ピロリロ〜ン♪」）
def('mailRecv', 1.15, () => {
  const n1 = modes([[783.99, .30, .85], [1568, .15, .38]], .02);
  const n2 = modes([[987.77, .32, .88], [1975.5, .16, .4]], .14);
  const n3 = modes([[1174.66, .35, .92], [2349.3, .18, .42]], .26);
  const n4 = modes([[1568.0, .62, 1.05], [3136, .30, .48]], .40);
  return t => n1(t) + n2(t) + n3(t) + n4(t);
}, { v: .50 });
// 紙ひこうきを折って飛ばす音（パタッと折り目＋すーっと滑空する風切り音）
def('paperFly', .85, () => {
  const fold = bp(3200, 1.4), glide = bp(1100, 1.8), o = osc();
  return t => {
    const f = t < .16 ? fold(nz(), 2600 + t * 8000) * Math.sin(Math.PI * t / .16) * .8 : 0;
    const q = t - .12;
    const g = q > 0 && q < .7 ? (glide(nz(), 650 + Math.sin(Math.PI * q / .7) * 1450) * .95 + sn(o(420 + 280 * Math.sin(Math.PI * q / .7))) * .16) * Math.sin(Math.PI * q / .7) ** .85 : 0;
    return f + g;
  };
}, { v: .44 });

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
def('mb', 2.2, () => { const m = modes([[523.25, .7, 1], [1046.5, .32, .3], [2093 * 1.01, .14, .22], [3140, .06, .12]]), l = lp(3000); return t => m(t) + l(nz()) * env(t, .001, .003) * .4; }, { v: .5 });
// 給湯器「おふろがわきました」用の澄んだ電子チャイム音色
def('ch', 1.4, () => { const m = modes([[523.25, .42, 1], [1046.5, .24, .45], [1568, .12, .24], [2637, .05, .12]]); return t => m(t) * Math.min(1, t / .003); }, { v: .48 });
def('pn', 2.6, () => { const f = 261.63, l = []; for (let k = 1; k < 9; k++) l.push([f * k * (1 + k * k * .0002), 1.5 / k, 1 / k ** 1.5]); const m = modes(l), n = lp(900); return t => m(t) * Math.min(1, t / .004) + n(nz()) * env(t, .002, .01) * .4; }, { v: .5 }); def('bs', 1.6, () => { const o = osc(); return t => (sn(o(65.4)) + tri((t * 65.4) % 1) * .2) * env(t, .01, .5); }, { v: .55 });
const N0 = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; export const nt = s => { const m = /([A-G])([#b]?)(\d)/.exec(s); return N0[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 5) * 12; };
const JING = {
  get: 'E5 G5 C6', num: 'C5 E5 G5 B5 C6', rare: 'C5 E5 G5 C6 E6 G6 C7', secret: 'G5 F#5 D#5 A4 G#4 E5 G#5 C6',
  good: 'G5 C6', bad: 'E4 D#4', fan: 'C5 C5 C5 E5 G5 E5 G5 C6 E6 C6 G6', ach: 'G5 A5 B5 D6 G6',
  magic: 'C5 D5 E5 G5 A5 C6 D6 E6 G6 A6 C7', down: 'G5 E5 C5 G4',
  // お風呂がわきました電子メロディ（澄んだチャイム）
  bathReady: 'E5 G#5 B5 E6 B5 G#5 A5 F#5 B5 E6',
  // 試着室ファッションショーのキラキラファンファーレ
  runway: 'C5 E5 G5 A5 C6 D6 E6 G6 C7',
  // 洗濯機完了の電子チャイム（ピピピッ♪ピロリロリン♪）
  washDone: 'C6 G5 E5 G5 C6 E6 G6 C7',
};
export function jingle(n, o = {}) {
  if (!ctx) return;
  const s = JING[n].split(' '), d = o.d || ({ fan: .13, secret: .11, magic: .055, rare: .075, bathReady: .155, runway: .09, washDone: .11 }[n] || .085);
  const inst = n === 'bad' ? 'pn' : (n === 'bathReady' || n === 'washDone') ? 'ch' : 'mb';
  s.forEach((x, i) => {
    note(inst, nt(x), ctx.currentTime + i * d, .55 * (o.v || 1), bus.sfx);
    if (n === 'fan' || n === 'runway') note('pn', nt(x) + 12, ctx.currentTime + i * d, .35 * (o.v || 1), bus.sfx);
  });
}
export function note(b, semi, at, v, to = bus.bgm) { if (!ctx) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf(b); s.playbackRate.value = 2 ** ((semi + (b === 'pn' ? 12 : b === 'bs' ? 36 : 0)) / 12); g.gain.value = v; s.connect(g).connect(to); s.start(at); }
/* ---- 出力・空間音響（木造ルーム・浴室タイル残響・274階山びこエコー：古いiPad向け省CPU設計） ---- */
let dead = 0, bathConnected = false; export function unlock() { if (dead) return; try { unlock0(); } catch (e) { dead = 1; ctx = null; console.error(e); } }
function setBathRoute(on) {
  if (!ctx || !bathRev || bathConnected === on) return;
  bathConnected = on;
  try {
    if (on) { bus.sfx.connect(bathRev); vBathG.connect(bathRev); }
    else { bus.sfx.disconnect(bathRev); vBathG.disconnect(bathRev); }
  } catch (e) { }
}
function unlock0() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  // デバイス固有のサンプルレート（48kHz iPad等）で直接合成してリサンプリング負荷をゼロに！
  SR = ctx.sampleRate || 44100;
  for (const k in B) delete B[k];
  const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(ctx.destination);
  for (const b of ['sfx', 'bgm', 'voice', 'amb']) { bus[b] = ctx.createGain(); bus[b].connect(cp); }
  const R = SR;
  // 1) 木造ルームリバーブ（古いiPad向けに自然な響きを保ちつつ短め0.58sに最適化）
  rev = ctx.createConvolver();
  { const L = R * .58 | 0, ir = ctx.createBuffer(2, L, R); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c), f = lp(4200); for (let i = 0; i < L; i++) a[i] = f(nz()) * Math.exp(-i / R / .125) * (i < R * .004 ? 0 : 1); } try { rev.buffer = ir; } catch (e) { } }
  revG = ctx.createGain(); revG.gain.value = .48; bus.sfx.connect(rev); rev.connect(revG).connect(cp);
  // 2) 浴室タイル専用リバーブ（使わない部屋では入力を切り離してiPadのAudio CPUを半減！）
  bathRev = ctx.createConvolver();
  {
    const L = R * 1.18 | 0, ir = ctx.createBuffer(2, L, R);
    const taps = [[.007, .85], [.013, .72], [.019, .62], [.026, .52], [.035, .44], [.044, .36]];
    for (let c = 0; c < 2; c++) {
      const a = ir.getChannelData(c), fHi = lp(5600), fLo = bp(380, .85);
      for (let i = 0; i < L; i++) {
        const t = i / R, x = nz();
        a[i] = (fHi(x) * Math.exp(-t / .32) * .55 + fLo(x) * Math.exp(-t / .48) * .65) * (t < .005 ? 0 : 1);
      }
      for (const [dt, amp] of taps) {
        const idx = Math.min(L - 1, Math.round((dt + c * .0017) * R));
        a[idx] += amp * (c ? .92 : 1);
      }
    }
    try { bathRev.buffer = ir; } catch (e) { }
  }
  bathG = ctx.createGain(); bathG.gain.value = 0; bathRev.connect(bathG).connect(cp);
  vBathG = ctx.createGain(); vBathG.gain.value = 0; bus.voice.connect(vBathG);
  // 3) 274階 外階段の山びこディレイ（左右に揺れながら遠くへ遠ざかる）
  echoIn = ctx.createGain(); echoIn.gain.value = .62;
  const dL = ctx.createDelay(1.5), dR = ctx.createDelay(1.5), fbL = ctx.createGain(), fbR = ctx.createGain(), efL = ctx.createBiquadFilter(), efR = ctx.createBiquadFilter();
  dL.delayTime.value = .44; dR.delayTime.value = .63; fbL.gain.value = .46; fbR.gain.value = .44;
  efL.type = efR.type = 'lowpass'; efL.frequency.value = 1850; efR.frequency.value = 1550;
  const pL = ctx.createStereoPanner ? ctx.createStereoPanner() : null, pR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (pL && pR) { pL.pan.value = -.55; pR.pan.value = .55; echoIn.connect(dL).connect(efL).connect(pL).connect(cp); echoIn.connect(dR).connect(efR).connect(pR).connect(cp); }
  else { echoIn.connect(dL).connect(efL).connect(cp); echoIn.connect(dR).connect(efR).connect(cp); }
  efL.connect(fbL).connect(dR); efR.connect(fbR).connect(dL);
  applyVol(); ctx.resume(); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, SR); s.connect(ctx.destination); s.start(); nextAt = ctx.currentTime + .3;
  // 最初の操作直後に必須の基本音だけ軽く先読み（全110音の一括生成によるiPadメモリ消費＆カクつきを回避！）
  warmCore();
}
// 空間ごとの残響特性をリアルタイム切替（room / fit / bath / wc / hall / ext / lobby1 / jct）
let curSpace = 'room';
const SPACES = {
  room: [.46, 0, 0],
  fit: [.13, 0, 0],     // カーテン＆絨毯の静かな試着室
  bath: [.08, .82, .62], // タイル張りのワンワン響くお風呂（声も響く！）
  wc: [.32, .28, .22],
  hall: [.54, .22, .14],
  ext: [.06, 0, 0],     // 274階の吹き抜け屋外（ドライで開放的）
  lobby1: [.50, .18, .10], // 1F エントランスホール
  jct: [.05, 0, 0],     // 1F 市川JCT まえ（屋外・開放的）
};
export function setSpace(z) {
  if (!ctx || curSpace === z) return;
  curSpace = z;
  const [r, b, vb] = SPACES[z] || SPACES.room, t = ctx.currentTime;
  setBathRoute(b > 0 || vb > 0);
  revG.gain.setTargetAtTime(r, t, .14);
  bathG.gain.setTargetAtTime(b, t, .14);
  vBathG.gain.setTargetAtTime(vb, t, .14);
}
export function applyVol() { if (!ctx) return; const s = save.set, t = ctx.currentTime; bus.sfx.gain.setTargetAtTime(s.sfx, t, .05); bus.bgm.gain.setTargetAtTime(s.bgm * .34, t, .05); bus.voice.gain.setTargetAtTime(s.voice, t, .05); bus.amb.gain.setTargetAtTime(s.amb, t, .05); }
export const running = () => ctx && ctx.state === 'running';
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
const tmp = V3(0, 0, 0); let live = 0;
/** 音を鳴らす。pos を渡すと、その場所から聞こえる。echo:山びこ / bath:浴室残響上乗せ / lpf:こもり */
export function sfx(n, o = {}) {
  if (!ctx || ctx.state !== 'running' || live > 34 || !D[n]) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf(n); s.loop = !!D[n].loop; s.playbackRate.value = o.rate || 1; let v = o.v ?? 1, out = g; g.gain.value = v;
  let flt = null;
  if (o.lpf) { flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = o.lpf; g.connect(flt); out = flt; }
  if (o.pos) { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; tmp.copy(o.pos).applyMatrix4(camera.matrixWorldInverse); const d = tmp.length(); g.gain.value = v / (1 + Math.max(0, d - 1) * .38); if (p) { p.pan.value = clamp(tmp.x / (d + .4) * .75, -.8, .8); out.connect(p); out = p; } }
  s.connect(g); out.connect(o.bus ? bus[o.bus] : bus.sfx);
  if (o.echo && echoIn) out.connect(echoIn);
  let bg = null;
  if (o.bath && bathRev && curSpace !== 'bath') { setBathRoute(true); bg = ctx.createGain(); bg.gain.value = .45; out.connect(bg).connect(bathRev); }
  s.start(ctx.currentTime + (o.at || 0)); live++;
  s.onended = () => { live--; try { s.disconnect(); g.disconnect(); flt && flt.disconnect(); bg && bg.disconnect(); if (out !== g && out !== flt) out.disconnect(); } catch (e) { } };
  const h = { stop(f = .05) { try { g.gain.setTargetAtTime(0, ctx.currentTime, f / 3); s.stop(ctx.currentTime + f + .02); } catch (e) { } }, vol(x) { g.gain.setTargetAtTime(x, ctx.currentTime, .12); }, lpf(f) { if (flt) flt.frequency.setTargetAtTime(f, ctx.currentTime, .15); }, src: s }; return h;
}
/* 環境音（ずっと鳴る。lpf指定でドアの開閉による遮音・開放感を表現できる） */
const am = {};
export function ambient(n, v, lpfHz) {
  if (!ctx || ctx.state !== 'running') return;
  if (!am[n]) { if (v < .01) return; am[n] = sfx(n, { v: 0, bus: 'amb', lpf: lpfHz || 16000 }); if (!am[n]) return; }
  const prev = am[n].cur ?? -1;
  if (Math.abs(prev - v) > .01 || (v === 0 && prev > 0)) { am[n].cur = v; am[n].vol(v); }
  if (lpfHz && Math.abs((am[n].hz ?? -1) - lpfHz) > 40) { am[n].hz = lpfHz; am[n].lpf(lpfHz); }
}
/* ---- 声（古いiPad向けにデコード済みキャッシュを最大18件に制限して省メモリ化） ---- */
let vb = null, vcur = null, vlast = -99, vfile = null; const vc = new Map();
export function loadVoice() { if (!vfile) vfile = fetch('voice.mp3?v=2').then(r => r.ok ? r.arrayBuffer() : null).then(b => { vb = b; }).catch(() => { vfile = null; }); return vfile; }
export let voiceHook = { on() { } };
/** pri: 0=ひかえめ(20秒あける) 1=ふつう 2=かならず  o.echo=true で274階の山びこ！ */
export async function say(k, pri = 1, o = {}) {
  if (!ctx || !VO[k] || save.set.voice <= 0 || ctx.state !== 'running') return 0; const now = ctx.currentTime; if (pri < 2 && (now - vlast < (pri ? 5 : 22) || vcur)) return 0; vlast = now; if (!vb) await loadVoice(); if (!vb) return 0;
  if (!vc.has(k)) { const [of, l] = VO[k]; try { vc.set(k, await ctx.decodeAudioData(vb.slice(of, of + l))); if (vc.size > 18) vc.delete(vc.keys().next().value); } catch (e) { return 0; } } if (vcur) { try { vcur.stop(); } catch (e) { } } const s = ctx.createBufferSource(); s.buffer = vc.get(k); s.connect(bus.voice); if (o.echo && echoIn) s.connect(echoIn); s.start(); vcur = s; duck = 1; s.onended = () => { if (vcur === s) { vcur = null; duck = 0; } }; vlast = ctx.currentTime + VO[k][2]; voiceHook.on(k); return VO[k][2];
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

/** よく使う基本音だけ静かに先読み（古いiPadでの起動メモリ＆カクつきを大幅削減） */
function warmCore() {
  const core = ['mb', 'pn', 'bs', 'step0', 'step1', 'step2', 'step3', 'pop', 'pick', 'put', 'swS', 'beep'];
  let i = 0;
  const go = () => { if (i < core.length) { try { buf(core[i++]); } catch (e) { } setTimeout(go, 45); } };
  setTimeout(go, 60);
}
export function prep() { /* ネイティブSR確定後に unlock0 -> warmCore で必要分だけ先読みする */ }
