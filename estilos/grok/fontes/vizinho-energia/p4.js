const PAL0={skin:'#B9B2AC',shirt:'#D4D7DD',tie:'#7D6A6C',hair:'#3D3936',jacket:'#5B6170',pants:'#4B5563'};
const PAL1={skin:'#E0B690',shirt:'#F4F6FA',tie:'#B72B35',hair:'#382B21',jacket:'#1E3A8A',pants:'#1E293B'};
const VIZ={skin:'#865C40',shirt:'#D3E2F5',tie:'#2563EB',hair:'#1A1A1A',jacket:'#10B981',pants:'#1E293B'};
const CLI={skin:'#F1C19A',shirt:'#F59E0B',tie:'#F59E0B',hair:'#7C2D12',jacket:'#F59E0B',pants:'#334155'};
const C=makePerson($('visitors'),{glasses:false,hairD:'M-62,-470 C-74,-556 -24,-570 4,-566 C44,-570 76,-552 62,-470 L66,-420 C56,-440 56,-470 50,-500 C30,-516 -20,-520 -50,-500 C-56,-470 -56,-440 -66,-420 Z'});
const V=makePerson($('visitors'),{glasses:false,hairD:'M-60,-482 C-64,-546 -26,-560 2,-558 C36,-560 66,-544 60,-482 C52,-508 30,-518 4,-516 C-22,-520 -50,-510 -60,-482 Z'});
const D=makePerson($('dono'),{glasses:true});
C.tie.setAttribute('opacity',0);C.collar.setAttribute('opacity',0);
const EXC=el('g',{opacity:0},$('visitors'));el('circle',{r:46,fill:'#F59E0B',stroke:SK,'stroke-width':6},EXC);el('rect',{x:-8,y:-30,width:16,height:38,rx:6,fill:SK},EXC);el('circle',{cy:22,r:8,fill:SK},EXC);
const VPH=el('g',{},V.prop);el('rect',{x:-26,y:-46,width:52,height:92,rx:10,fill:SK},VPH);el('rect',{x:-20,y:-38,width:40,height:74,rx:6,fill:'#60A5FA'},VPH);
const JKP=[[-86,-196],[-86,-332],[-72,-380],[-24,-402],[-8,-300],[8,-300],[24,-402],[72,-380],[86,-332],[86,-196]];
const jkPath=pts=>'M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L')+' Z';
const JR=el('path',{d:jkPath(JKP),stroke:SK,'stroke-width':5,'stroke-linejoin':'round',opacity:0},$('jacketRack'));
const JF=el('path',{d:'',stroke:SK,'stroke-width':5,'stroke-linejoin':'round',opacity:0},$('jacketFly'));
const SH=[];for(let i=0;i<40;i++){const g=el('g',{},$('stack'));el('rect',{x:-62,y:-12,width:124,height:13,rx:3,fill:i%2?'#E2E8F0':'#FFFFFF',stroke:SK,'stroke-width':3.5},g);SH.push({g,off:(rnd()-0.5)*14,fx:120+rnd()*700,fy:1110+rnd()*150,fr:rnd()*160-80,d:rnd()*0.35});}
const ENV=[];for(let i=0;i<16;i++){const g=el('g',{opacity:0},$('envs'));el('rect',{x:-30,y:-20,width:60,height:40,rx:6,fill:'#FFFFFF',stroke:SK,'stroke-width':4},g);el('path',{d:'M-30,-18 L0,4 L30,-18',fill:'none',stroke:'#2563EB','stroke-width':4},g);
 const onDesk=i<10;ENV.push({g,fx:onDesk?560+rnd()*220:620+rnd()*180,fy:onDesk?836-((i%4)*16):1090+rnd()*120,fr:rnd()*50-25,d:i*0.12});}
const BOL=[];for(let i=0;i<7;i++){const g=el('g',{opacity:0},$('boletos'));el('path',{d:'M-50,-34 L50,-34 L50,34 L-50,34 Z',fill:'#FFFFFF',stroke:SK,'stroke-width':4},g);
 el('rect',{x:-50,y:-34,width:100,height:14,fill:'#F59E0B',stroke:SK,'stroke-width':4},g);for(let k=0;k<11;k++)el('rect',{x:-40+k*8,y:0,width:k%3?3:5,height:24,fill:SK},g);
 BOL.push({g,t0:15.4+i*0.42,fx:[150,330,520,700,880,420,610][i],fy:[1120,1180,1140,1210,1130,1250,1240][i],fr:rnd()*60-30,ph:rnd()*6});}
const COINS=[];for(let i=0;i<7;i++){const c=el('g',{opacity:0},$('coins'));el('circle',{r:20,fill:'#F59E0B',stroke:SK,'stroke-width':4},c);el('rect',{x:-4,y:-10,width:8,height:20,rx:3,fill:'#FDE68A'},c);COINS.push(c);}
const JC=[];for(let i=0;i<7;i++){const c=el('ellipse',{cx:-30+((i*23)%60),cy:-16-Math.floor(i/3)*12,rx:16,ry:7,fill:'#F59E0B',stroke:SK,'stroke-width':3,opacity:0},$('jarcoins'));JC.push(c);}
const PUD0='M-6,0 A6,4 0 1 1 6,0 A6,4 0 1 1 -6,0 Z';
const PUD1='M-130,0 C-150,-14 -110,-22 -70,-18 C-40,-26 10,-20 40,-24 C80,-28 140,-20 150,-6 C160,8 110,10 80,8 C40,12 -20,8 -60,10 C-100,12 -140,10 -130,0 Z';
const pudI=flubber.interpolate(PUD0,PUD1,{maxSegmentLength:6});
const DX=[-90,-20,60,118];
const DRIPS=DX.map(x=>el('rect',{x:390+x-7,y:878,width:14,height:0,rx:7,fill:'#7C4A21',stroke:SK,'stroke-width':3},$('drips')));
const AG=[];for(let i=0;i<5;i++)AG.push(makeAgent($('agents')));
const ENVSVG='<svg width="34" height="26" viewBox="0 0 34 26"><rect x="2" y="2" width="30" height="22" rx="4" fill="#fff"/><path d="M3,4 L17,15 L31,4" fill="none" stroke="#0F172A" stroke-width="3"/></svg>';
const WASVG='<svg width="28" height="28" viewBox="0 0 28 28"><path d="M5,22 L7,17 A9,9 0 1 1 11,21 Z" fill="#fff"/></svg>';
const EMAILS=[['Intimação: prazo 5 dias',1],['URGENTE: contestação',1],['Publicação no DJe',0],['Prazo: recurso',1],['Audiência remarcada',0],['Ofício do cartório',0],['Re: Re: processo',0],['Cobrança: honorários',0]];
const ESLOT=[[330,500],[730,600],[300,700],[760,470],[330,520],[740,720],[320,660],[720,560]];
const ECH=EMAILS.map(([tx,u])=>{const d=document.createElement('div');d.className='ov chip'+(u?' urg':'');d.innerHTML=`<div class="ic">${ENVSVG}</div>${tx}`;$('ovs').appendChild(d);return d;});
const WAS=['Têm horário amanhã?','Ana: e a proposta?','Dr., e o meu processo?','Saiu a sentença?','Pode me ligar agora?','Quanto custa a consulta?','Doutor??'];
const WSLOT=[[300,470],[760,560],[290,690],[790,760],[300,580],[780,440],[310,800]];
const WAT=[9.0,9.8,10.6,12.7,13.0,13.3,13.6];
const WCH=WAS.map(tx=>{const d=document.createElement('div');d.className='ov wa';d.innerHTML=`<div class="ic">${WASVG}</div>${tx}`;$('ovs').appendChild(d);return d;});
const RAIL=[];for(let i=0;i<9;i++){const d=document.createElement('div');d.className='seg';const f=document.createElement('i');d.appendChild(f);$('rail').appendChild(d);RAIL.push({d,f});}
const ACTS=[
 {n:1,v:'MUNDO COMUM',a:0,b:30},{n:2,v:'O CHAMADO',a:30,b:40},{n:3,v:'A RECUSA',a:40,b:48},{n:4,v:'O MENTOR',a:48,b:55},
 {n:5,v:'A TRAVESSIA',a:55,b:64},{n:6,v:'PROVAS E ALIADOS',a:64,b:86},{n:7,v:'A PROVAÇÃO',a:86,b:95},{n:8,v:'A RECOMPENSA',a:95,b:104},{n:9,v:'O RETORNO',a:104,b:112}];
const PHRASE='Responda quem perguntar preço e horário. Se pedirem desconto, me chame.';
function rr(x,y,w,h,r){return `M${x+r},${y} L${x+w-r},${y} Q${x+w},${y} ${x+w},${y+r} L${x+w},${y+h-r} Q${x+w},${y+h} ${x+w-r},${y+h} L${x+r},${y+h} Q${x},${y+h} ${x},${y+h-r} L${x},${y+r} Q${x},${y} ${x+r},${y} Z`}
const MC_SMALL=rr(682,822,76,48,8), MC_BIG=rr(174,406,730,304,32), MC_LAP=rr(578,754,144,96,10);
const mI1=flubber.interpolate(MC_SMALL,MC_BIG,{maxSegmentLength:10}), mI2=flubber.interpolate(MC_BIG,MC_LAP,{maxSegmentLength:10});
const ENVBLOB='M560,800 C600,780 700,780 780,800 C800,830 780,860 700,860 C640,866 580,860 560,840 Z';
const sI=flubber.interpolate(ENVBLOB,rr(174,129,730,295,28),{maxSegmentLength:10});
const XK=[[0,1160],[0.4,1160],[3.0,500],[96.9,500],[97.6,500],[99.0,700],[100.3,700],[102.9,1230],[120,1230]];
const CK=[[0,1240],[25.4,1240],[26.4,920],[29.4,920],[30.4,1240],[120,1240]];
const VK=[[0,1250],[30.8,1250],[32.2,925],[38.2,925],[39.8,1250],[99.2,1250],[100.2,925],[100.6,925],[103.2,1300],[120,1300]];
