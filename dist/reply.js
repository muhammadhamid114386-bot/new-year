'use strict';
(() => {
  const form = document.getElementById('farewell-reply');
  if (!form) return;
  const field = document.getElementById('farewell-message');
  const status = document.getElementById('reply-status');
  const button = document.getElementById('send-reply');
  const count = document.getElementById('reply-count');
  const goodbye = document.getElementById('say-goodbye');
  const draftKey = 'new-year-message-draft';
  const local = ['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname);
  const endpoint = local ? '/api/reply' : 'https://new-year-ten-chi.vercel.app/api/reply';
  let messageId = null, lastText = '', sending = false;
  try { field.value = sessionStorage.getItem(draftKey) || ''; } catch {}
  function edit() {
    count.textContent = field.value.length + ' / 6000';
    if (!sending) { status.textContent = ''; button.disabled = false; }
    try { sessionStorage.setItem(draftKey, field.value); } catch {}
  }
  field.addEventListener('input', edit);
  edit();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    const text = field.value.trim();
    if (text.length < 2) {
      status.textContent = 'Bhejne se pehle apna paighaam likh lo.';
      field.focus();
      return;
    }
    if (lastText !== text || !messageId) {
      messageId = crypto.randomUUID();
      lastText = text;
    }
    sending = true; button.disabled = true; field.readOnly = true;
    if(goodbye)goodbye.disabled=true;
    button.textContent = 'Bhej rahe hain…';
    status.textContent = '';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, messageId, website: form.elements.website.value }),
        signal: AbortSignal.timeout(16000)
      });
      const receipt = await response.json().catch(() => null);
      if (!response.ok || !receipt?.delivered) throw new Error('not_sent');
      status.textContent = 'Tumhara paighaam bhej diya hai. Shukriya.';
      status.dataset.state = 'sent';
      button.textContent = 'Paighaam bhej diya';
      try { sessionStorage.removeItem(draftKey); } catch {}
    } catch {
      status.dataset.state = 'error';
      status.textContent = location.protocol === 'file:' && !navigator.onLine
        ? 'Paighaam bhejne ke liye internet chahiye. Tumhara text yahin rahega.'
        : 'Paighaam send nahi hua. Tumhara text yahin rahega, dobara koshish kar sakti ho.';
      button.textContent = 'Dobara bhejo';
      button.disabled = false;
    } finally { sending = false; field.readOnly = false;if(goodbye)goodbye.disabled=false; }
  });
})();
