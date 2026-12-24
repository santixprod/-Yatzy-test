// Легендарная реакция «Дракон»: настоящая 3D-модель (Animated Monsters by Quaternius, CC0) на three.js (MIT)
// и огонь из частиц. Время сцены задаёт внешний clock() — секунды от начала звука, поэтому картинка не отстаёт от звука.
import { mv } from './media-ver.js';
let T3 = null, GLB = null, loading = null;
export function dragonLoad() {
  if (loading) return loading;
  loading = import(mv('./three-lite.js')).then(m => { T3 = m; return new Promise((ok, no) => new m.GLTFLoader().load('ae/dragon.glb', g => { GLB = g; ok(); }, undefined, no)); })
    .catch(e => { loading = null; throw e; });
  return loading;
}
export const dragonReady = () => !!GLB;

const ROAR = 2.07, FIRE0 = 1.98, FIRE1 = 3.45, END = 4.8;
const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3), lerp = (a, b, u) => a + (b - a) * u;
// путь: из глубины по дуге к зрителю, зависает, дышит огнём в камеру и улетает над головой
function path(t, out) {
  if (t < 1.85) { const u = ease(t / 1.85), a = (1 - u) * 2.6;
    out.set(Math.sin(a) * 11 * (1 - u), lerp(6, 0.1, u) + Math.cos(a * 1.3) * 2.5 * (1 - u), lerp(-70, 1.4, u)); }
  else if (t < 3.6) out.set(Math.sin((t - 1.85) * 1.7) * .25, .1 + Math.sin((t - 1.85) * 3.1) * .18, 1.4);
  else { const v = Math.max(0, Math.min(1, (t - 3.6) / 1.2)), u = v * v * (1.6 - .6 * v); out.set(Math.sin((t - 1.85) * 1.7) * .25 * (1 - v) + lerp(0, 2.2, u), .1 + Math.sin((t - 1.85) * 3.1) * .18 * (1 - v) + lerp(0, 9.5, u), lerp(1.4, 2.6, u)); }
  return out;
}
function glowTex(m) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new m.CanvasTexture(c);
}
// система частиц: массив позиций/цветов/размеров в одном буфере — один draw call на весь огонь
function particles(m, n, blending, tex) {
  const geo = new m.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), sz = new Float32Array(n);
  for (const [k, a, s] of [['position', pos, 3], ['color', col, 4], ['size', sz, 1]]) { const at = new m.BufferAttribute(a, s); at.setUsage(m.DynamicDrawUsage); geo.setAttribute(k, at); }
  const mat = new m.ShaderMaterial({ uniforms: { map: { value: tex }, scale: { value: 400 } }, transparent: true, depthWrite: false, blending,
    vertexShader: 'attribute float size;attribute vec4 color;varying vec4 vC;uniform float scale;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform sampler2D map;varying vec4 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC.rgb,vC.a*t.a);}' });
  const pts = new m.Points(geo, mat); pts.frustumCulled = false;
  return { pts, pos, col, sz, geo, list: [], n };
}
function flush(P) {
  let i = 0; for (const p of P.list) { if (i >= P.n) break; P.pos.set(p.p, i * 3); P.col.set(p.c, i * 4); P.sz[i] = p.s; i++; }
  for (let j = i; j < P.n; j++) P.sz[j] = 0;
  for (const k of ['position', 'color', 'size']) P.geo.attributes[k].needsUpdate = true;
}
// цвет огня по возрасту: белый → жёлтый → оранжевый → красный → гаснет
const FIRE_RAMP = [[0, 1, .97, .85], [.12, 1, .86, .35], [.35, 1, .5, .08], [.65, .85, .18, .03], [1, .3, .05, .02]];
function ramp(u, o) { for (let i = 1; i < FIRE_RAMP.length; i++) { const a = FIRE_RAMP[i - 1], b = FIRE_RAMP[i]; if (u <= b[0]) { const k = (u - a[0]) / (b[0] - a[0]); o[0] = lerp(a[1], b[1], k); o[1] = lerp(a[2], b[2], k); o[2] = lerp(a[3], b[3], k); return o; } } o[0] = .3; o[1] = .05; o[2] = .02; return o; }

export function dragonPlay(clock, { low = false, onFire } = {}) {
  if (!GLB) return null; const m = T3;
  const cv = document.createElement('canvas'); cv.className = 'fx3c'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const dpr = Math.min(low ? 1 : 1.5, devicePixelRatio || 1);
  let R; try { R = new m.WebGLRenderer({ canvas: cv, alpha: true, antialias: !low, powerPreference: 'high-performance' }); } catch (e) { cv.remove(); return null; }
  R.setPixelRatio(dpr); R.setSize(innerWidth, innerHeight, false); R.outputColorSpace = m.SRGBColorSpace; R.toneMapping = m.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  const sc = new m.Scene(), cam = new m.PerspectiveCamera(innerWidth > innerHeight ? 38 : 52, innerWidth / innerHeight, .1, 200); cam.position.set(0, .6, 9.5); cam.lookAt(0, .4, 0);
  sc.add(new m.HemisphereLight(0xffd9b0, 0x1a0608, 1.1));
  const key = new m.DirectionalLight(0xfff0dd, 2.4); key.position.set(3, 6, 8); sc.add(key);
  const rim = new m.DirectionalLight(0x7d8cff, 3.2); rim.position.set(-4, 3, -6); sc.add(rim);
  const fireL = new m.PointLight(0xff7a1a, 0, 14, 1.6); sc.add(fireL);
  // модель: свои материалы (тёмно-красная чешуя, золотое брюхо, горящие глаза)
  const root = GLB.scene; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.setScalar(1);
  const MAT = { Main: { color: 0x9c1a14, roughness: .5, metalness: .15 }, Belly: { color: 0xe0a83a, roughness: .45, metalness: .35 }, Wings: { color: 0x4a0d12, roughness: .7, metalness: 0, emissive: 0x2a0204 },
    Claws: { color: 0xf3ead8, roughness: .4, metalness: 0 }, Eyes: { color: 0xffd23a, emissive: 0xffb000, emissiveIntensity: 3 } };
  root.traverse(o => { if (o.isMesh) { const nm = o.userData.mn || (o.userData.mn = o.material && o.material.name); if (o.material && o.material.dispose) o.material.dispose(); o.material = new m.MeshStandardMaterial(Object.assign({ flatShading: true, side: 2 }, MAT[nm] || MAT.Main)); o.frustumCulled = false; } });
  const holder = new m.Object3D(), pose = new m.Object3D(); pose.add(root); holder.add(pose); sc.add(holder); root.position.y = -2.1; const aim = new m.Object3D(); let qInit = false; // центр модели в начале координат
  const mix = new m.AnimationMixer(root); const fly = GLB.animations.find(a => /Flying/.test(a.name)) || GLB.animations[0]; const act = mix.clipAction(fly); act.play();
  let nose = null; root.traverse(o => { if (o.name === 'Nose') nose = o; });
  const tex = glowTex(m), FIRE = particles(m, low ? 160 : 320, m.AdditiveBlending, tex), SMOKE = particles(m, low ? 50 : 110, m.NormalBlending, tex);
  sc.add(SMOKE.pts); sc.add(FIRE.pts);
  const P = new m.Vector3(), Q = new m.Vector3(), N = new m.Vector3(), V = new m.Vector3(), DIR = new m.Vector3(), tmp = [0, 0, 0];
  let last = 0, raf = 0, dead = false, emitAcc = 0, fired = false;
  const resize = () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', resize);
  function frame() {
    if (dead) return;
    const t = clock(), dt = Math.max(0, Math.min(.1, t - last)); last = t;
    if (t >= END) return stop();
    // полёт: смотрит по ходу движения, перед огнём откидывает голову назад и делает рывок вперёд
    path(t, P); path(t + .08, Q); holder.position.copy(P);
    // куда смотреть: при подлёте — по ходу полёта, потом — в камеру; на взлёте — в камеру с уклоном вверх.
    // Поворот не переключается скачком: каждый кадр плавно доворачиваем (slerp), поэтому нет рывков в середине и в конце
    aim.position.copy(P); V.copy(Q).sub(P);
    const toCam = Math.max(0, Math.min(1, (t - 1.35) / .5)) * (t < 3.6 ? 1 : 1 - Math.min(1, (t - 3.6) / .9) * .55);
    DIR.copy(P).add(V.lengthSq() > 1e-6 ? V.normalize().multiplyScalar(4) : V.set(0, 0, 4)).lerp(N.set(cam.position.x, cam.position.y - .6, cam.position.z), toCam);
    aim.lookAt(DIR); aim.rotateZ(Math.max(-.6, Math.min(.6, -(Q.x - P.x) * 12)) * (1 - toCam * .8));
    if (!qInit) { holder.quaternion.copy(aim.quaternion); qInit = true; } else holder.quaternion.slerp(aim.quaternion, 1 - Math.exp(-dt * 7));
    const rear = t > 1.6 && t < FIRE0 + .1 ? Math.sin(Math.min(1, (t - 1.6) / (FIRE0 + .1 - 1.6)) * Math.PI) : 0;
    if (navigator.webdriver) (window.__d3 = window.__d3 || []).push([t, holder.quaternion.x, holder.quaternion.y, holder.quaternion.z, holder.quaternion.w, P.x, P.y, P.z]);
    pose.rotation.set(-.45 * rear + (t > FIRE0 && t < FIRE1 ? .12 * Math.sin((t - FIRE0) * 9) : 0), 0, 0);
    const s = t < 1.85 ? lerp(.55, 1, ease(t / 1.85)) : 1; holder.scale.setScalar(s * (innerWidth > innerHeight ? 1.1 : .95));
    act.timeScale = t > 1.85 && t < 3.6 ? 1.25 : 1; mix.update(dt);
    root.updateMatrixWorld(true);
    // огонь из пасти — к камере, с разбросом и подъёмом горячего воздуха
    if (nose) nose.getWorldPosition(N); else N.copy(P);
    DIR.copy(cam.position).sub(N).normalize();
    const firing = t >= FIRE0 && t < FIRE1;
    if (firing && !fired) { fired = true; onFire && onFire(); }
    if (firing) { const k = t < ROAR ? .5 : 1 - Math.max(0, (t - (FIRE1 - .35)) / .35); emitAcc += dt * (low ? 140 : 280) * k;
      while (emitAcc >= 1) { emitAcc--; const sp = 3 + Math.random() * 1.4, sx = (Math.random() - .5) * .3, sy = (Math.random() - .5) * .26;
        FIRE.list.push({ p: [N.x, N.y, N.z], v: [(DIR.x + sx) * sp * 3, (DIR.y + sy) * sp * 3, (DIR.z) * sp * 3], age: 0, life: .75 + Math.random() * .35, s0: .14 + Math.random() * .16, c: [1, 1, 1, 1], s: 0 }); } }
    fireL.position.copy(N).addScaledVector(DIR, .8); fireL.intensity = firing ? (t < ROAR ? 6 : 14) * (.8 + Math.random() * .4) : Math.max(0, fireL.intensity - dt * 40);
    for (const L of [FIRE.list, SMOKE.list]) for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.age += dt; if (p.age >= p.life) { L.splice(i, 1); continue; } }
    for (const p of FIRE.list) { const u = p.age / p.life; p.v[1] += dt * 1.6; const d = Math.exp(-dt * .9); p.v[0] *= d; p.v[1] *= d; p.v[2] *= d;
      p.p[0] += p.v[0] * dt + Math.sin(p.age * 17 + p.s0 * 40) * dt * .6; p.p[1] += p.v[1] * dt; p.p[2] += p.v[2] * dt;
      ramp(u, tmp); p.c[0] = tmp[0]; p.c[1] = tmp[1]; p.c[2] = tmp[2]; p.c[3] = (u < .08 ? u / .08 : 1) * (1 - u) * .9; p.s = p.s0 * (1 + u * 4);
      if (u > .6 && Math.random() < dt * 3 && SMOKE.list.length < SMOKE.n) SMOKE.list.push({ p: p.p.slice(), v: [p.v[0] * .3, p.v[1] * .3 + .6, p.v[2] * .3], age: 0, life: 1 + Math.random() * .6, s0: p.s, c: [.12, .08, .07, 0], s: 0 }); }
    for (const p of SMOKE.list) { const u = p.age / p.life; for (let k = 0; k < 3; k++) p.p[k] += p.v[k] * dt; p.c[3] = Math.sin(u * Math.PI) * .28; p.s = p.s0 * (1 + u * 1.5); }
    if (FIRE.list.length > FIRE.n) FIRE.list.splice(0, FIRE.list.length - FIRE.n);
    flush(FIRE); flush(SMOKE);
    // тряска камеры от рёва
    const sh = t > ROAR && t < ROAR + .7 ? (1 - (t - ROAR) / .7) * .12 : 0; cam.position.set((Math.random() - .5) * sh, .6 + (Math.random() - .5) * sh, 9.5); cam.lookAt(0, .4, 0);
    cv.style.opacity = t > END - .4 ? String(Math.max(0, (END - t) / .4)) : '1';
    R.render(sc, cam); raf = requestAnimationFrame(frame);
  }
  function stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); removeEventListener('resize', resize); holder.remove(root); FIRE.geo.dispose(); SMOKE.geo.dispose(); tex.dispose(); R.dispose(); try { R.forceContextLoss(); } catch (e) {} cv.remove(); }
  raf = requestAnimationFrame(frame);
  return { stop };
}
