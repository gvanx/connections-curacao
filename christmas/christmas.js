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
    blender: { name: 'Christmas Week 1 — Blender BKPB6076GY', price: 59 },
    tv: { name: 'Christmas Week 1 — 32-inch Premier Smart TV TV-954432H + 2 free remote controls + 1 free wall mount', price: 175 },
    washer: { name: 'Christmas Week 1 — 11 kg washing machine LAV-92922T2C11B', price: 349 },
    phone: { name: 'Christmas Week 1 — Samsung A17 128GB + free case', price: 399 }
  };
  // Boundaries use Curaçao local midnight (UTC-4), including the full last day.
  const startsAt = Date.parse('2026-12-01T00:00:00-04:00');
  const endsAt = Date.parse('2026-12-08T00:00:00-04:00');
  const buyButtons = document.querySelectorAll('.offer-buy');
  const campaignActive = () => Date.now() >= startsAt && Date.now() < endsAt;
  const unavailableMessage = () => Date.now() < startsAt
    ? 'This promotion starts December 1. Please return then to purchase.'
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
      button.textContent = active && offer ? `Buy now · XCG ${offer.price}` : beforeStart ? 'Available December 1' : 'Promotion ended';
      button.setAttribute('aria-label', active && offer ? `Buy ${offer.name} for XCG ${offer.price}` : unavailableMessage());
    });
  }
  updateCampaignState();
  setInterval(updateCampaignState, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateCampaignState(); });
})();
