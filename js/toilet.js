// The 1974 suite. The score comes up out of the bowl, between the lid and the front rim.
const svg = (cls, inner) => `<svg class="${cls}" aria-hidden="true" viewBox="0 0 390 560">${inner}</svg>`;
export const toilet = (value, cls = '') => `<div class="scene ${cls}" id="scene">
${svg('', `<rect x="62" y="92" width="266" height="206" rx="22" fill="#b4481a"/><rect x="52" y="76" width="286" height="34" rx="14" fill="#cf5922"/><rect x="80" y="128" width="42" height="12" rx="6" fill="#f3d9b8"/>
<ellipse cx="195" cy="350" rx="132" ry="50" fill="#f28a45"/><ellipse cx="195" cy="350" rx="104" ry="35" fill="#7f2e08"/><ellipse cx="195" cy="360" rx="86" ry="24" fill="#2c7da0"/>
<g class="spin" fill="none" stroke="#e4f5fa" stroke-width="4" stroke-linecap="round" stroke-dasharray="60 40"><ellipse cx="195" cy="360" rx="66" ry="17"/><ellipse cx="195" cy="361" rx="38" ry="9"/></g>`)}
<svg class="lid" aria-hidden="true" viewBox="0 0 236 190" preserveAspectRatio="none"><path d="M18 190C2 60 40 6 118 6C196 6 234 60 218 190Z" fill="#f28a45"/><path d="M38 180C26 76 56 26 118 26C180 26 210 76 198 180Z" fill="#f6a263"/></svg>
<div class="rise"><div><strong class="num ${value === 100 ? 'long' : typeof value === 'string' ? 'word' : ''}">${value}</strong><svg aria-hidden="true" viewBox="0 0 200 96"><g fill="none" stroke-linecap="round"><path d="M100 110V20" stroke="#2c7da0" stroke-width="64"/><path d="M66 110C66 70 52 52 30 52M134 110C134 70 148 52 170 52" stroke="#2c7da0" stroke-width="26"/><path d="M100 110V34M76 110V62M124 110V62" stroke="#e4f5fa" stroke-width="9"/></g><g fill="#2c7da0"><circle cx="16" cy="78" r="8"/><circle cx="184" cy="78" r="8"/><circle cx="8" cy="30" r="5"/><circle cx="192" cy="28" r="6"/></g></svg></div></div>
${svg('', `<path d="M63 350H91A104 35 0 0 0 299 350H327C327 420 292 474 256 482H134C98 474 63 420 63 350Z" fill="#e4672b"/><path d="M63 350H91A104 35 0 0 0 299 350H327A132 50 0 0 1 63 350Z" fill="#f28a45"/>`)}
${svg('shutlid', `<ellipse cx="195" cy="352" rx="136" ry="54" fill="#b4481a"/><ellipse cx="195" cy="344" rx="136" ry="52" fill="#f28a45"/>`)}
</div>`;
