import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import SEO from '../components/SEO.jsx';
import SampleVisibilityMap from '../components/SampleVisibilityMap.jsx';
import { mapStyles, Turnstile } from './MapPage.jsx';
import { trackEvent } from '../lib/analytics.js';
import { TOP3_BANDS, topThreeSummary } from '../lib/mapTool/summary.js';

const MORE_CHOICES = ['More search terms', 'More locations', 'Monthly tracking'];

const resultStyles = `
  .mr-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0 0 20px; }
  .mr-stat { background: var(--ash); border-radius: 8px; padding: 12px; text-align: center; font-family: 'DM Sans', sans-serif; }
  .mr-stat b { display: block; font-family: 'Barlow Condensed', sans-serif; font-size: 1.9rem; color: var(--navy); line-height: 1.1; }
  .mr-stat span { font-size: 0.78rem; color: var(--mid); }
  .mr-h2 { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 1.35rem; text-transform: uppercase; color: var(--navy); margin: 22px 0 10px; }
  .mr-list { margin: 0; padding-left: 20px; font-family: 'DM Sans', sans-serif; color: var(--ink); line-height: 1.6; font-size: 0.95rem; }
  .mr-list li { margin-bottom: 8px; }
  .mr-table { width: 100%; border-collapse: collapse; font-family: 'DM Sans', sans-serif; font-size: 0.88rem; }
  .mr-table th { text-align: left; font-weight: 500; color: var(--slate); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; padding: 6px 8px; border-bottom: 1px solid var(--rule); }
  .mr-table td { padding: 9px 8px; border-bottom: 1px solid var(--rule); color: var(--ink); }
  .mr-table tr.you td { background: var(--green-pale); font-weight: 600; }
  .mr-next { margin-top: 24px; padding-left: 18px; list-style: disc; }
  .mr-ctas { display: flex; flex-direction: column; gap: 10px; margin-top: 14px; }
  .mr-more { margin-top: 22px; background: var(--navy); border-radius: 12px; padding: 20px 16px; font-family: 'DM Sans', sans-serif; font-size: 0.95rem; color: #ffffff; text-align: center; box-shadow: 0 6px 18px rgba(15, 36, 64, 0.22); }
  .mr-soon { display: table; margin: 0 auto 10px; background: #ffd35c; color: var(--navy); border-radius: 4px; padding: 4px 14px; font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 1.3rem; letter-spacing: 0.05em; text-transform: uppercase; line-height: 1.2; }
  .mr-more-head { display: block; font-size: 1.1rem; font-weight: 700; }
  .mr-more button { margin-top: 10px; }
  .mr-blue-btn { background: var(--navy-soft); color: #ffffff; font-family: 'DM Sans', sans-serif; font-weight: 700; font-size: 0.92rem; padding: 11px 22px; border: none; border-radius: 6px; cursor: pointer; transition: background 0.15s ease; }
  .mr-blue-btn:hover { background: var(--navy-mid); }
  .mr-wants { border: 0; margin: 10px 0 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  .mr-wants label { min-width: 220px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; background: #ffffff; color: var(--navy); font-weight: 600; border-radius: 6px; padding: 9px 12px; cursor: pointer; }
  .mr-more .mr-blue-btn { background: #ffd35c; color: var(--navy); margin-top: 14px; }
  .mr-more .mr-blue-btn:hover { background: #ffdf85; }
  .mr-wants input { width: 16px; height: 16px; margin: 0; }
  .mr-meta { font-family: 'DM Sans', sans-serif; font-size: 0.78rem; color: var(--mid); margin-top: 18px; line-height: 1.5; }
  .mr-print-btn { display: inline-flex; align-items: center; text-decoration: none; background: #ffffff; color: var(--green); font-family: 'DM Sans', sans-serif; font-weight: 600; font-size: 0.88rem; padding: 9px 16px; border: 1.5px solid var(--green); border-radius: 6px; cursor: pointer; transition: background 0.15s ease, color 0.15s ease; }
  .mr-print-btn:hover { background: var(--green); color: #ffffff; }
  @media (min-width: 861px) { .map-grid.mr-grid { grid-template-columns: minmax(0, 440px) minmax(0, 1fr); } }
  /* Keeps the Google map beside its numbers while they scroll, on screens tall
     enough to show the whole column. */
  @media screen and (min-width: 861px) and (min-height: 680px) { .mr-stick { position: sticky; top: 88px; } }
  .mr-watermark, .mr-print-foot { display: none; }
  .mr-platform { scroll-margin-top: 84px; margin-bottom: 36px; }
  .mr-platform-h { max-width: 1040px; margin: 0 auto 16px; padding-bottom: 8px; border-bottom: 4px solid var(--green); font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 1.8rem; text-transform: uppercase; color: var(--navy); }
  .mr-platform-apple .mr-platform-h { border-bottom-color: var(--navy); }
  .mr-after { max-width: 640px; margin: 0 auto; }
  .mr-after .mr-next { margin-top: 0; }
  .mr-facts { max-width: 480px; margin: 0 auto; padding: 4px 18px; background: #ffffff; border: 1px solid var(--rule); border-radius: 12px; text-align: left; font-family: 'DM Sans', sans-serif; }
  .mr-facts div { display: flex; gap: 12px; align-items: baseline; padding: 9px 0; }
  .mr-facts div + div { border-top: 1px solid var(--rule); }
  .mr-facts dt { flex: 0 0 64px; font-family: 'DM Mono', monospace; font-size: 0.66rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--slate); }
  .mr-facts dd { margin: 0; min-width: 0; overflow-wrap: anywhere; font-size: 0.95rem; font-weight: 600; color: var(--navy); line-height: 1.45; }
  .mr-free-tag { margin: 0 0 14px; text-align: center; }
  .mr-free-tag span { display: inline-block; background: #ffd35c; color: var(--navy); border-radius: 4px; padding: 5px 14px; font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 1.25rem; letter-spacing: 0.04em; text-transform: uppercase; line-height: 1.2; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .mr-save-mid { text-align: center; margin: -8px 0 28px; }
  .mr-solid-btn { background: var(--navy); color: #ffffff; border: none; border-radius: 6px; padding: 13px 26px; font-family: 'DM Sans', sans-serif; font-weight: 700; font-size: 0.95rem; cursor: pointer; }
  .mr-solid-btn:hover { background: var(--navy-soft); }
  .mr-actions { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 12px; margin-top: 16px; }
  .mr-jump { background: var(--navy); color: #ffffff; border: 1.5px solid var(--navy); border-radius: 999px; padding: 10px 18px; font-family: 'DM Sans', sans-serif; font-weight: 700; font-size: 0.88rem; cursor: pointer; }
  .mr-jump:hover { background: var(--navy-soft); }
  .mr-apple { font-family: 'DM Sans', sans-serif; text-align: center; }
  .mr-apple-wait { border: 1px dashed var(--slate); border-radius: 10px; }
  .mr-apple > p { font-size: 0.85rem; color: var(--mid); line-height: 1.5; margin: 8px 0 0; }
  .mr-sum { font-family: 'DM Sans', sans-serif; color: var(--ink); margin: 0 0 20px; break-inside: avoid; }
  .mr-sum-h { font-weight: 700; margin: 0 0 4px; line-height: 1.5; }
  .mr-sum-sub { font-size: 0.85rem; color: var(--mid); margin: 0 0 12px; }
  .mr-you { position: relative; height: 18px; font-size: 0.75rem; font-weight: 700; }
  .mr-you span { position: absolute; transform: translateX(-6px); white-space: nowrap; }
  .mr-bar { display: flex; gap: 2px; }
  .mr-bar div { min-width: 0; font-size: 0.7rem; color: var(--mid); }
  .mr-bar i { display: block; height: 12px; margin-bottom: 3px; }
  .mr-legend { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 10px; font-size: 0.8rem; }
  .mr-legend div { padding: 5px 8px; border: 1.5px solid transparent; border-radius: 6px; }
  @media print {
    @page { margin: 14mm; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    nav, footer, aside, .pl-hb, .mr-apple-note, .mr-ctas, .mr-more, .mr-apple-ask, .mr-print-row, .svm-ai-cta { display: none !important; }
    main { padding-top: 0 !important; padding-bottom: 40px; }
    body { background: #ffffff !important; }
    .map-wrap { padding: 0 !important; }
    .map-grid { display: block; }
    .mr-grid .map-card { margin-top: 14px; }
    .mr-platform { margin-bottom: 0; }
    .mr-platform-h { break-after: avoid; }
    .mr-platform-apple { break-before: page; }
    .mr-after { max-width: none; }
    .mr-grid .svm-card { max-width: 380px; }
    .mr-list li { margin-bottom: 2px; }
    .mr-table td { padding: 5px 8px; }
    .mr-platform-h { margin-bottom: 10px; }
    .mr-meta { margin-top: 8px; }
    .map-card { box-shadow: none; border: none; padding: 0; margin-bottom: 18px; }
    .svm-card { box-shadow: none; break-inside: avoid; }
    .mr-table, .mr-stats { break-inside: avoid; }
    .mr-watermark { display: block; position: fixed; top: 42%; left: 50%; transform: translate(-50%, -50%) rotate(-28deg); white-space: nowrap; pointer-events: none; z-index: 0; font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 38px; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(15, 36, 64, 0.07); }
    .mr-print-foot { display: block; position: fixed; bottom: 0; left: 0; right: 0; text-align: center; font-family: 'DM Sans', sans-serif; font-size: 11px; color: #4a6080; border-top: 1px solid #d5dde5; padding-top: 6px; background: #ffffff; }
  }
`;

function averageRank(ranks) {
  const found = ranks.filter((r) => r != null);
  return found.length ? Math.round((found.reduce((a, b) => a + b, 0) / found.length) * 10) / 10 : null;
}

function stars(rating) {
  return rating ? `${rating.toFixed(1)} ★` : 'n/a';
}

// "1169 S Huron St, Denver, CO 80223" gives "Denver, CO".
function cityState(address) {
  const parts = String(address || '').split(',').map((x) => x.trim());
  const state = parts[parts.length - 1]?.match(/^[A-Z]{2}\b/)?.[0];
  return state && parts.length >= 2 ? `${parts[parts.length - 2]}, ${state}` : '';
}

export default function MapResultPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [state, setState] = useState('loading');
  const [moreSent, setMoreSent] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [wants, setWants] = useState([]);
  const [apple, setApple] = useState(null);
  const [appleBusy, setAppleBusy] = useState(false);
  const [appleError, setAppleError] = useState('');
  const [appleToken, setAppleToken] = useState('');
  const [appleTry, setAppleTry] = useState(0);
  // Set when the visitor ticked the Apple Maps box on the request form.
  const location = useLocation();
  const [askedForApple] = useState(() => Boolean(location.state?.apple));
  const autoRan = useRef(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/map-result?id=${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        if (!alive) return;
        setReport(data);
        setApple(data.apple || null);
        setState('ready');
        trackEvent('map_result_view');
      })
      .catch(() => alive && setState('missing'));
    return () => {
      alive = false;
    };
  }, [id]);

  async function wantMore() {
    trackEvent('map_more_maps_click');
    setMoreSent(true);
    setMoreError(false);
    try {
      const r = await fetch('/api/map-interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, choice: MORE_CHOICES.filter((c) => wants.includes(c)).join(', ') }),
      });
      if (!r.ok) throw new Error(String(r.status));
    } catch {
      trackEvent('map_more_maps_failed');
      setMoreSent(false);
      setMoreError(true);
    }
  }

  useEffect(() => {
    if (!askedForApple || autoRan.current || state !== 'ready' || apple) return;
    if (import.meta.env.VITE_TURNSTILE_SITE_KEY && !appleToken) return;
    autoRan.current = true;
    // Drop the flag so a refresh does not ask a second time.
    window.history.replaceState({ ...window.history.state, usr: null }, '');
    wantApple(true);
  }, [askedForApple, state, apple, appleToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // If the security check never finishes, say so instead of showing "loading" forever.
  useEffect(() => {
    if (!askedForApple || state !== 'ready') return undefined;
    const timer = setTimeout(() => {
      if (autoRan.current) return;
      trackEvent('map_apple_failed');
      setAppleError('Tap the button to load your Apple Maps results.');
    }, 12000);
    return () => clearTimeout(timer);
  }, [askedForApple, state]);

  async function wantApple(auto) {
    if (auto !== true) trackEvent('map_apple_click');
    if (import.meta.env.VITE_TURNSTILE_SITE_KEY && !appleToken) {
      setAppleError('Still running a quick security check. Please try again in a moment.');
      return;
    }
    setAppleBusy(true);
    setAppleError('');
    try {
      const r = await fetch('/api/map-apple', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, turnstileToken: appleToken }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const data = await r.json();
      trackEvent(data.status === 'done' ? 'map_apple_shown' : 'map_apple_waitlisted');
      setApple(data);
    } catch {
      trackEvent('map_apple_failed');
      // A security token works once, so get a fresh one for the next try.
      setAppleToken('');
      setAppleTry((n) => n + 1);
      setAppleError('That did not work. Please try again.');
    }
    setAppleBusy(false);
  }

  const b = report?.business;
  const s = report?.stats;
  const summary = report ? topThreeSummary(report) : null;
  // Passed in page state, not the address bar, so nothing shows up in links or analytics.
  const auditState = b ? { prefill: {
    businessName: b.title,
    address: b.address || '',
    cityState: cityState(b.address),
    searchTerm: report.keyword,
  } } : undefined;
  const taken = report ? new Date(report.createdAt).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' }) : '';

  return (
    <>
      <SEO title="Your Local SEO Visibility Map" description="Your free Local SEO Visibility Map from PeaksLocal." canonical="/local-seo-visibility-map" noindex />
      <style dangerouslySetInnerHTML={{ __html: mapStyles + resultStyles }} />
      <Nav />
      <main style={{ paddingTop: '68px' }}>
        <section className="map-wrap">
          <div className="container">
            {state === 'loading' && <div className="map-wait"><div className="map-spinner" aria-hidden="true" />Loading your map...</div>}
            {state === 'missing' && (
              <div className="map-card" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
                <h1 className="map-h1" style={{ fontSize: '2rem' }}>Map not found</h1>
                <p className="map-lede">This link may be mistyped. Check the link in your email, or <Link to="/local-seo-visibility-map" style={{ color: 'var(--green)' }}>get a free map</Link>.</p>
              </div>
            )}
            {state === 'ready' && (
              <>
                <div className="map-head">
                  <h1 className="map-h1">{b.title}</h1>
                  <p className="mr-free-tag"><span>FREE Local SEO Visibility Map</span></p>
                  <dl className="mr-facts">
                    <div><dt>Search</dt><dd>&ldquo;{report.keyword}&rdquo;</dd></div>
                    <div><dt>Checked</dt><dd>25 locations</dd></div>
                    <div><dt>Around</dt><dd>{b.address || 'Your Google Maps pin (Service-Area Business, so no public address)'}</dd></div>
                  </dl>
                  <div className="mr-actions">
                    {(askedForApple || apple) && (
                      <span className="mr-apple-note" role="status">
                      <button type="button" className="mr-jump" onClick={() => { trackEvent('map_apple_jump'); document.getElementById('apple-view')?.scrollIntoView({ behavior: 'smooth' }); }}>
                        Your Apple Maps Results{apple?.status === 'done' ? '' : apple || appleError ? ' (not loaded)' : ' (loading)'} &#8595;
                      </button>
                      </span>
                    )}
                    <button type="button" className="mr-print-btn mr-print-row" onClick={() => { trackEvent('map_print'); window.print(); }}>
                      Save or Print {apple?.status === 'done' ? 'Maps' : 'Map'} + Details
                    </button>
                  </div>
                </div>
                <div className="mr-watermark" aria-hidden="true">PeaksLocal · peakslocal.com/map</div>
                <div className="mr-print-foot">Prepared by PeaksLocal · peakslocal.com/map · Snapshot {taken} MT · Rankings vary by location, device and time.</div>
                <section className="mr-platform" aria-labelledby="google-results">
                  <h2 className="mr-platform-h" id="google-results">Google Maps results</h2>
                  <div className="map-grid mr-grid">
                    <div className="mr-maps mr-stick">
                    <SampleVisibilityMap
                      ranks={report.ranks}
                      platform="Google Maps"
                      aiPanel="locked"
                      auditState={auditState}
                      ariaLabel={`Google Maps visibility map for ${b.title}: found at ${s.found} of 25 locations, top 3 at ${s.top3}`}
                      footnote={`PeaksLocal · peakslocal.com/map · Google Maps snapshot ${taken} MT · Locations about 1.2 miles apart`}
                      onAuditClick={() => trackEvent('map_audit_click', { from: 'ai_panel' })}
                    />
                    <div className="map-explain">
                      <p className="map-explain-h">How to read your map</p>
                      <ul>
                        <li>Each dot is a location near your business.</li>
                        <li>The number is where you rank there (1 is best).</li>
                        <li>Gray means not in the top 20.</li>
                      </ul>
                    </div>
                    </div>
                    <div className="map-card">
                    <div className="mr-stats">
                      <div className="mr-stat"><b>{s.found} of {s.total}</b><span>locations where you appear</span></div>
                      <div className="mr-stat"><b>{s.top3}</b><span>top 3 locations</span></div>
                      <div className="mr-stat"><b>{s.avg ?? 'n/a'}</b><span>average position</span></div>
                    </div>

                    <div className="mr-sum">
                      <p className="mr-sum-h">{summary.sentence}</p>
                      <p className="mr-sum-sub">{summary.coverage}</p>
                      <div className="mr-you"><span style={{ left: `${summary.markerPct}%` }}>&#9660; You</span></div>
                      <div className="mr-bar">
                        {TOP3_BANDS.map((band) => (
                          <div key={band.label} style={{ flex: `${band.max - band.min + 1} 1 0` }}><i style={{ background: band.color }} />{band.min} to {band.max}</div>
                        ))}
                      </div>
                      <div className="mr-legend">
                        {TOP3_BANDS.map((band) => (
                          <div key={band.label} style={band === summary.band ? { borderColor: band.color, fontWeight: 700 } : undefined}>
                            <span style={{ color: band.color }} aria-hidden="true">&#9632;</span> {band.label}
                          </div>
                        ))}
                      </div>
                    </div>

                    {summary.takeaways.length > 0 && (
                      <>
                        <h2 className="mr-h2">What this means</h2>
                        <ul className="mr-list">{summary.takeaways.map((t) => <li key={t}>{t}</li>)}</ul>
                      </>
                    )}

                    {report.competitors?.length > 0 && (
                      <>
                        <h2 className="mr-h2">You vs. the top 3 nearby</h2>
                        <table className="mr-table">
                          <thead><tr><th>Business</th><th>Rating</th><th>Reviews</th><th>Top 3 locations</th></tr></thead>
                          <tbody>
                            <tr className="you"><td>{b.title} (you)</td><td>{stars(b.rating)}</td><td>{b.reviews ?? 0}</td><td>{s.top3}</td></tr>
                            {report.competitors.map((c) => (
                              <tr key={c.title}><td>{c.title}</td><td>{stars(c.rating)}</td><td>{c.reviews ?? 0}</td><td>{c.top3}</td></tr>
                            ))}
                          </tbody>
                        </table>
                      </>
                    )}
                    </div>
                  </div>
                </section>

                {apple?.status === 'done' ? (
                  <section className="mr-platform mr-platform-apple" id="apple-view" aria-labelledby="apple-results">
                    <h2 className="mr-platform-h" id="apple-results">Apple Maps results</h2>
                    <div className="map-grid mr-grid">
                      <div className="mr-maps">
                        <SampleVisibilityMap
                          ranks={apple.ranks}
                          platform="Apple Maps"
                          aiPanel="stats"
                          stats={{ found: apple.stats.found, total: 25, top3: apple.stats.top3 }}
                          ariaLabel={`Apple Maps visibility map: found at ${apple.stats.found} of 25 locations, top 3 at ${apple.stats.top3}`}
                          footnote={`PeaksLocal · peakslocal.com/map · Apple Maps snapshot ${new Date(apple.createdAt).toLocaleDateString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium' })} · Locations about 1.2 miles apart${apple.stats.failed ? ` · ${apple.stats.failed} of 25 locations could not be checked` : ''}`}
                        />
                      </div>
                      <div className="map-card">
                        <p className="mr-sum-h">Out of the {apple.stats.total} nearby locations we checked, you appear in Apple Maps' top 3 at {apple.stats.top3 || 'none'} of them.</p>
                        <p className="mr-sum-sub">Same search and locations as your Google map.</p>
                        <table className="mr-table">
                          <thead><tr><th>Compare</th><th>Google</th><th>Apple</th></tr></thead>
                          <tbody>
                            <tr><td>Locations where you appear</td><td>{s.found} of {s.total}</td><td>{apple.stats.found} of {apple.stats.total}</td></tr>
                            <tr><td>Top 3 locations</td><td>{s.top3}</td><td>{apple.stats.top3}</td></tr>
                            <tr><td>Average position</td><td>{s.avg ?? 'n/a'}</td><td>{averageRank(apple.ranks) ?? 'n/a'}</td></tr>
                          </tbody>
                        </table>
                        <ul className="mr-list mr-next">
                          <li>Differences are normal: each ranks its own way</li>
                          <li>A snapshot of where you stand today</li>
                        </ul>
                      </div>
                    </div>
                  </section>
                ) : (
                  <section className="mr-platform mr-platform-apple mr-apple-ask" id="apple-view">
                    {(apple || appleBusy || askedForApple) && <h2 className="mr-platform-h">Apple Maps results</h2>}
                    <div className="mr-apple">
                        {apple ? (
                          <p>
                            {apple.reason === 'limit'
                              ? 'Apple Maps results are limited to one a day per device. We have noted your request and will be in touch.'
                              : 'We could not load your Apple Maps results just now. We have noted your request and will be in touch.'}
                          </p>
                        ) : (
                          <>
                            {appleBusy || (askedForApple && !appleError) ? (
                              <div className="map-wait mr-apple-wait" role="status">
                                <div className="map-spinner" aria-hidden="true" />
                                <strong>Your Apple Maps results are being generated</strong>
                                They will appear here in a few seconds.
                              </div>
                            ) : (
                              <button type="button" className="mr-print-btn" onClick={wantApple}>Also Want Your FREE Apple Maps Results?</button>
                            )}
                            {appleError && <p>{appleError}</p>}
                            <Turnstile key={appleTry} onToken={setAppleToken} />
                          </>
                        )}
                    </div>
                  </section>
                )}

                <div className="mr-save-mid mr-print-row">
                  <button type="button" className="mr-solid-btn" onClick={() => { trackEvent('map_print', { from: 'below_maps' }); window.print(); }}>
                    Save or Print {apple?.status === 'done' ? 'Maps' : 'Map'} + Details
                  </button>
                </div>

                <div className="map-card mr-after">
                    <ul className="mr-list mr-next">
                      {apple?.status === 'done' ? (
                        <>
                          <li>These maps cover Google Maps and Apple Maps</li>
                          <li>Bing ranks businesses its own way</li>
                          <li>Our Full FREE Local SEO Audit reviews your Bing listing</li>
                        </>
                      ) : (
                        <>
                          <li>This map covers Google Maps only</li>
                          <li>Apple Maps and Bing rank businesses their own way</li>
                          <li>Our Full FREE Local SEO Audit reviews your listings there</li>
                        </>
                      )}
                    </ul>

                    <div className="mr-ctas">
                      <Link to="/audit" state={auditState} className="btn-primary" style={{ justifyContent: 'center' }} onClick={() => trackEvent('map_audit_click')}>
                        Get Your Full FREE Local SEO Audit
                      </Link>
                      <Link to="/contact" className="mr-print-btn" style={{ justifyContent: 'center' }} onClick={() => trackEvent('map_call_click')}>
                        Talk With Us About These Results
                      </Link>
                    </div>

                    <div className="mr-more">
                      {moreSent ? (
                        <>Thanks! More maps are coming soon and we will let you know.</>
                      ) : (
                        <>
                          <span className="mr-soon">Coming soon</span>
                          <span className="mr-more-head">More maps. What would help you?</span>
                          <em>Pick any</em>
                          <fieldset className="mr-wants" aria-label="What would help you">
                            {MORE_CHOICES.map((c) => (
                              <label key={c}>
                                <input type="checkbox" checked={wants.includes(c)} onChange={() => setWants((w) => (w.includes(c) ? w.filter((x) => x !== c) : [...w, c]))} />
                                {c}
                              </label>
                            ))}
                          </fieldset>
                          <div><button type="button" className="mr-blue-btn" onClick={wantMore}>I Want More Maps</button></div>
                          {moreError && <p role="alert">That did not go through. Please try again.</p>}
                        </>
                      )}
                    </div>

                    <p className="mr-meta">
                      Snapshot taken {taken} MT. Rankings vary by location, device and time, so treat this as a dated snapshot, not a guarantee.
                      {s.failed > 0 && ` ${s.failed} of 25 locations could not be checked and show as gray.`}
                    </p>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
