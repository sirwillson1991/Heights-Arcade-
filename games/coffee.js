/* Heights Coffee: a cozy daily coffee shop game.
   Standalone: index.html calls HA_GAMES.coffee.start(box, api).
   Arcade-ready: api.submit({value, streak, drinks}) is called when scores change (optional). */
(function(){
'use strict';
window.HA_GAMES=window.HA_GAMES||{};

/* ================= helpers ================= */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const mixc=(a,b,t)=>{const A=hex(a),B=hex(b);return '#'+A.map((v,i)=>Math.round(lerp(v,B[i],clamp(t,0,1))).toString(16).padStart(2,'0')).join('')};
const shade=(h,f)=>f<0?mixc(h,'#000000',-f):mixc(h,'#ffffff',f);
const rgba=(h,a)=>{const c=hex(h);return `rgba(${c[0]},${c[1]},${c[2]},${a})`};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>'$'+(Math.abs(v)>=100?Math.round(v).toLocaleString('en-US'):v.toFixed(2));
const dayStr=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return dayStr(d)};
function seeded(str){let h=2166136261>>>0;for(const ch of str)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;h=h||1;return ()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return h/4294967296}}
const starsOf=q=>q>=.85?3:q>=.5?2:1;
const starTxt=n=>'★'.repeat(n)+'☆'.repeat(3-n);

/* ================= game data ================= */
const STAGES=[
 {id:'cart',n:'Coffee cart',cap:3,spawn:8.5,mult:1,cost:0},
 {id:'cafe',n:'Cozy café',cap:4,spawn:7,mult:1.15,cost:900},
 {id:'roastery',n:'Roastery café',cap:5,spawn:5.8,mult:1.3,cost:6000}
];
const SEASONS=[
 {m:[11],n:'Peppermint mocha',steps:['choc','shot','milk','art'],col:'#c98282'},
 {m:[0,1],n:'Honey cinnamon latte',steps:['shot','milk','art'],col:'#d6a15c'},
 {m:[2,3,4],n:'Lavender honey latte',steps:['shot','milk','art'],col:'#b8a2d2'},
 {m:[5,6,7],n:'Iced brown sugar latte',steps:['ice','shot','milk'],col:'#c9955c',iced:1},
 {m:[8,9,10],n:'Maple pecan latte',steps:['shot','milk','art'],col:'#bf7a3e'}
];
const SEASON=SEASONS.find(s=>s.m.includes(new Date().getMonth()));
const DRINKS={
 espresso:{n:'Espresso',p:3,steps:['shot'],cost:0,stage:0,col:'#4a2a18',small:1},
 latte:{n:'Latte',p:4.5,steps:['shot','milk','art'],cost:0,stage:0,col:'#d9b48a'},
 americano:{n:'Americano',p:3.5,steps:['shot','water'],cost:80,stage:0,col:'#3e2214',d:'Espresso stretched with hot water. Quick to make.'},
 cappuccino:{n:'Cappuccino',p:4.75,steps:['shot','milk','art'],cost:150,stage:0,col:'#e6cfae',d:'Extra foamy. Regulars love it.'},
 coldbrew:{n:'Cold brew',p:4.25,steps:['ice','cold'],cost:220,stage:0,col:'#2e170c',iced:1,d:'Smooth and chilled. No milk, no fuss.'},
 mocha:{n:'Mocha',p:5.25,steps:['choc','shot','milk','art'],cost:350,stage:1,col:'#8a5232',d:'Chocolate, espresso and steamed milk.'},
 cortado:{n:'Honey cortado',p:4.75,steps:['shot','milk'],cost:300,stage:1,col:'#b9875a',d:'Small, strong and a touch sweet.'},
 seasonal:{n:SEASON.n,p:6,steps:SEASON.steps,cost:500,stage:1,col:SEASON.col,iced:SEASON.iced,seasonal:1,d:'This season only. Costs more, tips more.'}
};
const STEPS={
 shot:{t:'Pull the shot',btn:'Hold to pull',hint:'Hold the button. Let go when the coffee reaches the line.',dur:2.3,c:.7,band:()=>.1+.035*(S.eq.grinder-1),snd:'shot'},
 milk:{t:'Steam the milk',btn:'Hold to steam',hint:'Hold to steam. Let go when the needle is in the warm zone.',dur:2.1,c:.68,band:()=>.1+.035*(S.eq.steamer-1),snd:'milk'},
 water:{t:'Add hot water',btn:'Hold to pour',hint:'Hold to pour. Let go at the line.',dur:1.9,c:.74,band:()=>.15,snd:'pour'},
 cold:{t:'Pour the cold brew',btn:'Hold to pour',hint:'Hold to pour over the ice. Let go at the line.',dur:1.9,c:.74,band:()=>.15,snd:'pour'},
 art:{t:'Pour the latte art',btn:'Hold to pour',hint:'Hold to pour. Let go when the shape fills the dotted ring.',dur:2,c:.74,band:()=>.09+.02*artLevel(),snd:'art'},
 side:{t:'',btn:'Tap',tap:1,hint:''},
 choc:{t:'Add chocolate',btn:'Tap to pump',tap:2,hint:'Two pumps of chocolate sauce.'},
 ice:{t:'Add ice',btn:'Tap to add ice',tap:3,hint:'Three scoops of ice.'}
};
const ORIGINS=[
 {id:'house',n:'House blend',r:'Your own mix',notes:['chocolate','toasted nut'],spot:.58,bonus:1,cost:8,stage:0,col:'#7a4526'},
 {id:'colombia',n:'Colombia',r:'Huila',notes:['caramel','red apple','cocoa'],spot:.56,bonus:1.06,cost:18,stage:0,col:'#80492a'},
 {id:'brazil',n:'Brazil',r:'Cerrado',notes:['peanut','milk chocolate'],spot:.63,bonus:1.03,cost:15,stage:0,col:'#6e3f22'},
 {id:'peru',n:'Peru',r:'Cajamarca',notes:['brown sugar','plum'],spot:.55,bonus:1.06,cost:20,stage:0,col:'#86502c'},
 {id:'guatemala',n:'Guatemala',r:'Antigua',notes:['chocolate','spice','orange'],spot:.6,bonus:1.09,cost:24,stage:0,col:'#714024'},
 {id:'costarica',n:'Costa Rica',r:'Tarrazú',notes:['honey','citrus'],spot:.51,bonus:1.11,cost:28,stage:1,col:'#8f5a31'},
 {id:'ethiopia',n:'Ethiopia',r:'Yirgacheffe',notes:['blueberry','jasmine','lemon'],spot:.45,bonus:1.15,cost:34,stage:1,col:'#9a6a3a'},
 {id:'kenya',n:'Kenya',r:'Nyeri',notes:['blackcurrant','grapefruit'],spot:.47,bonus:1.15,cost:36,stage:1,col:'#93602f'},
 {id:'sumatra',n:'Sumatra',r:'Aceh',notes:['earthy','cedar','dark chocolate'],spot:.73,bonus:1.1,cost:30,stage:1,col:'#4a2a18'},
 {id:'rwanda',n:'Rwanda',r:'Nyamasheke',notes:['red berry','black tea'],spot:.5,bonus:1.14,cost:38,stage:2,col:'#8c552d'},
 {id:'kona',n:'Hawaii',r:'Kona',notes:['butter','macadamia'],spot:.55,bonus:1.3,cost:80,stage:0,rare:1,col:'#7c4a28'},
 {id:'yemen',n:'Yemen',r:'Mocha',notes:['dried fruit','wine','cocoa'],spot:.61,bonus:1.3,cost:85,stage:1,rare:1,col:'#653820'},
 {id:'geisha',n:'Panama',r:'Geisha',notes:['jasmine','bergamot','peach'],spot:.43,bonus:1.45,cost:120,stage:1,rare:1,col:'#a5733f'}
];
const OBY=Object.fromEntries(ORIGINS.map(o=>[o.id,o]));
const EQUIP=[
 {id:'grinder',n:'Burr grinder',d:'A finer, steadier grind. Your shot target gets wider.',costs:[0,120,650]},
 {id:'machine',n:'Espresso machine',d:'A shinier machine. Every drink sells for more.',costs:[0,220,950]},
 {id:'steamer',n:'Steam wand',d:'Silkier milk with less effort. Milk target gets wider.',costs:[0,160,700]},
 {id:'roaster',n:'Roaster',d:'Roast bigger batches: 12, then 20, then 32 cups.',costs:[0,260,1300]}
];
const DECOR=[
 {id:'flowers',n:'Flower boxes',d:'Marigolds on the cart.',cost:40,coz:1,stage:0},
 {id:'chalksign',n:'Sidewalk sign',d:'A little chalk sign out front.',cost:55,coz:1,stage:0},
 {id:'bunting',n:'Bunting',d:'Paper flags strung from the umbrella.',cost:75,coz:1,stage:0},
 {id:'plants',n:'Hanging plants',d:'Pothos in the window. Instantly cozier.',cost:70,coz:1,stage:1},
 {id:'rug',n:'Woven rug',d:'Warm under the tables.',cost:120,coz:2,stage:1},
 {id:'prints',n:'Framed prints',d:'Art on the walls.',cost:150,coz:1,stage:1},
 {id:'lights',n:'String lights',d:'Twinkly lights along the wall.',cost:160,coz:2,stage:1},
 {id:'lamps',n:'Pendant lamps',d:'Warm pools of light over the counter.',cost:190,coz:2,stage:1},
 {id:'shelf',n:'Bookshelf',d:'Old books and a reading corner.',cost:260,coz:2,stage:1},
 {id:'records',n:'Record player',d:'Spinning vinyl by the door.',cost:300,coz:3,stage:1},
 {id:'map',n:'Origin map',d:'A big map with a pin for every bean you find.',cost:420,coz:2,stage:2},
 {id:'sofa',n:'Velvet sofa',d:'A deep green sofa for long chats.',cost:650,coz:3,stage:2}
];
const GIFTS={painting:{n:"Lily's painting",coz:2},bowl:{n:"Biscuit's water bowl",coz:1},hoop:{n:"Coach Blake's mini hoop",coz:2}};
const STAFF=[{n:'Trace',cost:500,stage:1,role:'Barista',perk:'Your first hire, in his Gesha cap. Trace serves customers on his own, even while you\'re away.',look:{skin:'#f3d2b6',hair:'#5a3d2a',shirt:'#d8402e',hood:1,cross:1,cap:'#3f6fa8',capTxt:'GESHA',style:0,pants:'#1c1c22',stripes:1,shoes:'#f4f1ec'}},
 {n:'Blake',cost:1200,stage:1,role:'Barista',perk:'Coach Blake, headphones always on. He works the counter with Trace and serves customers on his own, even while you\'re away.',look:{skin:'#f1cdb0',hair:'#3a2618',shirt:'#7a68a8',style:0,phones:'#5f7fae',shorts:1,pants:'#1e1c1f',shoes:'#1e1c1f'}},
 {n:'Ainzlee',cost:2000,stage:2,role:'Barista',perk:'The third barista for the busy roastery. Ainzlee serves customers on her own, even while you\'re away.',look:{skin:'#f3cfb6',hair:'#c9a56a',shirt:'#5a5a60',style:5,glasses:1,smile:1,noApron:1,pants:'#1e1c1f',shoes:'#e8e2d8'}},
 {n:'Gracie',cost:3500,stage:2,role:'Head baker',perk:'Keeps the bakery case full. When a treat you sell runs low, Gracie bakes a fresh batch on her own. Needs the oven.',look:{skin:'#efc6a4',hair:'#4a2e1e',shirt:'#f3ead8',style:5,turtle:1,lattice:'#c9a44a',smile:1,pants:'#1e1c1f',shoes:'#1e1c1f'}},
 {n:'Josiah',cost:6500,stage:2,role:'Head roaster',perk:'Runs the roasting loft. Your roast sweet spot gets wider, and he roasts a batch of house beans whenever you run low.',look:{skin:'#f1c9a5',hair:'#6b4528',beard:'#8a5a34',shirt:'#c4612f',check:'#e9935e',collar:1,style:4,pants:'#24201f',shoes:'#9a9a9e'}},
 {n:'Olivia',cost:5000,stage:2,role:'Cookie Queen',perk:'Rules the cookie tray. Cookies sell for 50% more and customers ask for them more often. Needs cookies on the menu.',look:{skin:'#f1cfb4',hair:'#3a2618',shirt:'#cfae7f',style:6,crown:1,hoops:1,seams:1,smile:1,pants:'#1e1c1f',shoes:'#1e1c1f'}},
 {n:'Kristen',cost:4000,stage:2,role:'Entertainer',perk:'Plays guitar, fiddle, ukulele and accordion, tells jokes and juggles. The shop gets +4 coziness, so more customers come in and they tip more.',look:{skin:'#f1cdb4',hair:'#3a2618',shirt:'#5d6b3a',vest:'#1e1c1f',style:2,smile:1,pants:'#1e1c1f',shoes:'#1e1c1f'}}];
const SERVERS=3;
const SIDX=n=>STAFF.findIndex(x=>x.n===n),hired=n=>SIDX(n)>=0&&SIDX(n)<S.staff,SBY=n=>STAFF[SIDX(n)];
const REGULARS=[
 {id:'ruth',n:'Miss Ruth',fav:'latte',look:{skin:'#f1cfae',hair:'#e9e4dc',shirt:'#7f9a7a',style:2,glasses:1},
  lines:['Oat milk if you have it, dear. Lovely little place you have.','I taught Sunday school for thirty-one years. You pour like you care.','My lemon pound cake recipe, just for you. Don\'t tell my sister.'],gift:{coins:150}},
 {id:'hal',n:'Mr. Hal',fav:'espresso',look:{skin:'#8a5a3b',hair:'#cfc8c0',shirt:'#3e5a7a',style:3,glasses:1},
  lines:['Thirty years carrying mail. I know a good espresso.','Saw a cardinal on my porch this morning. Good sign.','Here. Fresh tomatoes from my garden. Sell them, eat them, whatever.'],gift:{coins:120}},
 {id:'marcus',n:'Marcus',fav:'cappuccino',look:{skin:'#6e4630',hair:'#1e120c',shirt:'#c8643b',style:0},
  lines:['Exams all week. Extra hot, please!','Passed my chemistry final! These kept me going.','Graduation is Saturday. I left a big tip for luck.'],gift:{coins:200}},
 {id:'lily',n:'Lily',fav:'mocha',look:{skin:'#f3d6b8',hair:'#8a3b2a',shirt:'#e3b6c2',style:1},
  lines:['Can I sketch your café? The light in here is unreal.','I\'m painting the window at golden hour. Almost done.','It\'s finished! I want it hanging here, where it belongs.'],gift:{decor:'painting'}},
 {id:'jo',n:'Jo and Biscuit',fav:'coldbrew',dog:1,look:{skin:'#d9a77e',hair:'#f2b154',shirt:'#5e8a8a',style:1},
  lines:['Biscuit says hi. Well, he says woof.','We walk past every morning now. He pulls me straight here.','Biscuit picked out a water bowl for your door. He insists.'],gift:{decor:'bowl'}},
 {id:'dee',n:'Coach Dee',fav:'americano',look:{skin:'#b07a55',hair:'#2b1a12',shirt:'#3a5a8c',style:2},
  lines:['Big game Friday. Something strong.','We won! First time in four years.','The whole team signed this. It\'s for your wall. Well, it\'s cash. Same thing.'],gift:{coins:250}}
];
const RBY=Object.fromEntries(REGULARS.map(r=>[r.id,r]));
const NAMES=['Ava','Eli','Grace','Noah','Mia','Caleb','Ella','Hannah','Levi','Abby','Isaac','Lucy','Micah','Nora','Owen','Ruby','Silas','Zoe','Wyatt','June','Theo','Ivy','Jude','Sadie','Gus','Hazel','Amos','Clara','Reid'];
const SKINS=['#f6d7bd','#eec19b','#d9a77e','#b07a55','#8a5a3b','#6e4630','#f1cfae'];
const HAIRS=['#2b1a12','#5a3422','#8a5232','#c8a165','#1e120c','#a8502c','#d9d2c8','#3a2419'];
const SHIRTS=['#c8643b','#7f9a7a','#3e5a7a','#e3b6c2','#f2b154','#5e8a8a','#9c6b9e','#e9dcc6','#8c3b3b','#476b4f'];
const ROASTC=['#9fb072','#d4c27c','#c99a55','#a86a3a','#7a4526','#4b2a18','#1e120c'];
const roastColor=p=>{const s=clamp(p,0,1)*(ROASTC.length-1),i=Math.min(ROASTC.length-2,Math.floor(s));return mixc(ROASTC[i],ROASTC[i+1],s-i)};
const roastWord=p=>p<.3?'green and grassy':p<.42?'very light':p<.52?'light':p<.64?'medium':p<.76?'medium-dark':p<.9?'dark':'burnt';

/* layouts: world units, one unit is about one floor tile */
const LAYOUT=[
 {N:7,H:0,queue:[[3.7,4.2],[4.55,4.8],[5.35,5.4],[6.05,6.0],[6.6,6.6]],spawn:[8.4,6.3],bar:[[3.5,1.35],[2.5,1.35]],
  seats:[{x:.95,y:4.7,z:.5},{x:.95,y:5.6,z:.5},{x:5.6,y:1.05,z:.5}],tables:[]},
 {N:8,H:4.4,queue:[[4.3,3.05],[5.25,3.35],[6.2,3.65],[7.15,3.95],[7.9,4.6],[7.7,5.5]],spawn:[9.3,4.7],bar:[[2.9,.8],[4.7,.8],[3.8,.8],[5.5,.4]],
  tables:[[2.1,5.3],[4.2,6.9],[6.7,6.6]]},
 {N:10,H:4.6,queue:[[4.3,3.05],[5.25,3.35],[6.2,3.65],[7.15,3.95],[8.1,4.25],[9,4.7],[9.6,5.5]],spawn:[11.2,5.2],bar:[[2.9,.8],[4.7,.8],[3.8,.8],[5.5,.4]],
  tables:[[2.1,5.4],[4.3,7.6],[6.9,7.6],[8.9,6.6],[2,8.4]]}
];
for(const L of LAYOUT)if(L.tables.length){L.seats=L.tables.flatMap(([x,y])=>[{x:x-.62,y,z:.5},{x,y:y-.62,z:.5}])}


/* ---------- fridge + bakery ---------- */
const TREAT_SEASONS=[
 {m:[11],n:'Gingerbread cookies',one:'gingerbread cookie',shape:'ginger'},
 {m:[0,1],n:'Honey oat bars',one:'honey oat bar',shape:'bar'},
 {m:[2,3,4],n:'Lemon poppyseed loaf',one:'slice of lemon loaf',shape:'loaf'},
 {m:[5,6,7],n:'Peach hand pies',one:'peach hand pie',shape:'pie'},
 {m:[8,9,10],n:'Pumpkin bread',one:'slice of pumpkin bread',shape:'loaf'}];
const TS=TREAT_SEASONS.find(t=>t.m.includes(new Date().getMonth()));
const ITEMS={
 fridge:{n:'Mini fridge',kind:'unlock',cost:90,stage:0,d:'Keeps glass bottles ice cold. Unlocks bottled drinks.'},
 sparkling:{n:'Sparkling water',one:'sparkling water',kind:'bottle',p:2.5,cost:30,stage:0,needs:'fridge',liq:'#e2f4ef',cap:'#3e5a7a',lab:'#7f9a7a',d:'Tall glass bottle, lots of bubbles. Easy money.'},
 lemonade:{n:'Lemonade',one:'lemonade',kind:'bottle',p:3,cost:60,stage:0,needs:'fridge',liq:'#f4df7a',cap:'#e07a3c',lab:'#fff7ec',d:'Sweet, tart and very cold.'},
 icedtea:{n:'Peach iced tea',one:'peach iced tea',kind:'bottle',p:3.25,cost:120,stage:1,needs:'fridge',liq:'#d9894a',cap:'#c8643b',lab:'#e3b6c2',d:'Brewed in the café, bottled cold.'},
 oven:{n:'Bakery oven',kind:'unlock',cost:300,stage:1,d:'Start baking! Comes with a blueberry muffin recipe.'},
 muffin:{n:'Blueberry muffins',one:'blueberry muffin',kind:'bake',p:3.25,cost:0,stage:1,needs:'oven',spot:.6,batch:8,ing:6,shape:'muffin',d:'Fluffy, with a crackly sugar top.'},
 cookie:{n:'Chocolate chip cookies',one:'chocolate chip cookie',kind:'bake',p:2.5,cost:120,stage:1,needs:'oven',spot:.5,batch:12,ing:5,shape:'cookie',d:'Soft in the middle, so pull them a bit early.'},
 scone:{n:'Cranberry scones',one:'cranberry scone',kind:'bake',p:3,cost:180,stage:1,needs:'oven',spot:.57,batch:8,ing:6,shape:'scone',d:'Buttery, flaky and golden.'},
 bakery:{n:'Full bakery',kind:'unlock',cost:2500,stage:2,needs:'oven',d:'Open a real bakery next to the counter: a big pastry case, double batches, cinnamon rolls and a seasonal treat.'},
 roll:{n:'Cinnamon rolls',one:'cinnamon roll',kind:'bake',p:4.5,cost:400,stage:2,needs:'bakery',spot:.63,batch:8,ing:10,shape:'roll',d:'With cream cheese icing. People line up for these.'},
 treat:{n:TS.n,one:TS.one,kind:'bake',p:4,cost:250,stage:2,needs:'bakery',spot:.55,batch:8,ing:8,shape:TS.shape,seasonal:1,d:'This season only.'}
};
const BAKEC=['#f6e6c4','#f0d6a0','#e6b468','#cf8f42','#9a5a2c','#3a2419'];
const bakeColor=p=>{const s=clamp(p,0,1)*(BAKEC.length-1),i=Math.min(BAKEC.length-2,Math.floor(s));return mixc(BAKEC[i],BAKEC[i+1],s-i)};
const bakeWord=p=>p<.35?'raw':p<.48?'pale':p<.68?'golden':p<.82?'well done':'burnt';
/* draw a baked treat sitting on (x,y), about s wide. rise 0..1 grows it in the oven */
function drawTreat(c,shape,x,y,s,col,rise=1){
 col=col||'#dba356';const dk=shade(col,-.3);
 const E=(cx,cy,rx,ry,f)=>{c.fillStyle=f;c.beginPath();c.ellipse(cx,cy,Math.max(.1,rx),Math.max(.1,ry),0,0,6.283);c.fill()};
 if(shape==='muffin'){const h=s*.42;c.fillStyle='#e3b6c2';c.beginPath();c.moveTo(x-s*.36,y-h);c.lineTo(x+s*.36,y-h);c.lineTo(x+s*.27,y);c.lineTo(x-s*.27,y);c.fill();c.strokeStyle='#c98a9a';c.lineWidth=Math.max(1,s*.03);for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(x+i*s*.13,y-h);c.lineTo(x+i*s*.1,y);c.stroke()}
  const dh=s*(.12+.3*rise);c.fillStyle=col;c.beginPath();c.ellipse(x,y-h,s*(.36+.08*rise),dh,0,Math.PI,0);c.fill();c.fillStyle='rgba(255,255,255,.25)';c.beginPath();c.ellipse(x-s*.12,y-h-dh*.55,s*.1,dh*.22,-.4,0,6.283);c.fill();
  for(const [dx,dy] of [[-.18,.35],[.05,.7],[.2,.3],[-.02,.25]]){E(x+dx*s,y-h-dy*dh,s*.05,s*.045,'#3e3a6a')}}
 else if(shape==='cookie'){const r=s*(.34+.12*rise);E(x,y-s*.06,r,r*.42,dk);E(x,y-s*.09,r,r*.42,col);for(const [dx,dy] of [[-.4,0],[.2,-.2],[.35,.2],[-.1,.3],[0,-.35]]){E(x+dx*r,y-s*.09+dy*r*.42,s*.045,s*.03,'#3a2419')}}
 else if(shape==='scone'){const h=s*(.3+.12*rise);c.fillStyle=dk;c.beginPath();c.moveTo(x-s*.42,y);c.lineTo(x+s*.42,y);c.lineTo(x+s*.08,y-h-2);c.closePath();c.fill();c.fillStyle=col;c.beginPath();c.moveTo(x-s*.38,y-2);c.lineTo(x+s*.38,y-2);c.lineTo(x+s*.06,y-h);c.closePath();c.fill();for(const [dx,dy] of [[-.15,.3],[.1,.25],[0,.55]])E(x+dx*s,y-dy*h,s*.04,s*.035,'#a8303a')}
 else if(shape==='roll'){const r=s*(.32+.1*rise);E(x,y-r*.42,r,r*.5,dk);E(x,y-r*.5,r,r*.48,col);c.strokeStyle=dk;c.lineWidth=Math.max(1,s*.035);c.beginPath();for(let t=0;t<12;t+=.3){const rr=r*.9*t/12;const px=x+Math.cos(t)*rr,py=y-r*.5+Math.sin(t)*rr*.48;t?c.lineTo(px,py):c.moveTo(px,py)}c.stroke();if(rise>=1){c.strokeStyle='rgba(255,250,240,.9)';c.lineWidth=Math.max(1.5,s*.05);c.beginPath();c.moveTo(x-r*.7,y-r*.6);c.quadraticCurveTo(x,y-r*.2,x+r*.6,y-r*.75);c.stroke()}}
 else if(shape==='ginger'){const h=s*.75,sc=.9+.1*rise;c.fillStyle=col;c.beginPath();c.arc(x,y-h*.78*sc,s*.14*sc,0,6.283);c.fill();c.beginPath();c.ellipse(x,y-h*.38*sc,s*.17*sc,h*.3*sc,0,0,6.283);c.fill();c.lineCap='round';c.strokeStyle=col;c.lineWidth=s*.12*sc;c.beginPath();c.moveTo(x-s*.28*sc,y-h*.55*sc);c.lineTo(x+s*.28*sc,y-h*.55*sc);c.moveTo(x-s*.08,y-h*.2*sc);c.lineTo(x-s*.2,y-s*.03);c.moveTo(x+s*.08,y-h*.2*sc);c.lineTo(x+s*.2,y-s*.03);c.stroke();if(rise>=1){c.fillStyle='#fff';for(const dy of [.5,.38,.26])E(x,y-h*dy,s*.025,s*.025,'#fff');E(x-s*.05,y-h*.8,s*.02,s*.02,'#3a2419');E(x+s*.05,y-h*.8,s*.02,s*.02,'#3a2419')}}
 else if(shape==='bar'){const h=s*(.2+.08*rise);c.fillStyle=dk;c.fillRect(x-s*.4,y-h,s*.8,h);c.fillStyle=col;c.fillRect(x-s*.4,y-h,s*.8,h*.45);for(let i=0;i<6;i++)E(x-s*.32+i*s*.13,y-h*.75,s*.035,s*.02,'#f4e8d6')}
 else if(shape==='pie'){const r=s*.4;c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,r*(.55+.15*rise),0,Math.PI,0);c.fill();c.strokeStyle=dk;c.lineWidth=Math.max(1,s*.03);for(let i=1;i<8;i++){const a=Math.PI+i/8*Math.PI;c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.6);c.lineTo(x+Math.cos(a)*r*.85,y+Math.sin(a)*r*.5);c.stroke()}c.beginPath();c.moveTo(x-r*.3,y-r*.35);c.lineTo(x+r*.2,y-r*.4);c.stroke()}
 else {/* loaf slice */const h=s*(.45+.15*rise);c.fillStyle=dk;c.beginPath();c.moveTo(x-s*.3,y);c.lineTo(x-s*.3,y-h*.7);c.quadraticCurveTo(x,y-h*1.15,x+s*.3,y-h*.7);c.lineTo(x+s*.3,y);c.fill();c.fillStyle=mixc(col,'#fff4d6',.35);c.beginPath();c.moveTo(x-s*.25,y-2);c.lineTo(x-s*.25,y-h*.68);c.quadraticCurveTo(x,y-h*1.05,x+s*.25,y-h*.68);c.lineTo(x+s*.25,y-2);c.fill();for(let i=0;i<7;i++)E(x-s*.18+((i*37)%10)/10*s*.36,y-h*.2-((i*53)%10)/10*h*.55,s*.018,s*.018,'#3a2419')}
}
function drawBottle(c,it,x,y,s){
 const w=s*.34,h=s*.72;c.fillStyle='rgba(200,235,230,.55)';c.beginPath();c.roundRect?c.roundRect(x-w/2,y-h,w,h,w*.25):c.rect(x-w/2,y-h,w,h);c.fill();
 c.fillRect(x-w*.18,y-h-s*.22,w*.36,s*.24);
 c.fillStyle=it.liq;c.fillRect(x-w/2+2,y-h*.82,w-4,h*.82-2);
 c.fillStyle=it.lab;c.fillRect(x-w/2,y-h*.6,w,h*.28);c.fillStyle=shade(it.cap,-.1);c.fillRect(x-w*.3,y-h*.5,w*.6,h*.08);
 c.fillStyle=it.cap;c.fillRect(x-w*.22,y-h-s*.27,w*.44,s*.07);
 c.fillStyle='rgba(255,255,255,.55)';c.fillRect(x-w*.32,y-h*.92,w*.12,h*.8);
}
function treatSvgIcon(id){return `<svg viewBox="0 0 32 32"><ellipse cx="16" cy="26" rx="13" ry="4" fill="#fff7ec"/><path d="M8 16h16l-2 10H10z" fill="#e3b6c2"/><path d="M6 17c0-7 5-10 10-10s10 3 10 10z" fill="#dba356"/><circle cx="12" cy="12" r="1.4" fill="#3e3a6a"/><circle cx="18" cy="10" r="1.4" fill="#3e3a6a"/><circle cx="20" cy="14" r="1.4" fill="#3e3a6a"/></svg>`}

/* ================= state ================= */
const SAVE='heights-coffee-v1';
const fresh=()=>({v:1,name:'Heights Coffee',coins:40,spent:0,stage:0,drinks:0,tipsTotal:0,
 stock:{o:'house',cups:14,mult:1},found:{house:1},perfect:{},eq:{grinder:1,machine:1,steamer:1,roaster:1},
 menu:{espresso:1,latte:1},items:{},bake:{},decor:{},gifts:{},staff:0,reg:{},art:0,streak:0,bestStreak:0,lastPerfect:'',lastRush:'',
 days:1,lastDay:dayStr(),lastSeen:Date.now(),golden:1,music:1,sound:1,intro:0});
let S;
function load(){
 let d=null;try{d=JSON.parse(localStorage.getItem(SAVE)||'null')}catch(e){}
 const f=fresh();if(!d||typeof d!=='object')return f;
 for(const k in f){if(d[k]===undefined)d[k]=f[k];else if(f[k]&&typeof f[k]==='object'&&!Array.isArray(f[k]))d[k]=Object.assign({},f[k],d[k])}
 return d;
}
const artLevel=()=>S.art>=40?2:S.art>=12?1:0;
const ART_NAMES=['heart','tulip','rosetta'];
const coz=()=>(S.stage>=1?3:0)+(STAFF.findIndex(x=>x.n==='Kristen')<S.staff?4:0)+DECOR.reduce((a,d)=>a+(S.decor[d.id]?d.coz:0),0)+Object.keys(S.gifts).reduce((a,k)=>a+(GIFTS[k]?GIFTS[k].coz:0),0);
const shopValue=()=>Math.round(S.coins+S.spent);
const cap=()=>[12,20,32][S.eq.roaster-1];
const streakNow=()=>(S.lastPerfect===dayStr()||S.lastPerfect===yesterday())?S.streak:0;

/* ================= css ================= */
const CSS=`
.hc{position:relative;width:100%;height:100%;overflow:hidden;font:15px/1.4 Nunito,system-ui,sans-serif;color:#3a2419;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;background:#e9b884}
.hc *{box-sizing:border-box;min-width:0}
.hc [hidden]{display:none!important}
.hc canvas.hc-main{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:manipulation}
.hc button{font:800 15px Nunito,system-ui,sans-serif;color:inherit;cursor:pointer;border:0;background:none;padding:0}
.hc button:focus-visible{outline:3px solid #f2b154;outline-offset:2px}
.hc h2,.hc h3{font-family:"Baloo 2",Nunito,sans-serif;line-height:1.05;margin:0}
.hc-top{position:absolute;left:0;right:0;top:0;display:flex;gap:8px;align-items:flex-start;padding:max(10px,env(safe-area-inset-top)) 12px 0;pointer-events:none;flex-wrap:wrap}
.hc-top>*{pointer-events:auto}
.hc-brand{background:#fff7ecee;border-radius:16px;padding:6px 14px 7px;box-shadow:0 4px 14px #3a241922;max-width:100%}
.hc-brand b{font:800 19px/1.05 "Baloo 2",Nunito,sans-serif;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hc-brand span{font-size:13px;font-weight:700;color:#7a5a46}
.hc-pills{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto;justify-content:flex-end}
.hc-pill{display:flex;align-items:center;gap:6px;background:#fff7ecee;border-radius:99px;padding:5px 12px 5px 7px;font-weight:800;box-shadow:0 4px 14px #3a241922;white-space:nowrap;min-height:36px}
.hc-pill svg{width:24px;height:24px;flex:none}
.hc-pill small{font-weight:700;color:#7a5a46;font-size:13px}
.hc-gear{width:40px;height:40px;border-radius:50%;background:#fff7ecee!important;display:grid;place-items:center;box-shadow:0 4px 14px #3a241922}
.hc-gear svg{width:22px}
.hc-rush{position:absolute;left:50%;transform:translateX(-50%);top:calc(max(10px,env(safe-area-inset-top)) + 96px);background:#3a2419ee;color:#ffe6b8;border-radius:99px;padding:8px 16px;font-weight:800;display:flex;gap:8px;align-items:center;box-shadow:0 6px 18px #3a241944;white-space:nowrap;min-height:40px;max-width:calc(100% - 24px)}
.hc-rush svg{width:22px;flex:none}
.hc-rush.go{background:#c8643b;color:#fff;animation:hcPulse 2.4s ease-in-out infinite}
.hc-serve{position:absolute;left:50%;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 76px);transform:translateX(-50%);background:#c8643b!important;color:#fff!important;border-radius:99px!important;padding:0 22px 0 12px!important;min-height:54px;display:flex;align-items:center;gap:10px;font-size:17px!important;box-shadow:0 8px 22px #8a3a1a55,inset 0 -3px 0 #a24f2c;white-space:nowrap;max-width:calc(100% - 24px);animation:hcBob 2.2s ease-in-out infinite}
.hc-floor{position:absolute;right:12px;top:50%;transform:translateY(-50%);background:#3a2419ee!important;color:#ffe6b8!important;border-radius:18px!important;padding:10px 14px!important;min-height:48px;display:flex;align-items:center;gap:8px;box-shadow:0 6px 18px #3a241944;font-size:14px!important}
.hc-floor svg{width:26px;flex:none}
.hc-serve svg{width:34px;flex:none}
.hc-serve span{overflow:hidden;text-overflow:ellipsis}
.hc-serve.empty{background:#3a2419!important;box-shadow:0 8px 22px #3a241955}
@keyframes hcBob{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,-4px)}}
@keyframes hcPulse{0%,100%{box-shadow:0 6px 18px #c8643b55}50%{box-shadow:0 6px 28px #c8643bcc}}
.hc-dock{position:absolute;left:50%;transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom));display:flex;gap:4px;background:#fff7ecf2;border-radius:22px;padding:6px;box-shadow:0 8px 24px #3a241933;max-width:calc(100% - 16px)}
.hc-dock button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 10px!important;border-radius:16px!important;font-size:12.5px!important;min-width:58px;min-height:52px;color:#5a3a28}
.hc-dock button:hover{background:#f1e0c8}
.hc-dock svg{width:28px;height:28px}
.hc-dock .dot{position:absolute;margin-left:22px;margin-top:-2px;width:10px;height:10px;border-radius:50%;background:#c8643b;box-shadow:0 0 0 2px #fff7ec}
.hc-toast{position:absolute;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 140px);transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(92%,420px)}
.hc-toast div{background:#3a2419f2;color:#fff3df;padding:9px 16px;border-radius:14px;font-weight:700;text-align:center;animation:hcToast 3.6s ease forwards;box-shadow:0 6px 18px #3a241944}
@keyframes hcToast{0%{opacity:0;transform:translateY(-8px)}8%,85%{opacity:1;transform:none}100%{opacity:0}}
.hc-sheet{position:absolute;inset:0;background:#2a180f66;display:flex;align-items:center;justify-content:center;padding:12px;z-index:5}
.hc-sheet[hidden]{display:none}
.hc-card{position:relative;background:#fff7ec;border-radius:26px;width:min(560px,100%);max-height:100%;overflow:auto;box-shadow:0 20px 60px #2a180f66;padding:20px 20px 22px}
.hc input{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
.hc button,.hc canvas{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.hc-card h2{font-size:30px;margin:0 40px 6px 0}
.hc-card p{margin:0 0 10px}
.hc-x{position:absolute;right:12px;top:12px;width:44px;height:44px;border-radius:50%;background:#f1e0c8!important;font-size:24px!important;line-height:1}
.hc-sub{color:#7a5a46;font-weight:700}
.hc-btn{background:#c8643b!important;color:#fff!important;border-radius:99px!important;min-height:48px;padding:0 22px!important;font-size:16px!important;box-shadow:inset 0 -3px 0 #a24f2c}
.hc-btn.alt{background:#f1e0c8!important;color:#3a2419!important;box-shadow:inset 0 -3px 0 #dcc4a6}
.hc-btn:disabled{opacity:.45;cursor:default}
.hc-row2{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
.hc-input{font:700 17px Nunito,sans-serif;width:100%;padding:12px 14px;border-radius:14px;border:2px solid #dcc4a6;background:#fff;color:#3a2419;margin:4px 0 12px}
.hc-input:focus{outline:none;border-color:#c8643b}
.hc-bc{width:100%;height:auto;display:block;border-radius:18px;background:#f3dcc0;margin:6px 0 10px}
.hc-gauge{position:relative;height:22px;border-radius:99px;background:#ead6bb;margin:4px 2px 8px;overflow:visible}
.hc-gauge .band{position:absolute;top:-4px;bottom:-4px;border-radius:10px;background:#7f9a7a55;border:3px solid #7f9a7a}
.hc-gauge .mark{position:absolute;top:-8px;bottom:-8px;width:6px;margin-left:-3px;border-radius:3px;background:#3a2419}
.hc-gauge.roast{background:linear-gradient(90deg,${ROASTC.join(',')})}
.hc-gauge.bake{background:linear-gradient(90deg,${BAKEC.join(',')})}
.hc-gauge.bake .band,.hc-gauge.roast .band{background:#ffffff33;border-color:#fff;box-shadow:0 0 0 2px #c8643b}
.hc-hold{width:100%;min-height:64px;border-radius:20px!important;background:#c8643b!important;color:#fff!important;font-size:19px!important;box-shadow:inset 0 -4px 0 #a24f2c;touch-action:none}
.hc-hold.on{background:#a24f2c!important;box-shadow:inset 0 3px 0 #7a3a1e}
.hc-hint{font-weight:700;color:#7a5a46;text-align:center;margin:0 0 10px!important;min-height:1.4em}
.hc-steps{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 0}
.hc-steps span{font-size:13px;font-weight:800;padding:3px 10px;border-radius:99px;background:#f1e0c8;color:#7a5a46}
.hc-steps span.on{background:#3a2419;color:#fff3df}
.hc-steps span.ok{background:#7f9a7a;color:#fff}
.hc-res{text-align:center}
.hc-res .stars{font-size:38px;color:#f2b154;letter-spacing:4px;line-height:1.1}
.hc-res .pay{font:800 30px "Baloo 2",sans-serif;color:#c8643b}
.hc-quote{background:#f1e0c8;border-radius:16px;padding:12px 14px;margin:12px 0 4px;font-weight:700;text-align:left;display:flex;gap:10px;align-items:center}
.hc-quote canvas{width:52px;height:52px;flex:none}
.hc-tabs{display:flex;gap:6px;overflow-x:auto;margin:6px 0 12px;padding-bottom:2px}
.hc-tabs button{flex:none;padding:0 14px!important;min-height:40px;border-radius:99px!important;background:#f1e0c8!important}
.hc-tabs button.on{background:#3a2419!important;color:#fff3df!important}
.hc-list{display:grid;gap:8px}
.hc-item{display:flex;gap:12px;align-items:center;background:#fff;border-radius:16px;padding:12px 14px;border:2px solid #f1e0c8}
.hc-item>div{flex:1}
.hc-item b{font:800 17px/1.15 "Baloo 2",Nunito,sans-serif;display:block}
.hc-item small{display:block;color:#7a5a46;font-weight:600;font-size:13.5px;line-height:1.35}
.hc-item .lv{display:flex;gap:4px;margin-top:4px}
.hc-item .lv i{width:16px;height:6px;border-radius:3px;background:#ead6bb}
.hc-item .lv i.f{background:#c8643b}
.hc-item .hc-btn{min-height:44px;padding:0 16px!important;font-size:15px!important;flex:none}
.hc-item.own{opacity:.75}
.hc-sp{float:left;width:52px;height:52px;margin:0 10px 2px 0;border-radius:50%}
.hc-tag{display:inline-block;font-size:12px;font-weight:800;border-radius:99px;padding:1px 8px;background:#7f9a7a;color:#fff;vertical-align:2px;margin-left:4px}
.hc-tag.r{background:#c8643b}
.hc-tag.g{background:#f2b154;color:#3a2419}
.hc-beans{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.hc-bean{background:#fff;border-radius:16px;padding:10px 12px;border:2px solid #f1e0c8;font-size:13.5px;line-height:1.35}
.hc-bean b{font:800 18px/1.1 "Baloo 2",sans-serif;display:block}
.hc-bean .chips{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}
.hc-bean .chips span{background:#f1e0c8;border-radius:99px;padding:1px 8px;font-weight:700;font-size:12.5px}
.hc-bean.lock{background:repeating-linear-gradient(45deg,#f4e8d6,#f4e8d6 8px,#efe0c9 8px,#efe0c9 16px);color:#8b6f5c;display:grid;place-items:center;text-align:center;min-height:130px}
.hc-bean svg{width:46px;height:28px}
.hc-reg{display:flex;gap:12px;align-items:center;background:#fff;border-radius:16px;padding:10px 14px;border:2px solid #f1e0c8}
.hc-reg canvas{width:60px;height:60px;flex:none}
.hc-reg b{font:800 18px/1.1 "Baloo 2",sans-serif}
.hc-reg .h{color:#c8643b;letter-spacing:2px;font-size:16px}
.hc-reg p{margin:2px 0 0!important;font-size:14px;color:#6b4f3f}
.hc-big{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0}
.hc-big div{background:#f1e0c8;border-radius:16px;padding:10px;text-align:center;font-weight:700;font-size:13px;color:#7a5a46}
.hc-big b{display:block;font:800 22px/1.1 "Baloo 2",sans-serif;color:#3a2419}
.hc-set{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px dashed #dcc4a6;font-weight:700}
.hc-tog{min-width:92px;min-height:40px;border-radius:99px!important;background:#f1e0c8!important;padding:0 14px!important}
.hc-tog.on{background:#7f9a7a!important;color:#fff!important}
@media(max-width:560px){.hc-brand b{font-size:17px}.hc-pill{padding:4px 10px 4px 5px;min-height:32px;font-size:14px}.hc-pill svg{width:20px;height:20px}.hc-pill small{display:none}.hc-dock button{min-width:52px;padding:4px 6px!important;font-size:11.5px!important}.hc-card{padding:18px 14px 18px}.hc-card h2{font-size:26px}.hc-rush{top:calc(max(10px,env(safe-area-inset-top)) + 100px)}}
@media(prefers-reduced-motion:reduce){.hc *{animation:none!important}}
`;

/* ================= icons ================= */
const IC={
 coin:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f2b154"/><circle cx="12" cy="12" r="7.2" fill="none" stroke="#d8922f" stroke-width="1.6"/><path d="M12 7.5v9M14.6 9.3c-.6-.8-1.5-1.1-2.6-1.1-1.4 0-2.4.7-2.4 1.8 0 2.6 5.2 1.4 5.2 4.1 0 1.1-1.1 1.9-2.6 1.9-1.2 0-2.2-.4-2.8-1.2" stroke="#7a4a1e" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
 bag:'<svg viewBox="0 0 24 24"><path d="M6 6h12l1.5 15h-15z" fill="#c8a072"/><path d="M6 6l1-3h10l1 3z" fill="#a67c50"/><ellipse cx="12" cy="13.5" rx="2.6" ry="3.6" fill="#5a3422"/><path d="M12 10.2c-.8 2 .8 4.4 0 6.6" stroke="#c8a072" stroke-width="1" fill="none"/></svg>',
 flame:'<svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="#c8643b"/><path d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1.5 1-2.5 1.5-3 .2 1 .8 1.4 1.5 1.4 0-1.2-.5-2.4 0-3.4z" fill="#f2b154"/></svg>',
 gear:'<svg viewBox="0 0 24 24"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.4 4.6-1.9.4a6.6 6.6 0 0 1-.7 1.7l1.1 1.6-1.8 1.8-1.6-1.1c-.5.3-1.1.6-1.7.7l-.4 1.9h-2.6l-.4-1.9a6.6 6.6 0 0 1-1.7-.7l-1.6 1.1-1.8-1.8 1.1-1.6a6.6 6.6 0 0 1-.7-1.7l-1.9-.4v-2.6l1.9-.4c.2-.6.4-1.2.7-1.7L5.1 6.8 6.9 5l1.6 1.1c.5-.3 1.1-.6 1.7-.7l.4-1.9h2.6l.4 1.9c.6.2 1.2.4 1.7.7L16.9 5l1.8 1.8-1.1 1.6c.3.5.6 1.1.7 1.7l1.9.4z" fill="#5a3a28"/></svg>',
 roast:'<svg viewBox="0 0 32 32"><rect x="4" y="9" width="20" height="17" rx="4" fill="#3a2419"/><circle cx="14" cy="17.5" r="5.5" fill="#1e120c" stroke="#c9a26a" stroke-width="1.6"/><circle cx="12.5" cy="18.5" r="1.3" fill="#a86a3a"/><circle cx="15.5" cy="19" r="1.3" fill="#a86a3a"/><circle cx="14" cy="16.4" r="1.3" fill="#a86a3a"/><path d="M10 9l2-5h4l2 5z" fill="#c8643b"/><rect x="24" y="18" width="5" height="3" rx="1" fill="#9c9288"/></svg>',
 shop:'<svg viewBox="0 0 32 32"><rect x="5" y="13" width="22" height="15" rx="2" fill="#f4e8d6" stroke="#a76b45" stroke-width="1.5"/><path d="M3 13l3-7h20l3 7z" fill="#c8643b"/><path d="M8.5 6l-1.5 7M13 6l-.5 7M19 6l.5 7M23.5 6l1.5 7" stroke="#fff7ec" stroke-width="2"/><rect x="9" y="18" width="6" height="10" fill="#7a4a2e"/><rect x="18" y="17" width="6" height="5" fill="#fbc785"/></svg>',
 beans:'<svg viewBox="0 0 32 32"><ellipse cx="11.5" cy="16" rx="6.5" ry="9" fill="#7a4526" transform="rotate(-18 11.5 16)"/><path d="M9 8c3 4 3 10 0 16" stroke="#3a2419" stroke-width="1.6" fill="none"/><ellipse cx="21.5" cy="16" rx="6" ry="8.5" fill="#a86a3a" transform="rotate(18 21.5 16)"/><path d="M24 8.5c-3 4-3 10 0 15" stroke="#5a3422" stroke-width="1.6" fill="none"/></svg>',
 people:'<svg viewBox="0 0 32 32"><circle cx="11" cy="11" r="5" fill="#d9a77e"/><path d="M3 28c0-6 4-10 8-10s8 4 8 10z" fill="#7f9a7a"/><circle cx="22" cy="13" r="4.4" fill="#8a5a3b"/><path d="M15 28c0-5 3-9 7-9s7 4 7 9z" fill="#c8643b"/><path d="M23 4.5c-1.4-1.6-4-.6-3.6 1.4.3 1.4 3.6 3.6 3.6 3.6s3.3-2.2 3.6-3.6c.4-2-2.2-3-3.6-1.4z" fill="#c8643b"/></svg>',
 music:'<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#3a2419"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="#5a3a28" stroke-width="1"/><circle cx="16" cy="16" r="6" fill="none" stroke="#5a3a28" stroke-width="1"/><circle cx="16" cy="16" r="3.2" fill="#c8643b"/><circle cx="16" cy="16" r="1" fill="#fff7ec"/></svg>',
 musicOff:'<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#bba693"/><circle cx="16" cy="16" r="3.2" fill="#f1e0c8"/><path d="M6 6l20 20" stroke="#3a2419" stroke-width="2.5" stroke-linecap="round"/></svg>',
 sun:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#f2b154"/><g stroke="#f2b154" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></g></svg>'
};
function cupIcon(col,iced){return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#fff7ec"/>${iced?`<path d="M12 11h16l-2 20h-12z" fill="#e8f0ee" stroke="#9fb5b0" stroke-width="1.4"/><path d="M13 16h14l-1.4 14h-11.2z" fill="${col}"/><rect x="15" y="17" width="4" height="4" rx="1" fill="#ffffffaa"/><rect x="21" y="19" width="4" height="4" rx="1" fill="#ffffffaa"/>`:`<path d="M10 14h18l-2 15h-14z" fill="#fff" stroke="#e3cdb0" stroke-width="1.4"/><path d="M28 17c5 0 5 7 0 7" stroke="#e3cdb0" stroke-width="2.4" fill="none"/><ellipse cx="19" cy="14" rx="9" ry="2.4" fill="${col}"/>`}</svg>`}
function beanSvg(c){return `<svg viewBox="0 0 46 28"><ellipse cx="15" cy="14" rx="10" ry="12" fill="${c}" transform="rotate(-20 15 14)"/><path d="M11 4Q17 14 13 24" stroke="#2b1a12" stroke-width="2" fill="none" opacity=".45"/><ellipse cx="32" cy="14" rx="9" ry="11" fill="${shade(c,.12)}" transform="rotate(20 32 14)"/><path d="M34 4Q28 14 32 24" stroke="#2b1a12" stroke-width="2" fill="none" opacity=".45"/></svg>`}

/* ================= audio ================= */
const A={ctx:null};
function audioInit(){
 if(A.ctx){if(A.ctx.state==='suspended')A.ctx.resume().catch(()=>{});return}
 try{A.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 const c=A.ctx;A.master=c.createGain();A.master.gain.value=.9;A.master.connect(c.destination);
 A.sfx=c.createGain();A.sfx.gain.value=S.sound?1:0;A.sfx.connect(A.master);
 A.mus=c.createGain();A.mus.gain.value=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2200;A.mus.connect(lp);lp.connect(A.master);
 const len=c.sampleRate*2;A.noise=c.createBuffer(1,len,c.sampleRate);const nd=A.noise.getChannelData(0);for(let i=0;i<len;i++)nd[i]=Math.random()*2-1;
 A.vinyl=c.createBuffer(1,len,c.sampleRate);const vd=A.vinyl.getChannelData(0);for(let i=0;i<len;i++)vd[i]=(Math.random()*2-1)*.04+(Math.random()<.0006?(Math.random()*2-1)*.9:0);
 setMusic(S.music);
}
function tone(f,dur,type,vol,delay=0,dest){if(!A.ctx)return;const c=A.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest||A.sfx);o.start(t);o.stop(t+dur+.05)}
function nz(dur,vol,type,freq,q=1,delay=0,dest){if(!A.ctx)return;const c=A.ctx,t=c.currentTime+delay,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=A.noise;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(dest||A.sfx);s.start(t,Math.random());s.stop(t+dur+.05)}
const SFX={
 coin:()=>{tone(988,.14,'triangle',.13);tone(1318,.22,'triangle',.12,.07)},
 ding:()=>{tone(1568,.9,'sine',.12);tone(2349,.6,'sine',.05,.01)},
 click:()=>tone(620,.06,'triangle',.07),
 crack:()=>{for(let i=0;i<3;i++)nz(.03,.35,'highpass',1800+Math.random()*2000,1,Math.random()*.25)},
 yay:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.35,'triangle',.1,i*.09)),
 tap:()=>{nz(.08,.18,'bandpass',900,2);tone(300,.08,'sine',.08)},
 clink:()=>{tone(2600,.25,'sine',.07);tone(3400,.2,'sine',.05,.05);nz(.06,.1,'highpass',5000)},
 ice:()=>{tone(2200,.08,'sine',.08);tone(3100,.06,'sine',.05,.03);nz(.05,.12,'highpass',4000)},
 grind:()=>nz(.55,.12,'bandpass',1400,3),
 purr:()=>nz(1.4,.09,'lowpass',140,1),
 chirp:()=>{const f=rnd(2800,3600);tone(f,.07,'sine',.035);tone(f*1.2,.06,'sine',.03,.08);if(Math.random()<.5)tone(f*1.1,.05,'sine',.025,.17)},
 bark:()=>{tone(420,.09,'sawtooth',.05);tone(380,.1,'sawtooth',.04,.12)}
};
let holdSnd=null;
function holdSound(kind){stopHold();if(!A.ctx)return;const c=A.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=A.noise;s.loop=true;
 const cfg={shot:['bandpass',500,4,.22],milk:['highpass',3200,.7,.11],pour:['bandpass',800,2,.16],art:['bandpass',700,2,.14],roast:['lowpass',300,1,.12]}[kind]||['bandpass',800,2,.14];
 f.type=cfg[0];f.frequency.value=cfg[1];f.Q.value=cfg[2];g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime(cfg[3],c.currentTime+.08);
 s.connect(f);f.connect(g);g.connect(A.sfx);s.start();
 let lfo=null;if(kind==='shot'||kind==='pour'){lfo=c.createOscillator();const lg=c.createGain();lfo.frequency.value=7;lg.gain.value=180;lfo.connect(lg);lg.connect(f.frequency);lfo.start()}
 holdSnd={s,g,lfo}}
function stopHold(){if(!holdSnd||!A.ctx)return;const {s,g,lfo}=holdSnd,t=A.ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.08);s.stop(t+.1);if(lfo)lfo.stop(t+.1);holdSnd=null}
/* lo-fi music: Fmaj7 Em7 Dm7 Cmaj7, 72 bpm, soft keys, bass, brushed drums, vinyl */
const CHORDS=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]];
const mf=n=>440*Math.pow(2,(n-69)/12);
let mus={on:false,next:0,beat:0,timer:null,vin:null};
function setMusic(on){
 if(!A.ctx)return;const c=A.ctx;
 A.mus.gain.cancelScheduledValues(c.currentTime);A.mus.gain.linearRampToValueAtTime(on?.3:0,c.currentTime+.8);
 if(on&&!mus.on){mus.on=true;mus.next=c.currentTime+.1;mus.beat=0;
  const v=c.createBufferSource();v.buffer=A.vinyl;v.loop=true;const vg=c.createGain();vg.gain.value=.5;v.connect(vg);vg.connect(A.mus);v.start();mus.vin=v;
  mus.timer=setInterval(schedule,90)}
 if(!on&&mus.on){mus.on=false;clearInterval(mus.timer);try{mus.vin.stop(c.currentTime+.9)}catch(e){}}
}
function key(n,t,dur,vol){const c=A.ctx;for(const [type,det,v] of [['triangle',0,vol],['sine',7,vol*.6]]){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=mf(n);o.detune.value=det;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(v*.35,t+.4);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(A.mus);o.start(t);o.stop(t+dur+.05)}}
function schedule(){
 const c=A.ctx,spb=60/72;
 while(mus.next<c.currentTime+.35){
  const t=mus.next,b=mus.beat,bar=Math.floor(b/8)%4,e=b%8,ch=CHORDS[bar],sw=(e%2)?spb*.16:0,tt=t+sw;
  if(e===0){ch.forEach((n,i)=>key(n,tt+i*.03,spb*3.6,.05));key(ch[0]-12,tt,spb*3,.08)}
  if(e===5)key(ch[0]-12+7,tt,spb*1.2,.05);
  if(e===0||e===3||e===5&&bar%2){const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(110,tt);o.frequency.exponentialRampToValueAtTime(42,tt+.18);g.gain.setValueAtTime(.32,tt);g.gain.exponentialRampToValueAtTime(.0001,tt+.3);o.connect(g);g.connect(A.mus);o.start(tt);o.stop(tt+.32)}
  if(e===2||e===6)nz(.16,.07,'bandpass',1800,.8,tt-c.currentTime,A.mus);
  nz(.04,e%2?.018:.03,'highpass',7000,1,tt-c.currentTime,A.mus);
  if(e%2===0&&Math.random()<.32){const pool=[ch[1]+12,ch[2]+12,ch[3]+12,ch[0]+24];key(pick(pool),tt,spb*1.4,.035)}
  mus.next+=spb/2;mus.beat++;
 }
}

/* ================= main ================= */
let injected=false,S_api=null;
window.HA_GAMES.coffee={title:'Heights Coffee',start(box,api){
 api=api||{};S_api=api;
 if(!injected){const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);injected=true}
 S=load();if(S.staff>STAFF.length)S.staff=STAFF.length;
 box.innerHTML=`<div class="hc">
 <canvas class="hc-main" aria-label="Your coffee shop, seen from above like a little model"></canvas>
 <div class="hc-top">
  <div class="hc-brand"><b data-k="name"></b><span data-k="sub"></span></div>
  <div class="hc-pills">
   <span class="hc-pill" title="Coins">${IC.coin}<b data-k="coins"></b></span>
   <span class="hc-pill" title="Roasted coffee left">${IC.bag}<b data-k="cups"></b><small data-k="origin"></small></span>
   <span class="hc-pill" title="Baked treats in the case" data-k="tpill" hidden>${treatSvgIcon()}<b data-k="treats"></b></span>
   <span class="hc-pill" title="Perfect roast streak (days)">${IC.flame}<b data-k="streak"></b></span>
  </div>
  <button class="hc-gear" data-act="settings" aria-label="Settings">${IC.gear}</button>
 </div>
 <button class="hc-rush" data-act="rush" hidden></button>
 <button class="hc-serve" data-act="serve" hidden></button>
 <button class="hc-floor" data-act="floor" hidden></button>
 <nav class="hc-dock" aria-label="Shop menu">
  <button data-act="roast">${IC.roast}Roast</button>
  <button data-act="shop">${IC.shop}<span class="dot" data-k="shopdot" hidden></span>Upgrades</button>
  <button data-act="bake" data-k="bakebtn" hidden>${treatSvgIcon()}Bake</button>
  <button data-act="beans">${IC.beans}Beans</button>
  <button data-act="regs">${IC.people}Regulars</button>
  <button data-act="music" data-k="musbtn">${IC.music}Music</button>
 </nav>
 <div class="hc-toast" aria-live="polite"></div>
 <div class="hc-sheet" hidden><div class="hc-card" role="dialog" aria-modal="true"><button class="hc-x" data-act="close" aria-label="Close">×</button><div class="hc-body"></div></div></div>
 </div>`;
 const root=box.querySelector('.hc'),cv=root.querySelector('canvas'),g=cv.getContext('2d');
 const $k=k=>root.querySelector(`[data-k="${k}"]`);
 const sheetEl=root.querySelector('.hc-sheet'),bodyEl=root.querySelector('.hc-body'),xBtn=root.querySelector('.hc-x');
 const serveBtn=root.querySelector('.hc-serve'),rushBtn=root.querySelector('.hc-rush'),toastEl=root.querySelector('.hc-toast');

 /* ---------- run state ---------- */
 let W=0,H=0,dpr=1,k=40,ox=0,oy=0,T=0,last=performance.now(),alive=true;
 let L=LAYOUT[S.stage];
 let jobT=0;
 let custs=[],parts=[],pops=[],motes=[],cid=0,spawnT=2,staffT=0,brew=null,roast=null,rush=null,sheetKind=null,onClose=null,celebrate=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 for(let i=0;i<26;i++)motes.push({u:Math.random(),v:Math.random(),p:Math.random()*6.28,s:rnd(.4,1)});

 /* ---------- save ---------- */
 let saveT=null;
 function save(now){S.lastSeen=Date.now();const w=()=>{try{localStorage.setItem(SAVE,JSON.stringify(S))}catch(e){}};if(now){clearTimeout(saveT);w()}else{clearTimeout(saveT);saveT=setTimeout(w,600)}}
 let lastReport='';
 function report(){const sc={value:shopValue(),streak:S.bestStreak,drinks:S.drinks};const key=JSON.stringify(sc);if(key===lastReport)return;lastReport=key;try{api.submit&&api.submit(sc)}catch(e){}}
 if(window.claude&&window.claude.hot&&window.claude.hot.snapshot){try{window.claude.hot.snapshot(()=>S)}catch(e){}}

 /* ---------- day bookkeeping and away earnings ---------- */
 let away=null;
 (function(){
  const today=dayStr();if(S.lastDay!==today){S.days++;S.lastDay=today}
  const mins=(Date.now()-(S.lastSeen||Date.now()))/60000;
  if(S.intro&&mins>3){
   const hrs=Math.min(8,mins/60);const per=avgPrice()*.75;
   const staffDrinks=Math.floor(Math.min(S.staff,SERVERS)*14*hrs);
   const jar=Math.round(hrs*(3+coz()*.8)*100)/100;
   const earned=Math.round((staffDrinks*per+jar)*100)/100;
   if(earned>=1){S.coins+=earned;S.drinks+=staffDrinks;away={hrs,mins,staffDrinks,jar,earned}}
  }
 })();
 function avgPrice(){const ids=Object.keys(S.menu).filter(d=>S.menu[d]);return ids.reduce((a,d)=>a+DRINKS[d].p,0)/Math.max(1,ids.length)*STAGES[S.stage].mult*[1,1.12,1.25][S.eq.machine-1]}

 /* ---------- HUD ---------- */
 function hud(){
  $k('name').textContent=S.name;
  $k('sub').textContent=`${STAGES[S.stage].n} · Day ${S.days} · Worth ${money(shopValue())}`;
  $k('coins').textContent=money(S.coins);
  $k('cups').textContent=S.stock.cups+' cups';
  $k('origin').textContent=OBY[S.stock.o]?OBY[S.stock.o].n:'';
  $k('streak').textContent=streakNow()+(streakNow()===1?' day':' days');
  const mb=$k('musbtn');mb.innerHTML=(S.music?IC.music:IC.musicOff)+'Music';mb.setAttribute('aria-pressed',S.music?'true':'false');
  $k('shopdot').hidden=!affordable();
  const fb=root.querySelector('.hc-floor');fb.hidden=S.stage!==2||!!sheetKind;fb.innerHTML=`<svg viewBox="0 0 24 24"><path d="M3 21h5v-5h5v-5h5V6h3" stroke="#ffe6b8" stroke-width="2.4" fill="none" stroke-linejoin="round"/></svg>${floor?'Back downstairs':'Roasting loft'}`;
  $k('tpill').hidden=$k('bakebtn').hidden=!S.items.oven;$k('treats').textContent=treatCount()+(treatCount()===1?' treat':' treats');
  // rush
  const today=dayStr();
  if(rush){rushBtn.hidden=false;rushBtn.className='hc-rush';rushBtn.innerHTML=`${IC.sun}<span>Morning rush: ${rush.done} of ${rush.total} served · tips doubled</span>`}
  else if(S.intro&&S.lastRush!==today){rushBtn.hidden=false;rushBtn.className='hc-rush go';rushBtn.innerHTML=`${IC.sun}<span>Start today's morning rush</span>`}
  else rushBtn.hidden=true;
  // serve
  const f=front();
  if(sheetKind){serveBtn.hidden=true}
  else if(f){serveBtn.hidden=false;
   if(S.stock.cups<=0){serveBtn.classList.add('empty');serveBtn.innerHTML=`${IC.roast}<span>Out of coffee. Roast a batch</span>`}
   else{serveBtn.classList.remove('empty');serveBtn.innerHTML=`${cupIcon(DRINKS[f.drink].col,DRINKS[f.drink].iced)}<span>Serve ${esc(f.name)}: ${esc(DRINKS[f.drink].n)}${f.side?' + '+esc(ITEMS[f.side].one):''}</span>`}}
  else serveBtn.hidden=true;
 }
 function affordable(){
  if(S.stage<2&&S.coins>=STAGES[S.stage+1].cost)return true;
  for(const e of EQUIP)if(S.eq[e.id]<3&&S.coins>=e.costs[S.eq[e.id]])return true;
  for(const id in DRINKS){const d=DRINKS[id];if(!S.menu[id]&&d.stage<=S.stage&&S.coins>=d.cost)return true}
  for(const d of DECOR)if(!S.decor[d.id]&&d.stage<=S.stage&&S.coins>=d.cost)return true;
  for(const id in ITEMS){const it=ITEMS[id];if(!S.items[id]&&it.stage<=S.stage&&(!it.needs||S.items[it.needs])&&S.coins>=it.cost)return true}
  return false;
 }
 function treatCount(){return Object.values(S.bake).reduce((a,b)=>a+(b.n||0),0)}
 function toast(msg){const d=document.createElement('div');d.textContent=msg;toastEl.appendChild(d);setTimeout(()=>d.remove(),3700);while(toastEl.children.length>3)toastEl.firstChild.remove()}

 /* ---------- iso projection ---------- */
 const P=(x,y,z=0)=>[ox+(x-y)*k,oy+(x+y)*k/2-z*k];
 function layout(){
  const r=cv.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  const N=L.N,wh=S.stage===0?4.3:L.H+.3;
  const topPad=Math.min(150,H*.2),botPad=Math.min(150,H*.22);
  const availH=H-topPad-botPad,availW=W*.94;
  k=Math.min(availW/(2*N),availH/(N+wh+.6));k=Math.max(14,k);
  ox=W/2;oy=topPad+wh*k+(availH-(N+wh+.6)*k)/2;
 }
 const ro=new ResizeObserver(()=>layout());ro.observe(root);

 /* ---------- lighting by time of day ---------- */
 const LIGHT=[ // hour, sky top, sky bottom, tint (multiply), beam alpha, lamp
  [0,'#1b2140','#3d3a66','#8d8fc4',0,1],[5,'#2a2a52','#7a5d7a','#a09ac0',0,1],[6.5,'#f3a98f','#fde0c4','#f6dcd2',.18,.4],
  [9,'#8fc4e6','#f8e7c8','#fff8ee',.22,0],[15,'#8fc4e6','#fbe6c4','#fff4e2',.25,0],[17.5,'#f59b6a','#fde3b2','#ffdcb0',.42,.25],
  [19.3,'#d9706a','#f7b47e','#f0b9a0',.3,.6],[20.5,'#3b3563','#8a5d78','#a89ac0',0,1],[24,'#1b2140','#3d3a66','#8d8fc4',0,1]];
 function light(){
  let h;if(S.golden)h=17.6;else{const d=new Date();h=d.getHours()+d.getMinutes()/60}
  let i=0;while(i<LIGHT.length-2&&LIGHT[i+1][0]<=h)i++;const a=LIGHT[i],b=LIGHT[i+1],t=(h-a[0])/(b[0]-a[0]);
  return {h,top:mixc(a[1],b[1],t),bot:mixc(a[2],b[2],t),tint:mixc(a[3],b[3],t),beam:lerp(a[4],b[4],t),lamp:lerp(a[5],b[5],t),sun:h>6&&h<20}
 }

 /* ---------- drawing kit ---------- */
 function poly(pts,fill,stroke,lw){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}}
 function box3(x,y,z,w,d,h,col,opt={}){
  const top=opt.top||shade(col,.12),left=opt.left||col,right=opt.right||shade(col,-.22);
  poly([P(x,y+d,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x,y+d,z+h)],left);
  poly([P(x+w,y,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x+w,y,z+h)],right);
  poly([P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)],top);
  if(opt.edge){g.strokeStyle=opt.edge;g.lineWidth=Math.max(1,k*.03);g.beginPath();const a=P(x,y+d,z+h),b=P(x+w,y+d,z+h),c=P(x+w,y,z+h);g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.stroke()}
 }
 function shadowAt(x,y,rx,a=.18){const p=P(x,y,0);g.fillStyle=`rgba(58,36,25,${a})`;g.beginPath();g.ellipse(p[0],p[1],rx*k*1.2,rx*k*.6,0,0,6.283);g.fill()}
 function cyl(x,y,z,r,h,col,topCol){const b=P(x,y,z),t=P(x,y,z+h),rx=r*k*1.414,ry=rx/2;
  const gr=g.createLinearGradient(b[0]-rx,0,b[0]+rx,0);gr.addColorStop(0,shade(col,.08));gr.addColorStop(1,shade(col,-.25));
  g.fillStyle=gr;g.beginPath();g.ellipse(b[0],b[1],rx,ry,0,0,Math.PI);g.lineTo(t[0]-rx,t[1]);g.ellipse(t[0],t[1],rx,ry,0,Math.PI,0,true);g.closePath();g.fill();
  g.fillStyle=topCol||shade(col,.15);g.beginPath();g.ellipse(t[0],t[1],rx,ry,0,0,6.283);g.fill()}
 // draw on a wall plane: plane 'back' (y=0) or 'left' (x=0); u,v in world units from (a,z0) going right/down
 function onWall(plane,a,z0,fn){const p=plane==='back'?P(a,0,z0):P(0,a,z0);g.save();g.translate(p[0],p[1]);g.transform(1,plane==='back'?.5:-.5,0,1,0,0);
  if(plane==='left')g.scale(-1,1);g.scale(k/40,k/40);fn();g.restore()}
 function rr(x,y,w,h,r,fill){g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.fillStyle=fill;g.fill()}

 /* people */
 function person(x,y,z,look,o={}){
  const p=P(x,y,z),s=k*(o.sc||1),bob=o.walk?Math.abs(Math.sin(o.walk*9))*s*.06:0,hop=(o.hop||0)*s*.35;
  const px=p[0],py=p[1]-bob-hop;
  if(!o.sit){shadowAt(x,y,.28,.2)}
  g.globalAlpha=o.alpha==null?1:o.alpha;
  if(!o.sit){const lg=o.walk?Math.sin(o.walk*9)*s*.08:0;g.fillStyle=look.pants||'#4a3328';rr(px-s*.15+lg*.3,py-s*.42,s*.12,s*.42,s*.05,look.pants||'#4a3328');rr(px+s*.03-lg*.3,py-s*.42,s*.12,s*.42,s*.05,look.pants||'#4a3328');
   if(look.shorts){g.fillStyle=look.skin;g.fillRect(px-s*.14+lg*.3,py-s*.22,s*.1,s*.2);g.fillRect(px+s*.04-lg*.3,py-s*.22,s*.1,s*.2)}
   if(look.stripes){g.fillStyle='#f4f1ec';g.fillRect(px-s*.15+lg*.3,py-s*.4,s*.022,s*.36);g.fillRect(px+s*.128-lg*.3,py-s*.4,s*.022,s*.36)}
   if(look.shoes){g.fillStyle=look.shoes;g.beginPath();g.ellipse(px-s*.09+lg*.3,py-s*.02,s*.085,s*.045,0,0,6.283);g.ellipse(px+s*.09-lg*.3,py-s*.02,s*.085,s*.045,0,0,6.283);g.fill()}}
  const by=py-(o.sit?s*.1:s*.38);
  // body
  const bw=s*.46,bh=s*.62;g.fillStyle=look.shirt;g.beginPath();g.moveTo(px-bw/2,by);g.quadraticCurveTo(px-bw/2,by-bh,px,by-bh);g.quadraticCurveTo(px+bw/2,by-bh,px+bw/2,by);g.closePath();g.fill();
  g.fillStyle='rgba(0,0,0,.12)';g.beginPath();g.moveTo(px+bw*.1,by);g.quadraticCurveTo(px+bw/2,by-bh*.2,px+bw/2,by);g.closePath();g.fill();
  if(look.check||look.hood||look.cross||look.collar||look.lattice)bodyExtras(g,px,by,bw,bh,s,look);
  if(look.vest){g.save();g.beginPath();g.moveTo(px-bw/2,by);g.quadraticCurveTo(px-bw/2,by-bh,px,by-bh);g.quadraticCurveTo(px+bw/2,by-bh,px+bw/2,by);g.closePath();g.clip();g.fillStyle=look.vest;g.fillRect(px-bw/2,by-bh,bw*.32,bh);g.fillRect(px+bw*.18,by-bh,bw*.32,bh);g.restore()}
  if(look.seams){g.strokeStyle=shade(look.shirt,-.2);g.lineWidth=Math.max(.7,s*.014);g.beginPath();g.moveTo(px-bw*.36,by-bh*.75);g.lineTo(px-bw*.4,by);g.moveTo(px+bw*.36,by-bh*.75);g.lineTo(px+bw*.4,by);g.moveTo(px-bw*.5,by-bh*.08);g.lineTo(px+bw*.5,by-bh*.08);g.stroke()}
  if(look.turtle){rr(px-bw*.2,by-bh-s*.06,bw*.4,s*.1,s*.04,shade(look.shirt,-.08))}
  if(look.phones){g.strokeStyle=look.phones;g.lineWidth=Math.max(1.2,s*.035);g.beginPath();g.ellipse(px,by-bh*.97,bw*.3,bh*.12,0,0,Math.PI);g.stroke();g.fillStyle=look.phones;g.beginPath();g.ellipse(px-bw*.3,by-bh*.93,bw*.11,bh*.1,0,0,6.283);g.ellipse(px+bw*.3,by-bh*.93,bw*.11,bh*.1,0,0,6.283);g.fill()}
  if(o.apron){g.fillStyle='#7f9a7a';rr(px-bw*.32,by-bh*.62,bw*.64,bh*.62,s*.04,'#7f9a7a')}
  // head
  const hy=by-bh-s*.17,hr=s*.2;
  g.fillStyle=look.skin;g.beginPath();g.arc(px,hy,hr,0,6.283);g.fill();
  g.fillStyle=look.hair;
  if(look.style===3){g.beginPath();g.arc(px,hy,hr*1.02,Math.PI*1.05,Math.PI*1.35);g.arc(px,hy,hr*1.02,Math.PI*1.65,Math.PI*1.95);g.fill()}
  else{g.beginPath();g.arc(px,hy-hr*.1,hr*1.06,Math.PI*.98,Math.PI*2.02);g.quadraticCurveTo(px+hr*.4,hy-hr*.35,px-hr*.2,hy-hr*.4);g.closePath();g.fill();
   if(look.style===1){rr(px-hr*1.08,hy-hr*.3,hr*.5,hr*1.5,hr*.25,look.hair);rr(px+hr*.6,hy-hr*.3,hr*.5,hr*1.5,hr*.25,look.hair)}
   if(look.style===2){g.beginPath();g.arc(px,hy-hr*1.15,hr*.45,0,6.283);g.fill()}}
  headExtras(g,px,hy,hr,look);
  g.fillStyle='#2b1a12';g.beginPath();g.arc(px-hr*.38,hy+hr*.12,hr*.1,0,6.283);g.arc(px+hr*.38,hy+hr*.12,hr*.1,0,6.283);g.fill();
  if(look.glasses){g.strokeStyle='#3a2419';g.lineWidth=Math.max(1,s*.025);g.beginPath();g.arc(px-hr*.38,hy+hr*.12,hr*.24,0,6.283);g.moveTo(px+hr*.62,hy+hr*.12);g.arc(px+hr*.38,hy+hr*.12,hr*.24,0,6.283);g.stroke()}
  if(look.freckles){g.fillStyle='rgba(176,96,58,.75)';for(const [fx,fy] of [[-.55,.36],[-.42,.46],[-.3,.38],[.55,.36],[.42,.46],[.3,.38]]){g.beginPath();g.arc(px+fx*hr,hy+fy*hr,Math.max(.5,hr*.05),0,6.283);g.fill()}}
  if(o.bottle){const bx=px+bw*.58,by2=by-bh*.42;rr(bx-s*.07,by2-s*.2,s*.14,s*.24,s*.03,'#7d8fe0');rr(bx-s*.07,by2-s*.26,s*.14,s*.07,s*.03,'#f2b6c8');g.fillStyle='#fff';g.beginPath();g.arc(bx,by2-s*.08,s*.03,0,6.283);g.fill()}
  if(!look.beard){g.fillStyle='rgba(232,120,110,.35)';g.beginPath();g.arc(px-hr*.62,hy+hr*.42,hr*.15,0,6.283);g.arc(px+hr*.62,hy+hr*.42,hr*.15,0,6.283);g.fill()}
  g.globalAlpha=1;
  return [px,hy-hr];
 }
 // extra looks for named staff: wavy hair, beard, cap, hoodie, polo check, crossed arms
 function headExtras(c,hx,hy,hr,look){
  if(look.style===6){c.fillStyle=look.hair;for(let i=0;i<11;i++){const a=Math.PI*(.78+i*.145);c.beginPath();c.arc(hx+Math.cos(a)*hr*1.02,hy-hr*.05+Math.sin(a)*hr*1.0,hr*.28,0,6.283);c.fill()}
   for(const sd of [-1,1])for(let k2=0;k2<3;k2++){c.beginPath();c.arc(hx+sd*hr*(1.1+(k2%2)*.12),hy+hr*(.45+k2*.32),hr*.26,0,6.283);c.fill()}}
  if(look.style===5){c.fillStyle=look.hair;for(const sd of [-1,1]){c.beginPath();c.moveTo(hx+sd*hr*.55,hy-hr*.6);c.quadraticCurveTo(hx+sd*hr*1.35,hy-hr*.2,hx+sd*hr*1.2,hy+hr*.8);
    for(let w=0;w<4;w++){c.quadraticCurveTo(hx+sd*hr*(1.45-(w%2)*.35),hy+hr*(1.15+w*.55),hx+sd*hr*1.15,hy+hr*(1.4+w*.55))}
    c.lineTo(hx+sd*hr*.72,hy+hr*3.2);c.quadraticCurveTo(hx+sd*hr*.95,hy+hr*1.5,hx+sd*hr*.82,hy+hr*.3);c.closePath();c.fill()}
   c.strokeStyle=look.skin;c.lineWidth=Math.max(1,hr*.08);c.beginPath();c.moveTo(hx,hy-hr*1.08);c.lineTo(hx,hy-hr*.72);c.stroke()}
  if(look.style===4){c.fillStyle=look.hair;for(let i=0;i<7;i++){const a=Math.PI*(1.02+i*.16);c.beginPath();c.arc(hx+Math.cos(a)*hr*.98,hy-hr*.08+Math.sin(a)*hr*.98,hr*.3,0,6.283);c.fill()}
   c.beginPath();c.arc(hx-hr*.98,hy+hr*.18,hr*.24,0,6.283);c.arc(hx+hr*.98,hy+hr*.18,hr*.24,0,6.283);c.fill()}
  if(look.beard){c.fillStyle=look.beard;c.beginPath();c.moveTo(hx-hr*1.0,hy-hr*.05);c.quadraticCurveTo(hx-hr*1.08,hy+hr*1.05,hx,hy+hr*1.28);c.quadraticCurveTo(hx+hr*1.08,hy+hr*1.05,hx+hr*1.0,hy-hr*.05);
   c.quadraticCurveTo(hx+hr*.72,hy+hr*.32,hx+hr*.42,hy+hr*.36);c.quadraticCurveTo(hx,hy+hr*.24,hx-hr*.42,hy+hr*.36);c.quadraticCurveTo(hx-hr*.72,hy+hr*.32,hx-hr*1.0,hy-hr*.05);c.fill();
   c.fillStyle='#b5523a';c.beginPath();c.ellipse(hx,hy+hr*.62,hr*.2,hr*.08,0,0,6.283);c.fill()}
  if(look.bow){const bx=hx+hr*.55,by=hy-hr*.95;c.fillStyle=look.bow;c.beginPath();c.moveTo(bx,by);c.lineTo(bx-hr*.42,by-hr*.28);c.lineTo(bx-hr*.42,by+hr*.22);c.closePath();c.moveTo(bx,by);c.lineTo(bx+hr*.42,by-hr*.28);c.lineTo(bx+hr*.42,by+hr*.22);c.closePath();c.fill();c.beginPath();c.arc(bx,by,hr*.11,0,6.283);c.fill()}
  if(look.hoops){c.strokeStyle='#e0b84a';c.lineWidth=Math.max(.8,hr*.07);c.beginPath();c.arc(hx-hr*.98,hy+hr*.42,hr*.13,0,6.283);c.moveTo(hx+hr*1.11,hy+hr*.42);c.arc(hx+hr*.98,hy+hr*.42,hr*.13,0,6.283);c.stroke()}
  if(look.crown){const cy=hy-hr*1.18,w=hr*.62,h=hr*.42;c.fillStyle='#f2c440';c.beginPath();c.moveTo(hx-w,cy);c.lineTo(hx-w,cy-h);c.lineTo(hx-w*.5,cy-h*.45);c.lineTo(hx,cy-h*1.15);c.lineTo(hx+w*.5,cy-h*.45);c.lineTo(hx+w,cy-h);c.lineTo(hx+w,cy);c.closePath();c.fill();c.fillStyle='#d9534f';c.beginPath();c.arc(hx,cy-h*.3,hr*.08,0,6.283);c.fill()}
  if(look.cap){c.fillStyle=look.cap;c.beginPath();c.arc(hx,hy-hr*.12,hr*1.08,Math.PI,Math.PI*2);c.closePath();c.fill();
   c.fillStyle=shade(look.cap,-.25);c.beginPath();c.ellipse(hx,hy-hr*.1,hr*1.22,hr*.2,0,0,6.283);c.fill();
   c.fillStyle='#f4f1ec';c.fillRect(hx-hr*.05,hy-hr*1.22,hr*.1,hr*.1);
   if(look.capTxt&&hr>9){c.fillStyle='#f4f1ec';c.font=`800 ${hr*.36}px "Baloo 2",Nunito,sans-serif`;c.textAlign='center';c.fillText(look.capTxt,hx,hy-hr*.42);c.textAlign='left'}}
 }
 function bodyExtras(c,px,by,bw,bh,s,look){
  c.save();c.beginPath();c.moveTo(px-bw/2,by);c.quadraticCurveTo(px-bw/2,by-bh,px,by-bh);c.quadraticCurveTo(px+bw/2,by-bh,px+bw/2,by);c.closePath();c.clip();
  if(look.check){c.strokeStyle=look.check;c.globalAlpha*=.7;c.lineWidth=Math.max(.6,s*.012);c.beginPath();for(let i=-3;i<=3;i++){c.moveTo(px+i*bw*.16,by-bh);c.lineTo(px+i*bw*.16,by)}for(let j=1;j<5;j++){c.moveTo(px-bw,by-j*bh*.2);c.lineTo(px+bw,by-j*bh*.2)}c.stroke();c.globalAlpha/=.7}
  if(look.lattice){c.strokeStyle=look.lattice;c.lineWidth=Math.max(.7,s*.014);c.beginPath();for(let i=-3;i<=3;i++){c.moveTo(px+i*bw*.3-bw*.5,by);c.lineTo(px+i*bw*.3+bw*.5,by-bh);c.moveTo(px+i*bw*.3+bw*.5,by);c.lineTo(px+i*bw*.3-bw*.5,by-bh)}c.stroke();
   for(const [fx,fy] of [[0,.62],[0,.25]]){c.fillStyle='#b8323a';c.beginPath();c.arc(px+fx*bw,by-fy*bh,bw*.09,0,6.283);c.fill();c.fillStyle='#e8b93a';c.beginPath();c.arc(px+fx*bw,by-fy*bh,bw*.03,0,6.283);c.fill()}
   for(const [fx,fy] of [[-.3,.42],[.3,.42],[-.3,.1],[.3,.1]]){c.fillStyle='#2f7a45';c.beginPath();c.ellipse(px+fx*bw+bw*.04,by-fy*bh,bw*.06,bw*.03,.5,0,6.283);c.fill();c.fillStyle='#c22e36';c.beginPath();c.arc(px+fx*bw-bw*.03,by-fy*bh,bw*.03,0,6.283);c.fill()}}
  if(look.hood){c.fillStyle=shade(look.shirt,-.2);c.beginPath();c.ellipse(px,by-bh*.96,bw*.36,bh*.16,0,0,6.283);c.fill();
   c.fillStyle=shade(look.shirt,-.12);c.beginPath();c.ellipse(px,by-bh*.12,bw*.3,bh*.14,0,0,6.283);c.fill()}
  c.restore();
  if(look.collar){c.fillStyle=shade(look.shirt,-.12);c.beginPath();c.moveTo(px-bw*.24,by-bh*.97);c.lineTo(px,by-bh*.78);c.lineTo(px-bw*.05,by-bh*.97);c.moveTo(px+bw*.24,by-bh*.97);c.lineTo(px,by-bh*.78);c.lineTo(px+bw*.05,by-bh*.97);c.fill()}
  if(look.badge){c.fillStyle=look.badge;c.beginPath();c.arc(px+bw*.14,by-bh*.5,bw*.11,0,6.283);c.fill()}
  if(look.hood&&!look.cross){c.strokeStyle=shade(look.shirt,-.25);c.lineWidth=Math.max(1,s*.02);c.beginPath();c.moveTo(px-bw*.1,by-bh*.85);c.lineTo(px-bw*.12,by-bh*.55);c.moveTo(px+bw*.1,by-bh*.85);c.lineTo(px+bw*.12,by-bh*.55);c.stroke()}
  if(look.cross){const y=by-bh*.5;c.fillStyle=shade(look.shirt,-.08);rr(px-bw*.56,y-bh*.13,bw*1.12,bh*.26,bh*.13,shade(look.shirt,-.08));c.strokeStyle=shade(look.shirt,-.28);c.lineWidth=Math.max(1,s*.018);c.beginPath();c.moveTo(px-bw*.1,y-bh*.12);c.lineTo(px+bw*.08,y+bh*.12);c.stroke();
   c.fillStyle=look.skin;c.beginPath();c.arc(px-bw*.3,y-bh*.02,bh*.07,0,6.283);c.arc(px+bw*.34,y+bh*.02,bh*.07,0,6.283);c.fill()}
 }
 const JOKES=['What do you call a sad coffee? Depresso!','Why did the coffee call the police? It got mugged!','How am I today? Brew-tiful!','I\'ve bean thinking about you all.','Espresso yourself!','Thanks a latte, folks!','Why did the cookie see a doctor? It felt crummy.','This next song is a little roasty.'];
 const ACTS=['guitar','juggle','fiddle','joke','ukulele','accordion','joke'];
 function entertainer(x,y){
  const p0=P(x,y,0);g.fillStyle='rgba(184,90,58,.55)';g.beginPath();g.ellipse(p0[0],p0[1],k*.62,k*.31,0,0,6.283);g.fill();
  const n=Math.floor(T/8),act=ACTS[n%ACTS.length],play=act!=='joke'&&act!=='juggle';
  const head=person(x,y,0,SBY('Kristen').look,{hop:play?Math.abs(Math.sin(T*4))*.06:act==='joke'?Math.abs(Math.sin(T*2))*.04:0});
  const px=head[0],cy=head[1]+k*.78,s=k;
  if(act==='guitar'||act==='ukulele'){const sc=act==='guitar'?1:.7,c1=act==='guitar'?'#b86a32':'#e0a85a';g.save();g.translate(px+s*.04,cy+s*.06);g.rotate(-.5);
   rr(-s*.04*sc,-s*.62*sc,s*.08*sc,s*.5*sc,s*.02,'#5c3520');g.fillStyle=c1;g.beginPath();g.ellipse(0,0,s*.2*sc,s*.15*sc,0,0,6.283);g.ellipse(0,-s*.14*sc,s*.15*sc,s*.11*sc,0,0,6.283);g.fill();
   g.fillStyle='#3a2419';g.beginPath();g.arc(0,-s*.06*sc,s*.05*sc,0,6.283);g.fill();g.restore()}
  if(act==='fiddle'){g.save();g.translate(px+s*.14,cy-s*.1);g.rotate(.5);g.fillStyle='#8c3b2a';g.beginPath();g.ellipse(0,0,s*.11,s*.07,0,0,6.283);g.fill();rr(-s*.34,-s*.02,s*.24,s*.04,s*.02,'#3a2419');g.restore();
   const bw2=Math.sin(T*6)*s*.12;g.strokeStyle='#e8dcc8';g.lineWidth=Math.max(1,s*.025);g.beginPath();g.moveTo(px-s*.18+bw2,cy+s*.12);g.lineTo(px+s*.3+bw2,cy-s*.16);g.stroke()}
  if(act==='accordion'){const w=s*(.3+.08*Math.sin(T*3));rr(px-w/2,cy-s*.1,w,s*.26,s*.03,'#c8323a');g.strokeStyle='#f2e6d2';g.lineWidth=Math.max(.8,s*.015);g.beginPath();for(let i=1;i<6;i++){const xx=px-w/2+w*i/6;g.moveTo(xx,cy-s*.08);g.lineTo(xx,cy+s*.14)}g.stroke();rr(px-w/2-s*.05,cy-s*.12,s*.06,s*.3,s*.02,'#2b1a12');rr(px+w/2-s*.01,cy-s*.12,s*.06,s*.3,s*.02,'#2b1a12')}
  if(act==='juggle'){for(let i=0;i<3;i++){const ph=(T*1.6+i/3)%1,bx=px+Math.cos(ph*Math.PI*2)*s*.3,byy=head[1]-s*.1-Math.abs(Math.sin(ph*Math.PI*2))*s*.55-(ph<.5?s*.1:0);g.fillStyle=['#e8584a','#f2b154','#5e8ad0'][i];g.beginPath();g.arc(bx,byy,s*.07,0,6.283);g.fill()}}
  if(act==='joke'){rr(px+s*.2,cy-s*.02,s*.1,s*.13,s*.02,'#fff7ec');g.fillStyle='#6b3d26';g.fillRect(px+s*.21,cy-s*.01,s*.08,s*.03);
   if(!sheetKind){const txt=JOKES[n%JOKES.length];g.font=`800 ${Math.max(11,k*.26)}px Nunito,sans-serif`;const tw=g.measureText(txt).width+16,th=Math.max(11,k*.26)+12,bx=px-tw/2,byy=head[1]-th-k*.35;
    rr(bx,byy,tw,th,th/2,'rgba(255,250,240,.95)');g.fillStyle='rgba(255,250,240,.95)';g.beginPath();g.moveTo(px-6,byy+th-1);g.lineTo(px+6,byy+th-1);g.lineTo(px,byy+th+8);g.fill();g.fillStyle='#3a2419';g.textAlign='center';g.fillText(txt,px,byy+th*.68);g.textAlign='left'}}
  if(play&&!reduce){g.fillStyle='#3a2419';g.font=`800 ${k*.3}px Nunito`;for(let i=0;i<2;i++){const ph=(T*.7+i/2)%1;g.globalAlpha=Math.sin(ph*Math.PI);g.fillText(i?'♫':'♪',px+k*.3+ph*k*.4+i*k*.1,head[1]-ph*k*.9);}g.globalAlpha=1}
 }
 function dog(x,y,t){const p=P(x,y,0),s=k;shadowAt(x,y,.22,.18);const b=Math.abs(Math.sin(t*9))*s*.03;g.fillStyle='#c48a4a';g.beginPath();g.ellipse(p[0],p[1]-s*.2-b,s*.24,s*.13,0,0,6.283);g.fill();g.beginPath();g.arc(p[0]+s*.22,p[1]-s*.32-b,s*.11,0,6.283);g.fill();g.fillStyle='#8a5a2a';g.beginPath();g.ellipse(p[0]+s*.27,p[1]-s*.3-b,s*.05,s*.08,.4,0,6.283);g.fill();g.strokeStyle='#c48a4a';g.lineWidth=s*.05;g.lineCap='round';g.beginPath();g.moveTo(p[0]-s*.22,p[1]-s*.24-b);g.lineTo(p[0]-s*.32,p[1]-s*.34-b+Math.sin(t*14)*s*.04);g.stroke()}
 function cat(x,y,t){
  const p=P(x,y,0),s=k*1.2,br=1+Math.sin(t*1.7)*.035,cx=p[0],cy=p[1]-s*.15;
  shadowAt(x,y,.34,.12);
  g.fillStyle='#d9782f';g.beginPath();g.ellipse(cx+s*.04,cy+s*.11,s*.34,s*.075,.04,0,6.283);g.fill();
  const tip=Math.sin(t*1.3)*s*.04;g.fillStyle='#f6e6cf';g.beginPath();g.arc(cx-s*.28,cy+s*.1+tip*.3,s*.06,0,6.283);g.fill();
  const bg=g.createRadialGradient(cx-s*.08,cy-s*.14,s*.04,cx+s*.04,cy,s*.42);bg.addColorStop(0,'#f8b872');bg.addColorStop(1,'#d9782f');
  g.fillStyle=bg;g.beginPath();g.ellipse(cx+s*.05,cy-s*.03,s*.37*br,s*.23*br,0,0,6.283);g.fill();
  g.strokeStyle='rgba(170,85,28,.5)';g.lineWidth=s*.03;g.lineCap='round';for(let i=0;i<4;i++){g.beginPath();g.arc(cx+s*.14,cy+s*.06,s*(.12+i*.055),-2.5,-1.5);g.stroke()}
  const hx=cx-s*.22,hy=cy-s*.06;g.fillStyle='#ec9a4a';
  g.beginPath();g.moveTo(hx-s*.14,hy-s*.06);g.lineTo(hx-s*.12,hy-s*.22);g.lineTo(hx-s*.02,hy-s*.1);g.fill();g.beginPath();g.moveTo(hx+s*.02,hy-s*.1);g.lineTo(hx+s*.1,hy-s*.23);g.lineTo(hx+s*.14,hy-s*.06);g.fill();
  g.fillStyle='#f2a6a6';g.beginPath();g.moveTo(hx-s*.115,hy-s*.08);g.lineTo(hx-s*.11,hy-s*.17);g.lineTo(hx-s*.05,hy-s*.1);g.fill();
  g.fillStyle='#ec9a4a';g.beginPath();g.ellipse(hx,hy,s*.16,s*.13,0,0,6.283);g.fill();
  g.fillStyle='#f6e6cf';g.beginPath();g.ellipse(hx+s*.01,hy+s*.06,s*.08,s*.05,0,0,6.283);g.fill();g.beginPath();g.ellipse(hx+s*.12,hy+s*.12,s*.07,s*.04,0,0,6.283);g.fill();
  g.strokeStyle='#5a3422';g.lineWidth=Math.max(1,s*.02);g.beginPath();g.arc(hx-s*.06,hy-s*.01,s*.035,.2,Math.PI-.2);g.moveTo(hx+s*.1,hy-s*.01);g.arc(hx+s*.065,hy-s*.01,s*.035,.2,Math.PI-.2);g.stroke();
  g.fillStyle='#e07a8a';g.beginPath();g.arc(hx+s*.005,hy+s*.04,s*.018,0,6.283);g.fill();
  catHit=[cx-s*.5,cy-s*.45,s*1,s*.75];
  const hc=t%19;
  if(petT>0){g.font=`800 ${Math.max(13,s*.3)}px "Baloo 2",Nunito`;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#3a2419';g.strokeText('Hiccup',cx,cy-s*.55);g.fillStyle='#ffd98a';g.fillText('Hiccup',cx,cy-s*.55);g.font=`800 ${Math.max(12,s*.24)}px Nunito`;g.fillStyle='#fff7ec';g.fillText('purr…',cx,cy-s*.32+Math.sin(t*20)*1.5);g.textAlign='left'}
  else if(hc<1.2){const a=Math.sin(hc/1.2*Math.PI);g.globalAlpha=a;g.font=`800 ${Math.max(12,s*.26)}px "Baloo 2",Nunito`;g.textAlign='center';g.lineWidth=3;g.strokeStyle='#3a2419';g.strokeText('hic!',hx,hy-s*.3-hc*s*.2);g.fillStyle='#fff7ec';g.fillText('hic!',hx,hy-s*.3-hc*s*.2);g.textAlign='left';g.globalAlpha=1}
  else if(Math.sin(t*.7)>.5){g.fillStyle='#fff7ecaa';g.font=`800 ${s*.2}px Nunito`;g.fillText('z',hx+s*.1,hy-s*.25-((t*10)%10)*s*.02)}
 }
 function plant(x,y,z,sz,potCol){const p=P(x,y,z);cyl(x,y,z,.22*sz,.36*sz,potCol||'#c8643b');const t=P(x,y,z+.36*sz),s=k*sz;
  const leaves=[[-.3,-.5,.26,-.6],[.28,-.55,.24,.6],[0,-.8,.24,0],[-.18,-.95,.2,-.3],[.22,-.95,.18,.4]];
  for(const [dx,dy,r,a] of leaves){g.fillStyle=dy<-.7?'#7fae6f':'#5f8a55';g.beginPath();g.ellipse(t[0]+dx*s,t[1]+dy*s*.7,r*s,r*s*.55,a,0,6.283);g.fill()}}
 function hanging(x,y,z,t){const p=P(x,y,z),s=k;g.strokeStyle='#5a3a28';g.lineWidth=1;g.beginPath();g.moveTo(p[0],p[1]-s*.9);g.lineTo(p[0],p[1]);g.stroke();
  g.fillStyle='#e7d3b6';g.beginPath();g.ellipse(p[0],p[1]+s*.12,s*.24,s*.17,0,0,Math.PI);g.fill();g.fillRect(p[0]-s*.24,p[1],s*.48,s*.12);
  const sw=Math.sin(t*.8+x)*s*.04;g.fillStyle='#6f9a63';for(let i=0;i<7;i++){const side=i%2?1:-1;g.beginPath();g.ellipse(p[0]+side*s*(.18+i*.015)+sw*i*.3,p[1]+s*(.18+i*.13),s*.09,s*.06,side*.5,0,6.283);g.fill()}}
 function cup3(x,y,z,col,iced){const p=P(x,y,z),s=k;g.fillStyle=iced?'#e8f0ee':'#fff7ec';g.beginPath();g.moveTo(p[0]-s*.11,p[1]-s*.2);g.lineTo(p[0]+s*.11,p[1]-s*.2);g.lineTo(p[0]+s*.08,p[1]);g.lineTo(p[0]-s*.08,p[1]);g.fill();g.fillStyle=col;g.beginPath();g.ellipse(p[0],p[1]-s*.2,s*.11,s*.04,0,0,6.283);g.fill();return [p[0],p[1]-s*.22]}
 function table(x,y,col){shadowAt(x,y,.42,.16);cyl(x,y,0,.06,.7,'#3a2419');const t=P(x,y,.7),rx=.45*k*1.414,ry=rx/2;g.fillStyle=shade(col,-.25);g.beginPath();g.ellipse(t[0],t[1]+k*.06,rx,ry,0,0,6.283);g.fill();g.fillStyle=col;g.beginPath();g.ellipse(t[0],t[1],rx,ry,0,0,6.283);g.fill()}
 function stool(x,y){cyl(x,y,0,.17,.45,'#7a4a2e','#a76b45')}
 function steam(sx,sy,t,n=2,sc=1){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=Math.max(1.5,k*.05*sc);g.lineCap='round';for(let i=0;i<n;i++){const ph=((t*.45+i/n)%1),a=Math.sin(ph*Math.PI)*.8;g.globalAlpha=a;g.beginPath();const bx=sx+(i-(n-1)/2)*k*.12*sc,by=sy-ph*k*.7*sc;g.moveTo(bx,by);g.bezierCurveTo(bx-k*.1*sc,by-k*.12*sc,bx+k*.1*sc,by-k*.2*sc,bx,by-k*.32*sc);g.stroke()}g.globalAlpha=1}

 /* ---------- scene ---------- */
 function drawBackground(Lt){
  if(S.stage===0){
   const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,Lt.top);gr.addColorStop(.75,Lt.bot);gr.addColorStop(1,Lt.bot);g.fillStyle=gr;g.fillRect(0,0,W,H);
   if(Lt.sun){const sy=lerp(H*.18,H*.56,clamp((Lt.h-6)/14,0,1)**.5*(Lt.h>13?1:.4)),sx=W*.72;const sg=g.createRadialGradient(sx,sy,0,sx,sy,Math.max(W,H)*.35);sg.addColorStop(0,'rgba(255,240,200,.9)');sg.addColorStop(.12,'rgba(255,222,150,.55)');sg.addColorStop(1,'rgba(255,222,150,0)');g.fillStyle=sg;g.fillRect(0,0,W,H);g.fillStyle='#fff3cc';g.beginPath();g.arc(sx,sy,Math.min(W,H)*.06,0,6.283);g.fill()}
   else{g.fillStyle='#fff7ec';for(let i=0;i<40;i++){const sx=(i*137.5%100)/100*W,sy=(i*71.3%60)/100*H;g.globalAlpha=.3+.5*Math.abs(Math.sin(T*.6+i));g.fillRect(sx,sy,2,2)}g.globalAlpha=1;g.beginPath();g.arc(W*.78,H*.16,Math.min(W,H)*.04,0,6.283);g.fill()}
   const hz=oy+L.N*k*.35;
   const hills=[[mixc(Lt.bot,'#c07a5a',.45),0],[mixc(Lt.bot,'#9a5e48',.6),k*.6]];
   hills.forEach(([c,off],j)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=W/24){g.lineTo(x,hz+off-Math.sin(x/W*6+j*2)*k*.7-Math.sin(x/W*13+j)*k*.25)}g.lineTo(W,H);g.fill()});
   // town silhouette
   g.fillStyle=mixc(Lt.bot,'#6a3f2e',.55);let x=W*.04;const rr2=seeded('town');while(x<W){const bw=k*rnd2(rr2,.8,1.6),bh=k*rnd2(rr2,.8,2.2);g.fillRect(x,hz+k*.5-bh,bw,bh+k);if(rr2()<.3){g.beginPath();g.moveTo(x,hz+k*.5-bh);g.lineTo(x+bw/2,hz+k*.5-bh-k*.6);g.lineTo(x+bw,hz+k*.5-bh);g.fill()}if(rr2()<.15){g.fillRect(x+bw*.4,hz+k*.5-bh-k*1.2,bw*.2,k*1.2);g.beginPath();g.moveTo(x+bw*.3,hz+k*.5-bh-k*1.2);g.lineTo(x+bw*.5,hz+k*.5-bh-k*2);g.lineTo(x+bw*.7,hz+k*.5-bh-k*1.2);g.fill()}x+=bw+k*rnd2(rr2,.1,.6)}
  }else{
   const gr=g.createRadialGradient(W/2,H*.45,0,W/2,H*.45,Math.max(W,H)*.75);gr.addColorStop(0,mixc('#f3d2a4',Lt.tint,.35));gr.addColorStop(1,mixc('#c98a5c',Lt.tint,.5));g.fillStyle=gr;g.fillRect(0,0,W,H);
  }
 }
 function rnd2(r,a,b){return a+r()*(b-a)}
 function drawSlab(){
  const N=L.N,d=.55;
  // soft shadow under the model
  g.fillStyle='rgba(58,36,25,.22)';poly([P(-.2,-.2,-d-.3),P(N+.6,-.2,-d-.3),P(N+.6,N+.6,-d-.3),P(-.2,N+.6,-d-.3)].map(p=>[p[0],p[1]+k*.25]),'rgba(58,36,25,.18)');
  const side=S.stage===0?'#8a6a52':'#6a3f26';
  poly([P(0,N,0),P(N,N,0),P(N,N,-d),P(0,N,-d)],shade(side,.05));
  poly([P(N,0,0),P(N,N,0),P(N,N,-d),P(N,0,-d)],shade(side,-.2));
  // floor
  if(S.stage===0){poly([P(0,0),P(N,0),P(N,N),P(0,N)],'#d8b48e');
   for(let i=0;i<N*2;i++)for(let j=0;j<N;j++){const x=i/2,y=j+(i%2?.5:0);if(y+1>N+.01)continue;poly([P(x+.03,y+.03),P(x+.47,y+.03),P(x+.47,y+.97),P(x+.03,y+.97)],(i+j)%3?'#e3c29c':'#d9b28a')}
  }else{
   poly([P(0,0),P(N,0),P(N,N),P(0,N)],loft()?'#9a6a48':S.stage===2?'#b98a62':'#c99a6c');
   g.strokeStyle='rgba(90,52,34,.25)';g.lineWidth=Math.max(1,k*.025);
   for(let i=1;i<N*2;i++){const a=P(i/2,0),b=P(i/2,N);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
   for(let i=0;i<N*2;i++)for(let j=0;j<N;j+=1){const off=((i*7)%3)*.33;const a=P(i/2,j+off),b=P(i/2+.5,j+off);if(j+off<N){g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}}
  }
 }
 function drawWalls(Lt){
  const N=L.N,Hh=L.H;
  const wall=loft()?'#d9a27e':S.stage===2?'#ead2b0':'#f1d3a8';
  poly([P(0,0,0),P(0,N,0),P(0,N,Hh),P(0,0,Hh)],shade(wall,-.08));
  poly([P(0,0,0),P(N,0,0),P(N,0,Hh),P(0,0,Hh)],wall);
  // wainscot
  const wc=loft()?'#8a4a30':S.stage===2?'#476b4f':'#7f9a7a';
  poly([P(0,0,0),P(0,N,0),P(0,N,1.1),P(0,0,1.1)],shade(wc,-.12));poly([P(0,0,0),P(N,0,0),P(N,0,1.1),P(0,0,1.1)],wc);
  poly([P(0,0,1.1),P(0,N,1.1),P(0,N,1.2),P(0,0,1.2)],'#a76b45');poly([P(0,0,1.1),P(N,0,1.1),P(N,0,1.2),P(0,0,1.2)],'#b97b52');
  // wall caps
  poly([P(0,0,Hh),P(N,0,Hh),P(N,-.25,Hh),P(-.25,-.25,Hh)],'#7a4a2e');poly([P(0,0,Hh),P(0,N,Hh),P(-.25,N,Hh),P(-.25,-.25,Hh)],'#6a3f26');
  poly([P(-.25,N,Hh),P(0,N,Hh),P(0,N,0),P(-.25,N,0)],'#5c3520');poly([P(N,-.25,Hh),P(N,0,Hh),P(N,0,0),P(N,-.25,0)],'#4a2a18');
  // window on left wall
  const [y0,y1]=winY(),z0=1.5,z1=Hh-.7;
  const wp=[P(0,y0,z1),P(0,y1,z1),P(0,y1,z0),P(0,y0,z0)];
  poly(wp.map((p,i)=>p),'#6a3f26');
  const inset=.12,ip=[P(0,y0+inset,z1-inset),P(0,y1-inset,z1-inset),P(0,y1-inset,z0+inset),P(0,y0+inset,z0+inset)];
  const sg=g.createLinearGradient(0,ip[0][1],0,ip[3][1]);sg.addColorStop(0,Lt.top);sg.addColorStop(1,Lt.bot);
  g.save();poly(ip,sg);g.clip();
  if(Lt.sun){const c=P(0,lerp(y0,y1,.4),lerp(z0,z1,.35));const sgr=g.createRadialGradient(c[0],c[1],0,c[0],c[1],k*1.6);sgr.addColorStop(0,'rgba(255,244,200,1)');sgr.addColorStop(.25,'rgba(255,226,160,.7)');sgr.addColorStop(1,'rgba(255,226,160,0)');g.fillStyle=sgr;g.fillRect(c[0]-k*2,c[1]-k*2,k*4,k*4)}
  g.fillStyle=rgba(mixc(Lt.bot,'#9a5e48',.5),.85);g.beginPath();const hz=P(0,y0,z0+.5);g.moveTo(ip[3][0],ip[3][1]);for(let i=0;i<=12;i++){const yy=lerp(y0,y1,i/12),pp=P(0,yy,z0+.45+Math.sin(i*.9)*.15);g.lineTo(pp[0],pp[1])}g.lineTo(ip[2][0],ip[2][1]);g.fill();
  g.restore();
  // muntins
  g.strokeStyle='#6a3f26';g.lineWidth=Math.max(2,k*.08);const m1=P(0,(y0+y1)/2,z0),m2=P(0,(y0+y1)/2,z1),m3=P(0,y0,(z0+z1)/2),m4=P(0,y1,(z0+z1)/2);g.beginPath();g.moveTo(m1[0],m1[1]);g.lineTo(m2[0],m2[1]);g.moveTo(m3[0],m3[1]);g.lineTo(m4[0],m4[1]);g.stroke();
  box3(0,y0-.1,z0-.12,.28,y1-y0+.2,.12,'#a76b45');
  if(loft()){onWall('back',6.3,Hh-.6,()=>{rr(0,0,150,34,6,'#3a2419');g.fillStyle='#f2b154';g.font='800 18px "Baloo 2",Nunito';g.textAlign='center';g.fillText('Roasting loft',75,23);g.textAlign='left'});return}
  // chalkboard menu on back wall
  onWall('back',.7,Hh-.55,()=>{
   const w=2.7*40,h=1.5*40;rr(0,0,w,h,4,'#6a3f26');rr(5,5,w-10,h-10,3,'#2f3a33');
   g.fillStyle='#f4e8d6';g.font='800 13px "Baloo 2",Nunito,sans-serif';g.textAlign='center';g.fillText(S.name.slice(0,22),w/2,21);
   g.font='700 8.5px Nunito,sans-serif';g.textAlign='left';const items=Object.keys(S.menu).filter(d=>S.menu[d]).slice(-4);
   items.forEach((d,i)=>{g.fillStyle=DRINKS[d].seasonal?'#f2b154':'#f4e8d6';g.fillText(DRINKS[d].n.slice(0,20),10,34+i*7.5);g.textAlign='right';g.fillText(DRINKS[d].p.toFixed(2),w-10,34+i*7.5);g.textAlign='left'});
  });
  // shelf with jars
  const sx=4.3,sz=Hh-1.3;box3(sx,0,sz,2.6,.35,.08,'#7a4a2e');
  [['#5a3422',.35],['#8a5232',.45],['#3c2216',.3],['#a86a3a',.4]].forEach(([c,h],i)=>{const x=sx+.25+i*.6;box3(x,.06,sz+.08,.38,.24,h+.2,'#f4e8d6',{top:'#ffffff',left:'#efe3d0',right:'#d9cbb5'});box3(x+.02,.08,sz+.08,.34,.2,h,c)});
  // stage 2 extras on wall
  if(S.decor.prints){onWall('left',.5,2.8,()=>{rr(0,0,34,44,2,'#3a2419');rr(3,3,28,38,1,'#f4e8d6');g.fillStyle='#c8643b';g.beginPath();g.arc(17,18,8,0,6.283);g.fill();g.fillStyle='#7f9a7a';g.fillRect(6,28,22,8);rr(44,6,30,30,2,'#3a2419');rr(47,9,24,24,1,'#7f9a7a');g.fillStyle='#f2b154';g.beginPath();g.moveTo(52,28);g.lineTo(59,14);g.lineTo(66,28);g.fill()})}
  if(S.gifts.hoop&&!loft()){onWall('side',7.5,S.decor.shelf?4.25:3.2,()=>{rr(0,0,44,30,3,'#fff7ec');g.strokeStyle='#c8643b';g.lineWidth=2;g.strokeRect(14,12,16,11);g.strokeStyle='#e2671e';g.lineWidth=2.5;g.beginPath();g.ellipse(22,31,9,2.5,0,0,6.283);g.stroke();g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=1;g.beginPath();for(const x of [14,18,22,26,30]){g.moveTo(x,31);g.lineTo(22+(x-22)*.6,42)}g.stroke();g.fillStyle='#ff8a1e';g.beginPath();g.arc(38,46,5,0,6.283);g.fill();g.strokeStyle='#3a2419';g.lineWidth=.8;g.beginPath();g.moveTo(33,46);g.lineTo(43,46);g.moveTo(38,41);g.lineTo(38,51);g.stroke()})}
  if(S.gifts.painting){onWall('back',4.4,2.95,()=>{rr(0,0,70,50,3,'#a76b45');const pg=g.createLinearGradient(0,5,0,45);pg.addColorStop(0,'#f59b6a');pg.addColorStop(1,'#fde3b2');rr(5,5,60,40,2,pg);g.fillStyle='#fff3cc';g.beginPath();g.arc(40,30,8,0,6.283);g.fill();g.fillStyle='#a85f45';g.fillRect(5,36,60,9);g.fillStyle='#3a2419';g.font='700 6px Nunito';g.fillText('Lily',52,43)})}
  if(S.decor.map&&S.stage>=2){onWall('left',6.3,Hh-.9,()=>{g.scale(.78,.85);rr(0,0,84,52,3,'#5c3520');rr(4,4,76,44,2,'#e8dcc0');g.fillStyle='#b9c9a8';[[18,18,10,8],[24,34,6,8],[44,16,8,7],[46,30,6,9],[62,18,12,8],[70,36,5,4]].forEach(([x,y,a,b])=>{g.beginPath();g.ellipse(x,y,a,b,0,0,6.283);g.fill()});const n=Object.keys(S.found).length;for(let i=0;i<n;i++){g.fillStyle='#c8643b';g.beginPath();g.arc(14+(i*29)%60,12+(i*17)%30,2,0,6.283);g.fill()}})}
  // string lights
  if(S.decor.lights){const pts=[];for(let i=0;i<=16;i++){const u=i/16;pts.push(P(.2+u*(N-.4),0,Hh-.35-Math.sin(u*Math.PI*4)**2*.25))}for(let i=0;i<=12;i++){const u=i/12;pts.push(P(0,.2+u*(N*.6),Hh-.35-Math.sin(u*Math.PI*3)**2*.25))}
   g.strokeStyle='#3a2419';g.lineWidth=1;for(const seg of [pts.slice(0,17),pts.slice(17)]){g.beginPath();seg.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}
   pts.forEach((p,i)=>{const a=.6+.4*Math.sin(T*2+i*1.7);g.fillStyle=`rgba(255,${200+i%3*20},120,${a})`;g.beginPath();g.arc(p[0],p[1]+3,Math.max(2,k*.07),0,6.283);g.fill()})}
 }
 const winY=()=>S.stage===2?[3,6]:[L.N*.3,L.N*.72];
 function drawBeam(Lt){
  if(S.stage===0||Lt.beam<=0)return;const N=L.N,Hh=L.H,[y0,y1]=winY(),z0=1.5,z1=Hh-.7;
  // light falls from the window across the floor toward the front
  const sh=1.25,f=[P(sh*z0,y0+sh*z0*.5,0),P(sh*z0,y1+sh*z0*.5,0),P(sh*z1,y1+sh*z1*.5,0),P(sh*z1,y0+sh*z1*.5,0)];
  const a=P(0,y0,z1),b=P(0,y1,z1),c=P(0,y1,z0),d=P(0,y0,z0);
  const gr=g.createLinearGradient(d[0],d[1],f[3][0],f[3][1]);gr.addColorStop(0,`rgba(255,236,190,${Lt.beam*.9})`);gr.addColorStop(1,`rgba(255,236,190,${Lt.beam*.15})`);
  g.fillStyle=gr;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(f[2][0],f[2][1]);g.lineTo(f[1][0],f[1][1]);g.lineTo(f[0][0],f[0][1]);g.lineTo(f[3][0],f[3][1]);g.closePath();g.globalAlpha=.55;g.fill();g.globalAlpha=1;
  poly(f,`rgba(255,240,200,${Lt.beam*.6})`);
  // dust motes
  if(!reduce){g.fillStyle='#fff6dc';for(const m of motes){const u=(m.u+T*.01*m.s)%1,v=(m.v+Math.sin(T*.3+m.p)*.05+1)%1;const top=[lerp(a[0],b[0],u),lerp(a[1],b[1],u)],bot=[lerp(f[3][0],f[2][0],u),lerp(f[3][1],f[2][1],u)];const x=lerp(top[0],bot[0],v),y=lerp(top[1],bot[1],v);g.globalAlpha=Lt.beam*(.4+.6*Math.abs(Math.sin(T*.8+m.p)));g.beginPath();g.arc(x,y,Math.max(1,k*.035*m.s),0,6.283);g.fill()}g.globalAlpha=1}
 }
 function counterScene(items){
  const Lc=S.stage;
  if(Lc===0){
   // the cart
   items.push({d:2.2+3.2+.1,f:()=>{
    shadowAt(3.5,2.6,1.4,.2);
    box3(2.2,2,.35,2.6,1.2,1.1,'#7f9a7a',{top:'#a76b45',edge:'#5c3520'});
    // wheels
    for(const wx of [2.7,4.3]){const p=P(wx,3.2,.35);g.fillStyle='#3a2419';g.beginPath();g.ellipse(p[0],p[1],k*.3,k*.32,0,0,6.283);g.fill();g.fillStyle='#a76b45';g.beginPath();g.ellipse(p[0],p[1],k*.1,k*.11,0,0,6.283);g.fill()}
    // name on cart
    const a=P(2.35,3.2,1.25);g.save();g.translate(a[0],a[1]);g.transform(1,.5,0,1,0,0);g.scale(k/40,k/40);rr(0,0,92,22,5,'#f4e8d6');g.fillStyle='#3a2419';g.font='800 12px "Baloo 2",Nunito';g.textAlign='center';g.fillText(S.name.slice(0,16),46,15);g.restore();
    if(S.decor.flowers){box3(2.3,3.2,.5,2.4,.25,.28,'#a76b45');for(let i=0;i<9;i++){const p=P(2.45+i*.26,3.33,.85);g.fillStyle=i%2?'#f2b154':'#e07a3c';g.beginPath();g.arc(p[0],p[1],k*.08,0,6.283);g.fill()}}
    // machine on top
    box3(2.6,2.15,1.45,.8,.6,.65,'#c8643b',{top:'#e8e1d8'});box3(3.6,2.25,1.45,.35,.35,.5,'#3a2419');
    cup3(4.4,2.6,1.45,'#d9b48a');
    // umbrella
    const pb=P(3.5,1.6,.35),pt=P(3.5,1.6,3.7);g.strokeStyle='#5c3520';g.lineWidth=Math.max(2,k*.07);g.beginPath();g.moveTo(pb[0],pb[1]);g.lineTo(pt[0],pt[1]);g.stroke();
   }});
   items.push({d:99,f:()=>{
    const c=P(3.5,1.6,3.75),rx=k*2.2,ry=rx*.5;
    for(let i=0;i<8;i++){const a0=i/8*6.283,a1=(i+1)/8*6.283;g.fillStyle=i%2?'#f4e8d6':'#c8643b';g.beginPath();g.moveTo(c[0],c[1]-k*.55);g.lineTo(c[0]+Math.cos(a0)*rx,c[1]+Math.sin(a0)*ry);g.lineTo(c[0]+Math.cos(a1)*rx,c[1]+Math.sin(a1)*ry);g.closePath();g.fill()}
    g.fillStyle='rgba(0,0,0,.08)';g.beginPath();g.moveTo(c[0],c[1]-k*.55);for(let i=0;i<=8;i++){const a=i/8*Math.PI;g.lineTo(c[0]+Math.cos(a)*rx,c[1]+Math.sin(a)*ry)}g.fill();
    if(S.decor.bunting){g.strokeStyle='#5c3520';g.lineWidth=1;g.beginPath();for(let i=0;i<=16;i++){const a=i/16*Math.PI;const x=c[0]+Math.cos(a)*rx,y=c[1]+Math.sin(a)*ry+k*.05;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();for(let i=0;i<16;i++){const a=(i+.5)/16*Math.PI;const x=c[0]+Math.cos(a)*rx,y=c[1]+Math.sin(a)*ry+k*.05;g.fillStyle=['#f2b154','#7f9a7a','#e3b6c2','#5e8a8a'][i%4];g.beginPath();g.moveTo(x-k*.08,y);g.lineTo(x+k*.08,y);g.lineTo(x,y+k*.2);g.fill()}}
   }});
   // bench along left edge, tree, lamp post, bistro table
   items.push({d:.9+4.3,f:()=>{box3(.6,4.3,.35,.7,1.8,.12,'#a76b45');for(const yy of [4.4,5.9])box3(.65,yy,0,.6,.15,.35,'#5c3520');box3(.35,4.3,.47,.18,1.8,.6,'#8a5636')}});
   items.push({d:1.4,f:()=>{cyl(.9,.9,0,.45,.45,'#a76b45');const t=P(.9,.9,.45);g.strokeStyle='#5c3520';g.lineWidth=k*.12;g.beginPath();g.moveTo(t[0],t[1]);g.lineTo(t[0],t[1]-k*1.4);g.stroke();for(const [dx,dy,r,c] of [[0,-2.1,.75,'#5f8a55'],[-.45,-1.7,.55,'#6f9a63'],[.5,-1.75,.55,'#6f9a63'],[.1,-2.5,.5,'#7fae6f']]){g.fillStyle=c;g.beginPath();g.arc(t[0]+dx*k,t[1]+dy*k,r*k,0,6.283);g.fill()}}});
   items.push({d:6.6,f:()=>{const b=P(6.2,.4,0),t=P(6.2,.4,3.4);g.strokeStyle='#3a2419';g.lineWidth=k*.09;g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(t[0],t[1]);g.stroke();g.fillStyle='#3a2419';g.beginPath();g.moveTo(t[0]-k*.22,t[1]);g.lineTo(t[0]+k*.22,t[1]);g.lineTo(t[0]+k*.12,t[1]-k*.35);g.lineTo(t[0]-k*.12,t[1]-k*.35);g.fill();g.fillStyle='#ffe3a3';g.fillRect(t[0]-k*.1,t[1]-k*.3,k*.2,k*.26);lampGlow.push([t[0],t[1]-k*.15,k*2.2])}});
   if(S.items.fridge)items.push({d:5.3+2.7,f:()=>{shadowAt(5.3,2.75,.4,.15);box3(4.95,2.45,0,.7,.6,.62,'#5e8a8a',{top:'#f4e8d6',edge:'#476b6b'});const ids=['sparkling','lemonade','icedtea'].filter(id=>S.items[id]);ids.forEach((id,i)=>{const p=P(5.1+i*.2,2.75,.62);drawBottle(g,ITEMS[id],p[0],p[1]+k*.12,k*.42)})}});
   items.push({d:5.6+1.6,f:()=>{table(5.6,1.6,'#f4e8d6')}});items.push({d:5.6+1.04,f:()=>stool(5.6,1.05)});
   if(S.decor.chalksign)items.push({d:6.2+3.3,f:()=>{const a=P(5.9,3.1,0),b=P(6.5,3.5,0);shadowAt(6.2,3.3,.4,.15);poly([P(5.9,3.25,0),P(6.5,3.25,0),P(6.5,3.25,1.1),P(5.9,3.25,1.1)],'#7a4a2e');poly([P(5.97,3.26,.12),P(6.43,3.26,.12),P(6.43,3.26,1.02),P(5.97,3.26,1.02)],'#2f3a33');const c=P(6.2,3.26,.75);g.fillStyle='#f4e8d6';g.font=`800 ${k*.2}px "Baloo 2"`;g.textAlign='center';g.fillText('open',c[0],c[1]);g.fillStyle='#f2b154';g.fillText('♥',c[0],c[1]+k*.25);g.textAlign='left'}});
   return;
  }
  // café / roastery counter
  const cx=1.4,cy=1.45,cw=S.stage===2?5.4:5.2;
  items.push({d:cx+cw/2+cy+.45,f:()=>{
   shadowAt(cx+cw/2,cy+.6,cw*.45,.12);
   box3(cx,cy,0,cw,.9,1.25,'#8a5636',{top:'#c58c5e',edge:'#5c3520'});
   // front panels
   for(let i=0;i<Math.floor(cw/1.3);i++){const x=cx+.2+i*1.3;poly([P(x,cy+.9,.18),P(x+1.05,cy+.9,.18),P(x+1.05,cy+.9,1.05),P(x,cy+.9,1.05)],'#7a4a2e')}
   // machine
   const mcol=['#c8643b','#2f6b6b','#b8302c'][S.eq.machine-1];
   box3(cx+.8,cy+.12,1.25,1.4,.66,.85,mcol,{top:'#e8e1d8'});box3(cx+.8,cy+.12,2.1,1.4,.66,.1,'#d9d2c8',{top:'#f4efe8'});
   for(const gx of [cx+1.15,cx+1.85]){const p=P(gx,cy+.78,1.65);g.fillStyle='#bdb3a8';g.fillRect(p[0]-k*.08,p[1],k*.16,k*.18)}
   if(S.eq.machine>=2){const p=P(cx+1.5,cy+.78,1.95);g.fillStyle='#f4efe8';g.beginPath();g.arc(p[0],p[1],k*.12,0,6.283);g.fill();g.strokeStyle='#3a2419';g.lineWidth=1.5;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0]+k*.07,p[1]-k*.06);g.stroke()}
   // grinder
   box3(cx+2.5,cy+.25,1.25,.38,.38,.5,'#3a2419');const gh=P(cx+2.69,cy+.44,1.75);g.fillStyle='rgba(160,120,80,.9)';g.beginPath();g.moveTo(gh[0]-k*.18,gh[1]-k*.4);g.lineTo(gh[0]+k*.18,gh[1]-k*.4);g.lineTo(gh[0]+k*.08,gh[1]);g.lineTo(gh[0]-k*.08,gh[1]);g.fill();
   // pastry case
   const pc=cx+3.1;box3(pc,cy+.1,1.25,1.1,.7,.08,'#e8e1d8');const pp=[P(pc,cy+.8,1.33),P(pc+1.1,cy+.8,1.33),P(pc+1.1,cy+.8,1.9),P(pc,cy+.8,1.9)];
   if(!S.items.oven){for(let i=0;i<3;i++){const p=P(pc+.25+i*.32,cy+.45,1.38);g.fillStyle=['#e0a052','#c98a5c','#e8c07a'][i];g.beginPath();g.ellipse(p[0],p[1],k*.14,k*.08,0,0,6.283);g.fill()}}
   else{const sh=Object.keys(S.bake).filter(id=>S.bake[id].n>0).slice(0,3);sh.forEach((id,i)=>{const n=Math.min(3,Math.ceil(S.bake[id].n/3));for(let j=0;j<n;j++){const p=P(pc+.22+j*.3,cy+.25+i*.2,1.33);drawTreat(g,ITEMS[id].shape,p[0],p[1],k*.28,bakeColor(.6))}})}
   poly(pp,'rgba(220,240,240,.28)','rgba(255,255,255,.7)',1);poly([P(pc,cy+.1,1.9),P(pc+1.1,cy+.1,1.9),P(pc+1.1,cy+.8,1.9),P(pc,cy+.8,1.9)],'rgba(220,240,240,.3)','rgba(255,255,255,.7)',1);
   // register
   box3(cx+cw-.75,cy+.2,1.25,.5,.45,.32,'#3a2419');box3(cx+cw-.7,cy+.25,1.57,.4,.1,.3,'#5e8a8a');
   // cups stack
   for(let i=0;i<3;i++)cup3(cx+.35,cy+.45,1.25+i*.16,'#f4e8d6');
   if(brew||(T%9)<2)steam(...P(cx+1.5,cy+.7,2.25),T,3,.8);
  }});
  if(S.items.fridge)items.push({d:4,f:()=>{const fx=5.3,fy=.05;box3(fx,fy,0,.9,.6,2,'#e8e1d8',{edge:'#bdb3a8'});const gl=[P(fx+.08,fy+.6,.15),P(fx+.82,fy+.6,.15),P(fx+.82,fy+.6,1.85),P(fx+.08,fy+.6,1.85)];poly(gl,'rgba(190,225,230,.9)');
   const ids=['sparkling','lemonade','icedtea'].filter(id=>S.items[id]);for(let r=0;r<3;r++)for(let i=0;i<3;i++){if(!ids.length)break;const p=P(fx+.2+i*.25,fy+.6,.3+r*.55);drawBottle(g,ITEMS[ids[(i+r)%ids.length]],p[0],p[1],k*.42)}
   poly(gl,null,'rgba(255,255,255,.8)',1.5);const hp=P(fx+.78,fy+.6,1.2);g.fillStyle='#9c9288';g.fillRect(hp[0]-2,hp[1]-k*.3,4,k*.5)}});
  if(S.items.oven)items.push({d:2,f:()=>{const ox2=.95,oy2=.05;box3(ox2,oy2,0,.95,.7,1.15,'#e8e1d8',{top:'#3a2419',edge:'#bdb3a8'});const dw=[P(ox2+.12,oy2+.7,.2),P(ox2+.83,oy2+.7,.2),P(ox2+.83,oy2+.7,.8),P(ox2+.12,oy2+.7,.8)];
   const hot=ovenR&&ovenR.run;poly(dw,hot?`rgba(255,${150+Math.sin(T*6)*30|0},70,.95)`:'#3a2419');poly(dw,null,'#9c9288',2);const hb=P(ox2+.47,oy2+.7,.92);g.strokeStyle='#9c9288';g.lineWidth=k*.05;g.beginPath();g.moveTo(hb[0]-k*.25,hb[1]+k*.12);g.lineTo(hb[0]+k*.25,hb[1]-k*.12);g.stroke();
   for(let i=0;i<3;i++){const kp=P(ox2+.2+i*.27,oy2+.7,1.02);g.fillStyle='#3a2419';g.beginPath();g.arc(kp[0],kp[1],k*.05,0,6.283);g.fill()}if(hot){lampGlow.push([...P(ox2+.47,oy2+1.2,.5),k*1.5]);steam(...P(ox2+.47,oy2+.35,1.15),T,2,.7)}}});
  // pendant lamps over counter
  if(S.decor.lamps)items.push({d:99,f:()=>{for(const lx of [cx+1,cx+2.8,cx+4.4]){const t=P(lx,cy+.4,L.H),b=P(lx,cy+.4,2.9);g.strokeStyle='#3a2419';g.lineWidth=1;g.beginPath();g.moveTo(t[0],t[1]);g.lineTo(b[0],b[1]);g.stroke();g.fillStyle='#3a2419';g.beginPath();g.moveTo(b[0]-k*.1,b[1]);g.lineTo(b[0]+k*.1,b[1]);g.lineTo(b[0]+k*.24,b[1]+k*.26);g.lineTo(b[0]-k*.24,b[1]+k*.26);g.fill();g.fillStyle='#ffe9b0';g.beginPath();g.ellipse(b[0],b[1]+k*.26,k*.18,k*.06,0,0,6.283);g.fill();lampGlow.push([b[0],b[1]+k*.4,k*1.9])}}});
  // tables
  L.tables.forEach(([x,y],i)=>{
   items.push({d:x+y,f:()=>{table(x,y,'#e7d3b6');const sitting=custs.filter(c=>c.state==='sit'&&c.seat&&Math.hypot(c.seat.x-x,c.seat.y-y)<1);sitting.forEach((c,j)=>{const p=cup3(x+(j?.12:-.12),y+(j?-.12:.12),.7,DRINKS[c.drink].col,DRINKS[c.drink].iced);if(!DRINKS[c.drink].iced)steam(p[0],p[1],T+i+j,1,.6)})}});
  });
  L.seats.forEach(s=>items.push({d:s.x+s.y-.01,f:()=>stool(s.x,s.y)}));
  // corner plant
  items.push({d:1.2,f:()=>plant(.6,.6,0,1.5,'#e7d3b6')});
  if(S.decor.plants){items.push({d:99,f:()=>{const N=L.N;hanging(.25,N*.36,L.H-.6,T);hanging(.25,N*.64,L.H-.9,T)}})}
  if(S.decor.rug){items.push({d:-1,f:()=>{const x0=1.1,y0=4.4,x1=S.stage===2?7.6:7.6,y1=S.stage===2?8.6:7.6;poly([P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1)],'#b85a3a');poly([P(x0+.2,y0+.2),P(x1-.2,y0+.2),P(x1-.2,y1-.2),P(x0+.2,y1-.2)],'#d9824f');g.strokeStyle='#f2c98a';g.lineWidth=Math.max(1,k*.04);for(let i=1;i<6;i++){const u=lerp(x0+.4,x1-.4,i/6);const a=P(u,y0+.4),b=P(u,y1-.4);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}}})}
  if(S.decor.shelf){items.push({d:.3+L.N-.6,f:()=>{const y=L.N-1.9;box3(.05,y,0,.5,1.5,2.6,'#7a4a2e');for(let r=0;r<4;r++){for(let i=0;i<6;i++){const c=['#c8643b','#7f9a7a','#3e5a7a','#f2b154','#8c3b3b','#e9dcc6'][(i+r*2)%6];poly([P(.55,y+.12+i*.22,.12+r*.62),P(.55,y+.3+i*.22,.12+r*.62),P(.55,y+.3+i*.22,.52+r*.62-(i%3)*.06),P(.55,y+.12+i*.22,.52+r*.62-(i%3)*.06)],c)}}}})}
  if(S.decor.records){const rx=S.stage===2?.2:L.N-1.1,ry=S.stage===2?1.7:.5;items.push({d:rx+ry+1,f:()=>{box3(rx,ry,0,.8,.7,.85,'#a76b45',{edge:'#5c3520'});box3(rx+.08,ry+.08,.85,.64,.54,.12,'#3a2419');const p=P(rx+.4,ry+.35,.97);g.fillStyle='#1e120c';g.beginPath();g.ellipse(p[0],p[1],k*.32,k*.16,0,0,6.283);g.fill();g.fillStyle='#c8643b';g.beginPath();g.ellipse(p[0],p[1],k*.09,k*.045,0,0,6.283);g.fill();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1;g.beginPath();const a=T*3;g.ellipse(p[0],p[1],k*.22,k*.11,0,a,a+.8);g.stroke();
   if(S.music&&!reduce){g.fillStyle='#3a2419';g.font=`800 ${k*.3}px Nunito`;const ph=(T*.6)%1;g.globalAlpha=Math.sin(ph*Math.PI);g.fillText('♪',p[0]+k*.2+ph*k*.3,p[1]-k*.3-ph*k*.8);g.globalAlpha=1}}})}
  if(S.stage>=1&&!loft())items.push({d:1+L.N*.55,f:()=>{const x=1,y=L.N*.5;const p=P(x,y,0);g.fillStyle='#c8643b';g.beginPath();g.ellipse(p[0],p[1],k*.55,k*.28,0,0,6.283);g.fill();g.fillStyle='#e7d3b6';g.beginPath();g.ellipse(p[0],p[1]-k*.04,k*.45,k*.2,0,0,6.283);g.fill();cat(x,y-.02,T)}});
  if(S.gifts.bowl){const x=L.N-.5,y=L.spawn[1]-1.6;items.push({d:x+y,f:()=>{const p=P(x,y,0);g.fillStyle='#5e8a8a';g.beginPath();g.ellipse(p[0],p[1],k*.24,k*.12,0,0,6.283);g.fill();g.fillStyle='#bfe3ee';g.beginPath();g.ellipse(p[0],p[1]-k*.03,k*.16,k*.07,0,0,6.283);g.fill()}})}
   if(S.stage===2){
    // staircase up to the roasting loft
    items.push({d:8.3+.7+.4,f:()=>{for(let i=0;i<8;i++){const y=2.55-(i+1)*.3;box3(8.4,y,0,1.35,.3,(i+1)*.52,'#a76b45',{top:'#c58c5e'})}const a=P(8.4,2.6,1),b=P(8.4,.2,4.9);g.strokeStyle='#3a2419';g.lineWidth=k*.07;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();for(let i=0;i<6;i++){const u=i/5,pp=P(8.4,lerp(2.6,.2,u),lerp(0,3.9,u)),pt=P(8.4,lerp(2.6,.2,u),lerp(1,4.9,u));g.lineWidth=k*.035;g.beginPath();g.moveTo(pp[0],pp[1]);g.lineTo(pt[0],pt[1]);g.stroke()}}});
    if(hired('Kristen'))items.push({d:3.2+6.5,f:()=>entertainer(3.2,6.5)});
    if(hired('Olivia'))items.push({d:6.6+2.45,f:()=>person(6.6,2.45,0,SBY('Olivia').look,{})});
    if(hired('Gracie'))items.push({d:8.05+2.85,f:()=>person(8.05,2.85,0,SBY('Gracie').look,{hop:ovenR&&ovenR.run?Math.abs(Math.sin(T*5))*.1:0})});
    if(S.items.bakery){
     items.push({d:7.55+1.9,f:()=>{const x=6.95,y=1.45;box3(x,y,0,1.3,.9,.9,'#e8d5b8',{top:'#f4e8d6',edge:'#c9a77e'});const gl=[P(x,y+.9,.9),P(x+1.3,y+.9,.9),P(x+1.3,y+.9,1.6),P(x,y+.9,1.6)];
      const ids=Object.keys(S.bake).filter(id=>S.bake[id].n>0);for(let r=0;r<2;r++)for(let j=0;j<4;j++){const id=ids[(r*4+j)%Math.max(1,ids.length)];if(!id)break;const p=P(x+.18+j*.3,y+.3+r*.32,.9+r*.02);drawTreat(g,ITEMS[id].shape,p[0],p[1],k*.26,bakeColor(.6))}
      poly(gl,'rgba(220,240,240,.25)','rgba(255,255,255,.8)',1);poly([P(x,y,1.6),P(x+1.3,y,1.6),P(x+1.3,y+.9,1.6),P(x,y+.9,1.6)],'rgba(220,240,240,.3)','rgba(255,255,255,.8)',1)}});
     items.push({d:7.5+.4,f:()=>{const x=7,y=.1;box3(x,y,0,1.2,.45,2.4,'#7a4a2e');for(let r=0;r<4;r++){box3(x,y,.15+r*.6,1.2,.45,.06,'#a76b45');for(let j=0;j<3;j++){const p=P(x+.22+j*.38,y+.3,.22+r*.6);g.fillStyle=r%2?'#c98a3e':'#dba356';g.beginPath();g.ellipse(p[0],p[1]-k*.08,k*.16,k*.1,0,0,6.283);g.fill();g.strokeStyle='#9a5a2c';g.lineWidth=1;g.beginPath();g.moveTo(p[0]-k*.08,p[1]-k*.14);g.lineTo(p[0]-k*.02,p[1]-k*.03);g.moveTo(p[0]+k*.02,p[1]-k*.15);g.lineTo(p[0]+k*.08,p[1]-k*.04);g.stroke()}}
      onWall('back',7.05,3.1,()=>{rr(0,0,50,18,9,'#c8643b');g.fillStyle='#fff7ec';g.font='800 12px "Baloo 2"';g.textAlign='center';g.fillText('Bakery',25,13);g.textAlign='left'})}});
    }
   if(S.decor.sofa)items.push({d:4.6+9.1,f:()=>{shadowAt(6,9.6,1.3,.15);box3(4.8,9.1,0,2.4,.9,.5,'#476b4f',{top:'#5e8a66'});box3(4.6,9.1,0,.25,.9,.85,'#3e5e45');box3(7.2,9.1,0,.25,.9,.85,'#3e5e45');box3(4.8,9.75,.5,2.4,.25,.55,'#3e5e45');for(const x of [5.3,6.4]){box3(x,9.2,.5,.7,.45,.12,'#e3b6c2')}}});
  }
 }
 function roasterAt(x,y,sc,spin){
  const w=2.1*sc,d=1.4*sc,h=1.4*sc;shadowAt(x+w/2,y+d*.6,w*.55,.18);box3(x,y,0,w,d,h,'#2f3a33',{edge:'#1e2622'});
  for(const lx of [x+.15,x+w-.25])box3(lx,y+d-.2,0,.12,.12,.25,'#1e2622');
  const c=P(x+w/2,y+d,h*1.4);const R1=k*.9*sc;g.fillStyle='#3e4a42';g.beginPath();g.ellipse(c[0],c[1],R1,R1*.78,0,0,6.283);g.fill();g.fillStyle='#1e120c';g.beginPath();g.ellipse(c[0],c[1],R1*.66,R1*.52,0,0,6.283);g.fill();
  g.save();g.beginPath();g.ellipse(c[0],c[1],R1*.62,R1*.48,0,0,6.283);g.clip();const bc=roast&&roast.run?roastColor(roast.p):'#7a4526';for(let i=0;i<22;i++){const a=Math.PI*(.15+.7*((i*.618)%1))+Math.sin(T*spin+i)*.15,dd=R1*.55*(.3+.7*((i*.37)%1));g.fillStyle=bc;g.beginPath();g.ellipse(c[0]+Math.cos(a)*dd,c[1]+Math.sin(a)*dd*.8,k*.07*sc,k*.045*sc,i+T*spin*.3,0,6.283);g.fill()}g.restore();
  g.strokeStyle='#c9a26a';g.lineWidth=k*.09*sc;g.beginPath();g.ellipse(c[0],c[1],R1*.68,R1*.53,0,0,6.283);g.stroke();
  const hp=P(x+w*.75,y+d*.3,h);g.fillStyle='#c8643b';g.beginPath();g.moveTo(hp[0]-k*.4*sc,hp[1]-k*1.1*sc);g.lineTo(hp[0]+k*.4*sc,hp[1]-k*1.1*sc);g.lineTo(hp[0]+k*.13*sc,hp[1]);g.lineTo(hp[0]-k*.13*sc,hp[1]);g.fill();
  const ch=P(x+w*.2,y+d*.2,h);g.fillStyle='#5c5048';g.fillRect(ch[0]-k*.12*sc,ch[1]-k*3,k*.24*sc,k*3);
  const dial=P(x+w*.88,y+d,h*.75);g.fillStyle='#f4efe8';g.beginPath();g.arc(dial[0],dial[1],k*.16*sc,0,6.283);g.fill();
  cyl(x+w/2,y+d+1.1*sc,0,.6*sc,.55,'#8b8077','#7a4526');
  if(!reduce){g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=k*.07;for(let i=0;i<2;i++){const ph=(T*.4+i/2)%1;g.globalAlpha=Math.sin(ph*Math.PI)*.7;g.beginPath();g.moveTo(ch[0],ch[1]-k*3-ph*k*.5);g.quadraticCurveTo(ch[0]+k*.2,ch[1]-k*3.3-ph*k*.5,ch[0],ch[1]-k*3.6-ph*k*.5);g.stroke()}g.globalAlpha=1}
  return c;
 }
 function sack(x,y,c,lab){const p=P(x,y,0);shadowAt(x,y,.32,.15);g.fillStyle=c;g.beginPath();g.moveTo(p[0]-k*.34,p[1]);g.quadraticCurveTo(p[0]-k*.42,p[1]-k*.62,p[0]-k*.16,p[1]-k*.78);g.lineTo(p[0]+k*.16,p[1]-k*.78);g.quadraticCurveTo(p[0]+k*.42,p[1]-k*.62,p[0]+k*.34,p[1]);g.closePath();g.fill();g.fillStyle='rgba(0,0,0,.1)';g.beginPath();g.moveTo(p[0]+k*.05,p[1]);g.quadraticCurveTo(p[0]+k*.4,p[1]-k*.5,p[0]+k*.16,p[1]-k*.78);g.lineTo(p[0]+k*.34,p[1]);g.fill();if(lab){g.fillStyle='#5a3422';g.font=`800 ${k*.15}px Nunito`;g.textAlign='center';g.fillText(lab,p[0],p[1]-k*.32);g.textAlign='left'}}
 let roasterHit=null;
 function loftScene(items){
  // the big drum roaster
  items.push({d:3.5+1.05+1.2+1.5,f:()=>{const c=roasterAt(3.4,.9,1.45,roast&&roast.run?3:1.2);roasterHit=[c[0]-k*2.4,c[1]-k*3,k*4.8,k*4.2];
   if(!sheetKind){g.font=`800 ${Math.max(13,k*.34)}px "Baloo 2",Nunito`;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#3a2419';const ty=c[1]-k*2.2+Math.sin(T*3)*3;g.strokeText('Tap to roast',c[0],ty);g.fillStyle='#ffd98a';g.fillText('Tap to roast',c[0],ty);g.textAlign='left'}}});
  // roaster at work
  items.push({d:2.7+2.2,f:()=>person(2.7,2.2,0,{skin:'#e3b48c',hair:'#5a3422',shirt:'#f4e8d6',style:1,pants:'#3a2419'},{apron:1,hop:roast&&roast.run?Math.abs(Math.sin(T*5))*.1:0})});
  if(hired('Josiah'))items.push({d:6.8+3.6,f:()=>person(6.8,3.6,0,SBY('Josiah').look,{hop:roast&&roast.run?Math.abs(Math.sin(T*4))*.08:0})});
  // green bean sacks by origin
  const found=ORIGINS.filter(o=>S.found[o.id]&&o.id!=='house');const labs=found.length?found.map(o=>o.n.toUpperCase().slice(0,9)):['GREEN'];
  [[7.2,1.2],[8.1,1.1],[8.9,1.3],[7.6,2],[8.6,2.1],[9.3,2.6],[7.9,2.9]].forEach(([x,y],i)=>items.push({d:x+y,f:()=>sack(x,y,['#c8a072','#b89062','#d1ac7e'][i%3],labs[i%labs.length])}));
  // shelves of bagged coffee on the left wall
  items.push({d:.6+6.5,f:()=>{const y0=5.2;box3(.05,y0,0,.6,3,2.8,'#7a4a2e');for(let r=0;r<4;r++){box3(.05,y0,.2+r*.66,.6,3,.06,'#a76b45');for(let j=0;j<7;j++){const yy=y0+.15+j*.4;box3(.15,yy,.26+r*.66,.3,.28,.42,['#f4e8d6','#c8643b','#7f9a7a','#3a2419'][(j+r)%4],{top:'#e8dcc8'})}}}});
  // packing bench with scale
  items.push({d:6.4+6.4,f:()=>{box3(5.4,5.8,0,2.2,1.1,1.05,'#a76b45',{top:'#c58c5e',edge:'#5c3520'});box3(5.7,6,1.05,.6,.5,.12,'#bdb3a8');box3(5.8,6.05,1.17,.4,.4,.25,'#c8a072');for(let j=0;j<3;j++)box3(6.6+j*.32,6.1,1.05,.26,.24,.4,'#f4e8d6',{top:'#e8dcc8'})}});
  // cooling bins
  items.push({d:2+5.6,f:()=>{cyl(1.6,5.4,0,.5,.7,'#9c9288','#7a4526');cyl(2.8,6.2,0,.5,.7,'#9c9288','#4b2a18')}});
  // stair opening with rail
  items.push({d:-.5,f:()=>{poly([P(8,7.4),P(9.8,7.4),P(9.8,9.6),P(8,9.6)],'#2a180f');for(let i=0;i<5;i++){poly([P(8.1,7.6+i*.4),P(9.7,7.6+i*.4),P(9.7,7.9+i*.4),P(8.1,7.9+i*.4)],shade('#a76b45',-.1-i*.08))}}});
  items.push({d:8+7.4+.1,f:()=>{const a=P(8,7.4,1),b=P(9.8,7.4,1),c=P(8,9.6,1);g.strokeStyle='#3a2419';g.lineWidth=k*.06;g.beginPath();g.moveTo(c[0],c[1]);g.lineTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();for(const pp of [[8,7.4],[9.8,7.4],[8,9.6],[8,8.5],[8.9,7.4]]){const q0=P(pp[0],pp[1],0),q1=P(pp[0],pp[1],1);g.beginPath();g.moveTo(q0[0],q0[1]);g.lineTo(q1[0],q1[1]);g.stroke()}}});
  items.push({d:99,f:()=>{for(const lx of [2.5,5.5]){const t=P(lx,3.5,L.H),b=P(lx,3.5,3.2);g.strokeStyle='#3a2419';g.lineWidth=1;g.beginPath();g.moveTo(t[0],t[1]);g.lineTo(b[0],b[1]);g.stroke();g.fillStyle='#c8643b';g.beginPath();g.moveTo(b[0]-k*.12,b[1]);g.lineTo(b[0]+k*.12,b[1]);g.lineTo(b[0]+k*.3,b[1]+k*.3);g.lineTo(b[0]-k*.3,b[1]+k*.3);g.fill();lampGlow.push([b[0],b[1]+k*.45,k*2.2])}}});
 }
 let lampGlow=[],ovenR=null,floor=0,ftrans=0,catHit=null,petT=0,birds=[],birdT=rnd(6,14);
 // two little kids who wander in now and then, at every stage
 const KID_BOY={skin:'#f6d9c4',hair:'#c8612a',shirt:'#ece6da',hood:1,badge:'#c8323a',freckles:1,style:0,pants:'#3e4a5a',shoes:'#f4f1ec'};
 const KID_GIRL={skin:'#f8dcc8',hair:'#c9692e',shirt:'#b8456e',style:6,bow:'#f2ead8',freckles:1,pants:'#b8456e',shoes:'#f4f1ec'};
 const KSPOTS=[[[2.4,5.6],[5.2,3.4],[3.4,6.2]],[[3.3,4.3],[5.6,5.2],[3.1,6.3]],[[3.2,4.6],[5.6,5.8],[4.2,8.6]]];
 let kids=null,kidT=rnd(10,20);
 function updateKids(dt){
  if(!kids){kidT-=dt;if(kidT<=0){kidT=rnd(45,90);const sp=KSPOTS[S.stage].slice().sort(()=>Math.random()-.5).slice(0,2);kids={x:L.spawn[0],y:L.spawn[1],walk:0,hop:0,stay:0,path:[...sp.map(q=>({p:q,stay:rnd(3,6)})),{p:L.spawn,stay:0}]}}return}
  kids.hop=Math.max(0,kids.hop-dt*2.2);
  if(kids.stay>0){kids.stay-=dt;kids.walk=0;if(kids.hop<=0&&Math.random()<dt*.7)kids.hop=1;return}
  const n=kids.path[0];if(!n){kids=null;return}
  if(moveTo(kids,n.p[0],n.p[1],dt)){kids.path.shift();kids.stay=n.stay;kids.walk=0}
 }
 const loft=()=>S.stage===2&&floor===1;

 /* ---------- customers ---------- */
 function randLook(){return {skin:pick(SKINS),hair:pick(HAIRS),shirt:pick(SHIRTS),style:Math.floor(Math.random()*4),glasses:Math.random()<.18,pants:pick(['#3a2419','#4a3328','#3e4a5a','#5a4a3a'])}}
 function menuIds(){return Object.keys(S.menu).filter(d=>S.menu[d]&&DRINKS[d])}
 function spawn(){
  let reg=null;const menu=menuIds();
  const present=new Set(custs.map(c=>c.reg).filter(Boolean));
  const cands=REGULARS.filter(r=>S.menu[r.fav]&&!present.has(r.id));
  if(cands.length&&Math.random()<.26)reg=pick(cands);
  let drink=reg?reg.fav:pick(menu);
  if(!reg&&S.menu.seasonal&&Math.random()<.25)drink='seasonal';
  const side=pickSide();
  const c={side,id:++cid,x:L.spawn[0],y:L.spawn[1],reg:reg?reg.id:null,name:reg?reg.n:pick(NAMES),look:reg?Object.assign({pants:'#3a2419'},reg.look):randLook(),drink,state:'queue',walk:0,hop:0,born:T,dog:reg&&reg.dog};
  custs.push(c);
 }
 function pickSide(){const opts=Object.keys(ITEMS).filter(id=>{const it=ITEMS[id];return S.items[id]&&(it.kind==='bottle'||(it.kind==='bake'&&(S.bake[id]&&S.bake[id].n>0)))});if(!opts.length||Math.random()>.4)return null;if(hired('Olivia')&&opts.includes('cookie')&&Math.random()<.5)return 'cookie';return pick(opts)}
 function sidePrice(c){if(!c.side)return 0;const it=ITEMS[c.side];if(it.kind==='bake'){const b=S.bake[c.side];if(!b||b.n<=0){c.side=null;return 0}b.n--;return it.p*STAGES[S.stage].mult*b.mult*(c.side==='cookie'&&hired('Olivia')?1.5:1)}return it.p*STAGES[S.stage].mult}
 function queue(){return custs.filter(c=>c.state==='queue').sort((a,b)=>a.id-b.id)}
 function front(){const q=queue();const f=q[0];if(!f)return null;const s=L.queue[0];return Math.hypot(f.x-s[0],f.y-s[1])<.15?f:null}
 function moveTo(c,tx,ty,dt){const dx=tx-c.x,dy=ty-c.y,d=Math.hypot(dx,dy),sp=1.7*dt;if(d<=sp){c.x=tx;c.y=ty;return true}c.x+=dx/d*sp;c.y+=dy/d*sp;c.walk+=dt;return false}

 const BIRDC=[['#6b5a4e','#d9733c'],['#4e7fb3','#e8a070'],['#8a6a4a','#e8d6b8'],['#b8302c','#b8302c']];
 const PERCH=[[1.7,3.1],[2.1,5.9],[4.9,6.3],[5.9,3.9],[1.5,6.6],[6.3,5.0],[3,6.6]];
 function updateBirds(dt){
  petT=Math.max(0,petT-dt);
  if(S.stage!==0){birds=[];return}
  birdT-=dt;if(birdT<=0&&!birds.length){birdT=rnd(28,55);const n=1+Math.floor(Math.random()*3),dir=Math.random()<.5?-1:1,base=pick(PERCH);
   for(let i=0;i<n;i++)birds.push({x:clamp(base[0]+rnd(-.6,.6),.4,6.6),y:clamp(base[1]+rnd(-.6,.6),.4,6.6),c:pick(BIRDC),ph:'in',t:-i*.35,dir,stay:rnd(7,12),peck:0,hop:0,face:dir})}
  for(const b of birds){b.t+=dt;
   if(b.ph==='in'&&b.t>=2.4){b.ph='land';b.t=0;if(Math.random()<.7)SFX.chirp()}
   else if(b.ph==='land'){b.peck=Math.max(0,b.peck-dt);b.hop=Math.max(0,b.hop-dt*3);if(Math.random()<dt*.6)b.peck=.35;if(Math.random()<dt*.35){b.hop=1;b.x=clamp(b.x+rnd(-.25,.25),.3,6.7);b.y=clamp(b.y+rnd(-.25,.25),.3,6.7);b.face=Math.random()<.5?-1:1}if(Math.random()<dt*.15)SFX.chirp();
    const near=custs.some(c=>Math.hypot(c.x-b.x,c.y-b.y)<.7);if(b.t>b.stay||near){b.ph='out';b.t=0;b.dir=-b.dir}}
   else if(b.ph==='out'&&b.t>2.6)b.gone=1}
  birds=birds.filter(b=>!b.gone);
 }
 function drawBirds(){
  for(const b of birds){if(b.t<0)continue;const p=P(b.x,b.y,0),s=Math.max(13,k*.46);let x=p[0],y=p[1],fly=false;
   if(b.ph!=='land'){fly=true;const u=b.ph==='in'?1-clamp(b.t/2.4,0,1):clamp(b.t/2.6,0,1),e=u*u;x+=b.dir*e*W*.55;y-=e*H*.45+Math.sin(u*Math.PI)*k*.5}
   else y-=Math.sin(b.hop*Math.PI)*s*.4;
   if(!fly){g.fillStyle='rgba(58,36,25,.18)';g.beginPath();g.ellipse(p[0],p[1],s*.35,s*.12,0,0,6.283);g.fill()}
   const f=fly?b.dir*-1:b.face;g.save();g.translate(x,y-s*.35);g.scale(f,1);
   const [body,breast]=b.c;
   if(!fly){g.strokeStyle='#5a3422';g.lineWidth=1;g.beginPath();g.moveTo(-s*.06,s*.2);g.lineTo(-s*.08,s*.36);g.moveTo(s*.06,s*.2);g.lineTo(s*.05,s*.36);g.stroke()}
   g.fillStyle=body;g.beginPath();g.moveTo(-s*.32,-s*.02);g.lineTo(-s*.62,-s*.14);g.lineTo(-s*.58,s*.06);g.closePath();g.fill();
   g.beginPath();g.ellipse(0,0,s*.36,s*.24,0,0,6.283);g.fill();
   g.fillStyle=breast;g.beginPath();g.ellipse(s*.1,s*.06,s*.22,s*.16,0,0,6.283);g.fill();
   const pk=b.peck>0?Math.sin(b.peck/.35*Math.PI)*s*.2:0;
   g.fillStyle=body;g.beginPath();g.arc(s*.28,-s*.18+pk,s*.17,0,6.283);g.fill();
   if(b.c[0]==='#b8302c'){g.beginPath();g.moveTo(s*.2,-s*.3+pk);g.lineTo(s*.26,-s*.48+pk);g.lineTo(s*.36,-s*.3+pk);g.fill();g.fillStyle='#2b1a12';g.beginPath();g.arc(s*.36,-s*.15+pk,s*.08,0,6.283);g.fill()}
   g.fillStyle='#f2b154';g.beginPath();g.moveTo(s*.42,-s*.2+pk);g.lineTo(s*.58,-s*.14+pk);g.lineTo(s*.42,-s*.1+pk);g.fill();
   g.fillStyle='#fff';g.beginPath();g.arc(s*.32,-s*.22+pk,s*.045,0,6.283);g.fill();g.fillStyle='#1e120c';g.beginPath();g.arc(s*.33,-s*.22+pk,s*.028,0,6.283);g.fill();
   const wf=fly?Math.sin(T*28+b.x)*s*.38:0;g.fillStyle=shade(body,-.15);g.beginPath();g.moveTo(-s*.18,-s*.04);g.quadraticCurveTo(0,-s*.12-wf,s*.14,-s*.02);g.quadraticCurveTo(0,s*.08,-s*.18,-s*.04);g.fill();
   g.restore()}
 }
 function updateCusts(dt){
  updateBirds(dt);updateKids(dt);
  const q=queue();
  q.forEach((c,i)=>{const s=L.queue[Math.min(i,L.queue.length-1)];if(moveTo(c,s[0],s[1],dt))c.walk=0;c.wait=(c.wait||0)+(i===0?dt:0)});
  for(const c of custs){
   c.hop=Math.max(0,c.hop-dt*2.4);
   if(c.state==='toSeat'){if(c.path.length){const p=c.path[0];if(moveTo(c,p[0],p[1],dt))c.path.shift()}else{c.state='sit';c.sitT=rnd(18,32);c.walk=0}}
   else if(c.state==='sit'){c.sitT-=dt;if(c.sitT<=0){c.seat.used=false;c.state='leave';c.path=[[c.x+.6,c.y+.6],L.spawn]}}
   else if(c.state==='leave'){if(c.path.length){const p=c.path[0];if(moveTo(c,p[0],p[1],dt))c.path.shift()}else c.state='gone'}
  }
  custs=custs.filter(c=>c.state!=='gone');
  // spawning
  const capN=STAGES[S.stage].cap+(rush?2:0);
  if(S.intro){spawnT-=dt;if(spawnT<=0){
   if(rush&&rush.left>0){if(q.length<capN){spawn();rush.left--}spawnT=2.2}
   else{if(q.length<capN)spawn();spawnT=STAGES[S.stage].spawn/(1+.05*coz())*rnd(.75,1.3)}}}
  // head baker and head roaster jobs
  jobT+=dt;if(jobT>=12){jobT=0;staffJobs()}
  // staff
  if(S.staff>0&&S.stock.cups>0){staffT+=dt;const iv=15/Math.min(S.staff,SERVERS);if(staffT>=iv){const f=front();if(f&&!(brew&&brew.c===f)){staffT=0;autoServe(f)}else staffT=iv}}
 }
 function seatFor(c){
  const free=L.seats.filter(s=>!s.used);if(!free.length||Math.random()<.35)return null;const s=pick(free);s.used=true;return s}
 function afterServe(c){
  c.hop=1;const s=seatFor(c);
  if(s){c.seat=s;c.state='toSeat';c.path=[[c.x+.3,c.y+1.2],[s.x,s.y]]}else{c.state='leave';c.path=[[c.x+.8,c.y+.8],L.spawn]}
  if(c.dog)SFX.bark();
 }
 function autoServe(c){
  const d=DRINKS[c.drink];const base=price(d)+sidePrice(c);const tip=base*.25*(1+.04*coz())*(rush?2:1);
  S.coins+=base+tip;S.drinks++;S.stock.cups--;S.tipsTotal+=tip;
  const p=P(c.x,c.y,2.2);pops.push({x:p[0],y:p[1],t:0,txt:`+${money(base+tip)}`,sub:STAFF[Math.floor(Math.random()*Math.min(S.staff,SERVERS))].n});
  if(rush)rushServed(base+tip);
  afterServe(c);SFX.coin();save();hud();
 }
 function price(d){return d.p*STAGES[S.stage].mult*[1,1.12,1.25][S.eq.machine-1]*S.stock.mult}

 /* ---------- frame ---------- */
 function frame(now){
  if(!alive)return;const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;
  updateCusts(dt);
  if(brew)brewTick(dt);if(roast)roastTick(dt);if(ovenR)bakeTick(dt);
  draw();
  requestAnimationFrame(frame);
 }
 function draw(){
  g.setTransform(dpr,0,0,dpr,0,0);const Lt=light();lampGlow=[];
  drawBackground(Lt);drawSlab();
  if(S.stage>0)drawWalls(Lt);
  const items=[];if(loft())loftScene(items);else counterScene(items);
  items.filter(it=>it.d<0).forEach(it=>it.f());
  drawBeam(Lt);
  // baristas
  const nb=loft()?0:1+Math.min(S.staff,L.bar.length-1,SERVERS);
  for(let i=0;i<nb;i++){const [bx,by]=L.bar[i];const look=i===0?{skin:'#e3b48c',hair:'#5a3422',shirt:'#f4e8d6',style:1,pants:'#3a2419'}:Object.assign({pants:'#3a2419'},STAFF[i-1].look);
   items.push({d:bx+by,f:()=>person(bx,by,0,look,{apron:!(look.hood||look.phones||look.noApron),hop:i===0&&brew?Math.abs(Math.sin(T*6))*.15:0})})}
  if(!loft())for(const c of custs){
   const sit=c.state==='sit';const z=sit?.45:0;
   items.push({d:c.x+c.y+(sit?.02:0),f:()=>{
    const alpha=clamp(Math.hypot(c.x-L.spawn[0],c.y-L.spawn[1])/1.2,0,1);
    const head=person(c.x,c.y,z,c.look,{walk:c.walk,hop:Math.sin(c.hop*Math.PI)*c.hop,sit,alpha});c.head=head;
    if(c.dog&&!sit)dog(c.x+.45,c.y+.15,T+c.id);
   }});
  }
  if(kids&&!loft()){const K=kids,a=clamp(Math.hypot(K.x-L.spawn[0],K.y-L.spawn[1])/1.2,0,1),hp=Math.sin(K.hop*Math.PI)*K.hop;
   items.push({d:K.x+K.y,f:()=>person(K.x,K.y,0,KID_BOY,{sc:.72,walk:K.walk,hop:hp*.6,alpha:a})});
   items.push({d:K.x+.45+K.y-.3,f:()=>person(K.x+.45,K.y-.3,0,KID_GIRL,{sc:.6,walk:K.walk?K.walk+.1:0,hop:hp,alpha:a,bottle:1})})}
  items.filter(it=>it.d>=0).sort((a,b)=>a.d-b.d).forEach(it=>it.f());
  drawBirds();
  // light tint
  g.globalCompositeOperation='multiply';g.fillStyle=Lt.tint;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
  // lamp glows
  if(Lt.lamp>0&&lampGlow.length){g.globalCompositeOperation='lighter';for(const [x,y,r] of lampGlow){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(255,200,120,${.35*Lt.lamp})`);gr.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}g.globalCompositeOperation='source-over'}
  if(S.decor.lights&&S.stage>0&&Lt.lamp>.3){g.globalCompositeOperation='lighter';const gr=g.createLinearGradient(0,P(0,0,L.H)[1],0,P(0,0,L.H-1.5)[1]);gr.addColorStop(0,`rgba(255,190,110,${.12*Lt.lamp})`);gr.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle=gr;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}
  if(ftrans>0){ftrans=Math.max(0,ftrans-1/60);g.fillStyle=`rgba(58,36,25,${ftrans*1.6})`;g.fillRect(0,0,W,H)}
  // bubbles
  if(!loft()){  const q=queue();q.forEach((c,i)=>{if(!c.head)return;const atSlot=Math.hypot(c.x-L.queue[Math.min(i,L.queue.length-1)][0],c.y-L.queue[Math.min(i,L.queue.length-1)][1])<.3;if(!atSlot)return;bubble(c,i===0)});}
  // popups
  for(const p of pops){p.t+=1/60;const a=clamp(2-p.t*1.1,0,1);g.globalAlpha=a;g.textAlign='center';g.font=`800 ${Math.max(15,k*.42)}px "Baloo 2",Nunito`;g.lineWidth=4;g.strokeStyle='#3a2419';const y=p.y-p.t*k*.9;g.strokeText(p.txt,p.x,y);g.fillStyle=p.col||'#ffd98a';g.fillText(p.txt,p.x,y);if(p.sub){g.font=`800 ${Math.max(12,k*.28)}px Nunito`;g.strokeText(p.sub,p.x,y+k*.36);g.fillStyle='#fff7ec';g.fillText(p.sub,p.x,y+k*.36)}g.globalAlpha=1;g.textAlign='left'}
  pops=pops.filter(p=>p.t<2);
  for(const p of parts){p.t+=1/60;p.x+=p.vx;p.y+=p.vy;p.vy+=p.gy||0;const a=clamp(1-p.t/p.life,0,1);g.globalAlpha=a;if(p.heart){heart(p.x,p.y,p.s,'#e0607a')}else{g.fillStyle=p.c;g.save();g.translate(p.x,p.y);g.rotate(p.t*p.rs);g.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);g.restore()}g.globalAlpha=1}
  parts=parts.filter(p=>p.t<p.life);
 }
 function heart(x,y,s,c){g.fillStyle=c;g.beginPath();g.moveTo(x,y+s*.35);g.bezierCurveTo(x-s*.9,y-s*.25,x-s*.4,y-s*.85,x,y-s*.35);g.bezierCurveTo(x+s*.4,y-s*.85,x+s*.9,y-s*.25,x,y+s*.35);g.fill()}
 function bubble(c,isFront){
  const [hx,hy]=c.head,s=Math.max(k,22)*(isFront?1:.75),bob=isFront?Math.sin(T*3)*s*.06:0;
  const w=s*1.05,h=s*.95,x=hx-w/2,y=hy-h-s*.35+bob;
  g.fillStyle='rgba(58,36,25,.18)';rr(x+2,y+3,w,h,s*.28,'rgba(58,36,25,.18)');
  rr(x,y,w,h,s*.28,isFront?'#fff7ec':'#fff7ecd0');g.beginPath();g.moveTo(hx-s*.12,y+h-1);g.lineTo(hx,y+h+s*.18);g.lineTo(hx+s*.12,y+h-1);g.fill();
  const d=DRINKS[c.drink],cx=hx,cy=y+h*.56;
  if(d.iced){g.fillStyle='#e8f0ee';g.beginPath();g.moveTo(cx-s*.2,cy-s*.24);g.lineTo(cx+s*.2,cy-s*.24);g.lineTo(cx+s*.15,cy+s*.24);g.lineTo(cx-s*.15,cy+s*.24);g.fill();g.fillStyle=d.col;g.fillRect(cx-s*.17,cy-s*.1,s*.34,s*.32)}
  else{const cw=d.small?.28:.4;g.fillStyle='#ffffff';g.strokeStyle='#d9c3a3';g.lineWidth=1.5;g.beginPath();g.moveTo(cx-s*cw/2,cy-s*.16);g.lineTo(cx+s*cw/2,cy-s*.16);g.lineTo(cx+s*cw*.4,cy+s*.22);g.lineTo(cx-s*cw*.4,cy+s*.22);g.closePath();g.fill();g.stroke();g.beginPath();g.arc(cx+s*cw/2,cy,s*.09,-1.2,1.2);g.stroke();g.fillStyle=d.col;g.beginPath();g.ellipse(cx,cy-s*.16,s*cw/2,s*.06,0,0,6.283);g.fill()}
  if(d.seasonal){g.fillStyle='#f2b154';g.beginPath();g.arc(x+w-s*.08,y+s*.08,s*.12,0,6.283);g.fill()}
  if(c.side){const it=ITEMS[c.side],bx=x+w+s*.05,by=y+h*.78;g.fillStyle=isFront?'#fff7ec':'#fff7ecd0';g.beginPath();g.arc(bx,by-s*.2,s*.34,0,6.283);g.fill();if(it.kind==='bottle')drawBottle(g,it,bx,by-s*.02,s*.5);else drawTreat(g,it.shape,bx,by-s*.06,s*.5,bakeColor(.6))}
  if(c.reg&&isFront){g.font=`800 ${Math.max(12,s*.3)}px Nunito`;g.textAlign='center';g.lineWidth=3;g.strokeStyle='#3a2419';g.strokeText(c.name,hx,y-s*.12);g.fillStyle='#ffd98a';g.fillText(c.name,hx,y-s*.12);g.textAlign='left'}
  c.hit=[x-6,y-6,w+12,h+s*.9+12];
 }
 function burst(x,y,n,cols){for(let i=0;i<n;i++)parts.push({x,y,vx:rnd(-3,3),vy:rnd(-5,-1.5),gy:.15,t:0,life:rnd(1,1.8),s:rnd(5,9),c:pick(cols),rs:rnd(-8,8)})}
 function hearts(x,y){for(let i=0;i<4;i++)parts.push({x:x+rnd(-12,12),y,vx:rnd(-.4,.4),vy:rnd(-1.4,-.8),t:0,life:1.4,s:rnd(8,13),heart:1})}

 /* ---------- sheets ---------- */
 function openSheet(kind,html,close){sheetKind=kind;onClose=close||null;bodyEl.innerHTML=html;bodyEl.querySelectorAll('canvas[data-staff]').forEach(c=>portrait(c,STAFF[+c.dataset.staff].look));sheetEl.hidden=false;xBtn.hidden=kind==='welcome';hud();const f=bodyEl.querySelector('[data-focus]');if(f)setTimeout(()=>f.focus(),30)}
 function closeSheet(){if(sheetKind==='welcome')return;const cb=onClose;sheetKind=null;onClose=null;sheetEl.hidden=true;bodyEl.innerHTML='';stopHold();if(cb)cb();hud()}

 /* ---------- welcome ---------- */
 function welcome(){openSheet('welcome',`<h2>Welcome to your coffee cart</h2>
  <p>It starts small: one cart, a little espresso machine, and a sunny corner of the plaza. Make good coffee, and it grows into a café and then a roastery.</p>
  <div class="hc-list" style="margin:10px 0 12px">
   <div class="hc-item"><div><b>Serve</b><small>Customers line up. Tap Serve, then hold and let go at the right moment for each step.</small></div></div>
   <div class="hc-item"><div><b>Roast</b><small>Run low on coffee? Roast a batch. Pull the beans in the sweet spot for better prices.</small></div></div>
   <div class="hc-item"><div><b>Grow</b><small>Spend coins on gear, drinks and decor. Come back each day for the morning rush.</small></div></div>
  </div>
  <label class="hc-sub" for="hc-name">Name your shop</label>
  <input class="hc-input" id="hc-name" maxlength="24" value="${esc(S.name)}" autocomplete="off" data-focus>
  <button class="hc-btn" data-act="open">Open the shop</button>`);
  bodyEl.querySelector('#hc-name').addEventListener('keydown',e=>{if(e.key==='Enter')bodyEl.querySelector('[data-act=open]').click()})}

 /* ---------- brewing ---------- */
 function openBrew(c){
  if(S.stock.cups<=0){toast('You are out of roasted coffee. Roast a batch first.');openRoast();return}
  const d=DRINKS[c.drink];
  if(c.side&&ITEMS[c.side].kind==='bake'&&!(S.bake[c.side]&&S.bake[c.side].n>0)){toast(`Out of ${ITEMS[c.side].n.toLowerCase()}. Just the coffee today.`);c.side=null}
  const steps=d.steps.concat(c.side?['side']:[]);
  brew={c,d,steps,i:0,q:[],v:0,hold:false,taps:0,phase:'step',pause:0,fb:'',shape:ART_NAMES[artLevel()]};
  SFX.grind();
  const art=d.steps.includes('art');
  openSheet('brew',`<h2>${esc(c.name)} would like ${/^[AEIOU]/.test(d.n)?'an':'a'} ${esc(d.n)}${c.side?` and ${/^[aeiou]/.test(ITEMS[c.side].one)?'an':'a'} ${esc(ITEMS[c.side].one)}`:''}</h2>
   <div class="hc-steps">${steps.map((s,i)=>`<span data-st="${i}">${stepT(s,c)}</span>`).join('')}</div>
   <canvas class="hc-bc" width="960" height="500"></canvas>
   <div class="hc-gauge"><i class="band"></i><i class="mark"></i></div>
   <p class="hc-hint"></p>
   <button class="hc-hold" id="hc-hold"></button>`,()=>{if(brew&&brew.phase==='done'){afterServe(brew.c);report()}brew=null});
  const hb=bodyEl.querySelector('#hc-hold');
  hb.addEventListener('pointerdown',e=>{e.preventDefault();hb.setPointerCapture&&hb.setPointerCapture(e.pointerId);holdStart()});
  hb.addEventListener('pointerup',holdEnd);hb.addEventListener('pointercancel',holdEnd);hb.addEventListener('lostpointercapture',holdEnd);
  hb.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();holdStart()}});
  hb.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();holdEnd()}});
  hb.addEventListener('contextmenu',e=>e.preventDefault());
  hb.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  hb.addEventListener('selectstart',e=>e.preventDefault());
  setStep();hb.focus();
 }
 function stepT(s,c){if(s!=='side')return STEPS[s].t;const it=ITEMS[c.side];return it.kind==='bottle'?'Grab the '+it.one:'Plate the '+it.one}
 function stepBtn(B){const name=B.steps[B.i];if(name!=='side')return STEPS[name].btn;return ITEMS[B.c.side].kind==='bottle'?'Tap to grab it':'Tap to plate it'}
 function setStep(){
  const B=brew,st=STEPS[B.steps[B.i]];B.v=0;B.taps=0;B.hold=false;B.fb='';
  bodyEl.querySelectorAll('[data-st]').forEach((el,i)=>el.className=i<B.i?'ok':i===B.i?'on':'');
  const ga=bodyEl.querySelector('.hc-gauge');
  if(st.tap){ga.style.visibility='hidden'}else{ga.style.visibility='visible';const band=st.band(),max=1.15;const b=ga.querySelector('.band');b.style.left=((st.c-band/2)/max*100)+'%';b.style.width=(band/max*100)+'%'}
  bodyEl.querySelector('.hc-hint').textContent=B.steps[B.i]==='side'?(ITEMS[B.c.side].kind==='bottle'?'Grab a cold one from the fridge.':'Pick the prettiest one from the case.'):st.hint;
  const hb=bodyEl.querySelector('#hc-hold');hb.textContent=st.tap>1?`${stepBtn(B)} (0 of ${st.tap})`:stepBtn(B);hb.disabled=false;
 }
 function holdStart(){
  audioInit();const B=brew;if(!B||B.phase!=='step')return;const st=STEPS[B.steps[B.i]];
  if(st.tap){B.taps++;(B.steps[B.i]==='ice'?SFX.ice:B.steps[B.i]==='side'?SFX.clink:SFX.tap)();bodyEl.querySelector('#hc-hold').textContent=st.tap>1?`${stepBtn(B)} (${B.taps} of ${st.tap})`:stepBtn(B);if(B.taps>=st.tap){B.q.push(1);B.fb='Perfect!';B.phase='pause';B.pause=.55}return}
  B.hold=true;bodyEl.querySelector('#hc-hold').classList.add('on');holdSound(st.snd);
 }
 function holdEnd(){
  const B=brew;if(!B||!B.hold)return;B.hold=false;stopHold();const hb=bodyEl.querySelector('#hc-hold');if(hb)hb.classList.remove('on');
  const st=STEPS[B.steps[B.i]];const band=st.band(),dd=Math.abs(B.v-st.c);
  if(B.v<.06){B.v=0;return}
  const q=dd<=band/2?1:Math.max(0,1-(dd-band/2)/.24);B.q.push(q);
  B.fb=q>=.999?'Perfect!':q>=.5?(B.v<st.c?'Nice, a touch early':'Nice, a touch late'):(B.v<st.c?'A bit too early':'Oops, too much');
  if(q>=.999)SFX.click();
  B.phase='pause';B.pause=.9;
 }
 function brewTick(dt){
  const B=brew;if(!B)return;const name=B.steps[B.i],st=STEPS[name];
  if(B.phase==='step'&&B.hold){B.v+=dt/st.dur;if(B.v>=1.15){B.v=1.15;holdEnd()}}
  if(B.phase==='pause'){B.pause-=dt;if(B.pause<=0){B.i++;if(B.i>=B.steps.length){brewDone()}else{B.phase='step';setStep()}}}
  if(B.phase!=='done'){const m=bodyEl.querySelector('.hc-gauge .mark');if(m)m.style.left=(clamp(B.v,0,1.15)/1.15*100)+'%'}
  drawBrew(dt);
 }
 function brewDone(){
  const B=brew;B.phase='done';const c=B.c,d=B.d;
  const avg=B.q.reduce((a,b)=>a+b,0)/B.q.length,stars=starsOf(avg);
  const sideP=sidePrice(c),base=price(d)+sideP,tip=base*(.15+.5*avg)*(1+.04*coz())*(rush?2:1)*(c.reg?1.3:1)*(d.seasonal?1.2:1);
  if(d.steps.includes('art')&&B.q[B.q.length-1]>=.999){const before=artLevel();S.art++;if(artLevel()>before)setTimeout(()=>toast(`New latte art unlocked: the ${ART_NAMES[artLevel()]}!`),400)}
  let quote='',gift='';
  if(c.reg){const R=RBY[c.reg];const r=S.reg[c.reg]||(S.reg[c.reg]={h:0,v:0,gift:0});r.v++;
   if(stars>=2&&r.h<5){r.h++;if(r.h===1||r.h===3||r.h===5)quote=R.lines[r.h===1?0:r.h===3?1:2]}
   if(!quote)quote=pick(['Just how I like it.','Thank you, friend.','You remembered!','Perfect start to the day.','Mm. That\'s the one.']);
   if(r.h>=5&&!r.gift){r.gift=1;if(R.gift.coins){S.coins+=R.gift.coins;gift=`${R.n} gave you ${money(R.gift.coins)}.`}else if(R.gift.decor){S.gifts[R.gift.decor]=1;gift=`${R.n} gave you ${GIFTS[R.gift.decor].n}. It's in your shop now.`}}}
  S.coins+=base+tip;S.drinks++;S.tipsTotal+=tip;S.stock.cups--;if(rush)rushServed(base+tip);
  save();
  const hb=bodyEl.querySelector('#hc-hold');hb.remove();bodyEl.querySelector('.hc-gauge').remove();bodyEl.querySelector('.hc-hint').remove();
  const res=document.createElement('div');res.className='hc-res';
  res.innerHTML=`<div class="stars" aria-label="${stars} of 3 stars">${starTxt(stars)}</div><div class="pay">+${money(base)} <span style="color:#7f9a7a">+${money(tip)} tip</span></div>
   ${c.reg?`<div class="hc-quote"><canvas width="104" height="104"></canvas><div><b>${esc(c.name)}</b><br>"${esc(quote)}"${S.reg[c.reg]?`<br><span style="color:#c8643b;letter-spacing:2px">${'♥'.repeat(S.reg[c.reg].h)}${'♡'.repeat(5-S.reg[c.reg].h)}</span>`:''}</div></div>`:''}
   ${gift?`<p style="font-weight:800;color:#c8643b;margin-top:8px">${esc(gift)}</p>`:''}
   <button class="hc-btn" data-act="handover" style="margin-top:12px;width:100%">Hand it over</button>`;
  bodyEl.appendChild(res);
  if(c.reg)portrait(res.querySelector('canvas'),c.look);
  bodyEl.querySelectorAll('[data-st]').forEach(el=>el.className='ok');
  if(stars===3)SFX.yay();else SFX.ding();
  hud();
  res.querySelector('[data-act=handover]').focus();
 }
 function handOver(){
  const B=brew;if(!B)return;const c=B.c;brew=null;sheetKind=null;onClose=null;sheetEl.hidden=true;bodyEl.innerHTML='';
  if(c.head){const avg=B.q.reduce((a,b)=>a+b,0)/B.q.length;pops.push({x:c.head[0],y:c.head[1]-10,t:0,txt:starTxt(starsOf(avg)),col:'#f2b154'});if(c.reg)hearts(c.head[0],c.head[1]-20)}
  SFX.coin();afterServe(c);hud();report();
 }
 function portrait(cnv,look){const c2=cnv.getContext('2d');const s=cnv.width;c2.fillStyle='#f6d8ac';c2.beginPath();c2.arc(s/2,s/2,s/2,0,6.283);c2.fill();c2.save();c2.beginPath();c2.arc(s/2,s/2,s/2,0,6.283);c2.clip();
  c2.fillStyle=look.shirt;c2.beginPath();c2.ellipse(s/2,s*1.02,s*.36,s*.34,0,0,6.283);c2.fill();
  if(look.hood){c2.fillStyle=shade(look.shirt,-.2);c2.beginPath();c2.ellipse(s/2,s*.69,s*.17,s*.05,0,0,6.283);c2.fill()}
  if(look.phones){c2.strokeStyle=look.phones;c2.lineWidth=s*.03;c2.beginPath();c2.ellipse(s/2,s*.75,s*.15,s*.06,0,0,Math.PI);c2.stroke();c2.fillStyle=look.phones;c2.beginPath();c2.ellipse(s*.35,s*.77,s*.065,s*.075,0,0,6.283);c2.ellipse(s*.65,s*.77,s*.065,s*.075,0,0,6.283);c2.fill()}
  if(look.check){c2.save();c2.beginPath();c2.ellipse(s/2,s*1.02,s*.36,s*.34,0,0,6.283);c2.clip();c2.strokeStyle=look.check;c2.lineWidth=s*.008;c2.beginPath();for(let i=-4;i<=4;i++){c2.moveTo(s/2+i*s*.07,s*.6);c2.lineTo(s/2+i*s*.07,s)}for(let j=0;j<5;j++){c2.moveTo(0,s*.76+j*s*.07);c2.lineTo(s,s*.76+j*s*.07)}c2.stroke();c2.restore()}
  if(look.lattice){c2.save();c2.beginPath();c2.ellipse(s/2,s*1.02,s*.36,s*.34,0,0,6.283);c2.clip();c2.strokeStyle=look.lattice;c2.lineWidth=s*.012;c2.beginPath();for(let i=-3;i<=3;i++){c2.moveTo(s/2+i*s*.16-s*.2,s);c2.lineTo(s/2+i*s*.16+s*.2,s*.6);c2.moveTo(s/2+i*s*.16+s*.2,s);c2.lineTo(s/2+i*s*.16-s*.2,s*.6)}c2.stroke();
   c2.fillStyle='#b8323a';c2.beginPath();c2.arc(s/2,s*.9,s*.05,0,6.283);c2.fill();c2.fillStyle='#e8b93a';c2.beginPath();c2.arc(s/2,s*.9,s*.016,0,6.283);c2.fill();c2.restore()}
  if(look.vest){c2.save();c2.beginPath();c2.ellipse(s/2,s*1.02,s*.36,s*.34,0,0,6.283);c2.clip();c2.fillStyle=look.vest;c2.fillRect(s*.1,s*.6,s*.26,s*.5);c2.fillRect(s*.64,s*.6,s*.26,s*.5);c2.restore()}
  if(look.turtle){c2.fillStyle=shade(look.shirt,-.08);c2.beginPath();c2.roundRect?c2.roundRect(s*.4,s*.64,s*.2,s*.08,s*.03):c2.rect(s*.4,s*.64,s*.2,s*.08);c2.fill()}
  if(look.collar){c2.fillStyle=shade(look.shirt,-.15);c2.beginPath();c2.moveTo(s*.38,s*.69);c2.lineTo(s*.5,s*.8);c2.lineTo(s*.47,s*.69);c2.moveTo(s*.62,s*.69);c2.lineTo(s*.5,s*.8);c2.lineTo(s*.53,s*.69);c2.fill()}
  if(look.cross){c2.fillStyle=shade(look.shirt,-.1);c2.beginPath();c2.roundRect?c2.roundRect(s*.2,s*.84,s*.6,s*.12,s*.06):c2.rect(s*.2,s*.84,s*.6,s*.12);c2.fill();c2.fillStyle=look.skin;c2.beginPath();c2.arc(s*.3,s*.9,s*.04,0,6.283);c2.arc(s*.7,s*.9,s*.04,0,6.283);c2.fill()}
  const hx=s/2,hy=s*.45,hr=s*.22;c2.fillStyle=look.skin;c2.beginPath();c2.arc(hx,hy,hr,0,6.283);c2.fill();c2.fillStyle=look.hair;
  if(look.style!==3){c2.beginPath();c2.arc(hx,hy-hr*.1,hr*1.06,Math.PI*.98,Math.PI*2.02);c2.closePath();c2.fill();if(look.style===1){c2.fillRect(hx-hr*1.08,hy-hr*.3,hr*.45,hr*1.5);c2.fillRect(hx+hr*.63,hy-hr*.3,hr*.45,hr*1.5)}if(look.style===2){c2.beginPath();c2.arc(hx,hy-hr*1.15,hr*.45,0,6.283);c2.fill()}}
  else{c2.beginPath();c2.arc(hx,hy,hr*1.02,Math.PI*1.05,Math.PI*1.35);c2.arc(hx,hy,hr*1.02,Math.PI*1.65,Math.PI*1.95);c2.fill()}
  headExtras(c2,hx,hy,hr,look);
  c2.fillStyle='#2b1a12';c2.beginPath();c2.arc(hx-hr*.38,hy+hr*.12,hr*.1,0,6.283);c2.arc(hx+hr*.38,hy+hr*.12,hr*.1,0,6.283);c2.fill();
  if(look.smile){c2.fillStyle='#fff';c2.strokeStyle='#2b1a12';c2.lineWidth=s*.015;c2.beginPath();c2.moveTo(hx-hr*.36,hy+hr*.36);c2.quadraticCurveTo(hx,hy+hr*.95,hx+hr*.36,hy+hr*.36);c2.closePath();c2.fill();c2.stroke()}
  else if(!look.beard){c2.strokeStyle='#2b1a12';c2.lineWidth=s*.02;c2.beginPath();c2.arc(hx,hy+hr*.35,hr*.25,.3,2.84);c2.stroke()}
  if(look.glasses){c2.lineWidth=s*.018;c2.beginPath();c2.arc(hx-hr*.38,hy+hr*.12,hr*.24,0,6.283);c2.moveTo(hx+hr*.62,hy+hr*.12);c2.arc(hx+hr*.38,hy+hr*.12,hr*.24,0,6.283);c2.stroke()}
  c2.restore()}
 function drawBrew(){
  const B=brew,cnv=bodyEl.querySelector('.hc-bc');if(!cnv)return;const b=cnv.getContext('2d'),w=cnv.width,h=cnv.height;
  const name=B.steps[Math.min(B.i,B.steps.length-1)],st=STEPS[name],v=B.phase==='done'?Math.max(B.v,.74):B.v;
  const bg=b.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#f6dcb8');bg.addColorStop(1,'#eac69a');b.fillStyle=bg;b.fillRect(0,0,w,h);
  // window light
  b.fillStyle='rgba(255,240,200,.5)';b.beginPath();b.moveTo(0,0);b.lineTo(w*.35,0);b.lineTo(w*.75,h);b.lineTo(w*.3,h);b.fill();
  const ctr=w/2;
  const R=(x,y,ww,hh,r,f)=>{b.beginPath();b.roundRect?b.roundRect(x,y,ww,hh,r):b.rect(x,y,ww,hh);b.fillStyle=f;b.fill()};
  if(name==='art'||B.phase==='done'&&B.steps.includes('art')){
   // top view of the cup
   b.fillStyle='#a76b45';b.fillRect(0,h*.82,w,h*.18);
   const cx=ctr,cy=h*.52,Rr=h*.34;
   b.fillStyle='rgba(58,36,25,.2)';b.beginPath();b.ellipse(cx+12,cy+16,Rr*1.35,Rr*1.25,0,0,6.283);b.fill();
   b.fillStyle='#fff7ec';b.beginPath();b.arc(cx,cy,Rr*1.32,0,6.283);b.fill();b.fillStyle='#f1e2cc';b.beginPath();b.arc(cx,cy,Rr*1.12,0,6.283);b.fill();
   b.fillStyle='#fff7ec';b.beginPath();b.arc(cx,cy,Rr*1.02,0,6.283);b.fill();b.strokeStyle='#fff7ec';b.lineWidth=Rr*.22;b.beginPath();b.arc(cx+Rr*1.25,cy,Rr*.3,-1.3,1.3);b.stroke();
   const cg=b.createRadialGradient(cx-Rr*.2,cy-Rr*.2,0,cx,cy,Rr);cg.addColorStop(0,'#b97a48');cg.addColorStop(.85,'#8a5232');cg.addColorStop(1,'#6e3f22');b.fillStyle=cg;b.beginPath();b.arc(cx,cy,Rr*.9,0,6.283);b.fill();
   // target ring
   const ringR=Rr*.62;b.setLineDash([8,8]);b.strokeStyle='rgba(255,247,236,.8)';b.lineWidth=3;b.beginPath();b.arc(cx,cy,ringR,0,6.283);b.stroke();b.setLineDash([]);
   const sc=clamp(v/st.c,0,1.6);if(sc>.02){b.save();b.beginPath();b.arc(cx,cy,Rr*.9,0,6.283);b.clip();artShape(b,cx,cy+ringR*.05,ringR*sc,B.shape);b.restore()}
   if(B.hold){b.strokeStyle='#fff7ec';b.lineWidth=10;b.beginPath();b.moveTo(cx+Rr*.1,0);b.quadraticCurveTo(cx+Rr*.15+Math.sin(T*30)*2,cy*.5,cx,cy+ringR*.5);b.stroke()}
  }else if(name==='shot'){
   b.fillStyle='#a76b45';b.fillRect(0,h*.8,w,h*.2);
   R(ctr-w*.28,-20,w*.56,h*.3,18,'#c8643b');R(ctr-w*.28,h*.2,w*.56,h*.06,6,'#e8e1d8');
   R(ctr-60,h*.26,120,34,10,'#bdb3a8');R(ctr+40,h*.28,190,22,10,'#3a2419');
   b.fillStyle='#8b8077';b.fillRect(ctr-22,h*.33,14,22);b.fillRect(ctr+8,h*.33,14,22);
   cupSide(b,ctr,h*.8,h*.28,v/1.15,'#5a3422','#c98a4a',st.c/1.15);
   if(B.hold){b.strokeStyle='#4a2a18';b.lineWidth=6;b.beginPath();b.moveTo(ctr-15,h*.38);b.lineTo(ctr-15+Math.sin(T*25),h*.8-h*.28*(v/1.15)*.9);b.moveTo(ctr+15,h*.38);b.lineTo(ctr+15+Math.cos(T*25),h*.8-h*.28*(v/1.15)*.9);b.stroke()}
  }else if(name==='milk'){
   b.fillStyle='#a76b45';b.fillRect(0,h*.84,w,h*.16);
   // pitcher
   const px=ctr-40,py=h*.84;b.fillStyle='#cfd2d4';b.beginPath();b.moveTo(px-90,py-230);b.lineTo(px+90,py-230);b.lineTo(px+110,py);b.lineTo(px-110,py);b.closePath();b.fill();
   b.fillStyle='rgba(255,255,255,.45)';b.fillRect(px-70,py-220,22,210);
   b.save();b.beginPath();b.moveTo(px-90,py-230);b.lineTo(px+90,py-230);b.lineTo(px+110,py);b.lineTo(px-110,py);b.closePath();b.clip();
   const lvl=py-120-v*90;b.fillStyle='#fffaf0';b.fillRect(px-120,lvl,240,400);for(let i=0;i<6;i++){b.beginPath();b.arc(px-80+i*32,lvl+Math.sin(T*8+i)*4,16,0,6.283);b.fill()}b.restore();
   b.strokeStyle='#9fa4a8';b.lineWidth=10;b.beginPath();b.moveTo(px+20,-10);b.lineTo(px+5,py-100);b.stroke();
   // thermometer
   const tx=ctr+200,ty0=h*.12,ty1=h*.74;R(tx-20,ty0-10,40,ty1-ty0+60,20,'#fff7ec');b.fillStyle='#f1e0c8';b.fillRect(tx-7,ty0,14,ty1-ty0);
   const band=st.band();const bz0=ty1-(st.c+band/2)/1.15*(ty1-ty0),bz1=ty1-(st.c-band/2)/1.15*(ty1-ty0);b.fillStyle='#7f9a7a88';b.fillRect(tx-14,bz0,28,bz1-bz0);
   const fv=ty1-clamp(v,0,1.15)/1.15*(ty1-ty0);b.fillStyle='#c8643b';b.fillRect(tx-7,fv,14,ty1-fv);b.beginPath();b.arc(tx,ty1+22,18,0,6.283);b.fill();
   b.fillStyle='#3a2419';b.font='800 26px Nunito';b.textAlign='center';b.fillText(Math.round(20+v*60)+'°C',tx,ty0-22);b.textAlign='left';
   if(B.hold){b.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<5;i++){const ph=(T*1.5+i/5)%1;b.globalAlpha=1-ph;b.beginPath();b.arc(px+Math.sin(i*3+T)*40,py-240-ph*120,18+ph*20,0,6.283);b.fill()}b.globalAlpha=1}
  }else if(name==='water'||name==='cold'){
   b.fillStyle='#a76b45';b.fillRect(0,h*.82,w,h*.18);
   const iced=name==='cold';
   cupSide(b,ctr,h*.82,h*.42,v/1.15,iced?'#2e170c':'#3e2214',iced?'#4a2a18':'#5a3422',st.c/1.15,iced);
   if(B.hold){b.strokeStyle=iced?'#3a2014':'rgba(200,230,240,.9)';b.lineWidth=12;b.beginPath();b.moveTo(ctr+40,0);b.quadraticCurveTo(ctr+30,h*.2,ctr+10,h*.82-h*.42*(v/1.15));b.stroke()}
   if(iced){b.fillStyle='#bfe3ee';R(ctr+60,h*.05,120,60,10,'#3a2419')}
  }else if(name==='side'){
   b.fillStyle='#a76b45';b.fillRect(0,h*.78,w,h*.22);const it=ITEMS[B.c.side];const done=B.taps>0||B.phase==='done';
   b.fillStyle='rgba(58,36,25,.18)';b.beginPath();b.ellipse(ctr+8,h*.8,170,34,0,0,6.283);b.fill();
   if(it.kind==='bottle'){
    // fridge door behind
    R(ctr-330,h*.06,170,h*.7,14,'#e8e1d8');R(ctr-318,h*.1,146,h*.62,8,'rgba(190,225,230,.8)');for(let r=0;r<3;r++)for(let i=0;i<3;i++)drawBottle(b,ITEMS[['sparkling','lemonade','icedtea'][(i+r)%3]],ctr-290+i*45,h*.3+r*h*.2,60);
    if(done){drawBottle(b,it,ctr,h*.8,300);b.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<6;i++){b.beginPath();b.arc(ctr-30+(i*17%60),h*.45+(i*29%90),4,0,6.283);b.fill()}}
    else{b.setLineDash([10,8]);b.strokeStyle='#7f9a7a';b.lineWidth=4;b.beginPath();b.ellipse(ctr,h*.8,70,16,0,0,6.283);b.stroke();b.setLineDash([])}
   }else{
    b.fillStyle='#fff7ec';b.beginPath();b.ellipse(ctr,h*.8,160,32,0,0,6.283);b.fill();b.fillStyle='#f1e2cc';b.beginPath();b.ellipse(ctr,h*.8,120,22,0,0,6.283);b.fill();
    if(done){drawTreat(b,it.shape,ctr,h*.8,250,bakeColor((S.bake[B.c.side]||{}).mult?.6:.6));b.fillStyle='#f2b154';for(let i=0;i<5;i++){const a=T*2+i*1.26;b.beginPath();b.arc(ctr+Math.cos(a)*150,h*.5+Math.sin(a)*60,5,0,6.283);b.fill()}}
    else{b.globalAlpha=.35;drawTreat(b,it.shape,ctr,h*.8,250);b.globalAlpha=1}
   }
  }else{ // tap steps
   b.fillStyle='#a76b45';b.fillRect(0,h*.82,w,h*.18);
   const ice=name==='ice';cupSide(b,ctr,h*.82,h*.42,ice?0:B.taps*.12,'#5a3422','#5a3422',-1,ice);
   if(ice){for(let i=0;i<B.taps*3;i++){const x=ctr-60+(i*47%120),y=h*.78-(Math.floor(i/3))*44;R(x,y-36,40,36,8,'rgba(225,245,250,.9)')}}
   else{R(ctr+90,h*.18,90,200,14,'#5a3422');R(ctr+110,h*.1,50,30,6,'#3a2419');R(ctr+60,h*.11,70,14,6,'#3a2419');b.fillStyle='#fff7ec';b.font='800 22px "Baloo 2"';b.fillText('choc',ctr+108,h*.4)}
  }
  if(B.fb&&B.phase!=='done'){b.font='800 44px "Baloo 2",Nunito';b.textAlign='center';b.lineWidth=8;b.strokeStyle='#3a2419';b.strokeText(B.fb,ctr,64);b.fillStyle=B.fb==='Perfect!'?'#f2b154':'#fff7ec';b.fillText(B.fb,ctr,64);b.textAlign='left'}
 }
 function cupSide(b,cx,base,hh,fill,col,top,target,glass){
  const tw=hh*.95,bw=hh*.72;
  b.fillStyle=glass?'rgba(230,245,248,.65)':'#fff7ec';b.beginPath();b.moveTo(cx-tw/2,base-hh);b.lineTo(cx+tw/2,base-hh);b.lineTo(cx+bw/2,base);b.lineTo(cx-bw/2,base);b.closePath();b.fill();
  if(!glass){b.strokeStyle='#fff7ec';b.lineWidth=hh*.1;b.beginPath();b.arc(cx+tw/2,base-hh*.55,hh*.2,-1.3,1.3);b.stroke()}
  const f=clamp(fill,0,1),lv=base-hh*.06-(hh*.86)*f;
  if(f>0){b.save();b.beginPath();b.moveTo(cx-tw/2+6,base-hh);b.lineTo(cx+tw/2-6,base-hh);b.lineTo(cx+bw/2-6,base-6);b.lineTo(cx-bw/2+6,base-6);b.closePath();b.clip();b.fillStyle=col;b.fillRect(cx-tw,lv,tw*2,hh);b.fillStyle=top;b.fillRect(cx-tw,lv,tw*2,hh*.06);b.restore()}
  if(target>0){const ty=base-hh*.06-(hh*.86)*target;b.setLineDash([10,8]);b.strokeStyle='#7f9a7a';b.lineWidth=4;b.beginPath();b.moveTo(cx-tw*.62,ty);b.lineTo(cx+tw*.62,ty);b.stroke();b.setLineDash([])}
 }
 function artShape(b,cx,cy,r,shape){
  b.fillStyle='#fff6ea';
  if(shape==='heart'){b.beginPath();b.moveTo(cx,cy+r*.85);b.bezierCurveTo(cx-r*1.25,cy+r*.05,cx-r*.85,cy-r*1.05,cx,cy-r*.45);b.bezierCurveTo(cx+r*.85,cy-r*1.05,cx+r*1.25,cy+r*.05,cx,cy+r*.85);b.fill()}
  else if(shape==='tulip'){for(let i=0;i<3;i++){const y=cy+r*.5-i*r*.52,rw=r*(.85-i*.18);b.beginPath();b.ellipse(cx,y,rw,r*.34,0,Math.PI,0);b.quadraticCurveTo(cx+rw*.6,y+r*.22,cx,y+r*.12);b.quadraticCurveTo(cx-rw*.6,y+r*.22,cx-rw,y);b.fill()}b.strokeStyle='#fff6ea';b.lineWidth=r*.07;b.beginPath();b.moveTo(cx,cy-r*.9);b.lineTo(cx,cy+r*.8);b.stroke()}
  else{for(let i=0;i<7;i++){const y=cy+r*.75-i*r*.26,rw=r*(.95-i*.1);b.beginPath();b.moveTo(cx-rw,y-r*.05);b.quadraticCurveTo(cx,y+r*.28,cx+rw,y-r*.05);b.quadraticCurveTo(cx,y+r*.12,cx-rw,y-r*.05);b.fill()}b.beginPath();b.arc(cx,cy-r*.98,r*.13,0,6.283);b.fill();b.strokeStyle='#fff6ea';b.lineWidth=r*.06;b.beginPath();b.moveTo(cx,cy-r*.98);b.lineTo(cx,cy+r*.95);b.stroke()}
  b.fillStyle='rgba(138,82,50,.18)';b.beginPath();b.arc(cx,cy,r*.2,0,6.283);b.fill();
 }

 /* ---------- roasting ---------- */
 function marketToday(){
  const r=seeded('market'+dayStr());const pool=ORIGINS.filter(o=>!S.found[o.id]&&!o.rare&&o.stage<=S.stage);const out=[];
  const p=pool.slice();while(out.length<2&&p.length){out.push(p.splice(Math.floor(r()*p.length),1)[0])}
  const rares=ORIGINS.filter(o=>o.rare&&o.stage<=S.stage);if(rares.length&&r()<.4){const o=rares[Math.floor(r()*rares.length)];if(!out.includes(o))out.push(o)}
  return out;
 }
 function roastCost(o){return Math.round(o.cost*cap()/12)}
 function openRoast(){
  roast=null;const mine=ORIGINS.filter(o=>S.found[o.id]);const mk=marketToday().filter(o=>!S.found[o.id]);
  const card=(o,isNew)=>`<div class="hc-item"><div style="flex:none">${beanSvg(o.col)}</div><div><b>${esc(o.n)} ${o.id!=='house'?`<span class="hc-sub" style="font-size:14px">${esc(o.r)}</span>`:''}${o.rare?'<span class="hc-tag r">Rare</span>':''}${isNew?'<span class="hc-tag g">New</span>':''}${S.perfect[o.id]?'<span class="hc-tag">Perfected</span>':''}</b><small>${o.notes.join(', ')} · best ${roastWord(o.spot)}</small></div><button class="hc-btn" data-act="roastgo" data-id="${o.id}" ${S.coins<roastCost(o)?'disabled':''}>${money(roastCost(o))}</button></div>`;
  openSheet('roast',`<h2>Roast a batch</h2><p class="hc-sub">Your roaster makes ${cap()} cups per batch. You have ${S.stock.cups} cups left.</p>
   <div class="hc-list">${mine.map(o=>card(o,false)).join('')}</div>
   ${mk.length?`<h3 style="margin:16px 0 8px">At the market today</h3><div class="hc-list">${mk.map(o=>card(o,true)).join('')}</div><p class="hc-sub" style="margin-top:8px;font-size:13.5px">The market changes every day. Rare beans show up now and then.</p>`:''}`,()=>{stopHold();roast=null});
 }
 function staffJobs(){
  if(S.stage<2)return;
  if(hired('Gracie')&&S.items.oven&&!(ovenR&&ovenR.run)){
   const ids=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='bake'&&S.items[id]&&(!S.items.bakery||true)&&(!ITEMS[id].needs||S.items[ITEMS[id].needs]));
   const low=ids.filter(id=>!S.bake[id]||S.bake[id].n<=2).sort((a,b)=>((S.bake[a]&&S.bake[a].n)||0)-((S.bake[b]&&S.bake[b].n)||0))[0];
   if(low){const it=ITEMS[low],cost=bakeCost(it);if(S.coins>=cost+20){S.coins-=cost;S.spent+=cost;const n=bakeBatch(it),b=S.bake[low]||(S.bake[low]={n:0,mult:1});b.mult=b.n>0?(b.mult*b.n+.95*n)/(b.n+n):.95;b.n+=n;toast(`Gracie baked ${n} ${it.n.toLowerCase()}.`);save(true);hud()}}}
  if(hired('Josiah')&&S.stock.cups<6&&!(roast&&roast.run)){
   const o=OBY.house,cost=roastCost(o);if(S.coins>=cost+20){S.coins-=cost;const n=cap(),st=S.stock,mult=.95*o.bonus,tot=st.cups+n;st.mult=st.cups>0?(st.mult*st.cups+mult*n)/tot:mult;if(st.cups<=0)st.o=o.id;st.cups=tot;toast(`Josiah roasted ${n} cups of ${o.n}.`);save(true);hud()}}
 }
 function startRoast(id){
  const o=OBY[id],cost=roastCost(o);if(S.coins<cost)return;S.coins-=cost;audioInit();
  const hw=.065+.015*(S.eq.roaster-1)+(hired('Josiah')?.02:0);
  roast={o,p:0,run:true,hw,crack1:false,ct:0,msg:''};
  openSheet('roasting',`<h2>Roasting ${esc(o.n)}</h2><p class="hc-sub">${esc(o.notes.join(', '))}. Best at a ${roastWord(o.spot)} roast. Pull the beans when the needle is in the box.</p>
   <canvas class="hc-bc" width="960" height="460"></canvas>
   <div class="hc-gauge roast"><i class="band" style="left:${(o.spot-hw)*100}%;width:${hw*200}%"></i><i class="mark"></i></div>
   <p class="hc-hint" aria-live="polite">Listen for first crack…</p>
   <button class="hc-hold" id="hc-pull">Pull the beans</button>`,()=>{stopHold();if(roast&&roast.run){finishRoast(true)}roast=null});
  const pb=bodyEl.querySelector('#hc-pull');pb.addEventListener('click',()=>{if(roast&&roast.run)finishRoast(false)});pb.focus();
  holdSound('roast');hud();
 }
 function roastTick(dt){
  const R=roast;if(!R)return;
  if(R.run){R.p+=dt/10;R.ct-=dt;
   if(R.p>.44&&R.p<.56&&R.ct<=0){SFX.crack();R.ct=rnd(.15,.5);if(!R.crack1){R.crack1=true;const h=bodyEl.querySelector('.hc-hint');if(h)h.textContent='First crack! Getting close…'}}
   if(R.p>.76&&R.p<.88&&R.ct<=0){SFX.crack();R.ct=rnd(.1,.3)}
   if(R.p>=1){R.p=1;finishRoast(false)}
   const m=bodyEl.querySelector('.hc-gauge .mark');if(m)m.style.left=(R.p*100)+'%';
  }
  drawRoast();
 }
 function finishRoast(silent){
  const R=roast;R.run=false;stopHold();const o=R.o,d=Math.abs(R.p-o.spot);
  const q=d<=R.hw?1:Math.max(0,1-(d-R.hw)/.2),stars=starsOf(q),mult=(.8+.45*q)*o.bonus,n=cap();
  const st=S.stock;const tot=st.cups+n;st.mult=st.cups>0?(st.mult*st.cups+mult*n)/tot:mult;st.cups=tot;st.o=o.id;
  const isNew=!S.found[o.id];S.found[o.id]=1;let streakMsg='';
  if(q>=.999){const first=!S.perfect[o.id];S.perfect[o.id]=1;const today=dayStr();
   if(S.lastPerfect!==today){S.streak=S.lastPerfect===yesterday()?S.streak+1:1;S.lastPerfect=today;S.bestStreak=Math.max(S.bestStreak,S.streak);streakMsg=`Roast streak: ${S.streak} ${S.streak===1?'day':'days'}!`}
   if(first&&o.id!=='house')streakMsg+=(streakMsg?' ':'')+`${o.n} is now perfected in your collection.`}
  save(true);report();
  if(silent){hud();return}
  const word=roastWord(R.p);
  const hint=bodyEl.querySelector('.hc-hint');if(hint)hint.remove();bodyEl.querySelector('#hc-pull').remove();
  const res=document.createElement('div');res.className='hc-res';
  res.innerHTML=`<div class="stars">${starTxt(stars)}</div><p style="font-weight:800;font-size:18px">${q>=.999?'Perfect roast!':R.p<o.spot?`A little light: ${word}.`:`A little dark: ${word}.`}</p>
   <p class="hc-sub">+${n} cups of ${esc(o.n)}${isNew?', a new bean for your collection':''}. Drinks from this batch sell for ${Math.round(mult*100)}% of normal.</p>
   ${streakMsg?`<p style="font-weight:800;color:#c8643b">${esc(streakMsg)}</p>`:''}
   <div class="hc-row2" style="justify-content:center"><button class="hc-btn" data-act="close">Back to the shop</button><button class="hc-btn alt" data-act="roast">Roast another</button></div>`;
  bodyEl.appendChild(res);
  if(q>=.999){SFX.yay();const r=cv.getBoundingClientRect();burst(W/2,H*.4,40,['#f2b154','#c8643b','#7f9a7a','#fff7ec'])}else SFX.ding();
  hud();
 }
 function drawRoast(){
  const R=roast,cnv=bodyEl.querySelector('.hc-bc');if(!cnv)return;const b=cnv.getContext('2d'),w=cnv.width,h=cnv.height,p=R.p;
  const bg=b.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#f6dcb8');bg.addColorStop(1,'#e9c294');b.fillStyle=bg;b.fillRect(0,0,w,h);
  b.fillStyle='#a76b45';b.fillRect(0,h*.86,w,h*.14);
  const Rx=(x,y,ww,hh,r,f)=>{b.beginPath();b.roundRect?b.roundRect(x,y,ww,hh,r):b.rect(x,y,ww,hh);b.fillStyle=f;b.fill()};
  // chimney + smoke
  Rx(210,10,40,110,6,'#5c5048');
  b.fillStyle=`rgba(255,255,255,${.15+p*.45})`;for(let i=0;i<5;i++){const ph=(T*.5+i/5)%1;b.globalAlpha=(1-ph)*(.2+p*.7);b.beginPath();b.arc(230+Math.sin(T+i)*20,10-ph*80+60,20+ph*30,0,6.283);b.fill()}b.globalAlpha=1;
  // body
  Rx(90,100,420,300,36,'#3a2419');Rx(90,100,420,30,16,'#4a3328');
  const cx=300,cy=255,r=105;
  b.fillStyle='#1e120c';b.beginPath();b.arc(cx,cy,r,0,6.283);b.fill();
  b.save();b.beginPath();b.arc(cx,cy,r-6,0,6.283);b.clip();
  const bc=roastColor(p),rot=T*2.4;
  const bean=(x,y,a,sc)=>{b.fillStyle=sc;b.beginPath();b.ellipse(x,y,11,7.5,a,0,6.283);b.fill();b.strokeStyle=shade(sc,-.35);b.lineWidth=1.5;b.beginPath();b.moveTo(x-6*Math.cos(a),y-6*Math.sin(a));b.lineTo(x+6*Math.cos(a),y+6*Math.sin(a));b.stroke()};
  const tilt=R.run?Math.sin(rot*.5)*.18+.25:0;
  for(let i=0;i<70;i++){const u=(i*.618034)%1,w2=(i*.371)%1;const a=Math.PI*(.1+.8*u)+tilt+(R.run?Math.sin(rot*2+i)*.03:0);const d=(r-16)*(.25+.72*Math.sqrt(w2));
   if(Math.sin(a)*d<r*.05)continue;bean(cx+Math.cos(a)*d,cy+Math.sin(a)*d,i*1.3+(R.run?rot*.2:0),i%3?bc:shade(bc,-.15))}
  if(R.run)for(let i=0;i<7;i++){const a=rot*1.3+i*.9,d=(r-30)*(.4+.12*(i%3));bean(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.8-10,a*2,shade(bc,.08))}
  b.restore();
  b.strokeStyle='#c9a26a';b.lineWidth=10;b.beginPath();b.arc(cx,cy,r,0,6.283);b.stroke();
  b.strokeStyle='rgba(255,255,255,.18)';b.lineWidth=6;b.beginPath();b.arc(cx,cy,r-14,-2.6,-1.6);b.stroke();
  // hopper
  b.fillStyle='#c8643b';b.beginPath();b.moveTo(250,100);b.lineTo(270,30);b.lineTo(390,30);b.lineTo(410,100);b.fill();
  // temp dial
  b.fillStyle='#f4efe8';b.beginPath();b.arc(450,170,36,0,6.283);b.fill();b.strokeStyle='#3a2419';b.lineWidth=5;b.beginPath();const ang=Math.PI*.8+p*Math.PI*1.4;b.moveTo(450,170);b.lineTo(450+Math.cos(ang)*26,170+Math.sin(ang)*26);b.stroke();
  b.fillStyle='#f4e8d6';b.font='800 26px Nunito';b.textAlign='center';b.fillText(Math.round(320+p*120)+'°F',450,240);
  // cooling tray
  b.fillStyle='#8b8077';b.beginPath();b.ellipse(720,h*.8,170,44,0,0,6.283);b.fill();b.fillStyle='#bdb3a8';b.beginPath();b.ellipse(720,h*.78,160,38,0,0,6.283);b.fill();
  Rx(500,300,120,24,10,'#9c9288');
  if(!R.run){b.fillStyle=bc;for(let i=0;i<60;i++){const a=i*2.4,d=(i%10)/10*140;b.beginPath();b.ellipse(720+Math.cos(a)*d,h*.78+Math.sin(a)*d*.22,10,6,a,0,6.283);b.fill()}}
  if(R.crack1&&R.run&&p<.6){b.font='800 44px "Baloo 2"';b.lineWidth=8;b.strokeStyle='#3a2419';b.strokeText('First crack!',720,110);b.fillStyle='#f2b154';b.fillText('First crack!',720,110)}
  b.textAlign='left';
 }


 /* ---------- baking ---------- */
 const bakeBatch=it=>it.batch*(S.items.bakery?2:1),bakeCost=it=>it.ing*(S.items.bakery?2:1);
 function openBake(){
  ovenR=null;if(!S.items.oven){toast('Buy an oven in Upgrades first.');return}
  const rec=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='bake'&&S.items[id]);
  openSheet('bake',`<h2>Bake a batch</h2><p class="hc-sub">${treatCount()} treats in the case right now. Customers often add one to their order.</p><div class="hc-list">${rec.map(id=>{const it=ITEMS[id];return `<div class="hc-item"><div style="flex:none"><canvas width="96" height="96" data-tr="${id}" style="width:48px;height:48px"></canvas></div><div><b>${esc(it.n)}${it.seasonal?'<span class="hc-tag g">Seasonal</span>':''}</b><small>${(S.bake[id]&&S.bake[id].n)||0} left · makes ${bakeBatch(it)} · best ${bakeWord(it.spot)}</small></div><button class="hc-btn" data-act="bakego" data-id="${id}" ${S.coins<bakeCost(it)?'disabled':''}>${money(bakeCost(it))}</button></div>`}).join('')}</div><p class="hc-sub" style="margin-top:8px;font-size:13.5px">More recipes are in Upgrades, on the Menu tab.</p>`,()=>{ovenR=null});
  bodyEl.querySelectorAll('canvas[data-tr]').forEach(c=>drawTreat(c.getContext('2d'),ITEMS[c.dataset.tr].shape,48,84,72,bakeColor(.6)));
 }
 function startBake(id){
  const it=ITEMS[id],cost=bakeCost(it);if(S.coins<cost)return;S.coins-=cost;audioInit();const hw=.075;
  ovenR={id,it,p:0,run:true,hw,dinged:false};
  openSheet('baking',`<h2>Baking ${esc(it.n.toLowerCase())}</h2><p class="hc-sub">Watch them rise and turn golden. Take them out when the needle is in the box.</p>
   <canvas class="hc-bc" width="960" height="460"></canvas>
   <div class="hc-gauge bake"><i class="band" style="left:${(it.spot-hw)*100}%;width:${hw*200}%"></i><i class="mark"></i></div>
   <p class="hc-hint" aria-live="polite">Into the oven they go…</p>
   <button class="hc-hold" id="hc-pull">Take them out</button>`,()=>{stopHold();if(ovenR&&ovenR.run)finishBake(true);ovenR=null});
  const pb=bodyEl.querySelector('#hc-pull');pb.addEventListener('click',()=>{if(ovenR&&ovenR.run)finishBake(false)});pb.focus();holdSound('roast');hud();
 }
 function bakeTick(dt){
  const R=ovenR;if(!R)return;
  if(R.run){R.p+=dt/8;const h=bodyEl.querySelector('.hc-hint');
   if(!R.dinged&&R.p>=R.it.spot-R.hw){R.dinged=true;SFX.ding();if(h)h.textContent='Ding! Smells amazing. Take them out!'}
   else if(!R.dinged&&R.p>.22&&h)h.textContent='Rising nicely…';
   if(R.p>=1){R.p=1;finishBake(false)}
   const m=bodyEl.querySelector('.hc-gauge .mark');if(m)m.style.left=(R.p*100)+'%'}
  drawBake();
 }
 function finishBake(silent){
  const R=ovenR;R.run=false;stopHold();const it=R.it,d=Math.abs(R.p-it.spot);
  const q=d<=R.hw?1:Math.max(0,1-(d-R.hw)/.2),stars=starsOf(q),mult=.75+.5*q,n=bakeBatch(it);
  const b=S.bake[R.id]||(S.bake[R.id]={n:0,mult:1});b.mult=b.n>0?(b.mult*b.n+mult*n)/(b.n+n):mult;b.n+=n;save(true);
  if(silent){hud();return}
  const hint=bodyEl.querySelector('.hc-hint');if(hint)hint.remove();bodyEl.querySelector('#hc-pull').remove();
  const res=document.createElement('div');res.className='hc-res';
  res.innerHTML=`<div class="stars">${starTxt(stars)}</div><p style="font-weight:800;font-size:18px">${q>=.999?'Golden and perfect!':R.p<it.spot?'A little pale, but still tasty.':'A bit too brown around the edges.'}</p>
   <p class="hc-sub">+${n} ${esc(it.n.toLowerCase())} in the case. They sell for ${Math.round(mult*100)}% of normal.</p>
   <div class="hc-row2" style="justify-content:center"><button class="hc-btn" data-act="close">Back to the shop</button><button class="hc-btn alt" data-act="bake">Bake another</button></div>`;
  bodyEl.appendChild(res);
  if(q>=.999){SFX.yay();burst(W/2,H*.4,40,['#f2b154','#e3b6c2','#7f9a7a','#fff7ec'])}else SFX.coin();
  hud();
 }
 function drawBake(){
  const R=ovenR,cnv=bodyEl.querySelector('.hc-bc');if(!cnv)return;const b=cnv.getContext('2d'),w=cnv.width,h=cnv.height,p=R.p,it=R.it;
  b.fillStyle='#f4e8d6';b.fillRect(0,0,w,h);b.strokeStyle='#e6d5bd';b.lineWidth=2;for(let y=0;y<h;y+=40){b.beginPath();b.moveTo(0,y);b.lineTo(w,y);b.stroke();for(let x=(y/40%2)*30;x<w;x+=60){b.beginPath();b.moveTo(x,y);b.lineTo(x,y+40);b.stroke()}}
  b.fillStyle='#a76b45';b.fillRect(0,h*.86,w,h*.14);
  const Rx=(x,y,ww,hh,r,f)=>{b.beginPath();b.roundRect?b.roundRect(x,y,ww,hh,r):b.rect(x,y,ww,hh);b.fillStyle=f;b.fill()};
  // oven
  Rx(90,40,500,356,30,'#efe6d8');Rx(90,40,500,60,24,'#3a2419');for(let i=0;i<4;i++){b.fillStyle='#e8dcc8';b.beginPath();b.arc(150+i*70,70,16,0,6.283);b.fill();b.strokeStyle='#3a2419';b.lineWidth=4;b.beginPath();b.moveTo(150+i*70,70);b.lineTo(150+i*70+Math.cos(i+p*3)*10,70+Math.sin(i+p*3)*10);b.stroke()}
  b.fillStyle='#ffd98a';b.font='800 24px Nunito';b.fillText(Math.round(p*16)+':00',470,80);
  Rx(140,130,400,220,22,'#2a1a12');
  b.save();b.beginPath();b.roundRect?b.roundRect(150,140,380,200,16):b.rect(150,140,380,200);b.clip();
  const glow=R.run?.75+.15*Math.sin(T*5):.25;const gg=b.createRadialGradient(340,240,10,340,240,260);gg.addColorStop(0,`rgba(255,170,80,${glow})`);gg.addColorStop(1,`rgba(120,40,10,${glow*.6})`);b.fillStyle=gg;b.fillRect(150,140,380,200);
  b.strokeStyle=R.run?`rgba(255,${110+Math.sin(T*8)*30|0},50,.95)`:'#5a3a28';b.lineWidth=6;for(const y of [156,326]){b.beginPath();for(let x=160;x<=520;x+=20)b.lineTo(x,y+((x/20)%2?6:-6));b.stroke()}
  b.fillStyle='#8b8077';b.fillRect(165,296,350,8);
  if(R.run)for(let i=0;i<5;i++)drawTreat(b,it.shape,196+i*72,296,66,bakeColor(p),clamp(p/.55,0,1));
  b.restore();
  b.fillStyle='rgba(255,255,255,.12)';b.beginPath();b.moveTo(180,140);b.lineTo(260,140);b.lineTo(190,340);b.lineTo(150,340);b.fill();
  Rx(170,106,340,14,7,'#bdb3a8');
  if(R.run&&!reduce){b.strokeStyle='rgba(255,255,255,.35)';b.lineWidth=4;for(let i=0;i<3;i++){const ph=(T*.6+i/3)%1;b.globalAlpha=Math.sin(ph*Math.PI)*.6;b.beginPath();const x=220+i*120;b.moveTo(x,36-ph*30);b.quadraticCurveTo(x+14,24-ph*30,x,10-ph*30);b.stroke()}b.globalAlpha=1}
  // cooling rack
  Rx(640,h*.86-16,280,12,6,'#9c9288');for(let x=650;x<910;x+=26){b.fillStyle='#9c9288';b.fillRect(x,h*.86-8,4,8)}
  if(!R.run){for(let i=0;i<3;i++)drawTreat(b,it.shape,690+i*90,h*.86-16,80,bakeColor(p),1);b.strokeStyle='rgba(255,255,255,.6)';b.lineWidth=4;for(let i=0;i<3;i++){const ph=(T*.5+i/3)%1;b.globalAlpha=Math.sin(ph*Math.PI)*.7;b.beginPath();const x=690+i*90;b.moveTo(x,h*.6-ph*50);b.quadraticCurveTo(x+12,h*.55-ph*50,x,h*.5-ph*50);b.stroke()}b.globalAlpha=1}
  else{b.fillStyle='#7a5a46';b.font='800 22px Nunito';b.fillText('Cooling rack',700,h*.86-40)}
 }

 /* ---------- shop ---------- */
 let shopTab='grow';
 function openShop(tab){
  if(tab)shopTab=tab;const tabs=[['grow','Grow'],['equip','Equipment'],['menu','Menu'],['decor','Decor']];
  const it=(title,desc,price,can,act,extra='',owned=false,lock='')=>`<div class="hc-item ${owned?'own':''}"><div><b>${title}</b><small>${desc}</small>${extra}</div>${owned?'<span class="hc-tag">Owned</span>':lock?`<span class="hc-sub" style="font-size:13px;text-align:right;max-width:8em">${lock}</span>`:`<button class="hc-btn" data-act="${act}" ${can?'':'disabled'}>${money(price)}</button>`}</div>`;
  let html='';
  const it2=(m,id,lock)=>it(`${esc(m.n)}${m.seasonal?'<span class="hc-tag g">Seasonal</span>':''}`,m.d+(m.p?` Sells for about ${money(m.p*STAGES[S.stage].mult)}.`:''),m.cost,S.coins>=m.cost,'item:'+id,'',!!S.items[id],lock);
  if(shopTab==='grow'){
   html+=`<div class="hc-big"><div><b>${money(shopValue())}</b>Shop worth</div><div><b>${S.drinks.toLocaleString('en-US')}</b>Drinks served</div><div><b>${coz()}</b>Coziness</div></div>`;
   if(S.stage<2){const n=STAGES[S.stage+1];html+=it(`Expand to a ${n.n.toLowerCase()}`,S.stage===0?'Move indoors: a counter, tables, a big window and room for decor. More customers, higher prices.':'Knock through next door: a big drum roaster, more seats and two more spots in line.',n.cost,S.coins>=n.cost,'stage')}
   else html+=`<p class="hc-sub">You've built the full roastery. Keep collecting beans and decorating.</p>`;
   STAFF.forEach((s,i)=>{html+=it(`<canvas class="hc-sp" width="104" height="104" data-staff="${i}"></canvas>Hire ${s.n}${s.role?`<span class="hc-tag g">${s.role}</span>`:''}`,s.perk||`${s.n} serves customers on their own, even while you're away.`,s.cost,S.coins>=s.cost&&S.staff===i,'staff:'+i,'',S.staff>i,S.stage<s.stage?`Needs the ${STAGES[s.stage].n.toLowerCase()}`:S.staff<i?`Hire ${STAFF[i-1].n} first`:'')});
  }else if(shopTab==='equip'){
   EQUIP.forEach(e=>{const lv=S.eq[e.id];html+=it(e.n,e.d,e.costs[lv]||0,lv<3&&S.coins>=e.costs[lv],'eq:'+e.id,`<div class="lv">${[1,2,3].map(i=>`<i class="${i<=lv?'f':''}"></i>`).join('')}</div>`,lv>=3)});
  }else if(shopTab==='menu'){
   html+='<h3 style="margin:2px 0 2px">Drinks</h3>';
   Object.entries(DRINKS).forEach(([id,d])=>{html+=it(`${esc(d.n)}${d.seasonal?'<span class="hc-tag g">Seasonal</span>':''}`,(d.d||'A classic.')+` Sells for about ${money(d.p*STAGES[S.stage].mult)}.`,d.cost,S.coins>=d.cost,'menu:'+id,'',!!S.menu[id],d.stage>S.stage?`Needs the ${STAGES[d.stage].n.toLowerCase()}`:'')});
   const lockOf=m=>m.stage>S.stage?`Needs the ${STAGES[m.stage].n.toLowerCase()}`:m.needs&&!S.items[m.needs]?`Get the ${ITEMS[m.needs].n.toLowerCase()} first`:'';
   html+='<h3 style="margin:12px 0 2px">Fridge</h3>';
   for(const id of ['fridge','sparkling','lemonade','icedtea']){const m=ITEMS[id];html+=it2(m,id,lockOf(m))}
   html+='<h3 style="margin:12px 0 2px">Bakery</h3>';
   for(const id of ['oven','muffin','cookie','scone','bakery','roll','treat']){const m=ITEMS[id];if(id==='muffin'&&!S.items.oven)continue;html+=it2(m,id,lockOf(m))}
  }else{
   DECOR.forEach(d=>{html+=it(d.n,d.d+` +${d.coz} coziness.`,d.cost,S.coins>=d.cost,'decor:'+d.id,'',!!S.decor[d.id],d.stage>S.stage?`Needs the ${STAGES[d.stage].n.toLowerCase()}`:'')});
   Object.entries(GIFTS).forEach(([id,gf])=>{if(S.gifts[id])html+=it(gf.n,`A gift from a regular. +${gf.coz} coziness.`,0,false,'',``,true)});
   html+=`<p class="hc-sub" style="margin-top:8px;font-size:13.5px">Coziness brings more customers and bigger tips.</p>`;
  }
  openSheet('shop',`<h2>Upgrades</h2><p class="hc-sub">You have ${money(S.coins)}.</p><div class="hc-tabs" role="tablist">${tabs.map(([id,n])=>`<button data-act="tab:${id}" class="${id===shopTab?'on':''}" role="tab" aria-selected="${id===shopTab}">${n}</button>`).join('')}</div><div class="hc-list">${html}</div>`);
 }
 function buy(what){
  const [kind,id]=what.split(':');let cost=0,msg='';
  if(kind==='stage'){const n=STAGES[S.stage+1];cost=n.cost;if(S.coins<cost)return;S.coins-=cost;S.spent+=cost;S.stage++;L=LAYOUT[S.stage];for(const s of L.seats)s.used=false;custs=[];spawnT=1.5;layout();
   closeSheet();SFX.yay();burst(W/2,H*.45,70,['#f2b154','#c8643b','#7f9a7a','#fff7ec','#e3b6c2']);
   openSheet('grown',`<h2>${S.stage===1?'Welcome to your café!':'Your roastery is open!'}</h2><p>${S.stage===1?'You moved indoors. There is a big window, a real counter and tables for people to linger. And look who wandered in: Hiccup, a warm, snuggly orange cat. Tap Hiccup for a purr. Decor, new drinks and a bakery oven are now in Upgrades, and you can hire your first barista.':'Two floors now! The café is downstairs with more seats, and the roasting loft is upstairs with a big drum roaster. Tap Roasting loft to go up. You can also buy a full bakery in Upgrades.'}</p><button class="hc-btn" data-act="close">Let's go</button>`);
   save(true);report();hud();return}
  if(kind==='eq'){const e=EQUIP.find(x=>x.id===id),lv=S.eq[id];cost=e.costs[lv];if(lv>=3||S.coins<cost)return;S.eq[id]++;msg=`${e.n} upgraded to level ${S.eq[id]}.`}
  if(kind==='menu'){const d=DRINKS[id];cost=d.cost;if(S.menu[id]||S.coins<cost||d.stage>S.stage)return;S.menu[id]=1;msg=`${d.n} is on the menu.`}
  if(kind==='decor'){const d=DECOR.find(x=>x.id===id);cost=d.cost;if(S.decor[id]||S.coins<cost||d.stage>S.stage)return;S.decor[id]=1;msg=`${d.n} added. So cozy.`}
  if(kind==='item'){const it=ITEMS[id];cost=it.cost;if(S.items[id]||S.coins<cost||it.stage>S.stage||(it.needs&&!S.items[it.needs]))return;S.items[id]=1;if(id==='oven')S.items.muffin=1;
   msg=id==='fridge'?'Mini fridge installed. Add bottled drinks on the Menu tab.':id==='oven'?'Oven installed! Tap Bake to make your first muffins.':id==='bakery'?'Your full bakery is open! Batches are doubled.':it.kind==='bottle'?`${it.n} is in the fridge.`:`New recipe: ${it.n}. Bake them with the Bake button.`;
   if(it.kind==='unlock'){burst(W/2,H*.45,50,['#f2b154','#c8643b','#7f9a7a','#fff7ec','#e3b6c2']);SFX.yay()}}
  if(kind==='staff'){const s=STAFF[+id];cost=s.cost;if(S.staff!==+id||S.coins<cost||S.stage<s.stage)return;S.staff++;msg=`${s.n} joined the team.`}
  S.coins-=cost;S.spent+=cost;SFX.coin();toast(msg);save(true);report();openShop();hud();
 }

 /* ---------- beans + regulars + settings ---------- */
 function openBeans(){
  const n=Object.keys(S.found).length,pf=Object.keys(S.perfect).length;
  openSheet('beans',`<h2>Bean collection</h2><p class="hc-sub">${n} of ${ORIGINS.length} found · ${pf} perfected. Buy new beans at the market when you roast.</p>
  <div class="hc-beans">${ORIGINS.map(o=>S.found[o.id]?`<div class="hc-bean">${beanSvg(o.col)}<b>${esc(o.n)}</b>${esc(o.r)} ${o.rare?'<span class="hc-tag r">Rare</span>':''}<div style="font-weight:800;font-size:12.5px;color:${S.perfect[o.id]?'#c8643b':'#7a5a46'}">${S.perfect[o.id]?'★ Perfect roast':'Best '+roastWord(o.spot)}</div><div class="chips">${o.notes.map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`:`<div class="hc-bean lock"><div><b>?</b>${o.rare?'Rare. Watch the market.':o.stage>S.stage?`Unlocks at the ${STAGES[o.stage].n.toLowerCase()}`:'At the market some days'}</div></div>`).join('')}</div>`);
 }
 function openRegs(){
  openSheet('regs',`<h2>Regulars</h2><p class="hc-sub">Serve them well and they'll open up. Five hearts brings a gift.</p><div class="hc-list">${REGULARS.map(R=>{const r=S.reg[R.id];const lines=r?R.lines.filter((l,i)=>r.h>=[1,3,5][i]):[];
   return `<div class="hc-reg"><canvas width="120" height="120" data-reg="${R.id}"></canvas><div>${r?`<b>${esc(R.n)}</b> <span class="h">${'♥'.repeat(r.h)}${'♡'.repeat(5-r.h)}</span><p>Usually orders: ${esc(DRINKS[R.fav].n)}${S.menu[R.fav]?'':' (not on your menu yet)'}</p>${lines.length?`<p>"${esc(lines[lines.length-1])}"</p>`:''}`:`<b>Someone new</b><p>${S.menu[R.fav]?'Will stop by one of these days.':`Might come by if you add ${esc(DRINKS[R.fav].n.toLowerCase())} to the menu.`}</p>`}</div></div>`}).join('')}</div>`);
  bodyEl.querySelectorAll('canvas[data-reg]').forEach(c=>{const R=RBY[c.dataset.reg];if(S.reg[R.id])portrait(c,R.look);else portrait(c,{skin:'#d9c3a3',hair:'#bfa58a',shirt:'#d9c3a3',style:0})});
 }
 function openSettings(){
  openSheet('settings',`<h2>Settings</h2>
  <label class="hc-sub" for="hc-rn">Shop name</label><input class="hc-input" id="hc-rn" maxlength="24" value="${esc(S.name)}" autocomplete="off">
  <div class="hc-set"><span>Music</span><button class="hc-tog ${S.music?'on':''}" data-act="t:music">${S.music?'On':'Off'}</button></div>
  <div class="hc-set"><span>Sound effects</span><button class="hc-tog ${S.sound?'on':''}" data-act="t:sound">${S.sound?'On':'Off'}</button></div>
  <div class="hc-set"><span>Light<br><small class="hc-sub" style="font-size:13px">Always golden hour, or follow your clock</small></span><button class="hc-tog ${S.golden?'on':''}" data-act="t:golden">${S.golden?'Golden hour':'Real time'}</button></div>
  <div class="hc-big" style="margin-top:14px"><div><b>${S.bestStreak}</b>Best roast streak</div><div><b>${money(S.tipsTotal)}</b>Tips earned</div><div><b>${S.art}</b>Perfect pours</div></div>
  <div class="hc-row2"><button class="hc-btn alt" data-act="reset">Start over</button></div>`,()=>{const v=(bodyEl.querySelector('#hc-rn')||{}).value;if(v!=null){S.name=v.trim().slice(0,24)||'Heights Coffee';save()}});
  const inp=bodyEl.querySelector('#hc-rn');inp.addEventListener('input',()=>{S.name=inp.value.trim().slice(0,24)||'Heights Coffee';hud();save()});
 }

 /* ---------- rush ---------- */
 function startRush(){S.lastRush=dayStr();rush={total:8,left:8,done:0,earned:0};spawnT=.3;save();toast('Morning rush! Tips are doubled.');SFX.yay();hud()}
 function rushServed(amt){rush.done++;rush.earned+=amt;if(rush.done>=rush.total){const r=rush;rush=null;setTimeout(()=>{if(sheetKind)toast(`Morning rush done! You earned ${money(r.earned)}.`);else{openSheet('rushdone',`<h2>Morning rush done</h2><p>You served ${r.total} people and earned <b>${money(r.earned)}</b>. See you tomorrow morning.</p><div class="hc-big"><div><b>${money(shopValue())}</b>Shop worth</div><div><b>${S.drinks}</b>Drinks served</div><div><b>${streakNow()}</b>Roast streak</div></div><button class="hc-btn" data-act="close">Back to work</button>`)}SFX.yay();report()},700)}hud()}

 /* ---------- events ---------- */
 root.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;audioInit();
  if(a==='close')closeSheet();
  else if(a==='serve'){const f=front();if(f)openBrew(f)}
  else if(a==='handover')handOver();
  else if(a==='roast'){closeSheet();openRoast()}
  else if(a==='roastgo')startRoast(b.dataset.id);
  else if(a==='shop')openShop();
  else if(a.startsWith('tab:'))openShop(a.slice(4));
  else if(a==='bake'){closeSheet();openBake()}
  else if(a==='bakego')startBake(b.dataset.id);
  else if(a==='floor'){floor=floor?0:1;ftrans=.35;SFX.click();hud()}
  else if(a==='stage'||a.startsWith('item:')||a.startsWith('eq:')||a.startsWith('menu:')||a.startsWith('decor:')||a.startsWith('staff:'))buy(a);
  else if(a==='beans')openBeans();
  else if(a==='regs')openRegs();
  else if(a==='settings')openSettings();
  else if(a==='music'){S.music=S.music?0:1;setMusic(!!S.music);save();hud()}
  else if(a==='rush'){if(!rush&&S.lastRush!==dayStr())startRush()}
  else if(a.startsWith('t:')){const key=a.slice(2);S[key]=S[key]?0:1;if(key==='music')setMusic(!!S.music);if(key==='sound'&&A.sfx)A.sfx.gain.value=S.sound?1:0;save();openSettings();hud()}
  else if(a==='reset'){if(b.dataset.sure){try{localStorage.removeItem(SAVE)}catch(e){}S=fresh();L=LAYOUT[0];custs=[];rush=null;layout();sheetKind=null;sheetEl.hidden=true;welcome();hud()}else{b.dataset.sure=1;b.textContent='Tap again to erase everything';b.style.background='#8c3b3b';b.style.color='#fff'}}
  else if(a==='open'){const v=bodyEl.querySelector('#hc-name').value.trim().slice(0,24);S.name=v||'Heights Coffee';S.intro=1;sheetKind=null;sheetEl.hidden=true;spawnT=1;save(true);hud();audioInit();toast('Your first customer is on the way.')}
 });
 sheetEl.addEventListener('click',e=>{if(e.target===sheetEl&&sheetKind!=='brew'&&sheetKind!=='roasting'&&sheetKind!=='welcome')closeSheet()});
 root.addEventListener('contextmenu',e=>{if(!e.target.closest('input'))e.preventDefault()});
 root.addEventListener('selectstart',e=>{if(!e.target.closest('input'))e.preventDefault()});
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetKind&&sheetKind!=='welcome')closeSheet()});
 cv.addEventListener('click',e=>{audioInit();if(sheetKind)return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(loft()&&roasterHit&&x>=roasterHit[0]&&x<=roasterHit[0]+roasterHit[2]&&y>=roasterHit[1]&&y<=roasterHit[1]+roasterHit[3]){openRoast();return}
  if(catHit&&S.stage>=1&&!loft()&&x>=catHit[0]&&x<=catHit[0]+catHit[2]&&y>=catHit[1]&&y<=catHit[1]+catHit[3]){if(petT<=0){petT=2.6;SFX.purr();hearts(x,y-10)}return}
  const f=front();
  if(f&&!loft()&&f.hit&&x>=f.hit[0]&&x<=f.hit[0]+f.hit[2]&&y>=f.hit[1]&&y<=f.hit[1]+f.hit[3]+k*1.4)openBrew(f)});
 const vis=()=>{if(document.hidden){save(true);report();if(A.ctx)A.ctx.suspend().catch(()=>{})}else{last=performance.now();if(A.ctx&&S.intro)A.ctx.resume().catch(()=>{})}};
 document.addEventListener('visibilitychange',vis);
 window.addEventListener('pagehide',()=>save(true));
 const hudTimer=setInterval(()=>{hud();save()},4000);

 /* ---------- boot ---------- */
 layout();hud();
 if(!S.intro)welcome();
 else if(away){openSheet('away',`<h2>Welcome back</h2><p>While you were away${S.staff?`, ${STAFF.slice(0,Math.min(S.staff,SERVERS)).map(s=>s.n).join(', ').replace(/, ([^,]*)$/,' and $1')} served <b>${away.staffDrinks}</b> drinks and`:''} the tip jar filled up.</p><div class="pay" style="font:800 40px 'Baloo 2',sans-serif;color:#c8643b;text-align:center">+${money(away.earned)}</div><p class="hc-sub" style="text-align:center">${S.staff?'':'Hire a barista in the café to earn more while you are away.'}</p><button class="hc-btn" data-act="close" style="width:100%">Open the shop</button>`)}
 save(true);report();
 requestAnimationFrame(frame);
 return {stop(){alive=false;ro.disconnect();clearInterval(hudTimer);document.removeEventListener('visibilitychange',vis);if(mus.on)setMusic(false);save(true)}};
}};
})();
