/* ==========================================================================
   WING II: DEEP SPACE — INTERACTIVE CONTROLLER (js/wing2.js)
   Handles Deep Space catalog filtering, Cosmic Distance Calculator,
   Stellar Lifecycle tabs, Spectral Class Explorer, Nebulae Modal,
   Galaxies & Black Holes Cards/Compare table, Schwarzschild Radius
   Calculator, and localStorage collection integration.
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "stellarium_collection";
  var FALLBACK_IMAGE =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 360">' +
        '<rect width="600" height="360" fill="#041E42"/>' +
        '<rect x="14" y="14" width="572" height="332" fill="none" stroke="#BC9E70" stroke-width="3"/>' +
        '<circle cx="300" cy="145" r="52" fill="none" stroke="#F0CB90" stroke-width="2"/>' +
        '<circle cx="300" cy="145" r="14" fill="#F0CB90"/>' +
        '<text x="300" y="252" text-anchor="middle" fill="#F0CB90" font-family="Georgia,serif" font-size="22" letter-spacing="3">STELLARIUM ARCHIVE</text>' +
        '<text x="300" y="282" text-anchor="middle" fill="#C4C4C4" font-family="Georgia,serif" font-size="14">WING II • DEEP SPACE PLATE</text>' +
      "</svg>"
    );

  /* ------------------------------------------------------------------------
     1. SHARED COLLECTION, IMAGE FALLBACK & MODAL HELPERS
     ------------------------------------------------------------------------ */
  function readCollection() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (entry) {
        return entry && typeof entry === "object" && typeof entry.id === "string";
      });
    } catch (err) {
      return [];
    }
  }

  function writeCollection(items) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      return true;
    } catch (err) {
      return false;
    }
  }

  function isItemSaved(id) {
    return readCollection().some(function (entry) {
      return entry.id === id;
    });
  }

  function saveItemToCollection(item) {
    if (!item || !item.id) return false;
    var items = readCollection();
    var exists = items.some(function (entry) {
      return entry.id === item.id;
    });
    if (!exists) {
      items.push({
        id: String(item.id),
        title: String(item.title || "Untitled Exhibit"),
        page: String(item.page || ""),
        image: String(item.image || "")
      });
      writeCollection(items);
    }
    return true;
  }

  function syncSaveButtonState(button, saved) {
    if (!button) return;
    if (saved) {
      button.textContent = "Saved ";
      var check = document.createElement("span");
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";
      button.appendChild(check);
      button.classList.add("is-saved");
      button.setAttribute("aria-pressed", "true");
    } else {
      button.textContent = "Save to My Collection";
      button.classList.remove("is-saved");
      button.setAttribute("aria-pressed", "false");
    }
  }

  function createSaveButton(item) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "outline-btn save-btn";
    btn.dataset.saveId = item.id;
    syncSaveButtonState(btn, isItemSaved(item.id));

    btn.addEventListener("click", function () {
      saveItemToCollection(item);
      document.querySelectorAll('[data-save-id="' + CSS.escape(item.id) + '"]').forEach(function (el) {
        syncSaveButtonState(el, true);
      });
    });

    return btn;
  }

  function applyImageFallback(img) {
    if (!img) return;
    img.addEventListener("error", function handleImgError() {
      img.removeEventListener("error", handleImgError);
      img.src = FALLBACK_IMAGE;
    });
  }

  function createAccessibleModal(ids) {
    var backdrop = document.getElementById(ids.backdropId);
    var closeBtn = document.getElementById(ids.closeId);
    var badgeEl = document.getElementById(ids.badgeId);
    var titleEl = document.getElementById(ids.titleId);
    var imgEl = document.getElementById(ids.imgId);
    var bodyEl = document.getElementById(ids.bodyId);
    var lastFocused = null;

    if (!backdrop || !closeBtn) return null;

    function closeModal() {
      backdrop.classList.remove("open");
      backdrop.setAttribute("aria-hidden", "true");
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    closeBtn.addEventListener("click", closeModal);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && backdrop.classList.contains("open")) {
        closeModal();
      }
    });

    return {
      open: function (payload, triggerEl) {
        lastFocused = triggerEl || document.activeElement;
        if (badgeEl) badgeEl.textContent = payload.badge || "";
        if (titleEl) titleEl.textContent = payload.title || "";
        if (imgEl) {
          imgEl.src = payload.image || "";
          imgEl.alt = payload.alt || payload.title || "";
          applyImageFallback(imgEl);
        }
        if (bodyEl) bodyEl.textContent = payload.caption || "";

        backdrop.classList.add("open");
        backdrop.setAttribute("aria-hidden", "false");
        closeBtn.focus();
      }
    };
  }

  function formatLargeNumber(num) {
    if (num >= 1e9) return (num / 1e9).toFixed(2) + " billion";
    if (num >= 1e6) return (num / 1e6).toFixed(2) + " million";
    if (num >= 1000) return num.toLocaleString(undefined, { maximumFractionDigits: 1 });
    if (num >= 10) return num.toFixed(2);
    return num.toFixed(3);
  }

  /* ------------------------------------------------------------------------
     2. PAGE 1: DEEP SPACE OVERVIEW (pages/deepspace.html)
     ------------------------------------------------------------------------ */
  function initDeepSpaceOverview() {
    var grid = document.getElementById("deepSpaceCatalogGrid");
    if (!grid || !window.WING2_DATA) return;

    var searchInput = document.getElementById("dsSearchInput");
    var categorySelect = document.getElementById("dsCategoryFilter");
    var countLabel = document.getElementById("dsCatalogCount");
    var emptyState = document.getElementById("dsEmptyState");
    var resetBtn = document.getElementById("dsResetFiltersBtn");
    var pillButtons = document.querySelectorAll(".ds-category-pill");

    var modal = createAccessibleModal({
      backdropId: "dsModalBackdrop",
      closeId: "dsModalClose",
      badgeId: "dsModalBadge",
      titleId: "dsModalTitle",
      imgId: "dsModalImg",
      bodyId: "dsModalCaption"
    });

    var items = window.WING2_DATA.deepSpaceCatalog.slice();

    function syncPills(activeCategory) {
      pillButtons.forEach(function (pill) {
        var isMatch = pill.dataset.category === activeCategory;
        pill.classList.toggle("active", isMatch);
        pill.setAttribute("aria-pressed", isMatch ? "true" : "false");
      });
    }

    function renderCatalog() {
      var query = (searchInput.value || "").trim().toLowerCase();
      var selectedCat = categorySelect.value;
      syncPills(selectedCat);

      var filtered = items.filter(function (item) {
        var matchesCat = selectedCat === "all" || item.category === selectedCat;
        var haystack = (
          item.title +
          " " +
          item.category +
          " " +
          item.catalogId +
          " " +
          item.constellation +
          " " +
          item.observatory +
          " " +
          item.summary
        ).toLowerCase();
        var matchesQuery = !query || haystack.indexOf(query) !== -1;
        return matchesCat && matchesQuery;
      });

      grid.innerHTML = "";
      countLabel.textContent = "Showing " + filtered.length + " of " + items.length + " Deep Space exhibits";

      if (filtered.length === 0) {
        emptyState.hidden = false;
        return;
      }

      emptyState.hidden = true;

      filtered.forEach(function (item) {
        var col = document.createElement("div");
        col.className = "col-md-6 col-lg-4";

        var card = document.createElement("article");
        card.className = "exhibit-card";

        var img = document.createElement("img");
        img.src = item.image;
        img.alt = item.alt;
        img.loading = "lazy";
        applyImageFallback(img);

        var badge = document.createElement("span");
        badge.className = "badge-tag";
        badge.textContent = item.category + " • " + item.observatory;

        var title = document.createElement("h3");
        title.textContent = item.title;

        var stats = document.createElement("ul");
        stats.className = "stat-list";
        [
          ["Catalog", item.catalogId],
          ["Distance", item.distance],
          ["Constellation", item.constellation]
        ].forEach(function (pair) {
          var li = document.createElement("li");
          var strong = document.createElement("strong");
          strong.textContent = pair[0] + ": ";
          li.appendChild(strong);
          li.appendChild(document.createTextNode(pair[1]));
          stats.appendChild(li);
        });

        var summary = document.createElement("p");
        summary.textContent = item.summary;

        var actions = document.createElement("div");
        actions.className = "card-footer-actions";

        if (modal) {
          var inspectBtn = document.createElement("button");
          inspectBtn.type = "button";
          inspectBtn.className = "gold-btn";
          inspectBtn.textContent = "Inspect Plate";
          inspectBtn.addEventListener("click", function () {
            modal.open(
              {
                badge: item.catalogId + " • " + item.distance,
                title: item.title,
                image: item.image,
                alt: item.alt,
                caption: item.summary + " " + item.details
              },
              inspectBtn
            );
          });
          actions.appendChild(inspectBtn);
        }

        actions.appendChild(
          createSaveButton({
            id: item.id,
            title: item.title,
            page: "deepspace.html",
            image: item.image
          })
        );

        card.appendChild(img);
        card.appendChild(badge);
        card.appendChild(title);
        card.appendChild(stats);
        card.appendChild(summary);
        card.appendChild(actions);
        col.appendChild(card);
        grid.appendChild(col);
      });
    }

    searchInput.addEventListener("input", renderCatalog);
    categorySelect.addEventListener("change", renderCatalog);
    pillButtons.forEach(function (pill) {
      pill.addEventListener("click", function () {
        categorySelect.value = pill.dataset.category || "all";
        renderCatalog();
      });
    });

    resetBtn.addEventListener("click", function () {
      searchInput.value = "";
      categorySelect.value = "all";
      renderCatalog();
      searchInput.focus();
    });

    renderCatalog();
    initCosmicDistanceCalculator();
  }

  function initCosmicDistanceCalculator() {
    var form = document.getElementById("distanceCalcForm");
    if (!form) return;

    var lyInput = document.getElementById("lightYearsInput");
    var errorBox = document.getElementById("distanceCalcError");
    var resultBox = document.getElementById("distanceCalcResult");
    var summaryEl = document.getElementById("distanceCalcSummary");
    var parsecsEl = document.getElementById("parsecsOutput");
    var kmEl = document.getElementById("kilometersOutput");
    var voyagerEl = document.getElementById("voyagerTimeOutput");
    var saveWrap = document.getElementById("distanceSaveContainer");

    var CALC_SAVE_ID = "deepspace-cosmic-distance-calc";
    var CALC_IMG = "https://images-assets.nasa.gov/image/GSFC_20171208_Archive_e001061/GSFC_20171208_Archive_e001061~thumb.jpg";
    var latestTitle = "Cosmic Distance Calculator Benchmark";

    function renderSaveBtn() {
      if (!saveWrap) return;
      saveWrap.innerHTML = "";
      saveWrap.appendChild(
        createSaveButton({
          id: CALC_SAVE_ID,
          title: latestTitle,
          page: "deepspace.html",
          image: CALC_IMG
        })
      );
    }

    renderSaveBtn();

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.hidden = false;
      lyInput.setAttribute("aria-invalid", "true");
    }

    function clearError() {
      errorBox.textContent = "";
      errorBox.hidden = true;
      lyInput.removeAttribute("aria-invalid");
    }

    function calculate(rawValue) {
      clearError();
      var raw = String(rawValue || "").trim().replace(/,/g, "");

      if (raw === "") {
        resultBox.hidden = true;
        showError("Please enter a distance in light-years before calculating.");
        return;
      }

      if (!/^[+-]?\d+(\.\d+)?$/.test(raw)) {
        resultBox.hidden = true;
        showError("Invalid input: enter a positive number in light-years (for example, 1344 or 4.24).");
        return;
      }

      var ly = Number(raw);
      if (!Number.isFinite(ly) || ly <= 0) {
        resultBox.hidden = true;
        showError("Distance must be greater than zero light-years.");
        return;
      }

      var parsecs = ly / 3.26156;
      var trillionKm = ly * 9.46073; // 1 ly = 9.46073e12 km
      // Voyager 1 travels at ~17 km/s -> ~17,635 years per light-year
      var voyagerYears = ly * 17635;

      parsecsEl.textContent = formatLargeNumber(parsecs) + " pc";
      kmEl.textContent = formatLargeNumber(trillionKm) + " trillion km";
      voyagerEl.textContent = formatLargeNumber(voyagerYears) + " yrs";

      summaryEl.textContent =
        "Light traveling across " +
        formatLargeNumber(ly) +
        " light-years left its source " +
        formatLargeNumber(ly) +
        " years ago—an immense span equal to " +
        formatLargeNumber(parsecs) +
        " parsecs.";

      latestTitle =
        "Cosmic Scale: " +
        formatLargeNumber(ly) +
        " ly (" +
        formatLargeNumber(parsecs) +
        " pc)";
      renderSaveBtn();
      resultBox.hidden = false;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      calculate(lyInput.value);
    });

    document.querySelectorAll(".distance-preset-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        lyInput.value = btn.dataset.ly || "";
        calculate(lyInput.value);
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. PAGE 2: NEBULAE & STARS (pages/starsnebulae.html)
     ------------------------------------------------------------------------ */
  function initStarsNebulaePage() {
    var tabList = document.getElementById("stellarTabList");
    if (!tabList || !window.WING2_DATA) return;

    initStellarLifecycleTabs(tabList);
    initSpectralClassExplorer();
    initNebulaeGallery();
  }

  function initStellarLifecycleTabs(tabList) {
    var panelsContainer = document.getElementById("stellarTabPanels");
    var stages = window.WING2_DATA.stellarStages;
    var tabs = [];

    function activateTab(index, moveFocus) {
      tabs.forEach(function (tab, i) {
        var selected = i === index;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.tabIndex = selected ? 0 : -1;
        var panel = document.getElementById(tab.getAttribute("aria-controls"));
        if (panel) panel.hidden = !selected;
      });
      if (moveFocus && tabs[index]) tabs[index].focus();
    }

    stages.forEach(function (stage, idx) {
      var tabBtn = document.createElement("button");
      tabBtn.type = "button";
      tabBtn.id = "tab-" + stage.id;
      tabBtn.className = "outline-btn wing2-tab";
      tabBtn.setAttribute("role", "tab");
      tabBtn.setAttribute("aria-controls", "panel-" + stage.id);
      tabBtn.setAttribute("aria-selected", idx === 0 ? "true" : "false");
      tabBtn.tabIndex = idx === 0 ? 0 : -1;
      tabBtn.textContent = stage.tabLabel;

      tabBtn.addEventListener("click", function () {
        activateTab(idx, false);
      });

      tabBtn.addEventListener("keydown", function (e) {
        var nextIndex = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          nextIndex = (idx + 1) % tabs.length;
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          nextIndex = (idx - 1 + tabs.length) % tabs.length;
        } else if (e.key === "Home") {
          nextIndex = 0;
        } else if (e.key === "End") {
          nextIndex = tabs.length - 1;
        }

        if (nextIndex !== null) {
          e.preventDefault();
          activateTab(nextIndex, true);
        }
      });

      tabs.push(tabBtn);
      tabList.appendChild(tabBtn);

      var panel = document.createElement("div");
      panel.id = "panel-" + stage.id;
      panel.className = "wing2-tabpanel";
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tabBtn.id);
      panel.hidden = idx !== 0;

      var row = document.createElement("div");
      row.className = "row g-4 align-items-center";

      var imgCol = document.createElement("div");
      imgCol.className = "col-md-5";
      var img = document.createElement("img");
      img.src = stage.image;
      img.alt = stage.alt;
      img.className = "dossier-panel-img";
      applyImageFallback(img);
      imgCol.appendChild(img);

      var infoCol = document.createElement("div");
      infoCol.className = "col-md-7";

      var heading = document.createElement("h3");
      heading.textContent = stage.title;

      var stats = document.createElement("ul");
      stats.className = "stat-list";
      [
        ["Typical Timescale", stage.duration],
        ["Temperature Regime", stage.temperature],
        ["Primary Physics", stage.mechanism]
      ].forEach(function (pair) {
        var li = document.createElement("li");
        var strong = document.createElement("strong");
        strong.textContent = pair[0] + ": ";
        li.appendChild(strong);
        li.appendChild(document.createTextNode(pair[1]));
        stats.appendChild(li);
      });

      var p1 = document.createElement("p");
      p1.textContent = stage.summary;
      var p2 = document.createElement("p");
      p2.textContent = stage.physics;

      infoCol.appendChild(heading);
      infoCol.appendChild(stats);
      infoCol.appendChild(p1);
      infoCol.appendChild(p2);

      row.appendChild(imgCol);
      row.appendChild(infoCol);
      panel.appendChild(row);
      panelsContainer.appendChild(panel);
    });
  }

  function initSpectralClassExplorer() {
    var btnRow = document.getElementById("spectralButtonsRow");
    if (!btnRow || !window.WING2_DATA) return;

    var orb = document.getElementById("starPreviewOrb");
    var orbCaption = document.getElementById("starPreviewCaption");
    var classNameEl = document.getElementById("spectralClassName");
    var tempEl = document.getElementById("spectralTemp");
    var massEl = document.getElementById("spectralMass");
    var lifeEl = document.getElementById("spectralLife");
    var exampleEl = document.getElementById("spectralExample");
    var notesEl = document.getElementById("spectralNotes");

    var classes = window.WING2_DATA.spectralClasses;
    var buttons = [];

    function selectSpectral(idx) {
      var item = classes[idx];
      if (!item) return;

      buttons.forEach(function (b, i) {
        var active = i === idx;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });

      orb.style.backgroundColor = item.hex;
      orb.style.boxShadow = item.glow;
      orbCaption.textContent = item.colorName + " • " + item.temp;
      classNameEl.textContent = item.name;
      tempEl.textContent = item.temp;
      massEl.textContent = item.mass;
      lifeEl.textContent = item.lifespan;
      exampleEl.textContent = item.example;
      notesEl.textContent = item.notes;
    }

    classes.forEach(function (spec, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "spectral-btn";
      btn.setAttribute("aria-pressed", idx === 4 ? "true" : "false");

      var dot = document.createElement("span");
      dot.className = "spectral-dot";
      dot.style.backgroundColor = spec.hex;
      dot.setAttribute("aria-hidden", "true");

      btn.appendChild(dot);
      btn.appendChild(document.createTextNode("Type " + spec.letter));
      btn.addEventListener("click", function () {
        selectSpectral(idx);
      });

      buttons.push(btn);
      btnRow.appendChild(btn);
    });

    // Default to Type G (Solar analog, index 4)
    selectSpectral(4);
  }

  function initNebulaeGallery() {
    var grid = document.getElementById("nebulaeGalleryGrid");
    if (!grid || !window.WING2_DATA) return;

    var modal = createAccessibleModal({
      backdropId: "nebulaModalBackdrop",
      closeId: "nebulaModalClose",
      badgeId: "nebulaModalType",
      titleId: "nebulaModalTitle",
      imgId: "nebulaModalImg",
      bodyId: "nebulaModalCaption"
    });

    window.WING2_DATA.nebulaeGallery.forEach(function (plate) {
      var col = document.createElement("div");
      col.className = "col-md-6 col-lg-4";

      var card = document.createElement("article");
      card.className = "exhibit-card";

      var img = document.createElement("img");
      img.src = plate.image;
      img.alt = plate.alt;
      img.loading = "lazy";
      applyImageFallback(img);

      var badge = document.createElement("span");
      badge.className = "badge-tag";
      badge.textContent = plate.type;

      var title = document.createElement("h3");
      title.textContent = plate.title;

      var caption = document.createElement("p");
      caption.textContent = plate.caption;

      var actions = document.createElement("div");
      actions.className = "card-footer-actions";

      if (modal) {
        var inspectBtn = document.createElement("button");
        inspectBtn.type = "button";
        inspectBtn.className = "gold-btn";
        inspectBtn.textContent = "Inspect Plate";
        inspectBtn.addEventListener("click", function () {
          modal.open(
            {
              badge: plate.type,
              title: plate.title,
              image: plate.image,
              alt: plate.alt,
              caption: plate.caption
            },
            inspectBtn
          );
        });
        actions.appendChild(inspectBtn);
      }

      actions.appendChild(
        createSaveButton({
          id: plate.id,
          title: plate.title,
          page: "starsnebulae.html",
          image: plate.image
        })
      );

      card.appendChild(img);
      card.appendChild(badge);
      card.appendChild(title);
      card.appendChild(caption);
      card.appendChild(actions);
      col.appendChild(card);
      grid.appendChild(col);
    });
  }

  /* ------------------------------------------------------------------------
     4. PAGE 3: BLACK HOLES & GALAXIES (pages/blackhole.html)
     ------------------------------------------------------------------------ */
  function initBlackHolePage() {
    var cardsGrid = document.getElementById("cosmicCardsGrid");
    var compareBody = document.getElementById("cosmicCompareBody");
    if (!cardsGrid || !compareBody || !window.WING2_DATA) return;

    var cardsTab = document.getElementById("bhViewCardsTab");
    var compareTab = document.getElementById("bhViewCompareTab");
    var cardsPanel = document.getElementById("bhViewCardsPanel");
    var comparePanel = document.getElementById("bhViewComparePanel");
    var sortDistBtn = document.getElementById("sortDistBtn");
    var distHeader = document.getElementById("distanceSortHeader");

    var modal = createAccessibleModal({
      backdropId: "bhModalBackdrop",
      closeId: "bhModalClose",
      badgeId: "bhModalBadge",
      titleId: "bhModalTitle",
      imgId: "bhModalImg",
      bodyId: "bhModalCaption"
    });

    var records = window.WING2_DATA.galaxiesAndBlackHoles.slice();
    var sortAsc = true;

    function switchView(showCompare, moveFocus) {
      cardsTab.setAttribute("aria-selected", showCompare ? "false" : "true");
      compareTab.setAttribute("aria-selected", showCompare ? "true" : "false");
      cardsTab.tabIndex = showCompare ? -1 : 0;
      compareTab.tabIndex = showCompare ? 0 : -1;
      cardsPanel.hidden = showCompare;
      comparePanel.hidden = !showCompare;

      if (moveFocus) {
        (showCompare ? compareTab : cardsTab).focus();
      }
    }

    cardsTab.addEventListener("click", function () {
      switchView(false, false);
    });
    compareTab.addEventListener("click", function () {
      switchView(true, false);
    });

    [cardsTab, compareTab].forEach(function (tab, idx) {
      tab.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End") {
          e.preventDefault();
          var nextCompare = idx === 0;
          if (e.key === "Home") nextCompare = false;
          if (e.key === "End") nextCompare = true;
          switchView(nextCompare, true);
        }
      });
    });

    records.forEach(function (obj) {
      var col = document.createElement("div");
      col.className = "col-md-6 col-lg-4";

      var card = document.createElement("article");
      card.className = "exhibit-card";

      var img = document.createElement("img");
      img.src = obj.image;
      img.alt = obj.alt;
      img.loading = "lazy";
      applyImageFallback(img);

      var badge = document.createElement("span");
      badge.className = "badge-tag";
      badge.textContent = obj.classification;

      var title = document.createElement("h3");
      title.textContent = obj.title;

      var stats = document.createElement("ul");
      stats.className = "stat-list";
      [
        ["Distance", obj.distanceLabel],
        ["Scale / Mass", obj.massOrSize],
        ["Highlight", obj.keyTrait]
      ].forEach(function (pair) {
        var li = document.createElement("li");
        var strong = document.createElement("strong");
        strong.textContent = pair[0] + ": ";
        li.appendChild(strong);
        li.appendChild(document.createTextNode(pair[1]));
        stats.appendChild(li);
      });

      var desc = document.createElement("p");
      desc.textContent = obj.description;

      var actions = document.createElement("div");
      actions.className = "card-footer-actions";

      if (modal) {
        var inspectBtn = document.createElement("button");
        inspectBtn.type = "button";
        inspectBtn.className = "gold-btn";
        inspectBtn.textContent = "Inspect Plate";
        inspectBtn.addEventListener("click", function () {
          modal.open(
            {
              badge: obj.classification + " • " + obj.distanceLabel,
              title: obj.title,
              image: obj.image,
              alt: obj.alt,
              caption: obj.description + " " + obj.keyTrait
            },
            inspectBtn
          );
        });
        actions.appendChild(inspectBtn);
      }

      actions.appendChild(
        createSaveButton({
          id: obj.id,
          title: obj.title,
          page: "blackhole.html",
          image: obj.image
        })
      );

      card.appendChild(img);
      card.appendChild(badge);
      card.appendChild(title);
      card.appendChild(stats);
      card.appendChild(desc);
      card.appendChild(actions);
      col.appendChild(card);
      cardsGrid.appendChild(col);
    });

    function renderTable() {
      var sorted = records.slice().sort(function (a, b) {
        return sortAsc ? a.distanceLy - b.distanceLy : b.distanceLy - a.distanceLy;
      });

      distHeader.setAttribute("aria-sort", sortAsc ? "ascending" : "descending");
      sortDistBtn.textContent = "Distance " + (sortAsc ? "▲" : "▼");

      compareBody.innerHTML = "";
      sorted.forEach(function (obj) {
        var tr = document.createElement("tr");

        var tdName = document.createElement("td");
        var strong = document.createElement("strong");
        strong.style.color = "var(--gold-light)";
        strong.textContent = obj.title;
        tdName.appendChild(strong);

        var tdClass = document.createElement("td");
        tdClass.textContent = obj.classification;

        var tdDist = document.createElement("td");
        tdDist.textContent = obj.distanceLabel;

        var tdMass = document.createElement("td");
        tdMass.textContent = obj.massOrSize;

        var tdTrait = document.createElement("td");
        tdTrait.textContent = obj.keyTrait;

        var tdSave = document.createElement("td");
        tdSave.appendChild(
          createSaveButton({
            id: obj.id,
            title: obj.title,
            page: "blackhole.html",
            image: obj.image
          })
        );

        tr.appendChild(tdName);
        tr.appendChild(tdClass);
        tr.appendChild(tdDist);
        tr.appendChild(tdMass);
        tr.appendChild(tdTrait);
        tr.appendChild(tdSave);
        compareBody.appendChild(tr);
      });
    }

    sortDistBtn.addEventListener("click", function () {
      sortAsc = !sortAsc;
      renderTable();
    });

    renderTable();
    initSchwarzschildCalculator();
  }

  function initSchwarzschildCalculator() {
    var form = document.getElementById("bhCalcForm");
    if (!form) return;

    var massInput = document.getElementById("solarMassInput");
    var errorBox = document.getElementById("bhCalcError");
    var resultBox = document.getElementById("bhCalcResult");
    var summaryEl = document.getElementById("bhCalcSummary");
    var radiusEl = document.getElementById("bhRadiusOutput");
    var diameterEl = document.getElementById("bhDiameterOutput");
    var scaleEl = document.getElementById("bhScaleOutput");
    var saveWrap = document.getElementById("bhSaveContainer");

    var SAVE_ID = "blackhole-schwarzschild-calc";
    var SAVE_IMG = "https://images-assets.nasa.gov/image/PIA04206/PIA04206~thumb.jpg";
    var latestTitle = "Event Horizon Radius Calculation";

    function renderSaveBtn() {
      if (!saveWrap) return;
      saveWrap.innerHTML = "";
      saveWrap.appendChild(
        createSaveButton({
          id: SAVE_ID,
          title: latestTitle,
          page: "blackhole.html",
          image: SAVE_IMG
        })
      );
    }

    renderSaveBtn();

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.hidden = false;
      massInput.setAttribute("aria-invalid", "true");
    }

    function clearError() {
      errorBox.textContent = "";
      errorBox.hidden = true;
      massInput.removeAttribute("aria-invalid");
    }

    function describeScale(radiusKm) {
      if (radiusKm < 0.01) return "Smaller than a marble (< 10 m)";
      if (radiusKm < 50) return "City-sized event horizon";
      if (radiusKm < 696340) return "Smaller than the Sun's radius";
      if (radiusKm < 149597870) return (radiusKm / 149597870).toFixed(2) + " AU (Inside Earth's orbit)";
      var au = radiusKm / 149597870;
      if (au < 40) return au.toFixed(1) + " AU (Planetary scale)";
      return au.toFixed(1) + " AU (Beyond Pluto's orbit)";
    }

    function calculate(rawValue) {
      clearError();
      var raw = String(rawValue || "").trim().replace(/,/g, "");

      if (raw === "") {
        resultBox.hidden = true;
        showError("Please enter a mass in solar masses before calculating.");
        return;
      }

      if (!/^[+-]?\d+(\.\d+)?$/.test(raw)) {
        resultBox.hidden = true;
        showError("Invalid input: enter a positive number of solar masses (for example, 10 or 4154000).");
        return;
      }

      var solarMasses = Number(raw);
      if (!Number.isFinite(solarMasses) || solarMasses <= 0) {
        resultBox.hidden = true;
        showError("Mass must be greater than zero solar masses.");
        return;
      }

      // Rs = 2GM / c^2 ≈ 2.95325 km per solar mass
      var radiusKm = solarMasses * 2.95325;
      var diameterKm = radiusKm * 2;

      radiusEl.textContent = formatLargeNumber(radiusKm) + " km";
      diameterEl.textContent = formatLargeNumber(diameterKm) + " km";
      scaleEl.textContent = describeScale(radiusKm);

      summaryEl.textContent =
        "Compressing " +
        formatLargeNumber(solarMasses) +
        " solar masses inside a radius of " +
        formatLargeNumber(radiusKm) +
        " km creates an event horizon from which even light cannot escape.";

      latestTitle =
        "Event Horizon: " +
        formatLargeNumber(solarMasses) +
        " M☉ (Rs = " +
        formatLargeNumber(radiusKm) +
        " km)";
      renderSaveBtn();
      resultBox.hidden = false;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      calculate(massInput.value);
    });

    document.querySelectorAll(".bh-preset-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        massInput.value = btn.dataset.mass || "";
        calculate(massInput.value);
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. BOOTSTRAP ON DOM READY
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("img").forEach(applyImageFallback);
    initDeepSpaceOverview();
    initStarsNebulaePage();
    initBlackHolePage();
  });
})();
