// Бот для ЕЦЦЫ. Чистые функции, без DOM.
// botMove(dice, rolls, sc, level) → { hold: [0/1 ×5] } (перебросить остальные) или { cat: 'id' } (записать).
import { CATS, cnt, upper } from './scoring.js';

// Примерные средние значения клеток — «цена» того, что клетку займут сейчас.
export const P = { bw: 2, bp: 6, yz0: 12, ch: 3, k: 1 }; // подобрано симуляцией
const AVG = { n1: 2, n2: 4.5, n3: 7, n4: 9.5, n5: 12, n6: 14.5, p1: 9.5, p2: 12, k3: 9, k4: 4, ss: 3, ls: 3, fh: 7, ch: 21, yz: 4 };

// Насколько выгодно записать pts в клетку cat при текущем бланке sc.
function util(cat, pts, sc) {
  const k = CATS.find(c => c.id === cat);
  let u = pts - AVG[cat] * P.k;
  if (k.up) {
    const par = k.up * 3, left = CATS.slice(0, 6).filter(c => sc[c.id] == null && c.id !== cat).reduce((a, c) => a + c.up * 3, 0);
    const reachable = upper(sc) + pts + left >= 63;
    if (upper(sc) < 63 && reachable) u += (pts - par) * P.bw + (pts >= par ? P.bp : 0);
  }
  if (cat === 'yz' && pts === 0) u -= P.yz0; // жалко отдавать ЕЦЦЫ под ноль
  if (cat === 'ch') u -= P.ch;              // шанс держим про запас
  return u;
}

// Лучшая клетка для данных кубиков.
export function bestCat(dice, sc, noise = 0) {
  const c = cnt(dice); let best = null, bu = -Infinity;
  for (const k of CATS) {
    if (sc[k.id] != null) continue;
    const u = util(k.id, k.f(dice, c), sc) + (noise ? (Math.random() - .5) * noise : 0);
    if (u > bu) { bu = u; best = k.id; }
  }
  return { cat: best, u: bu };
}
const bestU = (dice, sc) => bestCat(dice, sc).u;

// Все исходы переброса k кубиков (с кэшем).
const OUT = {};
function outcomes(k) {
  if (OUT[k]) return OUT[k];
  let res = [[]];
  for (let i = 0; i < k; i++) res = res.flatMap(r => [1, 2, 3, 4, 5, 6].map(v => r.concat(v)));
  return (OUT[k] = res);
}

// Ожидаемая ценность: оставить кубики mask, перебросить остальные; after — сколько перебросов останется потом.
function evHold(kept, sc, after, memo) {
  const key = 'e' + kept.slice().sort().join('') + '|' + after;
  if (memo.has(key)) return memo.get(key);
  const outs = outcomes(5 - kept.length);
  let s = 0;
  for (const o of outs) {
    const d = kept.concat(o);
    s += after > 0 ? bestHold(d, sc, after, memo).v : bestU(d, sc);
  }
  const v = s / outs.length;
  memo.set(key, v);
  return v;
}
// Лучший вариант при left оставшихся перебросах: записать сейчас (mask из единиц) или перебросить часть.
function bestHold(dice, sc, left, memo) {
  const key = 'b' + dice.slice().sort().join('') + '|' + left;
  if (memo.has(key)) { const r = memo.get(key); return { v: r.v, mask: maskFor(dice, r.kept) }; }
  let best = { v: bestU(dice, sc), kept: dice.slice() };
  const seen = new Set();
  for (let m = 0; m < 31; m++) {
    const kept = dice.filter((_, i) => (m >> i) & 1);
    const sig = kept.slice().sort().join('');
    if (seen.has(sig)) continue; seen.add(sig);
    const v = evHold(kept, sc, left - 1, memo);
    if (v > best.v + 1e-9) best = { v, kept };
  }
  memo.set(key, best);
  return { v: best.v, mask: maskFor(dice, best.kept) };
}
// Какие позиции кубиков соответствуют набору kept.
function maskFor(dice, kept) {
  const pool = kept.slice();
  return dice.map(v => { const j = pool.indexOf(v); if (j < 0) return 0; pool.splice(j, 1); return 1; });
}

export const LEVELS = [['easy', 'Лёгкий'], ['normal', 'Средний'], ['hard', 'Сложный']];

export function botMove(dice, rolls, sc, level = 'normal') {
  const left = 3 - rolls; // сколько бросков ещё можно сделать
  if (level === 'easy') {
    // Держит самое частое значение, записывает то, что даёт больше очков прямо сейчас.
    if (left > 0 && Math.random() < .85) {
      const c = cnt(dice); let face = 6;
      for (let n = 6; n > 0; n--) if (c[n] > c[face]) face = n;
      if (c[face] < 5) return { hold: dice.map(v => v === face ? 1 : 0) };
    }
    const c = cnt(dice); let best = null, bp = -1;
    for (const k of CATS) if (sc[k.id] == null) { const p = k.f(dice, c) + Math.random() * 4; if (p > bp) { bp = p; best = k.id; } }
    return { cat: best };
  }
  if (left > 0) {
    if (level === 'normal' && Math.random() < .15) {
      const c = cnt(dice); let face = 6; for (let n = 6; n > 0; n--) if (c[n] > c[face]) face = n;
      if (c[face] < 5) return { hold: dice.map(v => v === face ? 1 : 0) };
    }
    // Сложный просчитывает все оставшиеся броски, средний — только следующий.
    const b = bestHold(dice, sc, level === 'hard' ? left : 1, new Map());
    if (!b.mask.every(Boolean)) return { hold: b.mask };
  }
  return { cat: bestCat(dice, sc, level === 'normal' ? 5 : 0).cat };
}
