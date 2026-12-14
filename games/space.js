/* Heights Arcade: Space Battle (16-bit pixel art shooter). Drag to fly, auto-fire, boss every 5th wave. */
(function(){
window.HA_GAMES=window.HA_GAMES||{};
const VW=180,VH=320;
const PAL={w:'#fff6e6',c:'#7fe0f0',b:'#5b6fd1',B:'#7f8ff0',p:'#ff8fc8',r:'#ff6b6b',o:'#ffb36b',y:'#ffdf6e',g:'#7fd6a0',d:'#4a3f7e',k:'#1d1840',s:'#d8d4ea',m:'#b05a8a'};
const ART={
 player:['.....w.....','....cwc....','....cwc....','...ccBcc...','...cBbBc...','..ccBwBcc..','.cccBbBccc.','cc.cBbBc.cc','c..ccccc..c','c...r.r...c'],
 drone:['..r...r..','...rrr...','..rwrwr..','.rrrrrrr.','r.rrrrr.r','r.r...r.r','...r.r...'],
 swoop:['p.........p','pp...p...pp','.ppppppppp.','..ppwpwpp..','...ppppp...','....ppp....','.....p.....'],
 tank:['...sssssss...','..sooooooos..','.soowoooowos.','.sooooooooos.','ssoyyyoyyyoss','s.ooooooooo.s','s..ooo.ooo..s','...o.....o...'],
 boss:['........ddddddddddd........','.....ddmmmmmmmmmmmmmdd.....','...ddmmmmrrrrrrrrrmmmmdd...','..dmmmmrrrwwwrwwwrrrmmmmd..','.dmmmmmrrrwkkrkkwrrrmmmmmd.','dmmp.mmrrrrrrrrrrrrrmm.pmmd','dmp..mmmrrrrrrrrrrrmmm..pmd','dmp...mmmmyyyyyyymmmm...pmd','dm....mm.mmmmmmmmm.mm....md','......m..mm.....mm..m......','......d..d.......d..d......'],
 pSpread:['.ooooo.','o.....o','o.ooo.o','o.o.o.o','o.ooo.o','o.o...o','.ooooo.'],
 pShield:['.ccccc.','c.....c','c.ccc.c','c.c...c','c.ccc.c','c...c.c','.ccccc.'],
 pLife:['.rr.rr.','rrrrrrr','rrwrrrr','.rrrrr.','..rrr..','...r...'],
 heart:['.r.r.','rrrrr','.rrr.','..r..']
};
function mk(rows,flash){const w=Math.max(...rows.map(r=>r.length)),h=rows.length,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
 rows.forEach((r,j)=>{for(let i=0;i<r.length;i++){const ch=r[i];if(ch==='.')continue;x.fillStyle=flash?'#ffffff':PAL[ch]||'#fff';x.fillRect(i,j,1,1)}});return c}

window.HA_GAMES.space={start(box,api){
 const S={},SF={};for(const k in ART){S[k]=mk(ART[k]);SF[k]=mk(ART[k],true)}
 const wrap=document.createElement('div');wrap.style.cssText='position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(#27306a,#5a4fa8 70%,#c97aa0)';
 const cv=document.createElement('canvas');cv.width=VW;cv.height=VH;cv.style.cssText='image-rendering:pixelated;image-rendering:crisp-edges;touch-action:none;display:block';
 wrap.appendChild(cv);box.appendChild(wrap);const ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;
 function resize(){const w=box.clientWidth,h=box.clientHeight;let s=Math.min(w/VW,h/VH);if(s>=2)s=Math.floor(s);cv.style.width=VW*s+'px';cv.style.height=VH*s+'px'}
 const ro=new ResizeObserver(resize);ro.observe(box);resize();
 const stars=[...Array(70)].map((_,i)=>({x:Math.random()*VW,y:Math.random()*VH,l:i%3}));

 const P={x:VW/2,y:VH-34,w:11,h:10,lives:3,inv:2,spread:1,shield:0,cool:0};
 let bullets=[],ebullets=[],enemies=[],parts=[],items=[],texts=[];
 let score=0,mult=1,killsNoHit=0,wave=0,state='intro',stateT=0,shake=0,t=0,boss=null,over=false;

 // ---- input: relative drag + keys ----
 let drag=null;const keys={};
 const scale=()=>cv.getBoundingClientRect().width/VW;
 cv.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture&&cv.setPointerCapture(e.pointerId)});
 wrap.addEventListener('pointerdown',e=>{if(e.target===wrap){drag={id:e.pointerId,x:e.clientX,y:e.clientY};wrap.setPointerCapture&&wrap.setPointerCapture(e.pointerId)}});
 const pm=e=>{if(!drag||e.pointerId!==drag.id)return;const s=scale()*0.85;P.x+=(e.clientX-drag.x)/s;P.y+=(e.clientY-drag.y)/s;drag.x=e.clientX;drag.y=e.clientY};
 const pu=e=>{if(drag&&e.pointerId===drag.id)drag=null};
 for(const el of [cv,wrap]){el.addEventListener('pointermove',pm);el.addEventListener('pointerup',pu);el.addEventListener('pointercancel',pu)}
 const kd=e=>{keys[e.key.toLowerCase()]=true;if(e.key.startsWith('Arrow')||e.key===' ')e.preventDefault()},ku=e=>{keys[e.key.toLowerCase()]=false};
 addEventListener('keydown',kd);addEventListener('keyup',ku);

 // ---- waves ----
 function startWave(){wave++;state='intro';stateT=0;
  if(wave%5===0){const hp=50+wave*14;boss={kind:'boss',x:VW/2-13,y:-40,w:27,h:11,hp,max:hp,ty:34,t:0,fire:1.5,flash:0,pts:3000};enemies.push(boss);return}
  const n=Math.min(22,6+wave*2),cols=6;
  for(let i=0;i<n;i++){const r=Math.random(),kind=wave>=3&&r<Math.min(0.3,0.05*wave)?'tank':wave>=2&&r<0.55?'swoop':'drone';
   const slot=i%(cols*3);const sx=18+(slot%cols)*28,sy=30+Math.floor(slot/cols)*20;
   const spr=S[kind==='swoop'?'swoop':kind];
   enemies.push({kind,x:sx,y:-20-i*14,w:spr.width,h:spr.height,hp:kind==='tank'?4:1,tx:sx,ty:sy,t:Math.random()*6,delay:i*0.18,fire:2+Math.random()*4,flash:0,
    pts:kind==='tank'?300:kind==='swoop'?150:100,phase:'enter',sw:kind==='swoop'?(Math.random()<.5?-1:1):0})}
 }
 // ---- helpers ----
 const hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 function boom(x,y,n,cols){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=20+Math.random()*70;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:0.3+Math.random()*0.5,c:cols[i%cols.length]})}}
 function float(x,y,s,c){texts.push({x,y,s,c:c||'#ffdf6e',l:0.8})}
 function efire(e,aim){const cx=e.x+e.w/2,cy=e.y+e.h;let vx=0,vy=70+wave*4;if(aim){const dx=P.x-cx,dy=P.y-cy,d=Math.hypot(dx,dy)||1;vx=dx/d*90;vy=dy/d*90}ebullets.push({x:cx-1,y:cy,w:2,h:3,vx,vy})}
 function kill(e){score+=e.pts*mult;float(e.x+e.w/2,e.y,String(e.pts*mult));killsNoHit++;if(killsNoHit%8===0&&mult<5){mult++;float(VW/2,VH/2,'x'+mult+' COMBO','#ff8fc8')}
  boom(e.x+e.w/2,e.y+e.h/2,e.kind==='boss'?80:14,e.kind==='boss'?['#ff6b6b','#ffb36b','#ffdf6e','#fff1e8','#ff8fc8']:['#ffb36b','#ffdf6e','#fff1e8']);
  api.sfx(e.kind==='boss'?'boom':'hit');if(e.kind==='boss'){shake=0.6;boss=null;for(let i=0;i<3;i++)items.push({x:e.x+6+i*7,y:e.y+4,w:7,h:7,k:['pSpread','pShield','pLife'][i]})}
  else if(Math.random()<0.07)items.push({x:e.x,y:e.y,w:7,h:7,k:Math.random()<0.45?'pSpread':Math.random()<0.7?'pShield':'pLife'})}
 function hurt(){if(P.inv>0)return;if(P.shield>0){P.shield=0;P.inv=1;api.sfx('hit');return}
  P.lives--;P.inv=2.2;P.spread=Math.max(1,P.spread-1);mult=1;killsNoHit=0;shake=0.35;boom(P.x,P.y,24,['#7fe0f0','#fff1e8','#ff6b6b']);api.sfx('boom');
  if(P.lives<=0){state='over';stateT=0}}

 // ---- update ----
 function update(dt){t+=dt;stateT+=dt;
  for(const s of stars){s.y+=(12+s.l*22)*dt*(state==='intro'?2:1);if(s.y>VH){s.y=0;s.x=Math.random()*VW}}
  if(state==='intro'&&stateT>1.6)state='play';
  if(state==='over'){parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=dt});parts=parts.filter(p=>p.l>0);if(stateT>2.4&&!over){over=true;api.finish(score,`Reached wave ${wave}`)}return}
  // player
  const sp=120*dt;if(keys.arrowleft||keys.a)P.x-=sp;if(keys.arrowright||keys.d)P.x+=sp;if(keys.arrowup||keys.w)P.y-=sp;if(keys.arrowdown||keys.s)P.y+=sp;
  P.x=Math.max(6,Math.min(VW-6,P.x));P.y=Math.max(VH*0.45,Math.min(VH-12,P.y));
  P.inv=Math.max(0,P.inv-dt);P.shield=Math.max(0,P.shield-dt);P.cool-=dt;
  if(state==='play'&&P.cool<=0){P.cool=0.15;const L=P.spread;
   bullets.push({x:P.x-1,y:P.y-8,w:2,h:5,vx:0});
   if(L>=2){bullets.push({x:P.x-5,y:P.y-4,w:2,h:5,vx:-14});bullets.push({x:P.x+3,y:P.y-4,w:2,h:5,vx:14})}
   if(L>=3){bullets.push({x:P.x-7,y:P.y-2,w:2,h:5,vx:-40});bullets.push({x:P.x+5,y:P.y-2,w:2,h:5,vx:40})}
   if(Math.random()<0.5)api.sfx('shoot')}
  for(const b of bullets){b.y-=240*dt;b.x+=b.vx*dt}bullets=bullets.filter(b=>b.y>-8&&b.x>-4&&b.x<VW+4);
  for(const b of ebullets){b.x+=b.vx*dt;b.y+=b.vy*dt}ebullets=ebullets.filter(b=>b.y<VH+6&&b.y>-6&&b.x>-6&&b.x<VW+6);
  // enemies
  const sway=Math.sin(t*0.8)*14;
  for(const e of enemies){e.t+=dt;e.flash=Math.max(0,e.flash-dt);
   if(e.kind==='boss'){if(e.y<e.ty)e.y+=20*dt;e.x=VW/2-e.w/2+Math.sin(e.t*0.7)*(VW/2-e.w/2-4);e.fire-=dt;
    if(e.fire<=0&&state==='play'){e.fire=Math.max(0.35,1.1-wave*0.04);const cx=e.x+e.w/2,cy=e.y+e.h;const n=e.hp<e.max/2?7:5;for(let i=0;i<n;i++){const a=Math.PI/2+(i-(n-1)/2)*0.28;ebullets.push({x:cx-1,y:cy,w:2,h:3,vx:Math.cos(a)*70,vy:Math.sin(a)*70})}if(Math.random()<0.5)efire({x:e.x+3,y:e.y,w:4,h:e.h},true)}
    continue}
   if(e.delay>0){e.delay-=dt;continue}
   if(e.kind==='swoop'){e.y+=(55+wave*3)*dt;e.x=e.tx+Math.sin(e.t*2.2)*40*e.sw;if(e.y>VH+10)e.gone=true}
   else if(e.phase==='enter'){const dx=e.tx+sway-e.x,dy=e.ty-e.y,d=Math.hypot(dx,dy);if(d<2)e.phase='hold';else{const s=Math.min(d,110*dt);e.x+=dx/d*s;e.y+=dy/d*s}}
   else if(e.phase==='hold'){e.x=e.tx+sway;e.y=e.ty+Math.sin(e.t*2)*2;if(e.kind==='drone'&&Math.random()<dt*0.03*(1+wave*0.2)){e.phase='dive';e.dvx=(P.x-e.x)*0.6}}
   else if(e.phase==='dive'){e.y+=(90+wave*4)*dt;e.x+=e.dvx*dt;if(e.y>VH+10){e.y=-14;e.phase='enter'}}
   e.fire-=dt;if(e.fire<=0&&e.y>0&&state==='play'){e.fire=Math.max(0.8,(e.kind==='tank'?2.2:4.5)-wave*0.15)+Math.random()*2;efire(e,e.kind==='tank')}}
  // collisions
  for(const b of bullets)for(const e of enemies){if(!e.dead&&!b.used&&e.y>-e.h&&hit(b,e)){b.used=true;e.hp--;e.flash=0.06;if(e.hp<=0){e.dead=true;kill(e)}}}
  bullets=bullets.filter(b=>!b.used);
  const pb={x:P.x-3,y:P.y-3,w:6,h:7};
  for(const b of ebullets)if(hit(b,pb)){b.used=true;hurt()}ebullets=ebullets.filter(b=>!b.used);
  for(const e of enemies)if(!e.dead&&e.kind!=='boss'&&hit(e,pb)){e.dead=true;kill(e);hurt()}else if(e.kind==='boss'&&hit(e,pb))hurt();
  enemies=enemies.filter(e=>!e.dead&&!e.gone);
  for(const it of items){it.y+=40*dt;if(hit(it,{x:P.x-6,y:P.y-6,w:12,h:12})){it.used=true;api.sfx('power');
   if(it.k==='pSpread'){P.spread=Math.min(3,P.spread+1);float(P.x,P.y-12,'SPREAD','#ffb36b')}else if(it.k==='pShield'){P.shield=8;float(P.x,P.y-12,'SHIELD','#7fe0f0')}else{P.lives=Math.min(5,P.lives+1);float(P.x,P.y-12,'+1 LIFE','#ff6b6b')}}}
  items=items.filter(i=>!i.used&&i.y<VH);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=0.96;p.vy*=0.96;p.l-=dt}parts=parts.filter(p=>p.l>0);
  for(const x of texts){x.y-=20*dt;x.l-=dt}texts=texts.filter(x=>x.l>0);
  shake=Math.max(0,shake-dt);
  if(state==='play'&&enemies.length===0){const bonus=250*wave;score+=bonus;float(VW/2,VH/2+20,'WAVE BONUS '+bonus,'#7fd6a0');api.sfx('power');startWave()}
 }

 // ---- draw ----
 function txt(s,x,y,c,size,align){ctx.font=`${size||8}px "Press Start 2P",monospace`;ctx.textAlign=align||'left';ctx.textBaseline='top';ctx.fillStyle='#120a19';ctx.fillText(s,Math.round(x)+1,Math.round(y)+1);ctx.fillStyle=c||'#fff1e8';ctx.fillText(s,Math.round(x),Math.round(y))}
 function spr(c,x,y){ctx.drawImage(c,Math.round(x),Math.round(y))}
 function draw(){
  ctx.save();if(shake>0)ctx.translate(Math.round((Math.random()-0.5)*shake*8),Math.round((Math.random()-0.5)*shake*8));
  {const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,'#1d2058');g.addColorStop(0.75,'#4a3f7e');g.addColorStop(1,'#7a4a86');ctx.fillStyle=g;ctx.fillRect(-8,-8,VW+16,VH+16)}
  
  for(const s of stars){ctx.fillStyle=s.l===2?'#fff6e6':s.l===1?'#c4b8f0':'#7a70b8';ctx.fillRect(Math.round(s.x),Math.round(s.y),1,s.l===2?2:1)}
  for(const it of items){if(Math.floor(t*6)%2||it.y<VH-40)spr(S[it.k],it.x,it.y)}
  for(const e of enemies){const k=e.kind==='swoop'?'swoop':e.kind;spr(e.flash>0?SF[k]:S[k],e.x,e.y)}
  if(boss){ctx.fillStyle='#3b2750';ctx.fillRect(20,14,VW-40,4);ctx.fillStyle='#ff6b6b';ctx.fillRect(20,14,(VW-40)*boss.hp/boss.max,4)}
  ctx.fillStyle='#ffdf6e';for(const b of bullets)ctx.fillRect(Math.round(b.x),Math.round(b.y),b.w,b.h);
  for(const b of ebullets){ctx.fillStyle=Math.floor(t*12)%2?'#ff6b6b':'#ff8fc8';ctx.fillRect(Math.round(b.x),Math.round(b.y),b.w,b.h)}
  if(state!=='over'&&(P.inv<=0||Math.floor(t*12)%2)){spr(S.player,P.x-5,P.y-5);ctx.fillStyle=Math.floor(t*20)%2?'#ffb36b':'#ffdf6e';ctx.fillRect(Math.round(P.x)-2,Math.round(P.y)+5,1,2+Math.floor(t*20)%2);ctx.fillRect(Math.round(P.x)+2,Math.round(P.y)+5,1,2+Math.floor(t*20)%2)}
  if(P.shield>0&&state!=='over'){ctx.strokeStyle=Math.floor(t*8)%2?'#7fe0f0':'#5b6fd1';ctx.lineWidth=1;ctx.beginPath();ctx.arc(Math.round(P.x)+0.5,Math.round(P.y)+0.5,10,0,7);ctx.stroke()}
  for(const p of parts){ctx.fillStyle=p.c;ctx.fillRect(Math.round(p.x),Math.round(p.y),p.l>0.4?2:1,p.l>0.4?2:1)}
  for(const x of texts)txt(x.s,x.x,x.y,x.c,8,'center');
  ctx.restore();
  // HUD
  txt(String(score).padStart(7,'0'),4,4,'#fff1e8');
  txt('W'+wave,VW-4,4,'#7fe0f0',8,'right');
  for(let i=0;i<P.lives;i++)spr(S.heart,4+i*7,boss?22:16);
  if(mult>1)txt('x'+mult,VW-4,16,'#ff8fc8',8,'right');
  if(state==='intro'){txt(wave%5===0?'BOSS WAVE':'WAVE '+wave,VW/2,VH*0.42,wave%5===0?'#ff6b6b':'#ffdf6e',12,'center');if(wave===1)txt('DRAG OR USE ARROWS',VW/2,VH*0.42+22,'#fff1e8',8,'center')}
  if(state==='over')txt('GAME OVER',VW/2,VH*0.42,'#ff6b6b',14,'center');
 }
 let raf=0,last=performance.now();startWave();
 function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(0.033,(now-last)/1000);last=now;update(dt);draw();if(over)cancelAnimationFrame(raf)}
 raf=requestAnimationFrame(frame);
 return {stop(){cancelAnimationFrame(raf);ro.disconnect();removeEventListener('keydown',kd);removeEventListener('keyup',ku);wrap.remove()}};
}};
})();
