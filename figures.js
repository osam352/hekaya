/* حكاية — الشخصيات والديكور وتركيب المشهد */
(() => {
  'use strict';
  const S = window.HekayaScenes;
  const { P, SKIN, SHIRT, HAIR } = S;

  function face(ctx, x, y, s, expr, role) {
    const skin = SKIN[role] || SKIN.child, hair = HAIR[role] || HAIR.child;
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(x, y, 34 * s, 0, 7); ctx.fill();
    // hair
    ctx.fillStyle = hair;
    if (role === 'mother' || role === 'grandma') {
      ctx.beginPath(); ctx.arc(x, y - 6 * s, 35 * s, Math.PI, 0); ctx.fill();
      P(ctx, x - 36 * s, y - 12 * s, 18 * s, 54 * s, 9 * s); ctx.fill();
      P(ctx, x + 18 * s, y - 12 * s, 18 * s, 54 * s, 9 * s); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(x, y - 5 * s, 35 * s, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 20 * s, y - 22 * s, 12 * s, 0, 7); ctx.fill();
    }
    // eyes
    ctx.fillStyle = '#2b2320';
    if (expr === 'sleep') {
      ctx.strokeStyle = '#2b2320'; ctx.lineWidth = 3 * s;
      [-1, 1].forEach((d) => { ctx.beginPath(); ctx.arc(x + d * 13 * s, y - 2 * s, 8 * s, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke(); });
    } else {
      const r = expr === 'surprised' ? 7 : 5;
      [-1, 1].forEach((d) => { ctx.beginPath(); ctx.arc(x + d * 13 * s, y, r * s, 0, 7); ctx.fill(); });
      ctx.strokeStyle = '#2b2320'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
      [-1, 1].forEach((d) => {
        const yy = y - (expr === 'surprised' ? 19 : 15) * s;
        const tilt = (expr === 'scared' || expr === 'sad') ? 5 * s : 0;
        ctx.beginPath(); ctx.moveTo(x + d * 20 * s, yy - tilt); ctx.lineTo(x + d * 7 * s, yy + tilt); ctx.stroke();
      });
    }
    // mouth
    ctx.strokeStyle = '#2b2320'; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    if (expr === 'sad' || expr === 'scared') ctx.arc(x, y + 14 * s, 10 * s, 1.15 * Math.PI, 1.85 * Math.PI);
    else if (expr === 'surprised') ctx.ellipse(x, y + 14 * s, 6 * s, 8 * s, 0, 0, 7);
    else if (expr === 'calm' || expr === 'sleep') { ctx.moveTo(x - 8 * s, y + 12 * s); ctx.lineTo(x + 8 * s, y + 12 * s); }
    else ctx.arc(x, y + 6 * s, 12 * s, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
    if (expr === 'happy' || expr === 'proud') {
      ctx.fillStyle = 'rgba(226,120,100,.32)';
      [-1, 1].forEach((d) => { ctx.beginPath(); ctx.arc(x + d * 24 * s, y + 12 * s, 7 * s, 0, 7); ctx.fill(); });
    }
  }

  function person(ctx, x, groundY, s, o) {
    if (o.back) { return personBack(ctx, x, groundY, s, o); }

    const role = o.role || 'child', expr = o.expr || 'happy', pose = o.pose || 'stand';
    const shirt = SHIRT[role] || SHIRT.child;
    const bodyW = 74 * s, bodyH = 92 * s, headR = 34 * s;
    const bodyTop = groundY - bodyH - headR * 1.55;
    // legs
    ctx.fillStyle = '#3f4a6b';
    if (pose === 'sit' || pose === 'sleep') {
      P(ctx, x - bodyW * 0.46, groundY - bodyH * 0.30, bodyW * 0.40, bodyH * 0.30, 12 * s); ctx.fill();
      P(ctx, x + bodyW * 0.06, groundY - bodyH * 0.30, bodyW * 0.40, bodyH * 0.30, 12 * s); ctx.fill();
    } else if (pose === 'walk') {
      P(ctx, x - bodyW * 0.34, groundY - bodyH * 0.55, bodyW * 0.26, bodyH * 0.56, 10 * s); ctx.fill();
      P(ctx, x + bodyW * 0.06, groundY - bodyH * 0.50, bodyW * 0.26, bodyH * 0.52, 10 * s); ctx.fill();
    } else {
      P(ctx, x - bodyW * 0.30, groundY - bodyH * 0.54, bodyW * 0.24, bodyH * 0.55, 10 * s); ctx.fill();
      P(ctx, x + bodyW * 0.06, groundY - bodyH * 0.54, bodyW * 0.24, bodyH * 0.55, 10 * s); ctx.fill();
    }
    // torso
    ctx.fillStyle = shirt;
    const bh = pose === 'sit' ? bodyH * 0.90 : pose === 'sleep' ? bodyH * 0.62 : bodyH;
    P(ctx, x - bodyW / 2, bodyTop + headR * 1.45, bodyW, bh, 24 * s); ctx.fill();
    // arms
    ctx.strokeStyle = shirt; ctx.lineWidth = 15 * s; ctx.lineCap = 'round';
    const sy = bodyTop + headR * 1.75;
    if (pose === 'walk') {
      ctx.beginPath(); ctx.moveTo(x - bodyW * 0.44, sy); ctx.lineTo(x - bodyW * 0.72, sy + 24 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + bodyW * 0.44, sy); ctx.lineTo(x + bodyW * 0.70, sy + 14 * s); ctx.stroke();
    } else if (pose === 'sit') {
      ctx.beginPath(); ctx.moveTo(x - bodyW * 0.44, sy); ctx.lineTo(x - bodyW * 0.60, sy + 40 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + bodyW * 0.44, sy); ctx.lineTo(x + bodyW * 0.60, sy + 40 * s); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(x - bodyW * 0.44, sy); ctx.lineTo(x - bodyW * 0.50, sy + 52 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + bodyW * 0.44, sy); ctx.lineTo(x + bodyW * 0.50, sy + 52 * s); ctx.stroke();
    }
    // head
    face(ctx, x, bodyTop + headR * 0.55, s, expr, role);
  }

  function personBack(ctx, x, groundY, s, o) {
    const role = o.role || 'child';
    const shirt = SHIRT[role] || SHIRT.child, hair = HAIR[role] || HAIR.child;
    const bodyW = 74 * s, bodyH = 92 * s, headR = 34 * s;
    const bodyTop = groundY - bodyH - headR * 1.55;
    const pose = o.pose || 'stand';
    ctx.fillStyle = '#3f4a6b';
    if (pose === 'sit') {
      P(ctx, x - bodyW * 0.46, groundY - bodyH * 0.30, bodyW * 0.40, bodyH * 0.30, 12 * s); ctx.fill();
      P(ctx, x + bodyW * 0.06, groundY - bodyH * 0.30, bodyW * 0.40, bodyH * 0.30, 12 * s); ctx.fill();
    } else {
      P(ctx, x - bodyW * 0.30, groundY - bodyH * 0.54, bodyW * 0.24, bodyH * 0.55, 10 * s); ctx.fill();
      P(ctx, x + bodyW * 0.06, groundY - bodyH * 0.54, bodyW * 0.24, bodyH * 0.55, 10 * s); ctx.fill();
    }
    ctx.fillStyle = shirt;
    const bh = pose === 'sit' ? bodyH * 0.90 : bodyH;
    P(ctx, x - bodyW / 2, bodyTop + headR * 1.45, bodyW, bh, 24 * s); ctx.fill();
    ctx.strokeStyle = shirt; ctx.lineWidth = 15 * s; ctx.lineCap = 'round';
    const sy = bodyTop + headR * 1.75;
    ctx.beginPath(); ctx.moveTo(x - bodyW * 0.44, sy); ctx.lineTo(x - bodyW * 0.50, sy + 52 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + bodyW * 0.44, sy); ctx.lineTo(x + bodyW * 0.50, sy + 52 * s); ctx.stroke();
    // رأس من ورا: شعر بس، من غير وش
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(x, bodyTop + headR * 0.55, headR, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.beginPath(); ctx.arc(x + headR * 0.35, bodyTop + headR * 0.6, headR * 0.55, 0, 7); ctx.fill();
  }

  const props = {
    car(ctx, x, y, s) {
      ctx.fillStyle = '#d94b3f'; P(ctx, x - 62 * s, y - 30 * s, 124 * s, 40 * s, 12 * s); ctx.fill();
      ctx.fillStyle = '#f6a5a5'; P(ctx, x - 34 * s, y - 52 * s, 66 * s, 26 * s, 10 * s); ctx.fill();
      ctx.fillStyle = '#241f22';
      [x - 36 * s, x + 36 * s].forEach((wx) => { ctx.beginPath(); ctx.arc(wx, y + 10 * s, 14 * s, 0, 7); ctx.fill(); });
    },
    vase(ctx, x, y, s) {
      ctx.fillStyle = '#8fd0c7'; ctx.beginPath();
      ctx.moveTo(x - 28 * s, y); ctx.quadraticCurveTo(x - 46 * s, y - 62 * s, x - 24 * s, y - 78 * s);
      ctx.lineTo(x + 24 * s, y - 78 * s); ctx.quadraticCurveTo(x + 46 * s, y - 62 * s, x + 28 * s, y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2b4b48'; ctx.lineWidth = 3.4 * s; ctx.beginPath();
      ctx.moveTo(x - 2 * s, y - 76 * s); ctx.lineTo(x - 12 * s, y - 46 * s); ctx.lineTo(x + 6 * s, y - 26 * s); ctx.lineTo(x - 6 * s, y - 2 * s); ctx.stroke();
      ctx.fillStyle = '#c94f4f'; ctx.beginPath(); ctx.arc(x, y - 92 * s, 12 * s, 0, 7); ctx.fill();
    },
    book(ctx, x, y, s) {
      ctx.fillStyle = '#f3e3d0'; P(ctx, x - 40 * s, y - 26 * s, 80 * s, 26 * s, 6 * s); ctx.fill();
      ctx.fillStyle = '#b9553f'; P(ctx, x - 40 * s, y - 26 * s, 10 * s, 26 * s, 4 * s); ctx.fill();
    },
    ball(ctx, x, y, s) {
      ctx.fillStyle = '#f2b134'; ctx.beginPath(); ctx.arc(x, y - 22 * s, 22 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = '#d18d1d'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(x, y - 22 * s, 22 * s, 0.2, 2.4); ctx.stroke();
    },
    door(ctx, x, y, s) {
      ctx.fillStyle = '#6b4436'; P(ctx, x - 60 * s, y - 200 * s, 120 * s, 200 * s, 6 * s); ctx.fill();
      ctx.fillStyle = '#8a6a4a'; P(ctx, x - 48 * s, y - 186 * s, 96 * s, 172 * s, 4 * s); ctx.fill();
      ctx.fillStyle = '#ffd88a'; ctx.beginPath(); ctx.arc(x + 32 * s, y - 96 * s, 7 * s, 0, 7); ctx.fill();
    },
    rock(ctx, x, y, s) {
      ctx.fillStyle = '#7d7568';
      ctx.beginPath();
      ctx.moveTo(x - 70 * s, y);
      ctx.lineTo(x - 52 * s, y - 54 * s);
      ctx.lineTo(x - 8 * s, y - 76 * s);
      ctx.lineTo(x + 44 * s, y - 60 * s);
      ctx.lineTo(x + 66 * s, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 76 * s); ctx.lineTo(x + 44 * s, y - 60 * s); ctx.lineTo(x + 10 * s, y - 40 * s); ctx.closePath(); ctx.fill();
    },
    palm(ctx, x, y, s) {
      ctx.fillStyle = '#6b4436'; ctx.fillRect(x - 7 * s, y - 150 * s, 14 * s, 150 * s);
      ctx.fillStyle = '#4f9a63';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.ellipse(x + i * 26 * s, y - 156 * s + Math.abs(i) * 8 * s, 34 * s, 11 * s, i * 0.28, 0, 7);
        ctx.fill();
      }
    },
    banner(ctx, x, y, s) {
      ctx.fillStyle = '#6b4436'; ctx.fillRect(x - 4 * s, y - 210 * s, 8 * s, 210 * s);
      ctx.fillStyle = '#2f6f4f';
      ctx.beginPath();
      ctx.moveTo(x + 4 * s, y - 205 * s);
      ctx.lineTo(x + 92 * s, y - 182 * s);
      ctx.lineTo(x + 4 * s, y - 150 * s);
      ctx.closePath(); ctx.fill();
    },
    moon(ctx, x, y, s) {
      ctx.fillStyle = '#ffe6a6'; ctx.beginPath(); ctx.arc(x, y, 40 * s, 0, 7); ctx.fill();
    }
  };

  function compose(ctx, W, H, sc) {
    const night = sc.night !== false;
    const pal = night ? S.PAL_N : S.PAL_D;
    S.room(ctx, W, H, pal, night);
    const kind = sc.kind || 'bedroom';
    if (kind === 'bedroom') {
      S.windowBox(ctx, W, H, pal, night, W * 0.70, H * 0.07, W * 0.25, H * 0.40);
      ctx.fillStyle = '#6b4436'; P(ctx, W * 0.03, H * 0.56, W * 0.33, H * 0.30, 16); ctx.fill();
      ctx.fillStyle = '#f3e3d0'; P(ctx, W * 0.045, H * 0.585, W * 0.30, H * 0.11, 12); ctx.fill();
      ctx.fillStyle = '#d9b8a3'; P(ctx, W * 0.045, H * 0.68, W * 0.30, H * 0.17, 12); ctx.fill();
      ctx.fillStyle = '#b9553f'; P(ctx, W * 0.052, H * 0.70, W * 0.285, H * 0.10, 10); ctx.fill();
      ctx.fillStyle = '#fff6e8'; P(ctx, W * 0.07, H * 0.57, W * 0.11, H * 0.07, 14); ctx.fill();
      ctx.fillStyle = '#8f3a2b'; ctx.beginPath(); ctx.ellipse(W * 0.62, H * 0.87, W * 0.24, H * 0.09, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#b8543c'; ctx.beginPath(); ctx.ellipse(W * 0.62, H * 0.87, W * 0.20, H * 0.07, 0, 0, 7); ctx.fill();
    } else if (kind === 'kitchen') {
      S.windowBox(ctx, W, H, pal, night, W * 0.60, H * 0.10, W * 0.30, H * 0.30);
      ctx.fillStyle = '#e8dccb'; P(ctx, W * 0.03, H * 0.52, W * 0.42, H * 0.05, 6); ctx.fill();
      ctx.fillStyle = '#8a6a4a'; P(ctx, W * 0.03, H * 0.57, W * 0.42, H * 0.26, 6); ctx.fill();
      ctx.fillStyle = '#6b4436'; P(ctx, W * 0.07, H * 0.60, W * 0.11, H * 0.19, 4); ctx.fill(); P(ctx, W * 0.25, H * 0.60, W * 0.11, H * 0.19, 4); ctx.fill();
      ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.ellipse(W * 0.18, H * 0.51, W * 0.06, H * 0.02, 0, 0, 7); ctx.fill();
    } else if (kind === 'street') {
      ctx.fillStyle = pal.sky; ctx.fillRect(0, 0, W, H * 0.64);
      for (let i = 0; i < 4; i++) {
        const bx = W * (0.03 + i * 0.24), bw = W * 0.18, bh = H * (0.24 + (i % 2) * 0.10);
        ctx.fillStyle = ['#5d6b8a', '#6f7a99', '#4d5876'][i % 3];
        P(ctx, bx, H * 0.64 - bh, bw, bh, 4); ctx.fill();
        ctx.fillStyle = 'rgba(255,216,138,.85)';
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if ((i + r + c) % 2) { P(ctx, bx + bw * (0.15 + c * 0.27), H * 0.64 - bh + bh * (0.14 + r * 0.25), bw * 0.15, bh * 0.13, 2); ctx.fill(); }
      }
      ctx.fillStyle = '#3d3f4a'; ctx.fillRect(0, H * 0.64, W, H * 0.36);
      ctx.fillStyle = '#e8e2d0'; for (let i = 0; i < 6; i++) ctx.fillRect(W * (0.05 + i * 0.16), H * 0.82, W * 0.07, H * 0.012);
      ctx.fillStyle = '#4a4a55'; ctx.fillRect(W * 0.10, H * 0.30, W * 0.012, H * 0.34);
      ctx.fillStyle = pal.warm; ctx.beginPath(); ctx.arc(W * 0.106, H * 0.29, H * 0.03, 0, 7); ctx.fill();
    } else if (kind === 'garden' || kind === 'park') {
      ctx.fillStyle = '#a7d9b4'; ctx.fillRect(0, H * 0.66, W, H * 0.34);
      ctx.fillStyle = '#6b4436'; ctx.fillRect(W * 0.14, H * 0.36, W * 0.03, H * 0.36);
      ctx.fillStyle = '#4f9a63'; ctx.beginPath(); ctx.arc(W * 0.155, H * 0.32, H * 0.13, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(W * 0.10, H * 0.36, H * 0.09, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(W * 0.215, H * 0.36, H * 0.09, 0, 7); ctx.fill();
      if (night) props.moon(ctx, W * 0.86, H * 0.16, 1.2);
      else { ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(W * 0.86, H * 0.16, H * 0.06, 0, 7); ctx.fill(); }
      const fl = ['#e35d6a', '#f2b134', '#c86dd7', '#ff8fa3'];
      for (let i = 0; i < 9; i++) { ctx.fillStyle = fl[i % 4]; ctx.beginPath(); ctx.arc(W * (0.36 + i * 0.065), H * (0.86 + (i % 3) * 0.03), 7, 0, 7); ctx.fill(); }
    } else if (kind === 'oldtown') {
      const sky = night ? '#1b2450' : '#cfe4f4';
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.70);
      if (!night) { ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.16, H * 0.055, 0, 7); ctx.fill(); }
      const earth = night ? '#8a6a4a' : '#c9a06b';
      ctx.fillStyle = night ? '#6b4f3a' : '#a97f56'; ctx.fillRect(0, H * 0.70, W, H * 0.30);
      const walls = night ? ['#8a6a4a', '#7a5b3f', '#96754f'] : ['#d9b183', '#c99a6b', '#e0bd93'];
      for (let i = 0; i < 5; i++) {
        const x = W * (0.02 + i * 0.195), w = W * 0.17, h = H * (0.18 + (i % 3) * 0.07);
        ctx.fillStyle = walls[i % 3];
        P(ctx, x, H * 0.70 - h, w, h, 3); ctx.fill();
        // فتحة باب
        ctx.fillStyle = night ? '#4a3527' : '#7a5a3c';
        P(ctx, x + w * 0.36, H * 0.70 - h * 0.55, w * 0.26, h * 0.55, 3); ctx.fill();
        // فتحة شباك صغيرة
        ctx.fillStyle = night ? '#f2d79a' : '#8a6a4a';
        P(ctx, x + w * 0.14, H * 0.70 - h * 0.78, w * 0.13, h * 0.16, 2); ctx.fill();
      }
      // حصى وأرض ترابية
      ctx.fillStyle = night ? 'rgba(0,0,0,.10)' : 'rgba(120,90,60,.18)';
      for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(W * ((i * 37 % 100) / 100), H * (0.74 + (i % 7) * 0.035), 3 + (i % 3), 0, 7); ctx.fill(); }
    } else if (kind === 'desert') {
      const sky = night ? '#1b2450' : '#cfe4f4';
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.70);
      ctx.fillStyle = night ? '#c9a86a' : '#e8c98f';
      ctx.beginPath(); ctx.moveTo(0, H * 0.70);
      ctx.quadraticCurveTo(W * 0.25, H * 0.58, W * 0.55, H * 0.70);
      ctx.quadraticCurveTo(W * 0.8, H * 0.80, W, H * 0.68);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = night ? '#b8975c' : '#d9b878';
      ctx.beginPath(); ctx.moveTo(0, H * 0.82);
      ctx.quadraticCurveTo(W * 0.4, H * 0.74, W, H * 0.86);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      if (night) { ctx.fillStyle = pal.warm; ctx.beginPath(); ctx.arc(W * 0.84, H * 0.18, H * 0.05, 0, 7); ctx.fill(); }
      else { ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(W * 0.84, H * 0.18, H * 0.06, 0, 7); ctx.fill(); }
    } else if (kind === 'mosque') {
      ctx.fillStyle = night ? '#1e2a4f' : '#dfeaf3'; ctx.fillRect(0, 0, W, H * 0.70);
      ctx.fillStyle = night ? '#2b3a63' : '#c9d8e6';
      for (let i = 0; i < 4; i++) {
        const x = W * (0.06 + i * 0.24), w = W * 0.18, h = H * 0.30;
        ctx.beginPath();
        ctx.moveTo(x, H * 0.70); ctx.lineTo(x, H * 0.70 - h);
        ctx.quadraticCurveTo(x + w / 2, H * 0.70 - h - w * 0.55, x + w, H * 0.70 - h);
        ctx.lineTo(x + w, H * 0.70); ctx.closePath(); ctx.fill();
        ctx.fillStyle = night ? '#f6e6b8' : '#fff6e0';
        ctx.beginPath(); ctx.arc(x + w / 2, H * 0.70 - h * 0.42, w * 0.12, 0, 7); ctx.fill();
        ctx.fillStyle = night ? '#2b3a63' : '#c9d8e6';
      }
      ctx.fillStyle = '#6b4436'; ctx.fillRect(0, H * 0.70, W, H * 0.30);
      if (night) { ctx.fillStyle = pal.warm; ctx.beginPath(); ctx.arc(W * 0.86, H * 0.14, H * 0.045, 0, 7); ctx.fill(); }
    } else if (kind === 'school') {
      ctx.fillStyle = '#3f5a4a'; P(ctx, W * 0.05, H * 0.10, W * 0.50, H * 0.32, 8); ctx.fill();
      ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 8; ctx.strokeRect(W * 0.05, H * 0.10, W * 0.50, H * 0.32);
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 4;
      [0.16, 0.22, 0.28].forEach((y) => { ctx.beginPath(); ctx.moveTo(W * 0.09, H * y); ctx.lineTo(W * 0.45, H * y); ctx.stroke(); });
      ctx.fillStyle = '#b98a5e'; P(ctx, W * 0.66, H * 0.54, W * 0.28, H * 0.09, 6); ctx.fill();
      ctx.fillStyle = '#a1764d'; P(ctx, W * 0.68, H * 0.63, W * 0.05, H * 0.15, 3); ctx.fill(); P(ctx, W * 0.87, H * 0.63, W * 0.05, H * 0.15, 3); ctx.fill();
    } else {
      S.windowBox(ctx, W, H, pal, night, W * 0.66, H * 0.10, W * 0.26, H * 0.34);
    }
    // props behind people
    (sc.props || []).forEach((pr) => {
      const f = props[pr];
      if (!f) return;
      if (pr === 'door') f(ctx, W * 0.88, H * 0.70, 1);
      else if (pr === 'moon') f(ctx, W * 0.86, H * 0.14, 1);
      else f(ctx, W * 0.5, H * 0.86, 1);
    });
    // people
    const ppl = sc.people && sc.people.length ? sc.people : (sc.empty ? [] : [{ role: 'child', expr: 'happy', pose: 'stand', at: 0.55 }]);
    ppl.forEach((q, i) => {
      const at = typeof q.at === 'number' ? q.at : 0.35 + i * 0.3;
      const x = W * at, s = (q.size || 1) * (H / 720) * 1.05;
      const ground = H * (q.pose === 'sit' ? 0.86 : q.pose === 'sleep' ? 0.80 : 0.88);
      person(ctx, x, ground, s, q);
    });
    if (night) S.lamp(ctx, W * 0.50, H * 0.72, 0.9, pal);
  }

  S.props = props; S.person = person; S.compose = compose;
  S.render = (ctx, W, H, sc) => compose(ctx, W, H, sc || {});
})();
