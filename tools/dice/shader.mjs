// Мини-трассировщик лучей для кубиков: форма задана функцией расстояния, свет — студийные софтбоксы.
export const COMMON = `#version 300 es
precision highp float; precision highp int; out vec4 O;
uniform float seed; uniform vec2 res; uniform int thumb; uniform sampler2D tx;
const float PI=3.14159265;
uint S0; float rnd(){ S0^=S0<<13; S0^=S0>>17; S0^=S0<<5; return float(S0&0xffffffu)/16777216.; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float h1(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 h3(vec3 p){ return vec3(h1(p),h1(p+17.3),h1(p+41.7)); }
float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+7.1; a*=.5; } return s; }
// расстояние до границы ячеек Вороного (x) и номер ячейки (y)
vec2 vor(vec3 x){ vec3 n=floor(x),f=fract(x); float a=8.,b=8.,id=0.; for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec3 g=vec3(i,j,k),r=g+h3(n+g)-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=h1(n+g+3.3); } else if(d<b) b=d; } return vec2(sqrt(b)-sqrt(a),id); }
vec3 hsv(float h,float s,float v){ return v*pow(mix(vec3(1),clamp(abs(fract(h+vec3(0,2./3.,1./3.))*6.-3.)-1.,0.,1.),s),vec3(2.2)); }
vec3 X(int c){ vec3 v=vec3(float(c>>16&255),float(c>>8&255),float(c&255))/255.; return pow(v,vec3(2.2)); }
// плоские фигуры
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
float bx(vec2 p,vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float heart(vec2 p,float r){ p/=r*1.02; p.y+=.98; p.x=abs(p.x); p*=.56; float d; if(p.y+p.x>1.) d=length(p-vec2(.25,.75))-.35355; else d=sqrt(min(dot(p-vec2(0,1),p-vec2(0,1)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y); return d*r*1.8; }
float star(vec2 p,float r,int n,float m){ float an=PI/float(n),en=PI/m; vec2 a=vec2(cos(an),sin(an)),e=vec2(cos(en),sin(en)); float bn=mod(atan(p.x,p.y),2.*an)-an; p=length(p)*vec2(cos(bn),abs(sin(bn))); p-=r*a; p+=e*clamp(-dot(p,e),0.,r*a.y/e.y); return length(p)*sign(p.x); }
float hex(vec2 p,float r){ p=abs(p); return max(dot(p,vec2(.866,.5)),p.y)-r; }
float fold(inout vec2 q,int n){ float a=PI/float(n),b=mod(atan(q.x,q.y)+a,2.*a)-a; float l=length(q); q=l*vec2(sin(b),cos(b)); return b; }
float snow(vec2 q,float r){ fold(q,6); q.x=abs(q.x); float d=seg(q,vec2(0),vec2(0,r))-.09*r; d=min(d,seg(q,vec2(0,.52*r),vec2(.3*r,.82*r))-.075*r); d=min(d,seg(q,vec2(0,.24*r),vec2(.2*r,.44*r))-.07*r); return d; }
float flower(vec2 q,float r,int n){ fold(q,n); return length((q-vec2(0,.56*r))*vec2(1.12,1.))-.45*r; }
float ex(float d,float h,float a){ vec2 w=vec2(d,abs(h)-a); return min(max(w.x,w.y),0.)+length(max(w,0.)); }
float ring(vec2 q,float h,float r,float t){ return length(vec2(length(q)-r,h))-t; }
float sm(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float gear(vec2 q,float r,float n,float t){ float a=atan(q.y,q.x),l=length(q); float w=r+t*clamp(sin(a*n)*2.,-1.,1.); return (l-w)*.75; }
// камни: круглая и ступенчатая огранка
float gem(vec2 q,float h,float R){ float a=mod(atan(q.y,q.x)+PI/8.,PI/4.)-PI/8.,l=length(q)/R,x=l*cos(a),y=l*abs(sin(a)),z=h/R,x2=x*.9808+y*.1951,x3=x*.9239+y*.3827; float d=z-.3; d=max(d,(x-1.)*.56+(z-.04)*.83); d=max(d,(x2-1.)*.7+(z-.04)*.71); d=max(d,(x3-.62)*.37+(z-.3)*.93); d=max(d,x2-1.); d=max(d,(x-1.)*.656-(z+.04)*.755); d=max(d,(x2-1.)*.72-(z+.04)*.69); return d*R; }
// яркость граней бриллианта сверху (0..1): площадка, звёздчатый пояс, корона
float fac(vec2 q,float R,float k){ float a=atan(q.y,q.x),l=length(q)/R; float b=mod(a+PI/8.,PI/4.)-PI/8.,x=l*cos(b); float j=x<.5?0.:x<.76?1.:2.; float st=j==1.?PI/8.:0.,i=floor((a+st+PI)/(PI/8.)); float r=fract(sin(i*12.99+j*78.2+k*3.7)*4375.5); float lit=.5+.5*cos(a-2.2);
 float v=j==0.?mix(.35,.95,mod(i,2.))*.8+.2*r:mix(.15,1.,r*.6+lit*.4); float e=min(abs(x-.5),abs(x-.76)); return mix(v,1.,smoothstep(.035,.0,e)*.6); }
float gemE(vec2 q,float h,float R){ vec2 a=abs(q)/R; float z=h/R,o=max(max(a.x-.8,a.y-1.),(a.x+a.y-1.42)*.707); float d=max(o,z-.3); d=max(d,(o)*.8+(z-.05)*.6); d=max(d,(o+.17)*.5+(z-.24)*.866); d=max(d,o*.6-(z+.05)*.8); d=max(d,(o+.3)*.86-(z+.32)*.5); return d*R; }
float ed(vec2 u){ return max(abs(u.x),abs(u.y)); }
vec3 bump(vec3 p){ return vec3(ns(p),ns(p+9.),ns(p+20.))-.5; }
// срезанные рёбра (k) и углы (c)
float cut(vec3 p,float k,float c){ vec3 a=abs(p); return max((max(a.x+a.y,max(a.y+a.z,a.x+a.z))-k)*.707,(a.x+a.y+a.z-c)*.577); }
int N;               // число на видимой грани
struct Mt{ vec3 c; float m; float r; float s; vec3 e; float t; vec3 a; float ds; };
vec2 PP(int n,int k){ float g=.47; if(n==1) return vec2(0); if(n==2) return k==0?vec2(g,g):vec2(-g); if(n==3) return k==0?vec2(g,g):k==1?vec2(0):vec2(-g);
 if(n==4) return vec2((k&1)==0?-g:g,k<2?g:-g); if(n==5) return k==4?vec2(0):vec2((k&1)==0?-g:g,k<2?g:-g); return vec2((k&1)==0?-g:g,k<2?g:k<4?0.:-g); }
void face(vec3 p,out vec2 u,out float h,out int n){ vec3 a=abs(p); n=N; if(thumb==0||(a.z>=a.x&&a.z>=a.y)){ u=p.xy; h=a.z-1.; if(thumb==1) n=5; } else if(a.y>=a.x){ u=vec2(p.x,-p.z); h=a.y-1.; n=3; } else { u=vec2(-p.z,p.y); h=a.x-1.; n=1; } }
void near(vec2 u,int n,out vec2 q,out int k){ float b=1e9; k=0; q=u; for(int i=0;i<n;i++){ vec2 e=u-PP(n,i); float l=dot(e,e); if(l<b){ b=l; q=e; k=i; } } }
float rbox(vec3 p,float r,float c){ if(thumb==1){ vec3 d=abs(p)-1.+r*1.25; return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r*1.25; }
 vec2 e=abs(p.xy)-1.+c; float d=length(max(e,0.))+min(max(e.x,e.y),0.)-c; vec2 w=vec2(d,abs(p.z)-1.)+r; return min(max(w.x,w.y),0.)+length(max(w,0.))-r; }
// фактура материала (tex в dice.mjs): на каждой грани свой кусок картинки
vec3 TF(vec2 u,int n){ return pow(texture(tx,u*TS*vec2(1,-1)+vec2(.5+float(n)*TO*.37,.5+float(n)*TO*.23)).rgb,vec3(2.2)); }
float TH(vec2 u,int n){ return dot(texture(tx,u*TS*vec2(1,-1)+vec2(.5+float(n)*TO*.37,.5+float(n)*TO*.23)).rgb,vec3(.33)); }
#define U(d,i) { float _d=(d); if(_d<D){ D=_d; I=i; } }
#define S(d,i) { float _d=-(d); if(_d>D){ D=_d; I=i; } }
// камень в тонкой оправе; рамка вокруг чистого поля (w — полуширина поля, t — высота)
#define SET2(i,j) { S(ex(length(q)-R*1.04,h,R*.95),i); U(ring(q,h-.012,R*1.11,R*.1),i); U(gem(q,h-.05*R,R),j); }
#define FRAME(w,t,i) { float _f=max(-(bx(u,vec2((w)-.1))-.1),D-(t)); U(_f,i) }
#define SET(i,j) { S(ex(length(q)-R*1.06,h,R*.95),i); U(ring(q,h-.004,R*1.16,R*.15),i); U(gem(q,h-.03*R,R),j); }
`;
export const TAIL = `
float mp(vec3 p){ int i; return map(p,i); }
vec3 nrm(vec3 p){ vec2 e=vec2(.0006,-.0006); return normalize(e.xyy*mp(p+e.xyy)+e.yyx*mp(p+e.yyx)+e.yxy*mp(p+e.yxy)+e.xxx*mp(p+e.xxx)); }
float sbox(vec3 d,vec3 dir,vec2 s,float f){ dir=normalize(dir); float c=dot(d,dir); if(c<=0.) return 0.; vec3 x=normalize(cross(vec3(0,1,.01),dir)),y=cross(dir,x); vec2 v=vec2(dot(d,x),dot(d,y))/c; vec2 e=smoothstep(s+f,s-f,abs(v)); return e.x*e.y; }
float FR=1.;
vec3 env(vec3 d){ vec3 c=mix(vec3(.10,.10,.13),vec3(.46,.5,.6),smoothstep(-.9,.9,d.y));
 c+=vec3(1.,.96,.9)*8.5*sbox(d,vec3(-.75,.95,.75),vec2(.5,.36),.05); c+=vec3(.75,.88,1.)*3.4*sbox(d,vec3(1.1,.15,.5),vec2(.16,.8),.05);
 c+=vec3(1.)*2.2*sbox(d,vec3(-.22,.30,1.),vec2(.34,.1),.07); c+=vec3(1.,.8,.6)*1.1*sbox(d,vec3(.3,-1.,.55),vec2(.6,.14),.08); c+=vec3(.6,.75,1.)*2.*sbox(d,vec3(-1.,-.1,.25),vec2(.1,.7),.05);  c+=vec3(1.,.97,.92)*.75*FR*smoothstep(.80,1.,d.z)*(.45+.9*smoothstep(-.35,.45,d.y-d.x*.5)); return c*BR; }
vec3 rs(){ float z=rnd()*2.-1.,a=rnd()*2.*PI,r=sqrt(max(0.,1.-z*z)); return vec3(r*cos(a),r*sin(a),z); }
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy); S0=uint(px.x*1973+px.y*9277)*26699u^(uint(seed)*2654435769u+77777u); S0|=1u; for(int i=0;i<4;i++) rnd();
 vec2 uv; vec3 ro,rd; vec2 fc=gl_FragCoord.xy+vec2(rnd(),rnd()); N=5;
 if(thumb==0){ vec2 t=fc/res*vec2(3,2); ivec2 c=ivec2(floor(gl_FragCoord.xy/res*vec2(3,2))); N=c.x+1+(c.y==1?0:3); uv=fract(t)*2.-1.; uv=(t-vec2(c))*2.-1.; ro=vec3(0,0,8.); rd=normalize(vec3(uv,1.)-ro); }
 else { uv=fc/res*2.-1.; uv*=1.62; vec3 f=normalize(vec3(-.62,-.60,-1.)),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f); ro=-f*12.+vec3(0.0,-.0,0.); rd=normalize(f*12.+r*uv.x*1.02+u*uv.y*1.02); }
 vec3 T=vec3(1),L=vec3(0); float A=0.; bool in_=false; vec3 ab=vec3(0);
 for(int b=0;b<9;b++){
  float t=0.,d=1.; bool hit=false; float sg=in_?-1.:1.;
  if(!in_&&b==0) t=thumb==0?6.4:9.;
  for(int i=0;i<150;i++){ d=sg*mp(ro+rd*t); if(d<.0007){ hit=true; break; } t+=d*.72; if(t>16.) break; }
  if(in_) T*=exp(-ab*t);
  if(!hit){ if(b==0&&thumb==1){ O=vec4(0,0,0,0); return; } L+=T*env(rd); if(b==0) A=1.; break; }
  A=1.; vec3 p=ro+rd*t; vec3 nn=nrm(p); int id; map(p,id); vec3 n0=nn*sg; if(dot(n0,rd)>0.) n0=normalize(n0-rd*dot(n0,rd)*1.02);
  Mt M=Mt(vec3(.8),0.,.4,1.,vec3(0),0.,vec3(0),0.); vec2 u,q; float h; int n,k; face(p,u,h,n); near(u,n,q,k); float R=n==1?R1:RP; vec3 w=n0;
  mat(id,p,u,h,q,k,n,R,rd,w,M); L+=T*M.e;
  if(M.t>1.){ // прозрачный камень с дисперсией
   float io=M.t; if(M.ds>0.&&b<2&&!in_){ int c=int(rnd()*3.); vec3 m=vec3(c==0,c==1,c==2); if(T.x==T.y&&T.y==T.z||b==0){ T*=m*3.; io+=M.ds*float(c-1); } }
   float et=in_?io:1./io,c=-dot(rd,n0),f0=pow((1.-io)/(1.+io),2.),F=f0+(1.-f0)*pow(1.-max(c,0.),5.); vec3 rr=refract(rd,n0,et);
   if(dot(rr,rr)<.1||rnd()<F){ rd=reflect(rd,n0); ro=p+n0*.002; } else { rd=rr; ro=p-n0*.003; in_=!in_; ab=M.a; } continue; }
  if(in_){ in_=false; }
  if(dot(w,rd)>-.02) w=n0; float c=max(-dot(rd,w),0.); vec3 F0=mix(vec3(.045*M.s),M.c,M.m),F=F0+(max(vec3(1.-M.r),F0)-F0)*pow(1.-c,5.)*min(1.,M.s); float ps=M.m>.5?1.:clamp(max(F.x,max(F.y,F.z)),0.,1.); if(M.m<.5&&M.s>0.) ps=max(ps,.15); if(M.s<=0.&&M.m<.5) ps=0.;
  ro=p+n0*.002; if(rnd()<ps){ FR=M.m>.5?1.:.1; T*=F/ps; vec3 r=reflect(rd,w); rd=normalize(r+rs()*M.r*M.r); if(dot(rd,n0)<0.) rd=reflect(rd,n0); }
  else { T*=M.c*(1.-M.m)/(1.-ps); FR=.6; rd=normalize(w+rs()*.999); if(dot(rd,n0)<0.) rd=reflect(rd,n0); }
  float mx=max(T.x,max(T.y,T.z)); if(b>3){ if(rnd()>mx) break; T/=max(mx,.05); }
 }
 L=min(L,vec3(4.5)); O=vec4(L,A);
}`;
export const OUT = `#version 300 es
precision highp float; out vec4 O; uniform sampler2D t; uniform float n; uniform vec2 res;
vec3 aces(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0)/n; float a=c.a; vec3 v=a>0.?c.rgb/a:vec3(0); O=vec4(pow(aces(v*.82),vec3(1./2.2)),a); }`;
