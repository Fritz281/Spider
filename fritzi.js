/* Fritzi, die Schildkröte: kommt nach längerem Überlegen vorbei, gibt Tipps, schläft ein */
(function () {
  'use strict';
  const SVG = `
<svg viewBox="0 0 110 80" aria-label="Fritzi">
  <ellipse cx="54" cy="74" rx="40" ry="5" fill="rgba(0,0,0,.25)"/>
  <rect class="leg b" x="24" y="52" width="11" height="19" rx="5" fill="#86b85a"/>
  <rect class="leg a" x="38" y="54" width="11" height="17" rx="5" fill="#76a94c"/>
  <rect class="leg a" x="60" y="54" width="11" height="17" rx="5" fill="#76a94c"/>
  <rect class="leg b" x="74" y="52" width="11" height="19" rx="5" fill="#86b85a"/>
  <g class="body">
    <path d="M15 54 L5 60 L16 61Z" fill="#86b85a"/>
    <g class="head">
      <path d="M78 50 Q90 48 93 39" stroke="#94c468" stroke-width="12" fill="none" stroke-linecap="round"/>
      <circle cx="97" cy="34" r="12.5" fill="#9ccc6e"/>
      <g class="eye-open"><circle cx="101" cy="31" r="3.1" fill="#1b1b1b"/><circle cx="102.2" cy="29.8" r="1.1" fill="#fff"/></g>
      <path class="eye-closed" d="M97.5 31.5 q3.5 3 7 0" stroke="#1b1b1b" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M100 38.5 q4 3 7.5 -1" stroke="#2d4a1c" stroke-width="1.7" fill="none" stroke-linecap="round"/>
      <circle cx="95.5" cy="37.5" r="2.7" fill="#f4a3b4" opacity=".8"/>
      <g data-acc="santa"><path d="M85 26 Q96 6 113 19 L109 26Z" fill="#d62839"/><rect x="83" y="23" width="27" height="6" rx="3" fill="#fff"/><circle cx="113" cy="18" r="4" fill="#fff"/></g>
      <g data-acc="beanie"><path d="M85 27 Q97 8 109 27Z" fill="#3d6fd6"/><rect x="84" y="24" width="26" height="6" rx="3" fill="#2a54ad"/><circle cx="97" cy="10" r="4.2" fill="#fff"/></g>
      <g data-acc="flower"><g fill="#f06fae"><circle cx="90" cy="20" r="4"/><circle cx="96" cy="18" r="4"/><circle cx="93" cy="25" r="4"/><circle cx="87" cy="25" r="4"/><circle cx="99" cy="23" r="4"/></g><circle cx="93" cy="22" r="2" fill="#fde1ef"/></g>
      <g data-acc="sun"><rect x="95.5" y="27.5" width="11" height="7.5" rx="3.2" fill="#151515"/><path d="M96 30 H87" stroke="#151515" stroke-width="1.6"/><path d="M98 29.5 l3 0" stroke="#666" stroke-width="1"/></g>
      <g data-acc="leaf"><path d="M88 24 Q94 10 106 16 Q100 27 88 24Z" fill="#e07b1f"/><path d="M88 24 L103 17" stroke="#9a4d0e" stroke-width="1"/></g>
      <g data-acc="party"><path d="M88 25 L97 2 L106 25Z" fill="#ffcf3f"/><path d="M91 18 L103 18 M93.5 11 L100.5 11" stroke="#e84393" stroke-width="2.6"/><circle cx="97" cy="2" r="3.2" fill="#4cc9f0"/></g>
    </g>
    <path d="M13 56 Q15 15 51 13 Q86 15 88 56 Z" fill="#4f8a34"/>
    <g fill="#6aa846">
      <path d="M39 21 L51 17 L63 21 L63 33 L51 37 L39 33Z"/>
      <path d="M21 40 L33 36 L39 44 L35 53 L23 53 L19 45Z"/>
      <path d="M45 41 L57 41 L61 53 L41 53Z"/>
      <path d="M65 36 L77 40 L82 53 L68 53 L63 44Z"/>
    </g>
    <path d="M11 55 H90 Q90 62 84 62 H17 Q11 62 11 55Z" fill="#c9a86a"/>
  </g>
</svg>`;

  const TEXT = {
    enter: [
      'Moin, Connie! Brauchst du Hilfe? Tipp mich an!',
      'Hmm, knifflig? Ich hätte da eine Idee. Tipp mich an!',
      'Ganz in Ruhe, Connie. Ich bin auch nicht die Schnellste.',
      'Na, Connie? Tipp mich an, dann zeig ich dir was.',
      'Ich guck mal mit. Wenn du willst: einmal antippen!',
    ],
    hint: ['Guck mal hier!', 'Probier mal das!', 'Das hier könnte klappen.', 'Schildkrötentipp: da!', 'Ich würde das hier nehmen.'],
    stock: ['Vielleicht mal neue Karten austeilen?', 'Ich würde den Stapel antippen.'],
    stuck: ['Oh, das ist knifflig. Vielleicht ein paar Züge „Zurück“?'],
    wake: ['Huch! Bin wach, bin wach!', 'Oh! Hab nur kurz die Augen ausgeruht.'],
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const val = v => (typeof v === 'function' ? v() : v);

  const el = document.getElementById('fritzi');
  el.innerHTML = SVG;
  const opts = { onTap: () => 'hint', canAppear: () => true, bottom: () => 0, enabled: () => true, enterAfter: 30000, sleepAfter: () => val(opts.enterAfter) + 120000 };
  let state = 'hidden', last = Date.now(), x = -130, bubbleT = 0, moveT = 0;

  function setX(nx, ms) {
    el.style.transition = ms ? `transform ${ms}ms linear` : 'none';
    el.style.transform = `translateX(${nx}px)`;
    x = nx;
  }
  function currentX() {
    const r = el.getBoundingClientRect();
    return r.left;
  }
  function bubble(text, ms) {
    clearTimeout(bubbleT);
    el.querySelectorAll('.bubble').forEach(b => b.remove());
    if (!text) return;
    const b = document.createElement('div'); b.className = 'bubble'; b.textContent = text;
    el.appendChild(b);
    bubbleT = setTimeout(() => b.remove(), ms || 5000);
  }
  function zzz(on) {
    el.querySelectorAll('.zzz').forEach(z => z.remove());
    if (on) ['z', 'Z', 'z'].forEach(t => { const s = document.createElement('span'); s.className = 'zzz'; s.textContent = t; el.appendChild(s); });
  }

  function enter() {
    state = 'enter';
    el.hidden = false;
    el.classList.remove('flip', 'sleep');
    el.style.bottom = opts.bottom() + 'px';
    setX(-130, 0);
    void el.offsetWidth;
    const target = Math.round(innerWidth * 0.26);
    const ms = (target + 130) / 38 * 1000; // gemächliche 38 Pixel pro Sekunde
    el.classList.add('walk');
    setX(target, ms);
    clearTimeout(moveT);
    moveT = setTimeout(() => {
      if (state !== 'enter') return;
      el.classList.remove('walk');
      state = 'sit';
      bubble(pick(TEXT.enter), 6500);
    }, ms);
  }
  function sleep() {
    state = 'sleep';
    el.classList.remove('walk');
    el.classList.add('sleep');
    bubble(null);
    zzz(true);
  }
  function leave(fast) {
    if (state === 'hidden' || state === 'leave') return;
    const wasAsleep = state === 'sleep';
    state = 'leave';
    clearTimeout(moveT);
    const go = () => {
      zzz(false);
      el.classList.remove('sleep');
      const cx = currentX();
      setX(cx, 0); void el.offsetWidth;
      el.classList.add('flip', 'walk');
      const ms = fast ? 400 : (cx + 130) / 110 * 1000;
      setX(-130, ms);
      moveT = setTimeout(hide, ms + 50);
    };
    if (wasAsleep && !fast) { el.classList.remove('sleep'); zzz(false); bubble(pick(TEXT.wake), 1400); moveT = setTimeout(go, 1300); }
    else go();
  }
  function hide() {
    state = 'hidden'; el.hidden = true; el.classList.remove('walk', 'flip', 'sleep'); zzz(false); bubble(null);
  }

  el.addEventListener('pointerdown', e => {
    e.stopPropagation(); e.preventDefault();
    if (state === 'leave' || state === 'hidden') return;
    if (state === 'sleep') { el.classList.remove('sleep'); zzz(false); }
    if (state === 'enter') { clearTimeout(moveT); setX(currentX(), 0); el.classList.remove('walk'); }
    state = 'sit';
    last = Date.now() - val(opts.enterAfter); // bleibt noch eine Weile sitzen
    const r = opts.onTap();
    bubble(pick(TEXT[r] || TEXT.hint), 4000);
  });

  setInterval(() => {
    if (document.hidden) { last = Date.now(); return; }
    if (!opts.enabled() || !opts.canAppear()) {
      last = Date.now();
      if (state !== 'hidden' && state !== 'leave') leave(!opts.enabled());
      return;
    }
    const idle = Date.now() - last;
    if (state === 'hidden' && idle >= val(opts.enterAfter)) enter();
    else if (state === 'sit' && idle >= val(opts.sleepAfter)) sleep();
  }, 1000);

  window.Fritzi = {
    init(o) { Object.assign(opts, o); },
    activity() { last = Date.now(); if (state !== 'hidden') leave(false); },
    setAccessory(name) { el.querySelectorAll('[data-acc]').forEach(g => { g.style.display = g.dataset.acc === name ? '' : 'none'; }); },
    hideNow() { clearTimeout(moveT); hide(); last = Date.now(); },
    get state() { return state; },
    svg: SVG,
    _force(s) { if (s === 'enter') enter(); if (s === 'sleep') sleep(); }, // für Tests
  };
})();
