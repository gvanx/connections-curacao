const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const weekOneHtml = fs.readFileSync(path.join(root, 'christmas/index.html'), 'utf8');
const html = weekOneHtml;
const checkoutSource = fs.readFileSync(path.join(root, 'js/checkout.js'), 'utf8');
const campaignSource = fs.readFileSync(path.join(root, 'christmas/christmas.js'), 'utf8');
const START = Date.parse('2026-12-01T00:00:00-04:00');
const END = Date.parse('2026-12-08T00:00:00-04:00');
const offers = [
  { id: 'blender', price: 59, delivery: 94, name: /Blender BKPB6076GY/ },
  { id: 'tv', price: 175, delivery: 210, name: /32-inch Premier Smart TV TV-954432H \+ 2 free remote controls \+ 1 free wall mount/ },
  { id: 'washer', price: 349, delivery: 384, name: /11 kg washing machine LAV-92922T2C11B/ },
  { id: 'phone', price: 399, delivery: 434, name: /Samsung A17 128GB \+ free case/ }
];

function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(match => [match[1], match[2] ?? '']));
}

function harness(now = START + 86400000, { html: overrideHtml = weekOneHtml, script = campaignSource } = {}) {
  const html = overrideHtml;
  let currentTime = now;
  const nodes = new Map();
  const emails = [], popups = [], intervals = [], documentEvents = new Map();
  const radios = {};

  function element(tagName = 'div', attrs = {}) {
    const listeners = new Map();
    const classes = new Set((attrs.class || '').split(/\s+/));
    const node = {
      tagName, attributes: { ...attrs }, dataset: {}, children: [], style: {},
      value: attrs.value || '', disabled: 'disabled' in attrs, hidden: 'hidden' in attrs,
      textContent: '', isConnected: true, checked: 'checked' in attrs,
      classList: { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name) },
      setAttribute(name, value) { this.attributes[name] = value; if (name === 'hidden') this.hidden = true; },
      removeAttribute(name) { delete this.attributes[name]; if (name === 'hidden') this.hidden = false; },
      replaceChildren() { this.children = []; }, appendChild(child) { this.children.push(child); },
      focus() {},
      addEventListener(name, callback) { if (!listeners.has(name)) listeners.set(name, []); listeners.get(name).push(callback); },
      fire(name) { return (listeners.get(name) || []).map(callback => callback({ preventDefault() {}, target: node }))[0]; }
    };
    for (const [key, value] of Object.entries(attrs)) {
      if (key.startsWith('data-')) node.dataset[key.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase())] = value;
    }
    return node;
  }

  // Build only elements present in the real campaign HTML: missing modal IDs fail.
  for (const match of html.matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)) {
    const attrs = attributes(match[2]);
    if (attrs.id) {
      assert(!nodes.has(attrs.id), `Duplicate HTML id: ${attrs.id}`);
      nodes.set(attrs.id, element(match[1], attrs));
    }
  }
  const get = id => {
    assert(nodes.has(id), `Required checkout/campaign element missing from HTML: ${id}`);
    return nodes.get(id);
  };
  const inputs = [...html.matchAll(/<input\b([^>]*)>/g)].map(match => attributes(match[1]));
  for (const attrs of inputs.filter(attrs => attrs.type === 'radio')) {
    const radio = element('input', attrs);
    const group = radios[attrs.name] ||= [];
    let checked = 'checked' in attrs;
    Object.defineProperty(radio, 'checked', {
      get: () => checked,
      set(value) { checked = Boolean(value); if (checked) for (const other of group) if (other !== radio) other.checked = false; }
    });
    group.push(radio);
  }
  const buyButtons = [...html.matchAll(/<button\b([^>]*class="[^"]*\boffer-buy\b[^"]*"[^>]*)>/g)]
    .map(match => element('button', attributes(match[1])));
  const submitTag = [...html.matchAll(/<button\b([^>]*)>/g)].map(match => attributes(match[1]))
    .find(attrs => (attrs.class || '').split(/\s+/).includes('checkout-submit'));
  assert(submitTag && submitTag.type === 'submit', 'Checkout submit button must be in the HTML');
  const submitButton = element('button', submitTag);
  const formControls = ['checkout-name', 'checkout-phone', 'checkout-address', 'checkout-terms', 'checkout-method'].map(get)
    .concat(Object.values(radios).flat(), submitButton);
  const form = get('checkout-form');
  Object.defineProperty(form, 'elements', { get: () => formControls });
  form.reset = () => {
    for (const control of formControls) {
      control.value = control.attributes.value || '';
      control.checked = 'checked' in control.attributes;
    }
  };
  const video = get('christmas-video');
  video.paused = true;
  video.querySelector = () => ({ dataset: { src: '/christmas/assets/christmas-reveal.mp4' } });
  video.load = () => {};
  video.play = async () => { video.paused = false; };
  video.pause = () => { video.paused = true; };
  const document = {
    body: element(), activeElement: null, hidden: false, getElementById: get, createElement: element,
    addEventListener(name, callback) { documentEvents.set(name, callback); },
    querySelector(selector) {
      if (selector === '.checkout-submit') return submitButton;
      const group = selector.match(/name="([^"]+)"/)?.[1];
      const value = selector.match(/value="([^"]+)"/)?.[1];
      return radios[group]?.find(radio => value ? radio.value === value : radio.checked);
    },
    querySelectorAll(selector) {
      if (selector === '.offer-buy') return buyButtons;
      return radios[selector.match(/name="([^"]+)"/)?.[1]] || [];
    }
  };
  // This one node is explicitly optional in shared checkout.
  const getElementById = document.getElementById;
  document.getElementById = id => id === 'crypto-payment-notice' ? null : getElementById(id);
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [currentTime])); }
    static now() { return currentTime; }
  }
  const emailjs = { init() {}, send(_service, _template, params) { emails.push(params); return Promise.resolve(); } };
  const context = vm.createContext({
    Date: Clock, document, emailjs, console: { warn() {} }, navigator: { connection: { saveData: true } },
    window: { emailjs, open(...args) { popups.push(args); }, matchMedia: () => ({ matches: true, addEventListener() {} }) },
    setInterval(callback) { intervals.push(callback); return intervals.length; }
  });
  vm.runInContext(checkoutSource + '\nglobalThis.checkoutTestAPI = { getCheckoutTotals, closeCheckout, updateCheckoutSummary };', context);
  vm.runInContext(script, context);
  function buy(id) {
    const button = buyButtons.find(button => button.dataset.offerId === id);
    assert(button, `Offer ${id} is missing its real HTML button`);
    button.fire('click');
    return button;
  }
  function fill(delivery = 'pickup') {
    get('checkout-name').value = 'Test customer';
    get('checkout-phone').value = '+5999 1234567';
    get('checkout-address').value = 'Test delivery address';
    get('checkout-terms').checked = true;
    radios['checkout-delivery'].find(radio => radio.value === delivery).checked = true;
    context.checkoutTestAPI.updateCheckoutSummary();
  }
  return { get, buy, fill, emails, popups, buyButtons, submitButton, context,
    totals: () => context.checkoutTestAPI.getCheckoutTotals(),
    submit: () => form.fire('submit'), setNow: value => { currentTime = value; },
    refresh: () => intervals.forEach(callback => callback()) };
}

test('campaign HTML loads shared checkout before campaign binding and provides four direct purchase buttons', () => {
  const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map(match => attributes(match[1]));
  const shared = scripts.findIndex(attrs => attrs.src?.startsWith('/js/checkout.js'));
  const campaign = scripts.findIndex(attrs => attrs.src?.startsWith('/christmas/christmas.js'));
  const email = scripts.findIndex(attrs => attrs.src?.includes('@emailjs/browser'));
  assert(email >= 0 && email < shared && shared < campaign);
  for (const index of [email, shared, campaign]) assert('defer' in scripts[index]);
  const h = harness();
  assert.deepEqual(h.buyButtons.map(button => button.dataset.offerId), offers.map(offer => offer.id));
  assert(h.buyButtons.every(button => button.attributes.type === 'button' && !button.disabled));
  assert.doesNotMatch(html, /Ask about this offer|\boffer-link\b/);
  assert.match(html, /id="checkout-modal"[^>]*hidden/);
  assert.match(html, /role="dialog"[^>]*aria-modal="true"/);
  assert.equal((html.match(/name="checkout-payment"/g) || []).length, 1, 'Campaign purchases use full payment');
});

for (const offer of offers) {
  for (const delivery of ['pickup', 'delivery']) {
    test(`${offer.id} ${delivery} buys at its flyer price and prepares the matching mocked Sentoo payment`, async () => {
      const h = harness();
      h.buy(offer.id);
      assert.equal(h.totals().paymentType, 'full');
      assert.equal(h.totals().deliveryType, 'pickup');
      assert.equal(h.totals().total, offer.price);
      assert.equal(h.get('checkout-method').value, 'sentoo');
      assert.match(h.get('checkout-product').textContent, offer.name);
      h.fill(delivery);
      const total = delivery === 'delivery' ? offer.delivery : offer.price;
      assert.equal(h.totals().total, total);
      assert.equal(h.get('checkout-total').textContent, `XCG ${total}`);
      await h.submit();
      assert.equal(h.popups.length, 1);
      assert.equal(h.popups[0][0], `https://sentoo.pro/connections-curacao/${total * 100}`);
      assert.equal(h.emails.length, 1);
      assert.match(h.emails[0].product, offer.name);
      assert.match(h.emails[0].product, /^Christmas Week 1/);
      assert.equal(h.emails[0].amount, `XCG ${total}`);
      assert.equal(h.emails[0].productSubtotal, `XCG ${offer.price}`);
      assert.equal(h.emails[0].deliveryFee, `XCG ${delivery === 'delivery' ? 35 : 0}`);
      const links = h.get('checkout-confirmation').children.filter(child => child.href);
      const message = decodeURIComponent(links.find(link => link.href.startsWith('https://wa.me/')).href.split('?text=')[1]);
      assert.match(message, offer.name);
      assert.match(message, new RegExp(`Product price: XCG ${offer.price}`));
      assert.equal(h.get('checkout-form').hidden, true);
    });
  }
}

test('reopening a different offer restores full payment and free pickup', () => {
  const h = harness();
  h.buy('tv'); h.fill('delivery');
  h.context.checkoutTestAPI.closeCheckout();
  h.buy('blender');
  assert.equal(h.totals().paymentType, 'full');
  assert.equal(h.totals().deliveryType, 'pickup');
  assert.equal(h.totals().total, 59);
});

test('before the promotion starts all purchase buttons are disabled and cannot open checkout', () => {
  const h = harness(START - 1);
  assert(h.buyButtons.every(button => button.disabled));
  h.buy('blender');
  assert(!h.get('checkout-modal').classList.contains('visible'));
  assert.match(h.get('campaign-status').textContent, /starts December 1/);
  h.setNow(START); h.refresh();
  assert(h.buyButtons.every(button => !button.disabled));
  h.buy('blender');
  assert(h.get('checkout-modal').classList.contains('visible'));
});

test('an offer cannot open checkout at local midnight even before the periodic refresh', () => {
  const h = harness(END - 1);
  assert(h.buyButtons.every(button => !button.disabled));
  h.setNow(END); h.buy('phone');
  assert(!h.get('checkout-modal').classList.contains('visible'));
  assert(h.buyButtons.every(button => button.disabled));
  assert.equal(h.get('campaign-ended').hidden, false);
});

test('an open checkout cannot submit after the campaign expires', async () => {
  const h = harness(END - 1);
  h.buy('washer'); h.fill();
  h.setNow(END);
  await h.submit();
  assert.equal(h.popups.length, 0);
  assert.equal(h.emails.length, 0);
  assert.equal(h.get('checkout-form').hidden, false);
  assert.match(h.get('checkout-error').textContent, /promotion has ended/);
});

test('midnight crossed during awaited availability validation blocks payment and notification', async () => {
  const h = harness(END - 1);
  h.buy('tv'); h.fill();
  const pending = h.submit();
  h.setNow(END);
  await pending;
  assert.equal(h.popups.length, 0);
  assert.equal(h.emails.length, 0);
  assert.equal(h.get('checkout-form').hidden, false);
  assert.match(h.get('checkout-error').textContent, /promotion has ended/);
  assert.equal(h.submitButton.disabled, false, 'The shared validation lock must restore the form');
});

const weekTwo = {
  html: fs.readFileSync(path.join(root, 'christmas/week-2/index.html'), 'utf8'),
  script: fs.readFileSync(path.join(root, 'christmas/week-2/checkout.js'), 'utf8')
};
const secondEnd = Date.parse('2026-12-15T04:00:00Z');
for (const [id, price, label] of [
  ['neo', 1675, /MacBook Neo/], ['s26', 2189, /Galaxy S26 Ultra.*free case/],
  ['clipper', 19, /SN-7571/], ['fridge', 1049, /NV-9013R2V143TN1/]
]) {
  test(`Week 2 ${id}: live at local midnight, checkout matches flyer, closes on Dec 15`, async () => {
    const h = harness(END - 1, weekTwo);
    assert(h.buyButtons.every(button => button.disabled));
    assert.match(h.get('campaign-status').textContent, /starts December 8/);
    h.setNow(END);
    h.refresh();
    h.buy(id);
    assert.equal(h.totals().total, price);
    assert.match(h.get('checkout-product').textContent, /^Christmas Week 2/);
    assert.match(h.get('checkout-product').textContent, label);
    h.fill('delivery');
    assert.equal(h.totals().total, price + 35);
    await h.submit();
    assert.equal(h.popups[0][0], `https://sentoo.pro/connections-curacao/${(price + 35) * 100}`);
    assert.equal(h.emails.length, 1);
    const closing = harness(secondEnd - 1, weekTwo);
    closing.buy(id);
    closing.fill();
    closing.setNow(secondEnd);
    await closing.submit();
    assert.equal(closing.popups.length, 0);
    assert.equal(closing.emails.length, 0);
    assert.match(closing.get('checkout-error').textContent, /promotion has ended/);
  });
}
