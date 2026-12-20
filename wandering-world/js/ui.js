/* ui.js: the paper-and-ink interface around the world: titles, toasts,
   the journal, the Studio panel and the character sheet. */
'use strict';
(function (W) {
  const U = W.ui = {};
  const $ = id => document.getElementById(id);

  let toastT = null, titleT = null, hintT = null;
  U.toast = function (text) {
    const el = $('toast'); el.textContent = text; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2800);
  };
  U.title = function (t, s) {
    const el = $('title-card'); el.querySelector('.t').textContent = t; el.querySelector('.s').textContent = s || '';
    el.classList.add('on'); clearTimeout(titleT); titleT = setTimeout(() => el.classList.remove('on'), 3600);
  };
  U.hint = function (text, secs) {
    const el = $('hint'); el.textContent = text; el.classList.add('on');
    clearTimeout(hintT); hintT = setTimeout(() => el.classList.remove('on'), (secs || 3) * 1000);
  };
  U.journalDot = on => $('journalDot').classList.toggle('on', on);

  U.open = function (id) { $(id).classList.add('show'); W.game.paused = id !== 'rotate'; };
  U.close = function (id) { $(id).classList.remove('show'); W.game.paused = false; };
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => U.close(b.dataset.close)));
  ['journal', 'studio', 'sheet'].forEach(id => $(id).addEventListener('pointerdown', e => { if (e.target.id === id) U.close(id); }));

  /* Paper grain, painted once and composited by CSS */
  (function grain() {
    const c = W.canvas(256, 256), g = c.getContext('2d'), d = g.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = 200 + Math.random() * 55; d.data[i] = v; d.data[i + 1] = v * .97; d.data[i + 2] = v * .92; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
    g.globalAlpha = .08; g.strokeStyle = '#8a7060';
    for (let i = 0; i < 160; i++) { g.beginPath(); const x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); g.lineTo(x + Math.random() * 30 - 15, y + Math.random() * 6 - 3); g.stroke(); }
    $('grain').style.backgroundImage = 'url(' + c.toDataURL() + ')';
  })();

  /* ---------- Studio ---------- */
  const OPTS = {
    optMood: { key: 'mood', items: () => Object.keys(W.MOODS).map(k => [k, W.MOODS[k].name]) },
    optZoom: { key: 'zoom', items: () => [['near', 'Close'], ['medium', 'Medium'], ['wide', 'Wide']] },
    optProps: { key: 'props', items: () => Object.keys(W.MAN_PROPS).map(k => [k, W.MAN_PROPS[k].name]) },
    optOutfit: { key: 'outfit', items: () => Object.keys(W.OUTFITS).map(k => [k, W.OUTFITS[k].name]) },
    optAnim: { key: 'anim', items: () => [['smooth', 'Smooth'], ['drawn', 'Hand-drawn (12 fps)']] },
    optSound: { key: 'sound', items: () => [['on', 'On'], ['off', 'Off']] }
  };
  U.buildStudio = function () {
    for (const id in OPTS) {
      const o = OPTS[id], box = $(id); box.textContent = '';
      for (const [v, label] of o.items()) {
        const b = document.createElement('button'); b.textContent = label; b.dataset.v = v;
        b.className = W.game.settings[o.key] === v ? 'on' : '';
        b.addEventListener('click', () => { W.game.setOption(o.key, v); U.buildStudio(); });
        box.appendChild(b);
      }
    }
  };
  $('btnStudio').addEventListener('click', () => { U.buildStudio(); U.open('studio'); });
  $('btnJournal').addEventListener('click', () => { W.journal.render(); U.journalDot(false); U.open('journal'); });
  $('btnSheet').addEventListener('click', () => { U.close('studio'); U.open('sheet'); W.game.paused = true; sheetStart(); });
  $('btnReset').addEventListener('click', () => {
    const b = $('btnReset');
    if (b.dataset.armed) { W.game.reset(); U.close('studio'); b.textContent = 'Start over'; delete b.dataset.armed; return; }
    b.dataset.armed = '1'; b.textContent = 'Tap again to confirm';
    setTimeout(() => { b.textContent = 'Start over'; delete b.dataset.armed; }, 3000);
  });

  /* ---------- Character sheet: every pose, animating ---------- */
  let sheetRAF = 0;
  function sheetStart() {
    cancelAnimationFrame(sheetRAF);
    const cv = $('sheetCanvas'), ctx = cv.getContext('2d');
    const t0 = performance.now();
    const man = [['Idle', 'idle', 'neutral'], ['Walk', 'walk', 'neutral'], ['Run', 'run', 'smile'], ['Look up', 'lookUp', 'curious'], ['Kneel', 'kneel', 'smile'], ['Sit', 'sitGround', 'content'], ['Coffee', 'seat', 'content'], ['Surprised', 'idle', 'surprised']];
    const dogs = ['stand', 'trot', 'run', 'sniff', 'sit', 'lie', 'sleep', 'alert', 'dig', 'bark', 'happy', 'tug'];
    const frame = now => {
      if (!$('sheet').classList.contains('show')) { W.game.paused = false; return; }
      const t = (now - t0) / 1000;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const G = W.game, s = Math.min(w / 860, h / 520);
      ctx.save(); ctx.translate(Math.max(0, (w - 860 * s) / 2), 0); ctx.scale(s, s);
      ctx.fillStyle = '#3b2e2a'; ctx.font = '600 26px Fraunces, Georgia, serif'; ctx.fillText('The wanderer & Scout', 24, 40);
      ctx.font = '600 18px Caveat, cursive'; ctx.fillStyle = '#6b5850';
      ctx.fillText('Character sheet: every pose is drawn live from the same rig, so animation stays on-model.', 24, 64);
      const opts = { P: W.MAN_PROPS[G.settings.props], c: W.MAN, o: W.OUTFITS[G.settings.outfit], facing: 1, rim: 1, rimCol: '#ffd59a', t };
      man.forEach(([label, k, ex], i) => {
        const x = 70 + i * 102, y = 230;
        let p;
        if (k === 'walk') p = W.MAN_POSES.walk(t * 6, 85); else if (k === 'run') p = W.MAN_POSES.walk(t * 9, 200);
        else if (k === 'seat') { p = W.MAN_POSES.seat(t, 18); p.mug = 1; } else p = W.MAN_POSES[k](t);
        ctx.fillStyle = 'rgba(120,90,60,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 30, 4, 0, 0, W.TAU); ctx.fill();
        if (k === 'seat') { ctx.fillStyle = '#8a7a70'; W.roundRect(ctx, x - 26, y - 18, 40, 20, 6); ctx.fill(); }
        W.drawMan(ctx, x, y, p, Object.assign({}, opts, { expr: ex, blink: (t % 3.2) > 3.05 ? 1 : 0 }));
        ctx.fillStyle = '#3b2e2a'; ctx.font = '600 19px Caveat, cursive'; ctx.textAlign = 'center'; ctx.fillText(label, x, y + 26); ctx.textAlign = 'left';
      });
      dogs.forEach((k, i) => {
        const x = 64 + (i % 6) * 136, y = 350 + Math.floor(i / 6) * 120;
        let p = k === 'trot' ? W.DOG_POSES.trot(t * 9, 120) : k === 'run' ? W.DOG_POSES.run(t * 12) : W.DOG_POSES[k](t);
        ctx.fillStyle = 'rgba(120,90,60,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 40, 4, 0, 0, W.TAU); ctx.fill();
        W.drawDog(ctx, x, y, p, { c: W.DOGC, facing: 1, rim: 1, rimCol: '#ffd59a', t });
        ctx.fillStyle = '#3b2e2a'; ctx.font = '600 19px Caveat, cursive'; ctx.textAlign = 'center'; ctx.fillText(k[0].toUpperCase() + k.slice(1), x, y + 26); ctx.textAlign = 'left';
      });
      ctx.restore();
      sheetRAF = requestAnimationFrame(frame);
    };
    sheetRAF = requestAnimationFrame(frame);
  }
})(WW);
