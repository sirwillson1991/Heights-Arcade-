/* ambient.js: everything alive in the scenery. Sky, clouds, mist, light rays,
   the waterfall, deer, butterflies, the creek, the rising stair, the campfire,
   drifting particles, and the dark foreground framing. */
'use strict';
(function (W) {
  const A = W.ambient = {};
  const G = W.world;

  /* ---------- Sky (screen space, painted once per size/mood) ---------- */
  A.buildSky = function (M, wpx, hpx, unit) {
    const c = W.canvas(wpx, hpx), g = c.getContext('2d');
    g.scale(unit, unit);
    const vw = wpx / unit, vh = 540;
    const gr = g.createLinearGradient(0, 0, 0, vh * .78);
    M.sky.forEach((col, i) => gr.addColorStop(i / (M.sky.length - 1), col));
    g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
    // painterly sky strokes
    const r = W.rng(5);
    W.paint.dabs(g, r, { n: 160, x0: -40, x1: vw + 40, y0: 0, y1: vh * .75, len: [60, 200], w: [8, 22], color: M.sky, alpha: .07, angle: 0, jitter: .08 });
    // stars
    if (M.stars) {
      for (let i = 0; i < M.stars; i++) {
        const x = r() * vw, y = Math.pow(r(), 1.5) * vh * .6, s = r() < .1 ? 1.4 : .7;
        g.fillStyle = W.rgba('#fff8e8', .35 + r() * .6); g.beginPath(); g.arc(x, y, s, 0, W.TAU); g.fill();
      }
      // a soft milky band
      g.save(); g.translate(vw * .3, vh * .05); g.rotate(.35);
      W.paint.dabs(g, r, { n: 120, x0: 0, x1: vw * .9, y0: -30, y1: 30, len: [20, 60], w: [6, 18], color: ['#8e8fc8', '#b6a6d6'], alpha: .05, angle: 0, jitter: .1 });
      g.restore();
    }
    const L = M.sun || M.moon;
    if (L) {
      const sx = L.x * vw, sy = L.y * vh;
      const glow = g.createRadialGradient(sx, sy, 0, sx, sy, M.sun ? 330 : 200);
      glow.addColorStop(0, W.rgba(L.glow, L.glowA)); glow.addColorStop(.35, W.rgba(L.glow, L.glowA * .35)); glow.addColorStop(1, W.rgba(L.glow, 0));
      g.fillStyle = glow; g.fillRect(0, 0, vw, vh);
      g.fillStyle = W.rgba(L.core, .35); g.beginPath(); g.arc(sx, sy, L.r * 1.35, 0, W.TAU); g.fill();
      g.fillStyle = L.core; g.beginPath(); g.arc(sx, sy, L.r, 0, W.TAU); g.fill();
      if (M.moon) { g.fillStyle = W.rgba('#c8cde8', .5); g.beginPath(); g.arc(sx - 5, sy - 3, 4, 0, W.TAU); g.arc(sx + 6, sy + 5, 3, 0, W.TAU); g.fill(); }
    }
    return c;
  };

  /* ---------- Clouds ---------- */
  A.buildClouds = function (M, res) {
    const out = [];
    for (let k = 0; k < 6; k++) {
      const r = W.rng(900 + k), w = 220 + r() * 220, h = 70 + r() * 40;
      const c = W.canvas(w * res, h * res), g = c.getContext('2d');
      g.scale(res, res);
      const puffs = [];
      for (let i = 0; i < 14; i++) { const u = r(); puffs.push([w * .12 + u * w * .76, h * .62 - Math.sin(u * Math.PI) * h * .3 * (.6 + r() * .6), 14 + r() * 26 * Math.sin(u * Math.PI + .2)]); }
      const sd = M.lightDir;
      for (const [x, y, rr] of puffs) { g.fillStyle = W.rgba(M.cloud.dark, .9); g.beginPath(); g.arc(x, y + rr * .25, rr, 0, W.TAU); g.fill(); }
      for (const [x, y, rr] of puffs) { g.fillStyle = W.rgba(M.cloud.mid, .95); g.beginPath(); g.arc(x + sd * rr * .1, y, rr * .9, 0, W.TAU); g.fill(); }
      for (const [x, y, rr] of puffs) { g.fillStyle = W.rgba(M.cloud.light, .9); g.beginPath(); g.arc(x + sd * rr * .28, y - rr * .25, rr * .55, 0, W.TAU); g.fill(); }
      // flat base, dissolved
      const fade = g.createLinearGradient(0, h * .55, 0, h);
      fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, h * .55, w, h * .45);
      g.globalCompositeOperation = 'source-over';
      out.push({ c, w, h });
    }
    return out;
  };
  const cloudSlots = (() => { const r = W.rng(31), a = []; for (let i = 0; i < 7; i++) a.push({ x: i * 420 + r() * 200, y: 40 + r() * 140, k: i % 6, s: .55 + r() * .6, v: 2 + r() * 4 }); return a; })();
  A.drawClouds = function (ctx, S, t) {
    const M = S.M, span = 3000;
    ctx.globalAlpha = M.cloud.a;
    for (const c of cloudSlots) {
      const spr = S.clouds[c.k];
      let x = ((c.x - S.cam.x * .03 + t * c.v) % span + span) % span - 500;
      if (x > S.vw + 20 || x + spr.w * c.s < -20) continue;
      ctx.drawImage(spr.c, x, c.y - S.camLift * .05, spr.w * c.s, spr.h * c.s);
    }
    ctx.globalAlpha = 1;
  };

  /* ---------- Mist bands between layers ---------- */
  A.buildMist = function (M, res) {
    const w = 900, h = 90, c = W.canvas(w * res, h * res), g = c.getContext('2d');
    g.scale(res, res);
    const r = W.rng(66);
    for (let i = 0; i < 60; i++) {
      const x = r() * w, y = h * .5 + (r() - .5) * h * .4, rx = 40 + r() * 90, ry = 10 + r() * 16;
      W.paint.softEllipse(g, x, y, rx, ry, M.mist, .18);
      W.paint.softEllipse(g, x - w, y, rx, ry, M.mist, .18);
      W.paint.softEllipse(g, x + w, y, rx, ry, M.mist, .18);
    }
    return { c, w, h };
  };
  A.drawMist = function (ctx, S, layerP, ly, a, t, speed) {
    const m = S.mist, M = S.M;
    const zl = 1 + (S.cam.z - 1) * layerP;
    const L = S.layerY(ly, layerP, zl);
    const w = m.w * zl * 1.3, h = m.h * zl * 1.3;
    let off = ((-(S.cam.x * layerP) * zl * 1.1 - t * speed) % w + w) % w - w;
    ctx.globalAlpha = a * M.mistA * 2;
    for (let x = off; x < S.vw; x += w - 1) ctx.drawImage(m.c, x, L - h / 2, w, h);
    ctx.globalAlpha = 1;
  };

  /* ---------- Light rays (sun through the trees) ---------- */
  A.drawRays = function (ctx, S, t) {
    const M = S.M; if (!M.sun) return;
    const sx = M.sun.x * S.vw, sy = M.sun.y * 540;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const grove = W.smooth((S.cam.x - 1700) / 300) * (1 - W.smooth((S.cam.x - 2900) / 300));
    const base = M.raysA * (.55 + grove * .9);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * .5 + (i - 2.5) * .16 + Math.sin(t * .07 + i) * .03 - M.lightDir * .25;
      const len = 900, wid = .035 + (i % 3) * .015;
      const al = base * (.6 + .4 * Math.sin(t * .3 + i * 1.7));
      const gr = ctx.createLinearGradient(sx, sy, sx + Math.cos(a) * len, sy + Math.sin(a) * len);
      gr.addColorStop(0, W.rgba(M.rays, al)); gr.addColorStop(1, W.rgba(M.rays, 0));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a - wid) * len, sy + Math.sin(a - wid) * len);
      ctx.lineTo(sx + Math.cos(a + wid) * len, sy + Math.sin(a + wid) * len);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };

  /* ---------- Valley layer life: waterfall, river glints, chimney smoke, deer ---------- */
  A.deer = [{ x: 556, f: 1, head: 0, t: 0 }, { x: 590, f: -1, head: 0, t: 2 }];
  A.drawValley = function (ctx, S, t) {
    const M = S.M, L = G.layer('val'), zl = 1 + (S.cam.z - 1) * L.p;
    const tx = x => (x - S.cam.x * L.p) * zl + S.vw / 2, ty = y => S.layerY(y, L.py, zl, true);
    // waterfall streaks
    const wf = 2040, wx = tx(wf);
    if (wx > -80 && wx < S.vw + 80) {
      ctx.save(); ctx.translate(wx, ty(0)); ctx.scale(zl, zl);
      ctx.strokeStyle = W.rgba(M.water.glint, .7); ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const xo = -10 + i * 2.4, ph = (t * (90 + i * 7) + i * 37) % 160;
        ctx.beginPath(); ctx.moveTo(xo + ph * .03, 254 + ph); ctx.lineTo(xo + ph * .035, 254 + ph + 16); ctx.stroke();
      }
      for (let i = 0; i < 5; i++) W.paint.softEllipse(ctx, Math.sin(t * .7 + i) * 18, G.valleyY(wf) + 14 - i * 3, 30 + i * 6, 8, M.mist, .25);
      ctx.restore();
    }
    // chimney smoke
    const cx = tx(352), cy = ty(G.valleyY(340) - 36);
    if (cx > -40 && cx < S.vw + 40) {
      for (let i = 0; i < 6; i++) {
        const k = ((t * .12 + i / 6) % 1);
        ctx.fillStyle = W.rgba(M.mist, .25 * (1 - k));
        ctx.beginPath(); ctx.arc(cx + Math.sin(k * 5 + t) * 4 * zl + k * 18 * zl, cy - k * 50 * zl, (2 + k * 7) * zl, 0, W.TAU); ctx.fill();
      }
    }
    // deer grazing in the far meadow
    for (const d of A.deer) {
      const x = tx(d.x); if (x < -30 || x > S.vw + 30) continue;
      drawDeer(ctx, x, ty(G.valleyY(d.x) + 4), zl * .9, d, t, M);
    }
  };
  function drawDeer(ctx, x, y, s, d, t, M) {
    const col = W.mix('#8d6a4e', M.haze, .35), light = W.mix('#d9b48c', M.haze, .3);
    const graze = d.head > .5 ? 0 : (Math.sin(t * .6 + d.t) > -.2 ? 1 : 0);
    ctx.save(); ctx.translate(x, y); ctx.scale(s * d.f, s);
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (const lx of [-6, -4, 5, 7]) { ctx.beginPath(); ctx.moveTo(lx, -9); ctx.lineTo(lx + (lx > 0 ? .5 : -.5), 0); ctx.stroke(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -11, 9, 4.2, 0, 0, W.TAU); ctx.fill();
    ctx.fillStyle = light; ctx.beginPath(); ctx.ellipse(-8.5, -11.5, 2, 2.4, 0, 0, W.TAU); ctx.fill();
    ctx.fillStyle = col;
    if (graze) { ctx.beginPath(); ctx.moveTo(6, -13); ctx.lineTo(12, -4); ctx.lineTo(10, -3); ctx.lineTo(4, -10); ctx.fill(); ctx.beginPath(); ctx.ellipse(12, -3.5, 3, 2, .6, 0, W.TAU); ctx.fill(); }
    else {
      ctx.beginPath(); ctx.moveTo(5, -13); ctx.lineTo(9, -22); ctx.lineTo(11, -21); ctx.lineTo(9, -11); ctx.fill();
      ctx.beginPath(); ctx.ellipse(11, -22.5, 3.4, 2.2, -.3, 0, W.TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8.5, -26, 1.2, 2.6, -.5, 0, W.TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- Butterflies ---------- */
  A.butterflies = (() => { const r = W.rng(88), a = []; const cols = ['#fff1b8', '#ffd2e0', '#f6f0ff', '#ffc98a', '#cfe3ff']; for (let i = 0; i < 7; i++) a.push({ hx: i < 5 ? 560 + i * 170 + r() * 80 : 3700 + i * 240, x: 0, y: 0, ph: r() * 10, col: cols[i % 5], flee: 0, spd: .6 + r() * .5 }); a.forEach(b => { b.x = b.hx; b.y = G.groundY(b.hx) - 50; }); return a; })();
  A.updateButterflies = function (dt, t, dog) {
    for (const b of A.butterflies) {
      const gx = b.hx + Math.sin(t * .3 * b.spd + b.ph) * 70 + Math.sin(t * .9 + b.ph) * 20;
      const gy = G.groundY(b.hx) - 40 - Math.sin(t * .7 + b.ph * 2) * 22 - b.flee * 70;
      b.x = W.approach(b.x, gx, 1.5, dt); b.y = W.approach(b.y, gy, 2, dt);
      b.flee = Math.max(0, b.flee - dt * .25);
      if (dog && Math.abs(dog.x - b.x) < 40 && dog.state === 'chase') b.flee = Math.min(1, b.flee + dt * 1.2);
    }
  };
  A.drawButterflies = function (ctx, t) {
    for (const b of A.butterflies) {
      const flap = Math.abs(Math.sin(t * 14 + b.ph));
      ctx.save(); ctx.translate(b.x, b.y);
      ctx.fillStyle = b.col;
      ctx.beginPath(); ctx.ellipse(-2.5 * flap, -1, 3.6 * flap + .6, 2.6, -.4, 0, W.TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(2.5 * flap, -1, 3.6 * flap + .6, 2.6, .4, 0, W.TAU); ctx.fill();
      ctx.fillStyle = '#3a2a2a'; ctx.fillRect(-.5, -2.5, 1, 4);
      ctx.restore();
    }
  };

  /* ---------- Main layer, behind the characters ---------- */
  A.drawMainBack = function (ctx, S, t) {
    const M = S.M, st = M.stone, B = G.BRIDGE;
    // creek sparkles
    if (S.cam.x > B[0] - 900 && S.cam.x < B[1] + 900) {
      ctx.fillStyle = W.rgba(M.water.glint, .85);
      for (let i = 0; i < 18; i++) {
        const x = B[0] + 60 + ((i * 97 + t * 14) % (B[1] - B[0] - 120)), y = 492 + (i * 23) % 34;
        const a = .5 + .5 * Math.sin(t * 3 + i * 1.3);
        ctx.globalAlpha = a; ctx.fillRect(x, y, 5 + (i % 3) * 3, 1.3);
      }
      ctx.globalAlpha = 1;
    }
    // the rising stair
    const Sx = G.STEPS, n = Sx.n, w = (Sx.x1 - Sx.x0) / n, h = (G.LOW - G.HIGH) / n;
    for (let k = 0; k < n; k++) {
      const e = W.easeOut(W.clamp(G.state.steps - k, 0, 1));
      if (e <= 0) continue;
      const x = Sx.x0 + k * w, top = G.LOW - (k + 1) * h, full = G.LOW - top + 10;
      const ht = full * e, y = G.LOW + 10 - ht;
      ctx.fillStyle = st.dark; ctx.fillRect(x, y, w + .6, ht);
      ctx.fillStyle = st.base; ctx.fillRect(x + 1, y, w - 1.4, ht);
      ctx.fillStyle = W.rgba(st.light, .9); ctx.fillRect(x, y, w + .6, 3.2);
      ctx.fillStyle = W.rgba(st.deep, .35); ctx.fillRect(x + w * .55, y + 4, w * .45, ht - 4);
      ctx.strokeStyle = W.rgba(st.deep, .45); ctx.lineWidth = 1;
      for (let yy = y + 12; yy < G.LOW + 8; yy += 12) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
      if (k % 2 === 0 && e > .8) { ctx.fillStyle = W.rgba(st.moss, .85); ctx.beginPath(); ctx.ellipse(x + w * .3, y + 1, 6, 2.2, 0, 0, W.TAU); ctx.fill(); }
    }
    // emblem glow once awake
    if (G.state.steps > 0) {
      const a = W.clamp(G.state.steps / n, 0, 1) * (.65 + .2 * Math.sin(t * 2));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      W.paint.softEllipse(ctx, G.CLIFF + 70, 392, 46, 46, M.iso.glow, a * .55);
      ctx.restore();
      ctx.strokeStyle = W.rgba(M.iso.glow, a); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(G.CLIFF + 70, 392, 22, 0, W.TAU); ctx.stroke();
    }
    // the bell, once dug up
    if (G.state.dug && !G.state.bellFound) {
      const x = G.DIG + 14, y = G.groundY(x) - 4;
      ctx.fillStyle = '#b0883a'; ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.quadraticCurveTo(x - 5, y - 10, x, y - 10); ctx.quadraticCurveTo(x + 5, y - 10, x + 5, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8c56a'; ctx.fillRect(x - 6, y - 1, 12, 2);
      ctx.fillStyle = W.rgba('#fff2c0', .5 + .5 * Math.sin(t * 4)); ctx.beginPath(); ctx.arc(x + 2, y - 7, 1.6, 0, W.TAU); ctx.fill();
    }
    // fire glow on the ground (behind)
    if (G.state.fire) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const f = .8 + .2 * Math.sin(t * 9) * Math.sin(t * 5.3);
      W.paint.softEllipse(ctx, G.FIRE, G.groundY(G.FIRE) - 18, 170, 110, '#ff9a4a', .22 * M.fireGlow * f + .05);
      ctx.restore();
    }
  };

  /* ---------- Fire flames (in front of the ring) ---------- */
  A.drawFire = function (ctx, S, t) {
    if (!G.state.fire) return;
    const x = G.FIRE, y = G.groundY(x) - 2;
    const fl = (w, h, col, ph) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x - w, y);
      ctx.quadraticCurveTo(x - w * .9 + Math.sin(t * 7 + ph) * 2, y - h * .5, x + Math.sin(t * 9 + ph) * 3, y - h - Math.sin(t * 13 + ph) * 3);
      ctx.quadraticCurveTo(x + w * .9 + Math.sin(t * 8 + ph) * 2, y - h * .5, x + w, y);
      ctx.closePath(); ctx.fill();
    };
    fl(11, 30, '#e8603a', 0); fl(8, 22, '#ffa04a', 1.3); fl(4.5, 13, '#ffe3a0', 2.1);
    for (let i = 0; i < 5; i++) {
      const k = (t * .7 + i / 5) % 1;
      ctx.fillStyle = W.rgba('#ffd08a', 1 - k); ctx.fillRect(x + Math.sin(i * 3 + t * 2) * 10 * k, y - 20 - k * 60, 1.6, 1.6);
    }
  };

  /* ---------- Foreground grass tufts that sway in front of the feet ---------- */
  A.drawFrontGrass = function (ctx, S, t) {
    const M = S.M, gr = M.ground;
    const x0 = S.cam.x - S.vw / S.cam.z / 2 - 20, x1 = S.cam.x + S.vw / S.cam.z / 2 + 20;
    ctx.lineCap = 'round';
    const start = Math.floor(x0 / 23) * 23;
    for (let gx = start; gx < x1; gx += 23) {
      if (gx > G.BRIDGE[0] - 10 && gx < G.BRIDGE[1] + 10) continue;
      if (gx > G.STEPS.x0 - 4 && gx < G.CLIFF + 6) continue;
      if (gx > G.END) continue;
      const r = W.rng(gx * 31 + 5); if (r() < .35) continue;
      const y = G.groundY(gx) + 12 + r() * 4;
      const n = 3 + ((r() * 3) | 0);
      for (let i = 0; i < n; i++) {
        const h = 7 + r() * 10, x = gx + i * 2.2;
        const sway = Math.sin(t * 1.6 + gx * .05 + i) * 2.2 + S.wind * 2;
        ctx.strokeStyle = i % 2 ? gr.grassDark : gr.grass; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sway * .4, y - h * .6, x + sway + (r() - .5) * 4, y - h); ctx.stroke();
      }
      if (r() < .3 && gx > 450 && gx < 1400) { ctx.fillStyle = gr.flowers[(r() * gr.flowers.length) | 0]; ctx.beginPath(); ctx.arc(gx + 3 + Math.sin(t * 1.6 + gx) * 2, y - 13, 2.2, 0, W.TAU); ctx.fill(); }
    }
  };

  /* ---------- Particles: pollen, dew motes, leaves, fireflies ---------- */
  const parts = [];
  A.updateParticles = function (dt, S, t) {
    const M = S.M, kind = M.particles;
    const want = kind === 'fireflies' ? 36 : kind === 'leaves' ? 26 : 34;
    const vw = S.vw / S.cam.z;
    while (parts.length < want) parts.push(spawn(S, kind, true));
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.kind === 'leaves') { p.vx = W.approach(p.vx, -20 + S.wind * 30, .5, dt); p.x += (p.vx + Math.sin(p.t * 2 + p.s) * 14) * dt; p.y += (18 + Math.sin(p.t * 1.3) * 8) * dt; p.rot += dt * p.vr; }
      else if (p.kind === 'fireflies') { p.x += Math.sin(p.t * .7 + p.s) * 12 * dt; p.y += Math.cos(p.t * .5 + p.s) * 8 * dt; }
      else { p.x += (Math.sin(p.t * .4 + p.s) * 8 + S.wind * 6) * dt; p.y += Math.sin(p.t * .6 + p.s) * 5 * dt - 2 * dt; }
      if (p.kind !== kind || p.t > p.life || p.x < S.cam.x - vw || p.x > S.cam.x + vw || p.y > G.groundY(p.x) + 40) parts[i] = spawn(S, kind, false);
    }
  };
  function spawn(S, kind, anywhere) {
    const vw = S.vw / S.cam.z, r = Math.random;
    const x = S.cam.x + (r() - .5) * vw * 1.1;
    const gy = G.groundY(x);
    const y = kind === 'leaves' ? (anywhere ? gy - 40 - r() * 260 : gy - 300) : gy - 10 - r() * 200;
    return { kind, x, y, t: 0, life: 6 + r() * 8, s: r() * 10, vx: 0, rot: r() * 6, vr: (r() - .5) * 4, c: (r() * 3) | 0 };
  }
  A.drawParticles = function (ctx, S, t) {
    const M = S.M;
    for (const p of parts) {
      const fade = Math.min(1, p.t / 1.2, (p.life - p.t) / 1.2);
      if (p.kind === 'leaves') {
        const cols = M.ground.flowers.slice(0, 3);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(p.rot * .7)) + .2);
        ctx.fillStyle = W.rgba(cols[p.c], .9 * fade); ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.2, 0, 0, W.TAU); ctx.fill(); ctx.restore();
      } else if (p.kind === 'fireflies') {
        const blink = Math.max(0, Math.sin(p.t * 2.2 + p.s * 3));
        ctx.fillStyle = W.rgba('#fff2a0', fade * blink);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.5, 0, W.TAU); ctx.fill();
        ctx.fillStyle = W.rgba('#ffe066', .22 * fade * blink);
        ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, W.TAU); ctx.fill();
      } else {
        ctx.fillStyle = W.rgba(p.kind === 'dew' ? '#ffffff' : '#ffe9b0', .55 * fade);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.kind === 'dew' ? 1.1 : 1.3, 0, W.TAU); ctx.fill();
      }
    }
  };

  /* ---------- Dark foreground framing (closest layer) ---------- */
  A.buildFront = function (M, res) {
    const mk = (w, h, fn) => { const c = W.canvas(w * res, h * res), g = c.getContext('2d'); g.scale(res, res); fn(g, w, h); return { c, w, h }; };
    const col = M.fg, col2 = M.fgLight;
    const spr = {};
    spr.fern = mk(160, 110, (g, w, h) => {
      g.strokeStyle = col; g.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * .3, len = 70 + (4 - Math.abs(i - 4)) * 8;
        const ex = w / 2 + Math.cos(a) * len, ey = h + Math.sin(a) * len;
        g.lineWidth = 2.5; g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + Math.cos(a) * len * .5, h + Math.sin(a) * len * .7, ex, ey); g.stroke();
        g.lineWidth = 4;
        for (let k = 2; k < 9; k++) { const u = k / 9, px = W.lerp(w / 2, ex, u), py = W.lerp(h, ey, u) + Math.sin(u * 3) * 5; const l = 14 * (1 - u * .7); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + 1.2) * l, py + Math.sin(a + 1.2) * l); g.moveTo(px, py); g.lineTo(px + Math.cos(a - 1.2) * l, py + Math.sin(a - 1.2) * l); g.stroke(); }
      }
    });
    spr.tuft = mk(120, 120, (g, w, h) => {
      g.lineCap = 'round'; const r = W.rng(4);
      for (let i = 0; i < 26; i++) { const x = w * .3 + r() * w * .4, hh = 50 + r() * 60, l = (r() - .5) * 50; g.strokeStyle = r() < .3 ? col2 : col; g.lineWidth = 2.5 + r() * 2; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + l * .3, h - hh * .6, x + l, h - hh); g.stroke(); }
    });
    spr.trunk = mk(110, 720, (g, w, h) => {
      const r = W.rng(12);
      g.fillStyle = col;
      g.beginPath(); g.moveTo(w / 2 - 13, 0); g.lineTo(w / 2 + 13, 0); g.lineTo(w / 2 + 19, h); g.lineTo(w / 2 - 19, h); g.closePath(); g.fill();
      g.save(); g.clip();
      for (let i = 0; i < 70; i++) { g.strokeStyle = W.rgba(r() < .5 ? col2 : W.shade(col, -.3), .5); g.lineWidth = 1.5 + r() * 2.5; const x = w / 2 - 16 + r() * 32, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 2, y + 14 + r() * 30); g.stroke(); }
      g.fillStyle = W.rgba(col2, .7); g.fillRect(M.lightDir > 0 ? w / 2 + 8 : w / 2 - 14, 0, 5, h);
      g.restore();
      g.strokeStyle = col; g.lineCap = 'round';
      for (let y = 120; y < h - 220; y += 110 + r() * 40) { g.lineWidth = 4; const s = r() < .5 ? -1 : 1; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * 24, y - 6, w / 2 + s * 44, y - 26); g.stroke(); }
    });
    spr.bush = mk(200, 90, (g, w, h) => {
      const r = W.rng(8);
      for (let i = 0; i < 16; i++) { g.fillStyle = r() < .3 ? col2 : col; g.beginPath(); g.arc(30 + r() * 140, h - 10 - r() * 40, 14 + r() * 22, 0, W.TAU); g.fill(); }
      g.fillStyle = col; g.fillRect(10, h - 20, 180, 20);
    });
    return spr;
  };
  A.front = (() => {
    const r = W.rng(1225), a = [];
    for (let x = -200; x < 4900; x += 200 + r() * 260) {
      let kind = r() < .5 ? 'tuft' : r() < .6 ? 'fern' : 'bush';
      if (x > 1950 && x < 2750 && r() < .3) kind = 'trunk';
      if (x > 4350) continue;
      a.push({ x: x * 1.25, kind, s: .8 + r() * .5 });
    }
    return a;
  })();
  A.drawFront = function (ctx, S) {
    const p = 1.25, zl = 1 + (S.cam.z - 1) * p;
    const offX = S.cam.x * p;
    for (const f of A.front) {
      const spr = S.front[f.kind];
      const sx = (f.x - offX) * zl + S.vw / 2;
      const w = spr.w * f.s * zl, h = spr.h * f.s * zl;
      if (sx + w / 2 < -10 || sx - w / 2 > S.vw + 10) continue;
      const base = S.layerY(f.kind === 'trunk' ? 600 : 572, p, zl, true);
      ctx.drawImage(spr.c, sx - w / 2, base - h, w, h);
    }
  };

  /* ---------- Birds crossing the sky ---------- */
  A.birds = { t: -1, x: 0, y: 0 };
  A.flock = function (S) { A.birds.t = 0; A.birds.y = 90 + Math.random() * 80; };
  A.drawBirds = function (ctx, S, dt, t) {
    const b = A.birds; if (b.t < 0) return;
    b.t += dt;
    const x = S.vw + 40 - b.t * 70;
    if (x < -200) { b.t = -1; return; }
    ctx.strokeStyle = W.rgba(S.M.fg, .55); ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const bx = x + (i % 2 ? i * 14 : i * 11), by = b.y + Math.abs(i - 3) * 9 + Math.sin(t * 2 + i) * 3;
      const fl = Math.sin(t * 9 + i) * 3;
      ctx.beginPath(); ctx.moveTo(bx - 5, by - fl); ctx.quadraticCurveTo(bx - 2, by - 2, bx, by); ctx.quadraticCurveTo(bx + 2, by - 2, bx + 5, by - fl); ctx.stroke();
    }
  };
})(WW);
