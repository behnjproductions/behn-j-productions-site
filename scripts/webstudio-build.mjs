// Après la compilation habituelle du site, remplacer seulement les neuf vitrines.
// Sans ce module, ou avec BJP_CLASSIC=1, le build historique reste disponible.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
if (process.env.BJP_CLASSIC === '1') process.exit(0);
const read = path => fs.readFileSync(path,'utf8');
const dir='dist/client/', ws='webstudio/';
const meta=JSON.parse(read(ws+'version.json'));
const pages=['index','a-propos','services','sites-web','contact','realisations','systemes-ia','bureau','editeur'];
assert.deepEqual(meta.pages,pages);
assert(/^\d+$/.test(meta.version));
if(meta.publication !== undefined) assert(/^[a-f0-9]{16}$/.test(meta.publication));
const publication=meta.publication?'<meta name="bjp-publication" content="'+meta.publication+'">':'';
const css=read(ws+'theme.css');
const sha=data=>createHash('sha256').update(data).digest('hex');
const digest=data=>sha(data).slice(0,12);
const common='assets/bjp-webstudio/';
const sheet=common+'theme-'+digest(css)+'.css';
const logic=read('src/contactSubmission.js')+'\n'+read('scripts/webstudio-form.js');
const js=common+'contact-'+digest(logic)+'.js';
const writes=new Map([[sheet,css],[js,logic]]);
for(const [,font] of css.matchAll(/url\(\s*["']?\.\/([a-zA-Z0-9_.-]+\.woff2)(?:[?#][^"')\s]*)?["']?\s*\)/gi))
  writes.set(common+font,fs.readFileSync(ws+font));
// Copier uniquement les médias référencés par cette publication, jamais le dossier d'export.
function addMedia(text){
  for(const [,file] of text.matchAll(/\/assets\/bjp-webstudio\/media\/([^\s"'()?#,&]+)/g)){
    assert(/^[a-f0-9]{64}\.(?:jpe?g|png|webp|gif|avif|woff2?|ttf|otf)$/.test(file),'Nom de média invalide');
    const relative='media/'+file;
    if(writes.has(common+relative))continue;
    assert(fs.lstatSync(ws+'media').isDirectory() && fs.lstatSync(ws+relative).isFile());
    const data=fs.readFileSync(ws+relative);
    assert.equal(sha(data),file.split('.')[0],'Média modifié depuis son importation');
    writes.set(common+relative,data);
  }
}
addMedia(css);
for(const page of pages){
  const product=['editeur','bureau'].includes(page);
  const file=product?page+'/index.html':page+'.html';
  const old=read(dir+file);
  assert(!old.includes('name="bjp-webstudio"'), 'Lancez un build complet');
  const content=read(ws+page+'.html');
  addMedia(content);
  const form=product || page==='contact'?'':old.match(/<form name="project-contact"[^>]* hidden>[\s\S]*?<\/form>/)?.[0];
  assert.equal(typeof form,'string');
  const head=old.match(/<head[^>]*>([\s\S]*?)<\/head>/i)[1]
    .replace(/<noscript>[\s\S]*?<\/noscript>/g,'')
    .replace(/<script(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/gi,'')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
    .replace(/<link [^>]*(?:stylesheet|modulepreload|preconnect|rel="preload")[^>]*>/gi,'').trim();
  assert(head.includes('rel="canonical" href="https://behnjproductions.ca'));
  assert(!head.includes('/assets/main-'));
  if(product){
    const stripe=html=>[...new Set([...html.matchAll(/https:\/\/buy\.stripe\.com\/[\w-]+/g)].map(m=>m[0]))].sort();
    assert(stripe(old).length && stripe(content).length);
    assert.deepEqual(stripe(content),stripe(old));
  }
  const intro=page==='index'?"<style>#bj-voeux[hidden]{display:none!important}#bj-voeux{position:fixed;inset:0;z-index:9999;overflow:hidden;background:radial-gradient(ellipse at 50% 55%,#fffdf3 0,#fff 72%);color:#a31910;text-align:center;pointer-events:none;animation:bj27-fade 3s linear both}#bj-voeux canvas{position:absolute;inset:0;width:100%;height:100%}#bj-voeux .flash{position:absolute;inset:0;background:radial-gradient(circle,#fff6c4 0,#ffcd1b 12%,#b31a1266 30%,transparent 62%);opacity:0;animation:bj27-flash 1s ease-out both}#bj-voeux .wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px}#bj-voeux .marque{width:min(76vw,350px);height:clamp(110px,24vw,170px);object-fit:contain;animation:bj27-in .25s .15s both}#bj-voeux .merci{font:italic clamp(24px,6vw,46px)/1.1 Georgia,serif;margin:18px 0 0;color:#a7190e;animation:bj27-in .3s .3s both}#bj-voeux .bienvenue{margin:9px 0 0;font:700 clamp(11px,2.8vw,16px)/1.3 system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#a7190e;animation:bj27-in .3s .42s both}#bj-voeux .annee-cadre{position:relative;display:inline-grid;place-items:center;margin:8px 0}#bj-voeux .annee-cadre::before,#bj-voeux .annee-cadre::after{position:absolute;font:700 clamp(18px,4vw,34px)/1 Georgia,serif;color:#b21d12;text-shadow:0 0 12px #ffca0577;animation:bj27-twinkle .8s ease-in-out infinite alternate}#bj-voeux .annee-cadre::before{content:\"✦\";left:-.7em;top:13%}#bj-voeux .annee-cadre::after{content:\"✧\";right:-.65em;bottom:8%;animation-delay:.3s}#bj-voeux .annee{font:700 clamp(92px,24vw,220px)/.92 Georgia,serif;letter-spacing:-.065em;padding-right:.06em;background:linear-gradient(145deg,#fff4a1 0%,#ffd216 26%,#fff1a0 44%,#f3ad00 70%,#ffdb36 100%);background-size:200% 200%;background-clip:text;-webkit-background-clip:text;color:transparent;-webkit-text-stroke:1px #a41b1088;filter:drop-shadow(0 3px 0 #a61a1055) drop-shadow(0 0 18px #ffca0566);animation:bj27-boom .55s .18s cubic-bezier(.18,1.5,.35,1) both,bj27-shine 2s .7s ease-in-out infinite alternate}@keyframes bj27-shine{from{background-position:0% 30%}to{background-position:100% 70%}}@keyframes bj27-twinkle{from{opacity:.45;transform:scale(.75) rotate(-12deg)}to{opacity:1;transform:scale(1.1) rotate(12deg)}}@keyframes bj27-boom{0%{opacity:0;transform:scale(.2) rotate(-8deg)}50%{opacity:1}100%{opacity:1;transform:scale(1) rotate(0)}}@keyframes bj27-in{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}@keyframes bj27-flash{0%{opacity:0;transform:scale(.3)}25%{opacity:.9}100%{opacity:0;transform:scale(1.6)}}@keyframes bj27-fade{0%,82%{opacity:1}100%{opacity:0}}@media(prefers-reduced-motion:reduce){#bj-voeux,#bj-voeux *{animation:none!important}#bj-voeux .marque,#bj-voeux .merci,#bj-voeux .bienvenue,#bj-voeux .annee{opacity:1}}\n</style><div id=\"bj-voeux\" hidden role=\"region\" aria-label=\"Merci 2026, bienvenue 2027\"><canvas aria-hidden=\"true\"></canvas><div class=\"flash\"></div><div class=\"wrap\"><div class=\"bienvenue\">Bienvenue</div><div class=\"annee-cadre\"><div class=\"annee\">2027</div></div><p class=\"merci\">Merci 2026</p></div></div><script>\n(function(){const el=document.getElementById('bj-voeux');if(!el)return;try{const parts={};new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).forEach(x=>parts[x.type]=x.value);const date=parts.year+parts.month+parts.day;if(date<'20261231'||date>'20270106'||sessionStorage.getItem('bj_voeux_2027'))return;sessionStorage.setItem('bj_voeux_2027','1')}catch(e){return}el.hidden=false;const cv=el.querySelector('canvas'),ctx=cv.getContext('2d');let raf;const timer=setTimeout(()=>{cancelAnimationFrame(raf);el.remove()},3000);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;let w,h,d=Math.min(devicePixelRatio||1,2);function size(){w=innerWidth;h=innerHeight;cv.width=w*d;cv.height=h*d;ctx.setTransform(d,0,0,d,0,0)}size();let t0=performance.now(),parts=[],fired={};const colors=['#ac190f','#d52a1b','#ffcc12','#ffdf4e','#a61910'],bursts=[[.5,.5,.13,160,1.5],[.2,.25,.5,75,.8],[.8,.24,.7,75,.8],[.27,.7,1.05,60,.7],[.75,.68,1.2,60,.7],[.17,.42,1.8,60,.65],[.83,.38,2.15,60,.65]];function boom(x,y,n,power){let scale=Math.min(w,h)/700;for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=(2+Math.random()*6)*power*scale;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,decay:.012+Math.random()*.015,color:colors[i%colors.length],r:1+Math.random()*2})}}function tick(now){let t=(now-t0)/1000;ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='lighter';bursts.forEach((b,i)=>{if(!fired[i]&&t>=b[2]){fired[i]=true;boom(b[0]*w,b[1]*h,b[3],b[4])}});for(let i=parts.length-1;i>=0;i--){let p=parts[i];p.vx*=.97;p.vy=p.vy*.97+.05;p.x+=p.vx;p.y+=p.vy;p.life-=p.decay;if(p.life<=0){parts.splice(i,1);continue}ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;if(t<3)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick)})();\n</script>":'';
  const contact=page==='contact'?'<script type="module" src="/'+js+'"></script>':'';
  const shell='<!doctype html><html lang="fr-CA"><head>'+head
    +'<meta name="bjp-webstudio" content="'+meta.version+'">'+publication+'<link rel="stylesheet" href="/'+sheet+'">'
    +'<style>#root{display:contents}body.w-element{white-space:normal}</style>'+contact+'</head>'
    +'<body class="w-element">'+intro+form+'<div id="root">'+content+'</div></body></html>';
  assert.equal((shell.match(/<h1\b/g)||[]).length,1);
  assert.equal((shell.match(/<form\b/g)||[]).length,product ? 0:1);
  writes.set(file,shell);
}
const hasMedia=[...writes.keys()].some(file=>file.startsWith(common+'media/'));
for(const folder of ['assets',common.slice(0,-1),...(hasMedia?[common+'media']:[])]){
  const current=fs.lstatSync(dir+folder,{throwIfNoEntry:false});
  if(current) assert(current.isDirectory(),'Dossier de ressources invalide');
  else fs.mkdirSync(dir+folder);
}
for(const [file,data] of writes) if(file.startsWith(common+'media/')){
  const previous=fs.lstatSync(dir+file,{throwIfNoEntry:false});
  if(previous){
    assert(previous.isFile() && fs.readFileSync(dir+file).equals(data),'Collision sur un média du site');
    writes.delete(file);
  }
}
for(const [path,data] of writes)fs.writeFileSync(dir+path,data);
console.log('BJP · Webstudio v'+meta.version+' · '+pages.length+' pages · Netlify');
