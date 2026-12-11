// Resend webhook: saves email delivery events (delivered, bounced, complained...)
// to the Map Events tab, because Resend keeps its own logs for only 30 days.
//   RESEND_WEBHOOK_SECRET  signing secret from Resend (starts with whsec_)
import { createHmac, timingSafeEqual } from 'node:crypto';
import { appendEvent } from '../src/lib/mapTool/store.js';

async function readRaw(req) {
  if (typeof req.rawBody === 'string') return req.rawBody;
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8');
}

// Resend signs webhooks the Svix way: HMAC-SHA256 of "id.timestamp.body".
export function verifySignature(secret, headers, raw) {
  const id = headers['svix-id'];
  const ts = headers['svix-timestamp'];
  const sigs = String(headers['svix-signature'] || '');
  if (!secret || !id || !ts || !sigs) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = Buffer.from(String(secret).replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${ts}.${raw}`).digest();
  return sigs.split(' ').some((part) => {
    const [, sig] = part.split(',');
    if (!sig) return false;
    const given = Buffer.from(sig, 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const raw = await readRaw(req);
  if (!verifySignature(process.env.RESEND_WEBHOOK_SECRET, req.headers, raw)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON' });
  }
  const d = event.data || {};
  const tags = d.tags || {};
  const mapId = Array.isArray(tags) ? (tags.find((t) => t.name === 'map_id') || {}).value : tags.map_id;
  try {
    await appendEvent({
      type: String(event.type || ''),
      mapId: mapId || '',
      emailId: d.email_id || '',
      to: Array.isArray(d.to) ? d.to.join(', ') : String(d.to || ''),
      detail: String(d.bounce?.message || d.subject || '').slice(0, 300),
    });
  } catch (err) {
    console.error('Map webhook save error:', err.message);
    return res.status(500).json({ error: 'Save failed' });
  }
  return res.status(200).json({ received: true });
}
