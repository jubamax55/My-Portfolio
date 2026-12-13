/**
 * Weather App — Phase 3 Final Sections & Interactive Polish
 * Mounts cleanly into #wd-phase3-mount inside #wd-modules-mount, in order:
 *   1. Tech Stack (Animated chips with desktop hover & mobile tap tooltips)
 *   2. Code Highlight (Syntax-highlighted fetch + JSON parse snippet + Copy!)
 *   3. Challenges & Learnings (3 accessible ARIA accordion cards)
 *   4. Stats (Scroll-triggered animated counters via IntersectionObserver)
 *   5. Footer CTA ("Back to Portfolio" smooth close + Next Project TODO link)
 */
(function () {
  'use strict';

  // TODO: Replace placeholder URL with your next project's live/details page URL (e.g. 'healthcare-system.html')
  const NEXT_PROJECT_URL = 'projects.html';

  const TECH_CHIPS = [
    {
      name: 'HTML5',
      icon: 'fa-brands fa-html5',
      why: 'Semantic landmarks, ARIA dialog structure, inline SVG charting, and canvas layering.'
    },
    {
      name: 'CSS3',
      icon: 'fa-brands fa-css3-alt',
      why: 'Custom CSS variables, frosted glassmorphism blur, responsive Bento grids, and GPU transforms.'
    },
    {
      name: 'JavaScript',
      icon: 'fa-brands fa-js',
      why: 'Vanilla async Fetch orchestration, JSON aggregation, °C/°F math, and SVG DOM updates.'
    },
    {
      name: 'REST API',
      icon: 'fa-solid fa-cloud-bolt',
      why: 'Consumes OpenWeatherMap current, 5-day forecast, and air pollution feeds with mock fallback.'
    }
  ];

  const CHALLENGES = [
    {
      id: 'resilience',
      tag: '01 / API RESILIENCE',
      title: 'Handling API Errors, Network Drops & Rate Limits',
      body: 'OpenWeatherMap free-tier endpoints can return HTTP 401 (unconfigured key), 404 (typo city), or 429 rate-limit bursts. Instead of crashing into an empty error state, I wrapped parallel requests with explicit response validation and deterministic city fallback synthesis—clearly signaling "Demo mode" whenever sample telemetry takes over while still surfacing friendly recovery hints for invalid input.'
    },
    {
      id: 'parsing',
      tag: '02 / DATA PIPELINE',
      title: 'Parsing Nested JSON & Instant °C / °F Conversion',
      body: 'OpenWeatherMap splits current metrics from a 40-slot 3-hour forecast array. I wrote a grouping pass keyed by ISO date to fold 3-hour blocks into 5 clean daily High/Low bounds, while keeping base telemetry in Celsius inside client state so toggling °C ↔ °F recalculates temperatures, wind speeds (km/h ↔ mph), and the Bezier chart in microseconds with zero extra network calls.'
    },
    {
      id: 'sync',
      tag: '03 / UI SYNCHRONIZATION',
      title: 'Keeping Multi-Layer Visuals & Accessibility In Sync',
      body: 'Coordinating background sky gradients, drifting cloud bands, <canvas> rain/snow particles, compass needle azimuth rotation, and nested scroll-reveal observers inside a modal overlay requires strict focus management and zero layout thrashing. Every interaction respects prefers-reduced-motion, updates ARIA live regions smoothly, and cleans up its animation frames on close.'
    }
  ];

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  const finePointerQuery = window.matchMedia
    ? window.matchMedia('(pointer: fine)')
    : { matches: true };

  function buildSnippetHtml() {
    // Lightweight manual token highlighting — zero external highlight libraries
    return [
      '<span class="wd-tok-cmt">// Fetch &amp; normalize weather + 5-day intervals (API_KEY TODO placeholder)</span>',
      '<span class="wd-tok-kw">const</span> <span class="wd-tok-id">API_KEY</span> = <span class="wd-tok-str">\'YOUR_OPENWEATHERMAP_KEY\'</span>; <span class="wd-tok-cmt">// TODO: insert live key</span>',
      '',
      '<span class="wd-tok-kw">async function</span> <span class="wd-tok-fn">fetchWeatherBundle</span>(city) {',
      '  <span class="wd-tok-kw">const</span> q = <span class="wd-tok-fn">encodeURIComponent</span>(city.<span class="wd-tok-fn">trim</span>());',
      '  <span class="wd-tok-kw">const</span> base = <span class="wd-tok-str">\'https://api.openweathermap.org/data/2.5\'</span>;',
      '',
      '  <span class="wd-tok-kw">try</span> {',
      '    <span class="wd-tok-kw">const</span> [curRes, foreRes] = <span class="wd-tok-kw">await</span> <span class="wd-tok-id">Promise</span>.<span class="wd-tok-fn">all</span>([',
      '      <span class="wd-tok-fn">fetch</span>(<span class="wd-tok-str">`${base}/weather?q=${q}&amp;units=metric&amp;appid=${API_KEY}`</span>),',
      '      <span class="wd-tok-fn">fetch</span>(<span class="wd-tok-str">`${base}/forecast?q=${q}&amp;units=metric&amp;appid=${API_KEY}`</span>)',
      '    ]);',
      '    <span class="wd-tok-kw">if</span> (!curRes.ok || !foreRes.ok) <span class="wd-tok-kw">throw new</span> <span class="wd-tok-fn">Error</span>(<span class="wd-tok-str">`HTTP ${curRes.status}`</span>);',
      '',
      '    <span class="wd-tok-kw">const</span> [current, forecast] = <span class="wd-tok-kw">await</span> <span class="wd-tok-id">Promise</span>.<span class="wd-tok-fn">all</span>([curRes.<span class="wd-tok-fn">json</span>(), foreRes.<span class="wd-tok-fn">json</span>()]);',
      '    <span class="wd-tok-kw">const</span> daily = forecast.list.<span class="wd-tok-fn">reduce</span>((acc, slot) =&gt; {',
      '      <span class="wd-tok-kw">const</span> day = <span class="wd-tok-kw">new</span> <span class="wd-tok-fn">Date</span>(slot.dt * <span class="wd-tok-num">1000</span>).<span class="wd-tok-fn">toISOString</span>().<span class="wd-tok-fn">slice</span>(<span class="wd-tok-num">0</span>, <span class="wd-tok-num">10</span>);',
      '      acc[day] = acc[day] || { hi: -<span class="wd-tok-num">99</span>, lo: <span class="wd-tok-num">99</span> };',
      '      acc[day].hi = <span class="wd-tok-id">Math</span>.<span class="wd-tok-fn">max</span>(acc[day].hi, slot.main.temp_max);',
      '      acc[day].lo = <span class="wd-tok-id">Math</span>.<span class="wd-tok-fn">min</span>(acc[day].lo, slot.main.temp_min);',
      '      <span class="wd-tok-kw">return</span> acc;',
      '    }, {});',
      '    <span class="wd-tok-kw">return</span> { source: <span class="wd-tok-str">\'live\'</span>, current, daily: <span class="wd-tok-id">Object</span>.<span class="wd-tok-fn">values</span>(daily).<span class="wd-tok-fn">slice</span>(<span class="wd-tok-num">0</span>, <span class="wd-tok-num">5</span>) };',
      '  } <span class="wd-tok-kw">catch</span> (err) {',
      '    <span class="wd-tok-kw">return</span> { source: <span class="wd-tok-str">\'demo\'</span>, ...<span class="wd-tok-fn">getGracefulFallback</span>(city) };',
      '  }',
      '}'
    ].join('\n');
  }

  function buildPhase3Markup() {
    const chipsHtml = TECH_CHIPS.map(function (item, idx) {
      const tipId = 'wdStackTip' + idx;
      return [
        '<div class="wd-stack-item">',
        '  <button type="button" class="wd-stack-chip" aria-expanded="false" aria-describedby="' + tipId + '" style="--chip-i:' + idx + '">',
        '    <i class="' + item.icon + '" aria-hidden="true"></i>',
        '    <span>' + item.name + '</span>',
        '    <i class="fa-solid fa-circle-info wd-chip-info" aria-hidden="true"></i>',
        '  </button>',
        '  <div class="wd-stack-tooltip" id="' + tipId + '" role="tooltip">',
        '    <strong>Why I used it</strong>',
        '    <p>' + item.why + '</p>',
        '  </div>',
        '</div>'
      ].join('\n');
    }).join('\n');

    const accordionsHtml = CHALLENGES.map(function (c, idx) {
      const panelId = 'wdAccPanel' + idx;
      const btnId = 'wdAccBtn' + idx;
      const expanded = idx === 0 ? 'true' : 'false';
      return [
        '<article class="wd-acc-card' + (idx === 0 ? ' is-open' : '') + '" data-wd-reveal>',
        '  <h3 class="wd-acc-heading">',
        '    <button type="button" class="wd-acc-trigger" id="' + btnId + '" aria-expanded="' + expanded + '" aria-controls="' + panelId + '">',
        '      <span class="wd-acc-meta">',
        '        <span class="wd-acc-tag">' + c.tag + '</span>',
        '        <span class="wd-acc-title">' + c.title + '</span>',
        '      </span>',
        '      <span class="wd-acc-chevron" aria-hidden="true"><i class="fa-solid fa-chevron-down"></i></span>',
        '    </button>',
        '  </h3>',
        '  <div class="wd-acc-panel" id="' + panelId + '" role="region" aria-labelledby="' + btnId + '"' + (idx === 0 ? '' : ' hidden') + '>',
        '    <div class="wd-acc-panel-inner">',
        '      <p>' + c.body + '</p>',
        '    </div>',
        '  </div>',
        '</article>'
      ].join('\n');
    }).join('\n');

    return [
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 5 (PHASE 3): TECH STACK (Animated Chips + Tooltips)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="wd-section wd-section-stack" id="wd-tech-stack" aria-labelledby="wdStackHeading">',
      '  <div class="wd-sec-head" data-wd-reveal>',
      '    <span class="wd-sec-eyebrow"><i class="fa-solid fa-microchip" aria-hidden="true"></i> 05 // Engineering Stack</span>',
      '    <h2 class="wd-sec-title" id="wdStackHeading">Tech Stack</h2>',
      '    <p class="wd-sec-sub">Hover or tap any technology chip below to inspect why it was chosen for this architecture.</p>',
      '  </div>',
      '  <div class="wd-stack-row" data-wd-reveal>',
      chipsHtml,
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 6 (PHASE 3): CODE HIGHLIGHT (Fetch + JSON Parse)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="wd-section wd-section-code" id="wd-code-highlight" aria-labelledby="wdCodeHeading">',
      '  <div class="wd-sec-head" data-wd-reveal>',
      '    <span class="wd-sec-eyebrow"><i class="fa-solid fa-code" aria-hidden="true"></i> 06 // Core Implementation</span>',
      '    <h2 class="wd-sec-title" id="wdCodeHeading">Code Highlight</h2>',
      '    <p class="wd-sec-sub">Lightweight async Fetch pipeline pairing OpenWeatherMap responses with daily forecast aggregation and clean fallback recovery.</p>',
      '  </div>',
      '  <div class="wd-code-card" data-wd-reveal>',
      '    <div class="wd-code-bar">',
      '      <div class="wd-code-dots" aria-hidden="true"><span></span><span></span><span></span></div>',
      '      <span class="wd-code-filename">weather-service.js</span>',
      '      <button type="button" class="wd-copy-code-btn" id="wdCopyCodeBtn" aria-label="Copy weather fetch snippet">',
      '        <i class="fa-regular fa-copy" aria-hidden="true"></i>',
      '        <span>Copy Code</span>',
      '      </button>',
      '    </div>',
      '    <pre class="wd-code-pre" id="wdCodePre"><code class="wd-code-block">' + buildSnippetHtml() + '</code></pre>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 7 (PHASE 3): CHALLENGES & LEARNINGS (ARIA Accordion)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="wd-section wd-section-challenges" id="wd-challenges" aria-labelledby="wdChallengesHeading">',
      '  <div class="wd-sec-head" data-wd-reveal>',
      '    <span class="wd-sec-eyebrow"><i class="fa-solid fa-compass-drafting" aria-hidden="true"></i> 07 // Engineering Takeaways</span>',
      '    <h2 class="wd-sec-title" id="wdChallengesHeading">Challenges &amp; Learnings</h2>',
      '    <p class="wd-sec-sub">Key architectural trade-offs solved while building a resilient real-time weather interface.</p>',
      '  </div>',
      '  <div class="wd-acc-list">',
      accordionsHtml,
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 8 (PHASE 3): STATS (Scroll-Triggered Animated Counters)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="wd-section wd-section-stats" id="wd-stats" aria-labelledby="wdStatsHeading">',
      '  <div class="wd-sec-head" data-wd-reveal>',
      '    <span class="wd-sec-eyebrow"><i class="fa-solid fa-chart-line" aria-hidden="true"></i> 08 // Platform Metrics</span>',
      '    <h2 class="wd-sec-title" id="wdStatsHeading">At a Glance</h2>',
      '  </div>',
      '  <div class="wd-stats-grid">',
      '    <article class="wd-stat-card" data-wd-reveal>',
      '      <div class="wd-stat-val" data-wd-counter data-target="5" data-suffix="-day">5-day</div>',
      '      <div class="wd-stat-label">Forecast Window</div>',
      '      <p class="wd-stat-note">Multi-interval trend curves</p>',
      '    </article>',
      '    <article class="wd-stat-card" data-wd-reveal>',
      '      <div class="wd-stat-val" data-wd-counter data-target="100" data-suffix="%">100%</div>',
      '      <div class="wd-stat-label">Responsive UI</div>',
      '      <p class="wd-stat-note">Mobile, tablet &amp; desktop</p>',
      '    </article>',
      '    <article class="wd-stat-card" data-wd-reveal>',
      '      <div class="wd-stat-val" data-wd-counter data-mode="subsecond">&lt;1s</div>',
      '      <div class="wd-stat-label">Response Time</div>',
      '      <p class="wd-stat-note">Parallel async lookup</p>',
      '    </article>',
      '    <article class="wd-stat-card" data-wd-reveal>',
      '      <div class="wd-stat-val" data-wd-counter data-target="200" data-suffix="K+">200K+</div>',
      '      <div class="wd-stat-label">Cities Supported</div>',
      '      <p class="wd-stat-note">Global station coverage</p>',
      '    </article>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 9 (PHASE 3): FOOTER CTA',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="wd-section wd-section-footer-cta" id="wd-footer-cta" aria-labelledby="wdFooterCtaHeading">',
      '  <div class="wd-footer-cta-card" data-wd-reveal>',
      '    <span class="wd-sec-eyebrow"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> End of Case Study</span>',
      '    <h2 class="wd-footer-cta-title" id="wdFooterCtaHeading">Want to see more projects?</h2>',
      '    <p class="wd-footer-cta-sub">Return smoothly to the portfolio grid or jump straight into the next interactive build.</p>',
      '    <div class="wd-footer-cta-actions">',
      '      <button type="button" class="wd-btn wd-btn-secondary" id="wdBackToPortfolioBtn" data-wd-magnetic>',
      '        <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>',
      '        <span>Back to Portfolio</span>',
      '      </button>',
      '      <!-- TODO: Replace placeholder next-project href with your next project detail URL -->',
      '      <a href="' + NEXT_PROJECT_URL + '" class="wd-btn wd-btn-primary" id="wdNextProjectLink" data-wd-magnetic>',
      '        <span>Next Project</span>',
      '        <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>',
      '      </a>',
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  /* ── Counter & Copy Helpers ────────────────────────────────────────── */
  function fallbackCopyText(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  function animateCounterEl(el) {
    if (!el || el.dataset.counted === '1') return;
    el.dataset.counted = '1';

    const mode = el.getAttribute('data-mode');
    if (reducedMotionQuery.matches) {
      if (mode === 'subsecond') {
        el.textContent = '<1s';
      } else {
        el.textContent = el.getAttribute('data-target') + (el.getAttribute('data-suffix') || '');
      }
      return;
    }

    const duration = 900;
    const start = performance.now();

    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);

      if (mode === 'subsecond') {
        if (progress < 1) {
          const msVal = Math.round(920 - eased * 640);
          el.textContent = msVal + 'ms';
          window.requestAnimationFrame(frame);
        } else {
          el.textContent = '<1s';
        }
        return;
      }

      const target = Number(el.getAttribute('data-target') || 0);
      const suffix = el.getAttribute('data-suffix') || '';
      const current = Math.round(target * eased);
      el.textContent = current + suffix;

      if (progress < 1) {
        window.requestAnimationFrame(frame);
      } else {
        el.textContent = target + suffix;
      }
    }

    window.requestAnimationFrame(frame);
  }

  /* ── Mount & Bind Phase 3 Behavior ─────────────────────────────────── */
  function initPhase3Module(mountNode, overlayApi) {
    if (!mountNode) return;
    const targetMount = mountNode.querySelector('#wd-phase3-mount') || mountNode;
    targetMount.innerHTML = buildPhase3Markup();

    const panel = mountNode.closest('#wdPanel');

    // 1. Tech stack mobile tap + desktop tooltip controls
    const stackItems = Array.prototype.slice.call(targetMount.querySelectorAll('.wd-stack-item'));
    function closeAllTooltips(exceptItem) {
      stackItems.forEach(function (item) {
        if (item !== exceptItem) {
          item.classList.remove('is-open');
          const b = item.querySelector('.wd-stack-chip');
          if (b) b.setAttribute('aria-expanded', 'false');
        }
      });
    }

    stackItems.forEach(function (item) {
      const chip = item.querySelector('.wd-stack-chip');
      if (!chip) return;
      chip.addEventListener('click', function (e) {
        e.stopPropagation();
        const willOpen = !item.classList.contains('is-open');
        closeAllTooltips(willOpen ? item : null);
        item.classList.toggle('is-open', willOpen);
        chip.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    });

    if (panel) {
      panel.addEventListener('click', function (e) {
        if (!e.target.closest('.wd-stack-item')) {
          closeAllTooltips(null);
        }
      });
    }

    // 2. Copy code button + "Copied!" feedback
    const copyBtn = targetMount.querySelector('#wdCopyCodeBtn');
    const codePre = targetMount.querySelector('#wdCodePre');
    let copyTimer = null;

    function markCopied() {
      if (!copyBtn) return;
      copyBtn.classList.add('is-copied');
      copyBtn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i><span>Copied!</span>';
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyBtn.classList.remove('is-copied');
        copyBtn.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i><span>Copy Code</span>';
      }, 2100);
    }

    if (copyBtn && codePre) {
      copyBtn.addEventListener('click', function () {
        const codeNode = codePre.querySelector('.wd-code-block') || codePre;
        const rawText = codeNode.textContent.trim();
        if (!rawText) return;

        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard
            .writeText(rawText)
            .then(markCopied)
            .catch(function () {
              if (fallbackCopyText(rawText)) markCopied();
            });
        } else if (fallbackCopyText(rawText)) {
          markCopied();
        }
      });
    }

    // 3. Challenges & Learnings accessible accordion
    const accCards = Array.prototype.slice.call(targetMount.querySelectorAll('.wd-acc-card'));
    accCards.forEach(function (card) {
      const btn = card.querySelector('.wd-acc-trigger');
      const region = card.querySelector('.wd-acc-panel');
      if (!btn || !region) return;

      btn.addEventListener('click', function () {
        const isExpanded = btn.getAttribute('aria-expanded') === 'true';
        const nextState = !isExpanded;
        btn.setAttribute('aria-expanded', nextState ? 'true' : 'false');
        card.classList.toggle('is-open', nextState);
        if (nextState) {
          region.removeAttribute('hidden');
        } else {
          region.setAttribute('hidden', '');
        }
      });
    });

    // 4. Footer CTA "Back to Portfolio" smooth close + magnetic hookup on Phase 3 buttons
    const backBtn = targetMount.querySelector('#wdBackToPortfolioBtn');
    if (backBtn && overlayApi && typeof overlayApi.close === 'function') {
      backBtn.addEventListener('click', function () {
        overlayApi.close();
      });
    }

    targetMount.querySelectorAll('[data-wd-magnetic]').forEach(function (btn) {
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

    // 5. Scroll-triggered reveals & Stats counter animation scoped inside #wdPanel
    const revealEls = Array.prototype.slice.call(targetMount.querySelectorAll('[data-wd-reveal]'));
    const statCounters = Array.prototype.slice.call(targetMount.querySelectorAll('[data-wd-counter]'));

    if (reducedMotionQuery.matches || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
      statCounters.forEach(animateCounterEl);
    } else {
      const p3Observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-revealed');
            const counter = entry.target.querySelector('[data-wd-counter]');
            if (counter) animateCounterEl(counter);
            p3Observer.unobserve(entry.target);
          });
        },
        {
          root: panel || null,
          threshold: 0.14,
          rootMargin: '0px 0px -24px 0px'
        }
      );

      revealEls.forEach(function (el) {
        p3Observer.observe(el);
      });

      if (panel) {
        panel.addEventListener('wd:opened', function () {
          revealEls.forEach(function (el) {
            if (!el.classList.contains('is-revealed')) {
              p3Observer.unobserve(el);
              p3Observer.observe(el);
            }
          });
        });
      }
    }
  }

  if (window.WeatherDetailsOverlay && typeof window.WeatherDetailsOverlay.registerSection === 'function') {
    window.WeatherDetailsOverlay.registerSection(initPhase3Module);
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      if (window.WeatherDetailsOverlay && typeof window.WeatherDetailsOverlay.registerSection === 'function') {
        window.WeatherDetailsOverlay.registerSection(initPhase3Module);
      }
    });
  }
})();
