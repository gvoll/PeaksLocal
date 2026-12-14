import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.jsx';
import './index.css';
import { initAnalytics, initClarity } from './lib/analytics.js';
import { captureSource } from './lib/leadSource.js';

captureSource();

// Deferred off the critical path: gtag.js is ~165KB and was loading eagerly,
// competing with hydration and first paint for bandwidth and main-thread time
// on every visit. requestIdleCallback runs it once the browser is actually
// idle, with a timeout so it still fires within 2s even under sustained load;
// Safari lacks the API, so it falls back to a macrotask delay there.
const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
const clarityProjectId = import.meta.env.VITE_CLARITY_PROJECT_ID;
if ('requestIdleCallback' in window) {
  requestIdleCallback(() => initAnalytics(measurementId), { timeout: 2000 });
  requestIdleCallback(() => initClarity(clarityProjectId), { timeout: 2000 });
} else {
  setTimeout(() => initAnalytics(measurementId), 0);
  setTimeout(() => initClarity(clarityProjectId), 0);
}

const rootElement = document.getElementById('root');

const app = (
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
);

// In production real routes are prerendered to static HTML, so #root already
// holds the real markup (addresses without a file get the empty app-shell.html). createRoot() would throw that away and re-render the
// whole tree from scratch, which re-creates the LCP element and pushes LCP out
// to whenever the JS bundle finishes executing. hydrateRoot() adopts the
// existing DOM instead. `npm run dev` serves the unprerendered index.html with
// an empty #root, so there's nothing to hydrate there.
if (rootElement.hasChildNodes()) {
  ReactDOM.hydrateRoot(rootElement, app);
} else {
  ReactDOM.createRoot(rootElement).render(app);
}

