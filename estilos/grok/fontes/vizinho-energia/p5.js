let lastTyped=null;
window.renderAt=function(t){
 const ai=ACTS.findIndex(a=>t>=a.a&&t<a.b);const act=ai>=0?ACTS[ai]:null;const cta=t>=112;
 const pan=kf(t,[[0,0],[64,0],[65,280],[94.6,280],[95.8,0],[120,0]]);
 A('cam',{transform:`translate(540,${(480+pan).toFixed(2)}) scale(${CS}) translate(-538,-424)`});
 PAN=pan;
 const sky=kc(t,[[0,'#BFE3FF'],[28.5,'#BFE3FF'],[30.8,'#FDBA74'],[40,'#FDBA74'],[41.6,'#1E293B'],[50.8,'#1E293B'],[53,'#FDE68A'],[55.5,'#BFE3FF'],[95,'#BFE3FF'],[96.2,'#FDBA74'],[103.6,'#FDBA74'],[105,'#1E293B'],[120,'#1E293B']]);
 A('sky',{fill:sky});A('mooncut',{fill:sky});
 const nightK=kf(t,[[0,0],[40.4,0],[41.6,1],[50.8,1],[53,0],[103.6,0],[105,1],[120,1]]);
 O('moon',nightK);O('sun',1-nightK);A('sun',{cy:kf(t,[[0,520],[28,500],[31,640],[52,640],[55,520],[95,500],[97,640],[120,640]]).toFixed(1)});
 A('city',{fill:mix('#94A3B8','#334155',nightK)});
 O('night',nightK*0.58);
 O('sunset',Math.max(win(t,29.5,41,1.2),win(t,95.2,104.6,1.2))*0.13);
 O('lamp',win(t,40.6,53,1)*0.9);
 A('hall',{fill:mix('#B8C4D6','#1E293B',nightK)});A('hallfloor',{fill:mix('#A3B1C6','#0F172A',nightK)});
 const hr=kfl(t,[[0,8],[3,8.4],[8,9.8],[15,11.5],[21,12.8],[25.5,13.8],[29.6,16.8],[30.8,18],[40,18.6],[42,22.5],[48,25.5],[51,28],[53.5,31],[64,33],[86,38],[94.8,41.4],[96.4,42],[104,42.6],[105.2,46],[112,47.4],[120,47.6]]);
 A('clkH',{transform:`rotate(${((hr%12)*30).toFixed(1)})`});A('clkM',{transform:`rotate(${((hr%1)*360).toFixed(1)})`});

 // ---------- dono ----------
 const mood=kf(t,[[0,0],[64,0],[66.5,0.15],[71.5,0.35],[76.5,0.55],[81.5,0.72],[86.5,0.85],[91.5,1],[120,1]]);
 const pal={};for(const k in PAL0)pal[k]=mix(PAL0[k],PAL1[k],mood);
 const dx=kf(t,XK);
 const stand=kf(t,[[0,1],[3.0,1],[3.6,0],[96.6,0],[97.3,1],[120,1]]);
 const walk=clamp(Math.abs(kf(t+0.05,XK)-kf(t-0.05,XK))/12);const ph=Math.sin(t*11);
 const sleep=kf(t,[[0,0],[45.4,0],[46.4,1],[52.8,1],[53.6,0],[120,0]]);
 const shake=win(t,41,42.4,0.2)*Math.sin((t-41)*Math.PI*2*2.2)*9;
 const stress=kf(t,[[0,0.7],[4,0.9],[25,1],[30,1],[40,0.9],[53,0.8],[54,0.25],[64,0.25],[80,0],[120,0]]);
 const envy=win(t,31.5,39.6,0.5);
 let look=0,looky=0;
 if(t<3.2) look=-4;
 else if(t<8.5) look=Math.sin(t*3.1)*7;
 else if(t<15){look=Math.sin(t*4.3)*8;looky=-2;}
 else if(t<21){look=Math.sin(t*5)*9;looky=-3;}
 else if(t<25.6){look=-9;looky=t>23?-5:0;}
 else if(t<40) look=10;
 else if(t<46) look=t<42.5?0:3;
 else if(t>=53.6&&t<55) look=3;
 else if(t>=64&&t<95){look=Math.sin(t*0.9)*4;looky=-4;}
 else if(t>=95) look=6;
 const bp=(t+0.6)%3.7;const bl=bp<0.13?Math.sin(bp/0.13*Math.PI):0;
 const lidBase=clamp(0.45*stress*(1-mood)+(t>43.5&&t<46.4?kf(t,[[43.5,0.4],[46.2,0.95]]):0));
 const lid=Math.max(sleep,lidBase,bl);
 const surprise=win(t,24.6,26,0.2)+win(t,53.6,54.2,0.15);
 let mouth=lerp(-8*stress,12,mood);
 if(envy>0) mouth=lerp(mouth,-10,envy);
 if(surprise>0) mouth=lerp(mouth,-4,surprise);
 const determined=win(t,53.8,64.5,0.5);
 let brow=lerp(-10*stress,2,mood);
 if(envy>0) brow=lerp(brow,8,envy);
 if(determined>0){brow=lerp(brow,9,determined);mouth=lerp(mouth,4,determined);}
 const slumpY=(1-mood)*stress*10;
 const dy=lerp(1150,1060,stand)+slumpY+sleep*26-Math.abs(ph)*6*walk;
 let armL=lerp(-16,0,stand), armR=lerp(16,0,stand);
 if(walk>0){armL=lerp(armL,ph*16,walk);armR=lerp(armR,-ph*16,walk);}
 const busy=(t>8.5&&t<30)?Math.sin(t*9)*6:0;armL+=busy;armR-=busy;
 if(t>40&&t<46){armR=lerp(armR,-38,win(t,41.6,42.8,0.3));}
 if(t>=97&&t<100.2){armR=lerp(armR,-120,win(t,98.9,100.1,0.25));}
 if(t>=100.2&&t<103.4){armR=lerp(armR,-150+Math.sin(t*12)*14,win(t,100.4,103.2,0.3));}
 const jkOn=(t<8.4||t>=100)?1:0;
 posePerson(D,{legsO:clamp((stand-0.3)/0.4),t,x:dx,y:dy,col:pal,jacket:jkOn,legL:ph*24*walk,legR:-ph*24*walk,armL,armR,
  hdy:sleep*120+slumpY*1.5,hdx:sleep*-10,hr:sleep*-18+shake-(1-mood)*stress*3,look,looky:looky+sleep*4,lid,brow,browy:-surprise*8,mouth,
  sweat:t<30.5?stress:(t<41?0.6:0),bags:stress*(1-mood)*0.9,blush:mood});
 const rackOn=(t>=9.3&&t<99.1);
 O(JR,rackOn?1:0);A(JR,{fill:pal.jacket,transform:'translate(784,1045) scale(0.95)'});
 if((t>=8.4&&t<9.3)||(t>=99.1&&t<100)){
  const out=t<20;const k=out?eio((t-8.4)/0.9):1-eio((t-99.1)/0.9);
  const sx=out?500:700, sy=out?1150+slumpY:1060;
  const x=lerp(sx,784,k), y=lerp(sy,1045,k)-Math.sin(k*Math.PI)*120, s=lerp(1.15,0.95,k), r=Math.sin(k*Math.PI)*-25;
  A(JF,{d:jkPath(JKP),fill:pal.jacket,transform:`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${s.toFixed(3)})`});O(JF,1);
 } else O(JF,0);
 // ---------- client ----------
 const cx=kf(t,CK);const cw=clamp(Math.abs(kf(t+0.05,CK)-kf(t-0.05,CK))/12);const cph=Math.sin(t*11);
 const tap=(t>26.4&&t<29.4)?Math.max(0,Math.sin(t*12))*-14:0;
 posePerson(C,{t,x:cx,y:1060,col:CLI,jacket:0,legL:cph*24*cw,legR:-cph*24*cw+tap,armL:cw>0.1?cph*14:-58,armR:cw>0.1?-cph*14:58,look:-10,brow:12,mouth:-10});
 const ex=win(t,26.2,29.6,0.3);O(EXC,ex);TR(EXC,cx,1060-720,lerp(0.5,1.35,clamp((t-26.2)/3.2)),Math.sin(t*14)*6*ex);
 O(C.g,cx<1200?1:0);
 // ---------- vizinho ----------
 const vx=kf(t,VK);const vw=clamp(Math.abs(kf(t+0.05,VK)-kf(t-0.05,VK))/12);
 let vArmR=0,vArmL=0;
 const showPh=win(t,32.4,37.4,0.4);
 const vwave=Math.max(win(t,38.2,39.6,0.2),win(t,100.0,101.6,0.2));
 if(vw>0.1){vArmL=Math.sin(t*11)*16;vArmR=-Math.sin(t*11)*16;}
 vArmL=lerp(vArmL,120,showPh);
 vArmL=lerp(vArmL,60,win(t,37.2,38.1,0.2));
 vArmL=lerp(vArmL,150+Math.sin(t*12)*14,vwave);
 posePerson(V,{t,x:vx,y:1060,col:VIZ,jacket:0,legL:Math.sin(t*11)*24*vw,legR:-Math.sin(t*11)*24*vw,armL:vArmL,armR:vArmR,look:-9,brow:-3,mouth:14,blush:1});
 O(VPH,showPh);A(VPH,{transform:'translate(-221,-451) rotate(-20)'});
 O(V.g,vx<1240?1:0);
