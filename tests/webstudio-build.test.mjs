import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync } from 'node:fs';

const base = new URL('../dist/client/',import.meta.url);
const read = file => readFileSync(new URL(file,base),'utf8');
const paths = ['/','/realisations','/services','/sites-web','/contact','/a-propos','/systemes-ia','/editeur/','/bureau/'];
const pages = new Map(paths.map(path=>[path,read(path.endsWith('/')?path.slice(1)+'index.html':path.slice(1)+'.html')]));
const links = html => [...html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)].map(m=>m[1]);
const active=read('index.html').includes('name="bjp-webstudio"');
test('BJP · les neuf pages et leurs ressources sont prêtes', {skip:!active},()=>{
  for(const [path,html] of pages){
    assert.match(html,/name="bjp-webstudio"/);
    assert(html.includes('rel="canonical" href="https://behnjproductions.ca'+path+'"'));
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    assert.doesNotMatch(html,/vike_pageContext|https:\/\/url\/|127\.0\.0\.1|\.wstd\.io|\.apps\.webstudio\.is/);
    for(const [,file] of html.matchAll(/(?:src|poster|href)="(\/(?:assets|editeur\/media)\/[^"?#]+)/g)){
      assert(existsSync(new URL(file.slice(1),base)),path+' → '+file);
    }
    for(const href of links(html)){
      const url=new URL(href,'https://behnjproductions.ca'+path);
      if(url.origin!=='https://behnjproductions.ca')continue;
      const target=pages.get(url.pathname);
      assert(target,path+' → '+href);
      if(url.hash)assert(target.includes('id="'+url.hash.slice(1)+'"'),path+' → '+href);
    }
    for(const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(script);
  }
});
test('BJP · contrat Netlify et galerie', {skip:!active},()=>{
  let html=pages.get('/contact');
  assert(html.includes('value="Question sur ma galerie"') && html.includes('id="formulaire"'));
  const form=html.match(/<form\b[^>]*>[\s\S]*?<\/form>/g);
  assert.equal(form.length,1);
  for(const attr of ['name="project-contact"','method="POST"','action="/"','netlify-honeypot="bot-field"','data-netlify="true"','value="accepted"'])
    assert(form[0].includes(attr),attr);
  for(const field of ['form-name','name','email','phone','date','type','message','bot-field','privacy-consent'])
    assert(form[0].includes('name="'+field+'"'),field);
  const routes=read('_redirects').split('\n').filter(l=>l.startsWith('/'));
  assert.match(routes[0],/^\/api\/\*\s+https:\/\/bjp-galeries\.behnjedy\.workers\.dev\/api\/:splat\s+200/);
  assert.equal(routes.filter(l=>l.includes('galerie.html')).length,4);
  assert(routes.some(r=>/^\/boutique\s+\/\s+301$/.test(r)));
  assert.match(routes.at(-1),/^\/\* \/404.html 404/);
});
test('BJP · liens de paiement et offres en ligne', {skip:!active},()=>{
  for(const p of ['bureau','editeur']){
    const old=readFileSync(new URL('../public/'+p+'/index.html',import.meta.url),'utf8');
    const stripe=html=>[...new Set(links(html).filter(h=>h.startsWith('https://buy.stripe.com/')))].sort();
    assert(stripe(old).length>0);assert.deepEqual(stripe(pages.get('/'+p+'/')),stripe(old));
  }
  // Valider les montants lus par le calculateur, sans figer les tarifs du site.
  const offers=pages.get('/sites-web');
  for(const [kind,count] of [['prix',4],['extra',1]]){
    const amounts=[...offers.matchAll(/<[^>]+ data-web-(prix|extra)="true"[^>]*>([^<]+)</g)].filter(m=>m[1]===kind);
    assert.equal(amounts.length,count);
    for(const m of amounts) assert.match(m[2],/^\+?\s*\d[\d\s]*\s*\$$/);
  }
});
