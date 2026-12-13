/**
 * Nexify Scroll Effects — Runtime Scroll-Reveal, Progress Bar, Count-Up & Parallax
 * Automatically targets content blocks below the hero without altering HTML structure.
 * Leaves navbar, hero section, canvases (#nxStarfield / #nxGlobeCanvas), fixed/sticky
 * controls, and marquee tracks untouched.
 */
(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Helpers ────────────────────────────────────────────────────────────── */
  function isExcluded(el) {
    if (!el || el.nodeType !== 1) return true;
    if (
      el.closest(
        '.nx-header, #nxHeader, .nx-hero, #home, .nx-modal-backdrop, #nxModal, .cw-root, .cc-root'
      )
    ) {
      return true;
    }
    const tag = el.tagName;
    if (tag === 'CANVAS' || tag === 'SCRIPT' || tag === 'STYLE') return true;
    const pos = window.getComputedStyle(el).position;
    return pos === 'fixed' || pos === 'sticky';
  }

  /* ── 1. Top Purple Gradient Scroll-Progress Bar ─────────────────────────── */
  function initScrollProgress() {
    if (prefersReducedMotion || document.querySelector('.nx-scroll-progress')) return;

    const track = document.createElement('div');
    track.className = 'nx-scroll-progress';
    track.setAttribute('aria-hidden', 'true');

    const bar = document.createElement('div');
    bar.className = 'nx-scroll-progress-bar';
    track.appendChild(bar);
    document.body.appendChild(track);

    let rafPending = false;

    function updateBar() {
      rafPending = false;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }

    function requestUpdate() {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateBar);
      }
    }

    updateBar();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
  }

  /* ── 2. Soft Parallax for Section Glows / Decorative Backdrops ──────────── */
  function initSoftParallax() {
    if (prefersReducedMotion) return;

    const parallaxTargets = [];
    document.querySelectorAll('.nx-gyro-aura').forEach(function (el) {
      if (!isExcluded(el)) parallaxTargets.push({ el: el, range: 14 });
    });
    document.querySelectorAll('.nx-roadmap-visual-card').forEach(function (el) {
      if (!isExcluded(el)) parallaxTargets.push({ el: el, range: 10 });
    });

    if (!parallaxTargets.length) return;

    let rafPending = false;

    function updateParallax() {
      rafPending = false;
      const vh = window.innerHeight || 800;
      parallaxTargets.forEach(function (item) {
        const rect = item.el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) return;
        const centerProgress = (rect.top + rect.height / 2 - vh / 2) / vh; // ~[-0.7, 0.7]
        const offset = Math.max(-item.range, Math.min(item.range, centerProgress * -item.range * 1.4));
        item.el.style.setProperty('--nx-parallax-y', offset.toFixed(2) + 'px');
      });
    }

    function scheduleParallax() {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateParallax);
      }
    }

    updateParallax();
    window.addEventListener('scroll', scheduleParallax, { passive: true });
    window.addEventListener('resize', scheduleParallax, { passive: true });
  }

  /* ── 3. Animated Numeric Stat Count-Up ──────────────────────────────────── */
  function initStatCounters() {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

    const candidates = document.querySelectorAll(
      '.nx-seo-stat, .nx-rev-growth, .nx-rev-amount, .nx-fstat strong, [data-count]'
    );
    const counters = [];

    candidates.forEach(function (el) {
      if (isExcluded(el)) return;
      const raw = (el.textContent || '').trim();
      const match = raw.match(/^([+$€£]?)(-?\d[\d,.]*)([%a-zA-Z+]*)$/);
      if (!match) return;

      const numericStr = match[2].replace(/,/g, '');
      const target = Number(numericStr);
      if (!Number.isFinite(target) || target === 0) return;

      const decimals = (numericStr.split('.')[1] || '').length;
      counters.push({
        el: el,
        prefix: match[1] || '',
        target: target,
        suffix: match[3] || '',
        hasCommas: match[2].indexOf(',') !== -1,
        decimals: decimals
      });
    });

    if (!counters.length) return;

    function formatValue(cfg, value) {
      const fixed = cfg.decimals > 0 ? value.toFixed(cfg.decimals) : String(Math.round(value));
      if (!cfg.hasCommas) return cfg.prefix + fixed + cfg.suffix;
      const parts = fixed.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return cfg.prefix + parts.join('.') + cfg.suffix;
    }

    const counterObserver = new window.IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const cfg = counters.find(function (c) {
            return c.el === entry.target;
          });
          observer.unobserve(entry.target);
          if (!cfg) return;

          const startTime = window.performance ? window.performance.now() : Date.now();
          const duration = 1100;

          function step(now) {
            const elapsed = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - elapsed, 3);
            cfg.el.textContent = formatValue(cfg, cfg.target * eased);
            if (elapsed < 1) {
              window.requestAnimationFrame(step);
            } else {
              cfg.el.textContent = formatValue(cfg, cfg.target);
            }
          }

          window.requestAnimationFrame(step);
        });
      },
      { threshold: 0.35 }
    );

    counters.forEach(function (cfg) {
      counterObserver.observe(cfg.el);
    });
  }

  /* ── 4. Runtime Scroll-Reveal Choreography (IntersectionObserver) ────────── */
  function assignReveal(el, variant, delaySec) {
    if (!el || isExcluded(el) || el.classList.contains('nx-reveal')) return;
    el.classList.add('nx-reveal');
    if (variant) {
      el.classList.add('nx-reveal--' + variant);
    }
    if (typeof delaySec === 'number' && delaySec > 0) {
      el.style.setProperty('--nx-reveal-delay', delaySec.toFixed(2) + 's');
    }
  }

  /** Group grid items into visual rows so stagger resets cleanly per row (0.1s increments). */
  function assignGridStagger(cards, variant) {
    const valid = Array.prototype.filter.call(cards, function (el) {
      return !isExcluded(el);
    });
    if (!valid.length) return;

    const rows = [];
    valid.forEach(function (el) {
      const top = Math.round(el.getBoundingClientRect().top + window.scrollY);
      let row = rows.find(function (r) {
        return Math.abs(r.top - top) <= 28;
      });
      if (!row) {
        row = { top: top, items: [] };
        rows.push(row);
      }
      row.items.push(el);
    });

    rows.forEach(function (row) {
      row.items.forEach(function (el, idxInRow) {
        assignReveal(el, variant, Math.min(idxInRow * 0.1, 0.4));
      });
    });
  }

  function collectRevealTargets() {
    // Stack / Marquee section
    assignReveal(document.querySelector('.nx-stack-eyebrow'), 'up', 0);
    assignReveal(document.querySelector('.nx-stack-title'), 'up', 0.08);
    assignReveal(document.querySelector('.nx-marquee-viewport'), 'up', 0.14);

    // Agency section (Left copy from left, right gyro visual zoom-in)
    const agencyLeft = document.querySelector('.nx-agency-grid > div:first-child');
    if (agencyLeft) {
      Array.prototype.forEach.call(agencyLeft.children, function (child, idx) {
        assignReveal(child, 'left', Math.min(idx * 0.08, 0.32));
      });
    }
    assignReveal(document.querySelector('.nx-agency-visual'), 'zoom', 0.12);

    // Roadmap section head + alternating 2-column feature rows
    assignReveal(document.querySelector('.nx-roadmap-title'), 'up', 0);
    assignReveal(document.querySelector('.nx-roadmap-sub'), 'up', 0.1);

    document.querySelectorAll('.nx-roadmap-grid').forEach(function (grid) {
      const isReversed = grid.classList.contains('nx-roadmap-grid-reverse');
      const visual = grid.querySelector('.nx-roadmap-visual-card');
      const content = grid.querySelector('.nx-roadmap-content');

      assignReveal(visual, isReversed ? 'right' : 'zoom', 0.05);
      if (content) {
        const contentDir = isReversed ? 'left' : 'right';
        Array.prototype.forEach.call(content.children, function (child, idx) {
          assignReveal(child, contentDir, Math.min(idx * 0.08, 0.32));
        });
      }
    });

    // More Services header + 0.1s staggered cards
    assignReveal(document.querySelector('.nx-ms-head'), 'up', 0);
    assignGridStagger(document.querySelectorAll('.nx-ms-grid > .nx-ms-card'), 'up');

    // Why Nexify heading + 0.1s staggered cards
    assignReveal(document.querySelector('.nx-why-title'), 'up', 0);
    assignGridStagger(document.querySelectorAll('.nx-why-grid > .nx-why-card'), 'up');

    // Core Capabilities & Solutions + Build Process sections
    document.querySelectorAll('.nx-section .nx-section-head').forEach(function (head) {
      Array.prototype.forEach.call(head.children, function (child, idx) {
        assignReveal(child, 'up', Math.min(idx * 0.08, 0.24));
      });
    });
    assignGridStagger(document.querySelectorAll('.nx-services-grid > .nx-card'), 'up');
    assignGridStagger(document.querySelectorAll('.nx-process-grid > .nx-card'), 'up');

    // Vision / Team section (left copy from left, right stat tiles staggered)
    const visionLeft = document.querySelector('.nx-vision-panel > div:first-child');
    if (visionLeft) {
      Array.prototype.forEach.call(visionLeft.children, function (child, idx) {
        assignReveal(child, 'left', Math.min(idx * 0.08, 0.28));
      });
    }
    assignGridStagger(document.querySelectorAll('.nx-founder-stats > .nx-fstat'), 'right');

    // Footer columns + list items + bottom bar
    const footerCols = document.querySelectorAll('.nx-footer-grid > div');
    footerCols.forEach(function (col, idx) {
      assignReveal(col, 'up', Math.min(idx * 0.1, 0.3));
    });
    assignReveal(document.querySelector('.nx-fbottom'), 'up', 0.12);
  }

  function revealElement(el) {
    if (!el || el.classList.contains('nx-revealed')) return;
    el.classList.add('nx-revealed');

    const cleanup = function () {
      el.classList.add('nx-reveal-done');
    };
    el.addEventListener(
      'transitionend',
      function onEnd(e) {
        if (e.target === el) {
          el.removeEventListener('transitionend', onEnd);
          cleanup();
        }
      }
    );
    window.setTimeout(cleanup, 1100);
  }

  function initScrollReveal() {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      return;
    }

    try {
      collectRevealTargets();
      const targets = document.querySelectorAll('.nx-reveal');
      if (!targets.length) return;

      document.documentElement.classList.add('nx-sr-ready');

      const vh = window.innerHeight || 800;
      const pending = [];

      targets.forEach(function (el) {
        const rect = el.getBoundingClientRect();
        // Reveal elements already above the viewport immediately so scrolling back never flickers
        if (rect.bottom < 0) {
          el.style.setProperty('--nx-reveal-delay', '0s');
          el.classList.add('nx-revealed', 'nx-reveal-done');
        } else {
          pending.push(el);
        }
      });

      if (!pending.length) return;

      const observer = new window.IntersectionObserver(
        function (entries, obs) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting || entry.boundingClientRect.top < vh * 0.96) {
              revealElement(entry.target);
              obs.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.08,
          rootMargin: '0px 0px -40px 0px'
        }
      );

      pending.forEach(function (el) {
        observer.observe(el);
      });

      // Fallback pass on scroll for fast jumps / small viewports
      window.addEventListener(
        'scroll',
        function () {
          const curVh = window.innerHeight || 800;
          pending.forEach(function (el) {
            if (el.classList.contains('nx-revealed')) return;
            const r = el.getBoundingClientRect();
            if (r.top <= curVh * 0.96) {
              revealElement(el);
              observer.unobserve(el);
            }
          });
        },
        { passive: true }
      );
    } catch (_) {
      // Fallback: ensure everything stays completely visible on unexpected runtime error
      document.documentElement.classList.remove('nx-sr-ready');
    }
  }

  function initAll() {
    initScrollProgress();
    initScrollReveal();
    initSoftParallax();
    initStatCounters();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll, { once: true });
  } else {
    initAll();
  }
})();
