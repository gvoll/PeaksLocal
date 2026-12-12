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

// Width of the area searched, in degrees. With 0.02 or 0.05 Apple ignored the
// location at some spots, so these start wider and try wider again if needed.
const SPANS = ['0.1,0.1', '0.2,0.2', '0.5,0.5'];

// Within about this many miles of the spot.
export function isNear(place, spot, miles = 25) {
  if (!place) return false;
  const north = (place.latitude - spot.lat) * 69;
  const east = (place.longitude - spot.lng) * 69 * Math.cos((spot.lat * Math.PI) / 180);
  return Math.hypot(north, east) <= miles;
}

// Apple can ignore the location and answer for wherever the server is. That
// must count as a failure, never as "not found".
async function searchAround(query, spot) {
  for (const span of SPANS) {
    const data = await get('search.json', {
      engine: 'apple_maps', query, span,
      center: `${spot.lat.toFixed(6)},${spot.lng.toFixed(6)}`,
    });
    // A search with a single match comes back as one place, not a list.
    const one = data.place_results;
    const results = data.local_results || (one ? [{ ...one, position: 1 }] : []);
    if (!results.length || results.some((r) => isNear(r.gps_coordinates, spot))) return results;
  }
  throw new Error('Apple returned results from the wrong area.');
}

// One search per grid location. Returns only this business's position at each,
// so no Apple listing data is kept.
// With a street address, the Apple listing must also sit at the same place, so a
// sister location with the same name is not counted. Service-area businesses
// have no fixed pin, so they match on name alone.
export async function appleScan({ keyword, lat, lng, title, address }) {
  const pin = address ? { lat, lng } : null;
  const isOurs = (r) => sameBusiness(r.title, title)
    && (!pin || !r.gps_coordinates || isNear(r.gps_coordinates, pin, 0.5));
  const coords = gridCoords(lat, lng);
  const ranks = new Array(coords.length).fill(null);
  let failed = 0;
  let lastError = '';
  let next = 0;
  async function worker() {
    while (next < coords.length) {
      const i = next++;
      try {
        const results = await searchAround(keyword, coords[i]);
        const mine = results.find(isOurs);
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
