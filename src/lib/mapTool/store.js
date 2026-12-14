// Storage for the map tool: leads, results, lookups and events.
//
// Production: a Google Sheet (MAP_SHEET_ID) shared with the same service
// account as the audit lead log, with four tabs:
//   Map Leads    one row per map request (saved BEFORE any email is sent)
//   Map Results  Map ID, Timestamp, JSON (so result pages keep working)
//   Map Lookups  business searches, for the per-IP and daily spend limits
//   Map Events   email delivery events and "I want more maps" clicks
//
// Local dev without Sheets credentials: JSON files in the OS temp folder, so
// the whole flow can be tested without touching the real Sheet.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sheetsCredentials, sheetsAppend, sheetsGet, sheetsUpdate } from '../sheetsLog.js';

export const LEAD_COLUMNS = [
  'Timestamp', 'Map ID', 'Status', 'Name', 'Email', 'Phone', 'Marketing opt-in',
  'Business', 'Address', 'City', 'Category', 'Google CID', 'Search term',
  'Found', 'Avg rank', 'Top 3', 'Email sent', 'IP hash', 'Source page',
];
const TABS = { leads: 'Map Leads', results: 'Map Results', lookups: 'Map Lookups', events: 'Map Events' };

function backend() {
  const creds = sheetsCredentials();
  const sheetId = (process.env.MAP_SHEET_ID || '').trim();
  if (creds && sheetId) return { kind: 'sheets', creds, sheetId };
  // Never fall back to temp files on Vercel (production OR preview): they vanish
  // between requests, so a missing env var would silently lose every lead.
  if (process.env.VERCEL || process.env.VERCEL_ENV) {
    throw new Error('Map storage is not configured (need MAP_SHEET_ID and GOOGLE_* env vars in this environment)');
  }
  return { kind: 'file', dir: process.env.MAP_DEV_DATA_DIR || path.join(os.tmpdir(), 'peakslocal-map-dev') };
}

// ---- file backend (dev only) ----
function fileRows(b, tab) {
  try {
    return JSON.parse(fs.readFileSync(path.join(b.dir, `${tab}.json`), 'utf8'));
  } catch {
    return [];
  }
}
function fileWrite(b, tab, rows) {
  fs.mkdirSync(b.dir, { recursive: true });
  fs.writeFileSync(path.join(b.dir, `${tab}.json`), JSON.stringify(rows, null, 1));
}

async function append(tab, row) {
  const b = backend();
  if (b.kind === 'sheets') return sheetsAppend(b.creds, b.sheetId, tab, [row]);
  const rows = fileRows(b, tab);
  rows.push(row);
  fileWrite(b, tab, rows);
  return `${tab}#${rows.length - 1}`;
}

async function readAll(tab, lastCol) {
  const b = backend();
  if (b.kind === 'sheets') return sheetsGet(b.creds, b.sheetId, `'${tab}'!A2:${lastCol}`);
  return fileRows(b, tab);
}

// ---- leads ----
export function leadRow(lead) {
  return LEAD_COLUMNS.map((c) => (lead[c] ?? '') === null ? '' : String(lead[c] ?? ''));
}

export async function appendLead(lead) {
  return append(TABS.leads, leadRow(lead));
}

// ref is what appendLead returned. Rewrites the whole row with the new values.
export async function updateLead(ref, lead) {
  if (!ref) return;
  const b = backend();
  if (b.kind === 'sheets') return sheetsUpdate(b.creds, b.sheetId, ref, [leadRow(lead)]);
  const i = Number(String(ref).split('#')[1]);
  const rows = fileRows(b, TABS.leads);
  rows[i] = leadRow(lead);
  fileWrite(b, TABS.leads, rows);
}

export async function listLeads() {
  const rows = await readAll(TABS.leads, 'S');
  return rows.map((r) => Object.fromEntries(LEAD_COLUMNS.map((c, i) => [c, r[i] ?? ''])));
}

// The lead for a Map ID, plus the ref updateLead needs (row 1 is the header).
export async function findLead(id) {
  const leads = await listLeads();
  const i = leads.findIndex((l) => l['Map ID'] === id);
  if (i < 0) return null;
  const ref = backend().kind === 'sheets' ? `'${TABS.leads}'!A${i + 2}:S${i + 2}` : `${TABS.leads}#${i}`;
  return { lead: leads[i], ref };
}

// ---- lookups ----
export async function appendLookup({ ipHash, query, count }) {
  return append(TABS.lookups, [new Date().toISOString(), ipHash, query, String(count)]);
}
export async function listLookups() {
  const rows = await readAll(TABS.lookups, 'D');
  return rows.map((r) => ({ ts: r[0], ipHash: r[1] }));
}

// ---- results ----
export async function saveResult(id, data) {
  return append(TABS.results, [id, new Date().toISOString(), JSON.stringify(data)]);
}
export async function getResult(id) {
  const rows = await readAll(TABS.results, 'C');
  for (let i = rows.length - 1; i >= 0; i--) {
    if (rows[i][0] === id) {
      try {
        return JSON.parse(rows[i][2]);
      } catch {
        return null;
      }
    }
  }
  return null;
}

// ---- events ----
export async function listEvents() {
  const rows = await readAll(TABS.events, 'F');
  return rows.map((r) => ({ ts: r[0], type: r[1], mapId: r[2], detail: r[5] }));
}
export async function appendEvent({ type, mapId = '', emailId = '', to = '', detail = '' }) {
  return append(TABS.events, [new Date().toISOString(), type, mapId, emailId, to, detail]);
}
