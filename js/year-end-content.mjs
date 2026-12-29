// Every deal opens checkout. Only exact catalog matches also update regular listings.
const offers = [
  { name: 'Galaxy A07', price: 249, originalPrice: 299, image: 'galaxy-a07-model.png' },
  { name: 'Galaxy A17', price: 399, image: 'galaxy-a17-model.png', catalog: 'Galaxy A17' },
  { name: 'Galaxy A37', price: 689, image: 'galaxy-a37-model.png', catalog: 'Galaxy A37 5G' },
  { name: 'Galaxy A57', price: 899, image: 'galaxy-a57-model.png', catalog: 'Galaxy A57 5G' },
  { name: 'Galaxy S25 FE', price: 1049, originalPrice: 1250, image: 'galaxy-s25-fe-model.png', limited: true },
  { name: 'Galaxy S26 FE', price: 1499, image: 'galaxy-s26-fe-model.png', limited: true, catalog: 'Galaxy S26 FE 256GB' },
  { name: 'Galaxy S26 Ultra', price: 2299, image: 'galaxy-s26-ultra-model.png', catalog: 'Galaxy S26 Ultra' },
  { name: 'iPhone 13', price: 649, image: 'hso-iphone-13-midnight.jpg', detail: 'HSO · Second-hand', hsoModel: 'iphone-13', hsoStorage: '128GB' },
  { name: 'iPhone 16', price: 1699, image: 'iphone-16-model.png', catalog: 'iPhone 16' },
  { name: 'iPhone 17', price: 1989, image: 'iphone-17-model.png', catalog: 'iPhone 17' },
  { name: 'iPhone 18 Pro Max', price: 3099, image: 'iphone-18-pro-pair-transparent.png', catalog: 'iPhone 18 Pro Max 256GB' },
  { name: 'Laptop', price: 599, originalPrice: 599, image: 'laptop-catalog.webp', detail: 'Ask us for specs' }
];
const phone = '59996905151';
export const YEAR_END_TERMS = 'Suave purchases and trade-ins use the original price.';
const shareMessage = encodeURIComponent(`Year-End Sale at Connections Curaçao! Phones from XCG 249 and a laptop for XCG 599. OP=OP. ${YEAR_END_TERMS} Call 690 5151. https://trnd.ly/Conn-05`);
const icon = paths => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const call = icon('<path d="M8.2 3.5 10 8l-2.4 2.4a15.7 15.7 0 0 0 6 6L16 14l4.5 1.8a1.8 1.8 0 0 1 1 2l-.5 2.4a2 2 0 0 1-2.2 1.5A19 19 0 0 1 2.3 5.2 2 2 0 0 1 3.8 3l2.4-.5a1.8 1.8 0 0 1 2 1Z"/>');
const bag = icon('<path d="M4 7h16l1 14H3L4 7Z"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>');
const info = icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.2"/>');
const share = icon('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>');

function card({ name, price, image, limited, detail, catalog, hsoModel, hsoStorage, originalPrice }, index) {
  const brand = name.startsWith('Galaxy') ? 'Samsung' : name.startsWith('iPhone') ? 'Apple' : 'Laptops';
  const amount = price.toLocaleString('en-US');
  const label = catalog || (hsoModel ? name + ' HSO' : name);
  const source = catalog ? ` data-catalog-name="${catalog}"`
    : hsoModel ? ` data-hso-model="${hsoModel}" data-hso-storage="${hsoStorage}"`
    : originalPrice ? ` data-original-price="${originalPrice}"` : '';
  return `<article class="ye-card" data-offer-name="${name}" data-offer-price="${price}" data-brand="${brand}"${source}>
    <div class="ye-photo">
      ${limited ? '<span class="ye-limited">Limited stock</span>' : ''}
      <img src="/img/products/${image}" alt="" loading="${index < 4 ? 'eager' : 'lazy'}" decoding="async">
    </div>
    <div class="ye-info">
      <p class="ye-brand">${detail || brand}</p>
      <h3>${name}</h3>
      <p class="ye-price"><small>XCG</small> ${amount}</p>
      <button type="button" class="ye-buy" aria-describedby="ye-terms" aria-haspopup="dialog" aria-label="Buy now — ${label} at XCG ${amount}" disabled>${bag} Buy now</button>
    </div>
  </article>`;
}

export const YEAR_END_HERO = `<section id="hero" aria-labelledby="home-year-end-title">
  <img class="ye-scene" src="/img/year-end-willemstad.webp" alt="" width="2020" height="778" fetchpriority="high">
  <div class="container ye-copy">
    <p class="ye-kicker"><strong>OP=OP</strong> While stocks last</p>
    <h1 id="home-year-end-title">Year-End <em>Sale</em></h1>
    <p class="ye-lede">Phones from <strong>XCG 249</strong> and a laptop for <strong>XCG 599</strong>.<br>Find us in Punda &amp; Otrobanda.</p>
    <div class="ye-actions">
      <a class="ye-shop" href="#year-end">View all ${offers.length} deals ${icon('<path d="M12 4v16m-7-7 7 7 7-7"/>')}</a>
      <a class="ye-call" href="tel:+${phone}">${call} Call 690 5151</a>
    </div>
  </div>
</section>`;

export const YEAR_END_DEALS = `<script src="/js/hso-stock.js?v=2026-11-25-hso-50pct" defer></script>
<section id="year-end" aria-labelledby="ye-title">
  <div class="container">
    <div class="ye-heading">
      <h2 id="ye-title">Year-end specials</h2>
      <div class="ye-filters" role="group" aria-label="Filter year-end specials" hidden>
        ${['All', 'Samsung', 'Apple', 'Laptops'].map(group => `<button type="button" data-filter="${group}" aria-pressed="${group === 'All'}">${group}</button>`).join('')}
      </div>
    </div>
    <p class="ye-terms" id="ye-terms">${info} <strong>${YEAR_END_TERMS}</strong></p>
    <noscript>Enable JavaScript to check out online or call <a href="tel:+${phone}">690 5151</a> to order.</noscript>
    <div class="ye-grid">${offers.map(card).join('\n')}</div>
    <div class="ye-foot">
      <p>OP=OP · Call <a href="tel:+${phone}">690 5151</a> to confirm availability.</p>
      <a href="https://wa.me/?text=${shareMessage}" class="ye-share">${share} Share sale on WhatsApp</a>
    </div>
  </div>
</section>`;
