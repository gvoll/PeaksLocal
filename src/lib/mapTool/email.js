// Emails for the map tool (server only).
//   RESEND_API_KEY   Resend key with sending access
//   MAP_EMAIL_FROM   default "PeaksLocal <maps@mail.peakslocal.com>"
//   MAP_NOTIFY_TO    where new-map alerts go (via the site's Titan SMTP); unset = no alert

import nodemailer from 'nodemailer';
import { escapeHtml } from '../emailSafety.js';
import { TONE_COLORS, TONE_TEXT, toneForRank, labelForRank } from './tones.js';

const REPLY_TO = 'contact@peakslocal.com';

function gridTable(ranks, stamp = '') {
  const rows = [];
  for (let r = 0; r < 5; r++) {
    const cells = ranks.slice(r * 5, r * 5 + 5).map((rank) => {
      const tone = toneForRank(rank);
      return `<td align="center" style="width:44px;height:44px;padding:3px;"><div style="width:38px;height:38px;line-height:38px;border-radius:19px;background:${TONE_COLORS[tone]};color:${TONE_TEXT[tone] || '#ffffff'};font:600 13px Helvetica,Arial,sans-serif;text-align:center;">${labelForRank(rank)}</div></td>`;
    });
    rows.push(`<tr>${cells.join('')}</tr>`);
  }
  // Watermark row inside the grid card so a screenshot or crop of the map keeps it.
  rows.push(`<tr><td colspan="5" align="center" style="padding:6px 4px 4px;font:600 10px Helvetica,Arial,sans-serif;color:#4a6080;letter-spacing:0.3px;">PeaksLocal · peakslocal.com/map${stamp ? ` · ${stamp}` : ''}</td></tr>`);
  return `<table cellpadding="0" cellspacing="0" role="presentation" style="background:#e8eee6;border-radius:8px;padding:6px;margin:0 auto;">${rows.join('')}</table>`;
}

export function mapEmail({ report, firstName, resultUrl }) {
  const b = report.business;
  const s = report.stats;
  const subject = `Your Local SEO Visibility Map for ${b.title}`;
  const hi = firstName ? `Hi ${escapeHtml(firstName)},` : 'Hi,';
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#f4f6f8;padding:32px 0;"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" role="presentation" style="max-width:560px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;">
<tr><td style="background:#0f2440;padding:24px 32px;"><p style="margin:0;color:#ffffff;font-size:18px;font-weight:700;">PeaksLocal</p><p style="margin:4px 0 0;color:#8aa0b8;font-size:12px;letter-spacing:1px;text-transform:uppercase;">Local SEO Visibility Map</p></td></tr>
<tr><td style="padding:28px 32px 8px;color:#0d1f35;font-size:15px;line-height:1.6;">
<p style="margin:0 0 12px;">${hi}</p>
<p style="margin:0 0 16px;">Here is where <strong>${escapeHtml(b.title)}</strong> shows up when people search <strong>"${escapeHtml(report.keyword)}"</strong> from 25 spots around your location.</p>
</td></tr>
<tr><td style="padding:0 32px;">${gridTable(report.ranks, new Date(report.createdAt).toLocaleDateString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium' }))}
<p style="margin:14px 0 4px;color:#1a2b4a;font:600 11px Helvetica,Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;">How to read your map</p>
<ul style="margin:0;padding-left:18px;color:#4a6080;font:13px/1.5 Helvetica,Arial,sans-serif;"><li>Each dot is one spot around your business.</li><li>The number is your position there (1 is best).</li><li>Gray means not in the top 20.</li></ul></td></tr>
<tr><td style="padding:20px 32px 0;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr>
<td align="center" style="background:#f0f2f5;border-radius:8px;padding:12px;"><div style="font-size:22px;font-weight:700;color:#0f2440;">${s.found} of ${s.total}</div><div style="font-size:12px;color:#4a6080;">spots where you appear</div></td>
<td style="width:8px;"></td>
<td align="center" style="background:#f0f2f5;border-radius:8px;padding:12px;"><div style="font-size:22px;font-weight:700;color:#0f2440;">${s.top3}</div><div style="font-size:12px;color:#4a6080;">top 3 spots</div></td>
<td style="width:8px;"></td>
<td align="center" style="background:#f0f2f5;border-radius:8px;padding:12px;"><div style="font-size:22px;font-weight:700;color:#0f2440;">${s.avg ?? 'n/a'}</div><div style="font-size:12px;color:#4a6080;">average position</div></td>
</tr></table></td></tr>
<tr><td style="padding:24px 32px 8px;" align="center">
<a href="${escapeHtml(resultUrl)}" style="display:inline-block;background:#1e6b3c;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:13px 26px;border-radius:6px;">See your full map and competitors</a>
</td></tr>
<tr><td style="padding:16px 32px 28px;color:#4a6080;font-size:13px;line-height:1.6;">
<p style="margin:0 0 10px;">Want to know why, and what to fix first? Our free full audit covers Google, Apple Maps, Bing and the AI answers people now rely on: <a href="https://www.peakslocal.com/audit" style="color:#1e6b3c;">request it here</a>.</p>
<p style="margin:0;">Questions? Just reply to this email.</p>
</td></tr>
<tr><td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:16px 32px;color:#8aa0b8;font-size:11px;line-height:1.5;text-align:center;">
Snapshot taken ${new Date(report.createdAt).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' })} MT. Rankings vary by location, device and time.<br>
You received this because you requested a free map at peakslocal.com. PeaksLocal · Colorado
</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${firstName ? `Hi ${firstName},` : 'Hi,'}

Your Local SEO Visibility Map for ${b.title} ("${report.keyword}"):
- You appear at ${s.found} of ${s.total} spots
- Top 3 at ${s.top3} spots
- Average position: ${s.avg ?? 'n/a'}

See your full map and competitors: ${resultUrl}

Free full audit: https://www.peakslocal.com/audit

Snapshot taken ${new Date(report.createdAt).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' })} MT. Rankings vary by location, device and time.`;
  return { subject, html, text };
}

// Returns the Resend email id, or throws.
export async function sendMapEmail({ to, report, firstName, resultUrl }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set');
  const { subject, html, text } = mapEmail({ report, firstName, resultUrl });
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
