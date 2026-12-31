import { KITS, setKit } from './kit.js';
import { CATS, cnt, upper, bonus, total, filled, canPut, upLeft } from './scoring.js';
import { botMove, LEVELS, coachMove } from './ai.js';
import { ENV } from './env.js';
import { makeUiSound } from './uisnd.js';
import { IOS_HAP, hapLabel, installTapHaptics, setHapOn } from './hap.js';
import { fxPlay, fxHas, fxTier, fxYatzy, bgLight } from './fx.js';
import { dragonLoad } from './dragon3d.js';
import { rxHas, rxDur, rxLoad, rxPrep, rxWarm, rxTap, rxCancel } from './react3d.js';
import { PetStage, petPreload, pet3dOK } from './pet3d.js';
import { petTricks, trickName } from './pet-anim.js';
import { DTEX } from './dice-tex.js';
import { mv, files } from './media-ver.js';
import { TONE } from './scene-tone.js'; import { decor, rolled, DECOR, VAR_N, variants, variant, setVariant } from './decor.js';
import { PETS } from './pets-list.js';
import { ico } from './icons.js'; import { makeColl } from './coll.js';
import { pic, img, loadImg, warm } from './imgs.js'; import './emo3d.js';
import { Scene, SCENES } from './scene.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(ENV.ls + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(ENV.ls + k, JSON.stringify(v)); } catch (e) {} if (CLOUD.on && CLOUD.keys.includes(k)) cloudSave(); if (CLOUD.keys.includes(k)) { try { if (FR.on) pubSoon(); } catch (e) {} } },
};
// Аккаунт: что уходит в облако при изменении (своё устройство — отдельно, см. cloudSave)
const CLOUD = { on: false, t: 0, keys: ['stats', 'unlock', 'me', 'cfg'] };
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const pips = n => Array.from({ length: 9 }, (_, i) => PIPS[n].includes(i) ? '<i></i>' : '<span></span>').join('');
const mini = n => `<span class="mini">${pips(n)}</span>`;

/* ---------- 3D dice ---------- */
const FACES = [[1, 'f'], [6, 'b'], [3, 'r'], [4, 'l'], [2, 't'], [5, 'u']];
const ROT = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
const cubeHTML = () => `<div class="cw"><div class="cube"><div class="core"></div><div class="core cx"></div><div class="core cy"></div>${FACES.map(([n, c]) => `<div class="fc ${c} p${n}">${pips(n)}</div>`).join('')}</div></div>`;
function setCube(cw, n, spin, tilt) {
  const cube = cw.firstElementChild; let k = +(cube.dataset.k || 0); if (tilt == null) tilt = !cw.closest('#dice');
  if (spin) { k += 1 + Math.floor(Math.random() * 2); if (cw.classList.contains('jump')) { cw.classList.remove('jump'); void cw.offsetWidth; } cw.classList.add('jump'); }
  cube.dataset.k = k; const [x, y] = ROT[n], s = k % 2 ? 1 : -1;
  const z = 0;
  cube.querySelectorAll('.fc').forEach(f => f.classList.toggle('up', f.classList.contains('p' + n)));
  if (!tilt) { if (spin) { clearTimeout(cw._t); cw._r = 1; cw.classList.remove('rest'); cw._t = setTimeout(() => { cw._r = 0; cw.classList.add('rest'); }, 960); } else if (!cw._r) cw.classList.add('rest'); }
  cube.style.transform = (tilt ? 'rotateX(-20deg) rotateY(24deg)' : 'rotateX(0deg) rotateY(0deg)') + ` rotateZ(${z}deg) rotateX(${x + 360 * k}deg) rotateY(${y + 360 * k * s}deg) rotateZ(${360 * k}deg)`;
}

/* ---------- settings, sound, vibro ---------- */
// Реакции: первые 6 — как в рабочей версии (индексы совпадают), дальше новые
const EMO = ['👍', '😂', '😱', '🔥', '😤', '🎲', '😢', '😭', '😳', '🤯', '😎', '🥳', '👏', '🙏', '💪', '🤡', '😡', '🤬', '😴', '🤔', '🫠', '💀', '❤️', '🍀', '🐢', '😏', '🥲', '🤞', '👀', '🫡',
  '🫪', '😮‍💨', '🥺', '😬', '🙄', '😅', '🤣', '😇', '🤑', '🤪', '😵‍💫', '🫣', '🤐', '🥶', '🥵', '😈', '👻', '🙈', '🎉', '🏆', '💩', '🤦', '🤷', '✌️', '👋', '💔', '⚡', '🚀', '🐐', '🦆', '🍿', '🧂', 'img:cry', 'img:shock', 'img:kiss', 'img:sob', 'img:eyes', 'img:grin'];
// Стикеры: элемент вида 'img:имя' — картинка stickers/имя.png вместо символа
const emoHtml = e => e.startsWith('img:') ? `<img class="stk" src="stickers/${e.slice(4)}.png" alt="" draggable="false">` : e;
const emoName = e => e.startsWith('img:') ? 'стикер' : e;
const EMO_MAX = 10;
const EMO_NEW = EMO.indexOf('🫪');
const cfg = Object.assign({ calm: false, sound: true, vibro: true, skin: 'auto', emo: [0, 1, 2, 3, 4, 5, EMO_NEW], emoV: 5, sndReact: true, loud: false, dice: 'classic', hints: true, tips: true, pst: 'base', ttl: 'none', fx: true, react: true, ny: true, vol: 2 }, LS.get('cfg', {}));
// «Меньше эффектов»: игра ведёт себя так, будто в телефоне включено «Уменьшение движения» — и в JS, и в стилях
const _mm = window.matchMedia.bind(window), RM = /prefers-reduced-motion/;
window.matchMedia = q => cfg.calm && RM.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : _mm(q);
function applyCalm() {
  document.documentElement.classList.toggle('calm', !!cfg.calm);
  for (const sh of document.styleSheets) { let R; try { R = sh.cssRules; } catch (e) { continue; } for (const r of R) if (r.media && (r.__rm || RM.test(r.media.mediaText))) { r.__rm = r.__rm || r.media.mediaText; r.media.mediaText = cfg.calm ? 'all' : r.__rm; } }
}
applyCalm();
cfg.emo = (Array.isArray(cfg.emo) ? cfg.emo : []).filter(i => EMO[i] && !EMO[i].startsWith('img:')).slice(0, EMO_MAX); // стикеры — в своей вкладке if (!cfg.emo.length) cfg.emo = [0, 1, 2, 3, 4, 5];
// 🫪 добавляем всем один раз
if ((cfg.emoV | 0) < 2) { cfg.emoV = 2; if (!cfg.emo.includes(EMO_NEW)) cfg.emo = cfg.emo.slice(0, EMO_MAX - 1).concat(EMO_NEW); LS.set('cfg', cfg); }
const STK = EMO.map((e, i) => e.startsWith('img:') ? i : -1).filter(i => i >= 0);
// Редкость предметов: c — обычная, r — редкая, e — эпическая, l — легендарная
const RAR_N = { c: ['Обычная', '#8b95a5'], r: ['Редкая', '#3b82f6'], e: ['Эпическая', '#a855f7'], l: ['Легендарная', '#f59e0b'] };
const RAR_ORD = ['l', 'e', 'r', 'c'];
const CHK = (k, id) => ['c_' + k + '_' + id, 1]; // условие «выпал из сундука» — счётчик в прогрессе, синхронизируется как всё остальное
const RAR = {
  dice: { nyball: 'e', lv15: 'l', classic: 'c', mint: 'c', lemon: 'c', sky: 'c', ruby: 'r', gold: 'r', obsidian: 'e', galaxy: 'e', love: 'r', party: 'e', neon: 'r', chrome: 'e', legend: 'l', amber: 'r', ember: 'e',
    candy: 'c', ink: 'c', jade: 'r', ice: 'c', pearl: 'r', lava: 'e', toxic: 'e', cosmos: 'l', diamond: 'l', rosegold: 'e', matrix: 'e', prism: 'l', bone: 'e', cyber: 'l' },
  skin: { ocean: 'e', snow: 'r', lv20: 'l', sakura: 'l', royal: 'e', cyber: 'e', forest: 'r', coffee: 'r', midnight: 'e', xmas: 'r', mono: 'r', peach: 'c', arctic: 'r', retro: 'r', aurora: 'e', volcano: 'e', lux: 'l', nebula: 'l' },
  react: { nysanta: 'e', lv25: 'l', lol: 'r', love: 'r', boom: 'r', cash: 'r', king: 'e', yatzy: 'e', clown: 'r', skull: 'e', cup: 'l', ghost: 'c', clap: 'c', rocket: 'r', rainbow: 'e', thunder: 'e', diamond: 'l', dragon: 'l' },
  style: { nynight: 'r', lv30: 'l', ice: 'r', flame: 'r', gold: 'e', royal: 'l', galaxy: 'e', neon: 'r', hearts: 'r', grid: 'r', matrix: 'e', robot: 'e', potato: 'r', rainbow: 'e', sunrise: 'r', fireflies: 'l', cup: 'l',
    waves: 'r', candy: 'r', aurora: 'r', lava: 'r', stars: 'e', diamond: 'e', dragon: 'l', goldrush: 'l' },
};
RAR.title = { ny27: 'e', hunter: 'c', jewel: 'r', luck: 'r', tamer: 'e', cosmo: 'e', emp: 'l', vet: 'r', champ: 'e', king: 'e', yzl: 'l', iron: 'l', tchamp: 'r', glad: 'e', mast: 'e', soul: 'r', botk: 'r' };
const RAR_PL = { l: 'Легендарные', e: 'Эпические', r: 'Редкие', c: 'Обычные' };
const rarOf = (kind, id) => (RAR[kind] && RAR[kind][id]) || 'c';
// Темы: [id, имя, образец, условие открытия | нет]
const SKINS = [['auto', 'Авто', 'linear-gradient(135deg,#1b1f27 50%,#eef2f6 50%)'], ['graphite', 'Графит', '#1b5e4c'], ['snow', 'Снег', '#2f63e0'], ['dusk', 'Закат', '#6b2d5c'], ['alp', 'Альпы', '#2a7a64'],
  ['sakura', 'Сакура', 'linear-gradient(135deg,#ffd1e3,#ff7eb3)', ['friend', 1]], ['royal', 'Королевская', 'linear-gradient(135deg,#14204a,#d4a537)', ['hard', 3]], ['cyber', 'Кибер', 'linear-gradient(135deg,#0b0d1f,#00f0ff 60%,#ff2bd6)', ['net', 5]],
  ['ocean', 'Океан', 'linear-gradient(135deg,#0e6e8c,#2ee6c5)'], ['lavender', 'Лаванда', 'linear-gradient(135deg,#c9bbff,#7b5cff)'], ['xmas', 'Новый год', 'linear-gradient(135deg,#b3202e 50%,#173027 50%)'],
  ['forest', 'Лес', 'linear-gradient(135deg,#2f5d2a,#9be15d)', ['easy', 2]], ['coffee', 'Кофе', 'linear-gradient(135deg,#3b2418,#e0a458)', ['normal', 2]], ['midnight', 'Полночь', 'linear-gradient(135deg,#000 55%,#5e8bff)', ['hard', 2]],
  // из сундуков
  ['mono', 'Монохром', 'linear-gradient(135deg,#111 50%,#f2f2f2 50%)', CHK('skin', 'mono')], ['peach', 'Персик', 'linear-gradient(135deg,#ffe0cc,#ff8a65)', CHK('skin', 'peach')],
  ['arctic', 'Арктика', 'linear-gradient(135deg,#e8f6ff,#7cc4f0)', CHK('skin', 'arctic')], ['retro', 'Ретро', 'linear-gradient(135deg,#f3e3c3,#c8553d)', CHK('skin', 'retro')],
  ['aurora', 'Сияние', 'linear-gradient(135deg,#06131f,#18c29c 55%,#8a5cff)', CHK('skin', 'aurora')], ['volcano', 'Вулкан', 'linear-gradient(135deg,#1a0705,#ff4d1a 60%,#ffb347)', CHK('skin', 'volcano')],
  ['lux', 'Дракон', 'linear-gradient(135deg,#0c0b09 50%,#e8c15a)', CHK('skin', 'lux')], ['nebula', 'Туманность', 'linear-gradient(135deg,#150a2e,#ff4fa3 55%,#4fc3ff)', CHK('skin', 'nebula')], ['lv20', 'Стимпанк', 'linear-gradient(135deg,#1a0f2e 50%,#ffcc4d)', ['lvl', 20]]];
// Цвета кубиков: открываются победами над ботами. [id, имя, [уровень, побед] | null, кубик, точки, единица]
const DICE = [
  ['classic', 'Классика', null, '', '', ''],
  ['mint', 'Мята', ['easy', 1], '#9fe8cb', '#0b5a3e', '#0b5a3e'],
  ['lemon', 'Лимон', ['easy', 3], '#ffd52a', '#4a2c00', '#1a5208'],
  ['sky', 'Небо', ['normal', 1], '#1766c4', '#ffffff', '#ffffff'],
  ['ruby', 'Рубин', ['normal', 3], '#8a0a20', '#f5c542', '#f5c542'],
  ['gold', 'Золото', ['hard', 1], '#f5c542', '#4a3300', '#ffffff'],
  ['obsidian', 'Обсидиан', ['hard', 3], '#14101e', '#ff3a48', '#ffc940'],
  ['galaxy', 'Галактика', ['hard', 5], '#1a0c38', '#ffe2b0', '#ffe2b0'],
  // за друзей и победы по сети — с эффектами (fx)
  ['love', 'Дружба', ['friend', 1], '#ffe1ee', '#d81b60', '#ff2d75', 'love'],
  ['party', 'Тусовка', ['friend', 3], '#ffffff', '#7c4dff', '#ff9100', 'party'],
  ['neon', 'Неон', ['net', 3], '#20243a', '#9dffb0', '#ff8ae8', 'neon'],
  ['chrome', 'Хром', ['net', 5], '#d5dae2', '#10131b', '#0a48c8', 'chrome'],
  ['legend', 'Легенда', ['net', 10], '#12142b', '#1fc46a', '#ffffff', 'holo'],
  // за задания дня
  ['amber', 'Янтарь', ['dly', 20], '#f09a1c', '#3a1200', '#1c0600'],
  ['ember', 'Угли', ['strk', 5], '#40201a', '#ffb070', '#ffe39a', 'neon'],
  // из сундуков
  ['candy', 'Карамель', CHK('dice', 'candy'), '#d62560', '#ffffff', '#ffffff'],
  ['ink', 'Чернила', CHK('dice', 'ink'), '#14161c', '#eef1f5', '#ff3b47'],
  ['jade', 'Нефрит', CHK('dice', 'jade'), '#116844', '#ffd36b', '#ffd36b'],
  ['ice', 'Лёд', CHK('dice', 'ice'), '#e3f6ff', '#1565c0', '#00bcd4', 'frost'],
  ['pearl', 'Жемчуг', CHK('dice', 'pearl'), '#f7f3ec', '#1a2030', '#8a2a5c', 'pearl'],
  ['lava', 'Лава', CHK('dice', 'lava'), '#2b0b05', '#ffb347', '#ffe08a', 'magma'],
  ['toxic', 'Токсик', CHK('dice', 'toxic'), '#16220f', '#b6ff3b', '#ff3bd4', 'neon'],
  ['cosmos', 'Космос', CHK('dice', 'cosmos'), '#0b0e2a', '#ffffff', '#ffd080', 'cosmos'],
  ['diamond', 'Бриллиант', CHK('dice', 'diamond'), '#12296b', '#f4fbff', '#ff2d55', 'diamond'],
  ['rosegold', 'Розовое золото', CHK('dice', 'rosegold'), '#f4ecea', '#d81b80', '#d8203c', 'rosegold'],
  ['matrix', 'Матрица', CHK('dice', 'matrix'), '#020b02', '#39ff14', '#c8ffbf', 'matrix'],
  ['prism', 'Призма', CHK('dice', 'prism'), '#0a0a12', '#ffffff', '#ffffff', 'prism'],
  ['bone', 'Скелет', CHK('dice', 'bone'), '#1a0c0a', '#fff6e0', '#fff6e0'],
  ['cyber', 'Кибер', CHK('dice', 'cyber'), '#141a26', '#3fe0ff', '#ff3040', 'cyber'],
  ['lv15', 'Магистр', ['lvl', 15], '#f0ebdd', '#1f5fe0', '#d3122e', 'holo'],
  ['nyball', 'Ёлочный шар', ['nyd', 1], '#c8102e', '#ffd54a', '#ffffff', 'nyball'],
];
const LVS = { easy: 'лёг.', normal: 'сред.', hard: 'слож.', master: 'мастер', net: 'по сети', friend: 'друзья' };
const unlOwn = () => Object.assign({ easy: 0, normal: 0, hard: 0, master: 0, net: 0, friend: 0 }, LS.get('unlock', {}));
// Другие устройства аккаунта + прогресс, подтянутый с основной версии (пока тест без аккаунта — он хранится только тут)
const otherDevs = () => Object.values(LS.get('cloudDevs', {})).concat(Object.values(LS.get('mainDevs', null) || {}));
// Прогресс по всем устройствам аккаунта: победы складываются, друзья — максимум
const unl = () => {
  const u = unlOwn(); if (u.chb == null) u.chb = u.chp | 0;
  otherDevs().forEach(d => { const x = (d && d.unlock) || {}; if (x.chb == null) u.chb += x.chp | 0; Object.keys(x).forEach(k => { if (k === 'lvl') return; u[k] = k === 'friend' || k === 'strk' ? Math.max(u[k] | 0, x[k] | 0) : (u[k] | 0) + (x[k] | 0); });
    if (x.xp == null) u.xp = (u.xp | 0) + xpEst(x); }); // устройство со старой версией: опыт оцениваем на лету, не записывая
  delete u.lvl; u.lvl = levelOf(u.xp); // уровень не хранится — считается из опыта (иначе уровни устройств сложились бы)
  return u;
};
/* ---------- уровни игрока: все числа здесь ---------- */
const XP = { game: 10, winHum: 8, winBot: { easy: 2, normal: 4, hard: 6, master: 8 }, yz: 10, bonus: 5, daily: 5 };
const lvlXp = L => 5 * L * (L - 1); // сколько опыта нужно для уровня L
const levelOf = xp => { let L = 1; while (lvlXp(L + 1) <= (xp | 0)) L++; return L; };
const xpEst = x => (x.games | 0) * 10 + (x.wins | 0) * 4 + (x.yz | 0) * 10; // оценка для старых игроков
// что когда открывается: [уровень, иконка, название, зачем — одна фраза]
const FEAT = { coll: [2, '🎁', 'Коллекция', 'Кубики, темы, реакции и фоны'], daily: [3, '🎯', 'Задания дня', 'Три задания каждый день и серия входов — за них награды'],
  tour: [4, '🏆', 'Турнир', 'Серия из 3 или 5 партий: кто чаще победит, тот чемпион'], chests: [5, ':cg:', 'Сундуки', 'Копи очки за партии — внутри редкие кубики и темы'],
  wheel: [6, '🎡', 'Колесо удачи', 'Прокруты за победы и задания — тема или кубики на день'], pets: [7, '🐾', 'Питомцы', 'Живой друг, который болеет за тебя'],
  lb: [8, '📈', 'Рейтинг', 'Неделя и месяц: топ-3 получают сундуки и титулы'] };
const LV_NAME = [[1, 'Случайно зашёл'], [2, 'Любитель кубиков'], [3, 'Трясун'], [4, 'Кубикоид'], [5, 'Знаток комбинаций'], [6, 'Счастливчик'], [7, 'Укротитель удачи'], [8, 'Гроза стола'],
  [9, 'Профи'], [10, 'Ветеран стола'], [12, 'Мастер бросков'], [15, 'Магистр ЕЦЦЫ'], [20, 'Легенда стола'], [25, 'Ходячий генератор случайности'], [30, 'Повелитель стола']];
const lvName = L => LV_NAME.filter(x => x[0] <= L).pop()[1];
const LV_ITEM = { 10: ['ttl', 'lv10', '🎖 Титул «Ветеран стола» и обводка «Десятка»'], 15: ['dice', 'lv15', '🎲 Кубики «Магистр»'], 20: ['skin', 'lv20', ':theme: Тема «Стимпанк»'], 25: ['anim', 'lv25', '✨ Реакция «Повелитель»'], 30: ['pst', 'lv30', '🖼 Фон профиля «Тронный зал»'] };
const LV_DICE3 = ['candy', 'ink', 'jade']; // подарок 2-го уровня: один цвет на выбор

// Что нужно сделать, чтобы открыть: [вид, сколько]
const NEED = { lvl: 'Достигни уровня', lbw: 'Войди в топ-3 рейтинга недели', lbw1: 'Займи 1-е место в рейтинге недели', lbm: 'Войди в топ-3 рейтинга месяца', lbm1: 'Займи 1-е место в рейтинге месяца', easy: 'Победи лёгкого бота', normal: 'Победи среднего бота', hard: 'Победи сложного бота', master: 'Победи бота-Мастера', net: 'Победи соперника по сети', friend: 'Добавь друзей',
  games: 'Сыграй партий', wins: 'Выиграй партий', yz: 'Выбей ЕЦЦЫ', s200: 'Набери 200+ очков', s250: 'Набери 250+ очков', s300: 'Набери 300+ очков',
  low: 'Набери меньше 100 очков', bonus: 'Получи бонус +50 за верх', clean: 'Партия без единого вычеркнутого (0)',
  nyd: '🎄 Новогодний календарь — сыграй в праздники, дней', dly: 'Выполни заданий дня', strk: 'Серия дней со всеми заданиями дня', jack: 'Выиграй джекпот в колесе удачи', tour: 'Выиграй турнир' };
// Секретные мем-ачивки: [id, иконка, название, как получить (видно после открытия), звук]
const SECRET = [
  ['first', '⚡', 'С первого броска', 'ЕЦЦЫ с первого же броска', 'r-wow'],
  ['miracle', '🧙', 'Чудо', 'ЕЦЦЫ на последнем, третьем броске', 'r-fanfare'],
  ['devil', '😈', 'Дьявольская удача', 'ЕЦЦЫ из шестёрок', 'r-drums'],
  ['ones', '☝️', 'Единички', 'ЕЦЦЫ из единиц', 'r-ding'],
  ['cheap', '🪙', 'Шанс за копейки', 'Записать в «Шанс» 10 или меньше', 'r-crickets'],
  ['clown', '🤡', 'Цирк уехал', 'Пять и больше нулей за одну партию', 'r-horn'],
  ['cursed', '🧿', 'Проклятый', 'Три партии подряд без ЕЦЦЫ (ноль в ЕЦЦЫ)', 'r-boo'],
  ['shame', '🙈', 'Позор', 'Проиграть лёгкому боту', 'r-trombone'],
  ['photo', '📸', 'Фотофиниш', 'Победить с разницей 1–2 очка', 'r-applause'],
  ['night', '🦉', 'Ночная сова', 'Доиграть партию с 2 до 5 ночи', 'r-tick'],
  ['egg', '🐰', 'Пасхальный кролик', 'Нашёл пасхалку: 10 быстрых тапов по кубикам или логотипу', 'r-laugh'],
  ['idle', '🎰', 'ЕЦЦЫ вхолостую', 'Выбить ЕЦЦЫ кубиками на главном экране', 'r-fanfare'],
  ['boss', '👑', 'Сам себе Santix', 'Назваться именем создателя игры', 'r-drums'],
  ['santa', '🎅', 'Хо-хо-хо!', 'Позвал Санту на главном экране под Новый год', 'r-ding'],
];
SECRET.forEach(([id]) => { NEED['m_' + id] = 'Секретная ачивка — найди сам 🤫'; });
// Задания: счётчик → иконка и название (ступени берутся из наград ниже)
const QUEST = { games: ['🎮', 'Ветеран'], wins: ['🏆', 'Победитель'], yz: ['🎲', 'Охотник за ЕЦЦЫ'], s200: ['💯', '200+ очков'], s250: ['🔥', '250+ очков'], s300: ['👑', '300+ очков'],
  bonus: ['📐', 'Бонус за верх'], clean: ['✨', 'Без нулей'], low: ['🥔', 'Неудачник'], easy: ['🟢', 'Лёгкий бот'], normal: ['🟡', 'Средний бот'], hard: ['🔴', 'Сложный бот'], master: ['🧠', 'Мастер'], net: ['⚔️', 'Победы по сети'], friend: ['🤝', 'Друзья'], dly: ['📅', 'Задания дня'], strk: ['🔥', 'Серия дней'], tour: ['🏆', 'Турниры'] };
// Оформление профиля: [id, название, условие|null] — вид в CSS: .phero[data-pst=id]
const STYLES = [['base', 'Сукно', null], ['sunset', 'Закат', null], ['mint', 'Мята', null],
  ['ice', 'Лёд', ['games', 25]], ['flame', 'Пламя', ['s200', 3]], ['gold', 'Золото', ['s250', 1]], ['royal', 'Королевский', ['s300', 1]],
  ['galaxy', 'Космос', ['yz', 10]], ['neon', 'Неон', ['net', 3]], ['hearts', 'Дружба', ['friend', 3]], ['grid', 'Тетрадь', ['bonus', 10]],
  ['matrix', 'Хакер', ['games', 100]], ['robot', 'Робот', ['hard', 5]], ['potato', 'Картошка', ['low', 1]], ['rainbow', 'Радуга', ['clean', 3]],
  ['sunrise', 'Рассвет', ['dly', 10]], ['fireflies', 'Светлячки', ['strk', 7]], ['cup', 'Японский сад', ['tour', 3]],
  ['waves', 'Волны', CHK('style', 'waves')], ['candy', 'Конфеты', CHK('style', 'candy')], ['aurora', 'Сияние', CHK('style', 'aurora')], ['lava', 'Лава', CHK('style', 'lava')],
  ['stars', 'Звездопад', CHK('style', 'stars')], ['diamond', 'Бриллиант', CHK('style', 'diamond')], ['dragon', 'Дракон', CHK('style', 'dragon')], ['goldrush', 'Золотая лихорадка', CHK('style', 'goldrush')], ['lv30', 'Тронный зал', ['lvl', 30]], ['nynight', 'Зимняя ночь', ['nyd', 5]]];
// Титулы под именем: [id, текст, условие|null]
const TITLES = [['none', 'Без титула', null], ['lucky', '🍀 Везунчик', ['yz', 1]], ['yzl', '🌟 Легенда ЕЦЦЫ', ['yz', 25]],
  ['rookie', '🐣 Новичок', ['games', 10]], ['vet', '🎖 Ветеран', ['games', 100]], ['champ', '🏆 Чемпион', ['wins', 50]], ['king', '👑 Король 300', ['s300', 1]],
  ['loser', '🥔 Неудачник', ['low', 1]], ['botk', '🤖 Гроза ботов', ['hard', 10]], ['mast', '🧠 Укротитель Мастера', ['master', 1]], ['soul', '🤝 Душа компании', ['friend', 5]], ['glad', '⚔️ Гладиатор', ['net', 10]],
  ['iron', '🔥 Железная серия', ['strk', 14]], ['tchamp', '🏆 Чемпион турнира', ['tour', 1]],
  ['hunter', '🧭 Кладоискатель', CHK('title', 'hunter')], ['jewel', '💎 Ювелир', CHK('title', 'jewel')], ['luck', '🍀 Баловень судьбы', CHK('title', 'luck')],
  ['tamer', '🐉 Укротитель драконов', CHK('title', 'tamer')], ['cosmo', '🌌 Повелитель космоса', CHK('title', 'cosmo')], ['emp', '👑 Император ЕЦЦЫ', CHK('title', 'emp')],
  ['lv10', '🎖 Ветеран стола', ['lvl', 10]], ['ny27', '🎄 Встретил 2027', ['nyd', 6]], ['lbw', '🏅 Призёр недели', ['lbw', 1]], ['lbw1', '🥇 Чемпион недели', ['lbw1', 1]], ['lbm', '🎖 Призёр месяца', ['lbm', 1]], ['lbm1', '👑 Чемпион месяца', ['lbm1', 1]]];
const needTxt = (c, u = unl()) => c[0].startsWith('c_') ? '🎁 Выпадает только из сундука' : `${NEED[c[0]]}: ${Math.min(u[c[0]] | 0, c[1])} из ${c[1]}`;
// Колесо удачи даёт тему или кубики на сутки: LS temp = { day, skin, dice }
const tempOpen = (kind, id) => { const t = LS.get('temp', {}); return t.day === dayKey() && t[kind] === id; };
const skinOpen = (k, u = unl()) => !k[3] || (u[k[3][0]] | 0) >= k[3][1] || tempOpen('skin', k[0]);
// Всё, что открывается достижениями: кубики, темы, анимированные реакции.
// Анимированные реакции: [id, название, иконка, условие|null, эффект]
// эффект: t — тип (rain падают, rise всплывают, burst разлетаются, fire салют, drop — одна большая), p — частицы, x — крупная надпись
// реакции, где надпись — часть шутки; у сцен (радуга, гроза, ракета) и легендарок (кубок, алмаз, дракон) её нет
const TXT_OK = new Set(['love', 'yatzy', 'king', 'lol', 'clap', 'party', 'sad', 'ghost', 'newyear', 'fire', 'cup']);
const ANIM = [
  ['salute', 'Салют', '🎆', null, { t: 'fire', x: 'УРА!' }],
  ['snow', 'Снегопад', '❄️', null, { t: 'rain', p: ['❄️', '❄️', '❄️', '⛄', '☃️'], n: 34 }],
  ['fire', 'Огонь', '🔥', null, { t: 'rise', p: ['🔥', '🔥', '💥'], n: 26, x: 'ОГОНЬ!' }],
  ['lol', 'Ржака', '😂', ['friend', 1], { t: 'burst', p: ['😂', '🤣', '😹'], n: 22, x: 'АХАХАХ!' }],
  ['love', 'Сердечки', '💖', ['friend', 3], { t: 'rise', p: ['💖', '💕', '💗', '❤️', '🥰'], n: 30, x: 'ЛЮБЛЮ!', beat: '💖' }],
  ['boom', 'Бум', '💥', ['hard', 1], { t: 'drop', p: ['💥'], x: 'БУМ!', shake: 1 }],
  ['cash', 'Деньги', '💸', ['net', 1], { t: 'rain', p: ['💸', '💵', '💰', '🪙'], n: 32 }],
  ['king', 'Корона', '👑', ['net', 3], { t: 'drop', p: ['👑'], x: 'КОРОЛЬ!', sig: 'rays' }],
  ['yatzy', 'ЕЦЦЫ!', '🎲', ['net', 5], { t: 'rain', p: ['🎲'], n: 26, x: 'ЕЦЦЫ!' }],
  ['party', 'Вечеринка', '🥳', null, { t: 'burst', p: ['🎉', '🥳', '🎊', '🪩'], n: 26, x: 'ТУСА!' }],
  ['clown', 'Клоун', '🤡', ['low', 1], { t: 'drop', p: ['🤡'], x: 'КЛОУН!' }],
  ['skull', 'Мне конец', '💀', ['strk', 3], { t: 'drop', p: ['💀'], x: '' }],
  ['cup', 'Чемпион', '🏆', ['tour', 1], { t: 'scene', sc: 'cup', x: 'ЧЕМПИОН!' }],
  // новые — только в конец: по сети реакция передаётся номером
  ['newyear', 'Новый год', '🎄', null, { t: 'fire', extra: ['❄️', '❄️', '🎄', '🎁', '⭐'], n: 22, x: 'С НОВЫМ ГОДОМ!' }],
  ['sad', 'Грусть', '😢', null, { t: 'rain', p: ['😢', '😭', '💧', '💔', '🥀'], n: 28, x: 'ЭХ…' }],
  // из сундуков
  ['ghost', 'Призрак', '👻', CHK('react', 'ghost'), { t: 'burst', p: ['👻', '👻', '💨'], n: 18, x: 'БУ!' }],
  ['clap', 'Браво', '👏', CHK('react', 'clap'), { t: 'burst', p: ['👏', '👏', '🙌'], n: 24, x: 'БРАВО!' }],
  ['rocket', 'Ракета', '🚀', CHK('react', 'rocket'), { t: 'rise', p: ['🚀', '✨', '🌟', '💨'], n: 22, x: 'ПОЛЕТЕЛИ!' }],
  ['rainbow', 'Радуга', '🌈', CHK('react', 'rainbow'), { t: 'rain', p: ['✨', '🦄', '💫', '✨'], n: 20, x: 'КРАСОТА!', sig: 'arc' }],
  ['thunder', 'Гроза', '⚡', CHK('react', 'thunder'), { t: 'rain', p: ['💧', '💧', '💧', '🌧️'], n: 30, x: 'БАХ!', sig: 'bolt' }],
  ['diamond', 'Бриллианты', '💎', CHK('react', 'diamond'), { t: 'scene', sc: 'diamond', x: 'БОГАЧ!' }],
  ['dragon', 'Дракон', '🐉', CHK('react', 'dragon'), { t: 'scene', sc: 'dragon', x: 'РРРА!' }],
  ['lv25', 'Повелитель', '🎲', ['lvl', 25], { t: 'rain', p: ['🎲', '👑', '✨', '🎲'], n: 30, x: 'ПОВЕЛИТЕЛЬ!', sig: 'rays' }],
  ['nysanta', 'Дед Мороз', '🎅', ['nyd', 4], { t: 'rain', p: ['🎁', '🎅', '❄️', '🎄', '⭐'], n: 32, x: 'ХО-ХО-ХО!', sig: 'rays' }]
];
// Живые аватарки — анимированные эмодзи Google Noto (CC BY 4.0), рисуются lottie. [код, эмодзи, имя, условие]
const AVA = [['1f60e', '😎', 'Крутой', null], ['1f929', '🤩', 'Звёзды в глазах', null], ['1f602', '😂', 'Ржака', null], ['1f973', '🥳', 'Тусовщик', null],
  ['1f634', '😴', 'Соня', null], ['1f643', '🙃', 'Перевёртыш', null], ['1f607', '😇', 'Ангел', null], ['1f920', '🤠', 'Ковбой', null],
  ['1f608', '😈', 'Чертёнок', CHK('ava', '1f608')], ['1f921', '🤡', 'Клоун', CHK('ava', '1f921')], ['1f525', '🔥', 'Огонёк', CHK('ava', '1f525')], ['1f976', '🥶', 'Мороз', CHK('ava', '1f976')], ['26c4', '⛄', 'Снеговик', ['nyd', 3]],
  ['1f911', '🤑', 'Богач', CHK('ava', '1f911')], ['1f47d', '👽', 'Пришелец', CHK('ava', '1f47d')], ['1f916', '🤖', 'Робот', CHK('ava', '1f916')], ['1f47b', '👻', 'Призрак', CHK('ava', '1f47b')],
  ['1f92f', '🤯', 'Взрыв мозга', CHK('ava', '1f92f')], ['1fae0', '🫠', 'Тающий', CHK('ava', '1fae0')], ['1f48e', '💎', 'Бриллиант', CHK('ava', '1f48e')],
  ['1f60d', '😍', 'Влюблён', CHK('ava', '1f60d')], ['1f978', '🥸', 'Инкогнито', CHK('ava', '1f978')], ['1f47e', '👾', 'Пиксель', CHK('ava', '1f47e')]];
RAR.ava = { '1f608': 'r', '1f921': 'r', '1f525': 'r', '1f976': 'r', '1f911': 'e', '1f47d': 'e', '1f916': 'e', '1f47b': 'e', '1f92f': 'e', '1fae0': 'l', '1f48e': 'l', '1f60d': 'r', '1f978': 'e', '1f47e': 'e' };
// Обычные эмодзи на аватарку — бесплатно
const EMAV = ['😀', '😁', '😆', '🤣', '😊', '😉', '😍', '🥰', '😘', '😜', '🤪', '🤓', '🧐', '😏', '😤', '😡', '🥺', '😭', '😱', '🤔', '🤫', '🤭', '😬', '🥴', '🤗', '🙈',
  '🐸', '🐵', '🦁', '🐯', '🐻', '🐨', '🐷', '🐙', '🦋', '🌚', '🌝', '⭐', '🍀', '🍕', '🍩', '⚽', '🏀', '🎮', '🎸', '🚀', '👑', '💎', '🎲', '🃏'];
const EAV = 'data:image/x-emoji,', AAV = 'data:image/x-ae,'; // так аватарка-эмодзи проходит проверку базы как «картинка»
// Обводки аватарки [id, имя, условие]
const FRAMES = [['none', 'Без обводки', null], ['thin', 'Тонкая', ['games', 5]], ['gold', 'Золото', ['wins', 25]], ['neon', 'Неон', CHK('frame', 'neon')],
  ['sakura', 'Сакура', CHK('frame', 'sakura')], ['ice', 'Лёд', CHK('frame', 'ice')], ['fire', 'Пламя', CHK('frame', 'fire')], ['rainbow', 'Радуга', CHK('frame', 'rainbow')],
  ['laurel', 'Лавры', ['tour', 3]], ['cosmic', 'Космос', CHK('frame', 'cosmic')], ['crown', 'Корона', ['net', 25]], ['dragonf', 'Драконье пламя', CHK('frame', 'dragonf')], ['lv10', 'Десятка', ['lvl', 10]], ['nylights', 'Гирлянда', ['nyd', 2]]];
RAR.frame = { nylights: 'e', lv10: 'e', thin: 'c', gold: 'r', neon: 'e', sakura: 'r', ice: 'e', fire: 'e', rainbow: 'e', laurel: 'e', cosmic: 'l', crown: 'l', dragonf: 'l' };
// Питомцы: обычные, редкие, легендарные (PET_RAR). Вылупляются из яйца: вид яйца = сундук (EGG_T), время + партии + грелка
// новогодний календарь: день праздников с партией = подарок; козлик — на 7-й день. Не из яйца.
// редкость питомцев: обычные / редкие / легендарные (козлик — новогодний, легендарный)
const PET_RAR = { '1f431': 'c', '1f415': 'c', '1f425': 'c', '1f984': 'c', '1f427': 'c', '1f98a': 'r', '1f43c': 'r', '1f422': 'r', '1f435': 'r', '1f989': 'r', '1f43f': 'c', '1f98e': 'c', '1f989b': 'r', '1f40d': 'r', '1f577': 'r' };
const petRar = code => PET_RAR[code] || 'l';
RAR.pet = Object.fromEntries(PETS.map(x => [x[0], petRar(x[0])]));
const RAR_NM = { c: 'обычный', r: 'редкий', l: 'легендарный' };
// уровень питомца: растёт от засчитанных партий, где он с тобой; каждый уровень — новая фишка
const PLV = [0, 5, 15, 30, 60], PLV_PERK = ['', '⭐ радуется звёздами на ЕЦЦЫ и победе', '💫 мягкое сияние вокруг', '✨ сам рассыпает искры', '👑 золотая аура «Легенда»'];
const petXp = (code, u = unl()) => u['px_' + code] | 0;
const petLv = (code, u = unl()) => PLV.reduce((l, v, i) => petXp(code, u) >= v ? i + 1 : l, 1);
/* ---------- сезоны после Нового года: в сезон сыграй засчитанную партию в 7 разных дней — 4 сезонных предмета ---------- */
// [id, значок, название, начало [месяц, день], конец, цвет, [кубики, обводка, фон, титул]]
const SEASONS = [
  ['win', '❄️', 'Зима', [0, 15], [1, 6], '#5fb4ff', ['szfrost', 'szsnow', 'szwinter', 'szwin']],
  ['val', '💘', 'День влюблённых', [1, 7], [1, 20], '#ff4d7e', ['szheart', 'szlove', 'szlove', 'szval']],
  ['spr', '🌷', 'Весна', [2, 1], [2, 31], '#3fbf6a', ['szbloom', 'szflow', 'szgarden', 'szspr']]];
const SZ_DAYS = 7, SZ_AT = [2, 4, 6, 7], SZ_KIND = ['dice', 'frame', 'style', 'title'], SZ_KN = ['Кубики', 'Обводка', 'Фон профиля', 'Титул'];
const seasonNow = (d = new Date()) => { const v = d.getMonth() * 100 + d.getDate(); return SEASONS.find(s => v >= s[3][0] * 100 + s[3][1] && v <= s[4][0] * 100 + s[4][1]) || null; };
const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const szDates = z => `${z[3][1]} ${MON[z[3][0]]} — ${z[4][1]} ${MON[z[4][0]]}`;
DICE.push(['szfrost', 'Иней', ['sz_win', 2], '#1766c4', '#ffffff', '#ffffff', 'frost'], ['szheart', 'Валентинка', ['sz_val', 2], '#8a0a34', '#ffe0ea', '#ffffff', 'szheart'], ['szbloom', 'Цветение', ['sz_spr', 2], '#f3fff0', '#2f7a3a', '#ff7ab3', 'szbloom']);
FRAMES.push(['szsnow', 'Снежинки', ['sz_win', 4]], ['szlove', 'Сердечки', ['sz_val', 4]], ['szflow', 'Цветы', ['sz_spr', 4]]);
STYLES.push(['szwinter', 'Зимний лес', ['sz_win', 6]], ['szlove', 'Розовые облака', ['sz_val', 6]], ['szgarden', 'Цветущий сад', ['sz_spr', 6]]);
TITLES.push(['szwin', '❄️ Снежный король', ['sz_win', 7]], ['szval', '💘 Сердцеед', ['sz_val', 7]], ['szspr', '🌷 Весенний', ['sz_spr', 7]]);
Object.assign(RAR.dice, { szfrost: 'e', szheart: 'e', szbloom: 'e' }); Object.assign(RAR.frame, { szsnow: 'r', szlove: 'r', szflow: 'r' });
Object.assign(RAR.style, { szwinter: 'r', szlove: 'r', szgarden: 'r' }); Object.assign(RAR.title, { szwin: 'e', szval: 'e', szspr: 'e' });
TITLES.push(['flw', '🤝 Король компании', ['flw', 1]]); RAR.title.flw = 'e'; NEED.flw = 'Займи 1-е место в лиге друзей за неделю';
// вторая партия сундуков: обычные и редкие. Только в конец — порядок списков хранится у друзей
DICE.push(['coral', 'Коралл', CHK('dice', 'coral'), '#ff8a70', '#5c0f1c', '#8a1a2c'], ['lilac', 'Сирень', CHK('dice', 'lilac'), '#c9b4f5', '#3a1578', '#5a22a8'], ['slate', 'Грифель', CHK('dice', 'slate'), '#4c5564', '#f2f2f2', '#ffc93c'], ['melon', 'Арбуз', CHK('dice', 'melon'), '#f0445a', '#1c0a08', '#fff3dc'],
  ['walnut', 'Орех', CHK('dice', 'walnut'), '#5a2f17', '#f6ead2', '#ffc95a'], ['nero', 'Чёрный мрамор', CHK('dice', 'nero'), '#15161b', '#ffc96b', '#fff0d0'], ['lapis', 'Лазурит', CHK('dice', 'lapis'), '#16379a', '#ffd27a', '#ffd27a'], ['copper', 'Медь', CHK('dice', 'copper'), '#c9764e', '#1c0904', '#0c4a40']);
Object.assign(RAR.dice, { coral: 'c', lilac: 'c', slate: 'c', melon: 'c', walnut: 'r', nero: 'r', lapis: 'r', copper: 'r' });
[['desert', 'Пустыня', 'linear-gradient(135deg,#fbe6c8,#d99a5b)', 'r'], ['rain', 'Дождь', 'linear-gradient(135deg,#1d2a38,#e0a050)', 'r'], ['autumn', 'Осень', 'linear-gradient(135deg,#2c1a10,#e08a34)', 'r'], ['tropic', 'Тропики', 'linear-gradient(135deg,#e6fbf6,#3cbcb4)', 'r'], ['magic', 'Чудо-лес', 'linear-gradient(135deg,#081c26,#8a6bff)', 'e'], ['castle', 'Замок', 'linear-gradient(135deg,#141a44,#f0c25a)', 'l']]
  .forEach(([id, n, bg, q]) => { SKINS.push([id, n, bg, CHK('skin', id)]); RAR.skin[id] = q; });
[['balloons', 'Воздушные шары', 'r'], ['lake', 'Горное озеро', 'r'], ['library', 'Библиотека', 'r'], ['train', 'Ночной поезд', 'r'], ['islands', 'Парящие острова', 'e'], ['phoenix', 'Феникс', 'l']].forEach(([id, n, q]) => { STYLES.push([id, n, CHK('style', id)]); RAR.style[id] = q; });
[['1f60a', '😊', 'Улыбка', 'c'], ['1f914', '🤔', 'Мыслитель', 'c'], ['1f60b', '😋', 'Вкуснятина', 'c'], ['1f917', '🤗', 'Обнимашка', 'c'], ['1f9d0', '🧐', 'Знаток', 'r'], ['1f970', '🥰', 'Нежность', 'r'], ['1f649', '🙉', 'Не слышу', 'r'], ['1f340', '🍀', 'На удачу', 'r'], ['1f680', '🚀', 'Ракета', 'r'], ['1f31f', '🌟', 'Звезда', 'r']]
  .forEach(([c, e, n, q]) => { AVA.push([c, e, n, CHK('ava', c)]); RAR.ava[c] = q; });
[['bronze', 'Бронза', 'c'], ['mintf', 'Мята', 'c'], ['tape', 'Карамель', 'c'], ['steel', 'Сталь', 'r'], ['wavef', 'Волна', 'r'], ['duskf', 'Закат', 'r']].forEach(([id, n, q]) => { FRAMES.push([id, n, CHK('frame', id)]); RAR.frame[id] = q; });
[['five', '🥱 Ещё пять минут', 'c'], ['snail', '🐌 Не спеша', 'c'], ['tea', '☕ Зашёл на чай', 'c'], ['last', '🎲 Последняя партия', 'c'], ['aim', '🎯 Меткий бросок', 'r'], ['fox', '🦊 Хитрый ход', 'r'], ['calc', '🧮 Считаю в уме', 'r'], ['hot', '🌶 Горячая рука', 'r']].forEach(([id, n, q]) => { TITLES.push([id, n, CHK('title', id)]); RAR.title[id] = q; });
SEASONS.forEach(z => { NEED['sz_' + z[0]] = `${z[1]} Сезон «${z[2]}» (${szDates(z)}): дней с партией`; });
const NY_PET = '1f410', NY_DAYS = 7, eggPool = () => PETS.filter(x => x[0] !== NY_PET);
const petOf = code => PETS.find(x => x[0] === code);
const EGG_GAMES = 15, EGG_CHANCE = { w: .03, s: .08, g: .2 }, EGG_PITY = 15; // шанс яйца: чем лучше сундук, тем выше
// яйцо вылупляется по времени; каждая засчитанная партия −1 ч, грелка из рюкзака −6 ч
const EGG_H = 36e5, EGG_HOURS = 24, EGG_GAME_H = 1, EGG_WARM_H = 6;
// виды яиц: [счётчик яиц, счётчик вылупившихся, редкость питомцев, название, часов]. Чем лучше сундук, тем ценнее яйцо
const EGG_T = { w: ['egg', 'hat', 'c', 'Обычное яйцо', 12], r: ['egr', 'har', 'r', 'Редкое яйцо', 24], l: ['egl', 'hal', 'l', 'Легендарное яйцо', 36] };
const EGG_OF_CHEST = { w: 'w', s: 'r', g: 'l' };
const eggsOf = (k, u = unl()) => Math.max(0, (u[EGG_T[k][0]] | 0) - (u[EGG_T[k][1]] | 0));
// какое яйцо греется сейчас: начатое, иначе самое ценное
function eggCur(u = unl()) { const k = LS.get('eggK', null); if (EGG_T[k] && eggsOf(k, u)) return k;
  if (k === null && LS.get('eggT', 0) && eggsOf('w', u)) return 'w'; // яйцо, начатое до видов яиц, — обычное
  return ['l', 'r', 'w'].find(x => eggsOf(x, u)) || ''; }
function eggAt() {
  if (!eggs()) { if (LS.get('eggT', 0)) LS.set('eggT', 0); return 0; }
  let t = LS.get('eggT', 0); const k = eggCur();
  if (LS.get('eggK', '') !== k) LS.set('eggK', k); // начатое до видов яиц — обычное, таймер сохраняется
  if (!t) { const ep = LS.get('eggP', 0), H = ep ? EGG_HOURS : EGG_T[k][4]; t = Date.now() + Math.max(1, Math.round(H * (1 - Math.min(ep, EGG_GAMES - 1) / EGG_GAMES))) * EGG_H; LS.set('eggT', t); if (ep) LS.set('eggP', 0); } // старый прогресс партиями — в часы
  return t;
}
function eggShift(h) { const t = eggAt(); if (!t) return false; LS.set('eggT', t - h * EGG_H); eggCheck(); return true; }
const eggLeftTxt = () => { const ms = Math.max(0, eggAt() - Date.now()), m = Math.ceil(ms / 6e4); return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${Math.max(1, m)} мин`; };
const petOwn = (code, u = unl()) => (u['pet_' + code] | 0) > 0;
const eggs = (u = unl()) => eggsOf('w', u) + eggsOf('r', u) + eggsOf('l', u);
const avaOpen = (a, u) => condOpen(a[3], u), frameOpen = (f, u) => condOpen(f[2], u);
const myFrame = () => { const f = FRAMES.find(x => x[0] === cfg.frame); return f && frameOpen(f) && f[0] !== 'none' ? f[0] : ''; };
const myPet = () => cfg.pet && petOwn(cfg.pet) ? cfg.pet : '';
const REWARDS = () => DICE.filter(d => d[2]).map(d => ({ kind: 'dice', id: d[0], name: d[1], c: d[2], label: 'Цвет кубиков' }))
  .concat(SKINS.filter(k => k[3]).map(k => ({ kind: 'skin', id: k[0], name: k[1], c: k[3], label: 'Тема' })))
  .concat(ANIM.filter(a => a[3]).map(a => ({ kind: 'react', id: a[0], name: a[1], c: a[3], label: 'Анимация' })))
  .concat(STYLES.filter(a => a[2]).map(a => ({ kind: 'style', id: a[0], name: a[1], c: a[2], label: 'Оформление профиля' })))
  .concat(TITLES.filter(a => a[2]).map(a => ({ kind: 'title', id: a[0], name: a[1], c: a[2], label: 'Титул' })))
  .concat(FRAMES.filter(a => a[2]).map(a => ({ kind: 'frame', id: a[0], name: a[1], c: a[2], label: 'Обводка аватарки' })))
  .concat(AVA.filter(a => a[3]).map(a => ({ kind: 'ava', id: a[0], name: a[1] + ' ' + a[2], c: a[3], label: 'Живая аватарка' })));
const condOpen = (c, u = unl()) => !c || (u[c[0]] | 0) >= c[1];
REWARDS().forEach(x => { if (x.c[0].startsWith('c_')) NEED[x.c[0]] = '🎁 Выпадает из сундука'; });
// награды партии — сеткой плиток с редкостью, а не стопкой одинаковых карточек
function giftGrid(gs) {
  if (!gs || !gs.length) return '';
  const u = unl(), L = gs.map(g => COLL.item(g.kind, g.id, u)).filter(Boolean);
  return `<div class="ggl">${gs.length > 1 ? 'Новое в коллекции: ' + gs.length : 'Новое в коллекции'}</div><div class="cg mix ggrid${L.length < 3 ? ' n' + L.length : ''}">${L.map((x, i) => COLL.card(Object.assign(x, { fresh: false }), { plain: 1 }).replace('<button ', `<button style="--d:${i * .12}s" `)).join('')}</div>`;
}
const opened = u => REWARDS().filter(x => (u[x.c[0]] | 0) >= x.c[1]).map(x => x.kind + ':' + x.id);
// Засчитать прогресс: add — прибавить, set — поставить не меньше. Возвращает только что открытое.
function gain(kind, { add = 0, set = null } = {}) { return gainAll({ [kind]: set != null ? { set } : { add } }); }
// Сразу несколько счётчиков: { kind: { add } | { set } }
function gainAll(ch) {
  const before = new Set(opened(unl())), o = unlOwn();
  Object.entries(ch).forEach(([kind, { add = 0, set = null }]) => { o[kind] = set != null ? Math.max(o[kind] | 0, set) : (o[kind] | 0) + add; });
  LS.set('unlock', o); const u = unl(), nw = REWARDS().filter(x => !before.has(x.kind + ':' + x.id) && (u[x.c[0]] | 0) >= x.c[1]);
  // когда получен — для меток «новое» и порядка «сначала новые»
  const nk = nw.map(x => x.kind + ':' + x.id).concat(Object.keys(ch).filter(k => k.startsWith('pet_')).map(k => 'pet:' + k.slice(4)));
  if (nk.length) { const g = LS.get('itm', {}), t = Date.now(); nk.forEach((k, i) => { if (!g[k]) g[k] = [t + i, 0]; }); LS.set('itm', g); }
  return nw;
}
const isOpen = (d, u = unl()) => !d[2] || (u[d[2][0]] | 0) >= d[2][1] || tempOpen('dice', d[0]);
function applyDice() {
  let d = DICE.find(x => x[0] === cfg.dice);
  if (!d || !isOpen(d)) d = DICE[0];
  const st = document.documentElement.style;
  if (d[3]) { st.setProperty('--die', d[3]); st.setProperty('--pip', d[4]); st.setProperty('--pip1', d[5]); }
  else ['--die', '--pip', '--pip1'].forEach(k => st.removeProperty(k));
  const ds = document.documentElement.dataset;
  if (d[6]) ds.dfx = d[6]; else delete ds.dfx;
  if (DANIM[d[0]]) ds.dan = DANIM[d[0]]; else delete ds.dan;
  ds.drar = rarOf('dice', d[0]);
  ds.did = d[0]; diceTone(); diceTex(d[0]);
}
// Кубики — готовые картинки (tools/dice: просчитаны трассировкой света). Пока файл едет, видны простые цветные
const diceUrl = f => mv('ae/dice/' + f + '.webp'), DANIM = { cyber: 'led', matrix: 'led', toxic: 'glow', lava: 'glow', ember: 'glow', cosmos: 'hole', galaxy: 'hole', szfrost: 'cold', party: 'led', diamond: 'gem', legend: 'gem', lv15: 'gem', prism: 'gem', rosegold: 'gem', szheart: 'gem', obsidian: 'glow', ruby: 'gem', nyball: 'gem' };
function diceTex(id) {
  const el = document.documentElement; if (!DTEX.includes(id)) { delete el.dataset.tex; return; } if (el.dataset.tex === id) return;
  const im = new Image(), u = diceUrl(id); im.src = u; (im.decode ? im.decode() : new Promise((a, b) => { im.onload = a; im.onerror = b; })).then(() => { if (el.dataset.did !== id) return; diceTex.im = im; el.style.setProperty('--dtex', `url("${u}")`); el.dataset.tex = id; }, () => { if (el.dataset.did === id) delete el.dataset.tex; });
}
document.documentElement.classList.add('nodall'); loadImg(diceUrl('all')).then(() => { document.documentElement.style.setProperty('--dall', `url("${diceUrl('all')}")`); document.documentElement.classList.remove('nodall'); }, () => {});
// объёмное превью кубика: мелкое — с общего листа, крупное (сундук) — своим файлом
const dicePrev = (id, big) => { const n = DTEX.indexOf(id); return n < 0 ? '' : big ? pic('d3', diceUrl(id + '-b')) : `<i class="d3" style="background-position:${n % 6 * 20}% ${Math.floor(n / 6) * 100 / Math.max(1, Math.ceil(DTEX.length / 6) - 1)}%"></i>`; };
// Тёмный кубик или светлый — от этого зависит блик и тень на гранях (классический берёт цвета темы)
function diceTone() {
  const c = getComputedStyle(document.documentElement).getPropertyValue('--die').trim(), m = /^#?([0-9a-f]{6})$/i.exec(c);
  const n = m ? parseInt(m[1], 16) : 0xffffff, l = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
  document.documentElement.dataset.dtone = l < .45 ? 'dark' : 'light';
}
function pickDice(id) {
  const d = DICE.find(x => x[0] === id); if (!d) return;
  if (!isOpen(d)) { ui('locked'); COLL.openItem('dice', id); return; }
  cfg.dice = id; LS.set('cfg', cfg); applyDice(); renderSettings(); ui('select');
}
// Сцены: рисованный живой фон темы (за всем экраном) и шапки профиля. Маленькие превью — ae/bg/*-s.webp (в CSS)
const scUrl = f => mv('ae/bg/' + f + '.webp'), SCN = {};
for (const k in SCENES) if (!k.startsWith('fr-') && mv('ae/bg/' + k + '.webp').indexOf('?') < 0) delete SCENES[k]; // нет картинки — остаётся обычный фон
/* Лестница редкости: обычная — только цвета; редкая — картинка и материал на панелях; эпическая — объёмная сцена, рельеф, осадок; легендарная — ещё влёт камеры и живой материал кнопок */
const tierOf = (kind, id) => { const r = rarOf(kind, id); return r === 'c' && kind === 'style' && !SCENES['st-' + id] ? 'c' : r; };
const has = f => mv(f) !== f, depOf = key => has(`ae/bg/${key}-d.webp`) ? mv(`ae/bg/${key}-d.webp`) : '';
SKINS.forEach(k => { if (rarOf('skin', k[0]) !== 'c' && has('ae/em/' + k[0] + '.webp')) k[2] = `url(${mv('ae/em/' + k[0] + '.webp')}) center/cover`; }); // у темы своя эмблема, а не снимок экрана
document.head.append(Object.assign(document.createElement('style'), { textContent: ['cosmic', 'crown', 'dragonf', 'ice', 'fire', 'laurel', 'nylights', 'szlove', 'szflow', 'szsnow', 'bronze', 'mintf', 'tape', 'steel', 'wavef', 'duskf', 'gold', 'neon', 'sakura', 'rainbow', 'lv10'].map(f => `.avfr[data-fr=${f}]{--fi:url("${mv('ae/fr/' + f + '.webp')}")}`).join('') }));
document.head.append(Object.assign(document.createElement('style'), { textContent: STYLES.concat([['szwinter'], ['szgarden']]).filter(x => SCENES['st-' + x[0]] && rarOf('style', x[0]) !== 'c').map(x => `.phero.phero[data-ps=${x[0]}]{background:url("${mv('ae/bg/st-' + x[0] + '-s.webp')}") center/cover;animation:none;box-shadow:none}`).join('') }));
function heroScene(k, host, id) {
  const key = 'st-' + id, o = SCN[k]; if (o && o.id === key && o.el.isConnected) return; if (o) { o.dispose(); delete SCN[k]; }
  const tr = tierOf('style', id), on = !!SCENES[key] && tr !== 'c', sh = host.closest('.sheet'), tn = on && TONE[id];
  host.classList.toggle('scene', on); host.dataset.pt = on ? tr : 'c'; if (on) SCN[k] = new Scene(host, key, scUrl, { tier: tr, dep: tr === 'e' || tr === 'l' ? depOf(key) : '', fly: tr === 'l' });
  // окно профиля перекрашивается под свой фон: панели, подписи, кнопки
  if (sh) { sh.dataset.pt = on ? tr : ''; for (const v of ['bg', 'panel', 'line', 'ink', 'mute', 'acc', 'on-acc', 'good', 'pimg']) { if (tn) sh.style.setProperty('--' + v, v === 'pimg' ? `url("${new URL(mv('ae/bg/' + key + '-s.webp'), document.baseURI)}")` : v === 'good' ? '#8fe0ae' : tn[v]); else sh.style.removeProperty('--' + v); } }
}
// записал очки — из клетки летят кусочки материала темы
// живой фон рисуем только на главной; в партии, под окнами и сразу после касания он замирает — кнопки отвечают без задержки
let tapT = 0; addEventListener('pointerdown', () => { tapT = Date.now(); }, { passive: true, capture: true });
/* Двойной тап по кнопке, которая сменила экран («Готово», ✕, «Играть»): второе касание не должно сработать на том, что оказалось под пальцем.
   Помним экран на момент прошлого тапа; если он сменился, а новый тап — в то же место и сразу, гасим его. */
const scrNow = () => { const o = document.querySelectorAll('.ov.show'); return o.length ? [...o].map(x => x.id).join() : $('#game').offsetParent || $('#game').getClientRects().length ? 'game' : 'home'; };
const tapWas = { t: -1e4, x: 0, y: 0, s: '' };
const ghostTap = e => e.timeStamp - tapWas.t < 500 && Math.hypot(e.clientX - tapWas.x, e.clientY - tapWas.y) < 48 && scrNow() !== tapWas.s;
addEventListener('click', e => {
  if (!e.isTrusted || !(e.clientX || e.clientY) || e.target.closest && e.target.closest('.haps')) return; // клавиатура, программные клики и сам переключатель отдачи
  if (ghostTap(e)) { e.stopImmediatePropagation(); e.preventDefault(); return; }
  tapWas.t = e.timeStamp; tapWas.x = e.clientX; tapWas.y = e.clientY; tapWas.s = scrNow();
}, true);
function skinScene(s) {
  setKit(s); decor(s, mv);
  const key = 'th-' + s, o = SCN.bg; if (o && o.id === key) return; if (o) { o.dispose(); delete SCN.bg; } const de = document.documentElement;
  const tr = rarOf('skin', s); de.dataset.rar = tr; if (DECOR[s] && has(`ae/mt/${s}.webp`)) { de.style.setProperty('--mt', `url("${new URL(mv(`ae/mt/${s}.webp`), document.baseURI)}")`); } else de.style.removeProperty('--mt');
  if (!SCENES[key] || tr === 'c') { delete de.dataset.scn; return; } de.dataset.scn = s; if (tr === 'l' && !matchMedia('(prefers-reduced-motion:reduce)').matches) { de.classList.add('lgin'); clearTimeout(skinScene.t); skinScene.t = setTimeout(() => de.classList.remove('lgin'), 1500); } de.style.setProperty('--scn', `url("${new URL(scUrl(key), document.baseURI)}")`);
  let h = $('#scnBg'); if (!h) { h = document.createElement('div'); h.id = 'scnBg'; document.body.prepend(h); }
  SCN.bg = new Scene(h, key, scUrl, { tier: tr, land: () => ['#modeSeg', '.pzgo', '#localGo', '#addP', '#lbChip'].map(q => $('#setup').querySelector(q)).filter(e => e && e.offsetParent), busy: () => Date.now() - tapT < 450 || $('#game').style.display === 'block' || !!document.querySelector('.ov.show') });
}
addEventListener('scroll', () => document.documentElement.classList.toggle('sk', scrollY > 6), { passive: true });
function applySkin() {
  let s = cfg.skin; const k = SKINS.find(x => x[0] === s); if (!k || !skinOpen(k)) s = 'auto';
  if (s === 'auto') s = matchMedia('(prefers-color-scheme:light)').matches ? 'day' : 'graphite';
  if (s === 'graphite') delete document.documentElement.dataset.skin; else document.documentElement.dataset.skin = s;
  skinScene(s);
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#111317';
  if (nyReady) applyNY(); // тема «Новый год» включает гирлянду и снег
  diceTone();
}
let ac;
// Звук: заново поднимаем контекст после звонка/сворачивания (на iPhone состояние «interrupted», не «suspended»)
const ctx = () => {
  if (!ac || ac.state === 'closed') ac = new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state !== 'running') { const p = ac.resume(); p && p.catch && p.catch(() => {}); } // suspended / interrupted (звонок, сворачивание)
  return ac;
};
// На iPhone: звук даже при беззвучном переключателе (по желанию, в настройках)
const hasSession = 'audioSession' in navigator;
const applySession = () => { try { if (hasSession) navigator.audioSession.type = 'auto'; } catch (e) {} };
applySession();
// Весь звук идёт через общий регулятор (громкость из настроек) и мягкий ограничитель — ничего не «орёт»
// Громкость 0–100 (ползунок). Ограничитель стоит ДО регулятора — иначе он «съедает» разницу между тихо и громко
if ((cfg.vol | 0) <= 3) cfg.vol = [60, 25, 60, 100][cfg.vol | 0]; // старые значения 1/2/3 → проценты
const volGain = () => { const v = Math.max(0, Math.min(100, +cfg.vol || 0)) / 100; return v * v * 1.4; }; // на слух: квадрат
let outA = null, outC = null, outG = null;
function out(a) {
  if (outA !== a) { outA = a; outG = a.createGain(); outC = a.createDynamicsCompressor(); outC.threshold.value = -10; outC.knee.value = 6; outC.ratio.value = 8; outC.attack.value = .003; outC.release.value = .2; outC.connect(outG).connect(a.destination); }
  outG.gain.value = volGain(); return outC;
}
function tone(f, t, dur, type = 'sine', vol = .15) { if (!cfg.sound) return; try { const a = ctx(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + dur); o.connect(g).connect(out(a)); o.start(a.currentTime + t); o.stop(a.currentTime + t + dur + .02); } catch (e) {} }
/* ---------- наборы звуков интерфейса (навигация и выбор); бросок кубиков не трогаем ---------- */
function blip(f, t, dur, vol, type = 'sine', f2) { // тон, можно со скольжением частоты f → f2
  if (!cfg.sound) return; try { const a = ctx(), at = a.currentTime + t, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur * .7);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .003); g.gain.exponentialRampToValueAtTime(.0004, at + dur); o.connect(g).connect(out(a)); o.start(at); o.stop(at + dur + .02); } catch (e) {}
}
function noise(t, dur, vol, type, freq, q = 1) { // короткий шумовой щелчок через фильтр
  if (!cfg.sound) return; try { const a = ctx(), at = a.currentTime + t, n = Math.max(1, a.sampleRate * dur | 0), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const sr = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; sr.buffer = b; sr.connect(f).connect(g).connect(out(a)); sr.start(at); } catch (e) {}
}
// звуки интерфейса — свой звук у каждого смыслового действия (uisnd.js); обычные кнопки — только отдача
const UI = makeUiSound({ ctx, out, on: () => cfg.sound });

const ui = (k, arg) => UI.play(k, arg);
// трещотка колеса удачи: щелчок язычка о штырёк
function wheelTick(t, k) { noise(t, .018, .8 * k, 'bandpass', 2100, 2.5); blip(1250, t, .035, .05 * k, 'triangle'); }
// «Деревянная» нота как у маримбы: чистый тон + быстро гаснущий обертон, мягкая атака — без писка
function mallet(f, t = 0, vol = .1, dur = .3) {
  if (!cfg.sound) return;
  try {
    const a = ctx(), o = out(a), at = a.currentTime + t;
    [[1, vol, dur], [3.98, vol * .28, dur * .22], [9.2, vol * .06, dur * .08]].forEach(([m, v, d]) => {
      const os = a.createOscillator(), g = a.createGain(); os.type = 'sine'; os.frequency.value = f * m;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .004); g.gain.exponentialRampToValueAtTime(.0005, at + d);
      os.connect(g).connect(o); os.start(at); os.stop(at + d + .03);
    });
  } catch (e) {}
}
// мягкий «тук»: короткий шум через фильтр, без писка генератора
function knock(t, vol, freq) { if (!cfg.sound) return; try { const a = ctx(), len = .045, b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(out(a)); s.start(a.currentTime + t); } catch (e) {} }
function clack(t, vol) { try { const a = ctx(), len = .035, b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 2200; f.Q.value = 2.5; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(out(a)); s.start(a.currentTime + t); } catch (e) {} }
function rattle(m = 1) { if (!cfg.sound) return; for (let k = 0; k < 8; k++)clack(k * .05 + Math.random() * .03, .4 * m * (1 - k / 10));[.6, .72, .8].forEach((t, i) => clack(t, (.36 - i * .09) * m)); }
// Звук разблокируется первым касанием — тогда ЕЦЦЫ соперника или бота тоже слышно
// Первое касание «разблокирует» звук и подгружает мемы — после этого слышно и чужие реакции
// iOS считает «жестом» только touchend/click/keydown, поэтому будим звук на всех касаниях.
// После сворачивания iOS иногда оставляет «немой» контекст — тогда пересоздаём его при возвращении.
let unlocked = false, hiddenAt = 0;
function wakeAudio() {
  if (!cfg.sound) return;
  try {
    const a = ctx();
    if (!unlocked || a.state !== 'running') { const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(0); }
    if (!unlocked) unlocked = true;
  } catch (e) {}
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, wakeAudio, { passive: true, capture: true }));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (ac && hiddenAt && Date.now() - hiddenAt > 1500) { try { ac.close(); } catch (e) {} ac = null; unlocked = false; } // свежий контекст на следующее касание
  else if (ac && cfg.sound) { const p = ac.resume(); p && p.catch && p.catch(() => {}); }
  hiddenAt = 0;
});
addEventListener('pageshow', e => { if (e.persisted && ac) { try { ac.close(); } catch (e2) {} ac = null; unlocked = false; } });
// Вибрация: Android — navigator.vibrate; iPhone (Safari его не умеет) — системный «тик» через переключатель (iOS 18+)
const vib = p => {
  if (!cfg.vibro) return;
  try {
    if (navigator.vibrate) { navigator.vibrate(p); return; }
    // iPhone: отдачу даёт только настоящее касание переключателя — это делают ярлыки из hap.js
  } catch (e) {}
};
const sfx = {
  tick: () => { if (Date.now() - (sfx.navT || 0) < 60) return; sfx.navT = Date.now(); vib(8); }, // кнопки и меню: без звука, лёгкий тактильный «тык» как у клавиатуры
  sw: on => { sfx.navT = Date.now(); ui('toggle', on); vib(8); }, // переключатели // кнопки и меню — короткая тихая «деревяшка»
  hold: on => { sfx.navT = Date.now(); mallet(on === false ? 659 : 784, 0, .11, .3); vib(10); }, // оставил — нота выше, вернул — ниже (как на основе)
  pick: () => { sfx.navT = Date.now(); mallet(988, 0, .07, .2); vib(8); }, // выбрал клетку
  write: () => { mallet(784, 0, .1, .35); mallet(1175, .07, .08, .45); vib(20); }, zero: () => { mallet(392, 0, .11, .4); mallet(330, .1, .09, .5); vib([30, 40, 30]); },
  yatzy: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => mallet(f, i * .09, .14, .6)); vib([60, 40, 60, 40, 160]); },
  win: () => { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => mallet(f, i * .12, .13, .6)); vib([100, 60, 100, 60, 300]); },
  pop: () => { mallet(880, 0, .08, .25); mallet(1319, .07, .06, .3); vib(15); },
};
// Звуковые реакции — настоящие записи из sounds/ (порядок не менять: по сети уходит номер)
const SND = [
  ['😆', 'Ха-ха', 'r-laugh'], ['🎺', 'Фанфары', 'r-fanfare'], ['👎', 'Бу-у', 'r-boo'], ['🥁', 'Барабаны', 'r-drums'],
  ['🎷', 'Тромбон', 'r-trombone'], ['👏', 'Аплодисменты', 'r-applause'], ['📯', 'Гудок', 'r-horn'], ['🦗', 'Сверчки', 'r-crickets'],
  ['😮', 'Вау!', 'r-wow'], ['⏰', 'Тик-так', 'r-tick'], ['🔔', 'Динь!', 'r-ding'], ['❌', 'Мимо', 'r-wrong'],
];
const playSnd = i => { if (SND[i]) playFile(SND[i][2]); };
// Мем-реакции: оригинальные записи из sounds/, играют через Web Audio (как и остальные звуки)
const MEME = [
  ['😱', 'Омагад', 'omagad'],
  ['👌', 'Мм, найс', 'nice'],
  ['😳', 'Оу май', 'ohmy'],
  ['🐱', 'Мяу', 'meow'],
  ['🤣', 'Вот это прикол', 'prikol'],
  ['🤷', 'А мне пофиг', 'pofig'],
  ['😎', 'EZ', 'ez'],
  ['👍', 'Very nice!', 'borat'],
  ['🫠', 'Это фиаско, братан', 'fiasko'],
];
// Все записи (мемы, звуки, анимации) играют через Web Audio: так их слышно и без жеста, если звук уже разбужен
const bufs = {};
function loadFile(f) {
  if (!bufs[f]) bufs[f] = fetch('sounds/' + f + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => new Promise((ok, no) => ctx().decodeAudioData(b, ok, no)))
    .catch(e => { delete bufs[f]; throw e; });
  return bufs[f];
}
const loadMeme = i => loadFile(MEME[i][2]);
let curSrc = null;
const SRCS = [];
function playFile(f, vol = .8) {
  if (!cfg.sound || !f) return;
  const a = ctx();
  const now = Date.now(); if (playFile.last === f && now - playFile.at < 700) return; // один и тот же звук не чаще раза в 0,7 с
  playFile.last = f; playFile.at = now;
  loadFile(f).then(buf => {
    // звуки не обрывают друг друга (фанфары ачивки, реакции); одновременно — не больше трёх, лишний самый старый гасим плавно
    const s = a.state === 'closed' ? null : a.createBufferSource(); if (!s) return;
    const g = a.createGain(); g.gain.value = vol; s.buffer = buf; s.connect(g).connect(out(a)); s.start(); curSrc = s;
    SRCS.push([s, g]); s.onended = () => { const k = SRCS.findIndex(x => x[0] === s); if (k >= 0) SRCS.splice(k, 1); };
    if (SRCS.length > 3) { const [o, og] = SRCS.shift(); try { og.gain.setTargetAtTime(0, a.currentTime, .08); o.stop(a.currentTime + .4); } catch (e) {} }
  }).catch(e => console.warn('sound', f, e));
}
const playMeme = i => { if (MEME[i]) playFile(MEME[i][2]); };
// звук реакции по точному времени аудио-часов: возвращает часы «секунды от начала звука» с учётом задержки вывода
function playAt(buf, vol = .85) {
  const a = ctx(); if (a.state === 'closed') return null;
  const t0 = a.currentTime + .06, lat = Math.min(.2, (a.outputLatency || 0) + (a.baseLatency || 0));
  const s = a.createBufferSource(), g = a.createGain(); g.gain.value = vol; s.buffer = buf; s.connect(g).connect(out(a)); s.start(t0);
  SRCS.push([s, g]); s.onended = () => { const k = SRCS.findIndex(x => x[0] === s); if (k >= 0) SRCS.splice(k, 1); };
  if (SRCS.length > 3) { const [o, og] = SRCS.shift(); try { og.gain.setTargetAtTime(0, a.currentTime, .08); o.stop(a.currentTime + .4); } catch (e) {} }
  return () => a.currentTime - t0 - lat;
}
// Звуки реакций и мемы грузим, только когда начинается партия (а не при запуске) — первый запуск быстрее
let preloaded = false;
// по одному, а не все сразу — чтобы не забивать сеть и процессор
async function preloadSounds() { if (preloaded) return; preloaded = true; for (const f of [...ANIM.map(a => 'a-' + a[0]), ...SND.map(x => x[2]), ...MEME.map(x => x[2])]) await loadFile(f).catch(() => {}); }
const ERR_RX = /^(Не |Нужна|Нужно|Нельзя|Неверн|Слишком|Подожди)|не отправил|проверь интернет|занят|не получилось|🔒/i;
function toast(t) { if (ERR_RX.test(t)) ui('error'); const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2300); }

/* ---------- hero ---------- */
let heroTimer;
// Пасхалки: 10 тапов по логотипу — буквы разлетаются; имя создателя — корона
const isBoss = n => /^santix$/i.test(String(n || '').trim());
const crown = n => isBoss(n) ? '👑 ' : '';
let logoTaps = [];
// под часами/строкой состояния: когда страницу прокрутили, кладём сплошную полосу — текст не уезжает под размытие iOS
addEventListener('scroll', () => document.documentElement.classList.toggle('scrolled', scrollY > 4), { passive: true });
document.addEventListener('click', e => {
  const l = e.target.closest('#setup .title .logo'); if (!l) return;
  if (e.target.closest('.hat')) { santa(); return; }
  const now = Date.now(); logoTaps = now - (logoTaps.at || 0) < 5000 ? logoTaps.concat(now) : [now]; logoTaps.at = now; sfx.tick();
  if (logoTaps.length < 10) { l.classList.remove('poke'); void l.offsetWidth; l.classList.add('poke'); return; }
  logoTaps = []; l.classList.add('boom');
  playAnim(ANIM.findIndex(a => a[0] === 'yatzy')); setTimeout(() => secret('egg', true), 3000);
  setTimeout(() => l.classList.remove('boom'), 2600);
});
// подсказка «Нажми на кубики» уходит, когда её поняли
if (LS.get('tapd', 0)) document.body.classList.add('tapd');
document.addEventListener('click', e => { if (e.isTrusted && e.target.closest('.hero .bob') && !LS.get('tapd', 0)) { LS.set('tapd', 1); document.body.classList.add('tapd'); } });
// Новогодняя пасхалка: тап по шапке на логотипе или по отсчёту — над экраном пролетает Санта на санях, «Хо-хо-хо!» и бубенцы
function santa() {
  if (document.querySelector('.santa')) return;
  const el = document.createElement('div'); el.className = 'santa'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<span class="sl"><i>🦌</i><i>🦌</i><i class="sh">🛷<b>🎅</b></i></span><em>Хо-хо-хо!</em>`;
  for (let i = 0; i < 14; i++) el.insertAdjacentHTML('beforeend', `<u style="--d:${(i * .12).toFixed(2)}s;--y:${(Math.random() * 30 - 15).toFixed(0)}px">${['✨', '❄️', '⭐'][i % 3]}</u>`);
  document.body.appendChild(el);
  playFile('a-santa', .7); vib([40, 60, 40, 60, 40]);
  setTimeout(() => secret('santa'), 4800); // ачивку показываем, когда Санта улетел
  setTimeout(() => el.remove(), 5200);
}
// Санта — по шапке на логотипе; плашка с отсчётом теперь включает/выключает праздничное оформление
/* ---------- Новогоднее оформление (как в ЕНТ): гирлянда, шапка на логотипе, снег, отсчёт до Нового года ---------- */
// Сезон: с 10 декабря по 14 января. Выключается в настройках.
const nySeason = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 10) || (d.getMonth() === 0 && d.getDate() <= 14);
const nyOn = () => (nySeason() && cfg.ny !== false) || cfg.skin === 'xmas'; // тема «Новый год» — оформление круглый год
const GARLAND = `<svg class="garland" viewBox="0 0 360 26" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4 Q45 22 90 6 Q135 22 180 6 Q225 22 270 6 Q315 22 360 4" stroke="#0e1a3a" stroke-width="2" fill="none" opacity=".6"/>${[['#ff4d6d', 12, 9], ['#ffd34d', 36, 15], ['#4dc3ff', 62, 15], ['#2fbf71', 102, 9], ['#ff4d6d', 126, 15], ['#b388ff', 152, 15], ['#ffd34d', 192, 9], ['#4dc3ff', 216, 15], ['#ff4d6d', 242, 15], ['#2fbf71', 282, 9], ['#ffd34d', 306, 15], ['#b388ff', 332, 15]].map((l, i) => `<ellipse class="${i % 2 ? 'bl' : 'bl2'}" cx="${l[1]}" cy="${l[2] + 4}" rx="4" ry="5.5" fill="${l[0]}"/>`).join('')}</svg>`;
const HAT = `<svg class="hat" viewBox="0 0 60 44" aria-hidden="true"><path d="M8 34 C10 14 26 2 44 6 C52 8 56 16 54 24 L46 20 C44 26 38 32 30 34 Z" fill="#e63946"/><rect x="2" y="30" width="40" height="11" rx="5.5" fill="#fff"/><circle cx="53" cy="26" r="6" fill="#fff"/></svg>`;
function nyPill() {
  const now = new Date(), y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear(), ny = new Date(y, 0, 1);
  if (now < ny) { const d = Math.ceil((ny - now) / 864e5); return `🎄 до ${y}: ${d} ${plural(d, 'день', 'дня', 'дней')}`; }
  return `🎉 С Новым ${y}!`;
}
let snowRaf = null;
function stopSnow() { const c = document.getElementById('snow'); if (c) c.remove(); cancelAnimationFrame(snowRaf); snowRaf = null; }
function startSnow() {
  if (!nyOn() || matchMedia('(prefers-reduced-motion: reduce)').matches || $('#setup').style.display === 'none') { stopSnow(); return; }
  if (document.getElementById('snow')) return;
  const c = document.createElement('canvas'); c.id = 'snow'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
  const x = c.getContext('2d'), dpr = 1; let W, H; // снежинки — мягкие точки, ретина не нужна: в 4 раза меньше пикселей на кадр
  const size = () => { W = c.width = innerWidth * dpr; H = c.height = Math.round(innerHeight * .44) * dpr; c.style.width = innerWidth + 'px'; };
  size(); addEventListener('resize', size);
  const F = Array.from({ length: Math.min(34, Math.round(innerWidth / 14)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 2.2 + .8) * dpr, s: (Math.random() * .6 + .3) * dpr, w: Math.random() * 6.28 }));
  let odd = 0; (function f() { if (!document.getElementById('snow')) return; if ((odd ^= 1) && !document.hidden && !document.documentElement.classList.contains('lock')) { x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.85)'; for (const p of F) { p.y += p.s * 2; p.w += .02; p.x += Math.sin(p.w) * .8 * dpr; if (p.y > H) { p.y = -5; p.x = Math.random() * W; } x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.28); x.fill(); } } snowRaf = requestAnimationFrame(f); })();
}
var nyReady = false; // var: applySkin может сработать раньше этой строки
function applyNY() {
  nyReady = true;
  const on = nyOn(); document.body.classList.toggle('ny', on);
  const hero = document.querySelector('#setup .hero'), logo = document.querySelector('#setup .title .logo'), by = document.querySelector('#setup .title .by');
  hero.querySelectorAll('.garland').forEach(e => e.remove()); logo.querySelectorAll('.hat').forEach(e => e.remove()); document.querySelectorAll('#nyPill').forEach(e => e.remove());
  if (on) { hero.insertAdjacentHTML('afterbegin', GARLAND); logo.insertAdjacentHTML('afterbegin', HAT); }
  // в сезон — плашка-кнопка: нажал — оформление выкл/вкл (вместо переключателя в настройках)
  { const z = seasonNow(); if (z && !nySeason()) { const n = Math.min(SZ_DAYS, unl()['sz_' + z[0]] | 0); by.insertAdjacentHTML('afterend', `<button type="button" class="nypill szpill" id="nyPill" data-act="szOpen" style="--sz:${z[5]}">${z[1]} ${z[2]}: ${n >= SZ_DAYS ? 'всё собрано ✓' : `день ${n} из ${SZ_DAYS}`}</button>`); } }
  if (nySeason()) by.insertAdjacentHTML('afterend', `<button type="button" class="nypill${on ? '' : ' off'}" id="nyPill" data-act="nyTg">${on ? nyPill() : '🎄 Включить праздник'}</button>`);
  startSnow();
}
function openSeason() {
  const z = seasonNow(); if (!z) return; const u = unl(), n = u['sz_' + z[0]] | 0, today = LS.get('szDay', '') === dayKey();
  $('#szBody').innerHTML = `<div class="szh" style="--sz:${z[5]}"><i>${z[1]}</i><b>Сезон «${esc(z[2])}»</b><small>${szDates(z)} · сыграй засчитанную партию в ${SZ_DAYS} разных дней</small></div>
    <div class="szd">${Array.from({ length: SZ_DAYS }, (_, i) => `<b class="${i < n ? 'ok' : ''}${SZ_AT.includes(i + 1) ? ' g' : ''}">${i < n ? '✓' : SZ_AT.includes(i + 1) ? '🎁' : i + 1}</b>`).join('')}</div>
    <p class="note" style="margin:4px 0 10px">${n >= SZ_DAYS ? 'Ты собрал весь сезон! Предметы остаются навсегда.' : today ? '✅ Сегодня день засчитан — приходи завтра' : '🎲 Сыграй сегодня — и день засчитается'}</p>
    <ul class="lroad">${z[6].map((id, i) => { const ok = n >= SZ_AT[i], nm = (SZ_KIND[i] === 'dice' ? DICE : SZ_KIND[i] === 'frame' ? FRAMES : SZ_KIND[i] === 'style' ? STYLES : TITLES).find(x => x[0] === id);
      return `<li class="lr ${ok ? 'ok' : 'lock'}"><span class="szpv">${itemPrev(SZ_KIND[i], id)}</span><span><b>${SZ_KN[i]} «${esc(nm ? nm[1] : id)}»</b><small>${ok ? '✅ Твоё — надевай в Коллекции' : `🔒 день ${SZ_AT[i]} из ${SZ_DAYS}`}</small></span></li>`; }).join('')}</ul>
    <p class="note" style="margin-top:10px">Сезоны идут весь год: ❄️ Зима, 💘 День влюблённых, 🌷 Весна. Не успел — предметы вернутся через год.</p>`;
  aeHydrate($('#szBody')); $('#szOv').classList.add('show');
}
function hero() {
  const st = $('#stage'); st.innerHTML = [0, 1, 2, 3, 4].map(() => `<div class="bob">${cubeHTML()}</div>`).join('');
  const cws = [...st.querySelectorAll('.cw')];
  cws.forEach((c, i) => setCube(c, [6, 5, 1, 4, 3][i], false));
  let busyT = 0;
  const roll = (user) => {
    if (!user && lockY !== null) return false; // под открытым окном сами не прыгают
    if (Date.now() < busyT) return false; // пока кубики не упали — новый бросок не начинаем
    busyT = Date.now() + (user ? 4 * 40 : 4 * 160) + 1000;
    const v = cws.map(() => 1 + Math.floor(Math.random() * 6));
    const ny = document.body.classList.contains('ny') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    cws.forEach((c, i) => setTimeout(() => { setCube(c, v[i], true); if (ny) { const b = c.closest('.bob'); b.classList.remove('drop'); void b.offsetWidth; b.classList.add('drop'); } }, user ? i * 40 : i * 160)); if (user) { rattle(); vib([15, 30, 15]); }
    else if (ac && ac.state === 'running' && !document.hidden && $('#setup').style.display !== 'none' && !document.querySelector('.ov.show')) rattle(.3); // сами прыгают — тихий стук (только после первого касания)
    // пасхалка: ЕЦЦЫ на главном экране
    if (user && v.every(x => x === v[0])) setTimeout(() => { document.body.classList.remove('quake'); void document.body.offsetWidth; document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 900); secret('idle'); }, 700);
    return true;
  };
  // пасхалка: 10 быстрых тапов по кубикам — кубики улетают, сверху падает дождь из кубиков
  // серия: 10 нажатий подряд, между нажатиями не больше 5 секунд (можно спокойно перебрасывать)
  let taps = 0, lastTap = 0;
  const egg = () => {
    const now = Date.now(); taps = now - lastTap < 5000 ? taps + 1 : 1; lastTap = now;
    if (taps < 10) return false;
    taps = 0; busyT = Date.now() + 2800; st.classList.add('hfly'); setTimeout(() => st.classList.remove('hfly'), 2600);
    playAnim(ANIM.findIndex(a => a[0] === 'yatzy')); setTimeout(() => secret('egg', true), 3000); return true;
  };
  $('#setup').classList.toggle('nb', !LS.get('games', []).length); // подсказка «Нажми на кубики» — только новичку
  st.onclick = () => { if (egg()) return; if (!roll(true)) return; clearInterval(heroTimer); heroTimer = setInterval(() => roll(false), 4200); };
  clearInterval(heroTimer); heroTimer = setInterval(() => roll(false), 4200); setTimeout(() => roll(false), 700);
}

/* ---------- state ---------- */
let S = null, hist = [], sel = null, animating = false, lastRollSeen = 0;
// Сетевое состояние: код комнаты, мой uid, отписка, соперник в сети, есть ли связь
const NET = { code: null, uid: null, off: null, peerOn: false, presLoaded: false, online: true, first: true, reactSeen: false, lastReact: 0 };
let net = null; // модуль net.js (грузится по требованию)
const loadNet = async () => { if (net) return net; if (ENV.lab) throw Object.assign(new Error('lab'), { code: 'nodb' }); const { firebaseConfig } = await import('./firebase-config.js'); if (!firebaseConfig) throw Object.assign(new Error('nodb'), { code: 'nodb' }); return (net = await import('./net.js')); };

const fresh = (players, mode, room) => ({ mode, room, v: 1, started: mode !== 'net' || players.every(Boolean), players, sc: players.map(() => ({})), dice: [1, 2, 3, 4, 5], held: [0, 0, 0, 0, 0], rolls: 0, cur: 0, rollId: 0, over: false, gid: Date.now(), first: 0, tour: null });
const ready = () => S && (S.mode !== 'net' || !!S.started) && S.players.length >= 2 && S.players.every(Boolean);
const isBot = i => !!(S && S.mode === 'local' && S.players[i] && S.players[i].bot);
const meAt = i => { const p = S && S.players[i]; return !!p && (S.mode === 'net' ? p.id === NET.uid : !p.bot && p.id === ME().id); };
const hasBots = () => !!(S && S.players.some(p => p && p.bot));
const myTurn = () => S && !S.over && ready() && (S.mode === 'local' ? !isBot(S.cur) : S.players[S.cur].id === NET.uid);
const bump = () => { S.v++; };
function save() { if (!S) return; if (S.mode === 'local') LS.set('game', S.over ? null : S); else commit(); }

/* ---------- состояние в базе ---------- */
// Только поля партии (без mode/room). null-игрок в базе просто не хранится.
const toDb = s => ({ n: s.players.length, started: !!s.started, players: s.players.map(p => p ? { name: p.name, id: p.id } : null), sc: s.sc, dice: s.dice, held: s.held, rolls: s.rolls, cur: s.cur, rollId: s.rollId, over: !!s.over, gid: s.gid, v: s.v, first: s.first | 0, tour: s.tour ? { n: s.tour.n, g: s.tour.g || [] } : null });
// База теряет пустые объекты и null — восстанавливаем форму
function norm(st) {
  if (!st || typeof st !== 'object') return null;
  const arr = (x, n, d) => Array.from({ length: n }, (_, i) => x && x[i] != null ? x[i] : d());
  const k = Math.min(4, Math.max(2, st.n | 0 || 2));
  const players = arr(st.players, k, () => null).map(p => p && typeof p.name === 'string' ? { name: p.name.slice(0, 14), id: String(p.id) } : null);
  const sc = arr(st.sc, k, () => ({})).map(o => { const r = {}; CATS.forEach(c => { if (typeof o[c.id] === 'number') r[c.id] = o[c.id]; }); return r; });
  const dice = arr(st.dice, 5, () => 1).map(d => Math.min(6, Math.max(1, d | 0)));
  const cur = Math.min(k - 1, Math.max(0, st.cur | 0)), first = Math.min(k - 1, Math.max(0, st.first | 0));
  return { players, sc, dice, held: arr(st.held, 5, () => 0).map(h => h ? 1 : 0), rolls: st.rolls | 0, cur, rollId: st.rollId | 0, over: !!st.over, gid: st.gid, v: st.v | 0, first, started: !!st.started, tour: normTour(st.tour, k) };
}
// Турнир: { n — сколько партий, g — итоги прошлых партий (массив очков по игрокам) }
function normTour(t, k) {
  if (!t || ![3, 5].includes(t.n)) return null;
  const g = (Array.isArray(t.g) ? t.g : Object.values(t.g || {})).slice(0, t.n - 1).map(r => Array.from({ length: k }, (_, i) => r && typeof r[i] === 'number' ? r[i] : 0));
  return { n: t.n, g };
}
let tourN = [0, 3, 5].includes(LS.get('tour', 0)) ? LS.get('tour', 0) : 0;
const newTour = () => tourN ? { n: tourN, g: [] } : null;
// Таблица турнира: за каждую партию — очко за каждого обойдённого соперника (ничья — пол-очка), при равенстве — по сумме очков
function tourStand() {
  const tr = S.tour; if (!tr) return null;
  const games = tr.g.concat(S.over ? [S.sc.map(total)] : []);
  const rows = S.players.map((p, i) => ({ i, p, pts: 0, sum: 0, w: 0 }));
  games.forEach(t => rows.forEach(r => { r.sum += t[r.i]; t.forEach((v, j) => { if (j !== r.i) r.pts += t[r.i] > v ? 1 : t[r.i] === v ? .5 : 0; }); if (t[r.i] === Math.max(...t)) r.w++; }));
  rows.sort((a, b) => b.pts - a.pts || b.sum - a.sum);
  return { rows, done: games.length, n: tr.n, games, fin: S.over && games.length >= tr.n };
}
const tourLbl = () => S && S.tour ? `🏆 ${Math.min(S.tour.n, S.tour.g.length + 1)}/${S.tour.n}` : '';
const same = (a, b) => JSON.stringify(a, Object.keys(a ? flatKeys(a) : {}).sort()) === JSON.stringify(b, Object.keys(b ? flatKeys(b) : {}).sort());
function flatKeys(o, acc = {}) { if (o && typeof o === 'object') for (const k in o) { acc[k] = 1; flatKeys(o[k], acc); } return acc; }

function commit() {
  if (!net || !NET.code) return;
  const next = toDb(S), base = S.v - 1;
  net.commit(NET.code, base, next).then(ok => { if (!ok) { toast('Состояние обновилось, синхронизирую'); S.v = -1; net.getState(NET.code).then(st => st && onState(st)).catch(() => {}); } })
    .catch(e => { console.warn(e); toast('Не удалось записать ход'); });
}

/* ---------- render ---------- */
let diceBuilt = false;
const dcs = () => [...$('#dice').children].filter(c => c.classList.contains('cw'));
function buildDice() { $('#dice').innerHTML = Array.from({ length: 5 }, cubeHTML).join(''); if (IOS_HAP) $('#dice').appendChild(hapLabel('hapin')); diceBuilt = true; dcs().forEach((c, i) => setCube(c, S.dice[i], false)); }
function renderPlayers() {
  $('#game').dataset.n = S.players.length;
  $('#players').innerHTML = S.players.map((p, i) => {
    const me = S.mode === 'net' && p && p.id === NET.uid;
    const av = !p || p.bot ? null : S.mode === 'net' ? (me ? ME().av : (NET.av || {})[p.id]) : avOf(p.id);
    return `<div class="pl${S.cur === i && !S.over && ready() ? ' on' : ''}${av ? ' hasav' : ''}" data-pi="${i}">${av ? (av.startsWith(EAV) || av.startsWith(AAV) ? avHtml(av, '', 'pav').replace('data-ae=', 'data-pose data-ae=') : `<img class="pav" src="${av}" alt="">`) : ''}<div class="nm">${p ? (p.bot ? '🤖 ' : crown(p.name)) + esc(p.name) : 'Ждём…'}<small>${me ? 'ты · ' : ''}${filled(S.sc[i])}/15</small></div><div class="sc">${total(S.sc[i])}</div></div>`;
  }).join('');
}
// совет для первых 3 партий: какие кубики оставить / какую клетку взять
function coach() {
  if (!(myTurn() && S.rolls > 0 && !animating && (cfg.hints || S.tut) && S.mode !== 'net' && !isBot(S.cur) && (S.tut || LS.get('games', []).length < 3))) return null;
  const key = S.dice.join('') + S.rolls + JSON.stringify(S.sc[S.cur]); if (coach.k === key) return coach.v;
  coach.k = key; return coach.v = coachMove(S.dice, S.rolls, S.sc[S.cur]);
}
function renderDice() {
  if (!diceBuilt) buildDice();
  const cm = S.rolls && S.rolls < 3 ? coach() : null;
  dcs().forEach((c, i) => { c.classList.toggle('held', !!(S.held[i] && S.rolls && S.rolls < 3)); c.classList.toggle('dim', S.rolls === 0); c.classList.toggle('tipk', !!(cm && cm.hold && cm.hold[i] && !S.held[i])); });
  { const hl = $('#dice .hapin'); if (hl) hl.hidden = !(cfg.vibro && S.rolls && S.rolls < 3 && myTurn()); } // отдача на iPhone — только когда кубик можно оставить
  $('#dots').innerHTML = [0, 1, 2].map(i => `<b class="${i < 3 - S.rolls ? 'on' : ''}"></b>`).join('');
  const p = S.players[S.cur]; let st;
  const isNet = S.mode === 'net';
  if (isNet && !ready()) st = !NET.code ? 'Подключаемся…' : S.players.length > 2 ? 'Собираем игроков…' : 'Ждём партнёра…';
  else if (S.over) st = 'Партия окончена';
  else if (isBot(S.cur)) st = p.name + ' думает…';
  else if (!myTurn()) st = 'Ходит ' + p.name + '…';
  else if (S.rolls === 0) st = (S.mode === 'local' ? p.name + ', бросай!' : 'Твой ход, бросай!');
  else if (S.rolls < 3) st = cm ? (cm.hold ? (dcs().some(c => c.classList.contains('tipk')) ? 'Совет: оставь кубики в рамке' : 'Отлично! Теперь перебрасывай') : 'Удачный бросок — можно записывать') : cfg.hints ? 'Тапни кубики, чтобы оставить' : 'Бросок ' + S.rolls + ' из 3';
  else st = coach() ? 'Лучшая клетка — в рамке' : cfg.hints ? 'Выбери клетку в бланке' : 'Запиши результат';
  if (S.tut && myTurn()) st = S.rolls ? `Бросок ${S.rolls} из 3` : 'Твой ход'; // подробности — в подсказке обучения
  $('#status').textContent = (S.tour && ready() ? tourLbl() + ' · ' : '') + st;
  const c = $('#conn'); c.hidden = !isNet || !ready(); c.classList.toggle('on', NET.peerOn);
  // плашки сети
  const wait = isNet && !ready() && !!NET.code;
  $('#waitBox').hidden = !wait;
  if (wait) {
    $('#waitCode').textContent = NET.code;
    const joined = S.players.filter(Boolean), host = NET.host === NET.uid;
    $('#lobby').innerHTML = S.players.map((p, i) => `<span class="${p ? 'in' : ''}${p && NET.presLoaded && !NET.pres[p.id] ? ' off' : ''}">${p ? esc(p.name) + (p.id === NET.uid ? ' (ты)' : '') : 'место ' + (i + 1)}</span>`).join('');
    $('#holdBtn').hidden = joined.length > 1;
    const sb = $('#startBtn'); sb.hidden = !(S.players.length > 2 && host);
    sb.disabled = joined.length < 2; sb.textContent = joined.length < 2 ? 'Нужно хотя бы двое' : `Начать: ${joined.length} из ${S.players.length}`;
    $('#lobbyNote').textContent = S.players.length > 2 ? host ? 'Не ждём всех? Начинай, когда вас хотя бы двое' : 'Игру начнёт создатель комнаты' : '';
  }
  let peer = '';
  if (isNet && NET.code && !NET.online) peer = 'Нет связи, переподключаемся…';
  else if (isNet && ready() && NET.presLoaded && !S.over) { const q = S.players[S.cur]; if (q.id !== NET.uid && !NET.pres[q.id]) peer = q.name + ' не в сети, ждём… Можно выйти — доиграете позже ⏸'; else if (!NET.peerOn) peer = 'Соперники отключились, ждём…'; }
  $('#peerBox').hidden = !peer; $('#peerBox').textContent = peer;
  $('#reactBtn').classList.toggle('react', isNet && !!ready() && cfg.react);
  $('#chatBtn').classList.toggle('show', isNet && !!NET.code);
  if (!(isNet && ready())) $('#reactBar').hidden = true;
  const b = $('#rollBtn'), wr = canWrite(); b.disabled = !wr && (!myTurn() || S.rolls >= 3 || animating);
  b.textContent = !ready() ? (S.players.length > 2 ? 'Ждём старта' : 'Ждём партнёра') : !myTurn() && !S.over ? (isBot(S.cur) ? 'Ходит бот' : 'Ход соперника') : wr ? `Записать ${CATS.find(c => c.id === sel).f(S.dice, cnt(S.dice))} · ${CATS.find(c => c.id === sel).name}` : S.rolls >= 3 ? 'Выбери клетку' : S.rolls === 0 ? 'Бросить кубики' : 'Перебросить · ещё ' + (3 - S.rolls);
  $('#xrollBtn').classList.toggle('show', xrollCan()); $('#xrollN').textContent = invGet().reroll;
  $('#undoBtn').classList.toggle('show', S.mode === 'local' && !hasBots() && hist.length > 0 && S.rolls === 0);
  renderTut();
}
// мой ход в разгаре — тяжёлую подготовку 3D-реакций не начинаем
window.__myMove = () => !!(S && S.started && !S.over && (animating || (myTurn() && S.rolls > 0)));
// бросков не осталось и клетка выбрана — большая кнопка записывает её
const canWrite = () => !!(sel && S && S.rolls >= 3 && myTurn() && !animating && canPut(S.sc[S.cur], sel));
function renderSheet() {
  const pot = myTurn() && S.rolls > 0 && !animating; const c = cnt(S.dice);
  // первые 3 партии подсвечиваем лучший ход — новичок учится, а не гадает
  const cm = pot && coach(), tip = cm && cm.cat;
  const nm = i => S.players[i] ? esc(S.players[i].name) : '—';
  const ix = S.players.map((_, i) => i);
  let h = `<thead><tr><th>Комбинация</th>${ix.map(i => `<th>${nm(i)}</th>`).join('')}</tr></thead><tbody>`;
  const cell = (i, k) => {
    const v = S.sc[i][k.id]; const cur = i === S.cur && !S.over && ready();
    if (v != null) return `<td class="c done${v ? '' : ' nil'}${cur ? ' cur' : ''}" data-done="${k.id}" data-p="${i}"><span class="v">${v}</span></td>`;
    if (cur && !canPut(S.sc[i], k.id)) return `<td class="c cur lockc" data-act="chLock" role="button" aria-label="${k.name} закрыт: сначала заполни 1–6"><span class="v">🔒</span></td>`;
    if (cur && pot) { const p = k.f(S.dice, c), show = cfg.hints || sel === k.id; return `<td class="c cur pot${p || !show ? '' : ' zero'}${sel === k.id ? ' sel' : ''}${tip === k.id ? ' tip' : ''}" data-k="${k.id}" role="button" tabindex="0" aria-label="${k.name}${show ? `, можно записать ${p}` : ', можно записать'}"><span class="v">${show ? p : ''}</span></td>`; }
    return `<td class="c${cur ? ' cur' : ''}"></td>`;
  };
  CATS.forEach((k, idx) => {
    h += `<tr><td class="lb"><div>${k.up ? mini(k.up) : ''}${k.name}${k.hint ? `<em>${k.hint}</em>` : k.id === 'ch' && !S.over && S.sc[S.cur] && S.sc[S.cur].ch == null && upLeft(S.sc[S.cur]) ? '<em>после 1–6</em>' : ''}</div></td>${ix.map(i => cell(i, k)).join('')}</tr>`;
    if (idx === 5) {
      h += `<tr class="sum"><td class="lb"><div>Верх <em>+50 за 63</em></div></td>${ix.map(i => { const u = upper(S.sc[i]), ok = bonus(S.sc[i]); return `<td class="c"><span class="bnn" aria-label="${ok ? `${u}, бонус 50 получен` : `${u} из 63 до бонуса`}">${u}<small${ok ? ' class="ok"' : ''}>${ok ? '+50' : '/63'}</small></span><span class="bar"><b style="width:${Math.min(100, u / 63 * 100)}%"></b></span></td>`; }).join('')}</tr>`;
    }
  });
  h += `<tr class="total"><td class="lb"><div>Итого</div></td>${ix.map(i => `<td class="c">${total(S.sc[i])}</td>`).join('')}</tr></tbody>`;
  $('#sheet').innerHTML = h; renderTut();
}
function render() { if (S && S.gid && S.started) { const g = LS.get('gT', {}); if (g.gid !== S.gid) LS.set('gT', { gid: S.gid, t: Date.now() }); } renderPlayers(); renderDice(); renderSheet(); }

/* ---------- actions ---------- */
let wroteT = -1e4; // только что записали этой же кнопкой: второе касание не должно бросить кубики за следующего игрока
function doRoll() {
  if (canWrite()) { if (selSeen) { wroteT = performance.now(); commitPick(sel); } return; }
  if (performance.now() - wroteT < 500) return;
  if (!myTurn() || S.rolls >= 3 || animating) return;
  cfg.sound && ctx();
  rollNow(); rolled();
}
function rollNow() {
  statStart();
  sel = null; if (S.rolls === 0) S.held = [0, 0, 0, 0, 0];
  S.dice = S.dice.map((v, i) => S.held[i] ? v : 1 + Math.floor(Math.random() * 6));
  S.rolls++; S.rollId++; bump(); lastRollSeen = S.rollId; if (Math.random() < .35) petMood('look');
  animateRoll(); save();
}
// Легендарные кубики при приземлении рассыпают свои искры: Легенда — золото, Космос — звёзды, Бриллиант — блики, Призма — радуга
const LANDFX = { holo: ['#ffd76a', '#fff3b0', '#ffb800'], cosmos: ['#ffffff', '#ff7ae0', '#9fb6ff'], diamond: ['#ffffff', '#bfefff', '#ffd1f0'], prism: ['#ff6b8a', '#ffd34d', '#5be37d', '#4dc3ff', '#b06bff'], cyber: ['#3fe0ff', '#ff3bd4', '#ffffff'] };
function diceLandFx(cws) {
  const fx = document.documentElement.dataset.dfx, C = LANDFX[fx];
  if (!C || !cws.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'dland ' + fx; let h = '';
  cws.forEach(c => { const r = c.getBoundingClientRect(); if (!r.width) return;
    for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + Math.random() * .5, d = r.width * (.6 + Math.random() * .5);
      h += `<s style="left:${(r.left + r.width / 2).toFixed(0)}px;top:${(r.top + r.height / 2).toFixed(0)}px;--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px;--c:${C[k % C.length]};--z:${(5 + Math.random() * 5).toFixed(1)}px"></s>`; } });
  box.innerHTML = h; document.body.appendChild(box); setTimeout(() => box.remove(), 900);
}
function animateRoll() {
  animating = true; rattle(); vib([15, 30, 15, 30, 25]);
  if (!diceBuilt) buildDice();
  const cws = dcs(); cws.forEach((c, i) => { if (!S.held[i] || S.rolls === 1) c.classList.remove('jump'); }); void $('#dice').offsetWidth; // один пересчёт на все кубики
  cws.forEach((c, i) => { c.classList.remove('dim'); if (!S.held[i] || S.rolls === 1) setCube(c, S.dice[i], true); else setCube(c, S.dice[i], false); });
  renderPlayers(); renderDice(); renderSheet();
  setTimeout(() => diceLandFx(cws.filter((c, i) => !S || !S.held[i] || S.rolls === 1)), 760);
  clearTimeout(animateRoll.t);
  animateRoll.t = setTimeout(() => {
    animating = false; if (!S) return; render();
    rollFx();
    if (cnt(S.dice).includes(5)) {
      const p = S.players[S.cur];
      if (meAt(S.cur)) setTimeout(() => { if (!S) return; if (S.rolls === 1) secret('first'); else if (S.rolls === 3) secret('miracle'); if (S.dice[0] === 6) secret('devil'); if (S.dice[0] === 1) secret('ones'); }, 1600);
      // у всех: и у того, кто бросил, и у соперника по сети, и когда выбросил бот
      const mineY = myTurn() && (S.mode === 'net' || S.players.length === 2 && !hasBots());
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) toast(mineY ? 'ЕЦЦЫ! Пять одинаковых' : 'ЕЦЦЫ у ' + p.name + '!');
      sfx.yatzy(); yatzyFx(mineY ? 'пять одинаковых' : 'у ' + p.name); setTimeout(() => petMood(mineY ? 'joy' : 'wow'), 300);
    }
    botKick();
  }, 1000);
}
// Приколы при бросках: тряска на ЕЦЦЫ, тромбон на пустом третьем броске, «спотыкание» кубика
function fxText(t, cls = '') { const el = $('#fxTxt'); el.textContent = t; el.className = 'fxtxt ' + cls; void el.offsetWidth; el.classList.add('show'); clearTimeout(fxText.t); fxText.t = setTimeout(() => el.classList.remove('show'), 1400); }
function rollFx() {
  if (!S) return;
  const c = cnt(S.dice), mx = Math.max(...c), uniq = c.filter(x => x).length;
  const straight = [1, 2, 3, 4, 5].every(n => c[n] === 1) || [2, 3, 4, 5, 6].every(n => c[n] === 1);
  if (mx === 5) {
    document.body.classList.remove('quake'); void document.body.offsetWidth; document.body.classList.add('quake');
    setTimeout(() => document.body.classList.remove('quake'), 900); fxText('ЕЦЦЫ!', 'yz'); vib([80, 40, 120, 40, 200]);
  } else if (S.rolls === 3 && uniq === 5 && !straight) { fxText('Пусто…', 'sad'); playFile('r-trombone', .55); }
  else if (Math.random() < .07) {
    const free = dcs().filter((x, i) => !S.held[i]); const d = free[Math.floor(Math.random() * free.length)];
    if (d) { d.classList.remove('wobble'); void d.offsetWidth; d.classList.add('wobble'); setTimeout(() => d.classList.remove('wobble'), 1000); }
  }
}
function syncDice() { if (!diceBuilt) return; dcs().forEach((c, i) => setCube(c, S.dice[i], false)); }
function toggleHold(i) {
  // пока кубики докатываются, отметить уже можно — значения известны с момента броска
  if (!S || i < 0 || i > 4 || !myTurn() || S.rolls === 0 || S.rolls >= 3) return;
  S.held[i] = S.held[i] ? 0 : 1; bump(); sfx.hold(!!S.held[i]); renderDice(); save(); 
}
let selSeen = false;
function pick(k) {
  if (!myTurn() || S.rolls === 0 || animating || !canPut(S.sc[S.cur], k)) return;
  if (sel !== k) { sel = k; selSeen = false; sfx.pick(); renderSheet(); if (S.rolls >= 3) renderDice(); requestAnimationFrame(() => setTimeout(() => { selSeen = true; }, 60)); return; }
  if (selSeen) commitPick(k); // второй тап записывает, только когда выбор уже виден на экране: иначе при заминке очки пишутся случайно
}
function commitPick(k) {
  const pts = CATS.find(c => c.id === k).f(S.dice, cnt(S.dice));
  if (S.mode === 'local') hist.push(JSON.stringify(S));
  const hadBonus = bonus(S.sc[S.cur]), who = S.cur;
  S.sc[who][k] = pts; sel = null; pts ? sfx.write() : sfx.zero(); if (S.players[who] && S.players[who].id === ME().id) petMood(pts === 0 ? 'sad' : pts >= 25 ? 'joy' : 'hop');
  if (k === 'ch' && pts <= 10 && meAt(who)) setTimeout(() => secret('cheap'), 500);
  if (!hadBonus && bonus(S.sc[who])) { const nm = S.players[who].name, solo = S.mode === 'net' ? S.players[who].id === NET.uid : S.players.length === 2 && !hasBots(); setTimeout(() => { toast(solo && S.mode === 'net' ? 'Бонус +50!' : nm + ': бонус +50!'); sfx.yatzy(); }, 300); }
  S.rolls = 0; S.held = [0, 0, 0, 0, 0]; S.xr = 0;
  if (S.sc.every(x => filled(x) === 15)) S.over = true; else S.cur = (S.cur + 1) % S.players.length;
  bump(); render();
  const td = document.querySelector(`td[data-done="${k}"][data-p="${who}"]`); if (td) td.classList.add('fresh');
  if (S.mode === 'net' && !S.over && NET.code) { const nx = S.players[S.cur]; if (nx && nx.id !== NET.uid && NET.pres && !NET.pres[nx.id]) pushSend('turn', nx.id, NET.code); }
  save(); if (S.over) finish();
  botKick();
}

/* ---------- бот ---------- */
let botT = 0;
function botKick() { clearTimeout(botT); if (!S || S.mode !== 'local' || S.over || !isBot(S.cur)) return; botT = setTimeout(botStep, 800); }
function botStep() {
  if (!S || S.mode !== 'local' || S.over || !isBot(S.cur)) return;
  if (animating || document.hidden || $('#setOv').classList.contains('show')) { botKick(); return; }
  if (S.rolls === 0) { rollNow(); return; }
  const mv = botMove(S.dice, S.rolls, S.sc[S.cur], S.players[S.cur].bot);
  if (mv.cat) {
    sel = mv.cat; sfx.pick(); renderSheet();
    botT = setTimeout(() => { if (S && isBot(S.cur) && sel === mv.cat && !S.over) commitPick(mv.cat); else botKick(); }, 750);
    return;
  }
  S.held = mv.hold; bump(); sfx.hold(); renderDice(); save();
  botT = setTimeout(() => { if (S && isBot(S.cur) && !animating && !S.over) rollNow(); else botKick(); }, 650);
}
function undo() { if (!hist.length) return; S = JSON.parse(hist.pop()); sel = null; syncDice(); save(); render(); toast('Ход отменён'); }
/* ---------- статистика: по профилю/устройству, а не по нику ---------- */
// Локально: профили p_… (переименование не сбрасывает счёт). По сети: u_<uid устройства>. Боты: bot_<уровень>_<n>.
const STown = () => Object.assign({ p: {}, h: {}, top: [], seen: [], mm: {} }, LS.get('stats', {}));
// Моя статистика по режимам (net — по сети, bot — с ботом, local — на одном телефоне): { g, w, best, yz, pts }
const MM0 = () => ({ g: 0, w: 0, best: 0, yz: 0, pts: 0 });
// Для показа: своё + партии с других устройств аккаунта
function ST() {
  const own = STown(), devs = otherDevs().map(d => d && d.stats).filter(Boolean);
  if (!devs.length) return own;
  const v = JSON.parse(JSON.stringify(own));
  devs.forEach(o => {
    Object.entries(o.p || {}).forEach(([id, r]) => { const a = v.p[id]; if (!a) v.p[id] = Object.assign({ g: 0, w: 0, best: 0, yz: 0, pts: 0 }, r); else { ['g', 'w', 'yz', 'pts'].forEach(f => a[f] = (a[f] || 0) + (r[f] || 0)); a.best = Math.max(a.best || 0, r.best || 0); if (r.me) a.me = 1; } });
    v.top = v.top.concat(Object.values(o.top || {}));
    Object.entries(o.mm || {}).forEach(([k, r]) => { const a = v.mm[k] = Object.assign(MM0(), v.mm[k]); ['g', 'w', 'yz', 'pts'].forEach(f => a[f] += r[f] || 0); a.best = Math.max(a.best, r.best || 0); });
    Object.entries(o.h || {}).forEach(([k, h]) => { const a = v.h[k] = v.h[k] || { w: {}, d: 0, g: 0, t: 0 }; Object.entries(h.w || {}).forEach(([x, n]) => a.w[x] = (a.w[x] || 0) + n); a.d = (a.d || 0) + (h.d || 0); a.g = (a.g || 0) + (h.g || 0); a.t = Math.max(a.t || 0, h.t || 0); });
  });
  const me = ME(); if (v.p[me.id]) v.p[me.id].name = me.name;
  v.top.sort((a, b) => b.s - a.s); v.top = v.top.slice(0, 30);
  return v;
}
const sid = p => S.mode === 'net' ? (p.id === NET.uid ? ME().id : 'u_' + p.id) : p.id;
/* ---------- мой профиль: имя, аватарка, один id для всех режимов ---------- */
/* ---------- анимированные эмодзи: lottie грузится только когда нужен ---------- */
let lottieP = null; const aeTxt = {};
const AE_SEG = { '1f409': [44, 78], '1f308': [40, 84] }; // радуга: без пустых кадров начала/конца — мягко «дышит» полной дугой
// питомцы сидят на стоп-кадре (поза покоя), живая анимация — один раз по тапу. Орёл в анимации всё время пикирует — ему только прыжок
const AE_REST = { '1f409': 60 }, PET_STILL = new Set(['1f985']); // дракон пролетает сквозь рамку — играем только середину, туда-обратно
const AE_LIVE = new Set();
// всё с data-ae оживает само при появлении в DOM; удалённое — выключаем, чтобы не крутилось впустую
new MutationObserver(() => { cancelAnimationFrame(aeObs.r); aeObs.r = requestAnimationFrame(aeObs); }).observe(document.documentElement, { childList: true, subtree: true });
function aeObs() {
  AE_LIVE.forEach(el => { if (!el.isConnected) { try { el._ae && el._ae.destroy(); } catch (e) {} el._ae = null; AE_LIVE.delete(el); } });
  document.querySelectorAll('[data-ae]:not([data-ae-on])').forEach(el => { if (!el.closest('.anim,[hidden],.ov:not(.show)') && !el.closest('.avgrid,.hpick') && el.getClientRects().length) aeMount(el, el.dataset.ae); });
}
const loadLottie = () => lottieP || (lottieP = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'lottie.min.js'; sc.onload = () => ok(window.lottie); sc.onerror = () => { lottieP = null; no(); }; document.head.appendChild(sc); }));
const aeGet = c => aeTxt[c] || (aeTxt[c] = fetch('ae/' + c + '.json').then(r => { if (!r.ok) throw 0; return r.text(); }).catch(e => { delete aeTxt[c]; throw e; }));
// сборка одной анимации — 5–20 мс; в списках собираем по одной за кадр, чтобы экран не замирал
let aeQ = Promise.resolve(); const aeTurn = () => (aeQ = aeQ.then(() => new Promise(r => document.hidden ? r() : requestAnimationFrame(() => setTimeout(r)))));
function aeMount(el, code, loop = true) {
  if (!el || !code || el.dataset.aeOn === code) return;
  el.dataset.aeOn = code; if (el._ae) { el._ae.destroy(); el._ae = null; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  Promise.all([loadLottie(), aeGet(code)]).then(x => el.closest('.anim') ? x : aeTurn().then(() => x)).then(([L, t]) => {
    if (el.dataset.aeOn !== code || !el.isConnected) return;
    el.textContent = ''; el.classList.add('aeon');
    const pose = el.hasAttribute('data-pose');
    if (pose) { el._ae = L.loadAnimation({ container: el, renderer: 'svg', loop: false, autoplay: false, animationData: JSON.parse(t), rendererSettings: { progressiveLoad: true } });
      el._ae.goToAndStop(AE_REST[code] || 0, true); AE_LIVE.add(el); el._ae.addEventListener('complete', () => el._ae && el._ae.goToAndStop(AE_REST[code] || 0, true)); return; }
    const seg = AE_SEG[code];
    el._ae = L.loadAnimation({ container: el, renderer: 'svg', loop: seg ? false : loop, autoplay: !still && !seg, animationData: JSON.parse(t), rendererSettings: { progressiveLoad: true } });
    AE_LIVE.add(el);
    if (seg) { let dir = 1; el._ae.playSegments(seg, true); if (still) el._ae.pause(); el._ae.addEventListener('complete', () => { dir = -dir; el._ae.setDirection(dir); el._ae.play(); }); }
  }).catch(() => {});
}
const aeHydrate = root => root && root.querySelectorAll('[data-ae]').forEach(el => aeMount(el, el.dataset.ae));
// аватарка в обводке (+ питомец рядом)
const FRX = '<i class="frx" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b><b></b></i>'; // слой украшений обводки
const avFrame = (html, fr) => fr ? `<span class="avfr" data-fr="${fr}">${html}${FRX}</span>` : html;
function ME() {
  let me = LS.get('me', null);
  if (!me || !me.id) {
    const n = LS.get('names', []);
    me = { id: (LS.get('botSlot', [])[0]) || (LS.get('slots', [])[0]) || newPid(), name: (LS.get('name', '') || LS.get('botName', '') || n[0] || 'Игрок').slice(0, 14), av: null };
    LS.set('me', me);
  }
  return me;
}
function setMe(patch) {
  const me = Object.assign(ME(), patch); LS.set('me', me);
  if (FR.on && net) net.updateMe(me.name, me.av).catch(e => console.warn('me', e));
  const st = STown(); st.p[me.id] = Object.assign({ g: 0, w: 0, best: 0, yz: 0, pts: 0 }, st.p[me.id], { name: me.name }); LS.set('stats', st);
  return me;
}
const avOf = id => id === ME().id ? ME().av : null;
const avHtml = (src, name, cls = 'av') => src && src.startsWith(EAV) ? `<span class="${cls} emav">${esc(src.slice(EAV.length))}</span>`
  : src && src.startsWith(AAV) ? (a => `<span class="${cls} emav live"${a ? ` data-ae="${a[0]}"` : ''}>${a ? a[1] : '🙂'}</span>`)(AVA.find(x => x[0] === src.slice(AAV.length)))
  : src ? `<img class="${cls}" src="${src}" alt="">` : `<span class="${cls} noav">${esc((name || '?').trim().charAt(0).toUpperCase() || '?')}</span>`;
const pname = (st, id, d) => (st.p[id] && st.p[id].name) || d || '?';
const newPid = () => 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// Имена → id профилей. prev — какие профили стояли в этих полях в прошлый раз (чтобы понять переименование).
function resolveLocal(names, prev) {
  const st = STown(), used = new Set(), lower = names.map(n => n.toLowerCase()), me = ME();
  if (!st.p[me.id]) st.p[me.id] = { name: me.name, g: 0, w: 0, best: 0, yz: 0, pts: 0 };
  const ids = names.map((nm, i) => {
    let id = Object.keys(st.p).find(k => k.startsWith('p_') && !used.has(k) && st.p[k].name.toLowerCase() === nm.toLowerCase());
    if (!id) {
      const pid = prev[i], old = pid && st.p[pid];
      if (old && !used.has(pid) && !lower.includes(old.name.toLowerCase()) &&
        confirm(`«${nm}» — это ${old.name} с новым именем?\n\nОК — да, тот же игрок: статистика и рекорды сохранятся.\nОтмена — это новый игрок.`)) { id = pid; old.name = nm; if (pid === me.id) { me.name = nm; LS.set('me', me); } }
      else { id = newPid(); st.p[id] = { name: nm, g: 0, w: 0, best: 0, yz: 0, pts: 0 }; }
    }
    used.add(id); return id;
  });
  // пустой профиль «я» ещё ни разу не играл — значит я это первый игрок
  if (ids[0] !== me.id && !((st.p[me.id] || {}).g)) {
    delete st.p[me.id]; me.id = ids[0]; me.name = st.p[ids[0]].name; LS.set('me', me);
  }
  LS.set('stats', st); return ids;
}
/* ---------- история партий: бланк каждой сыгранной партии (последние 60, на этом устройстве) ---------- */
function saveGame(m, bot, mi, w, t) {
  const g = { id: S.gid, t: Date.now(), m, lv: bot ? bot.bot : null, me: mi, w, tot: t,
    p: S.players.map(p => ({ n: String(p.name || '').slice(0, 16), b: p.bot ? 1 : 0 })), sc: S.sc.map(x => Object.assign({}, x)) };
  if (S.tour) g.tr = 1;
  LS.set('games', [g].concat(LS.get('games', []).filter(x => x.id !== g.id)).slice(0, 60));
}
const G_IC = { bot: '🤖', net: '🌐', local: '📱', group: '👥' };
const gMode = g => g.m === 'bot' ? 'Бот · ' + ((LEVELS.find(l => l[0] === g.lv) || [, 'бот'])[1]).toLowerCase() : g.m === 'net' ? 'По сети' : g.m === 'group' ? 'Компания' : 'Один телефон';
const gWhen = ts => { const d = new Date(ts), n = new Date(), td = d.toDateString() === n.toDateString(), y = new Date(n - 864e5).toDateString() === d.toDateString();
  return (td ? 'сегодня' : y ? 'вчера' : d.toLocaleDateString('ru', { day: 'numeric', month: 'short' })) + ', ' + d.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }); };
let gAll = false;
function renderGames(pm) {
  const all = LS.get('games', []).filter(g => pm === 'all' || (pm === 'bot' ? g.m === 'bot' : g.m === pm)), list = gAll ? all : all.slice(0, 5);
  $('#profGames').innerHTML = !all.length ? '<div class="gempty">Тут появятся твои партии — с бланком счёта каждой</div>'
    : list.map(g => { const k = LS.get('games', []).indexOf(LS.get('games', []).find(x => x.id === g.id)), my = g.me >= 0 ? g.tot[g.me] : null;
      const opp = g.p.filter((_, i) => i !== g.me).map(p => (p.b ? '🤖 ' : '') + esc(p.n)).join(', ');
      const res = g.me < 0 ? ['d', Math.max(...g.tot)] : g.w === g.me ? ['w', 'победа'] : g.w < 0 ? ['d', 'ничья'] : ['l', 'проигрыш'];
      return `<button type="button" class="grow" data-game="${esc(g.id)}"><i>${G_IC[g.m] || '🎲'}</i><span><b>${my != null ? my + ' — ' + Math.max(...g.tot.filter((_, i) => i !== g.me)) : g.tot.join(' — ')} · ${opp || 'соло'}</b><small>${gMode(g)} · ${gWhen(g.t)}</small></span><em class="${res[0]}">${res[1]}</em></button>`; }).join('')
      + (all.length > 5 ? `<button type="button" class="gmore" data-act="gAll">${gAll ? 'Свернуть' : 'Показать все (' + all.length + ')'}</button>` : '');
}
function openGame(id) {
  const g = LS.get('games', []).find(x => x.id === id); if (!g) return;
  const mx = Math.max(...g.tot), wi = g.tot.map((v, i) => v === mx ? i : -1).filter(i => i >= 0);
  $('#gameH').textContent = g.me < 0 ? 'Партия' : g.w === g.me ? '🏆 Победа' : g.w < 0 ? '🤝 Ничья' : 'Партия';
  $('#gameMeta').textContent = gMode(g) + ' · ' + gWhen(g.t) + (g.tr ? ' · турнир' : '');
  const th = g.p.map((p, i) => `<th class="${wi.includes(i) ? 'win' : ''}">${p.b ? '🤖 ' : ''}${esc(p.n)}${i === g.me ? ' (ты)' : ''}</th>`).join('');
  const row = (n, f, cls = '') => `<tr class="${cls}"><td>${n}</td>${g.sc.map((sc, i) => { const v = f(sc, i); return `<td class="${v === 0 ? 'z' : ''}${cls === 'tot' && wi.includes(i) ? ' win' : ''}">${v == null ? '—' : v}</td>`; }).join('')}</tr>`;
  $('#gameTbl').innerHTML = `<table><thead><tr><th></th>${th}</tr></thead><tbody>`
    + CATS.slice(0, 6).map(c => row(c.name, sc => sc[c.id])).join('')
    + row('Сумма', sc => upper(sc), 'sub') + row('Бонус', sc => bonus(sc) || 0, 'sub')
    + CATS.slice(6).map(c => row(c.name, sc => sc[c.id])).join('')
    + row('Итого', (sc, i) => g.tot[i], 'tot') + '</tbody></table>';
  $('#gameOv').classList.add('show');
}
function finish() {
  if (finish.done === S.gid) return; finish.done = S.gid; finish.xp = null; setTimeout(() => { const t = S && S.sc.map(total), mx = t && Math.max(...t), me = S && S.players.findIndex(p => p && p.id === ME().id); if (me >= 0) petMood(t[me] === mx ? 'dance' : 'sad'); lbGame(); }, 600); finish.chest = null; finish.spin = 0; finish.chWhy = '';
  const t = S.sc.map(total), mx = Math.max(...t), top = t.map((v, i) => v === mx ? i : -1).filter(i => i >= 0), w = top.length === 1 ? top[0] : -1;
  const ids = S.players.map(sid), key = ids.slice().sort().join('|'), st = STown(), ts = tourStand();
  const champ = ts && ts.fin && !(ts.rows[1] && ts.rows[1].pts === ts.rows[0].pts && ts.rows[1].sum === ts.rows[0].sum) ? ts.rows[0].i : -1;
  if (!st.seen.includes(S.gid)) {
    const cb = chestTotal(), lv0 = unl().lvl;
    st.seen = st.seen.concat(S.gid).slice(-300);
    const bot = S.mode === 'local' && S.players.find(p => p.bot), ch = {};
    if (bot && w >= 0 && !S.players[w].bot) ch[bot.bot] = { add: 1 };
    else if (S.mode === 'net' && w >= 0 && S.players[w].id === NET.uid) ch.net = { add: 1 };
    if (S.mode === 'net') { const me = S.players.findIndex(p => p && p.id === NET.uid);
      if (me >= 0) S.players.forEach((p, i) => { if (i === me || !p || !/^[A-Za-z0-9]{10,40}$/.test(p.id)) return; const k = t[me] > t[i] ? 'hw_' : t[me] < t[i] ? 'hl_' : 'hd_'; ch[k + p.id] = { add: 1 }; }); }
    // задания — только за свою партию (я — игрок с моим профилем)
    const mi = ids.indexOf(ME().id);
    if (mi >= 0) {
      const v = t[mi], sc = S.sc[mi], one = { add: 1 };
      ch.games = one; if (mi === w) ch.wins = one; if (mi === champ) ch.tour = one; if (sc.yz === 50) ch.yz = one;
      if (v >= 200) ch.s200 = one; if (v >= 250) ch.s250 = one; if (v >= 300) ch.s300 = one; if (v < 100) ch.low = one;
      if (bonus(sc)) ch.bonus = one; if (CATS.every(k => (sc[k.id] | 0) > 0)) ch.clean = one;
      // очки сундука и бонусные сундуки
      const cz = chestScore(mi, w, t, ids, bot, mi === champ ? ts.n : 0); finish.chWhy = cz.why; finish.spin = featOpen('wheel') && mi === w && !cz.why && !(bot && bot.bot === 'easy') ? addWinSpin() : 0;
      if (cz.pts) { ch.chp = { add: cz.pts }; eggTick(); }
      finish.plv = null; if (!cz.why && myPet()) { ch['px_' + myPet()] = { add: 1 }; finish.plv = [myPet(), petLv(myPet())]; } if (cz.cs) ch.cs = { add: cz.cs }; if (cz.cg) ch.cg = { add: cz.cg }; if (cz.nwh) ch.nwh = { add: 1 };
      const lst = []; if (CATS.filter(c => sc[c.id] === 0).length >= 5) lst.push('clown');
      const z = sc.yz === 0 ? LS.get('yz0', 0) + 1 : 0; LS.set('yz0', z); if (z >= 3) lst.push('cursed');
      if (bot && bot.bot === 'easy' && w >= 0 && S.players[w].bot) lst.push('shame');
      if (mi === w && t.length > 1 && v - Math.max(...t.filter((x, j) => j !== mi)) <= 2) lst.push('photo');
      const hr = new Date().getHours(); if (hr >= 2 && hr < 5) lst.push('night');
      lst.forEach((id, j) => setTimeout(() => secret(id), 2600 + j * 3800));
      finish.day = featOpen('daily') ? dailyGame({ v, sc, win: mi === w, bot: bot ? bot.bot : null, net: S.mode === 'net' }) : { done: [] }; // задания до открытия не начинаются
      // опыт: за любую засчитанную партию; если защита от фарма сработала — без опыта, причина видна в итогах
      if (!cz.why) { let x = XP.game; if (mi === w) x += bot ? (XP.winBot[bot.bot] | 0) : XP.winHum; if (sc.yz === 50) x += XP.yz; if (bonus(sc)) x += XP.bonus; x += finish.day.done.length * XP.daily;
        ch.xp = { add: x }; finish.xp = { n: x, gid: S.gid, lv0 }; } else finish.xp = { n: 0, why: cz.why, gid: S.gid, lv0 };
      if (finish.day.done.length) ch.dly = { add: finish.day.done.length };
      if (!cz.why && nySeason() && LS.get('nyDay', '') !== dayKey()) { LS.set('nyDay', dayKey()); ch.nyd = { add: 1 }; const n = (unl().nyd | 0) + 1; finish.nyd = n; if (n >= NY_DAYS && !petOwn(NY_PET)) { ch['pet_' + NY_PET] = { set: 1 }; finish.goat = 1; } }
      { const z = seasonNow(); finish.sz = null; if (!cz.why && z && LS.get('szDay', '') !== dayKey()) { LS.set('szDay', dayKey()); ch['sz_' + z[0]] = { add: 1 }; finish.sz = [z, (unl()['sz_' + z[0]] | 0) + 1]; } }
      if (finish.day.streak) ch.strk = { set: finish.day.streak };
      if (!cz.why && featOpen('daily')) { const da = !!finish.day.streak && LS.get('wkDay', '') !== dayKey(); if (da) LS.set('wkDay', dayKey()); finish.wk = weekGame({ v, sc, win: mi === w, bot: bot ? bot.bot : null, net: S.mode === 'net' }, da); }
    } else finish.day = null;
    finish.gift = Object.keys(ch).length ? gainAll(ch) : [];
    if (finish.plv && petLv(finish.plv[0]) > finish.plv[1]) { const x = petOf(finish.plv[0]), L = petLv(x[0]); setTimeout(() => { toast(`🐾 ${x[1]} ${x[2]} вырос до ур. ${L}: ${petTricks(x[3])[L - 1] ? `новый трюк «${trickName(petTricks(x[3])[L - 1])}»` : PLV_PERK[L - 1]}!`); ui('reward'); renderPetGame(); renderPetHome(); pubSoon(); }, 5200); }
    if (finish.sz && finish.sz[1] <= SZ_DAYS) { const [z, n] = finish.sz, nx = SZ_AT.find(d => d > n); setTimeout(() => toast(`${z[1]} Сезон «${z[2]}»: день ${n} из ${SZ_DAYS}${SZ_AT.includes(n) ? ' — подарок открыт!' : nx ? `. Подарок — на ${nx}-й день` : ''}`), 3400); }
    if (finish.goat) setTimeout(() => { if (!cfg.pet) { cfg.pet = NY_PET; LS.set('cfg', cfg); } pubSoon(); ui('reward'); toast('🐐 Козлик 2027 теперь твой питомец! С Новым годом!'); renderPetGame(); renderPetHome(); }, 2600);
    else if (finish.nyd && finish.nyd < NY_DAYS) setTimeout(() => toast(`🎄 Новогодний календарь: день ${finish.nyd} из ${NY_DAYS}. На ${NY_DAYS}-й — козлик 2027`), 2600);
    if (finish.xp) { const u = unl(); Object.assign(finish.xp, { lv: u.lvl, xp: u.xp | 0 }); LS.set('lastXp', finish.xp); applyFeat(); }
    { const ca = chestTotal(); finish.chest = { n: Math.max(0, ca - cb), pts: ch.chp ? ch.chp.add : 0 }; renderChestBadge(); } // показываем в итогах партии
    renderDailyCard();
    stat('f_' + statMode()); statOnce('sf1', 'f1');
    const m = S.mode === 'net' ? 'net' : hasBots() ? 'bot' : S.players.length > 2 ? 'group' : 'local';
    saveGame(m, bot, mi, w, t);
    if (mi >= 0) { const k = m === 'group' ? 'local' : m, a = st.mm[k] = Object.assign(MM0(), st.mm[k]); a.g++; if (mi === w) a.w++; a.pts += t[mi]; a.best = Math.max(a.best, t[mi]); if (S.sc[mi].yz === 50) a.yz++; }
    S.players.forEach((p, i) => {
      const r = st.p[ids[i]] = Object.assign({ g: 0, w: 0, best: 0, yz: 0, pts: 0 }, st.p[ids[i]]);
      r.name = p.name; if (p.bot) r.bot = p.bot; if (S.mode === 'net' && p.id === NET.uid) r.me = 1;
      r.g++; r.pts += t[i]; r.best = Math.max(r.best, t[i]); if (S.sc[i].yz === 50) r.yz++; if (i === w) r.w++;
      st.top.push({ s: t[i], id: ids[i], n: p.name, d: Date.now(), m, k: S.players.length, ...(p.bot ? { b: 1 } : {}) });
    });
    st.top.sort((a, b) => b.s - a.s); st.top = st.top.slice(0, 30);
    const h = st.h[key] = Object.assign({ w: {}, d: 0, g: 0 }, st.h[key]); h.g++; h.t = Date.now();
    if (w >= 0) h.w[ids[w]] = (h.w[ids[w]] || 0) + 1; else h.d++;
    LS.set('stats', st);
  }
  const sv = ST(), h = sv.h[key] || { w: {} };
  const line = S.players.map((p, i) => `${esc(p.name)} <span style="display:inline;font-size:inherit;color:var(--acc)">${h.w[ids[i]] || 0}</span>`).join(' : ');
  // по сети вдвоём — общий счёт с другом по всем устройствам
  const opp = S.mode === 'net' && S.players.length === 2 ? S.players.find(p => p && p.id !== NET.uid) : null, hh = opp ? h2h(opp.id) : null;
  const line2 = hh && hh.a + hh.b + hh.d ? `Ты <span style="display:inline;font-size:inherit;color:var(--acc)">${hh.a}</span> : <span style="display:inline;font-size:inherit;color:var(--acc)">${hh.b}</span> ${esc(opp.name)}` : line;
  const botWon = w >= 0 && !!S.players[w].bot;
  const rec = !botWon && t[w] != null && t[w] >= (sv.top.filter(x => !x.b && !(sv.p[x.id] || {}).bot).map(x => x.s)[0] || 0) && sv.top.filter(x => x.s === t[w]).length === 1 ? `<div class="newrec">${ico('star')}Новый рекорд</div>` : '';
  const mine = S.players.findIndex((p, i) => meAt(i)), solo = S.mode === 'net' || hasBots(), won = w >= 0 && (!solo || w === mine), lost = w >= 0 && !won;
  const score = S.players.length === 2 ? `<div class="score es2">${[0, 1].map(i => `<span class="${i === w || w < 0 ? 'w' : ''}"><small>${esc(S.players[i].name)}</small><b>${t[i]}</b></span>`).join('<i>:</i>')}</div>`
    : `<ol class="rank">${S.players.map((p, i) => [p, t[i]]).sort((a, b) => b[1] - a[1]).map(([p, v], j) => `<li><b>${['🥇', '🥈', '🥉', '4.'][j]}</b><span>${p.bot ? '🤖 ' : ''}${esc(p.name)}</span><em>${v}</em></li>`).join('')}</ol>`;
  const big = ts && ts.fin ? (champ < 0 ? 'Турнир: ничья!' : 'Чемпион турнира: ' + esc(S.players[champ].name)) : w < 0 ? 'Ничья!' : solo && won ? 'Победа!' : botWon ? 'Победил ' + esc(S.players[w].name) : 'Победа: ' + esc(S.players[w].name);
  const head = `<div class="eh${lost ? ' lose' : ''}"><i class="er"></i><span class="pstage" id="endPet" hidden></span><i class="ecup">${ico(lost ? 'dice' : 'trophy')}</i></div>${ts && !ts.fin ? `<div class="tlbl">Турнир · партия ${ts.done} из ${ts.n}</div>` : ''}<div class="big">${big}</div>`;
  $('#endTxt').innerHTML = `${head}${score}${rec}${ts && ts.fin ? tourPodium(ts) : ''}${xpEnd()}<div class="erw">${endTiles()}</div><div class="eask" id="endAsk"></div>${ts ? tourTable(ts) : ''}<div class="wins show"><span>${line2 !== line ? 'Счёт за всё время' : 'Счёт побед'}</span><div>${line2}</div></div>`;
  petEnd(lost ? 'sad' : 'joy');
  renderAsk(); renderRematch();
  setTimeout(() => { if (S && S.over) { renderRematch(); $('#endOv').classList.add('show'); if (botWon) { [523, 440, 392].forEach((f, i) => mallet(f, i * .16, .07, .5)); } else { sfx.win(); burst(); } setTimeout(lvClaim, 1500); } }, 700);
}

// сложность задания: одна, две или три полоски вместо цветных кружков
const dfB = i => `<u class="dfb d${i}"><s></s><s></s><s></s></u>`;
// награды партии — одинаковые плитки в одном блоке: сначала сундук, потом новые предметы, потом остальное
function endTiles() {
  const T = [], tl = (cls, attr, art, b, sm, x = '') => T.push(`<${attr ? 'button type="button"' : 'div'} class="etl ${cls}" ${attr}${attr ? ' ' : ''}style="--d:${T.length}${x}">${art}<span><b>${b}</b><small class="cut">${sm}</small>`), end = (e = '') => { T[T.length - 1] += `</span>${e}`; }, fin = () => T.map(h => h + (h.startsWith('<button') ? '</button>' : '</div>')).join('');
  const c = finish.chest, u = unl();
  if (featOpen('chests') && c && !finish.chWhy) {
    if (c.n) { const cnt = chestCnt(u), k = cnt.g ? 'g' : cnt.s ? 's' : 'w'; tl('big', 'data-act="chests"', `<i>${chestSvg(k)}</i>`, c.n > 1 ? `Сундуков: +${c.n}` : 'Новый сундук', 'Внутри предмет для коллекции', `;--ec:${CHEST[k][3]}`); end('<em>Открыть</em>'); }
  }
  (finish.gift || []).map(g => COLL.item(g.kind, g.id, u)).filter(Boolean).forEach(it => { tl('it r-' + it.r, `data-c="it:${it.k}:${it.id}"`, `<i class="cia">${COLL.art(it.k, it.id)}</i>`, esc(COLL.bare(it.k, it.name)), 'Новое в коллекции'); end(); });
  if (finish.day && finish.day.done.length && finish.day.gid === S.gid) { tl('', 'data-act="daily"', `<i class="ok">${ico('check')}</i>`, finish.day.done.length > 1 ? `Заданий дня: ${finish.day.done.length}` : 'Задание дня', finish.day.streak ? `Все на сегодня! Серия: ${finish.day.streak} ${plural(finish.day.streak, 'день', 'дня', 'дней')}` : finish.day.done.map(esc).join(' · ')); end(); }
  if (finish.spin) { tl('', 'data-act="wheel"', `<i class="gd">${ico('wheel')}</i>`, '+1 прокрут', `${wheelDay().wins} из ${WIN_SPINS} за день`); end(); }
  if (featOpen('chests') && c && !finish.chWhy && !c.n && c.pts) { const cur = chFill(u, 'w').at; tl('', 'data-act="chests"', `<i>${chestSvg('w')}</i>`, `+${c.pts} к сундуку`, `${cur} из ${CH_STEP.w}`); end(COLL.bar(cur, CH_STEP.w)); T[T.length - 1] = T[T.length - 1].replace(/<\/span>(<span class="pb.*)$/s, '$1</span>'); }
  return fin();
}
// питомец празднует или грустит вместе с тобой; сцена живёт, пока открыты итоги
function petEnd(m) {
  if (PST.end) { PST.end.dispose(); delete PST.end; } const code = myPet(), h = $('#endPet'); if (!h || !code) return; h.hidden = false;
  setTimeout(() => { if (!h.isConnected || !S || !S.over) return; petStage('end', h, code); let n = 0; const go = () => { const st = PST.end; if (!st || st.host !== h) return; if (st.pet) { st.react(m); if (m === 'joy') petHearts(st, 5, ['⭐', '✨', '🌟']); } else if (n++ < 20) setTimeout(go, 200); }; setTimeout(go, 500); }, 750);
}
new MutationObserver(() => { if (!$('#endOv').classList.contains('show') && PST.end && PST.end.shown) { PST.end.dispose(); delete PST.end; } else if (PST.end) PST.end.shown = 1; }).observe($('#endOv'), { attributes: true, attributeFilter: ['class'] });

// Таблица и пьедестал турнира
const pts = v => String(v).replace('.5', '½');
function tourTable(ts) {
  const hd = Array.from({ length: ts.n }, (_, j) => `<th>${j + 1}</th>`).join('');
  return `<div class="ttab"><div class="ttl">${ts.fin ? 'Итоги турнира' : 'Таблица турнира'}</div><table><tr><th></th>${hd}<th>Очки</th></tr>${ts.rows.map((r, k) => `<tr${k === 0 ? ' class="lead"' : ''}><td>${esc(r.p.name)}</td>${Array.from({ length: ts.n }, (_, j) => { const t = ts.games[j]; return `<td>${t ? (t[r.i] === Math.max(...t) ? '<b>' + t[r.i] + '</b>' : t[r.i]) : '·'}</td>`; }).join('')}<td class="tp">${pts(r.pts)}</td></tr>`).join('')}</table><small>Очко за каждого соперника, которого обошёл в партии; при равенстве — по сумме</small></div>`;
}
function tourPodium(ts) {
  const r = ts.rows, ord = r.length > 2 ? [r[1], r[0], r[2]] : [r[1], r[0]];
  return `<div class="podium" style="grid-template-columns:repeat(${ord.length},1fr)">${ord.map((x, k) => `<div class="pd pd${[2, 1, 3][k]}"><span>${esc(x.p.name)}</span><i>${['🥈', '🥇', '🥉'][k]}</i><b>${pts(x.pts)} ${plural(Math.ceil(x.pts), 'очко', 'очка', 'очков')}</b></div>`).join('')}</div>`;
}

/* ---------- рекорды ---------- */
const MODE = { local: 'вдвоём', group: 'группа', bot: 'с ботом', net: 'по сети' };
const LVN = Object.fromEntries(LEVELS);
function renderRecords() {
  const st = ST();
  const top = st.top.slice(0, 10).map((x, i) => `<li><b>${i + 1}</b><span>${esc(pname(st, x.id, x.n))}<small>${MODE[x.m] || ''} · ${new Date(x.d).toLocaleDateString('ru')}</small></span><em>${x.s}</em></li>`).join('');
  const ps = Object.entries(st.p).filter(([, r]) => r.g > 0).sort((a, b) => b[1].w - a[1].w || b[1].best - a[1].best);
  const rows = ps.map(([id, r]) => `<tr><td class="rn">${r.bot ? `🤖 ${esc(r.name)} <small>${LVN[r.bot] || ''}</small>` : `<button data-ren="${esc(id)}">${id === ME().id ? avHtml(ME().av, r.name, 'rav') : ''}${esc(r.name)}${r.me || id === ME().id ? ' <small>это ты</small>' : ''} <i>✎</i></button>`}</td><td>${r.g}</td><td>${r.w}</td><td>${r.best}</td><td>${Math.round(r.pts / r.g)}</td><td>${r.yz}</td></tr>`).join('');
  $('#recBody').innerHTML = ps.length ? `<div class="lbl">Лучшие партии</div><ol class="rank top">${top}</ol>
    <div class="lbl">Игроки</div><div class="rtw"><table class="rt"><thead><tr><th>Игрок</th><th>Игр</th><th>Побед</th><th>Рекорд</th><th>Сред.</th><th>ЕЦЦЫ</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="note">Счёт привязан к игроку, а не к нику. Нажми на имя, чтобы переименовать. Если переименовать в имя другого игрока — профили объединятся.</p>`
    : '<p class="note" style="text-align:center;margin:20px 0">Пока пусто. Сыграй партию — здесь появятся рекорды.</p>';
}
/* ---------- перенос счёта из старой версии (ключ wins: «имя|имя» → победы по именам) ---------- */
(function migrateWins() {
  if (LS.get('stats', null) || LS.get('winsMoved', false)) return;
  const old = LS.get('wins', null); if (!old || typeof old !== 'object') return;
  const st = STown(), byName = {};
  const pid = nm => { const k = nm.trim().toLowerCase(); if (!byName[k]) byName[k] = Object.keys(st.p).find(id => st.p[id].name.toLowerCase() === k) || newPid(); return byName[k]; };
  Object.values(old).forEach(rec => {
    if (!rec || !rec.names) return;
    const names = Object.keys(rec.names); if (names.length < 2) return;
    const g = Array.isArray(rec.games) ? rec.games.length : 0;
    const ids = names.map(nm => { const id = pid(nm); st.p[id] = Object.assign({ name: nm.slice(0, 14), g: 0, w: 0, best: 0, yz: 0, pts: 0 }, st.p[id]); return id; });
    let won = 0;
    names.forEach((nm, i) => { const w = rec.names[nm] | 0; won += w; st.p[ids[i]].g += g; st.p[ids[i]].w += w; });
    const key = ids.slice().sort().join('|'), h = st.h[key] = Object.assign({ w: {}, d: 0, g: 0, t: Date.now() }, st.h[key]);
    names.forEach((nm, i) => { h.w[ids[i]] = (h.w[ids[i]] || 0) + (rec.names[nm] | 0); });
    h.g += g; h.d += Math.max(0, g - won);
    if (Array.isArray(rec.games)) st.seen = st.seen.concat(rec.games).slice(-300);
  });
  // в полях «Один телефон» — те же профили, чтобы счёт продолжился
  const n = LS.get('names', []); if (n.length) LS.set('slots', n.map(nm => byName[String(nm).trim().toLowerCase()] || null));
  LS.set('stats', st); LS.set('winsMoved', true);
})();
/* ---------- друзья и приглашения ---------- */
const FR = { on: false, starting: null, list: {}, offF: null, offI: null, offR: null, inv: {}, req: {}, hidden: new Set() };
// Подключиться к друзьям: своя карточка, код, список и входящие приглашения
function startFriends() {
  if (FR.on) return Promise.resolve();
  if (FR.starting) return FR.starting;
  FR.starting = (async () => {
    const n = await loadNet(), me = ME();
    const code = await n.initMe(me.name, me.av, LS.get('fcode', null));
    LS.set('fcode', code); FR.on = true; pubMe.last = null; pubSoon(); pushSync();
    FR.offF = n.watchFriends(list => { FR.list = list; FR.got = 1; onFriends(); renderAsk(); if (!flPrizes.go && Object.keys(list).length) { flPrizes.go = 1; setTimeout(flPrizes, 3000); } });
    FR.offI = n.watchInvites(inv => { FR.inv = inv; renderInvite(); });
    FR.offR = n.watchFriendReqs(r => { const was = FR.req; FR.req = r; onReqs(was); renderAsk(); });
  })().catch(e => { FR.starting = null; throw e; });
  return FR.starting;
}
// заявки в друзья: входящие — с кнопками, свои — «ждут ответа»
function onReqs(was) {
  const nw = Object.keys(FR.req).filter(id => !was[id]);
  const at = S && S.over && S.mode === 'net' && $('#endOv').classList.contains('show') && nw.some(id => S.players.some(p => p && p.id === id)); // кнопка «Принять» уже на экране итогов
  if (nw.length && !at && !$('#frOv').classList.contains('show')) { const f = FR.req[nw[0]]; toast(`👋 ${f.n || 'Игрок'} хочет дружить — открой «Друзья»`); ui('message'); }
  dmBadges();
}
const frOut = () => LS.get('frOut', {}) || {};
function onFriends() {
  const ids = Object.keys(FR.list);
  { const o = frOut(); let ch = 0; ids.forEach(id => { if (o[id]) { toast(`🤝 ${FR.list[id].n || o[id].n || 'Игрок'} принял(а) заявку — теперь вы друзья`); delete o[id]; ch = 1; } }); if (ch) LS.set('frOut', o); }
  const g = gain('friend', { set: ids.length });
  if (g.length) setTimeout(() => toast('🎁 Открыто: ' + g.map(x => `${x.label.toLowerCase()} «${x.name}»`).join(', ')), 400);
  dmSync(); dmBadges(); renderOnline();
  if ($('#frOv').classList.contains('show')) renderFriends();
  if ($('#manyOv').classList.contains('show')) renderMany();
}
const seenAgo = t => { if (!t) return 'давно'; const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? 'только что' : m < 60 ? m + ' мин назад' : m < 1440 ? Math.round(m / 60) + ' ч назад' : Math.round(m / 1440) + ' дн назад'; };
// Главный экран: кто из друзей сейчас в сети — с кнопкой «Позвать»
function renderOnline() {
  const box = $('#onBox'); if (!box) return;
  const on = Object.keys(FR.list).filter(id => FR.list[id].on).slice(0, 3);
  box.hidden = !on.length || !!(S && $('#setup').style.display === 'none');
  box.innerHTML = on.length ? `<div class="onh"><i></i>${on.length > 1 ? 'Друзья в сети' : 'Друг в сети'}</div>` + on.map(id => { const f = FR.list[id], pb = pubOf(f), tt = pb && TITLES.find(x => x[0] === pb.tt && x[0] !== 'none');
    return `<div class="onr"><span class="avw on" data-fp="${esc(id)}">${avHtml(f.av, f.n)}</span><span class="frn" data-fp="${esc(id)}"><b>${crown(f.n)}${esc(f.n || 'Игрок')}</b><small>${tt ? esc(tt[1]) : 'готов(а) играть'}</small></span><button type="button" class="btn go" data-finv="${esc(id)}">🎲 Позвать</button></div>`; }).join('') + (on.length > 1 ? '<button type="button" class="mnyb" data-act="manyOn">👥 Позвать сразу нескольких</button>' : '') : '';
}
function renderFriends() {
  renderPush();
  $('#frCode').textContent = LS.get('fcode', '') || '······';
  const ids = Object.keys(FR.list).sort((a, b) => (FR.list[b].on ? 1 : 0) - (FR.list[a].on ? 1 : 0) || String(FR.list[a].n).localeCompare(String(FR.list[b].n)));
  $('#frCnt').textContent = ids.length ? ids.length : ''; $('#frMany').hidden = ids.length < 2;
  const rq = Object.keys(FR.req), out = Object.entries(frOut()).filter(([id]) => !FR.list[id]);
  $('#frReq').innerHTML = (rq.length ? `<div class="lbl">Заявки в друзья <em>${rq.length}</em></div>` + rq.map(id => { const f = FR.req[id];
      return `<div class="fr freq"><span class="avw">${avHtml(f.av, f.n)}</span><span class="frn"><b>${esc(f.n || 'Игрок')}</b><small>хочет дружить</small></span><button type="button" class="frok" data-fra="${esc(id)}">Принять</button><button type="button" class="frno frx2" data-frd="${esc(id)}" aria-label="Отклонить" title="Отклонить">✕</button></div>`; }).join('') : '')
    + (out.length ? `<div class="lbl">Ждут ответа</div>` + out.map(([id, f]) => `<div class="fr fout"><span class="avw">${avHtml(f.av, f.n)}</span><span class="frn"><b>${esc(f.n || 'Игрок')}</b><small>заявка отправлена</small></span><button type="button" class="frno" data-frc="${esc(id)}">Отменить</button></div>`).join('') : '');
  $('#frList').innerHTML = !FR.on ? '<p class="note" style="text-align:center">Подключаемся…</p>' : ids.length ? ids.map(id => {
    const f = FR.list[id];
    const pb = pubOf(f), tt = pb && TITLES.find(x => x[0] === pb.tt && x[0] !== 'none');
    return `<div class="fr"><span class="avw${f.on ? ' on' : ''}" data-fp="${esc(id)}">${avHtml(f.av, f.n)}</span><span class="frn" data-fp="${esc(id)}"><b>${crown(f.n)}${esc(f.n || 'Игрок')}</b><small>${pb && pb.lv ? `ур. ${pb.lv | 0}${petOf(pb.pe) ? ' ' + petOf(pb.pe)[1] : ''} · ` : tt ? esc(tt[1]) + ' · ' : ''}${f.on ? 'в сети' : 'был(а) ' + seenAgo(f.t)}${(hh => hh.a + hh.b ? ` · <b class="frh">⚔️ ${hh.a}:${hh.b}</b>` : '')(h2h(id))}</small></span><button type="button" class="dmb" data-fcol="${esc(id)}" aria-label="Коллекция друга">🎁</button><button type="button" class="dmb${dmUnread(id) ? ' new' : ''}" data-dm="${esc(id)}" aria-label="Написать">💬</button><button type="button" class="btn go" data-finv="${esc(id)}">Позвать</button><button type="button" class="x" data-frm="${esc(id)}" aria-label="Удалить из друзей">✕</button></div>`;
  }).join('') : '<p class="note" style="text-align:center;margin:6px 0">Пока никого. Отправь другу свой код или ссылку — он пришлёт заявку, а ты примешь.</p>';
}
/* ---------- профиль друга ---------- */
// Публичная карточка (users/uid/p): статистика, оформление и титул — видят друзья
const pubOf = f => { try { return f && f.p ? JSON.parse(f.p) : null; } catch (e) { return null; } };
let pubT = 0, fpId = null, fpMode = 'all';
function pubSoon() { clearTimeout(pubT); pubT = setTimeout(() => { pubMe(); lbSync(); }, 1500); }
function pubCard() {
  const t = myStats(), q = questInfo(), u = unl();
  const p = { g: t.g, w: t.w, best: t.best, avg: t.g ? Math.round(t.pts / t.g) : 0, yz: t.yz, st: myStyle(), tt: cfg.ttl, q: q.done, qt: q.total, d: cfg.dice, hard: u.hard | 0, net: u.net | 0,
    tour: u.tour | 0, lv: u.lvl, c: collStat(u), mm2: Object.fromEntries(Object.entries(modeStats()).map(([k, r]) => [k, [r.g, r.w, r.best, r.yz, r.avg | 0]])), ti: TITLES.filter(x => x[2] && condOpen(x[2], u)).map(x => x[0]).slice(-14), o: ownMask(u), sk: cfg.skin, v: 3, fr: myFrame(), pe: myPet(), pl: myPet() ? petLv(myPet(), u) : 0, fv: COLL.showcase(u).L.map(x => x.k + ':' + x.id) };
  return JSON.stringify(p);
}
function pubMe() {
  if (!FR.on || !net) return; const js = pubCard(); if (js === pubMe.last) return;
  net.setPub(js).then(() => { pubMe.last = js; }).catch(e => console.warn('pub', e));
}
// Сколько собрано в коллекции: [есть, всего]
const collStat = (u = unl()) => { const s = COLL.stat(u); return [s.a, s.b]; };
// личный счёт с другом: синхронный по устройствам (hw_/hl_/hd_), старые партии — из статистики этого телефона
function h2h(id) {
  const u = unl(), S2 = ST(), me = ME(), mine = new Set([me.id, ...Object.keys(S2.p).filter(k => S2.p[k].me)]), fk = 'u_' + id;
  let a = 0, b = 0, d = 0;
  Object.entries(S2.h).forEach(([k, h]) => { const ids = k.split('|'); if (ids.length !== 2 || !ids.includes(fk) || !ids.some(x => mine.has(x))) return; const my = ids.find(x => x !== fk); a += h.w[my] | 0; b += h.w[fk] | 0; d += h.d | 0; });
  return { a: Math.max(a, u['hw_' + id] | 0), b: Math.max(b, u['hl_' + id] | 0), d: Math.max(d, u['hd_' + id] | 0) };
}
function openFriendProf(id) {
  const f = FR.list[id]; if (!f) return;
  fpId = id; const p = pubOf(f), tt = p && TITLES.find(x => x[0] === p.tt && x[0] !== 'none');
  const st = p && STYLES.find(x => x[0] === p.st) ? p.st : 'base';
  $('#fpHero').dataset.ps = st; heroScene('fp', $('#fpHero'), st);
  $('#fpAv').innerHTML = avFrame(avHtml(f.av, f.n, 'bav'), p && FRAMES.some(x => x[0] === p.fr && x[0] !== 'none') ? p.fr : ''); aeHydrate($('#fpAv'));
  FPET.code = (p && petOf(p.pe)) ? p.pe : ''; petStage('fp', $('#fpPet'), FPET.code, p && p.pl);
  $('#fpName').textContent = crown(f.n) + (f.n || 'Игрок');
  $('#fpTtl').textContent = tt ? tt[1] : ''; $('#fpTtl').hidden = !tt;
  $('#fpLv').innerHTML = p ? (p.lv ? `<span class="fpc"><b>${p.lv | 0}</b>уровень · ${esc(lvName(p.lv | 0))}</span>` : '') + (FPET.code ? (x => `<span class="fpc">${x[1]} ${esc(x[2])} · ур. ${Math.max(1, Math.min(5, p.pl | 0))}</span>`)(petOf(FPET.code)) : '') : '';
  $('#fpOn').textContent = f.on ? '🟢 в сети' : 'был(а) ' + seenAgo(f.t);
  $('#fpInvB').textContent = '🎲 Позвать в игру';
  $('#fpBody').hidden = !p; $('#fpOld').hidden = !!p;
  if (!$('#fpOv').classList.contains('show')) fpMode = 'all';
  if (!p) fpMode = 'all';
  $('#fpMode').hidden = !p;
  if (p) $('#fpMode').innerHTML = PM.slice(0, 3).map(([k, n]) => `<button type="button" data-fm="${k}" class="${fpMode === k ? 'on' : ''}">${n}</button>`).join('');
  if (p) {
    const m2 = fpMode !== 'all' ? (p.mm2 ? p.mm2[fpMode] || [0, 0, 0, 0, 0] : p.mm && p.mm[fpMode] ? [p.mm[fpMode][0], p.mm[fpMode][1], p.mm[fpMode][2], p.mm[fpMode][3], p.mm[fpMode][0] ? Math.round(p.mm[fpMode][4] / p.mm[fpMode][0]) : 0] : [0, 0, 0, 0, 0]) : null;
    const mm = m2, v = mm ? { g: mm[0], w: mm[1], best: mm[2], yz: mm[3], avg: mm[4] } : p;
    $('#fpMNote').hidden = !mm; $('#fpMNote').textContent = !p.mm2 && !p.mm ? 'Друг ещё не заходил в новую версию — его статистика по режимам появится, как только он откроет игру' : mm && !mm[0] ? 'В этом режиме у друга ещё нет партий' : 'ЕЦЦЫ и средний счёт по режимам считаются с последнего обновления';
    $('#fpStats').classList.toggle('mm', !!mm);
    const pct = v.g ? Math.round(v.w / v.g * 100) : 0;
    $('#fpRing').style.setProperty('--p', pct); $('#fpPct').textContent = v.g ? pct + '%' : '—';
    $('#fpG').textContent = v.g | 0; $('#fpW').textContent = plural(v.g | 0, 'партия', 'партии', 'партий') + ' · ' + (v.w | 0) + ' ' + plural(v.w | 0, 'победа', 'победы', 'побед');
    const c = (ic, n, l) => `<div class="pst"><i>${ic}</i><b>${n}</b><span>${l}</span></div>`;
    $('#fpStats').innerHTML = c(ico('trophy'), v.best || '—', 'рекорд') + c(ico('chart'), v.avg || '—', 'в среднем') + c(ico('dice'), v.yz | 0, 'ЕЦЦЫ') + (mm ? '' : ''
      + c(ico('trophy'), p.tour | 0, 'турниры') + c(ico('users'), p.net | 0, 'побед по сети'));
    // сравнение со мной
    const t = myStats(), u = unl(), mine = { w: t.g ? Math.round(t.w / t.g * 100) : 0, best: t.best, avg: t.g ? Math.round(t.pts / t.g) : 0, yz: t.yz, tour: u.tour | 0 };
    const his = { w: pct, best: p.best | 0, avg: p.avg | 0, yz: p.yz | 0, tour: p.tour | 0 };
    let me1 = 0, he1 = 0;
    $('#fpCmp').innerHTML = `<div class="cmph"><span>Ты</span><span></span><span>${esc(f.n || 'Друг')}</span></div>` + [['w', 'Победы, %'], ['best', 'Рекорд'], ['avg', 'Средний счёт'], ['yz', 'ЕЦЦЫ'], ['tour', 'Турниры']].map(([k, l]) => {
      const a = mine[k] | 0, b = his[k] | 0, mx = Math.max(a, b, 1); if (a > b) me1++; else if (b > a) he1++;
      return `<div class="cmp"><b class="${a > b ? 'up' : ''}">${a}</b><span><em style="--a:${a / mx * 100}%;--b:${b / mx * 100}%"><i></i><i></i></em>${l}</span><b class="${b > a ? 'up' : ''}">${b}</b></div>`;
    }).join('') + `<p class="cmpv">${me1 > he1 ? '😎 Ты впереди по ' + me1 + ' из 5' : he1 > me1 ? '💪 ' + esc(f.n || 'Друг') + ' впереди по ' + he1 + ' из 5 — есть куда расти' : '🤝 Вы на равных'}</p>`;
    // витрина титулов
    const ti = (p.ti || []).map(x => TITLES.find(y => y[0] === x)).filter(Boolean);
    $('#fpTi').innerHTML = ti.length ? ti.map(x => `<span class="tchip${x[0] === p.tt ? ' on' : ''}">${esc(x[1])}</span>`).join('') : '<p class="note" style="margin:2px 0">Пока без титулов</p>';
    $('#fpTiL').hidden = !p.ti;
    $('#fpColl').innerHTML = friendColl(p);
    const d = DICE.find(x => x[0] === p.d);
    $('#fpDice').innerHTML = d && d[3] ? `<span class="fpd">${dicePrev(d[0])}Кубики «${esc(d[1])}»</span>` : '';
  }
  // наши общие партии (по сети, вдвоём)
  const { a, b, d: dr } = h2h(id), lead = a > b ? '🔥 Ты ведёшь' : a < b ? `😤 ${esc(f.n || 'Друг')} ведёт — отыграйся!` : a ? '🤝 Поровну' : '';
  $('#fpInvB').textContent = a + b + dr ? '🎲 Ещё партию' : '🎲 Позвать в игру';
  $('#fpH').innerHTML = a + b + dr ? `<div class="fph"><span>Ты</span><b>${a} : ${b}</b><span>${esc(f.n || 'Друг')}</span><small>${lead}${dr ? ` · ничьих: ${dr}` : ''}</small></div>` : '<p class="note" style="text-align:center;margin:4px 0">Вы ещё не играли друг с другом по сети. Позови — сыграйте!</p>';
  $('#fpOv').classList.add('show'); sfx.tick();
}
async function openFriends() {
  $('#reactBar').hidden = true; renderFriends(); $('#frOv').classList.add('show');
  try { await startFriends(); renderFriends(); frOutCheck(); } catch (e) { console.warn(e); $('#frList').innerHTML = stBox('off', 'Нет связи', 'Проверь интернет и попробуй ещё раз', '<button type="button" class="btn ghost" data-act="friends">Повторить</button>'); FR.starting = null; }
}
// свои заявки: убираем те, на которые уже ответили (приняли — придёт в друзья, отклонили — заявки больше нет)
async function frOutCheck() { const o = frOut(), ids = Object.keys(o); if (!ids.length || !net) return; let ch = 0;
  for (const id of ids) { if (FR.list[id]) { delete o[id]; ch = 1; continue; } if (!(await net.reqPending(id))) { delete o[id]; ch = 1; } }
  if (ch) { LS.set('frOut', o); renderFriends(); } }
async function addFriendCode(code) {
  code = (code || '').trim().toUpperCase();
  if (!/^[A-Z]{6}$/.test(code)) { toast('Код друга — 6 букв'); return; }
  try {
    await startFriends();
    const f = await net.addFriend(code, ME().name), nm = f.n || 'Игрок';
    $('#frIn').value = '';
    if (f.st === 'sent') { const o = frOut(); o[f.uid] = { n: nm, av: f.av || null, t: Date.now() }; LS.set('frOut', o); toast(`📨 Заявка отправлена. Как только ${nm} примет — появится в друзьях`); }
    else toast(f.st === 'already' ? `${nm} уже в друзьях` : `🤝 ${nm} теперь в друзьях`);
    renderFriends();
  } catch (e) {
    console.warn(e);
    toast(e && e.code === 'nofriend' ? 'Нет игрока с таким кодом' : e && e.code === 'self' ? 'Это твой код 🙂' : 'Не получилось — проверь интернет');
  }
}
/* ---------- пригласить сразу нескольких ---------- */
// Стол до 4 человек. Если комната уже ждёт игроков, мест в ней становится больше — столько, сколько человек позвали.
const MNY = { sel: new Set(), form: false, busy: false }, INVP = { code: null, ids: new Set() };
const inLobby = () => !!(S && S.mode === 'net' && NET.code && !S.over && !S.started && !ready());
const netBusy = () => !!(S && S.mode === 'net' && NET.code && !S.over && !inLobby());
const lobbyIds = () => inLobby() ? S.players.filter(Boolean).map(p => p.id) : [];
const manyMax = () => 4 - (inLobby() ? lobbyIds().length : 1);
const inviteFriend = fid => inviteMany([fid]);
async function openMany(pre, form) {
  if (netBusy()) { toast('Партия уже идёт — позови друзей после неё'); return; }
  MNY.form = !!form; MNY.sel = new Set();
  if (FR.on && !Object.keys(FR.list).length) return openFriends();
  const here = lobbyIds();
  if (pre) Object.keys(FR.list).filter(id => FR.list[id].on && !here.includes(id)).slice(0, manyMax()).forEach(id => MNY.sel.add(id));
  document.querySelectorAll('#frOv.show').forEach(o => o.classList.remove('show'));
  renderMany(); $('#manyOv').classList.add('show'); ui('tab');
  if (!FR.on) try { await startFriends(); renderMany(); } catch (e) { console.warn(e); $('#manyList').innerHTML = '<p class="note" style="text-align:center">Нет связи. Проверь интернет и открой ещё раз.</p>'; FR.starting = null; }
}
function renderMany() {
  const here = lobbyIds(), max = manyMax(), sent = INVP.code && INVP.code === NET.code ? INVP.ids : new Set();
  [...MNY.sel].forEach(id => { if (!FR.list[id] || here.includes(id)) MNY.sel.delete(id); });
  const ids = Object.keys(FR.list).sort((x, y) => (FR.list[y].on ? 1 : 0) - (FR.list[x].on ? 1 : 0) || String(FR.list[x].n).localeCompare(String(FR.list[y].n))), n = MNY.sel.size;
  $('#manySub').textContent = max < 1 ? 'За столом уже четверо' : max === 1 ? 'Осталось одно место' : `Отметь до ${max} друзей — позовём всех сразу`;
  $('#manyList').innerHTML = !FR.on ? '<p class="note" style="text-align:center">Подключаемся…</p>' : ids.length ? ids.map(id => {
    const f = FR.list[id], on = MNY.sel.has(id), h = here.includes(id);
    return `<button type="button" class="mny${on ? ' on' : ''}${!on && !h && n >= max ? ' dim' : ''}" data-mny="${esc(id)}" role="checkbox" aria-checked="${on}"${h ? ' disabled' : ''}><span class="avw${f.on ? ' on' : ''}">${avHtml(f.av, f.n)}</span><span class="frn"><b>${crown(f.n)}${esc(f.n || 'Игрок')}</b><small>${h ? 'уже за столом' : sent.has(id) ? 'приглашение отправлено' : f.on ? 'в сети' : 'был(а) ' + seenAgo(f.t)}</small></span><i class="mck">✓</i></button>`;
  }).join('') : '<p class="note" style="text-align:center">Пока нет друзей. Добавь их по коду в разделе «Друзья».</p>';
  const b = $('#manyGo'); b.disabled = !n || MNY.busy; b.textContent = MNY.busy ? 'Зовём…' : !n ? 'Выбери друзей' : n === 1 ? 'Позвать одного друга' : `Позвать ${['', '', 'двоих', 'троих'][n]}`;
}
function manyTap(id) {
  if (MNY.busy) return;
  if (MNY.sel.has(id)) MNY.sel.delete(id);
  else if (MNY.sel.size >= manyMax()) { toast('За столом максимум 4 игрока'); return; }
  else MNY.sel.add(id);
  ui('select'); renderMany();
}
// добавить места в ждущую комнату
async function growLobby(want) {
  for (let i = 0; i < 3 && inLobby() && S.players.length < want; i++) {
    const base = S.v | 0, next = toDb(S);
    next.players = next.players.slice(); next.sc = S.sc.map(x => Object.assign({}, x));
    while (next.players.length < want) { next.players.push(null); next.sc.push({}); }
    next.n = next.players.length; next.v = base + 1;
    const code = NET.code, ok = await net.commit(code, base, next);
    if (NET.code !== code) return;
    if (ok) { if (inLobby() && S.players.length < want && (S.v | 0) <= base) onState(next); return; }
    const st = await net.getState(code); if (st) onState(st); // пока звали, кто-то вошёл — берём свежее и пробуем ещё раз
  }
}
async function inviteMany(ids) {
  ids = ids.slice(0, 3); if (!ids.length || MNY.busy) return;
  if (netBusy()) { toast('Партия уже идёт — позови друзей после неё'); return; }
  const nm = id => (FR.list[id] || {}).n || 'друг';
  if (S && S.mode === 'local' && !S.over && !confirm(ids.length > 1 ? 'Начать игру по сети и позвать друзей? Текущая партия сохранится.' : 'Начать игру по сети и позвать ' + nm(ids[0]) + '? Текущая партия сохранится.')) return;
  MNY.busy = true; if ($('#manyOv').classList.contains('show')) renderMany();
  try {
    if (!inLobby()) {
      if (S) toMenu();
      const keep = netSeats; setMode('net'); netSeats = Math.min(4, Math.max(ids.length + 1, MNY.form ? keep : 2));
      try { await host(); } finally { netSeats = keep; }
      if (!NET.code) return;
    }
    if (INVP.code !== NET.code) { INVP.code = NET.code; INVP.ids = new Set(); }
    const here = lobbyIds(), wait = new Set([...INVP.ids, ...ids].filter(id => !here.includes(id)));
    await growLobby(Math.min(4, here.length + wait.size));
    if (!inLobby()) { toast('Партия уже началась — позови друзей после неё'); return; }
    const code = NET.code, res = await Promise.allSettled(ids.map(id => net.invite(id, code, ME().name)));
    const ok = ids.filter((_, i) => res[i].status === 'fulfilled'), bad = ids.filter((_, i) => res[i].status !== 'fulfilled');
    ok.forEach(id => { INVP.ids.add(id); if (!(FR.list[id] || {}).on) pushSend('invite', id, code); });
    if (!ok.length) throw res[0].reason;
    toast((ok.length > 1 ? 'Приглашения отправлены: ' : 'Приглашение отправлено: ') + ok.map(nm).join(', ') + (bad.length ? `. Не получилось: ${bad.map(nm).join(', ')}` : ''));
    MNY.sel.clear();
  } catch (e) { console.warn(e); toast('Не получилось позвать — проверь интернет'); }
  finally { MNY.busy = false; MNY.form = false; if (NET.code) ['#frOv', '#manyOv'].forEach(s => $(s).classList.remove('show')); else if ($('#manyOv').classList.contains('show')) renderMany(); }
}
// Входящее приглашение — плашка сверху на любом экране
function renderInvite() {
  const now = Date.now(), list = Object.entries(FR.inv).filter(([from, x]) => x && x.room && !FR.hidden.has(from + x.t) && now - (x.t || 0) < 15 * 6e4 && !(NET.code === x.room) && !LS.get('invDone', []).includes(x.room));
  const bar = $('#invBar');
  if (!list.length) { bar.hidden = true; return; }
  const [from, x] = list.sort((a, b) => b[1].t - a[1].t)[0], f = FR.list[from] || {};
  bar.innerHTML = `${avHtml(f.av, x.n)}<span><b>${esc(x.n || f.n || 'Друг')}</b><small>зовёт в игру</small></span><button type="button" class="btn" data-ijoin="${esc(from)}">Играть</button><button type="button" class="x" data-ino="${esc(from)}" aria-label="Отказаться">✕</button>`;
  bar.hidden = false; sfx.tick(); vib(30);
}
async function acceptInvite(from) {
  const x = FR.inv[from]; if (!x) return;
  $('#invBar').hidden = true; FR.hidden.add(from + x.t);
  net.dropInvite(from).catch(() => {});
  if (S && S.mode === 'local' && !S.over && !confirm('Перейти в игру по сети? Текущая партия сохранится.')) return;
  document.querySelectorAll('.ov.show').forEach(o => o.classList.remove('show'));
  if (S) toMenu();
  setMode('net'); enterRoom.fromInv = true; join(x.room);
}
function declineInvite(from) { const x = FR.inv[from]; if (x) FR.hidden.add(from + x.t); $('#invBar').hidden = true; net && net.dropInvite(from).catch(() => {}); renderInvite(); }
async function shareFriendCode() {
  const code = LS.get('fcode', ''); if (!code) return;
  const url = location.origin + location.pathname + '?friend=' + code;
  const text = 'Добавь меня в друзья в ЕЦЦЫ — код ' + code;
  if (navigator.share) { try { await navigator.share({ title: 'ЕЦЦЫ', text, url }); } catch (e) {} }
  else { try { await navigator.clipboard.writeText(text + ' ' + url); toast('Ссылка скопирована'); } catch (e) { toast('Код: ' + code); } }
}

/* ---------- экран профиля ---------- */
function renderMeBtn() { const me = ME(); $('#meBtn').innerHTML = avHtml(me.av, me.name, 'mav'); renderLvBadge(); }
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c;
function myStats() {
  const st = ST(), me = ME(), mine = Object.entries(st.p).filter(([id, r]) => id === me.id || r.me).map(([, r]) => r);
  const t = mine.reduce((a, r) => { ['g', 'w', 'yz', 'pts'].forEach(f => a[f] += r[f] || 0); a.best = Math.max(a.best, r.best || 0); return a; }, { g: 0, w: 0, yz: 0, pts: 0, best: 0 });
  const ids = new Set([me.id, ...Object.keys(st.p).filter(k => st.p[k].me)]);
  t.top = st.top.filter(x => ids.has(x.id)).slice(0, 5);
  return t;
}
let profMode = 'all'; // вкладки статистики: всё, по сети, с ботом
// Статистика по режимам: партии и победы — из истории встреч (считается и для старых партий), рекорд — из лучших партий,
// ЕЦЦЫ и средний счёт — из раздельного счёта (ведётся с обновления)
function modeStats() {
  const st = ST(), me = ME(), mine = new Set([me.id, ...Object.keys(st.p).filter(k => st.p[k].me)]);
  const r = { net: MM0(), bot: MM0(), local: MM0() };
  Object.entries(st.h).forEach(([k, h]) => {
    const ids = k.split('|'), my = ids.find(x => mine.has(x)); if (!my) return;
    const m = ids.some(x => x.startsWith('bot_')) ? 'bot' : ids.some(x => x.startsWith('u_')) ? 'net' : 'local';
    r[m].g += h.g | 0; r[m].w += (h.w || {})[my] | 0;
  });
  st.top.forEach(x => { if (!mine.has(x.id)) return; const m = x.m === 'group' ? 'local' : x.m; if (r[m]) r[m].best = Math.max(r[m].best, x.s | 0); });
  Object.entries(st.mm || {}).forEach(([m, a]) => { if (!r[m]) return; r[m].yz = a.yz | 0; r[m].best = Math.max(r[m].best, a.best | 0); r[m].avg = a.g ? Math.round(a.pts / a.g) : 0; r[m].g = Math.max(r[m].g, a.g | 0); r[m].w = Math.max(r[m].w, a.w | 0); });
  return r;
}
const PM = [['all', 'Всё'], ['net', 'По сети'], ['bot', 'С ботом']];
function renderProfile() {
  const me = ME(), all = myStats(), u = unl(), acc = LS.get('acct', null), pm = profMode;
  const t = pm === 'all' ? all : modeStats()[pm];
  $('#profMode').innerHTML = PM.map(([k, n]) => `<button type="button" data-pm="${k}" class="${pm === k ? 'on' : ''}">${n}</button>`).join('');
  $('#profAv').innerHTML = avFrame(avHtml(me.av, me.name, 'bav'), myFrame()); aeHydrate($('#profAv'));
  petStage('prof', $('#profPet'), myPet());
  { const h = document.querySelector('#profOv .phero'); h.dataset.ps = myStyle(); heroScene('prof', h, myStyle()); }
  $('#profLv').innerHTML = lvProfHtml(u);
  const tt = myTitle(); $('#profTtl').textContent = tt || '＋ Выбрать титул'; $('#profTtl').classList.toggle('empty', !tt);

  $('#profName').value = me.name; $('#profNameT').textContent = crown(me.name) + (me.name || 'Игрок');
  $('#profAcc').textContent = acc ? acc.email : 'Прогресс только на этом устройстве';
  $('#profCta').hidden = !!acc;
  const pct = t.g ? Math.round(t.w / t.g * 100) : 0;
  $('#profRing').style.setProperty('--p', pct); $('#profPct').textContent = t.g ? pct + '%' : '—';
  $('#profG').textContent = t.g; $('#profW').textContent = `${['партия', 'партии', 'партий'][t.g % 10 === 1 && t.g % 100 !== 11 ? 0 : t.g % 10 >= 2 && t.g % 10 <= 4 && (t.g % 100 < 10 || t.g % 100 >= 20) ? 1 : 2]} · ${t.w} ${t.w % 10 === 1 && t.w % 100 !== 11 ? 'победа' : t.w % 10 >= 2 && t.w % 10 <= 4 && (t.w % 100 < 10 || t.w % 100 >= 20) ? 'победы' : 'побед'}`;
  const c = (ic, n, l) => `<div class="pst"><i>${ic}</i><b>${n}</b><span>${l}</span></div>`;
  $('#profStats').innerHTML = c(ico('trophy'), t.best || '—', 'рекорд') + c(ico('chart'), (pm === 'all' ? (t.g ? Math.round(t.pts / t.g) : 0) : t.avg) || '—', 'в среднем') + c(ico('dice'), t.yz, 'ЕЦЦЫ');
  $('#profExtra').innerHTML = pm === 'all' ? c(ico('trophy'), u.tour | 0, 'турниры') + c(ico('flame'), streakNow(), 'серия заданий') + c(ico('cal'), visitNow(), 'входы подряд') : '';
  $('#profMNote').hidden = pm === 'all'; $('#profMNote').textContent = t.g ? 'ЕЦЦЫ и средний счёт по режимам считаются с последнего обновления' : 'В этом режиме ещё нет партий';
  $('#profBotsW').hidden = !(pm === 'all' || pm === 'bot');
  renderGames(pm); renderVit(u);
  // по сети — счёт с каждым соперником (партии вдвоём)
  if (pm === 'net') {
    const sv = ST(), mine = new Set([me.id, ...Object.keys(sv.p).filter(k => sv.p[k].me)]), rows = {};
    Object.entries(sv.h).forEach(([k, h]) => { const ids = k.split('|'); if (ids.length !== 2) return; const my = ids.find(x => mine.has(x)), op = ids.find(x => x !== my && x.startsWith('u_')); if (!my || !op) return;
      const r = rows[op] = rows[op] || { a: 0, b: 0, t: 0 }; r.a += (h.w || {})[my] | 0; r.b += (h.w || {})[op] | 0; r.t = Math.max(r.t, h.t || 0); });
    const list = Object.entries(rows).sort((x, y) => y[1].t - x[1].t).slice(0, 8);
    $('#profH2H').hidden = !list.length;
    $('#profH2Hl').innerHTML = list.map(([id, r]) => { const f = FR.list[id.slice(2)]; return `<div><span>${crown(f ? f.n : pname(sv, id))}${esc(f ? f.n : pname(sv, id, 'Соперник'))}</span><b><em>${r.a}</em> : ${r.b}</b></div>`; }).join('');
  } else $('#profH2H').hidden = true;
  $('#profMore').hidden = $('#profH2H').hidden && $('#profBotsW').hidden && pm !== 'all';
  const LC = { easy: '#3ddc97', normal: '#ffb020', hard: '#ff4d4f', master: '#a66bff' };
  $('#profBots').innerHTML = LEVELS.map(([lv, n]) => `<div><i style="--c:${LC[lv] || 'var(--acc)'}"></i><b>${u[lv] | 0}</b><span>${n.toLowerCase()}</span></div>`).join('');
  renderColl();
  $('#profNote').textContent = LS.get('acct', null) ? 'Всё сохраняется в аккаунте ☁️ — на всех твоих устройствах. Аватарку видят соперники в игре по сети.' : 'Аватарку видят соперники в игре по сети.';
}
// витрина, сборка и достижения в своём профиле
function renderVit(u) {
  if (!featOpen('coll', u)) { $('#profVit').innerHTML = $('#profSum').innerHTML = ''; return; }
  const v = COLL.showcase(u), s = COLL.stat(u), q = questInfo(u), sc = SECRET.filter(x => u['m_' + x[0]] | 0);
  $('#profVit').innerHTML = v.L.length ? `<div class="chd"><b>Витрина</b><small>${v.own ? 'Её видят друзья' : 'Отметь любимое звёздочкой'}</small></div>${COLL.expo(v.L)}` : '';
  // сначала пройденные до конца, потом секретные, потом начатые — до четырёх
  const best = [...q.list.filter(x => x.done).slice(-3).reverse().map(x => ({ ic: x.ic, n: x.name, s: 'Пройдено', mx: 1 })), ...sc.map(x => ({ ic: x[1], n: x[2], s: 'Секретное', mx: 1 })), ...q.list.filter(x => !x.done && x.tiers.some(t => t.ok)).map(x => ({ ic: x.ic, n: x.name, s: `Ступень ${x.tiers.filter(t => t.ok).length} из ${x.tiers.length}` }))].slice(0, 4);
  $('#profSum').innerHTML = `<div class="chd"><b>Коллекция</b><small>${s.a} из ${s.b} · ${Math.floor(s.a / s.b * 100)}%</small></div>${COLL.sumBars(s.by, 'cat')}
    <div class="chd"><b>Достижения</b><small>${q.done + sc.length} из ${q.total + SECRET.length}</small></div><div class="pach">${best.map(x => `<button type="button" data-c="cat:quest" class="${x.mx ? 'mx' : ''}"><i>${x.ic}</i><b>${esc(x.n)}</b><small>${x.s}</small></button>`).join('')}</div>
    <button type="button" class="cln" data-c="cat:quest">${ico('trophy')}<span><b>${best.length ? 'Все достижения' : 'Первые достижения ждут'}</b>${COLL.bar(q.done + sc.length, q.total + SECRET.length)}</span>${ico('right')}</button>`;
}
// 🤫 стикеры в реакциях — пасхалка для своих: открываются, если хоть раз назваться «Олександр»
const stkOpen = () => (unl().stk | 0) > 0;
function stkEgg(nm) { if (/^олександр$/i.test((nm || '').trim()) && !stkOpen()) { gain('stk', { set: 1 }); setTimeout(() => toast('🤫 Свои узнают своих. В реакциях открылись стикеры'), 600); } }
/* ---------- окно аватарки: фото · эмодзи · живые · обводка · питомец ---------- */
let avTab = 'emoji';
function setAva(code) { const a = AVA.find(x => x[0] === code); if (!a || !avaOpen(a)) return; setMe({ av: AAV + code }); afterAv(); }
function setFrame(id) { const f = FRAMES.find(x => x[0] === id); if (!f || !frameOpen(f)) return; cfg.frame = id; LS.set('cfg', cfg); pubSoon(); afterAv(); }
function setPet(code) { if (code && !petOwn(code)) return; cfg.pet = code || ''; LS.set('cfg', cfg); pubSoon(); afterAv(); renderPetGame(); renderPetHome(); }
function afterAv() { if ($('#edOv').classList.contains('show')) renderEdit(); renderProfile(); renderMeBtn(); pushAv(); if ($('#avOv').classList.contains('show')) renderAvOv(); if ($('#collOv').classList.contains('show')) renderColl(); ui('select'); }
function avGrid(tab) {
  const u = unl(), me = ME();
  if (tab === 'emoji') return `<div class="avgrid emo">${EMAV.map(e => `<button type="button" data-avs="${e}" class="${me.av === EAV + e ? 'on' : ''}"><i>${e}</i></button>`).join('')}</div>`;
  if (tab === 'live') return `<div class="avgrid cg k-ava">${COLL.items('ava', u).sort((a, b) => b.open - a.open).map(x => COLL.card(x, { u, cmd: x.open ? 'eq' : 'it' })).join('')}</div>`;
  return `<div class="avact"><button type="button" class="btn" data-act="avPick">Загрузить фото</button>${me.av && !me.av.startsWith(EAV) && !me.av.startsWith(AAV) ? '<button type="button" class="btn ghost" data-act="avRm">Убрать фото</button>' : ''}${me.av ? '<button type="button" class="btn ghost" data-act="avRm">Без аватарки — буква имени</button>' : ''}</div><p class="avnote">Фото сжимается до маленького квадрата — его видят соперники и друзья.</p>`;
}
function renderAvOv() {
  const me = ME(), T = [['emoji', 'Эмодзи'], ['photo', 'Фото']]; if (avTab !== 'photo') avTab = 'emoji';
  $('#avTabs').innerHTML = T.map(([k, n]) => `<button type="button" data-avt="${k}" class="${avTab === k ? 'on' : ''}">${n}</button>`).join('');
  $('#avPrevA').innerHTML = avFrame(avHtml(me.av, me.name, 'bav'), myFrame()); aeHydrate($('#avPrevA'));
  $('#avBody').innerHTML = avTab === 'emoji' ? `<div class="chd"><b>Живые</b></div>${avGrid('live')}<div class="chd"><b>Обычные</b></div>${avGrid('emoji')}` : avGrid('photo');
}
// Дата рождения — три списка: системный календарь на iPhone сам подставляет сегодняшний день
const BD_MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'], BD_MAX = () => new Date().getFullYear() - 3;
function bdOk(v) { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); if (!m) return ''; const d = new Date(+m[1], m[2] - 1, +m[3]); return +m[1] >= 1930 && +m[1] <= BD_MAX() && d.getMonth() === m[2] - 1 && d.getDate() === +m[3] ? v : ''; }
function bdFill(box, v) {
  const p = (bdOk(v) || '--').split('-'), op = (a, cur, ph) => `<option value=""${cur ? '' : ' selected'}>${ph}</option>` + a.map(([x, n]) => `<option value="${x}"${x === cur ? ' selected' : ''}>${n}</option>`).join(''), z = n => String(n).padStart(2, '0');
  box.innerHTML = `<select data-bd="d" aria-label="День">${op(Array.from({ length: 31 }, (_, i) => [z(i + 1), i + 1]), p[2], 'День')}</select><select data-bd="m" aria-label="Месяц">${op(BD_MON.map((n, i) => [z(i + 1), n]), p[1], 'Месяц')}</select><select data-bd="y" aria-label="Год">${op(Array.from({ length: BD_MAX() - 1929 }, (_, i) => [String(BD_MAX() - i), BD_MAX() - i]), p[0], 'Год')}</select>`;
}
const bdRead = box => { const g = k => box.querySelector(`[data-bd=${k}]`).value; return g('d') && g('m') && g('y') ? g('y') + '-' + g('m') + '-' + g('d') : ''; };
function bdChange(box) { const v = bdRead(box); if (!v) return; if (!bdOk(v)) { box.classList.add('bad'); toast('Такой даты нет — проверь день и месяц'); return; } box.classList.remove('bad'); setMe({ bd: v }); }
const SEX = [['m', '👨 Мужской'], ['f', '👩 Женский'], ['', 'Не скажу']];
const sexSeg = cur => SEX.map(([k, n]) => `<button type="button" data-sex="${k}" class="${(cur || '') === k ? 'on' : ''}">${n}</button>`).join('');
// на приветствии пол ещё не выбран — ничего не подсвечиваем
const sexPick = cur => cur == null ? sexSeg('?') : sexSeg(cur);
function renderEdit() {
  const me = ME(), u = unl();
  $('#edAv').innerHTML = avFrame(avHtml(me.av, me.name, 'bav'), myFrame()); aeHydrate($('#edAv'));
  $('#edSex').innerHTML = sexSeg(me.sex); if (!$('#edOv').classList.contains('show')) bdFill($('#edBd'), me.bd);
  $('#edCos').innerHTML = featOpen('coll', u) ? `<div class="chd"><b>Оформление</b></div>${COLL.slots(['pet', 'frame', 'style', 'title'].filter(k => k !== 'pet' || featOpen('pets', u)), u)}` : '';
}
function openEdit() { renderEdit(); $('#edOv').classList.add('show'); }
// день рождения: раз в год серебряный сундук
function bdayCheck() {
  const me = ME(); if (!bdOk(me.bd)) return; const d = new Date(), md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  if (me.bd.slice(5) !== md || LS.get('bdGift', 0) === d.getFullYear()) return;
  LS.set('bdGift', d.getFullYear()); gain('cs', { add: 1 }); renderChestBadge();
  setTimeout(() => { toast('🎂 С днём рождения! Держи серебряный сундук 🎁'); const i = ANIM.findIndex(a => a[0] === 'party'); if (i >= 0 && !inGame()) playAnim(i); }, 1500);
}
function openAvOv(tab) { if (tab) avTab = tab; saveProfName(); renderAvOv(); $('#avOv').classList.add('show'); }
// питомец в игре: сидит на краю стола, подпрыгивает на бросок, радуется ЕЦЦЫ, засыпает без дела
// ---------- живой 3D-питомец ----------
const PET_HOME = ['ждёт новую партию', 'охраняет твои кубики', 'считает очки за тебя', 'верит в ЕЦЦЫ', 'хочет, чтобы его погладили', 'болеет за тебя'];
const PST = {}; // сцены: home — низ шапки, game — бортик лотка, prof — рядом с аватаркой, fp — профиль друга
const petNight = () => { const h = new Date().getHours(); return h >= 23 || h < 7; };
const PZONE = { home: () => $('#setup .hero'), game: () => $('#game .tray'), prof: () => $('#profOv .phero'), end: () => $('#endOv .eh'), fp: () => $('#fpOv .phero') };
const PCFG = { home: { roam: .9, size: .76, night: petNight }, game: { roam: .55, size: .84, eco: 1 }, end: { roam: 0, size: .84 }, card: { roam: 0, size: .66 }, prof: { roam: 0, size: .68, still: 1, night: petNight }, fp: { roam: 0, size: .68, still: 1 }, hatch: { roam: 0, size: .8 }, item: { roam: 0, size: .78 } };
function petStage(k, host, code, lv) {
  if (!host) return; const x = petOf(code); host.dataset.plv = x ? (k === 'fp' ? Math.max(1, Math.min(5, lv | 0)) : petLv(code)) : '';
  host.hidden = !x; host.dataset.emo = x ? x[1] : ''; host.setAttribute('aria-label', x ? 'Питомец: ' + x[2] : '');
  if (!x) { if (PST[k]) PST[k].set(null); return; }
  if (!PST[k] || PST[k].host !== host) { if (PST[k]) PST[k].dispose(); PST[k] = new PetStage(host, PCFG[k]); }
  PST[k].lv = +host.dataset.plv || 1; PST[k].set(x[3]);
  const pp = pvUrl('pet-' + x[3]); if (pp) loadImg(pp).then(() => { host.style.setProperty('--pp', `url("${pp}")`); host.classList.add('pp'); }, () => {}); // пока 3D едет — картинка того же питомца
}
// живой питомец в карточке уровня; при перерисовке коллекции сцену переносим, а не создаём заново
function petCard() {
  let h = $('#plvPet'); const st = PST.card; if (!h || COLL.cat !== 'pet' || !$('#collOv').classList.contains('show')) { if (st) { st.dispose(); delete PST.card; } return; }
  if (st && st.host !== h) { h.replaceWith(st.host); h = st.host; } petStage('card', h, myPet());
}
function renderPetHome() { const run = () => petStage('home', $('#homePet'), myPet()); myPet() ? setTimeout(run, 400) : run(); }
function renderPetGame() { petStage('game', $('#gPet'), S ? myPet() : ''); }
function petHearts(st, n = 3, ch = ['💖', '💕', '✨']) {
  const r = st && st.screen(); if (!r) return;
  for (let i = 0; i < n; i++) setTimeout(() => { const h = document.createElement('i'); h.className = 'pheart'; h.textContent = ch[i % ch.length];
    h.style.left = r.x + 'px'; h.style.top = r.top + 'px'; h.style.setProperty('--dx', (Math.random() * 50 - 25) + 'px'); document.body.appendChild(h); setTimeout(() => h.remove(), 1200); }, i * 110);
}
function petBubble(st, txt) {
  const r = st && st.screen(); if (!r) return; document.querySelectorAll('.pbub').forEach(b => b.remove());
  const b = document.createElement('div'); b.className = 'pbub'; b.innerHTML = txt; b.style.left = Math.max(70, Math.min(innerWidth - 70, r.x)) + 'px'; b.style.top = r.top - 8 + 'px';
  document.body.appendChild(b); setTimeout(() => b.classList.add('out'), 2300); setTimeout(() => b.remove(), 2700);
}
// касание: гладим. 3 касания подряд — трюк
function petPat(k, code) {
  const st = PST[k]; if (!st || !st.pet) return; const x = petOf(code || (k === 'fp' ? FPET.code : myPet())); if (!x) return;
  const was = st.sleeping, n = petPat.n = (Date.now() - (petPat.t || 0) < 900 ? (petPat.n || 0) + 1 : 1); petPat.t = Date.now();
  if (n >= 3) { petPat.n = 0; const tn = trickName(st.react('trick')); if (tn) petBubble(st, `<b>${tn}!</b>`); petHearts(st, 6, ['⭐', '✨', '💫']); ui('reward'); vib([20, 40, 20]); }
  else { st.react('pat'); petHearts(st, 2 + (n > 2)); const now = Date.now(); if (now - (petPat.s || 0) > 700) { petPat.s = now; if (x[0] === '1f431' && n === 1) playFile('pet-meow', .6); else ui('select'); } vib(12); }
  if (n === 1 && k !== 'game' && k !== 'end') petBubble(st, `<b>${esc(x[2])}</b> ${was ? 'проснулся и рад тебе' : k === 'fp' ? 'машет тебе' : PET_HOME[(new Date().getDate() + (petPat.k = (petPat.k | 0) + 1)) % PET_HOME.length]}`);
}
const FPET = { code: '' };
// события игры → настроение питомца в лотке
function petMood(m) { const st = PST.game; if (!st || !st.pet) return; st.react(m === 'hop' ? 'yes' : m === 'dance' ? 'joy' : m); if ((m === 'joy' || m === 'dance') && petLv(myPet()) >= 2) petHearts(st, 5, ['⭐', '🌟', '✨']); }
// ур. 4+: питомец иногда сам рассыпает искры
setInterval(() => { if (document.hidden || Math.random() < .5) return; ['home', 'game'].forEach(k => { const st = PST[k]; if (st && st.pet && !st.host.hidden && +st.host.dataset.plv >= 4 && st.host.getBoundingClientRect().width) petHearts(st, 3, ['✨', '💫', '✨']); }); }, 14000);
// касание питомца не должно бросать кубики/открывать что-то под ним
let petDown = null, petClk = 0;
document.addEventListener('pointerdown', e => { petDown = null;
  for (const k of ['fp', 'prof', 'end', 'game', 'home']) { const st = PST[k], z = PZONE[k](); if (st && st.pet && !st.host.hidden && z && z.contains(e.target) && st.hit(e.clientX, e.clientY)) { petDown = k; e.stopPropagation(); return; } } }, true);
document.addEventListener('pointerup', e => { if (!petDown) return; e.stopPropagation(); const k = petDown; petDown = null; petClk = Date.now(); petPat(k); }, true);
document.addEventListener('click', e => { if (Date.now() - petClk < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
/* ---------- общий рейтинг: неделя и месяц ----------
   Очки = сумма 5 лучших партий за период (против бота или по сети; «один телефон» не считается).
   Топ-3 прошлой недели/месяца получают сундуки и титул — забирают при следующем входе. Время периодов — UTC. */
const DAYMS = 864e5;
function perKey(k, d = new Date()) {
  if (k === 'm') return 'm' + d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())), dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn);
  const y = t.getUTCFullYear(); return 'w' + y + '-' + String(Math.ceil(((t - Date.UTC(y, 0, 1)) / DAYMS + 1) / 7)).padStart(2, '0');
}
function perEnd(k, d = new Date()) {
  if (k === 'm') return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); return t + (8 - (new Date(t).getUTCDay() || 7)) * DAYMS;
}
const LB_PRIZE = { w: [[{ cg: 1, cs: 1, lbw: 1, lbw1: 1 }, 'золотой и серебряный сундук + титул «Чемпион недели»'], [{ cg: 1, lbw: 1 }, 'золотой сундук + титул «Призёр недели»'], [{ cs: 1, lbw: 1 }, 'серебряный сундук + титул «Призёр недели»']],
  m: [[{ cg: 2, cs: 1, lbm: 1, lbm1: 1 }, '2 золотых и серебряный сундук + титул «Чемпион месяца»'], [{ cg: 1, cs: 1, lbm: 1 }, 'золотой и серебряный сундук + титул «Призёр месяца»'], [{ cg: 1, lbm: 1 }, 'золотой сундук + титул «Призёр месяца»']] };
const lbCounts = () => S && (S.mode === 'net' || S.players.some(p => p && p.bot));
const lbAv = () => { const a = ME().av || ''; return a.length <= 40 ? a : ''; };
const lbRow = r => ({ n: (ME().name || 'Игрок').slice(0, 30), a: lbAv(), s: r.top.reduce((a, b) => a + b, 0), b: r.top[0] || 0, g: Math.min(2000, r.g) });
function lbGame() {
  if (!lbCounts() || lbGame.gid === S.gid) return; lbGame.gid = S.gid;
  const me = S.players.findIndex((p, i) => meAt(i)); if (me < 0) return; const sc = total(S.sc[me]); if (!(sc >= 0)) return;
  const L = LS.get('lb', {}); L.pl = L.pl || []; L.gs = L.gs || []; if (L.gs.includes(S.gid)) return; L.gs = L.gs.concat(S.gid).slice(-60); // партия идёт в рейтинг один раз, даже если в законченную зайти заново
  for (const k of ['w', 'm']) { const key = perKey(k); let r = L[k]; if (!r || r.k !== key) r = { k: key, top: [], g: 0 };
    r.g++; r.top = r.top.concat(Math.min(375, sc)).sort((a, b) => b - a).slice(0, 5); L[k] = r; if (!L.pl.includes(key)) L.pl = L.pl.concat(key).slice(-8); }
  LS.set('lb', L); lbSync(true);
  setTimeout(() => { const e = $('#endTxt'); if (!e || e.querySelector('.lbend') || !featOpen('lb')) return; const w = L.w, pts = w.top.reduce((a, b) => a + b, 0);
    const g = e.querySelector('.erw'); if (g) g.insertAdjacentHTML('beforeend', `<button type="button" class="etl lbend" data-act="lb"><i class="gd">${ico('trophy')}</i><span><b>Рейтинг недели</b><small>${pts} ${plural(pts, 'очко', 'очка', 'очков')}</small></span></button>`); }, 900);
}
async function lbSync(force) {
  const L = LS.get('lb', null); if (!L) return;
  try { const n = await loadNet(); for (const k of ['w', 'm']) { const r = L[k]; if (r && r.k === perKey(k) && r.g) await n.lbPut(r.k, lbRow(r)); } } catch (e) { }
}
/* ---------- лига друзей: та же неделя и те же очки, но только ты и твои друзья ----------
   Призы — если играли хотя бы трое: 3 игрока — приз за 1-е место, 4 — за 1–2, 5 и больше — за 1–3. */
const FL_PRIZE = [[{ cs: 1, flw: 1 }, [], ':cs: серебряный сундук + титул «Король компании»'], [{ cw: 1 }, ['warm'], ':cw: деревянный сундук + :warm: грелка'], [{}, ['warm', 'reroll'], ':warm: грелка + :reroll: доп. бросок']];
const flPaid = n => Math.max(0, Math.min(3, n - 2)); // сколько мест получают приз при n участниках
async function flPrizes() {
  const L = LS.get('lb', {}), due = (L.pl || []).filter(p => p[0] === 'w' && p !== perKey('w') && !(L.fdone || {})[p]); if (!due.length || !Object.keys(FR.list || {}).length) return; // друзья ещё не загрузились — проверим в следующий раз
  let n; try { n = await loadNet(); } catch (e) { return; }
  for (const per of due) {
    let res; try { res = await n.lbRows(per, Object.keys(FR.list)); } catch (e) { return; }
    const i = res.top.findIndex(x => x.u === res.uid), L2 = LS.get('lb', {}); L2.fdone = Object.assign(L2.fdone || {}, { [per]: i + 1 || -1 }); LS.set('lb', L2);
    if (i < 0 || i >= flPaid(res.top.length)) continue; const [ch, inv, txt] = FL_PRIZE[i];
    if (Object.keys(ch).length) gainAll(Object.fromEntries(Object.entries(ch).map(([k, v]) => [k, { add: v }]))); inv.forEach(k => invAdd(k)); renderChestBadge();
    lbWinPop(per, i, txt, true);
  }
}
// призы за прошедшие периоды, где ты играл
async function lbPrizes() {
  setTimeout(() => flPrizes(), 4000);
  const L = LS.get('lb', {}), due = (L.pl || []).filter(p => p !== perKey(p[0]) && !(L.done || {})[p]); if (!due.length) return;
  let n; try { n = await loadNet(); } catch (e) { return; }
  for (const per of due) {
    let res; try { res = await n.lbTop(per, 3); } catch (e) { return; }
    const i = res.top.findIndex(x => x.u === res.uid); const L2 = LS.get('lb', {}); L2.done = Object.assign(L2.done || {}, { [per]: i + 1 || -1 }); LS.set('lb', L2);
    if (i < 0) continue; const [ch, txt] = LB_PRIZE[per[0]][i];
    gainAll(Object.fromEntries(Object.entries(ch).map(([k, v]) => [k, { add: v }]))); renderChestBadge();
    lbWinPop(per, i, txt);
  }
}
function lbWinPop(per, i, txt, fl) {
  const d = document.createElement('div'); d.className = 'ov show lbwin'; const medal = ['🥇', '🥈', '🥉'][i];
  d.innerHTML = `<div class="sheet"><div class="lbmed">${medal}</div><h2>${i + 1}-е место ${fl ? 'в лиге друзей' : per[0] === 'w' ? 'недели' : 'месяца'}!</h2><p class="note" style="text-align:center">${fl ? 'Ты обошёл друзей за прошлую неделю.' : 'Ты в тройке лучших общего рейтинга.'}<br>Приз: <b>${txt}</b>. Сундуки уже в «Сундуках».</p><button class="btn" data-x>Забрать</button></div>`;
  document.body.appendChild(d); ui('reward'); vib([30, 60, 30]); try { burst(); } catch (e) { }
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.remove(); });
}
const lbLeft = k => { const ms = perEnd(k) - Date.now(), dd = Math.floor(ms / DAYMS), hh = Math.floor(ms % DAYMS / 36e5), mm = Math.floor(ms % 36e5 / 6e4); return dd ? `${dd} д ${hh} ч` : hh ? `${hh} ч ${mm} мин` : `${mm} мин`; };
// состояния списков: пусто, нет связи, загрузка — одинаковые во всех окнах
const stBox = (ic, t, d, btn = '') => `<div class="stb"><i>${ico(ic)}</i><b>${t}</b><small>${d}</small>${btn}</div>`;
const skel = (n = 5) => `<ol class="lbl2 skl" role="status" aria-label="Загружаю">${'<li><b></b><i></i><span></span><em></em></li>'.repeat(n)}</ol>`;
const lbRetry = k => `<button type="button" class="btn ghost" data-act="lbTab" data-per="${k}">Повторить</button>`;
// без сети база ждёт бесконечно — через 9 секунд честно говорим, что связи нет
const inTime = (p, ms = 9000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
async function lbOpen(k = 'w') { if (!featGate('lb')) return;
  let ov = $('#lbOv'); ov.classList.add('show'); ov.dataset.per = k;
  ov.querySelectorAll('[data-act=lbTab]').forEach(b => b.classList.toggle('on', b.dataset.per === k));
  if (k === 'f') return flOpen(ov);
  const pr = LB_PRIZE[k].map((p, i) => `<li><i>${['🥇', '🥈', '🥉'][i]}</i><span>${(/титул.*$/.exec(p[1]) || [''])[0].replace(/^т/, 'Т')}</span><span class="lpz" title="${esc(p[1])}">${['g', 's', 'w'].flatMap(t => Array(p[0]['c' + t] | 0).fill(chestSvg(t))).join('')}</span></li>`).join('');
  const L = LS.get('lb', {}), r = L[k] && L[k].k === perKey(k) ? L[k] : null, myPts = r ? r.top.reduce((a, b) => a + b, 0) : 0;
  $('#lbHead').innerHTML = `<div class="lbtime">${ico('clock')}До конца ${k === 'w' ? 'недели' : 'месяца'}: <b>${lbLeft(k)}</b></div><ul class="lbpr">${pr}</ul>
    <p class="note">Очки — сумма 5 лучших партий за ${k === 'w' ? 'неделю' : 'месяц'} против бота или по сети. ${r ? `У тебя: <b>${myPts}</b> (${r.g} ${r.g === 1 ? 'партия' : r.g < 5 ? 'партии' : 'партий'}).` : 'Сыграй партию, чтобы попасть в таблицу.'}</p>`;
  const body = $('#lbBody'); body.innerHTML = skel();
  try {
    if (r) await lbSync();
    const res = await inTime(loadNet().then(n => n.lbTop(perKey(k), 50))); if (ov.dataset.per !== k) return;
    const row = (x, i) => `<li class="${x.u === res.uid ? 'me' : ''}${i < 3 ? ' p' + (i + 1) : ''}"><b>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</b>${avHtml(x.a || '', x.n || '?', 'rav')}<span>${esc(x.n || 'Игрок')}${x.u === res.uid ? ' <small>это ты</small>' : ''}<small>лучшая ${x.b | 0} · ${x.g | 0} парт.</small></span><em>${x.s | 0}</em></li>`;
    body.innerHTML = res.top.length ? `<ol class="lbl2">${res.top.map(row).join('')}</ol>${res.mine && res.place > res.top.length ? `<ol class="lbl2 mine">${row(res.mine, res.place - 1)}</ol>` : ''}`
      : stBox('trophy', 'Пока никто не сыграл', `Сыграй партию — и ты первый в рейтинге ${k === 'w' ? 'недели' : 'месяца'}`, '<button type="button" class="btn ghost" data-act="lbPlay">Сыграть</button>');
    lbChip(res);
  } catch (e) { console.warn('lb', e); if (ov.dataset.per === k) body.innerHTML = stBox('off', 'Нет связи', 'Рейтинг не загрузился. Твои очки сохранены и отправятся, когда появится интернет', lbRetry(k)); }
}
async function flOpen(ov) {
  if (!Object.keys(FR.list || {}).length && LS.get('fcode', null)) { $('#lbBody').innerHTML = skel(3); await startFriends().catch(() => {}); for (let i = 0; i < 20 && !Object.keys(FR.list || {}).length; i++) await new Promise(r => setTimeout(r, 100)); if (ov.dataset.per !== 'f') return; }
  const L = LS.get('lb', {}), r = L.w && L.w.k === perKey('w') ? L.w : null, fr = Object.keys(FR.list || {});
  $('#lbHead').innerHTML = `<div class="lbtime">${ico('clock')}До конца недели: <b>${lbLeft('w')}</b></div><ul class="lbpr">${FL_PRIZE.map((p, i) => `<li><i>${['🥇', '🥈', '🥉'][i]}</i><span>${p[2]}</span></li>`).join('')}</ul>
    <p class="note">Только ты и друзья. Очки те же, что в рейтинге недели. Призы — если сыграли хотя бы трое (чем больше компания, тем больше призовых мест).</p>`;
  const body = $('#lbBody');
  if (!fr.length) { body.innerHTML = stBox('users', 'Лига для своих', 'Добавь друзей — и соревнуйтесь своей компанией', '<button type="button" class="btn" data-act="friends">К друзьям</button>'); return; }
  body.innerHTML = skel(3);
  try {
    if (r) await lbSync();
    const res = await inTime(loadNet().then(n => n.lbRows(perKey('w'), fr))); if (ov.dataset.per !== 'f') return;
    const paid = flPaid(res.top.length), idle = fr.filter(id => !res.top.some(x => x.u === id)).map(id => FR.list[id].n || 'Друг');
    const row = (x, i) => `<li class="${x.u === res.uid ? 'me' : ''}${i < paid ? ' p' + (i + 1) : ''}"><b>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</b>${avHtml(x.a || '', x.n || '?', 'rav')}<span>${esc(x.n || 'Игрок')}${x.u === res.uid ? ' <small>это ты</small>' : ''}<small>${x.g | 0} ${plural(x.g | 0, 'партия', 'партии', 'партий')} · лучшая ${x.b | 0}</small></span><em>${x.s | 0}</em></li>`;
    body.innerHTML = (res.top.length ? `<ol class="lbl2">${res.top.map(row).join('')}</ol>` : stBox('dice', 'На этой неделе ещё никто не играл', 'Начни первым — друзья увидят твой счёт'))
      + (res.top.length && res.top.length < 3 ? `<p class="note" style="text-align:center">Нужно ещё ${3 - res.top.length} — позови друзей сыграть, и лига разыграет призы</p>` : '')
      + (idle.length ? `<p class="note" style="margin-top:8px">💤 Ещё не играли: ${idle.map(esc).join(', ')}</p>` : '');
  } catch (e) { console.warn('fl', e); if (ov.dataset.per === 'f') body.innerHTML = stBox('off', 'Нет связи', 'Лига не загрузилась. Проверь интернет', lbRetry('f')); }
}
function lbChip(res) { const c = $('#lbChip'); if (!c) return; const L = LS.get('lb', {}), r = L.w && L.w.k === perKey('w') ? L.w : null;
  $('#lbMe').textContent = res && res.place ? `ты #${res.place}` : r ? `${r.top.reduce((a, b) => a + b, 0)} очк.` : 'призы топ-3'; }
/* ---------- уровни: доступ к разделам, подарки, сцена нового уровня ---------- */
const featHave = f => !!(LS.get('lvLegacy', {}) || {})[f]; // старым игрокам привычное не прячем
function featOpen(f, u = unl()) { const x = FEAT[f]; return !x || u.lvl >= x[0] || featHave(f); }
const featSeen = () => LS.get('fseen', {}) || {};
function lvLeft(L, u = unl()) { const need = Math.max(1, lvlXp(L) - (u.xp | 0)), lo = Math.max(1, Math.ceil(need / 26)), hi = Math.max(lo, Math.ceil(need / 14)); return [lo === hi ? lo : lo + '–' + hi, hi]; }
function lockToast(f) { const x = FEAT[f], [t, hi] = lvLeft(x[0]); toast(`🔒 ${x[2]} откроется на ${x[0]} уровне. Осталось примерно ${t} ${plural(hi, 'партия', 'партии', 'партий')}`); ui('tab'); }
function featGate(f) { if (featOpen(f)) { featFirst(f); return true; } lockToast(f); return false; }
function featFirst(f) { const s = featSeen(); if (s[f]) return; s[f] = 1; LS.set('fseen', s); renderNav(); if (featHave(f)) return; const x = FEAT[f]; document.querySelectorAll('.ftip').forEach(e => e.remove()); setTimeout(() => { const o = [...document.querySelectorAll('.ov.show')].pop(), h = o && o.querySelector('.sheet h2'); if (!h) return toast(`${x[1]} ${x[2]}: ${x[3]}`);
    const e = document.createElement('div'); e.className = 'ftip'; e.textContent = `${x[1]} ${x[3]}`; (h.closest('.cht0') || h).after(e); const t = setInterval(() => { if (!o.classList.contains('show')) { clearInterval(t); e.remove(); } }, 400); }, 80); }
function applyFeat() {
  const u = unl(), R = document.documentElement; Object.keys(FEAT).forEach(f => R.classList.toggle('nf-' + f, !featOpen(f, u)));
  if (!featOpen('tour', u) && tourN) { tourN = 0; LS.set('tour', 0); try { renderTour(); } catch (e) { } }
  renderNav(u); renderLvBadge(u);
}
// нижнее меню: открытые разделы + один следующий с замком
function renderNav(u = unl()) {
  const nv = $('#bnav'); if (!nv) return; const fs = featSeen(); let next = null;
  nv.querySelectorAll(':scope > button').forEach(b => { const f = { daily: 'daily', chests: 'chests', coll: 'coll' }[b.dataset.act]; if (!f) return;
    const op = featOpen(f, u); let sm = b.querySelector('.lkn'); if (!sm) { sm = document.createElement('small'); sm.className = 'lkn'; b.appendChild(sm); }
    const nw = op && !fs[f] && !featHave(f); b.classList.toggle('lk', !op); b.classList.toggle('nw', nw); sm.textContent = op ? (nw ? 'Новое' : '') : 'Ур. ' + FEAT[f][0];
    b.hidden = !op; if (!op && (!next || FEAT[f][0] < FEAT[next][0])) next = f; });
  if (next) nv.querySelector(`:scope > [data-act=${next}]`).hidden = false;
  nv.style.gridTemplateColumns = `repeat(${[...nv.children].filter(b => !b.hidden).length},1fr)`;
}
function lvPct(u) { const L = u.lvl, a = lvlXp(L), b = lvlXp(L + 1); return Math.max(0, Math.min(100, ((u.xp | 0) - a) / (b - a) * 100)); }
function renderLvBadge(u = unl()) { const b = $('#lvBdg'), m = $('#meBtn'); if (b) b.textContent = u.lvl; if (m) m.closest('.mew').style.setProperty('--xp', lvPct(u).toFixed(1)); }
const FI = { tour: 'trophy', chests: 'chest', wheel: 'wheel', lb: 'chart', daily: 'target', coll: 'cards', pets: 'paw' }, FK = { ttl: 'tag', dice: 'dice', skin: 'palette', anim: 'spark', pst: 'image' };
function lvProfHtml(u) {
  const L = u.lvl, a = lvlXp(L), b = lvlXp(L + 1);
  const nx = Object.entries(FEAT).filter(([f]) => !featOpen(f, u)).sort((x, y) => x[1][0] - y[1][0]).slice(0, 2).map(([f, x]) => `<li><i>${FI[f] ? ico(FI[f]) : x[1]}</i><span>${x[2]}</span><em>${x[0]} уровень</em></li>`)
    .concat(Object.entries(LV_ITEM).filter(([l]) => +l > L).slice(0, 1).map(([l, it]) => `<li><i>${ico(FK[it[0]])}</i><span>${it[2].replace(/^\S+ /, '')}</span><em>${l} уровень</em></li>`)).join('');
  return `<div class="plvh"><b>${L}</b><span><strong>${lvName(L)}</strong><small>Опыт ${(u.xp | 0) - a} из ${b - a}</small><u><i style="width:${lvPct(u)}%"></i></u></span></div>${nx ? `<ul class="plvn">${nx}</ul>` : ''}<button type="button" class="plvall" data-act="lvRoad">Все награды за уровни${ico('right')}</button>`;
}
// Все награды за уровни — одной лентой: что уже получено, что дальше и сколько опыта нужно
const LV_GIFT = { 2: '🎲 Кубики на выбор: Карамель, Чернила или Нефрит', 5: ':cw: Деревянный сундук', 6: ':wheel: Бесплатный прокрут колеса', 7: ':egg: Яйцо питомца', 9: ':cs: Серебряный сундук' };
const LV_MAX = 30;
function lvRoadHtml(u = unl()) {
  const L = u.lvl, xp = u.xp | 0, rows = [];
  for (let l = 2; l <= LV_MAX; l++) {
    const it = [];
    Object.values(FEAT).filter(f => f[0] === l).forEach(f => it.push(`${f[1]} Открывается «${f[2]}»`));
    if (LV_GIFT[l]) it.push(LV_GIFT[l]);
    if (LV_ITEM[l]) it.push(LV_ITEM[l][2]);
    const nm = LV_NAME.find(x => x[0] === l); if (!it.length && !nm) continue;
    const st = l <= L ? 'ok' : !rows.some(r => r.includes('lr next')) ? 'next' : 'lock';
    rows.push(`<li class="lr ${st}"><b>${l}</b><span>${nm ? `<strong>${nm[1]}</strong>` : ''}${it.map(x => { const m = /^(\S+) (.+)$/.exec(x) || ['', '', x]; return `<i><u>${m[1]}</u>${esc(m[2])}</i>`; }).join('')}${st === 'ok' ? '' : `<small>${lvlXp(l)} опыта · осталось ${lvlXp(l) - xp}</small>`}</span>${st === 'ok' ? `<em class="lrk" aria-label="Получено">${ico('check')}</em>` : ''}</li>`);
  }
  return `<div class="lrh">Ты на <b>${L}-м</b> уровне · ${xp} опыта</div><ul class="lroad">${rows.join('')}</ul>
    <p class="note">Опыт: +${XP.game} за партию, за победу над ботом ещё +${XP.winBot.easy}…+${XP.winBot.master}, над человеком +${XP.winHum}, +${XP.yz} за ЕЦЦЫ, +${XP.bonus} за бонус верха, +${XP.daily} за каждое задание дня. После ${LV_MAX}-го уровни растут дальше.</p>`;
}
function openLvRoad() { $('#lvrBody').innerHTML = lvRoadHtml(); $('#lvrOv').classList.add('show'); const n = $('#lvrBody .lr.next'); if (n) setTimeout(() => n.scrollIntoView({ block: 'center' }), 60); }
// полоска опыта в итогах партии (переживает перезагрузку: lastXp по id партии)
function xpEnd() {
  const lx = LS.get('lastXp', null), x = finish.xp && finish.xp.gid === S.gid ? finish.xp : lx && lx.gid === S.gid ? lx : null; if (!x) return '';
  if (x.why) return `<div class="xpend no"><span><b>Партия без опыта и сундуков</b><small>${esc(x.why)}</small></span></div>`;
  if (x.lv == null) return '';
  const L = x.lv, a = lvlXp(L), b = lvlXp(L + 1), p1 = Math.min(100, (x.xp - a) / (b - a) * 100), up = x.lv > x.lv0, p0 = up ? 0 : Math.max(0, (x.xp - x.n - a) / (b - a) * 100);
  return `<div class="xpend${up ? ' up' : ''}"><i class="xpl">${L}</i><span><b>+${x.n} опыта</b><small>${up ? `Новый уровень — «${lvName(L)}»!` : `До ${L + 1}-го уровня: ${b - x.xp} опыта`}</small><u style="--p0:${p0}%;--p1:${p1}%"><i></i></u></span></div>`;
}
// подарки за уровни — ровно один раз: флаг lvgN в unlock (общий для всех устройств аккаунта)
const LVQ = [];
function lvClaim() {
  const u = unl(), q = [];
  for (let L = 2; L <= u.lvl; L++) {
    if ((u['lvg' + L] | 0) > 0 || LVQ.some(g => g.L === L) || (lvShow.cur && lvShow.cur.L === L)) continue;
    const g = { L, open: Object.keys(FEAT).filter(f => FEAT[f][0] === L && !featHave(f)), gift: '', item: LV_ITEM[L] ? LV_ITEM[L][2] : '' };
    if (L === 2) g.pick = 1; // флаг ставим, когда выбран цвет
    else { gain('lvg' + L, { set: 1 });
      if (L === 5) { gain('cw', { add: 1 }); g.gift = ':cw: Деревянный сундук в подарок — открой сразу'; }
      else if (L === 6) { const w = wheelDay(); w.gift = (w.gift | 0) + 1; LS.set('wheel', w); g.gift = '🎡 Один бесплатный прокрут колеса'; }
      else if (L === 9) { gain('cs', { add: 1 }); g.gift = ':cs: Серебряный сундук в подарок — в нём шанс на редкое'; }
      else if (L === 7) { gain('egg', { add: 1 }); g.gift = `🥚 Яйцо питомца: вылупится через ${EGG_T.w[4]} часов, а каждая партия ускоряет на час`; } }
    q.push(g);
  }
  if (!q.length) return; LVQ.push(...q); pubSoon(); applyFeat(); renderChestBadge();
  if (!lvShow.on) lvShow();
}
function lvShow() {
  const g = LVQ.shift(); lvShow.cur = g || null; if (!g) { lvShow.on = false; return; } lvShow.on = true;
  const red = matchMedia('(prefers-reduced-motion: reduce)').matches, el = document.createElement('div'); el.className = 'lvup';
  const op = g.open.map(f => `<li><i>${FEAT[f][1]}</i><span><b>${FEAT[f][2]}</b><small>${FEAT[f][3]}</small></span></li>`).join('');
  const pick = g.pick ? `<p class="lvg">🎁 Выбери цвет кубиков в подарок</p><div class="lvpick">${LV_DICE3.map(id => { const d = DICE.find(x => x[0] === id); return `<button type="button" data-lvd="${id}">${dicePrev(id)}${d[1]}</button>`; }).join('')}</div>` : '';
  el.innerHTML = `<div class="lvbox"><div class="lvcube${red ? ' still' : ''}"><span class="f1"><b></b><b></b><b></b><b></b><b></b><b></b></span><span class="f2">${g.L}</span></div>
    <div class="lvt">Новый уровень!</div><div class="lvn">«${lvName(g.L)}»</div>${op ? `<ul class="lvop">${op}</ul>` : ''}${g.gift ? `<p class="lvg">${g.gift}</p>` : ''}${g.item ? `<p class="lvg">${g.item}</p>` : ''}${pick}
    ${g.pick ? '' : `<div class="lvbtns">${op || g.gift || g.item ? '<button type="button" class="btn" data-lvgo>Посмотреть</button>' : ''}<button type="button" class="btn ghost" data-lvx>${LVQ.length ? 'Дальше' : 'Отлично!'}</button></div><small class="lvtap">Нажми в любом месте, чтобы закрыть</small>`}</div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
  ui('reward'); vib([20, 40, 20, 40, 60]); try { if (!red) burst(); } catch (e) { }
  try { petMood('joy'); if (PST.home && PST.home.pet) PST.home.react('joy'); } catch (e) { }
  if (!red) setTimeout(() => lvEaster(g.L), 500);
  const close = go => { if (el.dataset.c) return; el.dataset.c = 1; el.classList.add('out'); setTimeout(() => el.remove(), 260); if (go) lvGo(g); setTimeout(lvShow, go ? 500 : 280); };
  el.addEventListener('click', e => {
    const dd = e.target.closest('[data-lvd]');
    if (dd) { const id = dd.dataset.lvd; gain('c_dice_' + id, { set: 1 }); gain('lvg2', { set: 1 }); cfg.dice = id; LS.set('cfg', cfg); applyDice(); pubSoon(); ui('reward'); toast('🎲 Новые кубики уже на столе!'); return close(false); }
    if (g.pick) return; close(!!e.target.closest('[data-lvgo]'));
  });
}
function lvGo(g) {
  const f = g.open[0];
  if (g.L === 5 || g.L === 9) openChests(); else if (g.L === 6) openWheel(); else if (f === 'daily') openDaily(); else if (f === 'lb') lbOpen('w'); else if (f === 'coll' || g.item) openColl();
  else if (f === 'tour') toast('🏆 Переключатель «Турнир» — на главной, над кнопкой «Играть»');
  else if (f === 'pets') { renderProfile(); $('#profOv').classList.add('show'); setTimeout(() => toast('🥚 Яйцо лежит в профиле: «Редактировать» → «Питомец»'), 400); }
}
// пасхалки на 5, 10 и 20 уровне
function lvEaster(L) {
  const n = { 5: 'party', 10: 'salute', 20: 'king' }[L]; if (!n || !fxHas(n)) return;
  try { fxPlay(n, { fireT: FIRE_T }); } catch (e) { }
  if (L === 5) setTimeout(() => toast('🥳 Пятый уровень! Кубики устроили вечеринку в твою честь'), 900);
  if (L === 10) setTimeout(() => toast('🎆 Десятка! Салют только для тебя'), 900);
  if (L === 20) setTimeout(() => toast('👑 Двадцатый уровень. Стол признал тебя королём'), 900);
}
/* ---------- быстрый старт «Ещё раз» ---------- */
function renderAgain(resume) {
  const b = $('#quickBtn'), g = LS.get('lastG', null); if (!b) return;
  const lvN = l => (LEVELS.find(x => x[0] === l) || [, ''])[1];
  const sub = !g ? '' : g.m === 'bot' ? `С ботом · ${lvN(g.lv)}` : g.m === 'local' ? (g.names || []).join(', ') : `По сети · новая игра на ${g.seats || 2}`;
  b.hidden = !!resume || !sub; if (sub) $('#quickSub').textContent = sub + (tourN ? ` · турнир до ${tourN === 3 ? 2 : 3} побед` : '');
}
function again() {
  const g = LS.get('lastG', null); if (!g) return; ui('start');
  if (g.m === 'bot') { botCfg.lv = g.lv; LS.set('botCfg', botCfg); const me = g.me || ME().name || 'Игрок'; LS.set('botName', me);
    const [id] = resolveLocal([me], LS.get('botSlot', [])); LS.set('botSlot', [id]); LS.set('lastG', g);
    parkCur(); S = fresh([{ name: me, id }, { name: BOTN[0], id: `bot_${g.lv}_0`, bot: g.lv }], 'local'); S.tour = newTour(); hist = []; start(); save(); }
  else if (g.m === 'local') { LS.set('names', g.names); startLocal(g.names); }
  else { setMode('net'); if (g.seats) netSeats = g.seats; host(); }
}
function saveProfName() {
  const nm = $('#profName').value.trim().slice(0, 14); if (!nm) { $('#profName').value = ME().name; return; }
  if (nm === ME().name) return;
  setMe({ name: nm }); LS.set('name', nm); LS.set('botName', nm);
  const n = LS.get('names', []), sl = LS.get('slots', []); const k = sl.indexOf(ME().id); if (k >= 0 && n[k] != null) { n[k] = nm; LS.set('names', n); }
  stkEgg(nm); renderMeBtn(); renderSetup(); if (isBoss(nm)) { toast('👑 Привет, создатель… или нет? 😏'); secret('boss'); } else toast('Имя сохранено');
}
// Фото → квадрат 112×112 JPEG (~5 КБ): влезает в базу и быстро грузится у соперников
function loadAvatar(file) {
  saveProfName();
  if (!file || !/^image\//.test(file.type)) { toast('Нужна картинка'); return; }
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const S2 = 112, cv = document.createElement('canvas'); cv.width = cv.height = S2;
    const k = Math.min(img.naturalWidth, img.naturalHeight), sx = (img.naturalWidth - k) / 2, sy = (img.naturalHeight - k) / 2.6;
    cv.getContext('2d').drawImage(img, sx, Math.max(0, sy), k, k, 0, 0, S2, S2);
    URL.revokeObjectURL(url);
    let d = cv.toDataURL('image/jpeg', .82); if (d.length > 15000) d = cv.toDataURL('image/jpeg', .6);
    setMe({ av: d }); renderProfile(); renderMeBtn(); pushAv(); toast('Аватарка обновлена');
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast('Не удалось открыть фото'); };
  img.src = url;
}
function pushAv() { if (S && S.mode === 'net' && NET.code && net) { net.setAv(NET.code, ME().av).catch(e => console.warn('av', e)); renderPlayers(); } else if (S) renderPlayers(); }
// Слить профиль id в other (статистика складывается). Меняет st.
function mergeIds(st, id, other) {
  const a = st.p[other] = st.p[other] || { name: (st.p[id] || {}).name || '?', g: 0, w: 0, best: 0, yz: 0, pts: 0 }, b = st.p[id] || {};
  ['g', 'w', 'yz', 'pts'].forEach(f => a[f] = (a[f] || 0) + (b[f] || 0)); a.best = Math.max(a.best || 0, b.best || 0); if (b.me) a.me = 1;
  delete st.p[id];
  st.top.forEach(x => { if (x.id === id) x.id = other; });
  const H = {};
  Object.entries(st.h).forEach(([k, h]) => {
    const ids = k.split('|').map(x => x === id ? other : x); if (new Set(ids).size < ids.length) return; // партии друг с другом — убираем
    const nk = ids.sort().join('|'), w = {}; Object.entries(h.w || {}).forEach(([x, n]) => { const y = x === id ? other : x; w[y] = (w[y] || 0) + n; });
    const t = H[nk] || { w: {}, d: 0, g: 0, t: 0 }; Object.entries(w).forEach(([x, n]) => t.w[x] = (t.w[x] || 0) + n); t.d += h.d || 0; t.g += h.g || 0; t.t = Math.max(t.t, h.t || 0); H[nk] = t;
  });
  st.h = H;
  ['slots', 'botSlot'].forEach(k => LS.set(k, LS.get(k, []).map(x => x === id ? other : x)));
  return st;
}
function renameProfile(id) {
  const st = STown(), r = st.p[id];
  if (!r) { if (id === ME().id) { const nm = (prompt('Новое имя', ME().name) || '').trim().slice(0, 14); if (nm) { setMe({ name: nm }); renderRecords(); } } return; }
  const nm = (prompt('Новое имя для «' + r.name + '»', r.name) || '').trim().slice(0, 14);
  if (!nm || nm === r.name) return;
  const other = Object.keys(st.p).find(k => k !== id && !st.p[k].bot && st.p[k].name.toLowerCase() === nm.toLowerCase());
  if (other) {
    if (!confirm(`Игрок «${st.p[other].name}» уже есть. Объединить их в одного? Статистика сложится.`)) return;
    mergeIds(st, id, other);
    if (id === ME().id) { const me = ME(); me.id = other; me.name = st.p[other].name; LS.set('me', me); }
    toast('Профили объединены');
  } else { r.name = nm; if (id === ME().id) { const me = ME(); me.name = nm; LS.set('me', me); } toast('Переименовано'); }
  LS.set('stats', st); renderRecords();
}


/* ---------- аккаунт: один профиль на всех устройствах ---------- */
// В облаке у каждого устройства своя ветка (priv/uid/dev/<устройство>) — устройства не затирают друг друга,
// а статистика и прогресс складываются по всем веткам (см. ST и unl).
const DEV = () => { let d = LS.get('dev', null); if (!d) { d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); LS.set('dev', d); } return d; };
const SYNC_CFG = ['skin', 'dice', 'emo', 'hints', 'tips', 'pst', 'ttl', 'pet', 'frame'];
function cloudSave() {
  clearTimeout(CLOUD.t);
  CLOUD.t = setTimeout(() => {
    if (!CLOUD.on || !net) return;
    const st = STown(), me = ME(), pr = {};
    SYNC_CFG.forEach(k => pr[k] = cfg[k] == null ? null : cfg[k]);
    net.cloudPut(DEV(), { stats: { p: st.p, h: st.h, top: st.top, mm: st.mm || {} }, unlock: unlOwn(), t: Date.now() }, { me: { id: me.id, name: me.name, av: me.av || null, sex: me.sex != null ? me.sex : null, bd: bdOk(me.bd) || null }, prefs: pr })
      .catch(e => console.warn('cloud', e));
  }, 1200);
}
async function cloudLoad(gName) {
  const n = await loadNet(), d = await n.cloudGet();
  const devs = Object.assign({}, d.dev || {}); delete devs[DEV()]; LS.set('cloudDevs', devs);
  const me = ME();
  if (d.me && d.me.id) {
    // профиль этого устройства становится профилем аккаунта
    if (d.me.id !== me.id) { const st = STown(); if (st.p[me.id]) { mergeIds(st, me.id, d.me.id); LS.set('stats', st); } }
    LS.set('me', { id: d.me.id, name: d.me.name || me.name, av: d.me.av || null, sex: d.me.sex != null ? d.me.sex : me.sex, bd: bdOk(d.me.bd) || bdOk(me.bd) });
  } else if (gName && me.name === 'Игрок') setMe({ name: gName.split(' ')[0].slice(0, 14) }); // имя из Google для нового аккаунта
  if (d.prefs) {
    SYNC_CFG.forEach(k => { if (d.prefs[k] != null) cfg[k] = k === 'emo' ? Object.values(d.prefs.emo).filter(i => EMO[i]).slice(0, EMO_MAX) : d.prefs[k]; });
    LS.set('cfg', cfg); applySkin(); applyDice();
  }
  CLOUD.tester = !!d.tester; CLOUD.on = true; cloudSave(); mainToCloud();
  if (!CLOUD.off) CLOUD.off = n.cloudWatch(all => { const x = Object.assign({}, all); delete x[DEV()]; LS.set('cloudDevs', x); if ($('#profOv').classList.contains('show')) renderProfile(); });
  if (FR.on) n.updateMe(ME().name, ME().av).catch(() => {});
  refreshUi();
}
/* ---------- тестовая версия: подтянуть прогресс с основы ---------- */
// Читаем priv/<uid> основной версии и кладём её устройства как устройства «main_…» этого аккаунта.
// Повторный перенос перезаписывает те же ветки — ничего не задваивается. В основу ничего не пишется.
function mainToCloud() {
  const md = LS.get('mainDevs', null); if (!md || !CLOUD.on || !net) return Promise.resolve();
  return Promise.all(Object.entries(md).map(([k, d]) => net.cloudPut(k, d))).then(() => LS.set('mainDevs', null)).catch(e => console.warn('main→cloud', e));
}
async function applyMain(v) {
  const mid = v.me && v.me.id, myId = ME().id, out = {};
  Object.entries(v.dev || {}).forEach(([k, d]) => {
    if (!d) return;
    let st = null;
    if (d.stats) { st = JSON.parse(JSON.stringify(d.stats)); st.p = st.p || {}; st.h = st.h || {}; st.top = st.top || []; st.mm = st.mm || {}; if (mid && mid !== myId && st.p[mid]) mergeIds(st, mid, myId); }
    out['main_' + k] = { stats: st, unlock: d.unlock || {}, t: d.t || 0 };
  });
  const n = Object.keys(out).length;
  if (!n) return 0;
  LS.set('mainDevs', out);
  if (v.me && ME().name === 'Игрок' && v.me.name) setMe({ name: v.me.name, av: v.me.av || ME().av || null });
  await mainToCloud();
  LS.set('mainAt', Date.now());
  return n;
}
function openMain() { warmNet(); $('#mainErr').hidden = true; $('#mainCode').value = ''; $('#mainOv').classList.add('show'); }
const XFER_ERR = { 'bad-code': 'Такого кода нет. Проверь буквы или получи новый код в основной версии.', 'old-code': 'Код устарел (действует 30 минут). Получи новый в основной версии.', empty: 'В снимке с основы нет прогресса. Войди там в аккаунт и сыграй партию — потом получи код ещё раз.' };
async function mainGo() {
  const err = e => { console.warn('xfer', e); const el = $('#mainErr'); el.hidden = false; el.textContent = XFER_ERR[e && e.code] || ACC_ERR[e && e.code] || 'Не получилось' + (e && e.code ? ' (' + e.code + ')' : '') + '. Проверь интернет и попробуй ещё раз.'; };
  const code = $('#mainCode').value.toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 6) return err({ code: 'bad-code' });
  const bs = document.querySelectorAll('#mainOv button'); bs.forEach(b => b.disabled = true); $('#mainErr').hidden = true;
  try {
    const n = await loadNet(), v = await n.xferRead(code);
    const k = await applyMain(v);
    if (!k) return err({ code: 'empty' });
    $('#mainOv').classList.remove('show');
    applyDice(); refreshUi(); if ($('#profOv').classList.contains('show')) renderProfile(); pubSoon();
    toast('Прогресс с основы подтянут' + (CLOUD.on ? '' : '. Войди в аккаунт в тесте — и он будет на всех тестовых устройствах'));
  } catch (e) { err(e); } finally { bs.forEach(b => b.disabled = false); }
}
// Кнопку кода видит только владелец: сверяем отпечаток id аккаунта (сам id в код не кладём)
const TESTER_H = 4108919674;
const isTester = uid => { let h = 2166136261; for (const c of String(uid || '')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h === TESTER_H; };
// Основная версия: код для переноса прогресса в тестовую (кнопку видит только тестировщик — флаг priv/<uid>/tester)
async function makeXfer() {
  const b = $('#xferBtn'); b.disabled = true;
  try { const n = await loadNet(), code = await n.xferMake(); $('#xferCode').textContent = code; $('#xferOv').classList.add('show'); }
  catch (e) { console.warn('xfer', e); toast('Не получилось сделать код. Проверь интернет'); } finally { b.disabled = false; }
}
function refreshUi() {
  renderMeBtn(); if (!S) renderSetup();
  if ($('#setOv').classList.contains('show')) renderSettings();
  if ($('#profOv').classList.contains('show')) renderProfile();
  if ($('#collOv').classList.contains('show')) renderColl();
  if ($('#accOv').classList.contains('show')) renderAcc();
}
function stopFriends() {
  if (FR.offF) FR.offF(); if (FR.offI) FR.offI();
  Object.assign(FR, { on: false, starting: null, list: {}, offF: null, offI: null, inv: {} }); LS.set('fcode', null); renderInvite();
}
const ACC_ERR = {
  'email-already-in-use': 'Эта почта уже занята. Если это твой аккаунт — нажми «Войти».', 'credential-already-in-use': 'Эта почта уже занята. Если это твой аккаунт — нажми «Войти».',
  'invalid-email': 'Проверь почту — похоже, в ней ошибка.', 'missing-email': 'Введи почту.', 'weak-password': 'Пароль — не меньше 6 символов.', 'missing-password': 'Введи пароль.',
  'invalid-credential': 'Неверная почта или пароль.', 'wrong-password': 'Неверная почта или пароль.', 'user-not-found': 'Неверная почта или пароль.', 'invalid-login-credentials': 'Неверная почта или пароль.',
  'too-many-requests': 'Слишком много попыток. Подожди пару минут.', 'network-request-failed': 'Нет связи. Проверь интернет.', 'offline': 'Нет связи. Проверь интернет.',
  'provider-already-linked': 'Ты уже вошёл в аккаунт.', 'nodb': 'Онлайн сейчас недоступен.', 'busy': 'Сначала доиграй партию по сети.',
  'operation-not-allowed': 'Этот способ входа пока не включён.', 'popup-closed-by-user': 'Окно входа закрыто — попробуй ещё раз.', 'cancelled-popup-request': 'Окно входа закрыто — попробуй ещё раз.',
  'popup-blocked': 'Окно Google не открылось — нажми кнопку ещё раз. Не помогло — разреши всплывающие окна или войди по почте.', 'unauthorized-domain': 'Вход с этого адреса не разрешён.',
  'operation-not-supported-in-this-environment': 'Тут вход через Google не работает — войди по почте.',
};
function accErr(e) { console.warn('acc', e); const el = $('#accErr'); el.hidden = false; el.textContent = ACC_ERR[e && e.code] || 'Не получилось' + (e && e.code ? ' (' + e.code + ')' : '') + '. Попробуй ещё раз.'; }
function renderAcc() {
  const acc = LS.get('acct', null), me = ME();
  $('#accOut').hidden = !!acc; $('#accOn').hidden = !acc; $('#accErr').hidden = true;
  $('#xferBtn').hidden = !(acc && (CLOUD.tester || isTester(acc.uid)) && !ENV.test);
  if (acc) { $('#accAv').innerHTML = avHtml(me.av, me.name, 'bav'); $('#accName').textContent = me.name; $('#accMail').textContent = '☁️ ' + acc.email; }
}
function openAcc() { warmNet(); renderAcc(); $('#accOv').classList.add('show'); }
const accBusy = on => { ['#accInBtn', '#accUpBtn', '#accReset', '#accOutBtn'].forEach(q => $(q).disabled = on); document.querySelectorAll('[data-act=google]').forEach(b => { b.disabled = on; b.classList.toggle('wait', on); }); };
const inNetGame = () => S && S.mode === 'net' && !S.over && NET.code;
// Вход: 'up' — новый аккаунт по почте, 'in' — вход по почте, 'google' — через Google
async function accGo(kind) {
  const err = e => { accErr(e); if (!$('#accOv').classList.contains('show')) toast(ACC_ERR[e && e.code] || 'Не получилось войти'); };
  let email = '', pass = '';
  if (kind !== 'google') {
    email = $('#accEmail').value.trim(); pass = $('#accPass').value;
    if (!email || !/.+@.+\..+/.test(email)) return err({ code: 'invalid-email' });
    if (pass.length < 6) return err({ code: 'weak-password' });
  }
  if (inNetGame()) return err({ code: 'busy' });
  // Google: окно открываем прямо сейчас, пока действует нажатие (иначе iPhone его блокирует)
  const gp = kind === 'google' && net ? net.google() : null;
  if (gp) gp.catch(() => {});
  accBusy(true); $('#accErr').hidden = true;
  try {
    const n = await loadNet(), before = await n.ready();
    const a = gp ? await gp : kind === 'up' ? await n.signUp(email, pass) : kind === 'in' ? await n.signIn(email, pass) : await n.google();
    await accDone(a, before);
  } catch (e) { err(e); }
  finally { accBusy(false); }
}
async function accDone(a, before) {
  if (a.uid !== before) { stopFriends(); LS.set('room', null); }
  LS.set('acct', { uid: a.uid, email: a.email });
  await cloudLoad(a.name);
  if (!FR.on) startFriends().catch(e => console.warn('friends', e));
  $('#accPass').value = ''; renderAcc(); refreshUi();
  toast(a.uid === before ? 'Аккаунт создан ☁️ Прогресс сохранён' : 'Вход выполнен ☁️');
  if ($('#welOv').classList.contains('show')) { $('#accOv').classList.remove('show'); showWelcome(); } // имя, пол и дата из аккаунта подставятся; чего нет — дозаполнить
}
// заранее входим анонимно, чтобы кнопка Google открывала окно мгновенно
const warmNet = () => { if (!LS.get('acct', null)) loadNet().then(n => n.warm()).catch(() => {}); };
async function accOut() {
  if (inNetGame()) { toast('Сначала доиграй партию по сети'); return; }
  if (!confirm('Выйти из аккаунта на этом устройстве?\n\nДанные аккаунта останутся в облаке — войди снова, и всё вернётся.')) return;
  accBusy(true);
  try {
    const n = await loadNet();
    CLOUD.on = false; clearTimeout(CLOUD.t); if (CLOUD.off) { CLOUD.off(); CLOUD.off = null; }
    stopFriends(); LS.set('room', null);
    await n.signOutAcc();
    LS.set('acct', null); LS.set('cloudDevs', {});
    toast('Ты вышел из аккаунта'); renderAcc(); refreshUi();
  } catch (e) { accErr(e); } finally { accBusy(false); }
}
async function accReset() {
  const email = $('#accEmail').value.trim();
  if (!email) return accErr({ code: 'missing-email' });
  accBusy(true);
  try { await (await loadNet()).resetPass(email); toast('Письмо для сброса пароля отправлено на ' + email); } catch (e) { accErr(e); } finally { accBusy(false); }
}

/* ---------- приветствие при первом запуске ---------- */
function welName() { const n = $('#welName').value.trim().slice(0, 14); stkEgg(n); if (n && n !== ME().name) { setMe({ name: n }); LS.set('name', n); LS.set('botName', n); renderMeBtn(); renderSetup(); } }
function welDone() { LS.set('welcomed', true); statOnce('swel', 'wel'); $('#welOv').classList.remove('show'); const f = welDone.next; welDone.next = null; if (f) f(); }
const welMiss = () => { const me = ME(), nm = $('#welName').value.trim(); return [!nm || nm === 'Игрок' ? 'имя' : '', me.sex == null ? 'пол' : '', bdOk(me.bd) ? '' : 'дату рождения'].filter(Boolean); };
const welMust = () => !LS.get('welcomed', false); // первый запуск: пока анкета не заполнена, окно не закрыть
function welSync() { const m = welMiss(); $('#welNeed').textContent = m.length ? 'Осталось указать: ' + m.join(', ') : ''; $('#welNext').classList.toggle('off', !!m.length); }
// шаг 1 — анкета, шаг 2 — обучение или сразу играть
function welStep(n) {
  const acc = !!LS.get('acct', null); $('#welOv').dataset.step = n; $('#welForm').hidden = n !== 1; $('#welTut').hidden = n !== 2;
  document.querySelectorAll('#welOv .wacc').forEach(x => x.hidden = acc || n !== 1);
  $('#welOv .shx').hidden = welMust(); if (n === 2) $('#welHi').textContent = `Привет, ${ME().name}!`;
  $('#welOv .welc').scrollTop = 0; if (n === 1) welSync();
}
function showWelcome() {
  warmNet(); const me = ME();
  $('#welName').value = me.name === 'Игрок' ? '' : me.name; $('#welSex').innerHTML = sexPick(me.sex); bdFill($('#welBd'), me.bd);
  if (!document.querySelector('#welOv .gbtn.wait')) document.querySelectorAll('#welOv .gbtn').forEach(b => b.disabled = false);
  welStep(welMiss().length ? 1 : 2); $('#welOv').classList.add('show');
}
/* ---------- обучение: одна партия с лёгким ботом и подсказками ---------- */
function tutStart() {
  if (inNetGame()) { toast('Сначала доиграй партию по сети'); return; }
  welDone.next = null; welDone(); const me = ME().name || 'Игрок', [id] = resolveLocal([me], LS.get('botSlot', [])); LS.set('botSlot', [id]);
  parkCur(); S = fresh([{ name: me, id }, { name: BOTN[0], id: 'bot_easy_0', bot: 'easy' }], 'local'); S.tut = 1; hist = []; start(); save();
}
const TUT_T = ['', // советы по одному на ход, пока ещё не бросал
  '<b>Верх бланка.</b> Набери в клетках 1–6 вместе 63 очка — получишь бонус +50.',
  '<b>Шанс 🔒</b> — сумма всех кубиков. Откроется, когда заполнишь все клетки 1–6.',
  '<b>Нет комбинации?</b> Всё равно придётся записать, хоть 0. Жертвуй клеткой подешевле.',
  '<b>ЕЦЦЫ</b> — пять одинаковых, сразу 50 очков. Стриты: 1–5 даёт 15, 2–6 даёт 20.',
  '<b>Основное ты знаешь.</b> Доиграй партию: лучший ход я подсвечу.'];
function tutTxt() {
  if (isBot(S.cur)) return ['Ходит бот. Он бросает и записывает по тем же правилам.'];
  const n = filled(S.sc[S.cur]), cm = S.rolls ? coach() : null, held = S.held.some(Boolean);
  if (animating) return ['Смотри, что выпало…'];
  if (!S.rolls) return n ? [TUT_T[n] || 'Твой ход — бросай!', 'roll'] : ['<b>Твой ход.</b> За ход есть до трёх бросков. Нажми «Бросить кубики».', 'roll'];
  if (sel) return [S.rolls >= 3 ? 'Нажми «Записать» — и ход перейдёт боту.' : 'Тапни эту клетку ещё раз, чтобы записать.', S.rolls >= 3 ? 'roll' : ''];
  if (cm && cm.cat) return [n ? 'Тапни подсвеченную клетку — она сейчас выгоднее всех.' : '<b>Пора записать.</b> Тапни подсвеченную клетку 💡: число в ней — твои очки.'];
  if (cm && cm.hold && !cm.hold.some(Boolean) && !held) return ['Оставлять тут нечего — перебрось все кубики.', 'roll'];
  if (cm && cm.hold && cm.hold.some((h, i) => h && !S.held[i])) return [n ? 'Оставь подсвеченные кубики.' : '<b>Оставь подсвеченные кубики:</b> тапни по ним, и они не перебросятся.'];
  return ['Теперь «Перебросить»: полетят только остальные.', 'roll'];
}
function renderTut() {
  const b = $('#tut'), on = !!(S && S.tut && !S.over); b.hidden = !on; const [t, w] = on ? tutTxt() : [];
  $('#rollBtn').classList.toggle('tutp', w === 'roll'); if (!on) return;
  if (renderTut.t !== t) { renderTut.t = t; $('#tutT').innerHTML = t; }
  // подсвеченная клетка ниже экрана — подкручиваем к ней один раз
  const key = S.rollId + (S.rolls && !animating && coach() && coach().cat || ''), c = !sel && document.querySelector('#sheet td.tip');
  if (c && renderTut.k !== key) { renderTut.k = key; const r = c.getBoundingClientRect(), top = $('#game .gtop').getBoundingClientRect().bottom, bot = $('#rollBtn').getBoundingClientRect().top; if (r.top < top + 6 || r.bottom > bot - 12) scrollBy({ top: r.top - (top + bot) / 2 + r.height / 2, behavior: 'smooth' }); }
}

/* ---------- confetti ---------- */
// ЕЦЦЫ: вспышка кубиков, искры, конфетти, огромная надпись в цветах темы, кубики танцуют
function yatzyFx(sub = 'пять одинаковых') {
  const cs = getComputedStyle(document.documentElement), cols = [cs.getPropertyValue('--acc'), cs.getPropertyValue('--acc2'), cs.getPropertyValue('--good'), '#ffffff'];
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return burst();
  fxYatzy(dcs().map(d => d.getBoundingClientRect()), cols); diceFx('dance', .05); bigShake(.8);
  const t = document.createElement('div'); t.className = 'yslam'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = '<b>ЕЦЦЫ!</b><small></small>'; t.lastChild.textContent = sub;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2300);
}
function burst() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const cv = $('#confetti'), x = cv.getContext('2d'); cv.style.display = 'block'; const my = burst.n = (burst.n || 0) + 1; cv.width = innerWidth; cv.height = innerHeight;
  const cs = getComputedStyle(document.documentElement), cols = [cs.getPropertyValue('--acc'), cs.getPropertyValue('--acc2'), cs.getPropertyValue('--good'), '#fff'];
  const P = Array.from({ length: 130 }, () => ({ x: cv.width / 2, y: cv.height * .3, vx: (Math.random() - .5) * 15, vy: -Math.random() * 14 - 4, r: Math.random() * 7 + 4, c: cols[Math.floor(Math.random() * 4)], a: Math.random() * 6 }));
  let f = 0; (function step() { x.clearRect(0, 0, cv.width, cv.height); P.forEach(p => { p.vy += .4; p.x += p.vx; p.y += p.vy; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }); if (++f < 120) requestAnimationFrame(step); else if (my === burst.n) cv.style.display = 'none'; })();
}

/* ---------- сеть (Firebase) ---------- */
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
  full: ['Мест нет', 'Все места в этой игре заняты. Создай свою игру.'],
  started: ['Игра уже идёт', 'В эту партию уже не войти. Создай свою игру.'],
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
  if (!initial && n.gid === S.gid && (n.v | 0) < (S.v | 0) && myTurn()) return; // старое эхо моего же хода — не откатываем быстрые нажатия
  const rolled = n.rollId !== lastRollSeen && n.rolls > 0, wasReady = ready(), newGame = n.gid !== S.gid, before = S.players.filter(Boolean).length;
  S = Object.assign(n, { mode: 'net', room: NET.code }); lastRollSeen = S.rollId; sel = null;
  if (!initial && !wasReady && ready()) { if (NET.host === NET.uid) stat('room_ok'); toast(S.players.length > 2 ? 'Все в сборе, играем!' : 'Партнёр на месте, играем!'); ui('start'); }
  else if (!initial && !ready() && S.players.filter(Boolean).length > before) { const p = S.players.filter(Boolean).pop(); toast(p.name + ' в игре'); ui('message'); }
  if (newGame && !initial) { $('#endOv').classList.remove('show'); toast('Новая партия!'); }
  if (rolled && !initial) animateRoll(); else { animating = false; syncDice(); render(); }
  if (S.over) finish(); else $('#endOv').classList.remove('show');
}
function onPresence(p) {
  NET.presLoaded = true;
  const was = NET.peerOn;
  NET.pres = p; NET.peerOn = Object.keys(p).some(k => k !== NET.uid);
  if (S && S.mode === 'net' && S.over) renderRematch();
  if (S && S.mode === 'net') { renderDice(); if (!was && NET.peerOn && ready() && !S.over && S.players.length === 2) toast('Соперник в сети'); }
}
function onReact(r) {
  if (!NET.reactSeen) { NET.reactSeen = true; NET.lastReact = r && r.t || 0; return; }
  if (!r || r.by === NET.uid || r.t === NET.lastReact) return;
  NET.lastReact = r.t;
  if (!cfg.react) return; // реакции отключены в настройках
  if (r.k === 's') { if (SND[r.e]) { flyEmoji(SND[r.e][0], false, r.by); if (cfg.sndReact) playSnd(r.e); } }
  else if (r.k === 'm') { if (MEME[r.e]) { flyEmoji(MEME[r.e][0], false, r.by); if (cfg.sndReact) playMeme(r.e); } }
  else if (r.k === 'a') { if (ANIM[r.e]) playAnim(r.e, r.by); }
  else if (r.k === 'l') { if (LIVE_R[r.e]) { flyLive(r.e, false, r.by); sfx.pop(); } }
  else if (EMO[r.e]) { flyEmoji(EMO[r.e], false, r.by); sfx.pop(); }
}
// Чат
const CHAT = { list: [], unread: 0, seen: new Set() };
const QUICK = ['Привет! 👋', 'Удачи!', 'Ну ты даёшь 😂', 'Везёт же…', 'Ходи быстрее 🐢', 'GG', 'Ещё партию?', 'Ой всё 🫪'];
function onChat(id, m) {
  if (!m || CHAT.seen.has(id) || typeof m.x !== 'string') return; CHAT.seen.add(id);
  CHAT.list.push({ id, by: m.by, n: String(m.n || '?'), x: m.x, t: m.t || Date.now() });
  const open = $('#chatOv').classList.contains('show');
  if (open) renderChat();
  else if (m.by !== NET.uid && NET.chatInit) { CHAT.unread++; renderChatBadge(); bubble(m.n, m.x); ui('message'); }
}
function renderChatBadge() { const b = $('#chatBadge'); b.hidden = !CHAT.unread; b.textContent = CHAT.unread > 9 ? '9+' : CHAT.unread; }
function renderChat() {
  CHAT.unread = 0; renderChatBadge();
  const box = $('#chatList');
  box.innerHTML = CHAT.list.length ? CHAT.list.map(m => `<div class="msg${m.by === NET.uid ? ' me' : ''}"><b>${esc(m.n)}</b>${esc(m.x)}</div>`).join('') : '<p class="note" style="text-align:center">Сообщений пока нет. Напиши первым!</p>';
  box.scrollTop = box.scrollHeight;
}
function bubble(n, x) {
  const el = $('#bubble'); el.innerHTML = `<b>${esc(n)}</b>${esc(x)}`; el.classList.add('show');
  clearTimeout(bubble.t); bubble.t = setTimeout(() => el.classList.remove('show'), 3500);
}
let chatT = 0;
function sendChat(x) {
  x = String(x || '').trim().slice(0, 200);
  if (!x || !net || !NET.code) return;
  if (Date.now() - chatT < 700) { toast('Не так быстро 🙂'); return; }
  chatT = Date.now();
  const me = S.players.find(p => p && p.id === NET.uid);
  ui('send'); net.say(NET.code, (me ? me.name : myName()).slice(0, 14), x).catch(e => { console.warn(e); toast('Сообщение не отправилось'); });
  $('#chatIn').value = '';
}
function onConn(on) { NET.online = on; if (S && S.mode === 'net') renderDice(); }

function enterRoom(code, uid, raw) {
  holdOff(); LS.set('hold', null); stopNet();
  Object.assign(NET, { code, uid, peerOn: false, presLoaded: false, online: true, first: true, reactSeen: false, pres: {}, host: null, chatInit: false });
  CHAT.list = []; CHAT.unread = 0; CHAT.seen = new Set(); renderChatBadge(); setTimeout(() => { NET.chatInit = true; }, 2500);
  LS.set('room', code);
  // в эту комнату уже зашли — приглашения в неё больше не показываем (иначе после партии висит плашка и ведёт в законченную игру)
  { const d = LS.get('invDone', []).filter(r => r !== code); d.unshift(code); LS.set('invDone', d.slice(0, 30));
    Object.entries(FR.inv || {}).forEach(([from, x]) => { if (x && x.room === code) { FR.hidden.add(from + x.t); net && net.dropInvite(from).catch(() => {}); } }); renderInvite(); }
  const n = norm(raw);
  if (enterRoom.fromInv && n && n.over) { enterRoom.fromInv = false; LS.set('room', null); setTimeout(() => { toMenu(); toast('Эта партия уже закончилась'); }, 0); return; }
  enterRoom.fromInv = false;
  S = Object.assign(n || fresh([null, null], 'net', code), { mode: 'net', room: code });
  lastRollSeen = S.rollId; hist = []; start();
  if (S.over) { pzDrop('n' + code); finish(); } else if (S.started) pzAdd({ k: 'net', room: code, names: S.players.map(p => p && p.name), prog: gProg(S) });
  NET.av = {};
  if (cfg.push && LS.get('pushSub', null)) net.roomPush(code, LS.get('pushSub', null)).catch(() => {});
  NET.off = net.watch(code, { state: onState, presence: onPresence, react: onReact, chat: onChat, host: h => { NET.host = h; renderDice(); }, av: a => { NET.av = a || {}; if (S && S.mode === 'net') renderPlayers(); }, rm: onRematch, conn: onConn, error: e => console.warn(e) });
  net.setAv(code, ME().av).catch(e => console.warn('av', e));
  if (!FR.on) setTimeout(() => { if (NET.code === code && !FR.on) startFriends().catch(() => {}); }, 2500); // чтобы после партии можно было подружиться
  if (location.search) history.replaceState(null, '', location.pathname + (new URLSearchParams(location.search).has('sep') ? '?sep' : ''));
}
function stopNet() { if (NET.off) { try { NET.off(); } catch (e) {} } NET.off = null; NET.code = null; NET.peerOn = false; NET.pres = {}; NET.rm = {}; $('#chatOv').classList.remove('show'); }

let netSeats = Math.min(4, Math.max(2, LS.get('seats', 2) | 0));
// Хост начинает игру, не дожидаясь всех мест: пустые места убираются
function startLobby() {
  if (!S || S.mode !== 'net' || S.started || NET.host !== NET.uid) return;
  const pl = S.players.filter(Boolean); if (pl.length < 2) return;
  S.players = pl; S.sc = pl.map(() => ({})); S.started = true; S.cur = 0; S.first = 0; bump(); render(); save();
}
async function host() {
  const name = myName(); LS.set('name', name); $('#netInfo').hidden = true;
  busy(true);
  try {
    const n = await loadNet();
    const seats = netSeats; LS.set('lastG', { m: 'net', seats });
    const { code, uid, state } = await n.createRoom(name, seats, uid => toDb(Object.assign(fresh([{ name, id: uid }].concat(Array(seats - 1).fill(null)), 'net'), { tour: newTour() })));
    enterRoom(code, uid, state); stat('room');
    toast(seats > 2 ? 'Игра создана. Отправь ссылку друзьям' : 'Игра создана. Отправь ссылку партнёру');
  } catch (e) { showErr(e); }
  busy(false);
}
/* ---------- пока друга нет: играем с ботом, а комната остаётся открытой ---------- */
const HOLD = { code: null, off: null, uid: null, who: '', t: 0 };
function holdOff() { if (HOLD.off) try { HOLD.off(); } catch (e) { } HOLD.off = HOLD.code = null; HOLD.who = ''; clearTimeout(HOLD.t); $('#holdBar').hidden = true; }
function holdDrop() { holdOff(); LS.set('hold', null); if (!S) renderPaused(); }
function holdWatch(code, uid) { // мы по-прежнему «в комнате»: друг видит, что его ждут
  holdOff(); HOLD.code = code; HOLD.uid = uid; LS.set('hold', { code, t: Date.now(), host: HOLD.host }); const z = () => { };
  HOLD.off = net.watch(code, { state: holdState, presence: z, react: z, conn: z, error: z }); if (!S) renderPaused();
}
function holdState(raw) {
  const n = norm(raw); if (!n || n.over) { if (HOLD.code) holdDrop(); return; }
  const who = n.players.filter(p => p && p.id !== HOLD.uid).map(p => p.name).join(', '); if (who === HOLD.who) return; HOLD.who = who; holdBar(); if (!S) renderPaused();
}
function holdBar() {
  clearTimeout(HOLD.t); const b = $('#holdBar'); b.hidden = !HOLD.who; if (!HOLD.who) return;
  b.innerHTML = `<i class="hbi">${ico('users')}</i><span><b>${esc(HOLD.who)}</b><small>${HOLD.who.includes(',') ? 'ждут' : 'ждёт'} тебя</small></span><button type="button" class="btn" data-act="holdGo">Играть</button><button type="button" class="x" data-act="holdLater" aria-label="Позже">✕</button>`; ui('start'); vib(40);
}
function holdLater() { $('#holdBar').hidden = true; clearTimeout(HOLD.t); HOLD.t = setTimeout(holdBar, 9e4); } // «позже» — напомним через полторы минуты
function holdGo() {
  const code = HOLD.code; if (!code) return; if (HOLD.who) { stat('hold_ok'); if (HOLD.host) stat('room_ok'); } holdOff(); LS.set('hold', null);
  document.querySelectorAll('.ov.show').forEach(o => o.classList.remove('show')); if (S) toMenu(); setMode('net'); rejoin(code); // партия с ботом остаётся в «Незаконченных»
}
function holdBot() {
  if (!inLobby()) return; const code = NET.code; toMenu(); parkCur(); stat('hold'); const me = ME(), lv = botCfg.lv;
  S = fresh([{ name: (LS.get('name', '') || me.name || 'Игрок').slice(0, 14), id: me.id }, { name: BOTN[0], id: `bot_${lv}_0`, bot: lv }], 'local'); hist = []; ui('start'); start(); save(); toast(`Комната ${code} открыта. Позову, когда друг придёт`);
}
{ const h = LS.get('hold', null); if (h && validCode(h.code || '') && Date.now() - h.t < 3 * 36e5) HOLD.code = h.code, HOLD.host = !!h.host; else if (h) LS.set('hold', null); } // перезапустили игру — комната ещё ждёт: строка на главной есть сразу, связь догоняет
async function holdBack(k = 0) {
  const h = LS.get('hold', null), code = HOLD.code; if (!h || !code || HOLD.off || NET.code) return;
  try { const n = await loadNet(), uid = await n.ready(), st = await n.getState(code); if (HOLD.off || HOLD.code !== code || NET.code) return; if (!st || st.over) { holdDrop(); return; } holdWatch(code, uid); LS.set('hold', h); }
  catch (e) { if (k < 5) setTimeout(() => holdBack(k + 1), 15000); }
}
setTimeout(holdBack, 2500);
// зашли к другу, а он уже свернул игру — присылаем ему уведомление
function knockHost(code) {
  [3500, 5e4].forEach(ms => setTimeout(() => { if (knockHost.c === code || NET.code !== code || !S || S.mode !== 'net' || S.rolls || gProg(S)) return;
    const to = S.started ? (S.players[S.cur] || {}).id : NET.host; if (!to || to === NET.uid || NET.pres[to]) return; knockHost.c = code; pushSend('turn', to, code); }, ms));
}
async function join(code) {
  code = code.trim().toUpperCase();
  if (!validCode(code)) { toast('Код из 4 букв'); return; }
  const name = myName(); LS.set('name', name); $('#netInfo').hidden = true;
  busy(true);
  try {
    const n = await loadNet();
    const { uid, state } = await n.joinRoom(code, name);
    enterRoom(code, uid, state); knockHost(code);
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
    if (e && (e.code === 'notfound' || e.code === 'notmember')) { LS.set('room', null); pzDrop('n' + code); }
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
    try { await navigator.share({ title: 'ЕЦЦЫ by Santix' + (ENV.test ? ' (тест)' : ''), text: 'Сыграем в ЕЦЦЫ? Код игры: ' + NET.code, url }); } catch (e) {}
  } else {
    try { await navigator.clipboard.writeText(url); toast('Ссылка скопирована'); } catch (e) { prompt('Скопируй ссылку', url); }
  }
}
// живые эмодзи-реакции (Noto Animated, CC BY 4.0). Номер в этом списке уходит по сети — новые только в конец
const LIVE_R = [['1f602', '😂'], ['1f60e', '😎'], ['1f929', '🤩'], ['1f973', '🥳'], ['1f92f', '🤯'], ['1f621', '😡'], ['1f62d', '😭'], ['1f631', '😱'], ['1f525', '🔥'], ['1f44f', '👏'], ['1f496', '💖'], ['1f921', '🤡'], ['1f480', '💀'], ['1f389', '🎉'], ['1f60d', '😍']];
function flyLive(i, mine, by) {
  const x = LIVE_R[i]; if (!x) return; flyEmoji(x[1], mine, by, x[0]);
}
function flyEmoji(e, mine, by, ae) {
  const who = mine ? NET.uid : by;
  const pi = S && S.players.findIndex(p => p && (who ? p.id === who : p.id !== NET.uid));
  const box = document.querySelector(`.pl[data-pi="${pi}"]`);
  const rc = box ? box.getBoundingClientRect() : { left: innerWidth / 2 - 50, width: 100, bottom: 120 };
  const el = document.createElement('div'); el.className = 'fly' + (mine ? ' mine' : '') + (ae ? ' live' : ''); el.innerHTML = ae ? `<i data-ae="${ae}">${e}</i>` : emoHtml(e);
  el.style.left = (rc.left + rc.width / 2) + 'px'; el.style.top = (rc.bottom + 8) + 'px';
  document.body.appendChild(el); if (ae) aeMount(el.firstChild, ae, false); setTimeout(() => el.remove(), ae ? 2800 : 2300);
}
// Анимированные реакции — на весь экран у всех игроков
const animOpen = (a, u = unl()) => !a[3] || (u[a[3][0]] | 0) >= a[3][1];
const ANIM_TINT = { ghost: '#b9c3d6', clap: '#ffb347', rocket: '#ff7a2a', rainbow: '#c46bff', thunder: '#5e8bff', diamond: '#39d0ff', dragon: '#3ddc97', salute: '#7b8cff', newyear: '#7bd8ff', sad: '#6f8fd6', snow: '#9fd8ff', fire: '#ff6a2a', lol: '#ffc933', love: '#ff4f9a', boom: '#ff7a2a', cash: '#3ddc97', king: '#ffd34d', yatzy: '#ff6b4a', party: '#c46bff', clown: '#ff4747', skull: '#9aa3b5', cup: '#ffd34d' };
const FIRE_T = [.03, .75, 1.33, 1.68, 2.78]; // моменты взрывов в звуке салюта, с
// Легендарные реакции — свои постановки, а не дождь из эмодзи
const SCENE = {
  dragon(R) { // голова дракона спускается, мотается и поливает экран огнём из пасти; снизу летят искры
    const T = [0, .18, .35, .55, .75, .88, 1], X = [0, 0, -18, 18, -10, 0, 0], at = p => { let k = 0; while (k < 5 && p > T[k + 1]) k++; return X[k] + (X[k + 1] - X[k]) * (p - T[k]) / (T[k + 1] - T[k]); };
    let h = '<i class="drg">🐲</i>';
    for (let k = 0; k < 32; k++) { const t = .7 + k * .065, x = at(t / 3.4); h += `<b class="flm" style="left:calc(50% + ${x.toFixed(1)}vw);--d:${t.toFixed(2)}s;--r:${R(-25, 25).toFixed(0)}deg;--w:${R(-50, 50).toFixed(0)}px"></b>`; }
    for (let k = 0; k < 34; k++) h += `<s class="emb" style="left:${R(0, 100).toFixed(1)}%;--d:${R(.4, 2.4).toFixed(2)}s;--s:${R(1.6, 2.8).toFixed(2)}s;--w:${R(-40, 40).toFixed(0)}px;--z:${R(3, 7).toFixed(1)}px"></s>`;
    return h;
  },
  diamond(R) { // бриллиант падает, крутится в лучах и рассыпается бликами
    let h = '<div class="gw"><b class="rays ice"></b><i class="gem">💎</i></div>';
    for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2 + R(-.1, .1), d = R(110, 230); h += `<s class="spk" style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px;--d:${R(1.05, 1.3).toFixed(2)}s;--z:${R(10, 22).toFixed(0)}px;--c:${['#fff', '#9be8ff', '#ffd1f0', '#c9f3ff'][k % 4]}"></s>`; }
    for (let k = 0; k < 9; k++) { const a = R(0, Math.PI * 2), d = R(140, 260); h += `<i class="gm2" style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d + 160).toFixed(0)}px;--d:${R(1.1, 1.3).toFixed(2)}s;--r:${R(-300, 300).toFixed(0)}deg">💎</i>`; }
    return h;
  },
  cup(R) { // кубок поднимается в золотых лучах, сверху конфетти
    let h = '<div class="gw cupw"><b class="rays gold"></b><i class="gem cupi">🏆</i></div>';
    const C = ['#ffd34d', '#ff4d6d', '#4dc3ff', '#5be37d', '#b06bff', '#fff'];
    for (let k = 0; k < 70; k++) h += `<s class="cnf" style="left:${R(0, 100).toFixed(1)}%;--d:${R(.5, 1.6).toFixed(2)}s;--s:${R(2, 3).toFixed(2)}s;--c:${C[k % C.length]};--r:${R(360, 1080).toFixed(0)}deg;--w:${R(-60, 60).toFixed(0)}px"></s>`;
    return h;
  }
};
// Эпические — один фирменный элемент
const SIG = {
  bolt: () => '<b class="flashw"></b><svg class="bolt" viewBox="0 0 100 300"><path d="M62 0 L28 128 L54 128 L22 300 L84 104 L56 104 L80 0Z"/></svg>',
  arc: () => '<b class="rbw"></b>',
  rays: () => '<b class="rays gold sm"></b>'
};
// Герой реакции — живой эмодзи (lottie) в центре; частицы рисует fx.js на canvas
const HERO = { snow: '2744', fire: '1f525', lol: '1f602', love: '1f496', boom: '1f4a5', cash: '1f4b8', king: '1f451', yatzy: '1f3b2', party: '1f389', clown: '1f921',
  skull: '1f480', newyear: '26c4', sad: '1f622', ghost: '1f47b', clap: '1f44f', thunder: '26a1' }; // радуга — сама дуга на весь экран, эмодзи-герой не нужен
// Кубики на столе отвечают на реакцию: [класс, задержка с]
const DICEFX = { fire: ['scorch', .2], dragon: ['burn', 5.05], snow: ['frost', .8], newyear: ['frost', .8], diamond: ['frost', .4], boom: ['kick', .55], love: ['pulse', .3],
  cash: ['gold', .6], king: ['gold', .5], cup: ['gold', .6], party: ['dance', .2], yatzy: ['dance', .7], lol: ['dance', .2], clown: ['wobble2', .4], skull: ['dead', .3],
  sad: ['wet', .3], ghost: ['ghost', .2], clap: ['hop2', 0], rocket: ['lift', .4], rainbow: ['hue', .2], salute: ['hop2', .5] };
// момент «удара» легендарной сцены (по звуку) — к нему выезжает надпись
const LEG_TIN = { diamond: 1.0, cup: 1.07, dragon: 2.15 };
function bigShake(p) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const sc = inGame() ? $('#game') : $('#setup'); if (!sc) return;
  sc.classList.remove('rshake', 'rshake2'); void sc.offsetWidth; sc.classList.add(p > 1.2 ? 'rshake2' : 'rshake'); clearTimeout(bigShake.t); bigShake.t = setTimeout(() => sc.classList.remove('rshake', 'rshake2'), 700);
  vib(p > 1.2 ? [40, 30, 60] : 35);
}
const inGame = () => $('#game') && $('#game').style.display === 'block';
function diceFx(cls, delay = 0) {
  if (!inGame() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setTimeout(() => { const d = $('#dice'); if (!d) return; d.className = d.className.replace(/\bdfx-\S+/g, '').trim(); void d.offsetWidth; d.classList.add('dfx-' + cls);
    clearTimeout(diceFx.t); diceFx.t = setTimeout(() => d.classList.remove('dfx-' + cls), 2600); }, delay * 1000);
}
// куда «приземляются» частицы: верх кубиков и пол стола в игре, низ экрана — в меню
function fxFloors() {
  const H = innerHeight, f = [{ x1: -50, x2: innerWidth + 50, y: H - 2 }];
  if (!inGame()) return f;
  const tr = $('#dice').closest('.tray'); if (tr) { const r = tr.getBoundingClientRect(); if (r.height) f.push({ x1: r.left + 8, x2: r.right - 8, y: r.bottom - 12 }); }
  dcs().forEach(c => { const r = c.getBoundingClientRect(); if (r.width) f.push({ x1: r.left + r.width * .12, x2: r.right - r.width * .12, y: r.top + r.height * .1 }); });
  return f;
}
// можно ли показать реакцию 3D-сценой: есть WebGL и не включено «меньше движения»
const rxOK = id => rxHas(id) && pet3dOK() && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const rxTier = id => rarOf('react', id);
// iPhone: когда страница закреплена под шторкой, у приложения с экрана «Домой» окно становится короче экрана на высоту статус-бара — снизу чёрная полоса
const scrGap = () => { const d = !ENV.lab && navigator.standalone === true && innerHeight > innerWidth ? screen.height - innerHeight : 0; return d > 0 && d < 80 ? d : 0; };
const scrH = () => innerHeight + scrGap();
const fitGap = () => document.documentElement.style.setProperty('--vgap', scrGap() + 'px');
const rxOpt = id => ({ tier: rxTier(id), light: bgLight(), H: scrH, low: !/iPhone|iPad/.test(navigator.userAgent) && (navigator.hardwareConcurrency || 4) <= 4 });
// заранее готовим реакции из набора игрока: файлы и сцены
const rxReady = () => { if (!pet3dOK()) return; const ids = ANIM.filter(a => animOpen(a) && rxOK(a[0])).map(a => a[0]); if (S && S.mode === 'net') ids.push(...ANIM.map(a => a[0]).filter(x => rxOK(x) && !ids.includes(x))); ids.forEach(id => rxWarm([id], rxOpt(id))); };
// 3D-реакция: грузим модели и звук вместе; не успели за 2,5 с — играет плоская версия
function playAnim(i, by) {
  const a = ANIM[i]; if (!a) return;
  if (!rxOK(a[0])) return playAnim2d(i, by);
  const id = a[0], tier = rxTier(id), snd = cfg.sound && (!by || cfg.sndReact); let buf = null, done = false, kit = null;
  const box = document.createElement('div'); box.className = 'anim r3' + (tier === 'l' ? ' cine' : '') + ' r-' + rarOf('react', id); box.setAttribute('aria-hidden', 'true'); box.style.setProperty('--tin', '.35s'); box.style.setProperty('--tint', ANIM_TINT[id] || '#ff6b4a');
  let h = tier === 'l' ? '<span class="ltag">★ ЛЕГЕНДАРНАЯ РЕАКЦИЯ</span>' : '';
  if (a[4].x && TXT_OK.has(id)) h += `<em${id === 'yatzy' || id === 'cup' ? ` class="gold${id === 'cup' ? ' champ' : ''}"` : ''}>${a[4].x}</em>`;
  const p = by && S && S.players.find(z => z && z.id === by); if (p) h += `<small>${a[2]} ${esc(p.name)}</small>`; box.innerHTML = h;
  rxTap(1); let tapped = true; const ready = () => { if (tapped) { tapped = false; rxTap(-1); } };
  const flat = () => { if (!done) { done = true; ready(); playAnim2d(i, by); } };
  const go = async () => { if (done) return; done = true;
    const run = await Promise.race([rxPrep(id, kit, { ...rxOpt(id), fireT: FIRE_T, onStrike: () => diceFx('zap'), onShake: bigShake }), new Promise(r => setTimeout(r, 2500, 'late'))]); ready(); if (run === null) return; if (run === 'late') rxCancel(); if (!run || run === 'late') return playAnim2d(i, by);
    let clock = snd && buf ? playAt(buf) : null; if (!clock) { const p0 = performance.now(); clock = () => (performance.now() - p0) / 1000; }
    const begin = () => { document.body.appendChild(box); document.documentElement.classList.add('rxon'); clearTimeout(playAnim.t); playAnim.t = setTimeout(() => document.documentElement.classList.remove('rxon'), rxDur(id) * 1000);
      document.querySelectorAll('.anim.r3').forEach(e => e !== box && e.remove());
      run(clock);
      if (DICEFX[id]) diceFx(...DICEFX[id]); setTimeout(() => box.remove(), rxDur(id) * 1000);
      if (a[4].t === 'fire') FIRE_T.forEach((t, b) => setTimeout(() => vib(b === 4 ? 60 : 35), t * 1000)); else vib(30); };
    const wait = () => clock() >= 0 ? begin() : requestAnimationFrame(wait); wait(); };
  Promise.all([rxLoad(id).then(k => { kit = k; }), snd ? Promise.race([loadFile('a-' + id).then(b => { buf = b; }, () => {}), new Promise(r => setTimeout(r, 900))]) : null]).then(go, flat); setTimeout(flat, 2500);
}
function playAnim2d(i, by) {
  const a = ANIM[i]; if (!a) return;
  const fx = a[4], R = (x, y) => x + Math.random() * (y - x);
  const box = document.createElement('div'); box.className = 'anim ' + fx.t + (fx.extra ? ' rain' : '') + ' r-' + rarOf('react', a[0]) + (fx.sc ? ' sc-' + fx.sc : ''); box.setAttribute('aria-hidden', 'true');
  box.style.setProperty('--tint', ANIM_TINT[a[0]] || '#ff6b4a');
  let h = '';
  const cfx = fxHas(a[0]), hero = HERO[a[0]];
  if (hero) { loadLottie().catch(() => {}); aeGet(hero).catch(() => {}); }
  if (fx.beat) h += `<span class="beat"${hero ? ` data-ae="${hero}"` : ''}>${fx.beat}</span>`; // большое сердце бьётся в центре
  else if (hero && fx.t !== 'drop') h += `<i class="fxh" data-ae="${hero}">${a[2]}</i>`;
  const doShake = () => { if (fx.shake && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const sc = $('#game').style.display === 'block' ? $('#game') : $('#setup'); sc.classList.remove('rshake'); void sc.offsetWidth; sc.classList.add('rshake'); setTimeout(() => sc.classList.remove('rshake'), 450); } }; // трясём экран под анимацией, а не саму анимацию
  const pick = () => fx.p[Math.floor(Math.random() * fx.p.length)];
  if (!cfx && (fx.t === 'rain' || fx.t === 'rise')) for (let k = 0; k < fx.n; k++)
    h += `<i style="left:${R(-4, 96).toFixed(1)}%;--d:${R(0, 1.2).toFixed(2)}s;--s:${R(1.6, 2.6).toFixed(2)}s;--r:${R(-200, 200).toFixed(0)}deg;--w:${R(-60, 60).toFixed(0)}px;font-size:${R(26, 54).toFixed(0)}px">${pick()}</i>`;
  if (!cfx && fx.t === 'burst') for (let k = 0; k < fx.n; k++) {
    const ang = R(0, Math.PI * 2), dist = R(120, 260);
    h += `<i style="--x:${(Math.cos(ang) * dist).toFixed(0)}px;--y:${(Math.sin(ang) * dist).toFixed(0)}px;--d:${R(0, .25).toFixed(2)}s;--r:${R(-360, 360).toFixed(0)}deg;font-size:${R(30, 58).toFixed(0)}px">${pick()}</i>`;
  }
  if (!cfx && fx.t === 'fire') {
    const C = ['#ff2d55', '#ffb000', '#1e9bff', '#22c55e', '#d946ef', '#ff6b00'];
    FIRE_T.forEach((d, b) => {
      const cx = R(20, 80), cy = R(18, 55), col = C[b % C.length], sm = b === 3 ? .6 : 1;
      h += `<b class="flash" style="left:${cx}%;top:${cy}%;--d:${d}s;--c:${col}"></b>`;
      for (let k = 0; k < 24; k++) { const ang = k / 24 * Math.PI * 2, dist = R(80, 150) * sm;
        h += `<b style="left:${cx}%;top:${cy}%;--x:${(Math.cos(ang) * dist).toFixed(0)}px;--y:${(Math.sin(ang) * dist).toFixed(0)}px;--d:${d}s;--c:${k % 3 ? col : C[(b + 2) % C.length]}"></b>`; }
    });
  }
  if (!cfx && fx.extra) for (let k = 0; k < fx.n; k++) h += `<i style="left:${R(-4, 96).toFixed(1)}%;--d:${R(.2, 1.6).toFixed(2)}s;--s:${R(2, 3).toFixed(2)}s;--r:${R(-200, 200).toFixed(0)}deg;--w:${R(-60, 60).toFixed(0)}px;font-size:${R(22, 44).toFixed(0)}px">${fx.extra[Math.floor(Math.random() * fx.extra.length)]}</i>`;
  // салют: на Android телефон вздрагивает на каждом взрыве (на iPhone система не даёт вибрацию без касания)
  if (fx.sig && !cfx) h += SIG[fx.sig]();
  if (fx.t === 'drop') h += `<i class="big"${hero ? ` data-ae="${hero}"` : ''}>${fx.p[0]}</i>`;
  const tier = cfx ? fxTier(a[0]) : '', cine = tier === 'l' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (fx.t === 'scene' && !cine) h += SCENE[fx.sc](R);
  if (cine) { box.classList.add('cine'); box.style.setProperty('--tin', (LEG_TIN[a[0]] || 1) + 's');
    h += `<b class="slash s1"></b><b class="slash s2"></b><span class="ltag">★ ЛЕГЕНДАРНАЯ РЕАКЦИЯ</span>`; }
  else if (tier === 'e') h += '<span class="ltag etag">◆ ЭПИЧЕСКАЯ</span>';
  if (fx.x && (TXT_OK.has(a[0]) || !cfx)) h += `<em${a[0] === 'yatzy' ? ' class="gold"' : ''}>${fx.x}</em>`; // надпись — у реакций-«выкриков»; сцены и легендарки говорят анимацией
  const p = by && S && S.players.find(z => z && z.id === by);
  if (p) h += `<small>${a[2]} ${esc(p.name)}</small>`;
  box.innerHTML = h;
  // картинка идёт по часам звука: звук ставим на точное время, сцену запускаем, когда звук реально зазвучал в динамике.
  // если звук не успел загрузиться — играем без него (лучше без звука, чем звук не в такт)
  const f = 'a-' + a[0], snd = cfg.sound && (!by || cfg.sndReact), needD = a[0] === 'dragon' && cine;
  let buf = null;
  const go = () => { if (go.d) return; go.d = 1;
    let clock = snd && buf ? playAt(buf) : null;
    if (!clock) { const p0 = performance.now(); clock = () => (performance.now() - p0) / 1000; }
    const begin = () => { document.body.appendChild(box); doShake(); box.querySelectorAll('[data-ae]').forEach(el => aeMount(el, el.dataset.ae, true));
      if (cfx) fxPlay(a[0], { floors: fxFloors, fireT: FIRE_T, onStrike: () => diceFx('zap'), onShake: bigShake, clock });
      if (DICEFX[a[0]]) diceFx(...DICEFX[a[0]]);
      setTimeout(() => box.remove(), cine ? 5000 : fx.t === 'scene' ? 4200 : 3600);
      if (fx.t === 'fire') FIRE_T.forEach((t, b) => setTimeout(() => vib(b === 4 ? 60 : 35), t * 1000)); // салют: вибро на каждом взрыве (Android)
      else vib(30); };
    const wait = () => clock() >= 0 ? begin() : requestAnimationFrame(wait); wait(); };
  const ready = [snd ? loadFile(f).then(b => { buf = b; }) : null, needD ? dragonLoad() : null, hero ? Promise.all([loadLottie(), aeGet(hero)]) : null].filter(Boolean);
  if (ready.length) { Promise.all(ready).then(go, go); setTimeout(go, needD ? 1500 : 700); } else go();
}
let reactT = 0;
function sendReact(i, k = 'e') {
  $('#reactBar').hidden = true;
  if (!net || !NET.code || Date.now() - reactT < 1200) return;
  reactT = Date.now();
  if (k === 's') { flyEmoji(SND[i][0], true); playSnd(i); } else if (k === 'm') { flyEmoji(MEME[i][0], true); playMeme(i); } else if (k === 'a') { playAnim(i); } else if (k === 'l') { flyLive(i, true); sfx.tick(); } else { flyEmoji(EMO[i], true); sfx.tick(); }
  net.react(NET.code, i, k).catch(e => { console.warn(e); toast('Реакция не отправилась'); });
}

/* ---------- screens & events ---------- */
function setMode(m) {
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  $('#localForm').hidden = m !== 'local'; $('#botForm').hidden = m !== 'bot'; $('#netForm').hidden = m !== 'net';
  LS.set('tab', m);
}
let invite = null;
function setInvite(code) {
  invite = code;
  $('#inviteBox').hidden = !code; $('#inviteBtn').hidden = !code; $('#ownBtn').hidden = !code;
  $('#hostBtn').hidden = !!code; $('#codeRow').hidden = !!code; $('#netNote').hidden = !!code; $('#seatBox').hidden = !!code;
  if (code) { $('#invCode').textContent = code; $('#inviteBtn').textContent = 'Войти в игру ' + code; $('#code').value = code; }
}
function start() { setTimeout(renderPetGame, 420); // сначала экран партии, потом 3D-питомец
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (!S || S.mode !== 'net') return; rxReady(); loadLottie().catch(() => {}); ['1f525', '1f602', '1f496', '1f4a5'].forEach(c => aeGet(c).catch(() => {})); }), 1200); sel = null; diceBuilt = false; animating = false; clearInterval(heroTimer); stopSnow(); setTimeout(preloadSounds, 1500); $('#setup').style.display = 'none'; $('#game').style.display = 'block'; scrollTo(0, 0); render(); botKick(); }
function valid(n) {
  if (!n || typeof n !== 'object' || !Array.isArray(n.players) || !Array.isArray(n.sc)) return false;
  const k = n.players.length;
  return Array.isArray(n.dice) && n.dice.length === 5 && n.dice.every(d => d >= 1 && d <= 6) && k >= 2 && k <= 4 && n.sc.length === k &&
    n.players.every(p => p === null || (p && typeof p.name === 'string' && typeof p.id === 'string')) && Number.isInteger(n.cur) && n.cur >= 0 && n.cur < k;
}

// --- «Один телефон»: 2–4 игрока ---
const pInputs = () => [...document.querySelectorAll('#plist input')];
function renderPlist(names) {
  $('#plist').innerHTML = names.map((n, i) => `<div class="prow2"><label class="field"><span>Игрок ${i + 1}</span><input data-pn="${i}" maxlength="14" placeholder="Игрок ${i + 1}" autocomplete="off" enterkeyhint="${i < names.length - 1 ? 'next' : 'go'}" value="${esc(n)}"></label>${i >= 2 ? `<button type="button" class="icon rm" data-rm="${i}" aria-label="Убрать игрока">✕</button>` : ''}</div>`).join('');
  $('#addP').hidden = names.length >= 4;
  $('#localGo').textContent = ['Играть', 'Играть', 'Играть', 'Играть втроём', 'Играть вчетвером'][names.length];
  renderChips();
}
function renderChips() {
  const st = ST(), used = new Set(pInputs().map(i => i.value.trim().toLowerCase()));
  const ps = Object.entries(st.p).filter(([k, r]) => k.startsWith('p_') && !used.has(r.name.toLowerCase())).sort((a, b) => (b[1].g || 0) - (a[1].g || 0)).slice(0, 8);
  $('#chips').innerHTML = ps.length ? ps.map(([k, r]) => `<button type="button" data-chip="${esc(r.name)}">${esc(r.name)}</button>`).join('') : '';
}
let lastFocus = 0;
document.addEventListener('focusin', e => { if (e.target.matches('#plist input')) lastFocus = +e.target.dataset.pn; });

// --- «С ботом» ---
const BOTN = ['Кубик', 'Фишка', 'Шанс'];
const botCfg = Object.assign({ lv: 'normal' }, LS.get('botCfg', {}));
function renderBotForm() {
  const u = unl(); $('#botHint').textContent = `Побеждай бота — открывай цвета кубиков и темы. Победы: лёгкий ${u.easy}, средний ${u.normal}, сложный ${u.hard}, мастер ${u.master | 0}.`;
  $('#lvSeg').innerHTML = LEVELS.map(([id, n]) => `<button type="button" data-lv="${id}" class="${botCfg.lv === id ? 'on' : ''}">${n}</button>`).join('');
}

function renderSetup() {
  $('#setup').style.display = 'flex'; $('#game').style.display = 'none'; setTimeout(eggCheck, 1200); hero(); if (nyReady) applyNY();
  const g = LS.get('game', null), rs = g && !g.over && valid(g); $('#resumeBtn').style.display = 'none'; renderPaused(); renderAgain(rs || pzList().length > 0);
  const n = LS.get('names', []); renderPlist(n.length >= 2 ? n.slice(0, 4) : [n[0] || '', n[1] || '']);
  $('#nn').value = LS.get('name', '') || ME().name; $('#bn').value = LS.get('botName', '') || ME().name || n[0] || '';
  renderMeBtn();
  renderBotForm(); renderSeats(); renderTour(); renderOnline(); startSnow();
  busy(false);
}
function renderTour() { document.querySelectorAll('.tsw').forEach(b => { b.classList.toggle('on', !!tourN); b.querySelector('em').textContent = tourN ? `${tourN} ${tourN === 3 ? 'партии' : 'партий'} · таблица очков` : 'выкл'; }); }
function renderSeats() { $('#seatSeg').innerHTML = [2, 3, 4].map(n => `<button type="button" data-seats="${n}" class="${netSeats === n ? 'on' : ''}">${n}</button>`).join(''); }
const sndMode = () => cfg.sound ? 2 : cfg.vibro ? 1 : 0; // 0 — без звука, 1 — вибро, 2 — звук (и вибро)
function renderSettings() {
  document.querySelectorAll('[data-tg]').forEach(b => b.querySelector('.sw').classList.toggle('on', cfg[b.dataset.tg]));
  renderPush(); $('#volRange').value = cfg.vol; $('#volVal').textContent = cfg.vol + '%';
  document.querySelectorAll('[data-tgi]').forEach(b => { const w = b.querySelector('.sw'); if (w) w.classList.toggle('on', !cfg[b.dataset.tgi]); });
  const sm = sndMode(); document.querySelectorAll('[data-smode]').forEach(b => b.classList.toggle('on', +b.dataset.smode === sm)); $('.volrow').classList.toggle('mute', !cfg.sound);
  renderColl();
  const me = ME(), acc = LS.get('acct', null);
  $('#setAv').innerHTML = avHtml(me.av, me.name, 'bav'); $('#setName').textContent = me.name;
  $('#setAcc').textContent = acc ? '☁️ ' + acc.email : 'Войди, чтобы играть с одного аккаунта на всех устройствах';
  $('#setAcc').classList.toggle('on', !!acc);
  $('#menuBtn').style.display = $('#game').style.display === 'block' ? 'block' : 'none';
}
/* ---------- коллекция: кубики, темы, анимации ---------- */
/* ---------- секретные мем-ачивки ---------- */
const secQ = [];
const secQuiet = new Set();
function secret(id, quiet) {
  if (quiet) secQuiet.add(id);
  const x = SECRET.find(a => a[0] === id); if (!x || (unl()['m_' + id] | 0) || secQ.includes(id)) return;
  gain('m_' + id, { set: 1 }); secQ.push(id); if (secQ.length === 1) secShow();
}
function secShow() {
  const id = secQ[0]; if (!id) return;
  const x = SECRET.find(a => a[0] === id), t = TITLES.find(a => a[0] === 'm_' + id), el = $('#achPop');
  el.innerHTML = `<i>${x[1]}</i><span><small>🤫 Секретная ачивка!</small><b>${esc(x[2])}</b><em>${esc(x[3])}</em>${t ? `<s>🎁 Титул «${esc(t[1])}»</s>` : ''}</span>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); if (!secQuiet.delete(id)) playFile(x[4], .8); vib([40, 30, 80]);
  clearTimeout(secShow.t); secShow.t = setTimeout(() => { el.classList.remove('show'); secQ.shift(); setTimeout(secShow, 400); }, 3400);
}

/* ---------- сундуки ----------
   Деревянный — за очки сундука (каждая партия +1, победа +1, ЕЦЦЫ +1, 250+ очков +1; 10 очков = сундук)
   Серебряный — все задания дня, 7 дней входа подряд, победа над Мастером
   Золотой — победа в турнире, каждая 10-я победа по сети
   Всё хранится счётчиками прогресса (chp, cw/cs/cg — получено, ow/os/og — открыто), поэтому сундуки общие на все устройства аккаунта */
// Очки сундука общие: каждый сундук открывается своим шагом по одной шкале + свои особые условия
const CH_MIN = 60;
const CH_OLD = { w: 12, s: 40, g: 120 }, CH_STEP = { w: 15, s: 60, g: 200 };
// Шкалы стали длиннее. Очки до перехода (chb) считаются по старым шагам, начатая шкала переносится в той же доле — ничего не пропадает
const chFill = (u, t) => { const p = u.chp | 0, b = Math.min(p, u.chb == null ? p : u.chb | 0), o = CH_OLD[t], n = CH_STEP[t], x = (p - b) * o + (b % o) * n; return { n: Math.floor(b / o) + Math.floor(x / (o * n)), at: Math.floor(x % (o * n) / o) }; };
// Сундук из очков: шкалы копятся у всех трёх сундуков сразу
const fromPts = (u, t) => chFill(u, t).n;
// Сколько очков и бонусных сундуков даёт партия. Нечестные партии не засчитываются (причина показывается в итогах).
// яйцо греется засчитанными партиями; вылупляется случайный питомец, которого ещё нет
function eggTick() { if (eggs()) eggShift(EGG_GAME_H); } // засчитанная партия ускоряет на час
let eggBusy = false;
function eggCheck(delay = 700) {
  if (eggBusy || inGame() || $('#welOv').classList.contains('show') || $('#hatchOv').classList.contains('show')) return; // посреди партии не отвлекаем — покажем в меню
  const t = eggAt(); if (!t || Date.now() < t) return;
  const left = eggPool().filter(x => !petOwn(x[0])); if (!left.length) return;
  const k = LS.get('eggK', '') || eggCur(), E = EGG_T[k] || EGG_T.w, same = left.filter(x => petRar(x[0]) === E[2]);
  // своего вида не осталось — берём следующий по ценности, а если и его нет — любой
  const ord = { c: ['c', 'r', 'l'], r: ['r', 'l', 'c'], l: ['l', 'r', 'c'] }[E[2]], pool = ord.map(r => left.filter(x => petRar(x[0]) === r)).find(a => a.length) || left;
  eggBusy = true; LS.set('eggT', 0); LS.set('eggK', '');
  const pet = (same.length ? same : pool)[Math.floor(Math.random() * (same.length ? same : pool).length)];
  gain('pet_' + pet[0], { set: 1 }); gain(E[1], { add: 1 }); const first = !cfg.pet; if (first) { cfg.pet = pet[0]; LS.set('cfg', cfg); }
  pubSoon(); eggAt();
  const show = () => { if (inGame() || document.querySelector('#welOv.show')) return setTimeout(show, 1000); eggBusy = false; hatchShow(pet, k, first); }; // успел уйти в партию — подождём меню
  setTimeout(show, delay);
}
// яйцо трескается на глазах, из него выходит питомец
function hatchShow(pet, k, first) {
  const E = EGG_T[k] || EGG_T.w, r = petRar(pet[0]), st = $('#hatchSt'); hatchShow.pet = pet[0]; st.style.setProperty('--rc', RAR_N[r][1]); st.style.setProperty('--cc', RAR_N[r][1]);
  st.className = 'chstage shake'; st.innerHTML = `<div class="chbox hegg he-${k}">${COLL.eggArt(k)}<i class="ecr"></i></div><div class="chtxt"><b>${E[3]} трескается…</b></div>`; $('#hatchOv').classList.add('show');
  [0, 300, 600, 860].forEach((ms, i) => setTimeout(() => { if (cfg.sound) UI.wood(260 + i * 60, 0, .2 + i * .1); vib(12 + i * 8); }, ms)); setTimeout(() => st.classList.add('glow'), 620);
  setTimeout(() => { st.className = 'chstage open r-' + r;
    st.innerHTML = `<div class="chrays"></div><span class="pstage" id="hatchPet"></span><div class="chtxt"><span class="rl r-${r}">${COLL.pips(r)}${COLL.rname('pet', r)}</span><b>${esc(pet[2])}</b><small>${first ? 'Твой новый питомец. Теперь живёт на главной и болеет за тебя в партиях' : 'Новый питомец в твоей коллекции'}</small></div>
      <div class="chbtns"><button type="button" class="btn" data-act="hatchOk" data-on="${first ? '' : '1'}">${first ? 'Привет!' : 'Взять с собой'}</button>${first ? '' : '<button type="button" class="btn ghost" data-act="hatchOk">Оставить в коллекции</button>'}</div>`;
    petStage('hatch', $('#hatchPet'), pet[0]); playFile(r === 'l' ? 'c-leg' : r === 'c' ? 'c-rare' : 'c-epic', .8); vib([40, 60, 80]); renderPetGame(); renderPetHome(); if ($('#collOv').classList.contains('show')) renderColl();
  }, 1150);
}
function hatchOk(on) { $('#hatchOv').classList.remove('show'); if (on) setPet(hatchShow.pet); if (PST.hatch) { PST.hatch.dispose(); delete PST.hatch; } setTimeout(eggCheck, 900); }
function chestScore(mi, w, t, ids, bot, champ) {
  const v = t[mi], sc = S.sc[mi], win = mi === w, g = LS.get('gT', {}), dur = g.gid === S.gid ? (Date.now() - g.t) / 1000 : 0;
  const hum = S.players.map((_, i) => i).filter(i => i !== mi && !S.players[i].bot), r = { pts: 0, cs: 0, cg: 0, nwh: 0, kw: 0, ks: 0, kg: 0, why: '' };
  // Защита от фарма: время (не меньше ~4 с на ход каждого живого игрока, с ботом — минута)
  // и минимум очков соперника: даже без перебросов честно набирают 60+, а слив даёт 5–55
  const minT = hum.length ? 4 * 15 * S.players.length : 60;
  if (dur < minT) r.why = `партия сыграна слишком быстро (меньше ${Math.round(minT / 60 * 10) / 10} мин)`.replace('.', ',');
  else if (hum.some(i => t[i] < CH_MIN)) r.why = `у соперника меньше ${CH_MIN} очков — похоже на слив`;
  if (r.why) return r;
  let p = 1; if (win) p += bot ? ({ easy: 0, normal: 1, hard: 2, master: 3 }[bot.bot] | 0) : hum.length ? 2 : 0;
  if (sc.yz === 50) p++; if (v >= 250) p++;
  r.pts = p;
  const u = unl(), strong = bot && (bot.bot === 'hard' || bot.bot === 'master');
  // особые условия — сразу целый сундук
  if (win && bot && bot.bot === 'master' && ((u.master | 0) + 1) % 5 === 0) r.cs++; // каждая 5-я победа над Мастером — серебряный
  if (champ && (S.mode === 'net' || strong)) champ >= 5 ? r.cg++ : r.cs++; // турнир по сети или с сильными ботами: 5 партий — золотой, 3 — серебряный
  if (win && S.mode === 'net') { r.nwh = 1; if (((u.nwh | 0) + 1) % 10 === 0) r.cg++; } // каждая 10-я победа по сети — золотой
  return r;
}
const CHEST = { w: [':cw:', 'Деревянный', { c: 70, r: 25, e: 5, l: 0 }, '#b5763d'], s: [':cs:', 'Серебряный', { c: 20, r: 50, e: 24, l: 6 }, '#c9d3df'], g: [':cg:', 'Золотой', { c: 0, r: 20, e: 50, l: 30 }, '#f2be2e'] };
const chestCnt = (u = unl()) => Object.fromEntries(['w', 's', 'g'].map(t => [t, Math.max(0, fromPts(u, t) + (u['c' + t] | 0) - (u['o' + t] | 0))]));
const chestTotal = (u = unl()) => { const c = chestCnt(u); return c.w + c.s + c.g; };
// рисованный сундук: цвет — материал (дерево / серебро / золото)
const pvUrl = f => { const u = `ae/pv/${f}.webp`; return mv(u) === u ? '' : mv(u); };
const chestSvg = (t, cls = '') => pvUrl('it-chest-' + t) ? img('chsvg ' + cls, pvUrl('it-chest-' + t)) : chestDraw(t, cls);
const chestDraw = (t, cls) => { const c = CHEST[t][3], m = t === 'w' ? '#7a8088' : t === 's' ? '#6f7f95' : '#b8860b';
  return `<svg class="chsvg ${cls}" viewBox="0 0 120 104" aria-hidden="true"><ellipse cx="60" cy="98" rx="46" ry="5" fill="rgba(0,0,0,.22)"/>
  <path d="M12 50V32Q12 12 60 12Q108 12 108 32V50Z" fill="${c}"/><path d="M12 50V32Q12 12 60 12Q108 12 108 32V50Z" fill="url(#chl${t})"/>
  <rect x="12" y="50" width="96" height="44" rx="7" fill="${c}"/><rect x="12" y="50" width="96" height="44" rx="7" fill="rgba(0,0,0,.16)"/>
  <rect x="25" y="14" width="9" height="80" rx="2" fill="${m}"/><rect x="86" y="14" width="9" height="80" rx="2" fill="${m}"/>
  <rect x="8" y="45" width="104" height="10" rx="4" fill="${m}"/>
  <rect x="49" y="44" width="22" height="24" rx="5" fill="#ffd34d" stroke="#8a5a00" stroke-width="2"/><circle cx="60" cy="54" r="3.4" fill="#5a3a00"/><rect x="58.6" y="55" width="2.8" height="7" rx="1.2" fill="#5a3a00"/>
  <defs><linearGradient id="chl${t}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs></svg>`; };
const chestItems = () => REWARDS().filter(x => x.c[0].startsWith('c_'));
const CH_GIFT = { w: 'сектор «Сундук» в колесе удачи', s: 'каждая 5-я победа над Мастером · турнир на 3 партии · 7 дней входа подряд', g: 'турнир на 5 партий · каждая 10-я победа по сети · джекпот в колесе' };
const KIND_N = { dice: 'Кубики', skin: 'Тема', react: 'Реакция', style: 'Фон профиля', title: 'Титул', frame: 'Обводка аватарки', ava: 'Живая аватарка' };
function chestRoll(t) {
  const u = unl(), w = CHEST[t][2], free = r => chestItems().filter(x => rarOf(x.kind, x.id) === r && !((u[x.c[0]] | 0) >= 1));
  let x = Math.random() * 100, r = 'c'; for (const k of ['l', 'e', 'r', 'c']) { if (x < w[k]) { r = k; break; } x -= w[k]; }
  // эта редкость уже собрана — берём пониже; повыше — никогда (иначе легендарки сыпались бы, когда простые закончились), иначе бонус в рюкзак
  const i = RAR_ORD.indexOf(r), order = [r, ...RAR_ORD.slice(i + 1)];
  for (const rr of order) { const pool = free(rr); if (pool.length) return pool[Math.floor(Math.random() * pool.length)]; }
  return null; // всё собрано — компенсация
}
const eggCan = (u = unl()) => { const p = eggPool(); return eggs(u) + p.filter(x => petOwn(x[0], u)).length < p.length; };
// Осколки: немного в каждом сундуке, много — если выпавшей редкости уже не осталось. На них открывают любой предмет из сундуков
const SHARD = { add: { w: 1, s: 3, g: 8 }, dry: { w: 5, s: 15, g: 40 }, cost: { c: 30, r: 80, e: 200, l: 500 } };
const shards = (u = unl()) => Math.max(0, (u.shg | 0) - (u.shs | 0)), shN = n => `${n} ${plural(n, 'осколок', 'осколка', 'осколков')}`;
function chestOpen(t) {
  if (chestCnt()[t] <= 0) return null;
  const it = chestRoll(t), ch = { ['o' + t]: { add: 1 } };
  if (it) ch[it.c[0]] = { set: 1 };
  const sh = (it ? SHARD.add : SHARD.dry)[t]; ch.shg = { add: sh };
  const can = eggCan(), ek = can && (Math.random() < EGG_CHANCE[t] || LS.get('eggMiss', 0) >= EGG_PITY - 1) ? EGG_OF_CHEST[t] : ''; if (can) LS.set('eggMiss', ek ? 0 : LS.get('eggMiss', 0) + 1); // 15-й сундук подряд без яйца — яйцо точно
  if (ek) ch[EGG_T[ek][0]] = { add: 1 };
  gainAll(ch); pubSoon();
  // бонус сверху: деревянный — иногда билет, серебряный — билет, золотой — два
  const bn = t === 'g' ? 2 : t === 's' ? 1 : Math.random() < .3 ? 1 : 0, bk = ['reroll', 'theme', 'dice', 'salute', 'warm'][Math.floor(Math.random() * 5)];
  if (it && bn) { invAdd(bk, bn); it.bonus = INV.find(z => z[0] === bk)[1] + ' ' + INV.find(z => z[0] === bk)[2] + (bn > 1 ? ' ×' + bn : ''); }
  if (it) { it.egg = ek; it.sh = sh; return it; }
  return { kind: 'shard', id: 'shard', name: shN(sh), egg: ek };
}
// блок в итогах партии: новый сундук с кнопкой «Открыть» или прогресс до деревянного
function chestToast(n) { toast(`🧰 ${n > 1 ? 'Новые сундуки: ' + n : 'Новый сундук!'} Открой в Коллекции`); ui('reward'); renderChestBadge(); }
function renderChestBadge() {
  const n = chestTotal(), b = $('#chB'), ic = document.querySelector('.bchi');
  if (b) { b.hidden = !n; b.textContent = n; b.closest('button').classList.toggle('glow', n > 0); }
  if (ic && !ic.firstChild) ic.innerHTML = ico('chest'); document.querySelectorAll('i[data-i]:empty').forEach(e => { e.innerHTML = ico(e.dataset.i); });
  renderDayBadge();
}
// бейдж «Задания»: сколько прокрутов колеса доступно, иначе — сколько заданий дня осталось
function renderDayBadge() {
  const b = $('#dyB'); if (!b) return;
  let left = 0, todo = 0; try { left = spinsInfo().left; const d = dayState(); todo = dayTasks(d.day).filter(([id, , n]) => (d.p[id] | 0) < n).length; } catch (e) { }
  b.hidden = !left && !todo; b.textContent = left ? '🎡' + (left > 1 ? left : '') : todo; b.classList.toggle('spin', !!left); b.classList.toggle('dt', !left); // есть что забрать — цифра, просто новое — точка
  b.closest('button').classList.toggle('glow', left > 0);
}
// превью предмета (для сундука и коллекции друга)
function itemPrev(kind, id, big) {
  if (kind === 'dice') { const d = DICE.find(x => x[0] === id); return d ? `<span class="dpick ipv">${dicePrev(id, big)}</span>` : ''; }
  if (kind === 'skin') { const k = SKINS.find(x => x[0] === id); return k ? `<i class="ipv isk" style="background:${k[2]}"></i>` : ''; }
  if (kind === 'react') { const a = ANIM.find(x => x[0] === id); return a ? `<i class="ipv iem">${a[2]}</i>` : ''; }
  if (kind === 'style') return `<i class="ipv phero" data-ps="${id}"${big && SCENES['st-' + id] ? ` style="background-image:url(${mv('ae/bg/st-' + id + '.webp')})"` : ''}></i>`;
  if (kind === 'title') { const x = TITLES.find(y => y[0] === id); if (x && big) return `<i class="ipv iem">${esc(x[1].split(' ')[0])}</i>`; return `<i class="ipv itl">${x ? esc(x[1]) : ''}</i>`; }
  if (kind === 'frame' && big) return `<i class="ipv ifr">${avFrame(avHtml(ME().av, ME().name || '?', 'av'), id)}</i>`;
  if (kind === 'frame') return `<i class="ipv">${avFrame(`<span class="av noav">${esc((ME().name || '?').charAt(0).toUpperCase())}</span>`, id)}</i>`;
  if (kind === 'ava') { const a = AVA.find(x => x[0] === id); return `<i class="ipv iem" data-ae="${id}">${a ? a[1] : ''}</i>`; }
  if (kind === 'pet') return `<i class="ipv ipt">${COLL.art('pet', id)}</i>`;
  if (kind === 'shard') return `<i class="ipv ipt">${COLL.itArt('shard')}</i>`;
  if (kind === 'egg' || kind === 'egr' || kind === 'egl') return '<i class="ipv iem">🥚</i>';
  if (kind === 'inv') { const v = INV.find(x => x[0] === id); return `<i class="ipv iem">${v ? v[1] : '🎁'}</i>`; }
  return '';
}
let chBusy = false, chLast = null;
// 🧪 только тестовая версия: выдать себе сундуки, очки и прокруты
function devPanel() {
  if (!ENV.test) return '';
  return `<div class="devp"><b>🧪 Тест</b><button type="button" data-dev="all" class="dall">🔓 Открыть всё</button>${LS.get('devSnap', null) ? '<button type="button" data-dev="undo">↩ Вернуть как было</button>' : ''}<button type="button" data-dev="xp10">+10 опыта</button><button type="button" data-dev="lvup">+1 уровень</button><button type="button" data-dev="lvreset">Сбросить уровень</button><button type="button" data-dev="newbie">Как новичок</button><button type="button" data-dev="cw">+🪵</button><button type="button" data-dev="cs">+🥈</button><button type="button" data-dev="cg">+👑</button><button type="button" data-dev="chp">+10 очков</button><button type="button" data-dev="spin">+🎡</button><button type="button" data-dev="egg">+🥚</button><button type="button" data-dev="hatch">🐣 почти</button><button type="button" data-dev="spin0">🎡 сброс дня</button><button type="button" data-dev="pets">🐾 Тестер животных</button><button type="button" data-dev="lab">🎨 Тестер косметики</button></div>`;
}
// 🧪 тест: [атрибут кнопки, список, где условие, как найти]
const DEV_MAP = [['dice', () => DICE, 2], ['skin', () => SKINS, 3], ['pst', () => STYLES, 2], ['ttl', () => TITLES, 2], ['pfr', () => FRAMES, 2], ['ava', () => AVA, 3], ['apv', () => ANIM, 3, 1], ['anim', () => ANIM, 3, 1]];
function devOpen(c) { if (c && (unl()[c[0]] | 0) < c[1]) gain(c[0], { set: c[1] }); }
function devUnlockAll() {
  if (!LS.get('devSnap', null)) LS.set('devSnap', LS.get('unlock', {}));
  DEV_MAP.forEach(([, arr, ci]) => arr().forEach(x => devOpen(x[ci])));
  PETS.forEach(x => gain('pet_' + x[0], { set: 1 })); gain('stk', { set: 1 });
  LS.set('itm', {}); const u = unl(), f = {}; if ((u.xp | 0) < lvlXp(30)) f.xp = { add: lvlXp(30) - (u.xp | 0) }; for (let L = 2; L <= 30; L++) f['lvg' + L] = { set: 1 }; gainAll(f); // все уровни без сцен
  toast('🧪 Открыто всё: реакции, стикеры, кубики, темы, фоны, титулы, обводки, аватарки, питомцы');
}
function devRefresh() { renderChestBadge(); if ($('#collOv').classList.contains('show')) renderColl(); if ($('#chestOv').classList.contains('show')) renderChests(); if ($('#profOv').classList.contains('show')) renderProfile();
  if ($('#edOv').classList.contains('show')) renderEdit(); if ($('#avOv').classList.contains('show')) renderAvOv(); if (!$('#reactBar').hidden) renderReactBar(); pubSoon(); }
// тап по закрытому предмету на тесте — предложить открыть его
if (ENV.test) document.addEventListener('click', e => {
  const b = e.target.closest('button.lock'); if (!b) return;
  for (const [k, arr, ci, byIdx] of DEV_MAP) { const v = b.dataset[k]; if (v == null) continue;
    const x = byIdx ? arr()[+v] : arr().find(y => y[0] === v); if (!x || !x[ci]) return;
    if (confirm(`🧪 Тест: открыть «${String(x[1]).replace(/^\S+ /, '')}» бесплатно? «Отмена» — как у обычного игрока`)) { e.stopPropagation(); e.preventDefault(); devOpen(x[ci]); toast('🧪 Открыто для теста'); devRefresh(); }
    return; }
  if (b.dataset.pet) { e.stopPropagation(); e.preventDefault(); const x = PETS.find(y => y[0] === b.dataset.pet); if (x && confirm(`🧪 Тест: открыть питомца «${x[2]}»?`)) { gain('pet_' + x[0], { set: 1 }); toast('🧪 Питомец открыт'); devRefresh(); } }
}, true);
function devAct(k) {
  if (!ENV.test) return;
  if (k === 'all') devUnlockAll();
  else if (k === 'undo') { const sn = LS.get('devSnap', null); if (sn && confirm('Вернуть открытия, как было до «Открыть всё»?')) { LS.set('unlock', sn); LS.set('devSnap', null); toast('↩ Вернул как было'); } }
  if (k === 'newbie') { if (confirm('🧪 Стереть всё на этом устройстве и начать как новый игрок?')) { Object.keys(localStorage).filter(x => x.startsWith(ENV.ls)).forEach(x => localStorage.removeItem(x)); location.href = location.pathname + '?welcome'; } return; }
  if (k === 'xp10') gain('xp', { add: 10 });
  else if (k === 'lvup') { const u = unl(); gain('xp', { add: lvlXp(u.lvl + 1) - (u.xp | 0) }); }
  else if (k === 'lvreset') { const o = unlOwn(); o.xp = 0; Object.keys(o).filter(x => /^lvg\d+$/.test(x)).forEach(x => delete o[x]); LS.set('unlock', o); LS.set('lvLegacy', {}); LS.set('fseen', {}); LS.set('xpV', 1); }
  if (k === 'cw' || k === 'cs' || k === 'cg') gain(k, { add: 1 });
  else if (k === 'chp') gain('chp', { add: 10 });
  else if (k === 'egg') gain(['egg', 'egr', 'egl'][Math.floor(Math.random() * 3)], { add: 1 });
  else if (k === 'hatch') { if (!eggs()) gain('egg', { add: 1 }); LS.set('eggT', Date.now() - 1); eggCheck(300); }
  else if (k === 'spin') { const w = wheelDay(); w.extra = (w.extra | 0) + 1; LS.set('wheel', w); }
  else if (k === 'pets' || k === 'lab') { location.href = k + '/'; return; }
  else if (k === 'spin0') LS.set('wheel', { day: dayKey(), used: 0, wins: 0 });
  applyFeat(); lvClaim(); if ($('#setDev')) $('#setDev').innerHTML = devPanel();
  renderChestBadge(); if ($('#chestOv').classList.contains('show')) renderChests(); if ($('#wheelOv').classList.contains('show')) renderWheel(); renderDailyCard(); devRefresh(); if ($('#collDev')) $('#collDev').innerHTML = devPanel(); ui('tap');
}
const chLeft = n => `Ещё ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'очко' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'очка' : 'очков'}`;
let chSel = ''; // какой сундук на витрине
const RAR_1 = { l: 'Легенда', e: 'Эпик', r: 'Редкое', c: 'Обычное' };
function renderChests() {
  const c = chestCnt(), u = unl(), eg = eggCan(u), left = chestItems().filter(x => !((u[x.c[0]] | 0) >= 1)).length;
  if (!CHEST[chSel]) chSel = c.g ? 'g' : c.s ? 's' : 'w';
  const t = chSel, [, n, w, col] = CHEST[t], at = chFill(u, t).at, need = CH_STEP[t] - at, miss = EGG_PITY - LS.get('eggMiss', 0);
  $('#chList').innerHTML = `<div class="chs t-${t}${c[t] ? ' has' : ''}" style="--cc:${col}"><button type="button" class="chsb"${c[t] ? ` data-chopen="${t}"` : ' disabled'} aria-label="${n} сундук"><i class="chpd"></i>${chestSvg(t)}</button>
      <h3>${n} сундук</h3><p>${c[t] ? `У тебя ${c[t]} ${plural(c[t], 'сундук', 'сундука', 'сундуков')}` : `${chLeft(need)} до сундука`}</p>
      <button type="button" class="btn chgo" data-chopen="${t}"${c[t] ? '' : ' disabled'}>${c[t] ? 'Открыть' : 'Пока закрыт'}</button>
      <div class="chpg"><span class="pb" style="--w:${at / CH_STEP[t] * 100}%"></span><small>Очки: ${at} из ${CH_STEP[t]}</small></div></div>
    <div class="ch3">${Object.keys(CHEST).map(k => `<button type="button" class="cht${k === t ? ' on' : ''}" data-chsel="${k}" style="--cc:${CHEST[k][3]};--p:${chFill(u, k).at / CH_STEP[k] * 100}">${chestSvg(k)}<b>${CHEST[k][1]}</b>${c[k] ? `<em>${c[k]}</em>` : ''}<span class="pb" style="--w:${chFill(u, k).at / CH_STEP[k] * 100}%"></span></button>`).join('')}</div>
    <div class="chin"><b>Что внутри</b><div class="chod">${RAR_ORD.filter(r => w[r]).map(r => `<i class="r-${r}" style="flex:${w[r]}"></i>`).join('')}</div><ul>${RAR_ORD.filter(r => w[r]).map(r => `<li class="r-${r}">${COLL.pips(r)}<span>${RAR_1[r]}</span><b>${w[r]}%</b></li>`).join('')}${eg ? `<li class="egg1"><i class="eg0">${COLL.eggArt(EGG_OF_CHEST[t])}</i><span>Яйцо питомца</span><b>${Math.round(EGG_CHANCE[t] * 100)}%</b></li>` : ''}</ul>
      <small>${left ? `Повторов не бывает: выпадет то, чего у тебя ещё нет. Осталось ${left}` : 'Ты собрал всё из сундуков! Теперь там осколки и яйца'}${eg ? miss <= 1 ? '. Яйцо точно будет в следующем' : `. Яйцо точно — не позже чем через ${miss} ${plural(miss, 'сундук', 'сундука', 'сундуков')}` : ''}.</small>
      <small><b>Сразу целый:</b> ${CH_GIFT[t]}.</small></div>
    <button type="button" class="cln sh" data-act="shop"><i class="i-sh"></i><span><b>${shN(shards(u))}</b><small>Открой любой предмет на выбор</small></span>${ico('right')}</button>` + devPanel();
}
function openChests(t) { if (!featGate('chests')) return; if (CHEST[t]) chSel = t; else { const c = chestCnt(); chSel = c.g ? 'g' : c.s ? 's' : 'w'; } chBusy = false; chStageShow(false); renderDaily(); renderChests(); showTop('chestOv'); $('#chestOv .sheet').scrollTop = 0; }
const chStageShow = on => { $('#chStage').hidden = !on; $('#chList').hidden = $('#chHow').hidden = $('#chWheel').hidden = on; $('#chestOv').classList.toggle('rv', on); };
// окно уже открыто где-то снизу — поднимаем наверх
function showTop(id) { const o = $('#' + id); if (o.classList.contains('show')) o.style.zIndex = 21 + Math.min(8, ++ovZ); else o.classList.add('show'); }
// яйцо в сундуке — отдельная крупная плашка под призом
function eggWon(k) { if (!k) return ''; const E = EGG_T[k], wait = eggs() > 1;
  setTimeout(() => { ui('reward'); vib([40, 60, 80]); }, 900);
  return `<div class="ebx eg-${k} chegg">${COLL.eggArt(k)}<span><b>И ещё — ${E[3].toLowerCase()}!</b><small>Внутри ${{ c: 'обычный', r: 'редкий', l: 'легендарный' }[E[2]]} питомец. ${wait ? 'Ждёт очереди: сначала вылупится то, что уже греется' : `Вылупится через ${E[4]} ч, каждая партия — на час быстрее`}</small></span></div>`; }
function chestPlay(t) {
  if (chBusy) return; const it = chestOpen(t); if (!it) return;
  chBusy = true; chLast = it; chSel = t; const tm = []; renderChestBadge();
  const r = it.kind === 'shard' ? 'c' : rarOf(it.kind, it.id), st = $('#chStage'), T = r === 'l' ? 1900 : r === 'e' ? 1550 : 1150;
  chStageShow(true); $('#chestOv .sheet').scrollTop = 0; st.style.setProperty('--rc', RAR_N[r][1]); st.style.setProperty('--cc', CHEST[t][3]);
  st.innerHTML = `<div class="chbox">${chestSvg(t)}<i class="chlt"></i></div>`;
  st.className = 'chstage shake r-' + r;
  // встряски с нарастанием, на третьей из щели бьёт свет цвета редкости; у эпика и легенды пауза длиннее
  [0, 300, 600, 860].forEach((ms, k) => tm.push(setTimeout(() => { if (cfg.sound) UI.wood(180 + k * 40, 0, .25 + k * .12); vib(14 + k * 8); }, ms)));
  tm.push(setTimeout(() => st.classList.add('glow'), 620));
  if (T > 1200) tm.push(setTimeout(() => { st.classList.remove('shake'); st.classList.add('hold'); }, 1150));
  const go = () => { tm.forEach(clearTimeout); st.onclick = null; if (!chBusy) return; chReveal(it, t); st.style.pointerEvents = 'none'; setTimeout(() => { st.style.pointerEvents = ''; }, 500); }; // второе касание подряд не нажмёт «Надеть»
  tm.push(setTimeout(go, T)); setTimeout(() => { if (chBusy && chLast === it) st.onclick = go; }, 250); // нетерпеливым: касание открывает сразу
}
// показ предмета: t — сундук, из которого он выпал; без t — открыт за осколки
function chReveal(it, t) {
  const sd = it.kind === 'shard', r = sd ? 'c' : rarOf(it.kind, it.id), rc = RAR_N[r][1], st = $('#chStage'); chLast = it;
  chStageShow(true); st.style.setProperty('--rc', rc); st.style.setProperty('--cc', t ? CHEST[t][3] : rc);
  st.className = 'chstage open r-' + r; if (r === 'e' || r === 'l') chReveal.wow = 1;
  const eq = ['dice', 'skin', 'style', 'title', 'frame', 'ava'].includes(it.kind), more = t ? chestCnt()[t] : 0, op = t && pvUrl('it-chest-' + t + 'o'), S1 = COLL.stat(), cat = COLL.CATS.find(c => c[0] === it.kind), b = cat && S1.by[it.kind];
  st.innerHTML = `<div class="chrays"></div><i class="chpd"></i>${op ? `<div class="chop">${img('', op)}</div>` : ''}${r === 'e' || r === 'l' ? `<div class="chdu">${Array.from({ length: r === 'l' ? 22 : 12 }, (_, i) => `<i style="--a:${(i * 137.5) % 360}deg;--r:${70 + (i * 53) % 90}px;--d:${(i % 7) * .05}s"></i>`).join('')}</div>` : ''}
    <div class="chitem k-${it.kind}">${sd ? COLL.itArt('shard') : cat ? it.kind === 'skin' ? `<span class="iph">${COLL.art('skin', it.id, 1)}</span>` : COLL.art(it.kind, it.id, 1) : itemPrev(it.kind, it.id, 1)}</div>
    <div class="chtxt"><span class="rl r-${r}">${sd ? 'Осколки' : COLL.pips(r) + COLL.rname(it.kind, r)}</span><b>${esc(it.kind === 'ava' || it.kind === 'title' ? it.name.replace(/^\S+ (?=\S)/, '') : it.name)}</b><small>${sd ? 'Обычное ты уже собрал. Осколками можно открыть любой предмет на выбор' : b ? '' : KIND_N[it.kind]}</small></div>
    ${b ? `<div class="chcl"><span>${cat[1]}: ${b.a} из ${b.b}<em>+1</em></span>${COLL.bar(b.a, b.b).replace('style="', `style="--w0:${(b.a - 1) / b.b * 100}%;`)}</div>` : ''}
    ${it.bonus || it.sh && !sd ? `<div class="chplus"><small>А ещё в сундуке</small>${it.sh && !sd ? `<span><i class="i-sh"></i>${shN(it.sh)}</span>` : ''}${it.bonus ? `<span>${esc(it.bonus)}</span>` : ''}</div>` : ''}${eggWon(it.egg)}
    <div class="chbtns">${eq ? `<button type="button" class="btn" data-act="chUse">${it.kind === 'dice' || it.kind === 'skin' ? 'Использовать' : 'Надеть'}</button>` : it.kind === 'react' ? `<button type="button" class="btn" data-act="chUse">Посмотреть</button>` : sd ? `<button type="button" class="btn" data-act="shop">Выбрать предмет</button>` : ''}
    ${more ? `<button type="button" class="btn ghost" data-chopen="${t}">Открыть ещё · ${more}</button>` : ''}<div class="chb2">${it.egg ? '<button type="button" class="btn ghost" data-act="petsGo">Посмотреть яйцо</button>' : ''}${b ? `<button type="button" class="btn ghost" data-c="it:${it.kind}:${it.id}">В коллекцию</button>` : ''}<button type="button" class="btn ghost" data-act="chBack">К сундукам</button></div></div>`;
  aeHydrate(st);
  if (r === 'l') playFile('c-leg', .8); else if (r === 'e') playFile('c-epic', .8); else if (r === 'r') playFile('c-rare', .8); else ui('reward');
  vib(r === 'l' ? [40, 60, 40, 60, 120] : r === 'e' ? [40, 60, 80] : 50);
  chBusy = false; renderColl();
}
/* лавка осколков: все предметы из сундуков, которых ещё нет, — от дешёвых к дорогим */
let shCat = '';
function renderShop() {
  const u = unl(), n = shards(u), all = chestItems().filter(x => !((u[x.c[0]] | 0) >= 1)), ks = COLL.CATS.filter(c => all.some(x => x.kind === c[0])); if (shCat && !ks.some(c => c[0] === shCat)) shCat = '';
  const L = all.filter(x => !shCat || x.kind === shCat), can = all.filter(x => n >= SHARD.cost[rarOf(x.kind, x.id)]).length;
  $('#shHave').innerHTML = `${COLL.itArt('shard')}<span><b>${n}</b><small>${can ? `Хватает на любой из ${can} ${plural(can, 'предмета', 'предметов', 'предметов')}` : all.length ? `До первого предмета ещё ${Math.min(...all.map(x => SHARD.cost[rarOf(x.kind, x.id)])) - n}` : 'Всё из сундуков уже твоё'}</small></span>`;
  $('#shList').innerHTML = (all.length ? `<div class="crs">${[['', 'Всё']].concat(ks).map(c => `<button type="button" class="${shCat === c[0] ? 'on' : ''}" data-shcat="${c[0]}">${c[1]}</button>`).join('')}</div>` : '') + (['c', 'r', 'e', 'l'].map(q => { const G = L.filter(x => rarOf(x.kind, x.id) === q); if (!G.length) return '';
    return `<h3 class="cgh r-${q}">${COLL.pips(q)}${RAR_PL[q]}<em>по ${SHARD.cost[q]}<i class="i-sh"></i></em></h3><div class="cg mix g-${q}">${G.map(x => COLL.card(COLL.item(x.kind, x.id, u), { u, sh: n, price: 1, np: 1 })).join('')}</div>`; }).join('') || '<p class="cemp">Ты собрал всё из сундуков! Новые предметы появятся с обновлениями.</p>') + `<p class="csn">Осколки лежат в каждом сундуке: деревянный ${SHARD.add.w}, серебряный ${SHARD.add.s}, золотой ${SHARD.add.g}. Если выпадать уже нечему — впятеро больше.</p>`;
}
function openShop() { showTop('shOv'); renderShop(); $('#shOv .sheet').scrollTop = 0; }
// первое нажатие спрашивает, второе — открывает
function shopBuy(key, sure) {
  const [kind, id] = key.split(':'), it = chestItems().find(x => x.kind === kind && x.id === id), u = unl(); if (!it || (u[it.c[0]] | 0) >= 1) return;
  const c = SHARD.cost[rarOf(kind, id)], n = shards(u); if (n < c) { ui('locked'); toast(`Не хватает ${shN(c - n)}. Открывай сундуки`); return; }
  if (!sure) { COLL.setSure(true); ui('select'); return; }
  gainAll({ [it.c[0]]: { set: 1 }, shs: { add: c } }); pubSoon(); closeOv($('#itemOv')); $('#shOv').classList.remove('show'); showTop('chestOv'); chReveal(it, '');
}
function chestUse() {
  const it = chLast; if (!it) return;
  COLL.seen(k => k === it.kind + ':' + it.id);
  if (it.kind === 'react') { const i = ANIM.findIndex(a => a[0] === it.id); if (i >= 0) playAnim(i); return; }
  COLL.equip(it.kind, it.id);
  toast('Готово — надето ✨');
}
// публичная коллекция: битовые маски открытого (новые предметы только в конец списков — номера не сдвигаются)
const toHex = a => { let s = ''; for (let i = 0; i < a.length; i += 4) { let n = 0; for (let j = 0; j < 4; j++) if (a[i + j]) n |= 1 << j; s += n.toString(16); } return s; };
const hexHas = (s, i) => !!s && ((parseInt(s[i >> 2] || '0', 16) >> (i & 3)) & 1) === 1;
const ownMask = u => ({ d: toHex(DICE.map(x => condOpen(x[2], u))), s: toHex(SKINS.map(x => condOpen(x[3], u))), a: toHex(ANIM.map(x => condOpen(x[3], u))), p: toHex(STYLES.map(x => condOpen(x[2], u))), f: toHex(FRAMES.map(x => x[2] && condOpen(x[2], u))), v: toHex(AVA.map(x => x[3] && condOpen(x[3], u))), x: toHex(PETS.map(x => petOwn(x[0], u))) });
const FM = { dice: 'd', skin: 's', react: 'a', style: 'p', frame: 'f', ava: 'v', pet: 'x' };
function friendItems(p) {
  const by = {}; COLL.CATS.forEach(([k]) => { if (!FM[k]) return; const arr = { dice: DICE, skin: SKINS, react: ANIM, style: STYLES, frame: FRAMES, ava: AVA, pet: PETS }[k], ci = { dice: 2, skin: 3, react: 3, style: 2, frame: 2, ava: 3 }[k];
    const L = COLL.items(k).map(it => { const i = arr.findIndex(x => x[0] === it.id); return Object.assign(it, { has: hexHas(p.o[FM[k]], i) || k !== 'pet' && !arr[i][ci] }); }).map(it => Object.assign(it, { open: it.has, temp: false, fresh: false, hid: !it.has }));
    by[k] = { L, a: L.filter(x => x.has).length, b: L.length }; });
  return by;
}
const RQ = { l: 4, e: 3, r: 2, c: 1 };
const frCard = it => COLL.card(it, { plain: 1 });
function friendColl(p) {
  if (!p.o) return '<p class="note" style="margin:2px 0">Друг ещё не обновил приложение — его коллекция появится, когда он зайдёт в новую версию.</p>';
  const by = friendItems(p), [a, b] = Array.isArray(p.c) && p.c[1] > 200 ? p.c : [Object.values(by).reduce((s, x) => s + x.a, 0), Object.values(by).reduce((s, x) => s + x.b, 0)], all = Object.values(by).flatMap(x => x.L).filter(x => x.has);
  const fv = (Array.isArray(p.fv) ? p.fv : []).slice(0, 4).map(x => all.find(y => y.k + ':' + y.id === x)).filter(Boolean), best = fv.length ? fv : Object.keys(by).filter(k => k !== 'react').map(k => by[k].L.filter(x => x.has).sort((x, y) => RQ[y.r] - RQ[x.r])[0]).filter(Boolean).sort((x, y) => RQ[y.r] - RQ[x.r]).slice(0, 4);
  return `${best.length ? COLL.expo(best) : ''}<div class="cgt"><h3>Собрано</h3><span>${a} из ${b}<b>${Math.floor(a / b * 100)}%</b></span>${COLL.bar(a, b)}</div>${COLL.sumBars(by)}
    <details class="sdet fall"><summary><span>Все предметы друга<small>${all.length} ${plural(all.length, 'предмет', 'предмета', 'предметов')} по разделам</small></span></summary><div class="fallb"></div></details>`;
}
// предметы друга строим, только когда раскрыли
document.addEventListener('toggle', e => { const d = e.target; if (!d.classList || !d.classList.contains('fall') || !d.open || d.dataset.ok) return; d.dataset.ok = 1; const f = FR.list[fpId], p = f && pubOf(f); if (!p || !p.o) return; const by = friendItems(p);
  d.querySelector('.fallb').innerHTML = Object.entries(by).map(([k, x]) => { const L = x.L.filter(y => y.has).sort((a, b) => RQ[b.r] - RQ[a.r]); return L.length ? `<h3 class="cgh">${COLL.CATS.find(c => c[0] === k)[1]}<em>${x.a} из ${x.b}</em></h3><div class="cg k-${k}">${L.map(frCard).join('')}</div>` : ''; }).join(''); }, true);

/* ---------- колесо удачи: раз в день ---------- */
// [id, иконка, название, вес]
const WHEEL = [['reroll', ':reroll:', 'Доп. бросок', 10], ['theme', ':theme:', 'Билет на тему', 6], ['empty', '🥲', 'Пустышка', 28], ['dice', ':dice:', 'Билет на кубики', 6],
  ['freeze', ':freeze:', 'Заморозка серии', 8], ['chest', ':cw:', 'Сундук', 6], ['jack', ':cg:', 'Джекпот', 2], ['warm', ':warm:', 'Грелка', 6], ['empty2', '🙈', 'Пустышка', 28]];
const WSEG = 360 / WHEEL.length; // угол сектора
const WJOKE = ['Кубики сказали «нет» 🎲', 'Повезёт в другой раз 🥲', 'Тут могла быть ваша реклама', 'Зато ты красивый 😎', 'Колесо в отпуске, приходи завтра', 'Мимо! Но было близко… нет, не было'];
let wheelRot = 0, wheelBusy = false;
// Колесо — награда за все 3 задания дня
const dayAll = () => { const d = dayState(); return dayTasks(d.day).every(([id, , n]) => (d.p[id] | 0) >= n); };
// Прокруты колеса за день: до 3 за победы + 1 за все 3 задания дня + 1 за ⭐ бонус дня = максимум 5
const WIN_SPINS = 3;
function wheelDay() { const w = LS.get('wheel', {}); return w.day === dayKey() ? Object.assign({ used: 1, wins: 0 }, w, { used: w.used ?? 1 }) : { day: dayKey(), used: 0, wins: 0 }; }
function bonusDone() { const d = dayState(), bx = dayBonus(d.day); return (d.p['*' + bx[0]] | 0) >= bx[2]; }
function spinsInfo() { const w = wheelDay(), src = { win: Math.min(WIN_SPINS, w.wins | 0), day: dayAll() ? 1 : 0, bonus: bonusDone() ? 1 : 0 }, got = src.win + src.day + src.bonus + (w.gift | 0) + (ENV.test ? w.extra | 0 : 0); return { w, src, got, left: Math.max(0, got - w.used) }; }
function addWinSpin() { const w = wheelDay(); if (w.wins >= WIN_SPINS) return 0; w.wins++; LS.set('wheel', w); return 1; }
function renderWheel() {
  const si = spinsInfo(), w = si.w, today = w.used > 0;
  $('#wheel').innerHTML = WHEEL.map((x, i) => `<b style="--a:${i * WSEG + WSEG / 2}deg"><span>${x[1]}</span></b>`).join('');
  const can = si.left > 0; $('#wheelBtn').disabled = wheelBusy || !can;
  $('#wheelBtn').textContent = can ? `Крутить!${si.left > 1 ? ' · ' + si.left : ''}` : w.used >= WIN_SPINS + 2 ? 'Завтра снова 🌙' : '🔒 Прокрутов нет';
  const m = (ok, n, t) => `<span class="${ok >= n ? 'ok' : ''}">${t} ${ok}/${n}</span>`;
  $('#wheelSrc').innerHTML = m(si.src.win, WIN_SPINS, ico('trophy') + 'Победы') + m(si.src.day, 1, ico('cal') + 'Задания дня') + m(si.src.bonus, 1, ico('star') + 'Бонус дня') + `<small>Сегодня прокручено ${w.used} из 5</small>` + devPanel();
  if (today && !wheelBusy && w.txt) $('#wheelRes').innerHTML = w.txt;
  else if (!wheelBusy) $('#wheelRes').innerHTML = '<span class="note">Прокруты дают победы, задания дня и ⭐ бонус дня. Победа над лёгким ботом не считается. Призы падают в рюкзак 🎒</span>';
}
function openWheel() { if (!featGate('wheel')) return; renderWheel(); $('#wheelOv').classList.add('show'); }
function wheelPrize(id) {
  const lockedSkins = SKINS.filter(x => !skinOpen(x)), lockedDice = DICE.filter(x => !isOpen(x));
  const bag = ' — лежит в <b>рюкзаке 🎒</b>, применяй когда захочешь';
  if (id === 'theme' && lockedSkins.length) { invAdd('theme'); return ':theme: <b>Билет на тему</b>' + bag; }
  if (id === 'dice' && lockedDice.length) { invAdd('dice'); return ':dice: <b>Билет на кубики</b>' + bag; }
  if (id === 'warm') { invAdd('warm'); return `:warm: <b>Грелка для яйца</b>: −${EGG_WARM_H} ч до питомца` + bag; }
  if (id === 'reroll') { invAdd('reroll'); return '🔄 <b>Доп. бросок</b> для игры с ботом' + bag; }
  if (id === 'theme' || id === 'dice' || id === 'freeze') { const f = invAdd('freeze'); return `🧊 <b>Заморозка серии</b>: если пропустишь день, серия не сгорит (в запасе: ${f})`; }
  if (id === 'chest') { const t = Math.random() < .2 ? 's' : 'w'; gain(t === 's' ? 'cs' : 'cw', { add: 1 }); renderChestBadge(); return `${CHEST[t][0]} <b>${CHEST[t][1]} сундук!</b> Внутри — кубики, тема, реакция или фон<button type="button" class="btn wchest" data-act="chests">Открыть сундук</button>`; }
  if (id === 'jack') { gain('jack', { add: 1 }); gain('cg', { add: 1 }); renderChestBadge(); setTimeout(() => playAnim(ANIM.findIndex(a => a[0] === 'cash')), 300); invAdd('salute'); return '🎰 <b>ДЖЕКПОТ!</b> Ты сорвал куш: :cg: золотой сундук и :salute: салют в рюкзак<button type="button" class="btn wchest" data-act="chests">Открыть сундук</button>'; }
  if (id === 'fun') { invAdd('salute'); setTimeout(() => playAnim(0), 200); return ':salute: <b>Салют в твою честь!</b> И ещё один' + bag; }
  return '🥲 ' + esc(WJOKE[Math.floor(Math.random() * WJOKE.length)]);
}
// кубическая Безье как у CSS-перехода колеса (.12,.75,.12,1, 4.2 с): по доле пути находим момент времени
function bezT(p, x1, y1, x2, y2) { // p — доля пути (y), вернём долю времени (x)
  const B = (a, b, s) => 3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s;
  let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (B(y1, y2, m) < p) lo = m; else hi = m; } return B(x1, x2, (lo + hi) / 2);
}
function wheelSound(delta, from) {
  if (!cfg.sound && !cfg.vibro) return;
  const D = 4.2, ptr = $('.wptr'); let last = -1;
  const first = Math.ceil(from / 45 + 1e-6) * 45; // штырьки — на границах сегментов: проходят стрелку при повороте, кратном 45°
  for (let A = first; A < from + delta; A += 45) {
    const f = (A - from) / delta, t = bezT(f, .12, .75, .12, 1) * D;
    if (t - last < .028) continue; last = t;
    const k = .55 + .45 * Math.min(1, t / 2.5); // к концу щелчки отчётливее
    wheelTick(t, k);
    if (ptr) setTimeout(() => { ptr.classList.remove('tk'); void ptr.offsetWidth; ptr.classList.add('tk'); if (t > 2.6) vib(6); }, t * 1000);
  }
}
// звук приза по его ценности: фанфары — только джекпот (2%), сундук — короткий «сундучный» акцент, мелочь — тихие колокольчики, пустышка — мягкое «оу»
function wheelWin(id) {
  if (!cfg.sound) { vib(id === 'jack' ? [40, 30, 80] : 20); return; }
  if (id.startsWith('empty')) { UI.wood(392, 0, .05, .28); UI.wood(311, .16, .045, .4); vib(15); }
  else if (id === 'jack') { playFile('a-cash', .7); setTimeout(() => playFile('r-fanfare', .55), 450); vib([40, 30, 80]); }
  else if (id === 'chest') { playFile('c-rare', .6); vib(30); }
  else { ui('reward'); vib(20); }
}
function spinWheel() {
  if (wheelBusy || spinsInfo().left <= 0) return;
  cfg.sound && ctx();
  let r = Math.random() * WHEEL.reduce((a, x) => a + x[3], 0), i = 0; while ((r -= WHEEL[i][3]) > 0) i++;
  wheelBusy = true; { const w = wheelDay(); w.used++; w.id = WHEEL[i][0]; w.txt = ''; LS.set('wheel', w); }
  const target = 360 - (i * WSEG + WSEG / 2) + (Math.random() * (WSEG - 20) - (WSEG - 20) / 2); // сегмент i — под стрелкой сверху
  const wheelFrom = wheelRot; wheelRot += 360 * 5 + ((target - wheelRot) % 360 + 360) % 360;
  $('#wheel').style.transform = `rotate(${wheelRot}deg)`; $('#wheelBtn').disabled = true; $('#wheelRes').innerHTML = '<span class="note">Крутится…</span>';
  wheelSound(wheelRot - wheelFrom, wheelFrom);
  setTimeout(() => {
    wheelBusy = false;
    const txt = wheelPrize(WHEEL[i][0]); { const w = wheelDay(); w.txt = txt; LS.set('wheel', w); }
    renderWheel(); $('#wheelRes').innerHTML = txt; $('#wheelRes').classList.remove('pop'); void $('#wheelRes').offsetWidth; $('#wheelRes').classList.add('pop');
    wheelWin(WHEEL[i][0]);
    renderDailyCard(); if ($('#dayOv').classList.contains('show')) renderDaily(); if ($('#collOv').classList.contains('show')) renderColl();
  }, 4300);
}

/* ---------- рюкзак: призы колеса и серии входов — применяешь, когда хочешь ---------- */
const INV = [['theme', ':theme:', 'Билет на тему', 'Любая закрытая тема — твоя до полуночи'], ['dice', ':dice:', 'Билет на кубики', 'Любые закрытые кубики — твои до полуночи'],
  ['reroll', ':reroll:', 'Доп. бросок', '4-й бросок в игре с ботом: кнопка появится, когда броски закончатся'], ['salute', ':salute:', 'Салют', 'Запусти салют — в игре по сети его увидят все'],
  ['freeze', ':freeze:', 'Заморозка серии', 'Сработает сама, если пропустишь день заданий (до 3 шт.)'], ['warm', ':warm:', 'Грелка для яйца', `Яйцо питомца вылупится на ${EGG_WARM_H} часов раньше`]];
const invGet = () => Object.assign({ theme: 0, dice: 0, reroll: 0, salute: 0, warm: 0 }, LS.get('inv', {}), { freeze: LS.get('freeze', 0) });
function invAdd(k, n = 1) {
  if (k === 'freeze') { const f = Math.min(3, LS.get('freeze', 0) + n); LS.set('freeze', f); return f; }
  const v = LS.get('inv', {}); v[k] = Math.max(0, (v[k] | 0) + n); LS.set('inv', v); renderInvDot(); return v[k];
}
const invCount = () => { const v = invGet(); return v.theme + v.dice + v.reroll + v.salute + v.warm; };
function renderInvDot() { const n = invCount(); document.querySelectorAll('.invn').forEach(b => { b.textContent = n || ''; b.hidden = !n; }); }
let invPick = null;
const renderInv = () => COLL.renderBag();
function openInv() { invPick = null; showTop('invOv'); COLL.openBag(); }
function invUse(a) {
  const [k, id] = a.split(':'), v = invGet();
  if (!(v[k] > 0)) return;
  if ((k === 'theme' || k === 'dice') && !id) { invPick = k; renderInv(); return; }
  const day = dayKey(), tmp = LS.get('temp', {}).day === day ? LS.get('temp', {}) : { day };
  if (k === 'theme') { const x = SKINS.find(s => s[0] === id); if (!x) return; tmp.skin = id; LS.set('temp', tmp); cfg.skin = id; LS.set('cfg', cfg); applySkin(); toast(`🎨 Тема «${x[1]}» — твоя до полуночи!`); }
  else if (k === 'dice') { const x = DICE.find(s => s[0] === id); if (!x) return; tmp.dice = id; LS.set('temp', tmp); cfg.dice = id; LS.set('cfg', cfg); applyDice(); toast(`🎲 Кубики «${x[1]}» — твои до полуночи!`); }
  else if (k === 'warm') { if (!eggs()) { toast('🥚 Сейчас нет яйца — грелка подождёт в рюкзаке'); return; } const ok = eggAt() - EGG_WARM_H * EGG_H > Date.now(); eggShift(EGG_WARM_H); toast(ok ? `🔥 Яйцо согрелось! Вылупится через ${eggLeftTxt()}` : inGame() ? '🔥 Яйцо готово! Питомец выйдет в меню после партии' : '🔥 Яйцо треснуло…'); if ($('#avOv') && $('#avOv').classList.contains('show')) renderAvOv(); }
  else if (k === 'salute') { $('#invOv').classList.remove('show'); if (S && S.mode === 'net' && NET.code && $('#setup').style.display === 'none') sendReact(0, 'a'); else playAnim(0); }
  invAdd(k, -1); invPick = null; renderInv(); ui('reward');
  if ($('#collOv').classList.contains('show')) renderColl();
}
// 4-й бросок в игре с ботом
const xrollCan = () => !!(S && !S.over && S.mode === 'local' && hasBots() && myTurn() && S.rolls >= 3 && !S.xr && !animating && invGet().reroll > 0);
function useXroll() { if (!xrollCan()) return; invAdd('reroll', -1); S.xr = 1; S.rolls = 2; toast('🔄 Доп. бросок!'); render(); doRoll(); }

/* ---------- серия входов: заходи каждый день — получай призы ---------- */
// цикл 7 дней: 2 — салют, 3 — доп. бросок, 5 — билет на кубики, 7 — билет на тему (+🧊 каждые 14)
const VISIT_PRIZE = { 2: 'salute', 3: 'reroll', 4: 'salute', 5: 'dice', 6: 'reroll', 7: 'theme' };
function visitTick() {
  if (!featOpen('daily')) return null; // серия входов — с 3-го уровня
  const k = dayKey(), s = LS.get('visit', { n: 0, last: '', best: 0 });
  if (s.last === k) return null;
  s.n = s.last === prevDay(k) ? s.n + 1 : 1; s.last = k; s.best = Math.max(s.best | 0, s.n); LS.set('visit', s);
  const d = ((s.n - 1) % 7) + 1, pr = VISIT_PRIZE[d] || null, fz = s.n % 14 === 0;
  if (pr) invAdd(pr); if (fz) invAdd('freeze');
  if (d === 7) { gain('cs', { add: 1 }); setTimeout(() => chestToast(1), 2600); } // неделя входов подряд — серебряный сундук
  return { n: s.n, pr, fz };
}
const visitNow = () => { const s = LS.get('visit', { n: 0, last: '' }), k = dayKey(); return s.last === k || s.last === prevDay(k) ? s.n : 0; };
function visitShow(r) {
  if (!r || r.n < 2) return;
  const it = r.pr && INV.find(x => x[0] === r.pr);
  setTimeout(() => ui('reward'), 1200);
  setTimeout(() => toast(`🔥 ${r.n} ${plural(r.n, 'день', 'дня', 'дней')} подряд в игре!${it ? ` +${it[1]} ${it[2].toLowerCase()} в рюкзак` : ''}${r.fz ? ' +🧊' : ''}`), 1800);
}
function visitHtml() {
  const n = visitNow(), d = n ? ((n - 1) % 7) + 1 : 0;
  return `<div class="vrow">${[1, 2, 3, 4, 5, 6, 7].map(i => { const p = VISIT_PRIZE[i], it = p && INV.find(x => x[0] === p); return `<span class="${i <= d ? 'ok' : ''}${i === d ? ' now' : ''}"><i>${it ? it[1] : '✓'}</i><small>${i}</small></span>`; }).join('')}</div>`;
}

/* ---------- личный чат с другом (вне партии) ---------- */
const DM = { id: null, off: null, last: {}, subs: {}, list: [] };
const dmOpen = () => $('#dmOv').classList.contains('show') ? DM.id : null;
const dmSeen = () => LS.get('dmSeen', {});
const dmUnread = id => { const m = DM.last[id]; return !!(m && net && m.f !== net.myUid() && (+m.t || 0) > (+dmSeen()[id] || 0)); };
function dmSync() {
  if (!net || !FR.on) return;
  const ids = Object.keys(FR.list);
  Object.keys(DM.subs).forEach(id => { if (!ids.includes(id)) { DM.subs[id](); delete DM.subs[id]; delete DM.last[id]; } });
  ids.forEach(id => { if (!DM.subs[id]) DM.subs[id] = net.chatLast(id, m => {
    const was = DM.last[id]; DM.last[id] = m;
    if (m && was !== undefined && (!was || was.k !== m.k) && m.f !== net.myUid() && dmOpen() !== id) { const f = FR.list[id] || {}; bubble((f.n || 'Друг') + ' · 💬', m.x); ui('message'); }
    if (dmOpen() === id && m) { const s = dmSeen(); s[id] = +m.t || 0; LS.set('dmSeen', s); }
    dmBadges();
  }); });
}
function dmBadges() {
  const any = Object.keys(FR.list).some(dmUnread) || Object.keys(FR.req).length > 0;
  $('#frDot').hidden = !(any || Object.keys(FR.list).some(id => FR.list[id].on));
  $('#frDot').classList.toggle('msg', any);
  if ($('#frOv').classList.contains('show')) renderFriends();
}
function openDm(id) {
  const f = FR.list[id]; if (!f || !net) return;
  if (DM.off) DM.off(); DM.id = id; DM.list = [];
  $('#dmName').innerHTML = `<span class="avw${f.on ? ' on' : ''}">${avHtml(f.av, f.n)}</span><span><b>${esc(f.n || 'Друг')}</b><small>${f.on ? 'в сети' : 'был(а) ' + seenAgo(f.t)}</small></span>`;
  $('#dmList').innerHTML = '<p class="note" style="text-align:center">Загружаем…</p>';
  $('#dmOv').classList.add('show');
  DM.off = net.chatWatch(id, (a, me) => {
    DM.list = a; const box = $('#dmList');
    box.innerHTML = a.length ? a.map(m => `<div class="msg${m.f === me ? ' me' : ''}">${esc(m.x)}<small>${m.t ? new Date(m.t).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }) : '…'}</small></div>`).join('') : '<p class="note" style="text-align:center">Сообщений пока нет. Напиши первым! 👋</p>';
    box.scrollTop = box.scrollHeight;
    const l = a[a.length - 1]; if (l && l.t && dmOpen() === id) { const s = dmSeen(); s[id] = l.t; LS.set('dmSeen', s); dmBadges(); }
  });
}
// из уведомления: дождаться списка друзей и открыть переписку
async function openDmSoon(id) {
  if (!/^[A-Za-z0-9]{10,40}$/.test(id || '')) return;
  try { await startFriends(); } catch (e) { return; }
  for (let i = 0; i < 40 && !FR.list[id]; i++) await new Promise(r => setTimeout(r, 250));
  if (FR.list[id]) { if (S && $('#setup').style.display === 'none' && S.mode === 'net') return; openDm(id); }
}
function closeDm() { if (DM.off) DM.off(); DM.off = null; DM.id = null; $('#dmOv').classList.remove('show'); }
let dmT = 0;
async function sendDm() {
  const x = $('#dmIn').value.trim().slice(0, 300);
  if (!x || !DM.id || !net) return;
  if (Date.now() - dmT < 700) { toast('Не так быстро 🙂'); return; }
  dmT = Date.now(); $('#dmIn').value = '';
  try { const to = DM.id; await net.chatSend(to, x); ui('send'); pushSend('msg', to, null, x); } catch (e) { console.warn('dm', e); toast('Не отправилось — проверь интернет'); $('#dmIn').value = x; }
}

/* ---------- сообщить об ошибке ---------- */
const ERRS = [];
addEventListener('error', e => { ERRS.push(String(e.message || e.type).slice(0, 160) + (e.filename ? ' @' + String(e.filename).split('/').pop() + ':' + e.lineno : '')); ERRS.splice(0, ERRS.length - 6); });
addEventListener('unhandledrejection', e => { ERRS.push('promise: ' + String(e.reason && (e.reason.code || e.reason.message) || e.reason).slice(0, 160)); ERRS.splice(0, ERRS.length - 6); });
let bugImg = null, bugT = 0;
function bugInfo() {
  const ua = navigator.userAgent;
  return [(ENV.test ? 'тест' : 'основа') + ' · ' + location.host, ua.slice(0, 220), `экран ${screen.width}×${screen.height} @${devicePixelRatio} · окно ${innerWidth}×${innerHeight}`,
    'приложение: ' + (isStandalone() ? 'на экране «Домой»' : 'в браузере') + ' · звук ' + (cfg.sound ? cfg.vol + '%' : 'выкл') + ' · вибро ' + (cfg.vibro ? 'вкл' : 'выкл'),
    'тема ' + cfg.skin + ' · кубики ' + cfg.dice + (S ? ` · партия: ${S.mode}, ход ${filled(S.sc[S.cur] || {})}/15, бросок ${S.rolls}` : ' · в меню'),
    'аккаунт: ' + (LS.get('acct', null) ? 'да' : 'нет') + ' · друзей ' + Object.keys(FR.list || {}).length,
    ERRS.length ? 'ошибки: ' + ERRS.join(' | ') : 'ошибок нет'].join('\n').slice(0, 2900);
}
function openBug() { $('#bugTx').value = ''; bugImg = null; renderBugImg(); $('#bugErr').hidden = true; $('#bugSend').disabled = false; $('#bugSend').textContent = 'Отправить'; $('#bugOv').classList.add('show'); setTimeout(() => $('#bugTx').focus(), 300); }
function renderBugImg() { $('#bugPrev').innerHTML = bugImg ? `<img src="${bugImg}" alt=""><button type="button" class="x" data-act="bugNoPic" aria-label="Убрать скриншот">✕</button>` : ''; $('#bugPicB').hidden = !!bugImg; }
// скриншот: ужимаем до ~300 КБ, чтобы влез в базу
function bugPic(file) {
  if (!file) return; const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => { let w = img.width, h = img.height, k = Math.min(1, 1000 / Math.max(w, h)), q = .7, out = '';
    for (let n = 0; n < 6; n++) { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length < 380000) break; k *= .8; q = Math.max(.45, q - .08); }
    URL.revokeObjectURL(url); bugImg = out.length < 400000 ? out : null; if (!bugImg) toast('Картинка слишком большая'); renderBugImg(); };
  img.onerror = () => { URL.revokeObjectURL(url); toast('Не удалось открыть картинку'); }; img.src = url;
}
async function sendBug() {
  const x = $('#bugTx').value.trim().slice(0, 1500);
  if (x.length < 3) { $('#bugErr').textContent = 'Опиши, что случилось, хотя бы парой слов'; $('#bugErr').hidden = false; ui('error'); return; }
  if (Date.now() - bugT < 60000) { $('#bugErr').textContent = 'Подожди минутку перед следующим отчётом'; $('#bugErr').hidden = false; ui('error'); return; }
  $('#bugSend').disabled = true; $('#bugSend').textContent = 'Отправляем…';
  try { const n = await loadNet(); const r = { x, i: bugInfo(), n: String(ME().name || '').slice(0, 30) }; if (bugImg) r.img = bugImg; await n.bugSend(r); bugT = Date.now();
    $('#bugOv').classList.remove('show'); toast('Спасибо! Отчёт отправлен 🙏'); }
  catch (e) { console.warn('bug', e); $('#bugErr').textContent = 'Не отправилось — проверь интернет и попробуй ещё раз'; $('#bugErr').hidden = false; $('#bugSend').disabled = false; $('#bugSend').textContent = 'Отправить'; }
}
// для админа: список отчётов прямо в игре
async function bugAdmCheck() { try { const n = await loadNet(); if (await n.isAdmin()) $('#bugAdmB').hidden = $('#statB').hidden = false; } catch (e) {} }
async function openBugAdm() {
  $('#bugAdmL').innerHTML = '<p class="note" style="text-align:center">Загружаем…</p>'; $('#bugAdmOv').classList.add('show');
  try { const a = await (await loadNet()).bugList();
    $('#bugAdmL').innerHTML = a.length ? a.map(b => `<div class="bugi"><div class="bh"><b>${esc(b.n || 'Игрок')}</b><small>${b.t ? new Date(b.t).toLocaleString('ru') : ''}</small><button type="button" class="x" data-bugdel="${esc(b.k)}" aria-label="Удалить">🗑</button></div><p>${esc(b.x)}</p>${b.pic ? `<button type="button" class="lnk" data-bugimg="${esc(b.k)}">📷 Показать скриншот</button>` : ''}<details><summary>Устройство</summary><pre>${esc(b.i || '')}</pre></details></div>`).join('') : '<p class="note" style="text-align:center">Отчётов нет 🎉</p>';
  } catch (e) { $('#bugAdmL').innerHTML = '<p class="note" style="text-align:center">Не удалось загрузить</p>'; }
}

/* ---------- общие счётчики: сколько раз открыли, начали, доиграли. Без имён, ников и номеров устройств ----------
   Числа копятся на телефоне и раз в несколько секунд прибавляются к сумме за день: stat/<день>/<событие>. */
const STAT_OFF = !!ENV.lab || navigator.webdriver && !/[?&]stat\b/.test(location.search), utcDay = () => new Date().toISOString().slice(0, 10);
let statT = 0, statBusy = false;
function stat(...ev) {
  if (STAT_OFF) return; const q = LS.get('sq', {}), d = utcDay(), o = q[d] = q[d] || {}; ev.forEach(e => { o[e] = Math.min(50, (o[e] | 0) + 1); });
  LS.set('sq', Object.fromEntries(Object.entries(q).slice(-7))); clearTimeout(statT); statT = setTimeout(statFlush, 4000);
}
async function statFlush() {
  if (STAT_OFF || statBusy || navigator.onLine === false) return; const q = LS.get('sq', {}); if (!Object.keys(q).length) return; statBusy = true;
  try {
    const { firebaseConfig: c } = await import('./firebase-config.js'); if (!c || !c.databaseURL) return;
    for (const [d, o] of Object.entries(q)) {
      const r = await fetch(`${c.databaseURL}/stat/${d}.json?print=silent`, { method: 'PATCH', keepalive: true, body: JSON.stringify(Object.fromEntries(Object.entries(o).map(([e, n]) => [e, { '.sv': { increment: n } }]))) });
      if (r.status >= 500) break; // сервер занят — отправим в другой раз
      const now = LS.get('sq', {}), left = now[d] || {}; for (const e in o) { left[e] = (left[e] | 0) - o[e]; if (left[e] <= 0) delete left[e]; } if (Object.keys(left).length) now[d] = left; else delete now[d]; LS.set('sq', now); // события, что пришли за время отправки, остаются
    }
  } catch (e) { } finally { statBusy = false; }
}
// раз в день: заход; для новых — вернулся ли на следующий день и через неделю
function statOpen() {
  if (STAT_OFF) return; const d = utcDay(); if (LS.get('sday', '') === d) return; LS.set('sday', d);
  let f = LS.get('sfirst', null); if (f === null) { f = LS.get('welcomed', false) || LS.get('stats', null) || LS.get('acct', null) ? '' : d; LS.set('sfirst', f); if (f) stat('new'); } // '' — играл ещё до счётчика
  const n = f ? Math.round((Date.parse(d) - Date.parse(f)) / 864e5) : 0; stat('open'); if (isStandalone()) stat('app'); if (n === 1) stat('r1'); if (n >= 7 && n < 14 && !LS.get('sr7', 0)) { LS.set('sr7', 1); stat('r7'); }
}
const statOnce = (k, e) => { if (!STAT_OFF && LS.get('sfirst', '') && !LS.get(k, 0)) { LS.set(k, 1); stat(e); } }; // первые шаги новичка
const statMode = () => S.mode === 'net' ? 'net' : hasBots() ? 'bot' : 'loc';
function statStart() { if (STAT_OFF || !S || LS.get('sgid', 0) === S.gid) return; LS.set('sgid', S.gid); stat('g_' + statMode()); statOnce('sp1', 'p1'); }
document.addEventListener('visibilitychange', () => { if (document.hidden) statFlush(); else statOpen(); });
setTimeout(() => { statOpen(); statFlush(); }, 3000);
async function openStat() {
  const L = $('#statL'); L.innerHTML = '<p class="note" style="text-align:center">Загружаем…</p>'; $('#statOv').classList.add('show');
  try {
    const all = await (await loadNet()).statGet(), days = n => Array.from({ length: n }, (_, i) => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
    const sum = n => { const o = {}; days(n).forEach(d => Object.entries(all[d] || {}).forEach(([k, v]) => { o[k] = (o[k] || 0) + v; })); return o; }, P = [sum(1), sum(7), sum(30)], was = Math.max(1, days(30).filter(d => all[d]).length), N = [1, Math.min(7, was), was];
    const row = (t, f, sub) => `<tr${sub ? ' class="sb"' : ''}><td>${t}</td>${P.map((o, i) => `<td>${f(o, N[i])}</td>`).join('')}</tr>`, n = k => o => o[k] || 0, pc = (a, b) => o => o[b] ? Math.round((o[a] || 0) / o[b] * 100) + '%' : '–', tab = (h, r) => `<div class="lbl">${h}</div><table class="stt"><tr><th></th><th>Сегодня</th><th>7 дней</th><th>30 дней</th></tr>${r}</table>`;
    L.innerHTML = tab('Заходы', row('Игроков в день', (o, k) => Math.round((o.open || 0) / k * 10) / 10) + row('с иконки на экране', pc('app', 'open'), 1))
      + tab('Новички', row('Пришли впервые', n('new')) + row('прошли приветствие', pc('wel', 'new'), 1) + row('начали первую партию', pc('p1', 'new'), 1) + row('доиграли её', pc('f1', 'new'), 1) + row('вернулись завтра', pc('r1', 'new'), 1) + row('вернулись через неделю', pc('r7', 'new'), 1))
      + tab('Партии', [['net', 'По сети'], ['bot', 'С ботом'], ['loc', 'На одном телефоне']].map(([k, t]) => row(t, n('g_' + k)) + row('доиграли', pc('f_' + k, 'g_' + k), 1)).join(''))
      + tab('Комнаты', row('Создали', n('room')) + row('друг пришёл', pc('room_ok', 'room'), 1) + row('Играли с ботом, пока ждали', n('hold')) + row('друг пришёл', pc('hold_ok', 'hold'), 1))
      + tab('Связь', row('Включили уведомления', n('push')) + row('Подружились за столом', n('fr'))) + '<p class="note">Дни считаются по Гринвичу. Партии по сети считаются за каждого игрока. Твои заходы тоже входят.</p>';
  } catch (e) { console.warn('stat', e); L.innerHTML = '<p class="note" style="text-align:center">Не удалось загрузить</p>'; }
}

/* ---------- уведомления на телефон (Web Push) ---------- */
const PUSH = { url: 'https://yatzy-push.vercel.app/api/push', key: 'BIb_l49WfQVJWCIj7A2ftpL4Rrj-g98WEAuRc01fiw07ifGS-Da0P0zFtwKqt8u13BD1Wt-4aq6QV48LCkVSZUU', p: ENV.test ? 'test' : 'main' };
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushCan = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// off — выключены, on — включены, blocked — запрещены в браузере, install — на iPhone сначала «На экран Домой», no — не поддерживается
function pushState() {
  if (isIOS && !isStandalone()) return 'install';
  if (!pushCan()) return 'no';
  if (Notification.permission === 'denied') return 'blocked';
  return LS.get('pushSub', null) && Notification.permission === 'granted' ? 'on' : 'off';
}
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushOn() {
  const st = pushState();
  if (st === 'install') { alert('На iPhone уведомления работают только у игры, установленной на экран «Домой».\n\nВ Safari нажми «Поделиться» → «На экран Домой», открой игру с иконки и включи уведомления снова.'); return; }
  if (st === 'no') { toast('Этот браузер не умеет уведомления'); return; }
  if (st === 'blocked') { alert('Уведомления запрещены в настройках браузера/телефона. Разреши их для этого сайта и попробуй снова.'); return; }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('Уведомления не разрешены'); renderPush(); return; }
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(PUSH.key) });
    LS.set('pushSub', JSON.stringify(sub)); cfg.push = true; LS.set('cfg', cfg);
    await pushSync(); stat('push'); toast('🔔 Уведомления включены');
  } catch (e) { console.warn('push', e); toast('Не получилось включить уведомления'); }
  renderPush();
}
async function pushOff() {
  cfg.push = false; LS.set('cfg', cfg);
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {}
  LS.set('pushSub', null); try { const n = await loadNet(); await n.dropPush(DEV()); } catch (e) {}
  toast('Уведомления выключены'); renderPush();
}
// Записать подписку: для друзей (push/uid) и в текущую комнату (для соперников)
async function pushSync() {
  const sub = LS.get('pushSub', null); if (!sub || !cfg.push || Notification.permission !== 'granted') return;
  try { const n = await loadNet(); await n.savePush(DEV(), sub); if (NET.code) await n.roomPush(NET.code, sub); } catch (e) { console.warn('push sync', e); }
}
async function pushSend(kind, to, room, text) {
  if (!to || (!room && kind !== 'msg') || !net) return;
  try {
    const tok = await net.idToken();
    fetch(PUSH.url, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ p: PUSH.p, tok, kind, to, room: room || undefined, name: ME().name, text: text || undefined }) }).catch(() => {});
  } catch (e) { console.warn('push send', e); }
}
function renderPush() {
  const st = pushState(), txt = { on: 'Включены: друг зовёт в игру, твой ход, реванш', off: 'Друг зовёт в игру, твой ход, реванш', blocked: 'Запрещены в настройках телефона', install: 'На iPhone — только у игры на экране «Домой»', no: 'Не поддерживаются этим браузером' }[st];
  if ($('#pushSub')) { $('#pushSub').textContent = txt; $('#pushSw').classList.toggle('on', st === 'on'); }
  if ($('#frPush')) $('#frPush').hidden = st === 'on' || st === 'no';
}
navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', e => { const u = e.data && e.data.open; if (u) { try { const dm = new URL(u).searchParams.get('dm'); if (dm) { openDmSoon(dm); return; } const q = new URL(u).searchParams.get('room'); if (q && validCode(q) && NET.code !== q) { if (S) toMenu(); setMode('net'); join(q); } } catch (x) {} } });

/* ---------- задания дня ---------- */
// [id, текст, сколько раз, засчитать(g) → сколько добавить]; g = { v: очки, sc: моя таблица, win, bot: уровень|null, net }
const DAILY = {
  easy: [['play3', 'Сыграй 3 партии', 3, g => 1], ['ss', 'Собери любой стрит', 1, g => g.sc.ss > 0 || g.sc.ls > 0 ? 1 : 0], ['fh', 'Собери Фулл-хаус', 1, g => g.sc.fh > 0 ? 1 : 0],
    ['ch25', 'Запиши 22+ в «Шанс»', 1, g => g.sc.ch >= 22 ? 1 : 0], ['s180', 'Набери 180+ очков', 1, g => g.v >= 180 ? 1 : 0], ['k4', 'Собери Каре', 1, g => g.sc.k4 > 0 ? 1 : 0], ['p2', 'Запиши 20+ в «Две пары»', 1, g => g.sc.p2 >= 20 ? 1 : 0],
    ['bot1', 'Сыграй 2 партии с ботом', 2, g => g.bot ? 1 : 0], ['net1', 'Сыграй по сети или со сложным ботом', 1, g => strongG(g) ? 1 : 0], ['n5', 'Запиши 15+ в «Пятёрки»', 1, g => g.sc.n5 >= 15 ? 1 : 0],
    ['n4', 'Запиши 12+ в «Четвёрки»', 1, g => g.sc.n4 >= 12 ? 1 : 0], ['pair12', 'Запиши 12 в «Пару» (две шестёрки)', 1, g => g.sc.p1 === 12 ? 1 : 0]],
  mid: [['win2', 'Выиграй 2 партии', 2, g => g.win ? 1 : 0], ['botn', 'Победи среднего или сложного бота', 1, g => g.win && ['normal', 'hard', 'master'].includes(g.bot) ? 1 : 0],
    ['ls', 'Собери Большой стрит', 1, g => g.sc.ls > 0 ? 1 : 0], ['n6', 'Запиши 24+ в «Шестёрки»', 1, g => g.sc.n6 >= 24 ? 1 : 0], ['bonus', 'Получи бонус за верх', 1, g => bonus(g.sc) ? 1 : 0],
    ['s220', 'Набери 220+ очков', 1, g => g.v >= 220 ? 1 : 0], ['k3x', 'Запиши 15+ в «Тройку»', 1, g => g.sc.k3 >= 15 ? 1 : 0],
    ['both', 'Собери стрит (любой) в 2 партиях', 2, g => g.sc.ss > 0 || g.sc.ls > 0 ? 1 : 0], ['netwin', 'Выиграй по сети или у сложного бота', 1, g => strongG(g) && g.win ? 1 : 0], ['k4x', 'Запиши 16+ в «Каре»', 1, g => g.sc.k4 >= 16 ? 1 : 0],
    ['fh24', 'Фулл-хаус на 24+ очка', 1, g => g.sc.fh >= 24 ? 1 : 0], ['play5', 'Сыграй 5 партий', 5, g => 1]],
  hard: [['yz', 'Выбей ЕЦЦЫ', 1, g => g.sc.yz === 50 ? 1 : 0], ['bothard', 'Победи сложного бота', 1, g => g.win && (g.bot === 'hard' || g.bot === 'master') ? 1 : 0],
    ['clean', 'Партия, где не больше 2 нулей', 1, g => zeros(g.sc) <= 2 ? 1 : 0], ['s250', 'Набери 240+ очков', 1, g => g.v >= 240 ? 1 : 0],
    ['mast', 'Победи Мастера', 1, g => g.win && g.bot === 'master' ? 1 : 0], ['win3', 'Выиграй 3 партии', 3, g => g.win ? 1 : 0], ['up75', 'Набери 68+ в верхней части', 1, g => ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'].reduce((a, k) => a + (g.sc[k] | 0), 0) >= 68 ? 1 : 0],
    ['s270', 'Набери 260+ очков', 1, g => g.v >= 260 ? 1 : 0]]
};
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const prevDay = k => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1)); };
// Одинаковые задания у всех в этот день: лёгкое, среднее и среднее/сложное
function dayTasks(k = dayKey()) {
  let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return h / 4294967296; };
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const a = pick(DAILY.easy), b = pick(DAILY.mid), rest = rnd() < .5 ? DAILY.hard : DAILY.mid.filter(x => x !== b);
  return [a, b, pick(rest)];
}
// ⭐ Бонус дня — 4-е задание посложнее: за него приз в рюкзак и +1 прокрут колеса
function dayBonus(k = dayKey()) {
  const t = dayTasks(k); let h = 7; for (const c of k) h = (h * 37 + c.charCodeAt(0)) >>> 0;
  const pool = DAILY.hard.concat(DAILY.mid).filter(x => !t.includes(x)); return pool[h % pool.length];
}
const BONUS_PRIZE = ['reroll', 'salute', 'dice', 'theme', 'warm'];
function dayState() {
  const k = dayKey(), d = LS.get('daily', null);
  return d && d.day === k ? d : { day: k, p: {} };
}
// Серия: сколько дней подряд выполнены все задания (сегодня или до вчера включительно)
// 🧊 заморозка (из колеса удачи) спасает серию, если пропущен один день
function streakNow() { const s = LS.get('streak', { n: 0, last: '' }), k = dayKey(); return s.last === k || s.last === prevDay(k) || (s.last === prevDay(prevDay(k)) && LS.get('freeze', 0) > 0) ? s.n : 0; }
function dailyGame(g) {
  const d = dayState(), tasks = dayTasks(d.day), done = [];
  tasks.forEach(([id, txt, n, f]) => { const was = d.p[id] | 0; if (was >= n) return; d.p[id] = Math.min(n, was + f(g)); if (d.p[id] >= n) done.push(txt); });
  const bx = dayBonus(d.day), bw = d.p['*' + bx[0]] | 0;
  if (bw < bx[2]) { d.p['*' + bx[0]] = Math.min(bx[2], bw + bx[3](g)); if (d.p['*' + bx[0]] >= bx[2]) { const pr = BONUS_PRIZE[new Date().getDate() % BONUS_PRIZE.length], it = INV.find(x => x[0] === pr); invAdd(pr); done.push('⭐ ' + bx[1]); setTimeout(() => { toast(`⭐ Бонус дня! +${it[1]} ${it[2].toLowerCase()} в рюкзак и 🎡 прокрут колеса`); ui('reward'); }, 2200); } }
  LS.set('daily', d);
  let streak = 0;
  if (done.length && tasks.every(([id, , n]) => (d.p[id] | 0) >= n)) {
    const s = LS.get('streak', { n: 0, last: '' });
    if (s.last !== d.day) {
      const fz = LS.get('freeze', 0);
      if (s.last === prevDay(d.day)) s.n++;
      else if (s.last === prevDay(prevDay(d.day)) && fz > 0) { s.n++; LS.set('freeze', fz - 1); setTimeout(() => toast('🧊 Заморозка спасла серию!'), 1500); }
      else s.n = 1;
      s.last = d.day; LS.set('streak', s);
    }
    streak = s.n;
  }
  return { done, streak, gid: S && S.gid };
}
function renderDailyCard() {
  renderDayBadge();
  const d = dayState(), t = dayTasks(d.day), ok = t.filter(([id, , n]) => (d.p[id] | 0) >= n).length, sn = streakNow();
  $('#dDots').innerHTML = t.map(([id, , n]) => `<i class="${(d.p[id] | 0) >= n ? 'ok' : ''}"></i>`).join('');
  $('#dSub').textContent = (spinsInfo().left && featOpen('wheel') ? `🎡 Есть прокрут колеса (${spinsInfo().left})! · ` : '') + (ok === 3 ? 'Все задания выполнены' : ok + ' из 3 выполнено · за все 3 — прокрут 🎡') + (sn ? ` · 🔥 ${sn} ${plural(sn, 'день', 'дня', 'дней')}` : '');
  $('#dCard').classList.toggle('all', ok === 3);
}
function renderDaily() {
  const d = dayState(), t = dayTasks(d.day), sn = streakNow(), u = unl();
  const now = new Date(), left = Math.max(1, Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 6e4));
  $('#dayLeft').textContent = `Задания дня обновятся через ${left >= 60 ? Math.floor(left / 60) + ' ч ' : ''}${left % 60} мин`;
  $('#dayList').innerHTML = t.map((x, j) => { const [id, txt, n] = x, i = DAILY.hard.includes(x) ? 2 : DAILY.mid.includes(x) ? 1 : 0, v = Math.min(n, d.p[id] | 0), ok = v >= n;
    return `<div class="qst${ok ? ' done' : ''}"><i>${ok ? ico('check') : dfB(i)}</i><span><b>${esc(txt)}</b><small>${ok ? 'Выполнено' : n > 1 ? `${v} из ${n}` : ['Лёгкое', 'Среднее', 'Сложное'][i]}</small>${n > 1 && !ok ? `<em style="--w:${v / n * 100}%"></em>` : ''}</span></div>`; }).join('');
  { const bx = dayBonus(d.day), v = Math.min(bx[2], d.p['*' + bx[0]] | 0), ok = v >= bx[2], pr = INV.find(x => x[0] === BONUS_PRIZE[new Date().getDate() % BONUS_PRIZE.length]);
    $('#dayList').innerHTML += `<div class="qst bonus${ok ? ' done' : ''}"><i>${ok ? ico('check') : ico('star')}</i><span><b>${esc(bx[1])}</b><small>${ok ? 'Бонус получен!' : `Бонус дня · приз: ${pr[1]} ${pr[2].toLowerCase()} + 🎡 прокрут${bx[2] > 1 ? ` · ${v} из ${bx[2]}` : ''}`}</small>${bx[2] > 1 && !ok ? `<em style="--w:${v / bx[2] * 100}%"></em>` : ''}</span></div>`; }
  const all = t.every(([id, , n]) => (d.p[id] | 0) >= n);
  const si = spinsInfo(), fz = LS.get('freeze', 0);
  $('#dayWheel').innerHTML = `<i>🎡</i><span><b>Колесо удачи</b><small>${si.left ? `Доступно прокрутов: ${si.left}` : si.w.used >= 5 ? 'Все 5 прокрутов на сегодня — приходи завтра' : 'Прокруты: победы (до 3), задания дня, бонус дня'} · сегодня ${si.w.used}/5${fz ? ` · 🧊 заморозок: ${fz}` : ''}</small></span><em>${si.left ? 'Крутить ›' : si.w.used >= 5 ? '✓' : '🔒'}</em>`;
  $('#dayWheel').classList.toggle('ready', si.left > 0);
  if ($('#chWheel')) { $('#chWheel').innerHTML = $('#dayWheel').innerHTML; $('#chWheel').classList.toggle('ready', si.left > 0); }
  const vn = visitNow(); $('#dayVisit').innerHTML = `<div class="vh"><b>${ico('cal')}Серия входов: ${vn} ${plural(vn, 'день', 'дня', 'дней')}</b><small>Заходи каждый день — призы падают в рюкзак</small></div>` + visitHtml();
  $('#dayStreak').innerHTML = `<b>${ico('flame')}${sn}</b><span>${sn ? plural(sn, 'день', 'дня', 'дней') + ' подряд' : 'Серия ещё не начата'}<small>${all ? 'Сегодня всё выполнено — серия продлена!' : 'Выполни все 3 задания, чтобы ' + (sn ? 'продлить серию' : 'начать серию')}</small></span>`;
  const rw = REWARDS().filter(r => r.c[0] === 'strk' || r.c[0] === 'dly').sort((a, b) => (a.c[0] === b.c[0] ? 0 : a.c[0] === 'strk' ? -1 : 1) || a.c[1] - b.c[1]);
  renderWeekly();
  $('#dayRw').innerHTML = rw.map(r => { const ok = (u[r.c[0]] | 0) >= r.c[1]; return `<s class="${ok ? 'ok' : ''}">${ok ? '✓' : r.c[0] === 'strk' ? '🔥' + r.c[1] + ' ·' : '📅' + r.c[1] + ' ·'} ${esc(r.name)}</s>`; }).join('');
}
function openDaily() { if (!featGate('daily')) return; renderDaily(); $('#dayOv').classList.add('show'); }
/* ---------- недельные задания: копятся всю неделю (пн–вс), одинаковые у всех; награда — сундук ---------- */
// у каждого задания три ступени: примерно 6, 15 и 30 партий за неделю — награда растёт вместе с активностью (числа проверены моделью tools/balance.mjs)
const zeros = sc => CATS.filter(k => !((sc[k.id] | 0) > 0)).length, strongG = g => g.net || g.bot === 'hard' || g.bot === 'master';
const WEEKLY = {
  easy: [['wplay', 'Играй партии', [6, 15, 30], g => 1], ['wbot', 'Играй с ботом', [5, 13, 26], g => g.bot ? 1 : 0], ['wfh', 'Собирай Фулл-хаус', [6, 14, 28], g => g.sc.fh > 0 ? 1 : 0],
    ['wss', 'Собирай любой стрит', [3, 7, 14], g => g.sc.ss > 0 || g.sc.ls > 0 ? 1 : 0], ['w200', 'Набирай 200+ очков', [4, 10, 20], g => g.v >= 200 ? 1 : 0]],
  mid: [['wwin', 'Выигрывай партии', [3, 7, 14], g => g.win ? 1 : 0], ['wbon', 'Получай бонус за верх', [3, 8, 15], g => bonus(g.sc) ? 1 : 0], ['wls', 'Собирай Большой стрит', [2, 4, 8], g => g.sc.ls > 0 ? 1 : 0],
    ['wday', 'Закрывай все задания дня', [1, 2, 4], null], ['wnet', 'Играй по сети или со сложным ботом', [3, 8, 15], g => strongG(g) ? 1 : 0], ['w240', 'Набирай 240+ очков', [2, 5, 9], g => g.v >= 240 ? 1 : 0]],
  hard: [['wyz', 'Выбивай ЕЦЦЫ', [2, 6, 12], g => g.sc.yz === 50 ? 1 : 0], ['whard', 'Побеждай по сети или сложного бота', [2, 5, 10], g => g.win && strongG(g) ? 1 : 0],
    ['wmast', 'Побеждай Мастера', [1, 2, 5], g => g.win && g.bot === 'master' ? 1 : 0], ['wclean', 'Заканчивай с 1 нулём или без нулей', [1, 2, 4], g => zeros(g.sc) <= 1 ? 1 : 0],
    ['w270', 'Набирай 270+ очков', [1, 2, 5], g => g.v >= 270 ? 1 : 0], ['wdays', 'Закрывай все задания дня', [1, 3, 5], null]],
  prize: [[['i', 'reroll'], ['c', 'w'], ['c', 'w']], [['c', 'w'], ['c', 'w'], ['c', 's']], [['c', 'w'], ['c', 's'], ['c', 'g']]]
};
const wkPr = (j, q) => { const [t, k] = WEEKLY.prize[j][q]; return t === 'c' ? { ic: CHEST[k][0], nm: { w: 'деревянный сундук', s: 'серебряный сундук', g: 'золотой сундук' }[k], give: () => gain('c' + k, { add: 1 }) } : { ic: INV.find(x => x[0] === k)[1], nm: INV.find(x => x[0] === k)[2].toLowerCase(), give: () => invAdd(k) }; };
const weekKey = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dayKey(x); }; // понедельник недели
function weekTasks(k = weekKey()) {
  let h = 11; for (const c of k) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return h / 4294967296; };
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  return [pick(WEEKLY.easy), pick(WEEKLY.mid), pick(WEEKLY.hard)];
}
function weekState() { const k = weekKey(), w = LS.get('weekly', null); return w && w.wk === k ? w : { wk: k, p: {}, got: {} }; }
// партия засчитана: g — как для заданий дня; dayAll — в этой партии впервые за день закрыты все задания дня
function weekGame(g, dayAll) {
  const w = weekState(), done = [];
  weekTasks(w.wk).forEach(([id, txt, n, f], j) => {
    w.p[id] = (w.p[id] | 0) + (f ? +f(g) : dayAll ? 1 : 0);
    while ((w.got[id] | 0) < n.length && w.p[id] >= n[w.got[id] | 0]) { const q = w.got[id] | 0, pr = wkPr(j, q); w.got[id] = q + 1; pr.give(); done.push([txt, pr, q + 1]); } // got — сколько ступеней уже выдано
  });
  LS.set('weekly', w);
  done.forEach(([txt, pr, q], j) => setTimeout(() => { toast(`📆 «${txt}»: ступень ${q} из 3 — ${pr.ic} ${pr.nm}!`); ui('reward'); renderChestBadge(); }, 3400 + j * 2600));
  return done;
}
function renderWeekly() {
  const el = $('#wkList'); if (!el) return;
  const w = weekState(), t = weekTasks(w.wk), now = new Date(), end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7 - (now.getDay() + 6) % 7);
  const h = Math.max(1, Math.round((end - now) / 36e5)), ok = t.reduce((a, [id]) => a + (w.got[id] | 0), 0);
  $('#wkLeft').textContent = `ступени: ${ok} из 9 · ещё ${h >= 24 ? Math.floor(h / 24) + ' ' + plural(Math.floor(h / 24), 'день', 'дня', 'дней') : h + ' ч'}`;
  el.innerHTML = t.map(([id, txt, n], j) => { const v = w.p[id] | 0, got = w.got[id] | 0, all = got >= 3;
    const bars = n.map((m, q) => { const lo = q ? n[q - 1] : 0, pr = wkPr(j, q), ok = q < got; return `<span class="wks${ok ? ' ok' : q === got ? ' cur' : ''}"><em style="--w:${ok ? 100 : Math.max(0, Math.min(100, (v - lo) / (m - lo) * 100))}%"></em><b>${ok ? '✓' : pr.ic}</b><small>${m}</small></span>`; }).join('');
    return `<div class="qst wk${all ? ' done' : ''}"><i>${all ? ico('check') : dfB(j)}</i><span><b>${esc(txt)}</b><small>${all ? 'Все ступени взяты' : `${v} из ${n[got]} · дальше ${wkPr(j, got).ic} ${wkPr(j, got).nm}`}</small><span class="wkb">${bars}</span></span></div>`; }).join('');
}
// Задания: по каждому счётчику — ступени наград и прогресс. Выполненной считается каждая ступень.
function questInfo(u = unl()) {
  const by = {};
  REWARDS().forEach(r => { const [k, n] = r.c; ((by[k] = by[k] || {})[n] = by[k][n] || []).push(r); });
  let done = 0, total = 0;
  const list = Object.keys(QUEST).filter(k => by[k]).map(k => {
    const v = u[k] | 0, tiers = Object.keys(by[k]).map(Number).sort((a, b) => a - b).map(n => ({ n, ok: v >= n, name: by[k][n].map(r => r.name).join(', '), label: by[k][n].map(r => r.label).join(', ') }));
    total += tiers.length; done += tiers.filter(t => t.ok).length;
    const nx = tiers.find(t => !t.ok);
    return { k, ic: QUEST[k][0], name: QUEST[k][1], v, next: nx ? nx.n : 0, done: !nx, tiers };
  });
  list.sort((a, b) => a.done - b.done || (b.v / (b.next || 1)) - (a.v / (a.next || 1)));
  return { list, done, total };
}
function pickProf(kind, id) {
  const L = kind === 'style' ? STYLES : TITLES, x = L.find(a => a[0] === id); if (!x) return;
  if (!condOpen(x[2])) { ui('locked'); COLL.openItem(kind, id); return; }
  cfg[kind === 'style' ? 'pst' : 'ttl'] = id; LS.set('cfg', cfg); renderColl(); ui('select');
  if ($('#profOv').classList.contains('show')) renderProfile();
  pubSoon();
}
const myStyle = () => (STYLES.find(x => x[0] === cfg.pst && condOpen(x[2])) || STYLES[0])[0];
const myTitle = () => { const t = TITLES.find(x => x[0] === cfg.ttl && condOpen(x[2])); return t && t[0] !== 'none' ? t[1] : ''; };
const COLL = makeColl({ $, esc, LS, cfg, ENV, mv, unl, DICE, SKINS, PETS, AVA, ANIM, STYLES, FRAMES, TITLES, INV, SECRET, NEED, CHEST, SHARD, EGG_T, EGG_H, EGG_WARM_H, NY_PET, PLV, PLV_PERK, RAR_N, RAR_PL, RAR_NM, AAV, EMO, STK, EMO_MAX, DTEX, PST,
  plural, rarOf, petOwn, petOf, petLv, petXp, petTricks, trickName, condOpen, tempOpen, isOpen, myPet, myFrame, myStyle, myTitle, ME, avFrame, avHtml, aeHydrate, dicePrev, diceUrl, emoHtml, emoName, questInfo, shards, shN, chestCnt, chestSvg, eggs, eggAt, eggCur, eggsOf, eggCan, eggLeftTxt, invGet, devPanel, devOpen, devRefresh, gain, featGate,
  petStage, petCard, petPat, cubeHTML, setCube, rattle, playAnim, pickDice, pickProf, setFrame, setAva, setPet, applySkin, renderSettings, renderProfile, pubSoon, toast, ui, invPick: () => invPick, showTop, renderEdit });
function renderColl() { renderChestBadge(); COLL.render(); const q = questInfo(); if ($('#profQ')) $('#profQ').textContent = q.done + '/' + q.total; }
const openColl = tab => { if (featOpen('coll')) showTop('collOv'); COLL.open(tab); };
let reactTab = 'e';
const renderReactBar = () => {
  if (reactTab === 't' && !stkOpen()) reactTab = 'e';
  const tab = (id, n) => `<button type="button" data-rtab="${id}" class="${reactTab === id ? 'on' : ''}">${n}</button>`;
  const list = reactTab === 's' ? SND : MEME, kind = reactTab === 's' ? 'snd' : 'meme';
  $('#reactBar').innerHTML = `<div class="rtabs">${tab('e', 'Эмодзи')}${stkOpen() ? tab('t', 'Стикеры') : ''}${tab('a', 'Анимации')}${tab('s', 'Звуки')}${tab('m', 'Мемы')}</div><div class="rgrid${reactTab === 'e' ? '' : reactTab === 't' ? ' stk' : reactTab === 'a' ? ' snd agrid' : ' snd'}">` +
    (reactTab === 'a' ? ANIM.map((a, i) => { const op = animOpen(a); return `<button type="button" data-anim="${i}" class="${op ? '' : 'lock'}" aria-label="${a[1]}"><span>${op ? a[2] : '🔒'}</span><small>${a[1]}</small></button>`; }).join('')
    : reactTab === 'e' ? `<div class="rsub">✨ Живые</div>` + LIVE_R.map(([c, ch], i) => `<button type="button" class="rlive" data-lre="${i}" aria-label="Живая реакция ${ch}"><i data-ae="${c}">${ch}</i></button>`).join('') + `<div class="rsub">😀 Обычные</div>` + cfg.emo.filter(i => !STK.includes(i)).map(i => `<button type="button" data-emo="${i}" aria-label="Реакция ${emoName(EMO[i])}">${emoHtml(EMO[i])}</button>`).join('')
    : reactTab === 't' ? (reactTab === 't' ? STK : cfg.emo.filter(i => !STK.includes(i))).map(i => `<button type="button" data-emo="${i}" aria-label="Реакция ${emoName(EMO[i])}">${emoHtml(EMO[i])}</button>`).join('')
      : list.map(([ic, n], i) => `<button type="button" data-${kind}="${i}" aria-label="${n}"><span>${ic}</span><small>${n}</small></button>`).join('')) + '</div>' +
    (reactTab !== 'e' && reactTab !== 't' && reactTab !== 'a' && (!cfg.sound || !cfg.sndReact) ? `<div class="rnote">${!cfg.sound ? 'Звук выключен в настройках' : 'Чужие звуковые реакции выключены — у тебя они не играют'}</div>` : '');
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-shop],[data-tg],[data-tgi],[data-skin],[data-mode],td[data-k],[data-emo],[data-lre],[data-pick],[data-lv],[data-bc],[data-chip],[data-rm],[data-ren],[data-rtab],[data-fcol],[data-sex],[data-avt],[data-avs],[data-ava],[data-pfr],[data-pet],[data-ptrk],[data-snd],[data-meme],[data-seats],[data-quick],[data-dice],[data-finv],[data-mny],[data-frm],[data-fra],[data-frd],[data-frc],[data-ijoin],[data-ino],[data-anim],[data-chsel],[data-shcat],[data-apv],[data-pst],[data-ttl],[data-fp],[data-pm],[data-fm],[data-iuse],[data-iback],[data-dm],[data-bugdel],[data-bugimg],[data-game],[data-smode],[data-chopen],[data-dev],[data-pz],[data-pzx]');
  // тема/кубики записаны атрибутами на <html> (data-skin) — сам <html> кнопкой не считаем
  if (!t || t === document.documentElement || t === document.body) { if (!e.target.closest('#reactBtn,#reactBar')) $('#reactBar').hidden = true; return; }
  const d = t.dataset;
  // палец был на плашке с кубиками или на нижних кнопках — клетку под ними не трогаем
  if (d.k && t.matches('td') && e.clientY && ['.gtop', '.foot>div'].some(s => { const r = $('#game ' + s).getBoundingClientRect(); return e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right; })) return;
  if (d.pz) { pzGo(d.pz); return; }
  if (d.pzx) { pzDel(d.pzx); return; }
  if (d.act === 'again') { again(); return; }
  if (d.act === 'settings') { renderSettings(); if ($('#setDev')) $('#setDev').innerHTML = devPanel(); $('#setOv').classList.add('show'); }
  else if (d.act === 'close') { $('#setOv').classList.remove('show'); botKick(); }
  else if (d.act === 'chLock') { const n = S ? upLeft(S.sc[S.cur]) : 0; ui('locked'); toast(`🔒 «Шанс» откроется, когда заполнишь 1–6. Осталось: ${n}`); }
  else if (d.act === 'lb') lbOpen(d.per || 'w');
  else if (d.act === 'lbTab') lbOpen(d.per);
  else if (d.act === 'records') { renderRecords(); $('#recOv').classList.add('show'); }
  else if (d.act === 'profile') { $('#accOv').classList.remove('show'); renderProfile(); $('#profOv').classList.add('show'); }
  else if (d.act === 'coll') openColl(d.cto);
  else if (d.act === 'account') openAcc();
  else if (d.act === 'google') { welName(); accGo('google'); }
  else if (d.act === 'welMail') { welName(); openAcc(); }
  else if (d.act === 'welNext') { const m = welMiss(); if (m.length) { ui('locked'); toast('Укажи ' + m.join(', ')); welSync(); return; } welName(); if (ME().name === 'Игрок') setMe({ name: $('#welName').value.trim() }); ui('select'); welDone.next ? welDone() : welStep(2); }
  else if (d.act === 'tutGo') { ui('start'); tutStart(); }
  else if (d.act === 'tutNo') { welDone(); }
  else if (d.act === 'tutSkip') { if (confirm('Пропустить обучение? Эта партия не сохранится. Пройти его снова можно в меню: «Возможности и правила».')) { clearTimeout(botT); toMenu(); LS.set('game', null); S = null; renderSetup(); } }
  else if (d.act === 'closeAcc') $('#accOv').classList.remove('show');
  else if (d.act === 'fromMain') openMain();
  else if (d.act === 'welcome') { $('#setOv').classList.remove('show'); showWelcome(); }
  else if (d.act === 'mainGo') mainGo();
  else if (d.act === 'xfer') makeXfer();
  else if (d.act === 'xferCopy') { navigator.clipboard && navigator.clipboard.writeText($('#xferCode').textContent).then(() => toast('Код скопирован'), () => {}); }
  else if (d.act === 'closeXfer') $('#xferOv').classList.remove('show');
  else if (d.act === 'closeMain') $('#mainOv').classList.remove('show');
  else if (d.act === 'closeColl') closeOv($('#collOv'));
  else if (d.act === 'friends') openFriends();
  else if (d.act === 'many') openMany();
  else if (d.act === 'manyOn') openMany(true);
  else if (d.act === 'manyForm') openMany(false, true);
  else if (d.act === 'manyGo') inviteMany([...MNY.sel]);
  else if (d.act === 'closeMany') $('#manyOv').classList.remove('show');
  else if (d.act === 'closeFr') $('#frOv').classList.remove('show');
  else if (d.act === 'closeProf') { saveProfName(); $('#profOv').classList.remove('show'); }
  else if (d.act === 'avPick') $('#avFile').click();
  else if (d.act === 'avOpen') openAvOv('emoji');
  else if (d.act === 'profEdit') openEdit();
  else if (d.act === 'lvRoad') openLvRoad();
  else if (d.act === 'edDone') { saveProfName(); $('#edOv').classList.remove('show'); renderProfile(); bdayCheck(); }
  else if (d.act === 'avClose') $('#avOv').classList.remove('show');
  else if (d.act === 'avRm') { saveProfName(); setMe({ av: null }); renderProfile(); renderMeBtn(); pushAv(); }
  else if (d.act === 'closeRec') { $('#recOv').classList.remove('show'); renderSetup(); }
  else if (d.tgi) { cfg[d.tgi] = !cfg[d.tgi]; LS.set('cfg', cfg); renderSettings(); if (S) render(); if (d.tgi === 'react') $('#reactBar').hidden = true; sfx.sw(!cfg[d.tgi]); }
  else if (d.tg) { cfg[d.tg] = !cfg[d.tg]; LS.set('cfg', cfg); applySession(); renderSettings(); if (S) render(); if (d.tg === 'ny') applyNY(); if (d.tg === 'calm') { applyCalm(); stopSnow(); startSnow(); } setHapOn(cfg.vibro); d.tg === 'vibro' ? vib(40) : sfx.sw(cfg[d.tg]); }
  else if (d.skin) { const k = SKINS.find(x => x[0] === d.skin); if (k && !skinOpen(k)) { ui('locked'); COLL.openItem('skin', k[0]); return; } cfg.skin = d.skin; LS.set('cfg', cfg); applySkin(); renderSettings(); ui('select'); }
  else if (d.pick != null) {
    const i = +d.pick, on = cfg.emo.includes(i);
    if (on && cfg.emo.length <= 1) { toast('Нужна хотя бы одна реакция'); return; }
    if (!on && cfg.emo.length >= EMO_MAX) { toast('Не больше ' + EMO_MAX + ' — чтобы не засорять экран'); return; }
    cfg.emo = on ? cfg.emo.filter(x => x !== i) : cfg.emo.concat(i).sort((a, b) => a - b);
    LS.set('cfg', cfg); t.classList.toggle('on', !on); $('#emoCnt').textContent = cfg.emo.length + ' из ' + EMO_MAX; renderReactBar(); sfx.sw(!on); // без полной перерисовки настроек: кнопки не пересоздаются под пальцем
  }
  else if (d.mode) { setMode(d.mode); ui('tab'); }
  else if (d.lv) { botCfg.lv = d.lv; LS.set('botCfg', botCfg); renderBotForm(); ui('tab'); }
  else if (d.chip != null) {
    const ins = pInputs(); let tgt = ins[lastFocus] && !ins[lastFocus].value.trim() ? ins[lastFocus] : ins.find(x => !x.value.trim());
    if (!tgt && ins.length < 4) { renderPlist(ins.map(x => x.value).concat('')); tgt = pInputs().pop(); }
    if (tgt) { tgt.value = d.chip; renderChips(); sfx.tick(); } else toast('Все места заняты');
  }
  else if (d.rm != null) { const v = pInputs().map(x => x.value); v.splice(+d.rm, 1); renderPlist(v); }
  else if (d.ren) renameProfile(d.ren);
  else if (d.emo) sendReact(+d.emo);
  else if (d.lre != null) sendReact(+d.lre, 'l');
  else if (d.snd != null) sendReact(+d.snd, 's');
  else if (d.meme != null) sendReact(+d.meme, 'm');
  else if (d.anim != null) { const a = ANIM[+d.anim]; if (a && !animOpen(a)) toast('🔒 ' + a[1] + ': ' + needTxt(a[3]).replace(/^🔒\s*/, '')); else sendReact(+d.anim, 'a'); }
  else if (d.dice) pickDice(d.dice);
  else if (d.finv) inviteFriend(d.finv);
  else if (d.mny) manyTap(d.mny);
  else if (d.fra || d.frd || d.frc) { const id = d.fra || d.frd || d.frc, nm = ((FR.req[id] || frOut()[id]) || {}).n || 'Игрок'; t.disabled = true;
    const p = d.fra ? net.acceptFriend(id) : d.frd ? net.declineFriend(id) : net.cancelFriendReq(id);
    p.then(() => { if (d.frc) { const o = frOut(); delete o[id]; LS.set('frOut', o); } toast(d.fra ? `🤝 ${nm} теперь в друзьях` : d.frd ? 'Заявка отклонена' : 'Заявка отменена'); ui(d.fra ? 'reward' : 'tap'); renderFriends(); })
      .catch(() => { t.disabled = false; toast('Не получилось — проверь интернет'); }); }
  else if (d.frm) { const f = FR.list[d.frm] || {}; if (confirm(`Удалить ${f.n || 'игрока'} из друзей?`)) net.removeFriend(d.frm).catch(() => toast('Не получилось — проверь интернет')); }
  else if (d.ijoin) acceptInvite(d.ijoin);
  else if (d.ino) declineInvite(d.ino);
  else if (d.pst) pickProf('style', d.pst);
  else if (d.sex !== undefined && t.matches('[data-sex]')) { setMe({ sex: d.sex }); ui('select'); if ($('#edOv').classList.contains('show')) renderEdit(); else { $('#welSex').innerHTML = sexPick(d.sex); welSync(); } }
  else if (d.fcol) { openFriendProf(d.fcol); setTimeout(() => { const c = $('#fpColl'); if (c && c.offsetParent) c.previousElementSibling.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 380); }
  else if (d.avt) { avTab = d.avt; renderAvOv(); ui('tab'); }
  else if (d.avs) { setMe({ av: EAV + d.avs }); afterAv(); }
  else if (d.ava) { const a = AVA.find(x => x[0] === d.ava); if (a && avaOpen(a)) setAva(d.ava); else { ui('locked'); toast('🔒 Выпадает из сундука. Или открой за 💠 осколки'); } }
  else if (d.pfr) { const f = FRAMES.find(x => x[0] === d.pfr); if (f && frameOpen(f)) setFrame(d.pfr); else { ui('locked'); toast('🔒 ' + (f && f[2] ? NEED[f[2][0]] + (f[2][1] > 1 ? ' — ' + f[2][1] + ' раз' : '') : '')); } }
  else if (d.ptrk) { const st = PST.item || PST.card; if (!ENV.test && t.classList.contains('lock')) toast(`🔒 Этот трюк откроется на ур. ${d.l}`); if (st && st.pet && (ENV.test || !t.classList.contains('lock'))) { st.react('trick:' + d.ptrk); ui('select'); } } // на тесте можно посмотреть и закрытые
  else if (t.dataset.pet !== undefined && t.matches('[data-pet]')) { if (!d.pet || petOwn(d.pet)) setPet(d.pet); else { ui('locked'); toast('🥚 Питомцы вылупляются из яиц — яйцо бывает в сундуках: чем лучше сундук, тем чаще'); } }
  else if (d.ttl) pickProf('title', d.ttl);
  else if (d.fp) openFriendProf(d.fp);
  else if (d.dm) openDm(d.dm);
  else if (d.iuse) invUse(d.iuse);
  else if (t.hasAttribute('data-iback')) { invPick = null; renderInv(); }
  else if (d.act === 'quests') openColl('quest');
  else if (d.act === 'pzAll') { pzAll = !pzAll; renderPaused(); ui('tab'); }
  else if (d.act === 'daily') openDaily();
  else if (d.act === 'pushTg') { pushState() === 'on' ? pushOff() : pushOn(); }
  else if (d.act === 'wheel') openWheel();
  else if (d.act === 'spin') spinWheel();
  else if (d.act === 'closeWheel') $('#wheelOv').classList.remove('show');
  else if (d.act === 'closeDay') $('#dayOv').classList.remove('show');
  else if (d.act === 'lvrX') $('#lvrOv').classList.remove('show');
  else if (d.act === 'szOpen') { ui('select'); openSeason(); }
  else if (d.act === 'szX') $('#szOv').classList.remove('show');
  else if (d.act === 'decor') openColl('style');
  else if (d.act === 'titles') openColl('title');
  else if (d.act === 'closeFp') $('#fpOv').classList.remove('show');
  else if (d.act === 'fpDm') { $('#fpOv').classList.remove('show'); openDm(fpId); }
  else if (d.act === 'inv') openInv();
  else if (d.game) openGame(d.game);
  else if (d.chopen) chestPlay(d.chopen);
  else if (d.dev) devAct(d.dev);
  else if (d.act === 'chests') { openChests(d.cht); }
  else if (d.act === 'chUse') chestUse();
  else if (d.act === 'chBack') openChests(chSel);
  else if (d.act === 'lbPlay') $('#lbOv').classList.remove('show');
  else if (d.act === 'petsGo') { $('#chestOv').classList.remove('show'); openColl('pet'); }
  else if (d.act === 'shop') openShop();
  else if (d.shop) shopBuy(d.shop, d.sure === '1');
  else if (d.act === 'hatchOk') hatchOk(d.on === '1');
  else if (d.act === 'closeChest') $('#chestOv').classList.remove('show');
  else if (d.act === 'gAll') { gAll = !gAll; renderGames(profMode); }
  else if (d.act === 'closeGame') $('#gameOv').classList.remove('show');
  else if (d.smode) { const m = +d.smode; cfg.sound = m === 2; cfg.vibro = m >= 1; LS.set('cfg', cfg); applySession(); setHapOn(cfg.vibro); renderSettings(); if (m === 2) ui('toggle', true); else if (m === 1) vib([30, 40, 30]); }
  else if (d.act === 'mute') { cfg.sound = !cfg.sound; LS.set('cfg', cfg); renderSettings(); if (cfg.sound) ui('toggle', true); }
  else if (d.act === 'nyTg') { cfg.ny = !cfg.ny; LS.set('cfg', cfg); applyNY(); ui('toggle', cfg.ny); toast(cfg.ny ? '🎄 Праздник включён' : 'Оформление выключено — нажми плашку, чтобы вернуть'); }
  else if (d.act === 'bug') { $('#setOv').classList.remove('show'); openBug(); }
  else if (d.act === 'bugPic') $('#bugFile').click();
  else if (d.act === 'bugNoPic') { bugImg = null; renderBugImg(); }
  else if (d.act === 'bugSend') sendBug();
  else if (d.act === 'stat') { $('#setOv').classList.remove('show'); openStat(); }
  else if (d.act === 'holdBot') holdBot();
  else if (d.act === 'holdGo') holdGo();
  else if (d.act === 'holdX') holdDrop();
  else if (d.act === 'holdLater') holdLater();
  else if (d.act === 'askFr') askFriend(d.fid);
  else if (d.act === 'askPush') pushOn().then(renderAsk);
  else if (d.act === 'askNo') { const a = LS.get('pushAsk', { n: 0 }); LS.set('pushAsk', { n: a.n + 1, t: Date.now() }); renderAsk(); }
  else if (d.act === 'bugAdm') { $('#setOv').classList.remove('show'); openBugAdm(); }
  else if (d.bugimg) { const k = d.bugimg, bt = t; bt.textContent = 'Загружаем…'; loadNet().then(n => n.bugImg(k)).then(src => { if (src) bt.outerHTML = `<img src="${src}" alt="">`; else bt.textContent = 'Скриншота нет'; }).catch(() => { bt.textContent = 'Не удалось загрузить'; }); }
  else if (d.bugdel) { if (confirm('Удалить отчёт?')) loadNet().then(n => n.bugDel(d.bugdel)).then(openBugAdm).catch(() => toast('Не удалось удалить')); }
  else if (d.act === 'closeInv') closeOv($('#invOv'));
  else if (d.act === 'closeDm') closeDm();
  else if (d.act === 'xroll') useXroll();
  else if (d.act === 'fpInv') { $('#fpOv').classList.remove('show'); inviteFriend(fpId); }
  else if (d.act === 'fpRm') { const id = fpId; $('#fpOv').classList.remove('show'); const b = document.querySelector(`[data-frm="${CSS.escape(id)}"]`); if (b) b.click(); }
  else if (d.pm) { profMode = d.pm; renderProfile(); ui('tab'); }
  else if (d.fm) { fpMode = d.fm; openFriendProf(fpId); }
  else if (d.chsel) { chSel = d.chsel; renderChests(); ui('tab'); }
  else if (t.dataset.shcat !== undefined) { shCat = d.shcat; renderShop(); ui('tab'); }
  else if (d.apv != null) { const a = ANIM[+d.apv]; if (!animOpen(a)) { ui('locked'); COLL.openItem('react', a[0]); } else playAnim(+d.apv); }
  else if (d.rtab) { reactTab = d.rtab; renderReactBar(); }
  else if (d.act === 'tourCycle') { if (!featGate('tour')) return; tourN = tourN === 0 ? 3 : tourN === 3 ? 5 : 0; LS.set('tour', tourN); renderTour(); ui('tab'); if (tourN) toast(`🏆 Турнир из ${tourN} партий`); }
  else if (d.seats) { netSeats = +d.seats; LS.set('seats', netSeats); renderSeats(); ui('tab'); }
  else if (d.quick != null) sendChat(QUICK[+d.quick]);
  else if (d.act === 'chat') { $('#reactBar').hidden = true; renderChat(); $('#chatOv').classList.add('show'); }
  else if (d.act === 'closeChat') $('#chatOv').classList.remove('show');
  else if (d.k) pick(d.k);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('td[data-k]')) pick(e.target.dataset.k);
  if (e.key === 'Enter' && e.target.matches('#plist input')) { const ins = pInputs(), i = ins.indexOf(e.target); if (i < ins.length - 1) { e.preventDefault(); ins[i + 1].focus(); } }
});
document.addEventListener('input', e => { if (e.target.matches('#plist input')) renderChips(); });
$('#addP').addEventListener('click', () => { const v = pInputs().map(x => x.value); if (v.length < 4) { renderPlist(v.concat('')); pInputs().pop().focus(); } });
$('#localForm').addEventListener('submit', e => { ui('start');
  e.preventDefault();
  const names = pInputs().map((x, i) => (x.value.trim() || 'Игрок ' + (i + 1)).slice(0, 14));
  if (new Set(names.map(n => n.toLowerCase())).size < names.length) { toast('Имена должны отличаться'); return; }
  LS.set('names', names);
  startLocal(names);
});
/* ---------- незаконченные партии: новая партия не стирает старую; до 5 штук на этом устройстве ---------- */
const PZ_MAX = 5;
const gProg = g => (g && Array.isArray(g.sc) ? Math.max(...g.sc.map(x => filled(x || {}))) : 0);
const pzId = x => x.k === 'net' ? 'n' + x.room : 'l' + x.g.gid;
function pzList() { return LS.get('paused', []).filter(x => x && (x.k === 'net' ? validCode(x.room || '') : x.g && valid(x.g) && !x.g.over)); }
function pzAdd(x) { x.id = pzId(x); x.t = Date.now(); LS.set('paused', [x].concat(pzList().filter(y => y.id !== x.id)).slice(0, PZ_MAX)); }
function pzDrop(id) { LS.set('paused', pzList().filter(y => y.id !== id)); }
// текущую партию «на одном телефоне» — в список, если в ней уже есть ходы
function parkCur() { const g = LS.get('game', null); if (g && !g.over && valid(g) && gProg(g) > 0) pzAdd({ k: 'local', g }); LS.set('game', null); }
function pzRows() {
  const cur = LS.get('game', null), rows = [];
  if (cur && !cur.over && valid(cur)) rows.push({ id: 'cur', k: 'local', g: cur, t: 0 });
  return rows.concat(pzList());
}
function pzName(x) {
  if (x.k === 'net') return { t: (x.names || []).filter(n => n && n !== ME().name).join(', ') || 'Игра по сети', s: `🌐 По сети · комната ${x.room}` };
  const ps = x.g.players.filter(Boolean), bot = ps.find(p => p.bot);
  if (bot) return { t: `С ботом · ${(LEVELS.find(l => l[0] === bot.bot) || [, ''])[1]}`, s: '🤖 ' + ps.filter(p => !p.bot).map(p => p.name).join(', ') };
  return { t: ps.map(p => p.name).join(', '), s: '📱 Один телефон' };
}
let pzAll = false; // на главной видна последняя партия, остальные — по кнопке: «Играть» не уезжает за экран
function renderPaused() {
  const box = $('#pzBox'); if (!box) return; const rows = pzRows();
  const hd = HOLD.code ? `<div class="pz"><button type="button" class="pzgo" data-act="holdGo"><i>🌐</i><span><b>${HOLD.who ? esc(HOLD.who) : 'Комната ' + HOLD.code}</b><small>${HOLD.who ? 'Уже за столом — заходи' : 'Открыта · ждём друга'}</small></span><em>${ico('play')}</em></button><button type="button" class="pzx" data-act="holdX" aria-label="Закрыть комнату">${ico('x')}</button></div>` : '';
  box.hidden = !rows.length && !hd; if (!rows.length) { box.innerHTML = hd; return; }
  box.innerHTML = hd + `<div class="pzh${rows.length > 1 ? ' mr' : ''}"><span>Незаконченные партии</span>${rows.length > 1 ? `<button type="button" class="pzm" data-act="pzAll">${pzAll ? 'Свернуть' : 'Ещё ' + (rows.length - 1)}</button>` : ''}</div>` + (pzAll ? rows : rows.slice(0, 1)).map(x => { const n = pzName(x), pr = x.k === 'net' ? x.prog | 0 : gProg(x.g);
    return `<div class="pz"><button type="button" class="pzgo" data-pz="${x.id}"><i>${x.k === 'net' ? '🌐' : '🎲'}</i><span><b>${esc(n.t)}</b><small>${esc(n.s)} · ход ${Math.min(15, pr + 1)}/15${x.t ? ' · ' + seenAgo(x.t) : ''}</small></span><em>${ico('play')}</em></button><button type="button" class="pzx" data-pzx="${x.id}" aria-label="Удалить партию">${ico('x')}</button></div>`; }).join('');
}
function pzGo(id) {
  if (id === 'cur') { const g = LS.get('game', null); if (!g || !valid(g)) return renderSetup(); ui('start'); S = g; hist = []; start(); return; }
  const x = pzList().find(y => y.id === id); if (!x) return renderSetup();
  ui('start');
  if (x.k === 'net') { parkCur(); setMode('net'); rejoin(x.room); return; } // из списка уберётся, только если комнаты больше нет
  pzDrop(id); parkCur(); LS.set('game', x.g); S = x.g; hist = []; start();
}
function pzDel(id) {
  if (!confirm('Удалить незаконченную партию? Её нельзя будет продолжить.')) return;
  if (id === 'cur') LS.set('game', null); else pzDrop(id);
  ui('toggle', false); renderSetup();
}
function startLocal(names) {
  parkCur();
  const ids = resolveLocal(names, LS.get('slots', [])); LS.set('slots', ids); LS.set('lastG', { m: 'local', names });
  S = fresh(names.map((name, i) => ({ name, id: ids[i] })), 'local'); S.tour = newTour(); hist = []; start(); save();
}
$('#botForm').addEventListener('submit', e => { ui('start');
  e.preventDefault();
  const me = ($('#bn').value.trim() || 'Игрок').slice(0, 14);
  if (BOTN.some(b => b.toLowerCase() === me.toLowerCase())) { toast('Это имя занято ботом'); return; }
  LS.set('botName', me);
  const [id] = resolveLocal([me], LS.get('botSlot', [])); LS.set('botSlot', [id]);
  const bots = [{ name: BOTN[0], id: `bot_${botCfg.lv}_0`, bot: botCfg.lv }]; LS.set('lastG', { m: 'bot', lv: botCfg.lv, me });
  parkCur(); S = fresh([{ name: me, id }].concat(bots), 'local'); S.tour = newTour(); hist = []; start(); save();
});
$('#nn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); invite ? join(invite) : host(); } });
$('#resumeBtn').addEventListener('click', () => { const g = LS.get('game', null); if (!g || !valid(g)) return; S = g; hist = []; start(); });
// пока печатают, главная кнопка стоит в потоке. Возвращаем её на место не сразу: иначе она прыгает из-под пальца и нажатие уходит мимо
{ let t = 0; const st = $('#setup'), inp = e => e.target.matches('input'); st.addEventListener('focusin', e => { if (inp(e)) { clearTimeout(t); st.classList.add('typing'); } }); st.addEventListener('focusout', e => { if (inp(e)) { clearTimeout(t); t = setTimeout(() => st.classList.toggle('typing', !!st.querySelector('input:focus')), 450); } }); }
$('#hostBtn').addEventListener('click', host);
$('#frAdd').addEventListener('submit', e => { e.preventDefault(); addFriendCode($('#frIn').value); });
$('#frShare').addEventListener('click', shareFriendCode);
setInterval(() => { if (FR.on) renderInvite(); }, 30000);
$('#avFile').addEventListener('change', e => { loadAvatar(e.target.files[0]); e.target.value = ''; });
$('#profName').addEventListener('change', saveProfName);
$('#edBd').addEventListener('change', () => bdChange($('#edBd')));
$('#welBd').addEventListener('change', () => { bdChange($('#welBd')); welSync(); });
$('#welName').addEventListener('input', () => welSync());
$('#edOv').addEventListener('click', e => { if (e.target.closest('[data-pst],[data-ttl],[data-dice],[data-skin]')) setTimeout(() => { if ($('#edOv').classList.contains('show')) renderEdit(); }, 0); });
// высота нижнего меню → CSS (главная кнопка липнет прямо над ним)
// «Играть» прилипла к низу экрана — включаем под ней подложку, чтобы строки не просвечивали
{ const G = [...document.querySelectorAll('.gob')].map(g => { const b = g.nextElementSibling, s = document.createElement('i'); s.className = 'gos'; b.after(s); return [g, b, s]; }); let r = 0;
  const f = () => { r = 0; G.map(([g, b, s]) => [g, !!b.offsetParent && s.getBoundingClientRect().top > b.getBoundingClientRect().bottom + 3]).forEach(([g, on]) => g.classList.toggle('on', on)); }, q = () => { if (!r) r = requestAnimationFrame(f); };
  addEventListener('scroll', q, { passive: true }); addEventListener('resize', q); new ResizeObserver(q).observe($('#setup')); $('#modeSeg').addEventListener('click', q); q(); }
{ const nv = $('#bnav'); if (nv) { const f = () => document.documentElement.style.setProperty('--navh', nv.offsetHeight + 'px'); f(); new ResizeObserver(f).observe(nv); } }
// картинки предметов едут заранее, пока игрок на главной: сначала свои, потом остальные. Второй раз — из памяти телефона
setTimeout(() => { const u = unl(), mine = COLL.CATS.flatMap(([k]) => ['pet', 'skin'].includes(k) ? COLL.items(k, u).filter(x => x.open).map(x => k === 'pet' ? `ae/pv/pet-${petOf(x.id)[3]}.webp` : `ae/pv/sk-${x.id}.webp`) : []), dc = DTEX.map(id => `ae/dice/${id}-b.webp`);
  const L = [...files('ae/pv/pet-'), ...files('ae/pv/it-'), ...dc, ...files('ae/pv/sk-')], own = new Set(mine); warm([...L.filter(f => own.has(f)), ...L.filter(f => !own.has(f))].map(mv).filter(x => x.includes('?v='))); }, 3500);
setTimeout(bdayCheck, 2500); renderPetHome(); lbChip(); setTimeout(() => (window.requestIdleCallback || setTimeout)(() => lbPrizes()), 5000);
$('#profName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
$('#inviteBtn').addEventListener('click', () => join(invite));
$('#ownBtn').addEventListener('click', () => { setInvite(null); $('#code').value = ''; history.replaceState(null, '', location.pathname); });
$('#netForm').addEventListener('submit', e => { e.preventDefault(); join($('#code').value); });
$('#rollBtn').addEventListener('click', doRoll);
$('#undoBtn').addEventListener('click', undo);
setHapOn(cfg.vibro); installTapHaptics({ sel: 'button,[data-act],[data-tg],[data-tgi],summary,td[data-k],a[href],.opt', skip: '#dice,#chatForm,#dmForm' });
// Навигация: тактильная отдача на кнопках (у кубиков, реакций и бланка — свои звуки)
document.addEventListener('click', e => {
  const b = e.target.closest('button,.opt,summary,[data-act]'); if (!b || b.disabled) return;
  if (b.closest('#dice,.rgrid,.quick,#reactBar,td') || b.matches('[data-snd],[data-meme],[data-anim],[data-emo],[data-tg],[data-tgi],[data-pick],[data-smode]')) return; // у переключателей свой щелчок
  sfx.tick();
}, true);
// Кубики: отмечаем сразу при касании (не ждём «клика») и по всей полосе — попадает в ближайший кубик
let dTap = null;
$('#dice').addEventListener('pointerdown', e => { if (e.button > 0) return; dTap = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
$('#dice').addEventListener('pointerup', e => {
  const d = dTap; dTap = null; if (!d || !diceBuilt || ghostTap(e)) return;
  if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || e.timeStamp - d.t > 700) return; // время касания, а не часы: при заминке тап не теряется; это была прокрутка, а не касание
  const cs = dcs(); if (!cs.length) return;
  let best = -1, bd = 1e9; cs.forEach((c, i) => { const r = c.getBoundingClientRect(), x = Math.abs(d.x - (r.left + r.width / 2)); if (x < bd) { bd = x; best = i; } });
  if (bd > cs[best].getBoundingClientRect().width * .9) return;
  toggleHold(best);
});
$('#dice').addEventListener('pointercancel', () => { dTap = null; });
$('#shareBtn').addEventListener('click', share);
$('#shareBtn').textContent = navigator.share ? 'Поделиться ссылкой' : 'Скопировать ссылку';
renderReactBar();
$('#reactBtn').addEventListener('click', () => { renderReactBar(); $('#reactBar').hidden = !$('#reactBar').hidden; if (!$('#reactBar').hidden) setTimeout(rxReady, 150); });
$('#startBtn').addEventListener('click', startLobby);
$('#dmForm').addEventListener('submit', e => { e.preventDefault(); sendDm(); });
$('#bugFile').addEventListener('change', e => { bugPic(e.target.files[0]); e.target.value = ''; });
$('#chatForm').addEventListener('submit', e => { e.preventDefault(); sendChat($('#chatIn').value); });
$('#quick').innerHTML = QUICK.map((q, i) => `<button type="button" data-quick="${i}">${esc(q)}</button>`).join('');
const toMenu = () => {
  clearTimeout(botT); clearTimeout(animateRoll.t); animating = false;
  $('#setOv').classList.remove('show'); $('#endOv').classList.remove('show'); $('#reactBar').hidden = true;
  if (S && S.mode === 'net') { if (NET.code && S.started && !S.over) pzAdd({ k: 'net', room: NET.code, names: S.players.map(p => p && p.name), prog: gProg(S) }); else if (NET.code) pzDrop('n' + NET.code); LS.set('room', null); }
  const hold = inLobby() ? [NET.code, NET.uid, NET.host === NET.uid] : null; stopNet(); if (hold) { HOLD.host = hold[2]; holdWatch(hold[0], hold[1]); } // вышли из ожидания — комната не закрывается
  S = null; renderSetup(); syncScrollLock(); scrollTo(0, 0);
};
$('#menuBtn').addEventListener('click', toMenu); $('#endMenu').addEventListener('click', toMenu);
// Реванш по сети: каждый жмёт «Реванш», партия начинается, когда согласны все
function onRematch(v) {
  const was = NET.rm || {}; NET.rm = v || {};
  if (!S || S.mode !== 'net' || !S.over) return;
  const fresh1 = S.players.find(p => p && p.id !== NET.uid && NET.rm[p.id] === S.gid && was[p.id] !== S.gid);
  if (fresh1 && NET.rm[NET.uid] !== S.gid) { toast(`${fresh1.name} хочет реванш! 🔁`); sfx.pop(); vib(40); }
  renderRematch();
  // все согласны — партию запускает первый по списку из согласных (чтобы не запустили двое сразу)
  const all = S.players.every(p => p && NET.rm[p.id] === S.gid);
  if (all && S.players.find(p => p && NET.rm[p.id] === S.gid).id === NET.uid) newRound();
}
/* ---------- после партии по сети: подружиться с соседями по столу и включить уведомления ---------- */
function renderAsk() {
  const box = $('#endAsk'); if (!box) return; if (!S || S.mode !== 'net' || !S.over) { box.innerHTML = ''; return; } const out = frOut(), c = LS.get('frAsk', {});
  const ps = FR.got ? S.players.filter(p => p && p.id !== NET.uid && /^[A-Za-z0-9]{10,40}$/.test(p.id) && !FR.list[p.id]) : [];
  const row = (i, b, s, act) => `<div class="eak"><i>${i}</i><span><b>${b}</b><small>${s}</small></span>${act}</div>`, H = [];
  for (const p of ps) { const k = c[p.id] = c[p.id] || []; if (!k.includes(S.gid)) { if (k.length >= 3 && !out[p.id] && !FR.req[p.id]) continue; k.push(S.gid); } // звали трижды — больше не надоедаем
    H.push(FR.req[p.id] ? row(ico('users'), esc(p.name), 'Хочет дружить', `<button type="button" class="btn" data-act="askFr" data-fid="${esc(p.id)}">Принять</button>`) : out[p.id] ? row(ico('check'), esc(p.name), 'Заявка отправлена', '') : row(ico('users'), esc(p.name), 'Добавь в друзья, чтобы звать в игру', `<button type="button" class="btn" data-act="askFr" data-fid="${esc(p.id)}">Добавить</button>`)); }
  LS.set('frAsk', Object.fromEntries(Object.entries(c).slice(-60)));
  const a = LS.get('pushAsk', { n: 0, t: 0 }); if (['off', 'install'].includes(pushState()) && a.n < 3 && (!a.n || Date.now() - a.t > 3 * 864e5)) H.push(row(ico('bell'), 'Уведомления', 'Друг зовёт или твой ход', '<button type="button" class="btn" data-act="askPush">Включить</button><button type="button" class="x" data-act="askNo" aria-label="Не сейчас">✕</button>'));
  box.innerHTML = H.join('');
}
async function askFriend(id) {
  if (askFriend.b || !id) return; askFriend.b = 1; const p = S && S.players.find(x => x && x.id === id), nm = p ? p.name : 'Игрок';
  try { const f = await net.addFriendUid(id, ME().name); if (f.st === 'sent') { const o = frOut(); o[id] = { n: f.n || nm, av: f.av || null, t: Date.now() }; LS.set('frOut', o); toast(`📨 Заявка отправлена. ${nm} увидит её у себя`); } else toast(`🤝 ${nm} теперь в друзьях`); if (f.st === 'friends') stat('fr'); ui('select'); }
  catch (e) { console.warn('askFr', e); toast('Не получилось — попробуй чуть позже'); }
  askFriend.b = 0; renderAsk();
}
function renderRematch() {
  const b = $('#againBtn'), note = $('#rmNote');
  const ts = S && S.tour && S.over ? tourStand() : null, nxt = ts ? (ts.fin ? 'Ещё турнир' : `Партия ${ts.done + 1} из ${ts.n}`) : null;
  if (!S || S.mode !== 'net') { b.disabled = false; b.textContent = nxt || (S && hasBots() ? 'Реванш' : 'Ещё партия'); note.hidden = true; return; }
  const rm = NET.rm || {}, yes = S.players.filter(p => p && rm[p.id] === S.gid), me = rm[NET.uid] === S.gid, others = yes.filter(p => p.id !== NET.uid);
  const gone = S.players.filter(p => p && p.id !== NET.uid && NET.pres && !NET.pres[p.id]);
  b.disabled = me; b.textContent = me ? `Ждём соперника… ${yes.length}/${S.players.length}` : nxt ? (others.length ? '✓ ' : '') + nxt : others.length ? 'Принять реванш' : 'Реванш';
  note.hidden = !(others.length || gone.length);
  note.innerHTML = [others.length ? `🔁 <b>${others.map(p => esc(p.name)).join(', ')}</b> ${others.length > 1 ? 'готовы' : 'готов(а)'} ${nxt ? 'играть дальше' : 'к реваншу'}` : '', gone.length ? `${gone.map(p => esc(p.name)).join(', ')} — не в игре` : ''].filter(Boolean).join('<br>');
}
function newRound() {
  $('#endOv').classList.remove('show');
  const v = S.v, first = ((S.first || 0) + 1) % S.players.length, tr = S.tour;
  // турнир: итог партии — в таблицу; после последней партии начинается новый турнир
  const tour = tr ? (tr.g.length + 1 >= tr.n ? { n: tr.n, g: [] } : { n: tr.n, g: tr.g.concat([S.sc.map(total)]) }) : null;
  S = Object.assign(fresh(S.players, S.mode, S.room), { cur: first, first, v: v + 1, started: true, tour }); hist = []; sel = null; lastRollSeen = 0; syncDice(); render(); save(); botKick();
}
$('#againBtn').addEventListener('click', () => {
  if (S && S.mode === 'net') { if (!NET.code) return; S.players.forEach(p => { if (p && p.id !== NET.uid && NET.pres && !NET.pres[p.id]) pushSend('rematch', p.id, NET.code); }); NET.rm = Object.assign({}, NET.rm, { [NET.uid]: S.gid }); renderRematch(); net.rematch(NET.code, S.gid).catch(() => toast('Не получилось — проверь интернет')); sfx.tick(); return; }
  newRound();
});
/* ---------- пока открыта шторка, главный экран под ней не прокручивается ---------- */
let lockY = null;
function syncScrollLock() {
  // страницу не прибиваем position:fixed: на iPhone после этого нажатия попадали мимо кнопок (выше, чем палец)
  const open = !!document.querySelector('.ov.show'), root = document.documentElement.classList;
  if (open && lockY === null) {
    lockY = scrollY; root.add('lock'); fitGap();
  } else if (!open && lockY !== null) {
    const y = lockY; lockY = null; root.remove('lock'); if (chReveal.wow) { chReveal.wow = 0; setTimeout(() => PST.home && PST.home.pet && PST.home.react('wow'), 500); } if (Math.abs(scrollY - y) > 1) scrollTo(0, y); setTimeout(fitGap, 60);
  }
}
// Окно, открытое последним, всегда сверху (например, «Профиль» из «Аккаунта» или «Коллекция» из итогов партии)
let ovZ = 0;
const OV_QUIET = ['endOv', 'welOv']; // у итогов и приветствия свои звуки
new MutationObserver(ms => {
  let op = 0, cl = 0;
  let hit = false;
  ms.forEach(m => { const o = m.target; if (o.classList && o.classList.contains('ov')) { hit = true; const on = o.classList.contains('show'); if (on && !o._on) { o.style.zIndex = 21 + Math.min(8, ++ovZ); if (!OV_QUIET.includes(o.id)) op++; } else if (!on && o._on && !OV_QUIET.includes(o.id)) cl++; o._on = on; } });
  if (!hit) return; // остальные смены классов (кубики, вкладки, гирлянда) окна не касаются
  if (performance.now() > 1500) { if (op) ui('open'); else if (cl) ui('close'); } // открытие важнее закрытия, если окна сменились разом
  if (!document.querySelector('.ov.show')) ovZ = 0;
  syncScrollLock(); clearTimeout(ovHistSync.t); ovHistSync.t = setTimeout(ovHistSync, 0);
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
// касание по затемнённому фону шторки не должно тянуть страницу
// Любое окно закрывается тапом по фону или Esc (кроме итогов партии — там свои кнопки)
const OV_CLOSE = { setOv: () => botKick(), edOv: () => { saveProfName(); bdayCheck(); }, profOv: () => saveProfName(), welOv: () => welName(), itemOv: () => COLL.closeItem(), collOv: () => { COLL.leave(); setTimeout(petCard, 320); }, invOv: () => { invPick = null; COLL.resetSlot(); }, dmOv: () => { if (DM.off) DM.off(); DM.off = null; DM.id = null; } };
// ✕ в углу каждого окна — всегда понятно, как выйти
document.querySelectorAll('.ov:not(#endOv)').forEach(o => { const sh = o.querySelector('.sheet,.welc'); if (!sh || sh.querySelector('.shx')) return; const x = document.createElement('button'); x.type = 'button'; x.className = 'shx'; x.setAttribute('aria-label', 'Закрыть'); x.innerHTML = ico('x'); x.addEventListener('click', () => closeOv(o)); sh.prepend(x);
  // у профиля нет заголовка — показываем при прокрутке
  if (o.id === 'profOv' || o.id === 'fpOv') { const t = document.createElement('b'); t.className = 'sht'; t.setAttribute('aria-hidden', 'true'); t.textContent = o.id === 'profOv' ? 'Профиль' : 'Профиль друга'; x.after(t); }
  sh.addEventListener('scroll', () => sh.classList.toggle('sc', sh.scrollTop > 14), { passive: true }); });
// Кнопка «назад» телефона (и жест назад) закрывает верхнее окно, а не выкидывает из игры
const topOv = () => [...document.querySelectorAll('.ov.show')].sort((a, b) => (+getComputedStyle(b).zIndex || 0) - (+getComputedStyle(a).zIndex || 0))[0];
// одна запись в истории, пока открыто хоть одно окно: «назад» закрывает верхнее
let backPend = false;
function ovHistSync() {
  if (backPend) return;
  const open = [...document.querySelectorAll('.ov.show')].some(o => o.id !== 'endOv'), st = history.state && history.state.ov;
  if (open && !st) history.pushState({ ov: 1 }, '');
  else if (!open && st) { backPend = true; history.back(); }
}
addEventListener('popstate', () => {
  if (backPend) { backPend = false; ovHistSync(); return; }
  const o = topOv(); if (o && o.id !== 'endOv') closeOv(o);
  setTimeout(ovHistSync, 0);
});
function closeOv(o) { if (!o || o.id === 'endOv' || !o.classList.contains('show') || o.id === 'welOv' && welMust()) return; if (OV_CLOSE[o.id]) OV_CLOSE[o.id](); o.classList.remove('show'); }
document.querySelectorAll('.ov').forEach(o => o.addEventListener('click', e => { if (e.target === o) closeOv(o); }));
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; closeOv(topOv()); });
const canScroll = el => { for (let x = el; x && x.nodeType === 1 && x !== document.body; x = x.parentElement) { if (x.matches('input,textarea')) return true; const c = getComputedStyle(x); if ((x.scrollHeight > x.clientHeight + 1 && /auto|scroll/.test(c.overflowY)) || (x.scrollWidth > x.clientWidth + 1 && /auto|scroll/.test(c.overflowX))) return true; if (x.classList.contains('ov')) return false; } return false; };
let tmOK = true;
/* окно закрывается свайпом вниз — за «ручку» или когда список уже в самом верху */
let pull = null;
document.addEventListener('touchstart', e => {
  pull = null; const o = topOv(), s = o && o.querySelector('.sheet'); if (!s || e.touches.length > 1 || OV_QUIET.includes(o.id) || !s.contains(e.target) || s.scrollTop > 0 || e.target.closest('input,textarea,select')) return;
  for (let x = e.target; x && x !== s; x = x.parentElement) if (x.scrollTop > 0) return;
  const t = e.touches[0]; pull = { o, s, x: t.clientX, y: t.clientY, t: e.timeStamp, d: 0, on: false };
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!pull) return; const t = e.touches[0], dy = t.clientY - pull.y, dx = Math.abs(t.clientX - pull.x);
  if (!pull.on) { if (dy < -4 || dx > 10 && dx > dy) { pull = null; return; } if (dy < 9) return; pull.on = true; pull.s.style.transition = 'none'; }
  if (e.cancelable) e.preventDefault(); pull.d = Math.max(0, dy); pull.s.style.transform = `translateY(${pull.d}px)`;
}, { passive: false });
const pullEnd = e => {
  const q = pull; pull = null; if (!q || !q.on) return; const v = q.d / Math.max(1, e.timeStamp - q.t);
  q.s.style.transition = ''; void q.s.offsetWidth; q.s.style.transform = ''; if (e.type === 'touchend' && (q.d > 120 || q.d > 45 && v > .5)) closeOv(q.o);
};
document.addEventListener('touchend', pullEnd, { passive: true }); document.addEventListener('touchcancel', pullEnd, { passive: true });
/* во время партии экран не гаснет */
let wake = null; const wakeSync = async () => {
  const want = !!(S && S.started && !S.over && !document.hidden); try {
    if (want && !wake && navigator.wakeLock) { wake = 1; const w = await navigator.wakeLock.request('screen'); wake = w; w.addEventListener('release', () => { if (wake === w) wake = null; }); }
    else if (!want && wake && wake.release) { const w = wake; wake = null; await w.release(); } } catch (e) { wake = null; }
};
setInterval(wakeSync, 5000); document.addEventListener('visibilitychange', wakeSync);
document.addEventListener('touchstart', e => { tmOK = lockY === null || canScroll(e.target); }, { passive: true });
document.addEventListener('touchmove', e => { if (!tmOK && e.cancelable) e.preventDefault(); }, { passive: false });
try { matchMedia('(prefers-color-scheme:light)').addEventListener('change', applySkin); } catch (e) {}

/* ---------- PWA: service worker, обновления, установка ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const ask = w => { if (!w) return; if (ENV.lab) return w.postMessage('skip'); $('#updBar').hidden = false; $('#updBtn').onclick = () => { $('#updBtn').textContent = 'Обновляю…'; w.postMessage('skip'); }; };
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
$('#accForm').addEventListener('submit', e => { e.preventDefault(); accGo('in'); });
$('#mainForm').addEventListener('submit', e => { e.preventDefault(); mainGo(); });
$('#fromMainBtn').hidden = !ENV.test;
// ползунок громкости: меняется сразу, при отпускании — короткий звук для пробы
$('#volRange').addEventListener('input', e => { cfg.vol = +e.target.value; $('#volVal').textContent = cfg.vol + '%'; if (outG) outG.gain.value = volGain(); });
$('#volRange').addEventListener('change', () => { LS.set('cfg', cfg); if (!cfg.sound) toast('Звук выключен — включи его ниже'); else { playFile.last = null; playFile('r-ding'); } });
// iPhone: пока открыта клавиатура, нижняя панель прячется; после закрытия клавиатуры «толкаем» прокрутку,
// иначе Safari оставляет закреплённые внизу элементы посреди экрана
const isField = el => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && !['checkbox', 'radio', 'button', 'submit', 'file'].includes(el.type);
document.addEventListener('focusin', e => { if (isField(e.target)) document.body.classList.add('kb'); });
document.addEventListener('focusout', e => { if (!isField(e.target)) return; setTimeout(() => { if (isField(document.activeElement)) return; document.body.classList.remove('kb'); scrollTo(scrollX, scrollY + 1); scrollTo(scrollX, scrollY - 1); }, 120); });
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!isField(document.activeElement) && document.body.classList.contains('kb')) document.body.classList.remove('kb'); });
$('#accUpBtn').addEventListener('click', () => accGo('up'));
$('#accReset').addEventListener('click', accReset);
$('#accOutBtn').addEventListener('click', accOut);
$('#installX').addEventListener('click', () => { $('#installBox').hidden = true; LS.set('installHidden', true); });

/* ---------- старт ---------- */
if (ENV.test && navigator.webdriver) window.__pst = PST, window.__t = { openStat, stat, statFlush, hatchShow, giftGrid, REWARDS, COLL, pubCard, chReveal, SHARD, shards, openShop, weekGame, weekTasks, chestItems, rarOf, eggPool, petRar, chFill, eggCheck, chestPlay, lbPrizes, lbOpen, perKey, loadNet: () => loadNet(), spinsInfo, addWinSpin, spinWheel, SKINS, STYLES, DICE, gS: () => S, dayKey, wheelPrize, chestCnt, chestOpen, friendColl, openFriendProf, FR, ownMask, unl, playAnim, ANIM, yatzyFx, flyLive, renderPetHome, petPat, playFile, SRCS, secret, applyMain, ST, unl, showWelcome, fxText, invAdd, invGet, visitTick, openDm, DM, FR, render, rollFx: () => rollFx(), get S() { return S; }, set dice(v) { S.dice = v; }, featOpen, levelOf, lvlXp, gain, unlOwn,
  quick(win, yz) { const mi = S.players.findIndex(p => p.id === ME().id); S.sc.forEach((sc, i) => CATS.forEach(c => { sc[c.id] = c.id === 'yz' ? (yz && i === mi ? 50 : 0) : i === mi ? (win ? Math.min(30, c.id === 'ch' ? 25 : 12) : 3) : 8; }));
    LS.set('gT', { gid: S.gid, t: Date.now() - 900000 }); S.over = true; render(); save(); finish(); } }; // только для автотестов тестовой версии
if (ENV.lab) import('./lab/lab.js?v=' + Date.now()).then(m => m.default({ chReveal, $, esc, cfg, LS, ANIM, SKINS, STYLES, DICE, FRAMES, TITLES, AVA, PETS, RAR_PL, PST, rarOf, petRar, needTxt, itemPrev, aeHydrate, devUnlockAll, VAR_N, variants, variant, setVariant: (id, n) => setVariant(id, n, mv), applyDice, applySkin, applyNY, setFrame, setPet, setAva, renderProfile, renderPetHome, renderPetGame, playAnim, rxHas, rxDur, yatzyFx, sfx, petTricks, trickName, startLocal, toMenu, rollNow, buildDice, setCube, dcs, render, inGame,
  get S() { return S; }, get busy() { return animating; } })).catch(e => console.error('lab', e)); // тестер косметики
renderInvDot();
if (LS.get('acct', null) || LS.get('fcode', null)) setTimeout(bugAdmCheck, 3000);
renderDailyCard(); document.addEventListener('visibilitychange', () => { if (!document.hidden) { visitShow(visitTick()); renderDailyCard(); } });
// Задания появились позже — засчитываем уже сыгранное на этом устройстве (один раз)
if (!LS.get('questV', 0)) {
  const st = STown(), me = ME(), mine = new Set([me.id, ...Object.keys(st.p).filter(k => st.p[k].me)]);
  const r = [...mine].map(id => st.p[id]).filter(Boolean), sum = f => r.reduce((a, x) => a + (x[f] | 0), 0), top = st.top.filter(x => mine.has(x.id));
  const ch = { games: { set: sum('g') }, wins: { set: sum('w') }, yz: { set: sum('yz') }, s200: { set: top.filter(x => x.s >= 200).length }, s250: { set: top.filter(x => x.s >= 250).length }, s300: { set: top.filter(x => x.s >= 300).length } };
  gainAll(ch); LS.set('questV', 1);
}
{ const o = unlOwn(); if (o.chb == null) { o.chb = o.chp | 0; LS.set('unlock', o); } } // с этого места шкалы сундуков — по новым шагам
// Уровни появились позже — один раз считаем опыт из счётчиков этого устройства и не прячем привычное
if (!LS.get('xpV', 0)) {
  const o = unlOwn(), est = xpEst(o);
  if (est > 0 && !(o.xp > 0)) {
    gainAll({ xp: { add: est } }); const u = unl(), w = LS.get('wheel', null);
    LS.set('lvLegacy', { coll: true, daily: (u.dly | 0) > 0 || visitNow() > 1, tour: (u.tour | 0) > 0 || !!LS.get('tour', 0), chests: chestTotal(u) > 0 || (u.chp | 0) > 0 || ['ow', 'os', 'og'].some(k => (u[k] | 0) > 0),
      wheel: !!(w && (w.used || w.wins)), pets: eggs(u) > 0 || PETS.some(x => petOwn(x[0], u)), lb: !!LS.get('lb', null) });
    const fl = {}; for (let i = 2; i <= u.lvl; i++) fl['lvg' + i] = { set: 1 }; gainAll(fl);
    LS.set('fseen', Object.fromEntries(Object.keys(FEAT).map(f => [f, 1]))); LS.set('lvHello', 1);
  }
  LS.set('xpV', 1);
}
applyFeat(); visitShow(visitTick()); ['glog', 'rev'].forEach(k => LS.get(k, null) && LS.set(k, null)); // разбор партии убран
if (LS.get('lvHello', 0)) { LS.set('lvHello', 0); setTimeout(lvHello, 1200); } else setTimeout(lvClaim, 1500);
function lvHello() {
  const u = unl(), el = document.createElement('div'); el.className = 'lvup';
  el.innerHTML = `<div class="lvbox"><div class="lvcube still"><span class="f2">${u.lvl}</span></div><div class="lvt">Теперь есть уровни</div><div class="lvn">У тебя уже ${u.lvl}-й — «${lvName(u.lvl)}»</div>
    <p class="lvg">Опыт посчитан по твоим партиям. Всё, что у тебя было, осталось на месте. Опыт дают партии, победы, ЕЦЦЫ и задания.</p>${lvProfHtml(u)}<div class="lvbtns"><button type="button" class="btn" data-lvx>Круто!</button></div></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in')); ui('reward');
  el.addEventListener('click', () => { el.classList.add('out'); setTimeout(() => el.remove(), 260); setTimeout(lvClaim, 400); });
}
// яйцо вылупляется по часам — проверяем при запуске, раз в минуту и при возврате в приложение
setTimeout(() => eggCheck(600), 2500); setInterval(() => eggCheck(600), 6e4); document.addEventListener('visibilitychange', () => { if (!document.hidden) eggCheck(900); });
applySkin(); applyDice(); renderSetup(); applyNY(); setMode(['local', 'bot', 'net'].includes(LS.get('tab', 'local')) ? LS.get('tab', 'local') : 'local');
async function frLink(fq) { await openFriends(); if (fq !== LS.get('fcode', '') && confirm('Отправить заявку в друзья игроку с кодом ' + fq + '?')) addFriendCode(fq); }
{
  const fq = (new URLSearchParams(location.search).get('friend') || '').trim().toUpperCase();
  if (/^[A-Z]{6}$/.test(fq)) {
    history.replaceState(null, '', location.pathname);
    if (LS.get('welcomed', false) || LS.get('acct', null) || navigator.webdriver && !/welcome/.test(location.search)) setTimeout(() => frLink(fq), 400);
  } else if (LS.get('fcode', null)) startFriends().catch(e => console.warn('friends', e));
  const dmq = new URLSearchParams(location.search).get('dm'); // открыли из уведомления о сообщении
  if (dmq && LS.get('fcode', null)) { history.replaceState(null, '', location.pathname); openDmSoon(dmq); }
  // вернулись со страницы входа Google (установленное приложение)
  try { if (localStorage.getItem('gRedirect')) loadNet().then(n => n.googleResult()).then(r => r && accDone(r.a, r.before)).catch(e => { console.warn('google', e); toast(ACC_ERR[e && e.code] || 'Не получилось войти через Google'); }); } catch (e) {}
  // вошли в аккаунт раньше — подтягиваем данные с других устройств
  if (LS.get('acct', null)) loadNet().then(n => n.account()).then(a => { if (a) { LS.set('acct', a); return cloudLoad(); } LS.set('acct', null); LS.set('cloudDevs', {}); }).catch(e => console.warn('cloud', e));
  const q = new URLSearchParams(location.search).get('room');
  const inv = q && q.trim().toUpperCase();
  const saved = LS.get('room', null);
  if (inv && validCode(inv) && inv !== saved) { setMode('net'); setInvite(inv); setTimeout(() => $('#nn').focus(), 300); }
  else if (saved && validCode(saved)) rejoin(saved, inv && validCode(inv) ? inv : null);
  // первый запуск (и нет аккаунта) — приветствие; по ссылкам-приглашениям не мешаем
  const autoTest = navigator.webdriver && !/welcome/.test(location.search); // автотесты приветствие не видят (кроме ?welcome)
  if (!autoTest && !LS.get('welcomed', false) && !LS.get('acct', null) && !saved) { if (inv || /^[A-Z]{6}$/.test(fq)) welDone.next = () => { if (inv) $('#nn').value = ME().name; else frLink(fq); }; setTimeout(showWelcome, 250); }
}
setTimeout(renderChestBadge, 0);
