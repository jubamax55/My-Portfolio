/**
 * Healthcare Management System — Standalone Case Study Scripts
 * Pure Vanilla JS: Theme Toggle, Navbar, Scroll Reveal, Count-Up Stats,
 * Tech Stack Bar Animations, and Architecture Tooltip Accessibility
 */
(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ============================================================
     1. DARK / LIGHT THEME TOGGLE (Persisted via localStorage)
     ============================================================ */
  const THEME_KEY = 'hc-case-study-theme';
  const themeToggle = document.getElementById('hcThemeToggle');
  const rootEl = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) {
      rootEl.setAttribute('data-theme', 'dark');
    } else {
      rootEl.removeAttribute('data-theme');
    }

    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.innerHTML = isDark
        ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>'
        : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
    }

    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#050914' : '#0f172a');
    }
  }

  // Restore saved preference (defaults cleanly to Light matching portfolio)
  const savedTheme = (function () {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch (_) {
      return null;
    }
  })();
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      const nextTheme = rootEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      try {
        localStorage.setItem(THEME_KEY, nextTheme);
      } catch (_) {
        // Ignore storage errors in restricted environments
      }
    });
  }

  /* ============================================================
     2. NAVBAR SCROLL STATE & MOBILE MENU DRAWER
     ============================================================ */
  const navbar = document.getElementById('hcNavbar');
  const menuToggle = document.getElementById('hcMenuToggle');
  const navMenu = document.getElementById('hcNavMenu');
  const scrollTopBtn = document.getElementById('hcScrollTop');

  function handleScrollUI() {
    const y = window.scrollY || 0;
    if (navbar) navbar.classList.toggle('scrolled', y > 24);
    if (scrollTopBtn) scrollTopBtn.classList.toggle('visible', y > 320);
  }

  window.addEventListener('scroll', handleScrollUI, { passive: true });
  handleScrollUI();

  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      const isOpen = navMenu.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.innerHTML = isOpen
        ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'
        : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    });

    navMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        navMenu.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
      });
    });

    document.addEventListener('click', function (e) {
      if (navMenu.classList.contains('open') && !navMenu.contains(e.target) && e.target !== menuToggle) {
        navMenu.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
      }
    });
  }

  /* ============================================================
     3. SMOOTH SCROLLING WITH FIXED HEADER OFFSET
     ============================================================ */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;

      e.preventDefault();
      const headerHeight = navbar ? navbar.offsetHeight + 16 : 80;
      const topPos = targetEl.getBoundingClientRect().top + window.scrollY - headerHeight;
      window.scrollTo({
        top: Math.max(0, topPos),
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });
    });
  });

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', function () {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });
    });
  }

  /* ============================================================
     4. SCROLL-REVEAL ANIMATIONS (IntersectionObserver)
     ============================================================ */
  const revealEls = document.querySelectorAll('.hc-reveal');

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) {
      el.classList.add('is-visible');
    });
  } else {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const delay = Number(el.getAttribute('data-delay') || 0);
          if (delay > 0) {
            el.style.transitionDelay = delay + 'ms';
          }
          el.classList.add('is-visible');
          observer.unobserve(el);
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ============================================================
     5. ANIMATED COUNT-UP STATS
     ============================================================ */
  const statNums = document.querySelectorAll('.hc-stat-num[data-target]');

  function formatStatValue(val, decimals, suffix) {
    if (decimals > 0) {
      return val.toFixed(decimals) + suffix;
    }
    return Math.round(val).toLocaleString('en-US') + suffix;
  }

  function animateStat(el) {
    const target = parseFloat(el.getAttribute('data-target') || '0');
    const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    const suffix = el.getAttribute('data-suffix') || '';

    if (prefersReducedMotion) {
      el.textContent = formatStatValue(target, decimals, suffix);
      return;
    }

    const duration = 1400;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic curve
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = target * eased;
      el.textContent = formatStatValue(current, decimals, suffix);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = formatStatValue(target, decimals, suffix);
      }
    }

    requestAnimationFrame(step);
  }

  const statsSection = document.getElementById('stats');
  if (statsSection && statNums.length > 0) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      statNums.forEach(animateStat);
    } else {
      let statsAnimated = false;
      const statsObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !statsAnimated) {
              statsAnimated = true;
              statNums.forEach(animateStat);
              observer.unobserve(statsSection);
            }
          });
        },
        { threshold: 0.2 }
      );
      statsObserver.observe(statsSection);
    }
  }

  /* ============================================================
     6. TECH STACK ANIMATED PROGRESS BARS
     ============================================================ */
  const stackSection = document.getElementById('tech-stack');
  const barFills = document.querySelectorAll('.hc-bar-fill[data-width]');

  function fillBars() {
    barFills.forEach(function (bar, index) {
      const pct = bar.getAttribute('data-width') || '0%';
      if (prefersReducedMotion) {
        bar.style.transition = 'none';
        bar.style.width = pct;
      } else {
        setTimeout(function () {
          bar.style.width = pct;
        }, index * 110);
      }
    });
  }

  if (stackSection && barFills.length > 0) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      fillBars();
    } else {
      let barsFilled = false;
      const barObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !barsFilled) {
              barsFilled = true;
              fillBars();
              observer.unobserve(stackSection);
            }
          });
        },
        { threshold: 0.25 }
      );
      barObserver.observe(stackSection);
    }
  }

  /* ============================================================
     7. ARCHITECTURE NODE KEYBOARD ESCAPE DISMISS
     ============================================================ */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.activeElement && document.activeElement.classList.contains('hc-arch-node')) {
      document.activeElement.blur();
    }
  });

  /* ============================================================
     8. INTERACTIVE LIVE DEMO — 4-TAB HOSPITAL DASHBOARD
     ============================================================ */
  const DEMO_STORAGE_KEY = 'hc-hospital-demo-v1';

  const DEMO_DOCTORS = [
    { id: 'doc-1', name: 'Dr. Ariful Hasan', spec: 'Cardiology • Senior Consultant', dept: 'ICU' },
    { id: 'doc-2', name: 'Dr. Farhana Rahman', spec: 'Pediatrics • Lead Specialist', dept: 'Pediatrics' },
    { id: 'doc-3', name: 'Dr. Tariqul Islam', spec: 'Emergency Med • Acute Care', dept: 'Emergency' },
    { id: 'doc-4', name: 'Dr. Nusrat Jahan', spec: 'General Med • OPD Chief', dept: 'General' }
  ];

  const TIME_SLOTS = [
    '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
    '11:30 AM', '02:00 PM', '03:00 PM', '04:30 PM'
  ];

  const WARD_CONFIG = [
    { name: 'ICU', capacity: 12, baseOccupied: 6 },
    { name: 'General', capacity: 36, baseOccupied: 22 },
    { name: 'Emergency', capacity: 16, baseOccupied: 10 },
    { name: 'Pediatrics', capacity: 20, baseOccupied: 9 }
  ];

  function toIsoDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function addDays(base, offset) {
    const copy = new Date(base.getTime());
    copy.setDate(copy.getDate() + offset);
    return copy;
  }

  function createDefaultDemoState() {
    const todayIso = toIsoDate(new Date());
    const tomorrowIso = toIsoDate(addDays(new Date(), 1));

    return {
      patients: [
        { id: 'p-101', mrn: 'MRN-2041', name: 'Rashedul Karim', age: 58, gender: 'Male', department: 'ICU', doctor: 'Dr. Ariful Hasan', status: 'Critical', admitted: true },
        { id: 'p-102', mrn: 'MRN-2042', name: 'Samira Siddiqui', age: 42, gender: 'Female', department: 'General', doctor: 'Dr. Nusrat Jahan', status: 'Stable', admitted: true },
        { id: 'p-103', mrn: 'MRN-2043', name: 'Tanvir Ahmed', age: 31, gender: 'Male', department: 'Emergency', doctor: 'Dr. Tariqul Islam', status: 'Monitoring', admitted: true },
        { id: 'p-104', mrn: 'MRN-2044', name: 'Zoya Tasnim', age: 7, gender: 'Female', department: 'Pediatrics', doctor: 'Dr. Farhana Rahman', status: 'Stable', admitted: true },
        { id: 'p-105', mrn: 'MRN-2045', name: 'Mahmudul Haque', age: 64, gender: 'Male', department: 'ICU', doctor: 'Dr. Ariful Hasan', status: 'Monitoring', admitted: true },
        { id: 'p-106', mrn: 'MRN-2046', name: 'Nusrat Yasmin', age: 27, gender: 'Female', department: 'Emergency', doctor: 'Dr. Tariqul Islam', status: 'Critical', admitted: true },
        { id: 'p-107', mrn: 'MRN-2047', name: 'Kamrul Hasan', age: 49, gender: 'Male', department: 'General', doctor: 'Dr. Nusrat Jahan', status: 'Stable', admitted: false },
        { id: 'p-108', mrn: 'MRN-2048', name: 'Anika Tabassum', age: 11, gender: 'Female', department: 'Pediatrics', doctor: 'Dr. Farhana Rahman', status: 'Stable', admitted: false }
      ],
      appointments: [
        { id: 'a-301', patientName: 'Kamrul Hasan', doctorId: 'doc-1', doctorName: 'Dr. Ariful Hasan', date: todayIso, timeSlot: '09:30 AM', reason: 'Post-stent ECG checkup' },
        { id: 'a-302', patientName: 'Nafisa Alam', doctorId: 'doc-1', doctorName: 'Dr. Ariful Hasan', date: todayIso, timeSlot: '11:30 AM', reason: 'Hypertension review' },
        { id: 'a-303', patientName: 'Anika Tabassum', doctorId: 'doc-2', doctorName: 'Dr. Farhana Rahman', date: todayIso, timeSlot: '10:00 AM', reason: 'Pediatric immunization' },
        { id: 'a-304', patientName: 'Farhan Sadik', doctorId: 'doc-4', doctorName: 'Dr. Nusrat Jahan', date: tomorrowIso, timeSlot: '02:00 PM', reason: 'Annual metabolic panel' }
      ],
      nextMrnNum: 2049
    };
  }

  function loadDemoState() {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.appointments)) {
          return parsed;
        }
      }
    } catch (_) {
      // Ignore corrupt storage and fall back cleanly
    }
    const fresh = createDefaultDemoState();
    saveDemoState(fresh);
    return fresh;
  }

  function saveDemoState(stateObj) {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(stateObj));
    } catch (_) {
      // Ignore storage quota / private-mode restrictions
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ── Shared Toast Notification Helper ── */
  const toastContainer = document.getElementById('hcToastContainer');

  function showToast(message, type) {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    const variant = type === 'error' ? 'is-error' : (type === 'info' ? 'is-info' : 'is-success');
    const icon = type === 'error'
      ? 'fa-circle-exclamation'
      : (type === 'info' ? 'fa-circle-info' : 'fa-circle-check');
    toast.className = 'hc-toast ' + variant;
    toast.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i><span>' + escapeHtml(message) + '</span>';
    toastContainer.appendChild(toast);

    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.22s ease, transform 0.22s ease';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 240);
    }, 3200);
  }

  /* ── Initialize Dashboard if #demo Exists ── */
  const demoSection = document.getElementById('demo');
  if (demoSection) {
    let demoState = loadDemoState();
    let sortState = { key: 'mrn', dir: 'asc' };
    let pendingDeleteId = null;

    // Ward Occupancy Calculator Helper
    function getWardStats() {
      return WARD_CONFIG.map(function (w) {
        const activeDemoAdmissions = demoState.patients.filter(function (p) {
          return p.admitted && p.department === w.name;
        }).length;
        const occupied = Math.min(w.capacity, w.baseOccupied + activeDemoAdmissions);
        const pct = Math.round((occupied / w.capacity) * 100);
        return {
          name: w.name,
          capacity: w.capacity,
          occupied: occupied,
          available: Math.max(0, w.capacity - occupied),
          pct: pct
        };
      });
    }

    function isWardFull(wardName) {
      const stat = getWardStats().find(function (w) { return w.name === wardName; });
      return stat ? stat.occupied >= stat.capacity : false;
    }

    function updateSummaryMetrics() {
      const pEl = document.getElementById('hcSummaryPatients');
      const aEl = document.getElementById('hcSummaryAppts');
      const bEl = document.getElementById('hcSummaryBeds');
      if (pEl) pEl.textContent = String(demoState.patients.length);
      if (aEl) aEl.textContent = String(demoState.appointments.length);
      if (bEl) {
        const stats = getWardStats();
        const occ = stats.reduce(function (sum, w) { return sum + w.occupied; }, 0);
        const cap = stats.reduce(function (sum, w) { return sum + w.capacity; }, 0);
        bEl.textContent = Math.round((occ / cap) * 100) + '%';
      }
    }

    /* ── Tab Switching ── */
    const tabBtns = document.querySelectorAll('.hc-tab-btn[data-tab]');
    const tabPanels = {
      patients: document.getElementById('hcPanelPatients'),
      appointments: document.getElementById('hcPanelAppointments'),
      vitals: document.getElementById('hcPanelVitals'),
      beds: document.getElementById('hcPanelBeds')
    };

    function activateTab(tabName) {
      tabBtns.forEach(function (btn) {
        const isMatch = btn.getAttribute('data-tab') === tabName;
        btn.classList.toggle('active', isMatch);
        btn.setAttribute('aria-selected', String(isMatch));
      });
      Object.keys(tabPanels).forEach(function (key) {
        const panel = tabPanels[key];
        if (!panel) return;
        const show = key === tabName;
        panel.classList.toggle('active', show);
        panel.hidden = !show;
      });
      if (tabName === 'vitals') {
        resizeEcgCanvas();
      }
    }

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateTab(btn.getAttribute('data-tab'));
      });
    });

    /* ============================================================
       TAB 1: PATIENT RECORDS (Search, Filter, Sort, CRUD Modals)
       ============================================================ */
    const searchInput = document.getElementById('hcPatientSearch');
    const deptFilter = document.getElementById('hcFilterDept');
    const statusFilter = document.getElementById('hcFilterStatus');
    const patientTbody = document.getElementById('hcPatientTbody');
    const patientEmpty = document.getElementById('hcPatientEmpty');
    const sortBtns = document.querySelectorAll('.hc-sort-btn[data-sort]');

    function getStatusClass(status) {
      if (status === 'Critical') return 'hc-status-critical';
      if (status === 'Monitoring') return 'hc-status-monitoring';
      return 'hc-status-stable';
    }

    function renderPatientsTable() {
      if (!patientTbody) return;
      const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const dept = deptFilter ? deptFilter.value : 'all';
      const status = statusFilter ? statusFilter.value : 'all';

      const filtered = demoState.patients.filter(function (p) {
        const matchesQuery = !query ||
          p.name.toLowerCase().includes(query) ||
          p.mrn.toLowerCase().includes(query) ||
          p.doctor.toLowerCase().includes(query);
        const matchesDept = dept === 'all' || p.department === dept;
        const matchesStatus = status === 'all' || p.status === status;
        return matchesQuery && matchesDept && matchesStatus;
      });

      filtered.sort(function (a, b) {
        const key = sortState.key;
        let cmp = 0;
        if (key === 'age') {
          cmp = a.age - b.age;
        } else {
          cmp = String(a[key]).localeCompare(String(b[key]));
        }
        return sortState.dir === 'asc' ? cmp : -cmp;
      });

      sortBtns.forEach(function (btn) {
        const active = btn.getAttribute('data-sort') === sortState.key;
        btn.classList.toggle('is-active', active);
        const icon = btn.querySelector('i');
        if (icon) {
          icon.className = active
            ? (sortState.dir === 'asc' ? 'fa-solid fa-sort-up' : 'fa-solid fa-sort-down')
            : 'fa-solid fa-sort';
        }
      });

      if (filtered.length === 0) {
        patientTbody.innerHTML = '';
        if (patientEmpty) patientEmpty.hidden = false;
        return;
      }
      if (patientEmpty) patientEmpty.hidden = true;

      patientTbody.innerHTML = filtered.map(function (p) {
        const bedLabel = p.admitted ? 'Admitted' : 'Outpatient';
        return (
          '<tr>' +
          '<td><span class="hc-mrn-code">' + escapeHtml(p.mrn) + '</span></td>' +
          '<td><strong>' + escapeHtml(p.name) + '</strong></td>' +
          '<td>' + escapeHtml(p.age) + ' &bull; ' + escapeHtml(p.gender) + '</td>' +
          '<td>' + escapeHtml(p.department) + '</td>' +
          '<td>' + escapeHtml(p.doctor) + '</td>' +
          '<td><span class="hc-status-pill ' + getStatusClass(p.status) + '">' + escapeHtml(p.status) + '</span></td>' +
          '<td><button type="button" class="hc-bed-chip ' + (p.admitted ? 'is-admitted' : '') + '" data-toggle-bed="' + escapeHtml(p.id) + '" title="Toggle ward admission">' + bedLabel + '</button></td>' +
          '<td><div class="hc-row-actions">' +
          '<button type="button" class="hc-icon-btn" data-edit-patient="' + escapeHtml(p.id) + '" aria-label="Edit ' + escapeHtml(p.name) + '"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>' +
          '<button type="button" class="hc-icon-btn hc-icon-btn-del" data-delete-patient="' + escapeHtml(p.id) + '" aria-label="Delete ' + escapeHtml(p.name) + '"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>' +
          '</div></td>' +
          '</tr>'
        );
      }).join('');
    }

    sortBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const col = btn.getAttribute('data-sort');
        if (sortState.key === col) {
          sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
        } else {
          sortState.key = col;
          sortState.dir = 'asc';
        }
        renderPatientsTable();
      });
    });

    if (searchInput) searchInput.addEventListener('input', renderPatientsTable);
    if (deptFilter) deptFilter.addEventListener('change', renderPatientsTable);
    if (statusFilter) statusFilter.addEventListener('change', renderPatientsTable);

    // Toggle admission directly or from Bed tab
    function togglePatientAdmission(patientId) {
      const patient = demoState.patients.find(function (p) { return p.id === patientId; });
      if (!patient) return;
      if (!patient.admitted && isWardFull(patient.department)) {
        showToast(patient.department + ' ward is at full capacity! Discharge a bed first.', 'error');
        return;
      }
      patient.admitted = !patient.admitted;
      saveDemoState(demoState);
      syncAllViews();
      showToast(
        patient.name + (patient.admitted ? ' admitted to ' + patient.department + ' ward.' : ' discharged from ' + patient.department + ' ward.'),
        patient.admitted ? 'info' : 'success'
      );
    }

    // Add/Edit Modal Controls
    const patientModal = document.getElementById('hcPatientModal');
    const patientModalTitle = document.getElementById('hcPatientModalTitle');
    const patientForm = document.getElementById('hcPatientForm');
    const editIdInput = document.getElementById('hcEditPatientId');
    const formName = document.getElementById('hcFormName');
    const formAge = document.getElementById('hcFormAge');
    const formGender = document.getElementById('hcFormGender');
    const formDept = document.getElementById('hcFormDept');
    const formDoctor = document.getElementById('hcFormDoctor');
    const formStatus = document.getElementById('hcFormStatus');
    const formAdmitted = document.getElementById('hcFormAdmitted');
    const errName = document.getElementById('hcErrName');
    const errAge = document.getElementById('hcErrAge');
    const errAdmit = document.getElementById('hcErrAdmit');

    function clearFormErrors() {
      if (errName) errName.textContent = '';
      if (errAge) errAge.textContent = '';
      if (errAdmit) errAdmit.textContent = '';
    }

    function openPatientModal(patient) {
      if (!patientModal) return;
      clearFormErrors();
      if (patient) {
        if (patientModalTitle) patientModalTitle.textContent = 'Edit Patient Record (' + patient.mrn + ')';
        editIdInput.value = patient.id;
        formName.value = patient.name;
        formAge.value = String(patient.age);
        formGender.value = patient.gender;
        formDept.value = patient.department;
        formDoctor.value = patient.doctor;
        formStatus.value = patient.status;
        formAdmitted.checked = Boolean(patient.admitted);
      } else {
        if (patientModalTitle) patientModalTitle.textContent = 'Add New Patient';
        editIdInput.value = '';
        patientForm.reset();
        formAdmitted.checked = true;
      }
      patientModal.classList.add('open');
      patientModal.setAttribute('aria-hidden', 'false');
      setTimeout(function () { formName.focus(); }, 60);
    }

    function closePatientModal() {
      if (!patientModal) return;
      patientModal.classList.remove('open');
      patientModal.setAttribute('aria-hidden', 'true');
    }

    const addPatientBtn = document.getElementById('hcAddPatientBtn');
    const closeModalBtn = document.getElementById('hcClosePatientModal');
    const cancelModalBtn = document.getElementById('hcCancelPatientModal');
    if (addPatientBtn) addPatientBtn.addEventListener('click', function () { openPatientModal(null); });
    if (closeModalBtn) closeModalBtn.addEventListener('click', closePatientModal);
    if (cancelModalBtn) cancelModalBtn.addEventListener('click', closePatientModal);
    if (patientModal) {
      patientModal.addEventListener('click', function (e) {
        if (e.target === patientModal) closePatientModal();
      });
    }

    if (patientForm) {
      patientForm.addEventListener('submit', function (e) {
        e.preventDefault();
        clearFormErrors();
        const nameVal = formName.value.trim();
        const ageNum = Number(formAge.value);
        const deptVal = formDept.value;
        const admitVal = formAdmitted.checked;
        let hasErr = false;

        if (nameVal.length < 2) {
          errName.textContent = 'Enter a valid full name (min 2 characters).';
          hasErr = true;
        }
        if (formAge.value === '' || Number.isNaN(ageNum) || !Number.isInteger(ageNum) || ageNum < 0 || ageNum > 120) {
          errAge.textContent = 'Age must be a whole number between 0 and 120.';
          hasErr = true;
        }

        const editingId = editIdInput.value;
        const existing = editingId
          ? demoState.patients.find(function (p) { return p.id === editingId; })
          : null;

        // Validate capacity if newly occupying a bed in target ward
        const occupiesNewBedInDept = admitVal && (!existing || !existing.admitted || existing.department !== deptVal);
        if (!hasErr && occupiesNewBedInDept && isWardFull(deptVal)) {
          errAdmit.textContent = deptVal + ' ward has reached full capacity. Uncheck admit or pick another ward.';
          hasErr = true;
        }

        if (hasErr) return;

        if (existing) {
          existing.name = nameVal;
          existing.age = ageNum;
          existing.gender = formGender.value;
          existing.department = deptVal;
          existing.doctor = formDoctor.value;
          existing.status = formStatus.value;
          existing.admitted = admitVal;
          showToast('Updated record for ' + existing.name + '.', 'success');
        } else {
          const newRecord = {
            id: 'p-' + Date.now(),
            mrn: 'MRN-' + String(demoState.nextMrnNum++),
            name: nameVal,
            age: ageNum,
            gender: formGender.value,
            department: deptVal,
            doctor: formDoctor.value,
            status: formStatus.value,
            admitted: admitVal
          };
          demoState.patients.unshift(newRecord);
          showToast('Added ' + newRecord.name + ' (' + newRecord.mrn + ').', 'success');
        }

        saveDemoState(demoState);
        closePatientModal();
        syncAllViews();
      });
    }

    // Delete Modal Controls
    const deleteModal = document.getElementById('hcDeleteModal');
    const deleteTargetName = document.getElementById('hcDeleteTargetName');
    const closeDeleteBtn = document.getElementById('hcCloseDeleteModal');
    const cancelDeleteBtn = document.getElementById('hcCancelDeleteBtn');
    const confirmDeleteBtn = document.getElementById('hcConfirmDeleteBtn');

    function openDeleteModal(patient) {
      if (!deleteModal || !patient) return;
      pendingDeleteId = patient.id;
      if (deleteTargetName) deleteTargetName.textContent = patient.name + ' (' + patient.mrn + ')';
      deleteModal.classList.add('open');
      deleteModal.setAttribute('aria-hidden', 'false');
    }

    function closeDeleteModal() {
      if (!deleteModal) return;
      pendingDeleteId = null;
      deleteModal.classList.remove('open');
      deleteModal.setAttribute('aria-hidden', 'true');
    }

    if (closeDeleteBtn) closeDeleteBtn.addEventListener('click', closeDeleteModal);
    if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    if (deleteModal) {
      deleteModal.addEventListener('click', function (e) {
        if (e.target === deleteModal) closeDeleteModal();
      });
    }

    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', function () {
        if (!pendingDeleteId) return;
        const target = demoState.patients.find(function (p) { return p.id === pendingDeleteId; });
        demoState.patients = demoState.patients.filter(function (p) { return p.id !== pendingDeleteId; });
        saveDemoState(demoState);
        closeDeleteModal();
        syncAllViews();
        if (target) showToast('Removed record for ' + target.name + '.', 'info');
      });
    }

    if (patientTbody) {
      patientTbody.addEventListener('click', function (e) {
        const editBtn = e.target.closest('[data-edit-patient]');
        if (editBtn) {
          const pat = demoState.patients.find(function (p) { return p.id === editBtn.getAttribute('data-edit-patient'); });
          openPatientModal(pat);
          return;
        }
        const delBtn = e.target.closest('[data-delete-patient]');
        if (delBtn) {
          const pat = demoState.patients.find(function (p) { return p.id === delBtn.getAttribute('data-delete-patient'); });
          openDeleteModal(pat);
          return;
        }
        const bedBtn = e.target.closest('[data-toggle-bed]');
        if (bedBtn) {
          togglePatientAdmission(bedBtn.getAttribute('data-toggle-bed'));
        }
      });
    }

    /* ============================================================
       TAB 2: APPOINTMENT BOOKING (Physician Calendar & Conflict Detection)
       ============================================================ */
    const docSelectorEl = document.getElementById('hcDocSelector');
    const dateStripEl = document.getElementById('hcDateStrip');
    const datePickerEl = document.getElementById('hcApptDateInput');
    const slotGridEl = document.getElementById('hcSlotGrid');
    const apptFormEl = document.getElementById('hcApptForm');
    const apptPatientEl = document.getElementById('hcApptPatient');
    const apptReasonEl = document.getElementById('hcApptReason');
    const bookingAlertEl = document.getElementById('hcBookingAlert');
    const bookingAlertText = document.getElementById('hcBookingAlertText');
    const apptListEl = document.getElementById('hcApptList');
    const apptCountBadge = document.getElementById('hcApptCountBadge');

    let selectedDocId = DEMO_DOCTORS[0].id;
    let selectedDate = toIsoDate(new Date());
    let selectedSlot = '10:00 AM';

    function hideBookingAlert() {
      if (bookingAlertEl) bookingAlertEl.hidden = true;
    }

    function showBookingAlert(msg) {
      if (!bookingAlertEl || !bookingAlertText) return;
      bookingAlertText.textContent = msg;
      bookingAlertEl.hidden = false;
    }

    function renderDoctorsGrid() {
      if (!docSelectorEl) return;
      docSelectorEl.innerHTML = DEMO_DOCTORS.map(function (doc) {
        const isAct = doc.id === selectedDocId;
        return (
          '<button type="button" class="hc-doc-card ' + (isAct ? 'active' : '') + '" data-doc-id="' + doc.id + '">' +
          '<span class="hc-doc-name">' + escapeHtml(doc.name) + '</span>' +
          '<span class="hc-doc-spec">' + escapeHtml(doc.spec) + '</span>' +
          '</button>'
        );
      }).join('');
    }

    function renderDateStrip() {
      if (datePickerEl) datePickerEl.value = selectedDate;
      if (!dateStripEl) return;
      const base = new Date();
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      let html = '';
      for (let i = 0; i < 5; i++) {
        const d = addDays(base, i);
        const iso = toIsoDate(d);
        const isAct = iso === selectedDate;
        const label = i === 0 ? 'Today' : dayNames[d.getDay()];
        html +=
          '<button type="button" class="hc-date-chip ' + (isAct ? 'active' : '') + '" data-date="' + iso + '">' +
          '<small>' + label + '</small>' +
          '<strong>' + d.getDate() + ' ' + monthNames[d.getMonth()] + '</strong>' +
          '</button>';
      }
      dateStripEl.innerHTML = html;
    }

    function findConflict(docId, dateIso, timeSlot) {
      return demoState.appointments.find(function (a) {
        return a.doctorId === docId && a.date === dateIso && a.timeSlot === timeSlot;
      });
    }

    function renderSlotGrid() {
      if (!slotGridEl) return;
      slotGridEl.innerHTML = TIME_SLOTS.map(function (slot) {
        const conflict = findConflict(selectedDocId, selectedDate, slot);
        const isSel = slot === selectedSlot;
        const cls = 'hc-slot-btn' + (conflict ? ' is-booked' : '') + (isSel ? ' selected' : '');
        const subLabel = conflict ? 'Booked' : 'Open';
        return (
          '<button type="button" class="' + cls + '" data-slot="' + slot + '">' +
          '<span>' + slot + '</span>' +
          '<small>' + subLabel + '</small>' +
          '</button>'
        );
      }).join('');
    }

    function renderAppointmentsList() {
      if (!apptListEl) return;
      if (apptCountBadge) {
        apptCountBadge.textContent = demoState.appointments.length + (demoState.appointments.length === 1 ? ' booking' : ' bookings');
      }
      if (demoState.appointments.length === 0) {
        apptListEl.innerHTML = '<p style="font-size:13px;color:var(--hc-text-soft);margin:8px 0;">No appointments scheduled yet.</p>';
        return;
      }

      const sortedAppts = demoState.appointments.slice().sort(function (a, b) {
        return (a.date + a.timeSlot).localeCompare(b.date + b.timeSlot);
      });

      apptListEl.innerHTML = sortedAppts.map(function (a) {
        return (
          '<div class="hc-appt-item">' +
          '<div>' +
          '<strong>' + escapeHtml(a.patientName) + '</strong>' +
          '<span>' + escapeHtml(a.doctorName) + ' &bull; ' + escapeHtml(a.reason) + '</span>' +
          '<small>' + escapeHtml(a.date) + ' &bull; ' + escapeHtml(a.timeSlot) + '</small>' +
          '</div>' +
          '<button type="button" class="hc-icon-btn hc-icon-btn-del" data-cancel-appt="' + escapeHtml(a.id) + '" aria-label="Cancel appointment for ' + escapeHtml(a.patientName) + '">' +
          '<i class="fa-solid fa-xmark" aria-hidden="true"></i>' +
          '</button>' +
          '</div>'
        );
      }).join('');
    }

    if (docSelectorEl) {
      docSelectorEl.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-doc-id]');
        if (!btn) return;
        selectedDocId = btn.getAttribute('data-doc-id');
        hideBookingAlert();
        renderDoctorsGrid();
        renderSlotGrid();
      });
    }

    if (dateStripEl) {
      dateStripEl.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-date]');
        if (!btn) return;
        selectedDate = btn.getAttribute('data-date');
        hideBookingAlert();
        renderDateStrip();
        renderSlotGrid();
      });
    }

    if (datePickerEl) {
      datePickerEl.addEventListener('change', function () {
        if (!datePickerEl.value) return;
        selectedDate = datePickerEl.value;
        hideBookingAlert();
        renderDateStrip();
        renderSlotGrid();
      });
    }

    if (slotGridEl) {
      slotGridEl.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-slot]');
        if (!btn) return;
        selectedSlot = btn.getAttribute('data-slot');
        hideBookingAlert();
        renderSlotGrid();
      });
    }

    if (apptFormEl) {
      apptFormEl.addEventListener('submit', function (e) {
        e.preventDefault();
        hideBookingAlert();

        const patientName = apptPatientEl ? apptPatientEl.value.trim() : '';
        const reasonText = (apptReasonEl ? apptReasonEl.value.trim() : '') || 'Clinical Consultation';
        const docObj = DEMO_DOCTORS.find(function (d) { return d.id === selectedDocId; }) || DEMO_DOCTORS[0];

        if (patientName.length < 2) {
          showBookingAlert('Please enter the patient’s full name before confirming an appointment.');
          return;
        }
        if (!selectedDate || !selectedSlot) {
          showBookingAlert('Please select both a date and a clinic time slot.');
          return;
        }

        // Enforce conflict-safe SQL unique (doctor_id, date, time_slot) guard
        const existingConflict = findConflict(selectedDocId, selectedDate, selectedSlot);
        if (existingConflict) {
          const conflictMsg =
            'Scheduling Conflict: ' + docObj.name + ' is already booked on ' + selectedDate +
            ' at ' + selectedSlot + ' (' + existingConflict.patientName + '). Select an Open green slot.';
          showBookingAlert(conflictMsg);
          showToast('Double-booking blocked for ' + docObj.name + ' at ' + selectedSlot + '.', 'error');
          return;
        }

        demoState.appointments.push({
          id: 'a-' + Date.now(),
          patientName: patientName,
          doctorId: docObj.id,
          doctorName: docObj.name,
          date: selectedDate,
          timeSlot: selectedSlot,
          reason: reasonText
        });
        saveDemoState(demoState);
        if (apptPatientEl) apptPatientEl.value = '';
        if (apptReasonEl) apptReasonEl.value = '';
        syncAllViews();
        showToast('Confirmed: ' + patientName + ' with ' + docObj.name + ' at ' + selectedSlot + '.', 'success');
      });
    }

    if (apptListEl) {
      apptListEl.addEventListener('click', function (e) {
        const cancelBtn = e.target.closest('[data-cancel-appt]');
        if (!cancelBtn) return;
        const apptId = cancelBtn.getAttribute('data-cancel-appt');
        demoState.appointments = demoState.appointments.filter(function (a) { return a.id !== apptId; });
        saveDemoState(demoState);
        hideBookingAlert();
        syncAllViews();
        showToast('Appointment slot released back to calendar.', 'info');
      });
    }

    /* ============================================================
       TAB 3: PATIENT VITALS MONITOR (Live ECG Canvas + Alerts)
       ============================================================ */
    const vitalsSelect = document.getElementById('hcVitalsPatientSelect');
    const presetBtns = document.querySelectorAll('.hc-preset-btn[data-preset]');
    const ecgToggleBtn = document.getElementById('hcEcgToggleBtn');
    const ecgCanvas = document.getElementById('hcEcgCanvas');
    const ecgHudBpm = document.getElementById('hcEcgHudBpm');
    const vitalsBanner = document.getElementById('hcVitalsAlertBanner');
    const vitalsBannerText = document.getElementById('hcVitalsBannerText');

    const tileHr = document.getElementById('hcTileHr');
    const tileSpo2 = document.getElementById('hcTileSpo2');
    const tileBp = document.getElementById('hcTileBp');
    const tileTemp = document.getElementById('hcTileTemp');

    const valHr = document.getElementById('hcValHr');
    const valSpo2 = document.getElementById('hcValSpo2');
    const valBp = document.getElementById('hcValBp');
    const valTemp = document.getElementById('hcValTemp');

    const badgeHr = document.getElementById('hcBadgeHr');
    const badgeSpo2 = document.getElementById('hcBadgeSpo2');
    const badgeBp = document.getElementById('hcBadgeBp');
    const badgeTemp = document.getElementById('hcBadgeTemp');

    let ecgRunning = true;
    let ecgCtx = ecgCanvas ? ecgCanvas.getContext('2d') : null;
    let ecgW = 640;
    let ecgH = 190;
    let sweepX = 0;
    let beatPhase = 0;
    let lastEcgTime = 0;
    let prevDrawY = 95;

    let vitalsBaseline = { bpm: 76, spo2: 98, sys: 118, dia: 76, temp: 36.7 };
    let liveVitals = { bpm: 76, spo2: 98, sys: 118, dia: 76, temp: 36.7 };

    function renderVitalsPatientDropdown() {
      if (!vitalsSelect) return;
      const prevVal = vitalsSelect.value;
      vitalsSelect.innerHTML = demoState.patients.map(function (p) {
        return '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + ' (' + escapeHtml(p.status) + ')</option>';
      }).join('');
      const hasPrev = demoState.patients.some(function (p) { return p.id === prevVal; });
      if (hasPrev) vitalsSelect.value = prevVal;
    }

    function applyConditionPreset(preset) {
      presetBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-preset') === preset);
      });
      if (preset === 'tachycardia') {
        vitalsBaseline = { bpm: 126, spo2: 94, sys: 152, dia: 94, temp: 37.8 };
      } else if (preset === 'hypoxia') {
        vitalsBaseline = { bpm: 108, spo2: 88, sys: 142, dia: 88, temp: 38.9 };
      } else {
        vitalsBaseline = { bpm: 76, spo2: 98, sys: 118, dia: 76, temp: 36.7 };
      }
      liveVitals = Object.assign({}, vitalsBaseline);
      updateVitalsUI();
    }

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyConditionPreset(btn.getAttribute('data-preset'));
      });
    });

    if (vitalsSelect) {
      vitalsSelect.addEventListener('change', function () {
        const selectedPatient = demoState.patients.find(function (p) { return p.id === vitalsSelect.value; });
        if (!selectedPatient) return;
        if (selectedPatient.status === 'Critical') {
          applyConditionPreset('tachycardia');
        } else if (selectedPatient.status === 'Monitoring') {
          presetBtns.forEach(function (b) { b.classList.remove('active'); });
          vitalsBaseline = { bpm: 103, spo2: 94, sys: 138, dia: 86, temp: 37.7 };
          liveVitals = Object.assign({}, vitalsBaseline);
          updateVitalsUI();
        } else {
          applyConditionPreset('normal');
        }
      });
    }

    function setTileState(tile, badge, stateName) {
      if (!tile || !badge) return;
      tile.classList.remove('is-alert-warn', 'is-alert-crit');
      if (stateName === 'crit') {
        tile.classList.add('is-alert-crit');
        badge.textContent = 'Critical';
      } else if (stateName === 'warn') {
        tile.classList.add('is-alert-warn');
        badge.textContent = 'Warning';
      } else {
        badge.textContent = 'Normal';
      }
    }

    function updateVitalsUI() {
      const hrState = (liveVitals.bpm > 115 || liveVitals.bpm < 50) ? 'crit' : ((liveVitals.bpm > 100 || liveVitals.bpm < 60) ? 'warn' : 'ok');
      const spo2State = liveVitals.spo2 <= 90 ? 'crit' : (liveVitals.spo2 < 95 ? 'warn' : 'ok');
      const bpState = (liveVitals.sys >= 150 || liveVitals.sys < 90) ? 'crit' : ((liveVitals.sys > 135 || liveVitals.dia > 85) ? 'warn' : 'ok');
      const tempState = (liveVitals.temp >= 38.4 || liveVitals.temp < 35.5) ? 'crit' : ((liveVitals.temp > 37.5 || liveVitals.temp < 36.1) ? 'warn' : 'ok');

      if (valHr) valHr.innerHTML = Math.round(liveVitals.bpm) + ' <small>BPM</small>';
      if (valSpo2) valSpo2.innerHTML = Math.round(liveVitals.spo2) + ' <small>%</small>';
      if (valBp) valBp.innerHTML = Math.round(liveVitals.sys) + '/' + Math.round(liveVitals.dia) + ' <small>mmHg</small>';
      if (valTemp) valTemp.innerHTML = liveVitals.temp.toFixed(1) + ' <small>&deg;C</small>';
      if (ecgHudBpm) ecgHudBpm.textContent = Math.round(liveVitals.bpm) + ' BPM';

      setTileState(tileHr, badgeHr, hrState);
      setTileState(tileSpo2, badgeSpo2, spo2State);
      setTileState(tileBp, badgeBp, bpState);
      setTileState(tileTemp, badgeTemp, tempState);

      const states = [hrState, spo2State, bpState, tempState];
      if (vitalsBanner && vitalsBannerText) {
        vitalsBanner.classList.remove('is-normal', 'is-warning', 'is-critical');
        if (states.indexOf('crit') !== -1) {
          vitalsBanner.classList.add('is-critical');
          vitalsBannerText.textContent = 'CRITICAL ALERT: Out-of-range telemetry detected — immediate clinician review recommended.';
        } else if (states.indexOf('warn') !== -1) {
          vitalsBanner.classList.add('is-warning');
          vitalsBannerText.textContent = 'WARNING: Parameter trending outside normal baseline limits.';
        } else {
          vitalsBanner.classList.add('is-normal');
          vitalsBannerText.textContent = 'All monitored clinical parameters are within normal healthy range.';
        }
      }
    }

    // Realistic P-QRS-T cardiac waveform function across normalized beat phase [0..1)
    function ecgSample(phase) {
      if (phase > 0.12 && phase < 0.22) {
        return -0.14 * Math.sin(((phase - 0.12) / 0.10) * Math.PI);
      }
      if (phase >= 0.28 && phase < 0.31) {
        return 0.18 * ((phase - 0.28) / 0.03);
      }
      if (phase >= 0.31 && phase < 0.35) {
        return -0.92 * Math.sin(((phase - 0.31) / 0.04) * Math.PI);
      }
      if (phase >= 0.35 && phase < 0.39) {
        return 0.32 * Math.sin(((phase - 0.35) / 0.04) * Math.PI);
      }
      if (phase >= 0.48 && phase < 0.66) {
        return -0.24 * Math.sin(((phase - 0.48) / 0.18) * Math.PI);
      }
      return 0;
    }

    function drawEcgGridBackdrop() {
      if (!ecgCtx) return;
      ecgCtx.fillStyle = '#050914';
      ecgCtx.fillRect(0, 0, ecgW, ecgH);
      ecgCtx.strokeStyle = 'rgba(129, 140, 248, 0.10)';
      ecgCtx.lineWidth = 1;
      for (let gx = 0; gx < ecgW; gx += 28) {
        ecgCtx.beginPath();
        ecgCtx.moveTo(gx, 0);
        ecgCtx.lineTo(gx, ecgH);
        ecgCtx.stroke();
      }
      for (let gy = 0; gy < ecgH; gy += 28) {
        ecgCtx.beginPath();
        ecgCtx.moveTo(0, gy);
        ecgCtx.lineTo(ecgW, gy);
        ecgCtx.stroke();
      }
    }

    function resizeEcgCanvas() {
      if (!ecgCanvas || !ecgCtx) return;
      const rect = ecgCanvas.getBoundingClientRect();
      if (rect.width <= 0) return;
      ecgW = Math.round(rect.width);
      ecgH = 190;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ecgCanvas.width = ecgW * dpr;
      ecgCanvas.height = ecgH * dpr;
      ecgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sweepX = 0;
      prevDrawY = ecgH * 0.56;
      drawEcgGridBackdrop();
    }

    function tickEcg(now) {
      if (ecgRunning && ecgCtx && ecgCanvas.offsetParent !== null) {
        const dt = Math.min(0.05, lastEcgTime ? (now - lastEcgTime) / 1000 : 0.016);
        lastEcgTime = now;

        const speedPxPerSec = 145;
        const stepX = speedPxPerSec * dt;
        const nextX = sweepX + stepX;
        const beatsPerSec = liveVitals.bpm / 60;
        beatPhase = (beatPhase + dt * beatsPerSec) % 1;

        const yMid = ecgH * 0.56;
        const amp = ecgH * 0.36;
        const nextY = yMid + ecgSample(beatPhase) * amp;

        // Clear phosphor sweep gap ahead of beam
        const eraseW = 24;
        ecgCtx.fillStyle = '#050914';
        ecgCtx.fillRect(nextX, 0, eraseW, ecgH);
        ecgCtx.strokeStyle = 'rgba(129, 140, 248, 0.10)';
        ecgCtx.lineWidth = 1;
        const startGridX = Math.floor(nextX / 28) * 28;
        for (let gx = startGridX; gx <= nextX + eraseW; gx += 28) {
          if (gx >= nextX) {
            ecgCtx.beginPath();
            ecgCtx.moveTo(gx, 0);
            ecgCtx.lineTo(gx, ecgH);
            ecgCtx.stroke();
          }
        }
        for (let gy = 0; gy < ecgH; gy += 28) {
          ecgCtx.beginPath();
          ecgCtx.moveTo(nextX, gy);
          ecgCtx.lineTo(nextX + eraseW, gy);
          ecgCtx.stroke();
        }

        const isAlert = liveVitals.bpm > 115 || liveVitals.spo2 <= 90;
        ecgCtx.strokeStyle = isAlert ? '#f87171' : '#34d399';
        ecgCtx.lineWidth = 2.2;
        ecgCtx.lineCap = 'round';
        ecgCtx.beginPath();
        ecgCtx.moveTo(sweepX, prevDrawY);
        ecgCtx.lineTo(nextX, nextY);
        ecgCtx.stroke();

        sweepX = nextX >= ecgW ? 0 : nextX;
        prevDrawY = nextX >= ecgW ? yMid : nextY;
      } else {
        lastEcgTime = now;
      }
      requestAnimationFrame(tickEcg);
    }

    if (ecgToggleBtn) {
      ecgToggleBtn.addEventListener('click', function () {
        ecgRunning = !ecgRunning;
        ecgToggleBtn.innerHTML = ecgRunning
          ? '<i class="fa-solid fa-pause" aria-hidden="true"></i><span>Pause</span>'
          : '<i class="fa-solid fa-play" aria-hidden="true"></i><span>Resume</span>';
      });
    }

    // Subtle live physiological jitter every 1.8s
    setInterval(function () {
      if (!ecgRunning) return;
      liveVitals.bpm = Math.max(42, Math.min(165, vitalsBaseline.bpm + (Math.random() - 0.5) * 4));
      liveVitals.spo2 = Math.max(82, Math.min(100, vitalsBaseline.spo2 + (Math.random() - 0.5) * 1.4));
      liveVitals.sys = Math.max(80, Math.min(185, vitalsBaseline.sys + (Math.random() - 0.5) * 4));
      liveVitals.dia = Math.max(50, Math.min(115, vitalsBaseline.dia + (Math.random() - 0.5) * 3));
      liveVitals.temp = Math.max(35.0, Math.min(40.5, vitalsBaseline.temp + (Math.random() - 0.5) * 0.2));
      updateVitalsUI();
    }, 1800);

    window.addEventListener('resize', resizeEcgCanvas, { passive: true });
    requestAnimationFrame(tickEcg);
    updateVitalsUI();

    /* ============================================================
       TAB 4: BED OCCUPANCY (Circular SVG Gauges + Ward Roster)
       ============================================================ */
    const gaugesEl = document.getElementById('hcBedGauges');
    const rosterEl = document.getElementById('hcBedRoster');
    const bedWardFilter = document.getElementById('hcBedWardFilter');

    function renderBedOccupancy() {
      const wardStats = getWardStats();
      const radius = 48;
      const circumference = 2 * Math.PI * radius;

      if (gaugesEl) {
        gaugesEl.innerHTML = wardStats.map(function (w) {
          const offset = circumference * (1 - w.pct / 100);
          let color = '#10b981';
          let loadClass = 'is-low';
          let loadLabel = w.available + ' beds open';
          if (w.pct >= 90) {
            color = '#ef4444';
            loadClass = 'is-high';
            loadLabel = w.available === 0 ? 'Ward Full' : w.available + ' bed left';
          } else if (w.pct >= 75) {
            color = '#f59e0b';
            loadClass = 'is-mid';
            loadLabel = 'High Load';
          }

          return (
            '<article class="hc-gauge-card">' +
            '<div class="hc-gauge-svg-wrap">' +
            '<svg class="hc-gauge-svg" viewBox="0 0 120 120">' +
            '<circle class="hc-gauge-track" cx="60" cy="60" r="' + radius + '" />' +
            '<circle class="hc-gauge-fill" cx="60" cy="60" r="' + radius + '" stroke="' + color + '" stroke-dasharray="' + circumference.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" />' +
            '</svg>' +
            '<div class="hc-gauge-center">' +
            '<span class="hc-gauge-pct">' + w.pct + '%</span>' +
            '<span class="hc-gauge-ratio">' + w.occupied + '/' + w.capacity + '</span>' +
            '</div>' +
            '</div>' +
            '<h4 class="hc-gauge-name">' + escapeHtml(w.name) + ' Ward</h4>' +
            '<span class="hc-gauge-meta ' + loadClass + '">' + escapeHtml(loadLabel) + '</span>' +
            '</article>'
          );
        }).join('');
      }

      if (rosterEl) {
        const filterWard = bedWardFilter ? bedWardFilter.value : 'all';
        const rows = demoState.patients.filter(function (p) {
          return filterWard === 'all' || p.department === filterWard;
        });

        rosterEl.innerHTML = rows.map(function (p) {
          const btnCls = p.admitted ? 'hc-admit-btn do-discharge' : 'hc-admit-btn do-admit';
          const btnTxt = p.admitted ? 'Discharge' : 'Admit to ' + p.department;
          return (
            '<div class="hc-roster-item">' +
            '<div>' +
            '<strong>' + escapeHtml(p.name) + ' <small class="hc-mrn-code">(' + escapeHtml(p.mrn) + ')</small></strong>' +
            '<span>' + escapeHtml(p.department) + ' Ward &bull; ' + (p.admitted ? 'Occupying Bed' : 'Not Admitted') + '</span>' +
            '</div>' +
            '<div class="hc-roster-actions">' +
            '<button type="button" class="' + btnCls + '" data-roster-toggle="' + escapeHtml(p.id) + '">' + escapeHtml(btnTxt) + '</button>' +
            '</div>' +
            '</div>'
          );
        }).join('');
      }
    }

    if (bedWardFilter) {
      bedWardFilter.addEventListener('change', renderBedOccupancy);
    }

    if (rosterEl) {
      rosterEl.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-roster-toggle]');
        if (!btn) return;
        togglePatientAdmission(btn.getAttribute('data-roster-toggle'));
      });
    }

    /* ── Master Sync & Reset Demo ── */
    function syncAllViews() {
      updateSummaryMetrics();
      renderPatientsTable();
      renderDoctorsGrid();
      renderDateStrip();
      renderSlotGrid();
      renderAppointmentsList();
      renderVitalsPatientDropdown();
      renderBedOccupancy();
    }

    const resetBtn = document.getElementById('hcResetDemoBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        demoState = createDefaultDemoState();
        saveDemoState(demoState);
        selectedDocId = DEMO_DOCTORS[0].id;
        selectedDate = toIsoDate(new Date());
        selectedSlot = '10:00 AM';
        if (searchInput) searchInput.value = '';
        if (deptFilter) deptFilter.value = 'all';
        if (statusFilter) statusFilter.value = 'all';
        if (bedWardFilter) bedWardFilter.value = 'all';
        hideBookingAlert();
        applyConditionPreset('normal');
        syncAllViews();
        showToast('Demo data restored to original sample dataset.', 'info');
      });
    }

    // Close modals with Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closePatientModal();
        closeDeleteModal();
      }
    });

    // Initial render
    syncAllViews();
  }

  /* =========================================================
     9. INTERACTIVE ER DIAGRAM & SQL COPY BUTTON
     ========================================================= */
  const erCanvas = document.getElementById('hcErCanvas');
  const erLinesSvg = document.getElementById('hcErLines');
  const erStatus = document.getElementById('hcErStatus');
  const erCards = Array.prototype.slice.call(
    document.querySelectorAll('.hc-er-card[data-entity]')
  );

  const ER_ENTITY_LABELS = {
    departments: 'Departments',
    doctors: 'Doctors',
    patients: 'Patients',
    beds: 'Beds',
    appointments: 'Appointments',
    billing: 'Billing'
  };

  const ER_RELATIONS = [
    {
      from: 'departments',
      to: 'doctors',
      kind: 'horizontal',
      label: 'Departments 1:N Doctors (department_id)'
    },
    {
      from: 'departments',
      to: 'beds',
      kind: 'vertical',
      xRatio: 0.5,
      label: 'Departments 1:N Beds (department_id)'
    },
    {
      from: 'doctors',
      to: 'appointments',
      kind: 'vertical',
      xRatio: 0.5,
      label: 'Doctors 1:N Appointments (doctor_id)'
    },
    {
      from: 'patients',
      to: 'appointments',
      kind: 'diagonalDown',
      startRatio: 0.34,
      endRatio: 0.84,
      label: 'Patients 1:N Appointments (patient_id)'
    },
    {
      from: 'patients',
      to: 'billing',
      kind: 'vertical',
      xRatio: 0.66,
      label: 'Patients 1:N Billing (patient_id)'
    },
    {
      from: 'appointments',
      to: 'billing',
      kind: 'horizontal',
      label: 'Appointments 1:1 Billing (appointment_id)'
    },
    {
      from: 'patients',
      to: 'beds',
      kind: 'channel',
      label: 'Patients 0..1 Beds (assigned_patient_id)'
    }
  ];

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const defaultErStatus = erStatus
    ? erStatus.textContent.trim()
    : 'Hover or click any table below to trace foreign-key links';
  let lockedEntity = null;

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (key) {
      el.setAttribute(key, String(attrs[key]));
    });
    return el;
  }

  function getEntityRects() {
    const canvasRect = erCanvas.getBoundingClientRect();
    const map = {};
    erCards.forEach(function (card) {
      const r = card.getBoundingClientRect();
      map[card.getAttribute('data-entity')] = {
        left: r.left - canvasRect.left,
        right: r.right - canvasRect.left,
        top: r.top - canvasRect.top,
        bottom: r.bottom - canvasRect.top,
        width: r.width,
        height: r.height,
        cx: r.left - canvasRect.left + r.width / 2,
        cy: r.top - canvasRect.top + r.height / 2
      };
    });
    return { width: canvasRect.width, height: canvasRect.height, rects: map };
  }

  function buildHorizontalCurve(a, b) {
    const x1 = a.right;
    const y1 = a.cy;
    const x2 = b.left;
    const y2 = b.cy;
    const midX = (x1 + x2) / 2;
    return {
      x1: x1,
      y1: y1,
      x2: x2,
      y2: y2,
      d: 'M ' + x1 + ' ' + y1 + ' C ' + midX + ' ' + y1 + ', ' + midX + ' ' + y2 + ', ' + x2 + ' ' + y2
    };
  }

  function buildVerticalCurve(a, b, startRatio, endRatio) {
    const x1 = a.left + a.width * startRatio;
    const y1 = a.bottom;
    const x2 = b.left + b.width * endRatio;
    const y2 = b.top;
    const midY = (y1 + y2) / 2;
    return {
      x1: x1,
      y1: y1,
      x2: x2,
      y2: y2,
      d: 'M ' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + midY + ', ' + x2 + ' ' + midY + ', ' + x2 + ' ' + y2
    };
  }

  function buildChannelCurve(a, b, rects) {
    const docRect = rects.doctors;
    const apptRect = rects.appointments;
    const x1 = a.left + a.width * 0.16;
    const y1 = a.bottom;
    const x2 = b.right - b.width * 0.2;
    const y2 = b.top;
    const channelY =
      docRect && apptRect ? (docRect.bottom + apptRect.top) / 2 : (y1 + y2) / 2;
    const r = Math.max(
      6,
      Math.min(14, Math.abs(channelY - y1) * 0.7, Math.abs(y2 - channelY) * 0.7)
    );
    const d =
      'M ' + x1 + ' ' + y1 +
      ' L ' + x1 + ' ' + (channelY - r) +
      ' Q ' + x1 + ' ' + channelY + ', ' + (x1 - r) + ' ' + channelY +
      ' L ' + (x2 + r) + ' ' + channelY +
      ' Q ' + x2 + ' ' + channelY + ', ' + x2 + ' ' + (channelY + r) +
      ' L ' + x2 + ' ' + y2;
    return { x1: x1, y1: y1, x2: x2, y2: y2, d: d };
  }

  function computeRelationGeometry(rel, rects) {
    const a = rects[rel.from];
    const b = rects[rel.to];
    if (!a || !b) return null;

    if (rel.kind === 'horizontal') return buildHorizontalCurve(a, b);
    if (rel.kind === 'vertical') return buildVerticalCurve(a, b, rel.xRatio, rel.xRatio);
    if (rel.kind === 'diagonalDown') return buildVerticalCurve(a, b, rel.startRatio, rel.endRatio);
    if (rel.kind === 'channel') return buildChannelCurve(a, b, rects);
    return null;
  }

  function applyEntityHighlight(activeEntity) {
    if (!erCanvas) return;

    const svgChildren = erLinesSvg
      ? Array.prototype.slice.call(erLinesSvg.querySelectorAll('.hc-er-path, .hc-er-node-dot'))
      : [];

    if (!activeEntity) {
      erCards.forEach(function (card) {
        card.classList.remove('is-selected', 'is-related', 'is-dimmed');
      });
      svgChildren.forEach(function (el) {
        el.classList.remove('is-active', 'is-dimmed');
      });
      if (erStatus) {
        erStatus.textContent = defaultErStatus;
      }
      return;
    }

    const matchingRelations = ER_RELATIONS.filter(function (rel) {
      return rel.from === activeEntity || rel.to === activeEntity;
    });
    const relatedSet = {};
    relatedSet[activeEntity] = true;
    matchingRelations.forEach(function (rel) {
      relatedSet[rel.from] = true;
      relatedSet[rel.to] = true;
    });

    erCards.forEach(function (card) {
      const entity = card.getAttribute('data-entity');
      card.classList.toggle('is-selected', entity === activeEntity);
      card.classList.toggle(
        'is-related',
        entity !== activeEntity && Boolean(relatedSet[entity])
      );
      card.classList.toggle('is-dimmed', !relatedSet[entity]);
    });

    svgChildren.forEach(function (el) {
      const from = el.getAttribute('data-from');
      const to = el.getAttribute('data-to');
      const isConnected = from === activeEntity || to === activeEntity;
      el.classList.toggle('is-active', isConnected);
      el.classList.toggle('is-dimmed', !isConnected);
    });

    if (erStatus) {
      const label = ER_ENTITY_LABELS[activeEntity] || activeEntity;
      const summary = matchingRelations
        .map(function (rel) {
          return rel.label;
        })
        .join('  •  ');
      erStatus.textContent =
        label +
        ': ' +
        summary +
        (lockedEntity === activeEntity ? ' (pinned — click again to clear)' : '');
    }
  }

  function drawErConnectors() {
    if (!erCanvas || !erLinesSvg || !erCards.length) return;

    const computed = window.getComputedStyle(erLinesSvg);
    if (window.innerWidth <= 980 || computed.display === 'none') {
      erLinesSvg.innerHTML = '';
      return;
    }

    const data = getEntityRects();
    if (!data.width || !data.height) return;

    erLinesSvg.setAttribute(
      'viewBox',
      '0 0 ' + Math.round(data.width) + ' ' + Math.round(data.height)
    );
    erLinesSvg.innerHTML = '';

    ER_RELATIONS.forEach(function (rel) {
      const geom = computeRelationGeometry(rel, data.rects);
      if (!geom) return;

      const path = createSvgEl('path', {
        d: geom.d,
        class: 'hc-er-path',
        'data-from': rel.from,
        'data-to': rel.to,
        fill: 'none'
      });

      const dotStart = createSvgEl('circle', {
        cx: geom.x1.toFixed(1),
        cy: geom.y1.toFixed(1),
        r: 4,
        class: 'hc-er-node-dot',
        'data-from': rel.from,
        'data-to': rel.to
      });

      const dotEnd = createSvgEl('circle', {
        cx: geom.x2.toFixed(1),
        cy: geom.y2.toFixed(1),
        r: 4,
        class: 'hc-er-node-dot',
        'data-from': rel.from,
        'data-to': rel.to
      });

      erLinesSvg.appendChild(path);
      erLinesSvg.appendChild(dotStart);
      erLinesSvg.appendChild(dotEnd);
    });

    if (lockedEntity) {
      applyEntityHighlight(lockedEntity);
    }
  }

  if (erCanvas && erCards.length) {
    erCards.forEach(function (card) {
      const entity = card.getAttribute('data-entity');
      if (!card.hasAttribute('tabindex')) {
        card.setAttribute('tabindex', '0');
      }

      card.addEventListener('mouseenter', function () {
        if (!lockedEntity) applyEntityHighlight(entity);
      });

      card.addEventListener('mouseleave', function () {
        if (!lockedEntity) applyEntityHighlight(null);
      });

      card.addEventListener('focus', function () {
        if (!lockedEntity) applyEntityHighlight(entity);
      });

      card.addEventListener('blur', function () {
        if (!lockedEntity) applyEntityHighlight(null);
      });

      card.addEventListener('click', function (e) {
        e.stopPropagation();
        lockedEntity = lockedEntity === entity ? null : entity;
        applyEntityHighlight(lockedEntity);
      });

      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          card.click();
        }
      });
    });

    erCanvas.addEventListener('click', function (e) {
      if (!e.target.closest('.hc-er-card')) {
        lockedEntity = null;
        applyEntityHighlight(null);
      }
    });

    drawErConnectors();
    window.addEventListener('resize', drawErConnectors);
    window.addEventListener('load', drawErConnectors);
  }

  const copySqlBtn = document.getElementById('hcCopySqlBtn');
  const sqlPre = document.getElementById('hcSqlPre');
  let copyResetTimer = null;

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
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  function markSqlCopied() {
    if (!copySqlBtn) return;
    copySqlBtn.classList.add('is-copied');
    copySqlBtn.innerHTML = '<i class="fa-solid fa-check"></i><span>Copied ✓</span>';

    if (typeof showToast === 'function') {
      showToast('SQL schema copied to clipboard.', 'success');
    }

    if (copyResetTimer) {
      clearTimeout(copyResetTimer);
    }
    copyResetTimer = setTimeout(function () {
      copySqlBtn.classList.remove('is-copied');
      copySqlBtn.innerHTML = '<i class="fa-regular fa-copy"></i><span>Copy SQL</span>';
    }, 2200);
  }

  if (copySqlBtn && sqlPre) {
    copySqlBtn.addEventListener('click', function () {
      const codeEl = sqlPre.querySelector('.hc-sql-code') || sqlPre;
      const sqlText = codeEl.textContent.trim();
      if (!sqlText) return;

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard
          .writeText(sqlText)
          .then(function () {
            markSqlCopied();
          })
          .catch(function () {
            if (fallbackCopyText(sqlText)) {
              markSqlCopied();
            }
          });
      } else if (fallbackCopyText(sqlText)) {
        markSqlCopied();
      }
    });
  }
})();
