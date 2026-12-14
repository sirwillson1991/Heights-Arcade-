/* Heights Arcade: Summit Trail (flat pastel endless hiking runner).
   Trail: tap to jump, tap again in mid-air to double jump, hold for a bigger jump.
   The last 200 ft of every 1,000 ft is a cliff scramble: tap the side of the next ledge before your ledge crumbles.
   A new mountain zone every 1,000 ft. Score = feet climbed + 25 per summit coin. */
(function(){
window.HA_GAMES=window.HA_GAMES||{};
const G=260,JV=92,JV2=84,HOLD=.2,FT=5,SUM=200,CLIFF=40,LEDGES=10;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,f)=>{const A=hex(a),B=hex(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*f).toString(16).padStart(2,'0')).join('')};
const rnd=(a,b)=>a+Math.random()*(b-a);
const hash=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const SKY=[[0,'#0b1033','#27306a'],[5,'#141a48','#4a3f7e'],[6.5,'#4f6bc4','#f6a58c'],[8,'#5fb2f0','#ffe0b0'],[12,'#3f9fee','#c4ecff'],[16.5,'#4d96e6','#ffe1a6'],[18.5,'#5a4fa8','#ff9a6b'],[20,'#1d2058','#7a4a86'],[21.5,'#0d1238','#2b2c66'],[24,'#0b1033','#27306a']];
const skyCols=h=>{h=((h%24)+24)%24;for(let i=0;i<SKY.length-1;i++){const a=SKY[i],b=SKY[i+1];if(h>=a[0]&&h<=b[0]){const f=(h-a[0])/(b[0]-a[0]);return [mix(a[1],b[1],f),mix(a[2],b[2],f)]}}return [SKY[0][1],SKY[0][2]]};
const nightOf=h=>h<5||h>21?1:h<7?1-(h-5)/2:h>19?(h-19)/2:0;
const circ=(c,x,y,r,col)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,7);c.fillStyle=col;c.fill()};
const ell=(c,x,y,rx,ry,col)=>{c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,7);c.fillStyle=col;c.fill()};
const poly=(c,pts,col)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=col;c.fill()};
const rr=(c,x,y,w,h,r)=>{r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
const ZONES=[
 {name:'Pine Forest',hour:7.2,grass:'#8fd18a',grassL:'#b9e8a8',rock:'#c9a27e',rockD:'#a9805f',deco:'pine',far:'#8fb7d8'},
 {name:'Wildflower Meadow',hour:11,grass:'#a8e07a',grassL:'#d0f2a6',rock:'#d6ad86',rockD:'#b58a68',deco:'flower',far:'#8cc1e6'},
 {name:'Rocky Ridge',hour:16,grass:'#d8c6a6',grassL:'#ecdcc0',rock:'#b39a8a',rockD:'#8f7a70',deco:'rock',far:'#a7a3cf'},
 {name:'Snowy Peak',hour:18.4,grass:'#f4f7ff',grassL:'#ffffff',rock:'#a9b4cf',rockD:'#8a94b5',deco:'snowpine',far:'#b49ad0'},
 {name:'Above the Clouds',hour:21.5,grass:'#bfe6c2',grassL:'#dff5dc',rock:'#e9b9b0',rockD:'#c9958f',deco:'isle',far:'#4b4c8a'}
];
const zoneOf=k=>ZONES[Math.min(4,k)];
const air=(v,dy)=>{const d=v*v+2*G*dy;return d<0?0:(v+Math.sqrt(d))/G};
const reach=(v,dy,k)=>k==='double'?v*(JV/G+air(JV2,dy+JV*JV/(2*G))):v*air(JV,dy);

/* ---------- drawing ---------- */
function sky(c,w,h,hour,t){
 const [a,b]=skyCols(hour),N=nightOf(hour),g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,w,h);
 const m=Math.min(w,h);
 if(N>0){c.fillStyle='#fff';for(let i=0;i<80;i++){c.globalAlpha=N*(.4+.6*Math.abs(Math.sin(t*1.3+i)));c.fillRect(hash(i)*w,hash(i+50)*h*.75,2,2)}c.globalAlpha=1}
 if(hour>5.5&&hour<20){const f=(hour-5.5)/14.5,sx=w*(.12+.76*f),sy=h*(.42-.3*Math.sin(f*Math.PI));circ(c,sx,sy,m*.11,'rgba(255,240,190,.3)');circ(c,sx,sy,m*.06,hour>17||hour<7.5?'#ffb36b':'#fff3b0')}
 if(N>.3){c.globalAlpha=N;circ(c,w*.78,h*.16,m*.045,'#f4f1d8');circ(c,w*.78+m*.02,h*.16-3,m*.04,mix(a,b,.3));c.globalAlpha=1}
 return {b,N};
}
function ranges(c,w,h,s,camX,camY,z,skyB,t){
 const lays=[[.08,.42,z.far],[.18,.56,mix(z.far,z.rockD,.45)],[.32,.7,mix(z.rock,z.grass,.35)]];
 lays.forEach(([p,base,col],li)=>{
  const off=camX*p*s,by=h*base-(camY*p*.5)*s,amp=h*(.32-li*.07);
  const hy=x=>{const u=(x+off)/(w*.9+200);return by-amp*(.55*(1-Math.abs(Math.sin(u*3.1+li*1.7)))+.3*(1-Math.abs(Math.sin(u*7.3+li)))+.15*(1-Math.abs(Math.sin(u*17+li*3))))};
  c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+8;x+=8)c.lineTo(x,hy(x));c.lineTo(w,h);c.closePath();
  c.fillStyle=mix(col,skyB,.45-li*.15);c.fill();
  if(li===0){c.save();c.clip();c.fillStyle=mix('#ffffff',skyB,.25);c.fillRect(0,0,w,by-amp*.62);c.restore()}
  if(li===2){for(let i=0;i<w/30;i++){const x=((i*53.7-off)%(w+40)+w+40)%(w+40)-20,y=hy(x)+6;poly(c,[[x-5,y],[x,y-14],[x+5,y]],mix(z.rockD,skyB,.2))}}
 });
 c.fillStyle='rgba(255,255,255,.85)';
 for(let i=0;i<4;i++){const x=((i*w*.37+t*(6+i*3)-camX*s*.15)%(w+200)+w+200)%(w+200)-100,y=h*(.12+i*.1)-camY*s*.05,r=Math.min(w,h)*.07;c.beginPath();c.arc(x-r*.5,y,r*.4,0,7);c.arc(x,y-r*.25,r*.55,0,7);c.arc(x+r*.5,y,r*.4,0,7);c.fill();c.fillRect(x-r*.5,y,r,r*.4)}
}
function ledge(c,x0,x1,y,h,s,z,float){
 const w=x1-x0,bot=float?y+Math.min(30*s,Math.max(9*s,w*.4)):h+20;
 const body=()=>{if(float){c.beginPath();c.moveTo(x0,y+s);c.bezierCurveTo(x0+w*.05,y+(bot-y)*.6,x0+w*.35,y+(bot-y)*.85,x0+w*.5,bot);c.bezierCurveTo(x0+w*.7,y+(bot-y)*.7,x1-w*.04,y+(bot-y)*.4,x1,y+s);c.closePath()}else rr(c,x0,y,w,bot-y,2.4*s)};
 body();c.fillStyle=z.rock;c.fill();
 c.save();body();c.clip();c.fillStyle=z.rockD;c.fillRect(x1-Math.min(w*.22,8*s),y,w,bot-y);c.fillStyle='rgba(255,255,255,.16)';for(let i=1;i<6;i++)c.fillRect(x0,y+i*5.5*s,w,Math.max(1,s*.5));c.restore();
 rr(c,x0-s*.6,y-s*.8,w+s*1.2,3.4*s,1.6*s);c.fillStyle=mix(z.grass,'#000000',.12);c.fill();
 rr(c,x0-s*.6,y-s*.8,w+s*1.2,2*s,1.4*s);c.fillStyle=z.grass;c.fill();
 rr(c,x0+s,y-s*.5,w*.45,s*.6,s*.3);c.fillStyle=z.grassL;c.fill();
}
function deco(c,k,x,y,s,z,t,col){
 if(k==='pine'||k==='snowpine'){const H=7*s;c.fillStyle='#7a5238';c.fillRect(x-s*.4,y-s*1.5,s*.8,s*1.5);for(let i=0;i<3;i++){const yy=y-s*1.2-i*H*.28,ww=s*(2.8-i*.7);poly(c,[[x-ww,yy],[x,yy-H*.42],[x+ww,yy]],i===2?'#5fb07c':'#4f9e70');if(k==='snowpine')poly(c,[[x-ww*.45,yy-H*.24],[x,yy-H*.42],[x+ww*.45,yy-H*.24]],'#ffffff')}}
 else if(k==='flower'){c.strokeStyle='#4f9e70';c.lineWidth=Math.max(1,s*.3);c.beginPath();c.moveTo(x,y);c.lineTo(x,y-s*1.8);c.stroke();for(let i=0;i<5;i++){const a=i*1.26+t*.5;circ(c,x+Math.cos(a)*s*.55,y-s*1.8+Math.sin(a)*s*.55,s*.42,col)}circ(c,x,y-s*1.8,s*.32,'#ffcf40')}
 else if(k==='rock'){ell(c,x,y-s*.7,s*1.6,s*1,z.rockD);ell(c,x-s*.4,y-s*1,s*.7,s*.4,mix(z.rock,'#ffffff',.3))}
 else if(k==='isle'){ell(c,x,y-s*.6,s*1.4,s*.9,'#8fd18a');circ(c,x-s*.5,y-s*1,s*.5,'#b9e8a8')}
}
function pip(c,x,y,s,ph,inAir,sq,rot,flip){
 c.save();c.translate(x,y);if(rot)c.rotate(rot);if(flip)c.scale(-1,1);c.scale(1+sq*.2,1-sq*.2);
 const r=3.1*s,lg=inAir?.5*s:Math.sin(ph*2)*s*.9,bob=inAir?0:-Math.abs(Math.sin(ph*2))*s*.35,by=-r-.5*s+bob;
 ell(c,-1.1*s+lg,-.35*s,.95*s,.55*s,'#6b4a5a');ell(c,1.1*s-lg,-.35*s,.95*s,.55*s,'#6b4a5a');
 rr(c,-r*1.35,by-r*.55,r*.75,r*1.05,r*.2);c.fillStyle='#ffc83d';c.fill();c.fillStyle='#e8a92a';c.fillRect(-r*1.35,by-r*.1,r*.75,r*.14);
 const wv=Math.sin(ph*3)*s*.6;poly(c,[[-r*.6,by+r*.3],[-r*1.8,by+r*.05+wv],[-r*1.7,by+r*.5+wv],[-r*.5,by+r*.65]],'#3cc4b4');
 circ(c,0,by,r,'#ffb08a');ell(c,r*.25,by+r*.3,r*.55,r*.45,'#ffd8c2');
 c.save();c.beginPath();c.arc(0,by,r,0,7);c.clip();c.fillStyle='#3cc4b4';c.fillRect(-r,by+r*.38,2*r,r*.26);c.restore();
 circ(c,r*.42,by-r*.18,r*.17,'#2a1636');circ(c,r*.47,by-r*.25,r*.06,'#fff');ell(c,r*.72,by+r*.12,r*.16,r*.1,'#ff8fab');
 const sw=Math.sin(ph*1.5)*.25;c.save();c.translate(0,by-r);c.rotate(sw);c.strokeStyle='#4fb36a';c.lineWidth=s*.45;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(s*.2,-s,s*.1,-s*1.6);c.stroke();
 c.save();c.translate(s*.1,-s*1.5);c.rotate(-.6);ell(c,s*.8,0,s*.9,s*.42,'#7fd67a');c.restore();c.save();c.translate(s*.1,-s*1.4);c.rotate(.5+Math.PI);ell(c,s*.65,0,s*.7,s*.36,'#6cc79c');c.restore();c.restore();
 const sa=inAir?-.5:Math.sin(ph*2)*.35;c.save();c.translate(r*.8,by+r*.3);c.rotate(sa);c.strokeStyle='#8a5a3c';c.lineWidth=s*.4;c.beginPath();c.moveTo(0,-r*.5);c.lineTo(r*.25,r*1.25);c.stroke();c.restore();
 c.restore();
}
function rock(c,x,y,s,z){ell(c,x,y-1.7*s,2.6*s,2*s,z.rockD);ell(c,x-.7*s,y-2.4*s,1.1*s,.7*s,'rgba(255,255,255,.35)')}
function log(c,x,y,s){rr(c,x-3.6*s,y-2.6*s,7.2*s,2.6*s,1.3*s);c.fillStyle='#9a6a44';c.fill();ell(c,x+3.3*s,y-1.3*s,.9*s,1.3*s,'#e8c39e');ell(c,x+3.3*s,y-1.3*s,.4*s,.6*s,'#c99a74');c.fillStyle='#7a5238';c.fillRect(x-2.6*s,y-2*s,4*s,.4*s);circ(c,x-1*s,y-2.8*s,.6*s,'#6cc79c')}
function boulder(c,x,y,s,rot){c.save();c.translate(x,y-2.6*s);c.rotate(rot);circ(c,0,0,2.6*s,'#8f7a70');circ(c,-.8*s,-.8*s,.9*s,'rgba(255,255,255,.25)');c.fillStyle='#6f5e56';c.fillRect(.4*s,.2*s,1.2*s,.5*s);c.fillRect(-1.6*s,.8*s,.8*s,.5*s);c.restore()}
function eagle(c,x,y,s,t){const f=Math.sin(t*9);ell(c,x,y,2.6*s,1.1*s,'#7a4a32');circ(c,x-2.2*s,y-.5*s,1*s,'#fff6e6');poly(c,[[x-3.1*s,y-.6*s],[x-4.1*s,y-.1*s],[x-3*s,y]],'#ffc83d');circ(c,x-2.4*s,y-.7*s,.22*s,'#2a1636');poly(c,[[x-1*s,y-.4*s],[x+1.5*s,y-.4*s],[x+.6*s,y-(.4+3*f)*s]],'#5e3826');poly(c,[[x+2*s,y],[x+3.6*s,y-.7*s],[x+3.6*s,y+.7*s]],'#fff6e6')}
function coin(c,x,y,s,t){const sx=Math.abs(Math.cos(t*3));ell(c,x,y,1.6*s*Math.max(.15,sx),1.6*s,'#e8a92a');ell(c,x,y,1.25*s*Math.max(.12,sx),1.25*s,'#ffcf40');if(sx>.4)poly(c,[[x-.8*s*sx,y+.6*s],[x-.1*s*sx,y-.7*s],[x+.8*s*sx,y+.6*s]],'#e8a92a')}
function flag(c,x,y,s,t){c.fillStyle='#6b4a5a';c.fillRect(x-.25*s,y-12*s,.5*s,12*s);const w=Math.sin(t*4)*.8*s;poly(c,[[x+.25*s,y-12*s],[x+5.5*s,y-10.8*s+w],[x+.25*s,y-9*s]],'#e8584a');ell(c,x-1.6*s,y-.8*s,1.4*s,.9*s,'#b8a89c');ell(c,x+1.4*s,y-.8*s,1.2*s,.8*s,'#a39388');ell(c,x,y-2*s,1*s,.7*s,'#c9bbb0')}

window.HA_GAMES.summit={start(box,api){
 const cv=document.createElement('canvas');cv.style.touchAction='none';box.appendChild(cv);const ctx=cv.getContext('2d');
 let W=1,H=1,dpr=1;
 function resize(){dpr=Math.min(2,window.devicePixelRatio||1);W=Math.max(1,box.clientWidth);H=Math.max(1,box.clientHeight);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 const ro=new ResizeObserver(resize);ro.observe(box);resize();
 const tone=(...a)=>{try{api.tone&&api.tone(...a)}catch(e){}};
 const sfx=n=>{try{api.sfx&&api.sfx(n)}catch(e){}};

 let mode='ready',t=0,k=0,coinsGot=0,feet=0,best=api.best||0,beat=false,deadT=0,done=false,fade=0,fadeTo=null,banner=0,bannerTxt='',bannerSub='',parts=[];
 // trail state
 let plats,obs,coins,P,camX,camY,lastTop,trailX0,VW=100,VH=100;
 // scramble state
 let SC=null;

 /* ----- trail ----- */
 const baseSpd=()=>Math.min(62,40+5*k);
 const spdAt=x=>baseSpd()+8*(1-Math.exp(-Math.max(0,x-trailX0)/2500));
 const zone=()=>zoneOf(k);
 function plat(x0,len,top,extra){const z=zone(),p={x0,x1:x0+len,top,z,float:Math.min(4,k)===4,deco:[],...extra};const n=Math.floor(len/12);for(let i=0;i<n;i++)p.deco.push({x:x0+4+Math.random()*(len-8),c:['#ff8fab','#c3a6ff','#fff6e6','#ffc83d'][i%4],big:Math.random()<.5});plats.push(p);return p}
 function startTrail(top){
  plats=[];obs=[];coins=[];trailX0=0;
  plat(-90,k?150:190,top);lastTop=top;
  P={x:0,y:top,vy:0,ground:plats[0],canAir:true,coy:0,buf:0,hold:false,holdT:0,ph:0,sq:0,rot:0};
  camX=-30;camY=top-60;gen();
 }
 function gen(){while(!plats[plats.length-1].cliff&&plats[plats.length-1].x1<P.x+260)next()}
 function next(){
  const a=plats[plats.length-1],x=a.x1,v=spdAt(x),early=x<140,target=SUM*(k+1)-CLIFF,alt=-a.top;
  if(alt>=target-9){const b=plat(x+rnd(5,9),70,-target,{cliff:true});return}
  let kind=(!early&&Math.random()<.2+.04*Math.min(4,k))?'double':'single';
  let dy=early?rnd(-4,0):rnd(-9,3.5);
  let gap;
  if(!early&&Math.random()<.25&&dy<-1.5&&dy>-8.5){gap=0;kind='step'}
  else{const R=reach(v,dy,kind)*.72;gap=kind==='double'?rnd(reach(v,dy,'single')*.75,R):rnd(5,Math.max(6,R));if(early)gap=Math.min(gap,10);gap=Math.max(5,gap)}
  const len=early?55:rnd(30,72-Math.min(20,k*4));
  const b=plat(x+gap,len,a.top+dy);
  if(gap>4&&Math.random()<.55){const n=kind==='single'?3:4,hh=kind==='single'?11:19;for(let i=1;i<=n;i++){const u=i/(n+1);coins.push({x:a.x1+gap*u,y:a.top+dy*u-hh*4*u*(1-u)-3})}}
  if(x<140)return;
  const lo=b.x0+15,hi=b.x1-18,dens=Math.min(.8,.5+.07*k);let cx=lo+rnd(0,6),placed=false;
  while(cx<hi){if(Math.random()<dens){const pool=['rock','log'];if(k>=1)pool.push('eagleLo','eagleHi');if(k>=2)pool.push('boulder','boulder');
    const kk=pool[Math.floor(Math.random()*pool.length)];obs.push({k:kk,x:cx,y:b.top,plat:b,vx:0,vy:0,rot:0,ph:Math.random()*6});placed=true;
    if(kk==='eagleHi')for(let i=-1;i<=1;i++)coins.push({x:cx+i*5,y:b.top-3.5})}
   cx+=Math.max(36,v*.95)+rnd(0,14)}
  if(!placed&&Math.random()<.4){const sx=rnd(lo,Math.max(lo,hi-15));for(let i=0;i<3;i++)coins.push({x:sx+i*5,y:b.top-3.5})}
 }
 function dust(x,y,n,col){for(let i=0;i<n;i++)parts.push({x,y,vx:rnd(-14,6),vy:rnd(-14,-3),l:.5,ml:.5,c:col||'#fff6e6',r:rnd(.5,1.1),w:'t'})}
 function land(p){P.ground=p;P.y=p.top;P.vy=0;P.canAir=true;P.sq=.6;lastTop=p.top;dust(P.x,P.y,5,p.z.grass);feet=Math.max(feet,Math.round(-p.top*FT))}
 function jump(){
  if(P.ground||P.coy>0){P.vy=-JV;P.ground=null;P.coy=0;P.holdT=0;P.canAir=true;P.buf=0;P.sq=-.5;dust(P.x,P.y,4);tone(440,.12,'triangle',.1,260)}
  else if(P.canAir){P.vy=-JV2;P.canAir=false;P.holdT=HOLD;P.buf=0;tone(620,.14,'triangle',.1,380);for(let i=0;i<6;i++)parts.push({x:P.x,y:P.y-1,vx:rnd(-12,12),vy:rnd(0,10),l:.4,ml:.4,c:'#ffffff',r:rnd(.6,1.2),w:'t'})}
 }
 function stepTrail(dt){
  const v=spdAt(P.x);P.x+=v*dt;P.ph+=dt*v/6;P.sq*=Math.pow(.002,dt);if(P.buf>0)P.buf-=dt;if(P.coy>0)P.coy-=dt;
  if(P.ground&&P.x>P.ground.x1+1.6){P.ground=null;P.coy=.09}
  if(P.buf>0&&(P.ground||P.coy>0))jump();
  if(!P.ground){let g=G;if(P.hold&&P.holdT<HOLD&&P.vy<0){g*=.42;P.holdT+=dt}const py=P.y;P.vy+=g*dt;P.y+=P.vy*dt;
   if(P.vy>=0)for(const p of plats)if(P.x>=p.x0-1.6&&P.x<=p.x1+1.6&&py<=p.top+.01&&P.y>=p.top){land(p);break}}
  for(const p of plats)if(p!==P.ground&&P.x+2>p.x0&&P.x<p.x0+.6&&P.y>p.top+.9&&(!p.float||P.y<p.top+12)){die('bonk');return}
  for(const b of obs){
   if(b.k==='boulder'){if(!b.vx&&b.x-P.x<75){b.vx=-16;sfx('roll')}if(b.vx){b.x+=b.vx*dt;b.rot+=b.vx*dt/2.6;if(b.x<b.plat.x0-1||b.vy){b.vy+=G*dt;b.y+=b.vy*dt}}}
   b.ey=b.k==='eagleLo'?b.y-5+Math.sin(t*3+b.ph)*.6:b.k==='eagleHi'?b.y-12.5+Math.sin(t*3+b.ph)*.6:0;
   let x0,x1,y0,y1;
   if(b.k==='rock'){x0=b.x-2.2;x1=b.x+2.2;y0=b.y-3.4;y1=b.y}else if(b.k==='log'){x0=b.x-3.4;x1=b.x+3.6;y0=b.y-2.4;y1=b.y}else if(b.k==='boulder'){x0=b.x-2.2;x1=b.x+2.2;y0=b.y-4.8;y1=b.y}else{x0=b.x-2.4;x1=b.x+2.4;y0=b.ey-1.1;y1=b.ey+1.1}
   if(P.x+1.9>x0&&P.x-1.9<x1&&P.y-.4>y0&&P.y-6.1<y1){die('hit');return}
  }
  for(const cn of coins)if(!cn.got&&Math.abs(cn.x-P.x)<3.4&&Math.abs(cn.y-(P.y-3.2))<4.2){cn.got=1;getCoin(cn.x,cn.y)}
  if(P.y>lastTop+55){die('fall');return}
  if(P.ground&&P.ground.cliff&&P.x>P.ground.x1-6){P.x=P.ground.x1-6;goScramble()}
  gen();plats=plats.filter(p=>p.x1>P.x-160);obs=obs.filter(b=>b.x>P.x-80&&b.y<lastTop+80);coins=coins.filter(c=>c.x>P.x-60);
  const tx=P.x-VW*.3,ty=(P.ground?P.ground.top:lastTop)-VH*.6;camX=tx;camY+=(ty-camY)*Math.min(1,dt*3);if(P.y-12<camY)camY=P.y-12;
 }
 function getCoin(x,y){coinsGot++;tone(1180,.08,'triangle',.08);tone(1560,.1,'triangle',.07,0,.05);for(let i=0;i<5;i++)parts.push({x,y,vx:rnd(-15,15),vy:rnd(-15,5),l:.45,ml:.45,c:'#ffcf40',r:rnd(.5,1),w:mode==='scramble'?'s':'t'})}

 /* ----- scramble ----- */
 function goScramble(){if(fadeTo)return;fadeTo='scramble';P.ground&&(P.ph=0)}
 function startScramble(){
  const L=[];let prev=0;
  for(let i=1;i<=LEDGES;i++){const side=Math.random()<.5?-1:1;L.push({side,decoy:k>=1&&i>1&&Math.random()<Math.min(.5,.2+.1*k),coin:Math.random()<.3});prev=side}
  SC={i:0,L,t:0,limit:Math.max(.8,1.9-.22*k),grace:1.4,hop:null,fall:null,flip:false,cam:0,cracking:null};
  banner=1.6;bannerTxt='Cliff scramble!';bannerSub='Tap the side with the next ledge';tone(523,.12,'square',.06);tone(784,.16,'square',.06,0,.1);
 }
 const ledgeX=(i,side)=>i===0||i>LEDGES?0:side*13;
 const ledgeY=i=>-i*14;
 function scPress(side){
  if(!SC||SC.hop||SC.fall)return;
  const nx=SC.i+1;
  if(nx>LEDGES){return}
  const l=SC.L[nx-1];SC.flip=side<0;
  let ok=l.side===side,decoy=!ok&&l.decoy;
  SC.hop={from:SC.i,to:nx,side,ok,decoy,t:0};tone(ok||decoy?520:300,.12,'triangle',.1,ok?300:-100);
 }
 function stepScramble(dt){
  const s=SC;
  if(s.grace>0){s.grace-=dt}
  if(s.hop){s.hop.t+=dt/.3;if(s.hop.t>=1){const h=s.hop;s.hop=null;
    if(h.ok){s.i=h.to;s.t=0;feet=Math.max(feet,SUM*(k+1)*FT-CLIFF*FT+20*Math.min(s.i,LEDGES));dust2(ledgeX(s.i,h.side),ledgeY(s.i));
     const l=s.L[s.i-1];if(l&&l.coin&&!l.got){l.got=1;getCoin(ledgeX(s.i,h.side),ledgeY(s.i)-4)}
     if(s.i===LEDGES){s.hop={from:s.i,to:LEDGES+1,side:0,ok:true,t:0,summit:true}}}
    else if(h.decoy){s.i=-1;s.cracking={x:ledgeX(h.to,h.side),y:ledgeY(h.to),t:0};s.fall={x:ledgeX(h.to,h.side),y:ledgeY(h.to),vy:0,delay:.35}}
    else{s.fall={x:ledgeX(h.to,h.side)+h.side*3,y:ledgeY(h.to)+2,vy:10,delay:0};tone(500,.5,'triangle',.1,-350)}
    if(h.summit){summit()}
   }}
  else if(!s.fall&&s.i>0&&s.i<=LEDGES&&s.grace<=0){s.t+=dt;if(s.t>=s.limit){s.cracking={x:ledgeX(s.i,s.L[s.i-1].side),y:ledgeY(s.i),t:0};s.fall={x:s.cracking.x,y:s.cracking.y,vy:0,delay:.05};s.brokeI=s.i;tone(160,.3,'sawtooth',.1,-60)}}
  if(s.cracking)s.cracking.t+=dt;
  if(s.fall){const f=s.fall;if(f.delay>0){f.delay-=dt;if(f.delay<=0)sfx('hit')}else{f.vy+=G*.8*dt;f.y+=f.vy*dt;if(f.y>ledgeY(Math.max(0,s.i))+70&&mode==='scramble'){die('fall')}}}
  const py=s.hop?ledgeY(s.hop.from)+(ledgeY(s.hop.to)-ledgeY(s.hop.from))*Math.min(1,s.hop.t):s.fall?s.fall.y:ledgeY(Math.max(0,s.i));
  const tgt=py-VH*.66;s.cam+=(tgt-s.cam)*Math.min(1,dt*5);
 }
 function dust2(x,y){for(let i=0;i<5;i++)parts.push({x,y,vx:rnd(-10,10),vy:rnd(-12,-3),l:.45,ml:.45,c:'#fff6e6',r:rnd(.5,1),w:'s'})}
 function summit(){
  k++;feet=Math.max(feet,SUM*k*FT);sfx('strike');
  banner=2.4;bannerTxt='Summit! '+(k*1000).toLocaleString()+' ft';bannerSub='Next up: '+zoneOf(k).name;
  for(let i=0;i<40;i++)parts.push({x:rnd(-6,6),y:ledgeY(LEDGES+1)-10,vx:rnd(-30,30),vy:rnd(-40,-5),l:1.6,ml:1.6,c:['#ff8fab','#ffcf40','#3cc4b4','#c3a6ff','#e8584a'][i%5],r:rnd(.6,1.2),w:'s'});
  SC.done=1.9;
 }

 /* ----- flow ----- */
 function die(why){if(mode==='dead')return;mode='dead';deadT=0;if(P&&!SC){P.vy=-55}sfx(why==='hit'||why==='bonk'?'hit':'end');if(why!=='fall')tone(220,.4,'triangle',.1,-120)}
 function score(){return feet+coinsGot*25}
 function press(e){
  if(mode==='ready'){mode='trail';sfx('go');return}
  if(mode==='trail'&&!fadeTo){P.hold=true;P.buf=.13;if(P.ground||P.coy>0||P.canAir)jump();return}
  if(mode==='scramble'&&!fadeTo&&e)scPress(e)
 }
 const pd=e=>{e.preventDefault();if(mode==='scramble'){const r=cv.getBoundingClientRect();press(e.clientX<r.left+r.width/2?-1:1)}else press()};
 const pu=()=>{if(P)P.hold=false};
 cv.addEventListener('pointerdown',pd);addEventListener('pointerup',pu);addEventListener('pointercancel',pu);
 const kd=e=>{if(e.repeat)return;const key=e.key;
  if(mode==='scramble'){if(key==='ArrowLeft'||key==='a'||key==='A'){e.preventDefault();press(-1)}else if(key==='ArrowRight'||key==='d'||key==='D'){e.preventDefault();press(1)}return}
  if(key===' '||key==='ArrowUp'||key==='w'||key==='W'){e.preventDefault();press()}};
 const ku=e=>{if(e.key===' '||e.key==='ArrowUp'||e.key==='w'||e.key==='W')pu()};
 addEventListener('keydown',kd);addEventListener('keyup',ku);

 startTrail(0);

 function step(dt){
  t+=dt;banner=Math.max(0,banner-dt);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=40*dt;p.l-=dt}parts=parts.filter(p=>p.l>0);
  if(!beat&&best>0&&score()>best&&mode!=='dead'){beat=true;sfx('power');banner=Math.max(banner,1.6);bannerTxt='New best!';bannerSub=''}
  if(fadeTo){fade+=dt/.35;if(fade>=1&&fadeTo!=='in'){
    if(fadeTo==='scramble'){mode='scramble';parts=[];startScramble()}
    else if(fadeTo==='trail'){mode='trail';SC=null;parts=[];startTrail(-SUM*k);banner=2;bannerTxt=zoneOf(k).name;bannerSub=(k*1000).toLocaleString()+' ft'}
    fadeTo='in';fade=1}
   if(fadeTo==='in'){fade-=dt/.35*2;if(fade<=0){fade=0;fadeTo=null}}}
  if(mode==='ready'){P.ph+=dt*2;return}
  if(mode==='trail'){if(fadeTo!=='scramble')stepTrail(dt);else P.ph+=dt*3;return}
  if(mode==='scramble'){stepScramble(dt);if(SC&&SC.done!=null){SC.done-=dt;if(SC.done<=0&&!fadeTo)fadeTo='trail'}return}
  if(mode==='dead'){deadT+=dt;
   if(SC){if(SC.fall){SC.fall.vy+=G*.8*dt;SC.fall.y+=SC.fall.vy*dt}}else{P.vy+=G*dt;P.y+=P.vy*dt;P.x+=8*dt;P.rot+=6*dt}
   if(deadT>1.4&&!done){done=true;api.finish(score(),`Climbed ${feet.toLocaleString()} ft · ${k} summit${k===1?'':'s'} · ${coinsGot} coin${coinsGot===1?'':'s'}`)}}
 }

 /* ----- render ----- */
 function hourNow(){const zi=Math.min(4,feet/1000),i=Math.floor(zi),f=zi-i;return i>=4?ZONES[4].hour:ZONES[i].hour+(ZONES[Math.min(4,i+1)].hour-ZONES[i].hour)*f}
 function drawTrail(c,w,h){
  const s=Math.min(h/92,w/74);VW=w/s;VH=h/s;const X=x=>(x-camX)*s,Y=y=>(y-camY)*s,z=zone();
  const sk=sky(c,w,h,hourNow(),t);ranges(c,w,h,s,camX,camY,z,sk.b,t);
  if(Math.min(4,k)===4){for(let i=0;i<6;i++){const x=((i*97-camX*s*.3)%(w+120)+w+120)%(w+120)-60,y=h*(.3+hash(i)*.4);ell(c,x,y,22,7,'rgba(255,255,255,.35)')}}
  for(const p of plats){if(X(p.x1)<-40||X(p.x0)>w+40)continue;
   const tall=p.z.deco==='pine'||p.z.deco==='snowpine';
   for(const d of p.deco)if(!d.big||tall)deco(c,p.z.deco,X(d.x),Y(p.top)+s*.2,s*(tall?1.2:1),p.z,t,d.c);
   ledge(c,X(p.x0),X(p.x1),Y(p.top),h,s,p.z,p.float&&!p.cliff);
   for(const d of p.deco)if(d.big&&!tall)deco(c,p.z.deco,X(d.x),Y(p.top),s*.8,p.z,t,d.c);
   if(p.cliff){const cx=X(p.x1-3),cw=60*s,top=Math.min(0,Y(p.top-120));rr(c,cx,top,cw,h+20-top,3*s);c.fillStyle=p.z.rock;c.fill();c.fillStyle=p.z.rockD;c.fillRect(cx+cw*.75,top,cw*.25,h-top);
    c.fillStyle='rgba(255,255,255,.15)';for(let i=1;i<14;i++)c.fillRect(cx,Y(p.top)-i*7*s,cw,s*.5);
    for(let i=1;i<6;i++){const ly=Y(p.top-i*14),lx=cx+(i%2?cw*.15:cw*.55);rr(c,lx,ly-s*.8,cw*.3,2.4*s,s);c.fillStyle=p.z.grass;c.fill()}
    c.fillStyle='#fff';c.font=`800 ${Math.max(12,s*2.6)}px Nunito,sans-serif`;c.textAlign='center';c.textBaseline='middle';
    if(X(p.x1)<w*1.1){c.globalAlpha=.9;rr(c,X(p.x1-26)-s*9,Y(p.top-16)-s*2.4,s*18,s*4.8,s*2.4);c.fillStyle='rgba(42,22,54,.75)';c.fill();c.fillStyle='#fff';c.fillText('200 ft to go!',X(p.x1-26),Y(p.top-16));c.globalAlpha=1}}
  }
  for(const cn of coins)if(!cn.got)coin(c,X(cn.x),Y(cn.y),s,t+cn.x);
  for(const b of obs){const x=X(b.x);if(x<-30||x>w+30)continue;if(b.k==='rock')rock(c,x,Y(b.y),s,b.plat.z);else if(b.k==='log')log(c,x,Y(b.y),s);else if(b.k==='boulder')boulder(c,x,Y(b.y),s,b.rot);else eagle(c,x,Y(b.ey||b.y-5),s,t+b.ph)}
  pip(c,X(P.x),Y(P.y),s,P.ph,!P.ground,P.sq,mode==='dead'?P.rot:0);
  for(const p of parts)if(p.w==='t'){c.globalAlpha=Math.max(0,p.l/p.ml);circ(c,X(p.x),Y(p.y),p.r*s,p.c)}c.globalAlpha=1;
  if(sk.N>0){c.fillStyle=`rgba(27,33,80,${sk.N*.28})`;c.fillRect(0,0,w,h)}
 }
 function drawScramble(c,w,h){
  const S=SC,s=Math.min(h/92,w/56);VW=w/s;VH=h/s;if(!S.snap){S.snap=1;S.cam=-VH*.66}const cx=w/2,X=x=>cx+x*s,Y=y=>(y-S.cam)*s,z=zone();
  const sk=sky(c,w,h,hourNow(),t);ranges(c,w,h,s,0,S.cam*.5-60,z,sk.b,t);
  const fw=Math.min(w*.9,46*s);rr(c,cx-fw/2,Y(ledgeY(LEDGES+1))+2*s,fw,h*3,3*s);c.fillStyle=mix(z.rock,'#ffffff',.08);c.fill();
  c.save();c.clip();c.fillStyle=z.rockD;c.fillRect(cx+fw*.3,0,fw,h);c.fillStyle='rgba(255,255,255,.13)';for(let i=-2;i<30;i++){const yy=Y(-i*7);if(yy>-10&&yy<h+10)c.fillRect(cx-fw/2,yy,fw,Math.max(1,s*.5))}
  c.fillStyle='rgba(0,0,0,.06)';for(let i=0;i<6;i++)c.fillRect(cx-fw/2+fw*(i+.5)/6,0,Math.max(1,s*.4),h);c.restore();
  // summit plateau
  const ty=Y(ledgeY(LEDGES+1));ledge(c,cx-24*s,cx+24*s,ty,h,s,z,true);flag(c,cx+8*s,ty,s,t);
  // ledges
  ledge(c,cx-14*s,cx+14*s,Y(0),h,s,z,true);
  S.L.forEach((l,j)=>{const i=j+1,y=Y(ledgeY(i));if(y<-30||y>h+60)return;
   const broke=S.brokeI===i;
   if(!broke){const x=X(ledgeX(i,l.side)),sh=(S.i===i&&!S.hop&&S.grace<=0&&S.t>S.limit*.55)?Math.sin(t*60)*s*.4:0;ledge(c,x-8*s+sh,x+8*s+sh,y,h,s,z,true);
    if(S.i===i&&!S.hop&&S.grace<=0){const f=Math.min(1,S.t/S.limit);c.strokeStyle='rgba(60,30,40,.55)';c.lineWidth=Math.max(1,s*.35);c.beginPath();for(let q=0;q<Math.floor(f*5);q++){c.moveTo(x-5*s+q*2.5*s,y+s*.5);c.lineTo(x-4*s+q*2.5*s,y+3*s);c.lineTo(x-5.2*s+q*2.5*s,y+5*s)}c.stroke()}
    if(l.coin&&!l.got)coin(c,x,y-4*s,s,t+i)}
   if(l.decoy&&!(S.cracking&&S.cracking.y===ledgeY(i)&&S.cracking.x===ledgeX(i,-l.side))){const x=X(ledgeX(i,-l.side));ledge(c,x-7*s,x+7*s,y,h,s,{...z,rock:mix(z.rock,'#5a4a50',.35),rockD:mix(z.rockD,'#3a2a30',.35),grass:mix(z.grass,'#8a7a70',.55),grassL:mix(z.grassL,'#8a7a70',.5)},true);
    c.strokeStyle='rgba(40,20,30,.7)';c.lineWidth=Math.max(1.2,s*.45);c.beginPath();c.moveTo(x-3*s,y-s*.5);c.lineTo(x-1*s,y+3*s);c.lineTo(x+1.5*s,y+1*s);c.lineTo(x+3*s,y+5*s);c.stroke()}
  });
  if(S.cracking){const k2=S.cracking,f=Math.min(1,k2.t/1.2);for(let q=0;q<6;q++){const ox=(q-2.5)*2.4*s,oy=f*f*60*s*(1+q*.15);c.globalAlpha=1-f;rr(c,X(k2.x)+ox-1.2*s,Y(k2.y)+oy,2.4*s,2.4*s,.5*s);c.fillStyle=z.rockD;c.fill()}c.globalAlpha=1}
  // hiker
  let hx,hy,air=false;
  if(S.hop){const h2=S.hop,f=Math.min(1,h2.t),x0=ledgeX(h2.from,h2.from?S.L[h2.from-1].side:0),x1=h2.summit?4:h2.ok||h2.decoy?ledgeX(h2.to,h2.side):ledgeX(h2.to,h2.side)+h2.side*3;hx=x0+(x1-x0)*f;hy=ledgeY(h2.from)+(ledgeY(h2.to)-ledgeY(h2.from))*f-Math.sin(f*Math.PI)*6;air=true}
  else if(S.fall){hx=S.fall.x;hy=S.fall.y;air=true}
  else{hx=S.i>LEDGES?4:ledgeX(S.i,S.i?S.L[S.i-1].side:0);hy=ledgeY(Math.min(S.i,LEDGES+1))}
  if(S.done!=null&&!S.hop){hx=4;hy=ledgeY(LEDGES+1)}
  pip(c,X(hx),Y(hy),s,t*4,air,0,S.fall&&S.fall.delay<=0?t*5:0,S.flip);
  for(const p of parts)if(p.w==='s'){c.globalAlpha=Math.max(0,p.l/p.ml);circ(c,X(p.x),Y(p.y),p.r*s,p.c)}c.globalAlpha=1;
  if(sk.N>0){c.fillStyle=`rgba(27,33,80,${sk.N*.25})`;c.fillRect(0,0,w,h)}
  // side tap hints
  if(!S.hop&&!S.fall&&S.i<LEDGES&&S.i>=0&&S.done==null){const a=.18+.1*Math.sin(t*6);c.fillStyle=`rgba(255,255,255,${a})`;const sz=Math.max(26,s*5);
   for(const sd of [-1,1]){const ax=sd<0?sz*.9:w-sz*.9,ay=h*.82;c.beginPath();c.moveTo(ax-sd*sz*.35,ay-sz*.45);c.lineTo(ax+sd*sz*.35,ay);c.lineTo(ax-sd*sz*.35,ay+sz*.45);c.closePath();c.fill()}}
 }
 function hud(c,w,h){
  const fs=Math.max(14,Math.min(22,w*.045));c.font=`800 ${fs}px Nunito,sans-serif`;c.textBaseline='middle';
  const pill=(x,y,txt,al)=>{const tw=c.measureText(txt).width+fs*1.2;const px=al==='r'?x-tw:x;rr(c,px,y,tw,fs*1.8,fs*.9);c.fillStyle='rgba(255,255,255,.92)';c.fill();c.fillStyle='#22183a';c.textAlign='center';c.fillText(txt,px+tw/2,y+fs*.92);return tw};
  pill(fs*.7,fs*.7,score().toLocaleString()+' pts');
  c.font=`800 ${fs*.8}px Nunito,sans-serif`;const sub=feet.toLocaleString()+' ft'+(coinsGot?'      '+coinsGot:'');const sw=pill(fs*.7,fs*2.8,sub);
  if(coinsGot){const cx=fs*.7+sw-fs*.6-c.measureText(String(coinsGot)).width-fs*.75;coin(c,cx,fs*2.8+fs*.9*.8+fs*.1,fs*.32,0)}
  c.font=`800 ${fs}px Nunito,sans-serif`;
  pill(w-fs*.7,fs*.7,'Best '+Math.max(best,0).toLocaleString(),'r');
  if(mode==='scramble'&&SC&&SC.done==null){const left=Math.max(0,LEDGES-SC.i);c.font=`800 ${fs*.85}px Nunito,sans-serif`;pill(w-fs*.7,fs*2.8,left?left*20+' ft to go':'Summit!','r')}
  if(banner>0&&bannerTxt){c.globalAlpha=Math.min(1,banner*2);c.textAlign='center';c.font=`800 ${fs*1.8}px "Baloo 2",Nunito,sans-serif`;c.lineJoin='round';c.lineWidth=6;c.strokeStyle='#2a1636';c.fillStyle='#fff';c.strokeText(bannerTxt,w/2,h*.28);c.fillText(bannerTxt,w/2,h*.28);
   if(bannerSub){c.font=`800 ${fs}px Nunito,sans-serif`;c.lineWidth=4;c.strokeText(bannerSub,w/2,h*.28+fs*1.8);c.fillText(bannerSub,w/2,h*.28+fs*1.8)}c.globalAlpha=1}
  if(mode==='ready'){c.fillStyle='rgba(42,22,54,.6)';rr(c,w*.06,h*.56,w*.88,h*.3,fs);c.fill();c.fillStyle='#fff';c.textAlign='center';
   c.font=`800 ${fs*1.6}px "Baloo 2",Nunito,sans-serif`;c.fillText('Tap to start hiking',w/2,h*.62);
   c.font=`700 ${fs*.85}px Nunito,sans-serif`;const lines=['Tap to jump. Tap again in mid-air to double jump.','Near each summit, tap the side of the next ledge.','A new mountain every 1,000 feet.'];lines.forEach((l,i)=>c.fillText(l,w/2,h*.69+i*fs*1.35))}
 }
 let last=performance.now(),raf=0;
 function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;step(dt);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(mode==='scramble'||(mode==='dead'&&SC))drawScramble(ctx,W,H);else drawTrail(ctx,W,H);
  hud(ctx,W,H);
  if(fade>0){ctx.fillStyle=`rgba(255,248,236,${Math.min(1,fade)})`;ctx.fillRect(0,0,W,H)}
  raf=requestAnimationFrame(frame)}
 raf=requestAnimationFrame(frame);
 return {stop(){cancelAnimationFrame(raf);ro.disconnect();removeEventListener('pointerup',pu);removeEventListener('pointercancel',pu);removeEventListener('keydown',kd);removeEventListener('keyup',ku);cv.remove()}};
}};
})();
