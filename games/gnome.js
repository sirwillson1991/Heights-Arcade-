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
 /* ---------- polished vector art kit ----------
    Every character is a list of shapes. art() first strokes the whole silhouette with a soft ink line,
    then fills each shape on top, so only the outer edge gets an outline (a clean storybook look).
    Big shapes get a soft light-from-top-left gradient. */
 const hh=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
 const INK='rgba(59,40,62,.62)';
 function shade(c,x,y,r,col){const g=c.createRadialGradient(x-r*.4,y-r*.5,r*.08,x,y,r*1.2);g.addColorStop(0,mix(col,'#ffffff',.38));g.addColorStop(.5,col);g.addColorStop(1,mix(col,'#2a1a2e',.22));return g}
 function vgrad(c,y0,y1,a,b){const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 function path(c,sh){c.beginPath();
  if(sh.e){const [x,y,rx,ry]=sh.e;c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),sh.rot||0,sh.a0||0,sh.a1==null?7:sh.a1);if(sh.a1!=null)c.closePath()}
  else if(sh.p){sh.p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()}
  else if(sh.r){const [x,y,w,h,r]=sh.r;rr(c,x,y,w,h,r)}
  else if(sh.f)sh.f(c)}
 function fillOf(c,sh){if(!sh.g)return sh.c;
  if(sh.e)return shade(c,sh.e[0],sh.e[1],Math.max(sh.e[2],sh.e[3]),sh.c);
  if(sh.r){const [x,y,w,h]=sh.r;return shade(c,x+w/2,y+h/2,Math.max(w,h)/2,sh.c)}
  if(sh.box){const [x,y,r]=sh.box;return shade(c,x,y,r,sh.c)}return sh.c}
 function art(c,s,list,lw=.075){c.lineJoin='round';c.lineCap='round';c.strokeStyle=INK;c.lineWidth=Math.max(1.4,s*lw);
  for(const sh of list){if(sh.no)continue;path(c,sh);c.stroke()}
  for(const sh of list){path(c,sh);c.fillStyle=fillOf(c,sh);c.fill()}}
 const shadow=(c,x,y,rx,ry)=>ell(c,x,y,rx,ry,'rgba(28,48,38,.2)');
 const line=(c,pts,col,w)=>{c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()};
 const eye=(c,x,y,r,shut)=>{if(shut){line(c,[[x-r,y],[x,y+r*.5],[x+r,y]],'#2a1a2e',Math.max(1,r*.6));return}circ(c,x,y,r,'#2a1a2e');circ(c,x-r*.35,y-r*.35,r*.38,'#ffffff')};

 function treeS(c,x,y,s,col,v){
  if(v==null)v=.3;
  shadow(c,x+s*.05,y+s*.04,s*.4,s*.13);
  if(v>.62){// pine
   const d=mix(col,'#1d4a36',.18);
   art(c,s,[{r:[x-s*.07,y-s*.32,s*.14,s*.34,s*.04],c:'#8a5a3c'},
    {p:[[x-s*.44,y-s*.28],[x,y-s*.78],[x+s*.44,y-s*.28]],c:d},
    {p:[[x-s*.36,y-s*.6],[x,y-s*1.06],[x+s*.36,y-s*.6]],c:col},
    {p:[[x-s*.26,y-s*.88],[x,y-s*1.3],[x+s*.26,y-s*.88]],c:mix(col,'#ffffff',.12)}]);
   poly(c,[[x,y-s*1.3],[x-s*.1,y-s*1.12],[x-s*.02,y-s*1.12]],'rgba(255,255,255,.35)');
   return}
  const k=v<.3?1:.92;
  art(c,s,[{r:[x-s*.08,y-s*.36,s*.16,s*.38,s*.05],c:'#8f5e3e',g:1},
   {e:[x+s*.16*k,y-s*.55,s*.28*k,s*.26*k],c:mix(col,'#1d4a36',.14),g:1},
   {e:[x-s*.17*k,y-s*.58,s*.27*k,s*.25*k],c:mix(col,'#1d4a36',.08),g:1},
   {e:[x,y-s*.8,s*.34*k,s*.3*k],c:col,g:1}]);
  ell(c,x-s*.1,y-s*.9,s*.12,s*.07,'rgba(255,255,255,.3)');
  if(v<.15)for(const [a,b] of [[-.18,-.62],[.14,-.74],[.22,-.5]])circ(c,x+a*s,y+b*s,s*.04,'#ff8fab');
 }
 function blocker(c,k,x,y,s,z,v){// x,y = cell centre-bottom
  if(k==='tree')treeS(c,x,y,s*1.15,z.tree,v);
  else if(k==='stump'){shadow(c,x,y+s*.02,s*.34,s*.11);
   art(c,s,[{p:[[x-s*.3,y],[x-s*.26,y-s*.38],[x+s*.26,y-s*.38],[x+s*.3,y],[x+s*.12,y-s*.04],[x,y+s*.03],[x-s*.14,y-s*.03]],c:'#9b6a48'},{e:[x,y-s*.38,s*.26,s*.09],c:'#e7c08e'}]);
   c.strokeStyle='rgba(150,100,60,.6)';c.lineWidth=Math.max(1,s*.02);for(const r of [.16,.08]){c.beginPath();c.ellipse(x,y-s*.38,s*r,s*r*.35,0,0,7);c.stroke()}
   line(c,[[x-s*.12,y-s*.3],[x-s*.14,y-s*.1]],'rgba(80,50,30,.35)',s*.03);line(c,[[x+s*.1,y-s*.32],[x+s*.12,y-s*.14]],'rgba(80,50,30,.35)',s*.03);
   art(c,s,[{e:[x+s*.2,y-s*.44,s*.08,s*.05],c:'#7fcf95'}],.05)}
  else if(k==='rock'){shadow(c,x,y+s*.02,s*.38,s*.11);
   art(c,s,[{p:[[x-s*.38,y],[x-s*.3,y-s*.3],[x-s*.06,y-s*.46],[x+s*.26,y-s*.36],[x+s*.38,y-s*.08],[x+s*.32,y]],c:'#c4bcc9',box:[x,y-s*.24,s*.4],g:1}]);
   poly(c,[[x-s*.06,y-s*.46],[x+s*.26,y-s*.36],[x+s*.06,y-s*.22],[x-s*.18,y-s*.3]],'rgba(255,255,255,.3)');
   poly(c,[[x+s*.06,y-s*.22],[x+s*.38,y-s*.08],[x+s*.32,y],[x+s*.04,y]],'rgba(60,40,70,.18)');
   art(c,s,[{e:[x-s*.24,y-s*.26,s*.1,s*.05],c:'#8fd49a',rot:-.4}],.05)}
  else if(k==='bush'){shadow(c,x,y+s*.02,s*.42,s*.12);const g=z.tree;
   art(c,s,[{e:[x-s*.2,y-s*.2,s*.22,s*.2],c:mix(g,'#1d4a36',.12),g:1},{e:[x+s*.2,y-s*.22,s*.22,s*.21],c:mix(g,'#1d4a36',.06),g:1},{e:[x,y-s*.36,s*.24,s*.22],c:g,g:1}]);
   for(const [a,b] of [[-.22,-.24],[.12,-.44],[.24,-.18],[-.04,-.16],[.0,-.32]]){circ(c,x+a*s,y+b*s,s*.045,'#e8584a');circ(c,x+a*s-s*.015,y+b*s-s*.015,s*.015,'#fff')}}
  else if(k==='shroom'){shadow(c,x,y+s*.02,s*.34,s*.1);
   art(c,s,[{r:[x-s*.09,y-s*.36,s*.18,s*.38,s*.07],c:'#fff3e2',g:1},{e:[x,y-s*.36,s*.34,s*.26],a0:Math.PI,a1:2*Math.PI,c:'#e8584a',g:1},
    {r:[x+s*.17,y-s*.17,s*.08,s*.18,s*.03],c:'#fff3e2'},{e:[x+s*.21,y-s*.17,s*.14,s*.11],a0:Math.PI,a1:2*Math.PI,c:'#ff9a6b',g:1}]);
   for(const [a,b,r] of [[-.17,-.44,.055],[.06,-.53,.05],[.2,-.42,.04],[-.02,-.43,.03]])circ(c,x+a*s,y+b*s,r*s,'#fff');
   ell(c,x,y-s*.36,s*.3,s*.03,'rgba(120,40,40,.25)')}
 }
 function gnome(c,x,y,s,dir,sq,lift,opt){// x,y centre-bottom
  opt=opt||{};const k=1+sq,h=1/k,hp=P.hop>0?P.hop:0,sw=Math.sin(hp*Math.PI),blink=(t%3.4)<.12||opt.shut;
  c.save();c.translate(x,y);if(!lift)shadow(c,0,0,s*.24,s*.07);else shadow(c,0,0,s*.24*Math.max(.4,1-lift/s),s*.07*Math.max(.4,1-lift/s));
  c.scale(k,h);c.translate(0,-lift);
  const f=dir||0,arm=sw*.5+(opt.wave?Math.sin(t*10)*.6:0),flop=f*s*.16+(hp?-f*sw*s*.06:0),tipY=-s*1.02+sw*s*.06;
  const L=[
   {r:[-s*.17,-s*.1-sw*s*.04,s*.14,s*.11,s*.05],c:'#5e3a26'},{r:[s*.03,-s*.1+sw*s*.02,s*.14,s*.11,s*.05],c:'#5e3a26'},
   {e:[-s*.23,-s*.22-arm*s*.12,s*.06,s*.06],c:'#ffd9c2'},{e:[s*.23,-s*.22-arm*s*.12,s*.06,s*.06],c:'#ffd9c2'},
   {f:c=>{c.moveTo(-s*.2,-s*.08);c.quadraticCurveTo(-s*.23,-s*.38,0,-s*.42);c.quadraticCurveTo(s*.23,-s*.38,s*.2,-s*.08);c.quadraticCurveTo(0,-s*.04,-s*.2,-s*.08);c.closePath()},c:'#5b8fd9',box:[0,-s*.24,s*.22],g:1},
   {e:[0,-s*.5,s*.15,s*.14],c:'#ffd9c2',g:1},
   {f:c=>{c.moveTo(-s*.16,-s*.5);c.quadraticCurveTo(-s*.19,-s*.24,0,-s*.17);c.quadraticCurveTo(s*.19,-s*.24,s*.16,-s*.5);c.quadraticCurveTo(0,-s*.4,-s*.16,-s*.5);c.closePath()},c:'#ffffff',box:[0,-s*.32,s*.18],g:1},
   {f:c=>{c.moveTo(-s*.18,-s*.58);c.quadraticCurveTo(-s*.12,-s*.9,flop,tipY);c.quadraticCurveTo(s*.1,-s*.84,s*.18,-s*.58);c.closePath()},c:'#e8584a',box:[0,-s*.78,s*.22],g:1},
   {r:[-s*.19,-s*.63,s*.38,s*.07,s*.035],c:'#ffd36b',g:1}];
  art(c,s,L,.06);
  // tunic details: belt, buckle, sleeves
  rrf(c,-s*.2,-s*.18,s*.4,s*.05,s*.02,'#6b4630');rrf(c,-s*.04,-s*.19,s*.08,s*.07,s*.015,'#ffd36b');
  // beard curls + face
  for(const [a,b] of [[-.08,-.22],[.07,-.22],[0,-.19]])circ(c,a*s,b*s,s*.045,'rgba(220,228,240,.7)');
  ell(c,f*s*.03-s*.09,-s*.45,s*.035,s*.022,'rgba(255,130,130,.45)');ell(c,f*s*.03+s*.09,-s*.45,s*.035,s*.022,'rgba(255,130,130,.45)');
  eye(c,-s*.055+f*s*.03,-s*.54,s*.022,blink);eye(c,s*.055+f*s*.03,-s*.54,s*.022,blink);
  circ(c,f*s*.025,-s*.47,s*.055,'#f2948a');circ(c,f*s*.025-s*.018,-s*.49,s*.018,'rgba(255,255,255,.6)');
  // hat shading
  c.save();c.beginPath();c.moveTo(s*.02,-s*.62);c.quadraticCurveTo(s*.09,-s*.84,flop,tipY);c.quadraticCurveTo(s*.1,-s*.84,s*.18,-s*.58);c.closePath();c.fillStyle='rgba(120,20,30,.22)';c.fill();c.restore();
  c.restore();
 }
 function critter(c,m,x,y,s,dir){// x = left edge px, y = row bottom
  const w=m.len*s,cx=x+w/2,ph=t*14+m.p*3,wob=Math.sin(ph)*s*.025,blink=((t+m.p)%4)<.12;
  shadow(c,cx,y-s*.08,w*.44,s*.09);
  c.save();c.translate(cx,y-s*.1);c.scale(dir,1);
  if(m.k==='hedgehog'){const lg=Math.sin(ph)*s*.03;
   const sp=[];for(let i=-3;i<=3;i++)sp.push({p:[[i*s*.085-s*.05,-s*.28+wob],[i*s*.085-s*.01,-s*.44+wob-Math.abs(i)*s*.012],[i*s*.085+s*.05,-s*.27+wob]],c:'#6e4a34'});
   art(c,s,[{r:[-s*.2,-s*.08+lg,s*.08,s*.09,s*.03],c:'#5e3a26'},{r:[s*.1,-s*.08-lg,s*.08,s*.09,s*.03],c:'#5e3a26'},...sp,
    {e:[0,-s*.16+wob,s*.36,s*.22],a0:Math.PI,a1:2*Math.PI,c:'#8a6146',g:1},{e:[-s*.02,-s*.14+wob,s*.34,s*.08],c:'#8a6146'},{e:[s*.32,-s*.14+wob,s*.13,s*.1],c:'#f0d2b0',g:1}],.06);
   circ(c,s*.44,-s*.15+wob,s*.035,'#2a1a2e');eye(c,s*.32,-s*.19+wob,s*.022,blink);ell(c,s*.27,-s*.11+wob,s*.03,s*.02,'rgba(255,130,130,.5)')}
  else if(m.k==='deer'){const L=w*.5,lg=Math.sin(ph*1.2)*s*.07,tail=Math.sin(t*9+m.p)*.4;
   art(c,s,[{r:[-L*.62,-s*.32,s*.065,s*.32+lg,s*.03],c:'#b9835a'},{r:[-L*.38,-s*.32,s*.065,s*.32-lg,s*.03],c:'#c8935f'},{r:[L*.3,-s*.32,s*.065,s*.32-lg,s*.03],c:'#b9835a'},{r:[L*.54,-s*.32,s*.065,s*.32+lg,s*.03],c:'#c8935f'},
    {e:[-L*.86,-s*.44,s*.06,s*.08],rot:tail,c:'#fff3e2'},{e:[0,-s*.4,L*.82,s*.17],c:'#d9a067',g:1},{r:[L*.58,-s*.74,s*.13,s*.38,s*.06],c:'#d9a067',g:1},
    {e:[L*.78,-s*.74,s*.17,s*.11],c:'#d9a067',g:1},{e:[L*.62,-s*.86,s*.08,s*.04],rot:-.6,c:'#c8935f'}],.06);
   ell(c,0,-s*.34,L*.6,s*.06,'rgba(255,240,220,.35)');for(const dx of [-.3,-.05,.2])circ(c,dx*L,-s*.45,s*.028,'#fff3e2');
   circ(c,L*.94,-s*.74,s*.035,'#2a1a2e');eye(c,L*.76,-s*.78,s*.024,blink);
   const ac='#7a4f34',aw=Math.max(1.5,s*.035);line(c,[[L*.7,-s*.84],[L*.62,-s*1.0],[L*.52,-s*1.06]],ac,aw);line(c,[[L*.62,-s*1.0],[L*.68,-s*1.08]],ac,aw);line(c,[[L*.8,-s*.84],[L*.84,-s*1.0],[L*.92,-s*1.06]],ac,aw)}
  else if(m.k==='badger'){const L=w*.5,lg=Math.sin(ph)*s*.04,rot=t*m.len*2;
   art(c,s,[{p:[[L*.02,-s*.18],[L*.96,-s*.18],[L*.82,-s*.44],[L*.02,-s*.44]],c:'#7aa7d9',box:[L*.5,-s*.3,s*.3],g:1},
    {e:[L*.3,-s*.5,s*.13,s*.12],c:'#ff9a3c',g:1},{e:[L*.64,-s*.5,s*.13,s*.12],c:'#ffb04a',g:1},{e:[L*.47,-s*.58,s*.14,s*.13],c:'#ff8a2c',g:1},
    {e:[L*.58,-s*.08,s*.1,s*.1],c:'#5e3a26'},
    {r:[-L*.72,-s*.14,s*.08,s*.14+lg,s*.03],c:'#5f5a66'},{r:[-L*.46,-s*.14,s*.08,s*.14-lg,s*.03],c:'#5f5a66'},
    {e:[-L*.56,-s*.3,L*.36,s*.19],c:'#8f8a96',g:1},{e:[-L*.3,-s*.38,s*.17,s*.14],c:'#8f8a96',g:1}],.06);
   line(c,[[L*.05,-s*.3],[-L*.26,-s*.36]],'#5e3a26',Math.max(1.5,s*.04));
   for(const a of [0,2.1,4.2])line(c,[[L*.58,-s*.08],[L*.58+Math.cos(rot+a)*s*.08,-s*.08+Math.sin(rot+a)*s*.08]],'#a07a5a',Math.max(1,s*.02));
   poly(c,[[-L*.4,-s*.48],[-L*.18,-s*.38],[-L*.4,-s*.3]],'#ffffff');circ(c,-L*.16,-s*.37,s*.035,'#2a1a2e');eye(c,-L*.28,-s*.41,s*.022,blink);
   for(const [a,col] of [[.3,'#4a8a3a'],[.47,'#4a8a3a'],[.64,'#4a8a3a']])rrf(c,L*a-s*.012,-s*(a===.47?.74:.65),s*.024,s*.06,s*.01,col)}
  c.restore();
 }
 function bear(c,row,y,s){
  const x=X(row.bx),w=2*s,cx=x+w/2;shadow(c,cx,y-s*.1,w*.46,s*.12);
  if(row.phase==='roll'){const a=t*row.speed*2*(row.side?-1:1);c.save();c.translate(cx,y-s*.46);
   art(c,s,[{e:[0,0,s*.45,s*.45],c:'#9b6a48',g:1}]);c.rotate(a);circ(c,s*.2,-s*.12,s*.13,'#c99b6a');circ(c,-s*.22,s*.1,s*.1,'#7a4f34');circ(c,s*.04,s*.26,s*.09,'#7a4f34');circ(c,-s*.1,-s*.26,s*.08,'#7a4f34');c.restore();
   for(let i=0;i<4;i++){const ph=(t*3+i/4)%1;c.globalAlpha=1-ph;circ(c,cx-(row.side?-1:1)*s*(.5+ph*.6),y-s*(.12+ph*.2),s*(.08-ph*.04),'#e7d8c0')}c.globalAlpha=1;return}
  const br=row.phase==='wake'?0:Math.sin(t*2)*s*.02,f=row.side?-1:1,hx=cx+f*w*.34;
  art(c,s,[{e:[cx-f*w*.32,y-s*.12,s*.15,s*.09],c:'#7a4f34'},{e:[cx,y-s*.3+br,w*.42,s*.3+br*.5],c:'#9b6a48',g:1},
   {e:[hx+f*s*.03,y-s*.6,s*.09,s*.09],c:'#9b6a48'},{e:[hx-f*s*.15,y-s*.52,s*.09,s*.09],c:'#9b6a48'},{e:[hx,y-s*.35,s*.25,s*.23],c:'#a5734f',g:1},{e:[hx+f*s*.13,y-s*.28,s*.11,s*.08],c:'#e7c08e',g:1}],.06);
  ell(c,cx-f*s*.12,y-s*.38+br,w*.26,s*.12,'rgba(255,230,200,.18)');circ(c,hx+f*s*.03,y-s*.6,s*.04,'#e7a08e');circ(c,hx-f*s*.15,y-s*.52,s*.04,'#e7a08e');
  circ(c,hx+f*s*.21,y-s*.3,s*.04,'#2a1a2e');
  if(row.phase==='wake'){eye(c,hx-f*s*.01,y-s*.4,s*.035);eye(c,hx+f*s*.09,y-s*.42,s*.035);
   const bx=hx-f*s*.1,by=y-s*1.02-Math.abs(Math.sin(t*12))*s*.05;art(c,s,[{e:[bx,by,s*.18,s*.18],c:'#ffffff'}],.05);c.fillStyle='#e8584a';c.font=`900 ${s*.3}px Nunito,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('!',bx,by+s*.01)}
  else{eye(c,hx-f*s*.01,y-s*.41,s*.03,1);eye(c,hx+f*s*.09,y-s*.43,s*.03,1);
   c.textAlign='center';c.textBaseline='alphabetic';for(let i=0;i<3;i++){const ph=(t*.5+i/3)%1;c.globalAlpha=Math.sin(ph*Math.PI);c.font=`800 ${s*(.18+ph*.14)}px Nunito,sans-serif`;c.lineWidth=3;c.strokeStyle='rgba(59,40,62,.4)';const zx=hx+f*s*(.1+ph*.3),zy=y-s*(.72+ph*.6);c.strokeText('z',zx,zy);c.fillStyle='#fff';c.fillText('z',zx,zy)}c.globalAlpha=1}
 }
 function floater(c,m,x,y,s){
  const w=m.len*s,bob=Math.sin(t*2+m.p)*s*.03,cy=y-s*.5+bob;
  c.globalAlpha=.5;c.strokeStyle='#ffffff';c.lineWidth=Math.max(1,s*.025);c.beginPath();c.ellipse(x+w/2,y-s*.38,w*.5+s*.04+Math.sin(t*3+m.p)*s*.02,s*.2,0,0,Math.PI);c.stroke();c.globalAlpha=1;
  if(m.k==='leaf'){c.save();c.translate(x+w/2,cy);
   art(c,s,[{f:c=>{c.moveTo(-s*.46,0);c.quadraticCurveTo(-s*.1,-s*.36,s*.44,-s*.04);c.quadraticCurveTo(s*.1,s*.3,-s*.46,0);c.closePath()},c:'#6cc79c',box:[0,-s*.04,s*.4],g:1}],.06);
   line(c,[[-s*.42,0],[s*.4,-s*.04]],'rgba(40,120,80,.6)',Math.max(1,s*.025));for(const a of [-.2,0,.2])line(c,[[a*s,-s*.02],[a*s+s*.1,-s*.14]],'rgba(40,120,80,.4)',Math.max(1,s*.015));
   art(c,s,[{e:[s*.12,-s*.12,s*.08,s*.07],c:'#e8584a',g:1}],.04);circ(c,s*.18,-s*.14,s*.03,'#2a1a2e');circ(c,s*.09,-s*.1,s*.014,'#2a1a2e');circ(c,s*.13,-s*.15,s*.012,'#2a1a2e');c.restore();return}
  art(c,s,[{r:[x+s*.04,cy-s*.28,w-s*.08,s*.56,s*.28],c:'#a8714c'}]);
  c.fillStyle=vgrad(c,cy-s*.28,cy+s*.28,'#c99168','#8a5a3c');rr(c,x+s*.04,cy-s*.28,w-s*.08,s*.56,s*.28);c.fill();
  rrf(c,x+s*.2,cy-s*.22,w-s*.4,s*.07,s*.035,'rgba(255,230,190,.35)');
  for(let i=1;i<m.len*2;i++)line(c,[[x+i*s*.5,cy-s*.12],[x+i*s*.5+s*.12,cy+s*.06]],'rgba(90,55,35,.35)',Math.max(1,s*.025));
  ell(c,x+s*.18,cy,s*.13,s*.25,'#e7c08e');c.strokeStyle='rgba(150,100,60,.7)';c.lineWidth=Math.max(1,s*.02);for(const r of [.65,.35]){c.beginPath();c.ellipse(x+s*.18,cy,s*.13*r,s*.25*r,0,0,7);c.stroke()}
  if(m.len>=2)art(c,s,[{e:[x+w*.66,cy-s*.26,s*.12,s*.05],c:'#7fcf95'}],.04);
  if(m.len>=3){circ(c,x+w*.7,cy-s*.33,s*.05,'#ff8fab');circ(c,x+w*.7,cy-s*.33,s*.02,'#ffd36b')}
 }
 function landRow(ty){return ty==='meadow'||ty==='bear'||ty==='path'}
 function ground(c,row,y,z){
  const ty=row.type,s=T,r=row.r,up=rowAt(r+1).type;
  if(ty==='meadow'||ty==='bear'){
   const base=ty==='bear'?z.moss:(r%2?z.grass:z.grass2);c.fillStyle=base;c.fillRect(0,y,W,s);
   for(let k=0;k<COLS;k++)if((k+r)%2){c.fillStyle='rgba(255,255,255,.05)';c.fillRect(X(k),y,s,s)}
   if(ty==='bear'){for(let i=0;i<5;i++){const fx=X(hh(r,i)*COLS),fy=y+s*(.25+hh(i,r)*.6);ell(c,fx,fy,s*.12,s*.05,mix(z.moss,'#1d4a36',.15),hh(r,i*3)*3);ell(c,fx+s*.3,fy-s*.1,s*.07,s*.04,['#f0a35e','#e8584a','#ffd36b'][i%3],hh(i,r)*3)}}
   else for(let i=0;i<6;i++){const fx=X(hh(r,i)*COLS),fy=y+s*(.2+hh(i,r+3)*.65),kind=i%3;
    if(kind===0)for(const a of [-1,0,1])line(c,[[fx+a*s*.03,fy],[fx+a*s*.07,fy-s*.1]],mix(base,'#1d4a36',.25),Math.max(1,s*.025));
    else{const col=kind===1?'#ffffff':'#ffd36b';for(let p=0;p<5;p++)circ(c,fx+Math.cos(p*1.256)*s*.035,fy+Math.sin(p*1.256)*s*.035,s*.028,col);circ(c,fx,fy,s*.022,kind===1?'#ffd36b':'#ff9a3c')}}
  }else if(ty==='path'){
   c.fillStyle=vgrad(c,y,y+s,r%2?z.path:z.path2,mix(r%2?z.path:z.path2,'#8a5a3c',.12));c.fillRect(0,y,W,s);
   c.fillStyle='rgba(120,80,40,.1)';c.fillRect(0,y+s*.32,W,s*.07);c.fillRect(0,y+s*.66,W,s*.07);
   for(let i=0;i<6;i++){const fx=X(hh(r,i)*COLS),fy=y+s*(.18+hh(i,r)*.66);ell(c,fx,fy,s*.04,s*.028,'rgba(120,80,40,.3)');circ(c,fx-s*.01,fy-s*.01,s*.012,'rgba(255,255,255,.4)')}
   if(up!=='path'){const g=up==='log'||up==='lily'?null:rowAt(r+1);if(g){c.fillStyle=rowAt(r+1).type==='bear'?z.moss:((r+1)%2?z.grass:z.grass2);for(let k=0;k<COLS*3+1;k++)circ(c,OX+k*s/3,y,s*.1,c.fillStyle)}}
   c.fillStyle='rgba(0,0,0,.06)';c.fillRect(0,y+s-s*.05,W,s*.05);
  }else{
   const wet=landRow(up);c.fillStyle=vgrad(c,y,y+s,mix(z.water,'#ffffff',.08),mix(z.water,'#1d3a6a',.12));c.fillRect(0,y,W,s);
   const dir=row.dir||1;
   for(let i=0;i<6;i++){const ox=((hh(r,i)*(COLS+2)+dir*t*(.3+hh(i,r)*.4))%(COLS+2)+COLS+2)%(COLS+2)-1,yy=y+s*(.3+hh(i,r+1)*.55);c.globalAlpha=.5+.5*Math.sin(t*2+i);line(c,[[X(ox),yy],[X(ox+.22),yy]],z.water2,Math.max(1,s*.04));c.globalAlpha=1}
   if(Math.sin(t*1.7+r)>.6){const sx=X(hh(r,9)*COLS),sy=y+s*.5;c.globalAlpha=(Math.sin(t*1.7+r)-.6)*2.5;line(c,[[sx-s*.06,sy],[sx+s*.06,sy]],'#fff',s*.025);line(c,[[sx,sy-s*.06],[sx,sy+s*.06]],'#fff',s*.025);c.globalAlpha=1}
   if(wet){c.fillStyle=vgrad(c,y,y+s*.2,'#a87d5a','#7a5640');c.fillRect(0,y,W,s*.2);c.fillStyle='rgba(255,255,255,.75)';for(let k=0;k<COLS*2+1;k++){const fx=OX+k*s/2+Math.sin(t*2+k)*s*.04;ell(c,fx,y+s*.21,s*.2,s*.045,'rgba(255,255,255,.7)')}}
   if(ty==='lily')for(const k in row.pads){const cx=X(+k+.5),cy=y+s*.55;
    art(c,s,[{f:c=>{c.moveTo(cx,cy);c.ellipse(cx,cy,s*.4,s*.28,0,.35,2*Math.PI-.35);c.closePath()},c:'#5cbf7c',g:1,box:[cx,cy,s*.4]}],.05);
    for(const a of [1.2,2.2,3.2,4.2,5.2])line(c,[[cx,cy],[cx+Math.cos(a)*s*.3,cy+Math.sin(a)*s*.2]],'rgba(40,120,70,.35)',Math.max(1,s*.015));
    if((+k+r)%3===0){for(let p=0;p<6;p++)ell(c,cx-s*.14+Math.cos(p*1.05)*s*.05,cy-s*.08+Math.sin(p*1.05)*s*.035,s*.05,s*.03,'#ffc0d6',p*1.05);circ(c,cx-s*.14,cy-s*.08,s*.03,'#ffd36b')}}
  }
  c.fillStyle='rgba(0,0,0,.045)';c.fillRect(0,y,W,s*.05);
 }
 function acornS(c,x,y,s){const b=Math.sin(t*3+x)*s*.05;shadow(c,x,y-s*.1,s*.13,s*.045);
  art(c,s,[{e:[x,y-s*.3+b,s*.12,s*.15],c:'#c98a4a',g:1},{e:[x,y-s*.42+b,s*.15,s*.08],c:'#8a5a3c',g:1},{r:[x-s*.018,y-s*.56+b,s*.036,s*.08,s*.015],c:'#5e3a26'}],.06);
  for(const a of [-.07,0,.07])circ(c,x+a*s,y-s*.43+b,s*.012,'rgba(255,230,190,.5)');ell(c,x-s*.05,y-s*.28+b,s*.025,s*.05,'rgba(255,255,255,.45)')}
 function bounceS(c,x,y,s,on){const p=on&&P.bounce>0?P.bounce*1.6:0,sq=1-p*.4;
  c.globalAlpha=.3+.2*Math.sin(t*4);circ(c,x,y-s*.34,s*.5,'rgba(255,150,190,.45)');c.globalAlpha=1;shadow(c,x,y-s*.1,s*.34,s*.09);
  art(c,s,[{r:[x-s*.1,y-s*.34*sq,s*.2,s*.3*sq,s*.07],c:'#fff3e2',g:1},{e:[x,y-s*.34*sq,s*.38*(1+p*.2),s*.26*sq],a0:Math.PI,a1:2*Math.PI,c:'#ff6f9f',g:1}],.065);
  for(const [a,b,r] of [[-.16,-.42,.055],[.1,-.48,.065],[.24,-.38,.04]])circ(c,x+a*s,y+b*s*sq,r*s,'#fff');
  for(let i=0;i<3;i++){const ph=(t*.8+i/3)%1;c.globalAlpha=1-ph;circ(c,x+Math.sin(i*2+t)*s*.25,y-s*(.6+ph*.4),s*.025,'#fff3a0')}c.globalAlpha=1}
 function edges(c,z){if(OX<=1)return;c.fillStyle=mix(z.bg,'#1d4a36',.1);c.fillRect(0,0,OX,H);c.fillRect(W-OX,0,OX,H);
  const r0=Math.floor(cam)-1,r1=Math.ceil(cam+H/T)+1;for(let r=r1;r>=r0;r--){const y=Y(r)+T;for(let i=1;i<=Math.ceil(OX/T)+1;i++){const j=hh(r,i);treeS(c,OX-i*T+T*.5+(j-.5)*T*.2,y-(j>.5?T*.2:0),T*(1+j*.2),mix(z.tree,'#1d4a36',.08),hh(i,r));treeS(c,W-OX+i*T-T*.5-(j-.5)*T*.2,y-(j<.5?T*.2:0),T*(1+(1-j)*.2),z.tree,hh(r+7,i))}}
  const g=c.createLinearGradient(OX-T*.4,0,OX+T*.2,0);g.addColorStop(0,'rgba(20,50,35,.25)');g.addColorStop(1,'rgba(20,50,35,0)');c.fillStyle=g;c.fillRect(OX-T*.4,0,T*.6,H);
  const g2=c.createLinearGradient(W-OX+T*.4,0,W-OX-T*.2,0);g2.addColorStop(0,'rgba(20,50,35,.25)');g2.addColorStop(1,'rgba(20,50,35,0)');c.fillStyle=g2;c.fillRect(W-OX-T*.2,0,T*.6,H)}
 function owl(c,x,y,s,flap){c.save();c.translate(x,y);const f=Math.sin(flap)*.6;
  art(c,s,[{e:[-s*.42,0,s*.42,s*.15],rot:-.3-f,c:'#8a6a8f',g:1},{e:[s*.42,0,s*.42,s*.15],rot:.3+f,c:'#8a6a8f',g:1},
   {p:[[-s*.24,-s*.28],[-s*.12,-s*.3],[-s*.22,-s*.46]],c:'#a5839f'},{p:[[s*.24,-s*.28],[s*.12,-s*.3],[s*.22,-s*.46]],c:'#a5839f'},
   {e:[0,0,s*.3,s*.38],c:'#a5839f',g:1}],.06);
  ell(c,0,s*.08,s*.2,s*.26,'#e9dccb');for(const [a,b] of [[-.08,.02],[.06,.08],[-.04,.16],[.1,.2]])line(c,[[a*s-s*.03,b*s],[a*s,b*s+s*.03],[a*s+s*.03,b*s]],'#c9b8a4',Math.max(1,s*.015));
  circ(c,-s*.11,-s*.16,s*.1,'#fff6e8');circ(c,s*.11,-s*.16,s*.1,'#fff6e8');eye(c,-s*.11,-s*.16,s*.05);eye(c,s*.11,-s*.16,s*.05);poly(c,[[-s*.04,-s*.08],[s*.04,-s*.08],[0,s*.02]],'#ffb03a');c.restore()}

 // drifting petals and leaves, drawn in screen space
 const DRIFT=Array.from({length:12},(_,i)=>({x:Math.random(),y:Math.random(),v:.02+Math.random()*.03,w:Math.random()*6,r:Math.random()*6}));
 function drift(c,zn,dt){const col=['#ffc0d6','#9fd6a0','#f0a35e',null][zn];if(!col||RM)return;
  for(const d of DRIFT){d.y+=d.v*dt;d.x+=Math.sin(t*.8+d.w)*.0008;if(d.y>1.05){d.y=-.05;d.x=Math.random()}
   c.save();c.translate(d.x*W,d.y*H);c.rotate(d.r+t*1.2+d.w);ell(c,0,0,T*.09,T*.045,col);ell(c,-T*.02,-T*.01,T*.04,T*.015,'rgba(255,255,255,.4)');c.restore()}}

 function draw(c){
  T=tile();OX=(W-COLS*T)/2;
  const z=zoneAt(Math.max(0,cam+3)),zn=ZONES.indexOf(z);
  c.fillStyle=z.bg;c.fillRect(0,0,W,H);
  const r0=Math.floor(cam)-2,r1=Math.ceil(cam+H/T)+2;
  for(let r=r1;r>=r0;r--)ground(c,rowAt(r),Y(r),zoneAt(r));
  const gx=P.hop>0?P.fx+(P.tx-P.fx)*P.hop:P.x,gr=P.hop>0?P.fr+(P.tr-P.fr)*P.hop:P.r;
  const drawRow=Math.round(P.hop>0?Math.max(P.fr,P.tr):P.r);
  for(let r=r1;r>=r0;r--){const row=rowAt(r),y=Y(r)+T,zz=zoneAt(r);
   if(row.type==='log')for(const m of row.movers)floater(c,m,X(mx(row,m)),y,T);
   for(const k in row.bounce)bounceS(c,X(+k+.5),y,T,+k===P.c&&r===P.r);
   for(const k in row.acorn)acornS(c,X(+k+.5),y,T);
   for(let k=0;k<COLS;k++)if(row.block[k])blocker(c,row.block[k],X(k+.5),y-T*.12,T,zz,hh(r,k));
   if(row.type==='path')for(const m of row.movers)critter(c,m,X(mx(row,m)),y,T,row.dir);
   if(row.type==='bear')bear(c,row,y,T);
   if(r===drawRow)drawGnome(c,gx,gr);
  }
  edges(c,z);
  for(const p of parts){c.globalAlpha=Math.min(1,p.life*2);circ(c,X(p.x),Y(p.r)+T,T*.06,p.col)}c.globalAlpha=1;
  if(z.dark>.2){const gxp=X(gx+.5),gyp=Y(gr)+T*.5,g=c.createRadialGradient(gxp,gyp,T*1.2,gxp,gyp,Math.max(W,H)*.7);g.addColorStop(0,'rgba(15,20,55,0)');g.addColorStop(1,`rgba(15,20,55,${z.dark})`);c.fillStyle=g;c.fillRect(0,0,W,H);
   const lg=c.createRadialGradient(gxp,gyp-T*.3,0,gxp,gyp-T*.3,T*1.4);lg.addColorStop(0,'rgba(255,220,130,.28)');lg.addColorStop(1,'rgba(255,220,130,0)');c.fillStyle=lg;c.fillRect(gxp-T*1.5,gyp-T*1.8,T*3,T*3);
   for(let i=0;i<18;i++){const fx=(i*97.3+Math.sin(t*.4+i)*40)%W,fy=((i*61.7-t*8)%H+H)%H;c.globalAlpha=.4+.6*Math.abs(Math.sin(t*2+i));circ(c,fx,fy,T*.14,'rgba(255,230,120,.22)');circ(c,fx,fy,T*.045,'#fff3a0')}c.globalAlpha=1}
  else if(zn===1){c.fillStyle='rgba(40,60,50,.06)';c.fillRect(0,0,W,H)}
  drift(c,zn,1/60);
  const vg=c.createRadialGradient(W/2,H*.55,Math.min(W,H)*.45,W/2,H*.55,Math.max(W,H)*.8);vg.addColorStop(0,'rgba(20,30,40,0)');vg.addColorStop(1,'rgba(20,30,40,.22)');c.fillStyle=vg;c.fillRect(0,0,W,H);
  if(death&&death.kind==='owl'){const k=Math.min(1,death.t/.6),tx=X(death.x+.5),ty=Y(death.r)+T*.3,sx=W*.8,sy=-T*2;
   const ox=k<1?sx+(tx-sx)*k:tx,oy=k<1?sy+(ty-sy)*k:ty-(death.t-.6)*T*5;owl(c,ox,oy,T*1.1,t*14)}
 }
 function drawGnome(c,gx,gr){
  const x=X(gx+.5),y=Y(gr)+T-T*.14;let lift=P.hop>0?Math.sin(P.hop*Math.PI)*T*(P.big?1.2:.32):0,sq=P.squash>0?P.squash*1.4:(P.hop>0?-Math.sin(P.hop*Math.PI)*.12:0);
  if(death){const d=death,k=d.t;
   if(d.kind==='splash'){const rx=X(d.x+.5),ry=Y(d.r)+T*.55;for(let i=0;i<3;i++){const ph=(k*1.3+i*.3)%1;c.globalAlpha=1-ph;c.strokeStyle='#ffffff';c.lineWidth=2;c.beginPath();c.ellipse(rx,ry,T*(.15+ph*.5),T*(.06+ph*.2),0,0,7);c.stroke()}c.globalAlpha=1;
    if(k<.25)gnome(c,rx,ry+k*T*2,T,P.dir,0,0,{shut:1});
    c.save();c.translate(rx+Math.sin(k*3)*T*.2,ry-T*.05);c.rotate(Math.sin(k*4)*.3);art(c,T,[{p:[[-T*.14,0],[T*.14,0],[T*.04,-T*.36]],c:'#e8584a'},{r:[-T*.15,-T*.03,T*.3,T*.06,T*.03],c:'#ffd36b'}],.06);c.restore();return}
   if(d.kind==='owl'){if(k<.6)gnome(c,x,y,T,P.dir,0,0);else{const oy=Y(d.r)+T*.3-(k-.6)*T*5;gnome(c,X(d.x+.5),oy+T*.85,T*.9,P.dir,0,1,{wave:1})}return}
   gnome(c,x,y,T,P.dir,-.55,0,{shut:1});for(let i=0;i<3;i++){const a=k*5+i*2.1;circ(c,x+Math.cos(a)*T*.3,y-T*.5+Math.sin(a)*T*.1,T*.05,'#ffd36b')}return}
  if(rowAt(P.r).type==='log'&&P.hop===0)lift=Math.sin(t*2)*T*.03;
  gnome(c,x,y,T,P.dir||0,sq,lift);
 }
 function hud(c){
  const fs=Math.max(14,Math.min(22,W*.045));c.font=`800 ${fs}px Nunito,sans-serif`;c.textBaseline='middle';
  const pill=(x,y,txt,al)=>{const tw=c.measureText(txt).width+fs*1.2,px=al==='r'?x-tw:x;rrf(c,px,y+fs*.14,tw,fs*1.8,fs*.9,'rgba(40,30,60,.18)');rrf(c,px,y,tw,fs*1.8,fs*.9,'rgba(255,255,255,.95)');c.strokeStyle='rgba(59,40,62,.25)';c.lineWidth=1.5;rr(c,px,y,tw,fs*1.8,fs*.9);c.stroke();c.fillStyle='#22183a';c.textAlign='center';c.fillText(txt,px+tw/2,y+fs*.92);return tw};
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
