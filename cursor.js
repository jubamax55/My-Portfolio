/**
 * =========================================================
 * PRISM FLUID VELOCITY & MAGNETIC GLOW CURSOR
 * Designed for Noushad Jubayer Tafif's Portfolio
 * Features:
 *   - Precision Neon Core Dot (Zero-lag laser tracking)
 *   - Velocity-Responsive Morphing Halo (stretches with movement speed & angle)
 *   - Organic Spring Damping (smooth 60/120fps physics)
 *   - Magnetic Bubble Expansion on interactive elements (links, buttons, cards)
 *   - Tactile Micro-Spring Squeeze & Shockwave Ripple on click
 *   - Auto-disables on touch / mobile devices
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
    if (document.getElementById('customCursorContainer')) return;

    document.documentElement.classList.add('custom-cursor-enabled');

    const container = document.createElement('div');
    container.id = 'customCursorContainer';
    container.className = 'custom-cursor-container';
    container.setAttribute('aria-hidden', 'true');
    container.innerHTML = `
      <div class="cursor-glow-halo" id="cursorGlowHalo"></div>
      <div class="cursor-ring-follower" id="cursorRingFollower"></div>
      <div class="cursor-core-dot" id="cursorCoreDot"></div>
    `;
    document.body.appendChild(container);

    const dot = document.getElementById('cursorCoreDot');
    const ring = document.getElementById('cursorRingFollower');
    const glow = document.getElementById('cursorGlowHalo');

    if (!dot || !ring || !glow) return;

    // Target mouse position
    let mouseX = -200;
    let mouseY = -200;

    // Follower physics position
    let ringX = -200;
    let ringY = -200;

    // Ambient glow physics position (softer follow)
    let glowX = -200;
    let glowY = -200;

    // Velocity tracking for organic stretch
    let prevX = -200;
    let prevY = -200;
    let velX = 0;
    let velY = 0;
    let currentAngle = 0;
    let currentScaleX = 1;
    let currentScaleY = 1;

    let isVisible = false;
    let isHovered = false;
    let isClicking = false;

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
        ringX = mouseX;
        ringY = mouseY;
        glowX = mouseX;
        glowY = mouseY;
        prevX = mouseX;
        prevY = mouseY;
        container.classList.add('cursor-visible');
      }

      // Dot follows immediately with zero latency
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
    }, { passive: true });

    // Smooth Physics Animation Loop
    function renderLoop() {
      if (isVisible) {
        // Calculate velocity
        velX = mouseX - prevX;
        velY = mouseY - prevY;
        prevX = mouseX;
        prevY = mouseY;

        const speed = Math.hypot(velX, velY);

        // Smooth follower coordinates with snappy damping
        ringX = lerp(ringX, mouseX, 0.20);
        ringY = lerp(ringY, mouseY, 0.20);

        // Ambient glow trails with soft dreamy glide
        glowX = lerp(glowX, mouseX, 0.08);
        glowY = lerp(glowY, mouseY, 0.08);
        glow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0)`;

        // Velocity-based dynamic stretch calculation
        if (speed > 1.5 && !isHovered) {
          const targetAngle = Math.atan2(velY, velX) * (180 / Math.PI);
          currentAngle = lerp(currentAngle, targetAngle, 0.25);
          
          const targetScaleX = Math.min(1 + speed * 0.007, 1.35);
          const targetScaleY = Math.max(1 - speed * 0.004, 0.78);
          currentScaleX = lerp(currentScaleX, targetScaleX, 0.25);
          currentScaleY = lerp(currentScaleY, targetScaleY, 0.25);
        } else {
          currentScaleX = lerp(currentScaleX, 1, 0.2);
          currentScaleY = lerp(currentScaleY, 1, 0.2);
        }

        // Apply transform with smooth translation, rotation, and dynamic stretch
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) rotate(${currentAngle}deg) scale(${currentScaleX}, ${currentScaleY})`;
      }

      requestAnimationFrame(renderLoop);
    }

    renderLoop();

    // Tactile Click Response & Shockwave Ripple
    window.addEventListener('mousedown', (e) => {
      isClicking = true;
      container.classList.add('cursor-clicking');
      createRipple(e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', () => {
      isClicking = false;
      container.classList.remove('cursor-clicking');
    });

    function createRipple(x, y) {
      const ripple = document.createElement('div');
      ripple.className = 'cursor-click-shockwave';
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      container.appendChild(ripple);

      ripple.addEventListener('animationend', () => {
        ripple.remove();
      });
    }

    // Interactive Hover Elements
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
        isHovered = true;
        container.classList.add('cursor-hover');
      }
    });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(interactiveSelectors)) {
        isHovered = false;
        container.classList.remove('cursor-hover');
      }
    });

    // Window Visibility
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
