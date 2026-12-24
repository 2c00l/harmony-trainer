/* rate-prompt.js — one shared, careful "rate this app" policy for every app.
 *
 * Source of truth: ~/Projects/_shared/rate-prompt/rate-prompt.js
 * (copied into each app's web folder; keep the copies identical).
 *
 * Uses ONLY the official store dialogs (Apple SKStoreReviewController /
 * Google Play In-App Review) via @capacitor-community/in-app-review.
 * No home-made "Do you like the app?" screen first: Apple guideline 5.6.1
 * requires the system prompt, and Google forbids gating/steering reviews.
 *
 * WHEN it may ask (all must hold):
 *   - running in the native app (never on the web)
 *   - installed >= 3 days, used on >= 3 different days
 *   - >= 5 successes in total (lesson/quiz/test passed, streak, ...)
 *   - RIGHT AFTER a success, ~1.5 s later so the "well done" screen shows first
 *   - nothing went wrong this session (no error, fail, crash or paywall)
 *   - not asked for this app version yet
 *   - >= 120 days since the last ask, and fewer than 3 asks ever
 * Apple/Google add their own hidden caps on top (Apple: 3 per year).
 * Neither tells the app whether the dialog was shown, so these are our caps.
 *
 * API (all calls are safe no-ops on the web / if the plugin is missing):
 *   RatePrompt.init({ iosAppId: '1234567890', androidPackage: 'com.x.y' })
 *   RatePrompt.success()      // after a clearly positive moment
 *   RatePrompt.negative()     // after an error, a failed attempt or a paywall
 *   RatePrompt.openStore()    // "Rate this app" row in Settings (always allowed)
 */
(function () {
  'use strict';
  var KEY = 'rate_prompt_v1';
  var MIN_DAYS_INSTALLED = 3;
  var MIN_ACTIVE_DAYS = 3;
  var MIN_SUCCESSES = 5;
  var MIN_GAP_DAYS = 120;
  var MAX_ASKS = 3;
  var DELAY_MS = 1500;
  var DAY = 86400000;

  var cfg = {};
  var sessionBad = false;
  var pending = false;
  var appVersion = null;

  function cap() { return window.Capacitor; }
  function isNative() {
    try { return !!(cap() && cap().isNativePlatform && cap().isNativePlatform()); } catch (e) { return false; }
  }
  function platform() {
    try { return cap().getPlatform(); } catch (e) { return 'web'; }
  }
  function plugin(name) {
    try {
      var c = cap();
      if (!c) return null;
      if (c.Plugins && c.Plugins[name]) return c.Plugins[name];
      return c.registerPlugin ? c.registerPlugin(name) : null;
    } catch (e) { return null; }
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!s || typeof s !== 'object') s = {};
    if (!s.first) s.first = Date.now();
    if (!Array.isArray(s.days)) s.days = [];
    if (!Array.isArray(s.asks)) s.asks = [];
    if (typeof s.wins !== 'number') s.wins = 0;
    return s;
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  function eligible(s) {
    if (!isNative() || sessionBad || pending) return false;
    var now = Date.now();
    if (now - s.first < MIN_DAYS_INSTALLED * DAY) return false;
    if (s.days.length < MIN_ACTIVE_DAYS) return false;
    if (s.wins < MIN_SUCCESSES) return false;
    if (s.asks.length >= MAX_ASKS) return false;
    var last = s.asks.length ? s.asks[s.asks.length - 1] : 0;
    if (last && now - last < MIN_GAP_DAYS * DAY) return false;
    if (appVersion && s.askedVersion === appVersion) return false;
    return true;
  }

  function ask() {
    var p = plugin('InAppReview');
    if (!p || !p.requestReview) return;
    pending = true;
    setTimeout(function () {
      // Re-check: something may have gone wrong during the delay, or the
      // app went to the background (never pop a dialog over nothing).
      var s = load();
      pending = false;
      if (sessionBad || document.hidden || !eligible(s)) return;
      s.asks.push(Date.now());
      if (appVersion) s.askedVersion = appVersion;
      save(s);
      try { p.requestReview().catch(function () {}); } catch (e) {}
    }, DELAY_MS);
  }

  var RatePrompt = {
    init: function (options) {
      cfg = options || {};
      var s = load();
      var d = today();
      if (s.days.indexOf(d) < 0) {
        s.days.push(d);
        if (s.days.length > 60) s.days = s.days.slice(-60);
      }
      save(s);
      var app = plugin('App');
      if (isNative() && app && app.getInfo) {
        try { app.getInfo().then(function (i) { appVersion = (i && i.version) || null; }).catch(function () {}); } catch (e) {}
      }
      // An uncaught error this session counts as a bad session.
      window.addEventListener('error', function () { sessionBad = true; });
      // ignoreRejections: for audio/video apps, where the browser rejects an
      // interrupted play() as a matter of course and nothing actually failed.
      if (!cfg.ignoreRejections) window.addEventListener('unhandledrejection', function () { sessionBad = true; });
    },
    success: function () {
      var s = load();
      s.wins += 1;
      save(s);
      if (eligible(s)) ask();
    },
    negative: function () { sessionBad = true; },
    openStore: function () {
      var url = null;
      if (platform() === 'ios' && cfg.iosAppId) {
        url = 'itms-apps://itunes.apple.com/app/id' + cfg.iosAppId + '?action=write-review';
      } else if (platform() === 'android' && cfg.androidPackage) {
        url = 'market://details?id=' + cfg.androidPackage;
      } else if (cfg.androidPackage) {
        url = 'https://play.google.com/store/apps/details?id=' + cfg.androidPackage;
      }
      if (!url) return;
      // Asking to rate from Settings is the user's own choice, so it never
      // counts against the automatic caps.
      // Capacitor hands market:// and itms-apps:// navigations to the OS.
      if (/^https?:/.test(url)) { try { window.open(url, '_blank'); return; } catch (e) {} }
      location.href = url;
    },
    _state: function () { return load(); }
  };
  window.RatePrompt = RatePrompt;
})();
