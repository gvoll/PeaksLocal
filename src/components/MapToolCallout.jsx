import React from 'react';
import { Link } from 'react-router-dom';
import { trackEvent } from '../lib/analytics.js';

// Card that sends readers to the free map tool. Used on city pages and on blog
// posts about Maps. scripts/check-links.mjs fails the build if it goes missing.
export const MAP_TOOL_PATH = '/local-seo-visibility-map';

export default function MapToolCallout({ heading, placement }) {
  return (
    <aside
      aria-label="Free Local SEO Visibility Map"
      style={{ background: 'var(--white)', border: '2px solid var(--green)', borderRadius: '12px', padding: '28px 24px' }}
    >
      <div className="section-eyebrow" style={{ marginBottom: '10px' }}>Free tool</div>
      <h2 style={{
        fontFamily: "'Barlow Condensed', sans-serif",
        fontWeight: 800,
        fontSize: '1.5rem',
        textTransform: 'uppercase',
        color: 'var(--navy)',
        lineHeight: 1.1,
        margin: '0 0 10px',
      }}>
        {heading}
      </h2>
      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.95rem', color: 'var(--mid)', lineHeight: 1.6, margin: '0 0 18px' }}>
        Check 25 locations around your area and see who shows up ahead of you.
      </p>
      <Link
        to={MAP_TOOL_PATH}
        className="btn-primary"
        style={{ textDecoration: 'none', textAlign: 'center' }}
        onClick={() => trackEvent('map_cta_click', { placement })}
      >
        Get your free local SEO visibility map
      </Link>
    </aside>
  );
}
