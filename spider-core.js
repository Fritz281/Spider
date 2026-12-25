/*
 * Spider-Solitär: Kernregeln (gemeinsam genutzt von App und Löser)
 * Karten-ID 0..103: Kopie = id/13 (0..7), Wert = id%13 (0 = Ass ... 12 = König)
 * Farbe hängt vom Modus ab (1, 2 oder 4 Farben): 0 Pik, 1 Herz, 2 Karo, 3 Kreuz
 */
(function (root) {
  'use strict';

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const SUIT_SETS = { 1: [0], 2: [0, 1], 4: [0, 1, 2, 3] };

  // Farbe jeder Karte für einen Modus
  function suitTable(suits) {
    const set = SUIT_SETS[suits];
    const t = new Array(104);
    for (let id = 0; id < 104; id++) t[id] = set[((id / 13) | 0) % set.length];
    return t;
  }
  const rankOf = id => id % 13;

  // Austeilen aus einem Seed: 54 Karten in 10 Spalten (4×6, 6×5), 50 im Stapel
  function deal(seed) {
    const rnd = mulberry32(seed >>> 0);
    const deck = [...Array(104).keys()];
    for (let i = 103; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const cols = [[], [], [], [], [], [], [], [], [], []];
    for (let i = 0; i < 54; i++) cols[i % 10].push(deck[i]);
    const stock = deck.slice(54); // wird von vorne in 5 Runden à 10 Karten ausgeteilt
    return { cols, stock };
  }

  /* ---------- Zugwahl für Antippen und Tipps ----------
   * Arbeitet nur mit dem, was auch am Bildschirm zu sehen ist: view = { hid: [Anzahl verdeckter Karten je Spalte],
   * open: [offene Karten je Spalte als Farbe*13+Wert], done: fertige Reihen }. Verdeckte Karten kennt sie nicht. */
// Gewichte per Selbstspiel abgestimmt (Übungsspiele getrennt von den Prüfspielen)
  const W = { done: 400, hid: 40.15, near: 3.55, free: 10.7, empty: 28.31, same: 3.93, run: 0.6, off: 1.9, brk: 2.99, king: 13.92, step: 0.4 };
  const suitV = v => (v / 13) | 0, rankV = v => v % 13;
  const linkSame = (a, b) => a >= 0 && suitV(a) === suitV(b) && rankV(a) === rankV(b) + 1;
  function runLen(o) { // Länge der gleichfarbigen Reihe am Spaltenende
    let n = o.length ? 1 : 0;
    while (n && n < o.length && linkSame(o[o.length - 1 - n], o[o.length - n])) n++;
    return n;
  }

  // Beste Zielspalte beim Antippen: Karte o[c][k] samt allem darunter bewegen; -1 = kein belegtes Ziel
  function bestDrop(view, c, k) {
    const head = view.open[c][k], len = view.open[c].length - k;
    let best = -1, bs = null;
    for (let t = 0; t < 10; t++) {
      const q = view.open[t];
      if (t === c || !q.length || rankV(q[q.length - 1]) !== rankV(head) + 1) continue;
      const same = suitV(q[q.length - 1]) === suitV(head), run = runLen(q), total = run + len;
      // 1. fertige Reihe, 2. gleiche Farbe, 3. längste Reihe bzw. möglichst kurze blockieren, 4. mehr verdeckte Karten
      const s = [same && total >= 13 ? 1 : 0, same ? 1 : 0, same ? total : -run, view.hid[t]];
      let d = 0;
      if (bs) for (let i = 0; i < 4 && !d; i++) d = s[i] - bs[i];
      if (!bs || d > 0) { bs = s; best = t; }
    }
    return best;
  }

  function colScore(o, hid, w) {
    if (!o.length) return hid ? 0 : w.empty;
let s = -hid * w.hid + (hid ? w.near / hid : w.free);
    if (o[0] < 0) return s; // gerade aufgedeckt, Wert unbekannt
    let len = 1;
    for (let k = 1; k < o.length; k++) {
      const a = o[k - 1], b = o[k];
      if (rankV(a) === rankV(b) + 1) {
        if (suitV(a) === suitV(b)) { len++; s += w.same + w.run * len; } else { len = 1; s += w.off; }
      } else { len = 1; s -= w.brk + (rankV(b) > rankV(a) ? 2 : 0); }
    }
    if (!hid && rankV(o[0]) === 12) s += w.king;
    return s;
  }
  function colHash(o, hid) {
    let h = (hid + 1) * 2654435761 >>> 0;
    for (let i = 0; i < o.length; i++) h = Math.imul(h ^ (o[i] + 7), 16777619) + 0x9E3779B9 >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  }
  function mkState(open, hid, done, w) {
    const st = { open, hid, done, cs: [], ch: [], par: null, mv: null, d: 0, s: 0, h: 0 };
    for (let i = 0; i < 10; i++) { st.cs.push(colScore(open[i], hid[i], w)); st.ch.push(colHash(open[i], hid[i])); }
    sum(st, w); return st;
  }
  function sum(st, w) {
    let s = st.done * w.done, h = 0;
    for (let i = 0; i < 10; i++) { s += st.cs[i]; h += st.ch[i]; }
    st.s = s; st.h = h;
  }
  function apply(st, c, k, t, w) {
    const n = { open: st.open.slice(), hid: st.hid.slice(), done: st.done, cs: st.cs.slice(), ch: st.ch.slice(), par: st, mv: { c, k, t }, d: st.d + 1, s: 0, h: 0 };
    const src = st.open[c].slice(0, k), dst = st.open[t].concat(st.open[c].slice(k));
    n.open[c] = src; n.open[t] = dst;
    if (runLen(dst) >= 13) { dst.length -= 13; n.done++; }
    for (const i of [c, t]) {
      if (!n.open[i].length && n.hid[i]) { n.hid[i]--; n.open[i].push(-1); }
      n.cs[i] = colScore(n.open[i], n.hid[i], w); n.ch[i] = colHash(n.open[i], n.hid[i]);
    }
    sum(n, w); return n;
  }
  function children(st, w, splitAll) {
    const out = [];
    let empty = -1;
    for (let j = 0; j < 10; j++) if (!st.open[j].length && !st.hid[j]) { empty = j; break; }
    for (let c = 0; c < 10; c++) {
      const o = st.open[c], n = o.length;
      if (!n || o[n - 1] < 0) continue;
      const len = runLen(o), k0 = n - len;
      for (let t = 0; t < 10; t++) {
        const q = st.open[t];
        if (t === c || !q.length || q[q.length - 1] < 0) continue;
        const k = n - rankV(q[q.length - 1]) + rankV(o[n - 1]); // passende Kopfkarte innerhalb der Reihe
        if (k < k0 || k >= n) continue;
        if (k > k0 && !splitAll && !(suitV(q[q.length - 1]) === suitV(o[k]) && runLen(q) > k - k0)) continue;
        out.push(apply(st, c, k, t, w));
      }
      if (empty >= 0) {
        if (k0 > 0 || st.hid[c]) out.push(apply(st, c, k0, empty, w));
        if (splitAll) for (let k = k0 + 1; k < n; k++) out.push(apply(st, c, k, empty, w));
      }
    }
    return out;
  }
  function pathOf(st) { const p = []; for (let n = st; n.par; n = n.par) p.push({ c: n.mv.c, k: n.mv.k, t: n.mv.t, from: viewKey(n.par) }); return p.reverse(); }
  const viewKey = v => v.open.map((o, i) => v.hid[i] + ':' + o.join('.')).join('|') + '#' + v.done;

  // Sucht die beste Zugfolge, die die Lage verbessert (Strahlsuche über offene Karten)
  function search(root, w, width, depth, splitAll, until) {
    let beam = [root], best = root, bestV = root.s;
    const seen = new Set([root.h]);
    for (let d = 1; d <= depth && beam.length && Date.now() < until; d++) {
      const next = [];
      for (const st of beam) for (const n of children(st, w, splitAll)) {
        if (seen.has(n.h)) continue;
        seen.add(n.h); next.push(n);
        const v = n.s - d * w.step; // kürzere Wege bevorzugen
        if (v > bestV + 0.01) { bestV = v; best = n; }
      }
      next.sort((a, b) => b.s - a.s);
      beam = next.slice(0, width);
    }
    return best;
  }

  /* Plan ab der aktuellen Lage: Liste aus { c, k, t, from } (k = Index in den offenen Karten) und am Ende evtl. { deal, from }.
     Leere Liste: kein sinnvoller Zug gefunden. */
  function plan(view, o) {
    const w = o.w || W;
    const root = mkState(view.open.map(x => x.slice()), view.hid.slice(), view.done, w);
    const until = Date.now() + (o.ms || 400), width = o.width || 150;
    // Endspiel (alles offen, Stapel leer): gleich gründlich mit allen Teilreihen suchen
    const endgame = !o.stock && !view.hid.some(h => h);
    let best = endgame ? root : search(root, w, width, o.depth || 12, false, until);
    if (best === root && !o.stock) best = search(root, w, width * 2, 20, true, until + 200);
    if (best !== root) {
      return pathOf(best); // wird eine Karte aufgedeckt, passt from nicht mehr und es wird neu geplant
    }
    if (!o.stock) return [];
    // Austeilen; leere Spalten vorher möglichst schonend füllen
    const w2 = Object.assign({}, w, { empty: 0, near: 0, free: 0, king: 0 });
    let st = mkState(root.open, root.hid, root.done, w2);
    const isEmpty = (s, i) => !s.open[i].length && !s.hid[i];
    for (let g = 0; g < 10; g++) {
      const e = st.open.findIndex((x, i) => isEmpty(st, i));
      if (e < 0) break;
      let b = null;
      for (const n of children(st, w2, true)) if (n.mv.t === e && !isEmpty(n, n.mv.c) && (!b || n.s > b.s)) b = n;
      if (!b) { if (o.dealEmpty) break; return []; }
      if (o.dealEmpty && b.s < st.s) break;
      st = b;
    }
    return pathOf(st).concat([{ deal: true, from: viewKey(st) }]);
  }

  const api = { mulberry32, suitTable, rankOf, deal, SUIT_SETS, bestDrop, plan, viewKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpiderCore = api;
})(typeof self !== 'undefined' ? self : this);
