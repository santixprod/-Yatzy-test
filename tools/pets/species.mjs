/* Звери. Единицы — «мировые»: y=0 пол, +z вперёд, +x левый бок. Имена костей общие, чтобы походки и трюки (pet-anim.js) работали у всех. */
export { eyes, smile, eye };
import { Sculpt, V, voro } from './sculpt.mjs';
const { add, mul, sub, norm } = V, DK = 0x1b1a22, WH = 0xffffff;
const chain = (S, pre, parent, pts) => pts.forEach((p, i) => S.bone(pre + i, i ? pre + (i - 1) : parent, p));
function leg(S, n, par, a, b, c, r, col, o = {}) {
  S.bone(n + '0', par, a).bone(n + '1', n + '0', b).bone(n + '2', n + '1', c);
  S.cap(n + '0', a, b, r[0], r[1], col, { k: o.k ?? .06 }).cap(n + '1', b, c, r[1], r[2], o.low ?? col, { k: .03 });
  if (o.paw !== 0) { const p = o.paw || [r[2] * 1.35, r[2] * .85, r[2] * 1.6]; S.ell(n + '2', [c[0] + (o.px || 0), Math.max(p[1], c[1] - r[2] * .3), c[2] + p[2] * .3], p, o.foot ?? o.low ?? col, { k: .025 });
    if (o.toes) { const F = o.foot ?? o.low ?? col, x = c[0] + (o.px || 0), y = Math.max(p[1], c[1] - r[2] * .3), z = c[2] + p[2] * .3; for (let i = -1; i <= 1; i++) S.ell(n + '2', [x + i * p[0] * .56, y - p[1] * .2, z + p[2] * (.8 - .13 * Math.abs(i))], [p[0] * .37, p[1] * .72, p[2] * .4], F, { k: .007 }); // пальчики
      if (o.toes !== 2) { const pad = (dx, dz, a, b) => S.paint(0xe58a92, (q, nn) => nn[1] < -.6 && q[1] < y ? Math.max(0, Math.min(1, (1 - Math.hypot((q[0] - x - dx) / a, (q[2] - z - dz) / b)) * 4)) : 0); pad(0, -p[2] * .1, p[0] * .48, p[2] * .36); for (let i = -1; i <= 1; i++) pad(i * p[0] * .54, p[2] * (.72 - .12 * Math.abs(i)), p[0] * .2, p[2] * .2); } } }
}
function eye(S, sd, L, p, r, ry, o = {}) {
  r *= 1.2; const b = 'eye' + L, d = [Math.sin(ry), o.up || 0, Math.cos(ry)], rot = [-(o.up || 0), ry, 0]; S.bone(b, 'head', p);
  if (o.white) S.ball(b, p, [r * 1.32, r * 1.38, r * .55], o.white, { rot, gloss: 1 });
  if (o.iris) S.ball(b, add(p, mul(d, r * .14)), [r * 1.08, r * 1.12, r * .55], o.iris, { rot, gloss: 1 });
  const q = o.iris || o.white ? .26 : 0, e = o.iris ? .78 : 1; S.ball(b, add(p, mul(d, r * q)), [r * e, r * 1.12 * e, r * .55], DK, { rot, gloss: 1 });
  S.ball(b, add(add(p, mul(d, r * (.45 + q))), [-.28 * r * 1 + 0, r * .42, 0]), r * .3, WH, { gloss: 1, seg: 8, rings: 6 });
  S.ball(b, add(add(p, mul(d, r * (.45 + q))), [.3 * r, -r * .35, 0]), r * .14, WH, { gloss: 1, seg: 6, rings: 4 });
}
const eyes = (S, x, y, z, r, ry, o) => S.sides((s, L) => eye(S, s, L, [s * x, y, z], r, s * ry, o));
const smile = (S, b, y, z, w, col = 0x5a2f2f, r = .007) => S.sides(s => S.tube(b, [0, .25, .5, .75, 1].map(t => [s * w * t, y - Math.sin(t * Math.PI) * w * .42 + w * .12 * t, z - w * .35 * t * t]), [r, r, r, r, r * .5], col, { seg: 5 }));
const stripes = (f, w, off = 0) => p => { const v = Math.sin((p[2] + .035 * Math.sin(p[1] * 22 + off) + .02 * Math.sin(p[0] * 31)) * f); return v > w ? Math.min(1, (v - w) * 5) : 0; };

// ---------- четвероногие ----------
function quad(S, o) {
  const H = o.leg ?? .3, L = o.len ?? .2, R = o.r ?? .15, C = o.c, B = o.belly ?? C, yb = H + R * .45, lw = o.lw ?? .05, hr = o.hr ?? .19, hy = o.hy ?? yb + R * .6 + hr * .85, hz = o.hz ?? L + .13, fx = o.fx ?? R * .62;
  S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, yb, -L]).bone('spine', 'hips', [0, yb + .01, -L * .25]).bone('chest', 'spine', [0, yb + .01, L * .6]).bone('neck', 'chest', [0, yb + R * .45, L * .95]).bone('head', 'neck', [0, hy - hr * .45, hz - hr * .45]);
  S.ell('hips', [0, yb, -L], [R * (o.hipw ?? .95), R * .98, R * 1.05], C, { k: .1 }).ell('spine', [0, yb - R * .02, 0], [R * (o.mid ?? .9), R * (o.mid ?? .9), L * .9], C, { k: .1 }).ell('chest', [0, yb + .01, L * .85], [R, R * 1.08, R * 1.02], C, { k: .1 });
  S.cap('neck', [0, yb + R * .3, L * .95], [0, hy - hr * .3, hz - hr * .35], R * (o.nk ?? .78), hr * (o.nk2 ?? .72), C, { k: .08 });
  S.ell('head', [0, hy, hz], [hr * (o.hw ?? 1.06), hr * (o.hh ?? .96), hr * (o.hd ?? .98)], C, { k: .05 });
  // передние/задние лапы: плечо и бедро внутри тела
  S.sides((s, l) => {
    const fz = L * .95, bz = -L * 1.02, pr = o.paw && o.paw.slice();
    leg(S, 'F' + l, 'chest', [s * fx, yb - R * .1, fz], [s * fx * 1.03, H * .52, fz - .015], [s * fx * 1.03, lw * .9, fz + .01], [lw * 1.5, lw * 1.12, lw], C, { low: o.sock, foot: o.foot, paw: pr, k: .07, toes: o.toes ?? 1 });
    S.ell('B' + l + '0x' in S.bi ? 'hips' : 'hips', [s * fx * .95, yb - R * .25, bz + .01], [lw * 1.45, R * .8, R * .78], C, { k: .07 });
    leg(S, 'B' + l, 'hips', [s * fx, yb - R * .15, bz + .02], [s * fx * 1.08, H * .55, bz + .045], [s * fx * 1.08, lw * .9, bz - .01], [lw * 1.7, lw * 1.12, lw], C, { low: o.sock, foot: o.foot, paw: pr, k: .07, toes: o.toes ?? 1 });
  });
  if (B !== C) S.pEll(B, [0, yb - R * .75, L * .3], [R * .62, R * .7, L * 1.5]).pEll(B, [0, yb + R * .1, L + R * .9], [R * .6, R * .95, R * .55]);
  return { yb, H, L, R, hy, hz, hr, lw, fx };
}
function muzzle(S, q, o) { // мордочка, нос, рот
  const { hy, hz, hr } = q, w = o.w ?? .5, l = o.l ?? .5, y = hy - hr * (o.dy ?? .28), z = hz + hr * .72;
  S.ell('head', [0, y, z + hr * l * .3], [hr * w, hr * (o.h ?? .36), hr * l], o.c, { k: .04 });
  if (o.cheeks) S.sides(s => S.ell('head', [s * hr * w * .55, y - hr * .06, z + hr * l * .55], [hr * .3, hr * .25, hr * .28], o.c, { k: .02 }));
  const tip = z + hr * l * 1.3; S.ball('head', [0, y + hr * (o.h ?? .36) * .62, tip - hr * .1], [hr * (o.nw ?? .17), hr * .12, hr * .11], o.nose ?? DK, { gloss: 1 });
  smile(S, 'head', y - hr * .02, tip + .004 - hr * .03, hr * .26); return { y, tip };
}
const triEar = (S, q, o) => S.sides((s, l) => { const { hy, hz, hr } = q, b = [s * hr * (o.x ?? .6), hy + hr * .62, hz - hr * .08], t = [s * hr * (o.tx ?? .82), hy + hr * (o.h ?? 1.45), hz - hr * .12]; S.bone('ear' + l, 'head', b);
  S.ell('ear' + l, mul(add(b, t), .5), [hr * (o.w ?? .3), hr * ((o.h ?? 1.45) - .35) * .55, hr * .13], o.c, { rot: [0, 0, -s * .28], k: .03 }).cap('ear' + l, mul(add(b, t), .5), t, hr * .2, hr * .05, o.c, { k: .04 });
  S.pEll(o.in ?? 0xf2a0ac, add(mul(add(b, t), .5), [0, -hr * .03, hr * .14]), [hr * (o.w ?? .3) * .55, hr * ((o.h ?? 1.45) - .6) * .4, hr * .12], { rot: [0, 0, -s * .25] }); if (o.tip) S.paint(o.tip, p => p[1] > t[1] - hr * .28 && Math.abs(p[0] - t[0]) < hr * .4 ? 1 : 0); });
const roundEar = (S, q, o) => S.sides((s, l) => { const { hy, hz, hr } = q, c = [s * hr * (o.x ?? .78), hy + hr * (o.y ?? .78), hz - hr * .15], r = hr * (o.r ?? .32); S.bone('ear' + l, 'head', c); S.ell('ear' + l, c, [r, r, r * .5], o.c, { k: .03 }); if (o.in) S.pEll(o.in, add(c, [0, 0, r * .45]), [r * .6, r * .6, r * .5]); if (o.back) S.paint(o.back, (p, n) => V.len(sub(p, c)) < r * 1.15 && n[2] < .2 ? 1 : 0); });
const tail = (S, pts, rs, col, o = {}) => { chain(S, 'tail', o.par || 'hips', pts); pts.forEach((p, i) => { if (i < pts.length - 1) S.cap('tail' + i, p, pts[i + 1], rs[i], rs[i + 1], o.cols ? o.cols[i] : col, { k: .008 }); }); };

export const PETS = {
  cat(S) {
    const C = 0x8b90a6, q = quad(S, { c: C, belly: 0xf4f2f0, leg: .27, len: .19, r: .125, lw: .04, hr: .19, hw: 1.12, hh: .92, foot: 0xf4f2f0 });
    muzzle(S, q, { c: 0xf4f2f0, w: .46, l: .26, h: .26, dy: .34, nose: 0xf08a9b, nw: .11, cheeks: 1 }); triEar(S, q, { c: C, h: 1.22, w: .36, x: .56, tx: .74 });
    S.paint(0x5c6076, p => p[1] > q.yb && p[2] < q.L * 1.1 ? stripes(42, .55)(p) : 0).paint(0x5c6076, p => p[2] > q.hz - .1 && p[1] > q.hy + .085 && p[2] < q.hz + .16 && Math.abs(p[0]) < .11 ? (Math.sin(p[0] * 62 + Math.PI / 2) > .45 ? 1 : 0) : 0);
    eyes(S, .088, q.hy + .01, q.hz + .148, .04, .42, { iris: 0x9fd34a });
    S.sides(s => [0, 1].forEach(i => S.tube('head', [[s * .06, q.hy - .055 - i * .02, q.hz + .2], [s * .2, q.hy - .04 - i * .045, q.hz + .16]], [.0035, .0015], 0xe8e8f0, { seg: 4 })));
    tail(S, [[0, q.yb + .06, -.3], [0, q.yb + .13, -.38], [0, q.yb + .23, -.42], [0, q.yb + .33, -.41], [0, q.yb + .41, -.36]], [.034, .032, .031, .03, .028], C); S.paint(0x5c6076, p => p[2] < -.33 && p[1] > q.yb + .1 && Math.sin(p[1] * 70) > .3 ? 1 : 0);
  },
  dog(S) {
    const C = 0xd99a52, D = 0x8a5228, W = 0xfbecd2, q = quad(S, { c: C, belly: W, leg: .29, len: .2, r: .14, lw: .046, hr: .19, foot: W });
    const m = muzzle(S, q, { c: W, w: .5, l: .55, h: .34, nw: .2 });
    S.sides((s, l) => { const b = [s * .165, q.hy + .1, q.hz - .02]; S.bone('ear' + l, 'head', b).ell('ear' + l, [s * .205, q.hy - .02, q.hz], [.045, .13, .075], D, { rot: [0, 0, s * .22], k: .03 }).ell('ear' + l, b, [.05, .045, .06], D, { k: .04 }); });
    S.pEll(D, [.09, q.hy + .05, q.hz + .15], [.075, .09, .1]).pEll(D, [-.1, q.yb + .06, -.13], [.1, .12, .12]);
    eyes(S, .078, q.hy + .035, q.hz + .162, .034, .36); S.ell('head', [.0, m.y - .06, m.tip - .05], [.03, .012, .045], 0xf0788a, { k: 0 });
    S.tube('neck', [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = i / 8 * 2 * Math.PI; return [Math.sin(a) * .125, q.yb + .13 + Math.cos(a) * -.025, .225 + Math.cos(a) * .115]; }), Array(9).fill(.016), 0xd8323f).ball('neck', [0, q.yb + .085, .35], .026, 0xffc93d, { gloss: 1 });
    tail(S, [[0, q.yb + .08, -.32], [0, q.yb + .17, -.38], [0, q.yb + .26, -.39], [0, q.yb + .33, -.35]], [.036, .034, .03, .02], C);
  },
  fox(S) {
    const C = 0xf07a22, W = 0xfff6ea, K = 0x3a2320, q = quad(S, { c: C, belly: W, leg: .29, len: .2, r: .12, lw: .038, hr: .18, hw: 1.14, hh: .9, sock: K, foot: K });
    S.pEll(W, [0, q.hy - .11, q.hz + .13], [.2, .1, .16]); muzzle(S, q, { c: W, w: .32, l: .78, h: .26, dy: .3, nw: .15 }); triEar(S, q, { c: C, h: 1.45, w: .42, x: .56, tx: .8, tip: K, in: 0xffe3cf }); S.pEll(C, [0, q.hy - .02, q.hz + .22], [.035, .035, .14]);
    eyes(S, .082, q.hy + .02, q.hz + .142, .033, .42);
    tail(S, [[0, q.yb + .04, -.3], [0, q.yb + .05, -.4], [0, q.yb + .1, -.51], [0, q.yb + .18, -.61], [0, q.yb + .27, -.68]], [.045, .082, .1, .085, .03], C); S.paint(W, p => p[2] < -.44 && (p[1] - q.yb) * .75 - p[2] > .66 + .012 * Math.sin(p[0] * 90) ? 1 : 0);
  },
  lion(S) {
    S.o.cell = .023;
    const C = 0xefb24a, Mn = 0xa4541d, W = 0xffe9b8, q = quad(S, { c: C, belly: W, leg: .3, len: .22, r: .15, lw: .05, hr: .185, hy: .76, hz: .4 });
    S.group(.02); for (let i = 0; i < 13; i++) { const a = i / 13 * 2 * Math.PI, r = .185; S.ell('head', [Math.sin(a) * r, q.hy - .01 + Math.cos(a) * r, q.hz - .06], [.085, .085, .1], i % 2 ? Mn : 0xb8641f, { k: .05 }); } S.ell('head', [0, q.hy, q.hz - .11], [.2, .2, .14], Mn, { k: .05 }).ell('neck', [0, q.yb + .1, .26], [.14, .19, .13], Mn, { k: .08 });
    S.group(); muzzle(S, q, { c: W, w: .5, l: .46, h: .34, cheeks: 1, nose: 0x6b3320, nw: .19 }); S.ell('head', [0, q.hy, q.hz + .04], [.165, .16, .15], C, { k: .04 }); S.group(.02); roundEar(S, q, { c: C, in: W, r: .3, x: .85, y: .98 });
    eyes(S, .074, q.hy + .03, q.hz + .17, .033, .34);
    tail(S, [[0, q.yb + .06, -.35], [0, q.yb + .03, -.46], [0, q.yb + .07, -.56], [0, q.yb + .17, -.61], [0, q.yb + .25, -.6]], [.026, .022, .021, .021, .02], C, { par: 'hips' }); S.ell('tail3', [0, q.yb + .28, -.6], [.05, .075, .05], Mn, { k: .02 });
  },
  tiger(S) { // крупный и мягкий: клиновидные полосы от хребта, браслеты на лапах, бакенбарды, подведённые глаза, толстый хвост кольцами
    S.o.cell = .0195;
    const C = 0xf2801c, W = 0xfffaf0, K = 0x231719, q = quad(S, { c: C, belly: W, leg: .27, len: .27, r: .17, lw: .064, hr: .21, hw: 1.1, hh: .95, hy: .69, hz: .42, paw: [.082, .052, .1] }), cl = x => Math.max(0, Math.min(1, x)), st = (d, w) => cl((w - Math.abs(d)) * 7 + .5);
    S.sides(s => { S.cap('head', [s * .15, q.hy - .06, q.hz + .02], [s * .255, q.hy - .155, q.hz - .015], .085, .022, C, { k: .05 }).cap('head', [s * .15, q.hy - .11, q.hz + .03], [s * .205, q.hy - .215, q.hz + .01], .075, .02, W, { k: .05 }); S.pEll(W, [s * .17, q.hy - .14, q.hz + .1], [.11, .085, .15]).pEll(W, [s * .082, q.hy + .112, q.hz + .17], [.05, .036, .1]); });
    muzzle(S, q, { c: W, w: .52, l: .42, h: .36, cheeks: 1, nose: 0xe8788a, nw: .2 }); roundEar(S, q, { c: C, back: K, in: W, r: .33, x: .74, y: .93 });
    S.paint(W, p => p[1] < .036 ? 1 : 0);
    S.paint(0xd9630c, (p, n) => p[2] < .3 && n[1] > .5 ? .35 : 0); // спина чуть темнее
    S.paint(K, p => { // тело: широкие у хребта и сходятся в остриё к животу, между ними — встречные короткие
      if (p[2] > q.L * 1.1 || p[1] > q.hy + .02 && p[2] > .2 || p[2] < -.46 || p[1] < .2) return 0; const t = cl((p[1] - (q.yb - .13)) / .28), u = (p[2] + .03 * Math.sin(p[1] * 15) + Math.max(0, p[1] - q.yb - .1) * 1.15) * 7.4, d = u - Math.round(u), e = u - .5 - Math.round(u - .5);
      return Math.max(t > .16 ? st(d, .27 * Math.pow(t, .8)) : 0, st(e, .2 * cl(1 - Math.abs(t - .34) * 3.4)) * (t > .05 ? 1 : 0)); });
    S.paint(K, p => p[1] < .24 && p[1] > .07 && Math.abs(p[0]) > .085 && Math.abs(p[2]) < .5 ? cl((Math.sin(p[1] * 88) - .45) * 3) * cl((Math.abs(p[0]) - .085) * 40) : 0); // браслеты на лапах
    S.paint(K, p => { const x = Math.abs(p[0]), y = p[1] - q.hy, z = p[2] - q.hz; if (z < -.14 || p[1] < q.hy - .2) return 0; // лоб: вертикаль и три дуги; щёки: по три клина
      if (y > .06 && x < .13 && z > -.1) { const c = [[.105, .05], [.15, .075], [.19, .095]].map(([h, w]) => x < w ? st((y - h - x * x * 5) * 18, .32 * (1 - x / w) + .08) : 0); return Math.max(x < .012 && y > .1 ? 1 : 0, ...c); }
      if (x > .13 && z < .15) { const k = cl((x - .13) / .09) * cl((.15 - z) / .06), v = (y - x * .55 + .1) * 13, d = v - Math.round(v); return y > -.17 ? st(d, .24 * k) * (k > .1 ? 1 : 0) : 0; } return 0; });
    eyes(S, .086, q.hy + .02, q.hz + .176, .036, .32, { iris: 0xf5b81e, white: K });
    tail(S, [[0, q.yb + .07, -.41], [0, q.yb + .05, -.53], [0, q.yb + .09, -.65], [0, q.yb + .19, -.72], [0, q.yb + .31, -.72]], [.047, .045, .045, .044, .042], C); S.paint(K, p => p[2] < -.47 ? (p[1] > q.yb + .31 ? 1 : cl((Math.sin((p[1] - p[2]) * 50) - .3) * 3)) : 0);
  },
  polar(S) {
    const C = 0xeef3fb, q = quad(S, { c: C, leg: .24, len: .25, r: .2, lw: .072, hr: .19, hy: .66, hz: .46, nk: .75, foot: 0xdde6f4, paw: [.088, .05, .1] });
    muzzle(S, q, { c: 0xffffff, w: .46, l: .62, h: .34, nw: .22 }); roundEar(S, q, { c: C, in: 0xc3cfe4, r: .26, x: .72, y: .86 }); eyes(S, .07, q.hy + .035, q.hz + .16, .028, .34);
    tail(S, [[0, q.yb + .06, -.44], [0, q.yb + .07, -.49]], [.05, .045], C);
    S.tube('neck', [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = i / 8 * 2 * Math.PI; return [Math.sin(a) * .168, q.yb + .13 - Math.cos(a) * .055, .3 + Math.cos(a) * .14]; }), Array(9).fill(.032), 0x3a86e0).tube('chest', [[.08, q.yb + .06, .43], [.11, q.yb - .07, .45]], [.034, .042], 0x3a86e0);
  },
  panda(S) {
    const W = 0xf7f7f4, K = 0x25232b, q = quad(S, { c: W, leg: .22, len: .19, r: .185, lw: .068, hr: .23, hw: 1.14, hh: .94, hy: .66, hz: .34, sock: K, foot: K, paw: [.082, .05, .09] });
    const e = v => Math.max(0, Math.min(1, .5 + v / .024)); S.paint(K, p => e(.19 + .03 * Math.sin(p[2] * 14 + 4) - p[1]) * e(-.1 - p[2])).paint(K, p => e(.085 - Math.abs(p[2] - .165 + .02 * Math.sin(p[1] * 9)) ));
    muzzle(S, q, { c: W, w: .4, l: .32, h: .28, nw: .15 }); roundEar(S, q, { c: K, r: .34, x: .78, y: .84 }); S.sides(s => S.pEll(K, [s * .1, q.hy + .005, q.hz + .19], [.062, .078, .1], { rot: [0, 0, -s * .5] }));
    eyes(S, .09, q.hy + .018, q.hz + .205, .032, .36); tail(S, [[0, q.yb + .03, -.36], [0, q.yb + .04, -.4]], [.05, .045], W); prop(S, 'bamboo', q);
  },
  elephant(S) {
    S.o.cell = .022;
    const C = 0x5f8fd0, D = 0x4a74b4, P = 0xf5a3b5, q = quad(S, { toes: 0, c: C, leg: .27, len: .21, r: .215, lw: .08, hr: .22, hy: .74, hz: .37, hw: 1.02, mid: .98, nk: .7, paw: [.092, .045, .095] });
    S.paint(0xf4ead6, p => p[1] < .045 && p[2] - Math.round((p[2] - .215) / .43) * .43 - .215 > .055 ? 1 : 0);
    S.sides((s, l) => { const b = [s * .19, q.hy + .04, q.hz - .06], c = [s * .335, q.hy + .0, q.hz - .09]; S.bone('ear' + l, 'head', b).ell('ear' + l, c, [.172, .192, .05], C, { rot: [0, s * .45, 0], k: .03 }); S.pEll(P, add(c, [0, -.005, .045]), [.118, .138, .055], { rot: [0, s * .45, 0] }); });
    chain(S, 'trunk', 'head', [[0, q.hy - .04, q.hz + .18], [0, q.hy - .13, q.hz + .27], [0, q.hy - .25, q.hz + .31], [0, q.hy - .36, q.hz + .33], [0, q.hy - .43, q.hz + .39]]);
    const T = [[0, q.hy - .04, q.hz + .16], [0, q.hy - .13, q.hz + .27], [0, q.hy - .25, q.hz + .31], [0, q.hy - .36, q.hz + .33], [0, q.hy - .43, q.hz + .39], [0, q.hy - .42, q.hz + .45]], r = [.092, .073, .06, .052, .046, .044]; for (let i = 0; i < 5; i++) S.cap('trunk' + i, T[i], T[i + 1], r[i], r[i + 1], C, { k: i ? .01 : .05 });
    S.paint(D, p => p[2] > q.hz + .23 && p[1] < q.hy - .09 && Math.sin(p[1] * 120) > .72 ? .6 : 0);
    S.sides(s => S.tube('head', [[s * .085, q.hy - .1, q.hz + .16], [s * .1, q.hy - .16, q.hz + .25], [s * .1, q.hy - .165, q.hz + .33]], [.026, .02, .006], 0xfff4dc)); eyes(S, .112, q.hy + .03, q.hz + .175, .034, .5);
    S.sides(s => S.pEll(P, [s * .15, q.hy - .055, q.hz + .15], [.035, .025, .06])); tail(S, [[0, q.yb + .08, -.42], [0, q.yb - .02, -.46], [0, q.yb - .13, -.46]], [.022, .017, .015], C); S.ell('tail1', [0, q.yb - .15, -.46], [.03, .045, .03], 0x3b4e78, { k: .01 });
  },
  giraffe(S) { // пятна — ячейки Вороного с кремовой сеткой
    S.o.cell = .0165; const C = 0xf7dc9a, Sp = 0xb4631f, H = .5, yb = .62, L = .15, R = .125, hy = 1.24, hz = .4, hr = .115;
    S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, yb, -L]).bone('spine', 'hips', [0, yb, -.03]).bone('chest', 'spine', [0, yb + .02, L * .7]); chain(S, 'neck', 'chest', [[0, yb + .09, .17], [0, yb + .25, .22], [0, yb + .4, .27]]); S.bone('head', 'neck2', [0, hy - .06, hz - .06]);
    S.ell('hips', [0, yb, -L], [R * .92, R, R * 1.05], C, { k: .08 }).ell('spine', [0, yb, 0], [R * .9, R * .92, L], C, { k: .08 }).ell('chest', [0, yb + .02, L * .9], [R, R * 1.12, R], C, { k: .08 });
    const N = [[0, yb + .06, .15], [0, yb + .25, .22], [0, yb + .4, .27], [0, hy - .04, hz - .07]]; ['neck0', 'neck1', 'neck2'].forEach((b, i) => S.cap(b, N[i], N[i + 1], [.095, .07, .06][i], [.07, .06, .058][i], C, { k: .04 }));
    S.ell('head', [0, hy, hz], [hr, hr * .95, hr * 1.1], C, { k: .04 }).ell('head', [0, hy - .045, hz + .13], [.07, .062, .09], 0xfff1cf, { k: .05 });
    S.sides((s, l) => { leg(S, 'F' + l, 'chest', [s * .075, yb - .02, .15], [s * .08, .3, .145], [s * .08, .04, .155], [.058, .038, .032], C, { foot: 0x5b3418, paw: [.044, .04, .05] }); leg(S, 'B' + l, 'hips', [s * .075, yb - .02, -.17], [s * .082, .32, -.14], [s * .082, .04, -.175], [.07, .04, .032], C, { foot: 0x5b3418, paw: [.044, .04, .05] });
      const b = [s * .1, hy + .05, hz - .03]; S.bone('ear' + l, 'head', b).ell('ear' + l, add(b, [s * .075, .005, 0]), [.08, .034, .02], C, { rot: [0, 0, s * .15], k: .02 }); S.pEll(0xf3b295, add(b, [s * .08, .005, .018]), [.05, .018, .02]);
      S.tube('head', [[s * .045, hy + .08, hz - .03], [s * .05, hy + .2, hz - .05]], [.018, .014], Sp).ball('head', [s * .05, hy + .21, hz - .052], .027, 0x5b3418); });
    S.paint(Sp, p => { if (p[1] < .2 || p[2] > hz - .02 && p[1] > hy - .13 || Math.abs(p[0]) > .125) return 0; const s = p[1] < .46 ? .1 : p[1] > .8 ? .125 : .165, [a, b] = voro([p[0] * .8 + 3, p[1] * .85, p[2] + 5], s); return Math.max(0, Math.min(1, (b - a - .1) * 7)); });
    S.paint(C, p => p[1] < yb - .09 && Math.abs(p[0]) < .05 ? 1 : 0); eyes(S, .078, hy + .02, hz + .075, .03, .7); S.sides(s => S.ball('head', [s * .025, hy - .03, hz + .215], .009, 0x6b4424)); smile(S, 'head', hy - .07, hz + .208, .04);
    for (let i = 0; i < 9; i++) { const t = i / 8, b = i < 3 ? 'neck0' : i < 6 ? 'neck1' : 'neck2'; S.ell(b, [0, yb + .16 + t * .42, .09 + t * .18], [.014, .045, .035], 0x8a4517, { k: .012 }); }
    tail(S, [[0, yb + .05, -.27], [0, yb - .06, -.32], [0, yb - .18, -.33]], [.018, .014, .012], C); S.ell('tail1', [0, yb - .21, -.33], [.026, .05, .026], 0x5b3418, { k: .01 });
  },
  goat(S) {
    const C = 0xfbf6ec, D = 0xd9c7a8, HN = 0x8b7158, RD = 0xd8232f, q = quad(S, { toes: 0, c: C, leg: .3, len: .19, r: .15, lw: .04, hr: .165, hw: .98, hy: .74, hz: .37, foot: 0x5a4a3e, paw: [.05, .042, .056] });
    muzzle(S, q, { c: 0xfffdf8, w: .52, l: .66, h: .4, nose: 0xe99a98, nw: .18 });
    S.sides((s, l) => { const b = [s * .14, q.hy + .05, q.hz - .03]; S.bone('ear' + l, 'head', b).ell('ear' + l, add(b, [s * .085, -.035, 0]), [.1, .04, .024], C, { rot: [0, 0, -s * .4], k: .025 }); S.pEll(0xf3b3ae, add(b, [s * .09, -.035, .022]), [.065, .024, .022], { rot: [0, 0, -s * .4] });
      const h = [0, 1, 2, 3, 4, 5].map(i => { const a = i / 5 * 1.7; return [s * (.062 + i * .013), q.hy + .12 + Math.sin(a) * .17, q.hz - .02 - (1 - Math.cos(a)) * .16]; }); S.tube('head', h, [.034, .031, .027, .022, .015, .005], [HN, 0x9c8268, HN, 0x9c8268, HN, 0x6b543f]); });
    S.ell('head', [0, q.hy + .15, q.hz + .04], [.05, .045, .05], C, { k: .03 }); S.bone('beard', 'head', [0, q.hy - .12, q.hz + .15]); S.cap('beard', [0, q.hy - .11, q.hz + .15], [0, q.hy - .24, q.hz + .17], .042, .012, D, { k: .03 });
    eyes(S, .078, q.hy + .035, q.hz + .135, .031, .42); tail(S, [[0, q.yb + .1, -.32], [0, q.yb + .19, -.36]], [.038, .02], C);
    // шарф, бубенчик, колпак
    S.tube('neck', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => { const a = i / 10 * 2 * Math.PI; return [Math.sin(a) * .132, q.yb + .13 - Math.cos(a) * .045, .235 + Math.cos(a) * .125]; }), Array(11).fill(.036), RD).tube('chest', [[.07, q.yb + .06, .35], [.1, q.yb - .08, .36], [.105, q.yb - .11, .36]], [.034, .042, .042], [RD, RD, WH]).ball('neck', [0, q.yb + .035, .385], .032, 0xffc93d, { gloss: 1 });
    S.tube('head', [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = i / 8 * 2 * Math.PI; return [Math.sin(a) * .07, q.hy + .175, q.hz + .0 + Math.cos(a) * .07]; }), Array(9).fill(.024), WH).tube('head', [[0, q.hy + .17, q.hz], [.01, q.hy + .27, q.hz - .01], [.045, q.hy + .34, q.hz - .02], [.09, q.hy + .345, q.hz - .02]], [.074, .052, .032, .016], RD).ball('head', [.105, q.hy + .335, q.hz - .02], .032, WH);
  },
  bunny(S) { // вытянутое тело, крупные задние лапы, длинные гибкие уши
    const C = 0xd9a878, W = 0xfff3e2, P = 0xf5a7ae, hy = .5, hz = .24, hr = .16;
    S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, .19, -.13]).bone('spine', 'hips', [0, .22, -.04]).bone('chest', 'spine', [0, .27, .09]).bone('neck', 'chest', [0, .34, .14]).bone('head', 'neck', [0, .43, .19]);
    S.ell('hips', [0, .2, -.13], [.145, .155, .165], C, { k: .08 }).ell('spine', [0, .235, -.02], [.125, .135, .15], C, { k: .09 }).ell('chest', [0, .27, .09], [.108, .13, .11], C, { k: .08 }).cap('neck', [0, .32, .13], [0, .43, .19], .085, .09, C, { k: .06 });
    S.ell('head', [0, hy, hz], [hr, hr * .95, hr * 1.02], C, { k: .04 }).ell('head', [0, hy - .055, hz + .13], [.075, .055, .06], W, { k: .03 }); S.sides(s => S.ell('head', [s * .075, hy - .055, hz + .085], [.06, .055, .06], W, { k: .03 }));
    S.sides((s, l) => { leg(S, 'F' + l, 'chest', [s * .065, .22, .13], [s * .07, .12, .125], [s * .07, .03, .15], [.045, .034, .03], C, { toes: 1, foot: W }); S.ell('hips', [s * .115, .16, -.13], [.062, .115, .125], C, { k: .05 }); leg(S, 'B' + l, 'hips', [s * .12, .17, -.14], [s * .13, .1, -.05], [s * .13, .035, -.13], [.07, .05, .036], C, { toes: 1, foot: W, paw: [.046, .034, .105] });
      const a = [s * .058, hy + .12, hz - .03], b = [s * .085, hy + .27, hz - .07], c = [s * .115, hy + .43, hz - .09]; S.bone('ear' + l, 'head', a).bone('ear' + l + '1', 'ear' + l, b); S.ell('ear' + l, mul(add(a, b), .5), [.046, .1, .026], C, { rot: [-.2, 0, -s * .17], k: .04 }).ell('ear' + l + '1', mul(add(b, c), .5), [.048, .11, .024], C, { rot: [-.12, 0, -s * .18], k: .05 }); S.paint(P, (p, n) => p[1] > hy + .17 && p[1] < hy + .4 && n[2] > .35 && Math.abs(p[0] - s * (.06 + (p[1] - hy - .12) * .18)) < .024 ? 1 : 0); });
    S.pEll(W, [0, .19, .15], [.075, .13, .1]); S.ball('head', [0, hy - .025, hz + .188], [.022, .016, .014], 0xe8788a, { gloss: 1 }); smile(S, 'head', hy - .055, hz + .192, .036); S.tube('head', [[-.011, hy - .085, hz + .178], [-.011, hy - .113, hz + .172]], [.011, .011], WH).tube('head', [[.011, hy - .085, hz + .178], [.011, hy - .113, hz + .172]], [.011, .011], WH);
    eyes(S, .092, hy + .025, hz + .118, .036, .62); S.bone('tail0', 'hips', [0, .25, -.28]).ell('tail0', [0, .255, -.3], [.066, .066, .06], WH, { k: .02 }); prop(S, 'carrot', { hy, hz, hr });
  },
  // ---------- прямоходящие ----------
  monkey(S) {
    const C = 0x8a5230, F = 0xf6d1a4, hy = .72, hz = .05, hr = .17;
    up(S, { c: C, belly: F, H: .2, r: .115, top: .5, hy, hz, hr, lw: .042, arm: .24, aw: .036, hand: F, foot: F, footL: .075, bz: .0 });
    S.ell('head', [0, hy - .055, hz + .1], [.115, .08, .085], F, { k: .035 }); S.sides((s, l) => { S.pEll(F, [s * .055, hy + .035, hz + .15], [.066, .07, .07]); const c = [s * .185, hy, hz - .01]; S.bone('ear' + l, 'head', c).ell('ear' + l, c, [.062, .068, .03], C, { k: .025 }); S.pEll(F, add(c, [0, 0, .025]), [.038, .045, .025]); });
    S.ell('head', [0, hy + .15, hz + .02], [.05, .035, .05], C, { k: .05 }); eyes(S, .058, hy + .03, hz + .152, .032, .24); S.sides(s => S.ball('head', [s * .014, hy - .035, hz + .186], .007, 0x6b3a22)); smile(S, 'head', hy - .075, hz + .18, .055);
    tail(S, [[0, .25, -.1], [0, .22, -.2], [0, .27, -.3], [0, .38, -.34], [0, .48, -.3], [0, .5, -.22], [0, .44, -.19]], [.026, .024, .023, .022, .021, .02, .018], C); prop(S, 'banana', { hy, hz, hr });
  },
  koala(S) {
    const C = 0x8f9bb0, W = 0xf3f3f6, K = 0x2a2830, hy = .57, hz = .05, hr = .205;
    up(S, { c: C, belly: W, H: .11, r: .16, top: .36, hy, hz, hr, hw: 1.14, hh: .93, lw: .06, arm: .19, aw: .05, foot: 0x7a869c, hand: 0x7a869c, footL: .075 });
    S.sides((s, l) => { const c = [s * .245, hy + .11, hz - .03]; S.bone('ear' + l, 'head', [s * .17, hy + .08, hz - .03]).ell('ear' + l, c, [.115, .11, .056], C, { k: .03 }); for (let i = 0; i < 9; i++) { const a = -.75 + i * .33; S.ell('ear' + l, [c[0] + s * Math.cos(a) * .095, c[1] + Math.sin(a) * .09, c[2] + .012], [.034, .034, .036], W, { k: .03 }); } S.pEll(0xfbe9ec, add(c, [s * .01, -.005, .05]), [.075, .072, .035]); S.pEll(W, [s * .1, hy - .12, hz + .15], [.075, .05, .09]); });
    S.ell('head', [0, hy - .025, hz + .2], [.046, .072, .04], K, { k: .012 }); S.ball('head', [-.014, hy + .015, hz + .235], [.012, .017, .008], 0x8a8894, { gloss: 1, seg: 8, rings: 6 }); smile(S, 'head', hy - .11, hz + .185, .05); eyes(S, .1, hy + .02, hz + .165, .032, .42);
    S.bone('tail0', 'hips', [0, .16, -.15]).ell('tail0', [0, .16, -.15], [.04, .04, .035], C, { k: .03 }); prop(S, 'leaf', { hy, hz, hr });
  },
  squirrel(S) { // столбиком на задних лапах; бегает на четырёх
    const C = 0xd2662a, D = 0xa8481a, W = 0xfff0da, hy = .57, hz = .1, hr = .135;
    S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, .14, -.05]).bone('spine', 'hips', [0, .21, -.045]).bone('chest', 'spine', [0, .33, -.01]).bone('neck', 'chest', [0, .42, .03]).bone('head', 'neck', [0, .5, .06]);
    S.ell('hips', [0, .15, -.05], [.12, .125, .125], C, { k: .07 }).ell('spine', [0, .25, -.03], [.1, .12, .1], C, { k: .08 }).ell('chest', [0, .35, .0], [.082, .1, .082], C, { k: .07 }).cap('neck', [0, .4, .025], [0, .5, .065], .062, .07, C, { k: .05 });
    S.ell('head', [0, hy, hz], [hr, hr * .93, hr * 1.05], C, { k: .04 }).ell('head', [0, hy - .045, hz + .115], [.056, .045, .055], W, { k: .03 }); S.sides(s => S.ell('head', [s * .065, hy - .045, hz + .06], [.055, .05, .055], W, { k: .03 }));
    S.sides((s, l) => { leg(S, 'F' + l, 'chest', [s * .068, .37, .02], [s * .092, .28, .055], [s * .05, .27, .14], [.034, .027, .023], C, { foot: D, paw: [.028, .024, .03] }); S.ell('hips', [s * .095, .125, -.03], [.058, .1, .105], C, { k: .045 }); leg(S, 'B' + l, 'hips', [s * .1, .13, -.05], [s * .115, .09, .04], [s * .11, .03, -.03], [.055, .042, .032], C, { foot: D, paw: [.04, .028, .09] });
      const b = [s * .075, hy + .09, hz - .03]; S.bone('ear' + l, 'head', b).cap('ear' + l, b, add(b, [s * .025, .09, -.01]), .034, .014, C, { k: .02 }).cap('ear' + l, add(b, [s * .025, .08, -.01]), add(b, [s * .036, .16, -.02]), .014, .003, D, { k: .012 }); S.pEll(0xf6c39c, add(b, [s * .01, .035, .03]), [.016, .035, .02]); });
    S.pEll(W, [0, .28, .1], [.062, .17, .09]); eyes(S, .078, hy + .02, hz + .1, .034, .6); S.ball('head', [0, hy - .02, hz + .17], [.019, .014, .013], DK, { gloss: 1 }); smile(S, 'head', hy - .05, hz + .172, .03);
    S.tube('head', [[0, hy - .07, hz + .165], [0, hy - .095, hz + .16]], [.013, .012], WH);
    // хвост — толстая пушистая «S» над спиной
    tail(S, [[0, .13, -.17], [0, .19, -.28], [0, .33, -.34], [0, .47, -.33], [0, .59, -.29], [0, .69, -.31], [0, .72, -.38]], [.045, .085, .108, .112, .1, .078, .045], C); S.paint(0xf0934f, (p, n) => p[2] < -.2 && p[1] > .2 && n[2] < -.55 && Math.abs(p[0]) < .055 ? .8 : 0); prop(S, 'acorn', { hy, hz, hr });
  },
  penguin(S) {
    const C = 0x2c3a5c, W = 0xffffff, O = 0xff9a2b, hy = .62, hz = .03, hr = .165; bird(S, { c: C, by: .28, r: [.185, .235, .17], hy, hz, hr, wing: 'flip', wc: C, foot: O, legH: .07, lx: .085, nk: .12, footR: [.062, .024, .085] });
    S.pEll(W, [0, .27, .13], [.135, .2, .12]).sides(s => S.pEll(W, [s * .06, hy - .02, hz + .14], [.08, .092, .1])); S.pEll(0xffd34f, [0, .47, .13], [.09, .035, .1]);
    S.bone('jaw', 'head', [0, hy - .04, hz + .14]); S.tube('head', [[0, hy - .02, hz + .13], [0, hy - .03, hz + .19], [0, hy - .042, hz + .245]], [.046, .034, .006], O).tube('jaw', [[0, hy - .045, hz + .13], [0, hy - .055, hz + .21]], [.032, .006], 0xe57a12); eyes(S, .066, hy + .02, hz + .145, .03, .36); S.sides(s => S.pEll(0xffb3b8, [s * .105, hy - .05, hz + .12], [.03, .02, .06]));
    S.bone('tail0', 'hips', [0, .1, -.15]).cap('tail0', [0, .12, -.14], [0, .05, -.23], .05, .015, C, { k: .03 });
  },
  chick(S) {
    const C = 0xffd23f, O = 0xff8f2a, hy = .42, hz = .05, hr = .155; bird(S, { c: C, by: .2, r: [.155, .145, .16], hy, hz, hr, wing: 'mini', wc: 0xf7b92a, foot: O, legH: .08, lx: .06, nk: .12, footR: [.045, .016, .06], stick: .015 });
    S.pEll(0xffefad, [0, .18, .13], [.1, .1, .09]); S.bone('jaw', 'head', [0, hy - .03, hz + .13]); S.tube('head', [[0, hy - .012, hz + .13], [0, hy - .022, hz + .205]], [.038, .006], O).tube('jaw', [[0, hy - .035, hz + .125], [0, hy - .042, hz + .18]], [.026, .005], 0xe06f14); eyes(S, .075, hy + .025, hz + .122, .032, .52); S.sides(s => S.pEll(0xffab6b, [s * .11, hy - .035, hz + .1], [.026, .018, .06]));
    S.bone('crest0', 'head', [0, hy + .14, hz]); [[-.02, .06, -.02], [.0, .085, 0], [.022, .06, .02]].forEach(d => S.cap('crest0', [0, hy + .13, hz], add([0, hy + .14, hz], d), .018, .006, C, { k: .015 })); S.bone('tail0', 'hips', [0, .23, -.13]).cap('tail0', [0, .22, -.12], [0, .3, -.21], .05, .012, 0xf7b92a, { k: .04 });
  },
  owl(S) { // круглая голова сидит прямо на плечах и крутится на 360°
    const C = 0xa8703f, D = 0x7b4d28, W = 0xfff0d6, O = 0xffa22e, hy = .56, hz = .02, hr = .2; bird(S, { c: C, by: .27, r: [.19, .23, .17], hy, hz, hr, wing: 'big', wc: D, foot: O, legH: .07, lx: .075, headGroup: 1, hw: 1.08, hh: .9, footR: [.05, .022, .06], neckR: .165 });
    S.sides((s, l) => { S.pEll(W, [s * .088, hy + .005, hz + .17], [.1, .105, .1]); const b = [s * .12, hy + .13, hz + .01]; S.bone('ear' + l, 'head', b).cap('ear' + l, b, add(b, [s * .065, .11, -.01]), .045, .008, D, { k: .04 }); });
    eyes(S, .085, hy + .012, hz + .165, .05, .26, { iris: 0xffc531 }); S.tube('head', [[0, hy - .025, hz + .19], [0, hy - .055, hz + .222], [0, hy - .085, hz + .212]], [.026, .02, .004], O); S.bone('tail0', 'hips', [0, .14, -.13]).cap('tail0', [0, .15, -.12], [0, .06, -.23], .06, .035, D, { k: .04 });
    const bi = S.groups[0]; S.paints[0].push({ c: [.87, .73, .5], fn: p => { const v = Math.hypot(p[0] / .13, (p[1] - .25) / .18); return p[2] > .05 && v < 1 ? 1 : 0; } }, { c: [.2, .08, .025], fn: p => { if (p[2] < .05 || Math.hypot(p[0] / .115, (p[1] - .25) / .15) > 1) return 0; const r = Math.round(p[1] / .055), x = p[0] + (r & 1 ? .027 : 0), u = x / .054 - Math.round(x / .054), v = p[1] / .055 - r; return Math.abs(v + .3 - u * u * 2.2) < .16 ? .85 : 0; } });
  },
  parrot(S) { // тело, шея и хвост — одна линия; крылья прижаты к бокам
    const C = 0xe5322d, Y = 0xffcf2e, Bl = 0x2470e0, G = 0x2fb457, W = 0xfffaf0, K = 0x2b2a33, hy = .64, hz = .07, hr = .135;
    bird(S, { c: C, by: .34, r: [.13, .19, .125], hy, hz, hr, wing: 'para', wc: C, foot: 0x55525f, legH: .1, lx: .055, nk: .105, tilt: -.28, footR: [.036, .018, .055], stick: .02, neckR: .1 });
    S.sides(s => S.pEll(W, [s * .115, hy + .005, hz + .07], [.06, .062, .06])); S.bone('jaw', 'head', [0, hy - .04, hz + .1]);
    S.tube('head', [[0, hy + .012, hz + .1], [0, hy + .01, hz + .15], [0, hy - .018, hz + .185], [0, hy - .068, hz + .186]], [.05, .046, .032, .005], [0xfff0c9, 0xffe2a0, 0xf6b94a, K], { seg: 12 }).tube('jaw', [[0, hy - .035, hz + .1], [0, hy - .055, hz + .155]], [.036, .014], K);
    eyes(S, .108, hy + .022, hz + .083, .027, .85, { iris: 0xfff1b0 }); chain(S, 'crest', 'head', [[0, hy + .11, hz - .02]]); [[0, .09, -.03], [0, .07, -.08], [0, .03, -.11]].forEach((d, i) => S.cap('crest0', [0, hy + .1, hz - .02 - i * .025], add([0, hy + .11, hz - .02 - i * .025], d), .024, .008, [C, 0xff7a2e, Y][i], { k: .015 }));
    chain(S, 'tail', 'hips', [[0, .2, -.13], [0, .12, -.25], [0, .055, -.37]]); S.cap('tail0', [0, .23, -.09], [0, .12, -.25], .085, .05, C, { k: .05 }).cap('tail1', [0, .12, -.25], [0, .055, -.37], .05, .036, Bl, { k: .03 }).cap('tail2', [0, .055, -.37], [0, .035, -.47], .036, .016, Y, { k: .03 }); S.pEll(0xff6a4d, [0, .36, .15], [.08, .14, .08]);
  },
  // ---------- низкие и особые ----------
  lizard(S) { // геккончик: круглая голова, глаза-бусины, хвост крючком
    S.o.cell = .0165; const C = 0x35c48d, D = 0x1f9a6a, Y = 0xd8f48a, O = 0xff9438, y = .125;
    S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, y, -.15]).bone('spine', 'hips', [0, y + .01, -.03]).bone('chest', 'spine', [0, y + .015, .09]).bone('neck', 'chest', [0, y + .03, .16]).bone('head', 'neck', [0, y + .05, .21]);
    S.ell('hips', [0, y, -.15], [.075, .062, .09], C, { k: .06 }).ell('spine', [0, y, -.03], [.09, .068, .12], C, { k: .07 }).ell('chest', [0, y + .01, .09], [.08, .07, .085], C, { k: .06 }).cap('neck', [0, y + .02, .14], [0, y + .05, .22], .06, .062, C, { k: .05 });
    S.ell('head', [0, y + .07, .29], [.118, .083, .118], C, { k: .04 }).ell('head', [0, y + .05, .37], [.088, .058, .07], C, { k: .05 }).sides(s => S.ell('head', [s * .083, y + .125, .29], [.052, .05, .052], C, { k: .025 }));
    eyes(S, .1, y + .132, .312, .04, .75, { white: 0xfff6c9 }); smile(S, 'head', y + .045, .442, .066, 0x14684a, .006); S.sides(s => S.ball('head', [s * .02, y + .075, .433], .006, 0x14684a)); S.bone('jaw', 'head', [0, y + .03, .4]); S.ball('jaw', [0, y + .03, .4], [.016, .007, .03], 0xf06a80);
    S.sides((s, l) => { for (const [n, b, z, dz] of [['F', 'chest', .11, .035], ['B', 'hips', -.15, -.02]]) { leg(S, n + l, b, [s * .055, y, z], [s * .145, y - .005, z + dz], [s * .165, .02, z + dz + .03], [.036, .027, .022], C, { paw: 0 }); for (let i = -1; i < 2; i++) { const f = [s * .165 + s * .028 * (1 - Math.abs(i) * .35), .013, z + dz + .035 + i * .032]; S.cap(n + l + '2', [s * .165, .02, z + dz + .03], f, .017, .017, C, { k: .012 }).ell(n + l + '2', f, [.018, .013, .018], Y, { k: .008 }); } } });
    S.paint(Y, (p, n) => n[1] < -.35 && p[1] < y + .06 ? 1 : 0); const dots = [[0, .16], [.038, .1], [-.038, .08], [0, .03], [.045, -.03], [-.045, -.05], [0, -.1], [.03, -.16], [-.03, -.18], [.045, .27], [-.045, .25], [0, .32]]; S.paint(O, (p, n) => n[1] > .25 && p[1] > y && dots.some(([x, z]) => Math.hypot(p[0] - x, p[2] - z) < .0165) ? 1 : 0);
    tail(S, [[0, y, -.22], [0, y - .02, -.31], [0, y - .035, -.4], [0, y - .04, -.48], [0, y - .035, -.555], [0, y - .03, -.62], [0, y - .025, -.67]], [.058, .05, .042, .034, .027, .021, .014], C); S.paint(O, (p) => p[2] < -.27 && Math.sin(p[2] * 74) > .55 ? 1 : 0);
  },
  crocodile(S) {
    S.o.cell = .018; const C = 0x5fae3c, D = 0x3b7d26, Y = 0xf3eda0, y = .17;
    S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, y, -.17]).bone('spine', 'hips', [0, y + .01, -.03]).bone('chest', 'spine', [0, y + .01, .12]).bone('neck', 'chest', [0, y + .03, .2]).bone('head', 'neck', [0, y + .06, .26]).bone('jaw', 'head', [0, y + .035, .3]);
    S.ell('hips', [0, y, -.17], [.115, .095, .13], C, { k: .08 }).ell('spine', [0, y, -.02], [.135, .105, .16], C, { k: .08 }).ell('chest', [0, y + .005, .12], [.118, .1, .12], C, { k: .08 }).cap('neck', [0, y + .02, .18], [0, y + .06, .27], .088, .09, C, { k: .06 });
    S.ell('head', [0, y + .085, .32], [.108, .082, .11], C, { k: .05 }).cap('head', [0, y + .064, .38], [0, y + .054, .54], .066, .05, C, { k: .05 }).sides(s => { S.ell('head', [s * .066, y + .165, .32], [.052, .05, .055], C, { k: .025 }).ell('head', [s * .026, y + .096, .555], [.019, .014, .02], C, { k: .015 }); S.ell('head', [s * .03, y + .054, .545], [.036, .036, .042], C, { k: .03 }); });
    S.group(); S.cap('jaw', [0, y + .008, .29], [0, y + .004, .54], .07, .05, Y, { k: .02 }); S.paint(C, (p, n) => p[1] < y - .02 && n[1] < -.2 ? 0 : 0); S.paint(0xe0637a, (p, n) => n[1] > .75 ? 1 : 0);
    S.group(.03); S.sides(s => { for (let i = 0; i < 5; i++) { const z = .4 + i * .043; S.tube('head', [[s * (.066 - i * .004), y + .035, z], [s * (.07 - i * .004), y - .004, z]], [.013, .002], WH, { seg: 6 }); if (i < 4) S.tube('jaw', [[s * .058, y + .03, z + .02], [s * .06, y + .062, z + .02]], [.011, .002], WH, { seg: 6 }); } });
    eyes(S, .076, y + .178, .352, .034, .5, { white: 0xfdf7b8 });
    S.sides((s, l) => { for (const [n, b, z, dz] of [['F', 'chest', .13, .03], ['B', 'hips', -.17, -.015]]) { S.ell(b, [s * .085, y - .005, z], [.055, .055, .06], C, { k: .04 }); leg(S, n + l, b, [s * .08, y, z], [s * .17, y - .03, z + dz], [s * .175, .035, z + dz + .02], [.05, .042, .036], C, { paw: [.05, .026, .062], foot: D }); } });
    S.paint(Y, (p, n) => n[1] < -.45 && p[1] > .06 && Math.abs(p[0]) < .11 ? 1 : 0); const T = [[0, y, -.27], [0, y - .015, -.37], [0, y - .035, -.46], [0, y - .055, -.55], [0, y - .07, -.63], [0, y - .08, -.7]]; tail(S, T, [.092, .08, .066, .052, .038, .02], C);
    const sp = (b, z, h, yy) => S.sides(s => S.cap(b, [s * .04, yy, z], [s * .046, yy + h, z - .012], .022, .006, D, { k: .014 })); [['chest', .15], ['chest', .08], ['spine', .01], ['spine', -.06], ['hips', -.13], ['hips', -.2]].forEach(([b, z]) => sp(b, z, .04, y + .083)); T.slice(0, 4).forEach((t, i) => S.cap('tail' + i, [0, t[1] + .07 - i * .012, t[2] - .04], [0, t[1] + .115 - i * .012, t[2] - .06], .024, .006, D, { k: .014 }));
  },
  snake(S) { // прямая в покое; кольца и волну делает скелет
    S.o.cell = .0165; const C = 0x57c04a, Y = 0xf7ec9c, D = 0x2f8f3a, n = 9, st = .085, y = .065;
    S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, y, 0]); const f = [], b = []; for (let i = 0; i <= 7; i++) f.push([0, y, i * .07]); for (let i = 0; i <= n; i++) b.push([0, y, -i * st]);
    chain(S, 'fr', 'hips', f.slice(0, 7)); chain(S, 'tail', 'hips', b.slice(0, n)); S.bone('head', 'fr6', [0, y, .49]);
    const rr = i => .066 - Math.max(0, i - 2) * .0072; for (let i = 0; i < 7; i++) S.cap('fr' + i, f[i], f[i + 1], [.067, .066, .064, .061, .057, .053, .05][i], [.066, .064, .061, .057, .053, .05, .05][i], C, { k: .02 }); for (let i = 0; i < n; i++) S.cap('tail' + i, b[i], b[i + 1], rr(i), rr(i + 1), C, { k: .02 });
    S.ell('head', [0, y + .012, .56], [.088, .064, .098], C, { k: .035 }).ell('head', [0, y + .0, .615], [.066, .046, .06], C, { k: .03 }); S.paint(Y, (p, nn) => nn[1] < -.42 ? 1 : 0).paint(D, (p, nn) => { const u = ((p[2] + 9) / .11) % 1 - .5; return nn[1] > .1 && Math.abs(p[0]) + Math.abs(u) * .085 < .036 && p[2] < .46 ? 1 : 0; });
    S.sides(s => S.pEll(0xffa9a0, [s * .072, y - .002, .6], [.022, .014, .03])); eyes(S, .062, y + .046, .596, .029, .62, {}); smile(S, 'head', y - .008, .673, .05, 0x2c6e2c, .005); S.bone('tongue', 'head', [0, y - .014, .65]).tube('tongue', [[0, y - .014, .65], [0, y - .014, .73]], [.007, .006], 0xe93e56, { seg: 5 }).sides(s => S.tube('tongue', [[0, y - .014, .725], [s * .018, y - .01, .76]], [.0055, .002], 0xe93e56, { seg: 5 }));
  },
  spider(S) { // круглый пушистик: крупная голова, спокойный взгляд, тонкие лапки в носочках
    S.o.cell = .0165; const C = 0x8468e0, D = 0x5f45bd, L = 0xffe3f3, Pk = 0xff9ac0, y = .15;
    S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, y, 0]).bone('spine', 'hips', [0, y, 0]).bone('chest', 'spine', [0, y, .02]).bone('tail0', 'chest', [0, y + .02, -.07]).bone('head', 'chest', [0, y + .02, .06]);
    S.ell('tail0', [0, y + .055, -.17], [.135, .125, .14], C, { k: .03 }).ell('chest', [0, y - .005, -.01], [.075, .06, .08], C, { k: .04 }).ell('head', [0, y + .055, .11], [.135, .122, .112], C, { k: .04 });
    S.sides(s => S.cap('head', [s * .022, y + .165, .1], [s * .04, y + .205, .085], .02, .006, C, { k: .02 })); // хохолок
    S.paint(D, p => p[2] < -.11 && p[1] > y && Math.sin((p[2] - .02) * 62) > .55 ? .85 : 0); S.pEll(L, [0, y + .01, .2], [.088, .055, .07]);
    eyes(S, .056, y + .068, .211, .031, .24); S.sides((s, l) => { S.ball('eye' + l, [s * .1, y + .108, .177], .0125, DK, { gloss: 1 }).ball('eye' + l, [s * .098, y + .113, .188], .0042, WH, { gloss: 1, seg: 6, rings: 4 }); S.pEll(Pk, [s * .098, y + .02, .18], [.022, .014, .04]); }); smile(S, 'head', y + .028, .222, .032, 0x3a2350, .005);
    S.sides((s, l) => [[.075, .8], [.03, .27], [-.015, -.27], [-.06, -.78]].forEach(([z, a], i) => { const d = [s * Math.cos(a), 0, Math.sin(a)], h = [s * .05, y - .01, z * .7], k = add(h, [d[0] * .125, .06, d[2] * .115]), f = add(h, [d[0] * .2, -y + .029, d[2] * .185]), n = l + i + '_'; S.bone(n + '0', 'chest', h).bone(n + '1', n + '0', k).bone(n + '2', n + '1', f); S.cap(n + '0', h, k, .025, .021, C, { k: .015 }).cap(n + '1', k, f, .021, .016, C, { k: .008 }).ell(n + '2', f, [.026, .021, .028], L, { k: .01 }); }));
  },
  dragon(S) { // дракончик: чешуя, пластины на пузе, пасть с клыками, брови, золотой гребень, хвост со стрелкой
    S.o.cell = .0155; const C = 0xd63a2c, D = 0x9c1f22, G = 0xffc545, GD = 0xd98a1e, Y = 0xffe2a0, YD = 0xe0a552, W = 0xf58a3a, CL = 0xfff1d8, q = quad(S, { c: C, belly: Y, leg: .22, len: .17, r: .15, lw: .05, hr: .2, hw: 1.06, hh: .93, foot: C, paw: [.066, .042, .078] }), { yb, hy, hz } = q;
    // верх морды и ноздри; скулы
    S.ell('head', [0, hy - .04, hz + .17], [.112, .062, .115], C, { k: .05 }); S.sides(s => { S.ell('head', [s * .046, hy - .002, hz + .255], [.031, .025, .03], C, { k: .014 }); S.ball('head', [s * .05, hy + .002, hz + .283], [.0105, .008, .006], 0x5c1216); S.ell('head', [s * .13, hy - .05, hz + .07], [.06, .05, .07], C, { k: .04 }); });
    // пятна чешуи, тёмная спина, пластины на пузе
    const belly = p => p[1] < yb + .16 && p[2] > -.2; S.paint(D, (p, n) => Math.max(0, Math.min(.62, (n[1] - .1) * .8)) * (p[2] < hz - .02 || p[1] > hy + .06 ? 1 : 0)); S.paint(D, (p, n) => { if (n[1] < -.25 || p[2] > hz + .1) return 0; const [a, b] = voro(p, .062); return b - a < .16 ? .5 * (1 - (b - a) / .16) : 0; });
    S.pEll(Y, [0, yb - .11, .05], [.095, .105, .25]).pEll(Y, [0, yb + .015, .32], [.092, .145, .085]); S.paint(YD, (p, n) => belly(p) && n[2] > .1 && Math.abs(p[0]) < .082 && p[2] > .17 && p[1] < yb + .14 && p[1] > yb - .16 ? Math.max(0, Math.sin(p[1] * 118) - .62) * 1.9 : 0);
    // глаза: янтарные, с бровями-гребнями
    eyes(S, .1, hy + .048, hz + .15, .043, .44, { white: 0xfffbe8, iris: 0xffa51f }); S.sides((s, l) => { const b = [s * .1, hy + .112, hz + .148]; S.bone('brow' + l, 'head', b); S.pEll(0xff8a74, [s * .15, hy - .04, hz + .12], [.032, .022, .06]); });
    // рога в кольцах, щёчные гребни, гребень по спине
    S.sides((s, l) => { const H = [[.085, .14, -.03], [.112, .21, -.075], [.122, .27, -.092], [.112, .325, -.075]].map(v => [s * v[0], hy + v[1], hz + v[2]]); [[.036, .029], [.029, .019], [.019, .006]].forEach((r, i) => S.cap('head', H[i], H[i + 1], r[0], r[1], G, { k: .012 })); S.paint(GD, p => p[1] > hy + .175 && p[0] * s > .06 && Math.sin((p[1] - hy) * 175) > .45 ? .8 : 0);
      const b = [s * .19, hy + .02, hz - .04]; S.bone('ear' + l, 'head', b); [[.105, .085], [.125, .015], [.1, -.045], [.055, -.08]].forEach(([x, dy]) => S.cap('ear' + l, b, add(b, [s * x, dy, -.055]), .03, .008, W, { k: .026 })); });
    [['head', hy + .185, hz + .03, .8], ['head', hy + .17, hz - .075, 1], ['neck', yb + .275, q.L - .02, 1], ['chest', yb + .175, q.L - .11, 1.15], ['spine', yb + .145, -.03, 1.15], ['hips', yb + .15, -.13, 1.05], ['hips', yb + .125, -.23, .9]].forEach(([b, y, z, k]) => S.cap(b, [0, y - .01, z], [0, y + .068 * k, z - .038 * k], .034 * k, .006, G, { k: .008 }));
    const T = [[0, yb + .0, -.27], [0, yb - .05, -.36], [0, yb - .07, -.45], [0, yb - .04, -.54], [0, yb + .03, -.61], [0, yb + .12, -.65]]; tail(S, T, [.085, .068, .054, .042, .032, .024], C); T.slice(1, 5).forEach((p, i) => S.cap('tail' + (i + 1), add(p, [0, .045 - i * .008, 0]), add(p, [0, .098 - i * .012, -.024]), .023, .005, G, { k: .008 })); S.paint(Y, (p, n) => p[2] < -.3 && n[1] < -.55 ? .9 : 0);
    const e = T[5]; S.ell('tail4', add(e, [0, .035, -.005]), [.062, .042, .02], G, { k: .01 }).cap('tail4', add(e, [0, .05, -.005]), add(e, [0, .14, -.005]), .036, .004, G, { k: .012 });
    // коготки
    S.sides((s, l) => [['F', q.L * .95 + .01], ['B', -q.L * 1.02 - .01]].forEach(([n, z]) => [-1, 0, 1].forEach(i => S.tube(n + l + '2', [[s * q.fx * 1.05 + i * .034, .026, z + .092 - Math.abs(i) * .012], [s * q.fx * 1.05 + i * .038, .008, z + .122 - Math.abs(i) * .012]], [.0135, .003], CL, { seg: 7 }))));
    // клыки, нижняя челюсть с языком
    S.sides(s => { S.tube('head', [[s * .072, hy - .075, hz + .225], [s * .076, hy - .112, hz + .238]], [.0125, .002], WH, { seg: 7 }); S.tube('head', [[s * .03, hy - .07, hz + .262], [s * .03, hy - .092, hz + .264]], [.007, .002], WH, { seg: 6 }); });
    S.bone('mouth', 'head', [0, hy - .085, hz + .27]).bone('jaw', 'head', [0, hy - .085, hz + .05]); S.group(); S.cap('jaw', [0, hy - .098, hz + .06], [0, hy - .096, hz + .2], .062, .048, C, { k: .02 }).ell('jaw', [0, hy - .096, hz + .2], [.082, .038, .064], C, { k: .03 }); S.paint(Y, (p, n) => n[1] < -.72 ? 1 : 0).paint(0x7a1520, (p, n) => n[1] > .62 ? 1 : 0); S.ball('jaw', [0, hy - .062, hz + .16], [.034, .009, .066], 0xff7f92);
    S.group(.03); S.sides((s, l) => { const b = [s * .1, hy + .112, hz + .148]; S.cap('brow' + l, add(b, [-s * .042, .01, .02]), add(b, [s * .05, .002, -.03]), .0165, .0125, D, { k: .02 }); });
    // крылья: плоская перепонка с волнистым краем + «пальцы»; лепим раскрытыми, складывает pet-anim
    S.group(.03); S.sides((s, l) => { const o = [s * .085, yb + .11, .03], n = 'W' + l, X = .16, th = .0165, B = [[-.02, -.05], [.03, .05], [.15, .2], [.2, .235], [.43, .2], [.33, .1], [.375, -.03], [.255, .0], [.215, -.12], [.13, -.045], [.04, -.1]];
      const poly = (x, y) => { let d = 9, inn = false; for (let i = 0, j = B.length - 1; i < B.length; j = i++) { const a = B[i], b = B[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1], t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))); d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t)); if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inn = !inn; } return inn ? -d : d; };
      const f = sg => p => { const x = (p[0] - o[0]) * s, y = p[1] - o[1], z = p[2] - o[2] + .1 * x, a = poly(x, y) + th, b = Math.abs(z); return Math.max((a > 0 ? Math.hypot(a, b) : b) - th, sg * (x - X)); }, bb = [[Math.min(o[0], o[0] + s * .46), o[1] - .16, o[2] - .1], [Math.max(o[0], o[0] + s * .46), o[1] + .27, o[2] + .05]];
      const at = (x, y) => [o[0] + s * x, o[1] + y, o[2] - .1 * x]; S.bone(n + '0', 'chest', o).bone(n + '1', n + '0', at(X, .19)); S.paint(0xd9552a, p => { const x = (p[0] - o[0]) * s, y = p[1] - o[1]; return Math.min(.75, Math.max(0, (.16 - Math.hypot(x - .15, y - .17)) * 4)); }).paint(0xffb765, p => { const x = (p[0] - o[0]) * s, y = p[1] - o[1], d = poly(x, y); return d > -.03 && y < .16 ? .6 : 0; }); S.prim(n + '0', f(1), bb, W, { k: .004 }).prim(n + '1', f(-1), bb, W, { k: .004 });
      S.cap(n + '0', at(-.03, -.03), at(.15, .195), .028, .022, C, { k: .02 }).cap(n + '1', at(.16, .2), at(.42, .2), .022, .009, C, { k: .02 }).cap(n + '1', at(.17, .19), at(.365, -.02), .017, .008, C, { k: .012 }).cap(n + '0', at(.15, .18), at(.21, -.105), .017, .008, C, { k: .012 }).cap(n + '1', at(.17, .21), at(.19, .275), .018, .005, G, { k: .01 }); });
  },
};
// прямоходящий: туловище-груша, руки растут из плеч
const ARM = 1.2;
function up(S, o) {
  const { c: C, H, r: R, top, hy, hz, hr, lw, aw } = o, sh = top - .02;
  S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, H + R * .6, 0]).bone('spine', 'hips', [0, H + R * 1.1, 0]).bone('chest', 'spine', [0, top - R * .55, 0]).bone('neck', 'chest', [0, top, .01]).bone('head', 'neck', [0, hy - hr * .75, hz - .02]);
  S.ell('hips', [0, H + R * .7, 0], [R * 1.05, R * .95, R * .98], C, { k: .08 }).ell('spine', [0, (H + R + top) / 2, 0], [R * .98, (top - H) * .4, R * .9], C, { k: .08 }).ell('chest', [0, top - R * .6, 0], [R * .95, R * .85, R * .82], C, { k: .08 }).cap('neck', [0, top - .03, 0], [0, hy - hr * .5, hz - .01], R * .6, hr * .6, C, { k: .06 });
  S.ell('head', [0, hy, hz], [hr * (o.hw ?? 1), hr * (o.hh ?? .95), hr * .96], C, { k: .05 }); S.pEll(o.belly, [0, (H + top) / 2 + .02, R], [R * .72, (top - H) * .5, R * .75]);
  S.sides((s, l) => { const x = s * R * .82, sx = s * (R * .95 + aw * .3); /* руки лепим разведёнными (ARM рад) и опускаем уже в позе — иначе сливаются с боками */ const a0 = [s * R * .74, sh - .035, 0], ar = q => add(a0, [s * q * Math.sin(ARM), -q * Math.cos(ARM), 0]); leg(S, 'F' + l, 'chest', a0, ar(o.arm * .55 + .02), add(ar(o.arm + .03), [0, 0, .02]), [aw * 1.35, aw * 1.05, aw], C, { foot: o.hand, paw: [aw * 1.15, aw * 1.2, aw * 1.1], k: .045 }); leg(S, 'B' + l, 'hips', [x * .72, H + R * .35, 0], [x * .82, H * .55 + .01, .018], [x * .82, lw * .75, .0], [lw * 1.45, lw * 1.12, lw], C, { foot: o.foot, paw: [lw * 1.15, lw * .72, o.footL], k: .05 }); });
}
// птица: яйцо-тело, голова, крылья W?0..1, ноги-палочки
function bird(S, o) {
  const { c: C, by, r, hy, hz, hr } = o, t = o.tilt || 0;
  S.bone('root', null, [0, 0, 0]).bone('hips', 'root', [0, by - r[1] * .4, 0]).bone('spine', 'hips', [0, by, 0]).bone('chest', 'spine', [0, by + r[1] * .4, 0]).bone('neck', 'chest', [0, by + r[1] * .8, .01]).bone('head', 'neck', [0, o.headGroup ? hy - .1 : hy - hr * .6, hz]);
  S.ell('hips', [0, by - r[1] * .25, t * -.12], [r[0], r[1] * .72, r[2] * 1.02], C, { rot: [t, 0, 0], k: .09 }).ell('chest', [0, by + r[1] * .22, 0], [r[0] * .93, r[1] * .76, r[2] * .95], C, { rot: [t, 0, 0], k: .09 }); if (!o.headGroup) S.cap('neck', [0, by + r[1] * .5, 0], [0, hy - hr * .2, hz], o.neckR ?? r[0] * .75, hr * .8, C, { k: .07 }); else S.cap('chest', [0, by + r[1] * .3, 0], [0, hy - .06, 0], o.neckR, o.neckR, C, { k: .06 });
  S.sides((s, l) => { const x = s * (o.lx || .07), f = o.stick || .03; leg(S, 'B' + l, 'hips', [x, o.legH + .07, 0], [x * 1.05, o.legH * .6 + .02, .015], [x * 1.08, .025, .0], [f * 1.7, f * 1.1, f], o.foot, { foot: o.foot, paw: o.footR, k: .012 }); });
  // крылья
  S.group(.03); S.sides((s, l) => { const n = 'F' + l, a = [s * r[0] * .82, by + r[1] * .42, 0], W = o.wing; if (W === 'mini') { S.bone(n + '0', 'chest', a).bone(n + '1', n + '0', add(a, [s * .03, -.06, -.03])); S.ell(n + '0', add(a, [s * .02, -.045, -.02]), [.03, .07, .065], o.wc, { rot: [.3, 0, s * .15], k: .03 }).ell(n + '1', add(a, [s * .028, -.08, -.055]), [.022, .045, .05], o.wc, { rot: [.5, 0, s * .1], k: .03 }); return; }
    const L = W === 'flip' ? .27 : W === 'big' ? .3 : .3, w = W === 'flip' ? .055 : .085, b = add(a, [s * .035, -L * .5, W === 'para' ? -.04 : 0]), c = add(a, [s * .02, -L, W === 'para' ? -.13 : -.02]); S.bone(n + '0', 'chest', a).bone(n + '1', n + '0', b); const rx = W === 'para' ? .28 : .05;
    S.ell(n + '0', mul(add(a, b), .5), [.036, L * .36, w], o.wc, { rot: [rx, 0, s * .1], k: .04 }).ell(n + '1', mul(add(b, c), .5), [.03, L * .36, w * .88], o.wc, { rot: [rx * 1.6, 0, -s * .03], k: .05 }); if (W === 'big') S.paint(0xc79159, p => p[1] < by + .0 && Math.sin(p[1] * 95 + Math.cos(p[2] * 40) * 1.2) > .55 ? 1 : 0); if (W === 'para') S.paint(0xffcf2e, p => p[1] < a[1] - .07 ? 1 : 0).paint(0x2fb457, p => p[1] < a[1] - .125 ? 1 : 0).paint(0x2470e0, p => p[1] < a[1] - .185 ? 1 : 0); if (W === 'flip') S.paint(0xf4f7ff, (p, n2) => p[0] * s > 0 && n2[0] * s < -.3 ? 1 : 0); });
  S.group(o.headGroup ? .004 : undefined); if (!o.headGroup) { S.groups.pop(); S.paints.pop(); S.gks.pop(); S.groups.push(S.groups.shift()); S.paints.push(S.paints.shift()); S.gks.push(S.gks.shift()); }
  S.ell('head', [0, hy, hz], [hr * (o.hw ?? 1), hr * (o.hh ?? .97), hr * .97], C, { k: .06 });
}
// угощение у рта (в покое скрыто: кость prop со scale 0)
function prop(S, k, q) {
  const p = [0, q.hy - q.hr * .55, q.hz + q.hr * 1.35]; S.bone('prop', 'head', p); const P = (a, r, c, o) => S.tube('prop', a.map(v => add(p, v)), r, c, o);
  if (k === 'carrot') P([[0, 0, -.03], [.03, -.03, .05], [.055, -.055, .13]], [.006, .026, .034], 0xff8a2a).tube('prop', [add(p, [.055, -.055, .13]), add(p, [.08, -.05, .2])], [.02, .006], 0x3fae4a);
  if (k === 'banana') P([[-.02, .01, -.01], [0, -.035, .03], [.03, -.085, .045], [.05, -.13, .03]], [.012, .025, .026, .01], [0x6b4a1e, 0xffdc3a, 0xffdc3a, 0x6b4a1e]);
  if (k === 'bamboo') P([[-.16, .03, .0], [-.05, .01, .01], [-.045, .01, .01], [.06, -.01, .01], [.065, -.01, .01], [.17, -.03, 0]], [.018, .018, .022, .018, .022, .018], [0x6fbf3a, 0x6fbf3a, 0x4d9428, 0x6fbf3a, 0x4d9428, 0x6fbf3a]).ball('prop', add(p, [-.17, .06, 0]), [.045, .018, .008], 0x4da82e, { rot: [0, 0, .6] });
  if (k === 'leaf') S.ball('prop', add(p, [.045, -.015, .02]), [.085, .034, .008], 0x4fb548, { rot: [0, 0, -.35] }).tube('prop', [add(p, [-.04, .015, .02]), add(p, [.12, -.045, .03])], [.005, .003], 0x2f7d2e, { seg: 5 });
  if (k === 'acorn') S.ball('prop', add(p, [0, -.02, 0]), [.032, .04, .032], 0xc98a3c, { gloss: 1 }).ball('prop', add(p, [0, .006, 0]), [.037, .022, .037], 0x6b4220).tube('prop', [add(p, [0, .02, 0]), add(p, [0, .042, 0])], [.006, .005], 0x6b4220);
}
