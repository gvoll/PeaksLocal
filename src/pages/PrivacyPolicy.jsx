import React, { useEffect } from 'react';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import SEO from '../components/SEO.jsx';

const sections = [
  {
    title: 'Information We Collect',
    content: [
      'When you submit the free local SEO audit form on our website, we collect the following information:',
      '• Your name, email address, and business name',
      '• Business website URL',
      '• City and state where your business is located',
      '• Optional details you choose to share, such as your business street address and phone number, whether customers visit you or you travel to them, how many locations you have, what your business does, the search term customers would use to find you, competitors you name, profiles or directories you have already set up, and anything you write in the visibility challenge field',
      'When you search for your business in our free Local SEO Visibility Map, we log the business name and city you searched and a one-way scrambled (hashed) version of your IP address. When you request a map, we also collect your name, email address, optional phone number, the business you select, the search term you choose, whether you opted in to receive local SEO tips and updates, and how you reached us (the site or campaign link you came from and the first page you opened). We save your map results so your results link keeps working. We also record the delivery status of your map email (for example delivered, bounced or marked as spam) so we can fix delivery problems. We never store your actual IP address for this tool, only the scrambled version, and we use it to prevent abuse and enforce daily limits.',
      'We may also collect standard website analytics data (such as pages visited, time on site, and referring URLs) through analytics tools. This data is collected in aggregate and is not personally identifiable. We use Google Analytics and Microsoft Clarity; Clarity records how visitors use our pages (for example clicks, scrolling and page views) through session recordings and heatmaps, and processes that data under Microsoft\'s privacy statement.',
    ],
  },
  {
    title: 'How We Use Your Information',
    content: [
      'We use the information you provide to:',
      '• Prepare and deliver your Local SEO Score and audit report, or your Local SEO Visibility Map',
      '• Communicate with you about your audit results and recommendations',
      '• Respond to inquiries or follow-up questions about our services',
      '• Understand how to improve our website and services',
      '• If you tick the box when requesting a map, send you occasional local SEO tips and updates (marketing emails). You can opt out at any time. The map email itself is sent because you requested a map, whether or not you tick the box, and it also links to our free audit.',
      'We do not use your information for automated decision-making or profiling. Your information is reviewed by a real person, Greg Voll, founder of PeaksLocal, who prepares your local SEO audit.',
    ],
  },
  {
    title: 'Information Sharing',
    content: [
      'PeaksLocal does not sell, rent, or trade your personal information to third parties.',
      'We may share limited information with trusted service providers who assist us in operating our website or conducting our business (such as email delivery services and the spreadsheet service we use to keep a log of audit requests). These providers are contractually obligated to keep your information confidential and may only use it to provide services to PeaksLocal.',
      'Our website is hosted by Vercel, and we keep lead and map records in a Google Sheets file in our Google Workspace account. To build a Visibility Map we send only the business name, city and search term (never your name, email address or phone number) to our local ranking data provider, DataForSEO. If you ask for your Apple Maps view, we record that request and may send the search term and map locations around your business (never your name, email address or phone number) to SerpApi, a search data provider, to check Apple Maps. We email your map through Resend. We use Cloudflare Turnstile to tell people from automated bots; Cloudflare may process technical signals from your browser for that purpose.',
      'We may disclose your information if required by law, court order, or governmental authority.',
    ],
  },
  {
    title: 'Data Security',
    content: [
      'We take reasonable precautions to protect your personal information from unauthorized access, disclosure, alteration, or destruction. Our website uses HTTPS encryption for all data transmission.',
      'However, no method of transmission over the internet or method of electronic storage is 100% secure. While we strive to use commercially acceptable means to protect your personal information, we cannot guarantee its absolute security.',
      'We retain your information only as long as necessary to provide our services and fulfill the purposes outlined in this policy, or as required by law.',
      'We keep map requests, results and search logs for up to 24 months, after which we delete or anonymize them. You can ask us to delete your records sooner at any time (see Your Rights).',
    ],
  },
  {
    title: 'Cookies',
    content: [
      'Our website may use cookies and similar tracking technologies to improve your browsing experience and analyze website traffic.',
      'Types of cookies we may use:',
      '• Strictly necessary cookies: Required for the website to function properly.',
      '• Analytics cookies: Help us understand how visitors interact with our website (e.g., Google Analytics and Microsoft Clarity).',
      'You can control cookies through your browser settings. Note that disabling certain cookies may affect the functionality of our website.',
    ],
  },
  {
    title: 'Your Rights',
    content: [
      'Depending on your location, you may have the following rights regarding your personal information:',
      '• Access: Request a copy of the personal information we hold about you.',
      '• Correction: Request that we correct inaccurate or incomplete information.',
      '• Deletion: Request that we delete your personal information, subject to certain exceptions.',
      '• Opt-out: Opt out of receiving marketing communications from us at any time by replying "unsubscribe" to any email.',
      'To exercise any of these rights, please contact us at the information below. We will respond to your request within 30 days.',
    ],
  },
  {
      title: 'Contact',
      content: [],
  },
];

export default function PrivacyPolicy() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <SEO
        title="Privacy Policy & Data Practices"
        description="PeaksLocal privacy policy: how we collect, use, and protect your information."
        canonical="/privacy"
        breadcrumbs={[{ name: 'Privacy Policy', path: '/privacy' }]}
      />
      <Nav />
      <main style={{ background: 'var(--ash)', minHeight: '100vh', paddingTop: '68px' }}>
        {/* Header */}
        <div style={{
          background: 'var(--navy)',
          padding: '80px 0 60px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          <div className="container-narrow">
            <div style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: '0.65rem',
              color: 'var(--green-hi)',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              marginBottom: '16px',
            }}>
              Legal
            </div>
            <h1 style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontWeight: 800,
              fontSize: '3rem',
              textTransform: 'uppercase',
              color: 'var(--white)',
              lineHeight: 1.05,
              marginBottom: '12px',
              letterSpacing: '-0.01em',
            }}>
              Privacy Policy
            </h1>
            <p style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '0.85rem',
              color: 'var(--slate)',
            }}>
              Last updated: December 12, 2026
            </p>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '60px 0 80px' }}>
          <div className="container-narrow">
            {/* Intro */}
            <div style={{
              background: 'var(--white)',
              border: '1px solid var(--rule)',
              borderRadius: '12px',
              padding: '28px 32px',
              marginBottom: '32px',
              boxShadow: 'var(--shadow-card)',
            }}>
              <p style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '0.95rem',
                color: 'var(--mid)',
                lineHeight: 1.75,
              }}>
                PeaksLocal ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your personal information when you visit our website or request our services. By using our website, you agree to the collection and use of information in accordance with this policy.
              </p>
            </div>

            {/* Sections */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {sections.map((section) => (
                <div
                  key={section.title}
                  style={{
                    background: 'var(--white)',
                    border: '1px solid var(--rule)',
                    borderRadius: '12px',
                    padding: '28px 32px',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <h2 style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    fontWeight: 700,
                    fontSize: '1.25rem',
                    textTransform: 'uppercase',
                    color: 'var(--navy)',
                    letterSpacing: '0.04em',
                    marginBottom: '16px',
                    paddingBottom: '12px',
                    borderBottom: '2px solid var(--green-pale)',
                  }}>
                    {section.title}
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {section.title === 'Contact' ? (
                      <>
                        <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.9rem', color: 'var(--mid)', lineHeight: 1.75 }}>
                          PeaksLocal is a trade name of Peaks Mobile, LLC, Denver, Colorado. You can email us at{' '}
                          <a href="mailto:contact@peakslocal.com" style={{ color: 'var(--green)', textDecoration: 'none', fontWeight: 600 }}>contact@peakslocal.com</a>.
                        </p>
                        <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.9rem', color: 'var(--mid)', lineHeight: 1.75 }}>
                          If you have questions, concerns, or requests regarding this Privacy Policy or the way we handle your personal information, please{' '}
                          <a href="/contact" style={{ color: 'var(--green)', textDecoration: 'none', fontWeight: 600 }}>
                            contact us via our contact page
                          </a>.
                        </p>
                        <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '0.9rem', color: 'var(--mid)', lineHeight: 1.75 }}>
                          We are committed to working with you to resolve any concerns about your privacy.
                        </p>
                      </>
                    ) : (
                      section.content.map((para, i) => (
                        <p
                          key={i}
                          style={{
                            fontFamily: "'DM Sans', sans-serif",
                            fontSize: '0.9rem',
                            color: 'var(--mid)',
                            lineHeight: 1.75,
                          }}
                        >
                          {para}
                        </p>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Back link */}
            <div style={{ marginTop: '40px', textAlign: 'center' }}>
              <a
                href="/"
                style={{
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: '0.88rem',
                  color: 'var(--green)',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                ← Back to PeaksLocal Home
              </a>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}






