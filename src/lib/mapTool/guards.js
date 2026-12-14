// Limits and bot checks for the map tool (server only).
//   MAP_DAILY_BUDGET_USD    estimated DataForSEO spend per day (default 5)
//   MAP_REPEAT_DAYS         one free map per business and per email (default 60)
//   MAP_IP_SALT             salt for hashing visitor IPs (never store raw IPs)
//   MAP_ALLOWLIST_EMAILS    comma list of emails that skip the repeat and per-device map limits (testing, maps
//                           run for prospects); their maps don't count against the business either
//   MAP_ALLOWLIST_IPS       comma list of IPv4/IPv6 addresses that skip the per-device lookup and map limits (testing)
//   TURNSTILE_SECRET_KEY    Cloudflare Turnstile secret; when unset the check is skipped

import { createHash } from 'node:crypto';
import { listEvents, listLeads, listLookups } from './store.js';

export const COST = { lookup: 0.013, map: 0.05 };
export const IP_MAPS_PER_DAY = 5;
// The free Apple allowance is small, so one live view per device per day.
const IP_APPLE_PER_DAY = 1;
export const IP_LOOKUPS_PER_DAY = 30;
// Warn the visitor once they have used this share of the day's lookups.
export const LOOKUP_WARN_AT = Math.ceil(IP_LOOKUPS_PER_DAY * 0.75);

export function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
}

// IPv6 addresses are compared by their /64 prefix, because home connections rotate the
// last 64 bits (privacy addresses) while the prefix stays put. IPv4 compares exactly.
function expandV6(ip) {
  let s = ip.toLowerCase().split('%')[0];
  if (s.includes('.')) return null; // IPv4-mapped forms are not handled
  const [head, tail] = s.split('::');
  const h = head ? head.split(':') : [];
  const t = tail !== undefined ? (tail ? tail.split(':') : []) : [];
  if (tail === undefined && h.length !== 8) return null;
  const mid = tail !== undefined ? Array(Math.max(0, 8 - h.length - t.length)).fill('0') : [];
  const parts = [...h, ...mid, ...t].map((x) => x.padStart(4, '0'));
  return parts.length === 8 && parts.every((x) => /^[0-9a-f]{4}$/.test(x)) ? parts : null;
}

export function isAllowlistedIp(ip) {
  const list = (process.env.MAP_ALLOWLIST_IPS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!ip || !list.length) return false;
  if (!ip.includes(':')) return list.includes(ip);
  const mine = expandV6(ip);
  if (!mine) return false;
  return list.some((entry) => {
    if (!entry.includes(':')) return false;
    const e = expandV6(entry);
    return e && e.slice(0, 4).join(':') === mine.slice(0, 4).join(':');
  });
}

export function hashIp(ip) {
  return createHash('sha256').update(`${process.env.MAP_IP_SALT || 'peakslocal-map'}|${ip}`).digest('hex').slice(0, 16);
}

// Calendar day in Denver, so the daily cap resets at local midnight.
export function denverDay(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver' }).format(date);
}

function budget() {
  const n = Number(process.env.MAP_DAILY_BUDGET_USD);
  return Number.isFinite(n) && n > 0 ? n : 5;
}

function repeatDays() {
  const n = Number(process.env.MAP_REPEAT_DAYS);
  return Number.isFinite(n) && n > 0 ? n : 60;
}

async function spentToday() {
  const today = denverDay();
  const [leads, lookups] = await Promise.all([listLeads(), listLookups()]);
  const scansToday = leads.filter((l) => l.Status === 'scanned' && l.Timestamp && denverDay(new Date(l.Timestamp)) === today).length;
  const lookupsToday = lookups.filter((l) => l.ts && denverDay(new Date(l.ts)) === today);
  return { leads, lookups: lookupsToday, usd: scansToday * COST.map + lookupsToday.length * COST.lookup };
}

export async function checkLookupAllowed(ipHash, ip = '') {
  const s = await spentToday();
  if (s.usd + COST.lookup > budget()) return { ok: false, reason: 'busy' };
  if (isAllowlistedIp(ip)) return { ok: true, used: 0 };
  const used = s.lookups.filter((l) => l.ipHash === ipHash).length;
  if (used >= IP_LOOKUPS_PER_DAY) return { ok: false, reason: 'ip' };
  return { ok: true, used };
}

// Returns { ok } or { ok:false, reason } where reason is repeat_email,
// repeat_business, ip, or over_budget (over_budget means: save and queue).
export async function checkScanAllowed({ email, cid, ipHash, ip = '' }) {
  const s = await spentToday();
  const allow = (process.env.MAP_ALLOWLIST_EMAILS || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  const since = Date.now() - repeatDays() * 86_400_000;
  const recent = s.leads.filter((l) => l.Timestamp && Date.parse(l.Timestamp) >= since && l.Status !== 'scan failed');
  const testUser = allow.includes(email.toLowerCase());
  if (!testUser) {
    if (recent.some((l) => l.Email.toLowerCase() === email.toLowerCase())) return { ok: false, reason: 'repeat_email' };
    // Maps run by an exempt email (the owner running one for a prospect) don't use up
    // the business's free map.
    const theirs = recent.filter((l) => !allow.includes(l.Email.toLowerCase()));
    if (theirs.some((l) => l['Google CID'] === cid)) return { ok: false, reason: 'repeat_business' };
  }
  const today = denverDay();
  const ipToday = s.leads.filter((l) => l['IP hash'] === ipHash && l.Timestamp && denverDay(new Date(l.Timestamp)) === today).length;
  if (!testUser && !isAllowlistedIp(ip) && ipToday >= IP_MAPS_PER_DAY) return { ok: false, reason: 'ip' };
  if (s.usd + COST.map > budget()) return { ok: false, reason: 'over_budget' };
  return { ok: true };
}

export async function appleAllowedFor(ipHash, ip = '') {
  if (isAllowlistedIp(ip)) return true;
  const today = denverDay();
  const used = (await listEvents()).filter((e) => e.type === 'apple_maps_scan' && e.detail === ipHash && e.ts && denverDay(new Date(e.ts)) === today).length;
  return used < IP_APPLE_PER_DAY;
}

export async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: String(token), remoteip: ip }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json();
    return data.success === true;
  } catch {
    return false;
  }
}
