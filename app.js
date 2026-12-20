/* حكاية — قصص أطفال بالعامية المصرية. تطبيق ثابت، من غير سيرفر. */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const API = 'https://generativelanguage.googleapis.com/v1beta/models';
  const TTS_MODEL = 'gemini-2.5-flash-preview-tts';

  /* ---------------- settings ---------------- */
  const DEFAULTS = { key: '', voice: 'Leda', model: 'gemini-3.5-flash-lite', autoAudio: true };
  const loadSettings = () => {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem('hekaya.settings') || '{}')); }
    catch { return { ...DEFAULTS }; }
  };
  let S = loadSettings();
  const saveSettings = () => localStorage.setItem('hekaya.settings', JSON.stringify(S));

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

  /* ---------------- prompt ---------------- */
  function buildPrompt(name, age, topic) {
    return `انت كاتب قصص أطفال مصري شاطر، بتكتب للأمهات اللي بيحكوا لولادهم قبل النوم.

اكتب قصة نوم لطفل اسمه «${name}» عنده ${age} سنين، والعبرة منها: ${topic}.

التزم بالقواعد دي حرفيًا:
1. اللغة: عامية مصرية طبيعية زي كلام الأم مع ابنها. ممنوع الفصحى، وممنوع خلط الفصحى بالعامية، وممنوع كلمات صعبة أو غريبة أو مالهاش معنى في العامية.
2. الطول: من ٣٦٠ لـ ٤٠٠ كلمة بالعد. القصة القصيرة مرفوضة. لو كتبت أقل من ٣٦٠ كلمة القصة غلط. الطول ده مهم عشان الصوت يطلع حوالي ٣ دقايق، فطوّل في الوصف والحوار مش في الحشو.
3. «${name}» هو بطل القصة، واسمه يتكرر ٤ مرات على الأقل بشكل طبيعي.
4. مناسب لسنه: جمل قصيرة، حوار بين ${name} ومامته أو حد بيحبه، تفاصيل من البيت المصري (أوضة، سجادة، شباك، مطبخ).
5. في نص القصة مشكلة صغيرة، و${name} هو اللي يحلها بنفسه أو يعترف بالحق.
6. النهاية هادية وبطيئة ومريحة تساعد على النوم. العبرة توصل من غير وعظ مباشر ومن غير كلمة «العبرة».
7. ممنوع خوف أو عنف أو موت أو وحوش. ممنوع إيموجي جوه النص. ممنوع أي إشارة إن القصة دي من ذكاء اصطناعي.
8. العنوان قصير وحلو (من ٤ لـ ٦ كلمات).
9. قسّم القصة لـ ٧ مشاهد بالترتيب (٦ لو القصة قصيرة)، كل مشهد جملة أو جملتين من نص القصة نفسه.
10. لكل مشهد اختار من القوايم دي بالظبط:
   kind: bedroom أو kitchen أو street أو garden أو school أو park
   night: true أو false
   people: من شخص لاتنين، كل واحد {role, expr, pose}
      role: child أو mother أو father أو grandma أو friend أو teacher
      expr: happy أو sad أو scared أو surprised أو calm أو proud أو sleep
      pose: stand أو sit أو walk أو sleep
   props: من غير تكرار، من: car, vase, book, ball, door, moon
   «${name}» لازم يكون role=child في كل مشهد تقريبًا.
11. ورشّح باكدج يوتيوب: عنوان فيديو جذاب من غير كذب ولا مبالغة (أقل من ٧٠ حرف)، ووصف من ٣ لـ٤ سطور فيه ملخص القصة والعبرة + هاشتاجات، و٥ لـ٨ وسوم قصيرة، ونص غلاف من ٣ لـ٥ كلمات يشد النظر.

رجّع JSON بس، من غير أي كلام قبله أو بعده.`;
  }

  const SCHEMA = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      story: { type: 'string' },
      moral_line: { type: 'string' },
      yt: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
          thumbnail_text: { type: 'string' }
        },
        required: ['title', 'description', 'tags', 'thumbnail_text']
      },
      scenes: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            text: { type: 'string' },
            kind: { type: 'string', enum: ['bedroom', 'kitchen', 'street', 'garden', 'school', 'park'] },
            night: { type: 'boolean' },
            people: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  role: { type: 'string', enum: ['child', 'mother', 'father', 'grandma', 'friend', 'teacher'] },
                  expr: { type: 'string', enum: ['happy', 'sad', 'scared', 'surprised', 'calm', 'proud', 'sleep'] },
                  pose: { type: 'string', enum: ['stand', 'sit', 'walk', 'sleep'] }
                },
                required: ['role', 'expr', 'pose']
              }
            },
            props: { type: 'array', items: { type: 'string' } }
          },
          required: ['text', 'kind', 'night', 'people', 'props']
        }
      }
    },
    required: ['title', 'story', 'moral_line', 'yt', 'scenes'],
    propertyOrdering: ['title', 'story', 'moral_line', 'yt', 'scenes']
  };

  /* ---------------- gemini text ---------------- */
  async function generateStory(name, age, topic, signal) {
    const models = [...new Set([S.model, 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'])];
    let lastErr;
    for (const m of models) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try { return await callModel(m, name, age, topic, signal); }
        catch (e) {
          lastErr = e;
          if (signal && signal.aborted) throw e;
          if (/مفتاح|الحد المجاني|مش مسموح/.test(e.message)) throw e;
          if (attempt < 3) await new Promise((r) => setTimeout(r, 1200 * attempt));
        }
      }
    }
    throw lastErr;
  }

  async function callModel(model, name, age, topic, signal) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 95000);
    if (signal) signal.addEventListener('abort', () => ctl.abort());
    const body = {
      contents: [{ role: 'user', parts: [{ text: buildPrompt(name, age, topic) }] }],
      generationConfig: {
        temperature: 1.0,
        responseMimeType: 'application/json',
        responseSchema: SCHEMA,
        maxOutputTokens: 4096
      }
    };
    let r;
    try {
      r = await fetch(`${API}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': S.key },
        body: JSON.stringify(body),
        signal: ctl.signal
      });
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('الموديل اتأخر أوي. جرب تاني، أو اختار الموديل السريع من الإعدادات.');
      throw new Error('مش قادر أوصل لجوجل. اتأكد من النت وجرب تاني.');
    } finally { clearTimeout(timer); }
    if (!r.ok) throw new Error(await apiError(r));
    const d = await r.json();
    const txt = d?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
    if (!txt.trim()) throw new Error('مفيش قصة رجعت من الموديل. جرب تاني.');
    let out;
    try { out = JSON.parse(txt); }
    catch { out = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); }
    out.story = (out.story || '').trim();
    if (!out.story) throw new Error('القصة رجعت فاضية. جرب تاني.');
    return out;
  }

  async function extendStory(out, name, signal, attempt = 1) {
    const words = out.story.split(/\s+/).filter(Boolean).length;
    if (words >= 330) return out;
    try {
      const body = {
        contents: [{ role: 'user', parts: [{ text: `القصة دي لطفل اسمه «${name}»:

${out.story}

طوّلها لـ ٣٧٠–٤٠٠ كلمة بالظبط، بنفس العامية المصرية ونفس الأحداث، وزوّد تفاصيل وحوار من غير أي حشو ومن غير تغيير النهاية الهادية. ممنوع فصحى. رجّع JSON فيه story بس.` }] }],
        generationConfig: { temperature: 0.9, responseMimeType: 'application/json', responseSchema: { type: 'object', properties: { story: { type: 'string' } }, required: ['story'] }, maxOutputTokens: 4096 }
      };
      const r = await fetch(`${API}/gemini-3.5-flash-lite:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': S.key },
        body: JSON.stringify(body), signal
      });
      if (!r.ok) { if (r.status >= 500 && attempt < 3) { await new Promise((x) => setTimeout(x, 1500)); return extendStory(out, name, signal, attempt + 1); } return out; }
      const d = await r.json();
      const txt = d?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
      const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      const longer = (j.story || '').trim();
      if (longer.split(/\s+/).filter(Boolean).length > words) out.story = longer;
    } catch (e) { /* نسيب القصة الأصلية زي ما هي */ }
    return out;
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
    const del = $('#btnDelete'); if (del) del.hidden = !!rec.curated;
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
      await idbPut('audio', { id: current.id, blob });
      current.hasAudio = true;
      await idbPut('stories', current);
      $('#audioState').textContent = 'الصوت جاهز ومحفوظ على جهازك.';
    } catch (e) {
      $('#audioState').textContent = 'الصوت جاهز، بس مساحة الجهاز مش كفاية لحفظه. هيشتغل دلوقتي وهيتولد تاني لما تحتاجه.';
    }
    return blob;
  }

  /* ---------------- library ---------------- */
  function renderSahaba() {
    const box = $('#sahabaList');
    if (!box || !window.HEKAYA_SAHABA) return;
    box.innerHTML = '';
    window.HEKAYA_SAHABA.filter((s) => !s.draft).forEach((s) => {
      const el = document.createElement('div');
      el.className = 'sa-item';
      el.innerHTML = '<span class="ic">🕌</span><span class="info"><span class="t"></span><span class="d"></span></span><span class="ic">›</span>';
      el.querySelector('.t').textContent = s.title;
      el.querySelector('.d').textContent = s.person + ' · ' + s.tag + ' · ' + s.minutes + ' دقايق';
      el.onclick = () => openSahaba(s);
      box.appendChild(el);
    });
    if (!box.children.length) box.innerHTML = '<p class="empty">مفيش قصص متاحة دلوقتي.</p>';
  }

  async function openSahaba(s) {
    const rec = {
      id: 'sa-' + s.id, title: s.title, story: s.story, moral: '',
      child: s.person, topic: s.tag, age: 'للكبار', minutes: s.minutes,
      scenes: s.scenes || [], sources: s.sources || [], notes: s.notes || [],
      curated: true, createdAt: Date.now(), hasAudio: false
    };
    const a = await idbGet('audio', rec.id);
    renderStory(rec, a ? a.blob : null);
  }

  async function renderLibrary() {
    const list = (await idbAll('stories')).sort((a, b) => b.createdAt - a.createdAt);
    const box = $('#libraryList');
    box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = '<p class="empty">لسه مفيش قصص محفوظة. اعمل أول حكاية 🌙</p>';
      return;
    }
    for (const s of list) {
      const el = document.createElement('div');
      el.className = 'lib-item';
      const d = new Date(s.createdAt);
      el.innerHTML = `<span class="emoji">${s.hasAudio ? '🔊' : '📖'}</span>
        <span class="info"><span class="t"></span><span class="d"></span></span>
        <span class="emoji">›</span>`;
      el.querySelector('.t').textContent = s.title;
      el.querySelector('.d').textContent = `${s.child} · ${d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' })}`;
      el.onclick = async () => {
        const a = await idbGet('audio', s.id);
        renderStory(s, a ? a.blob : null);
      };
      box.appendChild(el);
    }
  }

  /* ---------------- flow ---------------- */
  async function onGenerate(e) {
    e.preventDefault();
    if (!S.key) { openSheet(); toast('حط مفتاح Google AI Studio الأول'); return; }
    const name = $('#childName').value.trim();
    if (!name) { $('#childName').focus(); return; }
    const age = $('#childAge').value;
    const topic = ($('#topic').value.trim()) || (document.querySelector('.chip.on')?.dataset.topic) || 'الصدق';

    show('loading');
    $('#loadTitle').textContent = 'بنكتب القصة…';
    $('#loadSub').textContent = 'ثواني وهتبقى جاهزة';
    $('#loadBar').style.width = '12%';
    abortCtl = new AbortController();

    try {
      let out = await generateStory(name, age, topic, abortCtl.signal);
      $('#loadBar').style.width = '45%';
      $('#loadSub').textContent = 'بنكمّل القصة لـ ٣ دقايق…';
      out = await extendStory(out, name, abortCtl.signal);
      $('#loadBar').style.width = '55%';
      const rec = {
        id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        title: out.title || 'حكاية ' + name,
        story: out.story,
        moral: out.moral_line || '',
        yt: out.yt || null,
        scenes: out.scenes || [],
        child: name, age, topic,
        createdAt: Date.now(),
        model: S.model, voice: S.voice,
        hasAudio: false
      };
      await idbPut('stories', rec);
      renderStory(rec, null);

      if (S.autoAudio) {
        $('#loadBar').style.width = '80%';
        show('loading');
        $('#loadTitle').textContent = 'بنجهّز الصوت…';
        $('#loadSub').textContent = 'الصوت بياخد حوالي دقيقة';
        try {
          await ensureAudio();
          show('story');
          $('#loadBar').style.width = '100%';
          toast('القصة جاهزة — اضغط «اسمع القصة» عشان تسمعها', 5000);
        } catch (err) {
          show('story');
          $('#audioState').textContent = 'الصوت مالوش مزاج دلوقتي: ' + err.message + ' — تقدر تسمع بصوت المتصفح.';
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') { show('home'); return; }
      show('home');
      toast(err.message || 'حصلت مشكلة. جرب تاني.', 5200);
    } finally {
      abortCtl = null;
    }
  }

  /* ---------------- settings sheet ---------------- */
  function openSheet() {
    $('#apiKey').value = S.key;
    $('#voice').value = S.voice;
    $('#model').value = S.model;
    $('#autoAudio').checked = !!S.autoAudio;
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
    $('#form').addEventListener('submit', onGenerate);
    $$('.chip').forEach((c) => c.onclick = () => {
      $$('.chip').forEach((x) => x.classList.remove('on'));
      c.classList.add('on');
      $('#topic').value = '';
    });
    $('#topic').addEventListener('input', () => {
      if ($('#topic').value.trim()) $$('.chip').forEach((x) => x.classList.remove('on'));
    });
    $('#btnSettings').onclick = openSheet;
    $('#btnCloseSheet').onclick = closeSheet;
    $('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
    $('#btnSaveSettings').onclick = () => {
      S.key = $('#apiKey').value.trim();
      S.voice = $('#voice').value;
      S.model = $('#model').value;
      S.autoAudio = $('#autoAudio').checked;
      saveSettings();
      updateKeyHint();
      closeSheet();
      toast('اتحفظ ✅');
    };
    $('#btnSahaba').onclick = () => { renderSahaba(); show('sahaba'); };
    $('#btnSahabaBack').onclick = () => show('home');
    $('#btnLibrary').onclick = async () => { await renderLibrary(); show('library'); };
    $('#btnBackHome').onclick = () => show('home');
    $('#btnNew').onclick = () => { stopAudio(); show('home'); };
    $('#btnDelete').onclick = async () => {
      if (!current) return;
      if (!confirm('تمسح القصة دي من جهازك؟')) return;
      stopAudio();
      await idbDel('stories', current.id);
      await idbDel('audio', current.id);
      current = null; currentAudio = null;
      await renderLibrary(); show('library');
    };
    $('#btnPlay').onclick = async () => {
      try {
        if (currentAudio) { await playBlob(currentAudio); return; }
        if (S.key) {
          const blob = await ensureAudio();
          await playBlob(blob);
        } else { speakFallback(current.story); }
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
    $('#btnCancel').onclick = () => { abortCtl && abortCtl.abort(); stopAudio(); show('home'); };
    updateKeyHint();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    if (speechSynthesis.onvoiceschanged !== undefined) speechSynthesis.onvoiceschanged = () => {};
  });

  function updateKeyHint() {
    $('#keyHint').hidden = !!S.key;
  }
})();
