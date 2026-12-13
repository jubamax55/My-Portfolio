/**
 * Nexify — Phase 1 Editorial Monochrome Overlay, Split Curtain & SVG "N" Engine
 * Completely isolated from portfolio, Weather App, and Number Guessing overlays.
 *
 * Public API: window.NexifyDetailsOverlay
 *   - open(triggerEl)
 *   - close()
 *   - setTheme('light' | 'dark')
 *   - getMountNode()            // Returns #nx-modules-mount for Phases 2 & 3
 *   - registerSection(builder)  // Allows upcoming sections to mount cleanly
 */
(function () {
  'use strict';

  // TODO: Replace placeholder GitHub repository URL with your Nexify repository URL
  const GITHUB_REPO_URL = 'https://github.com/jubamax55/nexify-agency';
  // TODO: Optional — replace with hosted external Nexify URL if deploying outside this overlay
  const LIVE_DEMO_URL = '#nx-modules-mount';

  const ROTATING_WORDS = [
    'AI solutions',
    'websites',
    'no-code products',
    'digital experiences'
  ];

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  const finePointerQuery = window.matchMedia
    ? window.matchMedia('(pointer: fine)')
    : { matches: true };

  let overlayEl = null;
  let shellEl = null;
  let curtainBrandEl = null;
  let cursorEl = null;
  let rotatingWordEl = null;

  let lastTriggerEl = null;
  let savedBodyOverflow = '';
  let savedHtmlOverflow = '';
  let isOpen = false;
  let currentTheme = 'light';
  let wordIndex = 0;

  let curtainTimers = [];
  let rotateTimer = null;
  let registeredSections = [];

  function scheduleTimer(fn, ms) {
    const id = setTimeout(fn, ms);
    curtainTimers.push(id);
    return id;
  }

  function clearAllTimers() {
    curtainTimers.forEach(function (id) {
      clearTimeout(id);
    });
    curtainTimers = [];
  }

  /* ── Pure SVG Builders (Circuit Motif & Assembling "N" Mark) ──────── */
  function buildBackgroundMotifSvg() {
    return [
      '<svg class="nx-motif-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" xmlns="http://www.w3.org/2000/svg">',
      '  <path d="M0 160 H180 L230 210 H420" stroke="currentColor" stroke-width="1.2"/>',
      '  <path d="M1440 220 H1210 L1150 280 H980" stroke="currentColor" stroke-width="1.2"/>',
      '  <path d="M110 900 V720 L165 665 V520" stroke="currentColor" stroke-width="1.2"/>',
      '  <path d="M1320 900 V680 L1250 610 H1080" stroke="currentColor" stroke-width="1.2"/>',
      '  <circle cx="420" cy="210" r="4" class="nx-motif-accent" fill="currentColor"/>',
      '  <circle cx="980" cy="280" r="4" class="nx-motif-accent" fill="currentColor"/>',
      '  <circle cx="165" cy="520" r="4" class="nx-motif-accent" fill="currentColor"/>',
      '  <circle cx="1080" cy="610" r="4" class="nx-motif-accent" fill="currentColor"/>',
      '  <rect x="206" y="186" width="8" height="8" fill="currentColor"/>',
      '  <rect x="1174" y="250" width="8" height="8" fill="currentColor"/>',
      '  <rect x="1190" y="264" width="6" height="6" class="nx-motif-accent" fill="currentColor"/>',
      '  <rect x="136" y="692" width="7" height="7" class="nx-motif-accent" fill="currentColor"/>',
      '  <rect x="1272" y="636" width="8" height="8" fill="currentColor"/>',
      '</svg>'
    ].join('');
  }

  function buildAnimatedNSvg() {
    // 9x9 grid inside 320x320 SVG: x0 = 54, y0 = 54, cell = 20, step = 24
    const cells = [
      // Left vertical stem (cols 0, 1)
      [0, 0, 'ink'], [0, 1, 'ink'], [0, 2, 'ink'], [0, 3, 'ink'], [0, 4, 'ink'],
      [0, 5, 'ink'], [0, 6, 'ink'], [0, 7, 'ink'], [0, 8, 'ink'],
      [1, 0, 'ink'], [1, 1, 'ink'], [1, 2, 'ink'], [1, 3, 'ink'], [1, 4, 'ink'],
      [1, 5, 'ink'], [1, 6, 'ink'], [1, 7, 'ink'], [1, 8, 'ink'],
      // Diagonal pixel bridge in electric indigo (#4f46e5) + ink core
      [2, 1, 'accent'], [2, 2, 'accent'],
      [3, 2, 'accent'], [3, 3, 'accent'], [3, 4, 'ink'],
      [4, 3, 'ink'], [4, 4, 'accent'], [4, 5, 'accent'],
      [5, 4, 'accent'], [5, 5, 'accent'], [5, 6, 'ink'],
      [6, 6, 'accent'], [6, 7, 'accent'],
      // Right vertical stem (cols 7, 8)
      [7, 0, 'ink'], [7, 1, 'ink'], [7, 2, 'ink'], [7, 3, 'ink'], [7, 4, 'ink'],
      [7, 5, 'ink'], [7, 6, 'ink'], [7, 7, 'ink'], [7, 8, 'ink'],
      [8, 0, 'ink'], [8, 1, 'ink'], [8, 2, 'ink'], [8, 3, 'ink'], [8, 4, 'ink'],
      [8, 5, 'ink'], [8, 6, 'ink'], [8, 7, 'ink'], [8, 8, 'ink']
    ];

    const breakawayPixels = [
      { x: 274, y: 36, size: 12, kind: 'accent', dx: 24, dy: -24, d: 18 },
      { x: 292, y: 56, size: 8, kind: 'ink', dx: 30, dy: -16, d: 20 },
      { x: 256, y: 24, size: 8, kind: 'ink', dx: 18, dy: -28, d: 22 },
      { x: 26, y: 266, size: 10, kind: 'accent', dx: -26, dy: 22, d: 21 },
      { x: 42, y: 284, size: 7, kind: 'ink', dx: -18, dy: 30, d: 23 }
    ];

    const pixelRects = cells.map(function (c, i) {
      const x = 54 + c[0] * 24;
      const y = 54 + c[1] * 24;
      const dx = ((i % 7) - 3) * 16;
      const dy = (((i * 3) % 7) - 3) * 16;
      return (
        '<rect class="nx-pixel nx-pixel--' + c[2] + '" x="' + x + '" y="' + y +
        '" width="20" height="20" rx="3" style="--px-x:' + dx + 'px;--px-y:' + dy + 'px;--px-d:' + (i % 16) + '"/>'
      );
    });

    breakawayPixels.forEach(function (b) {
      pixelRects.push(
        '<rect class="nx-pixel nx-pixel--' + b.kind + ' nx-pixel--float" x="' + b.x + '" y="' + b.y +
        '" width="' + b.size + '" height="' + b.size + '" rx="2" style="--px-x:' + b.dx + 'px;--px-y:' + b.dy + 'px;--px-d:' + b.d + '"/>'
      );
    });

    return [
      '<svg class="nx-n-svg" viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Animated Nexify geometric pixel emblem">',
      '  <path class="nx-circuit-trace" d="M 18 66 H 50 V 50"/>',
      '  <path class="nx-circuit-trace" d="M 270 254 V 284 H 304"/>',
      '  <path class="nx-circuit-trace" d="M 38 162 H 16"/>',
      '  <path class="nx-circuit-trace" d="M 278 162 H 306"/>',
      '  <circle class="nx-circuit-node" cx="18" cy="66" r="4"/>',
      '  <circle class="nx-circuit-node" cx="304" cy="284" r="4"/>',
      '  <circle class="nx-circuit-node" cx="16" cy="162" r="3.5"/>',
      '  <circle class="nx-circuit-node" cx="306" cy="162" r="3.5"/>',
      pixelRects.join(''),
      '</svg>'
    ].join('');
  }

  function buildMiniBrandSvg() {
    return [
      '<svg class="nx-brand-mark" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">',
      '  <rect x="3" y="3" width="4" height="18" rx="1" fill="currentColor"/>',
      '  <rect x="8.5" y="6.5" width="3.5" height="4" rx="0.8" fill="#4f46e5"/>',
      '  <rect x="12" y="12" width="3.5" height="4" rx="0.8" fill="#4f46e5"/>',
      '  <rect x="17" y="3" width="4" height="18" rx="1" fill="currentColor"/>',
      '</svg>'
    ].join('');
  }

  function buildMarqueeSetMarkup() {
    const labels = [
      'NO-CODE PLATFORMS',
      'WEB DEVELOPMENT',
      'AI SOLUTIONS',
      'DIGITAL PRODUCTS'
    ];
    const items = labels
      .map(function (lbl) {
        return '<span class="nx-marquee-item">' + lbl + '</span><span class="nx-marquee-sep" aria-hidden="true"></span>';
      })
      .join('');
    return (
      '<div class="nx-marquee-group">' + items + '</div>' +
      '<div class="nx-marquee-group" aria-hidden="true">' + items + '</div>'
    );
  }

  /* ── Overlay DOM Creation ──────────────────────────────────────────── */
  function createOverlayDOM() {
    if (overlayEl) return overlayEl;

    const wrapper = document.createElement('div');
    wrapper.id = 'nxOverlay';
    wrapper.className = 'nx-overlay';
    wrapper.setAttribute('data-nx-theme', currentTheme);
    wrapper.setAttribute('role', 'dialog');
    wrapper.setAttribute('aria-modal', 'true');
    wrapper.setAttribute('aria-labelledby', 'nxHeroTitle');
    wrapper.setAttribute('aria-hidden', 'true');

    wrapper.innerHTML = [
      '<!-- Split Black Curtain Reveal & Brand Loader -->',
      '<div class="nx-curtains" aria-hidden="true">',
      '  <div class="nx-curtain-pane nx-curtain-pane--top"></div>',
      '  <div class="nx-curtain-pane nx-curtain-pane--bottom"></div>',
      '  <div class="nx-curtain-brand" id="nxCurtainBrand">',
      '    <div class="nx-curtain-wordmark">NEXIFY</div>',
      '    <div class="nx-curtain-track"><span class="nx-curtain-fill"></span></div>',
      '  </div>',
      '</div>',
      '',
      '<!-- Editorial Scroll Shell -->',
      '<div class="nx-shell" id="nxShell" tabindex="-1">',
      '  <div class="nx-motif-bg" aria-hidden="true">' + buildBackgroundMotifSvg() + '</div>',
      '  <div class="nx-cursor" id="nxCursor" aria-hidden="true"></div>',
      '',
      '  <div class="nx-foreground">',
      '    <!-- Sticky Minimal Agency Navigation -->',
      '    <header class="nx-topbar">',
      '      <div class="nx-container nx-topbar-inner">',
      '        <a href="#nxHeroTitle" class="nx-brand" data-nx-scroll="top">',
      '          ' + buildMiniBrandSvg(),
      '          <span>NEXIFY</span>',
      '        </a>',
      '',
      '        <nav class="nx-nav-links" aria-label="Nexify agency navigation">',
      '          <a href="#nx-services" class="nx-nav-link" data-nx-anchor="nx-services">Services</a>',
      '          <a href="#nx-process" class="nx-nav-link" data-nx-anchor="nx-process">Process</a>',
      '          <a href="#nx-work" class="nx-nav-link" data-nx-anchor="nx-work">Work</a>',
      '          <a href="#nx-contact" class="nx-nav-link" data-nx-anchor="nx-contact">Contact</a>',
      '        </nav>',
      '',
      '        <div class="nx-header-controls">',
      '          <button type="button" class="nx-theme-btn" id="nxThemeToggle" aria-label="Switch to dark theme" aria-pressed="false">',
      '            <i class="fa-solid fa-moon" id="nxThemeIcon" aria-hidden="true"></i>',
      '            <span id="nxThemeLabel">Dark</span>',
      '          </button>',
      '          <button type="button" class="nx-back-btn" id="nxBackBtn" data-nx-magnetic aria-label="Close Nexify overlay and return to portfolio">',
      '            <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>',
      '            <span>Back to Portfolio</span>',
      '          </button>',
      '        </div>',
      '      </div>',
      '    </header>',
      '',
      '    <!-- Hero Section -->',
      '    <main class="nx-hero">',
      '      <div class="nx-container nx-hero-grid">',
      '        <div class="nx-hero-copy">',
      '          <div class="nx-eyebrow">',
      '            <span class="nx-eyebrow-sq" aria-hidden="true"></span>',
      '            <span>DIGITAL AGENCY // STARTUP CASE STUDY</span>',
      '          </div>',
      '',
      '          <h1 class="nx-hero-title" id="nxHeroTitle" aria-label="Tech Innovates Tomorrow.">',
      '            <span class="nx-word" style="--w-i:0">Tech</span>',
      '            <span class="nx-word" style="--w-i:1">Innovates</span>',
      '            <span class="nx-word nx-word-tomorrow" style="--w-i:2">Tomorrow.</span>',
      '          </h1>',
      '',
      '          <p class="nx-hero-sub">AI solutions &amp; digital agency platform.</p>',
      '',
      '          <div class="nx-rotating-line" aria-live="polite">',
      '            <span>We build</span>',
      '            <span class="nx-rotating-viewport">',
      '              <span class="nx-rotating-word" id="nxRotatingWord">AI solutions</span>',
      '            </span>',
      '          </div>',
      '',
      '          <div class="nx-cta-row">',
      '            <button type="button" class="nx-btn nx-btn-primary" id="nxStartProjectBtn" data-nx-magnetic>',
      '              <span>Start a Project</span>',
      '              <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>',
      '            </button>',
      '            <!-- TODO: Replace placeholder GitHub repository link with your Nexify repo URL -->',
      '            <a href="' + GITHUB_REPO_URL + '" target="_blank" rel="noopener noreferrer" class="nx-btn nx-btn-secondary" id="nxHeroGithubBtn" data-nx-magnetic>',
      '              <i class="fa-brands fa-github" aria-hidden="true"></i>',
      '              <span>View Source on GitHub</span>',
      '            </a>',
      '          </div>',
      '          <p class="nx-anchor-status" id="nxAnchorStatus" role="status" aria-live="polite"></p>',
      '        </div>',
      '',
      '        <!-- Pure SVG Pixel-Assembly "N" Hero Visual -->',
      '        <div class="nx-visual-stage" aria-hidden="true">',
      '          <div class="nx-emblem-card">',
      '            <div class="nx-emblem-grid-bg"></div>',
      '            <span class="nx-emblem-corner nx-emblem-corner--tl">SYS // MONO-01</span>',
      '            ' + buildAnimatedNSvg(),
      '            <span class="nx-emblem-corner nx-emblem-corner--br">ACCENT #4F46E5</span>',
      '          </div>',
      '        </div>',
      '      </div>',
      '    </main>',
      '',
      '    <!-- Horizontal Marquee Capabilities Strip -->',
      '    <div class="nx-marquee-strip" aria-label="Nexify core capabilities">',
      '      <div class="nx-marquee-track">' + buildMarqueeSetMarkup() + '</div>',
      '    </div>',
      '',
      '    <!-- ══════════════════════════════════════════════════════════════',
      '         MODULAR EXTENSION CONTAINER (PHASES 2 & 3 MOUNT HERE)',
      '         Leave empty in Phase 1; agency Services, Process, Work & Contact load next.',
      '         ══════════════════════════════════════════════════════════════ -->',
      '    <section id="nx-modules-mount" class="nx-container nx-modules-mount" data-phase-ready="2,3" aria-label="Upcoming Nexify agency sections"></section>',
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(wrapper);

    overlayEl = wrapper;
    shellEl = wrapper.querySelector('#nxShell');
    curtainBrandEl = wrapper.querySelector('#nxCurtainBrand');
    cursorEl = wrapper.querySelector('#nxCursor');
    rotatingWordEl = wrapper.querySelector('#nxRotatingWord');

    bindOverlayEvents();
    renderRegisteredSections();
    setTheme(currentTheme);

    return overlayEl;
  }

  /* ── Theme Toggle (Off-White #fafafa / Near-Black #0a0a0a) ─────────── */
  function setTheme(themeName) {
    currentTheme = themeName === 'dark' ? 'dark' : 'light';
    if (!overlayEl) return;
    overlayEl.setAttribute('data-nx-theme', currentTheme);

    const toggleBtn = overlayEl.querySelector('#nxThemeToggle');
    const iconEl = overlayEl.querySelector('#nxThemeIcon');
    const labelEl = overlayEl.querySelector('#nxThemeLabel');
    const isDark = currentTheme === 'dark';

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      toggleBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    }
    if (iconEl) {
      iconEl.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }
    if (labelEl) {
      labelEl.textContent = isDark ? 'Light' : 'Dark';
    }
  }

  /* ── Rotating Capabilities Word Cycle ──────────────────────────────── */
  function startWordRotator() {
    stopWordRotator();
    if (!rotatingWordEl || reducedMotionQuery.matches) return;

    rotateTimer = setInterval(function () {
      if (!isOpen || !rotatingWordEl) return;
      rotatingWordEl.classList.add('is-out');
      scheduleTimer(function () {
        if (!rotatingWordEl) return;
        wordIndex = (wordIndex + 1) % ROTATING_WORDS.length;
        rotatingWordEl.textContent = ROTATING_WORDS[wordIndex];
        rotatingWordEl.classList.remove('is-out');
      }, 260);
    }, 2600);
  }

  function stopWordRotator() {
    if (rotateTimer) {
      clearInterval(rotateTimer);
      rotateTimer = null;
    }
  }

  /* ── Focus Trap & Keyboard Handlers ────────────────────────────────── */
  function getFocusableNodes() {
    if (!shellEl) return [];
    const selector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ].join(',');
    return Array.prototype.slice
      .call(shellEl.querySelectorAll(selector))
      .filter(function (el) {
        return el.offsetParent !== null || el === document.activeElement;
      });
  }

  function handleDocumentKeydown(e) {
    if (!isOpen) return;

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
        if (active === first || !shellEl.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !shellEl.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  /* ── Curtain Open / Close Sequence ─────────────────────────────────── */
  function openOverlay(triggerEl) {
    createOverlayDOM();
    clearAllTimers();

    lastTriggerEl = triggerEl || document.activeElement;
    savedBodyOverflow = document.body.style.overflow;
    savedHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    overlayEl.classList.remove('is-content-ready');
    overlayEl.classList.add('is-mounted', 'is-open');
    overlayEl.setAttribute('aria-hidden', 'false');
    shellEl.scrollTop = 0;
    isOpen = true;

    if (finePointerQuery.matches && !reducedMotionQuery.matches) {
      shellEl.classList.add('has-custom-cursor');
    } else {
      shellEl.classList.remove('has-custom-cursor');
    }

    document.addEventListener('keydown', handleDocumentKeydown, true);

    if (reducedMotionQuery.matches) {
      overlayEl.classList.remove('is-curtain-closed');
      overlayEl.classList.add('is-content-ready');
      shellEl.dispatchEvent(new CustomEvent('nx:opened'));
      const backBtn = overlayEl.querySelector('#nxBackBtn');
      if (backBtn) backBtn.focus();
      return;
    }

    // Step 1: Close black curtain immediately over viewport with centered wordmark + loading hairline
    overlayEl.classList.add('is-curtain-closed');
    if (curtainBrandEl) {
      curtainBrandEl.classList.remove('is-loading');
      curtainBrandEl.classList.add('is-visible');
      void curtainBrandEl.offsetWidth;
      curtainBrandEl.classList.add('is-loading');
    }

    // Step 2: Reveal content behind closed curtains and fade wordmark out
    scheduleTimer(function () {
      if (!isOpen) return;
      overlayEl.classList.add('is-content-ready');
      if (curtainBrandEl) {
        curtainBrandEl.classList.remove('is-visible', 'is-loading');
      }
    }, 640);

    // Step 3: Slide black curtain halves apart cleanly
    scheduleTimer(function () {
      if (!isOpen) return;
      overlayEl.classList.remove('is-curtain-closed');
      shellEl.dispatchEvent(new CustomEvent('nx:opened'));
      startWordRotator();
      const backBtn = overlayEl.querySelector('#nxBackBtn');
      if (backBtn) backBtn.focus();
    }, 760);
  }

  function closeOverlay() {
    if (!overlayEl || !isOpen) return;
    isOpen = false;
    clearAllTimers();
    stopWordRotator();
    document.removeEventListener('keydown', handleDocumentKeydown, true);

    if (curtainBrandEl) {
      curtainBrandEl.classList.remove('is-visible', 'is-loading');
    }
    if (cursorEl) cursorEl.classList.remove('is-visible', 'is-hover');

    overlayEl.classList.remove('is-open');

    if (reducedMotionQuery.matches) {
      overlayEl.classList.remove('is-mounted', 'is-content-ready', 'is-curtain-closed');
      overlayEl.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = savedBodyOverflow;
      document.documentElement.style.overflow = savedHtmlOverflow;
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
      return;
    }

    // Reverse curtain drop: black halves slide back together before unmounting
    overlayEl.classList.add('is-curtain-closed');

    scheduleTimer(function () {
      overlayEl.classList.remove('is-mounted', 'is-content-ready', 'is-curtain-closed');
      overlayEl.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = savedBodyOverflow;
      document.documentElement.style.overflow = savedHtmlOverflow;

      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
    }, 700);
  }

  /* ── Overlay Interactions: Navigation, Magnetic Buttons & Cursor ───── */
  function bindOverlayEvents() {
    if (!overlayEl || !shellEl) return;

    const backBtn = overlayEl.querySelector('#nxBackBtn');
    if (backBtn) backBtn.addEventListener('click', closeOverlay);

    const themeBtn = overlayEl.querySelector('#nxThemeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        setTheme(currentTheme === 'light' ? 'dark' : 'light');
      });
    }

    const statusEl = overlayEl.querySelector('#nxAnchorStatus');
    const mountNode = overlayEl.querySelector('#nx-modules-mount');

    // Top sticky navigation smooth scrolling
    overlayEl.querySelectorAll('[data-nx-anchor], [data-nx-scroll="top"]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        if (link.getAttribute('data-nx-scroll') === 'top') {
          shellEl.scrollTo({ top: 0, behavior: reducedMotionQuery.matches ? 'auto' : 'smooth' });
          return;
        }

        const targetId = link.getAttribute('data-nx-anchor');
        overlayEl.querySelectorAll('.nx-nav-link').forEach(function (n) {
          n.classList.toggle('is-active', n === link);
        });

        const sectionEl = overlayEl.querySelector('#' + targetId);
        if (sectionEl) {
          sectionEl.scrollIntoView({
            behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
            block: 'start'
          });
        } else if (mountNode) {
          mountNode.classList.add('is-highlighted');
          mountNode.scrollIntoView({
            behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
            block: 'start'
          });
          if (statusEl) {
            statusEl.textContent = link.textContent + ' section connects right below in Phases 2 & 3.';
            statusEl.classList.add('is-visible');
          }
        }
      });
    });

    // Start a Project CTA
    const startBtn = overlayEl.querySelector('#nxStartProjectBtn');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        if (LIVE_DEMO_URL && /^https?:\/\//i.test(LIVE_DEMO_URL)) {
          window.open(LIVE_DEMO_URL, '_blank', 'noopener,noreferrer');
          return;
        }
        const target = overlayEl.querySelector('#nx-contact') || overlayEl.querySelector('#nx-estimator') || mountNode;
        if (target) {
          if (mountNode) mountNode.classList.add('is-highlighted');
          target.scrollIntoView({
            behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
            block: 'start'
          });
        }
        if (statusEl) {
          statusEl.textContent = overlayEl.querySelector('#nx-contact')
            ? 'Project inquiry brief ready below.'
            : overlayEl.querySelector('#nx-estimator')
              ? 'Configure your project scope in the Estimator below.'
              : 'Agency Services & Project Inquiry modules connect below.';
          statusEl.classList.add('is-visible');
        }
      });
    }

    // Parallax & minimal custom editorial cursor
    shellEl.addEventListener('mousemove', function (e) {
      if (reducedMotionQuery.matches || !finePointerQuery.matches) return;

      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      shellEl.style.setProperty('--nx-px', nx.toFixed(3));
      shellEl.style.setProperty('--nx-py', ny.toFixed(3));

      if (cursorEl) {
        cursorEl.style.left = e.clientX + 'px';
        cursorEl.style.top = e.clientY + 'px';
        cursorEl.classList.add('is-visible');
        const interactiveTarget = e.target.closest('button, a, .nx-emblem-card');
        cursorEl.classList.toggle('is-hover', Boolean(interactiveTarget));
      }
    });

    shellEl.addEventListener('mouseleave', function () {
      if (cursorEl) cursorEl.classList.remove('is-visible', 'is-hover');
      shellEl.style.setProperty('--nx-px', '0');
      shellEl.style.setProperty('--nx-py', '0');
    });

    // Magnetic button pull
    overlayEl.querySelectorAll('[data-nx-magnetic]').forEach(function (btn) {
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
  }

  function renderRegisteredSections() {
    if (!overlayEl) return;
    const mount = overlayEl.querySelector('#nx-modules-mount');
    if (!mount || !registeredSections.length) return;
    registeredSections.forEach(function (fn) {
      if (!fn.__mounted) {
        fn(mount, window.NexifyDetailsOverlay);
        fn.__mounted = true;
      }
    });
  }

  /* ── Attach Portfolio Card Triggers ────────────────────────────────── */
  function initNexifyTriggers() {
    const triggers = document.querySelectorAll('[data-nexify-live-trigger]');
    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        openOverlay(trigger);
      });
    });
  }

  window.NexifyDetailsOverlay = {
    open: openOverlay,
    close: closeOverlay,
    setTheme: setTheme,
    getMountNode: function () {
      createOverlayDOM();
      return overlayEl ? overlayEl.querySelector('#nx-modules-mount') : null;
    },
    registerSection: function (builderFn) {
      if (typeof builderFn !== 'function') return;
      registeredSections.push(builderFn);
      if (overlayEl) renderRegisteredSections();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNexifyTriggers);
  } else {
    initNexifyTriggers();
  }
})();
