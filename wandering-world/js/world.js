/* world.js: Larkspur Valley. Layout, ground shape, and the painted parallax layers.
   Layers are painted once per light setting into tiled offscreen canvases. */
'use strict';
(function (W) {
  const G = W.world = {};

  /* ---------- Layout (world units; the screen is 540 units tall) ---------- */
  G.START = 170;
  G.END = 4655;            // cliff edge at the overlook
  G.LOW = 440;             // ground height near the tower
  G.HIGH = 322;            // plateau height
  G.BRIDGE = [1440, 1760];
  G.TOWER = { x: 3040, r: 72, top: 196, hole: 3040 };
  G.STEPS = { x0: 3130, x1: 3340, n: 8 };
  G.CLIFF = 3340;          // lower trail is blocked here until the stair rises
  G.SEAT = 4560;           // overlook rock
  G.FIRE = 2580;
  G.DIG = 2380;
  G.SIGN = 250;
  G.STUMP = 905;
  G.state = { steps: 0, stepsOpen: false, fire: false, bellFound: false, dug: false };

  const gf = W.fbm1(77, 3);
  G.base = x => 434 + (gf(x / 260) - .5) * 26 + Math.sin(x / 530) * 7;
  G.plateau = x => G.HIGH + (gf(x / 200 + 30) - .5) * 14 * W.smooth((x - 3420) / 200) * (1 - W.smooth((x - 4380) / 80)) - 4 * W.smooth((x - 4380) / 80);
  /* Ground under the feet. Smooth everywhere the characters can walk. */
  G.groundY = function (x) {
    const B = G.BRIDGE;
    if (x < B[0]) return G.base(x);
    if (x < B[1]) {
      const u = (x - B[0]) / (B[1] - B[0]);
      return W.lerp(G.base(B[0]), G.base(B[1]), u) - 18 * Math.sin(Math.PI * u);
    }
    if (x < G.STEPS.x0) {
      const k = W.smooth((x - 2780) / 140);
      return W.lerp(G.base(x), G.LOW, k);
    }
    if (x < G.CLIFF) {
      if (!G.state.stepsOpen) return G.LOW;
      const S = G.STEPS, w = (S.x1 - S.x0) / S.n, h = (G.LOW - G.HIGH) / S.n;
      const k = Math.min(S.n - 1, Math.floor((x - S.x0) / w));
      return G.LOW - (k + 1) * h;
    }
    return G.plateau(x);
  };
  /* Where can he walk right now */
  G.limits = () => [60, G.state.stepsOpen ? G.END - 22 : G.CLIFF - 24];

  /* Places the dog finds interesting */
  G.sniffs = [
    { x: 520, kind: 'sniff' }, { x: 760, kind: 'sniff' }, { x: G.STUMP, kind: 'sniff', id: 'stump' }, { x: 1180, kind: 'sniff' },
    { x: 1425, kind: 'sniff' }, { x: 1980, kind: 'sniff' }, { x: G.DIG, kind: 'dig', id: 'bell' }, { x: 2760, kind: 'sniff' },
    { x: G.TOWER.hole, kind: 'hole', id: 'hole' }, { x: 3700, kind: 'sniff' }, { x: 4080, kind: 'sniff' }, { x: 4330, kind: 'sniff' }
  ];
  G.regions = [
    { x: 0, id: 'trailhead', title: 'Larkspur Valley', sub: 'where the trail begins' },
    { x: 480, id: 'meadow', title: 'Larkspur Meadow', sub: 'wildflowers to his ears' },
    { x: 1400, id: 'bridge', title: 'The Stone Bridge', sub: 'over Larkspur Creek' },
    { x: 1860, id: 'grove', title: 'Pine Hollow', sub: 'cool shade and old needles' },
    { x: 2850, id: 'tower', title: 'The Old Tower', sub: 'half swallowed by the hill' },
    { x: 3560, id: 'high', title: 'High Meadow', sub: 'above the valley' }
  ];

  /* ---------- Layer definitions: p = horizontal parallax, py = vertical ---------- */
  G.layers = [
    { id: 'far', p: .05, py: .1, y0: 60, y1: 390 },
    { id: 'ruin', p: .1, py: .18, y0: 120, y1: 400, x0: 300, x1: 700 },
    { id: 'mid', p: .17, py: .3, y0: 150, y1: 430 },
    { id: 'ffor', p: .3, py: .5, y0: 270, y1: 460 },
    { id: 'val', p: .45, py: .78, y0: 230, y1: 520 },
    { id: 'near', p: .68, py: .94, y0: 120, y1: 500 },
    { id: 'main', p: 1, py: 1, y0: 60, y1: 660, x0: -700, x1: 5200 }
  ];
  G.layer = id => G.layers.find(l => l.id === id);

  /* ---------- Painters ---------- */
  function valleyY(x) { return 396 + Math.sin(x / 230) * 9 + (gf(x / 120 + 9) - .5) * 14; }
  function nearY(x) { return 420 + Math.sin(x / 300 + 1) * 8; }
  function ffY(x) { return 372 + Math.sin(x / 170) * 10 + (gf(x / 90 + 3) - .5) * 14; }
  G.valleyY = valleyY;

  const PAINT = {
    far(g, x0, x1, M) {
      const r = W.rng(301);
      const pts = W.paint.ridge(3, x0 - 10, x1 + 10, 5, 318, 200, 1 / 240, 1.5);
      W.paint.mountains(g, r, { pts, bottom: 400, col: M.far, haze: M.haze, hazeMid: .3, hazeFoot: .75, sunDir: M.lightDir, snowline: 200, density: .7, streak: 110, rim: .35, dabs: 50 });
    },
    ruin(g, x0, x1, M) {
      const c = M.ruin, r = W.rng(41), sd = M.lightDir;
      // cliff spur
      const cliff = [[360, 400], [372, 330], [402, 300], [430, 268], [470, 258], [520, 262], [548, 280], [560, 318], [578, 340], [590, 400]];
      g.fillStyle = W.mix(c.base, M.haze, .2); W.paint.blob(g, cliff); g.fill();
      g.save(); W.paint.blob(g, cliff); g.clip();
      W.paint.dabs(g, r, { n: 40, x0: 360, x1: 590, y0: 258, y1: 400, len: [10, 30], w: [2, 5], color: [c.light, W.shade(c.base, -.15)], alpha: .18, angle: Math.PI / 2 });
      const hz = g.createLinearGradient(0, 300, 0, 400); hz.addColorStop(0, W.rgba(M.haze, 0)); hz.addColorStop(1, W.rgba(M.haze, .7));
      g.fillStyle = hz; g.fillRect(350, 280, 260, 130);
      g.restore();
      // castle: towers, walls and a broken arcade
      const tower = (x, w, y, h, roof) => {
        g.fillStyle = c.base; g.fillRect(x - w / 2, y - h, w, h);
        g.fillStyle = W.rgba(c.light, .45); g.fillRect(sd > 0 ? x : x - w / 2, y - h, w / 2, h);
        if (roof) { g.fillStyle = W.shade(c.base, -.08); g.beginPath(); g.moveTo(x - w / 2 - 2, y - h); g.lineTo(x, y - h - w * 1.1); g.lineTo(x + w / 2 + 2, y - h); g.fill(); }
        else { for (let i = 0; i < 3; i++) g.fillRect(x - w / 2 + i * w / 2.5, y - h - 4, w / 5, 4); }
        g.fillStyle = c.window;
        for (let i = 0; i < 2; i++) { const wy = y - h * (.35 + i * .3); g.beginPath(); g.moveTo(x - 1.6, wy + 6); g.lineTo(x - 1.6, wy); g.arc(x, wy, 1.6, Math.PI, 0); g.lineTo(x + 1.6, wy + 6); g.fill(); }
      };
      g.fillStyle = c.base; g.fillRect(440, 230, 80, 32);
      tower(452, 16, 262, 64, false); tower(482, 22, 262, 108, true); tower(512, 14, 262, 54, false); tower(530, 10, 270, 40, true);
      // arcade bridge to the left
      g.fillStyle = c.base; g.fillRect(380, 268, 64, 8);
      g.fillStyle = W.mix(c.base, M.haze, .3);
      for (let i = 0; i < 3; i++) { const ax = 384 + i * 20; g.fillRect(ax, 276, 5, 40 + i * 6); }
      g.fillStyle = c.window;
      g.beginPath(); g.arc(482, 214, 3, 0, W.TAU); g.fill();
    },
    mid(g, x0, x1, M) {
      const r = W.rng(911);
      const pts = W.paint.ridge(9, x0 - 10, x1 + 10, 5, 372, 150, 1 / 175, 1.7);
      W.paint.mountains(g, r, { pts, bottom: 440, col: M.mid, haze: M.haze, hazeMid: .2, hazeFoot: .7, sunDir: M.lightDir, snowline: 262, density: .75, streak: 90, rim: .3, dabs: 70 });
    },
    ffor(g, x0, x1, M) {
      const c = M.forestFar, r = W.rng(5150);
      g.beginPath(); g.moveTo(x0, 470);
      for (let x = x0; x <= x1 + 6; x += 6) g.lineTo(x, ffY(x));
      g.lineTo(x1 + 6, 470); g.closePath();
      const gr = g.createLinearGradient(0, 340, 0, 470); gr.addColorStop(0, c.base); gr.addColorStop(1, W.mix(c.base, M.haze, .45));
      g.fillStyle = gr; g.fill();
      // trees placed on a fixed grid so tiles agree
      for (let gx = Math.floor((x0 - 30) / 9) * 9; gx < x1 + 30; gx += 9) {
        const rr = W.rng(gx * 7 + 13);
        if (rr() < .18) continue;
        const x = gx + rr() * 7, h = 24 + rr() * 34;
        W.paint.pineSimple(g, x, ffY(x) + 6, h, W.mix(c.base, M.haze, rr() * .15), c.light, rr, M.lightDir);
      }
      const hz = g.createLinearGradient(0, 380, 0, 460); hz.addColorStop(0, W.rgba(M.mist, 0)); hz.addColorStop(1, W.rgba(M.mist, .6));
      g.fillStyle = hz; g.fillRect(x0, 380, x1 - x0 + 6, 90);
    },
    val(g, x0, x1, M) {
      const c = M.valley, r = W.rng(777), sd = M.lightDir;
      // waterfall cliff behind the meadow (seen from the overlook)
      const wf = 2040;
      if (x1 > wf - 260 && x0 < wf + 260) {
        const rock = [[wf - 250, 440], [wf - 215, 350], [wf - 170, 318], [wf - 140, 282], [wf - 95, 268], [wf - 60, 250], [wf - 12, 254], [wf + 14, 254], [wf + 44, 236], [wf + 90, 246], [wf + 120, 226], [wf + 170, 262], [wf + 215, 300], [wf + 240, 360], [wf + 270, 440]];
        g.fillStyle = W.mix(W.mix(M.stone.dark, M.forestNear.base, .55), M.haze, .18); W.paint.poly(g, rock); g.fill();
        g.save(); W.paint.poly(g, rock); g.clip();
        W.paint.mountains(g, r, { pts: rock.slice(1, -1), bottom: 460, col: { base: W.mix(M.stone.dark, M.forestNear.base, .5), light: M.stone.light, shadow: M.stone.deep }, haze: M.haze, hazeMid: .15, hazeFoot: .5, sunDir: sd, density: .9, streak: 70, dabs: 40 });
        W.paint.dabs(g, r, { n: 90, x0: wf - 240, x1: wf + 260, y0: 240, y1: 440, len: [10, 34], w: [3, 7], color: [M.stone.base, M.stone.light, M.stone.deep], alpha: .22, angle: Math.PI / 2 });
        for (let i = 0; i < 26; i++) { const x = wf - 220 + r() * 460; if (Math.abs(x - wf) < 22) continue; W.paint.pineSimple(g, x, 262 + Math.pow(Math.abs(x - wf) / 240, 1.6) * 90 + 6 + r() * 30, 18 + r() * 22, W.mix(M.forestNear.base, M.haze, .15), M.forestNear.light, r, sd); }
        g.restore();
        // water channel (animated streaks are drawn on top each frame)
        const fall = g.createLinearGradient(0, 290, 0, 420);
        fall.addColorStop(0, M.water.top); fall.addColorStop(1, W.mix(M.water.glint, M.water.top, .3));
        g.fillStyle = fall; g.beginPath(); g.moveTo(wf - 6, 253); g.quadraticCurveTo(wf - 9, 330, wf - 13, 418); g.lineTo(wf + 15, 418); g.quadraticCurveTo(wf + 11, 330, wf + 8, 253); g.closePath(); g.fill();
        g.fillStyle = W.rgba(M.water.deep, .35); g.fillRect(wf - 2, 256, 3, 160);
      }
      // meadow hills
      g.beginPath(); g.moveTo(x0, 530);
      for (let x = x0; x <= x1 + 6; x += 6) g.lineTo(x, valleyY(x));
      g.lineTo(x1 + 6, 530); g.closePath();
      const gr = g.createLinearGradient(0, 380, 0, 520); gr.addColorStop(0, c.meadow); gr.addColorStop(1, W.mix(c.base, M.haze, .2));
      g.fillStyle = gr; g.fill();
      g.save(); g.clip();
      W.paint.dabs(g, r, { n: (x1 - x0) / 6, x0, x1, y0: 380, y1: 470, len: [8, 22], w: [2, 4], color: [c.light, W.shade(c.meadow, -.15)], alpha: .22, angle: 0, jitter: .3 });
      // river ribbon with sky reflection
      for (let x = x0; x <= x1; x += 4) {
        const y = valleyY(x) + 20 + Math.sin(x / 140) * 6, w = 7 + Math.sin(x / 90) * 2.5;
        g.fillStyle = W.mix(c.water, c.waterDark, .15 + .3 * (.5 + .5 * Math.sin(x / 60)));
        g.fillRect(x, y, 4.5, w);
      }
      g.fillStyle = W.rgba(M.haze, .35); g.fillRect(x0, 455, x1 - x0 + 6, 80);
      g.restore();
      // pool under the falls
      if (x1 > wf - 120 && x0 < wf + 120) {
        g.fillStyle = W.rgba(M.water.mid, .9); g.beginPath(); g.ellipse(wf, valleyY(wf) + 18, 70, 9, 0, 0, W.TAU); g.fill();
        g.fillStyle = W.rgba(M.water.glint, .5); g.beginPath(); g.ellipse(wf + 10, valleyY(wf) + 16, 40, 3, 0, 0, W.TAU); g.fill();
      }
      // trees dotted across the meadow
      for (let gx = Math.floor((x0 - 40) / 26) * 26; gx < x1 + 40; gx += 26) {
        const rr = W.rng(gx * 3 + 1);
        if (rr() < .55) continue;
        const x = gx + rr() * 20, h = 26 + rr() * 34, y = valleyY(x) + 4;
        if (rr() < .35) W.paint.aspen(g, x, y, h * .9, M.aspen, rr, sd);
        else W.paint.pineSimple(g, x, y, h, W.mix(M.forestNear.base, M.haze, .25), M.forestNear.light, rr, sd);
      }
      // the cabin
      const cx = 340;
      if (x1 > cx - 60 && x0 < cx + 60) {
        const y = valleyY(cx) + 3;
        g.fillStyle = c.cabin; g.fillRect(cx - 20, y - 18, 40, 18);
        g.fillStyle = W.rgba(c.light, .35); g.fillRect(sd > 0 ? cx : cx - 20, y - 18, 20, 18);
        g.fillStyle = c.roof; g.beginPath(); g.moveTo(cx - 25, y - 17); g.lineTo(cx, y - 34); g.lineTo(cx + 25, y - 17); g.closePath(); g.fill();
        g.fillStyle = W.shade(c.roof, -.2); g.fillRect(cx + 9, y - 36, 5, 12);
        g.fillStyle = c.glow; g.fillRect(cx - 12, y - 12, 6, 6); g.fillRect(cx + 5, y - 12, 6, 6);
      }
    },
    near(g, x0, x1, M) {
      const c = M.forestNear, r = W.rng(4242), sd = M.lightDir;
      g.beginPath(); g.moveTo(x0, 520);
      for (let x = x0; x <= x1 + 6; x += 6) g.lineTo(x, nearY(x));
      g.lineTo(x1 + 6, 520); g.closePath();
      const gr = g.createLinearGradient(0, 400, 0, 520); gr.addColorStop(0, W.mix(M.ground.grass, c.base, .5)); gr.addColorStop(1, W.mix(c.dark, M.haze, .1));
      g.fillStyle = gr; g.fill();
      // density follows the main trail: open meadow, dense grove, sparse tops, nothing at the overlook
      const dens = xl => {
        const mx = xl / .68 + 300;
        if (mx < 380) return .55;
        if (mx < 1380) return .12;
        if (mx < 1800) return .3;
        if (mx < 2850) return .85;
        if (mx < 3500) return .45;
        if (mx < 4200) return .18;
        return 0;
      };
      const trees = [];
      for (let gx = Math.floor((x0 - 90) / 22) * 22; gx < x1 + 90; gx += 22) {
        const rr = W.rng(gx * 5 + 77);
        if (rr() > dens(gx)) continue;
        trees.push({ x: gx + rr() * 18, h: 110 + rr() * 130, kind: rr() < .2 ? 'aspen' : 'pine', s: gx * 5 + 77 });
      }
      for (const t of trees) {
        const rr = W.rng(t.s + 9), y = nearY(t.x) + 6;
        const col = { base: W.mix(c.base, M.haze, .12), light: c.light, dark: c.dark, trunk: c.trunk };
        if (t.kind === 'aspen') W.paint.aspen(g, t.x, y, t.h * .7, { leaf: W.mix(M.aspen.leaf, M.haze, .12), light: M.aspen.light, dark: M.aspen.dark, bark: M.aspen.bark, barkDark: M.aspen.barkDark }, rr, sd);
        else W.paint.pine(g, t.x, y, t.h, col, rr, sd, { fast: true });
      }
      // bushes along the foot
      for (let gx = Math.floor((x0 - 20) / 14) * 14; gx < x1 + 20; gx += 14) {
        const rr = W.rng(gx + 3);
        if (rr() < .4) continue;
        g.fillStyle = W.mix(c.base, M.ground.grass, rr() * .5);
        g.beginPath(); g.ellipse(gx, nearY(gx) + 8, 10 + rr() * 12, 6 + rr() * 6, 0, 0, W.TAU); g.fill();
      }
      const hz = g.createLinearGradient(0, 380, 0, 500); hz.addColorStop(0, W.rgba(M.mist, 0)); hz.addColorStop(1, W.rgba(M.mist, .22));
      g.fillStyle = hz; g.fillRect(x0, 380, x1 - x0 + 6, 130);
    },
    main(g, x0, x1, M) { paintMain(g, x0, x1, M); }
  };

  /* ---------- The walkable layer ---------- */
  const backTrees = (function () {
    const r = W.rng(2024), out = [];
    const add = (x, h, kind) => out.push({ x, h, kind, s: (x * 13) | 0 });
    add(40, 360, 'pine'); add(120, 300, 'pine'); add(390, 260, 'pine');
    for (let x = 470; x < 1380; x += 60 + r() * 120) add(x, 150 + r() * 90, r() < .7 ? 'aspen' : 'pine');
    add(1420, 300, 'pine'); add(1790, 280, 'pine');
    for (let x = 1860; x < 2900; x += 38 + r() * 46) if (Math.abs(x - G.FIRE) > 60) add(x, 260 + r() * 140, r() < .15 ? 'aspen' : 'pine');
    for (let x = 3480; x < 4300; x += 110 + r() * 160) add(x, 180 + r() * 120, r() < .5 ? 'aspen' : 'pine');
    add(4290, 250, 'pine');
    return out;
  })();
  G.backTrees = backTrees;

  function trailPath(g, xa, xb, back, front) {
    g.beginPath();
    g.moveTo(xa, G.groundY(xa) - back);
    for (let x = xa; x <= xb; x += 4) g.lineTo(x, G.groundY(x) - back);
    for (let x = xb; x >= xa; x -= 4) g.lineTo(x, G.groundY(x) + front);
    g.closePath();
  }

  function paintMain(g, x0, x1, M) {
    const gr = M.ground, sd = M.lightDir, r = W.rng(((x0 + 1000) * 7) | 0);
    const B = G.BRIDGE;
    const lowEnd = G.CLIFF;
    const yb = x => G.groundY(x) - 7;

    // 1. trees behind the trail
    for (const t of backTrees) {
      if (t.x < x0 - 120 || t.x > x1 + 120) continue;
      const rr = W.rng(t.s);
      const y = (t.x > G.CLIFF ? G.plateau(t.x) : G.groundY(t.x)) - 6;
      if (t.kind === 'aspen') W.paint.aspen(g, t.x, y, t.h * .62, M.aspen, rr, sd);
      else W.paint.pine(g, t.x, y, t.h, M.pine, rr, sd);
    }

    // 2. the hill and the tower
    if (x1 > 2900 && x0 < 3700) paintHill(g, M);

    // 3. lower ground mass
    const groundFill = (xa, xb, topf) => {
      if (xb <= xa) return;
      g.beginPath(); g.moveTo(xa, 660);
      for (let x = xa; x <= xb; x += 4) g.lineTo(x, topf(x));
      g.lineTo(xb, topf(xb)); g.lineTo(xb, 660); g.closePath();
      const gg = g.createLinearGradient(0, 400, 0, 640);
      gg.addColorStop(0, gr.grass); gg.addColorStop(.35, gr.grassDark); gg.addColorStop(1, gr.deep);
      g.fillStyle = gg; g.fill();
    };
    const xa = Math.max(x0, -700), xbL = Math.min(x1, B[0] + 70);
    groundFill(xa, xbL, x => x < B[0] ? yb(x) : bankL(x));
    groundFill(Math.max(x0, B[1] - 70), Math.min(x1, lowEnd + 4), x => x > B[1] ? yb(x) : bankR(x));
    // plateau mass
    if (x1 > G.CLIFF - 10) paintPlateau(g, M, Math.max(x0, G.CLIFF - 10), Math.min(x1, G.END + 40));

    // 4. creek + bridge
    if (x1 > B[0] - 80 && x0 < B[1] + 80) paintCreek(g, M);

    // 5. soil texture
    g.save();
    g.beginPath(); g.rect(x0, 400, x1 - x0, 260); g.clip();
    W.paint.dabs(g, r, { n: (x1 - x0) / 4, x0, x1, y0: 450, y1: 640, len: [6, 20], w: [2, 5], color: [gr.grassDark, gr.deep, gr.grass], alpha: .16, angle: 0, jitter: .4 });
    g.restore();

    // 6. the trail
    const segs = [[Math.max(x0, -700), Math.min(x1, B[0])], [Math.max(x0, B[1]), Math.min(x1, G.CLIFF - 2)], [Math.max(x0, G.CLIFF + 2), Math.min(x1, G.END)]];
    for (const s of segs) {
      if (s[1] <= s[0]) continue;
      // grass back edge
      W.paint.grass(g, r, s[0], s[1], x => G.groundY(x) - 6, [gr.grass, gr.grassLight, gr.grassDark], { h: [5, 15], step: 2.2, w: 1.6, jitter: 3 });
      trailPath(g, s[0], s[1], 6, 9);
      const tg = g.createLinearGradient(0, -8, 0, 10);
      g.fillStyle = gr.trail; g.fill();
      g.save(); trailPath(g, s[0], s[1], 6, 9); g.clip();
      for (let x = s[0]; x < s[1]; x += 5) {
        const y = G.groundY(x);
        g.fillStyle = W.rgba(gr.trailLight, .35 + r() * .25); g.fillRect(x, y - 3 + r() * 4, 4 + r() * 6, 1.6);
        if (r() < .25) { g.fillStyle = W.rgba(gr.trailDark, .6); g.beginPath(); g.ellipse(x + r() * 4, y + r() * 8 - 2, 1.6 + r() * 1.6, 1 + r(), 0, 0, W.TAU); g.fill(); }
      }
      g.fillStyle = W.rgba(gr.trailDark, .45);
      for (let x = s[0]; x < s[1]; x += 4) g.fillRect(x, G.groundY(x) + 6, 4.5, 3);
      g.restore();
      // front edge grass and flowers
      W.paint.grass(g, r, s[0], s[1], x => G.groundY(x) + 11, [gr.grass, gr.grassLight, gr.grassDark, gr.grassDark], { h: [5, 14], step: 2, w: 1.7, jitter: 5 });
      const meadow = (s[0] < 1400 && s[1] > 450) ? 1 : 0;
      W.paint.flowers(g, r, s[0], s[1], x => G.groundY(x) + 12, gr.flowers, (s[1] - s[0]) * (meadow ? .14 : .035), { h: 10, spread: 30, stem: gr.grassDark });
      W.paint.flowers(g, r, s[0], s[1], x => G.groundY(x) - 7, gr.flowers, (s[1] - s[0]) * (meadow ? .12 : .02), { h: 12, spread: 2, stem: gr.grassDark });
    }

    // 7. props
    const near = (x, w) => x + w > x0 && x - w < x1;
    const rocks = [[330, 26, 16], [610, 34, 20], [1110, 40, 22], [1360, 30, 18], [1820, 46, 26], [2240, 30, 16], [2700, 38, 20], [2890, 34, 18], [3630, 30, 18], [3960, 44, 22], [4420, 30, 16]];
    for (const k of rocks) if (near(k[0], 60)) W.paint.rock(g, k[0], G.groundY(k[0]) - 5, k[1], k[2], gr, W.rng(k[0]), sd, true);
    if (near(G.SIGN, 60)) paintSign(g, M);
    if (near(G.STUMP, 40)) paintStump(g, M, G.STUMP);
    if (near(G.FIRE, 120)) paintCamp(g, M);
    if (near(G.SEAT, 80)) W.paint.rock(g, G.SEAT, G.groundY(G.SEAT) - 2, 70, 24, gr, W.rng(99), sd, true);
    // mushrooms in the hollow
    for (const mx of [1930, 2090, 2210, 2470, 2650]) if (near(mx, 20)) {
      const y = G.groundY(mx) - 6;
      for (let i = 0; i < 3; i++) { const xx = mx + i * 6 - 6, h = 5 + i % 2 * 3; g.fillStyle = '#efe2cf'; g.fillRect(xx - 1, y - h, 2.2, h); g.fillStyle = i % 2 ? '#c8553d' : '#d9a066'; g.beginPath(); g.ellipse(xx, y - h, 4.2, 2.6, 0, Math.PI, 0); g.fill(); }
    }
    // the dig spot: a little mound of turned earth
    if (near(G.DIG, 30)) {
      const y = G.groundY(G.DIG) - 4;
      g.fillStyle = W.shade(gr.trailDark, -.1); g.beginPath(); g.ellipse(G.DIG + 8, y, 12, 4, 0, Math.PI, 0); g.fill();
    }
  }
  function bankL(x) { const B = G.BRIDGE; const u = W.clamp((x - B[0]) / 70, 0, 1); return W.lerp(G.base(B[0]) - 7, 492, W.smooth(u)); }
  function bankR(x) { const B = G.BRIDGE; const u = W.clamp((B[1] - x) / 70, 0, 1); return W.lerp(G.base(B[1]) - 7, 492, W.smooth(u)); }

  function paintCreek(g, M) {
    const B = G.BRIDGE, w = M.water, st = M.stone, sd = M.lightDir, r = W.rng(1440);
    // water
    const wg = g.createLinearGradient(0, 486, 0, 540);
    wg.addColorStop(0, w.top); wg.addColorStop(1, w.deep);
    g.fillStyle = wg; g.fillRect(B[0] + 40, 486, B[1] - B[0] - 80, 70);
    g.fillStyle = W.rgba(w.glint, .4);
    for (let i = 0; i < 40; i++) { const x = B[0] + 60 + r() * (B[1] - B[0] - 120); g.fillRect(x, 490 + r() * 40, 6 + r() * 16, 1.4); }
    // creek stones
    for (let i = 0; i < 9; i++) { const x = B[0] + 60 + r() * (B[1] - B[0] - 120); W.paint.rock(g, x, 498 + r() * 26, 14 + r() * 22, 6 + r() * 8, M.ground, r, sd, r() < .5); }
    // far bank, under the arch
    g.fillStyle = W.mix(M.ground.grassDark, w.deep, .3); g.fillRect(B[0] + 40, 470, B[1] - B[0] - 80, 18);
    W.paint.grass(g, r, B[0] + 40, B[1] - 40, () => 488, [M.ground.grassDark, M.ground.grass], { h: [4, 12], step: 3, w: 1.4 });
    // bridge body: arch of fitted stones
    const deck = x => G.groundY(x);
    const archL = B[0] + 52, archR = B[1] - 52, crown = deck((B[0] + B[1]) / 2) + 26;
    g.beginPath();
    g.moveTo(B[0] - 8, deck(B[0]) - 6);
    for (let x = B[0]; x <= B[1]; x += 4) g.lineTo(x, deck(x) - 6);
    g.lineTo(B[1] + 8, deck(B[1]) - 6);
    g.lineTo(B[1] + 8, 520); g.lineTo(archR, 520);
    g.bezierCurveTo(archR, crown + 20, archR - 50, crown, (archL + archR) / 2, crown);
    g.bezierCurveTo(archL + 50, crown, archL, crown + 20, archL, 520);
    g.lineTo(B[0] - 8, 520); g.closePath();
    g.fillStyle = st.base; g.fill();
    g.save(); g.clip();
    g.fillStyle = W.rgba(st.dark, .5); g.fillRect(B[0] - 10, deck(B[0]) + 20, B[1] - B[0] + 20, 200);
    g.strokeStyle = W.rgba(st.deep, .55); g.lineWidth = 1.2;
    for (let row = 0; row < 8; row++) {
      for (let x = B[0] - 10 + (row % 2) * 9; x < B[1] + 10; x += 18) {
        const y = deck(x) + row * 9 - 2;
        g.strokeRect(x, y, 18, 9);
        if (r() < .3) { g.fillStyle = W.rgba(r() < .5 ? st.light : st.moss, .45); g.fillRect(x + 1, y + 1, 16, 7); }
      }
    }
    g.fillStyle = W.rgba(st.light, .4); g.fillRect(B[0] - 10, deck(B[0]) - 8, B[1] - B[0] + 20, 3);
    g.restore();
    // voussoirs around the arch
    g.strokeStyle = W.rgba(st.light, .8); g.lineWidth = 3;
    g.beginPath(); g.moveTo(archL, 520); g.bezierCurveTo(archL, crown + 20, archL + 50, crown, (archL + archR) / 2, crown); g.bezierCurveTo(archR - 50, crown, archR, crown + 20, archR, 520); g.stroke();
    // deck surface + low back parapet
    trailPath(g, B[0] - 4, B[1] + 4, 6, 8);
    g.fillStyle = st.light; g.fill();
    g.save(); trailPath(g, B[0] - 4, B[1] + 4, 6, 8); g.clip();
    for (let x = B[0]; x < B[1]; x += 11) { g.fillStyle = W.rgba(st.dark, .35); g.fillRect(x, deck(x) - 8, 1.2, 20); }
    g.restore();
    for (let x = B[0] + 4; x < B[1] - 4; x += 16) {
      const y = deck(x) - 6;
      g.fillStyle = W.mix(st.base, st.light, r() * .4); W.roundRect(g, x, y - 12, 15, 12, 3); g.fill();
      g.fillStyle = W.rgba(st.light, .6); g.fillRect(x + 2, y - 12, 11, 2.5);
      if (r() < .3) { g.fillStyle = W.rgba(st.moss, .8); g.beginPath(); g.ellipse(x + 8, y - 12, 6, 2.5, 0, 0, W.TAU); g.fill(); }
    }
  }

  function paintHill(g, M) {
    const st = M.stone, gr = M.ground, sd = M.lightDir, r = W.rng(3300), T = G.TOWER;
    // tower: a round stone drum, broken at the top, ivy and a tree growing from it
    const x = T.x, R = T.r, base = G.LOW - 6, top = T.top;
    g.save();
    const body = new Path2D();
    body.moveTo(x - R, base);
    body.lineTo(x - R, top + 40); body.lineTo(x - R + 14, top + 26); body.lineTo(x - R + 30, top + 34); body.lineTo(x - 18, top + 8);
    body.lineTo(x + 6, top + 14); body.lineTo(x + 22, top - 4); body.lineTo(x + 40, top + 6); body.lineTo(x + R - 10, top + 2); body.lineTo(x + R, top + 18);
    body.lineTo(x + R, base); body.closePath();
    const tg = g.createLinearGradient(x - R, 0, x + R, 0);
    const lightC = st.light, darkC = st.dark;
    tg.addColorStop(0, sd > 0 ? darkC : lightC); tg.addColorStop(.55, st.base); tg.addColorStop(1, sd > 0 ? lightC : darkC);
    g.fillStyle = tg; g.fill(body);
    g.clip(body);
    // courses of stone, curving round the drum
    g.strokeStyle = W.rgba(st.deep, .4); g.lineWidth = 1.1;
    for (let y = top; y < base; y += 13) {
      g.beginPath(); g.moveTo(x - R, y); g.quadraticCurveTo(x, y + 7, x + R, y); g.stroke();
      const row = Math.round((y - top) / 13);
      for (let a = -1.3 + (row % 2) * .18; a < 1.4; a += .36) {
        const bx = x + Math.sin(a) * R;
        g.beginPath(); g.moveTo(bx, y + 3.5 * Math.cos(a)); g.lineTo(bx, y + 13); g.stroke();
      }
    }
    W.paint.dabs(g, r, { n: 70, x0: x - R, x1: x + R, y0: top, y1: base, len: [4, 14], w: [2, 5], color: [st.light, st.deep, st.moss], alpha: .2, angle: 0, jitter: .5 });
    // windows: narrow arched slits, dark inside
    const slit = (wx, wy, w, h) => { g.fillStyle = W.shade(st.deep, -.35); g.beginPath(); g.moveTo(wx - w / 2, wy + h); g.lineTo(wx - w / 2, wy); g.arc(wx, wy, w / 2, Math.PI, 0); g.lineTo(wx + w / 2, wy + h); g.closePath(); g.fill(); };
    slit(x - 22, top + 70, 9, 22); slit(x + 30, top + 110, 8, 20); slit(x - 6, top + 150, 10, 18);
    // moss + ivy
    g.fillStyle = W.rgba(st.moss, .9);
    for (let i = 0; i < 120; i++) { const a = r() * 2 - 1, y = top + 10 + Math.pow(r(), 1.6) * (base - top - 10); const ix = x - R * .9 + r() * R * .6; g.beginPath(); g.ellipse(ix, y, 3 + r() * 3, 2 + r() * 2, a, 0, W.TAU); g.fill(); }
    g.restore();
    // the little arched opening at the base (dark)
    const hx = T.hole, hb = G.LOW - 3;
    g.fillStyle = W.shade(st.deep, -.5);
    g.beginPath(); g.moveTo(hx - 17, hb); g.lineTo(hx - 17, hb - 20); g.arc(hx, hb - 20, 17, Math.PI, 0); g.lineTo(hx + 17, hb); g.closePath(); g.fill();
    g.strokeStyle = st.light; g.lineWidth = 3;
    g.beginPath(); g.moveTo(hx - 19, hb); g.lineTo(hx - 19, hb - 20); g.arc(hx, hb - 20, 19, Math.PI, 0); g.lineTo(hx + 19, hb); g.stroke();
    g.strokeStyle = W.rgba(st.deep, .6); g.lineWidth = 1;
    for (let a = Math.PI; a <= W.TAU + .01; a += Math.PI / 5) { g.beginPath(); g.moveTo(hx + Math.cos(a) * 17, hb - 20 + Math.sin(a) * 17); g.lineTo(hx + Math.cos(a) * 21, hb - 20 + Math.sin(a) * 21); g.stroke(); }
    // ferns half hiding it
    g.strokeStyle = gr.grass; g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const fx = hx - 30 + i * 4, s = i < 4 ? -1 : 1; g.beginPath(); g.moveTo(fx, hb + 2); g.quadraticCurveTo(fx + s * 8, hb - 14, fx + s * 16, hb - 10 - i); g.stroke(); }
    for (let i = 0; i < 6; i++) { const fx = hx + 26 + i * 4; g.beginPath(); g.moveTo(fx, hb + 2); g.quadraticCurveTo(fx + 8, hb - 18, fx + 14, hb - 12 - i); g.stroke(); }
    // a crooked little pine growing out of the broken top
    W.paint.pine(g, x + 20, top + 2, 70, M.pine, W.rng(77), sd);
  }

  function paintPlateau(g, M, xa, xb) {
    const st = M.stone, gr = M.ground, sd = M.lightDir, r = W.rng(3341);
    const C = G.CLIFF, E = G.END;
    // the hill: grassy mass from the cliff to the overlook edge
    g.beginPath();
    g.moveTo(C - 6, 660); g.lineTo(C - 6, G.HIGH);
    for (let x = C; x <= Math.min(xb + 4, E); x += 4) g.lineTo(x, G.plateau(x) - 7);
    g.lineTo(E, G.plateau(E) - 7);
    g.lineTo(E + 6, G.plateau(E) + 10); g.lineTo(E - 4, 380); g.lineTo(E + 10, 430); g.lineTo(E - 2, 500); g.lineTo(E + 8, 560); g.lineTo(E - 6, 660);
    g.closePath();
    const pg = g.createLinearGradient(0, G.HIGH, 0, 660);
    pg.addColorStop(0, gr.grass); pg.addColorStop(.3, gr.grassDark); pg.addColorStop(1, gr.deep);
    g.fillStyle = pg; g.fill();
    g.save(); g.clip();
    W.paint.dabs(g, r, { n: (xb - xa) / 2.5, x0: xa, x1: xb, y0: G.HIGH, y1: 660, len: [8, 24], w: [3, 6], color: [gr.grassDark, gr.deep, gr.grass], alpha: .2, angle: 0, jitter: .4 });
    // rocky faces: the cliff he cannot climb, and the drop at the overlook
    const rockFace = (pts) => {
      g.save(); W.paint.blob(g, pts);
      const rg = g.createLinearGradient(0, G.HIGH, 0, 520);
      rg.addColorStop(0, W.mix(st.base, st.dark, .35)); rg.addColorStop(1, st.deep);
      g.fillStyle = rg; g.fill(); g.clip();
      let minx = 1e9, maxx = -1e9; for (const p of pts) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); }
      // big fractured blocks
      for (let y = G.HIGH - 4; y < 560; y += 22 + r() * 16) {
        for (let x = minx - 20; x < maxx; x += 30 + r() * 40) {
          const bw = 28 + r() * 40, bh = 18 + r() * 14;
          g.fillStyle = W.rgba(r() < .5 ? st.base : st.dark, .45);
          W.roundRect(g, x, y, bw, bh, 6); g.fill();
          g.fillStyle = W.rgba(st.light, .3); g.fillRect(x + 3, y, bw - 6, 2.5);
        }
      }
      W.paint.dabs(g, r, { n: 140, x0: minx, x1: maxx, y0: G.HIGH, y1: 560, len: [6, 22], w: [3, 7], color: [st.light, st.dark, st.moss, st.deep], alpha: .22, angle: Math.PI * .5, jitter: .5 });
      const sg = g.createLinearGradient(minx, 0, maxx, 0);
      sg.addColorStop(0, W.rgba(st.deep, sd > 0 ? .4 : 0)); sg.addColorStop(1, W.rgba(st.deep, sd > 0 ? 0 : .4));
      g.fillStyle = sg; g.fillRect(minx, G.HIGH - 10, maxx - minx, 400);
      // moss and hanging grass on the ledges
      g.fillStyle = W.rgba(st.moss, .85);
      for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(minx + r() * (maxx - minx), G.HIGH + r() * 160, 4 + r() * 7, 2 + r() * 2.5, 0, 0, W.TAU); g.fill(); }
      g.restore();
    };
    if (xa < C + 220) rockFace([[C - 10, 452], [C - 14, 410], [C - 4, 376], [C - 12, 344], [C - 2, G.HIGH - 6], [C + 60, G.HIGH - 2], [C + 150, G.HIGH + 4], [C + 190, G.HIGH + 40], [C + 172, 400], [C + 196, 470], [C + 120, 500], [C + 20, 480]]);
    if (xb > E - 160) rockFace([[E - 120, G.HIGH + 30], [E - 60, G.HIGH + 2], [E + 6, G.HIGH + 6], [E + 10, 430], [E + 4, 560], [E - 60, 600], [E - 140, 520], [E - 110, 420]]);
    // emblem carved into the cliff: a ring with a rising-sun line
    const ex = C + 70, ey = 392;
    g.strokeStyle = W.rgba(st.deep, .85); g.lineWidth = 3;
    g.beginPath(); g.arc(ex, ey, 22, 0, W.TAU); g.stroke();
    g.beginPath(); g.arc(ex, ey + 6, 11, Math.PI, 0); g.moveTo(ex - 18, ey + 6); g.lineTo(ex + 18, ey + 6); g.stroke();
    for (let i = 0; i < 5; i++) { const a = Math.PI + (i + .5) * Math.PI / 5; g.beginPath(); g.moveTo(ex + Math.cos(a) * 13, ey + 6 + Math.sin(a) * 13); g.lineTo(ex + Math.cos(a) * 18, ey + 6 + Math.sin(a) * 18); g.stroke(); }
    g.strokeStyle = W.rgba(st.light, .5); g.lineWidth = 1.2; g.beginPath(); g.arc(ex + 1, ey + 1, 22, -2, .6); g.stroke();
    // grassy lip overhanging the top
    W.paint.grass(g, r, xa, Math.min(xb, E), x => G.plateau(x) + 6, [gr.grass, gr.grassLight, gr.grassDark], { h: [5, 12], step: 2.5, w: 1.6 });
    g.restore();
  }

  function paintSign(g, M) {
    const x = G.SIGN, y = G.groundY(x) - 6, wood = '#7a5638', woodL = '#a57a50', woodD = '#4e3524';
    g.fillStyle = woodD; g.fillRect(x - 3, y - 78, 6, 80);
    g.fillStyle = wood; g.fillRect(x - 2.2, y - 78, 3.4, 80);
    const board = (bx, by, w, h, a, text) => {
      g.save(); g.translate(bx, by); g.rotate(a);
      g.fillStyle = woodD; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2 - 6, -h / 2); g.lineTo(w / 2 + 4, 0); g.lineTo(w / 2 - 6, h / 2); g.lineTo(-w / 2, h / 2); g.closePath(); g.fill();
      g.fillStyle = woodL; g.beginPath(); g.moveTo(-w / 2 + 1.5, -h / 2 + 1.5); g.lineTo(w / 2 - 6.5, -h / 2 + 1.5); g.lineTo(w / 2 + 2, 0); g.lineTo(w / 2 - 6.5, h / 2 - 1.5); g.lineTo(-w / 2 + 1.5, h / 2 - 1.5); g.closePath(); g.fill();
      g.fillStyle = '#3d2a1c'; g.font = '600 9.5px Fraunces, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, -2, .5);
      g.restore();
    };
    board(x + 20, y - 66, 58, 15, -.04, 'Larkspur Trail');
    board(x + 16, y - 46, 50, 13, .05, 'Old Tower  2 mi');
  }
  function paintStump(g, M, x) {
    const y = G.groundY(x) - 5;
    g.fillStyle = '#5e4232'; g.beginPath(); g.moveTo(x - 15, y + 2); g.lineTo(x - 11, y - 18); g.lineTo(x + 11, y - 18); g.lineTo(x + 16, y + 2); g.closePath(); g.fill();
    g.fillStyle = '#c9a27a'; g.beginPath(); g.ellipse(x, y - 18, 11.5, 3.8, 0, 0, W.TAU); g.fill();
    g.strokeStyle = '#8f6a4a'; g.lineWidth = .8; g.beginPath(); g.ellipse(x, y - 18, 7, 2.2, 0, 0, W.TAU); g.ellipse(x, y - 18, 3, 1, 0, 0, W.TAU); g.stroke();
    g.fillStyle = W.rgba(M.ground.moss, .9); g.beginPath(); g.ellipse(x - 9, y - 4, 6, 5, 0, 0, W.TAU); g.fill();
  }
  function paintCamp(g, M) {
    const x = G.FIRE, y = G.groundY(x) - 1;
    // log seat behind the trail, to the right
    const lx = x + 58, ly = G.groundY(lx) - 6;
    g.fillStyle = '#5b3f2e'; W.roundRect(g, lx - 26, ly - 13, 52, 13, 6); g.fill();
    g.fillStyle = '#7d5a40'; W.roundRect(g, lx - 25, ly - 13, 50, 5, 3); g.fill();
    g.fillStyle = '#c69d74'; g.beginPath(); g.ellipse(lx + 25, ly - 6.5, 3.5, 6.2, 0, 0, W.TAU); g.fill();
    // fire ring stones
    const r = W.rng(2580);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI, sx = x + Math.cos(a) * 17, sy = y + 2 + Math.sin(a) * -4 + (i % 2);
      g.fillStyle = W.mix(M.ground.rock, M.ground.rockDark, r() * .5); g.beginPath(); g.ellipse(sx, sy, 5.5, 4, 0, 0, W.TAU); g.fill();
      g.fillStyle = W.rgba(M.ground.rockLight, .6); g.beginPath(); g.ellipse(sx + 1, sy - 1.6, 3, 1.4, 0, 0, W.TAU); g.fill();
    }
    g.fillStyle = '#2b2220'; g.beginPath(); g.ellipse(x, y + 1, 12, 3.2, 0, 0, W.TAU); g.fill();
    g.strokeStyle = '#4a3326'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 9, y + 1); g.lineTo(x + 6, y - 5); g.moveTo(x + 9, y + 1); g.lineTo(x - 5, y - 6); g.stroke();
  }

  /* ---------- Build every layer for a mood ---------- */
  G.build = function (M, res) {
    const out = {};
    for (const L of G.layers) {
      const x0 = L.x0 != null ? L.x0 : -950, x1 = L.x1 != null ? L.x1 : Math.ceil(G.END * L.p + 1000);
      const rr = L.id === 'far' || L.id === 'ruin' || L.id === 'mid' ? res * .6 : L.id === 'ffor' ? res * .75 : res;
      out[L.id] = new W.paint.Strip({ x0, x1, y0: L.y0, y1: L.y1, res: rr, paint: (g, a, b) => PAINT[L.id](g, a, b, M) });
    }
    return out;
  };
  /* colour to fill under each layer (below its strip) */
  G.under = function (M, id) {
    switch (id) {
      case 'far': return W.mix(M.far.base, M.haze, .75);
      case 'mid': return W.mix(M.mid.base, M.haze, .7);
      case 'ffor': return W.mix(W.mix(M.forestFar.base, M.haze, .45), M.mist, .6);
      case 'val': return W.mix(M.valley.base, M.haze, .2);
      case 'near': return W.mix(M.forestNear.dark, M.haze, .1);
      case 'main': return M.ground.deep;
    }
    return null;
  };
})(WW);
