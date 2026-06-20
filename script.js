/* =========================================================================
   DV POWER — SITE SCRIPT
   Same features as before (dark mode, language switch, active nav link),
   now made to persist across page navigations, plus the new preloader,
   scroll-reveal animations, sticky-nav shadow and broken-image fallback.
   ========================================================================= */

(function () {
  "use strict";

  var THEME_KEY = "dvpower-theme"; // "dark" | "light"
  var LANG_KEY = "dvpower-lang"; // "ar" | "en"

  var themeToggle = document.getElementById("themeToggle");
  var langToggle = document.getElementById("langToggle");

  /* -----------------------------------------------------------------------
     Storage helpers — wrapped in try/catch because localStorage can throw
     in private-browsing / locked-down environments. A failure here should
     never break the rest of the site.
     ----------------------------------------------------------------------- */
  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      /* ignore */
    }
  }

  /* -----------------------------------------------------------------------
     🌙 Dark mode — class lives on <html> (not <body>) so the tiny inline
     script in <head> can apply it before the stylesheet paints, killing
     the "flash of light mode" that happens when this only lives in
     script.js. This function just keeps everything in sync afterwards.
     ----------------------------------------------------------------------- */
  function applyTheme(theme) {
    var isDark = theme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    if (themeToggle) {
      themeToggle.textContent = isDark ? "☀️" : "🌙";
    }
  }

  function initTheme() {
    var saved = readStorage(THEME_KEY) || "light";
    applyTheme(saved);

    if (!themeToggle) return;
    themeToggle.addEventListener("click", function () {
      var isDark = document.documentElement.classList.contains("dark");
      var next = isDark ? "light" : "dark";
      applyTheme(next);
      writeStorage(THEME_KEY, next);
    });
  }

  /* -----------------------------------------------------------------------
     🌍 Language switch — same data-en / data-ar swap as the original,
     now remembered between pages via localStorage.
     ----------------------------------------------------------------------- */
  function applyLanguage(lang) {
    var isAr = lang === "ar";
    document.documentElement.classList.toggle("lang-ar", isAr);

    if (langToggle) {
      langToggle.textContent = isAr ? "EN" : "AR";
    }

    document.querySelectorAll("[data-en]").forEach(function (el) {
      el.textContent = isAr ? el.dataset.ar : el.dataset.en;
    });
  }

  function initLanguage() {
    var saved = readStorage(LANG_KEY) || "en";
    applyLanguage(saved);

    if (!langToggle) return;
    langToggle.addEventListener("click", function () {
      var isAr = document.documentElement.classList.contains("lang-ar");
      var next = isAr ? "en" : "ar";
      applyLanguage(next);
      writeStorage(LANG_KEY, next);
    });
  }

  /* -----------------------------------------------------------------------
     🔗 Active bottom-nav link — centralised here instead of being copy
     pasted (and occasionally duplicated) at the bottom of every page.
     ----------------------------------------------------------------------- */
  function initActiveNav() {
    var links = document.querySelectorAll(".bottom-nav a");
    var currentPage = window.location.pathname.split("/").pop() || "index.html";

    links.forEach(function (link) {
      if (link.getAttribute("href") === currentPage) {
        link.classList.add("active");
      }
    });
  }

  /* -----------------------------------------------------------------------
     🧭 Sticky top-nav shadow once the page has scrolled, for a touch of
     depth instead of a flat bar floating over content.
     ----------------------------------------------------------------------- */
  function initNavScrollState() {
    var nav = document.querySelector(".top-nav");
    if (!nav) return;

    function update() {
      nav.classList.toggle("is-scrolled", window.scrollY > 12);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* -----------------------------------------------------------------------
     ✨ Scroll-reveal — elements with class="reveal" fade/slide into view
     the first time they cross into the viewport. Falls back to showing
     everything immediately if IntersectionObserver isn't available.
     ----------------------------------------------------------------------- */
  function initRevealAnimations() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* -----------------------------------------------------------------------
     🖼️ Broken-image fallback — if any image fails to load (missing file,
     bad path, offline asset), swap in a neutral on-brand placeholder
     instead of the browser's default broken-image icon. No links, text,
     or content are touched — only the failed pixel is replaced.
     ----------------------------------------------------------------------- */
  function buildFallbackSrc() {
    var svg =
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" +
      "<rect width='64' height='64' rx='10' fill='#e5e7eb'/>" +
      "<g fill='none' stroke='#9aa0aa' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>" +
      "<rect x='14' y='14' width='36' height='36' rx='4'/>" +
      "<circle cx='24' cy='24' r='3'/>" +
      "<path d='M50 40l-10-10-9 9-5-5-12 12'/>" +
      "</g></svg>";
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function initImageFallback() {
    var fallbackSrc = buildFallbackSrc();
    document.querySelectorAll("img").forEach(function (img) {
      img.addEventListener(
        "error",
        function () {
          if (img.src === fallbackSrc) return;
          img.classList.add("img-fallback");
          img.src = fallbackSrc;
        },
        { once: true }
      );
    });
  }

  /* -----------------------------------------------------------------------
     ⏳ Preloader — shown for a short, fixed minimum so it never feels like
     a flicker even on fast connections, then fades out once the page (and
     its images) have actually finished loading.
     ----------------------------------------------------------------------- */
  function initPreloader() {
    var preloader = document.getElementById("preloader");
    if (!preloader) return;

    document.body.classList.add("is-loading");

    var minVisibleMs = 500;
    var startedAt = Date.now();
    var hidden = false;

    function hide() {
      if (hidden) return;
      hidden = true;

      var elapsed = Date.now() - startedAt;
      var remaining = Math.max(0, minVisibleMs - elapsed);

      window.setTimeout(function () {
        preloader.classList.add("preloader-hidden");
        document.body.classList.remove("is-loading");
        window.setTimeout(function () {
          preloader.style.display = "none";
        }, 650);
      }, remaining);
    }

    if (document.readyState === "complete") {
      hide();
    } else {
      window.addEventListener("load", hide);
    }

    // Safety net: never let a slow/blocked asset trap the user behind the
    // preloader indefinitely.
    window.setTimeout(hide, 4000);
  }

  /* -----------------------------------------------------------------------
     Boot
     ----------------------------------------------------------------------- */
  function init() {
    initTheme();
    initLanguage();
    initActiveNav();
    initNavScrollState();
    initRevealAnimations();
    initImageFallback();
  }

  // Preloader can start counting immediately; it doesn't need to wait
  // for the DOM to be fully parsed.
  initPreloader();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
