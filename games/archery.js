/* Heights Arcade: Bullseye Bluff (archery). Hold to draw the bow, drag to aim, let go to shoot. Wind pushes every arrow sideways.
   Three modes, each with its own leaderboard:
   archery          Ten Arrows: 10 arrows at 18/30/45 m, golden 10th arrow at 60 m counts double (max 110)
   archerymove      Moving Targets: 60 seconds, targets glide past on clouds; ring points x1/x2/x3 by distance
   archeryballoons  Balloon Shoot: 60 seconds, balloons drift up from the clouds; 1/2/3 points by distance, gold = 5 */
(function(){
window.HA_GAMES=window.HA_GAMES||{};
const TAU=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const FONT='"Baloo 2",Nunito,system-ui,sans-serif';
const circ=(c,x,y,r,col)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);c.fillStyle=col;c.fill()};
const ell=(c,x,y,rx,ry,col)=>{c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.fillStyle=col;c.fill()};
const rr=(c,x,y,w,h,r)=>{r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};

/* ---------- scenery ---------- */
function sky(c,w,h,t,m){
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8ea6e8');g.addColorStop(.42,'#f7b9a6');g.addColorStop(.62,'#ffd7a3');g.addColorStop(1,'#ffe9c4');
 c.fillStyle=g;c.fillRect(0,0,w,h);
 const sx=w*.78,sy=h*.5;
 circ(c,sx,sy,m*.2,'rgba(255,236,190,.35)');circ(c,sx,sy,m*.12,'rgba(255,236,190,.5)');circ(c,sx,sy,m*.07,'#fff0b8');
 for(let i=0;i<4;i++){const cx=((i*w*.33+t*(4+i*2))%(w+m*.6))-m*.3,cy=h*(.1+i*.08),r=m*(.05+i*.008);
  c.fillStyle='rgba(255,255,255,.7)';circ(c,cx,cy,r,c.fillStyle);circ(c,cx+r*.9,cy+r*.2,r*.75,c.fillStyle);circ(c,cx-r*.9,cy+r*.25,r*.65,c.fillStyle)}
}
function cloudSea(c,w,h,y,t,m){
 for(let L=0;L<3;L++){const yy=y+L*m*.07,r=m*(.07+L*.03),col=['#fde6e0','#fff1e6','#fffaf3'][L],step=r*1.3,off=(t*(3+L*2))%step;
  for(let x=-r*2;x<w+r*2;x+=step){const bob=Math.sin(x*.05+t*.6+L)*r*.12;circ(c,x+off,yy+bob,r,col)}
  c.fillStyle=col;c.fillRect(0,yy,w,h-yy)}
}
function farIsle(c,x,y,s,col){
 c.beginPath();c.moveTo(x-s,y);c.quadraticCurveTo(x-s*.4,y+s*1.1,x,y+s*1.4);c.quadraticCurveTo(x+s*.5,y+s*.9,x+s,y);c.closePath();c.fillStyle=col;c.fill();
 rr(c,x-s*1.05,y-s*.22,s*2.1,s*.34,s*.17);c.fillStyle='#b9dca4';c.fill();
 circ(c,x+s*.4,y-s*.4,s*.28,'#9ccb8e');
}
function bluff(c,x,y,s){
 const w=s*2.2;
 c.beginPath();c.moveTo(x-w/2,y);c.bezierCurveTo(x-w*.42,y+s*.9,x-w*.12,y+s*1.4,x+w*.02,y+s*1.75);c.bezierCurveTo(x+w*.16,y+s*1.2,x+w*.42,y+s*.8,x+w/2,y);c.closePath();
 c.fillStyle='#d9a57f';c.fill();
 c.save();c.clip();c.fillStyle='#bf8a68';c.fillRect(x+w*.12,y,w,s*2);c.fillStyle='rgba(255,255,255,.18)';for(let i=1;i<5;i++)c.fillRect(x-w,y+i*s*.28,w*2,Math.max(1,s*.04));c.restore();
 rr(c,x-w/2-s*.06,y-s*.18,w+s*.12,s*.32,s*.16);c.fillStyle='#86c47b';c.fill();
 rr(c,x-w/2-s*.06,y-s*.18,w+s*.12,s*.2,s*.1);c.fillStyle='#a9dc8f';c.fill();
 rr(c,x-w*.42,y-s*.5,s*.55,s*.38,s*.08);c.fillStyle='#f2cf6b';c.fill();c.fillStyle='#d9b04c';c.fillRect(x-w*.42,y-s*.36,s*.55,s*.05);
 for(let i=0;i<5;i++)circ(c,x-w*.3+i*w*.15,y-s*.13+(i%2)*s*.05,s*.04,['#ff9fb0','#fff','#ffd34d','#c9a7ff','#fff'][i]);
}
function pennant(c,x,y,s,wind,t){
 c.strokeStyle='#8a5a44';c.lineWidth=Math.max(1,s*.06);c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x,y-s*1.3);c.stroke();
 const dir=wind>=0?1:-1,str=Math.min(1,Math.abs(wind)/12),len=s*(.35+.55*str),top=y-s*1.3,fl=Math.sin(t*8+x)*s*.08*(.3+str);
 c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(x+dir*len*.5,top+s*.05+fl,x+dir*len,top+s*.16+(1-str)*s*.3+fl);c.quadraticCurveTo(x+dir*len*.45,top+s*.3+fl,x,top+s*.34);c.closePath();c.fillStyle='#e8584a';c.fill();
}
const RING=['#fff6e6','#fff6e6','#4a3a63','#4a3a63','#7cc4f0','#7cc4f0','#f2766b','#f2766b','#ffd34d','#ffd34d'];
function target(c,x,y,R,legs){
 if(legs){c.strokeStyle='#9b6a4f';c.lineWidth=Math.max(1.5,R*.11);c.lineCap='round';
  c.beginPath();c.moveTo(x-R*.55,y+R*.3);c.lineTo(x-R*.8,y+R*1.55);c.moveTo(x+R*.55,y+R*.3);c.lineTo(x+R*.8,y+R*1.55);c.moveTo(x,y+R*.5);c.lineTo(x,y+R*1.5);c.stroke()}
 circ(c,x+R*.06,y+R*.08,R*1.04,'rgba(70,40,60,.22)');
 circ(c,x,y,R*1.04,'#e8d2b0');
 for(let i=0;i<10;i++){const r=R*(10-i)/10;circ(c,x,y,r,RING[i]);c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=i===2||i===3?'rgba(255,255,255,.35)':'rgba(70,40,60,.25)';c.lineWidth=Math.max(.6,R*.012);c.stroke()}
 c.beginPath();c.arc(x,y,R*.05,0,TAU);c.strokeStyle='rgba(70,40,60,.4)';c.stroke();
}
function stuck(c,x,y,s,gold){
 c.strokeStyle=gold?'#c48a12':'#7a5040';c.lineWidth=Math.max(1,s*.18);c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x-s*.25,y+s*.6);c.stroke();
 const fx=x-s*.3,fy=y+s*.72;
 c.fillStyle=gold?'#ffd34d':'#ff8fa0';for(let k=0;k<3;k++){const a=k*TAU/3-Math.PI/2;c.beginPath();c.moveTo(fx,fy);c.lineTo(fx+Math.cos(a-.35)*s*.55,fy+Math.sin(a-.35)*s*.55);c.lineTo(fx+Math.cos(a+.35)*s*.55,fy+Math.sin(a+.35)*s*.55);c.closePath();c.fill()}
 circ(c,fx,fy,s*.14,'#fffaf0');
}
function puff(c,x,y,s){c.fillStyle='#fffaf3';ell(c,x,y,s*1.5,s*.42,'#fffaf3');circ(c,x-s*.75,y-s*.12,s*.5,'#fffaf3');circ(c,x+s*.6,y-s*.18,s*.6,'#fffaf3');circ(c,x,y-s*.3,s*.55,'#fffaf3')}
const BCOL={pink:['#ff7eb0','#ffc6db'],blue:['#4fa8ec','#a9dcff'],yellow:['#ffcf3f','#fff0a8'],green:['#5fcf8f','#b6f0cb'],purple:['#9d7ff0','#d6c8ff'],orange:['#ff9654','#ffd0ad'],gold:['#e9a400','#fff3a0']};
function balloon(c,x,y,r,col,t,tag){
 const C=BCOL[col];
 c.strokeStyle='rgba(90,70,110,.55)';c.lineWidth=Math.max(.8,r*.05);c.beginPath();c.moveTo(x,y+r*1.15);c.quadraticCurveTo(x+Math.sin(t*3)*r*.3,y+r*1.7,x,y+r*2.3);c.stroke();
 c.beginPath();c.moveTo(x,y+r*1.05);c.lineTo(x-r*.14,y+r*1.24);c.lineTo(x+r*.14,y+r*1.24);c.closePath();c.fillStyle=C[0];c.fill();
 ell(c,x,y,r*.9,r*1.1,C[0]);ell(c,x-r*.3,y-r*.4,r*.22,r*.32,C[1]);
 if(tag){c.fillStyle='#fff';c.font=`800 ${r*.8}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(tag,x+r*.05,y+r*.1)}
}

/* ---------- the game ---------- */
const DIST=[18,18,18,30,30,30,45,45,45,60],WMAX=[3,3,3,6,6,6,9,9,9,12];

function start(box,api,mode){
 const TEN=mode==='ten',MOVE=mode==='move',BAL=mode==='bal',TIMED=!TEN,GAME_T=60;
 const cv=document.createElement('canvas');cv.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:crosshair;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;outline:none';
 cv.tabIndex=0;box.appendChild(cv);const c=cv.getContext('2d');
 let W=1,H=1,dpr=1,u=1,m=1;
 function resize(){W=box.clientWidth||360;H=box.clientHeight||640;dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);u=Math.min(W/320,H/600);m=Math.min(W,H)}
 const ro=new ResizeObserver(resize);ro.observe(box);resize();

 // state
 let t=0,state=TIMED?'count':'aim',count=3,timeLeft=GAME_T,shot=0,score=0,bulls=0,hits=0,wind=0,windT=0;
 let aim={x:0,y:0},hold=false,draw=0,holdT=0,fly=null,pops=[],banner=null,hint=true,wait=0,finished=false,endWait=0,parts=[];
 let arrows=[];               // ten mode: arrows stuck in the target
 let targets=[],balloons=[],spawnT=0;
 const newWind=()=>{const mx=TEN?WMAX[Math.min(9,shot)]:rnd(2,8);wind=Math.round(rnd(-mx,mx));};
 newWind();
 if(TEN)banner={txt:'18 m · 10 arrows',t:1.8};
 const dist=()=>DIST[Math.min(9,shot)];
 const Rof=d=>1250/d*u;
 const tenGeo=()=>({R:Rof(dist()),tx:W*.5,ty:H*.42+Math.sin(t*1.1)*1.5*u});
 const sway=()=>{const A=Math.min(u*(2.5+Math.max(0,holdT-2.2)*9),22*u);return{x:A*(Math.sin(t*1.7)*.65+Math.sin(t*3.1+1)*.35),y:A*(Math.cos(t*1.3)*.6+Math.sin(t*2.3+2)*.4)}};
 const base=()=>TEN?{x:tenGeo().tx,y:tenGeo().ty}:{x:W*.5,y:H*.42};
 const sight=()=>{const b=base(),s=hold?sway():{x:0,y:0};return{x:b.x+aim.x+s.x,y:b.y+aim.y+s.y}};
 const drift=d=>wind*d*.05*u;
 const drop=(d,dr)=>Math.pow(1-dr,1.5)*d*2.2*u;
 const DRAW_T=TEN?.55:.45;

 // moving targets: three lanes
 const LANES=[{d:24,y:.54,mul:1},{d:35,y:.42,mul:2},{d:50,y:.31,mul:3}];
 function spawnTarget(li){const L=LANES[li],dir=Math.random()<.5?1:-1,R=Rof(L.d);
  targets[li]={li,d:L.d,mul:L.mul,R,x:dir>0?-R*1.6:W+R*1.6,y:H*L.y,vx:dir*rnd(28,52)*u*(1+(GAME_T-timeLeft)/GAME_T*.6)*(L.d/30),arrows:[],gone:0,ph:rnd(0,6)}}
 if(MOVE){spawnTarget(0);spawnTarget(1);spawnTarget(2);targets.forEach((tg,i)=>{tg.x=W*(.25+i*.25)})}
 function spawnBalloon(){const d=rnd(18,50),r=Rof(d)*.42,gold=Math.random()<.08;
  balloons.push({d,r,x:rnd(r*1.5,W-r*1.5),y:H*.8+r,vy:(gold?rnd(70,90):rnd(32,52))*u,col:gold?'gold':pick(['pink','blue','yellow','green','purple','orange']),gold,ph:rnd(0,6),pts:gold?5:d<28?1:d<40?2:3})}
 if(BAL){for(let i=0;i<4;i++){spawnBalloon();const b=balloons[balloons.length-1];b.y=H*rnd(.35,.7)}}

 // sounds
 const twang=()=>{api.tone(196,.18,'triangle',.18,-60);api.tone(98,.12,'sine',.2,-30)};
 const thunk=()=>{api.tone(150,.1,'sine',.3,-70);api.sfx('hit')};

 // input
 let ptr=null;const keys={};
 function press(){hint=false;if(state==='count'&&TIMED){hold=true;draw=0;holdT=0;return}if(state!=='aim'||hold)return;hold=true;draw=0;holdT=0;api.tone(320,DRAW_T,'sine',.04,180)}
 function move(dx,dy){const k=TIMED?.9:.75;aim.x+=dx*k;aim.y+=dy*k;const b=base();aim.x=clamp(aim.x,-b.x+8*u,W-b.x-8*u);aim.y=clamp(aim.y,-b.y+70*u,H*.8-b.y)}
 function release(){if(!hold)return;hold=false;if(state!=='aim'){draw=0;return}
  const s=sight(),dr=draw;draw=0;
  if(TEN){const d=dist();fly={sx:W*.5,sy:H*.97,lx:s.x+drift(d),ly:s.y+drop(d,dr),dx:drift(d),p:0,T:.32+d*.007,gold:shot===9}}
  else{fly={sx:W*.5,sy:H*.97,s,dr,lx:s.x+drift(35),ly:s.y+drop(35,dr),dx:drift(35),p:0,T:.3}}
  state='fly';twang()}
 const onDown=e=>{e.preventDefault();cv.focus({preventScroll:true});ptr={id:e.pointerId,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch(_){}press()};
 const onMove=e=>{if(!ptr||e.pointerId!==ptr.id)return;const r=cv.getBoundingClientRect(),k=W/r.width;move((e.clientX-ptr.x)*k,(e.clientY-ptr.y)*k);ptr.x=e.clientX;ptr.y=e.clientY};
 const onUp=e=>{if(ptr&&e.pointerId===ptr.id){ptr=null;release()}};
 const onKey=e=>{if(e.key===' '){e.preventDefault();if(e.type==='keydown'){if(!e.repeat)press()}else release()}else if(e.key.startsWith('Arrow')){e.preventDefault();keys[e.key]=e.type==='keydown'?1:0}};
 cv.addEventListener('pointerdown',onDown);cv.addEventListener('pointermove',onMove);cv.addEventListener('pointerup',onUp);cv.addEventListener('pointercancel',onUp);
 addEventListener('keydown',onKey);addEventListener('keyup',onKey);
 cv.focus({preventScroll:true});

 function pop(txt,x,y,o={}){pops.push({txt,x,y,t:0,...o})}
 function burst(x,y,cols,n,s){for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(60,200)*u*(s||1);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60*u,t:0,life:rnd(.5,.9),col:pick(cols),r:rnd(2,4)*u})}}

 function land(){
  const f=fly;fly=null;
  if(TEN){const G=tenGeo(),nx=(f.lx-G.tx)/G.R,ny=(f.ly-G.ty)/G.R,r=Math.hypot(nx,ny);
   let pts=0,label='Miss';if(r<=1){pts=10-Math.floor(r*10);label=r<.05?'Bullseye!':'+'+pts}
   if(f.gold&&pts){pts*=2;label+=' x2'}
   score+=pts;if(r<.05)bulls++;
   if(r<=1.02){arrows.push({nx,ny,gold:f.gold});thunk();if(r<.05){api.sfx('score');burst(f.lx,f.ly,['#ffd34d','#fff6c0','#ff8fa0'],16)}}
   else api.sfx('swish');
   pop(label,f.lx,f.ly,{miss:!pts,bull:r<.05});state='land';wait=1.05;return}
  // timed modes: work out what the arrow hits, nearest first
  let hit=null;
  if(MOVE){for(const tg of [...targets].sort((a,b)=>a.d-b.d)){if(!tg||tg.gone)continue;const lx=f.s.x+drift(tg.d),ly=f.s.y+drop(tg.d,f.dr),nx=(lx-tg.x)/tg.R,ny=(ly-tg.y)/tg.R,r=Math.hypot(nx,ny);
    if(r<=1){hit={tg,nx,ny,r,lx,ly};break}}
   if(hit){const ring=10-Math.floor(hit.r*10),pts=ring*hit.tg.mul;score+=pts;hits++;if(hit.r<.05)bulls++;hit.tg.arrows.push({nx:hit.nx,ny:hit.ny});thunk();
    if(hit.r<.05){api.sfx('score');burst(hit.lx,hit.ly,['#ffd34d','#fff6c0','#ff8fa0'],16)}
    pop((hit.r<.05?'Bullseye! ':'')+'+'+pts,hit.lx,hit.ly,{bull:hit.r<.05});hit.tg.gone=.001}
   else{api.sfx('swish');pop('Miss',f.lx,f.ly,{miss:1})}}
  if(BAL){for(const b of [...balloons].sort((a,b)=>a.d-b.d)){const lx=f.s.x+drift(b.d),ly=f.s.y+drop(b.d,f.dr);if(Math.hypot(lx-b.x,(ly-b.y)*.85)<=b.r*1.05){hit={b,lx,ly};break}}
   if(hit){const b=hit.b;score+=b.pts;hits++;balloons.splice(balloons.indexOf(b),1);burst(b.x,b.y,BCOL[b.col],b.gold?20:12);api.tone(rnd(520,760),.07,'triangle',.18,-380);api.sfx(b.gold?'power':'hit');pop('+'+b.pts,b.x,b.y,{bull:b.gold})}
   else{api.sfx('swish');pop('Miss',f.lx,f.ly,{miss:1})}}
  state=timeLeft>0?'aim':'over';
 }
 function nextShot(){shot++;
  if(shot>=10){state='over';endWait=.6;return}
  if(DIST[shot]!==DIST[shot-1]){arrows=[];banner={txt:shot===9?'Golden arrow · 60 m · x2':'Moving back to '+DIST[shot]+' m',t:1.8,gold:shot===9};if(shot===9)api.sfx('power')}
  aim={x:0,y:0};newWind();state='aim'}

 function step(dt){
  t+=dt;if(banner&&(banner.t-=dt)<=0)banner=null;
  const sp=200*dt*u;move(((keys.ArrowRight||0)-(keys.ArrowLeft||0))*sp/.8,((keys.ArrowDown||0)-(keys.ArrowUp||0))*sp/.8);
  if(hold){holdT+=dt;draw=Math.min(1,draw+dt/DRAW_T)}
  if(state==='count'){const n=Math.ceil(count);count-=dt;const n2=Math.ceil(count);if(n2!==n||t===dt)api.sfx(n2>0?'tick':'go');if(count<=0){state='aim'}}
  if(TIMED&&(state==='aim'||state==='fly')){timeLeft-=dt;const s=Math.ceil(timeLeft);if(s<=5&&s>0&&Math.ceil(timeLeft+dt)!==s)api.sfx('tick');
   windT+=dt;if(windT>10){windT=0;newWind();banner={txt:wind?'Wind shift!':'The wind died down',t:1.2}}
   if(timeLeft<=0){timeLeft=0;if(state==='aim'){state='over';hold=false;draw=0}}}
  if(state==='fly'){fly.p+=dt/fly.T;if(fly.p>=1)land()}
  else if(state==='land'){if((wait-=dt)<=0)nextShot()}
  if(MOVE){for(const tg of targets){if(!tg)continue;if(tg.gone){tg.gone+=dt;if(tg.gone>.55)spawnTarget(tg.li);continue}
    tg.x+=tg.vx*dt;if(tg.x<-tg.R*2||tg.x>W+tg.R*2)spawnTarget(tg.li)}}
  if(BAL){spawnT-=dt;if(spawnT<=0&&balloons.length<9&&state!=='over'){spawnBalloon();spawnT=rnd(.55,.95)}
   for(const b of balloons){b.y-=b.vy*dt;b.x+=(Math.sin(t*1.2+b.ph)*12*u+wind*2.2*u)*dt}
   balloons=balloons.filter(b=>b.y>-b.r*3&&b.x>-b.r*3&&b.x<W+b.r*3)}
  for(const p of pops)p.t+=dt;pops=pops.filter(p=>p.t<1.1);
  for(const p of parts){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=400*u*dt}parts=parts.filter(p=>p.t<p.life);
  if(state==='over'&&!finished){endWait-=dt;if(endWait<=-.9){finished=true;
   const detail=TEN?(bulls?`${bulls} bullseye${bulls===1?'':'s'} in 10 arrows`:'10 arrows, out of a possible 110'):MOVE?`${hits} target${hits===1?'':'s'} hit in 60 seconds${bulls?`, ${bulls} bullseye${bulls===1?'':'s'}`:''}`:`${hits} balloon${hits===1?'':'s'} popped in 60 seconds`;
   setTimeout(()=>api.finish(score,detail),50)}}
 }

 function drawBowAndSight(){
  const s=sight(),bx=W*.5,by=H*.97-draw*H*.03,ang=Math.atan2(s.y-by,s.x-bx),L=H*.2,bw=Math.min(84*u,W*.3),gold=TEN&&shot===9;
  c.save();c.translate(bx,by);c.rotate(ang+Math.PI/2);
  c.lineCap='round';
  c.strokeStyle='#6b4434';c.lineWidth=11*u;c.beginPath();c.moveTo(-bw,-L*.42);c.quadraticCurveTo(0,-L,bw,-L*.42);c.stroke();
  c.strokeStyle='#a8714f';c.lineWidth=6*u;c.beginPath();c.moveTo(-bw,-L*.42);c.quadraticCurveTo(0,-L,bw,-L*.42);c.stroke();
  c.strokeStyle='#e8584a';c.lineWidth=13*u;c.beginPath();c.moveTo(-10*u,-L*.71);c.lineTo(10*u,-L*.71);c.stroke();
  c.strokeStyle='rgba(255,250,240,.9)';c.lineWidth=1.4*u;c.beginPath();c.moveTo(-bw,-L*.42);c.lineTo(0,-L*.42+draw*L*.4);c.lineTo(bw,-L*.42);c.stroke();
  if(state==='aim'||state==='count'){c.strokeStyle=gold?'#c48a12':'#7a5040';c.lineWidth=4*u;c.beginPath();c.moveTo(0,-L*.42+draw*L*.4);c.lineTo(0,-L*1.02+draw*L*.1);c.stroke();
   c.fillStyle='#b9b4c8';c.beginPath();c.moveTo(0,-L*1.1+draw*L*.1);c.lineTo(-4*u,-L*1.0+draw*L*.1);c.lineTo(4*u,-L*1.0+draw*L*.1);c.closePath();c.fill();
   c.fillStyle=gold?'#ffd34d':'#ff8fa0';c.beginPath();c.moveTo(-6*u,-L*.36+draw*L*.4);c.lineTo(0,-L*.5+draw*L*.4);c.lineTo(6*u,-L*.36+draw*L*.4);c.closePath();c.fill()}
  c.restore();
  if(state==='aim'||state==='count'){
   const ring=(1-draw)*26*u+9*u,full=draw>=1;
   c.strokeStyle=full?'#ffcf40':'rgba(255,255,255,.95)';c.lineWidth=2.4*u;c.beginPath();c.arc(s.x,s.y,ring,0,TAU);c.stroke();
   c.strokeStyle='rgba(42,22,54,.85)';c.lineWidth=1.6*u;c.beginPath();c.moveTo(s.x-6*u,s.y);c.lineTo(s.x+6*u,s.y);c.moveTo(s.x,s.y-6*u);c.lineTo(s.x,s.y+6*u);c.stroke();
   if(hold&&holdT>2.6){c.fillStyle='rgba(42,22,54,.8)';c.font=`800 ${12*u}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText('Arms getting tired!',s.x,s.y+ring+16*u)}}
 }
 function drawFly(){
  if(!fly)return;const f=fly,p=f.p,e=1-Math.pow(1-p,2.2),baseX=f.lx-f.dx,d=TEN?dist():35;
  const x=f.sx+(baseX-f.sx)*e+f.dx*p*p,y=f.sy+(f.ly-f.sy)*e-Math.sin(p*Math.PI)*H*.06*(d/60);
  const sz=(1-e)*26*u+Math.max(4*u,Rof(d)*.16),ang=Math.atan2(f.ly-f.sy,baseX-f.sx);
  c.save();c.translate(x,y);c.rotate(ang+Math.PI/2);
  c.strokeStyle=f.gold?'#c48a12':'#7a5040';c.lineWidth=Math.max(1.2,sz*.16);c.lineCap='round';c.beginPath();c.moveTo(0,-sz*.2);c.lineTo(0,sz*1.2);c.stroke();
  c.fillStyle=f.gold?'#ffd34d':'#ff8fa0';c.beginPath();c.moveTo(-sz*.32,sz*1.3);c.lineTo(0,sz*.85);c.lineTo(sz*.32,sz*1.3);c.closePath();c.fill();
  c.restore();
 }
 function chip(x,y,w,h,fill){rr(c,x,y,w,h,h/2);c.fillStyle=fill;c.fill()}
 function render(){
  c.setTransform(dpr,0,0,dpr,0,0);
  sky(c,W,H,t,m);
  farIsle(c,W*.14,H*.5,18*u,'#d7a6a4');farIsle(c,W*.86,H*.57,12*u,'#dca9a0');farIsle(c,W*.3,H*.62,9*u,'#e2b1a6');
  if(BAL){for(const b of balloons)if(b.y>H*.62)balloon(c,b.x,b.y+Math.sin(t*2+b.ph)*2*u,b.r,b.col,t+b.ph,b.gold?'5':'')}
  cloudSea(c,W,H,H*.66,t,m);
  if(TEN){const G=tenGeo(),is=G.R*1.25;bluff(c,G.tx,G.ty+G.R*1.5,is);pennant(c,G.tx+is*.85,G.ty+G.R*1.42,G.R*.9,wind,t);target(c,G.tx,G.ty,G.R,true);
   for(const a of arrows)stuck(c,G.tx+a.nx*G.R,G.ty+a.ny*G.R,Math.max(4*u,G.R*.16),a.gold)}
  if(MOVE){for(const tg of [...targets].sort((a,b)=>b.d-a.d)){if(!tg)continue;const bob=Math.sin(t*1.5+tg.ph)*2*u,sc=tg.gone?Math.max(0,1-tg.gone/.4):1;
    c.save();c.translate(tg.x,tg.y+bob);c.scale(sc,1);puff(c,0,tg.R*1.35,tg.R*.8);target(c,0,0,tg.R,false);for(const a of tg.arrows)stuck(c,a.nx*tg.R,a.ny*tg.R,Math.max(4*u,tg.R*.16));
    c.fillStyle='rgba(42,22,54,.8)';c.font=`800 ${Math.max(11*u,tg.R*.32)}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';if(tg.mul>1)c.fillText('x'+tg.mul,0,tg.R*1.5);c.restore()}
   pennant(c,W*.08,H*.66,30*u,wind,t)}
  if(BAL){for(const b of balloons)if(b.y<=H*.62)balloon(c,b.x,b.y+Math.sin(t*2+b.ph)*2*u,b.r,b.col,t+b.ph,b.gold?'5':b.pts>1?String(b.pts):'');pennant(c,W*.08,H*.66,30*u,wind,t)}
  // own island edge
  c.beginPath();c.moveTo(0,H*.84);c.quadraticCurveTo(W*.5,H*.8,W,H*.85);c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.fillStyle='#86c47b';c.fill();
  c.beginPath();c.moveTo(0,H*.855);c.quadraticCurveTo(W*.5,H*.815,W,H*.865);c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.fillStyle='#a9dc8f';c.fill();
  for(let i=0;i<9;i++){const fx=W*(.06+i*.11),fy=H*(.88+(i%3)*.03);c.strokeStyle='#6fae66';c.lineWidth=1.5*u;c.beginPath();c.moveTo(fx,fy+6*u);c.lineTo(fx,fy);c.stroke();circ(c,fx,fy,3.2*u,['#ff9fb0','#fff','#ffd34d','#c9a7ff'][i%4])}
  drawFly();
  if(state!=='over')drawBowAndSight();
  for(const p of parts){c.globalAlpha=1-p.t/p.life;circ(c,p.x,p.y,p.r,p.col)}c.globalAlpha=1;
  for(const p of pops){const a=clamp(2-p.t*1.8,0,1);c.globalAlpha=a;c.font=`800 ${(p.bull?26:22)*u}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';
   const y=p.y-20*u-p.t*18*u;c.lineJoin='round';c.lineWidth=5*u;c.strokeStyle='#2a1636';c.strokeText(p.txt,p.x,y);c.fillStyle=p.miss?'#fff':p.bull?'#ffd34d':'#fff6e6';c.fillText(p.txt,p.x,y)}c.globalAlpha=1;
  // HUD
  c.textBaseline='middle';const hy=14*u;
  chip(12*u,hy,96*u,40*u,'rgba(42,22,54,.82)');c.fillStyle='#ffcf40';c.font=`800 ${22*u}px ${FONT}`;c.textAlign='left';c.fillText(String(score),26*u,hy+21*u);
  c.fillStyle='#fbeee0';c.font=`700 ${11*u}px Nunito,sans-serif`;c.fillText('points',(26+Math.max(2,String(score).length)*12+6)*u,hy+22*u);
  const wx=W-12*u-104*u;chip(wx,hy,104*u,40*u,'rgba(255,250,240,.92)');c.fillStyle='#22183a';c.font=`800 ${14*u}px ${FONT}`;c.textAlign='center';
  if(wind===0)c.fillText('No wind',wx+52*u,hy+21*u);
  else{c.fillText(Math.abs(wind)+' mph',wx+64*u,hy+21*u);const dir=wind>0?1:-1,ax=wx+24*u,ay=hy+20*u;c.fillStyle='#e8584a';c.beginPath();c.moveTo(ax+dir*12*u,ay);c.lineTo(ax-dir*2*u,ay-8*u);c.lineTo(ax-dir*2*u,ay-3*u);c.lineTo(ax-dir*12*u,ay-3*u);c.lineTo(ax-dir*12*u,ay+3*u);c.lineTo(ax-dir*2*u,ay+3*u);c.lineTo(ax-dir*2*u,ay+8*u);c.closePath();c.fill()}
  c.font=`800 ${13*u}px ${FONT}`;c.textAlign='center';
  if(TEN){chip(W/2-26*u,hy+6*u,52*u,28*u,'rgba(255,250,240,.85)');c.fillStyle='#2a1636';c.fillText(dist()+' m',W/2,hy+21*u);
   for(let i=0;i<10;i++){const x=W/2-58*u+i*12.9*u,y=hy+56*u,used=i<shot||(i===shot&&(state==='fly'||state==='land'))||state==='over';
    c.globalAlpha=used?.28:1;c.strokeStyle=i===9?'#c48a12':'#7a5040';c.lineWidth=2*u;c.beginPath();c.moveTo(x,y-7*u);c.lineTo(x,y+7*u);c.stroke();
    c.fillStyle=i===9?'#ffd34d':'#ff8fa0';c.beginPath();c.moveTo(x-3*u,y+8*u);c.lineTo(x,y+3*u);c.lineTo(x+3*u,y+8*u);c.closePath();c.fill();c.globalAlpha=1}}
  else{const s=Math.ceil(timeLeft),low=s<=10;chip(W/2-30*u,hy+4*u,60*u,32*u,low?'#e8584a':'rgba(255,250,240,.9)');c.fillStyle=low?'#fff':'#2a1636';c.font=`800 ${17*u}px ${FONT}`;c.fillText('0:'+String(s).padStart(2,'0'),W/2,hy+21*u)}
  if(banner){c.globalAlpha=Math.min(1,banner.t*2);chip(W*.12,H*.2,W*.76,40*u,banner.gold?'#ffcf40':'rgba(255,250,240,.95)');c.fillStyle='#2a1636';c.font=`800 ${17*u}px ${FONT}`;c.textAlign='center';c.fillText(banner.txt,W/2,H*.2+21*u);c.globalAlpha=1}
  if(state==='count'){const n=Math.ceil(count);c.font=`800 ${90*u}px ${FONT}`;c.textAlign='center';c.lineWidth=10*u;c.strokeStyle='#fff';c.lineJoin='round';c.strokeText(n>0?String(n):'Go!',W/2,H*.4);c.fillStyle='#e8584a';c.fillText(n>0?String(n):'Go!',W/2,H*.4)}
  if(hint&&state!=='over'){const hy2=H*.74,bw=Math.min(W*.8,300*u);chip(W/2-bw/2,hy2,bw,56*u,'rgba(42,22,54,.82)');c.fillStyle='#fbeee0';c.font=`800 ${14*u}px ${FONT}`;c.textAlign='center';
   c.fillText('Hold to pull back, drag to aim,',W/2,hy2+19*u);c.fillText(TEN?'let go to shoot. Watch the wind!':MOVE?'let go. Far targets score more!':'let go. Far balloons score more!',W/2,hy2+38*u)}
  if(state==='over'&&TIMED){c.font=`800 ${44*u}px ${FONT}`;c.textAlign='center';c.lineWidth=8*u;c.strokeStyle='#fff';c.strokeText("Time's up!",W/2,H*.42);c.fillStyle='#e8584a';c.fillText("Time's up!",W/2,H*.42)}
 }

 let raf,last=performance.now();
 function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;step(dt);render();if(!finished)raf=requestAnimationFrame(frame)}
 raf=requestAnimationFrame(frame);
 return {stop(){cancelAnimationFrame(raf);ro.disconnect();removeEventListener('keydown',onKey);removeEventListener('keyup',onKey);cv.remove()}};
}
window.HA_GAMES.archery={start:(b,a)=>start(b,a,'ten')};
window.HA_GAMES.archerymove={start:(b,a)=>start(b,a,'move')};
window.HA_GAMES.archeryballoons={start:(b,a)=>start(b,a,'bal')};
})();
