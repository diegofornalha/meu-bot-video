<script>
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const eo=k=>1-Math.pow(1-clamp(k),3);
const eio=k=>{k=clamp(k);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
const eback=k=>{k=clamp(k);const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(k-1,3)+c1*Math.pow(k-1,2)};
function win(t,a,b,f=0.4){if(t<a||t>b)return 0;return Math.min(clamp((t-a)/f),clamp((b-t)/f));}
function hx(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
function mix(c1,c2,k){const a=hx(c1),b=hx(c2);k=clamp(k);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*k).toString(16).padStart(2,'0')).join('')}
function kf(t,arr){if(t<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++){if(t<=arr[i][0]){const[t0,v0]=arr[i-1],[t1,v1]=arr[i];return lerp(v0,v1,eio((t-t0)/(t1-t0)))}}return arr[arr.length-1][1]}
function kfl(t,arr){if(t<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++){if(t<=arr[i][0]){const[t0,v0]=arr[i-1],[t1,v1]=arr[i];return lerp(v0,v1,(t-t0)/(t1-t0))}}return arr[arr.length-1][1]}
function kc(t,arr){if(t<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++){if(t<=arr[i][0]){const[t0,v0]=arr[i-1],[t1,v1]=arr[i];return mix(v0,v1,eio((t-t0)/(t1-t0)))}}return arr[arr.length-1][1]}
function A(e,attrs){e=typeof e==='string'?$(e):e;for(const k in attrs)e.setAttribute(k,attrs[k]);}
function O(e,v){(typeof e==='string'?$(e):e).setAttribute('opacity',clamp(v).toFixed(3));}
function TR(e,x,y,s=1,r=0){(typeof e==='string'?$(e):e).setAttribute('transform',`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)}) scale(${Math.max(0.0001,s).toFixed(4)})`);}
function el(tag,attrs,parent,html){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html!==undefined)e.innerHTML=html;if(parent)parent.appendChild(e);return e;}
function H(id,x,y,s,o,r=0){const e=typeof id==='string'?$(id):id;e.style.opacity=clamp(o).toFixed(3);e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${Math.max(0.0001,s).toFixed(4)}) rotate(${r.toFixed(2)}deg)`;e.style.display=o<=0.001?'none':'';}
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
const SK='#0F172A';const CS=1.12;let PAN=0;
function TS(x,y){return [540+(x-538)*CS,480+(y-424)*CS+PAN];}

function makePerson(parent,o){
 const g=el('g',{},parent);const P={g,o};
 const leg=(x)=>{const lg=el('g',{},g);const r=el('rect',{x:x,y:-204,width:36,height:196,rx:14,stroke:SK,'stroke-width':5},lg);el('ellipse',{cx:x+18+(x<0?-8:8),cy:-8,rx:30,ry:13,fill:'#1F2937',stroke:SK,'stroke-width':4},lg);return [lg,r];};
 [P.legL,P.pantsL]=leg(-42);[P.legR,P.pantsR]=leg(6);
 P.torso=el('path',{d:'M-84,-196 L-84,-332 C-84,-374 -58,-394 -22,-400 L22,-400 C58,-394 84,-374 84,-332 L84,-196 Z',stroke:SK,'stroke-width':6,'stroke-linejoin':'round'},g);
 P.belt=el('rect',{x:-84,y:-214,width:168,height:18,fill:'#1F2937',stroke:SK,'stroke-width':4},g);
 P.collar=el('path',{d:'M-24,-398 L0,-370 L24,-398',fill:'none',stroke:SK,'stroke-width':4},g);
 P.tie=el('path',{d:'M-11,-386 L11,-386 L19,-300 L0,-278 L-19,-300 Z',stroke:SK,'stroke-width':4,'stroke-linejoin':'round'},g);
 P.jacket=el('g',{},g);
 P.jkL=el('path',{d:'M-86,-196 L-86,-332 C-86,-376 -60,-396 -24,-402 L-8,-300 L-14,-196 Z',stroke:SK,'stroke-width':5,'stroke-linejoin':'round'},P.jacket);
 P.jkR=el('path',{d:'M86,-196 L86,-332 C86,-376 60,-396 24,-402 L8,-300 L14,-196 Z',stroke:SK,'stroke-width':5,'stroke-linejoin':'round'},P.jacket);
 el('path',{d:'M-24,-402 L-8,-300 L-40,-350 Z',fill:'#000',opacity:0.18},P.jacket);el('path',{d:'M24,-402 L8,-300 L40,-350 Z',fill:'#000',opacity:0.18},P.jacket);
 const arm=(sx)=>{const a=el('g',{},g);el('line',{x1:sx,y1:-372,x2:sx,y2:-222,stroke:SK,'stroke-width':36,'stroke-linecap':'round'},a);const sl=el('line',{x1:sx,y1:-372,x2:sx,y2:-222,'stroke-width':25,'stroke-linecap':'round'},a);const hd=el('circle',{cx:sx,cy:-214,r:16,stroke:SK,'stroke-width':4},a);return {a,sl,hd,sx};};
 P.armL=arm(-84);P.armR=arm(84);
 P.prop=el('g',{},g);
 P.head=el('g',{},g);const h=P.head;
 P.neck=el('rect',{x:-18,y:-426,width:36,height:34,rx:10,stroke:SK,'stroke-width':4},h);
 P.earL=el('circle',{cx:-58,cy:-474,r:13,stroke:SK,'stroke-width':4},h);P.earR=el('circle',{cx:58,cy:-474,r:13,stroke:SK,'stroke-width':4},h);
 P.face=el('ellipse',{cx:0,cy:-476,rx:58,ry:64,stroke:SK,'stroke-width':5},h);
 P.hair=el('path',{d:o.hairD||'M-60,-478 C-66,-548 -24,-566 4,-562 C42,-566 68,-540 60,-480 C52,-512 28,-524 6,-520 C-20,-528 -50,-514 -60,-478 Z',stroke:SK,'stroke-width':4,'stroke-linejoin':'round'},h);
 P.chkL=el('circle',{cx:-36,cy:-448,r:10,fill:'#F59E0B',opacity:0},h);P.chkR=el('circle',{cx:36,cy:-448,r:10,fill:'#F59E0B',opacity:0},h);
 P.bagL=el('path',{d:'M-34,-458 Q-22,-452 -10,-458',fill:'none',stroke:'#64748B','stroke-width':3,'stroke-linecap':'round'},h);
 P.bagR=el('path',{d:'M10,-458 Q22,-452 34,-458',fill:'none',stroke:'#64748B','stroke-width':3,'stroke-linecap':'round'},h);
 P.eyeL=el('circle',{cx:-22,cy:-478,r:6.5,fill:SK},h);P.eyeR=el('circle',{cx:22,cy:-478,r:6.5,fill:SK},h);
 P.lidL=el('rect',{x:-36,y:-492,width:28,height:0},h);P.lidR=el('rect',{x:8,y:-492,width:28,height:0},h);
 P.llL=el('line',{x1:-36,y1:-492,x2:-8,y2:-492,stroke:SK,'stroke-width':3.5,'stroke-linecap':'round'},h);P.llR=el('line',{x1:8,y1:-492,x2:36,y2:-492,stroke:SK,'stroke-width':3.5,'stroke-linecap':'round'},h);
 if(o.glasses){const gg=el('g',{fill:'#FFFFFF','fill-opacity':0.12,stroke:SK,'stroke-width':4},h);el('circle',{cx:-22,cy:-478,r:18},gg);el('circle',{cx:22,cy:-478,r:18},gg);el('line',{x1:-4,y1:-480,x2:4,y2:-480},gg);el('line',{x1:-40,y1:-480,x2:-56,y2:-484},gg);el('line',{x1:40,y1:-480,x2:56,y2:-484},gg);}
 P.browL=el('line',{x1:-36,y1:-506,x2:-10,y2:-508,stroke:SK,'stroke-width':5,'stroke-linecap':'round'},h);
 P.browR=el('line',{x1:10,y1:-508,x2:36,y2:-506,stroke:SK,'stroke-width':5,'stroke-linecap':'round'},h);
 P.mouth=el('path',{d:'M-18,-440 Q0,-440 18,-440',fill:'none',stroke:SK,'stroke-width':5,'stroke-linecap':'round'},h);
 P.sweat=el('path',{d:'M66,-520 C72,-510 76,-502 76,-496 A10,10 0 0 1 56,-496 C56,-502 60,-510 66,-520 Z',fill:'#7DD3FC',stroke:SK,'stroke-width':3,opacity:0},h);
 P.sweat2=el('path',{d:'M-70,-500 C-65,-492 -62,-486 -62,-482 A8,8 0 0 1 -78,-482 C-78,-486 -75,-492 -70,-500 Z',fill:'#7DD3FC',stroke:SK,'stroke-width':3,opacity:0},h);
 return P;
}
function posePerson(P,s){
 const c=s.col;
 TR(P.g,s.x,s.y,s.sc||1.15,0);
 [P.pantsL,P.pantsR].forEach(e=>A(e,{fill:c.pants}));O(P.legL,s.legsO===undefined?1:s.legsO);O(P.legR,s.legsO===undefined?1:s.legsO);
 A(P.torso,{fill:c.shirt});A(P.tie,{fill:c.tie});
 A(P.jkL,{fill:c.jacket});A(P.jkR,{fill:c.jacket});O(P.jacket,s.jacket);
 [P.neck,P.earL,P.earR,P.face,P.lidL,P.lidR,P.armL.hd,P.armR.hd].forEach(e=>A(e,{fill:c.skin}));
 A(P.hair,{fill:c.hair});
 const sleeve=s.jacket>0.5?c.jacket:c.shirt;A(P.armL.sl,{stroke:sleeve});A(P.armR.sl,{stroke:sleeve});
 A(P.legL,{transform:`rotate(${(s.legL||0).toFixed(2)},-24,-204)`});A(P.legR,{transform:`rotate(${(s.legR||0).toFixed(2)},24,-204)`});
 A(P.armL.a,{transform:`rotate(${(s.armL||0).toFixed(2)},-84,-372)`});A(P.armR.a,{transform:`rotate(${(s.armR||0).toFixed(2)},84,-372)`});
 A(P.head,{transform:`translate(${(s.hdx||0).toFixed(2)},${(s.hdy||0).toFixed(2)}) rotate(${(s.hr||0).toFixed(2)},0,-410)`});
 const lk=s.look||0, lky=s.looky||0;
 A(P.eyeL,{cx:-22+lk,cy:-478+lky});A(P.eyeR,{cx:22+lk,cy:-478+lky});
 const lid=clamp(s.lid||0);A(P.lidL,{height:(lid*24).toFixed(1)});A(P.lidR,{height:(lid*24).toFixed(1)});
 A(P.llL,{y1:-492+lid*24,y2:-492+lid*24});A(P.llR,{y1:-492+lid*24,y2:-492+lid*24});O(P.llL,lid>0.1?1:0);O(P.llR,lid>0.1?1:0);
 const b=s.brow||0, by=s.browy||0;
 A(P.browL,{transform:`translate(0,${by}) rotate(${b},-23,-507)`});A(P.browR,{transform:`translate(0,${by}) rotate(${-b},23,-507)`});
 const m=s.mouth||0;A(P.mouth,{d:`M-18,${(-440-m*0.3).toFixed(1)} Q0,${(-440+m).toFixed(1)} 18,${(-440-m*0.3).toFixed(1)}`});
 O(P.sweat,s.sweat||0);O(P.sweat2,(s.sweat||0)*0.9);
 const sw=(s.sweat||0)>0?((s.t*1.3)%1):0;A(P.sweat,{transform:`translate(0,${(sw*18).toFixed(1)})`});
 O(P.bagL,s.bags||0);O(P.bagR,s.bags||0);O(P.chkL,(s.blush||0)*0.5);O(P.chkR,(s.blush||0)*0.5);
}
function makeAgent(parent){
 const g=el('g',{opacity:0},parent);const inner=el('g',{},g);
 el('ellipse',{cx:0,cy:190,rx:56,ry:10,fill:SK,opacity:0.18},g);
 el('rect',{x:-56,y:62,width:112,height:80,rx:28,fill:'#1D4ED8',stroke:SK,'stroke-width':6},inner);
 el('text',{x:0,y:116,'text-anchor':'middle','font-family':'PJS','font-weight':800,'font-size':38,fill:'#fff'},inner,'mb');
 const arm=el('g',{},inner);el('path',{d:'M50,84 Q86,72 98,40',fill:'none',stroke:SK,'stroke-width':16,'stroke-linecap':'round'},arm);el('path',{d:'M50,84 Q86,72 98,40',fill:'none',stroke:'#2563EB','stroke-width':8,'stroke-linecap':'round'},arm);el('circle',{cx:98,cy:36,r:13,fill:'#F59E0B',stroke:SK,'stroke-width':5},arm);
 el('path',{d:'M-50,84 Q-82,98 -86,126',fill:'none',stroke:SK,'stroke-width':16,'stroke-linecap':'round'},inner);el('path',{d:'M-50,84 Q-82,98 -86,126',fill:'none',stroke:'#2563EB','stroke-width':8,'stroke-linecap':'round'},inner);
 el('line',{x1:0,y1:-70,x2:0,y2:-100,stroke:SK,'stroke-width':7,'stroke-linecap':'round'},inner);
 el('circle',{cx:0,cy:-110,r:13,fill:'#F59E0B',stroke:SK,'stroke-width':5},inner);
 el('rect',{x:-96,y:-26,width:18,height:44,rx:8,fill:'#F59E0B',stroke:SK,'stroke-width':5},inner);el('rect',{x:78,y:-26,width:18,height:44,rx:8,fill:'#F59E0B',stroke:SK,'stroke-width':5},inner);
 el('rect',{x:-82,y:-72,width:164,height:134,rx:42,fill:'#2563EB',stroke:SK,'stroke-width':6},inner);
 el('rect',{x:-62,y:-52,width:124,height:90,rx:26,fill:SK},inner);
 const eL=el('rect',{x:-36,y:-30,width:20,height:32,rx:10,fill:'#10B981'},inner);const eR=el('rect',{x:16,y:-30,width:20,height:32,rx:10,fill:'#10B981'},inner);
 el('path',{d:'M-18,16 Q0,28 18,16',fill:'none',stroke:'#10B981','stroke-width':6,'stroke-linecap':'round'},inner);
 const dots=el('g',{opacity:0,transform:'translate(0,-168)'},g);el('rect',{x:-56,y:-26,width:112,height:52,rx:26,fill:'#fff',stroke:SK,'stroke-width':5},dots);
 const ds=[-24,0,24].map(x=>el('circle',{cx:x,cy:0,r:8,fill:'#2563EB'},dots));
 return {g,inner,arm,eL,eR,dots,ds};
}
