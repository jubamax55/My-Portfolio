/**
 * Silky Damped Smooth Scroll (Slow, Controlled & Butter-Smooth Wheel/Trackpad Motion)
 * Works across all portfolio pages while respecting inner scroll containers, modals,
 * scrollbar dragging, keyboard navigation, and browser pinch-to-zoom.
 */
(function () {
  'use strict';

  // Keep native touch physics on touch-only mobile devices
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    return;
  }

  const SPEED_MULTIPLIER = 1.0;  // Full natural responsive scroll speed
  const LERP_FACTOR = 0.22;      // Snappy catch-up with silky-smooth easing tail
  const STOP_THRESHOLD = 0.35;   // Stop RAF cleanly once settled

  let currentY = window.scrollY || 0;
  let targetY = currentY;
  let lastAppliedY = currentY;
  let rafId = null;
  let lastTime = 0;

  function getMaxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function isScrollLocked() {
    if (document.body.classList.contains('intro-active')) return true;
    if (document.body.style.overflow === 'hidden') return true;
    if (document.documentElement.style.overflow === 'hidden') return true;
    if (document.querySelector('.footprints-lightbox.open')) return true;
    return false;
  }

  function findScrollableAncestor(el, deltaY) {
    while (el && el !== document.body && el !== documentElementOrNull()) {
      const style = window.getComputedStyle(el);
      const overflowY = style.overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
        const atTop = el.scrollTop <= 0 && deltaY < 0;
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && deltaY > 0;
        if (!atTop && !atBottom) {
          return el;
        }
      }
      el = el.parentElement;
    }
    return null;
  }

  function documentElementOrNull() {
    return document.documentElement;
  }

  function normalizeWheelDelta(e) {
    let dy = e.deltaY;
    if (e.deltaMode === 1) {
      dy *= 34;
    } else if (e.deltaMode === 2) {
      dy *= window.innerHeight * 0.85;
    }
    const maxStep = 280;
    if (dy > maxStep) dy = maxStep;
    if (dy < -maxStep) dy = -maxStep;
    return dy;
  }

  function tick(now) {
    if (!lastTime) lastTime = now;
    const dtMs = Math.min(34, Math.max(4, now - lastTime));
    lastTime = now;

    const alpha = 1 - Math.pow(1 - LERP_FACTOR, dtMs / 16.667);
    const diff = targetY - currentY;

    if (Math.abs(diff) <= STOP_THRESHOLD) {
      currentY = targetY;
      window.scrollTo(0, currentY);
      lastAppliedY = window.scrollY;
      rafId = null;
      lastTime = 0;
      return;
    }

    currentY += diff * alpha;
    window.scrollTo(0, currentY);
    lastAppliedY = window.scrollY;

    rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId === null) {
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  window.addEventListener(
    'wheel',
    function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.4) return;
      if (e.deltaY === 0) return;
      if (isScrollLocked()) return;
      if (findScrollableAncestor(e.target, e.deltaY)) return;

      e.preventDefault();

      if (rafId === null) {
        currentY = window.scrollY;
        targetY = currentY;
      }

      const scaledDelta = normalizeWheelDelta(e) * SPEED_MULTIPLIER;
      const maxScroll = getMaxScroll();
      targetY = Math.max(0, Math.min(maxScroll, targetY + scaledDelta));

      startLoop();
    },
    { passive: false }
  );

  window.addEventListener(
    'scroll',
    function () {
      const actualY = window.scrollY;
      if (Math.abs(actualY - lastAppliedY) > 2.5) {
        currentY = actualY;
        targetY = actualY;
        lastAppliedY = actualY;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
          lastTime = 0;
        }
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'resize',
    function () {
      const maxScroll = getMaxScroll();
      if (targetY > maxScroll) targetY = maxScroll;
      if (currentY > maxScroll) currentY = maxScroll;
    },
    { passive: true }
  );
})();

