/* ============================================
       NAVIGATION JS
       ============================================ */
    (() => {
      const nav = document.getElementById('nav');
      const hamburger = nav.querySelector('.nav-hamburger');
      const mobileLinks = nav.querySelectorAll('.nav-mobile-menu a');

      // Scroll: add/remove nav-scrolled class
      let ticking = false;
      window.addEventListener('scroll', () => {
        if (!ticking) {
          requestAnimationFrame(() => {
            nav.classList.toggle('nav-scrolled', window.scrollY > 50);
            ticking = false;
          });
          ticking = true;
        }
      }, { passive: true });

      // Hamburger toggle
      hamburger.addEventListener('click', () => {
        nav.classList.toggle('menu-open');
        hamburger.setAttribute('aria-expanded', String(nav.classList.contains('menu-open')));
        document.body.style.overflow = nav.classList.contains('menu-open') ? 'hidden' : '';
      });

      // Close mobile menu on link click
      mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
          nav.classList.remove('menu-open');
          hamburger.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
        });
      });

      // Close mobile menu on Escape key
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('menu-open')) {
          nav.classList.remove('menu-open');
          hamburger.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
        }
      });
    })();

    /* ============================================
       FADE-IN OBSERVER
       ============================================ */
    const fadeObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.fade-in').forEach(el => fadeObserver.observe(el));

    /* ============================================
       PRODUCT DATA LOADING & RENDERING
       ============================================ */
    const CATEGORY_ICONS = {
      apple: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5"></rect><line x1="10" y1="5.5" x2="14" y2="5.5"></line><line x1="11" y1="18.5" x2="13" y2="18.5"></line></svg>`,
      samsung: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"></rect><line x1="9.5" y1="5.5" x2="14.5" y2="5.5"></line><circle cx="12" cy="18.5" r="1"></circle></svg>`,
      phones: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"></rect><circle cx="12" cy="5.5" r=".5"></circle><path d="M10 18.5h4"></path></svg>`,
      tvs: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2"></rect><line x1="9" y1="21" x2="15" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`,
      laptops: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="10" rx="1.8"></rect><path d="M3 18h18"></path><path d="M8 18h8"></path></svg>`,
      acs: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18"></path><path d="M4.5 7.5l15 9"></path><path d="M19.5 7.5l-15 9"></path><circle cx="12" cy="12" r="2.4"></circle></svg>`,
      motor: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.5" cy="16.5" r="2.5"></circle><circle cx="17.5" cy="16.5" r="2.5"></circle><path d="M9 16.5h5l2-4h2.5"></path><path d="M7.5 12.5h4l1.2 2"></path><path d="M13 10h2.5"></path></svg>`,
      appliances: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"></rect><line x1="4" y1="11" x2="20" y2="11"></line></svg>`,
      giftcards: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="15" rx="2"></rect><path d="M3 11h18M12 6v15"></path><path d="M12 6C7 6 7 1 10 3l2 3c5 0 5-5 2-3l-2 3"></path></svg>`,
      other:   `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect></svg>`
    };

    const CATEGORY_META = {
      apple:   { name: 'Apple',           icon: CATEGORY_ICONS.apple, gradient: 'linear-gradient(135deg, #1a1a4e, #4b2ca0)' },
      samsung: { name: 'Samsung',         icon: CATEGORY_ICONS.samsung, gradient: 'linear-gradient(135deg, #0a1628, #1a3a6e)' },
      phones:  { name: 'Other Phones',    icon: CATEGORY_ICONS.phones, gradient: 'linear-gradient(135deg, #173b35, #356d60)' },
      tvs:     { name: 'Televisions',     icon: CATEGORY_ICONS.tvs, gradient: 'linear-gradient(135deg, #1a1a1a, #3a3a3a)' },
      laptops: { name: 'Laptops',         icon: CATEGORY_ICONS.laptops, gradient: 'linear-gradient(135deg, #1a2a1a, #2a4a3a)' },
      acs:     { name: 'Air Conditioning', icon: CATEGORY_ICONS.acs, gradient: 'linear-gradient(135deg, #0a2a3a, #1a4a5e)' },
      motor:   { name: 'Scooters & motorcycles',     icon: CATEGORY_ICONS.motor, gradient: 'linear-gradient(135deg, #2a1a0a, #5a3a1a)' },
      appliances: { name: 'Appliances',     icon: CATEGORY_ICONS.appliances, gradient: 'linear-gradient(135deg, #2a1a3a, #4a2a5e)' },
      giftcards: { name: 'Apple Gift Cards', icon: CATEGORY_ICONS.giftcards, gradient: 'linear-gradient(135deg, #173b4a, #4a7067)' },
      other:   { name: 'Other',           icon: CATEGORY_ICONS.other, gradient: 'linear-gradient(135deg, #2a2a3a, #4a4a5e)' }
    };

    const CATEGORY_ORDER = ['apple', 'samsung', 'phones', 'tvs', 'laptops', 'acs', 'appliances', 'motor', 'other', 'giftcards'];
    const PRODUCTS_DATA_VERSION = '2026-12-25-s26fe-price';
    const { isNewArrival, isBackInStock, nextChangeAt } = NewArrivals;

    function waLink(name, price) {
      const msg = `Hi, I'm interested in the ${name} (${formatPrice(price)})`;
      return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    }

    function escapeHtml(value) {
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    /* Active badge: optional plain-text activeNote overrides the default note. */
    const DEFAULT_ACTIVE_NOTE = 'New & sealed. Apple warranty is already running — phone carries a 1-year warranty with Connections.';
    const DEFAULT_ACTIVE_NOTE_HTML = 'New &amp; sealed. Apple warranty is already running — phone carries a <strong>1-year warranty with Connections</strong>.';
    const ACTIVE_INFO_ICON = '<svg class="ui-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" style="display:inline-block;vertical-align:-.125em;flex-shrink:0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7h.01"/></svg>';

    function activeBadgeAndNote(p) {
      if (!p || p.suffix !== 'Active') return { badge: '', note: '' };
      const custom = typeof p.activeNote === 'string' && p.activeNote.trim() ? p.activeNote.trim() : '';
      const title = escapeHtml(custom || DEFAULT_ACTIVE_NOTE);
      const noteHtml = custom ? escapeHtml(custom) : DEFAULT_ACTIVE_NOTE_HTML;
      return {
        badge: `<span class="badge-active" role="button" tabindex="0" title="${title}">Active ${ACTIVE_INFO_ICON}</span>`,
        note: `<div class="active-note" hidden>${noteHtml}</div>`
      };
    }

    function hsoDetailsUrl(product) {
      if (typeof HSOCatalog !== 'undefined') return HSOCatalog.detailsUrl(product);
      // Keep managed phones out of generic checkout if the selector helper cannot load.
      return product.suffix === 'HSO' && product.hsoModel ? '/hso/' : '';
    }

    function hsoLinkHTML(url, content, label) {
      return url ? `<a class="hso-product-link" href="${escapeHtml(url)}"${label ? ` aria-label="${escapeHtml(label)}"` : ''}>${content}</a>` : content;
    }

    function hsoActionHTML(product, url, small) {
      const css = small ? 'btn-whatsapp-sm' : 'btn-whatsapp';
      return product.soldOut === true
        ? `<button type="button" class="${css}" disabled>Sold out</button>`
        : `<a class="${css}" href="${escapeHtml(url)}">Choose your device</a>`;
    }

    function productImageSrc(product) {
      if (!product.image) return '';
      if (product.image.startsWith('/') || product.image.startsWith('https://')) return product.image;
      const requested = product.image.replace(/\.jpe?g$/i, '.png');
      const overrides = { 'tv-generic.png': 'tv-catalog.webp', 'laptop-generic.png': 'laptop-catalog.webp', 'ac-generic.png': 'ac-catalog.webp', 'iphone-16-plus-model.png': 'iphone-16-plus-model.jpg' };
      return 'img/products/' + (overrides[requested] || requested);
    }

    const GENERIC_IMAGE_FILES = new Set([
      'appliance-generic.png',
      'tablet-generic.png'
    ]);

    function productBrand(product) {
      const text = `${product.name || ''} ${product.spec || ''}`.toLowerCase();
      const brands = ['Midea', 'Premier', 'Blaupunkt', 'Samsung', 'Redmi', 'Fujifilm', 'Hisense', 'Skytech', 'Amazon', 'Lenovo', 'HP', 'Ninja', 'Frigidaire', 'San-Den', 'Oster', 'Toshiba'];
      return brands.find(brand => text.includes(brand.toLowerCase())) || CATEGORY_META[product.category]?.name || 'Connections';
    }

    function productType(product) {
      if (typeof product.type === 'string' && product.type.trim()) return product.type.trim();
      if (/macbook/i.test(product.name)) return 'Laptop';
      const labels = {
        phones: 'Phone',
        tvs: 'Television',
        laptops: 'Laptop',
        acs: 'Climate',
        appliances: 'Home appliance',
        other: 'Essential',
        motor: '150cc collection'
      };
      return labels[product.category] || 'Technology';
    }

    function productVisualHTML(product, fullName) {
      const filename = (product.image || '').replace(/\.jpe?g$/i, '.png');
      if (product.image && !product.imageUnavailable && !GENERIC_IMAGE_FILES.has(filename)) {
        return `<img src="${escapeHtml(productImageSrc(product))}" alt="${escapeHtml(fullName + (product.imagePlaceholder ? ' — illustration' : ''))}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
      }
      const mark = ({ tvs: 'TV', laptops: 'PC', acs: '°', appliances: '+' })[product.category] || '•';
      return `<div class="model-art" data-category="${escapeHtml(product.category)}" data-mark="${mark}" role="img" aria-label="${escapeHtml(fullName)}">
        <span class="model-art-brand">${escapeHtml(productBrand(product))}</span>
        <span class="model-art-type">${escapeHtml(productType(product))}</span>
        <strong class="model-art-name">${escapeHtml(product.blackFridayAppliance === true && product.sku ? product.sku : fullName)}</strong>
      </div>`;
    }

    function productSpecificationsHTML(product) {
      const specs = product.specifications;
      if (!specs || typeof specs !== 'object' || Array.isArray(specs)) return '';
      const entries = Object.entries(specs).filter(([, value]) => value !== null && value !== undefined && value !== '');
      if (!entries.length) return '';
      return `<details class="product-details">
        <summary>Full specifications</summary>
        <dl>${entries.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>
      </details>`;
    }

    function isPricePending(product) {
      return product.pricePending === true && !(Number.isFinite(product.price) && product.price > 0);
    }

    function isInStoreSpecial(product) {
      return product.inStoreSpecial === true && product.price == null;
    }

    // Only the price before this sale is eligible for Suave. The catalog's
    // historical oldPrice can refer to a different promotion.
    function yearEndPriceAttribute(product) {
      return Number.isFinite(product.yearEndOriginalPrice)
        ? ` data-original-price="${product.yearEndOriginalPrice}"` : '';
    }

    function productPriceHTML(product, oldPriceHtml) {
      if (GiftCards.isGiftCard(product) && !product.price) {
        return '<span class="price-pending">' + (product.giftCardStatus === 'loading' ? 'Checking price…' : 'Check current price') + '</span>';
      }
      if (isInStoreSpecial(product)) return 'In-store special';
      if (isPricePending(product)) return '<span class="price-pending">Price coming soon</span>';
      return product.price ? (product.hsoPriceFrom ? 'From ' : '') + formatPrice(product.price) + oldPriceHtml : product.hsoCatalogKey ? 'Ask for price' : 'Ask in store';
    }

    function productInquiryMessage(product, fullName) {
      if (isInStoreSpecial(product)) {
        return "Hi, I'm interested in the in-store special for " + fullName + '. Please send me the details and availability.';
      }
      return "Hi, I'm interested in the " + fullName + (isPricePending(product)
        ? '. Please send me the price and details.'
        : '. Is it available?');
    }

    function giftCardActionHTML(product, small) {
      const css = small ? 'btn-whatsapp-sm' : 'btn-whatsapp';
      if (product.giftCardStatus === 'available') {
        return `<a class="${css}" href="${GiftCards.purchaseUrl(product)}" aria-label="Buy ${escapeHtml(product.name)}">Buy now <svg class="ui-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" style="display:inline-block;vertical-align:-.125em;flex-shrink:0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14"/></svg></a>`;
      }
      if (product.giftCardStatus === 'sold-out' || product.giftCardStatus === 'loading') {
        return `<button type="button" class="${css} gift-card-disabled" disabled>${product.giftCardStatus === 'sold-out' ? 'Sold out' : 'Checking stock…'}</button>`;
      }
      return `<a class="${css}" href="${GiftCards.STORE_URL}#Apple">View gift-card store <svg class="ui-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" style="display:inline-block;vertical-align:-.125em;flex-shrink:0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14"/></svg></a>`;
    }

    function giftCardNoteHTML() {
      return '<p class="gift-card-note">For US Apple accounts. Card values are in US dollars; prices below are in XCG. Buy online with Sentoo, then receive your code via WhatsApp after payment verification.</p>';
    }

    /* ---- Category Grid ---- */
    function renderCategories(products) {
      const container = document.querySelector('#categories .container');
      const grouped = {};
      CATEGORY_ORDER.forEach(c => grouped[c] = 0);
      CATEGORY_ORDER.forEach(cat => { grouped[cat] = products.filter(p => matchesCategory(p, cat)).length; });

      let html = "<div class=\"category-heading\"><h2>What are you looking for?</h2><a href=\"#products\">Browse the collection <svg class=\"ui-icon\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" style=\"display:inline-block;vertical-align:-.125em;flex-shrink:0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 12h16m-7-7 7 7-7 7\"/></svg></a></div>";
      html += '<div class="categories-grid fade-in">';

      CATEGORY_ORDER.forEach(cat => {
        const meta = CATEGORY_META[cat];
        html += `
          <button type="button" class="category-card" data-target="cat-${cat}" aria-label="Browse ${meta.name}">
            <div class="cat-icon">${meta.icon}</div>
            <div class="cat-name">${meta.name}</div>
            <div class="cat-count">${grouped[cat]} product${grouped[cat] !== 1 ? 's' : ''}</div>
          </button>`;
      });

      html += '</div>';
      container.innerHTML = html;

      // Click a category card → filter to that category + scroll to products
      container.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', () => {
          const cat = card.dataset.target.replace(/^cat-/, '');
          resetFilters();
          const pill = document.querySelector(`.pf-pill[data-cat="${cat}"]`);
          if (pill) {
            pill.click();
            const products = document.getElementById('products');
            if (products) products.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            const target = document.getElementById(card.dataset.target);
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });

      // Observe new fade-in elements
      container.querySelectorAll('.fade-in').forEach(el => fadeObserver.observe(el));
    }

    /* ---- Deals Carousel ---- */
    /* Sale ribbon + strikethrough old price (opt-in via product.oldPrice) */
    function saleInfo(p) {
      const onSale = p.price && p.oldPrice && p.oldPrice > p.price;
      const pct = onSale ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
      return {
        ribbon: onSale ? `<span class="badge-sale">-${pct}%</span>` : '',
        oldPriceHtml: onSale ? ` <span class="old-price">${formatPrice(p.oldPrice)}</span>` : ''
      };
    }

    function cyberMondayActive() {
      // The edge-selected season is authoritative, even with a mis-set visitor clock.
      const season = document.body?.dataset?.storefrontSeason || document.body?.getAttribute?.('data-storefront-season');
      if (['cyber', 'christmas', 'year-end', 'regular'].includes(season)) return season === 'cyber';
      return Date.now() < Date.parse('2026-12-01T00:00:00-04:00');
    }

    function isCampaignCategory(category) {
      return ['blackfriday', 'blackfriday-electronics', 'blackfriday-appliances'].includes(category);
    }

    function currentProductCategory(category) {
      return isCampaignCategory(category) && !cyberMondayActive() ? 'all' : category;
    }

    function productStatusBadge(p) {
      const campaign = cyberMondayActive() && p.blackFriday === true ? '<span class="badge-black-friday">Cyber Monday</span>' : '';
      if (isBackInStock(p)) return campaign + '<span class="badge-back-in-stock">Back in Stock</span>';
      return campaign + (isNewArrival(p) ? '<span class="badge-new-arrival">New Arrival</span>' : '');
    }

    function hasBlackFridayTheme() {
      return cyberMondayActive() && document.body?.classList?.contains?.('black-friday-theme') === true;
    }

    function renderBlackFridaySpotlight(products) {
      if (!hasBlackFridayTheme()) return;
      const container = document.getElementById('bf-home-spotlight');
      if (!container) return;
      const offer = products.map(HSOAvailability.campaignProduct).filter(p => p.blackFriday === true && !p.inquiryOnly && p.soldOut !== true &&
        !GiftCards.isGiftCard(p) && Number.isFinite(p.price) && p.price > 0)
        .sort((a, b) => Number(b.category === 'acs') - Number(a.category === 'acs') || a.price - b.price)[0];
      container.innerHTML = offer
        ? productCardHTML(offer).replace('loading="lazy"', 'loading="eager" fetchpriority="high"')
        : '<div class="bf-spotlight-fallback"><p class="eyebrow">CYBER MONDAY PICKS</p><h2>Your next deal is on the way.</h2><p>Browse the store for more options.</p><a class="btn-primary" href="#products">Shop all products</a></div>';
      attachOrderButtons(container);
    }

    function renderDeals(products) {
      const campaign = hasBlackFridayTheme();
      renderBlackFridaySpotlight(products);
      const featured = (campaign ? products.map(HSOAvailability.campaignProduct) : products).filter(p => campaign ? p.blackFriday === true && p.soldOut !== true : p.featured);
      if (campaign) featured.sort((a, b) => Number(b.category === 'acs') - Number(a.category === 'acs') || (a.price || Infinity) - (b.price || Infinity));
      const container = document.querySelector('#deals .container');
      if (!featured.length) { container.innerHTML = ''; return; }
      let html = campaign
        ? '<div class="section-heading"><div><p class="eyebrow">CYBER MONDAY PICKS</p><h2>The deals start here.</h2></div><a class="text-link" href="/cybermonday">View all Cyber Monday deals</a></div>'
        : "<div class=\"section-heading\"><div><p class=\"eyebrow\">Find your next upgrade</p><h2>Good finds at Connections.</h2></div><a class=\"text-link\" href=\"#products\">Shop the collection <svg class=\"ui-icon\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" style=\"display:inline-block;vertical-align:-.125em;flex-shrink:0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 19 19 5M5 5h14v14\"/></svg></a></div>";
      html += '<div class="deals-wrapper fade-in">';

      // Arrow buttons
      html += `<button class="deals-arrow deals-arrow--left" aria-label="Scroll left">
        <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>`;
      html += `<button class="deals-arrow deals-arrow--right" aria-label="Scroll right">
        <svg viewBox="0 0 24 24"><polyline points="9 6 15 12 9 18"></polyline></svg>
      </button>`;

      html += '<div class="deals-track">';

      featured.forEach(p => {
        const fullName = p.name + (p.suffix ? ' ' + p.suffix : '');
        const hsoUrl = hsoDetailsUrl(p);
        const hsoBadge = p.suffix === 'HSO' ? '<span class="badge-hso">HSO</span>' : '';
        const { badge: activeBadge, note: activeNote } = activeBadgeAndNote(p);
        const productVisual = productVisualHTML(p, fullName);
        const encodedName = encodeURIComponent(fullName);
        const { ribbon, oldPriceHtml } = saleInfo(p);
        const limitedBadge = p.limited === true ? "<span class=\"badge-limited\" role=\"button\" tabindex=\"0\" title=\"Limited stock. Price rises once this batch sells out.\"><svg class=\"ui-icon\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" style=\"display:inline-block;vertical-align:-.125em;flex-shrink:0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m13 2-9 12h7l-1 8 10-12h-7Z\"/></svg> Limited supply</span>" : '';
        const limitedNote = p.limited === true ? "<div class=\"limited-note\" hidden><svg class=\"ui-icon\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" style=\"display:inline-block;vertical-align:-.125em;flex-shrink:0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m13 2-9 12h7l-1 8 10-12h-7Z\"/></svg> <strong>Limited stock.</strong> Price rises once this batch sells out — grab it now.</div>" : '';
        const arrivalBadge = productStatusBadge(p);
        const corner = (arrivalBadge || ribbon || limitedBadge) ? `<div class="card-ribbons">${arrivalBadge}${ribbon}${limitedBadge}</div>` : '';
        html += `
          <div class="deal-card">
            ${corner}
            <div class="deal-img">
              ${hsoLinkHTML(hsoUrl, productVisual, 'View available ' + fullName + ' devices')}
            </div>
            <div class="deal-body">
              <div class="deal-name">${hsoLinkHTML(hsoUrl, escapeHtml(p.name) + hsoBadge)}${activeBadge}${p.suffix && !['HSO', 'Active'].includes(p.suffix) ? ' <span class="product-suffix">' + escapeHtml(p.suffix) + '</span>' : ''}</div>
              ${activeNote}${limitedNote}
              ${p.spec ? `<div class="product-spec">${escapeHtml(p.spec)}</div>` : ''}
              ${productSpecificationsHTML(p)}
              <div class="deal-price">${productPriceHTML(p, oldPriceHtml)}</div>
              ${hsoUrl ? hsoActionHTML(p, hsoUrl, false) : GiftCards.isGiftCard(p) ? giftCardActionHTML(p, false) : p.price && !p.inquiryOnly && !isPricePending(p) ? `<button type="button" class="btn-whatsapp js-order-btn" data-product-name="${encodedName}" data-product-price="${p.price}"${yearEndPriceAttribute(p)}>
                ${WA_ICON} Checkout &amp; Pay
              </button>` : `<a class="btn-whatsapp" href="${p.landingPage || ('https://wa.me/' + (p.contactNumber || WA_NUMBER) + '?text=' + encodeURIComponent(productInquiryMessage(p, fullName)))}" ${p.landingPage ? '' : 'target="_blank" rel="noopener"'}>
                ${WA_ICON} ${p.landingPage ? 'View Details' : isPricePending(p) ? 'Ask for details' : escapeHtml(p.inquiryLabel || 'Ask availability')}
              </a>`}
            </div>
          </div>`;
      });

      html += '</div></div>';
      container.innerHTML = html;

      // Arrow scroll logic
      const track = container.querySelector('.deals-track');
      const leftBtn = container.querySelector('.deals-arrow--left');
      const rightBtn = container.querySelector('.deals-arrow--right');
      const scrollAmt = 300;

      leftBtn.addEventListener('click', () => {
        track.scrollBy({ left: -scrollAmt, behavior: 'smooth' });
      });
      rightBtn.addEventListener('click', () => {
        track.scrollBy({ left: scrollAmt, behavior: 'smooth' });
      });

      attachOrderButtons(container);
      container.querySelectorAll('.fade-in').forEach(el => fadeObserver.observe(el));
    }

    /* ---- Single product card markup (shared by grouped + filtered views) ---- */
    function productCardHTML(p) {
      const fullName = p.name + (p.suffix ? ' ' + p.suffix : '');
      const hsoUrl = hsoDetailsUrl(p);
      const hsoBadge = p.suffix === 'HSO' ? '<span class="badge-hso">HSO</span>' : '';
      const { badge: activeBadge, note: activeNote } = activeBadgeAndNote(p);
      const productVisual = productVisualHTML(p, fullName);
      const encodedName = encodeURIComponent(fullName);
      const { ribbon, oldPriceHtml } = saleInfo(p);
      const limitedBadge = p.limited === true ? "<span class=\"badge-limited\" role=\"button\" tabindex=\"0\" title=\"Limited stock. Price rises once this batch sells out.\"><svg class=\"ui-icon\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" style=\"display:inline-block;vertical-align:-.125em;flex-shrink:0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m13 2-9 12h7l-1 8 10-12h-7Z\"/></svg> Limited supply</span>" : '';
      const limitedNote = p.limited === true ? "<div class=\"limited-note\" hidden><svg class=\"ui-icon\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" style=\"display:inline-block;vertical-align:-.125em;flex-shrink:0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m13 2-9 12h7l-1 8 10-12h-7Z\"/></svg> <strong>Limited stock.</strong> Price rises once this batch sells out — grab it now.</div>" : '';
      const arrivalBadge = productStatusBadge(p);
      const corner = (arrivalBadge || ribbon || limitedBadge) ? `<div class="card-ribbons">${arrivalBadge}${ribbon}${limitedBadge}</div>` : '';
      return `
        <div class="product-card">
          ${corner}
          <div class="product-img">
            ${hsoLinkHTML(hsoUrl, productVisual, 'View available ' + fullName + ' devices')}
          </div>
          <div class="product-body">
            <div class="product-name">${hsoLinkHTML(hsoUrl, escapeHtml(p.name) + hsoBadge)}${activeBadge}${p.suffix && !['HSO', 'Active'].includes(p.suffix) ? ' <span class="product-suffix">' + escapeHtml(p.suffix) + '</span>' : ''}</div>
            ${activeNote}${limitedNote}
            ${p.spec ? `<div class="product-spec">${escapeHtml(p.spec)}</div>` : ''}
            ${productSpecificationsHTML(p)}
            <div class="product-price">${productPriceHTML(p, oldPriceHtml)}</div>
            ${hsoUrl ? hsoActionHTML(p, hsoUrl, true) : GiftCards.isGiftCard(p) ? giftCardActionHTML(p, true) : p.price && !p.inquiryOnly && !isPricePending(p) ? `<button type="button" class="btn-whatsapp-sm js-order-btn" data-product-name="${encodedName}" data-product-price="${p.price}"${yearEndPriceAttribute(p)}>
              ${WA_ICON} Checkout &amp; Pay
            </button>` : `<a class="btn-whatsapp-sm" href="${p.landingPage || ('https://wa.me/' + (p.contactNumber || WA_NUMBER) + '?text=' + encodeURIComponent(productInquiryMessage(p, fullName)))}" ${p.landingPage ? '' : 'target="_blank" rel="noopener"'}>
              ${WA_ICON} ${p.landingPage ? 'View Details' : isPricePending(p) ? 'Ask for details' : escapeHtml(p.inquiryLabel || 'Ask availability')}
            </a>`}
          </div>
        </div>`;
    }

    /* ---- Product Sections (grouped by category, or flat when filtering) ---- */
    function renderProducts(products, opts) {
      opts = opts || {};
      const container = document.querySelector('#product-results');
      let html = '';

      if (opts.flat) {
        if (!products.length) {
          html = `<div class="pf-empty">
            <div class="pf-empty-emoji"><svg class="ui-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" style="display:inline-block;vertical-align:-.125em;flex-shrink:0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 7 7"/></svg></div>
            <div>No products match your search.</div>
            <button type="button" id="pf-reset">Clear filters</button>
          </div>`;
        } else {
          const resultCount = products.length === 1 ? '1 result' : `${products.length} results`;
          const campaignLabel = { 'new-arrivals': 'New Arrivals', blackfriday: 'Cyber Monday', 'blackfriday-electronics': 'Cyber Monday Electronics', 'blackfriday-appliances': 'Cyber Monday Appliances' }[currentProductCategory(filterState.category)];
          const label = campaignLabel ? `${campaignLabel} · ${resultCount}` : resultCount;
          html = `<div class="product-section">
            <h2 class="results-title">${label}</h2>
            ${filterState.category === 'giftcards' ? giftCardNoteHTML() : ''}
            ${filterState.category === 'blackfriday-appliances' && filterState.sort === 'featured'
              ? applianceGroupsHTML(products)
              : `<div class="product-grid">${products.map(productCardHTML).join('')}</div>`}
          </div>`;
        }
      } else {
        const grouped = {};
        CATEGORY_ORDER.forEach(c => grouped[c] = []);
        products.forEach(p => { if (grouped[p.category]) grouped[p.category].push(p); });

        CATEGORY_ORDER.forEach(cat => {
          const items = grouped[cat];
          if (!items.length) return;
          const meta = CATEGORY_META[cat];
          html += `<div id="cat-${cat}" class="product-section">`;
          html += `<h2 class="section-title">${meta.name}</h2>`;
          if (cat === 'giftcards') html += giftCardNoteHTML();
          html += `<div class="product-grid">${items.map(productCardHTML).join('')}</div>`;
          html += '</div>';
        });
      }

      container.innerHTML = html;
      attachOrderButtons(container);
      const reset = container.querySelector('#pf-reset');
      if (reset) reset.addEventListener('click', resetFilters);
      container.querySelectorAll('.fade-in').forEach(el => fadeObserver.observe(el));
    }

    function applianceGroupsHTML(products) {
      const groups = { 'personal-care': 'Personal care', kitchen: 'Kitchen essentials', cooling: 'Fans & air conditioning', televisions: 'Televisions' };
      return Object.entries(groups).map(([key, label]) => {
        const items = products.filter(p => p.applianceGroup === key);
        if (key === 'televisions' || key === 'cooling') items.sort((a, b) => a.price - b.price);
        return items.length ? `<section class="product-section" aria-label="${label}"><h3 class="section-title">${label}</h3><div class="product-grid">${items.map(productCardHTML).join('')}</div></section>` : '';
      }).join('') + (products.some(p => !groups[p.applianceGroup])
        ? `<div class="product-grid">${products.filter(p => !groups[p.applianceGroup]).map(productCardHTML).join('')}</div>` : '');
    }

    /* ---- Search / filter / sort toolbar ---- */
    // A failed optional helper must not expose unverified phones or break ordinary shopping.
    const HSOAvailability = typeof HSOCatalog !== 'undefined' ? HSOCatalog : {
      isManaged: product => !!product && product.suffix === 'HSO' && !!product.hsoModel,
      projectCatalog: products => products.filter(product => product.suffix !== 'HSO'),
      campaignProduct: product => product,
      fetchInventory: async () => null
    };
    let ALL_PRODUCTS = [], BASE_PRODUCTS = [], hsoInventory = null;
    let hsoRequestPending = false;
    function syncLiveFilterCounts() {
      const total = document.querySelector('.pf-pill-blackfriday .pf-pill-total');
      if (total) total.textContent = cyberMondayActive() ? ALL_PRODUCTS.filter(product => product.blackFriday === true).length : 0;
      const electronics = document.querySelector('.pf-pill-electronics .pf-pill-total');
      if (electronics) electronics.textContent = ALL_PRODUCTS.filter(product => matchesCategory(product, 'blackfriday-electronics')).length;
      const appliances = document.querySelector('.pf-pill-appliances .pf-pill-total');
      if (appliances) appliances.textContent = ALL_PRODUCTS.filter(product => matchesCategory(product, 'blackfriday-appliances')).length;
      const arrivals = document.querySelector('.pf-pill[data-cat="new-arrivals"]');
      if (arrivals) {
        const hasArrivals = ALL_PRODUCTS.some(product => isNewArrival(product));
        arrivals.hidden = !hasArrivals;
        arrivals.style.display = hasArrivals ? '' : 'none';
      }
    }
    function applyCatalogAvailability() {
      const available = HSOAvailability.projectCatalog(BASE_PRODUCTS, hsoInventory, { previous: ALL_PRODUCTS });
      if (available.length === ALL_PRODUCTS.length && available.every((product, index) => product === ALL_PRODUCTS[index])) return;
      ALL_PRODUCTS = available;
      renderCategories(ALL_PRODUCTS);
      renderDeals(ALL_PRODUCTS);
      applyFilters();
      syncLiveFilterCounts();
      refreshProductBadgeState();
    }
    async function refreshHSOInventory() {
      if (hsoRequestPending) return;
      hsoRequestPending = true;
      try {
        hsoInventory = await HSOAvailability.fetchInventory(fetch);
        applyCatalogAvailability();
      } finally { hsoRequestPending = false; }
    }
    function matchesCategory(p, category) {
      if (category === 'new-arrivals') return isNewArrival(p);
      if (isCampaignCategory(category) && !cyberMondayActive()) return false;
      if (category === 'blackfriday') return p.blackFriday === true;
      if (category === 'blackfriday-electronics') return p.blackFriday === true && p.blackFridayAppliance !== true && ['apple', 'samsung', 'phones', 'laptops', 'other'].includes(p.category);
      if (category === 'blackfriday-appliances') return p.blackFriday === true && p.blackFridayAppliance === true;
      return p.category === category || (category === 'laptops' && /macbook/i.test(p.name));
    }
    const filterState = { search: '', category: 'all', price: 'all', sort: 'featured' };

    const PRICE_BUCKETS = {
      all:        () => true,
      'u300':     p => p.price && p.price < 300,
      '300-700':  p => p.price && p.price >= 300 && p.price < 700,
      '700-1500': p => p.price && p.price >= 700 && p.price < 1500,
      '1500-3000':p => p.price && p.price >= 1500 && p.price < 3000,
      '3000plus': p => p.price && p.price >= 3000
    };

    function applyFilters() {
      const category = currentProductCategory(filterState.category);
      if (category !== filterState.category) {
        filterState.category = category;
        history.replaceState(null, '', '#products');
      }
      syncCategoryPills();
      const q = filterState.search.trim().toLowerCase();
      const terms = q.replace(/\bpower\s*banks\b/g, 'powerbank').split(/[\s/]+/).filter(Boolean);
      const source = ['blackfriday', 'blackfriday-electronics'].includes(filterState.category) ? ALL_PRODUCTS.map(HSOAvailability.campaignProduct) : ALL_PRODUCTS;
      let list = source.filter(p => {
        const fields = [p.name, p.suffix, p.spec, p.model, p.sku, ...Object.values(p.specifications || {})]
          .filter(Boolean).map(value => String(value).toLowerCase().replace(/\s+/g, ''));
        if (!terms.every(term => fields.some(value => value.includes(term)))) return false;
        if (filterState.category !== 'all' && !matchesCategory(p, filterState.category)) return false;
        if (!PRICE_BUCKETS[filterState.price](p)) return false;
        return true;
      });

      const s = filterState.sort;
      if (s === 'featured') list = [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || Number(isNewArrival(b)) - Number(isNewArrival(a)));
      else if (s === 'price-asc')  list = [...list].sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
      else if (s === 'price-desc') list = [...list].sort((a, b) => (b.price || -Infinity) - (a.price || -Infinity));
      else if (s === 'name')  list = [...list].sort((a, b) => a.name.localeCompare(b.name));

      const flat = !!q || filterState.category !== 'all' || filterState.price !== 'all' || s !== 'featured';
      renderProducts(list, { flat });

      const count = document.querySelector('#pf-count');
      if (count) count.textContent = flat ? '' : `${ALL_PRODUCTS.length} products`;
    }

    function resetFilters() {
      filterState.search = '';
      filterState.category = 'all';
      filterState.price = 'all';
      filterState.sort = 'featured';
      const search = document.querySelector('#pf-search');
      const price = document.querySelector('#pf-price');
      const sort = document.querySelector('#pf-sort');
      if (search) { search.value = ''; search.closest('.pf-search').classList.remove('has-value'); }
      if (price) price.value = 'all';
      if (sort) sort.value = 'featured';
      syncCategoryPills();
      applyFilters();
    }

    function syncCategoryPills() {
      document.querySelectorAll('.pf-pill').forEach(button => {
        if (isCampaignCategory(button.dataset.cat)) {
          button.hidden = !cyberMondayActive();
          button.style.display = button.hidden ? 'none' : '';
        }
        const selected = button.dataset.cat === filterState.category;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    }

    function openNewArrivals() {
      openProductCategory('new-arrivals');
    }

    function openProductCategory(category) {
      resetFilters();
      filterState.category = currentProductCategory(category);
      if (filterState.category !== category) history.replaceState(null, '', '#products');
      syncCategoryPills();
      applyFilters();
      document.getElementById('products').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function renderToolbar(products) {
      const toolbar = document.querySelector('#product-toolbar');
      if (!toolbar) return;

      const counts = {};
      products.forEach(p => { counts[p.category] = (counts[p.category] || 0) + 1; });
      const cats = CATEGORY_ORDER.filter(c => counts[c]);

      let pills = `<button type="button" class="pf-pill active" data-cat="all" aria-pressed="true">All</button>`;
      if (cyberMondayActive()) {
        const blackFridayCount = products.filter(p => p.blackFriday === true).length;
        if (blackFridayCount) pills += `<button type="button" class="pf-pill pf-pill-blackfriday" data-cat="blackfriday" aria-pressed="false">Cyber Monday <span class="pf-pill-total">${blackFridayCount}</span></button>`;
        const electronicsCount = products.filter(p => matchesCategory(p, 'blackfriday-electronics')).length;
        pills += `<button type="button" class="pf-pill pf-pill-blackfriday pf-pill-electronics" data-cat="blackfriday-electronics" aria-pressed="false">Cyber Monday Electronics <span class="pf-pill-total">${electronicsCount}</span></button>`;
        const applianceCount = products.filter(p => matchesCategory(p, 'blackfriday-appliances')).length;
        if (applianceCount) pills += `<button type="button" class="pf-pill pf-pill-blackfriday pf-pill-appliances" data-cat="blackfriday-appliances" aria-pressed="false">Cyber Monday Appliances <span class="pf-pill-total">${applianceCount}</span></button>`;
      }
      const hasArrivals = products.some(p => isNewArrival(p));
      pills += `<button type="button" class="pf-pill pf-pill-new" data-cat="new-arrivals" aria-pressed="false"${hasArrivals ? '' : ' hidden style="display:none"'}>New Arrivals</button>`;
      cats.forEach(c => {
        pills += `<button type="button" class="pf-pill" data-cat="${c}" aria-pressed="false">${CATEGORY_META[c].name}</button>`;
      });

      toolbar.innerHTML = `
        <div class="pf-toolbar">
          <div class="pf-row">
            <div class="pf-search">
              <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              <input type="search" id="pf-search" placeholder="Search products…" autocomplete="off" aria-label="Search products">
              <button type="button" class="pf-clear" id="pf-clear" aria-label="Clear search">×</button>
            </div>
            <select class="pf-select" id="pf-price" aria-label="Filter by price">
              <option value="all">All prices</option>
              <option value="u300">Under XCG 300</option>
              <option value="300-700">XCG 300 – 700</option>
              <option value="700-1500">XCG 700 – 1,500</option>
              <option value="1500-3000">XCG 1,500 – 3,000</option>
              <option value="3000plus">XCG 3,000+</option>
            </select>
            <select class="pf-select" id="pf-sort" aria-label="Sort products">
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name: A–Z</option>
            </select>
          </div>
          <div class="pf-row">
            <div class="pf-pills">${pills}</div>
            <div class="pf-count" id="pf-count"></div>
          </div>
        </div>`;

      const search = toolbar.querySelector('#pf-search');
      const clearBtn = toolbar.querySelector('#pf-clear');
      const searchWrap = toolbar.querySelector('.pf-search');
      let debounce;
      search.addEventListener('input', () => {
        filterState.search = search.value;
        searchWrap.classList.toggle('has-value', search.value.length > 0);
        clearTimeout(debounce);
        debounce = setTimeout(applyFilters, 150);
      });
      clearBtn.addEventListener('click', () => {
        search.value = '';
        filterState.search = '';
        searchWrap.classList.remove('has-value');
        applyFilters();
        search.focus();
      });

      toolbar.querySelector('#pf-price').addEventListener('change', (e) => {
        filterState.price = e.target.value;
        applyFilters();
      });
      toolbar.querySelector('#pf-sort').addEventListener('change', (e) => {
        filterState.sort = e.target.value;
        applyFilters();
      });
      toolbar.querySelectorAll('.pf-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          filterState.category = btn.dataset.cat;
          syncCategoryPills();
          if (filterState.category === 'new-arrivals') history.replaceState(null, '', '#new-arrivals');
          else if (filterState.category === 'blackfriday') history.replaceState(null, '', '#cybermonday');
          else if (filterState.category === 'blackfriday-electronics') history.replaceState(null, '', '#cybermonday-electronics');
          else if (filterState.category === 'blackfriday-appliances') history.replaceState(null, '', '#cybermonday-appliances');
          else if (filterState.category === 'giftcards') history.replaceState(null, '', '#gift-cards');
          else if (['#new-arrivals', '#gift-cards', '#blackfriday', '#blackfriday-electronics', '#blackfriday-appliances', '#cybermonday', '#cybermonday-electronics', '#cybermonday-appliances'].includes(location.hash)) history.replaceState(null, '', '#products');
          applyFilters();
        });
      });
    }

    /* ---- Active badge: tap/click to reveal warranty note ---- */
    const NOTE_BADGES = [
      { sel: '.badge-active', note: '.active-note' },
      { sel: '.badge-limited', note: '.limited-note' }
    ];
    function findNoteBadge(target) {
      if (!target || !target.closest) return null;
      for (const nb of NOTE_BADGES) {
        const badge = target.closest(nb.sel);
        if (badge) return { badge, noteSel: nb.note };
      }
      return null;
    }
    function toggleCardNote(badge, noteSel) {
      const card = badge.closest('.deal-card, .product-card');
      const note = card && card.querySelector(noteSel);
      if (note) note.hidden = !note.hidden;
    }
    document.addEventListener('click', (e) => {
      const hit = findNoteBadge(e.target);
      if (hit) { e.stopPropagation(); toggleCardNote(hit.badge, hit.noteSel); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const hit = findNoteBadge(e.target);
      if (hit) { e.preventDefault(); toggleCardNote(hit.badge, hit.noteSel); }
    });

    /* Refresh badges and the New Arrivals filter even when a tab stays open. */
    let badgeTimer;
    let badgeSignature = null;
    function refreshProductBadgeState() {
      clearTimeout(badgeTimer);
      const now = Date.now();
      const signature = ALL_PRODUCTS.map(p => `${Number(isNewArrival(p, now))}${Number(isBackInStock(p, now))}`).join('');
      if (badgeSignature !== null && signature !== badgeSignature) {
        const hasArrivals = ALL_PRODUCTS.some(p => isNewArrival(p, now));
        const pill = document.querySelector('.pf-pill[data-cat="new-arrivals"]');
        if (pill) {
          pill.hidden = !hasArrivals;
          pill.style.display = hasArrivals ? '' : 'none';
        }
        if (!hasArrivals && filterState.category === 'new-arrivals') {
          filterState.category = 'all';
          if (location.hash === '#new-arrivals') history.replaceState(null, '', '#products');
          syncCategoryPills();
        }
        renderDeals(ALL_PRODUCTS);
        applyFilters();
      }
      badgeSignature = signature;
      const next = nextChangeAt(ALL_PRODUCTS, now);
      if (Number.isFinite(next)) {
        badgeTimer = setTimeout(refreshProductBadgeState, Math.min(next - now + 10, 2147483647));
      }
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        refreshProductBadgeState();
        refreshGiftCardCatalog();
        refreshHSOInventory();
      }
    });

    /* Refresh only digital-card prices and stock; keep the customer's filters. */
    let giftCardRequestPending = false;
    async function refreshGiftCardCatalog() {
      if (giftCardRequestPending || !BASE_PRODUCTS.some(GiftCards.isGiftCard)) return;
      giftCardRequestPending = true;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      let catalog = null;
      try {
        const response = await fetch('/data/gift-card-store.json', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Gift-card catalogue unavailable');
        catalog = await response.json();
      } catch (_) { /* Keep ordinary products available; gift cards link to their store. */ }
      finally {
        clearTimeout(timeout);
        giftCardRequestPending = false;
      }
      const serverNow = Date.parse(catalog?.storeStatus?.serverNow);
      BASE_PRODUCTS = GiftCards.mergeCatalog(BASE_PRODUCTS, catalog, Number.isFinite(serverNow) ? serverNow : Date.now());
      applyCatalogAvailability();
    }
    function refreshLiveCatalogs() { return Promise.all([refreshGiftCardCatalog(), refreshHSOInventory()]); }
    window.addEventListener('focus', refreshLiveCatalogs);
    window.addEventListener('online', refreshLiveCatalogs);

    // Read only the edge-rendered offers. A tab leaving the campaign is
    // refreshed by storefront-lifecycle before any order can be placed.
    function initYearEndDeals() {
      const prices = new Map();
      if (document.body?.dataset?.storefrontSeason !== 'year-end') return prices;
      const section = document.getElementById('year-end');
      if (!section) return prices;
      const cards = section.querySelectorAll('[data-offer-name]');
      for (const card of cards) {
        const { catalogName, offerName, offerPrice, hsoModel, hsoStorage, originalPrice } = card.dataset;
        const price = Number(offerPrice);
        if (!Number.isFinite(price) || price <= 0) continue;
        if (catalogName) {
          prices.set(catalogName, { card, price, limited: !!card.querySelector('.ye-limited') });
        } else if (offerName) {
          // These are offers in their own right. Don't substitute a similarly named SKU.
          const options = { originalPrice: Number(originalPrice) >= price ? Number(originalPrice) : null };
          if (hsoModel) options.loadDevices = () => yearEndDevices(hsoModel, hsoStorage, price);
          bindSaleButton(card, hsoModel ? offerName + ' HSO' : offerName, price, options);
        }
      }
      const filters = section.querySelector('.ye-filters');
      const buttons = filters.querySelectorAll('button');
      for (const button of buttons) {
        button.addEventListener('click', () => {
          for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
          const group = button.dataset.filter;
          for (const card of cards) card.hidden = group !== 'All' && card.dataset.brand !== group;
        });
      }
      filters.hidden = false;
      return prices;
    }

    function bindSaleButton(card, name, price, options) {
      const button = card.querySelector('.ye-buy');
      if (!button) return;
      button.setAttribute('aria-label', `Buy now — ${name} at ${formatPrice(price)}`);
      button.addEventListener('click', () => openCheckout(name, price, button, undefined, options));
      button.disabled = false;
    }

    // Select an actual second-hand device and verify that same unit again before payment.
    async function yearEndDevices(modelId, storage, price) {
      const stock = window.HSOStock;
      const inventory = await HSOAvailability.fetchInventory(fetch);
      if (!stock || !inventory) throw new Error('Stock unavailable');
      const model = inventory.models.find(item => item.id === modelId);
      if (!model) return [];
      return stock.selectUnits(inventory, { model: modelId, storage })
        .filter(unit => stock.canCheckout(unit, stock.productForUnit(unit)))
        .sort((a, b) => a.price - b.price)
        .map(unit => {
          const name = stock.orderName(model, unit);
          const salePrice = Math.min(price, unit.price);
          return {
            name, price: salePrice, originalPrice: unit.price,
            label: `${unit.color} · ${unit.storage} · ${stock.batteryText(unit)} · #${unit.serial} · ${formatPrice(salePrice)}`,
            async validateAvailability() {
              const latest = await HSOAvailability.fetchInventory(fetch);
              if (!latest) return 'We could not verify this device’s availability. Please try again before paying.';
              const current = latest.units.find(item => item.serial === unit.serial);
              const currentModel = latest.models.find(item => item.id === modelId);
              if (!currentModel || current?.modelId !== modelId || !stock.canCheckout(current, stock.productForUnit(current)) ||
                  current.price !== unit.price || stock.orderName(currentModel, current) !== name) {
                return 'This device changed or is no longer available. Reopen checkout to review available devices.';
              }
              return true;
            }
          };
        });
    }

    function enableYearEndCheckout(offers, products) {
      for (const [name, { card, price }] of offers) {
        const product = products.find(p => p.name === name && !p.suffix && !p.hsoModel);
        if (!product || product.inquiryOnly || product.soldOut || !Number.isFinite(product.price) ||
            product.price <= 0 || product.price > price || isPricePending(product)) {
          const button = card.querySelector('.ye-buy');
          if (button) {
            button.textContent = product?.soldOut ? 'Sold out' : 'Unavailable';
            button.setAttribute('aria-label', `${name} — ${button.textContent}`);
          }
          continue;
        }
        bindSaleButton(card, name, product.price, { originalPrice: product.yearEndOriginalPrice ?? product.price });
      }
    }

    function applyYearEndPrices(products, prices) {
      if (!prices.size) return products;
      return products.map(product => {
        const offer = prices.get(product.name);
        if (!offer || product.suffix || product.hsoModel || product.inquiryOnly ||
            product.soldOut || !Number.isFinite(product.price) || product.price < offer.price) return product;
        return { ...product, price: offer.price, oldPrice: product.price, yearEndOriginalPrice: product.price,
          limited: offer.limited || product.limited };
      });
    }

    /* ---- Init ---- */
    document.addEventListener('DOMContentLoaded', async () => {
      try {
        initCheckoutModal();
        const yearEndPrices = initYearEndDeals();
        const res = await fetch(`data/products.json?v=${PRODUCTS_DATA_VERSION}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`Products fetch failed: ${res.status}`);
        BASE_PRODUCTS = GiftCards.mergeCatalog(applyYearEndPrices(await res.json(), yearEndPrices));
        enableYearEndCheckout(yearEndPrices, BASE_PRODUCTS);
        hsoInventory = await HSOAvailability.fetchInventory(fetch);
        ALL_PRODUCTS = HSOAvailability.projectCatalog(BASE_PRODUCTS, hsoInventory);
        renderCategories(ALL_PRODUCTS);
        renderDeals(ALL_PRODUCTS);
        renderToolbar([...BASE_PRODUCTS, ...ALL_PRODUCTS.filter(product => product.hsoCatalogKey)]);
        syncLiveFilterCounts();
        applyFilters();
        if (location.hash === '#new-arrivals') openNewArrivals();
        if (['#blackfriday', '#cybermonday'].includes(location.hash)) openProductCategory('blackfriday');
        if (['#blackfriday-electronics', '#cybermonday-electronics'].includes(location.hash)) openProductCategory('blackfriday-electronics');
        if (['#blackfriday-appliances', '#cybermonday-appliances'].includes(location.hash)) openProductCategory('blackfriday-appliances');
        if (location.hash === '#gift-cards') openProductCategory('giftcards');
        if (location.hash.startsWith('#cat-') && CATEGORY_ORDER.includes(location.hash.slice(5))) openProductCategory(location.hash.slice(5));
        refreshProductBadgeState();
        setInterval(() => { if (!document.hidden) refreshHSOInventory(); }, 30000);
        if (BASE_PRODUCTS.some(GiftCards.isGiftCard)) {
          refreshGiftCardCatalog();
          setInterval(() => { if (!document.hidden) refreshGiftCardCatalog(); }, 60000);
        }
      } catch (e) {
        console.error('Failed to load products:', e);
        document.getElementById('product-results').innerHTML = "<div class=\"pf-empty\"><h3>Let’s find your next upgrade.</h3><p>The catalog could not load. Please reload or ask our team.</p><a class=\"btn-primary\" href=\"https://wa.me/59996782619\">Chat on WhatsApp <svg class=\"ui-icon\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" style=\"display:inline-block;vertical-align:-.125em;flex-shrink:0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 19 19 5M5 5h14v14\"/></svg></a></div>";
      }
    });

    // Use category links consistently after search/filtering has changed the DOM.
    document.addEventListener('click', event => {
      const link = event.target.closest('a[data-cat]');
      if (!link || !ALL_PRODUCTS.length) return;
      event.preventDefault();
      resetFilters();
      const pill = document.querySelector('.pf-pill[data-cat="' + link.dataset.cat + '"]');
      if (pill) pill.click();
      document.getElementById('products').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    window.addEventListener('hashchange', () => {
      if (ALL_PRODUCTS.length && location.hash === '#new-arrivals') openNewArrivals();
      if (ALL_PRODUCTS.length && ['#blackfriday', '#cybermonday'].includes(location.hash)) openProductCategory('blackfriday');
      if (ALL_PRODUCTS.length && ['#blackfriday-electronics', '#cybermonday-electronics'].includes(location.hash)) openProductCategory('blackfriday-electronics');
      if (ALL_PRODUCTS.length && ['#blackfriday-appliances', '#cybermonday-appliances'].includes(location.hash)) openProductCategory('blackfriday-appliances');
      if (ALL_PRODUCTS.length && location.hash === '#gift-cards') openProductCategory('giftcards');
      if (ALL_PRODUCTS.length && location.hash.startsWith('#cat-') && CATEGORY_ORDER.includes(location.hash.slice(5))) openProductCategory(location.hash.slice(5));
    });



