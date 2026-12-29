// Contrôle de lecture seule après publication. Aucun script distant n'est exécuté.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setTimeout as pause} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';

const origin = 'https://behnjproductions.ca';
const pages = ['index','a-propos','services','sites-web','contact','realisations','systemes-ia','bureau','editeur'];
const products = ['bureau','editeur'];
const paths = pages.map(page=>page==='index' ? '/' : '/'+page+(products.includes(page)?'/':''));
const read = name=>readFileSync(new URL('../../'+name,import.meta.url),'utf8');
const tags = (html,name)=>html.match(new RegExp('<'+name+'\\b[^>]*>','gi')) ?? [];
const attr = (tag,name)=>tag.match(new RegExp('\\s'+name+'\\s*=\\s*(["\'])(.*?)\\1','i'))?.[2];
const marker = (html,name)=>attr(tags(html,'meta').find(tag=>attr(tag,'name')===name) ?? '','content');
const stripe = html=>[...new Set(tags(html,'a').map(tag=>attr(tag,'href')).filter(url=>url?.startsWith('https://buy.stripe.com/')))].sort();

function checkContact(html) {
  // Netlify peut retirer data-netlify et réécrire le champ caché avec des apostrophes.
  const forms=html.match(/<form\b[^>]*>[\s\S]*?<\/form>/gi) ?? [];
  const form=tags(forms[0] ?? '','form')[0] ?? '';
  assert(forms.length===1 && attr(form,'name')==='project-contact' &&
    attr(form,'method')?.toUpperCase()==='POST' && attr(form,'action')==='/', 'formulaire de contact absent ou modifié');
  const fields=tags(forms[0],'(?:input|select|textarea)');
  const field=name=>fields.find(tag=>attr(tag,'name')===name) ?? '';
  assert(attr(field('form-name'),'value')==='project-contact' && attr(field('form-name'),'type')==='hidden',
    'identifiant du formulaire Netlify absent');
  assert(['name','email','phone','type','date','message','bot-field'].every(name=>field(name)) &&
    attr(field('privacy-consent'),'value')==='accepted','champs de contact incomplets');
  assert(tags(html,'script').some(tag=>/^\/assets\/bjp-webstudio\/contact-[0-9a-f]+\.js$/.test(attr(tag,'src'))),
    'script de contact absent');
}

function checkPage(route,html,meta,links) {
  if (route==='/galerie' || route==='/admin') {
    assert(/\bnoindex\b/i.test(marker(html,'robots')) && /Votre galerie privée/i.test(html) &&
      tags(html,'script').some(tag=>/^\/assets\/main-[\w-]+\.js$/.test(attr(tag,'src'))),
      'page d’entrée des galeries indisponible');
    return;
  }
  const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  assert(marker(head,'bjp-webstudio')===String(meta.version) && marker(head,'bjp-publication')===meta.publication,
    'publication attendue pas encore visible');
  assert(tags(head,'link').some(tag=>attr(tag,'rel')==='canonical' && attr(tag,'href')===origin+route),
    'adresse canonique inattendue');
  if (route==='/contact') checkContact(html);
  if (links.has(route)) assert(isDeepStrictEqual(stripe(html),links.get(route)),'liens Stripe modifiés');
}

async function getHtml(route,fetchImpl,remaining) {
  // Pas de redirection vers un autre site, une API ou une galerie client.
  const signal=AbortSignal.timeout(Math.max(1,Math.min(12_000,remaining)));
  const options={method:'GET',credentials:'omit',redirect:'manual',signal,
    headers:{Accept:'text/html','Cache-Control':'no-cache'}};
  let response=await fetchImpl(origin+route,options);
  if ([301,302,307,308].includes(response.status) && route!=='/') {
    const location=response.headers.get('location');
    await response.body?.cancel();
    const alternative=route.endsWith('/') ? route.slice(0,-1) : route+'/';
    assert(location && new URL(location,origin+route).href===origin+alternative,'redirection refusée');
    response=await fetchImpl(origin+alternative,options);
  }
  if (response.status!==200 || !/^text\/html\b/i.test(response.headers.get('content-type'))) {
    await response.body?.cancel();
    assert.fail('réponse HTML indisponible (HTTP '+response.status+')');
  }
  return response.text();
}

export async function verifyLive({
  meta=JSON.parse(read('webstudio/version.json')), fetchImpl=fetch,
  now=Date.now, sleep=pause, log=console.log
}={}) {
  assert(isDeepStrictEqual([...meta.pages].sort(),[...pages].sort()),'liste des pages inattendue');
  assert(/^\d+$/.test(String(meta.version)) && typeof meta.publication==='string' && /^[a-f0-9]{16}$/.test(meta.publication),'version ou marqueur de publication invalide');
  const links=new Map(products.map(page=>['/'+page+'/',stripe(read('public/'+page+'/index.html'))]));
  assert([...links.values()].every(list=>list.length>0),'liens Stripe de référence absents');
  const deadline=now()+300_000;
  async function verify(route) {
    try {
      const html=await getHtml(route,fetchImpl,deadline-now());
      checkPage(route,html,meta,links);
    } catch(error) {
      // Ne pas inclure dans les logs le HTML, les liens de paiement ou les en-têtes.
      return route+' — '+(error instanceof assert.AssertionError ? error.message : 'lecture impossible');
    }
  }
  let reason;
  do {
    // Éviter de relire le site entier pendant que Netlify construit encore la nouvelle version.
    reason=await verify('/');
    if (!reason && now()<deadline) {
      const results=await Promise.all([...paths.slice(1),'/galerie','/admin'].map(verify));
      reason=results.filter(Boolean).join(', ');
      if (!reason) {
        log('BJP · Webstudio v'+meta.version+' · 9 pages, formulaire, liens Stripe et entrées des galeries vérifiés.');
        return;
      }
    }
    const remaining=deadline-now();
    if (remaining<=0) break;
    log('En attente du déploiement · '+reason);
    await sleep(Math.min(15_000,remaining));
  } while (now()<deadline);
  throw new Error('Publication non confirmée dans les cinq minutes · '+(reason || 'délai dépassé'));
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  verifyLive().catch(error=>{console.error(error.message);process.exitCode=1;});
}
