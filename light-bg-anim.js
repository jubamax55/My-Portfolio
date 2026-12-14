/**
 * Minimalist Constellation & Floating Wireframe Geometry Canvas
 * Uses a viewport-sized sticky canvas inside each white section for locked 60/120fps scrolling.
 */
(function () {
  'use strict';

  const TARGET_SELECTORS = [
    '.homepage-projects-section',
    '.contact-fresh-section',
    'body.about-page-theme > main',
    'body.expert-page-theme > main',
    'body.projects-page-theme > main',
    'body.footprints-page-theme > main'
  ];

  const SHAPE_TYPES = ['hexagon', 'diamond', 'triangle', 'circle'];

  function createAmbientInstance(host) {
    if (host.querySelector(':scope > .light-bg-anim-wrap')) return;

    const wrap = document.createElement('div');
    wrap.className = 'light-bg-anim-wrap';
    wrap.setAttribute('aria-hidden', 'true');

    const canvas = document.createElement('canvas');
    canvas.className = 'light-bg-anim-canvas';
    wrap.appendChild(canvas);
    host.insertBefore(wrap, host.firstChild);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles = [];
    let shapes = [];
    let rafId = null;
    let isVisible = true;

    function randomBetween(min, max) {
      return min + Math.random() * (max - min);
    }

    function buildScene() {
      const area = width * height;
      if (area <= 0) return;

      // Sparse, airy constellation particles scaled to viewport area
      const particleCount = Math.max(14, Math.min(28, Math.round(area / 45000)));
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        const useIndigo = Math.random() > 0.45;
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: randomBetween(-0.34, 0.34) || 0.16,
          vy: randomBetween(-0.30, 0.30) || -0.14,
          r: randomBetween(1.6, 2.6),
          color: useIndigo ? 'rgba(99, 102, 241, 0.36)' : 'rgba(100, 116, 139, 0.32)'
        });
      }

      // Delicate wireframe geometric shapes (hexagons, diamonds, triangles, rings)
      const shapeCount = Math.max(5, Math.min(11, Math.round(area / 120000)));
      shapes = [];
      for (let i = 0; i < shapeCount; i++) {
        const useIndigo = Math.random() > 0.4;
        shapes.push({
          type: SHAPE_TYPES[i % SHAPE_TYPES.length],
          x: Math.random() * width,
          y: Math.random() * height,
          vx: randomBetween(-0.20, 0.20) || 0.11,
          vy: randomBetween(-0.18, 0.18) || -0.10,
          size: randomBetween(14, 28),
          angle: Math.random() * Math.PI * 2,
          spin: randomBetween(-0.004, 0.004),
          stroke: useIndigo ? 'rgba(129, 140, 248, 0.20)' : 'rgba(148, 163, 184, 0.24)'
        });
      }
    }

    function resize() {
      const rect = host.getBoundingClientRect();
      const nextW = Math.max(1, Math.round(rect.width));
      const nextH = Math.max(1, Math.min(Math.round(rect.height), window.innerHeight || 900));
      if (nextW === width && nextH === height) return;

      const prevW = width;
      width = nextW;
      height = nextH;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.style.height = nextH + 'px';
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (prevW === 0) {
        buildScene();
      } else {
        const sx = nextW / prevW;
        for (const p of particles) { p.x *= sx; if (p.y > height) p.y = Math.random() * height; }
        for (const s of shapes) { s.x *= sx; if (s.y > height) s.y = Math.random() * height; }
      }
    }

    function wrapPosition(item, margin) {
      if (item.x < -margin) item.x = width + margin;
      if (item.x > width + margin) item.x = -margin;
      if (item.y < -margin) item.y = height + margin;
      if (item.y > height + margin) item.y = -margin;
    }

    function drawPolygon(sides, radius) {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i * Math.PI * 2) / sides;
        const px = Math.cos(a) * radius;
        const py = Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    function drawShape(s) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = 1.15;

      if (s.type === 'hexagon') {
        drawPolygon(6, s.size);
      } else if (s.type === 'diamond') {
        drawPolygon(4, s.size * 0.95);
      } else if (s.type === 'triangle') {
        drawPolygon(3, s.size * 1.05);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, s.size * 0.85, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    function tick() {
      if (!isVisible) {
        rafId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        s.x += s.vx;
        s.y += s.vy;
        s.angle += s.spin;
        wrapPosition(s, s.size + 10);
        drawShape(s);
      }

      const linkDist = 155;
      const linkDistSq = linkDist * linkDist;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        wrapPosition(p, 12);

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < linkDistSq) {
            const alpha = (1 - Math.sqrt(distSq) / linkDist) * 0.20;
            ctx.strokeStyle = 'rgba(129, 140, 248, ' + alpha.toFixed(3) + ')';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    }

    function start() {
      if (rafId === null && isVisible) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    resize();
    start();

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(resize);
      ro.observe(host);
    }
    window.addEventListener('resize', resize, { passive: true });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0].isIntersecting;
          if (isVisible) {
            resize();
            start();
          }
        },
        { threshold: 0 }
      );
      io.observe(host);
    }
  }

  function initLightBackgroundAnimations() {
    const hosts = document.querySelectorAll(TARGET_SELECTORS.join(','));
    hosts.forEach(createAmbientInstance);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLightBackgroundAnimations);
  } else {
    initLightBackgroundAnimations();
  }
})();
