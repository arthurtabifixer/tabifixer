/* TABI FIXER: optional, cookieless Metricool page-view measurement. */
(function () {
  'use strict';
  const STORAGE = 'tf_analytics_choice_v1';
  const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
  const HOSTS = new Set(['tabifixer.com', 'www.tabifixer.com']);
  const PAGES = new Set(['/', '/index.html', '/guide.html']);
  const ANCHORS = new Set(['', '#', '#main', '#contact', '#services', '#pricing', '#faq', '#about-me', '#reviews', '#how']);
  const values = {
    utm_source: /^(instagram|ig|tiktok|tt|youtube|yt|google|bing|facebook|fb|direct|tabifixer)$/i,
    utm_medium: /^(social|organic|organic_social|paid_social|paid|cpc|referral|video|bio|profile)$/i,
    utm_campaign: /^(?:short[-_]?\d{1,3}|ep(?:isode)?[-_]?\d{1,3}|guide|profile|organic|tabifixer|bio)$/i
  };
  let choice = null;
  let injected = false;
  let settings;
  let panel;
  let status;
  let manuallyOpened = false;

  function safeLanding(url) {
    if (url.protocol !== 'https:' || !HOSTS.has(url.hostname) || url.port || !PAGES.has(url.pathname) || !ANCHORS.has(url.hash)) return false;
    const seen = new Set();
    for (const [key, val] of url.searchParams) {
      if (seen.has(key) || !Object.prototype.hasOwnProperty.call(values, key) || !values[key].test(val)) return false;
      seen.add(key);
    }
    return true;
  }
  function safeReferrer() {
    if (!document.referrer) return true;
    try {
      const ref = new URL(document.referrer);
      if (ref.username || ref.password || !['https:', 'http:'].includes(ref.protocol)) return false;
      if (HOSTS.has(ref.hostname)) return safeLanding(ref);
      // A cross-origin origin-only referrer is sufficient for source attribution.
      return ref.pathname === '/' && !ref.search && !ref.hash;
    } catch (_) { return false; }
  }
  function privacySignal() {
    return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  }
  function readChoice() {
    try {
      const item = JSON.parse(localStorage.getItem(STORAGE));
      if (item && ['allow', 'decline'].includes(item.value) && Number.isFinite(item.at) && item.at <= Date.now() && Date.now() - item.at < MAX_AGE) return item.value;
    } catch (_) {}
    return null;
  }
  function canTrack() {
    return choice === 'allow' && !privacySignal() && safeLanding(new URL(location.href)) && safeReferrer();
  }
  function track() {
    if (injected || !canTrack()) return;
    injected = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://tracker.metricool.com/resources/be.js';
    script.referrerPolicy = 'origin';
    script.onload = function () {
      if (!canTrack()) return;
      try {
        if (window.beTracker && typeof window.beTracker.t === 'function') {
          window.beTracker.t({hash: '67e11098cab7f70239a10956200efb3'});
        }
      } catch (_) { /* Analytics must never interrupt the site. */ }
    };
    script.onerror = function () { /* No retry or impact on site functions. */ };
    document.head.appendChild(script);
  }
  function showSettings() {
    panel.hidden = false;
    status.textContent = privacySignal() ? 'Your browser privacy signal is on. Measurement stays off.' : choice === 'allow' ? 'Currently allowed.' : choice === 'decline' ? 'Currently declined.' : '';
    panel.querySelector('[data-tf-choice="allow"]').disabled = privacySignal();
  }
  function saveChoice(value) {
    choice = value;
    try { localStorage.setItem(STORAGE, JSON.stringify({value: value, at: Date.now()})); } catch (_) {}
    panel.hidden = true;
    if (manuallyOpened) settings.focus({preventScroll: true});
    manuallyOpened = false;
    if (choice === 'allow') track();
  }
  // No tracker, listener or UI on a non-public path or an unsafe URL.
  if (!safeLanding(new URL(location.href))) return;
  panel = document.getElementById('tf-analytics-panel');
  settings = document.getElementById('tf-analytics-settings');
  status = document.getElementById('tf-analytics-status');
  if (!panel || !settings || !status) return;
  settings.hidden = false;
  settings.addEventListener('click', function () {
    manuallyOpened = true;
    showSettings();
    panel.querySelector('[data-tf-choice="decline"]').focus({preventScroll: true});
  });
  panel.querySelectorAll('[data-tf-choice]').forEach(function (button) {
    button.addEventListener('click', function () { saveChoice(button.dataset.tfChoice); });
  });
  window.addEventListener('storage', function (event) {
    if (event.key === STORAGE || event.key === null) {
      choice = readChoice();
      if (!panel.hidden) showSettings();
    }
  });
  choice = readChoice();
  if (!choice && !privacySignal()) showSettings();
  track();
}());
