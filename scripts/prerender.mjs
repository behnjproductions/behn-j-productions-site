import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { pages } from '../dist/prerender/prerender.js';
const directory = new URL('../dist/client/', import.meta.url);
const template = readFileSync(new URL('index.html', directory), 'utf8');
const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const rendered = pages();
for (const page of rendered) {
  const url = 'https://behnjproductions.ca' + (page.path === '/' ? '/' : page.path);
  let html = template.replace(/<title>.*?<\/title>/s, () => `<title>${escape(page.title)}</title>`);
  for (const [key, value] of Object.entries({description: page.description, 'og:title': page.title, 'og:description': page.description, 'og:url': url, 'twitter:title': page.title, 'twitter:description': page.description})) {
    html = html.replace(new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*`), (_, prefix) => prefix + escape(value));
  }
  html = html.replace('</head>', `<link rel="canonical" href="${url}" />${page.noindex ? '<meta name="robots" content="noindex, nofollow" />' : ''}\n<noscript><style>[data-reveal], [data-reveal] * { opacity:1!important; transform:none!important; filter:none!important; } .ia-reveal {opacity:1!important;transform:none!important;}</style></noscript>\n</head>`);
  html = html.replace('<div id="root"></div>', () => `<div id="root">${page.html}</div>`);
  writeFileSync(new URL(page.path === '/' ? 'index.html' : page.path.slice(1) + '.html', directory), html);
}
const sitemapPages = [...rendered.filter(p => !p.noindex), {path: '/bureau/'}, {path: '/editeur/'}];
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemapPages.map(p => `  <url><loc>https://behnjproductions.ca${p.path}</loc></url>`).join('\n') + '\n</urlset>\n';
writeFileSync(new URL('sitemap.xml', directory), sitemap);
// Keep public/sitemap.xml useful to tools that inspect sources before building.
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), sitemap);
rmSync(new URL('../dist/prerender/', import.meta.url), {recursive: true});
console.log(`Prerendered ${rendered.length - 1} public pages and the 404 page.`);
