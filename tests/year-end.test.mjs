import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { renderStorefront, storefrontSeason } from '../netlify/shared/storefront-season.mjs';
import seasonalEdge from '../netlify/edge-functions/storefront-season.js';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const start = Date.parse('2026-12-29T04:00:00Z');
const end = Date.parse('2027-01-01T04:00:00Z');
const sale = renderStorefront(html, start);

test('year-end sale starts and retires at Curaçao midnight', () => {
  assert.equal(storefrontSeason(start - 1).name, 'christmas');
  assert.equal(storefrontSeason(start - 1).expiresAt, start);
  assert.match(sale, /data-storefront-season="year-end"/);
  assert.match(sale, /data-storefront-expires-at="2027-01-01T04:00:00.000Z"/);
  assert.equal(storefrontSeason(end - 1).name, 'year-end');
  assert.equal(storefrontSeason(end).name, 'regular');
  assert.doesNotMatch(renderStorefront(html, end), /year-end|OP=OP|data-offer-price/i);
});

test('homepage, link previews and navigation point to the active specials', () => {
  assert.doesNotMatch(sale, /Christmas|Cyber Monday|cybermonday\//i);
  assert.match(sale, /<title>[^<]*year[- ]end/i);
  assert.match(sale, /property="og:title" content="[^"]*year[- ]end/i);
  assert.match(sale, /name="description" content="[^"]*year[- ]end/i);
  assert.match(sale, /<nav\b[\s\S]*?href="#year-end"[\s\S]*?<\/nav>/);
  assert.match(sale.match(/id="hero"[\s\S]*?<\/section>/)?.[0] ?? '', /href="#year-end"/);
  assert.match(sale, /id="year-end"/);
  assert.match(sale, /OP=OP/);
  assert.match(sale, /href="tel:\+59996905151"/);
});

test('all 12 sale cards render the advertised price, local image and an on-site checkout button', async () => {
  const prices = new Map([
    ['Galaxy A07', 249], ['Galaxy A17', 399], ['Galaxy A37', 689], ['Galaxy A57', 899],
    ['Galaxy S25 FE', 1049], ['Galaxy S26 FE', 1499], ['Galaxy S26 Ultra', 2299],
    ['iPhone 13', 649], ['iPhone 16', 1699], ['iPhone 17', 1989], ['iPhone 18 Pro Max', 3099],
    ['Laptop', 599]
  ]);
  const cards = sale.match(/<article\b[^>]*data-offer-name="[^"]+"[^>]*>[\s\S]*?<\/article>/g) ?? [];
  assert.equal(cards.length, prices.size);
  for (const card of cards) {
    const name = card.match(/data-offer-name="([^"]+)"/)[1];
    const price = prices.get(name);
    assert.ok(prices.delete(name), 'Unexpected or duplicate offer: ' + name);
    assert.equal(Number(card.match(/data-offer-price="(\d+)"/)?.[1]), price, name);
    const formatted = 'XCG ' + price.toLocaleString('en-US');
    const visible = card.replace(/<[^>]*>|&nbsp;/g, ' ').replace(/\s+/g, ' ');
    assert.ok(visible.includes(name), name);
    assert.ok(visible.includes(formatted), name);
    assert.equal(/Limited stock/i.test(visible), name.endsWith(' FE'), name);
    assert.match(visible, /Buy now/);
    assert.doesNotMatch(card, /Check stock|wa\.me|whatsapp/i, name);
    const button = card.match(/<button\b[^>]*class="ye-buy"[^>]*>/)?.[0] || '';
    assert.match(button, /type="button"/, name);
    assert.match(button, /aria-haspopup="dialog"/, name);
    assert.match(button, /aria-describedby="ye-terms"/, name);
    assert.match(button, /\bdisabled\b/, name);
    const label = button.match(/aria-label="([^"]+)"/)?.[1] || '';
    assert.ok(label.startsWith('Buy now') && label.includes(name) && label.includes(formatted), name);
    if (name === 'iPhone 13') {
      assert.match(card, /data-hso-model="iphone-13"/);
      assert.match(card, /data-hso-storage="128GB"/);
    }
    const src = card.match(/<img\b[^>]*\bsrc="([^"]+)"/)?.[1];
    assert.match(src, /^\/?img\//, name);
    const image = await stat(new URL('../' + src.replace(/^\//, ''), import.meta.url));
    assert.ok(image.isFile() && image.size > 0, name);
  }
});

test('weekly specials link points to the sale only during the active window', async t => {
  let now = start;
  t.mock.method(Date, 'now', () => now);
  const redirect = () => seasonalEdge(new Request('https://connectionscuracao.net/christmas/'), {});
  const response = await redirect();
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('Location'), '/#year-end');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  now = end;
  assert.equal((await redirect()).headers.get('Location'), '/#products');
});

test('every Buy now action has the same bag and the pricing rule is visible before the offers', () => {
  const terms = 'Suave purchases and trade-ins use the original price.';
  const grid = sale.indexOf('<div class="ye-grid">');
  assert.ok(sale.indexOf(terms) > 0 && sale.indexOf(terms) < grid);
  assert.ok(sale.includes('Apply your trade-in credit toward the original price of your new device.'));
  assert.ok(decodeURIComponent(sale.match(/href="https:\/\/wa\.me\/\?text=([^"]+)"/)[1]).includes(terms));
  const icons = [...sale.matchAll(/<button\b[^>]*class="ye-buy"[^>]*>(<svg[^]*?<\/svg>) Buy now<\/button>/g)];
  assert.equal(icons.length, 12);
  assert.equal(new Set(icons.map(match => match[1])).size, 1);
  assert.ok(icons[0][1].includes('M4 7h16l1 14H3L4 7Z'));
  assert.ok(!renderStorefront(html, end).includes(terms));
});
