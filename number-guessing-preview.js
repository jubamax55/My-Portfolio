/**
 * Number Guessing Game — Live Card Preview Controller
 * - Mounts a 1440x900 iframe scaled automatically via ResizeObserver
 * - Lazy-loads and pauses/resumes animations via IntersectionObserver & tab visibility
 * - Gracefully falls back to images/number-guessing-preview.png when:
 *   prefers-reduced-motion is active, connection is weak/Data Saver, or iframe errors/times out
 */
(function () {
  'use strict';

  const DESKTOP_W = 1440;
  const DESKTOP_H = 900;
  const LOAD_TIMEOUT_MS = 10000;

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function hasWeakConnection() {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!conn) return false;
    if (conn.saveData === true) return true;
    return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
  }

  function updateStageScale(stage) {
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const isSixteenByTen = Math.abs(rect.width / rect.height - 1.6) < 0.02;
    const scale = isSixteenByTen
      ? Math.max(rect.width / DESKTOP_W, rect.height / DESKTOP_H)
      : rect.width / DESKTOP_W;
    const scaledH = DESKTOP_H * scale;
    const offsetY = isSixteenByTen ? 0 : Math.max(0, (rect.height - scaledH) / 2);

    stage.style.setProperty('--ngp-scale', scale.toFixed(6));
    stage.style.setProperty('--ngp-offset-y', offsetY.toFixed(2) + 'px');
  }

  function postIframeVisibility(iframe, isVisible) {
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(
        { type: 'ng-preview-visibility', visible: Boolean(isVisible) },
        '*'
      );
    } catch (_) {
      // Ignore cross-frame messaging issues
    }
  }

  function initContainer(container) {
    if (!container || container.__ngpMounted) return;
    container.__ngpMounted = true;

    const src = container.getAttribute('data-ng-src') || 'number-guessing-game.html?preview=1';
    const fallbackSrc = container.getAttribute('data-ng-fallback') || 'images/number-guessing-preview.png';
    const title = container.getAttribute('data-ng-title') || 'Number Guessing Game live hero preview';

    const stage = document.createElement('div');
    stage.className = 'ngp-stage';

    const loader = document.createElement('div');
    loader.className = 'ngp-loader';
    loader.setAttribute('aria-hidden', 'true');
    loader.innerHTML =
      '<span class="ngp-loader-ring"></span>' +
      '<span class="ngp-loader-text">BOOTING ARCADE...</span>';

    const fallbackImg = document.createElement('img');
    fallbackImg.className = 'ngp-fallback-img';
    fallbackImg.src = fallbackSrc;
    fallbackImg.alt = 'Number Guessing Game homepage preview';
    fallbackImg.loading = 'lazy';

    stage.appendChild(loader);
    stage.appendChild(fallbackImg);
    container.innerHTML = '';
    container.appendChild(stage);

    updateStageScale(stage);
    window.requestAnimationFrame(function () {
      updateStageScale(stage);
    });

    if (typeof window.ResizeObserver === 'function') {
      const ro = new window.ResizeObserver(function () {
        updateStageScale(stage);
      });
      ro.observe(stage);
    } else {
      window.addEventListener(
        'resize',
        function () {
          updateStageScale(stage);
        },
        { passive: true }
      );
    }

    function activateFallback() {
      stage.classList.add('is-fallback');
      stage.classList.remove('is-loaded');
    }

    // Respect reduced motion or slow/metered connections immediately with static preview
    if (prefersReducedMotion() || hasWeakConnection()) {
      activateFallback();
      return;
    }

    let iframe = null;
    let iframeCreated = false;
    let iframeLoaded = false;
    let fallbackTimer = null;
    let inView = false;

    function createAndLoadIframe() {
      if (iframeCreated) return;
      iframeCreated = true;

      iframe = document.createElement('iframe');
      iframe.className = 'ngp-iframe';
      iframe.title = title;
      iframe.loading = 'lazy';
      iframe.tabIndex = -1;
      iframe.setAttribute('aria-hidden', 'true');
      iframe.setAttribute('scrolling', 'no');

      fallbackTimer = window.setTimeout(function () {
        if (!iframeLoaded) {
          activateFallback();
        }
      }, LOAD_TIMEOUT_MS);

      iframe.addEventListener(
        'load',
        function () {
          if (fallbackTimer) {
            window.clearTimeout(fallbackTimer);
            fallbackTimer = null;
          }
          const isFileProtocol = window.location.protocol === 'file:';
          try {
            const doc = iframe.contentDocument;
            if (!doc) {
              if (!isFileProtocol) {
                activateFallback();
                return;
              }
            } else if (!doc.getElementById('ngOverlay')) {
              activateFallback();
              return;
            }
          } catch (_) {
            // Rely on iframe load event on file:// or protected contexts just like LiveProjectPreview
          }
          iframeLoaded = true;
          stage.classList.add('is-loaded');
          postIframeVisibility(iframe, inView && !document.hidden);
        },
        { once: true }
      );

      iframe.addEventListener(
        'error',
        function () {
          if (fallbackTimer) {
            window.clearTimeout(fallbackTimer);
            fallbackTimer = null;
          }
          activateFallback();
        },
        { once: true }
      );

      iframe.src = src;
      stage.insertBefore(iframe, fallbackImg);
    }

    if (typeof window.IntersectionObserver === 'function') {
      const io = new window.IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            inView = entry.isIntersecting;
            if (entry.isIntersecting) {
              if (!iframeCreated) {
                createAndLoadIframe();
              } else if (iframeLoaded) {
                postIframeVisibility(iframe, !document.hidden);
              }
            } else if (iframeLoaded) {
              postIframeVisibility(iframe, false);
            }
          });
        },
        { rootMargin: '120px 0px', threshold: 0.01 }
      );
      io.observe(stage);
    } else {
      inView = true;
      createAndLoadIframe();
    }

    document.addEventListener('visibilitychange', function () {
      if (!iframeLoaded) return;
      postIframeVisibility(iframe, inView && !document.hidden);
    });
  }

  function initAll() {
    document.querySelectorAll('[data-ng-live-preview]').forEach(initContainer);
  }

  window.NumberGuessingLivePreview = {
    init: initContainer,
    initAll: initAll
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
