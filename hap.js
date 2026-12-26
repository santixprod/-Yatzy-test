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
  // «можно ли» (чтение стилей) отдельно от «добавить» (запись): вперемешку браузер пересчитывал стили на каждую кнопку — Коллекция открывалась на 1,5 с позже
  const need = el => {
    if (el.lastElementChild && el.lastElementChild.classList.contains('hapb')) return 0; // уже есть (кнопку могли перерисовать — тогда ставим заново)
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') return 0; // ссылка в тексте: при переносе строки ярлык ложится мимо неё
    if ((skip && el.closest(skip)) || el.querySelector(sel) || el.querySelector('input:not(.haps),textarea,select')) return 0;
    return getComputedStyle(el).position === 'static' ? 2 : 1;
  };
  const add = (el, how) => {
    if (how === 2) el.style.position = 'relative';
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
  const scan = roots => {
    const els = new Set(); roots.forEach(n => { if (n.nodeType !== 1) return; if (n.matches(sel)) els.add(n); n.querySelectorAll(sel).forEach(e => els.add(e)); });
    [...els].map(e => [e, need(e)]).forEach(([e, how]) => how && add(e, how));
  };
  scan([document.body]);
  let q = [];
  new MutationObserver(ms => {
    ms.forEach(m => { if (m.target.nodeType === 1 && m.target.matches(sel)) q.push(m.target); m.addedNodes.forEach(n => { if (n.nodeType === 1 && !n.classList.contains('hapb')) q.push(n); }); });
    if (q.length && !q.raf) q.raf = requestAnimationFrame(() => { const a = q; q = []; scan(a.filter(n => n.isConnected)); });
  }).observe(document.body, { childList: true, subtree: true });
}
