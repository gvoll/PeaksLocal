// Build check for delayed maps: a failed or queued request must be saved, the
// owner's signed link must run and send it once, and failures must be retryable.
// Every outside call is faked and storage is throwaway local files.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import nodemailer from 'nodemailer';

for (const k of ['MAP_SHEET_ID', 'VERCEL', 'VERCEL_ENV', 'TURNSTILE_SECRET_KEY', 'MAP_ALLOWLIST_EMAILS', 'MAP_ALLOWLIST_IPS',
  'MAP_REPEAT_DAYS', 'MAP_SITE_URL', 'MAP_RETRY_SECRET', 'GOOGLE_PRIVATE_KEY', 'GOOGLE_PRIVATE_KEY_BASE64']) delete process.env[k];
Object.assign(process.env, {
  MAP_DEV_DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'map-retry-')), MAP_DAILY_BUDGET_USD: '5',
  DATAFORSEO_LOGIN: 'x', DATAFORSEO_PASSWORD: 'x', RESEND_API_KEY: 'x', MAP_NOTIFY_TO: 'owner@test.local', SMTP_USER: 'x', SMTP_PASS: 'x',
});

const alerts = [];
nodemailer.createTransport = () => ({ sendMail: async (m) => { alerts.push(m); } });
let scanDown = false, emailDown = false, scans = 0;
const sent = [];
globalThis.fetch = async (url, init) => {
  if (String(url).includes('resend')) {
    if (emailDown) return { ok: false, status: 500, json: async () => ({ message: 'down' }) };
    sent.push(JSON.parse(init.body));
    return { ok: true, json: async () => ({ id: `email_${sent.length}` }) };
  }
  if (scanDown) return { ok: false, status: 503 };
  scans++;
  return { ok: true, json: async () => ({ tasks: [{ status_code: 20000, cost: 0.002, result: [{ items: [{ type: 'local_pack', cid: '123456', title: 'Test Co', rank_group: 2 }] }] }] }) };
};
console.error = () => {};

const { default: scan } = await import('../api/map-scan.js');
const { default: retry } = await import('../api/map-retry.js');
const { listLeads } = await import('../src/lib/mapTool/store.js');

function call(handler, req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200, setHeader() {},
      status(c) { this.statusCode = c; return this; },
      json(body) { resolve({ code: this.statusCode, body }); return this; },
      end(body) { resolve({ code: this.statusCode, body }); },
    };
    handler({ headers: { host: 'localhost:3000' }, query: {}, ...req }, res);
  });
}
let n = 0;
const request = (cid = '123456') => call(scan, { method: 'POST', body: {
  name: 'Pat Test', email: `p${++n}@example.com`, keyword: 'plumber', sourcePage: 'tag: facebook / social | first page: /',
  business: { cid, title: 'Test <Co>', lat: 39.7, lng: -104.9 },
} });
const link = () => new URL(alerts.at(-1).text.match(/Run and send it: (\S+)/)[1]);
const open = (u, method = 'GET') => call(retry, { method, query: Object.fromEntries(u.searchParams) });
const lastLead = async () => (await listLeads()).at(-1);

// Scan fails: visitor is told, owner gets the source and a link.
scanDown = true;
assert.equal((await request()).code, 502);
assert.match(alerts.at(-1).text, /Came: tag: facebook/);
let u = link();
scanDown = false;
let r = await open(u);
assert.equal(r.code, 200);
assert.match(r.body, /Run and send now/);
assert.ok(!r.body.includes('<Co>'), 'visitor text is escaped');
assert.equal(scans + sent.length, 0, 'opening the link runs and sends nothing');

const bad = new URL(u); bad.searchParams.set('sig', 'x'.repeat(32));
assert.equal((await open(bad, 'POST')).code, 403);
bad.searchParams.delete('sig');
assert.equal((await open(bad, 'POST')).code, 403);
assert.equal((await open(u, 'PUT')).code, 405);

// Still down, then email down, then fine: the link stays usable.
scanDown = true;
assert.equal((await open(u, 'POST')).code, 502);
scanDown = false; emailDown = true;
assert.equal((await open(u, 'POST')).code, 502);
assert.equal(scans, 25);
emailDown = false;
r = await open(u);
assert.match(r.body, /Send the email now/);
assert.equal((await open(u, 'POST')).code, 200);
assert.equal(scans, 25, 'a saved map is not scanned (and billed) again');
assert.equal(sent.length, 1);
assert.equal((await lastLead()).Status, 'scanned');
assert.equal((await lastLead())['Email sent'], 'email_1');
assert.match((await open(u, 'POST')).body, /Already sent/);
assert.equal(sent.length, 1, 'never emailed twice');

// Daily cap: queued, then run from the link even though the cap is reached.
process.env.MAP_DAILY_BUDGET_USD = '0.001';
assert.equal((await request('999999')).body.status, 'queued');
u = link();
const before = sent.length;
await Promise.all([open(u, 'POST'), new Promise((done) => setTimeout(done, 5)).then(() => open(u, 'POST'))]);
assert.equal(sent.length, before + 1, 'a double click sends one email');

fs.rmSync(process.env.MAP_DEV_DATA_DIR, { recursive: true, force: true });
console.log('[check-map-retry] delayed maps run and send once.');
