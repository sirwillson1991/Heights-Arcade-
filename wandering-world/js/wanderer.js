/* wanderer.js: the red-bearded wanderer.
   He is a small puppet rig (hips, legs, arms, head) drawn with soft painted shapes,
   so every animation stays on-model. Poses are plain number objects that blend smoothly. */
'use strict';
(function (W) {
  const PROPS = {
    storybook: { name: 'Storybook', head: 17.5, torso: 35, thigh: 18, shin: 17, hipW: 12.5, shW: 14.5, arm: 19, fore: 18, limb: 1.08 },
    classic: { name: 'Classic', head: 14.8, torso: 39, thigh: 22, shin: 21, hipW: 12.5, shW: 14.5, arm: 21, fore: 20, limb: 1 },
    tall: { name: 'Tall', head: 13.2, torso: 42, thigh: 25.5, shin: 24.5, hipW: 11.5, shW: 13.5, arm: 23.5, fore: 22, limb: .94 }
  };
  W.MAN_PROPS = PROPS;

  const KEYS = ['lean', 'hip', 'snap', 'l1', 'l2', 'r1', 'r2', 'a1', 'a2', 'b1', 'b2', 'tilt', 'look', 'mug', 'bob'];
  W.MAN_KEYS = KEYS;
  const base = () => ({ lean: .02, hip: 43, snap: 1, l1: 0, l2: .06, r1: 0, r2: .06, a1: .05, a2: .2, b1: -.05, b2: .22, tilt: 0, look: 0, mug: 0, bob: 0 });

  /* Pose generators. t = time (s); phase = stride phase (radians). */
  const POSES = W.MAN_POSES = {
    idle(t) {
      const p = base(), br = Math.sin(t * 1.9);
      p.lean = .03 + br * .008; p.bob = br * .5;
      p.l1 = .04 + Math.sin(t * .6) * .02; p.r1 = -.05; p.l2 = .08; p.r2 = .1;
      p.a1 = .06 + br * .02; p.b1 = -.06 - br * .02; p.a2 = .25; p.b2 = .22;
      return p;
    },
    walk(phase, spd) {
      const p = base();
      const walk = W.clamp(spd / 60, 0, 1), run = W.clamp((spd - 95) / 105, 0, 1);
      const amp = walk * (.44 + run * .36);
      const s = Math.sin(phase), s2 = Math.sin(phase + Math.PI);
      p.l1 = amp * s; p.r1 = amp * s2;
      p.l2 = .08 + walk * (.3 + run * 1.15) * Math.max(0, Math.cos(phase)) + run * .2;
      p.r2 = .08 + walk * (.3 + run * 1.15) * Math.max(0, Math.cos(phase + Math.PI)) + run * .2;
      p.a1 = -amp * .95 * s - run * .1; p.b1 = -amp * .95 * s2 - run * .1;
      p.a2 = .28 + run * 1.15 + walk * .1; p.b2 = .28 + run * 1.15 + walk * .1;
      p.lean = .04 + walk * .04 + run * .17;
      p.bob = -walk * (1 + run * 2.5) * Math.cos(phase * 2);
      p.tilt = -run * .08;
      return p;
    },
    jump(vy) {
      const p = base();
      const up = W.clamp(-vy / 300, -1, 1);
      p.snap = 0; p.hip = 46;
      p.l1 = .7; p.l2 = 1.1; p.r1 = .15; p.r2 = .8;
      p.a1 = -.9 - up * .3; p.a2 = .6; p.b1 = .5; p.b2 = .4; p.lean = .1;
      return p;
    },
    kneel(t) {
      const p = base();
      p.snap = 0; p.hip = 26.5;
      p.l1 = 1.45; p.l2 = 1.5; p.r1 = .25; p.r2 = 1.75;
      p.lean = .28; p.tilt = .32 + Math.sin(t * 5) * .03;
      p.a1 = .95 + Math.sin(t * 6) * .12; p.a2 = .25; p.b1 = .35; p.b2 = .55;
      return p;
    },
    sitGround(t) {
      const p = base(), br = Math.sin(t * 1.5);
      p.snap = 0; p.hip = 9 + br * .3;
      p.l1 = 2.2; p.l2 = 1.66; p.r1 = 1.9; p.r2 = .94;
      p.lean = -.08 + br * .01; p.tilt = -.05;
      p.a1 = 1.05; p.a2 = .5; p.b1 = .9; p.b2 = .5;
      return p;
    },
    seat(t, h) { /* sitting on a rock or log of height h, maybe with coffee */
      const p = base(), br = Math.sin(t * 1.4);
      p.snap = 0; p.hip = h + 7 + br * .3;
      p.l1 = 1.45; p.l2 = 1.35; p.r1 = 1.25; p.r2 = 1.1;
      p.lean = .06 + br * .01; p.tilt = -.12;
      p.a1 = .7; p.a2 = 1.25; p.b1 = .55; p.b2 = 1.1;
      return p;
    },
    lookUp(t) {
      const p = POSES.idle(t);
      p.tilt = -.42; p.lean = -.02;
      p.a1 = -2.55 + Math.sin(t * 9) * .08; p.a2 = 2.35; // scratching under the beanie
      return p;
    },
    crouchLight(t) { /* lighting the fire */
      const p = POSES.kneel(t);
      p.a1 = 1.15 + Math.sin(t * 9) * .06; p.a2 = .1; p.b1 = 1.0; p.b2 = .3; p.tilt = .4;
      return p;
    },
    wave(t) {
      const p = POSES.idle(t);
      p.a1 = -2.7; p.a2 = .5 + Math.sin(t * 10) * .35;
      return p;
    }
  };

  W.blendPose = function (cur, target, rate, dt) {
    for (const k of KEYS) cur[k] = W.approach(cur[k], target[k], rate, dt);
    return cur;
  };
  W.copyPose = function (p, keys) { const o = {}; for (const k of keys) o[k] = p[k]; return o; };

  function limb(g, x0, y0, x1, y1, w, col, outline) {
    g.strokeStyle = outline; g.lineWidth = w + 2;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = col; g.lineWidth = w;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  function seg2(g, ax, ay, bx, by, cx, cy, w1, w2, col, outline) {
    limb(g, ax, ay, bx, by, w1, col, outline);
    limb(g, bx, by, cx, cy, w2, col, outline);
    // cover the inner joint so it reads as one piece
    g.fillStyle = col; g.beginPath(); g.arc(bx, by, Math.min(w1, w2) / 2, 0, W.TAU); g.fill();
  }

  function boot(g, x, y, ang, c, s) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    g.fillStyle = c.bootDark;
    g.beginPath(); g.moveTo(-5.5, -4); g.lineTo(5, -4); g.quadraticCurveTo(12, -2, 12, 3.6); g.lineTo(-5.5, 3.6); g.closePath(); g.fill();
    g.fillStyle = c.boot;
    g.beginPath(); g.moveTo(-4.6, -3.4); g.lineTo(4.6, -3.4); g.quadraticCurveTo(10.8, -1.6, 10.8, 2.4); g.lineTo(-4.6, 2.4); g.closePath(); g.fill();
    g.fillStyle = c.bootLight; g.fillRect(-3.5, -3.6, 7, 1.6);
    g.fillStyle = c.sole; g.fillRect(-5.6, 2.4, 17.8, 2.4);
    g.restore();
  }

  /* Draw him. x,y = feet on ground. opts: { P, c (colours), o (outfit), facing, rim (+1/-1 world side), expr, blink, scale, t } */
  W.drawMan = function (g, x, y, pose, opts) {
    const P = opts.P, c = opts.c, o = opts.o, f = opts.facing, s = opts.scale || 1;
    const L = P.limb;
    const rim = opts.rim * f; // light side in local space
    const line = W.shade(c.pantsDark, -.35);
    // forward kinematics
    const leg = (a, k) => {
      const kx = Math.sin(a) * P.thigh, ky = Math.cos(a) * P.thigh;
      return { kx, ky, fx: kx + Math.sin(a - k) * P.shin, fy: ky + Math.cos(a - k) * P.shin, sa: a - k };
    };
    const ln = leg(pose.l1, pose.l2), lf = leg(pose.r1, pose.r2);
    const snapHip = -(Math.max(ln.fy, lf.fy) + 4.6);
    const hipY = W.lerp(-pose.hip, snapHip, pose.snap) + pose.bob;

    g.save();
    g.translate(x, y); g.scale(f * s, s);
    g.lineCap = 'round'; g.lineJoin = 'round';

    const lean = pose.lean, cl = Math.cos(lean), sl = Math.sin(lean);
    const tp = (px, py) => [px * cl - py * sl, hipY + px * sl + py * cl]; // torso frame -> local
    const shN = tp(P.shW * .05, -P.torso + 6), shF = tp(-P.shW * .35, -P.torso + 7);
    const arm = (sh, a, b) => {
      const ex = sh[0] + Math.sin(a) * P.arm, ey = sh[1] + Math.cos(a) * P.arm;
      return { ex, ey, hx: ex + Math.sin(a + b) * P.fore, hy: ey + Math.cos(a + b) * P.fore };
    };
    const aN = arm(shN, pose.a1, pose.a2), aF = arm(shF, pose.b1, pose.b2);

    // far arm
    const jd = W.shade(o.jacket, -.22);
    seg2(g, shF[0], shF[1], aF.ex, aF.ey, aF.hx, aF.hy, 8.6 * L, 7.6 * L, jd, line);
    g.fillStyle = W.shade(c.skin, -.15); g.beginPath(); g.arc(aF.hx, aF.hy, 3.8 * L, 0, W.TAU); g.fill();

    // far leg then near leg
    const pd = W.shade(c.pants, -.18);
    seg2(g, -1.5, hipY, -1.5 + lf.kx, hipY + lf.ky, -1.5 + lf.fx, hipY + lf.fy, 10.5 * L, 9 * L, pd, line);
    boot(g, -1.5 + lf.fx, hipY + lf.fy + 1, lf.sa * .25, W.tintSet(c, { color: '#2a2030', a: .18 }), L);
    seg2(g, 2, hipY, 2 + ln.kx, hipY + ln.ky, 2 + ln.fx, hipY + ln.fy, 10.5 * L, 9 * L, c.pants, line);
    // pant shading on the near shin
    g.strokeStyle = W.rgba(c.pantsLight, .5); g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(2 + ln.kx + rim * 2.5, hipY + ln.ky); g.lineTo(2 + ln.fx + rim * 2.5, hipY + ln.fy - 2); g.stroke();
    boot(g, 2 + ln.fx, hipY + ln.fy + 1, ln.sa * .25, c, L);

    // backpack + sleeping roll (in torso frame)
    g.save(); g.translate(0, hipY); g.rotate(lean);
    const T = P.torso, sw = P.shW;
    g.fillStyle = '#8b7756';
    g.beginPath(); g.ellipse(-sw - 3, -T * .1, 9, 5.2, 0, 0, W.TAU); g.fill();
    g.fillStyle = '#a99270'; g.beginPath(); g.ellipse(-sw - 3, -T * .12, 7.5, 3.6, 0, 0, W.TAU); g.fill();
    g.fillStyle = c.packDark;
    roundRect(g, -sw - 14, -T * 1.0, 20, T * .86, 7); g.fill();
    g.fillStyle = c.pack;
    roundRect(g, -sw - 13, -T * .98, 18, T * .82, 6); g.fill();
    g.fillStyle = W.rgba(c.packLight, .65);
    roundRect(g, -sw - 13 + (rim > 0 ? 9 : 1), -T * .94, 7, T * .7, 4); g.fill();
    g.fillStyle = c.packDark; roundRect(g, -sw - 14, -T * 1.03, 20, T * .2, 6); g.fill(); // lid
    g.fillStyle = W.shade(c.pack, -.1); roundRect(g, -sw - 15.5, -T * .58, 9, T * .32, 4); g.fill(); // pocket
    g.fillStyle = c.bottle; roundRect(g, -sw - 17, -T * .5, 5, T * .3, 2.5); g.fill();
    g.fillStyle = W.rgba('#ffffff', .35); g.fillRect(-sw - 16, -T * .48, 1.5, T * .22);
    g.restore();

    // torso / jacket
    g.save(); g.translate(0, hipY); g.rotate(lean);
    const body = [[-P.hipW - 1, 5], [P.hipW + 2, 5], [sw + 1.5, -T * .45], [sw * .8, -T + 2], [4, -T - 1.5], [-sw * .75, -T + 2.5], [-sw - 1, -T * .5]];
    g.fillStyle = W.shade(o.jacketDark, -.25); W.paint.blob(g, body.map(p => [p[0] * 1.08, p[1] * 1.03 + .5])); g.fill();
    g.fillStyle = o.jacket; W.paint.blob(g, body); g.fill();
    g.save(); W.paint.blob(g, body); g.clip();
    g.fillStyle = W.rgba(o.jacketDark, .65);
    g.beginPath(); g.ellipse(-rim * sw * .9, -T * .4, sw * .75, T * .8, 0, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(o.jacketLight, .55);
    g.beginPath(); g.ellipse(rim * sw * .75, -T * .62, sw * .38, T * .4, 0, 0, W.TAU); g.fill();
    if (o.check) {
      g.strokeStyle = W.rgba(o.jacketDark, .55); g.lineWidth = 1.4;
      for (let i = -30; i < 30; i += 7) { g.beginPath(); g.moveTo(i, 8); g.lineTo(i, -T - 4); g.stroke(); }
      for (let j = 4; j > -T - 4; j -= 7) { g.beginPath(); g.moveTo(-30, j); g.lineTo(30, j); g.stroke(); }
    }
    // hem band, zip, pocket
    g.fillStyle = W.rgba(o.jacketDark, .8); g.fillRect(-P.hipW - 3, 0, P.hipW * 2 + 6, 6);
    g.strokeStyle = W.rgba(o.jacketDark, .9); g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(sw * .62, -T + 5); g.quadraticCurveTo(sw * .95, -T * .4, P.hipW + .5, 1); g.stroke();
    g.beginPath(); g.moveTo(sw * .1, -T * .28); g.quadraticCurveTo(sw * .6, -T * .34, sw * .9, -T * .2); g.stroke();
    g.restore();
    // hood bunched at the neck
    g.fillStyle = o.jacketDark; g.beginPath(); g.ellipse(-3, -T - .5, 9.5, 5.5, -.2, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(o.jacketLight, .5); g.beginPath(); g.ellipse(-4, -T - 2, 6, 2.5, -.2, 0, W.TAU); g.fill();
    // rim light
    g.strokeStyle = W.rgba(opts.rimCol, .55); g.lineWidth = 1.6;
    g.beginPath();
    if (rim > 0) { g.moveTo(sw * .9, -T + 4); g.quadraticCurveTo(sw + 2, -T * .5, P.hipW + 2, 3); }
    else { g.moveTo(-sw * .7, -T + 3); g.quadraticCurveTo(-sw - 2, -T * .5, -P.hipW - 1, 3); }
    g.stroke();
    // near pack strap over shoulder
    g.strokeStyle = W.shade(c.strap, -.15); g.lineWidth = 4.2;
    g.beginPath(); g.moveTo(-sw * .55, -T + 3); g.quadraticCurveTo(sw * .35, -T + 1, sw * .55, -T * .42); g.stroke();
    g.strokeStyle = c.strap; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-sw * .55, -T + 3); g.quadraticCurveTo(sw * .35, -T + 1, sw * .55, -T * .42); g.stroke();
    g.fillStyle = '#c9b089'; g.fillRect(sw * .38, -T * .5, 4, 3);
    g.restore();

    // head
    const neck = tp(2, -T - 1);
    const R = P.head;
    g.save();
    g.translate(neck[0], neck[1]);
    g.rotate(lean * .35 + pose.tilt);
    g.translate(1.5, -R * .9);
    if (pose.look > .5) g.scale(-1, 1);
    drawHead(g, R, c, opts, pose.look > .5 ? -rim : rim);
    g.restore();

    // near arm (in front)
    seg2(g, shN[0], shN[1], aN.ex, aN.ey, aN.hx, aN.hy, 8.8 * L, 7.8 * L, o.jacket, line);
    g.strokeStyle = W.rgba(o.jacketLight, .55); g.lineWidth = 2;
    g.beginPath(); g.moveTo(shN[0] + rim * 2.6, shN[1] + 2); g.lineTo(aN.ex + rim * 2.6, aN.ey); g.stroke();
    g.fillStyle = o.jacketDark; g.beginPath(); g.arc(W.lerp(aN.ex, aN.hx, .82), W.lerp(aN.ey, aN.hy, .82), 4.3 * L, 0, W.TAU); g.fill(); // cuff
    g.fillStyle = c.skin; g.beginPath(); g.arc(aN.hx, aN.hy, 4 * L, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(c.skinShade, .6); g.beginPath(); g.arc(aN.hx - rim, aN.hy + 1, 2.6 * L, 0, W.TAU); g.fill();
    if (pose.mug > .5) {
      g.fillStyle = c.mug; roundRect(g, aN.hx - 1, aN.hy - 8, 8, 9, 2); g.fill();
      g.strokeStyle = c.mug; g.lineWidth = 1.6; g.beginPath(); g.arc(aN.hx + 7.5, aN.hy - 3.5, 2.6, -1.4, 1.4); g.stroke();
      g.fillStyle = '#5a3a2a'; g.fillRect(aN.hx, aN.hy - 7.5, 6, 1.6);
      // steam
      const t = opts.t || 0;
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2;
      for (let i = 0; i < 2; i++) { const ph = t * 1.4 + i * 1.7, k = (ph % 1); g.globalAlpha = 1 - k; g.beginPath(); g.moveTo(aN.hx + 2 + i * 2.5, aN.hy - 9 - k * 12); g.quadraticCurveTo(aN.hx + 5 + Math.sin(ph * 3) * 3, aN.hy - 14 - k * 12, aN.hx + 2 + i * 2.5, aN.hy - 19 - k * 12); g.stroke(); }
      g.globalAlpha = 1;
    }
    g.restore();
  };

  function drawHead(g, R, c, opts, rim) {
    const ex = opts.expr || 'neutral', blink = opts.blink || 0;
    // head
    g.fillStyle = c.skin;
    g.beginPath(); g.ellipse(0, 0, R * .92, R, 0, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(c.skinShade, .45);
    g.beginPath(); g.ellipse(-R * .35, R * .1, R * .6, R * .85, 0, 0, W.TAU); g.fill();
    // nose
    g.fillStyle = W.shade(c.skin, -.04);
    g.beginPath(); g.arc(R * .9, R * .1, R * .19, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(c.blush, .55);
    g.beginPath(); g.arc(R * .92, R * .14, R * .12, 0, W.TAU); g.fill();
    // cheek
    W.paint.softEllipse(g, R * .5, R * .2, R * .26, R * .17, c.blush, .55);
    // ear
    g.fillStyle = c.skin; g.beginPath(); g.ellipse(-R * .12, R * .06, R * .2, R * .28, 0, 0, W.TAU); g.fill();
    g.fillStyle = W.rgba(c.skinShade, .8); g.beginPath(); g.ellipse(-R * .1, R * .08, R * .09, R * .15, 0, 0, W.TAU); g.fill();
    // beard
    const beard = [[-R * .2, -R * .14], [-R * .36, R * .45], [-R * .08, R * .98], [R * .42, R * 1.26], [R * .88, R * .98], [R * 1.05, R * .52], [R * .98, R * .3], [R * .66, R * .34], [R * .28, R * .22], [R * .06, -R * .04]];
    g.fillStyle = c.beard; W.paint.blob(g, beard); g.fill();
    g.save(); W.paint.blob(g, beard); g.clip();
    g.fillStyle = W.rgba(c.beardDark, .55); g.beginPath(); g.ellipse(-R * .25, R * .7, R * .55, R * .7, 0, 0, W.TAU); g.fill();
    g.lineCap = 'round';
    const r = W.rng(7);
    for (let i = 0; i < 16; i++) {
      const x0 = -R * .3 + r() * R * 1.3, y0 = R * .1 + r() * R * .9;
      g.strokeStyle = W.rgba(i % 2 ? c.beardLight : c.beardDark, .7); g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 1, y0 + R * .14, x0 - .5, y0 + R * .3); g.stroke();
    }
    g.restore();
    // mouth
    g.strokeStyle = W.shade(c.beardDark, -.4); g.fillStyle = W.shade(c.beardDark, -.45); g.lineWidth = 1.5; g.lineCap = 'round';
    if (ex === 'surprised') { g.beginPath(); g.ellipse(R * .78, R * .58, R * .1, R * .14, 0, 0, W.TAU); g.fill(); }
    else if (ex === 'smile' || ex === 'laugh') {
      g.beginPath(); g.moveTo(R * .56, R * .5); g.quadraticCurveTo(R * .78, R * .72, R * .98, R * .48); g.closePath(); g.fill();
      g.fillStyle = '#f4e6dc'; g.beginPath(); g.moveTo(R * .6, R * .52); g.quadraticCurveTo(R * .78, R * .58, R * .95, R * .5); g.closePath(); g.fill();
    } else if (ex === 'content') { g.beginPath(); g.moveTo(R * .64, R * .54); g.quadraticCurveTo(R * .8, R * .64, R * .95, R * .52); g.stroke(); }
    else { g.beginPath(); g.moveTo(R * .66, R * .56); g.quadraticCurveTo(R * .8, R * .6, R * .94, R * .55); g.stroke(); }
    // mustache
    g.fillStyle = c.beard;
    g.beginPath(); g.moveTo(R * .5, R * .44); g.quadraticCurveTo(R * .78, R * .22, R * 1.08, R * .4); g.quadraticCurveTo(R * .96, R * .52, R * .8, R * .45); g.quadraticCurveTo(R * .64, R * .52, R * .5, R * .44); g.fill();
    g.strokeStyle = W.rgba(c.beardLight, .8); g.lineWidth = 1;
    g.beginPath(); g.moveTo(R * .62, R * .38); g.quadraticCurveTo(R * .8, R * .3, R * .98, R * .38); g.stroke();
    // eyes + brows
    const eyeX = R * .5, eyeY = -R * .02;
    g.fillStyle = c.eye; g.strokeStyle = c.eye; g.lineWidth = 1.6;
    if (ex === 'content' || blink > .8) {
      g.beginPath(); g.moveTo(eyeX - R * .12, eyeY); g.quadraticCurveTo(eyeX, eyeY + R * .09, eyeX + R * .12, eyeY); g.stroke();
    } else if (ex === 'smile' || ex === 'laugh') {
      g.beginPath(); g.moveTo(eyeX - R * .12, eyeY + R * .03); g.quadraticCurveTo(eyeX, eyeY - R * .12, eyeX + R * .12, eyeY + R * .03); g.stroke();
    } else {
      const big = ex === 'surprised' ? 1.25 : 1;
      g.beginPath(); g.ellipse(eyeX, eyeY, R * .095 * big, R * .135 * big * (1 - blink * .9), 0, 0, W.TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(eyeX + R * .03, eyeY - R * .05, R * .035, 0, W.TAU); g.fill();
    }
    const by = ex === 'surprised' ? -R * .46 : ex === 'curious' ? -R * .4 : -R * .33;
    g.strokeStyle = c.beardDark; g.lineWidth = 2.4;
    g.beginPath();
    if (ex === 'curious') { g.moveTo(eyeX - R * .2, by + R * .02); g.quadraticCurveTo(eyeX, by - R * .1, eyeX + R * .2, by - R * .02); }
    else if (ex === 'content' || ex === 'smile') { g.moveTo(eyeX - R * .2, by + R * .04); g.quadraticCurveTo(eyeX, by - R * .04, eyeX + R * .2, by + R * .03); }
    else { g.moveTo(eyeX - R * .2, by); g.lineTo(eyeX + R * .18, by - R * .02); }
    g.stroke();
    // hair tufts under the beanie
    g.strokeStyle = c.beard; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-R * .5, -R * .36); g.quadraticCurveTo(-R * .62, -R * .12, -R * .48, R * .02); g.stroke();
    g.beginPath(); g.moveTo(-R * .72, -R * .3); g.quadraticCurveTo(-R * .86, -R * .1, -R * .76, R * .06); g.stroke();
    // beanie
    const bean = [[-R * 1.0, -R * .28], [-R * .98, -R * .9], [-R * .6, -R * 1.32], [R * .05, -R * 1.38], [R * .68, -R * 1.1], [R * .98, -R * .52], [R * .9, -R * .4]];
    g.fillStyle = c.beanie; W.paint.blob(g, bean); g.fill();
    g.save(); W.paint.blob(g, bean); g.clip();
    g.fillStyle = W.rgba(c.beanieLight, .6); g.beginPath(); g.ellipse(rim * R * .3, -R * 1.15, R * .5, R * .25, 0, 0, W.TAU); g.fill();
    g.strokeStyle = W.rgba(c.beanieDark, .7); g.lineWidth = 1.1;
    for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * R * .22, -R * .4); g.lineTo(i * R * .2, -R * 1.4); g.stroke(); }
    g.restore();
    // cuff
    g.strokeStyle = c.beanieDark; g.lineWidth = R * .36; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-R * .94, -R * .38); g.quadraticCurveTo(0, -R * .66, R * .92, -R * .5); g.stroke();
    g.strokeStyle = c.beanieLight; g.lineWidth = R * .26;
    g.beginPath(); g.moveTo(-R * .92, -R * .4); g.quadraticCurveTo(0, -R * .68, R * .9, -R * .52); g.stroke();
    g.strokeStyle = W.rgba(c.beanieDark, .55); g.lineWidth = 1;
    for (let i = -4; i <= 4; i++) { const x = i * R * .2; g.beginPath(); g.moveTo(x, -R * .66 + Math.abs(i) * .5); g.lineTo(x, -R * .44 + Math.abs(i) * .5); g.stroke(); }
    // rim on the head
    g.strokeStyle = W.rgba(opts.rimCol, .5); g.lineWidth = 1.4;
    g.beginPath();
    if (rim > 0) g.arc(0, -R * .2, R * 1.05, -1.2, .25); else g.arc(0, -R * .2, R * 1.05, Math.PI - .25, Math.PI + 1.2);
    g.stroke();
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  W.roundRect = roundRect;
})(WW);
