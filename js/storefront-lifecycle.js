/* Refresh a dated storefront at its server-defined campaign boundary. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.CCStorefrontLifecycle = api;
    const start = () => api.init(root);
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const bindings = new WeakMap();
  const MAX_INTERVAL_MS = 60000;

  function timestamp(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
      ? Date.parse(value) : NaN;
  }

  function init(host = globalThis) {
    const doc = host.document;
    if (!doc?.body) return () => {};
    if (bindings.has(doc)) return bindings.get(doc).dispose;
    const body = doc.body;
    const season = body.getAttribute('data-storefront-season');
    const expiresAt = timestamp(body.getAttribute('data-storefront-expires-at'));
    const serverNow = timestamp(body.getAttribute('data-storefront-server-now'));
    const wallStarted = host.Date.now();
    const hasPerformanceClock = typeof host.performance?.now === 'function';
    const startedAt = hasPerformanceClock ? host.performance.now() : wallStarted;
    let timer = null, disposed = false, transitioning = false;
    const listeners = [];

    function now() {
      // Some browsers pause performance.now() during device sleep. Wall-clock
      // elapsed time covers that gap without trusting the visitor's initial date.
      // A later forward clock adjustment can cause one conservative reload;
      // the newly server-rendered page then resets both elapsed-time anchors.
      const monotonicElapsed = hasPerformanceClock ? host.performance.now() - startedAt : 0;
      const elapsed = Math.max(0, monotonicElapsed, host.Date.now() - wallStarted);
      const fallback = Number.isFinite(serverNow) ? serverNow + elapsed : host.Date.now();
      if (typeof host.CCStoreHours?.getNow === 'function') {
        const synced = host.CCStoreHours.getNow(fallback);
        if (Number.isFinite(synced)) return Math.max(synced, fallback);
      }
      return fallback;
    }

    function clearTimer() {
      if (timer !== null) host.clearTimeout(timer);
      timer = null;
    }

    function transition() {
      if (disposed || transitioning) return;
      transitioning = true;
      clearTimer();
      try {
        host.dispatchEvent(new host.CustomEvent('cc:storefront-transition', {
          detail: { season, expiresAt: new Date(expiresAt).toISOString() }
        }));
      } finally {
        host.location.reload();
      }
    }

    function expired() {
      return season !== 'regular' && Number.isFinite(expiresAt) && now() >= expiresAt;
    }

    function check() {
      clearTimer();
      if (disposed || transitioning || season === 'regular' || !Number.isFinite(expiresAt)) return;
      if (expired()) { transition(); return; }
      // Always re-read the clock; a suspended tab must not count down cached seconds.
      timer = host.setTimeout(check, Math.min(MAX_INTERVAL_MS, Math.max(1, expiresAt - now())));
    }

    function guard(event) {
      if (disposed || (!transitioning && !expired())) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      transition();
    }

    function requireCurrent() {
      if (disposed) return true;
      if (!transitioning && !expired()) return true;
      transition();
      return false;
    }

    function listen(target, type, callback, capture = false) {
      target.addEventListener(type, callback, capture);
      listeners.push(() => target.removeEventListener(type, callback, capture));
    }

    function dispose() {
      disposed = true;
      clearTimer();
      listeners.forEach(remove => remove());
      bindings.delete(doc);
    }
    bindings.set(doc, { dispose, requireCurrent });
    if (season !== 'regular' && Number.isFinite(expiresAt)) {
      // Capture runs before existing checkout and payment-link handlers.
      listen(doc, 'click', guard, true);
      listen(doc, 'submit', guard, true);
      listen(doc, 'visibilitychange', check);
      for (const type of ['pageshow', 'focus', 'online']) listen(host, type, check);
      check();
    }
    return dispose;
  }

  function cleanup(host = globalThis) {
    if (host.document) bindings.get(host.document)?.dispose();
  }

  function requireCurrent(host = globalThis) {
    if (!host.document?.body) return true;
    if (!bindings.has(host.document)) init(host);
    return bindings.get(host.document).requireCurrent();
  }

  return { init, cleanup, requireCurrent, MAX_INTERVAL_MS };
});
