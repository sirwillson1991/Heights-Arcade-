/* actors.js: the valley's other residents. Crows, the hawk, leaping fish,
   mushrooms, bells, the toppling snag, the campfire, plus particles. Drawing only;
   behaviour lives in game.js. All drawing is in world units. */
'use strict';
(function (W) {
  const A = W.actors = {};
  const ell = (g, x, y, rx, ry, rot, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot || 0, 0, W.TAU); g.fill(); };
  const LINE = '#2a1a1e';

  A.crow = function (g, x, y, f, flap, perched, carry, t) {
    g.save(); g.translate(x, y); g.scale(f, 1);
    const body = '#2c2f45', light = '#4d5375', dark = '#181a28';
    ell(g, -12, 2, 9, 3.4, .25, dark); // tail
    if (!perched) {
      const a = Math.sin(flap) * .9;
      g.save(); g.translate(-2, -3); g.rotate(-a - .3);
      g.fillStyle = dark; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-10, -16, -22, -10); g.quadraticCurveTo(-12, -4, 0, 4); g.fill();
      g.restore();
    }
    ell(g, 0, 0, 11, 7.6, -.1, LINE); ell(g, 0, -.4, 10, 6.6, -.1, body); ell(g, -1, -3, 7, 2.6, -.1, W.rgba(light, .7));
    ell(g, 9, -6, 6.6, 6, 0, LINE); ell(g, 9, -6.2, 5.8, 5.2, 0, body);
    g.fillStyle = '#e8b03a'; g.beginPath(); g.moveTo(13.5, -7.4); g.lineTo(21, -5.6); g.lineTo(13.5, -4); g.closePath(); g.fill();
    ell(g, 10.6, -7.6, 1.6, 1.6, 0, '#fff4d6'); ell(g, 11, -7.6, .8, .8, 0, '#111');
    if (perched) {
      g.strokeStyle = '#e8b03a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, 6); g.lineTo(-2, 10); g.moveTo(3, 6); g.lineTo(3, 10); g.stroke();
      ell(g, -2, -1, 6, 4, .2, W.rgba(dark, .9));
    } else {
      const a = Math.sin(flap) * .9;
      g.save(); g.translate(1, -4); g.rotate(a + .2);
      g.fillStyle = light; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-9, -18, -20, -14); g.quadraticCurveTo(-10, -6, 0, 3); g.fill();
      g.restore();
    }
    if (carry) W.drawAcorn(g, 19, -3, .55, .5);
    g.restore();
  };

  A.hawk = function (g, x, y, f, flap, mode, t, flash) {
    g.save(); g.translate(x, y); g.scale(f * 1.35, 1.35);
    const body = '#7a5136', light = '#c89a62', dark = '#4a2f22', belly = '#efe0c4';
    const dive = mode === 'dive';
    if (dive) g.rotate(.5);
    ell(g, -18, 1, 12, 4.4, .12, dark);
    g.fillStyle = W.rgba('#efe0c4', .8); for (let i = 0; i < 3; i++) g.fillRect(-27 + i * 5, -1, 1.6, 5);
    const a = dive ? -1.1 : Math.sin(flap) * .8;
    const wing = (sign, col) => {
      g.save(); g.translate(0, -4); g.rotate((sign > 0 ? -a : a * .6) - .2);
      g.fillStyle = col; g.beginPath(); g.moveTo(4, 0);
      g.quadraticCurveTo(-8, -26 * (dive ? .4 : 1), -36, -22 * (dive ? .4 : 1));
      for (let i = 0; i < 4; i++) g.lineTo(-34 + i * 7, -16 * (dive ? .4 : 1) + i * 3);
      g.quadraticCurveTo(-8, -2, 4, 6); g.closePath(); g.fill();
      g.restore();
    };
    wing(-1, dark);
    ell(g, 0, 0, 16, 9, -.06, LINE); ell(g, 0, -.4, 15, 8, -.06, body); ell(g, 3, 3, 10, 4.6, 0, belly);
    g.fillStyle = W.rgba(light, .7); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-2 + i * 3.4, 3 + (i % 2), .9, 0, W.TAU); g.fill(); }
    ell(g, 14, -7, 7.6, 7, 0, LINE); ell(g, 14, -7.2, 6.8, 6.2, 0, body); ell(g, 15, -4.4, 4.8, 3, 0, belly);
    g.fillStyle = '#e8b03a'; g.beginPath(); g.moveTo(19.4, -8.6); g.quadraticCurveTo(26, -8, 24, -3); g.lineTo(20, -5); g.closePath(); g.fill();
    g.fillStyle = '#3a2a1a'; g.beginPath(); g.moveTo(24, -4); g.lineTo(23.2, -2.2); g.lineTo(22.4, -4.2); g.fill();
    ell(g, 16.4, -8.8, 2, 2, 0, mode === 'tell' ? '#ffdf6a' : '#f5c84a'); ell(g, 16.9, -8.8, 1, 1, 0, '#111');
    g.strokeStyle = dark; g.lineWidth = 1.6; g.beginPath(); g.moveTo(13, -11.4); g.lineTo(19, -10.4); g.stroke();
    wing(1, mode === 'stun' ? light : W.mix(body, light, .3));
    if (dive) { g.strokeStyle = '#e8b03a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(6, 7); g.lineTo(12, 12); g.moveTo(2, 7); g.lineTo(7, 13); g.stroke(); }
    if (mode === 'stun') { g.fillStyle = '#fff4c0'; for (let i = 0; i < 3; i++) { const a2 = t * 6 + i * 2.1; g.beginPath(); g.arc(14 + Math.cos(a2) * 9, -18 + Math.sin(a2) * 3, 1.6, 0, W.TAU); g.fill(); } }
    if (flash) { g.globalCompositeOperation = 'lighter'; ell(g, 0, 0, 22, 14, 0, W.rgba('#ffffff', .35 * flash)); }
    g.restore();
  };

  A.pile = function (g, p, t) {
    const k = p.k;
    if (k < .05) return;
    const cols = ['#d8682c', '#e8a338', '#b8442a', '#f2c25a', '#9a3d28'];
    const r = W.rng(p.x | 0);
    for (let i = 0; i < 16; i++) {
      const u = r(), a = r();
      const x = p.x + (u - .5) * 44, y = p.y + 2 - Math.sin(u * Math.PI) * 12 * k * (.4 + a * .6);
      g.save(); g.translate(x, y); g.rotate(r() * 6);
      g.fillStyle = cols[(r() * cols.length) | 0];
      g.beginPath(); g.moveTo(0, -4.4); g.quadraticCurveTo(3.8, -1, 0, 4.4); g.quadraticCurveTo(-3.8, -1, 0, -4.4); g.fill();
      g.restore();
    }
  };

  A.fish = function (g, x, y, ang) {
    g.save(); g.translate(x, y); g.rotate(ang);
    ell(g, 0, 0, 11, 5.4, 0, LINE); ell(g, 0, 0, 10, 4.5, 0, '#c8a7c0');
    ell(g, 1, 1.6, 7, 2.2, 0, '#f3e1e6'); ell(g, -2, -1.6, 6, 1.4, 0, W.rgba('#7a8cc0', .7));
    g.fillStyle = '#9d7fa0'; g.beginPath(); g.moveTo(-9, 0); g.lineTo(-16, -5); g.lineTo(-15, 5); g.closePath(); g.fill();
    ell(g, 6, -1, 1.2, 1.2, 0, '#1a1a1a');
    g.restore();
  };

  A.mushroom = function (g, m, t) {
    const sq = m.sq || 0, s = 1 - Math.sin(Math.min(1, sq) * Math.PI) * .35;
    g.save(); g.translate(m.x, m.y);
    g.fillStyle = '#efe0c8'; g.beginPath(); g.roundRect(-5, -16 * s, 10, 16 * s + 2, 4); g.fill();
    g.fillStyle = W.rgba('#c9b49a', .8); g.fillRect(-5, -6, 10, 5);
    g.scale(1 + (1 - s) * .6, s);
    ell(g, 0, -18, 22, 11, 0, LINE);
    ell(g, 0, -18.6, 20.6, 9.8, 0, '#d9473a');
    ell(g, -5, -22, 10, 4, -.1, W.rgba('#ff8a6a', .6));
    g.fillStyle = '#fff4e6'; for (const [a, b, r] of [[-11, -19, 2.6], [-2, -24, 2.2], [8, -21, 3], [14, -15, 1.8], [-15, -13, 1.6], [2, -16, 1.8]]) { g.beginPath(); g.arc(a, b, r, 0, W.TAU); g.fill(); }
    g.fillStyle = W.rgba('#5a1e1e', .35); g.beginPath(); g.ellipse(0, -10, 19, 3, 0, 0, W.TAU); g.fill();
    g.restore();
  };

  A.bell = function (g, x, y, swing, big, rung) {
    g.save(); g.translate(x, y - (big ? 22 : 14)); g.rotate(Math.sin(swing) * swing * .06);
    const s = big ? 1.9 : 1;
    g.scale(s, s);
    g.strokeStyle = '#3a2e2a'; g.lineWidth = 1.4 / s; g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 0); g.stroke();
    g.fillStyle = LINE; g.beginPath(); g.moveTo(-8.4, 15); g.quadraticCurveTo(-8, 1, 0, 1); g.quadraticCurveTo(8, 1, 8.4, 15); g.closePath(); g.fill();
    g.fillStyle = big ? '#b88a3a' : '#c9893c'; g.beginPath(); g.moveTo(-7.4, 14); g.quadraticCurveTo(-7, 2, 0, 2); g.quadraticCurveTo(7, 2, 7.4, 14); g.closePath(); g.fill();
    g.fillStyle = W.rgba('#ffe7a8', .7); g.beginPath(); g.moveTo(-4, 12); g.quadraticCurveTo(-4, 4, 0, 3.4); g.quadraticCurveTo(-2, 6, -2, 12); g.closePath(); g.fill();
    g.fillStyle = '#7a5428'; g.fillRect(-8.6, 13, 17.2, 2.6);
    ell(g, Math.sin(swing * 1.3) * swing * .6, 17, 2.2, 2.2, 0, '#5a3e22');
    g.restore();
    if (!rung) {
      // an inviting glint so it reads as a target
      g.save(); g.globalCompositeOperation = 'lighter';
      const a = .25 + .2 * Math.sin(performance.now() / 300);
      ell(g, x, y - (big ? 6 : 4), big ? 26 : 14, big ? 26 : 14, 0, W.rgba('#ffd98a', a * .5));
      g.restore();
    }
  };

  A.bunch = function (g, x, y, t) {
    g.save(); g.translate(x, y);
    const sw = Math.sin(t * 1.8) * .12;
    g.rotate(sw);
    g.strokeStyle = '#4a3326'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -6); g.stroke();
    ell(g, 0, -6, 6, 3, 0, '#6f8748'); ell(g, -6, -8, 6, 2.4, -.5, '#8aa052'); ell(g, 6, -8, 6, 2.4, .5, '#6f8748');
    for (const [a, b] of [[-5, 2], [5, 2], [0, 7], [-7, 9], [7, 9], [0, 14]]) W.drawAcorn(g, a, b, .7, 0);
    g.restore();
  };

  A.snag = function (g, ang) {
    // the old dead tree by the creek; pivot is its base
    g.save(); g.translate(2262, 466); g.rotate(ang);
    const len = 436;
    g.fillStyle = '#2e211d'; g.beginPath(); g.moveTo(0, -10); g.lineTo(len, -6); g.lineTo(len, 6); g.lineTo(0, 10); g.closePath(); g.fill();
    g.fillStyle = '#7d634f'; g.beginPath(); g.moveTo(0, -8.4); g.lineTo(len - 1, -4.8); g.lineTo(len - 1, 4.8); g.lineTo(0, 8.4); g.closePath(); g.fill();
    g.fillStyle = W.rgba('#c5a88a', .6); g.beginPath(); g.moveTo(0, -8.4); g.lineTo(len - 1, -4.8); g.lineTo(len - 1, -2.4); g.lineTo(0, -4.6); g.closePath(); g.fill();
    g.strokeStyle = '#4e3a2e'; g.lineWidth = 1; for (let i = 20; i < len - 10; i += 23) { g.beginPath(); g.moveTo(i, -3 + (i % 3)); g.lineTo(i + 12, -2 + (i % 4)); g.stroke(); }
    g.strokeStyle = '#6a5240'; g.lineWidth = 3; g.lineCap = 'round';
    for (const [p, l, s] of [[.38, 30, 1], [.55, 24, -1], [.72, 28, 1], [.86, 18, -1]]) { g.beginPath(); g.moveTo(len * p, 0); g.lineTo(len * p + l * .7, s * l * .7); g.stroke(); }
    g.fillStyle = '#d9c09e'; g.beginPath(); g.ellipse(len, 0, 2.4, 5.6, 0, 0, W.TAU); g.fill();
    g.restore();
  };

  A.fire = function (g, x, y, t) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(x, y - 14, 0, x, y - 14, 110);
    gr.addColorStop(0, 'rgba(255,190,110,.42)'); gr.addColorStop(1, 'rgba(255,150,80,0)');
    g.fillStyle = gr; g.fillRect(x - 110, y - 124, 220, 220);
    g.restore();
    g.strokeStyle = '#3e2a22'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 14, y + 1); g.lineTo(x + 12, y - 6); g.moveTo(x + 14, y + 1); g.lineTo(x - 10, y - 6); g.stroke();
    for (let i = 0; i < 5; i++) {
      const ph = t * (7 + i) + i * 1.7, h = 18 + Math.sin(ph) * 5 + (i === 2 ? 9 : 0), xo = (i - 2) * 4.4;
      const col = i === 2 ? '#fff1b8' : i % 2 ? '#ffb347' : '#f2743a';
      g.fillStyle = col;
      g.beginPath(); g.moveTo(x + xo - 4.4, y - 2); g.quadraticCurveTo(x + xo - 5, y - h * .5, x + xo + Math.sin(ph * 1.3) * 2.4, y - h); g.quadraticCurveTo(x + xo + 5, y - h * .5, x + xo + 4.4, y - 2); g.closePath(); g.fill();
    }
  };

  A.lantern = function (g, x, y, t) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const a = .32 + Math.sin(t * 3) * .04;
    const gr = g.createRadialGradient(x, y, 0, x, y, 46); gr.addColorStop(0, W.rgba('#ffd27a', a)); gr.addColorStop(1, W.rgba('#ffd27a', 0));
    g.fillStyle = gr; g.fillRect(x - 46, y - 46, 92, 92); g.restore();
    g.strokeStyle = '#2a1e1c'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x, y - 7); g.stroke();
    g.fillStyle = '#2a1e1c'; g.fillRect(x - 5, y - 7, 10, 13);
    g.fillStyle = '#ffd98a'; g.fillRect(x - 3.6, y - 5, 7.2, 9);
    g.fillStyle = '#2a1e1c'; g.fillRect(x - 6, y - 8, 12, 2); g.fillRect(x - 6, y + 5, 12, 2);
  };

  A.boost = function (g, b, t, used) {
    g.save(); g.translate(b.x, b.y);
    const a = used ? .35 : 1;
    for (let i = 0; i < 6; i++) {
      const u = ((t * .9 + i / 6) % 1), x = (u - .5) * 54 * b.d, y = Math.sin(u * W.TAU + i) * 9;
      g.save(); g.translate(x, y); g.rotate(t * 4 + i);
      g.globalAlpha = a * Math.sin(u * Math.PI);
      g.fillStyle = i % 2 ? '#f6c650' : '#e8742c';
      g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(4.6, -1, 0, 5); g.quadraticCurveTo(-4.6, -1, 0, -5); g.fill();
      g.restore();
    }
    g.globalAlpha = .55 * a; g.strokeStyle = '#fff0c2'; g.lineWidth = 2.2; g.lineCap = 'round';
    for (let k = 0; k < 2; k++) { const o = (k - .5) * 12; g.beginPath(); g.moveTo(-8 * b.d, o - 6); g.lineTo(4 * b.d, o); g.lineTo(-8 * b.d, o + 6); g.stroke(); }
    g.restore(); g.globalAlpha = 1;
  };

  A.updraft = function (g, u, t, k) {
    if (k <= 0) return;
    const cx = (u.x0 + u.x1) / 2, w = u.x1 - u.x0;
    g.save();
    if (u.kind === 'smoke') {
      for (let i = 0; i < 14; i++) {
        const p = ((t * .16 + i / 14) % 1), y = u.y1 - 30 - p * (u.y1 - u.y0 - 30);
        const x = cx + Math.sin(p * 9 + i) * (6 + p * 20);
        g.fillStyle = W.rgba('#e9dccd', .22 * (1 - p) * k); g.beginPath(); g.arc(x, y, 8 + p * 26, 0, W.TAU); g.fill();
      }
    } else {
      g.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const p = ((t * .5 + i / 16) % 1), y0 = 520 - p * 1100;
        const x = cx + Math.sin(i * 2.3 + t * 1.2) * w * .38;
        g.strokeStyle = W.rgba('#fff3dc', .5 * Math.sin(p * Math.PI) * k); g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 10, y0 - 30, x, y0 - 60); g.stroke();
        if (i % 2 === 0) {
          g.save(); g.translate(x + 6, y0 - 30); g.rotate(t * 5 + i);
          g.fillStyle = W.rgba(i % 2 ? '#f6c650' : '#e8742c', .9 * Math.sin(p * Math.PI) * k);
          g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(3.6, -1, 0, 4); g.quadraticCurveTo(-3.6, -1, 0, -4); g.fill(); g.restore();
        }
      }
    }
    g.restore();
  };

  A.flag = function (g, cp, t, on) {
    const x = cp.x + 4, y = L().groundY(cp.x) - 36;
    const wave = Math.sin(t * 5) * 2;
    g.fillStyle = on ? '#e0574a' : W.rgba('#efe0c8', .55);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y + 2 + wave, x + 16, y + 5 + wave); g.lineTo(x, y + 11); g.closePath(); g.fill();
    if (on) W.drawAcorn(g, x + 7, y + 5, .45, 0);
  };
  const L = () => W.level;

  /* ---------- Particles ---------- */
  A.parts = [];
  A.emit = function (kind, x, y, n, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const a = o.ang != null ? o.ang + (Math.random() - .5) * (o.spread || 1) : Math.random() * W.TAU;
      const sp = (o.speed || 80) * (.4 + Math.random() * .8);
      A.parts.push({ kind, x: x + (Math.random() - .5) * (o.jx || 0), y: y + (Math.random() - .5) * (o.jy || 0), vx: Math.cos(a) * sp + (o.vx || 0), vy: Math.sin(a) * sp + (o.vy || 0), life: 0, max: (o.life || .6) * (.7 + Math.random() * .6), s: (o.size || 3) * (.6 + Math.random() * .8), rot: Math.random() * W.TAU, vr: (Math.random() - .5) * 10, col: o.col || null, g: o.g != null ? o.g : 300 });
    }
  };
  A.stepParts = function (dt) {
    const P = A.parts;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.life += dt;
      if (p.life > p.max) { P.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.kind === 'leaf' || p.kind === 'feather') { p.vx *= (1 - 2 * dt); p.vy = Math.min(p.vy, 50); p.x += Math.sin(p.life * 4 + p.rot) * 20 * dt; }
      else { p.vx *= (1 - 3 * dt); }
    }
    if (P.length > 500) P.splice(0, P.length - 500);
  };
  A.drawParts = function (g) {
    for (const p of A.parts) {
      const u = p.life / p.max, a = 1 - u;
      switch (p.kind) {
        case 'dust': g.fillStyle = W.rgba(p.col || '#efdcc0', .5 * a); g.beginPath(); g.arc(p.x, p.y, p.s * (1 + u * 1.5), 0, W.TAU); g.fill(); break;
        case 'spark': g.fillStyle = W.rgba(p.col || '#fff1b0', a); g.save(); g.translate(p.x, p.y); g.rotate(p.rot); const s = p.s * (1 - u * .5); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .3, 0); g.lineTo(0, s); g.lineTo(-s * .3, 0); g.closePath(); g.moveTo(-s, 0); g.lineTo(0, s * .3); g.lineTo(s, 0); g.lineTo(0, -s * .3); g.fill(); g.restore(); break;
        case 'leaf': g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.min(1, a * 2); g.fillStyle = p.col || '#e8742c'; g.beginPath(); g.moveTo(0, -p.s); g.quadraticCurveTo(p.s * .8, 0, 0, p.s); g.quadraticCurveTo(-p.s * .8, 0, 0, -p.s); g.fill(); g.restore(); g.globalAlpha = 1; break;
        case 'feather': g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.min(1, a * 2); g.fillStyle = p.col || '#2c2f45'; g.beginPath(); g.ellipse(0, 0, p.s * .5, p.s * 1.6, 0, 0, W.TAU); g.fill(); g.strokeStyle = W.rgba('#ffffff', .4); g.lineWidth = .6; g.beginPath(); g.moveTo(0, -p.s * 1.6); g.lineTo(0, p.s * 1.6); g.stroke(); g.restore(); g.globalAlpha = 1; break;
        case 'splash': g.fillStyle = W.rgba('#eef4f2', .8 * a); g.beginPath(); g.arc(p.x, p.y, p.s, 0, W.TAU); g.fill(); break;
        case 'ring': g.strokeStyle = W.rgba(p.col || '#fff1b0', a * .8); g.lineWidth = 2 * a + .5; g.beginPath(); g.arc(p.x, p.y, p.s + u * 22, 0, W.TAU); g.stroke(); break;
        case 'smoke': g.fillStyle = W.rgba('#e9dccd', .2 * a); g.beginPath(); g.arc(p.x, p.y, p.s * (1 + u * 3), 0, W.TAU); g.fill(); break;
        case 'line': g.strokeStyle = W.rgba('#fff6e0', .5 * a); g.lineWidth = 1.4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .06, p.y - p.vy * .06); g.stroke(); break;
        case 'text': g.save(); g.globalAlpha = a; g.fillStyle = p.col || '#fff6e0'; g.font = '700 13px Caveat, cursive'; g.textAlign = 'center'; g.strokeStyle = 'rgba(40,20,30,.6)'; g.lineWidth = 3; g.strokeText(p.txt, p.x, p.y); g.fillText(p.txt, p.x, p.y); g.restore(); break;
      }
    }
  };
  A.text = function (x, y, txt, col) { A.parts.push({ kind: 'text', x, y, vx: 0, vy: -40, g: 0, life: 0, max: 1, s: 1, rot: 0, vr: 0, txt, col }); };
})(WW);
