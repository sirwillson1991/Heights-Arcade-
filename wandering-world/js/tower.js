/* tower.js: the discovery inside the Old Tower. When Scout squeezes through the
   little opening, the camera follows him into an isometric room that unfolds
   out of the dark. Tap stones to guide him; he tugs ropes and chains. */
'use strict';
(function (W) {
  const T = W.tower = { active: false, t: 0, solved: false, bridge: 0, bridgeAnim: null, dog: null, busy: null, hintT: 0, shake: 0, wake: 0, pageFound: false, msg: null };

  const TW = 92, TH = 46, HH = 44;
  let ox = 0, oy = 0;

  const STATIC = [
    { i: 6, j: 4, h: 0, kind: 'entry' }, { i: 5, j: 4, h: 0 }, { i: 4, j: 4, h: 0 }, { i: 4, j: 5, h: 0, kind: 'rope' },
    { i: 3, j: 1, h: 0 }, { i: 3, j: 0, h: 0, kind: 'loose' }, { i: 2, j: 1, h: .5 }, { i: 1, j: 1, h: 1 },
    { i: 1, j: 0, h: 1 }, { i: 0, j: 1, h: 1, kind: 'chain' }, { i: 0, j: 0, h: 1 }
  ];
  const BRIDGE = [[[2, 3], [3, 3], [4, 3]], [[3, 2], [3, 3], [3, 4]]];

  function tiles() {
    const out = STATIC.slice();
    if (!T.bridgeAnim) for (const [i, j] of BRIDGE[T.bridge]) out.push({ i, j, h: 0, kind: 'bridge' });
    return out;
  }
  const key = (i, j) => i + ',' + j;
  function tileAt(i, j) { return tiles().find(t => t.i === i && t.j === j); }

  function proj(i, j, h) { return [ox + (i - j) * TW / 2, oy + (i + j) * TH / 2 - h * HH]; }

  function path(from, to) {
    const all = tiles(), map = {};
    for (const t of all) map[key(t.i, t.j)] = t;
    const q = [from], prev = {}; prev[key(from.i, from.j)] = null;
    while (q.length) {
      const c = q.shift();
      if (c.i === to.i && c.j === to.j) break;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = map[key(c.i + di, c.j + dj)];
        if (!n || key(n.i, n.j) in prev) continue;
        if (Math.abs(n.h - c.h) > .55) continue;
        prev[key(n.i, n.j)] = c; q.push(n);
      }
    }
    if (!(key(to.i, to.j) in prev)) return null;
    const out = []; let c = to;
    while (c) { out.unshift(c); c = prev[key(c.i, c.j)]; }
    return out;
  }

  T.enter = function (S) {
    T.active = true; T.t = 0; T.S = S; T.hintT = 0; T.msg = null;
    const e = STATIC[0];
    T.dog = { i: e.i, j: e.j, h: 0, fi: e.i, fj: e.j, path: [], u: 0, facing: -1, pose: W.DOG_POSES.stand(0), at: e };
    T.busy = null;
    if (!T.solved) S.hint('Tap a stone to guide Scout', 4);
  };

  T.layout = function (vw) { ox = vw / 2 - 40; oy = 132; };

  T.tap = function (sx, sy) {
    if (T.busy || T.t < 1.2) return;
    // interactive props first
    const rp = proj(4.5, 5.5, 1.1);
    if (Math.hypot(sx - rp[0], sy - rp[1]) < 40) return go(STATIC[3], 'rope');
    const cp = proj(.5, 1.5, 2.3);
    if (Math.hypot(sx - cp[0], sy - cp[1]) < 40) return go(STATIC[9], 'chain');
    // tiles, front to back
    const list = tiles().slice().sort((a, b) => (b.i + b.j) - (a.i + a.j) || b.h - a.h);
    for (const t of list) {
      const pts = [proj(t.i, t.j, t.h), proj(t.i + 1, t.j, t.h), proj(t.i + 1, t.j + 1, t.h), proj(t.i, t.j + 1, t.h)];
      if (inPoly(sx, sy, pts)) {
        const act = t.kind === 'rope' ? 'rope' : t.kind === 'chain' ? 'chain' : t.kind === 'loose' ? 'loose' : t.kind === 'entry' ? 'exit' : null;
        return go(t, act);
      }
    }
  };
  T._go = k => go(STATIC[{ rope: 3, chain: 9, loose: 5, entry: 0 }[k]], k === 'entry' ? 'exit' : k);
  function go(t, act) {
    const d = T.dog;
    const p = path(d.at, t);
    if (!p) { T.S.hint("Scout can't get there yet", 2.2); return; }
    d.path = p.slice(1); d.u = 0; d.then = act;
    if (!d.path.length) arrive();
  }
  function arrive() {
    const d = T.dog, act = d.then; d.then = null;
    if (act === 'rope') { T.busy = { kind: 'tug', t: 0, dur: 1.3, done: rotateBridge }; d.facing = 1; }
    else if (act === 'chain') { T.busy = { kind: 'tug', t: 0, dur: 1.5, done: wakeTower }; d.facing = -1; }
    else if (act === 'loose') {
      if (T.pageFound) { T.busy = { kind: 'sniff', t: 0, dur: 1.2 }; return; }
      T.busy = { kind: 'dig', t: 0, dur: 1.8, done: () => { T.pageFound = true; T.S.onPage(); } };
    }
    else if (act === 'exit') { T.S.leaveTower(); }
  }
  function rotateBridge() {
    T.bridgeAnim = { from: T.bridge, t: 0, dur: 1.4 };
    T.S.sfx('rumble'); T.shake = .5;
  }
  function wakeTower() {
    if (T.solved) { T.S.hint('The tower is already awake', 2); return; }
    T.solved = true; T.wake = 0.001; T.shake = 1.8; T.S.sfx('rumble'); T.S.sfx('chime');
    T.msg = { text: 'Somewhere outside, stone is moving...', t: 0 };
    setTimeout(() => { if (T.active) go(STATIC[0], 'exit'); }, 2600);
  }

  T.update = function (dt, t) {
    T.t += dt; T.hintT += dt;
    T.shake = Math.max(0, T.shake - dt);
    if (T.wake > 0) T.wake = Math.min(1, T.wake + dt * .6);
    if (T.msg) T.msg.t += dt;
    if (T.bridgeAnim) {
      T.bridgeAnim.t += dt;
      if (T.bridgeAnim.t >= T.bridgeAnim.dur) { T.bridge = 1 - T.bridgeAnim.from; T.bridgeAnim = null; T.S.sfx('thunk'); }
    }
    const d = T.dog;
    let pose;
    if (T.busy) {
      T.busy.t += dt;
      pose = T.busy.kind === 'tug' ? W.DOG_POSES.tug(t) : T.busy.kind === 'dig' ? W.DOG_POSES.dig(t) : W.DOG_POSES.sniff(t);
      if (T.busy.t >= T.busy.dur) { const fn = T.busy.done; T.busy = null; if (fn) fn(); }
    } else if (d.path.length) {
      const n = d.path[0];
      d.u += dt * 2.6;
      const sa = proj(d.at.i + .5, d.at.j + .5, 0), sb = proj(n.i + .5, n.j + .5, 0);
      if (Math.abs(sb[0] - sa[0]) > 1) d.facing = sb[0] > sa[0] ? 1 : -1;
      if (d.u >= 1) { d.at = n; d.path.shift(); d.u = 0; if (!d.path.length) arrive(); }
      d.phase = (d.phase || 0) + dt * 9;
      pose = W.DOG_POSES.trot(d.phase, 110);
    } else {
      pose = T.dog.idle > 5 ? W.DOG_POSES.sit(t) : W.DOG_POSES.stand(t);
      T.dog.idle = (T.dog.idle || 0) + dt;
    }
    if (d.path.length || T.busy) T.dog.idle = 0;
    W.blendDog(d.pose, pose, 12, dt);
  };

  function dogPos() {
    const d = T.dog;
    const a = d.at, n = d.path[0];
    let i = a.i + .5, j = a.j + .5, h = a.h;
    if (n) {
      const u = W.smooth(d.u);
      i = W.lerp(i, n.i + .5, u); j = W.lerp(j, n.j + .5, u); h = W.lerp(a.h, n.h, u) + (n.h !== a.h ? Math.sin(u * Math.PI) * .25 : 0);
    }
    return { i, j, h, depth: Math.max(a.i + a.j, n ? n.i + n.j : 0) };
  }

  /* ---------- drawing ---------- */
  T.draw = function (ctx, S, t) {
    const C = S.M.iso, vw = S.vw;
    T.layout(vw);
    ctx.save();
    if (T.shake > 0) ctx.translate((Math.random() - .5) * T.shake * 6, (Math.random() - .5) * T.shake * 4);
    // the void
    const bg = ctx.createRadialGradient(vw / 2, 260, 40, vw / 2, 300, vw * .75);
    bg.addColorStop(0, C.void); bg.addColorStop(1, C.voidDeep);
    ctx.fillStyle = bg; ctx.fillRect(-20, -20, vw + 40, 580);
    // drifting motes in the dark
    for (let k = 0; k < 40; k++) {
      const x = (k * 137.5 + t * (4 + k % 5)) % (vw + 40) - 20, y = (k * 71.3 + Math.sin(t * .3 + k) * 20) % 540;
      ctx.fillStyle = W.rgba(C.glow, .12 + (k % 4) * .04); ctx.fillRect(x, y, 1.6, 1.6);
    }
    const appear = (i, j) => { const k = W.clamp((T.t - .15 - (i + j) * .06) / .7, 0, 1); return W.easeOut(k); };

    drawWalls(ctx, C, t, appear);
    drawShaft(ctx, C, t);

    // gather blocks + the dog, then paint back to front
    const items = [];
    for (const tl of STATIC) items.push({ d: tl.i + tl.j, h: tl.h, draw: () => block(ctx, tl.i, tl.j, tl.h, C, appear(tl.i, tl.j), tl.kind, t) });
    items.push({ d: 6, h: 0, draw: () => drawBridge(ctx, C, appear(3, 3)) });
    const dp = dogPos();
    const onBridge = BRIDGE[T.bridge].some(([i, j]) => Math.floor(dp.i) === i && Math.floor(dp.j) === j) && !T.bridgeAnim;
    items.push({ d: (onBridge ? Math.max(dp.depth, 6) : dp.depth) + .6, h: 9, draw: () => drawIsoDog(ctx, S, dp, t) });
    items.sort((a, b) => a.d - b.d || a.h - b.h);
    for (const it of items) it.draw();

    drawRope(ctx, C, t); drawChain(ctx, C, t);
    // glowing hints
    if (!T.busy && !T.dog.path.length && T.t > 2) {
      let hp = null;
      if (T.bridge === 0 && !T.bridgeAnim && T.hintT > 4) hp = proj(4.62, 5.62, 1.1);
      else if (T.bridge === 1 && !T.solved && T.hintT > 3) hp = proj(.5, 1.5, 2.3);
      if (hp) { const a = .35 + .3 * Math.sin(t * 3); ctx.strokeStyle = W.rgba(C.glow, a); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hp[0], hp[1], 20 + Math.sin(t * 3) * 3, 0, W.TAU); ctx.stroke(); }
    }
    ctx.restore();
    // message
    if (T.msg) {
      const a = W.clamp(T.msg.t / .8, 0, 1) * W.clamp((4 - T.msg.t) / .8, 0, 1);
      ctx.fillStyle = W.rgba('#fff6e6', a); ctx.font = '600 26px Caveat, cursive'; ctx.textAlign = 'center';
      ctx.fillText(T.msg.text, vw / 2, 500);
    }
  };

  function block(ctx, i, j, h, C, e, kind, t) {
    if (e <= 0) return;
    const drop = (1 - e) * 260;
    ctx.save(); ctx.translate(0, drop); ctx.globalAlpha = e;
    const top = [proj(i, j, h), proj(i + 1, j, h), proj(i + 1, j + 1, h), proj(i, j + 1, h)];
    const deep = -3.2;
    const R = [proj(i + 1, j, h), proj(i + 1, j + 1, h), proj(i + 1, j + 1, deep), proj(i + 1, j, deep)];
    const L = [proj(i, j + 1, h), proj(i + 1, j + 1, h), proj(i + 1, j + 1, deep), proj(i, j + 1, deep)];
    const fade = (pts, col) => {
      const g = ctx.createLinearGradient(0, pts[0][1], 0, pts[2][1]);
      g.addColorStop(0, col); g.addColorStop(.55, W.mix(col, C.void, .6)); g.addColorStop(1, W.rgba(C.voidDeep, 0));
      ctx.fillStyle = g; W.paint.poly(ctx, pts); ctx.fill();
    };
    fade(R, C.right); fade(L, C.left);
    ctx.fillStyle = kind === 'loose' && !T.pageFound ? W.mix(C.top, C.left, .25) : C.top; W.paint.poly(ctx, top); ctx.fill();
    // soft edge highlight and a little moss
    ctx.strokeStyle = W.rgba(C.edge, .7); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(top[3][0], top[3][1]); ctx.lineTo(top[2][0], top[2][1]); ctx.lineTo(top[1][0], top[1][1]); ctx.stroke();
    if ((i * 7 + j * 3) % 4 === 0) { const c = proj(i + .3, j + .8, h); ctx.fillStyle = W.rgba(C.accent, .7); ctx.beginPath(); ctx.ellipse(c[0], c[1], 9, 3.5, 0, 0, W.TAU); ctx.fill(); }
    if (kind === 'entry') {
      const c = proj(i + .5, j + .5, h);
      W.paint.softEllipse(ctx, c[0], c[1], 60, 28, C.glow, .35);
    }
    if (kind === 'loose' && !T.pageFound) {
      const c = proj(i + .5, j + .5, h);
      ctx.strokeStyle = W.rgba(C.right, .9); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(c[0] - 14, c[1] - 2); ctx.lineTo(c[0] - 2, c[1] + 4); ctx.lineTo(c[0] + 10, c[1] - 3); ctx.stroke();
    }
    if (h > .4 && h < .6) { // step edge
      ctx.strokeStyle = W.rgba(C.right, .6); const a = proj(i, j + .5, h), b = proj(i + 1, j + .5, h); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBridge(ctx, C, e) {
    if (e <= 0) return;
    let th = T.bridge * Math.PI / 2;
    if (T.bridgeAnim) { const u = W.easeInOut(T.bridgeAnim.t / T.bridgeAnim.dur); th = (T.bridgeAnim.from + (T.bridgeAnim.from ? -u : u)) * Math.PI / 2; }
    ctx.save(); ctx.translate(0, (1 - e) * 260); ctx.globalAlpha = e;
    // pivot column
    const pc = proj(3.5, 3.5, 0);
    const col = ctx.createLinearGradient(0, pc[1], 0, pc[1] + 200);
    col.addColorStop(0, C.left); col.addColorStop(1, W.rgba(C.voidDeep, 0));
    ctx.fillStyle = col; ctx.fillRect(pc[0] - 16, pc[1], 32, 200);
    const cs = Math.cos(th), sn = Math.sin(th);
    const corner = (u, v, h) => proj(3.5 + u * cs - v * sn, 3.5 + u * sn + v * cs, h);
    const cs4 = [[-1.5, -.5], [1.5, -.5], [1.5, .5], [-1.5, .5]];
    const top = cs4.map(([u, v]) => corner(u, v, 0)), bot = cs4.map(([u, v]) => corner(u, v, -.4));
    for (let k = 0; k < 4; k++) {
      const a = cs4[k], b = cs4[(k + 1) % 4];
      const nu = (a[1] === b[1]) ? 0 : Math.sign(a[0]), nv = (a[0] === b[0]) ? 0 : Math.sign(a[1]);
      const ni = nu * cs - nv * sn, nj = nu * sn + nv * cs;
      if (ni + nj <= 0.01) continue;
      ctx.fillStyle = ni > nj ? C.right : C.left;
      W.paint.poly(ctx, [top[k], top[(k + 1) % 4], bot[(k + 1) % 4], bot[k]]); ctx.fill();
    }
    ctx.fillStyle = C.top; W.paint.poly(ctx, top); ctx.fill();
    ctx.strokeStyle = W.rgba(C.edge, .7); ctx.lineWidth = 1.2; W.paint.poly(ctx, top); ctx.stroke();
    // carved line down the middle
    ctx.strokeStyle = W.rgba(C.right, .5);
    const m1 = corner(-1.3, 0, 0), m2 = corner(1.3, 0, 0);
    ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]); ctx.stroke();
    ctx.restore();
  }

  function drawWalls(ctx, C, t, appear) {
    const e = appear(0, 0);
    if (e <= 0) return;
    ctx.save(); ctx.globalAlpha = e;
    const H = 5.2, B = -2.5;
    // back-right wall (plane j = 0)
    const wa = [proj(-.2, 0, B), proj(7, 0, B), proj(7, 0, H), proj(-.2, 0, H)];
    let g = ctx.createLinearGradient(0, wa[2][1], 0, wa[0][1]);
    g.addColorStop(0, C.wall); g.addColorStop(1, W.rgba(C.voidDeep, .2));
    ctx.fillStyle = g; W.paint.poly(ctx, wa); ctx.fill();
    // back-left wall (plane i = 0)
    const wb = [proj(0, -.2, B), proj(0, 6.5, B), proj(0, 6.5, H), proj(0, -.2, H)];
    g = ctx.createLinearGradient(0, wb[2][1], 0, wb[0][1]);
    g.addColorStop(0, C.wallDark); g.addColorStop(1, W.rgba(C.voidDeep, .2));
    ctx.fillStyle = g; W.paint.poly(ctx, wb); ctx.fill();
    // arched niches along the right wall
    for (let k = 0; k < 4; k++) {
      const i0 = 1.6 + k * 1.35;
      arch(ctx, p => proj(i0 + p[0], 0, p[1]), .8, 1.2, 3.0, W.shade(C.wall, -.25), t, k);
    }
    // a window in the left wall, sky beyond
    arch(ctx, p => proj(0, 2.1 + p[0], p[1]), .8, 2.4, 3.8, null, t, 9, C);
    // awakening lines of light
    if (T.wake > 0) {
      ctx.strokeStyle = W.rgba(C.glow, .85 * T.wake); ctx.lineWidth = 3; ctx.shadowColor = C.glow; ctx.shadowBlur = 10;
      const a = proj(0, 0, 3.4), b = proj(7 * T.wake, 0, 3.4);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const c1 = proj(0, 0, 3.4), c2 = proj(0, 6.5 * T.wake, 3.4);
      ctx.beginPath(); ctx.moveTo(c1[0], c1[1]); ctx.lineTo(c2[0], c2[1]); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // ivy hanging from the top
    ctx.strokeStyle = W.rgba(C.accent, .8); ctx.lineWidth = 1.6;
    for (let k = 0; k < 7; k++) {
      const p = k < 4 ? proj(.5 + k * 1.7, 0, H) : proj(0, .6 + (k - 4) * 1.9, H);
      const len = 50 + (k * 37) % 70;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      for (let s = 0; s < len; s += 6) ctx.lineTo(p[0] + Math.sin(s * .15 + k + t * .8) * 3, p[1] + s);
      ctx.stroke();
      ctx.fillStyle = W.rgba(C.accent, .9);
      for (let s = 8; s < len; s += 11) { ctx.beginPath(); ctx.ellipse(p[0] + Math.sin(s * .15 + k + t * .8) * 3 + 3, p[1] + s, 3.5, 2, .5, 0, W.TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  function arch(ctx, map, w, h0, h1, fill, t, k, C) {
    const pts = [];
    pts.push(map([0, h0]));
    pts.push(map([0, h1 - w * .5]));
    for (let a = Math.PI; a >= 0; a -= Math.PI / 10) pts.push(map([w / 2 + Math.cos(a) * w / 2, h1 - w * .5 + Math.sin(a) * w * .6]));
    pts.push(map([w, h0]));
    if (fill) { ctx.fillStyle = fill; W.paint.poly(ctx, pts); ctx.fill(); }
    else {
      const top = pts[6], bot = pts[0];
      const g = ctx.createLinearGradient(0, top[1], 0, bot[1]);
      g.addColorStop(0, C.glow); g.addColorStop(1, C.edge);
      ctx.fillStyle = g; W.paint.poly(ctx, pts); ctx.fill();
      // little silhouette of distant mountains through the window
      ctx.save(); W.paint.poly(ctx, pts); ctx.clip();
      ctx.fillStyle = W.rgba(C.wallDark, .6);
      const b0 = map([0, h0 + .3]), b1 = map([w, h0 + .3]);
      ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.lineTo(b0[0] + (b1[0] - b0[0]) * .3, b0[1] - 18); ctx.lineTo(b0[0] + (b1[0] - b0[0]) * .55, b0[1] - 8); ctx.lineTo(b0[0] + (b1[0] - b0[0]) * .8, b0[1] - 22); ctx.lineTo(b1[0], b1[1]); ctx.lineTo(b1[0], b1[1] + 30); ctx.lineTo(b0[0], b0[1] + 30); ctx.fill();
      ctx.restore();
    }
  }
  function drawShaft(ctx, C, t) {
    const a = proj(0, 2.2, 3.6), b = proj(0, 3.0, 3.6), c = proj(2.2, 3.4, 0), d = proj(1.2, 1.6, 1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(a[0], a[1], c[0], c[1]);
    g.addColorStop(0, W.rgba(C.glow, .22 + T.wake * .15)); g.addColorStop(1, W.rgba(C.glow, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill();
    for (let k = 0; k < 18; k++) {
      const u = ((k * .137 + t * .03) % 1), v = (k * .618) % 1;
      const x = W.lerp(W.lerp(a[0], b[0], v), W.lerp(d[0], c[0], v), u), y = W.lerp(W.lerp(a[1], b[1], v), W.lerp(d[1], c[1], v), u);
      ctx.fillStyle = W.rgba(C.glow, .5 * (1 - u)); ctx.fillRect(x, y + Math.sin(t + k) * 3, 1.8, 1.8);
    }
    ctx.restore();
  }
  function drawRope(ctx, C, t) {
    const tug = T.busy && T.busy.kind === 'tug' && T.dog.at.kind === 'rope' ? Math.sin(T.busy.t / T.busy.dur * Math.PI) : 0;
    const e = W.clamp((T.t - .6) / .6, 0, 1);
    ctx.save(); ctx.globalAlpha = e;
    // a little stone post with a wooden arm and a pulley
    const b = proj(4.22, 5.22, 0), top = proj(4.22, 5.22, 1.7);
    ctx.fillStyle = C.right; W.roundRect(ctx, b[0] - 6, top[1], 12, b[1] - top[1], 4); ctx.fill();
    ctx.fillStyle = C.top; W.roundRect(ctx, b[0] - 6, top[1], 6, b[1] - top[1], 3); ctx.fill();
    ctx.fillStyle = C.edge; W.roundRect(ctx, b[0] - 8, top[1] - 4, 16, 6, 3); ctx.fill();
    const arm = proj(4.62, 5.62, 1.7);
    ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(top[0], top[1] - 1); ctx.lineTo(arm[0], arm[1] - 1); ctx.stroke();
    ctx.strokeStyle = '#c9a676'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(arm[0], arm[1] + 3, 5, 0, W.TAU); ctx.stroke();
    const bot = proj(4.62, 5.62, .75 - tug * .35);
    ctx.strokeStyle = '#a5845a'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(arm[0] + 5, arm[1] + 3); ctx.quadraticCurveTo(bot[0] + 5 + Math.sin(t * 1.3) * 2, (arm[1] + bot[1]) / 2, bot[0] + 5, bot[1]); ctx.stroke();
    ctx.fillStyle = '#c9a676'; ctx.beginPath(); ctx.ellipse(bot[0] + 5, bot[1] + 4, 4.5, 6, 0, 0, W.TAU); ctx.fill();
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bot[0] + 1.5, bot[1] + 2); ctx.lineTo(bot[0] + 8.5, bot[1] + 4); ctx.stroke();
    ctx.restore();
  }
  function drawChain(ctx, C, t) {
    const tug = T.busy && T.busy.kind === 'tug' && T.dog.at.kind === 'chain' ? Math.sin(T.busy.t / T.busy.dur * Math.PI) : 0;
    const top = proj(.5, 1.5, 5.2), bot = proj(.5, 1.5, 2.1 - tug * .4);
    ctx.strokeStyle = W.mix('#8f8aa0', C.right, .3); ctx.lineWidth = 2.4;
    for (let y = top[1]; y < bot[1]; y += 7) { ctx.beginPath(); ctx.ellipse(bot[0] + Math.sin(t + y * .02) * 1.5, y, 2.4, 3.6, 0, 0, W.TAU); ctx.stroke(); }
    ctx.lineWidth = 3; ctx.strokeStyle = T.solved ? C.glow : '#c8b98a';
    ctx.beginPath(); ctx.arc(bot[0], bot[1] + 8, 7, 0, W.TAU); ctx.stroke();
  }
  function drawIsoDog(ctx, S, dp, t) {
    const p = proj(dp.i, dp.j, dp.h);
    const e = W.clamp(T.t / .6, 0, 1);
    ctx.save(); ctx.globalAlpha = e;
    W.paint.softEllipse(ctx, p[0], p[1] + 2, 26, 7, '#1a1426', .35);
    W.drawDog(ctx, p[0], p[1] + 2, T.dog.pose, { c: S.dogC, facing: T.dog.facing, rim: 1, rimCol: S.M.iso.glow, scale: .72, t });
    ctx.restore();
  }
  function inPoly(x, y, pts) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      if (((pts[i][1] > y) !== (pts[j][1] > y)) && (x < (pts[j][0] - pts[i][0]) * (y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0])) c = !c;
    }
    return c;
  }
})(WW);
