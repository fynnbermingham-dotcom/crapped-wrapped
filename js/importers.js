// Reads files from the food app (Chapsels, once Fynn) and the training app (Hoes!, once Fynn Fit).
import { addDays, validDay } from './dates.js';
const LOW_FIBRE = 20, ALCOHOL = 10, MILK = 250, WHOLE_DAY_KCAL = 1000;
const isCoffee = (n) => /coffee|koffie|espresso|cappuccino|latte|americano|flat white/i.test(n) && !/decaf|cafe[iï]nevrij/i.test(n);
const isMilk = (n) => /\b(\S*milk|\S*melk)\b/i.test(n) && !/coconut|kokos|almond|amandel|oat|haver|soy|rice|rijst|butter|karne|chocolate|powder|poeder/i.test(n);

function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const head = text.split(/\r?\n/, 1)[0], n = (c) => head.split(c).length;
  const sep = n('\t') > n(';') && n('\t') > n(',') ? '\t' : n(';') > n(',') ? ';' : ',';
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c !== '"') f += c; else if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return { rows, num: (s) => { const v = parseFloat(String(s ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(v) ? v : undefined; } };
}

function fromEntries(entries) {
  const days = {};
  for (const e of entries) {
    if (!validDay(e.day)) continue;
    const d = (days[e.day] ??= { kcal: 0, fibre: 0, alcohol: 0, milk: 0, coffee: false });
    d.kcal += e.kcal || 0; d.fibre += e.fibre || 0; d.alcohol += e.alcohol || 0;
    if (isMilk(e.name)) d.milk += e.amount || 0;
    if (isCoffee(e.name)) d.coffee = true;
  }
  const out = {};
  for (const [day, d] of Object.entries(days)) {
    // A half-logged day would look like "little fibre", so what is missing only counts on a whole day.
    const whole = d.kcal >= WHOLE_DAY_KCAL, t = {};
    if (whole) t.fibre = d.fibre < LOW_FIBRE;
    if (whole || d.alcohol >= ALCOHOL) t.alcohol = d.alcohol >= ALCOHOL;
    if (whole || d.milk >= MILK) t.milk = d.milk >= MILK;
    if (whole || d.coffee) t.coffee = d.coffee;
    if (Object.keys(t).length) out[day] = t;
  }
  return out;
}

/** Returns { kind: 'food' | 'training' | 'backup', days | data } or throws an Error with a readable message. */
export function readFile(text) {
  if (text.trimStart().startsWith('{')) {
    let j; try { j = JSON.parse(text); } catch { throw new Error('This file is damaged or incomplete.'); }
    if (j.app === 'crapped-wrapped') return { kind: 'backup', data: j };
    if (j.app === 'fynn' && Array.isArray(j.entries))
      return { kind: 'food', days: fromEntries(j.entries.filter((e) => e && !e.demo).map((e) => ({ day: e.date, name: String(e.name ?? ''), amount: +e.amount || 0, kcal: e.nutrients?.values?.energy, fibre: e.nutrients?.values?.fiber, alcohol: e.nutrients?.values?.alcohol }))) };
    if (j.app === 'fynn-fit' && Array.isArray(j.data?.sessions)) {
      const s = j.data.sessions.filter((x) => x && !x.demo && validDay(x.date)), days = {};
      if (!s.length) return { kind: 'training', days };
      const first = s.map((x) => x.date).sort()[0], exported = String(j.exportedAt ?? '').slice(0, 10);
      const last = validDay(exported) ? exported : s.map((x) => x.date).sort().at(-1);
      for (let d = first, n = 0; d <= last && n < 4000; d = addDays(d, 1), n++) days[d] = { hard: false };
      for (const x of s) if (x.feel ? ['hard', 'race'].includes(x.feel) : x.rpe ? x.rpe >= 8 : ['hard', 'max'].includes(x.intensity)) days[x.date] = { hard: true };
      return { kind: 'training', days };
    }
    throw new Error('This file is not from Chapsels, Hoes! or Crapped Wrapped.');
  }
  const { rows, num } = parseCsv(text), h = (rows[0] ?? []).map((x) => x.trim().toLowerCase());
  const at = (re) => h.findIndex((x) => re.test(x)), c = { day: at(/^date$/), name: at(/^food$/), amount: at(/^amount$/), kcal: at(/^energy \(kcal\)/), fibre: at(/^fib(re|er) \(g\)/), alcohol: at(/^alcohol \(g\)/), source: at(/^source$/) };
  if (c.day < 0 || c.name < 0) throw new Error('This is not the Chapsels diary. Export "Diary as spreadsheet" or "Full backup" there.');
  return { kind: 'food', days: fromEntries(rows.slice(1).filter((r) => r[c.source] !== 'demo').map((r) => ({ day: r[c.day], name: r[c.name] ?? '', amount: num(r[c.amount]), kcal: num(r[c.kcal]), fibre: num(r[c.fibre]), alcohol: num(r[c.alcohol]) }))) };
}

/** Adds imported habits. What you tapped yourself always wins. */
export function mergeHabits(days, found, src) {
  const next = { ...days }; let changed = 0;
  for (const [day, tags] of Object.entries(found)) {
    const cur = next[day] ?? {}, t = { ...cur.tags };
    let hit = false;
    for (const [k, v] of Object.entries(tags)) if (t[k]?.src !== 'tap') { t[k] = { v, src }; hit = true; }
    if (hit) { next[day] = { ...cur, tags: t }; changed++; }
  }
  return { days: next, changed };
}
