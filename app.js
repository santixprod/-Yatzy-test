import { CATS, cnt, upper, bonus, total, filled } from './scoring.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem('eccy_test_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('eccy_test_' + k, JSON.stringify(v)); } catch (e) {} },
};
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const pips = n => Array.from({ length: 9 }, (_, i) => PIPS[n].includes(i) ? '<i></i>' : '<span></span>').join('');
const mini = n => `<span class="mini">${pips(n)}</span>`;

/* ---------- 3D dice ---------- */
const FACES = [[1, 'f'], [6, 'b'], [3, 'r'], [4, 'l'], [2, 't'], [5, 'u']];
const ROT = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
const cubeHTML = () => `<div class="cw"><div class="cube"><div class="core"></div><div class="core cx"></div><div class="core cy"></div>${FACES.map(([n, c]) => `<div class="fc ${c} p${n}">${pips(n)}</div>`).join('')}</div></div>`;
function setCube(cw, n, spin, tilt) {
  const cube = cw.firstElementChild; let k = +(cube.dataset.k || 0); if (tilt == null) tilt = !cw.closest('#dice');
  if (spin) { k += 1 + Math.floor(Math.random() * 2); cw.classList.remove('jump'); void cw.offsetWidth; cw.classList.add('jump'); }
  cube.dataset.k = k; const [x, y] = ROT[n], s = k % 2 ? 1 : -1;
  const z = 0;
  cube.querySelectorAll('.fc').forEach(f => f.classList.toggle('up', f.classList.contains('p' + n)));
  if (!tilt) { if (spin) { clearTimeout(cw._t); cw._r = 1; cw.classList.remove('rest'); cw._t = setTimeout(() => { cw._r = 0; cw.classList.add('rest'); }, 960); } else if (!cw._r) cw.classList.add('rest'); }
  cube.style.transform = (tilt ? 'rotateX(-20deg) rotateY(24deg)' : 'rotateX(0deg) rotateY(0deg)') + ` rotateZ(${z}deg) rotateX(${x + 360 * k}deg) rotateY(${y + 360 * k * s}deg) rotateZ(${360 * k}deg)`;
}

/* ---------- settings, sound, vibro ---------- */
const cfg = Object.assign({ sound: true, vibro: true, skin: 'auto' }, LS.get('cfg', {}));
const SKINS = [['auto', 'Авто', 'linear-gradient(135deg,#1b1f27 50%,#eef2f6 50%)'], ['graphite', 'Графит', '#1b5e4c'], ['snow', 'Снег', '#2f63e0'], ['dusk', 'Закат', '#6b2d5c'], ['alp', 'Альпы', '#2a7a64']];
function applySkin() {
  let s = cfg.skin; if (s === 'auto') s = matchMedia('(prefers-color-scheme:light)').matches ? 'snow' : 'graphite';
  if (s === 'graphite') delete document.documentElement.dataset.skin; else document.documentElement.dataset.skin = s;
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#111317';
}
let ac;
const ctx = () => { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; };
function tone(f, t, dur, type = 'sine', vol = .15) { if (!cfg.sound) return; try { const a = ctx(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + dur); o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + dur + .02); } catch (e) {} }
function clack(t, vol) { try { const a = ctx(), len = .035, b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 2200; f.Q.value = 2.5; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t); } catch (e) {} }
function rattle() { if (!cfg.sound) return; for (let k = 0; k < 8; k++)clack(k * .05 + Math.random() * .03, .55 * (1 - k / 10));[.6, .72, .8].forEach((t, i) => clack(t, .5 - i * .12)); }
const vib = p => { if (cfg.vibro) try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const sfx = {
  tick: () => { tone(880, 0, .05, 'square', .04); vib(8); }, write: () => { tone(660, 0, .1); tone(990, .08, .14); vib(20); }, zero: () => { tone(260, 0, .2, 'triangle'); vib([30, 40, 30]); },
  yatzy: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .09, .25, 'triangle', .18)); vib([60, 40, 60, 40, 160]); },
  win: () => { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .3, 'triangle', .16)); vib([100, 60, 100, 60, 300]); },
  pop: () => { tone(740, 0, .08, 'sine', .1); tone(1100, .06, .1, 'sine', .08); vib(15); },
};
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2300); }

/* ---------- hero ---------- */
let heroTimer;
function hero() {
  const st = $('#stage'); st.innerHTML = [0, 1, 2, 3, 4].map(() => `<div class="bob">${cubeHTML()}</div>`).join('');
  const cws = [...st.querySelectorAll('.cw')];
  cws.forEach((c, i) => setCube(c, [6, 5, 1, 4, 3][i], false));
  const roll = (user) => { cws.forEach((c, i) => setTimeout(() => setCube(c, 1 + Math.floor(Math.random() * 6), true), user ? i * 40 : i * 160)); if (user) { rattle(); vib([15, 30, 15]); } };
  st.onclick = () => { roll(true); clearInterval(heroTimer); heroTimer = setInterval(() => roll(false), 4200); };
  clearInterval(heroTimer); heroTimer = setInterval(() => roll(false), 4200); setTimeout(() => roll(false), 700);
}

/* ---------- state ---------- */
let S = null, hist = [], sel = null, animating = false, lastRollSeen = 0;
// Сетевое состояние: код комнаты, мой uid, отписка, соперник в сети, есть ли связь
const NET = { code: null, uid: null, off: null, peerOn: false, presLoaded: false, online: true, first: true, reactSeen: false, lastReact: 0 };
let net = null; // модуль net.js (грузится по требованию)
const loadNet = async () => { if (net) return net; const { firebaseConfig } = await import('./firebase-config.js'); if (!firebaseConfig) throw Object.assign(new Error('nodb'), { code: 'nodb' }); return (net = await import('./net.js')); };

const fresh = (players, mode, room) => ({ mode, room, v: 1, players, sc: [{}, {}], dice: [1, 2, 3, 4, 5], held: [0, 0, 0, 0, 0], rolls: 0, cur: 0, rollId: 0, over: false, gid: Date.now(), first: 0 });
const ready = () => S && S.players[0] && S.players[1];
const myTurn = () => S && !S.over && ready() && (S.mode === 'local' || S.players[S.cur].id === NET.uid);
const bump = () => { S.v++; };
function save() { if (!S) return; if (S.mode === 'local') LS.set('game', S.over ? null : S); else commit(); }

/* ---------- состояние в базе ---------- */
// Только поля партии (без mode/room). null-игрок в базе просто не хранится.
const toDb = s => ({ players: s.players.map(p => p ? { name: p.name, id: p.id } : null), sc: s.sc, dice: s.dice, held: s.held, rolls: s.rolls, cur: s.cur, rollId: s.rollId, over: !!s.over, gid: s.gid, v: s.v, first: s.first | 0 });
// База теряет пустые объекты и null — восстанавливаем форму
function norm(st) {
  if (!st || typeof st !== 'object') return null;
  const arr = (x, n, d) => Array.from({ length: n }, (_, i) => x && x[i] != null ? x[i] : d());
  const players = arr(st.players, 2, () => null).map(p => p && typeof p.name === 'string' ? { name: p.name.slice(0, 14), id: String(p.id) } : null);
  const sc = arr(st.sc, 2, () => ({})).map(o => { const r = {}; CATS.forEach(k => { if (typeof o[k.id] === 'number') r[k.id] = o[k.id]; }); return r; });
  const dice = arr(st.dice, 5, () => 1).map(d => Math.min(6, Math.max(1, d | 0)));
  return { players, sc, dice, held: arr(st.held, 5, () => 0).map(h => h ? 1 : 0), rolls: st.rolls | 0, cur: st.cur === 1 ? 1 : 0, rollId: st.rollId | 0, over: !!st.over, gid: st.gid, v: st.v | 0, first: st.first === 1 ? 1 : 0 };
}
const same = (a, b) => JSON.stringify(a, Object.keys(a ? flatKeys(a) : {}).sort()) === JSON.stringify(b, Object.keys(b ? flatKeys(b) : {}).sort());
function flatKeys(o, acc = {}) { if (o && typeof o === 'object') for (const k in o) { acc[k] = 1; flatKeys(o[k], acc); } return acc; }

function commit() {
  if (!net || !NET.code) return;
  const next = toDb(S), base = S.v - 1;
  net.commit(NET.code, base, next).then(ok => { if (!ok) toast('Состояние обновилось, синхронизирую'); })
    .catch(e => { console.warn(e); toast('Не удалось записать ход'); });
}

/* ---------- render ---------- */
let diceBuilt = false;
function buildDice() { $('#dice').innerHTML = Array.from({ length: 5 }, cubeHTML).join(''); diceBuilt = true; [...$('#dice').children].forEach((c, i) => setCube(c, S.dice[i], false)); }
function renderPlayers() {
  $('#players').innerHTML = [0, 1].map(i => {
    const p = S.players[i]; const me = S.mode === 'net' && p && p.id === NET.uid;
    return `<div class="pl${S.cur === i && !S.over && ready() ? ' on' : ''}" data-pi="${i}"><div class="nm">${p ? esc(p.name) : 'Ждём…'}<small>${me ? 'ты · ' : ''}${filled(S.sc[i])}/15</small></div><div class="sc">${total(S.sc[i])}</div></div>`;
  }).join('');
}
function renderDice() {
  if (!diceBuilt) buildDice();
  [...$('#dice').children].forEach((c, i) => { c.classList.toggle('held', !!(S.held[i] && S.rolls && S.rolls < 3)); c.classList.toggle('dim', S.rolls === 0); });
  $('#dots').innerHTML = [0, 1, 2].map(i => `<b class="${i < 3 - S.rolls ? 'on' : ''}"></b>`).join('');
  const p = S.players[S.cur]; let st;
  const isNet = S.mode === 'net';
  if (isNet && !ready()) st = NET.code ? 'Ждём партнёра…' : 'Подключаемся…';
  else if (S.over) st = 'Партия окончена';
  else if (!myTurn()) st = 'Ходит ' + p.name + '…';
  else if (S.rolls === 0) st = (S.mode === 'local' ? p.name + ', бросай!' : 'Твой ход, бросай!');
  else if (S.rolls < 3) st = 'Тапни кубики, чтобы оставить';
  else st = 'Выбери клетку в бланке';
  $('#status').textContent = st;
  const c = $('#conn'); c.hidden = !isNet || !ready(); c.classList.toggle('on', NET.peerOn);
  // плашки сети
  const wait = isNet && !ready() && !!NET.code;
  $('#waitBox').hidden = !wait;
  if (wait) $('#waitCode').textContent = NET.code;
  let peer = '';
  if (isNet && NET.code && !NET.online) peer = 'Нет связи, переподключаемся…';
  else if (isNet && ready() && NET.presLoaded && !NET.peerOn && !S.over) peer = 'Соперник отключился, ждём…';
  $('#peerBox').hidden = !peer; $('#peerBox').textContent = peer;
  $('#reactBtn').classList.toggle('react', isNet && !!ready());
  if (!(isNet && ready())) $('#reactBar').hidden = true;
  const b = $('#rollBtn'); b.disabled = !myTurn() || S.rolls >= 3 || animating;
  b.textContent = !ready() ? 'Ждём партнёра' : !myTurn() && !S.over ? 'Ход соперника' : S.rolls >= 3 ? 'Запиши результат' : S.rolls === 0 ? 'Бросить кубики' : 'Перебросить · ещё ' + (3 - S.rolls);
  $('#undoBtn').classList.toggle('show', S.mode === 'local' && hist.length > 0 && S.rolls === 0);
}
function renderSheet() {
  const pot = myTurn() && S.rolls > 0 && !animating; const c = cnt(S.dice);
  const nm = i => S.players[i] ? esc(S.players[i].name) : '—';
  let h = `<thead><tr><th>Комбинация</th><th>${nm(0)}</th><th>${nm(1)}</th></tr></thead><tbody>`;
  const cell = (i, k) => {
    const v = S.sc[i][k.id]; const cur = i === S.cur && !S.over && ready();
    if (v != null) return `<td class="c${cur ? ' cur' : ''}" data-done="${k.id}" data-p="${i}">${v}</td>`;
    if (cur && pot) { const p = k.f(S.dice, c); return `<td class="c cur pot${p ? '' : ' zero'}${sel === k.id ? ' sel' : ''}" data-k="${k.id}" role="button" tabindex="0">${p}</td>`; }
    return `<td class="c${cur ? ' cur' : ''}"></td>`;
  };
  CATS.forEach((k, idx) => {
    h += `<tr><td class="lb"><div>${k.up ? mini(k.up) : ''}${k.name}${k.hint ? `<em>${k.hint}</em>` : ''}</div></td>${cell(0, k)}${cell(1, k)}</tr>`;
    if (idx === 5) {
      h += `<tr class="sum"><td class="lb"><div>Сумма</div></td>${[0, 1].map(i => { const u = upper(S.sc[i]); return `<td class="c">${u}<span class="bar"><b style="width:${Math.min(100, u / 63 * 100)}%"></b></span></td>`; }).join('')}</tr>`;
      h += `<tr class="sum"><td class="lb"><div>Бонус <em>от 63</em></div></td>${[0, 1].map(i => { const u = upper(S.sc[i]); return `<td class="c">${bonus(S.sc[i]) ? '+50' : u ? `<span style="color:var(--mute);font-size:13px">ещё ${63 - u}</span>` : ''}</td>`; }).join('')}</tr>`;
    }
  });
  h += `<tr class="total"><td class="lb"><div>Итого</div></td><td class="c">${total(S.sc[0])}</td><td class="c">${total(S.sc[1])}</td></tr></tbody>`;
  $('#sheet').innerHTML = h;
}
function render() { renderPlayers(); renderDice(); renderSheet(); }

/* ---------- actions ---------- */
function doRoll() {
  if (!myTurn() || S.rolls >= 3 || animating) return;
  cfg.sound && ctx();
  sel = null; if (S.rolls === 0) S.held = [0, 0, 0, 0, 0];
  S.dice = S.dice.map((v, i) => S.held[i] ? v : 1 + Math.floor(Math.random() * 6));
  S.rolls++; S.rollId++; bump(); lastRollSeen = S.rollId;
  animateRoll(); save();
}
function animateRoll() {
  animating = true; rattle(); vib([15, 30, 15, 30, 25]);
  if (!diceBuilt) buildDice();
  const cws = [...$('#dice').children];
  cws.forEach((c, i) => { c.classList.remove('dim'); if (!S.held[i] || S.rolls === 1) setCube(c, S.dice[i], true); else setCube(c, S.dice[i], false); });
  renderPlayers(); renderDice(); renderSheet();
  clearTimeout(animateRoll.t);
  animateRoll.t = setTimeout(() => { animating = false; render(); if (cnt(S.dice).includes(5)) { toast('ЕЦЦЫ! Пять одинаковых'); sfx.yatzy(); burst(); } }, 1000);
}
function syncDice() { if (!diceBuilt) return; [...$('#dice').children].forEach((c, i) => setCube(c, S.dice[i], false)); }
function toggleHold(i) {
  if (!myTurn() || S.rolls === 0 || S.rolls >= 3 || animating) return;
  S.held[i] = S.held[i] ? 0 : 1; bump(); sfx.tick(); renderDice(); save();
}
function pick(k) {
  if (!myTurn() || S.rolls === 0 || animating || S.sc[S.cur][k] != null) return;
  if (sel !== k) { sel = k; sfx.tick(); renderSheet(); return; }
  const pts = CATS.find(c => c.id === k).f(S.dice, cnt(S.dice));
  if (S.mode === 'local') hist.push(JSON.stringify(S));
  const hadBonus = bonus(S.sc[S.cur]), who = S.cur;
  S.sc[who][k] = pts; sel = null; pts ? sfx.write() : sfx.zero();
  if (!hadBonus && bonus(S.sc[who])) setTimeout(() => { toast('Бонус +50!'); sfx.yatzy(); }, 300);
  S.rolls = 0; S.held = [0, 0, 0, 0, 0];
  if (filled(S.sc[0]) === 15 && filled(S.sc[1]) === 15) S.over = true; else S.cur = 1 - S.cur;
  bump(); render();
  const td = document.querySelector(`td[data-done="${k}"][data-p="${who}"]`); if (td) td.classList.add('fresh');
  save(); if (S.over) finish(); else if (S.mode === 'local') toast('Ход: ' + S.players[S.cur].name);
}
function undo() { if (!hist.length) return; S = JSON.parse(hist.pop()); sel = null; syncDice(); save(); render(); toast('Ход отменён'); }
function finish() {
  if (finish.done === S.gid) return; finish.done = S.gid;
  const t = [total(S.sc[0]), total(S.sc[1])], w = t[0] === t[1] ? -1 : t[0] > t[1] ? 0 : 1;
  const key = S.players.map(p => p.name.trim().toLowerCase()).sort().join('|');
  const all = LS.get('wins', {}), rec = all[key] || { names: {}, games: [] };
  if (!rec.games.includes(S.gid)) { S.players.forEach(p => rec.names[p.name] = rec.names[p.name] || 0); if (w >= 0) rec.names[S.players[w].name]++; rec.games = rec.games.concat(S.gid).slice(-50); all[key] = rec; LS.set('wins', all); }
  const line = S.players.map(p => `${esc(p.name)} <span style="display:inline;font-size:inherit;color:var(--acc)">${rec.names[p.name] || 0}</span>`).join(' : ');
  $('#endTxt').innerHTML = `<div style="font-size:52px;line-height:1.2">${w < 0 ? '🤝' : '🏆'}</div><div class="big">${w < 0 ? 'Ничья!' : esc(S.players[w].name) + ' победил'}</div><div class="score">${t[0]} : ${t[1]}</div><div class="wins show" style="margin:0 0 18px"><span>Счёт побед</span>${line}</div>`;
  setTimeout(() => { if (S && S.over) { $('#endOv').classList.add('show'); sfx.win(); burst(); } }, 700);
}

/* ---------- confetti ---------- */
function burst() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const cv = $('#confetti'), x = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const cs = getComputedStyle(document.documentElement), cols = [cs.getPropertyValue('--acc'), cs.getPropertyValue('--acc2'), cs.getPropertyValue('--good'), '#fff'];
  const P = Array.from({ length: 130 }, () => ({ x: cv.width / 2, y: cv.height * .3, vx: (Math.random() - .5) * 15, vy: -Math.random() * 14 - 4, r: Math.random() * 7 + 4, c: cols[Math.floor(Math.random() * 4)], a: Math.random() * 6 }));
  let f = 0; (function step() { x.clearRect(0, 0, cv.width, cv.height); P.forEach(p => { p.vy += .4; p.x += p.vx; p.y += p.vy; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }); if (++f < 120) requestAnimationFrame(step); else x.clearRect(0, 0, cv.width, cv.height); })();
}

/* ---------- сеть (Firebase) ---------- */
const EMO = ['👍', '😂', '😱', '🔥', '😤', '🎲'];
const myName = () => ($('#nn').value.trim() || 'Игрок').slice(0, 14);
const validCode = c => /^[A-HJ-NP-Z]{4}$/.test(c);

function netErr(title, desc) {
  const i = $('#netInfo'); i.hidden = false; $('#netInfoT').textContent = title; $('#netInfoD').textContent = desc;
  i.classList.remove('warn'); void i.offsetWidth; i.classList.add('warn'); i.scrollIntoView({ behavior: 'smooth', block: 'center' }); vib([40, 60, 40]);
}
const ERR = {
  nodb: ['База ещё не подключена', 'Тестовая база Firebase пока не настроена. Сейчас можно играть в режиме «Один телефон».'],
  offline: ['Нет связи', 'Проверь интернет и попробуй ещё раз. Без интернета можно играть в режиме «Один телефон».'],
  notfound: ['Игра не найдена', 'Проверь код. Игры старше суток пропадают — создай новую.'],
  full: ['В игре уже двое', 'Эта партия занята. Создай свою игру.'],
  nocode: ['Не получилось создать игру', 'Попробуй ещё раз.'],
};
function showErr(e) {
  console.warn(e);
  const [t, d] = ERR[e && e.code] || ['Не удалось подключиться', 'Проверь интернет и попробуй ещё раз.'];
  netErr(t, d);
}
function busy(on) {
  ['#hostBtn', '#joinBtn', '#inviteBtn'].forEach(s => { const b = $(s); b.disabled = on; });
  $('#hostBtn').textContent = on ? 'Подключаемся…' : 'Создать игру';
}

function onState(raw) {
  if (!S || S.mode !== 'net') return;
  const n = norm(raw); if (!n || !n.gid) return;
  const initial = NET.first; NET.first = false;
  if (!initial && same(n, norm(toDb(S)))) return;
  const rolled = n.rollId !== lastRollSeen && n.rolls > 0, wasReady = ready(), newGame = n.gid !== S.gid;
  S = Object.assign(n, { mode: 'net', room: NET.code }); lastRollSeen = S.rollId; sel = null;
  if (!initial && !wasReady && ready()) { toast('Партнёр на месте, играем!'); sfx.pop(); }
  if (newGame && !initial) { $('#endOv').classList.remove('show'); toast('Новая партия!'); }
  if (rolled && !initial) animateRoll(); else { animating = false; syncDice(); render(); }
  if (S.over) finish(); else $('#endOv').classList.remove('show');
}
function onPresence(p) {
  NET.presLoaded = true;
  const was = NET.peerOn;
  NET.peerOn = Object.keys(p).some(k => k !== NET.uid);
  if (S && S.mode === 'net') { renderDice(); if (!was && NET.peerOn && ready() && !S.over) toast('Соперник в сети'); }
}
function onReact(r) {
  if (!NET.reactSeen) { NET.reactSeen = true; NET.lastReact = r && r.t || 0; return; }
  if (!r || r.by === NET.uid || r.t === NET.lastReact) return;
  NET.lastReact = r.t;
  if (EMO[r.e]) { flyEmoji(EMO[r.e], false); sfx.pop(); }
}
function onConn(on) { NET.online = on; if (S && S.mode === 'net') renderDice(); }

function enterRoom(code, uid, raw) {
  stopNet();
  Object.assign(NET, { code, uid, peerOn: false, presLoaded: false, online: true, first: true, reactSeen: false });
  LS.set('room', code);
  const n = norm(raw);
  S = Object.assign(n || fresh([null, null], 'net', code), { mode: 'net', room: code });
  lastRollSeen = S.rollId; hist = []; start();
  if (S.over) finish();
  NET.off = net.watch(code, { state: onState, presence: onPresence, react: onReact, conn: onConn, error: e => console.warn(e) });
  if (location.search) history.replaceState(null, '', location.pathname + (new URLSearchParams(location.search).has('sep') ? '?sep' : ''));
}
function stopNet() { if (NET.off) { try { NET.off(); } catch (e) {} } NET.off = null; NET.code = null; NET.peerOn = false; }

async function host() {
  const name = myName(); LS.set('name', name); $('#netInfo').hidden = true;
  busy(true);
  try {
    const n = await loadNet();
    const { code, uid, state } = await n.createRoom(name, uid => toDb(fresh([{ name, id: uid }, null], 'net')));
    enterRoom(code, uid, state);
    toast('Игра создана. Отправь ссылку партнёру');
  } catch (e) { showErr(e); }
  busy(false);
}
async function join(code) {
  code = code.trim().toUpperCase();
  if (!validCode(code)) { toast('Код из 4 букв'); return; }
  const name = myName(); LS.set('name', name); $('#netInfo').hidden = true;
  busy(true);
  try {
    const n = await loadNet();
    const { uid, state } = await n.joinRoom(code, name);
    enterRoom(code, uid, state);
  } catch (e) { showErr(e); }
  busy(false);
}
// Возврат в партию после перезагрузки
async function rejoin(code, inv) {
  S = fresh([null, null], 'net', code); hist = []; start();
  $('#status').textContent = 'Возвращаемся в партию ' + code + '…';
  try {
    const n = await loadNet();
    const { uid, state } = await n.joinRoom(code, (LS.get('name', '') || 'Игрок').slice(0, 14), true);
    enterRoom(code, uid, state);
  } catch (e) {
    console.warn(e);
    if (e && (e.code === 'notfound' || e.code === 'notmember')) LS.set('room', null);
    S = null; renderSetup(); setMode('net');
    if (e && e.code === 'notmember') { if (inv) setInvite(inv); }
    else if (e && e.code === 'offline') netErr('Нет связи', 'Не получилось вернуться в партию ' + code + '. Проверь интернет и обнови страницу.');
    else showErr(e);
  }
}
async function share() {
  if (!S || !NET.code) return;
  const url = location.origin + location.pathname + '?room=' + NET.code;
  if (navigator.share) {
    try { await navigator.share({ title: 'ЕЦЦЫ by Santix', text: 'Сыграем в ЕЦЦЫ? Код игры: ' + NET.code, url }); } catch (e) {}
  } else {
    try { await navigator.clipboard.writeText(url); toast('Ссылка скопирована'); } catch (e) { prompt('Скопируй ссылку', url); }
  }
}
function flyEmoji(e, mine) {
  const pi = S && S.players.findIndex(p => p && (mine ? p.id === NET.uid : p.id !== NET.uid));
  const box = document.querySelector(`.pl[data-pi="${pi}"]`);
  const rc = box ? box.getBoundingClientRect() : { left: innerWidth / 2 - 50, width: 100, bottom: 120 };
  const el = document.createElement('div'); el.className = 'fly' + (mine ? ' mine' : ''); el.textContent = e;
  el.style.left = (rc.left + rc.width / 2) + 'px'; el.style.top = (rc.bottom + 8) + 'px';
  document.body.appendChild(el); setTimeout(() => el.remove(), 2300);
}
let reactT = 0;
function sendReact(i) {
  $('#reactBar').hidden = true;
  if (!net || !NET.code || Date.now() - reactT < 1200) return;
  reactT = Date.now();
  flyEmoji(EMO[i], true); sfx.tick();
  net.react(NET.code, i).catch(e => console.warn(e));
}

/* ---------- screens & events ---------- */
function setMode(m) { document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m)); $('#localForm').hidden = m !== 'local'; $('#netForm').hidden = m === 'local'; }
let invite = null;
function setInvite(code) {
  invite = code;
  $('#inviteBox').hidden = !code; $('#inviteBtn').hidden = !code; $('#ownBtn').hidden = !code;
  $('#hostBtn').hidden = !!code; $('#codeRow').hidden = !!code; $('#netNote').hidden = !!code;
  if (code) { $('#invCode').textContent = code; $('#inviteBtn').textContent = 'Войти в игру ' + code; $('#code').value = code; }
}
function start() { sel = null; diceBuilt = false; animating = false; clearInterval(heroTimer); $('#setup').style.display = 'none'; $('#game').style.display = 'block'; scrollTo(0, 0); render(); }
function valid(n) { return n && typeof n === 'object' && Array.isArray(n.dice) && n.dice.length === 5 && n.dice.every(d => d >= 1 && d <= 6) && Array.isArray(n.players) && n.players.length === 2 && Array.isArray(n.sc) && n.sc.length === 2 && n.players.every(p => p === null || (p && typeof p.name === 'string' && typeof p.id === 'string')) && (n.cur === 0 || n.cur === 1); }
function renderSetup() {
  $('#setup').style.display = 'flex'; $('#game').style.display = 'none'; hero();
  const g = LS.get('game', null); $('#resumeBtn').style.display = g && !g.over && valid(g) ? 'block' : 'none';
  const n = LS.get('names', []); if (n[0]) $('#n1').value = n[0]; if (n[1]) $('#n2').value = n[1]; $('#nn').value = LS.get('name', '');
  const all = LS.get('wins', {}), ks = Object.keys(all).filter(k => all[k] && all[k].names);
  const box = $('#winsBox'); box.classList.toggle('show', ks.length > 0);
  box.innerHTML = '<span>Счёт побед</span>' + ks.slice(-4).map(k => Object.entries(all[k].names).map(([a, b]) => esc(a) + ' ' + (b | 0)).join(' : ')).join('<br>');
  busy(false);
}
function renderSettings() {
  document.querySelectorAll('[data-tg]').forEach(b => b.querySelector('.sw').classList.toggle('on', cfg[b.dataset.tg]));
  $('#skins').innerHTML = SKINS.map(([id, n, c]) => `<button data-skin="${id}" class="${cfg.skin === id ? 'on' : ''}"><i style="background:${c}"></i>${n}</button>`).join('');
  $('#menuBtn').style.display = $('#game').style.display === 'block' ? 'block' : 'none';
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-tg],[data-skin],[data-mode],#dice .cw,td[data-k],[data-emo]');
  if (!t) { if (!e.target.closest('#reactBtn,#reactBar')) $('#reactBar').hidden = true; return; }
  if (t.dataset.act === 'settings') { renderSettings(); $('#setOv').classList.add('show'); }
  else if (t.dataset.act === 'close') $('#setOv').classList.remove('show');
  else if (t.dataset.tg) { cfg[t.dataset.tg] = !cfg[t.dataset.tg]; LS.set('cfg', cfg); renderSettings(); t.dataset.tg === 'vibro' ? vib(40) : sfx.tick(); }
  else if (t.dataset.skin) { cfg.skin = t.dataset.skin; LS.set('cfg', cfg); applySkin(); renderSettings(); }
  else if (t.dataset.mode) setMode(t.dataset.mode);
  else if (t.dataset.emo) sendReact(+t.dataset.emo);
  else if (t.matches('#dice .cw')) toggleHold([...t.parentNode.children].indexOf(t));
  else if (t.dataset.k) pick(t.dataset.k);
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('td[data-k]')) pick(e.target.dataset.k); });
document.querySelectorAll('.ov').forEach(o => o.addEventListener('click', e => { if (e.target === o && o.id === 'setOv') o.classList.remove('show'); }));
$('#localForm').addEventListener('submit', e => {
  e.preventDefault();
  const a = ($('#n1').value.trim() || 'Игрок 1').slice(0, 14), b = ($('#n2').value.trim() || 'Игрок 2').slice(0, 14);
  if (a.toLowerCase() === b.toLowerCase()) { toast('Имена должны отличаться'); return; }
  LS.set('names', [a, b]); S = fresh([{ name: a, id: 'a' }, { name: b, id: 'b' }], 'local'); hist = []; start(); save();
});
$('#n1').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#n2').focus(); } });
$('#nn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); invite ? join(invite) : host(); } });
$('#resumeBtn').addEventListener('click', () => { const g = LS.get('game', null); if (!g || !valid(g)) return; S = g; hist = []; start(); });
$('#hostBtn').addEventListener('click', host);
$('#inviteBtn').addEventListener('click', () => join(invite));
$('#ownBtn').addEventListener('click', () => { setInvite(null); $('#code').value = ''; history.replaceState(null, '', location.pathname); });
$('#netForm').addEventListener('submit', e => { e.preventDefault(); join($('#code').value); });
$('#rollBtn').addEventListener('click', doRoll);
$('#undoBtn').addEventListener('click', undo);
$('#shareBtn').addEventListener('click', share);
$('#shareBtn').textContent = navigator.share ? 'Поделиться ссылкой' : 'Скопировать ссылку';
$('#reactBar').innerHTML = EMO.map((e, i) => `<button type="button" data-emo="${i}" aria-label="Реакция ${e}">${e}</button>`).join('');
$('#reactBtn').addEventListener('click', () => { $('#reactBar').hidden = !$('#reactBar').hidden; });
const toMenu = () => {
  $('#setOv').classList.remove('show'); $('#endOv').classList.remove('show'); $('#reactBar').hidden = true;
  if (S && S.mode === 'net') LS.set('room', null);
  stopNet(); S = null; renderSetup(); scrollTo(0, 0);
};
$('#menuBtn').addEventListener('click', toMenu); $('#endMenu').addEventListener('click', toMenu);
$('#againBtn').addEventListener('click', () => {
  $('#endOv').classList.remove('show');
  const v = S.v, first = 1 - (S.first || 0); S = Object.assign(fresh(S.players, S.mode, S.room), { cur: first, first, v: v + 1 }); hist = []; sel = null; lastRollSeen = 0; syncDice(); render(); save();
});
try { matchMedia('(prefers-color-scheme:light)').addEventListener('change', applySkin); } catch (e) {}

/* ---------- PWA: service worker, обновления, установка ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const ask = w => { if (!w) return; $('#updBar').hidden = false; $('#updBtn').onclick = () => { $('#updBtn').textContent = 'Обновляю…'; w.postMessage('skip'); }; };
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); });
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(e => console.warn('SW', e));
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
}
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installEvt = null;
function showInstall(txt, btn) {
  if (standalone || LS.get('installHidden', false)) return;
  $('#installTxt').textContent = txt; $('#installBtn').hidden = !btn; $('#installBox').hidden = false;
}
if (isIOS) showInstall('Нажми «Поделиться» внизу Safari → «На экран „Домой“». Игра откроется как приложение и будет работать без интернета.', false);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; showInstall('Игра откроется как приложение и будет работать без интернета.', true); });
$('#installBtn').addEventListener('click', async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) {} installEvt = null; $('#installBox').hidden = true; });
$('#installX').addEventListener('click', () => { $('#installBox').hidden = true; LS.set('installHidden', true); });

/* ---------- старт ---------- */
applySkin(); renderSetup();
{
  const q = new URLSearchParams(location.search).get('room');
  const inv = q && q.trim().toUpperCase();
  const saved = LS.get('room', null);
  if (inv && validCode(inv) && inv !== saved) { setMode('net'); setInvite(inv); setTimeout(() => $('#nn').focus(), 300); }
  else if (saved && validCode(saved)) rejoin(saved, inv && validCode(inv) ? inv : null);
}
