/* level.js: Hazel's route through Larkspur Valley.
   All numbers are world units (the screen is about 400 units tall in play).
   y grows downward. Ground is a smooth line; branches are one-way ledges;
   trunks and ivy are climbable; solids are boxes you can stand on and bump into. */
'use strict';
(function (W) {
  const L = W.level = {};

  /* ---------- Ground ---------- */
  L.GORGE = [4832, 6150];
  L.WATER = { x0: 1848, x1: 2252, y: 486 };
  const GP = [
    [-900, 460], [140, 460], [480, 458], [760, 450], [980, 440], [1260, 448], [1560, 452], [1800, 446], [1842, 446],
    [1872, 506], [1960, 538], [2140, 538], [2228, 506], [2258, 448],
    [2300, 450], [2650, 454], [3000, 446], [3420, 454], [3800, 456], [4300, 452], [4600, 455], [4800, 456], [4826, 462],
    [4846, 1500], [6130, 1500],
    [6150, 286], [6300, 282], [6700, 278], [7100, 284], [7800, 284]
  ];
  const gf = W.fbm1(1234, 3);
  L.groundY = function (x) {
    if (x <= GP[0][0]) return GP[0][1];
    for (let i = 1; i < GP.length; i++) {
      const a = GP[i - 1], b = GP[i];
      if (x <= b[0]) {
        const u = (x - a[0]) / (b[0] - a[0]);
        const steep = Math.abs(b[1] - a[1]) > 60;
        const k = steep ? u : u * u * (3 - 2 * u);
        let y = a[1] + (b[1] - a[1]) * k;
        if (!steep && y < 600) y += (gf(x / 90) - .5) * 5;
        return y;
      }
    }
    return GP[GP.length - 1][1];
  };
  L.inGorge = x => x > L.GORGE[0] + 6 && x < L.GORGE[1] - 4;

  /* ---------- Trees: trunk (climbable) + branches (ledges) ---------- */
  // kind: oak, aspen, pine. b = branches [x0, x1, y]
  L.trees = [
    { id: 'home', kind: 'oak', x: 300, top: 150, w: 34, b: [[184, 292, 332], [306, 452, 272], [196, 296, 214], [304, 428, 160]] },
    { id: 'm1', kind: 'aspen', x: 680, top: 330, w: 16, b: [[614, 748, 350]] },
    { id: 'm2', kind: 'aspen', x: 1330, top: 222, w: 18, b: [[1258, 1330, 342], [1330, 1440, 290], [1272, 1336, 228]] },
    { id: 'm3', kind: 'aspen', x: 1640, top: 300, w: 16, b: [[1576, 1706, 322]] },
    { id: 'cr', kind: 'pine', x: 2350, top: 196, w: 22, b: [[2350, 2470, 304], [2252, 2350, 240]] },
    { id: 'pA', kind: 'pine', x: 2560, top: 140, w: 24, b: [[2486, 2560, 380], [2560, 2656, 320], [2478, 2560, 258], [2560, 2664, 200], [2500, 2560, 146]] },
    { id: 'pB', kind: 'pine', x: 2800, top: 108, w: 26, b: [[2716, 2800, 350], [2800, 2892, 288], [2706, 2800, 220], [2800, 2904, 160], [2740, 2800, 112]] },
    { id: 'pC', kind: 'pine', x: 3050, top: 128, w: 24, b: [[2966, 3050, 330], [3050, 3142, 262], [2958, 3050, 192], [3050, 3154, 140]] },
    { id: 'pD', kind: 'pine', x: 3300, top: 158, w: 24, b: [[3218, 3300, 362], [3300, 3392, 300], [3206, 3300, 232], [3300, 3420, 172]] },
    { id: 'big', kind: 'oak', x: 4380, top: 118, w: 40, b: [[4290, 4380, 332], [4380, 4486, 252], [4280, 4380, 192], [4380, 4534, 130]] },
    { id: 'sun', kind: 'oak', x: 6620, top: 120, w: 32, b: [[6520, 6620, 200], [6620, 6740, 160], [6560, 6660, 124]] }
  ];

  /* ---------- Tower ---------- */
  L.TOWER = { x0: 4578, x1: 4802, top: -222, base: 456, bell: { x: 4690, y: -276 } };
  L.TOWER_LEDGES = [[4584, 4700, 330], [4690, 4806, 240], [4578, 4682, 120], [4700, 4812, 22], [4584, 4692, -90], [4556, 4826, -222]];
  L.IVY = [{ x: 4604, y0: 262, y1: 456, w: 16 }, { x: 4786, y0: 18, y1: 240, w: 16 }, { x: 4796, y0: -218, y1: 22, w: 16 }];

  /* ---------- Assemble collision ---------- */
  L.plats = [];   // {x0,x1,y,kind}
  L.climbs = [];  // {x,y0,y1,w,kind}
  L.solids = [];  // {x0,y0,x1,y1,kind}
  for (const t of L.trees) {
    const base = L.groundY(t.x);
    L.climbs.push({ x: t.x, y0: t.top + 4, y1: base, w: Math.max(14, t.w * .8), kind: 'trunk', tree: t.id });
    for (const b of t.b) L.plats.push({ x0: b[0], x1: b[1], y: b[2], kind: 'branch', tree: t.id });
  }
  for (const l of L.TOWER_LEDGES) L.plats.push({ x0: l[0], x1: l[1], y: l[2], kind: 'ledge' });
  for (const v of L.IVY) L.climbs.push({ x: v.x, y0: v.y0, y1: v.y1, w: v.w, kind: 'ivy' });
  L.solids.push(
    { x0: 520, y0: 426, x1: 586, y1: 470, kind: 'rock' },
    { x0: 1000, y0: 421, x1: 1132, y1: 452, kind: 'log' },
    { x0: 1902, y0: 470, x1: 1946, y1: 540, kind: 'stone' },
    { x0: 2152, y0: 470, x1: 2194, y1: 540, kind: 'stone' },
    { x0: 3150, y0: 428, x1: 3202, y1: 460, kind: 'rock' },
    { x0: 3958, y0: 430, x1: 4012, y1: 462, kind: 'rock' },
    { x0: 4178, y0: 424, x1: 4244, y1: 458, kind: 'rock' },
    { x0: 4556, y0: -250, x1: 4568, y1: -222, kind: 'parapet' },
    { x0: 4814, y0: -250, x1: 4826, y1: -222, kind: 'parapet' },
    { x0: 6820, y0: 238, x1: 6900, y1: 290, kind: 'rock' }
  );
  // the log bridge appears when the creek bell rings
  L.bridge = { x0: 1832, x1: 2268, y: 458, kind: 'bridge', off: true };
  L.plats.push(L.bridge);

  /* ---------- Things ---------- */
  L.START = { x: 236, y: 332 };
  L.checkpoints = [
    { x: 236, y: 332, id: 0, start: true },
    { x: 1180, y: L.groundY(1180), id: 1 },
    { x: 2420, y: L.groundY(2420), id: 2 },
    { x: 3560, y: L.groundY(3560), id: 3 },
    { x: 4300, y: L.groundY(4300), id: 4 },
    { x: 4640, y: -222, id: 5, hidden: true },
    { x: 6260, y: L.groundY(6260), id: 6, hidden: true }
  ];
  L.mushrooms = [
    { x: 880, power: 900 }, { x: 1226, power: 860 }, { x: 1520, power: 900 },
    { x: 2684, power: 980 }, { x: 3424, power: 940 }, { x: 4082, power: 880 },
    { x: 4604, y: 120, power: 960 }
  ].map(m => Object.assign({ y: L.groundY(m.x), sq: 0 }, m));
  L.boosts = [
    { x: 1062, y: 398, d: 1 }, { x: 1720, y: 420, d: 1 }, { x: 2470, y: 420, d: 1 },
    { x: 3880, y: 430, d: 1 }, { x: 5260, y: -230, d: 1 }, { x: 5660, y: -300, d: 1 }
  ];
  L.piles = [460, 780, 1150, 1600, 2380, 2620, 2900, 3110, 3480, 3900, 4130, 4520, 6380, 6560].map(x => ({ x, y: L.groundY(x), k: 1 }));
  L.fish = [{ x: 1992, t: 0 }, { x: 2086, t: 1.3 }];
  L.updrafts = [
    { x0: 3694, x1: 3748, y0: -60, y1: 440, kind: 'smoke', on: true },
    { x0: 5060, x1: 5226, y0: -620, y1: 1400, kind: 'wind', on: false },
    { x0: 5440, x1: 5606, y0: -640, y1: 1400, kind: 'wind', on: false },
    { x0: 5824, x1: 5990, y0: -620, y1: 1400, kind: 'wind', on: false }
  ];
  L.targets = [
    { id: 'bunch', kind: 'bunch', x: 1428, y: 314, r: 16 },
    { id: 'creekbell', kind: 'bell', x: 2296, y: 262, r: 14 },
    { id: 'towerbell', kind: 'bigbell', x: L.TOWER.bell.x, y: L.TOWER.bell.y, r: 20 }
  ];
  L.crows = [{ x: 2648, y: 200 }, { x: 2896, y: 160 }, { x: 3146, y: 262 }];
  L.CAMP = { tent: 3540, seat: 3636, fire: 3720, dog: 3800, lantern: 3594 };
  L.chase = { x0: 3830, x1: 4392 };
  L.SUNSET = { x: 6300 };

  /* Acorns: trails that teach the route. Each has a stable id. */
  const ac = [];
  const add = (x, y) => ac.push({ x, y });
  const line = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1); add(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u); } };
  const arc = (x0, y0, x1, y1, h, n) => { for (let i = 0; i < n; i++) { const u = (i + .5) / n; add(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(Math.PI * u) * h); } };
  const ring = (cx, cy, r, n) => { for (let i = 0; i < n; i++) { const a = i / n * W.TAU; add(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } };
  const onGround = (x0, x1, n, lift) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (n === 1 ? 0 : i / (n - 1)); add(x, L.groundY(x) - (lift || 14)); } };
  // home oak
  line(206, 318, 270, 318, 3); line(330, 258, 440, 258, 4); arc(452, 272, 560, 410, 40, 3);
  line(220, 200, 280, 200, 2); line(330, 146, 410, 146, 3);
  onGround(610, 760, 4); line(640, 336, 720, 336, 3);
  // meadow
  for (let i = 0; i < 6; i++) add(880, 400 - i * 36);
  arc(1010, 405, 1130, 405, 28, 4); onGround(1160, 1210, 2); line(1350, 276, 1420, 276, 3);
  line(1288, 214, 1330, 214, 2); arc(1440, 300, 1520, 440, 30, 3);
  for (let i = 0; i < 5; i++) add(1520, 390 - i * 40);
  line(1600, 308, 1690, 308, 3); onGround(1730, 1820, 4);
  // creek
  arc(1846, 430, 1906, 452, 26, 2); arc(1946, 452, 2152, 452, 120, 6); line(2160, 454, 2190, 454, 2);
  onGround(2270, 2330, 3); line(2370, 290, 2450, 290, 3);
  // pine hollow
  line(2500, 366, 2540, 366, 2); line(2580, 306, 2640, 306, 3); line(2496, 244, 2540, 244, 2); line(2580, 186, 2650, 186, 3);
  arc(2664, 186, 2716, 206, 30, 2);
  line(2730, 336, 2780, 336, 2); line(2820, 274, 2880, 274, 3); line(2720, 206, 2780, 206, 2); line(2820, 146, 2890, 146, 3);
  arc(2904, 146, 2958, 178, 34, 2);
  line(2980, 316, 3030, 316, 2); line(3070, 248, 3130, 248, 3); line(2972, 178, 3030, 178, 2); line(3070, 126, 3140, 126, 3);
  line(3230, 348, 3280, 348, 2); line(3320, 286, 3380, 286, 3); line(3220, 218, 3280, 218, 2); line(3320, 158, 3400, 158, 3);
  onGround(2700, 2760, 2); for (let i = 0; i < 4; i++) add(2684, 380 - i * 44); onGround(2950, 3120, 4);
  for (let i = 0; i < 5; i++) add(3424, 384 - i * 44);
  // camp
  onGround(3460, 3520, 3); for (let i = 0; i < 9; i++) add(3720, 384 - i * 40);
  onGround(3870, 3940, 3); arc(3958, 410, 4012, 410, 30, 2); onGround(4040, 4160, 4); for (let i = 0; i < 3; i++) add(4082, 380 - i * 50);
  arc(4180, 400, 4244, 400, 28, 2); line(4300, 318, 4360, 318, 2); line(4400, 238, 4470, 238, 3); line(4300, 178, 4360, 178, 2); line(4410, 116, 4520, 116, 4);
  // tower
  onGround(4520, 4580, 2); for (let i = 0; i < 4; i++) add(4604, 420 - i * 40);
  line(4620, 316, 4690, 316, 3); line(4710, 226, 4790, 226, 3); for (let i = 0; i < 4; i++) add(4786, 200 - i * 44);
  line(4720, 8, 4800, 8, 3); line(4600, 104, 4670, 104, 3); for (let i = 0; i < 4; i++) add(4604, 60 - i * 40);
  line(4600, -104, 4680, -104, 3); for (let i = 0; i < 4; i++) add(4796, -10 - i * 48);
  line(4600, -236, 4780, -236, 6);
  // the big glide
  ring(5000, -170, 42, 8); line(5141, -320, 5141, -560, 5); ring(5330, -250, 42, 8);
  line(5523, -360, 5523, -480, 3); ring(5720, -300, 42, 8); line(5907, -330, 5907, -520, 4); ring(6060, -150, 42, 8);
  arc(6100, -60, 6320, 260, 60, 6);
  // sunset
  onGround(6360, 6500, 4); line(6540, 186, 6600, 186, 2); line(6640, 146, 6720, 146, 3);
  L.acorns = ac.map((a, i) => ({ id: i, x: a.x, y: a.y }));

  L.golden = [
    { id: 0, x: 2052, y: 318, hint: 'over the creek, ride a leaping fish' },
    { id: 1, x: 2950, y: 70, hint: 'leap from the top of the tallest pine' },
    { id: 2, x: 3722, y: -24, hint: 'glide up the campfire smoke' },
    { id: 3, x: 4872, y: 150, hint: 'off the edge of the old tower' },
    { id: 4, x: 5523, y: -560, hint: 'top of the second wind column' }
  ];

  L.regions = [
    { x: -900, id: 'home', title: 'The Hollow Oak', sub: "Hazel's front door" },
    { x: 780, id: 'meadow', title: 'Larkspur Meadow', sub: 'mushrooms make good springboards' },
    { x: 1790, id: 'creek', title: 'Larkspur Creek', sub: 'fish jump here at sundown' },
    { x: 2440, id: 'pines', title: 'Pine Hollow', sub: 'mind the crows' },
    { x: 3470, id: 'camp', title: "The Wanderer's Camp", sub: 'smoke, a dog, and a man with a mug' },
    { x: 4470, id: 'tower', title: 'The Old Tower', sub: 'climb the ivy' },
    { x: 4900, id: 'glide', title: 'Over the Valley', sub: 'ride the wind' },
    { x: 6200, id: 'sunset', title: 'Sunset Overlook', sub: 'the top of the world' }
  ];
  L.region = x => { let r = L.regions[0]; for (const g of L.regions) if (x >= g.x) r = g; return r; };

  /* ---------- Queries used by physics ---------- */
  L.platY = (p, x) => p.y;
  L.solidAt = function (x0, y0, x1, y1) {
    const out = [];
    for (const s of L.solids) if (!s.off && x1 > s.x0 && x0 < s.x1 && y1 > s.y0 && y0 < s.y1) out.push(s);
    return out;
  };
})(WW);
