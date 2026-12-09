import nodemailer from 'nodemailer';
import { contactFormEmail, deepDiveInquiryEmail } from '../src/lib/emailTemplates.js';
import { escapeHtml, isValidEmail, isWithinLength } from '../src/lib/emailSafety.js';

const INQUIRY_TYPES = ['Client inquiry', 'Partner inquiry', 'Local SEO Deep-Dive', 'General question'];
const DEEP_DIVE_TYPE = 'Local SEO Deep-Dive';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email, phone, message, website } = req.body;
  // Only accept known inquiry types; anything else is treated as not provided.
  // 'Visibility Deep-Dive' was the name until 12-2026; accept it from pages cached before the rename.
  const rawType = req.body.inquiryType === 'Visibility Deep-Dive' ? DEEP_DIVE_TYPE : req.body.inquiryType;
  const inquiryType = INQUIRY_TYPES.includes(rawType) ? rawType : '';
  const isDeepDive = inquiryType === DEEP_DIVE_TYPE;

  // Honeypot: real users never see or fill this field in. A bot that
  // auto-fills every field will populate it, so silently pretend success
  // without actually sending anything.
  if (website) {
    return res.status(200).json({ success: true });
  }

  const submittedFirstName = escapeHtml((name || '').trim().split(/\s+/)[0] || '');

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (!isWithinLength(name, 200) || !isWithinLength(phone || '', 40) || !isWithinLength(message, 5000)) {
    return res.status(400).json({ error: 'One or more fields is too long.' });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.titan.email',
      port: 465,
      secure: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });


    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safePhone = escapeHtml(phone);
    const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

    await transporter.sendMail({
      from: '"PeaksLocal" <greg.voll@peakslocal.com>',
      to: 'greg.voll@peakslocal.com',
      replyTo: email,
      subject: isDeepDive ? `New Deep-Dive Inquiry · ${name}` : `New Contact Form Submission · ${name}`,
      html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

        <!-- Header -->
        <tr>
          <td style="background:#0f2440;padding:32px 40px;">
            <p style="margin:0;color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.3px;">Peaks Local</p>
            <p style="margin:6px 0 0;color:#8aa0b8;font-size:13px;">New Contact Form Submission</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:36px 40px 24px;">
            <p style="margin:0 0 24px;color:#374151;font-size:15px;line-height:1.6;">You have a new contact request. Details below:</p>

            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              <tr style="border-bottom:1px solid #e5e7eb;">
                <td style="padding:12px 0;color:#6b7280;font-size:13px;width:160px;vertical-align:top;">Name</td>
                <td style="padding:12px 0;color:#111827;font-size:14px;font-weight:600;">${safeName}</td>
              </tr>
              <tr style="border-bottom:1px solid #e5e7eb;">
                <td style="padding:12px 0;color:#6b7280;font-size:13px;vertical-align:top;">Email</td>
                <td style="padding:12px 0;font-size:14px;"><a href="mailto:${safeEmail}" style="color:#3aad64;text-decoration:none;">${safeEmail}</a></td>
              </tr>
              <tr style="border-bottom:1px solid #e5e7eb;">
                <td style="padding:12px 0;color:#6b7280;font-size:13px;vertical-align:top;">Inquiry type</td>
                <td style="padding:12px 0;color:#111827;font-size:14px;${isDeepDive ? 'font-weight:600;' : ''}">${escapeHtml(inquiryType) || 'Not provided'}</td>
              </tr>
              <tr style="border-bottom:1px solid #e5e7eb;">
                <td style="padding:12px 0;color:#6b7280;font-size:13px;vertical-align:top;">Phone</td>
                <td style="padding:12px 0;color:#111827;font-size:14px;">${safePhone || 'Not provided'}</td>
              </tr>
              <tr>
                <td style="padding:12px 0;color:#6b7280;font-size:13px;vertical-align:top;">Message</td>
                <td style="padding:12px 0;color:#111827;font-size:14px;line-height:1.65;">${safeMessage}</td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Reply prompt -->
        <tr>
          <td style="padding:0 40px 36px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:#f0fdf4;border-left:4px solid #3aad64;border-radius:0 6px 6px 0;padding:14px 18px;">
                  <p style="margin:0;color:#374151;font-size:13px;line-height:1.6;">
                    Reply directly to this email to respond to <strong>${safeName}</strong> at
                    <a href="mailto:${safeEmail}" style="color:#3aad64;text-decoration:none;">${safeEmail}</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:20px 40px;text-align:center;">
            <p style="margin:0;color:#9ca3af;font-size:12px;">Peaks Local &nbsp;·&nbsp; <a href="https://peakslocal.com" style="color:#9ca3af;text-decoration:none;">peakslocal.com</a></p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
      `,
    });

    try {
      await transporter.sendMail({
        from: '"PeaksLocal" <greg.voll@peakslocal.com>',
        to: email,
        subject: isDeepDive ? deepDiveInquiryEmail.subject : contactFormEmail.subject,
        html: (isDeepDive ? deepDiveInquiryEmail : contactFormEmail).html({ firstName: submittedFirstName }),
      });
    } catch (confirmationErr) {
      console.error('Confirmation email error:', confirmationErr.message);
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Contact email error:', err.message);
    return res.status(500).json({ error: err.message });
  }
}
