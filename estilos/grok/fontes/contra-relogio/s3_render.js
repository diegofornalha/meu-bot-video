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
document.fonts.ready.then(()=>window.renderAt(0));
