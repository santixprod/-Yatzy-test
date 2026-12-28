/* ---------- Живые 3D-питомцы ----------
   Модели слеплены скриптом tools/pets (одна гладкая поверхность + скелет), движения — pet-anim.js. Рендер — three.js (MIT). */
import { Rig, FLY, SIDE, petSide } from './pet-anim.js';
const HUNT = new Set(['pounce', 'snowdive', 'ballhunt', 'flyhunt']);
import { Props } from './pet-props.js';
import { mv } from './media-ver.js';
let M = null, mP = null;
const BUF = new Map();
const three = () => mP || (mP = import(mv('./three-lite.js')).then(m => (M = m)));
const fileOf = model => mv(`ae/pets/${model}.glb`);
function buf(model) {
  if (!BUF.has(model)) BUF.set(model, fetch(fileOf(model)).then(r => { if (!r.ok) throw new Error('pet ' + r.status); return r.arrayBuffer(); }).catch(e => { BUF.delete(model); throw e; }));
  return BUF.get(model);
}
export function petPreload(model) { if (model && pet3dOK()) { three().catch(() => {}); buf(model).catch(() => {}); } }
let glOK = null;
export function pet3dOK() {
  if (glOK === null) { try { const c = document.createElement('canvas'); glOK = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { glOK = false; } }
  return glOK;
}
const R = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const STAGES = new Set(); let raf = 0, last = 0, ema = .017;
function loop(now) {
  raf = STAGES.size ? requestAnimationFrame(loop) : 0;
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; ema += (dt - ema) * .03; /* телефон не успевает — питомец рисуется реже */
  if (document.hidden) return;
  for (const s of STAGES) s.tick(dt, now);
}
const startLoop = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };

export class PetStage {
  /* o: roam — насколько далеко бродит (0 — стоит на месте), size — рост питомца в долях высоты сцены,
        night — функция «сейчас ночь» (питомец спит), onHit — колбэк касания */
  constructor(host, o = {}) {
    this.host = host; this.o = Object.assign({ roam: 1, size: .8, fov: 26, night: null }, o); this.lv = 1;
    this.want = null; this.pet = null; this.vis = true; this.dead = false;
    this.io = new IntersectionObserver(es => { for (const e of es) this.vis = e.isIntersecting; }); this.io.observe(host);
    STAGES.add(this); startLoop();
  }
  async set(model) {
    if (this.want === model && (this.pet || this.loading)) return;
    this.want = model;
    if (!model) { this.clearPet(); this.host.classList.remove('p3on'); return; }
    if (!pet3dOK()) return this.fallback();
    this.loading = true;
    try {
      // в окне — собираем, когда оно уже доехало: иначе сборка модели подвешивает выезд
      const slid = !this.pet && this.host.closest('.ov') ? new Promise(r => setTimeout(r, 460)) : 0;
      await three(); const ab = await buf(model); await slid; if (this.dead || this.want !== model) return;
      if (!this.ensure()) return this.fallback();
      const gltf = await new Promise((res, rej) => new M.GLTFLoader().parse(ab, 'ae/pets/', res, rej));
      if (this.dead || this.want !== model) return;
      this.clearPet(); this.mount(gltf, model); this.host.classList.add('p3on'); this.host.classList.remove('p3fb');
    } catch (e) { console.warn('pet3d', e); this.fallback(); }
    finally { this.loading = false; }
  }
  fallback() { this.host.classList.add('p3fb'); }
  ensure() {
    if (this.R) return true;
    try {
      const cv = document.createElement('canvas'); cv.className = 'p3c'; this.host.appendChild(cv);
      const Rr = new M.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power', premultipliedAlpha: true });
      Rr.debug.checkShaderErrors = false; Rr.outputColorSpace = M.SRGBColorSpace; Rr.toneMapping = M.ACESFilmicToneMapping; Rr.toneMappingExposure = 1.05; Rr.setClearColor(0, 0);
      const sc = new M.Scene(), cam = new M.PerspectiveCamera(this.o.fov, 1, .1, 60);
      sc.add(new M.HemisphereLight(0xffffff, 0x7a6a90, 1.9));
      const key = new M.DirectionalLight(0xfff2e0, 2.3); key.position.set(2.5, 5, 6); sc.add(key);
      const rim = new M.DirectionalLight(0x9fb4ff, 1.1); rim.position.set(-4, 3, -3); sc.add(rim);
      // мягкая тень под лапами
      const c2 = document.createElement('canvas'); c2.width = c2.height = 64; const g = c2.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const st = new M.CanvasTexture(c2), sh = new M.Mesh(new M.PlaneGeometry(1, 1), new M.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.renderOrder = -1; sc.add(sh);
      Object.assign(this, { R: Rr, sc, cam, sh, st, cv });
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.host); this.resize();
      return true;
    } catch (e) { console.warn('pet3d gl', e); return false; }
  }
  resize() {
    if (!this.R) return; const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
    this.R.setPixelRatio(Math.min(this.o.eco ? 1.5 : 2, devicePixelRatio || 1)); this.R.setSize(w, h, false);
    // камера: питомец ростом size·h; ширина «пола» по сцене зависит от пропорций
    const H = 1 / this.o.size, dist = H / 2 / Math.tan(this.o.fov * Math.PI / 360);
    this.cam.aspect = w / h; this.cam.position.set(0, H * .52, dist * .97); this.cam.lookAt(0, H * .42, 0); this.cam.updateProjectionMatrix();
    this.halfW = Math.max(0, Math.tan(this.o.fov * Math.PI / 360) * dist * this.cam.aspect - (this.pet ? this.fit(w / h, H) : .55));
    this.px = { w, h }; this.dirty = true;
  }
  // питомец целиком влезает в сцену: по росту и по длине. Возвращает половину его ширины
  fit(asp, H) {
    const p = this.pet, c = p.rig.c, k = Math.min(c.z || 1, H * .84 / p.hh, H * asp * .97 / c.w); p.k = k; p.room = Math.max(.09, H * .82 - p.hh * k); p.root.scale.setScalar(k); return c.w * k * .5;
  }
  mount(gltf, model) {
    const root = gltf.scene, wrap = new M.Object3D(), body = new M.Object3D(); let fur = null;
    root.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; if (o.material.name === 'fur') fur = o.material; });
    const rig = new Rig(M, root, model); body.add(root); wrap.add(body); this.sc.add(wrap);
    const dir = Math.random() < .5 ? -1 : 1;
    this.pet = { wrap, body, root, rig, fur, model, hh: model === 'snake' ? .5 : rig.hh, k: 1, dir, x: 0, yaw: dir * rig.c.view, tYaw: dir * rig.c.view, v: 0, st: 'idle', until: 0, t: 0, tx: 0, sleep: false, jump: 0, spin: 0 };
    rig.play('idle', .01); this.next(R(1, 2.2)); this.resize();
  }
  clearPet() {
    const p = this.pet; if (!p) return; this.pet = null;
    if (p.props) { p.props.dispose(); p.props = null; } this.sc.remove(p.wrap); if (this.thr) this.thr.visible = false; if (this.fl) this.fl.forEach(f => { f.m.visible = false; });
    p.wrap.traverse(o => { if (o.isMesh) { o.geometry && o.geometry.dispose(); const ms = [].concat(o.material || []); ms.forEach(m => { m.map && m.map.dispose(); m.dispose(); }); if (o.skeleton) o.skeleton.dispose(); } });
  }
  anim(name) { return this.pet ? this.pet.rig.play(name) : 0; }
  next(sec) { if (this.pet) this.pet.until = this.pet.t + sec; }
  // события: pat (погладили), trick (5 касаний), joy (ЕЦЦЫ/победа), yes (хороший ход), sad (ноль/проигрыш), look (обратить внимание), eat
  react(kind) {
    const p = this.pet; if (!p) return;
    if (p.sleep && kind !== 'pat' && !kind.startsWith('trick')) return; // спящего не будим событиями игры
    p.sleep = false; p.st = 'react'; return this.reactRig(kind);
  }
  // возвращает название трюка (если это трюк). kind 'trick:имя' — конкретный трюк
  // колесо — лицом к зрителю, охота, кувырок и еда — боком: так видно движение
  face(n) { const p = this.pet; if (n === 'cartwheel') p.tYaw = 0; else if (SIDE.has(n) || (n === 'eat' || n === 'munch' || n === 'peck') && petSide(p.model)) p.tYaw = p.dir * 1.2; else if (n === 'bellyup') p.tYaw = p.dir * .8; }
  reactRig(kind) {
    const p = this.pet, r = p.rig; let n = kind; p.tYaw = p.dir * r.c.view * (r.c.w > 1.1 ? 1 : .55);
    if (kind.startsWith('trick')) { n = kind.slice(6) || r.trick(this.lv); this.face(n); }
    else if (kind === 'joy' && Math.random() < .5) n = r.trick(this.lv);
    else if (kind === 'look') { this.anim('idle'); r.gl[2] = -p.yaw * .5; r.gl[3] = -.12; r.gt = 1.5; this.next(1.5); return ''; }
    if (n === 'eat') this.face(n); const d = r.play(n); this.next(d + .05); this.dirty = true; return n;
  }
  // script — своя режиссура вместо «мозга», turn — доворот (тестер животных)
  decide() {
    if (this.script) return this.script();
    const p = this.pet, r = p.rig, c = r.c, night = this.o.night && this.o.night();
    if (night && !p.sleep && Math.random() < .7) { p.sleep = true; p.st = 'sleep'; p.tYaw = p.dir * c.view; r.play('sleep', .9); return this.next(R(20, 40)); }
    if (p.sleep && night) return this.next(R(20, 40));
    p.sleep = false; const calm = reduced(), roam = calm ? 0 : this.o.roam, lim = this.halfW * roam; let q = Math.random();
    if (lim > .12) { const w = c.walk || .52; if (q < w && p.st !== 'walk') { let tx = R(-lim, lim); if (Math.abs(tx - p.x) < .5) tx = clamp(p.x + (p.x > 0 ? -1 : 1) * R(.6, 1.6), -lim, lim); p.st = 'walk'; p.tx = tx; p.dir = tx > p.x ? 1 : -1; p.tYaw = p.dir * 1.28; this.anim('walk'); return this.next(20); } q = Math.random(); }
    // в профиле питомец позирует: стоит, иногда садится. Трюки — только когда его тронут
    if (this.o.still) { if (q < .4 && c.sit && p.st !== 'sit') { p.st = 'sit'; p.tYaw = p.dir * c.view * .7; r.play('sit', .9); return this.next(R(9, 16)); } p.st = 'idle'; p.tYaw = p.dir * c.view * .8; if (r.name !== 'idle') r.play('idle', .9); return this.next(R(8, 14)); }
    if (q < .22 && !calm) { p.st = 'react'; return void this.reactRig('trick'); }
    if (q < .42) { p.st = 'eat'; p.tYaw = p.dir * c.view; this.face('eat'); return this.next(this.anim('eat')); }
    if (q < .62 && c.sit) { p.st = 'sit'; p.tYaw = p.dir * c.view * .7; r.play('sit', .5); return this.next(R(3, 6)); }
    if (q < .74) p.dir = -p.dir;
    p.st = 'idle'; p.tYaw = p.dir * c.view * R(.6, 1.1); if (r.name !== 'idle') this.anim('idle'); this.next(R(1.6, 3.6));
  }
  tick(dt) {
    const p = this.pet; if (!p || !this.R || !this.vis || this.dead) return; if (document.documentElement.classList.contains('lock') && !this.dirty && (this.inOv ??= !!this.host.closest('.ov')) === false) return; /* поверх открыто окно — питомца под ним не рисуем */
    const r = p.rig, c = r.c; this.acc = (this.acc || 0) + dt; const busy = p.st !== 'sleep' && p.st !== 'idle' && p.st !== 'sit' || r.fade < 1 || Math.abs(p.tYaw - p.yaw) > .02 || this.dirty;
    if (this.acc < (window.__rx ? 1 / 16 : ema > .042 ? 1 / 20 : this.o.eco ? (busy ? 1 / 32 : 1 / 21) : busy ? 0 : 1 / 32)) return; /* eco — в партии: кадры нужнее кубикам */ /* идёт реакция — видеокарту отдаём ей */ dt = Math.min(.05, this.acc); this.acc = 0; this.dirty = false; p.t += dt; let dist = 0;
    if (p.st === 'walk') {
      const dx = p.tx - p.x, face = clamp(p.yaw * Math.sign(dx) / 1.1, 0, 1), want = c.sp * face * clamp(Math.abs(dx) / .12, .25, 1); p.v += (want - p.v) * (1 - Math.exp(-dt * 6)); dist = Math.min(Math.abs(dx), p.v * dt * p.k); p.x += Math.sign(dx) * dist; dist = Math.max(dist / p.k, face < .6 ? c.sp * .4 * dt : 0); // на развороте перебирает лапами
      if (Math.abs(dx) < .015) { p.st = 'idle'; p.v = 0; p.tYaw = p.dir * c.view; this.anim('idle'); this.next(R(.8, 2)); }
    } else { p.v = 0; if (p.t >= p.until) this.decide(); if (!this.pet) return; }
    p.x = clamp(p.x, -this.halfW, this.halfW);
    const oy = p.yaw; p.yaw += clamp((p.tYaw - p.yaw) * (1 - Math.exp(-dt * 5)), -dt * 4.5, dt * 4.5);
    const P = r.update(dt, { yr: (p.yaw - oy) / dt, dist, look: p.st !== 'walk' });
    const fly = FLY[r.name], lift = (fly ? r.bones[0].position.y : P.air) * p.k, low = lift > 0 ? lift * (Math.min(1, p.room / ((fly || .5) * p.k)) - 1) : 0; // не вылетать за верх сцены
    p.wrap.position.set(p.x, low, 0); p.wrap.rotation.y = p.yaw + (this.turn || 0);
    // охота занимает больше места: камера сдвигается к добыче, а в узкой сцене чуть отъезжает
    const hunt = HUNT.has(r.name), hw = this.halfW + c.w * p.k * .5, a0 = p.x - .62 * p.k * p.dir, fr = r.name === 'snowdive' ? 1.5 : 1.15, a1 = p.x + fr * p.k * p.dir, half = (.62 + fr) * p.k / 2, zm = hunt ? Math.max(.62, Math.min(1, hw / half)) : 1, W = hw / zm, mid = (a0 + a1) / 2, pan = hunt ? clamp(0, Math.max(a0, a1) - W, Math.min(a0, a1) + W) : 0;
    const e = 1 - Math.exp(-dt * 4), cam = this.cam; cam.position.x += ((hunt && zm < 1 ? mid : pan) - cam.position.x) * e; if (Math.abs(zm - cam.zoom) > .001) { cam.zoom += (zm - cam.zoom) * e; cam.updateProjectionMatrix(); }
    // тень: меньше и бледнее, когда питомец в воздухе
    const y = Math.max(0, r.bones[0].position.y * p.k + low), side = Math.abs(Math.sin(p.yaw)), wd = c.w * p.k, nr = Math.min(wd, .5 * p.k + .1), f = 1 - Math.min(.5, y * .8); this.sh.position.set(p.x, .002, 0); this.sh.scale.set((nr + (wd - nr) * side) * 1.15 * f, (nr + (wd - nr) * (1 - side)) * .8 * f, 1); this.sh.material.opacity = .9 - Math.min(.55, y * 1.2);
    if (p.fur) { const h = P.hue; if (h > .001 || p.hue) { p.hue = h > .001; const m = p.fur; m.color.setScalar(1 - .75 * h); m.emissive.setHSL((p.t * .35) % 1, .9, .42); m.emissiveIntensity = h * .8; } }
    if (P.th > .01 || this.thr && this.thr.visible) { // паутинка сверху
      if (!this.thr) { this.thr = new M.Mesh(new M.CylinderGeometry(.006, .006, 1, 5), new M.MeshBasicMaterial({ color: 0xffffff, transparent: true })); this.sc.add(this.thr); }
      const rb = r.bones[0].position, b = y + .27 * p.k, L = 2.2 - b; this.thr.visible = P.th > .01; this.thr.material.opacity = P.th * .75; this.thr.scale.y = L; this.thr.position.set(p.x + rb.x * p.k * Math.cos(p.yaw), b + L / 2, 0); }
    if (P.items.length || p.props) { if (!p.props) p.props = new Props(M, p.root); p.props.sync(P.items); if (!P.items.length && r.name === 'idle') { p.props.dispose(); p.props = null; } }
    if (P.fire > .02 || P.smoke > .02 || P.crumb > .02 || this.flN) this.flame(dt, P);
    this.R.render(this.sc, this.cam);
  }
  // частицы изо рта: огонь (желтеет → краснеет → тает), дымок и крошки
  flame(dt, P) {
    if (!this.fl) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.45, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); this.ft = new M.CanvasTexture(c); const geo = new M.PlaneGeometry(1, 1);
      this.fl = Array.from({ length: 40 }, (_, i) => { const m = new M.Mesh(geo, new M.MeshBasicMaterial({ map: this.ft, transparent: true, depthWrite: false, toneMapped: false })); m.visible = false; m.renderOrder = 5 + i; this.sc.add(m); return { m, a: 9, T: 1, v: new M.Vector3(), s: 1, k: 0 }; }); this.fv = new M.Vector3(); this.fq = new M.Quaternion(); this.fe = [0, 0, 0]; }
    const p = this.pet, r = p.rig, rate = [P.fire * 46, P.smoke * 9, P.crumb * 26]; let n = 0; r.bones[0].updateWorldMatrix(true, true); this.fv.copy(r.anchor('mouth')).applyMatrix4(r.bones[0].parent.matrixWorld); r.bones[r.ix.head].getWorldQuaternion(this.fq);
    for (let k = 0; k < 3; k++) { this.fe[k] = rate[k] > .5 ? this.fe[k] + dt * rate[k] : 0; while (this.fe[k] >= 1) { this.fe[k]--; const f = this.fl.find(x => x.a >= x.T); if (!f) break; f.a = 0; f.k = k; f.T = k === 0 ? R(.38, .62) : k === 1 ? R(.8, 1.3) : R(.35, .55); f.s = R(.8, 1.2) * p.k; f.m.position.copy(this.fv); f.m.rotation.z = R(0, 6);
      if (k === 0) f.v.set(R(-.12, .12), R(-.16, .02), 1).applyQuaternion(this.fq).multiplyScalar(R(.75, 1.05) * p.k); else if (k === 1) { f.v.set(R(-.05, .05), R(.1, .2), R(.04, .1)); f.m.position.y += .05 * p.k; } else { f.v.set(R(-.3, .3), R(.15, .5), R(.0, .25)).multiplyScalar(p.k); f.m.material.color.setHex(P.col || 0xffffff); } } }
    for (const f of this.fl) { f.a += dt; const u = f.a / f.T, m = f.m, q = m.material; if (u >= 1) { m.visible = false; continue; } n++; m.visible = true;
      if (f.k === 2) { f.v.y -= dt * 2.6 * p.k; m.position.addScaledVector(f.v, dt); m.position.y = Math.max(.008, m.position.y); m.scale.setScalar(.03 * f.s); q.opacity = 1 - u * u; continue; }
      m.position.addScaledVector(f.v, dt * (1 - u * .55)); if (f.k) { m.scale.setScalar(f.s * (.035 + .11 * u)); q.color.setRGB(.8, .82, .88); q.opacity = .42 * (1 - u); continue; }
      m.position.y += u * dt * .25; m.scale.setScalar(f.s * (.055 + .2 * u)); q.color.setHSL(.14 - .125 * u, 1, .6 - .12 * u); q.opacity = u < .6 ? .95 : (1 - u) / .4 * .95; }
    this.flN = n;
  }
  // где питомец на экране (для касаний, сердечек и подписей)
  screen() {
    const p = this.pet; if (!p || !this.R) return null;
    const h = p.hh * p.k, r = this.host.getBoundingClientRect(), v = new M.Vector3(p.x, h * .5, 0).project(this.cam), top = new M.Vector3(p.x, h * 1.1 + .03, 0).project(this.cam);
    const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height, ty = r.top + (1 - top.y) / 2 * r.height;
    return { x, y, top: ty, r: Math.max(26, (y - ty) * 1.3, p.rig.c.w * p.k * .32 * r.height * this.o.size) };
  }
  hit(cx, cy) { const s = this.screen(); return !!s && Math.hypot(cx - s.x, cy - s.y) < s.r; }
  get sleeping() { return !!(this.pet && this.pet.sleep); }
  dispose() {
    this.dead = true; STAGES.delete(this); this.io.disconnect(); this.ro && this.ro.disconnect(); this.clearPet();
    if (this.R) { if (this.thr) { this.thr.geometry.dispose(); this.thr.material.dispose(); this.thr = null; } if (this.fl) { this.fl[0].m.geometry.dispose(); this.fl.forEach(f => f.m.material.dispose()); this.ft.dispose(); this.fl = null; } this.sh.geometry.dispose(); this.sh.material.dispose(); this.st.dispose(); this.R.dispose(); try { this.R.forceContextLoss(); } catch (e) { } this.cv.remove(); this.R = null; }
  }
}
