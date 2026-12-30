import { addDays } from './dates.js';
import { BAD, dayScore } from './score.js';
import { groupOf } from './shapes.js';

/** What brought the day down: hard, loose, rushed, sore or fine. */
export function pattern(s) {
  const g = groupOf(s.type);
  if (g !== 'normal') return g;
  if (s.pain) return 'sore';
  if ((s.rush || 0) > (s.strain || 0)) return 'rushed';
  return s.strain || s.unfinished ? 'hard' : 'fine';
}

const TIPS = {
  fibre: ['add some fibre, a little more each day', 'Think oats, wholemeal bread, beans or fruit. Fibre helps constipated people; in healthy people the effect is small.'],
  fluid: ['drink a few extra glasses', 'The evidence is weak: drinking little and hard stools go together, but nobody has shown that one causes the other.'],
  kiwi: ['eat two green kiwis a day', 'It helped people with constipation. A kiwi company paid for that study.'],
  walk: ['take an easy walk or row', 'It helped people with constipation, but the trials were poor.'],
  hard: ['make your next session an easy one', 'Long, hard training can upset the gut. Check what you ate before it too.'],
  milk: ['split milk into smaller glasses', 'Many people who digest milk sugar badly still handle about 250 ml at once.'],
  alcohol: ['skip alcohol for a few days', 'The evidence is weak, and mixed for healthy people.'],
  coffee: ['notice when you drink coffee', 'It gives some people the urge to go. That is often harmless.'],
  rest: ['leave it a day and keep drinking', 'Nothing in your last three days stands out.'],
};

/** At most one tip. `now` is false after a single bad day: one odd day means little. */
export function tipFor(stools, days, day) {
  const today = dayScore(stools, day);
  if (!today || today.score >= BAD) return null;
  const seen = (key) => [0, 1, 2].filter((n) => days[addDays(day, -n)]?.tags?.[key]?.v).length;
  const kind = pattern(today.worst);
  const order = { hard: ['fibre', 'fluid'], loose: ['hard', 'milk', 'alcohol', 'coffee'], rushed: ['coffee'], sore: [], fine: [] }[kind];
  const cause = order.find((k) => seen(k));
  const key = cause ?? (kind === 'hard' ? 'kiwi' : 'rest');
  let bad = 0;
  for (let n = 0; n < 7; n++) { const s = dayScore(stools, addDays(day, -n)); if (s && s.score < BAD) bad++; }
  return { key, now: bad >= 2, seen: cause ? seen(cause) : 0, text: TIPS[key][0], why: TIPS[key][1] };
}

/** The most urgent warning for a day, or null. Levels: 3 emergency, 2 call today, 1 contact a doctor. */
export function warning(stools, day) {
  const today = stools.filter((s) => s.day === day);
  const any = (f) => today.some(f);
  if (any((s) => s.blood === 2)) return { level: 3, title: 'Call emergency services', text: 'A lot of blood, large clots or bleeding that does not stop needs help now. In the Netherlands and the rest of the EU, call 112.' };
  if (any((s) => s.pain === 2)) return { level: 3, title: 'Call emergency services', text: 'Sudden, severe tummy pain needs help now. In the Netherlands and the rest of the EU, call 112.' };
  const food = ' Beetroot can look like blood and iron tablets can turn stool very dark. Tell the doctor, but call anyway.';
  if (any((s) => s.colour === 'black' || s.colour === 'red' || (s.blood && s.type >= 6))) return { level: 2, title: 'Call a doctor today', text: 'Black or red stool, or loose stool with blood, should be checked the same day. Outside opening hours, call the out-of-hours doctor.' + food };
  if (any((s) => s.blood)) return { level: 1, title: 'Contact your doctor', text: 'Blood in or on your stool should be checked, even when it is only a little.' + food };
  if (any((s) => s.colour === 'pale')) return { level: 1, title: 'See your doctor', text: 'Pale or light grey stool can mean that bile is not getting through. Have it checked.' };
  if (looseRun(stools, day) > 7) return { level: 1, title: 'Contact your doctor', text: 'Your stools have been loose for more than seven days.' };
  let sore = 0;
  for (let n = 0; n < 14; n++) if (stools.some((s) => s.day === addDays(day, -n) && s.pain)) sore++;
  if (sore > 7 && any((s) => s.pain)) return { level: 1, title: 'See your doctor', text: 'You logged pain on more than half of the last fourteen days.' };
  return null;
}

/** Length in days of the run of loose stools ending on `day`. One missed day in between does not break it. */
export function looseRun(stools, day) {
  let last = -1, blank = 0;
  for (let n = 0; n < 60; n++) {
    const s = stools.filter((x) => x.day === addDays(day, -n));
    if (!s.length) { if (++blank > 1) break; continue; }
    if (!s.every((x) => x.type >= 6)) break;
    blank = 0; last = n;
  }
  return last + 1;
}
