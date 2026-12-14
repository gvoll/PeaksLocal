#!/usr/bin/env node
// Runs the build and, if a live-site build on Vercel fails, emails the owner
// the reason. A failed build leaves the old site up with nothing to show for it:
// on 12-14 Contentful said two posts were published while every build failed.
//
// Usage: node scripts/build-with-alert.mjs ["command"]   (default: build:steps)
//   DEPLOY_ALERT_TO       recipient, default ops@peakslocal.com
//   DEPLOY_ALERT_DRY_RUN  print the email instead of sending it (used by tests)
import { spawn } from 'node:child_process';

const TO = process.env.DEPLOY_ALERT_TO || 'ops@peakslocal.com';
const command = process.argv[2] || 'npm run build:steps';

// Keep the end of the output, which is where the error is.
let tail = '';
const keep = (chunk, stream) => {
  stream.write(chunk);
  tail = (tail + chunk).slice(-6000);
};

const code = await new Promise((resolve) => {
  const child = spawn(command, { shell: true, stdio: ['inherit', 'pipe', 'pipe'] });
  child.stdout.on('data', (c) => keep(c, process.stdout));
  child.stderr.on('data', (c) => keep(c, process.stderr));
  child.on('error', (err) => { tail += `\n${err.message}`; resolve(1); });
  child.on('close', (exit) => resolve(exit ?? 1));
});

// Never mail a secret that happened to be printed in an error.
function redact(text) {
  let out = text;
  for (const [name, value] of Object.entries(process.env)) {
    if (/KEY|SECRET|PASS|TOKEN|SALT|LOGIN/.test(name) && value && value.length >= 8) {
      out = out.split(value).join('[hidden]');
    }
  }
  return out;
}

async function alertOwner() {
  const sha = (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7);
  const lines = redact(tail).trim().split('\n').filter((l) => !/^\s+at /.test(l));
  const mail = {
    from: '"PeaksLocal Site" <greg.voll@peakslocal.com>',
    to: TO,
    subject: 'Site update failed: peakslocal.com was not updated',
    text: [
      'A build of peakslocal.com failed, so the live site still shows the last good version.',
      'Anything just published or merged is not live yet.',
      '',
      `When: ${new Date().toLocaleString('en-US', { timeZone: 'America/Denver' })} Mountain`,
      sha ? `Code version: ${sha}` : '',
      'Details: https://vercel.com/gregv-projects-007/peaks-local/deployments',
      '',
      'To retry after fixing the cause, publish any post again or redeploy in Vercel.',
      '',
      'Last lines of the build log:',
      ...lines.slice(-30),
    ].join('\n'),
  };

  if (process.env.DEPLOY_ALERT_DRY_RUN) {
    console.log(`[build-alert] DRY RUN to ${mail.to}\n${mail.subject}\n${mail.text}`);
    return;
  }
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error('[build-alert] NOT SENT: SMTP_USER or SMTP_PASS is not set');
    return;
  }
  const { default: nodemailer } = await import('nodemailer');
  const transporter = nodemailer.createTransport({
    host: 'smtp.titan.email',
    port: 465,
    secure: true,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transporter.sendMail(mail);
  console.log('[build-alert] failure email sent');
}

// Only live-site builds: a broken preview branch is not an outage.
if (code !== 0 && process.env.VERCEL_ENV === 'production') {
  try {
    await alertOwner();
  } catch (err) {
    console.error(`[build-alert] NOT SENT: ${err.message}`);
  }
}
process.exit(code);
