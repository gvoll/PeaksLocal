import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const faqLink = { color: 'inherit', textDecoration: 'underline', textDecorationColor: 'rgba(58,173,100,0.5)', textUnderlineOffset: '3px' };

// Each box reads at a glance: one short lead line, then short bullets.
const problems = [
  {
    num: '01',
    title: 'Missing From \'Near Me\' Searches',
    lead: 'Customers search "near me." You may not come up.',
    bullets: [
      'Google, Siri and ChatGPT rely on business data they can trust',
      'Incomplete or outdated details can leave you out',
      'Customers choose who they see',
    ],
  },
  {
    num: '02',
    title: 'Conflicting Business Information',
    lead: <>Mixed up <Link to="/faq#nap-consistency" style={faqLink}>names, addresses or phone numbers</Link> cost you.</>,
    bullets: [
      'Search engines trust your listing less',
      'Customers get the wrong details',
      'You can slip in search and map results',
    ],
  },
  {
    num: '03',
    title: 'Competitors Pull Ahead',
    lead: <>Businesses that manage their <Link to="/faq#what-does-local-seo-include" style={faqLink}>local SEO</Link> can outrank you:</>,
    bullets: [
      'In search results',
      'On Google and Apple Maps',
      'In AI recommendations',
    ],
  },
];

// Raw CSS, injected via dangerouslySetInnerHTML rather than as a JSX text
// child. <style> content is HTML "raw text" -- browsers never decode entities
// inside it -- but React's normal text-child serialization HTML-escapes
// quotes/apostrophes (e.g. 'DM Sans' -> &#x27;DM Sans&#x27;), which broke
// prerendered CSS and caused an SSR/client hydration mismatch wherever this
// component renders.
const problemStyles = `
        /* All three in one row, or all three stacked. Never two and one. */
        .problem-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
        @media (max-width: 960px) { .problem-grid { grid-template-columns: minmax(0, 1fr); } }
        .problem-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 12px;
          padding: 32px 28px;
          position: relative;
          overflow: hidden;
          transition: border-color 0.25s ease, background 0.25s ease;
        }
        .problem-card::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background: var(--green);
          transform: scaleY(0);
          transform-origin: bottom;
          transition: transform 0.3s ease;
        }
        .problem-lead { font-family: 'DM Sans', sans-serif; font-size: 1.05rem; font-weight: 700; color: var(--white); line-height: 1.45; margin: 0 0 14px; }
        .problem-list { margin: 0; padding-left: 18px; list-style: disc; font-family: 'DM Sans', sans-serif; font-size: 0.95rem; color: rgba(255,255,255,0.75); line-height: 1.5; }
        .problem-list li { margin-bottom: 8px; }
        .problem-list li::marker { color: var(--green-hi); }
        .problem-card:hover::before {
          transform: scaleY(1);
        }
        .problem-card:hover {
          border-color: rgba(58,173,100,0.25);
          background: rgba(255,255,255,0.06);
        }
`;

export default function Problem() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.12 }
    );
    const reveals = sectionRef.current?.querySelectorAll('.reveal');
    reveals?.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: problemStyles }} />
      <section
        id="problem"
        ref={sectionRef}
        style={{ background: 'var(--navy)', padding: '100px 0' }}
      >
        <div className="container">
          {/* Header */}
          <div style={{ maxWidth: '680px', marginBottom: '64px' }}>
            <div className="section-eyebrow reveal">THE VISIBILITY PROBLEM</div>
            <h2
              className="reveal reveal-delay-1"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                fontWeight: 800,
                fontSize: '3rem',
                textTransform: 'uppercase',
                color: 'var(--white)',
                lineHeight: 1.05,
                marginBottom: '20px',
                letterSpacing: '-0.01em',
              }}
            >
              Most Businesses Assume They Show Up. Many Don't.
            </h2>
            <p
              className="reveal reveal-delay-2"
              style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '1rem',
                color: 'var(--slate)',
                lineHeight: 1.75,
              }}
            >
              Even the best businesses can be invisible to customers actively searching for products or services. It's usually not a reputation problem. It's gaps in local SEO fundamentals, like the <Link to="/faq#data-layer" style={faqLink}>data layer</Link> that powers modern search.
            </p>
          </div>

          {/* Cards */}
          <div className="problem-grid">
            {problems.map((p, i) => (
              <div
                key={p.num}
                className={`problem-card reveal reveal-delay-${i + 1}`}
              >
                <div style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  fontWeight: 800,
                  fontSize: '2.8rem',
                  color: 'rgba(58,173,100,0.18)',
                  lineHeight: 1,
                  marginBottom: '16px',
                  letterSpacing: '-0.02em',
                }}>
                  {p.num}
                </div>
                <h3 style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  fontWeight: 700,
                  fontSize: '1.25rem',
                  textTransform: 'uppercase',
                  color: 'var(--white)',
                  letterSpacing: '0.02em',
                  marginBottom: '12px',
                  lineHeight: 1.2,
                }}>
                  {p.title}
                </h3>
                <p className="problem-lead">{p.lead}</p>
                <ul className="problem-list">
                  {p.bullets.map((b) => <li key={b}>{b}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
