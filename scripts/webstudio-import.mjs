// Import uniquement depuis le répertoire dist/client d'un export SSG déjà compilé.
// L'export complet, les identifiants Webstudio et l'environnement ne sont jamais copiés.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const source = process.argv[2];
assert(source && fs.existsSync(path.join(source,'sites-web/index.html')), 'Indiquez le dist/client de Webstudio');
const dest = fileURLToPath(new URL('../webstudio',import.meta.url));
const existing = fs.lstatSync(dest,{throwIfNoEntry:false});
if (existing) assert(existing.isDirectory(),'Répertoire Webstudio invalide');
const pages = ['index','a-propos','services','sites-web','contact','realisations','systemes-ia','bureau','editeur'];
const output = new Map();
const versions = new Set();
let sheets;
const pathToHtml = p => p === 'index' ? 'index.html' : p + '/index.html';
const live = 'https://behnjproductions.ca';
const publicDir = path.join(dest,'../public');
const mediaDir = path.join(dest,'media');
const mediaUrl = '/assets/bjp-webstudio/media/';
const sha = data => createHash('sha256').update(data).digest('hex');
const safeFile = (root,name) => {
  const base = fs.realpathSync(root);
  const file = path.resolve(base,name);
  assert(file.startsWith(base+path.sep) && fs.realpathSync(file) === file && fs.statSync(file).isFile(),
    'Fichier Webstudio non autorisé');
  return file;
};
const read = (root,name,encoding) => fs.readFileSync(safeFile(root,name),encoding);
const verifyText = text => assert(!/vike_|https:\/\/url\/|(?:authToken|access_token|x-auth-token|api[_-]?key|serviceToken)["']?\s*[:=]|\.webstudio\/|\.apps\.webstudio\.is/i.test(text),
  'Contenu privé ou dépendant du moteur Webstudio');
// Un fichier HTML, un SVG actif ou un script renommé ne doit pas devenir un média.
function checkType(data,ext) {
  const sig = data.toString('latin1',0,12);
  const valid = {
    jpg: sig.startsWith('\xff\xd8\xff'), jpeg: sig.startsWith('\xff\xd8\xff'),
    png: sig.startsWith('\x89PNG\r\n\x1a\n'), gif: /^GIF8[79]a/.test(sig),
    webp: sig.startsWith('RIFF') && sig.slice(8)==='WEBP',
    avif: /^ftypavi[fs]$/.test(sig.slice(4)),
    woff2: sig.startsWith('wOF2'), woff: sig.startsWith('wOFF'),
    otf: sig.startsWith('OTTO'), ttf: sig.startsWith('\0\x01\0\0')
  };
  assert(Object.hasOwn(valid,ext) && valid[ext], 'Format de média Webstudio non autorisé ou invalide');
}
const mapped = new Map();
function mapMedia(raw, sheet) {
  // Les feuilles sont servies depuis /assets/static/ dans le SSG.
  let url = raw.startsWith(live+'/') ? raw.slice(live.length) : raw;
  if (url.startsWith('#') || /^(?:https:|data:|\/\/)/i.test(url)) return raw;
  if (sheet && !url.startsWith('/')) {
    const parsed = new URL(url,live+sheet);
    url = parsed.pathname+parsed.search+parsed.hash;
    assert(url.startsWith('/assets/'),'Référence CSS hors export');
  }
  if (!/^\/(?:assets|editeur\/media)\//.test(url)) return raw;
  const [file] = url.split(/[?#]/);
  const suffix = url.slice(file.length);
  const name = file.slice(1);
  assert(/^(?:[A-Za-z0-9_-]+\/)+[A-Za-z0-9_-][\w.-]*$/.test(name), 'Chemin de média Webstudio non autorisé');
  if (mapped.has(name)) return mapped.get(name)+suffix;
  const local = fs.existsSync(path.join(publicDir,name)) && safeFile(publicDir,name);
  if (!fs.existsSync(path.join(source,name)) || file.startsWith('/editeur/media/')) {
    assert(local, 'Ressource absente '+file);
    return url;
  }
  const data = read(source,name);
  const ext = path.extname(name).slice(1).toLowerCase();
  checkType(data,ext);
  let target = file;
  if (!local || !data.equals(fs.readFileSync(local))) {
    const font = path.basename(name);
    // Les polices historiques restent à leur URL si leurs octets sont identiques.
    if (sheet && ext==='woff2' && fs.existsSync(path.join(dest,font)) && data.equals(read(dest,font))) {
      return './'+font+suffix;
    }
    const hashName = sha(data)+'.'+ext;
    output.set('media/'+hashName,data);
    target = mediaUrl+hashName;
  }
  mapped.set(name,target);
  return target+suffix;
}
function rewriteCss(text,sheet) {
  return text.replace(/\burl\(\s*(["']|&quot;)?([^"'()\s]+?)\1\s*\)/gi,
    (all,quote='',url) => {
      const replacement = mapMedia(url,sheet);
      return replacement===url ? all : 'url('+quote+replacement+quote+')';
    });
}
function rewriteMedia(body) {
  return body.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[a-z][^>]*>/gi,tag=>{
    if (/^<script\b/i.test(tag)) return tag;
    if (/^<style\b/i.test(tag)) return rewriteCss(tag);
    const fallback = tag.match(/\ssrc=["']([^"']+)["']/i)?.[1];
    return tag.replace(/(\s(srcset|src|poster|href|style)=)(["'])(.*?)\3/gis,(all,prefix,key,q,value)=>{
      let next;
      if (key.toLowerCase()==='style') next = rewriteCss(value);
      else if (key.toLowerCase()==='srcset') {
        if (/data:/i.test(value)) return all;
        const variants = value.split(',').map(candidate=>candidate.trim().split(/\s+/)[0]);
        if (fallback && variants.every(url=>url===fallback)) return '';
        next = value.replace(/(^|,\s*)([^\s,]+)/g,(_,p,url)=>p+mapMedia(url));
      } else next = mapMedia(value);
      return prefix+q+next+q;
    });
  });
}
for (const page of pages) {
  const raw = read(source,pathToHtml(page),'utf8');
  assert(raw.includes('data-ws-project="e228b60f-dc06-4759-a117-9d8515c3bb41"'));
  versions.add(raw.match(/data-ws-version="(\d+)"/)[1]);
  const styles = [...raw.matchAll(/<link rel="stylesheet"[^>]*href="(\/assets\/static\/[a-zA-Z0-9_.-]+\.css)"/g)].map(m=>m[1]);
  assert(styles.length, 'Feuille de style Webstudio manquante');
  sheets ??= styles;
  assert.deepEqual(styles,sheets,'Feuilles de style distinctes entre les pages');
  // Ces neuf pages utilisent uniquement le HTML, les images, les liens et les scripts intégrés.
  // Conserver les scripts d'animation et retirer l'amorçage Vike, incompatible avec le gabarit Netlify.
  let body = raw.match(/<body class="w-element">([\s\S]*?)<script id="vike_pageContext"/)?.[1];
  assert(body && body.includes('<main') && body.includes('<script>') && body.includes('<h1'),page);
  verifyText(body);
  assert(!/<script\b[^>]*\ssrc\s*=/i.test(body));
  body = body.replaceAll(live+'/assets/', '/assets/').replaceAll(live+'/editeur/media/', '/editeur/media/')
    .replaceAll(live+'/contact#formulaire','/contact#formulaire')
    .replace(/href="\/(bureau|editeur)"/g,'href="/$1/"');
  body = rewriteMedia(body);
  if(page === 'contact'){
    body = body.replace(/<form\b[^>]*>/, tag => tag.replace('action="'+live+'/"','action="/"').replace(' target="_blank"','').replace(' rel="noopener"',''));
    assert(body.includes('action="/"') && body.includes('name="project-contact"') && body.includes('name="privacy-consent"'));
    body = body.replace('Du lundi au samedi, sur rendez-vous', 'Du lundi au samedi, uniquement sur rendez-vous. Dimanche : fermé.');
  }
  for (const m of body.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]);
  output.set(page+'.html',body);
}
assert.equal(versions.size,1);
const css = sheets.map(sheet=>{
  const text = read(source,sheet.slice(1),'utf8');
  verifyText(text);
  return rewriteCss(text,sheet);
}).join('\n');
output.set('theme.css',css);
output.set('version.json',JSON.stringify({project:'Behn J. Productions',version:[...versions][0],pages},null,2)+'\n');
fs.mkdirSync(dest,{recursive:true});
if (fs.existsSync(mediaDir)) assert(fs.lstatSync(mediaDir).isDirectory());
if ([...output.keys()].some(name=>name.startsWith('media/'))) fs.mkdirSync(mediaDir,{recursive:true});
for (const [file,data] of output) {
  const destination = path.join(dest,file);
  const previous = fs.lstatSync(destination,{throwIfNoEntry:false});
  if (previous) assert(previous.isFile() && previous.nlink===1);
  fs.writeFileSync(destination,data);
}
// Retirer uniquement nos fichiers générés dont le contenu correspond toujours au nom.
if (fs.existsSync(mediaDir)) for (const file of fs.readdirSync(mediaDir)) {
  if (!/^[a-f0-9]{64}\.(?:jpe?g|png|webp|gif|avif|woff2?|ttf|otf)$/.test(file) || output.has('media/'+file)) continue;
  if (sha(read(mediaDir,file)) === file.split('.')[0]) fs.unlinkSync(path.join(mediaDir,file));
}
console.log('Webstudio', [...versions][0], pages.length, 'pages importées');
