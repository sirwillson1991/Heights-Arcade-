/* scenery.js: everything painted once. Background parallax strips (mountains, far
   forest, the valley floor, near forest) and the main playfield, which is cut into
   lazy tiles that are painted just before they scroll into view. */
'use strict';
(function (W) {
  const SC = W.scenery = {};
  const L = W.level, P = W.paint;

  /* ---------- Parallax layers (authored on a 540-tall screen, rest camera) ---------- */
  SC.layers = [
    { id: 'far', p: .04, py: .06, y0: 40, y1: 420 },
    { id: 'mid', p: .1, py: .14, y0: 120, y1: 440 },
    { id: 'ffor', p: .2, py: .26, y0: 250, y1: 480 },
    { id: 'val', p: .3, py: .2, y0: 300, y1: 760 },
    { id: 'near', p: .55, py: .5, y0: 90, y1: 820 }
  ];
  const ffY = x => 380 + Math.sin(x / 170) * 10 + (W.fbm1(77, 3)(x / 90 + 3) - .5) * 14;
  const valY = x => 418 + Math.sin(x / 260) * 10;
  const nearY = x => 470 + Math.sin(x / 310 + 1) * 10;
  const gorgeK = lx => { const mx = lx / .55; return W.smooth((mx - 4650) / 260) * (1 - W.smooth((mx - 6100) / 260)); };

  const PAINT = {
    far(g, x0, x1, M) {
      const pts = P.ridge(3, x0 - 10, x1 + 10, 5, 330, 210, 1 / 240, 1.5);
      P.mountains(g, W.rng(301 + (x0 | 0)), { pts, bottom: 420, col: M.far, haze: M.haze, hazeMid: .3, hazeFoot: .75, sunDir: M.lightDir, snowline: 210, density: .7, streak: 110, rim: .35, dabs: 40 });
    },
    mid(g, x0, x1, M) {
      const pts = P.ridge(9, x0 - 10, x1 + 10, 5, 392, 150, 1 / 175, 1.7);
      P.mountains(g, W.rng(911 + (x0 | 0)), { pts, bottom: 440, col: M.mid, haze: M.haze, hazeMid: .2, hazeFoot: .7, sunDir: M.lightDir, snowline: 280, density: .75, streak: 90, rim: .3, dabs: 50 });
    },
    ffor(g, x0, x1, M) {
      const c = M.forestFar;
      g.beginPath(); g.moveTo(x0, 480);
      for (let x = x0; x <= x1 + 6; x += 6) g.lineTo(x, ffY(x));
      g.lineTo(x1 + 6, 480); g.closePath();
      const gr = g.createLinearGradient(0, 350, 0, 480); gr.addColorStop(0, c.base); gr.addColorStop(1, W.mix(c.base, M.haze, .45));
      g.fillStyle = gr; g.fill();
      for (let gx = Math.floor((x0 - 30) / 9) * 9; gx < x1 + 30; gx += 9) {
        const rr = W.rng(gx * 7 + 13);
        if (rr() < .2) continue;
        const x = gx + rr() * 7, h = 22 + rr() * 30;
        P.pineSimple(g, x, ffY(x) + 6, h, W.mix(c.base, M.haze, rr() * .15), c.light, rr, M.lightDir);
      }
      const hz = g.createLinearGradient(0, 390, 0, 470); hz.addColorStop(0, W.rgba(M.mist, 0)); hz.addColorStop(1, W.rgba(M.mist, .6));
      g.fillStyle = hz; g.fillRect(x0, 390, x1 - x0 + 6, 90);
    },
    val(g, x0, x1, M) {
      const c = M.valley, sd = M.lightDir;
      g.beginPath(); g.moveTo(x0, 760);
      for (let x = x0; x <= x1 + 6; x += 6) g.lineTo(x, valY(x));
      g.lineTo(x1 + 6, 760); g.closePath();
      const gr = g.createLinearGradient(0, 400, 0, 760); gr.addColorStop(0, c.meadow); gr.addColorStop(.4, W.mix(c.base, M.haze, .2)); gr.addColorStop(1, W.mix(M.forestNear.dark, M.haze, .3));
      g.fillStyle = gr; g.fill();
      g.save(); g.clip();
      const r = W.rng(777 + (x0 | 0));
      P.dabs(g, r, { n: (x1 - x0) / 5, x0, x1, y0: 400, y1: 560, len: [8, 22], w: [2, 4], color: [c.light, W.shade(c.meadow, -.15)], alpha: .2, angle: 0, jitter: .3 });
      for (let x = x0; x <= x1; x += 4) {
        const y = valY(x) + 46 + Math.sin(x / 150) * 14, w = 6 + Math.sin(x / 90) * 2.5;
        g.fillStyle = W.mix(c.water, c.waterDark, .15 + .3 * (.5 + .5 * Math.sin(x / 60)));
        g.fillRect(x, y, 4.5, w);
      }
      g.restore();
      for (let gx = Math.floor((x0 - 40) / 18) * 18; gx < x1 + 40; gx += 18) {
        const rr = W.rng(gx * 3 + 1);
        if (rr() < .4) continue;
        const x = gx + rr() * 14, h = 20 + rr() * 30, y = valY(x) + 10 + rr() * 120;
        if (rr() < .45) P.aspen(g, x, y, h * .9, { leaf: W.mix(M.aspen.leaf, M.haze, .3), light: M.aspen.light, dark: W.mix(M.aspen.dark, M.haze, .3), bark: M.aspen.bark, barkDark: M.aspen.barkDark }, rr, sd);
        else P.pineSimple(g, x, y, h, W.mix(M.forestNear.base, M.haze, .3), M.forestNear.light, rr, sd);
      }
      // a far cabin and a sliver of smoke
      if (x1 > 1560 && x0 < 1640) {
        const cx = 1600, y = valY(cx) + 30;
        g.fillStyle = c.cabin; g.fillRect(cx - 14, y - 12, 28, 12);
        g.fillStyle = c.roof; g.beginPath(); g.moveTo(cx - 18, y - 11); g.lineTo(cx, y - 24); g.lineTo(cx + 18, y - 11); g.closePath(); g.fill();
        g.fillStyle = c.glow; g.fillRect(cx - 8, y - 8, 4, 4); g.fillRect(cx + 4, y - 8, 4, 4);
      }
      const hz = g.createLinearGradient(0, 400, 0, 560); hz.addColorStop(0, W.rgba(M.haze, .1)); hz.addColorStop(1, W.rgba(M.haze, .45));
      g.fillStyle = hz; g.fillRect(x0, 400, x1 - x0 + 6, 360);
    },
    near(g, x0, x1, M) {
      const c = M.forestNear, sd = M.lightDir;
      // ground band (drops away over the gorge so the valley shows through)
      const top = x => nearY(x) + gorgeK(x) * 400;
      g.beginPath(); g.moveTo(x0, 820);
      for (let x = x0; x <= x1 + 6; x += 6) g.lineTo(x, top(x));
      g.lineTo(x1 + 6, 820); g.closePath();
      const gr = g.createLinearGradient(0, 440, 0, 820); gr.addColorStop(0, W.mix(M.ground.grass, c.base, .5)); gr.addColorStop(1, W.mix(c.dark, M.haze, .05));
      g.fillStyle = gr; g.fill();
      const dens = lx => { const mx = lx / .55 + 360; if (mx > 4600 && mx < 6200) return 0; if (mx > 2350 && mx < 3500) return .8; if (mx > 6200) return .25; return .4; };
      for (let gx = Math.floor((x0 - 90) / 20) * 20; gx < x1 + 90; gx += 20) {
        const rr = W.rng(gx * 5 + 77);
        if (rr() > dens(gx)) continue;
        const x = gx + rr() * 16, y = top(x) + 8, h = 110 + rr() * 150, kind = rr();
        const col = { base: W.mix(c.base, M.haze, .2), light: c.light, dark: W.mix(c.dark, M.haze, .15), trunk: c.trunk };
        if (kind < .45) P.aspen(g, x, y, h * .75, { leaf: W.mix(M.aspen.leaf, M.haze, .2), light: M.aspen.light, dark: W.mix(M.aspen.dark, M.haze, .2), bark: W.mix(M.aspen.bark, M.haze, .2), barkDark: M.aspen.barkDark }, rr, sd);
        else P.pine(g, x, y, h, col, rr, sd, { fast: true });
      }
      for (let gx = Math.floor((x0 - 20) / 14) * 14; gx < x1 + 20; gx += 14) {
        const rr = W.rng(gx + 3);
        if (rr() < .4 || gorgeK(gx) > .5) continue;
        g.fillStyle = W.mix(c.base, M.ground.grassLight, rr() * .4);
        g.beginPath(); g.ellipse(gx, top(gx) + 10, 10 + rr() * 12, 6 + rr() * 6, 0, 0, W.TAU); g.fill();
      }
      const hz = g.createLinearGradient(0, 380, 0, 560); hz.addColorStop(0, W.rgba(M.mist, 0)); hz.addColorStop(1, W.rgba(M.mist, .25));
      g.fillStyle = hz; g.fillRect(x0, 380, x1 - x0 + 6, 180);
    }
  };

  /* ---------- Lazy tiles (2D) ---------- */
  function Tiles(o) {
    this.size = o.size; this.res = o.res; this.objs = o.objs; this.paintBg = o.paintBg;
    this.map = new Map(); this.max = o.max || 34; this.tick = 0;
  }
  Tiles.prototype.key = (i, j) => i + ',' + j;
  Tiles.prototype.objsIn = function (x0, y0, x1, y1) {
    const out = [];
    for (const ob of this.objs) if (ob.x1 > x0 && ob.x0 < x1 && ob.y1 > y0 && ob.y0 < y1) out.push(ob);
    return out;
  };
  Tiles.prototype.build = function (i, j) {
    const s = this.size, x0 = i * s, y0 = j * s, k = this.key(i, j);
    const list = this.objsIn(x0 - 2, y0 - 2, x0 + s + 2, y0 + s + 2);
    if (!list.length) { this.map.set(k, { empty: true, used: this.tick }); return; }
    const c = W.canvas((s + 2) * this.res, (s + 2) * this.res), g = c.getContext('2d');
    g.setTransform(this.res, 0, 0, this.res, -x0 * this.res, -y0 * this.res);
    list.sort((a, b) => a.z - b.z);
    for (const ob of list) { g.save(); ob.paint(g); g.restore(); }
    this.map.set(k, { c, used: this.tick });
    if (this.map.size > this.max) this.evict();
  };
  Tiles.prototype.evict = function () {
    let n = 0;
    const arr = [...this.map.entries()].filter(e => !e[1].empty).sort((a, b) => a[1].used - b[1].used);
    while (this.map.size > this.max && n < arr.length) { if (arr[n][1].used < this.tick - 2) this.map.delete(arr[n][0]); n++; }
  };
  /* draw everything visible; build missing tiles (up to budget), prefetch neighbours */
  Tiles.prototype.draw = function (ctx, view, budget) {
    this.tick++;
    const s = this.size;
    const i0 = Math.floor(view.x0 / s), i1 = Math.floor(view.x1 / s), j0 = Math.floor(view.y0 / s), j1 = Math.floor(view.y1 / s);
    let built = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = this.key(i, j);
      let t = this.map.get(k);
      if (!t) { this.build(i, j); built++; t = this.map.get(k); }
      t.used = this.tick;
      if (t.empty) continue;
      const sx = (i * s - view.cx) * view.k + view.ax, sy = (j * s - view.cy) * view.k + view.ay;
      ctx.drawImage(t.c, sx, sy, (s + 2) * view.k, (s + 2) * view.k);
    }
    // prefetch one ring out, a tile at a time
    if (built < budget) {
      const dir = view.dir || 1;
      for (let j = j0 - 1; j <= j1 + 1 && built < budget; j++) {
        for (const i of [dir > 0 ? i1 + 1 : i0 - 1, dir > 0 ? i0 - 1 : i1 + 1]) {
          if (!this.map.has(this.key(i, j))) { this.build(i, j); built++; break; }
        }
      }
    }
  };
  Tiles.prototype.warm = function (x0, y0, x1, y1) {
    const s = this.size;
    for (let j = Math.floor(y0 / s); j <= Math.floor(y1 / s); j++) for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) if (!this.map.has(this.key(i, j))) this.build(i, j);
  };

  /* ---------- Static playfield objects ---------- */
  function section(x) {
    if (x < 780) return 'home'; if (x < 1790) return 'meadow'; if (x < 2440) return 'creek'; if (x < 3470) return 'pines';
    if (x < 4450) return 'camp'; if (x < 4900) return 'tower'; return 'sunset';
  }

  function paintGroundChunk(g, M, cx0, cx1, seed) {
    const r = W.rng(seed), Gc = M.ground;
    const near = cx1 > L.GORGE[0] - 60 && cx0 < L.GORGE[1] + 60;
    const bottom = near ? 1560 : 760;
    const top = x => L.groundY(x);
    const sec = section((cx0 + cx1) / 2);
    g.beginPath(); g.moveTo(cx0 - 2, bottom);
    for (let x = cx0 - 2; x <= cx1 + 2; x += 3) g.lineTo(x, top(x));
    g.lineTo(cx1 + 2, bottom); g.closePath();
    const gr = g.createLinearGradient(0, 430, 0, 640);
    const topCol = sec === 'pines' ? W.mix(Gc.grassDark, '#6b4a34', .35) : sec === 'sunset' ? W.mix(Gc.grass, Gc.grassLight, .35) : Gc.grass;
    gr.addColorStop(0, topCol); gr.addColorStop(.12, W.mix(Gc.grassDark, '#5a3f30', .4)); gr.addColorStop(.5, W.mix(Gc.deep, '#3a2a26', .4)); gr.addColorStop(1, '#2a1f22');
    g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    // dirt strata and pebbles
    for (let i = 0; i < 6; i++) {
      const yy = 470 + i * 26 + r() * 10;
      g.strokeStyle = W.rgba('#24182e', .08 + r() * .06); g.lineWidth = 3 + r() * 5;
      g.beginPath(); g.moveTo(cx0 - 4, yy); g.bezierCurveTo(cx0 + (cx1 - cx0) * .3, yy + (r() - .5) * 10, cx0 + (cx1 - cx0) * .7, yy + (r() - .5) * 10, cx1 + 4, yy); g.stroke();
    }
    for (let i = 0; i < (cx1 - cx0) / 18; i++) {
      const x = cx0 + r() * (cx1 - cx0), y = top(x) + 16 + r() * 120;
      g.fillStyle = W.rgba(r() < .5 ? Gc.rockLight : Gc.rockDark, .25); g.beginPath(); g.ellipse(x, y, 2 + r() * 5, 1.5 + r() * 3, 0, 0, W.TAU); g.fill();
    }
    // lit top lip
    g.strokeStyle = W.rgba(sec === 'pines' ? '#b78a5a' : Gc.grassLight, .55); g.lineWidth = 4;
    g.beginPath(); for (let x = cx0 - 2; x <= cx1 + 2; x += 3) { const y = top(x) + 2; if (x === cx0 - 2) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
    // cliff faces for steep walls
    if (near) {
      P.dabs(g, r, { n: 80, x0: cx0, x1: cx1, y0: 300, y1: 1500, len: [14, 40], w: [3, 8], color: [M.stone.base, M.stone.dark, M.stone.light], alpha: .3, angle: Math.PI / 2 });
    }
    g.restore();
    // grass and flowers along the top
    const flat = x => Math.abs(top(x + 2) - top(x - 2)) < 6;
    const yf = x => top(x) + 3;
    const grassCols = sec === 'pines' ? [Gc.grassDark, '#8a6a40', W.mix(Gc.grass, '#a07a48', .4)] : [Gc.grass, Gc.grassLight, Gc.grassDark, W.mix(Gc.grassLight, '#e6b45a', .4)];
    g.lineCap = 'round';
    for (let x = cx0; x < cx1; x += 2.6 + r() * 2.2) {
      if (!flat(x)) continue;
      const h = (sec === 'pines' ? 4 : 7) + r() * (sec === 'meadow' || sec === 'sunset' ? 14 : 8), lean = (r() - .4) * h * .5;
      g.strokeStyle = grassCols[(r() * grassCols.length) | 0]; g.lineWidth = 1.5;
      const y = yf(x) + r() * 3;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * .3, y - h * .6, x + lean, y - h); g.stroke();
    }
    if (sec === 'meadow' || sec === 'home' || sec === 'sunset') {
      const n = (cx1 - cx0) / (sec === 'meadow' ? 12 : 26);
      for (let i = 0; i < n; i++) {
        const x = cx0 + r() * (cx1 - cx0); if (!flat(x)) continue;
        const y = yf(x) + r() * 4, h = 6 + r() * 14;
        g.strokeStyle = W.rgba('#557040', .8); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y - h); g.stroke();
        g.fillStyle = Gc.flowers[(r() * Gc.flowers.length) | 0]; g.beginPath(); g.arc(x, y - h, 1.8 + r() * 2, 0, W.TAU); g.fill();
      }
    }
    if (sec === 'pines') {
      // ferns and fallen cones
      for (let i = 0; i < (cx1 - cx0) / 60; i++) {
        const x = cx0 + r() * (cx1 - cx0); if (!flat(x)) continue;
        const y = yf(x);
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI / 2 + (k - 2) * .45, len = 14 + r() * 10;
          g.strokeStyle = W.rgba(k % 2 ? '#6f7d42' : '#8a8a4a', .9); g.lineWidth = 2;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * len * .6, y + Math.sin(a) * len * .7, x + Math.cos(a) * len, y + Math.sin(a) * len * .55); g.stroke();
        }
      }
      for (let i = 0; i < (cx1 - cx0) / 40; i++) { const x = cx0 + r() * (cx1 - cx0); if (!flat(x)) continue; g.fillStyle = '#7a5236'; g.beginPath(); g.ellipse(x, yf(x) - 1, 3, 2, r(), 0, W.TAU); g.fill(); }
    }
  }

  /* Bark-textured trunk */
  function trunkShape(g, x, yb, yt, wb, wt) {
    g.beginPath();
    g.moveTo(x - wb / 2 - 10, yb + 4);
    g.quadraticCurveTo(x - wb / 2, yb - 4, x - wb / 2, yb - 22);
    g.lineTo(x - wt / 2, yt);
    g.lineTo(x + wt / 2, yt);
    g.lineTo(x + wb / 2, yb - 22);
    g.quadraticCurveTo(x + wb / 2, yb - 4, x + wb / 2 + 10, yb + 4);
    g.closePath();
  }
  function paintTrunk(g, M, t, r) {
    const yb = L.groundY(t.x), yt = t.top - (t.kind === 'pine' ? 30 : 4);
    const wb = t.w * 1.15, wt = t.kind === 'pine' ? 5 : t.w * .62;
    const bark = t.kind === 'aspen' ? M.aspen.bark : t.kind === 'pine' ? '#5d4436' : '#6e4d39';
    const barkD = t.kind === 'aspen' ? M.aspen.barkDark : t.kind === 'pine' ? '#3c2b25' : '#43302a';
    const barkL = t.kind === 'aspen' ? '#fff8ec' : t.kind === 'pine' ? '#8d6a50' : '#a17a58';
    trunkShape(g, t.x, yb, yt, wb, wt);
    g.fillStyle = W.shade(barkD, -.3); g.fill();
    g.save(); g.translate(-1.2, 0); trunkShape(g, t.x, yb, yt, wb - 2.4, wt - 2); g.restore();
    const gr = g.createLinearGradient(t.x - wb / 2, 0, t.x + wb / 2, 0);
    gr.addColorStop(0, barkD); gr.addColorStop(.45, bark); gr.addColorStop(.75, barkL); gr.addColorStop(1, bark);
    g.fillStyle = gr; g.fill();
    g.save(); trunkShape(g, t.x, yb, yt, wb, wt); g.clip();
    if (t.kind === 'aspen') {
      for (let i = 0; i < (yb - yt) / 18; i++) { const y = yt + r() * (yb - yt), x = t.x + (r() - .5) * t.w * .7; g.strokeStyle = W.rgba(barkD, .8); g.lineWidth = 1.6 + r() * 1.6; g.beginPath(); g.moveTo(x - 3, y); g.quadraticCurveTo(x, y - 2, x + 3, y + .5); g.stroke(); }
    } else {
      P.dabs(g, r, { n: (yb - yt) / 3, x0: t.x - wb / 2, x1: t.x + wb / 2, y0: yt, y1: yb, len: [8, 22], w: [1.2, 2.6], color: [barkD, barkL, W.shade(bark, -.2)], alpha: .5, angle: Math.PI / 2, jitter: .15 });
    }
    g.restore();
    // climb marks: little scratch hints so trunks read as climbable
    g.strokeStyle = W.rgba('#ffe7b8', .22); g.lineWidth = 1.2;
    for (let y = yb - 40; y > yt + 30; y -= 34) { g.beginPath(); g.moveTo(t.x - 3, y); g.lineTo(t.x + 1, y - 6); g.moveTo(t.x + 1, y + 2); g.lineTo(t.x + 5, y - 4); g.stroke(); }
  }
  function leafCluster(g, M, x, y, rad, r, kind, n) {
    const cols = kind === 'pine' ? [M.pine.base, M.pine.dark, M.pine.light, W.mix(M.pine.base, M.pine.light, .5)]
      : kind === 'aspen' ? [M.aspen.leaf, M.aspen.light, M.aspen.dark, '#f6c650']
        : ['#d8682c', '#e8a338', '#b8442a', '#f2c25a', '#9a3d28'];
    for (let i = 0; i < (n || 14); i++) {
      const a = r() * W.TAU, d = Math.sqrt(r()) * rad;
      const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d * .7, br = rad * (.28 + r() * .22);
      const lit = (Math.cos(a) * M.lightDir - Math.sin(a)) * d / rad;
      g.fillStyle = lit > .4 ? cols[1] : lit < -.3 ? cols[2] : cols[(r() * 2) | 0 ? 0 : 3];
      g.beginPath(); g.arc(bx, by, br, 0, W.TAU); g.fill();
    }
    g.fillStyle = W.rgba('#fff3d0', .2);
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + (r() - .5) * rad, y - rad * .3 + (r() - .5) * rad * .5, 1.6 + r() * 2, 0, W.TAU); g.fill(); }
  }
  function paintBranch(g, M, t, b, r) {
    const left = b[1] <= t.x + 2;
    const x0 = left ? t.x : t.x, tip = left ? b[0] : b[1], y = b[2];
    const bark = t.kind === 'aspen' ? '#e2d8c6' : t.kind === 'pine' ? '#5d4436' : '#6e4d39';
    const barkD = t.kind === 'aspen' ? '#8d7d70' : t.kind === 'pine' ? '#33251f' : '#3d2b24';
    const len = Math.abs(tip - x0), dir = left ? -1 : 1;
    const th0 = t.kind === 'oak' ? 11 : 8, th1 = 3.4;
    g.beginPath();
    g.moveTo(x0, y - .5);
    g.quadraticCurveTo(x0 + dir * len * .5, y - 1.2, tip, y);
    g.quadraticCurveTo(tip + dir * 3, y + th1 * .6, tip, y + th1);
    g.quadraticCurveTo(x0 + dir * len * .55, y + th0 * .7, x0, y + th0 + 6);
    g.closePath();
    g.fillStyle = W.shade(barkD, -.25); g.lineWidth = 2.2; g.strokeStyle = W.shade(barkD, -.35); g.stroke();
    g.fillStyle = bark; g.fill();
    g.save(); g.clip();
    g.fillStyle = W.rgba(barkD, .55); g.fillRect(Math.min(x0, tip) - 4, y + th1 * .9, len + 8, th0 + 6);
    g.restore();
    g.strokeStyle = W.rgba('#ffe2b0', .55); g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 + dir * len * .5, y - .8, tip - dir * 3, y + .2); g.stroke();
    // twigs and leaves at the tip; foliage sits above and below but never on the walking line
    g.strokeStyle = bark; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(tip - dir * 10, y + 1); g.lineTo(tip + dir * 6, y - 12); g.moveTo(tip - dir * 22, y + 2); g.lineTo(tip - dir * 14, y - 14); g.stroke();
    if (t.kind === 'pine') {
      // drooping needle boughs under the branch
      for (let k = 0; k < len / 14; k++) {
        const x = x0 + dir * (10 + k * 14 + r() * 6), d = 1 - (k * 14) / len;
        g.fillStyle = k % 2 ? M.pine.base : M.pine.dark;
        g.beginPath(); g.moveTo(x - dir * 10, y + 4); g.quadraticCurveTo(x, y + 4 + 16 * d + 6, x + dir * 14, y + 6 + 8 * d); g.lineTo(x + dir * 12, y + 3); g.closePath(); g.fill();
        g.fillStyle = W.rgba(M.pine.light, .55); g.beginPath(); g.moveTo(x - dir * 8, y + 4); g.quadraticCurveTo(x, y + 8 + 6 * d, x + dir * 10, y + 5); g.closePath(); g.fill();
      }
      leafCluster(g, M, tip - dir * 4, y - 14, 13, r, 'pine', 9);
    } else {
      leafCluster(g, M, tip - dir * 2, y - 20, 18, r, t.kind, 14);
      leafCluster(g, M, tip - dir * 26, y + 16, 11, r, t.kind, 7);
    }
  }
  function paintCanopy(g, M, t, r) {
    if (t.kind === 'pine') {
      // a full painted pine behind the walkable boughs, a shade darker so branches pop
      const yb = L.groundY(t.x), h = yb - t.top + 70;
      const col = { base: W.mix(M.pine.base, M.pine.dark, .35), light: W.mix(M.pine.light, M.pine.base, .35), dark: W.shade(M.pine.dark, -.1), trunk: '#4a3830' };
      P.pine(g, t.x, yb - 30, h - 30, col, r, M.lightDir, {});
      return;
    }
    const yb = L.groundY(t.x);
    const top = t.top, span = t.kind === 'oak' ? 130 : 60;
    const n = t.kind === 'oak' ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const x = t.x + (r() - .5) * span * 1.6, y = top - 20 + r() * Math.min(160, (yb - top) * .55);
      g.globalAlpha = .9; leafCluster(g, M, x, y - 10, t.kind === 'oak' ? 36 : 22, r, t.kind, t.kind === 'oak' ? 18 : 12); g.globalAlpha = 1;
    }
    leafCluster(g, M, t.x, top - 26, t.kind === 'oak' ? 46 : 26, r, t.kind, 20);
  }

  function paintHomeDoor(g) {
    const x = 284, y = 332;
    g.fillStyle = '#3d2a22'; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x - 9, y - 16); g.arc(x, y - 16, 9, Math.PI, 0); g.lineTo(x + 9, y); g.closePath(); g.fill();
    g.fillStyle = '#b5512e'; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x - 7, y - 16); g.arc(x, y - 16, 7, Math.PI, 0); g.lineTo(x + 7, y); g.closePath(); g.fill();
    g.strokeStyle = '#7a3420'; g.lineWidth = 1; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 3.5, y); g.lineTo(x + i * 3.5, y - 20 + Math.abs(i) * 2); g.stroke(); }
    g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(x, y - 17, 2.6, 0, W.TAU); g.fill();
    g.fillStyle = '#e8c35a'; g.beginPath(); g.arc(x + 4.5, y - 8, 1.1, 0, W.TAU); g.fill();
    // a little window above and an acorn mailbox
    g.fillStyle = '#3d2a22'; g.beginPath(); g.arc(306, 292, 5.5, 0, W.TAU); g.fill();
    g.fillStyle = '#ffdc96'; g.beginPath(); g.arc(306, 292, 4, 0, W.TAU); g.fill();
    g.strokeStyle = '#3d2a22'; g.lineWidth = 1; g.beginPath(); g.moveTo(302, 292); g.lineTo(310, 292); g.moveTo(306, 288); g.lineTo(306, 296); g.stroke();
    g.strokeStyle = '#5a3c2a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(206, 332); g.lineTo(206, 316); g.stroke();
    W.drawAcorn(g, 206, 312, .8, 0);
  }

  function paintSign(g) {
    const x = 120, y = L.groundY(120);
    g.fillStyle = '#5a3c2a'; g.fillRect(x - 2, y - 46, 4, 46);
    g.save(); g.translate(x, y - 40); g.rotate(-.04);
    g.fillStyle = '#3d2a22'; g.beginPath(); g.moveTo(-34, -11); g.lineTo(28, -11); g.lineTo(38, 0); g.lineTo(28, 11); g.lineTo(-34, 11); g.closePath(); g.fill();
    g.fillStyle = '#c99a62'; g.beginPath(); g.moveTo(-32, -9); g.lineTo(27, -9); g.lineTo(35, 0); g.lineTo(27, 9); g.lineTo(-32, 9); g.closePath(); g.fill();
    g.fillStyle = '#4a2f22'; g.font = '600 10px Fraunces, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Larkspur', 0, .5);
    g.restore();
  }

  function paintRock(g, M, s, r) {
    const w = s.x1 - s.x0, h = s.y1 - s.y0, cx = (s.x0 + s.x1) / 2;
    if (s.kind === 'log') {
      const y = s.y0, hh = Math.min(28, h);
      g.fillStyle = '#3e2a22'; g.beginPath(); g.roundRect(s.x0 - 2, y - 2, w + 4, hh + 6, 14); g.fill();
      g.fillStyle = '#7a5238'; g.beginPath(); g.roundRect(s.x0, y, w, hh + 2, 13); g.fill();
      g.fillStyle = W.rgba('#c6905e', .6); g.fillRect(s.x0 + 8, y + 2, w - 16, 3);
      P.dabs(g, r, { n: 20, x0: s.x0 + 8, x1: s.x1 - 8, y0: y + 4, y1: y + hh, len: [10, 26], w: [1, 2], color: ['#4e3426', '#9c7050'], alpha: .6, angle: 0, jitter: .1 });
      g.fillStyle = '#d9b07a'; g.beginPath(); g.ellipse(s.x1 - 2, y + hh / 2 + 1, 6, hh / 2, 0, 0, W.TAU); g.fill();
      g.strokeStyle = '#9c6c44'; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(s.x1 - 2, y + hh / 2 + 1, 6 * k / 4, hh / 2 * k / 4, 0, 0, W.TAU); g.stroke(); }
      g.fillStyle = '#8a9b52'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(s.x0 + 14 + r() * (w - 30), y + 1, 5 + r() * 6, 2.4, 0, 0, W.TAU); g.fill(); }
      return;
    }
    if (s.kind === 'parapet') {
      g.fillStyle = M.stone.dark; g.fillRect(s.x0, s.y0, w, h);
      g.fillStyle = W.rgba(M.stone.light, .6); g.fillRect(s.x0, s.y0, w, 3);
      return;
    }
    const col = { rock: M.ground.rock, rockLight: M.ground.rockLight, rockDark: M.ground.rockDark, moss: M.ground.moss };
    if (s.kind === 'stone') {
      g.fillStyle = W.shade(col.rockDark, -.2); g.beginPath(); g.roundRect(s.x0 - 1, s.y0 - 1, w + 2, h + 2, 10); g.fill();
      g.fillStyle = col.rock; g.beginPath(); g.roundRect(s.x0, s.y0, w, h, 9); g.fill();
      g.fillStyle = W.rgba(col.rockLight, .7); g.beginPath(); g.ellipse(cx, s.y0 + 4, w * .36, 3.4, 0, 0, W.TAU); g.fill();
      g.fillStyle = col.moss; g.beginPath(); g.ellipse(cx - 6, s.y0 + 1, 8, 2.4, 0, 0, W.TAU); g.fill();
      return;
    }
    // boulder sized to its box (flat-ish top so it reads as standable)
    const pts = [[s.x0 - 4, s.y1 + 4], [s.x0, s.y0 + h * .4], [s.x0 + w * .16, s.y0 + 2], [s.x0 + w * .5, s.y0 - 1], [s.x1 - w * .16, s.y0 + 2], [s.x1, s.y0 + h * .4], [s.x1 + 4, s.y1 + 4]];
    g.fillStyle = W.shade(col.rockDark, -.25); g.save(); g.translate(0, 1.5); P.blob(g, pts); g.fill(); g.restore();
    g.fillStyle = col.rock; P.blob(g, pts); g.fill();
    g.save(); P.blob(g, pts); g.clip();
    g.fillStyle = W.rgba(col.rockDark, .5); g.beginPath(); g.ellipse(cx - M.lightDir * w * .3, s.y1, w * .5, h * .9, 0, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(col.rockLight, .7); g.beginPath(); g.ellipse(cx + M.lightDir * w * .1, s.y0 + 4, w * .36, 5, 0, 0, W.TAU); g.fill();
    P.dabs(g, r, { n: 12, x0: s.x0, x1: s.x1, y0: s.y0, y1: s.y1, len: [4, 12], w: [1.5, 3.5], color: [col.rockLight, col.rockDark], alpha: .3, angle: -.4 });
    g.restore();
    g.fillStyle = col.moss; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(s.x0 + 8 + r() * (w - 16), s.y0 + 1 + r() * 3, 3 + r() * 5, 2, 0, 0, W.TAU); g.fill(); }
  }

  function paintTower(g, M, r) {
    const T = L.TOWER, cx = (T.x0 + T.x1) / 2, w = T.x1 - T.x0, S = M.stone;
    // base mound
    g.fillStyle = W.mix(S.dark, M.ground.grassDark, .4); g.beginPath(); g.ellipse(cx, T.base + 4, w * .72, 18, 0, 0, W.TAU); g.fill();
    // body
    const gr = g.createLinearGradient(T.x0, 0, T.x1, 0);
    gr.addColorStop(0, S.deep); gr.addColorStop(.25, S.dark); gr.addColorStop(.62, S.base); gr.addColorStop(.85, S.light); gr.addColorStop(1, S.base);
    g.fillStyle = gr; g.fillRect(T.x0, T.top, w, T.base - T.top + 4);
    // bricks
    g.save(); g.beginPath(); g.rect(T.x0, T.top, w, T.base - T.top + 4); g.clip();
    for (let y = T.top, row = 0; y < T.base; y += 18, row++) {
      g.strokeStyle = W.rgba(S.deep, .45); g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(T.x0, y); g.lineTo(T.x1, y); g.stroke();
      for (let x = T.x0 + (row % 2) * 17; x < T.x1; x += 34) {
        // bricks narrow toward the edges to suggest a round tower
        const u = (x - T.x0) / w, xx = T.x0 + (1 - Math.cos(u * Math.PI)) / 2 * w;
        g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + 18); g.stroke();
        if (r() < .12) { g.fillStyle = W.rgba(r() < .5 ? S.light : S.deep, .18); g.fillRect(xx + 1, y + 1, 14, 16); }
      }
    }
    P.dabs(g, r, { n: 160, x0: T.x0, x1: T.x1, y0: T.top, y1: T.base, len: [6, 18], w: [2, 5], color: [S.light, S.deep, S.moss], alpha: .14, angle: Math.PI / 2 });
    // moss and cracks
    for (let i = 0; i < 18; i++) { const x = T.x0 + r() * w, y = T.top + r() * (T.base - T.top); g.fillStyle = W.rgba(S.moss, .6); g.beginPath(); g.ellipse(x, y, 6 + r() * 14, 3 + r() * 5, 0, 0, W.TAU); g.fill(); }
    g.strokeStyle = W.rgba(S.deep, .7); g.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) { let x = T.x0 + 20 + r() * (w - 40), y = T.top + r() * (T.base - T.top); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .5) * 12; y += 8 + r() * 10; g.lineTo(x, y); } g.stroke(); }
    g.restore();
    // windows
    const win = (x, y, ww, hh) => {
      g.fillStyle = S.deep; g.beginPath(); g.moveTo(x - ww / 2, y + hh); g.lineTo(x - ww / 2, y); g.arc(x, y, ww / 2, Math.PI, 0); g.lineTo(x + ww / 2, y + hh); g.closePath(); g.fill();
      g.fillStyle = W.rgba('#ffd59a', .25); g.beginPath(); g.moveTo(x - ww / 2 + 2, y + hh); g.lineTo(x - ww / 2 + 2, y); g.arc(x, y, ww / 2 - 2, Math.PI, 0); g.lineTo(x + ww / 2 - 2, y + hh); g.closePath(); g.fill();
    };
    win(cx - 40, 180, 16, 30); win(cx + 36, 60, 14, 26); win(cx - 20, -40, 20, 36); win(cx + 20, 380, 26, 46); win(cx - 50, -150, 12, 22);
    // crenellations
    g.fillStyle = S.dark;
    for (let x = T.x0 - 6; x < T.x1 + 6; x += 28) { g.fillRect(x, T.top - 26, 16, 28); g.fillStyle = W.rgba(S.light, .6); g.fillRect(x, T.top - 26, 16, 3); g.fillStyle = S.dark; }
    g.fillStyle = S.base; g.fillRect(T.x0 - 10, T.top - 2, w + 20, 10);
    // bell arch
    const B = T.bell;
    g.fillStyle = S.dark; g.fillRect(B.x - 46, T.top - 84, 10, 84); g.fillRect(B.x + 36, T.top - 84, 10, 84);
    g.fillStyle = S.base; g.beginPath(); g.moveTo(B.x - 52, T.top - 80); g.quadraticCurveTo(B.x, T.top - 126, B.x + 52, T.top - 80); g.lineTo(B.x + 52, T.top - 72); g.quadraticCurveTo(B.x, T.top - 112, B.x - 52, T.top - 72); g.closePath(); g.fill();
    g.fillStyle = W.rgba(S.light, .7); g.beginPath(); g.moveTo(B.x - 52, T.top - 80); g.quadraticCurveTo(B.x, T.top - 126, B.x + 52, T.top - 80); g.lineTo(B.x + 48, T.top - 82); g.quadraticCurveTo(B.x, T.top - 122, B.x - 48, T.top - 82); g.closePath(); g.fill();
    g.strokeStyle = '#3a2e2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(B.x, T.top - 98); g.lineTo(B.x, B.y - 14); g.stroke();
  }
  function paintIvy(g, M, v, r) {
    const cols = ['#5d7a3a', '#7d9a48', '#9fb05a', '#c49a3c', '#b8642c'];
    g.strokeStyle = '#4a3a2a'; g.lineWidth = 2.2;
    for (let k = -1; k <= 1; k += 2) {
      g.beginPath(); g.moveTo(v.x + k * 3, v.y1);
      for (let y = v.y1; y > v.y0 - 6; y -= 10) g.lineTo(v.x + k * 3 + Math.sin(y / 14 + k) * 4, y);
      g.stroke();
    }
    for (let y = v.y1; y > v.y0 - 8; y -= 5) {
      const x = v.x + (r() - .5) * v.w * 1.6;
      g.fillStyle = cols[(r() * cols.length) | 0];
      g.save(); g.translate(x, y); g.rotate(r() * W.TAU);
      g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(5, -2, 0, 5); g.quadraticCurveTo(-5, -2, 0, -5); g.fill();
      g.restore();
    }
  }
  function paintLedge(g, M, l, r) {
    const S = M.stone, w = l[1] - l[0];
    g.fillStyle = W.rgba('#24182e', .25); g.beginPath(); g.moveTo(l[0] + 6, l[2] + 10); g.lineTo(l[1] - 6, l[2] + 10); g.lineTo(l[1] - 18, l[2] + 26); g.lineTo(l[0] + 18, l[2] + 26); g.fill();
    g.fillStyle = S.deep; g.beginPath(); g.roundRect(l[0], l[2] - 1, w, 12, 3); g.fill();
    g.fillStyle = S.base; g.beginPath(); g.roundRect(l[0] + 1, l[2], w - 2, 9, 3); g.fill();
    g.fillStyle = W.rgba(S.light, .85); g.fillRect(l[0] + 3, l[2], w - 6, 2.4);
    for (let x = l[0] + 20 + r() * 10; x < l[1] - 10; x += 26 + r() * 14) { g.strokeStyle = W.rgba(S.deep, .6); g.lineWidth = 1; g.beginPath(); g.moveTo(x, l[2] + 1); g.lineTo(x, l[2] + 9); g.stroke(); }
    g.fillStyle = S.moss; g.beginPath(); g.ellipse(l[0] + w * (.2 + r() * .6), l[2] + 1, 8, 2.2, 0, 0, W.TAU); g.fill();
  }

  function paintCamp(g, M, r) {
    const C = L.CAMP;
    // tent
    const tx = C.tent, ty = L.groundY(tx);
    g.fillStyle = '#3a2a24'; g.beginPath(); g.moveTo(tx - 44, ty + 2); g.lineTo(tx, ty - 52); g.lineTo(tx + 44, ty + 2); g.closePath(); g.fill();
    g.fillStyle = '#c9773e'; g.beginPath(); g.moveTo(tx - 41, ty); g.lineTo(tx, ty - 48); g.lineTo(tx + 41, ty); g.closePath(); g.fill();
    g.fillStyle = W.rgba('#ffd59a', .45); g.beginPath(); g.moveTo(tx, ty - 48); g.lineTo(tx + 41, ty); g.lineTo(tx + 10, ty); g.closePath(); g.fill();
    g.fillStyle = '#5a3424'; g.beginPath(); g.moveTo(tx - 12, ty); g.lineTo(tx, ty - 30); g.lineTo(tx + 12, ty); g.closePath(); g.fill();
    g.fillStyle = W.rgba('#ffcf7a', .55); g.beginPath(); g.moveTo(tx - 8, ty); g.lineTo(tx, ty - 22); g.lineTo(tx + 4, ty); g.closePath(); g.fill();
    g.strokeStyle = '#3a2a24'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(tx, ty - 48); g.lineTo(tx, ty - 58); g.moveTo(tx - 41, ty); g.lineTo(tx - 56, ty + 2); g.moveTo(tx + 41, ty); g.lineTo(tx + 56, ty + 2); g.stroke();
    // lantern pole
    const lx = C.lantern, ly = L.groundY(lx);
    g.strokeStyle = '#4a3326'; g.lineWidth = 3; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx, ly - 60); g.quadraticCurveTo(lx, ly - 68, lx + 12, ly - 66); g.stroke();
    // log seat
    const sx = C.seat, sy = L.groundY(sx);
    g.fillStyle = '#3e2a22'; g.beginPath(); g.roundRect(sx - 34, sy - 16, 68, 17, 8); g.fill();
    g.fillStyle = '#7a5238'; g.beginPath(); g.roundRect(sx - 32, sy - 15, 64, 14, 7); g.fill();
    g.fillStyle = W.rgba('#c6905e', .6); g.fillRect(sx - 26, sy - 14, 52, 2.5);
    g.fillStyle = '#d9b07a'; g.beginPath(); g.ellipse(sx + 31, sy - 8, 3.5, 6.5, 0, 0, W.TAU); g.fill();
    // backpack leaning on the log
    const bx = sx - 44, by = sy;
    g.fillStyle = '#922a20'; g.beginPath(); g.roundRect(bx - 9, by - 24, 18, 24, 6); g.fill();
    g.fillStyle = '#cf3e2e'; g.beginPath(); g.roundRect(bx - 8, by - 23, 16, 22, 5); g.fill();
    g.fillStyle = '#ee6b4d'; g.fillRect(bx - 6, by - 13, 12, 6);
    g.fillStyle = '#a7845c'; g.fillRect(bx - 9, by - 26, 18, 4);
    // fire ring
    const fx = C.fire, fy = L.groundY(fx);
    for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; P.rock(g, fx + Math.cos(a) * 22, fy + 2, 13, 8, M.ground, r, M.lightDir, false); }
    g.fillStyle = '#2a1e1c'; g.beginPath(); g.ellipse(fx, fy, 18, 4, 0, 0, W.TAU); g.fill();
    // dog bed: flattened grass circle
    g.fillStyle = W.rgba('#c3b86a', .5); g.beginPath(); g.ellipse(C.dog, L.groundY(C.dog) + 1, 30, 4, 0, 0, W.TAU); g.fill();
  }

  function paintCreekBanks(g, M, r) {
    const W0 = L.WATER;
    g.fillStyle = W.mix(M.ground.trailDark, '#3a2a24', .4);
    for (const x of [W0.x0 - 4, W0.x1 + 4]) { g.beginPath(); g.ellipse(x, W0.y + 8, 22, 16, 0, 0, W.TAU); g.fill(); }
    // reeds and cattails
    for (const [a, b] of [[W0.x0 - 50, W0.x0 + 14], [W0.x1 - 14, W0.x1 + 50]]) {
      for (let i = 0; i < 14; i++) {
        const x = a + r() * (b - a), y = Math.min(L.groundY(x), W0.y + 2) + 2, h = 20 + r() * 26;
        g.strokeStyle = r() < .5 ? '#6f7d42' : '#8a8a4a'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * 6, y - h * .6, x + (r() - .5) * 10, y - h); g.stroke();
        if (r() < .35) { g.fillStyle = '#6a4630'; g.beginPath(); g.ellipse(x + (r() - .5) * 2, y - h + 3, 2.2, 5.5, 0, 0, W.TAU); g.fill(); }
      }
    }
  }

  function paintStumps(g, M) {
    for (const cp of L.checkpoints) {
      if (cp.hidden || cp.start) continue;
      const x = cp.x, y = L.groundY(x);
      g.fillStyle = '#3e2a22'; g.beginPath(); g.moveTo(x - 13, y + 2); g.lineTo(x - 10, y - 12); g.lineTo(x + 10, y - 12); g.lineTo(x + 13, y + 2); g.closePath(); g.fill();
      g.fillStyle = '#7a5238'; g.beginPath(); g.moveTo(x - 11, y + 1); g.lineTo(x - 8.5, y - 11); g.lineTo(x + 8.5, y - 11); g.lineTo(x + 11, y + 1); g.closePath(); g.fill();
      g.fillStyle = '#d9b07a'; g.beginPath(); g.ellipse(x, y - 12, 9, 3, 0, 0, W.TAU); g.fill();
      g.strokeStyle = '#9c6c44'; g.lineWidth = .8; g.beginPath(); g.ellipse(x, y - 12, 5, 1.6, 0, 0, W.TAU); g.stroke();
      g.strokeStyle = '#4a3326'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 4, y - 12); g.lineTo(x + 4, y - 36); g.stroke();
    }
  }

  function paintSunsetBits(g, M, r) {
    // a carved bench on the overlook
    const x = 6460, y = L.groundY(x);
    g.fillStyle = '#4a3326'; g.fillRect(x - 22, y - 14, 4, 14); g.fillRect(x + 18, y - 14, 4, 14);
    g.fillStyle = '#7a5238'; g.beginPath(); g.roundRect(x - 26, y - 18, 52, 6, 3); g.fill();
    g.fillStyle = W.rgba('#ffd59a', .5); g.fillRect(x - 24, y - 18, 48, 1.6);
  }

  SC.buildObjects = function (M) {
    const objs = [];
    const add = (z, x0, y0, x1, y1, paint) => objs.push({ z, x0, y0, x1, y1, paint });
    // ground chunks
    for (let x = -900; x < 7800; x += 160) {
      const x1 = x + 160;
      let ymin = 1e9, ymax = -1e9;
      for (let xx = x; xx <= x1; xx += 8) { const y = L.groundY(xx); ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); }
      if (ymin > 1300) continue;
      const near = x1 > L.GORGE[0] - 60 && x < L.GORGE[1] + 60;
      const seed = (x + 1000) * 7 + 11;
      add(10, x - 20, ymin - 30, x1 + 20, near ? 1560 : 760, g => paintGroundChunk(g, M, x, x1, seed));
    }
    // trees
    for (const t of L.trees) {
      const yb = L.groundY(t.x);
      add(2, t.x - 140, t.top - 110, t.x + 140, yb, g => paintCanopy(g, M, t, W.rng(t.x * 3 + 1)));
      add(4, t.x - t.w - 20, t.top - 60, t.x + t.w + 20, yb + 8, g => paintTrunk(g, M, t, W.rng(t.x * 5 + 2)));
      for (const b of t.b) add(5, b[0] - 50, b[2] - 50, b[1] + 50, b[2] + 50, g => paintBranch(g, M, t, b, W.rng(b[0] * 11 + b[2])));
    }
    add(6, 190, 280, 320, 340, g => paintHomeDoor(g));
    add(6, 70, 380, 170, 470, g => paintSign(g));
    // tower
    const T = L.TOWER;
    add(3, T.x0 - 120, T.top - 140, T.x1 + 120, T.base + 30, g => paintTower(g, M, W.rng(4242)));
    for (const v of L.IVY) add(6, v.x - 20, v.y0 - 20, v.x + 20, v.y1 + 10, g => paintIvy(g, M, v, W.rng(v.x + v.y0)));
    for (const l of L.TOWER_LEDGES) add(7, l[0] - 4, l[2] - 6, l[1] + 4, l[2] + 30, g => paintLedge(g, M, l, W.rng(l[0] + l[2])));
    // solids
    for (const s of L.solids) add(8, s.x0 - 10, s.y0 - 10, s.x1 + 10, s.y1 + 10, g => paintRock(g, M, s, W.rng(s.x0 * 3 + 7)));
    add(9, L.CAMP.tent - 80, 370, L.CAMP.fire + 60, 480, g => paintCamp(g, M, W.rng(88)));
    add(11, L.WATER.x0 - 80, 400, L.WATER.x1 + 80, 520, g => paintCreekBanks(g, M, W.rng(99)));
    add(11, 0, 300, 4400, 480, g => paintStumps(g, M));
    add(11, 6400, 240, 6520, 300, g => paintSunsetBits(g, M, W.rng(5)));
    return objs;
  };

  SC.build = function (M, unit, dpr, vwUnits) {
    const S = {};
    const bgRes = W.clamp(unit * dpr * .7, .5, 1.1);
    S.strips = SC.layers.map(ly => {
      const vwMax = (vwUnits || 1200) / 1.5 + 300;
      const x0 = -900 * ly.p - vwMax, x1 = 7800 * ly.p + vwMax;
      return { ly, strip: new P.Strip({ x0, x1, y0: ly.y0, y1: ly.y1, res: bgRes * (ly.id === 'near' ? 1 : .8), paint: (g, a, b) => PAINT[ly.id](g, a, b, M) }) };
    });
    S.tiles = new Tiles({ size: 320, res: W.clamp(unit * 1.5 * dpr, 1, 2), objs: SC.buildObjects(M), max: 36 });
    return S;
  };
  SC.Tiles = Tiles;
})(WW);
