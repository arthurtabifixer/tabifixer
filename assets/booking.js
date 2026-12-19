/* Direct checkout is fail-closed. The backend owns availability, terms and price.
 * No payment link is exposed when the service has not been released. */
(function () {
  'use strict';
  var cfg = window.TABI_CONFIG || {};
  if (cfg.DIRECT_BOOKING_ENABLED !== true || !cfg.BOOKING_TERMS_VERSION || !/^https:\/\//.test(cfg.BOOKING_API_URL || '') ||
      !cfg.BOOKING_PRICE_DISCLOSURE || !cfg.BOOKING_REFUND_DISCLOSURE || !cfg.BOOKING_PLAN_LIMITS ||
      !['basic','plus','vip'].every(function(p){return typeof cfg.BOOKING_PLAN_LIMITS[p]==='string' && cfg.BOOKING_PLAN_LIMITS[p].trim();}) ||
      !Number.isInteger(cfg.BOOKING_MIN_NOTICE_DAYS) || cfg.BOOKING_MIN_NOTICE_DAYS<0) return;
  // Keep the direct route prominent on mobile, where the secondary hero CTA is hidden.
  // Inquiry remains an optional secondary route; the release gate above protects this switch.
  function changeLink(selector, href, label) {
    var a = document.querySelector(selector);
    if (a) { a.href = href; a.textContent = label; }
  }
  changeLink('.top .btn-red', '#pricing', 'Choose your plan');
  changeLink('.top .top-ask', '#pricing', 'Plans');
  changeLink('.hero-cta .btn-red', '#pricing', 'Choose your plan');
  changeLink('.hero-cta .btn-line', '#contact', 'Ask a question');
  changeLink('#mobile-cta a', '#pricing', 'Choose your plan');
  var note = document.querySelector('.hero-note');
  if (note) note.textContent = 'Review your plan and travel dates before paying securely. Questions? Ask for free.';
  changeLink('.me .btn-ink', '#pricing', 'Explore plans');
  // The inquiry path remains accurate when the booking gate is closed. Apply every
  // direct-booking variant together only after the full configuration is present.
  document.querySelectorAll('[data-direct-copy]').forEach(function (el) {
    el.textContent = el.dataset.directCopy;
  });
  document.querySelectorAll('[data-hide-on-direct]').forEach(function (el) { el.hidden = true; });
  document.querySelectorAll('[data-show-on-direct]').forEach(function (el) { el.hidden = false; });
  document.querySelectorAll('[data-plan-limit]').forEach(function (el) {
    var limit = cfg.BOOKING_PLAN_LIMITS[el.dataset.planLimit];
    if (typeof limit === 'string' && limit.trim()) { el.textContent = limit; el.hidden = false; }
  });
  document.querySelectorAll('[data-direct-refund]').forEach(function (el) {
    el.textContent = cfg.BOOKING_REFUND_DISCLOSURE; el.hidden = false;
  });
  var cards = document.querySelectorAll('[data-book-plan]');
  cards.forEach(function (a) {
    var plan = a.dataset.bookPlan;
    if (!['basic','plus','vip'].includes(plan)) return;
    a.href = 'booking.html?plan=' + encodeURIComponent(plan);
    a.textContent = 'Book ' + plan[0].toUpperCase() + plan.slice(1);
    a.removeAttribute('data-plan');
  });
})();
