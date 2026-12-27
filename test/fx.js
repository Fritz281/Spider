/* Effekte: Gewinn-Kaskade, Feuerwerk, Konfetti, Jahreszeiten */
(function () {
  'use strict';
  const SUIT_PATHS = [
    'M50 4C40 22 6 38 6 62c0 15 12 24 24 24 9 0 15-5 18-11-1 10-6 17-16 21h36c-10-4-15-11-16-21 3 6 9 11 18 11 12 0 24-9 24-24C94 38 60 22 50 4z',
    'M50 92C46 86 4 60 4 32 4 16 16 6 29 6c10 0 17 6 21 15 4-9 11-15 21-15 13 0 25 10 25 26 0 28-42 54-46 60z',
    'M50 2 88 50 50 98 12 50z',
    'M29 29a21 21 0 1 0 42 0a21 21 0 1 0-42 0zM6 60a21 21 0 1 0 42 0a21 21 0 1 0-42 0zM52 60a21 21 0 1 0 42 0a21 21 0 1 0-42 0zM38 52a12 12 0 1 0 24 0a12 12 0 1 0-24 0zM45 58q0 24-15 38h40Q55 82 55 58z',
  ];
  let paths = null;
  const P = () => paths || (paths = SUIT_PATHS.map(d => new Path2D(d)));
  const DPR = () => Math.min(2, window.devicePixelRatio || 1);

  function fit(cv) {
    const d = DPR();
    cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d);
    const ctx = cv.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return ctx;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function cardImage(info, w, h) {
    const d = DPR(), c = document.createElement('canvas');
    c.width = Math.ceil(w * d); c.height = Math.ceil(h * d);
    const g = c.getContext('2d'); g.scale(d, d);
    rr(g, 0.5, 0.5, w - 1, h - 1, w * 0.1); g.fillStyle = '#fff'; g.fill();
    g.strokeStyle = '#9a9a9a'; g.lineWidth = 1; g.stroke();
    g.fillStyle = info.red ? '#d10a1e' : '#1a1a1a';
    g.font = `700 ${Math.round(w * 0.38)}px -apple-system, Helvetica, Arial, sans-serif`;
    g.textBaseline = 'top'; g.fillText(info.label, w * 0.06, w * 0.04);
    const p = P()[info.suit];
    const s = w * 0.30; g.save(); g.translate(w - w * 0.05 - s, w * 0.05); g.scale(s / 100, s / 100); g.fill(p); g.restore();
    const b = w * 0.58; g.save(); g.translate((w - b) / 2, h - w * 0.10 - b); g.scale(b / 100, b / 100); g.fill(p); g.restore();
    return c;
  }

  // ---------- obere Effekt-Ebene ----------
  const fxCv = document.getElementById('fx');
  let fxRaf = 0, fxStop = null;
  function stopFx() { if (fxStop) { const s = fxStop; fxStop = null; s(); } }

  // Klassische Kaskade: Karten springen von den fertigen Stapeln und hinterlassen Spuren
  function cascade(opts, done) {
    stopFx();
    const ctx = fit(fxCv), W = innerWidth, H = innerHeight;
    const { piles, w, h, info } = opts;
    const imgs = {};
    const queue = [];
    for (let r = 0; r < 13; r++) for (const p of piles) if (p.ids[r] != null) queue.push({ id: p.ids[r], x: p.x, y: p.y });
    let active = [], next = 0, t0 = performance.now(), finished = false;
    const launch = () => {
      const q = queue[next++];
      let dir = q.x > W / 2 ? -1 : 1; if (Math.random() < 0.25) dir = -dir;
      active.push({ x: q.x, y: q.y, vx: dir * (2.2 + Math.random() * 4.5), vy: -Math.random() * 8, img: imgs[q.id] || (imgs[q.id] = cardImage(info(q.id), w, h)) });
    };
    const frame = now => {
      if (finished) return;
      while (next < queue.length && now - t0 > next * 55) launch();
      for (const c of active) {
        c.vy += 0.55; c.x += c.vx; c.y += c.vy;
        if (c.y > H - h) { c.y = H - h; c.vy = -c.vy * 0.78; }
        ctx.drawImage(c.img, c.x, c.y, w, h);
      }
      active = active.filter(c => c.x > -w - 5 && c.x < W + 5);
      if ((next >= queue.length && !active.length) || now - t0 > 16000) { end(); return; }
      fxRaf = requestAnimationFrame(frame);
    };
    const end = () => {
      if (finished) return;
      finished = true; fxStop = null;
      cancelAnimationFrame(fxRaf);
      fxCv.classList.remove('catch'); fxCv.onpointerdown = null;
      ctx.clearRect(0, 0, W, H);
      if (done) done();
    };
    fxStop = end;
    fxCv.classList.add('catch');
    fxCv.onpointerdown = end; // Antippen überspringt
    fxRaf = requestAnimationFrame(frame);
  }

  function fireworks(ms) {
    stopFx();
    const ctx = fit(fxCv), W = innerWidth, H = innerHeight;
    const stopAt = performance.now() + (ms || 5000);
    let rockets = [], parts = [], lastLaunch = 0, finished = false;
    const G = 0.16;
    const frame = now => {
      if (finished) return;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      if (now < stopAt && now - lastLaunch > 420) {
        lastLaunch = now;
        const ty = H * (0.12 + Math.random() * 0.3);
        rockets.push({ x: W * (0.12 + Math.random() * 0.76), y: H, vy: -Math.sqrt(2 * G * (H - ty)), hue: Math.random() * 360 });
      }
      rockets = rockets.filter(r => {
        r.vy += G; r.y += r.vy;
        ctx.fillStyle = `hsl(${r.hue},100%,75%)`; ctx.beginPath(); ctx.arc(r.x, r.y, 2.2, 0, 7); ctx.fill();
        if (r.vy >= -0.5) {
          const n = 70;
          for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 4.5;
            parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, hue: r.hue + (Math.random() * 40 - 20) });
          }
          return false;
        }
        return true;
      });
      parts = parts.filter(p => {
        p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.06; p.x += p.vx; p.y += p.vy; p.life -= 0.013;
        if (p.life <= 0) return false;
        ctx.fillStyle = `hsla(${p.hue},100%,65%,${p.life})`; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 7); ctx.fill();
        return true;
      });
      if (now > stopAt && !rockets.length && !parts.length) { end(); return; }
      fxRaf = requestAnimationFrame(frame);
    };
    const end = () => { if (finished) return; finished = true; fxStop = null; cancelAnimationFrame(fxRaf); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H); };
    fxStop = end;
    fxRaf = requestAnimationFrame(frame);
  }

  function confetti(ms) {
    stopFx();
    const ctx = fit(fxCv), W = innerWidth, H = innerHeight;
    const colors = ['#ff5e7e', '#ffd84a', '#4cc9f0', '#7bd389', '#c77dff', '#ff9f43'];
    const stopAt = performance.now() + (ms || 3500);
    let ps = [], finished = false;
    for (let i = 0; i < 140; i++) ps.push({ x: Math.random() * W, y: -Math.random() * H * 0.8, vy: 1.5 + Math.random() * 2.5, sway: Math.random() * 6, ph: Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - .5) * .25, c: colors[i % colors.length], w: 6 + Math.random() * 5, h: 3 + Math.random() * 4 });
    const frame = now => {
      if (finished) return;
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of ps) {
        p.y += p.vy; p.ph += 0.05; p.rot += p.vr;
        if (p.y > H + 20) { if (now < stopAt) { p.y = -10; p.x = Math.random() * W; } else continue; }
        alive++;
        ctx.save(); ctx.translate(p.x + Math.sin(p.ph) * p.sway, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      }
      if (!alive) { end(); return; }
      fxRaf = requestAnimationFrame(frame);
    };
    const end = () => { if (finished) return; finished = true; fxStop = null; cancelAnimationFrame(fxRaf); ctx.clearRect(0, 0, W, H); };
    fxStop = end;
    fxRaf = requestAnimationFrame(frame);
  }

  // ---------- Jahreszeiten (untere Effekt-Ebene) ----------
  const seasonCv = document.getElementById('season');
  let sRaf = 0, sType = null, sParts = [], sCtx = null, sLast = 0, gull = null, gullNext = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function spawn(type, W, H, init) {
    const y0 = init ? rnd(-H, H) : rnd(-40, -10);
    switch (type) {
      case 'snow': return { x: rnd(0, W), y: y0, r: rnd(1.4, 3.4), vy: rnd(0.35, 0.9), ph: rnd(0, 6), sw: rnd(0.3, 1) };
      case 'spring': return { x: rnd(0, W), y: y0, r: rnd(3.5, 5.5), vy: rnd(0.4, 0.8), ph: rnd(0, 6), sw: rnd(0.6, 1.4), rot: rnd(0, 6), vr: rnd(-.03, .03), c: ['#ffc3dc', '#ffd6e8', '#f7a8cb'][Math.floor(rnd(0, 3))] };
      case 'autumn': return { x: rnd(0, W), y: y0, r: rnd(5, 8), vy: rnd(0.5, 1.0), ph: rnd(0, 6), sw: rnd(0.8, 1.8), rot: rnd(0, 6), vr: rnd(-.05, .05), c: ['#e07b1f', '#c8471d', '#d9a521', '#9a4d0e'][Math.floor(rnd(0, 4))] };
      case 'birthday': return { x: rnd(0, W), y: init ? rnd(0, H * 1.5) : H + rnd(20, 120), r: rnd(12, 18), vy: -rnd(0.4, 0.9), ph: rnd(0, 6), sw: rnd(0.3, 0.8), c: ['#ff5e7e', '#ffd84a', '#4cc9f0', '#7bd389', '#c77dff'][Math.floor(rnd(0, 5))] };
    }
    return null;
  }
  const COUNT = { snow: 30, spring: 16, autumn: 12, birthday: 8, summer: 0 };

  function drawGull(g, x, y, t) {
    const f = Math.sin(t / 140) * 6;
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 14, y - f); g.quadraticCurveTo(x - 7, y - 6 - f * .3, x, y); g.quadraticCurveTo(x + 7, y - 6 - f * .3, x + 14, y - f); g.stroke();
  }

  function seasonFrame(now) {
    sRaf = requestAnimationFrame(seasonFrame);
    if (now - sLast < 33) return; // ~30 Bilder/s reichen und schonen den Akku
    sLast = now;
    const W = innerWidth, H = innerHeight, g = sCtx;
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < sParts.length; i++) {
      const p = sParts[i];
      p.ph += 0.03; p.y += p.vy; const x = p.x + Math.sin(p.ph) * 12 * p.sw;
      if (sType === 'birthday' ? p.y < -60 : p.y > H + 20) { sParts[i] = spawn(sType, W, H, false); continue; }
      if (sType === 'snow') { g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(x, p.y, p.r, 0, 7); g.fill(); }
      else if (sType === 'spring') { p.rot += p.vr; g.save(); g.translate(x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.globalAlpha = .85; g.beginPath(); g.ellipse(0, 0, p.r, p.r * .6, 0, 0, 7); g.fill(); g.restore(); }
      else if (sType === 'autumn') { p.rot += p.vr; g.save(); g.translate(x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.globalAlpha = .85; g.beginPath(); g.moveTo(-p.r, 0); g.quadraticCurveTo(0, -p.r * .8, p.r, 0); g.quadraticCurveTo(0, p.r * .8, -p.r, 0); g.fill(); g.restore(); }
      else if (sType === 'birthday') {
        g.globalAlpha = .75; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, p.y + p.r * 1.2); g.quadraticCurveTo(x + 5, p.y + p.r * 2, x, p.y + p.r * 3); g.stroke();
        g.fillStyle = p.c; g.beginPath(); g.ellipse(x, p.y, p.r * .85, p.r, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x - p.r * .3, p.y - p.r * .35, p.r * .18, p.r * .28, -.5, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    if (sType === 'summer') {
      if (!gull && now > gullNext) gull = { x: -30, y: rnd(H * .08, H * .3), vx: rnd(1.2, 2) };
      if (gull) { gull.x += gull.vx; gull.y += Math.sin(now / 900) * .3; drawGull(g, gull.x, gull.y, now); if (gull.x > W + 30) { gull = null; gullNext = now + rnd(25000, 60000); } }
    }
  }

  const Season = {
    start(type) {
      this.stop();
      sType = type; sCtx = fit(seasonCv);
      sParts = []; for (let i = 0; i < (COUNT[type] || 0); i++) sParts.push(spawn(type, innerWidth, innerHeight, true));
      gull = null; gullNext = performance.now() + 4000;
      sRaf = requestAnimationFrame(seasonFrame);
    },
    stop() { cancelAnimationFrame(sRaf); sRaf = 0; if (sCtx) sCtx.clearRect(0, 0, innerWidth, innerHeight); sType = null; },
    resize() { if (sType) { sCtx = fit(seasonCv); } },
    get type() { return sType; },
  };

  window.FX = { cascade, fireworks, confetti, stop: stopFx, Season, cardImage };
})();
