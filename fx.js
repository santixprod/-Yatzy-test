// Движок эффектов реакций: один canvas поверх экрана, частицы со свечением (аддитивное смешивание),
// псевдо-3D (перспектива и глубина), эмодзи-спрайты из кэша, молнии, конфетти, дым.
// Частицы умеют «приземляться» на стол и кубики: снег налипает, монеты отскакивают, капли дают круги.
import { gemMesh, cupMesh, drawMesh, MAT, shards, drawShards } from './fx3d.js';
const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
let cv = null, ctx = null, W = 0, H = 0, dpr = 1, raf = 0, last = 0, T = 0, flash = 0, flashC = '#fff', dark = 0;
let parts = [], timeline = [], floors = [], floorFn = null, light = false, actors = [], shake = 0, darkCol = '8,10,28', onShake = null;
// актёр — то, что рисуется кодом каждый кадр (3D-модели, лучи, полосы кадра). layer 0 — под частицами, 1 — над ними
const actor = (t0, dur, layer, draw) => actors.push({ t0: T + t0, t1: T + t0 + dur, layer, draw });
const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3), clamp01 = u => Math.max(0, Math.min(1, u));
function kick(p) { shake = Math.max(shake, p); if (onShake) onShake(p); }
const MAX = 900, F = 700; // предел частиц, фокус перспективы
const lowFx = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function ensure() {
  if (cv) return;
  cv = document.createElement('canvas'); cv.className = 'fxc'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv); ctx = cv.getContext('2d'); resize();
  addEventListener('resize', resize);
}
function resize() {
  if (!cv) return; dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* ---------- спрайты: эмодзи и мягкие пятна света рисуются один раз ---------- */
const sprites = new Map();
function emo(ch) {
  let s = sprites.get(ch); if (s) return s;
  const n = 96; s = document.createElement('canvas'); s.width = s.height = n;
  const c = s.getContext('2d'); c.font = `${n * .78}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, n / 2, n * .54);
  sprites.set(ch, s); return s;
}
function glow(col) {
  const k = 'g' + col; let s = sprites.get(k); if (s) return s;
  const n = 64; s = document.createElement('canvas'); s.width = s.height = n;
  const c = s.getContext('2d'), g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, col); g.addColorStop(.5, col + '55'); g.addColorStop(1, col + '00');
  c.fillStyle = g; c.fillRect(0, 0, n, n); sprites.set(k, s); return s;
}
function puff(col) {
  const k = 'p' + col; let s = sprites.get(k); if (s) return s;
  const n = 96; s = document.createElement('canvas'); s.width = s.height = n;
  const c = s.getContext('2d'), g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, col + 'aa'); g.addColorStop(.6, col + '44'); g.addColorStop(1, col + '00');
  c.fillStyle = g; c.fillRect(0, 0, n, n); sprites.set(k, s); return s;
}

/* ---------- частица ---------- */
// k: g — свечение, e — эмодзи, c — конфетти, r — кольцо, s — дым, l — линия (капля/искра), b — молния
function add(p) {
  if (parts.length >= MAX) return null;
  const q = Object.assign({ x: W / 2, y: H / 2, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, life: 1, t: 0, size: 10, grow: 0, a: 1, rot: 0, vr: 0,
    flip: 0, vf: 0, col: '#fff', add: false, land: false, fadeIn: .08, wob: 0, wf: 2, ph: R(0, TAU) }, p);
  parts.push(q); return q;
}
const proj = p => { const s = F / (F + p.z); return [W / 2 + (p.x - W / 2) * s, H / 2 + (p.y - H / 2) * s, s]; };

function step(dt) {
  T += dt;
  for (let i = timeline.length - 1; i >= 0; i--) if (timeline[i].t <= T) { const f = timeline[i].fn; timeline.splice(i, 1); try { f(); } catch (e) { console.warn(e); } }
  if (floorFn && (T - (step.ft || 0) > .25 || !step.ft)) { step.ft = T; floors = floorFn() || []; }
  const kd = Math.exp(-dt);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt;
    if (p.t >= p.life) { parts.splice(i, 1); continue; }
    if (p.stuck) { if (p.onStick === 'melt') p.size *= 1 - dt * .15; continue; }
    p.vy += p.g * dt; if (p.drag) { const d = Math.pow(kd, p.drag); p.vx *= d; p.vy *= d; p.vz *= d; }
    const px = p.x, py = p.y;
    p.x += (p.vx + (p.wob ? Math.sin(p.ph + p.t * p.wf) * p.wob : 0)) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.rot += p.vr * dt; p.flip += p.vf * dt; p.size += p.grow * dt;
    if (p.land && p.vy > 0 && !p.z) for (const f of floors) {
      if (p.x > f.x1 && p.x < f.x2 && py <= f.y && p.y >= f.y) {
        if (p.onLand === 'stick' || Math.abs(p.vy) < 90) { p.y = f.y - p.size * .25; p.stuck = true; p.life = p.t + R(1.4, 2.6); break; }
        if (p.onLand === 'ripple') { ring(p.x, f.y, { col: '#9fd8ff', r: 2, vr: 70, life: .55, w: 1.5, flat: .3 }); p.life = p.t; break; }
        p.y = f.y; p.vy *= -(p.bounce || .35); p.vx *= .7; p.vr *= .6; if (p.onLand === 'clink') spark(p.x, f.y, '#ffe27a', 4); break;
      }
    }
  }
  for (let i = actors.length - 1; i >= 0; i--) if (actors[i].t1 < T) actors.splice(i, 1);
  if (shake > 0) shake = Math.max(0, shake - dt * 4);
  if (flash > 0) flash = Math.max(0, flash - dt * 3.2);
  if (dark > 0 && T > (step.darkUntil || 0)) dark = Math.max(0, dark - dt * 1.4);
}

function bgLight() {
  const c = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g); if (!c) return false;
  return (+c[0] * .299 + +c[1] * .587 + +c[2] * .114) > 150;
}
function drawActors(layer, dt) {
  for (const a of actors) if (a.layer === layer && T >= a.t0) { const t = T - a.t0; ctx.save(); try { a.draw(t, t / (a.t1 - a.t0), dt); } catch (e) { console.warn(e); } ctx.restore(); }
}
function draw(dt = .016) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  if (shake > 0) ctx.translate(R(-1, 1) * shake * 9, R(-1, 1) * shake * 9);
  if (dark > 0) { ctx.fillStyle = `rgba(${darkCol},${dark * .55})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  drawActors(0, dt);
  // сначала обычные (эмодзи, дым, конфетти), потом свет — он ложится поверх
  for (let pass = 0; pass < 2; pass++) {
    ctx.globalCompositeOperation = pass && !light ? 'lighter' : 'source-over';
    for (const p of parts) {
      if (!!p.add !== !!pass) continue;
      const u = p.t / p.life, fi = Math.min(1, p.t / p.fadeIn), fo = p.stuck ? Math.min(1, (p.life - p.t) / .6) : Math.min(1, (1 - u) / .35);
      let a = p.a * fi * fo; if (a <= .01) continue;
      const [x, y, s] = proj(p); if (s <= 0) continue;
      const sz = Math.max(.5, p.size * s);
      if (p.z) a *= Math.min(1, .45 + s * .6); // вдали тусклее
      ctx.globalAlpha = Math.min(1, a);
      if (p.k === 'g') { if (light && pass) { const sh = puff('#1a2340'); ctx.globalAlpha = Math.min(1, a) * .35; ctx.drawImage(sh, x - sz * .8, y - sz * .8, sz * 1.6, sz * 1.6); ctx.globalAlpha = Math.min(1, a); }
        const im = glow(p.col); ctx.drawImage(im, x - sz, y - sz, sz * 2, sz * 2); }
      else if (p.k === 'l') { // искра со шлейфом
        const len = p.len || .05; if (light && pass) { ctx.strokeStyle = 'rgba(20,30,60,.35)'; ctx.lineWidth = Math.max(2, (p.w || 2) * s + 2); ctx.beginPath(); ctx.moveTo(x - p.vx * len * s, y - p.vy * len * s); ctx.lineTo(x, y); ctx.stroke(); }
        ctx.strokeStyle = p.col; ctx.lineWidth = Math.max(1, (p.w || 2) * s); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - p.vx * len * s, y - p.vy * len * s); ctx.lineTo(x, y); ctx.stroke();
      } else if (p.k === 'e') {
        const im = emo(p.ch); ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot);
        ctx.scale(p.vf ? Math.cos(p.flip) : 1, 1); ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); ctx.restore();
      } else if (p.k === 'c') { // бумажка-конфетти крутится в 3D
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); const c = Math.cos(p.flip);
        ctx.scale(1, c); ctx.fillStyle = c > 0 ? p.col : p.col2 || p.col; ctx.fillRect(-sz / 2, -sz * .3, sz, sz * .6); ctx.restore();
      } else if (p.k === 's') { const im = puff(p.col); ctx.drawImage(im, x - sz, y - sz, sz * 2, sz * 2); }
      else if (p.k === 'r') {
        const rr = (p.r + p.vr2 * p.t) * s; ctx.strokeStyle = p.col; ctx.lineWidth = Math.max(.5, p.w * (1 - u)); ctx.beginPath();
        ctx.ellipse(x, y, rr, rr * (p.flat || 1), 0, 0, TAU); ctx.stroke();
      } else if (p.k === 'b') { // молния: ломаная со свечением
        ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.shadowColor = light ? '#3b6fd8' : p.col; ctx.shadowBlur = 18;
        for (const [lw, al, sc] of [[9, .45, light ? '#3b6fd8' : p.col], [3.5, .95, light ? '#9cc4ff' : p.col], [1.4, 1, '#ffffff']]) { ctx.strokeStyle = sc; ctx.lineWidth = lw; ctx.globalAlpha = Math.min(1, a * al) * (Math.random() < .15 ? .4 : 1);
          ctx.beginPath(); p.pts.forEach(([px, py], j) => j ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke(); }
        ctx.shadowBlur = 0;
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  drawActors(1, dt);
  if (flash > 0) { ctx.globalAlpha = Math.min(.85, flash); ctx.fillStyle = flashC; ctx.fillRect(0, 0, W, H); }
  ctx.globalAlpha = 1;
}
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  step(dt); draw(dt);
  if (parts.length || timeline.length || actors.length || flash > 0 || dark > 0) raf = requestAnimationFrame(loop);
  else { raf = 0; ctx.clearRect(0, 0, W, H); floorFn = null; }
}
function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
const at = (t, fn) => timeline.push({ t: T + t, fn });

/* ---------- готовые элементы ---------- */
const NQ = n => Math.max(1, Math.round(n * (lowFx() ? .35 : 1)));
function spark(x, y, col, n = 8, sp = 160) { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(sp * .4, sp); add({ k: 'l', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 300, drag: 2, life: R(.3, .6), col, add: true, w: 2, len: .04 }); } }
function ring(x, y, o = {}) { return add({ k: 'r', x, y, r: o.r || 10, vr2: o.vr || 400, life: o.life || .7, col: o.col || '#fff', w: o.w || 6, flat: o.flat || 1, add: true, fadeIn: .01 }); }
// 3D-салют: ракета со шлейфом, вспышка, шар искр в объёме, мерцающий хвост
function firework(x, y, cols, o = {}) {
  const x0 = x + R(-30, 30), y0 = H + 20, dur = o.rise ?? .55;
  if (dur > 0) { const r = add({ k: 'g', x: x0, y: y0, vx: (x - x0) / dur, vy: (y - y0) / dur, life: dur, size: 7, col: '#ffe9b0', add: true });
    for (let i = 0; i < 10; i++) at(dur * i / 10, () => add({ k: 'g', x: x0 + (x - x0) * i / 10, y: y0 + (y - y0) * i / 10, vy: 30, life: .45, size: R(3, 5), col: '#ffb347', add: true })); }
  at(dur, () => {
    if (!o.soft) { flash = Math.max(flash, .18); flashC = cols[0]; }
    add({ k: 'g', x, y, life: .35, size: 90, grow: -150, col: cols[0], add: true, fadeIn: .01 });
    ring(x, y, { col: cols[0], r: 8, vr: 520, life: .5, w: 5 });
    const n = NQ(o.n || 90), sp = o.sp || 330;
    for (let i = 0; i < n; i++) { // точки на сфере (золотая спираль) — ровный объёмный шар
      const k = i + .5, phi = Math.acos(1 - 2 * k / n), th = Math.PI * (1 + Math.sqrt(5)) * k, v = sp * R(.85, 1.05);
      const col = i % 4 === 0 ? cols[1] || cols[0] : cols[0];
      add({ k: 'l', x, y, z: 0, vx: Math.cos(th) * Math.sin(phi) * v, vy: Math.sin(th) * Math.sin(phi) * v, vz: Math.cos(phi) * v, g: 140, drag: 1.6, life: R(1.1, 1.6), col, add: true, w: 2.6, len: .06 });
      if (i % 3 === 0) add({ k: 'g', x, y, vx: Math.cos(th) * Math.sin(phi) * v, vy: Math.sin(th) * Math.sin(phi) * v, vz: Math.cos(phi) * v, g: 140, drag: 1.6, life: R(1.2, 1.7), size: 6, col, add: true });
    }
    at(.7, () => { for (let i = 0; i < NQ(26); i++) add({ k: 'g', x: x + R(-140, 140), y: y + R(-110, 140), vy: 40, life: R(.2, .5), size: R(2, 4), col: '#fff6d0', add: true, fadeIn: .01 }); });
  });
}
function bolt(x1, y1, x2, y2, col = '#cfe8ff') {
  const pts = [[x1, y1]], n = 12; for (let i = 1; i < n; i++) { const u = i / n; pts.push([x1 + (x2 - x1) * u + R(-26, 26), y1 + (y2 - y1) * u + R(-8, 8)]); } pts.push([x2, y2]);
  add({ k: 'b', pts, life: .38, col, a: 1, fadeIn: .01 });
  const br = pts[Math.floor(R(3, 8))]; const bp = [br]; for (let i = 1; i < 5; i++) bp.push([br[0] + i * R(8, 22) * (Math.random() < .5 ? -1 : 1), br[1] + i * R(14, 26)]);
  add({ k: 'b', pts: bp, life: .3, col, a: .7, fadeIn: .01 });
  flash = Math.max(flash, .55); flashC = '#e8f4ff';
  spark(x2, y2, '#ffffff', NQ(14), 260); ring(x2, y2, { col: '#bfe3ff', r: 6, vr: 300, life: .45, w: 4, flat: .35 });
}
const confettiCols = [['#ff4d6d', '#c9184a'], ['#ffd34d', '#e0a800'], ['#4dc3ff', '#1f8fd6'], ['#5be37d', '#2aa84d'], ['#b07bff', '#7b3fe0'], ['#ff9f1c', '#d97706']];
function confetti(x, y, n, ang, spread, sp) {
  for (let i = 0; i < NQ(n); i++) { const a = ang + R(-spread, spread), v = R(sp * .5, sp), c = pick(confettiCols);
    add({ k: 'c', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, drag: 2.4, life: R(2, 3), size: R(8, 13), rot: R(0, TAU), vr: R(-6, 6), flip: R(0, TAU), vf: R(6, 14), col: c[0], col2: c[1], wob: 40, wf: R(2, 4), land: true, onLand: 'stick' }); }
}
function emojiRain(list, n, o = {}) {
  for (let i = 0; i < NQ(n); i++) at(R(0, o.span || 1.4), () => add({ k: 'e', ch: pick(list), x: R(10, W - 10), y: R(-80, -30), vy: R(o.v0 || 120, o.v1 || 260), g: o.g ?? 260, drag: o.drag ?? .6,
    life: o.life || 3, size: R(o.s0 || 26, o.s1 || 50), rot: R(-.4, .4), vr: R(-2, 2), vf: o.flip ? R(3, 7) : 0, wob: o.wob || 0, wf: R(1, 2.5), land: o.land !== false, onLand: o.onLand, bounce: o.bounce }));
}
function emojiRise(list, n, o = {}) {
  for (let i = 0; i < NQ(n); i++) at(R(0, o.span || 1.2), () => add({ k: 'e', ch: pick(list), x: R(20, W - 20), y: H + 40, z: o.depth ? R(-200, 300) : 0, vy: -R(260, 460), g: o.g ?? 60, drag: .3,
    life: R(2, 2.8), size: R(o.s0 || 28, o.s1 || 54), vr: R(-1.5, 1.5), vf: o.flip ? R(2, 5) : 0, wob: o.wob ?? 60, wf: R(1.5, 3) }));
}
function emojiBurst(list, n, x = W / 2, y = H * .42, sp = 520) {
  for (let i = 0; i < NQ(n); i++) { const a = R(0, TAU), v = R(sp * .45, sp), vz = R(-500, 500);
    add({ k: 'e', ch: pick(list), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, vz, g: 520, drag: 1.2, life: R(1.8, 2.6), size: R(30, 56), rot: R(-1, 1), vr: R(-5, 5), vf: R(2, 6), land: true, bounce: .45 }); }
}
function flames(x1, x2, y, dur, o = {}) {
  const n = Math.round(dur * (o.rate || 70)); const cols = ['#ffe27a', '#ffb000', '#ff6a00', '#ff2d00'];
  for (let i = 0; i < NQ(n); i++) at(R(0, dur), () => {
    const x = R(x1, x2), dn = o.down ? -1 : 1, big = R(14, 34) * (o.k || 1);
    add({ k: 'g', x, y: y + R(-6, 6), vx: R(-20, 20) * (o.down ? 3 : 1), vy: -R(150, 300) * (o.k || 1) * dn, g: -60 * dn, drag: .8, life: R(.5, .9), size: big, grow: -big * .9, col: pick(cols), add: true, wob: 30, wf: 7 });
    if (Math.random() < .25) add({ k: 'g', x, y, vx: R(-40, 40), vy: -R(200, 420), g: -40, life: R(.8, 1.6), size: R(2, 3.5), col: '#ffd34d', add: true, wob: 50, wf: 5 });
    if (Math.random() < .12) add({ k: 's', x, y: y - 60, vx: R(-15, 15), vy: -R(60, 120), life: R(1.2, 2), size: R(20, 34), grow: 30, col: '#3a2a2a', a: .5 });
  });
}
function glitter(n, cols, o = {}) {
  for (let i = 0; i < NQ(n); i++) at(R(0, o.span || 2), () => add({ k: 'g', x: R(0, W), y: o.top ? R(-20, H * .5) : R(0, H * .8), vy: o.fall ? R(60, 140) : R(-20, 20), vx: R(-15, 15), life: R(.4, 1), size: R(3, 7), col: pick(cols), add: true, fadeIn: .1, land: !!o.fall, onLand: 'stick' }));
}

/* ---------- рецепты реакций ---------- */
const FX = {
  salute(o) { const C = [['#ff2d55', '#ffd34d'], ['#ffb000', '#ffffff'], ['#1e9bff', '#b3e5ff'], ['#22c55e', '#e6ff8a'], ['#d946ef', '#ffd6ff']];
    (o.fireT || [0, .75, 1.33, 1.68, 2.78]).forEach((t, b) => at(Math.max(0, t - .5), () => firework(R(W * .2, W * .8), R(H * .16, H * .42), C[b % C.length], { n: b === 4 ? 70 : 44, sp: b === 4 ? 300 : 230, soft: 1 }))); },
  newyear(o) { FX.salute({ fireT: [0, .9, 1.9] }); emojiRain(['❄️', '❄️', '🎁', '⭐', '🎄'], 26, { span: 2.2, v0: 60, v1: 140, g: 40, wob: 40, onLand: 'stick', flip: true }); },
  snow() { for (let i = 0; i < NQ(60); i++) at(R(0, 2.2), () => add({ k: 'g', x: R(0, W), y: -10, z: R(-150, 250), vy: R(50, 110), g: 0, life: 4.4, size: R(3, 6), col: '#ffffff', add: true, wob: 30, wf: R(.8, 2), land: true, onLand: 'stick', fadeIn: .3 }));
    emojiRain(['❄️', '❄️', '❄️', '⛄'], 22, { span: 2, v0: 60, v1: 120, g: 30, drag: .2, wob: 50, onLand: 'stick', s0: 22, s1: 44, flip: true, life: 4.4 }); },
  fire() { flames(0, W, H + 10, 1.5, { rate: 60, k: .85 }); },
  lol() { emojiBurst(['😂', '🤣', '😹'], 20); confetti(W / 2, H * .42, 40, -Math.PI / 2, Math.PI, 600); },
  love() { emojiRise(['💖', '💕', '💗', '❤️', '🥰'], 34, { depth: 1, flip: true }); for (let i = 0; i < 3; i++) at(.35 + i * .62, () => { ring(W / 2, H * .42, { col: '#ff5c9a', r: 60, vr: 260, life: .7, w: 8 }); glitter(10, ['#ff8fbf', '#ffd6e7'], { span: .2 }); }); },
  boom() { at(.55, () => { flash = .7; flashC = '#fff2d0'; ring(W / 2, H * .42, { col: '#ffd34d', r: 20, vr: 900, life: .6, w: 14 }); ring(W / 2, H * .42, { col: '#ff6a00', r: 10, vr: 600, life: .8, w: 8 });
      for (let i = 0; i < NQ(60); i++) { const a = R(0, TAU), v = R(200, 900); add({ k: 'l', x: W / 2, y: H * .42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 600, drag: 1.5, life: R(.5, 1.1), col: pick(['#ffd34d', '#ff8a00', '#fff']), add: true, w: 3, len: .05, land: true, bounce: .4 }); }
      for (let i = 0; i < NQ(16); i++) { const a = R(0, TAU), v = R(60, 220); add({ k: 's', x: W / 2, y: H * .42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.5, life: R(1.2, 2), size: R(30, 60), grow: 40, col: '#4a4040', a: .55 }); } }); },
  cash() { emojiRain(['💸', '💵', '💰', '🪙', '🪙'], 36, { flip: true, onLand: 'clink', bounce: .5, span: 1.6 }); glitter(30, ['#ffe27a', '#fff3c4'], { span: 2.4 }); },
  king() { glitter(70, ['#ffe27a', '#ffd34d', '#fff8d6'], { fall: true, top: true, span: 2.4 }); at(.6, () => ring(W / 2, H * .42, { col: '#ffd34d', r: 60, vr: 420, life: .9, w: 10 })); },
  yatzy() { emojiRain(['🎲'], 30, { flip: true, bounce: .55, span: 1.5, s0: 30, s1: 54 }); at(.4, () => confetti(W / 2, H * .6, 40, -Math.PI / 2, .9, 900)); },
  party() { at(.1, () => { confetti(0, H, 36, -Math.PI / 3.2, .35, 1000); confetti(W, H, 36, -Math.PI + Math.PI / 3.2, .35, 1000); }); },
  clown() { for (let i = 0; i < NQ(26); i++) at(R(.3, 1.6), () => add({ k: 'g', x: R(30, W - 30), y: -20, vy: R(100, 300), vx: R(-80, 80), g: 700, life: 2.6, size: R(10, 18), col: pick(['#ff4d6d', '#ffd34d', '#4dc3ff', '#5be37d']), add: true, land: true, bounce: .75 }));
    at(.5, () => confetti(W / 2, H * .4, 40, -Math.PI / 2, Math.PI, 500)); },
  skull() { dark = .6; step.darkUntil = T + 2; for (let i = 0; i < NQ(26); i++) at(R(0, 1.8), () => add({ k: 's', x: R(0, W), y: H + 40, vy: -R(40, 110), vx: R(-20, 20), life: R(2, 3), size: R(50, 90), grow: 30, col: '#20242c', a: .6 }));
    for (let i = 0; i < NQ(60); i++) at(R(.8, 2.4), () => add({ k: 'g', x: R(0, W), y: R(-20, H * .4), vy: R(30, 80), life: R(1.5, 2.5), size: R(1.5, 3), col: '#9aa3b2', add: true, wob: 20, land: true, onLand: 'stick' })); },
  sad() { dark = .35; step.darkUntil = T + 2.4; for (let i = 0; i < NQ(170); i++) at(R(0, 2.4), () => add({ k: 'l', x: R(-40, W), y: R(-40, -10), vx: 60, vy: R(700, 1000), life: 1.6, col: '#a9d4ff', w: 1.3, len: .028, a: .7, land: true, onLand: 'ripple' }));
    emojiRain(['💧', '😢', '💔'], 10, { span: 2, s0: 24, s1: 38 }); },
  ghost() { for (let i = 0; i < NQ(30); i++) at(R(0, 1.6), () => add({ k: 's', x: R(0, W), y: R(H * .3, H), vx: R(-40, 40), vy: -R(10, 40), life: R(2, 3), size: R(50, 100), grow: 25, col: '#dfe6f5', a: .45 }));
    for (let i = 0; i < NQ(8); i++) at(R(.2, 1.6), () => add({ k: 'e', ch: '👻', x: R(30, W - 30), y: R(H * .2, H * .8), z: R(-200, 300), vx: R(-70, 70), vy: -R(20, 60), life: 2.2, size: R(36, 60), wob: 60, wf: 2, a: .85, fadeIn: .5 })); },
  clap() { [0, .32, .64, 1.05, 1.4].forEach((t, i) => at(t, () => { const x = W / 2 + R(-60, 60), y = H * .42 + R(-40, 40); ring(x, y, { col: '#ffd34d', r: 20, vr: 380, life: .45, w: 6 }); spark(x, y, '#fff3c4', NQ(16), 360);
    if (i === 4) emojiBurst(['👏', '🙌', '✨'], 12); })); },
  rocket() { const r = add({ k: 'e', ch: '🚀', x: -40, y: H * .85, vx: W * .55, vy: -H * .42, life: 2.2, size: 74, rot: 0, fadeIn: .01 });
    for (let i = 0; i < 44; i++) at(i * .045, () => { if (!r || r.t >= r.life) return; const tx = r.x - 30, ty = r.y + 28;
      add({ k: 'g', x: tx, y: ty, vx: R(-120, -40), vy: R(40, 120), drag: 2, life: R(.3, .55), size: R(10, 22), grow: -20, col: pick(['#ffe27a', '#ff8a00', '#ff3d00']), add: true });
      add({ k: 's', x: tx, y: ty, vx: R(-60, 0), vy: R(10, 60), drag: 1, life: R(1, 1.6), size: R(14, 26), grow: 36, col: '#c9ced8', a: .5 }); });
    glitter(50, ['#ffffff', '#ffe27a', '#b3e5ff'], { span: 2.4 }); },
  rainbow() { const cols = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#5be37d', '#4dc3ff', '#8f6bff']; const cx = W / 2, cy = H * .55, rr = Math.min(W * .42, 260);
    for (let i = 0; i < NQ(120); i++) { const u = i / 120; at(u * 1.2, () => cols.forEach((c, k) => { const a = Math.PI + u * Math.PI, r = rr - k * 12; add({ k: 'g', x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vy: R(10, 40), life: R(1.2, 1.8), size: 7, col: c, add: true }); })); }
    emojiRain(['✨', '🦄', '💫'], 14, { span: 2, flip: true }); },
  thunder(o) { dark = .85; step.darkUntil = T + 2.4;
    for (let i = 0; i < NQ(190); i++) at(R(0, 2.6), () => add({ k: 'l', x: R(-60, W), y: R(-40, -10), vx: 120, vy: R(900, 1200), life: 1.4, col: '#9fc4ff', w: 1.2, len: .025, a: .6, land: true, onLand: 'ripple' }));
    const tgt = () => { const f = floors.length ? pick(floors) : null; return f ? [(f.x1 + f.x2) / 2, f.y] : [R(W * .2, W * .8), H * .75]; };
    [.25, 1.1, 1.55].forEach((t, i) => at(t, () => { const [tx, ty] = tgt(); bolt(tx + R(-120, 120), -10, tx, ty); if (o.onStrike) o.onStrike(i); })); },
  diamond() { glitter(90, ['#ffffff', '#bfefff', '#7fd6ff', '#e0d4ff'], { span: 3 }); at(.5, () => { for (let i = 0; i < 6; i++) ring(W / 2, H * .4, { col: '#bfefff', r: 40 + i * 10, vr: 300, life: .9, w: 3 }); }); },
  dragon() { at(.9, () => flames(W / 2 - 40, W / 2 + 40, H * .14 + 150, 1.8, { rate: 140, k: 1.5, down: 1 })); flames(0, W, H + 10, 3, { rate: 50 }); },
  cup() { at(.6, () => { confetti(W * .2, H * .3, 60, -Math.PI / 2, 1.4, 700); confetti(W * .8, H * .3, 60, -Math.PI / 2, 1.4, 700); }); glitter(60, ['#ffe27a', '#fff8d6'], { span: 3 }); },
};


/* ---------- ЭПИЧЕСКИЕ: затемнение, лучи за героем, удар камеры в такт звуку ---------- */
const EPIC = { king: { c: '#ffd34d', beat: 1.72 }, yatzy: { c: '#ff6b4a', beat: .05 }, skull: { c: '#9aa3b2', beat: .03 }, rainbow: { c: '#b07bff', beat: 1.83 }, thunder: { c: '#8fb8ff', beat: .08 } };
function rays(cx, cy, col, n, len, spin, a0 = .5) {
  return (t, u) => { const k = Math.min(1, t * 3) * (u > .8 ? (1 - u) / .2 : 1); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const a = i / n * TAU + t * spin, w = TAU / n * .22;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, len); g.addColorStop(0, col + 'cc'); g.addColorStop(.4, col + '33'); g.addColorStop(1, col + '00');
      ctx.globalAlpha = a0 * k * (.6 + .4 * Math.sin(t * 3 + i)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - w) * len, cy + Math.sin(a - w) * len); ctx.lineTo(cx + Math.cos(a + w) * len, cy + Math.sin(a + w) * len); ctx.closePath(); ctx.fill(); } };
}
function epic(e) {
  dark = .8; step.darkUntil = T + 2.4;
  actor(0, 3.2, 0, rays(W / 2, H * .38, e.c, 12, Math.max(W, H) * .7, .35, .45));
  at(e.beat, () => { kick(.9); ring(W / 2, H * .38, { col: e.c, r: 30, vr: 700, life: .6, w: 10 }); add({ k: 'g', x: W / 2, y: H * .38, life: .4, size: 160, grow: -200, col: e.c, add: true, fadeIn: .01 }); });
}
/* ---------- ЛЕГЕНДАРНЫЕ: кинематографичные 3D-сцены. Время — секунды от начала звука ---------- */
function letterbox(dur) {
  actor(0, dur, 1, (t, u) => { const k = ease(t / .35) * (u > .9 ? (1 - u) / .1 : 1), h = H * .085 * k; ctx.fillStyle = '#000'; ctx.globalAlpha = .92; ctx.fillRect(-20, -20, W + 40, h + 20); ctx.fillRect(-20, H - h, W + 40, h + 20);
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${.55 * k})`);
    ctx.globalAlpha = 1; ctx.fillStyle = v; ctx.fillRect(-20, -20, W + 40, H + 40); });
}
function star4(x, y, r, col, a = 1) {
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; const im = glow(col); ctx.drawImage(im, x - r * .6, y - r * .6, r * 1.2, r * 1.2);
  const g = ctx.createLinearGradient(x - r, y, x + r, y); g.addColorStop(0, col + '00'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, col + '00');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - 1.2, r * 2, 2.4); const g2 = ctx.createLinearGradient(x, y - r, x, y + r); g2.addColorStop(0, col + '00'); g2.addColorStop(.5, '#ffffff'); g2.addColorStop(1, col + '00');
  ctx.fillStyle = g2; ctx.fillRect(x - 1.2, y - r, 2.4, r * 2);
}
let GEM = null, CUP = null;
const LEG = {
  diamond() { GEM = GEM || gemMesh(); const cx = W / 2, cy = H * .4, S = Math.min(W, H * .6) * .26, IMP = .36, SH = 2.6;
    dark = 1.6; darkCol = '4,10,30'; step.darkUntil = T + 3.8; letterbox(4.4);
    actor(IMP, 3.4, 0, rays(cx, cy, '#9fe8ff', 16, Math.max(W, H) * .8, .25, .55));
    actor(IMP, 3.4, 0, (t) => { for (let i = 0; i < 7; i++) { const a = t * .6 + i / 7 * TAU; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .1; ctx.fillStyle = `hsl(${i * 51},100%,60%)`;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * W, cy + Math.sin(a) * W); ctx.lineTo(cx + Math.cos(a + .05) * W, cy + Math.sin(a + .05) * W); ctx.fill(); } });
    let ry = 0, lastT = 0;
    actor(0, SH, 1, (t) => { const dt = t - lastT; lastT = t; const inU = ease(t / IMP); ry += dt * (t < IMP ? 22 : 1.6 + 6 * Math.max(0, .9 - t));
      const s = S * (.08 + .92 * inU) * (1 + .03 * Math.sin(t * 2)); drawMesh(ctx, GEM, { cx, cy: cy + Math.sin(t * 1.6) * 6, s, rx: -.42 + Math.sin(t * .9) * .12, ry, rz: Math.sin(t * .7) * .08, mat: MAT.gem, edge: 'rgba(255,255,255,.35)', dist: 5 });
      if (t > IMP) for (let i = 0; i < 3; i++) { const k = (Math.floor(t * 7) * 3 + i) * 9301 % 233; const gx = cx + ((k % 17) / 17 - .5) * s * 1.6, gy = cy + ((k % 13) / 13 - .55) * s * 1.1;
        star4(gx, gy, 10 + 18 * Math.abs(Math.sin(t * 9 + i * 2)), '#bfefff', .9); } });
    at(IMP, () => { flash = .75; flashC = '#dff6ff'; kick(.8); ring(cx, cy, { col: '#bfefff', r: 20, vr: 900, life: .7, w: 12 }); ring(cx, cy, { col: '#ffffff', r: 10, vr: 500, life: .5, w: 5 });
      for (let i = 0; i < NQ(40); i++) { const a = R(0, TAU), v = R(200, 700); add({ k: 'l', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.2, life: R(.5, 1), col: pick(['#ffffff', '#bfefff', '#e0d4ff']), add: true, w: 2.4, len: .05 }); } });
    glitter(60, ['#ffffff', '#bfefff', '#ffd6ff', '#d4fff2'], { span: 3.4 });
    let SHD = null, lt = 0;
    at(SH, () => { SHD = shards(GEM); flash = .9; flashC = '#ffffff'; kick(1.4); ring(cx, cy, { col: '#ffffff', r: 30, vr: 1100, life: .6, w: 14 });
      for (let i = 0; i < NQ(70); i++) { const a = R(0, TAU), v = R(300, 1100); add({ k: 'l', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 500, drag: 1.4, life: R(.6, 1.3), col: pick(['#ffffff', '#9fe8ff', '#ffd6ff']), add: true, w: 2.8, len: .05, land: true, bounce: .3 }); }
      emojiRain(['💎'], 16, { span: 1, flip: true, bounce: .5, s0: 22, s1: 40 }); });
    actor(SH, 1.8, 1, (t, u) => { if (!SHD) return; const dt = t - lt; lt = t; drawShards(ctx, SHD, dt, { cx, cy, s: S, mat: MAT.gem, dist: 5, alpha: 1 - Math.max(0, u - .6) / .4 }); });
  },
  cup() { CUP = CUP || cupMesh(); const cx = W / 2, cy = H * .4, S = Math.min(W, H * .6) * .22, IMP = 1.07;
    dark = 1.5; darkCol = '18,10,2'; step.darkUntil = T + 3.8; letterbox(4.4);
    actor(0, 4.2, 0, (t, u) => { const k = ease(t / .5) * (u > .85 ? (1 - u) / .15 : 1); ctx.globalCompositeOperation = 'lighter'; // прожектор сверху
      const g = ctx.createLinearGradient(0, 0, 0, H * .8); g.addColorStop(0, `rgba(255,220,140,${.45 * k})`); g.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 40, -10); ctx.lineTo(cx + 40, -10); ctx.lineTo(cx + W * .45, H * .8); ctx.lineTo(cx - W * .45, H * .8); ctx.fill(); });
    actor(IMP, 3.2, 0, rays(cx, cy, '#ffd34d', 14, Math.max(W, H) * .8, .3, .55));
    let ry = 0, lt = 0;
    actor(0, 4.3, 1, (t, u) => { const dt = t - lt; lt = t; const k = ease(t / IMP); ry += dt * (t < IMP ? 9 * (1 - k) + 1 : .9);
      const y = t < IMP ? cy + (1 - k) * (H * .7) : t > 3.6 ? cy - ease((t - 3.6) / .7) * H * .6 : cy + Math.sin(t * 1.5) * 5;
      drawMesh(ctx, CUP, { cx, cy: y, s: S * (t > IMP ? 1 + .06 * Math.max(0, 1 - (t - IMP) * 4) : 1), rx: -.18, ry, mat: MAT.gold, dist: 5, alpha: t > 3.6 ? 1 - (t - 3.6) / .7 : 1 });
      if (t > IMP) star4(cx + Math.sin(t * 2.3) * S * .5, y - S * .55, 14 + 10 * Math.abs(Math.sin(t * 6)), '#fff3c4', .9); });
    at(IMP, () => { flash = .7; flashC = '#fff1c4'; kick(1.1); ring(cx, cy, { col: '#ffd34d', r: 30, vr: 900, life: .7, w: 14 });
      confetti(0, H * .92, 50, -Math.PI / 3, .3, 1200); confetti(W, H * .92, 50, -Math.PI + Math.PI / 3, .3, 1200);
      for (let i = 0; i < NQ(50); i++) { const a = R(0, TAU), v = R(250, 800); add({ k: 'l', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 300, drag: 1.8, life: R(.6, 1.2), col: pick(['#ffe27a', '#fff3c4', '#ffb000']), add: true, w: 2.6, len: .05 }); } });
    [1.6, 2.2, 2.8].forEach(t => at(t - .45, () => firework(R(W * .2, W * .8), R(H * .12, H * .3), ['#ffd34d', '#ffffff'], { n: 60, sp: 280 })));
    at(IMP + .2, () => emojiRain(['🪙', '🪙', '✨'], 26, { span: 1.6, flip: true, onLand: 'clink', bounce: .5 }));
  },
  dragon() { const ROAR = 2.07, N = 56, cx = W / 2, cy = H * .4, U = Math.min(W, H * .6);
    dark = 1.7; darkCol = '20,4,0'; step.darkUntil = T + 4; letterbox(4.8);
    // путь головы: из глубины по спирали к камере, зависает перед зрителем, потом улетает вверх
    const head = t => { if (t < 1.9) { const u = t / 1.9, a = t * 4.2, r = (1 - u) * .9 + .15; return [cx + Math.cos(a) * U * r, cy + Math.sin(a) * U * r * .55, 2600 * (1 - ease(u)) + 120]; }
      if (t < 3.05) return [cx + Math.sin((t - 1.9) * 3) * 14, cy + Math.cos((t - 1.9) * 2) * 8, 120];
      const u = (t - 3.05) / 1.2; return [cx + u * U * .6, cy - u * H * .9, 120 + u * 900]; };
    const pj = p => { const k = F / (F + p[2]); return [W / 2 + (p[0] - W / 2) * k, H / 2 + (p[1] - H / 2) * k, k]; };
    actor(0, 4.4, 1, (t) => {
      const seg = []; for (let i = 0; i < N; i++) { const tt = t - i * .028; if (tt < 0) break; const p = head(tt); const q = pj(p); seg.push([p[2], q, i]); }
      seg.sort((a, b) => b[0] - a[0]);
      for (const [, [x, y, k], i] of seg) { if (i === 0) continue; const r = 50 * k * Math.pow(1 - i / N, .6) * (i < 4 ? .7 + i * .08 : 1);
        if (r < .5) continue; const g = ctx.createRadialGradient(x - r * .3, y - r * .45, r * .05, x, y + r * .1, r * 1.05);
        g.addColorStop(0, '#e9ffb0'); g.addColorStop(.3, '#5fd04a'); g.addColorStop(.62, '#1f7a2c'); g.addColorStop(.86, '#0b3d18'); g.addColorStop(1, '#f2c14e');
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(10,40,16,.55)'; ctx.lineWidth = Math.max(.5, r * .08); ctx.beginPath(); ctx.arc(x, y + r * .1, r * .7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); // чешуя
        if (i % 3 === 0) { ctx.fillStyle = i % 4 ? '#ffcf3a' : '#ff5a1f'; ctx.beginPath(); ctx.moveTo(x - r * .35, y - r * .75); ctx.lineTo(x, y - r * 1.55); ctx.lineTo(x + r * .35, y - r * .75); ctx.fill(); } }
      const p = head(t), [hx, hy, hk] = pj(p), sz = 190 * hk, im = emo('🐲');
      const pv = pj(head(Math.max(0, t - .05))), ang = t < 1.9 ? Math.max(-.6, Math.min(.6, Math.atan2(hy - pv[1], hx - pv[0]) * .25)) : 0;
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang); ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); ctx.restore();
    });
    flames(0, W, H + 10, 4.2, { rate: 35, k: .7 });
    at(ROAR - .12, () => { const fire = () => { const [hx, hy, hk] = pj(head(T - T0)); for (let i = 0; i < NQ(6); i++) add({ k: 'g', x: hx + R(-14, 14), y: hy + 40 * hk, z: 0, vx: R(-140, 140), vy: R(40, 200), vz: -R(380, 560), drag: .2, life: R(.6, .9), size: R(12, 24), grow: 24, a: .55, col: pick(['#ffb000', '#ff6a00', '#ff6a00', '#ff2d00', '#ff2d00']), add: true }); }; for (let i = 0; i < 26; i++) at(i * .035, fire); });
    const T0 = T;
    at(ROAR, () => { flash = .8; flashC = '#ff9a3c'; kick(1.8); darkCol = '60,14,0';
      for (let i = 0; i < NQ(80); i++) add({ k: 'g', x: R(0, W), y: R(H * .3, H + 20), vx: R(-60, 60), vy: -R(80, 300), life: R(1.4, 2.6), size: R(2, 4), col: pick(['#ffd34d', '#ff8a00']), add: true, wob: 40, wf: 4 }); });
    at(ROAR + .35, () => kick(1));
  },
};

/* ---------- кинематографичный звуковой слой для легендарных и эпических (поверх файла реакции, в такт ударам) ---------- */
let NOISE = null;
export function cineSfx(a, dest, id, lat = 0) {
  const kind = LEG[id] ? id : EPIC[id] ? 'epic' : null; if (!kind || !a || a.state === 'closed') return;
  if (!NOISE || NOISE.sampleRate !== a.sampleRate) { NOISE = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t0 = a.currentTime + lat + .02, M = a.createGain(); M.gain.value = .9; M.connect(dest);
  const env = (g, t, peak, att, dec) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(.0005, t + att + dec); };
  const noise = (t, dur, type, f0, f1, peak, att, dec) => { const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = NOISE; s.loop = true;
    fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); fl.Q.value = type === 'bandpass' ? 1.2 : .7;
    env(g, t, peak, att, dec); s.connect(fl).connect(g).connect(M); s.start(t); s.stop(t + att + dec + .05); };
  const boom = (t, k) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(36, t + .55);
    env(g, t, .55 * k, .006, 1.1); o.connect(g).connect(M); o.start(t); o.stop(t + 1.2); noise(t, .4, 'lowpass', 1800, 160, .28 * k, .003, .45); };
  const riser = (t, d, k) => noise(t, d, 'bandpass', 350, 3200, .09 * k, d * .95, .06);
  const glass = t => { noise(t, .3, 'highpass', 2500, 6000, .16, .002, .3); for (let i = 0; i < 14; i++) { const o = a.createOscillator(), g = a.createGain(), tt = t + Math.random() * .3;
    o.frequency.value = 2400 + Math.random() * 5200; env(g, tt, .035, .002, .25 + Math.random() * .3); o.connect(g).connect(M); o.start(tt); o.stop(tt + .7); } };
  const sh = (t, d) => { for (let i = 0; i < 5; i++) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 1760 * Math.pow(1.5, i % 3) * (1 + i * .003);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.012, t + .2); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(M); o.start(t); o.stop(t + d + .05); } };
  if (kind === 'diamond') { riser(t0, .34, .7); boom(t0 + .36, .45); sh(t0 + .4, 2); glass(t0 + 2.6); boom(t0 + 2.6, .35); }
  else if (kind === 'cup') { riser(t0 + .1, .95, .9); boom(t0 + 1.07, .8); }
  else if (kind === 'dragon') { riser(t0 + .9, 1.15, .9); boom(t0 + 2.07, 1); noise(t0 + 2, 1, 'lowpass', 900, 300, .22, .08, 1); }
  else boom(t0 + EPIC[id].beat, .4);
}

export function fxPlay(id, o = {}) {
  const f = FX[id]; if (!f) return false;
  ensure(); resize(); light = !LEG[id] && !EPIC[id] && bgLight(); floorFn = o.floors || null; floors = floorFn ? floorFn() || [] : [];
  T = 0; timeline = []; actors = []; step.ft = 0; step.darkUntil = 0; darkCol = '8,10,28'; onShake = o.onShake || null;
  if (LEG[id] && !lowFx()) { parts = []; LEG[id](o); } else { if (EPIC[id]) epic(EPIC[id]); f(o); } run(); return true;
}
export function fxStop() { parts = []; timeline = []; actors = []; flash = 0; dark = 0; shake = 0; }
export const fxHas = id => !!FX[id];
export const fxTier = id => LEG[id] ? 'l' : EPIC[id] ? 'e' : '';
