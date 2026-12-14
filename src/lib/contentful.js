import { createClient } from 'contentful';

const space = import.meta.env.VITE_CONTENTFUL_SPACE_ID;
const accessToken = import.meta.env.VITE_CONTENTFUL_ACCESS_TOKEN;

// Built on first use rather than at module load. createClient() throws when
// the env vars are missing, and this module sits on App.jsx's static import
// chain (via Blog/BlogPost), so throwing here took down every route on the
// site — a blank page everywhere, not just the blog. Deferring it keeps the
// failure inside the data calls, where Blog/BlogPost already catch it and
// show their error state, and lets `npm run dev` run without credentials.
let client;

function getClient() {
  if (!client) {
    if (!space || !accessToken) {
      throw new Error(
        'Contentful credentials missing — set VITE_CONTENTFUL_SPACE_ID and VITE_CONTENTFUL_ACCESS_TOKEN.'
      );
    }
    client = createClient({ space, accessToken });
  }
  return client;
}

// Preview mode (draft/unpublished content) is fetched through /api/preview-post
// instead of directly from Contentful. The preview token can read unpublished
// entries, so it must never reach the client bundle — Vite bakes every
// VITE_-prefixed env var into client JS, so it's kept as a server-only env
// var used exclusively by that serverless function.
async function fetchPreviewPost({ id, slug }) {
  const params = id ? `id=${encodeURIComponent(id)}` : `slug=${encodeURIComponent(slug)}`;
  const response = await fetch(`/api/preview-post?${params}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Failed to fetch preview content.');
  return response.json();
}

const BLOG_CONTENT_TYPE = 'blogPost';

function normalizePost(item) {
  return {
    id: item.sys.id,
    title: item.fields?.title ?? '',
    slug: item.fields?.slug ?? '',
    excerpt: item.fields?.excerpt ?? '',
    category: item.fields?.category ?? '',
    publishedDate: item.fields?.publishedDate ?? null,
    updatedAt: item.sys?.updatedAt ?? null,
    body: item.fields?.body ?? null,
    externalLink: item.fields?.externalLink ?? '',
    commentary: item.fields?.commentary ?? '',
    coverImage: item.fields?.coverImage?.fields?.file
      ? {
          url: item.fields.coverImage.fields.file.url?.startsWith('//')
            ? `https:${item.fields.coverImage.fields.file.url}`
            : item.fields.coverImage.fields.file.url,
          title: item.fields.coverImage.fields.title ?? item.fields?.title ?? '',
          description: item.fields.coverImage.fields.description ?? '',
        }
      : null,
  };
}

// Contentful returns at most 100 entries unless asked for more, so read page by
// page until every post is in. Stopping at the first page dropped the oldest
// posts from the site once there were more than 100, which also broke the links
// to them and failed the build.
const POSTS_PER_REQUEST = 100;

export async function getAllPosts() {
  const items = [];
  let total = 0;

  do {
    const response = await getClient().getEntries({
      content_type: BLOG_CONTENT_TYPE,
      // sys.id breaks ties between same-day posts, so pages never overlap.
      order: ['-fields.publishedDate', 'sys.id'],
      limit: POSTS_PER_REQUEST,
      skip: items.length,
    });
    if (!response.items.length) break;
    items.push(...response.items);
    total = response.total;
  } while (items.length < total);

  return items.map(normalizePost);
}

export async function getPostBySlug(slug, { preview = false } = {}) {
  if (!slug) return null;

  if (preview) return fetchPreviewPost({ slug });

  const response = await getClient().getEntries({
    content_type: BLOG_CONTENT_TYPE,
    'fields.slug': slug,
    limit: 1,
  });

  if (!response.items.length) return null;
  return normalizePost(response.items[0]);
}

// Search-by-slug on the Preview API is backed by a search index that lags
// behind CMA writes by a few minutes. Fetching by entry ID goes straight to
// the entry and is always current, so preview links use this instead.
export async function getPostByEntryId(entryId, { preview = false } = {}) {
  if (!entryId) return null;

  if (preview) return fetchPreviewPost({ id: entryId });

  const item = await getClient().getEntry(entryId);
  return normalizePost(item);
}
