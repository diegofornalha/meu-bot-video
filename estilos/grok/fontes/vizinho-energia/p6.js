 // ---------- desk props ----------
 const ring=win(t,8.6,15.2,0.15);
 O('phRing',ring*(Math.sin(t*24)>0?1:0.3));
 A('handset',{transform:`translate(0,${(ring*Math.max(0,Math.sin(t*30))*-8).toFixed(1)}) rotate(${(ring*Math.sin(t*36)*5).toFixed(1)})`});
 const lit=(win(t,8.8,15,0.1)>0&&Math.sin(t*16)>0)||win(t,64.5,71,0.2)>0||(t>105&&t<112&&Math.sin(t*3)>0);
 A('smartlit',{fill:lit?'#34D399':'#475569'});
 const lapded=[1.6,2.35,3.1,3.85,4.6,5.35,6.1,6.85].map(x=>x+1.9);
 const BADGE=['12','23','37','58','74','94','99+','99+'];
 let nb=-1;lapded.forEach((x,i)=>{if(t>=x)nb=i;});
 O('badge',(t>2.0&&t<81.5&&nb>=0)?1:0);
 if(nb>=0) $('badgeT').textContent=BADGE[nb];
 const bpop=nb>=0?eback((t-lapded[nb])/0.25):1;A('badge',{transform:`translate(66,-104) scale(${(0.8+0.2*bpop).toFixed(3)})`});
 const logoOn=kf(t,[[0,0],[52.6,0],[53.4,1],[120,1]]);O('lapLogo',logoOn);
 O('lapglow',Math.max(win(t,52.8,55.4,0.4),win(t,61.2,64,0.4),(t>104.6&&t<112)?0.7+0.3*Math.sin(t*4):0));
 A('lapLid',{fill:mix('#CBD5E1','#DBEAFE',logoOn)});
 ENV.forEach((e,i)=>{const t0=7.6+e.d;let o=0,x=650,y=790,r=0,s=1;
  if(t>=t0&&t<81.2){const k=clamp((t-t0)/0.8);o=1;x=lerp(650,e.fx,eo(k));y=lerp(780,e.fy,k)-Math.sin(k*Math.PI)*90;r=e.fr*k;}
  else if(t>=81.2&&t<82.4){const k=eio((t-81.2-i*0.02)/0.8);o=1-clamp((t-82.0)/0.4);x=lerp(e.fx,670,k);y=lerp(e.fy,820,k);r=e.fr*(1-k);s=1-0.5*k;}
  O(e.g,o);if(o>0)TR(e.g,x,y,s,r);});
 // stack
 const nS=Math.round(kfl(t,[[0,6],[21,6],[23.4,34],[42.4,34],[43.4,40],[120,40]]));
 const wob=(t>23.3&&t<24.7)?Math.sin((t-23.3)*14)*clamp((t-23.3)/1.2)*7:0;
 const collapse=t>=24.6?clamp((t-24.6)/1.0):0;
 const restack=t>=81.5?clamp((t-81.5)/1.8):0;
 SH.forEach((s,i)=>{let o=i<nS?1:0;let x=262+s.off,y=858-i*12.5,r=0;
  if(o){
   if(wob){const ang=wob*Math.PI/180;const yy=-i*12.5;x=262+s.off+Math.sin(ang)*-yy;y=858+yy*Math.cos(ang);r=wob;}
   if(collapse>0&&i>=4&&i<34){const k=clamp((collapse-s.d*0.5)/0.7);x=lerp(262+s.off,s.fx,eo(k));y=lerp(858-i*12.5,s.fy,k*k);r=s.fr*k;
    if(restack>0){const kk=eio(clamp(restack*1.5-((i-4)/30)*0.5));const ty=858-(4+Math.min(i-4,6))*12.5;x=lerp(s.fx,262+s.off*0.3,kk);y=lerp(s.fy,ty,kk);r=lerp(s.fr,0,kk);if(i>=10)o=1-clamp((kk-0.8)/0.2);}}
   if(i>=34){y=858-(4+(i-34))*12.5;x=262+s.off;r=0;if(t>=81.5)o=1-clamp((t-81.6)/0.6);}
  }
  O(s.g,o);if(o>0)TR(s.g,x,y,1,r);});
 // drawer + boletos -> coins
 const dr=win(t,15.1,19.4,0.3);A('drawer',{transform:`translate(0,${(dr*26).toFixed(1)})`});O('drawerIn',dr>0.02?1:0);
 BOL.forEach((b,i)=>{let o=0,x=375,y=950,r=0,s=0.6;const tc=72+i*0.6;
  if(t>=b.t0&&t<tc-0.4){o=1;const k=clamp((t-b.t0)/2.6);const kl=eio(clamp((k-0.55)/0.45));
   const loopX=375+Math.sin(k*Math.PI*1.6+b.ph)*300*(1-k*0.5), loopY=900-Math.sin(k*Math.PI)*420+Math.cos(k*7+b.ph)*40;
   x=lerp(loopX,b.fx,kl);y=lerp(loopY,b.fy,kl);r=lerp(Math.sin(t*6+b.ph)*40,b.fr,kl);s=lerp(0.6,1,eo(k*3));}
  if(t>=tc-0.4&&t<tc){const k=(t-tc+0.4)/0.4;o=1;x=b.fx;y=b.fy-eio(k)*60;r=b.fr*(1-k);s=1-0.6*k;}
  O(b.g,o);if(o>0)TR(b.g,x,y,s,r);
  if(t>=tc&&t<tc+1.1){const k=clamp((t-tc)/1.1);O(COINS[i],1);TR(COINS[i],lerp(b.fx,198,eio(k)),lerp(b.fy,760,eio(k))-Math.sin(k*Math.PI)*260,1,k*360);}
  else O(COINS[i],0);
  O(JC[i],t>=tc+1.0?1:0);});
 // mug + coffee
 const tip=t>=18.3?eo((t-18.3)/0.35):0;const upright=t>=83?eio((t-83)/0.6):0;
 A('mugbody',{transform:`rotate(${(tip*-96*(1-upright)).toFixed(1)},-26,0)`});
 const pk=t>=18.4?eo((t-18.4)/1.2):0;const pclean=t>=82.6?eio((t-82.6)/1.2):0;const pv=pk*(1-pclean);
 if(pv>0.01){A('puddle',{d:pudI(pv),transform:'translate(390,872)'});O('puddle',1);}else O('puddle',0);
 DRIPS.forEach((d,i)=>{const h=t>=19+i*0.25?clamp((t-19-i*0.25)/1.6)*(40+i*14):0;const hh=h*(1-pclean);A(d,{height:hh.toFixed(1)});O(d,hh>1?1:0);});
 // business card
 let bco=0,bx=0,by=0,br=0;
 if(t>=37.2&&t<49.3){bco=1;const k=clamp((t-37.3)/0.8);bx=lerp(1000,600,eo(k));by=lerp(560,842,k)-Math.sin(k*Math.PI)*120;br=lerp(-30,8,k);
  const push=t>=41.8?eio((t-41.8)/0.8):0;bx=lerp(bx,720,push);br=lerp(br,-6,push);by=lerp(by,846,push);}
 O('bizcard',bco);if(bco)TR('bizcard',bx,by-((t>48.3)?Math.sin((t-48.3)*Math.PI)*10:0),1,br);
 O('cardglow',win(t,48.2,49.6,0.4)*(0.75+0.25*Math.sin(t*10)));TR('cardglow',720,846,1.3,0);
 let md=null,mo=0,mt='';
 if(t>=49.3&&t<50.4){md=mI1(eio((t-49.3)/1.1));mo=1;}
 else if(t>=50.4&&t<52.6){md=MC_BIG;mo=1;}
 else if(t>=52.6&&t<53.5){md=mI2(eio((t-52.6)/0.9));mo=1-clamp((t-53.3)/0.2);}
 else if(t>=81.3&&t<82.4){md=sI(eio((t-81.3)/1.1));mo=1;}
 if(md)A('morph',{d:md,transform:mt});
 O('morph',mo);
 O('zzz',win(t,46,53.2,0.4));
 ['z1','z2','z3'].forEach((id,i)=>{const p=((t*0.5)+i/3)%1;A(id,{x:(560+p*90+i*10).toFixed(1),y:(760-p*200).toFixed(1),opacity:Math.sin(p*Math.PI).toFixed(2)});});
 // ---------- agents ----------
 const HOME=[[420,690],[200,620],[900,800],[720,690],[300,1150]];
 const ACT9=[[690,690],[420,700],[200,620],[900,800],[560,1140]];
 AG.forEach((a,i)=>{const t0=62.2+i*0.32;
  if(t<t0){O(a.g,0);return;}
  O(a.g,1);
  const k=clamp((t-t0)/0.9);
  const k9=t<104?0:eio((t-104)/1.2);
  let hx_=lerp(HOME[i][0],ACT9[i][0],k9), hy_=lerp(HOME[i][1],ACT9[i][1],k9);
  if(i===1&&t>71.5&&t<77) hx_=lerp(hx_,280,win(t,71.6,76.6,0.5));
  const x=lerp(650,hx_,eo(k)), y=lerp(790,hy_,k)-Math.sin(k*Math.PI)*260;
  const bob=Math.sin(t*3+i*1.3)*8;
  TR(a.g,x,y+bob,lerp(0.15,0.46,eback(k)),Math.sin(t*2+i)*3);
  A(a.arm,{transform:`rotate(${(Math.sin(t*(i===1?9:5)+i)*14).toFixed(1)},50,84)`});
  const working=(i===0&&t>64.4&&t<71.6)||(i===2&&t>76.4&&t<81)||(i===3&&t>81&&t<86)||(t>105&&t<112&&(i===0||i===3||i===4));
  O(a.dots,working?1:0);a.ds.forEach((d,j)=>A(d,{cy:(Math.sin(t*9-j*0.9)*-5).toFixed(1)}));
  const bl2=((t+i*0.7)%3.1)<0.12;A(a.eL,{height:bl2?6:32,y:bl2?-14:-30});A(a.eR,{height:bl2?6:32,y:bl2?-14:-30});
 });
