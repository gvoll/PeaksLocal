import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import SEO from '../components/SEO.jsx';
import SampleVisibilityMap from '../components/SampleVisibilityMap.jsx';
import { trackEvent } from '../lib/analytics.js';
import { jsonLdProps } from '../lib/jsonLd.js';

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';

// Shared by MapPage and MapResultPage. Raw CSS for the same SSR reason as the
// other components (React escapes quotes inside a <style> text child).
export const mapStyles = `
  .map-wrap { background: var(--ash); padding: 56px 0 90px; }
  .map-head { text-align: center; max-width: 720px; margin: 0 auto 36px; }
  .map-h1 { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 2.8rem; text-transform: uppercase; color: var(--navy); line-height: 1.05; margin: 8px 0 14px; }
  .map-free { display: inline-block; background: #ffd35c; border-radius: 6px; padding: 0 12px; line-height: 1.12; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .map-lede { font-family: 'DM Sans', sans-serif; color: var(--mid); font-size: 1.05rem; line-height: 1.6; margin: 0; }
  .map-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 440px); gap: 36px; align-items: start; max-width: 1040px; margin: 0 auto; }
  .map-card { background: var(--white); border: 1px solid var(--rule); border-radius: 16px; padding: 32px; box-shadow: 0 8px 40px rgba(15,36,64,0.1); }
  .map-steps { display: flex; gap: 8px; margin-bottom: 22px; font-family: 'DM Mono', monospace; font-size: 0.68rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--slate); }
  .map-steps span.on { color: var(--green); font-weight: 500; }
  .map-label { font-family: 'DM Sans', sans-serif; font-size: 0.85rem; font-weight: 500; color: var(--ink); margin-bottom: 6px; display: block; }
  .map-label .opt { font-weight: 400; color: var(--slate); margin-left: 6px; font-size: 0.78rem; }
  .map-input { padding: 12px 16px; border: 1.5px solid var(--rule); border-radius: 6px; font-size: 0.95rem; font-family: 'DM Sans', sans-serif; color: var(--ink); background: var(--white); width: 100%; outline: none; box-sizing: border-box; }
  .map-input:focus { border-color: var(--green-hi); box-shadow: 0 0 0 3px rgba(58,173,100,0.12); }
  .map-audit-box { margin-top: 16px; padding: 16px 18px; border: 1px solid var(--rule); border-radius: 10px; background: #f6faf7; font-family: 'DM Sans', sans-serif; }
  .map-audit-h { font-weight: 700; font-size: 0.95rem; color: var(--navy); margin-bottom: 8px; }
  .map-audit-box ul { margin: 0 0 14px; padding-left: 18px; list-style: disc; font-size: 0.88rem; color: var(--mid); line-height: 1.5; }
  .map-audit-box li { margin-bottom: 4px; }
  .map-audit-box li a { color: var(--green); }
  .map-audit-sub { font-weight: 700; font-size: 0.88rem; color: var(--navy); margin: 0 0 6px; }
  .map-audit-box .btn-primary { display: inline-flex; text-decoration: none; }
  .map-hint { font-family: 'DM Sans', sans-serif; font-size: 0.78rem; color: var(--mid); margin-top: 6px; line-height: 1.5; }
  .map-form { display: flex; flex-direction: column; gap: 18px; }
  .map-pick { display: flex; flex-direction: column; gap: 10px; }
  .map-pick-h { font-family: 'DM Sans', sans-serif; font-weight: 700; font-size: 1.1rem; color: var(--navy); margin: 0; }
  .map-pick-sub { margin: -4px 0 0; }
  .map-pick-bul { margin: -6px 0 0; padding-left: 18px; list-style: disc; }
  .map-choice-go { flex: none; background: var(--green); color: #ffffff; font-size: 0.8rem; font-weight: 700; padding: 7px 12px; border-radius: 6px; white-space: nowrap; }
  .map-choice { display: flex; align-items: center; justify-content: space-between; gap: 12px; text-align: left; border: 1.5px solid var(--green-hi); border-radius: 8px; padding: 12px 14px; background: var(--white); cursor: pointer; font-family: 'DM Sans', sans-serif; width: 100%; }
  .map-choice:hover, .map-choice:focus { border-color: var(--green-hi); outline: none; }
  .map-choice strong { display: block; color: var(--navy); font-size: 0.95rem; }
  .map-choice span { display: block; color: var(--mid); font-size: 0.8rem; margin-top: 2px; }
  .map-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .map-chip { border: 1px solid var(--rule); background: var(--ash); border-radius: 999px; padding: 5px 12px; font-size: 0.8rem; font-family: 'DM Sans', sans-serif; cursor: pointer; color: var(--ink); }
  .map-chip.on { background: var(--green-pale); border-color: var(--green-hi); color: var(--green); }
  .map-check { display: flex; gap: 10px; align-items: flex-start; font-family: 'DM Sans', sans-serif; font-size: 0.85rem; color: var(--mid); line-height: 1.5; }
  .map-check input { margin-top: 3px; }
  .map-apple-opt { border: 1.5px solid var(--green-hi); background: var(--green-pale); border-radius: 8px; padding: 12px 14px; cursor: pointer; }
  .map-bul { display: list-item; list-style: disc; margin-left: 18px; }
  .map-apple-opt strong { display: block; color: var(--navy); font-size: 0.95rem; }
  .map-error { background: #fdecea; color: #8a1c1c; border-radius: 6px; padding: 10px 14px; font-family: 'DM Sans', sans-serif; font-size: 0.88rem; line-height: 1.5; }
  .map-note { background: #fff6e0; color: #6b4b00; border-radius: 6px; padding: 10px 14px; font-family: 'DM Sans', sans-serif; font-size: 0.88rem; line-height: 1.5; }
  .map-error a { color: #8a1c1c; font-weight: 600; }
  .map-error-contact { margin-top: 6px; }
  .map-link { background: none; border: none; padding: 0; color: var(--green); font-family: 'DM Sans', sans-serif; font-size: 0.85rem; cursor: pointer; text-decoration: underline; }
  .map-about { max-width: 1040px; margin: 56px auto 0; font-family: 'DM Sans', sans-serif; }
  .map-about h2 { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 1.7rem; text-transform: uppercase; color: var(--navy); line-height: 1.1; margin: 0 0 18px; text-align: center; }
  .map-how { list-style: none; margin: 0 0 48px; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .map-how li { background: var(--white); border: 1px solid var(--rule); border-radius: 12px; padding: 18px; font-size: 0.9rem; color: var(--mid); line-height: 1.5; }
  .map-how b { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: var(--green); color: #ffffff; font-size: 0.85rem; margin-bottom: 10px; }
  .map-how strong { display: block; color: var(--navy); font-size: 1rem; margin-bottom: 4px; }
  .map-faq { max-width: 720px; margin: 0 auto; }
  .map-faq details { background: var(--white); border: 1px solid var(--rule); border-radius: 10px; margin-bottom: 10px; }
  .map-faq summary { cursor: pointer; padding: 14px 18px; font-weight: 700; font-size: 0.95rem; color: var(--navy); }
  .map-faq details p { margin: 0; padding: 0 18px 16px; font-size: 0.9rem; color: var(--mid); line-height: 1.6; }
  .map-wait { text-align: center; padding: 30px 10px; font-family: 'DM Sans', sans-serif; color: var(--mid); }
  .map-wait strong { display: block; color: var(--navy); font-size: 1.1rem; margin-bottom: 6px; }
  .map-spinner { width: 38px; height: 38px; border: 4px solid var(--ash-deep); border-top-color: var(--green-hi); border-radius: 50%; margin: 0 auto 16px; animation: map-spin 0.9s linear infinite; }
  @keyframes map-spin { to { transform: rotate(360deg); } }
  .map-side-note { font-family: 'DM Sans', sans-serif; font-size: 0.85rem; color: var(--mid); text-align: center; margin-top: 12px; line-height: 1.5; }
  .map-explain { margin-top: 14px; padding: 0 4px; font-family: 'DM Sans', sans-serif; }
  .map-explain-h { font-family: 'DM Mono', monospace; font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--navy); margin: 0 0 6px; }
  .map-explain ul { margin: 0; padding-left: 18px; list-style: disc; font-size: 0.85rem; color: var(--mid); line-height: 1.5; }
  .map-explain li { margin-bottom: 4px; }
  @media (max-width: 860px) {
    .map-grid { grid-template-columns: 1fr; }
    .map-h1 { font-size: 2.2rem; }
    .map-card { padding: 24px 18px; }
    .map-how { grid-template-columns: 1fr; }
  }
`;

const SAMPLE_NOTE = 'Sample map. Yours shows your real rankings.';

const HOW_STEPS = [
  ['Find your business', 'Enter your business name and city, then pick your Google listing.'],
  ['Enter a search term', 'Type what a customer would search, like "plumber" or "coffee shop".'],
  ['Get your map', 'It appears on screen, usually in under a minute, and we email you a copy.'],
];

// Shown on the page and sent to search engines as FAQ data, so the two always match.
const QUESTIONS = [
  ['What does the local SEO visibility map check?', 'Where your business ranks on Google Maps for one search term, from 25 locations in a grid about 5 miles across, centered on your business. It also shows the competitors ranking around you.'],
  ['Is it really free?', 'Yes. No credit card. You get one free map per business every 60 days.'],
  ['Does it include Apple Maps?', 'Yes, if you want it. Check the box on the form or ask for it on your results page. Google and Apple often differ because each ranks businesses its own way.'],
  ['What if my business has no storefront?', 'It still works. For a Service-Area Business with a hidden address, we check around your Google pin.'],
  ['Why do rankings change from one location to the next?', 'Distance from the searcher is one of the main local ranking factors, along with how well your listing matches the search and how well known your business is.'],
];

export function Turnstile({ onToken }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !ref.current) return undefined;
    let widgetId;
    const render = () => {
      widgetId = window.turnstile.render(ref.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: onToken,
        'expired-callback': () => onToken(''),
      });
    };
    if (window.turnstile) render();
    else {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      s.async = true;
      s.onload = render;
      document.head.appendChild(s);
    }
    return () => {
      if (widgetId !== undefined && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [onToken]);
  return TURNSTILE_SITE_KEY ? <div ref={ref} /> : null;
}

async function postJson(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

// A blocked visitor may be a real owner (shared connection, a map someone else
// ran), so limit messages offer a way to reach us. New tab keeps what they typed.
function ErrorBox({ error }) {
  return (
    <div className="map-error" role="alert">
      {error.text}{error.audit && <> <Link to="/audit">Request a FREE Full Local SEO Audit</Link>.</>}
      {error.contact && (
        <div className="map-error-contact">Think this is a mistake? <Link to="/contact" target="_blank" rel="noreferrer">Contact us</Link>.</div>
      )}
    </div>
  );
}

export default function MapPage() {
  const navigate = useNavigate();
  // Step 2 is its own history entry, so the browser's Back button returns to
  // the business list. The entry alone is not enough: after a refresh there is
  // no picked business, so the form starts over.
  const location = useLocation();
  const navType = useNavigationType();
  const [lookup, setLookup] = useState({ name: '', cityState: '', fax: '' });
  const [businesses, setBusinesses] = useState(null);
  const [business, setBusiness] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [contact, setContact] = useState({ name: '', email: '', phone: '', optIn: false });
  const [token, setToken] = useState('');
  const [wantsApple, setWantsApple] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);
  const [queued, setQueued] = useState(false);
  const startedRef = useRef(false);
  const cardRef = useRef(null);
  const step = location.state?.step === 2 && business ? 2 : 1;
  const waiting = busy && step === 2;
  const shownRef = useRef({ view: '1-false-false', step: 1, key: location.key });
  const here = location.pathname + location.search;

  useEffect(() => {
    if (location.state?.step === 2 && !business) navigate(here, { replace: true, state: null });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Each step replaces the card's contents while the page stays where it was,
  // so on a phone the next screen can open near its bottom. Bring its top (or
  // the error message) into view. Back and Forward keep their old position.
  useEffect(() => {
    const view = `${step}-${queued}-${waiting}`;
    const shown = shownRef.current;
    if (shown.view === view) return;
    const byHistory = navType === 'POP' && shown.key !== location.key;
    shownRef.current = { view, step, key: location.key };
    if (shown.step !== step) setError(null);
    if (byHistory) return;
    const errorBox = !waiting && shown.step === step && cardRef.current?.querySelector('.map-error');
    if (errorBox) {
      errorBox.scrollIntoView({ block: 'center', behavior: 'instant' });
      return;
    }
    const top = cardRef.current?.getBoundingClientRect().top;
    if (top < 80) window.scrollTo({ top: top + window.scrollY - 80, behavior: 'instant' });
  }, [step, queued, waiting]); // eslint-disable-line react-hooks/exhaustive-deps

  const markStarted = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      trackEvent('map_start');
    }
  };

  async function handleLookup(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { ok, data } = await postJson('/api/map-lookup', lookup);
    setBusy(false);
    if (!ok) {
      setError({ text: data.error || 'Something went wrong. Please try again.', audit: ['busy', 'ip'].includes(data.reason), contact: data.reason === 'ip' });
      return;
    }
    setNote(data.warning || null);
    setBusinesses(data.businesses || []);
    trackEvent('map_lookup', { results: (data.businesses || []).length });
  }

  function pickBusiness(b) {
    setBusiness(b);
    setKeyword((b.category || '').toLowerCase());
    setQueued(false);
    navigate(here, { state: { step: 2 } });
    trackEvent('map_business_selected');
  }

  async function handleScan(e) {
    e.preventDefault();
    setError(null);
    if (TURNSTILE_SITE_KEY && !token) {
      setError({ text: 'Please complete the security check.' });
      return;
    }
    setBusy(true);
    trackEvent('map_submit');
    if (wantsApple) trackEvent('map_apple_optin');
    const { ok, data } = await postJson('/api/map-scan', {
      business, keyword, ...contact, wantsApple, fax: lookup.fax, turnstileToken: token, sourcePage: '/local-seo-visibility-map',
    });
    setBusy(false);
    if (ok && data.status === 'done' && data.id) {
      trackEvent('map_scan_done');
      // Take over the step 2 entry, so Back from the map is not a dead press.
      navigate(`/map/r/${data.id}`, { replace: window.history.state?.usr?.step === 2, state: wantsApple ? { apple: true } : null });
      return;
    }
    if (ok && data.status === 'queued') {
      setQueued(true);
      return;
    }
    setError({ text: data.error || 'Something went wrong. Please try again.', audit: ['repeat_email', 'repeat_business'].includes(data.reason), contact: ['repeat_email', 'repeat_business', 'ip'].includes(data.reason) });
  }

  const suggestions = business ? [...new Set((business.categories || []).map((c) => c.toLowerCase()))] : [];

  return (
    <>
      <SEO
        title="Free Local SEO Visibility Map for Google Maps"
        description="Free local SEO visibility map: see where your business ranks on Google Maps from 25 nearby locations, and who shows up above you. Apple Maps optional."
        canonical="/local-seo-visibility-map"
        noindex
        breadcrumbs={[{ name: 'Free Local SEO Visibility Map', path: '/local-seo-visibility-map' }]}
      />
      {/* PRE-LAUNCH HOLD: remove `noindex` above, and `hidden: true` on /map in
          scripts/prerender.mjs, when the tool is ready to be found in search. */}
      <style dangerouslySetInnerHTML={{ __html: mapStyles }} />
      <script type="application/ld+json" {...jsonLdProps({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: QUESTIONS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      })} />
      <Nav />
      <main style={{ paddingTop: '68px' }}>
        <section className="map-wrap">
          <div className="container">
            <div className="map-head">
              <h1 className="map-h1"><span className="map-free">Free</span> Local SEO Visibility Map</h1>
              <p className="map-lede">
                See where your business ranks on Google Maps from 25 locations around your area, and who shows up above you. Want Apple Maps too? Add it free when you request your map.
                Takes about a minute. Free, one map per business every 60 days.
              </p>
            </div>

            <div className="map-grid">
              <div className="map-card" ref={cardRef}>
                {queued && step === 2 ? (
                  <div className="map-wait">
                    <strong>Thanks, your map request is in.</strong>
                    Our free maps are busy today. We will email your map within 1 business day.
                  </div>
                ) : busy && step === 2 ? (
                  <div className="map-wait" role="status">
                    <div className="map-spinner" aria-hidden="true" />
                    <strong>Checking 25 locations around {business?.title}...</strong>
                    This usually takes 15 to 30 seconds. Please keep this page open.
                  </div>
                ) : step === 1 ? (
                  <>
                    <div className="map-steps"><span className="on">1. Find your business</span><span>· 2. Get your map</span></div>
                    {!businesses ? (
                      <form className="map-form" onSubmit={handleLookup}>
                        <input type="text" name="fax" value={lookup.fax} onChange={(e) => setLookup({ ...lookup, fax: e.target.value })}
                          tabIndex="-1" autoComplete="off" aria-hidden="true"
                          style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} />
                        <div>
                          <label className="map-label" htmlFor="map-name">Business name</label>
                          <input id="map-name" className="map-input" required maxLength={120} value={lookup.name}
                            onFocus={markStarted} onChange={(e) => setLookup({ ...lookup, name: e.target.value })}
                            placeholder="As it appears on Google" />
                        </div>
                        <div>
                          <label className="map-label" htmlFor="map-city">City and state</label>
                          <input id="map-city" className="map-input" required maxLength={80} value={lookup.cityState}
                            onChange={(e) => setLookup({ ...lookup, cityState: e.target.value })} placeholder="Denver, CO" />
                        </div>
                        {error && <ErrorBox error={error} />}
                        {!error && note && <div className="map-note">{note}</div>}
                        <button type="submit" className="btn-primary" disabled={busy} style={{ width: '100%', justifyContent: 'center' }}>
                          {busy ? 'Searching...' : 'Find my business'}
                        </button>
                      </form>
                    ) : (
                      <div className="map-pick">
                        {businesses.length ? (
                          <>
                            <p className="map-pick-h">Select your business to continue</p>
                            <p className="map-hint map-pick-sub">Click the listing that is yours.</p>
                            <ul className="map-hint map-pick-bul">
                              <li>Multiple locations? Select the one you want to check now</li>
                            </ul>
                            {businesses.map((b) => (
                              <button type="button" key={b.cid} className="map-choice" onClick={() => pickBusiness(b)}>
                                <div>
                                  <strong>{b.title}</strong>
                                  <span>{b.address || <>{b.city} · <em>Address hidden (Service-Area Business)</em></>}{b.category ? ` · ${b.category}` : ''}</span>
                                </div>
                                <b className="map-choice-go">Select &rarr;</b>
                              </button>
                            ))}
                          </>
                        ) : (
                          <p className="map-hint" style={{ fontSize: '0.9rem' }}>We could not find that business on Google. Check the spelling and city, or try the name exactly as it appears on Google Maps.</p>
                        )}
                        <p className="map-hint">
                          Not listed? <button type="button" className="map-link" onClick={() => setBusinesses(null)}>Search again</button>
                        </p>
                        <div className="map-audit-box">
                          <div className="map-audit-h">Or we can provide a comprehensive FREE Full Local SEO Audit of your business:</div>
                          <ul>
                            <li>We provide a current snapshot of the local visibility of your business</li>
                            <li>Local SEO Report Card: your status across 7 key areas (<Link to="/audit">see offering for more details</Link>)</li>
                            <li>Visibility map plus an AI snapshot of how often AI names you</li>
                          </ul>
                          <div className="map-audit-sub">Expectations:</div>
                          <ul>
                            <li>Your report card will be emailed to you within one business day</li>
                            <li>Includes a free 15-minute walkthrough of your results</li>
                            <li>No obligation, no sales pressure</li>
                          </ul>
                          <Link to="/audit" className="btn-primary" onClick={() => trackEvent('map_audit_click', { where: 'not_listed' })}>Request your FREE Full Local SEO Audit</Link>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="map-steps"><span>1. Find your business ·</span><span className="on">2. Get your map</span></div>
                    <form className="map-form" onSubmit={handleScan}>
                      <div className="map-choice" style={{ cursor: 'default' }}>
                        <strong>{business.title}</strong>
                        <span>{business.address || 'Service-Area Business: your address is hidden on Google on purpose, so we map around your Google pin.'} <button type="button" className="map-link" onClick={() => navigate(-1)}>Change</button></span>
                      </div>
                      <div>
                        <label className="map-label" htmlFor="map-keyword">What would a customer search?</label>
                        <input id="map-keyword" className="map-input" required minLength={2} maxLength={80} value={keyword}
                          onChange={(e) => setKeyword(e.target.value)} placeholder="e.g. plumber, martial arts school" />
                        {suggestions.length > 1 && (
                          <div className="map-chips">
                            {suggestions.map((s) => (
                              <button type="button" key={s} className={`map-chip${keyword === s ? ' on' : ''}`} onClick={() => setKeyword(s)}>{s}</button>
                            ))}
                          </div>
                        )}
                        <p className="map-hint">One search term per map. Skip the city name; the map checks from each location.</p>
                      </div>
                      <label className="map-check map-apple-opt">
                        <input type="checkbox" checked={wantsApple} onChange={(e) => setWantsApple(e.target.checked)} />
                        <span><strong>Also show my Apple Maps results (free)</strong><span className="map-bul">iPhone and Siri default to Apple Maps</span>
                          <span className="map-bul">See how it compares with Google</span>
                          <span className="map-bul">Adds only a few seconds</span></span>
                      </label>
                      <div>
                        <label className="map-label" htmlFor="map-cname">Your name</label>
                        <input id="map-cname" className="map-input" required maxLength={120} autoComplete="name"
                          value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
                      </div>
                      <div>
                        <label className="map-label" htmlFor="map-email">Email</label>
                        <input id="map-email" type="email" className="map-input" required maxLength={254} autoComplete="email"
                          value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
                        <p className="map-hint">We email you a link to your map.</p>
                      </div>
                      <div>
                        <label className="map-label" htmlFor="map-phone">Phone<span className="opt">optional</span></label>
                        <input id="map-phone" type="tel" className="map-input" maxLength={40} autoComplete="tel"
                          value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
                      </div>
                      <label className="map-check">
                        <input type="checkbox" checked={contact.optIn} onChange={(e) => setContact({ ...contact, optIn: e.target.checked })} />
                        <span>Send me occasional local SEO tips and updates from PeaksLocal. Unsubscribe anytime.</span>
                      </label>
                      <Turnstile onToken={setToken} />
                      {error && <ErrorBox error={error} />}
                      <button type="submit" className="btn-primary" disabled={busy} style={{ width: '100%', justifyContent: 'center' }}>
                        Get Your FREE Local SEO Visibility Map
                      </button>
                      <p className="map-hint" style={{ textAlign: 'center' }}>
                        By requesting a map you agree to our <Link to="/privacy" target="_blank" rel="noreferrer" style={{ color: 'var(--green)' }}>privacy policy</Link>.
                      </p>
                    </form>
                  </>
                )}
              </div>

              <div>
                <SampleVisibilityMap aiPanel="locked" footnote={SAMPLE_NOTE} markSample ariaLabel="Sample map for a fictional business, not your results" />
                <div className="map-explain">
                  <p className="map-explain-h">How to read your map</p>
                  <ul>
                    <li>Each dot is a location near your business.</li>
                    <li>The number is where you rank there for your search (1 is best).</li>
                    <li>Gray means not in the top 20.</li>
                  </ul>
                </div>
              </div>
            </div>

            {step === 1 && !businesses && (
              <div className="map-about">
                <h2>How the free visibility map works</h2>
                <ol className="map-how">
                  {HOW_STEPS.map(([title, text], i) => (
                    <li key={title}><b>{i + 1}</b><strong>{title}</strong>{text}</li>
                  ))}
                </ol>
                <div className="map-faq">
                  <h2>Common questions</h2>
                  {QUESTIONS.map(([q, a]) => (
                    <details key={q}><summary>{q}</summary><p>{a}</p></details>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
