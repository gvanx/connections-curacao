import { CHRISTMAS_HERO } from '../../js/christmas-content.mjs';

export const CHRISTMAS_START = Date.parse('2026-12-01T00:00:00-04:00');
export const CHRISTMAS_END = Date.parse('2027-01-01T00:00:00-04:00');

export function storefrontSeason(now = Date.now()) {
  if (now < CHRISTMAS_START) return { name: 'cyber', expiresAt: CHRISTMAS_START };
  if (now < CHRISTMAS_END) return { name: 'christmas', expiresAt: CHRISTMAS_END };
  return { name: 'regular', expiresAt: null };
}

function stamp(html, season, now) {
  return html.replace(/<body\b([^>]*)>/, (_, attrs) => {
    attrs = attrs.replace(/\sdata-storefront-(?:season|expires-at|server-now)="[^"]*"/g, '');
    return `<body${attrs} data-storefront-season="${season.name}" data-storefront-expires-at="${season.expiresAt ? new Date(season.expiresAt).toISOString() : ''}" data-storefront-server-now="${new Date(now).toISOString()}">`;
  });
}

export function stampSeasonalPage(html, now = Date.now()) {
  html = stamp(html, storefrontSeason(now), now);
  html = html.replace(/src="\/js\/checkout\.js\?[^"]*"/g, 'src="/js/checkout.js?v=20261201-season"');
  if (!html.includes('src="/js/storefront-lifecycle.js')) {
    html = html.replace('</head>', '  <script src="/js/storefront-lifecycle.js?v=20261201" defer></script>\n</head>');
  }
  return html;
}

export function stampCampaign(html, now = Date.now()) {
  return stampSeasonalPage(html, now);
}

export function retireHSOCampaign(html) {
  return html.replace(/\s*<a class="hso-nav-sale"[^>]*>Cyber Monday<\/a>/, '')
    .replace(/\s*<aside class="hso-sale-banner"[\s\S]*?<\/aside>/, '');
}

const REGULAR_HERO = `<section id="hero" class="container" aria-labelledby="home-regular-title">
  <div class="hero-copy">
    <p class="eyebrow">YOUR PEOPLE. YOUR ISLAND. YOUR NEXT UPGRADE.</p>
    <h1 id="home-regular-title">Everyday tech.<br>Extraordinary <span>possibilities.</span></h1>
    <p class="hero-subtitle">Find your next phone, laptop, speaker and more. Shop online or visit our team in Punda and Otrobanda.</p>
    <div class="hero-ctas"><a class="btn-primary" href="#products">Shop the collection</a><a class="text-link" href="#gift-cards" data-cat="giftcards">Shop gift cards</a></div>
    <div class="hero-local"><span class="local-mark" aria-hidden="true">C.</span><p><strong>Local stores. Real connections.</strong><br>Punda &amp; Otrobanda · Since 1998</p></div>
  </div>
  <a class="hero-feature" href="#cat-apple" data-cat="apple" aria-label="Explore Apple products">
    <img src="/img/campaigns/september-2026/apple-new-era.jpg" width="1080" height="1350" alt="Apple phones, AirPods and watches" fetchpriority="high">
    <div class="hero-feature-top"><span>FIND YOUR NEXT FAVORITE</span></div>
    <div class="hero-feature-bottom"><strong>Made for your everyday.</strong><span>Explore Apple at Connections</span></div>
  </a>
</section>`;

function block(html, name, replacement) {
  const start = `<!-- storefront:${name}:start -->`, end = `<!-- storefront:${name}:end -->`;
  const left = html.indexOf(start), right = html.indexOf(end, left);
  if (left < 0 || right < 0) throw new Error(`Missing storefront ${name} markers`);
  return html.slice(0, left + start.length) + '\n' + replacement + '\n' + html.slice(right);
}

export function renderStorefront(html, now = Date.now()) {
  if (!html.includes('data-storefront-season=')) return html;
  const season = storefrontSeason(now);
  html = stamp(html, season, now);
  if (season.name === 'cyber') return html;
  const christmas = season.name === 'christmas';
  const title = christmas ? 'Christmas at Connections Curaçao' : 'Connections Curaçao | Electronics, gifts and more';
  const description = christmas
    ? 'Make their Christmas with phones, laptops, audio, appliances and gift cards from Connections. Shop online or visit Punda and Otrobanda.'
    : 'Find phones, laptops, audio, appliances and more at Connections Curaçao. Shop online or visit our stores in Punda and Otrobanda.';
  const image = 'https://connectionscuracao.net/' + (christmas ? 'img/christmas-share.png' : 'img/campaigns/september-2026/apple-new-era.jpg');
  html = html.replace('class="black-friday-theme cyber-monday-theme"', `class="${christmas ? 'christmas-theme' : ''}"`)
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*("\s*\/?>)/g, `$1${title}$2`)
    .replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*("\s*\/?>)/g, `$1${description}$2`)
    .replace('content="#090909"', `content="${christmas ? '#0b211c' : '#faf8f2'}"`)
    .replaceAll('https://connectionscuracao.net/cybermonday/share.png', image)
    .replace(/  <link rel="stylesheet" href="css\/blackfriday-theme\.css[^\r\n]*\r?\n/, christmas ? '  <link rel="stylesheet" href="/css/christmas-theme.css?v=20261201">\n' : '')
    .replace(/  <script src="js\/blackfriday-(?:countdown|marquee)\.js[^\r\n]*\r?\n/g, '')
    .replace(/<a class="nav-blackfriday"[^>]*>[^<]*<\/a>/g, '')
    .replace('<a href="/cybermonday">Cyber Monday deals</a>', '<a href="#products">Shop the collection</a>');
  html = block(html, 'announcement', '');
  html = block(html, 'hero', christmas ? CHRISTMAS_HERO : REGULAR_HERO);
  html = block(html, 'tape', '');
  // Retire campaign claims, while retaining the store's current catalogue prices.
  html = html.replace('CYBER MONDAY · SAVE XCG 300 ON EVERY SCOOTER', 'YOUR NEXT ISLAND ADVENTURE')
    .replace('Six scooters. XCG 300 off each. From the Trophy at XCG 3,000 to the NVH at XCG 3,799.', 'Explore six scooters for everyday island life. Find your next ride with Premier Automotive.')
    .replace('Original poster. Cyber Monday: Falcon 8 and Fantasy XCG 3,290; Trophy XCG 3,000.', 'Explore the Falcon 8, Trophy and Fantasy. Ask our team for current prices and availability.')
    .replace('Original poster. Cyber Monday: Monkey IV XCG 3,290. Save XCG 300.', 'Meet the Monkey IV. Ask our team for current prices and availability.')
    .replace('Original poster. Cyber Monday: NVH XCG 3,799 and R8 XCG 3,190. Save XCG 300 each.', 'Explore the NVH and R8. Ask our team for current prices and availability.');
  return html;
}
