/* ---------- Живые 3D-питомцы ----------
   Модели: свои — слеплены скриптом tools/pets (одна гладкая поверхность + скелет), движения — pet-anim.js.
   Дракон — Quaternius «Animated Monsters» (CC0). Рендер — three.js (MIT).
   Питомец живёт на «сцене» (низ шапки на главной, бортик лотка в игре, рядом с аватаркой в профиле) и ведёт себя
   как компаньон: бродит, оглядывается, ест, смотрит на тебя, ночью спит; радуется и грустит по событиям игры;
   отвечает на касание. Рисуются только видимые сцены; в покое — реже кадры; на фоне вкладки — ничего. */
import { Rig, petRigged, FLY } from './pet-anim.js';
let M = null, mP = null;
const BUF = new Map();
const three = () => mP || (mP = import('./three-lite.js').then(m => (M = m)));
const fileOf = model => model === 'dragon' ? 'ae/dragon.glb' : `ae/pets/${model}.glb`;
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

const STAGES = new Set(); let raf = 0, last = 0;
function loop(now) {
  raf = STAGES.size ? requestAnimationFrame(loop) : 0;
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  if (document.hidden) return;
  for (const s of STAGES) s.tick(dt, now);
}
const startLoop = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };

// у дракона только полёт и «удар»
const DCLIP = { idle: 'Dragon_Flying', walk: 'Dragon_Flying', run: 'Dragon_Flying', eat: 'Dragon_Flying', dance: 'Dragon_Flying', yes: 'Dragon_Flying', no: 'Dragon_Hit', rest: 'Dragon_Flying' };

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
      await three(); const ab = await buf(model); if (this.dead || this.want !== model) return;
      if (!this.ensure()) return this.fallback();
      const gltf = await new Promise((res, rej) => new M.GLTFLoader().parse(ab, model === 'dragon' ? 'ae/' : 'ae/pets/', res, rej));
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
      Rr.outputColorSpace = M.SRGBColorSpace; Rr.toneMapping = M.ACESFilmicToneMapping; Rr.toneMappingExposure = 1.05; Rr.setClearColor(0, 0);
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
    this.R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.R.setSize(w, h, false);
    // камера: питомец ростом size·h; ширина «пола» по сцене зависит от пропорций
    const H = 1 / this.o.size, dist = H / 2 / Math.tan(this.o.fov * Math.PI / 360);
    this.cam.aspect = w / h; this.cam.position.set(0, H * .52, dist * .97); this.cam.lookAt(0, H * .42, 0); this.cam.updateProjectionMatrix();
    this.halfW = Math.max(0, Math.tan(this.o.fov * Math.PI / 360) * dist * this.cam.aspect - (this.want === 'dragon' ? .85 : this.pet && this.pet.rig ? this.fit(w / h, H) : .55));
    this.px = { w, h }; this.dirty = true;
  }
  // питомец целиком влезает в сцену: по росту и по длине. Возвращает половину его ширины
  fit(asp, H) {
    const p = this.pet, c = p.rig.c, k = Math.min(c.z || 1, H * .84 / p.hh, H * asp * .97 / c.w); p.k = k; p.room = Math.max(.09, H * .82 - p.hh * k); p.root.scale.setScalar(k); return c.w * k * .5;
  }
  mountRig(gltf, model) {
    const root = gltf.scene, wrap = new M.Object3D(), body = new M.Object3D(); let fur = null;
    root.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; if (o.material.name === 'fur') fur = o.material; });
    const rig = new Rig(M, root, model); body.add(root); wrap.add(body); this.sc.add(wrap);
    const dir = Math.random() < .5 ? -1 : 1;
    this.pet = { wrap, body, root, rig, fur, dragon: false, model, hh: model === 'snake' ? .5 : rig.hh, k: 1, dir, x: 0, yaw: dir * rig.c.view, tYaw: dir * rig.c.view, v: 0, st: 'idle', until: 0, t: 0, tx: 0, sleep: false, jump: 0, spin: 0 };
    rig.play('idle', .01); this.next(R(1, 2.2)); this.resize();
  }
  mount(gltf, model) {
    if (petRigged(model)) return this.mountRig(gltf, model);
    const root = gltf.scene, dragon = model === 'dragon';
    // дракон: те же «живые» материалы, что в легендарной реакции (у исходной модели они тёмные)
    const DM = { Main: { color: 0xb8231a, roughness: .5, metalness: .15 }, Belly: { color: 0xf0b84a, roughness: .45, metalness: .3 }, Wings: { color: 0x6a1418, roughness: .7, emissive: 0x2a0204 },
      Claws: { color: 0xf3ead8, roughness: .4 }, Eyes: { color: 0xffd23a, emissive: 0xffb000, emissiveIntensity: 2.5 } };
    root.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false;
      if (dragon) { const nm = o.material && o.material.name; o.material && o.material.dispose(); o.material = new M.MeshStandardMaterial(Object.assign({ flatShading: true, side: 2 }, DM[nm] || DM.Main)); } });
    // нормируем рост до 1 и ставим на «пол»
    const box = new M.Box3().setFromObject(root), hgt = Math.max(.01, box.max.y - box.min.y, (box.max.x - box.min.x) * (dragon ? .62 : .78)), k = (dragon ? 1.15 : 1) / hgt;
    const wrap = new M.Object3D(), body = new M.Object3D(); root.scale.setScalar(k); root.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k);
    if (dragon) root.position.y -= .1;
    body.add(root); wrap.add(body); this.sc.add(wrap);
    const mix = new M.AnimationMixer(root), acts = {};
    for (const c of gltf.animations) acts[c.name] = mix.clipAction(c);
    this.pet = { wrap, body, root, mix, acts, dragon, model, cur: null, x: 0, yaw: 0, tYaw: 0, spin: 0, jump: 0, st: 'idle', until: 0, react: null, t: 0, tx: 0, sleep: false, look: 0 };
    this.anim('idle', { now: true }); this.next(R(1.5, 3));
    this.mixer = mix; this.resize();
  }
  clearPet() {
    const p = this.pet; if (!p) return; this.pet = null;
    p.mix && p.mix.stopAllAction(); this.sc.remove(p.wrap); if (this.thr) this.thr.visible = false;
    p.wrap.traverse(o => { if (o.isMesh) { o.geometry && o.geometry.dispose(); const ms = [].concat(o.material || []); ms.forEach(m => { m.map && m.map.dispose(); m.dispose(); }); if (o.skeleton) o.skeleton.dispose(); } });
  }
  // плавная смена анимации; reps — сколько раз проиграть (иначе по кругу)
  anim(name, { reps = 0, now = false, speed = 1 } = {}) {
    const p = this.pet; if (!p) return 0; if (p.rig) return p.rig.play(name);
    const a = p.acts[DCLIP[name] || name] || Object.values(p.acts)[0]; if (!a) return 0;
    a.enabled = true; a.setEffectiveTimeScale(speed); a.setEffectiveWeight(1);
    if (reps) { a.setLoop(M.LoopRepeat, reps); a.clampWhenFinished = true; } else a.setLoop(M.LoopRepeat, Infinity);
    if (p.cur !== a || reps) { a.reset(); if (p.cur && p.cur !== a && !now) { a.crossFadeFrom(p.cur, .22, false); } a.play(); p.cur = a; }
    return a.getClip().duration * (reps || 1) / speed;
  }
  next(sec) { if (this.pet) this.pet.until = this.pet.t + sec; }
  // события: pat (погладили), trick (5 касаний), joy (ЕЦЦЫ/победа), yes (хороший ход), sad (ноль/проигрыш), look (обратить внимание), eat
  react(kind) {
    const p = this.pet; if (!p) return;
    if (p.sleep && kind !== 'pat' && !kind.startsWith('trick')) return; // спящего не будим событиями игры
    p.sleep = false; p.st = 'react'; if (p.rig) return this.reactRig(kind); p.tYaw = 0; let d = 1;
    if (kind === 'pat') { d = this.anim('yes', { reps: 3 }); p.jump = .35; }
    else if (kind === 'trick') { d = this.anim('dance', { reps: 6 }); p.spin = Math.PI * 2; p.jump = .6; }
    else if (kind === 'joy') { d = this.anim('dance', { reps: p.dragon ? 3 : 6 }); p.jump = .5; if (p.dragon) p.spin = Math.PI * 2; }
    else if (kind === 'yes') { d = this.anim('yes', { reps: 3 }); }
    else if (kind === 'sad') { d = this.anim('no', { reps: p.dragon ? 1 : 4 }); }
    else if (kind === 'eat') { d = this.anim('eat', { reps: 4 }); }
    else if (kind === 'look') { d = this.anim('idle'); d = 1.6; }
    this.next(Math.max(.6, Math.min(4, d))); this.dirty = true;
  }
  // возвращает название трюка (если это трюк). kind 'trick:имя' — конкретный трюк
  reactRig(kind) {
    const p = this.pet, r = p.rig; let n = kind; p.tYaw = p.dir * r.c.view * (r.c.w > 1.1 ? 1 : .55);
    if (kind.startsWith('trick')) { n = kind.slice(6) || r.trick(this.lv); if (n === 'rollover' || n === 'cartwheel') p.tYaw = 0; }
    else if (kind === 'joy' && Math.random() < .5) n = r.trick(this.lv);
    else if (kind === 'look') { this.anim('idle'); r.gl[2] = -p.yaw * .5; r.gl[3] = -.12; r.gt = 1.5; this.next(1.5); return ''; }
    const d = r.play(n); this.next(d + .05); this.dirty = true; return n;
  }
  decideRig() {
    const p = this.pet, r = p.rig, c = r.c, night = this.o.night && this.o.night();
    if (night && !p.sleep && Math.random() < .7) { p.sleep = true; p.st = 'sleep'; p.tYaw = p.dir * c.view; r.play('sleep', .9); return this.next(R(20, 40)); }
    if (p.sleep && night) return this.next(R(20, 40));
    p.sleep = false; const calm = reduced(), roam = calm ? 0 : this.o.roam, lim = this.halfW * roam; let q = Math.random();
    if (lim > .12) { const w = c.walk || .52; if (q < w && p.st !== 'walk') { let tx = R(-lim, lim); if (Math.abs(tx - p.x) < .5) tx = clamp(p.x + (p.x > 0 ? -1 : 1) * R(.6, 1.6), -lim, lim); p.st = 'walk'; p.tx = tx; p.dir = tx > p.x ? 1 : -1; p.tYaw = p.dir * 1.28; this.anim('walk'); return this.next(20); } q = Math.random(); }
    if (q < .22 && !calm) { p.st = 'react'; return void this.reactRig('trick'); }
    if (q < .42) { p.st = 'eat'; p.tYaw = p.dir * c.view; return this.next(this.anim('eat')); }
    if (q < .62 && c.sit) { p.st = 'sit'; p.tYaw = p.dir * c.view * .7; r.play('sit', .5); return this.next(R(3, 6)); }
    if (q < .74) p.dir = -p.dir;
    p.st = 'idle'; p.tYaw = p.dir * c.view * R(.6, 1.1); if (r.name !== 'idle') this.anim('idle'); this.next(R(1.6, 3.6));
  }
  tickRig(dt) {
    const p = this.pet, r = p.rig, c = r.c; this.acc = (this.acc || 0) + dt; const busy = p.st !== 'sleep' && p.st !== 'idle' && p.st !== 'sit' || r.fade < 1 || Math.abs(p.tYaw - p.yaw) > .02 || this.dirty;
    if (this.acc < (busy ? 0 : 1 / 32)) return; dt = Math.min(.05, this.acc); this.acc = 0; this.dirty = false; p.t += dt; let dist = 0;
    if (p.st === 'walk') {
      const dx = p.tx - p.x, face = clamp(p.yaw * Math.sign(dx) / 1.1, 0, 1), want = c.sp * face * clamp(Math.abs(dx) / .12, .25, 1); p.v += (want - p.v) * (1 - Math.exp(-dt * 6)); dist = Math.min(Math.abs(dx), p.v * dt * p.k); p.x += Math.sign(dx) * dist; dist = Math.max(dist / p.k, face < .6 ? c.sp * .4 * dt : 0); // на развороте перебирает лапами
      if (Math.abs(dx) < .015) { p.st = 'idle'; p.v = 0; p.tYaw = p.dir * c.view; this.anim('idle'); this.next(R(.8, 2)); }
    } else { p.v = 0; if (p.t >= p.until) this.decideRig(); if (!this.pet) return; }
    p.x = clamp(p.x, -this.halfW, this.halfW);
    const oy = p.yaw; p.yaw += clamp((p.tYaw - p.yaw) * (1 - Math.exp(-dt * 5)), -dt * 4.5, dt * 4.5);
    const P = r.update(dt, { yr: (p.yaw - oy) / dt, dist, look: p.st !== 'walk' });
    const fly = FLY[r.name], lift = (fly ? r.bones[0].position.y : P.air) * p.k, low = lift > 0 ? lift * (Math.min(1, p.room / ((fly || .5) * p.k)) - 1) : 0; // не вылетать за верх сцены
    p.wrap.position.set(p.x, low, 0); p.wrap.rotation.y = p.yaw;
    // тень: меньше и бледнее, когда питомец в воздухе
    const y = Math.max(0, r.bones[0].position.y * p.k + low), side = Math.abs(Math.sin(p.yaw)), wd = c.w * p.k, nr = Math.min(wd, .5 * p.k + .1), f = 1 - Math.min(.5, y * .8); this.sh.position.set(p.x, .002, 0); this.sh.scale.set((nr + (wd - nr) * side) * 1.15 * f, (nr + (wd - nr) * (1 - side)) * .8 * f, 1); this.sh.material.opacity = .9 - Math.min(.55, y * 1.2);
    if (p.fur) { const h = P.hue; if (h > .001 || p.hue) { p.hue = h > .001; const m = p.fur; m.color.setScalar(1 - .75 * h); m.emissive.setHSL((p.t * .35) % 1, .9, .42); m.emissiveIntensity = h * .8; } }
    if (P.th > .01 || this.thr && this.thr.visible) { // паутинка сверху
      if (!this.thr) { this.thr = new M.Mesh(new M.CylinderGeometry(.006, .006, 1, 5), new M.MeshBasicMaterial({ color: 0xffffff, transparent: true })); this.sc.add(this.thr); }
      const rb = r.bones[0].position, b = y + .27 * p.k, L = 2.2 - b; this.thr.visible = P.th > .01; this.thr.material.opacity = P.th * .75; this.thr.scale.y = L; this.thr.position.set(p.x + rb.x * p.k * Math.cos(p.yaw), b + L / 2, 0); }
    this.R.render(this.sc, this.cam);
  }
  // мозг: что делать дальше, когда закончилось текущее
  decide() {
    const p = this.pet, night = this.o.night && this.o.night();
    if (night && !p.sleep && Math.random() < .7) { p.sleep = true; p.st = 'sleep'; p.tYaw = 0; this.anim('rest', { speed: .6 }); return this.next(R(20, 40)); }
    if (p.sleep && night) return this.next(R(20, 40));
    p.sleep = false;
    const r = Math.random(), roam = this.o.roam * (reduced() ? 0 : 1);
    if (roam > 0 && r < .42) { // прогулка
      const lim = this.halfW * roam; let tx = R(-lim, lim); if (Math.abs(tx - p.x) < .5) tx = clamp(p.x + (Math.random() < .5 ? -1 : 1) * R(.6, 1.4), -lim, lim);
      p.st = 'walk'; p.tx = tx; p.tYaw = tx > p.x ? 1.25 : -1.25; this.anim('walk'); return this.next(12);
    }
    if (r < .55 && !p.dragon) { p.st = 'eat'; p.tYaw = R(-.4, .4); return this.next(this.anim('eat', { reps: 5 })); }
    if (r < .72) { p.st = 'lookaround'; p.tYaw = R(-.9, .9); this.anim('idle'); return this.next(R(1.6, 3)); }
    p.st = 'idle'; p.tYaw = R(-.15, .15); this.anim('idle'); this.next(R(2.5, 6));
  }
  tick(dt, now) {
    const p = this.pet; if (!p || !this.R || !this.vis || this.dead) return;
    if (p.rig) return this.tickRig(dt);
    p.t += dt;
    if (p.st === 'walk') {
      const sp = (p.dragon ? .9 : .75) * dt, dx = p.tx - p.x;
      if (Math.abs(dx) <= sp) { p.x = p.tx; p.st = 'idle'; p.tYaw = 0; this.anim('idle'); this.next(R(1.2, 2.5)); }
      else p.x += Math.sign(dx) * sp * Math.min(1, Math.abs(p.yaw) / 1);  // идёт, когда повернулся
    } else if (p.t >= p.until) this.decide();
    p.x = clamp(p.x, -this.halfW, this.halfW);
    const k = 1 - Math.exp(-dt * 6); p.yaw += (p.tYaw - p.yaw) * k;
    if (p.spin > 0) { const s = Math.min(p.spin, dt * 9); p.spin -= s; p.body.rotation.y += s; if (p.spin <= 0) p.body.rotation.y = 0; }
    p.jump = Math.max(0, p.jump - dt * 1.4);
    const jy = p.jump > 0 ? Math.abs(Math.sin(p.jump * 9)) * p.jump * .55 : 0;
    const hover = p.dragon ? .22 + Math.sin(p.t * 2.2) * .07 : 0;
    const breathe = p.sleep ? 1 + Math.sin(p.t * 1.6) * .035 : 1;
    p.wrap.position.set(p.x, jy + hover, 0); p.wrap.rotation.y = p.yaw; p.body.scale.set(1, breathe, 1);
    this.sh.position.set(p.x, .002, 0); const ss = (p.dragon ? .75 : .95) * (1 - Math.min(.5, (jy + hover) * .5)); this.sh.scale.set(ss, ss * .6, 1); this.sh.material.opacity = .9 - Math.min(.5, jy + hover * .5);
    // в покое — около 30 кадров/с, в движении — каждый кадр
    const busy = p.st === 'walk' || p.st === 'react' || p.jump > 0 || p.spin > 0 || Math.abs(p.tYaw - p.yaw) > .02;
    this.acc = (this.acc || 0) + dt; if (!busy && !this.dirty && this.acc < 1 / 30) { return; }
    p.mix.update(this.acc); this.acc = 0; this.dirty = false;
    this.R.render(this.sc, this.cam);
  }
  // где питомец на экране (для касаний, сердечек и подписей)
  screen() {
    const p = this.pet; if (!p || !this.R) return null;
    const h = p.rig ? p.hh * p.k : 1, r = this.host.getBoundingClientRect(), v = new M.Vector3(p.x, (p.dragon ? .9 : .5 * h), 0).project(this.cam), top = new M.Vector3(p.x, p.dragon ? 1.65 : h * 1.1 + .03, 0).project(this.cam);
    const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height, ty = r.top + (1 - top.y) / 2 * r.height;
    return { x, y, top: ty, r: Math.max(26, (y - ty) * 1.3, p.rig ? p.rig.c.w * p.k * .32 * r.height * this.o.size : 0) };
  }
  hit(cx, cy) { const s = this.screen(); return !!s && Math.hypot(cx - s.x, cy - s.y) < s.r; }
  get sleeping() { return !!(this.pet && this.pet.sleep); }
  dispose() {
    this.dead = true; STAGES.delete(this); this.io.disconnect(); this.ro && this.ro.disconnect(); this.clearPet();
    if (this.R) { if (this.thr) { this.thr.geometry.dispose(); this.thr.material.dispose(); this.thr = null; } this.sh.geometry.dispose(); this.sh.material.dispose(); this.st.dispose(); this.R.dispose(); try { this.R.forceContextLoss(); } catch (e) { } this.cv.remove(); this.R = null; }
  }
}
