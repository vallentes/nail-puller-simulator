// Vallentes site script. No cookies, no storage, no third-party code until a visitor goes for the buy button.
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.add('js');

  // Menu on small screens
  var btn = d.querySelector('.menu'), nav = d.getElementById('nav');
  if (btn) btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });

  // Campaign tags travel with the visitor through the address only (nothing is stored on the device).
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  var here = new URLSearchParams(location.search), camp = new URLSearchParams();
  KEYS.forEach(function (k) { var v = here.get(k); if (v && /^[\w.\-]{1,60}$/.test(v)) camp.set(k, v); });
  if (camp.toString()) d.querySelectorAll('a[href^="/"]').forEach(function (a) {
    var u = new URL(a.href);
    camp.forEach(function (v, k) { u.searchParams.set(k, v); });
    a.href = u.pathname + u.search + u.hash;
  });

  // Counting. Off until studio.json names a provider. A click on a store button is a click, never a sale.
  var meta = d.querySelector('meta[name="vg-analytics"]');
  function count(name) {
    var src = camp.get('utm_source');
    var ev = name + (src ? ' from ' + src : '');
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: ev, title: ev, event: true });
    d.dispatchEvent(new CustomEvent('vg:event', { detail: ev }));
  }
  if (meta && meta.content) {
    var g = d.createElement('script');
    g.async = true; g.src = '/js/count.js'; g.dataset.goatcounter = meta.content;
    d.head.appendChild(g);
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest('[data-event]');
    if (a) count(a.dataset.event);
  });

  // Trailer: started, half way, finished
  d.querySelectorAll('video[data-video]').forEach(function (v) {
    var n = 'trailer ' + v.dataset.video, half = false, started = false;
    v.addEventListener('play', function () { if (!started) { started = true; count(n + ' play'); } });
    v.addEventListener('timeupdate', function () { if (!half && v.duration && v.currentTime > v.duration / 2) { half = true; count(n + ' half'); } });
    v.addEventListener('ended', function () { count(n + ' end'); });
  });
  d.querySelectorAll('[data-play]').forEach(function (a) {
    a.addEventListener('click', function () {
      var v = d.getElementById(a.dataset.play);
      if (v) { var p = v.play(); if (p) p.catch(function () {}); }
    });
  });

  // Short silent loops play while they are on screen, unless the visitor asked for less motion
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { var p = x.target.play(); if (p) p.catch(function () {}); } else x.target.pause(); });
    }, { threshold: 0.35 });
    d.querySelectorAll('video[loop]').forEach(function (v) { io.observe(v); });
  }

  // itch.io purchase window. The plain link works without it; the official script loads when somebody reaches for the button.
  var buys = d.querySelectorAll('a[data-itch-game]');
  var asked = false;
  function loadItch() {
    if (asked) return; asked = true;
    var s = d.createElement('script');
    s.src = 'https://static.itch.io/api.js';
    s.onload = function () {
      buys.forEach(function (b) {
        if (window.Itch) window.Itch.attachBuyButton(b, { user: b.dataset.itchUser, game: b.dataset.itchGame });
      });
    };
    d.head.appendChild(s);
  }
  buys.forEach(function (b) {
    b.addEventListener('pointerenter', loadItch);
    b.addEventListener('focus', loadItch);
  });

  // Picture viewer
  var dlg = d.getElementById('viewer');
  if (dlg && dlg.showModal) {
    var pics = [].slice.call(d.querySelectorAll('[data-full]')), at = 0;
    var img = dlg.querySelector('img'), cap = dlg.querySelector('span');
    var show = function (i) {
      at = (i + pics.length) % pics.length;
      img.src = pics[at].dataset.full; img.alt = pics[at].querySelector('img').alt;
      cap.textContent = img.alt;
    };
    pics.forEach(function (p, i) { p.addEventListener('click', function () { show(i); dlg.showModal(); }); });
    dlg.querySelector('[data-prev]').addEventListener('click', function () { show(at - 1); });
    dlg.querySelector('[data-next]').addEventListener('click', function () { show(at + 1); });
    dlg.querySelector('[data-close]').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  }

  // Release news by email: opens the visitor's own mail app with the consent text, so nothing is sent behind their back.
  var f = d.getElementById('news-form');
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!f.reportValidity()) return;
    count('newsletter request');
    var body = 'Please add ' + f.email.value + ' to the Vallentes Games release news.\n\n' +
      'I agree that Vallentes Games uses this address to email me about its games. I can stop this at any time by replying "stop".';
    location.href = 'mailto:' + f.dataset.to + '?subject=' + encodeURIComponent('Release news: subscribe') + '&body=' + encodeURIComponent(body);
    d.getElementById('news-done').hidden = false;
  });
})();
