// Heights Arcade: floating islands lobby (flat pastel). Draws the sky and islands on a canvas.
// Usage: const L = HA_LOBBY(canvas, {islands, onPick, onBack}); L.select(id); L.clear(); L.pause(true|false)
window.HA_LOBBY = function (cv, opt) {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = { grass: '#a8e6a1', grassD: '#7fcf95', rock: '#f3c2ab', rockD: '#d99b92', tree: '#6cc79c', cone: '#d79c8f', wall: '#fff6e6' };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, f) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
  const SKY = [[0, '#0b1033', '#27306a'], [5, '#141a48', '#4a3f7e'], [6.5, '#4f6bc4', '#f6a58c'], [8, '#5fb2f0', '#ffe0b0'], [12, '#3f9fee', '#c4ecff'], [16.5, '#4d96e6', '#ffe1a6'], [18.5, '#5a4fa8', '#ff9a6b'], [20, '#1d2058', '#7a4a86'], [21.5, '#0d1238', '#2b2c66'], [24, '#0b1033', '#27306a']];
  const skyCols = h => { for (let i = 0; i < SKY.length - 1; i++) { const a = SKY[i], b = SKY[i + 1]; if (h >= a[0] && h <= b[0]) { const f = (h - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], f), mix(a[2], b[2], f)]; } } return [SKY[0][1], SKY[0][2]]; };
  const nightOf = h => h < 5 || h > 21 ? 1 : h < 7 ? 1 - (h - 5) / 2 : h > 19 ? (h - 19) / 2 : 0;
  let N = 0, HOUR = 12;
  const k = c => N > 0 ? mix(c, '#1b2150', N * .5) : c;
  const glow = () => 'rgba(255,214,120,' + (.35 + N * .65) + ')';
  const circ = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, 7); c.fillStyle = col; c.fill(); };
  const ell = (c, x, y, rx, ry, col) => { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, 7); c.fillStyle = col; c.fill(); };
  const poly = (c, pts, col) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = col; c.fill(); };
  const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

  function cloud(c, x, y, s) {
    const col = N > 0 ? mix('#ffffff', '#5a5f9a', N * .7) : '#ffffff';
    circ(c, x - s * .45, y, s * .38, col); circ(c, x, y - s * .2, s * .5, col); circ(c, x + s * .45, y, s * .36, col); rect(c, x - s * .45, y, s * .9, s * .38, col);
  }
  function sky(c, w, h, t, off) {
    const [a, b] = skyCols(HOUR); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (N > 0) { for (let i = 0; i < 90; i++) { const sx = ((i * 137.1) % w + w) % w, sy = ((i * 71.7 - off * .1) % h + h) % h; c.globalAlpha = N * (.4 + .6 * Math.abs(Math.sin(t * 1.5 + i))); rect(c, sx, sy, 2, 2, '#fff'); } c.globalAlpha = 1; }
    const m = Math.min(w, h);
    if (HOUR > 5.5 && HOUR < 20) { const f = (HOUR - 5.5) / 14.5, sx = w * (.1 + .8 * f), sy = h * (.4 - .3 * Math.sin(f * Math.PI)); circ(c, sx, sy, m * .09, 'rgba(255,240,190,.35)'); circ(c, sx, sy, m * .05, HOUR > 17 || HOUR < 7.5 ? '#ffb36b' : '#fff3b0'); }
    if (N > .3) { const f = ((HOUR + 24 - 20) % 24) / 9, mx = w * (.15 + .7 * f), my = h * (.35 - .25 * Math.sin(f * Math.PI)); c.globalAlpha = N; circ(c, mx, my, m * .04, '#f4f1d8'); circ(c, mx + m * .018, my - 3, m * .035, mix(a, b, .3)); c.globalAlpha = 1; }
    for (let i = 0; i < 5; i++) { const sp = 4 + i * 3, x = ((i * w * .41 + t * sp) % (w + 240)) - 120, y = (((h * (.1 + i * .19) - off * .3 * (i + 1) / 5) % h) + h) % h; cloud(c, x, y, m * (.08 + .03 * (i % 2))); }
  }
  function waterfall(c, x, y, w, L, t) {
    const g = c.createLinearGradient(0, y, 0, y + L); g.addColorStop(0, 'rgba(225,246,255,.95)'); g.addColorStop(1, 'rgba(225,246,255,0)'); c.fillStyle = g; c.fillRect(x - w / 2, y, w, L);
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) { const o = (t * w * 4 + i * L / 3) % L; c.globalAlpha = 1 - o / L; c.fillRect(x - w / 2 + i * w / 3 + w * .08, y + o, Math.max(1, w * .14), L * .12); } c.globalAlpha = 1;
  }
  function tree(c, x, y, s) { rect(c, x - s * .12, y - s * .5, s * .24, s * .55, k('#8a5a3c')); circ(c, x, y - s * .9, s * .55, k(P.tree)); circ(c, x - s * .15, y - s * 1.05, s * .22, k(mix(P.tree, '#ffffff', .25))); }
  function base(c, x, y, r, t) {
    const ry = r * .36, lip = ry * .42, ty = y + lip;
    c.beginPath(); c.moveTo(x - r, ty); c.bezierCurveTo(x - r * .85, ty + r * .55, x - r * .35, ty + r * .6, x - r * .05, ty + r * 1.05); c.lineTo(x + r * .08, ty + r * .85); c.bezierCurveTo(x + r * .35, ty + r * .65, x + r * .85, ty + r * .45, x + r, ty); c.closePath();
    c.fillStyle = k(P.rock); c.fill(); c.save(); c.clip(); rect(c, x + r * .12, ty, r, r * 1.2, k(P.rockD)); c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 1; i < 4; i++) c.fillRect(x - r, ty + i * r * .2, r * 2, r * .035); c.restore();
    ell(c, x, ty, r, ry, k(P.grassD)); waterfall(c, x + r * .42, y + ry * .85, r * .12, r * 1.5, t);
    ell(c, x, y, r, ry, k(P.grass)); ell(c, x - r * .2, y - ry * .18, r * .55, ry * .45, k(mix(P.grass, '#ffffff', .18)));
  }
  const TREES = { hangar: [[-.8, .02, .1], [.78, .14, .08]], summit: [[-.76, .06, .1], [.72, .12, .09]], balloons: [[-.76, .06, .1], [.74, .12, .09]], home: [[-.68, .05, .15], [.66, 0, .13], [-.45, .2, .11]], volcano: [[-.72, .08, .11], [.7, .1, .1]], farm: [[-.78, 0, .11], [-.6, .18, .09]], cafe: [[.62, -.05, .12], [-.75, .1, .1]], bowling: [[-.66, 0, .12], [.68, .05, .11]], launch: [[-.72, .05, .1]], court: [[-.75, .02, .11], [.75, .1, .09]], lantern: [[-.74, .04, .11], [.72, .1, .1]], piano: [[-.78, .06, .1], [.76, .1, .09]], archery: [[-.78, .08, .1]], new: [[-.4, 0, .12], [.3, .05, .1]] };
  const TOP = {
    home(c, x, y, r, t) {
      const H = r * 1.3, bw = r * .3, tw = r * .19, F = 6, cols = ['#ff6b4a', '#ffc83d', '#5bc0eb', '#9b5de5', '#3ddc97', '#ff8fab'];
      for (let i = 0; i < F; i++) { const y0 = y - H * i / F, y1 = y - H * (i + 1) / F, w0 = bw + (tw - bw) * i / F, w1 = bw + (tw - bw) * (i + 1) / F; poly(c, [[x - w0, y0], [x + w0, y0], [x + w1, y1], [x - w1, y1]], k(mix(cols[i], '#ffffff', .25))); poly(c, [[x + w0 * .25, y0], [x + w0, y0], [x + w1, y1], [x + w1 * .25, y1]], 'rgba(0,0,0,.12)'); rect(c, x - w1 * .25, y0 - (y0 - y1) * .7, w1 * .5, (y0 - y1) * .4, N > .3 ? glow() : 'rgba(255,255,255,.7)'); }
      const ly = y - H; rect(c, x - tw * 1.35, ly - r * .04, tw * 2.7, r * .05, k('#3b2750')); rect(c, x - tw * .9, ly - r * .22, tw * 1.8, r * .19, glow());
      poly(c, [[x - tw * 1.1, ly - r * .22], [x, ly - r * .42], [x + tw * 1.1, ly - r * .22]], k('#3b2750'));
      const cy = ly - r * .5; c.fillStyle = '#ffc83d'; c.beginPath(); c.moveTo(x - r * .1, cy - r * .1); c.lineTo(x + r * .1, cy - r * .1); c.quadraticCurveTo(x + r * .1, cy + r * .05, x, cy + r * .06); c.quadraticCurveTo(x - r * .1, cy + r * .05, x - r * .1, cy - r * .1); c.fill(); rect(c, x - r * .02, cy + r * .04, r * .04, r * .06, '#ffc83d'); rect(c, x - r * .06, cy + r * .09, r * .12, r * .03, '#e0a020');
      const a = t * .9, dx = Math.cos(a) * r * 2.6, al = (.08 + .22 * N) * Math.abs(Math.cos(a)); c.fillStyle = 'rgba(255,230,140,' + al + ')'; c.beginPath(); c.moveTo(x, ly - r * .12); c.lineTo(x + dx, ly - r * .4); c.lineTo(x + dx, ly + r * .16); c.fill();
    },
    volcano(c, x, y, r, t) {
      poly(c, [[x - r * .62, y + r * .06], [x - r * .16, y - r * .72], [x + r * .16, y - r * .72], [x + r * .62, y + r * .06]], k(P.cone));
      poly(c, [[x + r * .05, y + r * .06], [x + r * .16, y - r * .72], [x + r * .62, y + r * .06]], k(mix(P.cone, '#000000', .18)));
      ell(c, x, y - r * .72, r * .16, r * .05, '#ff7a2e'); poly(c, [[x - r * .06, y - r * .72], [x + r * .02, y - r * .72], [x - r * .08, y - r * .4], [x - r * .12, y - r * .42]], '#ffb03a');
      for (let i = 0; i < 3; i++) { const ph = (t * .35 + i / 3) % 1; c.globalAlpha = (1 - ph) * .6; circ(c, x + Math.sin(ph * 6 + i) * r * .1, y - r * .8 - ph * r * .8, r * (.07 + ph * .12), N > .4 ? '#8a86a8' : '#e8e4ee'); } c.globalAlpha = 1;
      const a = t * 1.1, dx = x + Math.cos(a) * r * .85, dy = y - r * .6 + Math.sin(a) * r * .18, s = r * .12, f = Math.sin(a) > 0 ? 1 : -1, wy = Math.sin(t * 10) * s * .8;
      ell(c, dx, dy, s * .9, s * .5, '#3ddc97'); circ(c, dx + f * s * .85, dy - s * .35, s * .38, '#3ddc97'); circ(c, dx + f * s, dy - s * .42, s * .08, '#1d1840');
      poly(c, [[dx - s * .3, dy - s * .2], [dx + s * .3, dy - s * .2], [dx - s * .2, dy - s * 1.1 - wy]], '#2bb57d'); poly(c, [[dx - f * s * .8, dy], [dx - f * s * 1.6, dy - s * .4], [dx - f * s * .8, dy + s * .2]], '#3ddc97');
    },
    farm(c, x, y, r, t) {
      c.save(); c.beginPath(); c.ellipse(x, y, r * .86, r * .3, 0, 0, 7); c.clip();
      const cols = ['#c99662', '#6bbf59', '#f2c94c', '#6bbf59']; for (let i = 0; i < 10; i++) { const yy = y - r * .3 + i * r * .065; rect(c, x - r, yy, r * 2, r * .04, k(cols[i % 4])); if (i % 4 === 2) for (let j = 0; j < 9; j++) circ(c, x - r * .8 + j * r * .2 + Math.sin(t * 2 + j) * r * .01, yy, r * .03, k('#ffdf6e')); }
      c.restore();
      const bx = x + r * .42, by = y - r * .02; rect(c, bx - r * .17, by - r * .26, r * .34, r * .26, k('#e8584a')); poly(c, [[bx - r * .21, by - r * .26], [bx, by - r * .44], [bx + r * .21, by - r * .26]], k('#9c2f2a')); rect(c, bx - r * .06, by - r * .15, r * .12, r * .15, k('#fff4e0'));
      const wx = x - r * .48, wy = y - r * .38; rect(c, wx - r * .025, wy, r * .05, r * .36, k('#f4ead8')); const a = t * 1.5; for (let i = 0; i < 4; i++) { const b = a + i * Math.PI / 2; poly(c, [[wx, wy], [wx + Math.cos(b) * r * .22, wy + Math.sin(b) * r * .22], [wx + Math.cos(b + .3) * r * .2, wy + Math.sin(b + .3) * r * .2]], k('#ffffff')); } circ(c, wx, wy, r * .03, k('#9c2f2a'));
    },
    cafe(c, x, y, r, t) {
      const bx = x - r * .12, w = r * .62, h = r * .4; rect(c, bx - w / 2, y - h, w, h, k(P.wall)); rect(c, bx + w * .2, y - h, w * .3, h, 'rgba(0,0,0,.07)');
      poly(c, [[bx - w * .6, y - h], [bx - w * .4, y - h - r * .2], [bx + w * .4, y - h - r * .2], [bx + w * .6, y - h]], k('#7a4a3a')); rect(c, bx + w * .15, y - h - r * .34, r * .08, r * .16, k('#7a4a3a'));
      for (let i = 0; i < 6; i++) rect(c, bx - w / 2 + i * w / 6, y - h, w / 6, r * .08, k(i % 2 ? '#ffffff' : '#e8584a'));
      rect(c, bx - w * .38, y - h * .6, w * .4, h * .4, N > .3 ? glow() : k('#bfe6ff')); rect(c, bx + w * .12, y - h * .62, w * .22, h * .62, k('#7a4a3a'));
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = Math.max(1, r * .03); c.lineCap = 'round';
      for (let i = 0; i < 2; i++) { c.beginPath(); const sx = bx + w * .19 + i * r * .06, sy = y - h - r * .36, ph = (t * .6 + i * .5) % 1; for (let j = 0; j < 10; j++) { const yy = sy - j * r * .04 - ph * r * .1, xx = sx + Math.sin(j * .7 + t * 2 + i) * r * .04; j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.globalAlpha = .8 - ph * .5; c.stroke(); } c.globalAlpha = 1;
      const ux = x + r * .48, uy = y - r * .02; rect(c, ux - r * .01, uy - r * .22, r * .02, r * .22, k('#7a4a3a')); poly(c, [[ux - r * .16, uy - r * .2], [ux, uy - r * .3], [ux + r * .16, uy - r * .2]], k('#ffc83d')); ell(c, ux, uy, r * .1, r * .03, k('#ffffff'));
    },
    bowling(c, x, y, r, t) {
      poly(c, [[x - r * .28, y + r * .24], [x + r * .28, y + r * .24], [x + r * .12, y - r * .22], [x - r * .12, y - r * .22]], k('#7a6a8a')); poly(c, [[x - r * .22, y + r * .24], [x + r * .22, y + r * .24], [x + r * .09, y - r * .22], [x - r * .09, y - r * .22]], k('#f0cf98'));
      [4, 3, 2, 1].forEach((n, ri) => { for (let j = 0; j < n; j++) { const px = x + (j - (n - 1) / 2) * r * .045, py = y - r * .21 + ri * r * .025, wob = ((t * .35) % 1) > .93 ? Math.sin(t * 40 + j) * r * .01 : 0; rect(c, px - r * .012 + wob, py - r * .07, r * .024, r * .07, '#ffffff'); rect(c, px - r * .012 + wob, py - r * .055, r * .024, r * .01, '#e8584a'); } });
      const ph = (t * .35) % 1; circ(c, x + Math.sin(ph * 5) * r * .03 * (1 - ph), y + r * .2 - ph * r * .36 - r * .04, r * (.07 - .03 * ph), '#5b3fd1');
      rect(c, x - r * .32, y - r * .38, r * .64, r * .09, k('#2a1636')); c.fillStyle = N > .3 ? '#ffcf40' : '#ff6b4a'; c.font = '800 ' + Math.max(6, r * .07) + 'px Nunito,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LANES', x, y - r * .335);
    },
    launch(c, x, y, r, t) {
      ell(c, x, y, r * .46, r * .15, k('#4a4e69')); c.strokeStyle = '#ffcf40'; c.lineWidth = Math.max(1, r * .025); c.setLineDash([r * .05, r * .04]); c.beginPath(); c.ellipse(x, y, r * .36, r * .11, 0, 0, 7); c.stroke(); c.setLineDash([]);
      rect(c, x - r * .38, y - r * .7, r * .06, r * .7, k('#8d99ae')); for (let i = 1; i < 5; i++) rect(c, x - r * .38, y - i * r * .14, r * .18, r * .02, k('#8d99ae'));
      const ry = y - r * .12 + Math.sin(t * 3) * r * .02, fl = r * (.16 + .05 * Math.sin(t * 22));
      poly(c, [[x - r * .06, ry], [x, ry + fl], [x + r * .06, ry]], '#ffb03a'); poly(c, [[x - r * .03, ry], [x, ry + fl * .6], [x + r * .03, ry]], '#fff3b0');
      c.beginPath(); c.moveTo(x - r * .09, ry); c.lineTo(x - r * .09, ry - r * .5); c.quadraticCurveTo(x, ry - r * .85, x + r * .09, ry - r * .5); c.lineTo(x + r * .09, ry); c.closePath(); c.fillStyle = k('#ffffff'); c.fill();
      poly(c, [[x - r * .09, ry - r * .52], [x, ry - r * .8], [x + r * .09, ry - r * .52]], k('#e8584a')); circ(c, x, ry - r * .35, r * .045, '#5bc0eb');
      poly(c, [[x - r * .09, ry - r * .15], [x - r * .18, ry], [x - r * .09, ry]], k('#e8584a')); poly(c, [[x + r * .09, ry - r * .15], [x + r * .18, ry], [x + r * .09, ry]], k('#e8584a'));
      for (let i = 0; i < 7; i++) { const a = i * .9, sx = x + Math.cos(a) * r * (.7 + .2 * (i % 2)), sy = y - r * .5 + Math.sin(a * 1.7) * r * .45, s = r * .035 * (.5 + .5 * Math.abs(Math.sin(t * 3 + i))); poly(c, [[sx, sy - s * 2], [sx + s * .5, sy], [sx, sy + s * 2], [sx - s * .5, sy]], '#fff6c0'); poly(c, [[sx - s * 2, sy], [sx, sy - s * .5], [sx + s * 2, sy], [sx, sy + s * .5]], '#fff6c0'); }
    },
    court(c, x, y, r, t) {
      rect(c, x - r * .55, y - r * .06, r * 1.1, r * .2, k('#9aa3c7'));
      poly(c, [[x - r * .6, y + r * .08], [x + r * .5, y + r * .08], [x + r * .6, y - r * .16], [x - r * .5, y - r * .16]], k('#ff9f5a'));
      poly(c, [[x + r * .3, y + r * .08], [x + r * .5, y + r * .08], [x + r * .56, y - r * .16], [x + r * .38, y - r * .16]], k('#5bc0eb'));
      c.strokeStyle = k('#ffffff'); c.lineWidth = Math.max(1, r * .015); c.beginPath(); c.moveTo(x - r * .05, y + r * .08); c.lineTo(x + r * .05, y - r * .16); c.stroke(); c.beginPath(); c.ellipse(x, y - r * .04, r * .1, r * .04, 0, 0, 7); c.stroke();
      const hx = x + r * .52; rect(c, hx - r * .015, y - r * .6, r * .03, r * .5, k('#4a4e69')); rect(c, hx - r * .1, y - r * .72, r * .16, r * .14, k('#ffffff')); c.strokeStyle = '#ff6b4a'; c.lineWidth = Math.max(1, r * .025); c.beginPath(); c.ellipse(hx - r * .1, y - r * .6, r * .06, r * .02, 0, 0, 7); c.stroke();
      const ph = (t * .7) % 1, bx = x - r * .35 + ph * r * .6, by = y - r * .06 - Math.abs(Math.sin(ph * Math.PI * 3)) * r * .32; circ(c, bx, by, r * .055, '#ff8a3a');
    },
    balloons(c, x, y, r, t) {
      const bx = x - r * .05, w = r * .56, h = r * .3; rect(c, bx - w / 2, y - h, w, h, k(P.wall)); rect(c, bx - w * .42, y - h * .55, w * .84, h * .18, k('#f2c4a0'));
      for (let i = 0; i < 6; i++) poly(c, [[bx - w * .6 + i * w * .2, y - h], [bx - w * .4 + i * w * .2, y - h], [bx - w * .3 + i * w * .17, y - h - r * .22], [bx - w * .38 + i * w * .17, y - h - r * .22]], k(i % 2 ? '#ffffff' : '#ff8fab'));
      for (let i = 0; i < 6; i++) { const cx = bx - w * .5 + (i + .5) * w / 6; c.beginPath(); c.arc(cx, y - h, w / 12, 0, Math.PI); c.fillStyle = k(i % 2 ? '#ffffff' : '#ff8fab'); c.fill(); }
      const cols = ['#5bb4f0', '#ff7eb0', '#ffcf3f', '#5fcf8f', '#9d7ff0'], ax = bx + w * .55, ay = y - r * .05;
      c.strokeStyle = 'rgba(90,70,110,.6)'; c.lineWidth = Math.max(.6, r * .012);
      cols.forEach((col, i) => { const a = -1.9 + i * .38, sw = Math.sin(t * 1.6 + i) * r * .04, ex = ax + Math.cos(a) * r * .55 + sw, ey = ay - r * .42 + Math.sin(a) * r * .32 - Math.abs(Math.cos(a)) * r * .05;
        c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + sw, (ay + ey) / 2, ex, ey + r * .1); c.stroke(); ell(c, ex, ey, r * .09, r * .11, k(col)); ell(c, ex - r * .03, ey - r * .04, r * .025, r * .035, 'rgba(255,255,255,.6)'); });
      const ph = (t * .18) % 1, fx = ax - r * .2 + Math.sin(ph * 9) * r * .12, fy = ay - r * .6 - ph * r * 1.6; c.globalAlpha = 1 - ph;
      c.beginPath(); c.moveTo(fx, fy + r * .1); c.lineTo(fx + Math.sin(t * 3) * r * .03, fy + r * .3); c.stroke(); ell(c, fx, fy, r * .08, r * .1, '#ff9654'); c.globalAlpha = 1;
    },
    summit(c, x, y, r, t) {
      poly(c, [[x - r * .6, y + r * .06], [x - r * .02, y - r * .92], [x + r * .56, y + r * .06]], k('#c9a27e'));
      poly(c, [[x - r * .02, y - r * .92], [x + r * .56, y + r * .06], [x + r * .16, y + r * .06]], k('#a9805f'));
      poly(c, [[x - r * .02, y - r * .92], [x + r * .13, y - r * .64], [x + r * .04, y - r * .68], [x - r * .06, y - r * .6], [x - r * .16, y - r * .68]], k('#ffffff'));
      const tr = [[-.38, .02], [.3, -.16], [-.22, -.36], [.16, -.56], [-.02, -.86]];
      c.strokeStyle = k('#f0dcb8'); c.lineWidth = Math.max(1, r * .045); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); tr.forEach(([a, b], i) => i ? c.lineTo(x + a * r, y + b * r) : c.moveTo(x + a * r, y + b * r)); c.stroke();
      const fx = x - r * .02, fy = y - r * .9, wv = Math.sin(t * 4) * r * .03; rect(c, fx - r * .012, fy - r * .3, r * .024, r * .3, k('#6b4a5a')); poly(c, [[fx + r * .012, fy - r * .3], [fx + r * .2, fy - r * .25 + wv], [fx + r * .012, fy - r * .19]], '#e8584a');
      const ph = ((t * .12) % 1 + 1) % 1, seg = Math.min(3, Math.floor(ph * 4)), f = ph * 4 - seg, A = tr[seg], B = tr[seg + 1], hx = x + (A[0] + (B[0] - A[0]) * f) * r, hy = y + (A[1] + (B[1] - A[1]) * f) * r;
      circ(c, hx, hy - r * .045, r * .05, '#ffb08a'); rect(c, hx - r * .07, hy - r * .07, r * .03, r * .05, '#ffc83d');
    },
    lantern(c, x, y, r, t) {
      // winding stepping-stone path up to a little lamp, with a hooded keeper walking it
      const st = [[-.55, .12], [-.28, .02], [0, -.08], [.26, -.02]];
      st.forEach(([a, b]) => { ell(c, x + a * r, y + b * r + r * .02, r * .13, r * .055, k('#d8c8b4')); ell(c, x + a * r, y + b * r, r * .12, r * .048, k('#fff6e8')); });
      const lx = x + r * .5, ly = y - r * .02, gl = .25 + N * .45 + Math.sin(t * 2) * .05;
      circ(c, lx, ly - r * .66, r * (.32 + N * .12), 'rgba(255,214,120,' + gl + ')');
      rect(c, lx - r * .025, ly - r * .62, r * .05, r * .62, k('#5e3a26')); rect(c, lx - r * .14, ly - r * .8, r * .28, r * .05, k('#5e3a26'));
      rect(c, lx - r * .09, ly - r * .76, r * .18, r * .22, '#ffd36b'); rect(c, lx - r * .09, ly - r * .76, r * .18, r * .03, k('#5e3a26'));
      poly(c, [[lx - r * .12, ly - r * .8], [lx, ly - r * .92], [lx + r * .12, ly - r * .8]], k('#5e3a26'));
      const ph = ((t * .1) % 1 + 1) % 1, seg = Math.min(2, Math.floor(ph * 3)), f = ph * 3 - seg, A = st[seg], B = st[seg + 1];
      const hx = x + (A[0] + (B[0] - A[0]) * f) * r, hy = y + (A[1] + (B[1] - A[1]) * f) * r - Math.abs(Math.sin(f * Math.PI * 2)) * r * .03;
      poly(c, [[hx - r * .09, hy], [hx, hy - r * .3], [hx + r * .09, hy]], k('#7b6bd6')); circ(c, hx + r * .015, hy - r * .2, r * .05, '#ffd9c2');
      circ(c, hx + r * .1, hy - r * .1, r * .045, '#ffd36b'); circ(c, hx + r * .1, hy - r * .1, r * .1, 'rgba(255,214,120,' + (.2 + N * .3) + ')');
      for (let i = 0; i < 4; i++) { const a = t * .6 + i * 1.7, fx = x + Math.cos(a) * r * .7, fy = y - r * .35 + Math.sin(a * 1.3) * r * .2; circ(c, fx, fy, r * .025, 'rgba(255,240,170,' + (.4 + .5 * Math.abs(Math.sin(t * 2 + i))) + ')'); }
    },
    archery(c, x, y, r, t) {
      // a target on its easel, a hay bale, a pennant in the breeze and an arrow that thunks in now and then
      const tx = x + r * .05, ty = y - r * .5, R = r * .3;
      c.strokeStyle = k('#9b6a4f'); c.lineWidth = Math.max(1, r * .035); c.lineCap = 'round';
      c.beginPath(); c.moveTo(tx - R * .5, ty + R * .3); c.lineTo(tx - R * .75, y - r * .02); c.moveTo(tx + R * .5, ty + R * .3); c.lineTo(tx + R * .75, y - r * .02); c.stroke();
      circ(c, tx, ty, R * 1.05, k('#e8d2b0'));
      ['#fff6e6', '#4a3a63', '#7cc4f0', '#f2766b', '#ffd34d'].forEach((col, i) => circ(c, tx, ty, R * (5 - i) / 5, k(col)));
      rect(c, x - r * .62, y - r * .2, r * .28, r * .18, k('#f2cf6b')); rect(c, x - r * .62, y - r * .13, r * .28, r * .025, k('#d9b04c'));
      const px = x + r * .55, py = y - r * .02, wv = Math.sin(t * 4) * r * .03; rect(c, px - r * .012, py - r * .5, r * .024, r * .5, k('#8a5a44'));
      poly(c, [[px + r * .012, py - r * .5], [px + r * .24, py - r * .44 + wv], [px + r * .012, py - r * .37]], '#e8584a');
      const ph = (t * .35) % 1;
      if (ph < .35) { const f = ph / .35, ax = x - r * 1.4 + (tx - (x - r * 1.4)) * f, ay = ty - r * .5 * Math.sin(f * Math.PI) + (ty - ty) * f; c.strokeStyle = '#7a5040'; c.lineWidth = Math.max(1, r * .025); c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - r * .14, ay + r * .02); c.stroke(); poly(c, [[ax - r * .14, ay + r * .02], [ax - r * .2, ay - r * .03], [ax - r * .19, ay + r * .05]], '#ff8fa0'); }
      else { const ax = tx + R * .12, ay = ty - R * .08; c.strokeStyle = '#7a5040'; c.lineWidth = Math.max(1, r * .025); c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - r * .1, ay + r * .02); c.stroke(); circ(c, ax - r * .11, ay + r * .02, r * .025, '#ff8fa0'); }
    },
    piano(c, x, y, r, t) {
      // white gazebo with a pink dome and a lilac grand piano inside, music notes drifting up
      ell(c, x, y - r * .02, r * .52, r * .15, k('#eadbd0')); ell(c, x, y - r * .05, r * .48, r * .12, k('#fffaf3'));
      for (const cx of [-.32, .32]) rect(c, x + cx * r - r * .018, y - r * .56, r * .036, r * .5, k('#f2e6dc'));
      const py = y - r * .1, pc = k('#b9a3ee'), pd = k('#8b6cf0');
      rect(c, x - r * .17, py - r * .02, r * .025, r * .1, k('#4a3560')); rect(c, x + r * .12, py - r * .02, r * .025, r * .1, k('#4a3560'));
      c.beginPath(); c.moveTo(x - r * .22, py); c.lineTo(x + r * .2, py); c.quadraticCurveTo(x + r * .26, py - r * .1, x + r * .08, py - r * .12); c.lineTo(x - r * .22, py - r * .12); c.closePath(); c.fillStyle = pc; c.fill();
      rect(c, x - r * .06, py - r * .3, r * .015, r * .19, k('#4a3560'));
      poly(c, [[x - r * .22, py - r * .12], [x + r * .14, py - r * .13], [x + r * .02, py - r * .32], [x - r * .2, py - r * .2]], pd);
      rect(c, x - r * .27, py - r * .07, r * .07, r * .025, k('#fff8ec'));
      for (const cx of [-.46, .46]) rect(c, x + cx * r - r * .025, y - r * .56, r * .05, r * .54, k('#ffffff'));
      c.beginPath(); c.moveTo(x - r * .58, y - r * .55); c.quadraticCurveTo(x, y - r * 1.02, x + r * .58, y - r * .55); c.closePath(); c.fillStyle = k('#ff9fb5'); c.fill();
      c.beginPath(); c.moveTo(x - r * .58, y - r * .55); c.quadraticCurveTo(x - r * .3, y - r * .86, x, y - r * .8); c.lineTo(x, y - r * .55); c.closePath(); c.fillStyle = k('#ffc0cf'); c.fill();
      rect(c, x - r * .6, y - r * .57, r * 1.2, r * .045, k('#ffe0a0')); circ(c, x, y - r * .82, r * .04, '#ffcf40');
      for (let i = 0; i < 5; i++) { const f = i / 4; circ(c, x - r * .52 + f * r * 1.04, y - r * .5 + Math.sin(f * Math.PI) * r * .05, r * .022, N > .3 ? '#ffe08a' : (i % 2 ? '#ffcf40' : '#ff8a6a')); }
      if (N > .3) circ(c, x, y - r * .25, r * .45, 'rgba(255,214,120,' + (N * .25) + ')');
      for (let i = 0; i < 3; i++) { const ph = ((t * .22 + i / 3) % 1 + 1) % 1, nx = x + r * (.2 + .12 * i) + Math.sin(ph * 6 + i) * r * .08, ny = y - r * .7 - ph * r * .7, s = r * .07;
        c.globalAlpha = Math.sin(ph * Math.PI); const col = i % 2 ? '#8b6cf0' : '#e8584a'; ell(c, nx, ny, s * .55, s * .4, col); rect(c, nx + s * .4, ny - s * 1.5, s * .14, s * 1.5, col); if (i === 1) rect(c, nx + s * .4, ny - s * 1.5, s * .6, s * .14, col); }
      c.globalAlpha = 1;
    },
    hangar(c, x, y, r, t, s) {
      // Hangar 17: a quonset hangar with a big 17, a warm glow through the door, a runway, a little plane and a blinking beacon
      const run = k('#b8b2c4'); poly(c, [[x - r * .2, y + r * .02], [x + r * .62, y - r * .08], [x + r * .9, y + r * .02], [x + r * .1, y + r * .14]], run);
      for (let i = 0; i < 4; i++) { const f = i / 3, lx = x - r * .05 + f * r * .8, ly = y + r * .08 - f * r * .12; circ(c, lx, ly, r * .018, (Math.floor(t * 3) + i) % 4 === 0 ? '#fff3a0' : 'rgba(255,240,170,.55)'); }
      const hx = x - r * .18, hy = y - r * .02, hw = r * .5, hh = r * .62;
      poly(c, [[hx - hw, hy], [hx + hw, hy], [hx + hw + r * .3, hy - r * .16], [hx - hw + r * .3, hy - r * .16]], k('#7f88a6'));
      c.beginPath(); c.moveTo(hx - hw + r * .3, hy - r * .16); c.ellipse(hx + r * .3, hy - r * .16, hw, hh, 0, Math.PI, 0); c.lineTo(hx + hw, hy); c.ellipse(hx, hy, hw, hh, 0, 0, Math.PI, true); c.closePath(); c.fillStyle = k('#8e98b8'); c.fill();
      c.strokeStyle = k('#76809e'); c.lineWidth = Math.max(1, r * .02); for (let i = 1; i < 4; i++) { const f = i / 4; c.beginPath(); c.ellipse(hx + r * .3 * f, hy - r * .16 * f, hw, hh, 0, Math.PI, 0); c.stroke(); }
      c.beginPath(); c.ellipse(hx, hy, hw, hh, 0, Math.PI, 0); c.closePath(); c.fillStyle = k('#c3cbe3'); c.fill();
      c.strokeStyle = k('#a3abc6'); c.lineWidth = Math.max(1, r * .025); c.beginPath(); c.ellipse(hx, hy, hw * .92, hh * .92, 0, Math.PI, 0); c.stroke();
      const dw = hw * .62, dh = hh * .62; rect(c, hx - dw / 2, hy - dh, dw, dh, 'rgba(255,200,110,' + (.75 + .25 * Math.sin(t * 2)) + ')');
      rect(c, hx - dw / 2, hy - dh, dw * .34, dh, k('#9aa3c0')); rect(c, hx + dw * .16, hy - dh, dw * .34, dh, k('#9aa3c0'));
      c.fillStyle = k('#e8584a'); c.font = '900 ' + Math.max(7, r * .26) + 'px Nunito,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('17', hx, hy - hh * .78);
      if (s && s.locked) { const lx = hx, ly = hy - dh * .45, L = r * .09; c.strokeStyle = '#4a3a63'; c.lineWidth = Math.max(1, r * .03); c.beginPath(); c.arc(lx, ly - L * .4, L * .6, Math.PI, 0); c.stroke(); rect(c, lx - L * .85, ly - L * .4, L * 1.7, L * 1.3, '#ffcf40'); circ(c, lx, ly + L * .1, L * .2, '#4a3a63'); }
      const bx = hx + hw * .8 + r * .18, by = hy - hh * .5; rect(c, bx - r * .012, by, r * .024, r * .3, k('#6b6580'));
      const on = Math.sin(t * 4) > .2; if (on) circ(c, bx, by, r * .09, 'rgba(255,90,80,.35)'); circ(c, bx, by, r * .035, on ? '#ff5a4a' : '#9b4a4a');
      const px = x + r * .56, py = y - r * .1, ps = r * .2, wob = Math.sin(t * 1.5) * r * .01;
      ell(c, px, py + ps * .25, ps * .9, ps * .18, 'rgba(0,0,0,.12)'); ell(c, px, py + wob, ps, ps * .26, k('#ffcf40')); rect(c, px - ps * .2, py - ps * .5 + wob, ps * .35, ps * .5, k('#5bc0eb'));
      ell(c, px - ps * .05, py - ps * .02 + wob, ps * .22, ps * .9, k('#ff8a6a')); poly(c, [[px - ps * .9, py + wob], [px - ps * 1.1, py - ps * .5 + wob], [px - ps * .7, py + wob]], k('#ff8a6a'));
      c.save(); c.globalAlpha = .6; ell(c, px + ps, py + wob, ps * .04, ps * (.2 + .25 * Math.abs(Math.sin(t * 20))), '#4a3a63'); c.restore();
    },
    new(c, x, y, r) {
      rect(c, x - r * .02, y - r * .45, r * .04, r * .45, k('#8a5a3c')); rect(c, x - r * .2, y - r * .6, r * .4, r * .22, k('#fff6e6')); c.fillStyle = '#9b5de5'; c.font = '800 ' + Math.max(7, r * .2) + 'px Nunito,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y - r * .49);
    }
  };
  function island(c, s, x, y, t) {
    const r = s.r;
    if (s.kind === 'new') c.globalAlpha = .55 + .15 * Math.sin(t);
    base(c, x, y, r, t);
    for (const [dx, dy, sz] of TREES[s.kind] || []) tree(c, x + dx * r, y + dy * r * .36, sz * r);
    if (s.parts) [...s.parts].sort((a, b) => a[2] - b[2]).forEach(([kd, dx, dy, sz]) => { for (const [tx, ty, ts] of TREES[kd] || []) if (Math.abs(dx + tx * sz) < .9) tree(c, x + (dx + tx * sz) * r, y + (dy + ty * sz) * r * .36, ts * sz * r); TOP[kd](c, x + dx * r, y + dy * r * .36, r * sz, t, s); });
    else TOP[s.kind](c, x, y, r, t, s);
    if (s.kind === 'new') { c.globalAlpha = .35; for (let i = 0; i < 3; i++) cloud(c, x + ((t * 6 + i * r * .8) % (r * 2.4)) - r * 1.2, y + r * (.1 + i * .2), r * .4); }
    c.globalAlpha = 1;
  }
  function bridge(c, ax, ay, bx, by, t) {
    const mx = (ax + bx) / 2, my = (ay + by) / 2 + Math.hypot(bx - ax, by - ay) * .18;
    const pt = f => [(1 - f) * (1 - f) * ax + 2 * (1 - f) * f * mx + f * f * bx, (1 - f) * (1 - f) * ay + 2 * (1 - f) * f * my + f * f * by];
    const n = Math.max(6, Math.round(Math.hypot(bx - ax, by - ay) / 7));
    c.strokeStyle = k('#7a4a3a'); c.lineWidth = 1.4; for (const o of [-7, 0]) { c.beginPath(); c.moveTo(ax, ay + o); c.quadraticCurveTo(mx, my + o, bx, by + o); c.stroke(); }
    for (let i = 0; i <= n; i++) { const [x, y] = pt(i / n); rect(c, x - 2.2, y - 1, 4.4, 4, k('#e2b48a')); }
    const f = (Math.sin(t * .5) + 1) / 2, [x, y] = pt(f); rect(c, x - 2.5, y - 10, 5, 8, '#5b3fd1'); circ(c, x, y - 13, 3, '#ffd7b0');
  }
  // floating stepping stones with a little bunny hopping across
  function stones(c, ax, ay, bx, by, t, ph) {
    const L = Math.hypot(bx - ax, by - ay), n = Math.max(3, Math.round(L / 26)), at = f => [ax + (bx - ax) * f, ay + (by - ay) * f - Math.sin(f * Math.PI) * L * .08];
    const Q = [];
    for (let i = 1; i <= n; i++) { const f = i / (n + 1), [x, y0] = at(f), y = y0 + (RM ? 0 : Math.sin(t * 1.3 + i * 1.7 + ph) * 2.5), s = 6.5 + (i % 2) * 1.2; Q.push([x, y]);
      poly(c, [[x - s, y], [x + s, y], [x + s * .2, y + s * 1.25]], k(P.rockD)); poly(c, [[x - s, y], [x + s * .2, y + s * 1.25], [x - s * .25, y + s * .9]], k(P.rock)); ell(c, x, y, s, s * .42, k(P.grass)); }
    const cyc = (t * .45 + ph) % 2, back = cyc > 1, g = back ? 2 - cyc : cyc, pos = g * (n + 1), seg = Math.min(n, Math.floor(pos)), f = pos - seg;
    const A = seg === 0 ? [ax, ay] : Q[seg - 1], B = seg >= n ? [bx, by] : Q[seg];
    const x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f - Math.sin(f * Math.PI) * 9, d = (B[0] >= A[0]) !== back ? 1 : -1;
    ell(c, x, y - 4, 3.2, 3.6, k('#ffffff')); circ(c, x + d * 1.6, y - 9, 2.6, k('#ffffff')); ell(c, x + d * .8, y - 13, .9, 2.6, k('#ffd0dc'));
  }
  // cable car line between two poles, with a gondola going back and forth
  function cable(c, ax, ay, bx, by, t, ph) {
    const pole = (x, y) => { rect(c, x - 1.5, y - 26, 3, 26, k('#7a4a3a')); rect(c, x - 5, y - 28, 10, 3, k('#7a4a3a')); };
    pole(ax, ay); pole(bx, by); const Ay = ay - 26, By = by - 26, mx = (ax + bx) / 2, my = (Ay + By) / 2 + Math.hypot(bx - ax, by - ay) * .06;
    const pt = f => [(1 - f) * (1 - f) * ax + 2 * (1 - f) * f * mx + f * f * bx, (1 - f) * (1 - f) * Ay + 2 * (1 - f) * f * my + f * f * By];
    c.strokeStyle = k('#5a4a5a'); c.lineWidth = 1.2; c.beginPath(); c.moveTo(ax, Ay); c.quadraticCurveTo(mx, my, bx, By); c.stroke();
    const f = .08 + .84 * (1 - Math.cos(t * .35 + ph)) / 2, [x, y] = pt(f);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 7); c.stroke();
    rect(c, x - 8, y + 7, 16, 11, k('#ff8fab')); rect(c, x - 8, y + 7, 16, 3, k('#e8584a')); rect(c, x - 6, y + 11, 5, 4, N > .3 ? glow() : k('#bfe6ff')); rect(c, x + 1, y + 11, 5, 4, N > .3 ? glow() : k('#bfe6ff'));
  }
  // a string of party balloons strung between two posts
  function garland(c, ax, ay, bx, by, t) {
    const post = (x, y) => rect(c, x - 1.5, y - 22, 3, 22, k('#8a5a3c'));
    post(ax, ay); post(bx, by); const Ay = ay - 20, By = by - 20, mx = (ax + bx) / 2, my = (Ay + By) / 2 + Math.hypot(bx - ax, by - ay) * .12;
    const pt = f => [(1 - f) * (1 - f) * ax + 2 * (1 - f) * f * mx + f * f * bx, (1 - f) * (1 - f) * Ay + 2 * (1 - f) * f * my + f * f * By];
    c.strokeStyle = 'rgba(90,70,110,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax, Ay); c.quadraticCurveTo(mx, my, bx, By); c.stroke();
    const cols = ['#5bb4f0', '#ff7eb0', '#ffcf3f', '#5fcf8f', '#9d7ff0'], n = Math.max(4, Math.round(Math.hypot(bx - ax, by - ay) / 20));
    for (let i = 1; i < n; i++) { const [x, y] = pt(i / n), sw = RM ? 0 : Math.sin(t * 1.4 + i) * 2, ex = x + sw, ey = y - 11;
      c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey + 4); c.stroke(); ell(c, ex, ey, 4, 5, k(cols[i % 5])); ell(c, ex - 1.3, ey - 1.8, 1.1, 1.5, 'rgba(255,255,255,.6)'); }
  }
  // a bridge of piano keys, white planks with black keys on top, and a music note hopping across
  function keysBridge(c, ax, ay, bx, by, t, ph) {
    const L = Math.hypot(bx - ax, by - ay), n = Math.max(7, Math.round(L / 9)), at = f => [ax + (bx - ax) * f, ay + (by - ay) * f - Math.sin(f * Math.PI) * L * .1];
    const ang = Math.atan2(by - ay, bx - ax), w = L / n;
    for (let i = 0; i < n; i++) { const f = (i + .5) / n, [x, y] = at(f), a = ang + Math.cos(f * Math.PI) * -.3;
      c.save(); c.translate(x, y); c.rotate(a); rect(c, -w * .46, -1, w * .92, 7, k('#d9c3b0')); rect(c, -w * .46, -2.5, w * .92, 6, k('#fff8ec'));
      if ([0, 1, 3, 4, 5].includes(i % 7)) rect(c, w * .26, -4.5, w * .42, 4.5, k('#3b2750')); c.restore(); }
    const f = ((t * .18 + ph) % 1 + 1) % 1, [x, y0] = at(f), y = y0 - 6 - Math.abs(Math.sin(f * n * Math.PI)) * 7;
    ell(c, x, y, 3.2, 2.4, '#e8584a'); rect(c, x + 2.2, y - 9, 1.2, 9, '#e8584a'); rect(c, x + 2.2, y - 9, 3.5, 1.2, '#e8584a');
  }
  function balloon(c, x, y, s) {
    c.strokeStyle = 'rgba(60,40,60,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - s * .35, y + s * .4); c.lineTo(x - s * .18, y + s * 1.05); c.moveTo(x + s * .35, y + s * .4); c.lineTo(x + s * .18, y + s * 1.05); c.stroke();
    circ(c, x, y, s * .55, '#ff6b4a'); c.save(); c.beginPath(); c.arc(x, y, s * .55, 0, 7); c.clip(); rect(c, x - s * .12, y - s, s * .24, s * 2, '#ffcf40'); rect(c, x - s * .55, y - s, s * .14, s * 2, '#ffcf40'); rect(c, x + s * .41, y - s, s * .14, s * 2, '#ffcf40'); c.restore();
    rect(c, x - s * .2, y + s * 1.02, s * .4, s * .25, k('#8a5a3c'));
  }
  function plane(c, x, y, a, s) { c.save(); c.translate(x, y); c.rotate(a); poly(c, [[s, 0], [-s * .7, -s * .55], [-s * .35, 0]], '#ffffff'); poly(c, [[s, 0], [-s * .35, 0], [-s * .7, s * .55]], '#d9e4f5'); c.restore(); }

  /* ---------- world + camera ---------- */
  const IS = opt.islands, idx = id => IS.findIndex(s => s.id === id);
  const WW = 360, WH = 1010;
  const cam = { x: 180, y: 330, z: 1, tx: 180, ty: 330, tz: 1, vx: 0, vy: 0, sel: null, uz: 1 };
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const bob = (i, t) => RM ? 0 : Math.sin(t * .8 + i * 1.3) * 4;
  const W = () => cv.clientWidth, Hh = () => cv.clientHeight;
  const fitZ = () => Math.min(W() / WW, Hh() / 640);
  function clamp() {
    const z = cam.tz, hw = W() / z / 2, hh = Hh() / z / 2;
    cam.ty = WH - 2 * hh + 60 < 0 ? WH / 2 : Math.max(hh - 60, Math.min(WH - hh + 30, cam.ty));
    cam.tx = hw * 2 >= WW + 40 ? WW / 2 : Math.max(hw - 20, Math.min(WW - hw + 20, cam.tx));
  }
  function homeView() { cam.tz = fitZ() * cam.uz; clamp(); }
  let T = 0, paused = false, last = performance.now(), labelsOn = true;
  function draw() {
    const w = W(), h = Hh(); if (!w || !h) return;
    const PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (cv.width !== PW || cv.height !== PH) { cv.width = PW; cv.height = PH; }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const now = new Date(); HOUR = now.getHours() + now.getMinutes() / 60; N = nightOf(HOUR);
    sky(c, w, h, T, cam.y * cam.z);
    c.save(); c.translate(w / 2, h / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
    const Pp = IS.map((s, i) => [s.x, s.y + bob(i, T)]);
    // links: [a, b, type, [dx,dy] anchor on a, [dx,dy] anchor on b] (anchors in island radii). type: bridge (default), stones, cable, garland, keys
    const ends = L => { const [a, b, , ao, bo] = L, i = idx(a), j = idx(b); if (i < 0 || j < 0) return null; const A = Pp[i], B = Pp[j], dx = B[0] - A[0], dy = B[1] - A[1], D = Math.hypot(dx, dy) || 1, ux = dx / D, uy = dy / D, ri = IS[i].r, rj = IS[j].r;
      return [ao ? A[0] + ao[0] * ri : A[0] + ux * ri * .8, ao ? A[1] + ao[1] * ri : A[1] + uy * ri * .3 + 6, bo ? B[0] + bo[0] * rj : B[0] - ux * rj * .8, bo ? B[1] + bo[1] * rj : B[1] - uy * rj * .3 + 6]; };
    const links = opt.bridges || [];
    links.forEach((L, n) => { const ty = L[2] || 'bridge'; if (ty !== 'bridge' && ty !== 'keys') return; const e = ends(L); if (!e) return; if (ty === 'keys') keysBridge(c, ...e, T, n * 1.3); else bridge(c, ...e, T); });
    IS.map((s, i) => i).sort((a, b) => IS[a].y - IS[b].y).forEach(i => island(c, IS[i], Pp[i][0], Pp[i][1], T));
    links.forEach((L, n) => { const ty = L[2] || 'bridge'; if (ty === 'bridge' || ty === 'keys') return; const e = ends(L); if (!e) return;
      if (ty === 'stones') stones(c, ...e, T, n * 1.9); else if (ty === 'cable') cable(c, ...e, T, n * 2.3); else if (ty === 'garland') garland(c, ...e, T); });
    const bi = idx('cozy') >= 0 ? idx('cozy') : idx('dragon'), hi = idx('home');
    if (bi >= 0 && hi >= 0) { const f = (1 - Math.cos(T * .25)) / 2; balloon(c, Pp[bi][0] + (Pp[hi][0] - Pp[bi][0]) * f + 30, Pp[bi][1] - 60 + (Pp[hi][1] - Pp[bi][1]) * f - Math.sin(f * Math.PI) * 40, 16); }
    const s = T * .45; for (let j = 1; j < 14; j++) { const q = s - j * .05; circ(c, 180 + 130 * Math.sin(q), 615 + 55 * Math.sin(2 * q), 1.4, 'rgba(255,255,255,' + (.8 - j * .05) + ')'); }
    plane(c, 180 + 130 * Math.sin(s), 615 + 55 * Math.sin(2 * s), Math.atan2(110 * Math.cos(2 * s), 130 * Math.cos(s)), 9);
    c.restore();
    if (!cam.sel && labelsOn) {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      IS.forEach((s, i) => {
        const sx = (s.x - cam.x) * cam.z + w / 2, sy = (s.y + bob(i, T) + s.r * .95 - cam.y) * cam.z + h / 2 + 10; if (sy < -30 || sy > h + 30) return;
        const big = Math.max(13, Math.min(16, 13 * cam.z)); c.font = '800 ' + big + 'px Nunito,sans-serif';
        const sub = s.soon ? 'Coming soon' : (opt.sub && opt.sub(s)) || ''; const tw = Math.max(c.measureText(s.name).width, sub ? c.measureText(sub).width * .8 : 0) + 22, th = sub ? big * 2.6 : big * 1.8;
        c.fillStyle = s.soon ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.95)'; c.beginPath(); c.roundRect ? c.roundRect(sx - tw / 2, sy - th / 2, tw, th, th / 2) : c.rect(sx - tw / 2, sy - th / 2, tw, th); c.fill();
        c.fillStyle = '#1d1840'; c.fillText(s.name, sx, sub ? sy - big * .45 : sy + .5);
        if (sub) { c.font = '700 ' + big * .8 + 'px Nunito,sans-serif'; c.fillStyle = s.soon ? '#7a6f99' : '#e0502f'; c.fillText(sub, sx, sy + big * .6); }
      });
    }
  }
  function frame(n) {
    const dt = Math.min(.05, (n - last) / 1000); last = n;
    if (!paused) {
      if (!RM) T += dt;
      if (!drag && (Math.abs(cam.vy) > .05 || Math.abs(cam.vx) > .05)) { cam.ty += cam.vy; cam.tx += cam.vx; cam.vy *= .92; cam.vx *= .92; clamp(); }
      const e = RM ? 1 : drag ? 1 : .14; cam.x += (cam.tx - cam.x) * e; cam.y += (cam.ty - cam.y) * e; cam.z += (cam.tz - cam.z) * (RM ? 1 : .14);
      draw();
    }
    requestAnimationFrame(frame);
  }
  /* ---------- input: drag, pinch, wheel, tap ---------- */
  const pts = new Map(); let drag = null, pinch = null;
  const toWorld = (cx, cy) => { const r = cv.getBoundingClientRect(); return [(cx - r.left - r.width / 2) / cam.z + cam.x, (cy - r.top - r.height / 2) / cam.z + cam.y]; };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); cam.vx = cam.vy = 0;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.tz }; drag = null; return; }
    drag = { x: e.clientX, y: e.clientY, cx: cam.tx, cy: cam.ty, lx: e.clientX, ly: e.clientY, lt: performance.now(), moved: false };
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size >= 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomTo(pinch.z * d / pinch.d); return; }
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 8) drag.moved = true;
    if (drag.moved) {
      cam.ty = drag.cy - dy / cam.z; cam.tx = drag.cx - dx / cam.z; clamp();
      const n = performance.now(), dtm = Math.max(8, n - drag.lt); cam.vy = -(e.clientY - drag.ly) / dtm * 16 / cam.z; cam.vx = -(e.clientX - drag.lx) / dtm * 16 / cam.z; drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = n;
      opt.onMove && opt.onMove();
    }
  });
  function up(e) {
    pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    const d = drag; drag = null; if (!d || d.moved || e.type === 'pointercancel') return;
    const [wx, wy] = toWorld(e.clientX, e.clientY);
    const i = IS.findIndex((s, i) => { const y = s.y + bob(i, T); return Math.abs(wx - s.x) < s.r * 1.05 && wy > y - s.r * (s.kind === 'home' ? 1.9 : 1.05) && wy < y + s.r * 1.1; });
    if (i >= 0) { select(IS[i].id); opt.onPick && opt.onPick(IS[i]); } else if (cam.sel) { clear(); opt.onBack && opt.onBack(); }
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function zoomTo(z) { const f = fitZ(); cam.tz = Math.max(f * .55, Math.min(f * 2.6, z)); if (!cam.sel) cam.uz = cam.tz / f; clamp(); }
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomTo(cam.tz * (e.deltaY > 0 ? .9 : 1.1)); }, { passive: false });

  function select(id) {
    const s = IS[idx(id)]; if (!s) return; cam.sel = s; const f = fitZ();
    cam.tz = Math.min(f * 2.1, W() / (s.r * 3.2)); cam.tx = s.x;
    cam.ty = s.y - s.r * .35 + Hh() * .17 / cam.tz; // leave room for the card at the bottom
    cam.vx = cam.vy = 0;
  }
  function clear() { cam.sel = null; homeView(); }
  addEventListener('resize', () => { if (cam.sel) select(cam.sel.id); else homeView(); });
  homeView(); cam.x = cam.tx; cam.y = cam.ty; cam.z = cam.tz;
  requestAnimationFrame(frame);
  return {
    select, clear,
    pause(b) { paused = b; last = performance.now(); },
    show(id) { const s = IS[idx(id)]; if (s) { cam.ty = s.y; clamp(); } },
    labels(b) { labelsOn = b; }
  };
};
