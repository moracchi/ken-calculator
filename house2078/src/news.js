// かべしんぶん（リリース履歴とスタンプラリー）・おえかき はなび・タイムカプセル
import { THREE, scene, camera, M, mat, glow, box, cyl, ball, plane, group, bake, keep, canvasTex, text, rr, V3, save, store, count, clamp, later, tween, ease, pick } from './core.js';
import * as RM from './room.js'; import * as O from './outside.js'; import * as I from './items.js'; import * as DT from './data.js'; import * as UI from './ui.js';
import { P, H, reg, camTo } from './act.js'; import { sfx, jingle, say, chirp } from './audio.js'; import { sparkle, glyphs } from './fxs.js'; import { S, secretOn, got, checkAch, gotRare } from './game.js';
const { $, $$, toast, api } = UI; const NEWS = DT.NEWS, NOW = NEWS[0], X0 = RM.R.x0;
const wp = o => o.getWorldPosition(V3(0, 0, 0)), esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const on = (c, s, f) => c.addEventListener('click', e => { const b = e.target.closest(s); if (b && c.contains(b)) f(b); });

/* ================= ラッキーナンバー（ほんとうの 日づけで まいにち かわる） ================= */
const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const lucky = () => { let s = dayKey() * 2078 % 2147483647; for (let i = 0; i < 5; i++) s = s * 16807 % 2147483647; return 11 + s % 189; };
function fact(n) {
  const f = []; let m = n; for (let p = 2; p <= m; p++) while (m % p === 0) { f.push(p); m /= p; } const r = Math.round(Math.sqrt(n));
  if (f.length === 1) return 'なんと そすう！ 1と じぶんでしか われない'; if (r * r === n) return `四角い数！ ${r}×${r}＝${n}`; const t = (Math.sqrt(8 * n + 1) - 1) / 2; if (Number.isInteger(t)) return `三角の数！ 1から ${t}まで ぜんぶ たすと ${n}`;
  for (let a = 9; a > 1; a--) if (n % a === 0 && n / a < 19) return `九九・十八のだんに いるよ。${n / a}×${a}＝${n}`; return `そすうに わけると ${f.join('×')}`;
}
api.calcVal = v => { if (v !== BigInt(lucky()) || save.own.lucky === dayKey()) return; save.own.lucky = dayKey(); store(); later(.6, () => { secretOn('lucky'); UI.confetti(110); jingle('fan'); toast('🍀', `ラッキーナンバー ${lucky()}！`, 'きょうの プレゼントを あげるね', { gold: 1 }); later(2, gotRare); }); };

/* ================= 部屋に おく物 ================= */
const WZ = 1.88, paper = group(), badge = group(), cap = group(), tube = group(); let capLamp;
{ // しんぶん：いまの バージョンが 遠くからでも 読める 大きさ
  const tex = canvasTex(768, 1024, (g, w, h) => {
    g.fillStyle = '#f7f0dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#33241a'; g.lineWidth = 6; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = '#cf3222'; g.fillRect(30, 30, w - 60, 128); text(g, 'けんちゃんハウス しんぶん', w / 2, 96, 62, '#fff', { max: w - 110 });
    text(g, 'こうしん りれき', 52, 204, 38, '#7b6553', { a: 'left' }); text(g, 'ver ' + NOW.v, w - 52, 204, 54, '#cf3222', { a: 'right' }); g.fillStyle = '#33241a'; g.fillRect(40, 244, w - 80, 5);
    g.font = '150px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(NOW.ic, 136, 350); text(g, NOW.t, 232, 350, 56, '#33241a', { a: 'left', max: w - 290 }); let y = 470;
    NOW.li.slice(0, 4).forEach(([ic, s]) => { g.font = '46px sans-serif'; g.textAlign = 'center'; g.fillText(ic, 78, y); const q = s.match(/「(.+?)」/); text(g, q ? q[1] : s, 122, y, 40, '#33241a', { a: 'left', max: w - 180 }); y += 66; });
    g.fillStyle = '#eedcb5'; rr(g, 40, 742, w - 80, 244, 18); g.fill(); NEWS.slice(1, 5).forEach((n, i) => { text(g, n.v, 70, 780 + i * 56, 34, '#cf3222', { a: 'left' }); text(g, n.t, 148, 780 + i * 56, 34, '#33241a', { a: 'left', max: w - 210 }); });
  });
  const W = .84, Hh = 1.12; paper.add(box(W + .08, Hh + .08, .02, M.drawer, 0, 0, .008), plane(W, Hh, mat(0xffffff, { map: tex, roughness: .8 }), 0, 0, .0205)); for (const s of [-1, 1]) paper.add(ball(.016, mat(0xcf3222, { roughness: .3 }), s * (W / 2 - .03), Hh / 2 - .02, .028, 10, 8)); bake(paper);
  paper.position.set(X0 + .002, 1.46, WZ); paper.rotation.y = Math.PI / 2; scene.add(paper);
  const bt = canvasTex(256, 256, g => { g.fillStyle = '#ffd451'; g.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832, r = i % 2 ? 96 : 122; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#cf3222'; g.beginPath(); g.arc(128, 128, 88, 0, 7); g.fill(); text(g, 'NEW', 128, 134, 74, '#fff'); });
  const b = plane(.27, .27, mat(0xffffff, { map: bt, transparent: true, alphaTest: .3, roughness: .5 })); b.userData.noline = true; b.raycast = () => { }; badge.add(keep(b)); badge.position.set(X0 + .05, 1.99, WZ + .4); badge.rotation.y = Math.PI / 2; scene.add(badge);
}
{ // タイムカプセル（金庫みたいな 銀の カプセル）
  const st = mat(0xc9d3dd, { roughness: .25, metalness: .6 }), bl = mat(0x2a78e4, { roughness: .35 }); const dome = ball(.13, st, 0, .31, 0, 24, 14); dome.scale.y = .75;
  cap.add(cyl(.16, .17, .05, M.dark, 0, .025, 0, 28), cyl(.13, .13, .26, st, 0, .18, 0, 28), cyl(.136, .136, .05, bl, 0, .1, 0, 28), cyl(.136, .136, .025, bl, 0, .285, 0, 28), dome);
  const lab = plane(.19, .075, mat(0xffffff, { map: canvasTex(384, 152, (g, w, h) => { g.fillStyle = '#fffdf2'; rr(g, 0, 0, w, h, 24); g.fill(); text(g, 'タイムカプセル', w / 2, h / 2 + 4, 46, '#2a5fa8', { max: w - 30 }); }), roughness: .7 }), 0, .19, .138); cap.add(lab); bake(cap);
  capLamp = ball(.022, glow(0x59ff9e), 0, .42, 0, 12, 8); cap.add(keep(capLamp)); cap.add(RM.blob(.44, .44)); cap.position.set(X0 + .21, 0, 2.28); cap.rotation.y = Math.PI / 2; scene.add(cap);
}
{ // おえかき はなび の つつ
  const t = canvasTex(256, 256, (g, w) => { g.fillStyle = '#1d2a5c'; g.fillRect(0, 0, w, w); g.font = '44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 9; i++) g.fillText(['⭐', '🎆', '✨'][i % 3], 40 + i % 3 * 88, 44 + (i / 3 | 0) * 84); });
  tube.add(cyl(.085, .085, .36, mat(0xffffff, { map: t, roughness: .6 }), 0, .2, 0, 28), cyl(.092, .092, .03, mat(0xcf3222, { roughness: .4 }), 0, .375, 0, 28), cyl(.07, .07, .004, M.black, 0, .392, 0, 24), cyl(.11, .13, .03, M.drawer, 0, .015, 0, 28));
  const lab = plane(.17, .085, mat(0xffffff, { map: canvasTex(340, 170, (g, w, h) => { g.fillStyle = '#ffe14d'; rr(g, 0, 0, w, h, 22); g.fill(); text(g, 'おえかき', w / 2, 52, 52, '#cf3222', { max: w - 20 }); text(g, 'はなび', w / 2, 118, 58, '#cf3222', { max: w - 20 }); }), roughness: .7 }), 0, .21, .0885); tube.add(lab); bake(tube);
  tube.add(RM.blob(.3, .3)); tube.position.set(X0 + .17, 0, 1.93); tube.rotation.y = Math.PI / 2; scene.add(tube);
}
RM.solid(X0, X0 + .36, 1.84, 2.45, .44);

/* ================= しんぶんを 読む ================= */
const stamped = () => NEWS.filter(n => n.f(save)).map(n => n.v); let openV = null;
export function newsCard() {
  const st = stamped(), L = lucky(), done = save.own.lucky === dayKey(); if (openV === null) openV = NOW.v; save.set.news = NOW.v; store(); badge.visible = false; syncStamps(); sfx('page');
  const row = (n, i) => { const ok = st.includes(n.v), op = n.v === openV; return `<article class="nw ${op ? 'op' : ''} ${i ? '' : 'new'}"><button class="nh" data-v="${n.v}" aria-expanded="${op}"><b>${n.ic}</b><span><small>ver ${n.v}　${n.d}${i ? '' : '<em>NEW</em>'}</small>${n.t}</span><i class="${ok ? 'ok' : ''}">${ok ? 'あそん<br>だよ！' : 'スタンプ<br>まだ'}</i></button>${op ? `<ul>${n.li.map(([ic, s]) => `<li><b>${ic}</b>${s}</li>`).join('')}</ul><p class="nhow">${ok ? '⭕ スタンプ ゲット！' : '👉 スタンプの もらいかた'}：${n.how}</p>` : ''}</article>`; };
  const c = UI.open(UI.card(`けんちゃんハウス しんぶん <span class="sub">いまは ver ${NOW.v}</span>`, `<div class="ntop"><div class="nl"><small>きょうの ラッキーナンバー</small><b>${L}</b><p>${fact(L)}</p><p class="sub">${done ? '🍀 きょうの プレゼントは もらったよ。また あした！' : '電卓の こたえが この数に なると いいこと あるよ'}</p></div><div class="ns"><small>スタンプラリー</small><b>${st.length}<span> / ${NEWS.length}</span></b><div class="bar"><i style="width:${st.length / NEWS.length * 100}%"></i></div><p class="sub">${st.length === NEWS.length ? 'ぜんぶ あつまった！ すごい！' : 'ぜんぶ あつめると バッジが もらえる'}</p></div></div><div class="nlist">${NEWS.map(row).join('')}</div>`), { w: 760 });
  c.classList.add('news'); on(c, '[data-v]', b => { const y = $('.body', c).scrollTop; openV = openV === b.dataset.v ? '' : b.dataset.v; newsCard(); const d = $('#modal .body'); d.scrollTop = y; });
}
api.news = () => { openV = NOW.v; newsCard(); };
/** あたらしく もらえた スタンプを お知らせする。はじめて 見る時は まとめて しずかに おす */
function syncStamps(quiet) {
  const st = stamped(), old = save.own.stamps; if (!old || quiet) { save.own.stamps = st; store(); } else { const nw = st.filter(v => !old.includes(v)); if (nw.length) { save.own.stamps = st; store(); const n = NEWS.find(n => n.v === nw[0]); jingle('good'); toast('📰', 'しんぶんに スタンプが ふえた！', `ver ${n.v}「${n.t}」　${st.length} / ${NEWS.length}`); } }
  if (st.length === NEWS.length && !save.got.newsBadge) later(1.6, () => { if (!save.got.newsBadge) { got('newsBadge', 'スタンプを ぜんぶ あつめたよ'); UI.confetti(140); checkAch(); } });
}

/* ================= おえかき はなび ================= */
let last = null, busy = 0;
function toPts(cv) {
  const N = cv.width, d = cv.getContext('2d').getImageData(0, 0, N, N).data, l = []; for (let y = 1; y < N; y += 3) for (let x = 1; x < N; x += 3) { const i = (y * N + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2]; if (Math.max(r, g, b) > 70) l.push([x / N * 2 - 1, 1 - y / N * 2, r / 255, g / 255, b / 255]); }
  for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, O.ART_MAX);
}
const COL = ['#ff4d4d', '#ff9a3c', '#ffe14d', '#59e06b', '#4db4ff', '#b06bff', '#ff7fc4', '#ffffff'], SMP = ['❤️', '⭐', '🚀', '🐱', '🦖', '🚅'];
function artPanel() {
  const F = getComputedStyle(document.body).fontFamily; let col = 'r', any = !!last, hue = 0;
  const c = UI.open(UI.card('おえかき はなび', `<p style="margin:0 0 8px">くろい 夜空に 絵を かくと、そのまま 花火に なるよ！</p><canvas class="art" width="480" height="480"></canvas><div class="row c" style="gap:8px"><button class="sw" data-c="r" style="background:conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)" aria-label="にじいろ"></button>${COL.map(x => `<button class="sw" data-c="${x}" style="background:${x}" aria-label="いろ"></button>`).join('')}</div><div class="row c" style="gap:6px">${SMP.map(s => `<button class="btn sm" data-s="${s}">${s}</button>`).join('')}<button class="btn sm" data-cr>🟩 クリーパー</button></div><div class="row" style="flex-wrap:nowrap"><input class="txt" maxlength="8" placeholder="もじや 数字（2078 など）" aria-label="花火に する もじ" enterkeyhint="done"><button class="btn b" data-t style="flex:none">いれる</button></div><div class="row c" style="margin:0"><button class="btn" data-x>ぜんぶ けす</button><button class="btn p" data-go>うちあげる！</button></div>`), { w: 600 });
  const cv = $('canvas', c), g = cv.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; const clear = () => { g.fillStyle = '#05060f'; g.fillRect(0, 0, 480, 480); any = false; }; clear(); if (last) { g.drawImage(last, 0, 0); any = true; }
  const ink = () => col === 'r' ? `hsl(${hue = (hue + 5) % 360} 100% 62%)` : col, sel = () => $$('.sw', c).forEach(b => b.classList.toggle('on', b.dataset.c === col)); sel(); const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 480, (e.clientY - r.top) / r.height * 480]; }; let q = null;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } q = pt(e); any = true; g.fillStyle = ink(); g.beginPath(); g.arc(...q, 8, 0, 7); g.fill(); }); cv.addEventListener('pointermove', e => { if (!q) return; const p = pt(e); g.strokeStyle = ink(); g.lineWidth = 16; g.beginPath(); g.moveTo(...q); g.lineTo(...p); g.stroke(); q = p; if (Math.random() < .12) chirp(pick([0, 4, 7, 12, 16]), .1); }); for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => q = null);
  on(c, '[data-c]', b => { col = b.dataset.c; sel(); sfx('pop', { v: .5 }); }); on(c, '[data-x]', () => { clear(); sfx('paper'); }); on(c, '[data-s]', b => { clear(); any = true; g.font = '360px sans-serif'; g.fillStyle = '#fff'; g.fillText(b.dataset.s, 240, 256); sfx('pop'); });
  on(c, '[data-cr]', () => { clear(); any = true; const o = document.createElement('canvas'); o.width = o.height = 320; I.drawFace(o.getContext('2d'), 320, 320, 0, '#5ee06a'); g.drawImage(o, 80, 80); sfx('squeak'); });
  const inT = () => { const i = $('.txt', c), s = i.value.trim(); if (!s) return false; clear(); any = true; let z = 300; g.font = `800 ${z}px ${F}`; z = Math.min(300, z * 440 / g.measureText(s).width); g.font = `800 ${z}px ${F}`; if (col === 'r') { const l = g.createLinearGradient(30, 0, 450, 0);['#ff5a5a', '#ffb13c', '#fff04d', '#5ee06a', '#4db4ff', '#c07bff'].forEach((x, k) => l.addColorStop(k / 5, x)); g.fillStyle = l; } else g.fillStyle = col; g.fillText(s, 240, 244); i.value = ''; i.blur(); sfx('pop'); return true; };
  on(c, '[data-t]', inT); $('.txt', c).addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) inT(); });
  on(c, '[data-go]', () => { inT(); if (!any) { jingle('bad'); return toast('🖍️', 'まだ まっくらだよ', 'すきな 絵を かいてね'); } last = document.createElement('canvas'); last.width = last.height = 480; last.getContext('2d').drawImage(cv, 0, 0); UI.close(); launchView(toPts(last)); });
}
async function launchView(pts) {
  if (busy || S.view) return; busy = 1; S.view = 1; $('#hud').classList.add('off'); if (O.sun.alt > -7) { api.jump({ min: 1230 }); toast('🌙', 'はなびの ために 夜に したよ', '', { ms: 2200 }); } if (O.weather !== 'clear') O.setWeather('clear'); const bk = await camTo(-.9, 1.2, .14, .03, .2, 1.1, 58); S.look = { y: 0, p: 0 };
  const shot = async () => { UI.winOff(); sfx('slideUp', { v: .7, rate: .7 }); await O.artFire(pts); for (let i = 0; i < 9; i++) chirp(pick([12, 16, 19, 24, 28]), .2, i * .09); count('fw'); if (secretOn('fwArt')) say('hanabi', 1); O.firework({ x: -72, y: 14 }); O.firework({ x: 58, y: 14 }); later(2.2, bar); };
  const bar = () => UI.winbar('<div><button class="btn p" data-a>もう いっぱつ！</button><button class="btn b" data-n>かきなおす</button><button class="btn" data-o>おわる</button></div>', async b => { if (b.dataset.a !== undefined) return shot(); UI.winOff(); S.look = null; await bk(); $('#hud').classList.remove('off'); S.view = 0; busy = 0; if (b.dataset.n !== undefined) artPanel(); }); await shot();
}
api.fwArt = artPanel;

/* ================= タイムカプセル（ほんとうの 日づけで ひらく） ================= */
const WHEN = [['あした', d => d.setDate(d.getDate() + 1)], ['1しゅうかんご', d => d.setDate(d.getDate() + 7)], ['1か月ご', d => d.setMonth(d.getMonth() + 1)], ['つぎの お正月', d => d.setFullYear(d.getFullYear() + 1, 0, 1)], ['1年ご', d => d.setFullYear(d.getFullYear() + 1)]];
const ymd = t => { const d = new Date(t); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; }, found = () => UI.total().reduce((a, [x]) => a + x, 0), ready = () => save.caps.filter(k => !k.done && Date.now() >= k.open);
const left = t => { const d = Math.ceil((t - Date.now()) / 864e5); return d <= 1 ? 'もうすぐ！' : `あと ${d}日`; };
function capPanel() {
  let wi = 0; const due = w => { const d = new Date(); d.setHours(0, 0, 0, 0); WHEN[w][1](d); return d.getTime(); }, full = save.caps.length >= 30;
  const li = save.caps.map((k, i) => [k, i]).sort((a, b) => a[0].open - b[0].open).map(([k, i]) => { const r = !k.done && Date.now() >= k.open; return `<button class="cp ${r ? 'r' : ''}" data-i="${i}" ${k.done || r ? '' : 'disabled'}><b>${k.done ? '💌' : r ? '🎁' : '🔒'}</b><span>${ymd(k.at)}の じぶんから<small>${k.done ? 'もう あけた（タップで よむ）' : r ? 'あけられるよ！ タップ！' : `${ymd(k.open)}に ひらく　${left(k.open)}`}</small></span></button>`; }).join('');
  const c = UI.open(UI.card('タイムカプセル', `<p>みらいの じぶんへ てがみを 入れよう。その日が くるまで あけられないよ！</p>${full ? '<p class="sub">カプセルが いっぱいだよ。</p>' : `<textarea class="txtarea" maxlength="200" placeholder="みらいの ぼくへ…（すきなもの、できるように なりたいこと、しつもん など）" aria-label="てがみ"></textarea><p class="sub" style="margin:8px 0 6px">いつ あける？（ほんとうの カレンダーの 日）</p><div class="row" style="gap:8px">${WHEN.map(([l], i) => `<button class="btn sm" data-w="${i}">${l}</button>`).join('')}</div><p id="cwhen" style="margin:0 0 10px"></p><div class="row c"><button class="btn p" data-go>カプセルに 入れる</button></div>`}${li ? `<h2 style="font-size:20px;margin:6px 0 8px">はいっている てがみ</h2><div class="cps">${li}</div>` : ''}<p class="sub" style="margin:10px 0 0">てがみは この iPad・パソコンの 中だけに しまわれるよ。</p>`), { w: 640 });
  const draw = () => { $$('[data-w]', c).forEach(b => b.classList.toggle('on', +b.dataset.w === wi)); const p = $('#cwhen', c); if (p) p.textContent = `🗓️ ${ymd(due(wi))}に ひらくよ`; }; draw(); on(c, '[data-w]', b => { wi = +b.dataset.w; sfx('swS'); draw(); }); const ta = $('textarea', c); if (ta) ta.addEventListener('keydown', e => e.stopPropagation());
  on(c, '[data-go]', () => { const t = ta.value.trim(); if (!t) { jingle('bad'); ta.focus(); return; } save.caps.push({ t, at: Date.now(), open: due(wi), n: found() }); store(); UI.close(); sfx('putm', { pos: wp(cap) }); sparkle(wp(cap).add(V3(0, .4, 0)), 30); glyphs(wp(cap).add(V3(0, .45, 0)), 12, '✉★✦', { sp: .4, vy: 1, s: .09, life: 1.5 }); jingle('secret'); tween(.5, k => { cap.scale.y = 1 - Math.sin(k * Math.PI) * .18; }); toast('⏳', 'タイムカプセルに 入れたよ！', `${ymd(due(wi))}に あけられるよ`, { gold: 1 }); secretOn('capsule'); });
  on(c, '[data-i]', b => openCap(save.caps[+b.dataset.i]));
}
function openCap(k) {
  const first = !k.done; k.done = 1; store(); const days = Math.max(0, Math.round((new Date().setHours(0, 0, 0, 0) - new Date(k.at).setHours(0, 0, 0, 0)) / 864e5)), n = found();
  UI.open(UI.card(`${days}日まえの じぶんから`, `<div class="bk" style="min-height:0"><p class="sub">${ymd(k.at)}</p><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(k.t)}</p></div><p class="nhow">📖 ずかん：そのとき ${k.n}こ → いま <b>${n}こ</b>${n > k.n ? `（${n - k.n}こ ふえた！）` : ''}</p>`), { w: 560 }); if (first) { jingle('magic'); UI.confetti(120); later(1.2, () => toast('💌', 'タイムカプセルが ひらいた！', 'おへんじを また カプセルに 入れてみよう', { gold: 1 })); }
}

/* ================= とうろくと まいフレーム ================= */
export function setup() {
  badge.visible = save.set.news !== NOW.v;
  reg('news', paper, { name: 'かべしんぶん', useL: 'よむ', box: [.92, 1.2, .05, 0, 0, .02], use: api.news });
  reg('capsule', cap, { name: 'タイムカプセル', get useL() { return ready().length ? '🎁 あける！' : 'てがみ'; }, pad: .05, use() { const r = ready(); r.length ? openCap(r[0]) : capPanel(); } });
  reg('fwTube', tube, { name: 'おえかき はなび', useL: '絵を かく', pad: .05, use: artPanel });
}
/** あそびはじめの お知らせ */
export function hello() {
  if (!save.own.stamps) syncStamps(true); if (save.set.news !== NOW.v && save.visits > 1) later(7, () => { jingle('get'); toast('📰', `ver ${NOW.v} に なったよ！`, '左の かべの「かべしんぶん」を 見てね', { ms: 5200 }); });
}
let tk = 3, rd = 0;
export function tick(dt, t) {
  if (badge.visible) { const s = 1 + Math.sin(t * 4) * .09; badge.scale.set(s, s, 1); badge.rotation.z = Math.sin(t * 2.2) * .14; }
  capLamp.visible = rd ? t * 3 % 1 < .6 : true; if ((tk -= dt) > 0) return; tk = 3; const n = ready().length; capLamp.material.color.set(n ? 0xff4d74 : 0x59ff9e); if (UI.isOpen() || S.view || P.lock) return; if (n && n !== rd) { jingle('get'); toast('🎁', 'タイムカプセルが あけられるよ！', 'たからものだなの となりを 見てね', { gold: 1, ms: 5200 }); } rd = n; if (!S.busy) syncStamps();
}
