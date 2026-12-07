(() => {
  'use strict';
  const video = document.getElementById('christmas-video');
  const toggle = document.getElementById('video-toggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let loaded = false;
  const loadVideo = () => {
    if (loaded) return;
    const source = video.querySelector('source');
    source.src = source.dataset.src;
    video.load();
    loaded = true;
  };
  const syncToggle = () => { toggle.textContent = video.paused ? 'Play animation' : 'Pause animation'; };
  toggle.hidden = false;
  video.addEventListener('play', syncToggle);
  video.addEventListener('pause', syncToggle);
  video.addEventListener('error', () => { toggle.hidden = true; });
  toggle.addEventListener('click', async () => {
    if (video.paused) {
      loadVideo();
      try { await video.play(); } catch { syncToggle(); }
    } else video.pause();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) video.pause();
  });
  if (!reducedMotion.matches && !navigator.connection?.saveData) {
    loadVideo();
    video.play().catch(syncToggle);
  }

  const offers = {
    neo: { name: 'Christmas Week 2 — Apple MacBook Neo 8GB / 256GB', price: 1675 },
    s26: { name: 'Christmas Week 2 — Samsung Galaxy S26 Ultra 12GB / 256GB + free case', price: 2189 },
    clipper: { name: 'Christmas Week 2 — Professional Hair Clipper SN-7571', price: 19 },
    fridge: { name: 'Christmas Week 2 — Premier 2-Door Fridge NV-9013R2V143TN1 406 L', price: 1049 }
  };
  // Boundaries use Curaçao local midnight (UTC-4), including the full last day.
  const startsAt = Date.parse('2026-12-08T00:00:00-04:00');
  const endsAt = Date.parse('2026-12-15T00:00:00-04:00');
  const buyButtons = document.querySelectorAll('.offer-buy');
  const campaignActive = () => Date.now() >= startsAt && Date.now() < endsAt;
  const unavailableMessage = () => Date.now() < startsAt
    ? 'This promotion starts December 8. Please return then to purchase.'
    : 'This promotion has ended. Please shop our current products.';
  function requireCurrentCampaign() {
    if (campaignActive()) return true;
    updateCampaignState();
    document.getElementById('checkout-error').textContent = unavailableMessage();
    return false;
  }
  // The shared checkout checks again after its asynchronous validation step.
  window.CCStorefrontLifecycle = { requireCurrent: requireCurrentCampaign };
  initCheckoutModal();
  buyButtons.forEach(button => {
    button.addEventListener('click', () => {
      if (!requireCurrentCampaign()) return;
      const offer = offers[button.dataset.offerId];
      if (!offer) return;
      openCheckout(offer.name, offer.price, button, () => campaignActive() || unavailableMessage());
    });
  });
  function updateCampaignState() {
    const active = campaignActive();
    const beforeStart = Date.now() < startsAt;
    const notice = document.getElementById('campaign-ended');
    notice.hidden = active;
    if (!active) document.getElementById('campaign-status').textContent = unavailableMessage();
    buyButtons.forEach(button => {
      const offer = offers[button.dataset.offerId];
      button.disabled = !active || !offer;
      button.textContent = active && offer ? `Buy now · XCG ${offer.price.toLocaleString('en-US')}` : beforeStart ? 'Available December 8' : 'Promotion ended';
      button.setAttribute('aria-label', active && offer ? `Buy ${offer.name} for XCG ${offer.price.toLocaleString('en-US')}` : unavailableMessage());
    });
  }
  updateCampaignState();
  setInterval(updateCampaignState, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateCampaignState(); });
})();
