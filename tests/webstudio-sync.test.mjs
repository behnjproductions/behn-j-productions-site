import test from 'node:test';
import assert from 'node:assert/strict';
import {candidate,completed,connection,domain,marker,projectId,pages,allowedFile,validateSnapshot} from '../scripts/ws-sync/release.mjs';
const id='11111111-1234-4234-8234-123456789abc';
const listed={id,jobId:id,version:34,target:'production',domains:[domain]};
const live={version:'32'};
const status={...listed,status:'success',completedAt:'2026-12-29T08:00:00Z'};
const job={id,version:34,target:'production'};
const staging={...listed,target:'staging'};
const stagingJob={...job,target:'staging'};
const wrongDomains=[[],['demo'],[domain,'demo'],['demo',domain],[domain,domain],domain,undefined];
test('BJP · la dernière publication BJP prévaut, jamais une autre cible ou une ancienne version',()=>{
  assert.deepEqual(candidate([{...staging,version:33},{...listed,version:35,target:'draft'},listed],live),job);
  assert.deepEqual(candidate([{...listed,domains:['demo',domain]}],live),job);
  for(const wrong of [{version:31},{target:'draft'},{domains:['demo']}]) assert.equal(candidate([{...listed,...wrong}],live),null);
  assert.equal(candidate([{...listed,version:32}],{...live,publication:marker(id)}),null);
  assert.equal(candidate([listed],{version:'34'}),null);
  assert.equal(candidate([listed],{version:'35'}),null);
  assert.throws(()=>candidate([{...listed,jobId:'draft'}],live));
  assert.throws(()=>candidate([{...listed,id:'',jobId:''}],live));
  assert.equal(marker(id).length,16);
});
test('BJP · Publish sur le seul sous-domaine BJP déclenche une mise à jour unique',()=>{
  const previous={...listed,version:33};
  assert.deepEqual(candidate([previous,staging],{version:'33'}),stagingJob);
  assert.equal(candidate([staging],{version:'34'}),null);
  assert.equal(candidate([staging],{version:'35'}),null);
  assert.throws(()=>candidate([{...staging,jobId:'draft'}],live));
  for(const domains of wrongDomains) {
    assert.equal(candidate([{...staging,domains}],live),null);
    assert.deepEqual(candidate([{...staging,version:35,domains},listed],live),job);
  }
});
test('BJP · succès confirmé pour le même domaine et la même version',()=>{
  assert(completed(job,status));
  for(const state of ['pending','failed','cancelled','error',undefined])
    assert(!completed(job,{...status,status:state}));
  assert(!completed(job,{...status,completedAt:null}));
  for(const bad of [{id:'draft'},{version:35},{target:'staging'},{domains:['autre']}])
    assert.throws(()=>completed(job,{...status,...bad}));
});
test('BJP · une publication staging doit être terminée sur la cible exacte',()=>{
  const result={...status,target:'staging'};
  assert(completed(stagingJob,result));
  for(const state of ['pending','failed','cancelled','error',undefined])
    assert(!completed(stagingJob,{...result,status:state}));
  assert(!completed(stagingJob,{...result,completedAt:null}));
  for(const bad of [{id:'draft'},{version:35},{target:'production'},...wrongDomains.map(domains=>({domains}))])
    assert.throws(()=>completed(stagingJob,{...result,...bad}));
});
test('BJP · le paquet doit appartenir à cette publication, avec les neuf pages',()=>{
  const build={id,version:job.version,projectId,deployment:{...listed,destination:'saas'},instances:[],
    pages:{pages:pages.map(name=>({path:name==='index'?'':'/'+name}))}};
  const data={projectDomain:domain,build};
  validateSnapshot(job,data);
  assert.throws(()=>validateSnapshot(stagingJob,data));
  const deployment={...staging,destination:'saas'};
  const snapshot={...data,build:{...build,deployment}};
  validateSnapshot(stagingJob,snapshot);
  assert.throws(()=>validateSnapshot(job,snapshot));
  assert.throws(()=>validateSnapshot(stagingJob,{...snapshot,projectDomain:'demo'}));
  for(const domains of wrongDomains)
    assert.throws(()=>validateSnapshot(stagingJob,{...data,build:{...build,deployment:{...deployment,domains}}}));
  for(const bad of [{id:'draft'},{version:36},{projectId:'test'},{deployment:undefined},
    {pages:{pages:[]}},{resources:[{}]},{instances:[['id',{component:'Custom'}]]}])
    for(const [release,source] of [[job,data],[stagingJob,snapshot]])
      assert.throws(()=>validateSnapshot(release,{...source,build:{...source.build,...bad}}));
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
