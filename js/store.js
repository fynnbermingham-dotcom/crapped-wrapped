// Everything stays in this browser's IndexedDB. If that is not available, the app says so and keeps data in memory.
import { validDay } from './dates.js';
import { COLOURS } from './shapes.js';
import { HABITS } from './links.js';
const DB = 'crapped-wrapped', STORES = ['stools', 'days', 'photos', 'meta'];
let db = null;
const wait = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export const empty = () => ({ stools: [], days: {}, photos: {}, settings: { hideScore: false, lastBackup: null, test: null } });

const int = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);
/** Backups come from a file, so every field is checked before it is stored or drawn. */
export function clean(raw) {
  const out = empty();
  for (const s of Array.isArray(raw?.stools) ? raw.stools : []) {
    if (!s || !/^[\w-]{1,40}$/.test(s.id) || !validDay(s.day) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s.at) || !(Number.isInteger(s.type) && s.type >= 1 && s.type <= 7)) continue;
    out.stools.push({ id: s.id, day: s.day, at: s.at, type: s.type, strain: int(s.strain, 2), rush: int(s.rush, 2), unfinished: int(s.unfinished, 1), pain: int(s.pain, 2), blood: int(s.blood, 2), slime: int(s.slime, 1), colour: Object.hasOwn(COLOURS, s.colour) ? s.colour : 'brown' });
  }
  for (const [day, d] of Object.entries(raw?.days ?? {})) {
    if (!validDay(day) || !d) continue;
    const tags = {};
    for (const k of Object.keys(HABITS)) if (typeof d.tags?.[k]?.v === 'boolean') tags[k] = { v: d.tags[k].v, src: ['tap', 'food', 'training'].includes(d.tags[k].src) ? d.tags[k].src : 'tap' };
    out.days[day] = { none: d.none === true, tags };
  }
  const ids = new Set(out.stools.map((s) => s.id));
  for (const [id, p] of Object.entries(raw?.photos ?? {})) if (ids.has(id) && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p)) out.photos[id] = p;
  const s = raw?.settings ?? {};
  out.settings.hideScore = s.hideScore === true;
  if (validDay(s.lastBackup)) out.settings.lastBackup = s.lastBackup;
  if (s.test && Object.hasOwn(HABITS, s.test.key) && validDay(s.test.start)) out.settings.test = { key: s.test.key, start: s.test.start, flip: s.test.flip === true };
  return out;
}

export async function open() {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => STORES.forEach((n) => r.result.createObjectStore(n));
  db = await wait(r);
  const t = db.transaction(STORES), all = async (n) => { const s = t.objectStore(n); const [k, v] = await Promise.all([wait(s.getAllKeys()), wait(s.getAll())]); return Object.fromEntries(k.map((x, i) => [x, v[i]])); };
  const [stools, days, photos, meta] = await Promise.all(STORES.map(all));
  return clean({ stools: Object.values(stools), days, photos, settings: meta.settings });
}

function write(fn) {
  if (!db) return Promise.resolve();
  return new Promise((ok, no) => { const t = db.transaction(STORES, 'readwrite'); fn((n) => t.objectStore(n)); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
}
export const putStool = (s, photo) => write((o) => { o('stools').put(s, s.id); if (photo) o('photos').put(photo, s.id); else if (photo === null) o('photos').delete(s.id); });
export const dropStool = (id) => write((o) => { o('stools').delete(id); o('photos').delete(id); });
export const putDays = (days) => write((o) => Object.entries(days).forEach(([k, v]) => o('days').put(v, k)));
export const putSettings = (s) => write((o) => o('meta').put(s, 'settings'));
export const replaceAll = (st) => write((o) => { STORES.forEach((n) => o(n).clear()); st.stools.forEach((s) => o('stools').put(s, s.id)); Object.entries(st.days).forEach(([k, v]) => o('days').put(v, k)); Object.entries(st.photos).forEach(([k, v]) => o('photos').put(v, k)); o('meta').put(st.settings, 'settings'); });
