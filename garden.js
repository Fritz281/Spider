/* Connies Garten an der Nordsee: wächst mit jedem gewonnenen Spiel */
(function () {
  'use strict';
  const BUSHES = [
    { x: 70, y: 262, c: '#e84393' }, { x: 170, y: 282, c: '#a55eea' }, { x: 270, y: 258, c: '#ff7eb6' },
    { x: 375, y: 284, c: '#d63031' }, { x: 480, y: 262, c: '#f8f0f6', center: '#f06fae' }, { x: 575, y: 282, c: '#c2185b' },
  ];
  const PER = 4; // Siege pro Rhododendron bis zur Blüte
  const EXTRAS = [
    { at: 30, name: 'ein Strandkorb' }, { at: 40, name: 'Möwen' }, { at: 50, name: 'Schmetterlinge' },
    { at: 75, name: 'eine Sonnenbrille für Fritzi' }, { at: 100, name: 'ein Regenbogen' },
  ];

  const SIT = { x: 548, y: 154 }; // Fritzis Platz auf der Düne
  const stage = (p, i) => Math.max(0, Math.min(4, p - i * PER));

  function prng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  function bush(i, stage) {
    const b = BUSHES[i], r = prng(i + 1);
    let s = `<g transform="translate(${b.x},${b.y}) scale(1.3)">`;
    s += `<ellipse cx="0" cy="4" rx="38" ry="8" fill="#5b4632" opacity=".55"/>`;
    if (stage === 0) return s + `<path d="M-3 2 q3 -4 6 0" stroke="#3b2d20" stroke-width="2" fill="none"/></g>`;
    if (stage === 1) return s + `<path d="M0 3 V-14" stroke="#3f7d3a" stroke-width="3"/><ellipse cx="-6" cy="-12" rx="7" ry="3.5" fill="#3f8f46" transform="rotate(-25 -6 -12)"/><ellipse cx="6" cy="-15" rx="7" ry="3.5" fill="#3f8f46" transform="rotate(25 6 -15)"/></g>`;
    const n = stage === 2 ? 7 : 14, rad = stage === 2 ? 18 : 30, h = stage === 2 ? 20 : 34;
    let leaves = '';
    for (let k = 0; k < n; k++) {
      const a = Math.PI * (0.05 + 0.9 * r()), d = rad * (0.35 + 0.65 * r());
      const lx = Math.cos(a) * d * 1.3 * (r() < .5 ? -1 : 1), ly = -Math.sin(a) * d * (h / rad) - 2;
      leaves += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="${(9 + r() * 5).toFixed(1)}" ry="${(4 + r() * 2).toFixed(1)}" fill="${r() < .5 ? '#2d6a3e' : '#3b7d4a'}" transform="rotate(${(r() * 70 - 35).toFixed(0)} ${lx.toFixed(1)} ${ly.toFixed(1)})"/>`;
    }
    s += leaves;
    if (stage === 3) {
      for (let k = 0; k < 6; k++) s += `<circle cx="${(r() * 50 - 25).toFixed(1)}" cy="${(-12 - r() * 22).toFixed(1)}" r="3" fill="${b.c}" stroke="#2d6a3e" stroke-width="1.5"/>`;
    }
    if (stage === 4) {
      for (let k = 0; k < 5; k++) {
        const tx = (k - 2) * 12 + (r() * 6 - 3), ty = -14 - (k % 2 ? 18 : 6) - r() * 6;
        for (let f = 0; f < 7; f++) {
          const a = f / 7 * Math.PI * 2;
          s += `<circle cx="${(tx + Math.cos(a) * 5.5).toFixed(1)}" cy="${(ty + Math.sin(a) * 4.5).toFixed(1)}" r="4.3" fill="${b.c}" stroke="rgba(0,0,0,.08)"/>`;
        }
        s += `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="3.4" fill="${b.center || '#fde1ef'}"/>`;
      }
    }
    return s + '</g>';
  }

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
 <path d="M600 172 q2 -14 -4 -22 M606 172 q0 -16 6 -24"/>
</g>
<path d="M0 205 q160 -14 320 -4 q160 10 320 -2 V310 H0Z" fill="url(#glawn)"/>
<g fill="#4f8a3a" opacity=".5"><circle cx="30" cy="300" r="2"/><circle cx="220" cy="298" r="2"/><circle cx="430" cy="302" r="2"/><circle cx="610" cy="296" r="2"/></g>`;
    if (p >= 30) s += `<g transform="translate(150,152) scale(.75)"><path d="M-30 50 V8 Q-30 -12 0 -14 Q30 -12 30 8 V50Z" fill="#f2efe6"/><path d="M-24 46 V10 Q-24 -6 0 -8 Q24 -6 24 10 V46Z" fill="#2f7fb8"/><path d="M-24 18 H24 M-24 28 H24 M-24 38 H24" stroke="#fff" stroke-width="3.5"/><rect x="-32" y="44" width="64" height="9" rx="2" fill="#c9a86a"/></g>`;
    BUSHES.forEach((b, i) => {
      const st = (o.target === i && o.growFrom != null) ? o.growFrom : stage(p, i);
      s += `<g id="gb${i}">${bush(i, st)}</g>`;
    });
    if (p >= 40) s += `<g stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M200 70 q6 -6 12 0 q6 -6 12 0"/><path d="M250 92 q5 -5 10 0 q5 -5 10 0"/><path d="M470 84 q6 -6 12 0 q6 -6 12 0"/></g>`;
    if (p >= 50) s += `<g><g transform="translate(120,215) rotate(-15)"><ellipse cx="-5" cy="0" rx="6" ry="9" fill="#ffd84a"/><ellipse cx="5" cy="0" rx="6" ry="9" fill="#ffb703"/></g><g transform="translate(425,228) rotate(10)"><ellipse cx="-5" cy="0" rx="6" ry="9" fill="#a0c4ff"/><ellipse cx="5" cy="0" rx="6" ry="9" fill="#7aa7f5"/></g><g transform="translate(525,210) rotate(-5)"><ellipse cx="-4" cy="0" rx="5" ry="8" fill="#ffadad"/><ellipse cx="4" cy="0" rx="5" ry="8" fill="#ff8fa3"/></g></g>`;
    if (window.Fritzi) {
      const acc = p >= 75 ? 'sun' : (o.acc || '');
      const inner = window.Fritzi.svg.replace(/<svg[^>]*>/, '').replace('</svg>', '');
      s += `<style>.gfritzi [data-acc],.gfritzi [data-cake],.gfritzi .eye-closed,.gfritzi .yawn{display:none}.gfritzi [data-acc="${acc}"]{display:inline}</style>`;
      s += `<g id="gcan" opacity="0"><g id="gcanIn"><rect x="0" y="0" width="16" height="12" rx="2.5" fill="#7d93a3"/><path d="M15 4 L28 -4" stroke="#7d93a3" stroke-width="3" stroke-linecap="round"/><path d="M3 0 q5 -9 10 0" stroke="#5f7482" stroke-width="2" fill="none"/></g></g>`;
      s += `<g id="gdrops" opacity="0" fill="#4cc9f0">${[0, 1, 2, 3, 4].map(() => '<circle r="2.2"/>').join('')}</g>`;
      s += `<g id="gfr" transform="translate(${SIT.x},${SIT.y}) scale(.5)"><g id="gfrIn" class="gfritzi" transform="translate(110,0) scale(-1,1)">${inner}</g></g>`;
    }
    return s + '</svg>';
  }

  function info(points) {
    const p = Math.max(0, points | 0), full = BUSHES.length * PER;
    const blooming = BUSHES.filter((b, i) => p - i * PER >= PER).length;
    let next;
    if (p < full) { const n = PER - (p % PER); next = `Noch ${n} ${n === 1 ? 'Sieg' : 'Siege'} bis zur nächsten Blüte`; }
    else {
      const e = EXTRAS.find(x => x.at > p);
      next = e ? `Noch ${e.at - p} ${e.at - p === 1 ? 'Sieg' : 'Siege'}, dann kommt ${e.name} dazu` : 'Der Garten ist komplett. Herzlichen Glückwunsch!';
    }
    return { blooming, total: BUSHES.length, next, full: p >= full };
  }

  // Fritzi läuft zur Pflanze, gießt, die Pflanze wächst, dann setzt er sich zurück auf die Düne (unter 3 Sekunden)
  function animate(root, i, toStage, done) {
    const g = root.querySelector('#gfr'), inner = root.querySelector('#gfrIn');
    const can = root.querySelector('#gcan'), canIn = root.querySelector('#gcanIn'), dropsG = root.querySelector('#gdrops');
    if (!g) return;
    const drops = [...dropsG.querySelectorAll('circle')];
    const b = BUSHES[i];
    const leftOfBush = b.x + 85 > 636;             // ganz rechts: von links gießen
    const tx = leftOfBush ? b.x - 84 : b.x + 24, ty = b.y - 38;
    const faceLeft = !leftOfBush;
    const T1 = 1100, T2 = 1000, T3 = 850;
    const place = (x, y, left) => {
      g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(.5)`);
      inner.setAttribute('transform', left ? 'translate(110,0) scale(-1,1)' : '');
    };
    const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const cx = faceLeft ? tx - 14 : tx + 52, cy = ty + 2;
    // Tülle nach dem Kippen um 28 Grad: ca. 30 Einheiten seitlich, 7 tiefer; Ziel ist der Boden an der Pflanze
    const tipX = faceLeft ? cx - 30 : cx + 30, tipY = cy + 7, endX = b.x + (faceLeft ? 6 : -6), endY = b.y - 4;
    let grown = false;
    const t0 = performance.now();
    inner.classList.add('walk');
    const frame = now => {
      if (!root.isConnected) return;
      const t = now - t0;
      if (t < T1) {
        const k = ease(t / T1);
        place(SIT.x + (tx - SIT.x) * k, SIT.y + (ty - SIT.y) * k, tx < SIT.x);
      } else if (t < T1 + T2) {
        inner.classList.remove('walk');
        place(tx, ty, faceLeft);
        can.setAttribute('opacity', '1');
        can.setAttribute('transform', `translate(${cx},${cy})`);
        canIn.setAttribute('transform', `${faceLeft ? 'scale(-1,1) ' : ''}rotate(28 8 6)`);
        dropsG.setAttribute('opacity', '1');
        drops.forEach((d, n) => {
          const ph = ((t - T1) / 420 + n / drops.length) % 1;
          d.setAttribute('cx', (tipX + (endX - tipX) * ph + (n - 2) * 1.5).toFixed(1));
          d.setAttribute('cy', (tipY + (endY - tipY) * ph * ph).toFixed(1));
        });
        if (!grown && t > T1 + T2 * 0.55) {
          grown = true;
          if (toStage != null) {
            const gb = root.querySelector('#gb' + i);
            gb.innerHTML = bush(i, toStage);
            gb.classList.remove('gpop'); void gb.getBBox(); gb.classList.add('gpop');
          }
        }
      } else if (t < T1 + T2 + T3) {
        can.setAttribute('opacity', '0'); dropsG.setAttribute('opacity', '0');
        inner.classList.add('walk');
        const k = ease((t - T1 - T2) / T3);
        place(tx + (SIT.x - tx) * k, ty + (SIT.y - ty) * k, SIT.x < tx);
      } else {
        inner.classList.remove('walk');
        place(SIT.x, SIT.y, true);
        if (done) done();
        return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  window.Garden = { svg, info, animate, stage, PER, BUSHES: BUSHES.length };
})();
