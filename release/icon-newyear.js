// node ny.js <mode: rounded|full|maskable> <test 0|1> <out.png> <size>
const {chromium}=require('playwright');
const [mode,test,out,size]=[process.argv[2],process.argv[3]==='1',process.argv[4],+process.argv[5]];
const pip=(x,y,r,c='#14161c')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const snowcap=s=>`<path d="M${-s/2+s*.04} ${-s/2+s*.12} Q${-s/2} ${-s/2-s*.02} ${-s/2+s*.18} ${-s/2-s*.05} L${s/2-s*.18} ${-s/2-s*.05} Q${s/2} ${-s/2-s*.02} ${s/2-s*.04} ${-s/2+s*.12} Q${s*.3} ${-s/2+s*.07} ${s*.22} ${-s/2+s*.16} Q${s*.14} ${-s/2+s*.24} ${s*.06} ${-s/2+s*.1} Q${-s*.1} ${-s/2+s*.06} ${-s*.18} ${-s/2+s*.14} Q${-s*.3} ${-s/2+s*.22} ${-s*.34} ${-s/2+s*.08} Q${-s*.42} ${-s/2+s*.05} ${-s/2+s*.04} ${-s/2+s*.12}Z" fill="#fff" stroke="#b9c8e6" stroke-width="5"/>`;
const die=(s,pips,cap)=>`<g>
  <rect x="${-s/2}" y="${-s/2+s*.07}" width="${s}" height="${s}" rx="${s*.2}" fill="#020a26" opacity=".5"/>
  <rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.2}" fill="url(#face)"/>
  <rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.2}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="${s*.02}"/>
  ${pips}${cap?snowcap(s):''}</g>`;
const g=.27, R='#e11d2e', G='#0f9d58';
const five=s=>[[-1,-1,R],[1,-1,G],[-1,1,G],[1,1,R]].map(([a,b,c])=>pip(a*s*g,b*s*g+s*.03,s*.085,c)).join('')+pip(0,s*.03,s*.1,'#f5b400');
const three=s=>[[-1,-1,R],[1,1,G]].map(([a,b,c])=>pip(a*s*g,b*s*g,s*.085,c)).join('')+pip(0,0,s*.1,'#f5b400');
// santa hat sitting on top-left corner of big die
const hat=`<g transform="translate(-85 -262) rotate(-18) scale(.8)">
 <path d="M-150 40 C-120 -60 -40 -150 60 -170 C130 -180 190 -150 215 -95 C160 -115 110 -100 90 -40 L120 40 Z" fill="url(#hat)"/>
 <path d="M-150 40 C-120 -60 -40 -150 60 -170 C80 -150 60 -60 40 40Z" fill="#fff" opacity=".12"/>
 <circle cx="215" cy="-92" r="42" fill="#fff"/><circle cx="205" cy="-102" r="16" fill="#e9eef7"/>
 <rect x="-175" y="20" width="320" height="70" rx="35" fill="#fff"/>
 <rect x="-175" y="58" width="320" height="32" rx="16" fill="#e3e9f4"/>
</g>`;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const flakes=Array.from({length:46},()=>`<circle cx="${(rnd()*1024).toFixed(0)}" cy="${(rnd()*1024).toFixed(0)}" r="${(3+rnd()*9).toFixed(1)}" fill="#fff" opacity="${(.35+rnd()*.5).toFixed(2)}"/>`).join('');
const flake=(x,y,s,o)=>`<g transform="translate(${x} ${y}) scale(${s})" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="${o}">${[0,60,120].map(a=>`<g transform="rotate(${a})"><line x1="0" y1="-40" x2="0" y2="40"/><path d="M-12 -28 L0 -16 L12 -28 M-12 28 L0 16 L12 28" fill="none"/></g>`).join('')}</g>`;
const safe = mode==='maskable' ? .78 : 1;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}">
<defs>
 <linearGradient id="bg" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#2b4fd8"/><stop offset=".55" stop-color="#16288a"/><stop offset="1" stop-color="#0a1250"/></linearGradient>
 <radialGradient id="glow" cx=".72" cy=".2" r=".6"><stop offset="0" stop-color="#9fd0ff" stop-opacity=".45"/><stop offset="1" stop-color="#9fd0ff" stop-opacity="0"/></radialGradient>
 <linearGradient id="face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe7f5"/></linearGradient>
 <linearGradient id="hat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3b47"/><stop offset="1" stop-color="#b3081a"/></linearGradient>
 <clipPath id="clip"><rect width="1024" height="1024" rx="${mode==='rounded'?230:0}"/></clipPath>
</defs>
<g clip-path="url(#clip)">
 <rect width="1024" height="1024" fill="url(#bg)"/>
 <rect width="1024" height="1024" fill="url(#glow)"/>
 ${flakes}
 ${flake(150,170,1.3,.55)}${flake(880,820,1.1,.45)}${flake(870,150,.8,.5)}
 <path d="M0 900 Q180 840 360 880 T720 870 T1024 860 L1024 1024 L0 1024Z" fill="#eaf2ff" opacity=".95"/>
 <path d="M0 940 Q240 900 520 935 T1024 920 L1024 1024 L0 1024Z" fill="#ffffff"/>
 <g transform="translate(512 540) scale(${safe*.86})">
  <g transform="translate(-150 130) rotate(-16)">${die(400,three(400),true)}</g>
  <g transform="translate(130 -90) rotate(12)">${die(440,five(440),false)}${hat}</g>
  <g fill="#ffd34d"><path d="M-310 -250 l18 44 44 18 -44 18 -18 44 -18 -44 -44 -18 44 -18z"/><path d="M340 250 l12 30 30 12 -30 12 -12 30 -12 -30 -30 -12 30 -12z" opacity=".9"/></g>
 </g>
 ${test?`<g transform="translate(512 ${mode==='maskable'?835:880})"><rect x="-260" y="-70" width="520" height="140" rx="70" fill="#ff3b30"/><text x="0" y="40" text-anchor="middle" font-family="Unbounded,Arial Black,sans-serif" font-weight="900" font-size="108" fill="#fff">ТЕСТ</text></g>`:''}
</g></svg>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:size,height:size}});
await p.setContent(`<html><head><style>@font-face{font-family:Unbounded;src:url(file:///home/user/-yatzy-test/fonts/unbounded-cyrillic.woff2)}html,body{margin:0;background:transparent}</style></head><body>${svg}</body></html>`);
await p.waitForTimeout(300);await p.screenshot({path:out,omitBackground:true,clip:{x:0,y:0,width:size,height:size}});await b.close();})();
