 // ---------- HTML overlays ----------
 const [lpx,lpy]=TS(650,800),[wnx,wny]=TS(200,580),[smx,smy]=TS(560,850);
 ECH.forEach((c,i)=>{const t0=1.6+i*0.75;const t1=t0+1.9;let o=0,x=200,y=580,s=0.3;
  if(t>=t0&&t<t1+0.05){const a=clamp((t-t0)/0.5);const b=clamp((t-t0-1.35)/0.55);
   x=lerp(lerp(wnx,ESLOT[i][0],eo(a)),lpx,eio(b));y=lerp(lerp(wny,ESLOT[i][1],eo(a)),lpy,eio(b));s=lerp(lerp(0.3,1,eback(a)),0.12,eio(b));o=1-clamp((b-0.85)/0.15);}
  H(c,x,y,s,o,Math.sin(t*3+i)*2);});
 WCH.forEach((c,i)=>{const t0=WAT[i];let o=0,x=560,y=850,s=0.2;
  if(t>=t0&&t<15.4){const a=clamp((t-t0)/0.4);x=lerp(smx,WSLOT[i][0],eo(a));y=lerp(smy,WSLOT[i][1],eo(a));s=lerp(0.2,1,eback(a));o=1;
   if(i===1&&t>12.0){const k=clamp((t-12.0)/0.4);s*=1-k;o=1-k;}
   if(t>15.0){const k=clamp((t-15.0)/0.4);o=Math.min(o,1-k);y-=k*40;}
   x+=Math.sin(t*20+i)*2;}
  H(c,x,y,s,o);});
 H('vzcard',600,1035,lerp(0.6,1,eback(clamp((t-32.9)/0.4))),win(t,32.9,37.3,0.35));
 H('mcard',540,630,1,win(t,50.2,52.65,0.3));
 const lp=kf(t,[[0,0],[55.2,0],[55.8,1],[61.5,1],[62.2,0]]);
 H('lap',lerp(lpx,540,lp),lerp(lpy,640,lp),lerp(0.12,1,lp),(t>55.2&&t<62.2)?clamp(lp*3):0);
 const nch=Math.floor(clamp((t-56.0)/4.4)*PHRASE.length);const sent=t>=60.9;const key=sent?'S':String(nch);
 if(key!==lastTyped){lastTyped=key;$('typed').innerHTML=sent?'':(PHRASE.slice(0,nch)+'<span style="display:inline-block;width:4px;height:40px;background:#2563EB;vertical-align:-6px;margin-left:2px"></span>');}
 const sk=sent?eo((t-60.9)/0.3):0;$('sentb').style.opacity=sk;$('sentb').style.transform=`translateY(${((1-sk)*40).toFixed(1)}px)`;
 $('sendbtn').style.transform=`scale(${((t>60.4&&t<60.9)?0.86:1)+((t>58&&t<60.4)?0.05*Math.sin(t*10):0)})`;
 H('chat',540,630,lerp(0.85,1,eback(clamp((t-64.6)/0.4))),win(t,64.6,71.4,0.4));
 [64.9,66.0,68.4,69.4].forEach((x,i)=>{const e=$('cb'+i);const k=clamp((t-x)/0.35);e.style.opacity=k;e.style.transform=`translateY(${((1-eo(k))*20).toFixed(1)}px)`;e.style.display=t<x?'none':'';});
 H('crm',540,600,lerp(0.85,1,eback(clamp((t-76.6)/0.4))),win(t,76.6,81.2,0.4));
 const note='Quer a proposta até sexta';$('crmnote').textContent=note.slice(0,Math.floor(clamp((t-77.3)/1.4)*note.length));
 $('anahand').setAttribute('transform',`rotate(${(Math.sin(t*10)*18).toFixed(1)},38,26)`);
 const calk=clamp((t-78.9)/0.4);$('cal').style.transform=`scaleY(${calk.toFixed(3)})`;$('cal').style.opacity=calk;
 H('summ',540,615,1,win(t,82.2,86,0.3));
 [82.5,83.0,83.6].forEach((x,i)=>{const e=$('sr'+i);const k=clamp((t-x)/0.3);e.style.opacity=k;e.style.transform=`translateX(${((1-eo(k))*-30).toFixed(1)}px)`;});
 H('wait',540,600,lerp(0.85,1,eback(clamp((t-86.6)/0.4))),win(t,86.6,94.6,0.4));
 $('wdot').style.transform=`scale(${1+0.25*Math.max(0,Math.sin(t*6))})`;
 const conf=t>=91.0;$('wbtns').style.opacity=conf?1-clamp((t-91.2)/0.3):1;$('wsent').style.opacity=conf?clamp((t-91.3)/0.3):0;
 const press=t>90.85&&t<91.15;
 $('bconf').style.transform=press?'translateY(6px) scale(0.95)':'none';$('bconf').style.boxShadow=press?'0 2px 0 #0F172A':'0 8px 0 #0F172A';
 const hk=kf(t,[[0,0],[89.4,0],[90.7,1],[91.3,1],[92,0.85],[120,0.85]]);
 H('hand',lerp(540,320,hk),lerp(1180,770,hk)+(press?12:0),1,win(t,89.3,92.4,0.3));
 H('okplate',540,880,lerp(0.8,1,eback(clamp((t-92)/0.4))),win(t,92.0,94.7,0.3));
 const nn=win(t,105.4,111.7,0.4)*((t>105.4&&t<106.0)?(Math.sin(t*60)>0?1:0.4):1);H('neon',540,470,1,nn);
 // ---------- CTA ----------
 const wr=t>=111.6?eio((t-111.6)/0.9)*1500:0;A('wipe',{r:wr.toFixed(1),cx:lpx.toFixed(1),cy:lpy.toFixed(1)});
 H('cta',540,770,lerp(0.9,1,eback(clamp((t-112.4)/0.5))),clamp((t-112.4)/0.5));
 $('ctabtn').style.transform=`scale(${(1+0.03*Math.sin(t*6)).toFixed(3)})`;
 const cbl=(t%2.6)<0.12;['ceL','ceR'].forEach(id=>{$(id).setAttribute('height',cbl?8:48);$(id).setAttribute('y',cbl?-18:-38);});
 // ---------- top UI ----------
 const curN=cta?9:act.n;
 $('acttxt').textContent=cta?'SUA JORNADA COMEÇA AGORA':`ATO ${act.n} · ${act.v}`;
 $('counter').textContent=`${curN} / 9`;
 RAIL.forEach((r,i)=>{const A_=ACTS[i];const p=clamp((t-A_.a)/(A_.b-A_.a));r.f.style.width=(p*100).toFixed(1)+'%';
  r.f.style.background=(t>=A_.b)?(cta?'#FFFFFF':'#10B981'):'#F59E0B';r.d.style.background=cta?'#1D4ED8':'#CBD5E1';});
 if(act){const ba=act.n===1?0.2:act.a+0.1, be=act.n===1?2.6:act.a+2.2;
  const bo=(t<ba||t>be)?0:Math.min(clamp((t-ba)/0.3),clamp((be-t)/0.3));
  $('bk').textContent=`ATO ${act.n}`;$('bv').textContent=act.v;
  $('banner').style.opacity=bo.toFixed(3);
  $('banner').style.transform=`translateX(-50%) translateY(${((1-bo)*-14).toFixed(1)}px) scale(${lerp(0.85,1,eback((t-ba)/0.4)).toFixed(3)})`;
 } else $('banner').style.opacity=0;
};
window.renderAt(0);
</script>
</body>
</html>
