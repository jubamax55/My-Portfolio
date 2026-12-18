/**
 * Number Guessing Game — Phase 1 Cyberpunk Arcade Overlay & Boot Engine
 * Modular vanilla JS controller with CRT boot/power-off transitions and
 * extension hooks for Phases 2 & 3.
 *
 * Public API: window.GuessingGameDetailsOverlay
 *   - open(triggerEl)
 *   - close()
 *   - getMountNode()            // Returns #ng-modules-mount for Phase 2/3 sections
 *   - registerSection(builder)  // Allows upcoming modules to mount cleanly
 */
(function () {
  'use strict';

  // TODO: Replace placeholder repository URL with your Number Guessing Game GitHub repo URL
  const GITHUB_REPO_URL = 'https://github.com/jubamax55/number-guessing-game';
  // TODO: Optional — replace with standalone hosted live demo URL (default scrolls to #ng-modules-mount)
  const LIVE_DEMO_URL = '#ng-modules-mount';

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  const finePointerQuery = window.matchMedia
    ? window.matchMedia('(pointer: fine)')
    : { matches: true };

  const isPreviewMode = (function () {
    try {
      const sp = new URLSearchParams(window.location.search);
      return window.self !== window.top || sp.get('preview') === '1' || sp.get('embed') === 'preview';
    } catch (_) {
      return true;
    }
  })();

  const isPreviewHudMode = (function () {
    try {
      const sp = new URLSearchParams(window.location.search);
      return isPreviewMode && sp.get('hud') === '1';
    } catch (_) {
      return false;
    }
  })();

  if (isPreviewMode) {
    document.documentElement.classList.add('ng-embed-preview');
    if (isPreviewHudMode) {
      document.documentElement.classList.add('ng-embed-hud');
    }
  }

  let overlayEl = null;
  let monitorEl = null;
  let bootScreenEl = null;
  let bootFillEl = null;
  let bootPctEl = null;
  let bootMsgEl = null;
  let scoreEl = null;
  let canvasEl = null;
  let ctx = null;
  let cursorGlowEl = null;

  let lastTriggerEl = null;
  let savedBodyOverflow = '';
  let savedHtmlOverflow = '';
  let isOpen = false;
  let bootRafId = null;
  let bootFinishTimer = null;
  let closeTimer = null;
  let scoreRafId = null;
  let canvasRafId = null;
  let registeredSections = [];

  const particles = [];
  const trailSparks = [];
  let lastFrameMs = 0;

  function createOverlayDOM() {
    if (overlayEl) return overlayEl;

    const wrapper = document.createElement('div');
    wrapper.id = 'ngOverlay';
    wrapper.className = 'ng-overlay';
    wrapper.setAttribute('role', 'dialog');
    wrapper.setAttribute('aria-modal', 'true');
    wrapper.setAttribute('aria-labelledby', 'ngHeroTitle');
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.setAttribute('data-cursor-theme', 'dark');

    wrapper.innerHTML = [
      '<div class="ng-backdrop" data-ng-close="true"></div>',
      '<div class="ng-crt-monitor" id="ngCrtMonitor" tabindex="-1">',
      '  <div class="ng-atmo-bg" aria-hidden="true">',
      '    <div class="ng-nebula-glow"></div>',
      '    <div class="ng-synth-horizon"><div class="ng-synth-grid"></div></div>',
      '  </div>',
      '  <canvas class="ng-particles-canvas" id="ngParticlesCanvas" aria-hidden="true"></canvas>',
      '  <div class="ng-cursor-glow" id="ngCursorGlow" aria-hidden="true"></div>',
      '  <div class="ng-crt-scanlines" aria-hidden="true"></div>',
      '  <div class="ng-crt-vignette" aria-hidden="true"></div>',
      '',
      '  <!-- CRT Boot Sequence Loader -->',
      '  <div class="ng-boot-screen" id="ngBootScreen" aria-hidden="true">',
      '    <div class="ng-boot-box">',
      '      <div class="ng-boot-diag"><span>ARCADE BIOS v2.4</span><span>PRNG BUS: OK</span></div>',
      '      <div class="ng-boot-title" id="ngBootMsg">INITIALIZING ARCADE ENGINE...</div>',
      '      <div class="ng-boot-track"><div class="ng-boot-fill" id="ngBootFill"></div></div>',
      '      <div class="ng-boot-meta"><span>MEM CHECK: 64K CYBER-RAM</span><span id="ngBootPct">0%</span></div>',
      '    </div>',
      '  </div>',
      '',
      '  <div class="ng-stage">',
      '    <!-- Animated Top Arcade HUD Bar -->',
      '    <header class="ng-hud-bar">',
      '      <div class="ng-xp-bar" aria-hidden="true"><span class="ng-xp-fill" id="ngXpBarFill"></span></div>',
      '      <div class="ng-container ng-hud-inner">',
      '        <div class="ng-hud-group">',
      '          <div class="ng-hud-pill" aria-label="Lives remaining: 3 out of 3">',
      '            <span class="ng-hud-lbl">LIVES</span>',
      '            <span class="ng-hearts" aria-hidden="true">',
      '              <i class="fa-solid fa-heart ng-heart-icon" style="--h-i:0"></i>',
      '              <i class="fa-solid fa-heart ng-heart-icon" style="--h-i:1"></i>',
      '              <i class="fa-solid fa-heart ng-heart-icon" style="--h-i:2"></i>',
      '            </span>',
      '          </div>',
      '          <div class="ng-hud-pill" aria-label="Current Arcade Score">',
      '            <span class="ng-hud-lbl">SCORE</span>',
      '            <span class="ng-hud-score-val" id="ngHudScore">0000</span>',
      '          </div>',
      '          <div class="ng-hud-pill ng-hud-streak" aria-label="High Streak record">',
      '            <span class="ng-hud-lbl">HIGH STREAK</span>',
      '            <span class="ng-hud-streak-val"><i class="fa-solid fa-fire" aria-hidden="true"></i> x12</span>',
      '          </div>',
      '        </div>',
      '',
      '        <button type="button" class="ng-close-btn" id="ngCloseBtn" data-ng-magnetic aria-label="Power off Number Guessing Game overlay">',
      '          <i class="fa-solid fa-power-off" aria-hidden="true"></i>',
      '          <span>Power Off</span>',
      '          <span class="ng-esc-badge" aria-hidden="true">ESC</span>',
      '        </button>',
      '      </div>',
      '    </header>',
      '',
      '    <!-- Hero Section -->',
      '    <main class="ng-hero">',
      '      <div class="ng-container ng-hero-grid">',
      '        <div class="ng-hero-copy">',
      '          <div class="ng-marquee-chip">',
      '            <span class="ng-live-led" aria-hidden="true"></span>',
      '            <span>INSERT COIN // STAGE 01</span>',
      '          </div>',
      '          <h1 class="ng-hero-title" id="ngHeroTitle" data-text="Number Guessing Game">Number Guessing Game</h1>',
      '          <p class="ng-hero-subtitle">Cyberpunk Arcade Engine</p>',
      '          <p class="ng-hero-desc">',
      '            Browser-based interactive number guessing arcade featuring pseudo-random seed generation,',
      '            dynamic clue proximity algorithms (Cold / Warm / Super Close), life counter, score tracking, and celebrations.',
      '          </p>',
      '          <div class="ng-tech-row" aria-label="Core arcade technologies">',
      '            <span class="ng-tech-chip"><i class="fa-brands fa-html5" aria-hidden="true"></i>HTML5</span>',
      '            <span class="ng-tech-chip"><i class="fa-brands fa-css3-alt" aria-hidden="true"></i>CSS3</span>',
      '            <span class="ng-tech-chip"><i class="fa-brands fa-js" aria-hidden="true"></i>JavaScript</span>',
      '            <span class="ng-tech-chip"><i class="fa-solid fa-dice" aria-hidden="true"></i>Game Logic</span>',
      '          </div>',
      '          <div class="ng-cta-row">',
      '            <button type="button" class="ng-btn ng-btn-primary" id="ngPlayDemoBtn" data-ng-magnetic>',
      '              <i class="fa-solid fa-coins" aria-hidden="true"></i>',
      '              <span>Insert Coin: Play Demo</span>',
      '            </button>',
      '            <!-- TODO: Replace placeholder GitHub repository URL with your live repo -->',
      '            <a href="' + GITHUB_REPO_URL + '" target="_blank" rel="noopener noreferrer" class="ng-btn ng-btn-secondary" id="ngHeroGithubBtn" data-ng-magnetic>',
      '              <i class="fa-brands fa-github" aria-hidden="true"></i>',
      '              <span>View Source on GitHub</span>',
      '            </a>',
      '          </div>',
      '          <p class="ng-demo-notice" id="ngDemoNotice" role="status" aria-live="polite"></p>',
      '        </div>',
      '',
      '        <!-- Floating HTML/CSS Arcade Cabinet Screen Mockup -->',
      '        <div class="ng-cabinet-stage" aria-hidden="true">',
      '          <div class="ng-cabinet-aura"></div>',
      '          <div class="ng-orbit-chip ng-orbit-chip--top">',
      '            <i class="fa-solid fa-bolt"></i>',
      '            <span>SEED 0x4F2A LOCKED</span>',
      '          </div>',
      '          <div class="ng-cabinet-frame">',
      '            <div class="ng-cabinet-marquee">',
      '              <span>ARCADE UNIT // 07</span>',
      '              <span>CREDITS: 03</span>',
      '            </div>',
      '            <div class="ng-cabinet-screen">',
      '              <div class="ng-screen-meta">',
      '                <span>SCAN: ACTIVE</span>',
      '                <span>DELTA PROXIMITY</span>',
      '              </div>',
      '              <div class="ng-target-dial">',
      '                <div class="ng-dial-ring ng-dial-ring--outer"></div>',
      '                <div class="ng-dial-ring ng-dial-ring--mid"></div>',
      '                <div class="ng-dial-ring ng-dial-ring--inner"></div>',
      '                <span class="ng-dial-tag">TARGET DIAL</span>',
      '                <span class="ng-dial-number">42</span>',
      '                <span class="ng-dial-range">01 &mdash; 100</span>',
      '              </div>',
      '              <div class="ng-proximity-bars">',
      '                <span class="ng-prox-pill">COLD</span>',
      '                <span class="ng-prox-pill is-warm">WARM</span>',
      '                <span class="ng-prox-pill is-hot">SUPER CLOSE</span>',
      '              </div>',
      '              <div class="ng-screen-footer">',
      '                <span>DIFF: <strong>&plusmn;03 STEPS</strong></span>',
      '                <span>STREAK BONUS: <strong>+250</strong></span>',
      '              </div>',
      '            </div>',
      '          </div>',
      '          <div class="ng-orbit-chip ng-orbit-chip--bottom">',
      '            <i class="fa-solid fa-microchip"></i>',
      '            <span>PRNG ENTROPY READY</span>',
      '          </div>',
      '        </div>',
      '      </div>',
      '    </main>',
      '',
      '    <!-- ══════════════════════════════════════════════════════════════',
      '         MODULAR EXTENSION CONTAINER (PHASES 2 & 3 MOUNT HERE)',
      '         Leave empty in Phase 1; interactive arcade modules plug below.',
      '         ══════════════════════════════════════════════════════════════ -->',
      '    <section id="ng-modules-mount" class="ng-container ng-modules-mount" data-phase-ready="2,3" aria-label="Upcoming interactive arcade modules"></section>',
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(wrapper);

    overlayEl = wrapper;
    monitorEl = wrapper.querySelector('#ngCrtMonitor');
    bootScreenEl = wrapper.querySelector('#ngBootScreen');
    bootFillEl = wrapper.querySelector('#ngBootFill');
    bootPctEl = wrapper.querySelector('#ngBootPct');
    bootMsgEl = wrapper.querySelector('#ngBootMsg');
    scoreEl = wrapper.querySelector('#ngHudScore');
    canvasEl = wrapper.querySelector('#ngParticlesCanvas');
    ctx = canvasEl ? canvasEl.getContext('2d') : null;
    cursorGlowEl = wrapper.querySelector('#ngCursorGlow');

    bindOverlayEvents();
    renderRegisteredSections();

    return overlayEl;
  }

  /* ── Focus Trap & Keyboard Handlers ────────────────────────────────── */
  function getFocusableNodes() {
    if (!monitorEl) return [];
    const selector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ].join(',');
    return Array.prototype.slice
      .call(monitorEl.querySelectorAll(selector))
      .filter(function (el) {
        return el.offsetParent !== null || el === document.activeElement;
      });
  }

  function shouldYieldKeyToChatWidget(e) {
    if (document.documentElement.classList.contains('cw-tawk-open')) return true;
    const cwRoot = document.getElementById('cwRoot');
    if (!cwRoot || cwRoot.classList.contains('is-obscured')) return false;
    if (e.key === 'Escape') {
      return cwRoot.classList.contains('is-panel-open');
    }
    if (e.key === 'Tab') {
      return (
        cwRoot.classList.contains('is-panel-open') ||
        cwRoot.contains(e.target) ||
        cwRoot.contains(document.activeElement)
      );
    }
    return false;
  }

  function handleDocumentKeydown(e) {
    if (!isOpen || shouldYieldKeyToChatWidget(e)) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeOverlay();
      return;
    }

    if (e.key === 'Tab') {
      const nodes = getFocusableNodes();
      if (!nodes.length) {
        e.preventDefault();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !monitorEl.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !monitorEl.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  /* ── Score Rollup, Live HUD Sync & Boot Sequence ─────────────────────── */
  function applyHudState(hud) {
    if (!monitorEl) return;
    const heartsWrap = monitorEl.querySelector('.ng-hearts');
    if (heartsWrap && typeof hud.lives === 'number') {
      const maxL = hud.maxLives || 3;
      let hHtml = '';
      for (let i = 0; i < maxL; i++) {
        hHtml += i < hud.lives
          ? '<i class="fa-solid fa-heart ng-heart-icon" style="--h-i:' + i + '"></i>'
          : '<i class="fa-solid fa-heart-crack ng-heart-icon is-broken" style="--h-i:' + i + '"></i>';
      }
      heartsWrap.innerHTML = hHtml;
    }
    if (scoreEl && typeof hud.score === 'number') {
      scoreEl.textContent = hud.score.toLocaleString('en-US');
    }
    const streakEl = monitorEl.querySelector('.ng-hud-streak-val');
    if (streakEl && typeof hud.streak === 'number') {
      streakEl.innerHTML = '<i class="fa-solid fa-fire" aria-hidden="true"></i> x' + hud.streak;
    }
  }

  function animateHudScore() {
    if (!scoreEl) return;
    if (monitorEl && monitorEl.querySelector('#ng-live-demo')) return;
    if (scoreRafId) window.cancelAnimationFrame(scoreRafId);

    const target = 2450;
    if (reducedMotionQuery.matches) {
      scoreEl.textContent = target.toLocaleString('en-US');
      return;
    }

    const duration = 900;
    const start = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.round(target * eased);
      scoreEl.textContent = String(val).padStart(4, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      if (progress < 1 && isOpen) {
        scoreRafId = window.requestAnimationFrame(step);
      } else {
        scoreEl.textContent = target.toLocaleString('en-US');
        scoreRafId = null;
      }
    }

    scoreRafId = window.requestAnimationFrame(step);
  }

  function clearBootTimers() {
    if (bootRafId) {
      window.cancelAnimationFrame(bootRafId);
      bootRafId = null;
    }
    if (bootFinishTimer) {
      clearTimeout(bootFinishTimer);
      bootFinishTimer = null;
    }
    if (scoreRafId) {
      window.cancelAnimationFrame(scoreRafId);
      scoreRafId = null;
    }
  }

  function runBootSequence() {
    clearBootTimers();

    if (reducedMotionQuery.matches) {
      if (bootScreenEl) bootScreenEl.classList.remove('is-visible');
      overlayEl.classList.remove('is-booting');
      overlayEl.classList.add('is-active', 'is-ready');
      monitorEl.dispatchEvent(new CustomEvent('ng:opened'));
      animateHudScore();
      const closeBtn = monitorEl.querySelector('#ngCloseBtn');
      if (closeBtn) closeBtn.focus();
      return;
    }

    if (bootFillEl) bootFillEl.style.width = '0%';
    if (bootPctEl) bootPctEl.textContent = '0%';
    if (bootMsgEl) bootMsgEl.textContent = 'INITIALIZING ARCADE ENGINE...';
    if (bootScreenEl) bootScreenEl.classList.add('is-visible');

    const bootDuration = 860;
    const start = performance.now();

    function tickBoot(now) {
      if (!isOpen) return;
      const pct = Math.min(100, Math.round(((now - start) / bootDuration) * 100));
      if (bootFillEl) bootFillEl.style.width = pct + '%';
      if (bootPctEl) bootPctEl.textContent = pct + '%';
      if (bootMsgEl && pct >= 100) {
        bootMsgEl.textContent = 'INITIALIZING ARCADE ENGINE... 100%';
      }

      if (pct < 100) {
        bootRafId = window.requestAnimationFrame(tickBoot);
      } else {
        bootRafId = null;
        bootFinishTimer = setTimeout(function () {
          if (!isOpen) return;
          if (bootScreenEl) bootScreenEl.classList.remove('is-visible');
          overlayEl.classList.remove('is-booting');
          overlayEl.classList.add('is-ready');
          monitorEl.dispatchEvent(new CustomEvent('ng:opened'));
          animateHudScore();
          const closeBtn = monitorEl.querySelector('#ngCloseBtn');
          if (closeBtn) closeBtn.focus();
        }, 160);
      }
    }

    bootRafId = window.requestAnimationFrame(tickBoot);
  }

  /* ── Open & CRT Power-Off Close ────────────────────────────────────── */
  function openOverlay(triggerEl, options) {
    createOverlayDOM();

    const opts = options || {};
    const instant = Boolean(opts.instant || isPreviewMode);

    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }

    lastTriggerEl = triggerEl || document.activeElement;
    savedBodyOverflow = document.body.style.overflow;
    savedHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    overlayEl.classList.remove('is-poweroff', 'is-ready');
    overlayEl.classList.add('is-mounted', 'is-open', 'is-active');
    if (!instant && !reducedMotionQuery.matches) {
      overlayEl.classList.add('is-booting');
    }
    overlayEl.setAttribute('aria-hidden', 'false');
    monitorEl.scrollTop = 0;

    isOpen = true;
    resizeCanvas();
    startCanvasLoop();

    if (instant) {
      clearBootTimers();
      if (bootScreenEl) bootScreenEl.classList.remove('is-visible');
      overlayEl.classList.remove('is-booting');
      overlayEl.classList.add('is-ready');
      monitorEl.dispatchEvent(new CustomEvent('ng:opened'));
      if (isPreviewHudMode) {
        animateHudScore();
      }
      return;
    }

    document.addEventListener('keydown', handleDocumentKeydown, true);

    runBootSequence();
  }

  function closeOverlay() {
    if (!overlayEl || !isOpen) return;
    if (!isPreviewMode && document.body && document.body.dataset.ngStandalone === '1') {
      window.location.href = 'projects.html';
      return;
    }
    isOpen = false;
    clearBootTimers();
    document.removeEventListener('keydown', handleDocumentKeydown, true);

    if (bootScreenEl) bootScreenEl.classList.remove('is-visible');
    overlayEl.classList.remove('is-open', 'is-booting', 'is-active', 'is-ready');
    overlayEl.classList.add('is-poweroff');

    const closeDelay = reducedMotionQuery.matches ? 140 : 450;
    closeTimer = setTimeout(function () {
      overlayEl.classList.remove('is-mounted', 'is-poweroff');
      overlayEl.setAttribute('aria-hidden', 'true');
      stopCanvasLoop();

      document.body.style.overflow = savedBodyOverflow;
      document.documentElement.style.overflow = savedHtmlOverflow;

      if (cursorGlowEl) cursorGlowEl.classList.remove('is-visible');

      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
      closeTimer = null;
    }, closeDelay);
  }

  /* ── Floating Neon Particles + Cursor Spark Trail Canvas ───────────── */
  function seedParticles() {
    if (!canvasEl) return;
    const w = canvasEl.width || window.innerWidth;
    const h = canvasEl.height || window.innerHeight;
    particles.length = 0;

    const colors = ['34, 211, 238', '232, 121, 249', '251, 191, 36'];
    const count = isPreviewMode ? 48 : 42;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: isPreviewMode ? (3.5 + Math.random() * 4.5) : (1.5 + Math.random() * 2.5),
        vx: (Math.random() - 0.5) * (isPreviewMode ? 0.65 : 0.35),
        vy: isPreviewMode ? (-0.55 - Math.random() * 0.85) : (-0.25 - Math.random() * 0.45),
        alpha: isPreviewMode ? (0.45 + Math.random() * 0.5) : (0.2 + Math.random() * 0.5),
        color: colors[i % colors.length]
      });
    }
  }

  function resizeCanvas() {
    if (!canvasEl) return;
    canvasEl.width = window.innerWidth;
    canvasEl.height = window.innerHeight;
    seedParticles();
    if (reducedMotionQuery.matches) drawStaticParticles();
  }

  function drawStaticParticles() {
    if (!ctx || !canvasEl) return;
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    particles.forEach(function (p) {
      ctx.fillStyle = 'rgba(' + p.color + ', ' + (p.alpha * 0.6) + ')';
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
  }

  function tickCanvas(now) {
    if (!isOpen || !ctx || !canvasEl) return;
    if (!lastFrameMs) lastFrameMs = now;
    const dt = Math.min(40, now - lastFrameMs);
    lastFrameMs = now;

    const w = canvasEl.width;
    const h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);

    // Floating cyberpunk pixel sparks
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx * (dt / 16.6);
      p.y += p.vy * (dt / 16.6);
      if (p.y < -10) p.y = h + 10;
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;

      ctx.fillStyle = 'rgba(' + p.color + ', ' + p.alpha + ')';
      ctx.fillRect(p.x, p.y, p.size, p.size);
      if (isPreviewMode) {
        ctx.fillStyle = 'rgba(' + p.color + ', ' + (p.alpha * 0.28).toFixed(2) + ')';
        ctx.fillRect(p.x - 2, p.y - 2, p.size + 4, p.size + 4);
      }
    }

    // Cursor trail sparks fading cleanly
    for (let t = trailSparks.length - 1; t >= 0; t--) {
      const sp = trailSparks[t];
      sp.x += sp.vx * (dt / 16.6);
      sp.y += sp.vy * (dt / 16.6);
      sp.life -= 0.045 * (dt / 16.6);
      if (sp.life <= 0) {
        trailSparks.splice(t, 1);
        continue;
      }
      ctx.fillStyle = 'rgba(' + sp.color + ', ' + sp.life.toFixed(2) + ')';
      ctx.fillRect(sp.x, sp.y, sp.size, sp.size);
    }

    canvasRafId = window.requestAnimationFrame(tickCanvas);
  }

  function startCanvasLoop() {
    if (!ctx || !canvasEl) return;
    stopCanvasLoop();
    if (reducedMotionQuery.matches) {
      drawStaticParticles();
      return;
    }
    lastFrameMs = 0;
    canvasRafId = window.requestAnimationFrame(tickCanvas);
  }

  function stopCanvasLoop() {
    if (canvasRafId !== null) {
      window.cancelAnimationFrame(canvasRafId);
      canvasRafId = null;
    }
    trailSparks.length = 0;
  }

  /* ── Parallax, Magnetic Buttons & Cursor Trail Events ──────────────── */
  function bindOverlayEvents() {
    if (!overlayEl || !monitorEl) return;

    const backdrop = overlayEl.querySelector('[data-ng-close]');
    if (backdrop) backdrop.addEventListener('click', closeOverlay);

    const closeBtn = monitorEl.querySelector('#ngCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeOverlay);

    // Insert Coin: Play Demo CTA -> Scrolls straight into Playable Mini-Game
    const playDemoBtn = monitorEl.querySelector('#ngPlayDemoBtn');
    const demoNotice = monitorEl.querySelector('#ngDemoNotice');
    const modulesMount = monitorEl.querySelector('#ng-modules-mount');
    if (playDemoBtn) {
      playDemoBtn.addEventListener('click', function () {
        if (LIVE_DEMO_URL && /^https?:\/\//i.test(LIVE_DEMO_URL)) {
          window.open(LIVE_DEMO_URL, '_blank', 'noopener,noreferrer');
          return;
        }
        const target = monitorEl.querySelector('#ng-live-demo') || modulesMount;
        if (target) {
          if (modulesMount) modulesMount.classList.add('is-highlighted');
          target.scrollIntoView({
            behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
            block: 'start'
          });
          const kbInput = monitorEl.querySelector('#ngKeyboardInput');
          if (kbInput) {
            setTimeout(function () {
              kbInput.focus({ preventScroll: true });
            }, reducedMotionQuery.matches ? 40 : 420);
          }
        }
        if (demoNotice) {
          demoNotice.textContent = target && target.id === 'ng-live-demo'
            ? 'COIN ACCEPTED // Target lock active below — guess 1 to 100.'
            : 'COIN ACCEPTED // Interactive arcade demo unlocks below.';
          demoNotice.classList.add('is-visible');
        }
      });
    }

    // Parallax + neon cursor glow + spark trail
    let lastTrailAt = 0;
    monitorEl.addEventListener('mousemove', function (e) {
      if (reducedMotionQuery.matches || !finePointerQuery.matches) return;

      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      monitorEl.style.setProperty('--ng-px', nx.toFixed(3));
      monitorEl.style.setProperty('--ng-py', ny.toFixed(3));

      if (cursorGlowEl) {
        cursorGlowEl.style.left = e.clientX + 'px';
        cursorGlowEl.style.top = e.clientY + 'px';
        cursorGlowEl.classList.add('is-visible');
      }

      const now = performance.now();
      if (now - lastTrailAt > 24 && trailSparks.length < 48) {
        lastTrailAt = now;
        trailSparks.push({
          x: e.clientX + (Math.random() - 0.5) * 10,
          y: e.clientY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 0.9,
          vy: (Math.random() - 0.5) * 0.9 - 0.35,
          size: 2.5 + Math.random() * 2,
          life: 0.72,
          color: trailSparks.length % 2 === 0 ? '34, 211, 238' : '232, 121, 249'
        });
      }
    });

    monitorEl.addEventListener('mouseleave', function () {
      if (cursorGlowEl) cursorGlowEl.classList.remove('is-visible');
      monitorEl.style.setProperty('--ng-px', '0');
      monitorEl.style.setProperty('--ng-py', '0');
    });

    // Magnetic hover pull
    monitorEl.querySelectorAll('[data-ng-magnetic]').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        if (reducedMotionQuery.matches || !finePointerQuery.matches) return;
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        btn.style.transform =
          'translate3d(' + (relX * 6).toFixed(1) + 'px, ' + (relY * 5).toFixed(1) + 'px, 0)';
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.transform = '';
      });
    });

    // Sticky XP Scroll Progress Bar synced with #ngCrtMonitor scroll
    const xpFillEl = monitorEl.querySelector('#ngXpBarFill');
    function updateXpProgress() {
      if (!xpFillEl) return;
      const maxScroll = Math.max(0, monitorEl.scrollHeight - monitorEl.clientHeight);
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, monitorEl.scrollTop / maxScroll)) : 0;
      xpFillEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
    monitorEl.addEventListener('scroll', updateXpProgress, { passive: true });
    monitorEl.addEventListener('ng:opened', updateXpProgress);

    window.addEventListener('resize', function () {
      if (isOpen) {
        resizeCanvas();
        updateXpProgress();
      }
    });
  }

  function renderRegisteredSections() {
    if (!monitorEl) return;
    const mount = monitorEl.querySelector('#ng-modules-mount');
    if (!mount || !registeredSections.length) return;
    registeredSections.forEach(function (fn) {
      if (!fn.__mounted) {
        fn(mount, window.GuessingGameDetailsOverlay);
        fn.__mounted = true;
      }
    });
  }

  /* ── Attach Portfolio Card Triggers & Preview Lifecycle ─────────────── */
  function initGuessingTriggers() {
    const triggers = document.querySelectorAll('[data-guessing-live-trigger]');
    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        openOverlay(trigger);
      });
    });

    if (isPreviewMode && document.body && document.body.dataset.ngStandalone === '1') {
      openOverlay(null, { instant: true });
    } else if (window.location.hash === '#guessing-game-details' && triggers.length > 0) {
      window.requestAnimationFrame(function () {
        openOverlay(triggers[0], { instant: false });
      });
    }
  }

  if (isPreviewMode) {
    window.addEventListener('message', function (evt) {
      if (!evt || !evt.data || evt.data.type !== 'ng-preview-visibility') return;
      const shouldPlay = Boolean(evt.data.visible);
      document.documentElement.classList.toggle('ng-preview-paused', !shouldPlay);
      if (shouldPlay) {
        startCanvasLoop();
      } else {
        stopCanvasLoop();
      }
    });
  }

  window.GuessingGameDetailsOverlay = {
    open: openOverlay,
    close: closeOverlay,
    syncHud: applyHudState,
    getMountNode: function () {
      createOverlayDOM();
      return monitorEl ? monitorEl.querySelector('#ng-modules-mount') : null;
    },
    registerSection: function (builderFn) {
      if (typeof builderFn !== 'function') return;
      registeredSections.push(builderFn);
      if (overlayEl) renderRegisteredSections();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGuessingTriggers);
  } else {
    initGuessingTriggers();
  }
})();
