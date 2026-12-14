/* Heights Arcade: Balloon Pop. Tap balloons as they float up. Four modes, each with its own leaderboard:
   pop30 (30 seconds), popblue (only the blues, 3 hearts), popx (Extreme Balloons, 30 seconds of chaos), popendless (until 10 get away), popmillion (lifetime total toward 1,000,000). */
(function(){
window.HA_GAMES=window.HA_GAMES||{};
const COL={
 blue:['#4fa8ec','#a9dcff'],pink:['#ff7eb0','#ffc6db'],yellow:['#ffcf3f','#fff0a8'],green:['#5fcf8f','#b6f0cb'],
 purple:['#9d7ff0','#d6c8ff'],orange:['#ff9654','#ffd0ad'],teal:['#3fc9c0','#b0f2ec'],
 gold:['#e9a400','#fff3a0'],bomb:['#3d3552','#7a6f99'],split:['#ff7eb0','#ffffff']
};
const FUN=['pink','yellow','green','purple','orange','blue'];
const MODES={
 pop30:{hint:'Pop as many as you can!',time:30},
 popblue:{hint:'Only pop the BLUE ones!',hearts:3},
 popx:{hint:'Extreme! Dodge the bombs!',time:30,extreme:true},
 popendless:{hint:'Don\'t let 10 get away',misses:10}
};
const lerp=(a,b,f)=>a+(b-a)*Math.max(0,Math.min(1,f));
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];

function start(box,api,id){
 const M=MODES[id];
 const cv=document.createElement('canvas');cv.style.cssText='display:block;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent';
 box.appendChild(cv);const ctx=cv.getContext('2d');
 let W=1,H=1,R=30,dpr=1,bg=null;
 let doneBtn=null;
 if(M.misses){doneBtn=document.createElement('button');doneBtn.textContent='I\'m done';doneBtn.style.cssText='position:absolute;right:12px;bottom:14px;z-index:3;font:800 15px Nunito,sans-serif;padding:9px 16px;border-radius:999px;border:0;background:rgba(255,255,255,.9);color:#2a1636;box-shadow:0 3px 0 rgba(42,22,54,.18);user-select:none;-webkit-user-select:none;display:none';
  doneBtn.onclick=()=>{if(state==='play')endGame('You stopped while you were ahead')};box.appendChild(doneBtn)}

 function resize(){
  W=box.clientWidth||360;H=box.clientHeight||600;dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);R=Math.max(24,Math.min(44,Math.min(W,H)*0.075));
  bg=paintBg();
 }
 function paintBg(){
  const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const g=c.getContext('2d');g.scale(dpr,dpr);
  const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#86c6f0');gr.addColorStop(.55,'#ffd9b0');gr.addColorStop(1,'#ffb38f');g.fillStyle=gr;g.fillRect(0,0,W,H);
  const sx=W*.78,sy=H*.7;const sg=g.createRadialGradient(sx,sy,0,sx,sy,Math.min(W,H)*.45);sg.addColorStop(0,'rgba(255,244,200,.95)');sg.addColorStop(.18,'rgba(255,226,150,.7)');sg.addColorStop(1,'rgba(255,200,150,0)');
  g.fillStyle=sg;g.fillRect(0,0,W,H);g.beginPath();g.arc(sx,sy,Math.min(W,H)*.06,0,7);g.fillStyle='#fff3c4';g.fill();
  // far floating islands
  const isl=(x,y,r,col)=>{g.fillStyle='#e8a99a';g.beginPath();g.moveTo(x-r,y);g.quadraticCurveTo(x-r*.4,y+r*.9,x,y+r*1.1);g.quadraticCurveTo(x+r*.4,y+r*.9,x+r,y);g.fill();
   g.beginPath();g.ellipse(x,y,r,r*.3,0,0,7);g.fillStyle=col;g.fill();g.beginPath();g.arc(x-r*.3,y-r*.35,r*.25,0,7);g.fillStyle='#78c9a0';g.fill()};
  g.globalAlpha=.55;isl(W*.18,H*.82,Math.min(W,H)*.09,'#a8e0a4');isl(W*.62,H*.9,Math.min(W,H)*.06,'#a8e0a4');isl(W*.92,H*.55,Math.min(W,H)*.04,'#a8e0a4');g.globalAlpha=1;
  return c;
 }
 const ro=new ResizeObserver(resize);ro.observe(box);resize();
 const clouds=[...Array(5)].map((_,i)=>({x:Math.random(),y:.08+i*.16,s:rnd(.7,1.3),v:rnd(.006,.016)}));
 function cloud(x,y,s){ctx.fillStyle='rgba(255,255,255,.75)';for(const [dx,dy,r] of [[-.45,0,.38],[0,-.2,.5],[.45,0,.36]]){ctx.beginPath();ctx.arc(x+dx*s,y+dy*s,r*s,0,7);ctx.fill()}ctx.fillRect(x-.45*s,y,.9*s,.38*s)}

 // ---------- state ----------
 let balloons=[],parts=[],texts=[];
 let state='count',t0=performance.now(),last=t0,lastCount=4,elapsed=0,spawnT=0,score=0,pops=0,wrong=0,shake=0,flash=null;
 let hearts=M.hearts||0,missed=0,timeLeft=M.time||0,wind=0,windT=4,windTarget=0,endMsg='',endAt=0,finished=false,hurt=0;

 function spawn(){
  const e=elapsed;let col,kind='n',r=R,vy,zig=rnd(.4,1.1),amp=R*rnd(.4,1);
  if(id==='pop30'){col=pick(FUN);vy=H/lerp(3.3,2.1,e/30)*rnd(.85,1.2);r*=rnd(.85,1.1)}
  else if(id==='popblue'){const p=Math.random();col=p<.42?'blue':(e>25&&p<.6?'teal':(e>45&&p<.7?'purple':pick(['pink','yellow','green','orange','purple'])));vy=H/Math.max(2.4,5.4-e*.05)}
  else if(id==='popx'){const p=Math.random();
   if(p<.11){kind='bomb';col='bomb'}else if(p<.17){kind='gold';col='gold';r*=.7}else if(p<.28){kind='split';col='split';r*=1.1}else{col=pick(FUN);r*=rnd(.6,1.05)}
   vy=H/lerp(2.9,2,e/30)*rnd(.8,1.35)*(kind==='gold'?1.35:1);zig=rnd(1.2,2.6);amp=R*rnd(1,2.4)}
  else{col=pick(FUN);vy=H/Math.max(2.8,6-e*.025)}
  balloons.push({x:rnd(r+6,W-r-6),y:H+r*1.3,r,col,kind,vy,zig,amp,ph:rnd(0,7),vx:0,t:0,tilt:0});
 }
 function interval(){const e=elapsed;
  if(id==='pop30')return lerp(.17,.09,e/30);
  if(id==='popblue')return Math.max(.3,.78-e*.01);
  if(id==='popx')return lerp(.2,.12,e/30);
  return Math.max(.33,.9-e*.006)}

 // ---------- popping ----------
 function burst(b,cols,n){for(let i=0;i<n;i++){const a=rnd(0,7),s=rnd(120,340);parts.push({x:b.x,y:b.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,life:rnd(.35,.6),t:0,c:pick(cols),w:rnd(4,9),rot:rnd(0,7),vr:rnd(-12,12)})}
  parts.push({ring:1,x:b.x,y:b.y,r:b.r,t:0,life:.3,c:cols[1]||'#fff'})}
 function say(x,y,txt,c){texts.push({x,y,txt,c,t:0,life:.8})}
 function popSound(hi){api.tone(rnd(520,760)*(hi||1),.07,'triangle',.18,-380);api.sfx('hit')}
 function pop(b){
  balloons.splice(balloons.indexOf(b),1);
  const C=COL[b.col];
  if(id==='popblue'){
   if(b.col==='blue'){score++;pops++;popSound();burst(b,C,10);say(b.x,b.y,'+1','#2a6fb0')}
   else{wrong++;burst(b,['#b9b3c9','#e7e3ef'],8);api.tone(170,.28,'sawtooth',.12,-70);loseHeart(b.x,b.y,'Not blue!')}
   return}
  if(b.kind==='bomb'){score=Math.max(0,score-5);burst(b,['#3d3552','#ff9e5e','#ffd24d'],18);api.sfx('boom');shake=.4;flash='rgba(255,120,80,';hurt=.35;say(b.x,b.y,'-5','#d6453d');return}
  pops++;
  if(b.kind==='gold'){score+=5;burst(b,C,16);api.sfx('power');say(b.x,b.y,'+5','#b07a00');return}
  score++;popSound(b.kind==='mini'?1.4:1);burst(b,C,10);say(b.x,b.y,'+1','#2a1636');
  if(b.kind==='split'){for(let i=0;i<3;i++){const a=-Math.PI/2+(i-1)*.9;balloons.push({x:b.x,y:b.y,r:R*.55,col:pick(FUN),kind:'mini',vy:H/2.2,zig:2,amp:R,ph:rnd(0,7),vx:Math.cos(a)*260,t:0,tilt:0})}}
 }
 function loseHeart(x,y,msg){hearts--;hurt=.35;shake=.2;flash='rgba(255,90,90,';say(x,y,msg,'#d6453d');if(hearts<=0)endGame(wrong?'Watch out for those sneaky colors':'Too many blues got away')}
 function escaped(b){
  if(id==='popblue'&&b.col==='blue'){api.tone(300,.2,'sine',.12,-150);loseHeart(Math.max(40,Math.min(W-40,b.x)),40,'Missed a blue!')}
  else if(id==='popendless'){missed++;api.tone(300,.18,'sine',.1,-140);hurt=.25;if(missed>=M.misses)endGame('10 balloons got away')}
 }
 function endGame(msg){if(state!=='play')return;state='end';endMsg=msg;endAt=performance.now()+1500;if(doneBtn)doneBtn.style.display='none'}

 // ---------- input ----------
 function hit(px,py){
  for(let i=balloons.length-1;i>=0;i--){const b=balloons[i],dx=(px-b.x)/(b.r+10),dy=(py-b.y)/(b.r*1.18+10);if(dx*dx+dy*dy<=1)return b}
  return null}
 function down(e){e.preventDefault();if(state!=='play')return;const r=cv.getBoundingClientRect();const b=hit(e.clientX-r.left,e.clientY-r.top);if(b)pop(b)}
 cv.addEventListener('pointerdown',down);
 const stopEv=e=>e.preventDefault();
 for(const ev of ['contextmenu','selectstart','dblclick'])cv.addEventListener(ev,stopEv);

 // ---------- draw ----------
 function balloon(b){
  const {x,y,r}=b,ry=r*1.18,C=COL[b.col];
  ctx.save();ctx.translate(x,y);ctx.rotate(b.tilt);
  ctx.strokeStyle='rgba(80,60,100,.5)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,ry+4);
  const sw=Math.sin(b.t*3+b.ph)*r*.25;ctx.bezierCurveTo(sw,ry+r*.6,-sw,ry+r*1.1,sw*.6,ry+r*1.7);ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,ry-2);ctx.lineTo(-r*.13,ry+r*.13);ctx.lineTo(r*.13,ry+r*.13);ctx.closePath();ctx.fillStyle=C[0];ctx.fill();
  const g=ctx.createRadialGradient(-r*.35,-ry*.4,r*.1,0,0,r*1.25);g.addColorStop(0,C[1]);g.addColorStop(.45,C[0]);g.addColorStop(1,C[0]);
  ctx.beginPath();ctx.ellipse(0,0,r,ry,0,0,7);ctx.fillStyle=g;ctx.fill();
  if(b.kind==='split'){ctx.save();ctx.clip();ctx.fillStyle='rgba(255,255,255,.55)';for(let i=-3;i<=3;i++){ctx.save();ctx.rotate(.5);ctx.fillRect(i*r*.55-r*.12,-r*2,r*.24,r*4);ctx.restore()}ctx.restore()}
  if(b.kind==='bomb'){
   ctx.strokeStyle='#ffcf40';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-r*.4,-r*.1);ctx.lineTo(r*.4,r*.3);ctx.moveTo(r*.4,-r*.1);ctx.lineTo(-r*.4,r*.3);ctx.stroke();
   ctx.fillStyle='#ffcf40';ctx.font=`800 ${r*.42}px "Baloo 2",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('BOMB',0,-r*.5);
   const s=r*(.18+.06*Math.sin(b.t*30));ctx.fillStyle='#ffb03a';ctx.beginPath();ctx.arc(0,-ry-s*.4,s,0,7);ctx.fill();ctx.fillStyle='#fff3b0';ctx.beginPath();ctx.arc(0,-ry-s*.4,s*.5,0,7);ctx.fill()}
  if(b.kind==='gold'){ctx.fillStyle='#fffbe0';const s=r*.25*(.6+.4*Math.abs(Math.sin(b.t*6)));ctx.beginPath();ctx.moveTo(r*.3,-ry*.1-s);ctx.lineTo(r*.3+s*.3,-ry*.1);ctx.lineTo(r*.3,-ry*.1+s);ctx.lineTo(r*.3-s*.3,-ry*.1);ctx.fill()}
  ctx.beginPath();ctx.ellipse(-r*.38,-ry*.42,r*.16,ry*.26,-.5,0,7);ctx.fillStyle='rgba(255,255,255,.6)';ctx.fill();
  ctx.restore();
 }
 function pill(x,y,w,h,txt,align){ctx.fillStyle='rgba(255,255,255,.88)';ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,h,h/2):ctx.rect(x,y,w,h);ctx.fill();
  ctx.fillStyle='#2a1636';ctx.font=`800 ${h*.6}px "Baloo 2",sans-serif`;ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(txt,x+w/2,y+h/2+1)}
 function heart(x,y,s,on){ctx.fillStyle=on?'#ff6b8a':'rgba(42,22,54,.2)';ctx.beginPath();ctx.moveTo(x,y+s*.35);ctx.bezierCurveTo(x,y,x-s*.5,y,x-s*.5,y+s*.35);ctx.bezierCurveTo(x-s*.5,y+s*.7,x,y+s*.85,x,y+s);ctx.bezierCurveTo(x,y+s*.85,x+s*.5,y+s*.7,x+s*.5,y+s*.35);ctx.bezierCurveTo(x+s*.5,y,x,y,x,y+s*.35);ctx.fill()}
 function hud(){
  const h=Math.max(34,Math.min(44,W*.1));
  pill(12,12,Math.max(h*2.4,h*.9+String(score).length*h*.36),h,'🎈 '+score);
  if(M.time){const s=Math.ceil(timeLeft);pill(W-12-h*2.2,12,h*2.2,h,'0:'+String(s).padStart(2,'0'));if(s<=5&&state==='play'){ctx.fillStyle='rgba(255,107,107,.25)';ctx.beginPath();ctx.roundRect?ctx.roundRect(W-12-h*2.2,12,h*2.2,h,h/2):0;ctx.fill()}}
  if(M.hearts){ctx.fillStyle='rgba(255,255,255,.88)';const w=h*.9*M.hearts+h*.4;ctx.beginPath();ctx.roundRect?ctx.roundRect(W-12-w,12,w,h,h/2):ctx.rect(W-12-w,12,w,h);ctx.fill();for(let i=0;i<M.hearts;i++)heart(W-12-w+h*.65+i*h*.9,12+h*.22,h*.6,i<hearts)}
  if(M.misses){pill(W-12-h*3.2,12,h*3.2,h,'Missed '+missed+'/'+M.misses)}
  if(id==='popblue'&&state==='play'&&elapsed<4){ctx.globalAlpha=Math.min(1,4-elapsed);ctx.font=`800 ${h*.55}px "Baloo 2",sans-serif`;ctx.textAlign='center';ctx.fillStyle='#2a6fb0';ctx.fillText('Blue only!',W/2,12+h*1.6);ctx.globalAlpha=1}
  if(id==='popx'&&Math.abs(wind)>20){ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2;const d=Math.sign(wind);for(let i=0;i<6;i++){const y=H*(.2+i*.13),x=((performance.now()/1000*Math.abs(wind)*2+i*170)%(W+200))-100;const xx=d>0?x:W-x;ctx.beginPath();ctx.moveTo(xx,y);ctx.lineTo(xx-d*40,y);ctx.stroke()}}
 }
 function center(txt,size,col,y){ctx.font=`800 ${size}px "Baloo 2",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=10;ctx.strokeStyle='#fff';ctx.lineJoin='round';ctx.strokeText(txt,W/2,y);ctx.fillStyle=col;ctx.fillText(txt,W/2,y)}
 function draw(now){
  ctx.setTransform(dpr,0,0,dpr,0,0);
  let sx=0,sy=0;if(shake>0){sx=rnd(-8,8)*shake*2.5;sy=rnd(-8,8)*shake*2.5}
  ctx.drawImage(bg,0,0,W,H);
  for(const c of clouds)cloud(c.x*(W+200)-100,c.y*H*.6,Math.min(W,H)*.09*c.s);
  ctx.save();ctx.translate(sx,sy);
  for(const b of balloons)balloon(b);
  for(const p of parts){const f=p.t/p.life;ctx.globalAlpha=1-f;
   if(p.ring){ctx.strokeStyle=p.c;ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(1+f*.8),0,7);ctx.stroke()}
   else{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-p.w/4,p.w,p.w/2);ctx.restore()}}
  ctx.globalAlpha=1;
  for(const x of texts){const f=x.t/x.life;ctx.globalAlpha=1-f*f;ctx.font=`800 ${R*.75}px "Baloo 2",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.strokeText(x.txt,x.x,x.y-f*50);ctx.fillStyle=x.c;ctx.fillText(x.txt,x.x,x.y-f*50)}
  ctx.globalAlpha=1;ctx.restore();
  if(hurt>0&&flash){ctx.fillStyle=flash+(hurt*.6)+')';ctx.fillRect(0,0,W,H)}
  hud();
  const big=Math.min(W*.2,110);
  if(state==='count'){const n=Math.ceil(3-(now-t0)/1000);center(n>0?String(n):'GO!',big,'#2a1636',H*.42);center(M.hint,Math.min(W*.075,34),id==='popblue'?'#2a6fb0':'#e8584a',H*.42+big*.85)}
  if(state==='end')center(M.time&&timeLeft<=0?'TIME!':'GAME OVER',big*.7,'#e8584a',H*.45);
 }

 // ---------- loop ----------
 let raf=0;
 function frame(now){
  raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(state==='count'){const n=Math.ceil(3-(now-t0)/1000);if(n!==lastCount){lastCount=n;api.sfx(n>0?'tick':'go')}if(now-t0>=3000){state='play';if(doneBtn)doneBtn.style.display='block'}}
  if(state==='play'){
   elapsed+=dt;
   if(M.time){timeLeft-=dt;const s=Math.ceil(timeLeft);if(s<=5&&s>0&&Math.ceil(timeLeft+dt)!==s)api.sfx('tick');if(timeLeft<=0){timeLeft=0;endGame('')}}
   spawnT-=dt;if(spawnT<=0){spawn();if(id==='pop30'&&Math.random()<.45)spawn();if(M.extreme&&Math.random()<.25)spawn();spawnT=interval()}
   if(M.extreme){windT-=dt;if(windT<=0){windTarget=windTarget?0:(Math.random()<.5?-1:1)*W*rnd(.12,.2);windT=windTarget?rnd(1.2,2):rnd(2.5,4.5)}}
  }
  wind+=(windTarget-wind)*Math.min(1,dt*2);
  for(const b of balloons){b.t+=dt;const dx=Math.cos(b.t*b.zig+b.ph)*b.amp*b.zig*dt+b.vx*dt+wind*dt;b.x+=dx;b.vx*=Math.pow(.05,dt);b.y-=b.vy*dt*(b.kind==='mini'&&b.t<.3?.3:1);
   b.tilt=Math.max(-.35,Math.min(.35,dx/(dt||1)/600));
   if(b.x<b.r){b.x=b.r;b.vx=Math.max(Math.abs(b.vx),Math.abs(wind)+W*.25)}if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.max(Math.abs(b.vx),Math.abs(wind)+W*.25)}}
  for(let i=balloons.length-1;i>=0;i--){const b=balloons[i];if(b.y<-b.r*1.4){balloons.splice(i,1);if(state==='play')escaped(b)}}
  for(const p of parts){p.t+=dt;if(!p.ring){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.rot+=p.vr*dt}}parts=parts.filter(p=>p.t<p.life);
  for(const x of texts)x.t+=dt;texts=texts.filter(x=>x.t<x.life);
  for(const c of clouds){c.x+=c.v*dt;if(c.x>1.1)c.x=-.1}
  shake=Math.max(0,shake-dt);hurt=Math.max(0,hurt-dt);
  if(state==='end'&&now>endAt&&!finished){finished=true;draw(now);cancelAnimationFrame(raf);
   let detail;
   if(id==='popblue')detail=`${pops} blue balloon${pops===1?'':'s'} popped. ${endMsg}.`;
   else if(id==='popx')detail=`${pops} balloons popped in 30 seconds of chaos`;
   else if(id==='pop30')detail=`${pops} balloons in 30 seconds`;
   else detail=`${pops} balloons popped. ${endMsg}.`;
   api.finish(score,detail);return}
  draw(now);
 }
 raf=requestAnimationFrame(frame);
 return {stop(){cancelAnimationFrame(raf);ro.disconnect();cv.remove();if(doneBtn)doneBtn.remove()}};
}
for(const id in MODES)window.HA_GAMES[id]={start:(box,api)=>start(box,api,id)};
/* ---------- A Million: a constant swarm. Swipe or tap to pop. Your total carries over between visits. ---------- */
const GOAL=1000000;
function startMillion(box,api){
 const KEY='ha-million:'+(api.name||'Player');
 let saved=0;try{saved=+localStorage.getItem(KEY)||0}catch(e){}
 let total=Math.max(saved,+api.best||0),session=0,lastSaved=total;
 const fmt=n=>Math.floor(n).toLocaleString('en-US');
 const cv=document.createElement('canvas');cv.style.cssText='display:block;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent';
 box.appendChild(cv);const ctx=cv.getContext('2d');
 const btn=document.createElement('button');btn.textContent='Save & stop';
 btn.style.cssText='position:absolute;left:50%;transform:translateX(-50%);bottom:14px;z-index:3;font:800 16px Nunito,sans-serif;padding:10px 20px;border-radius:999px;border:0;background:#ff6b4a;color:#fff;box-shadow:0 3px 0 rgba(42,22,54,.25);user-select:none;-webkit-user-select:none';
 box.appendChild(btn);
 let W=1,H=1,dpr=1,R=20,bg=null,SPR=[];
 const cols=['blue','pink','yellow','green','purple','orange','teal'];
 function sprite(col,r){const C=COL[col],ry=r*1.18,w=Math.ceil(r*2+6),h=Math.ceil(ry*2+r*1.6+6),c=document.createElement('canvas');c.width=w*dpr;c.height=h*dpr;const g=c.getContext('2d');g.scale(dpr,dpr);
  const x=w/2,y=ry+3;g.strokeStyle='rgba(80,60,100,.45)';g.lineWidth=1.2;g.beginPath();g.moveTo(x,y+ry+3);g.quadraticCurveTo(x+r*.3,y+ry+r*.7,x,y+ry+r*1.5);g.stroke();
  g.beginPath();g.moveTo(x,y+ry-2);g.lineTo(x-r*.13,y+ry+r*.13);g.lineTo(x+r*.13,y+ry+r*.13);g.closePath();g.fillStyle=C[0];g.fill();
  const gr=g.createRadialGradient(x-r*.35,y-ry*.4,r*.1,x,y,r*1.25);gr.addColorStop(0,C[1]);gr.addColorStop(.45,C[0]);gr.addColorStop(1,C[0]);
  g.beginPath();g.ellipse(x,y,r,ry,0,0,7);g.fillStyle=gr;g.fill();g.beginPath();g.ellipse(x-r*.38,y-ry*.42,r*.16,ry*.26,-.5,0,7);g.fillStyle='rgba(255,255,255,.6)';g.fill();
  return {c,w,h,ox:x,oy:y}}
 let B=[];
 function newB(b,anywhere){b.r=R*rnd(.75,1.25);b.ci=Math.floor(Math.random()*cols.length);b.x=rnd(b.r,W-b.r);b.y=anywhere?rnd(-b.r,H+b.r*2):H+b.r*rnd(1.3,6);b.vy=H/rnd(2.2,4.2);b.ph=rnd(0,7);b.zig=rnd(.8,2);b.amp=R*rnd(.5,1.4);b.t=0;return b}
 function resize(){
  W=box.clientWidth||360;H=box.clientHeight||600;dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  R=Math.max(16,Math.min(26,Math.min(W,H)*.048));SPR=cols.map(c=>sprite(c,R));
  const g=document.createElement('canvas');g.width=cv.width;g.height=cv.height;const x=g.getContext('2d');const gr=x.createLinearGradient(0,0,0,cv.height);gr.addColorStop(0,'#86c6f0');gr.addColorStop(.55,'#ffd9b0');gr.addColorStop(1,'#ffb38f');x.fillStyle=gr;x.fillRect(0,0,g.width,g.height);bg=g;
  const N=Math.round(Math.max(90,Math.min(240,W*H/1500)));while(B.length<N)B.push(newB({},true));B.length=N;for(const b of B)if(b.x>W)b.x=rnd(b.r,W-b.r);
 }
 const ro=new ResizeObserver(resize);ro.observe(box);resize();
 // pooled particles
 const PN=400,P=[...Array(PN)].map(()=>({life:0,t:1}));let pi=0;
 function burst(b){const c=COL[cols[b.ci]];for(let i=0;i<5;i++){const p=P[pi++%PN],a=rnd(0,7),s=rnd(100,260);p.x=b.x;p.y=b.y;p.vx=Math.cos(a)*s;p.vy=Math.sin(a)*s-50;p.t=0;p.life=rnd(.25,.45);p.c=c[i%2];p.w=rnd(3,7)}}
 let texts=[],sndT=0,milestone=Math.floor(total/1000),done=false;
 function popB(b){total++;session++;burst(b);newB(b,false);
  const now=performance.now();if(now-sndT>45){sndT=now;api.tone(rnd(520,820),.05,'triangle',.12,-300)}
  const m=Math.floor(total/1000);if(m>milestone){milestone=m;api.sfx('power');texts.push({txt:fmt(m*1000)+'!',t:0,life:1.6})}
  if(total>=GOAL&&!done)finish(true)}
 function popAt(px,py){for(const b of B){const dx=(px-b.x)/(b.r+14),dy=(py-b.y)/(b.r*1.18+14);if(dx*dx+dy*dy<=1)popB(b)}}
 const ptrs=new Map();
 function pt(e){const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 cv.addEventListener('pointerdown',e=>{e.preventDefault();if(done)return;const p=pt(e);ptrs.set(e.pointerId,p);popAt(p[0],p[1]);try{cv.setPointerCapture(e.pointerId)}catch(_){}});
 cv.addEventListener('pointermove',e=>{const q=ptrs.get(e.pointerId);if(!q||done)return;const p=pt(e),d=Math.hypot(p[0]-q[0],p[1]-q[1]),n=Math.max(1,Math.ceil(d/14));for(let i=1;i<=n;i++)popAt(q[0]+(p[0]-q[0])*i/n,q[1]+(p[1]-q[1])*i/n);ptrs.set(e.pointerId,p)});
 const up=e=>ptrs.delete(e.pointerId);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 for(const ev of ['contextmenu','selectstart','dblclick'])cv.addEventListener(ev,e=>e.preventDefault());
 function save(){if(total!==lastSaved){lastSaved=total;try{localStorage.setItem(KEY,String(total))}catch(e){}}}
 const saver=setInterval(save,2000);
 function finish(win){if(done)return;done=true;save();btn.remove();
  setTimeout(()=>{cancelAnimationFrame(raf);api.finish(total,win?`You popped a MILLION balloons! ${fmt(session)} this visit.`:`${fmt(session)} popped this visit. ${fmt(GOAL-total)} to go to a million.`)},win?2500:200)}
 btn.onclick=()=>finish(false);
 let raf=0,last=performance.now();
 function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(bg,0,0);ctx.setTransform(dpr,0,0,dpr,0,0);
  for(const b of B){b.t+=dt;b.y-=b.vy*dt;b.x+=Math.cos(b.t*b.zig+b.ph)*b.amp*b.zig*dt;if(b.y<-b.r*3)newB(b,false);
   const s=SPR[b.ci],k=b.r/R;ctx.drawImage(s.c,b.x-s.ox*k,b.y-s.oy*k,s.w*k,s.h*k)}
  for(const p of P){if(p.t>=p.life)continue;p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;ctx.globalAlpha=Math.max(0,1-p.t/p.life);ctx.fillStyle=p.c;ctx.fillRect(p.x-p.w/2,p.y-p.w/4,p.w,p.w/2)}
  ctx.globalAlpha=1;
  // counter
  const fs=Math.min(W*.11,52),pw=Math.min(W-24,420),px=(W-pw)/2,py=10,ph=fs*1.9;
  ctx.fillStyle='rgba(255,255,255,.9)';ctx.beginPath();ctx.roundRect?ctx.roundRect(px,py,pw,ph,18):ctx.rect(px,py,pw,ph);ctx.fill();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#2a1636';ctx.font=`800 ${fs}px "Baloo 2",sans-serif`;ctx.fillText(fmt(total),W/2,py+fs*.62);
  const bx=px+14,bw=pw-28,by=py+fs*1.25,bh=Math.max(8,fs*.2);ctx.fillStyle='rgba(42,22,54,.12)';ctx.fillRect(bx,by,bw,bh);ctx.fillStyle='#ff6b4a';ctx.fillRect(bx,by,Math.max(2,bw*Math.min(1,total/GOAL)),bh);
  ctx.font=`700 ${Math.max(12,fs*.27)}px Nunito,sans-serif`;ctx.fillStyle='#6b5a7a';ctx.fillText(`of 1,000,000  ·  ${fmt(session)} this visit`,W/2,by+bh+Math.max(10,fs*.26));
  for(const x of texts){x.t+=dt;const f=x.t/x.life;ctx.globalAlpha=1-f*f;ctx.font=`800 ${fs*1.3}px "Baloo 2",sans-serif`;ctx.lineWidth=8;ctx.strokeStyle='#fff';ctx.lineJoin='round';ctx.strokeText(x.txt,W/2,H*.45-f*60);ctx.fillStyle='#e8584a';ctx.fillText(x.txt,W/2,H*.45-f*60)}
  ctx.globalAlpha=1;texts=texts.filter(x=>x.t<x.life);
  if(session===0&&!done){ctx.font=`800 ${Math.min(W*.065,28)}px "Baloo 2",sans-serif`;ctx.lineWidth=7;ctx.strokeStyle='#fff';const y=H*.55;ctx.strokeText('Swipe through them to pop!',W/2,y);ctx.fillStyle='#2a1636';ctx.fillText('Swipe through them to pop!',W/2,y)}
  if(done&&total>=GOAL){ctx.font=`800 ${Math.min(W*.12,64)}px "Baloo 2",sans-serif`;ctx.lineWidth=10;ctx.strokeStyle='#fff';ctx.strokeText('ONE MILLION!',W/2,H*.5);ctx.fillStyle='#e8584a';ctx.fillText('ONE MILLION!',W/2,H*.5)}
 }
 raf=requestAnimationFrame(frame);
 return {stop(){save();clearInterval(saver);cancelAnimationFrame(raf);ro.disconnect();cv.remove();btn.remove()}};
}
window.HA_GAMES.popmillion={start:startMillion};
})();

