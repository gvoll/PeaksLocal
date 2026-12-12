// "Also want your Apple Maps view?" Records the request and, when live checks
// are on and the free allowance covers it, runs one 25-location Apple scan.
import { appleEnabled, appleSearchesLeft, appleScan } from '../src/lib/mapTool/appleMaps.js';
import { appendEvent, getResult, saveResult } from '../src/lib/mapTool/store.js';
import { notifyOwner } from '../src/lib/mapTool/email.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const id = String(req.body?.id || '');
  if (!/^[A-Za-z0-9_-]{16}$/.test(id)) return res.status(400).json({ error: 'Invalid map' });

  try {
    const report = await getResult(id);
    if (!report) return res.status(404).json({ error: 'Map not found' });

    // Once per map: a saved result or an earlier request is never run again.
    const earlier = await getResult(`${id}:apple`);
    if (earlier) return res.status(200).json(earlier);

    await appendEvent({ type: 'apple_maps_request', mapId: id });
    const { title, lat, lng } = report.business;
    let result = { status: 'noted' };

    const ready = appleEnabled() && typeof lat === 'number' && typeof lng === 'number' && (await appleSearchesLeft()) >= 25;
    if (ready) {
      // Mark it first so a double click cannot spend the allowance twice.
      await saveResult(`${id}:apple`, { status: 'noted' });
      const scan = await appleScan({ keyword: report.keyword, lat, lng, title });
      if (scan.stats.failed <= 5) result = { status: 'done', createdAt: new Date().toISOString(), ...scan };
    }
    await saveResult(`${id}:apple`, result);

    await notifyOwner({
      subject: `Apple Maps ${result.status === 'done' ? 'view run' : 'request to follow up'}: ${title}`,
      lines: [
        `Map ID: ${id}`,
        `Search: "${report.keyword}"`,
        result.status === 'done' ? `Found: ${result.stats.found} of 25, top 3: ${result.stats.top3}` : 'Not run (checks off, allowance used up, or the scan failed).',
      ],
    }).catch((err) => console.error('Apple notify error:', err.message));

    return res.status(200).json(result);
  } catch (err) {
    console.error('Map apple error:', err.message);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
