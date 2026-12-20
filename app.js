/* حكاية — قصص أطفال بالعامية المصرية. تطبيق ثابت، من غير سيرفر. */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const API = 'https://generativelanguage.googleapis.com/v1beta/models';
  const TTS_MODEL = 'gemini-2.5-flash-preview-tts';

  /* ---------------- settings ---------------- */
  const DEFAULTS = { key: '', voice: 'Charon' };
  const loadSettings = () => {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem('hekaya.settings') || '{}')); }
    catch { return { ...DEFAULTS }; }
  };
  let S = loadSettings();
  // ترقية: الأصوات النسائية القديمة تتحول للصوت الرجالي الافتراضي
  (function migrateVoice() {
    const old = ['Leda', 'Kore', 'Aoede'];
    if (!S.voice || old.indexOf(S.voice) >= 0) {
      S.voice = 'Charon';
      try { localStorage.setItem('hekaya.settings', JSON.stringify(S)); } catch (e) {}
    }
  })();
  const saveSettings = () => localStorage.setItem('hekaya.settings', JSON.stringify(S));
  const NO_KEY_MSG = 'الصوت الرجالي محتاج مفتاح Gemini — شغّالين دلوقتي بصوت المتصفح كاحتياطي. حط المفتاح من ⚙️.';

  /* ---------------- toast ---------------- */
  let toastT;
  function toast(msg, ms = 3200) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.hidden = true; }, ms);
  }

  /* ---------------- idb ---------------- */
  let dbp;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('hekaya', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('stories')) d.createObjectStore('stories', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('audio')) d.createObjectStore('audio', { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function idbPut(store, val) {
    const d = await db();
    return new Promise((res, rej) => {
      const tx = d.transaction(store, 'readwrite');
      tx.objectStore(store).put(val);
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
  }
  async function idbGet(store, key) {
    const d = await db();
    return new Promise((res, rej) => {
      const tx = d.transaction(store, 'readonly');
      const rq = tx.objectStore(store).get(key);
      rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error);
    });
  }
  async function idbAll(store) {
    const d = await db();
    return new Promise((res, rej) => {
      const tx = d.transaction(store, 'readonly');
      const rq = tx.objectStore(store).getAll();
      rq.onsuccess = () => res(rq.result || []); rq.onerror = () => rej(rq.error);
    });
  }
  async function idbDel(store, key) {
    const d = await db();
    return new Promise((res, rej) => {
      const tx = d.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
  }

  /* ---------------- views ---------------- */
  function show(id) {
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + id));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function apiError(r) {
    let detail = '';
    try { const j = await r.json(); detail = j?.error?.message || ''; } catch {}
    if (r.status === 429) return 'الحد المجاني لـ Google خلص مؤقتًا. استنى دقيقة وجرب تاني، أو غيّر الموديل من الإعدادات.';
    if (r.status === 503 || r.status === 500) return 'سيرفر جوجل مزحوم دلوقتي. جرب تاني بعد شوية.';
    if (r.status === 400 && /API key/i.test(detail)) return 'المفتاح مش مظبوط. راجع المفتاح في الإعدادات.';
    if (r.status === 403) return 'المفتاح مش مسموح له. اتأكد إنه مفتاح Google AI Studio صحيح.';
    return 'حصلت مشكلة من جوجل (' + r.status + '). ' + (detail ? detail.slice(0, 140) : 'جرب تاني.');
  }

  /* ---------------- TTS ---------------- */
  function splitSentences(text) {
    const parts = text.replace(/\r/g, '').split(/(?<=[.!؟…])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    const chunks = []; let cur = '';
    for (const p of parts) {
      if ((cur + ' ' + p).length > 1100 && cur) { chunks.push(cur.trim()); cur = p; }
      else cur += (cur ? ' ' : '') + p;
    }
    if (cur.trim()) chunks.push(cur.trim());
    return chunks;
  }

  function wavFromParts(parts, rate) {
    const len = parts.reduce((a, b) => a + b.length, 0);
    const header = new ArrayBuffer(44);
    const v = new DataView(header);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + len, true); w(8, 'WAVE');
    w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, len, true);
    return new Blob([header].concat(parts), { type: 'audio/wav' });
  }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function synthesize(text, voice, onProgress) {
    const chunks = splitSentences(text);
    const bufs = []; let rate = 24000;
    for (let i = 0; i < chunks.length; i++) {
      onProgress && onProgress(i + 1, chunks.length);
      const body = {
        contents: [{ parts: [{ text: `اقرأ النص ده بصوت دافئ هادي بالعامية المصرية، زي أم بتحكي لابنها قبل النوم، ببطء وبحنية:\n${chunks[i]}` }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } }
        }
      };
      const r = await fetch(`${API}/${TTS_MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': S.key },
        body: JSON.stringify(body)
      });
      if (!r.ok) throw new Error(await apiError(r));
      const d = await r.json();
      const part = d?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
      if (!part) throw new Error('الصوت مرجعش من جوجل.');
      const m = /rate=(\d+)/.exec(part.inlineData.mimeType || '');
      if (m) rate = parseInt(m[1], 10);
      bufs.push(b64ToBytes(part.inlineData.data));
    }
    return wavFromParts(bufs, rate);
  }

  /* ---------------- player ---------------- */
  // مفتاح الكاش مربوط بالصوت: تغيير الصوت يولّد صوت جديد بدل ما يشغّل القديم
  const audioKey = (id) => id + '@' + (S.voice || 'Charon');
  let actx = null, src = null, playing = false, usingSpeech = false;
  let audioEl = null, audioUrl = null;
  function stopAudio() {
    if (audioEl) { try { audioEl.pause(); } catch (e) {} }
    if (src) { try { src.stop(); } catch (e) {} src = null; }
    if (usingSpeech) { try { speechSynthesis.cancel(); } catch (e) {} usingSpeech = false; }
    playing = false;
    $('#btnPlay').hidden = false; $('#btnStop').hidden = true;
  }

  function playWithElement(blob) {
    return new Promise((resolve, reject) => {
      if (!audioEl) {
        audioEl = new Audio();
        audioEl.setAttribute('playsinline', '');
        audioEl.preload = 'auto';
        document.body.appendChild(audioEl);
        audioEl.addEventListener('ended', () => { playing = false; $('#btnPlay').hidden = false; $('#btnStop').hidden = true; });
      }
      if (audioUrl) { try { URL.revokeObjectURL(audioUrl); } catch (e) {} }
      audioUrl = URL.createObjectURL(blob);
      audioEl.src = audioUrl;
      const p = audioEl.play();
      if (!p || !p.then) { resolve(); return; }
      p.then(() => resolve()).catch((e) => reject(e));
    });
  }

  async function playWithWebAudio(blob) {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') {
      await Promise.race([actx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
    }
    const buf = await actx.decodeAudioData(await blob.arrayBuffer());
    src = actx.createBufferSource();
    src.buffer = buf;
    src.connect(actx.destination);
    src.onended = () => { if (src) { playing = false; $('#btnPlay').hidden = false; $('#btnStop').hidden = true; src = null; } };
    src.start();
  }

  async function playBlob(blob) {
    stopAudio();
    $('#btnPlay').hidden = true; $('#btnStop').hidden = false;
    playing = true;
    try {
      await playWithElement(blob);
    } catch (e) {
      try {
        await playWithWebAudio(blob);
      } catch (e2) {
        playing = false;
        $('#btnPlay').hidden = false; $('#btnStop').hidden = true;
        throw new Error('المتصفح مش قادر يشغّل الصوت. جرّب تضغط اسمع تاني، أو استخدم صوت المتصفح.');
      }
    }
  }
  function speakFallback(text) {
    const u = new SpeechSynthesisUtterance(text);
    const vs = speechSynthesis.getVoices();
    const ar = vs.find((v) => /ar[-_]EG/i.test(v.lang)) || vs.find((v) => /^ar/i.test(v.lang));
    if (ar) u.voice = ar;
    u.lang = ar ? ar.lang : 'ar-EG';
    u.rate = 0.92; u.pitch = 1.02;
    u.onend = () => { usingSpeech = false; $('#btnPlay').hidden = false; $('#btnStop').hidden = true; };
    usingSpeech = true;
    $('#btnPlay').hidden = true; $('#btnStop').hidden = false;
    speechSynthesis.speak(u);
  }

  /* ---------------- current story ---------------- */
  let current = null;   // {id,title,story,moral,child,age,topic,scenes,createdAt}
  let currentAudio = null;
  let abortCtl = null;

  function renderStory(rec, audioBlob) {
    current = rec; currentAudio = audioBlob || null;
    $('#storyTitle').textContent = rec.title;
    $('#storyMeta').textContent = rec.curated
      ? `${rec.child} · ${rec.topic}${rec.minutes ? ' · ' + rec.minutes + ' دقايق' : ''}`
      : `${rec.child} · ${rec.age} سنين · ${rec.topic}`;
    $('#storyText').textContent = rec.story;
    $('#moralLine').textContent = rec.moral ? '🌟 ' + rec.moral : '';
    $('#moralLine').hidden = !rec.moral;
    const sb = $('#srcBox');
    if (sb) {
      if (rec.sources && rec.sources.length) {
        $('#srcList').innerHTML = '';
        rec.sources.forEach((s) => { const li = document.createElement('li'); li.textContent = s; $('#srcList').appendChild(li); });
        $('#noteList').innerHTML = '';
        (rec.notes || []).forEach((s) => { const li = document.createElement('li'); li.textContent = s; $('#noteList').appendChild(li); });
        sb.hidden = false;
      } else { sb.hidden = true; }
    }
    $('#audioState').textContent = audioBlob ? 'الصوت جاهز ومحفوظ على جهازك.' : '';
    renderScenes(rec.scenes || []);
    renderPackage(rec);
    $('#videoBox').hidden = true;
    $('#videoState').textContent = '';
    $('#btnPlay').textContent = audioBlob ? '▶️ اسمع القصة' : '🔊 اسمع القصة (بيتجهز أول مرة)';
    $('#btnPlay').hidden = false; $('#btnStop').hidden = true;
    show('story');
  }

  function renderPackage(rec) {
    if (!window.HekayaUpload) return;
    const pkg = window.HekayaUpload.build(rec);
    $('#pkgText').textContent = window.HekayaUpload.asText(pkg);
    const pv = $('#thumbPreview');
    try {
      const cv = window.HekayaThumb.make({ title: pkg.thumbnailText || rec.title, child: rec.child, topic: rec.topic, scene: (rec.scenes || [])[1] || (rec.scenes || [])[0] });
      pv.width = 640; pv.height = 360;
      pv.getContext('2d').drawImage(cv, 0, 0, 640, 360);
    } catch (e) {}
  }

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function safeName(s) {
    return String(s || 'hekaya').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40);
  }

  function renderScenes(scenes) {
    const box = $('#sceneStrip');
    box.innerHTML = '';
    if (!scenes.length || !window.HekayaScenes) return;
    scenes.slice(0, 8).forEach((sc) => {
      const cv = document.createElement('canvas');
      cv.width = 320; cv.height = 180;
      try { window.HekayaScenes.render(cv.getContext('2d'), 320, 180, sc); } catch (e) {}
      box.appendChild(cv);
    });
  }

  let lastVideo = null;

  async function makeVideo(short) {
    if (!current) return;
    if (!window.HekayaVideo) { toast('مكوّن الفيديو مش محمّل.'); return; }
    const btn = $('#btnVideo'), btnS = $('#btnVideoShort');
    btn.disabled = true; if (btnS) btnS.disabled = true;
    $('#videoBox').hidden = true;
    try {
      const blobAudio = currentAudio || (S.key ? await ensureAudio() : null);
      $('#videoState').textContent = 'بنصوّر الفيديو… سيب الشاشة مفتوحة ومتسيبش التطبيق لحد ما يخلص.';
      const res = await window.HekayaVideo.record({
        title: current.title, child: current.child, moral: current.moral,
        scenes: current.scenes || [], audioBlob: blobAudio,
        maxSeconds: short ? 30 : 0,
        ratio: ($('#videoRatio') && $('#videoRatio').value) || '16:9',
        onProgress: (p) => { $('#videoState').textContent = 'بنصوّر الفيديو… ' + Math.round(p * 100) + '%'; }
      });
      lastVideo = res;
      const ext = res.mime.startsWith('video/mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(res.blob);
      const v = $('#videoPreview');
      v.src = url;
      const dl = $('#videoDownload');
      dl.href = url;
      dl.download = ('hekaya-' + (current.title || 'story')).replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) + '.' + ext;
      dl.textContent = '⬇️ نزّل الفيديو (' + ext.toUpperCase() + ' · ' + (res.blob.size / 1048576).toFixed(1) + ' ميجا)';
      if (!res.blob.size) throw new Error('الملف طلع فاضي. المتصفح ده مش قادر يسجل فيديو — جرب من تليفون تاني.');
      if (res.measured && res.measured < res.seconds * 0.5) throw new Error('الفيديو طلع ناقص (المدة ' + res.measured.toFixed(1) + ' ثانية من ' + Math.round(res.seconds) + '). المتصفح ده مش بيسجل فيديو صح — جرّب من تليفونك.');
      $('#videoBox').hidden = false;
      $('#videoState').textContent = 'الفيديو جاهز.';
      const durOff = res.measured && res.measured < res.seconds * 0.8;
      $('#videoMeta').textContent = 'المدة ' + Math.round(res.seconds) + ' ثانية · النوع ' + res.mime +
        (durOff ? ' · تنبيه: المتصفح ده كتب مدة غلط في الملف، جرّبه على تليفونك.' : '');
    } catch (e) {
      $('#videoState').textContent = 'الفيديو مش اتعمل: ' + e.message;
    } finally {
      btn.disabled = false; if (btnS) btnS.disabled = false;
    }
  }

  async function ensureAudio() {
    if (currentAudio) return currentAudio;
    if (!S.key) throw new Error('محتاج مفتاح Google AI Studio من الإعدادات.');
    $('#audioState').textContent = 'بجهّز الصوت…';
    const blob = await synthesize(current.story, S.voice, (i, n) => {
      $('#audioState').textContent = `بجهّز الصوت… (${i}/${n})`;
    });
    currentAudio = blob;
    try {
      await idbPut('audio', { id: audioKey(current.id), blob });
      current.hasAudio = true;
      await idbPut('stories', current);
      $('#audioState').textContent = 'الصوت جاهز ومحفوظ على جهازك.';
    } catch (e) {
      $('#audioState').textContent = 'الصوت جاهز، بس مساحة الجهاز مش كفاية لحفظه. هيشتغل دلوقتي وهيتولد تاني لما تحتاجه.';
    }
    return blob;
  }

  /* ---------------- library ---------------- */
  /* ---------------- مرجع الصحابة ---------------- */
  let refCat = 'all';
  let refQuery = '';
  let entryRec = null;
  let entryCur = null;
  let entryAudio = null;

  function normAr(x) {
    return (x || '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[\u064B-\u0652\u0640]/g, '').replace(/\s+/g, ' ').trim();
  }

  function renderChips() {
    const box = $('#refChips');
    if (!box || !window.HEKAYA_REF_CATS) return;
    box.innerHTML = '';
    window.HEKAYA_REF_CATS.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (refCat === c.key ? ' on' : '');
      b.textContent = c.label;
      b.onclick = () => { refCat = c.key; renderChips(); renderSahaba(); };
      box.appendChild(b);
    });
  }

  function renderSahaba() {
    const box = $('#sahabaList');
    if (!box || !window.HEKAYA_REF) return;
    const q = normAr(refQuery);
    const list = window.HEKAYA_REF.filter((e) => {
      if (refCat !== 'all' && e.cat !== refCat) return false;
      if (!q) return true;
      return normAr(e.name + ' ' + e.nasab).indexOf(q) >= 0;
    });
    box.innerHTML = '';
    const cnt = $('#refCount');
    if (cnt) cnt.textContent = list.length + ' من ' + window.HEKAYA_REF.length + ' مدخل';
    list.forEach((e) => {
      const el = document.createElement('div');
      el.className = 'sa-item';
      el.innerHTML = '<span class="ic">🕌</span><span class="info"><span class="t"></span><span class="d"></span></span><span class="ic">›</span>';
      el.querySelector('.t').textContent = e.name;
      el.querySelector('.d').textContent = (e.islam || '') + (e.death ? ' · ' + e.death : '');
      el.onclick = () => openEntry(e);
      box.appendChild(el);
    });
    if (!list.length) box.innerHTML = '<p class="empty">مفيش نتايج بالاسم ده.</p>';
  }

  async function openEntry(e) {
    if (!$('#view-entry')) return;
    const catLabel = ((window.HEKAYA_REF_CATS || []).find((c) => c.key === e.cat) || {}).label || '';
    $('#entryName').textContent = e.name;
    $('#entryNasab').textContent = e.nasab;
    $('#entryMeta').textContent = [catLabel, e.islam ? 'الإسلام: ' + e.islam : '', e.death ? 'الوفاة: ' + e.death : ''].filter(Boolean).join(' · ');
    const bio = $('#entryBio'); bio.innerHTML = '';
    (e.bio || []).forEach((t) => { const li = document.createElement('li'); li.textContent = t; bio.appendChild(li); });
    const src = $('#entrySrc'); src.innerHTML = '';
    (e.sources || []).forEach((t) => { const li = document.createElement('li'); li.textContent = t; src.appendChild(li); });
    const nt = $('#entryNotes'); nt.innerHTML = '';
    (e.notes || []).forEach((t) => { const li = document.createElement('li'); li.textContent = t; nt.appendChild(li); });
    $('#entryNotesBox').hidden = !(e.notes && e.notes.length);
    const st = (window.HEKAYA_SAHABA || []).find((x) => x.id === e.storyId);
    const sb = $('#btnEntryStory');
    sb.hidden = !st;
    sb.onclick = () => { if (st) openSahaba(st); };
    entryCur = e;
    entryRec = { id: 'ref-' + e.id, title: e.name, story: e.name + '. ' + (e.bio || []).join(' ') };
    entryAudio = null;
    $('#entryAudioState').textContent = '';
    $('#btnEntryPlay').textContent = '🔊 اسمع';
    try { const a = await idbGet('audio', audioKey(entryRec.id)); if (a && a.blob) { entryAudio = a.blob; $('#entryAudioState').textContent = 'الصوت محفوظ على جهازك.'; } } catch (err) {}
    stopAudio();
    show('entry');
  }

  async function openSahaba(s) {
    const rec = {
      id: 'sa-' + s.id, title: s.title, story: s.story, moral: '',
      child: s.person, topic: s.tag, age: 'للكبار', minutes: s.minutes,
      scenes: s.scenes || [], sources: s.sources || [], notes: s.notes || [],
      curated: true, createdAt: Date.now(), hasAudio: false
    };
    const a = await idbGet('audio', audioKey(rec.id));
    renderStory(rec, a ? a.blob : null);
  }

  function entryScenes(e) {
    const kinds = ['oldtown', 'mosque', 'desert', 'mosque'];
    const props = [['door', 'palm'], ['palm'], ['rock'], []];
    const out = [{ text: e.name + ' — ' + (e.nasab || ''), kind: 'mosque', night: false, props: [], people: [], empty: true }];
    (e.bio || []).slice(0, 4).forEach((t, i) => {
      out.push({ text: t, kind: kinds[i % 4], night: i === 3, props: props[i % 4], people: [], empty: true });
    });
    out.push({ text: 'المصادر كاملة في مدخل «' + e.name + '» على تطبيق حكاية.', kind: 'mosque', night: true, props: [], people: [], empty: true });
    return out;
  }

  async function makeEntryVideo() {
    if (!entryCur || !entryRec) return;
    if (!window.HekayaVideo) { toast('مكوّن الفيديو مش محمّل.'); return; }
    const btn = $('#btnEntryVideo');
    btn.disabled = true;
    $('#entryVideoBox').hidden = true;
    try {
      let audio = entryAudio;
      if (!audio && S.key) {
        $('#entryVideoState').textContent = 'بنجهّز الصوت الأول…';
        audio = await synthesize(entryRec.story, S.voice, (i, n) => {
          $('#entryVideoState').textContent = 'بنجهّز الصوت… (' + i + '/' + n + ')';
        });
        entryAudio = audio;
        try { await idbPut('audio', { id: audioKey(entryRec.id), blob: audio }); } catch (e) {}
      }
      if (!audio) { $('#entryVideoState').textContent = NO_KEY_MSG; return; }
      $('#entryVideoState').textContent = 'بنصوّر الفيديو… سيب الشاشة مفتوحة.';
      const res = await window.HekayaVideo.record({
        title: entryCur.name, child: entryCur.nasab, moral: '',
        scenes: entryScenes(entryCur), audioBlob: audio,
        ratio: ($('#entryRatio') && $('#entryRatio').value) || '16:9',
        onProgress: (p) => { $('#entryVideoState').textContent = 'بنصوّر الفيديو… ' + Math.round(p * 100) + '%'; }
      });
      const ext = res.mime.startsWith('video/mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(res.blob);
      $('#entryVideoPreview').src = url;
      const dl = $('#entryVideoDownload');
      dl.href = url;
      dl.download = ('hekaya-' + entryCur.name).replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) + '.' + ext;
      dl.textContent = '⬇️ نزّل الفيديو (' + ext.toUpperCase() + ' · ' + (res.blob.size / 1048576).toFixed(1) + ' ميجا)';
      if (!res.blob.size) throw new Error('الملف طلع فاضي. المتصفح ده مش قادر يسجل فيديو.');
      if (res.measured && res.measured < res.seconds * 0.5) throw new Error('الفيديو طلع ناقص (المدة ' + res.measured.toFixed(1) + ' ثانية من ' + Math.round(res.seconds) + '). المتصفح ده مش بيسجل فيديو صح — جرّب من تليفونك.');
      $('#entryVideoBox').hidden = false;
      $('#entryVideoState').textContent = 'الفيديو جاهز.';
      $('#entryVideoMeta').textContent = 'المدة ' + Math.round(res.seconds) + ' ثانية · النوع ' + res.mime;
    } catch (e) {
      $('#entryVideoState').textContent = 'الفيديو مش اتعمل: ' + e.message;
    } finally {
      btn.disabled = false;
    }
  }

  /* ---------------- settings sheet ---------------- */
  function openSheet() {
    $('#apiKey').value = S.key;
    $('#voice').value = S.voice;
    $('#sheet').hidden = false;
    showDiag();
    const vs = speechSynthesis.getVoices ? speechSynthesis.getVoices() : [];
    const ar = vs.filter((v) => /^ar/i.test(v.lang));
    $('#voiceSupport').textContent = ar.length
      ? 'صوت المتصفح العربي متاح كبديل: ' + ar.map((v) => v.name).slice(0, 2).join(' / ')
      : 'مفيش صوت عربي في المتصفح ده — الصوت هييجي من جوجل.';
  }
  function closeSheet() { $('#sheet').hidden = true; }

  async function showDiag() {
    const el = $('#diag');
    if (!el) return;
    const parts = [];
    parts.push('المتصفح: ' + (navigator.userAgent || '').slice(0, 90));
    parts.push('تسجيل فيديو: ' + (window.MediaRecorder ? 'متاح' : 'غير متاح') + (window.HekayaVideo ? ' · النوع: ' + (window.HekayaVideo.pickMime() || 'مفيش') : ''));
    parts.push('صوت: ' + ((window.AudioContext || window.webkitAudioContext) ? 'متاح' : 'غير متاح'));
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const e = await navigator.storage.estimate();
        parts.push('مساحة: ' + Math.round((e.usage || 0) / 1048576) + ' ميجا مستخدمة من ' + Math.round((e.quota || 0) / 1048576) + ' ميجا');
      }
    } catch (e) {}
    el.textContent = parts.join('\n');
  }

  /* ---------------- install ---------------- */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); installEvt = e; showInstallBar();
  });
  function showInstallBar() {
    if (document.querySelector('.install')) return;
    const bar = document.createElement('div');
    bar.className = 'install';
    bar.innerHTML = '<p>ثبّت «حكاية» على شاشة الموبايل تبقى زي أي تطبيق.</p><button>تثبيت</button>';
    bar.querySelector('button').onclick = async () => {
      if (installEvt) { installEvt.prompt(); installEvt = null; bar.remove(); }
    };
    document.body.appendChild(bar);
    setTimeout(() => bar.remove(), 12000);
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  if (isIOS && !window.navigator.standalone) {
    setTimeout(() => {
      if (document.querySelector('.install')) return;
      const bar = document.createElement('div');
      bar.className = 'install';
      bar.innerHTML = '<p>على الآيفون: زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية».</p>';
      document.body.appendChild(bar);
      setTimeout(() => bar.remove(), 12000);
    }, 3500);
  }

  /* ---------------- wiring ---------------- */
  document.addEventListener('DOMContentLoaded', () => {
    $('#btnSettings').onclick = openSheet;
    $('#btnCloseSheet').onclick = closeSheet;
    $('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
    $('#btnSaveSettings').onclick = () => {
      S.key = $('#apiKey').value.trim();
      S.voice = $('#voice').value;
      saveSettings();
      closeSheet();
      toast('اتحفظ ✅');
    };
    $('#btnStoryBack').onclick = () => { stopAudio(); renderSahaba(); show('sahaba'); };
    $('#btnPlay').onclick = async () => {
      try {
        if (currentAudio) { await playBlob(currentAudio); return; }
        if (S.key) {
          const blob = await ensureAudio();
          await playBlob(blob);
        } else {
          $('#audioState').textContent = NO_KEY_MSG;
          speakFallback(current.story);
        }
      } catch (err) {
        $('#audioState').textContent = 'الصوت مش جاهز: ' + err.message;
        if (!S.key) speakFallback(current.story);
      }
    };
    $('#btnStop').onclick = stopAudio;
    $('#btnPkg').onclick = () => {
      if (!current || !window.HekayaUpload) return;
      const pkg = window.HekayaUpload.build(current);
      downloadBlob(new Blob([window.HekayaUpload.asText(pkg)], { type: 'text/plain;charset=utf-8' }), 'hekaya-upload-' + safeName(current.title) + '.txt');
      toast('باكدج الرفع اتنزّل');
    };
    $('#btnThumb').onclick = () => {
      if (!current || !window.HekayaThumb) return;
      const pkg = window.HekayaUpload.build(current);
      const cv = window.HekayaThumb.make({ title: pkg.thumbnailText || current.title, child: current.child, topic: current.topic, scene: (current.scenes || [])[1] || (current.scenes || [])[0] });
      cv.toBlob((b) => downloadBlob(b, 'hekaya-thumb-' + safeName(current.title) + '.png'), 'image/png');
      toast('الغلاف اتنزّل');
    };
    $('#btnVideo').onclick = () => makeVideo(false);
    $('#btnVideoShort').onclick = () => makeVideo(true);

    const rs = $('#refSearch');
    if (rs) rs.oninput = (ev) => { refQuery = ev.target.value; renderSahaba(); };
    const ev = $('#btnEntryVideo');
    if (ev) ev.onclick = makeEntryVideo;
    const eb = $('#btnEntryBack');
    if (eb) eb.onclick = () => { stopAudio(); renderSahaba(); show('sahaba'); };
    const ep = $('#btnEntryPlay');
    if (ep) ep.onclick = async () => {
      if (!entryRec) return;
      try {
        if (entryAudio) { await playBlob(entryAudio); return; }
        if (!S.key) { $('#entryAudioState').textContent = NO_KEY_MSG; speakFallback(entryRec.story); return; }
        const blob = await synthesize(entryRec.story, S.voice, (i, n) => {
          $('#entryAudioState').textContent = 'بجهّز الصوت… (' + i + '/' + n + ')';
        });
        entryAudio = blob;
        try { await idbPut('audio', { id: audioKey(entryRec.id), blob }); } catch (err) {}
        $('#entryAudioState').textContent = 'الصوت جاهز ومحفوظ على جهازك.';
        await playBlob(blob);
      } catch (err) {
        $('#entryAudioState').textContent = 'الصوت مش جاهز: ' + err.message;
        if (!S.key) speakFallback(entryRec.story);
      }
    };

    renderChips();
    renderSahaba();
    show('sahaba');

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    if (speechSynthesis.onvoiceschanged !== undefined) speechSynthesis.onvoiceschanged = () => {};
  });

})();
