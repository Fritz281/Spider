/* Connies Garten an der Nordsee: Rhododendren und rote Rosen wachsen mit jedem gewonnenen Spiel.
   Nach jedem Sieg läuft Fritzi zur Pflanze, die gerade wächst, gießt sie und setzt sich zurück auf die Düne. */
(function () {
  'use strict';
  // Reihenfolge = Wachstumsreihenfolge; Position in zwei Beetreihen (hinten y≈246, vorne y≈292)
  const PLANTS = [
    { type: 'rhodo', x: 165, y: 292, c: '#e84393' },
    { type: 'rose', x: 290, y: 292 },
    { type: 'rhodo', x: 100, y: 246, c: '#a55eea' },
    { type: 'rose', x: 415, y: 292 },
    { type: 'rhodo', x: 350, y: 246, c: '#ff7eb6' },
    { type: 'rose', x: 45, y: 292 },
    { type: 'rhodo', x: 475, y: 246, c: '#f8f0f6', center: '#f06fae' },
    { type: 'rose', x: 540, y: 292 },
    { type: 'rhodo', x: 225, y: 246, c: '#c2185b' },
    { type: 'rhodo', x: 590, y: 246, c: '#b388eb' },
  ];
  const PER = 4; // Siege pro Pflanze bis zur Blüte
  const EXTRAS = [
    { at: 30, text: 'kommt ein Strandkorb dazu' }, { at: 40, text: 'kommen Möwen dazu' }, { at: 50, text: 'kommen Schmetterlinge dazu' },
    { at: 75, text: 'bekommt Fritzi eine Sonnenbrille' }, { at: 100, text: 'kommt ein Regenbogen dazu' },
  ];
  const SIT = { x: 532, y: 134 }; // Fritzis Platz auf der Düne (Maßstab FS)
  const FS = 0.8;                 // Fritzis Größe im Garten
  const stage = (p, i) => Math.max(0, Math.min(4, p - i * PER));
  const f1 = n => n.toFixed(1);

  function prng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  function soil(s) {
    return s + `<ellipse cx="0" cy="4" rx="38" ry="8" fill="#5b4632" opacity=".55"/>`;
  }

  function rhodo(i, st) {
    const b = PLANTS[i], r = prng(i + 1);
    let s = soil(`<g transform="translate(${b.x},${b.y}) scale(1.3)">`);
    if (st === 0) return s + `<path d="M-3 2 q3 -4 6 0" stroke="#3b2d20" stroke-width="2" fill="none"/></g>`;
    if (st === 1) return s + `<path d="M0 3 V-14" stroke="#3f7d3a" stroke-width="3"/><ellipse cx="-6" cy="-12" rx="7" ry="3.5" fill="#3f8f46" transform="rotate(-25 -6 -12)"/><ellipse cx="6" cy="-15" rx="7" ry="3.5" fill="#3f8f46" transform="rotate(25 6 -15)"/></g>`;
    const n = st === 2 ? 7 : 14, rad = st === 2 ? 18 : 30, h = st === 2 ? 20 : 34;
    for (let k = 0; k < n; k++) {
      const a = Math.PI * (0.05 + 0.9 * r()), d = rad * (0.35 + 0.65 * r());
      const lx = Math.cos(a) * d * 1.3 * (r() < .5 ? -1 : 1), ly = -Math.sin(a) * d * (h / rad) - 2;
      s += `<ellipse cx="${f1(lx)}" cy="${f1(ly)}" rx="${f1(9 + r() * 5)}" ry="${f1(4 + r() * 2)}" fill="${r() < .5 ? '#2d6a3e' : '#3b7d4a'}" transform="rotate(${(r() * 70 - 35).toFixed(0)} ${f1(lx)} ${f1(ly)})"/>`;
    }
    if (st === 3) for (let k = 0; k < 6; k++) s += `<circle cx="${f1(r() * 50 - 25)}" cy="${f1(-12 - r() * 22)}" r="3" fill="${b.c}" stroke="#2d6a3e" stroke-width="1.5"/>`;
    if (st === 4) {
      for (let k = 0; k < 5; k++) {
        const tx = (k - 2) * 12 + (r() * 6 - 3), ty = -14 - (k % 2 ? 18 : 6) - r() * 6;
        for (let f = 0; f < 7; f++) {
          const a = f / 7 * Math.PI * 2;
          s += `<circle cx="${f1(tx + Math.cos(a) * 5.5)}" cy="${f1(ty + Math.sin(a) * 4.5)}" r="4.3" fill="${b.c}" stroke="rgba(0,0,0,.08)"/>`;
        }
        s += `<circle cx="${f1(tx)}" cy="${f1(ty)}" r="3.4" fill="${b.center || '#fde1ef'}"/>`;
      }
    }
    return s + '</g>';
  }

  // Rote Rose: Blütenkopf aus Blättern mit dunkler Mitte
  function roseHead(x, y, k) {
    return `<g transform="translate(${f1(x)},${f1(y)}) scale(${k})">
      <circle r="6.6" fill="#b5121b"/>
      <path d="M-6.4 1 Q-4 -7.5 2 -6.4 Q7 -4 6.2 1.5 Q3 6.5 -2 6 Q-6.6 4.6 -6.4 1Z" fill="#d62839"/>
      <path d="M-3.4 -0.6 Q-1 -4.6 2.6 -2.6 Q3.6 0.6 0.6 2.2 Q-2.6 2.6 -3.4 -0.6Z" fill="#9d0b17"/>
      <path d="M-1.4 -0.4 Q0 -2 1.4 -0.6" stroke="#6a0710" stroke-width="1" fill="none"/>
      <path d="M-5 3.2 Q0 7.2 5 3.2" stroke="#8d0b14" stroke-width="1" fill="none"/></g>`;
  }
  function rose(i, st) {
    const b = PLANTS[i], r = prng(i + 11);
    let s = soil(`<g transform="translate(${b.x},${b.y}) scale(1.3)">`);
    if (st === 0) return s + `<path d="M-3 2 q3 -4 6 0" stroke="#3b2d20" stroke-width="2" fill="none"/></g>`;
    const stems = st === 1 ? 1 : st === 2 ? 3 : 5;
    const hMax = st === 1 ? 16 : st === 2 ? 26 : 38;
    const tips = [];
    for (let k = 0; k < stems; k++) {
      const sx = stems === 1 ? 0 : (k / (stems - 1) - 0.5) * 34 + (r() * 4 - 2);
      const h = hMax * (0.75 + r() * 0.25) - Math.abs(sx) * 0.15;
      const tx = sx * 1.15, ty = -h;
      s += `<path d="M${f1(sx * 0.2)} 3 Q${f1(sx * 0.6)} ${f1(-h * 0.5)} ${f1(tx)} ${f1(ty)}" stroke="#2f6b2f" stroke-width="2" fill="none"/>`;
      // Dornen und Blätter
      for (let l = 0; l < (st === 1 ? 2 : 3); l++) {
        const t = 0.3 + l * 0.22, lx = sx * 0.2 + (tx - sx * 0.2) * t, ly = 3 + (ty - 3) * t, side = l % 2 ? 1 : -1;
        s += `<ellipse cx="${f1(lx + side * 4.5)}" cy="${f1(ly)}" rx="5" ry="2.6" fill="${r() < .5 ? '#2d6a3e' : '#3b7d4a'}" transform="rotate(${side * -30} ${f1(lx + side * 4.5)} ${f1(ly)})"/>`;
        s += `<path d="M${f1(lx)} ${f1(ly + 2)} l${-side * 2} 1.5" stroke="#2f6b2f" stroke-width="1"/>`;
      }
      tips.push([tx, ty]);
    }
    if (st === 3) tips.forEach(([x, y]) => { s += `<ellipse cx="${f1(x)}" cy="${f1(y - 2)}" rx="2.6" ry="4" fill="#c1121f"/><path d="M${f1(x - 3)} ${f1(y)} l3 -3 l3 3" fill="#2f6b2f"/>`; });
    if (st === 4) tips.forEach(([x, y], k) => { s += roseHead(x, y - 2, 1 + (k % 2) * 0.12); });
    return s + '</g>';
  }
  const plant = (i, st) => (PLANTS[i].type === 'rose' ? rose(i, st) : rhodo(i, st));

  function svg(points, o) {
    o = o || {};
    const p = Math.max(0, points | 0);
    let s = `<svg class="garden" viewBox="0 0 640 310" xmlns="http://www.w3.org/2000/svg">
<defs>
 <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3f4"/><stop offset="1" stop-color="#e8f7ff"/></linearGradient>
 <linearGradient id="gsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a8fb7"/><stop offset="1" stop-color="#7cc4d8"/></linearGradient>
 <linearGradient id="glawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cc46b"/><stop offset="1" stop-color="#5e9e45"/></linearGradient>
</defs>
<rect width="640" height="310" fill="url(#gsky)"/>
<circle cx="455" cy="46" r="22" fill="#ffe27a"/>
<g fill="#fff" opacity=".9"><ellipse cx="120" cy="50" rx="34" ry="11"/><ellipse cx="145" cy="42" rx="22" ry="12"/><ellipse cx="380" cy="70" rx="28" ry="9"/><ellipse cx="398" cy="63" rx="17" ry="9"/></g>`;
    if (p >= 100) s += `<g fill="none" stroke-width="7" opacity=".55"><path d="M120 150 A200 120 0 0 1 520 150" stroke="#ff595e"/><path d="M127 150 A193 113 0 0 1 513 150" stroke="#ffca3a"/><path d="M134 150 A186 106 0 0 1 506 150" stroke="#8ac926"/><path d="M141 150 A179 99 0 0 1 499 150" stroke="#1982c4"/><path d="M148 150 A172 92 0 0 1 492 150" stroke="#6a4c93"/></g>`;
    s += `<rect y="118" width="640" height="52" fill="url(#gsea)"/>
<g stroke="#e6f6fb" stroke-width="2" fill="none" opacity=".7"><path d="M20 132 q10 -5 20 0 t20 0"/><path d="M200 140 q10 -5 20 0 t20 0"/><path d="M330 128 q10 -5 20 0 t20 0"/><path d="M460 146 q10 -5 20 0 t20 0"/></g>
<path d="M440 124 q40 -14 90 -10 q40 4 110 0 V170 H430Z" fill="#e9d6a6"/>
<g transform="translate(560,40)"><path d="M-9 84 L-6 24 H6 L9 84Z" fill="#fff"/><path d="M-7.6 40 H7.6 L8 50 H-8Z M-8.6 62 H8.6 L9 72 H-9Z" fill="#d62839"/><rect x="-7" y="14" width="14" height="11" rx="2" fill="#ffe08a"/><path d="M-9 14 L0 5 L9 14Z" fill="#d62839"/><rect x="-11" y="24" width="22" height="3" fill="#333"/></g>
<path d="M0 170 q80 -26 160 -8 q70 14 150 -6 q90 -20 170 4 q80 18 160 -4 V215 H0Z" fill="#ecd9a8"/>
<g stroke="#9bb36a" stroke-width="2" fill="none" stroke-linecap="round">
 <path d="M40 178 q2 -14 -4 -22 M46 178 q0 -16 6 -24 M52 179 q4 -12 12 -16"/>
 <path d="M240 172 q2 -14 -4 -22 M246 172 q0 -16 6 -24 M252 173 q4 -12 12 -16"/>
 <path d="M420 176 q2 -14 -4 -22 M426 176 q0 -16 6 -24 M432 177 q4 -12 12 -16"/>
</g>
<path d="M0 205 q160 -14 320 -4 q160 10 320 -2 V310 H0Z" fill="url(#glawn)"/>`;
    if (p >= 30) s += `<g transform="translate(130,150) scale(.75)"><path d="M-30 50 V8 Q-30 -12 0 -14 Q30 -12 30 8 V50Z" fill="#f2efe6"/><path d="M-24 46 V10 Q-24 -6 0 -8 Q24 -6 24 10 V46Z" fill="#2f7fb8"/><path d="M-24 18 H24 M-24 28 H24 M-24 38 H24" stroke="#fff" stroke-width="3.5"/><rect x="-32" y="44" width="64" height="9" rx="2" fill="#c9a86a"/></g>`;
    // erst die hintere Reihe, dann die vordere (Überdeckung)
    PLANTS.map((b, i) => i).sort((a, b) => PLANTS[a].y - PLANTS[b].y).forEach(i => {
      const st = (o.target === i && o.growFrom != null) ? o.growFrom : stage(p, i);
      s += `<g id="gb${i}">${plant(i, st)}</g>`;
    });
    if (p >= 40) s += `<g stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M200 70 q6 -6 12 0 q6 -6 12 0"/><path d="M250 92 q5 -5 10 0 q5 -5 10 0"/><path d="M470 84 q6 -6 12 0 q6 -6 12 0"/></g>`;
    if (p >= 50) s += `<g><g transform="translate(140,190) rotate(-15)"><ellipse cx="-5" cy="0" rx="6" ry="9" fill="#ffd84a"/><ellipse cx="5" cy="0" rx="6" ry="9" fill="#ffb703"/></g><g transform="translate(400,196) rotate(10)"><ellipse cx="-5" cy="0" rx="6" ry="9" fill="#a0c4ff"/><ellipse cx="5" cy="0" rx="6" ry="9" fill="#7aa7f5"/></g><g transform="translate(300,180) rotate(-5)"><ellipse cx="-4" cy="0" rx="5" ry="8" fill="#ffadad"/><ellipse cx="4" cy="0" rx="5" ry="8" fill="#ff8fa3"/></g></g>`;
    s += `<g id="gspark" opacity="0" fill="#ffe066">${[0, 1, 2, 3, 4].map(() => '<path d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3Z"/>').join('')}</g>`;
    if (window.Fritzi) {
      const acc = p >= 75 ? 'sun' : (o.acc || '');
      const inner = window.Fritzi.svg.replace(/<svg[^>]*>/, '').replace('</svg>', '');
      s += `<style>.gfritzi [data-acc],.gfritzi [data-cake],.gfritzi .eye-closed,.gfritzi .yawn{display:none}.gfritzi [data-acc="${acc}"]{display:inline}</style>`;
      s += `<g id="gfr" transform="translate(${SIT.x},${SIT.y}) scale(${FS})"><g id="gfrIn" class="gfritzi" transform="translate(110,0) scale(-1,1)">${inner}</g></g>`;
    }
    return s + '</svg>';
  }

  function info(points) {
    const p = Math.max(0, points | 0), full = PLANTS.length * PER;
    const blooming = PLANTS.filter((b, i) => p - i * PER >= PER).length;
    let next;
    if (p < full) { const n = PER - (p % PER); next = `Noch ${n} ${n === 1 ? 'Sieg' : 'Siege'} bis zur nächsten Blüte`; }
    else {
      const e = EXTRAS.find(x => x.at > p);
      next = e ? `Noch ${e.at - p} ${e.at - p === 1 ? 'Sieg' : 'Siege'}, dann ${e.text}` : 'Der Garten ist komplett. Herzlichen Glückwunsch!';
    }
    return { blooming, total: PLANTS.length, next, full: p >= full };
  }

  /* Gieß-Ablauf: hinlaufen (max. 3 s), 5 s gießen (Kanne kippen, Wasserstrahl, Pflanze wächst),
     zurücklaufen (max. 3 s), auf der Düne hinsetzen. Gesamt höchstens rund 11,5 s. */
  const PIVOT = { x: 114, y: 46 };       // Griff der Kanne (Fritzis Vorderbein)
  const SPOUT = { x: 160, y: 35 };       // Brause vor dem Kippen
  const LAND = { x: 182, y: 72 };        // dort landet das Wasser
  function animate(root, i, toStage, done) {
    const g = root.querySelector('#gfr'), inner = root.querySelector('#gfrIn');
    if (!g || !inner) return;
    const can = inner.querySelector('.wcan'), drops = [...inner.querySelectorAll('.wdrops circle')], splash = inner.querySelector('.wsplash');
    const spark = root.querySelector('#gspark'), sparks = [...spark.querySelectorAll('path')];
    const head = inner.querySelector('.head'), eye = inner.querySelector('.eye-open');
    const b = PLANTS[i];
    const big = (toStage != null ? toStage : 4) >= 3;
    const off = big ? 30 : 6;                                 // kleine Pflanze direkt gießen, großen Busch am Rand
    const faceRight = b.x - off - LAND.x * FS >= 0;          // Platz links neben der Pflanze?
    const tx = faceRight ? b.x - off - LAND.x * FS : b.x + off - (110 - LAND.x) * FS;
    const ty = b.y + 3 - 71 * FS;
    const dist = Math.hypot(tx - SIT.x, ty - SIT.y);
    const TW = Math.min(3000, Math.max(1300, dist / 170 * 1000)); // zügiges Laufen, höchstens 3 s
    const P = 200, TWATER = 5000;
    const T1 = TW, T2 = T1 + P, T3 = T2 + TWATER, T4 = T3 + P, T5 = T4 + TW;
    const place = (x, y, right) => {
      g.setAttribute('transform', `translate(${f1(x)},${f1(y)}) scale(${FS})`);
      inner.setAttribute('transform', right ? '' : 'translate(110,0) scale(-1,1)');
    };
    const lerp = (a, c, k) => a + (c - a) * k;
    const tilt = deg => can.setAttribute('transform', `rotate(${f1(deg)} ${PIVOT.x} ${PIVOT.y})`);
    const spoutAt = deg => {
      const a = deg * Math.PI / 180, dx = SPOUT.x - PIVOT.x, dy = SPOUT.y - PIVOT.y;
      return { x: PIVOT.x + dx * Math.cos(a) - dy * Math.sin(a), y: PIVOT.y + dx * Math.sin(a) + dy * Math.cos(a) };
    };
    let grown = false;
    const t0 = performance.now();
    inner.classList.add('walk');
    const frame = now => {
      if (!root.isConnected) return;
      const t = now - t0;
      if (t < T1) {
        const k = t / T1; // gleichmäßiges Laufen, kein Gleiten
        place(lerp(SIT.x, tx, k), lerp(SIT.y, ty, k) - Math.abs(Math.sin(t / 110)) * 1.2, tx > SIT.x);
      } else if (t < T2) {
        inner.classList.remove('walk'); place(tx, ty, faceRight);
      } else if (t < T3) {
        // stehen, Kanne heben und kippen, gießen, zurückkippen
        if (!inner.classList.contains('watering')) {
          inner.classList.add('watering');
          head.setAttribute('transform', 'rotate(8 84 50)');
          eye.setAttribute('transform', 'translate(1.2 1.4)');
        }
        place(tx, ty, faceRight);
        const w = t - T2;
        const deg = w < 700 ? 30 * (w / 700) : w > TWATER - 700 ? 30 * ((TWATER - w) / 700) : 30 + Math.sin(w / 260) * 2;
        tilt(deg);
        const pouring = w > 550 && w < TWATER - 600;
        const sp = spoutAt(deg);
        drops.forEach((d, n) => {
          if (!pouring) { d.setAttribute('opacity', '0'); return; }
          const ph = ((w / 520) + n / drops.length) % 1;
          d.setAttribute('opacity', '1');
          d.setAttribute('cx', f1(lerp(sp.x + 2, LAND.x + (n % 3 - 1) * 3, ph)));
          d.setAttribute('cy', f1(sp.y + 2 + (LAND.y - sp.y - 2) * ph * ph));
        });
        splash.setAttribute('opacity', pouring ? f1(0.5 + Math.sin(w / 90) * 0.3) : '0');
        if (!grown && w > 2600) {
          grown = true;
          if (toStage != null) {
            const gb = root.querySelector('#gb' + i);
            gb.innerHTML = plant(i, toStage);
            gb.classList.remove('gpop'); void gb.getBBox(); gb.classList.add('gpop');
          }
          spark.setAttribute('opacity', '1');
          sparks.forEach((s, n) => {
            const a = n / sparks.length * Math.PI * 2;
            s.setAttribute('transform', `translate(${f1(b.x + Math.cos(a) * 34)},${f1(b.y - 30 + Math.sin(a) * 22)}) scale(${0.8 + (n % 2) * 0.5})`);
          });
          setTimeout(() => spark.setAttribute('opacity', '0'), 1300);
        }
      } else if (t < T4) {
        inner.classList.remove('watering'); tilt(0);
        head.removeAttribute('transform'); eye.removeAttribute('transform');
        drops.forEach(d => d.setAttribute('opacity', '0')); splash.setAttribute('opacity', '0');
        place(tx, ty, faceRight);
      } else if (t < T5) {
        inner.classList.add('walk');
        const k = (t - T4) / TW;
        place(lerp(tx, SIT.x, k), lerp(ty, SIT.y, k) - Math.abs(Math.sin(t / 110)) * 1.2, SIT.x > tx);
      } else {
        inner.classList.remove('walk');
        place(SIT.x, SIT.y, false);
        if (done) done();
        return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return T5;
  }

  window.Garden = { svg, info, animate, stage, PER, BUSHES: PLANTS.length, PLANTS };
})();
