/**
 * =========================================================
 * MODERN CONCENTRIC ORBIT CURSOR
 * Noushad Jubayer Tafif — Portfolio Custom Cursor
 * Features:
 *   - Zero-lag precision core dot
 *   - Smooth lerp dual concentric trailing rings
 *   - Interactive magnetic scale & glow on hover
 *   - Expanding concentric sonar ripple on click
 *   - Fully disabled on touch / mobile devices
 * =========================================================
 */

(function () {
  'use strict';

  // Do not run on mobile or touch-only devices
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    return;
  }
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    return;
  }

  function initCursor() {
    // Prevent duplicate creation
    if (document.getElementById('customCursorContainer')) return;

    document.documentElement.classList.add('custom-cursor-enabled');

    const container = document.createElement('div');
    container.id = 'customCursorContainer';
    container.className = 'custom-cursor-container';
    container.setAttribute('aria-hidden', 'true');
    container.innerHTML = `
      <div class="cursor-dot" id="cursorDot"></div>
      <div class="cursor-ring-inner" id="cursorRingInner"></div>
      <div class="cursor-ring-outer" id="cursorRingOuter"></div>
    `;
    document.body.appendChild(container);

    const dot = document.getElementById('cursorDot');
    const ringInner = document.getElementById('cursorRingInner');
    const ringOuter = document.getElementById('cursorRingOuter');

    if (!dot || !ringInner || !ringOuter) return;

    let mouseX = -200;
    let mouseY = -200;

    let innerX = -200;
    let innerY = -200;

    let outerX = -200;
    let outerY = -200;

    let isVisible = false;
    let rafId = null;

    // Linear interpolation
    function lerp(start, end, factor) {
      return start + (end - start) * factor;
    }

    // Pointer move listener
    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!isVisible) {
        isVisible = true;
        innerX = mouseX;
        innerY = mouseY;
        outerX = mouseX;
        outerY = mouseY;
        container.classList.add('cursor-visible');
      }

      // Center dot follows with zero latency for precise targeting
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
    }, { passive: true });

    // Smooth Animation Frame Loop
    function renderLoop() {
      if (isVisible) {
        // Inner ring follows with responsive lerp
        innerX = lerp(innerX, mouseX, 0.28);
        innerY = lerp(innerY, mouseY, 0.28);
        ringInner.style.transform = `translate3d(${innerX}px, ${innerY}px, 0)`;

        // Outer halo ring follows with soft trailing physics
        outerX = lerp(outerX, mouseX, 0.15);
        outerY = lerp(outerY, mouseY, 0.15);
        ringOuter.style.transform = `translate3d(${outerX}px, ${outerY}px, 0)`;
      }

      rafId = requestAnimationFrame(renderLoop);
    }

    renderLoop();

    // Concentric Click Ripple Burst
    window.addEventListener('mousedown', (e) => {
      container.classList.add('cursor-clicking');
      createRipple(e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', () => {
      container.classList.remove('cursor-clicking');
    });

    function createRipple(x, y) {
      const ripple = document.createElement('div');
      ripple.className = 'cursor-click-ripple';
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      container.appendChild(ripple);

      ripple.addEventListener('animationend', () => {
        ripple.remove();
      });
    }

    // Interactive Hover Listeners
    const interactiveSelectors = [
      'a',
      'button',
      'input',
      'textarea',
      'select',
      '[role="button"]',
      '[role="tab"]',
      '.expert-tab-btn',
      '.proj-filter-btn',
      '.timeline-category-pill',
      '.tbtn-live',
      '.tbtn-github',
      '.hbtn-live',
      '.hbtn-github',
      '.footer-icon-pill',
      '.social-card',
      '.timeline-project-card',
      '.homepage-project-card',
      '.expert-domain-card',
      '.tcard-tag',
      '.hcard-tag',
      '.skill-pill-tag'
    ].join(', ');

    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(interactiveSelectors)) {
        container.classList.add('cursor-hover');
      }
    });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(interactiveSelectors)) {
        container.classList.remove('cursor-hover');
      }
    });

    // Window Visibility (hide when mouse leaves viewport)
    document.addEventListener('mouseleave', () => {
      isVisible = false;
      container.classList.remove('cursor-visible');
    });

    document.addEventListener('mouseenter', () => {
      isVisible = true;
      container.classList.add('cursor-visible');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCursor);
  } else {
    initCursor();
  }
})();
