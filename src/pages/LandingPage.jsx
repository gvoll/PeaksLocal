import React, { useEffect } from 'react';
import Nav from '../components/Nav.jsx';
import Hero from '../components/Hero.jsx';
import PlatformStrip from '../components/PlatformStrip.jsx';
import AudienceNav from '../components/AudienceNav.jsx';
import Problem from '../components/Problem.jsx';
import Pipeline from '../components/Pipeline.jsx';
import System from '../components/System.jsx';
import Services from '../components/Services.jsx';
import WhoWeHelp, { PartnerSection } from '../components/WhoWeHelp.jsx';
import SampleReportSection from '../components/SampleReportSection.jsx';
import MapToolCallout from '../components/MapToolCallout.jsx';
import Footer from '../components/Footer.jsx';
import SEO from '../components/SEO.jsx';

export default function LandingPage() {
  useEffect(() => {
    if (window.location.hash) {
      const id = window.location.hash.slice(1);
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }, 150);
    }
  }, []);

  return (
    <>
      <SEO
        canonical="/"
        title="Denver Local SEO + AI Search"
        description="PeaksLocal boosts your local SEO across Google, Apple Maps, Bing + AI search so Denver customers find you first. Get your free local SEO audit today."
      />
      <Nav />
      <main>
        <Hero />
        <PlatformStrip />
        <AudienceNav />
        <Problem />
        <section style={{ background: 'var(--ash)', padding: '48px 0' }}>
          <div className="container" style={{ maxWidth: '800px' }}>
            <MapToolCallout heading="See your visibility heatmap on Google and Apple Maps" placement="home" />
          </div>
        </section>
        <Pipeline variant="teaser" />
        <System variant="teaser" />
        <Services variant="teaser" />
        <WhoWeHelp />
        <PartnerSection />
        <SampleReportSection />
      </main>
      <Footer />
    </>
  );
}
