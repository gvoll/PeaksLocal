// Dot colors for the Visibility Map, shared by the page and the email.
// Matches the report legend: green 1-3, teal/blue 4-10, amber/orange/red 11+, gray = not found.
export const TONE_COLORS = {
  g1: '#2e9d57', g2: '#7cc576', t1: '#2a9d9d', t2: '#4f8fd6',
  a1: '#e6a817', a2: '#e8742a', a3: '#d13b3b', gy: '#aab1bc',
};
export const TONE_TEXT = { g2: '#0d2a14', a1: '#3a2800' };

export function toneForRank(rank) {
  if (!rank) return 'gy';
  if (rank <= 2) return 'g1';
  if (rank === 3) return 'g2';
  if (rank <= 6) return 't1';
  if (rank <= 10) return 't2';
  if (rank <= 12) return 'a1';
  if (rank <= 15) return 'a2';
  return 'a3';
}

export function labelForRank(rank) {
  if (!rank) return '-';
  return rank > 20 ? '20+' : String(rank);
}
