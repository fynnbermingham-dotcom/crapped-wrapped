// Looks for links between six habits and stool type. Six fixed tests, shuffled in blocks, corrected for testing six.
import { addDays, daysBetween } from './dates.js';
export const HABITS = {
  fibre: { name: 'Fibre', tap: 'Little fibre', after: 'little fibre', lag: 2, on: 'Eat plenty of fibre today', off: 'Eat as you normally do today' },
  fluid: { name: 'Drink', tap: 'Drank little', after: 'drinking little', lag: 1, on: 'Drink a few extra glasses today', off: 'Drink as you normally do today' },
  alcohol: { name: 'Alcohol', tap: 'Alcohol', after: 'alcohol', lag: 1, on: 'Skip alcohol today', off: 'Eat and drink as you normally do today' },
  milk: { name: 'Milk', tap: 'Lots of milk', after: 'lots of milk', lag: 1, on: 'Skip big glasses of milk today', off: 'Eat and drink as you normally do today' },
  coffee: { name: 'Coffee', tap: 'Coffee', after: 'coffee', lag: 0, on: 'Skip coffee today', off: 'Drink coffee as you normally do today' },
  hard: { name: 'Training', tap: 'Hard training', after: 'hard training', lag: 1, on: 'Keep training easy today', off: 'Train as planned today' },
};
export const NEED = { days: 60, each: 8, blank: 0.2, window: 180 };
const BLOCK = 4, SHUFFLES = 2000;

function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function typeByDay(stools) {
  const m = {};
  for (const s of stools) (m[s.day] ??= []).push(s.type);
  return Object.fromEntries(Object.entries(m).map(([d, a]) => [d, a.reduce((x, y) => x + y, 0) / a.length]));
}

export function coverage(stools, days, today) {
  const logged = new Set([...stools.map((s) => s.day), ...Object.keys(days).filter((d) => days[d].none)]);
  const from = [...logged].filter((d) => d > addDays(today, -NEED.window) && d <= today).sort()[0];
  if (!from) return { span: 0, logged: 0, blank: 0, from: today };
  const span = daysBetween(from, today) + 1;
  // Today may still come, so an empty today is not a gap.
  const size = logged.has(today) ? span : span - 1;
  let n = 0; for (let i = 0; i < span; i++) if (logged.has(addDays(from, i))) n++;
  return { span: size, logged: n, blank: size ? 1 - n / size : 0, from };
}

function gap(x, y) { let a = 0, na = 0, b = 0, nb = 0; for (let i = 0; i < y.length; i++) { if (x[i] == null || y[i] == null) continue; if (x[i]) { a += y[i]; na++; } else { b += y[i]; nb++; } } return { diff: na && nb ? a / na - b / nb : 0, na, nb }; }

/** One result per habit: { key, state: 'early' | 'hint', reason, ... }. Never claims that there is no link. */
export function findLinks(stools, days, today) {
  const c = coverage(stools, days, today), y0 = typeByDay(stools), keys = Object.keys(HABITS);
  const ready = c.logged >= NEED.days && c.blank <= NEED.blank;
  const len = Math.floor(c.span / BLOCK) * BLOCK, start = addDays(c.from, c.span - len);
  const y = Array.from({ length: len }, (_, i) => y0[addDays(start, i)] ?? null);
  const out = keys.map((key) => {
    const { lag } = HABITS[key];
    const x = y.map((_, i) => days[addDays(start, i - lag)]?.tags?.[key]?.v ?? null);
    const g = gap(x, y);
    const base = { key, state: 'early', withDays: g.na, withoutDays: g.nb, p: 1 };
    if (!ready || g.na < NEED.each || g.nb < NEED.each) return base;
    const rand = rng(7919), blocks = Array.from({ length: len / BLOCK }, (_, i) => i);
    let extreme = 0; const shuffled = new Array(len);
    for (let r = 0; r < SHUFFLES; r++) {
      for (let i = blocks.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [blocks[i], blocks[j]] = [blocks[j], blocks[i]]; }
      blocks.forEach((b, i) => { for (let k = 0; k < BLOCK; k++) shuffled[i * BLOCK + k] = y[b * BLOCK + k]; });
      if (Math.abs(gap(x, shuffled).diff) >= Math.abs(g.diff) - 1e-9) extreme++;
    }
    const harder = g.diff < 0, hit = (v) => (harder ? v <= 2.5 : v >= 5.5);
    const count = (want) => y.filter((v, i) => v != null && x[i] === want && hit(v)).length;
    return { ...base, p: (extreme + 1) / (SHUFFLES + 1), diff: g.diff, harder, hitWith: count(true), hitWithout: count(false) };
  });
  const p = out.map((o) => o.p).sort((a, b) => a - b);
  let cut = 0; p.forEach((v, i) => { if (v <= (0.1 * (i + 1)) / p.length) cut = v; });
  for (const o of out) if (cut && o.p <= cut) o.state = 'hint';
  return { ...c, ready, results: out };
}

/** A 12-day test: four blocks of three days, the change on in two of them. */
export const testPlan = (flip) => (flip ? [1, 0, 0, 1] : [0, 1, 1, 0]).flatMap((b) => [b, b, b]);
export function testState(test, stools, today) {
  const n = daysBetween(test.start, today), plan = testPlan(test.flip), { lag } = HABITS[test.key], y = typeByDay(stools);
  if (n < plan.length + lag) return { done: false, day: n + 1, total: plan.length, on: plan[n], waiting: n >= plan.length };
  const pick = (w) => plan.map((b, i) => (b === w ? y[addDays(test.start, i + lag)] : null)).filter((v) => v != null);
  const mean = (a) => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : null);
  return { done: true, with: mean(pick(1)), without: mean(pick(0)), n: [pick(1).length, pick(0).length] };
}
