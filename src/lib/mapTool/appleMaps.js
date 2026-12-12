// Optional Apple Maps view, run only when someone asks for it (server only).
//   APPLE_MAPS_ENABLED  '1' turns live checks on. Anything else records interest only.
//   SERPAPI_KEY         SerpApi key. The free plan is 250 searches a month (10 maps).
import { gridCoords } from './dataforseo.js';

const API = 'https://serpapi.com';

// Tolerate a key pasted with spaces, quotes or its variable name.
const apiKey = () => String(process.env.SERPAPI_KEY || '').trim().replace(/^SERPAPI_KEY=/, '').replace(/^["']+|["']+$/g, '');

export function appleEnabled() {
  return String(process.env.APPLE_MAPS_ENABLED || '').trim() === '1' && Boolean(apiKey());
}

async function get(path, params) {
  const url = `${API}/${path}?${new URLSearchParams({ ...params, api_key: apiKey() })}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  const data = await res.json().catch(() => ({}));
  // Never include the URL in errors: it carries the key.
  if (!res.ok) throw new Error(`SerpApi ${res.status} ${data.error || ''}`.trim());
  return data;
}

export async function appleSearchesLeft() {
  const account = await get('account.json', {});
  return Number(account.total_searches_left) || 0;
}

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Apple has no shared ID with Google, so match on the business name.
export function sameBusiness(a, b) {
  const [x, y] = [norm(a), norm(b)];
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length < y.length ? [x, y] : [y, x];
  return short.length >= 8 && long.includes(short);
}

// One search per grid location. Returns only this business's position at each,
// so no Apple listing data is kept.
export async function appleScan({ keyword, lat, lng, title }) {
  const coords = gridCoords(lat, lng);
  const ranks = new Array(coords.length).fill(null);
  let failed = 0;
  let lastError = '';
  let next = 0;
  async function worker() {
    while (next < coords.length) {
      const i = next++;
      try {
        const data = await get('search.json', {
          engine: 'apple_maps', query: keyword, span: '0.02,0.02',
          center: `${coords[i].lat.toFixed(6)},${coords[i].lng.toFixed(6)}`,
        });
        const mine = (data.local_results || []).find((r) => sameBusiness(r.title, title));
        // Cut off at 20 so it reads the same way as the Google map.
        ranks[i] = mine && mine.position <= 20 ? mine.position : null;
      } catch (err) {
        failed += 1;
        lastError = err.message;
        console.error('Apple scan point error:', err.message);
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  const found = ranks.filter(Boolean);
  return { ranks, lastError, stats: { found: found.length, total: ranks.length, top3: found.filter((r) => r <= 3).length, failed } };
}
