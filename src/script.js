/* Progressive enhancement only — the page is complete without this script. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var compact = window.matchMedia('(max-width: 900px)'); // the header hides on scroll at this width

  /* 0. Review aid: switch the yellow placeholder highlight off with ?ph=off,
        or live from the prototype toolbar (messages from the parent frame only). */
  function setPlaceholderHighlight(on) { doc.classList.toggle('ph-off', !on); }
  if (/[?&]ph=off(&|$)/.test(location.search)) setPlaceholderHighlight(false);
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || window.parent === window) return;
    if (e.data && e.data.type === 'adv-ph') setPlaceholderHighlight(e.data.on !== false);
  });

  /* 1. One scroll handler (rAF-throttled):
        - header shadow
        - mobile: header slides away going down, returns on a small scroll up
        - sticky section bars get .is-stuck while pinned */
  var header = document.querySelector('[data-header]');
  var bars = Array.prototype.slice.call(document.querySelectorAll('[data-bar]'));
  var lastY = window.scrollY;
  var hidden = false;
  var jumpUntil = 0; // while an anchor jump is scrolling, keep the header out of the way
  var ticking = false;

  function setHidden(h) {
    if (h === hidden) return;
    hidden = h;
    doc.classList.toggle('hdr-hidden', h);
  }

  function headerHeight() { return header ? header.offsetHeight : 0; }

  function onFrame() {
    ticking = false;
    var y = window.scrollY;
    var hh = headerHeight();
    if (header) header.classList.toggle('is-scrolled', y > 8);

    if (compact.matches && header) {
      var dy = y - lastY;
      var focusInHeader = header.contains(document.activeElement);
      if (y <= hh || focusInHeader) { setHidden(false); lastY = y; }
      else if (Date.now() < jumpUntil) { setHidden(true); lastY = y; }
      else if (dy > 8) { setHidden(true); lastY = y; }
      else if (dy < -6) { setHidden(false); lastY = y; }
    } else {
      setHidden(false);
      lastY = y;
    }

    // a bar is "stuck" when its section has scrolled up under it
    var stickTop = compact.matches && hidden ? 0 : hh;
    for (var i = 0; i < bars.length; i++) {
      var sec = bars[i].parentElement.getBoundingClientRect();
      bars[i].classList.toggle('is-stuck', sec.top < stickTop - 1 && sec.bottom > stickTop + bars[i].offsetHeight);
    }
  }
  function requestFrame() {
    if (!ticking) { ticking = true; requestAnimationFrame(onFrame); }
  }
  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame, { passive: true });
  onFrame();

  // In-page links on mobile: hide the header so the section's own bar is what you see.
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a || !compact.matches) return;
    var id = a.getAttribute('href').slice(1);
    if (!id || !document.getElementById(id)) return;
    jumpUntil = Date.now() + (reduceMotion ? 150 : 1000);
    setHidden(true);
  });

  /* 2. Count-up for numeric stats (placeholders are left untouched) */
  var counters = document.querySelectorAll('[data-count]');
  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var decimals = (el.getAttribute('data-count').split('.')[1] || '').length;
    var start = null;
    var dur = 1200;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (counters.length && hasIO && !reduceMotion) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCounter(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* 3. Audience bars grow in when scrolled into view */
  var barCards = document.querySelectorAll('.bars');
  if (hasIO && !reduceMotion) {
    var bio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); bio.unobserve(e.target); }
      });
    }, { threshold: 0.3 });
    barCards.forEach(function (el) { bio.observe(el); });
  } else {
    barCards.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* 4. Highlight the current section in the nav */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.main-nav a[href^="#"]'));
  if (navLinks.length && hasIO) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var nio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
        var link = byId[e.target.id];
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) nio.observe(sec);
    });
  }

  /* 5. "Why us" swipe carousel on phones: dots follow the visible card, tap a dot to go to it */
  var carousel = document.querySelector('[data-carousel]');
  var dots = document.querySelector('[data-dots]');
  if (carousel && dots) {
    var cards = Array.prototype.slice.call(carousel.children);
    var dotEls = Array.prototype.slice.call(dots.children);
    var setDot = function (n) { dotEls.forEach(function (d, i) { d.classList.toggle('is-on', i === n); }); };
    if (hasIO) {
      var kio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) setDot(cards.indexOf(e.target)); });
      }, { root: carousel, threshold: 0.6 });
      cards.forEach(function (c) { kio.observe(c); });
    }
    dotEls.forEach(function (d, i) {
      d.addEventListener('click', function () {
        carousel.scrollTo({ left: cards[i].offsetLeft - carousel.offsetLeft - parseFloat(getComputedStyle(carousel).paddingLeft), behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
    // only a scrolling carousel needs to be a keyboard-focusable region
    var markRegion = function () {
      var scrolls = carousel.scrollWidth > carousel.clientWidth + 4;
      if (scrolls) {
        carousel.setAttribute('tabindex', '0');
        carousel.setAttribute('role', 'region');
        carousel.setAttribute('aria-label', carousel.getAttribute('data-label') || '');
      } else {
        carousel.removeAttribute('tabindex');
        carousel.removeAttribute('role');
        carousel.removeAttribute('aria-label');
      }
    };
    markRegion();
        window.addEventListener('resize', markRegion, { passive: true });
  }

  /* 6. Format explorer: starts on the Mobile view (set in the markup); the highlight pulse runs only on screen */
  var gallery = document.querySelector('[data-gallery]');
  if (gallery) {
    // The Mobile/Desktop thumb squashes as it slides, but only once someone uses it (never on page load).
    var devSwitch = gallery.querySelector('.dev-switch');
    if (devSwitch) devSwitch.addEventListener('change', function () { devSwitch.classList.add('is-used'); });
    // Tapping a slot in the wireframe selects that format, like tapping it in the list.
    // (Set in code rather than with <label>s, so the radio's spoken name stays clean and focus doesn't jump.)
    gallery.addEventListener('click', function (ev) {
      var slot = ev.target.closest && ev.target.closest('[data-pick]');
      if (!slot) return;
      var radio = document.getElementById(slot.getAttribute('data-pick'));
      if (!radio || radio.checked) return;
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
      track('format-slot-' + radio.value);
    });
    // On phones the format list is one sideways row: slide it (sideways only, never the page) so the choice is in view.
    gallery.addEventListener('change', function (ev) {
      var radio = ev.target;
      if (!radio.name || radio.name.indexOf('fmt-') !== 0) return;
      var chip = gallery.querySelector('label[for="' + radio.id + '"]');
      var row = chip && chip.parentNode;
      if (!row || row.scrollWidth <= row.clientWidth + 1) return;
      var c = chip.getBoundingClientRect(), r = row.getBoundingClientRect();
      var left = row.scrollLeft + (c.left - r.left) - (row.clientWidth - c.width) / 2;
      row.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { gallery.classList.toggle('is-live', e.isIntersecting); });
      }).observe(gallery);
    } else {
      gallery.classList.add('is-live');
    }
  }

  /* 7. Sticky mobile action bar: step aside while the contact section is on screen */
  var actionBar = document.querySelector('[data-action-bar]');
  var contact = document.getElementById('contact');
  if (actionBar && contact && hasIO) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { actionBar.classList.toggle('is-hidden', e.isIntersecting); });
    }, { rootMargin: '0px 0px -30% 0px' }).observe(contact);
  }

  /* 8. Enquiry form → pre-filled email (nothing is sent or stored by this page) */
  var form = document.getElementById('enquiry');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (form.reportValidity && !form.reportValidity()) return;
      var lines = [];
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || !el.value) return;
        var label = form.querySelector('label[for="' + el.id + '"]');
        var text = label ? label.textContent.replace(/\*\s*$/, '').trim() : el.name;
        lines.push(text + ': ' + el.value.trim());
      });
      var subject = form.getAttribute('data-subject') || '';
      var company = form.elements.company && form.elements.company.value.trim();
      if (company) subject += ' – ' + company;
      var href = 'mailto:' + form.getAttribute('data-to') +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(lines.join('\n'));
      track('enquiry-submit');
      window.location.href = href;
    });
  }

  /* 9. Analytics hooks: pushes to dataLayer (GA4 / GTM) if present */
  function track(name) {
    if (window.dataLayer && typeof window.dataLayer.push === 'function') {
      window.dataLayer.push({ event: 'advertise_page_click', click_name: name, page_brand: document.body.className });
    }
  }
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest && ev.target.closest('[data-track]');
    if (el && el.getAttribute('data-track') !== 'enquiry-submit') track(el.getAttribute('data-track'));
  });
})();
