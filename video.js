/* حكاية — تركيب الفيديو في المتصفح: canvas + الصوت + MediaRecorder */
(() => {
  'use strict';
  let W = 1280, H = 720;

  function pickMime() {
    const cands = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=h264,aac',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    if (!window.MediaRecorder) return '';
    let probe = null;
    try {
      const c = document.createElement('canvas');
      c.width = 32; c.height = 32;
      probe = c.captureStream(1);
    } catch (e) { return ''; }
    for (const m of cands) {
      if (!MediaRecorder.isTypeSupported(m)) continue;
      try { const r = new MediaRecorder(probe, { mimeType: m }); r.stop && r.stop(); return m; }
      catch (e) { /* النوع مش مدعوم فعليًا */ }
    }
    return '';
  }

  function wrapText(ctx, text, maxW) {
    const words = text.split(/\s+/).filter(Boolean);
    const lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawTitle(ctx, t, title, child) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#12132b'); g.addColorStop(1, '#2b2350');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) {
      const x = (i * 97) % W, y = (i * 53) % (H * 0.75);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.5 * Math.abs(Math.sin(i + t))) + ')';
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill();
    }
    const K = W / 1280;
    ctx.fillStyle = '#ffe6a6'; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.30, (52 + Math.sin(t * 1.2) * 4) * K, 0, 7); ctx.fill();
    ctx.fillStyle = '#2b2350'; ctx.beginPath(); ctx.arc(W * 0.52, H * 0.285, 46, 0, 7); ctx.fill();
    ctx.textAlign = 'center'; ctx.direction = 'rtl';
    ctx.fillStyle = '#fff6e8';
    ctx.font = '700 ' + Math.round(58 * K) + 'px Tajawal, system-ui, sans-serif';
    ctx.fillText(title, W / 2, H * 0.56);
    ctx.font = '500 ' + Math.round(34 * K) + 'px Tajawal, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,246,232,.75)';
    ctx.fillText('حكاية ' + (child || ''), W / 2, H * 0.66);
  }

  function drawEnd(ctx, t, moral) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1a1b3d'); g.addColorStop(1, '#3b2a4a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.direction = 'rtl';
    ctx.fillStyle = '#ffe6a6';
    ctx.font = '700 72px Tajawal, system-ui, sans-serif';
    ctx.fillText('النهاية', W / 2, H * 0.44);
    if (moral) {
      ctx.font = '500 32px Tajawal, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,246,232,.85)';
      const lines = wrapText(ctx, moral, W * 0.78);
      lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, W / 2, H * 0.58 + i * 46));
    }
    ctx.font = '500 26px Tajawal, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,246,232,.5)';
    ctx.fillText('حكاية', W / 2, H * 0.90);
  }

  function drawScene(ctx, sc, tLocal, dur) {
    const k = tLocal / dur;
    const zoom = 1.02 + 0.06 * k;
    const panX = (k - 0.5) * 26;
    ctx.save();
    ctx.translate(W / 2 + panX, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2);
    window.HekayaScenes.render(ctx, W, H, sc);
    ctx.restore();
    // caption
    if (sc.text) {
      const a = Math.min(1, Math.min(tLocal, dur - tLocal) / 0.5);
      ctx.globalAlpha = Math.max(0, a);
      const KS = W / 1280;
      const fs = Math.round(30 * KS);
      const lines = wrapText(Object.assign(ctx, { font: '500 ' + fs + 'px Tajawal, system-ui, sans-serif' }) && ctx, sc.text, W * 0.82).slice(0, 3);
      const boxH = Math.round((34 + lines.length * 44) * (W / 1280));
      ctx.fillStyle = 'rgba(12,10,28,.55)';
      ctx.beginPath(); ctx.roundRect(W * 0.07, H - boxH - 26, W * 0.86, boxH, 18); ctx.fill();
      ctx.textAlign = 'center'; ctx.direction = 'rtl';
      ctx.fillStyle = '#fff6e8'; ctx.font = '500 ' + fs + 'px Tajawal, system-ui, sans-serif';
      const lh = Math.round(44 * (W / 1280));
      lines.forEach((l, i) => ctx.fillText(l, W / 2, H - boxH + Math.round(20 * (W / 1280)) + i * lh));
      ctx.globalAlpha = 1;
    }
  }

  function probeDuration(blob) {
    return new Promise((res) => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      let done = false;
      const finish = (d) => { if (done) return; done = true; try { URL.revokeObjectURL(v.src); } catch (e) {} res(d); };
      v.onloadedmetadata = () => finish(isFinite(v.duration) ? v.duration : 0);
      v.onerror = () => finish(0);
      v.src = URL.createObjectURL(blob);
      setTimeout(() => finish(isFinite(v.duration) ? v.duration : 0), 4000);
    });
  }

  async function record(opts) {
    if (opts.ratio === '9:16') { W = 720; H = 1280; } else { W = 1280; H = 720; }
    const { title, child, moral, scenes, audioBlob, onProgress, maxSeconds, canvas } = opts;
    const mime = opts.mime || pickMime();
    if (!mime) throw new Error('المتصفح ده مش بيدعم تسجيل الفيديو.');
    const cv = canvas || document.createElement('canvas');
    cv.width = W; cv.height = H;
    if (!cv.isConnected) {
      cv.style.cssText = 'position:fixed;left:-10000px;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none';
      document.body.appendChild(cv);
    }
    const ctx = cv.getContext('2d');
    const actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') {
      await Promise.race([actx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1200))]);
    }
    const buf = audioBlob ? await actx.decodeAudioData(await audioBlob.arrayBuffer()) : null;
    const audioDur = buf ? buf.duration : (maxSeconds || 20);
    const sceneDur = Math.max(3, Math.min(9, audioDur / Math.max(1, (scenes || []).length)));

    const dest = actx.createMediaStreamDestination();
    // بعض المتصفحات (زي سفاري) مبتدعمش captureStream(0)+requestFrame، فبنستخدم 30 إطار/ثانية
    if (typeof cv.captureStream !== 'function') {
      throw new Error('المتصفح ده مش بيدعم تسجيل فيديو من الصفحة. جرّب كروم على أندرويد أو كروم على الكمبيوتر.');
    }
    let stream, vt = null;
    try {
      stream = cv.captureStream(0);
      vt = stream.getVideoTracks()[0];
      if (!vt || typeof vt.requestFrame !== 'function') { stream = cv.captureStream(30); vt = null; }
    } catch (e) {
      stream = cv.captureStream(30);
      vt = null;
    }
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));

    let rec;
    try {
      rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2600000 });
    } catch (e) {
      throw new Error('المتصفح ده مش قادر يسجل فيديو. جرّب متصفح تاني (كروم على أندرويد مثلًا).');
    }
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };

    const titleDur = 2.6, endDur = 3.0;
    const bodyDur = maxSeconds ? Math.min(maxSeconds, audioDur) : audioDur;
    const total = titleDur + bodyDur + endDur;

    let src = null;
    if (buf) { src = actx.createBufferSource(); src.buffer = buf; src.connect(dest); }

    // منع قفل الشاشة أثناء التسجيل (لو المتصفح بيدعمه)
    let wake = null;
    try { if (navigator.wakeLock && navigator.wakeLock.request) wake = await navigator.wakeLock.request('screen'); } catch (e) {}

    let hidden = false;
    const onHide = () => { if (document.visibilityState === 'hidden') hidden = true; };
    document.addEventListener('visibilitychange', onHide);

    const t0 = performance.now();
    rec.start(250);
    if (src) src.start(actx.currentTime + titleDur);
    if (maxSeconds && src) { try { src.stop(actx.currentTime + titleDur + bodyDur); } catch (e) {} }

    await new Promise((resolve, reject) => {
      const loop = () => {
        const el = (performance.now() - t0) / 1000;
        if (el < titleDur) drawTitle(ctx, el, title, child);
        else if (el < titleDur + bodyDur) {
          const tBody = el - titleDur;
          const idx = Math.min((scenes || []).length - 1, Math.floor(tBody / sceneDur));
          const sc = (scenes && scenes[idx]) || { kind: 'bedroom' };
          drawScene(ctx, sc, tBody - idx * sceneDur, sceneDur);
        } else if (el < total) drawEnd(ctx, el - titleDur - bodyDur, moral);
        else { drawEnd(ctx, 0, moral); }
        if (hidden) { document.removeEventListener('visibilitychange', onHide); try { rec.stop(); } catch (e) {} try { if (src) src.stop(); } catch (e) {} try { actx.close(); } catch (e) {} reject(new Error('ساب التطبيق في النص. سيب الشاشة مفتوحة وجرب تاني.')); return; }
        if (vt && vt.requestFrame) { try { vt.requestFrame(); } catch (e) {} }
        onProgress && onProgress(Math.min(1, el / total));
        if (el >= total) { document.removeEventListener('visibilitychange', onHide); resolve(); return; }
        setTimeout(loop, 33);
      };
      loop();
    });

    await new Promise((r) => setTimeout(r, 350));
    rec.stop();
    const blob = await new Promise((res) => { rec.onstop = () => res(new Blob(chunks, { type: mime.split(';')[0] })); });
    try { if (src) src.stop(); } catch (e) {}
    actx.close();
    try { if (wake && wake.release) await wake.release(); } catch (e) {}
    const measured = await probeDuration(blob);
    if (measured > 0 && measured < total * 0.8 && !/webm/.test(mime) && !opts.mime) {
      // mp4 بمدة غلط → نجرب webm، ولو طلع فاضي نرجع لملف mp4 الأصلي
      try {
        const again = await record(Object.assign({}, opts, { mime: 'video/webm;codecs=vp9,opus' }));
        if (again.blob && again.blob.size > 1000) return again;
      } catch (e) { /* نكمل بالملف الأول */ }
    }
    return { blob, mime, seconds: total, measured };
  }

  window.HekayaVideo = { record, pickMime, W, H };
})();
