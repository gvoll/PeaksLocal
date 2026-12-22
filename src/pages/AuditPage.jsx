import React from 'react';
import Nav from '../components/Nav.jsx';
import AuditForm from '../components/AuditForm.jsx';
import Footer from '../components/Footer.jsx';
import SEO from '../components/SEO.jsx';

export default function AuditPage() {
  return (
    <>
      <SEO
        title="Free Local SEO Audit"
        description="Get a free local SEO audit and Local SEO Score for your business. See how you show up on Google, Apple Maps, Bing and AI search, and where to focus first."
        canonical="/audit"
        breadcrumbs={[{ name: 'Free Audit', path: '/audit' }]}
      />
      <Nav />
      <main style={{ paddingTop: '68px' }}>
        <AuditForm headingLevel="h1" />
      </main>
      <Footer />
    </>
  );
}
