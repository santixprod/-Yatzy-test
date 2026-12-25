// node tools/dice/build.mjs [имена…] [--spp=N] — рисует развёртки граней (ae/dice/<id>.webp, 3×2) и превью
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
import { COMMON, TAIL, OUT } from './shader.mjs'; import { DICE } from './dice.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), names = args.filter(a => a[0] !== '-'), opt = k => +(args.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1] || 0;
const list = names.length ? names : Object.keys(DICE), dir = path.resolve(import.meta.dirname, process.env.OUTD || '../../ae/dice'); fs.mkdirSync(dir, { recursive: true });
const SPP = opt('spp') || 160, F = opt('size') || 224, T = opt('thumb') || 288;
const src = d => COMMON + `\n#define RP ${(d.rp || .185).toFixed(3)}\n#define R1 ${(d.r1 || .29).toFixed(3)}\n#define BR ${(d.br || 1).toFixed(2)}\n${d.pre || ''}
float map(vec3 p,out int I){ vec2 u,q; float h; int n,k; face(p,u,h,n); near(u,n,q,k); float R=n==1?R1:RP; I=0; float D=rbox(p,${(d.f || .2).toFixed(2)},.34);\n${d.g};\nreturn D; }
void mat(int id,vec3 p,vec2 u,float h,vec2 q,int k,int n,float R,vec3 rd,inout vec3 w,inout Mt M){ ${d.m} }\n` + TAIL;
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await br.newPage();
await pg.setContent('<canvas></canvas>');
await pg.evaluate(() => { const g = document.querySelector('canvas').getContext('webgl2', { preserveDrawingBuffer: true }); g.getExtension('EXT_color_buffer_float'); window.g = g; });
for (const id of list) { const t0 = Date.now(); const d = DICE[id]; if (!d) { console.log('нет', id); continue; }
  const r = await pg.evaluate(async ([fs_, out, F, T, SPP]) => {
    const vs = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}', mk = (f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h) + '\n' + s.split('\n').slice(-90, -60).join('\n').slice(0, 0)); g.attachShader(p, h); } g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); return p; };
    const P = mk(fs_), Q = mk(out), b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const go = async (w, h, th, spp) => { const c = g.canvas; c.width = w; c.height = h; g.viewport(0, 0, w, h); const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, w, h, 0, g.RGBA, g.FLOAT, null); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
      g.getExtension('EXT_float_blend'); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(P); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.uniform2f(g.getUniformLocation(P, 'res'), w, h); g.uniform1i(g.getUniformLocation(P, 'thumb'), th); const s = g.getUniformLocation(P, 'seed'); const px = new Float32Array(4);
      for (let i = 0; i < spp; i++) { g.uniform1f(s, i + 1); g.drawArrays(g.TRIANGLES, 0, 3); if (i % 4 === 3) { g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, px); await new Promise(r => setTimeout(r)); } }
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.BLEND); g.useProgram(Q); g.uniform1f(g.getUniformLocation(Q, 'n'), spp); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3);
      const px2 = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px2); let s2 = ''; for (let i = 0; i < px2.length; i += 32768) s2 += String.fromCharCode.apply(null, px2.subarray(i, i + 32768)); g.deleteTexture(t); g.deleteFramebuffer(f); return btoa(s2); };
    return [await go(F * 3, F * 2, 0, SPP), await go(T, T, 1, SPP)];
  }, [src(d), OUT, F, T, SPP]).catch(e => { console.log('ОШИБКА', id, String(e).slice(0, 700)); return null; });
  if (!r) continue; fs.writeFileSync(`${dir}/${id}.f.raw`, Buffer.from(r[0], 'base64')); fs.writeFileSync(`${dir}/${id}.t.raw`, Buffer.from(r[1], 'base64')); console.log(id, ((Date.now() - t0) / 1000).toFixed(1) + 'с'); }
await br.close();
