import { addDays, daysBetween, isoDay, isoMinute, longDay, toDate } from './dates.js';
import { GROUPS, COLOURS, shapeOf, groupOf, drawing } from './shapes.js';
import { dayScore } from './score.js';
import { pattern, tipFor, warning } from './advice.js';
import { HABITS, NEED, findLinks, testState } from './links.js';
import { readFile, mergeHabits } from './importers.js';
import { MIN_LOGS, wrapped } from './wrapped.js';
import { toilet } from './toilet.js';
import * as store from './store.js';

const $ = (s) => document.querySelector(s), app = $('#app');
const DEMO = location.hash === '#demo' || globalThis.CRAPPED_DEMO === true;
let st = store.empty(), saveOk = true, linkCache = null;
const fresh = () => ({ id: null, type: 4, strain: 0, rush: 0, unfinished: 0, pain: 0, blood: 0, slime: 0, colour: 'brown', at: null, photo: undefined });
const ui = { tab: 'log', part: 'poo', draft: fresh(), day: isoDay(), play: false, period: null, fileFor: null, confirmDelete: false };

const save = async (job) => { linkCache = null; if (DEMO) return; try { await job; } catch { saveOk = false; render(); } };
const sorted = () => [...st.stools].sort((a, b) => a.at.localeCompare(b.at));
const on = (v) => `aria-pressed="${!!v}"`;
const act = (name, arg = '') => `data-act="${name}" data-arg="${arg}"`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function toast(text, undo) {
  $('#toast').innerHTML = `<div><span></span>${undo ? '<button type="button">Undo</button>' : ''}</div>`;
  $('#toast span').textContent = text;
  if (undo) $('#toast button').onclick = () => { $('#toast').textContent = ''; undo(); };
  clearTimeout(toast.t); toast.t = setTimeout(() => ($('#toast').textContent = ''), undo ? 7000 : 4000);
}

/* ---- Log ---- */
const LEVELS = {
  strain: ['Strained', 'Strained a bit', 'Strained a lot'], rush: ['Rushed', 'A bit rushed', 'Really urgent'], unfinished: ['Not finished', 'Not finished'],
  pain: ['Pain', 'Some pain', 'Sudden, severe pain'], blood: ['Blood', 'A little blood', 'A lot of blood'], slime: ['Slime', 'Slime'],
};
function logPoo() {
  const d = ui.draft, g = groupOf(d.type), photo = d.photo === undefined ? st.photos[d.id] : d.photo, add = `<button type="button" class="link" ${act('photo')}>Add a photo</button>`;
  return `<div class="pad">
<div class="three">${['hard', 'normal', 'loose'].map((k) => `<button type="button" class="key big" ${on(g === k)} ${act('group', k)}>${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
<div class="shapes">${GROUPS[g].map((t) => { const s = shapeOf(t); return `<button type="button" class="key shape" ${on(d.type === t)} ${act('type', t)}><span>${drawing(t)}</span><div><b>${s.name}</b><small>${s.cue}</small></div></button>`; }).join('')}</div></div>
<div class="cocoa fill" style="margin-top:14px"><h3>Anything off? Tap twice for a lot.</h3>
<div class="two">${Object.entries(LEVELS).map(([k, w]) => `<button type="button" class="key" ${on(d[k])} ${act('level', k)}>${w[d[k]]}</button>`).join('')}</div>
<div class="swatches" role="group" aria-label="Colour">${Object.entries(COLOURS).map(([k, [n, hex]]) => `<button type="button" class="key" ${on(d.colour === k)} ${act('colour', k)}><i style="background:${hex}"></i>${n}</button>`).join('')}</div>
<button type="button" class="go" ${act('save')}>${d.id ? 'Save changes' : 'Lift the lid'}</button>
<label class="when" for="at">When<input type="datetime-local" id="at" max="${isoMinute()}" value="${d.at ?? isoMinute()}"></label>
${photo ? `<div class="row"><img class="thumb" src="${photo}" alt="Your photo"><p class="small" style="flex:1">Compare it with the drawings above. It stays on this phone.</p><button type="button" class="link" ${act('nophoto')}>Remove</button></div>` : ''}
${d.id ? `<div class="two"><button type="button" class="link" ${act('remove')}>Delete it</button><button type="button" class="link" ${act('cancel')}>Cancel</button></div>` : `<div class="${photo ? '' : 'two'}">${photo ? '' : add}<button type="button" class="link" style="width:100%" ${act('none')}>${st.days[isoDay()]?.none ? 'Undo no poo' : 'No poo today'}</button></div>`}${d.id && !photo ? add : ''}</div>`;
}
function logHabits() {
  const day = ui.day, tags = st.days[day]?.tags ?? {}, known = Object.keys(tags).length, test = st.settings.test && testState(st.settings.test, st.stools, isoDay());
  return `<div class="cocoa fill"><div class="row"><button type="button" class="link" ${act('day', addDays(day, -1))}>Day before</button><h2>${longDay(day)}</h2><button type="button" class="link" ${act('day', addDays(day, 1))} ${day >= isoDay() ? 'disabled style="visibility:hidden"' : ''}>Day after</button></div>
${test && !test.done && !test.waiting && day === isoDay() ? `<p class="tip" style="color:var(--ink)"><b>${HABITS[st.settings.test.key][test.on ? 'on' : 'off']}</b><span>Day ${test.day} of ${test.total} of your ${HABITS[st.settings.test.key].name.toLowerCase()} test.</span></p>` : ''}
<h3>Tap what applies to this day</h3>
<div class="two">${Object.entries(HABITS).map(([k, h]) => `<button type="button" class="key big" style="min-height:74px" ${on(tags[k]?.v)} ${act('habit', k)}>${h.tap}</button>`).join('')}</div>
<p class="small">${known === 6 ? 'Saved. What you leave off counts as no.' : 'Nothing special? Tap the button below, so the app knows this day was normal.'}</p>
${known === 6 ? '' : `<button type="button" class="go" ${act('plain')}>${known ? 'The rest was normal' : 'A normal day'}</button>`}
<button type="button" class="line" ${act('import')}>Import from Chapsels or Hoes!</button></div>`;
}
const GEAR = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>';
function log() {
  return `<header class="top"><h1>${ui.part === 'poo' ? (ui.draft.id ? 'Change this one' : 'How did it go?') : 'Food and training'}</h1><button type="button" class="icon" aria-label="Settings and backup" ${act('tab', 'settings')}>${GEAR}</button></header>
${ui.draft.id ? '' : `<div class="pad" style="padding-bottom:12px"><div class="tabs"><button type="button" ${on(ui.part === 'poo')} ${act('part', 'poo')}>Poo</button><button type="button" ${on(ui.part === 'habits')} ${act('part', 'habits')}>Food and training</button></div></div>`}
${ui.part === 'poo' ? logPoo() : logHabits()}`;
}

/* ---- Score ---- */
function headline(r) {
  const k = pattern(r.worst);
  if (r.worst.type === 7) return 'All water';
  if (k === 'hard') return r.score < 45 ? 'Like passing gravel' : r.score < 75 ? 'Hard going' : 'A bit of a push';
  return { loose: 'Loose ends', rushed: 'That was close', sore: 'A sore one', fine: r.score >= 90 ? 'Smooth sailing' : 'Pretty decent' }[k];
}
function describe(s) {
  const extra = ['strain', 'rush', 'unfinished', 'pain', 'blood', 'slime'].filter((k) => s[k]).map((k) => LEVELS[k][s[k]].toLowerCase());
  if (s.colour !== 'brown') extra.push(COLOURS[s.colour][0].toLowerCase());
  return extra.length ? extra.join(', ') : 'nothing off';
}
function strip(day) {
  const t = isoDay(), end = daysBetween(day, t) > 13 ? addDays(day, 6) : t, L = 'SMTWTFS';
  return `<div class="set"><h3>Fourteen days</h3><div class="days">${Array.from({ length: 14 }, (_, i) => addDays(end, i - 13)).map((d) => {
    const r = dayScore(st.stools, d), any = st.stools.some((s) => s.day === d), hide = st.settings.hideScore;
    const label = any ? (r ? (hide ? 'logged' : `score ${r.score}`) : 'warning') : st.days[d]?.none ? 'no poo' : 'nothing logged';
    return `<button type="button" class="${any ? (r ? '' : 'warn') : 'blank'}" ${d === day ? 'aria-current="date"' : ''} aria-label="${longDay(d)}, ${label}" ${act('day', d)}><i style="height:${any ? (r && !hide ? r.score * 0.82 : 60) : 4}px"></i>${L[toDate(d).getDay()]}</button>`; }).join('')}</div></div>`;
}
function entries(day) {
  return sorted().filter((s) => s.day === day).map((s) => `<div class="entry">${st.photos[s.id] ? `<img class="thumb" src="${st.photos[s.id]}" alt="Your photo">` : drawing(s.type)}<div><b>${shapeOf(s.type).name}, ${s.at.slice(11)}</b><p class="small">${describe(s)}</p></div><div class="row"><button type="button" class="link" ${act('edit', s.id)} aria-label="Change ${shapeOf(s.type).name} at ${s.at.slice(11)}">Change</button></div></div>`).join('');
}
function score() {
  const day = ui.day, r = dayScore(st.stools, day), alarm = warning(st.stools, day), t = isoDay();
  if (alarm) return `<div class="alarm"><p>${longDay(day)}</p><h1>${alarm.title}</h1><p>${alarm.text}</p>${alarm.level === 3 ? '<a class="go" href="tel:112">Call 112</a>' : ''}<p class="small">There is no score or tip while this stands. This app can't tell what is wrong.</p></div><div class="sheet" style="border-radius:0;flex:none">${entries(day)}${strip(day)}</div>`;
  if (!r) {
    const none = st.days[day]?.none;
    return `${toilet('', 'shut')}<div class="sheet"><h1>${none ? 'A quiet day' : day === t ? 'Nothing yet today' : 'Nothing logged'}</h1><p>${none ? 'No poo, no score. That is fine: anything from three a day to three a week is common.' : `${longDay(day)} has no score until you log something.`}</p>${none ? '' : `<button type="button" class="go" ${act('logfor', day)}>Log ${day === t ? 'one' : 'for this day'}</button>`}${st.stools.length ? strip(day) : ''}</div>`;
  }
  const tip = tipFor(st.stools, st.days, day), hide = st.settings.hideScore, tagged = Object.keys(st.days[day]?.tags ?? {}).length, p = r.parts;
  const many = st.stools.filter((s) => s.day === day).length;
  return `${toilet(hide ? headline(r) : r.score, ui.play ? 'play' : '')}<div class="sheet">
<div class="row"><h1>${hide ? longDay(day) : headline(r)}</h1><button type="button" class="link" style="flex:none" ${act('replay')}>Flush again</button></div>
${tip ? `<div class="tip"><b>${tip.now ? `You could try to ${tip.text}` : 'See how tomorrow goes'}</b><p>${tip.now ? tip.why : `One odd day means little. If it happens again this week, you could try to ${tip.text}.`}</p>${tip.seen ? `<p class="small">You logged ${HABITS[tip.key].after} on ${tip.seen} of these three days.</p>` : ''}</div>` : ''}
${tagged ? '' : `<button type="button" class="line" ${act('habits')}>Add ${day === t ? "today's" : "this day's"} food and training</button>`}
${hide ? '' : `<div class="parts">${[['Shape', p.shape, 50], ['Comfort', p.comfort, 30], ['Rhythm', p.rhythm, 20]].map(([n, v, m]) => `<div><span>${n}</span><span class="bar"><i style="width:${(v / m) * 100}%"></i></span><span>${v} of ${m}</span></div>`).join('')}${r.ceiling ? `<p>${shapeOf(r.worst.type).name} can't score above ${r.ceiling}.</p>` : ''}${many > 1 ? `<p>These points are for the worst of ${many}. The day's score mixes it with the average.</p>` : ''}</div>`}
${entries(day)}${strip(day)}${backupNudge()}</div>`;
}
function backupNudge() {
  const last = st.settings.lastBackup;
  if (st.stools.length < 10 || (last && daysBetween(last, isoDay()) < 21)) return '';
  return `<div class="set"><p class="small">${last ? `Your last backup was ${plural(daysBetween(last, isoDay()), 'day')} ago.` : 'You have no backup yet.'} If you delete the app, your diary goes with it.</p><button type="button" class="line" ${act('backup')}>Save a backup</button></div>`;
}

/* ---- Links ---- */
const JAR = { fibre: '#c98a2b', fluid: '#2c7da0', alcohol: '#e4672b', milk: '#eadfce', coffee: '#6b3f22', hard: '#b0430f' };
const jar = (k, full, hit) => `<svg aria-hidden="true" viewBox="0 0 100 130"><rect x="24" y="4" width="52" height="20" rx="6" fill="${hit ? '#f6c445' : '#7d5038'}"/><rect x="12" y="22" width="76" height="106" rx="18" fill="#fffdf8"/><clipPath id="j-${k}"><rect x="12" y="22" width="76" height="106" rx="18"/></clipPath><rect clip-path="url(#j-${k})" x="12" y="${128 - full * 96}" width="76" height="106" fill="${JAR[k]}"/><path d="M24 40V96" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/></svg>`;
const LAG = ['the same day', 'the next day', 'two days later'];
function testCard() {
  const t = st.settings.test; if (!t) return '';
  const s = testState(t, st.stools, isoDay()), n = HABITS[t.key].name;
  if (!s.done) return `<div class="card"><h2>${n} test, ${s.waiting ? 'almost done' : `day ${s.day} of ${s.total}`}</h2><p>${s.waiting ? 'Log one or two more days and the result appears.' : `${HABITS[t.key][s.on ? 'on' : 'off']}.`}</p><button type="button" class="link" ${act('stoptest')}>Stop the test</button></div>`;
  const ok = s.n[0] >= 4 && s.n[1] >= 4, d = ok ? s.with - s.without : 0, f = (v) => v.toFixed(1).replace(/\.0$/, '');
  return `<div class="card"><h2>${n} test: ${!ok ? 'too few days logged' : Math.abs(d) < 0.5 ? 'hardly any difference' : `${d > 0 ? 'softer' : 'harder'} with the change`}</h2>${ok ? `<p>With the change your average was ${f(s.with)}, without it ${f(s.without)}. The scale runs from 1 (pebbles) to 7 (water). Twelve days is short, so chance can still explain this.</p>` : '<p>A test needs at least four logged days of each kind.</p>'}<button type="button" class="line" ${act('stoptest')}>Close the test</button></div>`;
}
function links() {
  const f = (linkCache ??= findLinks(st.stools, st.days, isoDay())), hits = f.results.filter((r) => r.state === 'hint').sort((a, b) => a.p - b.p);
  const left = Math.max(0, NEED.days - f.logged), keys = Object.keys(HABITS), pct = (a, b) => (b ? (a / b) * 100 : 0);
  const cards = hits.map((h) => { const H = HABITS[h.key], word = h.harder ? 'Hard' : 'Loose';
    return `<div class="card"><h2>${H.after[0].toUpperCase() + H.after.slice(1)}, ${h.harder ? 'harder' : 'looser'} poo ${LAG[H.lag]}</h2><div class="compare"><span>${H.tap}</span><span><i style="width:${pct(h.hitWith, h.withDays)}%"></i></span><span></span><b>${word} on ${h.hitWith} of ${h.withDays} days</b><span>Other days</span><span class="b"><i style="width:${pct(h.hitWithout, h.withoutDays)}%"></i></span><span></span><b>${word} on ${h.hitWithout} of ${h.withoutDays} days</b></div><p class="small">A hint, not proof. About one diary in eight shows a false one.</p>${st.settings.test ? '' : `<button type="button" class="go small" ${act('test', h.key)}>Test it for 12 days</button>`}</div>`; }).join('');
  const status = f.ready ? (hits.length ? '' : `<div class="card"><h2>Too early to tell</h2><p>None of the six stands out yet. That doesn't mean there is no link. Keep logging.</p></div>`)
    : `<div class="card"><h2>${left ? `${plural(left, 'more day')} to go` : 'Too many gaps'}</h2><p>${left ? `Links need ${NEED.days} logged days. Earlier than that, chance looks just like a pattern.` : 'More than one day in five is empty. Log "No poo today" on quiet days, so gaps don\'t count against you.'}</p><div class="bar"><i style="width:${Math.min(100, pct(f.logged, NEED.days))}%"></i></div></div>`;
  const shelf = (ks) => `<div class="shelf">${ks.map((k) => { const r = f.results.find((x) => x.key === k); return jar(k, Math.max(0.06, Math.min(1, (r.withDays + r.withoutDays) / NEED.days) * 0.85), r.state === 'hint'); }).join('')}</div><div class="ledge">${ks.map((k) => { const r = f.results.find((x) => x.key === k); return `<div><b>${HABITS[k].name}</b>${r.state === 'hint' ? 'hint found' : `${r.withDays} with<br>${r.withoutDays} without`}</div>`; }).join('')}</div>`;
  return `<header class="top"><h1>What goes with what</h1></header><div style="display:grid;gap:12px">${testCard()}${cards}${status}</div><div style="margin-top:auto;padding-top:20px">${shelf(keys.slice(0, 3))}${shelf(keys.slice(3))}<div class="cocoa" style="padding-top:4px"><p class="small">Jars fill up as you log days. Each needs at least ${NEED.each} days with and ${NEED.each} without.</p></div></div>`;
}

/* ---- Wrapped ---- */
function periods() { const m = [...new Set(st.stools.map((s) => s.day.slice(0, 7)))].sort(), y = [...new Set(m.map((x) => x.slice(0, 4)))]; return [...y, ...m].sort((a, b) => (a.length === 4 ? a + '-99' : a).localeCompare(b.length === 4 ? b + '-99' : b)); }
const periodName = (p) => (p.length === 4 ? p : toDate(`${p}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }));
const arcs = (a, b, c) => `<svg aria-hidden="true" viewBox="0 0 400 400" style="right:-90px;top:-90px;width:380px" fill="none" stroke-width="34"><circle cx="230" cy="170" r="150" stroke="${a}"/><circle cx="230" cy="170" r="112" stroke="${b}"/><circle cx="230" cy="170" r="74" stroke="${c}"/></svg>`;
function wrap() {
  const ps = periods(), p = (ui.period = ps.includes(ui.period) ? ui.period : (ps.findLast((x) => x.length === 7 && wrapped(st.stools, x).enough) ?? isoDay().slice(0, 7))), i = ps.indexOf(p), w = wrapped(st.stools, p), hide = st.settings.hideScore;
  const pager = `<div class="pager"><button type="button" class="link" ${act('period', ps[i - 1] ?? '')} ${i > 0 ? '' : 'disabled'}>Earlier</button><h2>${periodName(p)}</h2><button type="button" class="link" ${act('period', ps[i + 1] ?? '')} ${i >= 0 && i < ps.length - 1 ? '' : 'disabled'}>Later</button></div>`;
  if (!w.enough) return `${pager}${toilet('', 'shut')}<div class="sheet"><h1>Not enough to wrap</h1><p>${periodName(p)} has ${plural(w.n, 'poo')} logged. Wrapped opens at ${MIN_LOGS}.</p></div>`;
  const hint = (linkCache ??= findLinks(st.stools, st.days, isoDay())).results.filter((r) => r.state === 'hint').sort((a, b) => a.p - b.p)[0];
  const card = (c, art, inner) => `<section class="${c}">${art}${inner}</section>`;
  return `${pager}<div class="story" id="story" tabindex="0" aria-label="Your ${periodName(p)}, swipe sideways">
${card('c1', arcs('#e4672b', '#b0430f', '#4a2517'), `<h2>You sat down</h2><p class="huge">${w.n} times</p><p>on ${w.days} different days in ${periodName(p)}. Swipe for the rest.</p>`)}
${card('c2', `<div class="arcs" style="top:34px;left:10%;width:80%;background:#fffdf8;border-radius:50%;padding:12% 8%">${drawing(w.shape.type)}</div>`, `<h2>Your signature shape</h2><p class="huge mid">${w.shape.name}</p><p>${w.shapeN} of ${w.n}. ${w.shape.cue}.</p>`)}
${card('c3', arcs('#9ccbd6', '#e4f5fa', '#f6c445'), `<h2>Your busiest day</h2><p class="huge mid">${w.weekday}</p><p>${w.weekdayN} of them. Your usual time is around ${w.time}.</p>`)}
${hide ? '' : card('c4', arcs('#f6a263', '#f6c445', '#fff8ec'), `<h2>Your average score</h2><p class="huge">${w.average ?? 'None'}</p><p>${w.best ? `Best week: ${w.best.v}, from ${longDay(w.best.d)}.${w.worst ? ` Worst: ${w.worst.v}, from ${longDay(w.worst.d)}.` : ''}` : ''} Longest calm run: ${plural(w.calm, 'day')} at 70 or more.</p>`)}
${hint ? card('c5', `<div class="arcs" style="top:30px;left:30%;width:40%">${jar(hint.key, 0.8, true)}</div>`, `<h2>Your top hint so far</h2><p class="huge mid">${HABITS[hint.key].name}</p><p>${hint.harder ? 'Harder' : 'Looser'} poo ${LAG[HABITS[hint.key].lag]} after ${HABITS[hint.key].after}. Not proof, but worth a test.</p>`) : ''}
${card('c1', arcs('#2c7da0', '#fff8ec', '#e4672b'), `<h2>Your gut personality</h2><p class="huge mid">${w.who[0]}</p><p>${w.who[1]}</p>`)}</div>
<div class="pager"><button type="button" class="link" ${act('slide', -1)}>Back</button><span id="dots"></span><button type="button" class="link" ${act('slide', 1)}>Next</button></div>`;
}
function dots() { const s = $('#story'), d = $('#dots'); if (s && d) d.textContent = `${Math.round(s.scrollLeft / s.clientWidth) + 1} of ${s.children.length}`; }

/* ---- Settings ---- */
function settings() {
  return `<header class="top"><h1>Settings</h1><button type="button" class="key" style="padding:0 18px" ${act('tab', 'log')}>Done</button></header><div class="sheet">
<div class="set"><h2>Bring in food and training</h2><p>In Chapsels: Settings, Export, Full backup. In Hoes!: Settings, Data and backup. Save the file, then pick it here. You can do this as often as you like. What you tapped yourself always wins.</p><button type="button" class="line" ${act('import')}>Choose a file</button></div>
<div class="set"><h2>Backup</h2><p>Your diary and photos exist only on this phone.${st.settings.lastBackup ? ` Last backup: ${longDay(st.settings.lastBackup).toLowerCase()}.` : ''}</p><div class="two"><button type="button" class="line" ${act('backup')}>Save a backup</button><button type="button" class="line" ${act('import')}>Restore one</button></div></div>
<div class="set"><button type="button" class="switch" role="switch" aria-checked="${st.settings.hideScore}" ${act('hide')}>Hide the score, show only words<i></i></button></div>
<div class="set"><h2>When to see a doctor</h2><p>Also go when the app says nothing and you notice one of these:</p><ul><li>a change in your poo that is unusual for you and stays</li><li>losing weight without trying</li><li>a lump in your tummy or bottom</li><li>tummy pain that keeps coming back</li><li>being unusually tired for no clear reason</li></ul></div>
<div class="set"><h2>About the score</h2><p>Shape gives up to 50 points, comfort 30 and rhythm 20. The points are design choices, not medical ones. This app is for curiosity and is not a medical test.</p></div>
<div class="set"><h2>Start over</h2>${ui.confirmDelete ? `<p>This deletes every entry, photo and setting on this phone. It can't be undone.</p><div class="two"><button type="button" class="line" ${act('keep')}>Keep it</button><button type="button" class="line" style="background:var(--alarm);border-color:var(--alarm);color:#fff" ${act('wipe')}>Delete it all</button></div>` : `<button type="button" class="line" ${act('askwipe')}>Delete everything</button>`}</div></div>`;
}

const VIEWS = { log, score, links, wrapped: wrap, settings };
function render(top) {
  const focus = document.activeElement?.dataset?.act ? [document.activeElement.dataset.act, document.activeElement.dataset.arg] : null, y = scrollY;
  app.innerHTML = (DEMO ? '<p class="note">Example diary. Nothing you tap here is saved.</p>' : saveOk ? '' : '<p class="note">This browser is not letting the app save. What you log now is gone when you close it.</p>') + VIEWS[ui.tab]();
  $('#nav').innerHTML = [['log', 'Log'], ['score', 'Score'], ['links', 'Links'], ['wrapped', 'Wrapped']].map(([k, n]) => `<button type="button" ${ui.tab === k ? 'aria-current="page"' : ''} ${act('tab', k)}>${n}</button>`).join('');
  $('#story')?.addEventListener('scroll', dots, { passive: true }); dots();
  if (top) { scrollTo(0, 0); if (!focus || focus[0] !== 'tab') app.focus({ preventScroll: true }); } else scrollTo(0, y);
  if (focus) document.querySelector(`[data-act="${focus[0]}"][data-arg="${CSS.escape(focus[1])}"]`)?.focus({ preventScroll: true });
  ui.play = false;
}

/* ---- Actions ---- */
function setHabits(day, tags) { const cur = st.days[day] ?? { none: false, tags: {} }; st.days[day] = { ...cur, tags: { ...cur.tags, ...tags } }; save(store.putDays({ [day]: st.days[day] })); }
function saveSettings(s) { Object.assign(st.settings, s); save(store.putSettings(st.settings)); }
const A = {
  tab(k) { ui.tab = k; ui.confirmDelete = false; if (k === 'score' || k === 'log') ui.day = isoDay(); if (k === 'log' && ui.draft.id) ui.draft = fresh(); render(true); },
  part(k) { ui.part = k; ui.day = isoDay(); render(); },
  group(k) { if (groupOf(ui.draft.type) !== k) ui.draft.type = { hard: 2, normal: 4, loose: 6 }[k]; render(); },
  type(t) { ui.draft.type = +t; render(); },
  level(k) { ui.draft[k] = (ui.draft[k] + 1) % LEVELS[k].length; render(); },
  colour(k) { ui.draft.colour = k; render(); },
  photo() { $('#photo').click(); },
  nophoto() { ui.draft.photo = null; render(); },
  cancel() { ui.draft = fresh(); ui.tab = 'score'; render(true); },
  save() {
    const { photo, ...d } = ui.draft; let at = $('#at').value || isoMinute(); if (at > isoMinute()) at = isoMinute();
    const s = { ...d, id: d.id ?? `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, at: at.slice(0, 16), day: at.slice(0, 10) };
    st.stools = [...st.stools.filter((x) => x.id !== s.id), s];
    if (photo) st.photos[s.id] = photo; else if (photo === null) delete st.photos[s.id];
    save(store.putStool(s, photo));
    if (st.days[s.day]?.none) { st.days[s.day].none = false; save(store.putDays({ [s.day]: st.days[s.day] })); }
    if (!DEMO) navigator.storage?.persist?.().catch(() => {});
    Object.assign(ui, { draft: fresh(), tab: 'score', day: s.day, play: true }); render(true);
  },
  none() {
    const day = isoDay(), cur = st.days[day] ?? { tags: {} };
    if (!cur.none && st.stools.some((s) => s.day === day)) return toast('You already logged one today.');
    st.days[day] = { ...cur, none: !cur.none }; save(store.putDays({ [day]: st.days[day] })); render();
    if (st.days[day].none) toast('Noted. Quiet days help the link finder.');
  },
  day(d) { if (d <= isoDay()) { ui.day = d; render(); } },
  logfor(d) { ui.draft = { ...fresh(), at: d === isoDay() ? null : `${d}T12:00` }; ui.part = 'poo'; ui.tab = 'log'; render(true); },
  habits() { ui.part = 'habits'; ui.tab = 'log'; render(true); },
  habit(k) { setHabits(ui.day, { [k]: { v: !st.days[ui.day]?.tags?.[k]?.v, src: 'tap' } }); render(); },
  plain() { const t = st.days[ui.day]?.tags ?? {}; setHabits(ui.day, Object.fromEntries(Object.keys(HABITS).filter((k) => !t[k]).map((k) => [k, { v: false, src: 'tap' }]))); render(); toast('Saved.'); },
  edit(id) { const s = st.stools.find((x) => x.id === id); if (s) { ui.draft = { ...fresh(), ...s }; ui.part = 'poo'; ui.tab = 'log'; render(true); } },
  remove() {
    const s = st.stools.find((x) => x.id === ui.draft.id), photo = st.photos[s.id];
    st.stools = st.stools.filter((x) => x !== s); delete st.photos[s.id]; save(store.dropStool(s.id));
    Object.assign(ui, { draft: fresh(), tab: 'score', day: s.day }); render(true);
    toast('Deleted.', () => { st.stools.push(s); if (photo) st.photos[s.id] = photo; save(store.putStool(s, photo)); render(); });
  },
  replay() { $('#scene').className = 'scene shut'; setTimeout(() => { const s = $('#scene'); if (s) s.className = 'scene play'; }, 700); scrollTo({ top: 0, behavior: 'smooth' }); },
  test(k) { saveSettings({ test: { key: k, start: isoDay(), flip: Math.random() < 0.5 } }); render(true); toast('Started. The Log screen tells you what to do each day.'); },
  stoptest() { const old = st.settings.test; saveSettings({ test: null }); render(); toast('Test closed.', () => { saveSettings({ test: old }); render(); }); },
  period(p) { if (p) { ui.period = p; render(true); } },
  slide(n) { const s = $('#story'); s.scrollBy({ left: n * s.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  hide() { saveSettings({ hideScore: !st.settings.hideScore }); render(); },
  import() { $('#file').click(); },
  async backup() {
    if (DEMO) return toast('This is the example, so there is nothing to back up.');
    const name = `crapped-wrapped-${isoDay()}.json`, body = JSON.stringify({ app: 'crapped-wrapped', version: 1, exportedAt: new Date().toISOString(), ...st });
    const file = new File([body], name, { type: 'application/json' });
    try {
      if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
    } catch (e) { if (e.name !== 'AbortError') toast('The backup could not be saved.'); return; }
    saveSettings({ lastBackup: isoDay() }); render(); toast('Backup made. Keep it in Files.');
  },
  askwipe() { ui.confirmDelete = true; render(); }, keep() { ui.confirmDelete = false; render(); },
  wipe() { st = store.empty(); save(store.replaceAll(st)); A.tab('log'); toast('Everything is deleted.'); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) A[b.dataset.act]?.(b.dataset.arg); });
document.addEventListener('change', (e) => { if (e.target.id === 'at') ui.draft.at = e.target.value || null; });

$('#photo').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const url = URL.createObjectURL(f), img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    ui.draft.photo = c.toDataURL('image/jpeg', 0.75); render();
  } catch { toast('That photo could not be read.'); }
});
$('#file').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const r = readFile(await f.text());
    if (r.kind === 'backup') {
      const old = st; st = store.clean(r.data); save(store.replaceAll(st)); A.tab('score');
      return toast(`Restored ${plural(st.stools.length, 'entry').replace('entrys', 'entries')}.`, () => { st = old; save(store.replaceAll(st)); render(); });
    }
    const m = mergeHabits(st.days, r.days, r.kind); st.days = m.days; save(store.putDays(m.days)); render();
    toast(m.changed ? `Updated ${plural(m.changed, 'day')} from your ${r.kind} app.` : 'Nothing new in that file.');
  } catch (err) { toast(err.message); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && ui.tab !== 'log' && ui.seen !== isoDay()) { ui.day = isoDay(); render(); } ui.seen = isoDay(); });

if (DEMO) st = (await import('./demo.js')).demo();
else try { st = await store.open(); } catch { saveOk = false; }
ui.seen = isoDay(); render();
if (!DEMO && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
