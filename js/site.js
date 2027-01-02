// Vallentes site script. No cookies, no storage, no third-party code until a visitor goes for the buy button.
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.add('js');

  // Offers with an end date disappear on time
  d.querySelectorAll('[data-ends]').forEach(function (x) { if (Date.now() >= Date.parse(x.dataset.ends)) x.hidden = true; });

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

  // Counting: our own small counter. No cookies, nothing stored on the device, no IP address kept.
  // The number below lives only as long as the open page, so a click can be matched to a visit.
  var meta = d.querySelector('meta[name="vg-analytics"]'), to = meta && meta.content;
  var view = Math.random().toString(36).slice(2, 12), ua = navigator.userAgent, info;
  function facts() {
    var ref = '', zone = '';
    try { ref = d.referrer ? new URL(d.referrer).host : ''; } catch (e) {}
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var paid = here.has('gclid') || here.has('gbraid') || here.has('wbraid') || here.has('gad_source') ? 'youtube-ads'
      : here.has('twclid') ? 'x-ads' : here.has('ttclid') ? 'tiktok-ads' : '';
    var android = /Android/.test(ua), ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1);
    return {
      view: view, path: location.pathname,
      source: camp.get('utm_source') || paid || (ref === location.host ? 'internal' : ref) || 'direct',
      campaign: [camp.get('utm_campaign'), camp.get('utm_content')].filter(Boolean).join(' / '),
      ref: ref, country: zone,
      device: navigator.webdriver || /bot|crawl|spider|Headless/i.test(ua) ? 'robot' : /SMART-TV|Tizen|Web0S|AppleTV|GoogleTV|BRAVIA/i.test(ua) ? 'tv' : /iPad|Tablet/.test(ua) || (android && !/Mobile/.test(ua)) ? 'tablet' : android || ios ? 'phone' : 'computer',
      os: ios ? 'iOS' : android ? 'Android' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Mac/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'other'
    };
  }
  function count(name) {
    d.dispatchEvent(new CustomEvent('vg:event', { detail: name }));
    if (!to || !/vallentes\.com$/.test(location.hostname)) return;
    info = info || facts();
    // text/plain needs no extra permission request, and keepalive lets it finish while the store page opens
    fetch(to, { method: 'POST', mode: 'cors', credentials: 'omit', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(Object.assign({ event: name }, info)) }).catch(function () {});
  }
  count('page');
  var seen = 0, timer = setInterval(function () {
    if (d.visibilityState === 'visible' && ++seen === 10) { clearInterval(timer); count('stay 10s'); }
  }, 1000);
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
