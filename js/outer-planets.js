/* ==========================================================================
   STELLARIUM — WING I: OUTER GAS AND ICE GIANTS (outer-planets.js)
   Builds the Jupiter, Saturn, Uranus, and Neptune cards from a JavaScript
   list, powers the All / Gas giants / Ice giants filter buttons, toggles
   Moons and Rings info inside each card, and saves favorites to localStorage.
   ========================================================================== */

(function initOuterPlanetsPage() {
  "use strict";

  // Shared localStorage key used across all STELLARIUM gallery pages.
  const STORAGE_KEY = "stellariumSaved";

  // ------------------------------------------------------------------------
  // 1. PLANET DATA LIST
  // All four outer planets are stored here so cards are built in JavaScript.
  // ------------------------------------------------------------------------
  const OUTER_PLANETS = [
    {
      id: "jupiter",
      name: "Jupiter",
      badge: "Planet 05 • Gas Giant",
      category: "gas-giant",
      typeLabel: "Gas giant",
      gravity: 24.79,
      cloudTopTemp: "About -110 °C",
      moonCount: 115,
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/e/e2/Jupiter.jpg",
      imageAlt:
        "True-color view of Jupiter showing colorful cloud bands and the Great Red Spot, captured by NASA's Voyager 2",
      moonsInfo:
        "Jupiter has dozens of moons, including its four largest Galilean moons: Europa (an icy world with a salty ocean hidden under the ice), volcanic Io, giant Ganymede, and heavily cratered Callisto.",
      ringsInfo:
        "Jupiter has a faint, dark ring system made mostly of tiny dust grains knocked off its small inner moons by meteorite impacts."
    },
    {
      id: "saturn",
      name: "Saturn",
      badge: "Planet 06 • Gas Giant",
      category: "gas-giant",
      typeLabel: "Gas giant",
      gravity: 10.44,
      cloudTopTemp: "About -140 °C",
      moonCount: 293,
      imageUrl:
        "https://upload.wikimedia.org/wikipedia/commons/c/c7/Saturn_during_Equinox.jpg",
      imageAlt:
        "Natural-color mosaic of Saturn and its expansive ring system captured by NASA's Cassini spacecraft",
      moonsInfo:
        "Saturn's vast moon family includes Titan (wrapped in thick nitrogen-rich air with liquid methane lakes) and Enceladus (an icy moon spraying water plumes from an underground ocean).",
      ringsInfo:
        "Saturn is famous for its big, bright ice rings—billions of water-ice chunks and rocky particles arranged in sweeping bands spanning hundreds of thousands of kilometers."
    },
    {
      id: "uranus",
      name: "Uranus",
      badge: "Planet 07 • Ice Giant",
      category: "ice-giant",
      typeLabel: "Ice giant",
      gravity: 8.69,
      cloudTopTemp: "About -195 °C",
      moonCount: 29,
      imageUrl: "https://upload.wikimedia.org/wikipedia/commons/3/3d/Uranus2.jpg",
      imageAlt:
        "Pale blue-green globe of Uranus photographed by NASA's Voyager 2 spacecraft in 1986",
      moonsInfo:
        "Uranus has 29 known moons named after literary characters, including Miranda (with towering ice cliffs), Ariel, Umbriel, Titania, and Oberon.",
      ringsInfo:
        "Uranus has 13 narrow, dark rings made of dusty ice and rock that orbit sideways around the planet's tilted equator."
    },
    {
      id: "neptune",
      name: "Neptune",
      badge: "Planet 08 • Ice Giant",
      category: "ice-giant",
      typeLabel: "Ice giant",
      gravity: 11.15,
      cloudTopTemp: "About -200 °C",
      moonCount: 16,
      imageUrl:
        "https://upload.wikimedia.org/wikipedia/commons/5/56/Neptune_Full.jpg",
      imageAlt:
        "Deep blue view of Neptune with bright high-altitude clouds and the Great Dark Spot, taken by NASA's Voyager 2",
      moonsInfo:
        "Neptune's largest moon is Triton, an icy world with active nitrogen geysers that orbits in the opposite direction of Neptune's spin.",
      ringsInfo:
        "Neptune has five faint, dusty rings—including clumps known as ring arcs—that are much darker and narrower than Saturn's."
    }
  ];

  // Allowed filter keys mapped to readable status text.
  const VALID_FILTERS = {
    all: "Showing all outer planets",
    "gas-giant": "Showing gas giants",
    "ice-giant": "Showing ice giants"
  };

  // Current active filter starts on "all".
  let activeFilter = "all";

  // Grab page elements once so helper functions can update them.
  const gridEl = document.getElementById("outer-planets-grid");
  const filterGroup = document.getElementById("planet-filters");
  const filterStatusEl = document.getElementById("filter-status");
  const compareSelectA = document.getElementById("compare-planet-a");
  const compareSelectB = document.getElementById("compare-planet-b");
  const compareOutputEl = document.getElementById("compare-output");

  // ------------------------------------------------------------------------
  // 2. SAFE LOCALSTORAGE HELPERS
  // ------------------------------------------------------------------------

  /**
   * Reads saved exhibit IDs from localStorage without throwing errors
   * if storage is blocked or contains invalid JSON.
   */
  function readSavedCollection() {
    try {
      const rawValue = window.localStorage.getItem(STORAGE_KEY);
      if (rawValue === null || rawValue === "") {
        return { ok: true, ids: [], message: "" };
      }

      const parsed = JSON.parse(rawValue);
      if (!Array.isArray(parsed)) {
        return {
          ok: false,
          ids: [],
          message: "Saved collection data had an unexpected format and could not be read."
        };
      }

      // Keep only valid non-empty string IDs.
      const cleanIds = parsed.filter(function isValidId(entry) {
        return typeof entry === "string" && entry.trim() !== "";
      });
      return { ok: true, ids: cleanIds, message: "" };
    } catch (error) {
      return {
        ok: false,
        ids: [],
        message: "Browser storage is unavailable or blocked. Saved items may not persist."
      };
    }
  }

  /**
   * Writes the updated array of saved IDs back to localStorage safely.
   */
  function writeSavedCollection(ids) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
      return { ok: true, message: "" };
    } catch (error) {
      return {
        ok: false,
        message: "Unable to save to browser storage. Please check storage permissions."
      };
    }
  }

  // ------------------------------------------------------------------------
  // 3. IMAGE BOX WITH FALLBACK PLACEHOLDER
  // ------------------------------------------------------------------------

  /**
   * Creates a .media-frame with an <img>. If the picture is missing or fails
   * to load, replaces it with the same plain .img-fallback box used elsewhere.
   */
  function createExhibitImage(imageUrl, imageAlt) {
    const frame = document.createElement("div");
    frame.className = "media-frame";

    const safeUrl = typeof imageUrl === "string" ? imageUrl.trim() : "";
    const safeAlt =
      typeof imageAlt === "string" && imageAlt.trim() !== ""
        ? imageAlt.trim()
        : "Outer planet exhibit photograph";

    function showPlaceholder() {
      frame.innerHTML = "";
      const fallback = document.createElement("div");
      fallback.className = "img-fallback";
      fallback.setAttribute("role", "img");
      fallback.setAttribute("aria-label", safeAlt + " (image unavailable)");

      const icon = document.createElement("span");
      icon.className = "img-fallback-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "✦";

      const title = document.createElement("span");
      title.className = "img-fallback-title";
      title.textContent = "Archival Image Unavailable";

      const caption = document.createElement("span");
      caption.className = "img-fallback-caption";
      caption.textContent = safeAlt;

      fallback.append(icon, title, caption);
      frame.appendChild(fallback);
    }

    if (!safeUrl) {
      showPlaceholder();
      return frame;
    }

    const img = document.createElement("img");
    img.alt = safeAlt;
    img.loading = "lazy";
    // Attach the error listener before setting src so fast failures are caught.
    img.addEventListener("error", showPlaceholder);
    img.src = safeUrl;

    frame.appendChild(img);
    return frame;
  }

  // ------------------------------------------------------------------------
  // 4. CARD BUILDERS & BUTTON LOGIC
  // ------------------------------------------------------------------------

  /**
   * Updates the heart icon, label, ARIA state, and feedback message on Save.
   */
  function syncSaveButtonUI(button, feedbackEl, isSaved, statusText, isError) {
    button.classList.toggle("is-saved", isSaved);
    button.setAttribute("aria-pressed", String(isSaved));

    const heartSpan = button.querySelector(".heart-icon");
    const labelSpan = button.querySelector(".save-label");
    if (heartSpan) {
      heartSpan.textContent = isSaved ? "♥" : "♡";
    }
    if (labelSpan) {
      labelSpan.textContent = isSaved
        ? "Saved to My Collection"
        : "Save to My Collection";
    }

    if (feedbackEl) {
      feedbackEl.textContent = statusText || "";
      feedbackEl.classList.toggle("is-error", Boolean(isError));
    }
  }

  /**
   * Builds the Type, Gravity, and Cloud-top temperature list for one planet.
   */
  function buildPlanetStats(planet) {
    const statList = document.createElement("ul");
    statList.className = "stat-list";

    const gravityText =
      typeof planet.gravity === "number" && Number.isFinite(planet.gravity)
        ? planet.gravity + " m/s²"
        : "Unavailable";

    const rows = [
      { label: "Type", value: planet.typeLabel || "Unavailable" },
      { label: "Gravity", value: gravityText },
      { label: "Cloud-top temperature", value: planet.cloudTopTemp || "Unavailable" }
    ];

    rows.forEach(function appendRow(row) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = row.label + ": ";
      const text = document.createTextNode(row.value);
      li.append(strong, text);
      statList.appendChild(li);
    });

    return statList;
  }

  /**
   * Creates one complete planet card with picture, facts, Moons/Rings buttons,
   * expandable info box, and the heart Save button.
   */
  function createPlanetCard(planet, initialStorage) {
    const card = document.createElement("article");
    card.className = "exhibit-card";
    card.id = "planet-" + planet.id;

    // 1. Planet photo (with plain fallback box if it does not load).
    card.appendChild(createExhibitImage(planet.imageUrl, planet.imageAlt));

    const body = document.createElement("div");
    body.className = "card-body";

    const badge = document.createElement("div");
    badge.className = "badge-tag";
    badge.textContent = planet.badge || planet.typeLabel || "Outer Planet";

    const title = document.createElement("h3");
    title.textContent = planet.name;

    const stats = buildPlanetStats(planet);

    // 2. Action buttons container: Moons + Rings row, expandable detail box, and Save.
    const actions = document.createElement("div");
    actions.className = "card-actions";

    const topicRow = document.createElement("div");
    topicRow.className = "topic-btn-row";

    const moonsBtn = document.createElement("button");
    moonsBtn.type = "button";
    moonsBtn.className = "outline-btn topic-btn";
    moonsBtn.textContent = "Moons";
    moonsBtn.setAttribute("aria-expanded", "false");

    const ringsBtn = document.createElement("button");
    ringsBtn.type = "button";
    ringsBtn.className = "outline-btn topic-btn";
    ringsBtn.textContent = "Rings";
    ringsBtn.setAttribute("aria-expanded", "false");

    topicRow.append(moonsBtn, ringsBtn);

    // Expandable panel shown inside the card when Moons or Rings is clicked.
    const topicPanel = document.createElement("div");
    topicPanel.className = "topic-panel";
    topicPanel.hidden = true;
    topicPanel.setAttribute("aria-live", "polite");

    const topicHeading = document.createElement("h4");
    topicHeading.className = "topic-panel-title";

    const topicText = document.createElement("p");
    topicText.className = "topic-panel-text";

    topicPanel.append(topicHeading, topicText);

    // Track which info tab ("moons", "rings", or null) is currently open on this card.
    let openTopic = null;

    function toggleTopic(topicKey) {
      if (openTopic === topicKey) {
        openTopic = null;
        topicPanel.hidden = true;
        moonsBtn.classList.remove("active");
        ringsBtn.classList.remove("active");
        moonsBtn.setAttribute("aria-expanded", "false");
        ringsBtn.setAttribute("aria-expanded", "false");
        return;
      }

      openTopic = topicKey;
      const isMoons = topicKey === "moons";

      moonsBtn.classList.toggle("active", isMoons);
      ringsBtn.classList.toggle("active", !isMoons);
      moonsBtn.setAttribute("aria-expanded", String(isMoons));
      ringsBtn.setAttribute("aria-expanded", String(!isMoons));

      topicHeading.textContent = isMoons
        ? planet.name + " — Moons"
        : planet.name + " — Rings";

      const rawDetail = isMoons ? planet.moonsInfo : planet.ringsInfo;
      const hasDetail = typeof rawDetail === "string" && rawDetail.trim() !== "";
      topicText.textContent = hasDetail
        ? rawDetail
        : (isMoons ? "Moon" : "Ring") + " information for " + planet.name + " is currently unavailable.";
      topicText.classList.toggle("is-missing", !hasDetail);

      topicPanel.hidden = false;
    }

    moonsBtn.addEventListener("click", function handleMoonsClick() {
      toggleTopic("moons");
    });

    ringsBtn.addEventListener("click", function handleRingsClick() {
      toggleTopic("rings");
    });

    // 3. Heart Save button synced with localStorage.
    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "outline-btn save-btn";

    const heart = document.createElement("span");
    heart.className = "heart-icon";
    heart.setAttribute("aria-hidden", "true");

    const saveLabel = document.createElement("span");
    saveLabel.className = "save-label";

    saveBtn.append(heart, saveLabel);

    const feedback = document.createElement("p");
    feedback.className = "save-feedback";
    feedback.setAttribute("aria-live", "polite");

    const isInitiallySaved =
      initialStorage.ok && initialStorage.ids.indexOf(planet.id) !== -1;

    syncSaveButtonUI(
      saveBtn,
      feedback,
      isInitiallySaved,
      initialStorage.ok
        ? isInitiallySaved
          ? "In your saved gallery collection."
          : ""
        : initialStorage.message,
      !initialStorage.ok
    );

    saveBtn.addEventListener("click", function handleSaveToggle() {
      const latest = readSavedCollection();
      if (!latest.ok) {
        syncSaveButtonUI(
          saveBtn,
          feedback,
          saveBtn.classList.contains("is-saved"),
          latest.message,
          true
        );
        return;
      }

      // Copy existing saved IDs so exhibits saved on other pages stay intact.
      const updatedIds = latest.ids.slice();
      const existingIndex = updatedIds.indexOf(planet.id);
      let nextSavedState = false;

      if (existingIndex === -1) {
        updatedIds.push(planet.id);
        nextSavedState = true;
      } else {
        updatedIds.splice(existingIndex, 1);
        nextSavedState = false;
      }

      const writeResult = writeSavedCollection(updatedIds);
      if (!writeResult.ok) {
        syncSaveButtonUI(saveBtn, feedback, !nextSavedState, writeResult.message, true);
        return;
      }

      const statusMessage = nextSavedState
        ? "Saved to My Collection."
        : "Removed from My Collection.";
      syncSaveButtonUI(saveBtn, feedback, nextSavedState, statusMessage, false);
    });

    actions.append(topicRow, topicPanel, saveBtn, feedback);
    body.append(badge, title, stats, actions);
    card.appendChild(body);
    return card;
  }

  // ------------------------------------------------------------------------
  // 5. FILTERING & RENDERING
  // ------------------------------------------------------------------------

  /**
   * Updates the active state on the three filter buttons and the status line.
   */
  function updateFilterUI(matchCount, hasValidData) {
    if (filterGroup) {
      const buttons = filterGroup.querySelectorAll(".filter-btn");
      buttons.forEach(function syncFilterBtn(btn) {
        const isMatch = btn.dataset.filter === activeFilter;
        btn.classList.toggle("active", isMatch);
        btn.setAttribute("aria-pressed", String(isMatch));
      });
    }

    if (!filterStatusEl) {
      return;
    }

    if (!hasValidData) {
      filterStatusEl.textContent = "Exhibit data is unavailable.";
      filterStatusEl.classList.add("is-error");
      return;
    }

    if (!VALID_FILTERS[activeFilter]) {
      filterStatusEl.textContent = "Unknown filter selected.";
      filterStatusEl.classList.add("is-error");
      return;
    }

    filterStatusEl.classList.remove("is-error");
    filterStatusEl.textContent =
      VALID_FILTERS[activeFilter] + " (" + matchCount + " found).";
  }

  /**
   * Filters OUTER_PLANETS by activeFilter and renders matching cards.
   * Shows a clear message if data is missing or if no planets match.
   */
  function renderOuterPlanets() {
    if (!gridEl) {
      return;
    }

    // Check that the planet list exists and contains valid entries.
    if (!Array.isArray(OUTER_PLANETS) || OUTER_PLANETS.length === 0) {
      const missingMsg = document.createElement("p");
      missingMsg.className = "status-message";
      missingMsg.textContent = "Outer planet exhibit data is currently missing or unavailable.";
      gridEl.replaceChildren(missingMsg);
      updateFilterUI(0, false);
      return;
    }

    const validPlanets = OUTER_PLANETS.filter(function isValidPlanet(planet) {
      return (
        planet &&
        typeof planet.id === "string" &&
        planet.id.trim() !== "" &&
        typeof planet.name === "string" &&
        planet.name.trim() !== ""
      );
    });

    if (validPlanets.length === 0) {
      const invalidMsg = document.createElement("p");
      invalidMsg.className = "status-message";
      invalidMsg.textContent = "No valid outer planet records were found.";
      gridEl.replaceChildren(invalidMsg);
      updateFilterUI(0, false);
      return;
    }

    // Filter planets according to the chosen category button.
    const matchingPlanets = validPlanets.filter(function matchesCategory(planet) {
      if (activeFilter === "all") {
        return true;
      }
      return planet.category === activeFilter;
    });

    updateFilterUI(matchingPlanets.length, true);

    if (matchingPlanets.length === 0) {
      const emptyMsg = document.createElement("p");
      emptyMsg.className = "status-message";
      emptyMsg.textContent = "No outer planets match the selected filter.";
      gridEl.replaceChildren(emptyMsg);
      return;
    }

    const initialStorage = readSavedCollection();
    const fragment = document.createDocumentFragment();

    matchingPlanets.forEach(function appendPlanetCard(planet) {
      fragment.appendChild(createPlanetCard(planet, initialStorage));
    });

    gridEl.replaceChildren(fragment);
  }

  // ------------------------------------------------------------------------
  // 6. COMPARE TWO GIANTS TOOL
  // ------------------------------------------------------------------------

  /**
   * Returns only valid planet objects from OUTER_PLANETS.
   */
  function getValidOuterPlanets() {
    if (!Array.isArray(OUTER_PLANETS)) {
      return [];
    }
    return OUTER_PLANETS.filter(function isValidPlanet(planet) {
      return (
        planet &&
        typeof planet.id === "string" &&
        planet.id.trim() !== "" &&
        typeof planet.name === "string" &&
        planet.name.trim() !== ""
      );
    });
  }

  /**
   * Fills both Planet A and Planet B dropdowns from OUTER_PLANETS while keeping
   * "Choose a planet" as the first empty option.
   */
  function populateCompareSelects() {
    const selects = [compareSelectA, compareSelectB];
    const planets = getValidOuterPlanets();

    selects.forEach(function fillSelect(selectEl) {
      if (!selectEl) {
        return;
      }
      selectEl.innerHTML = "";

      const defaultOption = document.createElement("option");
      defaultOption.value = "";
      defaultOption.textContent = "Choose a planet";
      selectEl.appendChild(defaultOption);

      planets.forEach(function appendPlanetOption(planet) {
        const option = document.createElement("option");
        option.value = planet.id;
        option.textContent = planet.name;
        selectEl.appendChild(option);
      });
    });
  }

  /**
   * Formats one planet's gravity or moon count safely for the comparison table.
   */
  function formatComparisonValues(planet) {
    const gravityText =
      typeof planet.gravity === "number" && Number.isFinite(planet.gravity)
        ? planet.gravity + " m/s²"
        : "Unavailable";

    const moonsText =
      typeof planet.moonCount === "number" && Number.isFinite(planet.moonCount)
        ? String(planet.moonCount)
        : "Unavailable";

    return {
      type: planet.typeLabel || "Unavailable",
      gravity: gravityText,
      temp: planet.cloudTopTemp || "Unavailable",
      moons: moonsText
    };
  }

  /**
   * Reads both dropdowns and renders either a helpful prompt/warning message
   * or the side-by-side comparison table.
   */
  function renderComparison() {
    if (!compareOutputEl || !compareSelectA || !compareSelectB) {
      return;
    }

    const planets = getValidOuterPlanets();
    if (planets.length < 2) {
      const dataError = document.createElement("p");
      dataError.className = "status-message compare-warning";
      dataError.textContent = "Not enough planet data is available to compare.";
      compareOutputEl.replaceChildren(dataError);
      return;
    }

    const idA = compareSelectA.value;
    const idB = compareSelectB.value;

    // 1. Check if either dropdown is still on "Choose a planet".
    if (!idA || !idB) {
      const promptMsg = document.createElement("p");
      promptMsg.className = "status-message";
      promptMsg.textContent = "Choose two planets to compare.";
      compareOutputEl.replaceChildren(promptMsg);
      return;
    }

    // 2. Check if the visitor picked the same planet twice.
    if (idA === idB) {
      const sameMsg = document.createElement("p");
      sameMsg.className = "status-message compare-warning";
      sameMsg.textContent = "Please choose two different planets.";
      compareOutputEl.replaceChildren(sameMsg);
      return;
    }

    // 3. Look up both planets from the same OUTER_PLANETS list.
    const planetA = planets.find(function findA(item) {
      return item.id === idA;
    });
    const planetB = planets.find(function findB(item) {
      return item.id === idB;
    });

    if (!planetA || !planetB) {
      const missingMsg = document.createElement("p");
      missingMsg.className = "status-message compare-warning";
      missingMsg.textContent = "Selected planet data could not be found.";
      compareOutputEl.replaceChildren(missingMsg);
      return;
    }

    const valuesA = formatComparisonValues(planetA);
    const valuesB = formatComparisonValues(planetB);

    // Build a responsive table wrapper and comparison table.
    const tableWrap = document.createElement("div");
    tableWrap.className = "compare-table-wrap";

    const table = document.createElement("table");
    table.className = "compare-table";

    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");

    ["Fact", planetA.name, planetB.name].forEach(function addHeadCell(headingText) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = headingText;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);

    const tbody = document.createElement("tbody");
    const comparisonRows = [
      { label: "Type", a: valuesA.type, b: valuesB.type },
      { label: "Gravity", a: valuesA.gravity, b: valuesB.gravity },
      { label: "Cloud-top temperature", a: valuesA.temp, b: valuesB.temp },
      { label: "Number of moons", a: valuesA.moons, b: valuesB.moons }
    ];

    comparisonRows.forEach(function addBodyRow(rowInfo) {
      const tr = document.createElement("tr");

      const rowHead = document.createElement("th");
      rowHead.scope = "row";
      rowHead.textContent = rowInfo.label;

      const cellA = document.createElement("td");
      cellA.textContent = rowInfo.a;

      const cellB = document.createElement("td");
      cellB.textContent = rowInfo.b;

      tr.append(rowHead, cellA, cellB);
      tbody.appendChild(tr);
    });

    table.append(thead, tbody);
    tableWrap.appendChild(table);
    compareOutputEl.replaceChildren(tableWrap);
  }

  // ------------------------------------------------------------------------
  // 7. EVENT LISTENERS & INITIAL PAGE LOAD
  // ------------------------------------------------------------------------
  if (filterGroup) {
    filterGroup.addEventListener("click", function handleFilterClick(event) {
      const clickedBtn = event.target.closest(".filter-btn");
      if (!clickedBtn) {
        return;
      }

      const nextFilter = clickedBtn.dataset.filter || "";
      if (!VALID_FILTERS[nextFilter]) {
        activeFilter = nextFilter;
        renderOuterPlanets();
        return;
      }

      activeFilter = nextFilter;
      renderOuterPlanets();
    });
  }

  if (compareSelectA) {
    compareSelectA.addEventListener("change", renderComparison);
  }

  if (compareSelectB) {
    compareSelectB.addEventListener("change", renderComparison);
  }

  // Render all four giant planet cards and initialize the comparison tool.
  renderOuterPlanets();
  populateCompareSelects();
  renderComparison();
})();
