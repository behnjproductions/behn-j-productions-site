// Étape privée : seul le client officiel reçoit la clé. Aucun journal ou export brut dans Git.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {projectId,connection,candidate,completed,validateSnapshot} from './release.mjs';

process.umask(0o077);
const cli=fileURLToPath(new URL('./cli/node_modules/webstudio/bin.js',import.meta.url));
const conf=connection(process.env.WEBSTUDIO_BJP_READER);
delete process.env.WEBSTUDIO_BJP_READER;
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const current=read('webstudio/version.json');
const base=process.env.RUNNER_TEMP || tmpdir();
const dir=fs.mkdtempSync(join(base,'bjp-export-'));
const auth=fs.mkdtempSync(join(base,'bjp-reader-'));
let keep=false;
function run(args, json=true) {
  const op=args.slice(0,args[0]==='publish'?2:1).join(' ');
  const p=spawnSync(process.execPath,[cli,...args,...(json?['--json']:[])],
    {cwd:dir,timeout:110000,encoding:'utf8',maxBuffer:8*1024*1024,
     env:{HOME:dir,PATH:process.env.PATH,CI:'true',WEBSTUDIO_CONFIG_DIR:auth}});
  // Certaines erreurs du serveur peuvent contenir le lien d'authentification.
  if(p.status!==0) throw Error('Webstudio : échec de '+op+' (vérifier accès et disponibilité)');
  if(!json) return;
  let doc;
  try { doc=JSON.parse(p.stdout); } catch { throw Error('Réponse Webstudio illisible : '+op); }
  assert(doc.ok && doc.meta?.projectId===projectId && doc.data,'Projet ou connexion non confirmé');
  return doc.data;
}
function fetchLatest() {
  fs.mkdirSync(join(dir,'.webstudio'));
  fs.writeFileSync(join(dir,'.webstudio/config.json'),JSON.stringify({projectId}));
  fs.writeFileSync(join(auth,'webstudio-config.json'),JSON.stringify({[projectId]:conf}),{mode:0o600});
  const list=run(['publish','list','--verbose','--limit','20']);
  const job=candidate(list.publishes,current);
  if(!job) { console.log('Site à jour · v'+current.version); return; }
  if(!completed(job,run(['publish','status','--job',job.id]))) {
    console.log('Publication non terminée ou en échec. Site inchangé.'); return;
  }
  const permits=run(['permissions']);
  assert(permits.canView && permits.canUseApi && !permits.canEdit && !permits.canAdmin &&
    !permits.canOwn && !permits.canPublish && !permits.canPublishProjectDomain &&
    !permits.canPublishCustomDomains,'Un accès de lecture seule avec API est requis.');
  run(['sync','--buildId',job.id],false);
  const bundle=read(join(dir,'.webstudio/data.json'));
  validateSnapshot(job,bundle);
  assert(!JSON.stringify(bundle).includes(conf.token),'La clé ne doit pas figurer dans le contenu');
  fs.writeFileSync(join(dir,'release.json'),JSON.stringify(job));
  console.log('Webstudio · publication confirmée v'+job.version);
  assert(process.env.GITHUB_OUTPUT && !/[\r\n]/.test(dir));
  fs.appendFileSync(process.env.GITHUB_OUTPUT,'dir='+dir+'\nversion='+job.version+'\n');
  keep=true;
}
try { fetchLatest(); }
finally {
  fs.rmSync(auth,{recursive:true,force:true});
  if(!keep) fs.rmSync(dir,{recursive:true,force:true});
}
