# December 2026 storefront

The main Connections homepage changes to the Christmas tree theme at
**December 1, 2026, 00:00 Curaçao (04:00 UTC)**. At January 1, 2027, 00:00
Curaçao, it returns to the regular storefront. The Netlify edge function uses
server time; no cron job or deployment at midnight is required.

The homepage hero, page metadata, navigation, campaign ribbon, product badges
and campaign filters retire together. Linked scooter and second-hand pages
also retire their campaign messages while retaining their branding. Expired Cyber
Monday and Black Friday landing-page URLs redirect to `/#products`. Their JS
and image assets remain accessible to other pages. Nigeria routing remains
owned by the existing regional edge function.

This is a presentation transition. `data/products.json` and live HSO prices
are unchanged. Gift cards continue to use their separate store's current
catalog, with its server date used for pricing.

The lifecycle script refreshes dated pages at their boundary, including tabs
resumed after sleep, and blocks stale payment actions. Checkout also rechecks
the lifecycle after asynchronous availability validation. The main checkout
does not persist an unfinished order through the seasonal page refresh.

Source ownership:

- `netlify/shared/storefront-season.mjs`: activation dates, homepage HTML and metadata.
- `netlify/shared/scooter-season.mjs`: scooter campaign expiry with listed prices preserved.
- `netlify/edge-functions/storefront-season.js`: route selection, expiry redirects and cache headers.
- `js/christmas-content.mjs`, `css/christmas-theme.css`, `img/christmas-*`: Christmas presentation.
- `js/storefront-lifecycle.js`: date-bound page refresh and interaction guard.
- `js/storefront.js`: campaign display/filter gates and gift-card server clock.

Keep the `storefront:*` markers in `index.html`. There is no public query-string
override for campaign dates. Test alternate dates by calling the renderer in
the test suite rather than changing the production clock.

Validation: `node --test tests/*.test.cjs tests/*.test.mjs`. A full checkout is
needed for existing image-existence checks. The seasonal edge, runtime,
lifecycle, checkout, gift-card, HSO and regional-routing tests cover the
behavior affected by this change.
