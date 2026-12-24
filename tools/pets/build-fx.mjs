// node tools/pets/build-fx.mjs [имена…] → ae/fx/*.glb (герои 3D-реакций)
import fs from 'fs'; import { Sculpt } from './sculpt.mjs'; import { PROPS } from './props.mjs'; import { fileURLToPath } from 'url';
const out = fileURLToPath(new URL('../../ae/fx/', import.meta.url)), want = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
for (const n of want.length ? want : Object.keys(PROPS)) { const S = new Sculpt(); PROPS[n](S); const r = S.build(out + n + '.glb', n); console.log(n.padEnd(9), r.kb + 'KB', r.verts, r.size.join('×')); }
