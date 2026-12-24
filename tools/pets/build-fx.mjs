// node tools/pets/build-fx.mjs [имена…] → ae/fx/*.glb (герои 3D-реакций)
import fs from 'fs'; import { Sculpt } from './sculpt.mjs'; import { pack } from './pack.mjs'; import { PROPS } from './props.mjs'; import { PETS as SPECIES } from './species.mjs'; import { fileURLToPath } from 'url';
const out = fileURLToPath(new URL('../../ae/fx/', import.meta.url)), want = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
for (const n of want.length ? want : [...Object.keys(PROPS), 'dragon']) { const S = new Sculpt({ hi: !/let$/.test(n), kc: .006, pet: n === 'dragon' }); (PROPS[n] || SPECIES[n])(S); S.o.cell *= n === 'dragon' ? .72 : n === 'die' ? .5 : .6; const r = S.build(out + n + '.glb', n); pack(out + n + '.glb'); console.log(n.padEnd(9), r.kb + 'KB', r.verts, r.size.join('×')); }
await import('../stamp.mjs');
