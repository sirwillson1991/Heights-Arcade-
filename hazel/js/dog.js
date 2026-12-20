/* dog.js: Scout, the sandy mountain mutt. Same puppet approach as the wanderer:
   a body, four two-part legs, a neck, a floppy-eared head and a plume tail. */
'use strict';
(function (W) {
  const KEYS = ['snap', 'y', 'pitch', 'fn1', 'fn2', 'ff1', 'ff2', 'bn1', 'bn2', 'bf1', 'bf2', 'neck', 'head', 'mouth', 'tongue', 'ear', 'tail', 'wag', 'eyes', 'look', 'squash', 'brow'];
  W.DOG_KEYS = KEYS;
  const base = () => ({ snap: 1, y: 31, pitch: 0, fn1: .03, fn2: -.05, ff1: -.05, ff2: -.04, bn1: .32, bn2: -.78, bf1: .24, bf2: -.72, neck: .72, head: .08, mouth: .15, tongue: 0, ear: .1, tail: .45, wag: .25, eyes: 1, look: 0, squash: 1, brow: 0 });

  const POSES = W.DOG_POSES = {
    stand(t) {
      const p = base(); const br = Math.sin(t * 2.4);
      p.neck = .74 + br * .02; p.mouth = .25 + Math.max(0, Math.sin(t * 6)) * .1; p.tongue = .5;
      return p;
    },
    trot(ph, spd) {
      const p = base();
      const wk = W.clamp(spd / 45, 0, 1), amp = .48 * wk;
      const a = Math.sin(ph), b = Math.sin(ph + Math.PI);
      const ca = Math.max(0, Math.cos(ph)), cb = Math.max(0, Math.cos(ph + Math.PI));
      p.fn1 = amp * a; p.fn2 = -1.05 * ca * wk;
      p.ff1 = amp * b; p.ff2 = -1.05 * cb * wk;
      p.bf1 = .3 + amp * a; p.bf2 = -.78 - .55 * ca * wk;
      p.bn1 = .3 + amp * b; p.bn2 = -.78 - .55 * cb * wk;
      p.pitch = Math.sin(ph * 2) * .025;
      p.neck = .68 + Math.sin(ph * 2) * .03; p.head = .05;
      p.mouth = .45; p.tongue = .8; p.ear = .1 + wk * .15; p.tail = .55; p.wag = .45;
      return p;
    },
    run(ph) {
      const p = base();
      const amp = .95;
      const leg = (o) => Math.sin(ph + o);
      p.bf1 = .35 + amp * leg(0); p.bf2 = -.85 - .7 * Math.max(0, Math.cos(ph));
      p.bn1 = .35 + amp * leg(.55); p.bn2 = -.85 - .7 * Math.max(0, Math.cos(ph + .55));
      p.ff1 = amp * .9 * leg(2.6); p.ff2 = -1.2 * Math.max(0, Math.cos(ph + 2.6));
      p.fn1 = amp * .9 * leg(3.15); p.fn2 = -1.2 * Math.max(0, Math.cos(ph + 3.15));
      p.pitch = Math.sin(ph + 1.2) * .11;
      p.squash = 1 + Math.sin(ph + .3) * .07;
      p.snap = .75; p.y = 34 + Math.max(0, Math.sin(ph + .4)) * 6;
      p.neck = .45; p.head = .12; p.mouth = .7; p.tongue = 1; p.ear = .8; p.tail = .3; p.wag = .2;
      return p;
    },
    sit(t) {
      const p = base();
      p.pitch = .62; p.y = 25; p.snap = 1;
      p.fn1 = -.02; p.fn2 = .02; p.ff1 = .04; p.ff2 = 0;
      p.bn1 = 1.45; p.bn2 = -2.75; p.bf1 = 1.35; p.bf2 = -2.65;
      p.neck = .55 + Math.sin(t * 2) * .02; p.head = .05 + Math.sin(t * .7) * .06;
      p.mouth = .35 + Math.max(0, Math.sin(t * 6)) * .15; p.tongue = .7;
      p.tail = -.35; p.wag = .35;
      return p;
    },
    lie(t) {
      const p = base(); const br = Math.sin(t * 1.6);
      p.snap = 0; p.y = 12.5 + br * .3; p.pitch = 0;
      p.fn1 = 1.48; p.fn2 = .06; p.ff1 = 1.4; p.ff2 = .1;
      p.bn1 = 1.4; p.bn2 = -2.85; p.bf1 = 1.3; p.bf2 = -2.8;
      p.neck = .5; p.head = .12; p.mouth = .15; p.tongue = 0; p.tail = -.25; p.wag = .1; p.ear = 0;
      return p;
    },
    sleep(t) {
      const p = POSES.lie(t); const br = Math.sin(t * 1.3);
      p.y = 12 + br * .5; p.neck = -.12; p.head = .35; p.eyes = 0; p.mouth = 0; p.tail = -.15; p.wag = 0;
      return p;
    },
    sniff(t) {
      const p = base();
      p.neck = -.55 + Math.sin(t * 3) * .05; p.head = .45 + Math.sin(t * 22) * .04;
      p.fn1 = .22; p.fn2 = -.1; p.ff1 = .05; p.pitch = -.04;
      p.mouth = 0; p.tongue = 0; p.tail = .85; p.wag = .55; p.ear = 0;
      return p;
    },
    alert(t) {
      const p = base();
      p.neck = 1.0; p.head = -.12; p.ear = 1; p.brow = 1; p.mouth = 0; p.tongue = 0;
      p.fn1 = .95; p.fn2 = -1.65; p.tail = .25; p.wag = 0;
      return p;
    },
    dig(t) {
      const p = base(); const s = Math.sin(t * 17);
      p.pitch = -.2; p.neck = -.45; p.head = .4;
      p.fn1 = .55 + s * .55; p.fn2 = -.9 - s * .3; p.ff1 = .55 - s * .55; p.ff2 = -.9 + s * .3;
      p.bn1 = .1; p.bn2 = -.6; p.bf1 = .05; p.bf2 = -.6;
      p.tail = .9; p.wag = .8; p.mouth = 0; p.tongue = 0; p.ear = .2;
      return p;
    },
    bark(t) {
      const p = base(); const k = Math.max(0, Math.sin(t * 9));
      p.neck = .95 + k * .1; p.head = -.25 - k * .1; p.mouth = k; p.tongue = .2; p.ear = .4 + k * .3;
      p.pitch = .04 + k * .05; p.tail = .7; p.wag = .9; p.brow = .6;
      return p;
    },
    happy(t) {
      const p = base(); const h = Math.max(0, Math.sin(t * 9));
      p.pitch = .08 + h * .28; p.y = 31 + h * 4;
      p.fn1 = .35 + h * .5; p.fn2 = -.9 * h; p.ff1 = .25 + h * .45; p.ff2 = -.8 * h;
      p.neck = .8; p.head = -.1; p.mouth = .8; p.tongue = 1; p.tail = .7; p.wag = 1; p.ear = .5;
      return p;
    },
    pet(t) {
      const p = POSES.sit(t);
      p.neck = .95; p.head = -.28 + Math.sin(t * 3) * .05; p.eyes = 0; p.mouth = .5; p.tongue = .8; p.wag = 1; p.tail = -.1; p.ear = .3;
      return p;
    },
    tug(t) {
      const p = base(); const s = Math.sin(t * 7);
      p.pitch = -.14; p.y = 28;
      p.fn1 = .55 + s * .05; p.fn2 = -.1; p.ff1 = .45; p.ff2 = -.05;
      p.bn1 = .65 + s * .08; p.bn2 = -1.4; p.bf1 = .6; p.bf2 = -1.35;
      p.neck = .55 + s * .12; p.head = -.35; p.mouth = .45; p.tongue = 0; p.tail = .6; p.wag = .6; p.ear = .6;
      return p;
    },
    wiggle(t) {
      const p = base(); const s = Math.sin(t * 16);
      p.y = 24; p.pitch = -.06; p.squash = 1 + s * .06;
      p.fn1 = .7 + s * .4; p.fn2 = -1.1; p.ff1 = .7 - s * .4; p.ff2 = -1.1;
      p.bn1 = .55 - s * .3; p.bn2 = -1.25; p.bf1 = .55 + s * .3; p.bf2 = -1.25;
      p.neck = .15; p.head = .2; p.tail = .7; p.wag = 1; p.ear = .1; p.mouth = 0;
      return p;
    },
    hop(vy) {
      const p = base();
      p.snap = 0; p.y = 34; p.pitch = W.clamp(-vy / 900, -.25, .25);
      p.fn1 = 1.0; p.fn2 = -1.4; p.ff1 = .9; p.ff2 = -1.3; p.bn1 = .2; p.bn2 = -1.3; p.bf1 = .1; p.bf2 = -1.2;
      p.neck = .7; p.mouth = .6; p.tongue = .8; p.ear = .9; p.tail = .5;
      return p;
    },
    lookBack(t) {
      const p = POSES.sit(t); p.look = 1; p.wag = .7; return p;
    }
  };

  W.blendDog = function (cur, target, rate, dt) {
    for (const k of KEYS) cur[k] = W.approach(cur[k], target[k], rate, dt);
    return cur;
  };

  /* Draw Scout. x,y = ground point under his middle. opts: { c, facing, rim, rimCol, scale, t, ear (extra swing), muddy } */
  W.drawDog = function (g, x, y, pose, opts) {
    const c = opts.c, f = opts.facing, s = (opts.scale || 1) * .88, t = opts.t || 0;
    const rim = opts.rim * f;
    const FU = 13, FL = 15.5, BU = 15, BL = 16; // leg segment lengths
    const pc = Math.cos(-pose.pitch), ps = Math.sin(-pose.pitch);
    const sq = pose.squash;
    const bx = (px, py) => [px * sq * pc - py * ps, px * sq * ps + py * pc];
    const jF = bx(23, 6), jB = bx(-24, 4);
    const legPts = (j, a1, a2, U, Lo, back) => {
      const kx = j[0] + Math.sin(a1) * U, ky = j[1] + Math.cos(a1) * U;
      const a = a1 + a2;
      return { j, kx, ky, px: kx + Math.sin(a) * Lo, py: ky + Math.cos(a) * Lo, a, back };
    };
    const fn = legPts(jF, pose.fn1, pose.fn2, FU, FL), ff = legPts([jF[0] - 3, jF[1]], pose.ff1, pose.ff2, FU, FL);
    const bn = legPts(jB, pose.bn1, pose.bn2, BU, BL, 1), bf = legPts([jB[0] - 3, jB[1]], pose.bf1, pose.bf2, BU, BL, 1);
    const lowest = Math.max(fn.py, ff.py, bn.py, bf.py) + 2.6;
    const cy = W.lerp(-pose.y, -lowest, pose.snap);

    g.save();
    g.translate(x, y); g.scale(f * s, s);
    g.translate(0, cy);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const outline = W.shade(c.dark, -.3);
    const far = W.shade(c.coat, -.2), farDark = W.shade(c.shade, -.2);

    const drawLeg = (L, col, colDark, w1, w2) => {
      g.strokeStyle = outline; g.lineWidth = w1 + 1.8;
      g.beginPath(); g.moveTo(L.j[0], L.j[1]); g.lineTo(L.kx, L.ky); g.lineTo(L.px, L.py); g.stroke();
      g.strokeStyle = col; g.lineWidth = w1;
      g.beginPath(); g.moveTo(L.j[0], L.j[1]); g.lineTo(L.kx, L.ky); g.stroke();
      g.lineWidth = w2; g.beginPath(); g.moveTo(L.kx, L.ky); g.lineTo(L.px, L.py); g.stroke();
      // feathering on the back of the leg
      g.strokeStyle = colDark; g.lineWidth = 1.3;
      for (let i = 0; i < 3; i++) {
        const u = .25 + i * .22, fx = W.lerp(L.j[0], L.kx, u) - 3.5, fy = W.lerp(L.j[1], L.ky, u);
        g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx - 3, fy + 3.5); g.stroke();
      }
      // paw
      g.fillStyle = outline; g.beginPath(); g.ellipse(L.px + 2, L.py + .6, 5.2, 3.3, 0, 0, W.TAU); g.fill();
      g.fillStyle = col; g.beginPath(); g.ellipse(L.px + 2, L.py + .2, 4.4, 2.7, 0, 0, W.TAU); g.fill();
      if (opts.muddy) { g.fillStyle = 'rgba(90,60,40,.75)'; g.beginPath(); g.ellipse(L.px + 2, L.py + .4, 4.6, 2.9, 0, 0, W.TAU); g.fill(); }
    };

    // tail (behind body)
    const wag = Math.sin(t * (6 + pose.wag * 9)) * pose.wag * .45;
    drawTail(g, bx(-33, -5), pose.tail + wag, c, outline, pose.pitch);

    drawLeg(ff, far, farDark, 8.5, 6.2);
    drawLeg(bf, far, farDark, 9.5, 6.4);

    // body
    g.save();
    g.rotate(-pose.pitch); g.scale(sq, 1);
    const body = [[-31, -10], [-6, -13.5], [19, -14], [31, -7], [34, 4], [27, 13], [6, 12.5], [-13, 9.5], [-27, 11], [-35, 1]];
    g.fillStyle = outline; W.paint.blob(g, body.map(p => [p[0] * 1.05, p[1] * 1.08])); g.fill();
    g.fillStyle = c.coat; W.paint.blob(g, body); g.fill();
    g.save(); W.paint.blob(g, body); g.clip();
    g.fillStyle = W.rgba(c.shade, .7); g.beginPath(); g.ellipse(0, 14, 40, 9, 0, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(c.light, .65); g.beginPath(); g.ellipse(rim * 8, -12, 30, 5, 0, 0, W.TAU); g.fill();
    // ham and shoulder masses
    g.fillStyle = W.rgba(c.shade, .35); g.beginPath(); g.ellipse(-23, 2, 11, 12, 0, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(c.light, .25); g.beginPath(); g.ellipse(-22, -3, 8, 6, 0, 0, W.TAU); g.fill();
    // fur strokes
    const r = W.rng(11);
    g.lineWidth = 1.3;
    for (let i = 0; i < 26; i++) {
      const fx = -32 + r() * 64, fy = -12 + r() * 22;
      g.strokeStyle = W.rgba(r() < .5 ? c.light : c.shade, .6);
      g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(fx - 2, fy + 2, fx - 4, fy + 3.5); g.stroke();
    }
    g.restore();
    // shaggy edges: belly and chest feathering, scruffy back
    g.fillStyle = c.shade;
    for (let i = 0; i < 6; i++) {
      const fx = -14 + i * 7, fy = 10 + Math.sin(i * 1.7) * 1.2;
      g.beginPath(); g.moveTo(fx - 3.5, fy - 1); g.quadraticCurveTo(fx, fy + 3, fx + .5, fy + 4.5 + (i % 2) * 1.5); g.quadraticCurveTo(fx + 2, fy + 2, fx + 3.5, fy - 1); g.closePath(); g.fill();
    }
    g.fillStyle = c.light;
    for (let i = 0; i < 4; i++) { const fy = -2 + i * 4; g.beginPath(); g.moveTo(31, fy - 2); g.lineTo(37.5, fy + 1.5); g.lineTo(31.5, fy + 2.5); g.closePath(); g.fill(); }
    g.strokeStyle = c.light; g.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) { const fx = -22 + i * 11; g.beginPath(); g.moveTo(fx, -12.8); g.lineTo(fx - 2, -14.6 - (i % 2)); g.stroke(); }
    // rim light along the back
    g.strokeStyle = W.rgba(opts.rimCol, .55); g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-28, -11); g.quadraticCurveTo(0, -15.5, 20, -14.5); g.stroke();
    g.restore();

    drawLeg(bn, c.coat, c.shade, 10, 6.6);
    // thigh fluff over the near hind leg joint
    g.fillStyle = c.coat; g.beginPath(); g.ellipse(jB[0] + 1, jB[1] - 2, 10, 9, -pose.pitch, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(c.light, .4); g.beginPath(); g.ellipse(jB[0] + 2, jB[1] - 5, 6, 4, -pose.pitch, 0, W.TAU); g.fill();
    drawLeg(fn, c.coat, c.shade, 8.8, 6.4);

    // neck + head
    const nb = bx(25, -6);
    const hx = nb[0] + Math.cos(pose.neck - pose.pitch * 0) * 15, hy = nb[1] - Math.sin(pose.neck) * 15 - 2;
    g.strokeStyle = outline; g.lineWidth = 19; g.beginPath(); g.moveTo(nb[0] - 3, nb[1] + 3); g.lineTo(hx - 3, hy + 2); g.stroke();
    g.strokeStyle = c.coat; g.lineWidth = 17; g.beginPath(); g.moveTo(nb[0] - 3, nb[1] + 3); g.lineTo(hx - 3, hy + 2); g.stroke();
    g.strokeStyle = W.rgba(c.light, .7); g.lineWidth = 6; g.beginPath(); g.moveTo(nb[0] + 4, nb[1] + 7); g.lineTo(hx + 2, hy + 7); g.stroke();
    // collar
    const cxm = W.lerp(nb[0], hx, .55) - 2, cym = W.lerp(nb[1], hy, .55) + 2;
    const na = Math.atan2(hy - nb[1], hx - nb[0]);
    g.save(); g.translate(cxm, cym); g.rotate(na + Math.PI / 2);
    g.fillStyle = c.collar; W.roundRect(g, -9.5, -2.2, 19, 4.4, 2); g.fill();
    g.fillStyle = W.rgba('#ffffff', .18); g.fillRect(-8, -2, 16, 1.2);
    g.restore();
    const tagx = cxm + Math.cos(na + Math.PI / 2) * -1 + 7, tagy = cym + 7;
    g.strokeStyle = W.shade(c.tag, -.3); g.lineWidth = 1; g.beginPath(); g.moveTo(cxm + 6, cym + 3); g.lineTo(tagx, tagy - 2); g.stroke();
    g.fillStyle = c.tag; g.beginPath(); g.arc(tagx, tagy, 2.6, 0, W.TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(tagx - .8, tagy - .8, .8, 0, W.TAU); g.fill();

    g.save(); g.translate(hx, hy); g.rotate(pose.head); g.scale(1.14, 1.14);
    if (pose.look > .5) g.scale(-1, 1);
    drawHead(g, pose, c, outline, opts, pose.look > .5 ? -rim : rim, t);
    g.restore();

    g.restore();
  };

  function drawTail(g, b, ang, c, outline, pitch) {
    const a = ang + pitch * .5;
    const dx = -Math.cos(a), dy = -Math.sin(a);
    const px = -dy, py = dx;
    const p0 = b, p1 = [b[0] + dx * 13 + px * 4, b[1] + dy * 13 + py * 4], p2 = [b[0] + dx * 25 + px * -1, b[1] + dy * 25 + py * -1 - 3];
    const draw = (col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(p0[0], p0[1]); g.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); g.stroke(); };
    draw(outline, 10.5); draw(c.coat, 8.8); draw(W.rgba(c.light, .8), 3.6);
    // plume tufts hanging under the tail
    g.strokeStyle = c.coat; g.lineWidth = 2.4;
    for (let i = 1; i <= 4; i++) {
      const u = i / 5, qx = (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0], qy = (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1];
      g.beginPath(); g.moveTo(qx, qy); g.lineTo(qx - px * 6 - dx * 2, qy - py * 6 - dy * 2 + 3); g.stroke();
    }
    g.fillStyle = c.light; g.beginPath(); g.arc(p2[0], p2[1], 3, 0, W.TAU); g.fill();
  }

  function drawHead(g, pose, c, outline, opts, rim, t) {
    // far ear peeking
    g.fillStyle = W.shade(c.dark, -.1);
    g.beginPath(); g.ellipse(2, -9, 4, 6, -.5, 0, W.TAU); g.fill();
    // skull
    g.fillStyle = outline; g.beginPath(); g.ellipse(0, 0, 12.2, 11.2, 0, 0, W.TAU); g.fill();
    g.fillStyle = c.coat; g.beginPath(); g.ellipse(0, 0, 11.2, 10.2, 0, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(c.light, .6); g.beginPath(); g.ellipse(2 + rim * 2, -5, 7, 4, 0, 0, W.TAU); g.fill();
    // lower jaw (opens)
    const jaw = pose.mouth * .38;
    g.save(); g.translate(6, 5.5); g.rotate(jaw);
    g.fillStyle = c.mouth; W.roundRect(g, 0, -1.5, 12, 4.5, 2); g.fill();
    if (pose.tongue > .3 && pose.mouth > .25) {
      g.fillStyle = c.tongue; g.beginPath(); g.ellipse(9, 3.5 + pose.tongue * 2, 3.2, 3 + pose.tongue * 2.2, .15, 0, W.TAU); g.fill();
      g.strokeStyle = W.shade(c.tongue, -.25); g.lineWidth = .8; g.beginPath(); g.moveTo(9, 2.5); g.lineTo(9, 4 + pose.tongue * 3); g.stroke();
    }
    g.fillStyle = c.light; W.roundRect(g, 0, 1.5, 11, 3.2, 1.6); g.fill();
    g.restore();
    // muzzle
    g.fillStyle = outline; W.paint.blob(g, [[3, -4], [16, -3.2], [21.5, 0], [21, 5.5], [14, 7.5], [4, 8]]); g.fill();
    g.fillStyle = c.light; W.paint.blob(g, [[3.5, -3.2], [15.5, -2.5], [20.6, .2], [20.2, 5], [14, 6.8], [4.5, 7.2]]); g.fill();
    g.fillStyle = W.rgba(c.coat, .55); W.paint.blob(g, [[3.5, -3.2], [15, -2.4], [12, 0], [5, 1]]); g.fill();
    // chin whiskers (his beard, to match the wanderer's)
    g.strokeStyle = c.light; g.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) { const wx = 8 + i * 3; g.beginPath(); g.moveTo(wx, 6.5); g.lineTo(wx - 1.2, 10 + (i % 2)); g.stroke(); }
    // nose
    g.fillStyle = c.nose; g.beginPath(); g.ellipse(20.2, .6, 3.6, 2.9, .2, 0, W.TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(19.8, -.6, 1.3, .7, 0, 0, W.TAU); g.fill();
    // eye + scruffy brow
    if (pose.eyes > .5) {
      g.fillStyle = c.eye; g.beginPath(); g.ellipse(7, -4, 2.3, 2.6, 0, 0, W.TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(7.7, -4.9, .9, 0, W.TAU); g.fill();
    } else {
      g.strokeStyle = c.eye; g.lineWidth = 1.4; g.beginPath(); g.moveTo(5, -3.6); g.quadraticCurveTo(7, -2.4, 9.2, -3.8); g.stroke();
    }
    g.strokeStyle = W.shade(c.coat, -.15); g.lineWidth = 1.6;
    const bl = pose.brow * 1.8;
    g.beginPath(); g.moveTo(4.5, -7.2 - bl); g.lineTo(7, -8.6 - bl); g.moveTo(7, -8.4 - bl); g.lineTo(9.8, -7.4 - bl * .6); g.stroke();
    // floppy ear: droops, swings with movement, perks up when alert
    const sw = Math.sin(t * 7.5) * .12 * (1 - pose.ear) + (opts.earSwing || 0);
    g.save(); g.translate(-3, -7); g.rotate(-.15 - pose.ear * 1.05 + sw);
    g.fillStyle = outline; W.paint.blob(g, [[-2, -2], [5, -1], [4, 12], [-1, 17.5], [-6, 12]]); g.fill();
    g.fillStyle = c.shade; W.paint.blob(g, [[-1.4, -1.2], [4.2, -.5], [3.3, 11.4], [-1, 16.4], [-5.2, 11.6]]); g.fill();
    g.fillStyle = W.rgba(c.coat, .6); W.paint.blob(g, [[0, 0], [3.4, .5], [2.2, 9], [-1.4, 11]]); g.fill();
    g.restore();
    // head tuft
    g.strokeStyle = c.light; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-2, -10); g.lineTo(-1, -13.5); g.moveTo(1, -10.5); g.lineTo(3, -13.6); g.stroke();
  }
})(WW);
