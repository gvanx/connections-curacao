// Presentation-only retirement. The edge calls this after the campaign deadline;
// current prices, WhatsApp orders, financing and referrals remain unchanged.
export function retireScooterCampaign(html) {
  const title = '150cc Scooters | Connections Curaçao';
  const description = 'Explore six 150cc scooters at Connections Curaçao. Prices from XCG 3,000. Order on WhatsApp or shop the scooter collection online.';
  return html
    .replace('<title>Cyber Monday Scooter Deals | Connections Curaçao</title>', `<title>${title}</title>`)
    .replace(/(<meta property="og:title" content=")Cyber Monday Scooter Deals \| Connections Curaçao("\s*\/?>)/, `$1${title}$2`)
    .replace(/(<meta (?:name|property)="(?:description|og:description)" content=")[^"]*("\s*\/?>)/g, `$1${description}$2`)
    .replace(/\s*<div class="notice">Cyber Monday · Save XCG 300 on every scooter<\/div>/, '')
    .replace('Cyber Monday scooter specials', '150cc scooters for island life')
    .replace('Save XCG 300 on all six 150cc scooters. Pick your ride and order at the Cyber Monday price.', 'Explore six 150cc scooters for everyday island life. Pick your ride and order with our team.')
    .replace('Cyber Monday prices from', 'Prices from')
    .replace('Save XCG 300 · 150cc scooters', '150cc scooters')
    .replace('Six distinct styles. XCG 300 off each one. Tap your favorite to order on WhatsApp, or use Checkout &amp; Pay in our Cyber Monday collection.', 'Six distinct styles. Tap your favorite to order on WhatsApp, or use Checkout &amp; Pay in our scooter collection.')
    .replace('href="/cybermonday#offers">Checkout &amp; Pay in the Cyber Monday collection', 'href="/#cat-motor">Checkout &amp; Pay in the scooter collection')
    .replace(/<p class="scooter-bf-tag">Cyber Monday · Save XCG 300<\/p>/g, '')
    .replace(/<span>Cyber Monday price<\/span>/g, '<span>Price</span>')
    .replace(/<del class="scooter-old-price">[^<]*<\/del>/g, '');
}
