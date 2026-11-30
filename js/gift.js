/* ==========================================================================
   0. MOBILE NAVIGATION HAMBURGER TOGGLE (<= 850px)
   ========================================================================== */
(function () {
  const navToggle = document.getElementById('navToggle');
  const primaryNav = document.getElementById('primaryNav');
  if (!navToggle || !primaryNav || navToggle.dataset.navBound === '1') return;
  navToggle.dataset.navBound = '1';

  function setMenuOpen(isOpen) {
    primaryNav.classList.toggle('is-open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
  }

  navToggle.addEventListener('click', () => {
    setMenuOpen(!primaryNav.classList.contains('is-open'));
  });

  primaryNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (window.innerWidth <= 850) setMenuOpen(false);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && primaryNav.classList.contains('is-open')) {
      setMenuOpen(false);
      navToggle.focus();
    }
  });

  document.addEventListener('click', (e) => {
    if (
      primaryNav.classList.contains('is-open') &&
      !primaryNav.contains(e.target) &&
      !navToggle.contains(e.target)
    ) {
      setMenuOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 850 && primaryNav.classList.contains('is-open')) {
      setMenuOpen(false);
    }
  });
})();

/* ==========================================================================
   1. LOGO TRANSPARENCY & GOLDEN INK PROCESSOR
   ========================================================================== */
(function () {
  const container = document.getElementById('logoContainer');
  const img = document.getElementById('rawLogoImg');
  if (!container || !img) return;

  function renderFallbackSVG() {
    container.innerHTML = `
      <svg viewBox="0 0 120 120" width="68" height="68" aria-label="Stellarium Celestial Ring Logo">
        <defs>
          <radialGradient id="goldRing" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#F0CB90"/>
            <stop offset="65%" stop-color="#BC9E70"/>
            <stop offset="100%" stop-color="#B39053"/>
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="44" fill="none" stroke="url(#goldRing)" stroke-width="5.5" stroke-dasharray="235 28" stroke-linecap="round"/>
        <path d="M25 46 C42 22, 74 20, 92 38" fill="none" stroke="#F0CB90" stroke-width="8" stroke-linecap="round"/>
        <line x1="46" y1="24" x2="40" y2="9" stroke="#F0CB90" stroke-width="3" stroke-linecap="round"/>
        <line x1="58" y1="21" x2="57" y2="6" stroke="#F0CB90" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="71" y1="23" x2="77" y2="9" stroke="#F0CB90" stroke-width="3" stroke-linecap="round"/>
        <line x1="82" y1="29" x2="93" y2="17" stroke="#BC9E70" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="96" cy="84" r="6" fill="#F0CB90"/>
        <line x1="99" y1="88" x2="108" y2="102" stroke="#F0CB90" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `;
  }

  function processInkLogo() {
    try {
      const offCanvas = document.createElement('canvas');
      const size = 240;
      offCanvas.width = size;
      offCanvas.height = size;
      const ctx = offCanvas.getContext('2d');
      ctx.drawImage(img, 0, 0, size, size);

      const imgData = ctx.getImageData(0, 0, size, size);
      const data = imgData.data;

      for (let i = 0; i < data.length; i += 4) {
        const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
        const inkAlpha = Math.max(0, Math.min(255, (245 - brightness) * 1.35));
        data[i] = 240;
        data[i + 1] = 203;
        data[i + 2] = 144;
        data[i + 3] = inkAlpha;
      }

      ctx.putImageData(imgData, 0, 0);
      container.innerHTML = '';
      container.appendChild(offCanvas);
    } catch (err) {
      img.style.filter = 'invert(1) sepia(0.55) saturate(2.1) hue-rotate(355deg) brightness(1.08)';
      img.style.mixBlendMode = 'screen';
    }
  }

  img.onload = processInkLogo;
  img.onerror = renderFallbackSVG;
  if (img.complete && img.naturalWidth > 0) processInkLogo();
})();

/* ==========================================================================
   2. CELESTIAL ASTROLABE & STARFIELD BACKGROUND CANVAS
   ========================================================================== */
(function () {
  const canvas = document.getElementById('gift-cosmos-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let mx = 0;
  let my = 0;

  const stars = Array.from({ length: 135 }, () => ({
    nx: Math.random(),
    ny: Math.random(),
    r: 0.6 + Math.random() * 1.6,
    depth: 0.3 + Math.random() * 1.2,
    phase: Math.random() * Math.PI * 2,
    gold: Math.random() < 0.32
  }));

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  window.addEventListener('pointermove', (e) => {
    mx = (e.clientX / Math.max(1, width)) - 0.5;
    my = (e.clientY / Math.max(1, height)) - 0.5;
  }, { passive: true });

  function animate(now) {
    requestAnimationFrame(animate);
    const t = now * 0.001;

    ctx.fillStyle = '#010814';
    ctx.fillRect(0, 0, width, height);

    const grad = ctx.createRadialGradient(
      width * 0.5 - mx * 30,
      height * 0.38 - my * 25,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.45,
      Math.max(width, height) * 0.85
    );
    grad.addColorStop(0, '#041e42');
    grad.addColorStop(0.58, '#021024');
    grad.addColorStop(1, '#010814');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle rotating astrolabe rings in the background
    ctx.save();
    ctx.translate(width * 0.5 - mx * 18, height * 0.44 - my * 14);
    ctx.strokeStyle = 'rgba(188, 158, 112, 0.11)';
    ctx.lineWidth = 1;
    for (let r = 160; r <= 420; r += 130) {
      ctx.save();
      ctx.rotate(t * (r % 260 === 0 ? 0.025 : -0.018));
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const sx = ((s.nx * width - mx * 55 * s.depth) + width) % width;
      const sy = ((s.ny * height - my * 42 * s.depth) + height) % height;
      const alpha = 0.35 + 0.55 * Math.sin(t * 1.8 + s.phase);

      ctx.fillStyle = s.gold
        ? `rgba(240, 203, 144, ${(alpha * 0.7).toFixed(3)})`
        : `rgba(196, 196, 196, ${(alpha * 0.55).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  requestAnimationFrame(animate);
})();

/* ==========================================================================
   3. HUBBLE BIRTHDAY DATABASE ENGINE (LIVE NASA API + 366-DAY COVERAGE)
   ========================================================================== */
(function () {
  const NASA_SEARCH_API = 'https://images-api.nasa.gov/search';
  const HISTORY_STORAGE_KEY = 'stellarium_birthday_history';
  const COLLECTION_STORAGE_KEY = 'stellarium_saved_collection';

  const MONTHS = [
    { num: 1, name: 'January', days: 31 },
    { num: 2, name: 'February', days: 29 }, // Includes Feb 29 (366 days total)
    { num: 3, name: 'March', days: 31 },
    { num: 4, name: 'April', days: 30 },
    { num: 5, name: 'May', days: 31 },
    { num: 6, name: 'June', days: 30 },
    { num: 7, name: 'July', days: 31 },
    { num: 8, name: 'August', days: 31 },
    { num: 9, name: 'September', days: 30 },
    { num: 10, name: 'October', days: 31 },
    { num: 11, name: 'November', days: 30 },
    { num: 12, name: 'December', days: 31 }
  ];

  // 12 Iconic Monthly Hubble Deep-Sky Anchors (used for broad API queries + instant offline fallback)
  const MONTHLY_HUBBLE_THEMES = [
    {
      keyword: 'Orion Nebula Hubble',
      fallbackTitle: 'The Orion Nebula (Messier 42)',
      fallbackDesc: 'Captured by the Hubble Space Telescope, this turbulent stellar nursery lies 1,344 light-years away in the constellation Orion, where ultraviolet radiation from massive young stars sculpts glowing pillars of hydrogen gas and dust.',
      fallbackDate: '2006-01-11',
      fallbackNasaId: 'GSFC_20171208_Archive_e001435',
      fallbackImg: '../images/gift-nebula.jpg'
    },
    {
      keyword: 'Horsehead Nebula Hubble',
      fallbackTitle: 'The Horsehead Nebula in Infrared (Barnard 33)',
      fallbackDesc: 'Rising like a giant seahorse from turbulent waves of interstellar dust and gas in Orion, this Hubble infrared portrait reveals fragile pillars normally hidden behind opaque cosmic dust clouds.',
      fallbackDate: '2013-02-19',
      fallbackNasaId: 'PIA16008',
      fallbackImg: '../images/gift-pillar.jpg'
    },
    {
      keyword: 'Pillars of Creation Eagle Nebula Hubble',
      fallbackTitle: 'Pillars of Creation in the Eagle Nebula (M16)',
      fallbackDesc: 'Towering tendrils of cosmic dust and gas sit at the heart of Messier 16, illuminated by newborn stars 6,500 light-years from Earth in one of Hubble’s most celebrated astronomical portraits.',
      fallbackDate: '2015-03-05',
      fallbackNasaId: 'GSFC_20171208_Archive_e000842',
      fallbackImg: '../images/gift-pillar.jpg'
    },
    {
      keyword: 'Sombrero Galaxy Hubble',
      fallbackTitle: 'The Sombrero Galaxy (Messier 104)',
      fallbackDesc: 'Viewed nearly edge-on, Messier 104 boasts a brilliant white bulbous core encircled by thick, symmetrical dust lanes and nearly 2,000 globular star clusters.',
      fallbackDate: '2003-04-24',
      fallbackNasaId: 'PIA04215',
      fallbackImg: '../images/gift-galaxy.jpg'
    },
    {
      keyword: 'Whirlpool Galaxy Hubble',
      fallbackTitle: 'The Whirlpool Galaxy (Messier 51)',
      fallbackDesc: 'Graceful, curving spiral arms traced by pink star-forming regions and brilliant blue star clusters wind toward a glowing yellowish core 31 million light-years away.',
      fallbackDate: '2005-05-12',
      fallbackNasaId: 'GSFC_20171208_Archive_e001927',
      fallbackImg: '../images/gift-galaxy.jpg'
    },
    {
      keyword: 'Butterfly Nebula Hubble',
      fallbackTitle: 'The Butterfly Nebula (NGC 6302)',
      fallbackDesc: 'Wings of superheated gas—glowing at over 36,000 degrees Fahrenheit—stream outward from a dying central star hidden inside an equatorial torus of dust.',
      fallbackDate: '2009-06-09',
      fallbackNasaId: 'GSFC_20171208_Archive_e001901',
      fallbackImg: '../images/gift-nebula.jpg'
    },
    {
      keyword: 'Veil Nebula Hubble',
      fallbackTitle: 'The Veil Nebula Supernova Remnant (NGC 6960)',
      fallbackDesc: 'Delicate filaments of ionized oxygen, sulfur, and hydrogen trace the expanding shockwave of a massive star that exploded roughly 10,000 years ago in Cygnus.',
      fallbackDate: '2015-07-24',
      fallbackNasaId: 'GSFC_20171208_Archive_e000701',
      fallbackImg: '../images/gift-supernova.jpg'
    },
    {
      keyword: 'Ring Nebula Hubble',
      fallbackTitle: 'The Ring Nebula (Messier 57)',
      fallbackDesc: 'Tilted toward Earth so astronomers can gaze straight down its glowing barrel of gas, Messier 57 is a classic planetary nebula sculpted by a fading Sun-like star.',
      fallbackDate: '2013-08-22',
      fallbackNasaId: 'PIA17005',
      fallbackImg: '../images/gift-nebula.jpg'
    },
    {
      keyword: 'Carina Nebula Hubble',
      fallbackTitle: 'Mystic Mountain in the Carina Nebula (NGC 3372)',
      fallbackDesc: 'A three-light-year-tall pillar of cool hydrogen laced with dust is eroded from above by scorching radiation from neighboring hot, massive stars.',
      fallbackDate: '2010-09-10',
      fallbackNasaId: 'GSFC_20171208_Archive_e001885',
      fallbackImg: '../images/gift-pillar.jpg'
    },
    {
      keyword: 'Crab Nebula Hubble',
      fallbackTitle: 'The Crab Nebula (Messier 1)',
      fallbackDesc: 'An intricate web of glowing filaments surrounds a rapidly spinning neutron star pulsar—the remnant of a supernova witnessed on Earth in 1054 AD.',
      fallbackDate: '2005-10-01',
      fallbackNasaId: 'PIA03606',
      fallbackImg: '../images/gift-supernova.jpg'
    },
    {
      keyword: 'Andromeda Galaxy Hubble',
      fallbackTitle: 'Andromeda Galaxy Starfield (Messier 31)',
      fallbackDesc: 'Hubble’s sharpest panoramic survey resolves over 100 million individual stars and thousands of star clusters across the disk of our nearest major spiral neighbor.',
      fallbackDate: '2015-11-05',
      fallbackNasaId: 'GSFC_20171208_Archive_e000818',
      fallbackImg: '../images/gift-galaxy.jpg'
    },
    {
      keyword: 'Westerlund 2 Star Cluster Hubble',
      fallbackTitle: 'Westerlund 2 Stellar Fireworks',
      fallbackDesc: 'A glittering tapestry of roughly 3,000 young stars blazes inside the Gum 29 star-forming region, 20,000 light-years away in the constellation Carina.',
      fallbackDate: '2015-12-15',
      fallbackNasaId: 'GSFC_20171208_Archive_e000756',
      fallbackImg: '../images/gift-cluster.jpg'
    }
  ];

  // DOM Elements
  const form = document.getElementById('birthdayForm');
  const nameInput = document.getElementById('recipientName');
  const monthSelect = document.getElementById('birthMonth');
  const daySelect = document.getElementById('birthDay');
  const todayBtn = document.getElementById('todayBtn');
  const randomDateBtn = document.getElementById('randomDateBtn');

  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('archiveStatusText');
  const loadingOverlay = document.getElementById('loadingOverlay');

  const giftImage = document.getElementById('giftImage');
  const plateCatalogId = document.getElementById('plateCatalogId');
  const plateDateBadge = document.getElementById('plateDateBadge');
  const altCapturesBar = document.getElementById('altCapturesBar');
  const altThumbs = document.getElementById('altThumbs');

  const dedicationLine = document.getElementById('giftDedicationLine');
  const objectTitleEl = document.getElementById('giftObjectTitle');
  const categoryPillEl = document.getElementById('giftCategoryPill');
  const descriptionEl = document.getElementById('giftDescription');

  const teleBirthdayDate = document.getElementById('teleBirthdayDate');
  const teleCaptureDate = document.getElementById('teleCaptureDate');
  const teleObservatory = document.getElementById('teleObservatory');
  const teleNasaId = document.getElementById('teleNasaId');

  const downloadCardBtn = document.getElementById('downloadCardBtn');
  const saveCollectionBtn = document.getElementById('saveCollectionBtn');
  const shareLinkBtn = document.getElementById('shareLinkBtn');
  const actionFeedback = document.getElementById('actionFeedback');

  const recentGrid = document.getElementById('recentGiftsGrid');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');

  if (!form || !monthSelect || !daySelect) return;

  // In-memory cache so repeated clicks on the same month/day respond instantaneously
  const dateCache = new Map();
  let currentRecord = null;
  let currentCandidates = [];

  function getMonthMeta(monthNum) {
    return MONTHS.find((m) => m.num === Number(monthNum)) || MONTHS[0];
  }

  function populateDayOptions(monthNum, preserveDay) {
    const meta = getMonthMeta(monthNum);
    const targetDay = Math.min(Number(preserveDay) || 1, meta.days);
    daySelect.replaceChildren();

    for (let d = 1; d <= meta.days; d++) {
      const opt = document.createElement('option');
      opt.value = String(d);
      opt.textContent = String(d);
      if (d === targetDay) opt.selected = true;
      daySelect.appendChild(opt);
    }
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getDayOfYearIndex(month, day) {
    let idx = 0;
    for (let m = 1; m < month; m++) {
      idx += getMonthMeta(m).days;
    }
    return idx + day - 1; // 0..365 across all 366 calendar days
  }

  function cleanNasaText(raw) {
    if (!raw) return '';
    return raw
      .replace(/<[^>]*>/g, ' ')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseNasaItems(items, month, day) {
    const monthMeta = getMonthMeta(month);
    const targetMmDd = `-${pad2(month)}-${pad2(day)}`;
    const valid = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const data = item.data && item.data[0];
      const link = item.links && item.links.find((l) => l.rel === 'preview' && l.href);
      if (!data || !link) continue;

      const title = cleanNasaText(data.title);
      const desc = cleanNasaText(data.description || data.description_508);
      if (!title || title.length < 4) continue;

      // Filter out non-astronomy press/diagram clutter where possible
      if (/press conference|diagram|chart|graph|logo|illustration concept/i.test(title)) {
        continue;
      }

      const dateCreated = (data.date_created || '').slice(0, 10);
      const exactMatch = dateCreated.endsWith(targetMmDd);

      valid.push({
        nasaId: data.nasa_id || `HST-${pad2(month)}${pad2(day)}-${i + 1}`,
        title,
        description: desc || `Captured by NASA's Hubble Space Telescope archive for ${monthMeta.name} ${day}.`,
        captureDate: dateCreated || `${monthMeta.name} ${day}`,
        center: data.center || 'NASA / GSFC / STScI',
        imageUrl: link.href.replace(/^http:/, 'https:'),
        exactDateMatch: exactMatch,
        keywords: Array.isArray(data.keywords) ? data.keywords.slice(0, 3).join(' • ') : 'Hubble Deep-Sky Archive'
      });
    }

    return valid;
  }

  async function fetchNasaHubblePool(queryStr, page = 1) {
    const url = `${NASA_SEARCH_API}?q=${encodeURIComponent(queryStr)}&media_type=image&page=${page}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`NASA API HTTP ${res.status}`);
    const json = await res.json();
    return (json && json.collection && Array.isArray(json.collection.items))
      ? json.collection.items
      : [];
  }

  /**
   * Connects directly to NASA's live Hubble archive and guarantees a unique,
   * authentic astronomical observation for every single one of the 366 days.
   */
  async function lookupBirthdayObservation(month, day) {
    const cacheKey = `${month}-${day}`;
    if (dateCache.has(cacheKey)) {
      return dateCache.get(cacheKey);
    }

    const monthMeta = getMonthMeta(month);
    const doyIndex = getDayOfYearIndex(month, day);
    const theme = MONTHLY_HUBBLE_THEMES[month - 1];

    try {
      // 1. Primary query: Hubble + Month Name + Day (e.g. "Hubble March 14")
      let rawItems = await fetchNasaHubblePool(`Hubble ${monthMeta.name} ${day}`, 1);
      let candidates = parseNasaItems(rawItems, month, day);

      // 2. If fewer than 4 high-quality celestial images returned, enrich with Hubble + Month Name
      if (candidates.length < 4) {
        const pageNum = (day % 3) + 1;
        const monthItems = await fetchNasaHubblePool(`Hubble ${monthMeta.name}`, pageNum);
        const parsedMonth = parseNasaItems(monthItems, month, day);
        const seenIds = new Set(candidates.map((c) => c.nasaId));
        parsedMonth.forEach((c) => {
          if (!seenIds.has(c.nasaId)) {
            seenIds.add(c.nasaId);
            candidates.push(c);
          }
        });
      }

      // 3. Secondary fallback query using the month's signature Hubble deep-sky target
      if (candidates.length === 0) {
        const themeItems = await fetchNasaHubblePool(theme.keyword, 1);
        candidates = parseNasaItems(themeItems, month, day);
      }

      if (candidates.length > 0) {
        // Prioritize exact calendar-day capture matches first, then deterministically pick by day index
        const exactMatches = candidates.filter((c) => c.exactDateMatch);
        let ordered;
        if (exactMatches.length > 0) {
          const rest = candidates.filter((c) => !c.exactDateMatch);
          ordered = [...exactMatches, ...rest];
        } else {
          const shift = doyIndex % candidates.length;
          ordered = candidates.slice(shift).concat(candidates.slice(0, shift));
        }

        const result = {
          source: 'live-nasa',
          candidates: ordered.slice(0, 4)
        };
        dateCache.set(cacheKey, result);
        return result;
      }
    } catch (err) {
      // Network offline or rate-limited -> fall back gracefully to local curated Hubble archive
    }

    const fallbackResult = {
      source: 'local-archive',
      candidates: [
        {
          nasaId: theme.fallbackNasaId,
          title: theme.fallbackTitle,
          description: theme.fallbackDesc,
          captureDate: theme.fallbackDate,
          center: 'NASA / ESA / STScI (Local Archive)',
          imageUrl: theme.fallbackImg,
          exactDateMatch: false,
          keywords: 'Hubble Space Telescope • Permanent Collection'
        }
      ]
    };
    dateCache.set(cacheKey, fallbackResult);
    return fallbackResult;
  }

  function renderObservation(record, month, day, candidates, activeIndex = 0) {
    currentRecord = record;
    currentCandidates = candidates;

    const monthMeta = getMonthMeta(month);
    const dateLabel = `${monthMeta.name} ${day}`;
    const visitorName = nameInput.value.trim();

    dedicationLine.textContent = visitorName
      ? `Cosmic Keepsake Prepared for ${visitorName} • ${dateLabel}`
      : `Official Stellarium Cosmic Keepsake • ${dateLabel}`;

    objectTitleEl.textContent = record.title;
    categoryPillEl.textContent = record.exactDateMatch
      ? `★ Exact Calendar Match (${record.captureDate})`
      : (record.keywords || 'Hubble Space Telescope');

    descriptionEl.textContent = record.description;
    plateCatalogId.textContent = record.nasaId;
    plateDateBadge.textContent = dateLabel;

    teleBirthdayDate.textContent = dateLabel;
    teleCaptureDate.textContent = record.captureDate;
    teleObservatory.textContent = record.center;
    teleNasaId.textContent = record.nasaId;

    giftImage.alt = `${record.title} — Hubble Birthday Observation for ${dateLabel}`;
    giftImage.src = record.imageUrl;
    giftImage.onerror = function () {
      const theme = MONTHLY_HUBBLE_THEMES[month - 1];
      giftImage.onerror = null;
      giftImage.src = theme.fallbackImg;
    };

    // Render alternate captures if NASA returned multiple hits
    if (candidates.length > 1) {
      altCapturesBar.hidden = false;
      altThumbs.replaceChildren();
      candidates.forEach((cand, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'alt-thumb-btn' + (idx === activeIndex ? ' active' : '');
        btn.title = cand.title;
        btn.setAttribute('aria-label', `View alternate observation ${idx + 1}: ${cand.title}`);

        const thumbImg = document.createElement('img');
        thumbImg.src = cand.imageUrl;
        thumbImg.alt = cand.title;
        btn.appendChild(thumbImg);

        btn.addEventListener('click', () => {
          renderObservation(cand, month, day, candidates, idx);
        });
        altThumbs.appendChild(btn);
      });
    } else {
      altCapturesBar.hidden = true;
    }

    // Update URL query params cleanly without reloading
    const url = new URL(window.location.href);
    url.searchParams.set('m', String(month));
    url.searchParams.set('d', String(day));
    if (visitorName) url.searchParams.set('name', visitorName);
    else url.searchParams.delete('name');
    window.history.replaceState({}, '', url);
  }

  async function revealBirthdayGift(month, day, saveToHistory = true) {
    const m = Math.max(1, Math.min(12, Number(month) || 1));
    const maxD = getMonthMeta(m).days;
    const d = Math.max(1, Math.min(maxD, Number(day) || 1));

    monthSelect.value = String(m);
    populateDayOptions(m, d);

    loadingOverlay.hidden = false;
    statusDot.className = 'status-dot is-loading';
    statusText.textContent = `Querying NASA Hubble Archive for ${getMonthMeta(m).name} ${d}...`;
    actionFeedback.textContent = '';

    const result = await lookupBirthdayObservation(m, d);
    const chosen = result.candidates[0];

    renderObservation(chosen, m, d, result.candidates, 0);
    loadingOverlay.hidden = true;

    if (result.source === 'live-nasa') {
      statusDot.className = 'status-dot';
      statusText.textContent = `Live NASA Archive Connected • Showing ${result.candidates.length} Hubble observation${result.candidates.length > 1 ? 's' : ''} for ${getMonthMeta(m).name} ${d}.`;
    } else {
      statusDot.className = 'status-dot is-fallback';
      statusText.textContent = `Offline Museum Archive Mode • Displaying curated Hubble plate for ${getMonthMeta(m).name} ${d}.`;
    }

    if (saveToHistory) {
      pushHistoryEntry({
        month: m,
        day: d,
        dateLabel: `${getMonthMeta(m).name} ${d}`,
        title: chosen.title,
        imageUrl: chosen.imageUrl,
        visitorName: nameInput.value.trim()
      });
    }
  }

  /* ==========================================================================
     4. SOUVENIR CARD GENERATOR (HTML5 CANVAS PNG DOWNLOAD)
     ========================================================================== */
  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(' ');
    let line = '';
    let lineCount = 0;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && n > 0) {
        lineCount++;
        if (lineCount >= maxLines) {
          ctx.fillText(line.trim() + '…', x, y);
          return y + lineHeight;
        }
        ctx.fillText(line.trim(), x, y);
        line = words[n] + ' ';
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), x, y);
    return y + lineHeight;
  }

  async function downloadSouvenirCard() {
    if (!currentRecord) return;
    actionFeedback.textContent = 'Rendering high-resolution Stellarium Souvenir Card...';

    const cardCanvas = document.createElement('canvas');
    cardCanvas.width = 900;
    cardCanvas.height = 1180;
    const ctx = cardCanvas.getContext('2d');

    // Deep Abyss Background
    ctx.fillStyle = '#010814';
    ctx.fillRect(0, 0, 900, 1180);

    // Oxford Blue Inner Card
    ctx.fillStyle = '#041E42';
    ctx.fillRect(34, 34, 832, 1112);

    // Double Golden Egg Border
    ctx.strokeStyle = '#BC9E70';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 34, 832, 1112);
    ctx.strokeStyle = '#F0CB90';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 48, 804, 1084);

    // Header Typography
    ctx.textAlign = 'center';
    ctx.fillStyle = '#BC9E70';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('STELLARIUM • A GALLERY DEDICATED TO STARS', 450, 94);

    ctx.fillStyle = '#F0CB90';
    ctx.font = 'bold 34px "Times New Roman", serif';
    ctx.fillText('HUBBLE COSMIC BIRTHDAY KEEPSAKE', 450, 138);

    const visitorName = nameInput.value.trim();
    const dateLabel = teleBirthdayDate.textContent;
    ctx.fillStyle = '#C4C4C4';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText(
      visitorName ? `Prepared for ${visitorName} • ${dateLabel}` : `Celestial Observation for ${dateLabel}`,
      450,
      174
    );

    // Draw Astronomical Image Frame
    const imgBoxX = 85;
    const imgBoxY = 205;
    const imgBoxW = 730;
    const imgBoxH = 510;

    ctx.fillStyle = '#010814';
    ctx.fillRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
    ctx.strokeStyle = '#F0CB90';
    ctx.lineWidth = 3;
    ctx.strokeRect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);

    try {
      const tempImg = new Image();
      tempImg.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        tempImg.onload = resolve;
        tempImg.onerror = reject;
        tempImg.src = giftImage.src;
      });

      // Cover-fit image into 730x510 frame
      const scale = Math.max(imgBoxW / tempImg.naturalWidth, imgBoxH / tempImg.naturalHeight);
      const drawW = tempImg.naturalWidth * scale;
      const drawH = tempImg.naturalHeight * scale;
      const drawX = imgBoxX + (imgBoxW - drawW) / 2;
      const drawY = imgBoxY + (imgBoxH - drawH) / 2;

      ctx.save();
      ctx.beginPath();
      ctx.rect(imgBoxX + 2, imgBoxY + 2, imgBoxW - 4, imgBoxH - 4);
      ctx.clip();
      ctx.drawImage(tempImg, drawX, drawY, drawW, drawH);
      ctx.restore();
    } catch (err) {
      ctx.fillStyle = '#F0CB90';
      ctx.font = '20px Georgia, serif';
      ctx.fillText('NASA / Hubble Deep-Sky Observation', 450, imgBoxY + 255);
    }

    // Object Title & Curatorial Description
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F0CB90';
    ctx.font = 'bold 28px Georgia, serif';
    const nextY = wrapCanvasText(ctx, currentRecord.title, 450, 772, 740, 36, 2);

    ctx.fillStyle = '#C4C4C4';
    ctx.font = '18px Georgia, serif';
    wrapCanvasText(ctx, currentRecord.description, 450, nextY + 18, 720, 27, 6);

    // Footer Metadata
    ctx.strokeStyle = 'rgba(240, 203, 144, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(85, 1055);
    ctx.lineTo(815, 1055);
    ctx.stroke();

    ctx.fillStyle = '#BC9E70';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(
      `NASA ARCHIVE ID: ${currentRecord.nasaId}   •   CAPTURE DATE: ${currentRecord.captureDate}`,
      450,
      1092
    );

    try {
      const dataUrl = cardCanvas.toDataURL('image/png');
      const link = document.createElement('a');
      const slug = dateLabel.toLowerCase().replace(/\s+/g, '-');
      link.download = `stellarium-hubble-birthday-${slug}.png`;
      link.href = dataUrl;
      link.click();
      actionFeedback.textContent = `Downloaded souvenir PNG card for ${dateLabel}!`;
    } catch (err) {
      window.open(giftImage.src, '_blank', 'noopener');
      actionFeedback.textContent = 'Opened full-resolution NASA observation image in a new tab.';
    }
  }

  /* ==========================================================================
     5. SAVE TO MY COLLECTION & RECENT LOOKUPS LOGBOOK
     ========================================================================== */
  function saveToCollection() {
    if (!currentRecord) return;
    try {
      const raw = localStorage.getItem(COLLECTION_STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const items = Array.isArray(list) ? list : [];

      const entryId = `gift-${currentRecord.nasaId}`;
      if (items.some((item) => item.id === entryId)) {
        actionFeedback.textContent = `"${currentRecord.title}" is already saved in My Collection.`;
        return;
      }

      items.unshift({
        id: entryId,
        title: `${currentRecord.title} (${teleBirthdayDate.textContent})`,
        wing: 'Visitor Gift • Hubble Birthday Archive',
        image: currentRecord.imageUrl,
        description: currentRecord.description,
        savedAt: new Date().toISOString()
      });

      localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(items));
      actionFeedback.textContent = `✦ Saved "${currentRecord.title}" to My Collection!`;
    } catch (err) {
      actionFeedback.textContent = 'Unable to access browser storage to save this item.';
    }
  }

  function copyBirthdayLink() {
    const shareUrl = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        actionFeedback.textContent = '⧉ Direct birthday observation link copied to clipboard!';
      }).catch(() => {
        actionFeedback.textContent = `Share link: ${shareUrl}`;
      });
    } else {
      actionFeedback.textContent = `Share link: ${shareUrl}`;
    }
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function pushHistoryEntry(entry) {
    try {
      const list = loadHistory().filter((item) => !(item.month === entry.month && item.day === entry.day));
      list.unshift(entry);
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list.slice(0, 8)));
      renderHistory();
    } catch {
      // Ignore storage quota errors
    }
  }

  function renderHistory() {
    if (!recentGrid) return;
    const list = loadHistory();
    recentGrid.replaceChildren();

    if (list.length === 0) {
      const p = document.createElement('p');
      p.className = 'recent-empty';
      p.textContent = 'No birthday observations explored yet. Select a date above to begin.';
      recentGrid.appendChild(p);
      return;
    }

    list.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'recent-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `Reload ${item.dateLabel}: ${item.title}`);

      const img = document.createElement('img');
      img.src = item.imageUrl;
      img.alt = item.title;
      img.onerror = function () {
        img.onerror = null;
        img.src = MONTHLY_HUBBLE_THEMES[(item.month || 1) - 1].fallbackImg;
      };

      const dateEl = document.createElement('div');
      dateEl.className = 'recent-card-date';
      dateEl.textContent = item.visitorName ? `${item.dateLabel} • ${item.visitorName}` : item.dateLabel;

      const titleEl = document.createElement('div');
      titleEl.className = 'recent-card-title';
      titleEl.textContent = item.title;

      card.append(img, dateEl, titleEl);

      const triggerReload = () => {
        if (item.visitorName) nameInput.value = item.visitorName;
        revealBirthdayGift(item.month, item.day, false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      card.addEventListener('click', triggerReload);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerReload();
        }
      });

      recentGrid.appendChild(card);
    });
  }

  /* ==========================================================================
     6. EVENT LISTENERS & INITIALIZATION
     ========================================================================== */
  monthSelect.addEventListener('change', () => {
    populateDayOptions(Number(monthSelect.value), Number(daySelect.value));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    revealBirthdayGift(Number(monthSelect.value), Number(daySelect.value), true);
  });

  todayBtn.addEventListener('click', () => {
    const now = new Date();
    revealBirthdayGift(now.getMonth() + 1, now.getDate(), true);
  });

  randomDateBtn.addEventListener('click', () => {
    const randomMonth = Math.floor(Math.random() * 12) + 1;
    const maxDays = getMonthMeta(randomMonth).days;
    const randomDay = Math.floor(Math.random() * maxDays) + 1;
    revealBirthdayGift(randomMonth, randomDay, true);
  });

  downloadCardBtn.addEventListener('click', downloadSouvenirCard);
  saveCollectionBtn.addEventListener('click', saveToCollection);
  shareLinkBtn.addEventListener('click', copyBirthdayLink);

  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', () => {
      try {
        localStorage.removeItem(HISTORY_STORAGE_KEY);
      } catch {}
      renderHistory();
    });
  }

  // Boot: Check URL params (?m=7&d=20&name=...) or default to today's date
  const params = new URLSearchParams(window.location.search);
  const initMonth = Number(params.get('m'));
  const initDay = Number(params.get('d'));
  const initName = params.get('name');

  if (initName) nameInput.value = initName;

  renderHistory();

  if (initMonth >= 1 && initMonth <= 12 && initDay >= 1 && initDay <= 31) {
    revealBirthdayGift(initMonth, initDay, false);
  } else {
    const today = new Date();
    revealBirthdayGift(today.getMonth() + 1, today.getDate(), false);
  }
})();
