#!/usr/bin/env node
// Runs after prerender. Fails the build when an in-site link points to a page
// or a section that does not exist. Added after Find My Path question 03 kept
// scrolling to the homepage audit form for weeks after the form was removed.
//
// Checked: every internal link on every prerendered page, the Find My Path and
// menu scroll targets (they are JavaScript, not links), and peakslocal.com URLs
// written into the code (emails, API replies).
// Blog pages only warn: their links come from Contentful, and a typo in one post
// must not block every other deploy.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE = /^https?:\/\/(www\.)?peakslocal\.com/i;
// Served by rewrites/redirects in vercel.json rather than a file in dist.
const DYNAMIC = [/^\/map\/r\/[^/]*$/, /^\/blog-preview\//, /^\/api\//];

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

const pages = new Map(); // route -> { ids, html }
for (const file of walk(DIST).filter((f) => f.endsWith('index.html'))) {
  const route = '/' + path.relative(DIST, path.dirname(file)).split(path.sep).join('/');
  const html = fs.readFileSync(file, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  pages.set(route, { html, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])) });
}
const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const redirects = new Set(vercel.redirects.map((r) => r.source));

const errors = [];
const warnings = [];
let checked = 0;

function check(href, from, where) {
  const [rawPath, hash] = href.replace(SITE, '').split('#');
  const route = (rawPath.split('?')[0] || (href.startsWith('#') ? from : '/')).replace(/(.)\/+$/, '$1');
  const report = (msg) => (from.startsWith('/blog/') ? warnings : errors).push(`${where}: "${href}" ${msg}`);
  checked += 1;
  if (DYNAMIC.some((r) => r.test(route)) || redirects.has(route)) return;
  const page = pages.get(route);
  if (!page) {
    if (!fs.existsSync(path.join(DIST, route))) report('goes to a page that does not exist');
    return;
  }
  if (hash && !page.ids.has(hash)) report(`has no section "#${hash}" on ${route}`);
}

// 0. Rewritten addresses must get an empty page. Serving them a built page (the
// homepage, once) breaks hydration on every visit.
for (const { source, destination } of vercel.rewrites) {
  const file = path.join(DIST, destination);
  if (!fs.existsSync(file) || !fs.readFileSync(file, 'utf8').includes('<div id="root"></div>')) {
    errors.push(`vercel.json rewrite ${source}: "${destination}" must be a built file with an empty #root`);
  }
}

// 1. Links on the built pages.
for (const [route, { html }] of pages) {
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
    const url = href.replace(/&amp;/g, '&');
    if (url.startsWith('#') || (url.startsWith('/') && !url.startsWith('//')) || SITE.test(url)) {
      check(url, route, `page ${route}`);
    }
  }
}

// The free map card must stay on the homepage, every city page and Maps blog post.
let mapCards = 0;
for (const [route, { html }] of pages) {
  const title = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '';
  const needsCard = route === '/' || route.startsWith('/serve/') || (route.startsWith('/blog/') && /\bmaps?\b|\bmap pack\b/i.test(title));
  if (!needsCard) continue;
  mapCards += 1;
  if (!html.includes('aria-label="Free Local SEO Visibility Map"')) errors.push(`page ${route}: free map card is missing`);
}

// The launched map tool must stay open to search engines and in the sitemap.
const mapPage = pages.get('/local-seo-visibility-map')?.html ?? '';
if (!mapPage || /<meta[^>]*name="robots"[^>]*noindex/.test(mapPage)) errors.push('map tool page is missing or marked noindex');
if (!fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').includes('/local-seo-visibility-map<')) errors.push('map tool page is missing from the sitemap');

// 2. Scroll targets set in JavaScript. All of them scroll within the homepage.
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
let jsTargets = 0;
const nav = read('src/components/AudienceNav.jsx');
for (const line of nav.split('\n').filter((l) => /\bvalue: '/.test(l))) {
  // Each option (and its secondary link) is a "target", optionally with a "route".
  for (const part of line.split('secondary:')) {
    const target = part.match(/\btarget: '([^']+)'/)?.[1];
    const route = part.match(/\broute: '([^']+)'/)?.[1];
    const highlight = part.match(/\bhighlightId: '([^']+)'/)?.[1];
    if (route) check(route, '/', 'Find My Path');
    else if (target) check(`/#${target}`, '/', 'Find My Path');
    if (highlight) check(`/#${highlight}`, '/', 'Find My Path highlight');
    if (route || target) jsTargets += 1;
  }
}
for (const [, id] of read('src/components/Nav.jsx').matchAll(/\bscroll: '([^']+)'/g)) {
  check(`/#${id}`, '/', 'menu');
  jsTargets += 1;
}
// If the code is restructured so nothing matches, say so instead of passing.
if (jsTargets < 10) errors.push(`Only ${jsTargets} Find My Path/menu targets found; update scripts/check-links.mjs.`);

// 3. Full site URLs written into the code.
for (const file of ['src', 'api'].flatMap((d) => walk(path.join(ROOT, d))).filter((f) => /\.jsx?$/.test(f))) {
  // Structured-data "@id" values are labels, not links.
  const code = fs.readFileSync(file, 'utf8').replace(/"@id":\s*"[^"]*"/g, '');
  for (const [, url] of code
    .matchAll(/(https:\/\/(?:www\.)?peakslocal\.com\/[a-zA-Z0-9\-_/#]*)(?![a-zA-Z0-9\-_/#$.])/g)) {
    check(url, '/', path.relative(ROOT, file));
  }
}

warnings.forEach((w) => console.warn(`[check-links] WARNING ${w}`));
if (errors.length) {
  console.error(`[check-links] ${errors.length} broken link(s):`);
  [...new Set(errors)].forEach((e) => console.error(`  ${e}`));
  process.exit(1);
}
console.log(`[check-links] ${checked} links and targets checked on ${pages.size} pages, none broken, free map card on ${mapCards} pages${warnings.length ? ` (${warnings.length} blog warnings)` : ''}.`);
