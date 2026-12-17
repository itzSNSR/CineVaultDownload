/* CineVault landing page: static-hosting friendly, no dependencies. */
(function () {
  'use strict';

  var REPO = 'https://github.com/itzSNSR/CineVault';
  var MANIFEST_URL = 'https://raw.githubusercontent.com/itzSNSR/CineVault/main/version.json';
  var RELEASE_API = 'https://api.github.com/repos/itzSNSR/CineVault/releases/latest';
  var MIN_ANDROID = 'Android 7.0 or newer';

  function setText(el, text) {
    if (el) el.textContent = text;
  }

  setText(document.getElementById('year'), String(new Date().getFullYear()));

  /* HTML provides the last verified asset URL; do not overwrite it with a release page. */
  var apkLinks = document.querySelectorAll('.apk-link');
  for (var i = 0; i < apkLinks.length; i++) {
    apkLinks[i].setAttribute('rel', 'noopener noreferrer');
  }

  /* Mobile navigation */
  var toggle = document.querySelector('.menu-button');
  var menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    var header = toggle.closest ? toggle.closest('.site-header') : null;

    var setMenu = function (open, returnFocus) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      menu.hidden = !open;
      if (!open && returnFocus) toggle.focus();
    };

    toggle.addEventListener('click', function () {
      setMenu(menu.hidden === true);
    });

    menu.addEventListener('click', function (event) {
      var link = event.target && event.target.closest ? event.target.closest('a') : null;
      if (link) setMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menu.hidden) setMenu(false, true);
    });

    document.addEventListener('click', function (event) {
      if (!menu.hidden && header && event.target && !header.contains(event.target)) setMenu(false);
    });

    var desktop = window.matchMedia('(min-width: 751px)');
    var syncViewport = function (event) { if (event.matches) setMenu(false); };
    if (desktop.addEventListener) desktop.addEventListener('change', syncViewport);
    else if (desktop.addListener) desktop.addListener(syncViewport);
  }

  /* FAQ accordion: native <details> keeps it usable without this script. */
  var faqItems = document.querySelectorAll('.faq-list details');
  for (var f = 0; f < faqItems.length; f++) {
    faqItems[f].addEventListener('toggle', function () {
      if (!this.open) return;
      for (var j = 0; j < faqItems.length; j++) {
        if (faqItems[j] !== this) faqItems[j].open = false;
      }
    });
  }

  /* Motion: premium entrance and reveal system, applied from LottieFiles
     motion-design-skill. Content is only hidden once this script has opted in,
     so no-JS and reduced-motion visitors always get the static page. */
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var revealItems = [];
  var revealQueued = false;

  function addReveal(el, delay) {
    el.classList.add('js-reveal');
    el.style.setProperty('--reveal-delay', String(delay));
    revealItems.push(el);
  }

  /* Geometry instead of IntersectionObserver: Chromium defers intersection
     notifications while the document is hidden, which could otherwise leave
     sections invisible when the page is opened in a background tab. */
  function revealInView() {
    revealQueued = false;
    if (reduceQuery.matches) return;
    var fold = (window.innerHeight || document.documentElement.clientHeight) * 0.92;
    for (var i = revealItems.length - 1; i >= 0; i--) {
      if (revealItems[i].getBoundingClientRect().top < fold) {
        revealItems[i].classList.add('is-in');
        revealItems.splice(i, 1);
      }
    }
  }

  function queueRevealCheck() {
    if (revealQueued || !revealItems.length) return;
    /* rAF is paused in background documents, so resolve immediately there. */
    if (document.hidden || !window.requestAnimationFrame) {
      revealInView();
      return;
    }
    revealQueued = true;
    window.requestAnimationFrame(revealInView);
  }

  function initMotion() {
    if (reduceQuery.matches) return;
    var stagger = window.innerWidth <= 750 ? 50 : 70;
    var groups = [
      ['.experience-grid', true],
      ['.feature-grid', true],
      ['.platform-grid', true],
      ['.faq-list', true],
      ['.section-topline', false],
      ['.section-heading-row', false],
      ['.features-heading', false],
      ['.platform-heading', false],
      ['.install-panel', false],
      ['.faq-container > div:first-child', false],
      ['.footer-upper', false],
      ['.footer-lower', false]
    ];

    groups.forEach(function (spec) {
      var nodes = document.querySelectorAll(spec[0]);
      Array.prototype.forEach.call(nodes, function (node) {
        if (!spec[1]) {
          addReveal(node, 0);
          return;
        }
        Array.prototype.forEach.call(node.children, function (child, index) {
          addReveal(child, index * stagger);
        });
      });
    });

    revealInView();
    window.addEventListener('scroll', queueRevealCheck, { passive: true });
    window.addEventListener('resize', queueRevealCheck);
    window.addEventListener('pageshow', revealInView);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) revealInView();
    });
  }

  initMotion();

  if (reduceQuery.addEventListener) {
    reduceQuery.addEventListener('change', function (event) {
      if (!event.matches) return;
      while (revealItems.length) revealItems.pop().classList.add('is-in');
    });
  }

  /* Use the published APK as the main download. Release pages are explicit backups. */
  var versionPill = document.getElementById('hero-version');
  var versionMeta = document.getElementById('latest-version');
  var apkPattern = /^https:\/\/github\.com\/itzSNSR\/CineVault\/releases\/download\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\.apk$/;

  function setDownload(url, version) {
    if (typeof url !== 'string' || !apkPattern.test(url)) return false;
    for (var k = 0; k < apkLinks.length; k++) {
      apkLinks[k].setAttribute('href', url);
    }
    if (version && /^v?[0-9]+(?:\.[0-9]+){0,3}(?:[-.][0-9A-Za-z.-]+)?$/.test(version)) {
      version = version.replace(/^v/i, '');
      setText(versionPill, 'v' + version);
      setText(versionMeta, 'Latest release: v' + version + ' · ' + MIN_ANDROID);
    }
    return true;
  }

  function applyRelease(release) {
    if (!release || release.draft || release.prerelease ||
        typeof release.tag_name !== 'string') return false;
    var version = release.tag_name.replace(/^v/i, '');
    var assets = Array.isArray(release.assets) ? release.assets : [];
    var apks = assets.filter(function (asset) {
      return asset && asset.state === 'uploaded' && asset.size > 0 &&
        typeof asset.name === 'string' && /\.apk$/i.test(asset.name) &&
        typeof asset.browser_download_url === 'string' &&
        asset.browser_download_url === REPO + '/releases/download/' +
          encodeURIComponent(release.tag_name) + '/' + encodeURIComponent(asset.name);
    });
    var universal = apks.filter(function (asset) { return /universal/i.test(asset.name); });
    var exact = apks.filter(function (asset) {
      return asset.name.toLowerCase() === ('CineVault-v' + version + '.apk').toLowerCase();
    });
    var apk = universal.length === 1 ? universal[0] :
      (exact.length === 1 ? exact[0] : (apks.length === 1 ? apks[0] : null));
    if (!apk) return false;
    return setDownload(apk.browser_download_url, version);
  }

  function getJson(url, headers) {
    var options = { cache: 'no-store' };
    if (headers) options.headers = headers;
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (controller) options.signal = controller.signal;
    var timeout = setTimeout(function () { if (controller) controller.abort(); }, 5000);
    return fetch(url, options).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (data) {
      clearTimeout(timeout);
      return data;
    }, function (error) {
      clearTimeout(timeout);
      throw error;
    });
  }

  if (window.fetch) {
    getJson(RELEASE_API, { Accept: 'application/vnd.github+json' })
      .then(function (release) {
        if (!applyRelease(release)) throw new Error('No unambiguous Android APK');
      })
      .catch(function () {
        return getJson(MANIFEST_URL).then(function (manifest) {
          if (manifest) setDownload(manifest.downloadUrl, manifest.versionName);
        });
      })
      .catch(function () { /* Keep the static APK and explicit release-page backup. */ });
  }
})();
