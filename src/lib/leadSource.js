// Where a visitor came from, noted once per browser tab session so a map request
// can be traced to the post or link that brought them (first touch wins).
const KEY = 'pl-lead-source';
const clean = (v) => String(v || '').replace(/[^\w .\-/]/g, '').slice(0, 40);

export function captureSource() {
  try {
    if (sessionStorage.getItem(KEY)) return;
    const q = new URLSearchParams(window.location.search);
    let from = '';
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, '');
      if (host !== window.location.hostname.replace(/^www\./, '')) from = host;
    }
    const tags = [q.get('utm_source'), q.get('utm_medium'), q.get('utm_campaign')].map(clean).filter(Boolean).join(' / ');
    sessionStorage.setItem(KEY, JSON.stringify({ tags, from: clean(from), landed: clean(window.location.pathname) }));
  } catch {
    // Storage blocked: the lead is still saved, just without a source.
  }
}

// One readable line for the lead sheet and the owner alert.
export function sourceSummary() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY));
    return [s.tags && `tag: ${s.tags}`, `from: ${s.from || 'direct or unknown'}`, `first page: ${s.landed}`]
      .filter(Boolean)
      .join(' | ');
  } catch {
    return 'unknown';
  }
}
