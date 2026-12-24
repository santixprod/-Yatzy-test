// node tools/pets/build.mjs [имена…] → ae/pets/*.glb
import { Sculpt } from './sculpt.mjs'; import { pack } from './pack.mjs'; import { PETS } from './species.mjs'; import { fileURLToPath } from 'url';
const out = fileURLToPath(new URL('../../ae/pets/', import.meta.url)), want = process.argv.slice(2);
const SOFT = { panda: .07, polar: .072, elephant: .085, tiger: .066, lion: .06, dragon: .06, bunny: .058, koala: .06, squirrel: .045 }; // ширина мягкого перехода у плеч и бёдер
for (const n of want.length ? want : Object.keys(PETS)) { const S = new Sculpt({ hi: 1, pet: 1 }), t = Date.now(); PETS[n](S); S.o.cell *= .72; S.o.soft = SOFT[n] || .05; const r = S.build(out + n + '.glb', n); pack(out + n + '.glb'); console.log(n.padEnd(10), r.kb + 'KB', 'верш', r.verts, 'тр', r.tris, 'размер', r.size.join('×'), 'костей', S.bones.length, (Date.now() - t) + 'мс'); }
await import('../stamp.mjs');
