/**
 * Global Custom 4-Layer Animated Cursor
 * Architecture:
 *   1. Core Dot    (32px) — instant follow, warm moving halo, softer rest tone
 *   2. Trail Dot   (48px) — lerp 0.28
 *   3. Inner Ring  (78px) — lerp 0.16
 *   4. Outer Ring  (96px) — lerp 0.10
 *
 * Easily adjust lerp speeds, rest timing, hover selectors, or dark/light
 * luminance detection threshold in CURSOR_CONFIG below (and dimensions/colors
 * in custom-cursor.css).
 */
(function () {
  'use strict';

  // Suppress custom cursor layer when page is rendered inside a card preview iframe
  try {
    var searchParams = new URLSearchParams(window.location.search);
    if (window.self !== window.top || searchParams.get('embed') === 'preview' || searchParams.get('preview') === '1') {
      return;
    }
  } catch (_) {
    return;
  }

  const CURSOR_CONFIG = {
    trailLerp: 0.28,
    innerLerp: 0.16,
    outerLerp: 0.10,
    restDelayMs: 95,
    convergeEpsilon: 0.08,
    themeSampleIntervalMs: 55,
    darkLuminanceThreshold: 0.42,
    hoverSelector:
      'a, button, [role="button"], [data-cursor="hover"], summary, label[for], input[type="range"], input[type="button"], input[type="submit"]',
    textInputSelector:
      'iframe, textarea, select, [contenteditable]:not([contenteditable="false"]), input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="file"])'
  };

  const fineHoverQuery = window.matchMedia
    ? window.matchMedia('(hover: hover) and (pointer: fine)')
    : { matches: true };

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  if (!fineHoverQuery.matches) return;

  let rootEl = null;
  let coreEl = null;
  let trailEl = null;
  let innerEl = null;
  let outerEl = null;

  let hasEntered = false;
  let isPressed = false;
  let rafId = null;
  let lastFrameMs = 0;
  let lastMoveMs = 0;
  let lastThemeSampleMs = 0;
  let lastInspectedNode = null;

  let targetX = -100;
  let targetY = -100;

  let trailX = -100;
  let trailY = -100;
  let innerX = -100;
  let innerY = -100;
  let outerX = -100;
  let outerY = -100;

  /* ── DOM Construction ──────────────────────────────────────────────── */
  function createCursorDOM() {
    if (rootEl) return;

    rootEl = document.createElement('div');
    rootEl.id = 'customCursorRoot';
    rootEl.className = 'cc-root';
    rootEl.setAttribute('aria-hidden', 'true');
    rootEl.setAttribute('data-cursor-theme', 'light');

    rootEl.innerHTML = [
      '<div class="cc-layer cc-layer--outer"><span class="cc-shape cc-shape--outer"></span></div>',
      '<div class="cc-layer cc-layer--inner"><span class="cc-shape cc-shape--inner"></span></div>',
      '<div class="cc-layer cc-layer--trail"><span class="cc-shape cc-shape--trail"></span></div>',
      '<div class="cc-layer cc-layer--core"><span class="cc-shape cc-shape--core"></span></div>'
    ].join('');

    document.body.appendChild(rootEl);

    outerEl = rootEl.querySelector('.cc-layer--outer');
    innerEl = rootEl.querySelector('.cc-layer--inner');
    trailEl = rootEl.querySelector('.cc-layer--trail');
    coreEl = rootEl.querySelector('.cc-layer--core');

    document.documentElement.classList.add('cc-active');
  }

  function destroyCursorDOM() {
    stopLoop();
    document.documentElement.classList.remove('cc-active');
    if (rootEl && rootEl.parentNode) {
      rootEl.parentNode.removeChild(rootEl);
    }
    rootEl = null;
    coreEl = null;
    trailEl = null;
    innerEl = null;
    outerEl = null;
    hasEntered = false;
  }

  /* ── Color Parsing & Background Luminance Detection ────────────────── */
  function parseCssColor(colorStr) {
    if (!colorStr || colorStr === 'transparent') return null;

    const rgbaMatch = colorStr.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?/i);
    if (rgbaMatch) {
      let a = 1;
      if (rgbaMatch[4] !== undefined) {
        a = rgbaMatch[4].indexOf('%') !== -1 ? parseFloat(rgbaMatch[4]) / 100 : parseFloat(rgbaMatch[4]);
      }
      return {
        r: Number(rgbaMatch[1]),
        g: Number(rgbaMatch[2]),
        b: Number(rgbaMatch[3]),
        a: isNaN(a) ? 1 : Math.max(0, Math.min(1, a))
      };
    }

    const hexMatch = colorStr.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hexMatch) {
      let hex = hexMatch[1];
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: 1
      };
    }

    return null;
  }

  function extractGradientSample(bgImage) {
    if (!bgImage || bgImage === 'none' || bgImage.indexOf('gradient') === -1) return null;
    const match = bgImage.match(/rgba?\([^)]+\)|#[0-9a-f]{3,6}/i);
    if (!match) return null;
    const parsed = parseCssColor(match[0]);
    if (!parsed) return null;
    return { r: parsed.r, g: parsed.g, b: parsed.b, a: Math.max(parsed.a, 0.92) };
  }

  function isElementOverDarkSurface(startEl) {
    if (!startEl || startEl.nodeType !== 1) return false;

    const layers = [];
    let el = startEl;
    let steps = 0;

    while (el && el.nodeType === 1 && steps < 18) {
      if (el.hasAttribute('data-cursor-theme')) {
        return el.getAttribute('data-cursor-theme') === 'dark';
      }

      const st = window.getComputedStyle(el);
      const parsedBg = parseCssColor(st.backgroundColor);

      if (parsedBg && parsedBg.a > 0.04) {
        layers.push(parsedBg);
        if (parsedBg.a >= 0.94) break;
      } else {
        const gradSample = extractGradientSample(st.backgroundImage);
        if (gradSample) {
          layers.push(gradSample);
          break;
        }
      }

      el = el.parentElement;
      steps++;
    }

    if (!layers.length) return false;

    // Bottom-up alpha composite over default white document canvas
    const base = { r: 255, g: 255, b: 255 };
    for (let i = layers.length - 1; i >= 0; i--) {
      const top = layers[i];
      base.r = top.r * top.a + base.r * (1 - top.a);
      base.g = top.g * top.a + base.g * (1 - top.a);
      base.b = top.b * top.a + base.b * (1 - top.a);
    }

    const luminance = (0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b) / 255;
    return luminance < CURSOR_CONFIG.darkLuminanceThreshold;
  }

  /* ── Positioning & 60fps Lerp Loop ─────────────────────────────────── */
  function applyLayerTransform(el, x, y) {
    if (!el) return;
    el.style.transform = 'translate3d(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px, 0)';
  }

  function syncPositionsImmediately() {
    trailX = targetX;
    trailY = targetY;
    innerX = targetX;
    innerY = targetY;
    outerX = targetX;
    outerY = targetY;
    applyLayerTransform(coreEl, targetX, targetY);
    applyLayerTransform(trailEl, trailX, trailY);
    applyLayerTransform(innerEl, innerX, innerY);
    applyLayerTransform(outerEl, outerX, outerY);
  }

  function tick(now) {
    if (!rootEl || !hasEntered) {
      rafId = null;
      return;
    }

    if (!lastFrameMs) lastFrameMs = now;
    const rawDt = now - lastFrameMs;
    const dt = Math.min(40, Math.max(4, rawDt));
    lastFrameMs = now;

    // Keep core dot locked instantaneously on pointer
    applyLayerTransform(coreEl, targetX, targetY);

    if (reducedMotionQuery.matches) {
      rootEl.classList.remove('is-moving');
      rafId = null;
      return;
    }

    const frameScale = dt / 16.667;
    const aTrail = 1 - Math.pow(1 - CURSOR_CONFIG.trailLerp, frameScale);
    const aInner = 1 - Math.pow(1 - CURSOR_CONFIG.innerLerp, frameScale);
    const aOuter = 1 - Math.pow(1 - CURSOR_CONFIG.outerLerp, frameScale);

    trailX += (targetX - trailX) * aTrail;
    trailY += (targetY - trailY) * aTrail;
    innerX += (targetX - innerX) * aInner;
    innerY += (targetY - innerY) * aInner;
    outerX += (targetX - outerX) * aOuter;
    outerY += (targetY - outerY) * aOuter;

    applyLayerTransform(trailEl, trailX, trailY);
    applyLayerTransform(innerEl, innerX, innerY);
    applyLayerTransform(outerEl, outerX, outerY);

    const idleElapsed = now - lastMoveMs;
    if (idleElapsed > CURSOR_CONFIG.restDelayMs) {
      rootEl.classList.remove('is-moving');
    }

    const maxDelta = Math.max(
      Math.abs(targetX - outerX),
      Math.abs(targetY - outerY),
      Math.abs(targetX - innerX),
      Math.abs(targetY - innerY),
      Math.abs(targetX - trailX),
      Math.abs(targetY - trailY)
    );

    if (idleElapsed > CURSOR_CONFIG.restDelayMs && maxDelta < CURSOR_CONFIG.convergeEpsilon && !isPressed) {
      syncPositionsImmediately();
      rafId = null;
      lastFrameMs = 0;
      return;
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId === null && rootEl) {
      lastFrameMs = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
      lastFrameMs = 0;
    }
  }

  /* ── Interaction State Evaluation ──────────────────────────────────── */
  function updateTargetState(rawTarget, forceThemeCheck) {
    if (!rootEl) return;
    const el = rawTarget && rawTarget.nodeType === 1 ? rawTarget : document.body;

    const isText = Boolean(el && el.closest && el.closest(CURSOR_CONFIG.textInputSelector));
    rootEl.classList.toggle('is-hidden-input', isText);

    if (!isText) {
      const isInteractive = Boolean(el && el.closest && el.closest(CURSOR_CONFIG.hoverSelector));
      rootEl.classList.toggle('is-hover', isInteractive);
    } else {
      rootEl.classList.remove('is-hover');
    }

    const now = performance.now();
    if (forceThemeCheck || el !== lastInspectedNode || now - lastThemeSampleMs >= CURSOR_CONFIG.themeSampleIntervalMs) {
      lastInspectedNode = el;
      lastThemeSampleMs = now;
      const onDark = isElementOverDarkSurface(el);
      rootEl.setAttribute('data-cursor-theme', onDark ? 'dark' : 'light');
    }
  }

  /* ── Event Listeners ───────────────────────────────────────────────── */
  function handleMouseMove(e) {
    if (!rootEl) return;

    targetX = e.clientX;
    targetY = e.clientY;
    lastMoveMs = performance.now();

    if (!hasEntered) {
      hasEntered = true;
      syncPositionsImmediately();
      rootEl.classList.add('is-visible');
    }

    applyLayerTransform(coreEl, targetX, targetY);

    if (!reducedMotionQuery.matches) {
      rootEl.classList.add('is-moving');
      startLoop();
    }

    updateTargetState(e.target, false);
  }

  function handleMouseLeave() {
    if (!rootEl) return;
    hasEntered = false;
    isPressed = false;
    rootEl.classList.remove('is-visible', 'is-moving', 'is-hover', 'is-pressed', 'is-hidden-input');
    stopLoop();
  }

  function handleMouseDown(e) {
    if (!rootEl || !hasEntered || e.button !== 0) return;
    isPressed = true;
    rootEl.classList.add('is-pressed');
    startLoop();
  }

  function handleMouseUp() {
    if (!rootEl) return;
    isPressed = false;
    rootEl.classList.remove('is-pressed');
    window.setTimeout(recheckUnderPointer, 60);
  }

  function recheckUnderPointer() {
    if (!rootEl || !hasEntered || targetX < 0 || targetY < 0) return;
    const underEl = document.elementFromPoint(targetX, targetY);
    if (underEl) updateTargetState(underEl, true);
  }

  let scrollCheckPending = false;
  function handleAnyScroll() {
    if (!rootEl || !hasEntered || scrollCheckPending) return;
    scrollCheckPending = true;
    window.requestAnimationFrame(function () {
      scrollCheckPending = false;
      recheckUnderPointer();
    });
  }

  function handleTouchStart() {
    destroyCursorDOM();
  }

  function initCustomCursor() {
    if (!fineHoverQuery.matches) return;
    createCursorDOM();

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('blur', handleMouseLeave);
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });
    window.addEventListener('scroll', handleAnyScroll, { capture: true, passive: true });
    window.addEventListener('touchstart', handleTouchStart, { once: true, passive: true });

    if (typeof fineHoverQuery.addEventListener === 'function') {
      fineHoverQuery.addEventListener('change', function (evt) {
        if (!evt.matches) destroyCursorDOM();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCustomCursor);
  } else {
    initCustomCursor();
  }
})();
