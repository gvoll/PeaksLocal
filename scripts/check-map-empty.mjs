// Build check: a scan whose points mostly return NO results (a silent data change, not an
// error) must be treated as failed, saved for retry and alerted, never shown as a map.
// Normal cases (business simply not found, a few empty points, errors under the limit) must
// still produce a map. Every outside call is faked and storage is throwaway local files.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import nodemailer from 'nodemailer';

for (const k of ['MAP_SHEET_ID', 'VERCEL', 'VERCEL_ENV', 'TURNSTILE_SECRET_KEY', 'MAP_ALLOWLIST_EMAILS', 'MAP_ALLOWLIST_IPS',
  'MAP_REPEAT_DAYS', 'MAP_SITE_URL', 'MAP_RETRY_SECRET', 'GOOGLE_PRIVATE_KEY', 'GOOGLE_PRIVATE_KEY_BASE64']) delete process.env[k];
Object.assign(process.env, {
  MAP_DEV_DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'map-empty-')), MAP_DAILY_BUDGET_USD: '5',
  DATAFORSEO_LOGIN: 'x', DATAFORSEO_PASSWORD: 'x', RESEND_API_KEY: 'x', MAP_NOTIFY_TO: 'owner@test.local', SMTP_USER: 'x', SMTP_PASS: 'x',
});

const alerts = [];
nodemailer.createTransport = () => ({ sendMail: async (m) => { alerts.push(m); } });
let mode = 'normal', calls = 0;
const sent = [];
const hit = { type: 'local_pack', cid: '123456', title: 'Test Co', rank_group: 2 };
const other = { type: 'local_pack', cid: '999', title: 'Other Co', rank_group: 1 };
globalThis.fetch = async (url, init) => {
  if (String(url).includes('resend')) { sent.push(JSON.parse(init.body)); return { ok: true, json: async () => ({ id: 'e1' }) }; }
  const n = calls++ % 25;
  let items = [hit];
  if (mode === 'allEmpty') items = [];
  if (mode === 'majorityEmpty') items = n < 13 ? [] : [hit];
  if (mode === 'fewEmpty') items = n < 4 ? [] : [hit];
  if (mode === 'notFound') items = [other];
  return { ok: true, json: async () => ({ tasks: [{ status_code: 20000, cost: 0.002, result: [{ items }] }] }) };
};
console.error = () => {};

const { default: scan } = await import('../api/map-scan.js');
const { scanProblem } = await import('../src/lib/mapTool/report.js');

// The rule itself.
assert.equal(scanProblem({ failed: 5, empty: 12 }), '');
assert.match(scanProblem({ failed: 6, empty: 0 }), /6 of 25 points failed/);
assert.match(scanProblem({ failed: 0, empty: 13 }), /13 of 25 points returned no results/);
assert.equal(scanProblem({ failed: 0 }), '');

function call(req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200, setHeader() {},
      status(c) { this.statusCode = c; return this; },
      json(body) { resolve({ code: this.statusCode, body }); return this; },
      end(body) { resolve({ code: this.statusCode, body }); },
    };
    scan({ headers: { host: 'localhost:3000' }, query: {}, ...req }, res);
  });
}
let n = 0;
const request = () => call({ method: 'POST', body: {
  name: 'Pat Test', email: `p${++n}@example.com`, keyword: 'plumber', sourcePage: '/',
  business: { cid: String(100000 + n), title: 'Test Co', lat: 39.7, lng: -104.9 },
} });

// Every point empty: visitor gets the "saved, within 1 business day" message, owner is alerted
// with the reason, and no map email goes out.
mode = 'allEmpty';
let r = await request();
assert.equal(r.code, 502);
assert.match(alerts.at(-1).subject, /scan failed/);
assert.match(alerts.at(-1).text, /returned no results at all/);
assert.equal(sent.length, 0, 'no map email goes out for an all-empty scan');

// More than half empty: same.
mode = 'majorityEmpty';
assert.equal((await request()).code, 502);
assert.equal(sent.length, 0);

// A few empty points: still a normal map.
mode = 'fewEmpty';
assert.equal((await request()).code, 200);
assert.equal(sent.length, 1, 'map email sent');

// Business simply not found but results exist everywhere: still a normal map.
mode = 'notFound';
assert.equal((await request()).code, 200);
assert.equal(sent.length, 2);

console.log('map empty-results check: ok');
