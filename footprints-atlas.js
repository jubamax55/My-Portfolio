/**
 * footprints-atlas.js
 * Expedition Travel Atlas controller for footprints.html:
 * - Renders pre-projected Natural Earth 10m vector map layers into #atlasMapSvg
 * - Syncs high-precision pixel HUD pins, non-overlapping leader lines & marigold footprint trail
 * - Smoothly pans/zooms SVG viewBox across All, Bangladesh, India & individual destinations
 * - Manages responsive Postcard (desktop popover / mobile bottom sheet) + Place Index sync
 */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DATA = window.FOOTPRINTS_ATLAS_DATA;

  const els = {
    body: document.body,
    viewport: document.getElementById('atlasMapViewport'),
    mapSvg: document.getElementById('atlasMapSvg'),
    hudSvg: document.getElementById('atlasHudSvg'),
    pinsLayer: document.getElementById('atlasPinsLayer'),
    fallbackNotice: document.getElementById('atlasFallbackNotice'),
    layerGrid: document.getElementById('atlasLayerGrid'),
    layerCoast: document.getElementById('atlasLayerCoast'),
    layerNeighbors: document.getElementById('atlasLayerNeighbors'),
    layerStates: document.getElementById('atlasLayerStates'),
    layerDivisions: document.getElementById('atlasLayerDivisions'),
    layerOutlines: document.getElementById('atlasLayerOutlines'),
    layerLabels: document.getElementById('atlasLayerLabels'),
    hudTrailGroup: document.getElementById('atlasHudTrail'),
    hudLeadersGroup: document.getElementById('atlasHudLeaders'),
    filterBtns: Array.from(document.querySelectorAll('.atlas-filter-btn')),
    resetBtn: document.getElementById('atlasResetBtn'),
    plateStatus: document.getElementById('atlasPlateStatus'),
    postcard: document.getElementById('atlasPostcard'),
    postcardBackdrop: document.getElementById('atlasSheetBackdrop'),
    postcardMedia: document.getElementById('atlasPostcardMedia'),
    postcardImg: document.getElementById('atlasPostcardImg'),
    postcardFallbackLoc: document.getElementById('atlasPostcardFallbackLoc'),
    postcardStamp: document.getElementById('atlasPostcardStamp'),
    postcardRegion: document.getElementById('atlasPostcardRegion'),
    postcardTitle: document.getElementById('atlasPostcardTitle'),
    postcardCoords: document.getElementById('atlasPostcardCoords'),
    postcardLandmarks: document.getElementById('atlasPostcardLandmarks'),
    postcardLink: document.getElementById('atlasPostcardLink'),
    postcardClose: document.getElementById('atlasPostcardClose'),
    postcardHint: document.getElementById('atlasPostcardHint'),
    countryCols: Array.from(document.querySelectorAll('.atlas-country-col')),
    indexRows: Array.from(document.querySelectorAll('.atlas-index-row'))
  };

  if (!els.mapSvg || !els.viewport) return;

  const prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    filter: 'all',
    activePinId: null,
    prevPinId: null,
    viewBox: [0, 0, 1120, 920],
    targetViewBox: [0, 0, 1120, 920],
    animFrame: null,
    hoverTimer: null,
    pinElements: new Map(), // pinId -> { pin, btn, label, leader }
    scaleBarInner: document.getElementById('atlasScaleBarLabel')
  };

  // Helper: create SVG element
  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
    return node;
  }

  // Clamp label boxes away from viewport edges & top controls on small screens
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // Check if GeoJSON-derived data loaded properly; gracefully reveal fallback banner if not
  if (!DATA || !Array.isArray(DATA.pins) || !Array.isArray(DATA.bdDivisions)) {
    if (els.fallbackNotice) els.fallbackNotice.hidden = false;
    wireIndexOnlyFallback();
    return;
  }

  state.viewBox = [...DATA.viewBox];
  state.targetViewBox = [...DATA.viewBox];

  // -------------------------------------------------------------------------
  // 1. RENDER BASE VECTOR MAP LAYERS
  // -------------------------------------------------------------------------
  function buildVectorLayers() {
    // Subtle lat/lon graticule only on map
    if (DATA.graticuleMinor) {
      els.layerGrid.appendChild(svgEl('path', { d: DATA.graticuleMinor, class: 'atlas-graticule-minor' }));
    }
    if (DATA.graticuleMajor) {
      els.layerGrid.appendChild(svgEl('path', { d: DATA.graticuleMajor, class: 'atlas-graticule-major' }));
    }

    // Coastal ocean contour rings (sits below landmasses so only sea side radiates contour echoes)
    if (DATA.landmassCoast) {
      els.layerCoast.appendChild(svgEl('path', { d: DATA.landmassCoast, class: 'atlas-sea-contour-outer' }));
      els.layerCoast.appendChild(svgEl('path', { d: DATA.landmassCoast, class: 'atlas-sea-contour-mid' }));
      els.layerCoast.appendChild(svgEl('path', { d: DATA.landmassCoast, class: 'atlas-sea-contour-inner' }));
    }

    // Surrounding landmasses
    DATA.neighbors.forEach((n) => {
      els.layerNeighbors.appendChild(svgEl('path', {
        d: n.path,
        class: 'atlas-neighbor-path',
        'data-country': n.code
      }));
    });

    // India states (visited states highlighted in Indigo #3B4BA8)
    DATA.inStates.forEach((s) => {
      const path = svgEl('path', {
        d: s.path,
        class: `atlas-in-state${s.visited ? ' is-visited' : ''}`,
        'data-state': s.name
      });
      els.layerStates.appendChild(path);
    });

    // Bangladesh divisions (visited divisions highlighted in Delta Green #1F6B52)
    DATA.bdDivisions.forEach((d) => {
      const path = svgEl('path', {
        d: d.path,
        class: `atlas-bd-division${d.visited ? ' is-visited' : ''}`,
        'data-division': d.name
      });
      els.layerDivisions.appendChild(path);
    });

    // Crisp country outlines in deep river ink
    if (DATA.inOutline) {
      els.layerOutlines.appendChild(svgEl('path', { d: DATA.inOutline, class: 'atlas-country-outline' }));
    }
    if (DATA.bdOutline) {
      els.layerOutlines.appendChild(svgEl('path', { d: DATA.bdOutline, class: 'atlas-country-outline' }));
    }

    // Subtle open-ocean & neighbor cartographic water/country typography (positioned strictly in open empty areas)
    const waterAnnotations = [
      { text: 'ARABIAN SEA', x: 108, y: 698, cls: 'atlas-water-label' },
      { text: 'BAY OF BENGAL', x: 646, y: 682, cls: 'atlas-water-label' },
      { text: 'NEPAL', x: 464, y: 222, cls: 'atlas-context-label' },
      { text: 'BHUTAN', x: 792, y: 256, cls: 'atlas-context-label' },
      { text: 'MYANMAR', x: 912, y: 492, cls: 'atlas-context-label' },
      { text: 'SRI LANKA', x: 500, y: 868, cls: 'atlas-context-label' }
    ];
    waterAnnotations.forEach((item) => {
      const t = svgEl('text', { x: item.x, y: item.y, class: item.cls });
      t.textContent = item.text;
      els.layerLabels.appendChild(t);
    });
  }

  // -------------------------------------------------------------------------
  // 2. BUILD ACCESSIBLE PIN BUTTONS, NON-OVERLAPPING LABELS & LEADER LINES
  // -------------------------------------------------------------------------
  function buildPinsAndLabels() {
    DATA.pins.forEach((pin) => {
      // Interactive accessible pin button
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `atlas-pin-btn${pin.isCapital ? ' is-capital' : ''}`;
      btn.dataset.pinId = pin.id;
      btn.dataset.country = pin.country;
      btn.setAttribute(
        'aria-label',
        `${pin.name} (${pin.regionLabel}) — ${pin.landmarks.length} landmarks. Open postcard.`
      );
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = '<span class="atlas-pin-ring" aria-hidden="true"></span><span class="atlas-pin-dot" aria-hidden="true"></span>';

      // Crisp city label chip placed along radial leader line
      const label = document.createElement('button');
      label.type = 'button';
      label.className = 'atlas-label-btn';
      label.dataset.pinId = pin.id;
      label.tabIndex = -1; // Prevent redundant duplicate tab stop (pin dot handles focus)
      label.setAttribute('aria-hidden', 'true');
      label.textContent = pin.name;

      // Leader line path inside HUD SVG
      const leader = svgEl('polyline', {
        class: 'atlas-hud-leader',
        'data-pin-id': pin.id
      });
      els.hudLeadersGroup.appendChild(leader);

      // Interactions: click/tap opens immediately; pointer hover opens smoothly after subtle 90ms intent delay; focus opens immediately
      const triggerFocus = () => {
        clearTimeout(state.hoverTimer);
        selectPin(pin.id, { openCard: true, zoom: true });
      };

      const scheduleHover = () => {
        if (window.matchMedia('(hover: none)').matches) return;
        clearTimeout(state.hoverTimer);
        state.hoverTimer = setTimeout(() => {
          selectPin(pin.id, { openCard: true, zoom: true });
        }, 90);
      };

      const cancelHover = () => clearTimeout(state.hoverTimer);

      btn.addEventListener('click', triggerFocus);
      btn.addEventListener('focus', triggerFocus);
      btn.addEventListener('pointerenter', scheduleHover);
      btn.addEventListener('pointerleave', cancelHover);

      label.addEventListener('click', triggerFocus);
      label.addEventListener('pointerenter', scheduleHover);
      label.addEventListener('pointerleave', cancelHover);

      els.pinsLayer.appendChild(btn);
      els.pinsLayer.appendChild(label);
      state.pinElements.set(pin.id, { pin, btn, label, leader });
    });
  }

  // -------------------------------------------------------------------------
  // 3. EXACT VIEWBOX -> CSS PIXEL PROJECTION FOR HUD SYNC
  // -------------------------------------------------------------------------
  function getMapRenderMetrics() {
    const rect = els.viewport.getBoundingClientRect();
    const vw = rect.width || 1;
    const vh = rect.height || 1;
    const [vx, vy, vbW, vbH] = state.viewBox;
    const scale = Math.min(vw / vbW, vh / vbH);
    const renderedW = vbW * scale;
    const renderedH = vbH * scale;
    const offsetX = (vw - renderedW) / 2;
    const offsetY = (vh - renderedH) / 2;
    return { vw, vh, vx, vy, vbW, vbH, scale, offsetX, offsetY };
  }

  function mapToScreen(mx, my, m) {
    return {
      x: m.offsetX + (mx - m.vx) * m.scale,
      y: m.offsetY + (my - m.vy) * m.scale
    };
  }

  // Compute screen-pixel leader offsets that scale proportionally with map viewport width
  function getScreenLabelOffset(pin, m) {
    const isZoomed = m.vbW < 620;
    const spec = isZoomed ? pin.labelZoom : pin.labelAll;
    const factor = clamp(m.vw / 780, 0.38, 1.08);
    return {
      dx: spec.dx * factor,
      dy: spec.dy * factor,
      align: spec.align
    };
  }

  // Push any intersecting visible label pills apart cleanly inside viewport safe bounds
  function resolveLabelCollisions(items, m) {
    const padX = m.vw < 500 ? 4 : 6;
    const padY = m.vw < 500 ? 4 : 5;
    const margin = m.vw < 500 ? 6 : 10;
    const topSafe = m.vw < 500 ? 8 : 10;

    // Reserved top-right zone where compass & scale bar sit
    const compassRect = { left: m.vw - 122, top: 0, right: m.vw, bottom: 92 };
    // Reserved desktop bottom-left zone when Postcard popover is open
    const cardOpenDesktop = els.postcard &&
      els.postcard.classList.contains('is-open') &&
      window.matchMedia('(min-width: 769px)').matches;
    const postcardRect = cardOpenDesktop
      ? { left: 10, top: m.vh - (els.postcard.offsetHeight || 310) - 24, right: (els.postcard.offsetWidth || 308) + 26, bottom: m.vh }
      : null;

    for (let iter = 0; iter < 14; iter++) {
      let moved = false;

      for (let i = 0; i < items.length; i++) {
        const a = items[i];
        // Keep away from top-right compass/scale badge
        const cOx = Math.min(a.left + a.w, compassRect.right) - Math.max(a.left, compassRect.left);
        const cOy = Math.min(a.top + a.h, compassRect.bottom) - Math.max(a.top, compassRect.top);
        if (cOx > 0 && cOy > 0) {
          a.top = compassRect.bottom + 6;
          moved = true;
        }
        // Keep labels clear of open desktop Postcard popover when zoomed
        if (postcardRect) {
          const pOx = Math.min(a.left + a.w, postcardRect.right) - Math.max(a.left, postcardRect.left);
          const pOy = Math.min(a.top + a.h, postcardRect.bottom) - Math.max(a.top, postcardRect.top);
          if (pOx > 0 && pOy > 0) {
            if (pOx <= pOy && postcardRect.right + 8 + a.w < m.vw - margin) {
              a.left = postcardRect.right + 8;
            } else {
              a.top = Math.max(topSafe, postcardRect.top - a.h - 8);
            }
            moved = true;
          }
        }

        for (let j = i + 1; j < items.length; j++) {
          const b = items[j];
          const ox = Math.min(a.left + a.w + padX, b.left + b.w) - Math.max(a.left, b.left - padX);
          const oy = Math.min(a.top + a.h + padY, b.top + b.h) - Math.max(a.top, b.top - padY);
          if (ox > 0 && oy > 0) {
            moved = true;
            // Separate primarily vertically when stacked or horizontally if cheaper
            const cxA = a.left + a.w / 2;
            const cyA = a.top + a.h / 2;
            const cxB = b.left + b.w / 2;
            const cyB = b.top + b.h / 2;
            if (oy <= ox * 1.15) {
              const push = oy / 2 + 1;
              if (cyA <= cyB) {
                a.top -= push;
                b.top += push;
              } else {
                a.top += push;
                b.top -= push;
              }
            } else {
              const push = ox / 2 + 1;
              if (cxA <= cxB) {
                a.left -= push;
                b.left += push;
              } else {
                a.left += push;
                b.left -= push;
              }
            }
          }
        }

        // Clamp safely inside viewport bounds
        a.left = clamp(a.left, margin, m.vw - a.w - margin);
        a.top = clamp(a.top, topSafe, m.vh - a.h - margin);
      }

      if (!moved) break;
    }
  }

  function syncHudToViewBox() {
    const m = getMapRenderMetrics();
    els.hudSvg.setAttribute('viewBox', `0 0 ${m.vw} ${m.vh}`);

    // Update scale bar label cleanly on zoom
    if (state.scaleBarInner && DATA.scale500kmPx) {
      const px500 = DATA.scale500kmPx * m.scale;
      const targetBarW = 68;
      const km = Math.round((targetBarW / px500) * 500 / 25) * 25;
      state.scaleBarInner.textContent = `${Math.max(25, km)} km`;
    }

    const visibleItems = [];
    const margin = m.vw < 500 ? 6 : 10;

    state.pinElements.forEach(({ pin, btn, label, leader }) => {
      const pos = mapToScreen(pin.x, pin.y, m);
      const isOffscreen = pos.x < -8 || pos.x > m.vw + 8 || pos.y < -8 || pos.y > m.vh + 8;
      const isCountryMismatch = state.filter !== 'all' && pin.country !== state.filter;

      btn.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;

      // Hide pins/labels outside current zoom frame or filtered out of country view cleanly
      if (isOffscreen || isCountryMismatch) {
        btn.style.visibility = isOffscreen ? 'hidden' : 'visible';
        label.style.visibility = 'hidden';
        leader.style.visibility = 'hidden';
        return;
      }

      btn.style.visibility = 'visible';
      label.style.visibility = 'visible';
      leader.style.visibility = 'visible';

      const off = getScreenLabelOffset(pin, m);
      const labelW = label.offsetWidth || 64;
      const labelH = label.offsetHeight || 22;

      const anchorX = pos.x + off.dx;
      const anchorY = pos.y + off.dy;

      const pillLeft = clamp(off.align === 'right' ? anchorX - labelW : anchorX, margin, m.vw - labelW - margin);
      const pillTop = clamp(anchorY - labelH / 2, margin, m.vh - labelH - margin);

      visibleItems.push({
        pin, btn, label, leader, pos, off,
        left: pillLeft,
        top: pillTop,
        w: labelW,
        h: labelH
      });
    });

    resolveLabelCollisions(visibleItems, m);

    visibleItems.forEach(({ label, leader, pos, left, top, w, h }) => {
      label.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;

      // Connect leader from geographic dot to nearest side of resolved label box
      const lineEndX = pos.x < left ? left : (pos.x > left + w ? left + w : left + w / 2);
      const lineEndY = top + h / 2;
      const elbowX = pos.x + (lineEndX - pos.x) * 0.45;
      leader.setAttribute(
        'points',
        `${pos.x.toFixed(1)},${pos.y.toFixed(1)} ${elbowX.toFixed(1)},${lineEndY.toFixed(1)} ${lineEndX.toFixed(1)},${lineEndY.toFixed(1)}`
      );
    });

    renderTrailOverlay(m);
  }

  // -------------------------------------------------------------------------
  // 4. DECORATIVE MARIGOLD FOOTPRINT TRAIL BETWEEN PREVIOUS & ACTIVE PIN
  // -------------------------------------------------------------------------
  function createShoeprintGlyph(cx, cy, angleDeg, isLeft, delayMs) {
    const g = svgEl('g', {
      transform: `translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`
    });
    // Minimal two-part sole + heel footprint motif in marigold with river ink hairline
    const sole = svgEl('ellipse', {
      cx: isLeft ? 0 : 0,
      cy: isLeft ? -1.4 : 1.4,
      rx: 3.1,
      ry: 1.75,
      class: 'atlas-trail-step',
      style: prefersReducedMotion ? '' : `animation-delay:${delayMs}ms`
    });
    g.appendChild(sole);
    return g;
  }

  function renderTrailOverlay(m) {
    while (els.hudTrailGroup.firstChild) {
      els.hudTrailGroup.removeChild(els.hudTrailGroup.firstChild);
    }

    if (!state.prevPinId || !state.activePinId || state.prevPinId === state.activePinId) return;
    const fromEntry = state.pinElements.get(state.prevPinId);
    const toEntry = state.pinElements.get(state.activePinId);
    if (!fromEntry || !toEntry) return;

    const p1 = mapToScreen(fromEntry.pin.x, fromEntry.pin.y, m);
    const p2 = mapToScreen(toEntry.pin.x, toEntry.pin.y, m);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 14) return;

    // Gentle cartographic great-circle-like arc curving perpendicularly
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const curveLift = clamp(dist * 0.22, 16, 68);
    const nx = -dy / dist;
    const ny = dx / dist;
    const ctrlX = mx + nx * curveLift;
    const ctrlY = my + ny * curveLift;

    const pathD = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    const arcEl = svgEl('path', { d: pathD, class: 'atlas-trail-arc' });
    els.hudTrailGroup.appendChild(arcEl);

    // Sample alternating left/right marigold footsteps along arc without arrows/order numbers
    const stepSpacing = 22;
    const totalLen = arcEl.getTotalLength();
    const count = Math.min(18, Math.max(2, Math.floor((totalLen - 22) / stepSpacing)));
    for (let i = 1; i <= count; i++) {
      const len = (i / (count + 1)) * totalLen;
      const pt = arcEl.getPointAtLength(len);
      const ptNext = arcEl.getPointAtLength(Math.min(totalLen, len + 2));
      const angle = (Math.atan2(ptNext.y - pt.y, ptNext.x - pt.x) * 180) / Math.PI;
      const isLeft = i % 2 === 1;
      const lateral = isLeft ? -4 : 4;
      const rad = ((angle + 90) * Math.PI) / 180;
      const sx = pt.x + Math.cos(rad) * lateral;
      const sy = pt.y + Math.sin(rad) * lateral;
      els.hudTrailGroup.appendChild(createShoeprintGlyph(sx, sy, angle, isLeft, i * 42));
    }
  }

  // -------------------------------------------------------------------------
  // 5. SMOOTH VIEWBOX PAN & ZOOM ANIMATION
  // -------------------------------------------------------------------------
  function animateToViewBox(target) {
    state.targetViewBox = [...target];

    if (prefersReducedMotion) {
      if (state.animFrame) cancelAnimationFrame(state.animFrame);
      state.viewBox = [...target];
      els.mapSvg.setAttribute('viewBox', state.viewBox.join(' '));
      syncHudToViewBox();
      return;
    }

    if (state.animFrame) cancelAnimationFrame(state.animFrame);
    const start = [...state.viewBox];
    const startTime = performance.now();
    const duration = 560;

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function step(now) {
      const t = clamp((now - startTime) / duration, 0, 1);
      const e = easeOutCubic(t);
      state.viewBox = [
        start[0] + (target[0] - start[0]) * e,
        start[1] + (target[1] - start[1]) * e,
        start[2] + (target[2] - start[2]) * e,
        start[3] + (target[3] - start[3]) * e
      ];
      els.mapSvg.setAttribute('viewBox', state.viewBox.map((n) => n.toFixed(2)).join(' '));
      syncHudToViewBox();

      if (t < 1) {
        state.animFrame = requestAnimationFrame(step);
      } else {
        state.animFrame = null;
      }
    }

    state.animFrame = requestAnimationFrame(step);
  }

  // -------------------------------------------------------------------------
  // 6. FILTER, SELECTION, POSTCARD & INDEX SYNC
  // -------------------------------------------------------------------------
  function updateDimming() {
    els.mapSvg.setAttribute('data-active-country', state.filter);

    state.pinElements.forEach(({ pin, btn, label, leader }) => {
      const isMatch = state.filter === 'all' || pin.country === state.filter;
      const isActive = state.activePinId === pin.id;

      btn.classList.toggle('is-active', isActive);
      btn.classList.toggle('is-dimmed', !isMatch);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');

      label.classList.toggle('is-active', isActive);
      label.classList.toggle('is-dimmed', !isMatch);

      leader.classList.toggle('is-active', isActive);
      leader.classList.toggle('is-dimmed', !isMatch);
    });

    // Sync index column dimming
    els.countryCols.forEach((col) => {
      const c = col.dataset.country;
      col.classList.toggle('is-dimmed', state.filter !== 'all' && c !== state.filter);
    });

    // Sync index row active highlight
    els.indexRows.forEach((row) => {
      row.classList.toggle('is-active', row.dataset.pinId === state.activePinId);
    });
  }

  function applyFilter(filterName) {
    if (!['all', 'bangladesh', 'india'].includes(filterName)) filterName = 'all';
    state.filter = filterName;

    els.filterBtns.forEach((btn) => {
      const active = btn.dataset.filter === filterName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    // Close active pin when switching away to opposing country
    if (state.activePinId) {
      const entry = state.pinElements.get(state.activePinId);
      if (entry && filterName !== 'all' && entry.pin.country !== filterName) {
        closePostcard({ resetView: false });
      }
    }

    updateDimming();
    animateToViewBox(DATA.presets[filterName]);
    updateTopBarState();
  }

  function updateTopBarState() {
    const isZoomed = Boolean(state.activePinId) || state.filter !== 'all';
    if (els.resetBtn) els.resetBtn.hidden = !isZoomed;

    if (els.plateStatus) {
      if (state.activePinId) {
        const entry = state.pinElements.get(state.activePinId);
        if (entry) {
          els.plateStatus.textContent = `${entry.pin.name.toUpperCase()} · ${entry.pin.coordText}`;
          return;
        }
      }
      if (state.filter === 'bangladesh') {
        els.plateStatus.textContent = 'PLATE I-A · BANGLADESH (5 DIVISIONS)';
      } else if (state.filter === 'india') {
        els.plateStatus.textContent = 'PLATE I-B · INDIA (6 REGIONS · 5 STATES)';
      } else {
        els.plateStatus.textContent = 'PLATE I · BANGLADESH & INDIA';
      }
    }
  }

  function openPostcardForPin(pin) {
    if (!els.postcard) return;
    els.postcard.dataset.country = pin.country;

    if (els.postcardMedia) {
      els.postcardMedia.classList.remove('is-fallback');
    }
    if (els.postcardFallbackLoc) {
      els.postcardFallbackLoc.textContent = `${pin.name} · ${pin.coordText}`;
    }
    if (els.postcardImg) {
      els.postcardImg.onerror = function () {
        if (pin.fallbackPhoto && this.src.indexOf(pin.fallbackPhoto) === -1) {
          this.src = pin.fallbackPhoto;
        } else if (els.postcardMedia) {
          els.postcardMedia.classList.add('is-fallback');
        }
      };
      els.postcardImg.alt = `${pin.name} — ${pin.landmarks[0] || pin.regionLabel}`;
      els.postcardImg.src = pin.photo;
    }

    if (els.postcardStamp) els.postcardStamp.textContent = pin.date;
    if (els.postcardRegion) els.postcardRegion.textContent = pin.regionLabel;
    if (els.postcardTitle) els.postcardTitle.textContent = pin.name;
    if (els.postcardCoords) els.postcardCoords.textContent = pin.coordText;

    if (els.postcardLandmarks) {
      els.postcardLandmarks.innerHTML = '';
      pin.landmarks.forEach((lm) => {
        const chip = document.createElement('span');
        chip.className = 'atlas-landmark-tag';
        chip.textContent = lm;
        els.postcardLandmarks.appendChild(chip);
      });
    }

    if (els.postcardLink) {
      els.postcardLink.dataset.destId = pin.destId;
      els.postcardLink.href = `#${pin.destId}`;
      els.postcardLink.textContent = `View ${pin.name} Archive`;
    }

    els.postcard.classList.add('is-open');
    els.postcard.setAttribute('aria-hidden', 'false');
    if (els.postcardBackdrop) els.postcardBackdrop.classList.add('is-open');
    if (els.postcardHint) els.postcardHint.classList.add('is-hidden');
    els.body.classList.add('atlas-sheet-open');
  }

  function closePostcard({ resetView = true } = {}) {
    if (els.postcard) {
      els.postcard.classList.remove('is-open');
      els.postcard.setAttribute('aria-hidden', 'true');
    }
    if (els.postcardBackdrop) els.postcardBackdrop.classList.remove('is-open');
    if (els.postcardHint) els.postcardHint.classList.remove('is-hidden');
    els.body.classList.remove('atlas-sheet-open');

    if (state.activePinId) {
      state.prevPinId = state.activePinId;
      state.activePinId = null;
    }
    updateDimming();
    if (resetView) {
      animateToViewBox(DATA.presets[state.filter] || DATA.viewBox);
    }
    updateTopBarState();
  }

  function selectPin(pinId, { openCard = true, zoom = true } = {}) {
    const entry = state.pinElements.get(pinId);
    if (!entry) return;

    if (state.activePinId && state.activePinId !== pinId) {
      state.prevPinId = state.activePinId;
    }
    state.activePinId = pinId;

    // Auto-clear conflicting country filter if user explicitly selects a pin from Index
    if (state.filter !== 'all' && entry.pin.country !== state.filter) {
      state.filter = 'all';
      els.filterBtns.forEach((b) => {
        const active = b.dataset.filter === 'all';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    updateDimming();
    updateTopBarState();

    if (zoom) {
      animateToViewBox(entry.pin.zoomVB);
    } else {
      syncHudToViewBox();
    }

    if (openCard) {
      openPostcardForPin(entry.pin);
      syncHudToViewBox();
    }
  }

  // Fallback wiring if GeoJSON SVG fails
  function wireIndexOnlyFallback() {
    els.indexRows.forEach((row) => {
      const locateBtn = row.querySelector('[data-action="locate"]');
      const destId = row.dataset.destId;
      if (locateBtn && destId && typeof window.scrollToDest === 'function') {
        locateBtn.addEventListener('click', () => window.scrollToDest(destId));
      }
    });
  }

  // -------------------------------------------------------------------------
  // 7. WIRE ALL CONTROLS, KEYBOARD, RESIZE & PLACE INDEX SYNC
  // -------------------------------------------------------------------------
  buildVectorLayers();
  buildPinsAndLabels();
  syncHudToViewBox();

  // Filter pill buttons
  els.filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
  });

  // Reset Zoom button
  if (els.resetBtn) {
    els.resetBtn.addEventListener('click', () => {
      state.filter = 'all';
      state.prevPinId = null;
      els.filterBtns.forEach((b) => {
        const active = b.dataset.filter === 'all';
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      closePostcard({ resetView: true });
    });
  }

  // Postcard Close + Backdrop + Archive Deep Link
  if (els.postcardClose) {
    els.postcardClose.addEventListener('click', () => closePostcard({ resetView: false }));
  }
  if (els.postcardBackdrop) {
    els.postcardBackdrop.addEventListener('click', () => closePostcard({ resetView: false }));
  }
  if (els.postcardLink) {
    els.postcardLink.addEventListener('click', (e) => {
      e.preventDefault();
      const destId = els.postcardLink.dataset.destId;
      if (window.matchMedia('(max-width: 768px)').matches) {
        closePostcard({ resetView: false });
      }
      if (destId && typeof window.scrollToDest === 'function') {
        window.scrollToDest(destId);
      }
    });
  }

  // Escape closes postcard cleanly
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.postcard && els.postcard.classList.contains('is-open')) {
      closePostcard({ resetView: false });
    }
  });

  // Place Index Bidirectional Sync
  els.indexRows.forEach((row) => {
    const pinId = row.dataset.pinId;
    const destId = row.dataset.destId;
    const titleBtn = row.querySelector('.atlas-row-title-btn');
    const locateBtn = row.querySelector('[data-action="locate"]');
    const archiveBtn = row.querySelector('[data-action="archive"]');

    const focusOnMap = () => {
      selectPin(pinId, { openCard: true, zoom: true });
      const heroEl = document.getElementById('atlasHeroStage');
      if (heroEl && window.scrollY > heroEl.offsetTop + 120) {
        heroEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
    };

    if (titleBtn) titleBtn.addEventListener('click', focusOnMap);
    if (locateBtn) locateBtn.addEventListener('click', focusOnMap);

    if (archiveBtn && destId) {
      archiveBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof window.scrollToDest === 'function') {
          window.scrollToDest(destId);
        }
      });
    }

    // Subtle map pin highlight on index row hover (without stealing scroll)
    row.addEventListener('pointerenter', () => {
      const entry = state.pinElements.get(pinId);
      if (entry) {
        entry.btn.classList.add('is-active');
        entry.label.classList.add('is-active');
      }
    });
    row.addEventListener('pointerleave', () => {
      if (state.activePinId !== pinId) {
        const entry = state.pinElements.get(pinId);
        if (entry) {
          entry.btn.classList.remove('is-active');
          entry.label.classList.remove('is-active');
        }
      }
    });
  });

  // Keep HUD pixels synced on window resize or container resize
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => syncHudToViewBox());
    ro.observe(els.viewport);
  } else {
    window.addEventListener('resize', syncHudToViewBox, { passive: true });
  }

  // Expose light hook for external reset if needed
  window.footprintsAtlasSelect = selectPin;
})();
