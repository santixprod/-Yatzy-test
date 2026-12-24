// node tools/pets/build.mjs [имена…] → ae/pets/*.glb
import { Sculpt } from './sculpt.mjs'; import { PETS } from './species.mjs'; import { fileURLToPath } from 'url';
const out = fileURLToPath(new URL('../../ae/pets/', import.meta.url)), want = process.argv.slice(2);
for (const n of want.length ? want : Object.keys(PETS)) { const S = new Sculpt(), t = Date.now(); PETS[n](S); const r = S.build(out + n + '.glb', n); console.log(n.padEnd(10), r.kb + 'KB', 'верш', r.verts, 'тр', r.tris, 'размер', r.size.join('×'), 'костей', S.bones.length, (Date.now() - t) + 'мс'); }
