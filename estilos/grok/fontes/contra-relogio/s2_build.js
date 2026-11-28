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
 R.cTtext=['Responda quem perguntar','preço e horário. Se','pedirem desconto,','me chame.'];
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
