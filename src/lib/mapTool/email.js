// Emails for the map tool (server only).
//   RESEND_API_KEY   Resend key with sending access
//   MAP_EMAIL_FROM   default "PeaksLocal <maps@mail.peakslocal.com>"
//   MAP_NOTIFY_TO    where new-map alerts go (via the site's Titan SMTP); unset = no alert

import nodemailer from 'nodemailer';
import { escapeHtml } from '../emailSafety.js';
import { TONE_COLORS, TONE_TEXT, toneForRank, labelForRank } from './tones.js';
import { TOP3_BANDS, GOOGLE_ONLY_NOTE, topThreeSummary } from './summary.js';

const REPLY_TO = 'contact@peakslocal.com';
// Tagged so GA4 can tell which audit requests started from the map email.
const AUDIT_URL = 'https://www.peakslocal.com/audit?utm_source=map_email&utm_medium=email&utm_campaign=map_tool';
const AUDIT_HEADLINE = 'Get a comprehensive FREE Full Local SEO Audit of your business';
const AUDIT_BULLETS = [
  'A current snapshot of the local visibility of your business',
  'Local SEO Report Card: your status across 7 key areas',
  'Visibility map plus an AI snapshot of how often AI names you',
];
const AUDIT_NOTE = 'Emailed within one business day, with a free 15-minute walkthrough. No obligation, no sales pressure.';

function gridTable(ranks, stamp = '') {
  const rows = [];
  for (let r = 0; r < 5; r++) {
    const cells = ranks.slice(r * 5, r * 5 + 5).map((rank) => {
      const tone = toneForRank(rank);
      return `<td align="center" style="width:44px;height:44px;padding:3px;"><div style="width:38px;height:38px;border-radius:19px;background:${TONE_COLORS[tone]};color:${TONE_TEXT[tone] || '#ffffff'};font:600 13px/38px Helvetica,Arial,sans-serif;text-align:center;">${labelForRank(rank)}</div></td>`;
    });
    rows.push(`<tr>${cells.join('')}</tr>`);
  }
  // Watermark row inside the grid card so a screenshot or crop of the map keeps it.
  rows.push(`<tr><td colspan="5" align="center" style="padding:6px 4px 4px;font:600 10px Helvetica,Arial,sans-serif;color:#4a6080;letter-spacing:0.3px;white-space:nowrap;">PeaksLocal · peakslocal.com/map${stamp ? ` · ${stamp}` : ''}</td></tr>`);
  return `<table cellpadding="0" cellspacing="0" role="presentation" style="background:#e8eee6;border-radius:8px;padding:6px;margin:0 auto;">${rows.join('')}</table>`;
}

// Table-based so it holds up in email clients.
function scaleTable({ band, markerPct }) {
  const font = 'font:12px/1.4 Helvetica,Arial,sans-serif;color:#1a2b4a;';
  const marker = markerPct < 50
    ? `<td width="${markerPct - 2}%"></td><td style="${font}font-weight:700;">&#9660; You</td>`
    : `<td width="${markerPct + 2}%" align="right" style="${font}font-weight:700;">You &#9660;</td><td></td>`;
  const widths = TOP3_BANDS.map((b) => Math.round(((b.max - b.min + 1) / 26) * 100));
  const bars = TOP3_BANDS.map((b, i) => `<td width="${widths[i]}%" height="12" style="background:${b.color};font-size:1px;line-height:12px;border-right:2px solid #ffffff;">&nbsp;</td>`).join('');
  const ranges = TOP3_BANDS.map((b) => `<td style="${font}color:#4a6080;font-size:11px;padding-top:2px;">${b.min} to ${b.max}</td>`).join('');
  const legend = (b) => `<td width="50%" style="${font}padding:5px 8px;border:2px solid ${b === band ? b.color : '#ffffff'};border-radius:6px;"><span style="color:${b.color};">&#9632;</span> ${b === band ? `<strong>${b.label}</strong>` : b.label}</td>`;
  const t = 'width="100%" cellpadding="0" cellspacing="0" role="presentation"';
  return `<table ${t}><tr>${marker}</tr></table><table ${t}><tr>${bars}</tr><tr>${ranges}</tr></table><table ${t} style="margin-top:10px;"><tr>${legend(TOP3_BANDS[0])}${legend(TOP3_BANDS[1])}</tr><tr>${legend(TOP3_BANDS[2])}${legend(TOP3_BANDS[3])}</tr></table>`;
}

export function mapEmail({ report, firstName, resultUrl, wantsApple = false }) {
  // Tagged so GA4 can credit visits to the map email.
  const mapUrl = `${resultUrl}?utm_source=map_email&utm_medium=email&utm_campaign=map_tool`;
  // The Apple view is made on the results page, after this email has gone.
  const appleLine = wantsApple
    ? 'Your Apple Maps results are on your results page. If they have not loaded, tap the Apple Maps button there.'
    : 'Want your Apple Maps results too? They are free on your results page.';
  const b = report.business;
  const s = report.stats;
  const subject = `Your Local SEO Visibility Map for ${b.title}`;
  const hi = firstName ? `Hi ${escapeHtml(firstName)},` : 'Hi,';
  const summary = topThreeSummary(report);
  const takeaways = summary.takeaways.slice(0, 2);
  const preheader = `You appear at ${s.found} of ${s.total} locations, ${s.top3} in the top 3. See what that means.`;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f4f6f8;">${preheader}</div>
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#f4f6f8;padding:32px 0;"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" role="presentation" style="max-width:560px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;">
<tr><td style="background:#0f2440;padding:24px 32px;"><p style="margin:0;color:#ffffff;font-size:18px;font-weight:700;">PeaksLocal</p><p style="margin:4px 0 0;color:#8aa0b8;font-size:12px;letter-spacing:1px;text-transform:uppercase;">Local SEO Visibility Map</p></td></tr>
<tr><td style="padding:28px 32px 8px;color:#0d1f35;font-size:15px;line-height:1.6;">
<p style="margin:0 0 12px;">${hi}</p>
<p style="margin:0 0 16px;">Here is where <strong>${escapeHtml(b.title)}</strong> shows up on <strong>Google Maps</strong> when people search <strong>"${escapeHtml(report.keyword)}"</strong> from 25 locations around your business.</p>
</td></tr>
<tr><td style="padding:0 32px;"><div style="background:#eef6f0;border-radius:8px;padding:9px 12px;margin:0 0 10px;text-align:center;color:#0f2440;font:800 18px Helvetica,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;">Google Maps</div>${gridTable(report.ranks, new Date(report.createdAt).toLocaleDateString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium' }))}
<p style="margin:14px 0 4px;color:#1a2b4a;font:600 11px Helvetica,Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;">How to read your map</p>
<ul style="margin:0;padding-left:18px;color:#4a6080;font:13px/1.5 Helvetica,Arial,sans-serif;"><li>Each dot is one location near your business.</li><li>The number is your position there (1 is best).</li><li>Gray means not in the top 20.</li></ul><p style="margin:10px 0 0;color:#4a6080;font:italic 12px/1.5 Helvetica,Arial,sans-serif;">${GOOGLE_ONLY_NOTE}</p><p style="margin:10px 0 0;color:#0d1f35;font:13px/1.5 Helvetica,Arial,sans-serif;">${appleLine} <a href="${escapeHtml(mapUrl)}" style="color:#1e6b3c;font-weight:700;">Open your results</a></p></td></tr>
<tr><td style="padding:20px 32px 0;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr>
<td align="center" style="background:#f0f2f5;border-radius:8px;padding:12px;"><div style="font-size:22px;font-weight:700;color:#0f2440;">${s.found} of ${s.total}</div><div style="font-size:12px;color:#4a6080;">locations where you appear</div></td>
<td style="width:8px;"></td>
<td align="center" style="background:#f0f2f5;border-radius:8px;padding:12px;"><div style="font-size:22px;font-weight:700;color:#0f2440;">${s.top3}</div><div style="font-size:12px;color:#4a6080;">top 3 locations</div></td>
<td style="width:8px;"></td>
<td align="center" style="background:#f0f2f5;border-radius:8px;padding:12px;"><div style="font-size:22px;font-weight:700;color:#0f2440;">${s.avg ?? 'n/a'}</div><div style="font-size:12px;color:#4a6080;">average position</div></td>
</tr></table></td></tr>
<tr><td style="padding:22px 32px 0;color:#0d1f35;font-size:15px;line-height:1.55;">
<p style="margin:0 0 6px;font-weight:700;">${summary.sentence}</p>
<p style="margin:0 0 12px;color:#4a6080;font-size:13px;">${summary.coverage}</p>
${scaleTable(summary)}</td></tr>
${takeaways.length ? `<tr><td style="padding:16px 32px 0;"><div style="border-left:4px solid #1e6b3c;background:#f0f7f2;padding:12px 16px;color:#0d1f35;font-size:14px;line-height:1.55;"><strong>What this means</strong>${takeaways.map((t) => `<p style="margin:6px 0 0;">${escapeHtml(t)}</p>`).join('')}</div></td></tr>` : ''}
<tr><td style="padding:24px 32px 8px;" align="center">
<a href="${escapeHtml(mapUrl)}" style="display:inline-block;background:#1e6b3c;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:13px 26px;border-radius:6px;">See Your Full Map and Competitors</a>
</td></tr>
<tr><td style="padding:20px 32px 0;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#0f2440;border-radius:10px;"><tr><td style="padding:22px 24px;color:#ffffff;">
<p style="margin:0 0 12px;font-size:17px;font-weight:700;line-height:1.35;">${AUDIT_HEADLINE}</p>
<table cellpadding="0" cellspacing="0" role="presentation">${AUDIT_BULLETS.map((t) => `<tr><td valign="top" style="padding:0 8px 6px 0;color:#7cc576;font-size:14px;line-height:1.5;">&#10003;</td><td style="padding:0 0 6px;color:#ffffff;font-size:13px;line-height:1.5;">${t}</td></tr>`).join('')}</table>
<p style="margin:14px 0 14px;" align="center"><a href="${escapeHtml(AUDIT_URL)}" style="display:inline-block;background:#1e6b3c;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 26px;border-radius:6px;">Get Your FREE Full Local SEO Audit</a></p>
<p style="margin:0;color:#b6c6da;font-size:12px;line-height:1.5;text-align:center;">${AUDIT_NOTE}</p>
</td></tr></table></td></tr>
<tr><td style="padding:16px 32px 24px;color:#4a6080;font-size:13px;line-height:1.6;"><p style="margin:0;">Questions? Just reply to this email.</p></td></tr>
<tr><td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:16px 32px;color:#8aa0b8;font-size:11px;line-height:1.5;text-align:center;">
Snapshot taken ${new Date(report.createdAt).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' })} MT. Rankings vary by location, device and time.<br>
You received this because you requested a free map at peakslocal.com. PeaksLocal · Colorado
</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${firstName ? `Hi ${firstName},` : 'Hi,'}

Your Local SEO Visibility Map (Google Maps) for ${b.title} ("${report.keyword}"):
- You appear at ${s.found} of ${s.total} locations
- Top 3 locations: ${s.top3}
- Average position: ${s.avg ?? 'n/a'}


${summary.sentence} ${summary.coverage}
Your status: ${summary.band.label}
${GOOGLE_ONLY_NOTE}
${appleLine}
${takeaways.length ? `\nWhat this means:\n${takeaways.map((t) => `- ${t}`).join('\n')}\n` : ''}
See your full map and competitors: ${mapUrl}

${AUDIT_HEADLINE}:
${AUDIT_BULLETS.map((t) => `- ${t}`).join('\n')}
${AUDIT_NOTE}
${AUDIT_URL}

Snapshot taken ${new Date(report.createdAt).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' })} MT. Rankings vary by location, device and time.`;
  return { subject, html, text };
}

// Returns the Resend email id, or throws.
export async function sendMapEmail({ to, report, firstName, resultUrl, wantsApple }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set');
  const { subject, html, text } = mapEmail({ report, firstName, resultUrl, wantsApple });
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.MAP_EMAIL_FROM || 'PeaksLocal <maps@mail.peakslocal.com>',
      to: [to],
      reply_to: REPLY_TO,
      subject,
      html,
      text,
      tags: [{ name: 'map_id', value: report.id }],
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend ${res.status} ${data.name || ''} ${data.message || ''}`.trim());
  return data.id;
}

// Short heads-up to Greg through the existing Titan SMTP account.
export async function notifyOwner({ subject, lines }) {
  const to = process.env.MAP_NOTIFY_TO;
  if (!to || !process.env.SMTP_USER || !process.env.SMTP_PASS) return false;
  const transporter = nodemailer.createTransport({
    host: 'smtp.titan.email',
    port: 465,
    secure: true,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: '"PeaksLocal Map Tool" <greg.voll@peakslocal.com>',
    to,
    subject,
    text: lines.join('\n'),
  });
  return true;
}
