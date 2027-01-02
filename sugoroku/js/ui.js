/* =====================================================================
   ui.js — HUD・メンバー選択画面・マップ・吹き出し・メインループ・起動
   ===================================================================== */
(function () {
  'use strict';

  const SG = window.SG;
  if (SG.NO_THREE) return;

  const {
    $, rand, damp, rrect, rainbowFill,
    FONT, EMO, VERSION, FAST, SV, persist,
    MEMBERS, MEMBER_BY, ITEMS, ITEM_KEYS, TT, LETTERS, MINI, PRIME,
    after, safeTimeout, updTween,
    audioOn, SFX, bgmOn, bgmOff, vo, vload, vpick, vdisp, voiceLeft, hush, VC, VARS, VLOG, VMISS, preloadVoices,
    renderer, scene, camera, dScene, dCam,
    Z0, ZEND, SP, ROOMS, ROOF_C, TILES, SPR,
    buildWorld, buildPost, buildBoard, updFish, updConfetti,
    BSTARS, updBonusStars, updSky,
    PEOPLE, makePortraits,
    CAM, MARK, updCamera, active, headPos, scr, startGame, goTitle, setOver, selectedMembers,
  } = SG;

  /* ---------- 演出オーバーレイ・カード・選択肢・吹き出し ---------- */
  function bigText(t, cls, dur) {
    const el = $('big');
    el.className = '';
    el.textContent = t;
    el.style.setProperty('--bd', (dur || 1.6) + 's');
    void el.offsetWidth;
    el.className = 'on' + (cls ? ' ' + cls : '');
  }

  let toastT = 0;
  function toast(t, d) {
    const el = $('toast');
    el.textContent = t;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    toastT = d || 2.4;
  }

  function card(o) {
    return new Promise(res => {
      const el = $('card');
      $('cE').textContent = o.e || '';
      $('cT').textContent = o.t || '';
      $('cS').textContent = o.s || '';
      el.style.setProperty('--cc', o.c === 'rainbow' ? '#c39bff' : (o.c || '#ffe066'));
      el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      if (o.v) vo(o.v);
      let done = false;
      const fin = () => { if (done) return; done = true; el.classList.remove('on'); el.onclick = null; res(); };
      const t0 = performance.now();
      el.onclick = () => { audioOn(); if (performance.now() - t0 > 350) { hush(); fin(); } };
      after(Math.max(o.dur || 2.4, voiceLeft() + 0.25) / FAST, fin);
    });
  }

  function choose(o) {
    return new Promise(res => {
      const el = $('cho'), b = $('choB');
      el.classList.toggle('low', !!o.low);
      $('choWho').textContent = o.who || '';
      $('choWho').style.background = o.wc || '#2f5d4a';
      $('choWho').style.display = o.who ? '' : 'none';
      $('choT').textContent = o.t;
      $('choS').textContent = o.s || '';
      b.innerHTML = '';
      let done = false;
      const pickI = i => {
        if (done) return;
        done = true; hush(); SFX.tick();
        if (b.children[i]) b.children[i].classList.add('sel');
        after(0.45 / FAST, () => { el.classList.remove('on'); res(i); });
      };
      o.opts.forEach((x, i) => {
        const e = document.createElement('button');
        e.className = 'cbtn';
        e.innerHTML = x;
        e.addEventListener('click', () => { audioOn(); if (!o.cpu) pickI(i); });
        b.appendChild(e);
      });
      el.classList.add('on');
      if (o.v) vo(o.v);
      if (o.cpu) after(Math.max(1.5, voiceLeft() + 0.3) / FAST, () => pickI(o.cpuPick()));
    });
  }

  function countPop(pl, n) {
    const s = scr(headPos(pl, 0.2));
    if (!s.ok) return;
    const el = document.createElement('div');
    el.className = 'cnt';
    el.style.setProperty('--c', pl.col);
    el.textContent = n;
    el.style.left = s.x + 'px'; el.style.top = s.y + 'px';
    $('layer').appendChild(el);
    setTimeout(() => el.remove(), 850);
  }

  function ptext(pl, t, col) {
    const s = scr(headPos(pl, 0.7));
    const el = document.createElement('div');
    el.className = 'ptxt';
    el.style.setProperty('--c', col || pl.col);
    el.textContent = t;
    el.style.left = (s.ok ? s.x : innerWidth / 2) + 'px';
    el.style.top = (s.ok ? s.y : innerHeight * 0.4) + 'px';
    $('layer').appendChild(el);
    setTimeout(() => el.remove(), 1350);
  }

  const BUB = [];
  function bubble(obj, h, text, dur) {
    const el = document.createElement('div');
    el.className = 'bb';
    el.textContent = text;
    $('layer').appendChild(el);
    BUB.push({ el, obj, h, t: dur || 2 });
    if (BUB.length > 5) { const o = BUB.shift(); o.el.remove(); }
  }
  function clearBubbles() {
    BUB.forEach(b => b.el.remove());
    BUB.length = 0;
  }
  function updBubbles(dt) {
    for (let i = BUB.length - 1; i >= 0; i--) {
      const b = BUB[i];
      b.t -= dt;
      if (b.t <= 0 || !b.obj.parent) { b.el.remove(); BUB.splice(i, 1); continue; }
      b.obj.getWorldPosition(SG.tv);
      SG.tv.y += b.h;
      const s = scr(SG.tv);
      if (!s.ok) { b.el.style.display = 'none'; continue; }
      b.el.style.display = '';
      b.el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-100%)`;
    }
  }

  // NPC とプレイヤーのセリフ発話＋吹き出し
  const NV = { tA: 'tE', tD: 'kocho' };
  const nv = n => NV[n.type] || n.type;

  function talk(obj, h, id, dur) {
    const k = vpick(id);
    if (!k) return;
    const d = vdisp(k), w = voiceLeft();
    const go = () => { if (d && obj.parent) bubble(obj, h, d, Math.max(dur || 1.6, VC[k][2] + 0.4)); };
    if (w > 0.3) after(w / FAST, go); else go();
    vo(k);
  }
  const say = (n, id, dur) => talk(n.g, (n.h || 1.4) + 0.35, nv(n) + '.' + id, dur);
  const plSay = (pl, id, dur) => talk(pl.root, pl.piece.h * 1.2 + 0.65, pl.id + '.' + id, dur);

  /* ---------- 星の獲得（フィーバー2倍対応） ---------- */
  function flyStars(pl, n) {
    const s = scr(headPos(pl, 0));
    const tgt = pl.ui && pl.ui.querySelector('.sv');
    if (!tgt) return;
    const r = tgt.getBoundingClientRect();
    const sx = s.ok ? s.x : innerWidth / 2;
    const sy = s.ok ? s.y : innerHeight / 2;
    for (let i = 0; i < Math.min(n, 8); i++) {
      const el = document.createElement('div');
      el.className = 'fstar';
      el.textContent = '⭐';
      el.style.left = sx - 17 + 'px'; el.style.top = sy - 17 + 'px';
      document.body.appendChild(el);
      safeTimeout(() => { el.style.transform = `translate(${r.left - sx + rand(-6, 6)}px,${r.top - sy}px) scale(.6)`; }, 40 + i * 90);
      safeTimeout(() => { el.remove(); SFX.star(); }, 780 + i * 90);
    }
  }

  function gainStars(pl, n, why) {
    if (n <= 0) return;
    const isFever = SG.G && SG.G.fever > 0;
    const total = isFever ? n * 2 : n;
    pl.stars += total;
    flyStars(pl, total);
    const label = `⭐+${total}` + (isFever ? ' 🔥2ばい!' : '') + (why ? ' ' + why : '');
    ptext(pl, label, isFever ? '#ff6b5b' : '#f4b400');
    safeTimeout(updPlayers, 800 + Math.min(total, 8) * 90);
  }

  function updFeverUI() {
    const bar = $('feverBar');
    if (SG.G && SG.G.fever > 0) bar.classList.add('on');
    else bar.classList.remove('on');
  }

  /* ---------- HUD プレイヤー一覧・ネームタグ ---------- */
  function updPlayers() {
    const G = SG.G;
    if (!G) return;
    const box = $('plist');
    box.classList.toggle('many', G.players.length >= 4);
    if (box.children.length !== G.players.length) {
      box.innerHTML = '';
      G.players.forEach(pl => {
        const d = document.createElement('div');
        d.className = 'pp';
        d.style.setProperty('--c', pl.col);
        d.innerHTML = '<img alt=""><div><b></b><div class="st"></div></div><i class="rk"></i>';
        d.querySelector('img').src = MEMBER_BY[pl.id].img || '';
        box.appendChild(d);
        pl.ui = d;
      });
    }
    const cur = G.players[G.cur];
    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    G.players.forEach(pl => {
      const d = pl.ui;
      d.classList.toggle('act', pl === cur && !pl.done && !G.over);
      d.classList.toggle('done', pl.done);
      d.querySelector('b').textContent = (pl.cpu ? '🤖' : '') + pl.name;
      const itemIcons = pl.items.map(id => ITEMS[id].e).join('');
      d.querySelector('.st').innerHTML = `<span class="sv">⭐${pl.stars}</span> ${pl.letter ? LETTERS[pl.letter].e : '📮'} ${itemIcons} ${pl.rest > 0 ? '💤' : ''}`;
      d.querySelector('.rk').textContent = pl.done ? (medals[pl.rank - 1] || '🏅') : '';
    });
  }

  function updTags() {
    const G = SG.G;
    if (!G) return;
    const cur = G.players[G.cur];
    if (G.ghost) {
      const h = G.ghost;
      const s = scr(SG.tv.copy(h.root.position).setY(h.root.position.y + 1.55));
      const on = s.ok && SG.state === 'play' && !h.away;
      h.tag.style.display = on ? '' : 'none';
      if (on) h.tag.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-100%)`;
    }
    for (const pl of G.players) {
      const s = scr(headPos(pl, 0.42));
      const el = pl.tag;
      if (!s.ok || SG.state !== 'play') { el.style.display = 'none'; continue; }
      el.style.display = '';
      el.classList.toggle('act', pl === cur && !pl.done);
      el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-100%)`;
    }
  }

  /* ---------- マップ描画 ---------- */
  const MAPC = $('map');
  const MG2 = MAPC.getContext('2d');
  let mapBig = false, mapDpr = 1;

  function mapResize() {
    const r = MAPC.getBoundingClientRect();
    mapDpr = Math.min(2, devicePixelRatio || 1);
    MAPC.width = Math.max(10, Math.round(r.width * mapDpr));
    MAPC.height = Math.max(10, Math.round(r.height * mapDpr));
  }

  const MAPZ0 = 2, MAPZ1 = -169;
  function drawMap(T) {
    const G = SG.G;
    if (SG.state !== 'play' || !G) return;
    const g = MG2, W = MAPC.width / mapDpr, H = MAPC.height / mapDpr;
    g.setTransform(mapDpr, 0, 0, mapDpr, 0, 0);
    g.clearRect(0, 0, W, H);

    const pad = 8, U = z => pad + ((MAPZ0 - z) / (MAPZ0 - MAPZ1)) * (W - pad * 2);
    g.fillStyle = 'rgba(255,250,240,.93)';
    rrect(g, 1.5, 1.5, W - 3, H - 3, 14); g.fill();
    g.lineWidth = 3; g.strokeStyle = '#2f5d4a'; g.stroke();

    const rb = { y: 5, h: Math.round(H * 0.36) };
    const cy = rb.y + rb.h + 2, ch = H - cy - 6, goY = cy + ch * 0.3, reY = cy + ch * 0.74;

    g.textAlign = 'center'; g.textBaseline = 'middle';
    ROOMS.forEach(r => {
      const x0 = U(r.z0), x1 = U(r.z1);
      g.fillStyle = r.id === 'ni1' ? '#c9f0cf' : (ROOF_C[r.id] || '#eee');
      g.fillRect(x0 + 1, rb.y, x1 - x0 - 2, rb.h);
      const lab = r.id === 'ni1' ? '2-1' : r.name
        .replace('7くみ じゅんびしつ', 'じゅんび')
        .replace('スマイルルーム', 'スマイル')
        .replace('プレイルーム', 'プレイ')
        .replace('こうちょうしつ', 'こうちょう')
        .replace('じむしつ', 'じむ')
        .replace('Aそうこ', 'そうこ');
      if (r.id !== 'ni1') {
        g.fillStyle = '#5a4630';
        g.font = `800 ${Math.min(13, rb.h * 0.42)}px ${FONT}`;
        g.fillText(lab, (x0 + x1) / 2, rb.y + rb.h * 0.5);
      }
    });
    const sx0 = U(ZEND), sx1 = U(ZEND - 8.5);
    g.fillStyle = '#e8e0d0'; g.fillRect(sx0, rb.y, sx1 - sx0, H - rb.y - 6);
    g.fillStyle = '#5a4630'; g.font = `800 ${Math.min(12, rb.h * 0.4)}px ${FONT}`;
    g.fillText('しょくいん', (sx0 + sx1) / 2, rb.y + rb.h * 0.5);
    g.fillStyle = '#d8d2c4'; g.fillRect(U(Z0), cy, U(ZEND) - U(Z0), ch);
    g.fillStyle = '#cfe8d8'; g.fillRect(U(SP.z0), rb.y, U(SP.z1) - U(SP.z0), rb.h);

    const tp = t => {
      if (t.side === 'room') { const mu = 1 - ((t.x + 9.2) / 7.1) * 10; return { x: U(mu), y: rb.y + rb.h * 0.55 }; }
      return { x: U(t.z), y: t.side === 'go' ? goY : t.side === 'ret' ? reY : (goY + reY) / 2 };
    };

    g.fillStyle = 'rgba(79,176,232,.5)'; g.font = `900 ${ch * 0.3}px ${FONT}`;
    for (let z = -20; z > -150; z -= 34) g.fillText('▶', U(z), goY);
    g.fillStyle = 'rgba(255,143,171,.55)';
    for (let z = -37; z > -150; z -= 34) g.fillText('◀', U(z), reY);

    const ts = mapBig ? Math.min(14, ch * 0.3) : Math.min(8, ch * 0.26);
    TILES.forEach(t => {
      const p = tp(t), T2 = TT[t.type], big = t.type === 'post' || t.type === 'goal' || t.type === 'start';
      const s = big ? ts * 1.5 : ts;
      g.fillStyle = T2.c === 'rainbow' ? rainbowFill(g, p.x - s, p.y - s, s * 2, s * 2) : T2.c;
      rrect(g, p.x - s, p.y - s, s * 2, s * 2, s * 0.4); g.fill();
      const pm = !big && PRIME(t.i);
      g.lineWidth = pm ? 2.4 : 1.2; g.strokeStyle = pm ? '#ff7a00' : 'rgba(0,0,0,.35)'; g.stroke();
      if (mapBig || big) { g.font = `${s * 1.3}px ${EMO}`; g.fillText(T2.e, p.x, p.y + s * 0.08); }
    });

    // 盤面のラッキースターをマップ上にもキラキラ表示！
    if (BSTARS && BSTARS.size) {
      const pulse = 1 + Math.sin(T * 7) * 0.16;
      BSTARS.forEach((_, idx) => {
        const t = TILES[idx];
        if (!t) return;
        const p = tp(t);
        g.font = `${(mapBig ? 22 : 16) * pulse}px ${EMO}`;
        g.fillText('🌟', p.x, p.y - (mapBig ? 14 : 9));
      });
    }

    // おばけをプレイヤーとは独立して描画
    const R0 = mapBig ? 15 : Math.min(11, ch * 0.35);
    if (G.ghost && !G.ghost.away) {
      g.font = `${R0 * 1.65}px ${EMO}`;
      g.fillText('👻', U(G.ghost.root.position.z), (goY + reY) / 2);
    }

    const cur = G.players[G.cur];
    const used = [];
    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    G.players.forEach(pl => {
      const rp = pl.root.position;
      let x, y;
      if (pl.done) { const mu = 1 - ((rp.x + 9.2) / 7.1) * 10; x = U(mu) + (pl.rank - 2) * R0 * 0.95; y = rb.y + rb.h * 0.5; }
      else if (rp.x < -2.15) { const mu = 1 - ((rp.x + 9.2) / 7.1) * 10; x = U(mu); y = rb.y + rb.h * 0.55; }
      else { x = U(rp.z); y = rp.z < -153.5 ? (goY + reY) / 2 : rp.x < 0.05 ? goY : reY; }
      let n = 0;
      for (const u of used) if (Math.hypot(u[0] - x, u[1] - y) < R0 * 1.35) n++;
      y -= n * R0 * 0.8; x += n * R0 * 0.45;
      used.push([x, y]);

      const act = pl === cur && !pl.done && !G.over;
      const r = R0 * (act ? 1.18 + Math.sin(T * 6) * 0.08 : 1);
      if (act) {
        g.fillStyle = pl.col;
        g.beginPath(); g.moveTo(x, y - r - 3); g.lineTo(x - 6, y - r - 11); g.lineTo(x + 6, y - r - 11); g.closePath(); g.fill();
      }
      g.save();
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip();
      const im = MEMBER_BY[pl.id].im;
      if (im && im.complete && im.naturalWidth) g.drawImage(im, x - r * 1.2, y - r * 1.05, r * 2.4, r * 2.4);
      g.restore();
      g.lineWidth = act ? 4 : 3; g.strokeStyle = pl.col; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
      if (pl.letter) { g.font = `${r * 0.9}px ${EMO}`; g.fillText(LETTERS[pl.letter].e, x + r * 0.85, y - r * 0.75); }
      if (pl.done) { g.font = `${r}px ${EMO}`; g.fillText(medals[pl.rank - 1] || '🏅', x + r * 0.8, y + r * 0.7); }
    });
  }

  MAPC.addEventListener('click', () => {
    audioOn();
    mapBig = !mapBig;
    MAPC.classList.toggle('big', mapBig);
    SFX.tick();
    setTimeout(mapResize, 30);
  });

  /* ---------- 5人固定メンバー選択画面（自由入力なし！） ---------- */
  function setMemberMode(id, mode, speak) {
    SV.roster[id] = mode;
    persist();
    renderSetup(speak ? id : null);
    if (speak && mode !== 'off') {
      vload(id);
      vo(id + '.pick', { now: 1 });
    }
  }

  function renderSetup(bumpedId) {
    const grid = $('mgrid');
    grid.innerHTML = '';
    let order = 0;

    MEMBERS.forEach(m => {
      const mode = SV.roster[m.id] || 'off';
      const activeIn = mode !== 'off';
      if (activeIn) order++;

      const cardEl = document.createElement('div');
      cardEl.className = 'mcard ' + (activeIn ? 'on' : 'off') + (bumpedId === m.id ? ' bump' : '');
      cardEl.style.setProperty('--c', m.col);
      cardEl.innerHTML = `
        <span class="msex ${m.sex}">${m.sexLabel}</span>
        ${activeIn ? `<span class="mord">${order}P</span>` : ''}
        <div class="mhead" title="タップで へんこう"><img alt="" src="${m.img || ''}"></div>
        <div class="mname">${m.name}</div>
        <div class="mtag">${m.desc}</div>
        <div class="mmodes">
          <button data-m="human" class="${mode === 'human' ? 'act-human' : ''}">👤 ひと</button>
          <button data-m="cpu" class="${mode === 'cpu' ? 'act-cpu' : ''}">🤖 ロボ</button>
          <button data-m="off" class="${mode === 'off' ? 'act-off' : ''}">やすみ</button>
        </div>
      `;

      // 顔アイコンのタップでも「ひと ↔ ロボ ↔ やすみ」を気軽に切替＆セリフ再生！
      cardEl.querySelector('.mhead').addEventListener('click', () => {
        audioOn();
        const next = mode === 'off' ? 'human' : mode === 'human' ? 'cpu' : 'off';
        SFX.pick();
        setMemberMode(m.id, next, next !== 'off');
      });

      cardEl.querySelectorAll('.mmodes button').forEach(btn => {
        btn.addEventListener('click', () => {
          audioOn();
          const next = btn.dataset.m;
          SFX.tick();
          setMemberMode(m.id, next, next !== 'off' && next !== mode);
        });
      });
      grid.appendChild(cardEl);
    });

    const list = selectedMembers();
    const hasHuman = list.some(x => !x.cpu);
    const cnt = $('setupCount');
    if (!list.length) cnt.textContent = 'だれか 1にん いじょう えらんでね！';
    else if (!hasHuman) cnt.textContent = `${list.length}にん（ぜんいん ロボで かんせん！）`;
    else cnt.textContent = `${list.length}にんで あそぶよ！`;
    $('bGo').disabled = list.length === 0;
  }

  // クイックプリセット（1タップで家族や5人全員セット！）
  const PRESETS = {
    solo: { ken: 'human', minami: 'off', papa: 'off', mama: 'off', senpai: 'off' },
    kids: { ken: 'human', minami: 'human', papa: 'off', mama: 'off', senpai: 'off' },
    family: { ken: 'human', minami: 'human', papa: 'human', mama: 'human', senpai: 'off' },
    all: { ken: 'human', minami: 'human', papa: 'human', mama: 'human', senpai: 'human' },
  };
  document.querySelectorAll('#presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      audioOn();
      SFX.pick();
      const pr = PRESETS[btn.dataset.preset];
      if (!pr) return;
      SV.roster = Object.assign({}, pr);
      persist();
      renderSetup();
      const firstId = btn.dataset.preset === 'all' ? 'senpai' : btn.dataset.preset === 'family' ? 'papa' : btn.dataset.preset === 'kids' ? 'minami' : 'ken';
      vload(firstId);
      vo(firstId + '.pick', { now: 1 });
    });
  });

  /* ---------- タイトル・遊び方・記録・ポーズ ---------- */
  function refreshTitle() {
    $('ver').textContent = 'ver ' + VERSION;
    const lab = (id, on, a) => {
      const e = $(id);
      if (e) { e.textContent = a + (on ? '' : ' オフ'); e.style.opacity = on ? 1 : 0.6; }
    };
    lab('bVoice', SV.voice, '🗣️ こえ'); lab('bSfx', SV.sfx, '🔊 おと'); lab('bBgm', SV.bgm, '🎵 BGM');
    lab('pVoice', SV.voice, '🗣️ こえ'); lab('pSfx', SV.sfx, '🔊 おと'); lab('pBgm', SV.bgm, '🎵 BGM');
  }

  function renderHow() {
    const IL = $('itemLeg');
    IL.innerHTML = '';
    ITEM_KEYS.forEach(id => {
      const it = ITEMS[id];
      const d = document.createElement('div');
      d.style.setProperty('--tc', it.c);
      d.innerHTML = `<span>${it.e}</span><div><b>${it.n}</b><br>${it.d}</div>`;
      IL.appendChild(d);
    });

    const L = $('legend');
    L.innerHTML = '';
    Object.keys(TT).filter(k => TT[k].d).forEach(k => {
      const d = document.createElement('div');
      d.style.setProperty('--tc', TT[k].c === 'rainbow' ? '#c39bff' : TT[k].c);
      d.innerHTML = `<span>${TT[k].e}</span>${TT[k].d}`;
      L.appendChild(d);
    });
    [
      ['🔢', '#ff9f1c', 'そすうマス：ばんごうが そすう（2・3・5・7…）の マス。とまると ⭐+1'],
      ['🌟', '#ffe066', 'ラッキースター：ろうかに ひかる⭐が しゅつげん！ とおるだけで ⭐+3 ゲット！'],
      ['👻', '#b79cff', 'ろうかおばけ：であったら みぎか ひだりを えらぼう。あたりなら おばけの ほしを ぜんぶ もらえる'],
      ['🎮', '#ff8fab', 'ミニゲーム：9しゅるいで みんな どうじに しょうぶ！ タイトルからも すぐ あそべるよ'],
    ].forEach(([e, c, s]) => {
      const d = document.createElement('div');
      d.style.setProperty('--tc', c);
      d.innerHTML = `<span>${e}</span>${s}`;
      L.appendChild(d);
    });
    document.querySelectorAll('.credit').forEach(e => { e.textContent = 'こえ：' + (window.VOICE_CREDIT || ''); });
  }

  function renderRec() {
    const w = Object.entries(SV.wins).sort((a, b) => b[1] - a[1]);
    let h = `あそんだ かいすう：<b>${SV.plays}</b> かい<br>ひとりで あそんだ ときの さいこう：<b>${SV.best ? SV.best + ' ターン' : 'まだ ないよ'}</b><br><br><b>🏆 かった かいすう</b><br>`;
    h += w.length ? w.map(([n, c]) => `${n}：${'🏆'.repeat(Math.min(c, 10))} ${c}かい`).join('<br>') : 'まだ ないよ';
    if (SV.hist.length) {
      h += '<br><br><b>📅 さいきんの ゲーム</b><br>' + SV.hist.slice(0, 8).map(x => `${x.d}　${x.n}にん　${x.n > 1 ? x.w + ' の かち' : x.t + 'ターン'}`).join('<br>');
    }
    $('recL').innerHTML = h;
  }

  /* ---------- ミニゲームパーティー選択画面（タイトルから即プレイ！） ---------- */
  function renderMiniMembers() {
    const box = $('mgMembers');
    if (!box) return;
    const list = selectedMembers();
    box.innerHTML = '';
    list.forEach(s => {
      const m = MEMBER_BY[s.id];
      const chip = document.createElement('div');
      chip.className = 'mgchip';
      chip.style.setProperty('--c', m.col);
      chip.innerHTML = `<img alt="" src="${m.img || ''}"><span>${(s.cpu ? '🤖' : '') + m.name}</span>`;
      box.appendChild(chip);
    });
  }

  function openMiniMenu(speak) {
    if (!selectedMembers().length) {
      SV.roster.ken = 'human';
      persist();
    }
    renderMiniMembers();
    const listEl = $('miniList');
    if (listEl) {
      listEl.innerHTML = '';
      MINI.forEach(m => {
        const b = document.createElement('button');
        b.className = 'mgcard';
        const isNew = m.k >= 6;
        b.innerHTML = `<div class="mgt">${m.t}${isNew ? '<span class="mgnew">NEW!</span>' : ''}</div><div class="mgd">${m.d}</div>`;
        b.addEventListener('click', () => {
          audioOn();
          SFX.pick();
          $('miniMenu').classList.remove('on');
          SG.miniGame({
            forcedKey: m.k,
            standalone: true,
            onDone: () => openMiniMenu(false),
          });
        });
        listEl.appendChild(b);
      });
    }
    $('miniMenu').classList.add('on');
    if (speak) vo('z.mplay');
  }

  const click = (id, fn) => $(id).addEventListener('click', e => { audioOn(); fn(e); });
  click('bPlay', () => { renderSetup(); $('setup').classList.add('on'); SFX.good(); bgmOn(); vo('z.who'); });
  click('bMini', () => { SFX.good(); bgmOn(); openMiniMenu(true); });
  click('bMiniMem', () => { renderSetup(); $('setup').classList.add('on'); SFX.pick(); vo('z.who'); });
  click('bMiniRand', () => {
    SFX.fanfare('n');
    $('miniMenu').classList.remove('on');
    SG.miniGame({ standalone: true, onDone: () => openMiniMenu(false) });
  });
  click('bGo', () => {
    persist();
    if ($('miniMenu').classList.contains('on')) {
      $('setup').classList.remove('on');
      renderMiniMembers();
      SFX.good();
      return;
    }
    SFX.fanfare('n');
    startGame();
  });
  click('bHow', () => { renderHow(); $('how').classList.add('on'); });
  click('bPHow', () => { renderHow(); $('how').classList.add('on'); });
  click('bRec', () => { renderRec(); $('rec').classList.add('on'); });

  const tgV = () => { SV.voice = !SV.voice; persist(); refreshTitle(); if (SV.voice) vo('z.on'); else hush(); };
  const tgS = () => { SV.sfx = !SV.sfx; persist(); refreshTitle(); SFX.tick(); };
  const tgB = () => { SV.bgm = !SV.bgm; persist(); refreshTitle(); if (SV.bgm) bgmOn(); else bgmOff(); };
  click('bVoice', tgV); click('pVoice', tgV);
  click('bSfx', tgS); click('pSfx', tgS);
  click('bBgm', tgB); click('pBgm', tgB);

  function pauseGame() {
    if ((SG.state !== 'play' && SG.state !== 'mini') || SG.paused) return;
    SG.paused = true;
    refreshTitle();
    $('pause').classList.add('on');
    hush();
  }
  function resumeGame() {
    SG.paused = false;
    $('pause').classList.remove('on');
  }
  click('bPause', () => { pauseGame(); vo('z.pause'); });
  click('bResume', () => { resumeGame(); vo('z.resume'); });
  click('bQuit', goTitle);
  click('bOver', () => { if (SG.state !== 'play') return; setOver(!CAM.over); SFX.whoosh(); });
  click('bAgain', startGame);
  click('bMem', () => { goTitle(); renderSetup(); $('setup').classList.add('on'); });
  click('bRTitle', goTitle);

  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => {
    $(b.dataset.close).classList.remove('on');
    if (b.dataset.close === 'setup' && $('miniMenu').classList.contains('on')) {
      if (!selectedMembers().length) { SV.roster.ken = 'human'; persist(); }
      renderMiniMembers();
    }
  }));
  document.addEventListener('touchmove', e => { if (!e.target.closest || !e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pauseGame(); hush(); bgmOff(); }
    else if (SV.bgm && SG.AC) bgmOn();
  });
  addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase();
    if ((k === ' ' || k === 'enter') && $('rollBox').classList.contains('on')) { e.preventDefault(); $('bRoll').click(); }
    if (k === 'escape') { SG.paused ? resumeGame() : pauseGame(); }
  });

  /* ---------- 画面リサイズ・アイコン生成 ---------- */
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? Math.min(95, (2 * Math.atan(Math.tan(1.1 / 2) / camera.aspect) * 180) / Math.PI) : 60;
    camera.updateProjectionMatrix();
    dCam.aspect = w / h;
    dCam.fov = dCam.aspect < 1 ? Math.min(70, (2 * Math.atan(Math.tan(0.52 / 2) / dCam.aspect) * 180) / Math.PI) : 30;
    dCam.updateProjectionMatrix();
    mapResize();
  }
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 250));

  try {
    const c = document.createElement('canvas'); c.width = c.height = 180;
    const g = c.getContext('2d');
    g.fillStyle = '#2f5d4a'; g.fillRect(0, 0, 180, 180);
    g.fillStyle = '#fffdf6'; rrect(g, 40, 40, 100, 100, 22); g.fill();
    g.fillStyle = '#e2483d'; g.beginPath(); g.arc(90, 90, 20, 0, 7); g.fill();
    g.fillStyle = '#ffe066'; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.fillText('すごろく', 90, 30);
    const l = document.createElement('link'); l.rel = 'apple-touch-icon'; l.href = c.toDataURL('image/png');
    document.head.appendChild(l);
  } catch (e) {}

  /* ---------- メインアニメーションループ ---------- */
  let CLK = 0, last = performance.now(), fpsAcc = 0, fpsN = 0, mapT = 0;

  function frame(ts) {
    requestAnimationFrame(frame);
    let dt = (ts - last) / 1000;
    last = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    const T = ts / 1000;

    if (!SG.paused) {
      const d = dt * FAST;
      CLK += d;
      if (SG.G && SG.G.ghost) SG.updGhost(d, T);
      updTween(d);
      for (let i = PEOPLE.length - 1; i >= 0; i--) PEOPLE[i] && PEOPLE[i].update(d);
      updConfetti(d);
      updFish(dt);
      updBonusStars(T);
      updSky(dt, !!(SG.G && SG.G.fever > 0));
      for (const s of SPR) {
        const occ = SG.G && SG.G.players.some(q => !q.done && q.idx === s.t.i);
        s.k = damp(s.k === undefined ? 1 : s.k, occ ? 0.45 : 1, 6, dt);
        s.o.position.y = s.y + Math.sin(T * 2 + s.ph) * 0.12 + (1 - s.k) * 0.9;
        s.o.scale.setScalar((s.spin ? 1.6 : 0.85) * s.k);
        if (s.spin) s.o.rotation.y = T * 2 + s.ph;
      }
      if (SG.G && SG.state === 'play') {
        const cur = SG.G.players[SG.G.cur];
        if (cur && !cur.done) {
          MARK.position.copy(headPos(cur, 0.95));
          MARK.position.y += Math.sin(T * 5) * 0.1;
          MARK.rotation.y = T * 3;
          MARK.material.color.set(cur.col);
        }
        SG.G.players.forEach(pl => {
          pl.ring.material.opacity = pl === cur && !pl.done ? 0.7 + Math.sin(T * 8) * 0.3 : 0.9;
          pl.env.rotation.y = T * 2;
        });
      }
      if (toastT > 0) {
        toastT -= dt;
        if (toastT <= 0) $('toast').classList.remove('on');
      }
    }

    updCamera(dt, T);
    updBubbles(dt);
    updTags();
    mapT += dt;
    if (mapT > 0.05) { mapT = 0; drawMap(T); }

    renderer.autoClear = true;
    renderer.render(scene, camera);
    if (SG.DICE_VIS) {
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(dScene, dCam);
      renderer.autoClear = true;
    }

    fpsAcc += dt; fpsN++;
    if (fpsAcc > 2) {
      const avg = fpsAcc / fpsN;
      if (avg > 0.024 && SG.PR > 1) { SG.PR = Math.max(1, SG.PR - 0.25); renderer.setPixelRatio(SG.PR); resize(); }
      fpsAcc = 0; fpsN = 0;
    }
  }

  Object.assign(SG, {
    bigText, toast, card, choose, countPop, ptext,
    bubble, clearBubbles, talk, say, plSay, nv,
    gainStars, updFeverUI, updPlayers, mapResize, refreshTitle, openMiniMenu,
  });

  /* ---------- デバッグ用ハンドル ---------- */
  window.__S = {
    warp(pi, idx, letter) {
      const pl = SG.G.players[pi];
      pl.idx = idx;
      pl.letter = letter || null;
      pl.env.visible = !!letter;
      if (letter) pl.env.geometry = SG.ENV_GEO[letter];
      SG.layoutAll(true);
      updPlayers();
    },
    get G() { return SG.G; },
    TILES, POSTI: SG.POSTI, GOALI: SG.GOALI, DBGD: SG.DBGD, BSTARS,
    startGame, goTitle, setOver, CAM, openMiniMenu,
    get state() { return SG.state; },
    get paused() { return SG.paused; },
    VLOG, VMISS, VC, VARS, vo, mini: SG.miniGame, voiceLeft, active,
    get clk() { return CLK; },
    get AC() { return SG.AC; },
  };

  /* ---------- 初期化＆開始 ---------- */
  preloadVoices();
  buildWorld();
  buildPost();
  buildBoard();
  makePortraits();
  resize();
  refreshTitle();
  renderHow();
  requestAnimationFrame(frame);
})();
