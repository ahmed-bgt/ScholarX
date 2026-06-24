(function () {
  const THEME_KEY = 'striv-theme';
  const root = document.documentElement;

  function getStoredTheme() {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch (_) {
      return null;
    }
  }

  function setTheme(theme) {
    const value = theme === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', value);
    try {
      localStorage.setItem(THEME_KEY, value);
    } catch (_) {}
  }

  function initTheme() {
    const stored = getStoredTheme();
    if (stored === 'light' || stored === 'dark') {
      setTheme(stored);
      return;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      setTheme('light');
    } else {
      setTheme('dark');
    }
  }

  function toggleTheme() {
    const current = root.getAttribute('data-theme') || 'dark';
    setTheme(current === 'dark' ? 'light' : 'dark');
  }

  initTheme();

  document.querySelectorAll('.theme-toggle').forEach(function (el) {
    el.addEventListener('click', toggleTheme);
  });

  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (e) {
      if (getStoredTheme() === null) setTheme(e.matches ? 'light' : 'dark');
    });
  }

  /* Hero stats: animate rings when section is in view */
  var heroStats = document.querySelector('.hero-stats');
  if (heroStats && 'IntersectionObserver' in window) {
    var statsObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          }
        });
      },
      { threshold: 0.25, rootMargin: '0px' }
    );
    statsObserver.observe(heroStats);
  } else if (heroStats) {
    heroStats.classList.add('in-view');
  }

  /* Reviews section: animate cards when in view */
  var reviewsInner = document.querySelector('.reviews-inner');
  if (reviewsInner && 'IntersectionObserver' in window) {
    var reviewsObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px' }
    );
    reviewsObserver.observe(reviewsInner);
  } else if (reviewsInner) {
    reviewsInner.classList.add('in-view');
  }

  /* Pricing: Monthly / Yearly toggle */
  var pricingInner = document.querySelector('.pricing-inner');
  var pricingToggleBtns = document.querySelectorAll('.pricing-toggle-btn');
  var pricingAmounts = document.querySelectorAll('.pricing-amount');

  function setPricingCycle(cycle) {
    if (!pricingInner) return;
    pricingInner.setAttribute('data-cycle', cycle);
    pricingToggleBtns.forEach(function (btn) {
      var isActive = btn.getAttribute('data-cycle') === cycle;
      btn.classList.toggle('pricing-toggle-btn--active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    pricingAmounts.forEach(function (el) {
      var val = el.getAttribute('data-' + cycle);
      if (val != null) el.textContent = val;
    });
  }

  pricingToggleBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setPricingCycle(btn.getAttribute('data-cycle'));
    });
  });

  /* Responsive navbar: open/close menu on tablet and mobile */
  var navHeader = document.getElementById('nav-header');
  var navToggle = document.getElementById('nav-toggle');
  var navMenu = document.getElementById('nav-menu');
  var navOverlay = document.getElementById('nav-overlay');

  function isMenuOpen() {
    return navHeader && navHeader.classList.contains('menu-open');
  }

  function openMenu() {
    if (!navHeader) return;
    navHeader.classList.add('menu-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'true');
      navToggle.setAttribute('aria-label', 'Close menu');
    }
    if (navMenu) navMenu.setAttribute('aria-hidden', 'false');
    if (navOverlay) navOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    if (!navHeader) return;
    navHeader.classList.remove('menu-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Open menu');
    }
    if (navMenu) navMenu.setAttribute('aria-hidden', 'true');
    if (navOverlay) navOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function toggleMenu() {
    if (isMenuOpen()) closeMenu(); else openMenu();
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      toggleMenu();
    });
  }

  if (navOverlay) {
    navOverlay.addEventListener('click', closeMenu);
  }

  var navClose = document.getElementById('nav-close');
  if (navClose) {
    navClose.addEventListener('click', closeMenu);
  }

  if (navMenu) {
    var menuLinks = navMenu.querySelectorAll('.nav-links a');
    menuLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        closeMenu();
      });
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isMenuOpen()) closeMenu();
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 900 && isMenuOpen()) closeMenu();
  });

  /* Footer year */
  var yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
