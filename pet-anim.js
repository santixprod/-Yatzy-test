/* ---------- Движения питомцев ----------
   Каждая поза считается на лету: повороты костей + цели для ступней. Ступни держит на полу обратная кинематика (IK),
   поэтому тело может приседать, гнуться и качаться, а лапы не скользят. Походка — у каждого вида своя, трюки — по уровням 1–5. */
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bell = (u, a, b, c = 0, d = 1) => ss(c, a, u) * (1 - ss(b, d, u)), fr = x => x - Math.floor(x), osc = (t, f) => sin(t * TAU * f), R = (a, b) => a + Math.random() * (b - a);

/* ---------- виды ----------
   g — походка; H — высота таза; L — полудлина; sp — шаг, ед./с; st — длина шага; view — разворот в покое; w — ширина для узких сцен; tr — трюки по уровням */
const SP = {
  cat: { g: 'quad', sp: .5, st: .2, view: .5, w: .95, tail: [.35, .25], graze: 1, sit: 1, tr: ['paw', 'stretch', 'pounce', 'chase', 'backflip'] },
  dog: { g: 'quad', sp: .6, st: .22, view: .45, w: 1, tail: [2.6, .6], sit: 1, tr: ['paw', 'chase', 'rollover', 'bellyup', 'backflip'] },
  fox: { g: 'quad', sp: .62, st: .23, view: .6, w: 1.2, tail: [.5, .3], sit: 1, tr: ['stretch', 'snowdive', 'chase', 'beg', 'frontflip'] },
  lion: { g: 'quad', sp: .42, st: .24, view: .5, w: 1.15, tail: [.4, .3], sit: 1, tr: ['roar', 'stretch', 'shake', 'ballhunt', 'megaroar'] },
  tiger: { g: 'quad', sp: .46, st: .25, view: .55, w: 1.3, tail: [.4, .3], sit: 1, prowl: 1, tr: ['roar', 'stretch', 'flyhunt', 'rollover', 'frontflip'] },
  polar: { g: 'quad', sp: .36, st: .2, view: .5, w: 1.15, sit: 1, tr: ['shake', 'paw', 'rollover', 'beg', 'bearDance'] },
  panda: { g: 'quad', sp: .34, st: .17, view: .4, w: 1.0, sit: 1, tr: ['munch', 'rollover', 'beg', 'kungfu', 'cartwheel'] },
  elephant: { g: 'quad', sp: .34, st: .19, view: .5, w: 1.25, tail: [.6, .3], tr: ['trumpet', 'earflap', 'trunkspin', 'beg', 'dumbo'] },
  giraffe: { g: 'quad', sp: .42, st: .2, view: .55, w: 1.0, tail: [.6, .3], slow: 1, tr: ['neckwave', 'graze2', 'necksnake', 'beg', 'heli'] },
  goat: { g: 'quad', sp: .62, st: .23, view: .5, w: 1, tail: [2, .3], walk: .62, hop: .5, tr: ['hops', 'butt', 'beg', 'spinjump', 'backflip'] },
  bunny: { g: 'hop', sp: .62, st: .34, view: .55, w: .9, walk: .55, tr: ['washup', 'binky', 'earheli', 'beg', 'backflip'] },
  monkey: { g: 'biped', sp: .42, st: .16, view: .35, w: .7, arms: 1, tr: ['drum', 'spinjump', 'cartwheel', 'monkeyDance', 'backflip'] },
  koala: { z: 1.1, g: 'biped', sp: .24, st: .09, view: .3, w: .8, arms: 1, tr: ['munch', 'hug', 'monkeyDance', 'headroll', 'cartwheel'] },
  squirrel: { z: 1.1, g: 'squirrel', sp: .95, st: .4, view: .55, w: .85, arms: 1, tr: ['munch', 'juggle', 'tailwag', 'spinjump', 'backflip'] },
  penguin: { g: 'bird', sp: .28, st: .1, view: .3, w: .6, roll: .16, tr: ['flap', 'penguinDance', 'spinjump', 'belly', 'penguinSpin'] },
  chick: { z: 1.2, g: 'bird', sp: .42, st: .1, view: .4, w: .55, roll: .08, tr: ['flap', 'peck', 'hops', 'chase', 'frontflip'] },
  owl: { g: 'bird', sp: .26, st: .09, view: .15, w: .65, roll: .1, tr: ['headspin', 'tilt', 'flap', 'fly', 'headspin3'] },
  parrot: { z: 1.1, g: 'bird', sp: .36, st: .11, view: .55, w: .85, roll: .1, tr: ['headbang', 'flap', 'parrotDance', 'fly', 'loop'] },
  lizard: { z: 1.25, g: 'crawl', sp: .5, st: .13, view: .85, w: 1.0, tr: ['pushups', 'tongueless', 'chase', 'rainbow', 'frontflip'] },
  crocodile: { g: 'crawl', sp: .34, st: .13, view: .85, w: 1.2, jaw: 1, tr: ['snap', 'pushups', 'crocsong', 'chase', 'deathroll'] },
  snake: { z: 1.3, g: 'snake', sp: .38, st: .5, view: .5, w: 1.0, tr: ['cobra', 'tonguing', 'spring', 'hoop', 'eight'] },
  spider: { z: 1.25, g: 'spider', sp: .5, st: .1, view: .35, w: .6, tr: ['wave8', 'spiderDance', 'thread', 'spinjump', 'yoyo'] },
  dragon: { brow: 1, g: 'quad', sp: .44, st: .19, view: .45, w: 1.15, tail: [.5, .28], sit: 1, wing: 1, tr: ['wingspan', 'fire', 'dsky', 'spinjump', 'inferno'] },
};
export const FLY = { dsky: .42, inferno: .8, dumbo: .45, fly: .47, loop: .85, thread: .7, yoyo: .75, spring: .42, heli: .22, earheli: .33, headspin3: .18 }; // высота полёта — сцена ужмёт её под себя
const MOOD = { fire: 1, inferno: 1, wingspan: .5, sad: -1, joy: -.4, pat: -.4, yes: -.3, dsky: -.2 };
const GROUND = { rollover: 1, bellyup: 1, cartwheel: 1, deathroll: 1, belly: 1 };
export const TRICK = { wingspan: 'Размах крыльев', fire: 'Огнемёт', dsky: 'Полёт', inferno: 'Огненная петля', paw: 'Дай лапу', stretch: 'Потягушки', pounce: 'Охота на мышку', snowdive: 'Нырок в сугроб', ballhunt: 'Поймай мяч', flyhunt: 'Поймай бабочку', chase: 'Догони хвост', backflip: 'Сальто назад', frontflip: 'Сальто вперёд', rollover: 'Кувырок', bellyup: 'Почеши пузо', beg: 'Стойка', roar: 'Рык', megaroar: 'Царский рык', shake: 'Отряхнись', bearDance: 'Медвежий танец',
  munch: 'Перекус', kungfu: 'Кунг-фу', cartwheel: 'Колесо', trumpet: 'Трубач', earflap: 'Хлоп-уши', trunkspin: 'Лассо', dumbo: 'Полёт на ушах', neckwave: 'Привет сверху', graze2: 'Глубокий поклон', necksnake: 'Волна шеей', heli: 'Вертолёт', hops: 'Прыг-скок', butt: 'Бодалка', spinjump: 'Прыжок-винт',
  washup: 'Умывашки', binky: 'Прыжок счастья', earheli: 'Уши-пропеллер', drum: 'Кинг-Конг', monkeyDance: 'Танец', hug: 'Обнимашки', headroll: 'Сладкая дрёма', juggle: 'Жонглёр', tailwag: 'Хвост-веер', flap: 'Крылышки', penguinDance: 'Пингвин-пати', belly: 'Горка на пузе', penguinSpin: 'Волчок', peck: 'Зёрнышки',
  headspin: 'Голова на 360°', tilt: 'Чего-чего?', fly: 'Полёт', headspin3: 'Тройной поворот', headbang: 'Рок-н-ролл', parrotDance: 'Самба', loop: 'Мёртвая петля', pushups: 'Отжимания', tongueless: 'Прятки', rainbow: 'Радужная кожа', snap: 'Кусь', crocsong: 'Крокодилья песня', deathroll: 'Винт',
  cobra: 'Кобра', tonguing: 'Шшш', spring: 'Пружинка', hoop: 'Хула-хуп', eight: 'Танец змеи', wave8: 'Привет всеми лапками', spiderDance: 'Паучий танец', thread: 'Паутинка', yoyo: 'Йо-йо' };
export const petTricks = m => (SP[m] || {}).tr || [];
export const trickName = t => TRICK[t] || '';
export const petRigged = m => !!SP[m];

/* ---------- поза ---------- */
const N7 = 7, N5 = 5;
class Pose {
  constructor(rig) { this.g = rig; this.a = new Float32Array(rig.n * N7); this.l = new Float32Array(rig.legs.length * N5); this.sq = 0; this.th = 0; this.hue = this.air = this.open = this.flp = this.fire = this.smoke = this.crumb = this.chew = this.mood = 0; this.items = []; }
  zero() { this.a.fill(0); this.l.fill(0); this.sq = this.th = this.hue = this.air = this.open = this.flp = this.fire = this.smoke = this.crumb = this.chew = this.mood = 0; this.items = []; const g = this.g; g.legs.forEach((q, i) => { if (q.free) this.l[i * N5 + 3] = 1; }); return this; }
  r(b, x = 0, y = 0, z = 0) { const i = this.g.ix[b]; if (i == null) return this; const o = i * N7; this.a[o] += x; this.a[o + 1] += y; this.a[o + 2] += z; return this; }
  p(b, x = 0, y = 0, z = 0) { const i = this.g.ix[b]; if (i == null) return this; const o = i * N7 + 3; this.a[o] += x; this.a[o + 1] += y; this.a[o + 2] += z; return this; }
  s(b, v) { const i = this.g.ix[b]; if (i != null) this.a[i * N7 + 6] += v; return this; }
  foot(n, x = 0, y = 0, z = 0, pitch = 0) { const i = this.g.lx[n]; if (i == null) return this; const o = i * N5; this.l[o] += x; this.l[o + 1] += y; this.l[o + 2] += z; this.l[o + 4] += pitch; return this; }
  // предмет: t — вид, at — к чему прикреплён ('mouth' | 'crown' | 'trunk'), s — размер
  item(t, o) { this.items.push(Object.assign({ t, s: 1 }, o)); return this; }
  fk(n, w) { const i = this.g.lx[n]; if (i != null) this.l[i * N5 + 3] = w; return this; }
  lr(b, x, y, z) { return this.r(b.replace('*', 'L'), x, y, z).r(b.replace('*', 'R'), x, -y, -z); }
  chain(pre, fn) { for (let i = 0; this.g.ix[pre + i] != null; i++) { const v = fn(i); this.r(pre + i, v[0], v[1], v[2]); } return this; }
  copy(o) { this.a.set(o.a); this.l.set(o.l); this.sq = o.sq; this.th = o.th; this.hue = o.hue; return this; }
  // плавный переход от застывшей позы o (вес 1−k); полные обороты сворачиваем
  mixFrom(o, k) { const f = 1 - k; for (let i = 0; i < this.a.length; i++) { let v = o.a[i]; if (i % N7 < 3) { v -= Math.round((v - this.a[i]) / TAU) * TAU; } this.a[i] += (v - this.a[i]) * f; } for (let i = 0; i < this.l.length; i++) this.l[i] += (o.l[i] - this.l[i]) * f; this.sq += (o.sq - this.sq) * f; this.th += (o.th - this.th) * f; this.hue += (o.hue - this.hue) * f; }
}

/* ---------- общие кусочки ---------- */
// прыжок: присел → полёт → приземлился; возвращает долю полёта 0..1 (или −1 на земле)
function jump(P, c, u, a, b, h) {
  const cr = bell(u, a, a + .001, a - .16, a + .05), ld = bell(u, b + .05, b + .06, b, b + .2), H = c.H;
  P.p('hips', 0, -H * .3 * cr - H * .28 * ld, 0); P.sq -= cr * .1 + ld * .12;
  if (u > a && u < b) { const v = (u - a) / (b - a); P.p('root', 0, 4 * h * v * (1 - v), 0); P.air = 4 * h * v * (1 - v); P.sq += .1 * sin(v * PI); c.legs.forEach(l => { if (!l.free) P.foot(l.n, 0, sin(v * PI) * H * .28, 0, .4 * sin(v * PI)); }); P.lr('ear*', -.35 * cos(v * PI), 0, 0); return v; }
  return -1;
}
// поворот всего тела вокруг центра (сальто — ось x, колесо — ось z)
function tumble(P, c, ax, th) { const h = c.mid; if (ax === 'x') P.r('root', th).p('root', 0, h - h * cos(th), -h * sin(th)); else P.r('root', 0, 0, th).p('root', h * sin(th), h - h * cos(th), 0); }
const blink = (P, v) => P.s('eyeL', -v).s('eyeR', -v);
const happy = (P, v) => blink(P, v * .8);
const arms = (P, x, y, z, e = 0) => P.lr('F*0', x, y, z).lr('F*1', e, 0, 0);
const wings = (P, c, a, b = a * .6) => { P.lr('F*0', 0, 0, a).lr('F*1', 0, 0, b); };
const drak = (P, c, open, fl) => { if (c.wing) { P.open = Math.max(P.open, open); P.flp += fl; } }; // крылья дракона: раскрытие и взмах
const tailWave = (P, c, t, f, a, l = .5) => P.chain('tail', i => [0, a * sin(t * TAU * f - i * l) * (i ? .55 : 1), 0]);
const nod = (P, x, y = 0, z = 0) => { P.r('neck', x * .35, y * .3, z * .3).r('neck0', x * .2, y * .2, z * .2).r('neck1', x * .1, y * .15, 0).r('neck2', x * .1, y * .15, 0).r('head', x * .65, y * .7, z * .7); };

/* ---------- покой ---------- */
const IDLE = {
  quad(P, t, c) { const b = sin(t * 2.1); P.p('hips', sin(t * .7) * .008, c.slow ? -.003 + b * .002 : -c.H * .05 + b * .004, 0).r('chest', b * .015).r('hips', 0, sin(t * .7) * .02, sin(t * .7) * .015); if (c.tail) tailWave(P, c, t, c.tail[0], c.tail[1]); P.chain('trunk', i => [.05 * sin(t * 1.3 - i * .6), .13 * sin(t * .9 - i * .5), 0]); if (c.m === 'elephant') P.lr('ear*', 0, -.22 - .22 * sin(t * 1.7), 0); },
  hop(P, t, c) { P.p('hips', 0, sin(t * 3) * .004, 0).r('head', sin(t * 11) * .012); P.r('earL', .1 * sin(t * .8), 0, .06 * sin(t * 1.1)).r('earR', .12 * sin(t * .9 + 1), 0, .05 * sin(t * .7)).lr('ear*1', .15 + .12 * sin(t * .8 - .6), 0, 0); },
  biped(P, t, c) { const b = sin(t * 2); P.p('hips', sin(t * 1.1) * .012, -c.H * .06 + b * .003, 0).r('hips', 0, 0, sin(t * 1.1) * .035).r('chest', b * .02, 0, -sin(t * 1.1) * .04).r('head', 0, 0, -sin(t * 1.1) * .03); arms(P, .08 + b * .05, 0, .06, -.25); P.chain('tail', i => [.05 * sin(t * 1.4 - i * .6), .12 * sin(t * 1.1 - i * .5), 0]); },
  squirrel(P, t, c) { P.p('hips', 0, sin(t * 3) * .003, 0).r('chest', sin(t * 3) * .02).r('head', sin(t * 9) * .015); arms(P, .06 * sin(t * 6), 0, 0, 0); P.chain('tail', i => [.05 * sin(t * 1.8 - i * .5), .07 * sin(t * 1.2 - i * .4), 0]); },
  bird(P, t, c) { const b = sin(t * 2.2); P.p('hips', sin(t * .9) * .008, -.006 + b * .003, 0).r('hips', 0, 0, sin(t * .9) * .025).r('head', 0, 0, -sin(t * .9) * .02); wings(P, c, .03 + b * .02); P.r('tail0', .04 * b, .08 * sin(t * 1.3)); },
  crawl(P, t, c) { const b = sin(t * 1.9); P.p('hips', 0, -.006 + b * .003, 0).r('head', -.06 + b * .02); P.r('hips', 0, .08 * sin(t * .5), 0).r('chest', 0, -.1 * sin(t * .5), 0); P.chain('tail', i => [0, .13 * sin(t * 1.2 - i * .75) + (c.m === 'lizard' ? .17 : .07), 0]); if (c.jaw) P.r('jaw', .05 + .04 * b); },
  // кольцо из хвоста, шея столбиком, голова покачивается
  snake(P, t, c) { coil(P, 1, t); const w = sin(t * 1.1); neckUp(P, 1); P.r('fr1', 0, 0, .1 * w).r('fr3', .03 * sin(t * 2), .1 * w, .06 * w).r('head', 0, .12 * w, -.12 * w); tongue(P, t); },
  spider(P, t, c) { P.p('hips', 0, sin(t * 2.4) * .006, 0).r('hips', sin(t * 1.3) * .015, 0, sin(t * .9) * .015).r('tail0', .05 * sin(t * 2.4), .04 * sin(t * 1.1)); const k = Math.floor(t / 2.6), u = t / 2.6 - k; if (k % 3 === 2) P.foot('L0_', 0, bell(u, .1, .2, 0, .3) * .05, 0).foot('R0_', 0, bell(u, .25, .35, .15, .45) * .05, 0); },
};
function coil(P, k, t = 0) { P.chain('tail', i => [0, -(i ? .62 + i * .075 : .5) * k, 0]).r('tail7', 0, .1 * sin(t * 2) * k).p('hips', .1 * k, 0, .04 * k); }
function neckUp(P, k, lean = 0) { P.r('fr0', -.35 * k).r('fr1', -.62 * k).r('fr2', -.5 * k).r('fr3', .12 * k + lean * .3).r('fr4', .5 * k + lean * .3).r('fr5', .45 * k + lean * .2).r('fr6', .3 * k).r('head', .1 * k); }
const tongue = (P, t) => { const u = fr(t / 2.6); P.p('tongue', 0, 0, u < .22 ? -.055 + .055 * abs(sin(u / .22 * PI * 3)) : -.085); };

/* ---------- походки: ph — цикл шага ---------- */
function stepLegs(P, S, H, du, list) { for (const [n, off, k = 1] of list) { const u = fr(P.ph + off); if (u < du) P.foot(n, 0, 0, S * k * (.5 - u / du)); else { const s = (u - du) / (1 - du), e = s * s * (3 - 2 * s); P.foot(n, 0, sin(s * PI) * H, S * k * (e - .5), sin(s * PI) * .55 - .15 * sin(s * TAU)); } } }
const WALK = {
  quad(P, t, c) {
    const f = P.ph * TAU, S = c.st, pr = c.prowl ? 1 : 0; stepLegs(P, S, c.H * .24, .62, [['BL', 0], ['FL', .25], ['BR', .5], ['FR', .75]]);
    P.p('hips', sin(f) * .014, -c.H * (.07 + pr * .06) + cos(f * 2) * .01, 0).r('hips', 0, .09 * sin(f), .05 * sin(f)).r('spine', 0, -.07 * sin(f), 0).r('chest', .02 * cos(f * 2), -.09 * sin(f), -.07 * sin(f));
    nod(P, .06 * sin(f * 2 + .6) + pr * .16, .08 * sin(f), .02 * sin(f)); P.lr('ear*', .06 * sin(f * 2), 0, 0); P.chain('tail', i => [.03 * sin(f * 2 - i), .2 * sin(f - i * .7) * (i ? .6 : 1), 0]); P.chain('trunk', i => [-.05 + .09 * sin(f * 2 - i * .6), .12 * sin(f - i * .5), 0]); if (c.m === 'elephant') P.lr('ear*', 0, -.25 - .25 * sin(f * 2), 0);
    P.r('neck1', .04 * sin(f * 2)).r('neck2', .05 * sin(f * 2 - .5));
  },
  hop(P, t, c) { bound(P, c, .15, .3); },
  biped(P, t, c) {
    const f = P.ph * TAU; stepLegs(P, c.st, c.H * .4, .56, [['BL', 0], ['BR', .5]]); P.p('hips', sin(f + .5) * .022, -c.H * .1 + cos(f * 2) * .01, 0).r('hips', .05, .12 * cos(f), .09 * sin(f + .5)).r('chest', .02, -.2 * cos(f), -.1 * sin(f + .5)).r('head', -.05, .08 * cos(f), -.05 * sin(f + .5));
    P.r('FL0', .62 * cos(f), 0, .1).r('FR0', -.62 * cos(f), 0, -.1).r('FL1', -.4 - .25 * cos(f)).r('FR1', -.4 + .25 * cos(f)); P.chain('tail', i => [.06 * sin(f * 2 - i * .6), .16 * sin(f - i * .5), 0]);
  },
  squirrel(P, t, c) { // бег на четырёх: тело вытянуто вперёд, хвост стелется волной
    P.r('hips', 1.08).p('hips', 0, .035, -.02).r('chest', -.05).r('neck', -.35).r('head', -.62); for (const l of ['FL', 'FR']) P.fk(l, 0).foot(l, l === 'FL' ? .015 : -.015, -.243, .06); P.r('tail0', -.75).r('tail1', -.35).r('tail2', -.1); bound(P, c, .1, .26);
    P.chain('tail', i => [.16 * sin(P.ph * TAU - .8 - i * .6), 0, 0]);
  },
  bird(P, t, c) {
    const f = P.ph * TAU, r = c.roll; stepLegs(P, c.st, .035, .56, [['BL', 0], ['BR', .5]]); P.p('hips', sin(f + .5) * r * .12, -.008 + abs(cos(f)) * .012, 0).r('hips', .06, .1 * cos(f), r * sin(f + .5)).r('head', -.05, -.08 * cos(f), -r * .8 * sin(f + .5));
    const hb = fr(P.ph * 2); P.p('head', 0, 0, (hb < .6 ? .022 - hb / .6 * .044 : -.022 + (hb - .6) / .4 * .044) * (c.m === 'penguin' || c.m === 'owl' ? .2 : 1)); wings(P, c, c.m === 'penguin' ? .55 + .1 * sin(f * 2) : .1 + .06 * sin(f * 2)); P.r('tail0', .08 * sin(f * 2), .18 * sin(f));
  },
  crawl(P, t, c) { // тело гнётся волной от головы до кончика хвоста
    const f = P.ph * TAU, a = c.m === 'lizard' ? .26 : .17; stepLegs(P, c.st, .04, .56, [['FL', 0], ['BR', .04], ['FR', .5], ['BL', .54]]); P.p('hips', 0, abs(sin(f)) * .008, 0).r('hips', 0, a * cos(f), .04 * sin(f)).r('spine', 0, -a * cos(f), 0).r('chest', 0, -a * cos(f), -.04 * sin(f)).r('neck', 0, a * .6 * cos(f - .3), 0).r('head', -.06, a * .5 * cos(f - .3), 0); P.chain('tail', i => [0, -a * 1.35 * cos(f - .9 - i * .75), 0]);
  },
  snake(P, t, c) { slither(P, 1, P.ph * TAU, .52); P.r('fr3', -.3).r('fr4', -.38).r('fr5', .28).r('fr6', .28).r('head', .1); tongue(P, t); },
  spider(P, t, c) { const f = P.ph * TAU; c.legs.forEach(l => { const i = +l.n[1], o = (i + (l.n[0] === 'L' ? 0 : 1)) % 2 * .5 + i * .06; stepLegs(P, c.st, .045, .55, [[l.n, o]]); }); P.p('hips', 0, .008 * sin(f * 2), 0).r('hips', .03 * sin(f * 2), .05 * sin(f), .04 * sin(f)).r('tail0', .09 * sin(f * 2 - .8), .09 * sin(f - .6)); },
};
// прыжковый бег (зайка, белка): толчок задними → полёт → приём передними
function bound(P, c, h, pit) {
  const u = P.ph, S = c.st, air = bell(u, .5, .62, .3, .82), fl = ss(.3, .56, u) * (1 - ss(.56, .84, u)); P.p('root', 0, fl * h, 0).r('hips', pit * -cos((u - .22) * TAU) * .9).r('spine', .16 * sin((u - .1) * TAU)).r('chest', .2 * sin((u - .1) * TAU)).r('head', pit * cos((u - .22) * TAU) * .7); P.sq += .07 * air - .08 * bell(u, .1, .14, 0, .28);
  for (const [n, a, b] of [['BL', .95, .42], ['BR', .97, .44], ['FL', .72, 1.14], ['FR', .77, 1.2]]) { let v = fr(u - a), d = b - a < 0 ? b - a + 1 : b - a; const k = .42; if (v < d) P.foot(n, 0, 0, S * k * (.5 - v / d)); else { const s = (v - d) / (1 - d); P.foot(n, 0, sin(s * PI) * .05, S * k * (ss(0, 1, s) - .5), .6 * sin(s * PI)); } }
  P.lr('ear*', .45 * cos((u - .35) * TAU), 0, 0).lr('ear*1', .35 * cos((u - .5) * TAU), 0, 0).r('tail0', .2 * sin(u * TAU));
}
function slither(P, k, f, A) { let sm = 0; const y = i => A * sin(f - i * .62) * k, hy = (A / .62) * cos(f + .3) * k * .8; P.r('hips', 0, hy, 0); sm = hy; for (let i = 0; i < 7; i++) { const v = y(i); P.r('fr' + i, 0, v, 0); sm += v; } P.r('head', 0, -sm * .85, 0); P.chain('tail', i => [0, i ? -y(-i) : -y(0) * .5, 0]); }

/* ---------- еда, сон, эмоции ---------- */
// что и как ест: [манера, еда, сколько укусов]
const MENU = { cat: ['dip', 'fishbowl', 4], dog: ['dip', 'bowl', 5], fox: ['tear', 'leg', 3], lion: ['tear', 'steak', 3], tiger: ['tear', 'leg', 3], polar: ['toss', 'fish', 2], penguin: ['toss', 'fish', 2], crocodile: ['toss', 'leg', 2], elephant: ['trunk', 'apple', 3], giraffe: ['leaf', 'tree', 4],
  goat: ['dip', 'grass', 5], chick: ['peck', 'seed', 6], parrot: ['peck', 'seed', 6], owl: ['peck', 'berry', 5], lizard: ['dip', 'straw', 4], snake: ['gulp', 'egg', 1], spider: ['treat', 'donut', 4], dragon: ['roast', 'leg', 3], bunny: ['hold', 0, 9], squirrel: ['hold', 0, 9], monkey: ['hold', 0, 3], koala: ['hold', 0, 4], panda: ['hold', 0, 5] };
const CRUMB = { fishbowl: 0x9fd0f5, bowl: 0xa5652f, leg: 0xb5642a, steak: 0xd0564c, grass: 0x6cc455, tree: 0x65c256, seed: 0xf0c060, berry: 0x7a5fe0, straw: 0xf0324b, donut: 0xff9fca, bunny: 0xff8a2a, squirrel: 0xc98a3c, monkey: 0xffdc3a, koala: 0x5cc254, panda: 0x7ccc46 };
export const petSide = m => !!MENU[m] && !['hold', 'treat'].includes(MENU[m][0]); // ест боком к зрителю
// наклон к еде; d подобран под рост в Rig.calib, поэтому рот всегда попадает в миску
function dip(P, c, k) {
  const d = (c.dip || 1) * k;
  if (c.g === 'bird') P.r('hips', .85 * d).r('neck', .25 * d).r('head', .3 * d).p('hips', 0, -.02 * d, 0);
  else if (c.g === 'snake') { P.r('fr0', .3 * d).r('fr1', .5 * d).r('fr2', .42 * d).r('fr4', -.42 * d).r('fr5', -.3 * d).r('head', -.1 * d); }
  else if (c.g === 'crawl') { P.p('hips', 0, -.03 * d, 0).r('neck', .22 * d).r('head', .16 * d); }
  else { P.p('hips', 0, -c.H * .24 * d, -.03 * d).r('hips', .1 * d).r('chest', .3 * d).r('neck', .55 * d).r('head', .12 * d); P.lr('ear*', .1 * d, 0, 0); P.r('tail0', .25 * d); }
}
function eat(P, t, c, u) {
  const [how, food, n] = MENU[c.m], env = bell(u, .09, .92), A = how === 'roast' ? .34 : .13, v = clamp((u - A) / (.85 - A), 0, .9999) * n, on = u > A && u < .85, i = Math.floor(v), w = on ? v - i : 0, lay = bell(u, .05, .95), col = CRUMB[food || c.m];
  const got = u >= .85 ? n : on ? i + (w > .3 ? 1 : 0) : 0, left = 1 - got / n, crumb = on && w > .26 && w < .42 ? 1 : 0, chew = on ? bell(w, .5, .92, .4, 1) : bell(u, .86, .88, .85, .93); P.col = col;
  const mix = Math.max(chew, 0); P.chew = mix * (.5 + .5 * sin(t * 17)); if (c.jaw || c.m === 'dragon') P.r('jaw', .16 * mix * (1 + sin(t * 17)));
  const end = bell(u, .9, .95, .86, 1); happy(P, Math.max(end, chew * .55)); // наелся
  if (how !== 'hold' && how !== 'treat' && how !== 'gulp') P.p('root', 0, 0, -c.sh * lay);
  if (how === 'dip') { const k = env * (on ? .32 + .68 * bell(w, .16, .34, 0, .55) : bell(u, .12, .13, .02, .87)); dip(P, c, k); P.r('head', 0, .1 * sin(t * 3) * chew); P.crumb = crumb; const full = food === 'straw'; P.item(food, { z: c.fz, s: lay * (full ? .25 + .75 * left : 1) * (full && got === n ? 0 : 1), f: full ? null : Math.max(.12 * (left > 0), left) }); tailWave(P, c, t, c.m === 'dog' ? 3 : 1, .22 * env); return; }
  if (how === 'tear' || how === 'roast') {
    const down = bell(w, .12, .22, 0, .4), hold = on && w > .2 && w < .62, drop = ss(.6, .7, w), last = i === n - 1, raw = how === 'roast' && u < .27;
    if (how === 'roast' && u < A) { const f = bell(u, .13, .25, .09, .29); dip(P, c, .28 * f); P.r('chest', -.14 * bell(u, .06, .08, .02, .12)); nod(P, -.3 * bell(u, .06, .08, .02, .12)); P.fire = f; P.r('jaw', .55 * f); drak(P, c, .45 * f, 0); P.mood = .8 * f; }
    dip(P, c, on ? Math.max(down, .22) : .15 * env); if (hold) { const q = bell(w, .34, .52, .24, .62); P.r('head', -.12 * q, .42 * sin(t * 15) * q, .28 * sin(t * 15 + .8) * q).r('chest', 0, .13 * sin(t * 15 - .6) * q); P.r('hips', 0, 0, .04 * sin(t * 15) * q); P.p('hips', 0, 0, -.04 * q); if (c.m === 'dragon') P.r('jaw', .22); }
    P.crumb = on && w > .36 && w < .62 ? .8 : 0; const e = i + (w > .6 ? 1 : 0), sc = (u >= .85 ? 0 : on ? 1 - e / n * .55 : 1) * lay, o = { s: sc * (last && w > .62 ? 1 - drop : 1), rz: 0, ry: c.food === 'steak' ? 0 : 1.2 };
    if (hold) Object.assign(o, { at: 'mouth', y: -.05, z: .0, rz: .25 * sin(t * 15) }); else o.z = c.fz; P.item(raw ? 'legraw' : food, o); if (c.m === 'dragon') P.smoke = end; return;
  }
  if (how === 'toss') { // подхватил → подбросил → поймал → проглотил
    const down = bell(w, .12, .18, 0, .3), up = bell(w, .36, .66, .26, .78), fly = clamp((w - .42) / .24, 0, 1); dip(P, c, down + (on ? 0 : .1 * env)); nod(P, -.55 * up); if (c.g === 'crawl') P.r('neck', -.3 * up); const open = bell(w, .1, .15, .02, .2) + bell(w, .46, .62, .4, .68); P.r('jaw', (c.jaw ? .8 : .45) * open); if (c.g === 'bird') wings(P, c, .8 * up); const g = bell(w, .74, .8, .68, .92); P.r('neck', -.12 * g).s('chest', .07 * g); P.p('hips', 0, .015 * up, 0);
    for (let k = i; k < n; k++) { if (u >= .85) break; const cur = k === i && on; if (cur && w > .68) continue; if (cur && w > .16) P.item(food, { at: 'mouth', y: (w > .42 ? .34 * 4 * fly * (1 - fly) : 0) - .035, z: .01, rx: w > .42 ? -fly * TAU : 0, ry: w > .42 ? 0 : 1.3, s: lay * (w > .62 ? 1 - ss(.62, .68, w) * .5 : 1) }); else P.item(food, { x: k > i || !on && k ? .13 : 0, z: c.fz + (cur || k === 0 ? 0 : .02), ry: 1.3 - k * .5, s: lay }); } return;
  }
  if (how === 'peck') { const q = on ? bell(w, .2, .3, 0, .48) : 0; dip(P, c, (on ? .3 : .15) * env + .7 * q); P.p('head', 0, 0, .015 * q).r('tail0', -.3 * q); if (on) P.r('root', 0, .16 * sin(i * 2.4), 0); P.crumb = crumb * .5; for (let k = 0; k < n; k++) if (k >= got) P.item(food, { x: .05 * sin(k * 2.4) * (k / n + .3), z: c.fz + .05 * cos(k * 2.4) * (k / n + .2), s: lay, ry: k }); return; }
  if (how === 'trunk') { // хоботом: взял → закрутил → в рот
    const down = bell(w, .16, .26, 0, .42), curl = bell(w, .46, .66, .3, .88); P.r('chest', .1 * down); nod(P, .22 * down - .16 * curl); P.r('trunk0', -.12 * down - .5 * curl).r('trunk1', .1 * down + .35 * curl); for (const b of ['trunk2', 'trunk3', 'trunk4']) P.r(b, .05 * down + .78 * curl); P.lr('ear*', 0, -.3 - .3 * sin(t * 5) * env, 0);
    for (let k = i; k < n; k++) { if (u >= .85) break; const cur = k === i && on; if (cur && w > .66) continue; if (cur && w > .24) P.item(food, { at: 'trunk', y: -.045, s: lay * (1 - ss(.56, .66, w)) }); else P.item(food, { x: [0, .12, -.1][k - i] || 0, z: c.fz + (k > i ? .05 : 0), s: lay }); } return;
  }
  if (how === 'leaf') { const g = bell(w, .2, .4, 0, .52), pull = bell(w, .4, .48, .3, .56); P.r('neck0', .16 * g * env).r('neck1', .14 * g).r('neck2', .1 * g - .3 * pull).r('head', -.24 * g + .2 * pull + .06 * sin(t * 10) * chew, 0, .16 * sin(t * 6) * chew); P.p('hips', 0, 0, .03 * g - .04 * pull); P.crumb = on && w > .42 && w < .56 ? 1 : 0; P.item('tree', { z: c.fz, h: c.fy, s: lay, f: .55 + .45 * left, rx: -.1 * pull + .05 * sin(t * 16) * bell(w, .5, .55, .48, .8) }); return; }
  if (how === 'gulp') { // бросок → яйцо целиком → комок едет по телу
    IDLE.snake(P, t, c); P.p('root', 0, 0, -c.sh * lay); const back = bell(u, .1, .16, .04, .2), st = bell(u, .22, .3, .17, .42), g = clamp((u - .3) / .5, 0, 1); dip(P, c, st - .3 * back); P.r('head', -.35 * bell(u, .2, .24, .16, .3)); tongue(P, u > .8 ? t * 3 : 2);
    if (u < .3) P.item('egg', { z: c.fz, x: c.fx, s: lay }); else if (u < .36) P.item('egg', { at: 'mouth', y: -.05, z: .02 - .1 * ss(.3, .36, u), s: 1 - ss(.32, .36, u) * .6 });
    const N = ['head', 'fr6', 'fr5', 'fr4', 'fr3', 'fr2', 'fr1', 'fr0'], pos = g * 9, B = N.map((_, q) => .5 * Math.max(0, 1 - abs(pos - q - .5) / 1.1) * (u > .3 ? 1 : 0)); let acc = 1; for (let q = N.length - 1; q >= 0; q--) { const want = 1 + B[q] * (q ? 1 : .35); P.s(N[q], want / acc - 1); acc = want; } P.sq += .04 * end; return;
  }
  if (how === 'treat') { const q = on ? bell(w, .18, .34, 0, .5) : 0; P.r('hips', -.2 * env).p('hips', 0, .02 * env, 0).foot('L0_', -.075 * env, (.13 + .02 * q) * env, .05 * env).foot('R0_', .075 * env, (.13 + .02 * q) * env, .05 * env); P.r('head', .16 * q); P.crumb = crumb; P.item(food, { at: 'mouth', y: -.035 + .012 * q, z: .055 - .025 * q, rz: got * .9, s: lay * (u >= .85 ? 0 : .3 + .7 * left) }); return; }
  // держит в лапках: подносит, кусает, жуёт за обе щеки
  const quick = n > 6, q = on ? (quick ? .8 + .2 * sin(t * 24) : bell(w, .16, .34, 0, .5)) : 0, lo = 1 - q, size = u >= .85 ? 0 : on ? 1 - got / n * .72 : 1; if (quick) { P.chew = env * (.5 + .5 * sin(t * 26)) * .8; P.crumb = on ? .35 : 0; } else P.crumb = crumb;
  P.s('prop', lay * size).p('prop', 0, -.085 * lo * env, .02 * lo * env).r('prop', .25 * lo); nod(P, (.16 * q - .02) * env + (quick ? .02 * sin(t * 24) : 0), .12 * sin(t * 1.7) * chew);
  if (c.arms) { const s = c.g === 'squirrel' ? .45 : 1; arms(P, (-.95 - .35 * q) * env * s, 0, -.3 * env, (-1.05 - .25 * q) * env * s); if (c.g === 'biped') P.p('hips', 0, -c.H * .1 * env, 0); }
  else { sit(P, c, env); P.r('hips', -.16 * env); P.fk('FL', env).fk('FR', env).lr('F*0', (-.75 - .22 * q) * env, 0, -.2 * env).lr('F*1', (-.75 - .15 * q) * env, 0, 0); }
}
function sit(P, c, k) { P.p('hips', 0, -c.H * .52 * k, -.02 * k).r('hips', -.58 * k).r('chest', .1 * k).r('neck', .22 * k).r('head', .3 * k).r('tail0', .6 * k).lr('B*0', 0, 0, 0); P.foot('BL', .025 * k, 0, .1 * k).foot('BR', -.025 * k, 0, .1 * k).foot('FL', 0, 0, -.05 * k).foot('FR', 0, 0, -.05 * k); }
function lie(P, c, k) {
  if (c.g === 'quad' || c.g === 'hop') { P.p('hips', 0, -c.H * .7 * k, 0).foot('FL', .01, 0, .13 * k).foot('FR', -.01, 0, .13 * k).foot('BL', .04 * k, 0, .1 * k).foot('BR', -.04 * k, 0, .1 * k); if (c.m === 'giraffe') P.r('neck0', .35 * k).r('neck1', .35 * k).r('neck2', .3 * k); else nod(P, .5 * k); P.lr('ear*', .25 * k, 0, 0); P.chain('trunk', i => [i ? .1 : -.4 * k, .25 * k, 0]); }
  else if (c.g === 'biped' || c.g === 'squirrel') { P.p('hips', 0, -c.H * (c.g === 'biped' ? .62 : .2) * k, 0).foot('BL', .02, .0, .1 * k).foot('BR', -.02, .0, .1 * k).r('chest', .15 * k).r('head', .32 * k, 0, .2 * k); arms(P, -.35 * k, 0, 0, -.5 * k); }
  else if (c.g === 'bird') P.p('hips', 0, -.055 * k, 0).r('head', .28 * k, .5 * k, .1 * k);
  else if (c.g === 'crawl') { P.p('hips', 0, -.055 * k, 0).r('head', .1 * k); P.chain('tail', () => [0, .3 * k, 0]); }
  else if (c.g === 'snake') { coil(P, k); neckUp(P, .45 * k, .5 * k); P.p('tongue', 0, 0, -.085); }
  else { P.p('hips', 0, -.07 * k, 0); }
}
const ACT = {
  idle: (P, t, c) => IDLE[c.g](P, t, c), walk: (P, t, c) => WALK[c.g](P, t, c),
  sit: (P, t, c) => { IDLE[c.g](P, t, c); if (c.sit) sit(P, c, 1); },
  sleep: (P, t, c) => { lie(P, c, 1); const b = sin(t * 1.5); P.r('chest', b * .03).p('hips', 0, b * .006, 0); P.sq += b * .018; blink(P, .93); },
  eat: (P, t, c, u) => { if (c.g !== 'snake') IDLE[c.g](P, t, c); eat(P, t, c, u); },
  // погладили: жмурится, ластится
  pat: (P, t, c, u) => { IDLE[c.g](P, t, c); const k = bell(u, .15, .8); happy(P, k); nod(P, -.12 * k, 0, .28 * k * sin(t * 5)); P.sq -= .05 * k * abs(sin(t * 7)); tailWave(P, c, t, 3, .35 * k); P.lr('ear*', .3 * k, 0, 0); if (c.arms) arms(P, -.4 * k, 0, .2 * k, -.6 * k); if (c.g === 'bird') wings(P, c, .35 * k * (1 + sin(t * 18))); if (c.g === 'snake') P.r('fr2', 0, .2 * k * sin(t * 5)); },
  yes: (P, t, c, u) => { IDLE[c.g](P, t, c); const v = fr(u * 2); jump(P, c, v, .25, .7, .13); nod(P, .22 * sin(u * TAU * 2)); if (c.arms) arms(P, 0, 0, 2.2 * bell(u, .15, .8)); if (c.g === 'bird') wings(P, c, .8 * bell(u, .1, .85) * abs(sin(t * 14))); tailWave(P, c, t, 3, .3); drak(P, c, .8 * bell(u, .15, .8), .4 * sin(t * 14)); },
  sad: (P, t, c, u) => { IDLE[c.g](P, t, c); const k = bell(u, .18, .82); nod(P, .5 * k, .22 * k * sin(t * 4)); P.p('hips', 0, -c.H * .16 * k, 0).lr('ear*', .55 * k, 0, 0); P.sq -= .05 * k; P.s('eyeL', -.4 * k).s('eyeR', -.4 * k); P.r('tail0', -.4 * k); if (c.g === 'snake') P.r('fr2', .3 * k).r('fr3', .25 * k); if (c.jaw) P.r('jaw', 0); },
  // удивился: подпрыгнул, замер с поднятой головой, уши торчком
  wow: (P, t, c, u) => { IDLE[c.g](P, t, c); const k = bell(u, .1, .8); jump(P, c, Math.min(1, u * 2.6), .2, .8, .2); nod(P, -.34 * k, 0, .14 * k * sin(t * 3)); P.lr('ear*', -.35 * k, 0, 0); if (c.arms) arms(P, 0, 0, 1.5 * k); if (c.g === 'bird') wings(P, c, .9 * k * abs(sin(t * 12))); if (c.jaw) P.r('jaw', .35 * k); P.r('tail0', .4 * k); },
  joy: (P, t, c, u) => { IDLE[c.g](P, t, c); jump(P, c, fr(u * 3), .22, .72, .22); if (u > .33 && u < .67) P.r('root', 0, TAU * ss(.38, .6, u), 0); tailWave(P, c, t, 3.4, .45); happy(P, .5); if (c.arms) arms(P, 0, 0, 2.3 + .3 * sin(t * 12)); if (c.g === 'bird') wings(P, c, 1.1 * abs(sin(t * 13))); if (c.jaw) P.r('jaw', .3); P.chain('trunk', i => [-.55, 0, 0]); drak(P, c, 1, .55 * sin(t * 16)); },
};

/* ---------- трюки: [длительность, поза(P, t, c, u)] ---------- */
const base = (P, t, c) => IDLE[c.g](P, t, c);
const dance = (P, t, c, u) => { const k = bell(u, .08, .92), f = t * TAU * 1.7; P.p('hips', .035 * sin(f / 2) * k, -c.H * .12 * abs(sin(f / 2)) * k, 0).r('hips', 0, .16 * sin(f / 2) * k, .12 * sin(f / 2) * k).r('chest', 0, -.22 * sin(f / 2) * k, -.16 * sin(f / 2) * k); nod(P, .14 * sin(f) * k, 0, .14 * sin(f / 2) * k); return [k, f]; };
const flip = dir => [1.5, (P, t, c, u) => { base(P, t, c); const v = jump(P, c, u, .24, .74, c.big ? .42 : .5); if (v > 0) { tumble(P, c, 'x', dir * TAU * ss(.05, .95, v)); const k = sin(v * PI); nod(P, .4 * k); P.r('spine', .3 * k).r('chest', .3 * k); if (c.arms) arms(P, -1.2 * k, 0, 0, -1 * k); if (c.g === 'bird') wings(P, c, 1.2 * k); P.chain('tail', i => [.18 * k, 0, 0]); } }];
const hind = (P, c, k) => { P.r('hips', -.66 * k).r('spine', -.26 * k).r('chest', -.2 * k).p('hips', 0, -c.H * .03 * k, -c.L * .1 * k).r('neck', .35 * k).r('head', .62 * k).r('neck0', .3 * k).r('neck1', .2 * k).r('tail0', .95 * k); P.fk('FL', k).fk('FR', k); P.lr('F*0', .25 * k, 0, 0).lr('F*1', 1.05 * k, 0, 0); };
// заметил → крадётся → виляет → прыгает дугой → прижал лапами; dive — вместо приземления ныряет
function stalk(P, t, c, u, dive = 0) {
  base(P, t, c); const see = bell(u, .05, .1, 0, .15), low = bell(u, .19, .48, .12, .5), creep = bell(u, .16, .32, .13, .35), wig = bell(u, .39, .47, .36, .5), v = clamp((u - .5) / .12, 0, 1), air = u > .5 && u < .62, pin = dive ? 0 : bell(u, .635, .72, .615, .77), Z = c.L + .3, top = dive ? .5 : .34;
  if (creep > .01) { const q = P.ph; P.ph = fr(u * 15); stepLegs(P, .13 * creep, c.H * .22, .7, [['BL', 0], ['FL', .25], ['BR', .5], ['FR', .75]]); P.r('chest', 0, 0, .09 * sin(P.ph * TAU) * creep); P.ph = q; }
  P.p('root', 0, 0, .06 * ss(.14, .34, u) - .05 * bell(u, .44, .48, .36, .54) + .2 * ss(.5, .62, u) - .26 * ss(.9, .985, u)).p('hips', .02 * sin(t * 17) * wig, -c.H * .3 * low, 0).r('hips', .1 * wig, .13 * sin(t * 17) * wig, 0); nod(P, -.22 * see - .04 * low); P.lr('ear*', -.22 * (see + low), 0, 0); P.chain('tail', q => [q ? 0 : .2 * low, .3 * sin(t * (wig > .1 ? 17 : 5) - q * .8) * (low + see), 0]);
  if (air) { const h = 4 * v * (1 - v); P.air = top * h; P.p('root', 0, top * h, 0); if (!dive) P.r('root', -.5 * cos(v * PI) + .1 * v); P.foot('FL', .01, .08 * h, .11 * (1 - v * .3)).foot('FR', -.01, .08 * h, .11 * (1 - v * .3)).foot('BL', 0, .02, -.15 * h).foot('BR', 0, .02, -.15 * h); P.sq += .1 * h; P.lr('ear*', .5 * h, 0, 0); }
  P.p('hips', 0, -c.H * .1 * pin, 0).r('hips', .16 * pin).r('chest', .05 * pin); P.foot('FL', -.015 * pin, 0, .07 * pin).foot('FR', .015 * pin, .05 * bell(u, .69, .73, .66, .76), .07 * pin); nod(P, .34 * pin, .26 * sin(t * 9) * bell(u, .68, .73, .66, .76)); if (!dive) P.sq -= .1 * bell(u, .625, .63, .61, .68);
  const hop = clamp((u - .9) / .08, 0, 1); P.p('root', 0, .07 * 4 * hop * (1 - hop), 0); if (hop > 0 && hop < 1) P.air = .28 * hop * (1 - hop);
  return { Z, low, v, run: ss(.55, .6, u) };
}
const TR = {
  paw: [2.6, (P, t, c, u) => { base(P, t, c); const k = bell(u, .22, .82), w = bell(u, .34, .72, .22, .82); sit(P, c, k); P.fk('FR', w).r('FR0', (-1.35 + .22 * sin(t * 11)) * w, -.15 * w, 0).r('FR1', (-.2 - .3 * sin(t * 11)) * w).r('FR2', -.5 * w); nod(P, 0, 0, .22 * w); tailWave(P, c, t, 2.6, .3 * k); }],
  stretch: [3, (P, t, c, u) => { base(P, t, c); const a = bell(u, .15, .42, 0, .56), b = bell(u, .66, .82, .5, 1); P.p('hips', 0, .0, -.05 * a + .05 * b).r('hips', .42 * a - .16 * b).r('spine', .1 * a).r('chest', .1 * a); nod(P, -.75 * a - .3 * b); P.foot('FL', 0, 0, .12 * a).foot('FR', 0, 0, .12 * a).foot('BL', 0, 0, -.1 * b).foot('BR', 0, 0, -.1 * b); P.r('tail0', .4 * a); happy(P, a); }],
  // охота у каждого своя: кошка — мышка-хитрюга, лиса ныряет в сугроб, лев гоняет мяч, тигр ловит бабочку
  pounce: [5.2, (P, t, c, u) => {
    const { Z, low, run } = stalk(P, t, c, u), puz = bell(u, .78, .86, .74, .9), on = u > .735, off = ss(.88, .97, u), s = 1.35 * ss(0, .04, u) * (1 - ss(.95, 1, u)); nod(P, -.12 * puz, 0, .26 * puz); if (u > .74 && u < .9) P.s('eyeL', .16).s('eyeR', .16);
    P.item('mouse', on ? { at: 'crown', y: -.012 + .2 * 4 * off * (1 - off) - .1 * off, z: -.02 - .34 * off, s: s * ss(.735, .755, u), ry: off > 0 ? PI : .5 * sin(t * 2.2), rz: .1 * sin(t * 13) } : { z: Z + .1 * sin(t * 1.3) * (1 - low), x: 0, ry: u < .5 ? 1.2 + .4 * sin(t * 6) : 0, s: s * (1 - run), y: .012 * abs(sin(t * 14)) * (u < .14 ? 1 : 0) });
  }],
  // прислушалась к снегу → взлетела свечкой → нырнула носом в сугроб → лапы болтаются → вынырнула в снежной шапке
  snowdive: [5.8, (P, t, c, u) => {
    const { Z, v } = stalk(P, t, c, u, 1), stuck = ss(.595, .625, u) * (1 - ss(.755, .785, u)), hear = bell(u, .05, .3, .01, .36), cap = u > .77, sh = bell(u, .885, .925, .87, .95), pop = clamp((u - .755) / .05, 0, 1);
    nod(P, .1 * hear, 0, .38 * sin(u * 34) * hear); P.lr('ear*', -.25 * hear, 0, 0).r('earL', .3 * sin(t * 9) * hear);
    if (v > 0 && v < 1) P.r('root', -.75 * cos(v * PI * .92) + .1 * v); P.r('root', .8 * stuck).p('root', 0, .1 * stuck + .16 * 4 * pop * (1 - pop), .02 * stuck); nod(P, .3 * stuck);
    for (const [n, q] of [['BL', 0], ['BR', PI]]) P.foot(n, 0, (.05 + .05 * sin(t * 15 + q)) * stuck, (-.09 + .07 * sin(t * 15 + q)) * stuck, -.5 * stuck); tailWave(P, c, t, 3.2, .5 * stuck);
    const pr = bell(u, .81, .86, .78, .88); nod(P, -.14 * pr, 0, .1 * sin(t * 5) * pr); happy(P, .85 * pr); nod(P, 0, 0, .55 * sin(t * 36) * sh); P.lr('ear*', .5 * sh, 0, 0); P.chain('tail', i => [0, .3 * sin(t * 30 - i) * sh, 0]);
    P.crumb = stuck > .5 && u < .7 ? 1 : 0; P.col = 0xffffff;
    P.item('snow', { z: Z + .12, x: .006 * sin(t * 40) * hear, s: 1.5 * ss(0, .04, u) * (1 - ss(.94, 1, u)), h: (1 + .06 * sin(t * 13) * hear) * (1 - .3 * ss(.6, .64, u) - .2 * ss(.76, .8, u)) });
    if (cap) P.item('snowcap', { at: 'crown', y: -.03 - .02 * sh + .5 * ss(.92, .97, u) * (1 - ss(.92, .97, u)) * 4 * .1, x: .32 * ss(.915, .97, u), z: -.01, rz: -1.6 * ss(.915, .97, u) + .1 * sin(t * 5) * pr, s: 1.15 * (1 - ss(.95, .98, u)) });
  }],
  // прижал мяч — тот выстрелил вверх и вернулся на макушку; держит баланс и отбивает
  ballhunt: [5.6, (P, t, c, u) => {
    const { Z, low } = stalk(P, t, c, u), up = clamp((u - .625) / .075, 0, 1), dn = clamp((u - .7) / .07, 0, 1), bal = bell(u, .79, .885, .765, .905), out = clamp((u - .9) / .09, 0, 1), look = bell(u, .66, .74, .64, .78), land = bell(u, .775, .78, .77, .81), f = t * 7;
    nod(P, -.42 * look - .1 * bal + .4 * bell(u, .9, .91, .885, .95), 0, .13 * sin(f) * bal); P.r('chest', 0, 0, -.08 * sin(f) * bal).p('hips', .014 * sin(f) * bal, -c.H * .12 * land, 0); P.sq -= .07 * land; if (look > .1) P.s('eyeL', .16 * look).s('eyeR', .16 * look); happy(P, .7 * bal); if (bal > .5) P.foot('FR', 0, .07 * bal, .03 * bal);
    const s = ss(0, .04, u) * (1 - ss(.965, 1, u)); P.item('ball', u < .7 ? { z: Z + .035 * sin(t * 2.6) * (1 - low), y: .1 + 1.45 * (1 - (1 - up) * (1 - up)), rx: .5 * sin(t * 2.6) + up * 5, s: s * (1 - .18 * bell(u, .62, .63, .6, .65)) } : u < .9 ? { at: 'crown', y: .085 + .55 * (1 - dn * dn) + .05 * land, x: .02 * sin(f + .6) * bal, ry: t * 5, rx: .3, s } : { at: 'crown', y: .085 + .5 * out - 1.7 * out * out, z: .75 * out, rx: out * 9, s });
  }],
  flyhunt: [5.2, (P, t, c, u) => {
    const { Z, run } = stalk(P, t, c, u), puz = bell(u, .78, .86, .74, .9), on = u > .735, off = ss(.88, .97, u), s = 1.35 * ss(0, .04, u) * (1 - ss(.95, 1, u)); nod(P, -.12 * puz, 0, .2 * puz * sin(t * 3)); if (u > .74 && u < .9) P.s('eyeL', .16).s('eyeR', .16);
    P.item('fly', on ? { at: 'nose', y: .015 + .4 * off, x: .2 * off, z: 0, s, w: .7 + .55 * sin(t * (off > 0 ? 34 : 6)), rx: -.3 } : { x: .05 * sin(t * 3) + .22 * run, y: .13 + .03 * sin(t * 5) + .42 * run, z: Z + .04 * sin(t * 2.3) - .15 * run, s, ry: t, w: .3 + .9 * sin(t * 30) });
  }],
  chase: [2.6, (P, t, c, u) => { const k = bell(u, .1, .9), a = TAU * 2 * ss(.02, .98, u); P.ph = fr(u * 7); WALK[c.g](P, t, c); P.r('root', 0, a, 0).r('spine', 0, .3 * k, 0).r('chest', 0, .35 * k, 0).r('head', 0, .4 * k, 0); P.chain('tail', () => [0, .16 * k, 0]); }],
  backflip: flip(-1), frontflip: flip(1),
  // кувырок вперёд: собрался в клубок → перекатился → сел, голова кружится
  rollover: [3.8, (P, t, c, u) => {
    base(P, t, c); const tuck = bell(u, .2, .46, .07, .54), a = TAU * (ss(.17, .36, u) * .55 + ss(.27, .5, u) * .45), st = bell(u, .55, .82, .47, .93), dz = bell(u, .56, .76, .5, .86);
    tumble(P, c, 'x', a); P.p('root', 0, 0, -.2 * ss(0, .12, u) + .42 * ss(.17, .5, u) - .22 * ss(.86, .99, u)); P.p('hips', 0, -c.H * .3 * tuck, 0).r('hips', -.3 * tuck).r('spine', .42 * tuck).r('chest', .5 * tuck).r('neck', .45 * tuck).r('head', .6 * tuck); P.chain('tail', () => [.35 * tuck, 0, 0]);
    c.legs.forEach(l => P.foot(l.n, 0, c.H * .62 * tuck, (l.n[0] === 'F' ? -.5 : .55) * c.L * tuck, .5 * tuck)); P.sq += .07 * bell(u, .24, .4, .17, .48) - .1 * bell(u, .52, .53, .5, .6);
    sit(P, c, st); P.r('head', .2 * sin(t * 6) * dz, 0, .24 * cos(t * 6) * dz).r('chest', .05 * sin(t * 6 - .6) * dz, 0, .07 * cos(t * 6 - .6) * dz); happy(P, Math.max(tuck, .55 * dz)); P.lr('ear*', .4 * tuck, 0, 0); const h = clamp((u - .87) / .11, 0, 1); P.p('root', 0, .05 * 4 * h * (1 - h), 0);
  }],
  // пузом кверху: завалился на спину, ёрзает, дрыгает лапами
  bellyup: [4.6, (P, t, c, u) => {
    base(P, t, c); const k = bell(u, .1, .9, .0, 1), a = PI * ss(.1, .27, u) + PI * ss(.77, .92, u), up = bell(u, .27, .76, .16, .85), f = t * 8; lie(P, c, k * .7); P.r('root', 0, .25 * sin(t * 4) * up, a + .24 * sin(f * .8) * up).p('root', .1 * sin(a), 0, 0); P.r('hips', 0, .2 * sin(f * .8) * up, 0).r('chest', 0, -.22 * sin(f * .8) * up, 0);
    c.legs.forEach((l, i) => { const F = l.n[0] === 'F'; P.foot(l.n, 0, c.H * (.42 + .16 * sin(f + i * 1.7)) * up, (F ? -.06 : .05) * up + .05 * sin(f + i * 1.7) * up, -.9 * up); }); nod(P, -.45 * up, .22 * sin(f * .5) * up, .3 * sin(f * .5) * up); P.lr('ear*', 0, 0, -.4 * up); tailWave(P, c, t, 2.4, .4 * up); happy(P, up * (.7 + .3 * sin(f * .4))); P.p('root', 0, 0, 0);
  }],
  beg: [2.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .22, .82); hind(P, c, k); P.r('FL1', .35 * sin(t * 12) * k).r('FR1', -.35 * sin(t * 12) * k).r('hips', 0, 0, .05 * sin(t * 5) * k); P.chain('trunk', i => [-.6 * k, 0, 0]); }],
  roar: [2.4, (P, t, c, u) => { base(P, t, c); const a = bell(u, .15, .2, 0, .32), k = bell(u, .38, .78, .28, .95); P.r('chest', .15 * a - .14 * k).p('hips', 0, -c.H * .1 * a, 0); nod(P, .35 * a - .5 * k + .025 * sin(t * 60) * k); P.s('head', .13 * k + .012 * sin(t * 55) * k); blink(P, .75 * k); P.chain('tail', i => [.1 * k, 0, 0]); }],
  megaroar: [3.4, (P, t, c, u) => { base(P, t, c); const k = bell(u, .3, .85, .12, .97); hind(P, c, k); P.r('head', -.75 * k + .03 * sin(t * 60) * k).s('head', .2 * k + .015 * sin(t * 55) * k); P.r('FL0', -.3 * k + .3 * sin(t * 9) * k).r('FR0', -.3 * k - .3 * sin(t * 9) * k); blink(P, .8 * k); }],
  shake: [1.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .15, .8), s = t * 34; P.r('hips', 0, 0, .13 * sin(s - 1.6) * k).r('chest', 0, 0, .16 * sin(s - .8) * k).p('hips', 0, -c.H * .1 * k, 0); nod(P, .15 * k, 0, .42 * sin(s) * k); P.lr('ear*', 0, 0, .35 * sin(s - .5) * k); P.chain('tail', i => [0, .4 * sin(s - 2 - i) * k, 0]); blink(P, .9 * k); }],
  bearDance: [3.6, (P, t, c, u) => { base(P, t, c); const k = bell(u, .14, .88); hind(P, c, k); const f = t * TAU * 1.1; P.r('hips', 0, .3 * sin(f) * k, .14 * sin(f) * k).p('hips', .05 * sin(f) * k, -.03 * abs(sin(f)) * k, 0); P.r('FL0', -.6 * sin(f * 2) * k).r('FR0', .6 * sin(f * 2) * k).r('head', 0, 0, .2 * sin(f) * k); }],
  munch: [5.6, (P, t, c, u) => { if (c.g !== 'snake') base(P, t, c); eat(P, t, c, u); }],
  kungfu: [3, (P, t, c, u) => { base(P, t, c); const k = bell(u, .12, .9); hind(P, c, k); const a = bell(u, .3, .34, .24, .42), b = bell(u, .48, .52, .42, .6), d = bell(u, .7, .75, .62, .84); P.r('FL0', -.9 * a * k).r('FL1', -1 * a).r('FR0', -.9 * b).r('FR1', -1 * b).r('chest', 0, -.5 * a + .5 * b, 0); P.foot('BR', 0, .26 * d, .26 * d, -.7 * d).r('hips', -.25 * d, 0, .15 * d); }],
  // колесо: замах → рука-рука-нога-нога, руки держат вес, ноги врозь → «та-дам!»
  cartwheel: [3, (P, t, c, u) => {
    base(P, t, c); const up = bell(u, .15, .9, .04, .98), wh = bell(u, .3, .66, .22, .76), a = TAU * (ss(.22, .56, u) * .5 + ss(.38, .72, u) * .5), side = ss(.0, .16, u) - 2 * ss(.24, .72, u) + ss(.9, 1, u), lean = bell(u, .14, .18, .05, .25), ta = bell(u, .78, .88, .72, .95);
    if (c.arms) { arms(P, 0, 0, (2.45 + .12 * sin(t * 14) * ta) * up, 0); for (const s of [1, -1]) for (const q of ['1', '2']) P.p('F' + (s > 0 ? 'L' : 'R') + q, s * .93 * c.reach * wh, -.36 * c.reach * wh, 0); } else { hind(P, c, up); P.lr('F*0', -2.15 * up, 0, .8 * up).lr('F*1', -1 * up, 0, 0); for (const l of ['FL', 'FR']) for (const q of ['1', '2']) P.p(l + q, 0, -c.reach * wh, 0); }
    P.fk('BL', wh).fk('BR', wh).lr('B*0', 0, 0, (c.arms ? .75 : .5) * wh); tumble(P, c, 'z', a); P.p('root', .24 * side, 0, 0); P.r('hips', 0, 0, .1 * lean).r('chest', 0, 0, .14 * lean); nod(P, 0, 0, -.14 * wh); P.sq += .06 * wh - .12 * bell(u, .73, .74, .7, .8); P.p('root', 0, 0, 0);
    P.r('chest', -.12 * ta).r('head', -.1 * ta); happy(P, .85 * ta); if (c.wo) P.open = ta;
  }],
  trumpet: [2.6, (P, t, c, u) => { base(P, t, c); const k = bell(u, .22, .8); nod(P, -.4 * k); P.chain('trunk', i => [(-.62 - (i > 2 ? .25 : 0)) * k, 0, .03 * sin(t * 40) * k * i]); P.lr('ear*', 0, -.7 * k, 0); P.foot('FR', 0, .1 * k, .05 * k); P.r('head', .015 * sin(t * 50) * k); }],
  earflap: [2.2, (P, t, c, u) => { base(P, t, c); const k = bell(u, .1, .9); P.lr('ear*', 0, (-.5 + .75 * sin(t * 17)) * k, 0); nod(P, -.1 * k); happy(P, k); P.sq += .02 * sin(t * 17) * k; }],
  trunkspin: [2.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .15, .85), f = u * TAU * 5; nod(P, -.3 * k); P.r('trunk0', -.7 * k + .35 * sin(f) * k, .5 * cos(f) * k).chain('trunk', i => i ? [.2 * sin(f - i * .5) * k - .1 * k, .3 * cos(f - i * .5) * k, 0] : [0, 0, 0]); }],
  dumbo: [4, (P, t, c, u) => { base(P, t, c); const k = bell(u, .3, .74, .1, .92), f = t * 21; P.lr('ear*', 0, (-.3 + .95 * sin(f)) * bell(u, .06, .9), 0); P.p('root', .12 * sin(t * 2) * k, (.4 + .03 * sin(f)) * k, 0).r('root', -.18 * k, 0, .14 * sin(t * 2) * k); c.legs.forEach((l, i) => P.foot(l.n, 0, .03 * k * sin(t * 6 + i), .05 * sin(t * 6 + i * 1.6) * k)); P.chain('trunk', i => [-.45 * k, 0, 0]); happy(P, k); P.sq += .05 * k; }],
  neckwave: [2.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .15, .85), f = t * 5; P.r('neck0', 0, 0, .3 * sin(f) * k).r('neck1', 0, 0, .22 * sin(f - .4) * k).r('neck2', 0, 0, .18 * sin(f - .8) * k).r('head', 0, 0, -.3 * sin(f - 1) * k); happy(P, k * .7); }],
  graze2: [3.2, (P, t, c, u) => { base(P, t, c); const k = bell(u, .3, .75); P.foot('FL', .1 * k, 0, .08 * k).foot('FR', -.1 * k, 0, .08 * k).p('hips', 0, -.05 * k, 0).r('hips', .28 * k).r('neck0', .7 * k).r('neck1', .55 * k).r('neck2', .3 * k).r('head', (-.55 + .08 * sin(t * 12)) * k); }],
  necksnake: [3.2, (P, t, c, u) => { base(P, t, c); const k = bell(u, .12, .88), f = t * 7; P.r('neck0', .3 * sin(f) * k, .2 * sin(f / 2) * k).r('neck1', .42 * sin(f - 1.1) * k).r('neck2', .42 * sin(f - 2.2) * k).r('head', -.45 * sin(f - 2.8) * k); P.p('hips', 0, .012 * sin(f) * k, 0); }],
  heli: [3.4, (P, t, c, u) => { base(P, t, c); const k = bell(u, .22, .8), f = u * TAU * 5, l = bell(u, .4, .7, .26, .84); for (const b of ['neck0', 'neck1', 'neck2']) P.r(b, .26 * sin(f) * k, 0, .26 * cos(f) * k); P.r('head', -.5 * sin(f) * k, 0, -.5 * cos(f) * k); P.p('root', 0, .2 * l, 0).r('root', 0, 0, .05 * sin(f) * k); c.legs.forEach((q, i) => P.foot(q.n, 0, 0, .06 * sin(t * 9 + i * 1.6) * l)); }],
  hops: [2, (P, t, c, u) => { base(P, t, c); const n = Math.floor(u * 4), v = jump(P, c, fr(u * 4), .2, .74, .2 + .05 * (n % 2)); if (v > 0) P.r('root', 0, 0, (n % 2 ? .22 : -.22) * sin(v * PI)); if (c.g === 'bird') wings(P, c, .9 * abs(sin(t * 16))); }],
  butt: [2.4, (P, t, c, u) => { base(P, t, c); const a = bell(u, .22, .42, .02, .5), b = bell(u, .56, .62, .46, .9), f = t * 16; P.p('root', 0, 0, -.12 * a + .2 * b).p('hips', 0, -c.H * .12 * a, -.03 * a); nod(P, .75 * Math.max(a, b)); P.foot('FR', 0, .05 * a * (1 + sin(f)), .06 * a * sin(f)); P.sq -= .08 * bell(u, .58, .6, .54, .7); }],
  spinjump: [1.6, (P, t, c, u) => { base(P, t, c); const v = jump(P, c, u, .24, .76, .42); if (v > 0) { P.r('root', 0, TAU * 2 * ss(.02, .98, v), 0); const k = sin(v * PI); drak(P, c, k, 0); if (c.arms) arms(P, 0, 0, 1.3 * k); if (c.g === 'bird') wings(P, c, .9 * k); } happy(P, .6); }],
  washup: [3, (P, t, c, u) => { base(P, t, c); const k = bell(u, .14, .88), f = t * 11; P.r('hips', -.5 * k).p('hips', 0, .02 * k, -.01 * k).r('head', (.35 + .1 * sin(f)) * k, .2 * sin(f / 3) * k); P.fk('FL', k).fk('FR', k); P.lr('F*0', -1.05 * k, 0, -.2 * k).r('FL1', (-.9 + .4 * sin(f)) * k).r('FR1', (-.9 - .4 * sin(f)) * k); happy(P, k); }],
  binky: [1.7, (P, t, c, u) => { base(P, t, c); const v = jump(P, c, u, .22, .74, .52); if (v > 0) { const k = sin(v * PI); P.r('root', 0, 0, .35 * sin(v * TAU)).r('hips', .5 * k, .7 * k, .3 * k).r('chest', 0, -.8 * k, -.3 * k).r('head', -.2 * k, -.4 * k); P.foot('BL', 0, .03, -.16 * k).foot('BR', 0, .08, -.16 * k); P.lr('ear*', .5 * k, 0, .5 * k); } }],
  earheli: [3.2, (P, t, c, u) => { base(P, t, c); const k = bell(u, .25, .8, .06, .95), f = t * 24, l = bell(u, .45, .7, .3, .86); P.r('earL', .55 * sin(f) * k, 0, -.55 * cos(f) * k - .3 * k).r('earR', .55 * sin(f + PI) * k, 0, -.55 * cos(f + PI) * k + .3 * k); P.lr('ear*1', .3 * k, 0, 0); P.p('root', 0, .3 * l + .02 * sin(t * 5) * l, 0); c.legs.forEach((q, i) => P.foot(q.n, 0, .02 * l * sin(t * 8 + i), .02 * l)); happy(P, l); }],
  drum: [2.6, (P, t, c, u) => { base(P, t, c); const k = bell(u, .12, .9), f = t * 15; P.r('chest', -.2 * k).r('head', -.25 * k); P.r('FL0', -.75 * k + .22 * sin(f) * k, 0, -.55 * k).r('FR0', -.75 * k - .22 * sin(f) * k, 0, .55 * k).lr('F*1', -1.35 * k, 0, 0); P.p('hips', .02 * sin(f / 3) * k, -.02 * abs(sin(f / 3)) * k, 0); P.s('chest', .05 * k); }],
  monkeyDance: [3.6, (P, t, c, u) => { base(P, t, c); const [k, f] = dance(P, t, c, u); P.r('FL0', 0, 0, (1.9 + .75 * sin(f / 2)) * k).r('FR0', 0, 0, (-1.9 + .75 * sin(f / 2)) * k).r('FL1', 0, 0, .5 * sin(f) * k).r('FR1', 0, 0, .5 * sin(f) * k); P.foot('BL', 0, .06 * Math.max(0, sin(f / 2)) * k, 0).foot('BR', 0, .06 * Math.max(0, -sin(f / 2)) * k, 0); happy(P, .4 * k); }],
  hug: [2.8, (P, t, c, u) => { base(P, t, c); const o = bell(u, .22, .36, .04, .5), h = bell(u, .56, .84, .42, .98); arms(P, -1.25 * (o + h * .95), 0, 1.0 * o - .55 * h, -.3 * h); P.r('head', 0, 0, .28 * h).r('chest', .1 * h); happy(P, h); P.r('hips', 0, 0, .08 * sin(t * 5) * h); }],
  headroll: [3.6, (P, t, c, u) => { base(P, t, c); const k = bell(u, .25, .74, .02, .82), w = bell(u, .84, .88, .78, 1); lie(P, c, k * .8); P.r('head', .15 * sin(t * 2) * k, 0, .15 * sin(t * 1.4) * k); blink(P, .93 * k); jump(P, c, u, .8, .92, .1); arms(P, -2 * w, 0, .4 * w); }],
  juggle: [3.6, (P, t, c, u) => { base(P, t, c); const k = bell(u, .1, .92), f = t * 2.1, v = fr(f), sd = Math.floor(f) % 2 ? 1 : -1; P.s('prop', k).p('prop', sd * (.09 - .18 * v) * k, (-.13 + 1.25 * v * (1 - v)) * k, .03 * k).r('prop', v * 9); nod(P, (-.1 - .3 * sin(v * PI)) * k, sd * (.2 - .4 * v) * k); P.r('FL0', (-.45 - .4 * bell(v, .02, .1, -.1, .3) * (sd > 0 ? 1 : 0)) * k).r('FR0', (-.45 - .4 * bell(v, .02, .1, -.1, .3) * (sd < 0 ? 1 : 0)) * k); }],
  tailwag: [2.6, (P, t, c, u) => { base(P, t, c); const k = bell(u, .1, .9), f = t * 12; P.r('hips', 0, .12 * sin(f) * k, 0).chain('tail', i => [0, 0, .24 * sin(f - i * .5) * k]); P.r('head', 0, .1 * sin(f / 2) * k); happy(P, .5 * k); }],
  flap: [2, (P, t, c, u) => { base(P, t, c); const k = bell(u, .1, .9), f = t * 22; wings(P, c, (.9 + .75 * sin(f)) * k, .4 * sin(f - .8) * k); P.p('root', 0, (.05 + .02 * sin(f)) * bell(u, .4, .65, .25, .8), 0).r('chest', -.12 * k); nod(P, -.15 * k); }],
  penguinDance: [3.6, (P, t, c, u) => { base(P, t, c); const [k, f] = dance(P, t, c, u); P.r('FL0', 0, 0, (.8 + .6 * sin(f)) * k).r('FR0', 0, 0, (-.8 + .6 * sin(f)) * k); P.foot('BL', .02 * k, .045 * Math.max(0, sin(f / 2)) * k, 0).foot('BR', -.02 * k, .045 * Math.max(0, -sin(f / 2)) * k, 0); }],
  belly: [3, (P, t, c, u) => { base(P, t, c); const k = bell(u, .26, .76, .12, .92), s = ss(.28, .52, u) - ss(.52, .76, u); jump(P, c, u, .1, .28, .12); P.r('root', 1.42 * k).p('root', 0, .13 * k, -.25 * k + .34 * s); wings(P, c, 1.1 * k); P.r('head', -1.05 * k); P.fk('BL', k).fk('BR', k); P.lr('B*0', .3 * k + .3 * sin(t * 14) * k, 0, 0); happy(P, k); }],
  penguinSpin: [3, (P, t, c, u) => { base(P, t, c); const k = bell(u, .2, .82), h = c.mid; P.r('root', 0, TAU * 5 * ss(.12, .88, u), 0); P.r('hips', 0, 0, 0); wings(P, c, 1.35 * k); P.p('hips', 0, -.02 * k, 0).foot('BR', 0, .06 * k, .05 * k); P.r('head', -.2 * k); happy(P, k); }],
  peck: [5, (P, t, c, u) => { base(P, t, c); eat(P, t, c, u); }],
  headspin: [2.8, (P, t, c, u) => { base(P, t, c); P.r('head', 0, TAU * ss(.14, .8, u), 0); blink(P, bell(u, .86, .88, .82, .94)); }],
  tilt: [3, (P, t, c, u) => { base(P, t, c); const a = bell(u, .12, .3, .02, .42), b = bell(u, .5, .7, .4, .82); P.r('head', 0, 0, 1.25 * a - 1.25 * b).p('head', -.03 * a + .03 * b, .02 * (a + b), 0); P.s('eyeL', .18 * (a + b)).s('eyeR', .18 * (a + b)); }],
  headspin3: [4, (P, t, c, u) => { base(P, t, c); const k = bell(u, .15, .85); P.r('head', 0, TAU * 3 * ss(.1, .86, u), 0); wings(P, c, (.7 + .5 * sin(t * 15)) * k); P.p('root', 0, .16 * bell(u, .4, .65, .22, .82), 0); }],
  fly: [4, (P, t, c, u) => { base(P, t, c); flight(P, t, c, bell(u, .3, .74, .1, .93)); }],
  headbang: [2.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .1, .9), f = t * 15; P.r('chest', .12 * sin(f) * k).r('neck', .3 * sin(f) * k).r('head', .5 * sin(f - .4) * k).r('crest0', -.5 * sin(f - .9) * k - .4 * k).p('hips', 0, -.02 * abs(sin(f / 2)) * k, 0); }],
  parrotDance: [3.8, (P, t, c, u) => { base(P, t, c); const [k, f] = dance(P, t, c, u); wings(P, c, .5 * k * (1 + sin(f))); P.r('root', 0, .5 * sin(f / 4) * k, 0).r('tail0', 0, .5 * sin(f / 2) * k); P.foot('BL', 0, .06 * Math.max(0, sin(f / 2)) * k, 0).foot('BR', 0, .06 * Math.max(0, -sin(f / 2)) * k, 0); }],
  loop: [3.6, (P, t, c, u) => { base(P, t, c); const k = bell(u, .22, .78, .06, .94); flight(P, t, c, k); const a = -TAU * ss(.36, .7, u), q = ss(.3, .4, u) * (1 - ss(.66, .76, u)); P.r('root', a).p('root', 0, .2 * (1 - cos(a)) * q - c.mid * (cos(a) - 1), .16 * sin(a) * q - c.mid * sin(a)); }],
  pushups: [2.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .1, .92), v = (.5 - .5 * cos(t * 9)) * k; P.p('hips', 0, (-.045 + .1 * v) * k, 0).r('hips', -.12 * v).r('head', -.2 * v); }],
  tongueless: [2.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .14, .8, .04, .88); P.p('hips', 0, -.055 * k, 0).r('head', .16 * k); blink(P, .95 * bell(u, .2, .6, .1, .68)); P.r('eyeL', 0, 0, 0); P.chain('tail', i => [0, .42 * k, 0]); P.r('spine', 0, .25 * k).r('chest', 0, .3 * k).r('neck', 0, .3 * k); }],
  rainbow: [4, (P, t, c, u) => { base(P, t, c); const k = bell(u, .12, .88), f = t * 5; P.hue = k; P.r('hips', 0, .2 * sin(f) * k).r('chest', 0, -.25 * sin(f) * k); P.chain('tail', i => [.05 * k, .25 * sin(f - i * .7) * k, 0]); P.p('hips', 0, .02 * abs(sin(f)) * k, 0); }],
  snap: [2.2, (P, t, c, u) => { base(P, t, c); let o = 0; for (const [a, b] of [[.18, .3], [.42, .52], [.62, .72]]) o += ss(a - .1, b - .02, u) * (1 - ss(b, b + .035, u)); P.r('jaw', .95 * o).r('head', -.4 * o).r('neck', -.15 * o).p('root', 0, 0, .05 * o); P.sq -= .03 * o; }],
  crocsong: [3.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .1, .9), f = t * 8; P.r('jaw', (.42 + .3 * sin(f)) * k).r('neck', -.35 * k).r('head', (-.25 + .06 * sin(f)) * k, .25 * sin(f / 4) * k, .14 * sin(f / 4) * k).r('hips', 0, .12 * sin(f / 4) * k); P.chain('tail', i => [.1 * k, .18 * sin(f / 2 - i * .6) * k, 0]); happy(P, k); }],
  deathroll: [2.6, (P, t, c, u) => { base(P, t, c); const k = bell(u, .15, .85), a = TAU * 3 * ss(.12, .86, u), h = .13; P.r('root', 0, 0, a).p('root', h * sin(a), h - h * cos(a) + .04 * k, 0); P.r('jaw', .35 * k); c.legs.forEach(l => P.foot(l.n, l.n[1] === 'L' ? -.04 * k : .04 * k, .04 * k, -.05 * k)); P.chain('tail', i => [0, .2 * sin(t * 15 - i) * k, 0]); }],
  cobra: [3.2, (P, t, c, u) => { const k = bell(u, .16, .86), f = t * 4; coil(P, 1, t); neckUp(P, 1 + .22 * k); P.r('fr1', 0, 0, .28 * sin(f) * k).r('fr3', 0, 0, -.3 * sin(f - .6) * k).r('fr5', 0, 0, .22 * sin(f - 1.2) * k).r('head', 0, 0, -.2 * sin(f) * k).s('head', .16 * k); tongue(P, t * 2); }],
  tonguing: [2.4, (P, t, c, u) => { const k = bell(u, .12, .88); coil(P, 1, t); neckUp(P, 1, .55 * k); P.p('tongue', 0, 0, -.085 + .1 * k * (.5 + .5 * sin(t * 26))).s('tongue', .5 * k); P.r('head', .05 * sin(t * 12) * k); P.r('tail6', .1 * k).r('tail7', .2 * sin(t * 40) * k, .3 * sin(t * 40) * k).r('tail8', 0, .3 * sin(t * 40) * k); }],
  spring: [2.8, (P, t, c, u) => { const v = fr(u * 3), a = .3, b = .78, cr = bell(v, a - .02, a, 0, a + .08), air = v > a && v < b ? sin((v - a) / (b - a) * PI) : 0; coil(P, 1, t); neckUp(P, 1 - .55 * cr + .25 * air); P.sq += -.28 * cr + .16 * air; P.p('root', 0, .4 * air, 0).r('root', 0, TAU * (v > a ? ss(a, b, v) : 0), 0).p('tongue', 0, 0, -.085); }],
  hoop: [3.6, (P, t, c, u) => { const k = bell(u, .15, .88), f = t * 9; coil(P, 1, t); neckUp(P, 1); P.r('hips', 0, 0, 0).r('root', .14 * sin(f) * k, 0, .14 * cos(f) * k).r('fr0', -.12 * sin(f) * k, 0, -.12 * cos(f) * k).r('fr2', -.14 * sin(f) * k, 0, -.14 * cos(f) * k); P.r('root', 0, TAU * 3 * ss(.08, .94, u), 0).p('root', 0, .1 * k + .02 * sin(f), 0); tongue(P, t); }],
  eight: [4, (P, t, c, u) => { const k = bell(u, .15, .86), f = t * 5; coil(P, 1 - k, t); neckUp(P, 1 - .25 * k); slither(P, k, f, .75); P.r('fr2', -.2 * k).r('head', 0, 0, .2 * sin(f) * k); P.r('root', 0, .7 * sin(f / 3) * k, 0); tongue(P, t); }],
  wave8: [2.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .15, .85); P.r('hips', -.42 * k).p('hips', 0, .035 * k, -.02 * k); for (const s of ['L', 'R']) for (const i of [0, 1]) P.foot(s + i + '_', (s === 'L' ? 1 : -1) * .03 * k, (.15 + .05 * sin(t * 13 + i * 1.4 + (s === 'L' ? 0 : 1))) * k, .06 * k); happy(P, .3 * k); }],
  spiderDance: [3.8, (P, t, c, u) => { base(P, t, c); const k = bell(u, .1, .9), f = t * 9; P.p('hips', .05 * sin(f / 2) * k, .03 * abs(sin(f / 2)) * k, 0).r('hips', 0, .25 * sin(f / 4) * k, .2 * sin(f / 2) * k).r('tail0', -.35 * k + .2 * sin(f) * k); const d = sin(f / 2) > 0 ? 'L' : 'R', v = abs(sin(f / 2)); P.foot(d + '0_', (d === 'L' ? .04 : -.04) * v * k, .17 * v * k, .02 * k).foot(d + '1_', (d === 'L' ? .05 : -.05) * v * k, .13 * v * k, 0); }],
  scene: [99, (P, t, c, u) => { base(P, t, c); if (c.ov) c.ov(P, t, c); }], // позу задаёт 3D-реакция
  wingspan: [3, (P, t, c, u) => { base(P, t, c); const k = bell(u, .18, .84); drak(P, c, k, (.15 + .3 * sin(t * 9)) * k); P.r('hips', -.16 * k).r('chest', -.1 * k); nod(P, -.12 * k); P.p('root', 0, .03 * Math.max(0, sin(t * 9 + 2)) * k, 0); happy(P, .5 * k); }],
  fire: [3, (P, t, c, u) => { base(P, t, c); const a = bell(u, .22, .3, .04, .4), k = bell(u, .42, .82, .34, .92); P.p('hips', 0, -c.H * (.1 * a + .16 * k), -.04 * a + .02 * k).r('chest', -.2 * a + .1 * k); nod(P, -.55 * a + .1 * k + .02 * sin(t * 45) * k, .32 * sin(u * 16) * k); drak(P, c, .45 * a + .8 * k, .1 * sin(t * 12) * k); P.fire = k; P.smoke = a; P.r('jaw', .6 * k); P.sq += .05 * a; tailWave(P, c, t, 1.5, .3 * k); }],
  dsky: [4.4, (P, t, c, u) => { base(P, t, c); dfly(P, t, c, bell(u, .28, .76, .1, .93)); }],
  inferno: [4.4, (P, t, c, u) => { base(P, t, c); dfly(P, t, c, bell(u, .2, .8, .06, .94), 0); const a = -TAU * ss(.32, .7, u), q = ss(.26, .36, u) * (1 - ss(.68, .78, u)); P.r('root', a).p('root', 0, .18 * (1 - cos(a)) * q + c.mid * (1 - cos(a)), .16 * sin(a) * q - c.mid * sin(a)); P.fire = bell(u, .34, .74, .28, .82); P.r('jaw', .55 * P.fire); }],
  thread: [4.6, (P, t, c, u) => { base(P, t, c); const k = ss(.08, .36, u) * (1 - ss(.7, .94, u)); P.p('root', .05 * sin(t * 1.9) * k, (.62 + .05 * sin(t * 3)) * k, 0).r('root', 0, sin(t * 1.1) * .9 * k, .1 * sin(t * 1.9) * k); P.th = ss(.05, .1, u) * (1 - ss(.92, .97, u)); c.legs.forEach((l, i) => P.foot(l.n, 0, (-.02 + .025 * sin(t * 5 + i)) * k, 0)); }],
  yoyo: [4.4, (P, t, c, u) => { base(P, t, c); const k = bell(u, .14, .88, .05, .96), v = abs(sin(u * TAU * 1.5)); P.p('root', 0, (.18 + .55 * v) * k, 0).r('root', 0, u * TAU * 6, 0); P.th = ss(.04, .09, u) * (1 - ss(.92, .97, u)); c.legs.forEach((l, i) => P.foot(l.n, (l.n[0] === 'L' ? -.05 : .05) * k, .07 * k, 0)); }],
};
function dfly(P, t, c, k, w = 1) { const f = t * 12; drak(P, c, k, (.1 + .75 * sin(f)) * k); P.p('root', .16 * sin(t * 1.8) * k * w, (.36 + .035 * sin(f + 2.2)) * k, 0).r('root', .12 * k, .45 * sin(t * 1.8 + 1.2) * k * w, -.2 * sin(t * 1.8) * k * w); nod(P, -.12 * k); c.legs.forEach((l, i) => P.foot(l.n, 0, .035 * k + .01 * sin(t * 6 + i) * k, (l.n[0] === 'B' ? -.09 : -.03) * k, -.5 * k)); P.chain('tail', i => [.06 * k, .16 * sin(t * 4 - i * .7) * k, 0]); }
function flight(P, t, c, k) { const f = t * 17; wings(P, c, (.95 + .85 * sin(f)) * k, .45 * sin(f - .9) * k); P.p('root', .2 * sin(t * 1.9) * k, (.42 + .035 * sin(f + 2)) * k, 0).r('root', .28 * k, .5 * sin(t * 1.9 + 1.2) * k, -.22 * sin(t * 1.9) * k).r('head', -.3 * k).r('tail0', -.2 * k + .1 * sin(f) * k); P.fk('BL', k).fk('BR', k).lr('B*0', .7 * k, 0, 0); }

// мягкая плюшевая шёрстка: светлый ворс по краю силуэта
function plush(m) { if (m.userData.pl) return; m.userData.pl = 1; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float pf=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=(diffuseColor.rgb*.75+.05)*pf*.6;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'plush'; }
/* ---------- скелет ---------- */
export class Rig {
  constructor(M, scene, model) {
    scene.traverse(o => { if (o.isMesh && o.material.name === 'fur') plush(o.material); }); this.M = M; this.m = model; const c = this.c = Object.assign({}, SP[model], { m: model }); this.bones = []; this.ix = {}; scene.updateMatrixWorld(true); this.rootB = scene.getObjectByName('root'); this.rootB.traverse(o => { this.ix[o.name] = this.bones.length; this.bones.push(o); o.rp = o.position.clone(); });
    this.n = this.bones.length; c.ix = this.ix; const wp = n => { const b = this.bones[this.ix[n]]; return b && b.getWorldPosition(new M.Vector3()); };
    this.legs = []; this.lx = {}; for (const n in this.ix) { const k = /^(.+)0$/.exec(n), q = k && k[1]; if (!q || this.ix[q + '2'] == null || !/^([FB][LR]|[LR]\d_)$/.test(q)) continue; const h = wp(q + '0'), kn = wp(q + '1'), f = wp(q + '2'), u0 = kn.clone().sub(h), u1 = f.clone().sub(kn), D = f.clone().sub(h), d = D.clone().normalize(), pole = u0.clone().sub(d.clone().multiplyScalar(u0.dot(d))); if (pole.lengthSq() < 1e-7) pole.set(0, 0, 1); this.lx[q] = this.legs.length; this.legs.push({ n: q, b: [0, 1, 2].map(i => this.bones[this.ix[q + i]]), f, u0, u1, D: d, pole: pole.normalize(), l0: u0.length(), l1: u1.length(), free: (c.arms || c.g === 'bird') && q[0] === 'F' }); }
    // у обезьянки и коалы руки в модели разведены: опускаем поворотом rest, а локоть считаем в опущенной системе
    this.rest = {}; if (c.g === 'biped') for (const sd of ['L', 'R']) { const q = new M.Quaternion().setFromAxisAngle(new M.Vector3(0, 0, 1), sd === 'L' ? -1.12 : 1.12), v = q.clone().invert(); this.rest[this.ix['F' + sd + '0']] = [null, q]; this.rest[this.ix['F' + sd + '1']] = this.rest[this.ix['F' + sd + '2']] = [v, q]; }
    c.legs = this.legs; c.H = wp('hips').y * (c.g === 'crawl' || c.g === 'spider' ? .5 : .8); const bl = this.legs.find(l => l.n === 'BL'), fl = this.legs.find(l => l.n === 'FL'); c.L = bl && fl ? (fl.f.z - bl.f.z) / 2 : .1; const hd = wp('head').y; c.mid = Math.max(.12, (hd + .05) * .55); c.R = wp('hips').y * .55; c.big = hd > .75;
    // крайние точки шкурки по костям — чтобы в кувырках тело катилось ровно по полу; заодно рост питомца
    const DIR = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) DIR.push([x, y, z]); const ext = this.bones.map(() => DIR.map(() => [-1e9, null])), tv = new M.Vector3(); this.hh = 0;
    scene.traverse(o => { if (!o.isSkinnedMesh) return; const J = o.geometry.attributes.skinIndex, W = o.geometry.attributes.skinWeight, N = o.geometry.attributes.position.count; for (let i = 0; i < N; i += 2) { let bi = 0; for (let k = 1; k < 4; k++) if (W.getComponent(i, k) > W.getComponent(i, bi)) bi = k; const b = this.ix[o.skeleton.bones[J.getComponent(i, bi)].name]; if (b == null || this.bones[b].name === 'prop') continue; o.getVertexPosition(i, tv).applyMatrix4(o.matrixWorld); this.hh = Math.max(this.hh, tv.y); this.bones[b].worldToLocal(tv); DIR.forEach((d, q) => { const t = tv.x * d[0] + tv.y * d[1] + tv.z * d[2]; if (t > ext[b][q][0]) ext[b][q] = [t, tv.clone()]; }); } });
    this.ext = ext.map(e => [...new Set(e.map(x => x[1]).filter(Boolean))]); this.inv = new M.Matrix4(); this.rel = new M.Matrix4();
    this.P = new Pose(this); this.from = new Pose(this); this.shown = new Pose(this); this.fade = 1; this.fadeT = .25; this.name = 'idle'; this.t = R(0, 9); this.at = 0; this.dur = 0; this.ph = 0; this.bl = 1.5; this.bt = -1; this.gl = [0, 0, 0, 0]; this.gt = 1; this.sw = [0, 0]; this.sp = [0, 0]; this.last = '';
    this.v = Array.from({ length: 6 }, () => new M.Vector3()); this.q = Array.from({ length: 6 }, () => new M.Quaternion()); this.mx = new M.Matrix4(); this.eu = this.bones[0].rotation.clone(); this.calib();
  }
  play(name, fade = .28) { this.from.copy(this.shown); this.fade = 0; this.fadeT = fade; this.name = name; this.at = 0; const T = TR[name]; this.dur = T ? T[0] : { eat: 5.6, pat: 1.5, yes: 1.5, sad: 2.4, joy: 2.6, wow: 1.8 }[name] || 0; return this.dur; }
  trick(lv = 1) { const a = this.c.tr.slice(0, clamp(lv, 1, 5)); let k = a[Math.floor(Math.random() * a.length)]; if (a.length > 1 && k === this.last) k = a[(a.indexOf(k) + 1) % a.length]; this.last = k; return k; }
  // yr — скорость поворота, vy — вертикальная скорость сцены, look — можно ли глазеть по сторонам
  update(dt, { yr = 0, dist = 0, look = true } = {}) {
    const c = this.c, P = this.P.zero(); this.t += dt; this.at += dt; this.ph = fr(this.ph + dist / (c.st / (c.g === 'hop' || c.g === 'squirrel' ? 1 : .6))); P.ph = this.ph;
    const T = TR[this.name], u = this.dur ? clamp(this.at / this.dur, 0, 1) : 0; if (T) T[1](P, this.at + .001, c, u); else (ACT[this.name] || ACT.idle)(P, this.t, c, u);
    // живость поверх любой позы: взгляд, моргание, пружинистый хвост и уши
    this.gt -= dt; if (this.gt < 0) { this.gt = R(1.2, 3.8); this.gl[2] = Math.random() < .35 ? 0 : R(-.5, .5); this.gl[3] = R(-.14, .1); } const lk = look && !T && this.name !== 'sleep' && this.name !== 'eat' ? 1 : 0, e = 1 - Math.exp(-dt * 7); this.gl[0] += (this.gl[2] * lk - this.gl[0]) * e; this.gl[1] += (this.gl[3] * lk - this.gl[1]) * e; if (c.g !== 'snake') nod(P, this.gl[1], this.gl[0]); else P.r('fr5', 0, this.gl[0] * .4).r('head', this.gl[1] * .5, this.gl[0] * .5);
    this.bl -= dt; if (this.bl < 0) { this.bl = R(1.8, 5); this.bt = 0; } if (this.bt >= 0) { this.bt += dt; const b = bell(this.bt / .17, .4, .6); if (this.name !== 'sleep') blink(P, .92 * b); if (this.bt > .17) this.bt = -1; }
    const ay = P.a[this.ix.root * N7 + 4], vy = clamp((ay - (this.py || 0)) / Math.max(dt, .004), -3, 3); this.py = ay; const tg = [clamp(-yr * .16, -.6, .6), clamp(vy * .16, -.45, .45)]; for (let i = 0; i < 2; i++) { this.sp[i] += ((tg[i] - this.sw[i]) * 130 - this.sp[i] * 13) * Math.min(dt, .033); this.sw[i] += this.sp[i] * Math.min(dt, .033); }
    const [sy, sv] = this.sw; if (c.g !== 'snake') { P.chain('tail', i => [sv * .4, sy * .5, 0]); P.r('spine', 0, -sy * .25).r('chest', 0, -sy * .3); } P.lr('ear*', -sv * .9, 0, 0).lr('ear*1', -sv * .7, 0, 0).r('beard', -sv, 0, sy).r('crest0', -sv); P.chain('trunk', () => [-sv * .3, sy * .3, 0]);
    if (c.brow) { // брови: злится, радуется, грустит, иногда удивлённо поднимает одну; из ноздрей — дымок
      const mo = P.mood || MOOD[this.name] || 0, q = bell(fr(this.t / 6.3), .1, .2, .05, .25) * (this.name === 'idle' || this.name === 'sit' ? 1 : 0), m = this.mo = (this.mo || 0) + (mo - (this.mo || 0)) * (1 - Math.exp(-dt * 9)); P.lr('brow*', 0, 0, .5 * m).p('browL', 0, -.012 * m + .022 * q, 0).p('browR', 0, -.012 * m, 0).r('browL', 0, 0, -.25 * q); if (m < 0 && this.name !== 'sad') P.p('browL', 0, .012, 0).p('browR', 0, .012, 0);
      if (this.name === 'joy' || this.name === 'pat' || this.name === 'yes') P.r('jaw', .22); if (this.name === 'idle' || this.name === 'sit') P.smoke = Math.max(P.smoke, bell(fr(this.t / 7.1), .05, .1, 0, .16)); if (this.name === 'sleep') P.smoke = Math.max(0, sin(this.t * 1.5)) * .5; }
    if (c.wing) { const o = P.open, w = this.name === 'walk' ? .1 * sin(this.ph * TAU * 2) : .04 * sin(this.t * 2.1); P.lr('W*0', 0, 1.15 * (1 - o), P.flp + (w - .35) * (1 - o)).lr('W*1', 0, .35 * (1 - o), P.flp * .55 - .5 * (1 - o)); } // сложены вдоль спины, раскрываются в трюках
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt / this.fadeT); P.mixFrom(this.from, ss(0, 1, this.fade)); } this.shown.copy(P); this.apply(P); if (GROUND[this.name] && this.fade >= .05) this.ground(P);
    if (P.items.length) { this.bones[0].updateWorldMatrix(true, true); for (const o of P.items) if (o.at) { const v = this.anchor(o.at); o.x = (o.x || 0) + v.x; o.y = (o.y || 0) + v.y; o.z = (o.z || 0) + v.z; } } return P;
  }
  // точка на теле в системе питомца: рот, макушка, нос, кончик хобота
  anchor(n) { const [b, q] = this.anc[n] || this.anc.mouth; this.inv.copy(this.bones[0].parent.matrixWorld).invert(); return this.v[1].copy(q).applyMatrix4(this.bones[b].matrixWorld).applyMatrix4(this.inv); }
  // подбираем наклон под рост: пробуем позы, пока рот не дойдёт до еды; там еда и лежит
  calib() {
    const M = this.M, c = this.c, h = this.ix.head, E = this.ext[h], top = (k, f) => E.reduce((a, b) => f(b) > f(a) ? b : a), fw = top(0, v => v.z), cr = top(0, v => v.y), at = q => [h, q]; this.anc = { mouth: at(new M.Vector3(0, fw.y - .025, fw.z - .012)), nose: at(new M.Vector3(0, fw.y + .02, fw.z - .015)), crown: at(new M.Vector3(0, cr.y, cr.z * .6)) };
    if (this.ix.mouth != null) this.anc.mouth = [this.ix.mouth, new M.Vector3()]; const tb = this.ix.trunk4; if (tb != null) { const q = this.ext[tb].reduce((a, b) => b.length() > a.length() ? b : a); this.anc.trunk = [tb, q.clone().multiplyScalar(.85)]; }
    const P = new Pose(this), how = (MENU[c.m] || [])[0], food = (MENU[c.m] || [])[1], goal = /bowl/.test(food) ? .1 : food === 'grass' ? .11 : food === 'straw' ? .045 : .055, see = n => { this.apply(P); this.bones[0].updateWorldMatrix(true, true); return this.anchor(n); }; let v;
    if (how === 'leaf') { v = see('mouth'); c.fz = v.z + .17; c.fy = v.y - .0; } else if (how === 'trunk') { P.zero(); v = see('trunk'); c.fz = v.z; } else { c.dip = 1; for (let d = .1; d < 1.75; d += .07) { P.zero(); if (c.g === 'snake') { coil(P, 1); neckUp(P, 1); } dip(P, c, d); v = see('mouth'); c.dip = d; if (v.y < goal) break; } P.zero(); if (c.g === 'snake') { coil(P, 1); neckUp(P, 1); } dip(P, c, 1); v = see('mouth'); c.fz = v.z + (how === 'dip' ? .015 : .0); c.fx = c.g === 'snake' ? v.x : 0; }
    c.sh = how === 'gulp' ? .3 : c.g === 'crawl' ? .2 : how === 'leaf' ? .24 : .13; if (c.fz) c.fz -= c.sh; const fl = this.legs.find(l => l.n === 'FL'); c.reach = 0; if (fl) { const y = fl.b[0].getWorldPosition(new M.Vector3()).y; c.reach = c.arms ? clamp((this.hh - y - fl.l0 - fl.l1 + .06) / 2, 0, .06) : .03; }
    P.zero(); this.apply(P);
  }
  // опустить/поднять тело так, чтобы нижняя точка касалась пола
  ground(P) { const B0 = this.bones[0], par = B0.parent, v = this.v[0]; B0.updateWorldMatrix(true, true); this.inv.copy(par.matrixWorld).invert(); let lo = 1e9; this.bones.forEach((b, i) => { const e = this.ext[i]; if (!e.length) return; this.rel.multiplyMatrices(this.inv, b.matrixWorld); for (const q of e) { v.copy(q).applyMatrix4(this.rel); if (v.y < lo) lo = v.y; } }); B0.position.y -= lo; P.a[this.ix.root * N7 + 4] -= lo; this.shown.a[this.ix.root * N7 + 4] -= lo; }
  apply(P) {
    const a = P.a, B = this.bones; for (let i = 0; i < this.n; i++) { const o = i * N7, b = B[i]; b.rotation.set(a[o], a[o + 1], a[o + 2]); const rs = this.rest[i]; if (rs) { b.quaternion.multiply(rs[1]); if (rs[0]) b.quaternion.premultiply(rs[0]); } b.position.set(b.rp.x + a[o + 3], b.rp.y + a[o + 4], b.rp.z + a[o + 5]); const s = a[o + 6]; if (b.name === 'prop') b.scale.setScalar(Math.max(.0001, s)); else if (b.name.startsWith('eye')) b.scale.set(1, clamp(1 + s, .06, 1.4), 1); else b.scale.setScalar(1 + s); }
    if (P.chew > .01) { const h = B[this.ix.head], k = P.chew * .055; h.scale.set(h.scale.x * (1 + k), h.scale.y * (1 - k), h.scale.z * (1 + k * .4)); } // щёки ходят
    const q = clamp(P.sq, -.35, .3); B[0].scale.set(1 - q * .5, 1 + q, 1 - q * .5); B[0].updateWorldMatrix(true, true);
    const [v0, v1, v2, v3, v4, v5] = this.v, [q0, q1, q2, q3, q4, q5] = this.q;
    this.legs.forEach((l, i) => { const o = i * N5, w = 1 - P.l[o + 3]; if (w < .01) return; const par = l.b[0].parent; // цель ступни → в систему родительской кости
      v0.set(l.f.x + P.l[o], l.f.y + P.l[o + 1], l.f.z + P.l[o + 2]).applyMatrix4(B[0].matrixWorld); this.mx.copy(par.matrixWorld).invert(); v0.applyMatrix4(this.mx).sub(l.b[0].position);
      let d = v0.length(); const mx = l.l0 + l.l1 - .0015, mn = Math.max(abs(l.l0 - l.l1) + .01, (l.l0 + l.l1) * .46); /* колено не складывается пополам */ d = clamp(d, mn, mx); v1.copy(v0).normalize(); v0.copy(v1).multiplyScalar(d);
      q0.setFromUnitVectors(l.D, v1); v2.copy(l.pole).applyQuaternion(q0); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); const x = (l.l0 * l.l0 - l.l1 * l.l1 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l.l0 * l.l0 - x * x)); v3.copy(v1).multiplyScalar(x).addScaledVector(v2, y);
      v4.copy(l.u0).normalize(); v5.copy(v3).normalize(); q1.setFromUnitVectors(v4, v5); v4.copy(l.u1).normalize(); v5.copy(v0).sub(v3).normalize(); q2.setFromUnitVectors(v4, v5); q3.copy(q1).invert().multiply(q2);
      l.b[0].quaternion.slerp(q1, w); l.b[1].quaternion.slerp(q3, w); // ступня смотрит как в покое
      par.getWorldQuaternion(q4).invert(); B[0].getWorldQuaternion(q5); q4.multiply(q5); this.eu.set(-P.l[o + 4], 0, 0); q5.setFromEuler(this.eu); q4.multiply(q5); q0.copy(q2).invert().multiply(q4); { const an = 2 * Math.acos(Math.min(1, abs(q0.w))), lim = .95; if (an > lim) q0.copy(q5.identity().slerp(q0, lim / an)); } /* стопа не выворачивается */ l.b[2].quaternion.slerp(q0, w); });
  }
}

export const SIDE = new Set(['rollover', 'pounce', 'snowdive', 'ballhunt', 'flyhunt']); // трюки, которые смотрятся сбоку
