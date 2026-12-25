// Сборка: тест или релиз. Релизная выкладка (release/build.sh) подменяет этот файл.
export const ENV = { test: true, ls: 'eccy_test_' };
// Тестер косметики (lab/): та же игра, но своё хранилище, всё открыто, без сети и всплывающих окон
if (/[?&]lab\b/.test(location.search)) {
  ENV.lab = true; ENV.ls = 'eccy_lab_';
  try { for (const [k, v] of Object.entries({ welcomed: true, installHidden: true, xpV: 1, questV: 1 })) localStorage.setItem(ENV.ls + k, JSON.stringify(v)); } catch (e) {}
}
