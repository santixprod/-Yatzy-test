# ЕЦЦЫ by Santix — ТЕСТОВАЯ версия

Копия рабочей игры https://yatzy-by-santix.web.app/ для проверки новых функций.
Рабочая версия от этого репозитория не зависит и не меняется.

- Тестовый сайт: https://santixprod.github.io/-Yatzy-test/ (выкладывается автоматически при пуше в `main`).
- Метка «ТЕСТ» на главном экране; свои сохранения (`eccy_test_*`) и свой офлайн-кэш (`eccy-test-*`).
- Шрифты локальные (`fonts/`), сайт не зависит от Google Fonts.

## Игра по сети
Тестовая версия работает с **отдельным проектом Firebase** `yatzy-by-santix-test`
(база `yatzy-by-santix-test-default-rtdb`, europe-west1, анонимный вход). Рабочая база не используется.

- Комнаты на 2–4 места: `rooms/<код>` → `hostUid`, `max`, `members`, `names`, `state`, `presence`, `react`, `chat`.
- Если места не заполнились, создатель жмёт «Начать» (нужно минимум двое). Когда все места заняты, игра стартует сама.
- Чат (до 200 символов) и реакции: эмодзи (`k: 'e'`) и звуки (`k: 's'`, синтез WebAudio).
- Правила — `database.rules.json`: писать в комнату могут только её участники, войти можно только до старта,
  автор сообщения/реакции подделать нельзя. Проверены на эмуляторе и на живой тестовой базе.
- Выложить правила: `firebase deploy --only database,auth --project yatzy-by-santix-test`.

## Локальный запуск
`python3 -m http.server 8766` → http://localhost:8766/

## Релиз на рабочий сайт

`release/build.sh` собирает релиз (рабочий Firebase-проект `yatzy-by-santix`, без пометок «ТЕСТ», ключи `eccy_` — старая статистика переносится).
Выкладка: `cd _release && firebase deploy --only hosting,database --project yatzy-by-santix`.
