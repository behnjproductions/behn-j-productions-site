import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyLive} from '../scripts/ws-sync/verify-live.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const meta={...JSON.parse(read('webstudio/version.json')),publication:'1234567890abcdef'};
const origin='https://behnjproductions.ca';
const routes=['/','/a-propos','/services','/sites-web','/contact','/realisations','/systemes-ia','/bureau/','/editeur/','/galerie','/admin'];
const responses=new Map();
for(const route of routes){
  let body='';
  if(route==='/contact') body=read('webstudio/contact.html').replace('data-netlify="true"','')
    .replaceAll('"',"'")+"<script src='/assets/bjp-webstudio/contact-abc123.js'></script>";
  if(['/editeur/','/bureau/'].includes(route)) body=read('webstudio'+route.slice(0,-1)+'.html');
  responses.set(route,route==='/galerie'||route==='/admin' ?
    read('galerie.html').replace('/src/main.jsx','/assets/main-test.js') :
    '<head><meta name="bjp-webstudio" content="'+meta.version+'">'+
    '<meta name="bjp-publication" content="'+meta.publication+'">'+
    '<link rel="canonical" href="'+origin+route+'"></head><body>'+body+'</body>');
}
function mock(change=()=>{}) {
  let elapsed=0;
  const calls=[];
  const run=()=>verifyLive({
    meta,log:()=>{},now:()=>elapsed,sleep:async ms=>{elapsed+=ms;},
    fetchImpl:async (url,options)=>{
      const route=url.slice(origin.length);
      calls.push({route,url,options});
      const original=responses.get(route);
      const result=change(route,original,elapsed)??original;
      return result instanceof Response ? result : new Response(result,{headers:{'Content-Type':'text/html; charset=utf-8'}});
    }
  });
  return {run,calls,elapsed:()=>elapsed};
}
test('Publication · 9 pages et 2 entrées publiques, exclusivement en lecture',async ()=>{
  const check=mock();
  await check.run();
  assert.deepEqual(check.calls.map(c=>c.route),routes);
  for(const {url,route,options} of check.calls){
    assert.equal(url,origin+route);
    assert.equal(options.method,'GET');
    assert.equal(options.redirect,'manual');
    assert.equal(options.credentials,'omit');
    assert(options.signal instanceof AbortSignal);
  }
  assert.equal(check.elapsed(),0);
});
test('Publication · attendre le bon marqueur même quand le numéro de version est identique',async ()=>{
  const check=mock((route,body,time)=>{
    if(route==='/' && !time) return new Response('',{status:503});
    if(route==='/services' && time<30_000) return body.replace(meta.publication,'0000000000000000');
  });
  await check.run();
  assert.equal(check.elapsed(),30_000);
  assert.equal(check.calls.filter(c=>c.route==='/').length,3);
});
test('Publication · refuser une redirection vers les données privées',async ()=>{
  const check=mock(route=>route==='/admin'?new Response(null,{status:302,headers:{location:'/api/private'}}):undefined);
  await assert.rejects(check.run(),/admin.*redirection refusée/);
  assert(check.calls.every(c=>routes.includes(c.route)));
  assert.equal(check.elapsed(),300_000);
});
test('Publication · arrêter après cinq minutes si le formulaire, les paiements ou la galerie changent',async ()=>{
  const check=mock((route,html)=>{
    if(route==='/contact') return html.replaceAll('form-name','invalid');
    if(route==='/bureau/') return html.replaceAll('buy.stripe.com','example.org');
    if(route==='/galerie') return html.replace('noindex','index');
  });
  await assert.rejects(check.run(),/contact.*Netlify.*bureau.*Stripe.*galerie/);
  assert.equal(check.elapsed(),300_000);
});
test('Publication · refuser les métadonnées invalides avant toute requête',async ()=>{
  let requests=0;
  await assert.rejects(verifyLive({meta:{...meta,publication:''},fetchImpl:async()=>{requests++}}),/invalide/);
  assert.equal(requests,0);
});
