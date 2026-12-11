// Free Local SEO Visibility Map, step 1: find the business on Google.
import { findBusinesses } from '../src/lib/mapTool/dataforseo.js';
import { appendLookup } from '../src/lib/mapTool/store.js';
import { checkLookupAllowed, clientIp, hashIp } from '../src/lib/mapTool/guards.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  if (body.fax) return res.status(200).json({ businesses: [] });

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const cityState = typeof body.cityState === 'string' ? body.cityState.trim() : '';
  if (name.length < 2 || name.length > 120 || cityState.length < 2 || cityState.length > 80) {
    return res.status(400).json({ error: 'Please enter your business name and city.' });
  }

  const ipHash = hashIp(clientIp(req));
  try {
    const allowed = await checkLookupAllowed(ipHash);
    if (!allowed.ok) {
      return res.status(429).json({
        error: allowed.reason === 'busy'
          ? 'The map tool has hit its limit for today. Please try again tomorrow, or request a free full audit instead.'
          : 'Too many searches from this device today. Please try again tomorrow.',
        reason: allowed.reason,
      });
    }
    const { businesses } = await findBusinesses(name, cityState);
    await appendLookup({ ipHash, query: `${name} | ${cityState}`.slice(0, 200), count: businesses.length });
    return res.status(200).json({ businesses });
  } catch (err) {
    console.error('Map lookup error:', err.message);
    return res.status(500).json({ error: 'Something went wrong looking up your business. Please try again.' });
  }
}
