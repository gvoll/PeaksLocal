// Signed owner-only link that runs or re-sends a delayed map (server only).
//   MAP_RETRY_SECRET   optional; without it the link is signed with the Google
//                      service account key, which is already a server secret.
import { createHmac, timingSafeEqual } from 'node:crypto';

function secret() {
  const e = process.env;
  const s = e.MAP_RETRY_SECRET || e.GOOGLE_PRIVATE_KEY_BASE64 || e.GOOGLE_PRIVATE_KEY;
  if (s) return s;
  return e.VERCEL || e.VERCEL_ENV ? '' : 'local-dev-only';
}

const sign = (id, key) => createHmac('sha256', key).update(`map-retry:${id}`).digest('base64url').slice(0, 32);

export function retryUrl(origin, id) {
  const key = secret();
  return key ? `${origin}/api/map-retry?id=${id}&sig=${sign(id, key)}` : '';
}

export function validSignature(id, sig) {
  const key = secret();
  if (!key) return false;
  const want = Buffer.from(sign(id, key));
  const got = Buffer.from(String(sig || ''));
  return got.length === want.length && timingSafeEqual(got, want);
}
