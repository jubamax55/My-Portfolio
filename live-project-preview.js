/**
 * LiveProjectPreview — Reusable Scaled Desktop Iframe Preview Component
 * Renders a target project homepage at 1280x800 and dynamically scales it
 * via CSS transform: scale() using ResizeObserver to match any card width.
 */
(function (global) {
  'use strict';

  const DESKTOP_WIDTH = 1280;
  const DESKTOP_HEIGHT = 800;

  /**
   * Compute and apply the transform scale so 1280x800 fills the stage box exactly.
   * @param {HTMLElement} stage
   */
  function updateScale(stage) {
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    // Use the exact width ratio (with height guard to prevent subpixel gaps)
    const scaleX = rect.width / DESKTOP_WIDTH;
    const scaleY = rect.height / DESKTOP_HEIGHT;
    const scale = Math.max(scaleX, scaleY);
    stage.style.setProperty('--lpp-scale', scale.toFixed(6));
  }

  /**
   * Mount a LiveProjectPreview instance inside a host container.
   * @param {HTMLElement} container
   * @param {Object} [options]
   * @param {string} [options.src]
   * @param {string} [options.title]
   * @param {string} [options.label]
   * @returns {{ destroy: function, refresh: function }}
   */
  function mount(container, options) {
    if (!container) return null;
    if (container.__lppInstance) {
      container.__lppInstance.destroy();
    }

    const opts = options || {};
    const src = opts.src || container.getAttribute('data-src') || '';
    const title = opts.title || container.getAttribute('data-title') || 'Live project preview';
    const label = opts.label || container.getAttribute('data-label') || 'Loading live preview...';

    if (!src) return null;

    container.classList.add('live-project-preview');
    container.innerHTML = '';

    const stage = document.createElement('div');
    stage.className = 'lpp-stage';

    const placeholder = document.createElement('div');
    placeholder.className = 'lpp-placeholder';
    placeholder.setAttribute('aria-hidden', 'true');

    const spinner = document.createElement('span');
    spinner.className = 'lpp-spinner';

    const text = document.createElement('span');
    text.className = 'lpp-placeholder-label';
    text.textContent = label;

    placeholder.appendChild(spinner);
    placeholder.appendChild(text);

    const iframe = document.createElement('iframe');
    iframe.className = 'lpp-iframe';
    iframe.src = src;
    iframe.title = title;
    iframe.loading = 'lazy';
    iframe.tabIndex = -1;
    iframe.setAttribute('scrolling', 'no');
    iframe.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');

    const markLoaded = function () {
      stage.classList.add('is-loaded');
    };

    iframe.addEventListener('load', markLoaded, { once: true });
    iframe.addEventListener('error', markLoaded, { once: true });

    stage.appendChild(placeholder);
    stage.appendChild(iframe);
    container.appendChild(stage);

    updateScale(stage);
    global.requestAnimationFrame(function () {
      updateScale(stage);
    });

    let ro = null;
    let onResize = null;
    if (typeof global.ResizeObserver === 'function') {
      ro = new global.ResizeObserver(function () {
        updateScale(stage);
      });
      ro.observe(stage);
    } else {
      onResize = function () {
        updateScale(stage);
      };
      global.addEventListener('resize', onResize, { passive: true });
    }

    const instance = {
      refresh: function () {
        updateScale(stage);
      },
      destroy: function () {
        if (ro) {
          ro.disconnect();
          ro = null;
        }
        if (onResize) {
          global.removeEventListener('resize', onResize);
          onResize = null;
        }
        container.innerHTML = '';
        delete container.__lppInstance;
      }
    };

    container.__lppInstance = instance;
    return instance;
  }

  /**
   * Automatically mount every [data-live-project-preview] container in the DOM.
   */
  function mountAll(root) {
    const scope = root || document;
    const nodes = scope.querySelectorAll('[data-live-project-preview]');
    const instances = [];
    nodes.forEach(function (node) {
      if (!node.__lppInstance) {
        const inst = mount(node);
        if (inst) instances.push(inst);
      } else {
        node.__lppInstance.refresh();
        instances.push(node.__lppInstance);
      }
    });
    return instances;
  }

  global.LiveProjectPreview = {
    DESKTOP_WIDTH: DESKTOP_WIDTH,
    DESKTOP_HEIGHT: DESKTOP_HEIGHT,
    mount: mount,
    mountAll: mountAll,
    updateScale: updateScale
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      mountAll(document);
    });
  } else {
    mountAll(document);
  }
})(window);
