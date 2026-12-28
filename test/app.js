'use strict';
/*
 * Spider-Solitär für Connie
 * Karten-ID 0..103 (siehe spider-core.js). Farbe pro Spiel in SUIT[id], Wert = id % 13.
 */
(() => {
  const $ = s => document.querySelector(s);
  const board = $('#board');
  const modal = $('#modal');
  const Core = window.SpiderCore;
  const POOL = window.SPIDER_DEALS || { 1: [], 2: [], 4: [] };

  // ---------- Datum (für Tests per ?date=JJJJ-MM-TT überschreibbar) ----------
  const dateParam = new URLSearchParams(location.search).get('date');
  const now = () => {
    if (!dateParam) return new Date();
    const d = new Date(dateParam + 'T' + new Date().toTimeString().slice(0, 8));
    return isNaN(d) ? new Date() : d;
  };

  // ---------- Testversion (Ordner /test/): eigener Speicher, damit Spielstände der echten App unberührt bleiben ----------
  const TEST = /\/test\//.test(location.pathname), NS = TEST ? 'test.' : '';
  if (TEST) {
    document.title = 'Solitär Test';
    document.querySelector('meta[name=apple-mobile-web-app-title]').setAttribute('content', 'Solitär Test');
    document.querySelector('link[rel=manifest]').remove(); // sonst hieße das Icon wie die echte App
    const b = document.createElement('div');
    b.id = 'testBadge'; b.textContent = 'TEST';
    b.style.cssText = 'position:fixed;left:calc(8px + env(safe-area-inset-left,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:700;padding:3px 9px;border-radius:8px;background:#ffd84a;color:#2a2100;font-weight:700;font-size:13px;pointer-events:none';
    document.body.appendChild(b);
  }

  // ---------- Speicher ----------
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(NS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { /* voll */ } },
  };
  const DEFAULTS = { suits: 1, labels: 'en', bg: 'green', back: 'blue', fritzi: true, fritziDelay: 30, seasons: true, dealEmpty: false };
  let settings = Object.assign({}, DEFAULTS, LS.get('sp.settings', {}));
  const emptyStats = () => ({ played: 0, won: 0, bestTime: null, bestMoves: null, times: [] });
  let stats = Object.assign({ 1: emptyStats(), 2: emptyStats(), 4: emptyStats(), totalWins: 0, fritziTaps: 0, day: '', dayWins: 0 }, LS.get('sp.stats', {}));
  let ach = LS.get('sp.ach', {});
  const saveStats = () => LS.set('sp.stats', stats);

  const LABELS = {
    de: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'],
    en: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'],
  };
  const rankOf = id => id % 13;
  const SUIT = new Array(104).fill(0);
  const isRed = s => s === 1 || s === 2;
  const rnd = n => Math.floor(Math.random() * n);

  let S = null, hist = [], busy = false, moved = new Set(), M = null;
  const pos = new Array(104);

  // ---------- DOM ----------
  const mkSlot = (cls, html) => { const el = document.createElement('div'); el.className = 'slot ' + (cls || ''); el.innerHTML = html || ''; board.appendChild(el); return el; };
  const slots = { stock: mkSlot('stock'), done: mkSlot('done', 'K'), tab: [...Array(10)].map(() => mkSlot('tab')) };
  slots.stock.dataset.slot = 'stock';
  const stockBadge = document.createElement('div'); stockBadge.className = 'badge'; board.appendChild(stockBadge);
  const cardEls = [];
  for (let id = 0; id < 104; id++) {
    const el = document.createElement('div');
    el.className = 'card'; el.dataset.id = id;
    el.innerHTML = '<div class="inner"><div class="face"><span class="rk"></span><svg class="sm"><use href="#s0"/></svg><svg class="bg"><use href="#s0"/></svg></div><div class="back"></div></div>';
    board.appendChild(el); cardEls.push(el);
  }

  function applyFaces() {
    const base = Core.suitTable(S.suits), L = LABELS[settings.labels] || LABELS.en;
    for (let id = 0; id < 104; id++) {
      SUIT[id] = S.perm[base[id]];
      const el = cardEls[id];
      el.classList.toggle('red', isRed(SUIT[id]));
      el.querySelector('.rk').textContent = L[rankOf(id)];
      el.querySelectorAll('use').forEach(u => u.setAttribute('href', '#s' + SUIT[id]));
    }
  }
  function applyLook() {
    document.body.classList.remove('bg-green', 'bg-sea', 'bg-sand');
    document.body.classList.add('bg-' + settings.bg);
    board.classList.remove('cb-blue', 'cb-light', 'cb-waves', 'cb-rhodo');
    board.classList.add('cb-' + settings.back);
    const theme = { green: '#0d5c39', sea: '#145a73', sand: '#d8c08f' }[settings.bg];
    document.querySelector('meta[name=theme-color]').setAttribute('content', theme);
  }

  // ---------- Spielstart ----------
  function pickSeed(suits) {
    const pool = POOL[suits] || [];
    if (!pool.length) return (crypto.getRandomValues(new Uint32Array(1))[0]);
    const key = 'sp.played' + suits;
    const played = new Set(LS.get(key, []));
    let cand = pool.filter(s => !played.has(s));
    if (!cand.length) { cand = pool; LS.set(key, []); }
    return cand[rnd(cand.length)];
  }
  function markSeedPlayed(suits, seed) {
    const key = 'sp.played' + suits;
    const arr = LS.get(key, []);
    if (!arr.includes(seed)) { arr.push(seed); LS.set(key, arr); }
  }
  function randomPerm(suits) {
    if (suits === 1) return [0, 1, 2, 3];
    if (suits === 2) {
      const o = [[0, 1], [0, 2], [3, 1], [3, 2]][rnd(4)]; // immer eine schwarze und eine rote Farbe
      return rnd(2) ? [o[0], o[1], 2, 3] : [o[1], o[0], 2, 3];
    }
    const a = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* Spielprotokoll, nur auf diesem Gerät: Grundlage, um zu schwere Spiele auszusortieren.
     Ergebnis: g gewonnen, a abgebrochen, n neu begonnen. Bewertung: f festgefahren, l zu leicht, k keine Lust mehr. */
  function logGame(result, rating) {
    const d = now(), p2 = n => String(n).padStart(2, '0'), log = LS.get('sp.log', []);
    log.push([`${d.getFullYear() % 100}${p2(d.getMonth() + 1)}${p2(d.getDate())}`, S.suits, S.seed, result, S.moves, S.elapsed,
      S.hintCount || 0, S.undoCount || 0, S.done.length, S.stock.length / 10, rating || '-']);
    LS.set('sp.log', log.slice(-200));
  }

  function newGame(o = {}) {
    if (S && S.counted && !S.won) logGame(o.seed != null ? 'n' : 'a', o.rating);
    const suits = o.suits || settings.suits;
    const seed = o.seed != null ? o.seed : pickSeed(suits);
    const perm = o.perm || randomPerm(suits);
    const { cols, stock } = Core.deal(seed);
    S = {
      seed, suits, perm, cols, stock, up: Array(104).fill(0), done: [],
      moves: 0, elapsed: 0, won: false, counted: false, usedUndo: false, usedHint: false,
    };
    cols.forEach(c => { S.up[c[c.length - 1]] = 1; });
    markSeedPlayed(suits, seed);
    hist = []; busy = false; moved.clear(); hintState.key = '';
    FX.stop();
    closeModal();
    applyFaces();
    save();
    layout(true);
    dealAnimation();
    updateHud();
  }

  function validState(s) {
    try {
      if (!s || !Array.isArray(s.cols) || s.cols.length !== 10 || !Array.isArray(s.done)) return false;
      const all = [...s.stock, ...s.cols.flat(), ...s.done.flat()];
      return all.length === 104 && new Set(all).size === 104 && s.up.length === 104 && [1, 2, 4].includes(s.suits);
    } catch (e) { return false; }
  }

  // ---------- Regeln ----------
  function runStart(c) {
    const p = S.cols[c];
    if (!p.length) return -1;
    let k = p.length - 1;
    while (k > 0 && S.up[p[k - 1]] && SUIT[p[k - 1]] === SUIT[p[k]] && rankOf(p[k - 1]) === rankOf(p[k]) + 1) k--;
    return k;
  }
  const canPick = (c, idx) => S.up[S.cols[c][idx]] && idx >= runStart(c);
  function canDrop(head, t) {
    const q = S.cols[t];
    if (!q.length) return true;
    const top = q[q.length - 1];
    return !!S.up[top] && rankOf(top) === rankOf(head) + 1;
  }
  function flipTop(c) { const p = S.cols[c]; if (p.length && !S.up[p[p.length - 1]]) S.up[p[p.length - 1]] = 1; }

  function snapshot() { return JSON.stringify({ cols: S.cols, stock: S.stock, up: S.up, done: S.done, moves: S.moves }); }
  function pushHist() { hist.push(snapshot()); if (hist.length > 500) hist.shift(); }
  function markPlayed() {
    if (!S.counted) { S.counted = true; stats[S.suits].played++; saveStats(); }
  }

  let undoStreak = 0;
  function move(c, idx, t) {
    undoStreak = 0;
    pushHist();
    const cards = S.cols[c].splice(idx);
    S.cols[t].push(...cards);
    flipTop(c);
    S.moves++; markPlayed();
    moved = new Set(cards);
    afterMove(260);
  }

  function dealRow() {
    if (busy || S.won) return;
    if (!S.stock.length) { toast('Der Stapel ist leer'); return; }
    const empty = settings.dealEmpty ? -1 : S.cols.findIndex(p => !p.length);
    if (empty >= 0) {
      toast('Erst alle leeren Spalten füllen, dann austeilen (änderbar im Menü)');
      flashEl(slots.tab[empty]);
      return;
    }
    undoStreak = 0;
    pushHist();
    const row = S.stock.splice(0, 10);
    row.forEach((id, i) => { S.cols[i].push(id); S.up[id] = 1; cardEls[id].style.transitionDelay = (i * 45) + 'ms'; });
    S.moves++; markPlayed();
    moved = new Set(row);
    afterMove(10 * 45 + 260);
    setTimeout(() => row.forEach(id => { cardEls[id].style.transitionDelay = ''; }), 10 * 45 + 300);
  }

  function undo() {
    if (busy || S.won) return;
    if (!hist.length) { toast('Nichts zum Rückgängigmachen'); return; }
    Object.assign(S, JSON.parse(hist.pop()));
    S.usedUndo = true;
    S.undoCount = (S.undoCount || 0) + 1;
    undoStreak++;
    if (undoStreak % 10 === 0) Fritzi.peek('undo');
    moved.clear();
    layout(); updateHud(); save(); refreshAuto();
  }

  function afterMove(wait) {
    layout(); updateHud(); save();
    hintState.key = '';
    clearTimeout(afterMove.t);
    afterMove.t = setTimeout(() => { moved.clear(); applyZ(); }, wait);
    const comp = findCompleted();
    if (comp.length) { busy = true; setTimeout(() => complete(comp), wait); }
    else refreshAuto();
  }

  function findCompleted() {
    const res = [];
    for (let c = 0; c < 10; c++) {
      const p = S.cols[c], n = p.length;
      if (n < 13 || rankOf(p[n - 1]) !== 0) continue;
      let ok = true;
      for (let k = 1; k < 13 && ok; k++) {
        const a = p[n - 1 - k], b = p[n - k];
        ok = S.up[a] && SUIT[a] === SUIT[b] && rankOf(a) === rankOf(b) + 1;
      }
      if (ok) res.push(c);
    }
    return res;
  }

  function complete(cols) {
    const runs = [];
    cols.forEach(c => { const run = S.cols[c].splice(-13); S.done.push(run); runs.push(run); flipTop(c); });
    runs.forEach(run => run.forEach((id, k) => { cardEls[id].style.transitionDelay = ((12 - k) * 32) + 'ms'; }));
    moved = new Set(runs.flat());
    layout(); save(); updateHud();
    const t = 12 * 32 + 320;
    setTimeout(() => {
      runs.flat().forEach(id => { cardEls[id].style.transitionDelay = ''; });
      moved.clear(); applyZ();
      busy = false;
      if (S.done.length === 8) win();
      else {
        refreshAuto();
        if (S.done.length % 3 === 0) Fritzi.peek('row');
      }
    }, t);
  }

  // ---------- Tipps ----------
  const hintState = { key: '', idx: 0, list: [], plan: [] };
  // Lage, wie sie am Bildschirm zu sehen ist: von verdeckten Karten nur die Anzahl
  function visibleView() {
    const hid = S.cols.map(p => p.filter(id => !S.up[id]).length);
    return { hid, open: S.cols.map((p, i) => p.slice(hid[i]).map(id => SUIT[id] * 13 + rankOf(id))), done: S.done.length };
  }
  function listMoves() {
    const out = [];
    const v = visibleView();
    const empty = S.cols.findIndex(p => !p.length);
    for (let c = 0; c < 10; c++) {
      const p = S.cols[c];
      if (!p.length) continue;
      const k = runStart(c), head = p[k];
      const under = k > 0 ? p[k - 1] : -1;
      const reveals = under >= 0 && !S.up[under];
      const linked = under >= 0 && S.up[under] && rankOf(under) === rankOf(head) + 1;
      const bt = Core.bestDrop(v, c, k - v.hid[c]);
      for (let t = 0; t < 10; t++) {
        if (t !== bt) continue; // je Reihe nur das beste Ziel
        const top = S.cols[t][S.cols[t].length - 1];
        const same = SUIT[top] === SUIT[head];
        if (linked && !(same && SUIT[under] !== SUIT[head])) continue; // bringt nichts
        let score = same ? 50 : 20;
        if (reveals) score += 30;
        if (k === 0) score += 25;
        out.push({ c, k, t, score });
      }
      if (empty >= 0 && k > 0 && !linked) out.push({ c, k, t: empty, score: reveals ? 15 : 5 });
    }
    return out.sort((a, b) => b.score - a.score);
  }

  // Tipps: zuerst der vorausgerechnete Zug, bei erneutem Tippen die übrigen Möglichkeiten
  function hintList() {
    const v = visibleView(), key = Core.viewKey(v);
    let step = hintState.plan.find(p => p.from === key); // begonnenen Plan weiterverfolgen
    if (!step) {
      const deep = S.suits > 1;
      hintState.plan = Core.plan(v, { stock: S.stock.length > 0, dealEmpty: settings.dealEmpty, width: deep ? 300 : 150, depth: deep ? 16 : 12 });
      step = hintState.plan[0];
    }
    const list = listMoves();
    const deal = S.stock.length ? [{ deal: true }] : [];
    if (!step) return list.concat(deal);
    if (step.deal) return deal.concat(list);
    const m = { c: step.c, k: step.k + v.hid[step.c], t: step.t };
    return [m].concat(list.filter(x => x.c !== m.c || x.k !== m.k || x.t !== m.t), deal);
  }

  // zeigt einen Tipp; Rückgabe für Fritzis Sprechblase
  function hint() {
    if (busy || S.won) return 'hint';
    S.usedHint = true; S.hintCount = (S.hintCount || 0) + 1; save();
    const key = S.moves + ':' + hist.length;
    if (hintState.key !== key) { hintState.key = key; hintState.idx = 0; hintState.list = hintList(); }
    hintState.shown = null;
    const list = hintState.list;
    const total = list.length;
    if (!total) { toast('Keine sinnvollen Züge mehr. Mit „Zurück“ kannst du Züge rückgängig machen.'); return 'stuck'; }
    const i = hintState.idx++ % total;
    if (!list[i].deal) {
      const m = hintState.shown = list[i];
      flash(S.cols[m.c].slice(m.k), 'hint');
      const q = S.cols[m.t];
      if (q.length) flash([q[q.length - 1]], 'hint'); else flashEl(slots.tab[m.t]);
      return 'hint';
    }
    const empty = settings.dealEmpty ? -1 : S.cols.findIndex(p => !p.length);
    if (empty >= 0) { toast('Fülle erst die leere Spalte, dann kannst du austeilen'); flashEl(slots.tab[empty]); return 'stock'; }
    flash([S.stock[S.stock.length - 1]], 'hint');
    toast('Tipp: Neue Karten vom Stapel austeilen');
    return 'stock';
  }

  // ---------- Fertigstellen ----------
  function planFinish() {
    if (S.stock.length || S.won) return null;
    if (S.cols.some(p => p.some(id => !S.up[id]))) return null;
    const sim = S.cols.map(p => p.slice());
    let done = S.done.length;
    const plan = [];
    const rs = c => { const p = sim[c]; if (!p.length) return -1; let k = p.length - 1; while (k > 0 && SUIT[p[k - 1]] === SUIT[p[k]] && rankOf(p[k - 1]) === rankOf(p[k]) + 1) k--; return k; };
    for (let iter = 0; iter < 300; iter++) {
      for (let c = 0; c < 10; c++) {
        const p = sim[c];
        if (p.length >= 13 && rs(c) <= p.length - 13 && rankOf(p[p.length - 1]) === 0 && rankOf(p[p.length - 13]) === 12) { p.length -= 13; done++; }
      }
      if (done === 8) return plan;
      let mv = null;
      for (let c = 0; c < 10 && !mv; c++) {
        const k = rs(c); if (k < 0) continue;
        const head = sim[c][k];
        for (let t = 0; t < 10; t++) {
          if (t === c || !sim[t].length) continue;
          const top = sim[t][sim[t].length - 1];
          if (SUIT[top] === SUIT[head] && rankOf(top) === rankOf(head) + 1) { mv = { c, k, t }; break; }
        }
      }
      if (!mv) {
        const e = sim.findIndex(p => !p.length);
        if (e < 0) return null;
        for (let c = 0; c < 10 && !mv; c++) { const k = rs(c); if (k > 0) mv = { c, k, t: e }; }
        if (!mv) return null;
      }
      sim[mv.t].push(...sim[mv.c].splice(mv.k));
      plan.push(mv);
    }
    return null;
  }
  let autoRun = false;
  function refreshAuto() { $('#autoBtn').hidden = autoRun || busy || !planFinish(); }
  function autoFinish() {
    const plan = planFinish();
    if (!plan || busy) return;
    $('#autoBtn').hidden = true;
    autoRun = true;
    let i = 0;
    const step = () => {
      if (S.won) { autoRun = false; return; }
      if (busy) { setTimeout(step, 120); return; }
      if (i >= plan.length) { autoRun = false; refreshAuto(); return; }
      const m = plan[i++];
      move(m.c, m.k, m.t);
      setTimeout(step, 300);
    };
    step();
  }

  // ---------- Gewinnen ----------
  const FAST = { 1: 7 * 60, 2: 15 * 60, 4: 30 * 60 }; // Startschwellen in Sekunden
  function isFast(t, prev, suits) {
    if (prev.length >= 4) {
      const s = prev.slice().sort((a, b) => a - b);
      return t <= s[Math.floor((s.length - 1) * 0.25)]; // schneller als in 3 von 4 bisherigen Siegen
    }
    return t <= FAST[suits];
  }

  function win() {
    if (S.won) return;
    S.won = true;
    logGame('g');
    $('#autoBtn').hidden = true;
    Fritzi.hideNow();
    const st = stats[S.suits], t = S.elapsed;
    const prevTimes = st.times.slice();
    const hadBest = st.bestTime != null;
    const newBest = !hadBest || t < st.bestTime;
    st.won++; st.times.push(t); if (st.times.length > 60) st.times.shift();
    if (newBest) st.bestTime = t;
    if (st.bestMoves == null || S.moves < st.bestMoves) st.bestMoves = S.moves;
    const today = now().toISOString().slice(0, 10);
    if (stats.day !== today) { stats.day = today; stats.dayWins = 0; }
    stats.dayWins++;
    stats.totalWins++;
    saveStats();
    const fast = isFast(t, prevTimes, S.suits);
    const fresh = checkAchievements({ win: true, fast });
    save();
    const piles = S.done.map(run => { const p = pos[run[0]]; const r = board.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y, ids: run }; });
    const L = LABELS[settings.labels] || LABELS.en;
    const d = now(), hr = d.getHours();
    const isBday = d.getMonth() === 2 && d.getDate() === 18;
    const bloom = stats.totalWins % Garden.PER === 0 && stats.totalWins <= Garden.PER * Garden.BUSHES;
    const cat = isBday ? 'winBday' : (fast || (newBest && hadBest)) ? 'winFast' : bloom ? 'winBloom' : !S.usedHint ? 'winNoHint'
      : (S.undoCount || 0) >= 10 ? 'winUndo' : (hr >= 23 || hr < 5) ? 'winLate' : 'win';
    if (settings.fritzi) setTimeout(() => Fritzi.celebrate(cat), 300);
    const show = () => {
      Fritzi.endCelebrate();
      showWin({ fast, record: newBest && hadBest, fresh });
      if (fast || (newBest && hadBest)) setTimeout(() => FX.fireworks(6000), 250);
    };
    FX.cascade({ piles, w: M.cw, h: M.ch, info: id => ({ label: L[rankOf(id)], suit: SUIT[id], red: isRed(SUIT[id]) }) }, show);
  }

  function showWin({ fast, record, fresh }) {
    const gi = Garden.info(stats.totalWins);
    let extra = '';
    if (record) extra += '<p class="special">🎆 Neue Bestzeit!</p>';
    else if (fast) extra += '<p class="special">🎆 Blitzschnell gelöst!</p>';
    if (fresh.length) extra += '<div class="chips">' + fresh.map(a => `<span>${a.icon} ${a.name}</span>`).join('') + '</div>';
    openModal(`<h2>🎉 Gewonnen, Connie!</h2>
      <p>Zeit: <b>${fmtTime(S.elapsed)}</b> &nbsp;·&nbsp; Züge: <b>${S.moves}</b></p>${extra}
      <p class="small">🌸 Dein Garten ist gewachsen. ${gi.next}.</p>
      <div class="btn2"><button class="btn" id="wGarden">Garten ansehen</button><button class="btn primary" id="wNew">Neues Spiel</button></div>`);
    $('#wNew').onclick = () => newGame();
    $('#wGarden').onclick = () => openGarden(true);
  }

  // ---------- Erfolge ----------
  const ACH = [
    { id: 'first', icon: '🏆', name: 'Erster Sieg', desc: 'Das erste Spiel gewonnen' },
    { id: 'w10', icon: '🥉', name: 'Zehn Siege', desc: '10 Spiele gewonnen' },
    { id: 'w50', icon: '🥈', name: 'Fünfzig Siege', desc: '50 Spiele gewonnen' },
    { id: 'w100', icon: '🥇', name: 'Hundert Siege', desc: '100 Spiele gewonnen' },
    { id: 'fast', icon: '🎆', name: 'Blitzschnell', desc: 'Ein Spiel besonders schnell gelöst' },
    { id: 'nohint', icon: '🧠', name: 'Ganz allein', desc: 'Gewonnen ohne Tipp' },
    { id: 'noundo', icon: '🎯', name: 'Kein Blick zurück', desc: 'Gewonnen ohne „Zurück“' },
    { id: 'two', icon: '♥️', name: 'Zwei Farben', desc: 'Ein Spiel mit 2 Farben gewonnen' },
    { id: 'four', icon: '🃏', name: 'Alle vier Farben', desc: 'Ein Spiel mit 4 Farben gewonnen' },
    { id: 'early', icon: '🌅', name: 'Frühaufsteherin', desc: 'Vor 8 Uhr morgens gewonnen' },
    { id: 'night', icon: '🌙', name: 'Nachteule', desc: 'Nach 23 Uhr gewonnen' },
    { id: 'five', icon: '☕', name: 'Fünf am Tag', desc: '5 Spiele an einem Tag gewonnen' },
    { id: 'bday', icon: '🎂', name: 'Geburtstagskind', desc: 'Am Geburtstag gewonnen' },
    { id: 'xmas', icon: '🎄', name: 'Weihnachtsspiel', desc: 'An Weihnachten gewonnen' },
    { id: 'fritzi', icon: '🐢', name: 'Fritzis Freundin', desc: 'Fritzi 10 Mal angetippt' },
    { id: 'bloom', icon: '🌸', name: 'Erste Blüte', desc: 'Die erste Pflanze im Garten blüht' },
    { id: 'garden', icon: '🏡', name: 'Garten in voller Blüte', desc: 'Alle Rhododendren und Rosen blühen' },
    { id: 'korb', icon: '🏖️', name: 'Ab in den Strandkorb', desc: '30 Siege: Strandkorb im Garten' },
  ];
  function unlock(id, list) {
    if (ach[id]) return;
    ach[id] = Date.now(); LS.set('sp.ach', ach);
    const a = ACH.find(x => x.id === id);
    if (list) list.push(a); else toast(`${a.icon} Neuer Erfolg: ${a.name}`);
  }
  function checkAchievements(ctx) {
    const list = [];
    if (ctx.win) {
      const d = now(), h = d.getHours(), m = d.getMonth() + 1, day = d.getDate(), w = stats.totalWins;
      unlock('first', list);
      if (w >= 10) unlock('w10', list);
      if (w >= 50) unlock('w50', list);
      if (w >= 100) unlock('w100', list);
      if (ctx.fast) unlock('fast', list);
      if (!S.usedHint) unlock('nohint', list);
      if (!S.usedUndo) unlock('noundo', list);
      if (S.suits === 2) unlock('two', list);
      if (S.suits === 4) unlock('four', list);
      if (h >= 4 && h < 8) unlock('early', list);
      if (h >= 23 || h < 4) unlock('night', list);
      if (stats.dayWins >= 5) unlock('five', list);
      if (m === 3 && day === 18) unlock('bday', list);
      if (m === 12 && day >= 24 && day <= 26) unlock('xmas', list);
      if (w >= Garden.PER) unlock('bloom', list);
      if (w >= Garden.PER * Garden.BUSHES) unlock('garden', list);
      if (w >= 30) unlock('korb', list);
    }
    return list;
  }

  // ---------- Darstellung ----------
  function layout(instant) {
    if (!S) return;
    const land = innerWidth > innerHeight;
    document.body.classList.toggle('land', land);
    const bw = board.clientWidth, bh = board.clientHeight;
    let cw, ch, gap, colX, tabY, stockX, stockY, doneX, doneY, doneDX, doneDY, availH;
    if (land) {
      gap = Math.max(4, Math.round(bw * 0.008));
      const topPad = 24; // Abstand zur iPhone-Oberkante (Wischgeste für Mitteilungen)
      cw = Math.floor((bw - gap * 13) / 11);
      ch = Math.round(cw * 1.4);
      if (ch > (bh - topPad) * 0.34) { ch = Math.floor((bh - topPad) * 0.34); cw = Math.floor(ch / 1.4); }
      const railX = bw - cw - gap;
      const step = (railX - gap * 2 - gap - cw) / 9;
      colX = i => Math.round(gap + i * step);
      tabY = topPad; availH = bh - gap;
      stockX = railX; stockY = topPad;
      doneX = railX; doneY = gap + ch + gap * 4; doneDX = 0;
      doneDY = Math.min(ch * 0.24, Math.max(4, (bh - gap - ch - doneY) / 7));
    } else {
      gap = Math.max(3, Math.round(bw * 0.01));
      cw = Math.floor((bw - gap * 11) / 10);
      ch = Math.round(cw * 1.4);
      colX = i => Math.round(gap + i * (cw + gap));
      stockX = colX(9); stockY = gap;
      doneX = colX(0); doneY = gap; doneDX = cw * 0.34; doneDY = 0;
      tabY = gap + ch + gap * 2; availH = bh - gap;
    }
    M = { cw, ch, colX, tabY, colBottom: [], land };
    board.style.setProperty('--cw', cw + 'px');
    board.style.setProperty('--ch', ch + 'px');

    const place = (el, x, y) => { el.style.transform = `translate(${x}px,${y}px)`; };
    place(slots.stock, stockX, stockY);
    place(slots.done, doneX, doneY);
    slots.tab.forEach((el, i) => place(el, colX(i), tabY));
    if (instant) cardEls.forEach(el => el.classList.add('nt'));

    // Stapel: je 10 Karten ein Häufchen
    const groups = Math.ceil(S.stock.length / 10);
    S.stock.forEach((id, k) => {
      const g = groups - 1 - Math.floor(k / 10); // vorderste Karten oben
      const gx = land ? stockX : stockX - g * cw * 0.16;
      const gy = land ? stockY + g * Math.min(6, ch * 0.06) : stockY;
      setPos(id, Math.round(gx), Math.round(gy), 10 + g * 12 + (k % 10));
    });
    stockBadge.style.display = groups ? '' : 'none';
    stockBadge.textContent = groups + '×';
    stockBadge.style.transform = `translate(${stockX + cw - 26}px, ${stockY + ch - 18 + (land ? (groups - 1) * Math.min(6, ch * 0.06) : 0)}px)`;

    S.done.forEach((run, i) => run.forEach((id, k) => setPos(id, Math.round(doneX + i * doneDX), Math.round(doneY + i * doneDY), 200 + i * 14 + (12 - k))));

    S.cols.forEach((p, c) => {
      let down = ch * 0.11, upOff = ch * 0.29;
      let nDown = 0, nUp = 0;
      for (let k = 0; k < p.length - 1; k++) S.up[p[k]] ? nUp++ : nDown++;
      const avail = availH - tabY;
      const need = () => ch + nDown * down + nUp * upOff;
      // 1. verdeckte Karten stauchen, 2. offene bis zur Lesbarkeitsgrenze, 3. notfalls enger, damit die Spalte immer passt
      if (need() > avail && nDown) down = Math.max(ch * 0.05, (avail - ch - nUp * upOff) / nDown);
      if (need() > avail && nUp) upOff = Math.max(ch * 0.16, (avail - ch - nDown * down) / nUp);
      if (need() > avail && nDown) down = Math.max(2, (avail - ch - nUp * upOff) / nDown);
      if (need() > avail && nUp) upOff = Math.max(3, (avail - ch - nDown * down) / nUp);
      let y = tabY;
      // enge Spalte: Wert kleiner schreiben, damit er ganz sichtbar bleibt
      const rk = upOff < cw * 0.42 ? Math.max(11, Math.floor(upOff * 0.92)) + 'px' : '';
      p.forEach((id, k) => {
        setPos(id, colX(c), Math.round(y), 400 + k);
        cardEls[id].style.setProperty('--rk', k < p.length - 1 ? rk : '');
        if (k < p.length - 1) y += S.up[id] ? upOff : down;
      });
      M.colBottom[c] = (p.length ? y : tabY) + ch;
    });
    if (instant) requestAnimationFrame(() => requestAnimationFrame(() => cardEls.forEach(el => el.classList.remove('nt'))));
  }
  function setPos(id, x, y, z) {
    pos[id] = { x, y, z };
    const el = cardEls[id];
    el.style.transform = `translate3d(${x}px,${y}px,0)`;
    el.style.zIndex = moved.has(id) ? z + 1000 : z;
    el.style.removeProperty('--rk');
    el.classList.toggle('up', !!S.up[id]);
  }
  function applyZ() { cardEls.forEach((el, id) => { if (pos[id]) el.style.zIndex = pos[id].z; }); }

  function dealAnimation() {
    const sp = pos[S.stock[S.stock.length - 1]] || { x: 0, y: 0 };
    const tab = S.cols.flat();
    tab.forEach(id => { const el = cardEls[id]; el.classList.add('nt'); el.style.transform = `translate3d(${sp.x}px,${sp.y}px,0)`; });
    void board.offsetHeight;
    let k = 0;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) { const id = S.cols[c][r]; if (id != null) cardEls[id].style.transitionDelay = (k++ * 18) + 'ms'; }
    tab.forEach(id => cardEls[id].classList.remove('nt'));
    layout();
    setTimeout(() => tab.forEach(id => { cardEls[id].style.transitionDelay = ''; }), 54 * 18 + 400);
  }

  const fmtTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function updateHud() {
    $('#time').textContent = fmtTime(S.elapsed);
    $('#moves').textContent = S.moves;
    $('#btnUndo').disabled = !hist.length || busy;
  }
  function flash(ids, cls) {
    ids.forEach(id => {
      const inn = cardEls[id].firstElementChild;
      inn.classList.remove(cls); void inn.offsetWidth; inn.classList.add(cls);
      setTimeout(() => inn.classList.remove(cls), 1800);
    });
  }
  function flashEl(el) {
    el.style.transition = 'box-shadow .3s';
    el.style.boxShadow = '0 0 0 3px #ffd84a, 0 0 16px 4px rgba(255,216,74,.8)';
    setTimeout(() => { el.style.boxShadow = ''; }, 1500);
  }
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // ---------- Tippen und Ziehen ----------
  let drag = null;
  board.addEventListener('pointerdown', e => {
    Fritzi.activity();
    if (busy || !modal.hidden || drag || S.won) return;
    const cardEl = e.target.closest('.card');
    const slotEl = e.target.closest('.slot');
    let info = null;
    if (cardEl) {
      const id = +cardEl.dataset.id;
      if (S.stock.includes(id)) info = { stock: true };
      else {
        const c = S.cols.findIndex(p => p.includes(id));
        if (c < 0) return; // fertige Reihe
        const idx = S.cols[c].indexOf(id);
        info = { c, idx, ids: canPick(c, idx) ? S.cols[c].slice(idx) : [] };
      }
    } else if (slotEl && slotEl.dataset.slot === 'stock') info = { stock: true };
    else return;
    drag = Object.assign(info, { x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, moved: false, pid: e.pointerId, ids: info.ids || [] });
    e.preventDefault();
  });
  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved) {
      if (!drag.ids.length || Math.hypot(dx, dy) < 8) return;
      drag.moved = true;
      drag.ids.forEach((id, k) => { const el = cardEls[id]; el.classList.add('nt', 'dragging'); el.style.zIndex = 3000 + k; });
    }
    drag.dx = dx; drag.dy = dy;
    drag.ids.forEach(id => { const p = pos[id]; cardEls[id].style.transform = `translate3d(${p.x + dx}px,${p.y + dy}px,0)`; });
  });
  const endDrag = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag; drag = null;
    if (!d.moved) { if (!cancelled) onTap(d); }
    else {
      d.ids.forEach(id => cardEls[id].classList.remove('nt', 'dragging'));
      const t = cancelled ? -1 : findDrop(d);
      if (t >= 0) move(d.c, d.idx, t);
      else { moved = new Set(d.ids); layout(); setTimeout(() => { moved.clear(); applyZ(); }, 260); }
    }
    if (pendingReload) doReload();
  };
  window.addEventListener('pointerup', e => endDrag(e, false));
  window.addEventListener('pointercancel', e => endDrag(e, true));

  function findDrop(d) {
    const lead = d.ids[0];
    const r = { x: pos[lead].x + d.dx, y: pos[lead].y + d.dy, w: M.cw, h: M.ch };
    let best = -1, bestA = 0;
    for (let t = 0; t < 10; t++) {
      if (t === d.c || !canDrop(lead, t)) continue;
      const c = { x: M.colX(t), y: M.tabY, w: M.cw, h: M.colBottom[t] - M.tabY + M.ch * 0.4 };
      const ox = Math.min(r.x + r.w, c.x + c.w) - Math.max(r.x, c.x);
      const oy = Math.min(r.y + r.h, c.y + c.h) - Math.max(r.y, c.y);
      const a = ox > 0 && oy > 0 ? ox * oy : 0;
      if (a > bestA) { bestA = a; best = t; }
    }
    return best;
  }
  function bestTarget(c, idx) {
    // gerade angezeigter Tipp: markierte Karte geht genau dorthin, wo der Tipp hinzeigt
    const h = hintState.shown;
    if (h && hintState.key === S.moves + ':' + hist.length && h.c === c && h.k === idx) return h.t;
    const v = visibleView();
    let best = Core.bestDrop(v, c, idx - v.hid[c]);
    if (best < 0 && idx > 0) best = S.cols.findIndex(p => !p.length);
    return best;
  }
  function onTap(d) {
    if (d.stock) { dealRow(); return; }
    if (!d.ids.length) { flash([S.cols[d.c][d.idx]], 'shake'); return; }
    const t = bestTarget(d.c, d.idx);
    if (t >= 0) move(d.c, d.idx, t);
    else flash(d.ids, 'shake');
  }

  // ---------- Dialoge ----------
  function openModal(html, wide) { modal.innerHTML = `<div class="sheet${wide ? ' wide' : ''}">${html}</div>`; modal.hidden = false; }
  function closeModal() { modal.hidden = true; modal.innerHTML = ''; }
  modal.addEventListener('click', e => { if (e.target === modal && !S.won) closeModal(); });
  function confirmBox(title, text, okLabel, onOk) {
    openModal(`<h2>${title}</h2><p>${text}</p><div class="btn2"><button class="btn" id="cNo">Abbrechen</button><button class="btn primary" id="cOk">${okLabel}</button></div>`);
    $('#cOk').onclick = () => { closeModal(); onOk(); };
    $('#cNo').onclick = closeModal;
  }

  // Beenden eines laufenden Spiels, mit freiwilliger Bewertung (erst ab 10 Zügen)
  function endBox(title, text, okLabel, onOk) {
    let rating = '';
    confirmBox(title, text, okLabel, () => onOk(rating));
    if (S.moves < 10) return;
    const box = document.createElement('div');
    box.innerHTML = `<p class="small">Wie war das Spiel? Antworten ist freiwillig.</p><div class="rate">${[['f', 'Festgefahren'], ['l', 'Zu leicht'], ['k', 'Keine Lust mehr']].map(([v, l]) => `<button data-r="${v}">${l}</button>`).join('')}</div>`;
    modal.querySelector('.btn2').before(box);
    box.querySelectorAll('button').forEach(b => { b.onclick = () => {
      rating = rating === b.dataset.r ? '' : b.dataset.r;
      box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.r === rating));
    }; });
  }

  // Protokoll als Text weitergeben (Teilen-Menü des iPhones, sonst Zwischenablage)
  function shareLog() {
    const log = LS.get('sp.log', []);
    if (!log.length) { toast('Noch keine beendeten Spiele aufgezeichnet'); return; }
    const head = [1, 2, 4].map(n => `${n}F ${stats[n].won}/${stats[n].played}`).join(', ');
    const text = `Solitär Auswertung (Version ${$('#ver').textContent})\nGewonnen/gespielt: ${head}\nDatum;Farben;Spiel;Ergebnis;Züge;Sekunden;Tipps;Zurück;Reihen;Stapel;Bewertung\n${log.map(l => l.join(';')).join('\n')}`;
    const copy = () => navigator.clipboard.writeText(text).then(() => toast('Auswertung kopiert, jetzt in eine Nachricht einfügen'), () => toast('Teilen hat nicht geklappt'));
    if (navigator.share) navigator.share({ text }).catch(e => { if (e.name !== 'AbortError') copy(); });
    else copy();
  }

  function seg(key, options) {
    return `<div class="seg" data-k="${key}">${options.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`;
  }
  function openMenu() {
    const st = stats[settings.suits];
    const quote = st.played ? Math.round(st.won / st.played * 100) + ' %' : '–';
    const backs = ['blue', 'light', 'waves', 'rhodo'].map(b => `<button data-back="${b}" class="cb-${b}"><div class="back"></div></button>`).join('');
    openModal(`<h2>Menü</h2>
      <div class="btn2" style="margin-top:0"><button class="btn" id="mGarden">🌸 Garten</button><button class="btn" id="mAch">🏆 Erfolge</button></div>
      <h3>Spiel</h3>
      <div class="row"><span>Schwierigkeit</span>${seg('suits', [[1, '1 Farbe'], [2, '2 Farben'], [4, '4 Farben']])}</div>
      <p class="note" id="suitNote"></p>
      <div class="row"><span>Bildkarten</span>${seg('labels', [['en', 'J Q K'], ['de', 'B D K']])}</div>
      <div class="row"><span>Austeilen trotz leerer Spalte</span>${seg('dealEmpty', [['false', 'Nein (klassisch)'], ['true', 'Ja']])}</div>
      <button class="btn" id="mRestart">Dieses Spiel neu beginnen</button>
      <h3>Aussehen</h3>
      <div class="row"><span>Hintergrund</span>${seg('bg', [['green', 'Grün'], ['sea', 'Nordsee'], ['sand', 'Sand']])}</div>
      <div class="row"><span>Kartenrücken</span><div class="backs">${backs}</div></div>
      <div class="row"><span>Fritzi kommt nach</span>${seg('fritziMode', [['15', '15 s'], ['30', '30 s'], ['60', '1 min'], ['120', '2 min'], ['off', 'Aus']])}</div>
      <div class="row"><span>Jahreszeiten</span>${seg('seasons', [['true', 'An'], ['false', 'Aus']])}</div>
      <h3>Statistik (${settings.suits} ${settings.suits === 1 ? 'Farbe' : 'Farben'})</h3>
      <div class="grid">
        <span>Gespielt</span><span>${st.played}</span>
        <span>Gewonnen</span><span>${st.won} (${quote})</span>
        <span>Beste Zeit</span><span>${st.bestTime == null ? '–' : fmtTime(st.bestTime)}</span>
        <span>Wenigste Züge</span><span>${st.bestMoves == null ? '–' : st.bestMoves}</span>
      </div>
      <button class="btn" id="mShare">Auswertung teilen</button>
      <p class="note">Enthält nur Spieldaten: Züge, Zeit, Tipps und Bewertung</p>
      <button class="btn primary" id="mClose">Schließen</button>
      <div class="ver">Version <span id="ver">…</span> · <a href="#" id="mUpd" style="color:#157a4b">Nach Update suchen</a></div>`);
    const refresh = () => {
      const cur = k => k === 'fritziMode' ? (settings.fritzi ? String(settings.fritziDelay) : 'off') : String(settings[k]);
      modal.querySelectorAll('.seg').forEach(sg => sg.querySelectorAll('button').forEach(b => b.classList.toggle('on', cur(sg.dataset.k) === b.dataset.v)));
      modal.querySelectorAll('[data-back]').forEach(b => b.classList.toggle('on', b.dataset.back === settings.back));
      $('#suitNote').textContent = settings.suits !== S.suits ? 'gilt ab dem nächsten Spiel' : '';
    };
    modal.querySelectorAll('.seg button').forEach(b => {
      b.onclick = () => {
        const k = b.parentElement.dataset.k, v = b.dataset.v;
        if (k === 'fritziMode') { settings.fritzi = v !== 'off'; if (v !== 'off') settings.fritziDelay = +v; }
        else settings[k] = k === 'suits' ? +v : (v === 'true' ? true : v === 'false' ? false : v);
        LS.set('sp.settings', settings);
        if (k === 'labels') applyFaces();
        if (k === 'bg') applyLook();
        if (k === 'seasons') startSeason();
        if (k === 'suits' && !S.counted && settings.suits !== S.suits) { newGame(); openMenu(); return; }
        refresh();
      };
    });
    modal.querySelectorAll('[data-back]').forEach(b => { b.onclick = () => { settings.back = b.dataset.back; LS.set('sp.settings', settings); applyLook(); refresh(); }; });
    refresh();
    $('#mGarden').onclick = () => openGarden(false);
    $('#mAch').onclick = openAchievements;
    $('#mRestart').onclick = () => (S.counted && !S.won ? endBox : confirmBox)('Neu beginnen?', 'Das gleiche Spiel wird von vorne gestartet.', 'Neu beginnen', rating => newGame({ seed: S.seed, suits: S.suits, perm: S.perm, rating }));
    $('#mShare').onclick = shareLog;
    $('#mClose').onclick = closeModal;
    $('#mUpd').onclick = e => { e.preventDefault(); checkForUpdate(); };
    getVersion().then(v => { const el = $('#ver'); if (el) el.textContent = v || 'Vorschau'; });
  }

  function openGarden(fromWin) {
    const w = stats.totalWins, gi = Garden.info(w);
    const watered = LS.get('sp.watered', -1);
    const water = watered < w || watered < 0; // nach jedem Sieg (und beim allerersten Besuch) wird gegossen
    let target = null, from = null, to = null;
    if (water) {
      const full = Garden.PER * Garden.BUSHES;
      if (w > 0 && w <= full) {
        target = Math.min(Garden.BUSHES - 1, Math.floor((w - 1) / Garden.PER));
        from = Garden.stage(Math.max(0, watered), target); to = Garden.stage(w, target);
        if (from === to) from = null;
      } else target = w === 0 ? 0 : rnd(Garden.BUSHES);
      LS.set('sp.watered', w);
    }
    const acc = accessory();
    openModal(`<h2>Connies Garten</h2><div class="gwrap">${Garden.svg(w, { acc, target, growFrom: from })}<div class="gside">
      <p><b>${w} ${w === 1 ? 'Sieg' : 'Siege'}</b><br>${gi.blooming} von ${gi.total} Pflanzen blühen<br><span style="color:#666;font-size:15px">${gi.next}</span></p>
      ${fromWin ? '<button class="btn primary" id="gNew">Neues Spiel</button>' : '<button class="btn primary" id="gBack">Zurück</button>'}</div></div>`, true);
    if (fromWin) $('#gNew').onclick = () => newGame(); else $('#gBack').onclick = openMenu;
    if (water && target != null) setTimeout(() => Garden.animate(modal, target, from != null ? to : null), 350);
  }
  function openAchievements() {
    const n = ACH.filter(a => ach[a.id]).length;
    openModal(`<h2>Erfolge</h2><p>${n} von ${ACH.length} erreicht</p>
      <div class="ach">${ACH.map(a => `<div class="${ach[a.id] ? '' : 'locked'}"><i>${a.icon}</i><span><b>${a.name}</b>${a.desc}</span></div>`).join('')}</div>
      <button class="btn primary" id="aBack">Zurück</button>`, true);
    $('#aBack').onclick = openMenu;
  }

  // ---------- Begrüßung, Jahreszeiten, Fritzi ----------
  function seasonNow() {
    const d = now(), m = d.getMonth() + 1, day = d.getDate();
    if (m === 3 && day === 18) return 'birthday';
    if (m === 12 || m <= 2) return 'winter';
    if (m <= 5) return 'spring';
    if (m <= 8) return 'summer';
    return 'autumn';
  }
  function accessory() {
    const s = seasonNow(), m = now().getMonth() + 1;
    if (s === 'birthday') return 'party';
    if (m === 12) return 'santa';
    return { winter: 'beanie', spring: 'flower', summer: 'sun', autumn: 'leaf' }[s];
  }
  function startSeason() {
    const s = seasonNow();
    if (!settings.seasons) { FX.Season.stop(); return; }
    FX.Season.start(s === 'winter' ? 'snow' : s);
  }
  /* Begrüßungssprüche. d = { h: Stunde, wd: 0 Sonntag bis 6 Samstag, m: Monat 1 bis 12 }.
     Es kommt immer der passende Spruch, der am längsten nicht dran war. Neue Sprüche einfach als Zeile ergänzen (id eindeutig). */
  const between = (h, a, b) => h >= a && h < b;
  const warm = d => d.m >= 4 && d.m <= 10; // Fritzi ist draußen im Garten
  const GREET = [
    // persönlich
    { id: 'tee', when: d => between(d.h, 5, 12), text: 'Der Tee zieht noch? Passt genau für eine Runde.' },
    { id: 'montag', when: d => d.wd === 1 && between(d.h, 5, 14), text: 'Montag. Mach es wie Fritzi: langsam anfangen.' },
    { id: 'fa-fritzi', when: d => between(d.wd, 1, 5) && between(d.h, 18, 22), text: d => `Feierabend! Fritzi war heute auch fleißig: einmal quer durch${warm(d) ? ' den Garten' : 's Zimmer'}.` },
    { id: 'freitag', when: d => d.wd === 5 && between(d.h, 18, 22), text: 'Wochenende! Fritzi wartet seit Montag darauf.' },
    { id: 'samstag', when: d => d.wd === 6 && between(d.h, 8, 22), text: 'Wochenende! Fritzi merkt keinen Unterschied, feiert aber mit.' },
    { id: 'sonntag', when: d => d.wd === 0 && between(d.h, 13, 18), text: 'Kommen Rasmus und Hanne heute? Eine Runde schaffst du vorher noch.' },
    { id: 'winter', when: d => !warm(d) && between(d.h, 9, 16), text: 'Scheint die Sonne ins Zimmer? Dann ist Fritzi gleich wach.' },
    { id: 'ausbruch', when: d => warm(d) && between(d.h, 8, 20), text: 'Fritzi plant den nächsten Ausbruch. Behalt den Zaun im Auge.' },
    { id: 'runden', when: d => warm(d) && between(d.h, 8, 20), text: 'Von wegen langsam: Fritzi dreht im Garten schon wieder Runden.' },
    { id: 'brav', when: d => warm(d) && between(d.h, 8, 20), text: 'Hier in der App sitzt Fritzi brav. Im Garten würd ich mal nachgucken.' },
    { id: 'baerbel', when: d => warm(d) && between(d.h, 8, 20), text: 'Fritzi nicht im Garten? Dann ist er bei Bärbel.' },
    { id: 'zaehlen', when: d => warm(d) && between(d.h, 8, 20), text: 'Zähl mal die Schildkröten im Garten. Es müsste eine sein.' },
    { id: 'vernuenftig', when: d => d.h >= 22 || d.h < 5, text: 'Fritzi schläft seit Stunden. Einer von euch muss ja vernünftig sein.' },
    // allgemein
    { id: 'schlaf', when: d => between(d.h, 5, 10), text: 'Gut geschlafen?' },
    { id: 'wach', when: d => between(d.h, 5, 10), text: 'Fritzi ist auch schon wach. Fast.' },
    { id: 'schoen', when: d => between(d.h, 10, 12), text: 'Schön, dass du da bist.' },
    { id: 'klein', when: d => between(d.h, 10, 12), text: 'Zeit für eine kleine Runde?' },
    { id: 'verdauen', when: d => between(d.h, 12, 14), text: 'Eine Runde zum Verdauen?' },
    { id: 'mittag', when: d => between(d.h, 12, 14), text: 'Kleine Mittagspause?' },
    { id: 'teezeit', when: d => between(d.h, 14, 18), text: 'Zeit für ein Tässchen Tee?' },
    { id: 'nachmittag', when: d => between(d.h, 14, 18), text: 'Nachmittagsrunde?' },
    { id: 'wartet', when: d => between(d.h, 14, 18), text: 'Fritzi wartet schon.' },
    { id: 'feierabend', when: d => between(d.wd, 1, 5) && between(d.h, 18, 22), text: 'Feierabendrunde?' },
    { id: 'abend', when: d => between(d.h, 18, 22), text: 'Gemütlich eine Runde zum Abend?' },
    { id: 'bett', when: d => d.h >= 22 || d.h < 5, text: 'Eine Runde noch, dann ab ins Bett.' },
    { id: 'nacht', when: d => d.h >= 22 || d.h < 5, text: 'Fritzi schläft schon fast.' },
  ];
  // Fun Facts, geprüft im Dezember 2026. Kommen bei jedem vierten Öffnen statt einer Begrüßung.
  const FACTS = [
    { id: 'bertie', text: 'Eine Schildkröte namens Bertie hält den Tempo-Rekord: 5,48 Meter in 19,59 Sekunden.' },
    { id: 'gaehnen', text: 'Gähnen steckt Schildkröten nicht an. Für diese Erkenntnis gab es einen Spaß-Nobelpreis.' },
    { id: 'panzer', text: 'Krault man den Panzer, merkt die Schildkröte das.' },
    { id: 'mond', text: 'Zwei Schildkröten sind 1968 um den Mond geflogen, Monate vor den ersten Menschen.' },
    { id: 'touchscreen', text: 'Forscher in Wien haben Schildkröten beigebracht, auf einem Touchscreen eine Erdbeere anzutippen.' },
    { id: 'trick', text: 'Manche Riesenschildkröten konnten einen gelernten Trick noch nach neun Jahren.' },
    { id: 'wattwurm', text: 'Rund 25 Kilo Sand verputzt ein einziger Wattwurm im Jahr.' },
    { id: 'england', text: 'Vor 10.000 Jahren kam man von Deutschland trockenen Fußes nach England.' },
    { id: 'strandkorb', text: 'Strandkörbe verraten das Meer: Nordsee kantig, Ostsee rundlich.' },
    { id: 'seehund', text: 'Im Sprint schafft ein Seehund 35 km/h.' },
    { id: 'zugvoegel', text: 'Das Wattenmeer ist eine Raststätte für zehn bis zwölf Millionen Zugvögel im Jahr.' },
    { id: 'erbsen', text: 'Lakritz ist mit Erbsen verwandt: Süßholz zählt zu den Hülsenfrüchten.' },
    { id: 'aequator', text: 'Deutschland hat einen Lakritz-Äquator, ungefähr am Main. Nördlich davon ist Lakritz viel beliebter.' },
    { id: 'atome', text: '52 Karten lassen sich öfter verschieden mischen, als die Erde Atome hat.' },
    { id: 'mischen', text: 'Siebenmal gut mischen genügt, dann ist ein Kartenspiel durcheinander.' },
    { id: 'maus', text: 'Solitär kam 1990 auf den Computer, damit die Leute die Maus üben.' },
    { id: 'cheftaste', text: 'Das erste Windows-Solitär hatte eine Chef-Taste: Ein Druck, und eine falsche Tabelle verdeckte das Spiel.' },
  ];
  const pickGreet = d => pickOldest('sp.greets', GREET.filter(g => g.when(d)), d);
  const shownToday = () => { const t = LS.get('sp.today', {}); return t.day === now().toDateString() ? t.ids : []; };
  // Heute schon alle passenden Sprüche gezeigt? Dann lieber ein neuer Fun Fact als eine Wiederholung.
  function greetsUsedUp() {
    const d = now(), ids = shownToday(), left = list => list.some(g => !ids.includes(g.id));
    return !left(GREET.filter(g => g.when({ h: d.getHours(), wd: d.getDay(), m: d.getMonth() + 1 }))) && left(FACTS);
  }
  function pickOldest(key, c, d) {
    const seen = LS.get(key, {}), at = g => seen[g.id] || 0;
    // erst alle noch nie gezeigten, danach zufällig aus der länger nicht gezeigten Hälfte, damit keine feste Reihenfolge entsteht
    const fresh = c.filter(g => !at(g)), old = [...c].sort((a, b) => at(a) - at(b)).slice(0, Math.min(5, Math.ceil(c.length / 2)));
    const pool = fresh.length ? fresh : old, g = pool[rnd(pool.length)];
    seen[g.id] = Math.max(0, ...Object.values(seen)) + 1;
    LS.set(key, seen);
    LS.set('sp.today', { day: now().toDateString(), ids: [...shownToday(), g.id] });
    return typeof g.text === 'function' ? g.text(d) : g.text;
  }
  // Bezug auf ihr Spiel oder den Geburtstag, höchstens einmal am Tag
  function dailyGreet(d) {
    const today = d.toDateString(), last = LS.get('sp.lastSeen', 0);
    LS.set('sp.lastSeen', d.getTime());
    if (LS.get('sp.greetDay', '') === today) return null;
    LS.set('sp.greetDay', today);
    const day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const left = Math.round((new Date(d.getFullYear(), 2, 18) - day0) / 864e5);
    if (left === 1) return 'Morgen hast du Geburtstag! Fritzi bestellt schon Erdbeeren.';
    if ([10, 5, 3].includes(left)) return `Noch ${left} Tage bis zu deinem Geburtstag. Fritzi bestellt schon Erdbeeren.`;
    if (last && d - last > 4 * 864e5) return 'Lange nicht gesehen! Fritzi hat dir den Platz freigehalten.';
    const n = stats.day === new Date(d - 864e5).toISOString().slice(0, 10) ? stats.dayWins : 0;
    if (n >= 2) return `Gestern ${['zwei', 'drei', 'vier', 'fünf', 'sechs'][n - 2] || n + '-'}mal gewonnen! ${rnd(2) ? 'Die Karten haben Respekt.' : 'Fritzi will seinen Anteil in Erdbeeren.'}`;
    return null;
  }
  function greetingText(fact) {
    const d = now(), h = d.getHours(), m = d.getMonth() + 1, day = d.getDate(), wd = d.getDay();
    const own = dailyGreet(d);
    if (m === 3 && day === 18) return ['Alles Gute zum Geburtstag, Connie! 🎂', 'Fritzi hat sich extra schick gemacht.'];
    if (m === 12 && day >= 24 && day <= 26) return ['Frohe Weihnachten, Connie! 🎄', 'Fritzi wünscht dir schöne Feiertage.'];
    if (m === 12 && day === 31) return ['Guten Rutsch, Connie! 🎆', 'Noch eine Runde vor Mitternacht?'];
    if (m === 1 && day === 1) return ['Frohes neues Jahr, Connie! 🍀', 'Auf ein Jahr voller Siege.'];
    if (fact && !own) return ['Wusstest du? 💡', pickOldest('sp.facts', FACTS), true];
    const text = own || pickGreet({ h, wd, m });
    let title = 'Noch wach, Connie? 🌙';
    if (h >= 5 && h < 10) title = ['Moin, Connie! ☕', 'Guten Morgen, Connie! ☕'][rnd(2)];
    else if (h >= 10 && h < 12) title = 'Moin, Connie!';
    else if (h >= 12 && h < 14) title = 'Mahlzeit, Connie!';
    else if (h >= 14 && h < 18) title = 'Moin, Connie! 🫖';
    else if (h >= 18 && h < 22) title = 'Guten Abend, Connie! 🌅';
    // Wochenende: Freitag ab 18 Uhr bis Sonntag 18 Uhr
    const weekend = (wd === 5 && between(h, 18, 22)) || (wd === 6 && between(h, 10, 22)) || (wd === 0 && between(h, 10, 18));
    if (weekend && !text.startsWith('Wochenende')) title = 'Schönes Wochenende, Connie!';
    return [title, text];
  }
  let greetT, greetAt = 0;
  function greet() {
    const opens = LS.get('sp.opens', 0) + 1; // Öffnungen seit dem letzten Fun Fact
    const [t, s, isFact] = greetingText(opens >= 4 || greetsUsedUp());
    LS.set('sp.opens', isFact ? 0 : opens);
    const g = $('#greet');
    const head = Fritzi.svg.replace('<svg viewBox="0 0 110 80"', '<svg viewBox="76 0 40 48"');
    g.innerHTML = `${head}<div><b>${t}</b><small>${s}</small></div>`;
    g.querySelectorAll('[data-acc]').forEach(a => { a.style.display = a.dataset.acc === accessory() ? '' : 'none'; });
    g.querySelectorAll('.eye-closed').forEach(e => { e.style.display = 'none'; });
    g.hidden = false;
    greetAt = Date.now();
    placeGreet();
    requestAnimationFrame(() => requestAnimationFrame(() => g.classList.add('show')));
    if (seasonNow() === 'birthday') setTimeout(() => FX.confetti(4000), 400);
  }
  // Im freien Feld unter den Karten bleibt der Spruch bis zur ersten Berührung stehen.
  // Ohne Platz (oder am Geburtstag, da kommt Fritzi mit Kuchen) erscheint er oben und geht von selbst wieder.
  function placeGreet() {
    const g = $('#greet'), r = board.getBoundingClientRect(), x0 = r.left + M.colX(0), x1 = r.left + M.colX(9) + M.cw;
    clearTimeout(greetT);
    g.classList.add('low');
    g.style.left = (x0 + x1) / 2 + 'px'; g.style.maxWidth = Math.min(560, (x1 - x0) * 0.94) + 'px';
    const half = g.offsetWidth / 2, mid = (x0 + x1) / 2 - r.left, btn = $('#autoBtn');
    const cards = M.colBottom.filter((y, c) => M.colX(c) < mid + half + 6 && M.colX(c) + M.cw > mid - half - 6);
    const top = r.top + Math.max(...cards) + 16, end = btn.hidden ? r.bottom - 8 : btn.getBoundingClientRect().top - 8;
    if (seasonNow() !== 'birthday' && top + g.offsetHeight <= end) { g.style.top = top + 'px'; return; }
    g.classList.remove('low');
    g.style.left = g.style.top = g.style.maxWidth = '';
    greetT = setTimeout(hideGreet, Math.max(4500, 2500 + g.querySelector('small').textContent.length * 60)); // längere Sprüche bleiben länger stehen
  }
  function hideGreet() { greetAt = 0; const g = $('#greet'); g.classList.remove('show'); setTimeout(() => { g.hidden = true; }, 500); }
  // Berührung auf dem Spruch schließt ihn sofort, jede andere spielt normal weiter und schließt ihn frühestens nach 2,5 Sekunden
  $('#greet').addEventListener('pointerdown', () => { clearTimeout(greetT); hideGreet(); });
  document.addEventListener('pointerdown', e => {
    if (!greetAt || e.target.closest('#greet')) return;
    clearTimeout(greetT);
    greetT = setTimeout(hideGreet, Math.max(0, 2500 - (Date.now() - greetAt)));
    greetAt = 0;
  }, true);

  Fritzi.init({
    enabled: () => !!settings.fritzi,
    isNight: () => { const h = now().getHours(); return h >= 23 || h < 5; },
    enterAfter: () => (settings.fritziDelay || 30) * 1000,
    canAppear: () => !!S && modal.hidden && !S.won && !busy && !drag && !greetAt, // wartet, solange der Spruch steht
    bottom: () => Math.max(4, innerHeight - board.getBoundingClientRect().bottom + 4),
    onTap: () => {
      stats.fritziTaps++; saveStats();
      if (stats.fritziTaps >= 10) unlock('fritzi');
      return hint();
    },
  });

  // ---------- Werkzeugleiste ----------
  const guard = fn => () => { Fritzi.activity(); fn(); };
  $('#btnNew').onclick = guard(() => {
    if (busy) return;
    if (S.counted && !S.won) endBox('Neues Spiel?', 'Das laufende Spiel wird beendet.', 'Neues Spiel', rating => newGame({ rating }));
    else newGame();
  });
  $('#btnUndo').onclick = guard(undo);
  $('#btnHint').onclick = guard(hint);
  $('#btnMenu').onclick = guard(openMenu);
  $('#autoBtn').onclick = guard(autoFinish);

  // ---------- Zeit und Lebenszyklus ----------
  setInterval(() => {
    if (S && S.counted && !S.won && document.visibilityState === 'visible') {
      S.elapsed++; updateHud();
      if (S.elapsed % 5 === 0) save();
    }
  }, 1000);
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { save(); hiddenAt = Date.now(); LS.set('sp.lastSeen', now().getTime()); }
    else {
      if (swReg) swReg.update().catch(() => {});
      if (hiddenAt && Date.now() - hiddenAt > 20 * 60000) { greet(); startSeason(); Fritzi.setAccessory(accessory()); Fritzi.setCake(seasonNow() === 'birthday'); }
    }
  });
  window.addEventListener('pagehide', save);
  let resizeT;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { layout(true); FX.Season.resize(); if (greetAt) placeGreet(); }, 80); });
  document.addEventListener('touchmove', e => { if (!e.target.closest('.sheet')) e.preventDefault(); }, { passive: false });
  // Zoomen verhindern (Safari ignoriert user-scalable=no)
  ['gesturestart', 'gesturechange', 'dblclick'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));

  function save() {
    if (!S) return;
    LS.set('sp.state', S);
    LS.set('sp.hist', hist.slice(-200));
  }

  // ---------- Offline und Updates ----------
  let swReg = null, pendingReload = false, reloading = false;
  function doReload() {
    if (reloading) return;
    reloading = true; save();
    try { sessionStorage.setItem(NS + 'sp.updated', '1'); } catch (e) {}
    location.reload();
  }
  function getVersion() {
    return new Promise(res => {
      const c = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (!c) return res(null);
      const ch = new MessageChannel();
      ch.port1.onmessage = e => res(e.data);
      c.postMessage('version', [ch.port2]);
      setTimeout(() => res(null), 1500);
    });
  }
  async function checkForUpdate() {
    if (!swReg) { toast('Updates gibt es nur in der installierten App'); return; }
    if (!navigator.onLine) { toast('Kein Internet. Später erneut versuchen.'); return; }
    try {
      await swReg.update();
      toast(swReg.installing || swReg.waiting ? 'Update wird geladen …' : 'Die App ist auf dem neuesten Stand');
    } catch (e) { toast('Update-Prüfung fehlgeschlagen'); }
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    let hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) { hadController = true; return; }
      if (drag || busy || (S && S.won && !modal.hidden)) pendingReload = true; else doReload();
    });
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(() => {}); });
  }

  // ---------- Start ----------
  applyLook();
  document.body.classList.toggle('land', innerWidth > innerHeight);
  const saved = LS.get('sp.state', null);
  if (validState(saved)) {
    S = saved;
    hist = LS.get('sp.hist', []);
    applyFaces();
    layout(true);
    updateHud();
    refreshAuto();
    if (S.won) setTimeout(() => showWin({ fast: false, record: false, fresh: [] }), 300);
  } else {
    newGame();
  }
  Fritzi.setAccessory(accessory());
  Fritzi.setCake(seasonNow() === 'birthday');
  startSeason();
  if (seasonNow() === 'birthday') setTimeout(() => Fritzi.visit(Fritzi.pick('bday')), 5200);
  let updated = false;
  try { updated = !!sessionStorage.getItem(NS + 'sp.updated'); sessionStorage.removeItem(NS + 'sp.updated'); } catch (e) {}
  if (updated) getVersion().then(v => toast('App aktualisiert' + (v ? ' auf Version ' + v : '')));
  else setTimeout(greet, 700);

  // Hinweis im Browser: als Web-App installieren
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  let installShown = false;
  try { installShown = !!sessionStorage.getItem('sp.install'); } catch (e) {}
  if (!standalone && /iPhone|iPad|iPod/.test(navigator.userAgent) && !installShown) {
    setTimeout(() => {
      const el = $('#install');
      el.innerHTML = '<b>Tipp für Vollbild und Offline-Spiel</b>Unten auf <b style="display:inline">Teilen</b> tippen, dann „Zum Home-Bildschirm“. Danach die App über das neue Icon starten.<br><button>Verstanden</button>';
      el.hidden = false;
      el.querySelector('button').onclick = () => { el.hidden = true; };
      try { sessionStorage.setItem('sp.install', '1'); } catch (e) {}
    }, 5500);
  }

  // Für automatische Tests
  window.__sp = { get S() { return S; }, move, dealRow, newGame, listMoves, planFinish, autoFinish, hint, win, canDrop, runStart, greetingText, get busy() { return busy; }, stats: () => stats, ach: () => ach, layout };
})();
