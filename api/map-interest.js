// "I want more maps" button: records demand for Phase 2 (paid maps).
import { appendEvent, getResult, listEvents, listLeads } from '../src/lib/mapTool/store.js';
import { notifyOwner } from '../src/lib/mapTool/email.js';

async function alertOwner(id, report, choice) {
  const lead = await listLeads().then((all) => all.find((l) => l['Map ID'] === id)).catch(() => null);
  await notifyOwner({
    subject: `Wants more maps, follow up: ${report.business.title}`,
    lines: [
      lead ? `${lead.Name} <${lead.Email}>${lead.Phone ? `, ${lead.Phone}` : ''}` : 'Contact details: see the Map Leads tab.',
      `Search: "${report.keyword}"`,
      `Wants: ${choice || 'not said'}`,
      `Map ID: ${id}`,
    ],
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const id = String(req.body?.id || '');
  if (!/^[A-Za-z0-9_-]{16}$/.test(id)) return res.status(400).json({ error: 'Invalid map' });
  // Letters only: this goes into the alert and the Sheet.
  const choice = String(req.body?.choice || '').replace(/[^A-Za-z ,]/g, '').slice(0, 60);
  try {
    const report = await getResult(id);
    if (!report) return res.status(404).json({ error: 'Map not found' });
    // One alert per map, however many times the button is pressed.
    const asked = (await listEvents()).some((e) => e.type === 'more_maps_click' && e.mapId === id);
    await appendEvent({ type: 'more_maps_click', mapId: id, detail: choice });
    // The click is already saved, so a problem with the alert must not fail it.
    if (!asked) await alertOwner(id, report, choice).catch((err) => console.error('Map interest alert error:', err.message));
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Map interest error:', err.message);
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
