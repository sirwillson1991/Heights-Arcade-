/* core.js: shared namespace, math, random, noise and colour helpers. */
'use strict';
window.WW = {};
(function (W) {
  W.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  W.lerp = (a, b, t) => a + (b - a) * t;
  W.smooth = t => { t = W.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  W.easeOut = t => 1 - Math.pow(1 - W.clamp(t, 0, 1), 3);
  W.easeInOut = t => { t = W.clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  /* Frame-rate independent ease toward a target */
  W.approach = (v, target, rate, dt) => v + (target - v) * (1 - Math.exp(-rate * dt));
  W.TAU = Math.PI * 2;

  /* Seeded random (mulberry32). Same seed, same painting, every time. */
  W.rng = function (seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  W.noise1 = function (seed) {
    const r = W.rng(seed), n = 1024, v = new Float32Array(n);
    for (let i = 0; i < n; i++) v[i] = r();
    return function (x) {
      const i = Math.floor(x), f = x - i;
      const a = v[((i % n) + n) % n], b = v[(((i + 1) % n) + n) % n];
      const u = f * f * (3 - 2 * f);
      return a + (b - a) * u;
    };
  };
  W.fbm1 = function (seed, oct) {
    const ns = [];
    for (let i = 0; i < oct; i++) ns.push(W.noise1(seed + i * 101));
    return function (x) {
      let s = 0, a = 1, f = 1, t = 0;
      for (let i = 0; i < oct; i++) { s += ns[i](x * f) * a; t += a; a *= 0.5; f *= 2.03; }
      return s / t;
    };
  };

  /* Colours are hex strings so they can be mixed again and again */
  const cache = {};
  W.rgb = function (hex) {
    if (cache[hex]) return cache[hex];
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return (cache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  };
  const hex2 = v => { v = Math.round(W.clamp(v, 0, 255)); return (v < 16 ? '0' : '') + v.toString(16); };
  W.mix = function (a, b, t) {
    const A = W.rgb(a), B = W.rgb(b);
    return '#' + hex2(A[0] + (B[0] - A[0]) * t) + hex2(A[1] + (B[1] - A[1]) * t) + hex2(A[2] + (B[2] - A[2]) * t);
  };
  W.rgba = function (c, a) { const A = W.rgb(c); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; };
  /* Lighten toward warm white, darken toward plum (never grey) */
  W.shade = (c, amt) => (amt >= 0 ? W.mix(c, '#fff6ea', amt) : W.mix(c, '#24182e', -amt));

  W.canvas = function (w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  };

  W.store = {
    get(k, d) { try { const v = localStorage.getItem('ww:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ww:' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    clear() { try { Object.keys(localStorage).filter(k => k.indexOf('ww:') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) { } }
  };
})(WW);
