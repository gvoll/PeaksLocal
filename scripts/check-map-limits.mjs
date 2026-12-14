// Build check for the free-map repeat limits. Runs checkScanAllowed against
// throwaway local files, never the real Sheet.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkScanAllowed } from '../src/lib/mapTool/guards.js';
import { appendLead } from '../src/lib/mapTool/store.js';

// Force the file backend, including on Vercel builds where the Sheet is configured.
for (const k of ['MAP_SHEET_ID', 'VERCEL', 'VERCEL_ENV', 'MAP_ALLOWLIST_IPS', 'MAP_REPEAT_DAYS', 'MAP_DAILY_BUDGET_USD']) delete process.env[k];
process.env.MAP_DEV_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'map-limits-'));
process.env.MAP_ALLOWLIST_EMAILS = 'Owner@Example.com';

const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
const lead = (Email, cid, extra = {}) =>
  appendLead({ Timestamp: daysAgo(1), Status: 'scanned', Email, 'Google CID': cid, 'IP hash': 'x', ...extra });
const ask = async (email, cid) => (await checkScanAllowed({ email, cid, ipHash: 'visitor' })).reason || 'ok';

await lead('owner@example.com', '111');
await lead('joe@example.com', '222');
await lead('old@example.com', '333', { Timestamp: daysAgo(61) });
await lead('failed@example.com', '444', { Status: 'scan failed' });

assert.equal(await ask('prospect@example.com', '111'), 'ok', 'a map the owner ran must not block the business');
assert.equal(await ask('other@example.com', '222'), 'repeat_business');
assert.equal(await ask('JOE@example.com', '999'), 'repeat_email');
assert.equal(await ask('new@example.com', '333'), 'ok', 'older than 60 days');
assert.equal(await ask('failed@example.com', '444'), 'ok', 'failed scans do not count');
assert.equal(await ask('owner@example.com', '222'), 'ok', 'owner can run any business');

await lead('prospect@example.com', '111');
assert.equal(await ask('second@example.com', '111'), 'repeat_business', "the prospect's own map counts");

process.env.MAP_ALLOWLIST_EMAILS = '';
assert.equal(await ask('owner@example.com', '999'), 'repeat_email', 'no exempt list: normal limits');

fs.rmSync(process.env.MAP_DEV_DATA_DIR, { recursive: true, force: true });
console.log('[check-map-limits] repeat limits behave.');
