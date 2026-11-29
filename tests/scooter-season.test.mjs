import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { retireScooterCampaign } from '../netlify/shared/scooter-season.mjs';

const html = await readFile(new URL('../scooters/index.html', import.meta.url), 'utf8');
const retired = retireScooterCampaign(html);
const cards = source => [...source.matchAll(/<article\b[^>]*class="card"[^>]*>([\s\S]*?)<\/article>/g)].map(([, card]) => ({
  model: card.match(/<h3 class="model">([^<]+)<\/h3>/)[1],
  price: card.match(/<strong>(XCG[^<]+)<\/strong>/)[1],
  order: card.match(/<a class="order" href="([^"]+)"/)[1],
  image: card.match(/<img\b[^>]*>/)[0]
}));
const scripts = source => [...source.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].map(([script]) => script);
const section = (source, id) => source.match(new RegExp(`<section\\b[^>]*id="${id}"[^>]*>[\\s\\S]*?<\\/section>`))[0];

test('retired scooter metadata and copy contain no Cyber Monday or campaign savings claims', () => {
  assert.match(html, /Cyber Monday/);
  assert.match(retired, /<title>150cc Scooters \| Connections Curaçao<\/title>/);
  assert.match(retired, /<meta property="og:title" content="150cc Scooters \| Connections Curaçao">/);
  assert.doesNotMatch(retired, /Cyber Monday|CYBER MONDAY|Save XCG 300|XCG 300 off|\/cybermonday/);
  assert.doesNotMatch(retired, /<div class="notice">|<p class="scooter-bf-tag">|<del class="scooter-old-price">/);
  assert.match(retired, /href="\/#cat-motor">Checkout &amp; Pay in the scooter collection/);
  assert.match(retired, /Own the <em>road\.<\/em>/);
  assert.doesNotMatch(retired, /christmas-theme|christmas-tree/);
});

test('all six scooter current prices, stock states, images and WhatsApp orders remain unchanged', () => {
  const before = cards(html), after = cards(retired);
  assert.equal(after.length, 6);
  assert.deepEqual(after, before);
  assert.deepEqual(after.map(card => [card.model, card.price]), [
    ['Falcon', 'XCG 3,290'], ['Fantasy', 'XCG 3,290'], ['Monkey IV', 'XCG 3,290'],
    ['NVH', 'XCG 3,799'], ['Trophy', 'XCG 3,000'], ['R8', 'XCG 3,190']
  ]);
  assert.deepEqual([...retired.matchAll(/data-(?:status|filter)="[^"]*"/g)].map(([a]) => a),
    [...html.matchAll(/data-(?:status|filter)="[^"]*"/g)].map(([a]) => a));
  assert.match(retired, /<span class="eyebrow">Prices from<\/span><strong>XCG 3,000<\/strong>/);
});

test('financing options, calculator behavior and referral program are untouched', () => {
  assert.equal(section(retired, 'suave'), section(html, 'suave'));
  assert.equal(section(retired, 'refer'), section(html, 'refer'));
  assert.deepEqual(scripts(retired), scripts(html));
  const options = source => [...source.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)].map(([, value, label]) => ({ value, label }));
  assert.equal(options(retired).length, 6);
  assert.deepEqual(options(retired), options(html));
  assert.deepEqual([...retired.matchAll(/\b(?:value|max|data-price)="[^"]*"/g)].map(([a]) => a),
    [...html.matchAll(/\b(?:value|max|data-price)="[^"]*"/g)].map(([a]) => a));
});

test('presentation retirement is deterministic and safe to apply twice', () => {
  assert.equal(retireScooterCampaign(retired), retired);
  assert.match(html, /<title>Cyber Monday Scooter Deals/);
});
