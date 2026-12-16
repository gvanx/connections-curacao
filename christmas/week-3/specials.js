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

  // The Netlify route uses these same Curaçao midnight boundaries.
  const start = Date.parse('2026-12-15T00:00:00-04:00');
  const end = Date.parse('2026-12-22T00:00:00-04:00');
  const contacts = document.querySelectorAll('[data-week-three-contact]');
  const notice = document.getElementById('campaign-ended');
  const status = document.getElementById('campaign-status');
  const update = () => {
    const now = Date.now();
    const active = now >= start && now < end;
    notice.hidden = active;
    status.textContent = now < start ? 'Week 3 starts December 15.' : 'This week’s promotion has ended.';
    contacts.forEach(link => { link.hidden = !active; });
  };
  contacts.forEach(link => link.addEventListener('click', event => {
    if (Date.now() < start || Date.now() >= end) { event.preventDefault(); update(); }
  }));
  update();
  setInterval(update, 30000);
  document.addEventListener('visibilitychange', update);
})();
