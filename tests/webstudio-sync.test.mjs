import test from 'node:test';
import assert from 'node:assert/strict';
import {candidate,completed,connection,domain,marker,projectId,pages,allowedFile,validateSnapshot} from '../scripts/ws-sync/release.mjs';
const id='11111111-1234-4234-8234-123456789abc';
const listed={id,jobId:id,version:34,target:'production',domains:[domain]};
const live={version:'32'};
const status={...listed,status:'success',completedAt:'2026-12-29T08:00:00Z'};
const job={id,version:34};
test('BJP · la dernière publication BJP prévaut, jamais une autre cible ou une ancienne version',()=>{
  assert.deepEqual(candidate([{...listed,version:33},{...listed,version:35,target:'staging'},listed],live),job);
  for(const wrong of [{version:31},{target:'staging'},{domains:['demo']}]) assert.equal(candidate([{...listed,...wrong}],live),null);
  assert.equal(candidate([{...listed,version:32}],{...live,publication:marker(id)}),null);
  assert.equal(candidate([listed],{version:'34'}),null);
  assert.equal(candidate([listed],{version:'35'}),null);
  assert.throws(()=>candidate([{...listed,jobId:'draft'}],live));
  assert.throws(()=>candidate([{...listed,id:'',jobId:''}],live));
  assert.equal(marker(id).length,16);
});
test('BJP · succès confirmé pour le même domaine et la même version',()=>{
  assert(completed(job,status));
  for(const state of ['pending','failed','cancelled','error',undefined])
    assert(!completed(job,{...status,status:state}));
  assert(!completed(job,{...status,completedAt:null}));
  for(const bad of [{id:'draft'},{version:35},{target:'staging'},{domains:['autre']}])
    assert.throws(()=>completed(job,{...status,...bad}));
});
test('BJP · le paquet doit appartenir à cette publication, avec les neuf pages',()=>{
  const build={...job,projectId,deployment:{...listed,destination:'saas'},instances:[],
    pages:{pages:pages.map(name=>({path:name==='index'?'':'/'+name}))}};
  const data={projectDomain:domain,build};
  validateSnapshot(job,data);
  for(const bad of [{id:'draft'},{version:36},{projectId:'test'},{deployment:undefined},
    {pages:{pages:[]}},{resources:[{}]},{instances:[['id',{component:'Custom'}]]}])
    assert.throws(()=>validateSnapshot(job,{...data,build:{...build,...bad}}));
});
test('BJP · lien limité au projet et au serveur de confiance',()=>{
  const base='https://p-'+projectId+'.apps.webstudio.is';
  assert.equal(connection(base+'/?authToken=exemple').origin,'https://apps.webstudio.is');
  assert.equal(connection('https://apps.webstudio.is/builder/'+projectId+'?authToken=exemple').token,'exemple');
  for (const input of [base,base+'.invalid/?authToken=exemple','https://apps.webstudio.is/builder/autre?authToken=exemple',null])
    assert.throws(()=>connection(input));
});
test('BJP · seuls les fichiers prévus peuvent être enregistrés',()=>{
  for(const file of ['webstudio/version.json','webstudio/services.html','webstudio/theme.css','webstudio/media/'+'0'.repeat(64)+'.webp']) assert(allowedFile(file));
  for(const file of ['galerie.html','webstudio/galerie.html','webstudio/admin.html','webstudio/data.json','webstudio/../public/_redirects','webstudio/secret.txt','webstudio/media/a.svg','worker/index.js','.github/workflows/webstudio.yml','public/bureau/index.html'])
    assert(!allowedFile(file));
});
