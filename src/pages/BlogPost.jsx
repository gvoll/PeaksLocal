import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { BLOCKS, INLINES, MARKS } from '@contentful/rich-text-types';
import Nav from '../components/Nav.jsx';
import Footer from '../components/Footer.jsx';
import { getPostBySlug, getPostByEntryId } from '../lib/contentful.js';
import { getPreload } from '../lib/preload.js';
import SEO from '../components/SEO.jsx';
import MapToolCallout from '../components/MapToolCallout.jsx';
import { jsonLdProps } from '../lib/jsonLd.js';
import { DEFAULT_CATEGORY, getCategory } from '../lib/categories.js';

function formatDate(dateString) {
  if (!dateString) return '';
  // Fixed locale — see the matching note in Blog.jsx: an ambient locale
  // differs between the Node prerender and the visitor's browser.
  //
  // Fixed timeZone: 'UTC' too. Contentful's publishedDate is a calendar date,
  // not a moment in time, but a bare date string parses as midnight UTC.
  // Formatting that in the visitor's local timezone (Denver is UTC-6/-7)
  // rolls it back to the previous day. Reading it back out in UTC returns
  // the same calendar date that was entered.
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

// Posts with "Maps" or "map pack" in the title get the free map card, so new
// Maps posts pick it up without editing anything in Contentful.
const MAPS_POST = /\bmaps?\b|\bmap pack\b/i;

function textFromNode(node) {
  if (!node) return '';
  if (node.nodeType === 'text') return node.value || '';
  if (node.content) return node.content.map(textFromNode).join('');
  return '';
}

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

// Pillar posts (long, multi-section explainers) get a jump nav; short
// reactive posts don't need one. Heading-4 count is a cheap, reliable proxy
// for "long enough to need in-page navigation" without a separate word-count
// pass over the rendered output.
const JUMP_NAV_MIN_HEADINGS = 4;

function extractHeadings(bodyDocument) {
  if (!bodyDocument?.content) return [];
  return bodyDocument.content
    .filter((node) => node.nodeType === BLOCKS.HEADING_4)
    .map((node) => {
      const text = textFromNode(node);
      return { text, slug: slugifyHeading(text) };
    })
    .filter((h) => h.text);
}

// Some Contentful entries link internally via the bare apex domain, which
// 308-redirects to the canonical www host (see vercel.json) — rewrite those
// so blog links don't send crawlers or visitors through a redirect hop.
function resolveHref(uri) {
  try {
    const url = new URL(uri);
    if (url.hostname === 'peakslocal.com') {
      url.hostname = 'www.peakslocal.com';
      return url.toString();
    }
  } catch {
    // relative or malformed URI — leave untouched
  }
  return uri;
}

// Older posts carry previous names in their footer text. Showing the current
// wording here fixes every post without re-publishing them, which would reset
// each post's sitemap lastmod date. Footer CTA: "FREE Local SEO Audit";
// footer blurb: "a specialized local SEO company" (12-2026).
const RENAMED_TERMS = [
  ['Digital Identity Report Card', 'Local SEO Audit'],
  ['Digital Visibility Report Card', 'Local SEO Audit'],
  [' is a specialized online identity firm ', ' is a specialized local SEO company '],
  [' is a specialized local SEO firm ', ' is a specialized local SEO company '],
];

function currentWording(text) {
  return RENAMED_TERMS.reduce((out, [oldName, newName]) => out.split(oldName).join(newName), text);
}

// Older posts store an earlier closing box. It is swapped on display, like the
// renamed terms above, so no post has to be re-published.
const OLD_CTA_OPENING = 'Curious about your current online visibility status?';

function BlogCta() {
  const link = (path, text) => (
    <a href={`https://www.peakslocal.com${path}`} target="_blank" rel="noreferrer" className="blog-post-link">
      <strong>{text}</strong>
    </a>
  );
  return (
    <blockquote className="blog-post-quote">
      <p className="blog-post-paragraph">
        <em>
          <strong>How does your business rank on Google and Apple Maps?</strong>
          <br />
          Use PeaksLocal&rsquo;s {link('/free-tools', 'FREE Local SEO Tools')}: get a quick check of your rankings from 25 nearby
          locations in about a minute, or a full local SEO audit showing your strengths, gaps and where to focus first.
        </em>
      </p>
    </blockquote>
  );
}

const richTextOptions = {
  renderText: currentWording,
  renderNode: {
    [BLOCKS.PARAGRAPH]: (node, children) => <p className="blog-post-paragraph">{children}</p>,
    // Contentful's "Heading 2"/"Heading 3" styles are never actually picked by
    // content authors (every published post uses "Heading 4"/"Heading 5" for
    // subsection sizing), which left every post's real DOM skipping straight
    // from the page's <h1> title to <h4>. Rendering HEADING_4/HEADING_5 as
    // <h2>/<h3> fixes that heading-level skip for screen readers while keeping
    // each post's existing visual style (same classNames) and requiring no
    // changes to already-published Contentful content.
    [BLOCKS.HEADING_2]: (node, children) => <h2 className="blog-post-h2">{children}</h2>,
    [BLOCKS.HEADING_3]: (node, children) => <h3 className="blog-post-h3">{children}</h3>,
    [BLOCKS.HEADING_4]: (node, children) => (
      <h2 className="blog-post-h4" id={slugifyHeading(textFromNode(node))}>{children}</h2>
    ),
    [BLOCKS.HEADING_5]: (node, children) => <h3 className="blog-post-h5">{children}</h3>,
    [BLOCKS.UL_LIST]: (node, children) => <ul className="blog-post-list">{children}</ul>,
    [BLOCKS.OL_LIST]: (node, children) => <ol className="blog-post-list">{children}</ol>,
    [BLOCKS.LIST_ITEM]: (node, children) => <li className="blog-post-list-item">{children}</li>,
    [BLOCKS.QUOTE]: (node, children) =>
      textFromNode(node).trim().startsWith(OLD_CTA_OPENING)
        ? <BlogCta />
        : <blockquote className="blog-post-quote">{children}</blockquote>,
    [BLOCKS.HR]: () => <hr className="blog-post-hr" />,
    [INLINES.HYPERLINK]: (node, children) => (
      <a href={resolveHref(node.data.uri)} target="_blank" rel="noreferrer" className="blog-post-link">
        {children}
      </a>
    ),
  },
};

export default function BlogPost() {
  const { slug, id } = useParams();
  const [searchParams] = useSearchParams();
  const preview = id ? true : searchParams.get('preview') === 'true';
  const preloaded = !id && !preview ? getPreload(`post:${slug}`) : undefined;
  const [post, setPost] = React.useState(preloaded || null);
  const [loading, setLoading] = React.useState(!preloaded);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (preloaded) return;
    let isMounted = true;

    async function fetchPost() {
      try {
        const foundPost = id
          ? await getPostByEntryId(id, { preview })
          : await getPostBySlug(slug, { preview });
        if (!isMounted) return;

        if (!foundPost) {
          setError('Post not found.');
        } else {
          setPost(foundPost);
        }
      } catch (err) {
        if (isMounted) {
          setError('Unable to load this post right now. Please try again shortly.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchPost();
    return () => {
      isMounted = false;
    };
  }, [slug, id, preview]);

  return (
    <>
      {post && (
        <>
          <SEO
            title={post.title}
            description={post.excerpt || undefined}
            canonical={`/blog/${post.slug}`}
            image={post.coverImage?.url || undefined}
            noindex={preview}
            breadcrumbs={[{ name: 'Blog', path: '/blog' }, { name: post.title, path: `/blog/${post.slug}` }]}
          />
          <script type="application/ld+json" {...jsonLdProps({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            "headline": post.title,
            "description": post.excerpt || undefined,
            "url": `https://www.peakslocal.com/blog/${post.slug}`,
            "datePublished": post.publishedDate || undefined,
            "dateModified": post.updatedAt || undefined,
            "image": post.coverImage?.url || "https://www.peakslocal.com/og-image.jpg",
            "author": { "@type": "Organization", "@id": "https://www.peakslocal.com", "name": "PeaksLocal" },
            "publisher": {
              "@type": "Organization",
              "name": "PeaksLocal",
              "logo": { "@type": "ImageObject", "url": "https://www.peakslocal.com/logo-mark-512.png" }
            },
            "mainEntityOfPage": { "@type": "WebPage", "@id": `https://www.peakslocal.com/blog/${post.slug}` }
          })} />
        </>
      )}
      <Nav />
      <main style={{ paddingTop: '68px' }}>
        <article className="blog-post-page">
          <div className="container-narrow">
            <Link to="/blog" className="blog-back-link">
              Back to Blog
            </Link>

            {loading && <p className="blog-state-message">Loading post...</p>}
            {!loading && error && <p className="blog-state-message blog-state-error">{error}</p>}

            {!loading && !error && post && (
              <>
                <header className="blog-post-header">
                  {getCategory(post.category).slug !== DEFAULT_CATEGORY.slug && (
                    <span className={`category-tag category-tag--${getCategory(post.category).slug}`}>
                      {getCategory(post.category).name}
                    </span>
                  )}
                  {post.publishedDate && (
                    <p className="blog-card-date">{formatDate(post.publishedDate)}</p>
                  )}
                  <h1 className="blog-post-title">{post.title}</h1>
                  <p className="blog-post-byline">
                    By <Link to="/about">PeaksLocal</Link>
                  </p>
                  {post.excerpt && <p className="blog-post-excerpt">{post.excerpt}</p>}
                </header>

                {post.coverImage?.url && (
                  <img
                    src={post.coverImage.url}
                    alt={post.coverImage.description || post.coverImage.title || post.title}
                    className="blog-post-cover"
                  />
                )}

                {(() => {
                  const headings = extractHeadings(post.body);
                  if (headings.length < JUMP_NAV_MIN_HEADINGS) return null;
                  return (
                    <nav className="blog-post-jump-nav" aria-label="Jump to section">
                      <span className="blog-post-jump-nav-label">Jump to:</span>
                      {headings.map((h) => (
                        <a key={h.slug} href={`#${h.slug}`} className="blog-post-jump-nav-link">
                          {h.text}
                        </a>
                      ))}
                    </nav>
                  );
                })()}

                <section className="blog-post-body">
                  {post.body ? (
                    documentToReactComponents(post.body, richTextOptions)
                  ) : (
                    <p className="blog-post-paragraph">No post content available.</p>
                  )}
                </section>

                {MAPS_POST.test(post.title) && (
                  <div style={{ margin: '40px 0' }}>
                    <MapToolCallout heading="See your visibility heatmap on Google and Apple Maps" placement="blog_maps" />
                  </div>
                )}

                {post.externalLink && (
                  <div className="blog-post-external-wrap">
                    <a
                      href={post.externalLink}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary"
                    >
                      External Link
                    </a>
                  </div>
                )}

                {post.commentary && (
                  <blockquote className="blog-post-commentary">{post.commentary}</blockquote>
                )}
              </>
            )}
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
