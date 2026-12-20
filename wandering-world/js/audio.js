/* audio.js: a soft, synthesized soundscape. Wind, a creek that swells as you
   near it, birdsong by day, crickets at night, footsteps, a crackling fire,
   and a slow, sparse melody. No sound files needed. */
'use strict';
(function (W) {
  const AU = W.audio = { on: true, ctx: null, started: false };
  let master, wind, windGain, creek, creekGain, fireGain, musicBus, verb;
  let nextBird = 2, nextNote = 3, nextCrackle = 0;
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19]; // major pentatonic

  function noise(ctx, secs, brown) {
    const n = ctx.sampleRate * secs, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  }
  function loop(ctx, buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }

  AU.start = function () {
    if (AU.started) { if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      const ctx = AU.ctx = new C();
      AU.started = true;
      master = ctx.createGain(); master.gain.value = AU.on ? .8 : 0; master.connect(ctx.destination);
      // reverb from a decaying noise impulse
      verb = ctx.createConvolver();
      const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
      verb.buffer = ir;
      const vg = ctx.createGain(); vg.gain.value = .5; verb.connect(vg); vg.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = .5; musicBus.connect(master); musicBus.connect(verb);
      // wind
      wind = loop(ctx, noise(ctx, 4, true));
      const wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420;
      windGain = ctx.createGain(); windGain.gain.value = .12;
      wind.connect(wf); wf.connect(windGain); windGain.connect(master);
      // creek
      creek = loop(ctx, noise(ctx, 3, false));
      const cf = ctx.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 1700; cf.Q.value = .6;
      creekGain = ctx.createGain(); creekGain.gain.value = 0;
      creek.connect(cf); cf.connect(creekGain); creekGain.connect(master);
      fireGain = ctx.createGain(); fireGain.gain.value = 0; fireGain.connect(master);
    } catch (e) { AU.started = false; }
  };

  AU.setOn = function (v) {
    AU.on = v;
    if (master) master.gain.setTargetAtTime(v ? .8 : 0, AU.ctx.currentTime, .2);
  };

  function tone(freq, t0, dur, vol, type, dest) {
    const ctx = AU.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(.04, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(dest || master); o.start(t0); o.stop(t0 + dur + .05);
    return o;
  }
  function chirp(t0) {
    const ctx = AU.ctx, n = 2 + (Math.random() * 3 | 0), f = 2600 + Math.random() * 1800;
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = t0 + i * (.09 + Math.random() * .05);
      o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * (1.3 + Math.random() * .4), s + .06);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.025, s + .01); g.gain.exponentialRampToValueAtTime(.0001, s + .08);
      o.connect(g); g.connect(master); g.connect(verb); o.start(s); o.stop(s + .1);
    }
  }
  function burst(t0, dur, freq, q, vol, dest) {
    const ctx = AU.ctx, s = ctx.createBufferSource();
    s.buffer = AU._nb || (AU._nb = noise(ctx, 1, false));
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest || master); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .02);
  }

  AU.play = function (name) {
    if (!AU.started || !AU.ctx) return;
    const t = AU.ctx.currentTime;
    if (name === 'chime') { tone(784, t, 1.4, .05, 'sine', musicBus); tone(1175, t + .12, 1.6, .04, 'sine', musicBus); }
    else if (name === 'step') burst(t, .07, 900, 1.2, .05);
    else if (name === 'rumble') { burst(t, 1.6, 90, .7, .5); burst(t + .1, 1.2, 160, .8, .25); }
    else if (name === 'thunk') { tone(70, t, .35, .25, 'sine'); burst(t, .2, 300, 1, .2); }
    else if (name === 'woof') { const o = tone(320, t, .16, .08, 'triangle'); o.frequency.exponentialRampToValueAtTime(170, t + .14); burst(t, .12, 700, 2, .05); }
    else if (name === 'whistle') { const o = tone(1400, t, .5, .04, 'sine', musicBus); o.frequency.setValueAtTime(1300, t); o.frequency.linearRampToValueAtTime(1900, t + .18); o.frequency.linearRampToValueAtTime(1500, t + .4); }
    else if (name === 'ignite') { burst(t, .6, 500, .5, .3); }
    else if (name === 'pop') { tone(660, t, .12, .05, 'sine'); }
  };

  /* Called each frame with where we are */
  AU.update = function (dt, S) {
    if (!AU.started || !AU.ctx || !AU.on) return;
    const ctx = AU.ctx, t = ctx.currentTime;
    const x = S.man.x, B = W.world.BRIDGE;
    const dc = x < B[0] ? B[0] - x : x > B[1] ? x - B[1] : 0;
    creekGain.gain.setTargetAtTime(S.scene === 'tower' ? 0 : .09 * Math.max(0, 1 - dc / 700), t, .3);
    windGain.gain.setTargetAtTime(S.scene === 'tower' ? .04 : .08 + S.wind * .06 + (x > 3400 ? .05 : 0), t, .5);
    const fireNear = W.world.state.fire && Math.abs(x - W.world.FIRE) < 500 && S.scene !== 'tower';
    nextCrackle -= dt;
    if (fireNear && nextCrackle <= 0) { burst(t, .03 + Math.random() * .05, 2000 + Math.random() * 3000, 3, .08 * (1 - Math.abs(x - W.world.FIRE) / 500)); nextCrackle = .05 + Math.random() * .25; }
    nextBird -= dt;
    if (nextBird <= 0) {
      if (S.M.particles === 'fireflies') { for (let i = 0; i < 6; i++) tone(4200, t + i * .06, .03, .008, 'square'); nextBird = .8 + Math.random() * 1.6; }
      else if (S.scene !== 'tower') { chirp(t); nextBird = 3 + Math.random() * 6; }
      else nextBird = 2;
    }
    nextNote -= dt;
    if (nextNote <= 0) {
      const root = S.scene === 'tower' ? 220 : S.M.particles === 'fireflies' ? 196 : 262;
      const n = SCALE[(Math.random() * SCALE.length) | 0];
      const f = root * Math.pow(2, n / 12);
      tone(f, t, 3.2, .03, 'triangle', musicBus);
      if (Math.random() < .35) tone(f * 1.5, t + .6, 2.6, .018, 'sine', musicBus);
      nextNote = 2.2 + Math.random() * 3.4;
    }
  };
})(WW);
