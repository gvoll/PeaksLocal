// Fails the build if PDF download tracking is unhooked or stops matching PDF links.
import fs from 'fs';
import assert from 'assert';

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
assert(app.includes("addEventListener('click', trackPdfClick)"), 'PDF click listener is not attached in App.jsx');

const src = fs.readFileSync(new URL('../src/lib/analytics.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('export function trackPdfClick'), src.indexOf('let isClarityInitialized'));
const sent = [];
globalThis.window = { location: { pathname: '/blog/x' } };
const handler = new Function('trackEvent', `${body.replace('export ', '')}; return trackPdfClick;`)((n, p) => sent.push([n, p]));
const click = (href, type = 'click', button = 0) => handler({ type, button, target: { closest: () => href && { href } } });
click('https://assets.example.com/a/My-List.pdf?x=1');
click('https://assets.example.com/a/My-List.pdf', 'auxclick', 1);
click('https://assets.example.com/a/My-List.pdf', 'auxclick', 2);
click('https://www.peakslocal.com/audit');
click(null);
assert.strictEqual(sent.length, 2, `expected 2 PDF events, got ${sent.length}`);
assert.deepStrictEqual(sent[0], ['pdf_download', { file_name: 'My-List.pdf', source_page: '/blog/x' }]);
console.log('[check-pdf-tracking] PDF clicks are tracked');
