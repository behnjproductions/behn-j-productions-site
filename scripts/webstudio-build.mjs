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
assert(/^\d+$/.test(meta.version));
if(meta.publication !== undefined) assert(/^[a-f0-9]{16}$/.test(meta.publication));
const publication=meta.publication?'<meta name="bjp-publication" content="'+meta.publication+'">':'';
const css=read(ws+'theme.css');
const sha=data=>createHash('sha256').update(data).digest('hex');
const digest=data=>sha(data).slice(0,12);
const common='assets/bjp-webstudio/';
const sheet=common+'theme-'+digest(css)+'.css';
const logic=read('src/contactSubmission.js')+'\n'+read('scripts/webstudio-form.js');
const js=common+'contact-'+digest(logic)+'.js';
const writes=new Map([[sheet,css],[js,logic]]);
for(const [,font] of css.matchAll(/url\(\s*["']?\.\/([a-zA-Z0-9_.-]+\.woff2)(?:[?#][^"')\s]*)?["']?\s*\)/gi))
  writes.set(common+font,fs.readFileSync(ws+font));
// Copier uniquement les médias référencés par cette publication, jamais le dossier d'export.
function addMedia(text){
  for(const [,file] of text.matchAll(/\/assets\/bjp-webstudio\/media\/([^\s"'()?#,&]+)/g)){
    assert(/^[a-f0-9]{64}\.(?:jpe?g|png|webp|gif|avif|woff2?|ttf|otf)$/.test(file),'Nom de média invalide');
    const relative='media/'+file;
    if(writes.has(common+relative))continue;
    assert(fs.lstatSync(ws+'media').isDirectory() && fs.lstatSync(ws+relative).isFile());
    const data=fs.readFileSync(ws+relative);
    assert.equal(sha(data),file.split('.')[0],'Média modifié depuis son importation');
    writes.set(common+relative,data);
  }
}
addMedia(css);
for(const page of pages){
  const product=['editeur','bureau'].includes(page);
  const file=product?page+'/index.html':page+'.html';
  const old=read(dir+file);
  assert(!old.includes('name="bjp-webstudio"'), 'Lancez un build complet');
  const content=read(ws+page+'.html');
  addMedia(content);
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
    +'<meta name="bjp-webstudio" content="'+meta.version+'">'+publication+'<link rel="stylesheet" href="/'+sheet+'">'
    +'<style>#root{display:contents}body.w-element{white-space:normal}</style>'+contact+'</head>'
    +'<body class="w-element">'+form+'<div id="root">'+content+'</div></body></html>';
  assert.equal((shell.match(/<h1\b/g)||[]).length,1);
  assert.equal((shell.match(/<form\b/g)||[]).length,product ? 0:1);
  writes.set(file,shell);
}
const hasMedia=[...writes.keys()].some(file=>file.startsWith(common+'media/'));
for(const folder of ['assets',common.slice(0,-1),...(hasMedia?[common+'media']:[])]){
  const current=fs.lstatSync(dir+folder,{throwIfNoEntry:false});
  if(current) assert(current.isDirectory(),'Dossier de ressources invalide');
  else fs.mkdirSync(dir+folder);
}
for(const [file,data] of writes) if(file.startsWith(common+'media/')){
  const previous=fs.lstatSync(dir+file,{throwIfNoEntry:false});
  if(previous){
    assert(previous.isFile() && fs.readFileSync(dir+file).equals(data),'Collision sur un média du site');
    writes.delete(file);
  }
}
for(const [path,data] of writes)fs.writeFileSync(dir+path,data);
console.log('BJP · Webstudio v'+meta.version+' · '+pages.length+' pages · Netlify');
