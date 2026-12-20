/* squirrel.js: Hazel. A small vector puppet: a fluffy spline tail that flows with
   lag, a bean body, bounding legs, a big-eyed head, an acorn-cap helmet,
   a teal scarf that streams behind her and a little slingshot. */
'use strict';
(function (W) {
  W.SQ = {
    fur: '#c4602d', furLight: '#ef9d58', furDark: '#86391f', belly: '#f8e2bd',
    tail: '#cb6630', tailLight: '#f7b872', tailDark: '#7f361d',
    eye: '#22140e', nose: '#4b2620', ear: '#eb9a84', cheek: '#f08f78',
    cap: '#7b5332', capLight: '#ad7a4a', capDark: '#52361f', cup: '#d7a865',
    scarf: '#2f7d74', scarfLight: '#58ae9e', scarfDark: '#1e5650',
    wood: '#8c5b33', woodLight: '#bb8650', band: '#e0574a', line: '#4a2316'
  };
  const C = W.SQ;

  /* Tail shapes (5 control points from the base, facing right, feet at 0,0) */
  function tailTarget(s) {
    const t = s.t, w = Math.sin(s.ph || 0), b = Math.sin(t * 2.2);
    switch (s.mode) {
      case 'run': {
        const k = W.clamp(s.speed / 300, 0, 1);
        return [[-9, -9], [-19, -12 - k * 2 + w * 3], [-30, -18 + w * 5 - (1 - k) * 8], [-40, -15 - w * 3 - (1 - k) * 14], [-45, -9 - (1 - k) * 22]];
      }
      case 'air':
        if (s.vy < 0) return [[-9, -9], [-17, -4], [-27, 0], [-37, 2], [-44, 0]];
        return [[-9, -10], [-16, -19], [-22, -31], [-25, -41], [-21, -48]];
      case 'glide': {
        const f = Math.sin(t * 9) * 1.5;
        return [[-9, -9], [-21, -14], [-33, -18 + f], [-45, -17 + f * 1.4], [-54, -11 + f]];
      }
      case 'climb': {
        return [[-9, -9], [-19, -8 + w * 2], [-29, -4 + w * 3], [-38, -2 - w * 2], [-44, -6]];
      }
      case 'aim':
        return [[-7, -7], [-16, -8], [-23, -19], [-20, -33], [-12, -36]];
      case 'hurt':
        return [[-9, -9], [-18, -18], [-14, -30], [-4, -34], [2, -28]];
      case 'sit':
        return [[-8, -7], [-18, -10 + b * .6], [-21, -26], [-13, -40], [-3, -38 + b]];
      default:
        return [[-9, -9], [-19, -14 + b * .8], [-21, -30 + b], [-12, -41], [-3, -38 + b * 1.2]];
    }
  }

  /* Catmull-Rom sample */
  function spline(p, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1) * (p.length - 1), k = Math.min(p.length - 2, Math.floor(u)), f = u - k;
      const p0 = p[Math.max(0, k - 1)], p1 = p[k], p2 = p[k + 1], p3 = p[Math.min(p.length - 1, k + 2)];
      const f2 = f * f, f3 = f2 * f;
      const c = (a, b, cc, d) => .5 * ((2 * b) + (-a + cc) * f + (2 * a - 5 * b + 4 * cc - d) * f2 + (-a + 3 * b - 3 * cc + d) * f3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
    return out;
  }

  /* Blend the tail toward its target each frame so it trails with a little lag */
  W.squirrelStep = function (s, dt) {
    const tgt = tailTarget(s);
    if (!s._tail) s._tail = tgt.map(p => p.slice());
    const rate = s.mode === 'run' ? 14 : s.mode === 'glide' ? 10 : 9;
    for (let i = 0; i < 5; i++) {
      const r = rate * (1 - i * .12);
      s._tail[i][0] = W.approach(s._tail[i][0], tgt[i][0], r, dt);
      s._tail[i][1] = W.approach(s._tail[i][1], tgt[i][1], r, dt);
    }
    // scarf ends: a tiny chain that streams opposite to motion
    if (!s._scarf) s._scarf = [[0, 0], [0, 0], [0, 0]];
    const sp = W.clamp(Math.hypot(s.vx || 0, s.vy || 0) / 320, 0, 1.3);
    for (let i = 0; i < 3; i++) {
      const len = 4 + i * 4.2;
      const flap = Math.sin(s.t * (8 + sp * 10) - i * 1.2) * (1 + sp * 2.2) * (i + 1) * .5;
      const tx = -len * (.35 + sp * .65), ty = len * (1 - sp * .85) * .9 + flap;
      s._scarf[i][0] = W.approach(s._scarf[i][0], tx, 18, dt);
      s._scarf[i][1] = W.approach(s._scarf[i][1], ty, 18, dt);
    }
  };

  function ell(g, x, y, rx, ry, rot, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot || 0, 0, W.TAU); g.fill(); }

  function drawTail(g, s, fan) {
    const pts = spline(s._tail, 20);
    const N = pts.length;
    const rad = i => { const u = i / (N - 1); return (2.4 + 5.8 * Math.sin(Math.PI * Math.min(1, u * 1.04 + .06))) * fan; };
    for (let i = 0; i < N; i++) { const p = pts[i]; ell(g, p[0], p[1] + .8, rad(i) + 1.5, rad(i) + 1.5, 0, C.line); }
    for (let i = 0; i < N; i++) { const p = pts[i]; ell(g, p[0], p[1], rad(i), rad(i), 0, i > N * .7 ? W.mix(C.tail, C.tailLight, (i / N - .7) * 2.4) : C.tail); }
    for (let i = 2; i < N; i++) { const p = pts[i]; ell(g, p[0] - .6, p[1] - rad(i) * .32, rad(i) * .58, rad(i) * .5, 0, W.rgba(C.tailLight, .55)); }
    // fluffy tufts along the outer edge
    g.strokeStyle = W.rgba(C.tailLight, .8); g.lineWidth = 1.1; g.lineCap = 'round';
    for (let i = 4; i < N; i += 3) {
      const p = pts[i], q = pts[Math.min(N - 1, i + 1)], a = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2, r = rad(i);
      g.beginPath(); g.moveTo(p[0] + Math.cos(a) * r * .6, p[1] + Math.sin(a) * r * .6); g.lineTo(p[0] + Math.cos(a - .3) * (r + 2.4), p[1] + Math.sin(a - .3) * (r + 2.4)); g.stroke();
    }
  }

  function drawScarfTails(g, s, nx, ny) {
    const sc = s._scarf; if (!sc) return;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 2; k++) {
      const o = k ? 1.6 : 0;
      g.strokeStyle = C.line; g.lineWidth = 4.4 - k;
      g.beginPath(); g.moveTo(nx, ny);
      for (const p of sc) g.lineTo(nx + p[0] - o, ny + p[1] + o * .4);
      g.stroke();
      g.strokeStyle = k ? C.scarfLight : C.scarf; g.lineWidth = 2.8 - k;
      g.beginPath(); g.moveTo(nx, ny);
      for (const p of sc) g.lineTo(nx + p[0] - o, ny + p[1] + o * .4);
      g.stroke();
    }
  }

  function drawSlingshot(g, x, y, ang, pull, s) {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.lineCap = 'round';
    g.strokeStyle = C.line; g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, 0); g.moveTo(0, 0); g.lineTo(4, -3.6); g.moveTo(0, 0); g.lineTo(4, 3.6); g.stroke();
    g.strokeStyle = C.wood; g.lineWidth = 1.9;
    g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, 0); g.lineTo(4, -3.6); g.moveTo(0, 0); g.lineTo(4, 3.6); g.stroke();
    if (pull > 0) {
      const px = -4 - pull * 10;
      g.strokeStyle = C.band; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(4, -3.6); g.lineTo(px, 0); g.lineTo(4, 3.6); g.stroke();
      W.drawAcorn(g, px - 1.5, 0, .55, -Math.PI / 2);
    }
    g.restore();
  }

  /* An acorn, nose down by default */
  W.drawAcorn = function (g, x, y, s, rot, gold) {
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s, s);
    const nut = gold ? '#f2c14e' : '#c98c4a', nutL = gold ? '#fff0b0' : '#efbd7c', nutD = gold ? '#b5822a' : '#93582c';
    const cap = gold ? '#c7902e' : '#7a5330', capL = gold ? '#f5d27a' : '#a77a4c';
    ell(g, 0, 2.2, 5.6, 6.8, 0, C.line);
    ell(g, 0, 2, 4.6, 5.8, 0, nut);
    ell(g, -1.4, 1, 1.6, 3.4, .2, nutL);
    ell(g, 1.6, 3.8, 1.6, 2.4, 0, W.rgba(nutD, .7));
    g.fillStyle = C.line; g.beginPath(); g.moveTo(0, 8.6); g.lineTo(-1, 7); g.lineTo(1, 7); g.fill();
    ell(g, 0, -2.6, 6.4, 3.6, 0, C.line);
    ell(g, 0, -2.8, 5.6, 2.9, 0, cap);
    g.fillStyle = W.rgba(capL, .8);
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(i * 2, -3.2 + Math.abs(i) * .3, .7, 0, W.TAU); g.fill(); }
    g.strokeStyle = C.line; g.lineWidth = 1.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -5.4); g.quadraticCurveTo(.5, -7.6, 2, -8.2); g.stroke();
    g.restore();
  };

  /* Draw Hazel. x,y = feet. s: { mode, facing, t, ph, speed, vx, vy, rot, squash, blink, aimAng, pull, nibble, look } */
  W.drawSquirrel = function (g, x, y, s) {
    const f = s.facing || 1, mode = s.mode, t = s.t;
    const sq = s.squash || 1;
    g.save();
    g.translate(x, y);
    if (mode === 'climb') { g.rotate(-Math.PI / 2 * f); g.translate(0, 9); }
    g.scale(f * (2 - sq) * (s.scale || 1), sq * (s.scale || 1));
    if (s.rot) { g.translate(0, -10); g.rotate(s.rot); g.translate(0, 10); }

    const run = mode === 'run' || mode === 'climb';
    const ph = s.ph || 0, ext = run ? Math.sin(ph) : 0;
    const k = run ? W.clamp(s.speed / 300, .3, 1) : 0;
    const hop = run ? Math.max(0, Math.sin(ph + .6)) * 3.5 * k : 0;
    const br = Math.sin(t * 3) * .4;
    let pitch = run ? Math.cos(ph) * .14 * k : 0;
    if (mode === 'air') pitch = W.clamp(s.vy / 900, -.4, .5);
    if (mode === 'glide') pitch = .08;
    if (mode === 'aim' || mode === 'sit') pitch = -.95;
    if (mode === 'hurt') pitch = .3;
    const bodyY = -9 - hop + (mode === 'idle' ? br * .3 : 0);
    const fan = mode === 'glide' ? 1.3 : 1;

    // shadow-side limbs first (far legs)
    const farCol = W.shade(C.fur, -.22);
    const legs = (near) => {
      const col = near ? C.fur : farCol;
      const o = near ? 0 : 1.6;
      if (mode === 'glide') {
        ell(g, 12 + o, bodyY + 4, 5, 1.8, -.3, col); // front leg forward
        ell(g, -10 - o, bodyY + 4, 6, 2, .35, col); // hind leg back
        return;
      }
      if (mode === 'aim' || mode === 'sit') {
        ell(g, -2 + o, -2, 7, 5, 0, col); ell(g, 3 + o, -.8, 4.4, 1.6, 0, near ? C.furDark : farCol);
        return;
      }
      if (mode === 'air' || mode === 'hurt') {
        const up = s.vy < 0 ? 1 : -1;
        ell(g, -6 - o, bodyY + 5, 6, 4.5, 0, col);
        ell(g, -11 - o, bodyY + 8 - up * 2, 4.6, 1.7, .6 * up, near ? C.furDark : farCol);
        ell(g, 9 + o, bodyY + 6 + up, 1.8, 4, -.5 * up, col);
        return;
      }
      // standing / running: haunch + long foot, front paw
      const hx = -5 + (run ? -ext * 3.5 : 0), fx = run ? -2 - ext * 9 + (near ? 0 : 2.5) : -1 + o;
      const fy = run ? -Math.max(0, -Math.sin(ph + (near ? 0 : .5))) * 4 : 0;
      ell(g, hx - o * .5, bodyY + 3.5, 6.6, 5.6, 0, col);
      ell(g, fx, fy - 1.1, 5.2, 1.7, run ? -ext * .2 : 0, near ? C.furDark : farCol);
      const px = run ? 9 + ext * 7 + (near ? 0 : -2.5) : 9 + o, py = run ? -Math.max(0, Math.sin(ph + (near ? 0 : .5))) * 4 : 0;
      g.strokeStyle = col; g.lineWidth = 2.6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(7 + o * .5, bodyY + 4); g.lineTo(px, py - 1.4); g.stroke();
    };

    // head
    const hb = mode === 'aim' || mode === 'sit' ? [6.5, -22] : mode === 'climb' ? [12, -15] : [11, -15 - hop * .6 + (mode === 'idle' ? br * .4 : 0)];
    let hx = hb[0], hy = hb[1];
    if (mode === 'glide') { hx = 13; hy = -12; }
    if (mode === 'air' && s.vy < 0) { hy -= 1.5; }
    drawTail(g, s, fan);
    drawScarfTails(g, s, hx - 6, hy + 5);
    legs(false);

    // body
    g.save(); g.translate(0, bodyY); g.rotate(pitch);
    const blen = 12.4 * (1 + ext * .13 * k) * (mode === 'glide' ? 1.12 : 1), bh = 8.2 * (1 - ext * .08 * k) * (mode === 'glide' ? .82 : 1);
    ell(g, .5, .6, blen + 1.4, bh + 1.4, 0, C.line);
    ell(g, .5, 0, blen, bh, 0, C.fur);
    ell(g, 3, 3, blen * .62, bh * .5, 0, C.belly);
    ell(g, -1, -bh * .45, blen * .7, bh * .35, 0, W.rgba(C.furLight, .55));
    g.restore();
    legs(true);

    const look = s.look || 0;
    g.save(); g.translate(hx, hy); g.rotate((mode === 'aim' ? -.05 : pitch * .4) + look * .25);
    // ears behind
    const earTw = Math.sin(t * 1.3) > .96 ? .3 : 0;
    const ear = (ox, rot, far) => {
      g.save(); g.translate(ox, -4.6); g.rotate(rot - earTw);
      g.fillStyle = C.line; g.beginPath(); g.ellipse(0, -3.2, 3.1, 4.6, 0, 0, W.TAU); g.fill();
      g.fillStyle = far ? farCol : C.fur; g.beginPath(); g.ellipse(0, -3.2, 2.3, 3.8, 0, 0, W.TAU); g.fill();
      if (!far) { g.fillStyle = C.ear; g.beginPath(); g.ellipse(.2, -2.6, 1.2, 2.4, 0, 0, W.TAU); g.fill(); }
      g.strokeStyle = far ? farCol : C.furDark; g.lineWidth = 1.1; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, -7.4); g.lineTo(-.8, -9.6); g.moveTo(.3, -7.4); g.lineTo(1.4, -9.2); g.stroke();
      g.restore();
    };
    ear(-4.2, -.5, true);
    ell(g, 0, .4, 8.2, 7.6, 0, C.line);
    ell(g, 0, 0, 7.4, 6.9, 0, C.fur);
    ell(g, 4.2, 2, 4.4, 3.4, -.2, C.fur); // snout
    ell(g, 4.6, 3.2, 3.6, 2.2, -.1, C.belly);
    ell(g, -1, -2.6, 4.4, 2.4, 0, W.rgba(C.furLight, .5));
    ell(g, 2.6, 2.6, 1.8, 1.1, 0, W.rgba(C.cheek, .55));
    ell(g, 8.4, 1.4, 1.5, 1.2, 0, C.nose);
    // eye
    const blink = s.blink ? .15 : 1;
    if (mode === 'hurt') {
      g.strokeStyle = C.eye; g.lineWidth = 1.2; g.beginPath(); g.moveTo(1, -3); g.lineTo(4, 0); g.moveTo(4, -3); g.lineTo(1, 0); g.stroke();
    } else {
      ell(g, 2.8, -.6, 2.7, 3.1 * blink, 0, C.eye);
      if (blink > .5) { ell(g, 3.7, -1.8, 1.05, 1.05, 0, '#fff'); ell(g, 2.1, .6, .5, .5, 0, W.rgba('#fff', .7)); }
    }
    // mouth when nibbling
    if (s.nibble) { ell(g, 6.4, 4.4, 1.2, .8 + Math.abs(Math.sin(t * 22)) * .7, 0, C.line); }
    // acorn-cap helmet
    g.save(); g.translate(-1.2, -5.4); g.rotate(-.22);
    g.fillStyle = C.line; g.beginPath(); g.ellipse(0, 0, 7.4, 4.6, 0, Math.PI, 0); g.lineTo(7.4, 1.4); g.lineTo(-7.4, 1.4); g.fill();
    g.fillStyle = C.cap; g.beginPath(); g.ellipse(0, 0, 6.6, 3.9, 0, Math.PI, 0); g.lineTo(6.6, .6); g.lineTo(-6.6, .6); g.fill();
    g.fillStyle = W.rgba(C.capLight, .9);
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) { if (j && Math.abs(i) > 2) continue; g.beginPath(); g.arc(i * 1.7 + j * .85, -1.2 - j * 1.6 + Math.abs(i) * .15, .62, 0, W.TAU); g.fill(); }
    g.fillStyle = C.capDark; g.fillRect(-7, -.2, 14, 1.3);
    g.restore();
    g.strokeStyle = C.line; g.lineWidth = 1.8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-2.4, -9.4); g.quadraticCurveTo(-2.2, -12, 0, -12.8); g.stroke();
    g.strokeStyle = C.capDark; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-2.4, -9.4); g.quadraticCurveTo(-2.2, -12, 0, -12.8); g.stroke();
    ear(-1.4, -.15, false);
    g.restore();

    // scarf: a wrap at the neck plus streaming tails
    const nx = hx - 5, ny = hy + 5;
    g.save(); g.translate(nx, ny); g.rotate(mode === 'aim' || mode === 'sit' ? -.9 : pitch);
    ell(g, 0, 0, 4.6, 3.1, .3, C.line); ell(g, 0, -.2, 3.8, 2.4, .3, C.scarf); ell(g, -.6, -1, 2.2, 1, .3, C.scarfLight);
    g.restore();

    // paws and slingshot
    if (mode === 'aim') {
      const a = s.aimAng || 0; // world angle; convert to local (facing flips x)
      const la = f > 0 ? a : Math.PI - a;
      drawSlingshot(g, hx + 3 + Math.cos(la) * 5, hy + 6 + Math.sin(la) * 5, la, s.pull || 0, s);
      ell(g, hx + 3 + Math.cos(la) * 4, hy + 6 + Math.sin(la) * 4, 1.8, 1.8, 0, C.furDark);
    } else if (mode === 'sit' && s.nibble) {
      W.drawAcorn(g, hx + 7, hy + 8, .5, .3);
      ell(g, hx + 5, hy + 9, 1.8, 1.6, 0, C.furDark);
    }
    g.restore();
  };
})(WW);
