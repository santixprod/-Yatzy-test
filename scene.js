// Живые сцены: картинка-фон + «течение» нужных мест (WebGL: лава, сияние, вода, огонь) + частицы (2D). 30 кадров, на паузе — когда не видно.
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), TAU = 6.2832;
// сцена: g — режим течения (см. шейдер), y — граница (доля высоты), p — частицы [вид, сколько]
export const SCENES = {
  'fr-lux': { p: [['bokeh', 7, '#ff6a30'], ['embers', 12]] }, 'fr-sakura': { p: [['bigpetals', 9], ['bokeh', 5, '#ffd9a0']] }, 'fr-ocean': { p: [['bigbubbles', 7], ['bokeh', 5, '#6ff5e6']] }, // крупный план перед экраном
  'th-lux': { p: [['embers', 78], ['ash', 8], ['dust', 26, '#ff8a5a']] }, 'th-nebula': { p: [['stars', 70], ['dust', 18, '#ff9ae6'], ['comet', 2]] },
  'th-lv20': { p: [['dust', 34, '#ffcf8a'], ['embers', 14], ['steam', 4]] }, 'th-royal': { p: [['dust', 44, '#ffe5a0'], ['stars', 18]] },
  'th-cyber': { g: 'glint', p: [['dust', 26, '#5ff4ff']] }, 'th-midnight': { g: 'ripple', y: .71, p: [['stars', 50], ['comet', 2]] },
  'th-aurora': { g: 'aurora', p: [['stars', 34], ['frost', 16], ['comet', 2]] }, 'th-volcano': { g: 'lava', p: [['embers', 66], ['ash', 12]] },
  'th-sakura': { p: [['petals', 54], ['dust', 30, '#ffe0a0']] }, 'th-coffee': { p: [['steam', 5], ['dust', 14, '#fff0cf']] }, 'th-arctic': { g: 'ripple', y: .55, p: [['snow', 26], ['frost', 16]] },
  'th-retro': { p: [['stars', 26], ['comet', 1]] }, 'th-snow': { p: [['snow', 46], ['frost', 14]] }, 'th-dusk': { g: 'ripple', y: .49, p: [['birds', 5], ['dust', 10, '#ffd9a0']] },
  'th-ocean': { g: 'under', p: [['bubbles', 34], ['dust', 16, '#a8fff4']] }, 'th-xmas': { g: 'glint', p: [['snow', 40], ['dust', 16, '#ffd36b']] }, 'th-forest': { p: [['rays', 5, '255,240,190'], ['dust', 26, '#fff3c0']] },
  'th-lavender': { p: [['butter', 4], ['dust', 12, '#ffffff']] }, 'th-alp': { p: [['birds', 4], ['dust', 8, '#ffffff']] }, 'st-grid': { p: [['dust', 12, '#ffe6b0']] }, 'st-nynight': { g: 'glint', p: [['snow', 34]] },
  'th-desert': { p: [['dust', 16, '#fff2d0'], ['birds', 3]] }, 'th-rain': { g: 'glint', p: [['rain', 46, '190,215,240']] }, 'th-autumn': { p: [['leaves', 16], ['dust', 10, '#ffdf9a']] }, 'th-tropic': { p: [['birds', 4], ['dust', 10, '#ffffff']] },
  'th-magic': { g: 'glint', p: [['fly', 34], ['dust', 26, '#bff7ea']] }, 'th-castle': { p: [['stars', 20], ['dust', 30, '#ffe5a0'], ['comet', 2]] }, 'th-peach': { p: [['petals', 14]] }, 'th-mono': { p: [['birds', 4]] },
  'st-balloons': { p: [['birds', 4], ['dust', 10, '#ffe9c0']] }, 'st-lake': { p: [['birds', 3], ['dust', 10, '#ffffff']] }, 'st-library': { p: [['dust', 24, '#ffe3a8']] }, 'st-train': { p: [['snow', 24], ['stars', 14]] }, 'st-islands': { p: [['birds', 5], ['dust', 14, '#fff0c0']] }, 'st-phoenix': { g: 'glint', p: [['embers', 34]] },
  'st-waves': { p: [['birds', 3], ['bubbles', 8]] }, 'st-candy': { p: [['dust', 16, '#ffffff']] }, 'st-royal': { g: 'glint', p: [['dust', 20, '#ffe5a0']] }, 'st-sunset': { p: [['birds', 5]] }, 'st-mint': { g: 'glint', p: [['dust', 10, '#eaffea']] }, 'st-potato': { p: [['dust', 16, '#ffe0a0']] },
  'st-fireflies': { g: 'glint', p: [['fly', 26]] }, 'st-cup': { p: [['petals', 18], ['fly', 5]] }, 'st-dragon': { g: 'lava', p: [['embers', 34], ['storm', 1]] }, 'st-goldrush': { g: 'glint', p: [['dust', 26, '#ffe27a']] },
  'st-lv30': { g: 'glint', p: [['embers', 16], ['rays', 4, '255,214,130'], ['dust', 14, '#ffe08a']] }, 'st-gold': { g: 'glint', p: [['dust', 24, '#fff3b0']] }, 'st-galaxy': { p: [['stars', 40], ['comet', 2], ['ufo', 1]] },
  'st-matrix': { g: 'glint', p: [['code', 13]] }, 'st-robot': { g: 'glint', p: [['sparks', 22]] }, 'st-rainbow': { g: 'swirl', p: [['dust', 12, '#ffffff']] }, 'st-stars': { p: [['stars', 40], ['comet', 4]] },
  'st-diamond': { g: 'glint', p: [['dust', 22, '#ffffff']] }, 'st-ice': { g: 'glint', p: [['frost', 24]] }, 'st-flame': { g: 'fire', p: [['embers', 34]] }, 'st-neon': { g: 'neon', y: .62, p: [['rain', 36, '190,210,255']] },
  'st-hearts': { g: 'glint', p: [['fly', 8], ['embers', 12], ['stars', 12]] }, 'st-sunrise': { two: 'st-sunrise2', p: [['birds', 4]] }, 'st-aurora': { g: 'aurora', p: [['stars', 26], ['comet', 1]] }, 'st-lava': { g: 'lava', p: [['embers', 24]] },
  'st-szwinter': { p: [['snow', 34]] }, 'st-szgarden': { p: [['butter', 5], ['dust', 14, '#fff6c0']] },
};
/* ---------- течение ---------- */
const FS = `precision highp float;varying vec2 v;uniform sampler2D t,D;uniform float T,Y,Q,X;uniform vec2 S,Z,P;uniform vec4 W;uniform int M;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
vec3 C(vec2 p){return texture2D(t,clamp(p,.002,.998)*S+Z).rgb;}
float dp(vec2 p){return texture2D(D,clamp(p,.002,.998)*S+Z).r-.35;}
// глубина: ближнее сдвигается сильнее дальнего (P — взгляд, X — наезд камеры), W — волна от касания (x,y,возраст,пропорция)
vec2 wp(vec2 p){if(W.z<2.){vec2 r=(p-W.xy)*vec2(1.,W.w);float d=length(r)+.0001,k=(d-W.z*.62)*13.;p+=r/d*.016*exp(-k*k)*exp(-W.z*2.);}
 if(Q<.5)return p;p=.5+(p-.5)*.95;vec2 q=p;for(int i=0;i<6;i++){q=p-(P+(p-vec2(.5,.42))*X)*dp(q);}return q;}
// две фазы сдвига по полю течения: картинка «течёт», но не уезжает
vec3 fl(vec2 p,vec2 d,float s){float a=fract(T*s),b=fract(T*s+.5);return mix(C(p-d*(a-.5)),C(p-d*(b-.5)),abs(1.-2.*a));}
void main(){vec2 p=wp(v);vec3 c=C(p),c0=c;float a=1.;float l=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
 if(M==1){float m=smoothstep(.12,.45,c.r-c.b)*smoothstep(.35,.75,c.r);vec2 d=(vec2(fb(p*5.),fb(p*5.+9.))-.5)*.09+vec2(0.,.022);vec3 q=fl(p,d,.16);float k=fb(p*7.+vec2(T*.12,-T*.2));c=q*(.78+.75*k);a=m;}
 else if(M==2){float g=smoothstep(.03,.22,max(c.g-c.r,c.b*.7+c.r*.3-c.g*.9))*smoothstep(.10,.3,l)*smoothstep(.62,.38,p.y);float w=fb(vec2(p.x*3.+T*.05,T*.08))-.5;vec2 o=vec2(w*.09+(n(vec2(p.x*9.-T*.22,T*.1))-.5)*.03,(n(vec2(p.x*7.+T*.15,2.))-.5)*.06);c=C(p+o);float r=n(vec2(p.x*26.+T*.5,T*.25))*.6+n(vec2(p.x*9.-T*.3,3.))*.6;c*=.62+.85*r;a=g;}
 else if(M==3){float k=smoothstep(Y,Y+.03,p.y);float s=(p.y-Y);vec2 o=vec2(sin(s*220./(1.+s*5.)-T*1.8+n(p*14.)*4.)*.0035*(1.+s*4.),0.);c=C(p+o)*(1.+.10*sin(s*160./(1.+s*4.)-T*2.2+n(vec2(p.x*24.,p.y*9.))*6.));a=k;}
 else if(M==4){vec2 o=vec2(sin(p.y*16.+T*.9)+sin(p.y*29.-T*.6),cos(p.x*15.+T*.7))*.0028;c=C(p+o);vec2 u=p*vec2(7.,10.)+vec2(T*.12,T*.08);float q=abs(n(u+n(u*1.7-T*.2)*1.4)-.5)*2.;q=pow(1.-q,7.);c+=vec3(.35,.8,.8)*q*.34*smoothstep(.1,.6,p.y)*(.25+l);a=1.;}
 else if(M==5){vec2 d=(vec2(fb(p*3.+4.),fb(p*3.+13.))-.5)*.12;c=fl(p,d,.05);a=smoothstep(.10,.3,l);}
 else if(M==6){vec2 o=vec2((fb(vec2(p.x*7.,p.y*5.+T*1.1))-.5)*.07,(fb(vec2(p.x*5.+3.,p.y*4.+T*1.3))-.5)*.10);c=C(p+o*smoothstep(1.,.75,p.y));c*=.8+.5*n(vec2(p.x*4.,p.y*4.+T*1.6));a=1.;}
 else if(M==7){float s=smoothstep(.55,.95,l);float k=n(p*vec2(38.,34.)+vec2(T*.9,-T*.7))*n(p*21.-T*.5);c=c*(1.+1.5*smoothstep(.25,.6,k));a=s*.9;}
 else if(M==8){float s=smoothstep(.45,.85,l)*smoothstep(.15,.4,l-mn);float z=floor(p.x*5.)+floor(p.y*4.)*7.;float f=step(.965,h(vec2(z,floor(T*9.))))*step(.6,h(vec2(z,3.)));vec3 q=c*(1.+.22*sin(T*3.+z*2.))*(1.-.7*f);float k=smoothstep(Y,Y+.05,p.y);vec2 o=vec2(sin(p.y*190.-T*2.4+n(p*18.)*5.)*.004,0.);c=mix(q,C(p+o)*(1.+.14*sin(T*3.+z)),k);a=max(s,k);}
 if(Q>.5){c=mix(c0,c,a);a=1.;}
 gl_FragColor=vec4(c*a,a);}`;
const MODE = { lava: 1, aurora: 2, ripple: 3, under: 4, swirl: 5, fire: 6, glint: 7, neon: 8 };
function flow(cv, img, mode, y, dep) {
  const g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' }); if (!g) return null;
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, P = g.createProgram();
  g.attachShader(P, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}')); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P);
  if (!g.getProgramParameter(P, g.LINK_STATUS)) return null; g.useProgram(P);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(P, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(P, 'a'), 2, g.FLOAT, false, 0, 0);
  const tex = (u, im) => { g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); }; tex(0, img); if (dep) tex(1, dep);
  const U = k => g.getUniformLocation(P, k); g.uniform1i(U('M'), MODE[mode] || 0); g.uniform1i(U('t'), 0); g.uniform1i(U('D'), dep ? 1 : 0); g.uniform1f(U('Q'), dep ? 1 : 0); g.uniform4f(U('W'), 0, 0, 9, 1); const uP = U('P'), uX = U('X'), uW = U('W'); const uT = U('T'), uS = U('S'), uZ = U('Z'), uY = U('Y');
  return { cam(x, y, z, w) { g.uniform2f(uP, x, y); g.uniform1f(uX, z); g.uniform4f(uW, w[0], w[1], w[2], w[3]); }, size(w, h, s, z) { g.viewport(0, 0, w, h); g.uniform2f(uS, s[0], s[1]); g.uniform2f(uZ, z[0], z[1]); g.uniform1f(uY, ((y || .5) - z[1]) / s[1]); }, draw(t) { g.uniform1f(uT, t); g.drawArrays(g.TRIANGLES, 0, 3); }, end() { const e = g.getExtension('WEBGL_lose_context'); e && e.loseContext(); } };
}
/* ---------- частицы ---------- */
const spr = {}; // заготовки, чтобы не строить градиенты на каждом кадре
function sprite(k, s, f) { if (spr[k]) return spr[k]; const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); x.translate(s / 2, s / 2); f(x, s / 2); return (spr[k] = c); }
const glow = col => sprite('g' + col, 48, (x, r) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.18, col); g.addColorStop(.45, col + '66'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); });
const star = col => sprite('s' + col, 48, (x, r) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.25, col); g.addColorStop(1, col + '00'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = i % 2 ? r * .1 : r; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.fill(); });
const petal = i => sprite('p' + i, 40, (x, r) => { const g = x.createLinearGradient(0, -r, 0, r); g.addColorStop(0, ['#fff0f6', '#ffd9e8', '#ffc4db'][i]); g.addColorStop(1, ['#ff9ec4', '#ff86b4', '#f56fa5'][i]); x.fillStyle = g; x.beginPath(); x.moveTo(0, r * .9); x.bezierCurveTo(r * .95, r * .3, r * .7, -r * .8, r * .12, -r * .82); x.lineTo(0, -r * .6); x.lineTo(-r * .12, -r * .82); x.bezierCurveTo(-r * .7, -r * .8, -r * .95, r * .3, 0, r * .9); x.fill(); });
const flake = i => sprite('f' + i, 40, (x, r) => { if (i) { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); return; } x.strokeStyle = '#fff'; x.lineWidth = 2.4; x.lineCap = 'round'; for (let k = 0; k < 6; k++) { x.rotate(TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r * .85); x.moveTo(0, -r * .5); x.lineTo(r * .25, -r * .74); x.moveTo(0, -r * .5); x.lineTo(-r * .25, -r * .74); x.stroke(); } });
const bub = () => sprite('b', 40, (x, r) => { const g = x.createRadialGradient(-r * .2, -r * .25, r * .2, 0, 0, r * .92); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(.8, 'rgba(190,245,255,.22)'); g.addColorStop(1, 'rgba(230,255,255,.8)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * .9, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(-r * .35, -r * .4, r * .18, r * .1, -.7, 0, TAU); x.fill(); });
const fog = c => sprite('fog' + c, 96, (x, r) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${c},.34)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); });
const beam = c => sprite('beam' + c, 128, (x, r) => { for (let i = 0; i < 128; i++) { const u = i / 127, half = .22 + .78 * u, g = x.createLinearGradient(-r * half, 0, r * half, 0), a = .13 * Math.min(1, u * 6) * Math.pow(1 - u, 1.4); for (const [p, v] of [[0, 0], [.2, .12], [.35, .5], [.5, 1], [.65, .5], [.8, .12], [1, 0]]) g.addColorStop(p, `rgba(${c},${(a * v).toFixed(4)})`); x.fillStyle = g; x.fillRect(-r, i - r, r * 2, 1); } });
const ufo = () => sprite('ufo', 160, (x, r) => { let g = x.createLinearGradient(0, r * .1, 0, r); g.addColorStop(0, 'rgba(150,255,220,.55)'); g.addColorStop(1, 'rgba(150,255,220,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-r * .2, r * .1); x.lineTo(r * .2, r * .1); x.lineTo(r * .55, r); x.lineTo(-r * .55, r); x.fill(); g = x.createRadialGradient(-r * .08, -r * .3, 1, 0, -r * .15, r * .36); g.addColorStop(0, '#f2ffff'); g.addColorStop(.6, '#7fd8ff'); g.addColorStop(1, '#2a6fae'); x.fillStyle = g; x.beginPath(); x.ellipse(0, -r * .1, r * .32, r * .3, 0, Math.PI, TAU); x.fill(); x.fillStyle = '#4bd66a'; x.beginPath(); x.ellipse(0, -r * .2, r * .09, r * .12, 0, 0, TAU); x.fill(); x.fillStyle = '#08240f'; x.beginPath(); x.ellipse(-r * .035, -r * .21, r * .022, r * .035, .3, 0, TAU); x.ellipse(r * .035, -r * .21, r * .022, r * .035, -.3, 0, TAU); x.fill(); g = x.createLinearGradient(0, -r * .18, 0, r * .16); g.addColorStop(0, '#f4f7ff'); g.addColorStop(.5, '#8f9bb5'); g.addColorStop(1, '#343c55'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, r * .8, r * .16, 0, 0, TAU); x.fill(); ['#ff5a7a', '#ffd34d', '#5affc0', '#6ab8ff', '#ff5a7a'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc((i - 2) * r * .29, r * (.07 - Math.abs(i - 2) * .02), r * .042, 0, TAU); x.fill(); }); });
// каждый вид: [как появляется, как рисуется(x — холст, o — частица, d — секунды, W, H, t)]
const PT = {
  snow: [(o, W, H) => { o.x = R(W); o.y = R(-H, H); o.s = R(4, 13); o.v = R(18, 46) * (o.s / 9); o.i = o.s > 9 && R() < .4 ? 0 : 1; }, (x, o, d, W, H, t) => { o.y += o.v * d; if (o.y > H + 12) { o.y = -12; o.x = R(W); } const X = o.x + Math.sin(t * .8 + o.k) * 14; x.globalAlpha = .9; if (o.i) x.drawImage(flake(1), X - o.s / 2, o.y - o.s / 2, o.s, o.s); else rot(x, flake(0), X, o.y, o.s * 1.4, t * .6 + o.k); }],
  frost: [(o, W, H) => { o.x = R(W); o.y = R(H * .8); o.s = R(6, 15); }, (x, o, d, W, H, t) => { const a = Math.sin(t * 1.3 + o.k); if (a < 0) { o.m = 1; return; } if (o.m) { o.m = 0; o.x = R(W); o.y = R(H * .8); } x.globalAlpha = a; x.drawImage(star('#bfeaff'), o.x - o.s / 2, o.y - o.s / 2, o.s, o.s); }],
  petals: [(o, W, H) => { o.x = R(-W * .2, W); o.y = R(-H * .3, H); o.s = R(8, 16); o.v = R(22, 42); o.i = o.k * 7 % 3 | 0; }, (x, o, d, W, H, t) => { o.y += o.v * d; o.x += (o.v * .55 + Math.sin(t + o.k) * 16) * d; if (o.y > H + 16) { o.y = -16; o.x = R(-W * .3, W); } x.globalAlpha = .95; x.save(); x.translate(o.x, o.y); x.rotate(t * .9 + o.k); x.scale(1, .35 + .65 * Math.abs(Math.cos(t * 1.6 + o.k * 2))); x.drawImage(petal(o.i), -o.s / 2, -o.s / 2, o.s, o.s); x.restore(); }],
  embers: [(o, W, H) => { o.x = R(W); o.y = R(H); o.s = R(4, 11); o.v = R(26, 78); o.h = R(.45, 1); }, (x, o, d, W, H, t) => { o.y -= o.v * d; const e = 1 - o.y / H; if (e > o.h) { o.y = H + 8; o.x = R(W); } x.globalAlpha = Math.max(0, Math.min(1, (o.h - e) * 3)) * (.6 + .4 * Math.sin(t * 9 + o.k)); x.drawImage(glow('#ff7a1c'), o.x + Math.sin(t * 1.7 + o.k) * 16 - o.s / 2, o.y - o.s / 2, o.s, o.s); }],
  sparks: [(o, W, H) => { o.l = R(2.5); o.b = o.k * 10 | 0; }, (x, o, d, W, H, t) => { o.l -= d; if (o.l < 0) { const g = Math.floor(t / 1.4 + (o.b % 2)) % 2; o.x = W * (g ? .14 : .86); o.y = H * .5; o.vx = R(-70, 70); o.vy = R(-90, -10); o.l = R(.4, 1.1) + (o.b % 3) * .5; o.on = 1; } if (!o.on) return; o.vy += 210 * d; o.x += o.vx * d; o.y += o.vy * d; x.globalAlpha = Math.min(1, o.l * 2); x.strokeStyle = o.b % 3 ? '#ffd98a' : '#9fe4ff'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(o.x - o.vx * .05, o.y - o.vy * .05); x.stroke(); }],
  ash: [(o, W, H) => { o.x = R(W); o.y = R(H); o.s = R(30, 80); o.v = R(6, 14); }, (x, o, d, W, H) => { o.y -= o.v * d; if (o.y < -40) { o.y = H * .5; o.x = R(W); } x.globalAlpha = .35; x.drawImage(fog('60,40,36'), o.x - o.s, o.y - o.s, o.s * 2, o.s * 2); }],
  stars: [(o, W, H) => { o.x = R(W); o.y = R(H * .45); o.s = R(3, 10); o.v = R(.6, 2); }, (x, o, d, W, H, t) => { x.globalAlpha = Math.pow(.5 + .5 * Math.sin(t * o.v + o.k), 2); x.drawImage(star('#cfe2ff'), o.x - o.s / 2, o.y - o.s / 2, o.s, o.s); }],
  comet: [(o) => { o.w = R(.5, 5); o.l = 0; }, (x, o, d, W, H) => { if (o.w > 0) { o.w -= d; if (o.w <= 0) { o.l = 1; o.x = R(W * .25, W * 1.15); o.y = R(-20, H * .16); o.z = R(.7, 1.5); } return; } o.l -= d * .62; if (o.l <= 0) { o.w = R(1.5, 7); return; } const s = Math.max(W, 380) * .62 * o.z; o.x -= s * d; o.y += s * .46 * d; const L = 120 * o.z, a = Math.min(1, o.l * 2.4, (1 - o.l) * 8); x.save(); x.translate(o.x, o.y); x.rotate(-.43); const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, `rgba(255,255,255,${.95 * a})`); g.addColorStop(.3, `rgba(170,210,255,${.5 * a})`); g.addColorStop(1, 'rgba(130,160,255,0)'); x.globalAlpha = 1; x.fillStyle = g; x.beginPath(); x.moveTo(0, -1.9 * o.z); x.lineTo(L, 0); x.lineTo(0, 1.9 * o.z); x.fill(); x.globalAlpha = a; x.drawImage(glow('#bcd8ff'), -11, -11, 22, 22); x.restore(); }],
  dust: [(o, W, H) => { o.x = R(W); o.y = R(H * .75); o.s = R(5, 15); o.v = R(.7, 1.8); }, (x, o, d, W, H, t) => { o.y -= 5 * d; const a = Math.sin(t * o.v + o.k); if (a < 0) { if (!o.m) { o.m = 1; o.x = R(W); o.y = R(H * .8); } return; } o.m = 0; x.globalAlpha = a * .9; x.drawImage(star(o.c), o.x - o.s / 2, o.y - o.s / 2, o.s, o.s); }],
  fly: [(o, W, H) => { o.x = R(W); o.y = R(H * .15, H); o.s = R(12, 26); o.a = R(TAU); }, (x, o, d, W, H, t) => { o.a += R(-2, 2) * d; o.x += Math.cos(o.a) * 13 * d; o.y += Math.sin(o.a) * 10 * d; if (o.x < -9) o.x = W + 8; if (o.x > W + 9) o.x = -8; if (o.y < 0 || o.y > H) o.a = -o.a; x.globalAlpha = Math.pow(.5 + .5 * Math.sin(t * 1.5 + o.k * 2), 1.5); x.drawImage(glow('#d8ff5a'), o.x - o.s / 2, o.y - o.s / 2, o.s, o.s); }],
  bubbles: [(o, W, H) => { o.x = R(W); o.y = R(H); o.s = R(5, 17); o.v = R(24, 60); }, (x, o, d, W, H, t) => { o.y -= o.v * d; if (o.y < -14) { o.y = H * R(.6, 1); o.x = R(W); } x.globalAlpha = .85; x.drawImage(bub(), o.x + Math.sin(t * 2 + o.k) * 5 - o.s / 2, o.y - o.s / 2, o.s, o.s); }],
  fish: [(o, W, H) => { o.n = o.k * 9 | 0; o.v = R(18, 26); }, (x, o, d, W, H, t) => { const L = W + 160, X = (t * 24 + 60) % L - 80 + (o.n % 4) * 17 + Math.sin(t * 2 + o.k) * 3, Y = H * .17 + (o.n * 13 % 40) + Math.sin(t * .7 + o.k) * 6; x.globalAlpha = .8; x.fillStyle = '#ffd36b'; const w = Math.sin(t * 9 + o.k) * 2.2; x.beginPath(); x.ellipse(X, Y, 7, 3.3, 0, 0, TAU); x.moveTo(X - 5, Y); x.lineTo(X - 12, Y - 4 + w); x.lineTo(X - 12, Y + 4 + w); x.fill(); }],
  rain: [(o, W, H) => { o.x = R(W * 1.2); o.y = R(H); o.v = R(520, 820); }, (x, o, d, W, H) => { o.y += o.v * d; o.x -= o.v * .12 * d; if (o.y > H) { o.y = -30; o.x = R(W * 1.2); } x.globalAlpha = .34; x.strokeStyle = `rgb(${o.c})`; x.lineWidth = 1; x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(o.x + 2.6, o.y - 21); x.stroke(); }],
  cars: [(o, W, H) => { o.x = R(W); o.y = H * R(.1, .3); o.v = R(30, 70) * (o.k % 2 < 1 ? 1 : -1); }, (x, o, d, W) => { o.x += o.v * d; if (o.x > W + 20) o.x = -20; if (o.x < -20) o.x = W + 20; x.globalAlpha = .9; const s = o.v > 0 ? 1 : -1; x.fillStyle = 'rgba(10,10,24,.9)'; x.beginPath(); x.ellipse(o.x, o.y, 8, 2.4, 0, 0, TAU); x.fill(); x.drawImage(glow('#ffffff'), o.x + s * 7 - 5, o.y - 5, 10, 10); x.drawImage(glow('#ff2d55'), o.x - s * 8 - 5, o.y - 5, 10, 10); }],
  rays: [(o, W) => { o.x = R(W); o.w = R(.5, .95); }, (x, o, d, W, H, t) => { // мягкий луч: края растворяются, жёстких полос нет
    const L = H * .66, w = L * .34 * o.w; x.save(); x.globalAlpha = .55 + .45 * Math.sin(t * .4 + o.k); x.translate(W * .5 + (o.x - W * .5) * .7, -H * .06); x.rotate((o.x / W - .5) * -1 + Math.sin(t * .13 + o.k) * .06); x.drawImage(beam(o.c), -w / 2, 0, w, L); x.restore(); }],
  steam: [(o, W, H) => { o.l = R(1); }, (x, o, d, W, H, t) => { o.l += d * .16; if (o.l > 1) o.l = 0; const s = 26 + o.l * 70; x.globalAlpha = Math.sin(o.l * 3.14) * .8; x.drawImage(fog('255,250,240'), W * .5 + Math.sin(o.l * 5 + o.k) * 20 - s, H * .42 - o.l * H * .22 - s, s * 2, s * 2); }],
  birds: [(o, W, H) => { o.x = R(W); o.y = H * R(.1, .26); o.v = R(9, 16); o.s = R(4, 7); }, (x, o, d, W, H, t) => { o.x += o.v * d; if (o.x > W + 20) o.x = -20; const f = Math.sin(t * 5 + o.k) * o.s * .6; x.globalAlpha = .7; x.strokeStyle = '#1a1020'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(o.x - o.s, o.y - f); x.quadraticCurveTo(o.x - o.s * .4, o.y - o.s * .3, o.x, o.y); x.quadraticCurveTo(o.x + o.s * .4, o.y - o.s * .3, o.x + o.s, o.y - f); x.stroke(); }],
  leaves: [(o, W, H) => { o.x = R(-W * .2, W); o.y = R(-H * .3, H); o.s = R(9, 17); o.v = R(24, 44); o.c = ['#e8892f', '#d9582a', '#f2b23e', '#a8431f'][o.k * 7 % 4 | 0]; }, (x, o, d, W, H, t) => { o.y += o.v * d; o.x += (o.v * .4 + Math.sin(t * .8 + o.k) * 22) * d; if (o.y > H + 18) { o.y = -18; o.x = R(-W * .3, W); } const s = o.s / 2; x.globalAlpha = .92; x.save(); x.translate(o.x, o.y); x.rotate(Math.sin(t * .7 + o.k) * 1.2 + o.k); x.scale(1, .3 + .7 * Math.abs(Math.cos(t * 1.1 + o.k * 2))); x.fillStyle = o.c; x.beginPath(); x.moveTo(0, -s); x.quadraticCurveTo(s * .95, -s * .3, 0, s); x.quadraticCurveTo(-s * .95, -s * .3, 0, -s); x.fill(); x.strokeStyle = 'rgba(60,20,5,.45)'; x.lineWidth = .8; x.beginPath(); x.moveTo(0, -s * .7); x.lineTo(0, s * 1.35); x.stroke(); x.restore(); }],
  butter: [(o, W, H) => { o.x = R(W); o.y = R(H * .3, H * .9); o.a = R(TAU); o.c = ['#ff8a3c', '#6ab8ff', '#ffe14d', '#ff6fae'][o.k * 7 % 4 | 0]; }, (x, o, d, W, H, t) => { o.a += Math.sin(t + o.k) * d; o.x += Math.cos(o.a) * 20 * d; o.y += Math.sin(o.a) * 9 * d + Math.sin(t * 5 + o.k) * .4; if (o.x < -10) o.x = W + 9; if (o.x > W + 10) o.x = -9; if (o.y < H * .2 || o.y > H) o.a = -o.a; const w = .25 + .75 * Math.abs(Math.sin(t * 7 + o.k)); x.globalAlpha = 1; x.save(); x.translate(o.x, o.y); x.rotate(.3); x.fillStyle = o.c; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 4 * w, -2.4, 4.4 * w, 4.6, s * .5, 0, TAU); x.ellipse(s * 3 * w, 3.2, 3.2 * w, 3.4, -s * .4, 0, TAU); x.fill(); } x.fillStyle = '#2a1a10'; x.fillRect(-.7, -4, 1.4, 8.5); x.restore(); }],
  code: [(o, W, H) => { o.x = R(W); o.y = R(-H, H); o.v = R(40, 100); }, (x, o, d, W, H, t) => { o.y += o.v * d; if (o.y > H + 90) { o.y = -10; o.x = R(W); } x.font = '700 11px monospace'; for (let i = 0; i < 8; i++) { x.globalAlpha = (1 - i / 8) * .8; x.fillStyle = i ? '#35ff6a' : '#e6ffe9'; x.fillText('ｱｳｴｶｷｹｺｻｼｽｾﾀﾂﾃﾅﾈ01'[(o.k * 99 + i * 7 + (t * 3 | 0)) % 18 | 0], o.x, o.y - i * 12); } }],
  storm: [(o) => { o.w = 2; }, (x, o, d, W, H, t) => { o.w -= d; if (o.w < 0) { o.w = R(2.5, 6); o.b = null; } if (o.w > .32) return; if (!o.b) { o.b = [[W * R(.08, .45), 0]]; for (let y = 0; y < H * .5;) { y += R(9, 20); o.b.push([o.b[o.b.length - 1][0] + R(-13, 13), y]); } } const a = Math.abs(Math.sin(o.w * 26)); x.globalAlpha = a * .22; x.fillStyle = '#ffd0c0'; x.fillRect(0, 0, W, H); x.globalAlpha = a; x.strokeStyle = '#fff4ee'; x.lineWidth = 1.8; x.shadowColor = '#ff8a6a'; x.shadowBlur = 9; x.beginPath(); o.b.forEach(q => x.lineTo(q[0], q[1])); x.stroke(); x.shadowBlur = 0; }],
  ufo: [(o) => { o.q = R(9); }, (x, o, d, W, H, t) => { const s = (t + o.q) % 15 / 11; if (s > 1) return; const X = -70 + s * (W + 140), Y = H * .2 + Math.sin(s * 9) * H * .06, S = 62; x.globalAlpha = 1; x.save(); x.translate(X, Y); x.rotate(Math.sin(s * 9 + 1) * .16); x.drawImage(ufo(), -S / 2, -S / 2, S, S); x.restore(); }],
};
// крупный план: те же частицы ближе к глазу и мягкие пятна света
const big = (k, m, v) => [(o, W, H) => { PT[k][0](o, W, H); o.s *= m; o.v *= v; }, (x, o, d, W, H, t) => PT[k][1](x, o, d, W, H, t)]; PT.bigpetals = big('petals', 1.9, 1.7); PT.bigbubbles = big('bubbles', 1.8, 1.6);
PT.bokeh = [(o, W, H) => { o.x = R(W); o.y = R(H); o.s = R(26, 64); o.v = R(8, 22); }, (x, o, d, W, H, t) => { o.y -= o.v * d; if (o.y < -70) { o.y = H + 60; o.x = R(W); } x.globalAlpha = .13 + .1 * Math.sin(t * .9 + o.k); x.drawImage(fog(rgb(o.c)), o.x + Math.sin(t * .4 + o.k) * 22 - o.s, o.y - o.s, o.s * 2, o.s * 2); }];
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join();
const rot = (x, im, X, Y, s, a) => { x.save(); x.translate(X, Y); x.rotate(a); x.drawImage(im, -s / 2, -s / 2, s, s); x.restore(); };
/* ---------- осадок: снег ложится шапкой, лепестки и листья остаются лежать на верхней кромке панелей ---------- */
const STEP = 5;
class Cap {
  constructor(el) { this.el = el; this.h = []; this.it = []; this.cv = document.createElement('canvas'); this.cv.className = 'cap'; this.cv.setAttribute('aria-hidden', 'true'); }
  rect() { const r = this.r = this.el.getBoundingClientRect(); if (!this.rad) this.rad = Math.min(r.height / 2, parseFloat(getComputedStyle(this.el).borderTopLeftRadius) || 0); return r; }
  edge(x) { const w = this.r.width, q = this.rad, d = Math.min(x, w - x); return d >= q ? 0 : q - Math.sqrt(Math.max(0, q * q - (q - d) * (q - d))); } // насколько кромка опущена у скругления
  add(k, x, o) {
    if (k === 'snow') { const i = x / STEP | 0; for (let j = -3; j <= 3; j++) if (i + j >= 0) this.h[i + j] = Math.min(6.5, (this.h[i + j] || 0) + o.s * .13 * (4 - Math.abs(j)) / 2); }
    else { if (this.it.length > 4) this.it.shift(); this.it.push({ k, x, i: o.i, c: o.c, s: o.s, a: R(-.5, .5), t: 0 }); } this.dirty = 1;
  }
  draw() {
    if (!this.dirty || !this.r || !this.r.width) return; this.dirty = 0; if (this.cv.parentNode !== this.el) this.el.append(this.cv); const w = this.r.width, H = 40, up = 14, D = 2; if (this.cv.width !== (w * D | 0)) { this.cv.width = w * D; this.cv.height = H * D; this.cv.style.height = H + 'px'; }
    const x = this.cv.getContext('2d'); x.setTransform(D, 0, 0, D, 0, up * D); x.clearRect(0, -up, w, H);
    if (this.h.length) { const n = Math.ceil(w / STEP), y = i => { const X = Math.min(w, i * STEP), k = Math.min(1, Math.min(X, w - X) / 16); return [X, this.edge(X) - (this.h[i] || 0) * k]; };
      x.beginPath(); x.moveTo(...y(0)); for (let i = 1; i <= n; i++) { const a = y(i - 1), b = y(i); x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } for (let i = n; i >= 0; i--) { const X = Math.min(w, i * STEP); x.lineTo(X, this.edge(X) + Math.min(2.2, (this.h[i] || 0) * .5)); }
      const g = x.createLinearGradient(0, -7, 0, 4); g.addColorStop(0, '#fff'); g.addColorStop(1, '#cfe2f7'); x.fillStyle = g; x.fill(); }
    for (const o of this.it) { x.save(); x.translate(o.x, this.edge(o.x) - 1); x.rotate(o.a); if (o.k === 'petals') { x.scale(1, .55); x.drawImage(petal(o.i), -o.s / 2, -o.s / 2, o.s, o.s); } else { const s = o.s / 2; x.scale(1.1, .6); x.fillStyle = o.c; x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s, s, 0); x.quadraticCurveTo(0, s, -s, 0); x.fill(); } x.restore(); }
  }
  end() { this.cv.remove(); }
}
const LAND = { petals: 'petals', leaves: 'leaves' };
/* ---------- взгляд: наклон телефона (где разрешён без вопроса), мышь, прокрутка ---------- */
const eye = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('deviceorientation', e => { if (e.gamma == null) return; eye.tx = Math.max(-1, Math.min(1, e.gamma / 28)); eye.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 34)); }, { passive: true });
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; eye.tx = e.clientX / innerWidth * 2 - 1; eye.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
/* ---------- сцена ---------- */
// Защита слабых телефонов: много кадров длиннее 40 мс две проверки подряд — фон проще. 0 — всё, 1 — ниже чёткость и частота, 2 — без «течения» и меньше частиц, 3 — просто картинка.
// Режим энергосбережения iPhone (ровные 30 кадров, по 33 мс) просадкой не считается.
// уровень помним неделю: слабый телефон не тормозит заново при каждом запуске
function saved() { try { const [l, t] = (localStorage.scnLvl2 || '').split('|'); return t && Date.now() - t < 6048e5 ? Math.min(3, +l || 0) : 0; } catch (e) { return 0; } }
const live = new Set(); let raf = 0, last = 0, lvl = saved(), pr = 0, nF = 0, nS = 0, t0 = 0, bad = 0;
export const sceneLevel = () => lvl;
function guard(n) {
  const g = n - pr; pr = n; if (g > 400 || !t0) { t0 = n; nF = nS = 0; return; } nF++; if (g > 40) nS++;
  if (n - t0 < 1600) return; const slow = nS > nF * .25, worse = nF < (n - t0) / 1000 * 18; // совсем тяжело (< 18 кадров/с) — упрощаем сразу и на два шага
  t0 = n; nF = nS = 0; bad = slow ? bad + 1 : 0; if (lvl > 2 || bad < (worse ? 1 : 2)) return;
  bad = 0; lvl = Math.min(3, lvl + (worse ? 2 : 1)); try { localStorage.scnLvl2 = lvl + '|' + Date.now(); } catch (e) { } live.forEach(s => s.ease());
}
function tick(n) {
  raf = 0; if (!live.size) return; raf = requestAnimationFrame(tick); const off = document.hidden || document.documentElement.classList.contains('rxon'); if (off) { t0 = 0; return; } guard(n); if (n - last < (lvl ? 48 : 30)) return; const d = Math.min(.08, (n - last) / 1000); last = n;
  live.forEach(s => s.frame(d));
}
export class Scene {
  // host — куда положить слои; id — ключ SCENES; url(f) — адрес картинки; busy() — «сейчас не до фона»
  constructor(host, id, url, { busy, calmer, tier, dep, land, fly } = {}) {
    this.id = id; this.busy = busy; this.c = SCENES[id] || {}; if (id.startsWith('th-')) this.c = { p: this.c.p }; // у тем подложка спокойная: без течения и второй картинки
    this.t = R(40); this.vis = true;
    const el = this.el = document.createElement('div'); el.className = 'scn'; el.setAttribute('aria-hidden', 'true');
    const im = this.im = new Image(); im.alt = ''; im.decoding = 'async'; im.onload = () => { if (this.dead) return; el.classList.add('on'); this.size(); this.start(); }; im.src = url(id); el.append(im);
    if (this.c.two) { const b = this.b2 = new Image(); b.alt = ''; b.src = url(this.c.two); b.className = 'two'; el.append(b); }
    host.prepend(el); if (calm()) return;
    this.lnd = land; this.deep = !!dep; this.w = [.5, .5, 9, 1]; this.z = fly ? 1 : 0; this.tier = tier;
    if (dep) { const d = this.di = new Image(); d.decoding = 'async'; d.onload = () => { this.dok = 1; if (this.gl && !this.dead) { this.gl = null; } this.size(); }; d.src = dep; this.poke = e => this.touch(e); addEventListener('pointerdown', this.poke, { passive: true }); }
    if (this.c.g || dep) { this.gc = document.createElement('canvas'); el.append(this.gc); }
    this.cv = document.createElement('canvas'); el.append(this.cv); this.x = this.cv.getContext('2d'); const q = calmer || 1;
    this.P = []; (this.c.p || []).forEach(([k, n, c]) => { for (let i = 0; i < Math.max(1, Math.round(n * q)); i++) this.P.push({ f: PT[k], n: LAND[k], k: R(6.28), c }); });
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(el);
    this.io = new IntersectionObserver(e => { this.vis = e[e.length - 1].isIntersecting; }); this.io.observe(el);
  }
  size() {
    if (!this.cv) return; const W = this.el.clientWidth, H = this.el.clientHeight; if (!W || !H) return; const D = Math.min(lvl ? 1 : 1.5, devicePixelRatio || 1), fresh = !this.W || Math.abs(W - this.W) > 60 || Math.abs(H - this.H) > 160;
    this.W = W; this.H = H; this.cv.width = W * D; this.cv.height = H * D; this.D = D; if (fresh) this.P.forEach(o => { delete o.g; delete o.r; o.f[0](o, W, H); });
    const iw = this.im.naturalWidth, ih = this.im.naturalHeight; if (!this.gc || !iw || this.deep && !this.dok) return; if (!this.gl) { try { this.gl = flow(this.gc, this.im, this.c.g, this.c.y, this.deep ? this.di : null); } catch (e) { } if (!this.gl) { this.gc.remove(); this.gc = null; return; } }
    const k = Math.max(W / iw, H / ih), s = [W / (iw * k), H / (ih * k)], py = parseFloat(getComputedStyle(this.im).objectPosition.split(' ')[1]) / 100 || 0, q = this.deep ? Math.min(lvl ? 1 : 1.6, devicePixelRatio || 1) : lvl ? .5 : .85; const gw = W * q | 0, gh = H * q | 0; if (this.gc.width !== gw) this.gc.width = gw; if (this.gc.height !== gh) this.gc.height = gh; this.gl.size(gw, gh, s, [(1 - s[0]) / 2, (1 - s[1]) * py]); this.w[3] = H / W; this.gl.draw(this.t % 600); // после смены размера холст пуст — сразу рисуем, иначе мелькает чёрное
  }
  ease() { // упростить на ходу
    if (!this.cv) return; if (lvl > 1 && this.gc) { if (this.gl) this.gl.end(); this.gl = null; this.gc.remove(); this.gc = null; }
    if (lvl > 1) this.P = this.P.filter((o, i) => i % 2 === 0); if (lvl > 2) { live.delete(this); this.cv.remove(); this.cv = null; return; } this.size();
  }
  start() { if (!this.cv) return; if (lvl) this.ease(); if (!this.cv) return; live.add(this); if (!raf) raf = requestAnimationFrame(tick); }
  touch(e) { // касание пустого места: волна по картинке, порыв для частиц. Кнопки и панели не трогаем
    if (!this.vis || !this.W || e.target.closest('button,input,a,label,select,textarea,.card,[role=button],.plvh,.pst,.pwin')) return; const r = this.el.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; if (X < 0 || Y < 0 || X > this.W || Y > this.H) return; if (this.lnd && document.querySelector('.ov.show')) return;
    this.w[0] = X / this.W; this.w[1] = Y / this.H; this.w[2] = 0; for (const o of this.P) { if (o.x === undefined) continue; const dx = o.x - X, dy = o.y - Y, l = Math.hypot(dx, dy) || 1; if (l < 190) { const f = (190 - l) * 1.9; o.ix = dx / l * f; o.iy = dy / l * f; } }
  }
  settle(o, y0) { // пролетела верхнюю кромку панели — иногда остаётся на ней
    for (const c of this.caps) { const r = c.r; if (r && y0 < r.top && o.y >= r.top && o.x > r.left + 8 && o.x < r.right - 8 && Math.random() < .55) { c.add(o.n, o.x - r.left, o); o.y = -14; o.x = R(this.W); return; } }
  }
  land(t) {
    if (t < (this.nl || 0)) return; this.nl = t + .4; const L = this.lnd(); this.caps = this.caps || [];
    this.caps = this.caps.filter(c => L.includes(c.el) || c.end()); L.forEach(e => { if (!this.caps.some(c => c.el === e)) this.caps.push(new Cap(e)); }); this.caps.forEach(c => { c.rect(); c.draw(); });
  }
  frame(d) {
    if (!this.vis || !this.W || this.busy && this.busy()) return; this.t += d; const x = this.x, t = this.t;
    if (this.gl && this.deep) { eye.x += (eye.tx - eye.x) * .06; eye.y += (eye.ty - eye.y) * .06; this.w[2] += d; if (this.z > .001) this.z *= Math.pow(.13, d); else this.z = 0; const sc = this.lnd ? Math.min(1, scrollY / 500) : 0, k = this.lnd ? 1 : 1.25; this.gl.cam((Math.sin(t * .42) * .020 - eye.x * .032) * k, (Math.cos(t * .31) * .008 - eye.y * .016 - sc * .05) * k, .03 + Math.sin(t * .23) * .03 + this.z * .75, this.w); }
    if (this.lnd) this.land(t); if (this.gl) this.gl.draw(t % 600);
    if (this.b2) this.b2.style.opacity = (.5 - .5 * Math.cos(t * .28)).toFixed(3);
    x.setTransform(this.D, 0, 0, this.D, 0, 0); x.clearRect(0, 0, this.W, this.H); const cp = this.caps && this.caps.length; for (const o of this.P) { const y0 = o.y; if (o.ix) { o.x += o.ix * d; o.y += o.iy * d; o.ix *= .93; o.iy *= .93; if (Math.abs(o.ix) + Math.abs(o.iy) < 2) o.ix = 0; } o.f[1](x, o, d, this.W, this.H, t); if (cp && o.n) this.settle(o, y0); } x.globalAlpha = 1;
  }
  dispose() { this.dead = true; if (this.poke) removeEventListener('pointerdown', this.poke); (this.caps || []).forEach(c => c.end()); live.delete(this); if (this.ro) { this.ro.disconnect(); this.io.disconnect(); } if (this.gl) this.gl.end(); this.el.remove(); }
}
