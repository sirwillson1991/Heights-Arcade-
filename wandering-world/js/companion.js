/* companion.js: Scout's mind. A small state machine that gives him opinions:
   he runs ahead and waits, sniffs things (sometimes refusing to leave), chases
   butterflies, freezes at deer, digs, naps when you rest, and finds the tower door. */
'use strict';
(function (W) {
  const G = W.world;
  const dog = W.dog = {
    x: G.START - 60, y: G.LOW, vx: 0, vy: 0, air: false, facing: 1, state: 'follow', st: 0,
    pose: null, phase: 0, target: null, sniffed: {}, wait: 0, alpha: 1, scale: 1, hidden: false,
    script: null, chaseB: null, alerted: false, bubble: null, mud: 0, idleT: 0, stubborn: false
  };
  dog.pose = W.DOG_POSES.stand(0);
  const WALK = 70, TROT = 140, RUN = 265;

  dog.say = function (text, dur) { dog.bubble = { text, t: dur || 1.4 }; };
  dog.set = function (s) { if (dog.state !== s) { dog.state = s; dog.st = 0; } };

  /* Called every frame from the game loop */
  dog.update = function (dt, t, man, S) {
    dog.st += dt;
    if (dog.bubble) { dog.bubble.t -= dt; if (dog.bubble.t <= 0) dog.bubble = null; }
    let goal = null, speed = 0, pose = null;
    const dx = man.x - dog.x, dist = Math.abs(dx);
    const manMoving = Math.abs(man.vx) > 20;
    const lim = G.limits();

    if (dog.script) { // a cutscene is steering him
      const r = dog.script(dt, t);
      goal = r.goal; speed = r.speed || 0; pose = r.pose;
    } else {
      switch (dog.state) {
        case 'follow': {
          const side = man.facing;
          const off = manMoving ? -side * 58 : (dog.x < man.x ? -48 : 48);
          goal = man.x + off;
          speed = Math.abs(goal - dog.x) > 160 ? RUN : Math.max(Math.abs(man.vx) * 1.05, Math.abs(goal - dog.x) > 30 ? TROT * .8 : 0);
          if (!manMoving) { dog.idleT += dt; } else dog.idleT = 0;
          if (!manMoving && dog.idleT > 1.6 && Math.abs(goal - dog.x) < 30) dog.set('sit');
          if (manMoving && Math.abs(man.vx) < 150 && dog.st > 4 && Math.random() < dt * .18) { dog.set('ahead'); dog.aheadX = man.x + man.facing * (230 + Math.random() * 80); }
          pickSniff(man, S);
          maybeChase(man);
          if (dog.state === 'follow') maybeAlert(S);
          break;
        }
        case 'ahead': {
          goal = W.clamp(dog.aheadX, lim[0], lim[1]);
          speed = RUN * .9;
          if (Math.abs(goal - dog.x) < 8) { dog.set('wait'); }
          if (Math.sign(dog.aheadX - man.x) !== man.facing && manMoving) dog.set('follow');
          break;
        }
        case 'wait': { // sitting, looking back, tail going
          goal = dog.x; dog.facing = Math.sign(man.x - dog.x) || 1;
          pose = W.DOG_POSES.sit(t); pose.wag = 1;
          if (dist < 70 || dog.st > 7) dog.set('follow');
          if (Math.sign(dog.x - man.x) !== man.facing && manMoving) dog.set('follow');
          break;
        }
        case 'sniff': case 'dig': case 'drink': {
          const sp = dog.target;
          goal = sp.x - 18 * (dog.x < sp.x ? 1 : -1);
          if (Math.abs(goal - dog.x) > 6) { speed = TROT; dog.st = 0; break; }
          dog.facing = sp.x >= dog.x ? 1 : -1;
          if (dog.state === 'dig') {
            pose = W.DOG_POSES.dig(t);
            if (dog.st > .5 && Math.random() < dt * 5) S.dust(dog.x + dog.facing * 22, dog.y - 2, 1);
            if (dog.st > 3.2) { G.state.dug = true; dog.sniffed[sp.id] = 1e9; dog.say('!', 1); S.onDug(); dog.set('proud'); }
          } else {
            pose = W.DOG_POSES.sniff(t);
            const dur = dog.stubborn ? 6.5 : 2.4;
            if (dog.st > dur || (!dog.stubborn && dist > 260) || dist > 480) { dog.set('follow'); }
          }
          break;
        }
        case 'proud': { // sitting by the thing he dug up
          goal = dog.x; pose = W.DOG_POSES.sit(t); pose.wag = 1; pose.mouth = .7;
          dog.facing = Math.sign(man.x - dog.x) || 1;
          if (G.state.bellFound || dog.st > 12) dog.set('follow');
          break;
        }
        case 'hole': { // he has found the way in
          const hx = G.TOWER.hole;
          goal = hx - 6;
          if (Math.abs(goal - dog.x) > 6) { speed = TROT; break; }
          const cyc = dog.st % 4.6;
          if (cyc < 1.8) { pose = W.DOG_POSES.sniff(t); dog.facing = 1; }
          else if (cyc < 2.8) { pose = W.DOG_POSES.bark(t); if (cyc < 1.9 && !dog.bubble) dog.say('Woof!', .9); }
          else { pose = W.DOG_POSES.lookBack(t); dog.facing = 1; }
          if (!S.flags.towerSeen && dog.st > 1) S.onHoleFound();
          if (dist > 700) dog.set('follow');
          break;
        }
        case 'chase': {
          const b = dog.chaseB;
          goal = b.x; speed = RUN;
          if (Math.abs(b.x - dog.x) < 30 && !dog.air && Math.random() < dt * 2.5) { dog.vy = -300; dog.air = true; }
          if (dog.st > 3.4) { dog.set('follow'); S.onButterfly(); }
          break;
        }
        case 'alert': {
          goal = dog.x; pose = W.DOG_POSES.alert(t); dog.facing = 1;
          if (dog.st > 3.2) dog.set('follow');
          break;
        }
        case 'sit': {
          goal = dog.x; pose = W.DOG_POSES.sit(t);
          dog.facing = Math.sign(man.x - dog.x) || dog.facing;
          if (man.mode === 'rest' || man.mode === 'seat') { if (dog.st > 2) dog.set('lie'); }
          else if (dog.st > 9) dog.set('lie');
          if (manMoving) dog.set('follow');
          maybeAlert(S);
          break;
        }
        case 'lie': {
          goal = dog.x; pose = W.DOG_POSES.lie(t);
          if (dog.st > (man.mode === 'free' ? 7 : 3)) dog.set('sleep');
          if (manMoving) dog.set('follow');
          break;
        }
        case 'sleep': {
          goal = dog.x; pose = W.DOG_POSES.sleep(t);
          if (!dog.bubble && Math.random() < dt * .4) dog.say('z', 1.6);
          if (manMoving) dog.set('stretch');
          break;
        }
        case 'stretch': {
          goal = dog.x; pose = W.DOG_POSES.lie(t); pose.neck = 1; pose.mouth = 1; pose.eyes = 0;
          if (dog.st > .6) dog.set('follow');
          break;
        }
        case 'come': {
          goal = man.x + man.facing * 34; speed = RUN;
          if (Math.abs(goal - dog.x) < 10) { dog.set('happy'); }
          break;
        }
        case 'happy': {
          goal = dog.x; pose = W.DOG_POSES.happy(t); dog.facing = Math.sign(man.x - dog.x) || 1;
          if (dog.st > 1.8) dog.set('follow');
          break;
        }
        case 'pet': {
          goal = man.x + man.facing * 30;
          if (Math.abs(goal - dog.x) > 5) { speed = TROT; break; }
          pose = W.DOG_POSES.pet(t); dog.facing = -man.facing;
          if (man.mode !== 'kneel') dog.set('happy');
          break;
        }
        case 'fire': { // curled up by the campfire
          goal = G.FIRE - 64;
          if (Math.abs(goal - dog.x) > 5) { speed = TROT; break; }
          dog.facing = 1;
          pose = dog.st > 6 ? W.DOG_POSES.sleep(t) : W.DOG_POSES.lie(t);
          if (dog.st > 6 && !dog.bubble && Math.random() < dt * .3) dog.say('z', 1.6);
          if (man.mode !== 'seat') dog.set('follow');
          break;
        }
        case 'overlook': {
          goal = G.SEAT - 44;
          if (Math.abs(goal - dog.x) > 5) { speed = TROT; break; }
          dog.facing = 1;
          pose = dog.st > 7 ? W.DOG_POSES.lie(t) : W.DOG_POSES.sit(t);
          if (dog.st < 7) pose.neck = .9;
          if (man.mode !== 'seat') dog.set('follow');
          break;
        }
      }
    }

    // move
    if (goal != null) goal = W.clamp(goal, lim[0] - 30, lim[1] + 10);
    let tv = 0;
    if (goal != null && speed > 0) {
      const d = goal - dog.x;
      tv = Math.sign(d) * Math.min(speed, Math.abs(d) * 4);
    }
    dog.vx = W.approach(dog.vx, tv, 6, dt);
    dog.x += dog.vx * dt;
    if (Math.abs(dog.vx) > 12 && !pose) dog.facing = dog.vx > 0 ? 1 : -1;
    const gy = G.groundY(dog.x);
    if (dog.air) {
      dog.vy += 1100 * dt; dog.y += dog.vy * dt;
      if (dog.y >= gy && dog.vy > 0) { dog.y = gy; dog.air = false; dog.vy = 0; }
    } else dog.y = W.approach(dog.y, gy, 18, dt);

    // pick a gait if nothing else chose a pose
    const spd = Math.abs(dog.vx);
    if (!pose) {
      if (dog.air) pose = W.DOG_POSES.hop(dog.vy);
      else if (spd < 8) pose = W.DOG_POSES.stand(t);
      else if (spd < 175) { dog.phase += dt * spd / 36 * W.TAU / 2.1; pose = W.DOG_POSES.trot(dog.phase, spd); }
      else { dog.phase += dt * spd / 70 * W.TAU / 1.1; pose = W.DOG_POSES.run(dog.phase); }
    }
    dog.targetPose = pose;
    W.blendDog(dog.pose, pose, dog.air ? 14 : 11, dt);
  };

  function pickSniff(man, S) {
    if (dog.st < 1.2) return;
    for (const sp of G.sniffs) {
      const key = sp.id || sp.x;
      const ahead = (sp.x - man.x) * man.facing;
      if (sp.kind === 'hole') {
        if (!S.flags.towerDone && man.x > 2700 && Math.abs(sp.x - dog.x) < 520) { dog.target = sp; dog.set('hole'); return; }
        continue;
      }
      if (sp.kind === 'dig') {
        if (!G.state.dug && Math.abs(sp.x - man.x) < 260) { dog.target = sp; dog.set('dig'); return; }
        continue;
      }
      const last = dog.sniffed[key] || -99;
      if (S.t - last < 40) continue;
      if (ahead > -30 && ahead < 220 && Math.abs(sp.x - dog.x) < 260 && Math.random() < .5) {
        dog.sniffed[key] = S.t; dog.target = sp; dog.stubborn = Math.random() < .3;
        dog.set(sp.kind === 'drink' ? 'drink' : 'sniff');
        if (dog.stubborn) dog.say('sniff sniff', 1.6);
        return;
      }
      dog.sniffed[key] = S.t - 30; // don't re-roll every frame
    }
  }
  function maybeChase(man) {
    if (dog.st < 2 || Math.random() > .012) return;
    for (const b of W.ambient.butterflies) {
      if (Math.abs(b.x - dog.x) < 220 && b.flee < .2) { dog.chaseB = b; dog.set('chase'); return; }
    }
  }
  function maybeAlert(S) {
    if (dog.alerted || dog.st < 1) return;
    if (S.deerVisible()) { dog.alerted = true; dog.set('alert'); S.onDeer(); }
  }
  dog.maybeAlert = maybeAlert;
})(WW);
