/* =========================================================
   NOUSHAD JUBAYER TAFIF — PORTFOLIO JAVASCRIPT
========================================================= */
(function () {
  'use strict';

  /* 01. SMOOTH ANCHOR SCROLLING */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var targetId = this.getAttribute('href');
      if (!targetId || targetId === '#') return;
      var target = document.querySelector(targetId);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* 02. PAGE LOADED */
  window.addEventListener('load', function () {
    document.body.classList.add('loaded');
  }, { once: true });
})();
