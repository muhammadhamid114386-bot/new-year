'use strict';

(() => {
  const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);
  if (local || location.protocol !== 'https:') return;

  const key = 'new-year-visit';
  const cooldown = 30 * 60 * 1000;
  let started = false;

  async function notify() {
    // Wait until a real browser displays the tab. Unfurls and prerendering
    // should not count as someone opening the page.
    if (started || document.visibilityState !== 'visible' || document.prerendering) return;
    started = true;

    let visit;
    try {
      visit = JSON.parse(sessionStorage.getItem(key));
    } catch {}
    if (!visit || !Number.isFinite(visit.created) ||
        typeof visit.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(visit.id)) {
      visit = null;
    }
    if (visit && Date.now() - visit.created < cooldown && visit.sent) return;
    if (!visit || Date.now() - visit.created >= cooldown || Date.now() < visit.created) {
      visit = { id: crypto.randomUUID(), created: Date.now(), sent: false };
    }
    try { sessionStorage.setItem(key, JSON.stringify(visit)); } catch {}

    try {
      const response = await fetch('/api/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitId: visit.id }),
        keepalive: true
      });
      if (response.ok) {
        visit.sent = true;
        try { sessionStorage.setItem(key, JSON.stringify(visit)); } catch {}
      }
    } catch {
      // An unavailable alert service never interrupts the gift.
    }
  }

  document.addEventListener('visibilitychange', notify);
  document.addEventListener('prerenderingchange', notify);
  notify();
})();
