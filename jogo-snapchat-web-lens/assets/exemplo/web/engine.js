// Shared Web Lens shell: logical 720x1280 screen, painted background (no camera in Web Lenses), pointer input, loop.
// A game is { files, colors, init(tex), step(dt), draw(ctx, view), down/move/up(x, y), demo(frame), info() }.
window.runGame = function (game) {
  'use strict';
  const W = 720, H = 1280;
  const canvas = document.getElementById('app'), ctx = canvas.getContext('2d');
  const view = { s: 1, ox: 0, oy: 0, cw: 0, ch: 0, top: 0, bottom: H, left: 0, right: W };
  let last = null, manual = false, finger = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(window.innerWidth * dpr), ch = Math.round(window.innerHeight * dpr);
    canvas.width = cw; canvas.height = ch;
    const s = Math.min(cw / W, ch / H), ox = (cw - W * s) / 2, oy = (ch - H * s) / 2;
    Object.assign(view, { s, ox, oy, cw, ch, top: -oy / s, bottom: (ch - oy) / s, left: -ox / s, right: (cw - ox) / s });
  }

  function render() {
    const g = ctx.createLinearGradient(0, 0, 0, view.ch);
    g.addColorStop(0, game.colors[0]); g.addColorStop(0.55, game.colors[1]); g.addColorStop(1, game.colors[2]);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = g; ctx.fillRect(0, 0, view.cw, view.ch);
    ctx.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    for (let i = 0; i < 28; i++) { ctx.beginPath(); ctx.arc((i * 263) % W, (i * 397) % H, 10 + (i * 17) % 34, 0, 7); ctx.fill(); }
    game.draw(ctx, view);
  }

  function point(ev) {
    const r = canvas.getBoundingClientRect();
    return [((ev.clientX - r.left) * view.cw / r.width - view.ox) / view.s, ((ev.clientY - r.top) * view.ch / r.height - view.oy) / view.s];
  }
  canvas.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (finger !== null) return; finger = ev.pointerId; const p = point(ev); if (game.down) game.down(p[0], p[1]); });
  canvas.addEventListener('pointermove', (ev) => { if (ev.pointerId !== finger || !game.move) return; const p = point(ev); game.move(p[0], p[1]); });
  const release = (canceled) => (ev) => { if (ev.pointerId !== finger) return; finger = null; const p = point(ev); if (game.up) game.up(p[0], p[1], canceled); };
  window.addEventListener('pointerup', release(false));
  window.addEventListener('pointercancel', release(true));
  window.addEventListener('resize', resize);

  function frame(now) {
    if (manual) return;
    game.step(last === null ? 0 : Math.max(0, Math.min(0.1, (now - last) / 1000)));
    last = now;
    render();
    requestAnimationFrame(frame);
  }

  const tex = {};
  let left = game.files.length;
  const start = () => { game.init(tex); resize(); requestAnimationFrame(frame); };
  for (const name of game.files) {
    const img = new Image();
    img.onload = () => { if (--left === 0) start(); };
    img.src = window.TEX_PATHS[name];   // tex.js lists every file (EasyLens needs explicit references)
    img.onerror = () => console.error('imagem nao carregou: ' + name);
    tex[name] = img;
  }
  if (!game.files.length) start();   // game drawn with shapes only

  // test hook: deterministic frames for testing and for the preview video
  window.__game = {
    info: () => game.info(),
    frame: (dt, f) => { manual = true; if (f !== undefined) game.demo(f); game.step(dt); render(); }
  };
};

// draw helpers. rot = degrees counter-clockwise
window.sprite = function (ctx, img, x, y, w, h, rot, flipX) {
  ctx.save(); ctx.translate(x, y);
  if (rot) ctx.rotate(-rot * Math.PI / 180);
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
};
window.label = function (ctx, text, x, y, size) {
  ctx.save();
  ctx.font = '800 ' + size + 'px "Arial Rounded MT Bold", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.17; ctx.strokeStyle = '#1e1e1e'; ctx.fillStyle = '#fff';
  ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
  ctx.restore();
};
