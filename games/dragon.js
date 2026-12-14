/* Heights Arcade: Dragon Keeper. Two modes, each with its own leaderboard:
   dragon       = the lair. Build a fire, get the flame color right and feed one picky dragon at a time.
                  It grows from hatchling to grown, flies off and leaves a new egg. Score = dragons raised.
                  Progress is kept on this device (localStorage 'heights-dragon-v1').
   dragonfrenzy = Feeding Frenzy. 30 seconds, three hungry dragons, tap the flame each one wants. */
(function(){
window.HA_GAMES=window.HA_GAMES||{};
const INK='#2a1636';
const FL={red:['#e8473a','#ff7a45','#ffd27a'],orange:['#ff7a2e','#ffae3d','#fff1a8'],yellow:['#ffb72e','#ffe36b','#fffbe0'],blue:['#3b7bff','#6fb6ff','#e6f6ff'],green:['#22b566','#7be495','#efffe8'],purple:['#8f45f5','#c98bff','#fbefff']};
const COLS=Object.keys(FL);
const R=[
 {n:'Pip',c:'#5fd3b4',b:'#d9fff1',w:'#ffb4a2',h:'#ffcf40',mood:'happy',likes:['orange','yellow','red'],fz:['orange','yellow','red'],tag:'Hiccups tiny fireballs',bad:'Pip sneezes a puff of smoke.',pet:['Pip wiggles happily.','Pip hiccups a tiny fireball!','Pip purrs a smoke ring.']},
 {n:'Grumbles',c:'#8a7fd6',b:'#e4defc',w:'#5a4fa8',h:'#ffcf40',mood:'grumpy',likes:['red'],fz:['red'],tag:'Grumpy, only eats red',bad:'Grumbles turns up its snout and sulks.',pet:['Grumbles pretends not to notice.','Grumbles huffs. Keep trying.','Grumbles secretly smiles!']},
 {n:'Wick',c:'#ffd15c',b:'#fff6d6',w:'#ff9f6b',h:'#ff6b4a',mood:'happy',likes:['candle'],fz:['yellow','orange'],tag:'Only eats candle flames',bad:'Wick ignores the campfire. Light a candle!',pet:['Wick giggles.','Wick nuzzles your hand.','Wick glows a little brighter.']},
 {n:'Frostbite',c:'#7cc0ff',b:'#e8f5ff',w:'#4b7fd6',h:'#ffffff',mood:'sleepy',likes:['blue'],fz:['blue'],tag:'Only eats blue flames',bad:'Too hot! Frostbite gets the hiccups.',pet:['Frostbite feels chilly and soft.','Frostbite yawns a snowflake.','Frostbite leans into your hand.']},
 {n:'Clover',c:'#8fd36a',b:'#f0ffe0',w:'#4fa65a',h:'#ffcf40',mood:'sleepy',likes:['green'],fz:['green'],tag:'Green flames, then a nap',bad:'Clover yawns and waits for something green.',pet:['Clover snores softly.','Clover rolls over for belly rubs.','Clover mumbles happily.']},
 {n:'Duchess',c:'#ff9cc6',b:'#fff0f7',w:'#c45a9b',h:'#ffd86b',mood:'happy',likes:['purple'],fz:['purple'],tag:'Fancy, only eats purple',bad:'Duchess sniffs. That is not purple, darling.',pet:['Duchess allows it. Briefly.','Duchess poses for you.','Duchess hums a fancy tune.']}
];
const STG=['Hatchling','Youngling','Teen','Grown'];
const HS=[1.45,1.25,1.1,1];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const NM={red:'red',orange:'orange',yellow:'yellow',blue:'blue',green:'green',purple:'purple',candle:'candle'};

/* ---------- drawing ---------- */
function shade(h,k=.8){const n=parseInt(h.slice(1),16);return`rgb(${(n>>16)*k|0},${(n>>8&255)*k|0},${(n&255)*k|0})`}
function dragon(g,x,y,s,o){
 const t=o.t||0,ph=o.ph||0,st=o.stage??3,hs=HS[st],ws=[.4,.65,.85,1][st];
 g.save();g.translate(x,y+Math.sin(t*2.2+ph)*s*.015);g.scale(o.flip?-s:s,s);
 g.lineJoin='round';g.lineCap='round';
 const F=c=>{g.fillStyle=c;g.fill()};
 if(!o.fly){g.beginPath();g.ellipse(0,.28,.38,.05,0,0,7);g.fillStyle='rgba(60,20,40,.15)';g.fill()}
 const tw=Math.sin(t*3+ph)*.05;
 g.beginPath();g.moveTo(-.15,.04);g.quadraticCurveTo(-.55,.3,-.64,-.02+tw);g.quadraticCurveTo(-.5,.18,-.1,.2);g.closePath();F(o.c);
 g.beginPath();g.moveTo(-.64,-.02+tw);g.lineTo(-.77,-.11+tw);g.lineTo(-.68,.07+tw);g.closePath();F(o.h);
 const fl=Math.sin(t*(o.fly?12:2.5)+ph)*(o.fly?.35:.05);
 g.save();g.translate(-.02,-.14);g.scale(ws,ws);g.rotate(-fl);
 g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-.1,-.45,-.42,-.5);g.quadraticCurveTo(-.36,-.36,-.42,-.26);g.quadraticCurveTo(-.3,-.21,-.34,-.1);g.quadraticCurveTo(-.15,-.08,-.06,.06);g.closePath();F(o.w);
 g.restore();
 g.beginPath();g.ellipse(-.13,.2,.08,.07,0,0,7);F(o.flat?o.c:shade(o.c));
 for(let i=0;i<3;i++){const a=-2.25+i*.38,px=Math.cos(a)*.29,py=Math.sin(a)*.23;g.beginPath();g.moveTo(px-.045,py+.03);g.lineTo(px+Math.cos(a)*.09,py+Math.sin(a)*.09);g.lineTo(px+.045,py+.03);g.closePath();F(o.h)}
 g.beginPath();g.ellipse(0,0,.3,.24,0,0,7);F(o.c);
 g.beginPath();g.ellipse(.07,.05,.16,.16,0,0,7);F(o.b);
 g.beginPath();g.ellipse(.13,.21,.08,.065,0,0,7);F(o.c);
 g.save();g.translate(.22,-.24);g.scale(hs,hs);
 g.beginPath();g.moveTo(-.1,-.1);g.lineTo(-.16,-.27);g.lineTo(-.01,-.15);g.closePath();F(o.h);
 g.beginPath();g.moveTo(.02,-.15);g.lineTo(.05,-.3);g.lineTo(.11,-.12);g.closePath();F(o.h);
 g.beginPath();g.arc(0,0,.16,0,7);F(o.c);
 g.beginPath();g.ellipse(.15,.04,.12,.085,0,0,7);F(o.c);
 if(o.flat){g.restore();g.restore();return}
 g.beginPath();g.arc(.23,0,.013,0,7);g.fillStyle='rgba(42,22,54,.45)';g.fill();
 g.beginPath();g.ellipse(.02,.07,.045,.028,0,0,7);g.fillStyle='rgba(255,110,140,.45)';g.fill();
 g.strokeStyle=INK;g.lineWidth=.02;
 const bl=((t+ph)%4)<.13;
 if(o.joy){g.beginPath();g.arc(.03,0,.04,Math.PI+.35,-.35);g.stroke()}
 else if(bl||o.mood==='sleepy'){g.beginPath();g.arc(.03,-.035,.04,.35,Math.PI-.35);g.stroke()}
 else{g.beginPath();g.arc(.03,-.03,.052,0,7);g.fillStyle='#fff';g.fill();g.beginPath();g.arc(.045,-.028,.033,0,7);g.fillStyle=INK;g.fill();g.beginPath();g.arc(.055,-.042,.012,0,7);g.fillStyle='#fff';g.fill()}
 if(o.mood==='grumpy'&&!o.joy){g.beginPath();g.moveTo(-.03,-.115);g.lineTo(.1,-.075);g.stroke()}
 if(o.open){g.beginPath();g.ellipse(.2,.085,.055,.04,0,0,7);g.fillStyle='#5a1a2a';g.fill()}
 else if(o.mood==='grumpy'&&!o.joy){g.beginPath();g.arc(.17,.12,.035,Math.PI+.7,-.5);g.stroke()}
 else{g.beginPath();g.arc(.17,.05,.04,.5,Math.PI-.7);g.stroke()}
 g.restore();g.restore();
}
const mouth=(x,y,s,st,flip)=>[x+(.22+.22*HS[st])*s*(flip?-1:1),y+(-.24+.08*HS[st])*s];
const nose=(x,y,s,st,flip)=>[x+(.22+.24*HS[st])*s*(flip?-1:1),y+(-.24)*s];
function flame(g,x,y,sz,col,t,sparks=true){
 const p=FL[col];if(!p)return;
 [[1,p[0]],[.68,p[1]],[.38,p[2]]].forEach(([k,c],i)=>{
  const sw=Math.sin(t*9+i*1.7)*sz*.14*k,h=sz*(1.55+Math.sin(t*13+i)*.12)*k,w=sz*.55*k;
  g.beginPath();g.moveTo(x-w,y);g.bezierCurveTo(x-w,y-h*.5,x+sw-w*.2,y-h*.75,x+sw,y-h);g.bezierCurveTo(x+sw+w*.2,y-h*.75,x+w,y-h*.5,x+w,y);g.quadraticCurveTo(x,y+w*.5,x-w,y);g.fillStyle=c;g.fill();
 });
 if(sparks)for(let i=0;i<5;i++){const q=(t*.8+i/5)%1;g.globalAlpha=1-q;g.fillStyle=p[1];g.beginPath();g.arc(x+Math.sin(i*5+t*2)*sz*.5,y-sz*1.3-q*sz*1.6,Math.max(1,sz*.06),0,7);g.fill()}
 g.globalAlpha=1;
}
function pit(g,x,y,s){
 [[.35,'#8b5a44'],[-.35,'#a66a4f']].forEach(([a,c])=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.roundRect(-s*.75,-s*.1,s*1.5,s*.2,s*.1);g.fillStyle=c;g.fill();g.restore()});
 [-1,-.55,0,.55,1].forEach((k,i)=>{g.beginPath();g.ellipse(x+k*s*.95,y+s*.18-Math.abs(k)*s*.08,s*.2,s*.14,0,0,7);g.fillStyle=i%2?'#b7a0ad':'#cdb7c2';g.fill()});
}
function candle(g,x,y,s,lit,t,i){const h=s*(.8+(i%2)*.25);g.fillStyle=['#fff3d6','#ffd9e8','#d9f0ff'][i%3];g.beginPath();g.roundRect(x-s*.15,y-h,s*.3,h,Math.max(2,s*.08));g.fill();g.fillStyle='#5a4670';g.fillRect(x-1,y-h-s*.12,2,s*.12);if(lit)flame(g,x,y-h-s*.08,s*.22,'yellow',t+i,false)}
function heart(g,x,y,s,c){g.beginPath();g.moveTo(x,y+s*.3);g.bezierCurveTo(x-s*.8,y-s*.3,x-s*.3,y-s*.9,x,y-s*.35);g.bezierCurveTo(x+s*.3,y-s*.9,x+s*.8,y-s*.3,x,y+s*.3);g.fillStyle=c;g.fill()}
function bubble(g,x,y,r,col,t,pat){
 g.fillStyle='#fff';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.beginPath();g.arc(x+r*.55,y+r*1.15,r*.22,0,7);g.fill();g.beginPath();g.arc(x+r*.8,y+r*1.5,r*.12,0,7);g.fill();
 if(col==='candle')candle(g,x,y+r*.55,r*.7,true,t,0);else flame(g,x,y+r*.5,r*.6,col,t,false);
 if(pat!=null){g.beginPath();g.arc(x,y,r+3,-Math.PI/2,-Math.PI/2+Math.max(0,pat)*Math.PI*2);g.strokeStyle=pat>.35?'#21a593':'#ff6b4a';g.lineWidth=Math.max(3,r*.16);g.lineCap='round';g.stroke()}
}
function egg(g,x,y,s,col,wob){g.save();g.translate(x,y);g.rotate(wob);g.beginPath();g.ellipse(0,-s*.55,s*.42,s*.56,0,0,7);g.fillStyle='#fff2c8';g.fill();g.fillStyle=col;[[-.16,-.75,.09],[.15,-.45,.08],[-.08,-.25,.07],[.17,-.85,.06]].forEach(([a,b,r])=>{g.beginPath();g.arc(a*s,b*s,r*s,0,7);g.fill()});g.restore()}
function scene(g,W,H,gy,t){
 const gd=g.createLinearGradient(0,0,0,gy);gd.addColorStop(0,'#ffe4d2');gd.addColorStop(1,'#ffc3b4');g.fillStyle=gd;g.fillRect(0,0,W,H);
 g.fillStyle='#fff6f0';[[.18,.2,1],[.48,.1,.7]].forEach(([cx,cy,k])=>{g.beginPath();g.roundRect(W*cx-40*k,gy*cy,80*k,18*k,9*k);g.fill();g.beginPath();g.arc(W*cx-6*k,gy*cy+2,14*k,0,7);g.fill()});
 const vx=W*.74,vt=gy*.36,vw=Math.min(W*.3,gy*.45);
 g.fillStyle='#c98aa6';g.beginPath();g.moveTo(vx-vw*1.1,gy);g.lineTo(vx-vw*.16,vt);g.lineTo(vx+vw*.16,vt);g.lineTo(vx+vw*1.1,gy);g.fill();
 g.fillStyle='#ff8a5c';g.beginPath();g.moveTo(vx-vw*.16,vt);g.lineTo(vx+vw*.16,vt);g.lineTo(vx+vw*.12,vt+vw*.14);g.lineTo(vx+vw*.04,vt+vw*.08);g.lineTo(vx-vw*.04,vt+vw*.16);g.lineTo(vx-vw*.1,vt+vw*.08);g.closePath();g.fill();
 for(let i=0;i<3;i++){const q=(t*.15+i/3)%1;g.globalAlpha=(1-q)*.8;g.fillStyle='#fff';g.beginPath();g.arc(vx+Math.sin(q*6)*8,vt-6-q*gy*.25,6+q*14,0,7);g.fill()}
 g.globalAlpha=1;
 g.fillStyle='#8fd08a';g.fillRect(0,gy+8,W,H);g.fillStyle='#b9e8a0';g.beginPath();g.moveTo(0,gy+10);for(let x=0;x<=W;x+=W/8)g.quadraticCurveTo(x+W/16,gy-8,x+W/8,gy+2);g.lineTo(W,H);g.lineTo(0,H);g.fill();
}
function pill(g,x,y,lines,big){g.font=`800 ${big}px Nunito,sans-serif`;let w=0;lines.forEach((l,i)=>{g.font=`${i?700:800} ${i?big-3:big}px Nunito,sans-serif`;w=Math.max(w,g.measureText(l).width)});const h=lines.length*(big+5)+12;g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.roundRect(x,y,w+24,h,16);g.fill();g.fillStyle=INK;lines.forEach((l,i)=>{g.font=`${i?700:800} ${i?big-3:big}px Nunito,sans-serif`;g.fillText(l,x+12,y+6+big+i*(big+5))})}

/* ---------- shared UI ---------- */
const BTN='font:800 15px Nunito,sans-serif;border:0;border-radius:999px;padding:0 14px;min-height:44px;background:#ffe9dc;color:#2a1636;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;box-shadow:0 3px 0 rgba(42,22,54,.15);';
function el(tag,css,html,parent){const e=document.createElement(tag);if(css)e.style.cssText=css;if(html!=null)e.innerHTML=html;if(parent)parent.appendChild(e);return e}
function btn(parent,html,extra){const b=el('button',BTN+(extra||''),html,parent);b.type='button';return b}
const sw=c=>`<span style="width:14px;height:14px;border-radius:50%;background:${c};display:inline-block;flex:none"></span>`;
function canvasIn(box){const cv=el('canvas','display:block;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent',null,box);for(const ev of ['contextmenu','selectstart','dblclick'])cv.addEventListener(ev,e=>e.preventDefault());return cv}

/* ---------- the lair ---------- */
const KEY='heights-dragon-v1';
function loadSave(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&typeof s==='object')return s}catch(e){}return null}
function writeSave(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}

function lair(box,api){
 const P=Object.assign({k:0,stage:0,good:0,phase:'egg',warm:0,raised:0,book:[0,0,0,0,0,0],met:[0,0,0,0,0,0],meals:0,next:1,last:0},loadSave()||{});
 if(P.phase!=='egg'&&P.phase!=='live')P.phase='egg';
 const away=P.last?Date.now()-P.last:0;
 const S={fuel:.45,heat:.35,pw:null,fan:false,candles:0,wish:null,joy:0,hearts:[],puffs:[],rings:[],stream:0,sc:null,hatch:0,fly:0,wob:0,pets:0,smile:0,fanSnd:0,drag:null};
 const cv=canvasIn(box),g=cv.getContext('2d');
 const top=el('div','position:absolute;right:10px;top:10px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;z-index:3',null,box);
 const bBook=btn(top,'Dragon book'),bFz=btn(top,'Feeding Frenzy','background:#ff6b4a;color:#fff');
 const bar=el('div','position:absolute;left:0;right:0;bottom:0;padding:8px 10px calc(10px + env(safe-area-inset-bottom));background:rgba(255,243,228,.94);display:flex;flex-direction:column;gap:8px;z-index:3',null,box);
 const msg=el('div','font:800 15.5px/1.3 Nunito,sans-serif;color:#2a1636;text-align:center;min-height:21px','',bar);
 const row=el('div','display:flex;flex-wrap:wrap;gap:7px;justify-content:center',null,bar);
 const bStick=btn(row,'Add a stick'),bFan=btn(row,'Fan (hold)');
 const pws={};['blue','green','purple'].forEach(c=>pws[c]=btn(row,sw(FL[c][0])+c[0].toUpperCase()+c.slice(1)));
 const bCandle=btn(row,'Light a candle');
 const bFeed=btn(row,'Feed','background:#ff6b4a;color:#fff;padding:0 22px');
 let W=1,H=1,dpr=1,sh=1,raf=0,last=performance.now(),T=0,msgT=0,dead=false;
 const say=(m,hold)=>{msg.textContent=m;msgT=hold||0};
 const save=()=>{P.last=Date.now();writeSave(P)};
 const D=()=>R[P.k];
 const fcol=()=>S.fuel<.06?null:S.pw||(S.heat<.34?'red':S.heat<.67?'orange':'yellow');
 const newWish=()=>{S.wish=pick(D().likes)};
 function setPw(c){S.pw=S.pw===c?null:c;for(const k in pws){const on=k===S.pw;pws[k].style.background=on?'#2a1636':'#ffe9dc';pws[k].style.color=on?'#ffcf40':'#2a1636'}if(S.pw)api.tone(700,.18,'sine',.07,500)}
 function layout(){
  const d=dpr;W=box.clientWidth||360;H=box.clientHeight||600;dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);sh=Math.max(200,H-bar.offsetHeight);
 }
 const ro=new ResizeObserver(layout);ro.observe(box);layout();
 // positions
 const geo=()=>{const u=Math.min(W,sh*1.1),gy=sh*.62,base=sh*.86;const s=Math.min(u*[.3,.36,.42,.48][P.stage],sh*.5);return{u,gy,base,fx:W*.3,dx:W*.7,s,ps:u*.09}};
 if(P.phase==='live'){newWish();if(away>8*3600e3)say(`${D().n} missed you! It's extra hungry.`,4);else say(`${D().n} wants a ${NM[S.wish]} ${S.wish==='candle'?'flame':'flame'}.`)}
 else say(P.raised||P.met.some(x=>x)?'A new egg! Keep the fire going to keep it warm.':'Welcome to Volcano Isle! Keep the fire going to warm the dragon egg.');
 function refreshBtns(){const live=P.phase==='live';const wick=live&&D().likes[0]==='candle';bCandle.style.display=wick?'':'none';bFeed.disabled=!live;bFeed.style.opacity=live?1:.45;layout()}
 refreshBtns();
 // actions
 bStick.onclick=()=>{S.fuel=Math.min(1,S.fuel+.3);S.heat=Math.min(1,S.heat+.04);api.sfx('hit');api.tone(160,.12,'triangle',.08,-60);if(!msgT)say(S.fuel>.9?'That is a big fire!':'Crackle! The fire grows.')};
 bFan.addEventListener('pointerdown',e=>{S.fan=true;try{bFan.setPointerCapture(e.pointerId)}catch(x){}});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])bFan.addEventListener(ev,()=>S.fan=false);
 bFan.onclick=e=>{if(e.detail===0)S.heat=Math.min(1,S.heat+.2)};
 for(const c in pws)pws[c].onclick=()=>setPw(c);
 bCandle.onclick=()=>{if(S.candles<3){S.candles++;api.tone(900,.1,'triangle',.08,200);say(`Candle ${S.candles} is lit. Now feed ${D().n}!`)}else say('All three candles are lit.')};
 bFeed.onclick=()=>{
  if(P.phase!=='live'||S.stream>0||S.joy>0)return;
  if(S.wish==='candle'){if(S.candles>0){S.sc='candle';S.stream=.7;api.sfx('swish')}else say('Wick only eats candle flames. Light a candle first!');return}
  const c=fcol();if(!c){say('The fire went out. Add a stick first.');return}
  S.sc=c;S.stream=.7;api.sfx('swish');
 };
 bBook.onclick=()=>openBook();
 bFz.onclick=()=>{cleanup();location.hash='dragonfrenzy'};
 function judge(){
  const d=D(),G=geo(),[mx,my]=mouth(G.dx,G.base,G.s,P.stage,true);
  if(S.sc==='candle')S.candles--;else{S.fuel=Math.max(.12,S.fuel-.2);S.heat=Math.max(0,S.heat-.25);if(S.pw)setPw(S.pw)}
  if(S.sc===S.wish){P.meals++;P.good++;S.joy=1.3;api.sfx('score');for(let i=0;i<4;i++)S.hearts.push({x:mx+i*10-15,y:my-10-i*6,a:-i*.12});
   if(P.good>=2){P.good=0;if(P.stage<3){P.stage++;api.sfx('power');say(`Yum! ${d.n} grew into a ${STG[P.stage].toLowerCase()}!`,2.5)}else{P.phase='fly';S.fly=0;api.sfx('fire');say(`${d.n} is all grown up! Wave goodbye...`,3)}}
   else say(`Yum! ${d.n} loved that ${S.sc==='candle'?'candle':NM[S.sc]} flame.`,2);
   if(d.n==='Pip')S.puffs.push({x:mx,y:my,vx:-1,a:0,fire:1});
   newWish();
  }else{for(let i=0;i<5;i++)S.puffs.push({x:mx,y:my,vx:Math.random()*2-1.4,a:-i*.05});api.tone(240,.25,'sawtooth',.07,-140);say(`${d.bad} It wants ${S.wish==='candle'?'a candle flame':NM[S.wish]}.`,2.5)}
  save();refreshBtns();
 }
 function pet(){
  const d=D(),G=geo();S.pets++;api.tone(95+Math.random()*20,.35,'sine',.12,15);
  const [nx,ny]=nose(G.dx,G.base,G.s,P.stage,true);S.rings.push({x:nx,y:ny,a:0});
  S.hearts.push({x:G.dx+(Math.random()-.5)*G.s*.4,y:G.base-G.s*.5,a:0});
  if(d.mood==='grumpy'){if(S.pets%3===0){S.smile=2;say(d.pet[2],2)}else say(d.pet[S.pets%3===1?0:1],1.5)}
  else{S.smile=1;say(pick(d.pet),1.5)}
 }
 // pointer: pet the dragon, swipe the fire to fan it, tap the egg
 cv.addEventListener('pointerdown',e=>{
  const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,G=geo();
  if(P.phase==='live'&&Math.hypot(x-G.dx,y-(G.base-G.s*.2))<G.s*.55){S.drag={k:'pet',x,y,d:0};pet()}
  else if(Math.hypot(x-G.fx,y-(G.base-G.ps*1.2))<G.u*.22){S.drag={k:'fan',x,y}}
  else if(P.phase==='egg'&&Math.hypot(x-W*.55,y-(G.base-G.u*.1))<G.u*.18){S.wob=1;api.tone(400,.08,'triangle',.08,80);say(P.warm>.6?'It\'s wiggling! Almost ready.':'Something moves inside. Keep the fire going!',2)}
  else return;
  try{cv.setPointerCapture(e.pointerId)}catch(x){}
 });
 cv.addEventListener('pointermove',e=>{if(!S.drag)return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,m=Math.hypot(x-S.drag.x,y-S.drag.y);S.drag.x=x;S.drag.y=y;
  if(S.drag.k==='fan'){S.heat=Math.min(1,S.heat+m/Math.max(300,W)*.9);if(T-S.fanSnd>.3){S.fanSnd=T;api.sfx('swish')}}
  else{S.drag.d+=m;if(S.drag.d>70){S.drag.d=0;pet()}}});
 for(const ev of ['pointerup','pointercancel'])cv.addEventListener(ev,()=>S.drag=null);
 // dragon book
 let bookEl=null;
 function openBook(){
  if(bookEl){bookEl.remove();bookEl=null;return}
  bookEl=el('div','position:absolute;inset:0;z-index:5;background:rgba(42,22,54,.55);display:flex;align-items:center;justify-content:center;padding:14px',null,box);
  const p=el('div','background:#fff3e4;color:#2a1636;border-radius:22px;padding:16px;max-width:520px;width:100%;max-height:100%;overflow:auto;font:16px/1.4 Nunito,sans-serif',`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 style="font:800 26px 'Baloo 2',Nunito,sans-serif;margin:0">Dragon book</h2></div><p style="margin:4px 0 12px">Dragons raised: <b>${P.raised}</b></p>`,bookEl);
  const close=btn(p.firstChild,'Close');close.onclick=openBook;
  const gr=el('div','display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px',null,p);
  R.forEach((d,i)=>{const seen=P.met[i]||P.book[i];const c=el('div','background:#fff;border-radius:16px;padding:8px;text-align:center',null,gr);
   const mc=el('canvas','width:100%;height:110px;object-fit:contain;display:block',null,c);mc.width=240;mc.height=180;const m=mc.getContext('2d');
   m.fillStyle='#b9e8a0';m.beginPath();m.ellipse(120,160,110,18,0,0,7);m.fill();
   dragon(m,130,140,120,seen?{c:d.c,b:d.b,w:d.w,h:d.h,mood:d.mood,stage:3,flip:true,t:1}:{c:'#cbbdca',b:'#cbbdca',w:'#cbbdca',h:'#cbbdca',stage:3,flip:true,t:0,flat:1});
   el('div','font:800 18px Nunito,sans-serif',seen?d.n:'???',c);
   el('div','font:700 13.5px Nunito,sans-serif;color:#5e4466',seen?`${d.tag}<br>Raised: ${P.book[i]}`:'Not hatched yet',c)});
  close.focus();
 }
 // loop
 function frame(now){
  if(dead)return;raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;if(msgT>0)msgT-=dt;
  S.fuel=Math.max(0,S.fuel-dt*.018);S.heat=S.fan?Math.min(1,S.heat+dt*.45):Math.max(0,S.heat-dt*.06);if(S.fuel<.06)S.heat=0;
  if(S.fan&&T-S.fanSnd>.35){S.fanSnd=T;api.sfx('swish')}
  const G=geo();g.setTransform(dpr,0,0,dpr,0,0);
  scene(g,W,H,G.gy,T);
  // stick pile
  const px=Math.max(26,W*.08);for(let i=0;i<4;i++){g.save();g.translate(px,G.base-4-i*5);g.rotate(i%2?.12:-.1);g.fillStyle=i%2?'#a66a4f':'#8b5a44';g.beginPath();g.roundRect(-G.ps*.7,-G.ps*.08,G.ps*1.4,G.ps*.16,G.ps*.08);g.fill();g.restore()}
  // fire
  const c=fcol(),fs=G.u*(.045+S.fuel*.075);
  pit(g,G.fx,G.base,G.ps);
  if(c)flame(g,G.fx,G.base-G.ps*.1,fs,c,T);else{g.globalAlpha=.6;g.fillStyle='#cfc2cc';for(let i=0;i<3;i++){const q=(T*.5+i/3)%1;g.beginPath();g.arc(G.fx+Math.sin(q*5)*6,G.base-10-q*G.u*.15,5+q*8,0,7);g.fill()}g.globalAlpha=1}
  // candles
  for(let i=0;i<S.candles;i++)candle(g,G.fx+G.ps*1.5+i*G.ps*.55,G.base+G.ps*.1,G.ps*.6,true,T,i);
  // dragon / egg
  const d=D();
  if(P.phase==='egg'){
   const lit=S.fuel>.06;P.warm=Math.max(0,Math.min(1,P.warm+dt*(lit?.07+S.heat*.06:-.01)));
   S.wob=Math.max(0,S.wob-dt*1.5);const near=P.warm>.75?Math.max(0,Math.sin(T*2)):0;
   const ex=W*.55,es=G.u*.26;egg(g,ex,G.base,es,d.c,Math.sin(T*16)*.12*Math.max(S.wob,near));
   g.beginPath();g.arc(ex,G.base-es*.55,es*.75,-Math.PI/2,-Math.PI/2+P.warm*Math.PI*2);g.strokeStyle='#ff6b4a';g.lineWidth=5;g.lineCap='round';g.stroke();
   if(!lit&&!msgT)say('The fire went out and the egg is getting cold. Add a stick!');
   if(P.warm>=1){P.phase='hatch';S.hatch=0;api.sfx('strike');P.met[P.k]=1;save()}
  }else if(P.phase==='hatch'){
   S.hatch+=dt;const ex=W*.55,es=G.u*.26;
   g.fillStyle='#fff2c8';for(let i=0;i<6;i++){const a=i/6*7,r=S.hatch*G.u*.5;g.beginPath();g.arc(ex+Math.cos(a)*r,G.base-es*.55+Math.sin(a)*r+S.hatch*S.hatch*60,es*.12,0,7);g.fill()}
   dragon(g,ex,G.base,G.u*.3*Math.min(1,S.hatch*1.5),{c:d.c,b:d.b,w:d.w,h:d.h,mood:'happy',stage:0,flip:true,t:T,joy:1});
   if(S.hatch>1.2){P.phase='live';P.stage=0;P.good=0;newWish();save();refreshBtns();say(`Meet ${d.n}! ${d.tag}. It wants a ${S.wish==='candle'?'candle':NM[S.wish]} flame.`,3.5)}
  }else{
   let dx=G.dx,dy=G.base;
   if(P.phase==='fly'){S.fly+=dt;dx+=S.fly*S.fly*60;dy-=S.fly*G.u*.4;
    if(S.fly>3){P.raised++;P.book[P.k]++;P.k=P.next<R.length?P.next++:(P.k+1+Math.floor(Math.random()*(R.length-1)))%R.length;P.phase='egg';P.warm=0;P.stage=0;P.good=0;S.candles=0;save();refreshBtns();
     say(`It flew off and left you a new egg! Dragons raised: ${P.raised}.`,4);if(api.submit)api.submit(P.raised)}}
   if(P.phase!=='egg'){
    const open=S.stream>0,joy=S.joy>0||S.smile>0;
    dragon(g,dx,dy,G.s,{c:d.c,b:d.b,w:d.w,h:d.h,mood:d.mood,stage:P.stage,flip:true,t:T,joy,open,fly:P.phase==='fly'});
    if(P.phase==='live'){
     const [mx,my]=mouth(dx,dy,G.s,P.stage,true);
     if(S.stream>0){S.stream-=dt;const sx=S.sc==='candle'?G.fx+G.ps*1.5:G.fx,sy=S.sc==='candle'?G.base-G.ps*.8:G.base-fs*1.2,cols=S.sc==='candle'?FL.yellow:FL[S.sc];
      for(let i=0;i<9;i++){const q=((1-S.stream/.7)*1.4+i/9)%1;g.beginPath();g.arc(sx+(mx-sx)*q,sy+(my-sy)*q-Math.sin(q*Math.PI)*G.u*.1,Math.max(3,G.u*.016)-q*2,0,7);g.fillStyle=cols[i%3];g.fill()}
      if(S.stream<=0)judge()}
     else if(S.joy<=0&&S.wish){const br=Math.max(20,G.u*.065);bubble(g,Math.max(br+6,dx-G.s*.25),Math.max(br+6,dy-G.s*.85-br*1.6),br,S.wish,T)}
    }
   }
  }
  S.joy-=dt;S.smile=Math.max(0,S.smile-dt);
  S.rings=S.rings.filter(r=>(r.a+=dt)<1.4);S.rings.forEach(r=>{g.globalAlpha=1-r.a/1.4;g.strokeStyle='#cbbdca';g.lineWidth=3;g.beginPath();g.ellipse(r.x-r.a*20,r.y-r.a*45,6+r.a*10,4+r.a*6,0,0,7);g.stroke()});
  S.hearts=S.hearts.filter(h=>(h.a+=dt)<1.4);S.hearts.forEach(h=>{if(h.a<0)return;g.globalAlpha=1-h.a/1.4;heart(g,h.x+Math.sin(h.a*5)*6,h.y-h.a*50,Math.max(12,G.u*.035),'#ff6b8a')});
  S.puffs=S.puffs.filter(p=>(p.a+=dt)<1);S.puffs.forEach(p=>{if(p.a<0)return;g.globalAlpha=1-p.a;if(p.fire)flame(g,p.x-p.a*60,p.y-p.a*40,8,'orange',T,false);else{g.fillStyle='#b8aab8';g.beginPath();g.arc(p.x+p.vx*p.a*40,p.y-p.a*20,6+p.a*14,0,7);g.fill()}});
  g.globalAlpha=1;
  // hud
  const lines=P.phase==='egg'||P.phase==='hatch'?['Dragon egg',`Warmth ${Math.round(P.warm*100)}%`]:[`${d.n} · ${STG[P.stage]}`,P.phase==='fly'?'Flying off!':P.stage<3?`Meals to grow: ${2-P.good}`:`Meals until it flies: ${2-P.good}`];
  lines.push(`Dragons raised: ${P.raised}`);
  pill(g,10,10,lines,15);
 }
 raf=requestAnimationFrame(frame);
 const onKey=e=>{if(bookEl&&e.key==='Escape'){openBook();e.stopPropagation()}};
 addEventListener('keydown',onKey,true);
 function cleanup(){if(dead)return;dead=true;cancelAnimationFrame(raf);ro.disconnect();removeEventListener('keydown',onKey,true);save();box.innerHTML=''}
 return {stop:cleanup};
}

/* ---------- feeding frenzy ---------- */
function frenzy(box,api){
 const cv=canvasIn(box),g=cv.getContext('2d');
 const bar=el('div','position:absolute;left:0;right:0;bottom:0;padding:8px 10px calc(10px + env(safe-area-inset-bottom));background:rgba(255,243,228,.94);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;z-index:3',null,box);
 const bs=COLS.map((c,i)=>{const b=btn(bar,sw(FL[c][0])+c[0].toUpperCase()+c.slice(1),'min-height:52px;font-size:16px');b.onpointerdown=e=>{e.preventDefault();tap(c)};b.onclick=e=>{if(e.detail===0)tap(c)};return b});
 let W=1,H=1,dpr=1,sh=1,raf=0,last=performance.now(),T=0,dead=false;
 function layout(){W=box.clientWidth||360;H=box.clientHeight||600;dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);sh=Math.max(200,H-bar.offsetHeight)}
 const ro=new ResizeObserver(layout);ro.observe(box);layout();
 const nd=i=>{const k=Math.floor(Math.random()*R.length);return{k,wish:pick(R[k].fz),pat:1,joy:0,puff:0,ph:i*1.3}};
 const F={state:'count',t0:0,time:30,score:0,combo:0,maxc:0,fed:0,ds:[0,1,2].map(nd),pops:[],lastN:4,msg:'',msgT:0};
 function tap(c){
  if(F.state!=='play')return;
  const cand=F.ds.filter(d=>d.wish===c&&d.joy<=0&&d.puff<=0).sort((a,b)=>a.pat-b.pat)[0];
  if(cand){const add=1+Math.min(F.combo,4);F.score+=add;F.combo++;F.maxc=Math.max(F.maxc,F.combo);F.fed++;cand.joy=.5;api.tone(520+Math.min(F.combo,6)*70,.12,'triangle',.12);F.pops.push({d:cand,txt:'+'+add,a:0})}
  else{F.combo=0;F.msg=`Nobody wanted ${c}!`;F.msgT=1;api.tone(200,.2,'sawtooth',.07,-90)}
 }
 const onKey=e=>{const n=+e.key;if(n>=1&&n<=6){tap(COLS[n-1])}};
 addEventListener('keydown',onKey);
 function frame(now){
  if(dead)return;raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;
  if(F.state==='count'){F.t0+=dt;const n=Math.ceil(3-F.t0);if(n!==F.lastN){F.lastN=n;api.sfx(n>0?'tick':'go')}if(F.t0>=3)F.state='play'}
  else if(F.state==='play'){const before=Math.ceil(F.time);F.time-=dt;const s=Math.ceil(F.time);if(s<=5&&s>0&&s!==before)api.sfx('tick');
   if(F.time<=0){F.time=0;F.state='done';bs.forEach(b=>b.disabled=true);setTimeout(()=>{if(!dead)api.finish(F.score,`You fed ${F.fed} dragon${F.fed===1?'':'s'}. Best streak: ${F.maxc} in a row.`)},700)}}
  const gy=sh*.6,base=sh*.9,s=Math.min(W*.22,sh*.3),br=Math.max(18,s*.26);
  g.setTransform(dpr,0,0,dpr,0,0);scene(g,W,H,gy,T);
  const rate=1/7+(30-F.time)*.004;
  F.ds.forEach((d,i)=>{
   const x=W*[.18,.5,.82][i],r=R[d.k];
   if(F.state==='play'&&d.joy<=0&&d.puff<=0){d.pat-=dt*rate;if(d.pat<=0){d.puff=.6;F.combo=0;api.tone(150,.3,'sine',.1,-60)}}
   if(d.joy>0){d.joy-=dt;if(d.joy<=0)F.ds[i]=nd(i)}
   if(d.puff>0){d.puff-=dt;if(d.puff<=0)F.ds[i]=nd(i)}
   dragon(g,x,base,s,{c:r.c,b:r.b,w:r.w,h:r.h,mood:d.puff>0?'grumpy':r.mood,stage:2,t:T,ph:d.ph,joy:d.joy>0,open:d.joy>0,flip:i===2});
   const by=base-s*.85-br*1.7;
   if(d.joy>0){g.globalAlpha=Math.min(1,d.joy*2);heart(g,x,by+d.joy*20,br*.9,'#ff6b8a');g.globalAlpha=1}
   else if(d.puff>0){g.globalAlpha=d.puff;g.fillStyle='#9d8fa0';g.beginPath();g.arc(x,by,br*.8+(.6-d.puff)*30,0,7);g.fill();g.globalAlpha=1}
   else bubble(g,x-s*.1*(i===2?-1:1),by,br,d.wish,T,F.state==='play'?d.pat:null);
  });
  F.pops=F.pops.filter(p=>(p.a+=dt)<.8);
  // hud
  g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.roundRect(10,10,W-20,40,20);g.fill();
  g.fillStyle=INK;g.font='800 18px Nunito,sans-serif';g.fillText(`Score ${F.score}`,24,37);
  const bx=Math.min(150,W*.36),bw=W-bx-26;
  g.fillStyle='#ffd9c4';g.beginPath();g.roundRect(bx,24,bw,12,6);g.fill();
  g.fillStyle=F.time<8?'#ff6b4a':'#21a593';g.beginPath();g.roundRect(bx,24,Math.max(0,bw*F.time/30),12,6);g.fill();
  g.textAlign='center';
  if(F.combo>1){g.font='800 17px Nunito,sans-serif';g.fillStyle='#ff6b4a';g.fillText(`${F.combo} in a row! +${1+Math.min(F.combo,4)} each`,W/2,74)}
  if(F.msgT>0){F.msgT-=dt;g.font='800 17px Nunito,sans-serif';g.fillStyle=INK;g.fillText(F.msg,W/2,98)}
  if(F.state==='count'){g.fillStyle='rgba(42,22,54,.8)';g.beginPath();g.roundRect(W/2-150,sh*.2,300,96,24);g.fill();g.fillStyle='#ffcf40';g.font="800 44px 'Baloo 2',Nunito,sans-serif";g.fillText(String(Math.max(1,Math.ceil(3-F.t0))),W/2,sh*.2+50);g.font='800 15px Nunito,sans-serif';g.fillStyle='#fff';g.fillText('Tap the flame each dragon wants',W/2,sh*.2+80)}
  if(F.state==='done'){g.fillStyle='rgba(42,22,54,.8)';g.beginPath();g.roundRect(W/2-110,sh*.25,220,56,24);g.fill();g.fillStyle='#ffcf40';g.font='800 22px Nunito,sans-serif';g.fillText('Time!',W/2,sh*.25+36)}
  g.textAlign='left';
 }
 raf=requestAnimationFrame(frame);
 return {stop(){dead=true;cancelAnimationFrame(raf);ro.disconnect();removeEventListener('keydown',onKey);cv.remove();bar.remove()}};
}

window.HA_GAMES.dragon={start:lair};
window.HA_GAMES.dragonfrenzy={start:frenzy};
})();
