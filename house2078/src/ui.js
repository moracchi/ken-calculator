// がめん（カード・ボタン・お知らせ）
import { save, store, wipe, clamp, rnd, pick, shuffle, count, flush } from './core.js';
import { sfx, jingle, applyVol, chirp, say } from './audio.js';
import * as K from './calc.js'; import * as DT from './data.js';
import { drawTable } from './items.js'; import { P, H, inp } from './act.js';
export const $ = (s, r = document) => r.querySelector(s); export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
export const api = {};                                   // game.js が中身を入れる
/* ---- お知らせ ---- */
export function toast(ic, t, sub = '', o = {}) { const e = el(`<div class="toast ${o.gold ? 'gold' : ''}"><b>${ic}</b><span>${t}<small>${sub}</small></span></div>`); if (!sub) e.querySelector('small').remove(); const T = $('#toasts'); while (T.children.length > 2) T.firstChild.remove(); T.append(e); setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 300); }, o.ms || 3400); }
export function big(t, small) { const b = $('#big'); b.innerHTML = ''; b.append(el(`<span class="${small ? 's' : ''}">${t}</span>`)); const e = b.firstChild; setTimeout(() => e.remove(), small ? 2600 : 900); }
export function fx(cls, ms, html = '') { const e = el(`<div class="${cls}">${html}</div>`); $('#fx').append(e); setTimeout(() => e.remove(), ms); }
export function confetti(n = 70) { for (let i = 0; i < n; i++) { const e = document.createElement('i'), d = rnd(2.2, 4.4); e.style.cssText = `left:${rnd(100)}%;background:hsl(${rnd(360)} 90% 60%);--dx:${rnd(-120, 120)}px;--r:${rnd(-900, 900)}deg;animation-duration:${d}s;animation-delay:${rnd(.7)}s;border-radius:${i % 3 ? 2 : 9}px`; $('#fx').append(e); setTimeout(() => e.remove(), (d + .8) * 1000); } }
/* ---- カードの開け閉め ---- */
let closeF = null, keyF = null, openAt = 0; const Mo = $('#modal');
export function open(html, o = {}) { if (closeF) { const f = closeF; closeF = null; f(true); } Mo.innerHTML = ''; const c = el(html); if (o.w) c.style.setProperty('--w', o.w + 'px'); Mo.append(c); Mo.classList.remove('off'); openAt = performance.now(); P.ui = true; inp.k = {}; inp.jx = inp.jy = 0; if (document.pointerLockElement) document.exitPointerLock(); closeF = o.close || (() => { }); keyF = o.key || null; c.addEventListener('click', e => { if (e.target.closest('.x')) close(); }); return c; }
export function close() { if (Mo.classList.contains('off')) return; Mo.classList.add('off'); Mo.innerHTML = ''; P.ui = false; keyF = null; const f = closeF; closeF = null; sfx('pop', { v: .5 }); f && f(); }
Mo.addEventListener('pointerdown', e => { if (e.target === Mo) { e.preventDefault(); setTimeout(close, 0); } });
/* 開いた しゅんかんの タップが、下のボタンまで押してしまうのを防ぐ */
for (const q of ['#modal', '#winbar']) $(q).addEventListener('click', e => { if (e.isTrusted && performance.now() - openAt < 320) { e.stopPropagation(); e.preventDefault(); } }, true);
export const isOpen = () => !Mo.classList.contains('off');
addEventListener('keydown', e => { if (!isOpen()) return; if (e.key === 'Escape') { close(); e.preventDefault(); } else if (keyF && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') keyF(e); });
export const card = (title, body, tabs = '') => `<section class="card" role="dialog"><header><h2>${title}</h2><button class="x" aria-label="とじる">✕</button></header>${tabs}<div class="body">${body}</div></section>`;
const on = (r, s, f) => r.addEventListener('click', e => { const b = e.target.closest(s); if (b && r.contains(b)) f(b, e); });
/* ---- 九九ひょう ---- */
export function table(a, b, title) {
  let h = `<table class="tbl"><tr><th>×</th>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(c => `<th>${c}</th>`).join('')}</tr>`; for (let r = a; r <= b; r++) h += `<tr data-r="${r}"><th>${r}</th>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(c => `<td data-c="${c}">${r * c}</td>`).join('')}</tr>`; const rec = d => save.quiz['d' + d] ? `<small>★ ${save.quiz['d' + d].t.toFixed(1)}びょう</small>` : '<small>まだ</small>';
  const c = open(card(title, `${h}</table><p class="sub" style="text-align:center;margin:10px 0">マスを タップすると、しきが 見えるよ</p><p style="text-align:center;font-size:30px;margin:0 0 10px;min-height:1.3em" id="eq"></p><h2 style="font-size:20px;margin:0 0 8px">クイズに ちょうせん</h2><div class="row">${Array.from({ length: b - a + 1 }, (_, i) => `<button class="btn" data-q="d${a + i}">${a + i}のだん${rec(a + i)}</button>`).join('')}<button class="btn b" data-q="${a > 9 ? 'mixB' : 'mixA'}">まぜまぜ 10もん</button></div>`), { w: 820 });
  on(c, 'td', td => { const r = +td.parentNode.dataset.r, q = +td.dataset.c; $$('.h,.v', c).forEach(x => x.classList.remove('h', 'v')); td.classList.add('v'); $('#eq', c).textContent = `${r} × ${q} ＝ ${r * q}`; chirp([0, 2, 4, 5, 7, 9, 11, 12, 14][q - 1]); }); on(c, '[data-q]', b => quiz(b.dataset.q));
}
/* ---- クイズ ---- */
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const QUIZ = { mixA: ['九九 まぜまぜ', () => { const a = ri(2, 9), b = ri(2, 9); return [`${a} × ${b}`, a * b]; }], mixB: ['10〜18のだん まぜまぜ', () => { const a = ri(10, 18), b = ri(2, 9); return [`${a} × ${b}`, a * b]; }], div: ['わり算', () => { const a = ri(2, 12), b = ri(2, 12); return [`${a * b} ÷ ${a}`, b]; }], two: ['2けた × 2けた', () => { const a = ri(11, 25), b = ri(11, 25); return [`${a} × ${b}`, a * b]; }], sq: ['おなじ数の かけ算', () => { const a = ri(11, 32); return [`${a}²`, a * a]; }], root: ['ルート', () => { const a = ri(2, 30); return [`√${a * a}`, a]; }], pow: ['るいじょう', () => { const [a, m] = pick([[2, 12], [3, 7], [5, 5], [4, 6], [6, 4], [7, 4], [10, 6]]), n = ri(2, m); return [`${a}${K.sup(n)}`, a ** n]; }] };
export function quiz(id) {
  const dan = id[0] === 'd' && /^d\d+$/.test(id) ? +id.slice(1) : 0, name = dan ? `${dan}のだん` : QUIZ[id][0]; let qs = []; if (dan) qs = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).map(c => [`${dan} × ${c}`, dan * c]); else { const seen = new Set(); for (let g = 0; qs.length < 10 && g < 300; g++) { const q = QUIZ[id][1](); if (!seen.has(q[0]) || g > 200) { seen.add(q[0]); qs.push(q); } } }
  let i = 0, ok = 0, v = '', t0 = performance.now(), busy = false; const miss = []; const c = open(card(name, `<div class="bar"><i style="width:0"></i></div><p class="sub" id="qn" style="margin:6px 0 0;text-align:center"></p><div class="q" id="q"></div><div class="pad">${[7, 8, 9, 4, 5, 6, 1, 2, 3, 'けす', 0, 'OK'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>`), { w: 520, key: e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('けす'); else if (e.key === 'Enter') press('OK'); } });
  const draw = cls => { $('#qn', c).textContent = `${i + 1} / ${qs.length} もん`; $('.bar i', c).style.width = i / qs.length * 100 + '%'; const q = $('#q', c); q.className = 'q ' + (cls || ''); q.innerHTML = `${qs[i][0]} ＝ <u>${v || '&nbsp;'}</u>`; }; const sec0 = () => (performance.now() - t0) / 1000;
  const judge = () => { if (!v || busy) return; busy = true; const good = +v === qs[i][1]; if (good) { ok++; draw('ok'); jingle('good'); } else { miss.push(`${qs[i][0]} ＝ ${qs[i][1]}`); draw('ng'); jingle('bad'); setTimeout(() => { if (c.isConnected) { v = String(qs[i][1]); draw('ok'); } }, 420); } setTimeout(() => { if (!c.isConnected) return; busy = false; v = ''; if (++i >= qs.length) end(); else draw(); }, good ? 330 : 1500); };
  const press = k => { if (busy || !c.isConnected) return; sfx('key'); if (k === 'けす') v = v.slice(0, -1); else if (k === 'OK') return judge(); else if (v.length < 8) v += k; draw(); if (v.length >= String(qs[i][1]).length && k !== 'けす') judge(); };
  $('.pad', c).addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (b) { e.preventDefault(); press(b.dataset.k); } }); draw();
  function end() { const t = sec0(), pf = ok === qs.length, old = save.quiz[id], best = pf && (!old || t < old.t); count('quiz'); save.quizLog = [[name, ok, qs.length, +t.toFixed(1)], ...(save.quizLog || [])].slice(0, 20); if (best) save.quiz[id] = { t: +t.toFixed(1) }; store(); if (pf) count('perfect'); const again = () => quiz(id);
    const m = open(card(pf ? 'ぜんもん せいかい！' : 'けっか', `<p style="font-size:44px;text-align:center;line-height:1.3;margin:4px 0">${ok} <span style="font-size:24px">/ ${qs.length} もん せいかい</span></p><p style="text-align:center;font-size:24px">${t.toFixed(1)} びょう${best ? ' <span style="color:var(--red)">しんきろく！</span>' : old ? `<br><span class="sub">さいこう ${save.quiz[id].t} びょう</span>` : ''}</p>${miss.length ? `<p class="sub" style="text-align:center">おぼえよう：${miss.join('　')}</p>` : ''}<div class="row c"><button class="btn p" data-a>もういちど</button><button class="btn" data-l>ほかの もんだい</button></div>`), { w: 520 }); on(m, '[data-a]', again); on(m, '[data-l]', () => quizMenu()); api.quizEnd(pf, best, ok / qs.length); }
}
export function quizMenu() { const it = ([id, n]) => `<button class="btn" data-q="${id}">${n}<small>${save.quiz[id] ? '★ ' + save.quiz[id].t + 'びょう' : 'まだ'}</small></button>`; const c = open(card('クイズの本', `<p>すきな もんだいを えらんでね</p><div class="row">${Object.entries(QUIZ).map(([k, v]) => it([k, v[0]])).join('')}</div><p class="sub" style="margin-bottom:6px">だんの れんしゅう</p><div class="row">${Array.from({ length: 18 }, (_, i) => it(['d' + (i + 1), i + 1 + 'のだん'])).join('')}</div>`), { w: 760 }); on(c, '[data-q]', b => quiz(b.dataset.q)); }
/* ---- 電卓 ---- */
const SK = [['くろい 電卓', '#26272c', '#f1eee6', '#26272c'], ['ドレミ電卓', '#ec84a8', '#fff', '#9c2f57'], ['ロボ電卓', '#2d62b8', '#ffe99a', '#1b3d78'], ['スケルトン電卓', '#5d7f86', '#c9f2e2', '#24484f'], ['金の 電卓', '#c8921a', '#fff6d0', '#6b4400']]; let cs = '', ans = null, cr = '0', done = false;
export function calcPad(sk = 0, onVal) {
  const [n, a, b, t] = SK[sk]; const KS = [['√', 'f'], ['x²', 'f'], ['xʸ', 'f'], ['n!', 'f'], ['π', 'f'], '7', '8', '9', ['⌫', 'o'], ['AC', 'o'], '4', '5', '6', ['×', 'o'], ['÷', 'o'], '1', '2', '3', ['+', 'o'], ['−', 'o'], '0', '.', ['( )', 'f'], ['Ans', 'f'], ['=', 'eq']]; let ap = false;
  const c = open(`<section class="calc" role="dialog" style="--body:${a};--key:${b};--kt:${t}"><header><span>${n}</span><button class="x" aria-label="とじる">✕</button></header><div class="lcd"><div class="e"></div><div class="r"></div></div><div class="sec"></div><div class="ks">${KS.map(k => { const [l, cl] = [].concat(k); return `<button class="${cl || ''}" data-k="${l}">${l}</button>`; }).join('')}</div></section>`, { key: e => { const m = { '*': '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫', '^': 'xʸ', '(': '( )', ')': '( )', '!': 'n!', c: 'AC', p: 'π', r: '√' }[e.key] || e.key; const bt = $$('.ks button', c).find(b => b.dataset.k === m); if (bt) { bt.classList.add('dn'); setTimeout(() => bt.classList.remove('dn'), 90); press(m); e.preventDefault(); } } });
  const E = $('.e', c), Rr = $('.r', c), S = $('.sec', c); const draw = () => { E.textContent = done ? cs.replace(/\^(\d+)/g, (_, d) => K.sup(d)).replace(/A/g, 'Ans').replace(/-/g, '−') + ' ＝' : ''; const s = done ? cr : (cs.replace(/\^(\d+)/g, (_, d) => K.sup(d)).replace(/A/g, 'Ans').replace(/-/g, '−') || '0'); Rr.textContent = s; Rr.className = 'r' + (s.length > 110 ? ' l' : s.length > 36 ? ' m' : ''); Rr.scrollTop = 9e3; if (done) Rr.scrollTop = 0; }; draw(); S.textContent = done ? K.secretOf(ans) : '数の ひみつも わかるよ';
  function press(k) {
    const d = '0123456789'.indexOf(k); if (sk === 1) { d >= 0 ? chirp([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][d]) : sfx('key'); } else if (sk === 2) sfx('robo', { rate: 1 + d * .06, v: .5 }); else sfx('key', { rate: rnd(.96, 1.05) });
    if (k === 'AC') { cs = ''; done = false; S.textContent = ''; return draw(); } if (k === '⌫') { if (done) { done = false; } else cs = cs.slice(0, -1); return draw(); }
    if (k === '=') { if (!cs) return; try { ans = K.evaluate(cs, ans); cr = K.show(ans); done = true; S.textContent = K.secretOf(ans); sfx('key2'); onVal(ans, cr, sk); } catch (e) { done = false; S.textContent = e.message; jingle('bad'); } return draw(); }
    const opk = { '+': '+', '−': '-', '×': '×', '÷': '÷', 'xʸ': '^', 'x²': '²', 'n!': '!' }[k]; if (done) { cs = opk ? 'A' : ''; done = false; } if (opk) { if (!cs && k !== '−') cs = '0'; if (/[+\-×÷^]$/.test(cs) && !/[²!]/.test(opk)) cs = cs.slice(0, -1); cs += opk; } else if (k === '( )') { const o = (cs.match(/\(/g) || []).length, z = (cs.match(/\)/g) || []).length; cs += o > z && /[\d)πA²!.]$/.test(cs) ? ')' : '('; } else if (k === 'Ans') cs += 'A'; else if (k === '.') { if (!/\d*\.\d*$/.test(cs.split(/[^\d.]/).pop() || '')) cs += /\d$/.test(cs) ? '.' : '0.'; } else cs += k; if (cs.length > 160) cs = cs.slice(0, 160); draw();
  }
  $('.ks', c).addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); b.classList.add('dn'); press(b.dataset.k); } }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('.ks', c).addEventListener(ev, () => $$('.dn', c).forEach(b => b.classList.remove('dn')));
}
/* ---- くりかえし押せる ▲▼ ---- */
function rep(c, sel, f) { let h = 0; const stop = () => { clearTimeout(h); h = 0; }; c.addEventListener('pointerdown', e => { const b = e.target.closest(sel); if (!b) return; e.preventDefault(); let d = 420; const go = () => { f(b); sfx('dial'); h = setTimeout(go, d); d = Math.max(55, d * .8); }; go(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(ev, stop); }
const step = (k, l, cl = '') => `<div class="st ${cl}"><button data-s="${k}" data-d="1" aria-label="${l}を ふやす">▲</button><output id="o_${k}"></output><button data-s="${k}" data-d="-1" aria-label="${l}を へらす">▼</button><span>${l}</span></div>`;
/* ---- デジタル時計 ---- */
export const SPEED = [[0, 'とめる'], [1, 'ふつう'], [60, 'はやい'], [600, 'もっと'], [3600, 'びゅーん']];
export function clockPanel(T) {
  const PR = [['あさ', 7, 0], ['ひる', 12, 0], ['ゆうがた', 17, 0], ['よる', 20, 0], ['24:00', 24, 0]], DP = [['せつぶん', 2, 3, 9], ['円周率の日', 3, 14, 15], ['こどもの日', 5, 5, 11], ['たなばた', 7, 7, 21], ['花火の夏', 8, 10, 19], ['ハロウィン', 10, 31, 18], ['クリスマス', 12, 24, 21], ['おおみそか', 12, 31, 23.996]];
  const c = open(card('デジタル時計', `<div class="steps">${step('y', '年', 'y') + step('m', '月') + step('d', '日') + step('h', '時') + step('n', '分')}</div><p class="sub" style="margin:0 0 6px">じかんの すすみかた</p><div class="row" id="sp">${SPEED.map(([v, l]) => `<button class="btn" data-v="${v}">${l}</button>`).join('')}</div><p class="sub" style="margin:0 0 6px">じかんを えらぶ</p><div class="row">${PR.map(([l, h, m]) => `<button class="btn" data-h="${h}" data-m="${m}">${l}</button>`).join('')}</div><p class="sub" style="margin:0 0 6px">とくべつな日</p><div class="row">${DP.map(([l, m, d, h]) => `<button class="btn b" data-dm="${m}" data-dd="${d}" data-dh="${h}">${l}</button>`).join('')}</div><div class="row c" style="margin:4px 0 0"><button class="btn" data-back>2078年12月12日 24:00 に もどす</button></div>`), { w: 720, close: () => api.timeSet(true) });
  const draw = () => { const mi = Math.floor(T.min); $('#o_y', c).textContent = T.y; $('#o_m', c).textContent = T.m; $('#o_d', c).textContent = T.d; $('#o_h', c).textContent = Math.floor(mi / 60); $('#o_n', c).textContent = String(mi % 60).padStart(2, '0'); $$('#sp button', c).forEach(b => b.classList.toggle('on', +b.dataset.v === T.speed)); }; draw(); c.addEventListener('tickui', draw); c.id = 'clk';
  rep(c, '[data-s]', b => { const d = +b.dataset.d, k = b.dataset.s; if (k === 'y') T.y = clamp(T.y + d, 1, 9999); else if (k === 'm') { T.m = (T.m + d + 11) % 12 + 1; } else if (k === 'd') { const n = api.dim(T.y, T.m); T.d = (T.d + d + n - 1) % n + 1; } else { let m = Math.floor(T.min); if (k === 'h') m = m === 1440 ? (d > 0 ? 60 : 1380) : m + d * 60; else m += d; if (m > 1440) m -= 1440; if (m <= 0) m += 1440; T.min = m; } T.d = Math.min(T.d, api.dim(T.y, T.m)); api.timeSet(); draw(); });
  on(c, '#sp button', b => { T.speed = +b.dataset.v; sfx('swS'); draw(); }); on(c, '[data-h]', b => { api.jump({ min: +b.dataset.h * 60 }); draw(); }); on(c, '[data-dm]', b => { api.jump({ m: +b.dataset.dm, d: +b.dataset.dd, min: +b.dataset.dh * 60 }); if (T.speed > 60 || !T.speed) T.speed = 1; close(); }); on(c, '[data-back]', () => { api.jump({ y: 2078, m: 12, d: 12, min: 1440 }); T.speed = 1; draw(); });
}
export function alarmPanel(T) { const a = save.alarm; const c = open(card('目ざまし時計', `<p>ベルが なる じかんを きめてね</p><div class="steps">${step('h', '時') + step('n', '分')}</div><div class="row c"><button class="btn" data-o></button><button class="btn b" data-one>1ぷんごに ならす</button><button class="btn b" data-now>いま ならす</button></div>`), { w: 480 }); const draw = () => { $('#o_h', c).textContent = a.h; $('#o_n', c).textContent = String(a.m).padStart(2, '0'); const b = $('[data-o]', c); b.textContent = a.on ? 'アラーム ON' : 'アラーム OFF'; b.classList.toggle('on', a.on); api.alarmSet(); store(); }; draw(); rep(c, '[data-s]', b => { const d = +b.dataset.d; if (b.dataset.s === 'h') a.h = (a.h + d + 24) % 24; else a.m = (a.m + d + 60) % 60; a.on = true; draw(); }); on(c, '[data-o]', () => { a.on = !a.on; sfx('swS'); draw(); }); on(c, '[data-one]', () => { const m = (Math.floor(T.min) + 1) % 1440; a.h = m / 60 | 0; a.m = m % 60; a.on = true; draw(); close(); toast('⏰', 'もうすぐ なるよ'); }); on(c, '[data-now]', () => { close(); api.ring(); }); }
/* ---- えらぶカード ---- */
export function choose(title, list, f, o = {}) { const c = open(card(title, `${o.top || ''}<div class="grid" style="--m:${o.m || 110}px">${list.map((x, i) => `<button class="cell ${x.on ? 'on' : ''} ${x.no ? 'no' : ''}" data-i="${i}">${x.sw !== undefined ? `<b style="height:44px;border-radius:9px;margin:0 6px 6px;background:${x.sw}"></b>` : `<b>${x.no ? '？' : x.ic}</b>`}${x.no ? 'まだ' : x.n}</button>`).join('')}</div>${o.bot || ''}`), { w: o.w || 640 }); on(c, '[data-i]', b => { const x = list[+b.dataset.i]; if (x.no) return jingle('bad'); f(x, c, b); }); return c; }
/* ---- 本 ---- */
export function mathBook(p = 0) { const [t, a, z] = DT.MATH[p]; const c = open(card('さんすうの本', `<div class="bk"><h3>${t}</h3><p>${a}</p><div class="z">${z}</div></div><div class="row c"><button class="btn" data-p="-1">◀ まえ</button><span>${p + 1} / ${DT.MATH.length}</span><button class="btn" data-p="1">つぎ ▶</button></div>`), { w: 600, key: e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); } }); const go = d => { sfx('page'); mathBook((p + d + DT.MATH.length) % DT.MATH.length); }; on(c, '[data-p]', b => go(+b.dataset.p)); }
export function piCard() { open(card('円しゅうりつ（π）', `<div class="bk"><p>えんしゅうりつは ずーっと つづく ふしぎな 数だよ！</p><div class="z" style="font-size:21px;letter-spacing:.06em;word-break:break-all;text-align:left"><b>3.</b>1415926535 8979323846<br>2643383279 5028841971<br>6939937510 5820974944<br>5923078164 0628620899<br>8628034825 3421170679…</div></div>`), { w: 580 }); }
export function secretBook() { open(card('ひみつの本', `<p>この家には、ひみつが いっぱい。<br>だれにも ないしょだよ。</p><div class="bk" style="font-size:18px">${Object.entries(DT.SECRETS).map(([k, [n, h]]) => `<p style="margin:0 0 6px">${save.secret[k] ? '★' : '☆'} ${h}${save.secret[k] ? `<span class="sub">　…${n}</span>` : ''}</p>`).join('')}<p class="sub">12月12日の 12時12分にも、なにかが おきる…</p></div>`), { w: 640 }); }
export function letter() { open(card('パパからの 手紙', `<div class="bk"><p>けんちゃんへ</p><p>この金庫を あけられたんだね。さすが！<br>けんちゃんの かいた 家は、せかいで いちばん たのしい 家です。</p><p>いっしょに 入れた「おえかきメガネ」を もって、うしろの かべの 絵に さわってごらん。</p><p style="text-align:right">パパより</p></div>`), { w: 560 }); }
export function picture(can) { const c = open(card('けんちゃんハウス', `<img src="img/drawing.webp?v=2" alt="けんちゃんの絵" style="width:100%;display:block;border-radius:6px"><p style="text-align:center;margin:12px 0 0">${can ? '<button class="btn p" data-g>メガネを かけて 絵の 世界へ</button>' : 'きみは いま、この絵の 中に いるよ'}</p>`), { w: 860 }); on(c, '[data-g]', () => { close(); api.doodle(); }); }
/* ---- 金庫 ---- */
export function safePad() { const v = [0, 0, 0]; const c = open(card('金庫', `<p>3つの 数字を あわせてね</p><div class="steps">${step(0, '') + step(1, '') + step(2, '')}</div><div class="row c"><button class="btn p" data-o>あける</button></div><p class="sub" style="text-align:center;margin:0">ヒントは 12月の カレンダー</p>`), { w: 420, key: e => { if (e.key === 'Enter') tr(); } }); const draw = () => v.forEach((x, i) => $('#o_' + i, c).textContent = x); draw(); rep(c, '[data-s]', b => { const i = +b.dataset.s; v[i] = (v[i] + +b.dataset.d + 10) % 10; draw(); }); const tr = () => { if (v.join('') === '144') { close(); api.safeOpen(); } else { jingle('bad'); c.animate([{ transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'none' }], 180); } }; on(c, '[data-o]', tr); }
/* ---- コピー機 ---- */
const STAMP = ['⭐', '❤️', '🚀', '🐱', '🌈', '🗼', '🍙', '🦖', '💯', '👑', '😆', '🚃'];
export function copyPanel(print, FONT) {
  let col = '#cf3222', bg = '#ffffff', st = null, w = 9, any = false; const c = open(card('コピー機', `<canvas class="pv" width="640" height="480"></canvas><div class="row c" style="gap:8px">${['#33241a', '#cf3222', '#2a5fa8', '#3a9a48', '#f2b81f', '#e86a9b'].map(x => `<button class="sw" data-c="${x}" style="background:${x}" aria-label="いろ"></button>`).join('')}<button class="btn" data-w>ふとさ</button><button class="btn" data-bg>紙の いろ</button><button class="btn" data-x>ぜんぶ けす</button></div><div class="row" style="flex-wrap:nowrap"><input class="txt" maxlength="40" placeholder="もじや 数字を いれてね" aria-label="いんさつする もじ" enterkeyhint="done"><button class="btn b" data-t style="flex:none">いれる</button></div><div class="row c" style="gap:4px">${STAMP.map(s => `<button class="btn" data-st="${s}" style="padding:4px 10px;font-size:25px;min-height:48px">${s}</button>`).join('')}</div><div class="row c" style="margin:0"><button class="btn" data-d>けんちゃんの 絵</button><button class="btn p" data-p>コピー！</button></div>`), { w: 680 });
  const cv = $('canvas', c), g = cv.getContext('2d'); g.lineCap = g.lineJoin = 'round'; const clear = () => { g.fillStyle = bg; g.fillRect(0, 0, 640, 480); any = false; }; clear(); const sel = () => $$('.sw', c).forEach(b => b.classList.toggle('on', b.dataset.c === col)); sel();
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 640, (e.clientY - r.top) / r.height * 480]; }; let last = null; cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } const p = pt(e); any = true; if (st) { g.font = '96px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(st, ...p); sfx('pop'); return; } last = p; g.fillStyle = col; g.beginPath(); g.arc(...p, w / 2, 0, 7); g.fill(); }); cv.addEventListener('pointermove', e => { if (!last) return; const p = pt(e); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; }); for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => last = null);
  const ss = s => { st = s; $$('[data-st]', c).forEach(b => b.classList.toggle('on', b.dataset.st === s)); }; on(c, '[data-c]', b => { col = b.dataset.c; ss(null); sel(); }); on(c, '[data-w]', () => { w = { 9: 22, 22: 4, 4: 9 }[w]; toast('✏️', { 9: 'ふつう', 22: 'ふとい', 4: 'ほそい' }[w], '', { ms: 900 }); }); on(c, '[data-bg]', () => { const L = ['#ffffff', '#fff3b0', '#ffd9e4', '#d3ecff', '#dcf5d3', '#26324a']; const o = any ? g.getImageData(0, 0, 640, 480) : null, old = bg; bg = L[(L.indexOf(bg) + 1) % L.length]; if (o) { const n = parseInt(old.slice(1), 16), m = parseInt(bg.slice(1), 16), d = o.data; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - (n >> 16)) + Math.abs(d[i + 1] - (n >> 8 & 255)) + Math.abs(d[i + 2] - (n & 255)) < 12) { d[i] = m >> 16; d[i + 1] = m >> 8 & 255; d[i + 2] = m & 255; } g.putImageData(o, 0, 0); } else clear(); }); on(c, '[data-x]', () => { clear(); sfx('paper'); }); on(c, '[data-st]', b => ss(st === b.dataset.st ? null : b.dataset.st));
  const inT = () => { const i = $('.txt', c), s = i.value.trim(); if (!s) return i.focus(); const L = s.length > 9 ? [s.slice(0, Math.ceil(s.length / 2)), s.slice(Math.ceil(s.length / 2))] : [s]; const z = Math.min(200, 590 / Math.max(...L.map(x => [...x].reduce((a, ch) => a + (ch < '\u0100' ? .6 : 1), 0)))); g.font = `800 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; L.forEach((x, k) => g.fillText(x, 320, 240 + (k - (L.length - 1) / 2) * z * 1.15, 610)); i.value = ''; i.blur(); any = true; sfx('pop'); }; on(c, '[data-t]', inT); $('.txt', c).addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) inT(); });
  on(c, '[data-d]', () => { close(); print('D'); }); on(c, '[data-p]', () => { if ($('.txt', c).value.trim()) inT(); const o = document.createElement('canvas'); o.width = 400; o.height = 300; o.getContext('2d').drawImage(cv, 0, 0, 400, 300); let u = o.toDataURL('image/webp', .75); if (!u.startsWith('data:image/webp')) u = o.toDataURL('image/jpeg', .78); close(); print(u); });
}
/* ---- ノートPC（ママへメール・じゅしん箱・2078リモコン・おとあそび） ---- */
const MAIL_THEMES = [
  { id: 'pink', ic: '🌸', n: 'ピンクハート' },
  { id: 'sky', ic: '⭐', n: 'そらいろ' },
  { id: 'tea', ic: '🫖', n: '日東こうちゃ' },
  { id: 'cyber', ic: '✨', n: '2078みらい' },
];
const MAIL_SUBS = ['ママ だいすき！', 'いま 274かいだよ！', 'きょうの おやつ なに？', 'おてつだい したよ！', '市川JCT みたよ！'];
const MAIL_PHRASES = ['ママ いつも ありがとう！', '日東こうちゃ のんだよ🫖', 'パパ ねてたよ💤', '階段で おりたよ🪜', 'はみがき ピカピカ🪥', '❤️', '⭐', '🌸', '🍰', '🚒', '✨'];
const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
let mailDraft = { theme: 'pink', sub: 'ママ だいすき！', body: '' };
export function pcPanel(opts, startTab = 0) {
  let tab = startTab, autoT = 0;
  const unread = (save.mails || []).filter(m => m.reply && m.unread).length;
  const TB = [
    '✉️ ママへメール',
    `📬 じゅしん箱${unread ? ` (${unread})` : ''}`,
    '🎛️ おへやリモコン',
    '🎹 おとあそび',
    '📖 ずかん',
  ];
  const render = () => {
    clearTimeout(autoT);
    if (tab === 4) { close(); book(0); return; }
    let h = '';
    if (tab === 0) {
      h = `<div class="m-to"><span>あてさき：<b>💐 ママ（mama@house2078.jp）</b></span><span class="sub">そうしんすると コピー機から プリントされるよ！</span></div>`
        + `<p class="sub" style="margin:0 0 6px">びんせん（かみの デザイン）</p>`
        + `<div class="row" style="gap:8px;margin-bottom:10px">${MAIL_THEMES.map(t => `<button class="btn ${mailDraft.theme === t.id ? 'on' : ''}" data-th="${t.id}" style="min-height:44px;padding:6px 12px;font-size:15px">${t.ic} ${t.n}</button>`).join('')}</div>`
        + `<p class="sub" style="margin:0 0 4px">けんめい（タイトル）</p>`
        + `<input class="txt" id="mSub" maxlength="28" value="${esc(mailDraft.sub)}" placeholder="ママ だいすき！">`
        + `<div class="m-chips">${MAIL_SUBS.map(s => `<button class="m-chip" data-sub="${esc(s)}">${s}</button>`).join('')}</div>`
        + `<p class="sub" style="margin:0 0 4px">ほんぶん（ママへの メッセージ）</p>`
        + `<textarea class="txtarea" id="mBody" maxlength="120" placeholder="ここに メッセージを かいてね（下のボタンで かんたんに いれられるよ）">${esc(mailDraft.body)}</textarea>`
        + `<div class="m-chips">${MAIL_PHRASES.map(s => `<button class="m-chip" data-add="${esc(s)}">${s}</button>`).join('')}</div>`
        + `<div class="row c" style="margin:4px 0 0"><button class="btn" data-clr>けす</button><button class="btn p" data-send>📤 ママへ そうしん！（コピー機から でるよ）</button></div>`;
    } else if (tab === 1) {
      const list = save.mails || [];
      if (opts.onReadInbox) opts.onReadInbox();
      if (!list.length) {
        h = `<div class="bk" style="text-align:center;padding:30px 10px"><p>まだ ママへの メールは ないよ。</p><p class="sub">「✉️ ママへメール」で おくってみよう！<br>コピー機から 紙が 出てきて、ママから おへんじも とどくよ💌</p><button class="btn p" data-go0>✉️ メールを かく</button></div>`;
      } else {
        h = list.map((m, idx) => {
          const isNew = m.unread ? '<span class="m-new">NEW</span>' : '';
          const replyHtml = m.reply
            ? `<div class="m-item mama"><div class="m-hd"><span>💐 ママからの おへんじ${isNew}</span><span>${esc(m.date)}</span></div><div class="m-sb">Re: ${esc(m.sub)}</div><div class="m-bd">${esc(m.reply)}</div><button class="btn b" data-pr="${idx}" data-kind="reply" style="min-height:42px;padding:6px 14px;font-size:15px">🖨️ おへんじを コピー機から だす</button></div>`
            : `<p class="sub" style="margin:-4px 0 12px 10px">⏳ ママが いま よんでるよ…</p>`;
          return `<div class="m-item"><div class="m-hd"><span>📤 けんちゃん → ママ</span><span>${esc(m.date)}</span></div><div class="m-sb">${esc(m.sub)}</div><div class="m-bd">${esc(m.body)}</div><button class="btn" data-pr="${idx}" data-kind="sent" style="min-height:42px;padding:6px 14px;font-size:15px">🖨️ もういちど コピー機から だす</button></div>${replyHtml}`;
        }).join('');
      }
    } else if (tab === 2) {
      h = `<p class="sub" style="margin:0 0 8px">けんとの ノートPCから 2078年のおへやを 遠隔そうさ！</p>`
        + `<div class="grid" style="--m:142px">`
        + `<button class="cell" data-rm="party"><b>🎉</b>パーティーモード！<small>にじいろ＋はなび</small></button>`
        + `<button class="cell" data-rm="robo"><b>🤖</b>そうじロボを よぶ<small>くるくるダンス！</small></button>`
        + `<button class="cell" data-rm="cat"><b>🐈‍⬛</b>まどの ねこ<small>おやつで よぶ！</small></button>`
        + `<button class="cell" data-rm="ufo"><b>🛸</b>UFOを よぶ<small>そらに とぶよ</small></button>`
        + `<button class="cell" data-rm="fw"><b>🎆</b>そらに はなび！<small>ドーンと 12れんぱつ</small></button>`
        + `<button class="cell" data-rm="planet"><b>🪐</b>プラネタリウム<small>ほしぞら てんじょう</small></button>`
        + `<button class="cell" data-rm="disco"><b>🪩</b>ミラーボール<small>きらきら ディスコ！</small></button>`
        + `<button class="cell" data-rm="train"><b>🚅</b>ミニ新幹線<small>そらを ぐるぐる！</small></button>`
        + `<button class="cell" data-rm="balloon"><b>🎈</b>ふうせん<small>わって ちょうジャンプ</small></button>`
        + `<button class="cell" data-rm="creDance"><b>🟩</b>クリーパー隊<small>みんなで ダンス！</small></button>`
        + `</div>`
        + `<p class="sub" style="margin:14px 0 6px">てんき リモコン</p>`
        + `<div class="row" style="margin-bottom:10px">${[['clear', '☀️ はれ'], ['rain', '🌧️ あめ'], ['snow', '❄️ ゆき'], ['thunder', '⛈️ かみなり']].map(([k, l]) => `<button class="btn" data-wt="${k}" style="min-height:46px;padding:6px 14px;font-size:16px">${l}</button>`).join('')}</div>`
        + `<p class="sub" style="margin:0 0 6px">じかん リモコン</p>`
        + `<div class="row" style="margin:0">${[['420', '🌅 あさ'], ['720', '☀️ ひる'], ['1020', '🌇 ゆうがた'], ['1320', '🌃 よる']].map(([m, l]) => `<button class="btn" data-tm="${m}" style="min-height:46px;padding:6px 14px;font-size:16px">${l}</button>`).join('')}</div>`;
    } else if (tab === 3) {
      const KEYS = [['ド', 0, '#e2574c'], ['レ', 2, '#f09436'], ['ミ', 4, '#e6c229'], ['ファ', 5, '#4aa854'], ['ソ', 7, '#3498db'], ['ラ', 9, '#5e62c8'], ['シ', 11, '#9b59b6'], ['ド↑', 12, '#e85d99']];
      const PADS = [['🚓', 'パトカー', 'sirenPolice'], ['🚒', 'しょうぼう', 'sirenFire'], ['🚑', 'きゅうきゅう', 'sirenAmb'], ['🦆', 'アヒル', 'squeakDuck'], ['🐈‍⬛', 'ねこ', 'meow'], ['🎐', 'ふうりん', 'chime'], ['🤖', 'ロボ', 'robo'], ['🎉', 'ファンファーレ', 'fan']];
      h = `<p class="sub" style="margin:0 0 8px">けんばんを タップして えんそう しよう！</p>`
        + `<div class="piano">${KEYS.map(([l, s, col]) => `<button data-nt="${s}" style="background:${col}">${l}</button>`).join('')}</div>`
        + `<div class="row c" style="margin:0 0 12px"><button class="btn b" data-song>🎵 きらきらぼし 自動えんそう！</button></div>`
        + `<p class="sub" style="margin:0 0 6px">おもしろ こうかおん パッド</p>`
        + `<div class="grid" style="--m:108px">${PADS.map(([ic, n, s]) => `<button class="cell" data-pad="${s}" style="min-height:76px"><b style="font-size:28px">${ic}</b>${n}</button>`).join('')}</div>`;
    }
    const c = open(card('💻 けんとの ノートPC', h, `<div class="tabs">${TB.map((n, i) => `<button class="${i === tab ? 'on' : ''}" data-t="${i}">${n}</button>`).join('')}</div>`), { w: 780, close: () => clearTimeout(autoT) });
    on(c, '[data-t]', b => { sfx('key'); tab = +b.dataset.t; render(); });
    if (tab === 0) {
      const subEl = $('#mSub', c), bodyEl = $('#mBody', c);
      subEl.addEventListener('input', () => { mailDraft.sub = subEl.value; });
      bodyEl.addEventListener('input', () => { mailDraft.body = bodyEl.value; });
      for (const inpEl of [subEl, bodyEl]) inpEl.addEventListener('keydown', e => e.stopPropagation());
      on(c, '[data-th]', b => { sfx('key'); mailDraft.theme = b.dataset.th; render(); });
      on(c, '[data-sub]', b => { sfx('key'); subEl.value = mailDraft.sub = b.dataset.sub; });
      on(c, '[data-add]', b => { sfx('key'); const add = b.dataset.add; bodyEl.value = mailDraft.body = (bodyEl.value ? bodyEl.value + (add.length > 2 ? '\n' : '') : '') + add; });
      on(c, '[data-clr]', () => { sfx('paper'); bodyEl.value = mailDraft.body = ''; });
      on(c, '[data-send]', () => {
        const sub = (subEl.value || '').trim() || 'ママ だいすき！';
        const body = (bodyEl.value || '').trim() || 'ママ いつも ありがとう！ ❤️';
        const theme = mailDraft.theme;
        mailDraft = { theme, sub: 'ママ だいすき！', body: '' };
        close();
        opts.onSend && opts.onSend({ sub, body, theme });
      });
    } else if (tab === 1) {
      on(c, '[data-go0]', () => { tab = 0; render(); });
      on(c, '[data-pr]', b => {
        const m = (save.mails || [])[+b.dataset.pr];
        if (!m) return;
        close();
        opts.onPrint && opts.onPrint(m, b.dataset.kind === 'reply');
      });
    } else if (tab === 2) {
      on(c, '[data-rm]', b => { close(); opts.onRemote && opts.onRemote(b.dataset.rm); });
      on(c, '[data-wt]', b => { sfx('swS'); opts.onWeather && opts.onWeather(b.dataset.wt); toast('🌤️', 'てんきを かえたよ！', '', { ms: 1400 }); });
      on(c, '[data-tm]', b => { sfx('swS'); opts.onTime && opts.onTime(+b.dataset.tm); toast('🕒', 'じかんを かえたよ！', '', { ms: 1400 }); });
    } else if (tab === 3) {
      const piano = $('.piano', c);
      piano.addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-nt]'); if (!b) return;
        e.preventDefault(); b.classList.add('dn'); chirp(+b.dataset.nt, .55);
        setTimeout(() => b.classList.remove('dn'), 160);
      });
      on(c, '[data-pad]', b => {
        const s = b.dataset.pad;
        if (s === 'fan') jingle('fan', { v: .8 }); else sfx(s, { v: .85 });
      });
      on(c, '[data-song]', () => {
        clearTimeout(autoT);
        const notes = [0, 0, 7, 7, 9, 9, 7, -1, 5, 5, 4, 4, 2, 2, 0];
        let i = 0;
        const step = () => {
          if (!c.isConnected || i >= notes.length) return;
          const n = notes[i++];
          if (n >= 0) {
            chirp(n, .5);
            const kb = c.querySelector(`[data-nt="${n}"]`);
            if (kb) { kb.classList.add('dn'); setTimeout(() => kb.classList.remove('dn'), 180); }
          }
          autoT = setTimeout(step, 260);
        };
        step();
      });
    }
  };
  render();
}
/* ---- ずかん ---- */
export const total = () => { const a = [[Object.keys(save.got).length, 10 + Object.keys(DT.RARE).length], [Object.keys(save.mid).length, DT.SPOTS.length], [Object.keys(save.boom).length, Object.keys(DT.BOOMS).length], [Object.keys(save.secret).length, Object.keys(DT.SECRETS).length], [Object.keys(save.ev).length, Object.keys(DT.EVENTS).length]]; return a; };
export function book(tab = 0, hint = '') {
  const t = total(), sum = t.reduce((a, [x]) => a + x, 0), all = t.reduce((a, [, y]) => a + y, 0), TB = [`おたから ${t[0].join('/')}`, `クリーパー ${t[1].join('/')}`, `ばくはつ ${t[2].join('/')}`, `ひみつ ${t[3].join('/')}`, `できごと ${t[4].join('/')}`, `しょうごう ${Object.keys(save.ach).length}/${DT.ACH.length}`, 'きろく'];
  const cell = (ok, ic, n, s = '', r, hk = '') => ok ? `<div class="cell ${r ? 'rare' : ''}"><b>${ic}</b>${n}<small>${s}</small></div>` : `<button class="cell no hintable" data-hk="${hk}"><b>？</b>まだ<small>💡 ${s || 'タップでヒント'}</small></button>`; let bar = '', h = '';
  if (tab === 0) {
    bar = `<div class="hbar"><span>💡 まだの おたからを タップすると とりかたの ヒントが でるよ！</span><button class="btn b" data-drone style="min-height:42px;padding:6px 14px;font-size:14px">🎁 ドローンを よぶ</button></div>`;
    h = DT.NUMS.map((p, i) => cell(save.got['n' + i], `<span style="color:#d79a10">${i}</span>`, `数字「${i}」`, p, 0, `num:${i}`)).join('') + Object.entries(DT.RARE).map(([k, [ic, n, s, r]]) => cell(save.got[k], ic, n, save.got[k] || r === 2 ? s : 'ドローン・ひきだし・クイズ', r, `rare:${k}`)).join('');
  }
  if (tab === 1) {
    const ct = save.set.creTap ?? 1;
    bar = `<div class="hbar"><span>🎯 まだの場所を タップすると ヒントが 見えるよ！</span><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn p" data-hideun style="min-height:42px;padding:6px 14px;font-size:14px">🟩 まだの場所へ かくれんぼ！</button><button class="btn" data-cretap style="min-height:42px;padding:6px 12px;font-size:14px">さわりやすさ：${['ふつう', 'さわりやすい', '超さわりやすい'][ct]}</button></div></div>`;
    h = DT.SPOTS.map((n, i) => cell(save.mid[i], '🟩', n, save.mid[i] ? `${save.mid[i]}かい` : DT.SPOT_HINTS[i], 0, `spot:${i}`)).join('');
  }
  if (tab === 2) {
    bar = '<div class="hbar"><span>🧨 まだ見てない ばくはつを タップすると、つぎのTNTで かならず 出せるよ！</span></div>';
    h = Object.entries(DT.BOOMS).map(([k, [ic, n]]) => cell(save.boom[k], ic, n, save.boom[k] ? `${save.boom[k]}かい` : 'タップで つぎのTNTに セット', 0, `boom:${k}`)).join('');
  }
  if (tab === 3) {
    bar = '<div class="hbar"><span>🤫 まだの ひみつを タップすると、くわしい やりかたが わかるよ！</span></div>';
    h = Object.entries(DT.SECRETS).map(([k, [n, s]]) => cell(save.secret[k], '🤫', n, s, 0, `sec:${k}`)).join('');
  }
  if (tab === 4) {
    bar = '<div class="hbar"><span>📅 まだの できごとを タップすると、その日時に 合わせたり いま おこせるよ！</span></div>';
    h = Object.entries(DT.EVENTS).map(([k, [ic, n, s]]) => cell(save.ev[k], ic, n, s, 0, `ev:${k}`)).join('');
  }
  if (tab === 5) h = DT.ACH.map(([k, ic, n, s]) => `<div class="cell ${save.ach[k] ? 'rare' : 'no'}"><b>${save.ach[k] ? ic : '？'}</b>${n}<small>${s}</small></div>`).join('');
  if (tab === 6) { const q = Object.entries(save.quiz); h = `</div><p>クリーパーを みつけた：${save.midN}かい<br>TNT：${save.cnt.tnt || 0}かい　　あるいた：${Math.round(save.cnt.walk || 0)}m<br>レバー：${save.cnt.lever || 0}かい　　コピー：${save.cnt.copy || 0}まい　　ブロック：${save.cnt.block || 0}こ</p><h2 style="font-size:20px;margin:0 0 8px">クイズの さいこうきろく</h2><div class="grid" style="--m:128px">${q.length ? q.map(([k, v]) => `<div class="cell" style="min-height:0"><b style="font-size:23px">${v.t}<small style="display:inline"> びょう</small></b>${/^d\d/.test(k) ? k.slice(1) + 'のだん' : QUIZ[k][0]}</div>`).join('') : '<p class="sub">まだ ないよ</p>'}</div><h2 style="font-size:20px;margin:14px 0 8px">さいきんの クイズ</h2><div>${(save.quizLog || []).map(([n, o, a, t]) => `<p style="margin:0 0 4px">${n}：${a}もんちゅう ${o}もん（${t}びょう）</p>`).join('') || '<p class="sub">まだ ないよ</p>'}`; }
  const box = hint ? `<div class="hbox">${hint}</div>` : '', inner = tab === 6 ? `<div class="grid">${h}</div>` : `${bar}${box}<div class="grid" style="--m:122px">${h}</div>`;
  const c = open(card(`ずかん <span class="sub">${sum} / ${all}</span>`, inner, `<div class="tabs">${TB.map((n, i) => `<button class="${i === tab ? 'on' : ''}" data-t="${i}">${n}</button>`).join('')}</div>`), { w: 880 }); on(c, '[data-t]', b => { sfx('page'); book(+b.dataset.t); });
  on(c, '[data-drone]', () => { close(); api.callDrone && api.callDrone(); }); on(c, '[data-hideun]', () => { close(); api.hideUnfound && api.hideUnfound(); }); on(c, '[data-cretap]', () => { save.set.creTap = ((save.set.creTap ?? 1) + 1) % 3; store(); api.syncMido && api.syncMido(); sfx('swS'); book(1); });
  on(c, '[data-hk]', b => {
    const [k, id] = b.dataset.hk.split(':'); sfx('pop', { v: .6 });
    if (k === 'num') { const n = +id; book(0, `<b>💡 数字のカケラ「${n}」の ヒント</b><p>ばしょ：<b>${DT.NUMS[n]}</b> を さがしてみよう！${n === 3 ? '（「ようふく」の ひきだしを あけてね）' : n === 8 ? '（「本」の ひきだしを あけてね）' : n === 2 ? '（ベッドに のぼると ひろえるよ）' : ''}</p>`); }
    else if (k === 'rare') {
      const [, n, s, r] = DT.RARE[id], evs = { wish: 'tanabata', sock: 'santa', bell: 'newyear' }, btn = evs[id] ? `<button class="btn p" data-doev="${evs[id]}" style="min-height:42px;padding:6px 14px;font-size:15px">🕒 この日時に あわせる</button>` : r !== 2 ? '<button class="btn b" data-drone style="min-height:42px;padding:6px 14px;font-size:15px">🎁 ドローンを よんで さがす</button>' : '';
      book(0, `<b>💡 おたからヒント</b><p>${r === 2 ? s : 'ひきだし・うえき・おとどけドローン・ちょうちょ・クリーパー5かいごと・クイズ満点などで 手に入るよ！'}</p>${btn}`);
    } else if (k === 'spot') { const n = +id; book(1, `<b>🟩 かくれ場所の ヒント</b><p>${DT.SPOT_HINTS[n]}</p><button class="btn p" data-hidespot="${n}" style="min-height:42px;padding:6px 14px;font-size:15px">🟩 ここに かくれんぼ してもらう！</button>`); }
    else if (k === 'boom') book(2, `<b>🧨 ばくはつヒント</b><p>つくえの TNT のスイッチを おしてみよう！ 下のボタンをおすと、つぎのTNTで かならず 出るよ。</p><button class="btn p" data-setboom="${id}" style="min-height:42px;padding:6px 14px;font-size:15px">🧨 つぎのTNTで これを出す！</button>`);
    else if (k === 'sec') { const [, s] = DT.SECRETS[id], m = DT.SECRET_STEPS && DT.SECRET_STEPS[id] || s; book(3, `<b>🤫 ひみつの やりかたヒント</b><p>${m}</p>`); }
    else if (k === 'ev') { const [, , s] = DT.EVENTS[id], m = DT.EVENT_META[id] || { mode: 'now', hint: s }, l = m.mode === 'date' ? '🕒 この日時に 時計をあわせる' : '✨ いま おこしてみる！'; book(4, `<b>📅 できごとの ヒント</b><p>${m.hint}</p><button class="btn p" data-doev="${id}" style="min-height:42px;padding:6px 14px;font-size:15px">${l}</button>`); }
  });
  on(c, '[data-hidespot]', b => { close(); api.hideUnfound && api.hideUnfound(+b.dataset.hidespot); }); on(c, '[data-setboom]', b => { close(); api.forceBoom && api.forceBoom(b.dataset.setboom); }); on(c, '[data-doev]', b => { close(); api.triggerEvent && api.triggerEvent(b.dataset.doev); });
  $('.tabs .on', c).scrollIntoView({ inline: 'center', block: 'nearest' }); $('#bBook').dataset.n = '';
}
/* ---- せってい ---- */
export function settings() {
  const s = save.set, r = (k, l) => `<label class="rng"><span>${l}</span><input type="range" min="0" max="1" step="0.05" value="${s[k]}" data-r="${k}"></label>`; const c = open(card('せってい', `${r('bgm', 'おんがく')}${r('sfx', 'こうかおん')}${r('amb', 'そとの おと')}${r('voice', 'ずんだもんの声')}<label class="rng"><span>見まわす はやさ</span><input type="range" min="0.4" max="2" step="0.1" value="${s.look}" data-r="look"></label><p class="sub" style="margin:6px 0">えの きれいさ</p><div class="row" id="ql">${[['auto', 'じどう'], ['0', 'かるい'], ['1', 'ふつう'], ['2', 'きれい']].map(([v, l]) => `<button class="btn" data-v="${v}">${l}</button>`).join('')}</div>
  <p class="sub" style="margin:6px 0">🟩 クリーパーの さわりやすさ（かくれんぼ中）</p><div class="row" id="ctap">${[['0', 'ふつう'], ['1', 'さわりやすい'], ['2', '超さわりやすい']].map(([v, l]) => `<button class="btn" data-ct="${v}">${l}</button>`).join('')}</div>
  <p class="sub" style="margin:6px 0">🟩 クリーパーの かくれ場所・ヒント</p><div class="row"><button class="btn" data-csafe></button><button class="btn" data-chint></button></div><div class="row"><button class="btn b" data-news>📰 こうしん りれき（ver ${DT.NEWS[0].v}）</button><button class="btn" data-home>物を もとの 場所へ</button><button class="btn" data-wipe>きろくを ぜんぶ けす</button></div><p class="sub" style="margin:0">声：VOICEVOX:ずんだもん<br>文字：M PLUS Rounded 1c（SIL OFL 1.1）　3D：three.js（MIT）<br>もとの絵：けんちゃん</p>`), { w: 600, close: store });
  c.addEventListener('input', e => { const k = e.target.dataset.r; if (k) { s[k] = +e.target.value; applyVol(); } }); c.addEventListener('change', e => { if (e.target.dataset.r === 'sfx') sfx('pick'); if (e.target.dataset.r === 'voice') say('good', 2); }); const q = () => $$('#ql button', c).forEach(b => b.classList.toggle('on', b.dataset.v === String(s.q))); q(); on(c, '#ql button', b => { s.q = b.dataset.v; api.quality(); q(); });
  const ct = () => $$('#ctap button', c).forEach(b => b.classList.toggle('on', +b.dataset.ct === (s.creTap ?? 1))); ct(); on(c, '#ctap button', b => { s.creTap = +b.dataset.ct; api.syncMido && api.syncMido(); sfx('swS'); ct(); });
  const cs = () => { const b = $('[data-csafe]', c); b.textContent = s.creSafe ? 'PCの上などを さける：ON' : 'かくれ場所：ぜんぶ'; b.classList.toggle('on', !!s.creSafe); }; cs(); on(c, '[data-csafe]', () => { s.creSafe = s.creSafe ? 0 : 1; sfx('swS'); cs(); });
  const ch = () => { const b = $('[data-chint]', c); b.textContent = s.creHint ? 'キラキラ＆ヒント：ON' : 'キラキラ＆ヒント：OFF'; b.classList.toggle('on', !!s.creHint); }; ch(); on(c, '[data-chint]', () => { s.creHint = s.creHint ? 0 : 1; sfx('swS'); ch(); });
  on(c, '[data-home]', () => { close(); api.homeAll(); }); on(c, '[data-news]', () => { close(); api.news(); }); let sure = 0; on(c, '[data-wipe]', b => { if (!sure) { sure = 1; b.textContent = 'ほんとうに けす？（もどせないよ）'; b.classList.add('p'); return; } wipe(); location.reload(); });
}
/* ---- まど の ボタン ---- */
export function winbar(html, f) { const w = $('#winbar'); if (w.classList.contains('off')) openAt = performance.now(); if (document.pointerLockElement) document.exitPointerLock(); w.innerHTML = html; w.classList.remove('off'); w.onclick = e => { const b = e.target.closest('button'); if (b) f(b); }; return w; } export const winOff = () => $('#winbar').classList.add('off');
