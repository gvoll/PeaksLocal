// Turns raw scan points into the result shown on the page and in the email.

// A scan is bad when more than 5 points errored, or when more than half came back with
// no results at all. The second case is a silent change on the data side (Google or
// DataForSEO returning nothing without an error), which would otherwise show visitors a
// map that says "not found" almost everywhere. Returns '' when the scan is fine.
export function scanProblem(stats) {
  if (stats.failed > 5) return `${stats.failed} of 25 points failed`;
  if ((stats.empty || 0) > 12) return `${stats.empty} of 25 points returned no results at all (possible change in Google or DataForSEO data)`;
  return '';
}

export function buildReport({ id, business, keyword, points }) {
  const ranks = points.map((p) => (p && p.rank) || null);
  const found = ranks.filter(Boolean);
  const avg = found.length ? Math.round((found.reduce((a, b) => a + b, 0) / found.length) * 10) / 10 : null;
  const top3 = found.filter((r) => r <= 3).length;
  const failed = points.filter((p) => !p || p.error).length;
  const empty = points.filter((p) => p && !p.error && p.empty).length;

  // Competitors: businesses that most often hold a top 3 spot, excluding this business.
  const tally = new Map();
  for (const p of points) {
    for (const t of (p && p.top) || []) {
      if (!t.cid || t.cid === business.cid) continue;
      const cur = tally.get(t.cid) || { title: t.title, rating: t.rating, reviews: t.reviews, top3: 0 };
      cur.top3 += 1;
      tally.set(t.cid, cur);
    }
  }
  const competitors = [...tally.values()].sort((a, b) => b.top3 - a.top3).slice(0, 3);

  return {
    id,
    createdAt: new Date().toISOString(),
    keyword,
    gridSize: 5,
    spacingKm: 2,
    business: {
      title: business.title, address: business.address, category: business.category,
      rating: business.rating, reviews: business.reviews, claimed: business.claimed, photos: business.photos,
      lat: business.lat, lng: business.lng,
    },
    ranks,
    stats: { found: found.length, total: ranks.length, avg, top3, failed, empty },
    competitors,
    takeaways: takeaways({ business, found: found.length, total: ranks.length, top3, competitors, innerHeavy: top3 >= 3 && innerHeavy(ranks) }),
  };
}

// True when top 3 spots are concentrated in the inner 3x3 of the 5x5 grid.
function innerHeavy(ranks) {
  let inner = 0;
  let outer = 0;
  ranks.forEach((r, i) => {
    if (!r || r > 3) return;
    const row = Math.floor(i / 5);
    const col = i % 5;
    if (row >= 1 && row <= 3 && col >= 1 && col <= 3) inner += 1;
    else outer += 1;
  });
  // The inner 3x3 is 9 of 25 points, so "concentrated" means clearly more than its share.
  return inner > 0 && inner / (inner + outer) > 0.6;
}

function takeaways({ business, found, total, top3, competitors, innerHeavy }) {
  const out = [];
  if (found === 0) {
    out.push(`You did not appear in the top 20 at any of the ${total} locations we checked. Customers nearby who search this term are not seeing you.`);
  } else if (top3 >= Math.ceil(total * 0.6)) {
    out.push(`You rank in the top 3 at ${top3} of ${total} locations. That is strong local visibility for this search.`);
  } else if (top3 === 0) {
    out.push(`You show up in ${found} of ${total} locations, but never in the top 3, where most customers click.`);
  } else {
    if (innerHeavy) out.push('Most of your top 3 locations are close to your business, and visibility drops off farther out.');
  }

  const rated = competitors.filter((c) => c.reviews);
  if (rated.length) {
    const avgReviews = Math.round(rated.reduce((a, c) => a + c.reviews, 0) / rated.length);
    if ((business.reviews || 0) < avgReviews * 0.6) {
      out.push(`The businesses that rank above you average ${avgReviews} Google reviews. You have ${business.reviews || 0}. Reviews are one of the strongest local ranking signals.`);
    } else if ((business.reviews || 0) >= avgReviews) {
      out.push(`Your review count (${business.reviews}) matches or beats the top competitors (${avgReviews} on average), so the gap is likely elsewhere: categories, website signals or listing consistency.`);
    }
  }

  if (business.claimed === false) {
    out.push('Your Google Business Profile appears to be unclaimed. Claiming it is usually the first and fastest fix.');
  }
  return out.slice(0, 3);
}
