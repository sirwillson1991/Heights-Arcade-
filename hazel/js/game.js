/* game.js: Hazel's run. Input, physics, the valley's events, camera, drawing and HUD. */
'use strict';
(function (W) {
  const L = W.level, A = W.actors, AU = W.sfx, SC = W.scenery;
  const $ = id => document.getElementById(id);
  const cv = $('game'), ctx = cv.getContext('2d');
  const M = W.MOODS.autumn, MG = W.MOODS.golden;
  const CAM0 = 410;
  const TUNE = {
    RUN: 236, SCAMPER: 330, ACC: 2300, DEC: 2800, AIR: 1500, G: 1750, JUMP: 610, FLIP: 540, MAXFALL: 950,
    GLIDE: 150, CLIMB: 250, HW: 9, H: 18, SHOT: 980, SHOTG: 560
  };

  /* ---------- State ---------- */
  const S = W.S = {
    t: 0, scale: 1, paused: true, started: false, ended: false, ending: null, time: 0,
    vw: 0, vh: 0, unit: 1, dpr: 1,
    cam: { x: L.START.x + 120, y: 300, z: 1.45, lead: 0 },
    input: { dir: 0, mag: 0, up: false, down: false, jump: false, jumpPressed: false, kb: { l: 0, r: 0, u: 0, d: 0 } },
    aim: null,
    ammo: 0, got: new Set(), gold: new Set(), drops: [], shots: [],
    flags: { bunch: false, bridge: false, chase: 'none', hawk: 'off', wind: false },
    cp: 0, cpReached: new Set([0]), stats: { tumbles: 0, crows: 0, shots: 0, hits: 0 },
    hints: {}, region: null, msg: null
  };
  const sq = S.sq = {
    x: L.START.x, y: L.START.y, vx: 0, vy: 0, facing: 1, surf: null, coyote: 0, jumpBuf: 0, canFlip: true, flipT: 0, flipDir: 1,
    gliding: false, climb: null, climbCD: 0, sideHold: 0, scamperT: 0, boostT: 0, boostD: 1, squash: 1, hurtT: 0, inv: 0, idleT: 0,
    mode: 'idle', ph: 0, t: 0, jumpAt: -9, blink: 0, blinkT: 2, jumpCut: false, dropT: 0, ignore: null, ignoreT: 0, dead: 0, airT: 0, fallFrom: 0, look: 0
  };
  const mush = L.mushrooms, boosts = L.boosts.map(b => Object.assign({ cd: 0 }, b));
  const crows = L.crows.map((c, i) => ({ i, hx: c.x, hy: c.y, x: c.x, y: c.y, st: 'perch', t: Math.random() * 3, cd: 0, f: -1, carry: 0, flap: 0 }));
  const hawk = { st: 'off', x: 5300, y: -760, t: 0, hp: 3, ang: 0, f: -1, flap: 0, flash: 0, tx: 0, ty: 0, vx: 0, vy: 0, next: 3 };
  const dog = { x: L.CAMP.dog, y: L.groundY(L.CAMP.dog), st: 'sleep', t: 0, f: -1, ph: 0, vy: 0, air: 0, pose: W.DOG_POSES.sleep(0), barkT: 0, treedT: 0 };
  const man = { x: L.CAMP.seat, y: L.groundY(L.CAMP.seat), f: 1, pose: W.MAN_POSES.seat(0, 14), say: null, sayT: 0, blink: 0, blinkT: 2, mode: 'seat', saidHi: false };
  const targets = L.targets.map(t => Object.assign({ done: false, swing: 0 }, t));
  const snag = { ang: -Math.PI / 2, v: 0, falling: false };
  const fish = L.fish.map(f => ({ x: f.x, t: f.t, y: 520, ang: 0, bounced: 0 }));
  const butterflies = Array.from({ length: 7 }, (_, i) => ({ x: 700 + i * 160 + Math.random() * 80, y: 380 + Math.random() * 40, t: Math.random() * 10, c: ['#f2a6b6', '#ffe08a', '#b49ae0', '#fff4ea'][i % 4] }));

  /* ---------- Build visuals ---------- */
  let SCN = null, sky = null, skyG = null, clouds = null;
  function buildSky(Mo, wpx, hpx, unit) {
    const c = W.canvas(wpx, hpx), g = c.getContext('2d');
    g.scale(unit, unit);
    const vw = wpx / unit, vh = hpx / unit;
    const gr = g.createLinearGradient(0, 0, 0, vh * .8);
    Mo.sky.forEach((col, i) => gr.addColorStop(i / (Mo.sky.length - 1), col));
    g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
    const r = W.rng(5);
    W.paint.dabs(g, r, { n: 140, x0: -40, x1: vw + 40, y0: 0, y1: vh * .75, len: [60, 200], w: [8, 22], color: Mo.sky, alpha: .07, angle: 0, jitter: .08 });
    const Ls = Mo.sun;
    if (Ls) {
      const sx = Ls.x * vw, sy = Ls.y * vh;
      const glow = g.createRadialGradient(sx, sy, 0, sx, sy, 330);
      glow.addColorStop(0, W.rgba(Ls.glow, Ls.glowA)); glow.addColorStop(.35, W.rgba(Ls.glow, Ls.glowA * .35)); glow.addColorStop(1, W.rgba(Ls.glow, 0));
      g.fillStyle = glow; g.fillRect(0, 0, vw, vh);
      g.fillStyle = W.rgba(Ls.core, .35); g.beginPath(); g.arc(sx, sy, Ls.r * 1.35, 0, W.TAU); g.fill();
      g.fillStyle = Ls.core; g.beginPath(); g.arc(sx, sy, Ls.r, 0, W.TAU); g.fill();
    }
    return c;
  }
  function buildClouds(Mo, res) {
    const out = [];
    for (let k = 0; k < 5; k++) {
      const r = W.rng(900 + k), w = 220 + r() * 200, h = 70 + r() * 40;
      const c = W.canvas(w * res, h * res), g = c.getContext('2d'); g.scale(res, res);
      const puffs = [];
      for (let i = 0; i < 14; i++) { const u = r(); puffs.push([w * .12 + u * w * .76, h * .62 - Math.sin(u * Math.PI) * h * .3 * (.6 + r() * .6), 14 + r() * 24 * Math.sin(u * Math.PI + .2)]); }
      for (const [x, y, rr] of puffs) { g.fillStyle = W.rgba(Mo.cloud.dark, .9); g.beginPath(); g.arc(x, y + rr * .25, rr, 0, W.TAU); g.fill(); }
      for (const [x, y, rr] of puffs) { g.fillStyle = W.rgba(Mo.cloud.mid, .95); g.beginPath(); g.arc(x + rr * .1, y, rr * .9, 0, W.TAU); g.fill(); }
      for (const [x, y, rr] of puffs) { g.fillStyle = W.rgba(Mo.cloud.light, .9); g.beginPath(); g.arc(x + rr * .28, y - rr * .25, rr * .55, 0, W.TAU); g.fill(); }
      const fade = g.createLinearGradient(0, h * .55, 0, h); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, h * .55, w, h * .45);
      out.push({ c, w, h });
    }
    return out;
  }
  const cloudSea = (() => { const r = W.rng(77), a = []; for (let x = L.GORGE[0] - 120; x < L.GORGE[1] + 40; x += 120 + r() * 90) { a.push({ x, y: 360 + r() * 50, k: (r() * 5) | 0, s: .9 + r() * .6, a: .72 }); if (r() < .6) a.push({ x: x + 50, y: 430 + r() * 40, k: (r() * 5) | 0, s: 1.2 + r() * .5, a: .9 }); } return a; })();
  const birds = Array.from({ length: 7 }, (_, i) => ({ x: 5000 + i * 37 + (i % 2) * 12, y: -330 + (i % 3) * 14 + i * 4, v: 22, p: i }));
  const cloudSlots = (() => { const r = W.rng(31), a = []; for (let i = 0; i < 7; i++) a.push({ x: i * 420 + r() * 200, y: 30 + r() * 150, k: i % 5, s: .55 + r() * .6, v: 3 + r() * 5 }); return a; })();

  function resize() {
    const dpr = S.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = S.vw = window.innerWidth, h = S.vh = window.innerHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    S.unit = h / 540;
    const oldS = SCN;
    sky = buildSky(M, cv.width, cv.height, S.unit * dpr);
    skyG = buildSky(MG, cv.width, cv.height, S.unit * dpr);
    if (!oldS || Math.abs(oldS.unit - S.unit) > .15) {
      SCN = SC.build(M, S.unit, dpr, w / S.unit);
      SCN.unit = S.unit;
      clouds = buildClouds(M, Math.min(1.5, S.unit * dpr));
    }
    $('rotate').classList.toggle('show', h > w * 1.05 && !S.portraitOK);
  }

  /* ---------- Saving ---------- */
  const KEY = 'wwsq:';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(KEY + k); } catch (e) { /* */ } }
  };
  function save() {
    store.set('run', {
      cp: S.cp, ammo: S.ammo, got: [...S.got], gold: [...S.gold], flags: S.flags, time: S.time, reached: [...S.cpReached],
      crows: crows.map(c => c.st === 'gone'), targets: targets.map(t => t.done), stats: S.stats, hints: S.hints
    });
  }
  function load(d) {
    S.cp = d.cp; S.ammo = d.ammo; S.got = new Set(d.got); S.gold = new Set(d.gold); S.time = d.time || 0; S.cpReached = new Set(d.reached || [0]);
    Object.assign(S.flags, d.flags); S.stats = Object.assign(S.stats, d.stats || {}); S.hints = d.hints || {};
    (d.crows || []).forEach((g, i) => { if (g && crows[i]) crows[i].st = 'gone'; });
    (d.targets || []).forEach((v, i) => { if (targets[i]) targets[i].done = v; });
    if (S.flags.bridge) { L.bridge.off = false; snag.ang = -Math.PI; }
    if (S.flags.chase !== 'none') { S.flags.chase = 'done'; dog.st = 'calm'; dog.x = L.CAMP.dog; }
    if (S.flags.hawk !== 'off' && S.flags.hawk !== 'done') S.flags.hawk = 'off';
    if (S.flags.hawk === 'done') { hawk.st = 'done'; windOn(true); }
    const cp = L.checkpoints[S.cp];
    sq.x = cp.x; sq.y = cp.y; sq.surf = null;
    S.cam.x = sq.x + 60; S.cam.y = sq.y - 50;
  }

  /* ---------- HUD helpers ---------- */
  let hintTimer = 0, toastTimer = 0, titleTimer = 0;
  function hint(id, txt, dur) {
    if (S.hints[id]) return; S.hints[id] = 1;
    if (titleTimer > 0 || $('title-card').classList.contains('on')) { S.pendingHint = [txt, dur]; return; }
    const el = $('hint'); el.textContent = txt; el.classList.add('on'); hintTimer = dur || 5;
  }
  function toast(txt, dur) { const el = $('toast'); el.textContent = txt; el.classList.add('on'); toastTimer = dur || 2.4; }
  function title(r) {
    const h = $('hint');
    if (h.classList.contains('on') && hintTimer > .8) { S.pendingHint = [h.textContent, hintTimer]; h.classList.remove('on'); hintTimer = 0; }
    const el = $('title-card'); el.querySelector('.t').textContent = r.title; el.querySelector('.s').textContent = r.sub;
    el.classList.add('on'); titleTimer = 3.2;
  }
  function hud() {
    $('ammo').textContent = S.ammo;
    $('slingCount').textContent = S.ammo;
    const gs = $('gold').children;
    for (let i = 0; i < gs.length; i++) gs[i].classList.toggle('on', S.gold.has(i));
    $('sling').classList.toggle('empty', S.ammo <= 0);
  }
  function say(who, txt, dur) { who.say = txt; who.sayT = dur || 2.6; }
  const touchUI = () => S.touch;

  /* ---------- Input ---------- */
  const pads = new Map();
  function padDir() {
    const I = S.input;
    let dir = 0, mag = 0, up = false, down = false;
    for (const p of pads.values()) {
      if (p.kind !== 'move') continue;
      const dx = p.x - p.ox, dy = p.y - p.oy;
      if (Math.abs(dx) > 10) { dir = Math.sign(dx); mag = W.clamp((Math.abs(dx) - 8) / 34, .4, 1); }
      if (dy < -26 && Math.abs(dy) > Math.abs(dx) * .5) up = true;
      if (dy > 28 && Math.abs(dy) > Math.abs(dx) * .7) down = true;
    }
    const kb = I.kb;
    if (kb.l || kb.r) { dir = (kb.r ? 1 : 0) - (kb.l ? 1 : 0); mag = 1; }
    I.dir = dir; I.mag = dir ? mag : 0; I.up = up || !!kb.u; I.down = down || !!kb.d;
    I.jump = [...pads.values()].some(p => p.kind === 'jump') || !!kb.j;
  }
  function pressJump() { S.input.jumpPressed = true; sq.jumpBuf = .14; }
  function showPad(p) {
    const el = $('pad');
    if (!p) { el.classList.remove('on'); return; }
    el.classList.add('on');
    el.style.transform = `translate(${p.ox}px, ${p.oy}px)`;
    const dx = W.clamp(p.x - p.ox, -40, 40), dy = W.clamp(p.y - p.oy, -40, 40);
    $('padKnob').style.transform = `translate(${dx}px, ${dy}px)`;
  }
  function onDown(e) {
    if (S.paused || S.ending) return;
    AU.start();
    S.touch = e.pointerType !== 'mouse';
    const x = e.clientX, y = e.clientY;
    if (e.pointerType === 'mouse') {
      // desktop: click and drag to aim from the squirrel toward the cursor
      startAim(e.pointerId, x, y, true);
      return;
    }
    if (x < S.vw * .45) { const p = { kind: 'move', ox: x, oy: y, x, y }; pads.set(e.pointerId, p); showPad(p); }
    else { pads.set(e.pointerId, { kind: 'jump', x, y }); pressJump(); }
    padDir();
    e.preventDefault();
  }
  function onMove(e) {
    const p = pads.get(e.pointerId);
    if (S.aim && S.aim.id === e.pointerId) { moveAim(e.clientX, e.clientY); return; }
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (p.kind === 'move') {
      // the pad follows a thumb that wanders too far
      const dx = p.x - p.ox, dy = p.y - p.oy, d = Math.hypot(dx, dy);
      if (d > 64) { p.ox += dx / d * (d - 64); p.oy += dy / d * (d - 64); }
      showPad(p);
    }
    padDir();
  }
  function onUp(e) {
    if (S.aim && S.aim.id === e.pointerId) { endAim(); return; }
    const p = pads.get(e.pointerId);
    if (p && p.kind === 'move') showPad(null);
    pads.delete(e.pointerId); padDir();
  }
  cv.addEventListener('pointerdown', onDown, { passive: false });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);

  // slingshot button: drag back to aim, tap to auto-aim
  const sling = $('sling');
  sling.addEventListener('pointerdown', e => {
    if (S.paused || S.ending) return;
    AU.start(); S.touch = e.pointerType !== 'mouse';
    e.preventDefault(); e.stopPropagation();
    try { sling.setPointerCapture(e.pointerId); } catch (er) { /* */ }
    startAim(e.pointerId, e.clientX, e.clientY, false);
  });
  sling.addEventListener('pointermove', e => { if (S.aim && S.aim.id === e.pointerId) moveAim(e.clientX, e.clientY); });
  sling.addEventListener('pointerup', e => { if (S.aim && S.aim.id === e.pointerId) endAim(); });

  function sqScreen() { const K = S.unit * S.cam.z; return [(sq.x - S.cam.x) * K + S.vw / 2, (sq.y - 12 - S.cam.y) * K + S.vh / 2]; }
  function startAim(id, x, y, mouse) {
    S.aim = { id, ox: x, oy: y, x, y, mouse, on: mouse, ang: sq.facing > 0 ? -.35 : Math.PI + .35, pow: .8, t: 0 };
    if (mouse) moveAim(x, y);
  }
  function moveAim(x, y) {
    const a = S.aim; a.x = x; a.y = y;
    if (a.mouse) {
      const [sx, sy] = sqScreen();
      const dx = x - sx, dy = y - sy;
      a.ang = Math.atan2(dy, dx); a.pow = W.clamp(Math.hypot(dx, dy) / (S.unit * 260), .45, 1); a.on = true;
    } else {
      const dx = a.ox - x, dy = a.oy - y, d = Math.hypot(dx, dy);
      if (d > 14) { a.on = true; a.ang = Math.atan2(dy, dx); a.pow = W.clamp(d / 90, .45, 1); }
    }
    if (a.on) sq.facing = Math.cos(a.ang) >= 0 ? 1 : -1;
  }
  function endAim() {
    const a = S.aim; S.aim = null;
    if (!a) return;
    if (a.on) fire(a.ang, a.pow); else quickShot();
  }

  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'j', KeyK: 'j', KeyZ: 'j' };
  window.addEventListener('keydown', e => {
    if (e.repeat) { if (KEYS[e.code]) e.preventDefault(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') { if (S.started && !S.ending) togglePause(); return; }
    if (S.paused) { if (e.code === 'Enter' && $('intro').classList.contains('show')) $('btnBegin').click(); return; }
    AU.start(); S.touch = false;
    const k = KEYS[e.code];
    if (k) { S.input.kb[k] = 1; if (k === 'j' || (k === 'u' && !sq.climb && !onClimbable())) { if (k === 'j') pressJump(); } padDir(); e.preventDefault(); }
    if (e.code === 'KeyF' || e.code === 'KeyJ' || e.code === 'KeyX') { quickShot(); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) { S.input.kb[k] = 0; padDir(); } });
  window.addEventListener('blur', () => { for (const k in S.input.kb) S.input.kb[k] = 0; pads.clear(); padDir(); showPad(null); });

  /* ---------- Slingshot ---------- */
  function shotOrigin() { return [sq.x + sq.facing * 6, sq.y - 20]; }
  function fire(ang, pow) {
    if (S.ammo <= 0) { AU.play('empty'); toast('Out of acorns! Grab some more.'); return; }
    S.ammo--; S.stats.shots++; hud();
    const [x, y] = shotOrigin(), v = TUNE.SHOT * (.55 + pow * .45);
    S.shots.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: 0, rot: 0 });
    sq.facing = Math.cos(ang) >= 0 ? 1 : -1;
    sq.aimShow = .35; sq.aimAng = ang;
    AU.play('shoot');
  }
  function liveTargets() {
    const out = [];
    for (const t of targets) if (!t.done || t.kind === 'bigbell') out.push({ x: t.x, y: t.y + (t.kind === 'bunch' ? 6 : 0), pri: t.done ? 0 : 2 });
    for (const c of crows) if (c.st !== 'gone') out.push({ x: c.x, y: c.y, pri: 3, vx: 0 });
    if (['circle', 'tell', 'dive', 'rise', 'enter'].includes(hawk.st)) out.push({ x: hawk.x, y: hawk.y, pri: 5, vx: hawk.vx, vy: hawk.vy });
    return out;
  }
  /* aim at the most useful thing in front of her, solving the arc */
  function quickShot() {
    const [ox, oy] = shotOrigin();
    let best = null, bs = -1e9;
    for (const t of liveTargets()) {
      const dx = t.x - ox, dy = t.y - oy, d = Math.hypot(dx, dy);
      if (d > 620 || d < 8) continue;
      const front = Math.sign(dx) === sq.facing || Math.abs(dx) < 30;
      const sc = t.pri * 100 - d * .4 + (front ? 200 : 0);
      if (sc > bs) { bs = sc; best = t; }
    }
    let ang = sq.facing > 0 ? -.18 : Math.PI + .18;
    if (best) {
      const v = TUNE.SHOT, g = TUNE.SHOTG;
      let tx = best.x, ty = best.y;
      if (best.vx) { const tt = Math.hypot(tx - ox, ty - oy) / v; tx += best.vx * tt; ty += (best.vy || 0) * tt; }
      const dx = tx - ox, dy = -(ty - oy);
      const disc = v ** 4 - g * (g * dx * dx + 2 * dy * v * v);
      if (disc >= 0) { const a = Math.atan2(v * v - Math.sqrt(disc), g * Math.abs(dx)); ang = dx >= 0 ? -a : Math.PI + a; }
      else ang = Math.atan2(ty - oy, tx - ox);
    }
    fire(ang, 1);
  }

  /* ---------- Physics helpers ---------- */
  const HW = TUNE.HW, H = TUNE.H;
  function isSolid(s) { return !!s && s !== 'g' && s.y1 !== undefined; }
  function surfHas(s, x) {
    if (s === 'g') return L.groundY(x) < 1300;
    if (s.off) return false;
    if (isSolid(s)) return x > s.x0 - HW * .6 && x < s.x1 + HW * .6;
    return x > s.x0 - 3 && x < s.x1 + 3;
  }
  function topOf(s) { return isSolid(s) ? s.y0 : s.y; }
  function onClimbable() { return !!findClimb(); }
  function findClimb() {
    for (const c of L.climbs) if (Math.abs(sq.x - c.x) < c.w / 2 + 5 && sq.y > c.y0 + 8 && sq.y - 6 < c.y1) return c;
    return null;
  }
  function land(s, y) {
    const hard = sq.vy;
    sq.surf = s; sq.y = y; sq.vy = 0; sq.canFlip = true; sq.flipT = 0; sq.gliding = false; sq.jumpCut = false;
    if (hard > 380) { sq.squash = .72; A.emit('dust', sq.x, sq.y, 6, { ang: -Math.PI / 2, spread: 2.6, speed: 60, g: -20, life: .5, size: 3 }); AU.play('land'); }
    else if (hard > 150) sq.squash = .86;
    sq.airT = 0;
  }

  function stepSquirrel(dt) {
    const I = S.input, T = TUNE;
    sq.t += dt; sq.climbCD -= dt; sq.coyote -= dt; sq.jumpBuf -= dt; sq.boostT -= dt; sq.hurtT -= dt; sq.inv -= dt; sq.ignoreT -= dt;
    sq.squash = W.approach(sq.squash, 1, 12, dt);
    if (sq.flipT > 0) sq.flipT -= dt;
    if (sq.dead > 0) { sq.dead -= dt; if (sq.dead <= 0) respawn(); return; }
    const dir = S.ending ? S.ending.dir : I.dir, mag = S.ending ? S.ending.mag : I.mag;

    // ---- climbing ----
    if (sq.climb) {
      const c = sq.climb;
      sq.x = W.approach(sq.x, c.x, 20, dt);
      sq.vx = 0;
      if (dir) { sq.sideHold += dt; if (sq.sideHold > .16) { leaveClimb(dir, 230, -250); return; } } else sq.sideHold = 0;
      if (sq.jumpBuf > 0) { sq.jumpBuf = 0; leaveClimb(dir || sq.facing, 290, -T.JUMP * .86); AU.play('jump'); return; }
      const sp = I.down ? 320 : I.up ? T.CLIMB * 1.25 : T.CLIMB;
      sq.vy = I.down ? sp : -sp;
      sq.y += sq.vy * dt;
      sq.ph += dt * (I.down ? 10 : 16);
      if (sq.y < c.y0 + 2) { sq.climb = null; sq.climbCD = .35; sq.vy = -390; sq.vx = sq.facing * 50; sq.surf = null; sq.canFlip = true; return; }
      if (sq.y >= c.y1) { sq.y = c.y1; sq.climb = null; sq.climbCD = .3; sq.surf = null; sq.vy = 0; return; }
      return;
    }

    // ---- horizontal ----
    const grounded = !!sq.surf;
    if (dir && grounded) { sq.scamperT += dt; } else if (grounded) sq.scamperT = 0;
    if (dir && dir !== Math.sign(sq.vx) && Math.abs(sq.vx) > 40) sq.scamperT = 0;
    let maxV = T.RUN + (T.SCAMPER - T.RUN) * W.smooth(sq.scamperT / .55);
    maxV *= mag || 1;
    if (!grounded) maxV = Math.max(T.RUN * (mag || 1), Math.min(Math.abs(sq.vx), T.SCAMPER + 40));
    if (sq.gliding) maxV = Math.min(Math.max(maxV, 250), inWind() ? 300 : 260);
    if (sq.boostT > 0) { maxV = 560; if (dir !== -sq.boostD) sq.vx = W.approach(sq.vx, sq.boostD * 560, 10, dt); }
    if (dir) {
      if (sq.hurtT <= 0 || !grounded) sq.facing = dir;
      const acc = grounded ? T.ACC : T.AIR;
      const target = dir * maxV;
      if (Math.abs(sq.vx - target) < acc * dt) sq.vx = target;
      else sq.vx += Math.sign(target - sq.vx) * acc * dt * (Math.sign(sq.vx) !== dir ? 1.6 : 1);
    } else if (sq.boostT <= 0) {
      const dec = grounded ? T.DEC : 500;
      if (Math.abs(sq.vx) < dec * dt) sq.vx = 0; else sq.vx -= Math.sign(sq.vx) * dec * dt;
    }

    // ---- jumping ----
    if (sq.jumpBuf > 0) {
      if (grounded || sq.coyote > 0) {
        sq.jumpBuf = 0; sq.vy = -T.JUMP; sq.jumpAt = sq.t; sq.surf = null; sq.coyote = 0; sq.jumpCut = true; sq.squash = 1.25;
        A.emit('dust', sq.x, sq.y, 5, { ang: -Math.PI / 2, spread: 2.4, speed: 50, g: -10, life: .4, size: 2.6 });
        AU.play('jump');
      } else if (sq.canFlip) {
        sq.jumpBuf = 0; sq.canFlip = false; sq.jumpAt = sq.t; sq.vy = -T.FLIP; sq.flipT = .44; sq.flipDir = sq.facing; sq.jumpCut = true; sq.gliding = false;
        A.emit('ring', sq.x, sq.y - 8, 1, { speed: 0, g: 0, life: .35, size: 6 });
        AU.play('flip');
      }
    }
    if (sq.jumpCut && !I.jump && sq.vy < -220) { sq.vy *= .55; sq.jumpCut = false; }
    if (sq.vy >= 0) sq.jumpCut = false;

    // drop through a branch
    if (sq.surf && sq.surf !== 'g' && !isSolid(sq.surf) && I.down) { sq.dropT += dt; if (sq.dropT > .12) { sq.ignore = sq.surf; sq.ignoreT = .3; sq.surf = null; sq.vy = 60; sq.dropT = 0; } } else sq.dropT = 0;

    // latch onto trunks and ivy
    if (sq.climbCD <= 0) {
      const c = findClimb();
      if (c && ((I.up && !I.down) || (!grounded && !I.down && sq.t - sq.jumpAt < .8 && sq.vy > -360 && sq.flipT <= .1))) {
        sq.climb = c; sq.surf = null; sq.gliding = false; sq.canFlip = true; sq.vy = 0; sq.vx = 0; sq.sideHold = 0;
        if (!S.hints.climbed) { S.hints.climbed = 1; }
        AU.play('step');
        return;
      }
    }

    // ---- integrate with substeps ----
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(sq.vx), Math.abs(sq.vy)) * dt / 5));
    const h = dt / steps;
    for (let k = 0; k < steps; k++) {
      // horizontal move
      const nx = sq.x + sq.vx * h;
      let blocked = false;
      for (const s of L.solids) {
        if (s.off) continue;
        if (nx + HW > s.x0 && nx - HW < s.x1 && sq.y > s.y0 + 1 && sq.y - H < s.y1) {
          // small lip: hop onto it
          if (sq.y - s.y0 < 12 && sq.surf) { sq.y = s.y0; sq.surf = s; continue; }
          blocked = true; break;
        }
      }
      const gyN = L.groundY(nx);
      if (gyN < sq.y - 16) blocked = true;
      if (!blocked) sq.x = nx; else { sq.vx = 0; sq.scamperT = 0; }

      if (sq.surf) {
        if (!surfHas(sq.surf, sq.x)) { sq.surf = null; sq.coyote = .1; sq.fallFrom = sq.y; }
        else if (sq.surf === 'g') {
          const gy = L.groundY(sq.x);
          if (gy - sq.y > 18) { sq.surf = null; sq.coyote = .1; sq.fallFrom = sq.y; } else sq.y = gy;
        } else sq.y = topOf(sq.surf);
        if (sq.surf === L.bridge && L.bridge.off) { sq.surf = null; }
        continue;
      }

      // vertical
      const inUp = updraftAt(sq.x, sq.y);
      let g = T.G;
      sq.gliding = !S.ending && I.jump && sq.vy > -40 && sq.flipT <= .12;
      if (sq.vy < 0 && sq.flipT > 0) g *= .85;
      if (sq.gliding && sq.vy > 0) g *= .35;
      sq.vy += g * h;
      if (inUp) {
        const strong = inUp.kind === 'wind';
        if (sq.gliding) sq.vy = W.approach(sq.vy, strong ? -340 : -240, strong ? 4 : 2.6, h);
        else sq.vy -= (strong ? 2500 : 2100) * h;
        sq.vy = Math.max(sq.vy, strong ? -430 : -330);
        if (Math.random() < .2) A.emit('line', sq.x + (Math.random() - .5) * 30, sq.y + 20, 1, { ang: -Math.PI / 2, spread: .2, speed: 200, g: 0, life: .4 });
      } else if (sq.gliding && sq.vy > T.GLIDE) sq.vy = W.approach(sq.vy, T.GLIDE, 16, h);
      sq.vy = Math.min(sq.vy, T.MAXFALL);
      const py = sq.y, ny = sq.y + sq.vy * h;
      if (sq.vy >= 0) {
        // mushrooms first (they sit on the floor)
        let bounced = false;
        for (const m of mush) {
          const top = m.y - 26;
          if (Math.abs(sq.x - m.x) < 22 && py <= top + 4 && ny >= top) {
            sq.y = top; sq.vy = -m.power; sq.jumpAt = sq.t; sq.canFlip = true; sq.flipT = 0; sq.jumpCut = false; m.sq = .001; bounced = true; sq.squash = .7;
            AU.play('boing'); A.emit('spark', m.x, top, 6, { ang: -Math.PI / 2, spread: 2, speed: 120, g: 200, life: .5, size: 3, col: '#ffd3c0' });
            if (!S.hints.boing) { S.hints.boing = 1; }
            break;
          }
        }
        if (bounced) continue;
        let best = null, by = 1e9;
        const gy = L.groundY(sq.x);
        if (ny >= gy && py <= gy + 20 && gy < 1300 && Math.abs(L.groundY(sq.x + 4) - L.groundY(sq.x - 4)) < 26) { best = 'g'; by = gy; }
        for (const p of L.plats) {
          if (p.off || p === sq.ignore && sq.ignoreT > 0) continue;
          if (sq.x > p.x0 - 3 && sq.x < p.x1 + 3 && py <= p.y + 1 && ny >= p.y && p.y < by) { best = p; by = p.y; }
        }
        for (const s of L.solids) {
          if (s.off) continue;
          if (sq.x > s.x0 - HW * .6 && sq.x < s.x1 + HW * .6 && py <= s.y0 + 1 && ny >= s.y0 && s.y0 < by) { best = s; by = s.y0; }
        }
        if (best) { land(best, by); continue; }
        sq.y = ny;
      } else {
        // ceilings
        let hit = false;
        for (const s of L.solids) {
          if (s.off) continue;
          if (sq.x + HW > s.x0 && sq.x - HW < s.x1 && py - H >= s.y1 - 1 && ny - H < s.y1) { sq.y = s.y1 + H; sq.vy = 30; hit = true; break; }
        }
        if (!hit) sq.y = ny;
      }
    }
    if (!sq.surf) sq.airT += dt;

    // during the hawk fight the tower top has invisible railings
    if (S.flags.hawk === 'on' && sq.y < -150 && sq.y > -400) { if (sq.x < 4574) { sq.x = 4574; sq.vx = Math.max(0, sq.vx); } if (sq.x > 4806) { sq.x = 4806; sq.vx = Math.min(0, sq.vx); } }
    // edges of the world
    if (sq.x < -260) { sq.x = -260; sq.vx = Math.max(0, sq.vx); }
    if (sq.x > 7300) { sq.x = 7300; sq.vx = Math.min(0, sq.vx); }
    // hazards
    const Wt = L.WATER;
    if (sq.x > Wt.x0 && sq.x < Wt.x1 && sq.y > Wt.y + 6 && !(sq.surf && sq.surf !== 'g')) splash();
    if (sq.y > 1000 || (sq.x > L.GORGE[0] && sq.x < L.GORGE[1] && sq.y > 560)) tumble();
  }
  function leaveClimb(dir, vx, vy) {
    sq.climb = null; sq.climbCD = .32; sq.jumpAt = sq.t - .3; sq.facing = dir; sq.vx = dir * vx; sq.vy = vy; sq.surf = null; sq.canFlip = true; sq.sideHold = 0; sq.jumpCut = vy < -400;
  }
  function inWind() { const u = updraftAt(sq.x, sq.y); return u && u.kind === 'wind'; }
  function updraftAt(x, y) { for (const u of L.updrafts) if (u.on && x > u.x0 && x < u.x1 && y > u.y0 && y < u.y1) return u; return null; }

  function splash() {
    if (sq.dead > 0) return;
    AU.play('splash');
    A.emit('splash', sq.x, L.WATER.y, 18, { ang: -Math.PI / 2, spread: 1.6, speed: 260, g: 900, life: .8, size: 2.6 });
    toast('Splash! Hazel does not love baths.');
    sq.dead = .8; S.stats.tumbles++;
  }
  function tumble() {
    if (sq.dead > 0) return;
    sq.dead = .5; S.stats.tumbles++;
    toast(sq.x > L.GORGE[0] ? 'Whoops! Into the treetops below.' : 'Whoops!');
    AU.play('hurt');
  }
  function respawn() {
    const cp = L.checkpoints[S.cp];
    sq.x = cp.x; sq.y = cp.y - 2; sq.vx = 0; sq.vy = 0; sq.surf = null; sq.climb = null; sq.inv = 1; sq.gliding = false;
    A.emit('spark', sq.x, sq.y - 10, 12, { speed: 90, g: 0, life: .6, size: 3 });
    AU.play('pop');
    $('iris').classList.add('flash'); setTimeout(() => $('iris').classList.remove('flash'), 300);
  }
  function loseAcorns(n, fromX, fromY) {
    const k = Math.min(n, S.ammo);
    S.ammo -= k; hud();
    for (let i = 0; i < k; i++) spawnDrop(fromX, fromY - 14, (Math.random() - .5) * 340, -260 - Math.random() * 200, .7);
    return k;
  }
  function spawnDrop(x, y, vx, vy, delay) { S.drops.push({ x, y, vx, vy, t: 0, wait: delay == null ? .3 : delay, rest: false, life: 9 }); }

  /* ---------- World events ---------- */
  function windOn(quiet) {
    S.flags.wind = true;
    for (const u of L.updrafts) if (u.kind === 'wind') u.on = true;
    if (!quiet) { hint('wind', 'The wind woke up! Leap off the tower and hold jump to glide.', 6); }
  }
  function hitTarget(t) {
    t.swing = 6;
    if (t.kind === 'bunch' && !t.done) {
      t.done = true; S.flags.bunch = true;
      for (let i = 0; i < 6; i++) spawnDrop(t.x + (Math.random() - .5) * 12, t.y + 6, (Math.random() - .5) * 220, -120 - Math.random() * 160, .4);
      AU.play('pop'); A.emit('leaf', t.x, t.y, 8, { speed: 80, g: 60, life: 1.6, size: 4, col: '#8aa052' });
      toast('Nice shot! Acorns for days.');
    } else if (t.kind === 'bell') {
      AU.play('bell');
      if (!t.done) { t.done = true; snag.falling = true; setTimeout(() => toast('The old snag is coming down!'), 300); }
    } else if (t.kind === 'bigbell') {
      AU.play('bigbell');
      if (S.flags.hawk === 'off') startHawk();
    }
  }
  function startHawk() {
    S.flags.hawk = 'on'; hawk.st = 'enter'; hawk.t = 0; hawk.x = 5250; hawk.y = -760; hawk.hp = 3;
    setTimeout(() => AU.play('screech'), 500);
    hint('hawk', 'A hawk! Hit it with three acorns. Dodge when it dives.', 6);
    S.checkFlash = 1;
  }

  /* ---------- Step: everything else ---------- */
  function stepWorld(dt) {
    const t = S.t, I = S.input;
    // acorns
    for (const a of L.acorns) {
      if (S.got.has(a.id)) continue;
      const dx = a.x - sq.x, dy = a.y - (sq.y - 9);
      if (dx * dx + dy * dy < 22 * 22) {
        S.got.add(a.id); S.ammo++;
        S.combo = (t - (S.lastPick || -9) < .7) ? (S.combo || 0) + 1 : 0; S.lastPick = t;
        AU.play('pickup', S.combo);
        if (S.combo >= 3 && S.combo % 2 === 1) A.text(a.x, a.y - 14, 'x' + (S.combo + 1) + '!', '#ffe7a0');
        A.emit('spark', a.x, a.y, 4, { speed: 70, g: 0, life: .35, size: 3 });
        hud();
      }
    }
    for (const gld of L.golden) {
      if (S.gold.has(gld.id)) continue;
      const dx = gld.x - sq.x, dy = gld.y - (sq.y - 9);
      if (dx * dx + dy * dy < 26 * 26) {
        S.gold.add(gld.id); AU.play('golden');
        A.emit('spark', gld.x, gld.y, 18, { speed: 160, g: 0, life: .8, size: 4, col: '#ffe48a' });
        A.emit('ring', gld.x, gld.y, 1, { speed: 0, g: 0, life: .6, size: 10, col: '#ffe48a' });
        toast('Golden acorn! ' + S.gold.size + ' of 5');
        hud(); save();
        const all = store.get('goldEver', []); if (!all.includes(gld.id)) { all.push(gld.id); store.set('goldEver', all); }
      }
    }
    // dropped acorns bounce, settle, and can be picked up again
    for (let i = S.drops.length - 1; i >= 0; i--) {
      const d = S.drops[i]; d.t += dt; d.life -= dt;
      if (d.life <= 0) { S.drops.splice(i, 1); continue; }
      if (!d.rest) {
        d.vy += 1300 * dt; const ny = d.y + d.vy * dt; d.x += d.vx * dt;
        let fl = L.groundY(d.x);
        for (const p of L.plats) if (!p.off && d.x > p.x0 && d.x < p.x1 && d.y <= p.y && ny >= p.y && p.y < fl) fl = p.y;
        for (const s of L.solids) if (!s.off && d.x > s.x0 && d.x < s.x1 && d.y <= s.y0 && ny >= s.y0 && s.y0 < fl) fl = s.y0;
        if (ny >= fl - 5) { d.y = fl - 5; d.vy *= -.35; d.vx *= .6; if (Math.abs(d.vy) < 60) { d.rest = true; d.vy = 0; } }
        else d.y = ny;
        if (d.x > L.WATER.x0 && d.x < L.WATER.x1 && d.y > L.WATER.y) { S.drops.splice(i, 1); continue; }
        if (d.y > 1300) { S.drops.splice(i, 1); continue; }
      }
      if (d.t > d.wait) {
        const dx = d.x - sq.x, dy = d.y - (sq.y - 9);
        if (dx * dx + dy * dy < 24 * 24) { S.drops.splice(i, 1); S.ammo++; AU.play('pickup', 2); A.emit('spark', d.x, d.y, 3, { speed: 60, g: 0, life: .3, size: 2.6 }); hud(); }
      }
    }
    // shots
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i]; s.t += dt; s.rot += dt * 18;
      s.vy += TUNE.SHOTG * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      let hit = false;
      for (const tg of targets) {
        if (tg.done && tg.kind !== 'bigbell') continue;
        if (Math.hypot(s.x - tg.x, s.y - tg.y) < tg.r + 6) { hitTarget(tg); hit = true; break; }
      }
      if (!hit) for (const c of crows) {
        if (c.st === 'gone') continue;
        if (Math.hypot(s.x - c.x, s.y - c.y) < 18) { shooCrow(c); hit = true; break; }
      }
      if (!hit && ['circle', 'tell', 'dive', 'rise', 'enter'].includes(hawk.st) && Math.hypot(s.x - hawk.x, s.y - hawk.y) < 34) { hitHawk(); hit = true; }
      if (!hit && dog.st !== 'sleep' && Math.hypot(s.x - dog.x, s.y - (dog.y - 16)) < 18 && !s.dogged) { s.dogged = true; AU.play('bark'); }
      if (!hit && Math.hypot(s.x - man.x, s.y - (man.y - 40)) < 20 && !s.manned && man.mode !== 'gone') { s.manned = true; say(man, ['Hey now!', 'Easy there, champ.', 'Ha! Good arm.'][(Math.random() * 3) | 0]); }
      if (hit) { S.stats.hits++; A.emit('spark', s.x, s.y, 8, { speed: 120, g: 0, life: .4, size: 3 }); AU.play('hit'); spawnDrop(s.x, s.y, -s.vx * .1, -120, .2); S.shots.splice(i, 1); continue; }
      // hit the ground or a rock: the acorn stays there to be picked up
      const gy = L.groundY(s.x);
      let solidHit = s.y > gy - 3;
      if (!solidHit) for (const so of L.solids) if (!so.off && s.x > so.x0 && s.x < so.x1 && s.y > so.y0 && s.y < so.y1) { solidHit = true; break; }
      if (solidHit || s.t > 3) {
        if (s.y < 1300 && !(s.x > L.WATER.x0 && s.x < L.WATER.x1)) spawnDrop(s.x, Math.min(s.y, gy) - 4, s.vx * .15, -Math.abs(s.vy) * .2, .2);
        A.emit('dust', s.x, Math.min(s.y, gy), 3, { speed: 40, g: -20, life: .3, size: 2 });
        S.shots.splice(i, 1);
      }
    }
    // walking into a mushroom cap bounces too
    if (sq.surf && !sq.climb) for (const m of mush) if (Math.abs(sq.x - m.x) < 15 && Math.abs(sq.y - m.y) < 8) {
      sq.surf = null; sq.y = m.y - 2; sq.vy = -m.power * .92; sq.jumpAt = sq.t; sq.canFlip = true; sq.jumpCut = false; m.sq = .001; sq.squash = .7;
      AU.play('boing'); A.emit('spark', m.x, m.y - 26, 6, { ang: -Math.PI / 2, spread: 2, speed: 120, g: 200, life: .5, size: 3, col: '#ffd3c0' });
    }
    // leaf piles burst when she scampers through
    for (const pl of L.piles) {
      if (pl.k < 1) pl.k = Math.min(1, pl.k + dt / 7);
      if (pl.k > .6 && Math.abs(sq.x - pl.x) < 22 && Math.abs(sq.y - pl.y) < 14 && (Math.abs(sq.vx) > 110 || sq.vy > 200)) {
        pl.k = 0; AU.play('rustle');
        for (const c of ['#d8682c', '#e8a338', '#b8442a', '#f2c25a']) A.emit('leaf', pl.x, pl.y - 6, 5, { ang: -Math.PI / 2 + Math.sign(sq.vx || 1) * .4, spread: 1.6, speed: 260, g: 260, life: 1.8, size: 4.2, col: c, jx: 30 });
      }
    }
    // mushrooms spring back
    for (const m of mush) if (m.sq > 0) { m.sq += dt * 3.2; if (m.sq >= 1) m.sq = 0; }
    // leaf boosts
    for (const b of boosts) {
      b.cd -= dt;
      if (b.cd <= 0 && Math.hypot(sq.x - b.x, sq.y - 9 - b.y) < 32) {
        b.cd = 1.4; sq.boostT = .55; sq.boostD = b.d; sq.vx = b.d * 560; sq.facing = b.d;
        if (!sq.surf && sq.vy > -120) sq.vy = -160;
        AU.play('whoosh'); A.emit('leaf', b.x, b.y, 10, { ang: 0, spread: 1, speed: 200 * b.d, g: 40, life: 1, size: 4, col: '#f6c650' });
      }
    }
    // fish leap on a loop; landing on one bounces you
    for (const f of fish) {
      const P = 3.2, u = ((t + f.t) % P) / 1.15;
      if (u <= 1) {
        const py = f.y; f.y = 500 - Math.sin(Math.PI * u) * 132; f.ang = -Math.PI / 2 + u * Math.PI; f.vis = true;
        if (py > L.WATER.y && f.y <= L.WATER.y) A.emit('splash', f.x, L.WATER.y, 6, { ang: -Math.PI / 2, spread: 1, speed: 120, g: 700, life: .5, size: 2 });
        if (sq.vy > -60 && !sq.surf && Math.hypot(sq.x - f.x, sq.y - f.y) < 22) {
          sq.vy = -790; sq.jumpAt = sq.t; sq.canFlip = true; sq.flipT = 0; sq.jumpCut = false; sq.squash = .75;
          AU.play('boing'); A.emit('splash', f.x, f.y, 8, { speed: 140, g: 600, life: .5, size: 2 });
          A.text(f.x, f.y - 20, 'blub!');
        }
      } else { f.vis = false; f.y = 520; }
    }
    // snag topples into a bridge
    if (snag.falling) {
      snag.v += 4.2 * dt; snag.ang -= snag.v * dt;
      if (snag.ang <= -Math.PI) {
        snag.ang = -Math.PI; snag.falling = false; L.bridge.off = false; S.flags.bridge = true;
        AU.play('snap'); S.shake = .5;
        A.emit('dust', 2050, 458, 20, { jx: 400, speed: 60, g: -30, life: .9, size: 5 });
        A.emit('splash', 2050, L.WATER.y, 20, { jx: 380, ang: -Math.PI / 2, spread: 1.2, speed: 220, g: 900, life: .7, size: 2.4 });
        toast('A bridge! Thank you, old snag.');
        save();
      }
    }
    for (const tg of targets) {
      tg.swing = W.approach(tg.swing, 0, 1.2, dt); tg.cool = (tg.cool || 0) - dt;
      // bump a bell by leaping into it
      if (tg.kind !== 'bunch' && tg.cool <= 0 && Math.hypot(sq.x - tg.x, sq.y - 10 - tg.y) < tg.r + 12) { tg.cool = 1.2; hitTarget(tg); }
    }

    stepCrows(dt); stepHawk(dt); stepDog(dt); stepMan(dt);

    // checkpoints
    for (const cp of L.checkpoints) {
      if (S.cpReached.has(cp.id) || cp.hidden) continue;
      if (Math.abs(sq.x - cp.x) < 24 && sq.surf) {
        S.cpReached.add(cp.id); S.cp = Math.max(S.cp, cp.id);
        AU.play('checkpoint'); A.emit('spark', cp.x + 10, cp.y - 30, 10, { speed: 90, g: 0, life: .6, size: 3 });
        save();
      }
    }
    // the hidden sunset checkpoint
    if (sq.x > 6200 && sq.surf === 'g' && !S.cpReached.has(6)) { S.cpReached.add(6); S.cp = 6; save(); }

    // regions
    const r = L.region(sq.x);
    if (r !== S.region) { const first = !S.seenRegions; S.region = r; if (!S.seenR) S.seenR = {}; if (!S.seenR[r.id]) { S.seenR[r.id] = 1; if (!first || r.id === 'home') title(r); } S.seenRegions = true; }

    // contextual tips
    if (S.started && !S.ending) {
      if (!S.hints.move) hint('move', S.touch === false ? 'Arrow keys or A / D to scamper.' : 'Hold the left side of the screen and slide to scamper.', 6);
      else if (sq.x > 330 && !S.hints.jump) hint('jump', S.touch === false ? 'Space to jump. Press again in the air to flip!' : 'Tap the right side to jump. Tap again in the air to flip!', 6);
      if (!sq.surf && sq.vy > 200 && sq.airT > .4 && !S.hints.glide && S.hints.jump) hint('glide', 'Hold jump while falling to glide on that big tail.', 6);
      if (sq.x > 640 && sq.x < 700 && !S.hints.climb) hint('climb', 'Jump onto a tree trunk to scurry up it.', 5);
      if (sq.x > 1180 && S.ammo > 0 && !S.flags.bunch && !S.hints.sling) hint('sling', S.touch === false ? 'Press F to shoot the acorn bunch, or click and drag to aim.' : 'Tap the slingshot to shoot. Drag back from it to aim.', 7);
      if (sq.x > 1720 && !S.flags.bridge && !S.hints.creek) hint('creek', 'Ring the little bell across the creek!', 5);
      if (sq.x > 3600 && sq.x < 3700 && !S.hints.smoke) hint('smoke', 'Glide into the campfire smoke to float up.', 5);
      if (sq.x > 4480 && sq.x < 4800 && sq.y > 300 && !S.hints.tower) hint('tower', 'Climb the ivy to the very top.', 5);
      if (S.flags.hawk === 'off' && sq.y < -150 && sq.x > 4550 && !S.hints.bell) hint('bell', 'Ring the big bell.', 5);
    }
    if (Math.abs(I.dir) > 0) S.hints.move = 1;

    // ending
    if (!S.ended && !S.ending && sq.x > L.SUNSET.x && sq.surf === 'g') startEnding();

    // sound mixing
    AU.glide = sq.gliding ? W.clamp(Math.hypot(sq.vx, sq.vy) / 400, .3, 1) : W.approach(AU.glide, 0, 4, dt);
    AU.creek = W.clamp(1 - Math.abs(sq.x - 2050) / 600, 0, 1);
    AU.fire = W.clamp(1 - Math.abs(sq.x - L.CAMP.fire) / 400, 0, 1);
    AU.height = W.clamp((300 - sq.y) / 700, 0, 1);
    const hot = (S.flags.chase === 'on' ? 1 : 0) + (['circle', 'tell', 'dive', 'rise', 'stun', 'enter'].includes(hawk.st) ? 1 : 0) + (sq.x > 4830 && sq.x < 6150 ? .45 : 0);
    AU.intensity = W.approach(AU.intensity, W.clamp(hot, 0, 1), 1.2, dt);
  }

  function shooCrow(c) {
    c.st = 'gone'; c.t = 0; S.stats.crows++;
    AU.play('caw');
    A.emit('feather', c.x, c.y, 10, { speed: 120, g: 80, life: 1.6, size: 3 });
    for (let i = 0; i < 3 + c.carry; i++) spawnDrop(c.x, c.y, (Math.random() - .5) * 200, -100 - Math.random() * 100, .3);
    c.carry = 0;
    A.text(c.x, c.y - 18, 'CAW!');
    save();
  }
  function stepCrows(dt) {
    for (const c of crows) {
      c.t += dt; c.cd -= dt; c.flap += dt * 18;
      if (c.st === 'gone') { c.x += 220 * dt * (c.f || 1); c.y -= 200 * dt; continue; }
      if (c.st === 'perch') {
        c.x = c.hx; c.y = c.hy + Math.sin(c.t * 2) * .6; c.f = sq.x < c.x ? -1 : 1;
        const d = Math.hypot(sq.x - c.x, sq.y - c.y);
        if (d < 240 && c.cd <= 0 && sq.dead <= 0 && sq.inv <= 0) {
          c.st = 'swoop'; c.t = 0; c.p0 = [c.x, c.y]; c.p1 = [sq.x + sq.vx * .3, sq.y - 10]; c.p2 = [c.p1[0] + (c.p1[0] - c.x) * .8, c.p1[1] - 110];
          AU.play('caw');
          if (!S.hints.crow) hint('crow', 'Crows steal acorns! Shoo them with your slingshot.', 5);
        }
      } else if (c.st === 'swoop') {
        const u = Math.min(1, c.t / 1.15), a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d2 = u * u;
        const px = c.x;
        c.x = a * c.p0[0] + b * (c.p1[0] * 2 - (c.p0[0] + c.p2[0]) / 2) + d2 * c.p2[0];
        c.y = a * c.p0[1] + b * (c.p1[1] * 2 - (c.p0[1] + c.p2[1]) / 2) + d2 * c.p2[1];
        c.f = c.x > px ? 1 : -1;
        if (!c.carry && sq.inv <= 0 && Math.hypot(sq.x - c.x, sq.y - 9 - c.y) < 20) {
          const k = Math.min(3, S.ammo);
          if (k > 0) { S.ammo -= k; c.carry = k; hud(); AU.play('steal'); A.text(sq.x, sq.y - 30, '-' + k); }
          sq.inv = .8; sq.hurtT = .3; sq.vy = Math.min(sq.vy, -180);
          A.emit('feather', c.x, c.y, 4, { speed: 80, g: 60, life: 1.2, size: 2.6 });
        }
        if (u >= 1) { c.st = 'back'; c.t = 0; c.b0 = [c.x, c.y]; }
      } else if (c.st === 'back') {
        const u = Math.min(1, c.t / 1.1), e = W.easeInOut(u);
        const px = c.x;
        c.x = W.lerp(c.b0[0], c.hx, e); c.y = W.lerp(c.b0[1], c.hy, e) - Math.sin(u * Math.PI) * 40;
        c.f = c.x > px ? 1 : -1;
        if (u >= 1) { c.st = 'perch'; c.cd = 2.4; }
      }
    }
  }

  function hitHawk() {
    hawk.hp--; hawk.flash = 1; hawk.st = 'stun'; hawk.t = 0; hawk.vx = 0; hawk.vy = -60;
    AU.play('screech');
    A.emit('feather', hawk.x, hawk.y, 12, { speed: 150, g: 60, life: 2, size: 4, col: '#7a5136' });
    A.text(hawk.x, hawk.y - 30, hawk.hp > 0 ? hawk.hp + ' more!' : 'Shoo!');
  }
  function stepHawk(dt) {
    const h = hawk; h.t += dt; h.flap += dt * (h.st === 'tell' ? 26 : 9); h.flash = W.approach(h.flash, 0, 6, dt);
    const C = { x: 4690, y: -440 };
    if (h.st === 'off' || h.st === 'done') return;
    const px = h.x;
    if (h.st === 'enter') {
      h.x = W.approach(h.x, C.x + 190, 1.4, dt); h.y = W.approach(h.y, C.y, 1.4, dt);
      if (h.t > 2) { h.st = 'circle'; h.t = 0; h.ang = 0; h.next = 2.2; }
    } else if (h.st === 'circle' || h.st === 'rise') {
      h.ang += dt * 1.25;
      const tx = C.x + Math.cos(h.ang) * 200, ty = C.y + Math.sin(h.ang) * 55;
      h.x = W.approach(h.x, tx, h.st === 'rise' ? 2.4 : 5, dt); h.y = W.approach(h.y, ty, h.st === 'rise' ? 2.4 : 5, dt);
      if (h.st === 'rise' && h.t > 1.3) { h.st = 'circle'; h.t = 0; }
      if (h.st === 'circle' && h.t > h.next && sq.y < 0 && sq.x > 4500 && sq.x < 4900 && sq.dead <= 0) { h.st = 'tell'; h.t = 0; AU.play('screech'); }
    } else if (h.st === 'tell') {
      h.y -= 20 * dt;
      if (h.t > .75) {
        h.st = 'dive'; h.t = 0;
        const dx = sq.x - h.x, dy = (sq.y - 10) - h.y, d = Math.hypot(dx, dy) || 1;
        h.vx = dx / d * 780; h.vy = dy / d * 780;
      }
    } else if (h.st === 'dive') {
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (sq.inv <= 0 && sq.dead <= 0 && Math.hypot(sq.x - h.x, sq.y - 10 - h.y) < 26) {
        const k = loseAcorns(3, sq.x, sq.y);
        sq.vx = Math.sign(sq.x - h.x || 1) * 150; sq.vy = -240; sq.surf = null; sq.climb = null; sq.inv = 1.4; sq.hurtT = .5;
        AU.play('hurt'); A.emit('feather', sq.x, sq.y - 10, 6, { speed: 100, g: 80, life: 1.2, size: 3, col: '#c4602d' });
        if (k) A.text(sq.x, sq.y - 30, '-' + k);
      }
      if (h.t > 1.1) { h.st = 'rise'; h.t = 0; h.next = 1.8 + Math.random() * 1.4; h.vx = 0; h.vy = 0; }
    } else if (h.st === 'stun') {
      h.y += h.vy * dt; h.vy += 80 * dt;
      if (h.t > .8) {
        if (h.hp <= 0) { h.st = 'leave'; h.t = 0; AU.play('screech'); }
        else { h.st = 'rise'; h.t = 0; h.next = 1.6 + Math.random(); }
      }
    } else if (h.st === 'leave') {
      h.x += 420 * dt; h.y -= 260 * dt;
      if (h.t > 3) { h.st = 'done'; S.flags.hawk = 'done'; windOn(); S.cp = 5; S.cpReached.add(5); save(); }
    }
    if (h.st !== 'tell') h.f = h.x > px ? 1 : h.x < px ? -1 : h.f;
    else h.f = sq.x > h.x ? 1 : -1;
    // keep the fight fed: a few acorns shake loose from the bell
    if (['circle', 'rise', 'tell', 'dive', 'stun'].includes(h.st) && S.ammo + S.drops.length < 3) {
      S.feedT = (S.feedT || 0) - dt;
      if (S.feedT <= 0) { S.feedT = 2.5; spawnDrop(L.TOWER.bell.x + (Math.random() - .5) * 20, L.TOWER.bell.y + 10, (Math.random() - .5) * 260, -120, .2); AU.play('pop'); }
    }
  }

  function stepDog(dt) {
    const D = dog; D.t += dt; D.barkT -= dt;
    const gy = x => L.groundY(x);
    let target = null, spd = 0;
    if (D.st === 'sleep') {
      D.pose = W.DOG_POSES.sleep(D.t);
      if (S.flags.chase === 'none' && sq.x > L.chase.x0 && sq.x < L.chase.x1 && sq.y > 380) {
        D.st = 'wake'; D.t = 0; S.flags.chase = 'on'; AU.play('bark');
        say(man, 'Scout! Leave it!', 2.4);
        hint('chase', 'Uh oh. Scout wants to play! Run, then climb a tree to lose him.', 5);
      }
    } else if (D.st === 'wake') {
      D.pose = W.DOG_POSES.alert(D.t); D.f = sq.x > D.x ? 1 : -1;
      if (D.t > .7) { D.st = 'chase'; D.t = 0; }
    } else if (D.st === 'chase') {
      target = sq.x; spd = W.lerp(200, 285, W.smooth(D.t / 1.2));
      const treed = sq.climb || sq.y < gy(sq.x) - 80;
      D.treedT = treed ? D.treedT + dt : 0;
      if (D.treedT > .35 || sq.x > L.chase.x1 + 40) { D.st = 'treed'; D.t = 0; }
      if (!treed && sq.inv <= 0 && sq.dead <= 0 && Math.abs(D.x - sq.x) < 20 && sq.y > gy(sq.x) - 26) {
        // a friendly pounce sends her tumbling forward
        const k = loseAcorns(2, sq.x, sq.y);
        sq.vx = (D.f || 1) * 420; sq.vy = -500; sq.surf = null; sq.inv = 1.1; sq.hurtT = .45; sq.canFlip = true;
        AU.play('bark'); A.text(sq.x, sq.y - 30, k ? 'boop! -' + k : 'boop!');
        D.st = 'happy'; D.t = 0;
      }
    } else if (D.st === 'happy') {
      D.pose = W.DOG_POSES.happy(D.t);
      if (D.t > 1) { D.st = 'chase'; D.t = .6; }
    } else if (D.st === 'treed') {
      target = W.clamp(sq.x, L.chase.x0 - 200, L.chase.x1 + 30); spd = 260;
      if (Math.abs(D.x - target) < 12) { D.pose = W.DOG_POSES.bark(D.t); if (D.barkT <= 0) { D.barkT = .55; AU.play('bark'); } target = null; }
      D.f = sq.x > D.x ? 1 : -1;
      if (D.t > 3.4) { D.st = 'return'; D.t = 0; say(man, 'Scout! Come on, bud.', 2.4); S.flags.chase = 'done'; save(); }
    } else if (D.st === 'return') {
      target = L.CAMP.dog; spd = 150;
      if (Math.abs(D.x - target) < 6) { D.st = 'calm'; D.t = 0; say(man, 'Good boy.', 2); }
    } else if (D.st === 'calm') {
      D.pose = W.DOG_POSES.sit(D.t); D.f = -1; D.x = W.approach(D.x, L.CAMP.dog, 3, dt);
    } else if (D.st === 'end') {
      D.pose = W.DOG_POSES.sit(D.t); D.f = 1;
    } else if (D.st === 'walkin') {
      target = D.tx; spd = 120;
      if (Math.abs(D.x - target) < 5) { D.st = 'end'; D.t = 0; }
    }
    if (target != null) {
      const dx = target - D.x;
      if (Math.abs(dx) > 4) {
        D.f = Math.sign(dx);
        let nx = D.x + D.f * Math.min(Math.abs(dx), spd * dt);
        // hop rocks
        for (const s of L.solids) if (nx + D.f * 18 > s.x0 && nx + D.f * 18 < s.x1 && s.y0 > 380 && D.air <= 0 && D.y >= gy(D.x) - 1) { D.vy = -420; D.air = .01; }
        D.x = nx; D.ph += dt * (spd > 200 ? 15 : 9);
        D.pose = D.air > 0 ? W.DOG_POSES.hop(D.vy) : spd > 200 ? W.DOG_POSES.run(D.ph) : W.DOG_POSES.trot(D.ph, 60);
      } else if (D.st === 'chase' || D.st === 'return' || D.st === 'walkin') D.pose = W.DOG_POSES.stand(D.t);
    }
    if (D.air > 0 || D.vy < 0) {
      D.vy += 1500 * dt; D.y += D.vy * dt; D.air += dt;
      let fl = gy(D.x); for (const s of L.solids) if (D.x > s.x0 && D.x < s.x1 && s.y0 < fl && s.y0 > 380) fl = s.y0;
      if (D.y >= fl && D.vy > 0) { D.y = fl; D.vy = 0; D.air = 0; }
    } else {
      let fl = gy(D.x); for (const s of L.solids) if (D.x > s.x0 - 4 && D.x < s.x1 + 4 && s.y0 > 380 && Math.abs(D.y - s.y0) < 4) fl = s.y0;
      D.y = fl;
    }
  }
  function stepMan(dt) {
    const m = man; m.sayT -= dt; if (m.sayT <= 0) m.say = null;
    m.blinkT -= dt; if (m.blinkT < 0) { m.blink = 1; if (m.blinkT < -.12) { m.blink = 0; m.blinkT = 2 + Math.random() * 3; } }
    const t = S.t;
    if (m.mode === 'seat') {
      m.pose = W.MAN_POSES.seat(t, 14); m.pose.mug = 1;
      if (!m.saidHi && Math.abs(sq.x - m.x) < 160 && sq.y > 380) { m.saidHi = true; say(m, 'Well hey there, little one.', 2.8); }
    } else if (m.mode === 'walkin') {
      m.ph = (m.ph || 0) + dt * 7.5;
      const dx = m.tx - m.x;
      if (Math.abs(dx) > 3) { m.x += Math.sign(dx) * 62 * dt; m.f = Math.sign(dx); m.pose = W.MAN_POSES.walk(m.ph, 62); }
      else { m.mode = 'wave'; m.t0 = t; say(m, 'There you are.', 3); }
      m.y = L.groundY(m.x);
    } else if (m.mode === 'wave') {
      m.pose = t - m.t0 < 2.4 ? W.MAN_POSES.wave(t) : W.MAN_POSES.idle(t);
    }
  }

  /* ---------- Ending ---------- */
  function startEnding() {
    S.ending = { t: 0, dir: 1, mag: .6, stage: 0 };
    S.endTime = S.time;
    for (const p of pads.keys()) pads.delete(p); showPad(null); S.aim = null;
    $('sling').classList.add('hide');
    man.mode = 'walkin'; man.x = 6170; man.tx = 6400; man.y = L.groundY(6170); man.f = 1;
    dog.st = 'walkin'; dog.x = 6200; dog.tx = 6440; dog.y = L.groundY(6200); dog.air = 0; dog.vy = 0;
  }
  function stepEnding(dt) {
    const E = S.ending; E.t += dt;
    if (E.stage === 0) {
      // scamper up the sunset oak and settle on the high branch
      if (Math.abs(sq.x - 6620) > 6 && !sq.climb && sq.y > 250) { E.dir = Math.sign(6620 - sq.x); E.mag = .7; }
      else { E.dir = 0; if (!sq.climb && sq.surf && sq.y > 250) { S.input.up = true; } }
      if (sq.y < 140 && sq.surf && sq.surf !== 'g') { E.stage = 1; E.t = 0; E.dir = 0; AU.play('win'); }
      if (E.t > 9) { E.stage = 1; E.t = 0; }
    } else if (E.stage === 1) {
      if (E.t > 4.2 && !E.card) { E.card = true; showEnd(); }
    }
  }
  function fmt(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; }
  function showEnd() {
    S.ended = true;
    const best = store.get('best', null), t = S.endTime;
    const isBest = best == null || t < best;
    if (isBest) store.set('best', t);
    const ever = store.get('goldEver', []);
    $('endTime').textContent = fmt(t) + (isBest ? '  (new best!)' : '  (best ' + fmt(best) + ')');
    $('endAcorns').textContent = S.got.size + ' of ' + L.acorns.length;
    $('endGold').textContent = S.gold.size + ' of 5' + (ever.length > S.gold.size ? '  (' + ever.length + ' ever)' : '');
    $('endCrows').textContent = S.stats.crows + ' of 3';
    const missing = L.golden.filter(g => !S.gold.has(g.id));
    $('endHint').textContent = missing.length ? 'A golden acorn is hiding ' + missing[0].hint + '.' : 'Every golden acorn found. Hazel is very impressed with you.';
    $('end').classList.add('show');
    store.del('run');
  }

  /* ---------- Camera ---------- */
  function stepCamera(dt) {
    const c = S.cam;
    let tz = 1.42;
    if (sq.x > 4440 && sq.x < 4880) tz = 1.12;
    if (['circle', 'tell', 'dive', 'rise', 'enter', 'stun'].includes(hawk.st) && sq.y < 0) tz = .98;
    if (sq.x >= 4880 && sq.x < 6200) tz = .98;
    if (sq.gliding) tz = Math.min(tz, 1.15);
    if (S.flags.chase === 'on') tz = Math.min(tz, 1.25);
    if (S.ending && S.ending.stage >= 1) tz = .82;
    if (S.ending && S.ending.stage === 0) tz = 1.1;
    c.z = W.approach(c.z, tz, 1.3, dt);
    const lead = Math.abs(sq.vx) > 60 ? Math.sign(sq.vx) * (90 + Math.abs(sq.vx) * .18) : c.lead * .98;
    c.lead = W.approach(c.lead, lead, 1.6, dt);
    let tx = sq.x + c.lead, ty = sq.y - 46;
    if (sq.climb) ty = sq.y - 90;
    if (sq.gliding) ty = sq.y - 20;
    if (['circle', 'tell', 'rise', 'enter', 'stun'].includes(hawk.st) && sq.y < 0) { tx = W.lerp(tx, 4690, .5); ty = W.lerp(ty, -330, .5); }
    if (S.ending && S.ending.stage >= 1) { tx = 6520; ty = 150; }
    const halfH = 270 / c.z;
    ty = Math.min(ty, 640 - halfH);
    if (S.flags.chase === 'on') tx = W.lerp(tx, (sq.x + dog.x) / 2, .35);
    c.x = W.approach(c.x, tx, 3.2, dt);
    c.y = W.approach(c.y, ty, Math.abs(ty - c.y) > 120 ? 4 : 2.6, dt);
  }

  /* ---------- Squirrel animation state ---------- */
  function animSquirrel(dt) {
    sq.blinkT -= dt; if (sq.blinkT < 0) { sq.blink = 1; if (sq.blinkT < -.12) { sq.blink = 0; sq.blinkT = 2 + Math.random() * 3; } }
    sq.aimShow = (sq.aimShow || 0) - dt;
    let mode = 'idle';
    const spd = Math.abs(sq.vx);
    if (sq.dead > 0 || sq.hurtT > 0) mode = 'hurt';
    else if (sq.climb) mode = 'climb';
    else if (S.aim && S.aim.on || sq.aimShow > 0) mode = 'aim';
    else if (!sq.surf) mode = sq.gliding ? 'glide' : 'air';
    else if (spd > 20) mode = 'run';
    else if (S.ending && S.ending.stage >= 1) mode = 'sit';
    if (mode === 'idle' && !S.ending) { sq.idleT += dt; if (sq.idleT > 5) mode = 'sit'; } else sq.idleT = 0;
    if (mode === 'run') {
      const prev = sq.ph;
      sq.ph += dt * (6 + spd / 22);
      if (Math.floor(prev / Math.PI) !== Math.floor(sq.ph / Math.PI)) { AU.play('step'); if (spd > 300 && Math.random() < .5) A.emit('dust', sq.x - sq.facing * 8, sq.y, 1, { ang: -Math.PI / 2 - sq.facing * .8, spread: .6, speed: 40, g: -10, life: .4, size: 2.4 }); }
    }
    if (mode === 'run' && spd > 320 || sq.boostT > 0) if (Math.random() < .5) A.emit('line', sq.x - sq.facing * 20, sq.y - 6 - Math.random() * 18, 1, { ang: sq.facing > 0 ? Math.PI : 0, spread: .05, speed: 260, g: 0, life: .25 });
    if (mode === 'glide' && Math.random() < .35) A.emit('line', sq.x + (Math.random() - .5) * 40, sq.y - 10 + (Math.random() - .5) * 30, 1, { ang: Math.atan2(-sq.vy, -sq.vx), spread: .1, speed: 280, g: 0, life: .3 });
    const s = sq.anim || (sq.anim = {});
    s.mode = mode; s.facing = sq.facing; s.t = sq.t; s.ph = sq.ph; s.speed = spd; s.vx = sq.vx; s.vy = sq.vy;
    s.rot = sq.flipT > 0 ? -(1 - sq.flipT / .44) * W.TAU * sq.flipDir * sq.facing : (mode === 'hurt' ? Math.sin(sq.t * 20) * .3 : 0);
    if (mode === 'glide') s.rot = W.clamp(sq.vy / 900, -.3, .25);
    s.squash = sq.squash; s.blink = sq.blink;
    s.aimAng = S.aim && S.aim.on ? S.aim.ang : sq.aimAng; s.pull = S.aim && S.aim.on ? S.aim.pow : 0;
    s.nibble = mode === 'sit'; s.look = 0;
    W.squirrelStep(s, dt);
  }

  /* ---------- Drawing ---------- */
  function draw() {
    const dpr = S.dpr, c = S.cam, K = S.unit * c.z, VW = S.vw, VH = S.vh;
    let shx = 0, shy = 0;
    if (S.shake > 0) { shx = (Math.random() - .5) * 8 * S.shake; shy = (Math.random() - .5) * 8 * S.shake; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(sky, 0, 0);
    const gk = W.smooth((c.x - 4900) / 1300);
    if (gk > 0) { ctx.globalAlpha = gk; ctx.drawImage(skyG, 0, 0); ctx.globalAlpha = 1; }
    ctx.setTransform(dpr, 0, 0, dpr, shx * dpr, shy * dpr);
    // clouds
    const span = 3000, u = S.unit;
    ctx.globalAlpha = M.cloud.a;
    for (const cs of cloudSlots) {
      const spr = clouds[cs.k];
      const x = ((cs.x - c.x * .03 + S.t * cs.v) % span + span) % span - 500;
      const w = spr.w * cs.s * u, hgt = spr.h * cs.s * u;
      ctx.drawImage(spr.c, x * u, (cs.y - (c.y - CAM0) * .04) * u, w, hgt);
    }
    ctx.globalAlpha = 1;
    // parallax strips
    for (const st of SCN.strips) {
      const ly = st.ly, zl = 1 + (c.z - 1) * ly.p, kl = u * zl;
      st.strip.draw(ctx, c.x * ly.p, 270 + (c.y - CAM0) * ly.py, kl, VW / 2, VH / 2, VW);
      if (ly.id === 'ffor') { // mist band
        const my = (400 - 270 - (c.y - CAM0) * ly.py) * kl + VH / 2;
        const gr = ctx.createLinearGradient(0, my - 50 * kl, 0, my + 40 * kl);
        gr.addColorStop(0, W.rgba(M.mist, 0)); gr.addColorStop(.6, W.rgba(M.mist, .32)); gr.addColorStop(1, W.rgba(M.mist, 0));
        ctx.fillStyle = gr; ctx.fillRect(0, my - 50 * kl, VW, 90 * kl);
      }
    }
    // the main playfield
    const view = { x0: c.x - VW / 2 / K, x1: c.x + VW / 2 / K, y0: c.y - VH / 2 / K, y1: c.y + VH / 2 / K, cx: c.x, cy: c.y, k: K, ax: VW / 2, ay: VH / 2, dir: Math.sign(sq.vx) || 1 };
    SCN.tiles.draw(ctx, view, S.started ? 1 : 3);
    ctx.setTransform(dpr * K, 0, 0, dpr * K, dpr * (VW / 2 - c.x * K + shx), dpr * (VH / 2 - c.y * K + shy));
    drawDynamic(view);
    // UI-space overlays
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (S.aim && S.aim.on) drawAim(K);
    drawBubbles(K);
  }
  function inView(v, x, y, m) { return x > v.x0 - m && x < v.x1 + m && y > v.y0 - m && y < v.y1 + m; }
  function drawDynamic(v) {
    const t = S.t, g = ctx;
    // a sea of cloud fills the gorge below the glide
    if (v.x1 > L.GORGE[0] - 200 && v.x0 < L.GORGE[1] + 200) {
      for (const cl of cloudSea) {
        const w = clouds[cl.k].w * cl.s, hh = clouds[cl.k].h * cl.s;
        if (cl.x + w < v.x0 || cl.x > v.x1) continue;
        g.globalAlpha = cl.a; g.drawImage(clouds[cl.k].c, cl.x + Math.sin(t * .2 + cl.k) * 8, cl.y, w, hh);
      }
      g.globalAlpha = 1;
      for (const b of birds) {
        const bx = ((b.x - t * b.v) - 4800) % 1500 + 4800 + (b.x - t * b.v < 4800 ? 1500 : 0), by = b.y + Math.sin(t * .8 + b.p) * 10;
        if (!inView(v, bx, by, 20)) continue;
        const fl = Math.sin(t * 9 + b.p) * 4;
        g.strokeStyle = 'rgba(60,40,60,.6)'; g.lineWidth = 1.6; g.lineCap = 'round';
        g.beginPath(); g.moveTo(bx - 7, by - fl); g.quadraticCurveTo(bx - 3, by - 2, bx, by); g.quadraticCurveTo(bx + 3, by - 2, bx + 7, by - fl); g.stroke();
      }
    }
    // updrafts
    for (const u of L.updrafts) { const k = u.kind === 'wind' ? (u.on ? 1 : 0) : 1; if (k && u.x1 > v.x0 - 60 && u.x0 < v.x1 + 60) A.updraft(g, u, t, k); }
    // snag / bridge
    if (inView(v, 2050, 300, 500)) A.snag(g, snag.ang);
    // checkpoint flags
    for (const cp of L.checkpoints) if (!cp.hidden && !cp.start && inView(v, cp.x, cp.y, 60)) A.flag(g, cp, t, S.cpReached.has(cp.id));
    // camp
    if (inView(v, L.CAMP.fire, 420, 300)) {
      const fy = L.groundY(L.CAMP.fire);
      A.fire(g, L.CAMP.fire, fy, t);
      if (Math.random() < .3) A.emit('spark', L.CAMP.fire + (Math.random() - .5) * 10, fy - 20, 1, { ang: -Math.PI / 2, spread: .6, speed: 60, g: -40, life: 1.2, size: 1.6, col: '#ffb347' });
      A.lantern(g, L.CAMP.lantern + 12, L.groundY(L.CAMP.lantern) - 56, t);
    }
    for (const pl of L.piles) if (inView(v, pl.x, pl.y, 40)) A.pile(g, pl, t);
    // mushrooms
    for (const m of mush) if (inView(v, m.x, m.y, 40)) A.mushroom(g, m, t);
    // targets
    for (const tg of targets) {
      if (!inView(v, tg.x, tg.y, 60)) continue;
      if (tg.kind === 'bunch') { if (!tg.done) A.bunch(g, tg.x, tg.y, t); }
      else A.bell(g, tg.x, tg.y + (tg.kind === 'bigbell' ? 14 : 8), tg.swing + (tg.kind === 'bigbell' && S.flags.hawk === 'off' ? Math.sin(t) * .2 : 0), tg.kind === 'bigbell', tg.done && tg.kind !== 'bigbell' || tg.kind === 'bigbell' && S.flags.hawk !== 'off');
    }
    // butterflies
    for (const b of butterflies) {
      b.t += 1 / 60;
      const bx = b.x + Math.sin(b.t * .6) * 60, by = b.y + Math.sin(b.t * 1.3) * 20;
      if (!inView(v, bx, by, 20)) continue;
      const f = Math.abs(Math.sin(b.t * 14));
      g.fillStyle = b.c; g.beginPath(); g.ellipse(bx - 2.4 * f, by, 2.6 * f + .4, 3.2, -.3, 0, W.TAU); g.ellipse(bx + 2.4 * f, by, 2.6 * f + .4, 3.2, .3, 0, W.TAU); g.fill();
    }
    // boosts
    for (const b of boosts) if (inView(v, b.x, b.y, 50)) A.boost(g, b, t, b.cd > 0);
    // acorns
    for (const a of L.acorns) {
      if (S.got.has(a.id) || !inView(v, a.x, a.y, 20)) continue;
      const bob = Math.sin(t * 3 + a.id * .7) * 2;
      W.drawAcorn(g, a.x, a.y + bob, .85, Math.sin(t * 2 + a.id) * .15);
    }
    for (const gl of L.golden) {
      if (S.gold.has(gl.id) || !inView(v, gl.x, gl.y, 40)) continue;
      g.save(); g.globalCompositeOperation = 'lighter';
      const gr = g.createRadialGradient(gl.x, gl.y, 0, gl.x, gl.y, 30); gr.addColorStop(0, 'rgba(255,220,120,.55)'); gr.addColorStop(1, 'rgba(255,220,120,0)');
      g.fillStyle = gr; g.fillRect(gl.x - 30, gl.y - 30, 60, 60); g.restore();
      W.drawAcorn(g, gl.x, gl.y + Math.sin(t * 2.4) * 3, 1.35, Math.sin(t * 1.6) * .25, true);
      if (Math.random() < .08) A.emit('spark', gl.x + (Math.random() - .5) * 20, gl.y + (Math.random() - .5) * 20, 1, { speed: 10, g: -10, life: .6, size: 2.4, col: '#ffe48a' });
    }
    for (const d of S.drops) {
      if (!inView(v, d.x, d.y, 20)) continue;
      if (d.life < 2 && Math.floor(d.life * 8) % 2) continue;
      W.drawAcorn(g, d.x, d.y, .8, d.rest ? .4 : d.t * 10);
    }
    // fish
    for (const f of fish) if (f.vis && inView(v, f.x, f.y, 30)) A.fish(g, f.x, f.y, f.ang);
    // people
    if (inView(v, man.x, man.y - 40, 120) && (man.mode === 'seat' ? sq.x < 4900 : true)) {
      W.drawMan(g, man.x, man.y - (man.mode === 'seat' ? 0 : 0), man.pose, { P: W.MAN_PROPS.storybook, c: S.manC, o: S.outfit, facing: man.f, rim: M.lightDir, rimCol: M.rim, expr: 'neutral', blink: man.blink, t });
    }
    if (inView(v, dog.x, dog.y - 20, 120) && (dog.st !== 'calm' && dog.st !== 'sleep' || sq.x < 4900 || true)) {
      W.drawDog(g, dog.x, dog.y, dog.pose, { c: S.dogC, facing: dog.f, rim: M.lightDir, rimCol: M.rim, scale: 1, t });
      if (dog.st === 'sleep' && Math.floor(t * 1.2) % 3 !== 0) { g.fillStyle = 'rgba(255,248,232,.8)'; g.font = '700 12px Caveat, cursive'; g.fillText('z', dog.x - 18 + Math.sin(t) * 2, dog.y - 34 - (t * 8 % 12)); }
      if (dog.st === 'wake') { g.fillStyle = '#fff6e0'; g.font = '700 22px Caveat, cursive'; g.fillText('!', dog.x + 6, dog.y - 50); }
    }
    // crows and hawk
    for (const c of crows) if (inView(v, c.x, c.y, 60)) A.crow(g, c.x, c.y, c.f, c.flap, c.st === 'perch', c.carry, t);
    if (hawk.st !== 'off' && hawk.st !== 'done' && inView(v, hawk.x, hawk.y, 120)) {
      A.hawk(g, hawk.x, hawk.y, hawk.f, hawk.flap, hawk.st, t, hawk.flash);
      if (hawk.st === 'tell') { g.strokeStyle = W.rgba('#ff6a4a', .5 + .4 * Math.sin(t * 30)); g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(hawk.x, hawk.y); g.lineTo(sq.x, sq.y - 10); g.stroke(); g.setLineDash([]); }
    }
    // shots
    for (const s of S.shots) W.drawAcorn(g, s.x, s.y, .8, s.rot);
    // Hazel
    if (sq.dead <= 0 || Math.floor(sq.dead * 20) % 2) {
      if (!(sq.inv > 0 && Math.floor(sq.inv * 16) % 2 && sq.hurtT <= 0)) {
        if (sq.surf) { g.fillStyle = 'rgba(40,24,40,.25)'; g.beginPath(); g.ellipse(sq.x, sq.y + 1, 14, 2.6, 0, 0, W.TAU); g.fill(); }
        W.drawSquirrel(g, sq.x, sq.y, sq.anim);
      }
    }
    A.drawParts(g);
    // creek water in front
    if (inView(v, 2050, 490, 300)) drawWater(g, t);
    // drifting leaves around the camera
    stepAmbientLeaves(v);
  }
  function drawWater(g, t) {
    const Wt = L.WATER, Wc = M.water;
    const gr = g.createLinearGradient(0, Wt.y, 0, 540);
    gr.addColorStop(0, W.rgba(Wc.top, .85)); gr.addColorStop(.3, W.rgba(Wc.mid, .9)); gr.addColorStop(1, W.rgba(Wc.deep, .95));
    g.fillStyle = gr;
    g.beginPath();
    for (let x = Wt.x0 - 8; x <= Wt.x1 + 8; x += 6) { const y = Wt.y + Math.sin(x / 24 + t * 2) * 1.4; if (x === Wt.x0 - 8) g.moveTo(x, y); else g.lineTo(x, y); }
    for (let x = Wt.x1 + 8; x >= Wt.x0 - 8; x -= 6) g.lineTo(x, Math.max(Wt.y, L.groundY(x) + 2));
    g.closePath(); g.fill();
    g.strokeStyle = W.rgba(Wc.glint, .7); g.lineWidth = 1.4; g.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const x = Wt.x0 + ((i * 53 + t * 26) % (Wt.x1 - Wt.x0)), y = Wt.y + 6 + (i % 4) * 7;
      g.globalAlpha = .4 + .4 * Math.sin(t * 2 + i); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + (i % 3) * 6, y); g.stroke();
    }
    g.globalAlpha = 1;
  }
  const leaves = [];
  function stepAmbientLeaves(v) {
    const g = ctx;
    const want = sq.x > 4830 && sq.x < 6150 ? 14 : 22;
    while (leaves.length < want) leaves.push({ x: v.x0 + Math.random() * (v.x1 - v.x0), y: v.y0 - 20 - Math.random() * 100, s: 2.5 + Math.random() * 2.5, r: Math.random() * 6, c: ['#e8742c', '#f6c650', '#c9422f', '#e8a338'][(Math.random() * 4) | 0], v: 30 + Math.random() * 30 });
    for (let i = leaves.length - 1; i >= 0; i--) {
      const l = leaves[i];
      l.y += l.v / 60; l.x += (Math.sin(S.t * 1.3 + l.r) * 30 - 18) / 60; l.r += .04;
      if (l.y > v.y1 + 20 || l.x < v.x0 - 60 || l.x > v.x1 + 60) { leaves.splice(i, 1); continue; }
      g.save(); g.translate(l.x, l.y); g.rotate(l.r); g.scale(1, Math.sin(l.r * 2)); g.fillStyle = l.c;
      g.beginPath(); g.moveTo(0, -l.s); g.quadraticCurveTo(l.s * .8, 0, 0, l.s); g.quadraticCurveTo(-l.s * .8, 0, 0, -l.s); g.fill(); g.restore();
    }
  }
  function drawAim(K) {
    const a = S.aim, [ox, oy] = shotOrigin(), v = TUNE.SHOT * (.55 + a.pow * .45);
    let x = ox, y = oy, vx = Math.cos(a.ang) * v, vy = Math.sin(a.ang) * v;
    const dt = 1 / 40;
    const toS = (wx, wy) => [(wx - S.cam.x) * K + S.vw / 2, (wy - S.cam.y) * K + S.vh / 2];
    let lx = 0, ly = 0, n = 0;
    const ph = (S.t * 6) % 1;
    for (let i = 0; i < 30; i++) {
      vy += TUNE.SHOTG * dt; x += vx * dt; y += vy * dt;
      if (y > L.groundY(x)) break;
      const [sx, sy] = toS(x, y); lx = sx; ly = sy; n = i;
      if (i < 1) continue;
      const k = 1 - i / 30, r = Math.max(2, 4.6 - i * .09) * (1 + (Math.abs(((i - ph * 3) % 3)) < .6 ? .25 : 0));
      ctx.fillStyle = W.rgba('#3b2430', .45 * k); ctx.beginPath(); ctx.arc(sx, sy + 1, r + 1.6, 0, W.TAU); ctx.fill();
      ctx.fillStyle = W.rgba(i % 3 ? '#fff6e0' : '#ffd36a', .95 * k); ctx.beginPath(); ctx.arc(sx, sy, r, 0, W.TAU); ctx.fill();
    }
    if (n > 2) { ctx.strokeStyle = 'rgba(255,214,120,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx, ly, 9, 0, W.TAU); ctx.stroke(); }
  }
  function drawBubbles(K) {
    if (!man.say) return;
    const sx = (man.x - S.cam.x) * K + S.vw / 2, sy = (man.y - 92 - S.cam.y) * K + S.vh / 2;
    ctx.font = '700 18px Caveat, cursive';
    const w = ctx.measureText(man.say).width + 22;
    const a = Math.min(1, man.sayT * 3);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(246,236,220,.95)'; ctx.beginPath(); ctx.roundRect(sx - w / 2, sy - 30, w, 30, 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sx - 6, sy - 1); ctx.lineTo(sx + 2, sy + 9); ctx.lineTo(sx + 8, sy - 1); ctx.fill();
    ctx.fillStyle = '#3b2e2a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(man.say, sx, sy - 15);
    ctx.globalAlpha = 1; ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  }

  /* ---------- Loop ---------- */
  let last = performance.now();
  function frame(now) {
    let dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!S.paused) {
      const ts = S.aim && S.aim.on ? .35 : 1;
      S.scale = W.approach(S.scale, ts, 14, dt);
      const d = dt * S.scale;
      S.t += d;
      if (S.started && !S.ended && !S.ending) S.time += dt;
      padDir();
      if (S.ending) stepEnding(d);
      stepSquirrel(d);
      stepWorld(d);
      A.stepParts(d);
      S.input.jumpPressed = false;
      if (S.ending && S.ending.stage === 0 && !sq.climb) S.input.up = false;
    } else {
      S.t += dt * .5; sq.t += dt; stepDog(dt * .5); stepMan(dt);
    }
    if (S.shake > 0) S.shake -= dt * 2;
    animSquirrel(S.paused ? 0 : dt * S.scale);
    stepCamera(dt);
    draw();
    // HUD bits
    if (hintTimer > 0) { hintTimer -= dt; if (hintTimer <= 0) $('hint').classList.remove('on'); }
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').classList.remove('on'); }
    if (titleTimer > 0) { titleTimer -= dt; if (titleTimer <= 0) $('title-card').classList.remove('on'); }
    if (S.pendingHint && titleTimer <= 0 && (S.titleGap = (S.titleGap || 0) + dt) > 1.2) { S.titleGap = 0; const ph = S.pendingHint; S.pendingHint = null; const el = $('hint'); el.textContent = ph[0]; el.classList.add('on'); hintTimer = ph[1] || 5; }
    $('timer').textContent = fmt(S.ending ? S.endTime : S.time);
    $('stage').classList.toggle('aiming', !!(S.aim && S.aim.on));
    AU.tick(); AU.ambience();
    requestAnimationFrame(frame);
  }

  /* ---------- Menus ---------- */
  function begin(cont) {
    AU.start();
    if (cont) { const d = store.get('run', null); if (d) load(d); }
    else { store.del('run'); }
    $('intro').classList.remove('show');
    S.paused = false; S.started = true;
    $('hud').classList.add('on'); $('sling').classList.add('on'); $('hudL').classList.add('on');
    hud();
    if (!cont) title(L.regions[0]);
  }
  function togglePause(force) {
    const p = force != null ? force : !S.paused;
    S.paused = p; $('pause').classList.toggle('show', p);
    pads.clear(); showPad(null); S.aim = null; padDir();
  }
  $('btnBegin').addEventListener('click', () => begin(false));
  $('btnContinue').addEventListener('click', () => begin(true));
  $('btnPause').addEventListener('click', () => togglePause(true));
  $('btnResume').addEventListener('click', () => togglePause(false));
  $('btnSound').addEventListener('click', () => { AU.setOn(!AU.on); $('btnSound').textContent = 'Sound: ' + (AU.on ? 'on' : 'off'); store.set('sound', AU.on); });
  $('btnMusic').addEventListener('click', () => { AU.setMusic(!AU.music); $('btnMusic').textContent = 'Music: ' + (AU.music ? 'on' : 'off'); store.set('music', AU.music); });
  $('btnCheckpoint').addEventListener('click', () => { togglePause(false); respawn(); });
  $('btnRestart').addEventListener('click', () => { store.del('run'); location.reload(); });
  $('btnAgain').addEventListener('click', () => { store.del('run'); location.reload(); });
  $('btnRoam').addEventListener('click', () => {
    $('end').classList.remove('show'); S.ending = null; $('sling').classList.remove('hide');
    toast('Free roam. Find the rest of the golden acorns!');
  });
  $('btnPortrait').addEventListener('click', () => { S.portraitOK = true; $('rotate').classList.remove('show'); });

  /* ---------- Boot ---------- */
  S.touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  document.body.classList.toggle('touch', !!S.touch);
  const tint = M.charTint;
  S.manC = W.tintSet(W.MAN, tint); S.outfit = W.tintSet(W.OUTFITS.rust, tint); S.dogC = W.tintSet(W.DOGC, tint);
  AU.on = store.get('sound', true); AU.music = store.get('music', true);
  $('btnSound').textContent = 'Sound: ' + (AU.on ? 'on' : 'off'); $('btnMusic').textContent = 'Music: ' + (AU.music ? 'on' : 'off');
  if (store.get('run', null)) $('btnContinue').style.display = '';
  const best = store.get('best', null);
  if (best != null) $('introBest').textContent = 'Best time ' + fmt(best) + ' · ' + store.get('goldEver', []).length + ' of 5 golden acorns found';
  window.addEventListener('resize', resize);
  resize();
  SCN.tiles.warm(-200, 0, 900, 700);
  S.cam.x = sq.x + 100; S.cam.y = sq.y - 46;
  hud();
  requestAnimationFrame(frame);
  W.game = { S, sq, hawk, dog, man, crows, targets, hitTarget, startHawk, windOn, respawn, fmt, TUNE, store };
})(WW);
