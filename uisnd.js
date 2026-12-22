/* ---------- Аудиодизайн интерфейса ЕЦЦЫ ----------
   Принципы:
   • одна тональность — соль-мажорная пентатоника (G A B D E): любые звуки, наложившись, звучат согласно;
   • одно «семейство» тембров: дерево/калимба для действий, стекло для наград, воздух для окон;
   • короткие (до 0,15 с у частых действий), мягкая атака 3–6 мс, без жёстких волн — не утомляют;
   • чем чаще действие, тем тише и короче звук; редкие и приятные (награды) — ярче;
   • обычные кнопки беззвучны (только отдача), звук — только там, где он несёт смысл.
   Игровые звуки (кубики, клетки, бросок, колесо) живут в app.js и здесь не меняются. */

// ноты пентатоники
const N = { G4: 392, A4: 440, B4: 494, D5: 587, E5: 659, G5: 784, A5: 880, B5: 988, D6: 1175, E6: 1319, G6: 1568, A6: 1760, B6: 1976, D7: 2349 };

export function makeUiSound({ ctx, out, on }) {
  let bus = null, busCtx = null;
  // общий выход: мягкий срез верхов — убирает «цифровую» резкость у всех звуков сразу
  const B = () => { const a = ctx(); if (!bus || busCtx !== a) { busCtx = a; bus = a.createBiquadFilter(); bus.type = 'lowpass'; bus.frequency.value = 7500; bus.Q.value = .5; bus.connect(out(a)); } return bus; };
  const T = t => ctx().currentTime + t;

  // чистый тон с огибающей; f2 — скольжение высоты
  function tone(f, t, dur, vol, o = {}) {
    const a = ctx(), at = T(t), os = a.createOscillator(), g = a.createGain(), att = o.att || .004;
    os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, at); if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, at + (o.glide || dur * .6));
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + att); g.gain.exponentialRampToValueAtTime(.0003, at + dur);
    os.connect(g).connect(o.to || B()); os.start(at); os.stop(at + dur + .03);
  }
  // калимба: тон + короткий второй обертон в момент щипка
  function pluck(f, t, vol, dur = .35) { tone(f, t, dur, vol, { att: .002 }); tone(f * 2.01, t, dur * .25, vol * .3, { att: .002 }); tone(f * 3.02, t, .03, vol * .12, { att: .001 }); }
  // маримба/дерево: негармоничные обертоны быстро гаснут — «тук» с нотой
  function wood(f, t, vol, dur = .25) { tone(f, t, dur, vol, { att: .003 }); tone(f * 3.98, t, dur * .18, vol * .35, { att: .002 }); tone(f * 9.2, t, .025, vol * .12, { att: .001 }); }
  // стеклянный колокольчик: обертоны 2.76 и 5.4, длинный хвост
  function bell(f, t, vol, dur = .9) { tone(f, t, dur, vol, { att: .003 }); tone(f * 2.76, t, dur * .45, vol * .32, { att: .002 }); tone(f * 5.4, t, dur * .22, vol * .14, { att: .002 }); }
  // шум через фильтр: воздух, щелчок
  function air(t, dur, vol, f1, f2, q = 1.2) {
    const a = ctx(), at = T(t), n = Math.max(1, a.sampleRate * dur | 0), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f1, at); f.frequency.exponentialRampToValueAtTime(f2, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + dur * .35); g.gain.exponentialRampToValueAtTime(.0003, at + dur);
    s.connect(f).connect(g).connect(B()); s.start(at); s.stop(at + dur + .02);
  }
  function click(t, vol, freq = 2600, q = 1.4) {
    const a = ctx(), at = T(t), n = a.sampleRate * .014 | 0, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    s.connect(f).connect(g).connect(B()); s.start(at);
  }

  // Категории: [ключ, название, где звучит, { вариант: [имя, функция(аргумент)] }]
  const CATS = [
    ['open', 'Открыть окно', 'Настройки, коллекция, профиль, друзья и т. д.', {
      A: ['Воздух + калимба', () => { air(0, .16, .05, 500, 2200); pluck(N.D5, .05, .035, .3); }],
      B: ['Две ноты вверх', () => { pluck(N.G5, 0, .04, .25); pluck(N.D6, .06, .035, .3); }],
      C: ['Мягкий «поп»', () => tone(300, 0, .12, .09, { f2: 640, glide: .07 })],
      D: ['Без звука', () => {}] }],
    ['close', 'Закрыть окно', 'Крестик, тап по фону, «назад»', {
      A: ['Воздух вниз', () => { air(0, .14, .04, 2000, 450); }],
      B: ['Две ноты вниз', () => { pluck(N.D6, 0, .03, .2); pluck(N.G5, .055, .03, .25); }],
      C: ['Мягкий «поп» вниз', () => tone(600, 0, .1, .07, { f2: 300, glide: .06 })],
      D: ['Без звука', () => {}] }],
    ['tab', 'Вкладки и режимы', 'Вкладки коллекции и профиля, режим игры, сложность бота', {
      A: ['Деревянный тик', () => wood(N.E6, 0, .035, .08)],
      B: ['Щелчок', () => { click(0, .35, 2400); tone(N.G6, 0, .025, .015); }],
      C: ['Капля калимбы', () => pluck(N.B5, 0, .03, .14)],
      D: ['Без звука', () => {}] }],
    ['toggle', 'Переключатели', 'Вкл/выкл в настройках, выбор эмодзи для панели', {
      A: ['Мягкий клик', on => { if (on) { click(0, .45, 2600); tone(1900, 0, .04, .035); } else { click(0, .36, 1800); tone(1300, 0, .04, .032); } }],
      B: ['Дерево вверх/вниз', on => wood(on ? N.D6 : N.G5, 0, .045, .1)],
      C: ['Пузырёк', on => tone(on ? 520 : 900, 0, .08, .07, { f2: on ? 950 : 500, glide: .05 })] }],
    ['select', 'Выбор в коллекции', 'Надел кубики, тему, рамку, титул', {
      A: ['Калимба с искрой', () => { pluck(N.G5, 0, .045, .35); pluck(N.D6, 0, .03, .4); bell(N.G6, .02, .01, .45); }], // одним ударом, без «двойки»
      B: ['Стеклянный «дзынь»', () => { bell(N.E6, 0, .045, .7); tone(N.B6, .02, .25, .008); }],
      C: ['Щелчок + блеск', () => { click(0, .4, 3000); wood(N.B5, 0, .05, .2); bell(N.B6, .06, .012, .4); }] }],
    ['locked', 'Закрытый предмет', 'Нажал на то, что ещё не открыто', {
      A: ['Глухой стук', () => { tone(196, 0, .12, .1, { type: 'triangle' }); click(0, .25, 700, .8); }],
      B: ['Два низких тука', () => { wood(N.G4, 0, .05, .14); wood(N.G4, .11, .04, .14); }],
      C: ['«Не-а»', () => tone(330, 0, .16, .06, { type: 'triangle', f2: 250, glide: .12 })] }],
    ['start', 'Начать партию', '«Играть», «Играть с ботом», «Ещё партия», вход в комнату', {
      A: ['Арпеджио вверх', () => [N.G4, N.B4, N.D5, N.G5].forEach((f, i) => pluck(f, i * .05, .05, .4))],
      B: ['Аккорд маримбы', () => { wood(N.G5, 0, .05, .5); wood(N.B5, .012, .04, .5); wood(N.D6, .024, .04, .55); }],
      C: ['Взлёт', () => { air(0, .25, .045, 400, 3000); bell(N.G5, .16, .035, .7); }] }],
    ['reward', 'Награда', 'Приз за задание и серию входов, предмет из рюкзака', {
      A: ['Колокольчики вверх', () => { [N.G5, N.B5, N.D6, N.G6].forEach((f, i) => bell(f, i * .08, .04, .8)); }],
      B: ['Мерцание', () => { const ns = [N.D6, N.G6, N.E6, N.A6, N.B6, N.D7, N.G6, N.B6]; ns.forEach((f, i) => bell(f, i * .045 + Math.random() * .01, .022, .5)); }],
      C: ['Фанфара маримбы', () => { wood(N.G5, 0, .05, .3); wood(N.D6, .1, .05, .3); wood(N.G6, .2, .055, .6); bell(N.G6, .2, .015, .9); }] }],
    ['error', 'Нельзя / ошибка', 'Лимит, нет интернета, неверный код', {
      A: ['Два мягких низких', () => { wood(N.E5 / 2, 0, .06, .16); wood(N.E5 / 2, .12, .05, .18); }],
      B: ['Вниз', () => { tone(440, 0, .12, .05, { type: 'triangle' }); tone(370, .1, .18, .05, { type: 'triangle' }); }],
      C: ['Глухой стук', () => { tone(170, 0, .14, .1, { type: 'triangle' }); }] }],
    ['send', 'Отправил сообщение', 'Чат в партии и с другом', {
      A: ['Пузырёк вверх', () => tone(420, 0, .12, .07, { f2: 1150, glide: .08 })],
      B: ['Вжух', () => air(0, .13, .05, 900, 3500, 1.6)],
      C: ['Калимба + воздух', () => { air(0, .1, .03, 1200, 3000); pluck(N.D6, .02, .035, .2); }] }],
    ['message', 'Новое сообщение', 'Пришло сообщение, игрок зашёл в комнату', {
      A: ['Динь-динь', () => { bell(N.D6, 0, .035, .5); bell(N.G6, .09, .03, .6); }],
      B: ['Калимба вверх', () => { pluck(N.G5, 0, .045, .3); pluck(N.B5, .08, .04, .35); }],
      C: ['Капля', () => { tone(1400, 0, .1, .06, { f2: 700, glide: .07 }); tone(1400, .13, .08, .02, { f2: 700, glide: .06 }); }] }],
  ];
  // выбор Санти (тестер sounds.html, 22.12.2026)
  const DEF = { open: 'B', close: 'B', tab: 'A', toggle: 'A', select: 'A', locked: 'B', start: 'A', reward: 'A', error: 'B', send: 'A', message: 'B' };
  let choice = Object.assign({}, DEF), lastT = {}, lastAny = 0;
  return {
    CATS, DEF, N,
    set(c) { choice = Object.assign({}, DEF, c || {}); },
    get: () => choice,
    play(key, arg, variant) {
      if (!on()) return; const now = performance.now(); if (now - (lastT[key] || 0) < 45) return;
      if (now - lastAny < 140 && !['error', 'message', 'reward'].includes(key)) return; // одно нажатие — один звук интерфейса
      lastT[key] = now; lastAny = now;
      const c = CATS.find(x => x[0] === key); if (!c) return; const v = c[3][variant || choice[key]] || c[3][DEF[key]];
      try { v[1](arg); } catch (e) {}
    },
    wood, bell, pluck,
  };
}
