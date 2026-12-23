// Бот для ЕЦЦЫ. Чистые функции, без DOM.
// botMove(dice, rolls, sc, level) → { hold: [0/1 ×5] } (перебросить остальные) или { cat: 'id' } (записать).
// Уровни: easy — держит самое частое; normal — смотрит на один бросок вперёд (с ошибками);
// hard — просчитывает все оставшиеся броски; master — то же, но с оценкой клеток, подобранной симуляцией тысяч партий.
import { CATS, cnt, upper } from './scoring.js';

// «Цена» клеток: сколько в среднем стоит клетка, если оставить её на потом (то, что теряем, занимая её сейчас).
const BASE = { avg: { n1: 2, n2: 4.5, n3: 7, n4: 9.5, n5: 12, n6: 14.5, p1: 9.5, p2: 12, k3: 9, k4: 4, ss: 3, ls: 3, fh: 7, ch: 21, yz: 4 }, bw: 2, bp: 6, bl: 0, bg: 0, yz0: 12, ch: 3 };
// Мастер: параметры подобраны симуляцией (поиск по координатам, тысячи партий на каждый шаг)
const MASTER = {"avg":{"n1":-2,"n2":5.5,"n3":11,"n4":11.5,"n5":14,"n6":15.5,"p1":9.5,"p2":12,"k3":10,"k4":4,"ss":3,"ls":3,"fh":7,"ch":20,"yz":3},"bw":2,"bp":6,"bl":0,"bg":6,"yz0":6,"ch":3};

function util(P, cat, pts, sc) {
  const k = CATS.find(c => c.id === cat);
  let u = pts - P.avg[cat];
  if (k.up) {
    const par = k.up * 3, up = upper(sc);
    const left = CATS.slice(0, 6).filter(c => sc[c.id] == null && c.id !== cat).reduce((a, c) => a + c.up * 3, 0);
    if (up < 63) {
      if (up + pts + left >= 63) u += (pts - par) * P.bw + (pts >= par ? P.bp : 0);
      else if (up + left >= 63) u -= P.bl; // этим ходом теряем шанс на бонус
      if (up + pts >= 63) u += P.bg;        // бонус взят
    }
  }
  if (cat === 'yz' && pts === 0) u -= P.yz0; // жалко отдавать ЕЦЦЫ под ноль
  if (cat === 'ch') u -= P.ch;              // шанс держим про запас
  return u;
}

// Все исходы переброса k кубиков как мультимножества с вероятностями (252 вместо 7776 для пяти кубиков)
const OUTS = [];
for (let k = 0; k <= 5; k++) {
  const m = new Map(); let res = [[]];
  for (let i = 0; i < k; i++) res = res.flatMap(r => [1, 2, 3, 4, 5, 6].map(v => r.concat(v)));
  for (const r of res) { const s = r.slice().sort((a, b) => a - b), key = s.join(''); const e = m.get(key); if (e) e.p++; else m.set(key, { d: s, p: 1 }); }
  OUTS[k] = [...m.values()].map(e => ({ d: e.d, p: e.p / res.length }));
}
const merge = (a, b) => a.concat(b).sort((x, y) => x - y);

// Решение «оставить/записать» с просчётом depth перебросов вперёд; noise — ошибки при выборе клетки
function ctx(P, sc) {
  const open = CATS.filter(c => sc[c.id] == null);
  const bu = new Map(), ev = new Map(), bh = new Map();
  const bestU = (d, nz) => {
    const key = d.join(''); let r = !nz && bu.get(key); if (r) return r;
    const c = cnt(d); r = { u: -1e9, cat: null };
    for (const k of open) { const u = util(P, k.id, k.f(d, c), sc) + (nz ? (Math.random() - .5) * nz : 0); if (u > r.u) r = { u, cat: k.id }; }
    if (!nz) bu.set(key, r); return r;
  };
  const evHold = (kept, after) => {
    const key = kept.join('') + '|' + after; let v = ev.get(key); if (v !== undefined) return v;
    v = 0; for (const o of OUTS[5 - kept.length]) { const d = merge(kept, o.d); v += o.p * (after > 0 ? bestHold(d, after).v : bestU(d).u); }
    ev.set(key, v); return v;
  };
  function bestHold(d, left) {
    const key = d.join('') + '|' + left; let r = bh.get(key); if (r) return r;
    r = { v: bestU(d).u, kept: d }; const seen = new Set();
    for (let m = 0; m < 31; m++) {
      const kept = d.filter((_, i) => (m >> i) & 1), sig = kept.join('');
      if (seen.has(sig)) continue; seen.add(sig);
      const v = evHold(kept, left - 1); if (v > r.v + 1e-9) r = { v, kept };
    }
    bh.set(key, r); return r;
  }
  return { bestU, evHold, bestHold };
}
function plan(P, dice, rolls, sc, depth, noise) {
  const { bestU, bestHold } = ctx(P, sc);
  const left = 3 - rolls, sd = dice.slice().sort((a, b) => a - b);
  if (left > 0) {
    const b = bestHold(sd, Math.min(left, depth));
    if (b.kept.length < 5) { const pool = b.kept.slice(); return { hold: dice.map(v => { const j = pool.indexOf(v); if (j < 0) return 0; pool.splice(j, 1); return 1; }) }; }
  }
  return { cat: bestU(sd, noise).cat };
}

export const bestCat = (dice, sc, noise = 0, P = BASE) => plan(P, dice, 3, sc, 0, noise);
// совет новичку: что оставить (hold) или куда записать (cat) — с учётом оставшихся бросков
export const coachMove = (dice, rolls, sc) => plan(BASE, dice, rolls, sc, 3, 0);
// разбор партии: насколько решение игрока хуже лучшего (в «очках пользы», ≈ очки в среднем)
// move: { hold: [0/1 ×5] } — оставил и перебросил остальные; { cat } — записал
export function rateMove(dice, rolls, sc, move) {
  const { bestU, evHold, bestHold } = ctx(BASE, sc), sd = dice.slice().sort((a, b) => a - b), left = 3 - rolls;
  const best = left > 0 ? bestHold(sd, left) : { v: bestU(sd).u, kept: sd };
  const stop = bestU(sd); // если лучше остановиться — best.kept = все 5 кубиков
  let my;
  if (move.hold) { const kept = dice.filter((_, i) => move.hold[i]).sort((a, b) => a - b); my = kept.length === 5 ? stop.u : evHold(kept, left - 1); }
  else { const k = CATS.find(c => c.id === move.cat); my = util(BASE, k.id, k.f(sd, cnt(sd)), sc); }
  const bestMove = best.kept.length < 5 ? { hold: best.kept } : { cat: stop.cat };
  return { loss: Math.max(0, best.v - my), best: bestMove };
}

export const LEVELS = [['easy', 'Лёгкий'], ['normal', 'Средний'], ['hard', 'Сложный'], ['master', 'Мастер']];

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
  if (level === 'normal') {
    if (left > 0 && Math.random() < .15) {
      const c = cnt(dice); let face = 6; for (let n = 6; n > 0; n--) if (c[n] > c[face]) face = n;
      if (c[face] < 5) return { hold: dice.map(v => v === face ? 1 : 0) };
    }
    return plan(BASE, dice, rolls, sc, 1, 5);
  }
  if (level === 'master') return plan(MASTER, dice, rolls, sc, 3, 0);
  return plan(BASE, dice, rolls, sc, 3, 0); // hard
}
