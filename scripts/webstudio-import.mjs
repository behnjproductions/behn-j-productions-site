// Import uniquement depuis le répertoire dist/client d'un export SSG déjà compilé.
// L'export complet, les identifiants Webstudio et l'environnement ne sont jamais copiés.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const source = process.argv[2];
assert(source && fs.existsSync(path.join(source,'sites-web/index.html')), 'Indiquez le dist/client de Webstudio');
const dest = fileURLToPath(new URL('../webstudio/',import.meta.url));
const pages = ['index','a-propos','services','sites-web','contact','realisations','systemes-ia','bureau','editeur'];
const output = new Map();
const versions = new Set();
const sheets = new Set();
const pathToHtml = p => p === 'index' ? 'index.html' : p + '/index.html';
const live = 'https://behnjproductions.ca';
for (const page of pages) {
  const raw = fs.readFileSync(path.join(source,pathToHtml(page)),'utf8');
  assert(raw.includes('data-ws-project="e228b60f-dc06-4759-a117-9d8515c3bb41"'));
  versions.add(raw.match(/data-ws-version="(\d+)"/)[1]);
  const styles = raw.matchAll(/<link rel="stylesheet"[^>]*href="(\/assets\/static\/[a-zA-Z0-9_.-]+\.css)"/g);
  for (const match of styles) sheets.add(match[1]);
  // Ces neuf pages utilisent uniquement le HTML, les images, les liens et les scripts intégrés.
  // Conserver les scripts d'animation et retirer l'amorçage Vike, incompatible avec le gabarit Netlify.
  let body = raw.match(/<body class="w-element">([\s\S]*?)<script id="vike_pageContext"/)?.[1];
  assert(body && body.includes('<main') && body.includes('<script>') && body.includes('<h1'),page);
  assert(!/vike_|<script\s+src=|https:\/\/url\/|[?&](?:authToken|access_token)=|\.webstudio\//i.test(body));
  body = body.replaceAll(live+'/assets/', '/assets/').replaceAll(live+'/editeur/media/', '/editeur/media/')
    .replaceAll(live+'/contact#formulaire','/contact#formulaire')
    .replace(/href="\/(bureau|editeur)"/g,'href="/$1/"')
    .replace(/ srcSet="([^"]+)"/gi, (all,val) => new Set(val.split(', ').map(x=>x.split(' ')[0])).size===1 ? '' : all);
  if(page === 'contact'){
    body = body.replace(/<form\b[^>]*>/, tag => tag.replace('action="'+live+'/"','action="/"').replace(' target="_blank"','').replace(' rel="noopener"',''));
    assert(body.includes('action="/"') && body.includes('name="project-contact"') && body.includes('name="privacy-consent"'));
    body = body.replace('Du lundi au samedi, sur rendez-vous', 'Du lundi au samedi, uniquement sur rendez-vous. Dimanche : fermé.');
  }
  for (const m of body.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]);
  for (const [,asset] of body.matchAll(/(?:src|poster)="(\/(?:assets|editeur\/media)\/[^"?]+)"/g))
    assert(fs.existsSync(path.join(dest,'../public',asset)), 'Ressource absente '+asset);
  output.set(page+'.html',body);
}
assert.equal(versions.size,1);
assert.equal(sheets.size,1);
const css = fs.readFileSync(path.join(source,[...sheets][0]),'utf8')
  .replace(/url\(\/assets\/([A-Za-z_0-9.-]+\.woff2)\)/g,(_,font)=>{
    output.set(font,fs.readFileSync(path.join(source,'assets',font)));
    return 'url(./'+font+')';
  });
assert(!css.includes('url(/assets/'), 'Vérifiez les nouvelles ressources du thème');
output.set('theme.css',css);
output.set('version.json',JSON.stringify({project:'Behn J. Productions',version:[...versions][0],pages},null,2)+'\n');
fs.mkdirSync(dest,{recursive:true});
for (const [file,data] of output) fs.writeFileSync(path.join(dest,file),data);
console.log('Webstudio', [...versions][0], pages.length, 'pages importées');
