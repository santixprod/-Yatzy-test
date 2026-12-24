/* Лепка питомцев: примитивы (эллипсоиды, капсулы) плавно сливаются в ОДНУ поверхность (SDF smooth-union → surface nets),
   поэтому у лап, шеи и хвоста нет стыков. Веса скелета и цвет вершин считаются из тех же примитивов. Выход — GLB со скином. */
import fs from 'fs';
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
export const rgb = h => [lin(h >> 16 & 255), lin(h >> 8 & 255), lin(h & 255)];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const V = { sub, add, mul, dot, len, norm, cross };
// матрица поворота XYZ (строки)
function rotM([x, y, z]) {
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  return [[cy * cz, -cy * sz, sy], [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy], [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy]];
}
const app = (m, p) => [dot(m[0], p), dot(m[1], p), dot(m[2], p)];
const appT = (m, p) => [m[0][0] * p[0] + m[1][0] * p[1] + m[2][0] * p[2], m[0][1] * p[0] + m[1][1] * p[1] + m[2][1] * p[2], m[0][2] * p[0] + m[1][2] * p[1] + m[2][2] * p[2]];
export const ellD = (p, c, r, m) => { let q = sub(p, c); if (m) q = appT(m, q); const a = [q[0] / r[0], q[1] / r[1], q[2] / r[2]], k0 = len(a), k1 = Math.hypot(a[0] / r[0], a[1] / r[1], a[2] / r[2]); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };
export const capD = (p, a, b, ra, rb) => { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1))); return len(sub(p, add(a, mul(ab, t)))) - (ra + (rb - ra) * t); };
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
// 3D-Вороной: [расстояние до ближайшего центра, до второго]
export function voro(p, s) { const q = mul(p, 1 / s), b = q.map(Math.floor); let d1 = 9, d2 = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const c = [b[0] + i, b[1] + j, b[2] + k], o = [c[0] + .15 + .7 * hash(...c), c[1] + .15 + .7 * hash(c[1], c[2], c[0]), c[2] + .15 + .7 * hash(c[2], c[0], c[1])], d = len(sub(q, o)); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return [d1, d2]; }

export class Sculpt {
  constructor(o = {}) { this.o = Object.assign({ cell: .02, ks: .035, kc: .009 }, o); this.bones = []; this.bi = {}; this.groups = [[]]; this.paints = [[]]; this.hard = { matte: { p: [], n: [], c: [], j: [], i: [] }, gloss: { p: [], n: [], c: [], j: [], i: [] } }; this.gks = [null]; }
  bone(name, parent, pos) { this.bi[name] = this.bones.length; this.bones.push({ name, parent: parent == null ? -1 : this.bi[parent], pos }); if (parent != null && this.bi[parent] == null) throw new Error('нет кости ' + parent); return this; }
  pos(n) { return this.bones[this.bi[n]].pos; }
  group(ks) { this.groups.push([]); this.paints.push([]); this.gks.push(ks ?? null); return this; }
  prim(bone, f, bb, col, o = {}) { if (this.bi[bone] == null) throw new Error('кость? ' + bone); this.groups.at(-1).push({ b: this.bi[bone], f, bb, c: rgb(col), k: o.k ?? .05 }); return this; }
  ell(bone, c, r, col, o = {}) { const m = o.rot ? rotM(o.rot) : null, R = Math.max(...r); return this.prim(bone, p => ellD(p, c, r, m), [sub(c, [R, R, R]), add(c, [R, R, R])], col, o); }
  cap(bone, a, b, ra, rb, col, o = {}) { const R = Math.max(ra, rb); return this.prim(bone, p => capD(p, a, b, ra, rb), [[0, 1, 2].map(i => Math.min(a[i], b[i]) - R), [0, 1, 2].map(i => Math.max(a[i], b[i]) + R)], col, o); }
  // краска: fn(p, normal) → 0..1; по текущей группе
  paint(col, fn) { this.paints.at(-1).push({ c: rgb(col), fn }); return this; }
  pEll(col, c, r, o = {}) { const m = o.rot ? rotM(o.rot) : null, s = o.soft ?? .022; return this.paint(col, p => Math.max(0, Math.min(1, .5 - ellD(p, c, r, m) / s))); }
  sides(fn) { fn(1, 'L'); fn(-1, 'R'); return this; }
  // твёрдые детали: шар/эллипсоид и трубка по точкам
  ball(bone, c, r, col, o = {}) {
    if (typeof r === 'number') r = [r, r, r]; if (this.o.hi) o = { ...o, seg: Math.max(20, (o.seg || 14) * 2), rings: Math.max(12, (o.rings || 9) * 2) }; const h = this.hard[o.gloss ? 'gloss' : 'matte'], m = o.rot ? rotM(o.rot) : null, seg = o.seg || 14, rg = o.rings || 9, st = h.p.length / 3, C = rgb(col), J = this.bi[bone]; if (J == null) throw new Error('кость? ' + bone);
    for (let i = 0; i <= rg; i++) for (let j = 0; j <= seg; j++) { const a = Math.PI * i / rg, b = 2 * Math.PI * j / seg, u = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; let q = [u[0] * r[0], u[1] * r[1], u[2] * r[2]], n = norm([u[0] / r[0], u[1] / r[1], u[2] / r[2]]); if (m) { q = app(m, q); n = app(m, n); } h.p.push(...add(c, q)); h.n.push(...n); h.c.push(...C); h.j.push(J); }
    for (let i = 0; i < rg; i++) for (let j = 0; j < seg; j++) { const a = st + i * (seg + 1) + j, b = a + seg + 1; h.i.push(a, a + 1, b, a + 1, b + 1, b); } return this;
  }
  tube(bone, pts, rad, col, o = {}) {
    if (this.o.hi) { // высокая детализация: сглаженная кривая, больше граней, круглые концы
      o = { ...o, seg: (o.seg || 9) < 6 ? o.seg : Math.max(16, (o.seg || 9) * 2) };
      if (pts.length > 2) { const P = [], Q = [], K = [], n = pts.length, at = i => pts[Math.max(0, Math.min(n - 1, i))], M = 4;
        for (let i = 0; i < n - 1; i++) for (let j = 0; j < M; j++) { const t = j / M, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); P.push([0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); Q.push(rad[i] + (rad[i + 1] - rad[i]) * t); K.push(Array.isArray(col) ? col[t < .5 ? i : i + 1] : col); }
        P.push(pts[n - 1]); Q.push(rad[n - 1]); K.push(Array.isArray(col) ? col[n - 1] : col);
        if (!o.flat) for (const e of [0, 1]) { const q = e ? P.length - 1 : 0, r = Q[q], T = norm(sub(P[q], P[e ? q - 1 : 1])), A = P[q], C0 = K[q]; if (r > .004) for (const u of [.4, .7, .9, .99]) { const v = add(A, mul(T, r * u)), w = r * Math.sqrt(1 - u * u); e ? (P.push(v), Q.push(w), K.push(C0)) : (P.unshift(v), Q.unshift(w), K.unshift(C0)); } }
        pts = P; rad = Q; col = Array.isArray(col) ? K : col; } }
    const h = this.hard[o.gloss ? 'gloss' : 'matte'], seg = o.seg || 9, st = h.p.length / 3, J = this.bi[bone]; if (J == null) throw new Error('кость? ' + bone); const cols = Array.isArray(col) ? col.map(rgb) : null, C = cols ? null : rgb(col);
    let up = [0, 0, 1];
    pts.forEach((p, i) => { const t = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])); if (Math.abs(dot(up, t)) > .9) up = [1, 0, 0]; const x = norm(cross(up, t)), y = cross(t, x); if (this.o.hi) up = y; // без перекрута на кольцах
      for (let j = 0; j <= seg; j++) { const a = 2 * Math.PI * j / seg, n = add(mul(x, Math.cos(a)), mul(y, Math.sin(a))); h.p.push(...add(p, mul(n, rad[i]))); h.n.push(...n); h.c.push(...(cols ? cols[i] : C)); h.j.push(J); } });
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < seg; j++) { const a = st + i * (seg + 1) + j, b = a + seg + 1; h.i.push(a, a + 1, b, a + 1, b + 1, b); }
    for (const e of [0, pts.length - 1]) if (rad[e] > .004) { const c = h.p.length / 3, n = norm(sub(pts[e], pts[e ? e - 1 : 1])); h.p.push(...pts[e]); h.n.push(...n); h.c.push(...(cols ? cols[e] : C)); h.j.push(J); for (let j = 0; j < seg; j++) { const a = st + e * (seg + 1) + j; e ? h.i.push(c, a, a + 1) : h.i.push(c, a + 1, a); } }
    return this;
  }
  mesh(gi) {
    const G = this.groups[gi], P = this.paints[gi], { cell, kc } = this.o, ks = this.gks[gi] ?? this.o.ks; if (!G.length) return null;
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const g of G) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], g.bb[0][i] - .04); hi[i] = Math.max(hi[i], g.bb[1][i] + .04); }
    const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 2), F = p => { let d = 9; for (const g of G) d = d > 8 ? g.f(p) : smin(d, g.f(p), g.k); return d; };
    const idx = (x, y, z) => x + n[0] * (y + n[1] * z), D = new Float32Array(n[0] * n[1] * n[2]);
    for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) D[idx(x, y, z)] = F([lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell]);
    const vid = new Int32Array(D.length).fill(-1), pos = [], tri = [];
    const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
      const v = []; let m = 0; for (let i = 0; i < 8; i++) { v[i] = D[idx(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; if (v[i] < 0) m |= 1 << i; } if (!m || m === 255) continue;
      let s = [0, 0, 0], c = 0; for (const [a, b] of E) if ((m >> a & 1) !== (m >> b & 1)) { const t = v[a] / (v[a] - v[b]); for (let i = 0; i < 3; i++) s[i] += (a >> i & 1) + ((b >> i & 1) - (a >> i & 1)) * t; c++; }
      vid[idx(x, y, z)] = pos.length; pos.push([lo[0] + (x + s[0] / c) * cell, lo[1] + (y + s[1] / c) * cell, lo[2] + (z + s[2] / c) * cell]);
    }
    for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) {
      const a = D[idx(x, y, z)] < 0; for (let ax = 0; ax < 3; ax++) { const e = [0, 0, 0]; e[ax] = 1; const b = D[idx(x + e[0], y + e[1], z + e[2])] < 0; if (a === b) continue; const u = (ax + 1) % 3, w = (ax + 2) % 3, q = (i, j) => { const o = [x, y, z]; o[u] -= i; o[w] -= j; return vid[idx(...o)]; }; const A = q(1, 1), B = q(0, 1), C = q(0, 0), H = q(1, 0); if (Math.min(A, B, C, H) < 0) continue; a ? tri.push(A, B, C, A, C, H) : tri.push(A, C, B, A, H, C); }
    }
    const h = .003, grad = p => norm([F([p[0] + h, p[1], p[2]]) - F([p[0] - h, p[1], p[2]]), F([p[0], p[1] + h, p[2]]) - F([p[0], p[1] - h, p[2]]), F([p[0], p[1], p[2] + h]) - F([p[0], p[1], p[2] - h])]);
    const N = [], C = [], J = [], W = [], FA = p => { let m = 9; for (const g of this.groups) { let d = 9; for (const q of g) d = d > 8 ? q.f(p) : smin(d, q.f(p), q.k); if (d < m) m = d; } return m; };
    pos.forEach((p, i) => { for (let k = 0; k < 2; k++) { const g = grad(p); p = add(p, mul(g, -Math.max(-cell * .5, Math.min(cell * .5, F(p))))); } pos[i] = p; const nn = grad(p); N.push(nn);
      const d = G.map(g => g.f(p)), m = Math.min(...d); let c = [0, 0, 0], cw = 0; const bw = {}; d.forEach((v, j) => { const a = Math.exp(-(v - m) / kc); if (a > .001) { c = add(c, mul(G[j].c, a)); cw += a; } const b = Math.exp(-(v - m) / ks); bw[G[j].b] = Math.max(bw[G[j].b] || 0, b); });
      c = mul(c, 1 / cw);
      if (this.o.pet) { // край рисунка сглаживаем: среднее по пяти точкам вокруг вершины; складки притеняем
        const u = norm(cross(nn, Math.abs(nn[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(nn, u), e = cell * .42, cs = [[0, 0], [e, 0], [-e, 0], [0, e], [0, -e]].map(([a, b]) => { const pp = add(p, add(mul(u, a), mul(v, b))); let cc = c; for (const q of P) { const t = q.fn(pp, nn); if (t > 0) cc = mix(cc, q.c, Math.min(1, t)); } return cc; }); c = mul(cs.reduce((a, b) => add(a, b)), .2);
        let oc = 0; for (const [h, w] of [[.025, .3], [.06, .4], [.12, .45]]) { const q = add(p, mul(nn, h)); oc += w * Math.max(0, Math.min(1, (h - FA(q)) / h)); } const ao = 1 - .62 * Math.min(1, oc); c = [c[0] * ao, c[1] * (ao * .94 + .06 * ao * ao), c[2] * (ao * .94 + .06 * ao * ao)];
      } else for (const q of P) { const t = q.fn(p, nn); if (t > 0) c = mix(c, q.c, Math.min(1, t)); }
      C.push(c);
      const e = Object.entries(bw).sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, b) => a + b[1], 0); J.push([0, 1, 2, 3].map(k => e[k] ? +e[k][0] : 0)); W.push([0, 1, 2, 3].map(k => e[k] ? e[k][1] / s : 0)); });
    if (this.o.pet) this.soften(pos, tri, J, W, this.o.soft ?? .05, cell);
    return { pos, N, C, J, W, tri };
  }
  // веса костей растекаются по поверхности: плечи и бёдра тянутся мягко, а не рвутся на границе лапы
  soften(pos, tri, J, W, rad, cell) {
    const n = pos.length, B = this.bones.length, nb = Array.from({ length: n }, () => new Set()); for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
    let A = new Float32Array(n * B), T = new Float32Array(n * B); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) A[i * B + J[i][k]] += W[i][k]; const NB = nb.map(s => [...s]), it = Math.round((rad / cell) ** 2 * 1.6);
    for (let t = 0; t < it; t++) { for (let i = 0; i < n; i++) { const q = NB[i], w = .5 / (q.length || 1), o = i * B; for (let b = 0; b < B; b++) { let s = 0; for (let k = 0; k < q.length; k++) s += A[q[k] * B + b]; T[o + b] = A[o + b] * .5 + s * w; } } [A, T] = [T, A]; }
    for (let i = 0; i < n; i++) { const e = []; for (let b = 0; b < B; b++) if (A[i * B + b] > .004) e.push([b, A[i * B + b]]); e.sort((a, b) => b[1] - a[1]); if (e.length > 4) { const c = e[4][1] * .97; for (const x of e) x[1] -= c; } /* пятая кость уходит в ноль плавно — без скачка на границе */ e.length = Math.min(4, e.length); const s = e.reduce((a, b) => a + b[1], 0); J[i] = [0, 1, 2, 3].map(k => e[k] ? e[k][0] : 0); W[i] = [0, 1, 2, 3].map(k => e[k] ? e[k][1] / s : 0); }
  }
  build(file, name) {
    const mats = { matte: { P: [], N: [], C: [], J: [], W: [], I: [] }, gloss: { P: [], N: [], C: [], J: [], W: [], I: [] } };
    this.groups.forEach((_, gi) => { const m = this.mesh(gi); if (!m) return; const o = mats.matte, st = o.P.length; for (let i = 0; i < m.pos.length; i++) { o.P.push(m.pos[i]); o.N.push(m.N[i]); o.C.push(m.C[i]); o.J.push(m.J[i]); o.W.push(m.W[i]); } for (const t of m.tri) o.I.push(st + t); });
    for (const k of ['matte', 'gloss']) { const h = this.hard[k], o = mats[k], st = o.P.length; for (let i = 0; i < h.j.length; i++) { o.P.push(h.p.slice(i * 3, i * 3 + 3)); o.N.push(h.n.slice(i * 3, i * 3 + 3)); o.C.push(h.c.slice(i * 3, i * 3 + 3)); o.J.push([h.j[i], 0, 0, 0]); o.W.push([1, 0, 0, 0]); } for (const t of h.i) o.I.push(st + t); }
    const bin = []; let off = 0; const views = [], accs = [], put = (arr, target) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) }); bin.push(b); off += b.length; const pad = (4 - off % 4) % 4; if (pad) { bin.push(Buffer.alloc(pad)); off += pad; } return views.length - 1; };
    const prims = [], u8 = v => Math.max(0, Math.min(255, Math.round(v * 255))), info = {}; let verts = 0, tris = 0, lo = [9, 9, 9], hi = [-9, -9, -9];
    ['matte', 'gloss'].forEach((k, mi) => { const o = mats[k], n = o.P.length; if (!n) return; verts += n; tris += o.I.length / 3; const mn = [9, 9, 9], mx = [-9, -9, -9]; for (const p of o.P) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i]); mx[i] = Math.max(mx[i], p[i]); } lo = lo.map((v, i) => Math.min(v, mn[i])); hi = hi.map((v, i) => Math.max(v, mx[i]));
      const A = (arr, componentType, type, normalized, extra) => (accs.push({ bufferView: put(arr, 34962), componentType, count: n, type, ...(normalized ? { normalized: true } : {}), ...extra }), accs.length - 1);
      const attributes = { POSITION: A(new Float32Array(o.P.flat().map(v => Math.round(v * 8192) / 8192)), 5126, 'VEC3', false, { min: mn, max: mx }), NORMAL: A(new Int8Array(o.N.flatMap(v => [...v.map(q => Math.round(q * 127)), 0])), 5120, 'VEC3', true), COLOR_0: A(new Uint8Array(o.C.flatMap(v => [...v.map(u8), 255])), 5121, 'VEC4', true), JOINTS_0: A(new Uint8Array(o.J.flat()), 5121, 'VEC4', false), WEIGHTS_0: A(new Uint8Array(o.W.flatMap(w => { const q = w.map(u8); q[0] += 255 - q.reduce((a, b) => a + b, 0); return q; })), 5121, 'VEC4', true) };
      accs.push({ bufferView: put(n > 65535 ? new Uint32Array(o.I) : new Uint16Array(o.I), 34963), componentType: n > 65535 ? 5125 : 5123, count: o.I.length, type: 'SCALAR' }); prims.push({ attributes, indices: accs.length - 1, material: mi }); });
    for (const a of accs) if (a.componentType === 5120) views[a.bufferView].byteStride = 4;
    const ibm = new Float32Array(this.bones.flatMap(b => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.pos[0], -b.pos[1], -b.pos[2], 1])); accs.push({ bufferView: put(ibm), componentType: 5126, count: this.bones.length, type: 'MAT4' });
    const nodes = this.bones.map((b, i) => { const ch = this.bones.map((c, j) => c.parent === i ? j : -1).filter(j => j >= 0), pp = b.parent < 0 ? [0, 0, 0] : this.bones[b.parent].pos; return { name: b.name, translation: sub(b.pos, pp), ...(ch.length ? { children: ch } : {}) }; });
    nodes.push({ name, mesh: 0, skin: 0 });
    const json = { asset: { version: '2.0', generator: 'eccy-sculpt' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0, nodes.length - 1] }], nodes, meshes: [{ primitives: prims }], skins: [{ joints: this.bones.map((_, i) => i), inverseBindMatrices: accs.length - 1, skeleton: 0 }], materials: [{ name: 'fur', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .78 } }, { name: 'gloss', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .18 } }], accessors: accs, bufferViews: views, buffers: [{ byteLength: off }] };
    let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const bb = Buffer.concat(bin), head = Buffer.alloc(20); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bb.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); const h2 = Buffer.alloc(8); h2.writeUInt32LE(bb.length, 0); h2.write('BIN\0', 4);
    fs.writeFileSync(file, Buffer.concat([head, js, h2, bb])); return { verts, tris, kb: Math.round((28 + js.length + bb.length) / 1024), size: hi.map((v, i) => +(v - lo[i]).toFixed(2)) };
  }
}
