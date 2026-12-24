// Отпечатки больших файлов: node tools/stamp.mjs → media-ver.js. Файл не менялся — телефон берёт его из кэша и после обновления игры.
import fs from 'fs'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const root = fileURLToPath(new URL('../', import.meta.url)), L = ['three-lite.js', ...['ae/fx/', 'ae/pets/'].flatMap(d => fs.readdirSync(root + d).filter(f => f.endsWith('.glb')).sort().map(f => d + f))];
const s = "// Создано tools/stamp.mjs — руками не править\nconst V = " + JSON.stringify(Object.fromEntries(L.map(f => [f, crypto.createHash('sha1').update(fs.readFileSync(root + f)).digest('hex').slice(0, 8)]))) + ";\nexport const mv = u => { const v = V[u.replace('./', '')]; return v ? u + '?v=' + v : u; };\n";
if (process.argv[2] === '--check') { if (fs.readFileSync(root + 'media-ver.js', 'utf8') !== s) { console.error('media-ver.js устарел: node tools/stamp.mjs'); process.exit(1); } } else fs.writeFileSync(root + 'media-ver.js', s);
