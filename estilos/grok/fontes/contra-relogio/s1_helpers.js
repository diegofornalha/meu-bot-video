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
