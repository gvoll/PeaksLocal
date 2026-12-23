// Fails the build if an inline style forces something wider than a small phone.
// The About page once overflowed sideways because three cards each had minWidth: '280px'
// in a row that could not wrap. Use minWidth: 'min(280px, 100%)' instead.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const LIMIT = 240;
const FIXED = /\bminWidth:\s*(?:['"](\d+)px['"]|(\d+))(?![\d.%a-z])/g;

const files = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.jsx'));
const hits = [];
for (const file of files) {
  readFileSync(join('src', file), 'utf8').split('\n').forEach((line, i) => {
    for (const m of line.matchAll(FIXED)) {
      if (Number(m[1] ?? m[2]) >= LIMIT) hits.push(`src/${file}:${i + 1} ${m[0]}`);
    }
  });
}

if (hits.length) {
  console.error(`[check-phone-widths] fixed minimum width can overflow a phone:\n  ${hits.join('\n  ')}\nUse minWidth: 'min(Npx, 100%)' and let the row wrap.`);
  process.exit(1);
}
console.log(`[check-phone-widths] ${files.length} components, no fixed minimum widths of ${LIMIT}px or more.`);
