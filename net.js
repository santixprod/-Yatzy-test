// Онлайн через Firebase: анонимный вход + Realtime Database.
// Этот модуль грузится только когда нужен сетевой режим, поэтому «Один телефон» работает без интернета.
import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInAnonymously, setPersistence, browserSessionPersistence } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getDatabase, ref, get, set, push, remove, runTransaction, onValue, onChildAdded, onDisconnect, serverTimestamp, query, limitToLast } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';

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
