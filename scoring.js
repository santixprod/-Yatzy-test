// Подсчёт очков: скандинавский Yatzy. Чистые функции, без DOM.
export const cnt = d => { const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(v => c[v]++); return c; };
export const sum = d => d.reduce((a, b) => a + b, 0);
const ofKind = (c, k) => { for (let n = 6; n > 0; n--) if (c[n] >= k) return n * k; return 0; };

export const CATS = [
  { id: 'n1', name: 'Единицы', up: 1, f: (d, c) => c[1] },
  { id: 'n2', name: 'Двойки', up: 2, f: (d, c) => c[2] * 2 },
  { id: 'n3', name: 'Тройки', up: 3, f: (d, c) => c[3] * 3 },
  { id: 'n4', name: 'Четвёрки', up: 4, f: (d, c) => c[4] * 4 },
  { id: 'n5', name: 'Пятёрки', up: 5, f: (d, c) => c[5] * 5 },
  { id: 'n6', name: 'Шестёрки', up: 6, f: (d, c) => c[6] * 6 },
  { id: 'p1', name: 'Пара', f: (d, c) => ofKind(c, 2) },
  { id: 'p2', name: 'Две пары', f: (d, c) => { const p = []; for (let n = 6; n > 0; n--) if (c[n] >= 2) p.push(n); return p.length >= 2 ? (p[0] + p[1]) * 2 : 0; } },
  { id: 'k3', name: 'Тройка', f: (d, c) => ofKind(c, 3) },
  { id: 'k4', name: 'Каре', f: (d, c) => ofKind(c, 4) },
  { id: 'ss', name: 'Малый стрит', hint: '1–5', f: (d, c) => [1, 2, 3, 4, 5].every(n => c[n] === 1) ? 15 : 0 },
  { id: 'ls', name: 'Большой стрит', hint: '2–6', f: (d, c) => [2, 3, 4, 5, 6].every(n => c[n] === 1) ? 20 : 0 },
  { id: 'fh', name: 'Фулл-хаус', f: (d, c) => c.includes(3) && c.includes(2) ? sum(d) : 0 },
  { id: 'ch', name: 'Шанс', f: d => sum(d) },
  { id: 'yz', name: 'ЕЦЦЫ', f: (d, c) => c.includes(5) ? 50 : 0 },
];

export const upper = s => CATS.slice(0, 6).reduce((a, k) => a + (s[k.id] ?? 0), 0);
export const bonus = s => upper(s) >= 63 ? 50 : 0;
export const total = s => CATS.reduce((a, k) => a + (s[k.id] ?? 0), 0) + bonus(s);
export const filled = s => CATS.filter(k => s[k.id] != null).length;
// «Шанс» открывается, только когда заполнен весь верх (1–6)
export const upLeft = s => CATS.slice(0, 6).filter(k => s[k.id] == null).length;
export const canPut = (s, id) => s[id] == null && (id !== 'ch' || upLeft(s) === 0);
