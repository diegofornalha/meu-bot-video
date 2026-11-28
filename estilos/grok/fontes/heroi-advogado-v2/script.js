const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const eo=k=>1-Math.pow(1-clamp(k),3);
const eio=k=>{k=clamp(k);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
const eback=k=>{k=clamp(k);const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(k-1,3)+c1*Math.pow(k-1,2)};
function win(t,a,b,f=0.45){if(t<a||t>b)return 0;return Math.min(clamp((t-a)/f),clamp((b-t)/f));}
function hx(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
function mix(c1,c2,k){const a=hx(c1),b=hx(c2);k=clamp(k);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*k).toString(16).padStart(2,'0')).join('')}
function kf(t,arr){if(t<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++){if(t<=arr[i][0]){const[t0,v0]=arr[i-1],[t1,v1]=arr[i];return lerp(v0,v1,eio((t-t0)/(t1-t0)))}}return arr[arr.length-1][1]}
function kfv(t,arr){if(t<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++){if(t<=arr[i][0]){const[t0,v0]=arr[i-1],[t1,v1]=arr[i];const k=eio((t-t0)/(t1-t0));return v0.map((v,j)=>lerp(v,v1[j],k))}}return arr[arr.length-1][1]}
function A(id,attrs){const e=typeof id==='string'?$(id):id;for(const k in attrs)e.setAttribute(k,attrs[k]);}
function O(id,v){(typeof id==='string'?$(id):id).setAttribute('opacity',clamp(v).toFixed(3));}
function TR(id,x,y,s=1,r=0){(typeof id==='string'?$(id):id).setAttribute('transform',`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)}) scale(${Math.max(0.0001,s).toFixed(4)})`);}
function el(tag,attrs,parent,html){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html)e.innerHTML=html;if(parent)parent.appendChild(e);return e;}
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};

/* ---------- generated content (same as v1, minus texts) ---------- */
const STK=[];
['L','R'].forEach((side,si)=>{const cx=si===0?215:865;const arr=[];
 for(let i=0;i<24;i++){const off=(rnd()-0.5)*16;const g=el('g',{},$('stacks'));
  el('rect',{x:cx-75+off,y:932-i*13,width:150,height:14,rx:3,fill:i%2?'#E2E8F0':'#F8FAFC',stroke:'#0F172A','stroke-width':3.5},g);
  arr.push(g);}STK.push(arr);});
const FALL=[];for(let i=0;i<5;i++){const g=el('g',{opacity:0},$('fall'));el('rect',{x:-75,y:-8,width:150,height:16,rx:3,fill:'#F8FAFC',stroke:'#0F172A','stroke-width':3.5},g);FALL.push(g);}
for(let i=0;i<6;i++){const a=i/6*Math.PI*2;el('path',{d:'M0,-16 L4,-4 L16,0 L4,4 L0,16 L-4,4 L-16,0 L-4,-4 Z',transform:`translate(${Math.cos(a)*215},${Math.sin(a)*215})`},$('sparks'));}
const GAV=[];
for(let i=0;i<5;i++){const cx=196+i*172;
 if(i>0)el('line',{x1:cx-86,y1:372,x2:cx-86,y2:520,stroke:'#E2E8F0','stroke-width':4},$('a7days'));
 el('circle',{cx:cx,cy:388,r:9,fill:'#CBD5E1'},$('a7days'));
 const g=el('g',{opacity:0},$('a7days'));
 el('circle',{cx:0,cy:0,r:46,fill:'#EFF6FF',stroke:'#2563EB','stroke-width':4},g);
 const h=el('g',{transform:'rotate(-35)'},g);
 el('rect',{x:-6,y:-10,width:12,height:52,rx:5,fill:'#0F172A'},h);
 el('rect',{x:-30,y:-30,width:60,height:28,rx:8,fill:'#F59E0B',stroke:'#0F172A','stroke-width':4},h);
 el('rect',{x:-26,y:30,width:52,height:10,rx:4,fill:'#2563EB'},g);
 const ck=el('g',{opacity:0},$('a7days'));
 el('circle',{cx:cx,cy:388,r:15,fill:'#10B981',stroke:'#0F172A','stroke-width':3},ck);
 el('path',{d:`M${cx-7},388 L${cx-2},394 L${cx+8},382`,fill:'none',stroke:'#fff','stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round'},ck);
 GAV.push({g,cx,ck});}
const ICONS=[['#2563EB','<rect x="-20" y="-14" width="40" height="28" rx="4" fill="#fff" stroke="#0F172A" stroke-width="3.5"/><path d="M-20,-12 L0,3 L20,-12" fill="none" stroke="#0F172A" stroke-width="3.5"/>'],
 ['#F8FAFC','<rect x="-14" y="-18" width="28" height="36" rx="4" fill="#2563EB"/><rect x="-8" y="-8" width="16" height="4" fill="#fff"/><rect x="-8" y="2" width="12" height="4" fill="#fff"/>'],
 ['#F59E0B','<path d="M0,-18 C12,-18 16,-8 16,2 L16,8 L22,14 L-22,14 L-16,8 L-16,2 C-16,-8 -12,-18 0,-18 Z" fill="#fff" stroke="#0F172A" stroke-width="3.5"/>'],
 ['#10B981','<path d="M-14,-12 Q-14,-18 -8,-18 L8,-18 Q14,-18 14,-12 L14,4 Q14,10 8,10 L-2,10 L-10,18 L-8,10 L-8,10 Q-14,10 -14,4 Z" fill="#fff" stroke="#0F172A" stroke-width="3"/>']];
const ROWEL=[];
[0,2,3].forEach((ix,i)=>{const y=-62+i*66;const g=el('g',{opacity:0},$('a7rows'));
 const ic=el('g',{transform:`translate(-62,${y}) scale(0.8)`},g);el('circle',{r:34,fill:ICONS[ix][0],stroke:'#0F172A','stroke-width':5},ic);el('g',{},ic,ICONS[ix][1]);
 el('rect',{x:-18,y:y-7,width:50,height:14,rx:7,fill:'#E2E8F0'},g);
 el('circle',{cx:66,cy:y,r:19,fill:'#10B981',stroke:'#0F172A','stroke-width':4},g);
 el('path',{d:`M57,${y} L64,${y+7} L76,${y-7}`,fill:'none',stroke:'#FFF','stroke-width':4.5,'stroke-linecap':'round','stroke-linejoin':'round'},g);
 ROWEL.push(g);});
const ORB=[];
ICONS.forEach(([c,inner])=>{const g=el('g',{},$('a7orbit'));el('circle',{r:36,fill:c,stroke:'#0F172A','stroke-width':5},g);el('g',{},g,inner);ORB.push(g);});
const STARS=[];for(let i=0;i<5;i++){const pts=[];for(let k=0;k<10;k++){const r=k%2?11:26;const a=-Math.PI/2+k*Math.PI/5;pts.push((Math.cos(a)*r).toFixed(1)+','+(Math.sin(a)*r).toFixed(1));}
 STARS.push(el('polygon',{points:pts.join(' '),fill:'#F59E0B',stroke:'#0F172A','stroke-width':4,'stroke-linejoin':'round',opacity:0},$('stars')));}
const CONF=[];const CC=['#2563EB','#F59E0B','#10B981','#60A5FA','#FBBF24'];
for(let i=0;i<34;i++){const r=el('rect',{x:-9,y:-5,width:18,height:10,rx:3,fill:CC[i%5]},$('confetti'));CONF.push({r,x:120+rnd()*840,d:rnd()*1.2,sp:340+rnd()*260,rot:rnd()*720-360,sw:rnd()*40});}
const BURST=[];for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const r=el('rect',{x:-10,y:-6,width:20,height:12,rx:4,fill:CC[i%3],opacity:0},$('confetti').parentNode);BURST.push({r,a,sp:420+rnd()*260});}
function person(x,s,torso,hair,id){const g=el('g',{id,transform:`translate(${x},1000) scale(${s})`},$('fam'));
 el('path',{d:'M-150,60 L-150,-60 C-150,-140 -110,-190 -50,-200 L50,-200 C110,-190 150,-140 150,-60 L150,60 Z',fill:torso,stroke:'#0F172A','stroke-width':6},g);
 el('rect',{x:-28,y:-240,width:56,height:50,rx:14,fill:'#E9B48C',stroke:'#0F172A','stroke-width':5},g);
 if(hair==='long')el('path',{d:'M-100,-300 C-120,-200 -110,-170 -80,-160 L80,-160 C110,-170 120,-200 100,-300 Z',fill:'#1E293B',stroke:'#0F172A','stroke-width':5},g);
 el('ellipse',{cx:0,cy:-310,rx:90,ry:100,fill:'#E9B48C',stroke:'#0F172A','stroke-width':6},g);
 el('path',{d:'M-94,-310 C-100,-400 -40,-430 0,-428 C50,-430 104,-396 94,-310 C70,-370 20,-376 0,-370 C-30,-376 -70,-360 -94,-310 Z',fill:'#1E293B',stroke:'#0F172A','stroke-width':5},g);
 el('circle',{cx:-32,cy:-310,r:10,fill:'#0F172A'},g);el('circle',{cx:32,cy:-310,r:10,fill:'#0F172A'},g);
 el('circle',{cx:-58,cy:-272,r:14,fill:'#F59E0B',opacity:0.45},g);el('circle',{cx:58,cy:-272,r:14,fill:'#F59E0B',opacity:0.45},g);
 el('path',{d:'M-30,-262 Q0,-232 30,-262',fill:'none',stroke:'#0F172A','stroke-width':7,'stroke-linecap':'round'},g);
 return g;}
person(215,0.78,'#10B981','long','famA');person(868,0.6,'#F59E0B','short','famB');
const FLOORS=[];
for(let i=0;i<5;i++){const g=el('g',{opacity:0},$('bld'));const y=876-i*72;
 el('rect',{x:120,y:y,width:210,height:72,fill:i%2?'#2563EB':'#1D4ED8',stroke:'#0F172A','stroke-width':5},g);
 for(let k=0;k<3;k++)el('rect',{x:142+k*62,y:y+18,width:42,height:36,rx:6,fill:i===4&&k===1?'#F59E0B':'#DBEAFE',stroke:'#0F172A','stroke-width':3},g);
 FLOORS.push(g);}
const ROOF=el('g',{opacity:0},$('bld'));
el('line',{x1:225,y1:0,x2:225,y2:-70,stroke:'#0F172A','stroke-width':6},ROOF);
el('path',{d:'M225,-70 L280,-56 L225,-42 Z',fill:'#F59E0B',stroke:'#0F172A','stroke-width':4,'stroke-linejoin':'round'},ROOF);

/* ---------- morph shapes ---------- */
function rr(x,y,w,h,r){return `M${x+r},${y} L${x+w-r},${y} Q${x+w},${y} ${x+w},${y+r} L${x+w},${y+h-r} Q${x+w},${y+h} ${x+w-r},${y+h} L${x+r},${y+h} Q${x},${y+h} ${x},${y+h-r} L${x},${y+r} Q${x},${y} ${x+r},${y} Z`}
const SH={cal:rr(-80,-72,160,150,22),doc:'M-66,-92 L30,-92 L72,-50 L72,92 L-66,92 Z',pet:rr(-64,-96,128,184,16),
 chat:'M-86,-62 Q-86,-80 -68,-80 L68,-80 Q86,-80 86,-62 L86,32 Q86,50 68,50 L-10,50 L-46,84 L-40,50 L-68,50 Q-86,50 -86,32 Z',
 bell:'M0,-90 C46,-90 64,-52 64,-10 L64,30 L88,62 L-88,62 L-64,30 L-64,-10 C-64,-52 -46,-90 0,-90 Z',
 clock:'M0,-86 C48,-86 86,-48 86,0 C86,48 48,86 0,86 C-48,86 -86,48 -86,0 C-86,-48 -48,-86 0,-86 Z',
 cup:'M-72,-40 L52,-40 L52,28 C52,62 28,82 -10,82 C-48,82 -72,62 -72,28 Z'};
const SEQ6=['cal','doc','pet','chat','bell'];const DET6=['d-cal','d-doc','d-pet','d-chat','d-bell'];
const I6=[];for(let i=1;i<5;i++)I6.push(flubber.interpolate(SH[SEQ6[i-1]],SH[SEQ6[i]],{maxSegmentLength:4}));
const ICUP=flubber.interpolate(SH.clock,SH.cup,{maxSegmentLength:4});

/* ---------- timeline ---------- */
const CLICK=48.75;           // activation click (on a music bar line)
const SUBS=[54.4,59.2,64.0,68.8,73.6];
const WIPES=[[35.6,'#1E3A8A',830,560],[CLICK,'#F8FAFC',615,450],[99.6,'#FFF7ED',540,700],[111.6,'#2563EB',540,1300]];
const WIPE_D=0.85;
let lastMode='';

window.renderAt=function(t){
 /* camera: hook/CTA = wide; story = closer, centred */
 const vz=kf(t,[[0,0],[6.0,0],[7.3,1],[111.3,1],[112.2,0],[120,0]]);
 let cz=lerp(1,1.12,vz)*(1+0.012*Math.sin(t*0.35));
 const cy=lerp(720,900,vz);
 let shx=0,shy=0;
 const sh=win(t,19.75,20.7,0.05)*(1-clamp((t-19.75)/0.95));
 const sh2=win(t,CLICK,CLICK+0.5,0.03)*(1-clamp((t-CLICK)/0.5));
 shx+=Math.sin(t*95)*14*sh+Math.sin(t*120)*8*sh2;shy+=Math.cos(t*80)*8*sh+Math.cos(t*110)*8*sh2;
 const punch=1+0.04*win(t,CLICK-0.05,CLICK+0.6,0.05)*(1-clamp((t-CLICK)/0.6));
 A('cam',{transform:`translate(${(540+shx).toFixed(2)},${(cy+shy).toFixed(2)}) scale(${(cz*punch).toFixed(4)}) translate(-540,-720)`});

 /* background + colour waves */
 let bg='#1B2230',wc=null,wr=0,wx=0,wy=0;
 for(const [wt,c,x,y] of WIPES){if(t>=wt+WIPE_D)bg=c;else if(t>=wt){wc=c;wr=eio((t-wt)/WIPE_D)*2300;wx=x;wy=y;}}
 A('bg',{fill:bg});
 if(wc)A('wipec',{fill:wc,r:wr.toFixed(1),cx:(540+(wx-540)*cz).toFixed(1),cy:(cy+(wy-720)*cz).toFixed(1)});else A('wipec',{r:0});
 const light=(t>=CLICK+0.5&&t<112.1);
 O('gridD',light||t>=112?0:1);O('gridL',light?1:0);

 /* ---------- hero ---------- */
 const mood=kf(t,[[0,0],[CLICK,0],[CLICK+1.0,0.42],[54,0.5],[68,0.66],[78,0.76],[90,0.86],[97,1],[120,1]]);
 const stress=kf(t,[[0,0.8],[6,1],[CLICK,1],[CLICK+1,0.15],[54,0],[120,0]]);
 const shock=win(t,19.6,27.6,0.25)+win(t,CLICK+0.05,CLICK+1.3,0.15)*0;
 const pal={suit:mix('#6B7280','#2563EB',mood),lap:mix('#4B5563','#1D4ED8',mood),tie:mix('#9CA3AF','#F59E0B',mood),skin:mix('#CBBFB6','#F1C19A',mood),hair:mix('#4B5563','#1E293B',mood),shirt:mix('#D1D5DB','#FFFFFF',mood)};
 A('h-suit',{fill:pal.suit});A('h-lapL',{fill:pal.lap});A('h-lapR',{fill:pal.lap});A('h-tie',{fill:pal.tie});A('h-shirt',{fill:pal.shirt});
 ['h-neck','h-earL','h-earR','h-face','h-lidL','h-lidR'].forEach(i=>A(i,{fill:pal.skin}));
 A('h-hair',{fill:pal.hair});O('h-pocket',clamp((mood-0.5)*3));
 O('h-chkL',mood*0.45);O('h-chkR',mood*0.45);O('h-bagL',stress*0.9);O('h-bagR',stress*0.9);
 const slump=stress*(1-shock);
 const sk=win(t,29.4,32.4,0.35);const shake=Math.sin((t-29.4)*Math.PI*2*1.6)*9*sk;
 let nod=0;SUBS.forEach(s=>{nod+=win(t,s+2.0,s+2.7,0.2)*Math.sin(clamp((t-s-2.0)/0.7)*Math.PI*2)*5;});
 const look=kf(t,[[0,0],[19.6,0],[20,-6],[23.4,-6],[23.8,6],[27.6,6],[28.8,6],[32.6,6],[33,0],[36.3,0],[37.0,7],[45.8,7],[46.4,2],[CLICK+0.6,2],[CLICK+1,0],[54.6,0],[55.1,-7],[77.6,-7],[78.2,0],[90.4,0],[90.9,-6],[94.6,-6],[95.1,6],[99.4,6],[100,0],[112,0],[112.6,6],[120,6]]);
 const heroX=kf(t,[[0,540],[112,540],[112.9,400],[120,400]]);
 const jump=-28*win(t,CLICK+0.1,CLICK+0.9,0.05)*Math.sin(clamp((t-CLICK-0.1)/0.8)*Math.PI);
 TR('hero',heroX,1000+slump*6+jump*0.4,1,0);
 const bob=Math.sin(t*2.2)*2*mood;
 A('hero-head',{transform:`translate(0,${(slump*14-bob+jump*0.6).toFixed(2)}) rotate(${(-4*slump+shake+nod+Math.sin(t*1.7)*1.2*mood).toFixed(2)},0,-235)`});
 const ey=-322+(t>46.3&&t<CLICK+0.6?-4:0);
 A('h-eyeL',{cx:-36+look,cy:ey,r:10+shock*2});A('h-eyeR',{cx:36+look,cy:ey,r:10+shock*2});
 const bph=(t+0.7)%3.9;const blink=bph<0.14?Math.sin(bph/0.14*Math.PI):0;
 const lid=clamp(Math.max(0.55*slump,blink));
 A('h-lidL',{height:(lid*30).toFixed(1)});A('h-lidR',{height:(lid*30).toFixed(1)});
 A('h-llL',{y1:-341+lid*30,y2:-341+lid*30});A('h-llR',{y1:-341+lid*30,y2:-341+lid*30});
 O('h-llL',lid>0.12?1:0);O('h-llR',lid>0.12?1:0);
 const worried=Math.max(stress*12,shock*16)*(1-mood);
 const by=-shock*10-mood*4-win(t,CLICK,CLICK+1.2,0.1)*8;
 A('h-browL',{transform:`translate(0,${by}) rotate(${-worried},-58,-364)`});
 A('h-browR',{transform:`translate(0,${by}) rotate(${worried},58,-364)`});
 const curve=lerp(-13,20,mood)+win(t,CLICK,CLICK+1.5,0.1)*6;
 A('h-mouth',{d:`M-32,-262 Q0,${(-262+curve*1.7).toFixed(1)} 32,-262`});
 O('h-mouth',shock>0.5?0:1);O('h-mouthO',shock>0.5?1:0);
 const swo=t<CLICK?win(t,0.5,CLICK-0.1,0.4):0;
 const sp1=((t*0.55)%1);O('h-sweat',swo*(1-sp1*0.7));TR('h-sweat',78,-388+sp1*70,1);
 const sp2=((t*0.55+0.5)%1);O('h-sweat2',swo*(1-sp2*0.7)*((shock>0.3||(t>8&&t<19))?1:0));TR('h-sweat2',-84,-380+sp2*64,0.85);

 /* desk / table */
 A('desk-top',{fill:mix('#475569','#2563EB',mood)});A('desk-front',{fill:mix('#334155','#1D4ED8',mood)});
 O('table',win(t,100.35,106.8,0.5));

 /* stacks */
 const nst=kf(t,[[0,9],[6.5,9],[18,18],[33,18],[36,23],[54.4,23],[59.2,18],[64,13],[68.8,9],[73.6,5],[78.4,3],[88,1],[92,0],[120,0]]);
 STK.forEach(arr=>arr.forEach((g,i)=>O(g,clamp(nst-i))));
 FALL.forEach((g,i)=>{const t0=33.0+i*0.6;const k=clamp((t-t0)/0.7);const side=i%2;const x=side?865:215;
  if(t<t0||t>t0+0.75){O(g,0);return;}O(g,1);TR(g,x+(1-k)*(side?-60:60),lerp(330,932-(18+i)*13,eo(k)),1,(1-k)*(side?-40:40));});

 /* scene 1: hook + Monday chaos */
 const c1=win(t,0,19.2,0.4);
 O('a1cal',c1*clamp((t-0.6)/0.3));TR('a1cal',880,420,eback((t-0.6)/0.5),Math.sin(t*2.5)*2);
 O('calx',t>=4.4?1:0);A('calx',{transform:`scale(${eback((t-4.4)/0.35).toFixed(3)})`});
 O('a1moon',c1*clamp((t-1.4)/0.4));TR('a1moon',165,412,eback((t-1.4)/0.5));
 O('a1clock',win(t,6.8,19.2,0.3)+win(t,33.0,36.0,0.3));
 TR('a1clock',540,416,t<25?eback((t-6.8)/0.5):eback((t-33.0)/0.5));
 const spin=t<25?(t-6.8)*540:(t-33.0)*900;
 A('clkM',{transform:`rotate(${spin%360})`});A('clkH',{transform:`rotate(${(330+spin/12)%360})`});
 O('a1mail',c1*clamp((t-7.4)/0.2));TR('a1mail',200,612,eback((t-7.4)/0.5),Math.sin(t*3)*4);
 O('a1chat',c1*clamp((t-8.1)/0.2));TR('a1chat',880,612,eback((t-8.1)/0.5),-Math.sin(t*3.3)*4);
 const pulse=t0=>{const k=((t-t0)%1.2+1.2)%1.2;return 1+0.28*Math.max(0,1-k/0.3)};
 A('a1mailB',{transform:`translate(52,-52) scale(${pulse(8.6).toFixed(3)}) translate(-52,52)`});
 A('a1chatB',{transform:`translate(52,-52) scale(${pulse(9.2).toFixed(3)}) translate(-52,52)`});

 /* scene 2: missed deadline + client */
 const a2=win(t,19.15,28,0.4);
 O('a2doc',a2);TR('a2doc',222,650,eback((t-19.15)/0.5));
 const stk=clamp((t-19.75)/0.25);
 O('a2stamp',stk>0?1:0);A('a2stamp',{transform:`translate(62,92) scale(${lerp(2.6,1,eo(stk)).toFixed(3)})`});
 O('a2ring',a2*(0.5+0.5*Math.sin(t*8))*(t>19.8?1:0));
 O('a2phone',win(t,23.3,28,0.35));
 const vib=win(t,23.6,25.2,0.05)+win(t,26.0,27.2,0.05);
 TR('a2phone',870+Math.sin(t*120)*6*clamp(vib),720,eback((t-23.3)/0.45),Math.sin(t*90)*3*clamp(vib));
 O('a2bub',win(t,24.0,28,0.35));TR('a2bub',850,420,eback((t-24.0)/0.5));

 /* scene 3: refusal — bot popup swiped away */
 const swipe=clamp((t-32.4)/0.6);
 O('a3pop',win(t,28.8,33.0,0.25)*(1-swipe));
 TR('a3pop',820+eio(swipe)*420,430-eio(swipe)*40,eback((t-28.8)/0.5),eio(swipe)*25);

 /* bot */
 const botK=[[35.8,[1250,250,0.9,0]],[36.0,[1250,250,0.9,1]],[37.3,[830,560,1,1]],[45.8,[830,560,1,1]],[46.7,[880,770,0.85,1]],[54.2,[880,770,0.85,1]],[55.0,[862,650,0.95,1]],[78.5,[862,650,0.95,1]],[79.3,[862,720,0.9,1]],[90.3,[862,720,0.9,1]],[91.0,[892,820,0.68,1]],[99.8,[892,820,0.68,1]],[100.4,[1250,820,0.68,1]],[107.0,[1250,720,0.9,1]],[107.6,[862,720,0.9,1]],[111.9,[862,720,0.9,1]],[112.8,[790,760,1.08,1]],[120.1,[790,760,1.08,1]]];
 const bk=kfv(t,botK);
 const bjump=-40*win(t,CLICK+0.15,CLICK+0.9,0.05)*Math.sin(clamp((t-CLICK-0.15)/0.75)*Math.PI);
 O('bot',t<35.8?0:bk[3]);TR('bot',bk[0],bk[1]+Math.sin(t*2.6)*8+bjump,bk[2],Math.sin(t*1.9)*3);
 const wave=(t>37.2&&t<41)||(t>CLICK+0.2&&t<CLICK+2.5)||(t>107.5&&t<112)||(t>112.6)?Math.sin(t*9)*22:0;
 A('botarm',{transform:`rotate(${wave.toFixed(1)},48,82)`});
 const bb=((t+1.3)%3.3)<0.13;A('beyeL',{height:bb?6:32,y:bb?-16:-30});A('beyeR',{height:bb?6:32,y:bb?-16:-30});
 O('botdots',win(t,55.4,78.2,0.3)+win(t,84.5,89.9,0.3));
 [1,2,3].forEach(i=>A('bd'+i,{cy:(Math.sin(t*10-i*0.9)*5).toFixed(1)}));
 O('a4glow',win(t,36.4,45.8,0.5));TR('a4glow',830,560,1);
 A('glow2',{transform:`rotate(${(t*30)%360})`});O('glow1',0.25+0.12*Math.sin(t*3));
 A('sparks',{transform:`rotate(${(-t*20)%360}) scale(${(1+0.06*Math.sin(t*4)).toFixed(3)})`});
 O('a4bulb',win(t,41.8,45.8,0.3));TR('a4bulb',540,446,eback((t-41.8)/0.5)*0.9);

 /* scene 5: ACTIVATION CLICK */
 O('tog',win(t,46.3,54.0,0.35));
 A('tog',{transform:`translate(540,450) scale(${(eback((t-46.3)/0.5)*(1-0.05*win(t,CLICK-0.12,CLICK+0.12,0.06))).toFixed(3)}) translate(-540,-450)`});
 const on=clamp((t-CLICK)/0.22);
 A('togknob',{transform:`translate(${(520+190*eo(on)).toFixed(1)},450)`});
 A('togtrack',{fill:mix('#CBD5E1','#10B981',on)});
 A('togpow',{stroke:mix('#94A3B8','#10B981',on)});A('togpow2',{stroke:mix('#94A3B8','#10B981',on)});
 A('tE1',{fill:mix('#64748B','#10B981',on)});A('tE2',{fill:mix('#64748B','#10B981',on)});
 A('togcard',{stroke:on>0?mix('#0F172A','#10B981',win(t,CLICK,CLICK+2.5,0.2)):'#0F172A'});
 // cursor travels in and clicks
 const cp=eio((t-47.0)/1.5);
 const press=win(t,CLICK-0.12,CLICK+0.14,0.06);
 O('cursor',win(t,47.0,CLICK+1.2,0.25));
 TR('cursor',lerp(1120,632,cp),lerp(520,458,cp)+press*6,1-0.15*press,-8*(1-cp));
 const rk=clamp((t-CLICK)/0.9);
 A('ring1',{r:(rk*420).toFixed(1),opacity:(t>=CLICK&&rk<1?(1-rk):0).toFixed(3)});
 const rk2=clamp((t-CLICK-0.15)/0.9);
 A('ring2',{r:(rk2*320).toFixed(1),opacity:(t>=CLICK+0.15&&rk2<1?(1-rk2):0).toFixed(3)});
 BURST.forEach(b=>{const k=t-CLICK;if(k<0||k>1.1){O(b.r,0);return;}
  A(b.r,{opacity:(1-k/1.1).toFixed(3),transform:`translate(${(615+Math.cos(b.a)*b.sp*k).toFixed(1)},${(450+Math.sin(b.a)*b.sp*k+300*k*k).toFixed(1)}) rotate(${(k*400).toFixed(0)})`});});
 O('a5arch',win(t,CLICK+0.8,54.2,0.6));

 /* scene 6: tasks resolved */
 const c6=win(t,54.4,78.5,0.4), c8=win(t,90.4,100.0,0.4);
 O('mcard',Math.max(c6,c8));
 TR('mcard',225,640,t<80?eback((t-54.4)/0.5):eback((t-90.4)/0.5));
 if(t<85){let si=0;for(let i=0;i<5;i++)if(t>=SUBS[i])si=i;
  const mk=clamp((t-SUBS[si])/0.6);
  A('mpath',{d:(si===0||mk>=1)?SH[SEQ6[si]]:I6[si-1](eio(mk))});
  DET6.forEach((id,i)=>O(id,i===si?clamp((t-SUBS[si]-0.45)/0.3):0));
  O('d-clock',0);O('d-cup',0);
  const bt=SUBS[si]+2.0;O('a6badge',(t>=bt&&t<SUBS[si]+4.55&&t<78.2)?clamp((SUBS[si]+4.55-t)/0.25):0);
  TR('a6badge',338,752,eback((t-bt)/0.4));
 } else {
  DET6.forEach(id=>O(id,0));O('a6badge',0);
  const mk=clamp((t-92.3)/0.7);A('mpath',{d:mk<=0?SH.clock:(mk>=1?SH.cup:ICUP(eio(mk)))});
  O('d-clock',1-clamp((t-92.0)/0.3));O('d-cup',clamp((t-92.9)/0.4));
  A('ck8m',{transform:`rotate(${((t-90)*400)%360})`});A('ck8h',{transform:`rotate(${(t-90)*33})`});
  A('steam',{transform:`translate(0,${(-((t*20)%14)).toFixed(1)})`});
 }

 /* scene 7: heavy week handled */
 O('a7week',win(t,78.7,90.2,0.4));
 GAV.forEach((g,i)=>{const t0=79.3+i*0.6;O(g.g,t>=t0?1:0);TR(g.g,g.cx,476,lerp(1.6,1,eo((t-t0)/0.25)),t>=t0&&t<t0+0.3?-10*(1-(t-t0)/0.3):0);
  const t1=85.0+i*0.35;O(g.ck,t>=t1?1:0);});
 O('a7list',win(t,84.6,90.2,0.35));TR('a7list',225,700,eback((t-84.6)/0.5));
 ROWEL.forEach((g,i)=>O(g,t>=85.4+i*0.7?1:0));
 O('a7orbit',win(t,84.4,90.2,0.4));
 ORB.forEach((g,i)=>{const a=t*1.6+i*Math.PI/2;TR(g,862+Math.cos(a)*112,700+Math.sin(a)*80,0.9+0.1*Math.sin(a));});

 /* scene 8: relief */
 O('a8bub',win(t,95.0,100.0,0.35));TR('a8bub',800,470,0.9*eback((t-95.0)/0.5));
 STARS.forEach((s,i)=>{const t0=95.4+i*0.14;O(s,t>=t0?1:0);A(s,{transform:`translate(${-124+i*62},-38) scale(${eback((t-t0)/0.35).toFixed(3)})`});});
 O('heart',t>=96.3?1:0);A('heart',{transform:`translate(0,24) scale(${(0.75*eback((t-96.3)/0.4)*(1+0.06*Math.sin(t*8))).toFixed(3)})`});
 O('confetti',win(t,95.2,99.8,0.3));
 CONF.forEach(c=>{const k=t-95.2-c.d;const y=280+k*c.sp;A(c.r,{transform:`translate(${(c.x+Math.sin(k*3)*c.sw).toFixed(1)},${y.toFixed(1)}) rotate(${(c.rot*k).toFixed(1)})`,opacity:k>0&&y<1050?1:0});});

 /* scene 9: return */
 O('a9win',win(t,100.0,112.0,0.5));
 O('fam',win(t,100.4,106.8,0.45));
 A('famA',{transform:`translate(215,${(1000+(1-eo((t-100.4)/0.6))*120).toFixed(1)}) scale(0.78)`});
 A('famB',{transform:`translate(868,${(1000+(1-eo((t-100.7)/0.6))*120).toFixed(1)}) scale(0.6)`});
 O('bld',win(t,107.0,112.0,0.35));
 FLOORS.forEach((g,i)=>{const t0=107.3+i*0.5;O(g,t>=t0?1:0);A(g,{transform:`translate(225,948) scale(1,${Math.max(0.001,eback((t-t0)/0.4)).toFixed(3)}) translate(-225,-948)`});});
 const rt=107.3+5*0.5;O(ROOF,t>=rt?1:0);A(ROOF,{transform:`translate(0,${876-4*72}) translate(225,0) scale(${eback((t-rt)/0.4).toFixed(3)}) translate(-225,0)`});

 /* CTA */
 O('ctapanel',t>=111.9?clamp((t-111.9)/0.5):0);
 A('ctapanel',{transform:`translate(540,720) scale(${(0.92+0.08*eo((t-111.9)/0.6)).toFixed(3)}) translate(-540,-720)`});

 /* text: only hook + CTA */
 const mode=t<6.6?'hook':(t>=112.2?'cta':'none');
 if(mode!==lastMode){lastMode=mode;
  if(mode==='hook')$('headline').innerHTML='<span id="hook1">Toda segunda-feira<br>era um <span class="ca">desastre.</span></span><span id="hook2">Até ele instalar <span class="pa">uma coisa.</span></span>';
  else if(mode==='cta')$('headline').innerHTML='<div class="ctaword">meu-bot</div><br><div class="ctabtn2">Automatize seu escritório</div>';
  else $('headline').innerHTML='';
 }
 const tz=$('textzone');
 if(mode==='hook'){tz.style.opacity=clamp((6.5-t)/0.45).toFixed(3);tz.style.transform='none';
  const h1=eo((t-0.25)/0.55),h2=eo((t-2.6)/0.55);
  $('hook1').style.opacity=h1.toFixed(3);$('hook1').style.transform=`translateY(${((1-h1)*30).toFixed(1)}px)`;
  $('hook2').style.opacity=h2.toFixed(3);$('hook2').style.transform=`translateY(${((1-h2)*30).toFixed(1)}px) scale(${(0.9+0.1*eback((t-2.6)/0.5)).toFixed(3)})`;
 } else if(mode==='cta'){const k=eo((t-112.3)/0.5);tz.style.opacity=k.toFixed(3);tz.style.transform=`translateY(${((1-k)*30).toFixed(1)}px)`;
  const b=document.querySelector('.ctabtn2');if(b)b.style.transform=`scale(${(1+0.03*Math.sin(t*6)).toFixed(3)})`;
 } else tz.style.opacity=0;
};
window.renderAt(0);
