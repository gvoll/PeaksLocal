// Free Local SEO Visibility Map, step 1: find the business on Google.
import { findBusinesses } from '../src/lib/mapTool/dataforseo.js';
import { appendLookup } from '../src/lib/mapTool/store.js';
import { checkLookupAllowed, clientIp, hashIp, IP_LOOKUPS_PER_DAY, LOOKUP_WARN_AT } from '../src/lib/mapTool/guards.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  if (body.fax) return res.status(200).json({ businesses: [] });

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const cityState = typeof body.cityState === 'string' ? body.cityState.trim() : '';
  if (name.length < 2 || name.length > 120 || cityState.length < 2 || cityState.length > 80) {
    return res.status(400).json({ error: 'Please enter your business name and city.' });
  }

  const ip = clientIp(req);
  const ipHash = hashIp(ip);
  try {
    const allowed = await checkLookupAllowed(ipHash, ip);
    if (!allowed.ok) {
      return res.status(429).json({
        error: allowed.reason === 'busy'
          ? 'The map tool has hit its limit for today. Please try again tomorrow, or request a free full audit instead.'
          : 'You have reached today\'s search limit for this device. It resets at midnight Mountain Time, or request a free audit and we will look it up for you.',
        reason: allowed.reason,
      });
    }
    const { businesses } = await findBusinesses(name, cityState);
    await appendLookup({ ipHash, query: `${name} | ${cityState}`.slice(0, 200), count: businesses.length });
    const usedNow = (allowed.used || 0) + 1;
    const remaining = Math.max(0, IP_LOOKUPS_PER_DAY - usedNow);
    const warning = usedNow >= LOOKUP_WARN_AT
      ? `Heads up: ${remaining} search${remaining === 1 ? '' : 'es'} left on this device today. The limit resets at midnight Mountain Time.`
      : null;
    return res.status(200).json({ businesses, remaining, warning });
  } catch (err) {
    console.error('Map lookup error:', err.message);
    return res.status(500).json({ error: 'Something went wrong looking up your business. Please try again.' });
  }
}
