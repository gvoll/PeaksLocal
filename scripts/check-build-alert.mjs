#!/usr/bin/env node
// Guards the failed-build email: it would otherwise break without anyone noticing,
// since it only runs when something else has already gone wrong.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const wrapper = fileURLToPath(new URL('./build-with-alert.mjs', import.meta.url));
const run = (command, env) => {
  const r = spawnSync(process.execPath, [wrapper, command], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, ...env },
  });
  return { code: r.status, out: r.stdout + r.stderr, stdout: r.stdout };
};
const fail = `node -e "console.error('boom s3cretvalue123'); process.exit(3)"`;
const live = { VERCEL_ENV: 'production', DEPLOY_ALERT_DRY_RUN: '1' };
const errors = [];
const expect = (name, ok) => { if (!ok) errors.push(name); };

const failed = run(fail, { ...live, SMTP_PASS: 's3cretvalue123' });
expect('a failed build keeps its exit code', failed.code === 3);
expect('a failed live build emails ops@', failed.out.includes('DRY RUN to ops@peakslocal.com'));
// stdout only: the build log on stderr still shows what the step printed.
const body = failed.stdout.split('DRY RUN to')[1] || '';
expect('the email gives the reason', body.includes('boom'));
expect('the email hides secrets', body.includes('[hidden]') && !body.includes('s3cretvalue123'));

const good = run('node -e ""', live);
expect('a good build sends nothing', good.code === 0 && !good.out.includes('[build-alert]'));

const preview = run(fail, { VERCEL_ENV: 'preview', DEPLOY_ALERT_DRY_RUN: '1' });
expect('a failed preview sends nothing', preview.code === 3 && !preview.out.includes('[build-alert]'));

const noLogin = run(fail, { VERCEL_ENV: 'production' });
expect('missing mail settings are reported', noLogin.code === 3 && noLogin.out.includes('NOT SENT'));

if (errors.length) {
  console.error('[check-build-alert] FAILED:\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('[check-build-alert] failed-build email: 7 checks passed');
