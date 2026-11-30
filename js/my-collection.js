/* ==========================================================================
   STELLARIUM — MY SAVED COLLECTION SCRIPT (js/my-collection.js)
   Reads saved exhibit IDs from localStorage ("stellariumSaved"), builds cards
   from a JavaScript catalog, handles Remove / Clear all, and powers the
   printable & downloadable Virtual Visitor Pass ("stellariumVisitorName").
   ========================================================================== */

(function initMyCollectionPage() {
  "use strict";

  // ------------------------------------------------------------------------
  // 0. MOBILE MENU TOGGLE (js/nav.js is not present on this branch)
  // ------------------------------------------------------------------------
  const navToggleBtn = document.getElementById("navToggle");
  const primaryNavEl = document.getElementById("primaryNav");

  if (navToggleBtn && primaryNavEl) {
    // Open or close the mobile menu and keep aria-expanded in sync.
    function setMobileMenuOpen(shouldOpen) {
      primaryNavEl.classList.toggle("is-open", shouldOpen);
      navToggleBtn.setAttribute("aria-expanded", String(shouldOpen));
    }

    navToggleBtn.addEventListener("click", function handleNavToggleClick() {
      const isOpen = primaryNavEl.classList.contains("is-open");
      setMobileMenuOpen(!isOpen);
    });

    // Close the mobile menu when pressing Escape.
    document.addEventListener("keydown", function handleNavEscape(event) {
      if (event.key === "Escape" && primaryNavEl.classList.contains("is-open")) {
        setMobileMenuOpen(false);
        navToggleBtn.focus();
      }
    });

    // Close the menu after choosing a link or widening past mobile width.
    primaryNavEl.querySelectorAll("a").forEach(function bindNavLink(link) {
      link.addEventListener("click", function closeOnMobileLink() {
        if (window.innerWidth <= 850) {
          setMobileMenuOpen(false);
        }
      });
    });

    window.addEventListener("resize", function closeOnDesktopResize() {
      if (window.innerWidth > 850 && primaryNavEl.classList.contains("is-open")) {
        setMobileMenuOpen(false);
      }
    });
  }

  // Keys used in browser localStorage
  const SAVED_KEY = "stellariumSaved";
  const VISITOR_NAME_KEY = "stellariumVisitorName";

  // ------------------------------------------------------------------------
  // 1. KNOWN EXHIBITS CATALOG (all cards are built from this JS array)
  // ------------------------------------------------------------------------
  const KNOWN_EXHIBITS = [
    {
      id: "sun",
      name: "The Sun",
      wing: "Wing I • Solar System Overview",
      picture:
        "https://upload.wikimedia.org/wikipedia/commons/b/b4/The_Sun_by_the_Atmospheric_Imaging_Assembly_of_NASA%27s_Solar_Dynamics_Observatory_-_20100819.jpg",
      imageAlt:
        "Extreme ultraviolet view of the Sun captured by NASA's Solar Dynamics Observatory",
      description:
        "At the heart of our Solar System lies a magnetic sphere of incandescent plasma whose nuclear fusion drives light and heat across every planetary orbit.",
      page: "solar-system.html"
    },
    {
      id: "mercury",
      name: "Mercury",
      wing: "Wing I • Inner Rocky Planets",
      picture:
        "https://upload.wikimedia.org/wikipedia/commons/4/4a/Mercury_in_true_color.jpg",
      imageAlt:
        "True-color mosaic of Mercury captured by NASA's MESSENGER spacecraft",
      description:
        "The smallest and innermost planet, a heavily cratered rocky world with an oversized iron core and extreme day-to-night temperature swings.",
      page: "inner-planets.html"
    },
    {
      id: "venus",
      name: "Venus",
      wing: "Wing I • Inner Rocky Planets",
      picture:
        "https://upload.wikimedia.org/wikipedia/commons/e/e5/Venus-real_color.jpg",
      imageAlt:
        "Natural-color view of Venus wrapped in thick yellowish-white clouds",
      description:
        "Similar in size to Earth, Venus is hidden under thick sulfuric-acid clouds and a dense carbon dioxide atmosphere that traps intense heat.",
      page: "inner-planets.html"
    },
    {
      id: "earth",
      name: "Earth",
      wing: "Wing I • Inner Rocky Planets",
      picture:
        "https://upload.wikimedia.org/wikipedia/commons/9/97/The_Earth_seen_from_Apollo_17.jpg",
      imageAlt:
        "The Blue Marble photograph of Earth taken by the Apollo 17 crew in 1972",
      description:
        "Our home planet is the largest rocky world and the only known world with liquid surface oceans, living ecosystems, and a protective magnetic shield.",
      page: "inner-planets.html"
    },
    {
      id: "mars",
      name: "Mars",
      wing: "Wing I • Inner Rocky Planets",
      picture:
        "https://upload.wikimedia.org/wikipedia/commons/0/02/OSIRIS_Mars_true_color.jpg",
      imageAlt:
        "True-color image of Mars showing rust-colored plains and polar ice caps",
      description:
        "Iron-rich dust gives the Red Planet its signature color across giant volcanoes, deep canyons, and ancient river valleys.",
      page: "inner-planets.html"
    },
    {
      id: "jupiter",
      name: "Jupiter",
      wing: "Wing I • Outer Gas & Ice Giants",
      picture:
        "https://upload.wikimedia.org/wikipedia/commons/e/e2/Jupiter.jpg",
      imageAlt:
        "True-color view of Jupiter showing colorful cloud bands and the Great Red Spot",
      description:
        "The largest planet in our Solar System, a swirling gas giant famed for its Great Red Spot storm and dozens of moons including Europa.",
      page: "outer-planets.html"
    },
    {
      id: "saturn",
      name: "Saturn",
      wing: "Wing I • Outer Gas & Ice Giants",
      picture:
        "https://upload.wikimedia.org/wikipedia/commons/c/c7/Saturn_during_Equinox.jpg",
      imageAlt:
        "Natural-color mosaic of Saturn and its expansive ring system captured by NASA's Cassini",
      description:
        "A golden gas giant crowned by sweeping rings of water ice and rock, accompanied by Titan and plume-spraying Enceladus.",
      page: "outer-planets.html"
    },
    {
      id: "uranus",
      name: "Uranus",
      wing: "Wing I • Outer Gas & Ice Giants",
      picture:
        "https://upload.wikimedia.org/wikipedia/commons/3/3d/Uranus2.jpg",
      imageAlt:
        "Pale blue-green globe of Uranus photographed by NASA's Voyager 2 spacecraft",
      description:
        "A pale cyan ice giant tilted sideways on its axis, circled by narrow dark rings and 29 known moons.",
      page: "outer-planets.html"
    },
    {
      id: "neptune",
      name: "Neptune",
      wing: "Wing I • Outer Gas & Ice Giants",
      picture:
        "https://upload.wikimedia.org/wikipedia/commons/5/56/Neptune_Full.jpg",
      imageAlt:
        "Deep blue view of Neptune with bright high-altitude clouds taken by NASA's Voyager 2",
      description:
        "The farthest known major planet, a deep-blue ice giant swept by supersonic winds and orbited by icy Triton.",
      page: "outer-planets.html"
    }
  ];

  // ------------------------------------------------------------------------
  // 2. DOM ELEMENT REFERENCES
  // ------------------------------------------------------------------------
  const storageAlertEl = document.getElementById("storage-alert");
  const savedCountTextEl = document.getElementById("saved-count-text");
  const clearAllBtn = document.getElementById("clear-all-btn");
  const collectionGridEl = document.getElementById("collection-grid");

  const passForm = document.getElementById("pass-form");
  const visitorNameInput = document.getElementById("visitor-name-input");
  const nameErrorEl = document.getElementById("name-error");
  const passVisitorNameEl = document.getElementById("pass-visitor-name");
  const passDateEl = document.getElementById("pass-date");
  const passSavedCountEl = document.getElementById("pass-saved-count");
  const passNumberEl = document.getElementById("pass-number");
  const printPassBtn = document.getElementById("print-pass-btn");
  const downloadPassBtn = document.getElementById("download-pass-btn");
  const passStatusEl = document.getElementById("pass-status");

  // Keep current saved count and active visitor name in memory for instant updates.
  let currentSavedCount = 0;
  let activeVisitorName = "";

  // ------------------------------------------------------------------------
  // 3. SAFE LOCALSTORAGE HELPERS
  // ------------------------------------------------------------------------

  /**
   * Checks whether window.localStorage is usable in this browser/context.
   */
  function isLocalStorageAvailable() {
    try {
      const testKey = "__stellarium_storage_check__";
      window.localStorage.setItem(testKey, "ok");
      window.localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Shows or hides the top warning banner for storage or broken-data messages.
   */
  function showAlertBanner(message) {
    if (!storageAlertEl) {
      return;
    }
    if (!message) {
      storageAlertEl.textContent = "";
      storageAlertEl.hidden = true;
      return;
    }
    storageAlertEl.textContent = message;
    storageAlertEl.hidden = false;
  }

  /**
   * Safely reads and validates the saved IDs array from localStorage.
   * Returns { storageAvailable, broken, ids, message }.
   */
  function readSavedIds() {
    if (!isLocalStorageAvailable()) {
      return {
        storageAvailable: false,
        broken: false,
        ids: [],
        message:
          "Browser storage (localStorage) is not available. Saved exhibits and your visitor pass name cannot be loaded or stored."
      };
    }

    try {
      const raw = window.localStorage.getItem(SAVED_KEY);
      if (raw === null || raw.trim() === "") {
        return { storageAvailable: true, broken: false, ids: [], message: "" };
      }

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return {
          storageAvailable: true,
          broken: true,
          ids: [],
          message:
            "Saved collection data is broken (expected a list of exhibit IDs). Click 'Clear all' to reset it."
        };
      }

      // Keep valid non-empty string IDs and remove duplicates while preserving order.
      const cleanIds = [];
      let hadInvalidEntry = false;

      parsed.forEach(function collectValidId(item) {
        if (typeof item === "string" && item.trim() !== "") {
          const trimmedId = item.trim();
          if (cleanIds.indexOf(trimmedId) === -1) {
            cleanIds.push(trimmedId);
          }
        } else {
          hadInvalidEntry = true;
        }
      });

      if (parsed.length > 0 && cleanIds.length === 0) {
        return {
          storageAvailable: true,
          broken: true,
          ids: [],
          message:
            "Saved collection data is broken and contains no valid exhibit IDs. Click 'Clear all' to reset it."
        };
      }

      if (hadInvalidEntry) {
        return {
          storageAvailable: true,
          broken: false,
          ids: cleanIds,
          message:
            "Some broken entries in your saved collection data were skipped."
        };
      }

      return { storageAvailable: true, broken: false, ids: cleanIds, message: "" };
    } catch (error) {
      return {
        storageAvailable: true,
        broken: true,
        ids: [],
        message:
          "Saved collection data is broken and could not be read. Click 'Clear all' to reset it."
      };
    }
  }

  /**
   * Writes the saved exhibit ID array back to localStorage safely.
   */
  function writeSavedIds(ids) {
    if (!isLocalStorageAvailable()) {
      showAlertBanner(
        "Browser storage (localStorage) is not available. Changes could not be saved."
      );
      return false;
    }

    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(ids));
      return true;
    } catch (error) {
      showAlertBanner("Could not write to browser storage. Please check storage permissions.");
      return false;
    }
  }

  // ------------------------------------------------------------------------
  // 4. HELPER FUNCTIONS FOR CARDS & COUNTS
  // ------------------------------------------------------------------------

  /**
   * Formats a count label like "1 exhibit saved" or "3 exhibits saved".
   */
  function formatSavedCount(count) {
    return count === 1 ? "1 exhibit saved" : count + " exhibits saved";
  }

  /**
   * Finds an exhibit object in KNOWN_EXHIBITS by its ID, or returns null.
   */
  function findKnownExhibit(id) {
    for (let i = 0; i < KNOWN_EXHIBITS.length; i += 1) {
      if (KNOWN_EXHIBITS[i].id === id) {
        return KNOWN_EXHIBITS[i];
      }
    }
    return null;
  }

  /**
   * Builds a <figure class="media-frame"> with an <img> and a plain fallback box
   * if the picture is missing or fails to load from the internet.
   */
  function createExhibitMedia(pictureUrl, shortDescription, fallbackLabel) {
    const figure = document.createElement("figure");
    figure.className = "media-frame";

    const safeDesc =
      typeof shortDescription === "string" && shortDescription.trim() !== ""
        ? shortDescription.trim()
        : "Exhibit photograph";

    function showPlainFallbackBox() {
      figure.innerHTML = "";
      const box = document.createElement("div");
      box.className = "img-fallback";
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", safeDesc);

      const title = document.createElement("span");
      title.className = "img-fallback-title";
      title.textContent = fallbackLabel || "Picture unavailable";

      const caption = document.createElement("span");
      caption.className = "img-fallback-caption";
      caption.textContent = safeDesc;

      box.append(title, caption);
      figure.appendChild(box);
    }

    if (typeof pictureUrl !== "string" || pictureUrl.trim() === "") {
      showPlainFallbackBox();
      return figure;
    }

    const img = document.createElement("img");
    img.alt = safeDesc;
    img.loading = "lazy";
    // Attach error handler before setting src so fast failures are caught.
    img.addEventListener("error", showPlainFallbackBox);
    img.src = pictureUrl.trim();

    const figcaption = document.createElement("figcaption");
    figcaption.className = "media-caption";
    figcaption.textContent = safeDesc;

    figure.append(img, figcaption);
    return figure;
  }

  // ------------------------------------------------------------------------
  // 5. RENDERING THE SAVED COLLECTION GRID & COUNT
  // ------------------------------------------------------------------------

  /**
   * Updates the saved count text on both the page toolbar and the Visitor Pass.
   */
  function updateCountDisplays(count) {
    currentSavedCount = count;
    const label = formatSavedCount(count);

    if (savedCountTextEl) {
      savedCountTextEl.textContent = label;
    }
    if (passSavedCountEl) {
      passSavedCountEl.textContent = label;
    }
  }

  /**
   * Removes a single exhibit ID from localStorage and updates the screen & pass.
   */
  function handleRemoveExhibit(exhibitId) {
    const state = readSavedIds();
    if (!state.storageAvailable) {
      showAlertBanner(state.message);
      return;
    }

    // Remove every matching copy of this ID from the saved list.
    const nextIds = state.ids.filter(function keepOther(id) {
      return id !== exhibitId;
    });

    if (writeSavedIds(nextIds)) {
      renderCollection();
    }
  }

  /**
   * Builds one card element for either a known exhibit or an unknown saved ID.
   */
  function buildSavedCard(id) {
    const exhibit = findKnownExhibit(id);

    const card = document.createElement("article");
    card.className = "exhibit-card";
    card.dataset.exhibitId = id;

    // Unknown ID fallback: still show a simple card so nothing is lost.
    if (!exhibit) {
      const unknownMedia = createExhibitMedia(
        "",
        "No preview picture is available for exhibit ID \"" + id + "\".",
        "Saved exhibit"
      );

      const body = document.createElement("div");
      body.className = "card-body";

      const badge = document.createElement("div");
      badge.className = "badge-tag";
      badge.textContent = "Saved Exhibit";

      const title = document.createElement("h3");
      title.textContent = "Saved exhibit: " + id;

      const desc = document.createElement("p");
      desc.textContent =
        "This item was saved from another museum gallery and kept safely in your collection.";

      const actions = document.createElement("div");
      actions.className = "card-actions";

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "outline-btn remove-btn";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", function onRemoveUnknown() {
        handleRemoveExhibit(id);
      });

      actions.appendChild(removeBtn);
      body.append(badge, title, desc, actions);
      card.append(unknownMedia, body);
      return card;
    }

    // Known exhibit card: picture, wing, name, short description, Visit link, Remove button.
    const media = createExhibitMedia(
      exhibit.picture,
      exhibit.imageAlt,
      exhibit.name
    );

    const body = document.createElement("div");
    body.className = "card-body";

    const wingBadge = document.createElement("div");
    wingBadge.className = "badge-tag";
    wingBadge.textContent = exhibit.wing;

    const title = document.createElement("h3");
    title.textContent = exhibit.name;

    const desc = document.createElement("p");
    desc.textContent = exhibit.description;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const visitLink = document.createElement("a");
    visitLink.className = "gold-btn card-visit-link";
    visitLink.href = exhibit.page;
    visitLink.textContent = "Visit exhibit";

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "outline-btn remove-btn";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", function onRemoveKnown() {
      handleRemoveExhibit(exhibit.id);
    });

    actions.append(visitLink, removeBtn);
    body.append(wingBadge, title, desc, actions);
    card.append(media, body);
    return card;
  }

  /**
   * Renders the empty-collection state with the "Start exploring" button.
   */
  function renderEmptyState() {
    if (!collectionGridEl) {
      return;
    }

    const emptyBox = document.createElement("div");
    emptyBox.className = "empty-state";

    const message = document.createElement("p");
    message.textContent =
      "Your collection is empty. Save exhibits with the heart button.";

    const exploreLink = document.createElement("a");
    exploreLink.className = "gold-btn";
    exploreLink.href = "solar-system.html";
    exploreLink.textContent = "Start exploring";

    emptyBox.append(message, exploreLink);
    collectionGridEl.replaceChildren(emptyBox);
  }

  /**
   * Reads saved IDs, updates alerts and counts, and renders cards or empty state.
   */
  function renderCollection() {
    const state = readSavedIds();
    showAlertBanner(state.message);

    updateCountDisplays(state.ids.length);

    // Keep Clear all enabled if there are saved items OR if broken data needs resetting.
    if (clearAllBtn) {
      clearAllBtn.disabled = !state.storageAvailable || (state.ids.length === 0 && !state.broken);
    }

    if (!collectionGridEl) {
      return;
    }

    if (state.ids.length === 0) {
      renderEmptyState();
      return;
    }

    const fragment = document.createDocumentFragment();
    state.ids.forEach(function appendCard(id) {
      fragment.appendChild(buildSavedCard(id));
    });
    collectionGridEl.replaceChildren(fragment);
  }

  // Clear all button: asks for confirmation before clearing saved exhibits.
  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", function handleClearAll() {
      const state = readSavedIds();
      if (!state.storageAvailable) {
        showAlertBanner(state.message);
        return;
      }

      if (state.ids.length === 0 && !state.broken) {
        return;
      }

      const confirmed = window.confirm("Remove all saved exhibits?");
      if (!confirmed) {
        return;
      }

      if (writeSavedIds([])) {
        renderCollection();
      }
    });
  }

  // ------------------------------------------------------------------------
  // 6. VIRTUAL VISITOR PASS (VALIDATION, STORAGE, PRINT & CANVAS PNG)
  // ------------------------------------------------------------------------

  /**
   * Returns today's formatted date string (e.g., "November 29, 2026").
   */
  function getTodayFormatted() {
    return new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  /**
   * Creates a made-up pass number from the visitor's name (e.g., "STL-2026-4821").
   */
  function makePassNumber(name) {
    if (!name) {
      return "STL-2026-0000";
    }
    let hash = 0;
    for (let i = 0; i < name.length; i += 1) {
      hash = (hash * 31 + name.charCodeAt(i)) % 9000;
    }
    return "STL-2026-" + String(hash + 1000);
  }

  /**
   * Validates the visitor name: 2 to 30 letters (spaces between names allowed).
   * Returns { valid, cleanName, error }.
   */
  function validateVisitorName(rawValue) {
    const normalized = typeof rawValue === "string"
      ? rawValue.trim().replace(/\s+/g, " ")
      : "";

    if (normalized === "") {
      return {
        valid: false,
        cleanName: "",
        error: "Please enter your name (2 to 30 letters)."
      };
    }

    // Allow letters and spaces only; reject numbers and punctuation.
    const lettersAndSpacesOnly = /^[\p{L}\s]+$/u.test(normalized);
    if (!lettersAndSpacesOnly) {
      return {
        valid: false,
        cleanName: normalized,
        error: "Please use letters only (spaces between words are allowed, no numbers or symbols)."
      };
    }

    const letterCount = normalized.replace(/\s+/g, "").length;
    if (letterCount < 2 || letterCount > 30) {
      return {
        valid: false,
        cleanName: normalized,
        error: "Your name must be between 2 and 30 letters (currently " + letterCount + ")."
      };
    }

    return { valid: true, cleanName: normalized, error: "" };
  }

  /**
   * Updates the Virtual Visitor Pass card UI with current name, date, count, and pass #.
   */
  function updatePassCard(name) {
    activeVisitorName = name || "";

    if (passVisitorNameEl) {
      passVisitorNameEl.textContent = activeVisitorName || "Guest Visitor";
    }
    if (passDateEl) {
      passDateEl.textContent = getTodayFormatted();
    }
    if (passSavedCountEl) {
      passSavedCountEl.textContent = formatSavedCount(currentSavedCount);
    }
    if (passNumberEl) {
      passNumberEl.textContent = makePassNumber(activeVisitorName);
    }
  }

  /**
   * Validates the input box, saves valid names to localStorage, and updates the pass.
   * Returns the validated name or null if invalid.
   */
  function applyVisitorNameFromInput() {
    if (!visitorNameInput) {
      return null;
    }

    const check = validateVisitorName(visitorNameInput.value);
    if (!check.valid) {
      if (nameErrorEl) {
        nameErrorEl.textContent = check.error;
      }
      if (passStatusEl) {
        passStatusEl.textContent = "";
      }
      return null;
    }

    if (nameErrorEl) {
      nameErrorEl.textContent = "";
    }

    visitorNameInput.value = check.cleanName;
    updatePassCard(check.cleanName);

    if (isLocalStorageAvailable()) {
      try {
        window.localStorage.setItem(VISITOR_NAME_KEY, check.cleanName);
      } catch (error) {
        showAlertBanner("Could not save your visitor name to browser storage.");
      }
    }

    return check.cleanName;
  }

  /**
   * Loads a remembered visitor name from localStorage on page load.
   */
  function loadSavedVisitorName() {
    if (!isLocalStorageAvailable()) {
      updatePassCard("");
      return;
    }

    try {
      const savedName = window.localStorage.getItem(VISITOR_NAME_KEY);
      if (savedName && validateVisitorName(savedName).valid) {
        const clean = validateVisitorName(savedName).cleanName;
        if (visitorNameInput) {
          visitorNameInput.value = clean;
        }
        updatePassCard(clean);
        return;
      }
    } catch (error) {
      // Ignore storage read errors here; alert banner handles storage warnings.
    }

    updatePassCard("");
  }

  /**
   * Draws the Virtual Visitor Pass onto an HTML5 <canvas> and downloads it as PNG.
   */
  function downloadPassAsPng(visitorName) {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 520;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      if (passStatusEl) {
        passStatusEl.textContent = "Your browser could not create a PNG image.";
      }
      return;
    }

    // 1. Background gradient (Deep Abyss to Oxford Blue)
    const bgGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bgGrad.addColorStop(0, "#041E42");
    bgGrad.addColorStop(1, "#010814");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Subtle decorative stars in the corners
    const stars = [
      [820, 95, 2.2],
      [785, 130, 1.5],
      [845, 160, 1.8],
      [95, 430, 1.7],
      [140, 455, 1.4]
    ];
    ctx.fillStyle = "rgba(240, 203, 144, 0.45)";
    stars.forEach(function drawStar(s) {
      ctx.beginPath();
      ctx.arc(s[0], s[1], s[2], 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Double museum gold border
    ctx.strokeStyle = "#F0CB90";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

    ctx.strokeStyle = "#BC9E70";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

    // 4. Museum masthead and pass title
    ctx.fillStyle = "#BC9E70";
    ctx.font = "bold 16px Georgia, serif";
    ctx.fillText("STELLARIUM  •  A GALLERY DEDICATED TO STARS", 64, 88);

    ctx.fillStyle = "#F0CB90";
    ctx.font = "bold 40px 'Times New Roman', serif";
    ctx.fillText("Virtual Visitor Pass", 64, 138);

    // Star emblem circle on top-right
    ctx.strokeStyle = "#F0CB90";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(804, 108, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#F0CB90";
    ctx.font = "28px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("✦", 804, 118);
    ctx.textAlign = "left";

    // Horizontal divider line
    ctx.strokeStyle = "rgba(240, 203, 144, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(64, 164);
    ctx.lineTo(836, 164);
    ctx.stroke();

    // 5. Four detail tiles (Name, Date, Saved Exhibits, Pass Number)
    const tiles = [
      { label: "VISITOR NAME", value: visitorName, x: 64, y: 194 },
      { label: "DATE ISSUED", value: getTodayFormatted(), x: 468, y: 194 },
      { label: "SAVED EXHIBITS", value: formatSavedCount(currentSavedCount), x: 64, y: 312 },
      { label: "PASS NUMBER", value: makePassNumber(visitorName), x: 468, y: 312 }
    ];

    tiles.forEach(function drawTile(tile) {
      ctx.fillStyle = "rgba(1, 8, 20, 0.78)";
      ctx.fillRect(tile.x, tile.y, 368, 92);

      ctx.strokeStyle = "rgba(188, 158, 112, 0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(tile.x, tile.y, 368, 92);

      ctx.fillStyle = "#BC9E70";
      ctx.font = "bold 13px Georgia, serif";
      ctx.fillText(tile.label, tile.x + 18, tile.y + 30);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 23px Georgia, serif";
      ctx.fillText(tile.value, tile.x + 18, tile.y + 66, 332);
    });

    // 6. Footer bar on pass
    ctx.strokeStyle = "rgba(240, 203, 144, 0.4)";
    ctx.beginPath();
    ctx.moveTo(64, 434);
    ctx.lineTo(836, 434);
    ctx.stroke();

    ctx.fillStyle = "#C4C4C4";
    ctx.font = "15px Georgia, serif";
    ctx.fillText("Admit One  •  Digital Permanent Collection", 64, 464);

    ctx.textAlign = "right";
    ctx.fillText("STELLARIUM Open Access Credential", 836, 464);
    ctx.textAlign = "left";

    // 7. Trigger PNG file download
    const dataUrl = canvas.toDataURL("image/png");
    const downloadLink = document.createElement("a");
    downloadLink.href = dataUrl;
    downloadLink.download = "stellarium-visitor-pass.png";
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();

    if (passStatusEl) {
      passStatusEl.textContent = "Visitor pass downloaded as stellarium-visitor-pass.png.";
    }
  }

  // Form submit: validate & save visitor name
  if (passForm) {
    passForm.addEventListener("submit", function handlePassSubmit(event) {
      event.preventDefault();
      const validName = applyVisitorNameFromInput();
      if (validName && passStatusEl) {
        passStatusEl.textContent = "Visitor pass updated for " + validName + ".";
      }
    });
  }

  // Clear inline error as soon as the visitor edits the name box
  if (visitorNameInput) {
    visitorNameInput.addEventListener("input", function clearErrorOnType() {
      if (nameErrorEl && nameErrorEl.textContent) {
        nameErrorEl.textContent = "";
      }
    });
  }

  // Print pass button: validates name first, then calls window.print()
  if (printPassBtn) {
    printPassBtn.addEventListener("click", function handlePrintPass() {
      const validName = applyVisitorNameFromInput();
      if (!validName) {
        if (visitorNameInput) {
          visitorNameInput.focus();
        }
        return;
      }
      window.print();
    });
  }

  // Download pass button: validates name first, then draws & saves PNG
  if (downloadPassBtn) {
    downloadPassBtn.addEventListener("click", function handleDownloadPass() {
      const validName = applyVisitorNameFromInput();
      if (!validName) {
        if (visitorNameInput) {
          visitorNameInput.focus();
        }
        return;
      }
      downloadPassAsPng(validName);
    });
  }

  // ------------------------------------------------------------------------
  // 7. INITIALIZE PAGE ON LOAD
  // ------------------------------------------------------------------------
  renderCollection();
  loadSavedVisitorName();
})();
