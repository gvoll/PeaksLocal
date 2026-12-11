// "I want more maps" button: records demand for Phase 2 (paid maps).
import { appendEvent, getResult } from '../src/lib/mapTool/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const id = String(req.body?.id || '');
  if (!/^[A-Za-z0-9_-]{16}$/.test(id)) return res.status(400).json({ error: 'Invalid map' });
  try {
    if (!(await getResult(id))) return res.status(404).json({ error: 'Map not found' });
    await appendEvent({ type: 'more_maps_click', mapId: id, detail: String(req.body?.choice || '').slice(0, 60) });
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Map interest error:', err.message);
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
