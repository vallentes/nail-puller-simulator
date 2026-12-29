// Free browser games: on a computer the game opens inside the page, on a phone the link opens it full size.
// Also shows your own saved results. They are read from this browser and stay in it.
(function () {
  'use strict';
  var d = document, box = d.querySelector('.player'), today = new Date().toISOString().slice(0, 10);
  if (box) {
    var a = box.querySelector('a'), full = d.querySelector('[data-full-screen]');
    var phone = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
    if (phone && box.hasAttribute('data-desktop')) {
      box.classList.add('no');
      var p = d.createElement('p'); p.className = 'sorry';
      p.textContent = 'The 3D game needs a computer. On your phone you get a small version.';
      a.querySelector('.btn').textContent = 'Play'; box.appendChild(p);
    } else if (!phone && innerWidth > 800) {
      a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        var f = d.createElement('iframe');
        f.title = d.querySelector('h1').textContent; f.allow = 'fullscreen; autoplay; clipboard-write; web-share'; f.src = a.getAttribute('href');
        f.addEventListener('load', function () { f.focus({ preventScroll: true }); });
        // wait a moment, so the click is counted before the link goes away
        setTimeout(function () { box.replaceChildren(f); box.scrollIntoView({ block: 'start' }); }, 0);
        if (full && d.fullscreenEnabled) { full.hidden = false; full.onclick = function () { f.requestFullscreen(); f.focus(); }; }
      });
    }
  }
  function saved(id) { try { return JSON.parse(localStorage.getItem('vg-' + id)); } catch (e) { return null; } }
  d.querySelectorAll('[data-save],[data-daily]').forEach(function (n) {
    var day = n.dataset.daily, s = saved(day || n.dataset.save), m = n.querySelector('.mine'), t = [];
    if (!s || !m) return;
    var got = s.ach ? Object.keys(s.ach).length : 0, now = s.daily && s.daily.day === today;
    if (!day && got) t.push(got + (got === 1 ? ' trophy' : ' trophies'));
    if (now && s.daily.txt) t.push('Today: ' + s.daily.txt + (s.daily.streak > 1 ? ', ' + s.daily.streak + ' days in a row' : '')); else if (day && s.daily) t.push('Not played today');
    if (t.length) { m.textContent = t.join('. '); m.hidden = false; }
  });
})();
