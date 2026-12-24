// Отправка уведомлений на телефон (Web Push) для ЕЦЦЫ — тест и основной сайт.
// Клиент присылает свой Firebase ID-токен: подписку адресата читаем из базы ЕГО правами,
// поэтому уведомить можно только друга (push/<uid>) или соперника по комнате (rooms/<код>/push/<uid>).
// Ключи VAPID — в переменных окружения проекта Vercel (VAPID_PUB, VAPID_PRIV).
import webpush from 'web-push';

const P = {
  test: { db: 'https://yatzy-by-santix-test-default-rtdb.europe-west1.firebasedatabase.app', site: 'https://santixprod.github.io/-Yatzy-test/' },
  main: { db: 'https://yatzy-by-santix-default-rtdb.europe-west1.firebasedatabase.app', site: 'https://yatzy-by-santix.web.app/' },
};
const ORIGINS = ['https://santixprod.github.io', 'https://yatzy-by-santix.web.app', 'https://yatzy-by-santix.firebaseapp.com', 'http://localhost:8771'];
const recent = new Map(); // от спама: один адресат + вид — не чаще раза в 15 с

const clean = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20) || 'Друг';
const uidOf = tok => { try { return JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString()).user_id || ''; } catch (e) { return ''; } };
const corsOf = req => { const o = req.headers.get('origin') || ''; return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' }; };

export function OPTIONS(req) { return new Response(null, { status: 204, headers: corsOf(req) }); }
export function GET(req) { return new Response('ЕЦЦЫ push ok', { headers: corsOf(req) }); }

export async function POST(req) {
  const cors = corsOf(req);
  const out = (code, obj) => new Response(JSON.stringify(obj), { status: code, headers: { ...cors, 'content-type': 'application/json' } });
  let b; try { b = await req.json(); } catch (e) { return out(400, { err: 'json' }); }
  const pr = P[b.p], { tok, kind, to, room } = b;
  if (!pr || typeof tok !== 'string' || tok.length > 4000 || !['invite', 'turn', 'rematch'].includes(kind) || !/^[A-Za-z0-9]{10,40}$/.test(to || '') || !/^[A-Z]{4}$/.test(room || '')) return out(400, { err: 'args' });
  const key = b.p + to + kind + uidOf(tok); if (Date.now() - (recent.get(key) || 0) < 15000) return out(429, { err: 'often' }); recent.set(key, Date.now());
  const me = uidOf(tok);
  const get = async path => { const r = await fetch(`${pr.db}/${path}.json?auth=${encodeURIComponent(tok)}`); if (!r.ok) throw Object.assign(new Error('db ' + r.status), { st: r.status }); return r.json(); };
  let subs;
  try {
    if (kind === 'invite') subs = await get('push/' + to);
    else {
      const m = await get(`rooms/${room}/members`) || {};
      if (!m[me] || !m[to]) return out(403, { err: 'room' });
      subs = await get(`rooms/${room}/push/${to}`);
    }
  } catch (e) { return out(e.st === 401 || e.st === 403 ? 403 : 502, { err: 'db' }); }
  if (!subs) return out(200, { sent: 0 });
  const name = clean(b.name);
  const msg = kind === 'invite' ? { title: `🎲 ${name} зовёт в ЕЦЦЫ!`, body: 'Нажми, чтобы присоединиться к игре' }
    : kind === 'turn' ? { title: '🎲 Твой ход!', body: `${name} сходил(а) — нажми, чтобы ответить` }
    : { title: `🔁 ${name} хочет реванш!`, body: 'Нажми, чтобы вернуться в игру' };
  const payload = JSON.stringify({ ...msg, url: pr.site + '?room=' + room, tag: kind + room });
  webpush.setVapidDetails('https://yatzy-by-santix.web.app', process.env.VAPID_PUB, process.env.VAPID_PRIV);
  const list = (typeof subs === 'string' ? [subs] : Object.values(subs)).slice(0, 6);
  let sent = 0;
  await Promise.all(list.map(async s => { try { await webpush.sendNotification(typeof s === 'string' ? JSON.parse(s) : s, payload, { TTL: kind === 'turn' ? 86400 : 600, urgency: 'high' }); sent++; } catch (e) { console.log('push fail', e.statusCode); } }));
  return out(200, { sent });
}
