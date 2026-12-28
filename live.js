// Живые поверхности тем (WebGL): sky — мягкий свет за интерфейсом, table — материал стола, у которого светятся прожилки и по которому от броска идёт волна.
// Картинок-обоев здесь нет: небо считается целиком, стол берёт только свой материал. 30 кадров; на паузе, когда не видно; без WebGL остаётся обычный фон из CSS.
import { sceneLevel } from './scene.js';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const HEAD = `precision highp float;varying vec2 v;uniform float T;uniform vec2 S;uniform vec3 W;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
float ring(vec2 p,float sp,float w){if(W.z>3.)return 0.;float d=distance(p,W.xy)-W.z*sp;return exp(-d*d*w)*exp(-W.z*1.5);}
`;
// p — координаты в ширинах телефона (на широком экране рисунок не растягивается), сверху вниз. Рисунок держится в верхней части и растворяется в цвете темы
const SKY = HEAD + `uniform vec3 A,B,C,D,E;uniform int M;
float vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h(i+g),h(i+g+17.))*.8+.1,r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
float st(vec2 p,float s,float k){vec2 i=floor(p*s),f=fract(p*s)-.5;float r=h(i);vec2 o=vec2(h(i+3.),h(i+9.))-.5;return step(k,r)*smoothstep(.13,0.,length(f-o*.6))*(.45+.55*sin(T*(1.+r*2.)+r*60.));}
void main(){vec2 p=v*S/min(S.x,440.);float y=p.y;vec3 c=mix(A,B,smoothstep(0.,1.05,y));c=mix(c,D,smoothstep(.8,1.75,y));vec3 g=vec3(0.);float R=ring(p,.62,60.);vec2 q=p+R*.03;
 if(M==0){vec2 w=vec2(fb(q*1.7+T*.03),fb(q*1.7+9.-T*.025));float f=fb(q*2.2+w*2.2);g=C*pow(f,2.6)*.72+E*pow(fb(q*2.6-w*2.+5.),3.6)*.5;}
 else if(M==1){float a=0.;for(int i=0;i<3;i++){float k=float(i),x=q.x*(1.6+k*.5)+k*3.1+T*.035;float b=.20+k*.13+.13*sin(x*2.1+T*.11)+.12*(n(vec2(x*1.7,T*.09+k))-.5);float d=y-b;float s=(d<0.?exp(d*7.):exp(-d*3.2));s*=.55+.45*n(vec2(x*13.,T*.3+k));vec3 z=mix(C,vec3(.45,.22,.95),clamp(k*.22-d*1.3,0.,1.));g+=z*s*.27;}g+=vec3(st(p,16.,.8))*smoothstep(.9,.2,y)*.7;}
 else if(M==2){vec2 z=q*3.1+vec2(fb(q*3.)*.7,T*.006);float e=vor(z);float k=.45+.55*fb(q*2.4+vec2(T*.10,-T*.13));float l=pow(clamp(1.-e*1.9,0.,1.),9.);float hz=smoothstep(0.,.35,y)*smoothstep(1.25,.75,y);g=C*l*k*k*1.0*(.25+.75*hz)+vec3(1.,.75,.3)*pow(l,5.)*k*.5*hz;g+=C*.16*pow(fb(q*2.+vec2(0.,T*.09)),2.);g+=C*R*l*2.;}
 else if(M==3){float a=atan(p.x-.72,p.y+.42);float r=n(vec2(a*9.+T*.07,1.))*.6+n(vec2(a*21.-T*.10,4.))*.4;g=C*pow(r,2.4)*.50*smoothstep(1.35,.0,y);vec2 u=q*4.2;u+=vec2(n(u+T*.28),n(u.yx-T*.24))*1.3;float e=vor(u*.8+T*.05);g+=C*pow(clamp(1.-e*1.5,0.,1.),7.)*.24*smoothstep(1.4,.1,y);}
 else if(M==4){float b=exp(-pow((q.x*.75+y-.62)*2.4,2.));g=C*b*(.18+.6*pow(fb(q*4.+vec2(T*.012,0.)),2.));g+=(vec3(st(p,13.,.72))+vec3(.95,.86,.6)*st(p+.37,8.,.82)*1.3+vec3(.7,.8,1.)*st(p+.71,26.,.76)*.6)*smoothstep(1.25,.35,y);}
 else if(M==5){float f=sin(q.x*5.+y*3.2+fb(q*1.6+T*.03)*6.5+T*.09);float s=pow(.5+.5*f,7.);g=C*s*.42*smoothstep(1.3,.2,y)+vec3(1.,.8,.4)*pow(s,6.)*.09*smoothstep(1.,.2,y);}
 else{g=C*(.20*smoothstep(.5,.0,distance(q,vec2(.22+.05*sin(T*.13),.24)))+.24*smoothstep(.6,.0,distance(q,vec2(.86,.12+.04*sin(T*.17))))+.16*smoothstep(.42,.0,distance(q,vec2(.6+.07*sin(T*.1),.72))));}
 g*=smoothstep(1.7,.75,y)*(1.+R*1.6);c+=g+C*R*.16;c+=(h(p*771.+fract(T))-.5)*.012;gl_FragColor=vec4(c,1.);}`;
// K: какая часть материала светится (0 тёплое, 1 холодное, 2 светлое), сила пульса, сила ряби, сила блика; G — цвет волны, Z — затемнение, северное сияние, каустика
const TAB = HEAD + `uniform sampler2D t;uniform vec4 K;uniform vec3 G,Z;uniform vec2 Q;
vec3 X(vec2 p){return texture2D(t,(p-.5)*Q+.5).rgb;}
float mk(vec3 c){float l=max(c.r,max(c.g,c.b)),m=min(c.r,min(c.g,c.b));return K.x<.5?smoothstep(.10,.42,c.r-c.b)*smoothstep(.22,.6,c.r):K.x<1.5?smoothstep(.10,.40,max(c.g,c.b)-c.r)*smoothstep(.2,.6,l):smoothstep(.42,.85,l);}
void main(){vec2 r=vec2(S.x/S.y,1.),p=v*r;vec2 o=vec2(n(p*4.+T*.35),n(p.yx*4.-T*.3))-.5;float R=ring(p,1.05,34.);vec2 d=W.z<3.?normalize(p-W.xy+.0001)*R*.014:vec2(0.);vec2 u=v+(o*K.z)/r-d;vec3 c=X(u);float m=mk(c);
 vec2 e=vec2(.012,0.);float b=(mk(X(u+e))+mk(X(u-e))+mk(X(u+e.yx*1.6))+mk(X(u-e.yx*1.6)))*.25;
 float k=fb(p*2.6+vec2(T*.17,-T*.12));c*=1.-Z.x;float P=K.y*(k*1.9-.55);c+=c*m*P*1.6+G*b*max(P,0.)*.30;
 float L=dot(p,vec2(.8,.6))-mod(T*.16,3.4)+.8;c+=c*m*K.w*exp(-L*L*26.)*2.4;
 if(Z.y>0.){float x=p.x*1.5+T*.06;float q=v.y-.42-.2*sin(x*2.+T*.2)-.16*(n(vec2(x*2.,T*.13))-.5);float s=(q<0.?exp(q*4.5):exp(-q*7.))*(.55+.45*n(vec2(x*14.,T*.35)));c+=mix(vec3(.10,.95,.66),vec3(.5,.25,1.),clamp(-q*1.8,0.,1.))*s*Z.y;}
 R*=K.x>1.5?.45:1.;c+=G*R*.20+c*R*.8+G*(m*.8+b*.6)*R*1.7;
 c*=mix(.42,1.,smoothstep(.02,.42,v.y));vec2 q=(v-.5)*vec2(1.5,1.35);c*=1.-.42*smoothstep(.35,1.05,length(q));gl_FragColor=vec4(c,1.);}`;
// вода: снимок глубины преломляется волной, сверху падают лучи, свет поверхности дрожит, по дну и стенам бегут солнечные блики
const SEA = HEAD + `uniform sampler2D t;uniform vec2 Q;
float cz(vec2 p){float a=T*.55,s=0.;vec2 i=p;for(int k=0;k<3;k++){float q=a*(1.-.28*float(k+1));i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));s+=1./length(vec2(p.x/(sin(i.x+q)/.006),p.y/(cos(i.y+q)/.006)));}s=1.17-pow(s/3.,1.4);return pow(abs(s),8.);}
void main(){float k=min(S.x,440.);vec2 p=v*S/k;float y=p.y,H=S.y/k;float R=ring(p,.5,40.);
 vec2 w=vec2(sin(p.y*7.+T*.8+n(p*2.)*3.),cos(p.x*6.-T*.7+n(p*2.+5.)*3.))*(.0016+.0022*smoothstep(.7,0.,y));w+=normalize(p-W.xy+.0001)*R*.02;
 vec3 c=texture2D(t,vec2((v.x-.5)*Q.x+.5,v.y*Q.y)+w).rgb;float l=dot(c,vec3(.3,.5,.2));
 float a=(p.x-S.x/k*.62)/(y+.55);float s=n(vec2(a*7.+T*.06,T*.05))*.62+n(vec2(a*17.-T*.09,3.))*.38;c+=vec3(.42,.95,.92)*pow(s,3.)*.40*smoothstep(1.35,0.,y);
 float q=cz(mod(p*5.2,6.2831)-250.);c+=vec3(.35,.9,.85)*clamp(q,0.,1.)*(.10+l*.75)*(smoothstep(.55,0.,y)*.5+smoothstep(H*.55,H,y)*.45);
 c+=vec3(.3,.9,.9)*R*.28;gl_FragColor=vec4(c,1.);}`;
const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
class Gl {
  constructor(cv, fs) {
    const g = this.g = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!g) throw 0; this.cv = cv; const P = g.createProgram(), sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(P, o); };
    sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'); sh(g.FRAGMENT_SHADER, fs); g.bindAttribLocation(P, 0, 'a'); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(P)); g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); this.P = P; this.L = {};
  }
  u(k, ...a) { const l = this.L[k] = this.L[k] || this.g.getUniformLocation(this.P, k); this.g['uniform' + a.length + 'f'](l, ...a); }
  tex(im) { const g = this.g; g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); }
  size(q) { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return false; const W = Math.round(w * q), H = Math.round(h * q); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.g.viewport(0, 0, W, H); this.u('S', w, h); this.w = w; this.h = h; return true; }
  draw(t, w) { this.u('T', t); this.u('W', ...w); this.g.drawArrays(this.g.TRIANGLES, 0, 3); }
  end() { const e = this.g.getExtension('WEBGL_lose_context'); e && e.loseContext(); this.cv.remove(); }
}
const on = new Set(); let raf = 0, last = 0, seen = 0, n = 0, slow = 0;
function tick(now) {
  raf = on.size ? requestAnimationFrame(tick) : 0; if (now - last < 31 || document.hidden || document.documentElement.classList.contains('rxon')) return; const g = now - last, d = Math.min(.08, g / 1000); last = now;
  if (g < 400) { n++; if (g > 48) slow++; } if (now - seen > 2500) { const bad = n > 8 && slow > n * .4; n = slow = 0; seen = now; if (bad) for (const s of on) if (!s.busy()) s.ease(); } // телефон не успевает — ниже чёткость, потом неподвижный кадр
  for (const s of on) { if (!s.busy()) s.frame(d); }
}
class Layer {
  constructor(host, cls, fs, q, busy) { this.busy = busy; this.q = q; this.t = Math.random() * 60 + 8; this.w = [0, 0, 9]; const cv = document.createElement('canvas'); cv.className = cls; cv.setAttribute('aria-hidden', 'true'); this.gl = new Gl(cv, fs); host.prepend(cv); this.ro = new ResizeObserver(() => { if (this.ok) this.fit(); }); this.ro.observe(cv); }
  fit() { if (this.gl.size(this.q)) { if (this.fitted) this.fitted(); this.gl.draw(this.t, this.w); } }
  go() { this.ok = 1; this.fit(); if (calm()) return; on.add(this); if (!raf) raf = requestAnimationFrame(tick); }
  frame(d) { if (sceneLevel() > 1 && this.sky) { on.delete(this); return; } this.t += d; this.w[2] += d; if (!this.sky && this.w[2] > 2.4) { this.sk = (this.sk || 0) + d; if (this.sk < .095) return; this.sk = 0; } /* стол в покое тлеет медленно — хватает 10 кадров; на броске волна идёт полным ходом */ if (!this.gl.w && !this.gl.size(this.q)) return; this.gl.draw(this.t, this.w); }
  ease() { this.low = (this.low || 0) + 1; if (this.low > 2) { on.delete(this); return; } this.q *= .6; this.fit(); }
  end() { this.dead = 1; on.delete(this); this.ro.disconnect(); this.gl.end(); }
}
export function sky(host, m, cols, busy) { // cols: верх, середина, свет, низ, второй свет
  try { const s = new Layer(host, 'sfS', SKY, .5, busy); s.sky = 1; [0, 1, 2, 3, 4].forEach(i => s.gl.u('ABCDE'[i], ...rgb(cols[i] || cols[2]))); s.gl.g.uniform1i(s.gl.g.getUniformLocation(s.gl.P, 'M'), m); s.go(); s.hit = (x, y) => { const k = Math.min(s.gl.w, 440); s.w = [x / k, y / k, 0]; }; return s; } catch (e) { if (e) console.warn("live", e.message || e); return null; }
}
export function sea(host, src, busy) {
  try {
    const s = new Layer(host, 'sfS', SEA, Math.min(1.5, devicePixelRatio || 1), busy), im = new Image(); s.sky = 1; s.fitted = () => { const a = s.gl.w / s.gl.h, b = im.naturalWidth / im.naturalHeight; s.gl.u('Q', Math.min(1, a / b), Math.min(1, b / a)); };
    im.onload = () => { if (s.dead) return; s.gl.tex(im); s.go(); s.gl.cv.classList.add('on'); }; im.src = src; s.hit = (x, y) => { const k = Math.min(s.gl.w, 440); s.w = [x / k, y / k, 0]; }; return s;
  } catch (e) { if (e) console.warn('live', e.message || e); return null; }
}
export function table(host, src, k, wave, z, busy) {
  try {
    const s = new Layer(host, 'sfT', TAB, Math.min(1.25, devicePixelRatio || 1), busy), im = new Image(); s.gl.u('K', ...k); s.gl.u('G', ...rgb(wave)); s.gl.u('Z', ...z);
    s.fitted = () => { const a = s.gl.w / s.gl.h, b = im.naturalWidth / im.naturalHeight; s.gl.u('Q', Math.min(1, a / b), Math.min(1, b / a)); };
    im.onload = () => { if (s.dead) return; s.gl.tex(im); s.go(); s.gl.cv.classList.add('on'); }; im.src = src; s.hit = (x, y) => { s.w = [x / s.gl.h, y / s.gl.h, 0]; }; return s;
  } catch (e) { if (e) console.warn("live", e.message || e); return null; }
}
