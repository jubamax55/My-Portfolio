/**
 * Hero Entrance Choreography & Ambient Stardust / Light-Streak Canvas
 * Gives the Hero section (NOUSHAD JUBAYER TAFIF + Portrait + Meta) a unique,
 * signature entrance animation and subtle living atmosphere on load / Home click.
 */
(function () {
  'use strict';

  const hero = document.getElementById('home');
  if (!hero) return;

  // Expose trigger so initPortfolioIntro can start choreography right after ECG curtain lifts
  window.triggerHeroEntrance = function () {
    hero.classList.remove('hero-animate');
    void hero.offsetWidth;
    hero.classList.add('hero-animate');
  };

  // Start immediately if intro loader is skipped (e.g., clicking Home)
  if (document.documentElement.classList.contains('intro-skip')) {
    window.requestAnimationFrame(function () {
      window.triggerHeroEntrance();
    });
  } else {
    // Safety fallback in case intro script finishes early
    setTimeout(function () {
      if (!hero.classList.contains('hero-animate') && !document.body.classList.contains('intro-active')) {
        window.triggerHeroEntrance();
      }
    }, 2600);
  }

  // Subtle GPU-only Portrait Parallax on desktop mouse movement
  const photoWrap = hero.querySelector('.hero-photo-wrap');
  const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (photoWrap && !isCoarse) {
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let parallaxRaf = null;

    function updateParallax() {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      photoWrap.style.setProperty('--hx', curX.toFixed(2) + 'px');
      photoWrap.style.setProperty('--hy', curY.toFixed(2) + 'px');

      if (Math.abs(targetX - curX) > 0.05 || Math.abs(targetY - curY) > 0.05) {
        parallaxRaf = window.requestAnimationFrame(updateParallax);
      } else {
        parallaxRaf = null;
      }
    }

    hero.addEventListener('mousemove', function (e) {
      const rect = hero.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetX = nx * -16;
      targetY = ny * -12;
      if (!parallaxRaf) {
        parallaxRaf = window.requestAnimationFrame(updateParallax);
      }
    }, { passive: true });

    hero.addEventListener('mouseleave', function () {
      targetX = 0;
      targetY = 0;
      if (!parallaxRaf) {
        parallaxRaf = window.requestAnimationFrame(updateParallax);
      }
    }, { passive: true });
  }

  // Ambient Stardust & Subtle Shooting Light Streaks inside Hero
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-ambient-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  hero.insertBefore(canvas, hero.firstChild);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let motes = [];
  let streaks = [];
  let rafId = null;
  let isVisible = true;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildMotes() {
    const count = 30;
    motes = [];
    for (let i = 0; i < count; i++) {
      const palette = [
        'rgba(255, 255, 255, 0.35)',
        'rgba(56, 189, 248, 0.45)',
        'rgba(167, 139, 250, 0.40)'
      ];
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: rand(-0.18, 0.22),
        vy: rand(-0.35, -0.10),
        r: rand(0.9, 2.2),
        alphaPhase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length]
      });
    }
  }

  function spawnStreak() {
    if (streaks.length >= 2) return;
    streaks.push({
      x: rand(width * 0.05, width * 0.65),
      y: rand(height * 0.05, height * 0.45),
      vx: rand(3.5, 5.5),
      vy: rand(1.2, 2.2),
      len: rand(70, 125),
      life: 0,
      maxLife: rand(42, 65)
    });
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === width && h === height) return;
    width = w;
    height = h;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildMotes();
  }

  function tick() {
    if (!isVisible) {
      rafId = null;
      return;
    }

    ctx.clearRect(0, 0, width, height);

    // Floating ambient stardust motes
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.x += m.vx;
      m.y += m.vy;
      m.alphaPhase += 0.025;

      if (m.y < -10) m.y = height + 10;
      if (m.x < -10) m.x = width + 10;
      if (m.x > width + 10) m.x = -10;

      const pulse = 0.45 + 0.55 * Math.sin(m.alphaPhase);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Occasional sleek diagonal shooting light streak
    ctx.globalAlpha = 1;
    if (Math.random() < 0.012) {
      spawnStreak();
    }

    for (let i = streaks.length - 1; i >= 0; i--) {
      const s = streaks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life++;

      const progress = s.life / s.maxLife;
      const alpha = progress < 0.3 ? progress / 0.3 : 1 - (progress - 0.3) / 0.7;

      const grad = ctx.createLinearGradient(
        s.x, s.y,
        s.x - s.vx * (s.len / 5), s.y - s.vy * (s.len / 5)
      );
      grad.addColorStop(0, 'rgba(125, 211, 252, ' + (alpha * 0.55).toFixed(3) + ')');
      grad.addColorStop(0.5, 'rgba(167, 139, 250, ' + (alpha * 0.25).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(167, 139, 250, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * (s.len / 5), s.y - s.vy * (s.len / 5));
      ctx.stroke();

      if (s.life >= s.maxLife) {
        streaks.splice(i, 1);
      }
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
  window.addEventListener('resize', resize, { passive: true });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      function (entries) {
        isVisible = entries[0].isIntersecting;
        if (isVisible) start();
      },
      { threshold: 0 }
    );
    io.observe(hero);
  }
})();
