/* ==========================================================================
   SHARED NAVIGATION CONTROLLER (nav.js)
   This file contains TWO independent mobile-menu scripts for two page layouts:
     1. HEAD layout  – uses #nav-toggle / #main-nav / class "nav-open"
                       and includes a logo-image fallback.
     2. MAIN layout  – uses #navToggle / #primaryNav / class "is-open"
                       and handles .nav-toggle-label + MediaQueryList changes.
   Each script runs in its own self-invoking function so their variables
   never clash. Pages that use only one layout are unaffected by the other.
   ========================================================================== */

/* --------------------------------------------------------------------------
   Script 1 — HEAD layout (#nav-toggle / #main-nav / "nav-open")
   -------------------------------------------------------------------------- */
(function initMuseumNavigation() {
  "use strict";

  const toggleBtn = document.getElementById("nav-toggle");
  const navMenu = document.getElementById("main-nav");
  const brandLogo = document.querySelector(".brand-logo");

  // Guard: If the logo fails to load, replace it with a clean star emblem.
  if (brandLogo) {
    brandLogo.addEventListener("error", function handleLogoError() {
      const fallback = document.createElement("span");
      fallback.className = "brand-logo-fallback";
      fallback.setAttribute("aria-hidden", "true");
      fallback.textContent = "✦";
      brandLogo.replaceWith(fallback);
    });
  }

  // Guard: Only wire up menu toggle if both elements exist on the page.
  if (!toggleBtn || !navMenu) {
    return;
  }

  /**
   * Opens or closes the mobile navigation drawer and keeps ARIA state synced.
   * @param {boolean} shouldOpen - True to expand the menu, false to collapse it.
   */
  function setMenuOpen(shouldOpen) {
    navMenu.classList.toggle("nav-open", shouldOpen);
    toggleBtn.setAttribute("aria-expanded", String(shouldOpen));
    toggleBtn.textContent = shouldOpen ? "✕ Close Menu" : "☰ Menu";
  }

  // Toggle menu on click (also fires for Enter/Space on a native <button>).
  toggleBtn.addEventListener("click", function handleToggleClick() {
    const isCurrentlyOpen = toggleBtn.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isCurrentlyOpen);
  });

  // Allow keyboard users to close an open mobile menu using the Escape key.
  document.addEventListener("keydown", function handleEscapeKey(event) {
    const isOpen = toggleBtn.getAttribute("aria-expanded") === "true";
    if (event.key === "Escape" && isOpen) {
      setMenuOpen(false);
      toggleBtn.focus();
    }
  });

  // Close the mobile dropdown cleanly if the window widens past 850px.
  window.addEventListener("resize", function handleViewportResize() {
    if (window.innerWidth > 850 && navMenu.classList.contains("nav-open")) {
      setMenuOpen(false);
    }
  });
}());

/* --------------------------------------------------------------------------
   Script 2 — MAIN layout (#navToggle / #primaryNav / "is-open")
   -------------------------------------------------------------------------- */
(function () {
  const toggleBtn = document.getElementById('navToggle');
  const nav = document.getElementById('primaryNav');
  if (!toggleBtn || !nav) return;

  const labelEl = toggleBtn.querySelector('.nav-toggle-label');
  const desktopQuery = window.matchMedia('(min-width: 851px)');

  function setMenuOpen(isOpen) {
    nav.classList.toggle('is-open', isOpen);
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    if (labelEl) {
      labelEl.textContent = isOpen ? 'Close' : 'Menu';
    }
  }

  toggleBtn.addEventListener('click', () => {
    const isCurrentlyOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    setMenuOpen(!isCurrentlyOpen);
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (!desktopQuery.matches) {
        setMenuOpen(false);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      const wasInsideNav = nav.contains(document.activeElement);
      setMenuOpen(false);
      if (wasInsideNav) {
        toggleBtn.focus();
      }
    }
  });

  function handleViewportChange(e) {
    if (e.matches) {
      setMenuOpen(false);
    }
  }

  if (typeof desktopQuery.addEventListener === 'function') {
    desktopQuery.addEventListener('change', handleViewportChange);
  } else if (typeof desktopQuery.addListener === 'function') {
    desktopQuery.addListener(handleViewportChange);
  }
}());
