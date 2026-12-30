import { createRequire } from 'node:module'; import { readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright'), dir = new URL('../icons/', import.meta.url).pathname, svg = await readFile(dir + 'icon.svg', 'utf8'), b = await chromium.launch();
for (const [n, s] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${svg}`); await p.screenshot({ path: `${dir}${n}.png` }); }
await b.close();
