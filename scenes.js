/* حكاية — رسام المشاهد: رسم محلي بالكود (بدون أي خدمة خارجية) */
(() => {
  'use strict';
  const PAL_N = { wall1: '#232a52', wall2: '#3b3a68', floor1: '#7a523d', floor2: '#5d3c2e', sky: '#141a38', warm: '#ffd88a' };
  const PAL_D = { wall1: '#cfe4f4', wall2: '#eef6fc', floor1: '#c99a6b', floor2: '#a97b52', sky: '#bfe0f7', warm: '#ffe08a' };
  const SKIN = { child: '#eec39a', mother: '#e8b48a', father: '#d8a377', grandma: '#e6c1a0', friend: '#c98d5e', teacher: '#dcae86' };
  const SHIRT = { child: '#5aa0d8', mother: '#c2708c', father: '#4d7f9e', grandma: '#9b8ac4', friend: '#e0a33c', teacher: '#6a9e7a' };
  const HAIR = { child: '#3a2a24', mother: '#2f2320', father: '#2b2320', grandma: '#cfcac6', friend: '#241d1a', teacher: '#3b2f2a' };
  const P = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  function room(ctx, W, H, p, night) {
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    g.addColorStop(0, p.wall1); g.addColorStop(1, p.wall2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const fg = ctx.createLinearGradient(0, H * 0.70, 0, H);
    fg.addColorStop(0, p.floor1); fg.addColorStop(1, p.floor2);
    ctx.fillStyle = fg; ctx.fillRect(0, H * 0.70, W, H * 0.30);
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(0, H * 0.695, W, H * 0.012);
    if (night) {
      for (let i = 0; i < 9; i++) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(W * (0.06 + i * 0.1), H * (0.06 + (i % 3) * 0.05), 2.2, 0, 7); ctx.fill(); }
    }
  }

  function windowBox(ctx, W, H, p, night, x, y, w, h) {
    ctx.fillStyle = night ? '#141a38' : '#bfe0f7'; P(ctx, x, y, w, h, 6); ctx.fill();
    ctx.fillStyle = night ? '#26305e' : '#9fd0f5'; P(ctx, x + 6, y + 6, w - 12, h - 12, 4); ctx.fill();
    if (night) {
      ctx.fillStyle = p.warm; ctx.beginPath(); ctx.arc(x + w * 0.42, y + h * 0.38, h * 0.16, 0, 7); ctx.fill();
      ctx.fillStyle = '#26305e'; ctx.beginPath(); ctx.arc(x + w * 0.50, y + h * 0.32, h * 0.14, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      [[0.2, 0.25], [0.72, 0.2], [0.8, 0.62], [0.25, 0.7]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(x + w * a, y + h * b, 2.4, 0, 7); ctx.fill(); });
    } else {
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x + w * 0.72, y + h * 0.3, h * 0.13, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      [[0.25, 0.3, 16], [0.5, 0.42, 12], [0.3, 0.62, 14]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(x + w * a, y + h * b, r, 0, 7); ctx.fill(); });
    }
    ctx.strokeStyle = night ? '#e8d7b8' : '#f6efe2'; ctx.lineWidth = 9;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  }

  function lamp(ctx, x, y, s, p) {
    const g = ctx.createRadialGradient(x, y - 30 * s, 5, x, y - 30 * s, 190 * s);
    g.addColorStop(0, 'rgba(255,214,140,.42)'); g.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 200 * s, y - 230 * s, 400 * s, 400 * s);
    ctx.fillStyle = '#6b4436'; P(ctx, x - 34 * s, y - 10 * s, 68 * s, 120 * s, 6); ctx.fill();
    ctx.fillStyle = '#5a3a2e'; P(ctx, x - 26 * s, y + 18 * s, 52 * s, 6 * s, 3); ctx.fill();
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(x - 4 * s, y - 62 * s, 8 * s, 54 * s);
    ctx.fillStyle = p.warm; ctx.beginPath();
    ctx.moveTo(x - 36 * s, y - 62 * s); ctx.lineTo(x + 36 * s, y - 62 * s); ctx.lineTo(x + 24 * s, y - 104 * s); ctx.lineTo(x - 24 * s, y - 104 * s);
    ctx.closePath(); ctx.fill();
  }
  window.HekayaScenes = { room, windowBox, lamp, PAL_N, PAL_D, SKIN, SHIRT, HAIR, P };
})();
