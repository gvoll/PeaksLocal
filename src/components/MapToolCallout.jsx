import React from 'react';
import { Link } from 'react-router-dom';
import { trackEvent } from '../lib/analytics.js';
import SampleVisibilityMap from './SampleVisibilityMap.jsx';

// Card that sends readers to the free map tool. Used on city pages and on blog
// posts about Maps. scripts/check-links.mjs fails the build if it goes missing.
export const MAP_TOOL_PATH = '/local-seo-visibility-map';

// Raw CSS for the same SSR reason as the other components.
const styles = `
  .mtc { display: flex; flex-wrap: wrap; align-items: center; gap: 24px; background: var(--white); border: 2px solid var(--green); border-radius: 12px; padding: 28px 24px; }
  .mtc-text { flex: 1 1 300px; min-width: 0; font-family: 'DM Sans', sans-serif; }
  .mtc-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .mtc-free, .mtc-serve { display: inline-block; border-radius: 4px; padding: 3px 14px; font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 1.35rem; letter-spacing: 0.06em; text-transform: uppercase; line-height: 1.2; }
  .mtc-free { background: #ffd35c; color: var(--navy); }
  .mtc-serve { background: var(--navy); color: #ffffff; }
  .mtc h2 { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 1.6rem; text-transform: uppercase; color: var(--navy); line-height: 1.1; margin: 0 0 12px; }
  .mtc-self { margin: 0 0 14px; font-size: 1.02rem; font-weight: 700; color: var(--navy); line-height: 1.45; }
  .mtc ul { margin: 0 0 18px; padding-left: 18px; list-style: disc; font-size: 0.95rem; color: var(--mid); line-height: 1.6; }
  .mtc ul ul strong { color: var(--navy); }
  .mtc ul ul { margin: 2px 0 4px; list-style: circle; font-size: 0.88rem; }
  .mtc-sample { display: block; flex: 0 1 240px; margin: 0 auto; text-decoration: none; }
`;

export default function MapToolCallout({ heading, placement }) {
  const onClick = () => trackEvent('map_cta_click', { placement });
  return (
    <aside className="mtc" aria-label="Free Local SEO Visibility Map">
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      <div className="mtc-text">
        <div className="mtc-tags"><span className="mtc-free">Free</span><span className="mtc-serve">Self-Serve</span></div>
        <h2>{heading}</h2>
        <p className="mtc-self">Run it yourself in about a minute. No sales call, no credit card.</p>
        <ul>
          <li>
            A color-coded heatmap of where you rank from 25 locations around your business based on your related search term
            <ul><li><em><strong>Note:</strong> this is a snapshot of your visibility today as these can evolve based on multiple variables</em></li></ul>
          </li>
          <li>Both Google and Apple Maps versions are available - FREE</li>
        </ul>
        <Link to={MAP_TOOL_PATH} className="btn-primary" style={{ textDecoration: 'none', textAlign: 'center' }} onClick={onClick}>
          Get Your FREE Local SEO Visibility Map
        </Link>
      </div>
      {/* Same destination as the button, so it is skipped by keyboard and screen readers. */}
      <Link to={MAP_TOOL_PATH} className="mtc-sample" tabIndex={-1} aria-hidden="true" onClick={onClick}>
        <SampleVisibilityMap compact markSample />
      </Link>
    </aside>
  );
}
