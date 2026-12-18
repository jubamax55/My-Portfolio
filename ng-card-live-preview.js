/**
 * Live Scaled Iframe Controller for Number Guessing Game Card (projects.html)
 * - Lazy-creates the 1280x800 scaled iframe only when near the viewport (rootMargin)
 * - Pauses animations when outside the visible viewport and unloads when far off screen
 * - Respects prefers-reduced-motion by keeping the static screenshot visible instead
 * - Falls back cleanly to images/number-guessing-preview.png on error or timeout
 */
(function () {
  'use strict';

  const VIRTUAL_WIDTH = 1280;
  const VIRTUAL_HEIGHT = 800;
  const NEAR_ROOT_MARGIN = '220px 0px';
  const UNLOAD_DELAY_MS = 1000;
  const LOAD_TIMEOUT_MS = 10000;

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  function initCardPreview(container) {
    const targetSrc = container.getAttribute('data-ngc-src') || 'number-guessing-game.html?preview=1&hud=1';

    let iframe = null;
    let isNear = false;
    let isVisible = false;
    let loaded = false;
    let failed = false;
    let verifyTimer = null;
    let unloadTimer = null;
    let loadTimeoutTimer = null;

    function updateScale() {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const scale = Math.max(rect.width / VIRTUAL_WIDTH, rect.height / VIRTUAL_HEIGHT);
      container.style.setProperty('--ngc-scale', scale.toFixed(6));
    }

    function clearTimers() {
      if (verifyTimer) {
        clearTimeout(verifyTimer);
        verifyTimer = null;
      }
      if (unloadTimer) {
        clearTimeout(unloadTimer);
        unloadTimer = null;
      }
      if (loadTimeoutTimer) {
        clearTimeout(loadTimeoutTimer);
        loadTimeoutTimer = null;
      }
    }

    function syncVisibility(visible) {
      if (!iframe || !loaded || failed || !iframe.contentWindow) return;
      try {
        iframe.contentWindow.postMessage(
          { type: 'ng-preview-visibility', visible: Boolean(visible) },
          '*'
        );
      } catch (_) {
        /* Ignore transient cross-frame teardown errors */
      }
    }

    function unmountIframe() {
      clearTimers();
      loaded = false;
      if (!iframe) return;
      const stale = iframe;
      iframe = null;
      try {
        stale.src = 'about:blank';
      } catch (_) {
        /* Ignore */
      }
      if (stale.parentNode) {
        stale.parentNode.removeChild(stale);
      }
    }

    function markLoaded() {
      if (!iframe || loaded || failed) return;
      loaded = true;
      if (loadTimeoutTimer) {
        clearTimeout(loadTimeoutTimer);
        loadTimeoutTimer = null;
      }
      iframe.classList.add('is-loaded');
      syncVisibility(isVisible);
    }

    function markFailed() {
      failed = true;
      unmountIframe();
    }

    function inspectIframeReady(attempt) {
      if (!iframe || loaded || failed) return;
      const isFileProtocol = window.location.protocol === 'file:';
      try {
        const doc = iframe.contentDocument;
        if (!doc) {
          // On file:// Chrome gives sibling HTML pages opaque origins so contentDocument is null.
          // Mirror LiveProjectPreview behavior by trusting the iframe load event on file://.
          if (isFileProtocol) {
            markLoaded();
            return;
          }
          markFailed();
          return;
        }
        if (!doc.URL || doc.URL === 'about:blank') return;

        const ready = Boolean(
          doc.readyState === 'complete' && doc.getElementById('ngOverlay')
        );
        if (ready) {
          markLoaded();
          return;
        }
        if (attempt < 10) {
          verifyTimer = setTimeout(function () {
            inspectIframeReady(attempt + 1);
          }, 120);
        } else {
          markFailed();
        }
      } catch (_) {
        if (isFileProtocol) {
          markLoaded();
          return;
        }
        markFailed();
      }
    }

    function mountIframe() {
      if (iframe || failed || reducedMotionQuery.matches) return;

      updateScale();
      loaded = false;

      const el = document.createElement('iframe');
      el.className = 'ngc-live-iframe';
      el.setAttribute('title', 'Number Guessing Game live preview');
      el.setAttribute('loading', 'lazy');
      el.setAttribute('tabindex', '-1');
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      el.setAttribute('scrolling', 'no');

      el.addEventListener('load', function () {
        if (verifyTimer) {
          clearTimeout(verifyTimer);
          verifyTimer = null;
        }
        inspectIframeReady(0);
      });

      el.addEventListener('error', markFailed);

      loadTimeoutTimer = setTimeout(function () {
        if (!loaded) markFailed();
      }, LOAD_TIMEOUT_MS);

      el.src = targetSrc;
      iframe = el;
      container.appendChild(el);
    }

    function scheduleUnload() {
      if (unloadTimer || !iframe) return;
      unloadTimer = setTimeout(function () {
        unloadTimer = null;
        if (!isNear) {
          unmountIframe();
        }
      }, UNLOAD_DELAY_MS);
    }

    function handleNearChange(nearNow) {
      isNear = nearNow;
      if (reducedMotionQuery.matches) {
        unmountIframe();
        return;
      }
      if (nearNow) {
        if (unloadTimer) {
          clearTimeout(unloadTimer);
          unloadTimer = null;
        }
        mountIframe();
      } else {
        syncVisibility(false);
        scheduleUnload();
      }
    }

    function handleVisibilityChange(visibleNow) {
      isVisible = visibleNow;
      if (visibleNow) {
        updateScale();
        if (!iframe && !failed && !reducedMotionQuery.matches) {
          mountIframe();
        }
      }
      syncVisibility(visibleNow);
    }

    updateScale();

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(updateScale);
      ro.observe(container);
    } else {
      window.addEventListener('resize', updateScale, { passive: true });
    }

    if ('IntersectionObserver' in window) {
      const nearObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.target !== container) return;
            handleNearChange(entry.isIntersecting);
          });
        },
        { rootMargin: NEAR_ROOT_MARGIN, threshold: 0 }
      );
      nearObserver.observe(container);

      const visibleObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.target !== container) return;
            handleVisibilityChange(entry.isIntersecting);
          });
        },
        { threshold: 0.01 }
      );
      visibleObserver.observe(container);
    } else if (!reducedMotionQuery.matches) {
      isNear = true;
      isVisible = true;
      mountIframe();
    }

    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', function () {
        if (reducedMotionQuery.matches) {
          unmountIframe();
        } else if (isNear && !failed) {
          mountIframe();
        }
      });
    } else if (typeof reducedMotionQuery.addListener === 'function') {
      reducedMotionQuery.addListener(function () {
        if (reducedMotionQuery.matches) {
          unmountIframe();
        } else if (isNear && !failed) {
          mountIframe();
        }
      });
    }
  }

  function init() {
    const boxes = document.querySelectorAll('.card-game [data-ngc-preview-box]');
    boxes.forEach(initCardPreview);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
