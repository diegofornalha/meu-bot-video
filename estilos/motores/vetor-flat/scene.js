const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const eo=k=>1-Math.pow(1-clamp(k),3);
const eio=k=>{k=clamp(k);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
const eback=k=>{k=clamp(k);const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(k-1,3)+c1*Math.pow(k-1,2)};
function win(t,a,b,f=0.4){if(t<a||t>b)return 0;return Math.min(clamp((t-a)/f),clamp((b-t)/f));}
function wins(t,arr,f=0.4){let v=0;arr.forEach(([a,b])=>v=Math.max(v,win(t,a,b,f)));return v;}
function hx(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
function mix(c1,c2,k){const a=hx(c1),b=hx(c2);k=clamp(k);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*k).toString(16).padStart(2,'0')).join('')}
function kf(t,arr){if(t<=arr[0][0])return arr[0][1];for(let i=1;i<arr.length;i++){if(t<=arr[i][0]){const[t0,v0]=arr[i-1],[t1,v1]=arr[i];return lerp(v0,v1,eio((t-t0)/(t1-t0)))}}return arr[arr.length-1][1]}
function A(e,attrs){e=typeof e==='string'?$(e):e;for(const k in attrs)e.setAttribute(k,attrs[k]);}
function O(e,v){(typeof e==='string'?$(e):e).setAttribute('opacity',clamp(v).toFixed(3));}
function TR(e,x,y,s=1,r=0){(typeof e==='string'?$(e):e).setAttribute('transform',`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)}) scale(${Math.max(0.0001,s).toFixed(4)})`);}
function el(tag,attrs,parent,html){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html!==undefined)e.innerHTML=html;if(parent)parent.appendChild(e);return e;}
function tx(parent,x,y,str,size,fill,o={}){return el('text',{x,y,'text-anchor':o.anchor||'middle','font-family':o.mono?'Space Mono':'Plus Jakarta Sans','font-weight':o.w||800,'font-size':size,fill},parent,str);}
const B='#2563EB',BD='#1D4ED8',AM='#F59E0B',GR='#10B981',INK='#0F172A',WH='#FFFFFF';
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
const D2R=Math.PI/180;
function rr(parent,x,y,w,h,r,fill,sw=6,extra={}){return el('rect',Object.assign({x,y,width:w,height:h,rx:r,fill,stroke:INK,'stroke-width':sw},extra),parent);}
function card(parent,x,y,w,h,r=40,fill='#F8FAFC'){const g=el('g',{},parent);rr(g,x+10,y+12,w,h,r,INK,0);rr(g,x,y,w,h,r,fill,6);return g;}

/* ---------------- PERSON RIG ---------------- */
const HEAD_SVG=(glasses,hairD)=>`
 <circle class="sk" cx="-96" cy="-318" r="20" stroke="${INK}" stroke-width="5"/>
 <circle class="sk" cx="96" cy="-318" r="20" stroke="${INK}" stroke-width="5"/>
 <ellipse class="sk" cx="0" cy="-322" rx="96" ry="106" stroke="${INK}" stroke-width="6"/>
 <path class="hr" d="${hairD}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
 <circle class="chk" cx="-62" cy="-280" r="15" fill="${AM}" opacity="0"/>
 <circle class="chk" cx="62" cy="-280" r="15" fill="${AM}" opacity="0"/>
 <path class="bag" d="M-56,-292 Q-36,-284 -16,-292" fill="none" stroke="#64748B" stroke-width="4" stroke-linecap="round"/>
 <path class="bag" d="M16,-292 Q36,-284 56,-292" fill="none" stroke="#64748B" stroke-width="4" stroke-linecap="round"/>
 <circle class="eye" cx="-36" cy="-322" r="10" fill="${INK}"/>
 <circle class="eye" cx="36" cy="-322" r="10" fill="${INK}"/>
 <rect class="sk lid" x="-56" y="-343" width="40" height="0"/>
 <rect class="sk lid" x="16" y="-343" width="40" height="0"/>
 <line class="ll" x1="-54" y1="-341" x2="-18" y2="-341" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
 <line class="ll" x1="18" y1="-341" x2="54" y2="-341" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
 ${glasses?`<g fill="#FFFFFF" fill-opacity="0.12" stroke="${INK}" stroke-width="6"><circle cx="-36" cy="-322" r="28"/><circle cx="36" cy="-322" r="28"/><line x1="-8" y1="-324" x2="8" y2="-324"/></g>`:''}
 <line class="brL" x1="-58" y1="-366" x2="-16" y2="-368" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
 <line class="brR" x1="16" y1="-368" x2="58" y2="-366" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
 <path class="mo" d="M-32,-262 Q0,-262 32,-262" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
 <ellipse class="moO" cx="0" cy="-258" rx="13" ry="16" fill="${INK}" opacity="0"/>
 <path class="sw" d="M110,-380 C118,-368 122,-360 122,-354 A12,12 0 0 1 98,-354 C98,-360 102,-368 110,-380 Z" fill="#7DD3FC" stroke="${INK}" stroke-width="3" opacity="0"/>`;
const HAIR_M='M-100,-326 C-110,-420 -42,-454 4,-448 C64,-452 112,-414 100,-328 C88,-372 50,-392 10,-386 C-30,-398 -80,-380 -100,-326 Z';
const HAIR_V='M-98,-336 C-104,-414 -46,-446 0,-444 C50,-446 104,-414 98,-336 C86,-376 48,-394 0,-392 C-48,-394 -86,-376 -98,-336 Z';
const HAIR_F='M-104,-300 C-120,-420 -40,-458 6,-450 C70,-456 122,-410 104,-300 L112,-170 L74,-176 L84,-300 C70,-370 40,-388 4,-384 C-36,-388 -70,-370 -84,-300 L-74,-176 L-112,-170 Z';
function makePerson(parent,C,opt={}){
 const g=el('g',{},parent);const P={g,C,opt};
 const limb=(par,w)=>[el('path',{fill:'none',stroke:INK,'stroke-width':w+12,'stroke-linecap':'round','stroke-linejoin':'round'},par),el('path',{fill:'none','stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'},par)];
 P.legs=el('g',{},g);
 P.legB=limb(P.legs,30);P.shoeB=el('ellipse',{rx:30,ry:14,fill:INK},P.legs);
 P.legF=limb(P.legs,30);P.shoeF=el('ellipse',{rx:30,ry:14,fill:INK},P.legs);
 P.up=el('g',{},g);
 P.armB=limb(P.up,26);P.handB=el('circle',{r:16,stroke:INK,'stroke-width':5},P.up);
 P.neck=el('rect',{x:-20,y:-418,width:40,height:34,rx:10,stroke:INK,'stroke-width':5},P.up);
 P.torso=el('path',{d:'M-58,-394 Q-68,-300 -54,-220 L54,-220 Q68,-300 58,-394 Q0,-410 -58,-394 Z',stroke:INK,'stroke-width':6,'stroke-linejoin':'round'},P.up);
 el('rect',{x:-56,y:-240,width:112,height:18,rx:4,fill:INK},P.up);
 if(opt.tie!==false){P.tie=el('path',{d:'M-8,-390 L8,-390 L13,-300 L0,-282 L-13,-300 Z',stroke:INK,'stroke-width':4,'stroke-linejoin':'round'},P.up);}
 el('path',{d:'M-26,-401 L-4,-380 L-14,-376 Z M26,-401 L4,-380 L14,-376 Z',fill:'#FFFFFF',stroke:INK,'stroke-width':4,'stroke-linejoin':'round'},P.up);
 P.armF=limb(P.up,26);P.handF=el('circle',{r:16,stroke:INK,'stroke-width':5},P.up);
 P.prop=el('g',{},P.up);
 P.head=el('g',{},P.up,HEAD_SVG(opt.glasses!==false,opt.hair||HAIR_M));
 P.q=c=>P.head.querySelectorAll('.'+c);
 return P;
}
const POSE0={x:0,y:0,s:1,dir:1,rot:0,lean:0,legs:[4,0,-4,0],arms:[8,12,-8,12],tilt:0,lid:0,mouth:0,mood:0,look:0,sweat:0,hideLegs:false,pivot:false,open:0,bags:0,brow:0};
function setPose(P,p){p=Object.assign({},POSE0,p);const C=P.C,m=p.mood;
 const col=k=>mix(C[k][0],C[k][1],m);
 const skin=col('skin'),shirt=col('shirt'),pants=col('pants');
 P.g.setAttribute('transform',`translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${p.rot.toFixed(2)}) scale(${(p.s*p.dir).toFixed(4)},${p.s.toFixed(4)})${p.pivot?' translate(0,225)':''}`);
 P.legs.setAttribute('opacity',p.hideLegs?0:1);
 const leg=(L,shoe,hx,a,k)=>{const h=[hx,-225];const kn=[h[0]+112*Math.sin(a*D2R),h[1]+112*Math.cos(a*D2R)];const b=(a-k)*D2R;const ft=[kn[0]+108*Math.sin(b),kn[1]+108*Math.cos(b)];
  const d=`M${h[0]},${h[1]} L${kn[0].toFixed(1)},${kn[1].toFixed(1)} L${ft[0].toFixed(1)},${ft[1].toFixed(1)}`;L[0].setAttribute('d',d);L[1].setAttribute('d',d);L[1].setAttribute('stroke',pants);
  A(shoe,{cx:(ft[0]+14).toFixed(1),cy:(ft[1]+6).toFixed(1),transform:`rotate(${(-(a-k)*0.3).toFixed(1)},${ft[0].toFixed(1)},${ft[1].toFixed(1)})`});};
 leg(P.legB,P.shoeB,-6,p.legs[2],p.legs[3]);leg(P.legF,P.shoeF,6,p.legs[0],p.legs[1]);
 P.up.setAttribute('transform',`rotate(${p.lean.toFixed(2)},0,-225)`);
 const arm=(L,hand,sx,a,e)=>{const s=[sx,-378];const el_=[s[0]+92*Math.sin(a*D2R),s[1]+92*Math.cos(a*D2R)];const b=(a+e)*D2R;const hd=[el_[0]+86*Math.sin(b),el_[1]+86*Math.cos(b)];
  const d=`M${s[0]},${s[1]} L${el_[0].toFixed(1)},${el_[1].toFixed(1)} L${hd[0].toFixed(1)},${hd[1].toFixed(1)}`;L[0].setAttribute('d',d);L[1].setAttribute('d',d);L[1].setAttribute('stroke',shirt);A(hand,{cx:hd[0].toFixed(1),cy:hd[1].toFixed(1),fill:skin});return hd;};
 arm(P.armB,P.handB,-40,p.arms[2],p.arms[3]);const hf=arm(P.armF,P.handF,40,p.arms[0],p.arms[1]);
 P.prop.setAttribute('transform',`translate(${hf[0].toFixed(1)},${hf[1].toFixed(1)}) rotate(${(p.propRot||0).toFixed(1)})`);
 A(P.neck,{fill:skin});A(P.torso,{fill:shirt});if(P.tie)A(P.tie,{fill:col('tie')});
 P.head.setAttribute('transform',`translate(0,-396) rotate(${p.tilt.toFixed(2)}) scale(0.62) translate(0,214)`);
 P.q('sk').forEach(e=>e.setAttribute('fill',skin));P.q('hr').forEach(e=>e.setAttribute('fill',col('hair')));
 P.q('eye').forEach((e,i)=>A(e,{cx:(i?36:-36)+p.look,cy:-322+(p.eyeY||0)}));
 const lid=clamp(p.lid);P.q('lid').forEach(e=>A(e,{height:(lid*32).toFixed(1)}));
 P.q('ll').forEach(e=>{A(e,{y1:-341+lid*30,y2:-341+lid*30});O(e,lid>0.12?1:0);});
 P.q('chk').forEach(e=>O(e,clamp(m*0.5+(p.blush||0))));P.q('bag').forEach(e=>O(e,p.bags));
 const br=p.brow;P.q('brL')[0].setAttribute('transform',`translate(0,${(-Math.abs(br)*4).toFixed(1)}) rotate(${(-br*14).toFixed(1)},-58,-366)`);
 P.q('brR')[0].setAttribute('transform',`translate(0,${(-Math.abs(br)*4).toFixed(1)}) rotate(${(br*14).toFixed(1)},58,-366)`);
 const c=p.mouth*24;P.q('mo')[0].setAttribute('d',`M-32,${-262-c*0.3} Q0,${-262+c} 32,${-262-c*0.3}`);O(P.q('mo')[0],1-p.open);O(P.q('moO')[0],p.open);
 O(P.q('sw')[0],p.sweat);
}
function runPose(ph,amp=1){const s=Math.sin(ph),c=Math.cos(ph);
 return {legs:[34*s*amp,(18+46*(0.5+0.5*Math.sin(ph-1.3)))*amp,-34*s*amp,(18+46*(0.5+0.5*Math.sin(ph+Math.PI-1.3)))*amp],arms:[-38*s*amp,(60+10*c)*Math.max(amp,0.2),38*s*amp,(60-10*c)*Math.max(amp,0.2)],bob:-Math.abs(s)*14*amp};}
function walkPose(ph,amp=1){const s=Math.sin(ph);return {legs:[22*s*amp,(6+20*(0.5+0.5*Math.sin(ph-1.3)))*amp,-22*s*amp,(6+20*(0.5+0.5*Math.sin(ph+Math.PI-1.3)))*amp],arms:[-20*s*amp,16,20*s*amp,16],bob:-Math.abs(s)*5*amp};}
function blend(a,b,k){if(Array.isArray(a))return a.map((v,i)=>lerp(v,b[i],k));return lerp(a,b,k);}
const RAF_C={skin:['#BDB7B1','#E0B690'],shirt:['#C5C9CF','#F4F6FA'],tie:['#7A7D83','#B72B35'],hair:['#55595F','#382B21'],pants:['#4B5563','#1E3A8A']};
const VIZ_C={skin:['#865C40','#865C40'],shirt:['#D3E2F5','#D3E2F5'],tie:['#457B3B','#457B3B'],hair:['#1A1A1A','#1A1A1A'],pants:['#334155','#334155']};
/* ---- motor vetor-flat: o roteiro.json (window.ROTEIRO) troca as cores do elenco e a frase da ordem ---- */
const RT=window.ROTEIRO||{};
(function(){const ok=v=>/^#[0-9a-f]{6}$/i.test(v||'');
 const cinza=c=>{const [r,g,b]=hx(c),l=Math.round(.3*r+.59*g+.11*b),q=Math.round(l*.85+30);return mix(c,'#'+[q,q,q].map(v=>Math.min(255,v).toString(16).padStart(2,'0')).join(''),.82);};
 const v=(RT.elenco||{}).voce||{},r=(RT.elenco||{}).rival||{};
 for(const [k,kk] of [['pele','skin'],['camisa','shirt'],['gravata','tie'],['cabelo','hair']]){
  if(ok(v[k]))RAF_C[kk]=[cinza(v[k]),v[k]];
  if(ok(r[k]))VIZ_C[kk]=[r[k],r[k]];}})();
function quebra(f,n=24,max=4){const w=String(f).split(/\s+/),L=[];let c='';for(const x of w){if((c+' '+x).trim().length>n&&c){L.push(c);c=x;}else c=(c+' '+x).trim();}if(c)L.push(c);return L.length<=max?L:null;}
const ANA_C={skin:['#C68E6A','#C68E6A'],shirt:['#FBBF24','#FBBF24'],tie:['#000000','#000000'],hair:['#3B2416','#3B2416'],pants:['#475569','#475569']};

/* ---------------- AGENT (mb) ---------------- */
function makeAgent(parent){const g=el('g',{},parent);
 g.innerHTML=`<ellipse cx="0" cy="186" rx="56" ry="10" fill="${INK}" opacity="0.18" class="shadow"/>
 <g class="arm"><path d="M48,82 Q84,70 96,36" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M48,82 Q84,70 96,36" fill="none" stroke="${B}" stroke-width="8" stroke-linecap="round"/><circle cx="96" cy="32" r="13" fill="${AM}" stroke="${INK}" stroke-width="5"/></g>
 <path d="M-48,82 Q-80,96 -84,124" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M-48,82 Q-80,96 -84,124" fill="none" stroke="${B}" stroke-width="8" stroke-linecap="round"/>
 <rect x="-56" y="60" width="112" height="84" rx="30" fill="${BD}" stroke="${INK}" stroke-width="6"/>
 <text x="0" y="116" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="40" fill="#FFFFFF">mb</text>
 <line x1="0" y1="-70" x2="0" y2="-100" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
 <circle cx="0" cy="-110" r="13" fill="${AM}" stroke="${INK}" stroke-width="5"/>
 <rect x="-96" y="-26" width="18" height="44" rx="8" fill="${AM}" stroke="${INK}" stroke-width="5"/>
 <rect x="78" y="-26" width="18" height="44" rx="8" fill="${AM}" stroke="${INK}" stroke-width="5"/>
 <rect x="-82" y="-72" width="164" height="134" rx="42" fill="${B}" stroke="${INK}" stroke-width="6"/>
 <rect x="-62" y="-52" width="124" height="90" rx="26" fill="${INK}"/>
 <rect class="ey" x="-36" y="-30" width="20" height="32" rx="10" fill="${GR}"/>
 <rect class="ey" x="16" y="-30" width="20" height="32" rx="10" fill="${GR}"/>
 <path d="M-18,16 Q0,28 18,16" fill="none" stroke="${GR}" stroke-width="6" stroke-linecap="round"/>`;
 return g;}
function setAgent(g,x,y,s,t,o={}){const bob=Math.sin(t*3+(o.ph||0))*6;TR(g,x,y+bob,s,o.rot||0);
 const arm=g.querySelector('.arm');arm.setAttribute('transform',`rotate(${((o.wave||0)*Math.sin(t*12)*22-(o.wave||0)*10).toFixed(1)},48,82)`);
 const bl=((t+(o.ph||0))%3.1)<0.13?0.15:1;g.querySelectorAll('.ey').forEach(e=>e.setAttribute('transform',`translate(0,${(-14*(1-bl)).toFixed(1)}) scale(1,${bl})`));
 g.querySelectorAll('.ey').forEach((e,i)=>e.setAttribute('transform',`translate(${i?16:-36},-14) scale(1,${bl}) translate(${i?-16:36},14)`));
 O(g,o.op===undefined?1:o.op);}
function miniBot(parent,x,y,s){const g=el('g',{transform:`translate(${x},${y}) scale(${s})`},parent);
 el('rect',{x:-40,y:-34,width:80,height:68,rx:22,fill:B,stroke:INK,'stroke-width':5},g);el('rect',{x:-29,y:-23,width:58,height:42,rx:13,fill:INK},g);
 el('rect',{x:-17,y:-14,width:10,height:18,rx:5,fill:GR},g);el('rect',{x:7,y:-14,width:10,height:18,rx:5,fill:GR},g);
 el('line',{x1:0,y1:-34,x2:0,y2:-48,stroke:INK,'stroke-width':5,'stroke-linecap':'round'},g);el('circle',{cx:0,cy:-52,r:8,fill:AM,stroke:INK,'stroke-width':4},g);return g;}
function checkBadge(parent,x,y,r=30){const g=el('g',{transform:`translate(${x},${y})`},parent);el('circle',{r,fill:GR,stroke:INK,'stroke-width':5},g);
 el('path',{d:`M${-r*0.42},0 L${-r*0.12},${r*0.32} L${r*0.45},${-r*0.3}`,fill:'none',stroke:'#fff','stroke-width':r*0.2,'stroke-linecap':'round','stroke-linejoin':'round'},g);return g;}

/* ---------------- CHAT CARD ---------------- */
let CLIPN=0;
function chatCard(parent,o){const g=el('g',{opacity:0},parent);const {x,y,w,h}=o;
 card(g,x,y,w,h,42);
 el('path',{d:`M${x+3},${y+96} L${x+3},${y+42} Q${x+3},${y+3} ${x+42},${y+3} L${x+w-42},${y+3} Q${x+w-3},${y+3} ${x+w-3},${y+42} L${x+w-3},${y+96} Z`,fill:B},g);
 el('line',{x1:x,y1:y+96,x2:x+w,y2:y+96,stroke:INK,'stroke-width':6},g);
 if(o.avatar==='bot')miniBot(g,x+66,y+52,0.62);else{el('circle',{cx:x+66,cy:y+50,r:30,fill:o.avColor||AM,stroke:INK,'stroke-width':5},g);
  el('circle',{cx:x+66,cy:y+42,r:11,fill:'#fff'},g);el('path',{d:`M${x+46},${y+70} Q${x+66},${y+50} ${x+86},${y+70}`,fill:'#fff'},g);}
 tx(g,x+114,y+64,o.title,40,'#fff',{anchor:'start'});
 const id='clip'+(CLIPN++);const cp=el('clipPath',{id},g);el('rect',{x:x+6,y:y+100,width:w-12,height:h-106},cp);
 const content=el('g',{'clip-path':`url(#${id})`},g);
 const C={g,content,bubbles:[],cy:y+126,x,y,w,h};
 C.add=(side,lines,t,op={})=>{const bg_=el('g',{opacity:0},content);const lh=46;const bh=lines.length*lh+30;
  const texts=lines.map((L,i)=>tx(bg_,0,0,L,37,INK,{anchor:'start',w:700}));
  let tw=0;texts.forEach(e=>tw=Math.max(tw,e.getComputedTextLength()));const extra=op.check?54:0;const bw=tw+48+extra;
  const icon=op.icon?62:0;const bx=side==='in'?x+28+icon:x+w-28-icon-bw;const by=C.cy;
  const fill=side==='in'?'#FFFFFF':(op.fill||'#D1FAE5');
  rr(bg_,bx,by,bw,bh,24,fill,5);texts.forEach((e,i)=>{bg_.appendChild(e);A(e,{x:bx+24,y:by+15+lh*(i+1)-10});});
  if(op.check){const ck=checkBadge(bg_,bx+bw-34,by+bh/2,19);ck.setAttribute('class','ck');}
  if(icon){miniBot(bg_,side==='in'?x+28+26:x+w-28-26,by+bh-30,0.52);}
  let ty=null;if(op.typing!==undefined){ty=el('g',{opacity:0},content);const tbx=side==='in'?x+28+icon:x+w-28-icon-130;rr(ty,tbx,by,130,64,24,fill,5);
   [0,1,2].forEach(i=>el('circle',{cx:tbx+35+i*30,cy:by+32,r:9,fill:B,class:'td'},ty));if(icon)miniBot(ty,side==='in'?x+28+26:x+w-28-26,by+34,0.52);}
  C.bubbles.push({g:bg_,t,ty,tt:op.typing,cx:side==='in'?bx:bx+bw,cy:by+bh/2,bh,top:by,freeze:op.freeze});C.cy+=bh+18;return C;};
 C.update=(t)=>{let bottom=0;C.bubbles.forEach(b=>{if(t>=b.t||(b.tt!==undefined&&t>=b.tt))bottom=Math.max(bottom,b.top+b.bh);});
  const sc=Math.max(0,bottom-(y+h-24));content.setAttribute('transform',`translate(0,${(-sc).toFixed(1)})`);
  C.bubbles.forEach(b=>{const k=t>=b.t?1:0;const s=0.6+0.4*eback((t-b.t)/0.3);O(b.g,k?clamp((t-b.t)/0.12):0);
   b.g.setAttribute('transform',`translate(${b.cx},${b.cy}) scale(${k?s:0.6}) translate(${-b.cx},${-b.cy})`);
   if(b.ty){const on=(t>=b.tt&&t<b.t);O(b.ty,on?1:0);b.ty.querySelectorAll('.td').forEach((d,i)=>{const yy=b.freeze&&t>b.freeze?0:Math.sin(t*12-i*0.9)*6;d.setAttribute('transform',`translate(0,${yy.toFixed(1)})`);});}});};
 return C;}
function showCard(g,t,a,b,cx,cy){const v=win(t,a,b,0.3);const s=0.85+0.15*eback((t-a)/0.35);O(g,v);g.setAttribute('transform',`translate(${cx},${cy}) scale(${t<b-0.3?s:1}) translate(${-cx},${-cy})`);}
/* ================= BUILD ================= */
const R={};let BUILT=false;
function ptsPath(pts){return 'M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L')+' Z';}
function circlePts(cx,cy,r,n=72){const a=[];for(let i=0;i<n;i++){const th=i/n*Math.PI*2-Math.PI/2;a.push([cx+r*Math.cos(th),cy+r*Math.sin(th)]);}return a;}
function starPts(cx,cy,r1,r2,n=12){const a=[];for(let i=0;i<n*2;i++){const th=i/(n*2)*Math.PI*2-Math.PI/2;const r=i%2?r1:r2;a.push([cx+r*Math.cos(th),cy+r*Math.sin(th)]);}return a;}
const RUNNER=[[-20,-405],[-58,-420],[-72,-468],[-55,-505],[-20,-528],[20,-528],[55,-505],[72,-468],[58,-420],[20,-405],[60,-395],[130,-330],[112,-308],[55,-350],[60,-230],[120,-140],[98,-8],[66,-14],[82,-128],[20,-198],[-30,-118],[-118,-78],[-130,-104],[-62,-150],[-56,-232],[-60,-340],[-118,-282],[-140,-302],[-70,-395]];
function zPath(parent){return el('path',{d:'M-18,-18 L18,-18 L-18,18 L18,18',fill:'none',stroke:'#E0E7FF','stroke-width':7,'stroke-linecap':'round','stroke-linejoin':'round'},parent);}
function phoneProp(parent){const g=el('g',{opacity:0},parent);rr(g,-20,-36,40,72,9,INK,0);rr(g,-16,-31,32,58,6,'#60A5FA',0);return g;}
function handsetProp(parent){const g=el('g',{opacity:0},parent);el('path',{d:'M-10,-46 Q-24,-46 -24,-30 L-24,30 Q-24,46 -10,46',fill:'none',stroke:INK,'stroke-width':20,'stroke-linecap':'round'},g);el('path',{d:'M-10,-46 Q-24,-46 -24,-30 L-24,30 Q-24,46 -10,46',fill:'none',stroke:'#475569','stroke-width':10,'stroke-linecap':'round'},g);return g;}
function cupProp(parent){const g=el('g',{opacity:0},parent);el('path',{d:'M-22,-30 L22,-30 L18,22 Q0,30 -18,22 Z',fill:'#fff',stroke:INK,'stroke-width':5},g);el('path',{d:'M22,-18 Q38,-14 34,2 Q30,12 19,10',fill:'none',stroke:INK,'stroke-width':5},g);return g;}
function folderProp(parent){const g=el('g',{opacity:0},parent);rr(g,-46,-30,92,62,8,AM,5);el('path',{d:'M-46,-30 L-46,-40 L-14,-40 L-6,-30',fill:AM,stroke:INK,'stroke-width':5},g);return g;}

function build(){
 const root=$('root');
 /* ---------- HOOK ---------- */
 const H=R.hook=el('g',{},root);
 el('rect',{x:0,y:0,width:1080,height:1920,fill:'#0F172A'},H);el('rect',{x:0,y:0,width:1080,height:1920,fill:'url(#gd)'},H);
 el('rect',{x:0,y:1250,width:1080,height:670,fill:'#111C33'},H);
 R.hStand=el('g',{opacity:0},H);
 el('path',{d:'M540,800 L360,1255 M540,800 L720,1255',stroke:INK,'stroke-width':30,'stroke-linecap':'round'},R.hStand);
 el('path',{d:'M540,800 L360,1255 M540,800 L720,1255',stroke:'#64748B','stroke-width':18,'stroke-linecap':'round'},R.hStand);
 rr(R.hStand,300,1240,480,28,14,'#475569',6);
 R.hFace=el('circle',{cx:540,cy:800,r:330,fill:'#F8FAFC'},H);
 R.hTicks=el('g',{},H);for(let i=0;i<12;i++){const a=i*30;el('rect',{x:-7,y:-312,width:14,height:i%3?30:52,rx:6,fill:INK,transform:`translate(540,800) rotate(${a})`},R.hTicks);}
 R.hDig=el('g',{},H);rr(R.hDig,412,900,256,92,22,INK,0);tx(R.hDig,540,968,'22:00',70,AM,{mono:true,w:700});
 R.hSpokes=el('g',{opacity:0},H);for(let i=0;i<8;i++)el('line',{x1:0,y1:0,x2:0,y2:-318,stroke:'#64748B','stroke-width':10,transform:`rotate(${i*45})`},R.hSpokes);
 R.hRim=el('circle',{cx:540,cy:800,r:330,fill:'none',stroke:INK,'stroke-width':26},H);
 R.hRim2=el('circle',{cx:540,cy:800,r:330,fill:'none',stroke:'#94A3B8','stroke-width':12,opacity:0},H);
 R.hHour=el('path',{d:ptsPath([[-16,30],[16,30],[12,-170],[0,-190],[-12,-170]]),fill:INK},H);
 R.hMin=el('path',{d:ptsPath([[-11,36],[11,36],[8,-262],[0,-284],[-8,-262]]),fill:B},H);
 const runPts=RUNNER.map(p=>[540+p[0]*0.9,1112+p[1]*0.9]);
 R.hMorphF=flubber.interpolate([[-11,36],[11,36],[8,-262],[0,-284],[-8,-262]].map(p=>[540+p[0],800+p[1]]),runPts,{maxSegmentLength:6});
 R.hHub=el('circle',{cx:540,cy:800,r:26,fill:AM,stroke:INK,'stroke-width':6},H);
 R.hRaf=makePerson(H,RAF_C);
 R.wa=el('g',{opacity:0},H);
 el('path',{d:'M-70,-46 Q-70,-70 -46,-70 L46,-70 Q70,-70 70,-46 L70,18 Q70,42 46,42 L-20,42 L-52,72 L-44,42 L-46,42 Q-70,42 -70,18 Z',fill:GR,stroke:INK,'stroke-width':6,'stroke-linejoin':'round'},R.wa);
 [-28,0,28].forEach(x=>el('circle',{cx:x,cy:-14,r:9,fill:'#fff'},R.wa));
 el('circle',{cx:66,cy:-66,r:28,fill:AM,stroke:INK,'stroke-width':5},R.wa);tx(R.wa,66,-54,'1',34,INK);

 /* ---------- OFFICE ---------- */
 const F=R.off=el('g',{opacity:0,transform:'translate(0,300)'},root);
 R.oWall=el('rect',{x:0,y:-400,width:1080,height:1590},F);
 R.oGrid=el('rect',{x:0,y:-400,width:1080,height:1590,fill:'url(#gl)',opacity:0},F);
 R.oWarm=el('rect',{x:0,y:-400,width:1080,height:1590,fill:'#FDBA74',opacity:0},F);
 R.oFloor=el('rect',{x:0,y:1190,width:1080,height:730},F);el('rect',{x:0,y:1184,width:1080,height:12,fill:INK},F);
 // frames on wall
 R.oFrames=el('g',{},F);[[120,560],[280,560]].forEach(([x,y])=>{rr(R.oFrames,x,y,120,90,8,'#F8FAFC',5);el('rect',{x:x+20,y:y+22,width:80,height:10,rx:5,fill:'#CBD5E1'},R.oFrames);el('rect',{x:x+30,y:y+44,width:60,height:10,rx:5,fill:'#CBD5E1'},R.oFrames);el('circle',{cx:x+60,cy:y+70,r:8,fill:AM},R.oFrames);});
 // sunset (behind clock)
 R.oSun=el('g',{opacity:0},F);
 el('rect',{x:0,y:-400,width:1080,height:1210,fill:'#FDBA74'},R.oSun);el('rect',{x:0,y:520,width:1080,height:290,fill:'#FB923C',opacity:0.55},R.oSun);
 R.oSunDisk=el('path',{fill:AM,stroke:INK,'stroke-width':8},F);
 R.oSky=el('g',{opacity:0},F);
 const sky=[[0,640,110],[110,580,90],[200,660,120],[320,600,80],[400,540,110],[510,630,90],[600,590,120],[720,650,90],[810,560,110],[920,620,160]];
 sky.forEach(([x,y,w])=>el('rect',{x,y,width:w,height:810-y,fill:'#1E3A8A',stroke:INK,'stroke-width':5},R.oSky));
 for(let i=0;i<22;i++){const b=sky[i%10];el('rect',{x:b[0]+16+(i*37)%(b[2]-36),y:b[1]+24+((i*53)%120),width:16,height:20,rx:3,fill:'#FDE68A'},R.oSky);}
 el('rect',{x:0,y:806,width:1080,height:10,fill:INK},R.oSky);
 R.oClock=el('g',{},F);
 R.oClockFace=el('circle',{cx:0,cy:0,r:85,fill:'#F8FAFC',stroke:INK,'stroke-width':8},R.oClock);
 R.oClockTicks=el('g',{},R.oClock);for(let i=0;i<12;i++)el('rect',{x:-3,y:-78,width:6,height:i%3?10:18,rx:3,fill:INK,transform:`rotate(${i*30})`},R.oClockTicks);
 R.oHour=el('rect',{x:-6,y:-48,width:12,height:56,rx:6,fill:INK},R.oClock);R.oMin=el('rect',{x:-4,y:-70,width:8,height:78,rx:4,fill:B},R.oClock);
 el('circle',{cx:0,cy:0,r:9,fill:AM,stroke:INK,'stroke-width':4},R.oClock);
 R.oClockMorph=flubber.interpolate(circlePts(0,0,85,72),starPts(0,0,80,108,16),{maxSegmentLength:5});
 // door
 R.oDoor=el('g',{},F);
 el('rect',{x:900,y:752,width:150,height:440,fill:INK},R.oDoor);R.oDoorIn=el('rect',{x:910,y:762,width:130,height:424,fill:'#334155'},R.oDoor);
 R.ana=makePerson(R.oDoor,ANA_C,{glasses:false,tie:false,hair:HAIR_F});
 R.anaBub=el('g',{opacity:0},F);
 R.vizO=makePerson(R.oDoor,VIZ_C,{glasses:false,hair:HAIR_V});R.vizO.mobile=phoneProp(R.vizO.prop);
 R.oDoorP=el('rect',{x:910,y:762,width:130,height:424,stroke:INK,'stroke-width':5},R.oDoor);R.oKnob=el('circle',{cx:925,cy:980,r:9,fill:AM,stroke:INK,'stroke-width':4},R.oDoor);
 // phone table
 R.oPT=el('g',{},F);rr(R.oPT,90,1010,150,24,8,null,6);R.oPTtop=R.oPT.lastChild;el('rect',{x:110,y:1034,width:14,height:156,fill:INK},R.oPT);el('rect',{x:206,y:1034,width:14,height:156,fill:INK},R.oPT);
 rr(R.oPT,115,970,100,42,14,'#475569',5);R.oPHset=el('g',{},R.oPT);el('path',{d:'M110,966 Q165,936 220,966',fill:'none',stroke:INK,'stroke-width':22,'stroke-linecap':'round'},R.oPHset);el('path',{d:'M110,966 Q165,936 220,966',fill:'none',stroke:'#475569','stroke-width':12,'stroke-linecap':'round'},R.oPHset);
 R.oRing=el('g',{opacity:0},F);[0,1].forEach(i=>{el('path',{d:`M${100-i*22},${930-i*16} Q${80-i*22},${960} ${100-i*22},${990+i*16}`,fill:'none',stroke:AM,'stroke-width':7,'stroke-linecap':'round'},R.oRing);el('path',{d:`M${230+i*22},${930-i*16} Q${250+i*22},${960} ${230+i*22},${990+i*16}`,fill:'none',stroke:AM,'stroke-width':7,'stroke-linecap':'round'},R.oRing);});
 // cabinet + pile
 R.oPile=el('g',{},F);rr(R.oPile,705,1030,170,160,10,null,6);R.oCab=R.oPile.lastChild;el('line',{x1:705,y1:1110,x2:875,y2:1110,stroke:INK,'stroke-width':5},R.oPile);
 R.oPileItems=[];for(let i=0;i<12;i++){const r=rr(R.oPile,720+((i*7)%14)-7,1004-i*22,140,24,5,i%2?'#D1D5DB':'#9CA3AF',4);R.oPileItems.push(r);}
 // wheel
 R.oWheel=el('g',{},F);
 R.oWStand=el('g',{},R.oWheel);el('path',{d:'M290,930 L150,1190 M290,930 L430,1190',stroke:INK,'stroke-width':26,'stroke-linecap':'round'},R.oWStand);el('path',{d:'M290,930 L150,1190 M290,930 L430,1190',stroke:'#64748B','stroke-width':14,'stroke-linecap':'round'},R.oWStand);
 R.oWSpokes=el('g',{},R.oWheel);for(let i=0;i<8;i++)el('line',{x1:0,y1:0,x2:0,y2:-240,stroke:'#64748B','stroke-width':9,transform:`rotate(${i*45})`},R.oWSpokes);
 R.oWRim=el('g',{},R.oWheel);el('circle',{cx:290,cy:930,r:250,fill:'none',stroke:INK,'stroke-width':24},R.oWRim);el('circle',{cx:290,cy:930,r:250,fill:'none',stroke:'#94A3B8','stroke-width':11},R.oWRim);
 R.oWHub=el('circle',{cx:290,cy:930,r:22,fill:AM,stroke:INK,'stroke-width':6},R.oWheel);
 const ring=[];for(let i=0;i<=90;i++){const th=(i/90)*Math.PI*2*0.995-Math.PI/2;ring.push([290+262*Math.cos(th),930+262*Math.sin(th)]);}for(let i=90;i>=0;i--){const th=(i/90)*Math.PI*2*0.995-Math.PI/2;ring.push([290+238*Math.cos(th),930+238*Math.sin(th)]);}
 const tg=[];for(let i=0;i<8;i++){const th=i/8*Math.PI*2+0.3;tg.push(circlePts(290+430*Math.cos(th),930+430*Math.sin(th),22,24));}
 R.oWBreakF=flubber.separate(ring,tg,{single:true,maxSegmentLength:8});
 R.oWBreak=el('path',{fill:'#94A3B8',stroke:INK,'stroke-width':4,opacity:0},F);
 // Rafael
 R.raf=makePerson(F,RAF_C);R.raf.handset=handsetProp(R.raf.prop);R.raf.folder=folderProp(R.raf.prop);R.raf.cup=cupProp(R.raf.prop);R.raf.mobile=phoneProp(R.raf.prop);
 // desk
 R.oDesk=el('g',{},F);
 R.oNB=el('g',{},R.oDesk);rr(R.oNB,-90,-100,180,108,14,null,6);R.oNBlid=R.oNB.lastChild;el('circle',{cx:0,cy:-48,r:20,fill:'#F8FAFC',stroke:INK,'stroke-width':4},R.oNB);
 R.oNBglow=el('circle',{cx:0,cy:-60,r:120,fill:'url(#glowB)',opacity:0},R.oNB);
 R.oDTop=rr(R.oDesk,-170,0,340,30,10,null,6);R.oDBody=rr(R.oDesk,-150,30,300,100,8,null,6);el('rect',{x:-110,y:60,width:220,height:12,rx:6,fill:INK,opacity:0.35},R.oDesk);
 R.oCup=el('g',{},R.oDesk);el('path',{d:'M-22,-56 L22,-56 L18,-4 Q0,4 -18,-4 Z',fill:'#fff',stroke:INK,'stroke-width':5},R.oCup);el('path',{d:'M22,-44 Q38,-40 34,-24 Q30,-14 19,-16',fill:'none',stroke:INK,'stroke-width':5},R.oCup);
 R.oSpill=el('ellipse',{cx:0,cy:4,rx:0,ry:9,fill:'#7C4A1E',stroke:INK,'stroke-width':3},R.oDesk);R.oDrip=el('rect',{x:0,y:20,width:16,height:0,rx:8,fill:'#7C4A1E'},R.oDesk);
 R.oDrops=el('g',{opacity:0},R.oDesk);for(let i=0;i<6;i++)el('circle',{r:7,fill:'#7C4A1E'},R.oDrops);
 R.oMob=el('g',{},R.oDesk);rr(R.oMob,-16,-8,64,16,6,INK,0);
 R.oMobGlow=el('circle',{cx:16,cy:-6,r:60,fill:'url(#glow)',opacity:0},R.oDesk);
 R.oFolder=el('g',{opacity:0},R.oDesk);rr(R.oFolder,-56,-50,112,50,8,GR,5);R.oFolderCk=checkBadge(R.oFolder,40,-60,20);
 // boletos
 R.bol=[];for(let i=0;i<5;i++){const g=el('g',{opacity:0},F);rr(g,-40,-52,80,104,6,'#F8FAFC',5);for(let j=0;j<3;j++)el('rect',{x:-26,y:-36+j*16,width:52-j*12,height:8,rx:4,fill:'#CBD5E1'},g);
  for(let j=0;j<9;j++)el('rect',{x:-26+j*6,y:16,width:j%3?3:5,height:24,fill:INK},g);R.bol.push(g);}
 R.oPaper=el('g',{opacity:0},F);rr(R.oPaper,-30,-40,60,80,6,'#F8FAFC',4);for(let j=0;j<5;j++)el('rect',{x:-18+j*6,y:10,width:3,height:18,fill:INK},R.oPaper);
 // vizinho bell etc
 R.oBell=el('g',{opacity:0},F);el('circle',{r:46,fill:AM,stroke:INK,'stroke-width':6},R.oBell);el('path',{d:'M-20,14 Q-20,-24 0,-26 Q20,-24 20,14 L26,20 L-26,20 Z',fill:'#fff',stroke:INK,'stroke-width':5,'stroke-linejoin':'round'},R.oBell);el('circle',{cx:0,cy:28,r:6,fill:INK},R.oBell);
 // agents
 R.ag=[0,1,2,3].map(()=>makeAgent(F));
 R.oPencil=el('g',{opacity:0},F);el('path',{d:'M-8,-50 L8,-50 L8,30 L0,48 L-8,30 Z',fill:AM,stroke:INK,'stroke-width':5,'stroke-linejoin':'round'},R.oPencil);
 R.oConf=el('g',{opacity:0},F);R.confP=[];for(let i=0;i<36;i++){const c=[B,AM,GR][i%3];const r=el('rect',{x:-7,y:-12,width:14,height:24,rx:4,fill:c},R.oConf);R.confP.push({e:r,x:200+rnd()*680,v:rnd()*0.6,ph:rnd()*6,sp:200+rnd()*240});}
 // Ana "!" bubble
 el('path',{d:'M-62,-60 Q-62,-82 -40,-82 L40,-82 Q62,-82 62,-60 L62,30 Q62,52 40,52 L14,52 L0,78 L-14,52 L-40,52 Q-62,52 -62,30 Z',fill:AM,stroke:INK,'stroke-width':6,'stroke-linejoin':'round'},R.anaBub);
 el('rect',{x:-9,y:-62,width:18,height:72,rx:9,fill:INK},R.anaBub);el('circle',{cx:0,cy:32,r:11,fill:INK},R.anaBub);
 // wave FX
 R.fx=el('g',{},F);R.w1=el('circle',{cx:700,cy:950,r:0,fill:'none',stroke:AM,'stroke-width':40,opacity:0},R.fx);R.w2=el('circle',{cx:700,cy:950,r:0,fill:'none',stroke:GR,'stroke-width':24,opacity:0},R.fx);
 R.flash=el('rect',{x:0,y:-400,width:1080,height:1920,fill:'#fff',opacity:0},F);

 /* ---------- BEDROOM ---------- */
 const BR=R.bed=el('g',{opacity:0,transform:'translate(0,300)'},root);
 R.bWall=el('rect',{x:0,y:-400,width:1080,height:1590},BR);
 R.bWin=el('g',{},BR);rr(R.bWin,690,600,290,330,18,null,8);R.bWinFill=R.bWin.lastChild;
 R.bMoon=el('g',{},R.bWin);el('circle',{cx:880,cy:690,r:44,fill:'#FDE68A',stroke:INK,'stroke-width':5},R.bMoon);el('circle',{cx:902,cy:676,r:40,fill:'#1E2B4D'},R.bMoon);R.bMoonCut=R.bMoon.lastChild;
 [[740,660],[790,760],[930,820],[760,860]].forEach(([x,y])=>el('path',{d:`M${x},${y-10} L${x+3},${y-3} L${x+10},${y} L${x+3},${y+3} L${x},${y+10} L${x-3},${y+3} L${x-10},${y} L${x-3},${y-3} Z`,fill:'#FDE68A'},R.bMoon));
 R.bSunW=el('g',{opacity:0},R.bWin);el('circle',{cx:780,cy:860,r:56,fill:AM,stroke:INK,'stroke-width':5},R.bSunW);
 el('line',{x1:835,y1:600,x2:835,y2:930,stroke:INK,'stroke-width':8},R.bWin);el('line',{x1:690,y1:765,x2:980,y2:765,stroke:INK,'stroke-width':8},R.bWin);
 R.bFloor=el('rect',{x:0,y:1190,width:1080,height:730},BR);el('rect',{x:0,y:1184,width:1080,height:12,fill:INK},BR);
 R.bHead=rr(BR,200,880,40,310,12,null,6);
 R.bBase=rr(BR,215,1090,745,70,10,null,6);el('rect',{x:228,y:1160,width:18,height:30,fill:INK},BR);el('rect',{x:930,y:1160,width:18,height:30,fill:INK},BR);
 rr(BR,225,1030,730,66,16,'#F1F5F9',6);
 el('ellipse',{cx:320,cy:1010,rx:90,ry:32,fill:'#F8FAFC',stroke:INK,'stroke-width':6},BR);
 R.bRaf=makePerson(BR,RAF_C);
 R.bBlanket=el('path',{stroke:INK,'stroke-width':6,'stroke-linejoin':'round'},BR);
 // nightstand
 R.bNS=rr(BR,10,1040,190,150,10,null,6);el('line',{x1:10,y1:1110,x2:200,y2:1110,stroke:INK,'stroke-width':5},BR);
 R.bPhGlow=el('circle',{cx:50,cy:990,r:110,fill:'url(#glowB)',opacity:0},BR);
 rr(BR,24,944,54,96,10,INK,0);R.bPhScr=el('rect',{x:29,y:950,width:44,height:84,rx:7,fill:'#1E293B'},BR);
 rr(BR,30,820,150,64,14,INK,0);R.bClockT=tx(BR,105,866,'22:00',40,AM,{mono:true,w:700});
 R.bAgent=makeAgent(BR);
 R.bZ=el('g',{},BR);R.bZs=[0,1,2].map(()=>zPath(R.bZ));
 R.bDark=el('rect',{x:0,y:0,width:1080,height:1920,fill:'#020617',opacity:0},BR);

 /* ---------- CORRIDOR ---------- */
 const CR=R.corr=el('g',{opacity:0,transform:'translate(0,300)'},root);
 el('rect',{x:0,y:-400,width:1080,height:1590,fill:'#B4BCC8'},CR);el('rect',{x:0,y:1190,width:1080,height:730,fill:'#8A94A3'},CR);el('rect',{x:0,y:1184,width:1080,height:12,fill:INK},CR);
 el('rect',{x:80,y:752,width:210,height:440,fill:INK},CR);rr(CR,90,762,190,424,4,'#8A929D',5);el('circle',{cx:260,cy:980,r:10,fill:'#CBD5E1',stroke:INK,'stroke-width':4},CR);
 el('rect',{x:760,y:752,width:210,height:440,fill:INK},CR);el('rect',{x:770,y:762,width:190,height:424,fill:'#FDE68A'},CR);el('circle',{cx:865,cy:900,r:150,fill:'url(#glow)'},CR);
 el('path',{d:'M960,762 L1010,740 L1010,1210 L960,1186 Z',fill:B,stroke:INK,'stroke-width':5,'stroke-linejoin':'round'},CR);
 rr(CR,520,1110,70,80,10,AM,5);el('path',{d:'M555,1110 Q520,1050 530,1010 M555,1110 Q560,1040 590,1000 M555,1110 Q585,1060 610,1050',fill:'none',stroke:GR,'stroke-width':14,'stroke-linecap':'round'},CR);
 R.cRaf=makePerson(CR,RAF_C);R.cViz=makePerson(CR,VIZ_C,{glasses:false,hair:HAIR_V});R.cAg=makeAgent(CR);

 /* ---------- FINAL ---------- */
 const FN=R.fin=el('g',{opacity:0},root);
 el('rect',{x:0,y:0,width:1080,height:1920,fill:B},FN);el('rect',{x:0,y:0,width:1080,height:1920,fill:'url(#gl)'},FN);
 R.fCard=card(FN,120,300,840,880,52);
 R.fBot=makeAgent(R.fCard);
 tx(R.fCard,540,780,'meu-bot',118,INK);
 R.fPill=el('g',{},R.fCard);rr(R.fPill,170,840,740,112,56,AM,6);tx(R.fPill,540,915,'Testar grátis por 3 dias',54,INK);
 tx(R.fCard,540,1030,'Sem cartão de crédito',44,'#334155',{w:700});
 tx(R.fCard,540,1112,'agentesgrok.com',50,B);
 R.fRaf=makePerson(FN,RAF_C);

 /* ---------- CARDS (top 2/3) ---------- */
 const CD=R.cards=el('g',{},root);
 R.c1=chatCard(CD,{x:150,y:230,w:780,h:380,title:'Ana'});R.c1.add('in',['Oi! Vocês têm horário','amanhã à tarde?'],28.9);
 R.c1badge=el('g',{},R.c1.g);el('circle',{cx:870,cy:280,r:26,fill:AM,stroke:INK,'stroke-width':5},R.c1badge);tx(R.c1badge,870,292,'1',32,INK);
 R.c2=chatCard(CD,{x:150,y:230,w:780,h:440,title:'Ana'});R.c2.add('in',['Oi! Vocês têm horário','amanhã à tarde?'],0);R.c2.add('in',['Já fechei com outro','escritório.'],38.9);
 // mentor card (neighbour phone)
 R.cM=el('g',{opacity:0},CD);card(R.cM,230,230,620,560,56,'#0F172A');rr(R.cM,250,250,580,520,42,'#EFF6FF',0);
 R.cMbot=makeAgent(R.cM);
 R.cMmoon=el('g',{},R.cM);el('circle',{cx:700,cy:340,r:34,fill:'#FDE68A',stroke:INK,'stroke-width':5},R.cMmoon);el('circle',{cx:718,cy:328,r:30,fill:'#EFF6FF'},R.cMmoon);
 tx(R.cM,540,640,'Trabalha enquanto',56,INK);tx(R.cM,540,708,'você dorme',56,B);
 // typing card
 R.cT=el('g',{opacity:0},CD);card(R.cT,110,220,860,600,46);
 el('path',{d:'M113,316 L113,262 Q113,223 152,223 L928,223 Q967,223 967,262 L967,316 Z',fill:B},R.cT);el('line',{x1:110,y1:316,x2:970,y2:316,stroke:INK,'stroke-width':6},R.cT);
 miniBot(R.cT,176,272,0.62);tx(R.cT,224,286,'meu-bot',40,'#fff',{anchor:'start'});
 rr(R.cT,150,350,780,300,26,'#FFFFFF',5);
 R.cTlines=[0,1,2,3].map(i=>tx(R.cT,180,412+i*58,'',44,INK,{anchor:'start',w:700}));
 R.cTcaret=el('rect',{x:0,y:0,width:5,height:46,fill:B},R.cT);
 R.cTsend=el('g',{},R.cT);el('circle',{cx:0,cy:0,r:44,fill:AM,stroke:INK,'stroke-width':6},R.cTsend);el('path',{d:'M-16,-20 L22,0 L-16,20 L-8,0 Z',fill:INK,stroke:INK,'stroke-width':4,'stroke-linejoin':'round'},R.cTsend);
 R.cTstamp=el('g',{opacity:0},R.cT);rr(R.cTstamp,-250,-46,500,92,46,GR,6);checkBadge(R.cTstamp,-196,0,26);tx(R.cTstamp,26,15,'No ar em 1 minuto',42,'#fff');
 R.cTtext=(RT.textos&&RT.textos.ordem&&quebra(RT.textos.ordem))||['Responda quem perguntar','preço e horário. Se','pedirem desconto,','me chame.'];
 // provas
 R.c3=chatCard(CD,{x:150,y:220,w:780,h:610,title:'Ana'});
 R.c3.add('in',['Oi! Vocês têm horário','amanhã à tarde?'],72.9);
 R.c3.add('out',['Olá, Ana! Temos às','14h e às 16h.'],74.6,{typing:73.5,icon:true});
 R.c3.add('in',['16h'],76.1);
 R.c3.add('out',['Pronto, reservado para','amanhã às 16h.'],77.6,{typing:76.7,icon:true,check:true});
 R.c4=chatCard(CD,{x:150,y:240,w:780,h:400,title:'meu-bot',avatar:'bot'});
 R.c4.add('out',['Paguei R$ 320 de luz hoje.'],81.0,{fill:'#DBEAFE'});
 R.c4.add('in',['Lançado em contas','da empresa.'],82.7,{typing:81.7,icon:true,check:true});
 // CRM
 R.cC=el('g',{opacity:0},CD);card(R.cC,150,240,780,470,44);
 el('path',{d:'M153,336 L153,284 Q153,243 194,243 L886,243 Q927,243 927,284 L927,336 Z',fill:B},R.cC);el('line',{x1:150,y1:336,x2:930,y2:336,stroke:INK,'stroke-width':6},R.cC);
 const gi=el('g',{},R.cC);[0,1].forEach(i=>[0,1].forEach(j=>rr(gi,196+i*26,262+j*26,20,20,5,'#fff',0)));tx(R.cC,262,306,'CRM',44,'#fff',{anchor:'start'});
 R.cClead=el('g',{},R.cC);rr(R.cClead,190,380,700,250,28,'#FFFBEB',5);el('rect',{x:190,y:380,width:16,height:250,fill:AM},R.cClead);
 el('circle',{cx:270,cy:460,r:40,fill:AM,stroke:INK,'stroke-width':5},R.cClead);el('circle',{cx:270,cy:448,r:14,fill:'#fff'},R.cClead);el('path',{d:'M244,486 Q270,460 296,486',fill:'#fff'},R.cClead);
 R.cCl=[tx(R.cClead,336,456,'',42,INK,{anchor:'start'}),tx(R.cClead,336,512,'',42,INK,{anchor:'start'})];R.cCtext=['Ana quer a proposta','até sexta'];
 R.cCck=checkBadge(R.cClead,830,580,28);R.cCpen=el('g',{},R.cC);el('path',{d:'M-8,-50 L8,-50 L8,30 L0,48 L-8,30 Z',fill:AM,stroke:INK,'stroke-width':5,'stroke-linejoin':'round',transform:'rotate(30)'},R.cCpen);
 // provação
 R.c5=chatCard(CD,{x:150,y:230,w:780,h:380,title:'Ana'});
 R.c5.add('in',['Consegue um desconto?'],94.6);
 R.c5.add('out',['…'],999,{typing:95.2,icon:true,freeze:95.9});
 R.cB=el('g',{opacity:0},CD);card(R.cB,170,560,740,150,40,'#FFFFFF');R.cBbell=el('g',{transform:'translate(250,635)'},R.cB);el('circle',{r:44,fill:AM,stroke:INK,'stroke-width':6},R.cBbell);el('path',{d:'M-20,14 Q-20,-24 0,-26 Q20,-24 20,14 L26,20 L-26,20 Z',fill:'#fff',stroke:INK,'stroke-width':5,'stroke-linejoin':'round'},R.cBbell);el('circle',{cx:0,cy:28,r:6,fill:INK},R.cBbell);
 tx(R.cB,320,620,'meu-bot',34,'#475569',{anchor:'start',w:700});tx(R.cB,320,672,'Te chamei',48,INK,{anchor:'start'});
 R.cA=el('g',{opacity:0},CD);card(R.cA,130,240,820,600,48);
 el('path',{d:'M133,346 L133,288 Q133,243 178,243 L902,243 Q947,243 947,288 L947,346 Z',fill:AM},R.cA);el('line',{x1:130,y1:346,x2:950,y2:346,stroke:INK,'stroke-width':6},R.cA);
 const bl=el('g',{transform:'translate(200,295) scale(0.62)'},R.cA);el('path',{d:'M-20,14 Q-20,-24 0,-26 Q20,-24 20,14 L26,20 L-26,20 Z',fill:'#fff',stroke:INK,'stroke-width':6},bl);el('circle',{cx:0,cy:28,r:7,fill:INK},bl);
 tx(R.cA,240,312,'Aguardando você',46,INK,{anchor:'start'});
 tx(R.cA,540,460,'R$ 2.400 em 3 vezes.',62,INK);tx(R.cA,540,545,'Envio?',52,'#334155',{w:700});
 R.cAc=el('g',{},R.cA);rr(R.cAc,180,620,350,120,60,GR,6);tx(R.cAc,355,697,'Confirmar',46,'#fff');
 R.cAr=el('g',{},R.cA);rr(R.cAr,560,620,340,120,60,'#E2E8F0',6);tx(R.cAr,730,697,'Recusar',46,'#334155');
 R.cAring=el('circle',{cx:355,cy:680,r:0,fill:'none',stroke:GR,'stroke-width':10,opacity:0},R.cA);
 R.cAck=checkBadge(R.cA,890,250,40);R.cAck.setAttribute('opacity',0);
 R.cAhand=el('g',{},R.cA);el('path',{d:'M0,0 L0,68 L17,52 L30,80 L43,74 L30,47 L54,47 Z',fill:'#FFFFFF',stroke:INK,'stroke-width':5,'stroke-linejoin':'round'},R.cAhand);
 R.c6=chatCard(CD,{x:150,y:250,w:780,h:400,title:'Novo cliente'});
 R.c6.add('in',['Tem horário amanhã?'],111.0);R.c6.add('out',['Temos às 10h e às 15h.'],112.5,{typing:111.6,icon:true,check:true});
 BUILT=true;
}
/* ================= RENDER ================= */
const MOOD=t=>kf(t,[[0,0],[68.0,0],[68.8,0.35],[77.6,0.35],[78.4,0.48],[84.0,0.48],[84.6,0.62],[90.2,0.62],[90.8,0.8],[101.5,0.8],[102.4,1],[120,1]]);
const SLUMP=t=>kf(t,[[0,0.35],[9,0.45],[11.8,0.6],[14.2,0.75],[19,0.85],[26,1],[68,1],[68.8,0.3],[84,0.15],[90,0.05],[102.4,0],[120,0]]);
const WORLD=t=>t<68?0:clamp((t-68)/0.8);
function faceFor(t,p,mood,sl){p.bags=sl*(1-mood);p.lid=Math.max(p.lid||0,sl*0.4*(1-mood));
 const bph=(t+0.7)%3.7;const blink=bph<0.13?Math.sin(bph/0.13*Math.PI):0;p.lid=Math.max(p.lid,blink);
 if(p.mouth===undefined)p.mouth=mood>0.05?lerp(0.1,0.85,mood):-0.55*sl;if(p.brow===undefined)p.brow=sl*0.9*(1-mood);
 p.lean=(p.lean||0)+sl*12*(1-mood);p.tilt=(p.tilt||0)+sl*9*(1-mood);return p;}
const DORX=[[6,250],[9.0,250],[9.8,480],[11.8,480],[12.6,770],[14.2,770],[15.0,520],[19.4,520],[20.2,255],[27.3,255]];
function phaseWheel(t){const a=Math.min(t,53.5)-47.8;let d=0;if(t>53.5){const u=Math.min(t,55.5)-53.5;d=u-u*u/4;}return 15*(a+d);}
function speedWheel(t){return t<53.5?1:clamp(1-(t-53.5)/2);}

function rafOffice(t){const mood=MOOD(t),sl=SLUMP(t);const P=R.raf;
 let p={s:0.95,y:1190,dir:1,mood},x=700,st,bob=0,props={handset:0,folder:0,cup:0,mobile:0};
 const STAND={legs:[4,0,-4,0],arms:[8,12,-8,12]};
 if(t<30){x=kf(t,DORX);const v=(kf(t+0.03,DORX)-kf(t-0.03,DORX))/0.06;const run=clamp(Math.abs(v)/200);
  p.dir=v<-5?-1:(v>5?1:((t<9.4||t>19.8)?-1:1));
  st=STAND;
  if((t>=7&&t<8.8)||(t>=20.4&&t<26.6)){st={legs:[4,0,-4,0],arms:[85,120,-8,12]};props.handset=1;p.propRot=-15;p.look=t>21.2?-7:0;p.sweat=t>22?0.9:0;}
  else if(t>=9.8&&t<11.8){const j=Math.sin(t*34)*9;st={legs:[4,0,-4,0],arms:[5,-45+j,-5,45+j]};p.eyeY=6;}
  else if(t>=12.6&&t<14.2){st={legs:[4,0,-4,0],arms:[10,-35,-10,35]};props.folder=1;}
  else if(t>=15.3&&t<18.5){const w=Math.sin(t*9);st={legs:[10,20,-10,20],arms:[160+18*w,0,-160+18*w,0]};bob=-Math.abs(Math.sin(t*5.5))*34;p.eyeY=-8;p.open=0.6;}
  else if(t>=18.5&&t<19.7){st={legs:[12,0,-12,0],arms:[70,-30,-70,30]};p.open=1;p.brow=1.2;}
  const rp=runPose(t*16,1);st={legs:blend(st.legs,rp.legs,run),arms:blend(st.arms,rp.arms,run)};bob+=rp.bob*run;
 } else {
  if(t<57.8){x=290;p.y=1166;p.s=0.72;const sp=speedWheel(t);const rp=runPose(phaseWheel(t),sp);st={legs:blend(STAND.legs,rp.legs,sp),arms:blend(STAND.arms,rp.arms,sp)};bob=rp.bob*sp;
   if(t>53.5){p.look=kf(t,[[53.5,0],[54.5,7]]);p.open=win(t,54.6,57.6,0.3)*0.5;p.tilt=-5*win(t,54.6,57.8,0.4);}}
  else if(t<59.6){const k=(t-57.8)/1.8;x=lerp(290,700,eio(k));p.y=lerp(1166,1190,eio(k));p.s=lerp(0.72,0.95,eio(k));const wp=walkPose(t*9,1);st={legs:wp.legs,arms:wp.arms};bob=wp.bob;}
  else if(t<68){if(t>=60&&t<65){const j=Math.sin(t*34)*9;st={legs:[4,0,-4,0],arms:[5,-45+j,-5,45+j]};p.eyeY=6;}else st=STAND;
   if(t>=65)p.eyeY=-6;if(t>=66.6){p.open=0.7;}}
  else if(t<72){const j=win(t,68.0,69.4,0.2);st={legs:STAND.legs,arms:blend(STAND.arms,[150,10,-150,10],j)};bob=-50*Math.max(0,Math.sin(clamp((t-68.05)/0.7)*Math.PI));p.eyeY=-4;}
  else if(t<94){st=STAND;if(t>=80.2&&t<86.2){const sip=win(t,81.5,83.5,0.4);st={legs:STAND.legs,arms:[lerp(30,40,sip),lerp(100,140,sip),-8,12]};props.cup=1;}
   p.eyeY=-6;p.look=Math.sin(t*0.8)*3;}
  else if(t<105){st=STAND;if(t>=96.8){const k=clamp((t-96.8)/0.5);st={legs:STAND.legs,arms:[lerp(8,30,k),lerp(12,110,k),-8,12]};props.mobile=k>0.5?1:0;p.propRot=0;p.eyeY=4;}
   if(t>=101.3&&t<101.7)p.tilt=3;}
  else if(t<107.5){st=STAND;p.eyeY=-8;}
  else{const k=(t-107.5)/3.0;x=lerp(700,1090,clamp(k));const wp=walkPose(t*9,1);st={legs:wp.legs,arms:wp.arms};bob=wp.bob;}
 }
 p.x=x;p.y+=bob;p.legs=st.legs;p.arms=st.arms;faceFor(t,p,mood,sl);setPose(P,p);
 O(P.handset,props.handset);O(P.folder,props.folder);O(P.cup,props.cup);O(P.mobile,props.mobile);
 return {props};
}

window.renderAt=function(t){if(!BUILT)build();
 const world=WORLD(t),mood=MOOD(t),sl=SLUMP(t);
 /* ---------- scene visibility ---------- */
 O(R.hook,t<6.4?(t<6.0?1:clamp((6.4-t)/0.4)):0);
 const offV=wins(t,[[5.9,27.3],[47.8,72.3],[79.8,110.8]]);O(R.off,offV);
 const bedV=wins(t,[[26.9,42.3],[71.9,80.2],[110.4,115.0]]);O(R.bed,bedV);
 O(R.corr,win(t,41.9,48.2));
 O(R.fin,t>=114.6?clamp((t-114.6)/0.4):0);

 /* ---------- HOOK ---------- */
 if(t<6.5){
  const spin=1-eo(t/1.7);
  A(R.hMin,{transform:`rotate(${(-360*5*spin).toFixed(1)},540,800)`});A(R.hHour,{transform:`rotate(${(-300-360*0.8*spin).toFixed(1)},540,800)`});
  const m=clamp((t-2.0)/0.85);
  if(t>=2.0){R.hMin.removeAttribute('transform');A(R.hMin,{d:R.hMorphF(eio(m)),fill:mix(B,'#9CA3AF',eio(m))});}
  else A(R.hMin,{d:ptsPath([[-11,36],[11,36],[8,-262],[0,-284],[-8,-262]].map(p=>[540+p[0],800+p[1]]))});
  if(t<2.0)R.hMin.setAttribute('transform',`rotate(${(-360*5*spin).toFixed(1)},540,800)`);
  O(R.hMin,t<2.85?1:clamp(1-(t-2.85)/0.2));
  const hs=1-eio(clamp((t-2.0)/0.6));A(R.hHour,{transform:`rotate(${(-300-360*0.8*spin).toFixed(1)},540,800) translate(540,800) scale(${Math.max(0.001,hs)}) translate(-540,-800)`});
  O(R.hFace,1-eio(clamp((t-2.1)/0.7)));O(R.hTicks,1-eio(clamp((t-2.0)/0.5)));O(R.hDig,1-eio(clamp((t-2.2)/0.5)));
  O(R.hSpokes,eio(clamp((t-2.3)/0.6)));A(R.hSpokes,{transform:`translate(540,800) rotate(${(t>2.3?-(t-2.3)*260:0).toFixed(1)})`});
  O(R.hRim2,eio(clamp((t-2.2)/0.6)));O(R.hStand,eio(clamp((t-2.4)/0.5)));
  O(R.hRaf.g,t<2.85?0:clamp((t-2.85)/0.2));
  const rp=runPose(t*15,1);setPose(R.hRaf,faceFor(t,{x:540,y:1112+rp.bob,s:0.9,legs:rp.legs,arms:rp.arms,mood:0},0,1));
  const bl=t>0.4?(Math.sin(t*7)>-0.2?1:0.3):0;O(R.wa,bl*clamp((t-0.3)/0.3));TR(R.wa,880,320,0.85+0.08*Math.max(0,Math.sin(t*7)),0);
 }

 /* ---------- OFFICE ---------- */
 if(offV>0){
  const warm=kf(t,[[105.5,0],[107.4,1]]);
  A(R.oWall,{fill:mix('#A9B1BC','#DBEAFE',world)});O(R.oGrid,world*0.8);O(R.oWarm,warm*0.35);
  A(R.oFloor,{fill:mix('#7B8491',B,world)});
  const dor=t<30;
  // clock
  let hourA=kf(t,[[0,240],[30,240],[47.8,270],[59,300],[72,300],[80,330],[93,420],[96,480],[104.6,480],[105.4,540],[120,540]]);
  let minA=kf(t,[[0,0],[47.8,0],[59,0],[72,0],[80,0],[93,1080],[96,1440],[104.6,1440],[105.4,2160],[120,2160]]);
  A(R.oHour,{transform:`rotate(${hourA.toFixed(1)})`});A(R.oMin,{transform:`rotate(${minA.toFixed(1)})`});
  const cz=eio(clamp((t-105.0)/1.0));const ccx=540,ccy=lerp(300,470,cz),csc=lerp(1,2.1,cz);
  R.oClock.setAttribute('transform',`translate(${ccx},${ccy}) scale(${csc})`);
  const mk=eio(clamp((t-106.6)/0.9));
  if(t>=106.6){O(R.oClockFace,0);O(R.oClockTicks,0);O(R.oHour,1-mk);O(R.oMin,1-mk);
   const sink=eio(clamp((t-107.6)/3.0))*90;A(R.oSunDisk,{d:R.oClockMorph(mk),fill:mix('#F8FAFC',AM,mk),transform:`translate(${ccx},${ccy+sink}) scale(${csc})`,opacity:1});
  } else {O(R.oClockFace,1);O(R.oClockTicks,1);O(R.oHour,1);O(R.oMin,1);O(R.oSunDisk,0);}
  O(R.oSun,eio(clamp((t-106.6)/0.9)));O(R.oSky,eio(clamp((t-106.9)/0.8)));
  // phone table / pile / wheel visibility
  O(R.oPT,dor?1:0);O(R.oPile,dor?1:0);O(R.oWheel,(!dor&&t<68.05)?1:0);O(R.oFrames,t>106.6?0:1);
  A(R.oPTtop,{fill:'#6B7280'});A(R.oCab,{fill:'#6B7280'});
  const ring=(t>=6&&t<7)||(t>=19.6&&t<20.4);O(R.oRing,ring&&Math.sin(t*40)>0?1:0);
  A(R.oPHset,{transform:ring?`translate(0,${(Math.sin(t*60)*4).toFixed(1)})`:''});O(R.oPHset,((t>=7&&t<8.8)||(t>=20.4&&t<26.6))?0:1);
  const pileN=t<12.6?8:(t<14.2?8+Math.floor((t-12.6)/0.4):12);R.oPileItems.forEach((r,i)=>O(r,i<pileN?1:0));
  // wheel
  if(!dor){A(R.oWSpokes,{transform:`translate(290,930) rotate(${(-phaseWheel(t)*16).toFixed(1)})`});}
  if(t>=68&&t<69.2){const k=eo(clamp((t-68)/0.8));A(R.oWBreak,{d:R.oWBreakF(k),fill:mix('#94A3B8',GR,k)});O(R.oWBreak,1-clamp((t-68.7)/0.5));}else O(R.oWBreak,0);
  // door
  const dOpen=Math.max(win(t,21.0,26.9,0.35),win(t,50.0,60.0,0.3),t>104.6?clamp((t-104.6)/0.3):0);
  A(R.oDoorP,{fill:mix('#8A929D',B,world),transform:`translate(1040,0) scale(${(1-0.85*dOpen).toFixed(3)},1) translate(-1040,0)`});
  A(R.oKnob,{transform:`translate(1040,0) scale(${(1-0.85*dOpen).toFixed(3)},1) translate(-1040,0)`});A(R.oDoorIn,{fill:world>0.5?'#FDE68A':'#334155'});
  // Ana
  const anaV=win(t,21.1,26.5,0.35);O(R.ana.g,anaV);
  if(anaV>0){const tap=Math.max(0,Math.sin(t*10))*10;setPose(R.ana,{x:975,y:1190,s:0.8,dir:-1,mood:1,legs:[tap,0,-4,0],arms:[30,95,-30,95],mouth:-0.6,brow:-1.0,look:-6,lid:((t+0.3)%3)<0.12?1:0});}
  const ab=win(t,21.5,26.2,0.25);const abs=lerp(0.4,1.5,eio(clamp((t-21.5)/4)))*(1+0.06*Math.sin(t*14));O(R.anaBub,ab);TR(R.anaBub,975,660,abs,Math.sin(t*9)*4);
  // vizinho in office
  let vz=0,vp={x:1000,y:1190,s:0.85,dir:-1,mood:1,legs:[4,0,-4,0],arms:[8,12,-8,12],mouth:0.8};
  if(t>=50.1&&t<59.8){vz=win(t,50.1,59.8,0.3);if(t<51.8){const wp=walkPose(t*9);vp.x=lerp(1000,830,eio((t-50.1)/1.7));vp.legs=wp.legs;vp.arms=wp.arms;}
   else if(t<57.9){vp.x=830;const k=clamp((t-51.9)/0.4);vp.arms=[lerp(8,115,k),lerp(12,50,k),-8,12];vp.look=-4;}
   else{const wp=walkPose(t*9);vp.x=lerp(830,1010,eio((t-57.9)/1.7));vp.dir=1;vp.legs=wp.legs;vp.arms=wp.arms;}}
  if(t>=104.7&&t<110.8){vz=win(t,104.7,110.8,0.3);if(t<107.5){vp.x=990;vp.arms=[150+18*Math.sin(t*10),20,-8,12];}else{const wp=walkPose(t*9);vp.x=lerp(990,1160,clamp((t-107.5)/3));vp.dir=1;vp.legs=wp.legs;vp.arms=wp.arms;}}
  O(R.vizO.g,vz);if(vz>0){const bph=(t+1.3)%3.3;vp.lid=bph<0.13?1:0;setPose(R.vizO,vp);}O(R.vizO.mobile,(t>=52&&t<57.9)?1:0);
  // Rafael
  rafOffice(t);
  // desk
  const dx=dor?520:700;R.oDesk.setAttribute('transform',`translate(${dx},1060)`);
  A(R.oDTop,{fill:mix('#9CA3AF',AM,world)});A(R.oDBody,{fill:mix('#6B7280',BD,world)});A(R.oNBlid,{fill:mix('#6B7280',B,world)});
  O(R.oNBglow,win(t,65.0,68.6,0.3));
  // cup + spill (dor), cup later at -120
  const cupX=dor?120:-120;const tip=dor?eo(clamp((t-18.65)/0.3)):0;
  A(R.oCup,{transform:`translate(${cupX},0) rotate(${(-tip*82).toFixed(1)},-18,-2)`});O(R.oCup,(t>=80.2&&t<86.2)?0:1);
  const sp=dor?eo(clamp((t-18.75)/0.9)):0;A(R.oSpill,{cx:cupX-60,rx:(sp*90).toFixed(1)});O(R.oSpill,sp>0?1:0);
  const dr=dor?eo(clamp((t-19.0)/1.2)):0;A(R.oDrip,{x:cupX-40,height:(dr*90).toFixed(1)});O(R.oDrip,dr>0?1:0);
  const dk=clamp((t-18.6)/0.6);O(R.oDrops,dor&&t>=18.6&&t<19.3?1:0);[...R.oDrops.children].forEach((c,i)=>{const a=-Math.PI/2+(i-2.5)*0.45;A(c,{cx:cupX+Math.cos(a)*dk*110,cy:-40+Math.sin(a)*dk*110+dk*dk*120});});
  // mobile on desk (2nd half)
  A(R.oMob,{transform:`translate(110,0)`});O(R.oMob,(!dor&&t<96.8)?1:0);A(R.oMobGlow,{cx:126});O(R.oMobGlow,win(t,96.0,96.9,0.15));
  O(R.oFolder,(!dor&&t>=83.9)?1:0);A(R.oFolder,{transform:`translate(-150,0) scale(${t>=83.9?eback((t-83.9)/0.3):1})`});O(R.oFolderCk,t>=84.3?1:0);
  // boletos
  const BOL=[[15.2,[430,1240]],[15.8,[1180,700]],[16.4,[880,1245]],[17.0,[640,1020]],[17.6,[320,1250]]];
  R.bol.forEach((g,i)=>{const [t0,e]=BOL[i];const k=(t-t0)/1.6;if(!dor||k<0||k>1.3){O(g,0);return;}const kk=clamp(k);
   const sx=-60,sy=560+i*30;const x=lerp(sx,e[0],kk),y=lerp(sy,e[1],kk)-Math.sin(kk*Math.PI)*260;
   O(g,i===3?(k<1?1:0):1);TR(g,x,y,i===3?lerp(1,0.5,clamp((k-0.85)/0.15)):1,kk*500+i*40);});
  // flying paper to folder (provas)
  const pk=clamp((t-82.9)/1.1);O(R.oPaper,(t>=82.9&&t<84.0)?1:0);TR(R.oPaper,lerp(470,550,pk),lerp(760,1030,eio(pk))-Math.sin(pk*Math.PI)*60,1,pk*200);
  // agents
  const agV=wins(t,[[66.6,72.3],[79.8,110.8]],0.2);
  const AGP=[[520,800],[890,790],[600,610],[860,590]];
  R.ag.forEach((g,i)=>{if(agV<=0||t<66.6){O(g,0);return;}
   const k=eback(clamp((t-66.6-i*0.22)/0.7));let x=lerp(dx,AGP[i][0],k),y=lerp(930,AGP[i][1],k),s=lerp(0.1,0.42,clamp(k));let o={ph:i*1.3,wave:0};
   if(t>=68&&t<72)o.wave=win(t,68.3,71.5,0.3);
   if(t>=79.8){x=AGP[i][0];y=AGP[i][1];s=0.42;
    if(i===0&&t>=82.6&&t<84.2){x=lerp(520,500,clamp((t-82.6)/1.2));y=lerp(800,730,clamp((t-82.6)/0.4));}
    if(i===0&&t>=94.5&&t<96)o.rot=Math.sin(t*30)*3;
    if(t>=107.8)o.wave=1;}
   setAgent(g,x,y,s,t,o);O(g,agV*(t<66.8?clamp((t-66.6-i*0.22)/0.2):1));});
  O(R.oPencil,(t>=87.3&&t<93.5)?agV:0);TR(R.oPencil,955+Math.sin(t*14)*6,800+Math.cos(t*11)*5,0.7,25);
  const bellV=win(t,96.0,98.6,0.2);O(R.oBell,bellV);TR(R.oBell,520,690,0.8*eback(clamp((t-96)/0.3)),Math.sin(t*28)*14);
  // confetti
  const cV=win(t,101.4,104.4,0.3)+win(t,68.2,71.0,0.3);O(R.oConf,cV);
  const c0=t>=100?101.4:68.2;R.confP.forEach(c=>{const tt=t-c0;A(c.e,{transform:`translate(${(c.x+Math.sin(tt*3+c.ph)*30).toFixed(1)},${(150+tt*c.sp+c.v*200).toFixed(1)}) rotate(${(tt*300+c.ph*60).toFixed(1)})`});});
  // wave + flash
  const wk=clamp((t-68)/1.0);A(R.w1,{r:(eo(wk)*1500).toFixed(1)});O(R.w1,t>=68&&t<69.1?1-wk:0);A(R.w2,{r:(eo(clamp((t-68.12)/1.0))*1400).toFixed(1)});O(R.w2,t>=68.1&&t<69.2?1-clamp((t-68.12)/1.0):0);
  O(R.flash,t>=68&&t<68.3?0.85*(1-(t-68)/0.3):0);
 }

 /* ---------- BEDROOM ---------- */
 if(bedV>0){
  const morning=(t>=36.9&&t<42.4)?clamp((t-37.0)/0.6):0;
  const wcol=mix('#16233F','#C7D7F2',morning);A(R.bWall,{fill:wcol});A(R.bFloor,{fill:mix('#0E1830','#94A3B8',morning)});
  A(R.bWinFill,{fill:mix('#1E2B4D','#FDE68A',morning)});A(R.bMoonCut,{fill:'#1E2B4D'});O(R.bMoon,1-morning);O(R.bSunW,morning);
  const col=t>68?1:0;A(R.bHead,{fill:mix('#6B7280','#1E3A8A',col)});A(R.bBase,{fill:mix('#6B7280','#1E3A8A',col)});A(R.bNS,{fill:mix('#4B5563','#1D4ED8',col)});
  R.bClockT.textContent=morning>0.5?'07:00':'22:00';
  // Rafael in bed
  let rot=-90,blX=380,p={x:510,y:1012,s:0.8,mood,pivot:true,hideLegs:true,lid:1,legs:[0,0,0,0],arms:[3,5,-3,5],mouth:0,brow:0};
  if(t<36.9){p.mouth=-0.3;p.brow=0.5;p.lid=1;p.open=0.25;}
  else if(t<42.4){const k=eio(clamp((t-37.6)/0.7));rot=lerp(-90,-4,k);blX=lerp(380,470,k);p.lid=k>0.3?0.15:1;p.mouth=-0.7;p.brow=1;p.eyeY=4;
   const fp=win(t,39.6,41.4,0.3);p.arms=[lerp(3,30,k)+fp*10,lerp(5,60,k)+fp*95,-3,5];p.tilt=fp*10+(t>41.4?Math.sin((t-41.4)*16)*8*win(t,41.4,42.3,0.2):0);}
  else{p.lid=1;p.mouth=t>100?0.7:0.35;}
  p.rot=rot;p.blush=t>100?0.2:0;setPose(R.bRaf,p);
  const bcol=mix('#6B7280',B,col);
  A(R.bBlanket,{fill:bcol,d:`M${blX},1028 Q${blX-20},990 ${blX+30},978 Q${blX+180},960 ${blX+300},984 Q${(blX+620)/2+150},1000 948,1000 L958,1070 Q600,1086 ${blX},1076 Z`});
  // phone glow
  const lit=Math.max(win(t,28.4,36.2,0.2),win(t,37.7,42.2,0.2),win(t,72.5,79.8,0.2),win(t,110.7,114.5,0.2));
  O(R.bPhGlow,lit*(t<37?(0.6+0.4*Math.sin(t*6)):0.9));A(R.bPhScr,{fill:lit>0.5?'#60A5FA':'#1E293B'});
  // agent on nightstand
  const ag=t>70?1:0;O(R.bAgent,ag);if(ag)setAgent(R.bAgent,105,772,0.24,t,{ph:2,wave:0});
  // Zs
  const zOn=(t<36.9||t>=71.9)?1:0;O(R.bZ,zOn);R.bZs.forEach((z,i)=>{const ph=((t*0.6+i/3)%1);A(z,{transform:`translate(${(260+ph*80+Math.sin(ph*6)*10).toFixed(1)},${(900-ph*170).toFixed(1)}) scale(${(0.5+ph*0.8).toFixed(2)})`,opacity:(Math.sin(ph*Math.PI)).toFixed(2)});});
  O(R.bDark,0);
 }

 /* ---------- CORRIDOR ---------- */
 if(t>41.8&&t<48.3){
  const wv=win(t,43.0,45.4,0.3);
  setPose(R.cViz,{x:650,y:1190,s:0.85,dir:-1,mood:1,arms:[150+20*Math.sin(t*11)*wv,20,-8,12].map((v,i)=>i===0?lerp(8,v,wv):(i===1?lerp(12,20,wv):v)),mouth:0.85,look:-5,lid:((t+0.5)%3.2)<0.13?1:0});
  setAgent(R.cAg,790,700,0.4,t,{wave:wv,ph:1});
  let rp={x:380,y:1190,s:0.85,dir:1,mood:0,look:6,legs:[4,0,-4,0],arms:[8,12,-8,12]};
  if(t>=45.4&&t<46.9){rp.tilt=Math.sin((t-45.4)*14)*9;rp.look=0;}
  if(t>=46.9){const wp=walkPose(t*9);rp.dir=-1;rp.x=lerp(380,180,clamp((t-46.9)/1.3));rp.legs=wp.legs;rp.arms=wp.arms;rp.y+=wp.bob;rp.look=0;}
  faceFor(t,rp,0,1);setPose(R.cRaf,rp);
 }

 /* ---------- FINAL ---------- */
 if(t>=114.5){const k=eback(clamp((t-114.7)/0.6));R.fCard.setAttribute('transform',`translate(540,740) scale(${(0.85+0.15*k).toFixed(3)}) translate(-540,-740)`);
  setAgent(R.fBot,540,520,0.95,t,{wave:win(t,115.3,119.5,0.4)});
  const pp=1+0.035*Math.sin(t*6);R.fPill.setAttribute('transform',`translate(540,896) scale(${pp.toFixed(3)}) translate(-540,-896)`);
  setPose(R.fRaf,faceFor(t,{x:540,y:1760,s:0.95,mood:1,arms:[150+16*Math.sin(t*9),20,-8,12],mouth:0.9},1,0));}

 /* ---------- CARDS ---------- */
 showCard(R.c1.g,t,28.4,36.6,540,420);R.c1.update(t);O(R.c1badge,Math.sin(t*6)>-0.3?1:0.25);
 showCard(R.c2.g,t,37.7,42.1,540,450);R.c2.update(t);
 showCard(R.cM,t,52.5,57.7,540,510);setAgent(R.cMbot,540,420,0.85,t,{wave:win(t,53,57,0.3)});
 showCard(R.cT,t,59.8,67.4,540,520);
 if(t>=59.5&&t<67.6){const total=R.cTtext.join('').length;let n=Math.floor(clamp((t-60.0)/4.6)*total);let lastI=0,lastLen=0;
  R.cTtext.forEach((L,i)=>{const s=L.slice(0,Math.max(0,Math.min(L.length,n)));R.cTlines[i].textContent=s;if(n>0||i===0){if(s.length>0||i===0){lastI=i;lastLen=s.length;}}n-=L.length;});
  const le=R.cTlines[lastI];const cw=le.textContent.length?le.getComputedTextLength():0;A(R.cTcaret,{x:182+cw,y:376+lastI*58});O(R.cTcaret,(t<65&&Math.sin(t*10)>0)?1:0);
  const press=win(t,64.9,65.3,0.1);A(R.cTsend,{transform:`translate(870,740) scale(${(1-0.15*press).toFixed(3)})`});
  const sk=clamp((t-65.5)/0.35);O(R.cTstamp,t>=65.5?1:0);A(R.cTstamp,{transform:`translate(470,740) rotate(-5) scale(${(t>=65.5?lerp(1.8,1,eback(sk)):1).toFixed(3)})`});}
 showCard(R.c3.g,t,72.5,79.8,540,520);R.c3.update(t);
 showCard(R.c4.g,t,80.5,86.4,540,440);R.c4.update(t);
 showCard(R.cC,t,86.6,93.6,540,470);
 if(t>=86.5&&t<93.8){const total=R.cCtext.join('').length;let n=Math.floor(clamp((t-87.6)/2.4)*total);let lx=336,ly=456;
  R.cCtext.forEach((L,i)=>{const s=L.slice(0,Math.max(0,Math.min(L.length,n)));R.cCl[i].textContent=s;if(s.length){lx=336+R.cCl[i].getComputedTextLength();ly=456+i*56;}n-=L.length;});
  A(R.cCpen,{transform:`translate(${(lx+30).toFixed(1)},${(ly-45+Math.sin(t*20)*4).toFixed(1)})`});O(R.cCpen,t<90.1?1:0);
  const ck=clamp((t-90.3)/0.3);O(R.cCck,t>=90.3?1:0);A(R.cCck,{transform:`translate(830,580) scale(${t>=90.3?eback(ck):0})`});}
 showCard(R.c5.g,t,94.2,98.6,540,420);R.c5.update(t);
 if(t>=95.9&&t<98.7){R.c5.bubbles[1].ty&&O(R.c5.bubbles[1].ty,0.45);}
 showCard(R.cB,t,96.1,98.6,540,635);R.cBbell.setAttribute('transform',`translate(250,635) rotate(${(Math.sin(t*30)*14*win(t,96.1,97.6,0.2)).toFixed(1)})`);
 showCard(R.cA,t,98.6,104.8,540,540);
 if(t>=98.5&&t<105){const hk=eio(clamp((t-100.2)/1.0));A(R.cAhand,{transform:`translate(${lerp(820,360,hk).toFixed(1)},${(lerp(900,690,hk)+(t>=101.2&&t<101.5?8:0)).toFixed(1)})`});
  const pr=win(t,101.2,101.6,0.1);A(R.cAc,{transform:`translate(355,680) scale(${(1-0.07*pr).toFixed(3)}) translate(-355,-680)`});
  const rk=clamp((t-101.3)/0.6);A(R.cAring,{r:(rk*240).toFixed(1)});O(R.cAring,t>=101.3&&t<101.9?1-rk:0);
  O(R.cAck,t>=101.5?1:0);A(R.cAck,{transform:`translate(890,250) scale(${t>=101.5?eback(clamp((t-101.5)/0.35)):0})`});}
 showCard(R.c6.g,t,110.7,114.5,540,450);R.c6.update(t);
};
// (o main.js do motor espera as fontes e chama render(0))
