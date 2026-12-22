// Мини-3D на canvas 2D: модели из треугольников, освещение (рассеянный свет + блик + отражение «неба»),
// отсечение задних граней и сортировка по глубине. Хватает на огранённый бриллиант и золотой кубок.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export function rot(p, rx, ry, rz) {
  let [x, y, z] = p, c, s, t;
  c = Math.cos(ry); s = Math.sin(ry); t = x * c + z * s; z = -x * s + z * c; x = t;
  c = Math.cos(rx); s = Math.sin(rx); t = y * c - z * s; z = y * s + z * c; y = t;
  c = Math.cos(rz); s = Math.sin(rz); t = x * c - y * s; y = x * s + y * c; x = t;
  return [x, y, z];
}
// грань: [i, j, k, тег]; нормаль наружу считаем от «центра» (для тел вращения — от оси)
function fixOut(v, f, centerOf) {
  for (const fc of f) {
    const a = v[fc[0]], b = v[fc[1]], c = v[fc[2]], n = cross(sub(b, a), sub(c, a)), m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if (dot(n, sub(m, centerOf(m))) < 0) { const t = fc[1]; fc[1] = fc[2]; fc[2] = t; }
  }
  return { v, f };
}
// Бриллиант «круглой огранки»: площадка, корона, рундист, павильон
export function gemMesh() {
  const v = [], f = [], N = 8, T = Math.PI * 2;
  v.push([0, -.42, 0]); // 0 — центр площадки
  for (let i = 0; i < N; i++) { const a = i / N * T; v.push([Math.cos(a) * .56, -.42, Math.sin(a) * .56]); } // 1..8 площадка
  for (let i = 0; i < N * 2; i++) { const a = (i - .5) / (N * 2) * T; v.push([Math.cos(a) * 1, 0, Math.sin(a) * 1]); } // 9..24 рундист
  v.push([0, 1.05, 0]); // 25 — калета
  const A = i => 1 + (i % N), B = j => 9 + ((j + N * 2) % (N * 2));
  for (let i = 0; i < N; i++) {
    f.push([0, A(i), A(i + 1), 'table']);
    f.push([A(i), B(2 * i), B(2 * i + 1), 'crown']); f.push([A(i), B(2 * i + 1), A(i + 1), 'star']); f.push([A(i + 1), B(2 * i + 1), B(2 * i + 2), 'crown']);
  }
  for (let j = 0; j < N * 2; j++) f.push([B(j), B(j + 1), 25, 'pav']);
  return fixOut(v, f, () => [0, .2, 0]);
}
// Тело вращения по профилю [[r, y], ...]
function lathe(prof, seg, tag, v, f) {
  const base = v.length, T = Math.PI * 2;
  prof.forEach(([r, y]) => { for (let i = 0; i < seg; i++) { const a = i / seg * T; v.push([Math.cos(a) * r, y, Math.sin(a) * r]); } });
  for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < seg; i++) {
    const a = base + k * seg + i, b = base + k * seg + (i + 1) % seg, c = base + (k + 1) * seg + i, d = base + (k + 1) * seg + (i + 1) % seg;
    if (prof[k][0] > .001) f.push([a, b, c, tag]); if (prof[k + 1][0] > .001) f.push([b, d, c, tag]);
  }
}
// Кубок: подставка, ножка, чаша и две ручки-трубки
export function cupMesh() {
  const v = [], f = [];
  lathe([[0, 1.25], [.62, 1.25], [.62, 1.12], [.5, 1.05], [.42, 1.0], [.22, .92], [.13, .7], [.12, .45], [.2, .36], [.13, .28], [.16, .2], [.42, .05], [.62, -.2], [.72, -.5], [.76, -.82], [.8, -.9], [.7, -.9], [0, -.9]], 34, 'gold', v, f);
  const mesh = fixOut(v, f, m => [0, m[1], 0]);
  // ручки — полукольца-трубки по бокам чаши
  for (const sd of [-1, 1]) {
    const hb = v.length, segA = 10, segR = 6, R0 = .3, r = .07, cx = sd * .78, cy = -.42;
    for (let i = 0; i <= segA; i++) { const a = -Math.PI / 2 + i / segA * Math.PI, px = cx + sd * Math.cos(a) * R0 * .9, py = cy + Math.sin(a) * R0;
      for (let j = 0; j < segR; j++) { const b = j / segR * Math.PI * 2, nx = sd * Math.cos(a) * Math.cos(b), ny = Math.sin(a) * Math.cos(b), nz = Math.sin(b); v.push([px + nx * r, py + ny * r, nz * r]); } }
    const hf = [];
    for (let i = 0; i < segA; i++) for (let j = 0; j < segR; j++) { const a = hb + i * segR + j, b = hb + i * segR + (j + 1) % segR, c = a + segR, d = b + segR; hf.push([a, b, c, 'gold'], [b, d, c, 'gold']); }
    fixOut(v, hf, m => { // центр трубки — ближайшая точка оси дуги
      const a = Math.atan2(m[1] - cy, (m[0] - cx) * sd / .9); return [cx + sd * Math.cos(a) * R0 * .9, cy + Math.sin(a) * R0, 0]; });
    f.push(...hf);
  }
  return mesh;
}
const L = nrm([-.45, -.75, -.55]);
// материалы: возвращают цвет грани по нормали n и направлению взгляда vv (оба в пространстве камеры)
export const MAT = {
  gold(n, vv) {
    const d = Math.max(0, dot(n, L)), rf = sub(vv, n.map(x => x * 2 * dot(vv, n))), env = rf[1] < -.25 ? 1 : rf[1] < .05 ? .25 + (-.25 - rf[1]) * -2.5 : .55 - rf[1] * .3;
    const h = nrm(sub(L, vv)), sp = Math.pow(Math.max(0, dot(n, h)), 40);
    const k = .22 + .5 * Math.max(0, Math.min(1, env)) + .35 * d;
    return `rgb(${Math.min(255, 255 * k + 255 * sp) | 0},${Math.min(255, 190 * k + 240 * sp) | 0},${Math.min(255, 70 * k + 200 * sp) | 0})`;
  },
  gem(n, vv, tag, i) {
    const d = Math.max(0, dot(n, L)), h = nrm(sub(L, vv)), sp = Math.pow(Math.max(0, dot(n, h)), 24);
    const rf = sub(vv, n.map(x => x * 2 * dot(vv, n))), env = rf[1] < -.2 ? 1 : rf[1] < .1 ? .15 : .55; // отражение «неба» даёт контраст граней
    const fire = Math.sin(i * 2.4 + n[0] * 5 + n[2] * 3), hue = 200 + fire * 14 + (i % 7 === 0 ? 70 : 0);
    const li = (tag === 'pav' ? 30 : 46) + env * 30 + d * 18 + sp * 45 + (tag === 'table' ? 10 : 0);
    return `hsl(${hue | 0},${i % 7 === 0 ? 45 : 75}%,${Math.min(98, li) | 0}%)`;
  },
};
// Рисует модель. o: {cx, cy, s — масштаб в пикселях, rx, ry, rz, dist, mat, alpha, edge}
export function drawMesh(ctx, m, o) {
  const dist = o.dist || 4, P = m.v.map(p => { const q = rot(p, o.rx || 0, o.ry || 0, o.rz || 0); q[2] += dist; return q; });
  const vis = [];
  m.f.forEach((fc, i) => {
    const a = P[fc[0]], b = P[fc[1]], c = P[fc[2]], n = nrm(cross(sub(b, a), sub(c, a))), cen = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if (dot(n, cen) >= 0) return; vis.push([cen[2], fc, n, nrm(cen), i]);
  });
  vis.sort((x, y) => y[0] - x[0]);
  const pr = q => [o.cx + q[0] * o.s * dist / q[2], o.cy + q[1] * o.s * dist / q[2]];
  ctx.globalAlpha = o.alpha ?? 1; ctx.lineJoin = 'round';
  for (const [, fc, n, vv, i] of vis) {
    const [x1, y1] = pr(P[fc[0]]), [x2, y2] = pr(P[fc[1]]), [x3, y3] = pr(P[fc[2]]), col = o.mat(n, vv, fc[3], i);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = o.edge || col; ctx.lineWidth = o.edge ? .8 : .6; ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// Осколки: каждая грань модели становится отдельным треугольником, который летит и кувыркается
export function shards(m, o) {
  return m.f.map((fc, i) => {
    const a = m.v[fc[0]], b = m.v[fc[1]], c = m.v[fc[2]], cen = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], d = nrm(cen);
    const sp = 1.6 + Math.random() * 2.4;
    return { v: [sub(a, cen), sub(b, cen), sub(c, cen)], p: cen, vel: [d[0] * sp, d[1] * sp - 1.2, d[2] * sp], r: [Math.random() * 6, Math.random() * 6, 0], vr: [Math.random() * 10 - 5, Math.random() * 10 - 5, Math.random() * 6 - 3], tag: fc[3], i };
  });
}
export function drawShards(ctx, list, dt, o) {
  const dist = o.dist || 4, out = [];
  for (const s of list) {
    s.vel[1] += 3.2 * dt; for (let k = 0; k < 3; k++) { s.p[k] += s.vel[k] * dt; s.r[k] += s.vr[k] * dt; }
    const P = s.v.map(q => { const r = rot(q, s.r[0], s.r[1], s.r[2]); return [r[0] + s.p[0], r[1] + s.p[1], r[2] + s.p[2] + dist]; });
    if (P.some(q => q[2] < .3)) continue;
    const n = nrm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), cen = P[0].map((_, k) => (P[0][k] + P[1][k] + P[2][k]) / 3);
    out.push([cen[2], P, dot(n, cen) < 0 ? n : n.map(x => -x), nrm(cen), s]);
  }
  out.sort((a, b) => b[0] - a[0]);
  ctx.globalAlpha = o.alpha ?? 1;
  for (const [, P, n, vv, s] of out) {
    const pr = q => [o.cx + q[0] * o.s * dist / q[2], o.cy + q[1] * o.s * dist / q[2]];
    const [x1, y1] = pr(P[0]), [x2, y2] = pr(P[1]), [x3, y3] = pr(P[2]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fillStyle = o.mat(n, vv, s.tag, s.i); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
