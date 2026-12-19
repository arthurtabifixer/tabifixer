/* Direct checkout is fail-closed. The backend owns availability, terms and price.
 * No payment link is exposed when the service has not been released. */
(function () {
  'use strict';
  var cfg = window.TABI_CONFIG || {};
  if (cfg.DIRECT_BOOKING_ENABLED !== true || !cfg.BOOKING_TERMS_VERSION || !/^https:\/\//.test(cfg.BOOKING_API_URL || '') ||
      !cfg.BOOKING_PRICE_DISCLOSURE || !cfg.BOOKING_REFUND_DISCLOSURE || !cfg.BOOKING_PLAN_LIMITS ||
      !['basic','plus','vip'].every(function(p){return typeof cfg.BOOKING_PLAN_LIMITS[p]==='string' && cfg.BOOKING_PLAN_LIMITS[p].trim();}) ||
      !Number.isInteger(cfg.BOOKING_MIN_NOTICE_DAYS) || cfg.BOOKING_MIN_NOTICE_DAYS<0) return;
  var cards = document.querySelectorAll('[data-book-plan]');
  cards.forEach(function (a) {
    var plan = a.dataset.bookPlan;
    if (!['basic','plus','vip'].includes(plan)) return;
    a.href = 'booking.html?plan=' + encodeURIComponent(plan);
    a.textContent = 'Book ' + plan[0].toUpperCase() + plan.slice(1);
    a.removeAttribute('data-plan');
  });
})();
