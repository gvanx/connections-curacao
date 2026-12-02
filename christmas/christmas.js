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

  // Local midnight after December 7 in Curaçao (UTC-4).
  const endsAt = Date.parse('2026-12-08T00:00:00-04:00');
  let expired = false;
  function updateCampaignState() {
    if (expired || Date.now() < endsAt) return;
    expired = true;
    document.getElementById('campaign-ended').hidden = false;
    document.querySelectorAll('.offer-link').forEach(link => {
      const message = `Hi Connections! What is the current price and availability of the ${link.dataset.product}? I saw it in the December 1–7 Christmas promotion.`;
      link.href = `https://wa.me/59996782619?text=${encodeURIComponent(message)}`;
      link.textContent = 'Ask for the current offer';
    });
  }
  updateCampaignState();
  setInterval(updateCampaignState, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateCampaignState(); });
})();
