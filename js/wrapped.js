import { addDays, toDate, daysBetween } from './dates.js';
import { dayScore } from './score.js';
import { SHAPES, groupOf } from './shapes.js';
export const MIN_LOGS = 10;
const top = (m) => Object.entries(m).sort((a, b) => b[1] - a[1])[0];
const tally = (a) => a.reduce((m, x) => ((m[x] = (m[x] ?? 0) + 1), m), {});

/** Facts for a month ("2026-12") or a year ("2026"), only from the log. */
export function wrapped(all, period) {
  const s = all.filter((x) => x.day.startsWith(period));
  if (s.length < MIN_LOGS) return { enough: false, n: s.length };
  const days = [...new Set(s.map((x) => x.day))].sort();
  const scores = days.map((d) => ({ d, r: dayScore(all, d) })).filter((x) => x.r).map((x) => ({ d: x.d, v: x.r.score }));
  const [type, typeN] = top(tally(s.map((x) => x.type)));
  const [weekday, weekdayN] = top(tally(s.map((x) => toDate(x.day).toLocaleDateString('en-GB', { weekday: 'long' }))));
  const mins = s.map((x) => +x.at.slice(11, 13) * 60 + +x.at.slice(14, 16)).sort((a, b) => a - b), mid = mins[Math.floor(mins.length / 2)];
  let calm = 0, run = 0, prev = null;
  for (const { d, v } of scores) { run = v >= 70 ? (prev && daysBetween(prev, d) === 1 ? run + 1 : 1) : 0; prev = d; calm = Math.max(calm, run); }
  const weeks = {};
  for (const { d, v } of scores) { const m = addDays(d, -((toDate(d).getDay() + 6) % 7)); (weeks[m] ??= []).push(v); }
  const w = Object.entries(weeks).filter(([, a]) => a.length >= 3).map(([d, a]) => ({ d, v: Math.round(a.reduce((x, y) => x + y, 0) / a.length) })).sort((a, b) => b.v - a.v);
  const g = tally(s.map((x) => groupOf(x.type))), share = (k) => (g[k] ?? 0) / s.length;
  const early = mins.filter((m) => m < 540).length / s.length, rushed = s.filter((x) => x.rush).length / s.length;
  const who = share('hard') > 0.4 ? ['The Quarryman', 'You deal mostly in solid rock.'] : share('loose') > 0.4 ? ['The Waterslide', 'Fast, wet and hard to stop.'] : rushed > 0.3 ? ['The Sprinter', 'You never leave it late, but it always feels late.'] : early > 0.6 ? ['The Dawn Patrol', 'Most of your business is done before nine.'] : share('normal') > 0.85 ? ['The Swiss Watch', 'Same quality, day after day.'] : ['The Jazz Drummer', 'No two bars are the same.'];
  return { enough: true, n: s.length, days: days.length, shape: SHAPES[type - 1], shapeN: typeN, weekday, weekdayN, time: `${String(Math.floor(mid / 60)).padStart(2, '0')}:${String(mid % 60).padStart(2, '0')}`, calm, best: w[0], worst: w.length > 1 ? w.at(-1) : null, average: scores.length ? Math.round(scores.reduce((a, x) => a + x.v, 0) / scores.length) : null, who };
}
