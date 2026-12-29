const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const END = Date.parse('2026-12-01T00:00:00-04:00');
const root = path.resolve(__dirname, '..');
const campaignCategories = ['blackfriday', 'blackfriday-electronics', 'blackfriday-appliances'];
const campaignHashes = ['#blackfriday', '#blackfriday-electronics', '#blackfriday-appliances', '#cybermonday', '#cybermonday-electronics', '#cybermonday-appliances'];
const defaultProducts = [
  { name: 'Campaign tablet', category: 'samsung', price: 339, oldPrice: 450, blackFriday: true, featured: true },
  { name: 'Campaign airco', category: 'acs', price: 444, oldPrice: 650, blackFriday: true, blackFridayAppliance: true, applianceGroup: 'cooling' },
  { name: 'Ordinary phone', category: 'samsung', price: 299, featured: true }
];

async function boot({ season, now = END - 1, hash = '#products', products = defaultProducts, inventory, giftCatalog, saleCards = [] } = {}) {
  let currentNow = now;
  const elements = new Map(), documentEvents = {}, windowEvents = {}, errors = [];
  let pills;
  function element(key) {
    if (!elements.has(key)) elements.set(key, {
      innerHTML: '', style: {}, value: '', dataset: {}, attributes: {}, events: {}, children: [],
      replaceChildren() { this.children = []; }, appendChild(child) { this.children.push(child); },
      classList: { toggle() {}, remove() {}, add() {}, contains: name => key === 'body' && name === 'black-friday-theme' },
      querySelector: selector => element(key + ' ' + selector),
      querySelectorAll: selector => selector === '.pf-pill' ? pills : [],
      closest: selector => element(selector), scrollIntoView() {}, focus() {},
      addEventListener(name, callback) { this.events[name] = callback; },
      setAttribute(name, value) { this.attributes[name] = value; },
      getAttribute(name) { return this.attributes[name] || null; }
    });
    return elements.get(key);
  }
  pills = ['all', ...campaignCategories, 'samsung', 'acs', 'giftcards'].map(category => {
    const pill = element('pill:' + category); pill.dataset.cat = category; return pill;
  });
  const body = element('body');
  if (season) body.dataset.storefrontSeason = season;
  if (saleCards.length) {
    const yearEnd = element('#year-end');
    yearEnd.querySelectorAll = selector => selector === '[data-offer-name]' ? saleCards : [];
    const buttons = ['All', 'Samsung', 'Apple', 'Laptops'].map(filter => {
      const button = element('filter:' + filter);
      button.dataset.filter = filter;
      return button;
    });
    yearEnd.querySelector('.ye-filters').querySelectorAll = () => buttons;
  }
  const document = {
    hidden: false, body, getElementById: id => element('#' + id), createElement: tag => ({ tagName: tag }),
    querySelector: element, querySelectorAll: selector => selector === '.pf-pill' ? pills : [],
    addEventListener(name, callback) { (documentEvents[name] ||= []).push(callback); }
  };
  const location = { hash };
  class Clock extends Date { static now() { return currentNow; } }
  const context = vm.createContext({
    Date: Clock, AbortController, URL, document, location,
    window: { addEventListener(name, callback) { (windowEvents[name] ||= []).push(callback); } },
    history: { replaceState(_state, _title, value) { location.hash = value; } },
    IntersectionObserver: class { observe() {} },
    console: { error: (...args) => errors.push(args.map(String).join(' ')), warn: (...args) => errors.push(args.map(String).join(' ')) },
    fetch: async url => ({ ok: true, json: async () => url === '/.netlify/functions/hso-stock'
      ? inventory || { schemaVersion: 2, models: [], variants: [], units: [] }
      : url.startsWith('/data/gift-card-store') ? giftCatalog : structuredClone(products) }),
    setTimeout() { return 1; }, clearTimeout() {}, setInterval() { return 1; }
  });
  for (const name of ['checkout', 'new-arrivals', 'gift-cards', 'hso-catalog', 'storefront']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', name + '.js'), 'utf8'), context);
  }
  for (const callback of documentEvents.DOMContentLoaded) await callback();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(errors, []);
  return { element, pills, context, documentEvents, location, setNow: value => { currentNow = value; },
    hash: async value => { location.hash = value; for (const fn of windowEvents.hashchange || []) await fn(); },
    focus: async () => { for (const fn of windowEvents.focus || []) await fn(); } };
}

test('the November 30 campaign retains badges, filters, exact prices and its featured offer', async () => {
  const app = await boot({ season: 'cyber', hash: '#cybermonday' });
  assert.match(app.element('#product-toolbar').innerHTML, /Cyber Monday Electronics/);
  assert.match(app.element('#product-results').innerHTML, /Cyber Monday · 2 results/);
  assert.match(app.element('#product-results').innerHTML, /data-product-price="339"/);
  assert.match(app.element('#product-results').innerHTML, /old-price">XCG 450/);
  assert.match(app.element('#bf-home-spotlight').innerHTML, /data-product-price="444"/);
});

test('edge season overrides an incorrect visitor clock in both directions', async () => {
  const cyber = await boot({ season: 'cyber', now: END + 86400000 });
  assert.match(cyber.element('#product-toolbar').innerHTML, /Cyber Monday/);
  for (const season of ['christmas', 'year-end', 'regular']) {
    const app = await boot({ season, now: END - 86400000 });
    for (const key of ['#product-toolbar', '#product-results', '#deals .container', '#bf-home-spotlight']) {
      assert.doesNotMatch(app.element(key).innerHTML, /Cyber Monday|CYBER MONDAY|badge-black-friday/, key);
    }
    assert.match(app.element('#product-results').innerHTML, /data-product-price="339"/);
    assert.match(app.element('#product-results').innerHTML, /old-price">XCG 450/);
    assert.match(app.element('#product-results').innerHTML, /Ordinary phone/);
  }
});

test('unstamped fallback switches exactly at Curaçao midnight without mutating catalog prices', async () => {
  const before = await boot({ now: END - 1 });
  assert.equal(before.context.cyberMondayActive(), true);
  const snapshot = structuredClone(defaultProducts);
  const after = await boot({ now: END });
  assert.equal(after.context.cyberMondayActive(), false);
  assert.doesNotMatch(after.element('#product-toolbar').innerHTML, /Cyber Monday/);
  assert.doesNotMatch(after.element('#product-results').innerHTML, /badge-black-friday/);
  assert.deepEqual(defaultProducts, snapshot);
});

test('all retired deep links and programmatic filters show all products without stale labels', async () => {
  for (const hash of campaignHashes) {
    const app = await boot({ season: 'christmas', hash });
    assert.equal(app.location.hash, '#products', hash);
    assert.match(app.element('#product-results').innerHTML, /Ordinary phone/, hash);
    assert.doesNotMatch(app.element('#product-results').innerHTML, /Cyber Monday/, hash);
    await app.hash(hash);
    assert.equal(app.location.hash, '#products', hash + ' hashchange');
  }
  const app = await boot({ season: 'regular' });
  for (const category of campaignCategories) {
    app.context.openProductCategory(category);
    assert.equal(app.location.hash, '#products');
    assert.match(app.element('#product-results').innerHTML, /Ordinary phone/);
    assert.equal(app.context.matchesCategory(defaultProducts[0], category), false);
  }
});

test('a leftover campaign pill or selected filter normalizes safely when fallback time expires', async () => {
  const app = await boot({ hash: '#cybermonday' });
  app.setNow(END);
  app.context.applyFilters();
  app.context.renderDeals(defaultProducts);
  assert.equal(app.location.hash, '#products');
  assert.match(app.element('#product-results').innerHTML, /Ordinary phone/);
  assert.doesNotMatch(app.element('#product-results').innerHTML, /Cyber Monday/);
  for (const category of campaignCategories) {
    const pill = app.pills.find(p => p.dataset.cat === category);
    assert.equal(pill.hidden, true);
    assert.equal(pill.style.display, 'none');
    pill.events.click();
    assert.equal(app.location.hash, '#products');
    assert.match(app.element('#product-results').innerHTML, /Ordinary phone/);
  }
});

test('December preserves live HSO price projection and stock without campaign-only substitution', async () => {
  const regular = { modelId: 'iphone-15', storage: '128GB', color: 'Black', price: 250, oldPrice: null,
    blackFriday: false, category: 'apple', image: null };
  const special = { ...regular, color: 'Silver', price: 600, oldPrice: 750, blackFriday: true };
  const inventory = { schemaVersion: 2, models: [{ id: 'iphone-15', name: 'iPhone 15' }], variants: [regular], units: [
    { ...regular, serial: 'REGULAR001', status: 'available' }, { ...special, serial: 'SPECIAL001', status: 'available' }
  ] };
  const snapshot = structuredClone(inventory);
  const app = await boot({ season: 'christmas', hash: '#cybermonday', inventory });
  assert.match(app.element('#product-results').innerHTML, /From XCG 250/);
  assert.doesNotMatch(app.element('#product-results').innerHTML, /Cyber Monday|From XCG 600/);
  await app.focus();
  assert.match(app.element('#product-results').innerHTML, /From XCG 250/);
  assert.deepEqual(inventory, snapshot);
});

test('main-store gift-card prices use the gift-store server date before the sale expires', async () => {
  const product = { name: 'Apple Gift Card $10', giftCardName: 'Apple Gift Card $10', category: 'giftcards', price: 35 };
  const giftCatalog = { config: { sale: { enabled: true, percent: 5, startDate: '2026-11-23', endDate: '2026-11-30', categories: ['Apple'] } },
    storeStatus: { mode: 'night', closed: false, serverNow: new Date(END - 1).toISOString() },
    products: [{ cat: 'Apple', name: 'Apple Gift Card $10', price: 35 }] };
  const app = await boot({ season: 'cyber', now: END + 86400000, products: [product], giftCatalog });
  assert.match(app.element('#product-results').innerHTML, /XCG 33\.25/);
  assert.match(app.element('#product-results').innerHTML, /XCG 35/);
});

test('the retired campaign scooter link opens the current motor category on arrival and hash navigation', async () => {
  const products = [...defaultProducts, { name: 'Trophy scooter', category: 'motor', price: 3000 }];
  const app = await boot({ season: 'christmas', hash: '#cat-motor', products });
  assert.match(app.element('#product-results').innerHTML, /Trophy scooter/);
  assert.doesNotMatch(app.element('#product-results').innerHTML, /Ordinary phone|Cyber Monday/);
  await app.hash('#cat-samsung');
  assert.match(app.element('#product-results').innerHTML, /Ordinary phone/);
  assert.doesNotMatch(app.element('#product-results').innerHTML, /Trophy scooter/);
  await app.hash('#cat-motor');
  assert.match(app.element('#product-results').innerHTML, /data-product-price="3000"/);
});

async function yearEndCards() {
  const { YEAR_END_DEALS } = await import('../js/year-end-content.mjs');
  return [...YEAR_END_DEALS.matchAll(/<article ([^>]+)>([\s\S]*?)<\/article>/g)].map(([, attrs, text]) => {
    const dataset = Object.fromEntries([...attrs.matchAll(/data-([a-z-]+)="([^"]+)"/g)].map(([, key, value]) =>
      [key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()), value]
    ));
    const button = {
      disabled: true, dataset: {}, attributes: {},
      setAttribute(key, value) { this.attributes[key] = value; },
      addEventListener(type, handler) { this[type] = handler; }
    };
    return {
      dataset, button,
      querySelector(selector) {
        if (selector === '.ye-buy') return button;
        return selector === '.ye-limited' && text.includes('Limited stock');
      }
    };
  });
}

test('year-end filters and catalog discounts apply only to the matched variants', async () => {
  const saleCards = await yearEndCards();
  const products = require('../data/products.json').filter(p => ['apple', 'samsung'].includes(p.category));
  const app = await boot({ season: 'year-end', products, saleCards });
  for (const [name, total] of [['Samsung', 7], ['Apple', 4], ['Laptops', 1], ['All', 12]]) {
    const button = app.element('filter:' + name);
    button.events.click();
    assert.equal(button.attributes['aria-pressed'], 'true');
    assert.equal(saleCards.filter(c => !c.hidden).length, total);
  }
  const prices = page => new Map([...page.element('#product-results').innerHTML.matchAll(
    /data-product-name="([^"]+)" data-product-price="(\d+)"/g
  )].map(([, name, price]) => [decodeURIComponent(name), Number(price)]));
  const active = prices(app);
  const regular = await boot({ season: 'regular', products, saleCards });
  const normal = prices(regular);
  for (const surface of ['#deals .container', '#product-results']) {
    assert.doesNotMatch(regular.element(surface).innerHTML, /data-original-price/);
    for (const [, encoded, original] of app.element(surface).innerHTML.matchAll(
      /data-product-name="([^"]+)" data-product-price="\d+" data-original-price="(\d+)"/g
    )) {
      assert.equal(Number(original), normal.get(decodeURIComponent(encoded)));
    }
    assert.match(app.element(surface).innerHTML, /data-original-price=/);
  }
  for (const { dataset: { catalogName, offerPrice } } of saleCards) {
    if (!catalogName) continue;
    assert.equal(active.get(catalogName), Number(offerPrice), catalogName);
    assert.ok(app.element('#product-results').innerHTML.includes(
      `data-product-name="${encodeURIComponent(catalogName)}" data-product-price="${offerPrice}" data-original-price="${normal.get(catalogName)}"`
    ));
    assert.equal(normal.get(catalogName), products.find(p => p.name === catalogName).price);
  }
  for (const name of ['Galaxy A07s', 'Galaxy S25 FE 128GB', 'Galaxy S25 FE 256GB', 'Galaxy S26 Ultra 512GB', 'iPhone 18 Pro Max 512GB']) {
    assert.ok(normal.has(name), name);
    assert.equal(active.get(name), normal.get(name), name);
  }
  const lower = await boot({ season: 'year-end', saleCards: await yearEndCards(), products: [{ name: 'iPhone 17', price: 1900, category: 'apple' }] });
  assert.equal(prices(lower).get('iPhone 17'), 1900);
});

test('all 12 Buy now buttons open on-site checkout at the advertised price', async () => {
  const products = require('../data/products.json');
  const saleCards = await yearEndCards();
  const { context } = await boot({ season: 'year-end', products, saleCards });
  const opened = [];
  context.openCheckout = (name, price, opener, validate, options) => opened.push({ name, price, opener, options });
  assert.equal(saleCards.length, 12);
  assert.equal(saleCards.filter(card => card.dataset.catalogName).length, 8);
  for (const { dataset: { offerName, catalogName, offerPrice, hsoModel }, button } of saleCards) {
    assert.equal(button.disabled, false, offerName);
    button.click();
    assert.equal(opened.length, 1, offerName);
    const { name, price, opener, options } = opened.pop();
    assert.equal(opener, button);
    assert.equal(price, Number(offerPrice), offerName);
    if (catalogName) {
      assert.equal(name, catalogName);
      assert.equal(options.originalPrice, products.find(p => p.name === catalogName).price, name);
    } else if (hsoModel) {
      assert.match(name, /iPhone 13 HSO/);
      assert.equal(typeof options.loadDevices, 'function');
    } else {
      assert.equal(name, offerName);
      assert.equal(options.originalPrice, { 'Galaxy A07': 299, 'Galaxy S25 FE': 1250, Laptop: 599 }[name], name);
    }
  }
});

test('missing and ineligible catalog matches cannot fall back to standalone sale checkout', async () => {
  const { context } = await boot({ season: 'year-end' });
  for (const overrides of [null, { soldOut: true }, { inquiryOnly: true }, { suffix: 'HSO' },
    { hsoModel: 'iphone-17' }, { price: 0 }, { price: 2290 }]) {
    const card = (await yearEndCards()).find(card => card.dataset.catalogName === 'iPhone 17');
    const offers = new Map([['iPhone 17', { card, price: 1989 }]]);
    context.enableYearEndCheckout(offers, overrides ? [{ name: 'iPhone 17', price: 1989, ...overrides }] : []);
    assert.equal(card.button.disabled, true);
    assert.equal(card.button.click, undefined);
  }
});

test('iPhone 13 sale uses priced, available 128GB devices and rechecks the chosen unit before payment', async () => {
  const saleCards = await yearEndCards();
  const { context } = await boot({ season: 'year-end', saleCards });
  context.window.HSOStock = require('../js/hso-stock.js');
  const unit = { modelId: 'iphone-13', serial: 'REF1', storage: '128GB', color: 'Black', batteryHealth: 93,
    status: 'available', price: 675, oldPrice: 890, blackFriday: false, category: 'apple' };
  const inventory = { schemaVersion: 2, models: [{ id: 'iphone-13', name: 'iPhone 13' }], variants: [unit], units: [
    unit, { ...unit, serial: 'REF2', price: 600 }, { ...unit, serial: 'REF3', status: 'reserved' },
    { ...unit, serial: 'REF4', storage: '256GB' }, { ...unit, serial: 'REF5', price: null }
  ] };
  context.fetch = async () => ({ ok: true, json: async () => structuredClone(inventory) });
  let loadDevices;
  context.openCheckout = (name, price, opener, validate, options) => { loadDevices = options.loadDevices; };
  saleCards.find(card => card.dataset.hsoModel === unit.modelId).button.click();
  const devices = await loadDevices();
  assert.equal(devices.length, 2);
  const chosen = devices.find(device => device.name.includes('REF1'));
  assert.equal(chosen.price, 649);
  assert.equal(chosen.originalPrice, 675);
  assert.equal(devices.find(device => device.name.includes('REF2')).price, 600);
  assert.equal(await chosen.validateAvailability(), true);
  for (const change of [{ status: 'sold' }, { serial: 'NEW1' }, { price: 700 }, { batteryHealth: 86 }]) {
    inventory.units = [{ ...unit, ...change }];
    assert.match(await chosen.validateAvailability(), /changed|no longer available/);
  }
  inventory.units = [];
  assert.equal((await loadDevices()).length, 0);
  context.fetch = async () => ({ ok: false });
  assert.match(await chosen.validateAvailability(), /could not verify/);
  await assert.rejects(loadDevices(), /unavailable/);
});
