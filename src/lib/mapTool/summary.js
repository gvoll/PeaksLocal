// The top 3 sentence and four-band scale, shared by the results page and the email.
// Band names and colors follow the audit report card. The cutoffs are PeaksLocal's own.
export const TOP3_BANDS = [
  { label: 'Critical Gap', min: 0, max: 4, color: '#d13b3b' },
  { label: 'Needs Attention', min: 5, max: 9, color: '#e8742a' },
  { label: 'Optimization Gap', min: 10, max: 14, color: '#2f6fd0' },
  { label: 'Passed', min: 15, max: 25, color: '#2e9d57' },
];

// Takeaway lines that repeat the top 3 sentence (older saved reports include them).
const REPEATS_HEADLINE = /^(You hold a top 3|You are in the top 3|You show up in)/;

export const GOOGLE_ONLY_NOTE = 'This map checks Google only. Apple Maps and Bing rank businesses their own way, and our Full FREE Local SEO Audit reviews your listings there.';

export function topThreeSummary(report) {
  const { top3, total } = report.stats;
  const count = top3 === 0 ? 'none' : String(top3);
  const takeaways = (report.takeaways || []).filter((t) => !REPEATS_HEADLINE.test(t));
  return {
    sentence: `Out of the ${total} nearby locations we checked, you appear in Google Maps' top 3 at ${count} of them.`,
    coverage: 'They cover an area about 5 miles across, centered on your business.',
    band: TOP3_BANDS.find((b) => top3 >= b.min && top3 <= b.max) || TOP3_BANDS[0],
    // Where the "You" marker sits along the 0 to 25 scale, as a percentage.
    markerPct: Math.round(((Math.min(top3, total) + 0.5) / (total + 1)) * 100),
    takeaways,
  };
}
