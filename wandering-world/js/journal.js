/* journal.js: the trail journal. Not a quest log: a scrapbook of moments.
   Each entry keeps a small "photo" taken from the game the moment it happened. */
'use strict';
(function (W) {
  const J = W.journal = {};
  J.ENTRIES = [
    { id: 'trailhead', title: 'Larkspur Trail', text: "First morning in the valley. Scout was already at the trailhead, tail going, like he'd been waiting all his life." },
    { id: 'meadow', title: 'Larkspur Meadow', text: 'Wildflowers up to his ears. He sneezed twice and kept going.' },
    { id: 'butterfly', title: 'A Butterfly, Escaped', text: 'Scout gave chase. The butterfly won. It usually does.' },
    { id: 'deer', title: 'Deer in the Far Meadow', text: 'Two mule deer grazing like they owned the valley. Scout froze, one paw up, and watched.' },
    { id: 'bridge', title: 'The Stone Bridge', text: 'Old stone, older than the trail. Somebody built it to last.' },
    { id: 'bell', title: 'Something Buried', text: 'Scout dug up a little brass bell, green with age. It rings like it remembers something.' },
    { id: 'fire', title: 'A Quiet Fire', text: 'Coffee, a crackling fire, and a dog snoring against my boot.' },
    { id: 'tower', title: 'The Old Tower', text: 'A round tower half swallowed by the hill. Too small a door for me. Not for him.' },
    { id: 'page', title: 'A Torn Page', text: '"...wake the tower, and the hill will lend you its stair..."' },
    { id: 'inside', title: 'Inside the Tower', text: 'He came back dusty and proud. Whatever he did in there, the hill answered.' },
    { id: 'stairs', title: 'The Hidden Stair', text: 'Stones slid up out of the ground, one by one, like they had been waiting to be asked.' },
    { id: 'overlook', title: 'The Hidden Overlook', text: "The whole valley below us, and a far-off castle I can't explain. We sat a long while." }
  ];
  J.got = W.store.get('journal', {});
  J.photos = {};
  J.has = id => !!J.got[id];

  /* Record a moment. capture(): returns a dataURL photo or null. */
  J.record = function (id, capture) {
    if (J.got[id]) return false;
    const e = J.ENTRIES.find(x => x.id === id); if (!e) return false;
    J.got[id] = Date.now();
    let photo = null;
    try { photo = capture ? capture() : null; } catch (err) { photo = null; }
    if (photo) { J.photos[id] = photo; try { localStorage.setItem('ww:photo:' + id, photo); } catch (err) { } }
    W.store.set('journal', J.got);
    W.ui.toast('Added to journal: ' + e.title);
    W.ui.journalDot(true);
    W.audio.play('chime');
    return true;
  };
  J.photo = function (id) {
    if (J.photos[id]) return J.photos[id];
    try { return localStorage.getItem('ww:photo:' + id); } catch (e) { return null; }
  };
  J.reset = function () { J.got = {}; J.photos = {}; };

  J.render = function () {
    const box = document.getElementById('journalPages');
    const found = J.ENTRIES.filter(e => J.got[e.id]).length;
    document.getElementById('journalCount').textContent = found + ' of ' + J.ENTRIES.length + ' moments';
    box.textContent = '';
    J.ENTRIES.forEach((e, i) => {
      const el = document.createElement('div');
      const have = !!J.got[e.id];
      el.className = 'entry' + (have ? '' : ' locked');
      el.style.setProperty('--r', ((i * 37) % 5 - 2) * .8 + 'deg');
      const tape = document.createElement('div'); tape.className = 'tape';
      const ph = document.createElement('div'); ph.className = 'photo';
      const src = have ? J.photo(e.id) : null;
      if (src) { const img = document.createElement('img'); img.alt = e.title; img.src = src; ph.appendChild(img); }
      else { const b = document.createElement('div'); b.className = 'blank'; b.textContent = have ? '✎' : '?'; ph.appendChild(b); }
      const h = document.createElement('h3'); h.textContent = have ? e.title : 'Not yet found';
      const p = document.createElement('p'); p.textContent = have ? e.text : 'Keep wandering.';
      el.append(tape, ph, h, p);
      box.appendChild(el);
    });
  };
})(WW);
