// Example diary for the preview (open the app with #demo). It is never saved.
import { addDays, isoDay } from './dates.js';
import { empty } from './store.js';
export function demo(today = isoDay()) {
  const st = empty(); let seed = 1048;
  const r = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const low = {};
  for (let n = 76; n >= 0; n--) {
    const day = addDays(today, -n), tag = (p) => ({ v: r() < p, src: 'tap' });
    low[day] = n <= 3 && n > 0 ? true : r() < 0.27;
    st.days[day] = { none: false, tags: { fibre: { v: low[day], src: 'food' }, fluid: tag(0.3), alcohol: tag(0.12), milk: tag(0.25), coffee: tag(0.6), hard: tag(0.3) } };
    if (n === 0) continue;
    if (r() < 0.06) { st.days[day].none = true; continue; }
    const hard = low[addDays(day, -2)], x = r();
    const type = hard ? (x < 0.75 ? 2 : x < 0.85 ? 1 : 3) : x < 0.13 ? 2 : x < 0.35 ? 3 : x < 0.8 ? 4 : x < 0.93 ? 5 : 6;
    const h = 7 + Math.floor(r() * 3), m = Math.floor(r() * 60), p = (v) => String(v).padStart(2, '0');
    st.stools.push({ id: `demo-${n}`, day, at: `${day}T${p(h)}:${p(m)}`, type, strain: type <= 2 ? (r() < 0.5 ? 2 : 1) : 0, rush: type >= 5 && r() < 0.5 ? 1 : 0, unfinished: type <= 2 && r() < 0.5 ? 1 : 0, pain: 0, blood: 0, slime: 0, colour: 'brown' });
  }
  return st;
}
