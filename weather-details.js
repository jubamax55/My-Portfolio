/**
 * Weather App — Phase 1 Overlay, Atmospheric Canvas & Hero Interactions
 * Modular vanilla JS controller with clean extension hooks for Phases 2 & 3.
 *
 * Public API: window.WeatherDetailsOverlay
 *   - open(triggerEl, sourceCardEl)
 *   - close()
 *   - setSkyPhase(phase)        // 'sunrise' | 'day' | 'dusk' | 'night'
 *   - getMountNode()            // Returns #wd-modules-mount for Phase 2/3 sections
 *   - registerSection(builder)  // Allows upcoming modules to mount cleanly
 */
(function () {
  'use strict';

  // TODO: Replace placeholder repository URL with your live Weather App GitHub repo URL
  const GITHUB_REPO_URL = 'https://github.com/jubamax55/weather-app';
  // TODO: Optional — replace with hosted standalone live demo URL (default scrolls to #wd-live-demo)
  const LIVE_DEMO_URL = '#wd-live-demo';
  const TAGLINE_TEXT = 'Real-time atmospheric lookup platform with live weather forecasts';

  const SKY_PRESETS = {
    sunrise: {
      temp: '21°',
      cond: 'Golden Mist • 06:14 AM',
      humidity: '76%',
      wind: '9 km/h',
      pressure: '1016 hPa',
      visibility: '8.5 km',
      slots: ['06h|21°', '09h|25°', '12h|29°', '15h|28°']
    },
    day: {
      temp: '29°',
      cond: 'Radiant Clear Sky',
      humidity: '54%',
      wind: '16 km/h',
      pressure: '1012 hPa',
      visibility: '10 km',
      slots: ['Now|29°', '+3h|31°', '+6h|27°', '+9h|24°']
    },
    dusk: {
      temp: '25°',
      cond: 'Violet Horizon Breeze',
      humidity: '64%',
      wind: '13 km/h',
      pressure: '1013 hPa',
      visibility: '9.5 km',
      slots: ['18h|25°', '21h|22°', '00h|20°', '03h|19°']
    },
    night: {
      temp: '22°',
      cond: 'Clear Indigo Night',
      humidity: '68%',
      wind: '14 km/h',
      pressure: '1014 hPa',
      visibility: '10 km',
      slots: ['20h|22°', '23h|20°', '02h|19°', '05h|20°']
    }
  };

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  const finePointerQuery = window.matchMedia
    ? window.matchMedia('(pointer: fine)')
    : { matches: true };

  let overlayEl = null;
  let panelEl = null;
  let canvasEl = null;
  let ctx = null;
  let cursorGlowEl = null;
  let lastTriggerEl = null;
  let lastCardEl = null;
  let closeTimer = null;
  let isOpen = false;
  let activeSky = detectSkyPhase(new Date().getHours());

  let savedBodyOverflow = '';
  let savedHtmlOverflow = '';
  let rafId = null;
  let registeredSections = [];

  /* ── Atmospheric Canvas State ──────────────────────────────────────── */
  const ambientParticles = [];
  const rainDrops = [];
  const snowFlakes = [];
  let precipMode = 'clear';      // 'clear' | 'rain' | 'snow'
  let manualPrecip = null;       // null = automatic cycle, or forced mode
  let precipStrength = 0;        // 0..1 smooth crossfade
  let cycleElapsedMs = 0;
  let lastFrameMs = 0;

  function detectSkyPhase(hour) {
    if (hour >= 5 && hour <= 8) return 'sunrise';
    if (hour >= 9 && hour <= 16) return 'day';
    if (hour >= 17 && hour <= 19) return 'dusk';
    return 'night';
  }

  function buildWordSpansMarkup(text) {
    return text
      .split(/\s+/)
      .map(function (word, idx) {
        return '<span class="wd-tag-word" style="--word-i:' + idx + '">' + word + '</span>';
      })
      .join(' ');
  }

  function createOverlayDOM() {
    if (overlayEl) return overlayEl;

    const wrapper = document.createElement('div');
    wrapper.id = 'wdOverlay';
    wrapper.className = 'wd-overlay';
    wrapper.setAttribute('role', 'dialog');
    wrapper.setAttribute('aria-modal', 'true');
    wrapper.setAttribute('aria-labelledby', 'wdHeroTitle');
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.setAttribute('data-cursor-theme', 'dark');

    wrapper.innerHTML = [
      '<div class="wd-backdrop" data-wd-close="true"></div>',
      '<div class="wd-panel" id="wdPanel" tabindex="-1" data-sky="' + activeSky + '">',
      '  <div class="wd-atmo-stage" aria-hidden="true">',
      '    <div class="wd-sky-layer"></div>',
      '    <div class="wd-celestial-orb"></div>',
      '    <div class="wd-grid-veil"></div>',
      '    <div class="wd-clouds-wrap">',
      '      <div class="wd-cloud-band wd-cloud-band--1"></div>',
      '      <div class="wd-cloud-band wd-cloud-band--2"></div>',
      '      <div class="wd-cloud-band wd-cloud-band--3"></div>',
      '    </div>',
      '  </div>',
      '  <canvas class="wd-atmo-canvas" id="wdAtmoCanvas" aria-hidden="true"></canvas>',
      '  <div class="wd-cursor-glow" id="wdCursorGlow" aria-hidden="true"></div>',
      '  <div class="wd-content-wrap">',
      '    <header class="wd-topbar">',
      '      <div class="wd-scroll-progress" aria-hidden="true"><span class="wd-scroll-progress-fill" id="wdScrollProgressBar"></span></div>',
      '      <div class="wd-container wd-topbar-inner">',
      '        <div class="wd-brand-crumb">',
      '          <span class="wd-brand-dot" aria-hidden="true"></span>',
      '          <span>PORTFOLIO / WEATHER APP</span>',
      '        </div>',
      '        <div class="wd-topbar-actions">',
      '          <div class="wd-sky-controls" role="group" aria-label="Time of day atmosphere">',
      '            <button type="button" class="wd-sky-btn" data-sky-choice="sunrise">Sunrise</button>',
      '            <button type="button" class="wd-sky-btn" data-sky-choice="day">Day</button>',
      '            <button type="button" class="wd-sky-btn" data-sky-choice="dusk">Dusk</button>',
      '            <button type="button" class="wd-sky-btn" data-sky-choice="night">Night</button>',
      '          </div>',
      '          <button type="button" class="wd-precip-chip" id="wdPrecipChip" title="Click to preview atmospheric effects">',
      '            <i class="fa-solid fa-cloud-sun-rain" aria-hidden="true"></i>',
      '            <span id="wdPrecipLabel">Mist • Auto</span>',
      '          </button>',
      '          <button type="button" class="wd-close-btn" id="wdCloseBtn" data-wd-magnetic aria-label="Close Weather App details">',
      '            <i class="fa-solid fa-xmark" aria-hidden="true"></i>',
      '            <span>Close</span>',
      '            <span class="wd-kbd-hint" aria-hidden="true">Esc</span>',
      '          </button>',
      '        </div>',
      '      </div>',
      '    </header>',
      '    <main class="wd-hero">',
      '      <div class="wd-container wd-hero-grid">',
      '        <div class="wd-hero-copy">',
      '          <div class="wd-hero-eyebrow">',
      '            <i class="fa-solid fa-satellite-dish" aria-hidden="true"></i>',
      '            <span>OpenWeatherMap REST API &bull; Live Telemetry</span>',
      '          </div>',
      '          <h1 class="wd-hero-title" id="wdHeroTitle">Weather App</h1>',
      '          <p class="wd-hero-tagline" id="wdHeroTagline" aria-label="' + TAGLINE_TEXT + '">',
      '            ' + buildWordSpansMarkup(TAGLINE_TEXT),
      '          </p>',
      '          <div class="wd-tech-row" aria-label="Technologies used">',
      '            <span class="wd-tech-pill"><i class="fa-brands fa-html5" aria-hidden="true"></i>HTML5</span>',
      '            <span class="wd-tech-pill"><i class="fa-brands fa-css3-alt" aria-hidden="true"></i>CSS3</span>',
      '            <span class="wd-tech-pill"><i class="fa-brands fa-js" aria-hidden="true"></i>JavaScript</span>',
      '            <span class="wd-tech-pill"><i class="fa-solid fa-cloud-bolt" aria-hidden="true"></i>OpenWeatherMap API</span>',
      '          </div>',
      '          <div class="wd-cta-row">',
      '            <button type="button" class="wd-btn wd-btn-primary" id="wdLaunchDemoBtn" data-wd-magnetic>',
      '              <i class="fa-solid fa-bolt" aria-hidden="true"></i>',
      '              <span>Launch Live Demo</span>',
      '            </button>',
      '            <!-- TODO: Replace placeholder repo link below with your Weather App repository URL -->',
      '            <a href="' + GITHUB_REPO_URL + '" target="_blank" rel="noopener noreferrer" class="wd-btn wd-btn-secondary" id="wdHeroGithubBtn" data-wd-magnetic>',
      '              <i class="fa-brands fa-github" aria-hidden="true"></i>',
      '              <span>View Source on GitHub</span>',
      '            </a>',
      '          </div>',
      '          <p class="wd-demo-status" id="wdDemoStatus" role="status" aria-live="polite"></p>',
      '        </div>',
      '        <div class="wd-device-stage" aria-hidden="true">',
      '          <div class="wd-device-glow-ring"></div>',
      '          <div class="wd-float-chip wd-float-chip--top">',
      '            <i class="fa-solid fa-wave-square"></i>',
      '            <span>JSON Sync &lt;120ms</span>',
      '          </div>',
      '          <div class="wd-device-frame">',
      '            <div class="wd-device-screen">',
      '              <div class="wd-device-notch">',
      '                <span class="wd-device-camera"></span>',
      '                <span class="wd-device-speaker"></span>',
      '              </div>',
      '              <div class="wd-mock-status">',
      '                <span id="wdMockClock">LIVE FORECAST</span>',
      '                <span><i class="fa-solid fa-location-crosshairs"></i> 23.81°N</span>',
      '              </div>',
      '              <div class="wd-mock-search">',
      '                <span>Search city or coordinates...</span>',
      '                <i class="fa-solid fa-magnifying-glass"></i>',
      '              </div>',
      '              <div class="wd-mock-current">',
      '                <div>',
      '                  <div class="wd-mock-city">Dhaka, Bangladesh</div>',
      '                  <div class="wd-mock-temp" id="wdMockTemp">22°</div>',
      '                  <div class="wd-mock-cond" id="wdMockCond">Clear Indigo Night</div>',
      '                </div>',
      '                <div class="wd-mock-glyph">',
      '                  <span class="wd-glyph-sun"></span>',
      '                  <span class="wd-glyph-cloud"></span>',
      '                </div>',
      '              </div>',
      '              <div class="wd-mock-metrics">',
      '                <div class="wd-mock-metric"><span class="wd-mock-metric-k">Humidity</span><span class="wd-mock-metric-v" id="wdMockHum">68%</span></div>',
      '                <div class="wd-mock-metric"><span class="wd-mock-metric-k">Wind</span><span class="wd-mock-metric-v" id="wdMockWind">14 km/h</span></div>',
      '                <div class="wd-mock-metric"><span class="wd-mock-metric-k">Pressure</span><span class="wd-mock-metric-v" id="wdMockPres">1014 hPa</span></div>',
      '                <div class="wd-mock-metric"><span class="wd-mock-metric-k">Visibility</span><span class="wd-mock-metric-v" id="wdMockVis">10 km</span></div>',
      '              </div>',
      '              <div class="wd-mock-strip" id="wdMockStrip"></div>',
      '            </div>',
      '          </div>',
      '          <div class="wd-float-chip wd-float-chip--bottom">',
      '            <i class="fa-solid fa-database"></i>',
      '            <span>5-Day REST Cache</span>',
      '          </div>',
      '        </div>',
      '      </div>',
      '    </main>',
      '    <!-- ══════════════════════════════════════════════════════════════',
      '         MODULAR EXTENSION CONTAINER (PHASES 2 & 3 MOUNT HERE)',
      '         Leave empty in Phase 1; upcoming interactive modules attach below.',
      '         ══════════════════════════════════════════════════════════════ -->',
      '    <section id="wd-modules-mount" class="wd-container wd-modules-mount" data-phase-ready="2,3" aria-label="Upcoming interactive project sections"></section>',
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(wrapper);

    overlayEl = wrapper;
    panelEl = wrapper.querySelector('#wdPanel');
    canvasEl = wrapper.querySelector('#wdAtmoCanvas');
    ctx = canvasEl ? canvasEl.getContext('2d') : null;
    cursorGlowEl = wrapper.querySelector('#wdCursorGlow');

    bindOverlayEvents();
    applySkyPhase(activeSky);
    renderRegisteredSections();

    return overlayEl;
  }

  function applySkyPhase(phase) {
    if (!SKY_PRESETS[phase]) return;
    activeSky = phase;
    if (!panelEl) return;

    panelEl.setAttribute('data-sky', phase);

    const buttons = panelEl.querySelectorAll('[data-sky-choice]');
    buttons.forEach(function (btn) {
      const match = btn.getAttribute('data-sky-choice') === phase;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-pressed', match ? 'true' : 'false');
    });

    const preset = SKY_PRESETS[phase];
    const elMap = {
      wdMockTemp: preset.temp,
      wdMockCond: preset.cond,
      wdMockHum: preset.humidity,
      wdMockWind: preset.wind,
      wdMockPres: preset.pressure,
      wdMockVis: preset.visibility
    };
    Object.keys(elMap).forEach(function (id) {
      const node = panelEl.querySelector('#' + id);
      if (node) node.textContent = elMap[id];
    });

    const strip = panelEl.querySelector('#wdMockStrip');
    if (strip) {
      strip.innerHTML = preset.slots
        .map(function (entry) {
          const parts = entry.split('|');
          return '<div class="wd-mock-slot"><span>' + parts[0] + '</span><strong>' + parts[1] + '</strong></div>';
        })
        .join('');
    }
  }

  /* ── Shared-Element Morph Geometry Helpers ─────────────────────────── */
  function syncMorphRect(cardEl) {
    if (!panelEl) return;

    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    let rect = cardEl && typeof cardEl.getBoundingClientRect === 'function'
      ? cardEl.getBoundingClientRect()
      : null;

    if (!rect || rect.width < 20 || rect.height < 20) {
      panelEl.style.setProperty('--wd-inset-top', '14%');
      panelEl.style.setProperty('--wd-inset-right', '14%');
      panelEl.style.setProperty('--wd-inset-bottom', '14%');
      panelEl.style.setProperty('--wd-inset-left', '14%');
      panelEl.style.setProperty('--wd-dx', '0px');
      panelEl.style.setProperty('--wd-dy', '0px');
      panelEl.style.setProperty('--wd-radius', '20px');
      return;
    }

    const top = Math.max(0, Math.min(vh - 20, Math.round(rect.top)));
    const left = Math.max(0, Math.min(vw - 20, Math.round(rect.left)));
    const right = Math.max(0, Math.min(vw - 20, Math.round(vw - rect.right)));
    const bottom = Math.max(0, Math.min(vh - 20, Math.round(vh - rect.bottom)));

    const dx = Math.round((rect.left + rect.width / 2 - vw / 2) * 0.08);
    const dy = Math.round((rect.top + rect.height / 2 - vh / 2) * 0.08);

    panelEl.style.setProperty('--wd-inset-top', top + 'px');
    panelEl.style.setProperty('--wd-inset-right', right + 'px');
    panelEl.style.setProperty('--wd-inset-bottom', bottom + 'px');
    panelEl.style.setProperty('--wd-inset-left', left + 'px');
    panelEl.style.setProperty('--wd-dx', dx + 'px');
    panelEl.style.setProperty('--wd-dy', dy + 'px');
    panelEl.style.setProperty('--wd-radius', '20px');
  }

  function resetTaglineAnimation() {
    if (!panelEl) return;
    const tagline = panelEl.querySelector('#wdHeroTagline');
    if (tagline) {
      tagline.innerHTML = buildWordSpansMarkup(TAGLINE_TEXT);
    }
  }

  /* ── Focus Trap & Keyboard Accessibility ───────────────────────────── */
  function getFocusableNodes() {
    if (!panelEl) return [];
    const selector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ].join(',');
    return Array.prototype.slice
      .call(panelEl.querySelectorAll(selector))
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
        if (active === first || !panelEl.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !panelEl.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  /* ── Open / Close Lifecycle ────────────────────────────────────────── */
  function openOverlay(triggerEl, sourceCardEl) {
    createOverlayDOM();

    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }

    lastTriggerEl = triggerEl || document.activeElement;
    lastCardEl =
      sourceCardEl ||
      (lastTriggerEl && lastTriggerEl.closest('.homepage-project-card, .timeline-project-card, article'));

    savedBodyOverflow = document.body.style.overflow;
    savedHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    resetTaglineAnimation();
    syncMorphRect(lastCardEl);

    overlayEl.classList.remove('is-closing');
    overlayEl.classList.add('is-mounted');
    overlayEl.setAttribute('aria-hidden', 'false');
    panelEl.scrollTop = 0;

    // Force layout before adding active state so morph animates from card bounds
    void panelEl.offsetWidth;

    overlayEl.classList.add('is-open', 'is-active');
    isOpen = true;
    panelEl.dispatchEvent(new CustomEvent('wd:opened'));

    resizeCanvas();
    startCanvasLoop();
    document.addEventListener('keydown', handleDocumentKeydown, true);

    const closeBtn = panelEl.querySelector('#wdCloseBtn');
    if (closeBtn) {
      setTimeout(function () {
        if (isOpen) closeBtn.focus();
      }, 60);
    }
  }

  function closeOverlay() {
    if (!overlayEl || !isOpen) return;
    isOpen = false;
    document.removeEventListener('keydown', handleDocumentKeydown, true);

    syncMorphRect(lastCardEl);
    overlayEl.classList.remove('is-open', 'is-active');
    overlayEl.classList.add('is-closing');

    const closeDelay = reducedMotionQuery.matches ? 160 : 470;
    closeTimer = setTimeout(function () {
      overlayEl.classList.remove('is-mounted', 'is-closing');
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

  /* ── Canvas Atmospheric Particles + Rain / Snow Engine ─────────────── */
  function seedParticlePool() {
    if (!canvasEl) return;
    const w = canvasEl.width || window.innerWidth;
    const h = canvasEl.height || window.innerHeight;

    ambientParticles.length = 0;
    rainDrops.length = 0;
    snowFlakes.length = 0;

    for (let i = 0; i < 48; i++) {
      ambientParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.9 + Math.random() * 2.1,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.15 - Math.random() * 0.32,
        alpha: 0.16 + Math.random() * 0.45,
        hue: i % 3 === 0 ? '0, 242, 254' : i % 2 === 0 ? '129, 140, 248' : '248, 250, 252'
      });
    }

    for (let r = 0; r < 95; r++) {
      rainDrops.push({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 14 + Math.random() * 18,
        speed: 10 + Math.random() * 7,
        alpha: 0.14 + Math.random() * 0.22
      });
    }

    for (let s = 0; s < 56; s++) {
      snowFlakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.3 + Math.random() * 2.4,
        vy: 0.7 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.24 + Math.random() * 0.42
      });
    }
  }

  function resizeCanvas() {
    if (!canvasEl) return;
    canvasEl.width = window.innerWidth;
    canvasEl.height = window.innerHeight;
    seedParticlePool();
    if (reducedMotionQuery.matches) {
      drawStaticBackdropParticles();
    }
  }

  function updatePrecipStatusLabel() {
    const label = panelEl ? panelEl.querySelector('#wdPrecipLabel') : null;
    if (!label) return;
    const suffix = manualPrecip ? 'Manual' : 'Auto';
    if (precipMode === 'rain') {
      label.textContent = 'Rain Shower • ' + suffix;
    } else if (precipMode === 'snow') {
      label.textContent = 'Snowfall • ' + suffix;
    } else {
      label.textContent = 'Clear Mist • ' + suffix;
    }
  }

  function drawStaticBackdropParticles() {
    if (!ctx || !canvasEl) return;
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    ambientParticles.forEach(function (p) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + p.hue + ', ' + (p.alpha * 0.65) + ')';
      ctx.fill();
    });
  }

  function tickCanvas(now) {
    if (!isOpen || !ctx || !canvasEl) return;

    if (!lastFrameMs) lastFrameMs = now;
    const dt = Math.min(40, now - lastFrameMs);
    lastFrameMs = now;

    if (!manualPrecip) {
      cycleElapsedMs = (cycleElapsedMs + dt) % 28000;
      const nextAuto =
        cycleElapsedMs < 8000
          ? 'clear'
          : cycleElapsedMs < 14500
            ? 'rain'
            : cycleElapsedMs < 21500
              ? 'clear'
              : 'snow';
      if (nextAuto !== precipMode) {
        precipMode = nextAuto;
        updatePrecipStatusLabel();
      }
    }

    const targetStrength = precipMode === 'clear' ? 0 : 1;
    precipStrength += (targetStrength - precipStrength) * 0.035;

    const w = canvasEl.width;
    const h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);

    // 1. Subtle drifting ambient particles
    for (let i = 0; i < ambientParticles.length; i++) {
      const p = ambientParticles[i];
      p.x += p.vx * (dt / 16.6);
      p.y += p.vy * (dt / 16.6);
      if (p.y < -8) p.y = h + 8;
      if (p.x < -8) p.x = w + 8;
      if (p.x > w + 8) p.x = -8;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + p.hue + ', ' + p.alpha + ')';
      ctx.fill();
    }

    // 2. Occasional Rain streaks
    if (precipMode === 'rain' || (precipMode === 'clear' && precipStrength > 0.03 && cycleElapsedMs >= 8000 && cycleElapsedMs < 17000)) {
      ctx.lineWidth = 1.1;
      for (let r = 0; r < rainDrops.length; r++) {
        const d = rainDrops[r];
        d.x -= d.speed * 0.22 * (dt / 16.6);
        d.y += d.speed * (dt / 16.6);
        if (d.y > h + 24) {
          d.y = -24;
          d.x = Math.random() * (w + 120);
        }
        ctx.strokeStyle = 'rgba(129, 140, 248, ' + (d.alpha * precipStrength).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.22, d.y + d.len);
        ctx.stroke();
      }
    }

    // 3. Occasional Snowflakes
    if (precipMode === 'snow' || (precipMode === 'clear' && precipStrength > 0.03 && cycleElapsedMs >= 21500)) {
      for (let s = 0; s < snowFlakes.length; s++) {
        const f = snowFlakes[s];
        f.phase += 0.025 * (dt / 16.6);
        f.x += Math.sin(f.phase) * 0.45 * (dt / 16.6);
        f.y += f.vy * (dt / 16.6);
        if (f.y > h + 10) {
          f.y = -10;
          f.x = Math.random() * w;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(224, 242, 254, ' + (f.alpha * precipStrength).toFixed(3) + ')';
        ctx.fill();
      }
    }

    rafId = window.requestAnimationFrame(tickCanvas);
  }

  function startCanvasLoop() {
    if (!ctx || !canvasEl) return;
    stopCanvasLoop();
    if (reducedMotionQuery.matches) {
      drawStaticBackdropParticles();
      return;
    }
    lastFrameMs = 0;
    rafId = window.requestAnimationFrame(tickCanvas);
  }

  function stopCanvasLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  /* ── Overlay Interactions: Parallax, Magnetic Buttons, Cursor Glow ─── */
  function bindOverlayEvents() {
    if (!overlayEl || !panelEl) return;

    const backdrop = overlayEl.querySelector('[data-wd-close]');
    if (backdrop) {
      backdrop.addEventListener('click', closeOverlay);
    }

    const closeBtn = panelEl.querySelector('#wdCloseBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeOverlay);
    }

    // Time-of-day switcher
    panelEl.querySelectorAll('[data-sky-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applySkyPhase(btn.getAttribute('data-sky-choice'));
      });
    });

    // Optional precipitation cycle preview click
    const precipChip = panelEl.querySelector('#wdPrecipChip');
    if (precipChip) {
      const modes = [null, 'rain', 'snow', 'clear'];
      let modeIndex = 0;
      precipChip.addEventListener('click', function () {
        modeIndex = (modeIndex + 1) % modes.length;
        manualPrecip = modes[modeIndex];
        precipMode = manualPrecip || 'clear';
        precipStrength = manualPrecip && manualPrecip !== 'clear' ? 0.9 : 0.05;
        updatePrecipStatusLabel();
      });
    }

    // Launch Live Demo button -> External URL if set, otherwise scrolls cleanly to #wd-live-demo
    const launchDemoBtn = panelEl.querySelector('#wdLaunchDemoBtn');
    const demoStatus = panelEl.querySelector('#wdDemoStatus');
    const modulesMount = panelEl.querySelector('#wd-modules-mount');
    if (launchDemoBtn) {
      launchDemoBtn.addEventListener('click', function () {
        if (LIVE_DEMO_URL && /^https?:\/\//i.test(LIVE_DEMO_URL)) {
          window.open(LIVE_DEMO_URL, '_blank', 'noopener,noreferrer');
          return;
        }
        const liveDemoTarget = panelEl.querySelector('#wd-live-demo') || modulesMount;
        if (liveDemoTarget) {
          if (modulesMount) modulesMount.classList.add('is-highlighted');
          liveDemoTarget.scrollIntoView({
            behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
            block: 'start'
          });
          const cityInput = panelEl.querySelector('#wdCityInput');
          if (cityInput) {
            setTimeout(function () {
              cityInput.focus({ preventScroll: true });
            }, reducedMotionQuery.matches ? 40 : 420);
          }
        }
        if (demoStatus) {
          demoStatus.textContent = liveDemoTarget && liveDemoTarget.id === 'wd-live-demo'
            ? 'Live weather telemetry console active below.'
            : 'Interactive live weather console unlocks below.';
          demoStatus.classList.add('is-visible');
        }
      });
    }

    // Sticky scroll progress bar synced with overlay scrolling
    const progressFillEl = panelEl.querySelector('#wdScrollProgressBar');
    function updateScrollProgress() {
      if (!progressFillEl) return;
      const maxScroll = Math.max(0, panelEl.scrollHeight - panelEl.clientHeight);
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, panelEl.scrollTop / maxScroll)) : 0;
      progressFillEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
    panelEl.addEventListener('scroll', updateScrollProgress, { passive: true });
    panelEl.addEventListener('wd:opened', updateScrollProgress);

    // Hero parallax + cursor spotlight glow
    panelEl.addEventListener('mousemove', function (e) {
      if (reducedMotionQuery.matches || !finePointerQuery.matches) return;

      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      panelEl.style.setProperty('--wd-px', nx.toFixed(3));
      panelEl.style.setProperty('--wd-py', ny.toFixed(3));

      if (cursorGlowEl) {
        cursorGlowEl.style.left = e.clientX + 'px';
        cursorGlowEl.style.top = e.clientY + 'px';
        cursorGlowEl.classList.add('is-visible');
      }
    });

    panelEl.addEventListener('mouseleave', function () {
      if (cursorGlowEl) cursorGlowEl.classList.remove('is-visible');
      panelEl.style.setProperty('--wd-px', '0');
      panelEl.style.setProperty('--wd-py', '0');
    });

    // Magnetic button pull effect
    panelEl.querySelectorAll('[data-wd-magnetic]').forEach(function (btn) {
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

    window.addEventListener('resize', function () {
      if (isOpen) {
        resizeCanvas();
        updateScrollProgress();
      }
    });
  }

  function renderRegisteredSections() {
    if (!panelEl) return;
    const mount = panelEl.querySelector('#wd-modules-mount');
    if (!mount || !registeredSections.length) return;
    registeredSections.forEach(function (fn) {
      if (!fn.__mounted) {
        fn(mount, window.WeatherDetailsOverlay);
        fn.__mounted = true;
      }
    });
  }

  /* ── Attach Portfolio Card Triggers ────────────────────────────────── */
  function initWeatherTriggers() {
    const liveTriggers = document.querySelectorAll('[data-weather-live-trigger]');
    liveTriggers.forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        const card = trigger.closest('.homepage-project-card, .timeline-project-card, article');
        openOverlay(trigger, card);
      });
    });

    if (window.location.hash === '#weather-details' && liveTriggers.length > 0) {
      const first = liveTriggers[0];
      const card = first.closest('.homepage-project-card, .timeline-project-card, article');
      window.requestAnimationFrame(function () {
        openOverlay(first, card);
      });
    }
  }

  window.WeatherDetailsOverlay = {
    open: openOverlay,
    close: closeOverlay,
    setSkyPhase: applySkyPhase,
    getMountNode: function () {
      createOverlayDOM();
      return panelEl ? panelEl.querySelector('#wd-modules-mount') : null;
    },
    registerSection: function (builderFn) {
      if (typeof builderFn !== 'function') return;
      registeredSections.push(builderFn);
      if (overlayEl) renderRegisteredSections();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWeatherTriggers);
  } else {
    initWeatherTriggers();
  }
})();
