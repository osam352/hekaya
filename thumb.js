/* حكاية — صورة الغلاف 1280×720 بنفس ستايل المشاهد */
(() => {
  'use strict';
  const W = 1280, H = 720;

  function wrap(ctx, text, maxW) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function make(opts) {
    const { title, child, topic, scene } = opts;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    try {
      window.HekayaScenes.render(ctx, W, H, scene || { kind: 'bedroom', night: true });
    } catch (e) {
      ctx.fillStyle = '#232a52'; ctx.fillRect(0, 0, W, H);
    }
    // تعتيم سفلي عشان النص يبان
    const g = ctx.createLinearGradient(0, H * 0.42, 0, H);
    g.addColorStop(0, 'rgba(10,8,26,0)');
    g.addColorStop(0.45, 'rgba(10,8,26,.72)');
    g.addColorStop(1, 'rgba(10,8,26,.94)');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.42, W, H * 0.58);

    // شارة
    ctx.fillStyle = 'rgba(255,214,138,.95)';
    ctx.beginPath(); ctx.roundRect(W - 250, 40, 200, 62, 31); ctx.fill();
    ctx.fillStyle = '#3a2408'; ctx.textAlign = 'center'; ctx.direction = 'rtl';
    ctx.font = '800 34px Tajawal, system-ui, sans-serif';
    ctx.fillText('حكاية', W - 150, 84);

    // العنوان
    ctx.textAlign = 'right'; ctx.direction = 'rtl';
    ctx.fillStyle = '#fff6e8';
    ctx.font = '800 84px Tajawal, system-ui, sans-serif';
    let lines = wrap(ctx, title, W * 0.86).slice(0, 2);
    if (lines.length === 1) { ctx.font = '800 96px Tajawal, system-ui, sans-serif'; lines = wrap(ctx, title, W * 0.86).slice(0, 2); }
    const baseY = H - 140 - (lines.length - 1) * 100;
    lines.forEach((l, i) => {
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillText(l, W - 74, baseY + i * 100 + 6);
      ctx.fillStyle = '#fff6e8';
      ctx.fillText(l, W - 78, baseY + i * 100);
    });

    // سطر صغير
    ctx.font = '600 34px Tajawal, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,246,232,.82)';
    ctx.fillText((child ? 'قصة ' + child : 'قصة') + (topic ? ' · ' + topic : ''), W - 78, H - 56);
    return cv;
  }

  window.HekayaThumb = { make, W, H };
})();
