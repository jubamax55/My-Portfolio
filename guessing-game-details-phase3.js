/**
 * Number Guessing Game — Phase 3 Final Arcade Modules & Polish
 * Mounts cleanly into #ng-phase3-mount below #ng-architecture in exact order:
 *   1. Tech Stack (Power-Up chips with hover/focus + mobile tap tooltips)
 *   2. Code Highlight (PRNG + proximity check logic + Copy! confirmation)
 *   3. Challenges & Learnings (3 Boss-Fight ARIA accordion cards)
 *   4. Stats (Leaderboard-style animated counters on scroll)
 *   5. Footer CTA ("Ready for Player Two?", CRT Close + Next Project TODO)
 */
(function () {
  'use strict';

  // TODO: Replace placeholder URL with your next project details URL (e.g. 'healthcare-system.html')
  const NEXT_PROJECT_URL = 'projects.html';

  const POWERUPS = [
    {
      name: 'HTML5',
      rank: 'PWR // DOM',
      icon: 'fa-brands fa-html5',
      why: 'Accessible dialog landmarks, semantic keypad forms, inline target rings, and dual canvas layers.'
    },
    {
      name: 'CSS3',
      rank: 'SHIELD // CRT',
      icon: 'fa-brands fa-css3-alt',
      why: 'Perspective synthwave grid, CRT boot flicker/collapse keyframes, scanline filter, and neon tokens.'
    },
    {
      name: 'JavaScript',
      rank: 'BOOST // PRNG',
      icon: 'fa-brands fa-js',
      why: 'Uniform 1–100 target generation, real-time waveform math, optional Web Audio synth, and key routing.'
    },
    {
      name: 'Game Logic',
      rank: 'CORE // AI',
      icon: 'fa-solid fa-dice',
      why: 'Bounded Cold / Warm / Super Close proximity bands, 3-life deduction rules, and streak scoring.'
    }
  ];

  const BOSS_FIGHTS = [
    {
      boss: 'BOSS 01 // THRESHOLD TUNING',
      title: 'Designing Fair Cold / Warm / Super Close Proximity Bounds',
      icon: 'fa-solid fa-dragon',
      body: 'Across a 1–100 search space with only 3 hearts, naive linear buckets make wins feel either too random or too trivial. Setting Super Close strictly to 1–3 steps, Warm to 4–10 steps, and Cold above 10 steps—paired cleanly with Higher/Lower hints—turns each guess into meaningful binary narrowing without giving away the answer immediately.'
    },
    {
      boss: 'BOSS 02 // INPUT SANITIZATION',
      title: 'Preventing Repeated, Out-of-Range & Stale Post-Round Inputs',
      icon: 'fa-solid fa-shield-halved',
      body: 'Rapid keypad taps or desktop keyboard bursts could submit empty buffers, exceed 100, or mutate score after Game Over. The controller caps buffers at 1–100, strips leading zeroes, ignores keyboard digits when overlays finish or when dragging other controls, and logs each attempt cleanly in session history.'
    },
    {
      boss: 'BOSS 03 // STATE SYNCHRONIZATION',
      title: 'Syncing Lives, Score Streaks & Audio Safely in Session Memory',
      icon: 'fa-solid fa-crown',
      body: 'Relying solely on localStorage in sandboxed views can throw quota or security exceptions, while leaving infinite canvas loops running wastes frames after close. Keeping session scores and best streaks cleanly in memory, syncing top HUD hearts automatically, defaulting SFX to OFF, and honoring prefers-reduced-motion keeps gameplay fast everywhere.'
    }
  ];

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  const finePointerQuery = window.matchMedia
    ? window.matchMedia('(pointer: fine)')
    : { matches: true };

  function buildCodeSnippetHtml() {
    // Lightweight manual token spans — zero external syntax libraries
    return [
      '<span class="ng-tok-cmt">// Generate 1..100 arcade target &amp; classify guess proximity</span>',
      '<span class="ng-tok-kw">function</span> <span class="ng-tok-fn">spawnTargetSeed</span>(min = <span class="ng-tok-num">1</span>, max = <span class="ng-tok-num">100</span>) {',
      '  <span class="ng-tok-kw">return</span> <span class="ng-tok-id">Math</span>.<span class="ng-tok-fn">floor</span>(<span class="ng-tok-id">Math</span>.<span class="ng-tok-fn">random</span>() * (max - min + <span class="ng-tok-num">1</span>)) + min;',
      '}',
      '',
      '<span class="ng-tok-kw">function</span> <span class="ng-tok-fn">checkProximity</span>(guess, target) {',
      '  <span class="ng-tok-kw">const</span> delta = <span class="ng-tok-id">Math</span>.<span class="ng-tok-fn">abs</span>(guess - target);',
      '  <span class="ng-tok-kw">if</span> (delta === <span class="ng-tok-num">0</span>) <span class="ng-tok-kw">return</span> { tier: <span class="ng-tok-str">\'EXACT\'</span>, bonus: <span class="ng-tok-num">250</span> };',
      '',
      '  <span class="ng-tok-kw">const</span> direction = guess &lt; target ? <span class="ng-tok-str">\'Go Higher\'</span> : <span class="ng-tok-str">\'Go Lower\'</span>;',
      '  <span class="ng-tok-kw">if</span> (delta &lt;= <span class="ng-tok-num">3</span>) <span class="ng-tok-kw">return</span> { tier: <span class="ng-tok-str">\'SUPER CLOSE\'</span>, direction, delta };',
      '  <span class="ng-tok-kw">if</span> (delta &lt;= <span class="ng-tok-num">10</span>) <span class="ng-tok-kw">return</span> { tier: <span class="ng-tok-str">\'WARM\'</span>, direction, delta };',
      '  <span class="ng-tok-kw">return</span> { tier: <span class="ng-tok-str">\'COLD\'</span>, direction, delta };',
      '}'
    ].join('\n');
  }

  function buildPhase3Markup() {
    const chipsHtml = POWERUPS.map(function (item, idx) {
      const tipId = 'ngPowerTip' + idx;
      return [
        '<div class="ng-power-item">',
        '  <button type="button" class="ng-power-chip" aria-expanded="false" aria-describedby="' + tipId + '" style="--p-i:' + idx + '">',
        '    <span class="ng-power-rank">' + item.rank + '</span>',
        '    <span class="ng-power-main"><i class="' + item.icon + '" aria-hidden="true"></i><span>' + item.name + '</span></span>',
        '    <i class="fa-solid fa-circle-info ng-power-info" aria-hidden="true"></i>',
        '  </button>',
        '  <div class="ng-power-tooltip" id="' + tipId + '" role="tooltip">',
        '    <strong>WHY I USED IT</strong>',
        '    <p>' + item.why + '</p>',
        '  </div>',
        '</div>'
      ].join('\n');
    }).join('\n');

    const bossHtml = BOSS_FIGHTS.map(function (b, idx) {
      const btnId = 'ngBossBtn' + idx;
      const panelId = 'ngBossPanel' + idx;
      const isOpen = idx === 0;
      return [
        '<article class="ng-boss-card' + (isOpen ? ' is-open' : '') + '" data-ng-reveal>',
        '  <h3 class="ng-boss-heading">',
        '    <button type="button" class="ng-boss-trigger" id="' + btnId + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '" aria-controls="' + panelId + '">',
        '      <span class="ng-boss-left">',
        '        <span class="ng-boss-badge"><i class="' + b.icon + '" aria-hidden="true"></i> ' + b.boss + '</span>',
        '        <span class="ng-boss-title">' + b.title + '</span>',
        '      </span>',
        '      <span class="ng-boss-chev" aria-hidden="true"><i class="fa-solid fa-chevron-down"></i></span>',
        '    </button>',
        '  </h3>',
        '  <div class="ng-boss-panel" id="' + panelId + '" role="region" aria-labelledby="' + btnId + '"' + (isOpen ? '' : ' hidden') + '>',
        '    <div class="ng-boss-panel-inner">',
        '      <p>' + b.body + '</p>',
        '    </div>',
        '  </div>',
        '</article>'
      ].join('\n');
    }).join('\n');

    return [
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 5 (PHASE 3): TECH STACK (Arcade Power-Up Chips)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="ng-section ng-section-stack" id="ng-tech-stack" aria-labelledby="ngStackHeading">',
      '  <div class="ng-sec-head" data-ng-reveal>',
      '    <span class="ng-sec-eyebrow"><i class="fa-solid fa-bolt" aria-hidden="true"></i> 05 // POWER-UP INVENTORY</span>',
      '    <h2 class="ng-sec-title" id="ngStackHeading">Tech Stack</h2>',
      '    <p class="ng-sec-sub">Hover or tap any power-up module to inspect why it was equipped for this arcade engine.</p>',
      '  </div>',
      '  <div class="ng-power-grid" data-ng-reveal>',
      chipsHtml,
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 6 (PHASE 3): CODE HIGHLIGHT (Core PRNG + Proximity)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="ng-section ng-section-code" id="ng-code-highlight" aria-labelledby="ngCodeHeading">',
      '  <div class="ng-sec-head" data-ng-reveal>',
      '    <span class="ng-sec-eyebrow"><i class="fa-solid fa-terminal" aria-hidden="true"></i> 06 // ENGINE SOURCE</span>',
      '    <h2 class="ng-sec-title" id="ngCodeHeading">Code Highlight</h2>',
      '    <p class="ng-sec-sub">Zero-dependency core heuristic driving pseudo-random seeding and Cold / Warm / Super Close detection.</p>',
      '  </div>',
      '  <div class="ng-code-card" data-ng-reveal>',
      '    <div class="ng-code-bar">',
      '      <div class="ng-code-dots" aria-hidden="true"><span></span><span></span><span></span></div>',
      '      <span class="ng-code-file">arcade-proximity-core.js</span>',
      '      <button type="button" class="ng-copy-btn" id="ngCopyCodeBtn" aria-label="Copy core game logic code">',
      '        <i class="fa-regular fa-copy" aria-hidden="true"></i>',
      '        <span>Copy Code</span>',
      '      </button>',
      '    </div>',
      '    <pre class="ng-code-pre" id="ngCodePre"><code class="ng-code-block">' + buildCodeSnippetHtml() + '</code></pre>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 7 (PHASE 3): CHALLENGES & LEARNINGS (Boss Fights)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="ng-section ng-section-challenges" id="ng-challenges" aria-labelledby="ngChallengesHeading">',
      '  <div class="ng-sec-head" data-ng-reveal>',
      '    <span class="ng-sec-eyebrow"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> 07 // BOSS ENCOUNTERS</span>',
      '    <h2 class="ng-sec-title" id="ngChallengesHeading">Challenges &amp; Learnings</h2>',
      '    <p class="ng-sec-sub">Key game-loop bugs and UX edge cases defeated during arcade engineering.</p>',
      '  </div>',
      '  <div class="ng-boss-list">',
      bossHtml,
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 8 (PHASE 3): STATS (Arcade Scoreboard / Leaderboard)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="ng-section ng-section-stats" id="ng-stats" aria-labelledby="ngStatsHeading">',
      '  <div class="ng-sec-head" data-ng-reveal>',
      '    <span class="ng-sec-eyebrow"><i class="fa-solid fa-ranking-star" aria-hidden="true"></i> 08 // HIGH-SCORE TELEMETRY</span>',
      '    <h2 class="ng-sec-title" id="ngStatsHeading">Arcade Scoreboard</h2>',
      '  </div>',
      '  <div class="ng-board-card" data-ng-reveal>',
      '    <div class="ng-board-head" aria-hidden="true">',
      '      <span>RANK</span>',
      '      <span>SPEC METRIC</span>',
      '      <span>VALUE</span>',
      '    </div>',
      '    <div class="ng-board-grid">',
      '      <article class="ng-board-row" data-ng-reveal>',
      '        <span class="ng-rank-num">01</span>',
      '        <div class="ng-rank-desc"><strong>Player Lives Budget</strong><small>Strict 3-heart survival rules</small></div>',
      '        <div class="ng-rank-val" data-ng-counter data-target="3" data-suffix="">3</div>',
      '      </article>',
      '      <article class="ng-board-row" data-ng-reveal>',
      '        <span class="ng-rank-num">02</span>',
      '        <div class="ng-rank-desc"><strong>Target Number Pool</strong><small>Uniform 1&ndash;100 range span</small></div>',
      '        <div class="ng-rank-val" data-ng-counter data-target="100" data-suffix="">100</div>',
      '      </article>',
      '      <article class="ng-board-row" data-ng-reveal>',
      '        <span class="ng-rank-num">03</span>',
      '        <div class="ng-rank-desc"><strong>Proximity Clues</strong><small>Cold, Warm &amp; Super Close bands</small></div>',
      '        <div class="ng-rank-val" data-ng-counter data-target="3" data-suffix="">3</div>',
      '      </article>',
      '      <article class="ng-board-row" data-ng-reveal>',
      '        <span class="ng-rank-num">04</span>',
      '        <div class="ng-rank-desc"><strong>Responsive Cabinet UI</strong><small>Desktop, tablet &amp; touch keypad</small></div>',
      '        <div class="ng-rank-val" data-ng-counter data-target="100" data-suffix="%">100%</div>',
      '      </article>',
      '    </div>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 9 (PHASE 3): FOOTER CTA ("Ready for Player Two?")',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="ng-section ng-section-footer-cta" id="ng-footer-cta" aria-labelledby="ngFooterCtaHeading">',
      '  <div class="ng-footer-card" data-ng-reveal>',
      '    <span class="ng-sec-eyebrow"><i class="fa-solid fa-gamepad" aria-hidden="true"></i> INSERT COIN // CONTINUE</span>',
      '    <h2 class="ng-footer-title" id="ngFooterCtaHeading">Ready for Player Two?</h2>',
      '    <p class="ng-footer-sub">Power down back into the portfolio grid or advance directly to the next case study.</p>',
      '    <div class="ng-footer-actions">',
      '      <button type="button" class="ng-btn ng-btn-secondary" id="ngBackToPortfolioBtn" data-ng-magnetic>',
      '        <i class="fa-solid fa-power-off" aria-hidden="true"></i>',
      '        <span>Back to Portfolio</span>',
      '      </button>',
      '      <!-- TODO: Replace placeholder href with your next project details page URL -->',
      '      <a href="' + NEXT_PROJECT_URL + '" class="ng-btn ng-btn-primary" id="ngNextProjectLink" data-ng-magnetic>',
      '        <span>Next Project</span>',
      '        <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>',
      '      </a>',
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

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

  function animateScoreboardCounter(el) {
    if (!el || el.dataset.counted === '1') return;
    el.dataset.counted = '1';

    const target = Number(el.getAttribute('data-target') || 0);
    const suffix = el.getAttribute('data-suffix') || '';

    if (reducedMotionQuery.matches) {
      el.textContent = target + suffix;
      return;
    }

    const duration = 850;
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (progress < 1) {
        window.requestAnimationFrame(frame);
      } else {
        el.textContent = target + suffix;
      }
    }
    window.requestAnimationFrame(frame);
  }

  function initPhase3Module(mountNode, overlayApi) {
    if (!mountNode) return;
    const targetMount = mountNode.querySelector('#ng-phase3-mount') || mountNode;
    targetMount.innerHTML = buildPhase3Markup();

    const monitor = mountNode.closest('#ngCrtMonitor');

    // 1. Power-up tooltips (hover on desktop, tap toggle on mobile)
    const powerItems = Array.prototype.slice.call(targetMount.querySelectorAll('.ng-power-item'));
    function closeAllPowerTips(exceptItem) {
      powerItems.forEach(function (item) {
        if (item !== exceptItem) {
          item.classList.remove('is-open');
          const b = item.querySelector('.ng-power-chip');
          if (b) b.setAttribute('aria-expanded', 'false');
        }
      });
    }

    powerItems.forEach(function (item) {
      const chip = item.querySelector('.ng-power-chip');
      if (!chip) return;
      chip.addEventListener('click', function (e) {
        e.stopPropagation();
        const next = !item.classList.contains('is-open');
        closeAllPowerTips(next ? item : null);
        item.classList.toggle('is-open', next);
        chip.setAttribute('aria-expanded', next ? 'true' : 'false');
      });
    });

    if (monitor) {
      monitor.addEventListener('click', function (e) {
        if (!e.target.closest('.ng-power-item')) {
          closeAllPowerTips(null);
        }
      });
    }

    // 2. Copy Code button + "Copied!" feedback
    const copyBtn = targetMount.querySelector('#ngCopyCodeBtn');
    const codePre = targetMount.querySelector('#ngCodePre');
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
        const block = codePre.querySelector('.ng-code-block') || codePre;
        const text = block.textContent.trim();
        if (!text) return;

        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard
            .writeText(text)
            .then(markCopied)
            .catch(function () {
              if (fallbackCopyText(text)) markCopied();
            });
        } else if (fallbackCopyText(text)) {
          markCopied();
        }
      });
    }

    // 3. Boss Fight accessible accordions
    const bossCards = Array.prototype.slice.call(targetMount.querySelectorAll('.ng-boss-card'));
    bossCards.forEach(function (card) {
      const btn = card.querySelector('.ng-boss-trigger');
      const panel = card.querySelector('.ng-boss-panel');
      if (!btn || !panel) return;

      btn.addEventListener('click', function () {
        const nextOpen = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        card.classList.toggle('is-open', nextOpen);
        if (nextOpen) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', '');
        }
      });
    });

    // 4. Footer CTA Back to Portfolio + Magnetic Pull
    const backBtn = targetMount.querySelector('#ngBackToPortfolioBtn');
    if (backBtn && overlayApi && typeof overlayApi.close === 'function') {
      backBtn.addEventListener('click', function () {
        overlayApi.close();
      });
    }

    targetMount.querySelectorAll('[data-ng-magnetic]').forEach(function (btn) {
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

    // 5. Scroll Reveals & Leaderboard Counters scoped to #ngCrtMonitor
    const revealEls = Array.prototype.slice.call(targetMount.querySelectorAll('[data-ng-reveal]'));
    const counters = Array.prototype.slice.call(targetMount.querySelectorAll('[data-ng-counter]'));

    if (reducedMotionQuery.matches || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
      counters.forEach(animateScoreboardCounter);
    } else {
      const p3Observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-revealed');
            const counter = entry.target.querySelector('[data-ng-counter]');
            if (counter) animateScoreboardCounter(counter);
            p3Observer.unobserve(entry.target);
          });
        },
        {
          root: monitor || null,
          threshold: 0.14,
          rootMargin: '0px 0px -24px 0px'
        }
      );

      revealEls.forEach(function (el) {
        p3Observer.observe(el);
      });

      if (monitor) {
        monitor.addEventListener('ng:opened', function () {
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

  if (window.GuessingGameDetailsOverlay && typeof window.GuessingGameDetailsOverlay.registerSection === 'function') {
    window.GuessingGameDetailsOverlay.registerSection(initPhase3Module);
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      if (window.GuessingGameDetailsOverlay && typeof window.GuessingGameDetailsOverlay.registerSection === 'function') {
        window.GuessingGameDetailsOverlay.registerSection(initPhase3Module);
      }
    });
  }
})();
