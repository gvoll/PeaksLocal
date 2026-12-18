// DataForSEO calls for the free Local SEO Visibility Map (server only).
//   DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD   API credentials
// Costs checked 2026-12-11 on our account: business lookup about $0.012,
// live Local Finder about $0.002 per grid point (5x5 = $0.05).

const API = 'https://api.dataforseo.com/v3/';
export const GRID_SIZE = 5;
export const SPACING_KM = 2;

function auth() {
  const login = process.env.DATAFORSEO_LOGIN;
  const pass = process.env.DATAFORSEO_PASSWORD;
  if (!login || !pass) throw new Error('DataForSEO credentials are not configured');
  return Buffer.from(`${login}:${pass}`).toString('base64');
}

async function post(path, task, timeoutMs) {
  const res = await fetch(API + path, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify([task]),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`DataForSEO HTTP ${res.status}`);
  const data = await res.json();
  const t = data.tasks?.[0];
  if (!t || t.status_code !== 20000) throw new Error(`DataForSEO task error ${t?.status_code} ${t?.status_message || ''}`.trim());
  return { result: t.result?.[0] || {}, cost: t.cost || 0 };
}

// Cosmetic only: the city filter uses ilike, so capitalization never affects matching.
function titleCase(s) {
  return s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());
}

// Splits "Denver, CO" into city and optional 2-letter state.
export function parseCityState(input) {
  const raw = String(input || '').trim();
  const m = raw.match(/^(.*?)(?:,?\s+([A-Za-z]{2}))?$/);
  const city = (m?.[1] || raw).replace(/,\s*$/, '').trim();
  const state = m?.[2] ? m[2].toUpperCase() : '';
  return { city: titleCase(city), state };
}

export async function findBusinesses(name, cityState) {
  const { city, state } = parseCityState(cityState);
  const { result, cost } = await post(
    'business_data/business_listings/search/live',
    { title: name, filters: [['address_info.city', 'ilike', `%${city}%`]], limit: 10 },
    30_000
  );
  let items = (result.items || []).filter((it) => it.cid && it.latitude && it.longitude);
  if (state) {
    const inState = items.filter((it) => (it.address_info?.region || it.address || '').toUpperCase().includes(state));
    if (inState.length) items = inState;
  }
  let totalCost = cost;
  // The listings database misses some real businesses (often service-area ones with no
  // street address). Fall back to a Google Maps search so they can still be found.
  if (!items.length) {
    const fb = await mapsFallback(name, city, state);
    totalCost += fb.cost;
    items = fb.items;
  }
  return {
    cost: totalCost,
    businesses: items.slice(0, 5).map((it) => ({
      cid: String(it.cid),
      title: it.title,
      address: it.address || '',
      city: it.address_info?.city || city,
      category: it.category || '',
      categories: [it.category, ...(it.additional_categories || [])].filter(Boolean).slice(0, 4),
      lat: it.latitude,
      lng: it.longitude,
      rating: it.rating?.value ?? null,
      reviews: it.rating?.votes_count ?? 0,
      claimed: it.is_claimed ?? null,
      photos: it.total_photos ?? null,
    })),
  };
}

const norm = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Google Maps search ("name city state"), kept only where the result title and the typed
// name contain one another, so a typo does not return unrelated businesses. About $0.002.
async function mapsFallback(name, city, state) {
  try {
    const { result, cost } = await post(
      'serp/google/maps/live/advanced',
      { keyword: `${name} ${city} ${state}`.trim(), location_name: 'United States', language_code: 'en', depth: 10 },
      30_000
    );
    const want = norm(name);
    const items = (result.items || []).filter((it) => {
      const t = norm(it.title);
      return it.cid && it.latitude && it.longitude && want && t && (t.includes(want) || want.includes(t));
    });
    return { cost, items };
  } catch {
    return { cost: 0, items: [] };
  }
}

export function gridCoords(lat, lng, size = GRID_SIZE, spacingKm = SPACING_KM) {
  const latDeg = spacingKm / 111.32;
  const lngDeg = spacingKm / (111.32 * Math.cos((lat * Math.PI) / 180));
  const half = Math.floor(size / 2);
  const out = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      out.push({ row, col, lat: lat + (half - row) * latDeg, lng: lng + (col - half) * lngDeg });
    }
  }
  return out;
}

// Runs the 25 live Local Finder searches with limited concurrency. A failed
// point is NOT retried: DataForSEO may have billed it already.
export async function scanGrid({ keyword, lat, lng, cid }) {
  const coords = gridCoords(lat, lng);
  const points = new Array(coords.length);
  let cost = 0;
  let next = 0;
  async function worker() {
    while (next < coords.length) {
      const i = next++;
      const c = coords[i];
      try {
        const { result, cost: c1 } = await post(
          'serp/google/local_finder/live/advanced',
          { keyword, location_coordinate: `${c.lat.toFixed(6)},${c.lng.toFixed(6)}`, language_code: 'en', depth: 20 },
          45_000
        );
        cost += c1;
        const items = (result.items || []).filter((it) => it.type === 'local_pack' || it.cid);
        const mine = items.find((it) => String(it.cid) === String(cid));
        points[i] = {
          rank: mine ? mine.rank_group : null,
          // No results at all is not the same as "business not found"; report.js counts these.
          ...(items.length === 0 ? { empty: true } : {}),
          top: items.slice(0, 3).map((it) => ({
            cid: String(it.cid || ''),
            title: it.title || '',
            rating: it.rating?.value ?? null,
            reviews: it.rating?.votes_count ?? 0,
            rank: it.rank_group,
          })),
        };
      } catch (err) {
        points[i] = { rank: null, error: true };
        console.error('Map scan point failed:', err.message);
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  return { points, cost };
}
