/* sfx.js: all sound is generated. A light plucky tune that picks up during chases,
   wind and creek ambience, and snappy little effects. */
'use strict';
(function (W) {
  const AU = W.sfx = { on: true, music: true, ctx: null, intensity: 0, glide: 0, creek: 0, fire: 0, height: 0 };
  const PENT = [0, 2, 4, 7, 9];
  const ROOT = 62; // D
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const note = deg => { const o = Math.floor(deg / 5), k = ((deg % 5) + 5) % 5; return ROOT + o * 12 + PENT[k]; };

  function noiseBuf(ctx, secs, brown) {
    const n = ctx.sampleRate * secs, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  }

  AU.start = function () {
    if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = AU.ctx = new AC();
    AU.master = ctx.createGain(); AU.master.gain.value = AU.on ? .9 : 0; AU.master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(AU.master);
    AU.out = comp;
    AU.mus = ctx.createGain(); AU.mus.gain.value = AU.music ? .5 : 0; AU.mus.connect(comp);
    AU.fx = ctx.createGain(); AU.fx.gain.value = .8; AU.fx.connect(comp);
    // a small echo for plucks and bells
    const dl = ctx.createDelay(1); dl.delayTime.value = .27; const fb = ctx.createGain(); fb.gain.value = .28; const wet = ctx.createGain(); wet.gain.value = .3;
    dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(comp);
    AU.echo = dl;
    AU.white = noiseBuf(ctx, 2, false); AU.brown = noiseBuf(ctx, 3, true);
    const loop = (buf, type, f, q, g) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gg = ctx.createGain(); gg.gain.value = g; s.connect(fl); fl.connect(gg); gg.connect(comp); s.start(); return { g: gg, f: fl }; };
    AU.wind = loop(AU.brown, 'lowpass', 420, .5, .12);
    AU.gust = loop(AU.white, 'bandpass', 900, .7, 0);
    AU.creekL = loop(AU.white, 'bandpass', 2200, .6, 0);
    AU.fireL = loop(AU.white, 'highpass', 3000, .4, 0);
    AU.next = ctx.currentTime + .2; AU.step = 0; AU.deg = 5;
  };
  AU.setOn = function (v) { AU.on = v; if (AU.master) AU.master.gain.setTargetAtTime(v ? .9 : 0, AU.ctx.currentTime, .05); };
  AU.setMusic = function (v) { AU.music = v; if (AU.mus) AU.mus.gain.setTargetAtTime(v ? .5 : 0, AU.ctx.currentTime, .2); };

  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function tone(f, t, d, vol, type, dest, a, glideTo) {
    const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + d);
    env(g, t, a || .005, vol, d); o.connect(g); g.connect(dest || AU.fx); o.start(t); o.stop(t + d + .05);
    return g;
  }
  function burst(t, d, f, q, vol, type, dest, fTo) {
    const c = AU.ctx, s = c.createBufferSource(); s.buffer = AU.white;
    const fl = c.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (fTo) fl.frequency.exponentialRampToValueAtTime(fTo, t + d);
    const g = c.createGain(); env(g, t, .004, vol, d);
    s.connect(fl); fl.connect(g); g.connect(dest || AU.fx); s.start(t, Math.random()); s.stop(t + d + .05);
  }

  /* ---------- Music: a little generative pluck band ---------- */
  function pluck(f, t, vol, d) {
    const g = tone(f, t, d || .5, vol, 'triangle', AU.mus, .004);
    tone(f * 2, t, (d || .5) * .5, vol * .25, 'sine', AU.mus, .003);
    if (Math.random() < .5) { const e = AU.ctx.createGain(); e.gain.value = .5; g.connect(e); e.connect(AU.echo); }
  }
  const PROG = [[0, 2, 4], [-2, 0, 2], [1, 3, 5], [-1, 1, 3]];
  AU.tick = function () {
    if (!AU.ctx || !AU.music) { if (AU.ctx) AU.next = Math.max(AU.next, AU.ctx.currentTime); return; }
    const c = AU.ctx, I = AU.intensity;
    const spb = 60 / (92 + I * 34) / 2; // eighth notes
    while (AU.next < c.currentTime + .25) {
      const t = AU.next, st = AU.step, bar = Math.floor(st / 8) % 4, beat = st % 8;
      const chord = PROG[bar];
      if (beat === 0 || beat === 4) tone(hz(note(chord[0]) - 24), t, .5, .16, 'triangle', AU.mus, .01);
      if (beat === 6 && I > .3) tone(hz(note(chord[1]) - 24), t, .25, .1, 'triangle', AU.mus, .01);
      if (beat === 2 || beat === 6) { pluck(hz(note(chord[1]) - 12), t, .045, .3); pluck(hz(note(chord[2]) - 12), t + .01, .04, .3); }
      // melody: a gentle random walk that leans on chord tones
      const rest = I > .5 ? .25 : .5;
      if (Math.random() > rest || beat === 0) {
        AU.deg += [-2, -1, -1, 0, 1, 1, 2][(Math.random() * 7) | 0];
        if (beat === 0) AU.deg = chord[(Math.random() * 3) | 0] + 5;
        AU.deg = W.clamp(AU.deg, 2, 11);
        pluck(hz(note(AU.deg)), t, .07, .45);
      }
      // percussion when things get lively
      if (I > .2) {
        if (beat % 2 === 1) burst(t, .05, 7000, 1, .05 * I, 'highpass', AU.mus);
        if (beat === 0 || beat === 4) { tone(110, t, .18, .25 * I, 'sine', AU.mus, .002, 45); }
        if (beat === 4 && I > .6) burst(t, .12, 1800, .8, .12 * I, 'bandpass', AU.mus);
      }
      AU.next += spb; AU.step++;
    }
  };

  /* ---------- Ambience follows the scene ---------- */
  AU.ambience = function () {
    if (!AU.ctx) return;
    const t = AU.ctx.currentTime;
    AU.wind.g.gain.setTargetAtTime(.08 + AU.height * .14, t, .5);
    AU.gust.g.gain.setTargetAtTime(AU.glide * .16, t, .12);
    AU.gust.f.frequency.setTargetAtTime(600 + AU.glide * 900, t, .2);
    AU.creekL.g.gain.setTargetAtTime(AU.creek * .05, t, .4);
    AU.fireL.g.gain.setTargetAtTime(AU.fire * .025 * (Math.random() < .3 ? 2 : 1), t, .05);
  };

  /* ---------- Effects ---------- */
  const T = () => AU.ctx.currentTime;
  const fx = {
    jump() { const t = T(); tone(420, t, .12, .12, 'square', null, .003, 820); },
    flip() { const t = T(); tone(520, t, .16, .1, 'triangle', null, .003, 1250); burst(t, .18, 1500, 1.5, .06, 'bandpass', null, 4000); },
    land() { const t = T(); burst(t, .06, 500, 1, .08, 'lowpass'); },
    step() { const t = T(); burst(t, .025, 1400, 2, .025); },
    pickup(combo) { const t = T(), d = Math.min(combo, 12); const f = hz(note(5 + d)); tone(f, t, .14, .09, 'sine'); tone(f * 2, t + .03, .1, .04, 'sine'); },
    golden() { const t = T(); [0, 2, 4, 5, 7].forEach((d, i) => { tone(hz(note(7 + d)), t + i * .07, .5, .09, 'triangle'); tone(hz(note(12 + d)), t + i * .07, .3, .03, 'sine'); }); },
    shoot() { const t = T(); tone(180, t, .12, .14, 'triangle', null, .002, 90); burst(t, .08, 2500, 2, .06); },
    empty() { const t = T(); tone(240, t, .05, .06, 'square'); },
    hit() { const t = T(); tone(300, t, .08, .14, 'square', null, .002, 140); burst(t, .07, 1200, 1, .1); },
    bell() { const t = T(); [1, 2.76, 5.4].forEach((m, i) => tone(784 * m, t, 1.6 - i * .4, .09 / (i + 1), 'sine', null, .002)); },
    bigbell() { const t = T(); [1, 2.4, 3.9, 5.2].forEach((m, i) => tone(196 * m, t, 3.2 - i * .6, .2 / (i + 1), 'sine', null, .003)); },
    boing() { const t = T(); tone(180, t, .3, .16, 'sine', null, .004, 640); tone(90, t, .2, .1, 'triangle', null, .004, 300); },
    splash() { const t = T(); burst(t, .35, 1200, .6, .2, 'lowpass', null, 300); burst(t + .05, .25, 3000, 1, .08); },
    caw() { const t = T(); for (let i = 0; i < 2; i++) { tone(520, t + i * .17, .13, .07, 'sawtooth', null, .01, 380); burst(t + i * .17, .12, 1400, 3, .06); } },
    screech() { const t = T(); tone(1800, t, .6, .07, 'sawtooth', null, .03, 900); burst(t, .5, 3000, 4, .06); },
    bark() { const t = T(); tone(300, t, .09, .14, 'sawtooth', null, .004, 180); burst(t, .08, 900, 2, .1); },
    whoosh() { const t = T(); burst(t, .35, 600, 1.2, .14, 'bandpass', null, 2400); },
    steal() { const t = T(); tone(700, t, .1, .08, 'square', null, .003, 300); tone(500, t + .1, .14, .07, 'square', null, .003, 200); },
    checkpoint() { const t = T(); [0, 2, 4].forEach((d, i) => tone(hz(note(5 + d)), t + i * .08, .3, .07, 'triangle')); },
    hurt() { const t = T(); tone(600, t, .2, .1, 'triangle', null, .003, 200); },
    win() { const t = T(); [0, 2, 4, 5, 7, 9, 10].forEach((d, i) => { tone(hz(note(5 + d)), t + i * .12, .8, .08, 'triangle'); }); tone(hz(note(0) - 12), t, 2, .12, 'triangle'); },
    snap() { const t = T(); burst(t, .3, 400, .8, .25, 'lowpass', null, 120); tone(90, t, .4, .2, 'sine', null, .005, 40); },
    rustle() { const t = T(); burst(t, .25, 2600, .7, .12, 'bandpass', null, 5200); burst(t + .05, .18, 1500, .8, .06); },
    pop() { const t = T(); tone(900, t, .06, .06, 'sine', null, .002, 1600); }
  };
  AU.play = function (k, a) { if (!AU.ctx || !AU.on) return; try { fx[k](a); } catch (e) { /* ignore */ } };
})(WW);
