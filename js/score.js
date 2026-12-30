// The gut score, 0 to 100. The points are design choices from the app plan, not a medical scale.
import { addDays } from './dates.js';
const FORM = { 1: 12, 2: 28, 3: 50, 4: 50, 5: 42, 6: 20, 7: 5 };
const CEILING = { 1: 40, 6: 50, 7: 25 };
const LEVEL = [0, 5, 12];
export const BAD = 60;

export const comfort = (s) => Math.max(0, 30 - LEVEL[s.strain || 0] - LEVEL[s.rush || 0] - (s.unfinished ? 8 : 0) - (s.pain ? 10 : 0));

/** Full points from three a day to three a week. The first week is never held against you. */
export function rhythm(stools, day) {
  if (stools.filter((s) => s.day === day).length > 3) return 10;
  const first = stools.reduce((a, s) => (s.day < a ? s.day : a), day);
  const from = addDays(day, -6);
  if (first > from) return 20;
  return stools.filter((s) => s.day >= from && s.day <= day).length >= 3 ? 20 : 10;
}

/** Pale, black or red stool, blood and severe pain get a warning instead of a score. */
export const noScore = (s) => ['pale', 'black', 'red'].includes(s.colour) || s.blood > 0 || s.pain === 2;

/** { score, parts } for a day, or null when there is nothing to score. */
export function dayScore(stools, day) {
  const today = stools.filter((s) => s.day === day);
  if (!today.length || today.some(noScore)) return null;
  const r = rhythm(stools, day);
  const each = today.map((s) => Math.min(FORM[s.type] + comfort(s) + r, CEILING[s.type] ?? 100));
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const worst = today[each.indexOf(Math.min(...each))];
  const full = FORM[worst.type] + comfort(worst) + r;
  return { score: Math.round(mean(each) / 2 + Math.min(...each) / 2), worst, parts: { shape: FORM[worst.type], comfort: comfort(worst), rhythm: r }, ceiling: full > (CEILING[worst.type] ?? 100) ? CEILING[worst.type] : null };
}
