// "Also want your Apple Maps view?" Records the request and, when live checks
// are on and the free allowance covers it, runs one 25-location Apple scan.
import { appleEnabled, appleSearchesLeft, appleScan } from '../src/lib/mapTool/appleMaps.js';
import { appendEvent, getResult, saveResult } from '../src/lib/mapTool/store.js';
import { notifyOwner } from '../src/lib/mapTool/email.js';
import { appleAllowedFor, clientIp, hashIp, verifyTurnstile } from '../src/lib/mapTool/guards.js';

// Stops the same map running twice at once on one server instance.
const running = new Set();

function alertFailure(id, title, reason) {
  return notifyOwner({
    subject: `Apple Maps NOT run, follow up${title ? `: ${title}` : ''}`,
    lines: [`Map ID: ${id}`, `Reason: ${reason}`],
  }).catch((err) => console.error('Apple notify error:', err.message));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const id = String(req.body?.id || '');
  if (!/^[A-Za-z0-9_-]{16}$/.test(id)) return res.status(400).json({ error: 'Invalid map' });

  let claimed = false;
  try {
    const report = await getResult(id);
    if (!report) return res.status(404).json({ error: 'Map not found' });

    // One successful view per map. A request that could not run can be tried again.
    const earlier = await getResult(`${id}:apple`);
    if (earlier?.status === 'done') return res.status(200).json(earlier);
    if (earlier?.status === 'running' && Date.now() - Date.parse(earlier.at) < 90_000) {
      return res.status(429).json({ error: 'Your Apple Maps results are already being checked.' });
    }

    const ip = clientIp(req);
    if (!(await verifyTurnstile(req.body?.turnstileToken, ip))) {
      await alertFailure(id, report.business.title, 'The Cloudflare security check did not pass.');
      return res.status(400).json({ error: 'The security check did not pass. Please refresh the page and try again.' });
    }
    if (running.has(id)) return res.status(429).json({ error: 'Your Apple Maps results are already being checked.' });
    running.add(id);
    claimed = true;

    const ipHash = hashIp(ip);
    const deviceOk = await appleAllowedFor(ipHash, ip);
    await appendEvent({ type: 'apple_maps_request', mapId: id, detail: ipHash });
    const { title, lat, lng, address } = report.business;
    let result = { status: 'noted', reason: 'unavailable' };
    let problem = '';
    try {
      if (!deviceOk) {
        result.reason = 'limit';
        problem = 'This device already used its Apple view today.';
      } else if (!appleEnabled()) {
        problem = 'Apple checks are switched off (APPLE_MAPS_ENABLED or SERPAPI_KEY missing).';
      } else if (typeof lat !== 'number' || typeof lng !== 'number') {
        problem = 'This map is too old to have a location saved.';
      } else if ((await appleSearchesLeft()) < 25) {
        problem = 'The SerpApi search allowance is used up.';
      } else {
        // Mark it first so a double click cannot spend the allowance twice.
        await saveResult(`${id}:apple`, { status: 'running', at: new Date().toISOString() });
        await appendEvent({ type: 'apple_maps_scan', mapId: id, detail: ipHash });
        const { lastError, ...scan } = await appleScan({ keyword: report.keyword, lat, lng, title, address });
        if (scan.stats.failed <= 5) result = { status: 'done', createdAt: new Date().toISOString(), ...scan };
        else problem = `${scan.stats.failed} of 25 searches failed: ${lastError}`;
      }
    } catch (err) {
      console.error('Apple scan error:', err.message);
      problem = err.message;
    }
    await saveResult(`${id}:apple`, result);

    await notifyOwner({
      subject: `Apple Maps ${result.status === 'done' ? 'view run' : 'NOT run, follow up'}: ${title}`,
      lines: [
        `Map ID: ${id}`,
        `Search: "${report.keyword}"`,
        result.status === 'done' ? `Found: ${result.stats.found} of 25, top 3: ${result.stats.top3}, could not check: ${result.stats.failed}` : `Reason: ${problem}`,
      ],
    }).catch((err) => console.error('Apple notify error:', err.message));

    return res.status(200).json(result);
  } catch (err) {
    console.error('Map apple error:', err.message);
    await alertFailure(id, '', err.message);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  } finally {
    if (claimed) running.delete(id);
  }
}
