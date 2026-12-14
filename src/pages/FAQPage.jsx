import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import SEO from '../components/SEO.jsx';
import { jsonLdProps } from '../lib/jsonLd.js';

const faqs = [
  {
    id: 'what-does-local-seo-include',
    q: 'What does local SEO actually include?',
    a: 'Local SEO is the work that gets your business shown in Google Maps, Apple Maps, Bing, and AI answers when nearby customers search. It starts with your business information (name, address, phone, categories, hours, services, descriptions), which platforms use to understand who you are, where you are, and what you offer. That information lives across Google, Apple Maps, Bing, directories, and your website at the same time. When it is complete and matches everywhere, platforms trust it and show you more often. Reviews, website structured data, and ongoing upkeep build on that foundation.',
  },
  {
    id: 'local-seo-vs-paid-ads',
    q: 'How is local SEO different from paid ads?',
    a: "Paid ads, like Google Ads or Local Services Ads, put you at the top of results for as long as you pay, usually per click or per lead, and they stop when the budget does. Local SEO earns your place in the regular map and search results, and in AI answers, by making your business information complete, consistent, and trusted. It takes longer to build, but it keeps working without a per-click cost. Many businesses use both. PeaksLocal focuses on local SEO.",
  },
  {
    id: 'is-this-seo',
    q: 'Is this the same as SEO?',
    a: "Yes, it's local SEO, starting with the data layer. Traditional SEO often focuses on keywords and content. PeaksLocal starts underneath that: your Google, Apple Maps, and Bing profiles, your website's structured data, and consistent details across directories, because that's what search engines, maps, and AI tools check first. Keywords and content work better once that foundation is right.",
  },
  {
    id: 'what-is-geo',
    q: 'What is GEO (generative engine optimization), and do I need it?',
    a: "GEO is a term for optimizing content so AI tools like ChatGPT and Google's AI Overviews cite or recommend your business. Google's own team has said there's nothing special businesses need to do for AI-generated answers beyond solid, ordinary local SEO: AI Overviews and AI Mode pull from the same underlying search index that ranks your regular listings, there's no separate database a GEO service gets you into. A business with accurate profiles, real reviews, and content that clearly answers what customers ask is already doing the work GEO promises.",
  },
  {
    id: 'nap-consistency',
    q: 'Why does NAP consistency matter?',
    a: 'NAP stands for Name, Address, Phone. When these match exactly across every platform, search systems trust the information and are more likely to surface your business. Mismatches create confusion; platforms resolve that confusion by recommending someone else.',
  },
  {
    id: 'structured-data',
    q: 'What is structured data?',
    a: 'Structured data is code added to your website (called Schema markup) that helps search engines and AI systems understand your business in a machine-readable way: your hours, service area, categories, and more. Without it, platforms have to guess.',
  },
  {
    id: 'apple-maps',
    q: 'Why does Apple Maps matter?',
    a: 'Apple Maps powers directions, Siri recommendations, and local search on every iPhone. If your listing in Apple Business (formerly Apple Business Connect) is incomplete or unclaimed, you\'re invisible to a large share of mobile users who never open Google.',
  },
  {
    id: 'why-bing',
    q: 'Why does Bing matter?',
    a: 'Bing powers its own search and also feeds data into ChatGPT and other AI tools. An optimized Bing Places profile extends your reach into AI-driven discovery, not just traditional search.',
  },
  {
    id: 'why-reviews',
    q: 'Why are reviews important?',
    a: "Reviews signal trust to both customers and platforms. Google says more reviews and positive ratings can help your local ranking. Replying shows customers you're paying attention, and many local search practitioners also consider recent reviews important.",
  },
  {
    id: 'review-gating-policy',
    q: 'What is review gating, and why does Google prohibit it?',
    a: "Review gating means steering only your happiest customers toward leaving a public review, often by asking for feedback privately first and only directing satisfied customers on to the review platform. Google's policy explicitly prohibits this, alongside incentivized reviews and pressuring customers for a review while they're still on site. The distinction that matters: an organic review that happens to praise a specific staff member is fine. What's prohibited is the business side, training staff or building a process to solicit reviews selectively.",
  },
  {
    id: 'report-card',
    q: 'What is the free Local SEO Report Card?',
    a: 'It\'s a free local SEO audit of your business across seven areas: Google Business Profile, Apple Business, Bing Places, website structured data, trust directories, reviews, and social profiles. You get an overall rating, a status for each area, and a short list of what to fix first.',
  },
  {
    id: 'visibility-map',
    q: 'What is the free Local SEO Visibility Map?',
    a: "PeaksLocal's FREE Local SEO Visibility Map* shows where your business ranks on Google Maps when people search your chosen keyword from 25 locations in your area. You can also get a FREE Apple Maps version by checking the box on the form or requesting it from your results page.",
    bullets: [
      'Google and Apple heatmaps often differ, because each ranks its own way',
      'Each map is a snapshot from when it is made; rankings can change by location, device and time',
      "If you'd like to create more maps based on different search terms, locations or for monthly tracking, select 'Request More Maps' on your results page and we will follow up with more details",
      'For a more detailed look, request a Full FREE Local SEO Audit',
    ],
    note: '*One free map per business every 60 days (includes Google and Apple versions)',
  },
  {
    id: 'profile-drift',
    q: 'Why do profiles drift over time?',
    a: 'Businesses change addresses, update hours, or add services, but not every platform gets updated automatically. Data aggregators also push old information back into directories. Without active maintenance, your listings drift and your visibility quietly erodes.',
  },
  {
    id: 'setup-vs-management',
    q: "What's the difference between Local SEO Setup and Local SEO Management?",
    a: 'Local SEO Setup is a complete setup and correction of your business information, establishing your verified presence across every major platform from scratch. Local SEO Management is ongoing monitoring and maintenance to keep everything current and consistent as platforms and your business details change over time.',
  },
  {
    id: 'where-do-you-serve',
    q: 'What areas do you serve?',
    a: "We are based in Denver and work with businesses across Colorado's Front Range, from Fort Collins to Colorado Springs. Our service is not limited by geography: any local business looking to strengthen its local SEO can work with us, whether you are in Denver, Dallas, or anywhere in between.",
  },
];

// Keep alphabetical by term — this list is meant to grow, and the compact
// TOC below assumes alphabetical order rather than sorting at render time.
const glossary = [
  { id: 'centroid', term: 'Centroid', def: 'The calculated center point Google uses to represent a service area business\'s location, since there\'s no physical address to pin. It\'s a weaker distance signal than an exact address, which is why service area businesses often see a smaller effective ranking radius than physical locations.' },
  { id: 'citation', term: 'Citation', def: 'Two related but distinct meanings. In local SEO, any online mention of your business name, address, and phone number, found on directories, review sites, or industry listings; consistent citations build platform trust. In AI search, a source an AI engine pulls from when generating an answer, which doesn\'t always come with your business actually being named (see: ghost citation).' },
  { id: 'data-aggregator', term: 'Data Aggregator', def: 'A company that collects business listing information and passes it along to directories, apps, and navigation services. If an aggregator is holding outdated details, it can push them back out to listings you\'ve already corrected, which is a common cause of profile drift.' },
  { id: 'data-layer', term: 'Data Layer', def: 'The underlying collection of structured business information (profiles, schema, citations, and signals) that platforms use to understand and recommend your business. It\'s the foundation beneath any search or AI visibility strategy.' },
  { id: 'entity', term: 'Entity', def: 'How a search engine or AI system understands a business as a distinct, real-world thing, not just a keyword match.' },
  { id: 'geo', term: 'GEO (Generative Engine Optimization)', def: "A term for optimizing content so AI tools like ChatGPT and Google's AI Overviews cite or recommend a business. Google has said no separate strategy is needed here: AI-generated answers pull from the same underlying search index as regular results, so solid local SEO already covers it." },
  { id: 'knowledge-graph', term: 'Knowledge Graph', def: 'A database Google and other platforms use to store verified facts about businesses, people, and places. Getting your business into it improves recommendation accuracy.' },
  { id: 'localbusiness-schema', term: 'LocalBusiness Schema', def: 'A specific type of structured data markup that tells search engines exactly what kind of business you are, where you\'re located, and how to reach you.' },
  { id: 'profile-drift', term: 'Profile Drift', def: 'The gradual degradation of your business information across platforms as details go out of date, data aggregators push stale records, or new platforms go unclaimed.' },
  { id: 'review-gating', term: 'Review Gating', def: "Steering only your happiest customers toward leaving a public review, for example by asking for feedback privately first and only directing satisfied customers on to the review platform. Google's policy explicitly prohibits this, alongside incentivized reviews and other selective solicitation." },
  { id: 'review-recency', term: 'Review Recency', def: "How new your latest reviews are. Google's local ranking tips don't name recency as a factor, but many local search practitioners consider it important, and customers can see how old your reviews are." },
  { id: 'review-velocity', term: 'Review Velocity', def: "How quickly new reviews arrive over a set period, such as per month. It differs from review recency, which is how new your latest reviews are. Google's local ranking tips don't name velocity as a factor, and its Maps policy prohibits unusual review volumes or patterns meant to manipulate a rating." },
  { id: 'service-area-business', term: 'Service Area Business (SAB)', def: 'A business that delivers its services and products directly to customers at their locations, rather than having a physical storefront, such as a plumber, mobile dog groomer, or electrician. Google lets these businesses hide their street address and list a service area instead.' },
  { id: 'trust-signal', term: 'Trust Signal', def: 'Any verified data point that tells a platform your business is real and reliable: a claimed profile, a consistent NAP, a review response, or a schema tag.' },
];

function AccordionItem({ id, q, a, bullets, note, isOpen, onToggle }) {
  return (
    <div
      id={id}
      style={{
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        scrollMarginTop: '88px',
      }}
    >
      <button
        onClick={onToggle}
        style={{
          width: '100%',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: '24px 0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '24px',
          textAlign: 'left',
        }}
      >
        <span style={{
          fontFamily: "'Barlow Condensed', sans-serif",
          fontWeight: 700,
          fontSize: '1.15rem',
          textTransform: 'uppercase',
          color: 'var(--white)',
          letterSpacing: '0.02em',
          lineHeight: 1.2,
        }}>
          {q}
        </span>
        <span style={{
          fontFamily: "'DM Mono', monospace",
          fontSize: '1.1rem',
          color: 'var(--green-hi)',
          flexShrink: 0,
          transition: 'transform 0.25s ease',
          transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
          display: 'inline-block',
        }}>
          +
        </span>
      </button>
      <div style={{
        maxHeight: isOpen ? '900px' : '0',
        overflow: 'hidden',
        transition: 'max-height 0.3s ease',
      }}>
        <p style={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: '0.95rem',
          color: 'var(--slate)',
          lineHeight: 1.75,
          paddingBottom: '24px',
          maxWidth: '720px',
        }}>
          {a}
          {bullets && bullets.map((b) => <span key={b} style={{ display: 'list-item', marginLeft: '20px', listStyle: 'disc' }}>{b}</span>)}
          {note && <span style={{ display: 'block', marginTop: '12px', fontSize: '0.85em', opacity: 0.8 }}>{note}</span>}
        </p>
      </div>
    </div>
  );
}

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (i) => setOpenIndex(openIndex === i ? null : i);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const id = hash.slice(1);
    const el = document.getElementById(id);
    if (el) {
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  }, []);

  return (
    <>
      <SEO
        title="FAQ: Local SEO, AI Search + Listings"
        description="Answers on local SEO and boosting your visibility across Google Business Profile, Apple Maps, Bing, Yelp, directories, reviews, and AI search."
        canonical="/faq"
        breadcrumbs={[{ name: 'FAQ', path: '/faq' }]}
      />
      <script type="application/ld+json" {...jsonLdProps({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqs.map((item) => ({
          "@type": "Question",
          "name": item.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": item.bullets ? `${item.a} ${item.bullets.join('. ')}.${item.note ? ` ${item.note}` : ''}` : item.a,
          },
        })),
      })} />
      <Nav />
      <main style={{ paddingTop: '68px' }}>

        {/* Hero */}
        <section style={{ background: 'var(--navy)', padding: '80px 0 72px' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <div style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: '0.7rem',
              color: 'var(--green-hi)',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              marginBottom: '20px',
            }}>
              Common Questions
            </div>
            <h1 style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontWeight: 800,
              fontSize: '3.4rem',
              textTransform: 'uppercase',
              color: 'var(--white)',
              lineHeight: 1.0,
              letterSpacing: '-0.01em',
              marginBottom: '20px',
            }}>
              What Is Local SEO,<br />
              <span style={{ color: 'var(--green-hi)' }}>And Why Does It Matter?</span>
            </h1>
            <p style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '1rem',
              color: 'var(--slate)',
              lineHeight: 1.75,
              maxWidth: '620px',
            }}>
              Answers to the questions we hear most from local business owners, in plain language, no jargon.
            </p>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section style={{ background: 'var(--navy)', padding: '0 0 80px' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              {faqs.map((item, i) => (
                <AccordionItem
                  key={item.q}
                  id={item.id}
                  q={item.q}
                  a={item.a}
                  bullets={item.bullets}
                  note={item.note}
                  isOpen={openIndex === i}
                  onToggle={() => toggle(i)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Glossary */}
        <section style={{ background: 'var(--ash)', padding: '80px 0' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <div style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: '0.7rem',
              color: 'var(--green)',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              marginBottom: '16px',
            }}>
              Glossary
            </div>
            <h2 style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontWeight: 800,
              fontSize: '2rem',
              textTransform: 'uppercase',
              color: 'var(--navy)',
              lineHeight: 1.05,
              letterSpacing: '-0.01em',
              marginBottom: '40px',
            }}>
              Terms You'll See Us Use
            </h2>
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              rowGap: '6px',
              columnGap: '10px',
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '0.8rem',
              color: 'var(--slate)',
              marginBottom: '32px',
            }}>
              {glossary.map((item, i) => (
                <React.Fragment key={item.id}>
                  <a href={`#${item.id}`} style={{ color: 'var(--slate)', textDecoration: 'none' }}>
                    {item.term}
                  </a>
                  {i < glossary.length - 1 && <span aria-hidden="true">·</span>}
                </React.Fragment>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
              {glossary.map((item, i) => (
                <div
                  key={item.term}
                  id={item.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '180px 1fr',
                    gap: '24px',
                    padding: '20px 0',
                    borderBottom: i < glossary.length - 1 ? '1px solid var(--rule)' : 'none',
                    alignItems: 'baseline',
                    scrollMarginTop: '88px',
                  }}
                >
                  <span style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontWeight: 700,
                    fontSize: '1rem',
                    textTransform: 'uppercase',
                    color: 'var(--navy)',
                    letterSpacing: '0.04em',
                  }}>
                    {item.term}
                  </span>
                  <span style={{
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: '0.9rem',
                    color: 'var(--mid)',
                    lineHeight: 1.65,
                  }}>
                    {item.def}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section style={{ background: 'var(--navy)', padding: '72px 0' }}>
          <div className="container" style={{ maxWidth: '800px', textAlign: 'center' }}>
            <p style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '1rem',
              color: 'var(--slate)',
              lineHeight: 1.75,
              marginBottom: '28px',
            }}>
              Still have questions? We're happy to walk you through how it works.
            </p>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/contact" className="btn-primary" style={{ textDecoration: 'none' }}>
                Contact Us
              </Link>
              <Link to="/audit" className="btn-ghost" style={{ textDecoration: 'none' }}>
                Get My Free Local SEO Audit
              </Link>
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
