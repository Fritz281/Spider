/* Fritzi, die Schildkröte (ein Er): kommt nach längerem Überlegen vorbei, gibt Tipps, schläft ein,
   feiert Siege mit, kommentiert fertige Reihen und viel „Zurück“. Texte stehen unten in TEXT. */
(function () {
  'use strict';
  const SVG = `
<svg viewBox="0 0 110 80" aria-label="Fritzi">
  <ellipse cx="54" cy="74" rx="40" ry="5" fill="rgba(0,0,0,.25)"/>
  <rect class="leg b" x="24" y="52" width="11" height="19" rx="5" fill="#86b85a"/>
  <rect class="leg a" x="38" y="54" width="11" height="17" rx="5" fill="#76a94c"/>
  <rect class="leg a" x="60" y="54" width="11" height="17" rx="5" fill="#76a94c"/>
  <rect class="leg b front" x="74" y="52" width="11" height="19" rx="5" fill="#86b85a"/>
  <g class="body">
    <path d="M15 54 L5 60 L16 61Z" fill="#86b85a"/>
    <g class="head">
      <path d="M78 50 Q90 48 93 39" stroke="#94c468" stroke-width="12" fill="none" stroke-linecap="round"/>
      <circle cx="97" cy="34" r="12.5" fill="#9ccc6e"/>
      <g class="eye-open"><circle cx="101" cy="31" r="3.1" fill="#1b1b1b"/><circle cx="102.2" cy="29.8" r="1.1" fill="#fff"/></g>
      <path class="eye-closed" d="M97.5 31.5 q3.5 3 7 0" stroke="#1b1b1b" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path class="smile" d="M100 38.5 q4 3 7.5 -1" stroke="#2d4a1c" stroke-width="1.7" fill="none" stroke-linecap="round"/>
      <ellipse class="yawn" cx="104.5" cy="39.5" rx="3.2" ry="4" fill="#6b2b20" style="display:none"/>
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
    <g data-cake style="display:none">
      <rect x="34" y="1" width="34" height="14" rx="3" fill="#f7d9a8"/>
      <rect x="34" y="1" width="34" height="5" rx="2.5" fill="#ff8fb3"/>
      <circle cx="40" cy="3" r="2.6" fill="#e0263b"/><circle cx="62" cy="3" r="2.6" fill="#e0263b"/>
      <rect x="49.5" y="-11" width="3" height="12" rx="1" fill="#4cc9f0"/>
      <ellipse class="flame" cx="51" cy="-14" rx="2.6" ry="4" fill="#ffb703"/>
    </g>
  </g>
  <g class="wpose">
    <g class="wcan">
      <path d="M121 38 Q106 46 121 54" stroke="#4e6b80" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <path d="M143 50 L158 37" stroke="#7d9bb0" stroke-width="4.6" stroke-linecap="round"/>
      <ellipse cx="160" cy="35" rx="3.6" ry="4.8" transform="rotate(48 160 35)" fill="#4e6b80"/>
      <rect x="119" y="36" width="26" height="18" rx="4" fill="#7d9bb0" stroke="#4e6b80" stroke-width="1.5"/>
      <rect x="119" y="41" width="26" height="3" fill="#6a879c"/>
      <rect x="118" y="33.5" width="28" height="4" rx="2" fill="#4e6b80"/>
      <path d="M124 48 h10" stroke="#a9c1d1" stroke-width="2" stroke-linecap="round"/>
    </g>
    <path d="M84 60 Q99 55 111 47.5" stroke="#86b85a" stroke-width="9.5" fill="none" stroke-linecap="round"/>
    <circle cx="114" cy="46" r="5.4" fill="#7aad4f"/>
    <path d="M111.5 42.6 q2.6 2.6 5.2 0" stroke="#5d8f3a" stroke-width="1.2" fill="none"/>
    <g class="wdrops" fill="#4cc9f0">${'<circle r="2.4" opacity="0"/>'.repeat(9)}</g>
    <ellipse class="wsplash" cx="182" cy="73" rx="10" ry="2.6" fill="#4cc9f0" opacity="0"/>
  </g>
</svg>`;

  const TEXT = {
    // erscheint nach der Wartezeit
    enter: [
      "Moin, Connie! Brauchst du 'nen Tipp? Einfach antippen.",
      'So lange hab ich zuletzt über ein Salatblatt nachgedacht. Soll ich helfen?',
      'Keine Eile, Connie. Schildkröten werden alt, weil sie nie hetzen.',
      "Ich hab Zeit. Viel Zeit. Ich bin 'ne Schildkröte.",
      'Ich guck nur ganz unauffällig mit. Antippen, wenn du magst.',
      'Hmm, knifflig, was? Ich hätte da so eine Ahnung.',
      'Ich hab mich extra beeilt. Also, für meine Verhältnisse.',
      'Schildkrötenweisheit gefällig? Einmal antippen genügt.',
      'Ich hab da was gesehen. Verrat ich aber nur, wenn du mich antippst.',
    ],
    // erscheint nach 23 Uhr (mit Gähnen)
    night: [
      '*gähn* Noch wach, Connie? Ich bin schon halb im Panzer verschwunden.',
      'Es ist spät, Connie. Eine Runde noch, dann ab ins Bett?',
    ],
    // beim Antippen, wenn er einen Zug zeigt
    hint: [
      'Guck mal hier! Hab ich mit meinen kleinen Augen sofort gesehen.',
      "Probier's mal damit.",
      'Da! Und jetzt tu so, als wärst du selbst drauf gekommen.',
      'Das hier. Gern geschehen. Als Bezahlung nehm ich eine Erdbeere.',
      'Ganz ehrlich? Ich würde das hier nehmen.',
      'Psst, nicht weitersagen: da!',
      'Langsam, aber sicher: hier entlang.',
      'Das hätte ich dir schon vor fünf Minuten sagen können.',
      "Ich zeig's dir. Zählt dann aber nicht mehr für „Ganz allein“.",
      'Schildkrötentipp: Da geht was.',
    ],
    stock: [
      'Ich würd mal neue Karten austeilen. Frischer Wind von der Nordsee!',
      'Tipp mal auf den Stapel. Glaub mir, ich hatte genug Zeit zum Nachdenken.',
    ],
    stuck: ['Puh, da komm sogar ich nicht weiter. Vielleicht ein paar Züge zurück?'],
    wake: [
      'Huch! Ich war wach. Ich hab nur mit geschlossenen Augen nachgedacht.',
      'Oh! Schon weiter? Ich hab grad von Salat geträumt.',
    ],
    // kurz vom Rand: fertige Reihe (3. und 6.) und viel „Zurück“
    row: ['Zack, eine Reihe weg!', 'Wieder eine Reihe fertig. Läuft bei dir!', 'Ordnung muss sein. Schöne Reihe!', 'Eine Reihe weniger. Weiter so, Connie!'],
    undo: ['Zehnmal zurück? Ich bin ja auch langsam, aber wenigstens vorwärts.', 'Rückwärts kann ich auch. Aber nicht so gut wie du.'],
    // beim Sieg
    win: [
      'Gewonnen! Ich hab nie an dir gezweifelt. Na gut, einmal kurz.',
      'Bravo, Connie! Das feier ich mit einer Erdbeere.',
      'Sauber! Und ich hab nur zugeguckt.',
      'Alle Karten weg. Jetzt hab ich Zeit für ein Nickerchen.',
      'Spitzenklasse! Ich würde ja klatschen, aber meine Beine sind zu kurz.',
      'Gewonnen! Ich mach jetzt meinen Freudentanz. Dauert ein bisschen.',
      'Wieder ein Sieg für den Garten. Die Rhododendren freuen sich.',
      'Ich bin stolz auf dich, Connie. Und ein bisschen auf mich.',
    ],
    winFast: ['So schnell? Da komm ich ja gar nicht hinterher.', 'Neue Bestzeit! Ich war noch nicht mal richtig da.', 'Das ging fixer, als ich gucken kann.', 'Rekord! Das schreib ich in mein Schildkrötentagebuch.'],
    winNoHint: ['Ganz ohne mich geschafft? Beeindruckend. Und ein bisschen beleidigend.', 'Kein einziger Tipp. Brauchst du mich überhaupt noch?'],
    winUndo: ['Gewonnen! Mit ein paar Umwegen. Aber wer zählt schon mit? Ich. Ich zähl mit.', 'Viele Wege führen zum Ziel. Du hast so ziemlich alle genommen.'],
    winLate: ['Gewonnen! Und jetzt ab ins Bett, Connie.'],
    winBday: ['Ein Sieg zum Geburtstag! Das schönste Geschenk. Gleich nach Erdbeeren.'],
    winBloom: ['Guck mal in den Garten, da blüht was Neues!'],
    bday: ['Alles Gute zum Geburtstag, Connie! Der Kuchen ist für dich. Die Erdbeeren hab ich schon runtergefuttert.'],
  };

  // Ziehbeutel: jeder Text einmal, bevor sich einer wiederholt; nie zweimal hintereinander derselbe
  const BAGS = (/\/test\//.test(location.pathname) ? 'test.' : '') + 'sp.bags'; // Testversion getrennt
  let bags = {};
  try { bags = JSON.parse(localStorage.getItem(BAGS) || '{}'); } catch (e) { bags = {}; }
  function pick(cat) {
    const list = TEXT[cat] || TEXT.hint;
    let bag = bags[cat];
    if (!bag || !Array.isArray(bag.items) || !bag.items.length || bag.n !== list.length) {
      const items = list.map((_, i) => i);
      for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
      const last = bag ? bag.last : -1;
      if (items.length > 1 && items[items.length - 1] === last) [items[0], items[items.length - 1]] = [items[items.length - 1], items[0]];
      bag = bags[cat] = { items, last, n: list.length };
    }
    const i = bag.items.pop();
    bag.last = i;
    try { localStorage.setItem(BAGS, JSON.stringify(bags)); } catch (e) {}
    return list[i];
  }
  const val = v => (typeof v === 'function' ? v() : v);

  const el = document.getElementById('fritzi');
  el.innerHTML = SVG;
  const opts = {
    onTap: () => 'hint', canAppear: () => true, bottom: () => 0, enabled: () => true, isNight: () => false,
    enterAfter: 30000, sleepAfter: () => val(opts.enterAfter) + 120000,
  };
  let state = 'hidden', last = Date.now(), bubbleT = 0, moveT = 0;

  function setX(nx, ms) {
    el.style.transition = ms ? `transform ${ms}ms linear` : 'none';
    el.style.transform = `translateX(${nx}px)`;
  }
  const currentX = () => el.getBoundingClientRect().left;
  function bubble(text, ms, left) {
    clearTimeout(bubbleT);
    el.querySelectorAll('.bubble').forEach(b => b.remove());
    if (!text) return;
    const b = document.createElement('div'); b.className = 'bubble'; b.textContent = text;
    if (left != null) b.style.left = left + 'px';
    el.appendChild(b);
    bubbleT = setTimeout(() => b.remove(), ms || 5000);
  }
  function zzz(on) {
    el.querySelectorAll('.zzz').forEach(z => z.remove());
    if (on) ['z', 'Z', 'z'].forEach(t => { const s = document.createElement('span'); s.className = 'zzz'; s.textContent = t; el.appendChild(s); });
  }
  function yawn() {
    el.classList.add('yawning');
    setTimeout(() => el.classList.remove('yawning'), 1600);
  }
  function show(z) {
    el.hidden = false;
    el.classList.remove('flip', 'sleep', 'hop', 'walk');
    el.style.zIndex = z || '';
    el.style.pointerEvents = '';
    el.style.bottom = opts.bottom() + 'px';
  }

  function enter(text) {
    state = 'enter';
    show();
    setX(-130, 0); void el.offsetWidth;
    const target = Math.round(innerWidth * 0.26);
    const ms = (target + 130) / 38 * 1000; // gemächliche 38 Pixel pro Sekunde
    el.classList.add('walk');
    setX(target, ms);
    clearTimeout(moveT);
    moveT = setTimeout(() => {
      if (state !== 'enter') return;
      el.classList.remove('walk');
      state = 'sit';
      const night = opts.isNight();
      if (night) yawn();
      bubble(text || pick(night ? 'night' : 'enter'), text ? 9000 : 6500);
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
    if (state === 'hidden' || state === 'leave' || state === 'peek' || state === 'celebrate') return;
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
    if (wasAsleep && !fast) { el.classList.remove('sleep'); zzz(false); bubble(pick('wake'), 1800); moveT = setTimeout(go, 1700); }
    else go();
  }
  function hide() {
    state = 'hidden'; el.hidden = true;
    el.classList.remove('walk', 'flip', 'sleep', 'hop');
    el.style.zIndex = ''; el.style.pointerEvents = '';
    zzz(false); bubble(null);
  }

  // kurz vom linken Rand hereinschauen
  function peek(cat) {
    if (!opts.enabled() || (state !== 'hidden')) return false;
    state = 'peek';
    show(850);
    el.style.pointerEvents = 'none';
    setX(-130, 0); void el.offsetWidth;
    setX(-38, 350);
    bubble(pick(cat), 2900, 70);
    clearTimeout(moveT);
    moveT = setTimeout(() => {
      setX(-130, 350);
      moveT = setTimeout(hide, 400);
    }, 3000);
    return true;
  }

  // beim Sieg: läuft vor die fliegenden Karten, hüpft und sagt etwas
  function celebrate(cat) {
    clearTimeout(moveT);
    zzz(false);
    state = 'celebrate';
    show(9700); // über der Gewinn-Kaskade
    el.style.pointerEvents = 'none';
    setX(-130, 0); void el.offsetWidth;
    const target = Math.round(innerWidth * 0.3);
    const ms = 1300;
    el.classList.add('walk');
    setX(target, ms);
    moveT = setTimeout(() => {
      el.classList.remove('walk');
      el.classList.add('hop');
      bubble(pick(cat), 15000);
    }, ms);
  }

  el.addEventListener('pointerdown', e => {
    e.stopPropagation(); e.preventDefault();
    if (state === 'leave' || state === 'hidden' || state === 'peek' || state === 'celebrate') return;
    if (state === 'sleep') { el.classList.remove('sleep'); zzz(false); }
    if (state === 'enter') { clearTimeout(moveT); setX(currentX(), 0); el.classList.remove('walk'); }
    state = 'sit';
    last = Date.now() - val(opts.enterAfter); // bleibt noch eine Weile sitzen
    const r = opts.onTap();
    bubble(pick(TEXT[r] ? r : 'hint'), 4500);
  });

  setInterval(() => {
    if (state === 'peek' || state === 'celebrate') return;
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
    activity() { last = Date.now(); if (state !== 'hidden' && state !== 'peek' && state !== 'celebrate') leave(false); },
    setAccessory(name) { el.querySelectorAll('[data-acc]').forEach(g => { g.style.display = g.dataset.acc === name ? '' : 'none'; }); },
    setCake(on) { const c = el.querySelector('[data-cake]'); if (c) c.style.display = on ? '' : 'none'; },
    hideNow() { clearTimeout(moveT); hide(); last = Date.now(); },
    peek, celebrate,
    endCelebrate() { if (state === 'celebrate') { clearTimeout(moveT); hide(); last = Date.now(); } },
    visit(text) { if (state === 'hidden' && opts.enabled()) enter(text); },
    pick,
    get state() { return state; },
    svg: SVG,
    TEXT,
    _force(s) { if (s === 'enter') enter(); if (s === 'sleep') sleep(); }, // für Tests
  };
})();
