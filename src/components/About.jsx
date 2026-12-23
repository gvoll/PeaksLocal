import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import ProcessFlow from './ProcessFlow.jsx';
import { founder } from '../data/founder.js';

const faqLink = { color: 'inherit', textDecoration: 'underline', textDecorationColor: 'rgba(58,173,100,0.5)', textUnderlineOffset: '3px' };

const callouts = [
  {
    title: 'Verified Agency Partner',
    icon: '✓',
    points: [
      'Google & Apple Agency Partner',
      'Secure, role-based access to your accounts',
      'No password sharing, ever',
    ],
  },
  {
    title: 'Program Management Approach',
    icon: '⊙',
    points: [
      '20+ years delivering complex systems projects',
      'Clear, structured process',
      'Documented deliverables & defined milestones',
    ],
  },
  {
    title: 'Local Roots, National Reach',
    icon: '◎',
    points: [
      'Based in Denver, serving Colorado & nationwide',
      'Any business ready to grow, near or far',
      'In-person appointments for local clients',
      'Virtual consultations available for everyone',
    ],
  },
];

export default function About() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('visible');
        });
      },
      { threshold: 0.1 }
    );
    const reveals = sectionRef.current?.querySelectorAll('.reveal');
    reveals?.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="about" ref={sectionRef}>
      <div className="about-mindset">
        <div className="container">
          <h1 className="about-mindset-heading reveal">
            <span className="about-mindset-line">AN ENGINEERING MINDSET.</span>
            <span className="about-mindset-line">A CONSULTING BACKGROUND.</span>
            <span className="about-mindset-line">
              A <span className="about-mindset-local">LOCAL</span> FOCUS.
            </span>
          </h1>

          <p className="about-mindset-body reveal reveal-delay-1">
            PeaksLocal is a specialized local SEO company in Denver, led by a local SEO consultant with a program management background. We bring that discipline to how your business shows up across search, maps, and AI.
          </p>

          <p className="about-mindset-body reveal reveal-delay-2">
            Many local marketing agencies focus on paid campaigns and one-off tactics. We treat your local SEO as one system: accurate, consistent business information across every platform, the foundation of your local visibility. We run that work like a program, with clear objectives, defined milestones, and open communication from day one.
          </p>

          <blockquote className="about-pull-quote reveal reveal-delay-3">
            The result: a service that treats your <Link to="/faq#what-does-local-seo-include" style={faqLink}>local SEO</Link> the way a good IT partner treats your infrastructure. Built right, monitored and optimized over time, and documented throughout.
          </blockquote>

          <div className="reveal reveal-delay-4" style={{ display: 'flex', alignItems: 'flex-start', gap: '20px', marginTop: '32px', maxWidth: '760px' }}>
            <picture style={{ flexShrink: 0 }}>
              <source type="image/webp" srcSet={founder.imageWebp} />
              <img
                src={founder.image}
                width="96"
                height="96"
                alt={`${founder.name}, founder of PeaksLocal`}
                style={{ width: '96px', height: '96px', borderRadius: '50%', objectFit: 'cover', display: 'block', border: '2px solid rgba(58,173,100,0.5)' }}
              />
            </picture>
            <div>
              <p
                style={{
                  fontFamily: "'Dancing Script', cursive",
                  fontSize: '2rem',
                  color: 'rgba(255,255,255,0.9)',
                  margin: 0,
                  lineHeight: 1.2,
                }}
              >
                {founder.name}, {founder.jobTitle}
              </p>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.92rem', color: 'rgba(255,255,255,0.78)', lineHeight: 1.7, margin: '8px 0 10px' }}>
                {founder.bio}
              </p>
              <a
                href={founder.linkedin}
                target="_blank"
                rel="noreferrer"
                style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.85rem', color: 'var(--green-hi)', textDecoration: 'none' }}
              >
                Connect on LinkedIn →
              </a>
            </div>
          </div>

          <p className="about-mindset-body reveal reveal-delay-5" style={{ marginTop: '32px', marginBottom: '8px' }}>
            We'd welcome the chance to be your local visibility partner:
          </p>
          <ul className="about-mindset-body reveal reveal-delay-5" style={{ margin: 0, paddingLeft: '20px', listStyle: 'disc' }}>
            <li style={{ marginBottom: '6px' }}>
              <strong style={{ fontWeight: 700, color: '#fff' }}>Want to see where you stand?</strong> Start with our <Link to="/audit" style={faqLink}>free audit</Link>. No obligation.
            </li>
            <li>
              <strong style={{ fontWeight: 700, color: '#fff' }}>Ready to improve your local search visibility?</strong> <Link to="/contact" style={faqLink}>Reach out</Link> anytime.
            </li>
          </ul>
        </div>
      </div>

      <div className="about-callouts-wrapper">
        <div className="container about-callouts-grid"
        style={{ display: 'flex', justifyContent: 'center', width: '100%' }}
        >
      
          <div className="about-callouts"
          style={{ 
        width: '100%', 
        maxWidth: '1200px', // A wider maxWidth allows 3 columns to sit comfortably side-by-side
        margin: '0 auto', 
        display: 'flex', 
        flexDirection: 'row', // Aligns the boxes horizontally on the same line
        flexWrap: 'wrap', // Cards drop to the next line when three will not fit (phones, tablets)
        gap: '20px', // Puts space between the boxes
        justifyContent: 'center' // Keeps them tightly centered if the screen is huge
      }}
          >
            {callouts.map((c, i) => (
              <div
                key={c.title}
                className={`reveal reveal-delay-${i + 1}`}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  padding: '22px 22px',
                  display: 'flex',
                  gap: '16px',
                  alignItems: 'flex-start',
                  transition: 'background 0.2s',
                  flex: '1 1 280px',
                  minWidth: 'min(280px, 100%)'
                }}
              >
                <div style={{
                  width: '36px',
                  height: '36px',
                  background: 'rgba(58,173,100,0.12)',
                  border: '1px solid rgba(58,173,100,0.25)',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--green-hi)',
                  fontSize: '1rem',
                  flexShrink: 0,
                }}>
                  {c.icon}
                </div>
                <div>
                  <h4 style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontWeight: 700,
                    fontSize: '1rem',
                    textTransform: 'uppercase',
                    color: 'var(--white)',
                    letterSpacing: '0.04em',
                    marginBottom: '8px',
                  }}>
                    {c.title}
                  </h4>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '7px' }}>
                    {c.points.map((point) => (
                      <li
                        key={point}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: '0.85rem',
                          color: 'var(--slate)',
                          lineHeight: 1.5,
                        }}
                      >
                        <span style={{ color: 'var(--green-hi)', fontSize: '0.8rem', marginTop: '2px', flexShrink: 0 }}>✓</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
