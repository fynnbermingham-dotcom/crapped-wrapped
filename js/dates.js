const p = (n) => String(n).padStart(2, '0');
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
export const isoMinute = (d = new Date()) => `${isoDay(d)}T${p(d.getHours())}:${p(d.getMinutes())}`;
export const toDate = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (day, n) => { const d = toDate(day); d.setDate(d.getDate() + n); return isoDay(d); };
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const validDay = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && isoDay(toDate(s)) === s;
export const longDay = (day, today = isoDay()) =>
  day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : toDate(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
