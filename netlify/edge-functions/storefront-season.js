import { CHRISTMAS_START, storefrontSeason, renderStorefront, stampCampaign, stampSeasonalPage, retireHSOCampaign } from '../shared/storefront-season.mjs';
import { retireScooterCampaign } from '../shared/scooter-season.mjs';

const NO_STORE = { 'Cache-Control': 'no-store', 'CDN-Cache-Control': 'no-store', 'Netlify-CDN-Cache-Control': 'no-store' };
const HOME = new Set(['/', '/index', '/index.html']);
const SCOOTERS = new Set(['/scooters', '/scooters/index.html']);
const HSO = new Set(['/hso', '/hso/index.html']);
const CHRISTMAS_LANDING = new Set(['/christmas', '/christmas/index.html']);
const WEEK_TWO = new Set(['/christmas/week-2', '/christmas/week-2/index.html']);
const WEEK_THREE = new Set(['/christmas/week-3', '/christmas/week-3/index.html']);
const WEEK_TWO_START = Date.parse('2026-12-08T00:00:00-04:00');
const WEEK_THREE_START = Date.parse('2026-12-15T00:00:00-04:00');
const WEEK_THREE_END = Date.parse('2026-12-22T00:00:00-04:00');
const redirect = Location => new Response(null, { status: 302, headers: { ...NO_STORE, Location } });

export default async function handleStorefrontSeason(request, context) {
  if (!['GET', 'HEAD'].includes(request.method)) return;
  // The existing regional gate owns Nigeria routing, regardless of edge ordering.
  if (context.geo?.country?.code === 'NG') return;
  let path;
  try { path = decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, '') || '/'; }
  catch { return new Response('Invalid URL', { status: 400, headers: NO_STORE }); }
  if (CHRISTMAS_LANDING.has(path) || WEEK_TWO.has(path) || WEEK_THREE.has(path)) {
    const now = Date.now();
    if (storefrontSeason(now).name === 'year-end') return redirect('/#year-end');
    if (CHRISTMAS_LANDING.has(path) && new URL(request.url).searchParams.get('week') !== '1' && now >= WEEK_TWO_START) {
      if (now < WEEK_THREE_START) return redirect('/christmas/week-2/');
      return redirect(now < WEEK_THREE_END ? '/christmas/week-3/' : '/#products');
    }
    if (WEEK_TWO.has(path) && now < WEEK_TWO_START) return redirect('/christmas/');
    if (WEEK_THREE.has(path)) {
      if (now < WEEK_THREE_START) return redirect('/christmas/');
      if (now >= WEEK_THREE_END) return redirect('/#products');
    }
    const response = await context.next();
    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(NO_STORE)) headers.set(name, value);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
  const campaign = /^\/(?:cybermonday|blackfriday)(?:\/.*)?$/.test(path) &&
    (!path.split('/').pop().includes('.') || path.endsWith('.html'));
  const secondary = SCOOTERS.has(path) || HSO.has(path);
  if (!HOME.has(path) && !campaign && !secondary) return;
  if (campaign && Date.now() >= CHRISTMAS_START) {
    return new Response(null, { status: 302, headers: { ...NO_STORE, Location: '/#products' } });
  }
  const response = await context.next();
  // Preserve regional redirects, unavailable pages, and non-HTML responses.
  if (response.status !== 200 || !(response.headers.get('Content-Type') || '').includes('text/html')) return response;
  const html = request.method === 'HEAD' ? null : await response.text();
  const now = Date.now();
  if (campaign && now >= CHRISTMAS_START) {
    return new Response(null, { status: 302, headers: { ...NO_STORE, Location: '/#products' } });
  }
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(NO_STORE)) headers.set(name, value);
  for (const name of ['ETag', 'Content-Length', 'Content-Encoding', 'Last-Modified']) headers.delete(name);
  let body = html;
  if (html !== null) {
    if (secondary) {
      if (now >= CHRISTMAS_START) body = SCOOTERS.has(path) ? retireScooterCampaign(body) : retireHSOCampaign(body);
      body = stampSeasonalPage(body, now);
    } else body = (campaign ? stampCampaign : renderStorefront)(body, now);
  }
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}

export const config = {
  path: ['/', '/index', '/index.html', '/cybermonday', '/cybermonday/*', '/blackfriday', '/blackfriday/*', '/scooters', '/scooters/', '/scooters/index.html', '/hso', '/hso/', '/hso/index.html', '/christmas', '/christmas/', '/christmas/index.html', '/christmas/week-2', '/christmas/week-2/', '/christmas/week-2/index.html', '/christmas/week-3', '/christmas/week-3/', '/christmas/week-3/index.html'],
  onError: 'fail'
};
