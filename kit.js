// Цвета логотипа по темам (lg — буквы, ls — обводка) и искры от касаний (b). Поверхности и кнопки — «один материал» в index.html.
export const KITS = {
  volcano: { lg: 'linear-gradient(180deg,#fff6d0 12%,#ffd05a 42%,#ff8a24 66%,#ff5a14)', ls: '#3d0c02', b: 'ember' },
  ocean: { lg: 'linear-gradient(180deg,#fff 22%,#c9fff6 46%,#4fdcd8 70%,#a5fff0)', ls: '#063a48', b: 'bubble' },
  arctic: { lg: 'linear-gradient(180deg,#fff 28%,#dff4ff 52%,#8fd0f7)', ls: '#0d4a86', b: 'ice' },
  sakura: { lg: 'linear-gradient(180deg,#fff 32%,#ffe3ee 58%,#ffa8ca)', ls: '#7d1038', b: 'petal' },
  snow: { lg: 'linear-gradient(180deg,#fff 30%,#dfeaff 56%,#9dbcff)', ls: '#143487', b: 'snow' },
  xmas: { lg: 'linear-gradient(180deg,#fffbe6 18%,#ffe08a 46%,#eeb045 66%,#ffe9a8)', ls: '#7a0d18', b: 'gold' },
  forest: { lg: 'linear-gradient(180deg,#fbffe0 16%,#d5f590 46%,#93cf4c 68%,#e2f7a8)', ls: '#24340f', b: 'leaf' },
  coffee: { lg: 'linear-gradient(180deg,#fffaf0 24%,#ffe7c4 50%,#eebb7c 72%,#fff0d8)', ls: '#4a2610', b: 'bean' },
  royal: { lg: 'linear-gradient(180deg,#fffbe0 14%,#ffe08a 44%,#eeb03a 66%,#fff0b8)', ls: '#16215c', b: 'gold' },
  lv20: { lg: 'linear-gradient(180deg,#fffbe0 14%,#ffe08a 44%,#eeb03a 66%,#fff0b8)', ls: '#5c0d16', b: 'gold' },
  cyber: { lg: 'linear-gradient(180deg,#fff 18%,#a8f8ff 44%,#3fd8ff 64%,#ff8bea)', ls: '#1a0a4a', b: 'spark' },
  retro: { lg: 'linear-gradient(180deg,#fff 18%,#ffd9f0 44%,#ff86c6 66%,#ffc46a)', ls: '#3a0a4a', b: 'neon' },
  midnight: { lg: 'linear-gradient(180deg,#fff 24%,#dde7ff 50%,#a3bbf8)', ls: '#18225c', b: 'star' },
  aurora: { lg: 'linear-gradient(180deg,#fff 18%,#d2ffee 44%,#5cf0c4 68%,#b9d4ff)', ls: '#07313c', b: 'star' },
  lux: { lg: 'linear-gradient(180deg,#fffbe0 14%,#ffe49a 44%,#e8b548 66%,#fff0b8)', ls: '#33230a', b: 'gold' },
  nebula: { lg: 'linear-gradient(180deg,#fff 18%,#ffd0f2 44%,#d68bff 66%,#a5e0ff)', ls: '#2a0a52', b: 'star' },
  dusk: { lg: 'linear-gradient(180deg,#fffbe8 20%,#ffe0a0 46%,#ffa873 68%,#ffe3b0)', ls: '#5a1440', b: 'ember' },
};
const de = document.documentElement;
export function setKit(id) { const k = KITS[id], s = de.style; if (!k) { delete de.dataset.kit; return; } s.setProperty('--klg', k.lg); s.setProperty('--kls', k.ls); de.dataset.kit = id; }
/* ---------- искры от касаний: кусочки материала темы ---------- */
// [цвета, форма, куда летят: вверх −, вниз +, размер]
const B = { ember: [['#ffd36b', '#ff8a2a', '#ff4d12'], 'o', -90, 7, 1], bubble: [['#d9fffa', '#8ff3ea'], 'ring', -120, 12], ice: [['#fff', '#bfeaff', '#7cc9f5'], 'shard', 110, 10], petal: [['#ffc4db', '#ff9ec4', '#fff0f6'], 'petal', 80, 13], snow: [['#fff', '#eaf4ff'], 'o', 90, 9], gold: [['#fff3c0', '#ffd45a', '#d99a22'], 'star', 70, 10, 1], leaf: [['#a6d85a', '#6fae35', '#d9b23c'], 'petal', 90, 12], bean: [['#5a3218', '#7a4a26', '#c98a4c'], 'bean', 110, 10], spark: [['#5ff3ff', '#ff4fe0', '#fff'], 'bar', 30, 11, 1], neon: [['#ff4fa8', '#ffb13d', '#fff0fb'], 'bar', 30, 11, 1], star: [['#fff', '#c9d8ff', '#ffc2f0'], 'star', 20, 11, 1] };
const calm = matchMedia('(prefers-reduced-motion:reduce)');
export function burst(x, y, n = 9, pow = 1) {
  const k = KITS[de.dataset.kit]; if (!k || calm.matches || document.hidden) return; const [cs, sh, fall, sz] = B[k.b]; let h = document.getElementById('kfx'); if (!h) { h = document.createElement('div'); h.id = 'kfx'; document.body.append(h); } if (h.childElementCount > 36) return;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), a = Math.random() * 6.28, r = (26 + Math.random() * 46) * pow, s = sz * (.55 + Math.random() * .7), dx = Math.cos(a) * r, dy = Math.sin(a) * r * .7, c = cs[Math.random() * cs.length | 0]; e.className = 'k' + sh; e.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;--c:${c}`; h.append(e);
    e.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(${dx * .8}px,${dy}px) rotate(${Math.random() * 200 - 100}deg) scale(1)`, opacity: 1, offset: .35, easing: 'ease-in' }, { transform: `translate(${dx * 1.15}px,${dy + fall * pow}px) rotate(${Math.random() * 500 - 250}deg) scale(.6)`, opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => e.remove();
  }
}
// любая «материальная» кнопка отзывается на касание
addEventListener('pointerdown', e => { if (!de.dataset.kit || !e.target.closest) return; const b = e.target.closest('.btn:not(.ghost):not(:disabled),.seg button,.bnav button,td.pot'); if (b) { const x = e.clientX, y = e.clientY, g = b.classList.contains('btn'); setTimeout(() => burst(x, y, g ? 7 : 4, g ? 1.1 : .75), 60); } // сначала отклик самой кнопки, потом искры
  }, { passive: true });
