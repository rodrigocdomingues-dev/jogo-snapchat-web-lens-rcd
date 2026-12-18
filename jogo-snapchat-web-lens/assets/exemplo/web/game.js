// Exemplo: toque no ponto antes que o tempo acabe. 8 acertos vencem.
(function () {
  'use strict';
  const GOAL = 8, TIME = 12, R = 70;
  let state, left, hits, endT, x, y;

  function move() { x = 140 + Math.random() * 440; y = 450 + Math.random() * 450; }
  function reset(next) { state = next; left = TIME; hits = 0; endT = 0; move(); }

  window.runGame({
    files: [],                       // nomes das imagens em tex/, sem .png
    colors: ['#3a2a7c', '#2f7f9f', '#1f1a40'],
    init() { reset('ready'); },
    down(px, py) {
      if (state === 'win' || state === 'over') { if (endT > 1) reset('play'); return; }
      if (state === 'ready') state = 'play';
      if (Math.hypot(px - x, py - y) > R + 20) return;
      hits++; move();
      if (hits >= GOAL) state = 'win';
    },
    step(dt) {
      if (state === 'play') { left -= dt; if (left <= 0) { left = 0; state = 'over'; } }
      else if (state !== 'ready') endT += dt;
    },
    draw(ctx) {
      const label = window.label;
      label(ctx, hits + '/' + GOAL + '   ' + Math.ceil(left) + 's', 360, 280, 56);
      if (state === 'ready') label(ctx, 'Tap the dot!', 360, 360, 44);
      if (state === 'ready' || state === 'play') {
        ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = '#ffd23f'; ctx.fill();
        ctx.lineWidth = 10; ctx.strokeStyle = '#1e1e1e'; ctx.stroke();
      } else {
        label(ctx, state === 'win' ? 'You win!' : 'Time is up', 360, 620, 72);
        if (endT > 1) label(ctx, 'Tap to play again', 360, 730, 40);
      }
    },
    demo(f) { if (f % 14 === 7 && (state === 'ready' || state === 'play')) this.down(x, y); },
    info: () => ({ state, hits, left })
  });
})();
