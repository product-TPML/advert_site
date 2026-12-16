/* Progressive enhancement only — the page is complete without this script. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* 1. Sticky header shadow */
  var header = document.querySelector('[data-header]');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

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

  /* 3. Bars grow in when scrolled into view */
  var bars = document.querySelectorAll('.bars');
  if (hasIO && !reduceMotion) {
    var bio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); bio.unobserve(e.target); }
      });
    }, { threshold: 0.3 });
    bars.forEach(function (el) { bio.observe(el); });
  } else {
    bars.forEach(function (el) { el.classList.add('is-in'); });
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
        if (link) {
          link.setAttribute('aria-current', 'true');
          if (link.scrollIntoView && window.innerWidth < 860) {
            var list = link.closest('ul');
            if (list) list.scrollTo({ left: link.offsetLeft - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
          }
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) nio.observe(sec);
    });
  }

  /* 5. Ad-formats drawer: open from links, default to the mobile view on phones */
  var drawer = document.getElementById('formats');
  function openFormats(scroll) {
    if (!drawer) return;
    drawer.open = true;
    if (scroll) drawer.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }
  if (drawer) {
    drawer.addEventListener('toggle', function () {
      if (drawer.open && window.innerWidth < 760 && !drawer.dataset.seen) {
        var mob = document.getElementById('dev-mobile');
        if (mob) mob.checked = true;
      }
      if (drawer.open) drawer.dataset.seen = '1';
    });
    document.querySelectorAll('[data-open-formats]').forEach(function (a) {
      a.addEventListener('click', function (ev) { ev.preventDefault(); openFormats(true); });
    });
    if (location.hash === '#formats') openFormats(false);
  }

  /* 6. Sticky mobile action bar: step aside while the contact section is on screen */
  var bar = document.querySelector('[data-action-bar]');
  var contact = document.getElementById('contact');
  if (bar && contact && hasIO) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { bar.classList.toggle('is-hidden', e.isIntersecting); });
    }, { rootMargin: '0px 0px -30% 0px' }).observe(contact);
  }

  /* 7. Enquiry form → pre-filled email (nothing is sent or stored by this page) */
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

  /* 8. Analytics hooks: pushes to dataLayer (GA4 / GTM) if present */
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
