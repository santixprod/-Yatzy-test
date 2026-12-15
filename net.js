// Онлайн через Firebase: анонимный вход + Realtime Database.
// Этот модуль грузится только когда нужен сетевой режим, поэтому «Один телефон» работает без интернета.
import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInAnonymously, setPersistence, browserSessionPersistence } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getDatabase, ref, get, set, remove, runTransaction, onValue, onDisconnect, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';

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

// Создать комнату. mkState(uid) возвращает стартовое состояние партии.
export async function createRoom(name, mkState) {
  const uid = await ready();
  await online();
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const state = mkState(uid);
    try {
      await set(r(code), { hostUid: uid, names: { [uid]: name }, state, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      return { code, uid, state };
    } catch (e) {
      // код занят (правила запрещают перезапись) — пробуем другой
      if (!/permission/i.test(String(e.code || e.message))) throw e;
    }
  }
  throw fail('nocode');
}

// Войти в комнату: как гость или вернуться своим игроком.
export async function joinRoom(code, name, onlyMember = false) {
  const uid = await ready();
  await online();
  const snap = await get(r(code));
  if (!snap.exists()) throw fail('notfound');
  const room = snap.val();
  if (!room.createdAt || Date.now() - room.createdAt > DAY) throw fail('notfound');
  if (room.hostUid === uid || room.guestUid === uid) return { uid, state: room.state, role: room.hostUid === uid ? 'host' : 'guest' };
  if (onlyMember) throw fail('notmember');
  if (room.guestUid) throw fail('full');

  const t = await runTransaction(r(code + '/guestUid'), cur => cur == null ? uid : undefined);
  if (t.snapshot.val() !== uid) throw fail('full');
  await set(r(code + '/names/' + uid), name);
  const res = await runTransaction(r(code + '/state'), cur => {
    if (!cur) return cur;
    const pl = cur.players || {};
    if (pl[1]) return; // уже занято
    cur.players = [pl[0], { name, id: uid }];
    cur.v = (cur.v | 0) + 1;
    return cur;
  });
  if (!res.committed) throw fail('full');
  return { uid, state: res.snapshot.val(), role: 'guest' };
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

export function react(code, e) {
  return set(r(code + '/react'), { e, by: auth.currentUser.uid, t: serverTimestamp() });
}

// Подписка на комнату. Возвращает функцию «отписаться и выйти».
export function watch(code, h) {
  const uid = auth.currentUser.uid;
  const me = r(code + '/presence/' + uid);
  const offs = [
    onValue(r(code + '/state'), s => h.state(s.val()), e => h.error && h.error(e)),
    onValue(r(code + '/presence'), s => h.presence(s.val() || {}), () => {}),
    onValue(r(code + '/react'), s => h.react(s.val()), () => {}),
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
