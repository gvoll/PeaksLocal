// Owner-only: run a delayed map (daily cap or failed scan), or re-send a map
// email that failed. Opened from the alert email. GET only shows a button, so
// mail scanners that open links cannot spend money or email anyone.
import { escapeHtml } from '../src/lib/emailSafety.js';
import { scanGrid } from '../src/lib/mapTool/dataforseo.js';
import { getResult, saveResult, listLeads, findLead, updateLead } from '../src/lib/mapTool/store.js';
import { buildReport, scanProblem } from '../src/lib/mapTool/report.js';
import { sendMapEmail } from '../src/lib/mapTool/email.js';
import { validSignature } from '../src/lib/mapTool/retry.js';

const BUSY_MS = 3 * 60_000;

function page(res, status, title, lines, button = '') {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="font-family:Helvetica,Arial,sans-serif;max-width:480px;margin:32px auto;padding:0 20px;color:#0f2540;line-height:1.6">
<h1 style="font-size:22px">${escapeHtml(title)}</h1>${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('')}
${button ? `<form method="post"><button type="submit" style="background:#1e6b3c;color:#fff;border:0;border-radius:6px;padding:14px 24px;font-size:16px;font-weight:700;cursor:pointer">${escapeHtml(button)}</button></form>` : ''}
</body></html>`);
}

const isSent = (v) => Boolean(v) && !String(v).startsWith('failed') && !String(v).startsWith('sending');

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return page(res, 405, 'Not allowed', []);
  const id = String(req.query?.id || '');
  if (!/^[A-Za-z0-9_-]{16}$/.test(id) || !validSignature(id, req.query?.sig)) {
    return page(res, 403, 'This link is not valid', ['Open the newest link from the alert email.']);
  }

  try {
    const found = await findLead(id);
    if (!found) return page(res, 404, 'Request not found', ['No row with this Map ID in Map Leads.']);
    const { lead, ref } = found;
    const who = [`${lead.Business}, search "${lead['Search term']}"`, `${lead.Name} <${lead.Email}>`];

    const newer = (await listLeads()).find((l) => l['Map ID'] !== id && l.Email.toLowerCase() === lead.Email.toLowerCase() &&
      l['Google CID'] === lead['Google CID'] && l.Timestamp >= lead.Timestamp && isSent(l['Email sent']));
    if (isSent(lead['Email sent']) || newer) {
      return page(res, 200, 'Already sent. Nothing to do.', [...who, newer ? 'They requested it again and received that map.' : 'The map email has gone out.']);
    }
    const sending = Number(String(lead['Email sent']).split(' ')[1]);
    if (String(lead['Email sent']).startsWith('sending') && Date.now() - sending < BUSY_MS) {
      return page(res, 409, 'Already running', [...who, 'Wait a few minutes, then reload.']);
    }

    let report = await getResult(id);
    const request = report ? null : await getResult(`${id}:request`);
    if (!report && !request) {
      return page(res, 422, 'Cannot run this one here', [...who, 'The business location was not saved with this request. Run it by hand.']);
    }

    if (req.method === 'GET') {
      return page(res, 200, 'Delayed map', [...who, `Status: ${lead.Status}`, report ? 'The map is ready. Only the email needs sending.' : 'This runs the map (about $0.05) and emails it.'], report ? 'Send the email now' : 'Run and send now');
    }

    lead['Email sent'] = `sending ${Date.now()}`;
    await updateLead(ref, lead);
    try {
      if (!report) {
        const { points } = await scanGrid({ keyword: request.keyword, lat: request.business.lat, lng: request.business.lng, cid: request.business.cid });
        report = buildReport({ id, business: request.business, keyword: request.keyword, points });
        const problem = scanProblem(report.stats);
        if (problem) throw new Error(problem);
        await saveResult(id, report);
      }
      lead.Status = 'scanned';
      lead.Found = `${report.stats.found} of ${report.stats.total}`;
      lead['Avg rank'] = report.stats.avg ?? '';
      lead['Top 3'] = report.stats.top3;
      const origin = (process.env.MAP_SITE_URL || 'https://www.peakslocal.com').replace(/\/$/, '');
      lead['Email sent'] = (await sendMapEmail({ to: lead.Email, report, firstName: lead.Name.split(/\s+/)[0], resultUrl: `${origin}/map/r/${id}`, wantsApple: false })) || 'yes';
    } catch (err) {
      console.error('Map retry error:', err.message);
      lead['Email sent'] = `failed: ${err.message}`.slice(0, 200);
      await updateLead(ref, lead).catch((e) => console.error('Map lead update error:', e.message));
      return page(res, 502, 'That did not work', [...who, `Reason: ${err.message}`, 'Nothing was sent. You can try again.'], 'Try again');
    }
    await updateLead(ref, lead).catch((err) => console.error('Map lead update error:', err.message));
    return page(res, 200, 'Sent', [...who, request?.wantsApple ? 'They asked for the Apple Maps view. Their report page has the button for it.' : 'The map is on its way.']);
  } catch (err) {
    console.error('Map retry error:', err.message);
    return page(res, 500, 'Something went wrong', ['Nothing was sent. Reload to try again.', `Reason: ${err.message}`]);
  }
}
