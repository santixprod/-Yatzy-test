/* ---------- Тактильная отдача на iPhone ----------
   В Safari нет navigator.vibrate. iOS даёт отдачу только при НАСТОЯЩЕМ касании системного переключателя
   (<input type=checkbox switch>) или ярлыка-<label>, в котором он лежит. Программный click() отдачи не даёт
   (проверено на iOS 27 тестером haptic.html: работают только варианты «настоящий переключатель» и «ярлык»).
   Поэтому в момент касания кнопки поверх неё на долю секунды встаёт невидимый ярлык с переключателем:
   палец отпускается на нём → iOS щёлкает отдачей → нажатие передаём самой кнопке. */
export const IOS_HAP = typeof navigator !== 'undefined' && !navigator.vibrate &&
  (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

export function hapLabel(cls) {
  const l = document.createElement('label'); l.className = cls; l.setAttribute('aria-hidden', 'true');
  l.innerHTML = '<input type="checkbox" switch tabindex="-1">';
  l.addEventListener('click', e => e.stopPropagation()); // клик ярлыка и переключателя не должен доходить до игры
  return l;
}

export function installTapHaptics({ on, sel, skip }) {
  if (!IOS_HAP) return;
  const L = hapLabel('hapl'); document.body.appendChild(L);
  let tgt = null, hideT = 0;
  const hide = () => { clearTimeout(hideT); L.style.display = 'none'; tgt = null; };
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !on() || L.contains(e.target)) return;
    const el = e.target.closest(sel);
    if (!el || el.disabled || (skip && el.closest(skip)) || el.querySelector('input,textarea,select')) return;
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
    Object.assign(L.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    tgt = el; clearTimeout(hideT); hideT = setTimeout(hide, 1500);
  }, true);
  addEventListener('pointercancel', hide, true);
  addEventListener('scroll', () => { if (tgt) hide(); }, true);
  L.addEventListener('click', e => {
    if (e.target !== L) return; // второй клик — от самого переключателя
    const el = tgt; tgt = null;
    setTimeout(() => { L.style.display = 'none'; }, 60); // прячем после того, как переключатель щёлкнул
    if (el && el.isConnected) el.click();
  });
}
