import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {allowedFile,pages} from './release.mjs';

const targets=pages.map(p=>['bureau','editeur'].includes(p)?p+'/index.html':p+'.html');
const publicDir='dist/client/';
const baseline=join(process.env.RUNNER_TEMP,'bjp-protected.json');
const digest={};
for(const f of fs.readdirSync(publicDir,{recursive:true}).sort()) {
  if(targets.includes(f) || f.startsWith('assets/bjp-webstudio/')) continue;
  const stat=fs.lstatSync(publicDir+f);
  if(stat.isDirectory()) continue;
  assert(stat.isFile());
  digest[f]=createHash('sha256').update(fs.readFileSync(publicDir+f)).digest('hex');
}
assert(digest['galerie.html'] && digest['_redirects'] && digest['sitemap.xml']);
if(process.argv[2]==='before') {
  fs.writeFileSync(baseline,JSON.stringify(digest));
} else {
  assert.deepEqual(digest,JSON.parse(fs.readFileSync(baseline)),'Les fichiers protégés ont changé');
  const files=execFileSync('git',['diff','--cached','--no-renames','--name-only','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
  assert(files.includes('webstudio/version.json') && files.every(allowedFile),'Fichier hors périmètre');
  for(const file of files) if(fs.existsSync(file)) {
    assert(fs.lstatSync(file).isFile() && fs.statSync(file).size < 50*1024*1024);
  }
  execFileSync('git',['diff','--exit-code','--quiet']);
  console.log(Object.keys(digest).length+' fichiers protégés vérifiés. Seule la vitrine peut être publiée.');
}
