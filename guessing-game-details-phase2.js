/**
 * Number Guessing Game — Phase 2 Playable Mini-Game & Interactive Modules
 * Mounts into #ng-modules-mount in exact order:
 *   1. Playable Mini-Game (Target Lock Dial, Keypad/Keyboard, Waveform, Hearts, Confetti)
 *   2. The Story (LEVEL 1 / LEVEL 2 / LEVEL 3 timeline)
 *   3. Key Features (7-card Cyberpunk Bento Grid with glow & tilt)
 *   4. How the Algorithm Works (Interactive 1–100 number-line proximity explorer)
 *
 * Leaves #ng-phase3-mount empty below for Phase 3.
 */
(function () {
  'use strict';

  // TODO: Replace MAX_ATTEMPTS or DEFAULT_RANGE if experimenting with harder arcade modes
  const MIN_NUM = 1;
  const MAX_NUM = 100;
  const MAX_LIVES = 3;

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  const finePointerQuery = window.matchMedia
    ? window.matchMedia('(pointer: fine)')
    : { matches: true };

  /* ── Optional Retro Chiptune Synth (Strictly OFF by default) ───────── */
  let audioCtx = null;
  let soundEnabled = false;

  function playTone(freq, durationSec, type, delaySec) {
    if (!soundEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }

    const startAt = audioCtx.currentTime + (delaySec || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, startAt);

    gain.gain.setValueAtTime(0.06, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + durationSec);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startAt);
    osc.stop(startAt + durationSec);
  }

  function playFx(kind) {
    if (!soundEnabled) return;
    if (kind === 'tap') playTone(560, 0.05, 'square', 0);
    if (kind === 'miss') {
      playTone(220, 0.12, 'sawtooth', 0);
      playTone(155, 0.16, 'sawtooth', 0.11);
    }
    if (kind === 'win') {
      playTone(523.25, 0.1, 'triangle', 0);
      playTone(659.25, 0.1, 'triangle', 0.09);
      playTone(783.99, 0.12, 'triangle', 0.18);
      playTone(1046.5, 0.24, 'triangle', 0.28);
    }
    if (kind === 'gameover') {
      playTone(320, 0.15, 'sawtooth', 0);
      playTone(240, 0.16, 'sawtooth', 0.14);
      playTone(130, 0.3, 'sawtooth', 0.29);
    }
  }

  /* ── Shared Proximity Evaluator (Used by Both Mini-Game & Explainer) ─ */
  function evaluateProximity(guess, target) {
    const diff = Math.abs(guess - target);
    const direction = guess < target ? 'HIGHER' : guess > target ? 'LOWER' : 'EXACT';

    if (diff === 0) {
      return {
        diff: 0,
        tier: 'exact',
        label: 'TARGET LOCKED',
        direction: 'EXACT',
        dirHint: 'Bullseye Hit!',
        closeness: 100
      };
    }

    const closeness = Math.max(4, Math.round(100 - diff));
    if (diff <= 3) {
      return {
        diff: diff,
        tier: 'hot',
        label: 'SUPER CLOSE',
        direction: direction,
        dirHint: direction === 'HIGHER' ? 'Go Higher ▲' : 'Go Lower ▼',
        closeness: closeness
      };
    }
    if (diff <= 10) {
      return {
        diff: diff,
        tier: 'warm',
        label: 'WARM',
        direction: direction,
        dirHint: direction === 'HIGHER' ? 'Go Higher ▲' : 'Go Lower ▼',
        closeness: closeness
      };
    }
    return {
      diff: diff,
      tier: 'cold',
      label: 'COLD',
      direction: direction,
      dirHint: direction === 'HIGHER' ? 'Go Higher ▲' : 'Go Lower ▼',
      closeness: closeness
    };
  }

  function generateSeedData() {
    const target = MIN_NUM + Math.floor(Math.random() * (MAX_NUM - MIN_NUM + 1));
    const seedHex = '0x' + Math.floor(4096 + Math.random() * 61439).toString(16).toUpperCase();
    return { target: target, seedHex: seedHex };
  }

  /* ── Build Phase 2 Markup ──────────────────────────────────────────── */
  function buildPhase2Markup() {
    return [
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 1: PLAYABLE MINI-GAME (Target Lock Console)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="ng-section ng-section-game" id="ng-live-demo" aria-labelledby="ngDemoHeading">',
      '  <div class="ng-sec-head" data-ng-reveal>',
      '    <span class="ng-sec-eyebrow"><i class="fa-solid fa-gamepad" aria-hidden="true"></i> 01 // PLAYABLE CABINET</span>',
      '    <div class="ng-sec-head-row">',
      '      <div>',
      '        <h2 class="ng-sec-title" id="ngDemoHeading">Target Lock Mini-Game</h2>',
      '        <p class="ng-sec-sub">Crack the hidden 1&ndash;100 integer within 3 hearts using live proximity waves and Higher/Lower clues. Use the keypad or type on your keyboard.</p>',
      '      </div>',
      '      <div class="ng-audio-ctrl">',
      '        <button type="button" class="ng-mute-btn" id="ngSoundToggleBtn" aria-pressed="false">',
      '          <i class="fa-solid fa-volume-xmark" id="ngSoundIcon" aria-hidden="true"></i>',
      '          <span id="ngSoundLabel">SFX: OFF</span>',
      '        </button>',
      '      </div>',
      '    </div>',
      '  </div>',
      '',
      '  <div class="ng-arcade-cabinet" id="ngArcadeCabinet" data-ng-reveal>',
      '    <!-- Neon Fireworks / Celebration Confetti Canvas -->',
      '    <canvas class="ng-confetti-canvas" id="ngConfettiCanvas" aria-hidden="true"></canvas>',
      '',
      '    <!-- Win / Game Over Overlay Inside Cabinet -->',
      '    <div class="ng-end-curtain" id="ngEndCurtain" role="dialog" aria-modal="false" aria-labelledby="ngEndTitle" hidden>',
      '      <div class="ng-end-card" id="ngEndCard">',
      '        <div class="ng-end-icon" id="ngEndIcon"><i class="fa-solid fa-trophy" aria-hidden="true"></i></div>',
      '        <h3 class="ng-end-title" id="ngEndTitle">TARGET CRACKED!</h3>',
      '        <p class="ng-end-sub" id="ngEndSub">Locked onto 42 with 2 lives left.</p>',
      '        <button type="button" class="ng-btn ng-btn-primary ng-play-again-btn" id="ngPlayAgainBtn">',
      '          <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>',
      '          <span>Play Again</span>',
      '        </button>',
      '      </div>',
      '    </div>',
      '',
      '    <!-- Top Console Status Strip -->',
      '    <div class="ng-console-bar">',
      '      <div class="ng-console-stat">',
      '        <span class="ng-cs-lbl">LIVES</span>',
      '        <div class="ng-game-hearts" id="ngGameHearts" aria-label="3 lives remaining"></div>',
      '      </div>',
      '      <div class="ng-console-stat">',
      '        <span class="ng-cs-lbl">SESSION SCORE</span>',
      '        <strong class="ng-cs-val ng-cs-cyan" id="ngGameScore">0</strong>',
      '      </div>',
      '      <div class="ng-console-stat">',
      '        <span class="ng-cs-lbl">STREAK / BEST</span>',
      '        <strong class="ng-cs-val ng-cs-amber" id="ngGameStreak">x0 / x0</strong>',
      '      </div>',
      '      <div class="ng-console-stat">',
      '        <span class="ng-cs-lbl">PRNG SEED</span>',
      '        <strong class="ng-cs-val ng-cs-mag" id="ngSeedTag">0x4F2A</strong>',
      '      </div>',
      '    </div>',
      '',
      '    <div class="ng-console-grid">',
      '      <!-- Left: Target Lock Dial + Clue + Waveform -->',
      '      <div class="ng-console-display">',
      '        <div class="ng-dial-box" id="ngDialBox" data-tier="idle">',
      '          <div class="ng-dial-ring ng-dial-ring--outer"></div>',
      '          <div class="ng-dial-ring ng-dial-ring--mid"></div>',
      '          <div class="ng-dial-ring ng-dial-ring--inner"></div>',
      '          <span class="ng-dial-tag">ENTER 1&ndash;100</span>',
      '          <div class="ng-dial-input-val" id="ngDialGuess">--</div>',
      '          <span class="ng-dial-hint" id="ngDialStatusTag">READY TO LOCK</span>',
      '        </div>',
      '',
      '        <!-- Accessible Clue Readout Banner -->',
      '        <div class="ng-clue-banner" id="ngClueBanner" data-tier="idle" role="status" aria-live="polite">',
      '          <span class="ng-clue-badge" id="ngClueBadge">STANDBY</span>',
      '          <span class="ng-clue-msg" id="ngClueMsg">Punch in a number (1&ndash;100) using the keypad or keyboard.</span>',
      '        </div>',
      '',
      '        <!-- Reactive Proximity Waveform Canvas & Bar -->',
      '        <div class="ng-wave-box">',
      '          <div class="ng-wave-head">',
      '            <span>PROXIMITY WAVEFORM</span>',
      '            <span id="ngClosenessPct">SIGNAL: 0%</span>',
      '          </div>',
      '          <canvas class="ng-wave-canvas" id="ngWaveCanvas" width="460" height="78" aria-label="Proximity amplitude waveform"></canvas>',
      '          <div class="ng-wave-meter"><span class="ng-wave-meter-fill" id="ngWaveMeterFill"></span></div>',
      '        </div>',
      '',
      '        <!-- Recent Attempt Log -->',
      '        <div class="ng-attempt-log" id="ngAttemptLog" aria-label="Previous guesses this round">',
      '          <span class="ng-attempt-empty">No guesses logged yet this round.</span>',
      '        </div>',
      '      </div>',
      '',
      '      <!-- Right: Numeric Keypad + Accessible Fallback Input -->',
      '      <div class="ng-keypad-panel">',
      '        <div class="ng-keypad-screen-bar">',
      '          <label for="ngKeyboardInput" class="ng-kb-label">DIRECT INPUT / KEYBOARD (1&ndash;100)</label>',
      '          <div class="ng-kb-row">',
      '            <input type="number" id="ngKeyboardInput" class="ng-kb-input" min="1" max="100" placeholder="01-100" inputmode="numeric" aria-label="Guess number between 1 and 100">',
      '            <button type="button" class="ng-kb-reset" id="ngNewSeedBtn" title="Generate new target seed">',
      '              <i class="fa-solid fa-shuffle" aria-hidden="true"></i>',
      '            </button>',
      '          </div>',
      '        </div>',
      '',
      '        <div class="ng-keypad-grid" id="ngKeypadGrid" role="group" aria-label="Arcade numeric keypad">',
      '          <button type="button" class="ng-key-btn" data-key="1">1</button>',
      '          <button type="button" class="ng-key-btn" data-key="2">2</button>',
      '          <button type="button" class="ng-key-btn" data-key="3">3</button>',
      '          <button type="button" class="ng-key-btn" data-key="4">4</button>',
      '          <button type="button" class="ng-key-btn" data-key="5">5</button>',
      '          <button type="button" class="ng-key-btn" data-key="6">6</button>',
      '          <button type="button" class="ng-key-btn" data-key="7">7</button>',
      '          <button type="button" class="ng-key-btn" data-key="8">8</button>',
      '          <button type="button" class="ng-key-btn" data-key="9">9</button>',
      '          <button type="button" class="ng-key-btn ng-key-clr" data-action="clear" aria-label="Clear guess"><i class="fa-solid fa-delete-left" aria-hidden="true"></i> CLR</button>',
      '          <button type="button" class="ng-key-btn" data-key="0">0</button>',
      '          <button type="button" class="ng-key-btn ng-key-submit" data-action="submit"><i class="fa-solid fa-crosshairs" aria-hidden="true"></i> LOCK IN</button>',
      '        </div>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 2: THE STORY (LEVEL 1 -> LEVEL 2 -> LEVEL 3 Timeline)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="ng-section ng-section-story" id="ng-story" aria-labelledby="ngStoryHeading">',
      '  <div class="ng-sec-head" data-ng-reveal>',
      '    <span class="ng-sec-eyebrow"><i class="fa-solid fa-flag-checkered" aria-hidden="true"></i> 02 // CAMPAIGN LOG</span>',
      '    <h2 class="ng-sec-title" id="ngStoryHeading">The Story</h2>',
      '    <p class="ng-sec-sub">Three engineering stages turning a plain range prompt into a crisp arcade deduction loop.</p>',
      '  </div>',
      '',
      '  <div class="ng-level-timeline" id="ngLevelTimeline">',
      '    <div class="ng-level-rail" aria-hidden="true"><span class="ng-level-rail-fill"></span></div>',
      '',
      '    <article class="ng-level-item" data-ng-reveal>',
      '      <div class="ng-level-badge">LVL 1</div>',
      '      <div class="ng-level-card">',
      '        <span class="ng-level-tag">STAGE 01 &bull; PROBLEM</span>',
      '        <h3>Flat &ldquo;Too High / Too Low&rdquo; Fatigue</h3>',
      '        <p>Standard number-guessing exercises give unbounded guesses and dry text hints, leaving players randomly bisecting 1&ndash;100 without sensory feedback, proximity urgency, or consequence per missed turn.</p>',
      '      </div>',
      '    </article>',
      '',
      '    <article class="ng-level-item" data-ng-reveal>',
      '      <div class="ng-level-badge">LVL 2</div>',
      '      <div class="ng-level-card">',
      '        <span class="ng-level-tag">STAGE 02 &bull; SOLUTION</span>',
      '        <h3>Delta Proximity Bands &amp; Strict 3-Heart Stakes</h3>',
      '        <p>Engineered a pure-JS absolute-delta heuristic classifying guesses into Cold (&gt;10), Warm (4&ndash;10), and Super Close (1&ndash;3) tiers, synced with a reactive oscilloscope waveform, 3-life failure rules, and combo streak scoring.</p>',
      '      </div>',
      '    </article>',
      '',
      '    <article class="ng-level-item" data-ng-reveal>',
      '      <div class="ng-level-badge">LVL 3</div>',
      '      <div class="ng-level-card">',
      '        <span class="ng-level-tag">STAGE 03 &bull; RESULT</span>',
      '        <h3>Tactile Zero-Latency Cyberpunk Replay Loop</h3>',
      '        <p>Delivered instant arcade responsiveness with unified keypad and keyboard routing, accessible ARIA clue announcements, neon firework particle wins, and crisp CRT transitions without external libraries.</p>',
      '      </div>',
      '    </article>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 3: KEY FEATURES (Cyberpunk Bento Grid)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="ng-section ng-section-features" id="ng-features" aria-labelledby="ngFeaturesHeading">',
      '  <div class="ng-sec-head" data-ng-reveal>',
      '    <span class="ng-sec-eyebrow"><i class="fa-solid fa-layer-group" aria-hidden="true"></i> 03 // CABINET MODULES</span>',
      '    <h2 class="ng-sec-title" id="ngFeaturesHeading">Key Features</h2>',
      '    <p class="ng-sec-sub">Core gameplay systems crafted for tight feedback loops across touch and desktop setups.</p>',
      '  </div>',
      '',
      '  <div class="ng-bento-grid">',
      '    <article class="ng-bento-card ng-bento-wide" data-ng-reveal data-ng-tilt>',
      '      <div class="ng-bento-icon"><i class="fa-solid fa-dice" aria-hidden="true"></i></div>',
      '      <h3>Pseudo-Random Seed Generation</h3>',
      '      <p>Spawns uniformly distributed targets between 1 and 100 paired with session seed tags so every round feels unpredictable and replayable.</p>',
      '      <span class="ng-bento-tag">UNIFORM 1&ndash;100 SEED</span>',
      '    </article>',
      '',
      '    <article class="ng-bento-card ng-bento-wide" data-ng-reveal data-ng-tilt>',
      '      <div class="ng-bento-icon"><i class="fa-solid fa-wave-square" aria-hidden="true"></i></div>',
      '      <h3>Cold / Warm / Super Close Proximity</h3>',
      '      <p>Calculates absolute distance from target to ignite cyan, amber, or pulsing magenta warnings alongside reactive waveform spikes.</p>',
      '      <span class="ng-bento-tag">DELTA PROXIMITY AI</span>',
      '    </article>',
      '',
      '    <article class="ng-bento-card" data-ng-reveal data-ng-tilt>',
      '      <div class="ng-bento-icon"><i class="fa-solid fa-heart-crack" aria-hidden="true"></i></div>',
      '      <h3>3-Heart Life Counter</h3>',
      '      <p>Glowing life icons crack cleanly on misses and enforce decisive guessing before triggering Game Over.</p>',
      '      <span class="ng-bento-tag">HIGH STAKES</span>',
      '    </article>',
      '',
      '    <article class="ng-bento-card" data-ng-reveal data-ng-tilt>',
      '      <div class="ng-bento-icon"><i class="fa-solid fa-fire" aria-hidden="true"></i></div>',
      '      <h3>Score &amp; Streak Tracking</h3>',
      '      <p>Rewards remaining lives and consecutive victories with escalating multipliers stored safely in session memory.</p>',
      '      <span class="ng-bento-tag">COMBO MULTIPLIER</span>',
      '    </article>',
      '',
      '    <article class="ng-bento-card" data-ng-reveal data-ng-tilt>',
      '      <div class="ng-bento-icon"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i></div>',
      '      <h3>Win Celebrations</h3>',
      '      <p>Precision canvas fireworks burst across the deck when landing on zero delta, paired with optional retro SFX.</p>',
      '      <span class="ng-bento-tag">CANVAS FX</span>',
      '    </article>',
      '',
      '    <article class="ng-bento-card" data-ng-reveal data-ng-tilt>',
      '      <div class="ng-bento-icon"><i class="fa-solid fa-keyboard" aria-hidden="true"></i></div>',
      '      <h3>Keyboard &amp; Keypad Input</h3>',
      '      <p>Supports both on-screen arcade key taps and physical keyboard digits, Backspace, and Enter submission.</p>',
      '      <span class="ng-bento-tag">DUAL INPUT BUS</span>',
      '    </article>',
      '',
      '    <article class="ng-bento-card ng-bento-full" data-ng-reveal data-ng-tilt>',
      '      <div class="ng-bento-icon"><i class="fa-solid fa-mobile-screen-button" aria-hidden="true"></i></div>',
      '      <div class="ng-bento-full-copy">',
      '        <h3>Responsive CRT Arcade Interface</h3>',
      '        <p>Fluid neon layout adapts seamlessly between full desktop cabinet panels, tablets, and ergonomic single-hand phone keypads with reduced-motion support.</p>',
      '      </div>',
      '      <span class="ng-bento-tag">ADAPTIVE LAYOUT</span>',
      '    </article>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 4: HOW THE ALGORITHM WORKS (1–100 Interactive Slider)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="ng-section ng-section-algo" id="ng-architecture" aria-labelledby="ngAlgoHeading">',
      '  <div class="ng-sec-head" data-ng-reveal>',
      '    <span class="ng-sec-eyebrow"><i class="fa-solid fa-sliders" aria-hidden="true"></i> 04 // PROXIMITY VISUALIZER</span>',
      '    <h2 class="ng-sec-title" id="ngAlgoHeading">How the Algorithm Works</h2>',
      '    <p class="ng-sec-sub">Drag the 1&ndash;100 guess slider below to inspect live delta distance and see Cold, Warm, and Super Close zones trigger in real time.</p>',
      '  </div>',
      '',
      '  <div class="ng-algo-board" data-ng-reveal>',
      '    <div class="ng-algo-toolbar">',
      '      <div class="ng-algo-pills">',
      '        <span class="ng-algo-stat">GUESS: <strong id="ngAlgoGuessVal">50</strong></span>',
      '        <span class="ng-algo-stat">TARGET: <strong id="ngAlgoTargetVal">??</strong></span>',
      '        <span class="ng-algo-stat">DISTANCE: <strong id="ngAlgoDistVal">--</strong></span>',
      '      </div>',
      '      <div class="ng-algo-actions">',
      '        <button type="button" class="ng-algo-btn" id="ngAlgoPeekBtn" aria-pressed="false">',
      '          <i class="fa-solid fa-eye" aria-hidden="true"></i> <span>Peek Target</span>',
      '        </button>',
      '        <button type="button" class="ng-algo-btn" id="ngAlgoShuffleBtn">',
      '          <i class="fa-solid fa-shuffle" aria-hidden="true"></i> <span>New Hidden Target</span>',
      '        </button>',
      '      </div>',
      '    </div>',
      '',
      '    <!-- Interactive Number Line 1..100 -->',
      '    <div class="ng-numline-wrap">',
      '      <div class="ng-numline-track" aria-hidden="true">',
      '        <div class="ng-numline-span" id="ngNumlineSpan"></div>',
      '        <div class="ng-numline-marker is-target" id="ngNumlineTargetMarker" title="Hidden Target"><span>?</span></div>',
      '        <div class="ng-numline-marker is-guess" id="ngNumlineGuessMarker"><span>50</span></div>',
      '      </div>',
      '      <label class="ng-sr-only" for="ngAlgoSlider">Drag guess along 1 to 100 number line</label>',
      '      <input type="range" id="ngAlgoSlider" class="ng-algo-slider" min="1" max="100" value="50">',
      '      <div class="ng-numline-ticks" aria-hidden="true"><span>1</span><span>25</span><span>50</span><span>75</span><span>100</span></div>',
      '    </div>',
      '',
      '    <!-- Threshold Tier Cards -->',
      '    <div class="ng-tier-grid" id="ngTierGrid">',
      '      <div class="ng-tier-card" data-zone="hot">',
      '        <span class="ng-tier-name">SUPER CLOSE</span>',
      '        <strong>1 &ndash; 3 away</strong>',
      '        <small>|guess &minus; target| &le; 3</small>',
      '      </div>',
      '      <div class="ng-tier-card" data-zone="warm">',
      '        <span class="ng-tier-name">WARM</span>',
      '        <strong>4 &ndash; 10 away</strong>',
      '        <small>4 &le; |guess &minus; target| &le; 10</small>',
      '      </div>',
      '      <div class="ng-tier-card" data-zone="cold">',
      '        <span class="ng-tier-name">COLD</span>',
      '        <strong>&gt; 10 away</strong>',
      '        <small>|guess &minus; target| &gt; 10</small>',
      '      </div>',
      '    </div>',
      '',
      '    <div class="ng-algo-formula" id="ngAlgoFormula" role="status" aria-live="polite"></div>',
      '  </div>',
      '</section>',
      '',
      '<!-- Phase 3 Extension Slot -->',
      '<div id="ng-phase3-mount" class="ng-phase3-mount" aria-label="Upcoming Phase 3 sections"></div>'
    ].join('\n');
  }

  /* ── Mount & Interactive Controllers ───────────────────────────────── */
  function initPhase2Module(mountNode, overlayApi) {
    if (!mountNode) return;
    mountNode.innerHTML = buildPhase2Markup();

    const monitor = mountNode.closest('#ngCrtMonitor');

    /* ─────────────────────────────────────────────────────────────────
       A. PLAYABLE MINI-GAME ENGINE (In-Memory State)
       ───────────────────────────────────────────────────────────────── */
    const state = {
      target: 42,
      seedHex: '0x4F2A',
      lives: MAX_LIVES,
      score: 0,
      streak: 0,
      bestStreak: 0,
      buffer: '',
      status: 'playing', // 'playing' | 'won' | 'lost'
      tier: 'idle',
      closeness: 0,
      guesses: []
    };

    const heartsEl = mountNode.querySelector('#ngGameHearts');
    const gameScoreEl = mountNode.querySelector('#ngGameScore');
    const gameStreakEl = mountNode.querySelector('#ngGameStreak');
    const seedTagEl = mountNode.querySelector('#ngSeedTag');
    const dialBoxEl = mountNode.querySelector('#ngDialBox');
    const dialGuessEl = mountNode.querySelector('#ngDialGuess');
    const dialStatusEl = mountNode.querySelector('#ngDialStatusTag');
    const clueBannerEl = mountNode.querySelector('#ngClueBanner');
    const clueBadgeEl = mountNode.querySelector('#ngClueBadge');
    const clueMsgEl = mountNode.querySelector('#ngClueMsg');
    const attemptLogEl = mountNode.querySelector('#ngAttemptLog');
    const kbInputEl = mountNode.querySelector('#ngKeyboardInput');
    const closenessPctEl = mountNode.querySelector('#ngClosenessPct');
    const waveMeterFillEl = mountNode.querySelector('#ngWaveMeterFill');
    const endCurtainEl = mountNode.querySelector('#ngEndCurtain');
    const endCardEl = mountNode.querySelector('#ngEndCard');
    const endIconEl = mountNode.querySelector('#ngEndIcon');
    const endTitleEl = mountNode.querySelector('#ngEndTitle');
    const endSubEl = mountNode.querySelector('#ngEndSub');
    const playAgainBtn = mountNode.querySelector('#ngPlayAgainBtn');

    /* Waveform & Confetti Canvases */
    const waveCanvas = mountNode.querySelector('#ngWaveCanvas');
    const waveCtx = waveCanvas ? waveCanvas.getContext('2d') : null;
    const confettiCanvas = mountNode.querySelector('#ngConfettiCanvas');
    const confCtx = confettiCanvas ? confettiCanvas.getContext('2d') : null;
    const confettiBits = [];
    let wavePhase = 0;
    let waveRaf = null;
    let confRaf = null;

    function drawWaveform() {
      if (!waveCtx || !waveCanvas) return;
      const w = waveCanvas.width;
      const h = waveCanvas.height;
      waveCtx.clearRect(0, 0, w, h);

      const tierColors = {
        idle: '#38bdf8',
        cold: '#22d3ee',
        warm: '#fbbf24',
        hot: '#e879f9',
        exact: '#34d399'
      };
      const color = tierColors[state.tier] || '#22d3ee';
      const ampBase =
        state.tier === 'exact'
          ? 26
          : state.tier === 'hot'
          ? 24
          : state.tier === 'warm'
          ? 16
          : state.tier === 'cold'
          ? 8
          : 5;
      const freq =
        state.tier === 'exact'
          ? 0.055
          : state.tier === 'hot'
          ? 0.045
          : state.tier === 'warm'
          ? 0.028
          : 0.018;

      waveCtx.lineWidth = 2.4;
      waveCtx.strokeStyle = color;
      waveCtx.shadowColor = color;
      waveCtx.shadowBlur = 10;
      waveCtx.beginPath();

      for (let x = 0; x <= w; x += 4) {
        const env = Math.sin((x / w) * Math.PI);
        const y =
          h / 2 +
          Math.sin(x * freq + wavePhase) * ampBase * env +
          Math.cos(x * freq * 1.9 - wavePhase * 1.4) * (ampBase * 0.25) * env;
        if (x === 0) waveCtx.moveTo(x, y);
        else waveCtx.lineTo(x, y);
      }
      waveCtx.stroke();
      waveCtx.shadowBlur = 0;

      if (!reducedMotionQuery.matches) {
        const overlayOpen = monitor && monitor.parentElement && monitor.parentElement.classList.contains('is-open');
        if (overlayOpen) {
          wavePhase += state.tier === 'hot' || state.tier === 'exact' ? 0.14 : 0.055;
          waveRaf = window.requestAnimationFrame(drawWaveform);
        } else {
          waveRaf = null;
        }
      }
    }

    function launchConfettiBurst() {
      if (!confCtx || !confettiCanvas || reducedMotionQuery.matches) return;
      const rect = confettiCanvas.parentElement.getBoundingClientRect();
      confettiCanvas.width = Math.max(300, Math.round(rect.width));
      confettiCanvas.height = Math.max(260, Math.round(rect.height));

      confettiBits.length = 0;
      const palette = ['#22d3ee', '#e879f9', '#fbbf24', '#34d399', '#ffffff'];
      const originX = confettiCanvas.width / 2;
      const originY = confettiCanvas.height * 0.42;

      for (let i = 0; i < 84; i++) {
        const angle = (Math.PI * 2 * i) / 84 + (Math.random() - 0.5) * 0.3;
        const speed = 2.5 + Math.random() * 6.8;
        confettiBits.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.2,
          size: 4 + Math.random() * 4,
          color: palette[i % palette.length],
          alpha: 1,
          rot: Math.random() * Math.PI
        });
      }

      if (confRaf) window.cancelAnimationFrame(confRaf);
      function tickConfetti() {
        confCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        let alive = 0;
        for (let i = 0; i < confettiBits.length; i++) {
          const b = confettiBits[i];
          if (b.alpha <= 0.02) continue;
          alive++;
          b.x += b.vx;
          b.y += b.vy;
          b.vy += 0.14;
          b.rot += 0.12;
          b.alpha -= 0.013;

          confCtx.save();
          confCtx.globalAlpha = Math.max(0, b.alpha);
          confCtx.fillStyle = b.color;
          confCtx.translate(b.x, b.y);
          confCtx.rotate(b.rot);
          confCtx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size * 0.65);
          confCtx.restore();
        }
        if (alive > 0) {
          confRaf = window.requestAnimationFrame(tickConfetti);
        } else {
          confCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
          confRaf = null;
        }
      }
      confRaf = window.requestAnimationFrame(tickConfetti);
    }

    function renderGameUI() {
      // Render breaking/active hearts cleanly
      if (heartsEl) {
        let html = '';
        for (let i = 0; i < MAX_LIVES; i++) {
          const alive = i < state.lives;
          html += alive
            ? '<i class="fa-solid fa-heart ng-g-heart is-alive" aria-hidden="true"></i>'
            : '<i class="fa-solid fa-heart-crack ng-g-heart is-broken" aria-hidden="true"></i>';
        }
        heartsEl.innerHTML = html;
        heartsEl.setAttribute('aria-label', state.lives + ' out of ' + MAX_LIVES + ' lives remaining');
      }

      if (gameScoreEl) gameScoreEl.textContent = state.score.toLocaleString('en-US');
      if (gameStreakEl) gameStreakEl.textContent = 'x' + state.streak + ' / x' + state.bestStreak;
      if (seedTagEl) seedTagEl.textContent = state.seedHex;
      if (dialGuessEl) dialGuessEl.textContent = state.buffer ? state.buffer : '--';
      if (kbInputEl && document.activeElement !== kbInputEl) {
        kbInputEl.value = state.buffer;
      }

      if (dialBoxEl) dialBoxEl.setAttribute('data-tier', state.tier);
      if (clueBannerEl) clueBannerEl.setAttribute('data-tier', state.tier);

      if (closenessPctEl) closenessPctEl.textContent = 'SIGNAL: ' + state.closeness + '%';
      if (waveMeterFillEl) {
        waveMeterFillEl.style.width = state.closeness + '%';
        waveMeterFillEl.setAttribute('data-tier', state.tier);
      }

      if (attemptLogEl) {
        if (!state.guesses.length) {
          attemptLogEl.innerHTML = '<span class="ng-attempt-empty">No guesses logged yet this round.</span>';
        } else {
          attemptLogEl.innerHTML = state.guesses
            .map(function (g) {
              return (
                '<span class="ng-attempt-pill is-' + g.tier + '">' +
                g.value + ' &bull; ' + g.dirArrow + ' ' + g.label +
                '</span>'
              );
            })
            .join('');
        }
      }

      if (overlayApi && typeof overlayApi.syncHud === 'function') {
        overlayApi.syncHud({
          lives: state.lives,
          maxLives: MAX_LIVES,
          score: state.score,
          streak: state.streak
        });
      }
    }

    function startNewRound(preserveScore) {
      const generated = generateSeedData();
      state.target = generated.target;
      state.seedHex = generated.seedHex;
      state.lives = MAX_LIVES;
      state.buffer = '';
      state.status = 'playing';
      state.tier = 'idle';
      state.closeness = 0;
      state.guesses = [];
      if (!preserveScore) {
        state.score = 0;
        state.streak = 0;
      }

      if (endCurtainEl) endCurtainEl.setAttribute('hidden', '');
      if (clueBadgeEl) clueBadgeEl.textContent = 'STANDBY';
      if (clueMsgEl) clueMsgEl.textContent = 'Target locked in range 1–100. Take your first shot!';
      if (dialStatusEl) dialStatusEl.textContent = 'READY TO LOCK';
      renderGameUI();
    }

    function showEndCurtain(isWin, earned) {
      if (!endCurtainEl || !endCardEl) return;
      endCardEl.classList.toggle('is-win', isWin);
      endCardEl.classList.toggle('is-loss', !isWin);

      if (endIconEl) {
        endIconEl.innerHTML = isWin
          ? '<i class="fa-solid fa-trophy" aria-hidden="true"></i>'
          : '<i class="fa-solid fa-skull" aria-hidden="true"></i>';
      }
      if (endTitleEl) {
        endTitleEl.textContent = isWin ? 'TARGET LOCKED!' : 'GAME OVER';
      }
      if (endSubEl) {
        endSubEl.textContent = isWin
          ? 'Exact hit on ' + state.target + '! Earned +' + earned + ' pts (Streak x' + state.streak + ').'
          : 'Signal lost! Hidden target was ' + state.target + '. Hit Play Again for a fresh seed.';
      }
      endCurtainEl.removeAttribute('hidden');
      if (playAgainBtn) {
        setTimeout(function () { playAgainBtn.focus(); }, 60);
      }
    }

    function submitGuess() {
      if (state.status !== 'playing') return;
      const val = parseInt(state.buffer || (kbInputEl ? kbInputEl.value : ''), 10);

      if (isNaN(val) || val < MIN_NUM || val > MAX_NUM) {
        if (clueBadgeEl) clueBadgeEl.textContent = 'INVALID';
        if (clueMsgEl) clueMsgEl.textContent = 'Enter a whole number between 1 and 100.';
        playFx('miss');
        return;
      }

      const res = evaluateProximity(val, state.target);
      state.tier = res.tier;
      state.closeness = res.closeness;
      state.buffer = '';

      if (res.diff === 0) {
        state.status = 'won';
        state.streak += 1;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        const earned = 100 + state.lives * 50 + (state.streak - 1) * 40;
        state.score += earned;

        state.guesses.unshift({
          value: val,
          tier: 'exact',
          label: 'HIT',
          dirArrow: '★'
        });

        if (clueBadgeEl) clueBadgeEl.textContent = 'LOCKED';
        if (clueMsgEl) clueMsgEl.textContent = 'Exact hit on ' + state.target + '! +' + earned + ' points awarded.';
        if (dialStatusEl) dialStatusEl.textContent = 'ACCESS GRANTED';
        if (dialGuessEl) dialGuessEl.textContent = String(val);

        playFx('win');
        renderGameUI();
        launchConfettiBurst();
        showEndCurtain(true, earned);
        return;
      }

      // Miss -> lose 1 life
      state.lives = Math.max(0, state.lives - 1);
      state.guesses.unshift({
        value: val,
        tier: res.tier,
        label: res.label,
        dirArrow: res.direction === 'HIGHER' ? '▲' : '▼'
      });

      if (state.lives === 0) {
        state.status = 'lost';
        state.streak = 0;
        if (clueBadgeEl) clueBadgeEl.textContent = 'SIGNAL LOST';
        if (clueMsgEl) clueMsgEl.textContent = 'Out of hearts! Hidden target was ' + state.target + '.';
        if (dialStatusEl) dialStatusEl.textContent = 'SYSTEM LOCKOUT';
        playFx('gameover');
        renderGameUI();
        showEndCurtain(false, 0);
        return;
      }

      if (clueBadgeEl) clueBadgeEl.textContent = res.label;
      if (clueMsgEl) {
        clueMsgEl.textContent =
          val + ' is ' + res.label + ' — ' + res.dirHint + ' (' + state.lives + ' heart' + (state.lives > 1 ? 's' : '') + ' left)';
      }
      if (dialStatusEl) dialStatusEl.textContent = res.dirHint.toUpperCase();

      playFx('miss');
      renderGameUI();
      if (dialGuessEl) dialGuessEl.textContent = String(val);
    }

    function appendDigit(digitStr) {
      if (state.status !== 'playing') return;
      if (state.buffer.length >= 3) return;
      const candidate = (state.buffer + digitStr).replace(/^0+(\d)/, '$1');
      if (Number(candidate) > MAX_NUM) {
        state.buffer = String(MAX_NUM);
      } else {
        state.buffer = candidate;
      }
      playFx('tap');
      renderGameUI();
    }

    function backspaceOrClear(clearAll) {
      if (state.status !== 'playing') return;
      state.buffer = clearAll ? '' : state.buffer.slice(0, -1);
      playFx('tap');
      renderGameUI();
    }

    const keypadGrid = mountNode.querySelector('#ngKeypadGrid');
    if (keypadGrid) {
      keypadGrid.addEventListener('click', function (e) {
        const btn = e.target.closest('button');
        if (!btn) return;
        const digit = btn.getAttribute('data-key');
        const action = btn.getAttribute('data-action');
        if (digit !== null) appendDigit(digit);
        if (action === 'clear') backspaceOrClear(true);
        if (action === 'submit') submitGuess();
      });
    }

    if (kbInputEl) {
      kbInputEl.addEventListener('input', function () {
        const raw = kbInputEl.value.replace(/\D/g, '').slice(0, 3);
        state.buffer = Number(raw) > MAX_NUM ? String(MAX_NUM) : raw;
        if (dialGuessEl) dialGuessEl.textContent = state.buffer || '--';
      });
      kbInputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitGuess();
        }
      });
    }

    // Direct keyboard gameplay while inside #ngCrtMonitor (not overriding sliders/inputs)
    if (monitor) {
      monitor.addEventListener('keydown', function (e) {
        if (state.status !== 'playing') return;
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        if (activeTag === 'INPUT' && document.activeElement !== kbInputEl) return;
        if (document.activeElement === kbInputEl) return;

        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          appendDigit(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          backspaceOrClear(false);
        } else if (e.key === 'Enter' && activeTag !== 'BUTTON' && activeTag !== 'A') {
          e.preventDefault();
          submitGuess();
        }
      });
    }

    if (playAgainBtn) {
      playAgainBtn.addEventListener('click', function () {
        startNewRound(state.status === 'won');
      });
    }

    const newSeedBtn = mountNode.querySelector('#ngNewSeedBtn');
    if (newSeedBtn) {
      newSeedBtn.addEventListener('click', function () {
        startNewRound(true);
      });
    }

    const soundToggleBtn = mountNode.querySelector('#ngSoundToggleBtn');
    const soundIconEl = mountNode.querySelector('#ngSoundIcon');
    const soundLabelEl = mountNode.querySelector('#ngSoundLabel');
    if (soundToggleBtn) {
      soundToggleBtn.addEventListener('click', function () {
        soundEnabled = !soundEnabled;
        soundToggleBtn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
        soundToggleBtn.classList.toggle('is-on', soundEnabled);
        if (soundIconEl) {
          soundIconEl.className = soundEnabled ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
        }
        if (soundLabelEl) soundLabelEl.textContent = soundEnabled ? 'SFX: ON' : 'SFX: OFF';
        if (soundEnabled) playFx('tap');
      });
    }

    /* ─────────────────────────────────────────────────────────────────
       B. HOW THE ALGORITHM WORKS (Interactive 1–100 Number-Line)
       ───────────────────────────────────────────────────────────────── */
    let algoTarget = 67;
    let algoPeek = false;

    const algoSlider = mountNode.querySelector('#ngAlgoSlider');
    const algoGuessEl = mountNode.querySelector('#ngAlgoGuessVal');
    const algoTargetEl = mountNode.querySelector('#ngAlgoTargetVal');
    const algoDistEl = mountNode.querySelector('#ngAlgoDistVal');
    const algoSpanEl = mountNode.querySelector('#ngNumlineSpan');
    const algoTargetMarker = mountNode.querySelector('#ngNumlineTargetMarker');
    const algoGuessMarker = mountNode.querySelector('#ngNumlineGuessMarker');
    const algoFormulaEl = mountNode.querySelector('#ngAlgoFormula');
    const algoPeekBtn = mountNode.querySelector('#ngAlgoPeekBtn');
    const algoShuffleBtn = mountNode.querySelector('#ngAlgoShuffleBtn');
    const tierCards = Array.prototype.slice.call(mountNode.querySelectorAll('#ngTierGrid [data-zone]'));

    function renderAlgoExplorer() {
      if (!algoSlider) return;
      const g = Number(algoSlider.value);
      const res = evaluateProximity(g, algoTarget);

      if (algoGuessEl) algoGuessEl.textContent = g;
      if (algoTargetEl) algoTargetEl.textContent = algoPeek ? algoTarget : '??';
      if (algoDistEl) algoDistEl.textContent = res.diff + (res.diff === 1 ? ' step' : ' steps');

      const gPct = ((g - 1) / 99) * 100;
      const tPct = ((algoTarget - 1) / 99) * 100;
      const leftPct = Math.min(gPct, tPct);
      const widthPct = Math.abs(gPct - tPct);

      if (algoGuessMarker) {
        algoGuessMarker.style.left = gPct.toFixed(2) + '%';
        algoGuessMarker.firstElementChild.textContent = g;
      }
      if (algoTargetMarker) {
        algoTargetMarker.style.left = tPct.toFixed(2) + '%';
        algoTargetMarker.firstElementChild.textContent = algoPeek ? algoTarget : '?';
      }
      if (algoSpanEl) {
        algoSpanEl.style.left = leftPct.toFixed(2) + '%';
        algoSpanEl.style.width = widthPct.toFixed(2) + '%';
        algoSpanEl.setAttribute('data-zone', res.tier);
      }

      tierCards.forEach(function (card) {
        card.classList.toggle('is-active', card.getAttribute('data-zone') === res.tier);
      });

      if (algoFormulaEl) {
        const rhsLabel = algoPeek ? String(algoTarget) : 'hiddenTarget';
        algoFormulaEl.innerHTML =
          '<code>Math.abs(' + g + ' - ' + rhsLabel + ') = ' + res.diff + '</code>' +
          ' <span>&rarr;</span> <strong class="is-' + res.tier + '">' + res.label + ' (' + res.dirHint + ')</strong>';
      }
    }

    if (algoSlider) {
      algoSlider.addEventListener('input', renderAlgoExplorer);
    }

    if (algoPeekBtn) {
      algoPeekBtn.addEventListener('click', function () {
        algoPeek = !algoPeek;
        algoPeekBtn.setAttribute('aria-pressed', algoPeek ? 'true' : 'false');
        algoPeekBtn.innerHTML = algoPeek
          ? '<i class="fa-solid fa-eye-slash" aria-hidden="true"></i> <span>Hide Target</span>'
          : '<i class="fa-solid fa-eye" aria-hidden="true"></i> <span>Peek Target</span>';
        renderAlgoExplorer();
      });
    }

    if (algoShuffleBtn) {
      algoShuffleBtn.addEventListener('click', function () {
        algoTarget = generateSeedData().target;
        renderAlgoExplorer();
      });
    }

    /* ─────────────────────────────────────────────────────────────────
       C. BENTO TILT & SCROLL-TRIGGERED REVEAL (IntersectionObserver)
       ───────────────────────────────────────────────────────────────── */
    mountNode.querySelectorAll('[data-ng-tilt]').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        if (reducedMotionQuery.matches || !finePointerQuery.matches) return;
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform =
          'perspective(800px) rotateX(' + (-ny * 6).toFixed(1) + 'deg) rotateY(' + (nx * 6).toFixed(1) + 'deg) translateY(-4px)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });

    const revealEls = Array.prototype.slice.call(mountNode.querySelectorAll('[data-ng-reveal]'));
    const levelTimeline = mountNode.querySelector('#ngLevelTimeline');

    if (reducedMotionQuery.matches || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
      if (levelTimeline) levelTimeline.classList.add('is-drawn');
    } else {
      const ngObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-revealed');
            if (levelTimeline && entry.target.closest('#ng-story')) {
              levelTimeline.classList.add('is-drawn');
            }
            ngObserver.unobserve(entry.target);
          });
        },
        {
          root: monitor || null,
          threshold: 0.14,
          rootMargin: '0px 0px -28px 0px'
        }
      );

      revealEls.forEach(function (el) {
        ngObserver.observe(el);
      });

      if (monitor) {
        monitor.addEventListener('ng:opened', function () {
          revealEls.forEach(function (el) {
            if (!el.classList.contains('is-revealed')) {
              ngObserver.unobserve(el);
              ngObserver.observe(el);
            }
          });
          if (!waveRaf) drawWaveform();
        });
      }
    }

    // Boot mini-game round, waveform loop, and number line visualizer
    startNewRound(false);
    drawWaveform();
    renderAlgoExplorer();
  }

  if (window.GuessingGameDetailsOverlay && typeof window.GuessingGameDetailsOverlay.registerSection === 'function') {
    window.GuessingGameDetailsOverlay.registerSection(initPhase2Module);
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      if (window.GuessingGameDetailsOverlay && typeof window.GuessingGameDetailsOverlay.registerSection === 'function') {
        window.GuessingGameDetailsOverlay.registerSection(initPhase2Module);
      }
    });
  }
})();
