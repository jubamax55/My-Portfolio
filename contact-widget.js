/**
 * Floating Contact Chat Widget — Global Portfolio UI & Interactive Flows
 * Features:
 * - 3s proactive greeting with 1s animated 3-dot typing indicator
 * - Soft bounce every 15s on photo button until the user interacts
 * - Subtle Web Audio notification chime toggle (off by default)
 * - Keyboard accessibility: Esc close, active-panel focus trap, aria-labels
 * - Interactive Contact Form (Formspree + validation + spinner + success),
 *   "Tell me more" bio + 3 portfolio quick links, and WhatsApp CTA
 * - Auto-obscures when fullscreen portfolio overlays / modals / intro open
 */
(function () {
  'use strict';

  // Suppress floating chat bubble when page is rendered inside a card preview iframe
  try {
    var searchParams = new URLSearchParams(window.location.search);
    if (window.self !== window.top || searchParams.get('embed') === 'preview' || searchParams.get('preview') === '1') {
      return;
    }
  } catch (_) {
    return;
  }

  /* ==========================================================================
     PLACEHOLDER CONFIGURATION — REPLACE BEFORE DEPLOYING LIVE
     ========================================================================== */

  /**
   * How to get your Formspree Form ID:
   * 1. Sign in / create a free account at https://formspree.io
   * 2. Click "+ New Form", enter your destination email, and create the form.
   * 3. Copy the short ID at the end of your endpoint URL:
   *    https://formspree.io/f/YOUR_FORM_ID  --> paste just "YOUR_FORM_ID" below.
   */
  const FORMSPREE_ID = 'YOUR_FORM_ID';

  // Fallback contact email used only if Tawk.to is blocked by an adblocker
  const FALLBACK_EMAIL = 'jubamax55@gmail.com';
  const TAWK_LOAD_TIMEOUT_MS = 8000;

  const WIDGET_CONFIG = {
    avatarSrc: 'images/noushad.jpg',
    avatarAlt: 'Noushad',
    avatarFallbackText: 'NJ',
    hereBadgeText: "I'm Here!",
    greetingText: "\uD83D\uDC4B Hi! How can we help you?",
    bioText:
      'Software Engineering student at DIU & founder of Nexify. Building clean web apps, interactive UI systems, and AI-powered digital products.',
    successText: "Thanks! Your message is ready \uD83D\uDE80",
    autoOpenDelayMs: 3000,
    typingDurationMs: 1000,
    bounceIntervalMs: 15000,
    storageClosedKey: 'noushad_cw_closed_v1',
    storageBadgeKey: 'noushad_cw_badge_read_v1',
    storageSoundKey: 'noushad_cw_sound_v1',
    quickReplies: [
      { id: 'question', label: 'I have a question' },
      { id: 'more', label: 'Tell me more' }
    ],
    quickLinks: [
      { label: 'View Projects', href: 'projects.html', icon: 'grid' },
      { label: 'About Me', href: 'about.html', icon: 'user' },
      { label: 'Contact Page', href: 'contact.html', icon: 'mail' }
    ]
  };

  /* ── Inline SVG Icons (Zero External Dependencies) ──────────────────────── */
  const ICONS = {
    close:
      '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
      '<line x1="2.5" y1="2.5" x2="11.5" y2="11.5"></line>' +
      '<line x1="11.5" y1="2.5" x2="2.5" y2="11.5"></line>' +
      '</svg>',
    back:
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<line x1="12.5" y1="8" x2="3.5" y2="8"></line>' +
      '<polyline points="7.5 4 3.5 8 7.5 12"></polyline>' +
      '</svg>',
    soundOff:
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polygon points="2.5 6 5.5 6 9 3 9 13 5.5 10 2.5 10"></polygon>' +
      '<line x1="11.5" y1="5.5" x2="14.5" y2="10.5"></line>' +
      '<line x1="14.5" y1="5.5" x2="11.5" y2="10.5"></line>' +
      '</svg>',
    soundOn:
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polygon points="2.5 6 5.5 6 9 3 9 13 5.5 10 2.5 10"></polygon>' +
      '<path d="M11.4 5.4a3.6 3.6 0 0 1 0 5.2"></path>' +
      '<path d="M13.2 3.6a6 6 0 0 1 0 8.8"></path>' +
      '</svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="20 6 9 17 4 12"></polyline>' +
      '</svg>',
    chat:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>' +
      '</svg>',
    arrowRight:
      '<svg class="cw-link-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<line x1="3.5" y1="8" x2="12.5" y2="8"></line>' +
      '<polyline points="8.5 4 12.5 8 8.5 12"></polyline>' +
      '</svg>',
    grid:
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="2" y="2" width="5" height="5" rx="1"></rect><rect x="9" y="2" width="5" height="5" rx="1"></rect>' +
      '<rect x="2" y="9" width="5" height="5" rx="1"></rect><rect x="9" y="9" width="5" height="5" rx="1"></rect>' +
      '</svg>',
    user:
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="8" cy="5.5" r="2.75"></circle><path d="M2.5 13.75c1-2.5 3.1-3.75 5.5-3.75s4.5 1.25 5.5 3.75"></path>' +
      '</svg>',
    mail:
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="2" y="3.5" width="12" height="9" rx="1.5"></rect><polyline points="2.5 4 8 8.5 13.5 4"></polyline>' +
      '</svg>'
  };

  /* ── Safe Storage Helpers ───────────────────────────────────────────────── */
  function readSessionFlag(key) {
    try {
      return sessionStorage.getItem(key) === '1';
    } catch (_) {
      return false;
    }
  }

  function writeSessionFlag(key, value) {
    try {
      if (value) {
        sessionStorage.setItem(key, '1');
      } else {
        sessionStorage.removeItem(key);
      }
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  function readLocalFlag(key) {
    try {
      return localStorage.getItem(key) === '1';
    } catch (_) {
      return false;
    }
  }

  function writeLocalFlag(key, value) {
    try {
      if (value) {
        localStorage.setItem(key, '1');
      } else {
        localStorage.removeItem(key);
      }
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  /* ── Soft Synthesized Notification Chime (Web Audio API) ────────────────── */
  let sharedAudioCtx = null;

  function playSoftChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
      }
      if (sharedAudioCtx.state === 'suspended' && typeof sharedAudioCtx.resume === 'function') {
        sharedAudioCtx.resume().catch(function () {});
      }

      const now = sharedAudioCtx.currentTime;
      [587.33, 880].forEach(function (freq, idx) {
        const osc = sharedAudioCtx.createOscillator();
        const gain = sharedAudioCtx.createGain();
        const start = now + idx * 0.07;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.032, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);

        osc.connect(gain);
        gain.connect(sharedAudioCtx.destination);
        osc.start(start);
        osc.stop(start + 0.21);
      });
    } catch (_) {
      // Audio playback skipped cleanly if blocked by browser autoplay policy
    }
  }

  function createLiveChatButton(onOpenLiveChat) {
    const chatBtn = document.createElement('button');
    chatBtn.type = 'button';
    chatBtn.className = 'cw-wa-btn';
    chatBtn.setAttribute('aria-label', 'Start live chat with Noushad');
    chatBtn.innerHTML = ICONS.chat + '<span>Start Live Chat</span>';
    chatBtn.addEventListener('click', function () {
      if (typeof onOpenLiveChat === 'function') {
        onOpenLiveChat(chatBtn);
      }
    });
    return chatBtn;
  }

  /** Build an avatar circle with eager portrait image and "NJ" indigo fallback. */
  function createAvatarFrame(frameClass) {
    const frame = document.createElement('span');
    frame.className = frameClass;

    const img = document.createElement('img');
    img.className = 'cw-avatar-img';
    img.alt = WIDGET_CONFIG.avatarAlt;
    img.loading = 'eager';
    img.decoding = 'async';
    img.addEventListener('error', function () {
      if (img.parentNode) {
        img.remove();
      }
      frame.classList.add('has-fallback');
      if (!frame.querySelector('.cw-avatar-fallback')) {
        const fallback = document.createElement('span');
        fallback.className = 'cw-avatar-fallback';
        fallback.textContent = WIDGET_CONFIG.avatarFallbackText;
        frame.appendChild(fallback);
      }
    });
    img.src = WIDGET_CONFIG.avatarSrc;

    frame.appendChild(img);
    return frame;
  }

  /* ── Initialize Widget Once DOM Is Ready ────────────────────────────────── */
  function initContactWidget() {
    if (document.getElementById('cwRoot')) return;

    let isOpen = false;
    let isTyping = false;
    let currentScreen = 'greeting'; // 'greeting' | 'form' | 'success' | 'info'
    let isSubmitting = false;
    let trapFocusActive = false;

    let badgeRead = readSessionFlag(WIDGET_CONFIG.storageBadgeKey);
    let sessionClosed = readSessionFlag(WIDGET_CONFIG.storageClosedKey);
    let soundEnabled = readLocalFlag(WIDGET_CONFIG.storageSoundKey);
    let hasInteracted = sessionClosed || badgeRead;

    let autoOpenTimer = null;
    let typingTimer = null;
    let bounceInterval = null;
    let bounceResetTimer = null;
    let tawkLoaded = Boolean(
      window.Tawk_API &&
        (window.Tawk_API.onLoaded === true || (window.$_Tawk && window.$_Tawk.loaded))
    );
    let isTawkOpen = false;
    let isTawkHidden = false;
    let isSyncingTawk = false;
    let pendingTawkOpen = false;
    let pendingTawkTimer = null;
    let pendingSocketPoll = null;
    let infoSubtitleEl = null;
    let liveChatStatusLabel = 'Live Chat • Online';
    let manualThemeOverride = null;

    const soundToggleButtons = [];

    /* 1. Root & Panel Markup */
    const root = document.createElement('aside');
    root.id = 'cwRoot';
    root.className = 'cw-root';
    root.setAttribute('aria-label', 'Contact chat widget');

    const panel = document.createElement('div');
    panel.id = 'cwPanel';
    panel.className = 'cw-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Chat with Noushad');
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('data-screen', 'greeting');

    function syncSoundButtons() {
      soundToggleButtons.forEach(function (btn) {
        btn.classList.toggle('is-enabled', soundEnabled);
        btn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
        btn.setAttribute(
          'aria-label',
          soundEnabled ? 'Mute notification sound' : 'Enable notification sound'
        );
        btn.setAttribute(
          'title',
          soundEnabled ? 'Notification sound: On' : 'Notification sound: Off'
        );
        btn.innerHTML = soundEnabled ? ICONS.soundOn : ICONS.soundOff;
      });
    }

    function createSoundButton(extraClass) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = extraClass + ' cw-sound-btn';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        markInteracted();
        soundEnabled = !soundEnabled;
        writeLocalFlag(WIDGET_CONFIG.storageSoundKey, soundEnabled);
        syncSoundButtons();
        if (soundEnabled) {
          playSoftChime();
        }
      });
      soundToggleButtons.push(btn);
      return btn;
    }

    function buildCardHeader(titleText, subtitleText, onBack, onClose) {
      const header = document.createElement('div');
      header.className = 'cw-card-header';

      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'cw-header-btn cw-back-btn';
      backBtn.setAttribute('aria-label', 'Back to welcome message');
      backBtn.innerHTML = ICONS.back;
      backBtn.addEventListener('click', function () {
        markInteracted();
        onBack();
      });

      const titleGroup = document.createElement('div');
      titleGroup.className = 'cw-card-title-group';

      const title = document.createElement('h3');
      title.className = 'cw-card-title';
      title.textContent = titleText;

      const subtitle = document.createElement('p');
      subtitle.className = 'cw-card-subtitle';
      subtitle.innerHTML = '<span class="cw-card-online-pill" aria-hidden="true"></span>';
      const subSpan = document.createElement('span');
      subSpan.className = 'cw-card-subtitle-text';
      subSpan.textContent = subtitleText;
      subtitle.appendChild(subSpan);

      titleGroup.appendChild(title);
      titleGroup.appendChild(subtitle);

      const soundBtn = createSoundButton('cw-header-btn');

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'cw-header-btn cw-card-close-btn';
      closeBtn.setAttribute('aria-label', 'Close chat widget');
      closeBtn.innerHTML = ICONS.close;
      closeBtn.addEventListener('click', onClose);

      const headerAvatar = createAvatarFrame('cw-header-avatar');

      header.appendChild(backBtn);
      header.appendChild(headerAvatar);
      header.appendChild(titleGroup);
      header.appendChild(soundBtn);
      header.appendChild(closeBtn);
      return header;
    }

    /* ======================================================================
       SCREEN 1: GREETING BUBBLE + 3-DOT TYPING INDICATOR + QUICK-REPLY PILLS
       ====================================================================== */
    const greetingScreen = document.createElement('div');
    greetingScreen.className = 'cw-screen cw-screen--greeting is-active';
    greetingScreen.dataset.screenName = 'greeting';

    const bubble = document.createElement('div');
    bubble.className = 'cw-bubble';

    const typingIndicator = document.createElement('span');
    typingIndicator.className = 'cw-typing';
    typingIndicator.setAttribute('role', 'status');
    typingIndicator.setAttribute('aria-label', 'Noushad is typing');
    typingIndicator.innerHTML =
      '<span class="cw-typing-dot"></span>' +
      '<span class="cw-typing-dot"></span>' +
      '<span class="cw-typing-dot"></span>';

    const greetingP = document.createElement('p');
    greetingP.className = 'cw-greeting';
    greetingP.setAttribute('aria-live', 'polite');
    greetingP.textContent = WIDGET_CONFIG.greetingText;

    const bubbleTail = document.createElement('span');
    bubbleTail.className = 'cw-bubble-tail';
    bubbleTail.setAttribute('aria-hidden', 'true');

    bubble.appendChild(typingIndicator);
    bubble.appendChild(greetingP);
    bubble.appendChild(bubbleTail);

    const repliesWrap = document.createElement('div');
    repliesWrap.className = 'cw-quick-replies';

    WIDGET_CONFIG.quickReplies.forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cw-quick-btn';
      btn.dataset.replyId = item.id;
      btn.setAttribute('aria-label', item.label);
      btn.textContent = item.label;

      btn.addEventListener('click', function () {
        markInteracted();
        clearBadge();
        trapFocusActive = true;
        panel.setAttribute('aria-modal', 'true');
        console.log('[ContactWidget] Quick reply clicked:', item.label);
        if (item.id === 'question') {
          openLiveChat(btn);
        } else if (item.id === 'more') {
          setScreen('info', { focusTarget: infoScreen.querySelector('.cw-link-btn') });
        }
        window.dispatchEvent(
          new CustomEvent('noushad:chat-action', {
            detail: { id: item.id, label: item.label }
          })
        );
      });

      repliesWrap.appendChild(btn);
    });

    greetingScreen.appendChild(bubble);
    greetingScreen.appendChild(repliesWrap);

    /* ======================================================================
       SCREEN 2: CONTACT FORM ("I have a question")
       ====================================================================== */
    const formScreen = document.createElement('div');
    formScreen.className = 'cw-screen cw-screen--form';
    formScreen.dataset.screenName = 'form';

    const formCard = document.createElement('div');
    formCard.className = 'cw-card';
    formCard.appendChild(
      buildCardHeader(
        'Ask a Question',
        'Typically replies within a few hours',
        function () {
          setScreen('greeting', { focusTarget: repliesWrap.querySelector('.cw-quick-btn') });
        },
        handleExplicitClose
      )
    );

    const formBody = document.createElement('div');
    formBody.className = 'cw-card-body';

    const formEl = document.createElement('form');
    formEl.id = 'cwContactForm';
    formEl.className = 'cw-form';
    formEl.setAttribute('novalidate', 'novalidate');
    formEl.setAttribute('aria-label', 'Contact Noushad form');

    function createField(id, labelText, type, placeholder) {
      const wrap = document.createElement('div');
      wrap.className = 'cw-field';

      const label = document.createElement('label');
      label.className = 'cw-label';
      label.setAttribute('for', id);
      label.textContent = labelText;

      const control =
        type === 'textarea' ? document.createElement('textarea') : document.createElement('input');
      control.id = id;
      control.className = type === 'textarea' ? 'cw-textarea' : 'cw-input';
      if (type !== 'textarea') {
        control.type = type;
      } else {
        control.rows = 3;
      }
      control.name = id === 'cwNameInput' ? 'name' : id === 'cwEmailInput' ? 'email' : 'message';
      control.placeholder = placeholder;
      control.required = true;
      control.setAttribute('aria-required', 'true');
      control.setAttribute('aria-describedby', id + 'Error');

      const errorSpan = document.createElement('span');
      errorSpan.className = 'cw-field-error';
      errorSpan.id = id + 'Error';
      errorSpan.setAttribute('role', 'alert');

      wrap.appendChild(label);
      wrap.appendChild(control);
      wrap.appendChild(errorSpan);

      return { wrap: wrap, control: control, errorSpan: errorSpan };
    }

    const nameField = createField('cwNameInput', 'Name', 'text', 'Your name');
    const emailField = createField('cwEmailInput', 'Email', 'email', 'you@example.com');
    const msgField = createField('cwMessageInput', 'Message', 'textarea', 'Write your question here...');
    const nameInput = nameField.control;
    const emailInput = emailField.control;
    const msgInput = msgField.control;

    const formAlert = document.createElement('div');
    formAlert.id = 'cwFormAlert';
    formAlert.className = 'cw-form-alert';
    formAlert.setAttribute('role', 'alert');
    formAlert.hidden = true;

    const submitBtn = document.createElement('button');
    submitBtn.id = 'cwSubmitBtn';
    submitBtn.type = 'submit';
    submitBtn.className = 'cw-submit-btn';
    submitBtn.setAttribute('aria-label', 'Send message');

    const spinner = document.createElement('span');
    spinner.className = 'cw-spinner';
    spinner.setAttribute('aria-hidden', 'true');

    const submitLabel = document.createElement('span');
    submitLabel.className = 'cw-submit-label';
    submitLabel.textContent = 'Send Message';

    submitBtn.appendChild(spinner);
    submitBtn.appendChild(submitLabel);

    formEl.appendChild(nameField.wrap);
    formEl.appendChild(emailField.wrap);
    formEl.appendChild(msgField.wrap);
    formEl.appendChild(formAlert);
    formEl.appendChild(submitBtn);

    const formDivider = document.createElement('div');
    formDivider.className = 'cw-wa-divider';
    formDivider.textContent = 'or';

    formBody.appendChild(formEl);
    formBody.appendChild(formDivider);
    formBody.appendChild(createLiveChatButton(openLiveChat));

    const formTail = document.createElement('span');
    formTail.className = 'cw-card-tail';
    formTail.setAttribute('aria-hidden', 'true');

    formCard.appendChild(formBody);
    formCard.appendChild(formTail);
    formScreen.appendChild(formCard);

    /* ======================================================================
       SCREEN 3: FORM SUCCESS MESSAGE
       ====================================================================== */
    const successScreen = document.createElement('div');
    successScreen.className = 'cw-screen cw-screen--success';
    successScreen.dataset.screenName = 'success';

    const successCard = document.createElement('div');
    successCard.className = 'cw-card';
    successCard.appendChild(
      buildCardHeader(
        'Message Sent',
        'Noushad will reply by email',
        function () {
          setScreen('greeting', { focusTarget: repliesWrap.querySelector('.cw-quick-btn') });
        },
        handleExplicitClose
      )
    );

    const successBody = document.createElement('div');
    successBody.className = 'cw-card-body';

    const successBox = document.createElement('div');
    successBox.className = 'cw-success-box';

    const successIcon = document.createElement('div');
    successIcon.className = 'cw-success-icon';
    successIcon.innerHTML = ICONS.check;

    const successTitle = document.createElement('h4');
    successTitle.className = 'cw-success-title';
    successTitle.setAttribute('aria-live', 'polite');
    successTitle.textContent = WIDGET_CONFIG.successText;

    const successNote = document.createElement('p');
    successNote.className = 'cw-success-note';
    successNote.textContent = 'Your email draft opened—or start an instant live chat below.';

    const successActions = document.createElement('div');
    successActions.className = 'cw-success-actions';

    const backHomeBtn = document.createElement('button');
    backHomeBtn.type = 'button';
    backHomeBtn.className = 'cw-secondary-btn';
    backHomeBtn.setAttribute('aria-label', 'Return to welcome screen');
    backHomeBtn.textContent = 'Back to Menu';
    backHomeBtn.addEventListener('click', function () {
      markInteracted();
      setScreen('greeting', { focusTarget: repliesWrap.querySelector('.cw-quick-btn') });
    });

    successActions.appendChild(createLiveChatButton(openLiveChat));
    successActions.appendChild(backHomeBtn);

    successBox.appendChild(successIcon);
    successBox.appendChild(successTitle);
    successBox.appendChild(successNote);
    successBox.appendChild(successActions);
    successBody.appendChild(successBox);

    const successTail = document.createElement('span');
    successTail.className = 'cw-card-tail';
    successTail.setAttribute('aria-hidden', 'true');

    successCard.appendChild(successBody);
    successCard.appendChild(successTail);
    successScreen.appendChild(successCard);

    /* ======================================================================
       SCREEN 4: TELL ME MORE (2-Line Bio + 3 Quick-Link Buttons + WhatsApp)
       ====================================================================== */
    const infoScreen = document.createElement('div');
    infoScreen.className = 'cw-screen cw-screen--info';
    infoScreen.dataset.screenName = 'info';

    const infoCard = document.createElement('div');
    infoCard.className = 'cw-card';
    const infoHeader = buildCardHeader(
      'About Noushad',
      liveChatStatusLabel,
      function () {
        setScreen('greeting', { focusTarget: repliesWrap.querySelector('.cw-quick-btn') });
      },
      handleExplicitClose
    );
    infoSubtitleEl = infoHeader.querySelector('.cw-card-subtitle-text');
    infoCard.appendChild(infoHeader);

    const infoBody = document.createElement('div');
    infoBody.className = 'cw-card-body';

    const bioP = document.createElement('p');
    bioP.className = 'cw-bio-text';
    bioP.textContent = WIDGET_CONFIG.bioText;

    const linksWrap = document.createElement('div');
    linksWrap.className = 'cw-quick-links';

    WIDGET_CONFIG.quickLinks.forEach(function (linkItem) {
      const link = document.createElement('a');
      link.className = 'cw-link-btn';
      link.href = linkItem.href;
      link.setAttribute('aria-label', linkItem.label);

      const leftSpan = document.createElement('span');
      leftSpan.className = 'cw-link-left';

      const iconSpan = document.createElement('span');
      iconSpan.className = 'cw-link-icon';
      iconSpan.innerHTML = ICONS[linkItem.icon] || ICONS.grid;

      const textSpan = document.createElement('span');
      textSpan.textContent = linkItem.label;

      leftSpan.appendChild(iconSpan);
      leftSpan.appendChild(textSpan);
      link.appendChild(leftSpan);
      link.insertAdjacentHTML('beforeend', ICONS.arrowRight);

      linksWrap.appendChild(link);
    });

    const infoWaWrap = document.createElement('div');
    infoWaWrap.className = 'cw-info-wa';
    infoWaWrap.appendChild(createLiveChatButton(openLiveChat));

    infoBody.appendChild(bioP);
    infoBody.appendChild(linksWrap);
    infoBody.appendChild(infoWaWrap);

    const infoTail = document.createElement('span');
    infoTail.className = 'cw-card-tail';
    infoTail.setAttribute('aria-hidden', 'true');

    infoCard.appendChild(infoBody);
    infoCard.appendChild(infoTail);
    infoScreen.appendChild(infoCard);

    panel.appendChild(greetingScreen);
    panel.appendChild(formScreen);
    panel.appendChild(successScreen);
    panel.appendChild(infoScreen);

    /* ======================================================================
       CIRCULAR LAUNCHER BUTTON + "I'M HERE!" STATUS PILL + BADGE
       ====================================================================== */
    const launcherWrap = document.createElement('div');
    launcherWrap.className = 'cw-launcher-wrap';

    const herePill = document.createElement('button');
    herePill.id = 'cwHerePill';
    herePill.type = 'button';
    herePill.className = 'cw-here-pill';
    herePill.setAttribute('aria-label', "Open chat with Noushad - I'm Here!");

    const hereDot = document.createElement('span');
    hereDot.className = 'cw-here-dot';
    hereDot.setAttribute('aria-hidden', 'true');

    const hereText = document.createElement('span');
    hereText.className = 'cw-here-text';
    hereText.textContent = WIDGET_CONFIG.hereBadgeText;

    const hereTail = document.createElement('span');
    hereTail.className = 'cw-here-tail';
    hereTail.setAttribute('aria-hidden', 'true');

    herePill.appendChild(hereDot);
    herePill.appendChild(hereText);
    herePill.appendChild(hereTail);

    const launcher = document.createElement('button');
    launcher.id = 'cwLauncher';
    launcher.type = 'button';
    launcher.className = 'cw-launcher';
    launcher.setAttribute('aria-label', 'Open chat with Noushad');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-controls', 'cwPanel');

    const avatarFrame = createAvatarFrame('cw-avatar-frame');

    const badge = document.createElement('span');
    badge.className = 'cw-badge' + (badgeRead ? ' is-hidden' : '');
    badge.textContent = '1';
    badge.setAttribute('aria-hidden', 'true');

    launcher.appendChild(avatarFrame);
    launcher.appendChild(badge);

    launcherWrap.appendChild(herePill);
    launcherWrap.appendChild(launcher);

    root.appendChild(panel);
    root.appendChild(launcherWrap);
    document.body.appendChild(root);

    syncSoundButtons();

    /* ── Typing Indicator Helpers ─────────────────────────────────────────── */
    function cancelTypingTimer() {
      if (typingTimer !== null) {
        window.clearTimeout(typingTimer);
        typingTimer = null;
      }
    }

    function setTypingState(active) {
      isTyping = active;
      bubble.classList.toggle('is-typing', active);
      greetingScreen.classList.toggle('is-typing', active);
      if (!active) {
        greetingP.classList.add('is-revealed');
      } else {
        greetingP.classList.remove('is-revealed');
      }
    }

    /* ── Soft 15-Second Bounce Loop Until Interaction ─────────────────────── */
    function stopBounceLoop() {
      if (bounceInterval !== null) {
        window.clearInterval(bounceInterval);
        bounceInterval = null;
      }
      if (bounceResetTimer !== null) {
        window.clearTimeout(bounceResetTimer);
        bounceResetTimer = null;
      }
      launcher.classList.remove('is-bouncing');
    }

    function triggerSoftBounce() {
      if (hasInteracted || root.classList.contains('is-obscured')) return;
      launcher.classList.remove('is-bouncing');
      void launcher.offsetWidth;
      launcher.classList.add('is-bouncing');
      if (bounceResetTimer !== null) {
        window.clearTimeout(bounceResetTimer);
      }
      bounceResetTimer = window.setTimeout(function () {
        launcher.classList.remove('is-bouncing');
        bounceResetTimer = null;
      }, 950);
    }

    function markInteracted() {
      if (hasInteracted) return;
      hasInteracted = true;
      stopBounceLoop();
    }

    launcher.addEventListener('animationend', function () {
      launcher.classList.remove('is-bouncing');
    });

    if (!hasInteracted) {
      bounceInterval = window.setInterval(triggerSoftBounce, WIDGET_CONFIG.bounceIntervalMs);
    }

    /* ── Tawk.to Live Chat Integration & Overlay Sync ─────────────────────── */
    var OVERLAY_SELECTOR =
      '.footprints-lightbox.open, .hc-modal-backdrop.open, .nx-modal-backdrop.open';
    var DARK_OVERLAY_SELECTOR = '#wdOverlay.is-open, #ngOverlay.is-open';

    function syncOverlayWidgetTheme() {
      const hasDarkOverlay = Boolean(
        document.querySelector(DARK_OVERLAY_SELECTOR) ||
          (document.body && document.body.dataset.ngStandalone === '1')
      );
      if (hasDarkOverlay) {
        root.setAttribute('data-cw-theme', 'dark');
      } else if (manualThemeOverride === 'dark' || manualThemeOverride === 'light') {
        root.setAttribute('data-cw-theme', manualThemeOverride);
      } else {
        root.removeAttribute('data-cw-theme');
      }
    }

    function isLocalFileProtocol() {
      return Boolean(window.location && window.location.protocol === 'file:');
    }

    function isTawkLoaded() {
      var api = window.Tawk_API;
      return Boolean(
        api &&
          typeof api.maximize === 'function' &&
          typeof api.hideWidget === 'function' &&
          (tawkLoaded || api.onLoaded === true || (window.$_Tawk && window.$_Tawk.loaded))
      );
    }

    function isTawkSocketConnected() {
      if (isLocalFileProtocol()) return false;
      // In Tawk v4 (twk-main.js), $_Tawk.connected becomes true only when wss:// is ready
      return !window.$_Tawk || window.$_Tawk.connected === true;
    }

    function isTawkReady() {
      return isTawkLoaded() && isTawkSocketConnected();
    }

    function safeHideTawk() {
      var api = window.Tawk_API;
      if (!api || typeof api.hideWidget !== 'function' || isSyncingTawk) {
        return;
      }
      isSyncingTawk = true;
      isTawkHidden = true;
      try {
        api.hideWidget();
      } catch (_) {
      } finally {
        isSyncingTawk = false;
      }
    }

    function updateStatusDisplay(status) {
      var text = 'Live Chat • Fast Reply';
      if (status === 'online') text = 'Live Chat • Online now';
      else if (status === 'away') text = 'Live Chat • Away';
      else if (status === 'offline') text = 'Live Chat • Leave a message';
      liveChatStatusLabel = text;
      root.setAttribute('data-tawk-status', status || 'ready');
      if (infoSubtitleEl) {
        infoSubtitleEl.textContent = text;
      }
    }

    function clearPendingLiveChatTimers() {
      if (pendingTawkTimer !== null) {
        window.clearTimeout(pendingTawkTimer);
        pendingTawkTimer = null;
      }
      if (pendingSocketPoll !== null) {
        window.clearInterval(pendingSocketPoll);
        pendingSocketPoll = null;
      }
    }

    function resetPendingTriggerButtons() {
      var qBtn = repliesWrap.querySelector('[data-reply-id="question"]');
      if (qBtn) {
        qBtn.disabled = false;
        qBtn.textContent = 'I have a question';
      }
    }

    function applyRootVisibility(hasBlockingOverlay) {
      root.classList.toggle('is-obscured', hasBlockingOverlay);
      root.classList.toggle('is-tawk-open', isTawkOpen);
      document.documentElement.classList.toggle('cw-tawk-open', isTawkOpen);
    }

    function launchMaximizedTawk() {
      var api = window.Tawk_API;
      if (!api || typeof api.maximize !== 'function' || isSyncingTawk) return false;
      isSyncingTawk = true;
      try {
        if (soundEnabled) playSoftChime();
        isTawkOpen = true;
        isTawkHidden = false;
        closePanel({ persistSession: false });
        applyRootVisibility(checkObscuredStateOnly());
        if (typeof api.showWidget === 'function') api.showWidget();
        api.maximize();
        return true;
      } catch (_) {
        isTawkOpen = false;
        applyRootVisibility(checkObscuredStateOnly());
        return false;
      } finally {
        isSyncingTawk = false;
      }
    }

    function openLiveChat(triggerBtn) {
      markInteracted();
      clearBadge();

      // Cloudflare WAF blocks va.tawk.to /v1/session/start on file:// URLs (HTTP 403 -> Reconnecting)
      if (isLocalFileProtocol()) {
        pendingTawkOpen = false;
        clearPendingLiveChatTimers();
        resetPendingTriggerButtons();
        setScreen('form', { focusTarget: nameInput });
        return;
      }

      if (isTawkReady()) {
        tawkLoaded = true;
        pendingTawkOpen = false;
        clearPendingLiveChatTimers();
        resetPendingTriggerButtons();
        if (launchMaximizedTawk()) return;
      }

      // Wait until embed.tawk.to finishes loading AND its WebSocket connects cleanly
      pendingTawkOpen = true;
      if (triggerBtn && triggerBtn.dataset && triggerBtn.dataset.replyId === 'question') {
        triggerBtn.disabled = true;
        triggerBtn.textContent = 'Connecting live chat...';
      }
      clearPendingLiveChatTimers();

      pendingSocketPoll = window.setInterval(function () {
        if (!pendingTawkOpen) {
          clearPendingLiveChatTimers();
          return;
        }
        if (isTawkReady() && !checkObscuredStateOnly()) {
          tawkLoaded = true;
          pendingTawkOpen = false;
          clearPendingLiveChatTimers();
          resetPendingTriggerButtons();
          launchMaximizedTawk();
        }
      }, 150);

      pendingTawkTimer = window.setTimeout(function () {
        if (!pendingTawkOpen) return;
        pendingTawkOpen = false;
        clearPendingLiveChatTimers();
        resetPendingTriggerButtons();
        if (isTawkReady()) {
          tawkLoaded = true;
          launchMaximizedTawk();
          return;
        }
        // Fallback to email form if Tawk.to WebSocket is blocked or still disconnected
        setScreen('form', { focusTarget: nameInput });
      }, TAWK_LOAD_TIMEOUT_MS);
    }

    function checkObscuredStateOnly() {
      return Boolean(
        document.body.classList.contains('intro-active') ||
          document.querySelector(OVERLAY_SELECTOR)
      );
    }

    function checkObscuredState() {
      const hasBlockingOverlay = checkObscuredStateOnly();
      if (hasBlockingOverlay && isTawkOpen) {
        isTawkOpen = false;
        safeHideTawk();
      }
      applyRootVisibility(hasBlockingOverlay);
      syncOverlayWidgetTheme();
      return hasBlockingOverlay;
    }

    (function bindTawkHooks() {
      window.Tawk_API = window.Tawk_API || {};
      var api = window.Tawk_API;
      var prevOnBeforeLoad = api.onBeforeLoad;
      var prevOnMax = api.onChatMaximized;
      var prevOnMin = api.onChatMinimized;
      var prevOnHide = api.onChatHidden;
      var prevOnStatus = api.onStatusChange;
      var prevOnUnread = api.onUnreadCountChanged;

      api.onBeforeLoad = function () {
        if (typeof prevOnBeforeLoad === 'function') {
          try { prevOnBeforeLoad.apply(this, arguments); } catch (_) { }
        }
        if (!isTawkOpen) safeHideTawk();
      };

      function handleTawkReady() {
        tawkLoaded = true;
        if (typeof api.getStatus === 'function') {
          try {
            updateStatusDisplay(api.getStatus());
          } catch (_) { }
        }
        if (pendingTawkOpen && isTawkSocketConnected() && !checkObscuredStateOnly()) {
          pendingTawkOpen = false;
          clearPendingLiveChatTimers();
          resetPendingTriggerButtons();
          launchMaximizedTawk();
          return;
        }
        safeHideTawk();
      }

      // Override onLoad directly so initial hide runs at most once cleanly via safeHideTawk
      api.onLoad = function () {
        handleTawkReady();
      };

      api.onChatMaximized = function () {
        if (typeof prevOnMax === 'function') {
          try { prevOnMax.apply(this, arguments); } catch (_) { }
        }
        isTawkOpen = true;
        isTawkHidden = false;
        clearBadge();
        closePanel({ persistSession: false });
        applyRootVisibility(checkObscuredStateOnly());
      };

      api.onChatMinimized = function () {
        if (typeof prevOnMin === 'function') {
          try { prevOnMin.apply(this, arguments); } catch (_) { }
        }
        isTawkOpen = false;
        safeHideTawk();
        applyRootVisibility(checkObscuredStateOnly());
      };

      // Tawk already hid its widget when onChatHidden fires — NEVER call hideWidget() back here
      api.onChatHidden = function () {
        if (typeof prevOnHide === 'function') {
          try { prevOnHide.apply(this, arguments); } catch (_) { }
        }
        isTawkOpen = false;
        isTawkHidden = true;
        applyRootVisibility(checkObscuredStateOnly());
      };

      api.onStatusChange = function (status) {
        if (typeof prevOnStatus === 'function') {
          try { prevOnStatus.apply(this, arguments); } catch (_) { }
        }
        updateStatusDisplay(status);
        if (!isTawkOpen) safeHideTawk();
      };

      api.onUnreadCountChanged = function (count) {
        if (typeof prevOnUnread === 'function') {
          try { prevOnUnread.apply(this, arguments); } catch (_) { }
        }
        if (!isTawkOpen) safeHideTawk();
        var num = Number(count) || 0;
        if (num > 0 && !isTawkOpen) {
          badgeRead = false;
          badge.textContent = String(num > 9 ? '9+' : num);
          badge.classList.remove('is-hidden');
        }
      };

      // In case Tawk.to finished loading before DOMContentLoaded fired
      if (isTawkLoaded()) {
        handleTawkReady();
      }
    })();

    checkObscuredState();

    function isRelevantOverlayMutation(target) {
      if (!target || target.nodeType !== 1) return false;
      if (target === document.body) return true;
      if (target.id === 'wdOverlay' || target.id === 'ngOverlay') return true;
      if (!target.classList) return false;
      return (
        target.classList.contains('footprints-lightbox') ||
        target.classList.contains('hc-modal-backdrop') ||
        target.classList.contains('nx-modal-backdrop')
      );
    }

    if (typeof window.MutationObserver === 'function') {
      const overlayObserver = new window.MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          if (isRelevantOverlayMutation(mutations[i].target)) {
            checkObscuredState();
            return;
          }
        }
      });
      overlayObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ['class'],
        subtree: true
      });
    }

    /* ── State & Validation Helpers ───────────────────────────────────────── */
    const screens = {
      greeting: greetingScreen,
      form: formScreen,
      success: successScreen,
      info: infoScreen
    };

    function setScreen(screenName, options) {
      if (!screens[screenName]) return;
      if (screenName !== 'greeting') {
        cancelTypingTimer();
        setTypingState(false);
      }
      currentScreen = screenName;
      panel.setAttribute('data-screen', screenName);
      Object.keys(screens).forEach(function (key) {
        screens[key].classList.toggle('is-active', key === screenName);
      });
      if (screenName !== 'form') {
        formAlert.hidden = true;
      }
      const opts = options || {};
      if (opts.focusTarget && typeof opts.focusTarget.focus === 'function') {
        window.setTimeout(function () {
          if (isOpen && currentScreen === screenName) {
            opts.focusTarget.focus();
          }
        }, 60);
      }
    }

    function setFieldError(fieldObj, message) {
      if (message) {
        fieldObj.wrap.classList.add('is-invalid');
        fieldObj.errorSpan.textContent = message;
        fieldObj.control.setAttribute('aria-invalid', 'true');
      } else {
        fieldObj.wrap.classList.remove('is-invalid');
        fieldObj.errorSpan.textContent = '';
        fieldObj.control.removeAttribute('aria-invalid');
      }
    }

    function clearFormErrors() {
      setFieldError(nameField, '');
      setFieldError(emailField, '');
      setFieldError(msgField, '');
      formAlert.hidden = true;
      formAlert.textContent = '';
    }

    function validateForm() {
      const nameVal = nameInput.value.trim();
      const emailVal = emailInput.value.trim();
      const msgVal = msgInput.value.trim();
      let firstInvalid = null;

      if (!nameVal) {
        setFieldError(nameField, 'Please enter your name.');
        firstInvalid = firstInvalid || nameInput;
      } else {
        setFieldError(nameField, '');
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailVal) {
        setFieldError(emailField, 'Please enter your email address.');
        firstInvalid = firstInvalid || emailInput;
      } else if (!emailRegex.test(emailVal)) {
        setFieldError(emailField, 'Please enter a valid email address.');
        firstInvalid = firstInvalid || emailInput;
      } else {
        setFieldError(emailField, '');
      }

      if (!msgVal) {
        setFieldError(msgField, 'Please write a short message.');
        firstInvalid = firstInvalid || msgInput;
      } else {
        setFieldError(msgField, '');
      }

      if (firstInvalid && typeof firstInvalid.focus === 'function') {
        firstInvalid.focus();
      }
      return !firstInvalid;
    }

    function setLoadingState(loading) {
      isSubmitting = loading;
      submitBtn.disabled = loading;
      submitBtn.classList.toggle('is-loading', loading);
      submitLabel.textContent = loading ? 'Sending...' : 'Send Message';
    }

    [nameField, emailField, msgField].forEach(function (fieldObj) {
      fieldObj.control.addEventListener('input', function () {
        markInteracted();
        if (fieldObj.wrap.classList.contains('is-invalid')) {
          setFieldError(fieldObj, '');
        }
        if (!formAlert.hidden) {
          formAlert.hidden = true;
        }
      });
    });

    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      markInteracted();
      if (isSubmitting) return;
      formAlert.hidden = true;

      if (!validateForm()) return;

      const payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        message: msgInput.value.trim(),
        page: window.location && window.location.pathname ? window.location.pathname : ''
      };

      setLoadingState(true);

      // Fallback: use mailto if Formspree ID is not set (only reached if Tawk.to was blocked)
      if (!FORMSPREE_ID || FORMSPREE_ID === 'YOUR_FORM_ID') {
        var subject = encodeURIComponent('Portfolio Question from ' + payload.name);
        var body = encodeURIComponent(
          'Name: ' + payload.name + '\nEmail: ' + payload.email + '\nPage: ' + payload.page + '\n\n' + payload.message
        );
        window.location.href = 'mailto:' + FALLBACK_EMAIL + '?subject=' + subject + '&body=' + body;
        window.setTimeout(function () {
          setLoadingState(false);
          formEl.reset();
          clearFormErrors();
          if (soundEnabled) playSoftChime();
          setScreen('success', { focusTarget: backHomeBtn });
        }, 450);
        return;
      }

      fetch('https://formspree.io/f/' + encodeURIComponent(FORMSPREE_ID), {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })
        .then(function (response) {
          if (!response.ok) {
            return response
              .json()
              .catch(function () {
                return {};
              })
              .then(function (data) {
                const errMsg =
                  (data && Array.isArray(data.errors) && data.errors[0] && data.errors[0].message) ||
                  'Could not send message. Please try again.';
                throw new Error(errMsg);
              });
          }
          setLoadingState(false);
          formEl.reset();
          clearFormErrors();
          if (soundEnabled) playSoftChime();
          setScreen('success', { focusTarget: backHomeBtn });
        })
        .catch(function (err) {
          setLoadingState(false);
          formAlert.textContent =
            (err && err.message) || 'Unable to send right now. Please try WhatsApp below.';
          formAlert.hidden = false;
        });
    });

    function clearBadge() {
      if (badgeRead) return;
      badgeRead = true;
      badge.classList.add('is-hidden');
      writeSessionFlag(WIDGET_CONFIG.storageBadgeKey, true);
    }

    function cancelAutoOpen() {
      if (autoOpenTimer !== null) {
        window.clearTimeout(autoOpenTimer);
        autoOpenTimer = null;
      }
    }

    function updateLauncherAria() {
      launcher.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      launcher.setAttribute(
        'aria-label',
        isOpen ? 'Close chat with Noushad' : 'Open chat with Noushad'
      );
    }

    function openPanel(options) {
      const opts = options || {};
      cancelTypingTimer();
      if (!opts.keepBadge) {
        clearBadge();
      }
      if (opts.screen) {
        setScreen(opts.screen);
      }

      if (opts.withTyping && currentScreen === 'greeting') {
        setTypingState(true);
        typingTimer = window.setTimeout(function () {
          typingTimer = null;
          if (!isOpen || currentScreen !== 'greeting') return;
          setTypingState(false);
          if (soundEnabled) playSoftChime();
        }, WIDGET_CONFIG.typingDurationMs);
      } else {
        setTypingState(false);
      }

      isOpen = true;
      trapFocusActive = Boolean(opts.trapFocus);
      root.classList.add('is-panel-open');
      panel.classList.add('is-open');
      panel.setAttribute('aria-hidden', 'false');
      panel.setAttribute('aria-modal', trapFocusActive ? 'true' : 'false');
      updateLauncherAria();

      if (opts.focusTarget && typeof opts.focusTarget.focus === 'function') {
        window.setTimeout(function () {
          if (isOpen) {
            opts.focusTarget.focus();
          }
        }, 60);
      }
    }

    function closePanel(options) {
      const opts = options || {};
      cancelAutoOpen();
      cancelTypingTimer();
      setTypingState(false);
      isOpen = false;
      trapFocusActive = false;
      root.classList.remove('is-panel-open');
      panel.classList.remove('is-open');
      panel.setAttribute('aria-hidden', 'true');
      panel.setAttribute('aria-modal', 'false');
      updateLauncherAria();

      if (opts.persistSession !== false) {
        sessionClosed = true;
        writeSessionFlag(WIDGET_CONFIG.storageClosedKey, true);
      }
    }

    function handleExplicitClose(e) {
      if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation();
      }
      markInteracted();
      clearBadge();
      closePanel({ persistSession: true });
      launcher.focus();
    }

    function getDefaultFocusForScreen(screenName) {
      if (screenName === 'form') return nameInput;
      if (screenName === 'info') return infoScreen.querySelector('.cw-link-btn');
      if (screenName === 'success') return backHomeBtn;
      return repliesWrap.querySelector('.cw-quick-btn');
    }

    function togglePanel() {
      markInteracted();
      cancelAutoOpen();
      clearBadge();
      if (isOpen) {
        closePanel({ persistSession: true });
      } else {
        const targetScreen = currentScreen === 'success' ? 'greeting' : currentScreen;
        openPanel({
          keepBadge: false,
          screen: targetScreen,
          withTyping: false,
          trapFocus: true,
          focusTarget: getDefaultFocusForScreen(targetScreen)
        });
      }
    }

    /* ── Focus Trapping Within Open Active Screen ─────────────────────────── */
    function isInside(container, node) {
      let cur = node;
      while (cur) {
        if (cur === container) return true;
        cur = cur.parentNode;
      }
      return false;
    }

    function getPanelFocusables() {
      const activeScreen = screens[currentScreen];
      if (!activeScreen) return [];
      const candidates = activeScreen.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      return Array.prototype.filter.call(candidates, function (el) {
        if (el.hidden) return false;
        if (isTyping && isInside(repliesWrap, el)) return false;
        return true;
      });
    }

    panel.addEventListener('focusin', function () {
      if (!isOpen) return;
      trapFocusActive = true;
      panel.setAttribute('aria-modal', 'true');
    });

    /* ── Event Bindings ───────────────────────────────────────────────────── */
    launcher.addEventListener('click', togglePanel);
    herePill.addEventListener('click', togglePanel);

    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;

      // Close on Esc if no fullscreen overlay/modal is covering the page
      if (e.key === 'Escape') {
        if (checkObscuredState()) return;
        markInteracted();
        clearBadge();
        closePanel({ persistSession: true });
        launcher.focus();
        return;
      }

      // Focus trap within the open dialog when user navigated into or opened it
      if (e.key === 'Tab' && (trapFocusActive || isInside(panel, document.activeElement))) {
        const focusables = getPanelFocusables();
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement;

        if (e.shiftKey) {
          if (current === first || !isInside(panel, current)) {
            e.preventDefault();
            last.focus();
          }
        } else if (current === last || !isInside(panel, current)) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    /* ── 3-Second Proactive Greeting Pop-Up (With 1s Typing Indicator) ────── */
    if (!sessionClosed) {
      autoOpenTimer = window.setTimeout(function () {
        autoOpenTimer = null;
        if (!sessionClosed && !isOpen) {
          openPanel({
            keepBadge: !badgeRead,
            screen: 'greeting',
            withTyping: true,
            trapFocus: false
          });
        }
      }, WIDGET_CONFIG.autoOpenDelayMs);
    }

    /* ── Public API ───────────────────────────────────────────────────────── */
    window.NoushadChatWidget = {
      open: function (screen) {
        markInteracted();
        const targetScreen = screen || 'greeting';
        openPanel({
          keepBadge: false,
          screen: targetScreen,
          withTyping: false,
          trapFocus: true,
          focusTarget: getDefaultFocusForScreen(targetScreen)
        });
      },
      close: function () {
        markInteracted();
        closePanel({ persistSession: true });
      },
      openLiveChat: function () {
        openLiveChat();
      },
      toggle: togglePanel,
      setScreen: setScreen,
      setSoundEnabled: function (enabled) {
        soundEnabled = Boolean(enabled);
        writeLocalFlag(WIDGET_CONFIG.storageSoundKey, soundEnabled);
        syncSoundButtons();
      },
      setTheme: function (theme) {
        if (theme === 'dark' || theme === 'light') {
          manualThemeOverride = theme;
        } else {
          manualThemeOverride = null;
        }
        syncOverlayWidgetTheme();
      },
      resetSession: function () {
        sessionClosed = false;
        badgeRead = false;
        hasInteracted = false;
        writeSessionFlag(WIDGET_CONFIG.storageClosedKey, false);
        writeSessionFlag(WIDGET_CONFIG.storageBadgeKey, false);
        badge.classList.remove('is-hidden');
        setScreen('greeting');
        if (!bounceInterval) {
          bounceInterval = window.setInterval(triggerSoftBounce, WIDGET_CONFIG.bounceIntervalMs);
        }
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initContactWidget, { once: true });
  } else {
    initContactWidget();
  }
})();
