#!/usr/bin/env bash
# Собирает релиз для https://yatzy-by-santix.web.app в папку $1 (по умолчанию _release).
# Отличия от теста: свой Firebase-проект, ключи localStorage «eccy_» (как у старой версии — статистика сохраняется),
# иконки без «ТЕСТ», названия без «ТЕСТ».
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=${1:-_release}
node tools/stamp.mjs --check
rm -rf "$OUT"; mkdir -p "$OUT"
cp -r index.html *.js manifest.webmanifest fonts sounds stickers ae "$OUT"/
mkdir -p "$OUT/icons"; cp release/icons/*.png "$OUT/icons/"
cp release/firebase-config.js "$OUT/firebase-config.js"
printf "// Релизная сборка.\nexport const ENV = { test: false, ls: 'eccy_' };\n" > "$OUT/env.js"
sed -i -e 's/<title>ЕЦЦЫ ТЕСТ<\/title>/<title>ЕЦЦЫ<\/title>/' -e 's/content="ЕЦЦЫ ТЕСТ"/content="ЕЦЦЫ"/' -e 's/ <span class="testtag">ТЕСТ<\/span>//' "$OUT/index.html"
sed -i -e 's/"ЕЦЦЫ by Santix — ТЕСТ"/"ЕЦЦЫ by Santix"/' -e 's/"short_name": "ЕЦЦЫ ТЕСТ"/"short_name": "ЕЦЦЫ"/' "$OUT/manifest.webmanifest"
sed -i -e "s/'eccy-test-' + VERSION/'eccy-' + VERSION/" -e "s/'eccy-test-fonts'/'eccy-fonts'/" -e "s/'eccy-test-media'/'eccy-media'/" -e "s/startsWith('eccy-test')/startsWith('eccy-')/" \
  -e "s/^const VERSION = .*/const VERSION = '$(date -u +%Y%m%d-%H%M%S)';/" "$OUT/sw.js"
cp firebase.json "$OUT/firebase.json"; cp database.rules.json "$OUT/database.rules.json"
printf '{ "projects": { "default": "yatzy-by-santix" } }\n' > "$OUT/.firebaserc"
# проверки: в релизе не должно остаться тестового
! grep -l "ТЕСТ\|yatzy-by-santix-test\|eccy_test_\|eccy-test" "$OUT"/*.html "$OUT"/*.js "$OUT"/*.webmanifest || { echo "В релизе остались тестовые следы" >&2; exit 1; }
echo "Готово: $OUT"
