import React from 'react';
import { Link } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import SEO from '../components/SEO.jsx';
import SampleReportCard from '../components/SampleReportCard.jsx';
import SampleVisibilityMap from '../components/SampleVisibilityMap.jsx';
import { MAP_TOOL_PATH } from '../components/MapToolCallout.jsx';
import { trackEvent } from '../lib/analytics.js';

// One shareable address for every free starting point (bios, directories, social).
// Raw CSS for the same SSR reason as the other components.
const styles = `
  .ft { background: var(--ash); padding: 48px 20px 72px; font-family: 'DM Sans', sans-serif; }
  .ft-in { max-width: 920px; margin: 0 auto; }
  .ft h1 { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: clamp(2.2rem, 6vw, 3.2rem); text-transform: uppercase; color: var(--navy); line-height: 1.05; text-align: center; margin: 0 0 12px; }
  .ft-sub { text-align: center; color: var(--navy); font-size: 1.2rem; font-weight: 700; margin: 0 0 36px; }
  .ft-card { display: flex; flex-wrap: wrap; align-items: center; gap: 28px; background: var(--white); border: 2px solid var(--green); border-radius: 12px; padding: 28px 24px; margin-bottom: 24px; }
  .ft-text { flex: 1 1 320px; min-width: 0; }
  .ft-tag { display: inline-block; border-radius: 4px; padding: 3px 14px; margin-bottom: 12px; font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 1.2rem; letter-spacing: 0.06em; text-transform: uppercase; background: #ffd35c; color: var(--navy); }
  .ft-tag.alt { background: var(--navy); color: #ffffff; }
  .ft h2 { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 1.9rem; text-transform: uppercase; color: var(--navy); line-height: 1.1; margin: 0 0 10px; }
  .ft-text p { color: var(--mid); font-size: 1.05rem; line-height: 1.6; margin: 0 0 10px; }
  .ft-text .ft-when { font-weight: 700; color: var(--green); margin-bottom: 20px; }
  .ft .btn-primary { display: inline-block; text-align: center; text-decoration: none; }
  .ft-visuals { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 16px; margin: 0 auto; }
  .ft-report { width: 300px; max-width: 100%; }
  .ft-map { width: 240px; max-width: 100%; }
  .ft-text .ft-note { font-size: 0.85rem; line-height: 1.5; margin: 12px 0 0; }
  .ft h2.ft-which { text-align: center; margin: 40px 0 16px; }
  .ft-table { width: 100%; table-layout: fixed; border-collapse: collapse; background: var(--white); color: var(--ink); font-size: 0.95rem; line-height: 1.45; }
  .ft-table th, .ft-table td { border: 1px solid var(--rule); padding: 12px; text-align: left; vertical-align: top; overflow-wrap: break-word; }
  .ft-table thead th { background: var(--navy); color: #ffffff; }
  .ft-table tbody th { width: 24%; background: #eef6f0; color: var(--green); }
  .ft-table thead td { width: 24%; }
  @media (max-width: 720px) { .ft-table { font-size: 0.82rem; } .ft-table th, .ft-table td { padding: 8px; } .ft { padding: 32px 16px 56px; } .ft .btn-primary { display: block; }
    /* Peek at the report only, so the second tool is not buried on phones. */
    .ft-report { max-height: 230px; overflow: hidden; -webkit-mask-image: linear-gradient(#000 65%, transparent); mask-image: linear-gradient(#000 65%, transparent); }
    .ft-report + .ft-map { display: none; }
  }
`;

export default function FreeToolsPage() {
  return (
    <>
      <SEO
        title="Free Local SEO Tools"
        description="Free local SEO tools for small businesses: get a local SEO audit with a report card, or map your Google Maps rankings yourself. Apple Maps optional."
        canonical="/free-tools"
        breadcrumbs={[{ name: 'Free Tools', path: '/free-tools' }]}
      />
      <Nav />
      <main style={{ paddingTop: '68px' }}>
        <style dangerouslySetInnerHTML={{ __html: styles }} />
        <section className="ft">
          <div className="ft-in">
            <h1>Free Local SEO Tools</h1>
            <p className="ft-sub">See where your business shows up on Google, Apple Maps and AI search, and where customers are missing you.</p>

            <div className="ft-card">
              <div className="ft-text">
                <span className="ft-tag">★ Recommended start</span>
                <h2>Free Local SEO Audit</h2>
                <p>A Local SEO Report Card covering 7 key areas, including Google, Apple and Bing, plus a visibility map and a snapshot of how often AI names you, so you can see your strengths, gaps and where to focus first.</p>
                <p className="ft-when">Emailed to you within 1 business day</p>
                <Link to="/audit" className="btn-primary" onClick={() => trackEvent('audit_cta_click', { placement: 'free_tools' })}>
                  Get Your Free Local SEO Audit
                </Link>
                <p className="ft-note">After your audit, get a free Apple Maps view with our map tool, where you can also request more maps.</p>
              </div>
              <div className="ft-visuals">
                <div className="ft-report"><SampleReportCard caption="" /></div>
                <div className="ft-map"><SampleVisibilityMap compact markSample /></div>
              </div>
            </div>

            <div className="ft-card">
              <div className="ft-text">
                <span className="ft-tag alt">Want an answer now?</span>
                <h2>Local SEO Visibility Map</h2>
                <p>Check your Google Maps ranking from 25 locations around your business. Add Apple Maps free too, as the two often differ.</p>
                <p className="ft-when">Run it yourself in about a minute</p>
                <Link to={MAP_TOOL_PATH} className="btn-primary" onClick={() => trackEvent('map_cta_click', { placement: 'free_tools' })}>
                  Run Your Free Map
                </Link>
                <p className="ft-note">One free map per business every 60 days.</p>
                <p className="ft-note">Coming soon: paid maps for more search terms, more locations and monthly tracking. Interested? Choose <strong>Request More Maps</strong> on your results page and we will let you know.</p>
              </div>
              <div className="ft-visuals">
                <div className="ft-map"><SampleVisibilityMap compact markSample ariaLabel="Sample visibility map for a fictional business: a five by five grid of rankings" /></div>
              </div>
            </div>

            <h2 className="ft-which">Which should I start with?</h2>
            <table className="ft-table">
              <thead>
                <tr><td /><th scope="col">Free Audit</th><th scope="col">Visibility Map</th></tr>
              </thead>
              <tbody>
                <tr><th scope="row">Best for</th><td>Seeing your strengths and gaps</td><td>A quick look at where you rank</td></tr>
                <tr><th scope="row">You get</th><td>Report card, map and AI snapshot</td><td>A color-coded ranking map</td></tr>
                <tr><th scope="row">Covers</th><td>Google, Apple, Bing, your website, directories, reviews and social</td><td>Google Maps, plus Apple Maps if you add it</td></tr>
                <tr><th scope="row">Timing</th><td>Emailed within 1 business day</td><td>About a minute</td></tr>
              </tbody>
            </table>

          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
