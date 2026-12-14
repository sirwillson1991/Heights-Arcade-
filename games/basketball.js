/* Heights Arcade: Basketball (bright flat cartoon). Flick to shoot, 60-second round. */
(function(){
window.HA_GAMES=window.HA_GAMES||{};
const ROUND=60, G=9.8, RB=0.12, RIM_R=0.23, RIM_Y=3.05, HZ=4.6, BOARD_Z=HZ+0.38;
const CAM_Z=-2.4, CAM_H=1.7, START_Y=0.85, ANGLE=60*Math.PI/180;
const C={court:'#f4c7a8',court2:'#8fd3c7',key:'#ffd7b0',line:'#fff6e6',ink:'#1d1840',ball:'#ff8a3d',ballHi:'#ffb36b',rim:'#e8584a',board:'#fff6e6',pole:'#4a4e69'};

window.HA_GAMES.basketball={start(box,api){
 const cv=document.createElement('canvas');box.appendChild(cv);const ctx=cv.getContext('2d');
 let W=0,H=0,F=0,HY=0,dpr=1;
 function resize(){dpr=Math.min(2,window.devicePixelRatio||1);W=box.clientWidth;H=box.clientHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);F=Math.min(H/0.86,W*2.2);HY=H*0.40}
 const ro=new ResizeObserver(resize);ro.observe(box);resize();
 const P=(x,y,z)=>{const dz=Math.max(0.3,z-CAM_Z);const s=F/dz;return {x:W/2+x*s,y:HY-(y-CAM_H)*s,s}};

 let state='count',t0=performance.now(),last=t0,timeLeft=ROUND,score=0,makes=0,shots=0,streak=0,best=api.best||0;
 let balls=[],ready=null,readyAt=0,pops=[],hoopX=0,hoopT=0,netSway=0,clouds=[[0.1,0.12,1],[0.55,0.07,0.8],[0.85,0.2,1.2]],flash=0,done=false,endAt=0,lastCount=4;
 function newBall(){const spread=makes<4?0:Math.min(0.42,0.12+makes*0.02);ready={x:(Math.random()*2-1)*spread,y:START_Y,z:0,vx:0,vy:0,vz:0,rot:0,spin:0,live:false,rimHit:false,scored:false,age:0,checked:false}}
 newBall();

 // ---- input ----
 let drag=null;
 function down(e){if(state!=='play'||!ready||drag)return;const r=cv.getBoundingClientRect();const x=e.clientX-r.left,y=e.clientY-r.top;
  if(y<H*0.35)return; drag={id:e.pointerId,pts:[{x,y,t:performance.now()}]};cv.setPointerCapture&&cv.setPointerCapture(e.pointerId)}
 function move(e){if(!drag||e.pointerId!==drag.id)return;const r=cv.getBoundingClientRect();drag.pts.push({x:e.clientX-r.left,y:e.clientY-r.top,t:performance.now()});if(drag.pts.length>40)drag.pts.shift();
  const a=drag.pts[0],b=drag.pts[drag.pts.length-1];if(a.y-b.y>H*0.28)release()}
 function release(){if(!drag)return;const pts=drag.pts;drag=null;if(!ready||pts.length<2)return;
  const end=pts[pts.length-1];let i=pts.length-1;while(i>0&&end.t-pts[i-1].t<110)i--;const st=pts[Math.max(0,i-1)];
  const dt=Math.max(0.016,(end.t-st.t)/1000),dx=end.x-st.x,dy=end.y-st.y;
  const up=(-dy/dt)/H; if(up<0.7||-dy<H*0.06)return;
  shoot(up,Math.atan2(dx,-dy))}
 function up(e){if(drag&&e.pointerId===drag.id)release()}
 cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>drag=null);

 function shoot(up,ang){
  const b=ready;ready=null;readyAt=performance.now()+450;shots++;
  // ideal launch speed to reach rim center from the ball
  const dz=HZ+0.04-b.z,dy=RIM_Y-b.y,c=Math.cos(ANGLE),tn=Math.tan(ANGLE);
  const vIdeal=Math.sqrt(G*dz*dz/(2*c*c*(dz*tn-dy)));
  // power: a wide "sweet zone" of flick speeds lands near the rim; very soft or very hard flicks miss
  const err=Math.log(up/2.0),SW=0.45;
  const k=Math.abs(err)<SW?err*0.015:Math.sign(err)*(SW*0.015+(Math.abs(err)-SW)*0.06);
  const v=vIdeal*(1+Math.max(-0.2,Math.min(0.2,k)));
  b.vz=v*c;b.vy=v*Math.sin(ANGLE);
  // aim: compare swipe direction with the on-screen direction from ball to hoop
  const pb=P(b.x,b.y,b.z),ph=P(hoopX,RIM_Y,HZ);const ideal=Math.atan2(ph.x-pb.x,pb.y-ph.y);
  const e=ang-ideal; const landX=hoopX+Math.tan(Math.max(-0.6,Math.min(0.6,e)))*1.25;
  const T=dz/b.vz; b.vx=(landX-b.x)/T;
  b.spin=-8;b.live=true;balls.push(b);api.sfx('swish');
 }

 // ---- physics ----
 function stepBall(b,dt){
  b.age+=dt;b.vy-=G*dt;const py=b.y,pz=b.z;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.rot+=b.spin*dt;
  // backboard
  if(pz+RB<=BOARD_Z&&b.z+RB>BOARD_Z&&Math.abs(b.x-hoopX)<0.9&&b.y>2.9-RB&&b.y<3.95+RB){b.z=BOARD_Z-RB;b.vz=-Math.abs(b.vz)*0.55;b.vx*=0.8;b.rimHit=true;api.sfx('bounce')}
  // rim (torus)
  const qx=b.x-hoopX,qz=b.z-HZ,d=Math.hypot(qx,qz)||1e-6;const nx=hoopX+qx/d*RIM_R,nz=HZ+qz/d*RIM_R;
  let ex=b.x-nx,ey=b.y-RIM_Y,ez=b.z-nz;const L=Math.hypot(ex,ey,ez);
  if(L<RB+0.012){ex/=L;ey/=L;ez/=L;const push=RB+0.012-L;b.x+=ex*push;b.y+=ey*push;b.z+=ez*push;
   const vn=b.vx*ex+b.vy*ey+b.vz*ez;if(vn<0){b.vx-=1.55*vn*ex;b.vy-=1.55*vn*ey;b.vz-=1.55*vn*ez;b.vx*=0.92;b.vz*=0.92;if(-vn>0.6)api.sfx('rim')}b.rimHit=true}
  // pole
  if(b.z>BOARD_Z+0.2&&b.z<BOARD_Z+0.5&&Math.abs(b.x-hoopX)<0.1+RB){b.vz=-Math.abs(b.vz)*0.4}
  // score: crossing rim plane downward inside the ring
  if(!b.scored&&py>=RIM_Y&&b.y<RIM_Y&&b.vy<0&&Math.hypot(b.x-hoopX,b.z-HZ)<RIM_R-RB*0.35){b.scored=true;made(b)}
  // floor
  if(b.y<RB){b.y=RB;if(b.vy<-0.8)api.sfx('bounce');b.vy=-b.vy*0.58;b.vx*=0.8;b.vz*=0.8;b.spin*=0.7}
 }
 function made(b){
  makes++;streak++;let pts=2,label='';const swish=!b.rimHit;
  if(swish){pts+=1;label='SWISH!'}
  const fire=streak>=3;if(fire)pts*=2;
  score+=pts;netSway=1;flash=fire?0.4:0.2;
  pop((fire?'ON FIRE ':'')+(label||'Nice!')+' +'+pts,fire?C.rim:C.ink);
  api.sfx(fire?'fire':'score');if(swish)api.sfx('swish');
  if(makes===8)pop('The hoop is moving!',C.ink,1);
 }
 function pop(text,color,slow){pops.push({text,color,t:0,life:slow?1.8:1.1})}

 // ---- drawing ----
 function poly(pts,fill){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
 function island(x,y,r,top){ // a little floating island in the distance
  ctx.fillStyle='#8a5a3c';ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.lineTo(x+r*0.25,y+r*0.9);ctx.lineTo(x-r*0.15,y+r*1.15);ctx.closePath();ctx.fill();
  ctx.fillStyle='#7a4a3a';ctx.beginPath();ctx.moveTo(x+r*0.1,y);ctx.lineTo(x+r,y);ctx.lineTo(x+r*0.25,y+r*0.9);ctx.closePath();ctx.fill();
  ctx.fillStyle=top||'#6bbf59';ctx.beginPath();ctx.ellipse(x,y,r*1.04,r*0.28,0,0,7);ctx.fill();
  ctx.fillStyle='#3ddc97';ctx.beginPath();ctx.arc(x-r*0.45,y-r*0.25,r*0.22,0,7);ctx.arc(x-r*0.2,y-r*0.32,r*0.16,0,7);ctx.fill()}
 function drawScene(now){
  const far=P(0,0,9.2).y;
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#5a4fa8');g.addColorStop(Math.max(0.05,far/H*0.6),'#c97aa0');g.addColorStop(Math.max(0.1,far/H*0.95),'#ff9a6b');g.addColorStop(Math.min(1,far/H*1.3),'#ffe1a6');g.addColorStop(1,'#ffe1a6');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // low golden sun with a soft halo
  const sx=W*0.78,sy=far-H*0.06,sr=Math.min(W,H)*0.07;const hg=ctx.createRadialGradient(sx,sy,sr*0.5,sx,sy,sr*4);hg.addColorStop(0,'rgba(255,243,176,.75)');hg.addColorStop(1,'rgba(255,243,176,0)');
  ctx.fillStyle=hg;ctx.fillRect(sx-sr*4,sy-sr*4,sr*8,sr*8);ctx.fillStyle='#fff3b0';ctx.beginPath();ctx.arc(sx,sy,sr,0,7);ctx.fill();
  // drifting pastel clouds
  for(const c of clouds){c[0]+=0.00002*c[2]*16;if(c[0]>1.2)c[0]=-0.2;const x=c[0]*W,y=c[1]*far*1.4,s=Math.min(W,H)*0.05*c[2];ctx.fillStyle=c[2]>1?'rgba(255,214,214,.9)':'rgba(255,246,230,.92)';
   ctx.beginPath();ctx.arc(x,y,s,0,7);ctx.arc(x+s*1.1,y+s*0.2,s*0.8,0,7);ctx.arc(x-s*1.1,y+s*0.25,s*0.7,0,7);ctx.rect(x-s*1.7,y+s*0.2,s*3.4,s*0.75);ctx.fill()}
  // neighbouring floating islands, bobbing gently
  const bob=Math.sin(performance.now()/1400);const u=Math.min(W,H);
  island(W*0.12,far-u*0.2+bob*3,u*0.075,'#6bbf59');island(W*0.9,far-u*0.3-bob*2,u*0.05,'#9b5de5');island(W*0.32,far-u*0.42+bob*2,u*0.035,'#5bc0eb');
  // rooftop: back parapet wall with planters, then the court
  const pw=0.55;poly([P(-30,pw,9.2),P(30,pw,9.2),P(30,0,9.2),P(-30,0,9.2)],'#e8a27a');poly([P(-30,pw+0.08,9.15),P(30,pw+0.08,9.15),P(30,pw,9.15),P(-30,pw,9.15)],'#fff6e6');
  for(const x of [-3.2,-1.9,1.9,3.2]){const a=P(x,pw+0.08,9.1),r=0.32*a.s;ctx.fillStyle='#c4704f';ctx.fillRect(a.x-r*0.7,a.y-r*0.9,r*1.4,r*0.9);ctx.fillStyle='#6bbf59';ctx.beginPath();ctx.arc(a.x,a.y-r*1.2,r*0.8,0,7);ctx.arc(a.x-r*0.5,a.y-r,r*0.5,0,7);ctx.arc(a.x+r*0.5,a.y-r,r*0.5,0,7);ctx.fill()}
  poly([P(-30,0,9.2),P(30,0,9.2),P(30,0,CAM_Z+0.31),P(-30,0,CAM_Z+0.31)],C.court);
  poly([P(-3.6,0,9.2),P(3.6,0,9.2),P(3.6,0,CAM_Z+0.31),P(-3.6,0,CAM_Z+0.31)],C.court2);
  poly([P(-0.95,0,BOARD_Z+0.3),P(0.95,0,BOARD_Z+0.3),P(0.95,0,0.4),P(-0.95,0,0.4)],C.key);
  ctx.strokeStyle=C.line;ctx.lineWidth=Math.max(2,F*0.004);
  const L=(a,b)=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()};
  L(P(-3.6,0,BOARD_Z+0.3),P(3.6,0,BOARD_Z+0.3));L(P(-0.95,0,0.4),P(0.95,0,0.4));L(P(-0.95,0,0.4),P(-0.95,0,BOARD_Z+0.3));L(P(0.95,0,0.4),P(0.95,0,BOARD_Z+0.3));
  ctx.beginPath();for(let i=0;i<=24;i++){const a=Math.PI+i/24*Math.PI,p=P(Math.cos(a)*0.9,0,0.4+Math.sin(a)*0.9);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)}ctx.stroke();
  ctx.beginPath();for(let i=0;i<=40;i++){const a=Math.PI*0.12+i/40*Math.PI*0.76,p=P(Math.cos(a)*-4.2,0,BOARD_Z-0.3-Math.sin(a)*4.6);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)}ctx.stroke();
 }
 function drawLights(){ // string lights draped across the rooftop
  const t=performance.now()/1000;
  for(const [z,y0,n] of [[7.5,4.4,13],[3.2,4.9,9]]){const pts=[];for(let i=0;i<=n;i++){const f=i/n,x=-4+8*f,y=y0-Math.sin(f*Math.PI)*0.7;pts.push(P(x,y,z))}
   ctx.strokeStyle='rgba(74,78,105,.8)';ctx.lineWidth=Math.max(1.5,pts[0].s*0.012);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
   pts.forEach((p,i)=>{if(!i||i===n)return;const r=Math.max(3.5,p.s*0.045),tw=0.75+0.25*Math.sin(t*2+i*1.7+z);const cols=['#fff3b0','#ffd7b0','#ffb36b','#ff8fa3'];
    const gl=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*4);gl.addColorStop(0,`rgba(255,236,170,${0.5*tw})`);gl.addColorStop(1,'rgba(255,236,170,0)');ctx.fillStyle=gl;ctx.fillRect(p.x-r*4,p.y-r*4,r*8,r*8);
    ctx.fillStyle=cols[i%4];ctx.beginPath();ctx.arc(p.x,p.y+r*0.6,r,0,7);ctx.fill()})}
 }
 function drawHoopBack(){
  // pole + board
  const pb=P(hoopX,0,BOARD_Z+0.45),pt=P(hoopX,3.4,BOARD_Z+0.45);ctx.fillStyle=C.pole;const pw=Math.max(6,0.12*pb.s);ctx.fillRect(pb.x-pw/2,pt.y,pw,pb.y-pt.y);
  ctx.fillStyle='rgba(42,22,54,.25)';ctx.beginPath();ctx.ellipse(pb.x,pb.y,pw*1.6,pw*0.4,0,0,7);ctx.fill();
  const a=P(hoopX-0.9,3.95,BOARD_Z),b=P(hoopX+0.9,2.9,BOARD_Z);ctx.fillStyle=C.board;ctx.strokeStyle=C.ink;ctx.lineWidth=Math.max(3,a.s*0.03);
  ctx.beginPath();ctx.roundRect?ctx.roundRect(a.x,a.y,b.x-a.x,b.y-a.y,a.s*0.04):ctx.rect(a.x,a.y,b.x-a.x,b.y-a.y);ctx.fill();ctx.stroke();
  const s1=P(hoopX-0.3,3.5,BOARD_Z),s2=P(hoopX+0.3,3.06,BOARD_Z);ctx.strokeStyle=C.rim;ctx.lineWidth=Math.max(3,a.s*0.035);ctx.strokeRect(s1.x,s1.y,s2.x-s1.x,s2.y-s1.y);
  // bracket
  const br=P(hoopX,RIM_Y,HZ+RIM_R),bb=P(hoopX,RIM_Y,BOARD_Z);ctx.strokeStyle=C.rim;ctx.lineWidth=Math.max(3,br.s*0.03);ctx.beginPath();ctx.moveTo(br.x,br.y);ctx.lineTo(bb.x,bb.y);ctx.stroke();
  rimArc(Math.PI,2*Math.PI);
 }
 function rimArc(a0,a1){ctx.strokeStyle=C.rim;const c=P(hoopX,RIM_Y,HZ);ctx.lineWidth=Math.max(4,c.s*0.045);ctx.lineCap='round';ctx.beginPath();for(let i=0;i<=20;i++){const a=a0+(a1-a0)*i/20,p=P(hoopX+Math.cos(a)*RIM_R,RIM_Y,HZ+Math.sin(a)*RIM_R);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)}ctx.stroke()}
 function drawNet(){
  const c=P(hoopX,RIM_Y,HZ);ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=Math.max(1.5,c.s*0.012);
  const sway=Math.sin(performance.now()/60)*netSway*0.05,n=10,drop=0.42;
  const top=[],bot=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;top.push(P(hoopX+Math.cos(a)*RIM_R,RIM_Y,HZ+Math.sin(a)*RIM_R));bot.push(P(hoopX+Math.cos(a)*RIM_R*0.55+sway,RIM_Y-drop-netSway*0.08,HZ+Math.sin(a)*RIM_R*0.55))}
  ctx.beginPath();for(let i=0;i<n;i++){const j=(i+1)%n;ctx.moveTo(top[i].x,top[i].y);ctx.lineTo(bot[j].x,bot[j].y);ctx.moveTo(top[j].x,top[j].y);ctx.lineTo(bot[i].x,bot[i].y)}
  for(let i=0;i<=n;i++){const p=bot[i%n];i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)}ctx.stroke();
 }
 function drawBall(b,shadow){
  const p=P(b.x,b.y,b.z),r=RB*p.s;
  if(shadow){const s=P(b.x,0,b.z);ctx.fillStyle='rgba(42,22,54,.22)';ctx.beginPath();ctx.ellipse(s.x,s.y,r*Math.max(.3,1-b.y/5),r*0.3*Math.max(.3,1-b.y/5),0,0,7);ctx.fill()}
  if(streak>=3&&b.live&&!b.scored){ctx.fillStyle='rgba(255,163,0,.55)';for(let i=1;i<5;i++){const q=P(b.x-b.vx*0.02*i,b.y-b.vy*0.02*i,b.z-b.vz*0.02*i);ctx.beginPath();ctx.arc(q.x,q.y,r*(1-i*0.17),0,7);ctx.fill()}}
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(b.rot);
  ctx.fillStyle=C.ball;ctx.strokeStyle=C.ink;ctx.lineWidth=Math.max(2,r*0.09);ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();
  ctx.fillStyle=C.ballHi;ctx.beginPath();ctx.arc(-r*0.35,-r*0.35,r*0.32,0,7);ctx.fill();
  ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.moveTo(0,-r);ctx.lineTo(0,r);
  ctx.moveTo(-r*0.7,-r*0.7);ctx.quadraticCurveTo(-r*0.25,0,-r*0.7,r*0.7);ctx.moveTo(r*0.7,-r*0.7);ctx.quadraticCurveTo(r*0.25,0,r*0.7,r*0.7);ctx.stroke();ctx.restore();
 }
 function hud(){
  const fs=Math.max(22,Math.min(44,W*0.07));ctx.textBaseline='top';
  ctx.font=`800 ${fs}px "Baloo 2",sans-serif`;ctx.fillStyle=C.ink;ctx.textAlign='left';ctx.fillText(score,16,10);
  ctx.font=`700 ${fs*0.38}px Nunito,sans-serif`;ctx.fillText('POINTS'+(best?'  ·  BEST '+best:''),18,10+fs*1.0);
  ctx.textAlign='right';ctx.font=`800 ${fs}px "Baloo 2",sans-serif`;const tl=Math.ceil(timeLeft);ctx.fillStyle=tl<=10&&state==='play'?C.rim:C.ink;ctx.fillText('0:'+String(Math.max(0,tl)).padStart(2,'0'),W-16,10);
  if(streak>=3){ctx.font=`800 ${fs*0.45}px "Baloo 2",sans-serif`;ctx.fillStyle=C.rim;ctx.fillText('ON FIRE x2',W-16,10+fs*1.05)}
  ctx.textAlign='center';
  for(const p of pops){const a=1-p.t/p.life;ctx.globalAlpha=Math.max(0,a);ctx.font=`800 ${fs*0.8}px "Baloo 2",sans-serif`;ctx.fillStyle=p.color;ctx.strokeStyle='#fff';ctx.lineWidth=6;const y=H*0.22-p.t*40;ctx.strokeText(p.text,W/2,y);ctx.fillText(p.text,W/2,y)}
  ctx.globalAlpha=1;
  if(state==='count'){const n=Math.ceil(3-(performance.now()-t0)/1000);ctx.font=`800 ${fs*3}px "Baloo 2",sans-serif`;ctx.fillStyle=C.ink;ctx.strokeStyle='#fff';ctx.lineWidth=10;ctx.textBaseline='middle';const s=n>0?n:'GO!';ctx.strokeText(s,W/2,H*0.5);ctx.fillText(s,W/2,H*0.5)}
  if(state==='play'&&shots===0){ctx.font=`800 ${fs*0.6}px "Baloo 2",sans-serif`;ctx.fillStyle=C.ink;ctx.textBaseline='bottom';const a=0.6+0.4*Math.sin(performance.now()/250);ctx.globalAlpha=a;ctx.fillText('Flick the ball up toward the hoop',W/2,H-16);ctx.globalAlpha=1}
  if(state==='end'){ctx.font=`800 ${fs*2}px "Baloo 2",sans-serif`;ctx.fillStyle=C.rim;ctx.strokeStyle='#fff';ctx.lineWidth=10;ctx.textBaseline='middle';ctx.strokeText('TIME!',W/2,H*0.45);ctx.fillText('TIME!',W/2,H*0.45)}
  if(flash>0){ctx.fillStyle=`rgba(255,207,64,${flash*0.6})`;ctx.fillRect(0,0,W,H)}
 }

 // ---- loop ----
 let raf=0;
 function frame(now){
  raf=requestAnimationFrame(frame);
  const dt=Math.min(0.033,(now-last)/1000);last=now;
  if(state==='count'){const n=Math.ceil(3-(now-t0)/1000);if(n!==lastCount){lastCount=n;api.sfx(n>0?'tick':'go')}if(now-t0>3000){state='play'}}
  if(state==='play'){timeLeft-=dt;if(timeLeft<=0){timeLeft=0;state='end';endAt=now+1800;ready=null;drag=null}}
  if(makes>=8){hoopT+=dt*(makes>=18?1.6:1);hoopX=Math.sin(hoopT)*(makes>=18?0.55:0.4)}
  if(!ready&&state==='play'&&now>readyAt)newBall();
  for(const b of balls){for(let i=0;i<4;i++)stepBall(b,dt/4)}
  balls=balls.filter(b=>{const gone=b.age>3.2||b.z>BOARD_Z+2||Math.abs(b.x)>6||(b.y<=RB+0.001&&Math.abs(b.vy)<0.5&&b.age>1);if(gone&&!b.scored){streak=0}return !gone});
  netSway=Math.max(0,netSway-dt*1.4);flash=Math.max(0,flash-dt);
  pops.forEach(p=>p.t+=dt);pops=pops.filter(p=>p.t<p.life);
  if(state==='end'&&now>endAt&&!done&&!balls.some(b=>b.live&&!b.scored&&b.age<3)){done=true;cancelAnimationFrame(raf);draw();api.finish(score,`${makes} of ${shots} shots made`);return}
  draw();
 }
 function draw(){
  drawScene();drawLights();
  const near=b=>b.y<RIM_Y&&Math.hypot(b.x-hoopX,b.z-HZ)<RIM_R+RB&&b.scored;
  const behind=balls.filter(b=>b.z>HZ||near(b)),front=balls.filter(b=>!(b.z>HZ||near(b)));
  drawHoopBack();
  for(const b of behind)drawBall(b,true);
  drawNet();rimArc(0,Math.PI);
  for(const b of front)drawBall(b,true);
  if(ready)drawBall(ready,true);
  hud();
 }
 raf=requestAnimationFrame(frame);
 return {stop(){cancelAnimationFrame(raf);ro.disconnect();cv.remove()}};
}};
})();
