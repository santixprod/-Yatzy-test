/* ---------- Тактильная отдача на iPhone ----------
   В Safari нет navigator.vibrate. iOS даёт отдачу только при НАСТОЯЩЕМ касании системного переключателя
   (<input type=checkbox switch>) или ярлыка-<label>, в котором он лежит. Программный click() отдачи не даёт
   (проверено на iOS 27 тестером haptic.html).
   Поэтому в каждой кнопке ЗАРАНЕЕ лежит невидимый ярлык с переключателем на всю её площадь: палец нажимает ярлык →
   iOS щёлкает отдачей, а клик всплывает к кнопке как обычно.
   Важно: ничего не показывать в момент касания — iOS считает это «наведением» и отменяет первый клик. */
export const IOS_HAP = typeof navigator !== 'undefined' && !navigator.vibrate &&
  (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

export function hapLabel(cls) {
  const l = document.createElement('label'); l.className = cls; l.setAttribute('aria-hidden', 'true');
  l.innerHTML = '<input type="checkbox" switch tabindex="-1" class="haps">';
  // переключатель внутри ярлыка получает свой «клик» — до игры он доходить не должен
  l.firstChild.addEventListener('click', e => e.stopPropagation());
  return l;
}

export function setHapOn(v) { document.documentElement.classList.toggle('nohap', !v); }

export function installTapHaptics({ sel, skip }) {
  if (!IOS_HAP) return;
  const add = el => {
    if (el.lastElementChild && el.lastElementChild.classList.contains('hapb')) return; // уже есть (кнопку могли перерисовать — тогда ставим заново)
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') return; // ссылка в тексте: при переносе строки ярлык ложится мимо неё
    if ((skip && el.closest(skip)) || el.querySelector(sel) || el.querySelector('input:not(.haps),textarea,select')) return;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const L = hapLabel('hapb');
    // ярлык стал целью клика, поэтому «родные» действия кнопки делаем сами (обычные клики всплывают к кнопке и так)
    L.addEventListener('click', e => {
      if (e.target !== L) return;
      if (el.tagName === 'BUTTON' && (el.type === 'submit') && el.form && !el.disabled) el.form.requestSubmit(el);
      else if (el.tagName === 'SUMMARY' && el.parentElement) el.parentElement.open = !el.parentElement.open;
      else if (el.tagName === 'A' && el.href) location.href = el.href;
    });
    el.appendChild(L);
  };
  const scan = root => { if (root.nodeType !== 1) return; if (root.matches(sel)) add(root); root.querySelectorAll(sel).forEach(add); };
  scan(document.body);
  let q = [];
  new MutationObserver(ms => {
    ms.forEach(m => { if (m.target.nodeType === 1 && m.target.matches(sel)) q.push(m.target); m.addedNodes.forEach(n => { if (n.nodeType === 1 && !n.classList.contains('hapb')) q.push(n); }); });
    if (q.length && !q.raf) q.raf = requestAnimationFrame(() => { const a = q; q = []; a.forEach(n => n.isConnected && scan(n)); });
  }).observe(document.body, { childList: true, subtree: true });
}
