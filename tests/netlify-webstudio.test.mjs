import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import synchronize, {config} from '../netlify/functions/webstudio-sync.mjs';

const production={deploy:{context:'production',published:true}};
const name='BJP_WEBSTUDIO_DISPATCH';
const example='test-fixture-dispatch';
function stub(t,callback) {
  const prior = process.env[name];
  process.env[name]=example;
  t.after(()=>{ if(prior===undefined) delete process.env[name]; else process.env[name]=prior; });
  const calls=t.mock.method(globalThis,'fetch',callback).mock;
  const logs=t.mock.method(console,'log',()=>{}).mock;
  return {calls,logs};
}
test('BJP · Netlify vérifie toutes les dix minutes',()=>{
  assert.deepEqual(config,{schedule:'4,14,24,34,44,54 * * * *'});
});
test('BJP · seul le déploiement de production déclenche la vérification',async t=>{
  const {calls}=stub(t,()=>{throw Error('appel interdit')});
  for(const ctx of [undefined,{}, {deploy:{context:'dev'}}, {deploy:{context:'production',published:false}},
    {deploy:{context:'deploy-preview',published:true}}, {deploy:{context:'branch-deploy'}}])
    await synchronize(null,ctx);
  delete process.env[name];
  await assert.rejects(synchronize(null,production),/autorisation GitHub absente/);
  assert.equal(calls.callCount(),0);
});
for (const status of [200,204]) test('BJP · Action limitée au workflow BJP sur main · HTTP '+status,async t=>{
  const {calls,logs}=stub(t,async()=>new Response(status===200?JSON.stringify({workflow_run_id:42,private:example}):null,{status}));
  await synchronize(new Request('https://example.org/?ref=test&url=https://example.org/'),production);
  assert.equal(calls.callCount(),1);
  const [url,request]=calls.calls[0].arguments;
  assert.equal(url,'https://api.github.com/repos/behnjproductions/behn-j-productions-site/actions/workflows/webstudio.yml/dispatches');
  assert.equal(request.method,'POST');
  assert.equal(request.redirect,'error');
  assert(request.signal instanceof AbortSignal);
  assert.equal(request.headers.Authorization,'Bearer '+example);
  assert.deepEqual(JSON.parse(request.body),{ref:'main'});
  assert.equal(logs.callCount(),1);
  const log=logs.calls[0].arguments.join(' ');
  if(status===200) assert.match(log,/42$/);
  assert(!log.includes(example));
});
test('BJP · aucun détail privé dans les erreurs, aucune répétition immédiate',async t=>{
  let status=0;
  const {calls,logs}=stub(t,async()=>{
    if(!status) throw new Error(example);
    return new Response(example,{status});
  });
  for(status of [0,302,401,403,404,422,500]){
    await assert.rejects(synchronize(null,production),error=>!String(error).includes(example)&&
      (status?error.message.includes('HTTP '+status):error.message.includes('indisponible')));
  }
  assert.equal(calls.callCount(),7);
  assert.equal(logs.callCount(),0);
});

test('BJP · un seul calendrier et un point de déclenchement GitHub',()=>{
  const workflow=readFileSync(new URL('../.github/workflows/webstudio.yml',import.meta.url),'utf8');
  assert.match(workflow,/^  workflow_dispatch:/m);
  assert.doesNotMatch(workflow,/^  schedule:/m);
  assert.match(workflow,/^  push:/m);
});
