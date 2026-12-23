// Онлайн через Firebase: анонимный вход + Realtime Database.
// Этот модуль грузится только когда нужен сетевой режим, поэтому «Один телефон» работает без интернета.
import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInAnonymously, setPersistence, browserSessionPersistence, EmailAuthProvider, linkWithCredential, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, GoogleAuthProvider, linkWithPopup, signInWithPopup, signInWithCredential, linkWithRedirect, signInWithRedirect, getRedirectResult } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getDatabase, ref, get, set, push, remove, runTransaction, onValue, onChildAdded, onDisconnect, serverTimestamp, update, query, limitToLast, orderByChild, startAfter } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const r = p => ref(db, 'rooms/' + p);
const CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // без I и O
const DAY = 864e5;
const fail = code => Object.assign(new Error(code), { code });

// ?sep в адресе: у каждой вкладки свой игрок (для проверки в двух вкладках одного браузера)
const SEP = new URLSearchParams(location.search).has('sep');

let uidP = null;
export function ready() {
  if (!uidP) {
    uidP = (async () => {
      if (SEP) await setPersistence(auth, browserSessionPersistence);
      await auth.authStateReady();
      if (!auth.currentUser) await signInAnonymously(auth);
      return auth.currentUser.uid;
    })().catch(e => { uidP = null; throw e; });
  }
  return uidP;
}

// Ждём связи с базой, иначе ошибка «offline»
function online(ms = 10000) {
  return new Promise((res, rej) => {
    let off = null, done = false;
    const end = ok => { if (done) return; done = true; clearTimeout(t); setTimeout(() => off && off()); ok ? res() : rej(fail('offline')); };
    const t = setTimeout(() => end(false), ms);
    off = onValue(ref(db, '.info/connected'), s => { if (s.val() === true) end(true); });
  });
}

const newCode = () => Array.from({ length: 4 }, () => CH[Math.floor(Math.random() * CH.length)]).join('');

// Создать комнату на max мест (2–4). mkState(uid) возвращает стартовое состояние партии.
export async function createRoom(name, max, mkState) {
  const uid = await ready();
  await online();
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const state = mkState(uid);
    try {
      await set(r(code), { hostUid: uid, max, members: { [uid]: true }, names: { [uid]: name }, state, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      return { code, uid, state };
    } catch (e) {
      // код занят (правила запрещают перезапись) — пробуем другой
      if (!/permission/i.test(String(e.code || e.message))) throw e;
    }
  }
  throw fail('nocode');
}

// Войти в комнату: новым игроком или вернуться своим.
export async function joinRoom(code, name, onlyMember = false) {
  const uid = await ready();
  await online();
  const snap = await get(r(code));
  if (!snap.exists()) throw fail('notfound');
  const room = snap.val();
  if (!room.createdAt || Date.now() - room.createdAt > DAY) throw fail('notfound');
  const role = room.hostUid === uid ? 'host' : 'guest';
  if (room.members && room.members[uid]) return { uid, state: room.state, role };
  if (onlyMember) throw fail('notmember');
  const st = room.state || {};
  if (st.started) throw fail('started');
  const seats = st.n | 0, taken = Object.values(st.players || {}).filter(Boolean).length;
  if (taken >= seats) throw fail('full');

  await set(r(code + '/members/' + uid), true).catch(e => { throw /permission/i.test(String(e.code || e.message)) ? fail('started') : e; });
  await set(r(code + '/names/' + uid), name);
  const res = await runTransaction(r(code + '/state'), cur => {
    if (!cur) return cur; // первый вызов идёт с пустым кэшем — сервер пришлёт настоящие данные
    if (cur.started) return;
    const n = cur.n | 0, pl = Array.from({ length: n }, (_, i) => (cur.players || {})[i] || null);
    const free = pl.findIndex(p => !p); if (free < 0) return;
    pl[free] = { name, id: uid };
    cur.players = pl;
    if (pl.every(Boolean)) cur.started = true; // все места заняты — играем
    cur.v = (cur.v | 0) + 1;
    return cur;
  });
  if (!res.committed) { remove(r(code + '/members/' + uid)).catch(() => {}); throw fail(st.started ? 'started' : 'full'); }
  return { uid, state: res.snapshot.val(), role };
}

// Записать новое состояние, только если на сервере всё ещё версия baseV.
export async function commit(code, baseV, next) {
  const res = await runTransaction(r(code + '/state'), cur => {
    if (!cur) return cur;
    if ((cur.v | 0) !== baseV) return; // кто-то успел раньше — отмена
    return next;
  });
  if (res.committed) set(r(code + '/updatedAt'), serverTimestamp()).catch(() => {});
  return res.committed;
}

export async function getState(code) { return (await get(r(code + '/state'))).val(); }
// Реакция: k = 'e' (эмодзи) или 's' (звук), e — номер в списке.
export function react(code, e, k = 'e') {
  return set(r(code + '/react'), { e, k, by: auth.currentUser.uid, t: serverTimestamp() });
}

// Аватарка игрока в комнате (маленький JPEG data:URL) или null — убрать.
export function setAv(code, av) {
  const p = r(code + '/av/' + auth.currentUser.uid);
  return av ? set(p, av) : remove(p);
}

// Сообщение в чат комнаты.
export function say(code, name, x) {
  return push(r(code + '/chat'), { by: auth.currentUser.uid, n: name, x, t: serverTimestamp() });
}

// Реванш: голос «ещё партию» за законченную партию gid. Партия начинается, когда проголосуют все.
export function rematch(code, gid) { return set(r(code + '/rm/' + auth.currentUser.uid), gid); }

// Уведомления: своя подписка (для друзей) и подписка в комнате (для соперников)
export async function savePush(dev, sub) { const uid = await ready(); await set(ref(db, 'push/' + uid + '/' + dev), sub); }
export async function dropPush(dev) { const uid = await ready(); await remove(ref(db, 'push/' + uid + '/' + dev)); }
export function roomPush(code, sub) { return set(r(code + '/push/' + auth.currentUser.uid), sub); }
export async function idToken() { await ready(); return auth.currentUser.getIdToken(); }

// Подписка на комнату. Возвращает функцию «отписаться и выйти».
export function watch(code, h) {
  const uid = auth.currentUser.uid;
  const me = r(code + '/presence/' + uid);
  const offs = [
    onValue(r(code + '/state'), s => h.state(s.val()), e => h.error && h.error(e)),
    onValue(r(code + '/presence'), s => h.presence(s.val() || {}), () => {}),
    onValue(r(code + '/react'), s => h.react(s.val()), () => {}),
    onChildAdded(query(r(code + '/chat'), limitToLast(60)), s => h.chat && h.chat(s.key, s.val()), () => {}),
    onValue(r(code + '/hostUid'), s => h.host && h.host(s.val()), () => {}),
    onValue(r(code + '/av'), s => h.av && h.av(s.val()), () => {}),
    onValue(r(code + '/rm'), s => h.rm && h.rm(s.val() || {}), () => {}),
    onValue(ref(db, '.info/connected'), s => {
      const on = s.val() === true;
      h.conn(on);
      if (on) onDisconnect(me).remove().then(() => set(me, true)).catch(() => {});
    }),
  ];
  return () => {
    offs.forEach(f => f());
    onDisconnect(me).cancel().catch(() => {});
    remove(me).catch(() => {});
  };
}

/* ---------- друзья ---------- */
// users/<uid>: { n: имя, av: аватарка, c: код друга, on: в сети, t: когда был, p: публичная карточка (JSON) }
// codes/<КОД>: uid — по коду друга находим игрока. friends/<uid>/<uid друга>: true — у обоих.
// freq/<кому>/<от кого>: { n, t } — заявка в друзья; дружба пишется только когда адресат её принял (это проверяют правила базы).
// invites/<кому>/<от кого>: { room, n, t } — приглашение в комнату, видит только адресат.
const u = p => ref(db, 'users/' + p);
const newFcode = () => Array.from({ length: 6 }, () => CH[Math.floor(Math.random() * CH.length)]).join('');
let meOff = null;

// Завести (или обновить) свою карточку и код друга. Возвращает код.
export async function initMe(name, av, code) {
  const uid = await ready();
  await online();
  if (code) { const s = await get(ref(db, 'codes/' + code)); if (s.val() !== uid) code = null; }
  if (!code) { const c = (await get(u(uid + '/c'))).val(); if (c && (await get(ref(db, 'codes/' + c))).val() === uid) code = c; }
  for (let k = 0; !code && k < 8; k++) {
    const c = newFcode();
    const res = await runTransaction(ref(db, 'codes/' + c), cur => cur === null ? uid : undefined);
    if (res.committed) code = c;
  }
  if (!code) throw fail('nocode');
  await set(u(uid), { n: name, av: av || null, c: code, on: true, t: serverTimestamp() });
  if (!meOff) {
    meOff = onValue(ref(db, '.info/connected'), s => {
      if (s.val() !== true) return;
      onDisconnect(u(uid + '/on')).set(false).then(() => set(u(uid + '/on'), true)).catch(() => {});
      onDisconnect(u(uid + '/t')).set(serverTimestamp()).catch(() => {});
    });
  }
  return code;
}
export async function updateMe(name, av) {
  const uid = await ready();
  await Promise.all([set(u(uid + '/n'), name), av ? set(u(uid + '/av'), av) : remove(u(uid + '/av'))]);
}
// Публичная карточка для друзей: статистика, оформление, титул (JSON-строка)
export async function setPub(js) { const uid = await ready(); await set(u(uid + '/p'), js); }
// Найти игрока по коду и отправить заявку. Если он уже звал нас — сразу дружим.
// Возвращает { uid, n, ..., st: 'sent' | 'friends' | 'already' }
export async function addFriend(code, myName) {
  const uid = await ready();
  await online();
  const s = await get(ref(db, 'codes/' + code.trim().toUpperCase()));
  const fid = s.val();
  if (!fid) throw fail('nofriend');
  if (fid === uid) throw fail('self');
  const p = (await get(u(fid))).val() || {};
  if ((await get(ref(db, 'friends/' + uid + '/' + fid))).val() === true) return { uid: fid, ...p, st: 'already' };
  if ((await get(ref(db, 'freq/' + uid + '/' + fid))).exists()) { await acceptFriend(fid); return { uid: fid, ...p, st: 'friends' }; }
  await set(ref(db, 'freq/' + fid + '/' + uid), { n: String(myName || 'Игрок').slice(0, 30), t: serverTimestamp() });
  return { uid: fid, ...p, st: 'sent' };
}
// Принять заявку: дружба у обоих и заявка удаляется — одной записью
export async function acceptFriend(fid) {
  const uid = await ready();
  await update(ref(db), { ['friends/' + uid + '/' + fid]: true, ['friends/' + fid + '/' + uid]: true, ['freq/' + uid + '/' + fid]: null });
}
export async function declineFriend(fid) { const uid = await ready(); await remove(ref(db, 'freq/' + uid + '/' + fid)); }
export async function cancelFriendReq(fid) { const uid = await ready(); await remove(ref(db, 'freq/' + fid + '/' + uid)); }
// Ждёт ли наша заявка ответа (видно только нам и адресату)
export async function reqPending(fid) { const uid = await ready(); try { return (await get(ref(db, 'freq/' + fid + '/' + uid))).exists(); } catch (e) { return false; } }
// Входящие заявки с карточками: cb({ uid: { n, t, av } })
export function watchFriendReqs(cb) {
  const uid = auth.currentUser.uid;
  return onValue(ref(db, 'freq/' + uid), async s => {
    const v = s.val() || {}, out = {};
    await Promise.all(Object.keys(v).map(async id => { let c = {}; try { c = (await get(u(id))).val() || {}; } catch (e) { } out[id] = { n: c.n || v[id].n, av: c.av || null, t: v[id].t }; }));
    cb(out);
  }, () => {});
}
export async function removeFriend(fid) {
  const uid = await ready();
  await Promise.all([remove(ref(db, 'friends/' + uid + '/' + fid)), remove(ref(db, 'friends/' + fid + '/' + uid))]);
}
// Список друзей с карточками, обновляется вживую. cb({ uid: { n, av, on, t, c } })
export function watchFriends(cb) {
  const uid = auth.currentUser.uid, subs = {}, data = {};
  const emit = () => cb(Object.assign({}, data));
  const off = onValue(ref(db, 'friends/' + uid), s => {
    const ids = Object.keys(s.val() || {});
    Object.keys(subs).forEach(id => { if (!ids.includes(id)) { subs[id](); delete subs[id]; delete data[id]; } });
    ids.forEach(id => { if (!subs[id]) { data[id] = data[id] || {}; subs[id] = onValue(u(id), x => { data[id] = x.val() || {}; emit(); }, () => {}); } });
    emit();
  }, () => {});
  return () => { off(); Object.values(subs).forEach(f => f()); };
}
export async function invite(fid, room, name) {
  await ready();
  return set(ref(db, 'invites/' + fid + '/' + auth.currentUser.uid), { room, n: name, t: serverTimestamp() });
}
export function watchInvites(cb) {
  const uid = auth.currentUser.uid;
  return onValue(ref(db, 'invites/' + uid), s => cb(s.val() || {}), () => {});
}
export function dropInvite(from) {
  return remove(ref(db, 'invites/' + auth.currentUser.uid + '/' + from));
}
export function serverNow() { return new Promise(res => onValue(ref(db, '.info/serverTimeOffset'), s => res(Date.now() + (s.val() || 0)), { onlyOnce: true })); }

/* ---------- аккаунт: почта + пароль ---------- */
// Анонимный игрок «повышается» до аккаунта (uid тот же — друзья и код сохраняются).
// Вход на другом устройстве: uid меняется на uid аккаунта, друзья этого устройства переезжают в аккаунт.
const errCode = e => fail((e && e.code || 'auth/unknown').replace('auth/', ''));
export async function account() { await ready(); const x = auth.currentUser; return x && !x.isAnonymous ? { uid: x.uid, email: x.email } : null; }
export async function signUp(email, pass) {
  await ready();
  try { await linkWithCredential(auth.currentUser, EmailAuthProvider.credential(email, pass)); }
  catch (e) { throw errCode(e); }
  return { uid: auth.currentUser.uid, email: auth.currentUser.email };
}
function dropPresence() { if (meOff) { meOff(); meOff = null; } }
// Сменить игрока на аккаунт (вход на другом устройстве). Друзья анонимного игрока этого устройства переезжают в аккаунт.
async function switchTo(doSign) {
  const old = await ready();
  await online();
  const anon = auth.currentUser.isAnonymous;
  const fr = anon ? Object.keys((await get(ref(db, 'friends/' + old))).val() || {}) : [];
  // пока мы ещё анонимный игрок — оставляем одноразовый ключ: по нему аккаунт докажет, что он — это мы, и заберёт друзей
  const key = fr.length ? Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2, '0')).join('') : null;
  if (key) await update(ref(db, 'fmv/' + key), { o: old, t: serverTimestamp() }).catch(() => {});
  let res;
  try { res = await doSign(); }
  catch (e) { throw errCode(e); }
  const uid = res.user.uid; uidP = Promise.resolve(uid);
  if (uid !== old) dropPresence();
  if (key && uid !== old) {
    try {
      await set(ref(db, 'fmv/' + key + '/n'), uid);
      await set(ref(db, 'fmove/' + uid), { o: old, k: key });
      const ch = {};
      fr.forEach(fid => { if (fid === uid) return; ch['friends/' + uid + '/' + fid] = true; ch['friends/' + fid + '/' + uid] = true; ch['friends/' + fid + '/' + old] = null; ch['friends/' + old + '/' + fid] = null; });
      await update(ref(db), ch);
    } catch (e) { console.warn('friends move', e); }
  }
  return { uid, email: res.user.email, name: res.user.displayName || '' };
}
export const signIn = (email, pass) => switchTo(() => signInWithEmailAndPassword(auth, email, pass));
// Google: новый аккаунт привязываем к текущему игроку (uid тот же), существующий — обычный вход.
// Окно Google нужно открыть сразу по нажатию (iPhone блокирует окна, открытые после ожидания сети),
// поэтому вход заранее «прогрет» (warm), и до popup здесь нет ни одного сетевого ожидания.
const gProv = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; };
const gRes = r => ({ uid: r.user.uid, email: r.user.email, name: r.user.displayName || '' });
// Сайт и окно входа на одном адресе (web.app) — тогда работает и вход с переходом на страницу Google (для установленного приложения)
export const sameOrigin = () => firebaseConfig.authDomain === location.hostname;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const warm = () => ready().catch(() => {});
async function gAfter(e) {
  if (e.code !== 'auth/credential-already-in-use') throw errCode(e);
  const cred = GoogleAuthProvider.credentialFromError(e);
  return switchTo(() => signInWithCredential(auth, cred));
}
export function google() {
  const cur = auth.currentUser;
  if (!cur) return ready().then(() => google()); // ещё не прогрелись — обычный путь
  const prov = gProv();
  // установленное приложение: окна там часто не работают — уходим на страницу Google и возвращаемся
  if (standalone() && sameOrigin()) {
    try { sessionStorage.setItem('gRedirect', '1'); localStorage.setItem('gRedirect', cur.uid); } catch (e) {}
    return (cur.isAnonymous ? linkWithRedirect(cur, prov) : signInWithRedirect(auth, prov)).then(() => new Promise(() => {}), e => { throw errCode(e); });
  }
  const p = cur.isAnonymous ? linkWithPopup(cur, prov).then(gRes, gAfter)
    : signInWithPopup(auth, prov).then(r => { if (r.user.uid !== cur.uid) dropPresence(); uidP = Promise.resolve(r.user.uid); return gRes(r); });
  return p.catch(e => {
    // окно заблокировано, но адрес позволяет — пробуем через переход
    if ((e.code === 'popup-blocked' || e.code === 'auth/popup-blocked') && sameOrigin()) {
      try { localStorage.setItem('gRedirect', cur.uid); } catch (x) {}
      return (cur.isAnonymous ? linkWithRedirect(cur, prov) : signInWithRedirect(auth, prov)).then(() => new Promise(() => {}), x => { throw errCode(x); });
    }
    throw e.code && !String(e.code).startsWith('auth/') ? e : errCode(e);
  });
}
// Возврат со страницы Google: { before, a } или null
export async function googleResult() {
  let before = null; try { before = localStorage.getItem('gRedirect'); localStorage.removeItem('gRedirect'); } catch (e) {}
  if (!before) return null;
  await auth.authStateReady();
  let a;
  try { const r = await getRedirectResult(auth); if (!r) return null; a = gRes(r); }
  catch (e) { a = await gAfter(e); }
  uidP = Promise.resolve(a.uid);
  return { before, a };
}
export async function signOutAcc() {
  await ready();
  try { await set(u(auth.currentUser.uid + '/on'), false); } catch (e) {}
  dropPresence();
  await signOut(auth);
  uidP = null;
  return ready();
}
export async function resetPass(email) { try { await sendPasswordResetEmail(auth, email); } catch (e) { throw errCode(e); } }
// Личные данные аккаунта: priv/uid = { me, prefs, dev: { <устройство>: { stats, unlock, t } } }
const pv = p => ref(db, 'priv/' + auth.currentUser.uid + (p ? '/' + p : ''));
export async function cloudGet() { await ready(); await online(); return (await get(pv())).val() || {}; }
export async function cloudPut(dev, data, top) {
  await ready();
  const w = [set(pv('dev/' + dev), data)];
  if (top) Object.entries(top).forEach(([k, v]) => w.push(set(pv(k), v)));
  await Promise.all(w);
}
export function cloudWatch(cb) { return onValue(pv('dev'), s => cb(s.val() || {}), () => {}); }

// Перенос прогресса основа → тест по коду (без входа в основу из теста: на iPhone окно входа в чужой проект часто не работает).
// Основа (вошедший аккаунт) кладёт снимок priv в xfer/<код>; тест читает его анонимным входом в основной проект. В основу тест не пишет.
export async function xferMake() {
  await ready();
  const d = (await get(pv())).val() || {};
  const code = Array.from({ length: 6 }, () => CH[Math.floor(Math.random() * CH.length)]).join('');
  await set(ref(db, 'xfer/' + code), { u: auth.currentUser.uid, t: serverTimestamp(), d: JSON.stringify({ me: d.me || null, dev: d.dev || {} }) });
  return code;
}
import { mainConfig } from './main-config.js';
let mainApp = null;
export async function xferRead(code) {
  if (!mainApp) mainApp = initializeApp(mainConfig, 'main');
  const ma = getAuth(mainApp);
  try {
    if (!ma.currentUser) await signInAnonymously(ma);
    const v = (await get(ref(getDatabase(mainApp), 'xfer/' + code))).val();
    if (!v || !v.d) throw fail('bad-code');
    if (Date.now() - (v.t || 0) > 30 * 60e3) throw fail('old-code');
    return JSON.parse(v.d);
  } catch (e) { if (!e.code && /permission/i.test(e.message || '')) throw fail('bad-code'); throw e.code && !String(e.code).startsWith('auth/') ? e : errCode(e); }
  finally { signOut(ma).catch(() => {}); }
}

/* ---------- личный чат с другом (вне партии) ---------- */
// chats/<uid1_uid2> — пара uid по алфавиту; писать можно только другу
const pairOf = (a, b) => a < b ? a + '_' + b : b + '_' + a;
export async function chatSend(fid, x) {
  const uid = await ready();
  return push(ref(db, 'chats/' + pairOf(uid, fid)), { f: uid, x: String(x).slice(0, 300), t: serverTimestamp() });
}
function chatQ(fid, n, cb) {
  const uid = auth.currentUser.uid;
  return onValue(query(ref(db, 'chats/' + pairOf(uid, fid)), limitToLast(n)), s => { const a = []; s.forEach(c => { a.push(Object.assign({ k: c.key }, c.val())); }); cb(a, uid); }, () => {});
}
export const chatWatch = (fid, cb) => chatQ(fid, 60, cb);
export const chatLast = (fid, cb) => chatQ(fid, 1, a => cb(a[0] || null));
export const myUid = () => auth.currentUser && auth.currentUser.uid;

/* ---------- баг-репорты ---------- */
// bugs/<id> — пишет любой игрок (только своё), читают админы (admins/<uid> = true, ставится вручную)
export async function bugSend(rep) {
  const uid = await ready(); await online();
  const img = rep.img; delete rep.img;
  const k = push(ref(db, 'bugs')).key;
  await set(ref(db, 'bugs/' + k), Object.assign({}, rep, { u: uid, t: serverTimestamp(), pic: !!img }));
  if (img) await set(ref(db, 'bugimg/' + k), { u: uid, d: img }).catch(() => {});
  return k;
}
export async function bugImg(k) { await ready(); const s = await get(ref(db, 'bugimg/' + k + '/d')); return s.val(); }
export async function isAdmin() { const uid = await ready(); try { return (await get(ref(db, 'admins/' + uid))).val() === true; } catch (e) { return false; } }
export async function bugList() { await ready(); const s = await get(query(ref(db, 'bugs'), limitToLast(60))); const a = []; s.forEach(c => { a.push(Object.assign({ k: c.key }, c.val())); }); return a.reverse(); }
export async function bugDel(k) { await ready(); await remove(ref(db, 'bugimg/' + k)).catch(() => {}); return remove(ref(db, 'bugs/' + k)); }

/* ---------- общий рейтинг: неделя и месяц ----------
   lb/<период>/<uid> = { n: имя, a: аватар-эмодзи, s: очки (сумма 5 лучших партий), b: лучшая партия, g: партий, t: время }
   период: w2026-52 (неделя ISO, UTC) или m2026-12 */
export async function lbPut(per, row) {
  const uid = await ready();
  await set(ref(db, 'lb/' + per + '/' + uid), Object.assign({}, row, { t: serverTimestamp() }));
}
export async function lbTop(per, n = 50) {
  const uid = await ready(); await online();
  const s = await get(query(ref(db, 'lb/' + per), orderByChild('s'), limitToLast(n)));
  const a = []; s.forEach(c => { a.push(Object.assign({ u: c.key }, c.val())); });
  a.sort((x, y) => y.s - x.s || (x.t || 0) - (y.t || 0));
  let mine = a.find(x => x.u === uid) || null, place = mine ? a.indexOf(mine) + 1 : 0;
  if (!mine) { const m = (await get(ref(db, 'lb/' + per + '/' + uid))).val(); if (m) { mine = Object.assign({ u: uid }, m); const above = await get(query(ref(db, 'lb/' + per), orderByChild('s'), startAfter(m.s))); place = above.size + 1; } }
  return { top: a, mine, place, uid };
}

/* ---------- партия дня ---------- */
// daily/<номер дня по UTC+5>/<uid>: { st, n } при старте (одна попытка), потом один раз дописываем { s, yz, t }
export async function dayStart(day, name) {
  const uid = await ready(); await online();
  const p = ref(db, 'daily/' + day + '/' + uid), cur = (await get(p)).val();
  if (cur) return cur; // попытка уже начата (или сыграна)
  await set(p, { st: serverTimestamp(), n: String(name || 'Игрок').slice(0, 30) });
  return null;
}
export async function dayFinish(day, s, yz) {
  const uid = await ready(); await online();
  await update(ref(db, 'daily/' + day + '/' + uid), { s, yz: !!yz, t: serverTimestamp() });
}
export async function dayMine(day) { const uid = await ready(); await online(); return (await get(ref(db, 'daily/' + day + '/' + uid))).val(); }
// Таблица дня: топ n и моё место. friends — список uid друзей
export async function dayTop(day, n, friends) {
  const uid = await ready(); await online();
  const all = (await get(query(ref(db, 'daily/' + day), orderByChild('s'), limitToLast(n)))).val() || {};
  const rows = Object.entries(all).filter(([, v]) => typeof v.s === 'number').map(([u, v]) => ({ u, n: v.n, s: v.s, yz: v.yz })).sort((a, b) => b.s - a.s);
  const mine = (await get(ref(db, 'daily/' + day + '/' + uid))).val();
  let place = null;
  if (mine && typeof mine.s === 'number') { const above = (await get(query(ref(db, 'daily/' + day), orderByChild('s'), startAfter(mine.s)))).val() || {}; place = Object.values(above).filter(v => typeof v.s === 'number').length + 1; }
  const fr = (await Promise.all((friends || []).map(async f => { try { const v = (await get(ref(db, 'daily/' + day + '/' + f))).val(); return v && typeof v.s === 'number' ? { u: f, n: v.n, s: v.s, yz: v.yz } : null; } catch (e) { return null; } }))).filter(Boolean);
  return { rows, place, mine, fr, me: uid };
}
