import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/AdminPage.jsx',import.meta.url),'utf8');
function setup(fail=false){
 const requests=[],failures=[],originals=[]; let reloads=0;
 const context={useCallback:f=>f,studentId:null,slug:'school',reload:()=>{reloads++},data:{collection:{collectionType:'school',mode:'selection'},students:[{id:'a'},{id:'b'}]},uploadRef:{current:false},savingRef:{current:false},setError:()=>{},setUploadFailures:x=>failures.push(x),setUploadResult:()=>{},setUpload:()=>{},downloadFileIssue:()=>null,prepareImage:async()=>({blob:new Blob(['preview']),width:100,height:100}),WEB_SIDE:1200,THUMB_SIDE:200,FormData,File,uploadOriginal:async(path,file,type)=>{originals.push({path,file,type})},resolvedDownloadType:()=> 'image/jpeg',api:async(path,options)=>{requests.push({path,body:options.body});if(fail)throw Error('offline');return {photo:{id:'p'}}},Promise};
 const block=source.slice(source.indexOf('  const addFiles = useCallback'),source.indexOf('  const protectPhotos ='));
 const add=vm.runInNewContext(block+'\naddFiles;',context);
 return {add,requests,failures,originals,get reloads(){return reloads}};
}
test('group view drop uploads to explicit student, retains proof, and reloads counts',async()=>{
 const f=setup();const original=new File(['x'],'portrait.jpg',{type:'image/jpeg'});await f.add([original],'full','b');
 assert.equal(f.requests[0].body.get('studentId'),'b');
 assert.ok(f.requests[0].body.get('web'));
 assert.ok(f.requests[0].body.get('thumb'));
 assert.equal(f.requests[0].body.has('original'),false);
 assert.equal(f.originals.length,1);
 assert.equal(f.originals[0].path,'/admin/collections/school/photos/p/original');
 assert.equal(f.originals[0].file,original);
 assert.equal(f.originals[0].type,'image/jpeg');
 assert.ok(f.requests[1].body.get('proof'));
 assert.equal(f.failures.at(-1).length,0);
 assert.match(f.requests[1].path,/proof\/p$/);assert.equal(f.reloads,1);
});
test('failed card upload retains its student for retry while no student is open',async()=>{
 const f=setup(true);await f.add([new File(['x'],'portrait.jpg',{type:'image/jpeg'})],'full','a');
 const failure=f.failures.at(-1)[0];assert.equal(failure.studentId,'a');assert.equal(failure.retryable,true);
});
test('unknown student cannot receive card uploads',async()=>{
 const f=setup();await f.add([new File(['x'],'portrait.jpg')],'full','foreign');assert.equal(f.requests.length,0);
});
