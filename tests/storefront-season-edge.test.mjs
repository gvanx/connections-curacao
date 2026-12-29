import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CHRISTMAS_START, YEAR_END_START, YEAR_END_END, renderStorefront, storefrontSeason } from '../netlify/shared/storefront-season.mjs';
import seasonalEdge from '../netlify/edge-functions/storefront-season.js';
import nigeria from '../netlify/edge-functions/nigeria.js';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const campaign = await readFile(new URL('../cybermonday/index.html', import.meta.url), 'utf8');
const request = (path = '/', method = 'GET') => new Request('https://connectionscuracao.net' + path, { method });
const upstream = content => ({ next: async () => new Response(content, { headers: {
  'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600',
  'ETag': 'old', 'Content-Length': '5', 'Content-Encoding': 'gzip', 'Last-Modified': 'yesterday'
} }) });

test('December and January activate at the same Curaçao midnights as the gift-card store', () => {
  assert.equal(CHRISTMAS_START, Date.parse('2026-12-01T04:00:00Z'));
  assert.equal(storefrontSeason(CHRISTMAS_START - 1).name, 'cyber');
  assert.equal(storefrontSeason(CHRISTMAS_START).name, 'christmas');
  assert.equal(storefrontSeason(YEAR_END_START - 1).name, 'christmas');
  assert.equal(storefrontSeason(YEAR_END_START).name, 'year-end');
  assert.equal(storefrontSeason(YEAR_END_END).name, 'regular');
});

test('November 30 retains the campaign until its final millisecond', () => {
  const result = renderStorefront(html, CHRISTMAS_START - 1);
  assert.match(result, /CYBER<br>MONDAY/);
  assert.match(result, /data-bf-countdown/);
  assert.match(result, /black-friday-theme cyber-monday-theme/);
  assert.doesNotMatch(result, /christmas-tree\.svg/);
});

test('December removes all static campaign claims and preserves catalog, checkout and navigation destinations', () => {
  const result = renderStorefront(html, CHRISTMAS_START);
  assert.match(result, /class="christmas-theme"/);
  assert.match(result, /christmas-tree\.svg/);
  assert.match(result, /<title>Christmas at Connections Curaçao<\/title>/);
  assert.match(result, /img\/christmas-share\.png/);
  assert.match(result, /data-storefront-server-now="2026-12-01T04:00:00.000Z"/);
  assert.doesNotMatch(result, /Cyber Monday|CYBER MONDAY|cybermonday\/|bf-home-tape|bf-home-title|data-bf-countdown|Save XCG 300|SAVE XCG 300/);
  assert.doesNotMatch(result, /src="js\/blackfriday-|href="css\/blackfriday/);
  assert.doesNotMatch(result, /<div class="announcement"/);
  for (const id of ['hero', 'products', 'product-toolbar', 'product-results', 'checkout-modal', 'locations']) {
    assert.equal(result.split(`id="${id}"`).length - 1, 1, id);
  }
  assert.match(result, /href="#gift-cards" data-cat="giftcards"/);
  assert.match(result, /href="\/hso\/"/);
  assert.match(result, /href="\/suave\/"/);
});

test('January has regular evergreen copy and no Christmas or expired campaign presentation', () => {
  const result = renderStorefront(html, YEAR_END_END);
  assert.match(result, /data-storefront-season="regular"/);
  assert.match(result, /data-storefront-expires-at=""/);
  assert.match(result, /Everyday tech\./);
  assert.doesNotMatch(result, /Christmas|christmas-tree|christmas-share|christmas-theme|Cyber Monday|CYBER MONDAY/);
});

test('homepage aliases use current server time and cannot cache the previous seasonal HTML', async t => {
  t.mock.method(Date, 'now', () => CHRISTMAS_START);
  for (const path of ['/', '/index', '/index.html', '/?now=0&season=cyber']) {
    const response = await seasonalEdge(request(path), upstream(html));
    assert.equal(response.status, 200);
    assert.match(await response.text(), /data-storefront-season="christmas"/);
    for (const h of ['Cache-Control', 'CDN-Cache-Control', 'Netlify-CDN-Cache-Control']) assert.equal(response.headers.get(h), 'no-store');
    for (const h of ['ETag', 'Content-Length', 'Content-Encoding', 'Last-Modified']) assert.equal(response.headers.get(h), null);
  }
  const head = await seasonalEdge(request('/', 'HEAD'), upstream(html));
  assert.equal(await head.text(), '');
  assert.equal(head.headers.get('Content-Length'), null);
});

test('expired campaign page aliases redirect to products while scripts and images remain accessible', async t => {
  t.mock.method(Date, 'now', () => CHRISTMAS_START);
  for (const path of ['/cybermonday', '/cybermonday/', '/cybermonday/index.html', '/blackfriday', '/blackfriday/', '/blackfriday/index.html']) {
    const response = await seasonalEdge(request(path), { next: () => assert.fail('expired campaign must not load') });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('Location'), '/#products');
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
  }
  for (const path of ['/blackfriday/deals.js', '/cybermonday/share.png', '/data/products.json', '/scooters/referrals.js', '/hso/styles.css', '/nigeria/']) {
    assert.equal(await seasonalEdge(request(path), {}), undefined, path);
  }
  assert.equal(await seasonalEdge(request('/blackfriday/', 'POST'), {}), undefined);
});

test('linked scooter and second-hand pages retire campaign copy without changing their branding or purchasing controls', async t => {
  let now = CHRISTMAS_START - 1;
  t.mock.method(Date, 'now', () => now);
  for (const [route, file, brand] of [['scooters', 'scooters/index.html', 'Own the'], ['hso', 'hso/index.html', 'Second-hand devices.']]) {
    const original = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    now = CHRISTMAS_START - 1;
    const before = await seasonalEdge(request('/' + route + '/'), upstream(original));
    assert.match(await before.text(), /Cyber Monday/);
    now = CHRISTMAS_START;
    for (const path of ['/' + route, '/' + route + '/', '/' + file]) {
      const response = await seasonalEdge(request(path), upstream(original));
      const after = await response.text();
      assert.doesNotMatch(after, /Cyber Monday|CYBER MONDAY|\/cybermonday/);
      assert.ok(after.includes(brand));
      assert.match(after, /data-storefront-season="christmas"/);
      assert.match(after, /src="\/js\/storefront-lifecycle\.js/);
      assert.equal(response.headers.get('Cache-Control'), 'no-store');
      if (route === 'scooters') assert.match(after, /href="\/#cat-motor"/);
      else {
        assert.match(after, /id="hso-detail"/);
        assert.match(after, /src="\/js\/checkout\.js\?v=20261201-season"/);
      }
    }
  }
});

test('active campaign pages get a midnight reload guard and retire if the request crosses midnight', async t => {
  let now = CHRISTMAS_START - 1;
  t.mock.method(Date, 'now', () => now);
  const before = await seasonalEdge(request('/cybermonday/'), upstream(campaign));
  const text = await before.text();
  assert.match(text, /data-storefront-season="cyber"/);
  assert.match(text, /src="\/js\/storefront-lifecycle\.js/);
  assert.match(text, /data-storefront-expires-at="2026-12-01T04:00:00.000Z"/);
  const after = await seasonalEdge(request('/cybermonday/'), {
    next: async () => { now = CHRISTMAS_START; return new Response(campaign, { headers: { 'Content-Type': 'text/html' } }); }
  });
  assert.equal(after.status, 302);
});

test('regional redirects and non-200 upstream responses remain owned by their existing handlers', async t => {
  t.mock.method(Date, 'now', () => CHRISTMAS_START);
  for (const path of ['/', '/cybermonday/']) {
    const context = { geo: { country: { code: 'NG' } } };
    assert.equal(await seasonalEdge(request(path), context), undefined);
    const response = await nigeria(request(path), context);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('Location'), '/nigeria/');
  }
  for (const status of [302, 404, 503]) {
    const expected = new Response('upstream', { status, headers: { 'Content-Type': 'text/html' } });
    assert.equal(await seasonalEdge(request('/'), { next: async () => expected }), expected);
  }
});

test('Christmas Week 2 cuts over at Curaçao midnight without caching Week 1 or redirecting assets', async t => {
  let now = Date.parse('2026-12-08T04:00:00Z') - 1;
  t.mock.method(Date, 'now', () => now);
  const ctx = upstream('Week 1 page');
  assert.equal(await (await seasonalEdge(request('/christmas/'),ctx)).text(), 'Week 1 page');
  assert.equal((await seasonalEdge(request('/christmas/week-2/'),ctx)).headers.get('Location'), '/christmas/');
  now += 1;
  for (const alias of ['/christmas', '/christmas/', '/christmas/index.html']) {
    const res = await seasonalEdge(request(alias),ctx);
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('Location'), '/christmas/week-2/');
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
  }
  assert.equal(await (await seasonalEdge(request('/christmas/?week=1'),ctx)).text(), 'Week 1 page');
  assert.equal(await (await seasonalEdge(request('/christmas/week-2/'),upstream('Week 2 page'))).text(), 'Week 2 page');
  assert.equal(await seasonalEdge(request('/christmas/assets/week-2-flyer.jpg'),{}), undefined);
  now = Date.parse('2026-12-15T04:00:00Z');
  assert.equal((await seasonalEdge(request('/christmas/'),ctx)).headers.get('Location'), '/christmas/week-3/');
});

test('Christmas Week 3 runs through Dec 21 Curaçao and never intercepts assets', async t => {
  let now = Date.parse('2026-12-15T04:00:00Z') - 1;
  t.mock.method(Date, 'now', () => now);
  const ctx = upstream('Week 3 page');
  const direct = ['/christmas/week-3', '/christmas/week-3/', '/christmas/week-3/index.html'];
  for (const path of direct) assert.equal((await seasonalEdge(request(path),ctx)).headers.get('Location'), '/christmas/');
  now += 1;
  for (const path of ['/christmas', '/christmas/', '/christmas/index.html']) {
    const res = await seasonalEdge(request(path), ctx);
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('Location'), '/christmas/week-3/');
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
  }
  for (const path of direct) assert.equal(await (await seasonalEdge(request(path),ctx)).text(), 'Week 3 page');
  assert.equal(await seasonalEdge(request('/christmas/week-3/specials.js'),{}), undefined);
  now = Date.parse('2026-12-22T04:00:00Z') - 1;
  assert.equal((await seasonalEdge(request('/christmas/'),ctx)).headers.get('Location'), '/christmas/week-3/');
  now += 1;
  for (const path of ['/christmas/', ...direct]) {
    const res = await seasonalEdge(request(path),ctx);
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('Location'), '/#products');
  }
});
