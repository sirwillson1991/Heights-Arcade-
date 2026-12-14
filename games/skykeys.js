/* Heights Arcade: Sky Keys. A rhythm piano game on a 13-key piano (one octave, C to C, with every black key).
   Notes glide down sky lanes out of the setting sun; tap each key as its note reaches the ring and you play the song.
   Three modes, each its own leaderboard: keyseasy, keysmed, keyschaos. Each run is a 3-song set with a backing beat.
   Song 1 of every set is a public-domain hymn tune (Beethoven 1824, "New Britain" 1830s, "Antioch" 1839), arranged here.
   Songs 2 and 3 are upbeat originals written for this game. */
(function(){
window.HA_GAMES=window.HA_GAMES||{};

/* ---------- small helpers ---------- */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,f)=>{f=Math.max(0,Math.min(1,f));const A=hex(a),B=hex(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*f).toString(16).padStart(2,'0')).join('')};
const rgba=(h,a)=>{const [r,g,b]=hex(h);return `rgba(${r},${g},${b},${a})`};
const hash=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const rr=(c,x,y,w,h,r)=>{r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
const circ=(c,x,y,r,col)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,7);c.fillStyle=col;c.fill()};
const ell=(c,x,y,rx,ry,col,rot=0)=>{c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,7);c.fillStyle=col;c.fill()};
const poly=(c,pts,col)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=col;c.fill()};
const FONT='"Baloo 2",Nunito,system-ui,sans-serif';

/* ---------- piano + lane geometry ---------- */
const WI=[0,-1,1,-1,2,3,-1,4,-1,5,-1,6,7];      // white-key index, -1 for black keys
const BL={1:0,3:1,6:3,8:4,10:5};                 // black key: white key on its left
const WP=[0,2,4,5,7,9,11,12],BP=[1,3,6,8,10];
const isB=p=>WI[p]<0;
const LET=['A','W','S','E','D','F','T','G','Y','H','U','J','K'];
const KM={a:0,w:1,s:2,e:3,d:4,f:5,t:6,g:7,y:8,h:9,u:10,j:11,k:12};
function geo(W,H){const kbH=H*.25,kbTop=H-kbH,x0=W*.035,x1=W-W*.035,ww=(x1-x0)/8;return{W,H,kbH,kbTop,x0,x1,ww,hitY:kbTop-H*.06,hz:H*.3,vx:W/2}}
const lx=(g,p)=>isB(p)?g.x0+(BL[p]+1)*g.ww:g.x0+(WI[p]+.5)*g.ww;
const KP=5,BOFF=.09;   // perspective strength; black-key rings sit one row further back, like on a real piano
function projX(g,x,d){d=Math.max(d,-.1);const s=1/(1+KP*d);return{x:g.vx+(x-g.vx)*s,y:g.hz+(g.hitY-g.hz)*s,s}}
const proj=(g,p,d)=>projX(g,lx(g,p),d+(isB(p)?BOFF:0));
const nr=(g,p)=>g.ww*(isB(p)?.2:.27);

/* ---------- golden hour look ---------- */
const L={floor:'rgba(255,244,228,.78)',lane:'rgba(150,100,140,.28)',laneB:'rgba(139,108,240,.45)',ring:'#ffffff',white:'#fff8ec',whiteSh:'#e8cdb8',black:'#4a3560',blackSh:'#2a1a3a',base:'#3b2750',hitW:'#ff7a59',hitB:'#8b6cf0',label:'#b89aa8'};
function paintBg(c,W,H,g){
 let gr=c.createLinearGradient(0,0,0,g.hz);gr.addColorStop(0,'#ff9f8f');gr.addColorStop(1,'#ffdca8');c.fillStyle=gr;c.fillRect(0,0,W,g.hz+1);
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;c.beginPath();c.moveTo(g.vx,g.hz);c.arc(g.vx,g.hz,W,a,a+.13);c.closePath();c.fillStyle='rgba(255,250,220,.07)';c.fill()}
 circ(c,g.vx,g.hz,H*.24,'rgba(255,240,190,.35)');circ(c,g.vx,g.hz,H*.17,'rgba(255,240,190,.5)');circ(c,g.vx,g.hz,H*.11,'#fff3c4');
 gr=c.createLinearGradient(0,g.hz,0,H);gr.addColorStop(0,'#ffd0b8');gr.addColorStop(1,'#f2b6d0');c.fillStyle=gr;c.fillRect(0,g.hz,W,H-g.hz);
 const isle=(x,y,s,col,sh)=>{ell(c,x,y,s,s*.22,col);poly(c,[[x-s,y],[x+s,y],[x+s*.2,y+s*.9],[x-s*.3,y+s*.6]],sh);ell(c,x,y-s*.05,s*.95,s*.16,mix(col,'#ffffff',.25))};
 isle(W*.12,g.hz*.62,W*.06,'#c9b6f0','#a993d6');isle(W*.88,g.hz*.48,W*.045,'#b9e0c8','#93bfa6');isle(W*.72,g.hz*.82,W*.025,'#ffc2b0','#e6a08c');
 const cloud=(x,y,s,col)=>{[[0,0,1],[.8,.1,.75],[-.8,.12,.7],[.35,-.35,.7],[-.35,-.3,.6]].forEach(([dx,dy,r])=>circ(c,x+dx*s,y+dy*s,r*s,col))};
 cloud(W*.27,g.hz*.4,H*.05,'rgba(255,250,245,.85)');cloud(W*.6,g.hz*.25,H*.035,'rgba(255,250,245,.7)');
 for(let i=0;i<22;i++)circ(c,i/21*W,g.hz+H*.025+hash(i)*H*.015,H*.03+hash(i+9)*H*.025,'rgba(255,236,230,.9)');
}
function orb(c,x,y,r,a,col){c.globalAlpha=a;circ(c,x,y,r*1.7,rgba(col,.22));ell(c,x,y+r*1.1,r*.9,r*.25,'rgba(60,30,60,.15)');circ(c,x,y,r,col);c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();circ(c,x+r*.35,y+r*.55,r*.9,mix(col,'#3b2750',.25));c.restore();circ(c,x-r*.32,y-r*.32,r*.3,'rgba(255,255,255,.85)');c.globalAlpha=1}
function drawKeys(c,g,press,labels){
 const {x0,ww,kbTop,kbH}=g,lip=ww*.14;
 rr(c,x0-ww*.1,kbTop-ww*.08,ww*8.2,kbH+ww*.3,ww*.16);c.fillStyle=L.base;c.fill();
 WP.forEach((p,i)=>{const on=press.has(p),x=x0+i*ww+ww*.04,y=kbTop+ww*.02,w=ww*.92,h=kbH-ww*.06;
  rr(c,x,y,w,h,ww*.12);c.fillStyle=L.whiteSh;c.fill();
  rr(c,x,y,w,h-(on?lip*.35:lip),ww*.12);c.fillStyle=on?mix(L.white,L.hitW,.55):L.white;c.fill();
  if(labels&&ww>30){c.fillStyle=on?'#ffffff':L.label;c.font=`800 ${Math.round(ww*.22)}px Nunito,sans-serif`;c.textAlign='center';c.textBaseline='alphabetic';c.fillText(LET[p],x+w/2,y+h-lip-ww*.12)}});
 BP.forEach(p=>{const on=press.has(p),w=ww*.56,x=lx(g,p)-w/2,y=kbTop+ww*.02,h=kbH*.58;
  rr(c,x,y,w,h,ww*.1);c.fillStyle=L.blackSh;c.fill();
  rr(c,x+w*.08,y,w*.84,h-(on?ww*.04:ww*.11),ww*.08);c.fillStyle=on?mix(L.black,L.hitB,.7):L.black;c.fill();
  c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x+w*.2,y+ww*.04,w*.6,ww*.05);
  if(labels&&ww>30){c.fillStyle='#ffcf40';c.font=`800 ${Math.round(ww*.18)}px Nunito,sans-serif`;c.textAlign='center';c.textBaseline='alphabetic';c.fillText(LET[p],x+w/2,y+h-ww*.2)}});
}
function lanePoly(g,p,d0,d1){const hw=isB(p)?g.ww*.24:g.ww*.44,x=lx(g,p);if(isB(p)){d0+=BOFF;d1+=BOFF}const a=projX(g,x-hw,d0),b=projX(g,x+hw,d0),e=projX(g,x+hw,d1),f=projX(g,x-hw,d1);return[[a.x,a.y],[b.x,b.y],[e.x,e.y],[f.x,f.y]]}
function drawPlay(c,g,notes,press,rings){
 const fa=projX(g,g.x0-g.ww*.1,1.6),fb=projX(g,g.x1+g.ww*.1,1.6),na=projX(g,g.x0-g.ww*.1,-.1),nb=projX(g,g.x1+g.ww*.1,-.1);
 const gr=c.createLinearGradient(0,fa.y,0,g.hitY);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.35,L.floor);gr.addColorStop(1,L.floor);
 c.beginPath();c.moveTo(fa.x,fa.y);c.lineTo(fb.x,fb.y);c.lineTo(nb.x,g.kbTop);c.lineTo(na.x,g.kbTop);c.closePath();c.fillStyle=gr;c.fill();
 c.lineWidth=1;
 for(let i=0;i<=8;i++){const x=g.x0+i*g.ww,a=projX(g,x,1.6),b=projX(g,x,0);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=L.lane;c.stroke()}
 c.setLineDash([3,5]);BP.forEach(p=>{const a=proj(g,p,1.6),b=proj(g,p,0);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=L.laneB;c.stroke()});c.setLineDash([]);
 press.forEach(p=>{const pts=lanePoly(g,p,0,1);const q=c.createLinearGradient(0,g.hitY,0,pts[2][1]);const col=isB(p)?L.hitB:L.hitW;q.addColorStop(0,rgba(col,.45));q.addColorStop(1,rgba(col,0));poly(c,pts,q)});
 for(let p=0;p<13;p++){const o=proj(g,p,0);c.beginPath();c.arc(o.x,o.y,nr(g,p)*o.s*1.05,0,7);c.lineWidth=Math.max(1.5,g.ww*.035);c.strokeStyle=rgba(L.ring,press.has(p)?1:.65);c.stroke()}
 notes.sort((a,b)=>b.d-a.d).forEach(n=>{const o=proj(g,n.p,n.d);const fade=Math.min(1,(1.15-n.d)/.3);const a=Math.max(0,Math.min(fade,n.d<0?1+n.d*8:1))*(n.dead?.35:1);if(a<=0)return;orb(c,o.x,o.y,nr(g,n.p)*o.s,a,n.dead?'#a898a8':isB(n.p)?L.hitB:L.hitW)});
 rings.forEach(r=>{const o=proj(g,r.p,0);c.beginPath();c.arc(o.x,o.y,nr(g,r.p)*o.s*(1+r.k*1.3),0,7);c.lineWidth=g.ww*.06*(1-r.k);c.strokeStyle=rgba(r.col,1-r.k);c.stroke()});
}

/* ---------- songs ---------- */
// melody tokens: NOTE:beats (NOTE = C Db D Eb E F Gb G Ab A Bb B H, H = high C; "A+B" = two keys at once; "-" = rest; "@120" = new tempo)
// chords: one token per bar, "C,G" splits the bar in half
const NI={C:0,Db:1,D:2,Eb:3,E:4,F:5,Gb:6,G:7,Ab:8,A:9,Bb:10,B:11,H:12};
const R=(s,n)=>Array(n).fill(s).join(' ');
const JA='E:1 E:1 F:1 G:1 G:1 F:1 E:1 D:1 C:1 C:1 D:1 E:1 E:1.5 D:.5 D:2',JA2='E:1 E:1 F:1 G:1 G:1 F:1 E:1 D:1 C:1 C:1 D:1 E:1 D:1.5 C:.5 C:2',JB='D:1 D:1 E:1 C:1 D:1 E:.5 F:.5 E:1 C:1 D:1 E:.5 F:.5 E:1 D:1 C:1 D:1 G:2';
const GOLD='E:1 G:1 A:1 G:1 E:1 D:1 C:2 D:1 E:1 G:1 E:1 D:2 -:2 E:1 G:1 A:1 H:1 A:1 G:1 E:2 D:1 E:1 G:1 A:1 G:3 -:1 A:1 A:1 G:1 E:1 G:2 E:2 A:1 A:1 H:1 A:1 G:2 D:2 E:1 G:1 A:1 G:1 E:1 D:1 C:1 E:1 D:1 E:1 D:1 G:1 C:3 -:1';
const WORLD='H:1 B:.5 A:.5 G:1.5 F:.5 E:1 D:1 C:2 G:.5 A:1.5 A:.5 B:1.5 B:.5 H:3.5 '+R('H:.5 H:.5 B:.5 A:.5 G:.5 G:.5 F:.5 E:.5',2)+' E:.5 E:.5 E:.5 E:.5 E:.5 F:.5 G:1 F:.5 E:.5 D:.5 D:.5 D:.5 E:.5 F:1 E:.5 D:.5 C:1 H:1.5 A:.5 G:1 F:.5 E:.5 F:1 E:1 D:2 C:2';
const GRACE='-:2 C:1 F:2 A:.5 F:.5 A:2 G:1 F:2 D:1 C:2 C:1 F:2 A:.5 F:.5 A:2 G:1 H:3 H:2 A:1 H:1.5 A:.5 F:1 C:2 D:1 F:1.5 D:.5 C:1 C:2 C:1 F:2 A:.5 F:.5 A:2 G:1 F:3';
const GRACE2='-:2 C:1 C+F:2 A:.5 F:.5 A:2 G:1 F:2 D:1 C:2 C:1 C+F:2 A:.5 F:.5 A:2 G:1 F+H:3 H:2 A:1 H:1.5 A:.5 F:1 C:2 D:1 F:1.5 D:.5 C:1 C:2 C:1 C+F:2 A:.5 F:.5 A:2 G:1 C+F:3';
const HOP='G:.5 B:.5 H:.5 B:.5 G:1 D:1 E:.5 G:.5 H:.5 G:.5 E:1 -:1 Gb:.5 A:.5 H:.5 A:.5 Gb:1 D:1 G:1 B:1 D+G:1 -:1 G:.5 B:.5 H:.5 B:.5 G:.5 A:.5 B:1 B:.5 A:.5 G:.5 E:.5 G:1 -:1 E:.5 Gb:.5 G:.5 A:.5 B:.5 A:.5 Gb:1 G:2 D+G:1 -:1 Eb:.5 G:.5 Bb:.5 G:.5 Eb:1 -:1 F:.5 A:.5 H:.5 A:.5 F:1 -:1 Eb:.5 G:.5 Bb:.5 H:.5 Bb:1 G:1 Gb:1 A:1 D+Gb:1 -:1 G:.5 B:.5 H:.5 B:.5 G:1 D:1 E:.5 G:.5 H:.5 G:.5 E:1 -:1 Gb:.5 A:.5 H:.5 A:.5 B:.5 A:.5 Gb:.5 E:.5 G:1 D+G:1 G+B:1 -:1';
const ROOF_V='A:1 A:1 G:1 E:1 F:1 F:1 E:1 C:1 E:1 E:1 D:1 C:1 D:2 -:2 A:1 A:1 G:1 E:1 F:1 A:1 G:1 F:1 E:1 D:1 C:1 D:1 E:2 -:1 G:1',ROOF_C='A:1 H:1 A:1 G:1 G:1 E:1 G:2 D:1 G:1 B:1 G:1 A:2 E:2 A:1 H:1 A:1 G:1 G:1 E:1 C:1 E:1 D:1 G:1 B:1 H:1 H:2 -:2';
const CH_V='E:.5 G:.5 B:.5 G:.5 E:.5 G:.5 B:1 E:.5 G:.5 H:.5 G:.5 E:.5 G:.5 H:1 D:.5 G:.5 B:.5 G:.5 D:.5 G:.5 B:1 D:.5 Gb:.5 A:.5 Gb:.5 D:1 -:1 E:.5 G:.5 B:.5 H:.5 B:.5 G:.5 E:1 E:.5 G:.5 H:.5 B:.5 A:.5 G:.5 E:1 D:.5 E:.5 G:.5 A:.5 B:1 A:1 Gb:1 A:1 D+Gb:1 -:1',CH_C='H:.75 B:.75 G:.5 E:1 G:1 B:.75 A:.75 G:.5 D:1 G:1 A:.75 Gb:.75 D:.5 A:.5 B:.5 H:1 B:1 G+B:1 E:1 -:1 H:.75 B:.75 G:.5 E:1 G:1 B:.75 A:.75 G:.5 D:1 G:1 Bb:.5 A:.5 Bb:.5 H:.5 D+Bb:1 F:1 Gb:.5 A:.5 H:.5 A:.5 D+Gb:2';
const WX=WORLD.replace('H:1 B:.5','E+H:1 B:.5').replace('C:2 G:.5','C+G:2 G:.5').replace('H:3.5','E+H:3.5').replace(/D:2 C:2$/,'D:2 C+E:2');
const CUP='C:.5 Db:.5 D:.5 Eb:.5 E:.5 F:.5 Gb:.5 G:.5 Ab:.5 A:.5 Bb:.5 B:.5 H:1 E+G:1',CDN='H:.5 B:.5 Bb:.5 A:.5 Ab:.5 G:.5 Gb:.5 F:.5 E:.5 Eb:.5 D:.5 Db:.5 C:1 E+G:1',WCH='C G,C F,G C C,G C C G C,F C,G G,C';
const LIGHTS='A:.75 A:.75 H:.5 A:.5 G:.5 E:1 F:.75 F:.75 A:.5 G:.5 F:.5 E:1 E:.5 G:.5 H:.5 G:.5 E+A:1 G:1 D:.5 G:.5 B:.5 G:.5 D+G:1 -:1 A:.75 A:.75 H:.5 B:.5 A:.5 Ab:.5 A:.5 F:.75 F:.75 A:.5 H:.5 A:.5 F:.5 A:.5 Ab:.5 B:.5 D:.5 B:.5 Ab:.5 B:.5 E:1 E+Ab:1 -:.5 E:.5 Ab:.5 B:.5 H:1 H:.5 A:.5 F:.5 A:.5 H:.5 A:.5 F+H:1 B:.5 G:.5 D:.5 G:.5 B:.5 G:.5 D+B:1 A:.5 E:.5 C:.5 E:.5 A:.5 E:.5 C+A:1 Ab:.5 E:.5 D:.5 E:.5 Ab:.5 B:.5 E+Ab:1 A:.75 A:.75 H:.5 A:.5 G:.5 E:1 F:.75 F:.75 A:.5 G:.5 F:.5 E:1 E:.5 G:.5 H:.5 E:.5 D:.5 G:.5 B:.5 D:.5 E+A:2 -:2';
const RS1='C:.5 Eb:.5 G:.5 H:.5 G:.5 Eb:.5 C+G:1 Ab:.5 H:.5 Ab:.5 Eb:.5 Ab:.5 H:.5 Eb+Ab:1 Bb:.5 D:.5 F:.5 Bb:.5 F:.5 D:.5 D+Bb:1 G:.5 B:.5 D:.5 G:.5 B:.5 D:.5 G+B:1 C:.5 Db:.5 D:.5 Eb:.5 E:.5 F:.5 Gb:.5 G:.5 Ab:.5 A:.5 Bb:.5 B:.5 H:1 -:1 H:.5 Bb:.5 Ab:.5 G:.5 Ab:.5 Bb:.5 Eb+H:1 B:.5 A:.5 G:.5 F:.5 Eb:.5 D:.5 G+B:1';
const RS2='C+Eb:.5 G:.5 C+Eb:.5 G:.5 H:.5 G:.5 Eb:.5 G:.5 Ab:.5 H:.5 Ab:.5 Eb:.5 Ab+H:1 Eb:.5 F:.5 Bb:.5 F:.5 D:.5 F:.5 Bb:.5 H:.5 Bb:.5 F:.5 B:.5 G:.5 D:.5 G:.5 B:.5 H:.5 D+B:1 H:.5 B:.5 Bb:.5 A:.5 Ab:.5 G:.5 Gb:.5 F:.5 E:.5 Eb:.5 D:.5 Db:.5 C:1 -:1 Ab+H:1 G+B:1 Ab+H:1 G+B:1 C+G:2 -:2';
const SONGS={
 joy:{title:'Joyful, Joyful',by:'Hymn tune by Beethoven',sig:4,bpm:92,style:'hymn',mel:[JA,JA2,JB,JA2].join(' '),ch:'C G C G C G C G,C G,C G,C G C,G C G C G,C'},
 golden:{title:'Golden Hour',by:'New for Sky Keys',sig:4,bpm:108,style:'alt',mel:GOLD+' '+GOLD,ch:R('C Am F G C Am F G F C F G C Am F,G C',2),en:'1111111022222220'+'3333333333333333'},
 roof:{title:'Rooftop Run',by:'New for Sky Keys',sig:4,bpm:112,style:'alt',mel:[ROOF_V,ROOF_C,ROOF_C].join(' '),ch:'Am F C G Am F C G F C G Am F C G C F C G Am F C G C',en:'11111110'+'33333333'+'33333333'},
 grace:{title:'Amazing Grace',by:'Hymn tune "New Britain"',sig:3,bpm:108,style:'hymn',mel:GRACE+' '+GRACE2,ch:R('F F F Bb F F C C F F Bb F F F C F',2)},
 chalk:{title:'Sidewalk Chalk',by:'New for Sky Keys',sig:4,bpm:124,style:'alt',mel:[CH_V,CH_C,CH_V,CH_C].join(' '),ch:R('Em C G D Em C G D C G D Em C G Bb D',2),en:'11111110'+'33333333'+'22222220'+'33333333'},
 hopper:{title:'Cloud Hopper',by:'New for Sky Keys',sig:4,bpm:126,style:'alt',mel:HOP+' '+HOP,ch:R('G C D G G Em C,D G Eb F Eb D G C D G',2),en:'1111111122222220'+'3333333333333333'},
 worldx:{title:'Joy to the World (Chaos remix)',by:'Hymn tune "Antioch"',sig:4,bpm:150,style:'alt',mel:['@150',WX,CUP,'@172',WX,CDN,'C+G:2 -:2'].join(' '),ch:[WCH,'C G',WCH,'G C','C'].join(' '),en:'22222222222'+'20'+'33333333333'+'33'+'3'},
 lights:{title:'Island Lights',by:'New for Sky Keys',sig:4,bpm:128,style:'alt',mel:LIGHTS+' '+LIGHTS,ch:R('Am F C G Am F E E F G Am E Am F C,G Am',2),en:'1111111033333333'+'2222222033333333'},
 rush:{title:'Sky Rush',by:'New for Sky Keys',sig:4,bpm:140,style:'alt',mel:['@140',RS1,RS2,'@160',RS1,RS2].join(' '),ch:R('Cm Ab Bb G Cm G Ab G Cm Ab Bb G Ab Cm Ab,G Cm',2),en:'2222222233333330'+'3333333333333333'}
};
const MODES={
 keyseasy:{name:'Easy',songs:['joy','golden','roof'],L:2.3,win:1.3},
 keysmed:{name:'Medium',songs:['grace','chalk','hopper'],L:1.75,win:1.1},
 keyschaos:{name:'Chaos',songs:['worldx','lights','rush'],L:1.3,win:1}
};
const ROOT={C:0,Db:1,D:2,Eb:3,E:4,F:5,Gb:6,G:7,Ab:8,A:9,Bb:10,B:11};
function parseSong(S){
 const notes=[],tempo=[[0,S.bpm]];let b=0;
 S.mel.trim().split(/\s+/).forEach(tok=>{if(tok[0]==='@'){tempo.push([b,parseFloat(tok.slice(1))]);return}const [n,d]=tok.split(':');if(n!=='-')n.split('+').forEach(x=>{if(x in NI)notes.push({b,p:NI[x]})});b+=parseFloat(d)});
 const chords=[];S.ch.trim().split(/\s+/).forEach((tok,i)=>{const parts=tok.split(',');parts.forEach((pc,j)=>{const m=/^([A-G]b?)(m?)/.exec(pc);if(m)chords.push({b:i*S.sig+j*S.sig/parts.length,len:S.sig/parts.length,r:ROOT[m[1]],minor:!!m[2]})})});
 const timeOf=x=>{let t=0;for(let i=0;i<tempo.length;i++){const s=tempo[i][0],e=i+1<tempo.length?tempo[i+1][0]:Infinity;if(x<=s)break;t+=(Math.min(x,e)-s)*60/tempo[i][1]}return t};
 return{notes,chords,beats:b,timeOf,bpmAt:x=>{let v=tempo[0][1];for(const [s,bp] of tempo)if(x>=s)v=bp;return v}};
}

/* ---------- audio ---------- */
let AC=null,OUT=null,NOISE=null,mutedCache=false,mutedAt=0;
function isMuted(){const n=performance.now();if(n-mutedAt>400){mutedAt=n;try{mutedCache=localStorage.getItem('ha-muted')==='1'}catch(e){mutedCache=false}}return mutedCache}
function audio(){
 if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();const comp=AC.createDynamicsCompressor();OUT=AC.createGain();OUT.gain.value=.7;OUT.connect(comp).connect(AC.destination);
  NOISE=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){AC=null}}
 if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});return AC}
function env(t,peak,att,dec){const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+att+dec);return g}
function piano(p,t){if(!AC||isMuted())return;t=t||AC.currentTime;const f=261.63*2**(p/12);const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.006);g.gain.exponentialRampToValueAtTime(.09,t+.3);g.gain.exponentialRampToValueAtTime(.0003,t+1.8);
 const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3400;
 const o=AC.createOscillator();o.type='triangle';o.frequency.value=f;const o2=AC.createOscillator();o2.type='sine';o2.frequency.value=f*2;const g2=AC.createGain();g2.gain.value=.35;const o3=AC.createOscillator();o3.type='sine';o3.frequency.value=f*3.01;const g3=AC.createGain();g3.gain.setValueAtTime(.12,t);g3.gain.exponentialRampToValueAtTime(.001,t+.25);
 o.connect(g);o2.connect(g2).connect(g);o3.connect(g3).connect(g);g.connect(lp).connect(OUT);[o,o2,o3].forEach(x=>{x.start(t);x.stop(t+1.9)})}
function noiseHit(t,dur,vol,type,freq){const s=AC.createBufferSource();s.buffer=NOISE;const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;const g=env(t,vol,.002,dur);s.connect(f).connect(g).connect(OUT);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
const DRUM={
 kick:(t,v=1)=>{const o=AC.createOscillator();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.14);const g=env(t,.55*v,.003,.22);o.connect(g).connect(OUT);o.start(t);o.stop(t+.3)},
 snare:(t,v=1)=>{noiseHit(t,.14,.22*v,'bandpass',1900);const o=AC.createOscillator();o.type='triangle';o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(140,t+.08);const g=env(t,.12*v,.002,.08);o.connect(g).connect(OUT);o.start(t);o.stop(t+.12)},
 hat:(t,v=1)=>noiseHit(t,.035,.07*v,'highpass',7500),
 shake:(t,v=1)=>noiseHit(t,.06,.05*v,'highpass',5200),
 clap:(t,v=1)=>{[0,.012,.024].forEach(d=>noiseHit(t+d,.05,.14*v,'bandpass',1300))},
 stick:t=>{const o=AC.createOscillator();o.type='square';o.frequency.value=1600;const g=env(t,.06,.001,.03);o.connect(g).connect(OUT);o.start(t);o.stop(t+.05)}
};
function bass(t,semi,dur,v=1){const f=65.41*2**(((semi%12)+12)%12/12);const o=AC.createOscillator();o.type='triangle';o.frequency.value=f;const o2=AC.createOscillator();o2.type='sine';o2.frequency.value=f*2;const g2=AC.createGain();g2.gain.value=.3;const g=env(t,.26*v,.01,Math.max(.15,dur));o.connect(g);o2.connect(g2).connect(g);g.connect(OUT);o.start(t);o2.start(t);o.stop(t+dur+.4);o2.stop(t+dur+.4)}
function pad(t,ch,dur,choir){const iv=ch.minor?[0,3,7]:[0,4,7];const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=choir?1400:1100;const g=AC.createGain();const v=choir?.06:.035;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.25,dur*.3));g.gain.setValueAtTime(v,t+Math.max(.05,dur-.15));g.gain.linearRampToValueAtTime(0,t+dur+.1);lp.connect(g).connect(OUT);
 iv.forEach((s,i)=>{const semi=(ch.r+s)%12;const f=130.81*2**((semi<5?semi+12:semi)/12);[0,1].forEach(k=>{const o=AC.createOscillator();o.type=choir?'sawtooth':'triangle';o.frequency.value=f*(k?1.004:.996);if(choir){const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=5;lg.gain.value=f*.006;lfo.connect(lg).connect(o.frequency);lfo.start(t);lfo.stop(t+dur+.2)}o.connect(lp);o.start(t);o.stop(t+dur+.2)})})}
function uke(t,ch,v=1){const iv=ch.minor?[0,3,7,12]:[0,4,7,12];const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;lp.connect(OUT);
 iv.forEach((s,i)=>{const semi=(ch.r+s);const f=261.63*2**(((semi%12)+(s===12?12:0))/12);const at=t+i*.012;const o=AC.createOscillator();o.type='triangle';o.frequency.value=f;const o2=AC.createOscillator();o2.type='square';o2.frequency.value=f*2;const g2=AC.createGain();g2.gain.value=.08;const g=env(at,.05*v,.002,.22);o.connect(g);o2.connect(g2).connect(g);g.connect(lp);o.start(at);o2.start(at);o.stop(at+.3);o2.stop(at+.3)})}
function sbass(t,semi,v=1){const f=65.41*2**((((semi%12)+12)%12)/12);const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(220,t+.15);const g=env(t,.2*v,.004,.17);o.connect(lp).connect(g).connect(OUT);o.start(t);o.stop(t+.25)}
function chime(t,semis){semis.forEach((s,i)=>{const o=AC.createOscillator();o.type='sine';o.frequency.value=523.25*2**(s/12);const g=env(t+i*.07,.12,.005,.5);o.connect(g).connect(OUT);o.start(t+i*.07);o.stop(t+i*.07+.6)})}
function thud(){if(!AC||isMuted())return;const t=AC.currentTime;const o=AC.createOscillator();o.type='sine';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(70,t+.12);const g=env(t,.08,.003,.12);o.connect(g).connect(OUT);o.start(t);o.stop(t+.16)}

/* ---------- build a run: 3 songs back to back with count-ins ---------- */
function buildRun(M){
 const notes=[],events=[],songs=[];let T=1.2;
 M.songs.forEach((key,si)=>{
  const S=SONGS[key],P=parseSong(S),beat=60/S.bpm,s0=T+S.sig*beat;
  for(let i=0;i<S.sig;i++)events.push({t:T+i*beat,k:'stick'});
  P.notes.forEach(n=>notes.push({t:s0+P.timeOf(n.b),p:n.p,j:null,song:si}));
  const bars=Math.ceil(P.beats/S.sig);
  const chordAt=b=>P.chords.find(c=>b>=c.b-1e-6&&b<c.b+c.len-1e-6)||P.chords[P.chords.length-1];
  for(let bar=0;bar<bars;bar++){const b0=bar*S.sig;
   if(S.style==='alt'){const e=+((S.en||'')[bar]||3),bt=x=>s0+P.timeOf(b0+x);
    if(e===0){for(let i=0;i<6;i++)events.push({t:bt(i*.5),k:'snare',v:.2+i*.1});for(const x of [3,3.25,3.5,3.75])events.push({t:bt(x),k:'snare',v:.9});continue}
    for(const x of e===1?[0,2.5]:e===2?[0,1.5,2.5]:(bar%2?[0,1,2,3,3.5]:[0,1,2,3]))events.push({t:bt(x),k:'kick',v:e===3?1:.8});
    for(const x of [1,3]){if(e===1)events.push({t:bt(x),k:'clap',v:.6});else{events.push({t:bt(x),k:'snare',v:e===3?1:.7});if(e===3)events.push({t:bt(x),k:'clap',v:.8})}}
    if(e===2)for(let x=0;x<4;x+=.5)events.push({t:bt(x),k:'hat',v:x%1?1:.6});
    if(e===3)for(let x=0;x<4;x+=.5)events.push({t:bt(x),k:'hat',v:x%1?1.5:.5});
    for(const x of [0,1,1.5,2.5,3,3.5])events.push({t:bt(x),k:'uke',ch:chordAt(b0+x),v:x%1?.7:1});
    if(e===1)for(const x of [0,2])events.push({t:bt(x),k:'bass',r:chordAt(b0+x).r,d:.5,v:.8});
    else for(let x=0;x<4;x+=.5){const ch=chordAt(b0+x);events.push({t:bt(x),k:'sbass',r:ch.r+(e===3&&x%1?12:0),v:x%1?.75:1})}
    if(e>=2)P.chords.filter(c=>c.b>=b0-1e-6&&c.b<b0+S.sig-1e-6).forEach(c=>events.push({t:s0+P.timeOf(c.b),k:'pad',ch:c,d:P.timeOf(c.b+c.len)-P.timeOf(c.b)}));
    continue}
   const step=(S.style==='rush'?.5:.5);
   for(let x=0;x<S.sig;x+=step){const tb=s0+P.timeOf(b0+x),on=x%1===0;
    if(S.style==='hymn'){if(x===0)events.push({t:tb,k:'kick',v:.7});else if(S.sig===4&&x===2)events.push({t:tb,k:'kick',v:.45});events.push({t:tb,k:'shake',v:on?1:.6})}
    else if(S.style==='pop'){if(x===0||x===2||x===2.5&&bar%2)events.push({t:tb,k:'kick',v:.85});if(x===1||x===3)events.push({t:tb,k:'snare',v:.8});events.push({t:tb,k:'hat',v:on?.8:1})}
    else{if(on)events.push({t:tb,k:'kick',v:.9});if(x===1||x===3)events.push({t:tb,k:'snare'});if(!on)events.push({t:tb,k:'hat',v:1.3});else events.push({t:tb,k:'hat',v:.6})}}}
  if(S.style!=='alt')P.chords.forEach(ch=>{const t0=s0+P.timeOf(ch.b),t1=s0+P.timeOf(ch.b+ch.len);events.push({t:t0,k:'pad',ch,d:t1-t0});
   if(S.style==='hymn')events.push({t:t0,k:'bass',r:ch.r,d:t1-t0});
   else if(S.style==='pop'){for(let x=0;x<ch.len;x+=1){const tb=s0+P.timeOf(ch.b+x);events.push({t:tb,k:'bass',r:x%2?ch.r+7:ch.r,d:60/S.bpm*.8})}}
   else{for(let x=0;x<ch.len;x+=.5){const tb=s0+P.timeOf(ch.b+x);events.push({t:tb,k:'bass',r:ch.r,d:.14,v:x%1?.7:1})}}});
  const end=s0+P.timeOf(P.beats);
  songs.push({key,title:S.title,by:S.by,t0:T,s0,end});
  T=end+2.6;
 });
 notes.sort((a,b)=>a.t-b.t);events.sort((a,b)=>a.t-b.t);
 return{notes,events,songs,end:songs[songs.length-1].end};
}

/* ---------- the game ---------- */
function start(box,api,id){
 const M=MODES[id];
 const cv=document.createElement('canvas');cv.tabIndex=0;cv.setAttribute('aria-label','Sky Keys: tap each piano key when its note reaches the ring');
 cv.style.cssText='display:block;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;outline:none';
 box.appendChild(cv);const c=cv.getContext('2d');
 let W=1,H=1,dpr=1,bg=null,g=null;
 let midiBtn=null;
 const fine=matchMedia('(pointer: fine)').matches;
 let labels=fine;
 if(fine&&navigator.requestMIDIAccess){midiBtn=document.createElement('button');midiBtn.textContent='Use a USB piano';
  midiBtn.style.cssText='position:absolute;right:12px;bottom:12px;z-index:3;font:800 14px Nunito,sans-serif;padding:8px 14px;border-radius:999px;border:0;background:rgba(255,255,255,.92);color:#2a1636;cursor:pointer';
  midiBtn.onclick=e=>{e.stopPropagation();navigator.requestMIDIAccess().then(acc=>{const hook=()=>{let n=0;acc.inputs.forEach(inp=>{n++;inp.onmidimessage=m=>{const [st,note,vel]=m.data;const cmd=st&0xf0;const p=note===72?12:((note-60)%12+12)%12;
     if(cmd===0x90&&vel>0){held.set('m'+note,p);press(p)}else if(cmd===0x80||(cmd===0x90&&vel===0))held.delete('m'+note)}});midiBtn.textContent=n?'USB piano connected':'No USB piano found'};hook();acc.onstatechange=hook}).catch(()=>{midiBtn.textContent='USB piano not allowed'})};
  box.appendChild(midiBtn)}

 function resize(){W=box.clientWidth||640;H=box.clientHeight||360;dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);g=geo(W,H);
  const o=document.createElement('canvas');o.width=cv.width;o.height=cv.height;const oc=o.getContext('2d');oc.scale(dpr,dpr);paintBg(oc,W,H,g);bg=o}
 const ro=new ResizeObserver(resize);ro.observe(box);resize();
 const portrait=()=>H>W*1.02;

 const run=buildRun(M);
 let phase='title',t0=0,pauseAt=0,ei=0,raf=0,finished=false,endAt=0,fsOurs=false;
 let score=0,streak=0,best=0,misses=0;const cnt={Perfect:0,Great:0,Good:0,Miss:0};
 let fx=[],banners=[],doves=[],fireworks=[],nextDove=0,choirOn=false;
 const held=new Map();
 const now=()=>performance.now()/1000;
 const gt=()=>phase==='play'?now()-t0:pauseAt;
 const mult=()=>Math.min(4,1+Math.floor(streak/10));
 const JC={Perfect:'#ffcf40',Great:'#7fd1b9',Good:'#b9a3ee',Miss:'#9a8aa0'};

 function begin(){
  audio();
  if(!fine&&!document.fullscreenElement&&document.fullscreenEnabled&&screen.orientation&&screen.orientation.lock){const el=box.closest('#stage')||box;
   el.requestFullscreen().then(()=>{fsOurs=true;return screen.orientation.lock('landscape')}).catch(()=>{})}
  if(portrait())return;
  phase='play';t0=now();ei=0;cv.focus({preventScroll:true});if(midiBtn&&midiBtn.textContent==='Use a USB piano')midiBtn.style.display='none';
 }
 function pause(){if(phase!=='play')return;pauseAt=now()-t0;phase='paused'}
 function resume(){if(phase!=='paused'||portrait())return;audio();t0=now()-pauseAt+1.2;pauseAt=pauseAt-1.2;phase='play'}

 function judge(n,dt,t){
  const a=Math.abs(dt)/M.win;const j=a<=.055?'Perfect':a<=.1?'Great':'Good';n.j=j;cnt[j]++;streak++;best=Math.max(best,streak);
  score+=({Perfect:300,Great:200,Good:100})[j]*mult();
  fx.push({k:'ring',p:n.p,t,col:JC[j]},{k:'txt',p:n.p,t,txt:j,col:JC[j]});
  if(j!=='Good')for(let i=0;i<8;i++)fx.push({k:'sp',p:n.p,t,a:i/8*Math.PI*2+Math.random()*.6,v:.6+Math.random()*.6,col:i%2?JC[j]:'#ffffff'});
  if(streak===10){banners.push({t,txt:'Lanterns lit! ×2'});if(AC&&!isMuted())chime(AC.currentTime,[0,4,7])}
  if(streak===20)banners.push({t,txt:'Streak ×3'});
  if(streak===25){banners.push({t,txt:'Here come the doves!'});nextDove=t}
  if(streak===30)banners.push({t,txt:'Streak ×4'});
  if(streak===50){banners.push({t,txt:'The choir joins in!'});if(AC&&!isMuted())chime(AC.currentTime,[0,4,7,12])}
 }
 function press(p){
  audio();piano(p);
  if(phase==='title'){return}
  if(phase==='paused'){resume();return}
  if(phase!=='play')return;
  const t=gt(),w=.16*M.win;let bn=null,bd=1;
  for(const n of run.notes){if(n.t-t>w)break;if(n.j||n.p!==p)continue;const d=Math.abs(n.t-t);if(d<=w&&d<bd){bd=d;bn=n}}
  if(bn)judge(bn,bn.t-t,t);
 }
 function keyAt(x,y){
  if(y>=g.kbTop-g.ww*.1&&y<=g.kbTop+g.kbH*.58){for(const p of BP)if(Math.abs(x-lx(g,p))<=g.ww*.28)return p}
  if(y>=g.kbTop-g.ww*.1){const i=Math.floor((x-g.x0)/g.ww);return i>=0&&i<8?WP[i]:null}
  if(y>g.hitY-g.ww*1.1){let bp=null,bd=1e9;for(let p=0;p<13;p++){const o=proj(g,p,0),d=Math.abs(o.x-x)+(isB(p)?Math.abs(o.y-y)*.6:0);if(d<bd){bd=d;bp=p}}return bp}
  return null;
 }
 const pd=e=>{e.preventDefault();audio();const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  if(phase==='title'){if(y<g.kbTop)return begin();}
  if(phase==='paused'&&y<g.kbTop)return resume();
  const p=keyAt(x,y);if(p==null)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}held.set('p'+e.pointerId,p);press(p)};
 const pm=e=>{const id='p'+e.pointerId;if(!held.has(id))return;const r=cv.getBoundingClientRect();const p=keyAt(e.clientX-r.left,e.clientY-r.top);if(p!=null&&p!==held.get(id)){held.set(id,p);press(p)}};
 const pu=e=>held.delete('p'+e.pointerId);
 const kd=e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=(e.key||'').toLowerCase();
  if(k in KM){e.preventDefault();if(e.repeat)return;labels=true;held.set('k'+k,KM[k]);press(KM[k])}
  else if(k===' '||k==='enter'){if(phase==='title'){e.preventDefault();begin()}else if(phase==='paused'){e.preventDefault();resume()}}
  else if(k==='p'&&phase==='play')pause()};
 const ku=e=>held.delete('k'+(e.key||'').toLowerCase());
 const blur=()=>held.clear();
 const vis=()=>{if(document.hidden)pause()};
 cv.addEventListener('pointerdown',pd);cv.addEventListener('pointermove',pm);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>cv.addEventListener(ev,pu));
 addEventListener('keydown',kd);addEventListener('keyup',ku);addEventListener('blur',blur);document.addEventListener('visibilitychange',vis);

 /* audio scheduler: backing events a little ahead of the clock */
 function schedule(t){
  if(!AC){return}
  while(ei<run.events.length&&run.events[ei].t<t+.15){const e=run.events[ei++];if(e.t<t-.05||isMuted())continue;const at=AC.currentTime+Math.max(0,e.t-t);
   if(e.k==='pad')pad(at,e.ch,e.d,streak>=50);else if(e.k==='bass')bass(at,e.r,e.d,e.v||1);else if(e.k==='uke')uke(at,e.ch,e.v);else if(e.k==='sbass')sbass(at,e.r,e.v);else DRUM[e.k](at,e.v)}
 }
 function songAt(t){let s=run.songs[0];for(const x of run.songs)if(t>=x.t0-2.6)s=x;return s}

 function frame(){
  raf=requestAnimationFrame(frame);
  const T=now();
  if(phase==='play'&&portrait())pause();
  const t=gt();
  if(phase==='play'){
   schedule(t);
   for(const n of run.notes){if(n.t>t)break;if(!n.j&&t-n.t>.16*M.win){n.j='Miss';cnt.Miss++;misses++;streak=0;thud();fx.push({k:'txt',p:n.p,t,txt:'Miss',col:JC.Miss})}}
   if(streak>=25&&t>=nextDove){doves.push({t,y:.08+Math.random()*.15,dir:Math.random()<.5?1:-1,s:.7+Math.random()*.5});nextDove=t+2.2+Math.random()*2}
   if(t>run.end+1&&!endAt){endAt=t;if(misses===0){banners.push({t,txt:'Full Combo!'});for(let i=0;i<6;i++)fireworks.push({t:t+i*.35,x:.15+Math.random()*.7,y:.08+Math.random()*.2,col:['#ffcf40','#ff7a59','#8b6cf0','#7fd1b9','#ff8fab'][i%5]});if(AC&&!isMuted())chime(AC.currentTime,[0,4,7,12,16])}}
   if(endAt&&t>endAt+(misses===0?2.8:1)&&!finished){finished=true;phase='done';
    const fc=misses===0?' Full Combo!':'';api.finish(score,`Perfect ${cnt.Perfect} · Great ${cnt.Great} · Good ${cnt.Good} · Miss ${cnt.Miss} · Best streak ${best}.${fc}`)}
  }
  draw(t,T);
 }
 function draw(t,T){
  c.setTransform(dpr,0,0,dpr,0,0);c.drawImage(bg,0,0,W,H);
  /* streak rewards: lanterns beside the lanes, doves across the sky */
  if(streak>=10&&phase!=='title'){for(let i=0;i<5;i++){[g.x0-g.ww*.35,g.x1+g.ww*.35].forEach((x,s)=>{const o=projX(g,x,.15+i*.28);const bob=Math.sin(T*2+i+s)*o.s*4,r=g.ww*.12*o.s;
   circ(c,o.x,o.y-r*3+bob,r*2.2,'rgba(255,214,120,.25)');rr(c,o.x-r*.7,o.y-r*3.8+bob,r*1.4,r*1.8,r*.4);c.fillStyle='#ffd36b';c.fill();c.fillStyle='#8a5a3c';c.fillRect(o.x-r*.8,o.y-r*4+bob,r*1.6,r*.3);c.fillRect(o.x-r*.8,o.y-r*2.1+bob,r*1.6,r*.25)})}}
 doves=doves.filter(d=>t-d.t<6);doves.forEach(d=>{const f=(t-d.t)/6,x=d.dir>0?-40+f*(W+80):W+40-f*(W+80),y=H*d.y+Math.sin(f*12)*6,s=g.ww*.18*d.s,fl=Math.sin(T*12+d.y*40)*.7;
   poly(c,[[x,y],[x-s*1.4,y-s*(.4+fl)],[x-s*.5,y+s*.2]],'#f4ecff');poly(c,[[x,y],[x+s*1.4,y-s*(.4+fl)],[x+s*.5,y+s*.2]],'#f4ecff');ell(c,x,y,s*.75,s*.42,'#ffffff');circ(c,x+d.dir*s*.6,y-s*.25,s*.3,'#ffffff');poly(c,[[x+d.dir*s*.85,y-s*.3],[x+d.dir*s*1.15,y-s*.2],[x+d.dir*s*.85,y-s*.12]],'#ffb347')});
  /* notes */
  const L_=M.L,notes=[],press=new Set(held.values());
  if(phase!=='title'){for(const n of run.notes){const dt=n.t-t;if(dt>L_*1.15)break;if(n.j&&n.j!=='Miss')continue;if(n.j==='Miss'&&dt<-.5)continue;if(dt<-.6)continue;notes.push({p:n.p,d:dt/L_,dead:n.j==='Miss'})}}
  fx=fx.filter(f=>t-f.t<.7&&t>=f.t-.1);
  const rings=fx.filter(f=>f.k==='ring'&&t-f.t<.35).map(f=>({p:f.p,k:Math.max(0,(t-f.t)/.35),col:f.col}));
  drawPlay(c,g,notes,press,rings);
  drawKeys(c,g,press,labels);
  fx.forEach(f=>{const o=proj(g,f.p,0),a=Math.max(0,t-f.t);
   if(f.k==='sp'&&a<.5){const d=a*g.ww*1.6*f.v;circ(c,o.x+Math.cos(f.a)*d,o.y+Math.sin(f.a)*d*.7,g.ww*.05*(1-a*2),f.col)}
   if(f.k==='txt'){c.globalAlpha=Math.max(0,1-a/.7);c.font=`800 ${Math.round(Math.max(13,g.ww*.28))}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=4;c.strokeStyle='rgba(42,22,54,.55)';const yy=o.y-g.ww*.55-a*30;c.strokeText(f.txt,o.x,yy);c.fillStyle=f.col;c.fillText(f.txt,o.x,yy);c.globalAlpha=1}});
  /* fireworks */
  fireworks=fireworks.filter(f=>t-f.t<1.6);fireworks.forEach(f=>{const a=t-f.t;if(a<0)return;for(let i=0;i<16;i++){const ang=i/16*Math.PI*2,d=a*g.ww*1.6;c.globalAlpha=Math.max(0,1-a/1.6);circ(c,W*f.x+Math.cos(ang)*d,H*f.y+Math.sin(ang)*d+a*a*30,g.ww*.05,f.col)}c.globalAlpha=1});
  /* HUD */
  const fs=Math.round(Math.max(14,Math.min(26,H*.06)));c.font=`800 ${fs}px ${FONT}`;c.textBaseline='middle';
  const sTxt=score.toLocaleString();const sw=c.measureText(sTxt).width+24;c.fillStyle='rgba(42,22,54,.55)';rr(c,10,10,sw,fs*1.7,12);c.fill();c.fillStyle='#fff';c.textAlign='left';c.fillText(sTxt,22,10+fs*.85);
  if(streak>1){const st=`${streak} streak ×${mult()}`;c.font=`800 ${Math.round(fs*.8)}px ${FONT}`;const w2=c.measureText(st).width+22;c.fillStyle='rgba(42,22,54,.55)';rr(c,W-10-w2,10,w2,fs*1.5,12);c.fill();c.fillStyle=mult()>1?'#ffcf40':'#fff';c.textAlign='right';c.fillText(st,W-21,10+fs*.75)}
  if(phase!=='title'){const s=songAt(t),k=run.songs.indexOf(s);const pg=Math.max(0,Math.min(1,(t-s.s0)/(s.end-s.s0)));const bw=Math.min(W*.3,260),bx=(W-bw)/2;
   c.font=`800 ${Math.round(fs*.62)}px Nunito,sans-serif`;c.textAlign='center';c.fillStyle='rgba(42,22,54,.75)';c.fillText(`${k+1}/3 · ${s.title}`,W/2,16);
   c.fillStyle='rgba(42,22,54,.25)';rr(c,bx,26,bw,6,3);c.fill();c.fillStyle='#ffcf40';rr(c,bx,26,bw*pg,6,3);c.fill();
   /* song intro card */
   const ia=t-(s.t0-1.4);if(ia>0&&ia<s.s0-s.t0+1.6){const al=Math.min(1,ia/.3,(s.s0-s.t0+1.6-ia)/.4);c.globalAlpha=al;const cw=Math.min(W*.62,460),ch=Math.min(H*.3,130),cx=(W-cw)/2,cy=H*.12;
    c.fillStyle='rgba(42,22,54,.82)';rr(c,cx,cy,cw,ch,18);c.fill();c.textAlign='center';c.fillStyle='#ffcf40';c.font=`800 ${Math.round(ch*.15)}px ${FONT}`;c.fillText(`Song ${k+1} of 3`,W/2,cy+ch*.22);
    c.fillStyle='#fff';c.font=`800 ${Math.round(ch*.24)}px ${FONT}`;c.fillText(s.title,W/2,cy+ch*.52);c.fillStyle='#e9dcf2';c.font=`700 ${Math.round(ch*.13)}px Nunito,sans-serif`;c.fillText(s.by,W/2,cy+ch*.8);c.globalAlpha=1}}
  banners=banners.filter(b=>t-b.t<1.8);banners.forEach((b,i)=>{const a=t-b.t;c.globalAlpha=Math.min(1,a/.2,(1.8-a)/.4);c.font=`800 ${Math.round(fs*1.3)}px ${FONT}`;c.textAlign='center';c.lineJoin='round';c.lineWidth=6;c.strokeStyle='rgba(42,22,54,.5)';const y=H*.2+i*fs*1.6-a*8;c.strokeText(b.txt,W/2,y);c.fillStyle='#ffcf40';c.fillText(b.txt,W/2,y);c.globalAlpha=1});
  /* overlays */
  if(portrait())return overlay('Turn your phone sideways','Sky Keys plays sideways so every key is big enough to tap.',true);
  if(phase==='title'){const list=M.songs.map(k=>SONGS[k].title).join(' · ');overlay(`Sky Keys · ${M.name}`,`3-song set: ${list}`,false,fine?'Click here or press Space to start':'Tap here to start');}
  if(phase==='paused')overlay('Paused','Your set is waiting right where you left it.',false,fine?'Click or press Space to keep playing':'Tap to keep playing');
 }
 function overlay(title,sub,rot,cta){
  const cw=Math.min(W*.8,560),ch=Math.min(H*(rot?.8:.52),rot?300:220),cx=(W-cw)/2,cy=rot?(H-ch)/2:Math.max(40,(g.kbTop-ch)/2);
  c.fillStyle='rgba(42,22,54,.86)';rr(c,cx,cy,cw,ch,20);c.fill();c.textAlign='center';c.textBaseline='middle';
  let y=cy+ch*.2;
  if(rot){const s=Math.min(cw,ch)*.16,a=(Math.sin(now()*2)+1)/2*Math.PI/2;c.save();c.translate(W/2,cy+ch*.28);c.rotate(-a);rr(c,-s*.5,-s*.9,s,s*1.8,s*.18);c.fillStyle='#ffcf40';c.fill();rr(c,-s*.38,-s*.72,s*.76,s*1.44,s*.1);c.fillStyle='#2a1636';c.fill();c.restore();y=cy+ch*.58}
  const tf=Math.round(Math.max(18,Math.min(34,cw*.06)));
  c.fillStyle='#ffcf40';c.font=`800 ${tf}px ${FONT}`;c.fillText(title,W/2,y);
  c.fillStyle='#f4ecff';c.font=`700 ${Math.round(tf*.5)}px Nunito,sans-serif`;
  const words=sub.split(' ');let line='',ly=y+tf*1.05;const maxw=cw*.86;
  for(const w of words){const test=line?line+' '+w:w;if(c.measureText(test).width>maxw&&line){c.fillText(line,W/2,ly);line=w;ly+=tf*.68}else line=test}if(line)c.fillText(line,W/2,ly);
  if(cta){c.fillStyle='#ff7a59';c.font=`800 ${Math.round(tf*.55)}px Nunito,sans-serif`;const bw=c.measureText(cta).width+36,bh=tf*1.3;rr(c,W/2-bw/2,ly+tf*.6,bw,bh,bh/2);c.fill();c.fillStyle='#fff';c.fillText(cta,W/2,ly+tf*.6+bh/2)}
 }
 raf=requestAnimationFrame(frame);
 return{stop(){cancelAnimationFrame(raf);ro.disconnect();removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('blur',blur);document.removeEventListener('visibilitychange',vis);
  if(fsOurs&&document.fullscreenElement){try{screen.orientation.unlock()}catch(e){}document.exitFullscreen().catch(()=>{})}
  cv.remove();if(midiBtn)midiBtn.remove()}};
}
for(const id in MODES)window.HA_GAMES[id]={start:(box,api)=>start(box,api,id)};
window.HA_GAMES._skykeysSongs={SONGS,MODES,parseSong,buildRun};
})();
