// Générer en dehors du dépôt et sans aucune clé de publication ou d'édition.
import fs from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {validateSnapshot,pages,marker} from './release.mjs';

const dir=resolve(process.env.WS_EXPORT);
assert(dirname(dir)===fs.realpathSync(process.env.RUNNER_TEMP) &&
       dir===fs.realpathSync(dir) && /\/bjp-export-[A-Za-z0-9]+$/.test(dir));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const job=read(join(dir,'release.json'));
const run=(cmd,args,cwd=dir)=>{
  try {
    execFileSync(cmd,args,{cwd,timeout:180000,maxBuffer:16*1024*1024,stdio:'pipe',
      env:{HOME:dir,PATH:process.env.PATH,CI:'true',WEBSTUDIO_CONFIG_DIR:join(dir,'empty-config')}});
  } catch {
    throw Error('Échec de l’étape '+cmd+' '+args.slice(0,2).join(' ')+'. Export ignoré.');
  }
};
validateSnapshot(job,read(join(dir,'.webstudio/data.json')));
const tools=resolve('scripts/ws-sync');
const before=read('webstudio/version.json');
assert(job.version>Number(before.version) || (job.version===32 && before.version==='32' && !before.publication));
const old=pages.map(page=>fs.readFileSync('webstudio/'+page+'.html','utf8'));
run(process.execPath,[join(tools,'cli/node_modules/webstudio/bin.js'),'build','--template','ssg']);
assert.deepEqual(read(join(dir,'package.json')),read(join(tools,'ssg/package.json')),'Modèle SSG inattendu');
fs.copyFileSync(join(tools,'ssg/package-lock.json'),join(dir,'package-lock.json'));
run('npm',['ci','--ignore-scripts','--no-audit','--no-fund']);
run('npm',['run','build']);
run(process.execPath,['scripts/webstudio-import.mjs',join(dir,'dist/client')],process.cwd());
const result=read('webstudio/version.json');
assert.deepEqual(result.pages,pages);
assert.equal(result.version,String(job.version));
const scripts=html=>Array.from(html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi),m=>m[0]);
for(const [i,page] of pages.entries()) {
  const html=fs.readFileSync('webstudio/'+page+'.html','utf8');
  if(job.version===Number(before.version)) assert(old[i]===html,'Contenu différent pour la même version');
  // Les changements de code actif ou de paiement sont à contrôler séparément des éditions visuelles.
  const original=scripts(old[i]), next=scripts(html);
  assert(next.length===original.length && next.every((code,n)=>code===original[n]),'Script modifié : '+page);
  assert(!/<(?:iframe|object|embed|base)\b|\son\w+\s*=|javascript:|formaction\s*=|<meta\b[^>]*http-equiv/i.test(html),
    'Contenu actif non autorisé : '+page);
}
result.publication=marker(job.id);
fs.writeFileSync('webstudio/version.json',JSON.stringify(result,null,2)+'\n');
console.log('Neuf pages importées · v'+result.version);
