// Один вид значков на всех телефонах: служебный эмодзи в интерфейсе рисуется картинкой из набора (Fluent Emoji 3D, MIT), сундук или билет — картинкой самого предмета.
// Картинка размером 1em встаёт на место символа, вёрстка не меняется. Чат и быстрые реакции игроков остаются обычным текстом.
import { mv } from './media-ver.js';
import { ico } from './icons.js';
const has = f => mv(f) !== f;
// метки предметов в текстах: ':cw:' — деревянный сундук и т. д.
const IT = { cw: 'chest-w', cs: 'chest-s', cg: 'chest-g', theme: 'theme', dice: 'dice', reroll: 'reroll', salute: 'salute', warm: 'warm', freeze: 'freeze', egg: 'egg-w', shard: 'shard', wheel: 'wheel' };
const ALIAS = { '🪵': 'cw', '🥚': 'egg', '🔄': 'reroll', '🧊': 'freeze', '🎡': 'wheel', '💠': 'shard' };
const SYM = { '✕': 'x', '✓': 'check', '✅': 'check', '▶': 'play', '🔒': 'lock', '🔔': 'bell', '📷': 'cam', '✎': 'pen', '💡': 'bulb', '👥': 'users' };
const RX = /:(cw|cs|cg|theme|dice|reroll|salute|warm|freeze|egg|shard|wheel):|(?:[\u{1F300}-\u{1FAFF}\u231A\u231B\u23E9-\u23F3\u23F8-\u23FA\u25B6\u2600-\u27BF\u2B05-\u2B55]\uFE0F?(?:\u200D[\u{1F300}-\u{1FAFF}\u2600-\u27BF]\uFE0F?)*)/gu, HIT = new RegExp(RX.source, 'u');
const key = e => [...e].map(c => c.codePointAt(0).toString(16)).filter(c => c !== 'fe0f').join('-');
const im = (f, alt) => `<img class="e3" src="${mv(f)}" alt="${alt}" draggable="false" decoding="async">`;
export function e3(e, live) {
  const t = /^:(.+):$/.exec(e), n = t ? t[1] : ALIAS[e]; if (n) return im(`ae/pv/it-${IT[n]}.webp`, '');
  const b = e.replace('\uFE0F', ''); if (SYM[b]) return ico(SYM[b], 'e3s');
  const k = key(e), f = live && has(`ae/e3/a-${k}.webp`) ? `ae/e3/a-${k}.webp` : `ae/e3/${k}.webp`; return has(f) ? im(f, e) : '';
}
const NO = 'script,style,textarea,input,select,option,svg,.pstage,.anim,.fly,.bubble,.pbub,.toastx,#reactBar,#emoPick,#chatList,#dmOv .clist,.bnav,.noe3,.k-emo .cia';
function node(t) {
  const s = t.nodeValue; if (!s || !HIT.test(s)) return; const p = t.parentElement; if (!p || p.closest(NO)) return;
  const live = !!p.closest('[data-ae]'); let last = 0, out = null; RX.lastIndex = 0;
  for (const m of s.matchAll(RX)) { const h = e3(m[0], live); if (!h) continue; out = out || document.createDocumentFragment(); if (m.index > last) out.append(s.slice(last, m.index)); const w = document.createElement('template'); w.innerHTML = h; out.append(w.content); last = m.index + m[0].length; if (s[last] === ' ' && s[last + 1]) { out.lastChild.classList.add('e3g'); last++; } } // пробел после значка — настоящим отступом: внутри кнопок-flex он бы пропал
  if (out) { if (last < s.length) out.append(s.slice(last)); t.replaceWith(out); }
}
export function emo3d(r) {
  if (r.nodeType === 3) return node(r); if (r.nodeType !== 1 || r.closest(NO)) return;
  const w = document.createTreeWalker(r, 4), L = []; let t; while (t = w.nextNode()) if (HIT.test(t.nodeValue)) L.push(t); L.forEach(node);
}
// меняем до первой отрисовки: наблюдатель срабатывает раньше, чем экран обновится
const ob = new MutationObserver(M => { for (const m of M) if (m.type === 'characterData') node(m.target); else for (const n of m.addedNodes) if (n.isConnected) emo3d(n); });
emo3d(document.body); ob.observe(document.body, { childList: true, subtree: true, characterData: true });
