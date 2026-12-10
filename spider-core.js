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

  const api = { mulberry32, suitTable, rankOf, deal, SUIT_SETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SpiderCore = api;
})(typeof self !== 'undefined' ? self : this);
