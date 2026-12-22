// Seasonal banner pointing to the holiday hours checklist. Styled to match the
// holiday social post. It turns itself off after December 31, 2026; once that
// has passed, this file, its CSS, public/holiday/ and the one line in App.jsx
// can be deleted.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { trackEvent } from '../lib/analytics.js';
import './HolidayBanner.css';

const ARTICLE_PATH = '/blog/holiday-hours-checklist-google-apple-bing-website';
// Not shown on the checklist itself, or over the audit, contact or map tool forms,
// or a visitor's map report.
const HIDDEN_PATHS = [ARTICLE_PATH, '/audit', '/contact', '/local-seo-visibility-map', '/map', '/free-tools'];
// Midnight at the start of January 1, 2027, in the visitor's own time zone.
const ENDS_AT = new Date(2027, 0, 1).getTime();
const STORAGE_KEY = 'pl-holiday-banner-hidden-until';
const HIDE_FOR_MS = 7 * 24 * 60 * 60 * 1000;
// Appears after whichever comes first.
const DELAY_MS = 3000;
const SCROLL_PX = 500;

function isSnoozed() {
  try {
    return Number(localStorage.getItem(STORAGE_KEY)) > Date.now();
  } catch {
    return false;
  }
}

function snooze() {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now() + HIDE_FOR_MS));
  } catch {
    // Storage can be unavailable (private mode); the banner then stays closed
    // only until the page is reloaded.
  }
}

const PLATFORMS = [
  { name: 'Google', icon: '/holiday/pin-google.png' },
  { name: 'Apple Maps', icon: '/holiday/pin-apple.png' },
  { name: 'Bing', icon: '/holiday/pin-bing.png' },
];

export default function HolidayBanner() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/';
  const blocked = HIDDEN_PATHS.includes(path) || path.startsWith('/map/r/');
  // Both start false so the prerendered HTML never contains the banner.
  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(false);
  const viewTracked = useRef(false);

  const dismiss = useCallback(() => {
    snooze();
    setClosed(true);
  }, []);

  // Someone who has opened the checklist doesn't need to be asked again.
  useEffect(() => {
    if (path === ARTICLE_PATH) dismiss();
  }, [path, dismiss]);

  useEffect(() => {
    if (ready || closed || blocked || Date.now() >= ENDS_AT || isSnoozed()) return undefined;
    let timer;
    const stop = () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
    const show = () => {
      stop();
      if (!isSnoozed()) setReady(true);
    };
    function onScroll() {
      if (window.scrollY > SCROLL_PX) show();
    }
    timer = setTimeout(show, DELAY_MS);
    window.addEventListener('scroll', onScroll, { passive: true });
    return stop;
  }, [ready, closed, blocked]);

  const visible = ready && !closed && !blocked;

  useEffect(() => {
    if (!visible || viewTracked.current) return;
    viewTracked.current = true;
    trackEvent('holiday_banner_view', { source_page: path });
  }, [visible, path]);

  if (!visible) return null;

  const close = () => {
    trackEvent('holiday_banner_close', { source_page: path });
    dismiss();
  };

  const open = () => {
    trackEvent('holiday_banner_click', { source_page: path });
    dismiss();
  };

  return (
    <aside
      className="pl-hb"
      aria-label="Holiday hours checklist"
      onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
    >
      <Link to={ARTICLE_PATH} className="pl-hb-link" onClick={open}>
        <img className="pl-hb-logo" src="/holiday/logo.webp" width="479" height="120" alt="PeaksLocal" />
        <span className="pl-hb-body">
          <span className="pl-hb-text">
            <span className="pl-hb-title">Closing early?</span>
            <span className="pl-hb-sub">
              <span>Update your </span>
              <span>holiday hours...</span>
            </span>
            <span className="pl-hb-line">
              <span>And don&rsquo;t leave </span>
              <span>customers knocking!</span>
            </span>
          </span>
          <picture className="pl-hb-art">
            <source media="(max-width: 600px), (max-height: 640px)" srcSet="/holiday/art-compact.webp" />
            <img src="/holiday/art-wide.webp" width="1104" height="408" alt="" />
          </picture>
        </span>
        <span className="pl-hb-tiles" aria-hidden="true">
          {PLATFORMS.map((p) => (
            <span key={p.name} className="pl-hb-tile">
              <span className="pl-hb-box" />
              <img src={p.icon} width="14" height="14" alt="" />
              {p.name}
            </span>
          ))}
        </span>
        <span className="pl-hb-cta">FREE Holiday Checklist</span>
      </Link>
      <button type="button" className="pl-hb-close" onClick={close} aria-label="Close holiday banner">
        &times;
      </button>
    </aside>
  );
}
