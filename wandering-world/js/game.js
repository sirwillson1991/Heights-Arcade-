/* game.js: the loop. Camera, touch controls, the wanderer's controller,
   little cutscenes (the tower, the stair, the fire, the overlook) and drawing order. */
'use strict';
(function (W) {
  const G = W.world, A = W.ambient, dog = W.dog;
  const cv = document.getElementById('game'), ctx = cv.getContext('2d');
  const ANCHOR = 432; // screen y (of 540) where the ground under the camera sits
  const ZOOMS = { near: 1.4, medium: 1.12, wide: .78 };
  const WALK = 86, RUN = 205;

  const game = W.game = {
    paused: false,
    settings: Object.assign({ mood: 'golden', zoom: 'medium', props: 'classic', outfit: 'rust', anim: 'smooth', sound: 'on' }, W.store.get('settings', {}))
  };

  /* ---------- shared state handed to the other modules ---------- */
  const S = {
    t: 0, scene: 'world', started: false, wind: 0,
    cam: { x: G.START + 120, y: G.LOW, z: 1 }, camOverride: null, camLift: 0,
    vw: 1000, unit: 1, M: null, layers: null, sky: null, clouds: null, mist: null, front: null,
    flags: { towerSeen: false, towerDone: false, regions: {} },
    iris: null, dusts: [], shake: 0, portrait: false
  };
  W.S = S;
  S.layerY = (y, py, zl) => (y - (430 + (S.cam.y - 430) * py)) * zl + ANCHOR;

  /* ---------- the wanderer ---------- */
  const man = S.man = {
    x: G.START, y: G.groundY(G.START), vx: 0, vy: 0, air: false, facing: 1, mode: 'free', modeT: 0,
    pose: W.MAN_POSES.idle(0), phase: 0, idle: 0, expr: 'neutral', exprT: 0, blink: 0, blinkT: 2,
    auto: null, onArrive: null, seatH: 0, bubble: null, blocked: 0, cinePose: null, mug: 0
  };
  man.say = (text, d) => { man.bubble = { text, t: d || 1.6 }; };
  man.setExpr = (e, d) => { man.expr = e; man.exprT = d || 2.5; };
  man.setMode = m => { man.mode = m; man.modeT = 0; };

  /* ---------- canvas ---------- */
  let drawnMan = null, drawnDog = null, tick = 0, boil = [0, 0, 0, 0];
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    S.unit = cv.height / 540;
    S.vw = cv.width / S.unit;
    S.portrait = h > w * 1.05;
    rotateCheck();
    rebuild(false);
  }
  let built = null;
  function rebuild(force) {
    const M = S.M = W.MOODS[game.settings.mood];
    const res = Math.min(1.6, Math.max(.8, S.unit));
    const key = game.settings.mood + '|' + res.toFixed(2);
    if (force || !built || built.key !== key) {
      S.layers = G.build(M, res);
      S.clouds = A.buildClouds(M, res * .8);
      S.mist = A.buildMist(M, res * .6);
      S.front = A.buildFront(M, res);
      built = { key };
    }
    S.sky = A.buildSky(M, cv.width, cv.height, S.unit);
    const tint = M.charTint;
    S.manC = W.tintSet(W.MAN, tint);
    S.outfit = W.tintSet(W.OUTFITS[game.settings.outfit], tint);
    S.dogC = W.tintSet(W.DOGC, tint);
    const grade = document.getElementById('grade');
    grade.style.backgroundColor = M.grade.color; grade.style.opacity = M.grade.a * 2.2;
  }

  game.setOption = function (k, v) {
    game.settings[k] = v; W.store.set('settings', game.settings);
    if (k === 'mood') {
      const cur = document.getElementById('iris');
      cur.style.transition = 'opacity .35s'; cur.style.background = '#2a2238'; cur.style.opacity = 1;
      setTimeout(() => { rebuild(true); requestAnimationFrame(() => { cur.style.transition = 'opacity .9s'; cur.style.opacity = 0; }); }, 380);
    } else if (k === 'outfit') rebuild(false);
    else if (k === 'sound') W.audio.setOn(v === 'on');
  };

  /* ---------- coordinate helpers ---------- */
  const toScreen = (x, y) => [(x - S.cam.x) * S.cam.z + S.vw / 2, (y - S.cam.y) * S.cam.z + ANCHOR];
  const toWorld = (ux, uy) => [(ux - S.vw / 2) / S.cam.z + S.cam.x, (uy - ANCHOR) / S.cam.z + S.cam.y];

  /* ---------- touch / mouse / keys ---------- */
  const input = { active: false, id: null, dir: 0, run: false, sx: 0, sy: 0, st: 0, tap: null, jumped: false, moved: 0 };
  const keys = {};
  function unitPos(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * S.vw, (e.clientY - r.top) / r.height * 540]; }
  function steer(ux) {
    const ms = toScreen(man.x, man.y)[0];
    const d = ux - ms;
    input.dir = Math.abs(d) < 22 ? 0 : Math.sign(d);
    input.run = Math.abs(d) > S.vw * .27;
    if (input.dir === 0) man.facing = d >= 0 ? 1 : -1;
  }
  cv.addEventListener('pointerdown', e => {
    if (!S.started || game.paused) return;
    W.audio.start();
    if (input.active) return;
    const [ux, uy] = unitPos(e);
    input.active = true; input.id = e.pointerId; input.sx = ux; input.sy = uy; input.st = performance.now(); input.jumped = false; input.moved = 0;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { }
    if (S.scene === 'tower') { input.tap = 'tower'; input.dir = 0; return; }
    const hit = hitTarget(ux, uy);
    input.tap = hit;
    if (!hit) steer(ux); else input.dir = 0;
  });
  cv.addEventListener('pointermove', e => {
    if (!input.active || e.pointerId !== input.id) return;
    const [ux, uy] = unitPos(e);
    input.moved = Math.max(input.moved, Math.hypot(ux - input.sx, uy - input.sy));
    if (S.scene === 'tower') return;
    if (input.tap && input.moved > 16) input.tap = null;
    if (!input.tap) steer(ux);
    const dt = performance.now() - input.st;
    if (!input.jumped && uy - input.sy < -48 && dt < 380) { input.jumped = true; jump(); }
  });
  const endPointer = e => {
    if (!input.active || e.pointerId !== input.id) return;
    const [ux, uy] = unitPos(e);
    const quick = performance.now() - input.st < 520 && input.moved < 16;
    if (input.tap === 'tower' && quick) W.tower.tap(ux, uy);
    else if (input.tap && quick) act(input.tap);
    input.active = false; input.dir = 0; input.run = false; input.tap = null;
  };
  cv.addEventListener('pointerup', endPointer);
  cv.addEventListener('pointercancel', endPointer);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (e.target === cv) e.preventDefault(); }, { passive: false });
  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (!S.started) return;
    W.audio.start();
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') { jump(); e.preventDefault(); }
    if (e.key.toLowerCase() === 'e' || e.key === 'Enter') { const tg = targets().filter(t => t.show).sort((a, b) => Math.abs(a.x - man.x) - Math.abs(b.x - man.x))[0]; if (tg) act(tg.id); }
    if (e.key.toLowerCase() === 'f') act('dog');
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  function jump() {
    if (S.scene !== 'world' || man.air || man.mode !== 'free') return;
    man.vy = -330; man.air = true;
    if (Math.abs(dog.x - man.x) < 140 && !dog.script && !dog.air && dog.state !== 'sleep') setTimeout(() => { if (!dog.air) { dog.vy = -300; dog.air = true; } }, 140);
  }

  /* ---------- things you can tap ---------- */
  function targets() {
    const st = G.state, list = [];
    const near = (x, d) => Math.abs(man.x - x) < d;
    list.push({ id: 'dog', x: dog.x, y: dog.y - 26, r: 46 });
    list.push({ id: 'sign', x: G.SIGN + 18, y: G.groundY(G.SIGN) - 62, r: 46, icon: 'eye', show: near(G.SIGN, 150) && !S.flags.signRead });
    list.push({ id: 'fire', x: G.FIRE, y: G.groundY(G.FIRE) - 12, r: 46, icon: 'flame', show: near(G.FIRE, 190) && man.mode !== 'seat' });
    if (st.dug && !st.bellFound) list.push({ id: 'bell', x: G.DIG + 14, y: G.groundY(G.DIG) - 10, r: 46, icon: 'hand', show: near(G.DIG, 220) });
    if (dog.state === 'hole' && !S.flags.towerDone) list.push({ id: 'hole', x: G.TOWER.hole, y: G.LOW - 26, r: 52, icon: 'paw', show: near(G.TOWER.hole, 340) });
    if (st.stepsOpen) list.push({ id: 'seat', x: G.SEAT, y: G.groundY(G.SEAT) - 30, r: 52, icon: 'seat', show: near(G.SEAT, 230) && man.mode !== 'seat' });
    return list;
  }
  function hitTarget(ux, uy) {
    const [wx, wy] = toWorld(ux, uy);
    let best = null, bd = 1e9;
    for (const t of targets()) {
      if (t.id !== 'dog' && !t.show) continue;
      const d = Math.hypot(wx - t.x, wy - t.y);
      if (d < t.r / Math.min(1, S.cam.z) && d < bd) { best = t.id; bd = d; }
    }
    if (best === 'dog' && S.cine) return null;
    return best;
  }
  function act(id) {
    if (S.cine || S.scene !== 'world') return;
    if (man.mode === 'seat' || man.mode === 'rest') standUp();
    switch (id) {
      case 'dog': {
        if (dog.state === 'hole' && Math.abs(man.x - G.TOWER.hole) < 340) return act('hole');
        if (Math.abs(dog.x - man.x) < 140 && !dog.air) {
          man.facing = dog.x >= man.x ? 1 : -1; man.vx = 0; man.setMode('kneel'); man.setExpr('smile', 2.4);
          dog.set('pet'); W.audio.play('pop');
          if (Math.random() < .5) man.say(['Good boy.', 'Hey, buddy.', "Who's a good trail dog?"][(Math.random() * 3) | 0], 1.6);
        } else {
          man.setMode('wave'); man.say('Scout!', 1.2); W.audio.play('whistle');
          setTimeout(() => { if (!dog.script) dog.set('come'); }, 250);
        }
        break;
      }
      case 'sign':
        S.flags.signRead = true; man.facing = 1; man.setExpr('curious', 2);
        W.ui.title('Larkspur Trail', 'Old Tower 2 mi · keep an eye on your dog');
        break;
      case 'fire': cineFire(); break;
      case 'bell': walkTo(G.DIG + 2, () => { man.setMode('pickup'); setTimeout(() => { G.state.bellFound = true; man.setExpr('smile', 3); man.say('Huh. A bell.', 2); W.journal.record('bell', capture); save(); }, 700); }); break;
      case 'hole': cineEnterTower(); break;
      case 'seat': cineOverlook(); break;
    }
  }
  game.act = act;
  function walkTo(x, done) { if (man.mode !== 'free') man.setMode('free'); man.auto = x; man.onArrive = done; }
  function standUp() {
    if (man.mode === 'seat' || man.mode === 'rest') { man.mug = 0; S.camOverride = null; }
    man.setMode('free');
  }

  /* ---------- small cutscenes ---------- */
  function cineFire() {
    walkTo(G.FIRE + 22, () => {
      man.facing = -1; man.setMode('light');
      S.cine = { t: 0, run(dt) {
        this.t += dt;
        if (this.t > .9 && !G.state.fire) { G.state.fire = true; W.audio.play('ignite'); dust(G.FIRE, G.groundY(G.FIRE) - 6, 6, '#ffb070'); }
        if (this.t > 1.6) {
          S.cine = null; man.setMode('free');
          walkTo(G.FIRE + 58, () => {
            man.facing = -1; man.setMode('seat'); man.seatH = 13; man.mug = 1; man.setExpr('content', 99);
            dog.set('fire');
            S.camOverride = { x: G.FIRE + 30, y: G.groundY(G.FIRE) - 10, z: Math.max(1.15, ZOOMS[game.settings.zoom]) };
            W.ui.title('A Quiet Fire', 'stay as long as you like');
            setTimeout(() => { if (man.mode === 'seat') W.journal.record('fire', capture); }, 2600);
            save();
          });
        }
        return false;
      } };
    });
  }
  function cineOverlook() {
    walkTo(G.SEAT, () => {
      man.facing = 1; man.setMode('seat'); man.seatH = 22; man.setExpr('content', 99);
      dog.set('overlook');
      S.camOverride = { x: G.SEAT + 230, y: G.groundY(G.SEAT) + 10, z: .78 };
      W.ui.title('The Hidden Overlook', 'some places wait for you');
      setTimeout(() => A.flock(S), 1800);
      setTimeout(() => { if (man.mode === 'seat') W.journal.record('overlook', capture); }, 3400);
    });
  }
  function cineEnterTower() {
    const hx = G.TOWER.hole;
    man.vx = 0; man.auto = null; man.setMode('cine'); man.facing = man.x < hx ? 1 : -1; man.setExpr('curious', 4);
    man.say('Go on, then.', 1.6);
    let wig = 0;
    dog.script = (dt, t) => {
      if (Math.abs(dog.x - hx) > 4 && wig === 0) return { goal: hx, speed: 110 };
      wig += dt; dog.facing = 1;
      const k = W.clamp((wig - .3) / 1.1, 0, 1);
      dog.scale = 1 - k * .35; dog.alpha = 1 - W.smooth(k); dog.lift = k * 8;
      return { goal: hx, speed: 0, pose: W.DOG_POSES.wiggle(t) };
    };
    S.camOverride = { x: hx, y: G.LOW - 30, z: 1.6 };
    S.cine = { t: 0, run(dt) {
      this.t += dt;
      if (this.t > 2.1 && !this.closing) { this.closing = true; iris(1, .7, () => {
        S.scene = 'tower'; W.tower.enter(S); dog.hidden = true;
        S.cine = null; iris(0, .8);
      }); }
      return false;
    } };
  }
  S.leaveTower = function () {
    iris(1, .6, () => {
      S.scene = 'world'; dog.hidden = false;
      const first = W.tower.solved && !G.state.stepsOpen;
      dog.x = G.TOWER.hole; dog.y = G.LOW; dog.alpha = 0; dog.scale = .65; dog.lift = 8;
      if (first) cineStairs(); else cinePopOut(() => { man.setMode('free'); });
      iris(0, .8);
    });
  };
  function cinePopOut(done) {
    let k = 0;
    dog.script = (dt, t) => {
      k += dt;
      const u = W.clamp(k / .7, 0, 1);
      dog.scale = .65 + .35 * u; dog.alpha = W.smooth(u); dog.lift = (1 - u) * 8;
      if (k > .9) { dog.script = null; dog.scale = 1; dog.alpha = 1; dog.lift = 0; dog.set('happy'); dog.say('Woof!', 1); done && done(); }
      return { goal: G.TOWER.hole + 30 * u, speed: 120, pose: k < .7 ? W.DOG_POSES.wiggle(t) : null };
    };
  }
  function cineStairs() {
    man.setMode('cine'); man.facing = 1; man.x = Math.min(man.x, G.STEPS.x0 - 40);
    dog.script = () => ({ goal: G.TOWER.hole, speed: 0, pose: W.DOG_POSES.stand(0) });
    S.camOverride = { x: (G.STEPS.x0 + G.CLIFF) / 2 - 20, y: G.LOW - 50, z: .86 };
    let last = 0;
    S.cine = { t: 0, run(dt) {
      this.t += dt;
      if (this.t > .9) man.setExpr('surprised', 2);
      const s = W.clamp((this.t - 1.1) / .42, 0, G.STEPS.n);
      if (Math.floor(s) > last) { last = Math.floor(s); W.audio.play('thunk'); S.shake = .25; const w = (G.STEPS.x1 - G.STEPS.x0) / G.STEPS.n; dust(G.STEPS.x0 + (last - .5) * w, G.LOW + 6, 5); }
      G.state.steps = s;
      if (this.t > 1.1 && !this.rum) { this.rum = true; W.audio.play('rumble'); }
      if (this.t > 4.7 && !G.state.stepsOpen) { G.state.stepsOpen = true; G.state.steps = G.STEPS.n; W.journal.record('stairs', capture); man.setExpr('smile', 3); }
      if (this.t > 5.2 && !this.pop) { this.pop = true; dog.script = null; cinePopOut(() => { W.journal.record('inside', capture); }); }
      if (this.t > 6.6) { S.cine = null; S.camOverride = null; man.setMode('free'); man.say('Well, look at that.', 2); S.flags.towerDone = true; save(); return true; }
      return false;
    } };
  }
  S.onTowerSolved = () => { };
  S.onPage = () => { W.journal.record('page', capture); };
  S.onHoleFound = () => { S.flags.towerSeen = true; W.journal.record('tower', capture); man.setExpr('curious', 3); man.say('What did you find?', 2); };
  S.onDug = () => { man.setExpr('surprised', 2); };
  S.onButterfly = () => { W.journal.record('butterfly', capture); };
  S.onDeer = () => { setTimeout(() => W.journal.record('deer', capture), 900); A.deer.forEach(d => d.head = 1); };
  S.deerVisible = () => {
    if (S.scene !== 'world') return false;
    const L = G.layer('val'), zl = 1 + (S.cam.z - 1) * L.p;
    return A.deer.some(d => { const x = (d.x - S.cam.x * L.p) * zl + S.vw / 2; return x > S.vw * .18 && x < S.vw * .82; });
  };
  S.hint = (t, s) => W.ui.hint(t, s);
  S.sfx = n => W.audio.play(n);
  S.dust = (x, y, n) => dust(x, y, n);
  function dust(x, y, n, col) { for (let i = 0; i < n; i++) S.dusts.push({ x: x + (Math.random() - .5) * 16, y, vx: (Math.random() - .5) * 40, vy: -10 - Math.random() * 30, t: 0, life: .8 + Math.random() * .6, r: 3 + Math.random() * 4, col: col || null }); }

  function iris(to, dur, done) { S.iris = { from: S.iris ? S.iris.v : (to ? 0 : 1), to, t: 0, dur, done, v: S.iris ? S.iris.v : (to ? 0 : 1) }; }

  /* ---------- the wanderer's controller ---------- */
  let stepPhase = 0;
  function updateMan(dt, t) {
    const m = man;
    m.modeT += dt;
    if (m.bubble) { m.bubble.t -= dt; if (m.bubble.t <= 0) m.bubble = null; }
    if (m.exprT > 0) { m.exprT -= dt; if (m.exprT <= 0) m.expr = 'neutral'; }
    m.blinkT -= dt; if (m.blinkT < 0) { m.blink = 1; if (m.blinkT < -.12) { m.blink = 0; m.blinkT = 2 + Math.random() * 3.5; } }

    let dir = 0, run = false;
    if (input.active && !input.tap && S.scene === 'world' && !S.cine) { dir = input.dir; run = input.run; }
    if (!S.cine && S.scene === 'world') {
      if (keys['arrowleft'] || keys['a']) dir = -1;
      if (keys['arrowright'] || keys['d']) dir = 1;
      if (keys['shift']) run = true;
    }
    if (dir && m.mode !== 'free' && m.mode !== 'cine') standUp();
    if (dir) { m.auto = null; m.onArrive = null; }

    const lim = G.limits();
    if (m.mode === 'free') {
      let d = dir;
      if (!d && m.auto != null) {
        const dx = m.auto - m.x;
        if (Math.abs(dx) < 4) { m.auto = null; m.vx = 0; const f = m.onArrive; m.onArrive = null; f && f(); }
        else { d = Math.sign(dx); run = Math.abs(dx) > 260; }
      }
      const tv = d * (run ? RUN : WALK);
      m.vx = W.approach(m.vx, tv, d ? 5 : 8, dt);
      if (d) m.facing = d;
      m.x += m.vx * dt;
      if (m.x > lim[1]) { m.x = lim[1]; if (d > 0) m.blocked += dt; m.vx = Math.min(m.vx, 0); } else m.blocked = 0;
      if (m.x < lim[0]) { m.x = lim[0]; m.vx = Math.max(m.vx, 0); }
      if (m.blocked > .45 && !G.state.stepsOpen) { m.blocked = -3; m.setMode('lookUp'); m.setExpr('curious', 2.4); m.say(dog.state === 'hole' || S.flags.towerSeen ? 'Too steep for me.' : 'Hm. No way up.', 2); }
      if (Math.abs(m.vx) < 5 && !m.air && !S.cine) m.idle += dt; else m.idle = 0;
      if (m.idle > 14 && S.started) { m.setMode('rest'); m.setExpr('content', 99); m.idle = 0; }
    } else {
      m.vx = W.approach(m.vx, 0, 10, dt); m.x += m.vx * dt;
      if (m.mode === 'kneel' && m.modeT > 1.8) { m.setMode('free'); }
      if (m.mode === 'wave' && m.modeT > 1.1) m.setMode('free');
      if (m.mode === 'lookUp' && m.modeT > 2.2) m.setMode('free');
      if (m.mode === 'pickup' && m.modeT > 1.2) m.setMode('free');
      if (m.mode === 'light' && m.modeT > 4) m.setMode('free');
    }
    // vertical
    const gy = G.groundY(m.x);
    if (m.air) { m.vy += 1050 * dt; m.y += m.vy * dt; if (m.y >= gy && m.vy > 0) { m.y = gy; m.air = false; m.vy = 0; W.audio.play('step'); } }
    else m.y = W.approach(m.y, gy, 16, dt);

    // pose
    const spd = Math.abs(m.vx);
    let p;
    switch (m.mode) {
      case 'kneel': case 'pickup': p = W.MAN_POSES.kneel(t); break;
      case 'rest': p = W.MAN_POSES.sitGround(t); break;
      case 'seat': p = W.MAN_POSES.seat(t, m.seatH); p.mug = m.mug; break;
      case 'light': p = W.MAN_POSES.crouchLight(t); break;
      case 'lookUp': p = W.MAN_POSES.lookUp(t); break;
      case 'wave': p = W.MAN_POSES.wave(t); break;
      default:
        if (m.air) p = W.MAN_POSES.jump(m.vy);
        else if (spd > 6) {
          const stride = spd > 120 ? 96 : 64;
          m.phase += dt * spd / stride * W.TAU;
          p = W.MAN_POSES.walk(m.phase, spd);
          const sp = Math.floor(m.phase / Math.PI);
          if (sp !== stepPhase) { stepPhase = sp; W.audio.play('step'); }
        } else {
          p = W.MAN_POSES.idle(t);
          // look around now and then: back at Scout, up at the sky
          const cyc = (t + 3) % 11;
          if (m.mode === 'free' && cyc > 7 && cyc < 9) { p.look = Math.abs(dog.x - m.x) > 40 && Math.sign(dog.x - m.x) !== m.facing ? 1 : 0; p.tilt = p.look ? .05 : -.25; }
          if (m.mode === 'cine' && S.camOverride) p.tilt = -.18;
        }
    }
    W.blendPose(m.pose, p, m.air ? 16 : 10, dt);
    m.pose.look = p.look; m.pose.mug = p.mug;
  }

  /* ---------- regions, journal moments ---------- */
  function checkRegions() {
    for (const r of G.regions) {
      if (man.x > r.x + 30 && !S.flags.regions[r.id]) {
        S.flags.regions[r.id] = true;
        if (r.id !== 'trailhead') W.ui.title(r.title, r.sub);
        if (r.id === 'meadow') setTimeout(() => W.journal.record('meadow', capture), 1800);
      }
    }
    if (man.x > G.BRIDGE[0] + 140 && man.x < G.BRIDGE[1] - 120) W.journal.record('bridge', capture);
  }

  /* ---------- a photo for the journal, straight from the canvas ---------- */
  function capture() {
    const w = 320, h = 240, c = W.canvas(w, h), g = c.getContext('2d');
    const [sx, sy] = toScreen(man.x * .6 + dog.x * .4, man.y - 40);
    const cw = Math.min(cv.width, cv.height * 1.33) * .62, ch = cw * .75;
    let x = sx * S.unit - cw / 2, y = sy * S.unit - ch / 2;
    x = W.clamp(x, 0, cv.width - cw); y = W.clamp(y, 0, cv.height - ch);
    g.drawImage(cv, x, y, cw, ch, 0, 0, w, h);
    g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,200,140,.35)'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    const v = g.createRadialGradient(w / 2, h / 2, w * .3, w / 2, h / 2, w * .7);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,40,30,.35)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    return c.toDataURL('image/jpeg', .78);
  }

  /* ---------- camera ---------- */
  function updateCamera(dt) {
    const zSet = ZOOMS[game.settings.zoom] * (S.portrait ? .62 : 1);
    let tx, ty, tz;
    if (S.camOverride) { tx = S.camOverride.x; ty = S.camOverride.y; tz = S.camOverride.z * (S.portrait ? .7 : 1); }
    else {
      tz = zSet;
      tx = man.x + man.facing * (S.vw / tz) * .1 + man.vx * .25;
      ty = G.groundY(man.x);
    }
    S.cam.x = W.approach(S.cam.x, tx, S.camOverride ? 1.6 : 2.2, dt);
    S.cam.y = W.approach(S.cam.y, ty, 2.4, dt);
    S.cam.z = W.approach(S.cam.z, tz, 1.5, dt);
    const half = S.vw / S.cam.z / 2;
    S.cam.x = W.clamp(S.cam.x, half - 640, G.END + 320);
    S.camLift = S.cam.y - 430;
  }

  /* ---------- drawing ---------- */
  function drawLayer(id) {
    const L = G.layer(id), zl = 1 + (S.cam.z - 1) * L.p;
    const offX = S.cam.x * L.p, offY = 430 + (S.cam.y - 430) * L.py;
    S.layers[id].draw(ctx, offX, offY, zl, S.vw / 2, ANCHOR, S.vw);
    const under = G.under(S.M, id);
    if (under) {
      const yb = (L.y1 - offY) * zl + ANCHOR - 1;
      if (yb < 540) {
        ctx.fillStyle = under;
        if (id === 'main') { const xe = toScreen(G.END - 4, 0)[0]; ctx.fillRect(-2, yb, Math.max(0, xe + 2), 560 - yb); }
        else ctx.fillRect(-2, yb, S.vw + 4, 560 - yb);
      }
    }
  }
  function drawIcon(kind, x, y, s, a, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = W.rgba(col, a); ctx.fillStyle = W.rgba(col, a); ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'paw') { ctx.beginPath(); ctx.ellipse(0, 2.5, 4.2, 3.4, 0, 0, W.TAU); ctx.fill(); for (const [px, py] of [[-4.6, -2.4], [-1.6, -4.8], [1.6, -4.8], [4.6, -2.4]]) { ctx.beginPath(); ctx.arc(px, py, 1.6, 0, W.TAU); ctx.fill(); } }
    else if (kind === 'flame') { ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(-6, 2, -2, -3); ctx.quadraticCurveTo(-1, 0, 0, -6); ctx.quadraticCurveTo(6, -1, 4, 3); ctx.quadraticCurveTo(3, 6, 0, 6); ctx.stroke(); }
    else if (kind === 'eye') { ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(0, -6, 6, 0); ctx.quadraticCurveTo(0, 6, -6, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, W.TAU); ctx.fill(); }
    else if (kind === 'hand') { ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, W.TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -4.5); ctx.moveTo(5, -3.6); ctx.lineTo(4, -2.6); ctx.moveTo(-5, -3.6); ctx.lineTo(-4, -2.6); ctx.stroke(); }
    else if (kind === 'seat') { ctx.beginPath(); ctx.moveTo(-6, 4); ctx.quadraticCurveTo(0, -6, 6, 4); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 1.2, 1.5, 0, W.TAU); ctx.fill(); }
    ctx.restore();
  }
  function drawHints(t) {
    for (const tg of targets()) {
      if (!tg.show || S.cine) continue;
      const a = .55 + .3 * Math.sin(t * 3);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      W.paint.softEllipse(ctx, tg.x, tg.y, 22, 22, S.M.iso.glow, .25 * a);
      ctx.restore();
      ctx.strokeStyle = W.rgba('#fff4dc', .5 * a); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(tg.x, tg.y, 12 + Math.sin(t * 3) * 1.5, 0, W.TAU); ctx.stroke();
      drawIcon(tg.icon, tg.x, tg.y, .9, .95, '#fff6e6');
    }
  }
  function bubble(text, x, y, a) {
    ctx.save();
    ctx.font = '700 17px Caveat, cursive'; ctx.textAlign = 'center';
    ctx.globalAlpha = a;
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(40,24,40,.55)'; ctx.strokeText(text, x, y);
    ctx.fillStyle = '#fff8ec'; ctx.fillText(text, x, y);
    ctx.restore();
  }
  function drawCharacters(t) {
    const M = S.M;
    const anim = game.settings.anim;
    if (anim === 'drawn') {
      tick += 1;
      if (!drawnMan || S.t - (drawnMan.at || 0) >= 1 / 12) {
        drawnMan = W.copyPose(man.pose, W.MAN_KEYS); drawnMan.at = S.t;
        drawnDog = W.copyPose(dog.pose, W.DOG_KEYS);
        const r = W.rng((S.t * 12) | 0);
        boil = [(r() - .5) * .9, (r() - .5) * .9, (r() - .5) * .9, (r() - .5) * .9];
      }
    }
    const mp = anim === 'drawn' ? drawnMan : man.pose, dp = anim === 'drawn' ? drawnDog : dog.pose;
    const b = anim === 'drawn' ? boil : [0, 0, 0, 0];
    const P = W.MAN_PROPS[game.settings.props];
    // shadows
    W.paint.softEllipse(ctx, man.x, G.groundY(man.x) + 1, 30, 6, '#24142e', .35);
    if (!dog.hidden || dog.alpha > 0) W.paint.softEllipse(ctx, dog.x, G.groundY(dog.x) + 5, 30 * (dog.scale || 1), 5, '#24142e', .3 * (dog.alpha == null ? 1 : dog.alpha));
    const dogFirst = dog.state === 'hole' || dog.script; // in front of the tower but behind him then
    const drawD = () => {
      if ((dog.alpha == null ? 1 : dog.alpha) <= .01) return;
      ctx.save(); ctx.globalAlpha = dog.alpha == null ? 1 : dog.alpha;
      W.drawDog(ctx, dog.x + b[2], dog.y + (dogFirst ? 0 : 5) - (dog.lift || 0) + b[3], dp, { c: S.dogC, facing: dog.facing, rim: M.lightDir, rimCol: M.rim, scale: dog.scale || 1, t: anim === 'drawn' ? drawnMan.at : t, muddy: false });
      ctx.restore();
    };
    if (dogFirst) drawD();
    W.drawMan(ctx, man.x + b[0], man.y + b[1], mp, { P, c: S.manC, o: S.outfit, facing: man.facing, rim: M.lightDir, rimCol: M.rim, expr: man.expr, blink: man.blink, t });
    if (!dogFirst) drawD();
    // speech
    const headY = man.y - (P.thigh + P.shin + P.torso + P.head * 2.6) - 10;
    if (man.bubble) bubble(man.bubble.text, man.x + man.facing * 6, headY, Math.min(1, man.bubble.t * 3));
    if (dog.bubble && (dog.alpha == null || dog.alpha > .5)) bubble(dog.bubble.text, dog.x + dog.facing * 24, dog.y - 70, Math.min(1, dog.bubble.t * 3));
  }

  function renderWorld(t, dt) {
    const M = S.M;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(S.sky, 0, 0);
    ctx.setTransform(S.unit, 0, 0, S.unit, 0, 0);
    if (S.shake > 0) ctx.translate((Math.random() - .5) * S.shake * 8, (Math.random() - .5) * S.shake * 5);
    A.drawClouds(ctx, S, t);
    A.drawBirds(ctx, S, dt, t);
    drawLayer('far');
    A.drawMist(ctx, S, .06, 330, .5, t, 3);
    drawLayer('ruin');
    drawLayer('mid');
    A.drawMist(ctx, S, .2, 380, .8, t, 5);
    drawLayer('ffor');
    A.drawMist(ctx, S, .35, 412, .6, t, 7);
    drawLayer('val');
    A.drawValley(ctx, S, t);
    drawLayer('near');
    A.drawRays(ctx, S, t);
    drawLayer('main');
    // world-space layer
    ctx.save();
    ctx.translate(S.vw / 2, ANCHOR); ctx.scale(S.cam.z, S.cam.z); ctx.translate(-S.cam.x, -S.cam.y);
    A.drawMainBack(ctx, S, t);
    drawCharacters(t);
    A.drawFire(ctx, S, t);
    A.drawFrontGrass(ctx, S, t);
    A.drawButterflies(ctx, t);
    for (const d of S.dusts) { const k = d.t / d.life; ctx.fillStyle = W.rgba(d.col || M.ground.trailLight, .5 * (1 - k)); ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (1 + k * 2), 0, W.TAU); ctx.fill(); }
    A.drawParticles(ctx, S, t);
    drawHints(t);
    ctx.restore();
    A.drawFront(ctx, S);
  }

  function renderIris() {
    if (!S.iris) return;
    const v = S.iris.v;
    if (v <= 0.001) return;
    ctx.setTransform(S.unit, 0, 0, S.unit, 0, 0);
    let cx = S.vw / 2, cy = 300;
    if (S.scene === 'world') { const p = toScreen(G.TOWER.hole, G.LOW - 20); cx = p[0]; cy = p[1]; }
    const R = Math.hypot(S.vw, 540) * (1 - v);
    ctx.fillStyle = '#1d1628';
    ctx.beginPath(); ctx.rect(-10, -10, S.vw + 20, 560); ctx.arc(cx, cy, Math.max(0, R), 0, W.TAU, true); ctx.fill('evenodd');
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  function frame(now) {
    let dt = Math.min(.05, (now - last) / 1000); last = now;
    if (game.paused) dt = 0;
    S.t += dt; const t = S.t;
    S.wind = .5 + .5 * Math.sin(t * .13) * Math.sin(t * .31);
    S.shake = Math.max(0, S.shake - dt);
    if (S.iris) {
      S.iris.t += dt; const u = W.clamp(S.iris.t / S.iris.dur, 0, 1);
      S.iris.v = W.lerp(S.iris.from, S.iris.to, W.easeInOut(u));
      if (u >= 1) { const f = S.iris.done; S.iris.done = null; if (S.iris.to === 0) S.iris = null; if (f) f(); }
    }
    if (S.cine) S.cine.run(dt);
    if (S.scene === 'world') {
      updateMan(dt, t);
      dog.update(dt, t, man, S);
      A.updateButterflies(dt, t, dog);
      A.updateParticles(dt, S, t);
      for (let i = S.dusts.length - 1; i >= 0; i--) { const d = S.dusts[i]; d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.t > d.life) S.dusts.splice(i, 1); }
      if (S.started && !S.cine) checkRegions();
      updateCamera(dt);
      renderWorld(t, dt);
    } else {
      W.tower.update(dt, t);
      ctx.setTransform(S.unit, 0, 0, S.unit, 0, 0);
      W.tower.draw(ctx, S, t);
    }
    renderIris();
    W.audio.update(dt, S);
    requestAnimationFrame(frame);
  }

  /* ---------- saving ---------- */
  function snapshot() {
    return { x: Math.round(man.x), facing: man.facing, flags: S.flags, st: { stepsOpen: G.state.stepsOpen, fire: G.state.fire, dug: G.state.dug, bellFound: G.state.bellFound }, tower: { solved: W.tower.solved, bridge: W.tower.bridge, page: W.tower.pageFound }, alerted: dog.alerted };
  }
  function save() { W.store.set('progress', snapshot()); }
  function restore(p) {
    if (!p || typeof p.x !== 'number') return;
    Object.assign(S.flags, p.flags || {}); S.flags.regions = S.flags.regions || {};
    Object.assign(G.state, p.st || {});
    if (G.state.stepsOpen) G.state.steps = G.STEPS.n;
    if (p.tower) { W.tower.solved = !!p.tower.solved; W.tower.bridge = p.tower.bridge | 0; W.tower.pageFound = !!p.tower.page; }
    if (S.flags.towerDone) S.flags.towerSeen = true;
    dog.alerted = !!p.alerted;
    const lim = G.limits();
    man.x = W.clamp(p.x, lim[0], lim[1]); man.y = G.groundY(man.x); man.facing = p.facing || 1;
    dog.x = man.x - 60 * man.facing; dog.y = G.groundY(dog.x);
    S.cam.x = man.x + 100;  S.cam.y = man.y;
  }
  setInterval(() => { if (S.started) save(); }, 4000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.started) save(); });
  game.reset = function () {
    W.store.clear(); W.journal.reset();
    location.reload();
  };

  /* ---------- portrait nudge ---------- */
  let portraitOK = false;
  function rotateCheck() {
    const el = document.getElementById('rotate');
    if (S.portrait && !portraitOK) el.classList.add('show'); else el.classList.remove('show');
  }
  document.getElementById('btnPortrait').addEventListener('click', () => { portraitOK = true; rotateCheck(); });

  /* ---------- start ---------- */
  function begin() {
    document.getElementById('intro').classList.remove('show');
    document.getElementById('hud').classList.add('on');
    W.audio.on = game.settings.sound === 'on';
    W.audio.start();
    S.started = true;
    if (!S.flags.regions.trailhead) {
      S.flags.regions.trailhead = true;
      W.ui.title('Larkspur Valley', 'where the trail begins');
      setTimeout(() => { W.journal.record('trailhead', capture); }, 3200);
      setTimeout(() => W.ui.hint('Hold to the right of him to walk', 4), 1200);
    }
  }
  document.getElementById('btnBegin').addEventListener('click', begin);

  window.addEventListener('resize', () => { clearTimeout(game._rz); game._rz = setTimeout(resize, 120); });
  function boot(data) {
    restore(data && data.x != null ? data : W.store.get('progress', null));
    resize();
    // intro: he and Scout wait at the trailhead
    dog.set('sit'); dog.facing = 1;
    requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) try { hot.snapshot(() => snapshot()); } catch (e) { }
  const go = () => { if (hot && hot.ready) { try { hot.ready(boot); } catch (e) { boot({}); } } else boot(hot && hot.data || {}); };
  if (document.fonts && document.fonts.ready) { Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(go); } else go();
})(WW);
