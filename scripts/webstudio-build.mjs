// Après la compilation habituelle du site, remplacer seulement les neuf vitrines.
// Sans ce module, ou avec BJP_CLASSIC=1, le build historique reste disponible.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
if (process.env.BJP_CLASSIC === '1') process.exit(0);
const read = path => fs.readFileSync(path,'utf8');
const dir='dist/client/', ws='webstudio/';
const meta=JSON.parse(read(ws+'version.json'));
const pages=['index','a-propos','services','sites-web','contact','realisations','systemes-ia','bureau','editeur'];
assert.deepEqual(meta.pages,pages);
const css=read(ws+'theme.css');
const digest=data=>createHash('sha256').update(data).digest('hex').slice(0,12);
const common='assets/bjp-webstudio/';
const sheet=common+'theme-'+digest(css)+'.css';
const logic=read('src/contactSubmission.js')+'\n'+read('scripts/webstudio-form.js');
const js=common+'contact-'+digest(logic)+'.js';
const writes=new Map([[sheet,css],[js,logic]]);
for(const [,font] of css.matchAll(/url\(\.\/([a-zA-Z0-9_.-]+\.woff2)\)/g))
  writes.set(common+font,fs.readFileSync(ws+font));
for(const page of pages){
  const product=['editeur','bureau'].includes(page);
  const file=product?page+'/index.html':page+'.html';
  const old=read(dir+file);
  assert(!old.includes('name="bjp-webstudio"'), 'Lancez un build complet');
  const content=read(ws+page+'.html');
  const form=product || page==='contact'?'':old.match(/<form name="project-contact"[^>]* hidden>[\s\S]*?<\/form>/)?.[0];
  assert.equal(typeof form,'string');
  const head=old.match(/<head[^>]*>([\s\S]*?)<\/head>/i)[1]
    .replace(/<noscript>[\s\S]*?<\/noscript>/g,'')
    .replace(/<script(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/gi,'')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
    .replace(/<link [^>]*(?:stylesheet|modulepreload|preconnect|rel="preload")[^>]*>/gi,'').trim();
  assert(head.includes('rel="canonical" href="https://behnjproductions.ca'));
  assert(!head.includes('/assets/main-'));
  if(product){
    const stripe=html=>[...new Set([...html.matchAll(/https:\/\/buy\.stripe\.com\/[\w-]+/g)].map(m=>m[0]))].sort();
    assert(stripe(old).length && stripe(content).length);
    assert.deepEqual(stripe(content),stripe(old));
  }
  const contact=page==='contact'?'<script type="module" src="/'+js+'"></script>':'';
  const shell='<!doctype html><html lang="fr-CA"><head>'+head
    +'<meta name="bjp-webstudio" content="'+meta.version+'"><link rel="stylesheet" href="/'+sheet+'">'
    +'<style>#root{display:contents}body.w-element{white-space:normal}</style>'+contact+'</head>'
    +'<body class="w-element">'+form+'<div id="root">'+content+'</div></body></html>';
  assert.equal((shell.match(/<h1\b/g)||[]).length,1);
  assert.equal((shell.match(/<form\b/g)||[]).length,product ? 0:1);
  writes.set(file,shell);
}
fs.mkdirSync(dir+common,{recursive:true});
for(const [path,data] of writes)fs.writeFileSync(dir+path,data);
console.log('BJP · Webstudio v'+meta.version+' · '+pages.length+' pages · Netlify');
