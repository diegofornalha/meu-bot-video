const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const eo=k=>1-Math.pow(1-clamp(k),3);
const ei=k=>Math.pow(clamp(k),3);
const eio=k=>{k=clamp(k);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
const eback=k=>{k=clamp(k);const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(k-1,3)+c1*Math.pow(k-1,2)};
function win(t,a,b,f=0.45){if(t<a||t>b)return 0;return Math.min(clamp((t-a)/f),clamp((b-t)/f));}
function hx(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
function mix(c1,c2,k){const a=hx(c1),b=hx(c2);k=clamp(k);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*k).toString(16).padStart(2,'0')).join('')}
function kf(t,arr){if(t<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++){if(t<=arr[i][0]){const[t0,v0]=arr[i-1],[t1,v1]=arr[i];return lerp(v0,v1,eio((t-t0)/(t1-t0)))}}return arr[arr.length-1][1]}
function A(id,attrs){const e=typeof id==='string'?$(id):id;for(const k in attrs)e.setAttribute(k,attrs[k]);}
function O(id,v){(typeof id==='string'?$(id):id).setAttribute('opacity',clamp(v).toFixed(3));}
function TR(id,x,y,s=1,r=0){(typeof id==='string'?$(id):id).setAttribute('transform',`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)}) scale(${Math.max(0.0001,s).toFixed(4)})`);}
function el(tag,attrs,parent,html){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html!==undefined)e.innerHTML=html;if(parent)parent.appendChild(e);return e;}
function T(p,x,y,s,size,o={}){return el('text',Object.assign({x,y,'text-anchor':o.a||'middle','font-family':o.f||'Plus Jakarta Sans','font-weight':o.w||800,'font-size':size,fill:o.c||'#0F172A'},o.attrs||{}),p,s);}
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
function rr(x,y,w,h,r){return `M${x+r},${y} L${x+w-r},${y} Q${x+w},${y} ${x+w},${y+r} L${x+w},${y+h-r} Q${x+w},${y+h} ${x+w-r},${y+h} L${x+r},${y+h} Q${x},${y+h} ${x},${y+h-r} L${x},${y+r} Q${x},${y} ${x+r},${y} Z`}
function bubP(w,h,tail){// centered bubble with tail bottom-left(-1) or bottom-right(1)
 const x=-w/2,y=-h/2,r=22;const tx=tail<0?x+50:x+w-50;
 return `M${x+r},${y} L${x+w-r},${y} Q${x+w},${y} ${x+w},${y+r} L${x+w},${y+h-r} Q${x+w},${y+h} ${x+w-r},${y+h} L${tx+18*(tail<0?1:1)},${y+h} L${tx+(tail<0?-14:14)},${y+h+30} L${tx-14},${y+h} L${x+r},${y+h} Q${x},${y+h} ${x},${y+h-r} L${x},${y+r} Q${x},${y} ${x+r},${y} Z`;}
const quad=(a,c,b,k)=>(1-k)*(1-k)*a+2*(1-k)*k*c+k*k*b;
function sdg(t,a,b){return clamp((t-a)/(b-a));}

/* ================= DRAGON ================= */
const DP={
 wing:"M690,585 C672,530 655,470 640,410 C700,425 770,410 840,385 C845,430 862,470 885,500 C855,505 835,525 822,555 C800,540 778,548 762,575 C742,562 718,566 690,585 Z",
 legL:"M600,760 L592,1000 L648,1000 L662,775 Z",
 legR:"M768,780 L772,1000 L826,1000 L822,768 Z",
 body:"M550,680 C550,600 630,560 720,560 C810,560 890,610 890,690 C890,770 810,800 720,800 C630,800 550,760 550,680 Z",
 neck:"M585,640 C560,600 546,565 550,515 L612,505 C610,545 625,585 682,612 Z",
 head:"M614,522 L606,470 L598,410 L580,458 L566,402 L552,450 L500,452 L446,478 L450,504 L520,508 L562,524 Z",
 jaw:"M562,526 L522,512 L452,510 L468,544 L532,550 Z",
 tail:"M800,720 C860,740 892,800 872,860 C857,905 817,926 792,926 L802,952 L752,938 L768,904 L782,892 C806,892 832,872 837,847 C846,806 821,776 781,766 Z"
};
const PIV={wing:[700,580],tail:[805,740],jaw:[562,520],head:[600,540],neck:[640,620]};
const PARTS=['legL','legR','tail','wing','body','neck','head','jaw'];
const PG={},PS={},SG={},SS={};
const dragonG=$('dragon'),shadowG=$('dshadow');
// mouth interior
const mouthIn=el('path',{d:'M566,520 L452,506 L462,540 Z',fill:'#7F1D1D',stroke:'#0F172A','stroke-width':4,opacity:0},dragonG);
PARTS.forEach(p=>{
 const par=p==='tail'?$('dtail-front'):dragonG;
 const g=el('g',{},par);PG[p]=g;
 PS[p]=el('path',{d:DP[p],fill:'#3B4656',stroke:'#0F172A','stroke-width':6,'stroke-linejoin':'round'},g);
 const sg=el('g',{},shadowG);SG[p]=sg;SS[p]=el('path',{d:DP[p],fill:'#020617'},sg);
});
// eye
const dEye=el('g',{},PG.head);
const eyeGlow=el('circle',{cx:522,cy:476,r:22,fill:'#F59E0B',opacity:0.3},dEye);
el('circle',{cx:522,cy:476,r:12,fill:'#F59E0B',stroke:'#0F172A','stroke-width':4},dEye);
const pupil=el('ellipse',{cx:522,cy:476,rx:3.5,ry:9,fill:'#0F172A'},dEye);
const dBrow=el('path',{d:'M500,458 L548,468',stroke:'#0F172A','stroke-width':8,'stroke-linecap':'round'},dEye);
el('circle',{cx:466,cy:488,r:4,fill:'#0F172A'},PG.head);
// teeth on jaw & head
el('path',{d:'M470,512 L478,500 L486,512 M496,512 L504,500 L512,512',fill:'#F8FAFC',stroke:'#0F172A','stroke-width':3},PG.head);
// scales
const SCALES=[];
const probe=el('path',{d:'',fill:'#000',opacity:0},dragonG);
PARTS.forEach(p=>{probe.setAttribute('d',DP[p]);const bb=probe.getBBox();
 let row=0;for(let y=bb.y+12;y<bb.y+bb.height-6;y+=24,row++){for(let x=bb.x+14+(row%2)*15;x<bb.x+bb.width-10;x+=30){
  if(y>985)continue;
  const pt=new DOMPoint(x,y);if(!probe.isPointInFill(pt))continue;
  if(p==='head'&&Math.hypot(x-522,y-476)<22)continue;
  const g=el('g',{opacity:0},PG[p]);
  const r=(rnd()-0.5)*24;
  el('rect',{x:-12,y:-8.5,width:24,height:17,rx:3,fill:'#CBD5E1',stroke:'#0F172A','stroke-width':2.5},g);
  el('path',{d:'M-12,-6.5 L0,2.5 L12,-6.5',fill:'none',stroke:'#0F172A','stroke-width':2.5,'stroke-linejoin':'round'},g);
  SCALES.push({g,p,x,y,r,rk:rnd()});
 }}});
probe.remove();
// dragon counter tag on neck
const tagG=el('g',{opacity:0},PG.neck);
el('path',{d:'M640,590 L690,620',stroke:'#0F172A','stroke-width':4},tagG);
el('rect',{x:580,y:618,width:240,height:52,rx:14,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},tagG);
const tagTxt=T(tagG,700,654,'não lidos: 0',30,{});
// arrival / leave schedule
const NS_=SCALES.length;
const ord=SCALES.map((s,i)=>i).sort((a,b)=>{const pa=PARTS.indexOf(SCALES[a].p),pb=PARTS.indexOf(SCALES[b].p);return (pa-pb)||(SCALES[a].rk-SCALES[b].rk)});
ord.forEach((si,k)=>{SCALES[si].arr=9.3+k/(NS_-1)*3.2;});
const HEADSET=new Set(['head','jaw']);
const leaveOrd=SCALES.map((s,i)=>i).filter(i=>!HEADSET.has(SCALES[i].p)).sort((a,b)=>{const L=['tail','legL','legR','wing','body','neck'];return (L.indexOf(SCALES[a].p)-L.indexOf(SCALES[b].p))||(SCALES[a].rk-SCALES[b].rk)});
leaveOrd.forEach((si,k)=>{SCALES[si].lv=66.4+k/(leaveOrd.length-1)*18.4;});
SCALES.forEach(s=>{if(HEADSET.has(s.p))s.lv=87.3+s.rk*0.6;s.hook=1.85+s.rk*0.45;});
const NLEAVE=leaveOrd.length;
// hook morphs: swollen inbox -> dragon parts
const INBOX_SW=rr(470,760,270,200,26);
const MORPH={};const MP={};
PARTS.forEach(p=>{MORPH[p]=flubber.interpolate(INBOX_SW,DP[p],{maxSegmentLength:6});MP[p]=el('path',{d:'',fill:'#3B4656',stroke:'#0F172A','stroke-width':6,opacity:0},$('morphs'));});

/* ================= props ================= */
// mound envelopes
for(let i=0;i<14;i++){const g=el('g',{transform:`translate(${520+rnd()*170},${900+rnd()*50}) rotate(${(rnd()-0.5)*50})`},$('moundenv'));
 el('rect',{x:-16,y:-11,width:32,height:22,rx:3,fill:'#F8FAFC',stroke:'#0F172A','stroke-width':2.5},g);el('path',{d:'M-16,-9 L0,3 L16,-9',fill:'none',stroke:'#0F172A','stroke-width':2.5},g);}
// tower slabs
const SLABS=[];for(let i=0;i<36;i++){const g=el('g',{},$('tower'));const off=(rnd()-0.5)*14;
 el('rect',{x:-75+off,y:-14,width:150,height:14,rx:3,fill:i%3===0?'#FDE68A':(i%2?'#E2E8F0':'#F8FAFC'),stroke:'#0F172A','stroke-width':3.5},g);
 SLABS.push({g,off,fx:120+rnd()*520,fr:(rnd()-0.5)*160,fy:1175+rnd()*90,d:rnd()*0.35});}
// boletos
const BOL=[];for(let i=0;i<6;i++){const g=el('g',{opacity:0},$('boletos'));
 el('rect',{x:-58,y:-38,width:116,height:76,rx:8,fill:'#FEF3C7',stroke:'#0F172A','stroke-width':4},g);
 T(g,0,-6,'BOLETO',24,{});
 const bc=el('g',{fill:'#0F172A'},g);for(let k=0;k<12;k++)el('rect',{x:-44+k*7.5,y:8,width:k%3?3:5,height:20},bc);
 const coin=el('g',{opacity:0},g);el('circle',{r:26,fill:'#F59E0B',stroke:'#0F172A','stroke-width':4},coin);T(coin,0,10,'$',28,{});
 BOL.push({g,coin,ph:rnd()*6.28,lx:520+i*48+(rnd()-0.5)*20,ly:940-(i%2)*6,lr:(rnd()-0.5)*30});}
const COINS=[];for(let i=0;i<6;i++){COINS.push(el('circle',{cx:-50+i*20,cy:-24-(i%2)*14,r:16,fill:'#F59E0B',stroke:'#0F172A','stroke-width':3.5,opacity:0},$('potcoins')));}
// spill morph
const SPILL0='M700,958 C710,950 730,950 740,958 C744,964 730,968 720,968 C708,968 696,964 700,958 Z';
const SPILL1='M560,956 C600,946 700,944 790,952 C812,956 808,972 790,974 L780,974 L778,1010 C778,1022 760,1022 760,1010 L758,974 L690,976 L688,996 C688,1006 672,1006 672,996 L670,976 L580,976 C550,976 540,962 560,956 Z';
const ISPILL=flubber.interpolate(SPILL0,SPILL1,{maxSegmentLength:5});

/* persons */
function person(par,o){const g=el('g',{},par);const R={g};
 R.legs=el('g',{},g);
 R.legL=el('g',{},R.legs);R.legR=el('g',{},R.legs);
 el('rect',{x:-108,y:40,width:84,height:250,rx:20,fill:o.pants,stroke:'#0F172A','stroke-width':6},R.legL);el('ellipse',{cx:-70,cy:296,rx:58,ry:22,fill:'#0F172A'},R.legL);
 el('rect',{x:24,y:40,width:84,height:250,rx:20,fill:o.pants,stroke:'#0F172A','stroke-width':6},R.legR);el('ellipse',{cx:70,cy:296,rx:58,ry:22,fill:'#0F172A'},R.legR);
 if(o.hairLong)el('path',{d:'M-104,-300 C-124,-190 -112,-150 -78,-140 L78,-140 C112,-150 124,-190 104,-300 Z',fill:o.hair,stroke:'#0F172A','stroke-width':5},g);
 R.torso=el('path',{d:'M-160,60 L-160,-60 C-160,-140 -120,-190 -56,-202 L56,-202 C120,-190 160,-140 160,-60 L160,60 Z',fill:o.top,stroke:'#0F172A','stroke-width':6},g);
 if(o.tie){el('path',{d:'M-54,-200 L0,-110 L54,-200 Z',fill:o.shirt,stroke:'#0F172A','stroke-width':5},g);el('path',{d:'M-14,-192 L14,-192 L22,-128 L0,-104 L-22,-128 Z',fill:o.tie,stroke:'#0F172A','stroke-width':5},g);}
 if(o.armor){el('path',{d:'M-130,-120 L-40,-150 L0,-100 L40,-150 L130,-120 L118,40 L-118,40 Z',fill:'#2563EB',stroke:'#0F172A','stroke-width':6,'stroke-linejoin':'round'},g);
  el('path',{d:'M-90,-60 L90,-60 M-80,-10 L80,-10',stroke:'#1D4ED8','stroke-width':8},g);
  el('circle',{cx:-138,cy:-140,r:46,fill:'#1D4ED8',stroke:'#0F172A','stroke-width':6},g);el('circle',{cx:138,cy:-140,r:46,fill:'#1D4ED8',stroke:'#0F172A','stroke-width':6},g);
  el('circle',{cx:0,cy:-50,r:22,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},g);}
 R.arm=el('g',{},g);
 el('path',{d:'M0,0 L0,170',stroke:'#0F172A','stroke-width':46,'stroke-linecap':'round'},R.arm);el('path',{d:'M0,0 L0,170',stroke:o.armc||o.top,'stroke-width':34,'stroke-linecap':'round'},R.arm);el('circle',{cx:0,cy:182,r:24,fill:o.skin,stroke:'#0F172A','stroke-width':5},R.arm);
 R.head=el('g',{},g);
 el('rect',{x:-28,y:-240,width:56,height:50,rx:14,fill:o.skin,stroke:'#0F172A','stroke-width':5},R.head);
 el('ellipse',{cx:0,cy:-310,rx:90,ry:100,fill:o.skin,stroke:'#0F172A','stroke-width':6},R.head);
 if(o.hairLong)el('path',{d:'M-96,-300 C-104,-400 -40,-430 0,-428 C50,-430 104,-396 96,-300 C80,-350 40,-372 -10,-366 C-50,-366 -80,-340 -96,-300 Z',fill:o.hair,stroke:'#0F172A','stroke-width':5},R.head);
 else el('path',{d:'M-94,-312 C-100,-402 -40,-432 0,-430 C50,-432 104,-398 94,-312 C70,-372 20,-378 0,-372 C-30,-378 -70,-362 -94,-312 Z',fill:o.hair,stroke:'#0F172A','stroke-width':5},R.head);
 R.eyes=[el('circle',{cx:-32,cy:-310,r:10,fill:'#0F172A'},R.head),el('circle',{cx:32,cy:-310,r:10,fill:'#0F172A'},R.head)];
 el('circle',{cx:-58,cy:-272,r:14,fill:'#F59E0B',opacity:0.4},R.head);el('circle',{cx:58,cy:-272,r:14,fill:'#F59E0B',opacity:0.4},R.head);
 R.brows=el('path',{d:'M-54,-346 L-14,-340 M14,-340 L54,-346',stroke:'#0F172A','stroke-width':7,'stroke-linecap':'round',opacity:0},R.head);
 R.mouth=el('path',{d:'M-30,-262 Q0,-232 30,-262',fill:'none',stroke:'#0F172A','stroke-width':7,'stroke-linecap':'round'},R.head);
 return R;}
const ANA=person($('persons-door'),{skin:'#C68B59',hair:'#4A2E1F',hairLong:true,top:'#94A3B8',pants:'#475569'});
const anaBang=el('g',{opacity:0},$('persons-front'));
el('circle',{r:46,fill:'#F59E0B',stroke:'#0F172A','stroke-width':6},anaBang);el('rect',{x:-8,y:-30,width:16,height:36,rx:8,fill:'#0F172A'},anaBang);el('circle',{cx:0,cy:20,r:8,fill:'#0F172A'},anaBang);
const NB=person($('persons-front'),{skin:'#865C40',hair:'#1A1A1A',top:'#D3E2F5',shirt:'#D3E2F5',tie:'#457B3B',armor:true,armc:'#1D4ED8',pants:'#1E293B'});
const nbLap=el('g',{opacity:0},NB.g);
el('rect',{x:-90,y:-10,width:180,height:120,rx:12,fill:'#0F172A'},nbLap);el('rect',{x:-80,y:0,width:160,height:100,rx:8,fill:'#60A5FA'},nbLap);
el('circle',{cx:0,cy:50,r:30,fill:'#2563EB',stroke:'#0F172A','stroke-width':4},nbLap);el('rect',{x:-18,y:38,width:36,height:24,rx:8,fill:'#0F172A'},nbLap);
const nbGlow=el('circle',{cx:0,cy:50,r:120,fill:'url(#glowg)',opacity:0},nbLap);nbLap.insertBefore(nbGlow,nbLap.firstChild);

/* agents (meu-bot mini robots) */
function agent(par){const g=el('g',{opacity:0},par);const R={g};
 el('ellipse',{cx:0,cy:200,rx:60,ry:11,fill:'#0F172A',opacity:0.18},g);
 R.b=el('g',{},g);
 el('rect',{x:-58,y:62,width:116,height:84,rx:28,fill:'#1D4ED8',stroke:'#0F172A','stroke-width':6},R.b);
 T(R.b,0,120,'mb',40,{c:'#FFFFFF',f:'Space Mono',w:700});
 R.arm=el('g',{},R.b);el('path',{d:'M52,84 Q88,72 100,40',fill:'none',stroke:'#0F172A','stroke-width':16,'stroke-linecap':'round'},R.arm);el('path',{d:'M52,84 Q88,72 100,40',fill:'none',stroke:'#2563EB','stroke-width':8,'stroke-linecap':'round'},R.arm);el('circle',{cx:100,cy:36,r:13,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},R.arm);
 el('path',{d:'M-52,84 Q-84,98 -88,126',fill:'none',stroke:'#0F172A','stroke-width':16,'stroke-linecap':'round'},R.b);el('path',{d:'M-52,84 Q-84,98 -88,126',fill:'none',stroke:'#2563EB','stroke-width':8,'stroke-linecap':'round'},R.b);
 el('line',{x1:0,y1:-70,x2:0,y2:-100,stroke:'#0F172A','stroke-width':7,'stroke-linecap':'round'},R.b);
 el('circle',{cx:0,cy:-110,r:13,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},R.b);
 el('rect',{x:-96,y:-26,width:18,height:44,rx:8,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},R.b);el('rect',{x:78,y:-26,width:18,height:44,rx:8,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},R.b);
 el('rect',{x:-82,y:-72,width:164,height:134,rx:42,fill:'#2563EB',stroke:'#0F172A','stroke-width':6},R.b);
 el('rect',{x:-62,y:-52,width:124,height:90,rx:26,fill:'#0F172A'},R.b);
 R.eL=el('rect',{x:-36,y:-30,width:20,height:32,rx:10,fill:'#10B981'},R.b);R.eR=el('rect',{x:16,y:-30,width:20,height:32,rx:10,fill:'#10B981'},R.b);
 el('path',{d:'M-18,16 Q0,28 18,16',fill:'none',stroke:'#10B981','stroke-width':6,'stroke-linecap':'round'},R.b);
 return R;}
const AG=[0,1,2,3].map(()=>agent($('agentsS')));

/* zzz */
const ZZ=[0,1,2].map(i=>T($('zzz'),0,0,'Z',36+i*10,{c:'#93C5FD'}));

/* mini dragon -> envelope (ACT8) */
const MINI_D='M-92,34 C-92,-6 -62,-28 -24,-30 L-16,-64 L0,-34 L16,-66 L26,-30 C58,-24 80,-6 86,18 L118,4 L104,40 C92,62 60,72 22,72 L-60,72 C-80,72 -92,56 -92,34 Z';
const ENV_P=rr(-96,-58,192,124,14);
const IMINI=flubber.interpolate(MINI_D,ENV_P,{maxSegmentLength:5});
const miniG=$('mini');
const miniP=el('path',{d:MINI_D,fill:'#CBD5E1',stroke:'#0F172A','stroke-width':6,'stroke-linejoin':'round'},miniG);
const miniFace=el('g',{},miniG);el('circle',{cx:-40,cy:12,r:8,fill:'#0F172A'},miniFace);el('circle',{cx:-4,cy:12,r:8,fill:'#0F172A'},miniFace);el('path',{d:'M-36,36 Q-22,50 -8,36',fill:'none',stroke:'#0F172A','stroke-width':5,'stroke-linecap':'round'},miniFace);
el('circle',{cx:-56,cy:30,r:8,fill:'#F59E0B',opacity:0.5},miniFace);el('circle',{cx:12,cy:30,r:8,fill:'#F59E0B',opacity:0.5},miniFace);
const miniFlap=el('path',{d:'M-96,-58 L0,14 L96,-58 Z',fill:'#E2E8F0',stroke:'#0F172A','stroke-width':6,'stroke-linejoin':'round',opacity:0},miniG);
const miniSeal=el('circle',{cx:0,cy:14,r:16,fill:'#10B981',stroke:'#0F172A','stroke-width':4,opacity:0},miniG);

/* ================= UI overlays (screen coords) ================= */
const UI=$('ui');
const LAPSCR=rr(536,900,140,102,8); // laptop screen in screen coords (+60)
// --- email cards flying (scene coords, in fly) ---
const EMAILS=['Prazo: contestação','Intimação','Publicação no DJe','Audiência marcada','Citação recebida','Recurso: prazo'];
const EC=EMAILS.map((s,i)=>{const g=el('g',{opacity:0},$('fly'));const w=s.length*17+92;
 el('rect',{x:-w/2+6,y:-30,width:w,height:68,rx:18,fill:'#0F172A'},g);
 el('rect',{x:-w/2,y:-36,width:w,height:68,rx:18,fill:'#F8FAFC',stroke:'#0F172A','stroke-width':5},g);
 el('rect',{x:-w/2+16,y:-16,width:36,height:26,rx:4,fill:'#2563EB',stroke:'#0F172A','stroke-width':3},g);el('path',{d:`M${-w/2+16},-14 L${-w/2+34},0 L${-w/2+52},-14`,fill:'none',stroke:'#FFFFFF','stroke-width':3},g);
 T(g,-w/2+64,9,s,30,{a:'start'});return {g,w};});
// small envelopes stream
const ENVF=[];for(let i=0;i<22;i++){const g=el('g',{opacity:0},$('fly'));el('rect',{x:-15,y:-10,width:30,height:20,rx:3,fill:'#F8FAFC',stroke:'#0F172A','stroke-width':2.5},g);el('path',{d:'M-15,-8 L0,3 L15,-8',fill:'none',stroke:'#0F172A','stroke-width':2.5},g);ENVF.push({g,t0:7.6+i*0.09+rnd()*0.08,dx:(rnd()-0.5)*160,r:(rnd()-0.5)*400});}
// --- WhatsApp bubbles ---
const WA=['Dr., e o meu processo?','Saiu a sentença?','Doutor, me liga!','Alguma novidade??'];
const WAPOS=[[300,470],[300,585],[808,458],[836,574]];// screen
const WASTK=[[170,520],[150,880],[995,742],[230,980]];
const WAB=WA.map((s,i)=>{const g=el('g',{opacity:0},UI);const w=s.length*17.5+70;
 el('path',{d:bubP(w,72,i%2?1:-1),fill:'#DCFCE7',stroke:'#0F172A','stroke-width':5,'stroke-linejoin':'round'},g);
 el('circle',{cx:-w/2+30,cy:0,r:14,fill:'#10B981',stroke:'#0F172A','stroke-width':3},g);
 T(g,-w/2+54,11,s,31,{a:'start'});
 const ck=el('g',{opacity:0,transform:`translate(${w/2-6},-30)`},g);el('circle',{r:22,fill:'#10B981',stroke:'#0F172A','stroke-width':4},ck);el('path',{d:'M-10,0 L-3,7 L10,-7',fill:'none',stroke:'#FFF','stroke-width':5,'stroke-linecap':'round','stroke-linejoin':'round'},ck);
 return {g,w,ck};});
const reply=el('g',{opacity:0},UI);
{const w=600;el('path',{d:bubP(w,110,1),fill:'#2563EB',stroke:'#0F172A','stroke-width':5,'stroke-linejoin':'round'},reply);
 T(reply,-w/2+30,-12,'Está em andamento.',34,{a:'start',c:'#FFFFFF'});T(reply,-w/2+30,32,'Te retorno ainda hoje!',34,{a:'start',c:'#FFFFFF'});
 const mb=el('g',{transform:`translate(${w/2-50},-6)`},reply);el('circle',{r:30,fill:'#1D4ED8',stroke:'#FFFFFF','stroke-width':4},mb);T(mb,0,9,'mb',24,{c:'#FFFFFF',f:'Space Mono',w:700});}
// --- phone (ACT2) ---
const PH=el('g',{opacity:0},UI);
const phBody=el('path',{d:rr(330,500,420,640,56),fill:'#0F172A',stroke:'#94A3B8','stroke-width':6},PH);
el('rect',{x:352,y:526,width:376,height:590,rx:40,fill:'#1E293B'},PH);
el('rect',{x:490,y:540,width:100,height:16,rx:8,fill:'#0F172A'},PH);
const phTime1=T(PH,540,680,'22:00',112,{c:'#F8FAFC'});
const phTime2=T(PH,540,680,'07:30',112,{c:'#FDE68A',attrs:{opacity:0}});
const phDay=T(PH,540,728,'quarta-feira · noite',28,{c:'#94A3B8',w:600});
const phDay2=T(PH,540,728,'quinta-feira · manhã',28,{c:'#94A3B8',w:600,attrs:{opacity:0}});
const ntf1=el('g',{},PH);el('rect',{x:372,y:770,width:336,height:150,rx:24,fill:'#F8FAFC'},ntf1);
el('circle',{cx:408,cy:806,r:18,fill:'#10B981'},ntf1);T(ntf1,438,815,'WhatsApp · Cliente',24,{a:'start',c:'#475569',w:700});
T(ntf1,396,862,'Doutor, consegue',30,{a:'start'});T(ntf1,396,900,'me atender amanhã?',30,{a:'start'});
const ntf2=el('g',{opacity:0},PH);el('rect',{x:372,y:770,width:336,height:150,rx:24,fill:'#FEF3C7',stroke:'#F59E0B','stroke-width':5},ntf2);
el('circle',{cx:408,cy:806,r:18,fill:'#10B981'},ntf2);T(ntf2,438,815,'WhatsApp · Cliente',24,{a:'start',c:'#92400E',w:700});
T(ntf2,396,862,'Já fechei com outro',30,{a:'start'});T(ntf2,396,900,'escritório.',30,{a:'start'});
const pill1=el('g',{opacity:0},UI);{el('rect',{x:120,y:1150,width:840,height:88,rx:44,fill:'#F8FAFC',stroke:'#0F172A','stroke-width':5},pill1);T(pill1,540,1207,'Mensagem das 22h fica para amanhã…',38,{});}
const pill2=el('g',{opacity:0},UI);{el('rect',{x:120,y:1150,width:840,height:88,rx:44,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},pill2);T(pill2,540,1207,'…e o cliente já fechou com outro.',38,{});}
// --- generic morph card bg ---
const cardBg=el('path',{d:'',fill:'#FFFFFF',stroke:'#0F172A','stroke-width':6,opacity:0},UI);
const cardSh=el('path',{d:'',fill:'#0F172A',opacity:0},UI);UI.insertBefore(cardSh,cardBg);
const CARD_A=rr(110,452,860,240,34); // mentor / prompt
const CARD_S=rr(110,450,860,300,34); // summary
const ICARD_A=flubber.interpolate(LAPSCR,CARD_A,{maxSegmentLength:8});
const ICARD_S=flubber.interpolate(LAPSCR,CARD_S,{maxSegmentLength:8});
// mentor content
const cMent=el('g',{opacity:0},UI);
{const ic=el('g',{transform:'translate(200,572)'},cMent);el('circle',{r:58,fill:'#2563EB',stroke:'#0F172A','stroke-width':5},ic);el('rect',{x:-34,y:-24,width:68,height:48,rx:16,fill:'#0F172A'},ic);el('rect',{x:-20,y:-14,width:12,height:20,rx:6,fill:'#10B981'},ic);el('rect',{x:8,y:-14,width:12,height:20,rx:6,fill:'#10B981'},ic);
 T(cMent,290,520,'meu-bot',30,{a:'start',c:'#2563EB',f:'Space Mono',w:700});
 T(cMent,290,578,'Você escreve uma frase.',44,{a:'start'});
 T(cMent,290,638,'O agente faz o trabalho.',44,{a:'start',c:'#059669'});}
// prompt content
const cPr=el('g',{opacity:0},UI);
T(cPr,150,508,'meu-bot · nova tarefa',28,{a:'start',c:'#2563EB',f:'Space Mono',w:700});
el('rect',{x:140,y:528,width:800,height:138,rx:24,fill:'#EFF6FF',stroke:'#2563EB','stroke-width':4},cPr);
const pr1=T(cPr,168,584,'',38,{a:'start'});const pr2=T(cPr,168,638,'',38,{a:'start'});
const caret=el('rect',{x:0,y:556,width:4,height:40,fill:'#2563EB'},cPr);
const sendB=el('g',{transform:'translate(886,510)'},cPr);el('circle',{r:30,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},sendB);el('path',{d:'M-12,10 L12,-2 L-12,-14 L-6,-2 Z',fill:'#0F172A',stroke:'#0F172A','stroke-width':4,'stroke-linejoin':'round'},sendB);
const PR_L1='Resuma os e-mails de hoje e ',PR_L2='me diga o que é urgente.';
// CRM card
const crm=el('g',{opacity:0},UI);
{el('rect',{x:118,y:460,width:860,height:220,rx:34,fill:'#0F172A'},crm);el('rect',{x:110,y:452,width:860,height:220,rx:34,fill:'#FFFFFF',stroke:'#0F172A','stroke-width':6},crm);
 const av=el('g',{transform:'translate(218,562)'},crm);el('circle',{r:64,fill:'#DCFCE7',stroke:'#0F172A','stroke-width':5},av);
 el('path',{d:'M-46,-6 C-54,-60 -20,-74 0,-74 C24,-74 56,-58 46,-6 Z',fill:'#4A2E1F',stroke:'#0F172A','stroke-width':4},av);
 el('ellipse',{cx:0,cy:-10,rx:36,ry:40,fill:'#C68B59',stroke:'#0F172A','stroke-width':4},av);
 el('path',{d:'M-14,4 Q0,16 14,4',fill:'none',stroke:'#0F172A','stroke-width':4,'stroke-linecap':'round'},av);el('circle',{cx:-13,cy:-14,r:4.5,fill:'#0F172A'},av);el('circle',{cx:13,cy:-14,r:4.5,fill:'#0F172A'},av);
 el('path',{d:'M-46,60 Q-46,30 0,30 Q46,30 46,60 Z',fill:'#10B981',stroke:'#0F172A','stroke-width':4},av);
 const hand=el('g',{id:'anahand',transform:'translate(50,20)'},av);el('path',{d:'M0,20 L10,-16',stroke:'#0F172A','stroke-width':14,'stroke-linecap':'round'},hand);el('circle',{cx:12,cy:-22,r:13,fill:'#C68B59',stroke:'#0F172A','stroke-width':4},hand);
 el('rect',{x:310,y:482,width:150,height:40,rx:12,fill:'#2563EB'},crm);T(crm,385,511,'CRM · Ana',24,{c:'#FFFFFF',f:'Space Mono',w:700});
 T(crm,310,580,'Quer a proposta',44,{a:'start'});T(crm,310,636,'até sexta',44,{a:'start',c:'#2563EB'});
 const cal=el('g',{transform:'translate(840,566)'},crm);el('rect',{x:-80,y:-76,width:160,height:150,rx:20,fill:'#FFFFFF',stroke:'#0F172A','stroke-width':5},cal);
 el('path',{d:'M-80,-56 Q-80,-76 -60,-76 L60,-76 Q80,-76 80,-56 L80,-24 L-80,-24 Z',fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},cal);
 T(cal,0,-38,'SEXTA',28,{f:'Space Mono',w:700});
 el('circle',{cx:0,cy:24,r:30,fill:'#10B981',stroke:'#0F172A','stroke-width':4},cal);el('path',{d:'M-12,24 L-3,33 L13,16',fill:'none',stroke:'#FFF','stroke-width':6,'stroke-linecap':'round','stroke-linejoin':'round'},cal);}
// Summary card content
const cSum=el('g',{opacity:0},UI);
{T(cSum,150,510,'Resumo de hoje · urgentes',40,{a:'start'});
 const rows=['Prazo: contestação','Intimação','Publicação no DJe'];
 rows.forEach((r,i)=>{const y=570+i*54;el('circle',{cx:170,cy:y-11,r:17,fill:'#F59E0B',stroke:'#0F172A','stroke-width':4},cSum);T(cSum,170,y-2,String(i+1),22,{f:'Space Mono',w:700});T(cSum,204,y,r,34,{a:'start',w:700});});
 el('rect',{x:150,y:694,width:780,height:40,rx:14,fill:'#DCFCE7'},cSum);T(cSum,540,723,'O resto você decide depois.',29,{c:'#047857',w:700});}
// Aguardando card
const IHEAD=flubber.interpolate(DP.head.replace(/(\d+),(\d+)/g,(m,a,b)=>a+','+(+b+60)),rr(110,330,860,280,34),{maxSegmentLength:6});
const cAg=el('g',{opacity:0},UI);
{el('rect',{x:140,y:350,width:300,height:46,rx:23,fill:'#F59E0B',stroke:'#0F172A','stroke-width':4},cAg);T(cAg,290,382,'Aguardando você',27,{});
 T(cAg,460,383,'· proposta da Ana',26,{a:'start',c:'#64748B',w:700});
 T(cAg,140,446,'Montei com a sua tabela:',34,{a:'start',w:700,c:'#334155'});
 T(cAg,140,502,'R$ 2.400 em 3 vezes. Envio?',44,{a:'start'});}
const bConf=el('g',{opacity:0,transform:'translate(730,528)'},UI);
const bConfR=el('rect',{x:-160,y:-6,width:320,height:72,rx:36,fill:'#10B981',stroke:'#0F172A','stroke-width':5},bConf);
const bConfT=T(bConf,0,42,'Confirmar',34,{c:'#FFFFFF'});
const bConfOk=T(bConf,0,42,'✓ Enviado',34,{c:'#FFFFFF',attrs:{opacity:0}});
const bRec=el('g',{opacity:0,transform:'translate(330,528)'},UI);
el('rect',{x:-150,y:-6,width:300,height:72,rx:36,fill:'#FFFFFF',stroke:'#0F172A','stroke-width':5},bRec);T(bRec,0,42,'Recusar',34,{c:'#334155'});
const spark=el('g',{opacity:0},UI);for(let i=0;i<10;i++){const a=i/10*Math.PI*2;el('path',{d:'M0,-14 L4,-4 L14,0 L4,4 L0,14 L-4,4 L-14,0 L-4,-4 Z',fill:i%2?'#F59E0B':'#10B981',transform:`translate(${Math.cos(a)*1},${Math.sin(a)*1})`,'data-a':a},spark);}
// plaques
function plaque(txt,y,w,col,tc){const g=el('g',{opacity:0},UI);
 el('path',{d:`M${540-w/2+60},${y-70} L${540-w/2+40},${y} M${540+w/2-60},${y-70} L${540+w/2-40},${y}`,stroke:'#0F172A','stroke-width':5},g);
 el('circle',{cx:540-w/2+60,cy:y-72,r:8,fill:'#0F172A'},g);el('circle',{cx:540+w/2-60,cy:y-72,r:8,fill:'#0F172A'},g);
 el('rect',{x:540-w/2+8,y:y+8,width:w,height:100,rx:22,fill:'#0F172A'},g);
 el('rect',{x:540-w/2,y:y,width:w,height:100,rx:22,fill:col,stroke:'#0F172A','stroke-width':6},g);
 T(g,540,y+64,txt,44,{c:tc});return g;}
const plOK=plaque('Nada importante sem o seu OK',520,800,'#F59E0B','#0F172A');
const plNight=plaque('Trabalha enquanto você dorme',520,800,'#F8FAFC','#1E3A8A');
// CTA
const CTA=$('ctaG');
const ctaCard=el('path',{d:'',fill:'#FFFFFF',stroke:'#0F172A','stroke-width':6},CTA);
const ctaC=el('g',{opacity:0},CTA);
{const ic=el('g',{transform:'translate(540,700)'},ctaC);el('rect',{x:-102,y:-94,width:204,height:204,rx:52,fill:'#0F172A'},ic);el('rect',{x:-110,y:-102,width:204,height:204,rx:52,fill:'#2563EB',stroke:'#0F172A','stroke-width':6},ic);
 el('rect',{x:-70,y:-52,width:124,height:92,rx:28,fill:'#0F172A'},ic);el('rect',{x:-44,y:-30,width:22,height:36,rx:11,fill:'#10B981'},ic);el('rect',{x:2,y:-30,width:22,height:36,rx:11,fill:'#10B981'},ic);el('path',{d:'M-26,16 Q-8,30 10,16',fill:'none',stroke:'#10B981','stroke-width':6,'stroke-linecap':'round'},ic);
 el('line',{x1:-8,y1:-102,x2:-8,y2:-126,stroke:'#0F172A','stroke-width':7,'stroke-linecap':'round'},ic);el('circle',{cx:-8,cy:-134,r:13,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},ic);
 T(ctaC,540,900,'meu-bot',104,{c:'#0F172A'});
 const btn=el('g',{id:'ctabtn',transform:'translate(540,1000)'},ctaC);el('rect',{x:-330,y:-46,width:660,height:100,rx:50,fill:'#0F172A'},btn);el('rect',{x:-330,y:-56,width:660,height:100,rx:50,fill:'#F59E0B',stroke:'#0F172A','stroke-width':5},btn);T(btn,0,9,'Testar grátis por 3 dias',46,{});
 const ok=el('g',{transform:'translate(540,1105)'},ctaC);el('circle',{cx:-232,cy:-12,r:20,fill:'#10B981',stroke:'#0F172A','stroke-width':4},ok);el('path',{d:'M-241,-12 L-234,-5 L-222,-19',fill:'none',stroke:'#FFF','stroke-width':4.5,'stroke-linecap':'round','stroke-linejoin':'round'},ok);T(ok,20,0,'Sem cartão de crédito',38,{w:700,c:'#334155'});
 T(ctaC,540,1196,'agentesgrok.com',44,{c:'#2563EB',f:'Space Mono',w:700});}
const CTA_RECT=rr(110,520,860,740,48);
const RAILR=[];for(let i=0;i<9;i++){const w=(900-80)/9;RAILR.push(rr(90+i*(w+10),286,w,10,5));}
const ICTA=flubber.combine(RAILR,CTA_RECT,{single:true,maxSegmentLength:10});
// rail html
const RAIL=[];for(let i=0;i<9;i++){const d=document.createElement('div');d.className='seg';const f=document.createElement('i');d.appendChild(f);$('rail').appendChild(d);RAIL.push({d,f});}

/* ================= TIMELINE ================= */
const ACTS=[
 {n:1,a:0,b:30,pill:'ATO 1 · O REINO CINZA',k:'ATO 1',v:'O Reino Cinza'},
 {n:2,a:30,b:40,pill:'ATO 2 · O CHAMADO',k:'ATO 2',v:'O Chamado'},
 {n:3,a:40,b:50,pill:'ATO 3 · A RECUSA',k:'ATO 3',v:'A Recusa'},
 {n:4,a:50,b:58,pill:'ATO 4 · O MENTOR',k:'ATO 4',v:'O Mentor'},
 {n:5,a:58,b:66,pill:'ATO 5 · A TRAVESSIA',k:'ATO 5',v:'A Travessia'},
 {n:6,a:66,b:86,pill:'ATO 6 · AS PROVAS',k:'ATO 6',v:'As Provas'},
 {n:7,a:86,b:96,pill:'ATO 7 · A PROVAÇÃO',k:'ATO 7',v:'A Provação'},
 {n:8,a:96,b:104,pill:'ATO 8 · A RECOMPENSA',k:'ATO 8',v:'A Recompensa'},
 {n:9,a:104,b:112,pill:'ATO 9 · O RETORNO',k:'ATO 9',v:'O Retorno'},
 {n:10,a:112,b:120.1,pill:'JORNADA COMPLETA',k:'',v:''}
];
const PAL={
 gray:{wall:'#2F3846',floor:'#252C38',dt:'#5B6472',df:'#4B5563',door:'#475569',hole:'#64748B',grid:0.9,dip:'#CBD5E1',clk:'#CBD5E1'},
 bright:{wall:'#EAF1FF',floor:'#C9D8F2',dt:'#3B82F6',df:'#2563EB',door:'#93C5FD',hole:'#DBEAFE',grid:0.6,dip:'#FFFFFF',clk:'#FFFFFF'},
 sunset:{wall:'#FFEFD9',floor:'#F6D5B0',dt:'#3B82F6',df:'#2563EB',door:'#FDBA74',hole:'#FED7AA',grid:0.5,dip:'#FFFFFF',clk:'#FFFFFF'},
 night:{wall:'#1C2A5E',floor:'#152050',dt:'#1D4ED8',df:'#1E3A8A',door:'#1E40AF',hole:'#172554',grid:0.7,dip:'#93C5FD',clk:'#93C5FD'}
};
const PALT=[[0,'gray'],[63.9,'bright'],[98.0,'sunset'],[103.6,'night']];
function palAt(t){let cur=PAL.gray,prev=null,k=1;for(let i=0;i<PALT.length;i++){const [pt,n]=PALT[i];if(t>=pt){prev=i>0?PAL[PALT[i-1][1]]:null;cur=PAL[n];k=i===1?1:clamp((t-pt)/0.8);}}
 if(!prev||k>=1)return cur;const o={};for(const key in cur)o[key]=typeof cur[key]==='number'?lerp(prev[key],cur[key],k):mix(prev[key],cur[key],k);return o;}

function setPart(p,tr){PG[p].setAttribute('transform',tr);SG[p].setAttribute('transform',tr);}
function scaleCount(t){let c=0;for(const s of SCALES){if(t>=s.arr+0.55&&!(t>=s.lv))c++;}return c;}

window.renderAt=function(t){
 const pal=palAt(t);
 A('wall',{fill:pal.wall});A('floor',{fill:pal.floor});A('bgall',{fill:t>=112?'#2563EB':pal.wall});O('grid',pal.grid);
 A('desk-top',{fill:pal.dt});A('desk-front',{fill:pal.df});A('doorp',{fill:pal.door});A('doorhole',{fill:pal.hole});
 A('dip1',{fill:pal.dip});A('dip2',{fill:pal.dip});A('clkface',{fill:pal.clk});
 // burst (travessia)
 if(t>=63&&t<64.6){A('burst',{r:(eio((t-63)/0.9)*2300).toFixed(1)});O('burst',1-clamp((t-63.9)/0.6));}else A('burst',{r:0});
 // sky
 let sky='#111827',night=1;
 if(t>=35.2&&t<47.5){const k=clamp((t-35.2)/1.4);sky=k<0.5?mix('#111827','#FDBA74',k*2):mix('#FDBA74','#9CA3AF',(k-0.5)*2);night=1-k;}
 else if(t>=47.5&&t<50.8){sky=mix('#9CA3AF','#1F2937',clamp((t-47.5)/1));night=0;}
 else if(t>=50.8&&t<98){sky=t<63.9?mix('#1F2937','#9CA3AF',clamp((t-50.8)/1)):'#93C5FD';night=0;}
 else if(t>=98&&t<103.6){sky=mix('#93C5FD','#FB923C',clamp((t-98)/1));night=0;}
 else if(t>=103.6){sky=mix('#FB923C','#0B1437',clamp((t-103.6)/0.8));night=clamp((t-103.6)/0.8);}
 A('sky',{fill:sky});A('moonCut',{fill:sky});O('moon',night);
 O('sun',t>=98&&t<104.4?win(t,98,104.4,0.6):0);A('sunc',{cy:(740+clamp((t-99)/5)*30).toFixed(1)});
 // clock
 let hrs=kf(t,[[0,23.8],[3.4,23.9],[7,24.2],[30,24.4],[30.5,22],[35,22.2],[35.6,31.5],[40,32.5],[50,40],[96,41],[98.6,42],[104,46]]);
 const spin=(t>7&&t<30)?(t-7)*40:0;
 A('clkH',{transform:`rotate(${(hrs*30+spin/12).toFixed(1)})`});A('clkM',{transform:`rotate(${((hrs%1)*360+spin).toFixed(1)})`});

 /* ---- camera ---- */
 let shx=0,shy=0;
 const shakes=[[2.15,0.8,12],[18.0,0.6,18],[23.6,0.8,16],[44.6,0.6,14],[91.0,0.4,8]];
 for(const [st,d,a] of shakes){if(t>=st&&t<st+d){const k=1-(t-st)/d;shx+=Math.sin(t*90)*a*k;shy+=Math.cos(t*77)*a*0.6*k;}}
 const cz=1+0.02*Math.sin(t*0.35);
 A('cam',{transform:`translate(${(540+shx).toFixed(2)},${(780+shy).toFixed(2)}) scale(${cz.toFixed(4)}) translate(-540,-720)`});
 O('cam',t<112?1:1-clamp((t-112)/0.5));
 O('blackout',Math.max(win(t,2.85,3.55,0.33),0));
 O('dim',Math.max(win(t,30.3,35.4,0.6)*0.42,win(t,47.2,50.9,0.7)*0.45));

 /* ---- hero ---- */
 const mood=kf(t,[[0,0],[51,0],[54,0.12],[63,0.3],[66,0.32],[84.5,0.82],[91,0.86],[92.5,1],[120,1]]);
 const stress=kf(t,[[0,1],[50,1],[54,0.6],[63,0.35],[84,0.05],[90,0],[120,0]]);
 const C=c=>mix(c[0],c[1],mood);
 const pal2={suit:C(['#5B6472','#1E40AF']),lap:C(['#4B5361','#1E3A8A']),tie:C(['#5F6368','#B72B35']),skin:C(['#B9B2AC','#E0B690']),hair:C(['#4A4F57','#382B21']),shirt:C(['#C4C8CE','#F4F6FA'])};
 A('h-suit',{fill:pal2.suit});A('h-lapL',{fill:pal2.lap});A('h-lapR',{fill:pal2.lap});A('h-tie',{fill:pal2.tie});A('h-shirt',{fill:pal2.shirt});A('h-armc',{stroke:pal2.suit});
 A('h-pL',{fill:pal2.lap});A('h-pR',{fill:pal2.lap});
 ['h-neck','h-earL','h-earR','h-face','h-lidL','h-lidR','h-hand'].forEach(i=>A(i,{fill:pal2.skin}));A('h-hair',{fill:pal2.hair});
 O('h-chkL',mood*0.5);O('h-chkR',mood*0.5);O('h-bagL',stress*0.9);O('h-bagR',stress*0.9);
 // pose: sleep 0..1, crouch, stand
 const sleep=Math.max(win(t,3.3,7.35,0.35),win(t,30.4,35.3,0.5),win(t,46.6,51.6,0.6));
 const crouch=t<3.2?1:0;
 const stand=Math.max(win(t,40.2,46.3,0.6),win(t,88.0,95.6,0.7),t>=99.2&&t<104?clamp((t-99.2)/0.5):0);
 const shock=Math.max(win(t,7.3,9.2,0.15),win(t,35.3,37,0.2),win(t,23.5,25,0.15),crouch,win(t,44.6,46,0.1));
 let hX=400,hY=1000+crouch*110+sleep*150-stand*70,hR=0;
 // ACT3 fight
 if(t>=42&&t<46.5){hX+=kf(t,[[42,0],[42.8,90],[44.5,90],[44.75,-40],[46.5,0]]);hR=kf(t,[[42,0],[42.8,-8],[44.5,-8],[44.75,14],[46.5,0]]);}
 // ACT8 walk
 let walk=0;if(t>=99.6){const k=clamp((t-99.6)/3.0);hX=lerp(400,975,k);walk=k>0&&k<1?1:0;}
 hY+=walk*Math.abs(Math.sin(t*9))*-8;
 TR('hero',hX,hY,0.9,hR);O('h-legs',(stand>0.3||t>=99)?1:0);
 O('hero',t>=102.6?1-clamp((t-102.6)/0.6):1);
 const slump=stress*(1-shock)*(1-stand);
 const headR=sleep*62-4*slump+Math.sin(t*1.7)*1.2*mood;
 A('hero-head',{transform:`translate(${(sleep*30).toFixed(1)},${(slump*12+sleep*60).toFixed(2)}) rotate(${headR.toFixed(2)},0,-235)`});
 A('h-tie',{transform:`rotate(${(stress*14*(1-sleep)).toFixed(1)},0,-198)`});
 const lg=walk*Math.sin(t*9)*22;A('h-legL',{transform:`rotate(${lg.toFixed(1)},-72,50)`});A('h-legR',{transform:`rotate(${(-lg).toFixed(1)},72,50)`});
 let look=kf(t,[[0,6],[3,6],[7.3,-6],[10,8],[12.5,8],[13,-4],[16,-4],[16.5,-8],[20,-6],[20.5,-8],[25,-8],[25.4,10],[30,10],[37,0],[51.8,0],[52.3,10],[57,10],[58.2,6],[66,6],[66.5,-8],[70,-8],[70.4,-10],[74,-8],[74.4,4],[86,4],[86.4,-6],[92,-6],[96,6],[120,6]]);
 A('h-eyeL',{cx:-36+look,r:10+shock*3});A('h-eyeR',{cx:36+look,r:10+shock*3});
 const bph=(t+0.7)%3.9;const blink=bph<0.14?Math.sin(bph/0.14*Math.PI):0;
 const lid=clamp(Math.max(0.5*slump*(1-shock),blink,sleep>0.5?1:0));
 A('h-lidL',{height:(lid*30).toFixed(1)});A('h-lidR',{height:(lid*30).toFixed(1)});
 A('h-llL',{y1:-341+lid*30,y2:-341+lid*30});A('h-llR',{y1:-341+lid*30,y2:-341+lid*30});O('h-llL',lid>0.12?1:0);O('h-llR',lid>0.12?1:0);
 const worried=Math.max(stress*12,shock*16)*(1-mood);
 A('h-browL',{transform:`translate(0,${(-shock*10-mood*4).toFixed(1)}) rotate(${(-worried).toFixed(1)},-58,-364)`});
 A('h-browR',{transform:`translate(0,${(-shock*10-mood*4).toFixed(1)}) rotate(${(worried).toFixed(1)},58,-364)`});
 const mc=lerp(-14,28,mood)*(1-shock);A('h-mouth',{d:`M-32,-262 Q0,${(-262+mc).toFixed(1)} 32,-262`});
 O('h-mouth',shock>0.5?0:1);O('h-mouthO',shock>0.5?1:0);
 const swv=stress*(1-sleep);const sp=(t*0.9)%1;
 O('h-sweat',swv*(sp<0.85?1:1-(sp-0.85)/0.15));A('h-sweat',{transform:`translate(-86,${(-372+sp*60).toFixed(1)}) scale(0.8)`});
 const sp2=(t*0.9+0.5)%1;O('h-sweat2',swv*(sp2<0.85?1:1-(sp2-0.85)/0.15));A('h-sweat2',{transform:`translate(92,${(-380+sp2*60).toFixed(1)}) scale(0.7)`});
 // arm + stapler sword
 let armOn=Math.max(win(t,40.6,44.7,0.3),win(t,88.8,95.6,0.4)),armA=0;
 if(t<46){armA=kf(t,[[40.6,-10],[41.6,-150],[42.6,-160],[42.9,-75],[43.2,-155],[43.5,-70],[43.8,-160],[44.1,-75],[44.5,-150]]);}
 else{const sh=[400+150*0.9,930+60-150*0.9-60];const tg=[730,560-60];const ang=Math.atan2(-(tg[0]-sh[0]),(tg[1]-sh[1]))*180/Math.PI;
  armA=kf(t,[[88.8,-10],[89.8,-165],[90.6,-172],[91.0,ang],[93.5,ang],[94.4,-30],[95.6,-10]]);}
 O('h-arm',armOn);A('h-arm',{transform:`translate(150,-150) rotate(${armA.toFixed(1)})`});
 O('h-gleam',0.3+0.5*Math.max(win(t,41.5,42.6,0.3),win(t,89.8,90.6,0.3)));
 // flying stapler after swat
 // sleep paper
 O('sleeppaper',sleep>0.05?1:0);
 // zzz
 const zon=Math.max(win(t,4,7.2,0.3),win(t,31,35.2,0.3),win(t,47.6,50.8,0.3));
 ZZ.forEach((z,i)=>{const ph=((t*0.6)+i/3)%1;A(z,{x:(500+ph*60+i*14).toFixed(1),y:(880-ph*130).toFixed(1)});O(z,zon*Math.sin(ph*Math.PI));});

 /* ---- dragon ---- */
 const assembled=t>=1.9&&t<3.1;
 const dsc=t<3.2?1:kf(t,[[9,0.9],[30,1.0],[40,1.0],[46,1.08],[50,1.08],[54,0.97],[66,0.95]]);
 const dbob=Math.sin(t*1.6)*6;
 let dRot=t>=53.6&&t<58?-5*win(t,53.6,58,0.6):0;
 const dT=`translate(720,${(700+dbob).toFixed(1)}) rotate(${dRot.toFixed(2)}) scale(${dsc.toFixed(4)}) translate(-720,-700)`;
 A('dragon',{transform:dT});A('dtail-front',{transform:dT});
 A('dshadow',{transform:`translate(-150,-40) translate(720,1150) scale(${(1.45*dsc).toFixed(3)}) translate(-720,-1150) ${''}`});
 // part fractions
 const present={};PARTS.forEach(p=>present[p]=[0,0]);
 for(const s of SCALES){present[s.p][1]++;
  let vis=0,x=s.x,y=s.y,rot=s.r,sc=1;
  if(t<3.2){ if(t>=s.hook){vis=clamp((t-s.hook)/0.12);sc=eback((t-s.hook)/0.25);} if(t>2.95){vis*=1-clamp((t-2.95)/0.2);} }
  else if(t>=s.arr&&!(t>=s.lv+0.75)){
   const k=clamp((t-s.arr)/0.55);
   if(k<1){const sx=605+(s.rk-0.5)*120,sy=905;x=quad(sx,(sx+s.x)/2,s.x,eo(k));y=quad(sy,Math.min(sy,s.y)-120,s.y,eo(k));rot=s.r+(1-k)*200;}
   vis=1;
   if(t>=s.lv){const q=clamp((t-s.lv)/0.75);const tx=606,ty=890;
    if(s.p==='head'||s.p==='jaw'){x=lerp(s.x,lerp(140,940,s.rk),eio(q));y=lerp(s.y,400,eio(q));vis=1-q;}
    else{x=quad(s.x,(s.x+tx)/2+60,tx,eio(q));y=quad(s.y,Math.min(s.y,ty)-140,ty,eio(q));sc=1-0.6*q;vis=q<0.85?1:(1-q)/0.15;}
    rot=s.r+q*300;}
  }
  if(vis>0.5&&t>=3.2&&t>=s.arr+0.55&&!(t>=s.lv))present[s.p][0]++;
  if(t<3.2&&vis>0.5)present[s.p][0]++;
  s.g.setAttribute('opacity',vis.toFixed(2));
  if(vis>0)s.g.setAttribute('transform',`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(3)})`);
 }
 // silhouettes
 let totalFrac=0;
 PARTS.forEach(p=>{let f=present[p][1]?present[p][0]/present[p][1]:0;
  if(p==='jaw')f=present.head[1]?present.head[0]/present.head[1]:0;
  if(t<3.2)f=t>=1.9?1:0;
  if(t>=88.0)f=0;
  O(PS[p],f);O(SS[p],f);totalFrac+=f/PARTS.length;});
 O('dragon',1);O('dtail-front',1);
 O('dshadow',totalFrac*0.24);
 // eye etc
 const headOn=t<3.2?(t>=1.9&&t<3.0?1:0):(present.head[1]?present.head[0]/present.head[1]:0)*(t<88.0?1:0);
 O(dEye,headOn);O(tagG,t>=9.3&&t<86.2?clamp((t-9.3)/0.4):0);
 const cnt=t<66?Math.round(112*clamp(scaleCount(t)/NS_)):Math.max(0,Math.round(112*(1-clamp((t-66.4)/18.4))));
 tagTxt.textContent='não lidos: '+cnt;
 A(dBrow,{d:t>=54?'M500,466 L548,460':'M500,458 L548,468'});
 A(pupil,{ry:t>=54?5:9});A(eyeGlow,{r:(22+Math.sin(t*6)*4).toFixed(1)});
 // jaw/roar
 let jaw=0;
 jaw=Math.max(win(t,2.05,3.0,0.15)*30,win(t,11.9,12.6,0.15)*22,win(t,44.4,45.4,0.15)*32,win(t,53.6,55,0.2)*12);
 for(let i=0;i<4;i++)jaw=Math.max(jaw,win(t,12.35+i*0.8,12.85+i*0.8,0.12)*26);
 setPart('jaw',`rotate(${(-jaw).toFixed(1)},562,520)`);O(mouthIn,headOn*clamp(jaw/8));
 setPart('head',`rotate(${(jaw*0.25).toFixed(1)},600,540)`);
 // jaw moves with head: put jaw rotate relative too
 setPart('jaw',`rotate(${(jaw*0.25).toFixed(1)},600,540) rotate(${(-jaw).toFixed(1)},562,520)`);
 mouthIn.setAttribute('transform',`rotate(${(jaw*0.25).toFixed(1)},600,540)`);
 const flap=Math.sin(t*3.2)*6+(t>=44.3&&t<45.2?-30*win(t,44.3,45.2,0.2):0);
 setPart('wing',`rotate(${flap.toFixed(1)},700,580)`);
 let tail=Math.sin(t*1.3)*4;
 if(t>=16.8&&t<19.2)tail=kf(t,[[16.8,0],[17.7,-38],[18.0,6],[18.4,0],[19.2,0]]);
 setPart('tail',`rotate(${tail.toFixed(1)},805,740)`);
 // hook morph
 const mk=t>=0.95&&t<1.95?eio((t-0.95)/0.95):-1;
 PARTS.forEach(p=>{if(mk>=0){A(MP[p],{d:MORPH[p](mk)});O(MP[p],1);}else O(MP[p],0);});
 // laptop inbox swell
 const sw=t<1.0?eback(t/0.9):0;const swS=1+0.7*sw+0.05*Math.sin(t*30)*sw;
 A('lapinbox',{transform:`translate(606,890) scale(${(t<1.0?swS:1).toFixed(3)}) translate(-606,-890)`});
 O('lapinbox',(t<1.0||t>=3.3)&&t<62.8?1:0);
 $('lapcount').textContent=t<1?'112':(t<7.6?'3':(t<62?String(Math.min(99,3+Math.round(clamp((t-7.6)/3)*96))):'0'));
 if(t>=62){$('lapcount').textContent='';}
 O('lapbadge',t<62?1:0);
 O('lapbot',t>=62.8?1:0);A('lapscr',{fill:t>=62.8?'#DBEAFE':'#1E293B'});

 /* ---- tower ---- */
 let nSl=t<3.3?20:(t<20?8:Math.min(36,8+Math.floor((t-20)/0.13)));
 if(t>=23.6)nSl=36;
 const sway=t>=21.5&&t<23.6?Math.sin((t-21.5)*7)*clamp((t-21.5)/2)*7:0;
 SLABS.forEach((s,i)=>{const on=i<nSl;let x=300+s.off,y=948-i*14,r=0,op=on?1:0;
  if(t<23.6){const ad=20+(i-8)*0.13;if(i>=8&&t>=20&&t<ad+0.25&&t>=3.3){y-=(1-clamp((t-ad)/0.25))*120;}
   const a=sway*Math.PI/180;const dy=-(948-y);x=300+(x-300)*Math.cos(a)-dy*Math.sin(a);y=948+dy*Math.cos(a)+(x-300)*0; r=sway;}
  else if(t<78){const k=clamp((t-23.6-s.d)/0.7);const sx=300+s.off+(948-y)*0.2,sy=y;x=lerp(sx,s.fx,eo(k));y=quad(sy,sy-80,s.fy,k);r=lerp(0,s.fr,k);}
  else{const k=clamp((t-78-i*0.04)/0.6);const ti=i%12;x=lerp(s.fx,300+s.off*0.3,eio(k));y=lerp(s.fy,948-ti*14,eio(k));r=lerp(s.fr,0,eio(k));op=i<12?1:1-k;}
  s.g.setAttribute('opacity',op);s.g.setAttribute('transform',`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${r.toFixed(1)})`);});

 /* ---- mound of emails ---- */
 let mh=kf(t,[[7.6,0],[9.4,1],[12.6,0.35],[78,0.35],[80,0]]);if(t<7.6)mh=0;
 O('mound',mh>0.01?1:0);
 if(mh>0.01){const rx=200*Math.sqrt(mh),ry=150*mh;A('moundp',{d:`M${606-rx},962 C${606-rx},${962-ry*1.3} ${606+rx},${962-ry*1.3} ${606+rx},962 Z`});A('moundenv',{transform:`translate(606,962) scale(${Math.sqrt(mh).toFixed(3)},${mh.toFixed(3)}) translate(-606,-962)`});}
 // email cards
 EC.forEach((e,i)=>{const t0=7.4+i*0.55,k=clamp((t-t0)/1.0);if(t<t0||k>=1){O(e.g,0);return;}
  const x=quad(200,430,606,eo(k)),y=quad(650,330,880,eio(k));
  const s=k<0.85?1:1-(k-0.85)/0.15*0.8;O(e.g,k<0.1?k/0.1:1);TR(e.g,x,y,s,(1-k)*-8);});
 ENVF.forEach(e=>{const k=clamp((t-e.t0)/0.9);if(t<e.t0||k>=1){O(e.g,0);return;}O(e.g,1);TR(e.g,quad(190,400,606+e.dx,k),quad(650,560,910,k),1,e.r*k);});

 /* ---- landline ---- */
 const ring=Math.max(win(t,12.6,16.2,0.1),win(t,26,29.5,0.1));
 A('llhand',{transform:`translate(0,${(-Math.abs(Math.sin(t*40))*8*ring).toFixed(1)}) rotate(${(Math.sin(t*50)*6*ring).toFixed(1)})`});
 O('llring',ring*(Math.sin(t*20)>0?1:0.3));O('landline',t<66?1:1-clamp((t-66)/0.4));
 O('pot',t>=70?clamp((t-70)/0.4):0);A('pot',{transform:`translate(178,948) scale(${t>=70?eback((t-70)/0.4).toFixed(3):1})`});

 /* ---- boletos & coffee ---- */
 BOL.forEach((b,i)=>{let op=0,x=0,y=0,r=0,sc=1;const t0=16.3+i*0.18;
  if(t>=t0&&t<70.8+i*0.5){op=1;const k=clamp((t-t0)/0.5);
   if(t<19.4){const ang=b.ph+(t-t0)*2.4;x=lerp(250,540+Math.cos(ang)*330,eo(k));y=lerp(1030,700+Math.sin(ang*1.3)*190,eo(k));r=Math.sin(ang*2)*25;}
   else{const ang=b.ph+(19.4-t0)*2.4;const k2=clamp((t-19.4)/0.6);x=lerp(540+Math.cos(ang)*330,b.lx,eio(k2));y=lerp(700+Math.sin(ang*1.3)*190,b.ly-30,eio(k2));r=lerp(Math.sin(ang*2)*25,b.lr,k2);sc=lerp(1,0.6,k2);}}
  if(t>=70.2+i*0.55-0.01&&t<71+i*0.55){}
  // collect into pot
  const tc=70.8+i*0.5;
  if(t>=tc&&t<tc+0.6){op=1;const k=clamp((t-tc)/0.6);x=quad(b.lx,(b.lx+178)/2,178,eio(k));y=quad(b.ly-30,620,870,eio(k));sc=0.6;r=b.lr*(1-k);O(b.coin,clamp((k-0.3)/0.3));}
  else O(b.coin,0);
  O(b.g,op);if(op)TR(b.g,x,y,sc,r);});
 COINS.forEach((c,i)=>O(c,t>=70.8+i*0.5+0.6?1:0));
 const tip=t>=18.0?kf(t,[[18.0,0],[18.25,95],[78.5,95],[79.2,0]]):0;
 A('mugi',{transform:`rotate(${tip.toFixed(1)},24,0)`});
 const spk=t>=18.15?eo((t-18.15)/1.2):0;const spo=t>=78.3?1-clamp((t-78.3)/1.0):1;
 if(spk>0&&spo>0){A('spill',{d:ISPILL(spk)});O('spill',spo);}else O('spill',0);
 O('lunch',t>=25?1:0);

 /* ---- door, Ana, neighbor ---- */
 const dOpen=Math.max(win(t,24.9,30.4,0.4),win(t,50.2,52.8,0.4),win(t,64.2,66.2,0.4),win(t,98.8,103.8,0.4));
 A('doorpanel',{transform:`translate(1045,0) scale(${(1-0.82*dOpen).toFixed(3)},1) translate(-1045,0)`});
 A('doorglow',{r:(win(t,50.0,53.5,0.5)*260).toFixed(1)});
 const anaOn=win(t,25.2,30.2,0.35);O(ANA.g,anaOn);TR(ANA.g,957,975+Math.abs(Math.sin(t*7))*-6*anaOn,0.56,0);
 O(anaBang,anaOn);const bs=lerp(0.6,1.5,clamp((t-25.6)/3.8))*(1+0.08*Math.sin(t*14));TR(anaBang,957,745-bs*20,bs,0);
 A(ANA.mouth,{d:'M-30,-250 Q0,-272 30,-250'});O(ANA.brows,1);A(ANA.arm,{transform:'translate(130,-140) rotate(20)'});
 // neighbor
 let nbOn=0,nbX=957,nbWalk=0,nbArm=20;
 if(t>=50.4&&t<66.2){nbOn=Math.min(clamp((t-50.4)/0.4),1-clamp((t-65.6)/0.6));
  nbX=kf(t,[[50.6,960],[52.6,775],[64.4,775],[65.8,960]]);nbWalk=(t>50.6&&t<52.6)||(t>64.4&&t<65.8)?1:0;
  nbArm=kf(t,[[52.6,20],[53.2,150],[56.5,150],[57.2,20]]);}
 if(t>=98.6&&t<103.4){nbOn=Math.min(clamp((t-98.6)/0.4),1-clamp((t-102.8)/0.6));nbX=lerp(960,1010,clamp((t-102)/1));nbArm=150+Math.sin(t*8)*18;}
 O(NB.g,nbOn);TR(NB.g,nbX,915+nbWalk*Math.abs(Math.sin(t*9))*-8,0.82,0);
 const nl=nbWalk*Math.sin(t*9)*22;A(NB.legL,{transform:`rotate(${nl.toFixed(1)},-66,50)`});A(NB.legR,{transform:`rotate(${(-nl).toFixed(1)},66,50)`});
 A(NB.arm,{transform:`translate(-150,-140) rotate(${(-nbArm).toFixed(1)})`});
 const lapH=t>=50.4&&t<54.6?1:0;O(nbLap,lapH);
 A(nbLap,{transform:`translate(${(-60).toFixed(0)},-90)`});O(nbGlow,0.8+0.2*Math.sin(t*5));
 // mentor glow on desk laptop
 /* ---- agents ---- */
 const AGP=[ // per agent: keyframes [t,x,y,s]
  [[63.2,606,890,0.05],[64.0,300,640,0.5],[67,300,640,0.5],[67.6,470,700,0.5],[70.2,470,700,0.5],[70.8,95,650,0.45],[82,95,650,0.45],[83,180,860,0.42],[104,170,840,0.42],[112,170,840,0.42]],
  [[63.6,606,890,0.05],[64.4,820,700,0.5],[70,820,700,0.5],[70.6,330,760,0.5],[74,330,760,0.5],[74.6,840,860,0.45],[104,840,860,0.45],[105,560,780,0.45],[112,560,780,0.45]],
  [[64.0,606,890,0.05],[64.8,950,860,0.5],[74,950,860,0.5],[74.6,760,700,0.48],[78,760,700,0.48],[78.6,980,900,0.45],[104,980,900,0.45],[105,760,880,0.42],[112,760,880,0.42]],
  [[64.4,606,890,0.05],[65.2,640,760,0.5],[78,640,760,0.5],[78.4,420,1080,0.5],[81.5,420,1080,0.5],[82.4,960,640,0.45],[104,960,640,0.45],[105,330,760,0.45],[112,330,760,0.45]]
 ];
 AG.forEach((a,i)=>{const P=AGP[i];if(t<P[0][0]||t>=96.2&&t<104.2||t>=112.3){O(a.g,0);return;}
  let j=0;while(j<P.length-1&&t>P[j+1][0])j++;const p0=P[j],p1=P[Math.min(j+1,P.length-1)];const k=p1===p0?1:clamp((t-p0[0])/(p1[0]-p0[0]));
  const e=eio(k);const x=lerp(p0[1],p1[1],e),y=lerp(p0[2],p1[2],e)-Math.sin(k*Math.PI)*(Math.abs(p1[1]-p0[1])>40?120:0),s=lerp(p0[3],p1[3],e);
  const bob=Math.sin(t*4+i)*6;O(a.g,t<96.2?1:clamp((t-104.2)/0.4));TR(a.g,x,y+bob,s,Math.sin(t*3+i)*3);
  A(a.arm,{transform:`rotate(${(Math.sin(t*8+i)*14).toFixed(1)},52,84)`});
  const bl=((t+i*0.7)%3.3)<0.12?0.2:1;A(a.eL,{transform:`translate(0,-14) scale(1,${bl}) translate(0,14)`});A(a.eR,{transform:`translate(0,-14) scale(1,${bl}) translate(0,14)`});});

 /* ---- mini dragon -> envelope (ACT8) ---- */
 if(t>=96.3&&t<99.2){O(miniG,clamp((t-96.3)/0.3));const k=eio((t-97.0)/0.8);A(miniP,{d:t<97?MINI_D:IMINI(k)});A(miniP,{fill:t<97?'#CBD5E1':mix('#CBD5E1','#F8FAFC',k)});O(miniFace,1-clamp((t-97)/0.4));
  const fk=clamp((t-97.8)/0.4);O(miniFlap,t>=97.8?1:0);A(miniFlap,{transform:`translate(0,-58) scale(1,${(1-2*fk).toFixed(3)}) translate(0,58)`});O(miniSeal,t>=98.2?1:0);
  const fl=clamp((t-98.4)/0.8);const mx=quad(720,500,180,eio(fl)),my=quad(850,600,660,eio(fl));
  TR(miniG,mx,my,lerp(1.15,0.3,fl)*(t<96.6?eback((t-96.3)/0.3):1),fl*-20);if(fl>0.9)O(miniG,(1-fl)*10);}else O(miniG,0);

 /* ================= UI ================= */
 // whatsapp bubbles
 WAB.forEach((b,i)=>{const t0=12.4+i*0.8;let op=0,x,y,s=1;const [bx,by]=WAPOS[i],[sx,sy]=WASTK[i];
  const mouth=[470,570];
  if(t>=t0&&t<70){op=1;const k=clamp((t-t0)/0.5);x=lerp(mouth[0],bx,eo(k));y=lerp(mouth[1],by,eo(k));s=lerp(0.2,1,eback(k));
   if(t>=16.4){const k2=clamp((t-16.4-i*0.1)/0.6);x=lerp(bx,sx,eio(k2));y=lerp(by,sy,eio(k2));s=lerp(1,0.42,eio(k2));op=lerp(1,0.85,k2);}
   if(t>=67.3){const k3=clamp((t-67.3-i*0.1)/0.6);x=lerp(sx,bx,eio(k3));y=lerp(sy,by,eio(k3));s=lerp(0.42,1,eio(k3));op=1;}
   if(t>=70.0){const k4=clamp((t-70.0-i*0.08)/0.45);const ax=470,ay=760;x=lerp(bx,ax,ei(k4));y=lerp(by,ay,ei(k4));s=lerp(1,0.1,ei(k4));op=1-k4;}
  }
  O(b.g,op);if(op>0)TR(b.g,x,y,s,0);O(b.ck,t>=68.7+i*0.3?1:0);
  if(t>=68.7+i*0.3)A(b.ck,{transform:`translate(${b.w/2-6},-30) scale(${eback((t-68.7-i*0.3)/0.3).toFixed(3)})`});});
 O(reply,win(t,67.8,70.1,0.3));TR(reply,560,700,eback((t-67.8)/0.35),0);
 // phone (ACT2)
 const phOn=win(t,30.9,39.7,0.4);O(PH,phOn);
 A(PH,{transform:`translate(540,820) scale(${lerp(0.15,1,eback((t-30.9)/0.6)).toFixed(3)}) translate(-540,-820) translate(${(t>=31.2&&t<32.6?Math.sin(t*70)*5:0).toFixed(1)},0)`});
 const flip=clamp((t-35.2)/0.4);O(phTime1,1-flip);O(phTime2,flip);O(phDay,1-flip);O(phDay2,flip);O(ntf1,1-flip);O(ntf2,flip);
 A(ntf2,{transform:`translate(0,${((1-eback((t-35.4)/0.4))*-30).toFixed(1)})`});
 O(pill1,win(t,31.8,35.2,0.3));O(pill2,win(t,35.8,39.7,0.3));
 // morph cards
 let cb=null;
 if(t>=53.8&&t<62.9){const k=t<54.6?eio((t-53.8)/0.8):(t>=62.3?1-eio((t-62.3)/0.6):1);cb=ICARD_A(k);}
 else if(t>=82.0&&t<86.2){const k=t<82.8?eio((t-82)/0.8):(t>=85.6?1-eio((t-85.6)/0.6):1);cb=ICARD_S(k);}
 else if(t>=87.4&&t<92.9){const k=t<88.3?eio((t-87.4)/0.9):1;cb=IHEAD(k);if(t>=92.3){cb=IHEAD(1-eio((t-92.3)/0.6));}}
 if(cb){A(cardBg,{d:cb});O(cardBg,1);A(cardSh,{d:cb,transform:'translate(8,8)'});O(cardSh,1);A(cardBg,{fill:t>=87.4&&t<88.3?mix('#3B4656','#FFFFFF',clamp((t-87.4)/0.9)):'#FFFFFF'});}else{O(cardBg,0);O(cardSh,0);}
 O(cMent,win(t,54.5,58.2,0.3));O(cPr,win(t,58.4,62.5,0.3));
 O(cSum,win(t,82.7,85.7,0.25));O(crm,win(t,74.4,78.2,0.3));A(crm,{transform:`translate(540,560) scale(${(t<78?eback((t-74.4)/0.4):1).toFixed(3)}) translate(-540,-560)`});
 A('anahand',{transform:`translate(50,20) rotate(${(Math.sin(t*9)*22).toFixed(1)},0,20)`});
 // typing
 const full=PR_L1+PR_L2;const nch=Math.floor(clamp((t-58.9)/3.0)*full.length);
 const s1=full.slice(0,Math.min(nch,PR_L1.length)),s2=nch>PR_L1.length?full.slice(PR_L1.length,nch):'';
 pr1.textContent=s1;pr2.textContent=s2;
 const cl=nch>PR_L1.length?pr2:pr1;let cw=0;try{cw=cl.getComputedTextLength();}catch(e){}
 A(caret,{x:(168+cw+4).toFixed(1),y:nch>PR_L1.length?606:552});O(caret,(Math.floor(t*3)%2===0||t<62)&&t<62.2?1:0);
 A(sendB,{transform:`translate(886,510) scale(${(t>=62.1&&t<62.5?0.85:1)})`});
 // aguardando
 O(cAg,t>=88.2&&t<92.4?Math.min(clamp((t-88.2)/0.3),1-clamp((t-92.1)/0.25)):0);
 const bOn=t>=88.4&&t<92.4?Math.min(clamp((t-88.4)/0.3),1-clamp((t-92.1)/0.25)):0;O(bConf,bOn);O(bRec,bOn*(t>=91?1-clamp((t-91)/0.4)*0.6:1));
 const press=t>=91&&t<91.25?0.9:1;A(bConf,{transform:`translate(730,528) scale(${press})`});
 O(bConfT,t>=91.2?0:1);O(bConfOk,t>=91.2?1:0);A(bConfR,{fill:t>=91.2?'#059669':'#10B981'});
 if(t>=91&&t<92.2){O(spark,1-clamp((t-91.6)/0.6));const r=eo((t-91)/0.6)*150;[...spark.children].forEach(c=>{const a=+c.getAttribute('data-a');c.setAttribute('transform',`translate(${(730+Math.cos(a)*r*1.4).toFixed(1)},${(560+Math.sin(a)*r*0.8).toFixed(1)})`);});}else O(spark,0);
 // plaques
 O(plOK,t>=92.5&&t<96?Math.min(1,1-clamp((t-95.6)/0.4)):0);
 A(plOK,{transform:`translate(0,${(t>=92.5?(1-eback((t-92.5)/0.5))*-260:0).toFixed(1)})`});
 O(plNight,t>=105&&t<112?Math.min(clamp((t-105)/0.3),1-clamp((t-111.6)/0.4)):0);
 A(plNight,{transform:`translate(0,${((1-eback((t-105)/0.5))*-260).toFixed(1)})`});
 // When aguardando card shows, plaque OK sits below card area: shift to y 770
 // CTA
 if(t>=112.4){O('ctaG',1);const k=eio((t-112.4)/1.2);A(ctaCard,{d:ICTA(k)});A(ctaCard,{fill:mix('#F59E0B','#FFFFFF',k)});
  O(ctaC,clamp((t-113.4)/0.5));A(ctaC,{transform:`translate(540,900) scale(${lerp(0.94,1,eo((t-113.4)/0.6)).toFixed(3)}) translate(-540,-900)`});
  const btn=$('ctabtn');btn.setAttribute('transform',`translate(540,1000) scale(${(1+0.03*Math.sin(t*6)).toFixed(3)})`);}
 else O('ctaG',0);
 $('rail').style.opacity=t>=112.4?0:1;

 /* ---- HTML overlays ---- */
 let ai=0;for(let i=0;i<ACTS.length;i++)if(t>=ACTS[i].a)ai=i;const act=ACTS[ai];
 const dark=t<63.9||(t>=103.6&&t<112), cta=t>=112;
 $('acttxt').textContent=act.pill;$('counter').textContent=act.n<=9?`${act.n} / 9`:'9 / 9';
 const pill=$('actpill'),ctr=$('counter');
 if(cta){pill.style.background='#FFFFFF';pill.style.color='#0F172A';pill.style.borderColor='#0F172A';pill.style.boxShadow='5px 5px 0 #0F172A';ctr.style.background='#1D4ED8';ctr.style.color='#FFFFFF';}
 else if(dark){pill.style.background='#0F172A';pill.style.color='#F8FAFC';pill.style.borderColor='#3B82F6';pill.style.boxShadow='5px 5px 0 #0B0F19';ctr.style.background='#0F172A';ctr.style.color='#93C5FD';}
 else{pill.style.background='#FFFFFF';pill.style.color='#0F172A';pill.style.borderColor='#0F172A';pill.style.boxShadow='5px 5px 0 #0F172A';ctr.style.background='#DBEAFE';ctr.style.color='#1E3A8A';}
 RAIL.forEach((r,i)=>{const A_=ACTS[i];r.d.style.background=dark?'#475569':'#CBD5E1';
  const p=clamp((t-A_.a)/(A_.b-A_.a));r.f.style.width=(p*100).toFixed(1)+'%';r.f.style.background=(t>=A_.b)?'#10B981':'#F59E0B';});
 const bA=ai<9?act:null;
 if(bA){const ba=bA.n===1?-1:bA.a+0.1, be=bA.n===1?2.7:bA.a+2.2;
  const bo=t<ba||t>be?0:Math.min(bA.n===1?1:clamp((t-ba)/0.3),clamp((be-t)/0.3));
  $('bk').textContent=bA.k;$('bv').textContent=bA.v;
  const s=bA.n===1?1:lerp(0.85,1,eback((t-ba)/0.4));
  $('banner').style.opacity=bo.toFixed(3);$('banner').style.transform=`translateX(-50%) translateY(${((1-bo)*-14).toFixed(1)}px) scale(${s.toFixed(3)})`;
 } else $('banner').style.opacity=0;
};
window.renderAt(0);
