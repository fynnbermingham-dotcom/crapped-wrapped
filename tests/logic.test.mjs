import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays } from '../js/dates.js';
import { dayScore } from '../js/score.js';
import { tipFor, warning, looseRun } from '../js/advice.js';
import { findLinks, testState, testPlan } from '../js/links.js';
import { readFile, mergeHabits } from '../js/importers.js';
import { wrapped } from '../js/wrapped.js';
import { clean } from '../js/store.js';
const D = '2026-12-30';
const s = (day, type, x = {}) => ({ id: `${day}-${type}-${Math.random()}`, day, at: `${day}T08:00`, type, strain: 0, rush: 0, unfinished: 0, pain: 0, blood: 0, slime: 0, colour: 'brown', ...x });

test('score: the worked example from the plan is 73', () => assert.equal(dayScore([s(D, 2, { strain: 1 })], D).score, 73));
test('score: perfect, ceilings and half average half worst', () => {
  assert.equal(dayScore([s(D, 4)], D).score, 100);
  assert.equal(dayScore([s(D, 7)], D).score, 25);
  assert.equal(dayScore([s(D, 1)], D).score, 40);
  assert.equal(dayScore([s(D, 6)], D).score, 50);
  assert.equal(dayScore([s(D, 4), s(D, 7)], D).score, Math.round(62.5 / 2 + 12.5));
});
test('score: rhythm drops below three a week, but not in the first week', () => {
  assert.equal(dayScore([s(addDays(D, -20), 4), s(D, 4)], D).parts.rhythm, 10);
  assert.equal(dayScore([s(addDays(D, -5), 4), s(D, 4)], D).parts.rhythm, 20);
  assert.equal(dayScore([1, 2, 3, 4].map(() => s(D, 4)), D).parts.rhythm, 10);
});
test('no score and a warning for every red flag', () => {
  for (const [x, level] of [[{ blood: 2 }, 3], [{ pain: 2 }, 3], [{ colour: 'black' }, 2], [{ colour: 'red' }, 2], [{ blood: 1 }, 1], [{ colour: 'pale' }, 1]]) {
    assert.equal(dayScore([s(D, 4, x)], D), null); assert.equal(warning([s(D, 4, x)], D).level, level);
  }
  assert.equal(warning([s(D, 6, { blood: 1 })], D).level, 2);
  assert.equal(warning([s(D, 4)], D), null);
});
test('loose for more than seven days warns, seven does not', () => {
  const run = (n) => Array.from({ length: n }, (_, i) => s(addDays(D, -i), 6));
  assert.equal(looseRun(run(7), D), 7); assert.equal(warning(run(7), D), null); assert.equal(warning(run(8), D).level, 1);
});
test('tips: gentle after one bad day, a tip after two, from what was logged', () => {
  const days = { [addDays(D, -1)]: { tags: { fibre: { v: true } } } }, bad = { strain: 2, unfinished: 1 };
  assert.equal(tipFor([s(D, 2, bad)], days, D).now, false);
  const t = tipFor([s(D, 2, bad), s(addDays(D, -3), 2, bad)], days, D);
  assert.equal(t.now, true); assert.equal(t.key, 'fibre'); assert.equal(t.seen, 1);
  assert.equal(tipFor([s(D, 4)], days, D), null);
});
function diary(n, effect, seed = 5) {
  let q = seed; const r = () => ((q = (q * 48271) % 2147483647) / 2147483647), stools = [], days = {};
  for (let i = n + 3; i >= 0; i--) days[addDays(D, -i)] = { none: false, tags: Object.fromEntries(['fibre', 'fluid', 'alcohol', 'milk', 'coffee', 'hard'].map((k) => [k, { v: r() < 0.3 }])) };
  for (let i = n - 1; i >= 0; i--) { const low = days[addDays(D, -i - 2)].tags.fibre.v; stools.push(s(addDays(D, -i), low && r() < effect ? 2 : r() < 0.2 ? 3 : r() < 0.4 ? 5 : 4)); }
  return [stools, days];
}
test('links: silent before 60 days, finds a strong one after, and names its direction', () => {
  assert.ok(findLinks(...diary(59, 0.9), D).results.every((r) => r.state === 'early'));
  const f = findLinks(...diary(90, 0.9), D), hit = f.results.find((r) => r.key === 'fibre');
  assert.equal(hit.state, 'hint'); assert.equal(hit.harder, true); assert.ok(hit.hitWith / hit.withDays > 0.6);
});
test('links: false hints stay rare without any real link', () => {
  let bad = 0; for (let i = 1; i <= 40; i++) if (findLinks(...diary(80, 0, i * 97), D).results.some((r) => r.state === 'hint')) bad++;
  assert.ok(bad <= 9, `${bad} of 40 diaries`);
});
test('links: too many gaps keeps it silent', () => {
  const [st, d] = diary(120, 0.9); assert.equal(findLinks(st.filter((_, i) => i % 3), d, D).ready, false);
});
test('a 12-day test has six days of each and compares with the delay', () => {
  assert.equal(testPlan(true).reduce((a, b) => a + b), 6);
  const start = addDays(D, -14), t = { key: 'fibre', start, flip: true }, st = testPlan(true).map((b, i) => s(addDays(start, i + 2), b ? 4 : 2));
  const r = testState(t, st, D); assert.deepEqual([r.done, r.with, r.without], [true, 4, 2]);
});
test('imports Chapsels JSON and skips half-logged days', () => {
  const e = (date, name, v, amount = 0) => ({ date, name, amount, nutrients: { values: v } });
  const r = readFile(JSON.stringify({ app: 'fynn', entries: [e(D, 'Halfvolle melk', { energy: 900, fiber: 4 }, 300), e(D, 'Lager beer 5%', { energy: 400, alcohol: 13 }), e('2026-12-29', 'Coffee, black', { energy: 2, fiber: 0 })] }));
  assert.deepEqual(r.days[D], { fibre: true, alcohol: true, milk: true, coffee: false }); assert.deepEqual(r.days['2026-12-29'], { coffee: true });
});
test('imports the Dutch-style Chapsels CSV', () => {
  const r = readFile('\uFEFFDate;Meal;Time;Food;Brand;Amount;Energy (kcal);Fibre (g);Alcohol (g);Source\r\n2026-12-30;lunch;12:00;"Bread; wholemeal";;200;1500,5;31,5;;manual\r\n');
  assert.equal(r.days[D].fibre, false); assert.throws(() => readFile('a,b\n1,2'));
});
test('imports Hoes! sessions, trusting how it felt over the plan', () => {
  const r = readFile(JSON.stringify({ app: 'fynn-fit', exportedAt: '2026-12-30T10:00:00Z', data: { sessions: [{ date: '2026-12-27', intensity: 'hard' }, { date: '2026-12-29', intensity: 'hard', feel: 'easy' }] } }));
  assert.deepEqual(Object.values(r.days).map((d) => d.hard), [true, false, false, false]);
});
test('a tap beats an import', () => {
  const m = mergeHabits({ [D]: { none: false, tags: { fibre: { v: false, src: 'tap' } } } }, { [D]: { fibre: true, coffee: true } }, 'food');
  assert.equal(m.days[D].tags.fibre.v, false); assert.equal(m.days[D].tags.coffee.v, true);
});
test('a tampered backup is cleaned', () => {
  const c = clean({ stools: [{ id: 'a', day: D, at: `${D}T08:00`, type: 4, strain: '<b>', colour: '"><img>' }, { id: '<x>', day: D, at: `${D}T08:00`, type: 4 }], photos: { a: 'javascript:alert(1)' } });
  assert.equal(c.stools.length, 1); assert.equal(c.stools[0].colour, 'brown'); assert.equal(c.stools[0].strain, 0); assert.deepEqual(c.photos, {});
});
test('wrapped needs ten logs', () => {
  assert.equal(wrapped([s(D, 4)], '2026').enough, false);
  const w = wrapped(Array.from({ length: 12 }, (_, i) => s(addDays('2026-12-20', -i), 4)), '2026-12');
  assert.deepEqual([w.n, w.shape.name, w.time, w.average], [12, 'Smooth', '08:00', 100]);
});
