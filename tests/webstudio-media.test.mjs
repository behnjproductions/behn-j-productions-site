import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

// Aucun import ni build dans le dépôt, même en cas d'échec.
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lOEAAAAASUVORK5CYII=', 'base64');
const hash = bytes=>createHash('sha256').update(bytes).digest('hex');
const pages=['index','a-propos','services','sites-web','contact','realisations','systemes-ia','bureau','editeur'];
function fixture(t){
  const base=fs.mkdtempSync(path.join(tmpdir(),'bjp-ssg-test-'));
  t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
  const file=name=>path.join(base,name);
  const put=(name,data)=>{
    fs.mkdirSync(path.dirname(file(name)),{recursive:true});
    fs.writeFileSync(file(name),data);
  };
  const text=name=>fs.readFileSync(file(name),'utf8');
  const run=(operation,ok=true)=>{
    const args=operation==='import'?['scripts/webstudio-import.mjs','ssg']:['scripts/webstudio-build.mjs'];
    const result=spawnSync(process.execPath,args,{cwd:base,encoding:'utf8',env:{...process.env,BJP_CLASSIC:'0'}});
    assert.equal(result.status,ok ? 0 : 1,result.stderr);
    return result.stderr;
  };
  for(const op of ['import','build']) put('scripts/webstudio-'+op+'.mjs',fs.readFileSync(new URL('../scripts/webstudio-'+op+'.mjs',import.meta.url)));
  put('scripts/webstudio-form.js','');
  put('src/contactSubmission.js','');
  put('ssg/assets/static/main.css','body{color:green}');
  put('public/assets/logo.png',pixel);
  put('dist/client/assets/logo.png',pixel);
  for(const page of pages){
    const product=['bureau','editeur'].includes(page);
    const payment=product?'<a href="https://buy.stripe.com/example">Lien</a>':'';
    const form='<form name="project-contact" action="/" hidden><input name="privacy-consent"></form>';
    put('dist/client/'+(product?page+'/index':page)+'.html',
      '<head><link rel="canonical" href="https://behnjproductions.ca/"></head><body>'+payment+form+'</body>');
    put('ssg/'+(page==='index'?'':page+'/')+'index.html',
      '<html data-ws-project="e228b60f-dc06-4759-a117-9d8515c3bb41" data-ws-version="43">'+
      '<head><link rel="stylesheet" href="/assets/static/main.css"></head><body class="w-element">'+
      '<main><h1>Page</h1>'+payment+(page==='contact'?form:'')+'<script>void 0</script></main>'+
      '<script id="vike_pageContext">{"private":"context"}</script></body></html>');
  }
  const inject=markup=>put('ssg/index.html',text('ssg/index.html').replace('</main>',markup+'</main>'));
  return {put,text,run,inject,file};
}

test('Webstudio · images, srcset, CSS, polices et collision avec public',t=>{
  const {put,text,file,run,inject}=fixture(t);
  const font=Buffer.from('wOF2-test');
  const modified=Buffer.concat([pixel,Buffer.from('updated')]);
  const logo=hash(modified)+'.png', photo=hash(pixel)+'.png', police=hash(font)+'.woff2';
  const prefix='/assets/bjp-webstudio/media/';
  put('ssg/assets/photo.png',pixel);
  put('ssg/assets/logo.png',modified);
  put('ssg/assets/new.woff2',font);
  put('ssg/assets/unused.png',Buffer.concat([pixel,Buffer.from('unused')]));
  put('ssg/assets/static/main.css','@font-face{src:url("/assets/new.woff2")}body{background:url(../photo.png);color:orange}');
  inject('<picture><source srcSet="/assets/photo.png 1x, /assets/logo.png 2x">'+
    '<img src="/assets/logo.png" srcSet="/assets/logo.png 16w, /assets/logo.png 24w"></picture>'+
    '<div style="background:url(&quot;/assets/photo.png&quot;)"></div>');
  run('import');
  const expected=[logo,photo,police].sort();
  assert.deepEqual(fs.readdirSync(file('webstudio/media')).sort(),expected);
  const home=text('webstudio/index.html');
  assert(!home.includes('vike_pageContext') && !home.includes('private'));
  assert(home.includes('srcSet="'+prefix+photo+' 1x, '+prefix+logo+' 2x"'));
  assert(home.includes('<img src="'+prefix+logo+'">'));
  assert(home.includes('url(&quot;'+prefix+photo+'&quot;)'));
  assert(text('webstudio/theme.css').includes('url("'+prefix+police+'")'));
  assert(text('webstudio/theme.css').includes('url('+prefix+photo+');color:orange'));
  put('webstudio/media/unreferenced.txt','unused');
  run('build');
  assert.deepEqual(fs.readdirSync(file('dist/client'+prefix)).sort(),expected);
  for(const place of ['public','dist/client'])assert.deepEqual(fs.readFileSync(file(place+'/assets/logo.png')),pixel);
  assert(text('dist/client/index.html').includes(prefix+logo));
  put('ssg/assets/logo.png',pixel);
  put('ssg/assets/static/main.css','body{color:red}');
  run('import');
  assert(text('webstudio/index.html').includes('src="/assets/logo.png"'));
  assert.deepEqual(fs.readdirSync(file('webstudio/media')).sort(),[photo,'unreferenced.txt'].sort());
});

test('Webstudio · refus des fichiers absents, actifs, privés ou hors export',t=>{
  const {put,file,inject,run}=fixture(t);
  inject('<img src="/assets/photo.png">');
  assert.match(run('import',false),/Ressource absente/);
  put('ssg/assets/photo.png','<!doctype html>');
  assert.match(run('import',false),/Format de média/);
  fs.unlinkSync(file('ssg/assets/photo.png'));
  fs.symlinkSync(file('public/assets/logo.png'),file('ssg/assets/photo.png'));
  assert.match(run('import',false),/Fichier Webstudio non autorisé/);
  fs.unlinkSync(file('ssg/assets/photo.png'));
  put('ssg/assets/photo.png',pixel);
  put('ssg/assets/static/main.css','a{background:url(/assets/photo.png?access_token=fake)}');
  assert.match(run('import',false),/Contenu privé/);
  put('ssg/assets/static/main.css','body{}');
  inject('<img src="/assets/../../outside.png">');
  assert.match(run('import',false),/Chemin de média/);
  assert(!fs.existsSync(file('webstudio')));
});

test('Webstudio · arrêt avant le remplacement des pages en cas de média modifié',t=>{
  const {put,text,inject,run}=fixture(t);
  const old=text('dist/client/index.html');
  inject('<img src="/assets/photo.png">');
  put('ssg/assets/photo.png',pixel);
  run('import');
  put('webstudio/media/'+hash(pixel)+'.png','changed');
  assert.match(run('build',false),/Média modifié/);
  assert.equal(text('dist/client/index.html'),old);
});
