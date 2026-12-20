/* Heights Arcade: Gnome Crossing (flat pastel storybook hopper).
   Tap to hop forward, swipe left / right / down to step sideways or back. Arrow keys or WASD on a computer.
   Cross meadows, forest paths full of critters, brooks (ride logs, hop lily pads) and sleepy bear dens.
   Pink bouncy mushrooms spring you two rows ahead. Dawdle and the owl scoops you up.
   Score = rows hopped forward + 3 per acorn. */
(function(){
window.HA_GAMES=window.HA_GAMES||{};
const COLS=9,ACORN=3;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,f)=>{const A=hex(a),B=hex(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*f).toString(16).padStart(2,'0')).join('')};
const rnd=(a,b)=>a+Math.random()*(b-a);
const ri=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const circ=(c,x,y,r,col)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,7);c.fillStyle=col;c.fill()};
const ell=(c,x,y,rx,ry,col,rot=0)=>{c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,7);c.fillStyle=col;c.fill()};
const poly=(c,pts,col)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=col;c.fill()};
const rr=(c,x,y,w,h,r)=>{r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
const rrf=(c,x,y,w,h,r,col)=>{rr(c,x,y,w,h,r);c.fillStyle=col;c.fill()};

/* zones change every 60 rows */
const ZONES=[
 {name:'Morning Meadow',grass:'#a8e6a1',grass2:'#9adb94',path:'#e9cfa4',path2:'#dcbd8c',water:'#7fd0f0',water2:'#a6e2f7',moss:'#8fcf8a',tree:'#6cc79c',bg:'#bfe9b8',dark:0},
 {name:'Mushroom Woods',grass:'#9fd6a0',grass2:'#8fca92',path:'#e4c39c',path2:'#d3ae84',water:'#76c6e8',water2:'#9dd9f2',moss:'#7fbf86',tree:'#4fae86',bg:'#a9d9b0',dark:.08},
 {name:'Golden Glen',grass:'#e3d27f',grass2:'#d8c26e',path:'#efc79a',path2:'#e0b07e',water:'#86c3e6',water2:'#ace0f5',moss:'#c9b96a',tree:'#f0a35e',bg:'#f3dc95',dark:0},
 {name:'Firefly Night',grass:'#6fae8f',grass2:'#62a083',path:'#c9ab8c',path2:'#b89a7c',water:'#4f86b8',water2:'#6fa4d0',moss:'#5c9a7c',tree:'#3f8a74',bg:'#5f9a80',dark:.5}
];
const zoneAt=r=>ZONES[Math.min(ZONES.length-1,Math.max(0,Math.floor(r/60)))];

window.HA_GAMES.gnome={start(box,api){
 const cv=document.createElement('canvas');cv.style.cssText='display:block;width:100%;height:100%;touch-action:none';box.appendChild(cv);const ctx=cv.getContext('2d');
 let W=1,H=1,dpr=1;
 function resize(){dpr=Math.min(2,window.devicePixelRatio||1);W=Math.max(1,box.clientWidth);H=Math.max(1,box.clientHeight);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 const ro=new ResizeObserver(resize);ro.observe(box);resize();
 const tone=(...a)=>{try{api.tone&&api.tone(...a)}catch(e){}};
 const sfx=n=>{try{api.sfx&&api.sfx(n)}catch(e){}};
 const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;

 /* ---------- world ---------- */
 let rows,genTo,sc,mode,t,best=api.best||0,P,cam,camT,maxRow,acorns,deadT,done,death,banner,bannerTxt,parts,queue,zoneIdx,started;
 function reset(){
  rows={};genTo=-8;sc=4;mode='ready';t=0;maxRow=0;acorns=0;deadT=0;done=false;death=null;banner=0;bannerTxt='';parts=[];queue=[];zoneIdx=0;started=false;
  P={c:4,r:0,x:4,fx:4,fr:0,tx:4,tr:0,hop:0,dir:0,log:null,logOff:0,squash:0,bounce:0};
  cam=-4;camT=-4;
  gen(60);
 }
 const diff=r=>Math.min(1,Math.max(0,r)/220);
 function addBlockers(row,n,avoid){
  const free=[];for(let c=0;c<COLS;c++)if(!avoid.includes(c))free.push(c);
  for(let i=0;i<n&&free.length;i++){const k=Math.floor(Math.random()*free.length),c=free.splice(k,1)[0];row.block[c]=pick(['tree','tree','stump','rock','shroom','bush'])}
 }
 function makeRow(r,type){
  const row={r,type,block:{},acorn:{},bounce:{},movers:[],speed:0,dir:1};
  if(type==='meadow'){
   const ns=r<4?sc:Math.max(1,Math.min(7,sc+ri(-1,1)));
   const avoid=[];for(let c=Math.min(sc,ns);c<=Math.max(sc,ns);c++)avoid.push(c);
   if(r<=0){for(let c=0;c<COLS;c++)if(c<2||c>6)row.block[c]='tree'}
   else if(r>2)addBlockers(row,ri(1,3),avoid);
   sc=ns;
  }else if(type==='path'){
   const d=diff(r),kind=pick(r<20?['hedgehog','hedgehog','deer']:['hedgehog','deer','badger','deer','hedgehog']);
   const len=kind==='badger'?2.2:kind==='deer'?1.5:1;
   const base=kind==='deer'?2.2:kind==='badger'?.9:1.3;
   row.dir=Math.random()<.5?1:-1;row.speed=(base+rnd(0,.6))*(1+d*.9);
   const gap=Math.max(1.6,rnd(2.6,4.6)-d*1.4)+len,L=COLS+6,n=Math.max(1,Math.floor(L/gap));row.L=L;
   const off=rnd(0,L);for(let i=0;i<n;i++)row.movers.push({k:kind,len,p:off+i*L/n+rnd(-.3,.3)});
  }else if(type==='log'){
   const d=diff(r),len=pick([1,2,2,3,3]);row.dir=Math.random()<.5?1:-1;row.speed=rnd(.8,1.4)*(1+d*.6);
   const L=COLS+5,gap=len+rnd(1.2,2.2)+d*.8,n=Math.max(2,Math.floor(L/gap));row.L=L;
   const off=rnd(0,L);for(let i=0;i<n;i++)row.movers.push({k:len===1?'leaf':'log',len,p:off+i*L/n});
  }else if(type==='lily'){
   row.pads={};row.pads[sc]=1;const n=ri(2,4);for(let i=0;i<n;i++)row.pads[ri(0,COLS-1)]=1;
  }else if(type==='bear'){
   row.side=Math.random()<.5?0:1;row.phase='sleep';row.pt=rnd(1.5,4);row.bx=row.side?COLS-2:0;row.speed=6+diff(r)*3;
   sc=Math.max(2,Math.min(6,sc));
  }
  if((type==='meadow'||type==='path')&&r>3&&Math.random()<.22){const c=ri(0,COLS-1);if(!row.block[c])row.acorn[c]=1}
  rows[r]=row;
  // a bouncy mushroom two rows back, if this row is solid ground and the landing cell is free
  const b=rows[r-2],m=rows[r-1];
  if(r>12&&b&&b.type==='meadow'&&m&&m.type!=='lily'&&(type==='meadow'||type==='path')&&Math.random()<.3){
   const opts=[];for(let c=1;c<COLS-1;c++)if(!b.block[c]&&!row.block[c]&&!b.acorn[c])opts.push(c);if(opts.length)b.bounce[pick(opts)]=1}
 }
 function gen(to){
  while(genTo<to){
   const r=genTo+1;
   if(r<=3){makeRow(r,'meadow');genTo=r;continue}
   const d=diff(r),roll=Math.random();
   if(roll<.42){const n=ri(1,2+Math.round(d*3));for(let i=0;i<n;i++)makeRow(genTo+1+i,'path');genTo+=n}
   else if(roll<.72){const n=ri(1,2+Math.round(d*2));let last='';for(let i=0;i<n;i++){const ty=last==='lily'||Math.random()<.7?'log':'lily';makeRow(genTo+1+i,ty);last=ty}genTo+=n}
   else if(roll<.82&&r>20){makeRow(r,'bear');genTo=r}
   else{const n=ri(1,2);for(let i=0;i<n;i++)makeRow(genTo+1+i,'meadow');genTo+=n;continue}
   makeRow(genTo+1,'meadow');genTo++;
  }
 }
 const rowAt=r=>rows[r]||{type:'meadow',block:{},acorn:{},bounce:{},movers:[]};
 const mx=(row,m)=>{const L=row.L,p=((m.p+row.dir*row.speed*t)%L+L)%L;return p-3};// left edge of mover in columns
 function bearSpan(row){return [row.bx,row.bx+2]}
 function solid(r,c){const row=rowAt(r);if(c<0||c>COLS-1)return true;if(row.block[c])return true;
  if(row.type==='bear'&&row.phase==='sleep'){const [a,b]=bearSpan(row);if(c+.5>a&&c+.5<b)return true}return false}

 /* ---------- input ---------- */
 function tryMove(dc,dr){
  if(mode==='dead')return;
  if(mode==='ready'){mode='play';started=true}
  if(P.hop>0){if(queue.length<1)queue.push([dc,dr]);return}
  const fromRow=rowAt(P.r);
  let nc=fromRow.type==='log'&&P.log?Math.round(P.x)+dc:P.c+dc;const nr=P.r+dr;
  if(fromRow.type==='log'&&P.log&&dr===0){nc=P.x+dc}
  if(dr<0&&nr<cam-.2){bump();return}
  if(nc<-.45||nc>COLS-.55){bump();return}
  const tr=rowAt(nr);
  if(tr.type!=='log'&&solid(nr,Math.round(nc))){bump();P.dir=dc<0?-1:dc>0?1:P.dir;return}
  P.fx=P.x;P.fr=P.r;P.tx=tr.type==='log'?nc:Math.round(nc);P.tr=nr;P.hop=.001;P.dir=dc<0?-1:dc>0?1:P.dir;P.log=null;
  tone(560+Math.random()*80,.06,'triangle',.07,260);
 }
 function bump(){P.squash=.18;tone(180,.06,'sine',.12,-60)}
 let ps=null;
 const pd=e=>{e.preventDefault();ps={x:e.clientX,y:e.clientY,id:e.pointerId}};
 const pu=e=>{if(!ps||e.pointerId!==ps.id)return;const dx=e.clientX-ps.x,dy=e.clientY-ps.y;ps=null;
  if(mode==='dead')return;
  const D=Math.hypot(dx,dy);if(D<22)return tryMove(0,1);
  if(Math.abs(dx)>Math.abs(dy))tryMove(dx>0?1:-1,0);else tryMove(0,dy<0?1:-1)};
 cv.addEventListener('pointerdown',pd);addEventListener('pointerup',pu);addEventListener('pointercancel',()=>{ps=null});
 const KEYS={ArrowUp:[0,1],w:[0,1],W:[0,1],' ':[0,1],ArrowDown:[0,-1],s:[0,-1],S:[0,-1],ArrowLeft:[-1,0],a:[-1,0],A:[-1,0],ArrowRight:[1,0],d:[1,0],D:[1,0]};
 const kd=e=>{const k=KEYS[e.key];if(!k||e.repeat)return;e.preventDefault();tryMove(k[0],k[1])};
 addEventListener('keydown',kd);

 /* ---------- rules ---------- */
 function land(){
  const row=rowAt(P.r);
  P.c=Math.round(P.tx);P.x=P.tx;P.squash=.12;
  if(row.type==='log'){
   const on=row.movers.find(m=>{const a=mx(row,m);return P.x+.5>a+.05&&P.x+.5<a+m.len-.05});
   if(!on)return die('splash');P.log=on;P.logOff=P.x-mx(row,on);tone(300,.05,'sine',.08);
  }else if(row.type==='lily'){
   if(!row.pads[P.c])return die('splash');tone(420,.05,'sine',.08);
  }
  if(row.acorn[P.c]){delete row.acorn[P.c];acorns++;sfx('score');burst(P.c+.5,P.r,'#c98a4a',8)}
  if(P.r>maxRow){maxRow=P.r;const z=Math.min(ZONES.length-1,Math.floor(maxRow/60));if(z!==zoneIdx){zoneIdx=z;banner=2.4;bannerTxt=ZONES[z].name;tone(523,.12,'triangle',.1);tone(784,.2,'triangle',.1,0,.1)}}
  if(row.bounce[P.c]){P.bounce=.25;tone(380,.18,'sine',.14,500);burst(P.c+.5,P.r,'#ff7aa8',10);
   setTimeout(()=>{if(mode!=='play')return;const t2=P.r+2;if(solid(t2,P.c))return;P.fx=P.x;P.fr=P.r;P.tx=P.c;P.tr=t2;P.hop=.001;P.big=true},130)}
  if(queue.length&&mode==='play'){const q=queue.shift();setTimeout(()=>tryMove(q[0],q[1]),0)}
 }
 function die(kind){if(mode==='dead')return;mode='dead';death={kind,t:0,x:P.x,r:P.r};deadT=0;queue=[];
  if(kind==='splash'){sfx('swish');tone(200,.3,'sine',.12,-120);burst(P.x+.5,P.r,'#ffffff',14)}
  else if(kind==='owl'){tone(392,.25,'sine',.14,0);tone(330,.35,'sine',.14,0,.3)}
  else{sfx('hit');tone(150,.25,'square',.08,-80);burst(P.x+.5,P.r,'#ffe08a',10)}
  if(navigator.vibrate)try{navigator.vibrate(60)}catch(e){}
 }
 function burst(x,r,col,n){for(let i=0;i<n;i++){const a=rnd(0,7),s=rnd(1.2,3.2);parts.push({x,r:r+.5,vx:Math.cos(a)*s,vy:Math.sin(a)*s+2,life:rnd(.4,.8),col})}}
 const score=()=>maxRow+acorns*ACORN;

 function step(dt){
  t+=dt;
  gen(Math.ceil(cam+H/Math.max(1,tile())+30));
  // bears
  for(const k in rows){const row=rows[k];if(row.type!=='bear')continue;row.pt-=dt;
   if(row.phase==='sleep'&&row.pt<=0){row.phase='wake';row.pt=.9;if(Math.abs(row.r-P.r)<6)tone(140,.3,'sawtooth',.05,40)}
   else if(row.phase==='wake'&&row.pt<=0){row.phase='roll'}
   else if(row.phase==='roll'){const tgt=row.side?0:COLS-2;row.bx+=Math.sign(tgt-row.bx)*row.speed*dt;
    if((row.side&&row.bx<=0)||(!row.side&&row.bx>=COLS-2)){row.bx=tgt;row.side=1-row.side;row.phase='sleep';row.pt=rnd(2.2,4.5)-diff(row.r)*1.2}}}
  // hop
  if(P.hop>0){P.hop+=dt/(P.big?.34:.13);
   if(P.hop>=1){P.hop=0;P.r=P.tr;P.big=false;if(mode==='play')land()}}
  // riding a log
  const row=rowAt(P.r);
  if(mode==='play'&&P.hop===0&&row.type==='log'&&P.log){P.x=mx(row,P.log)+P.logOff;P.c=Math.round(P.x);if(P.x<-.6||P.x>COLS-.4)die('splash')}
  // critters + rolling bears
  if(mode==='play'){
   const pr=P.hop>.5||P.hop===0?(P.hop>0?P.tr:P.r):P.fr,px=P.hop>0?P.fx+(P.tx-P.fx)*P.hop:P.x,cr=rowAt(pr);
   if(cr.type==='path')for(const m of cr.movers){const a=mx(cr,m);if(px+.5+.28>a+.08&&px+.5-.28<a+m.len-.08){die('bonk');break}}
   if(cr.type==='bear'&&cr.phase==='roll'){const [a,b]=bearSpan(cr);if(px+.5+.3>a+.1&&px+.5-.3<b-.1)die('bear')}
  }
  // camera: follows the gnome and creeps forward once you start; fall off the bottom and the owl gets you
  const tl=tile(),vis=H/tl;
  camT=Math.max(camT,P.r-Math.min(4.5,vis*.28));
  if(started&&mode==='play')camT+=(.32+Math.min(.55,maxRow/320))*dt;
  cam+=(camT-cam)*Math.min(1,dt*4);
  if(mode==='play'&&P.hop===0&&P.r<cam-.8)die('owl');
  if(mode==='dead'){deadT+=dt;death.t+=dt;
   if(deadT>1.6&&!done){done=true;const sc2=score();if(sc2>best)best=sc2;
    api.finish(sc2,`${maxRow} row${maxRow===1?'':'s'} · ${acorns} acorn${acorns===1?'':'s'} · ${death.kind==='splash'?'fell in the brook':death.kind==='owl'?'the owl carried you home':death.kind==='bear'?'a bear rolled over':'bumped by a critter'}`)}}
  for(const p of parts){p.x+=p.vx*dt;p.r+=p.vy*dt;p.vy-=6*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);
  if(banner>0)banner-=dt;if(P.squash>0)P.squash-=dt;if(P.bounce>0)P.bounce-=dt;
 }

 /* ---------- drawing ---------- */
 const tile=()=>Math.max(18,Math.min(W/COLS,H/10.5,72));
 let T,OX;
 const X=c=>OX+c*T, Y=r=>H-(r-cam+1)*T;// top edge of row r
 function treeS(c,x,y,s,col){ell(c,x,y+s*.05,s*.42,s*.14,'rgba(0,0,0,.12)');c.fillStyle='#8a5a3c';c.fillRect(x-s*.08,y-s*.35,s*.16,s*.38);circ(c,x,y-s*.62,s*.42,col);circ(c,x-s*.12,y-s*.75,s*.18,mix(col,'#ffffff',.22));circ(c,x+s*.2,y-s*.5,s*.2,mix(col,'#000000',.08))}
 function blocker(c,k,x,y,s,z){// x,y = cell centre-bottom
  if(k==='tree')treeS(c,x,y,s*1.15,z.tree);
  else if(k==='stump'){ell(c,x,y,s*.34,s*.12,'rgba(0,0,0,.12)');rrf(c,x-s*.28,y-s*.38,s*.56,s*.4,s*.06,'#9b6a48');ell(c,x,y-s*.38,s*.28,s*.1,'#e7c08e');ell(c,x,y-s*.38,s*.14,s*.05,'#c99b6a')}
  else if(k==='rock'){ell(c,x,y,s*.36,s*.12,'rgba(0,0,0,.12)');poly(c,[[x-s*.36,y],[x-s*.26,y-s*.36],[x+s*.08,y-s*.44],[x+s*.36,y-s*.16],[x+s*.32,y]],'#c4bcc9');poly(c,[[x+s*.08,y-s*.44],[x+s*.36,y-s*.16],[x+s*.32,y],[x+s*.05,y]],'#a59cae')}
  else if(k==='bush'){ell(c,x,y,s*.4,s*.12,'rgba(0,0,0,.12)');circ(c,x-s*.18,y-s*.2,s*.22,mix(z.tree,'#000000',.05));circ(c,x+s*.16,y-s*.22,s*.24,z.tree);circ(c,x,y-s*.36,s*.22,mix(z.tree,'#ffffff',.15));for(const [a,b] of [[-.2,-.3],[.15,-.4],[.22,-.15],[-.05,-.12]])circ(c,x+a*s,y+b*s,s*.05,'#ff8fab')}
  else if(k==='shroom'){ell(c,x,y,s*.34,s*.1,'rgba(0,0,0,.12)');rrf(c,x-s*.1,y-s*.36,s*.2,s*.36,s*.06,'#fff3e2');c.beginPath();c.ellipse(x,y-s*.36,s*.36,s*.26,0,Math.PI,0);c.fillStyle='#e8584a';c.fill();for(const [a,b,r] of [[-.18,-.44,.06],[.08,-.52,.05],[.2,-.42,.045]])circ(c,x+a*s,y+b*s,r*s,'#fff');
   rrf(c,x+s*.18,y-s*.16,s*.08,s*.16,s*.03,'#fff3e2');c.beginPath();c.ellipse(x+s*.22,y-s*.16,s*.14,s*.1,0,Math.PI,0);c.fillStyle='#ff9a6b';c.fill()}
 }
 function gnome(c,x,y,s,dir,sq,lift){// x,y centre-bottom
  const k=1+sq,h=1/k;c.save();c.translate(x,y);c.scale(k,h);
  if(!lift)ell(c,0,0,s*.24,s*.08,'rgba(0,0,0,.18)');
  c.translate(0,-lift);
  rrf(c,-s*.15,-s*.1,s*.12,s*.1,s*.04,'#5e3a26');rrf(c,s*.03,-s*.1,s*.12,s*.1,s*.04,'#5e3a26');// boots
  c.beginPath();c.moveTo(-s*.2,-s*.08);c.quadraticCurveTo(-s*.22,-s*.38,0,-s*.42);c.quadraticCurveTo(s*.22,-s*.38,s*.2,-s*.08);c.closePath();c.fillStyle='#5b8fd9';c.fill();// tunic
  rrf(c,-s*.19,-s*.17,s*.38,s*.05,s*.02,'#5e3a26');circ(c,0,-s*.145,s*.025,'#ffd36b');
  circ(c,0,-s*.5,s*.14,'#ffd9c2');// face
  c.beginPath();c.moveTo(-s*.15,-s*.5);c.quadraticCurveTo(-s*.16,-s*.22,0,-s*.2);c.quadraticCurveTo(s*.16,-s*.22,s*.15,-s*.5);c.quadraticCurveTo(0,-s*.42,-s*.15,-s*.5);c.fillStyle='#ffffff';c.fill();// beard
  circ(c,dir*s*.02,-s*.48,s*.055,'#f2948a');// nose
  circ(c,-s*.055+dir*s*.03,-s*.56,s*.018,'#2a1a2e');circ(c,s*.055+dir*s*.03,-s*.56,s*.018,'#2a1a2e');
  const tip=dir*s*.18;c.beginPath();c.moveTo(-s*.17,-s*.58);c.quadraticCurveTo(-s*.1,-s*.95,tip,-s*1.02);c.quadraticCurveTo(s*.1,-s*.85,s*.17,-s*.58);c.closePath();c.fillStyle='#e8584a';c.fill();// hat
  c.beginPath();c.moveTo(s*.02,-s*.6);c.quadraticCurveTo(s*.09,-s*.82,tip,-s*1.02);c.quadraticCurveTo(s*.12,-s*.8,s*.17,-s*.58);c.closePath();c.fillStyle='#c94337';c.fill();
  rrf(c,-s*.18,-s*.62,s*.36,s*.06,s*.03,'#ffd36b');
  c.restore();
 }
 function critter(c,m,x,y,s,dir){// x = left edge px, y = row bottom
  const w=m.len*s,cx=x+w/2,wob=Math.sin(t*14+m.p)*s*.03;
  ell(c,cx,y-s*.06,w*.42,s*.1,'rgba(0,0,0,.14)');
  c.save();c.translate(cx,y-s*.08);c.scale(dir,1);
  if(m.k==='hedgehog'){c.beginPath();c.ellipse(0,-s*.18+wob,s*.36,s*.24,0,Math.PI,0);c.fillStyle='#8a6146';c.fill();for(let i=-3;i<=3;i++){poly(c,[[i*s*.09,-s*.38+wob],[i*s*.09+s*.05,-s*.48+wob],[i*s*.09+s*.1,-s*.36+wob]],'#6e4a34')}ell(c,s*.32,-s*.14+wob,s*.12,s*.09,'#f0d2b0');circ(c,s*.42,-s*.15+wob,s*.035,'#2a1a2e');circ(c,s*.3,-s*.2+wob,s*.022,'#2a1a2e');rrf(c,-s*.2,-s*.04,s*.08,s*.06,s*.02,'#6e4a34');rrf(c,s*.12,-s*.04,s*.08,s*.06,s*.02,'#6e4a34')}
  else if(m.k==='deer'){const L=w*.5;const leg=Math.sin(t*16+m.p)*s*.06;for(const lx of [-L*.6,-L*.35,L*.35,L*.6])rrf(c,lx-s*.03,-s*.3,s*.06,s*.3+(lx>0?leg:-leg),s*.02,'#b9835a');ell(c,0,-s*.38,L*.8,s*.17,'#d9a067');for(const dx of [-.2,0,.2])circ(c,dx*L,-s*.42,s*.03,'#fff3e2');rrf(c,L*.6,-s*.7,s*.12,s*.34,s*.05,'#d9a067');ell(c,L*.78,-s*.72,s*.16,s*.1,'#d9a067');circ(c,L*.9,-s*.72,s*.035,'#2a1a2e');circ(c,L*.74,-s*.76,s*.025,'#2a1a2e');c.strokeStyle='#8a5a3c';c.lineWidth=s*.035;c.lineCap='round';c.beginPath();c.moveTo(L*.68,-s*.8);c.lineTo(L*.6,-s*.98);c.lineTo(L*.52,-s*1.04);c.moveTo(L*.6,-s*.98);c.lineTo(L*.66,-s*1.06);c.moveTo(L*.76,-s*.8);c.lineTo(L*.8,-s*.98);c.lineTo(L*.88,-s*1.04);c.stroke();ell(c,-L*.8,-s*.46,s*.06,s*.05,'#fff3e2')}
  else if(m.k==='badger'){const L=w*.5;// badger pushing a wheelbarrow of pumpkins
   circ(c,L*.55,-s*.1,s*.1,'#5e3a26');poly(c,[[L*.05,-s*.2],[L*.95,-s*.2],[L*.8,-s*.45],[L*.05,-s*.45]],'#7aa7d9');for(const [a,col] of [[.3,'#ff9a3c'],[.62,'#ffb04a'],[.46,'#ff8a2c']])circ(c,L*a,-s*.5,s*.13,col);rrf(c,L*.44,-s*.68,s*.04,s*.08,s*.02,'#4a8a3a');
   c.strokeStyle='#5e3a26';c.lineWidth=s*.04;c.beginPath();c.moveTo(L*.05,-s*.3);c.lineTo(-L*.3,-s*.38);c.stroke();
   ell(c,-L*.55,-s*.28,L*.35,s*.2,'#8f8a96');ell(c,-L*.32,-s*.38,s*.16,s*.13,'#8f8a96');poly(c,[[-L*.38,-s*.46],[-L*.18,-s*.36],[-L*.38,-s*.3]],'#ffffff');circ(c,-L*.26,-s*.4,s*.03,'#2a1a2e');circ(c,-L*.18,-s*.36,s*.035,'#2a1a2e');
   const lg=Math.sin(t*12+m.p)*s*.04;rrf(c,-L*.7,-s*.12,s*.08,s*.12+lg,s*.03,'#5f5a66');rrf(c,-L*.45,-s*.12,s*.08,s*.12-lg,s*.03,'#5f5a66')}
  c.restore();
 }
 function bear(c,row,y,s){
  const x=X(row.bx),w=2*s,cx=x+w/2;ell(c,cx,y-s*.08,w*.46,s*.14,'rgba(0,0,0,.15)');
  if(row.phase==='roll'){const a=t*row.speed*2*(row.side?-1:1);c.save();c.translate(cx,y-s*.45);c.rotate(a);circ(c,0,0,s*.45,'#9b6a48');circ(c,s*.18,-s*.12,s*.12,'#c99b6a');circ(c,-s*.2,s*.1,s*.09,'#7a4f34');circ(c,s*.05,s*.25,s*.08,'#7a4f34');c.restore();
   for(let i=0;i<3;i++)circ(c,cx-(row.side?-1:1)*s*(.6+i*.25),y-s*.12,s*(.06-i*.015),'rgba(255,255,255,.6)');return}
  const br=row.phase==='wake'?0:Math.sin(t*2)*s*.02,f=row.side?-1:1;
  ell(c,cx,y-s*.3+br,w*.42,s*.3,'#9b6a48');ell(c,cx-f*s*.1,y-s*.36+br,w*.28,s*.14,'#b07c56');
  const hx=cx+f*w*.36;circ(c,hx,y-s*.34,s*.24,'#9b6a48');circ(c,hx+f*s*.03,y-s*.58,s*.08,'#9b6a48');circ(c,hx-f*s*.14,y-s*.5,s*.08,'#9b6a48');ell(c,hx+f*s*.12,y-s*.28,s*.1,s*.07,'#e7c08e');circ(c,hx+f*s*.19,y-s*.3,s*.035,'#2a1a2e');
  if(row.phase==='wake'){circ(c,hx,y-s*.38,s*.03,'#2a1a2e');circ(c,hx+f*s*.08,y-s*.4,s*.03,'#2a1a2e');c.fillStyle='#e8584a';c.font=`900 ${s*.5}px Nunito,sans-serif`;c.textAlign='center';c.fillText('!',hx,y-s*.8-Math.abs(Math.sin(t*12))*s*.06)}
  else{c.strokeStyle='#2a1a2e';c.lineWidth=s*.025;c.beginPath();c.arc(hx-s*.02,y-s*.4,s*.03,0,Math.PI);c.arc(hx+f*s*.09,y-s*.42,s*.03,0,Math.PI);c.stroke();
   c.fillStyle='rgba(255,255,255,.9)';c.textAlign='center';for(let i=0;i<3;i++){const ph=(t*.5+i/3)%1;c.globalAlpha=Math.sin(ph*Math.PI);c.font=`800 ${s*(.18+ph*.14)}px Nunito,sans-serif`;c.fillText('z',hx+f*s*(.1+ph*.3),y-s*(.7+ph*.6))}c.globalAlpha=1}
  ell(c,cx-f*w*.3,y-s*.1,s*.14,s*.08,'#7a4f34');
 }
 function floater(c,m,x,y,s){
  const w=m.len*s,bob=Math.sin(t*2+m.p)*s*.03;
  if(m.k==='leaf'){c.save();c.translate(x+w/2,y-s*.5+bob);ell(c,0,0,s*.46,s*.3,'#6cc79c');c.strokeStyle='#4fae86';c.lineWidth=s*.04;c.beginPath();c.moveTo(-s*.4,0);c.lineTo(s*.4,0);c.stroke();circ(c,s*.15,-s*.12,s*.07,'#e8584a');circ(c,s*.17,-s*.13,s*.02,'#2a1a2e');c.restore();return}
  rrf(c,x+s*.04,y-s*.78+bob,w-s*.08,s*.56,s*.28,'#a8714c');rrf(c,x+s*.04,y-s*.78+bob,w-s*.08,s*.18,s*.09,'#c48a5e');
  ell(c,x+s*.18,y-s*.5+bob,s*.14,s*.26,'#e7c08e');ell(c,x+s*.18,y-s*.5+bob,s*.07,s*.13,'#c99b6a');
  for(let i=1;i<m.len;i++){c.strokeStyle='rgba(90,55,35,.35)';c.lineWidth=s*.03;c.beginPath();c.moveTo(x+i*s,y-s*.74+bob);c.lineTo(x+i*s-s*.1,y-s*.3+bob);c.stroke()}
  if(m.len>=3)circ(c,x+w*.6,y-s*.82+bob,s*.06,'#ff8fab');
 }
 function ground(c,row,y,z){
  const ty=row.type,s=T;
  if(ty==='meadow'||ty==='bear'){c.fillStyle=ty==='bear'?z.moss:(row.r%2?z.grass:z.grass2);c.fillRect(0,y,W,s);
   if(ty==='bear'){for(let i=0;i<6;i++)circ(c,X((i*1.7+row.r*.37)%COLS),y+s*(.3+(i%3)*.2),s*.05,mix(z.moss,'#ffffff',.25))}
   else for(let i=0;i<4;i++){const fx=X(((row.r*3.7+i*2.3)%COLS)+.3),fy=y+s*(.25+(i%2)*.45);circ(c,fx,fy,s*.035,i%2?'#ffffff':'#ffd36b')}}
  else if(ty==='path'){c.fillStyle=row.r%2?z.path:z.path2;c.fillRect(0,y,W,s);c.fillStyle='rgba(120,80,40,.12)';c.fillRect(0,y+s*.3,W,s*.06);c.fillRect(0,y+s*.66,W,s*.06);
   for(let i=0;i<5;i++)circ(c,X((row.r*5.3+i*1.9)%COLS),y+s*(.2+(i%3)*.28),s*.03,'rgba(120,80,40,.25)')}
  else{c.fillStyle=z.water;c.fillRect(0,y,W,s);c.strokeStyle=z.water2;c.lineWidth=Math.max(1,s*.04);c.lineCap='round';
   for(let i=0;i<5;i++){const dir=row.dir||1,ox=((i*2.1+row.r*1.3+dir*t*.5)%(COLS+2)+COLS+2)%(COLS+2)-1,yy=y+s*(.3+(i%2)*.4);c.beginPath();c.moveTo(X(ox),yy);c.quadraticCurveTo(X(ox+.2),yy-s*.06,X(ox+.4),yy);c.stroke()}
   if(ty==='lily')for(const k in row.pads){const cx=X(+k+.5),cy=y+s*.5;ell(c,cx,cy,s*.4,s*.3,'#5cbf7c');poly(c,[[cx,cy],[cx+s*.4,cy-s*.08],[cx+s*.4,cy+s*.08]],z.water);ell(c,cx-s*.08,cy-s*.06,s*.18,s*.1,'#7ad394');if((+k+row.r)%3===0){circ(c,cx-s*.12,cy-s*.08,s*.08,'#ffc0d6');circ(c,cx-s*.12,cy-s*.08,s*.03,'#ffd36b')}}}
  // soft shadow along the far edge of each row
  c.fillStyle='rgba(0,0,0,.05)';c.fillRect(0,y,W,s*.06);
 }
 function acornS(c,x,y,s){const b=Math.sin(t*3+x)*s*.05;ell(c,x,y-s*.1,s*.14,s*.05,'rgba(0,0,0,.12)');ell(c,x,y-s*.32+b,s*.13,s*.15,'#c98a4a');c.beginPath();c.ellipse(x,y-s*.42+b,s*.15,s*.08,0,Math.PI,0);c.fill();ell(c,x,y-s*.42+b,s*.15,s*.07,'#8a5a3c');c.fillStyle='#5e3a26';c.fillRect(x-s*.015,y-s*.54+b,s*.03,s*.06);ell(c,x-s*.04,y-s*.3+b,s*.03,s*.05,'rgba(255,255,255,.4)')}
 function bounceS(c,x,y,s,on){const p=on&&P.bounce>0?P.bounce*1.6:0,sq=1-p*.4;ell(c,x,y-s*.12,s*.34,s*.1,'rgba(0,0,0,.12)');rrf(c,x-s*.1,y-s*.32*sq,s*.2,s*.3*sq,s*.06,'#fff3e2');c.beginPath();c.ellipse(x,y-s*.32*sq,s*.38,s*.24*sq,0,Math.PI,0);c.fillStyle='#ff6f9f';c.fill();circ(c,x-s*.14,y-s*.42*sq,s*.05,'#fff');circ(c,x+s*.1,y-s*.46*sq,s*.06,'#fff');c.globalAlpha=.35+.25*Math.sin(t*4);circ(c,x,y-s*.36,s*.46,'rgba(255,150,190,.35)');c.globalAlpha=1}
 function edges(c,z){if(OX<=1)return;c.fillStyle=z.bg;c.fillRect(0,0,OX,H);c.fillRect(W-OX,0,OX,H);
  const r0=Math.floor(cam)-1,r1=Math.ceil(cam+H/T)+1;for(let r=r1;r>=r0;r--){const y=Y(r)+T;for(let i=1;i<=Math.ceil(OX/T)+1;i++){const j=(r*7+i*3)%5;treeS(c,OX-i*T+T*.5+(j-2)*T*.1,y-(j%2)*T*.2,T*(1+(j%3)*.15),mix(z.tree,'#000000',.05*(j%2)));treeS(c,W-OX+i*T-T*.5-(j-2)*T*.1,y-((j+1)%2)*T*.2,T*(1+((j+1)%3)*.15),z.tree)}}}
 function owl(c,x,y,s,flap){c.save();c.translate(x,y);const f=Math.sin(flap)*.6;
  c.save();c.rotate(-.3-f);ell(c,-s*.45,0,s*.45,s*.16,'#8a6a8f');c.restore();c.save();c.rotate(.3+f);ell(c,s*.45,0,s*.45,s*.16,'#8a6a8f');c.restore();
  ell(c,0,0,s*.3,s*.38,'#a5839f');ell(c,0,s*.08,s*.2,s*.26,'#e9dccb');circ(c,-s*.11,-s*.16,s*.1,'#fff6e8');circ(c,s*.11,-s*.16,s*.1,'#fff6e8');circ(c,-s*.11,-s*.16,s*.05,'#2a1a2e');circ(c,s*.11,-s*.16,s*.05,'#2a1a2e');poly(c,[[-s*.04,-s*.08],[s*.04,-s*.08],[0,s*.02]],'#ffb03a');poly(c,[[-s*.24,-s*.3],[-s*.12,-s*.28],[-s*.22,-s*.44]],'#a5839f');poly(c,[[s*.24,-s*.3],[s*.12,-s*.28],[s*.22,-s*.44]],'#a5839f');c.restore()}

 function draw(c){
  T=tile();OX=(W-COLS*T)/2;
  const z=zoneAt(Math.max(0,cam+3)),zn=ZONES.indexOf(z);
  c.fillStyle=z.bg;c.fillRect(0,0,W,H);
  const r0=Math.floor(cam)-2,r1=Math.ceil(cam+H/T)+2;
  // ground, far to near
  for(let r=r1;r>=r0;r--)ground(c,rowAt(r),Y(r),zoneAt(r));
  // objects, far to near so nearer things overlap
  const gx=P.hop>0?P.fx+(P.tx-P.fx)*P.hop:P.x,gr=P.hop>0?P.fr+(P.tr-P.fr)*P.hop:P.r;
  const drawRow=Math.round(P.hop>0?Math.max(P.fr,P.tr):P.r);
  for(let r=r1;r>=r0;r--){const row=rowAt(r),y=Y(r)+T,zz=zoneAt(r);
   if(row.type==='log')for(const m of row.movers)floater(c,m,X(mx(row,m)),y,T);
   for(const k in row.bounce)bounceS(c,X(+k+.5),y,T,+k===P.c&&r===P.r);
   for(const k in row.acorn)acornS(c,X(+k+.5),y,T);
   for(let k=0;k<COLS;k++)if(row.block[k])blocker(c,row.block[k],X(k+.5),y-T*.12,T,zz);
   if(row.type==='path')for(const m of row.movers)critter(c,m,X(mx(row,m)),y,T,row.dir);
   if(row.type==='bear')bear(c,row,y,T);
   if(r===drawRow)drawGnome(c,gx,gr);
  }
  edges(c,z);
  for(const p of parts){c.globalAlpha=Math.min(1,p.life*2);circ(c,X(p.x),Y(p.r)+T,T*.06,p.col)}c.globalAlpha=1;
  // night lantern glow
  if(z.dark>.2){const gxp=X(gx+.5),gyp=Y(gr)+T*.5,g=c.createRadialGradient(gxp,gyp,T*1.2,gxp,gyp,Math.max(W,H)*.7);g.addColorStop(0,'rgba(15,20,55,0)');g.addColorStop(1,`rgba(15,20,55,${z.dark})`);c.fillStyle=g;c.fillRect(0,0,W,H);
   for(let i=0;i<18;i++){const fx=(i*97.3+Math.sin(t*.4+i)*40)%W,fy=((i*61.7-t*8)%H+H)%H;c.globalAlpha=.4+.6*Math.abs(Math.sin(t*2+i));circ(c,fx,fy,T*.12,'rgba(255,230,120,.25)');circ(c,fx,fy,T*.04,'#fff3a0')}c.globalAlpha=1}
  else if(zn===1){c.fillStyle='rgba(40,60,50,.06)';c.fillRect(0,0,W,H)}
  if(death&&death.kind==='owl'){const k=Math.min(1,death.t/.6),tx=X(death.x+.5),ty=Y(death.r)+T*.3,sx=W*.8,sy=-T*2;
   const ox=k<1?sx+(tx-sx)*k:tx,oy=k<1?sy+(ty-sy)*k:ty-(death.t-.6)*T*5;owl(c,ox,oy,T*1.1,t*14)}
 }
 function drawGnome(c,gx,gr){
  const x=X(gx+.5),y=Y(gr)+T-T*.14;let lift=P.hop>0?Math.sin(P.hop*Math.PI)*T*(P.big?1.2:.32):0,sq=P.squash>0?P.squash*1.4:0;
  if(death){const d=death,k=d.t;
   if(d.kind==='splash'){const rx=X(d.x+.5),ry=Y(d.r)+T*.55;for(let i=0;i<3;i++){const ph=(k*1.3+i*.3)%1;c.globalAlpha=1-ph;c.strokeStyle='#ffffff';c.lineWidth=2;c.beginPath();c.ellipse(rx,ry,T*(.15+ph*.5),T*(.06+ph*.2),0,0,7);c.stroke()}c.globalAlpha=1;
    if(k<.25)gnome(c,rx,ry+k*T*2,T,P.dir,0,0);
    c.save();c.translate(rx+Math.sin(k*3)*T*.2,ry-T*.05);c.rotate(Math.sin(k*4)*.3);poly(c,[[-T*.14,0],[T*.14,0],[T*.04,-T*.36]],'#e8584a');rrf(c,-T*.15,-T*.03,T*.3,T*.06,T*.03,'#ffd36b');c.restore();return}
   if(d.kind==='owl'){if(k<.6)gnome(c,x,y,T,P.dir,0,0);else{const oy=Y(d.r)+T*.3-(k-.6)*T*5;gnome(c,X(d.x+.5),oy+T*.85,T*.9,P.dir,0,1)}return}
   gnome(c,x,y,T,P.dir,-.55,0);for(let i=0;i<3;i++){const a=k*5+i*2.1;circ(c,x+Math.cos(a)*T*.3,y-T*.5+Math.sin(a)*T*.1,T*.05,'#ffd36b')}return}
  if(rowAt(P.r).type==='log'&&P.hop===0)lift=Math.sin(t*2)*T*.03;
  gnome(c,x,y,T,P.dir||0,sq,lift);
 }
 function hud(c){
  const fs=Math.max(14,Math.min(22,W*.045));c.font=`800 ${fs}px Nunito,sans-serif`;c.textBaseline='middle';
  const pill=(x,y,txt,al)=>{const tw=c.measureText(txt).width+fs*1.2,px=al==='r'?x-tw:x;rrf(c,px,y,tw,fs*1.8,fs*.9,'rgba(255,255,255,.92)');c.fillStyle='#22183a';c.textAlign='center';c.fillText(txt,px+tw/2,y+fs*.92);return tw};
  pill(fs*.7,fs*.7,score().toLocaleString()+' pts');
  c.font=`800 ${fs*.8}px Nunito,sans-serif`;const sw=pill(fs*.7,fs*2.8,'      '+acorns);acornS(c,fs*.7+fs*.95,fs*2.8+fs*1.35,fs*1.3);
  c.font=`800 ${fs}px Nunito,sans-serif`;pill(W-fs*.7,fs*.7,'Best '+best.toLocaleString(),'r');
  if(banner>0&&bannerTxt){c.globalAlpha=Math.min(1,banner*1.5);c.textAlign='center';c.font=`800 ${fs*1.7}px "Baloo 2",Nunito,sans-serif`;c.lineJoin='round';c.lineWidth=6;c.strokeStyle='#2a1636';c.fillStyle='#fff';c.strokeText(bannerTxt,W/2,H*.22);c.fillText(bannerTxt,W/2,H*.22);c.globalAlpha=1}
  if(mode==='ready'){const L=['Swipe left, right or down to step aside.','Ride logs and lily pads. Dodge critters.','Sneak past sleeping bears.','Pink mushrooms bounce you ahead.','Keep moving or the owl comes!'];
   c.font=`700 ${fs*.8}px Nunito,sans-serif`;const bw=Math.min(W*.92,Math.max(...L.map(l=>c.measureText(l).width))+fs*2),bx=(W-bw)/2,by=fs*5;rrf(c,bx,by,bw,fs*9.4,fs,'rgba(42,22,54,.7)');c.fillStyle='#fff';c.textAlign='center';
   c.font=`800 ${fs*1.6}px "Baloo 2",Nunito,sans-serif`;c.fillText('Tap to hop',W/2,by+fs*1.6);
   c.font=`700 ${fs*.8}px Nunito,sans-serif`;L.forEach((l,i)=>c.fillText(l,W/2,by+fs*3.4+i*fs*1.25))}
 }

 reset();
 let last=performance.now(),raf=0;
 function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;step(dt);ctx.setTransform(dpr,0,0,dpr,0,0);draw(ctx);hud(ctx);raf=requestAnimationFrame(frame)}
 raf=requestAnimationFrame(frame);
 return {stop(){cancelAnimationFrame(raf);ro.disconnect();cv.removeEventListener('pointerdown',pd);removeEventListener('pointerup',pu);removeEventListener('keydown',kd);cv.remove()},restart(){reset()}};
}};
})();
