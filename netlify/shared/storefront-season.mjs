import { CHRISTMAS_HERO } from '../../js/christmas-content.mjs';
import { YEAR_END_HERO, YEAR_END_DEALS, YEAR_END_TERMS } from '../../js/year-end-content.mjs';

export const CHRISTMAS_START = Date.parse('2026-12-01T00:00:00-04:00');
export const YEAR_END_START = Date.parse('2026-12-29T00:00:00-04:00');
export const YEAR_END_END = Date.parse('2027-01-01T00:00:00-04:00');

export function storefrontSeason(now = Date.now()) {
  if (now < CHRISTMAS_START) return { name: 'cyber', expiresAt: CHRISTMAS_START };
  if (now < YEAR_END_START) return { name: 'christmas', expiresAt: YEAR_END_START };
  if (now < YEAR_END_END) return { name: 'year-end', expiresAt: YEAR_END_END };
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

const themes = {
  christmas: {
    title: 'Christmas at Connections Curaçao',
    description: 'Make their Christmas with phones, laptops, audio, appliances and gift cards from Connections. Shop online or visit Punda and Otrobanda.',
    image: 'img/christmas-share.png', color: '#0b211c', css: 'christmas-theme.css?v=20261201',
    hero: CHRISTMAS_HERO
  },
  'year-end': {
    title: 'Year-End Sale | Connections Curaçao',
    description: 'Year-End Sale in Punda and Otrobanda. Galaxy A07 for XCG 249, iPhone 17 for XCG 1,989 and a laptop for XCG 599. OP=OP. Call 690 5151.',
    image: 'img/year-end-willemstad.webp', color: '#040724', css: 'year-end-theme.css?v=20261229-pricing',
    hero: YEAR_END_HERO, deals: YEAR_END_DEALS,
    nav: '<a class="ye-nav" href="#year-end">Year-End Sale</a>'
  },
  regular: {
    title: 'Connections Curaçao | Electronics, gifts and more',
    description: 'Find phones, laptops, audio, appliances and more at Connections Curaçao. Shop online or visit our stores in Punda and Otrobanda.',
    image: 'img/campaigns/september-2026/apple-new-era.jpg', color: '#faf8f2',
    hero: REGULAR_HERO
  }
};

export function renderStorefront(html, now = Date.now()) {
  if (!html.includes('data-storefront-season=')) return html;
  const season = storefrontSeason(now);
  html = stamp(html, season, now);
  if (season.name === 'cyber') return html;
  const { title, description, image, color, css, hero, deals = '', nav = '' } = themes[season.name];
  const stylesheet = css ? `  <link rel="stylesheet" href="/css/${css}">\n` : '';
  html = html.replace('class="black-friday-theme cyber-monday-theme"', `class="${css ? season.name + '-theme' : ''}"`)
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*("\s*\/?>)/g, `$1${title}$2`)
    .replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*("\s*\/?>)/g, `$1${description}$2`)
    .replace('content="#090909"', `content="${color}"`)
    .replaceAll('https://connectionscuracao.net/cybermonday/share.png', 'https://connectionscuracao.net/' + image)
    .replace(/  <link rel="stylesheet" href="css\/blackfriday-theme\.css[^\r\n]*\r?\n/, stylesheet)
    .replace(/  <script src="js\/blackfriday-(?:countdown|marquee)\.js[^\r\n]*\r?\n/g, '')
    .replace(/<a class="nav-blackfriday"[^>]*>[^<]*<\/a>/g, nav)
    .replace('<a href="/cybermonday">Cyber Monday deals</a>', nav || '<a href="#products">Shop the collection</a>');
  html = block(html, 'announcement', '');
  html = block(html, 'hero', hero);
  html = block(html, 'tape', deals);
  if (season.name === 'year-end') {
    html = html.replace('A little more flexibility for your next upgrade.', YEAR_END_TERMS)
      .replace('Trade in your old device and get store credit towards a new purchase.',
        'Apply your trade-in credit toward the original price of your new device.');
  }
  // Retire campaign claims, while retaining the store's current catalogue prices.
  html = html.replace('CYBER MONDAY · SAVE XCG 300 ON EVERY SCOOTER', 'YOUR NEXT ISLAND ADVENTURE')
    .replace('Six scooters. XCG 300 off each. From the Trophy at XCG 3,000 to the NVH at XCG 3,799.', 'Explore six scooters for everyday island life. Find your next ride with Premier Automotive.')
    .replace('Original poster. Cyber Monday: Falcon 8 and Fantasy XCG 3,290; Trophy XCG 3,000.', 'Explore the Falcon 8, Trophy and Fantasy. Ask our team for current prices and availability.')
    .replace('Original poster. Cyber Monday: Monkey IV XCG 3,290. Save XCG 300.', 'Meet the Monkey IV. Ask our team for current prices and availability.')
    .replace('Original poster. Cyber Monday: NVH XCG 3,799 and R8 XCG 3,190. Save XCG 300 each.', 'Explore the NVH and R8. Ask our team for current prices and availability.');
  return html;
}
