// Free Local SEO Visibility Map, step 2: save the lead, run the 5x5 scan,
// store the result, email the prospect.
import { randomBytes } from 'node:crypto';
import { isValidEmail } from '../src/lib/emailSafety.js';
import { isDisposableEmail } from '../src/lib/mapTool/disposable.js';
import { scanGrid } from '../src/lib/mapTool/dataforseo.js';
import { appendLead, updateLead, saveResult } from '../src/lib/mapTool/store.js';
import { checkScanAllowed, clientIp, hashIp, verifyTurnstile, IP_MAPS_PER_DAY } from '../src/lib/mapTool/guards.js';
import { buildReport, scanProblem } from '../src/lib/mapTool/report.js';
import { sendMapEmail, notifyOwner } from '../src/lib/mapTool/email.js';
import { retryUrl } from '../src/lib/mapTool/retry.js';

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function siteOrigin(req) {
  if (process.env.MAP_SITE_URL) return process.env.MAP_SITE_URL.replace(/\/$/, '');
  const host = String(req.headers.host || 'www.peakslocal.com');
  return `${/^(localhost|127\.0\.0\.1)/.test(host) ? 'http' : 'https'}://${host}`;
}

const LIMIT_MESSAGES = {
  repeat_email: 'This email already received a free map recently. Want a deeper look?',
  repeat_business: 'This business already received a free map recently. Want a deeper look?',
  ip: `You have reached today's limit of ${IP_MAPS_PER_DAY} maps from this internet connection. It resets at midnight Mountain Time.`,
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  if (body.fax) return res.status(200).json({ status: 'queued' });

  const name = str(body.name, 120);
  const email = str(body.email, 254);
  const phone = str(body.phone, 40);
  const keyword = str(body.keyword, 80);
  const b = body.business || {};
  const business = {
    cid: str(b.cid, 40), title: str(b.title, 200), address: str(b.address, 300), city: str(b.city, 100),
    category: str(b.category, 100), lat: num(b.lat), lng: num(b.lng), rating: num(b.rating),
    reviews: num(b.reviews) ?? 0, claimed: typeof b.claimed === 'boolean' ? b.claimed : null, photos: num(b.photos),
  };

  if (!name || !isValidEmail(email) || keyword.length < 2) {
    return res.status(400).json({ error: 'Please fill in your name, a valid email and a search term.' });
  }
  if (isDisposableEmail(email)) {
    return res.status(400).json({ error: 'Please use your regular email address so we can send your map.' });
  }
  if (!/^\d{5,25}$/.test(business.cid) || !business.title || business.lat === null || business.lng === null ||
      Math.abs(business.lat) > 90 || Math.abs(business.lng) > 180) {
    return res.status(400).json({ error: 'Please pick your business again.' });
  }

  const ip = clientIp(req);
  if (!(await verifyTurnstile(body.turnstileToken, ip))) {
    return res.status(400).json({ error: 'The security check did not pass. Please refresh the page and try again.' });
  }
  const ipHash = hashIp(ip);

  let allowed;
  try {
    allowed = await checkScanAllowed({ email, cid: business.cid, ipHash, ip });
  } catch (err) {
    console.error('Map limit check error:', err.message);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
  if (!allowed.ok && allowed.reason !== 'over_budget') {
    return res.status(429).json({ error: LIMIT_MESSAGES[allowed.reason], reason: allowed.reason });
  }

  const id = randomBytes(12).toString('base64url');
  const lead = {
    Timestamp: new Date().toISOString(), 'Map ID': id,
    Status: allowed.ok ? 'scanning' : 'queued (daily cap)',
    Name: name, Email: email, Phone: phone, 'Marketing opt-in': body.optIn === true ? 'yes' : 'no',
    Business: business.title, Address: business.address, City: business.city, Category: business.category,
    'Google CID': business.cid, 'Search term': keyword, 'IP hash': ipHash, 'Source page': str(body.sourcePage, 200),
  };

  // Save the lead first so nothing is lost if the scan or email fails.
  let ref;
  try {
    ref = await appendLead(lead);
  } catch (err) {
    console.error('Map lead save error:', err.message);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }

  // Kept so a delayed or failed map can be run later from the alert email.
  await saveResult(`${id}:request`, { business, keyword, wantsApple: body.wantsApple === true })
    .catch((err) => console.error('Map request save error:', err.message));
  const retry = retryUrl(siteOrigin(req), id);
  const retryLines = retry ? ['', `Run and send it: ${retry}`] : [];
  const source = lead['Source page'] || 'unknown';

  if (!allowed.ok) {
    await notifyOwner({
      subject: `Map tool: daily cap reached, queued map for ${business.title}`,
      lines: [`${name} <${email}> requested a map for ${business.title} ("${keyword}").`, 'Daily spend cap reached. Run it within 1 business day.', `Came: ${source}`, `Map ID: ${id}`, ...retryLines],
    }).catch((err) => console.error('Map notify error:', err.message));
    return res.status(200).json({ status: 'queued' });
  }

  let report;
  try {
    const { points } = await scanGrid({ keyword, lat: business.lat, lng: business.lng, cid: business.cid });
    report = buildReport({ id, business, keyword, points });
    const problem = scanProblem(report.stats);
    if (problem) throw new Error(problem);
    await saveResult(id, report);
  } catch (err) {
    console.error('Map scan error:', err.message);
    lead.Status = 'scan failed';
    await updateLead(ref, lead).catch(() => {});
    await notifyOwner({
      subject: `Map tool: scan failed for ${business.title}`,
      lines: [`${name} <${email}>, "${keyword}"`, `Error: ${err.message}`, `Came: ${source}`, `Map ID: ${id}`, ...retryLines],
    }).catch(() => {});
    return res.status(502).json({ error: 'We could not finish your map right now. We saved your request and will email it to you within 1 business day.' });
  }

  lead.Status = 'scanned';
  lead.Found = `${report.stats.found} of ${report.stats.total}`;
  lead['Avg rank'] = report.stats.avg ?? '';
  lead['Top 3'] = report.stats.top3;

  const resultUrl = `${siteOrigin(req)}/map/r/${id}`;
  try {
    const emailId = await sendMapEmail({ to: email, report, firstName: name.split(/\s+/)[0], resultUrl, wantsApple: body.wantsApple === true });
    lead['Email sent'] = emailId || 'yes';
  } catch (err) {
    console.error('Map email error:', err.message);
    lead['Email sent'] = `failed: ${err.message}`.slice(0, 200);
  }
  await updateLead(ref, lead).catch((err) => console.error('Map lead update error:', err.message));

  await notifyOwner({
    subject: `New map lead: ${business.title}, found ${lead.Found}`,
    lines: [
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone || 'not given'}`,
      `Marketing opt-in: ${lead['Marketing opt-in']}`,
      '',
      `Business: ${business.title}`,
      `City: ${business.city || 'unknown'}`,
      `Address: ${business.address || 'none listed (Service-Area Business)'}`,
      '',
      `Search: "${keyword}"`,
      `Found: ${lead.Found} locations`,
      `Top 3: ${report.stats.top3}`,
      `Average position: ${report.stats.avg ?? 'n/a'}`,
      '',
      `Result: ${resultUrl}`,
      `Came: ${source}`,
      ...(lead['Email sent'].startsWith('failed') ? ['', `THE MAP EMAIL FAILED: ${lead['Email sent']}`, ...retryLines] : []),
      ...(body.wantsApple
        ? ['', 'Apple Maps box: TICKED. A second email should follow with the Apple result. If none arrives within a few minutes, their browser never sent the request, so follow up.']
        : []),
    ],
  }).catch((err) => console.error('Map notify error:', err.message));

  return res.status(200).json({ status: 'done', id });
}
