/* paint.js: the "brushes". Procedural painting primitives used to paint
   the landscape once into offscreen canvases (strips). Nothing here runs per frame
   except the small sprite helpers. */
'use strict';
(function (W) {
  const P = W.paint = {};

  P.poly = function (g, pts) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
  };
  /* Smooth closed shape through points (quadratic midpoints) */
  P.blob = function (g, pts) {
    const n = pts.length;
    g.beginPath();
    let mx = (pts[n - 1][0] + pts[0][0]) / 2, my = (pts[n - 1][1] + pts[0][1]) / 2;
    g.moveTo(mx, my);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    g.closePath();
  };

  /* Brush dabs: short, soft, semi-transparent strokes. Use inside a clip. */
  P.dabs = function (g, r, o) {
    const n = o.n || 40;
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = o.x0 + r() * (o.x1 - o.x0), y = o.y0 + r() * (o.y1 - o.y0);
      const len = o.len[0] + r() * (o.len[1] - o.len[0]);
      const ang = (o.angle || 0) + (r() - .5) * (o.jitter == null ? .6 : o.jitter);
      const col = Array.isArray(o.color) ? o.color[(r() * o.color.length) | 0] : o.color;
      g.strokeStyle = W.rgba(col, o.alpha * (.5 + r() * .5));
      g.lineWidth = o.w[0] + r() * (o.w[1] - o.w[0]);
      g.beginPath(); g.moveTo(x, y);
      const cx = x + Math.cos(ang) * len * .5 + (r() - .5) * len * .3, cy = y + Math.sin(ang) * len * .5 + (r() - .5) * len * .3;
      g.quadraticCurveTo(cx, cy, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    }
  };

  P.softEllipse = function (g, x, y, rx, ry, color, a) {
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, W.rgba(color, a)); gr.addColorStop(1, W.rgba(color, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, W.TAU); g.fill(); g.restore();
  };

  /* Mountain ridge profile: ridged noise gives soft but believable peaks */
  P.ridge = function (seed, x0, x1, step, base, amp, freq, sharp) {
    const f = W.fbm1(seed, 4), pts = [];
    for (let x = x0; x <= x1 + step; x += step) {
      let n = f(x * freq);
      n = 1 - Math.abs(n * 2 - 1);            // ridged
      n = Math.pow(n, sharp || 1.6);
      const roll = f(x * freq * .27 + 40);
      pts.push([x, base - amp * (n * .72 + roll * .45)]);
    }
    return pts;
  };

  /* A painted mountain range: gradient body, lit and shaded streaks, snow, haze at the foot */
  P.mountains = function (g, r, o) {
    const pts = o.pts, c = o.col, sd = o.sunDir;
    let top = 1e9; for (const p of pts) top = Math.min(top, p[1]);
    g.save();
    g.beginPath(); g.moveTo(pts[0][0], o.bottom);
    for (const p of pts) g.lineTo(p[0], p[1]);
    g.lineTo(pts[pts.length - 1][0], o.bottom); g.closePath();
    const gr = g.createLinearGradient(0, top, 0, o.bottom);
    gr.addColorStop(0, c.base); gr.addColorStop(.55, W.mix(c.base, o.haze, o.hazeMid || .25)); gr.addColorStop(1, W.mix(c.base, o.haze, o.hazeFoot || .6));
    g.fillStyle = gr; g.fill();
    g.clip();
    g.lineCap = 'round';
    // broad lit planes: each slope that faces the light gets a soft wash
    // consecutive lit segments are merged into one shape so overlaps don't leave bright seams
    {
      const runs = []; let run = null;
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i], q = pts[i + 1];
        const face = ((q[1] - p[1]) / (q[0] - p[0])) * sd;
        if (face <= .12) { run = null; continue; }
        if (!run) { run = [{ x: p[0], y: p[1], d: 50 + face * 90 }]; runs.push(run); }
        run.push({ x: q[0], y: q[1], d: 50 + face * 90 });
      }
      for (const rn of runs) {
        let y0 = 1e9, y1 = -1e9;
        for (const v of rn) { y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y + v.d); }
        const lg = g.createLinearGradient(0, y0, 0, y1);
        lg.addColorStop(0, W.rgba(c.light, .4)); lg.addColorStop(1, W.rgba(c.light, 0));
        g.fillStyle = lg;
        g.beginPath(); g.moveTo(rn[0].x, rn[0].y);
        for (const v of rn) g.lineTo(v.x, v.y);
        for (let k = rn.length - 1; k >= 0; k--) { const v = rn[k]; g.lineTo(v.x - sd * v.d * .5, v.y + v.d); }
        g.closePath(); g.fill();
      }
    }
    // light & shadow faces as falling streaks
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], dy = pts[i + 1][1] - pts[i - 1][1], dx = pts[i + 1][0] - pts[i - 1][0];
      const face = (dy / dx) * sd; // > 0: slope faces the light
      if (r() > (o.density || .55) * .3) continue;
      const lit = face > .08;
      const col = lit ? c.light : c.shadow;
      const len = 30 + r() * (o.streak || 90) * 1.4;
      g.strokeStyle = W.rgba(col, lit ? .07 + r() * .1 : .05 + r() * .08);
      g.lineWidth = 6 + r() * 16;
      g.beginPath(); g.moveTo(p[0], p[1] + 1);
      g.quadraticCurveTo(p[0] - sd * len * .12, p[1] + len * .5, p[0] - sd * len * (.25 + r() * .2), p[1] + len);
      g.stroke();
    }
    // snow caps: a filled cap with a ragged lower edge, shaded on the side away from the light
    if (o.snowline) {
      const nf = W.fbm1(o.seed || 17, 3);
      const sl = x => o.snowline + (nf(x * .02) - .5) * 46 + Math.sin(x * .13) * 5;
      const caps = [];
      let run = null;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], s = sl(p[0]);
        if (p[1] < s) { if (!run) { run = []; caps.push(run); } run.push([p[0], p[1], s]); }
        else run = null;
      }
      for (const cap of caps) {
        if (cap.length < 2) continue;
        g.beginPath(); g.moveTo(cap[0][0], cap[0][1]);
        for (const q of cap) g.lineTo(q[0], q[1]);
        for (let k = cap.length - 1; k >= 0; k--) { const q = cap[k]; const jag = (k % 3 === 0 ? 10 : 0) * r(); g.lineTo(q[0], Math.max(q[1], q[2] - (q[2] - q[1]) * .25) + jag); }
        g.closePath();
        g.fillStyle = W.rgba(c.snow, .82); g.fill();
        g.save(); g.clip();
        g.beginPath();
        for (let k = 1; k < cap.length - 1; k++) {
          // judge the slope over a wide window so tiny bumps don't leave pale slivers
          const a = cap[k], b = cap[k + 1];
          const lo = cap[Math.max(0, k - 4)], hi = cap[Math.min(cap.length - 1, k + 5)];
          const face = ((hi[1] - lo[1]) / (hi[0] - lo[0] || 1)) * sd;
          if (face < -.05) g.rect(a[0] - .5, a[1] - 2, b[0] - a[0] + 1, 120);
        }
        g.fillStyle = W.rgba(c.snowShade, .8); g.fill();
        g.restore();
        // a few soft drips below the cap
        for (let k = 0; k < cap.length; k += 3) {
          if (r() < .5) continue;
          const q = cap[k], y0 = Math.max(q[1], q[2] - (q[2] - q[1]) * .25);
          g.strokeStyle = W.rgba(c.snow, .25 + r() * .2); g.lineWidth = 2 + r() * 3;
          g.beginPath(); g.moveTo(q[0], y0 - 2); g.lineTo(q[0] - sd * 4, y0 + 6 + r() * 18); g.stroke();
        }
      }
    }
    // a few texture dabs
    P.dabs(g, r, { n: o.dabs || 60, x0: pts[0][0], x1: pts[pts.length - 1][0], y0: top, y1: o.bottom, len: [8, 26], w: [2, 6], color: [c.light, c.shadow], alpha: .06, angle: Math.PI / 2 + sd * .3 });
    g.restore();
    // a light rim on the ridge line
    if (o.rim) {
      g.save(); g.lineJoin = 'round'; g.strokeStyle = W.rgba(c.light, o.rim); g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts) g.lineTo(p[0], p[1]);
      g.stroke(); g.restore();
    }
  };

  /* Distant pine silhouette: quick, two tone */
  P.pineSimple = function (g, x, y, h, base, light, r, sd) {
    const w = h * (.2 + r() * .06);
    const pts = [[x, y - h]];
    const tiers = 5;
    for (let k = 1; k <= tiers; k++) { const t = k / tiers; pts.push([x + w * t * (1.05 + r() * .2), y - h + h * t * .9]); pts.push([x + w * t * .55, y - h + h * t * .9 - h * .03]); }
    pts.push([x + w * .15, y + 1]); pts.push([x - w * .15, y + 1]);
    for (let k = tiers; k >= 1; k--) { const t = k / tiers; pts.push([x - w * t * .55, y - h + h * t * .9 - h * .03]); pts.push([x - w * t * (1.05 + r() * .2), y - h + h * t * .9]); }
    g.fillStyle = base; P.poly(g, pts); g.fill();
    if (light) {
      g.save(); P.poly(g, pts); g.clip();
      g.fillStyle = W.rgba(light, .55);
      g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + sd * w * 1.4, y); g.lineTo(x + sd * w * .1, y); g.closePath(); g.fill();
      g.restore();
    }
  };

  /* Detailed painted pine: drooping tiers, sun side lit, shadowed undersides */
  P.pine = function (g, x, y, h, c, r, sd, opt) {
    opt = opt || {};
    const tiers = 7 + ((r() * 4) | 0);
    const wBase = h * (.24 + r() * .07);
    const lean = (r() - .5) * h * .03;
    // trunk
    g.fillStyle = c.trunk;
    g.beginPath(); g.moveTo(x - h * .022, y + 2); g.lineTo(x - h * .012, y - h * .5); g.lineTo(x + h * .012, y - h * .5); g.lineTo(x + h * .022, y + 2); g.closePath(); g.fill();
    const top = y - h, startY = y - h * .16;
    for (let k = 0; k < tiers; k++) {
      const t = k / (tiers - 1);
      const ty = W.lerp(startY, top + h * .1, t);
      const w = wBase * Math.pow(1 - t * .9, 1.05) * (.82 + r() * .32);
      const th = h * (.15 - t * .05);
      const cx = x + lean * t + (r() - .5) * w * .14;
      const pts = [[cx, ty - th]];
      pts.push([cx + w * .45, ty - th * .3]);
      pts.push([cx + w, ty + th * .25 + r() * 2]);
      const jag = 7;
      for (let i = 1; i < jag; i++) {
        const u = 1 - (i / jag) * 2;
        pts.push([cx + w * u + (r() - .5) * w * .14, ty + ((i % 2) ? -th * .04 : th * .2) + r() * th * .12]);
      }
      pts.push([cx - w, ty + th * .25 + r() * 2]);
      pts.push([cx - w * .45, ty - th * .3]);
      const shape = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if (i % 2) g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); else g.lineTo(p[0], p[1]); } g.closePath(); };
      g.fillStyle = c.base; shape(); g.fill();
      g.save(); shape(); g.clip();
      // underside shade
      g.fillStyle = W.rgba(c.dark, .55);
      g.fillRect(cx - w - 2, ty + th * .02, w * 2 + 4, th);
      // sun side
      g.fillStyle = W.rgba(c.light, .5);
      g.beginPath(); g.moveTo(cx + sd * w * .05, ty - th); g.lineTo(cx + sd * w * 1.2, ty + th * .3); g.lineTo(cx + sd * w * .25, ty + th * .1); g.closePath(); g.fill();
      P.dabs(g, r, { n: opt.fast ? 4 : 10, x0: cx - w, x1: cx + w, y0: ty - th, y1: ty + th * .25, len: [3, 9], w: [1.4, 3], color: [c.light, c.dark, c.base], alpha: .4, angle: Math.PI * .5 + sd * .4 });
      g.restore();
    }
    // tip
    g.fillStyle = c.base;
    g.beginPath(); g.moveTo(x + lean - h * .02, top + h * .06); g.lineTo(x + lean, top - h * .04); g.lineTo(x + lean + h * .02, top + h * .06); g.closePath(); g.fill();
  };

  /* Aspen: pale trunk, rounded leafy clusters. These turn gold in autumn. */
  P.aspen = function (g, x, y, h, c, r, sd) {
    const bend = (r() - .5) * h * .08;
    g.lineCap = 'round';
    g.strokeStyle = c.bark; g.lineWidth = h * .038;
    g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x + bend * .3, y - h * .4, x + bend, y - h * .78); g.stroke();
    g.strokeStyle = W.rgba(c.barkDark, .7); g.lineWidth = h * .012;
    for (let i = 0; i < 5; i++) { const t = .1 + r() * .55; const yy = y - h * t; const xx = x + bend * t * t * 1.2; g.beginPath(); g.moveTo(xx - h * .012, yy); g.lineTo(xx + h * .01, yy - h * .006); g.stroke(); }
    // side branches
    g.strokeStyle = c.bark; g.lineWidth = h * .012;
    for (let i = 0; i < 3; i++) { const t = .45 + r() * .3, s = r() < .5 ? -1 : 1; const bx = x + bend * t, by = y - h * t; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * h * .1, by - h * .08); g.stroke(); }
    const cx = x + bend, cy = y - h * .72, rx = h * .2, ry = h * .3;
    const blobs = [];
    for (let i = 0; i < 16; i++) { const a = r() * W.TAU, d = Math.sqrt(r()); blobs.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, h * (.055 + r() * .05)]); }
    blobs.sort((a, b) => (a[0] * sd - a[1]) - (b[0] * sd - b[1]));
    for (const b of blobs) {
      const lit = ((b[0] - cx) * sd - (b[1] - cy)) / rx;
      g.fillStyle = lit > .5 ? c.light : lit > -.3 ? c.leaf : c.dark;
      g.beginPath(); g.arc(b[0], b[1], b[2], 0, W.TAU); g.fill();
    }
    g.save();
    g.beginPath(); for (const b of blobs) { g.moveTo(b[0] + b[2], b[1]); g.arc(b[0], b[1], b[2], 0, W.TAU); } g.clip();
    P.dabs(g, r, { n: 26, x0: cx - rx * 1.2, x1: cx + rx * 1.2, y0: cy - ry * 1.2, y1: cy + ry * 1.2, len: [2, 5], w: [2, 3.5], color: [c.light, c.dark, c.leaf], alpha: .7, jitter: 3 });
    g.restore();
  };

  /* Rounded boulder with a lit top and moss */
  P.rock = function (g, x, y, w, h, c, r, sd, moss) {
    const pts = [], n = 10;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1)) * Math.PI;
      const rr = .82 + r() * .3;
      pts.push([x + Math.cos(a) * w * .5 * rr, y + Math.sin(a) * h * rr]);
    }
    pts.push([x + w * .52, y + 2]); pts.push([x - w * .52, y + 2]);
    g.fillStyle = c.rock; P.blob(g, pts); g.fill();
    g.save(); P.blob(g, pts); g.clip();
    g.fillStyle = W.rgba(c.rockDark, .55);
    g.beginPath(); g.ellipse(x - sd * w * .35, y + h * .1, w * .55, h * .9, 0, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(c.rockLight, .7);
    g.beginPath(); g.ellipse(x + sd * w * .18, y - h * .85, w * .34, h * .34, 0, 0, W.TAU); g.fill();
    P.dabs(g, r, { n: 14, x0: x - w * .5, x1: x + w * .5, y0: y - h, y1: y, len: [4, 12], w: [1.5, 3.5], color: [c.rockLight, c.rockDark], alpha: .3, angle: -.4 });
    if (moss) {
      g.fillStyle = W.rgba(c.moss, .9);
      for (let i = 0; i < 9; i++) { const xx = x + (r() - .5) * w * .7; g.beginPath(); g.ellipse(xx, y - h * (.8 + r() * .25), 3 + r() * 6, 2 + r() * 2.5, 0, 0, W.TAU); g.fill(); }
    }
    g.restore();
    g.strokeStyle = W.rgba(c.rockDark, .6); g.lineWidth = 1.2;
    g.beginPath(); const cx = x + (r() - .5) * w * .3; g.moveTo(cx, y - h * .7); g.lineTo(cx + 3, y - h * .4); g.lineTo(cx - 2, y - h * .15); g.stroke();
  };

  /* Grass blades along a ground profile */
  P.grass = function (g, r, x0, x1, yf, cols, o) {
    g.lineCap = 'round';
    const step = o.step || 3;
    for (let x = x0; x < x1; x += step * (.5 + r())) {
      const y = yf(x) + (o.dy || 0) + r() * (o.jitter || 4);
      const h = o.h[0] + r() * (o.h[1] - o.h[0]);
      const lean = (r() - .45) * h * .5 + (o.lean || 0);
      g.strokeStyle = cols[(r() * cols.length) | 0];
      g.lineWidth = o.w || 1.6;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * .3, y - h * .6, x + lean, y - h); g.stroke();
    }
  };
  P.flowers = function (g, r, x0, x1, yf, cols, n, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), y = yf(x) + (o.dy || 0) + r() * (o.spread || 10);
      const h = 6 + r() * (o.h || 14);
      g.strokeStyle = W.rgba(o.stem || '#557040', .8); g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y - h); g.stroke();
      g.fillStyle = cols[(r() * cols.length) | 0];
      const s = 1.6 + r() * 2.2;
      g.beginPath(); g.arc(x + (r() - .5) * 3, y - h, s, 0, W.TAU); g.fill();
    }
  };

  /* Strip: a long painted layer, cut into tiles so phones stay happy.
     paint(g, x0, x1) draws in layer units; tiles are rendered once. */
  P.Strip = function (o) {
    this.x0 = o.x0; this.x1 = o.x1; this.y0 = o.y0; this.y1 = o.y1; this.res = o.res;
    this.tiles = [];
    const tileU = Math.floor(1024 / o.res);
    this.tw = tileU;
    const hpx = Math.ceil((o.y1 - o.y0) * o.res);
    for (let x = o.x0; x < o.x1; x += tileU) {
      const c = W.canvas(Math.ceil((tileU + 3) * o.res), hpx);
      const g = c.getContext('2d');
      g.setTransform(o.res, 0, 0, o.res, -x * o.res, -o.y0 * o.res);
      o.paint(g, x - 40, x + tileU + 43);
      this.tiles.push({ x: x, c: c });
    }
  };
  /* Draw with screen = (layer - off) * scale + anchor, in screen units */
  P.Strip.prototype.draw = function (ctx, offX, offY, scale, ax, ay, viewW) {
    const tw = this.tw;
    for (const t of this.tiles) {
      const sx = (t.x - offX) * scale + ax;
      if (sx > viewW || sx + (tw + 3) * scale < 0) continue;
      ctx.drawImage(t.c, sx, (this.y0 - offY) * scale + ay, (tw + 3) * scale, (this.y1 - this.y0) * scale);
    }
  };
})(WW);
