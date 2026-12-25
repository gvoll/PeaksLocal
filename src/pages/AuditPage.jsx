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
        description="Free local SEO audit for Denver and U.S. businesses. Check your Google Business Profile, Apple Maps, Bing and AI search, and see where to focus first."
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
