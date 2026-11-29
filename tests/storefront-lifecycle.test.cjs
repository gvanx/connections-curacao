const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { init, cleanup, requireCurrent, MAX_INTERVAL_MS } = require('../js/storefront-lifecycle.js');

const DEADLINE = '2026-12-01T00:00:00-04:00';
const expiry = Date.parse(DEADLINE);

function target() {
  const listeners = new Map();
  return {
    listeners,
    addEventListener(type, callback, capture = false) {
      const list = listeners.get(type) || [];
      list.push({ callback, capture: capture === true });
      listeners.set(type, list);
    },
    removeEventListener(type, callback, capture = false) {
      const next = (listeners.get(type) || []).filter(entry => entry.callback !== callback || entry.capture !== (capture === true));
      if (next.length) listeners.set(type, next);
      else listeners.delete(type);
    },
    dispatchEvent(event) {
      for (const { callback } of [...(listeners.get(event.type) || [])].sort((a, b) => Number(b.capture) - Number(a.capture))) {
        callback(event);
        if (event.immediateStopped) break;
      }
      return !event.defaultPrevented;
    }
  };
}

function fixture({ now = expiry - 10000, wallTime = now, season = 'cyber', deadline = DEADLINE,
  serverNow = new Date(now).toISOString(), syncedClock = false } = {}) {
  const doc = target(), host = target(), timers = new Map(), order = [];
  let elapsed = 0, wall = wallTime, clock = now, timerId = 0, reloads = 0;
  const attributes = {
    'data-storefront-season': season,
    'data-storefront-expires-at': deadline,
    'data-storefront-server-now': serverNow
  };
  doc.body = { getAttribute: key => attributes[key] };
  doc.readyState = 'complete';
  doc.hidden = false;
  host.document = doc;
  host.Date = class extends Date { static now() { return wall; } };
  host.performance = { now: () => elapsed };
  host.CustomEvent = class {
    constructor(type, options) { this.type = type; this.detail = options?.detail; }
  };
  host.location = { reload() { reloads++; order.push('reload'); } };
  host.setTimeout = (callback, delay) => { timers.set(++timerId, { callback, delay }); return timerId; };
  host.clearTimeout = id => timers.delete(id);
  if (syncedClock) host.CCStoreHours = { getNow: () => clock };
  host.addEventListener('cc:storefront-transition', event => { order.push(event); });
  return {
    host, doc, timers, order, attributes,
    get reloads() { return reloads; },
    advance(ms) { elapsed += ms; wall += ms; clock += ms; },
    sleep(ms) { wall += ms; },
    setWall(value) { wall = value; },
    setClock(value) { clock = value; },
    fire(type, on = host) {
      const event = { type, defaultPrevented: false, immediateStopped: false,
        preventDefault() { this.defaultPrevented = true; },
        stopImmediatePropagation() { this.immediateStopped = true; } };
      on.dispatchEvent(event);
      return event;
    },
    tick() {
      const entry = [...timers.entries()][0];
      assert.ok(entry, 'Expected a scheduled check');
      timers.delete(entry[0]);
      entry[1].callback();
    }
  };
}

test('Curaçao midnight stays active until the exact final millisecond, then saves before one reload', () => {
  const app = fixture({ now: expiry - 1 });
  init(app.host);
  assert.equal(app.reloads, 0);
  assert.equal(requireCurrent(app.host), true);
  assert.equal([...app.timers.values()][0].delay, 1);
  app.advance(1);
  app.tick();
  assert.equal(app.reloads, 1);
  assert.equal(app.order[0].type, 'cc:storefront-transition');
  assert.deepEqual(app.order[0].detail, { season: 'cyber', expiresAt: '2026-12-01T04:00:00.000Z' });
  assert.equal(app.order[1], 'reload');
  assert.equal(app.timers.size, 0);
  for (const type of ['focus', 'online', 'pageshow']) app.fire(type);
  app.fire('visibilitychange', app.doc);
  assert.equal(requireCurrent(app.host), false);
  assert.equal(app.reloads, 1);
});

test('long-lived and suspended tabs resample time on focus, pageshow, online and visibility changes', () => {
  for (const type of ['focus', 'pageshow', 'online', 'visibilitychange']) {
    const app = fixture({ now: expiry - 3600000 });
    init(app.host);
    assert.equal([...app.timers.values()][0].delay, MAX_INTERVAL_MS);
    app.doc.hidden = true;
    app.advance(3600001);
    app.doc.hidden = false;
    app.fire(type, type === 'visibilitychange' ? app.doc : app.host);
    assert.equal(app.reloads, 1, type);
    assert.equal(app.timers.size, 0);
  }
});

test('server-rendered clock ignores a visitor clock in the wrong year and later wall-clock changes', () => {
  const app = fixture({ now: expiry - 2000, wallTime: Date.parse('2031-01-01T00:00:00Z') });
  // The hours API accepts the embedded page clock while its first sync is pending.
  app.host.CCStoreHours = { getNow: fallback => fallback };
  init(app.host);
  assert.equal(app.reloads, 0);
  app.setWall(Date.parse('2020-01-01T00:00:00Z'));
  app.advance(1999);
  app.fire('focus');
  assert.equal(app.reloads, 0);
  app.advance(1);
  app.fire('focus');
  assert.equal(app.reloads, 1);
});

test('a synchronized store clock takes precedence over stale HTML time and shifted visitor time', () => {
  const app = fixture({ now: expiry - 1000, serverNow: '2026-11-28T00:00:00Z',
    wallTime: Date.parse('2032-01-01T00:00:00Z'), syncedClock: true });
  init(app.host);
  assert.equal(app.reloads, 0);
  app.setClock(expiry);
  app.fire('focus');
  assert.equal(app.reloads, 1);
});

test('capture guards stop an old payment link or submit before its checkout handler even if the timer slept', () => {
  for (const type of ['click', 'submit']) {
    const app = fixture({ now: expiry - 1 });
    let paid = 0;
    app.doc.addEventListener(type, () => { paid++; });
    init(app.host);
    const before = app.fire(type, app.doc);
    assert.equal(before.defaultPrevented, false);
    assert.equal(paid, 1);
    app.advance(1);
    const event = app.fire(type, app.doc);
    assert.equal(event.defaultPrevented, true);
    assert.equal(event.immediateStopped, true);
    assert.equal(paid, 1);
    assert.equal(app.reloads, 1);
    app.fire(type, app.doc);
    assert.equal(paid, 1);
    assert.equal(app.reloads, 1);
  }
});

test('device sleep cannot keep a payment link active when performance and the pending store clock are frozen', () => {
  for (const type of ['click', 'submit', 'focus']) {
    const app = fixture({ now: expiry - 1000 });
    // This is the stale server + performance clock before its async resume sync.
    app.host.CCStoreHours = { getNow: () => expiry - 1000 };
    init(app.host);
    app.sleep(3600000);
    const event = app.fire(type, type === 'focus' ? app.host : app.doc);
    assert.equal(app.reloads, 1, type);
    if (type !== 'focus') assert.equal(event.defaultPrevented, true);
    assert.equal(requireCurrent(app.host), false);
  }
});

test('programmatic delayed checkout can reject stale state without waiting for a user event', () => {
  const app = fixture({ now: expiry - 1 });
  init(app.host);
  assert.equal(requireCurrent(app.host), true);
  app.advance(1);
  assert.equal(requireCurrent(app.host), false);
  assert.equal(app.reloads, 1);
});

test('Christmas expires at January 1 while the regular storefront has no expiry timer or guards', () => {
  const next = Date.parse('2027-01-01T00:00:00-04:00');
  const christmas = fixture({ now: next - 1, season: 'christmas', deadline: '2027-01-01T00:00:00-04:00' });
  init(christmas.host);
  christmas.advance(1);
  christmas.tick();
  assert.equal(christmas.reloads, 1);
  assert.equal(christmas.order[0].detail.season, 'christmas');
  const regular = fixture({ now: next, season: 'regular', deadline: '' });
  init(regular.host);
  regular.advance(864000000);
  regular.fire('focus');
  assert.equal(requireCurrent(regular.host), true);
  assert.equal(regular.timers.size, 0);
  assert.equal(regular.reloads, 0);
  assert.equal(regular.doc.listeners.size, 0);
});

test('invalid or timezone-less expiry never creates an accidental reload loop', () => {
  for (const deadline of ['', '2026-12-01', '2026-12-01T00:00:00', '2026-99-99T00:00:00Z']) {
    const app = fixture({ now: expiry + 1, deadline });
    init(app.host);
    assert.equal(requireCurrent(app.host), true);
    assert.equal(app.timers.size, 0);
    assert.equal(app.reloads, 0);
  }
});

test('repeated initialization reuses listeners, and cleanup removes its timer and event handlers', () => {
  const app = fixture();
  const dispose = init(app.host);
  assert.equal(init(app.host), dispose);
  assert.equal(app.timers.size, 1);
  assert.equal(app.doc.listeners.get('click').length, 1);
  cleanup(app.host);
  assert.equal(app.timers.size, 0);
  assert.equal(app.doc.listeners.size, 0);
  assert.deepEqual([...app.host.listeners.keys()], ['cc:storefront-transition']);
  app.advance(20000);
  app.fire('focus');
  assert.equal(app.reloads, 0);
});

test('browser bootstrap lets the inline app install its cart-save handler before an already-expired reload', () => {
  const app = fixture({ now: expiry });
  app.doc.readyState = 'loading';
  const source = fs.readFileSync(path.join(__dirname, '../js/storefront-lifecycle.js'), 'utf8');
  vm.runInNewContext(source, app.host);
  assert.equal(app.reloads, 0);
  let saved = false;
  app.host.addEventListener('cc:storefront-transition', () => { saved = true; });
  app.fire('DOMContentLoaded', app.doc);
  assert.equal(saved, true);
  assert.equal(app.reloads, 1);
  assert.equal(typeof app.host.CCStorefrontLifecycle.requireCurrent, 'function');
});
