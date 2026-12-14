/* Lantern Path: a cozy isometric path puzzle.
   Standalone: index.html calls HA_GAMES.lantern.start(box, api).
   Arcade-ready: api.submit({stars, levels}) is called after every solved level (optional). */
(function(){
'use strict';
window.HA_GAMES=window.HA_GAMES||{};

/* ================= helpers ================= */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const mixc=(a,b,t)=>{const A=hex(a),B=hex(b);return '#'+A.map((v,i)=>Math.round(lerp(v,B[i],clamp(t,0,1))).toString(16).padStart(2,'0')).join('')};
const shade=(h,f)=>f<0?mixc(h,'#000000',-f):mixc(h,'#ffffff',f);
const rgba=(h,a)=>{const c=hex(h);return `rgba(${c[0]},${c[1]},${c[2]},${a})`};
const ease=t=>t<.5?2*t*t:1-((-2*t+2)**2)/2;
function hash(n){n=(n^61)^(n>>>16);n=Math.imul(n,9);n^=n>>>4;n=Math.imul(n,0x27d4eb2d);n^=n>>>15;return (n>>>0)/4294967296}

/* ================= puzzle rules ================= */
const DX=[0,1,0,-1],DY=[-1,0,1,0];
const BASE={E:[2],I:[0,2],L:[0,1],T:[1,2,3],X:[0,1,2,3],S:[0,2]};
const SYM={E:4,I:2,L:4,T:4,X:1,S:4,M:4};
const BEAMT=new Set(['M','SRC','CRY','W','F']);
// one-sided mirror: r=0 is "/" with its glass facing the viewer
function mirror(r,d){const b=((d-r)%4+4)%4;const o=b===3?2:b===0?1:-1;return o<0?-1:(o+r)%4}
const KIND={path:'Garden path',beam:'Sunbeam',tower:'Tower'};
const opens=(t,r)=>BASE[t].map(d=>(d+r)%4);
const edgeH=(c,d)=>c.t==='S'&&d===c.r%4?c.h+1:c.h;
const sameRot=(c,a,b)=>((a-b)%SYM[c.t]+SYM[c.t])%SYM[c.t]===0;

/* ================= levels (generated + solved offline, see README) ================= */
const LEVELS=[{"ch":0,"w":4,"h":3,"start":9,"goal":7,"par":2,"sol":[null,null,null,null,null,null,null,null,null,null,1,3],"cells":[["tree2",0],["rock",0],["tree",0],["rock",0],["tree",0],["tree",0],["tree",0],["E",0,0,0,0,"goal"],["tree2",0],["E",0,3,0,0,"start"],["I",0,0,1,0,""],["L",0,2,1,0,""]],"type":"path","id":"p0"},{"ch":0,"w":5,"h":4,"start":7,"goal":19,"par":5,"sol":[null,null,1,0,3,null,null,null,2,null,null,null,null,null,2,null,null,null,0,null],"cells":[["bush",0],["rock",0],["L",0,1,1,0,""],["I",0,0,1,0,""],["T",0,3,1,0,""],["tree2",0],["flowers",0],["E",0,3,0,0,"start"],["L",0,0,1,0,""],["tree",0],["flowers",0],0,["tree",0],["I",0,0,0,0,""],["L",0,2,1,0,""],["tree",0],["flowers",0],["rock",0],["L",0,1,1,0,""],["E",0,1,0,0,"goal"]],"type":"path","id":"p1"},{"type":"beam","ch":0,"w":4,"h":4,"src":1,"targets":[6],"par":2,"sol":[null,null,null,null,null,null,null,null,null,3,2,null,null,null,null,null],"cells":[["F",0,0,0,0,""],["SRC",0,2,0,0,""],["W",1,0,0,0,""],["W",1,0,0,0,""],["rock",0],["F",0,0,0,0,""],["CRY",0,0,0,0,"goal"],["F",0,0,0,0,""],["F",0,0,0,0,""],["M",0,1,1,0,""],["M",0,2,1,0,""],["flowers",0],["flowers",0],["tree",0],["W",1,0,0,0,""],["rock",0]],"id":"b0"},{"ch":0,"w":5,"h":4,"start":9,"goal":5,"par":4,"sol":[null,null,2,0,null,null,null,null,3,null,null,null,null,null,null,null,null,null,null,null],"cells":[["L",1,1,0,0,""],["S",0,3,0,0,""],["L",0,3,1,0,""],["L",0,0,1,0,""],["tree",0],["E",1,2,0,0,"goal"],["tree",0],["L",0,0,0,0,""],["I",0,2,1,0,""],["E",0,1,0,0,"start"],["rock",0],["bush",0],["tree",0],["tree",0],["tree",0],["tree",0],["tree",0],0,["tree",0],["tree2",0]],"type":"path","id":"p2"},{"type":"tower","ch":0,"rings":3,"links":[0,0],"st":[5,3,5],"par":5,"id":"t0"},{"ch":0,"w":5,"h":5,"start":2,"goal":18,"par":5,"sol":[null,null,null,null,null,null,3,3,0,null,null,2,null,null,null,null,0,3,null,null,null,0,null,null,null],"cells":[0,["flowers",0],["E",1,0,0,0,"start"],["tree",1],["tree",1],["tree",1],["T",1,2,1,0,""],["L",1,2,1,0,""],["I",1,0,1,0,""],["bush",0],["tree",0],["S",1,1,1,0,""],["flowers",0],["tree2",0],0,["tree2",1],["L",2,3,1,0,""],["I",2,2,1,0,""],["E",2,1,0,0,"goal"],["rock",1],0,["I",2,0,1,0,""],["flowers",2],["rock",1],["tree2",1]],"type":"path","id":"p3"},{"type":"beam","ch":0,"w":5,"h":4,"src":4,"targets":[18,7],"par":4,"sol":[null,0,null,null,null,null,3,null,1,null,null,null,null,null,null,null,null,null,null,null],"cells":[["flowers",0],["M",0,2,1,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["SRC",0,3,0,0,""],["tree2",0],["M",0,1,1,0,""],["CRY",0,0,0,0,""],["M",0,1,1,0,""],["bush",0],["tree2",0],["F",0,0,0,0,""],["bush",0],["F",0,0,0,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["flowers",0],["flowers",0],["CRY",0,0,0,0,"goal"],["F",0,0,0,0,""]],"id":"b1"},{"type":"tower","ch":0,"rings":4,"links":[1,0,0],"st":[1,5,4,2],"par":7,"id":"t1"},{"ch":0,"w":5,"h":5,"start":6,"goal":24,"par":5,"sol":[2,null,null,null,null,1,null,null,null,null,0,null,null,null,null,2,null,null,null,3,0,3,null,3,null],"cells":[["L",1,2,1,0,""],["tree",0],["tree",0],0,["tree",0],["L",1,0,1,0,""],["E",1,1,0,0,"start"],["tree",0],["tree",0],["tree2",0],["I",1,3,1,0,""],["flowers",0],["tree2",0],0,["tree",0],["S",1,0,1,0,""],["tree",0],["tree",1],["bush",1],["L",1,3,1,0,""],["L",2,3,1,0,""],["I",2,3,1,0,""],["S",1,3,0,0,""],["I",1,3,1,0,""],["E",1,1,0,0,"goal"]],"type":"path","id":"p4"},{"ch":1,"w":6,"h":5,"start":16,"goal":0,"par":5,"sol":[null,1,1,3,3,0,1,null,1,null,null,2,null,null,null,null,null,null,null,null,null,null,3,null,null,null,null,null,2,null],"cells":[["E",0,3,0,0,"goal"],["I",0,0,1,0,""],["S",0,3,1,0,""],["I",1,3,1,0,""],["I",1,2,1,0,""],["T",1,3,1,0,""],["I",0,1,1,0,""],["flowers",0],["I",0,1,1,0,""],["tree",0],["flowers",0],["I",1,2,1,0,""],["tree",0],0,["rock",0],["tree2",1],["E",1,3,0,0,"start"],["T",1,1,0,0,""],0,["tree",0],0,["bush",0],["T",1,3,1,0,""],["bush",1],0,0,["rock",0],["tree",0],["T",1,2,1,0,""],["bush",0]],"type":"path","id":"p5"},{"ch":1,"w":6,"h":5,"start":20,"goal":4,"par":8,"sol":[1,3,3,3,null,null,0,null,null,null,null,null,null,null,null,null,null,null,3,3,null,null,null,null,null,null,null,null,null,null],"cells":[["L",1,2,1,0,""],["I",1,3,1,0,""],["I",1,2,1,0,""],["I",1,3,1,0,""],["E",1,1,0,0,"goal"],["bush",1],["I",1,3,1,0,""],["flowers",1],["flowers",1],["bush",1],["tree",0],0,["S",1,2,0,0,""],["tree",0],["tree",0],0,["flowers",0],0,["T",2,3,1,0,""],["S",1,0,1,0,""],["E",1,1,0,0,"start"],["tree2",1],0,["rock",0],["flowers",2],["flowers",0],["rock",0],0,["tree2",0],["tree",0]],"type":"path","id":"p6"},{"type":"beam","ch":1,"w":5,"h":5,"src":4,"targets":[0,7],"par":7,"sol":[null,1,0,null,null,null,null,null,null,2,null,null,null,null,null,1,3,2,null,null,null,null,null,null,null],"cells":[["CRY",0,0,0,0,"goal"],["M",0,0,1,0,""],["M",0,1,1,0,""],["F",0,0,0,0,""],["SRC",0,3,0,0,""],["rock",0],["F",0,0,0,0,""],["CRY",0,0,0,0,""],["W",1,0,0,0,""],["M",0,2,1,0,""],["W",1,0,0,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["rock",0],["M",0,1,1,0,""],["M",0,1,1,0,""],["M",0,1,1,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["flowers",0],["F",0,0,0,0,""],["W",1,0,0,0,""],["F",0,0,0,0,""]],"id":"b2"},{"ch":1,"w":6,"h":6,"start":21,"goal":0,"par":8,"sol":[null,3,3,3,3,0,null,null,null,3,1,0,null,null,null,null,1,null,null,null,null,null,null,null,null,null,null,0,1,null,null,null,null,0,null,null],"cells":[["E",2,3,0,0,"goal"],["I",2,3,1,0,""],["I",2,3,1,0,""],["I",2,3,1,0,""],["S",1,1,1,0,""],["T",1,2,1,0,""],["tree",1],["bush",2],["tree2",2],["I",2,3,1,0,""],["T",1,1,1,0,""],["S",0,3,1,0,""],["bush",1],["tree2",1],["tree",1],["tree2",0],["L",0,2,1,0,""],["L",0,3,0,0,""],0,0,["tree",0],["E",0,3,0,0,"start"],["L",0,3,0,0,""],["tree",0],0,0,0,["I",0,0,1,0,""],["L",0,1,1,0,""],["tree2",0],0,0,["flowers",1],["I",0,0,1,0,""],["rock",0],0],"type":"path","id":"p7"},{"type":"tower","ch":1,"rings":4,"links":[1,1,0],"st":[4,2,2,4],"par":8,"id":"t2"},{"ch":1,"w":6,"h":6,"start":11,"goal":20,"par":11,"sol":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,3,null,2,2,null,null,null,0,null,null,2,null,2,0,1,1,3],"cells":[["tree",0],0,["bush",0],["tree",0],0,["tree",0],["tree2",0],0,0,0,["tree2",0],["E",0,0,0,0,"start"],0,["tree",0],["rock",1],0,["bush",0],["S",0,2,0,0,""],0,["T",1,3,1,0,""],["E",1,0,0,0,"goal"],["L",1,2,1,0,""],["I",1,2,1,0,""],["I",1,0,0,0,""],0,["rock",0],["S",0,2,1,0,""],["rock",0],["tree",0],["I",1,1,1,0,""],0,["T",0,2,1,0,""],["L",0,1,1,0,""],["I",0,0,1,0,""],["S",0,0,1,0,""],["L",1,0,1,0,""]],"type":"path","id":"p8"},{"type":"beam","ch":1,"w":6,"h":5,"src":17,"targets":[7,21,15],"par":6,"sol":[null,null,null,null,null,null,null,null,null,null,1,null,null,null,null,null,3,null,null,null,null,null,1,null,3,3,null,2,null,null],"cells":[["F",0,0,0,0,""],["W",1,0,0,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["bush",0],["F",0,0,0,0,""],["CRY",0,0,0,0,"goal"],["F",0,0,0,0,""],["M",0,0,0,0,""],["M",0,2,1,0,""],["rock",0],["rock",0],["F",0,0,0,0,""],["tree",0],["CRY",0,0,0,0,""],["M",0,1,1,0,""],["SRC",0,3,0,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["tree2",0],["CRY",0,0,0,0,""],["M",0,1,1,0,""],["F",0,0,0,0,""],["M",0,3,1,0,""],["M",0,2,1,0,""],["F",0,0,0,0,""],["M",0,2,1,0,""],["W",1,0,0,0,""],["F",0,0,0,0,""]],"id":"b3"},{"type":"tower","ch":1,"rings":5,"links":[1,1,0,0],"st":[4,0,0,0,3],"par":11,"id":"t3"},{"ch":1,"w":6,"h":6,"start":2,"goal":29,"par":12,"sol":[0,null,null,0,1,null,2,null,null,null,2,null,null,null,null,null,null,null,2,null,null,null,null,null,0,3,1,null,null,null,3,null,0,3,3,3],"cells":[["T",1,0,1,0,""],["S",0,3,0,0,""],["E",0,1,0,0,"start"],["I",0,0,1,0,""],["I",0,1,1,0,""],["tree",0],["S",1,0,1,0,""],["tree",0],["flowers",0],["tree",0],["I",0,2,1,0,""],["tree",0],["I",2,0,0,0,""],["flowers",2],0,["tree",2],["tree2",0],0,["S",2,3,1,0,""],["flowers",2],["rock",3],0,0,["tree",3],["L",3,1,1,0,""],["I",3,3,1,0,""],["T",3,1,1,0,""],["tree",2],["flowers",3],["E",3,0,0,0,"goal"],["I",3,3,1,0,""],["tree",2],["L",3,3,1,0,""],["I",3,2,1,0,""],["I",3,3,1,0,""],["L",3,1,1,0,""]],"type":"path","id":"p9"},{"ch":2,"w":5,"h":5,"start":16,"goal":4,"par":5,"sol":[null,null,null,null,null,null,null,null,null,2,1,null,1,3,3,3,null,2,null,null,null,null,null,null,null],"cells":[["flowers",0],["bush",0],["bush",0],["tree2",0],["E",0,0,0,0,"goal"],["tree2",0],["flowers",0],["bush",1],["flowers",0],["S",0,1,1,1,""],["L",1,0,1,1,""],["L",1,1,0,0,""],["I",1,0,1,0,""],["I",1,2,1,0,""],["L",1,1,1,0,""],["L",1,3,1,0,""],["E",1,2,0,0,"start"],["T",1,1,1,1,""],["flowers",0],["rock",0],["tree",0],["tree",1],["tree",0],["bush",0],["tree",0]],"type":"path","id":"p10"},{"ch":2,"w":6,"h":5,"start":19,"goal":5,"par":8,"sol":[null,null,null,null,0,null,null,null,0,null,null,0,1,1,1,3,3,3,null,null,null,0,2,2,null,null,null,1,null,null],"cells":[0,0,0,["flowers",1],["I",2,3,1,2,""],["E",2,0,0,0,"goal"],0,["flowers",0],["T",0,0,1,0,""],["tree2",0],["tree",0],["S",1,1,1,0,""],["L",0,0,1,2,""],["L",0,0,1,2,""],["S",0,0,1,0,""],["I",1,2,1,1,""],["I",1,2,1,0,""],["L",1,2,1,0,""],["tree",0],["E",0,2,0,0,"start"],["tree",0],["L",1,3,1,1,""],["I",1,2,1,0,""],["L",1,2,1,0,""],["bush",1],["bush",0],["flowers",1],["I",1,1,1,0,""],["flowers",1],["bush",0]],"type":"path","id":"p11"},{"type":"beam","ch":2,"w":5,"h":5,"src":22,"targets":[20,17],"par":7,"sol":[null,null,null,null,null,0,null,null,1,null,null,3,0,2,null,null,null,null,null,null,null,null,null,null,null],"cells":[["F",0,0,0,0,""],["rock",0],["W",1,0,0,0,""],["F",0,0,0,0,""],["rock",0],["M",0,2,1,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["M",0,3,1,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["M",0,0,1,1,""],["M",0,1,1,1,""],["M",0,3,1,1,""],["W",1,0,0,0,""],["F",0,0,0,0,""],["F",0,0,0,0,""],["CRY",0,0,0,0,""],["F",0,0,0,0,""],["tree",0],["CRY",0,0,0,0,"goal"],["F",0,0,0,0,""],["SRC",0,0,0,0,""],["F",0,0,0,0,""],["rock",0]],"id":"b4"},{"ch":2,"w":6,"h":6,"start":29,"goal":13,"par":7,"sol":[null,null,null,null,null,null,null,3,3,null,null,null,null,null,0,null,null,null,null,null,1,null,null,null,null,2,null,null,null,null,3,0,3,3,3,3],"cells":[0,0,["tree",0],0,0,0,0,["I",1,3,1,0,""],["T",1,3,1,0,""],["bush",0],0,["bush",0],["rock",0],["E",1,0,0,0,"goal"],["I",1,2,1,2,""],["bush",1],0,["tree",0],["rock",1],["I",1,0,0,0,""],["I",1,0,1,1,""],["tree2",1],["tree2",0],["rock",0],["rock",1],["S",1,3,1,0,""],["tree",0],["tree",2],["flowers",1],["E",1,0,0,0,"start"],["L",2,3,1,0,""],["L",2,2,1,2,""],["I",2,3,1,0,""],["I",2,3,1,0,""],["S",1,2,1,1,""],["L",1,2,1,0,""]],"type":"path","id":"p12"},{"type":"tower","ch":2,"rings":5,"links":[0,1,1,1],"st":[5,2,1,2,0],"par":9,"id":"t4"},{"ch":2,"w":6,"h":6,"start":12,"goal":32,"par":8,"sol":[1,1,null,0,null,null,2,0,2,0,null,null,null,null,1,3,null,null,null,0,2,2,null,null,null,2,2,3,2,2,null,null,null,null,null,null],"cells":[["L",0,0,1,3,""],["S",0,3,1,0,""],["I",1,1,0,0,""],["T",1,3,1,0,""],["bush",1],["tree2",1],["S",0,1,1,0,""],["L",0,0,1,2,""],["I",1,2,1,0,""],["I",1,3,1,0,""],["rock",1],["bush",1],["E",1,2,0,0,"start"],["tree",0],["L",1,3,1,1,""],["L",1,2,1,3,""],["tree",0],["tree2",1],["bush",0],["L",1,3,1,3,""],["I",1,2,1,0,""],["T",1,2,1,2,""],["tree",0],["tree2",1],["bush",1],["L",1,2,1,2,""],["S",1,0,1,1,""],["T",1,1,1,1,""],["L",1,2,1,0,""],["T",1,2,1,0,""],0,["tree",0],["E",2,2,0,0,"goal"],["tree2",0],["rock",0],["tree2",0]],"type":"path","id":"p13"},{"type":"beam","ch":2,"w":6,"h":5,"src":5,"targets":[12,9,2],"par":7,"sol":[null,null,null,1,null,null,null,null,null,null,null,null,null,2,null,3,null,2,null,null,null,null,3,2,null,null,null,null,null,null],"cells":[["tree2",0],["M",0,0,0,0,""],["CRY",0,0,0,0,""],["M",0,3,1,2,""],["F",0,0,0,0,""],["SRC",0,2,0,0,""],["rock",0],["F",0,0,0,0,""],["tree2",0],["CRY",0,0,0,0,""],["W",1,0,0,0,""],["F",0,0,0,0,""],["CRY",0,0,0,0,"goal"],["M",0,0,1,0,""],["tree",0],["M",0,2,1,0,""],["F",0,0,0,0,""],["M",0,0,1,1,""],["F",0,0,0,0,""],["tree2",0],["tree2",0],["F",0,0,0,0,""],["M",0,1,1,2,""],["M",0,0,1,1,""],["flowers",0],["F",0,0,0,0,""],["tree",0],["F",0,0,0,0,""],["F",0,0,0,0,""],["tree",0]],"id":"b5"},{"type":"tower","ch":2,"rings":6,"links":[0,1,1,1,1],"st":[5,5,5,1,5,5],"par":11,"id":"t5"},{"ch":2,"w":7,"h":6,"start":13,"goal":38,"par":13,"sol":[null,null,null,null,null,null,null,null,null,null,0,1,1,null,3,0,3,3,1,0,null,null,2,1,null,null,null,null,null,0,null,null,null,null,null,null,0,3,null,null,null,null],"cells":[0,["tree",0],0,["tree2",0],["tree",0],["bush",0],["bush",0],0,["tree",0],["bush",0],["T",0,0,1,0,""],["I",0,2,1,3,""],["S",0,2,1,2,""],["E",1,1,0,0,"start"],["I",0,1,1,1,""],["T",0,2,1,1,""],["I",0,3,1,0,""],["L",0,0,1,0,""],["L",0,1,1,0,""],["I",0,1,1,2,""],["rock",0],["tree",0],["S",0,0,1,1,""],["L",0,2,1,3,""],["rock",0],["tree",0],["tree",0],["tree",0],["tree",0],["I",1,1,1,2,""],["bush",0],["bush",0],["tree",0],["tree2",0],0,["tree",1],["L",1,1,1,3,""],["S",0,1,1,0,""],["E",0,1,0,0,"goal"],["flowers",0],0,0],"type":"path","id":"p14"}];
const CHAPTERS=[
 {n:'Morning Meadow',d:'Soft light, first steps.'},
 {n:'Golden Hour',d:'Longer paths, more mirrors, taller towers.'},
 {n:'Lantern Night',d:'Gems link stones and mirrors together.'}
];
const TIPS={p0:'Tap a round turning stone to rotate it. Connect the path from the arch to the lantern.',p2:'Stairs only join paths at the right height.',b0:'Turn the mirrors to bounce the sunbeam to the lantern. Mirrors only shine on their glass side.',b1:'Light every crystal on the way, then the lantern.',t0:'Tap a ring to spin it. Turn every door to the front so the keeper can climb.',t1:'Rings joined by gold gears turn each other the other way.',p10:'Stones with the same gem turn together.',b4:'Mirrors with the same gem turn together too.'};

/* ================= palettes (one per chapter) ================= */
const PAL=[
 {sky:['#a9d8e6','#d9ecef','#ffe3cc'],sun:'#fff3c4',sunPos:[.2,.2],sunR:.07,cloud:'#ffffff',cloudA:.85,
  stone:'#f5e9d7',fixed:'#ead9c0',disc:'#fbe1cf',ring:'#e8a993',path:'#fff7e6',pathLit:'#ffdf98',pathEdge:'#e3c9a2',grass:'#b8dc9c',soil:'#d9b68e',
  rock:'#b49c88',rockDark:'#8f7767',leaf:['#82c08a','#5ea374'],leaf2:['#6fb38c','#4f936f'],trunk:'#9a6b4f',flower:['#f6a28c','#fff5d6','#f7d36b'],
  far:'#c4dfe6',ink:'#3a2a2a',accent:'#ef8463',shadow:'rgba(90,60,70,.16)',night:0},
 {sky:['#f3b98f','#f8cf9a','#f6a283'],sun:'#ffe8a8',sunPos:[.74,.62],sunR:.11,cloud:'#ffe9d6',cloudA:.8,
  stone:'#f7dcc0',fixed:'#efc9a7',disc:'#fbd0b0',ring:'#df8a6e',path:'#fff1d9',pathLit:'#ffd98a',pathEdge:'#e2b48c',grass:'#d6c886',soil:'#d29a74',
  rock:'#b67d6f',rockDark:'#8c5a55',leaf:['#e3a457','#c97d44'],leaf2:['#c9a65a','#a98445'],trunk:'#8a5a44',flower:['#f6876b','#ffe4b8','#f2c14e'],
  far:'#f2b89c',ink:'#3e2420',accent:'#e5604b',shadow:'rgba(120,50,50,.18)',night:0},
 {sky:['#262a57','#45417a','#8a6a9c'],sun:'#fff4d8',sunPos:[.78,.18],sunR:.045,cloud:'#8f86b8',cloudA:.35,
  stone:'#cbbde0',fixed:'#b7a7d2',disc:'#d9c7ea',ring:'#f2c27a',path:'#efe4f7',pathLit:'#ffd77a',pathEdge:'#a996c9',grass:'#7fa3a0',soil:'#8f7fb0',
  rock:'#5a4c7d',rockDark:'#3d335c',leaf:['#4f8a8c','#3b6d72'],leaf2:['#5d8d7f','#44705f'],trunk:'#5d4a63',flower:['#ffd28a','#f7f0ff','#ff9f8a'],
  far:'#4f4a82',ink:'#2a2440',accent:'#ffc46b',shadow:'rgba(20,15,45,.25)',night:1}
];
const GEM=['','#ff8fa3','#5cc9c0','#f5c04a'];

/* ================= styles ================= */
const CSS=`
.lp{position:relative;width:100%;height:100%;overflow:hidden;font:15px/1.4 Nunito,system-ui,sans-serif;color:#3a2a2a;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;background:#ffe3cc}
.lp *{box-sizing:border-box;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.lp canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.lp button{font:800 15px "Baloo 2",Nunito,sans-serif;border:0;cursor:pointer;color:inherit;-webkit-tap-highlight-color:transparent}
.lp .bar{position:absolute;left:0;right:0;display:flex;align-items:center;gap:8px;padding:10px max(12px,env(safe-area-inset-right)) 10px max(12px,env(safe-area-inset-left));pointer-events:none}
.lp .top{top:0;padding-top:max(10px,env(safe-area-inset-top))}
.lp .bot{bottom:0;justify-content:center;padding-bottom:max(14px,env(safe-area-inset-bottom))}
.lp .bar>*{pointer-events:auto}
.lp .chip{display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 14px;border-radius:22px;background:rgba(255,255,255,.72);box-shadow:0 2px 10px rgba(80,40,40,.12);font:800 15px "Baloo 2",Nunito,sans-serif;white-space:nowrap}
.lp .chip small{font:700 13px Nunito,sans-serif;opacity:.75}
.lp .ib{width:44px;height:44px;border-radius:22px;display:grid;place-items:center;background:rgba(255,255,255,.72);box-shadow:0 2px 10px rgba(80,40,40,.12)}
.lp .ib svg,.lp .pb svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.lp .pb{display:flex;align-items:center;gap:6px;min-height:46px;padding:0 18px;border-radius:24px;background:rgba(255,255,255,.78);box-shadow:0 3px 12px rgba(80,40,40,.14)}
.lp .pb:active,.lp .ib:active,.lp .big:active{transform:scale(.95)}
.lp .sp{flex:1}
.lp .bar{transition:opacity .3s}.lp.menu .bar{opacity:0;pointer-events:none}.lp.menu .bar>*{pointer-events:none}
.lp.night .chip,.lp.night .ib,.lp.night .pb{background:rgba(40,36,80,.62);color:#fbefff;box-shadow:0 2px 12px rgba(0,0,0,.25)}
.lp .ov{position:absolute;inset:0;display:grid;place-items:center;padding:20px;background:rgba(255,236,224,.35);opacity:0;pointer-events:none;transition:opacity .35s}
.lp .ov.on{opacity:1;pointer-events:auto}
.lp .ov.low{place-items:end center;background:linear-gradient(to bottom,rgba(255,240,230,0) 40%,rgba(255,236,224,.55));padding-bottom:max(24px,env(safe-area-inset-bottom))}
.lp .ov.low .card{background:rgba(255,250,244,.9)}
.lp .card{width:min(420px,100%);max-height:100%;overflow:auto;border-radius:28px;background:rgba(255,250,244,.94);box-shadow:0 20px 60px rgba(70,30,40,.25);padding:26px 22px;text-align:center;transform:translateY(14px) scale(.98);transition:transform .35s}
.lp .ov.on .card{transform:none}
.lp h1{font:800 44px/1.02 "Baloo 2",Nunito,sans-serif;margin:4px 0 6px;color:#3a2a2a}
.lp h2{font:800 30px/1.05 "Baloo 2",Nunito,sans-serif;margin:0 0 4px}
.lp p{margin:6px 0 14px;font-size:16px}
.lp .big{display:block;width:100%;min-height:52px;margin-top:10px;border-radius:26px;background:#ef8463;color:#fff;font-size:20px;box-shadow:0 4px 0 #c9604a}
.lp .big.alt{background:#fff;color:#3a2a2a;box-shadow:0 3px 0 #e6d3c3,0 0 0 2px #f0e1d3 inset}
.lp .stars{font:800 46px/1 "Baloo 2",sans-serif;letter-spacing:6px;color:#f5b440;margin:8px 0}
.lp .stars i{font-style:normal;color:#e8d8c8}
.lp .ch{margin:14px 0 4px;text-align:left}
.lp .ch b{font:800 19px "Baloo 2",sans-serif}
.lp .ch span{font-size:13px;opacity:.7;margin-left:6px}
.lp .row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:6px}
.lp .lv{aspect-ratio:1;border-radius:18px;display:grid;place-items:center;align-content:center;gap:0;font-size:20px;color:#3a2a2a;box-shadow:0 3px 0 rgba(0,0,0,.1)}
.lp .lv .ty{font:700 11px Nunito,sans-serif;opacity:.75;margin-top:-4px}
.lp .lv small{font:800 12px Nunito,sans-serif;color:#d98a2b;letter-spacing:1px}
.lp .lv[disabled]{opacity:.38;cursor:default}
.lp .lv.cur{outline:3px solid #ef8463;outline-offset:2px}
.lp .toast{position:absolute;left:50%;top:84px;transform:translateX(-50%);width:min(380px,calc(100% - 32px));padding:12px 16px;border-radius:18px;background:rgba(255,250,244,.92);box-shadow:0 6px 24px rgba(70,30,40,.18);font:700 15px Nunito,sans-serif;text-align:center;opacity:0;transition:opacity .4s;pointer-events:none}
.lp .toast.on{opacity:1}
.lp .chname{position:absolute;left:0;right:0;top:34%;text-align:center;font:800 46px/1 "Baloo 2",sans-serif;color:#fff;text-shadow:0 2px 18px rgba(90,40,40,.35);opacity:0;transition:opacity .8s;pointer-events:none}
.lp .chname small{display:block;font:700 16px Nunito,sans-serif;margin-top:8px}
.lp .chname.on{opacity:1}
@media (max-width:420px){.lp .chip{padding:4px 11px;font-size:14px}.lp .pb{padding:0 14px}.lp .pb span{font-size:14px}.lp h1{font-size:38px}}
@media (prefers-reduced-motion:reduce){.lp .ov,.lp .card,.lp .toast,.lp .chname{transition:none}}
`;
const ICON={
 grid:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/></svg>',
 undo:'<svg viewBox="0 0 24 24"><path d="M9 7 4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-3"/></svg>',
 redo:'<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v5h5"/></svg>',
 hint:'<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/></svg>',
 snd:'<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
 mute:'<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>'
};

/* ================= audio ================= */
function makeAudio(){
  let ac=null,master=null,on=true,musicT=0;
  const SC=[0,2,4,7,9,12,14,16,19,21];
  function init(){if(ac)return;try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.5;
    const dl=ac.createDelay();dl.delayTime.value=.28;const fb=ac.createGain();fb.gain.value=.28;const lp=ac.createBiquadFilter();lp.frequency.value=2200;
    master.connect(ac.destination);master.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(ac.destination)}catch(e){ac=null}}
  function note(semi,t0=0,vol=.18,dur=1.2,type='sine'){if(!ac||!on)return;const t=ac.currentTime+t0;const f=261.63*Math.pow(2,semi/12);
    const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;o2.type='sine';o2.frequency.value=f*2.01;
    const g2=ac.createGain();g2.gain.value=.25;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
    o.connect(g);o2.connect(g2);g2.connect(g);g.connect(master);o.start(t);o2.start(t);o.stop(t+dur+.05);o2.stop(t+dur+.05)}
  return {
    unlock(){init();if(ac&&ac.state==='suspended')ac.resume()},
    set on(v){on=v},get on(){return on},
    turn(n){note(SC[n%SC.length]+12,0,.13,.9,'triangle')},
    nope(){note(-5,0,.08,.25,'triangle')},
    step(i){note(SC[i%5]+24,0,.035,.25)},
    solve(){[0,4,7,12,16].forEach((s,i)=>note(s+12,i*.09,.12,1.6,'triangle'))},
    lit(){[7,12,16,19,24].forEach((s,i)=>note(s+12,i*.12,.1,2.2))},
    tick(dt){if(!ac||!on)return;musicT-=dt;if(musicT<=0){musicT=1.8+Math.random()*2.6;const r=Math.floor(Math.random()*SC.length);note(SC[r],0,.045,2.6);if(Math.random()<.4)note(SC[(r+2)%SC.length],.35,.03,2.4)}}
  };
}

/* ================= game ================= */
window.HA_GAMES.lantern={title:'Lantern Path',start(box,api){
  api=api||{};
  if(!document.getElementById('lp-css')){const s=document.createElement('style');s.id='lp-css';s.textContent=CSS;document.head.appendChild(s)}
  const KEY='heights-lantern-v1';
  let save={best:{},snd:1,seen:{}};
  try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&typeof v==='object')save=Object.assign(save,v)}catch(e){}
  for(const k of Object.keys(save.best))if(/^\d+$/.test(k)){save.best['p'+k]=save.best['p'+k]||save.best[k];delete save.best[k]}
  const bestOf=i=>save.best[LEVELS[i].id];
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
  const audio=makeAudio();audio.on=!!save.snd;

  box.innerHTML='';
  const root=document.createElement('div');root.className='lp';box.appendChild(root);
  root.innerHTML=`<canvas></canvas>
  <div class="bar top"><button class="ib" id="lp-menu" aria-label="Levels">${ICON.grid}</button><div class="chip" id="lp-title"></div><div class="sp"></div><div class="chip" id="lp-moves"></div><button class="ib" id="lp-snd" aria-label="Sound"></button></div>
  <div class="bar bot"><button class="pb" id="lp-undo">${ICON.undo}<span>Undo</span></button><button class="pb" id="lp-hint">${ICON.hint}<span>Hint</span></button><button class="pb" id="lp-reset">${ICON.redo}<span>Restart</span></button></div>
  <div class="toast" id="lp-toast"></div><div class="chname" id="lp-ch"></div>
  <div class="ov" id="lp-ov"><div class="card" id="lp-card"></div></div>`;
  const $=id=>root.querySelector('#'+id);
  const cv=root.querySelector('canvas'),cx=cv.getContext('2d');
  root.addEventListener('contextmenu',e=>e.preventDefault());
  root.addEventListener('selectstart',e=>e.preventDefault());

  let W=0,H=0,DPR=1;
  function resize(){const r=root.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);DPR=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);fit()}
  const ro=new ResizeObserver(resize);ro.observe(root);

  /* ----- level state ----- */
  let L=null,lvIdx=0,cells=[],moves=0,undo=[],solved=false,hinted=false,walker=null,lit=0,hintCell=-1,hintT=0,parts=[],litT=0,winShown=false;
  let TW=80,ZH=30,OX=0,OY=0;
  const P=(x,y,z)=>[OX+(x-y)*TW/2,OY+(x+y)*TW/4-z*ZH];
  const pal=()=>PAL[L?L.ch:0];

  function loadLevel(i){
    lvIdx=clamp(i,0,LEVELS.length-1);const D=LEVELS[lvIdx];
    L={type:D.type,id:D.id,w:D.w||3,h:D.h||3,start:D.start,goal:D.goal,par:D.par,sol:D.sol,ch:D.ch,src:D.src,targets:D.targets};
    if(D.type==='beam')L.goal=D.targets[0];
    let src=D.cells;
    if(D.type==='tower'){ // a small round island with the tower in the middle
      src=[['tree',0],['tree2',0],['bush',0],['flowers',0],['F',0,0,0,0,'base'],['flowers',0],['tree',0],['rock',0],['F',0,0,0,0,'door']];
      L.rings=D.st.map((v,k)=>({s:v,turn:v,disp:v*Math.PI/3,lift:0,wob:0}));L.links=D.links.slice()}
    cells=src.map((c,k)=>{const x=k%L.w,y=(k/L.w)|0;const rnd=hash(k*977+lvIdx*131);
      if(!c)return {x,y,void:1};
      if(typeof c[0]==='string'&&(BASE[c[0]]||BEAMT.has(c[0])))return {x,y,t:c[0],h:c[1],r:c[2],rot:!!c[3],g:c[4]||0,kind:c[5]||'',disp:c[2]*Math.PI/2,turn:c[2],lift:0,rnd,wob:0};
      return {x,y,deco:c[0],h:c[1],rnd}});
    moves=0;undo=[];solved=false;hinted=false;walker=null;lit=0;litT=0;hintCell=-1;parts=[];winShown=false;reached=new Set();beam=null;
    if(L.type==='path')reached=reach();if(L.type==='beam')beam=traceBeam();
    root.classList.toggle('night',!!pal().night);
    root.style.background=pal().sky[2];
    fit();hud();
    const chFirst=LEVELS.findIndex(l=>l.ch===L.ch);
    if(lvIdx===chFirst&&!save.seen['c'+L.ch]&&!$('lp-ov').classList.contains('on')){save.seen['c'+L.ch]=1;persist();showChapter()}
    if(TIPS[L.id]!=null&&!save.seen['t'+L.id]&&!$('lp-ov').classList.contains('on')){save.seen['t'+L.id]=1;persist();setTimeout(()=>toast(TIPS[L.id],5200),lvIdx===chFirst?2200:400)}
    if(lvIdx===0&&!bestOf(0)&&!$('lp-ov').classList.contains('on'))setTimeout(()=>{if(!moves&&!solved&&lvIdx===0)showHint(true)},2600);
  }
  function fit(){if(!L)return;
    // bounds with unit TW
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const zr=.38;
    for(const c of cells){if(c.void)continue;const top=(c.h||0)+(c.t==='S'?1:0)+(c.deco&&c.deco.startsWith('tree')?1.4:0)+(c.kind==='goal'?1.6:0);
      for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){const X=c.x+a,Y=c.y+b;const sx=(X-Y)/2,syT=(X+Y)/4-top*zr,syB=(X+Y)/4+1.4*zr;x0=Math.min(x0,sx);x1=Math.max(x1,sx);y0=Math.min(y0,syT);y1=Math.max(y1,syB)}}
    if(L.type==='tower')y0=Math.min(y0,3/4-(L.rings.length*RING_H+2.2)*zr);
    const top=Math.max(70,H*.1),bot=Math.max(92,H*.12);const aw=W-32,ah=H-top-bot;
    TW=Math.max(8,Math.min(aw/(x1-x0),ah/(y1-y0),150));ZH=TW*zr;
    OX=W/2-(x0+x1)/2*TW;OY=top+ah/2-(y0+y1)/2*TW}

  /* ----- rules on live state ----- */
  const cellAt=(x,y)=>x<0||y<0||x>=L.w||y>=L.h?null:cells[y*L.w+x];
  function route(){ // BFS start->goal, returns index list or null
    if(L.type!=='path')return null;
    const s=L.start,prev=new Map([[s,-1]]);const q=[s];
    while(q.length){const i=q.shift();if(i===L.goal){const out=[];let k=i;while(k!==-1){out.unshift(k);k=prev.get(k)}return out}
      const c=cells[i];for(const d of opens(c.t,c.r)){const n=cellAt(c.x+DX[d],c.y+DY[d]);if(!n||!n.t)continue;const ni=n.y*L.w+n.x;if(prev.has(ni))continue;
        if(!opens(n.t,n.r).includes((d+2)%4)||edgeH(c,d)!==edgeH(n,(d+2)%4))continue;prev.set(ni,i);q.push(ni)}}
    return null}
  function reach(){ // cells connected to start (for the soft glow on finished path pieces)
    if(L.type!=='path')return new Set();
    const s=L.start,seen=new Set([s]);const q=[s];
    while(q.length){const i=q.shift();const c=cells[i];for(const d of opens(c.t,c.r)){const n=cellAt(c.x+DX[d],c.y+DY[d]);if(!n||!n.t)continue;const ni=n.y*L.w+n.x;if(seen.has(ni))continue;
      if(!opens(n.t,n.r).includes((d+2)%4)||edgeH(c,d)!==edgeH(n,(d+2)%4))continue;seen.add(ni);q.push(ni)}}
    return seen}
  let reached=new Set();
  function members(i){const c=cells[i];if(!c.g)return [i];return cells.map((d,k)=>d.g===c.g?k:-1).filter(k=>k>=0)}
  function turnUnit(i,dir){for(const k of members(i)){const c=cells[k];c.turn+=dir;c.r=((c.turn%4)+4)%4;c.lift=1}}
  function tap(i){
    if(solved)return;const c=cells[i];
    if(!c.rot){c.wob=1;audio.nope();return}
    turnUnit(i,1);moves++;undo.push(i);audio.turn(moves);hintCell=-1;
    hud();checkSolved()}
  function checkSolved(){
    if(L.type==='path'){reached=reach();const r=route();if(r){solved=true;setTimeout(()=>startWalk(r),380)}}
    else if(L.type==='beam'){beam=traceBeam();if(L.targets.every(i=>beam.lit.has(i))){solved=true;setTimeout(()=>{audio.solve();setTimeout(()=>{const g=cells[L.goal];arrive(...P(g.x+.5,g.y+.5,g.h+1.25))},500)},350)}}
    else if(L.rings.every(r=>r.s===0)){solved=true;setTimeout(startClimb,450)}}
  function doUndo(){if(solved||!undo.length)return;const i=undo.pop();if(L.type==='tower')turnRing(i,-1);else turnUnit(i,-1);moves=Math.max(0,moves-1);audio.turn(moves);
    if(L.type==='path')reached=reach();if(L.type==='beam')beam=traceBeam();hud()}
  // sunbeam: follow the light from the sun stone
  let beam=null;
  function traceBeam(){const s=cells[L.src];let x=s.x,y=s.y,d=s.r;const pts=[[x+.5,y+.5]];const lit=new Set();const seen=new Set();let end=null;
    for(let k=0;k<300;k++){const nx=x+DX[d],ny=y+DY[d];const n=cellAt(nx,ny);
      if(!n||n.void){end=[x+.5+DX[d]*1.6,y+.5+DY[d]*1.6];break}
      if(n.deco&&n.deco!=='flowers'||n.t==='W'||n.t==='SRC'){end=[x+.5+DX[d]*.5,y+.5+DY[d]*.5];break}
      const key=(ny*L.w+nx)*4+d;if(seen.has(key)){end=[nx+.5,ny+.5];break}seen.add(key);x=nx;y=ny;
      if(n.t==='M'){const nd=mirror(n.r,d);pts.push([x+.5,y+.5]);if(nd<0){end=null;break}d=nd}
      else if(n.t==='CRY')lit.add(ny*L.w+nx)}
    if(end)pts.push(end);return {pts,lit,off:!!end&&!cellAt(Math.floor(end[0]),Math.floor(end[1]))}}
  // tower: a tap spins a ring one sixth of a turn; gears turn the neighbour the other way
  function turnRing(k,dir){const rs=L.rings;const sp=(r,d)=>{r.turn+=d;r.s=((r.turn%6)+6)%6;r.lift=1};sp(rs[k],dir);
    if(k>0&&L.links[k-1])sp(rs[k-1],-dir);if(k<rs.length-1&&L.links[k])sp(rs[k+1],-dir)}
  function tapRing(k){if(solved)return;turnRing(k,1);moves++;undo.push(k);audio.turn(moves);hintCell=-1;hud();checkSolved()}
  function towerFirstMove(){const n=L.rings.length,links=L.links;const st=L.rings.map(r=>r.s);const key=a=>a.join('');const goal='0'.repeat(n);
    const mv=(a,k)=>{const b=a.slice();b[k]=(b[k]+1)%6;if(k>0&&links[k-1])b[k-1]=(b[k-1]+5)%6;if(k<n-1&&links[k])b[k+1]=(b[k+1]+5)%6;return b};
    const prev=new Map([[key(st),null]]);const q=[st];while(q.length){const a=q.shift();const ka=key(a);if(ka===goal){let k=ka,first=-1;while(prev.get(k)){first=prev.get(k).m;k=prev.get(k).p}return first}
      for(let k=0;k<n;k++){const b=mv(a,k),kb=key(b);if(!prev.has(kb)){prev.set(kb,{p:ka,m:k});q.push(b)}}}return -1}
  function restart(){if(walker&&!winShown&&solved)return;loadLevel(lvIdx);reached=reach()}
  function showHint(free){if(solved)return;
    if(L.type==='tower'){const k=towerFirstMove();if(k>=0){hintCell=k;hintT=2.6;if(!free&&!hinted){hinted=true;hud()}}return}
    // first stone whose turn differs from the stored solution
    for(let i=0;i<cells.length;i++){const c=cells[i];if(!c.t||!c.rot||L.sol[i]==null)continue;if(!sameRot(c,c.r,L.sol[i])){hintCell=i;hintT=2.6;if(!free&&!hinted){hinted=true;hud()}return}}
    toast(L.type==='beam'?'Every mirror on the main beam looks right. Try the ones off to the side.':'Every stone on the main path looks right. Try the stones off to the side.',3000)}

  /* ----- walking ----- */
  function startWalk(rt){audio.solve();
    const pts=[];const ctr=i=>{const c=cells[i];return [c.x+.5,c.y+.5,c.t==='S'?c.h+.5:c.h]};
    for(let k=0;k<rt.length;k++){pts.push(ctr(rt[k]));if(k<rt.length-1){const a=cells[rt[k]],b=cells[rt[k+1]];let d=0;for(;d<4;d++)if(a.x+DX[d]===b.x&&a.y+DY[d]===b.y)break;pts.push([a.x+.5+DX[d]*.5,a.y+.5+DY[d]*.5,edgeH(a,d)])}}
    // stand a little inside the arch, end just before the lantern post
    walker={pts,seg:0,t:0,x:pts[0][0],y:pts[0][1],z:pts[0][2],face:1,step:0,done:false,cell:rt[0],route:rt}}
  function walkTick(dt){if(!walker||walker.done)return;const w=walker;let move=dt*1.55;
    while(move>0&&w.seg<w.pts.length-1){const a=w.pts[w.seg],b=w.pts[w.seg+1];const len=Math.hypot(b[0]-a[0],b[1]-a[1],(b[2]-a[2])*.45)||.001;const left=(1-w.t)*len;
      if(move>=left){move-=left;w.seg++;w.t=0}else{w.t+=move/len;move=0}}
    if(w.seg>=w.pts.length-1){const e=w.pts[w.pts.length-1];w.x=e[0];w.y=e[1];w.z=e[2];w.done=true;if(L.type==='tower'){const tp=towerTop();arrive(tp[0],tp[1])}else{const g=cells[L.goal];arrive(...P(g.x+.5,g.y+.5,g.h+1.25))}return}
    const a=w.pts[w.seg],b=w.pts[w.seg+1];w.x=lerp(a[0],b[0],w.t);w.y=lerp(a[1],b[1],w.t);w.z=lerp(a[2],b[2],w.t);
    const sxd=(b[0]-a[0])-(b[1]-a[1]);if(Math.abs(sxd)>.01)w.face=sxd>0?1:-1;
    if(w.route)w.cell=w.route[Math.min(w.route.length-1,Math.floor((w.seg+1)/2))];
    w.step+=dt*9;if(Math.floor(w.step/Math.PI)!==Math.floor((w.step-dt*9)/Math.PI))audio.step(Math.floor(w.step/Math.PI))}
  function startClimb(){audio.solve();const n=L.rings.length;const pts=[[2.75,2.75,0],[2.05,2.05,0]];
    for(let k=0;k<n;k++){const d=.42*(1-k*.04)/1+.06;pts.push([1.5+d,1.5+d,k*RING_H]);pts.push([1.5+d,1.5+d,(k+1)*RING_H])}
    pts.push([1.5+.3,1.5+.05,n*RING_H]);walker={pts,seg:0,t:0,x:pts[0][0],y:pts[0][1],z:0,face:-1,step:0,done:false,cell:-1}}
  function arrive(sx,sy){lit=1;litT=0;audio.lit();
    for(let k=0;k<46;k++){const a=Math.random()*Math.PI*2,s=40+Math.random()*120;parts.push({x:sx,y:sy,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,l:1.6+Math.random(),c:pick(pal().flower)})}
    const stars=starsFor();const prev=save.best[L.id];
    if(!prev||stars>prev.s||(stars===prev.s&&moves<prev.m))save.best[L.id]={s:Math.max(stars,prev?prev.s:0),m:prev?Math.min(prev.m,moves):moves};
    persist();report();setTimeout(()=>showWin(stars),1100)}
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  function starsFor(){let s=moves<=L.par?3:moves<=L.par+Math.ceil(L.par*.5)+1?2:1;if(hinted)s=Math.min(s,2);return s}
  function totals(){let s=0,n=0;for(const k in save.best){s+=save.best[k].s;n++}return {stars:s,levels:n}}
  function report(){try{api.submit&&api.submit(totals())}catch(e){}}

  /* ----- HUD + overlays ----- */
  function hud(){if(!L)return;const ch=CHAPTERS[L.ch];const n=lvIdx-LEVELS.findIndex(l=>l.ch===L.ch)+1;
    $('lp-title').innerHTML=`${L.ch+1}-${n}<small>${KIND[L.type]}</small>`;
    $('lp-moves').innerHTML=`${moves}<small>moves · par ${L.par}</small>`;
    $('lp-snd').innerHTML=audio.on?ICON.snd:ICON.mute;$('lp-snd').setAttribute('aria-label',audio.on?'Sound on':'Sound off')}
  let toastT=0;function toast(msg,ms=2600){const t=$('lp-toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)}
  function showChapter(){const e=$('lp-ch');e.innerHTML=`${CHAPTERS[L.ch].n}<small>${CHAPTERS[L.ch].d}</small>`;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2300)}
  function overlay(html,low){$('lp-card').innerHTML=html;$('lp-ov').classList.toggle('low',!!low);$('lp-ov').classList.add('on');root.classList.add('menu')}
  function closeOv(){$('lp-ov').classList.remove('on');root.classList.remove('menu')}
  const starHtml=n=>'★'.repeat(n)+'<i>'+'★'.repeat(3-n)+'</i>';
  function showWin(stars){winShown=true;const last=lvIdx===LEVELS.length-1;const t=totals();
    const nextCh=!last&&LEVELS[lvIdx+1].ch!==L.ch;
    overlay(`<h2>${last?'Every lantern is lit':{path:'Path found',beam:'Garden lit',tower:'Tower climbed'}[L.type]}</h2><div class="stars">${starHtml(stars)}</div>
      <p>${moves} moves · par ${L.par}${hinted?' · hint used':''}</p>
      <p style="margin-top:-6px;opacity:.75">${stars<3?(hinted?'Solve it without a hint for all three stars.':'Match par for all three stars.'):'Perfect.'} ${t.stars} of ${LEVELS.length*3} stars so far.</p>
      ${last?'':`<button class="big" data-a="next">${nextCh?'On to '+CHAPTERS[L.ch+1].n:'Next puzzle'}</button>`}
      <button class="big alt" data-a="replay">Play again</button><button class="big alt" data-a="levels">All puzzles</button>`,true)}
  function showLevels(){const t=totals();let html=`<h2>Lantern Path</h2><p style="margin:2px 0 4px">${t.stars} of ${LEVELS.length*3} stars</p>`;
    CHAPTERS.forEach((ch,ci)=>{html+=`<div class="ch"><b>${ch.n}</b><span>${ch.d}</span></div><div class="row">`;
      LEVELS.forEach((lv,i)=>{if(lv.ch!==ci)return;const b=bestOf(i);const open=i===0||bestOf(i-1)||b;const p=PAL[ci];
        html+=`<button class="lv${i===lvIdx?' cur':''}" data-l="${i}" ${open?'':'disabled'} style="background:linear-gradient(160deg,${p.sky[1]},${p.sky[2]});${p.night?'color:#fff':''}" aria-label="${KIND[lv.type]} ${i-LEVELS.findIndex(l=>l.ch===ci)+1}">${i-LEVELS.findIndex(l=>l.ch===ci)+1}<span class="ty">${{path:'Path',beam:'Sunbeam',tower:'Tower'}[lv.type]}</span><small>${b?'★'.repeat(b.s):'&nbsp;'}</small></button>`});
      html+='</div>'});
    html+=`<button class="big" data-a="close">Back to the puzzle</button>`;overlay(html)}
  function showTitle(){const t=totals();const next=firstOpen();
    overlay(`<h1>Lantern Path</h1><p>Turn stones, mirrors and tower rings to light the way home for the little lantern keeper.</p>
      <button class="big" data-a="play">${t.levels?'Continue':'Play'}</button><button class="big alt" data-a="levels">Choose a puzzle</button>
      <p style="margin:12px 0 0;font-size:14px;opacity:.7">${t.levels?`${t.stars} of ${LEVELS.length*3} stars · ${t.levels} of ${LEVELS.length} puzzles`:`${LEVELS.length} puzzles across three times of day`}</p>`,true);
    loadLevel(next)}
  function firstOpen(){for(let i=0;i<LEVELS.length;i++)if(!bestOf(i))return i;return LEVELS.length-1}
  $('lp-card').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audio.unlock();
    if(b.dataset.l!=null){closeOv();loadLevel(+b.dataset.l);reached=reach();return}
    const a=b.dataset.a;
    if(a==='play'){closeOv();loadLevel(lvIdx);reached=reach()}
    else if(a==='close'){closeOv();reached=reach()}
    else if(a==='next'){closeOv();loadLevel(lvIdx+1);reached=reach()}
    else if(a==='replay'){closeOv();loadLevel(lvIdx);reached=reach()}
    else if(a==='levels')showLevels()});
  $('lp-menu').onclick=()=>{audio.unlock();showLevels()};
  $('lp-undo').onclick=()=>{audio.unlock();doUndo()};
  $('lp-reset').onclick=()=>{audio.unlock();restart()};
  $('lp-hint').onclick=()=>{audio.unlock();showHint(false)};
  $('lp-snd').onclick=()=>{audio.unlock();audio.on=!audio.on;save.snd=audio.on?1:0;persist();hud()};

  /* ----- input ----- */
  let down=null;
  cv.addEventListener('pointerdown',e=>{audio.unlock();down={x:e.clientX,y:e.clientY,t:performance.now()}});
  cv.addEventListener('pointerup',e=>{if(!down)return;const r=cv.getBoundingClientRect();const mx=e.clientX-r.left,my=e.clientY-r.top;
    const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(moved>18||!L||$('lp-ov').classList.contains('on'))return;
    if(L.type==='tower'){const k=pickRing(mx,my);if(k>=0)tapRing(k);return}
    const i=pickCell(mx,my);if(i>=0)tap(i)});
  cv.addEventListener('pointercancel',()=>down=null);
  function pickCell(mx,my){
    const order=cells.map((c,i)=>i).filter(i=>cells[i].t||cells[i].deco).sort((a,b)=>depth(cells[b])-depth(cells[a]));
    for(const i of order){const c=cells[i];const top=topZ(c);const poly=[P(c.x,c.y,top),P(c.x+1,c.y,top),P(c.x+1,c.y+1,top),P(c.x+1,c.y+1,-.3),P(c.x,c.y+1,-.3),P(c.x,c.y+1,top)];
      if(inPoly(mx,my,poly))return c.t?i:-1}
    // forgiving fallback for fingers: nearest turning stone
    let best=-1,bd=TW*.45;cells.forEach((c,i)=>{if(!c.t||!c.rot)return;const [sx,sy]=P(c.x+.5,c.y+.5,topZ(c));const d=Math.hypot(sx-mx,sy-my);if(d<bd){bd=d;best=i}});return best}
  const depth=c=>c.x+c.y+c.x*.001;
  const topZ=c=>c.t==='S'?c.h+1:c.h||0;
  const RING_H=1.25;
  function inPoly(x,y,p){let ins=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,yi]=p[i],[xj,yj]=p[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))ins=!ins}return ins}

  /* ================= drawing ================= */
  function poly(pts,fill,stroke,lw){cx.beginPath();cx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)cx.lineTo(pts[i][0],pts[i][1]);cx.closePath();if(fill){cx.fillStyle=fill;cx.fill()}if(stroke){cx.strokeStyle=stroke;cx.lineWidth=lw||1;cx.stroke()}}
  function block(x,y,z0,z1,top,opt={}){const pl=pal();
    const lf=opt.left||shade(top,pl.night?-.2:-.1),rt=opt.right||shade(top,pl.night?-.36:-.24);
    poly([P(x,y+1,z1),P(x+1,y+1,z1),P(x+1,y+1,z0),P(x,y+1,z0)],lf);
    poly([P(x+1,y,z1),P(x+1,y+1,z1),P(x+1,y+1,z0),P(x+1,y,z0)],rt);
    poly([P(x,y,z1),P(x+1,y,z1),P(x+1,y+1,z1),P(x,y+1,z1)],top);
    // light edge where top meets the sides
    cx.beginPath();const a=P(x,y+1,z1),b=P(x+1,y+1,z1),c=P(x+1,y,z1);cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.lineTo(c[0],c[1]);cx.strokeStyle=rgba('#ffffff',pl.night?.18:.5);cx.lineWidth=Math.max(1,TW*.018);cx.stroke()}
  // local tile coords (u,v in -.5..+.5) rotated by ang, lifted to z
  const L2W=(c,u,v,ang,z)=>{const cs=Math.cos(ang),sn=Math.sin(ang);return P(c.x+.5+u*cs-v*sn,c.y+.5+u*sn+v*cs,z)};
  const rot2=(u,v,ang)=>{const cs=Math.cos(ang),sn=Math.sin(ang);return [u*cs-v*sn,u*sn+v*cs]};
  function prism(c,quad,ang,z0,z1,col){const pl=pal();
    const w=quad.map(([u,v])=>{const [a,b]=rot2(u,v,ang);return [c.x+.5+a,c.y+.5+b]});
    const cxm=w.reduce((s,p)=>s+p[0],0)/4,cym=w.reduce((s,p)=>s+p[1],0)/4;
    const faces=[];for(let i=0;i<4;i++){const p=w[i],q=w[(i+1)%4];const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;let nx=q[1]-p[1],ny=-(q[0]-p[0]);if(nx*(mx-cxm)+ny*(my-cym)<0){nx=-nx;ny=-ny}
      const vis=nx+ny;if(vis<=0.0001)continue;const len=Math.hypot(nx,ny);const lit=(ny-nx*.6)/len;faces.push({p,q,d:mx+my,lit})}
    faces.sort((a,b)=>a.d-b.d);
    for(const f of faces){const col2=shade(col,f.lit>0?(pl.night?-.18:-.08):(pl.night?-.36:-.24));poly([P(f.p[0],f.p[1],z1),P(f.q[0],f.q[1],z1),P(f.q[0],f.q[1],z0),P(f.p[0],f.p[1],z0)],col2)}
    poly(w.map(p=>P(p[0],p[1],z1)),col)}
  function ellipseTop(c,u,v,r,z,fill,stroke,lw,ang=0){cx.beginPath();for(let k=0;k<=28;k++){const a=k/28*Math.PI*2;const p=L2W(c,u+Math.cos(a)*r,v+Math.sin(a)*r,ang,z);k?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1])}cx.closePath();if(fill){cx.fillStyle=fill;cx.fill()}if(stroke){cx.strokeStyle=stroke;cx.lineWidth=lw;cx.stroke()}}
  function pathTop(c,ang,z,col,edge,hw){ // strips from centre to open edges
    const dirs=BASE[c.t];const w=hw;
    const strip=(d,ww,fill)=>{const ex=DX[d]*.5,ey=DY[d]*.5,px=-DY[d]*ww,py=DX[d]*ww;poly([L2W(c,px,py,ang,z),L2W(c,ex+px,ey+py,ang,z),L2W(c,ex-px,ey-py,ang,z),L2W(c,-px,-py,ang,z)],fill)};
    for(const d of dirs)strip(d,w+.035,edge);ellipseTop(c,0,0,w+.035,z,edge);
    for(const d of dirs)strip(d,w,col);ellipseTop(c,0,0,w,z,col)}

  function drawUnder(c){const pl=pal();const d=.9+c.rnd*1.4;const tip=[c.x+.5+(c.rnd-.5)*.3,c.y+.5+(hash(c.rnd*1e6)-.5)*.3];
    const z0=-.35;const T=P(tip[0],tip[1],z0-d);
    poly([P(c.x,c.y+1,z0),P(c.x+1,c.y+1,z0),T],shade(pl.rock,-.05));
    poly([P(c.x+1,c.y,z0),P(c.x+1,c.y+1,z0),T],pl.rockDark);
    // mossy drip
    if(c.rnd>.7){const a=P(c.x+.3,c.y+1,z0),b=P(c.x+.3+.08,c.y+1,z0-.35-c.rnd*.4);cx.strokeStyle=rgba(pl.leaf[1],.7);cx.lineWidth=TW*.03;cx.lineCap='round';cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke()}}

  function drawCell(c,i,t){const pl=pal();
    if(c.deco){block(c.x,c.y,-.35,c.h,pl.grass,{left:pl.soil,right:shade(pl.soil,-.18)});drawDeco(c,t);return}
    if(BEAMT.has(c.t)){drawBeamCell(c,i,t);return}
    const lift=c.lift*0.12;const ang=c.disp;let z=c.h+lift*Math.sin(Math.min(1,c.lift)*Math.PI);
    if(c.wob>0){z+=Math.sin(c.wob*Math.PI*3)*.04*c.wob}
    const isPad=c.t==='E';
    block(c.x,c.y,-.35,c.h,c.rot?pl.stone:pl.fixed);
    const onPath=reached.has(i);
    const pathCol=onPath?pl.pathLit:pl.path;
    if(c.rot){ // turning stone: disc + notches
      ellipseTop(c,0,0,.47,c.h+.002,shade(pl.ring,pl.night?-.1:.15));
      ellipseTop(c,0,0,.44,z+.02,pl.disc,rgba(pl.ring,.9),Math.max(1,TW*.02),ang);
      for(let k=0;k<4;k++){const a=ang+k*Math.PI/2+Math.PI/4;const u=Math.cos(a)*.38,v=Math.sin(a)*.38;const p=P(c.x+.5+u,c.y+.5+v,z+.02);cx.fillStyle=pl.ring;cx.beginPath();cx.arc(p[0],p[1],Math.max(1.5,TW*.022),0,7);cx.fill()}
    }
    if(c.t==='S'){
      const steps=[];for(let k=0;k<4;k++)steps.push({k,v0:.5-(k+1)/4,v1:.5-k/4});
      const ss=steps.map(s=>{const [a,b]=rot2(0,(s.v0+s.v1)/2,ang);return {...s,d:a+b}}).sort((a,b)=>a.d-b.d);
      for(const s of ss){const zt=z+(s.k+1)/4;prism(c,[[-.4,s.v0],[.4,s.v0],[.4,s.v1],[-.4,s.v1]],ang,z,zt,onPath?pl.pathLit:shade(pl.path,-.02))}
    } else if(isPad){
      pathTop(c,ang,z+.025,pathCol,pl.pathEdge,.2);
      ellipseTop(c,0,0,.33,z+.03,pl.pathEdge);ellipseTop(c,0,0,.3,z+.035,pathCol);
    } else pathTop(c,ang,z+.025,pathCol,pl.pathEdge,.17);
    if(c.g){const gz=c.t==='S'?z+.55:z+.04;const p=L2W(c,0,0,ang,gz);const s=TW*.075;
      cx.fillStyle=rgba('#000000',.12);cx.beginPath();cx.ellipse(p[0],p[1]+s*.3,s*1.1,s*.5,0,0,7);cx.fill();
      poly([[p[0],p[1]-s*1.6],[p[0]+s,p[1]-s*.6],[p[0],p[1]+s*.2],[p[0]-s,p[1]-s*.6]],GEM[c.g]);
      poly([[p[0],p[1]-s*1.6],[p[0]+s,p[1]-s*.6],[p[0],p[1]-s*.6]],shade(GEM[c.g],.35))}
    if(i===hintCell&&hintT>0){const a=.35+.35*Math.sin(t*8);ellipseTop(c,0,0,.5,topZ(c)+.05,null,rgba(pl.night?'#ffe08f':'#ffffff',a+.2),TW*.05)}
    if(c.kind==='start')drawArch(c);
    if(c.kind==='goal')drawBeacon(c,t)}


  /* ----- sunbeam pieces ----- */
  function drawBeamCell(c,i,t){const pl=pal();
    if(c.t==='W'){block(c.x,c.y,-.35,0,pl.grass,{left:pl.soil,right:shade(pl.soil,-.18)});// a trimmed hedge that stops the light
      const q=.08;prism(c,[[-.5+q,-.5+q],[.5-q,-.5+q],[.5-q,.5-q],[-.5+q,.5-q]],0,0,.5,pl.leaf[1]);
      for(let k=0;k<5;k++){const p=P(c.x+.25+hash(k*7+c.x*3+c.y*5)*.5,c.y+.25+hash(k*11+c.x+c.y*7)*.5,.5);cx.fillStyle=k%2?pl.leaf[0]:shade(pl.leaf[0],.12);cx.beginPath();cx.ellipse(p[0],p[1],TW*.09,TW*.05,0,0,7);cx.fill()}
      if(pl.night||c.rnd>.5){const p=P(c.x+.5,c.y+.5,.5);cx.fillStyle=pl.flower[Math.floor(c.rnd*3)];for(let k=0;k<3;k++){cx.beginPath();cx.arc(p[0]+(k-1)*TW*.08,p[1]-TW*.02+(k%2)*TW*.03,TW*.022,0,7);cx.fill()}}
      return}
    if(c.t==='F'){block(c.x,c.y,-.35,c.h,c.kind==='base'?shade(pl.fixed,-.03):pl.fixed);
      if(c.kind==='door'){for(let k=0;k<3;k++){const q=1.2-k*.29;ellipseTop({x:1,y:1},q,q,.12,c.h+.01,shade(pl.path,0),pl.pathEdge,1)}}
      return}
    block(c.x,c.y,-.35,c.h,c.rot?pl.stone:pl.fixed);
    const lift=c.lift*0.12;const ang=c.disp;let z=c.h+lift*Math.sin(Math.min(1,c.lift)*Math.PI);if(c.wob>0)z+=Math.sin(c.wob*Math.PI*3)*.04*c.wob;
    if(c.t==='M'){
      if(c.rot){ellipseTop(c,0,0,.47,c.h+.002,shade(pl.ring,pl.night?-.1:.15));ellipseTop(c,0,0,.44,z+.02,pl.disc,rgba(pl.ring,.9),Math.max(1,TW*.02),ang)}
      else ellipseTop(c,0,0,.3,z+.02,shade(pl.fixed,-.08));
      // standing pane, glass on one side
      const a=L2W(c,-.34,.34,ang,0),b=L2W(c,.34,-.34,ang,0);const zb=z+.04,zt=z+.68;
      const A0=L2W(c,-.34,.34,ang,zb),B0=L2W(c,.34,-.34,ang,zb),A1=L2W(c,-.34,.34,ang,zt),B1=L2W(c,.34,-.34,ang,zt);
      const nx=Math.cos(ang)-Math.sin(ang),ny=Math.sin(ang)+Math.cos(ang);const front=nx+ny>0;
      poly([A0,B0,B1,A1],front?(pl.night?'#bfe6ff':'#cdeefa'):shade(pl.trunk,.15));
      if(front){const m0=L2W(c,-.2,.2,ang,zb+.08),m1=L2W(c,-.08,.08,ang,zb+.08),m2=L2W(c,-.08,.08,ang,zt-.06),m3=L2W(c,-.2,.2,ang,zt-.06);poly([m0,m1,m2,m3],'rgba(255,255,255,.6)')}
      else{cx.strokeStyle=shade(pl.trunk,-.1);cx.lineWidth=Math.max(1,TW*.012);for(let k=1;k<4;k++){const p=L2W(c,-.34+k*.17,.34-k*.17,ang,zb),q=L2W(c,-.34+k*.17,.34-k*.17,ang,zt);cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1]);cx.stroke()}}
      cx.strokeStyle=shade(pl.trunk,-.05);cx.lineWidth=Math.max(1.5,TW*.03);cx.lineJoin='round';cx.beginPath();cx.moveTo(A0[0],A0[1]);cx.lineTo(A1[0],A1[1]);cx.lineTo(B1[0],B1[1]);cx.lineTo(B0[0],B0[1]);cx.stroke();
      if(c.g){const p=L2W(c,0,0,ang,zt+.12);const s=TW*.07;poly([[p[0],p[1]-s*1.6],[p[0]+s,p[1]-s*.6],[p[0],p[1]+s*.2],[p[0]-s,p[1]-s*.6]],GEM[c.g])}}
    else if(c.t==='SRC'){prism(c,[[-.2,-.2],[.2,-.2],[.2,.2],[-.2,.2]],0,c.h,c.h+.16,shade(pl.fixed,-.06));
      const o=P(c.x+.5,c.y+.5,c.h+.36);const r=TW*.15*(1+.05*Math.sin(t*3));const gr=cx.createRadialGradient(o[0],o[1],0,o[0],o[1],r*3.4);gr.addColorStop(0,'rgba(255,236,170,.8)');gr.addColorStop(1,'rgba(255,214,120,0)');cx.fillStyle=gr;cx.beginPath();cx.arc(o[0],o[1],r*3.4,0,7);cx.fill();
      for(let k=0;k<8;k++){const an=k/8*6.283+t*.5;cx.strokeStyle='rgba(255,226,140,.7)';cx.lineWidth=Math.max(1.5,TW*.025);cx.lineCap='round';cx.beginPath();cx.moveTo(o[0]+Math.cos(an)*r*1.35,o[1]+Math.sin(an)*r*1.35);cx.lineTo(o[0]+Math.cos(an)*r*1.9,o[1]+Math.sin(an)*r*1.9);cx.stroke()}
      cx.fillStyle='#ffe38a';cx.beginPath();cx.arc(o[0],o[1],r,0,7);cx.fill();cx.fillStyle='#fff8dc';cx.beginPath();cx.arc(o[0]-r*.3,o[1]-r*.3,r*.4,0,7);cx.fill()}
    else if(c.t==='CRY'){const on=beam&&beam.lit.has(i);
      if(c.kind==='goal'){drawBeacon({...c,r:0},t);return}
      prism(c,[[-.14,-.14],[.14,-.14],[.14,.14],[-.14,.14]],0,c.h,c.h+.1,shade(pl.fixed,-.08));
      const o=P(c.x+.5,c.y+.5,c.h+.1);const h=TW*.38,w=TW*.13;const bob=on?Math.sin(t*2+c.rnd*6)*TW*.02:0;const y=o[1]-h*.55-bob;
      if(on){const gr=cx.createRadialGradient(o[0],y,0,o[0],y,TW*.5);gr.addColorStop(0,'rgba(255,224,140,.7)');gr.addColorStop(1,'rgba(255,224,140,0)');cx.fillStyle=gr;cx.beginPath();cx.arc(o[0],y,TW*.5,0,7);cx.fill()}
      const col=on?'#ffd45c':(pl.night?'#c9bdf0':'#e6dcf5');
      poly([[o[0],y-h*.5],[o[0]+w,y],[o[0],y+h*.5],[o[0]-w,y]],col);poly([[o[0],y-h*.5],[o[0]+w,y],[o[0],y+h*.5]],shade(col,-.15));poly([[o[0],y-h*.5],[o[0]-w*.45,y-h*.05],[o[0],y+h*.1]],'rgba(255,255,255,.55)');
      if(on)for(let k=0;k<5;k++){const a=k/5*6.283+t*.8;const p=[o[0]+Math.cos(a)*w*1.8,y+Math.sin(a)*w*.9];cx.fillStyle=pl.flower[k%3];cx.beginPath();cx.ellipse(p[0],p[1],TW*.035,TW*.022,a,0,7);cx.fill()}}
    if(i===hintCell&&hintT>0){const a=.35+.35*Math.sin(t*8);ellipseTop(c,0,0,.5,c.h+.05,null,rgba(pl.night?'#ffe08f':'#ffffff',a+.2),TW*.05)}}
  function drawBeam(t){if(!beam)return;const pts=beam.pts.map(([x,y])=>P(x,y,.36));if(pts.length<2)return;const pl=pal();
    const line=(w,col)=>{cx.strokeStyle=col;cx.lineWidth=w;cx.lineCap='round';cx.lineJoin='round';cx.beginPath();cx.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))cx.lineTo(p[0],p[1]);cx.stroke()};
    line(TW*.2,rgba('#ffd66e',pl.night?.3:.25));line(TW*.09,rgba('#ffe7a0',.55));line(TW*.035,'#fffbe6');
    // little motes travelling along the beam
    let total=0;const seg=[];for(let k=1;k<pts.length;k++){const l=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);seg.push(l);total+=l}
    for(let m=0;m<Math.ceil(total/(TW*.5));m++){let d=((t*TW*1.2+m*TW*.5)%total);let k=0;while(k<seg.length-1&&d>seg[k]){d-=seg[k];k++}const u=d/(seg[k]||1);const x=lerp(pts[k][0],pts[k+1][0],u),y=lerp(pts[k][1],pts[k+1][1],u);cx.fillStyle='rgba(255,255,255,.9)';cx.beginPath();cx.arc(x,y,TW*.02,0,7);cx.fill()}}

  /* ----- tower ----- */
  function ringGeo(k){const [bx,by]=P(1.5,1.5,0);const R=TW*.42*(1-k*.05);return {x:bx,yb:by-k*RING_H*ZH,yt:by-(k+1)*RING_H*ZH,R,ry:R*.5}}
  function towerTop(){const n=L.rings.length;const g=ringGeo(n-1);return [g.x,g.yt-TW*.2]}
  function pickRing(mx,my){const n=L.rings.length;for(let k=n-1;k>=0;k--){const g=ringGeo(k);if(Math.abs(mx-g.x)<g.R+8&&my>g.yt-g.ry&&my<g.yb+g.ry*.6)return k}return -1}
  function drawTower(t){const pl=pal();const n=L.rings.length;const body=pl.night?'#cbbde0':pl.stone;
    for(let k=0;k<n;k++){const r=L.rings[k];const g=ringGeo(k);const lift=Math.sin(Math.min(1,r.lift)*Math.PI)*TW*.03;const yb=g.yb-lift,yt=g.yt-lift;const a=r.disp;
      const gr=cx.createLinearGradient(g.x-g.R,0,g.x+g.R,0);gr.addColorStop(0,shade(body,pl.night?-.12:-.04));gr.addColorStop(.35,shade(body,pl.night?-.05:.04));gr.addColorStop(1,shade(body,pl.night?-.4:-.28));
      cx.fillStyle=gr;cx.beginPath();cx.moveTo(g.x-g.R,yt);cx.lineTo(g.x-g.R,yb);cx.ellipse(g.x,yb,g.R,g.ry,0,Math.PI,0,true);cx.lineTo(g.x+g.R,yt);cx.ellipse(g.x,yt,g.R,g.ry,0,0,Math.PI,false);cx.closePath();cx.fill();
      // band of trim
      cx.strokeStyle=rgba('#ffffff',pl.night?.12:.3);cx.lineWidth=Math.max(1,TW*.02);cx.beginPath();cx.ellipse(g.x,yb-(yb-yt)*.12,g.R,g.ry,0,0,Math.PI);cx.stroke();
      // windows and the door, turning with the ring
      for(let j=0;j<6;j++){const th=a-j*Math.PI/3;const cz=Math.cos(th);if(cz<=.08)continue;const sx=g.x+Math.sin(th)*g.R*.98;const sy=lerp(yb,yt,.5)+cz*g.ry;const w=g.R*.2*cz;const hh=(yb-yt)*(j===0?.62:.3);
        const top=sy-hh*.55,bot=sy+hh*.45;const aligned=j===0&&r.s===0;
        cx.fillStyle=j===0?(aligned?'#ffd98a':(pl.night?'#3d335c':'#6b4f5c')):shade(body,pl.night?-.25:-.32);
        cx.beginPath();cx.moveTo(sx-w,bot);cx.lineTo(sx-w,top+w);cx.arc(sx,top+w,w,Math.PI,0);cx.lineTo(sx+w,bot);cx.closePath();cx.fill();
        if(j===0){cx.strokeStyle=shade(body,-.2);cx.lineWidth=Math.max(1,TW*.018);cx.stroke();
          if(aligned){const gl=cx.createRadialGradient(sx,sy,0,sx,sy,g.R*.6);gl.addColorStop(0,'rgba(255,220,140,.45)');gl.addColorStop(1,'rgba(255,220,140,0)');cx.fillStyle=gl;cx.beginPath();cx.arc(sx,sy,g.R*.6,0,7);cx.fill()}
          // three little steps beside the door
          for(let q=0;q<3;q++){const th2=th+.32+q*.13;const c2=Math.cos(th2);if(c2<=0)continue;const x2=g.x+Math.sin(th2)*g.R*1.02,y2=bot-q*(yb-yt)*.22+c2*0;cx.fillStyle=shade(body,.12);cx.fillRect(x2-g.R*.08*c2,y2-(yb-yt)*.06,g.R*.16*c2,(yb-yt)*.06)}}}
      // top cap
      cx.fillStyle=shade(body,pl.night?.06:.12);cx.beginPath();cx.ellipse(g.x,yt,g.R,g.ry,0,0,7);cx.fill();
      if(k===hintCell&&hintT>0){cx.strokeStyle=rgba(pl.night?'#ffe08f':'#ffffff',.5+.35*Math.sin(t*8));cx.lineWidth=TW*.05;cx.beginPath();cx.moveTo(g.x-g.R,yt);cx.lineTo(g.x-g.R,yb);cx.ellipse(g.x,yb,g.R,g.ry,0,Math.PI,0,true);cx.lineTo(g.x+g.R,yt);cx.stroke()}
      // gold gear teeth where this ring is joined to the one above
      if(k<n-1&&L.links[k]){cx.fillStyle=pl.night?'#ffc46b':'#f0b44c';const gr2=ringGeo(k+1);const rr=(g.R+gr2.R)/2;
        cx.strokeStyle=cx.fillStyle;cx.lineWidth=Math.max(2,TW*.05);cx.beginPath();cx.ellipse(g.x,yt,rr*.98,rr*.49,0,0,Math.PI);cx.stroke();
        for(let j=0;j<12;j++){const th=a+j*Math.PI/6;const cz=Math.cos(th);if(cz<=0)continue;const x=g.x+Math.sin(th)*rr*1.02,y=yt+cz*rr*.51;cx.beginPath();cx.arc(x,y,TW*.035*(.6+.4*cz),0,7);cx.fill()}}}
    const tp=towerTop();const g=ringGeo(n-1);{const g0=ringGeo(0);const gl=cx.createLinearGradient(0,g0.yb+g0.ry,0,g.yt);gl.addColorStop(0,rgba('#ffe7a6',pl.night?.35:.3));gl.addColorStop(1,rgba('#ffe7a6',0));cx.fillStyle=gl;cx.fillRect(g0.x-g0.R*.18,g.yt,g0.R*.36,g0.yb+g0.ry-g.yt)}
    cx.fillStyle=shade(body,-.15);cx.fillRect(tp[0]-TW*.05,tp[1]-TW*.02,TW*.1,TW*.24);
    lanternAt([tp[0],tp[1]],TW*.15,t)}

  function drawArch(c){const pl=pal();const z=c.h;// little stone arch on the far side of the pad
    const d=opens('E',c.r)[0];const back=(d+2)%4;const bx=DX[back]*.32,by=DY[back]*.32;const px=-DY[back]*.24,py=DX[back]*.24;
    const col=shade(pl.fixed,-.04);const post=(u,v)=>prism(c,[[u-.06,v-.06],[u+.06,v-.06],[u+.06,v+.06],[u-.06,v+.06]],0,z,z+.85,col);
    const A=[bx+px,by+py],B=[bx-px,by-py];
    if(A[0]+A[1]<B[0]+B[1]){post(...A);post(...B)}else{post(...B);post(...A)}
    // arch top
    const pA=P(c.x+.5+A[0],c.y+.5+A[1],z+.85),pB=P(c.x+.5+B[0],c.y+.5+B[1],z+.85);const mx=(pA[0]+pB[0])/2,my=(pA[1]+pB[1])/2;
    cx.strokeStyle=col;cx.lineWidth=TW*.1;cx.lineCap='round';cx.beginPath();cx.moveTo(pA[0],pA[1]);cx.quadraticCurveTo(mx,my-TW*.34,pB[0],pB[1]);cx.stroke();
    cx.strokeStyle=rgba('#ffffff',.35);cx.lineWidth=TW*.025;cx.beginPath();cx.moveTo(pA[0],pA[1]-TW*.03);cx.quadraticCurveTo(mx,my-TW*.37,pB[0],pB[1]-TW*.03);cx.stroke();
    // flowers by the arch
    for(let k=0;k<3;k++){const p=P(c.x+.5+A[0]*(1.1)+k*.03,c.y+.5+A[1]*1.1+.05*k,z);cx.fillStyle=pl.flower[k%3];cx.beginPath();cx.arc(p[0],p[1]-TW*.02,TW*.025,0,7);cx.fill()}}

  function drawBeacon(c,t){const pl=pal();const z=c.h;const g=lit?Math.min(1,litT/1.2):0;
    const d=opens('E',c.r)[0];const back=(d+2)%4;const u=DX[back]*.18,v=DY[back]*.18;
    prism(c,[[u-.09,v-.09],[u+.09,v-.09],[u+.09,v+.09],[u-.09,v+.09]],0,z,z+.9,shade(pl.fixed,-.06));
    lanternAt(P(c.x+.5+u,c.y+.5+v,z+.9),TW*.14,t)}
  function lanternAt(top,s,t){const pl=pal();const g=lit?Math.min(1,litT/1.2):0;
    // glow
    const glowA=pl.night?.55:.35;const breathe=.85+.15*Math.sin(t*2.2);
    const R=s*(lit?4.5+g*3:2.2)*breathe;const gr=cx.createRadialGradient(top[0],top[1]-s,0,top[0],top[1]-s,R);
    gr.addColorStop(0,rgba('#ffe7a6',lit?.75:glowA*.5));gr.addColorStop(1,rgba('#ffd27a',0));cx.fillStyle=gr;cx.beginPath();cx.arc(top[0],top[1]-s,R,0,7);cx.fill();
    // lantern body
    cx.fillStyle=lit?'#fff2c4':(pl.night?'#f4d79a':'#f6e3c2');cx.strokeStyle=shade(pl.trunk,-.1);cx.lineWidth=Math.max(1,TW*.018);
    cx.beginPath();cx.roundRect?cx.roundRect(top[0]-s*.55,top[1]-s*1.45,s*1.1,s*1.25,s*.25):cx.rect(top[0]-s*.55,top[1]-s*1.45,s*1.1,s*1.25);cx.fill();cx.stroke();
    if(lit||pl.night){cx.fillStyle=rgba('#ff9d3c',lit?.9:.45);cx.beginPath();cx.ellipse(top[0],top[1]-s*.8,s*.18,s*.3+Math.sin(t*9)*s*.04,0,0,7);cx.fill()}
    poly([[top[0]-s*.8,top[1]-s*1.45],[top[0]+s*.8,top[1]-s*1.45],[top[0],top[1]-s*2.1]],pl.accent);
    if(lit){for(let k=0;k<6;k++){const a=k/6*Math.PI*2+t*.4;const r1=s*1.6,r2=s*(2.4+g*1.4);cx.strokeStyle=rgba('#ffe6a0',.35*g);cx.lineWidth=TW*.025;cx.beginPath();cx.moveTo(top[0]+Math.cos(a)*r1,top[1]-s+Math.sin(a)*r1);cx.lineTo(top[0]+Math.cos(a)*r2,top[1]-s+Math.sin(a)*r2);cx.stroke()}}}

  function drawDeco(c,t){const pl=pal();const z=c.h;const [bx,by]=P(c.x+.5,c.y+.5,z);const s=TW;
    const shadowE=(rx,ry,off=0)=>{cx.fillStyle=pl.shadow;cx.beginPath();cx.ellipse(bx+s*.05+off,by+s*.02,rx,ry,0,0,7);cx.fill()};
    const sway=Math.sin(t*1.3+c.rnd*6)*s*.01;
    if(c.deco==='tree'){shadowE(s*.24,s*.1);cx.fillStyle=pl.trunk;cx.fillRect(bx-s*.03,by-s*.3,s*.06,s*.3);
      const cols=pl.leaf;[[0,-.42,.2,1],[-.1,-.34,.14,0],[.1,-.36,.15,1],[0,-.55,.14,0]].forEach(([dx,dy,r,k])=>{cx.fillStyle=cols[k];cx.beginPath();cx.arc(bx+dx*s+sway,by+dy*s,r*s,0,7);cx.fill()});
      cx.fillStyle=rgba('#ffffff',.22);cx.beginPath();cx.arc(bx-s*.06+sway,by-s*.52,s*.07,0,7);cx.fill();
      if(pl.night&&c.rnd>.55){const p=[bx+s*.14+sway,by-s*.3];const gr=cx.createRadialGradient(p[0],p[1],0,p[0],p[1],s*.25);gr.addColorStop(0,rgba('#ffd98a',.55));gr.addColorStop(1,rgba('#ffd98a',0));cx.fillStyle=gr;cx.beginPath();cx.arc(p[0],p[1],s*.25,0,7);cx.fill();cx.fillStyle='#ffe7a6';cx.beginPath();cx.arc(p[0],p[1],s*.03,0,7);cx.fill()}}
    else if(c.deco==='tree2'){shadowE(s*.2,s*.08);cx.fillStyle=pl.trunk;cx.fillRect(bx-s*.025,by-s*.18,s*.05,s*.18);
      const cols=pl.leaf2;for(let k=0;k<3;k++){const y0=by-s*(.14+k*.17),w=s*(.22-k*.05);poly([[bx-w+sway*k,y0],[bx+w+sway*k,y0],[bx+sway*(k+1),y0-s*.3]],cols[k%2])}
      poly([[bx+sway*2,by-s*.75],[bx+s*.07+sway*2,by-s*.55],[bx+sway*2,by-s*.6]],rgba('#ffffff',.18))}
    else if(c.deco==='bush'){shadowE(s*.2,s*.08);[[-.08,-.08,.12,0],[.08,-.07,.11,1],[0,-.15,.11,0]].forEach(([dx,dy,r,k])=>{cx.fillStyle=pl.leaf[k];cx.beginPath();cx.arc(bx+dx*s,by+dy*s,r*s,0,7);cx.fill()});
      cx.fillStyle=pl.flower[0];[[-.06,-.15],[.1,-.1],[0,-.05]].forEach(([dx,dy])=>{cx.beginPath();cx.arc(bx+dx*s,by+dy*s,s*.022,0,7);cx.fill()})}
    else if(c.deco==='flowers'){for(let k=0;k<9;k++){const u=(hash(k*31+c.x*7+c.y*13)-.5)*.7,v=(hash(k*17+c.x*3+c.y*29)-.5)*.7;const p=P(c.x+.5+u,c.y+.5+v,z);
        cx.strokeStyle=pl.leaf[1];cx.lineWidth=Math.max(1,s*.012);cx.beginPath();cx.moveTo(p[0],p[1]);cx.lineTo(p[0],p[1]-s*.06);cx.stroke();cx.fillStyle=pl.flower[k%3];cx.beginPath();cx.arc(p[0]+sway*.5,p[1]-s*.07,s*.028,0,7);cx.fill()}}
    else if(c.deco==='rock'){shadowE(s*.16,s*.06);cx.fillStyle=shade(pl.rock,.25);cx.beginPath();cx.ellipse(bx,by-s*.06,s*.14,s*.09,0,0,7);cx.fill();cx.fillStyle=shade(pl.rock,.45);cx.beginPath();cx.ellipse(bx-s*.04,by-s*.1,s*.06,s*.035,0,0,7);cx.fill();
      cx.fillStyle=pl.leaf[0];cx.beginPath();cx.ellipse(bx+s*.12,by-s*.01,s*.05,s*.03,0,0,7);cx.fill()}}

  function drawWalker(t){const w=walker;if(!w)return;const pl=pal();const [sx,sy]=P(w.x,w.y,w.z);const s=TW*(L.type==='tower'?.75:1.35);
    const bob=w.done?Math.sin(t*3)*s*.008:Math.abs(Math.sin(w.step))*s*.03;
    cx.fillStyle=pl.shadow;cx.beginPath();cx.ellipse(sx,sy,s*.11,s*.045,0,0,7);cx.fill();
    const y=sy-bob;const f=w.face;
    // cloak
    cx.fillStyle=pl.night?'#f3ecff':'#fffaf2';cx.beginPath();cx.moveTo(sx-s*.09,y);cx.quadraticCurveTo(sx-s*.1,y-s*.2,sx,y-s*.25);cx.quadraticCurveTo(sx+s*.1,y-s*.2,sx+s*.09,y);cx.closePath();cx.fill();
    cx.fillStyle=rgba('#000000',.06);cx.beginPath();cx.moveTo(sx,y);cx.quadraticCurveTo(sx+s*.1*f,y-s*.2,sx,y-s*.25);cx.lineTo(sx+s*.09*f,y);cx.closePath();cx.fill();
    // hood
    cx.fillStyle=pl.accent;cx.beginPath();cx.arc(sx,y-s*.27,s*.075,0,7);cx.fill();
    poly([[sx-s*.06,y-s*.3],[sx+s*.06,y-s*.3],[sx-f*s*.08,y-s*.44]],pl.accent);
    cx.fillStyle='#ffe9d6';cx.beginPath();cx.arc(sx+f*s*.025,y-s*.265,s*.045,0,7);cx.fill();
    cx.fillStyle='#3a2a2a';cx.beginPath();cx.arc(sx+f*s*.04,y-s*.27,s*.009,0,7);cx.fill();
    // lantern on a stick
    const lx=sx+f*s*.13,ly=y-s*.16+Math.sin(t*5)*s*.01;cx.strokeStyle=pl.trunk;cx.lineWidth=Math.max(1,s*.016);cx.beginPath();cx.moveTo(sx+f*s*.04,y-s*.12);cx.lineTo(lx,ly-s*.1);cx.lineTo(lx,ly-s*.05);cx.stroke();
    const gr=cx.createRadialGradient(lx,ly,0,lx,ly,s*.22);gr.addColorStop(0,rgba('#ffe7a6',pl.night?.7:.45));gr.addColorStop(1,rgba('#ffd27a',0));cx.fillStyle=gr;cx.beginPath();cx.arc(lx,ly,s*.22,0,7);cx.fill();
    cx.fillStyle='#ffd77a';cx.beginPath();cx.ellipse(lx,ly,s*.03,s*.04,0,0,7);cx.fill()}

  /* ----- sky ----- */
  const clouds=[...Array(6)].map((_,k)=>({x:hash(k*7+1),y:.08+hash(k*13+2)*.45,s:.6+hash(k*5+3)*.8,v:.004+hash(k*3+9)*.006}));
  const far=[...Array(4)].map((_,k)=>({x:.08+k*.28+hash(k*11)*.1,y:.6+hash(k*19)*.25,s:.025+hash(k*23)*.03}));
  const stars=[...Array(70)].map((_,k)=>({x:hash(k*41+5),y:hash(k*53+7)*.7,r:.6+hash(k*9)*1.2,p:hash(k*3)*6}));
  const motes=[...Array(26)].map((_,k)=>({x:hash(k*61+1),y:hash(k*67+2),p:hash(k*71)*6}));
  function drawSky(t){const pl=pal();
    const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,pl.sky[0]);g.addColorStop(.55,pl.sky[1]);g.addColorStop(1,pl.sky[2]);cx.fillStyle=g;cx.fillRect(0,0,W,H);
    if(pl.night)for(const s of stars){cx.fillStyle=rgba('#ffffff',.35+.35*Math.sin(t*1.5+s.p));cx.beginPath();cx.arc(s.x*W,s.y*H,s.r,0,7);cx.fill()}
    // sun or moon
    const m=Math.min(W,H);const sx=pl.sunPos[0]*W,sy=pl.sunPos[1]*H,sr=pl.sunR*m;
    const sg=cx.createRadialGradient(sx,sy,sr*.6,sx,sy,sr*3.2);sg.addColorStop(0,rgba(pl.sun,.6));sg.addColorStop(1,rgba(pl.sun,0));cx.fillStyle=sg;cx.beginPath();cx.arc(sx,sy,sr*3.2,0,7);cx.fill();
    cx.fillStyle=pl.sun;cx.beginPath();cx.arc(sx,sy,sr,0,7);cx.fill();
    if(pl.night){cx.fillStyle=pl.sky[0];cx.beginPath();cx.arc(sx+sr*.42,sy-sr*.2,sr*.88,0,7);cx.fill()}
    // far islands
    for(const f of far){const x=f.x*W,y=f.y*H+Math.sin(t*.4+f.x*9)*4,r=f.s*m;cx.fillStyle=pl.far;cx.globalAlpha=.7;cx.beginPath();cx.ellipse(x,y,r,r*.28,0,0,7);cx.fill();
      cx.beginPath();cx.moveTo(x-r,y);cx.quadraticCurveTo(x-r*.2,y+r*1.2,x,y+r*1.4);cx.quadraticCurveTo(x+r*.3,y+r*1.1,x+r,y);cx.fill();
      cx.fillStyle=shade(pl.far,pl.night?.08:-.06);cx.beginPath();cx.arc(x-r*.3,y-r*.25,r*.25,0,7);cx.arc(x-r*.05,y-r*.35,r*.2,0,7);cx.fill();cx.globalAlpha=1}
    for(const c of clouds){const x=((c.x+t*c.v)%1.3-.15)*W,y=c.y*H,s=c.s*m*.09;cx.fillStyle=rgba(pl.cloud,pl.cloudA);cx.beginPath();cx.ellipse(x,y,s*1.6,s*.5,0,0,7);cx.ellipse(x-s*.6,y-s*.2,s*.7,s*.5,0,0,7);cx.ellipse(x+s*.4,y-s*.35,s*.8,s*.6,0,0,7);cx.fill()}}
  function drawMotes(t){const pl=pal();for(const m of motes){const x=(m.x*W+Math.sin(t*.3+m.p)*30)%W,y=((m.y-t*.015)%1+1)%1*H;
      if(pl.night){const a=.4+.4*Math.sin(t*2+m.p*3);const gr=cx.createRadialGradient(x,y,0,x,y,10);gr.addColorStop(0,rgba('#fff2a8',a));gr.addColorStop(1,rgba('#fff2a8',0));cx.fillStyle=gr;cx.beginPath();cx.arc(x,y,10,0,7);cx.fill()}
      else{cx.fillStyle=rgba(L.ch===1?'#fff0c8':'#ffffff',.5);cx.beginPath();cx.ellipse(x,y,2.4,1.4,t+m.p,0,7);cx.fill()}}}

  /* ----- loop ----- */
  let last=performance.now(),T=0,raf=0,alive=true;
  function frame(now){if(!alive)return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;
    if(!L)return;
    for(const c of cells){if(!c.t)continue;const target=c.turn*Math.PI/2;c.disp+=(target-c.disp)*Math.min(1,dt*14);if(Math.abs(target-c.disp)<.002)c.disp=target;c.lift=Math.max(0,c.lift-dt*3.2);c.wob=Math.max(0,c.wob-dt*2.5)}
    if(L.type==='tower')for(const r of L.rings){const target=r.turn*Math.PI/3;r.disp+=(target-r.disp)*Math.min(1,dt*12);if(Math.abs(target-r.disp)<.002)r.disp=target;r.lift=Math.max(0,r.lift-dt*3.2)}
    if(hintT>0){hintT-=dt;if(hintT<=0)hintCell=-1}
    if(lit)litT+=dt;
    walkTick(dt);audio.tick(dt);
    cx.setTransform(DPR,0,0,DPR,0,0);drawSky(T);
    const bob=Math.sin(T*.8)*TW*.03;cx.save();cx.translate(0,bob);
    const order=cells.map((c,i)=>i).filter(i=>!cells[i].void).sort((a,b)=>depth(cells[a])-depth(cells[b]));
    for(const i of order)drawUnder(cells[i]);
    const wc=walker?walker.cell:-1;
    for(const i of order){drawCell(cells[i],i,T);if(walker&&i===wc)drawWalker(T)}
    if(L.type==='beam')drawBeam(T);
    if(L.type==='tower')drawTower(T);
    if(walker&&wc<0)drawWalker(T);
    cx.restore();
    // celebration petals
    if(parts.length){for(const p of parts){p.vy+=60*dt;p.vx*=.99;p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=dt}parts=parts.filter(p=>p.l>0);
      for(const p of parts){cx.fillStyle=rgba(p.c,Math.min(1,p.l));cx.beginPath();cx.ellipse(p.x,p.y+bob,4,2.5,p.x*.05,0,7);cx.fill()}}
    drawMotes(T)}
  raf=requestAnimationFrame(frame);

  root.__lp={load:i=>{closeOv();loadLevel(i);reached=reach()},solveAll:()=>{if(L.type==='tower'){let k;while(!solved&&(k=towerFirstMove())>=0)tapRing(k);return}for(let i=0;i<cells.length;i++){const c=cells[i];if(c.t&&c.rot&&L.sol[i]!=null)while(!sameRot(c,c.r,L.sol[i]))tap(i)}},tap,state:()=>({moves,solved,lvIdx}),screen:i=>{const c=cells[i];return P(c.x+.5,c.y+.5,topZ(c))}};
  showTitle();reached=reach();
  report();
  return {stop(){alive=false;cancelAnimationFrame(raf);ro.disconnect();box.innerHTML=''}};
}};
})();
