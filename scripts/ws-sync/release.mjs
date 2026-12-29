import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export const projectId = 'e228b60f-dc06-4759-a117-9d8515c3bb41';
export const domain = 'behn-j-productions-u7e6o';
export const pages = ['index','a-propos','services','sites-web','contact','realisations','systemes-ia','bureau','editeur'];
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
// Le bouton Publish envoie la vitrine au sous-domaine Webstudio de BJP en « staging ».
function target(job) {
  if (!Array.isArray(job.domains)) return false;
  if (job.target === 'staging') return job.domains.length === 1 && job.domains[0] === domain;
  return job.target === 'production' && job.domains.includes(domain);
}
export const marker = id => createHash('sha256').update(id).digest('hex').slice(0,16);

export function connection(link) {
  let u;
  try { u = new URL(link.trim()); } catch { throw Error('Lien de lecture Webstudio absent ou invalide'); }
  const origin = 'https://apps.webstudio.is';
  const valid = u.origin === 'https://p-'+projectId+'.apps.webstudio.is' ||
    (u.origin === origin && u.pathname === '/builder/'+projectId);
  const token = u.searchParams.get('authToken');
  assert(valid && !u.username && !u.password && token && !/\s/.test(token),'Le lien ne désigne pas le projet BJP');
  return { origin, token };
}

// Le numéro de session par défaut est celui du brouillon. Ne jamais le sélectionner.
export function candidate(list, current) {
  assert(Array.isArray(list) && Number.isSafeInteger(+current.version) && +current.version >= 32);
  const job = list.filter(target).sort((a,b)=>b.version-a.version)[0];
  if (!job) return null;
  assert(uuid.test(job.id) && job.id===job.jobId && Number.isSafeInteger(job.version));
  // La version 32 a déjà été mise en ligne manuellement. Premier raccord une seule fois.
  if (job.version < +current.version || (job.version === +current.version &&
      (job.version !== 32 || current.publication))) return null;
  return {id:job.id,version:job.version,target:job.target};
}

export function completed(job, status) {
  assert(status.id===job.id && status.version===job.version &&
    status.target===job.target && target(status),'Publication incohérente');
  return status.status==='success' && Number.isFinite(Date.parse(status.completedAt));
}

export function validateSnapshot(job, data) {
  const b=data.build;
  assert(data.projectDomain===domain && b.projectId===projectId && b.id===job.id &&
    b.version===job.version && b.deployment?.destination==='saas' &&
    b.deployment.target===job.target && target(b.deployment),
    'Publication incorrecte ou non confirmée');
  const routes=b.pages.pages.map(p=>p.path);
  for(const page of pages) assert(routes.includes(page==='index'?'':'/'+page),'Page manquante : '+page);
  assert(!b.resources?.length && !b.dataSources?.length &&
    b.instances.every(([,item])=>['Image','HtmlEmbed','ws:element'].includes(item.component)),
    'Un nouveau composant dynamique nécessite une vérification');
}

export function allowedFile(path) {
  return ['webstudio/version.json','webstudio/theme.css',...pages.map(p=>'webstudio/'+p+'.html')].includes(path)
    || /^webstudio\/media\/[0-9a-f]{64}\.(?:jpe?g|png|webp|gif|avif|woff2?|ttf|otf)$/.test(path);
}
