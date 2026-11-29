/**
 * エフェクト（紙ふぶき・キラキラ・浮かぶ数字・波紋）
 */
(function (global) {
  'use strict';

  const canvas = document.getElementById('fx');
  const ctx = canvas.getContext('2d');
  const COLORS = ['#ff5c8a', '#ff9f43', '#ffd23f', '#4cd964', '#2ed3b7', '#33b5ff', '#7c6cff', '#e05bff', '#ffffff'];
  const FONT = '"Hiragino Maru Gothic ProN", "M PLUS Rounded 1c", sans-serif';
  const MAX_PARTS = 450;

  let W = 0;
  let H = 0;
  const parts = [];
  let running = false;
  let last = 0;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function resize() {
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    W = global.innerWidth;
    H = global.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  global.addEventListener('resize', resize);
  resize();

  function spawn(p) {
    if (parts.length >= MAX_PARTS) parts.shift();
    parts.push(p);
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(loop);
    }
  }

  function starPath(r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? r : r * 0.45;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
  }

  function draw(p, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    switch (p.kind) {
      case 'glyph':
        ctx.font = `800 ${p.size}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.strokeText(p.text, 0, 0);
        ctx.fillText(p.text, 0, 0);
        break;
      case 'rect':
        ctx.scale(1, Math.cos(p.flip));
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        break;
      case 'star':
        starPath(p.size / 2);
        ctx.fill();
        break;
      default:
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(3, (now - last) / 16.67);
    last = now;
    ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0 || p.y > H + 60) {
        parts.splice(i, 1);
        continue;
      }
      const drag = Math.pow(p.drag, dt);
      p.vx *= drag;
      p.vy = p.vy * drag + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.flip += 0.15 * dt;
      draw(p, Math.min(1, p.life / p.fade));
    }
    if (parts.length) {
      requestAnimationFrame(loop);
    } else {
      running = false;
      ctx.clearRect(0, 0, W, H);
    }
  }

  /**
   * 1点からはじけるエフェクト
   * @param {number} x
   * @param {number} y
   * @param {object} o オプション
   */
  function burst(x, y, o = {}) {
    const {
      count = 14,
      speed = [3, 9],
      glyphs = null,
      kinds = ['star', 'circle', 'rect'],
      gravity = 0.18,
      size = [8, 18],
      life = [40, 80],
      colors = COLORS,
    } = o;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = rnd(speed[0], speed[1]);
      const useGlyph = glyphs && glyphs.length && Math.random() < 0.6;
      spawn({
        kind: useGlyph ? 'glyph' : pick(kinds),
        text: useGlyph ? pick(glyphs) : '',
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 2,
        g: gravity,
        drag: 0.97,
        rot: rnd(0, Math.PI * 2),
        vr: useGlyph ? rnd(-0.08, 0.08) : rnd(-0.25, 0.25),
        flip: rnd(0, 6),
        size: useGlyph ? rnd(size[0] + 12, size[1] + 18) : rnd(size[0], size[1]),
        color: pick(colors),
        life: rnd(life[0], life[1]),
        fade: 20,
      });
    }
  }

  /** 上から降ってくる紙ふぶき（level が大きいほど派手） */
  function confetti(level = 1) {
    const n = level >= 3 ? 170 : level >= 2 ? 110 : 60;
    for (let i = 0; i < n; i++) {
      const isGlyph = Math.random() < 0.3;
      spawn({
        kind: isGlyph ? 'glyph' : pick(['rect', 'rect', 'star']),
        text: isGlyph ? pick('0123456789'.split('')) : '',
        x: rnd(0, W),
        y: rnd(-H * 0.4, -10),
        vx: rnd(-1.5, 1.5),
        vy: rnd(2, 5),
        g: 0.05,
        drag: 0.995,
        rot: rnd(0, Math.PI * 2),
        vr: rnd(-0.15, 0.15),
        flip: rnd(0, 6),
        size: isGlyph ? rnd(18, 34) : rnd(8, 16),
        color: pick(COLORS),
        life: rnd(130, 220),
        fade: 40,
      });
    }
    if (level >= 3) {
      // 花火を何発か打ち上げる
      for (let k = 0; k < 4; k++) {
        setTimeout(() => {
          burst(rnd(W * 0.15, W * 0.85), rnd(H * 0.15, H * 0.5), {
            count: 40, speed: [4, 11], glyphs: '0123456789★'.split(''), gravity: 0.12, life: [50, 90],
          });
        }, 250 + k * 320);
      }
    }
  }

  /** ボタンから数字がふわっと浮かぶ */
  function floatText(x, y, text, color) {
    const el = document.createElement('span');
    el.className = 'float-num';
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.color = color;
    el.style.setProperty('--dx', rnd(-40, 40) + 'px');
    document.body.appendChild(el);
    const remove = () => el.remove();
    el.addEventListener('animationend', remove);
    setTimeout(remove, 1500);
  }

  /** ボタンに波紋を出す */
  function ripple(btn, x, y) {
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 1.5;
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.width = s.style.height = size + 'px';
    s.style.left = (x - r.left - size / 2) + 'px';
    s.style.top = (y - r.top - size / 2) + 'px';
    btn.appendChild(s);
    setTimeout(() => s.remove(), 600);
  }

  /** 背景にふわふわ流れる数字を作る */
  function initBackground(container) {
    const chars = '0123456789+−×÷=π'.split('');
    const n = global.innerWidth > 900 ? 26 : 18;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.textContent = pick(chars);
      s.style.left = rnd(0, 96) + '%';
      s.style.fontSize = rnd(22, 76) + 'px';
      s.style.color = pick(COLORS);
      s.style.animationDuration = rnd(16, 34) + 's';
      s.style.animationDelay = -rnd(0, 34) + 's';
      container.appendChild(s);
    }
  }

  global.FX = { burst, confetti, floatText, ripple, initBackground, COLORS };
})(window);
