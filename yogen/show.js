/* ===== 演出 =====
   say(声の名前) … しゃべる。終わるまで待つ
   ma(ミリ秒)    … 間（ま）。このアプリの主役。長さは場面ごとに決めてある */
{
const $ = id => document.getElementById(id);
const FAST = window.__fast || 1;                                   // 動作確認のときだけ早回しにする
const sleep = ms => new Promise(r => setTimeout(r, ms / FAST));
const ma = sleep;
const rnd = a => a[Math.random() * a.length | 0];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const stage = $('stage'), cap = $('cap'), ctl = $('ctl'), prop = $('prop'), env = $('env');

/* ---------- 幕のふち ---------- */
function drawVal() {
  const w = innerWidth, n = Math.max(5, Math.round(w / 110)), s = 1000 / n; let a = 'M0 0', b = 'M0 0';
  for (let i = 0; i < n; i++) { a += `L${i * s} 62Q${(i + .5) * s} 118 ${(i + 1) * s} 62`; b += `L${i * s} 48Q${(i + .5) * s} 102 ${(i + 1) * s} 48`; }
  $('vals').setAttribute('viewBox', '0 0 1000 100');
  $('vals').innerHTML = `<path d="${a}L1000 0Z" fill="#dda63a"/><path d="${b}L1000 0Z" fill="#c23a27"/>` + Array.from({ length: n - 1 }, (_, i) => `<path d="M${(i + 1) * s} 0V52" stroke="#8f2118" stroke-width="${s * .06}"/>`).join('');
}
addEventListener('resize', drawVal); drawVal();
/* たて長の画面では、手品師を大きく写す */
const frameScene = () => { const v = $('scene').querySelector('svg'), b = $('scene').getBoundingClientRect(); v.setAttribute('viewBox', b.width < b.height * 1.15 ? '112 0 576 600' : '0 0 800 600'); };
addEventListener('resize', frameScene); frameScene();

/* ---------- 手品師 ---------- */
const POSE = {
  rest:    ['translate(176px,470px) rotate(-14deg)', 'translate(624px,470px) rotate(14deg)'],
  welcome: ['translate(120px,330px) rotate(-34deg)', 'translate(680px,330px) rotate(34deg)'],
  orb:     ['translate(276px,424px) rotate(38deg)', 'translate(524px,424px) rotate(-38deg)'],
  near:    ['translate(300px,398px) rotate(52deg)', 'translate(500px,398px) rotate(-52deg)'],
  think:   ['translate(222px,470px) rotate(10deg)', 'translate(534px,250px) rotate(-26deg)'],
  hush:    ['translate(196px,480px) rotate(-8deg)', 'translate(470px,372px) rotate(-22deg)'],
  point:   ['translate(176px,470px) rotate(-14deg)', 'translate(664px,240px) rotate(38deg)'],
  joy:     ['translate(150px,210px) rotate(-22deg)', 'translate(650px,210px) rotate(22deg)'],
  shock:   ['translate(256px,300px) rotate(16deg)', 'translate(544px,300px) rotate(-16deg)'],
};
function pose(n) { $('gl').style.transform = POSE[n][0]; $('gr').style.transform = POSE[n][1]; }
let shut = false;
const lid = o => { $('eyes').style.opacity = o ? 1 : 0; $('lids').style.opacity = o ? 0 : 1; };
const eyes = o => { shut = !o; lid(o); };
const look = (x, y) => { $('pup').style.transform = `translate(${x}px,${y}px)`; };
setInterval(() => { if (!shut) { lid(false); setTimeout(() => { if (!shut) lid(true); }, 130); } }, 4300);

/* 水晶玉のきり。候補がへるほど、うすくなる */
const fog = $('fog'), NS = 'http://www.w3.org/2000/svg'; let fogA = 1, fogC = '#8fd0d2';
const blobs = Array.from({ length: 6 }, (_, i) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 34 + i * 4); fog.append(c); return { c, p: i * 1.1, s: .25 + i * .06 }; });
const digs = Array.from({ length: 3 }, (_, i) => { const t = document.createElementNS(NS, 'text'); t.setAttribute('font-family', 'Abril Fatface,serif'); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', 46); t.setAttribute('fill', '#fffaf0'); fog.append(t); return { t, p: i * 2.1 }; });
let mouthNow = 0, talking = false;
(function frame(t) {
  t = (t || 0) / 1000;
  for (const b of blobs) { b.c.setAttribute('cx', 400 + Math.cos(t * b.s + b.p * 2) * 46); b.c.setAttribute('cy', 466 + Math.sin(t * b.s * 1.3 + b.p) * 38); b.c.setAttribute('fill', fogC); b.c.setAttribute('opacity', (.12 + .24 * fogA).toFixed(2)); }
  for (const d of digs) { const k = (t * .32 + d.p) % 2.2, o = k < 1 ? Math.sin(k * Math.PI) : 0; if (o === 0) d.t.textContent = Math.random() * 10 | 0; d.t.setAttribute('opacity', (o * .42).toFixed(2)); d.t.setAttribute('x', 400 + Math.cos(d.p * 3) * 30); d.t.setAttribute('y', 494 - k * 26); }
  const lv = talking ? Math.min(1, Sound.level() * 3.2) : 0; mouthNow += (lv - mouthNow) * .45;
  $('mouth').setAttribute('ry', (3 + mouthNow * 15).toFixed(1)); $('mst').setAttribute('transform', `translate(0 ${(-mouthNow * 5).toFixed(1)})`);
  requestAnimationFrame(frame);
})();

/* ---------- 口上（字幕と声） ---------- */
let capRun = 0;
function write(text, sec, soft) {
  const run = ++capRun; cap.className = soft ? 'soft' : ''; cap.textContent = '';
  const p = el('p'); cap.append(p); const chars = [];
  for (const w of text.split(' ').flatMap(w => w.match(/.*?(?:……|[、。！？]+)|.+$/g) || [])) { const s = el('span', 'w'); for (const ch of w) { const c = el('span'); c.textContent = ch; s.append(c); chars.push(c); } p.append(s, ' '); if (/[、。！？…]$/.test(w)) s.style.marginRight = '0'; }
  // 「……」では字も止める。ほかの字の3倍の時間をとる
  const cost = chars.map(c => c.textContent === '…' ? 2.2 : /[、。！？]/.test(c.textContent) ? 2 : 1), all = cost.reduce((a, b) => a + b, 0); let at = 0;
  chars.forEach((c, i) => { setTimeout(() => { if (run === capRun) c.classList.add('on'); }, at / all * sec * 930 / FAST); at += cost[i]; });
}
const clear = () => { capRun++; cap.textContent = ''; };
async function say(id, o = {}) {
  const v = VOICE[id]; if (!v) return;
  await Sound.clip(id);
  write(v[4], v[2], v[3] === 'W' || v[3] === 'H'); talking = true; Sound.speak(id);
  if (o.at) o.at.forEach(([k, f]) => setTimeout(f, v[2] * k * 1000 / FAST));
  await sleep(v[2] * 1000); talking = false;
}

/* ---------- 答えのボタン ---------- */
function choose(list, o = {}) {
  ctl.textContent = '';
  return new Promise(ok => {
    let done = false;
    list.forEach((c, i) => {
      const b = el('button', c.cls || 'tk' + (list.length === 1 ? ' solo' : '')); b.id = 'ans' + i; b.dataset.v = c.v;
      if (c.svg) b.innerHTML = c.svg; b.append(c.t); if (c.s) b.append(Object.assign(el('small'), { textContent: c.s }));
      b.style.animationDelay = i * .09 + 's';
      b.onclick = async () => {
        if (done) return; done = true; Sound.fx('tap');
        for (const x of ctl.children) x.classList.add(x === b ? 'sel' : 'non');
        await sleep(o.quick ? 200 : 420); b.classList.remove('sel'); b.classList.add('non'); await sleep(230); ctl.textContent = ''; ok(c.v);
      };
      ctl.append(b);
    });
  });
}

/* ---------- 照明 ---------- */
function dim(a, target, r) {
  const d = $('dim');
  if (target) { const b = target.getBoundingClientRect(); d.style.setProperty('--x', b.left + b.width / 2 + 'px'); d.style.setProperty('--y', b.top + b.height / 2 + 'px'); d.style.setProperty('--r', r || '30vmin'); }
  d.style.opacity = a;
}
const flash = v => $('flash') && $('flash').animate([{ opacity: v }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
async function hearts(n, gap = 950, v = 1) { for (let i = 0; i < n; i++) { Sound.fx('heart', v); await sleep(gap); } }

/* ---------- 封筒 ---------- */
const envPos = m => { const h = env.offsetWidth * .71, v = $('val').offsetHeight;
  env.style.transform = m === 'hide' ? `translateY(${-h - 60}px)` : m === 'high' ? `translateY(${v - h * .52}px)` : m === 'low' ? `translateY(${v + Math.min(innerHeight * .1, 90)}px)` : bigEnv(); };
function bigEnv() { const b = env.getBoundingClientRect(), w = env.offsetWidth, area = innerHeight - $('apron').offsetHeight, k = Math.min(innerWidth * .7, area * .8, 420) / w; const left = env.offsetLeft; return `translate(${innerWidth / 2 - left - w / 2}px,${area * .47 - w * .355}px) scale(${k})`; }
env.style.transformOrigin = '50% 35%';

/* ---------- 小道具 ---------- */
function clearProp() { const x = prop.firstElementChild; if (x) { x.classList.add('bye'); setTimeout(() => x.remove(), 340 / FAST); } $('scene').classList.remove('back'); envPos('low'); }
const wide = () => prop.clientWidth > prop.clientHeight * 1.15;
function gridOf(A, c) { const g = el('div', 'grid'); g.style.setProperty('--c', c); g.style.setProperty('--w', Math.ceil(A.length / c)); return g; }
const PROP = {
  sky(q) {
    const d = el('div', 'sky'), g = gridOf(q.A, wide() ? 6 : 4);
    for (let i = 0; i < 46; i++) { const s = el('i'); const r = 1 + Math.random() * 2.4; s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${r}px;height:${r}px;opacity:${.25 + Math.random() * .5}`; d.append(s); }
    q.A.forEach((n, i) => { const b = el('b'); b.textContent = n; b.style.animationDelay = .5 + i * .07 + 's'; b.style.translate = `${(Math.random() * 26 - 13).toFixed(0)}% ${(Math.random() * 30 - 15).toFixed(0)}%`; g.append(b); setTimeout(() => Sound.fx('star', i), (500 + i * 70) / FAST); });
    d.append(g); return d;
  },
  paper(q) { const d = el('div', 'paper'), g = gridOf(q.A, wide() ? 6 : 4); q.A.forEach(n => { const b = el('b'); b.textContent = n; g.append(b); }); d.append(g); Sound.fx('unroll'); return d; },
  fan(q) {
    const d = el('div', 'fan'), c = wide() ? 5 : 3, g = gridOf(q.A, c);
    q.A.forEach((n, i) => { const k = el('div', 'kard'); k.textContent = n; if (n === 100) k.classList.add('w3'); k.style.animationDelay = i * .13 + 's'; k.style.rotate = (Math.random() * 8 - 4).toFixed(1) + 'deg'; g.append(k); Sound.fx('deal', i * .13); });
    d.append(g); return d;
  },
  hands(q) {
    const d = el('div', 'pair');
    [[q.A, '#2f8f93', 1], [q.B, '#c23a27', -1]].forEach(([S, h, m]) => {
      const s = el('div', 'side'), p = el('div', 'sheet'), g = gridOf(S, 2); s.style.setProperty('--h', h);
      S.forEach(n => { const b = el('b'); b.textContent = n; g.append(b); }); p.append(g); s.append(p);
      s.insertAdjacentHTML('beforeend', `<svg viewBox="-70 -84 140 176"><use href="#glove" transform="scale(${m} 1)"/></svg>`); d.append(s);
    }); Sound.fx('slide'); return d;
  },
};
function showProp(node) { prop.textContent = ''; prop.append(node); $('scene').classList.add('back'); envPos('high'); }

/* ---------- 質問の台本 ---------- */
const NAME = { par: 'さいごの けたは、きすうか ぐうすうか', loop: '0・6・8・9が 入っているか', line: '1・4・7が 入っているか', tail: '2・3・5が 入っているか', age: '50より 大きいか', cal: '31までの 数字か', hand: 'さいごの けたは 5までか', back: 'うしろの 数字の ほうが 大きいか', sky: '夜空の 中に いるか', paper: 'ふだの 中に いるか', fan: 'カードの 中に いるか', hands: '右と 左、どちらに いるか' };
let bag = {};
const fresh = (k, a) => { if (!bag[k] || !bag[k].length) bag[k] = a.slice().sort(() => Math.random() - .5); return bag[k].pop(); };

async function ask(q, k) {
  let a;
  look(0, 0); eyes(true);
  if (q.kind) {
    pose('rest');
    if (q.kind !== 'hands') { const first = !ask.seen[q.kind]; ask.seen[q.kind] = 1; const p = first && say('q_' + q.kind); await sleep(first ? 500 : 200); showProp(PROP[q.kind](q)); await p; await ma(q.kind === 'sky' ? 900 : 600); await say(fresh('in', ['q_in', 'q_in2'])); if (!ask.face) { ask.face = 1; await ma(900); await say('q_face'); } }
    else { showProp(PROP.hands(q)); await ma(900); await say('q_hands'); }
    await ma(350);
    a = await choose(q.kind === 'hands' ? [{ v: 'yes', t: '左' }, { v: 'no', t: '右' }, { v: 'none', t: 'どちらにも いない', cls: 'tk sub' }] : [{ v: 'yes', t: 'いる' }, { v: 'no', t: 'いない' }]);
    clearProp();
  } else {
    pose(rnd(['orb', 'think'])); look(0, 6); await ma(500);
    await say('q_' + q.id, { at: [[.55, () => look(0, 0)]] }); await ma(300);
    a = await choose([{ v: 'yes', t: q.yes[0], s: q.yes[1] }, { v: 'no', t: q.no[0], s: q.no[1] }]);
  }
  // 答えた直後の間：音楽を消し、目をとじ、心音だけにする
  clear(); Sound.vol(0, .4); eyes(false); pose('orb');
  const beat = [1, 1, 2, 1, 2, 2, 3][Math.min(k, 6)];
  await ma(400 + Math.random() * 300); await hearts(beat, 900 + k * 25, .7 + k * .05); await ma(100 + Math.random() * 400);
  eyes(true); look(0, 0); pose(k % 2 ? 'think' : 'near');
  let r;
  if (q.kind === 'hands') r = { yes: 'hl', no: 'hr', none: 'hx' }[a];
  else if (q.kind) r = a === 'yes' ? fresh('yc', ['yc1', 'yc2', 'yc3']) : fresh('nc', ['nc1', 'nc2', 'nc3']);
  else r = (a === 'yes' ? 'y_' : 'n_') + q.id;
  await say(r); Sound.vol(.8, 1.5); await ma(600); clear(); await ma(100);
  return a;
}

/* ---------- 色 ---------- */
const PAINT = [['あか', '#c9301c', '#e87a5c'], ['あお', '#1f5fa8', '#7fb4e6'], ['きいろ', '#c98a00', '#ffd964'], ['みどり', '#2b7d3f', '#86cf8d'], ['ピンク', '#d4457f', '#ffa3c4']];
async function askColor() {
  pose('welcome'); await say('k1'); await ma(300);
  const c = await choose(PAINT.map((p, i) => ({ v: i, t: p[0], cls: 'dab', svg: `<svg viewBox="0 0 100 78"><path d="M50 6C74 0 96 16 93 38C92 58 78 74 54 72C30 76 6 66 7 42C6 20 24 8 50 6Z" fill="${p[2]}"/><path d="M26 28C32 18 42 15 50 16" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/></svg>` })));
  clear(); fogC = PAINT[c][2]; pose('near'); Sound.fx('shimmer'); await ma(1100); await say('k2'); await ma(650);
  return PAINT[c];
}
async function chant() {
  pose('orb'); await say('c1'); await ma(500); clear();
  const d = el('div', 'dots', '<i></i><i></i><i></i>'); prop.textContent = ''; prop.append(d); d.style.containerType = 'normal'; d.style.alignSelf = 'end'; d.style.marginBottom = '4%'; eyes(false); Sound.vol(0, .5);
  for (const i of d.children) { i.classList.add('on'); Sound.fx('heart', .9); await sleep(1250); }
  d.remove(); await ma(500); eyes(true); await say('c2'); Sound.vol(.8, 1.5); await ma(600);
}

/* ---------- 紙ふぶき ---------- */
function confetti(extra) {
  const c = $('fx'), x = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * k; c.height = innerHeight * k; x.scale(k, k);
  const col = ['#c23a27', '#dda63a', '#f7e8c6', '#2f8f93', extra, extra];
  const P = Array.from({ length: 170 }, (_, i) => ({ x: innerWidth * (.5 + (Math.random() - .5) * .3), y: innerHeight * .45, a: (Math.random() - .5) * innerWidth * 1.5, b: -(300 + Math.random() * 720), r: Math.random() * 6, s: 4 + Math.random() * 8, w: 5 + Math.random() * 9, c: col[i % 6], d: Math.random() * 6 }));
  let t0 = performance.now(), last = t0;
  (function f(t) { const dt = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t; x.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of P) { p.a *= .982; p.b = Math.min(150 + p.d * 14, p.b + 720 * dt); p.x += (p.a + Math.sin(t / 400 + p.d) * 40) * dt; p.y += p.b * dt; p.r += p.s * dt; x.save(); x.translate(p.x, p.y); x.rotate(p.r * .5); x.scale(1, Math.cos(p.r)); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * .66); x.restore(); }
    if (t - t0 < 7000) requestAnimationFrame(f); else x.clearRect(0, 0, innerWidth, innerHeight); })(t0);
}

/* ---------- 言い当て ---------- */
async function claimScene(c) {
  const f = c.form, d = el('div'); d.style.cssText = 'width:min(100%,820px);height:100%';
  if (f) { d.innerHTML = `<div class="form"><span>${f[0]}</span><em>${f[1]}</em><span>${f[2]}</span><em>${f[3]}</em><strong>${f[4]}</strong></div>`; }
  else d.innerHTML = '<div class="form"><strong>0</strong><strong>0</strong></div>';
  showProp(d); const s = d.querySelectorAll('strong'), show = i => { s[i].classList.add('in'); Sound.fx('flash'); };
  await say(c.id, { at: f ? [[(VOICE[c.id][2] - 1.75) / VOICE[c.id][2], () => show(0)]] : [[.32, () => show(0)], [.42, () => s[1].classList.add('in')]] });
  await ma(300);
  const a = await choose([{ v: 'yes', t: 'あってる！' }, { v: 'no', t: 'ちがう' }]); clearProp(); clear(); return a;
}

/* ---------- 一回の公演 ---------- */
let round = 0, avoid = [];
async function play(mode) {
  const now = new Date(), when = `${now.getHours()}時${String(now.getMinutes()).padStart(2, '0')}分`;
  bag = {}; ask.face = 0; ask.seen = {}; fogA = 1; fogC = '#8fd0d2'; $('post').textContent = when; let paint = null;
  $('letter').className = ''; env.className = ''; $('envb').tabIndex = -1; env.classList.remove('off'); eyes(true); look(0, 0);

  if (mode === 'full') {
    pose('welcome'); await ma(900); await say('i1'); await ma(500); pose('rest'); await say('i2'); Sound.bgm(true); await ma(1100); look(9, 0); await say('i3'); await ma(900); look(0, 0); await say('i4'); await ma(300);
    clear(); pose('point'); look(12, -6); envPos('low'); Sound.fx('lower'); await ma(1500); await say('e1'); await ma(500); look(0, 0); await say('e2', { at: [[.3, () => look(12, -6)]] }); await ma(1000); pose('hush'); await say('e3'); await ma(700);
  } else {
    pose('welcome'); await ma(500); await say(round ? 'r1' : 'i1'); await ma(400); Sound.bgm(true); pose('point'); look(12, -6); envPos('low'); Sound.fx('lower'); await ma(900); await say(round ? 'r2' : 'e2'); await ma(600); look(0, 0);
  }
  // 数字をえらばせる
  pose('orb'); await say(round ? 'r3' : 'p1'); await ma(1400); pose('hush'); await say('p2'); await ma(500); clear(); Sound.vol(.35, 1); await hearts(3, 1050, .6);
  for (;;) {
    await say('p3'); await choose([{ v: 1, t: '決めた' }]); clear(); await ma(700);
    pose('rest'); await say('p4'); await ma(1000); look(0, 3); await say('p5'); await ma(300);
    if (await choose([{ v: 1, t: 'これに する' }, { v: 0, t: 'やっぱり かえる' }])) break;
    look(0, 0); pose('welcome'); await say('pc'); await hearts(3, 1100, .5);
  }
  clear(); await ma(500); look(0, 0); await say('pok'); await ma(700);
  pose('near'); await say('p6'); eyes(false); await ma(2200); await say('p7'); await ma(700); eyes(true); await say('p8'); Sound.vol(.8, 1); await ma(800); clear();

  // 質問
  const S = Brain.create(avoid); let q, k = 0;
  while ((q = Brain.next(S))) {
    if (k === 2) await chant();
    if (k === 4) paint = await askColor();
    if (k === 5) { pose('orb'); await say(Brain.live(S).length > 3 ? 'g1' : 'g2'); await ma(500); }
    Brain.answer(S, q, await ask(q, k)); k++; fogA = Math.max(0, Brain.live(S).length / 50 - .02);
  }
  if (!paint) paint = await askColor();
  avoid = S.asked.slice(0, 2).map(x => x.q.id);

  // 静けさ → 言い当て
  clear(); Sound.bgm(false); pose('orb'); await ma(700); dim(1, $('mst'), '46vmin'); await ma(900); await say('v1'); clear(); eyes(false); await ma(1300); await hearts(3, 1050); await ma(900);
  eyes(true); pose('joy'); flash(.8); Sound.fx('flash'); await ma(500); await say('v2'); await ma(900); dim(0);
  const c = Brain.claim(Brain.top(S)); let ok = await claimScene(c); Brain.answer(S, c, ok);
  if (ok === 'yes') { await ma(1000); pose('near'); look(8, 0); await say('vy'); look(0, 0); await ma(900); }
  else {
    pose('shock'); Sound.fx('wrong'); fogA = .5; await ma(900); await say('vn1'); await ma(500); await say('vn2'); await ma(500);
    let n = 0; while ((q = Brain.retry(S, n))) { Brain.answer(S, q, await ask(q, 1)); n++; }
    Sound.bgm(false); fogA = 0; eyes(false); await ma(700); await hearts(2, 1000); eyes(true); pose('joy'); flash(.7); Sound.fx('flash'); await ma(500); await say('vn3'); await ma(900);
  }
  const N = Brain.top(S);

  // 結末
  clear(); pose('rest'); await say('f1'); await ma(1100); pose('welcome'); await say('f2');
  await choose([{ v: 1, t: '言ったよ' }]); clear(); pose('rest'); eyes(false); await ma(2300); eyes(true); await say('f3'); await ma(1100);
  dim(1, env.querySelector('svg'), '20vmin'); pose('point'); look(12, -6); await ma(1000);
  await say('f4', { at: [[.5, () => {
    env.classList.add('big'); envPos('big'); $('dim').style.opacity = 0; $('scene').classList.add('back'); Sound.fx('slide');
  }]] }); await ma(1300);
  setLetter(N, paint, when); env.classList.add('ready'); $('envb').tabIndex = 0; await say('f5');
  ctl.textContent = ''; const tip = el('div', '', 'ふうとうに さわってください'); tip.style.alignSelf = 'center'; ctl.append(tip);
  await new Promise(ok => { $('envb').onclick = () => { $('envb').onclick = null; ok(); }; });
  ctl.textContent = ''; clear(); env.classList.remove('ready'); env.classList.add('open'); Sound.fx('seal'); await ma(850);
  $('letter').classList.add('in'); Sound.fx('slide'); await ma(500); env.classList.add('off'); await ma(1500);
  Sound.fx('roll', 3.2 / FAST); await ma(3250); await ma(950);              // ドラムロールのあと、いちど完全に無音にする
  $('letter').classList.add('show'); await ma(430); Sound.fx('crash'); flash(.9); confetti(paint[2]); await ma(520); write(N + '！', .3); talking = true; Sound.speak('num' + N); await ma(VOICE['num' + N][2] * 1000 + 150); talking = false; Sound.fx('tada'); await ma(2100);
  await say('f6'); await ma(700); await say('f7'); await ma(400);
  const hit = await choose([{ v: 1, t: '当たった！' }, { v: 0, t: 'ちがった…' }]);
  round++; store.set('yogen-seen', '1');
  if (hit) { Sound.fx('clap'); clear(); await ma(900); $('scene').classList.remove('back'); $('letter').classList.add('side'); pose('joy'); await say('h1'); await ma(900); pose('hush'); await say('h2'); }
  else { Sound.fx('sad'); $('letter').className = ''; $('scene').classList.remove('back'); pose('shock'); await say('m1'); await ma(900); await say('m2'); const real = await pickReal(N); await explain(S, real); await say('m4'); }
  for (;;) {
    const r = await endMenu(); if (r === 'again') break; await notebook(S, N, hit); }
  $('letter').className = ''; envPos('hide'); $('scene').classList.remove('back'); clear(); await ma(900); return play('short');
}
function setLetter(N, paint, when) {
  document.documentElement.style.setProperty('--paint', paint[1]); $('ln').textContent = ''; for (const d of String(N)) { const s = el('span'); s.textContent = d; $('ln').append(s); }
  if (N === 100) $('ln').style.fontSize = 'min(38cqw,46cqh)'; else $('ln').style.fontSize = '';
  $('lc').textContent = `色は ${paint[0]}`; $('lt').textContent = `${when}に 書きました`;
}
/* 「タネの手帳」は長おしで開く。見ている人の前で、うっかり開かないように */
function endMenu() {
  ctl.textContent = '';
  return new Promise(ok => {
    const a = el('button', 'tk solo'), b = el('button', 'tk sub'); a.id = 'again'; a.textContent = 'もう一度'; b.id = 'book'; b.textContent = 'タネの手帳（長おし）';
    a.onclick = () => { Sound.fx('tap'); ctl.textContent = ''; ok('again'); };
    let t; const go = () => { ctl.textContent = ''; ok('book'); };
    b.onpointerdown = () => { b.style.transition = 'background .9s'; b.style.background = '#c23a27'; t = setTimeout(go, 900); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = () => { clearTimeout(t); b.style.background = ''; };
    b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if (e.key === 'Enter') go(); };
    ctl.append(a, b);
  });
}
function pickReal(N) {
  return new Promise(ok => {
    const s = el('section', 'sheetO', '<h2>本当の 数字は どれですか</h2><div class="t100"></div><p></p>'); const g = s.querySelector('.t100');
    for (const n of Brain.ALL) { const b = el('button'); b.textContent = n; b.dataset.n = n; b.onclick = () => { Sound.fx('tap'); s.remove(); ok(n); }; g.append(b); }
    stage.append(s);
  });
}
async function explain(S, real) {
  const bad = Brain.conflicts(S, real).filter(x => NAME[x.q.id]);
  if (!bad.length) return;
  await say('m3'); await ma(300);
  const x = bad[0], y = x.q.g ? (x.q.f(real) ? '左' : x.q.g(real) ? '右' : 'どちらにも いない') : x.q.kind ? (x.q.f(real) ? 'いる' : 'いない') : (x.q.f(real) ? x.q.yes : x.q.no).filter(Boolean).join('・');
  write(`「${NAME[x.q.id]}」の しつもん。 ${real}なら「${y}」でした。`, 1.2); await choose([{ v: 1, t: 'わかった' }]);
}
/* タネの手帳：答えるたびに候補が消えていくようすを見せる */
function notebook(S, N, hit) {
  Sound.speak('t1');
  return new Promise(ok => {
    const steps = S.asked.filter(x => NAME[x.q.id]), s = el('section', 'sheetO', '<div><h2></h2><p></p></div><div class="t100"></div><div class="nav"><button id="nb0">まえ</button><button id="nb1">つぎ</button><button id="nb2">とじる</button></div>');
    const g = s.querySelector('.t100'), h = s.querySelector('h2'), p = s.querySelector('p'); const B = Brain.ALL.map(n => { const b = el('b'); b.textContent = n; g.append(b); return b; });
    let i = 0; const draw = () => {
      const L = i ? steps[Math.min(i, steps.length) - 1].left : Brain.ALL; B.forEach((b, j) => { b.className = L.includes(j + 1) ? (L.length === 1 ? 'last' : '') : 'gone'; });
      if (i === 0) { h.textContent = 'はじめは 100こ'; p.textContent = 'しつもん 1つで、だいたい 半分に へらす。100→50→25→13→7→4→2→1。だから 7つの しつもんで、かならず 1つに 決まる。'; }
      else if (i <= steps.length) { h.textContent = `のこり ${L.length}こ`; p.textContent = `${i}つめの しつもん：${NAME[steps[i - 1].q.id]}`; }
      else { h.textContent = '手品に 見せる くふう'; p.textContent = '「やっぱり」は、どちらの 答えでも 言う。色の しつもんは、手紙の 色を 決めるため。手紙の 数字は、あける 直前に 書いている。まわりの 人には ないしょです。'; }
      $('nb0').disabled = i === 0; $('nb1').disabled = i > steps.length;
    };
    stage.append(s); $('nb0').onclick = () => { i--; draw(); }; $('nb1').onclick = () => { i++; Sound.fx('deal'); draw(); }; $('nb2').onclick = () => { s.remove(); ok(); }; draw();
  });
}

/* ---------- 表紙 ---------- */
$('bs').onclick = () => { const m = $('bs').getAttribute('aria-pressed') !== 'true'; $('bs').setAttribute('aria-pressed', m); $('bs').setAttribute('aria-label', m ? '音を 出す' : '音を けす'); $('wv').setAttribute('d', m ? 'M16.5 9.500l5 5M21.500 9.500l-5 5' : 'M16.500 9c1.500 1.800 1.500 4.200 0 6M19 6.500c3 3.300 3 7.700 0 11'); Sound.mute(m); };
$('bh').onclick = () => location.reload();
stage.insertBefore(Object.assign(el('div'), { id: 'flash' }), $('fx'));
pose('rest'); envPos('hide');
(async () => {
  const seen = store.get('yogen-seen');
  const list = [{ v: 'full', t: '幕を あける' }]; if (seen) list.push({ v: 'short', t: 'すぐに はじめる', cls: 'tk sub' });
  cap.innerHTML = '<p>音を 出して 楽しんでください</p>';
  const wait = choose(list, { quick: true }); if (seen) $('ans0').classList.add('solo');
  const cr = el('div'); cr.id = 'credit'; cr.textContent = '声：VOICEVOX:ずんだもん'; ctl.append(cr);
  $('ans0').addEventListener('click', Sound.unlock); if (seen) $('ans1').addEventListener('click', Sound.unlock);
  const mode = await wait; clear();
  if (!Sound.ready) { write('じゅんび中です', .3); await Promise.race([Sound.loading, new Promise(r => setTimeout(r, 25000))]); clear(); }
  $('bh').classList.remove('off'); Sound.fx('fanfare'); await ma(700); $('title').classList.add('off'); stage.classList.add('open'); Sound.fx('curtain'); await ma(2300);
  play(mode);
})();
addEventListener('resize', () => { if (env.classList.contains('big')) envPos('big'); });
}
