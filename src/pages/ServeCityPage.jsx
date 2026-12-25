import React from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import SEO from '../components/SEO.jsx';
import MapToolCallout from '../components/MapToolCallout.jsx';
import { jsonLdProps } from '../lib/jsonLd.js';
import { serveCities, getServeCity } from '../data/serveCities.js';

const furtherReading = [
  { slug: 'what-determines-local-search-visibility', title: 'What Actually Determines Whether Your Business Shows Up in Local Search' },
  { slug: 'google-ai-search-update-local-businesses', title: "Google Just Rewrote How Search Works. Here's What It Means for Local Businesses." },
];

function RichText({ parts, slug, style }) {
  return (
    <p style={style}>
      {parts.map((part, i) => (
        <React.Fragment key={i}>
          {part.to
            ? <Link to={part.to} style={{ color: 'var(--green)', textDecoration: 'none', fontWeight: 600 }}>{part.text}</Link>
            : part.text}
          {part.citation && (
            <sup>
              <a
                href={`#source-${slug}-${part.citation}`}
                style={{ color: 'var(--green)', textDecoration: 'none', fontWeight: 600, marginLeft: '1px' }}
              >
                {part.citation}
              </a>
            </sup>
          )}
        </React.Fragment>
      ))}
    </p>
  );
}

const bodyTextStyle = {
  fontFamily: "'DM Sans', sans-serif",
  fontSize: '0.95rem',
  color: 'var(--mid)',
  lineHeight: 1.75,
  marginBottom: '20px',
};

const h3Style = {
  fontFamily: "'Barlow Condensed', sans-serif",
  fontWeight: 800,
  fontSize: '1.6rem',
  textTransform: 'uppercase',
  color: 'var(--navy)',
  lineHeight: 1.1,
  letterSpacing: '-0.01em',
  marginBottom: '20px',
};

export default function ServeCityPage() {
  const { city: slug } = useParams();
  const city = getServeCity(slug);

  if (!city) {
    return <Navigate to="/serve" replace />;
  }

  const otherCities = serveCities.filter((c) => c.slug !== city.slug);

  // Light sections alternate ash/white in the order they render; the navy
  // hero, SAB callout, and CTA sit outside this sequence.
  let lightIndex = 0;
  const nextBg = () => (lightIndex++ % 2 === 0 ? 'var(--ash)' : 'var(--white)');

  return (
    <>
      <SEO
        title={city.seoTitle}
        description={city.seoDescription}
        canonical={`/serve/${city.slug}`}
        breadcrumbs={[{ name: 'Areas We Serve', path: '/serve' }, { name: city.name, path: `/serve/${city.slug}` }]}
      />
      {city.faqs && (
        <script type="application/ld+json" {...jsonLdProps({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": city.faqs.map((item) => ({
            "@type": "Question",
            "name": item.q,
            "acceptedAnswer": { "@type": "Answer", "text": item.a },
          })),
        })} />
      )}
      <Nav />
      <main style={{ paddingTop: '68px' }}>

        {/* Hero */}
        <section style={{ background: 'var(--navy)', padding: '80px 0 72px' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <div className="section-eyebrow light" style={{ marginBottom: '20px' }}>
              <Link to="/serve" style={{ color: 'inherit', textDecoration: 'none' }}>Areas We Serve</Link> / {city.name}
            </div>
            <h1 style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontWeight: 800,
              fontSize: '3rem',
              textTransform: 'uppercase',
              color: 'var(--white)',
              lineHeight: 1.05,
              letterSpacing: '-0.01em',
              marginBottom: '14px',
            }}>
              {city.heroTitle ? (
                <>{city.heroTitle.lead} <span style={{ color: 'var(--green-hi)' }}>{city.heroTitle.accent}</span></>
              ) : (
                <>Local SEO for <span style={{ color: 'var(--green-hi)' }}>{city.name}</span> Businesses</>
              )}
            </h1>
            <p style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: '0.75rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--green-hi)',
              lineHeight: 1.6,
              marginBottom: '20px',
            }}>
              Local SEO for Google Maps, Apple Maps, Bing, and AI search
            </p>
            <RichText
              parts={city.intro}
              slug={city.slug}
              style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '1rem', color: 'var(--slate)', lineHeight: 1.75, maxWidth: '640px' }}
            />
          </div>
        </section>

        {/* Local Market Snapshot */}
        {city.snapshot && (
          <section style={{ background: nextBg(), padding: '64px 0' }}>
            <div className="container" style={{ maxWidth: '800px' }}>
              <div style={{
                background: 'var(--white)',
                border: '1px solid var(--rule)',
                borderRadius: '12px',
                padding: '32px 28px',
                boxShadow: 'var(--shadow-card)',
              }}>
                <h2 style={h3Style}>Local Market Snapshot</h2>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {city.snapshot.map((parts, i) => (
                    <li key={i} style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      padding: '10px 0',
                      borderBottom: i < city.snapshot.length - 1 ? '1px solid var(--rule)' : 'none',
                    }}>
                      <span style={{ color: 'var(--green-hi)', fontSize: '0.9rem', marginTop: '2px', flexShrink: 0 }}>✓</span>
                      <RichText parts={parts} slug={city.slug} style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.9rem', color: 'var(--mid)', lineHeight: 1.6, margin: 0 }} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* Landscape narrative */}
        <section style={{ background: nextBg(), padding: '72px 0' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <h2 style={h3Style}>{city.landscapeHeading}</h2>
            {city.landscape.map((parts, i) => (
              <RichText key={i} parts={parts} slug={city.slug} style={bodyTextStyle} />
            ))}
          </div>
        </section>

        {/* Free map tool */}
        <section style={{ background: nextBg(), padding: '48px 0' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <MapToolCallout heading={`See your ${city.name} visibility heatmap on Google and Apple Maps`} placement={`city_${city.slug}`} />
          </div>
        </section>

        {/* Additional market sections */}
        {city.sections && city.sections.map((section) => (
          <section key={section.heading} style={{ background: nextBg(), padding: '64px 0' }}>
            <div className="container" style={{ maxWidth: '800px' }}>
              <h2 style={h3Style}>{section.heading}</h2>
              {section.paragraphs.map((parts, i) => (
                <RichText key={i} parts={parts} slug={city.slug} style={bodyTextStyle} />
              ))}
            </div>
          </section>
        ))}

        {/* Service Area Business callout (Denver only) */}
        {city.sab && (
          <section style={{ background: 'var(--navy)', padding: '64px 0' }}>
            <div className="container" style={{ maxWidth: '800px' }}>
              <h2 style={{ ...h3Style, color: 'var(--white)' }}>{city.sabHeading}</h2>
              {city.sab.map((parts, i) => (
                <RichText
                  key={i}
                  parts={parts}
                  slug={city.slug}
                  style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.95rem', color: 'var(--slate)', lineHeight: 1.75, marginBottom: 0 }}
                />
              ))}
            </div>
          </section>
        )}

        {/* FAQ */}
        {city.faqs && (
          <section style={{ background: nextBg(), padding: '64px 0' }}>
            <div className="container" style={{ maxWidth: '800px' }}>
              <h2 style={h3Style}>{city.name} Local SEO Questions</h2>
              {city.faqs.map((item) => (
                <div key={item.q} style={{ padding: '18px 0', borderBottom: '1px solid var(--rule)' }}>
                  <h3 style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontWeight: 700,
                    fontSize: '1rem',
                    color: 'var(--navy)',
                    marginBottom: '8px',
                  }}>
                    {item.q}
                  </h3>
                  <p style={{ ...bodyTextStyle, marginBottom: 0 }}>{item.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Areas We Serve */}
        <section style={{ background: nextBg(), padding: '64px 0' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <h2 style={h3Style}>Areas We Serve</h2>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '40px' }}>
              {city.areas.map((area) => (
                <span key={area} style={{
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: '0.85rem',
                  color: 'var(--navy)',
                  background: 'var(--white)',
                  border: '1px solid var(--rule)',
                  borderRadius: '20px',
                  padding: '7px 16px',
                }}>
                  {area}
                </span>
              ))}
            </div>

            {city.neighborhoods && (
              <div style={{ marginBottom: '32px' }}>
                <div style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: '0.65rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'var(--slate)',
                  marginBottom: '10px',
                }}>
                  {city.name} Neighborhoods We Frequently Work In
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {city.neighborhoods.map((n) => (
                    <span key={n} style={{
                      fontFamily: "'DM Sans', sans-serif",
                      fontSize: '0.78rem',
                      color: 'var(--mid)',
                      background: 'var(--white)',
                      borderRadius: '16px',
                      padding: '5px 12px',
                    }}>
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.85rem', color: 'var(--mid)' }}>
              Also serving{' '}
              {otherCities.map((c, i) => (
                <React.Fragment key={c.slug}>
                  <Link to={`/serve/${c.slug}`} style={{ color: 'var(--green)', textDecoration: 'none', fontWeight: 600 }}>
                    {c.name}
                  </Link>
                  {i < otherCities.length - 1 ? ' and ' : ''}
                </React.Fragment>
              ))}
              . See all <Link to="/serve" style={{ color: 'var(--green)', textDecoration: 'none', fontWeight: 600 }}>areas we serve</Link>.
            </p>
          </div>
        </section>

        {/* Further Reading */}
        <section style={{ background: nextBg(), padding: '48px 0' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <div style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: '0.65rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--slate)',
              marginBottom: '14px',
            }}>
              Further Reading
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {furtherReading.map((post) => (
                <Link
                  key={post.slug}
                  to={`/blog/${post.slug}`}
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: '0.9rem',
                    color: 'var(--navy)',
                    textDecoration: 'none',
                    padding: '10px 0',
                  }}
                >
                  {post.title} →
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Sources */}
        <section style={{ background: lightIndex % 2 === 1 ? 'var(--ash)' : 'var(--white)', padding: '0 0 48px' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <div style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: '0.65rem',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--slate)',
              marginBottom: '12px',
            }}>
              Sources
            </div>
            <ol style={{ padding: 0, margin: 0, listStylePosition: 'inside' }}>
              {city.sources.map((source, i) => (
                <li
                  key={i}
                  id={`source-${city.slug}-${i + 1}`}
                  style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: '0.75rem',
                    color: 'var(--slate)',
                    lineHeight: 1.6,
                    marginBottom: '6px',
                    scrollMarginTop: '88px',
                  }}
                >
                  {source}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* CTA */}
        <section style={{ background: 'var(--navy)', padding: '64px 0' }}>
          <div className="container" style={{ maxWidth: '800px', textAlign: 'center' }}>
            <Link to="/audit" className="btn-primary" style={{ textDecoration: 'none' }}>
              Get My FREE Local SEO Audit
            </Link>
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
