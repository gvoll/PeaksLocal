// Returns a stored map result for the results page. The ID is random and
// unguessable; the result holds no contact details.
import { getResult } from '../src/lib/mapTool/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const id = String(req.query?.id || '');
  if (!/^[A-Za-z0-9_-]{16}$/.test(id)) return res.status(404).json({ error: 'Map not found' });
  try {
    const report = await getResult(id);
    if (!report) return res.status(404).json({ error: 'Map not found' });
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('X-Robots-Tag', 'noindex');
    const apple = await getResult(`${id}:apple`);
    // Only a finished view is shown; otherwise the button returns so it can be retried.
    return res.status(200).json(apple?.status === 'done' ? { ...report, apple } : report);
  } catch (err) {
    console.error('Map result error:', err.message);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
