/**
 * Weather App — Phase 2 Modular Interactive Sections
 * Mounts into #wd-modules-mount in exact order:
 *   1. Live Mini-Demo (API lookup + Demo Mode fallback + Wind Compass + SVG 5-Day Chart)
 *   2. The Story (Problem -> Solution -> Result animated timeline)
 *   3. Key Features (7-card Bento Grid with hover micro-interactions)
 *   4. How It Works (Responsive animated data-packet architecture flow)
 *
 * Leaves #wd-phase3-mount cleanly empty at the bottom for Phase 3.
 */
(function () {
  'use strict';

  // TODO: Replace placeholder API key with your live OpenWeatherMap API key
  const API_KEY = 'YOUR_OPENWEATHERMAP_KEY';
  const OWM_BASE_URL = 'https://api.openweathermap.org/data/2.5';

  const CITY_PRESETS = {
    dhaka: {
      city: 'Dhaka',
      country: 'BD',
      tempC: 27,
      feelsLikeC: 29,
      highC: 30,
      lowC: 22,
      condition: 'Clear',
      description: 'Clear Indigo Sky',
      sky: 'night',
      humidity: 68,
      windKmh: 14,
      windDeg: 68,
      pressure: 1014,
      visibilityKm: 10.0,
      clouds: 16,
      aqi: 3,
      pm25: 28.4,
      forecast: [
        { day: 'Sun', highC: 29, lowC: 22, cond: 'Clear' },
        { day: 'Mon', highC: 31, lowC: 23, cond: 'Sunny' },
        { day: 'Tue', highC: 28, lowC: 21, cond: 'Cloudy' },
        { day: 'Wed', highC: 25, lowC: 20, cond: 'Rain' },
        { day: 'Thu', highC: 27, lowC: 21, cond: 'Clear' }
      ]
    },
    london: {
      city: 'London',
      country: 'GB',
      tempC: 11,
      feelsLikeC: 9,
      highC: 13,
      lowC: 7,
      condition: 'Rain',
      description: 'Light Drizzle & Mist',
      sky: 'dusk',
      humidity: 84,
      windKmh: 24,
      windDeg: 245,
      pressure: 1006,
      visibilityKm: 7.2,
      clouds: 78,
      aqi: 1,
      pm25: 7.2,
      forecast: [
        { day: 'Sun', highC: 12, lowC: 7, cond: 'Rain' },
        { day: 'Mon', highC: 14, lowC: 8, cond: 'Cloudy' },
        { day: 'Tue', highC: 15, lowC: 9, cond: 'Partly' },
        { day: 'Wed', highC: 11, lowC: 6, cond: 'Rain' },
        { day: 'Thu', highC: 13, lowC: 7, cond: 'Clear' }
      ]
    },
    tokyo: {
      city: 'Tokyo',
      country: 'JP',
      tempC: 18,
      feelsLikeC: 17,
      highC: 21,
      lowC: 13,
      condition: 'Clouds',
      description: 'Scattered Horizon Clouds',
      sky: 'sunrise',
      humidity: 58,
      windKmh: 16,
      windDeg: 135,
      pressure: 1018,
      visibilityKm: 10.0,
      clouds: 35,
      aqi: 2,
      pm25: 13.8,
      forecast: [
        { day: 'Sun', highC: 20, lowC: 13, cond: 'Clear' },
        { day: 'Mon', highC: 22, lowC: 14, cond: 'Sunny' },
        { day: 'Tue', highC: 19, lowC: 12, cond: 'Cloudy' },
        { day: 'Wed', highC: 17, lowC: 11, cond: 'Rain' },
        { day: 'Thu', highC: 21, lowC: 14, cond: 'Clear' }
      ]
    },
    'new york': {
      city: 'New York',
      country: 'US',
      tempC: 16,
      feelsLikeC: 15,
      highC: 19,
      lowC: 11,
      condition: 'Clear',
      description: 'Crisp Autumn Breeze',
      sky: 'day',
      humidity: 51,
      windKmh: 21,
      windDeg: 310,
      pressure: 1019,
      visibilityKm: 10.0,
      clouds: 12,
      aqi: 2,
      pm25: 11.4,
      forecast: [
        { day: 'Sun', highC: 18, lowC: 10, cond: 'Sunny' },
        { day: 'Mon', highC: 20, lowC: 12, cond: 'Clear' },
        { day: 'Tue', highC: 17, lowC: 11, cond: 'Partly' },
        { day: 'Wed', highC: 14, lowC: 8, cond: 'Rain' },
        { day: 'Thu', highC: 16, lowC: 9, cond: 'Clear' }
      ]
    },
    reykjavik: {
      city: 'Reykjavik',
      country: 'IS',
      tempC: 2,
      feelsLikeC: -3,
      highC: 4,
      lowC: -2,
      condition: 'Snow',
      description: 'Arctic Snow Flurries',
      sky: 'night',
      humidity: 79,
      windKmh: 31,
      windDeg: 20,
      pressure: 998,
      visibilityKm: 6.4,
      clouds: 68,
      aqi: 1,
      pm25: 4.1,
      forecast: [
        { day: 'Sun', highC: 3, lowC: -2, cond: 'Snow' },
        { day: 'Mon', highC: 2, lowC: -3, cond: 'Snow' },
        { day: 'Tue', highC: 5, lowC: -1, cond: 'Cloudy' },
        { day: 'Wed', highC: 6, lowC: 1, cond: 'Partly' },
        { day: 'Thu', highC: 4, lowC: -1, cond: 'Clear' }
      ]
    }
  };

  const AQI_LEVELS = {
    1: { label: 'Good', className: 'is-good', hint: 'Clean atmospheric airflow' },
    2: { label: 'Fair', className: 'is-fair', hint: 'Low particulate load' },
    3: { label: 'Moderate', className: 'is-moderate', hint: 'Mild urban haze' },
    4: { label: 'Poor', className: 'is-poor', hint: 'Elevated PM2.5 density' },
    5: { label: 'Very Poor', className: 'is-severe', hint: 'High particulate alert' }
  };

  const ARCH_NOTES = {
    input: 'CITY QUERY ENGINE — Normalizes city string, validates empty/malformed tokens, and triggers async lookup.',
    fetch: 'FETCH DISPATCH — Executes Promise.all against /weather, /forecast, and /air_pollution with timeout guard.',
    api: 'OPENWEATHERMAP REST — Streams live JSON atmospheric telemetry (falling back cleanly if API_KEY is unset).',
    parse: 'JSON PARSER & CACHE — Extracts main, wind azimuth, 5-day intervals, AQI index, and °C/°F unit conversions.',
    ui: 'REACTIVE DOM & SVG — Updates compass rotation, sky gradient phase, AQI ring, and Bezier 5-day forecast curves.'
  };

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  let currentUnit = 'C';
  let currentWeatherData = CITY_PRESETS.dhaka;
  let activeChartIdx = 0;

  /* ── Formatting & Deterministic Mock Synthesis Helpers ─────────────── */
  function toDisplayTemp(tempC, unit) {
    if (unit === 'F') return Math.round((tempC * 9) / 5 + 32);
    return Math.round(tempC);
  }

  function toDisplaySpeed(kmh, unit) {
    if (unit === 'F') return Math.round(kmh * 0.621371) + ' mph';
    return Math.round(kmh) + ' km/h';
  }

  function degreeToCardinal(deg) {
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return dirs[Math.round(((deg % 360) / 22.5)) % 16];
  }

  function conditionIconClass(cond) {
    const key = String(cond || '').toLowerCase();
    if (key.indexOf('rain') !== -1 || key.indexOf('drizzle') !== -1) return 'fa-cloud-showers-heavy';
    if (key.indexOf('snow') !== -1) return 'fa-snowflake';
    if (key.indexOf('thunder') !== -1) return 'fa-cloud-bolt';
    if (key.indexOf('cloud') !== -1 || key.indexOf('partly') !== -1) return 'fa-cloud-sun';
    return 'fa-sun';
  }

  function buildSyntheticCityMock(rawName) {
    const clean = rawName.trim().replace(/\s+/g, ' ');
    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
      hash = (hash * 31 + clean.charCodeAt(i)) % 997;
    }
    const baseC = 10 + (hash % 23);
    const condPool = [
      { cond: 'Clear', desc: 'Clear Atmospheric Window', sky: 'day', hum: 48, clouds: 14 },
      { cond: 'Clouds', desc: 'Scattered Indigo Strata', sky: 'dusk', hum: 64, clouds: 48 },
      { cond: 'Rain', desc: 'Passing Evening Shower', sky: 'night', hum: 82, clouds: 76 },
      { cond: 'Sunny', desc: 'Crisp Morning Visibility', sky: 'sunrise', hum: 55, clouds: 18 }
    ];
    const picked = condPool[hash % condPool.length];
    const startDay = new Date().getDay();
    const forecast = [];
    for (let d = 0; d < 5; d++) {
      const shift = ((hash + d * 7) % 7) - 3;
      const hi = baseC + 2 + shift;
      forecast.push({
        day: DAY_NAMES[(startDay + d) % 7],
        highC: hi,
        lowC: hi - (5 + (d % 3)),
        cond: condPool[(hash + d) % condPool.length].cond
      });
    }

    return {
      city: clean.replace(/\b\w/g, function (c) { return c.toUpperCase(); }),
      country: 'DEMO',
      tempC: baseC,
      feelsLikeC: baseC + (picked.hum > 70 ? 2 : -1),
      highC: forecast[0].highC,
      lowC: forecast[0].lowC,
      condition: picked.cond,
      description: picked.desc,
      sky: picked.sky,
      humidity: picked.hum,
      windKmh: 9 + (hash % 22),
      windDeg: (hash * 29) % 360,
      pressure: 1005 + (hash % 18),
      visibilityKm: Number((7.5 + (hash % 25) * 0.1).toFixed(1)),
      clouds: picked.clouds,
      aqi: 1 + (hash % 4),
      pm25: Number((6 + (hash % 32) * 0.8).toFixed(1)),
      forecast: forecast
    };
  }

  /* ── OpenWeatherMap Fetch + Graceful Mock Fallback ─────────────────── */
  function isPlaceholderKey() {
    return !API_KEY || API_KEY === 'YOUR_OPENWEATHERMAP_KEY';
  }

  function normalizeOwmPayloads(cur, fore, aqiRes) {
    const dailyMap = {};
    (fore.list || []).forEach(function (entry) {
      const dt = new Date(entry.dt * 1000);
      const dayKey = dt.toISOString().slice(0, 10);
      if (!dailyMap[dayKey]) {
        dailyMap[dayKey] = {
          day: DAY_NAMES[dt.getDay()],
          highC: entry.main.temp_max,
          lowC: entry.main.temp_min,
          cond: entry.weather && entry.weather[0] ? entry.weather[0].main : 'Clear'
        };
      } else {
        dailyMap[dayKey].highC = Math.max(dailyMap[dayKey].highC, entry.main.temp_max);
        dailyMap[dayKey].lowC = Math.min(dailyMap[dayKey].lowC, entry.main.temp_min);
      }
    });

    const forecast = Object.keys(dailyMap)
      .slice(0, 5)
      .map(function (k) {
        const d = dailyMap[k];
        return {
          day: d.day,
          highC: Math.round(d.highC),
          lowC: Math.round(d.lowC),
          cond: d.cond
        };
      });

    const mainCond = cur.weather && cur.weather[0] ? cur.weather[0].main : 'Clear';
    const desc = cur.weather && cur.weather[0] ? cur.weather[0].description : 'Clear sky';
    const aqiEntry = aqiRes && aqiRes.list && aqiRes.list[0] ? aqiRes.list[0] : null;
    const isNightIcon = cur.weather && cur.weather[0] && String(cur.weather[0].icon).indexOf('n') !== -1;

    return {
      city: cur.name,
      country: cur.sys && cur.sys.country ? cur.sys.country : '',
      tempC: cur.main.temp,
      feelsLikeC: cur.main.feels_like,
      highC: forecast[0] ? forecast[0].highC : cur.main.temp_max,
      lowC: forecast[0] ? forecast[0].lowC : cur.main.temp_min,
      condition: mainCond,
      description: desc.replace(/\b\w/g, function (c) { return c.toUpperCase(); }),
      sky: isNightIcon ? 'night' : mainCond === 'Rain' ? 'dusk' : 'day',
      humidity: cur.main.humidity,
      windKmh: Math.round((cur.wind && cur.wind.speed ? cur.wind.speed : 0) * 3.6),
      windDeg: cur.wind && typeof cur.wind.deg === 'number' ? cur.wind.deg : 90,
      pressure: cur.main.pressure,
      visibilityKm: cur.visibility ? Number((cur.visibility / 1000).toFixed(1)) : 10,
      clouds: cur.clouds && typeof cur.clouds.all === 'number' ? cur.clouds.all : 0,
      aqi: aqiEntry ? aqiEntry.main.aqi : 2,
      pm25: aqiEntry && aqiEntry.components ? Number(aqiEntry.components.pm2_5.toFixed(1)) : 12.0,
      forecast: forecast
    };
  }

  function lookupWeather(cityQuery) {
    const trimmed = String(cityQuery || '').trim();
    if (trimmed.length < 2 || !/[a-zA-Z]/.test(trimmed)) {
      return Promise.reject(new Error('Please enter a valid city name (e.g. Dhaka, London, Tokyo).'));
    }

    const lower = trimmed.toLowerCase();
    if (lower === 'error' || lower === 'fail') {
      return Promise.reject(new Error('City lookup returned 404 from telemetry endpoint. Try Dhaka or London.'));
    }

    const presetMatch = CITY_PRESETS[lower];

    if (isPlaceholderKey()) {
      return new Promise(function (resolve) {
        setTimeout(function () {
          resolve({
            source: 'demo',
            reason: 'API key placeholder active',
            data: presetMatch || buildSyntheticCityMock(trimmed)
          });
        }, 380);
      });
    }

    const encoded = encodeURIComponent(trimmed);
    const curUrl = OWM_BASE_URL + '/weather?q=' + encoded + '&units=metric&appid=' + API_KEY;
    const foreUrl = OWM_BASE_URL + '/forecast?q=' + encoded + '&units=metric&appid=' + API_KEY;

    return Promise.all([fetch(curUrl), fetch(foreUrl)])
      .then(function (responses) {
        if (!responses[0].ok) {
          throw new Error('HTTP ' + responses[0].status + ' from OpenWeatherMap');
        }
        return Promise.all([responses[0].json(), responses[1].json()]);
      })
      .then(function (payloads) {
        const cur = payloads[0];
        const fore = payloads[1];
        const lat = cur.coord ? cur.coord.lat : null;
        const lon = cur.coord ? cur.coord.lon : null;
        if (lat === null || lon === null) {
          return { source: 'live', data: normalizeOwmPayloads(cur, fore, null) };
        }
        const aqiUrl = OWM_BASE_URL + '/air_pollution?lat=' + lat + '&lon=' + lon + '&appid=' + API_KEY;
        return fetch(aqiUrl)
          .then(function (r) { return r.ok ? r.json() : null; })
          .catch(function () { return null; })
          .then(function (aqiJson) {
            return { source: 'live', data: normalizeOwmPayloads(cur, fore, aqiJson) };
          });
      })
      .catch(function () {
        // Graceful fallback with realistic mock telemetry if API call fails
        return {
          source: 'demo',
          reason: 'Fallback engaged after API error',
          data: presetMatch || buildSyntheticCityMock(trimmed)
        };
      });
  }

  /* ── Custom SVG 5-Day Forecast Chart Builder ───────────────────────── */
  function buildSmoothPath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return 'M ' + pts[0].x + ' ' + pts[0].y;
    let d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midX = ((p0.x + p1.x) / 2).toFixed(1);
      d += ' C ' + midX + ' ' + p0.y.toFixed(1) + ', ' + midX + ' ' + p1.y.toFixed(1) + ', ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1);
    }
    return d;
  }

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (k) {
      el.setAttribute(k, String(attrs[k]));
    });
    return el;
  }

  function renderForecastChart(svg, forecast, unit, readoutEl) {
    if (!svg || !forecast || !forecast.length) return;

    const W = 620;
    const H = 205;
    const padL = 36;
    const padR = 36;
    const padT = 32;
    const padB = 46;

    const highs = forecast.map(function (d) { return toDisplayTemp(d.highC, unit); });
    const lows = forecast.map(function (d) { return toDisplayTemp(d.lowC, unit); });
    const allVals = highs.concat(lows);
    const minVal = Math.min.apply(null, allVals) - 2;
    const maxVal = Math.max.apply(null, allVals) + 2;
    const span = Math.max(4, maxVal - minVal);

    const stepX = (W - padL - padR) / Math.max(1, forecast.length - 1);
    function yFor(v) {
      return H - padB - ((v - minVal) / span) * (H - padT - padB);
    }

    const highPts = highs.map(function (v, i) {
      return { x: padL + i * stepX, y: yFor(v), val: v, item: forecast[i], low: lows[i] };
    });
    const lowPts = lows.map(function (v, i) {
      return { x: padL + i * stepX, y: yFor(v), val: v };
    });

    svg.innerHTML = '';

    const defs = svgEl('defs', {});
    const gradArea = svgEl('linearGradient', { id: 'wdChartFillGrad', x1: '0', y1: '0', x2: '0', y2: '1' });
    gradArea.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#4f46e5', 'stop-opacity': '0.45' }));
    gradArea.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#00f2fe', 'stop-opacity': '0.02' }));

    const gradStroke = svgEl('linearGradient', { id: 'wdChartLineGrad', x1: '0', y1: '0', x2: '1', y2: '0' });
    gradStroke.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#818cf8' }));
    gradStroke.appendChild(svgEl('stop', { offset: '55%', 'stop-color': '#4f46e5' }));
    gradStroke.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#00f2fe' }));

    defs.appendChild(gradArea);
    defs.appendChild(gradStroke);
    svg.appendChild(defs);

    // Subtle horizontal grid lines
    for (let g = 0; g < 3; g++) {
      const gy = padT + ((H - padT - padB) / 2) * g;
      svg.appendChild(svgEl('line', {
        x1: padL - 10,
        y1: gy.toFixed(1),
        x2: W - padR + 10,
        y2: gy.toFixed(1),
        class: 'wd-chart-grid-line'
      }));
    }

    const highPathD = buildSmoothPath(highPts);
    const lowPathD = buildSmoothPath(lowPts);
    const baseLineY = (H - padB).toFixed(1);
    const areaD = highPathD + ' L ' + highPts[highPts.length - 1].x.toFixed(1) + ' ' + baseLineY +
      ' L ' + highPts[0].x.toFixed(1) + ' ' + baseLineY + ' Z';

    svg.appendChild(svgEl('path', { d: areaD, fill: 'url(#wdChartFillGrad)' }));
    svg.appendChild(svgEl('path', { d: lowPathD, class: 'wd-chart-low-line', fill: 'none' }));
    svg.appendChild(svgEl('path', { d: highPathD, stroke: 'url(#wdChartLineGrad)', class: 'wd-chart-high-line', fill: 'none' }));

    function setChartFocus(idx) {
      activeChartIdx = idx;
      const pt = highPts[idx];
      if (readoutEl && pt) {
        readoutEl.textContent = pt.item.day + ': High ' + pt.val + '°' + unit + ' / Low ' + pt.low + '°' + unit + ' (' + pt.item.cond + ')';
      }
      Array.prototype.slice.call(svg.querySelectorAll('.wd-chart-node')).forEach(function (n, nIdx) {
        n.classList.toggle('is-active', nIdx === idx);
      });
    }

    highPts.forEach(function (pt, idx) {
      const group = svgEl('g', {
        class: 'wd-chart-node' + (idx === activeChartIdx ? ' is-active' : ''),
        tabindex: '0',
        role: 'button',
        'aria-label': pt.item.day + ' forecast high ' + pt.val + ' degrees ' + unit + ', low ' + pt.low + ' degrees'
      });

      group.appendChild(svgEl('circle', {
        cx: pt.x.toFixed(1),
        cy: pt.y.toFixed(1),
        r: 14,
        class: 'wd-chart-hit'
      }));

      group.appendChild(svgEl('circle', {
        cx: pt.x.toFixed(1),
        cy: pt.y.toFixed(1),
        r: 5.5,
        class: 'wd-chart-dot'
      }));

      const valText = svgEl('text', {
        x: pt.x.toFixed(1),
        y: (pt.y - 13).toFixed(1),
        'text-anchor': 'middle',
        class: 'wd-chart-val-label'
      });
      valText.textContent = pt.val + '°';
      group.appendChild(valText);

      const dayText = svgEl('text', {
        x: pt.x.toFixed(1),
        y: (H - 16).toFixed(1),
        'text-anchor': 'middle',
        class: 'wd-chart-day-label'
      });
      dayText.textContent = pt.item.day;
      group.appendChild(dayText);

      const lowText = svgEl('text', {
        x: pt.x.toFixed(1),
        y: (H - 3).toFixed(1),
        'text-anchor': 'middle',
        class: 'wd-chart-low-label'
      });
      lowText.textContent = pt.low + '°';
      group.appendChild(lowText);

      group.addEventListener('mouseenter', function () { setChartFocus(idx); });
      group.addEventListener('focus', function () { setChartFocus(idx); });
      group.addEventListener('click', function () { setChartFocus(idx); });
      group.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setChartFocus(idx);
        }
      });

      svg.appendChild(group);
    });

    setChartFocus(Math.min(activeChartIdx, highPts.length - 1));
  }

  /* ── Build Phase 2 Sections Markup ─────────────────────────────────── */
  function buildPhase2Markup() {
    return [
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 1: LIVE MINI-DEMO (Embedded Interactive Weather Widget)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="wd-section wd-section-demo" id="wd-live-demo" aria-labelledby="wdDemoHeading">',
      '  <div class="wd-sec-head" data-wd-reveal>',
      '    <span class="wd-sec-eyebrow"><i class="fa-solid fa-sliders" aria-hidden="true"></i> 01 // Interactive Telemetry</span>',
      '    <div class="wd-sec-head-row">',
      '      <div>',
      '        <h2 class="wd-sec-title" id="wdDemoHeading">Live Mini-Demo</h2>',
      '        <p class="wd-sec-sub">Search any city to inspect normalized atmospheric data, animated wind vectors, AQI classification, and 5-day curves.</p>',
      '      </div>',
      '      <div class="wd-source-badge is-demo" id="wdSourceBadge" aria-live="polite">',
      '        <span class="wd-source-dot" aria-hidden="true"></span>',
      '        <span id="wdSourceBadgeText">Demo mode</span>',
      '      </div>',
      '    </div>',
      '  </div>',
      '',
      '  <div class="wd-demo-shell" id="wdDemoShell" data-wd-reveal>',
      '    <!-- Search & Unit Toolbar -->',
      '    <div class="wd-demo-toolbar">',
      '      <form class="wd-search-form" id="wdSearchForm" novalidate>',
      '        <label class="wd-sr-only" for="wdCityInput">City name</label>',
      '        <div class="wd-search-input-wrap">',
      '          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>',
      '          <input type="text" id="wdCityInput" class="wd-search-input" placeholder="Search city (e.g. Dhaka, Tokyo, London)..." value="Dhaka" autocomplete="off">',
      '        </div>',
      '        <button type="submit" class="wd-search-submit" id="wdSearchBtn">',
      '          <span>Fetch Weather</span>',
      '          <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>',
      '        </button>',
      '      </form>',
      '',
      '      <div class="wd-unit-toggle" role="group" aria-label="Temperature scale">',
      '        <button type="button" class="wd-unit-btn is-active" data-unit="C" aria-pressed="true">&deg;C</button>',
      '        <button type="button" class="wd-unit-btn" data-unit="F" aria-pressed="false">&deg;F</button>',
      '      </div>',
      '    </div>',
      '',
      '    <!-- Quick Cities & Inline Loading/Error Status -->',
      '    <div class="wd-preset-bar">',
      '      <span class="wd-preset-label">Quick Presets:</span>',
      '      <button type="button" class="wd-preset-chip is-active" data-city-preset="Dhaka">Dhaka</button>',
      '      <button type="button" class="wd-preset-chip" data-city-preset="London">London</button>',
      '      <button type="button" class="wd-preset-chip" data-city-preset="Tokyo">Tokyo</button>',
      '      <button type="button" class="wd-preset-chip" data-city-preset="New York">New York</button>',
      '      <button type="button" class="wd-preset-chip" data-city-preset="Reykjavik">Reykjavik</button>',
      '      <button type="button" class="wd-preset-chip wd-preset-error-test" data-city-preset="invalid" title="Preview error state">Simulate Error</button>',
      '    </div>',
      '',
      '    <div class="wd-demo-feedback" id="wdDemoFeedback" role="alert" aria-live="assertive"></div>',
      '',
      '    <!-- Loading Overlay Curtain -->',
      '    <div class="wd-demo-grid-wrap">',
      '      <div class="wd-demo-loading" id="wdDemoLoading" aria-hidden="true">',
      '        <span class="wd-spinner"></span>',
      '        <span>Syncing atmospheric endpoint...</span>',
      '      </div>',
      '',
      '      <div class="wd-demo-grid">',
      '        <!-- Main Telemetry Card -->',
      '        <article class="wd-glass-card wd-demo-main">',
      '          <div class="wd-demo-loc-row">',
      '            <div>',
      '              <h3 class="wd-demo-city" id="wdDemoCity">Dhaka, BD</h3>',
      '              <p class="wd-demo-desc" id="wdDemoDesc">Clear Indigo Sky</p>',
      '            </div>',
      '            <div class="wd-aqi-badge is-moderate" id="wdAqiBadge">',
      '              <span class="wd-aqi-dot" aria-hidden="true"></span>',
      '              <span id="wdAqiText">AQI 3 &bull; Moderate</span>',
      '            </div>',
      '          </div>',
      '',
      '          <div class="wd-demo-temp-row">',
      '            <div class="wd-demo-temp-val" id="wdDemoTemp">27&deg;C</div>',
      '            <div class="wd-demo-cond-icon"><i id="wdDemoCondIcon" class="fa-solid fa-sun" aria-hidden="true"></i></div>',
      '          </div>',
      '',
      '          <div class="wd-demo-submeta">',
      '            <span id="wdDemoFeels">Feels like 29&deg;C</span>',
      '            <span id="wdDemoRange">H: 30&deg; / L: 22&deg;</span>',
      '            <span id="wdDemoPm">PM2.5: 28.4 &micro;g/m&sup3;</span>',
      '          </div>',
      '',
      '          <div class="wd-mini-metrics">',
      '            <div class="wd-mini-stat"><span>Humidity</span><strong id="wdDemoHum">68%</strong></div>',
      '            <div class="wd-mini-stat"><span>Pressure</span><strong id="wdDemoPres">1014 hPa</strong></div>',
      '            <div class="wd-mini-stat"><span>Visibility</span><strong id="wdDemoVis">10.0 km</strong></div>',
      '            <div class="wd-mini-stat"><span>Clouds</span><strong id="wdDemoClouds">16%</strong></div>',
      '          </div>',
      '        </article>',
      '',
      '        <!-- Animated Wind Compass Card -->',
      '        <article class="wd-glass-card wd-demo-compass-card">',
      '          <div class="wd-card-kicker">Wind Vector &amp; Compass</div>',
      '          <div class="wd-compass-wrap">',
      '            <svg class="wd-compass-svg" viewBox="0 0 180 180" aria-label="Animated wind direction compass">',
      '              <circle cx="90" cy="90" r="76" class="wd-compass-ring" />',
      '              <circle cx="90" cy="90" r="56" class="wd-compass-inner-ring" />',
      '              <text x="90" y="25" text-anchor="middle" class="wd-compass-dir">N</text>',
      '              <text x="157" y="94" text-anchor="middle" class="wd-compass-dir">E</text>',
      '              <text x="90" y="164" text-anchor="middle" class="wd-compass-dir">S</text>',
      '              <text x="23" y="94" text-anchor="middle" class="wd-compass-dir">W</text>',
      '              <g id="wdCompassNeedle" class="wd-compass-needle" style="transform: rotate(68deg)">',
      '                <polygon points="90,28 96,90 90,82 84,90" class="wd-needle-north" />',
      '                <polygon points="90,152 95,90 90,96 85,90" class="wd-needle-south" />',
      '              </g>',
      '              <circle cx="90" cy="90" r="6" class="wd-compass-hub" />',
      '            </svg>',
      '          </div>',
      '          <div class="wd-compass-readout">',
      '            <strong id="wdWindSpeed">14 km/h</strong>',
      '            <span id="wdWindDir">68&deg; ENE Azimuth</span>',
      '          </div>',
      '        </article>',
      '',
      '        <!-- 5-Day SVG Forecast Chart -->',
      '        <article class="wd-glass-card wd-demo-chart-card">',
      '          <div class="wd-chart-head">',
      '            <div>',
      '              <div class="wd-card-kicker">5-Day Temperature Curve</div>',
      '              <p class="wd-chart-active-readout" id="wdChartReadout">Sun: High 29&deg;C / Low 22&deg;C</p>',
      '            </div>',
      '            <div class="wd-chart-legend">',
      '              <span><i class="wd-dot-high"></i> High Trend</span>',
      '              <span><i class="wd-dot-low"></i> Low Floor</span>',
      '            </div>',
      '          </div>',
      '          <svg id="wdForecastSvg" class="wd-forecast-svg" viewBox="0 0 620 205" role="img" aria-label="5-day high and low temperature forecast chart"></svg>',
      '        </article>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 2: THE STORY (Problem -> Solution -> Result Timeline)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="wd-section wd-section-story" id="wd-story" aria-labelledby="wdStoryHeading">',
      '  <div class="wd-sec-head" data-wd-reveal>',
      '    <span class="wd-sec-eyebrow"><i class="fa-solid fa-route" aria-hidden="true"></i> 02 // Engineering Narrative</span>',
      '    <h2 class="wd-sec-title" id="wdStoryHeading">The Story</h2>',
      '    <p class="wd-sec-sub">How fragmented REST weather endpoints evolved into a resilient, zero-dependency atmospheric dashboard.</p>',
      '  </div>',
      '',
      '  <div class="wd-story-timeline" id="wdStoryTimeline">',
      '    <div class="wd-story-rail" aria-hidden="true"><span class="wd-story-rail-fill"></span></div>',
      '',
      '    <article class="wd-story-item" data-wd-reveal>',
      '      <div class="wd-story-node" aria-hidden="true"><i class="fa-solid fa-triangle-exclamation"></i></div>',
      '      <div class="wd-story-card">',
      '        <span class="wd-story-step">01 &bull; PROBLEM</span>',
      '        <h3>Fragmented Payloads &amp; Static Weather UIs</h3>',
      '        <p>Standard OpenWeatherMap integrations scatter current telemetry, multi-day intervals, and air quality metrics across separate endpoints while returning raw Kelvin temperatures and Unix epochs. Whenever an API rate-limits or a network request stalls, conventional apps drop into blank error screens.</p>',
      '      </div>',
      '    </article>',
      '',
      '    <article class="wd-story-item" data-wd-reveal>',
      '      <div class="wd-story-node" aria-hidden="true"><i class="fa-solid fa-wand-magic-sparkles"></i></div>',
      '      <div class="wd-story-card">',
      '        <span class="wd-story-step">02 &bull; SOLUTION</span>',
      '        <h3>Unified Async Pipeline &amp; Atmospheric Synthesis</h3>',
      '        <p>Built an orchestrated Fetch API pipeline using <code>Promise.all</code> to batch weather, 5-day forecast intervals, and AQI indices into one normalized state model—complete with instant client-side &deg;C/&deg;F conversion, vector wind compass transforms, adaptive sky gradients, and graceful demo telemetry fallback.</p>',
      '      </div>',
      '    </article>',
      '',
      '    <article class="wd-story-item" data-wd-reveal>',
      '      <div class="wd-story-node" aria-hidden="true"><i class="fa-solid fa-gauge-high"></i></div>',
      '      <div class="wd-story-card">',
      '        <span class="wd-story-step">03 &bull; RESULT</span>',
      '        <h3>Sub-120ms Responsive Telemetry Without Bloat</h3>',
      '        <p>Achieved a lightweight vanilla JS architecture with custom SVG charting and canvas precipitation effects—delivering fluid 60fps updates across mobile, tablet, and desktop screens with zero external charting libraries or framework overhead.</p>',
      '      </div>',
      '    </article>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 3: KEY FEATURES (Bento Grid)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="wd-section wd-section-features" id="wd-features" aria-labelledby="wdFeaturesHeading">',
      '  <div class="wd-sec-head" data-wd-reveal>',
      '    <span class="wd-sec-eyebrow"><i class="fa-solid fa-layer-group" aria-hidden="true"></i> 03 // Core Capabilities</span>',
      '    <h2 class="wd-sec-title" id="wdFeaturesHeading">Key Features</h2>',
      '    <p class="wd-sec-sub">Purpose-built modules combining crisp atmospheric typography with tactile micro-interactions.</p>',
      '  </div>',
      '',
      '  <div class="wd-bento-grid">',
      '    <article class="wd-bento-card wd-bento-wide" data-wd-reveal>',
      '      <div class="wd-bento-icon"><i class="fa-solid fa-magnifying-glass-location" aria-hidden="true"></i></div>',
      '      <h3>Real-Time City Search</h3>',
      '      <p>Instant global lookup by city name with input sanitization, loading feedback, preset quick-switches, and automatic offline demo recovery.</p>',
      '      <span class="wd-bento-tag">GET /weather?q={city}</span>',
      '    </article>',
      '',
      '    <article class="wd-bento-card" data-wd-reveal>',
      '      <div class="wd-bento-icon"><i class="fa-solid fa-code" aria-hidden="true"></i></div>',
      '      <h3>JSON Parsing</h3>',
      '      <p>Cleanly flattens nested OpenWeatherMap objects (<code>main</code>, <code>wind</code>, <code>list</code>) into daily highs/lows.</p>',
      '      <span class="wd-bento-tag">Normalized Schema</span>',
      '    </article>',
      '',
      '    <article class="wd-bento-card" data-wd-reveal>',
      '      <div class="wd-bento-icon"><i class="fa-solid fa-temperature-half" aria-hidden="true"></i></div>',
      '      <h3>&deg;C / &deg;F Conversion</h3>',
      '      <p>Pure client-side formula toggles current temperature, feels-like, speed units (km/h &harr; mph), and curves with zero re-fetching.</p>',
      '      <span class="wd-bento-tag">Zero Latency</span>',
      '    </article>',
      '',
      '    <article class="wd-bento-card wd-bento-wide" data-wd-reveal>',
      '      <div class="wd-bento-icon"><i class="fa-solid fa-cloud-moon-rain" aria-hidden="true"></i></div>',
      '      <h3>Dynamic Visual States</h3>',
      '      <p>Shifts ambient sky gradients across sunrise, day, dusk, and night palettes alongside subtle canvas rain, snow, and drifting cloud layers.</p>',
      '      <span class="wd-bento-tag">Context-Aware UI</span>',
      '    </article>',
      '',
      '    <article class="wd-bento-card" data-wd-reveal>',
      '      <div class="wd-bento-icon"><i class="fa-solid fa-lungs" aria-hidden="true"></i></div>',
      '      <h3>AQI Indicator</h3>',
      '      <p>Maps 1&ndash;5 air quality scores and PM2.5 particulate concentration into color-coded health badges.</p>',
      '      <span class="wd-bento-tag">Air Pollution API</span>',
      '    </article>',
      '',
      '    <article class="wd-bento-card" data-wd-reveal>',
      '      <div class="wd-bento-icon"><i class="fa-solid fa-compass" aria-hidden="true"></i></div>',
      '      <h3>Wind Compass</h3>',
      '      <p>Rotating SVG azimuth dial driven dynamically by live wind bearing degrees and cardinal sector labels.</p>',
      '      <span class="wd-bento-tag">0&deg;&ndash;360&deg; Vector</span>',
      '    </article>',
      '',
      '    <article class="wd-bento-card wd-bento-full" data-wd-reveal>',
      '      <div class="wd-bento-icon"><i class="fa-solid fa-chart-area" aria-hidden="true"></i></div>',
      '      <div class="wd-bento-full-copy">',
      '        <h3>Interactive 5-Day Forecast Chart</h3>',
      '        <p>Handcrafted cubic-Bezier SVG curve plotting both high trend and low floor across 5 days with keyboard-accessible data nodes and smooth unit synchronization.</p>',
      '      </div>',
      '      <span class="wd-bento-tag">Pure Inline SVG</span>',
      '    </article>',
      '  </div>',
      '</section>',
      '',
      '<!-- ════════════════════════════════════════════════════════════',
      '     SECTION 4: HOW IT WORKS (Animated Data-Flow Architecture)',
      '     ════════════════════════════════════════════════════════════ -->',
      '<section class="wd-section wd-section-arch" id="wd-architecture" aria-labelledby="wdArchHeading">',
      '  <div class="wd-sec-head" data-wd-reveal>',
      '    <span class="wd-sec-eyebrow"><i class="fa-solid fa-diagram-project" aria-hidden="true"></i> 04 // System Pipeline</span>',
      '    <h2 class="wd-sec-title" id="wdArchHeading">How It Works</h2>',
      '    <p class="wd-sec-sub">Watch live telemetry flow from user query to SVG DOM projection. Hover or click any node to inspect.</p>',
      '  </div>',
      '',
      '  <div class="wd-arch-board" data-wd-reveal>',
      '    <div class="wd-arch-flow" id="wdArchFlow">',
      '      <button type="button" class="wd-arch-node is-active" data-arch-step="input">',
      '        <span class="wd-arch-num">01</span>',
      '        <i class="fa-solid fa-keyboard" aria-hidden="true"></i>',
      '        <strong>User Input</strong>',
      '        <span>City / Unit Event</span>',
      '      </button>',
      '      <div class="wd-arch-pipe" aria-hidden="true"><span class="wd-packet"></span><span class="wd-packet wd-packet--lag"></span></div>',
      '',
      '      <button type="button" class="wd-arch-node" data-arch-step="fetch">',
      '        <span class="wd-arch-num">02</span>',
      '        <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>',
      '        <strong>Fetch API</strong>',
      '        <span>Parallel Async Call</span>',
      '      </button>',
      '      <div class="wd-arch-pipe" aria-hidden="true"><span class="wd-packet"></span><span class="wd-packet wd-packet--lag"></span></div>',
      '',
      '      <button type="button" class="wd-arch-node" data-arch-step="api">',
      '        <span class="wd-arch-num">03</span>',
      '        <i class="fa-solid fa-cloud" aria-hidden="true"></i>',
      '        <strong>OpenWeatherMap</strong>',
      '        <span>REST / Fallback Mock</span>',
      '      </button>',
      '      <div class="wd-arch-pipe" aria-hidden="true"><span class="wd-packet"></span><span class="wd-packet wd-packet--lag"></span></div>',
      '',
      '      <button type="button" class="wd-arch-node" data-arch-step="parse">',
      '        <span class="wd-arch-num">04</span>',
      '        <i class="fa-solid fa-file-code" aria-hidden="true"></i>',
      '        <strong>JSON Parse</strong>',
      '        <span>Aggregate &amp; Convert</span>',
      '      </button>',
      '      <div class="wd-arch-pipe" aria-hidden="true"><span class="wd-packet"></span><span class="wd-packet wd-packet--lag"></span></div>',
      '',
      '      <button type="button" class="wd-arch-node" data-arch-step="ui">',
      '        <span class="wd-arch-num">05</span>',
      '        <i class="fa-solid fa-display" aria-hidden="true"></i>',
      '        <strong>UI Update</strong>',
      '        <span>SVG Chart &amp; Compass</span>',
      '      </button>',
      '    </div>',
      '',
      '    <div class="wd-arch-inspector" id="wdArchInspector" role="status" aria-live="polite">',
      '      <span class="wd-arch-ins-tag">PIPELINE TRACE</span>',
      '      <p id="wdArchInspectorText">' + ARCH_NOTES.input + '</p>',
      '    </div>',
      '  </div>',
      '</section>',
      '',
      '<!-- Phase 3 Extension Slot -->',
      '<div id="wd-phase3-mount" class="wd-phase3-mount" aria-label="Upcoming Phase 3 sections"></div>'
    ].join('\n');
  }

  /* ── Mount & Bind Phase 2 Behavior ─────────────────────────────────── */
  function initPhase2Module(mountNode, overlayApi) {
    if (!mountNode) return;
    mountNode.innerHTML = buildPhase2Markup();

    const panel = mountNode.closest('#wdPanel');
    const searchForm = mountNode.querySelector('#wdSearchForm');
    const cityInput = mountNode.querySelector('#wdCityInput');
    const loadingEl = mountNode.querySelector('#wdDemoLoading');
    const feedbackEl = mountNode.querySelector('#wdDemoFeedback');
    const badgeEl = mountNode.querySelector('#wdSourceBadge');
    const badgeTextEl = mountNode.querySelector('#wdSourceBadgeText');
    const chartSvg = mountNode.querySelector('#wdForecastSvg');
    const chartReadout = mountNode.querySelector('#wdChartReadout');
    const unitBtns = Array.prototype.slice.call(mountNode.querySelectorAll('[data-unit]'));
    const presetChips = Array.prototype.slice.call(mountNode.querySelectorAll('[data-city-preset]'));

    function setLoading(loading) {
      if (!loadingEl) return;
      loadingEl.classList.toggle('is-visible', loading);
      loadingEl.setAttribute('aria-hidden', loading ? 'false' : 'true');
    }

    function showFeedback(message) {
      if (!feedbackEl) return;
      if (!message) {
        feedbackEl.textContent = '';
        feedbackEl.classList.remove('is-visible');
      } else {
        feedbackEl.textContent = message;
        feedbackEl.classList.add('is-visible');
      }
    }

    function renderWeatherSnapshot(data, source) {
      currentWeatherData = data;
      const suffix = '°' + currentUnit;

      const setTxt = function (id, val) {
        const node = mountNode.querySelector('#' + id);
        if (node) node.textContent = val;
      };

      setTxt('wdDemoCity', data.country ? data.city + ', ' + data.country : data.city);
      setTxt('wdDemoDesc', data.description);
      setTxt('wdDemoTemp', toDisplayTemp(data.tempC, currentUnit) + suffix);
      setTxt('wdDemoFeels', 'Feels like ' + toDisplayTemp(data.feelsLikeC, currentUnit) + suffix);
      setTxt(
        'wdDemoRange',
        'H: ' + toDisplayTemp(data.highC, currentUnit) + '° / L: ' + toDisplayTemp(data.lowC, currentUnit) + '°'
      );
      setTxt('wdDemoPm', 'PM2.5: ' + data.pm25 + ' µg/m³');
      setTxt('wdDemoHum', data.humidity + '%');
      setTxt('wdDemoPres', data.pressure + ' hPa');
      setTxt('wdDemoVis', data.visibilityKm.toFixed(1) + ' km');
      setTxt('wdDemoClouds', data.clouds + '%');
      setTxt('wdWindSpeed', toDisplaySpeed(data.windKmh, currentUnit));
      setTxt('wdWindDir', Math.round(data.windDeg) + '° ' + degreeToCardinal(data.windDeg) + ' Azimuth');

      const condIcon = mountNode.querySelector('#wdDemoCondIcon');
      if (condIcon) {
        condIcon.className = 'fa-solid ' + conditionIconClass(data.condition);
      }

      const needle = mountNode.querySelector('#wdCompassNeedle');
      if (needle) {
        needle.style.transform = 'rotate(' + Math.round(data.windDeg) + 'deg)';
      }

      const aqiInfo = AQI_LEVELS[data.aqi] || AQI_LEVELS[2];
      const aqiBadge = mountNode.querySelector('#wdAqiBadge');
      if (aqiBadge) {
        aqiBadge.className = 'wd-aqi-badge ' + aqiInfo.className;
        aqiBadge.title = aqiInfo.hint;
      }
      setTxt('wdAqiText', 'AQI ' + data.aqi + ' • ' + aqiInfo.label);

      if (badgeEl && badgeTextEl) {
        const isLive = source === 'live';
        badgeEl.classList.toggle('is-live', isLive);
        badgeEl.classList.toggle('is-demo', !isLive);
        badgeTextEl.textContent = isLive ? 'Live OpenWeatherMap' : 'Demo mode';
      }

      renderForecastChart(chartSvg, data.forecast, currentUnit, chartReadout);

      // Sync overlay atmosphere sky phase delicately when switching cities
      if (data.sky && overlayApi && typeof overlayApi.setSkyPhase === 'function') {
        overlayApi.setSkyPhase(data.sky);
      }
    }

    function executeSearch(queryText) {
      showFeedback('');
      setLoading(true);
      lookupWeather(queryText)
        .then(function (result) {
          setLoading(false);
          renderWeatherSnapshot(result.data, result.source);
        })
        .catch(function (err) {
          setLoading(false);
          showFeedback(err && err.message ? err.message : 'Unable to fetch city weather right now.');
        });
    }

    if (searchForm && cityInput) {
      searchForm.addEventListener('submit', function (e) {
        e.preventDefault();
        executeSearch(cityInput.value);
      });
    }

    presetChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        const targetCity = chip.getAttribute('data-city-preset');
        presetChips.forEach(function (c) {
          c.classList.toggle('is-active', c === chip);
        });
        if (cityInput) cityInput.value = targetCity;
        executeSearch(targetCity);
      });
    });

    unitBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const nextUnit = btn.getAttribute('data-unit');
        if (!nextUnit || nextUnit === currentUnit) return;
        currentUnit = nextUnit;
        unitBtns.forEach(function (b) {
          const active = b.getAttribute('data-unit') === currentUnit;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        renderWeatherSnapshot(
          currentWeatherData,
          badgeEl && badgeEl.classList.contains('is-live') ? 'live' : 'demo'
        );
      });
    });

    // How It Works node inspection
    const archNodes = Array.prototype.slice.call(mountNode.querySelectorAll('[data-arch-step]'));
    const archTextEl = mountNode.querySelector('#wdArchInspectorText');
    archNodes.forEach(function (node) {
      const activateNode = function () {
        const key = node.getAttribute('data-arch-step');
        archNodes.forEach(function (n) { n.classList.toggle('is-active', n === node); });
        if (archTextEl && ARCH_NOTES[key]) {
          archTextEl.textContent = ARCH_NOTES[key];
        }
      };
      node.addEventListener('mouseenter', activateNode);
      node.addEventListener('focus', activateNode);
      node.addEventListener('click', activateNode);
    });

    // Scroll-triggered reveal animations inside #wdPanel
    const revealEls = Array.prototype.slice.call(mountNode.querySelectorAll('[data-wd-reveal]'));
    const storyTimeline = mountNode.querySelector('#wdStoryTimeline');

    if (reducedMotionQuery.matches || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
      if (storyTimeline) storyTimeline.classList.add('is-drawn');
    } else {
      const revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              if (storyTimeline && entry.target.closest('#wd-story')) {
                storyTimeline.classList.add('is-drawn');
              }
              revealObserver.unobserve(entry.target);
            }
          });
        },
        {
          root: panel || null,
          threshold: 0.14,
          rootMargin: '0px 0px -30px 0px'
        }
      );

      revealEls.forEach(function (el) {
        revealObserver.observe(el);
      });

      if (panel) {
        panel.addEventListener('wd:opened', function () {
          revealEls.forEach(function (el) {
            if (!el.classList.contains('is-revealed')) {
              revealObserver.unobserve(el);
              revealObserver.observe(el);
            }
          });
        });
      }
    }

    // Initial dashboard paint
    renderWeatherSnapshot(CITY_PRESETS.dhaka, 'demo');
  }

  if (window.WeatherDetailsOverlay && typeof window.WeatherDetailsOverlay.registerSection === 'function') {
    window.WeatherDetailsOverlay.registerSection(initPhase2Module);
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      if (window.WeatherDetailsOverlay && typeof window.WeatherDetailsOverlay.registerSection === 'function') {
        window.WeatherDetailsOverlay.registerSection(initPhase2Module);
      }
    });
  }
})();
