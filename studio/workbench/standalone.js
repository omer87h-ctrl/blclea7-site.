'use strict';
/* One self-contained HTML host for the existing checked BIL/Core. No app-specific JS. */
(function(scope){
const FILES=['../runtime.js','living.js','resources.js','resource-host.js','depth.js','bil-compiler.js','bil-runtime.js','working-cache.js','clea-core.js','format.js','plan.js','review.js','consumer.js','engine.js','sense-sdk.js','sense-navigation.js','studio.css'];
const CSS=`
:root{color-scheme:light;--bg:#f5f4f0;--surface:#ffffff;--line:#dedfdc;--accent:#214ed3;--ink:#202b36;--muted:#63707c;font:15px/1.55 system-ui,sans-serif}
body{margin:0;background:var(--bg);color:var(--ink)}[hidden]{display:none!important}
.standalone-bar{max-width:1160px;margin:auto;padding:24px 28px;display:flex;align-items:center;gap:16px;border:0;flex-wrap:wrap}
.standalone-emblem{width:44px;height:44px;border-radius:14px;background:var(--ink);color:#fff;display:grid;place-items:center;font-weight:800;font-size:23px;flex:0 0 auto}
.standalone-brand{flex:1;min-width:160px}.standalone-brand h1{font-size:22px;line-height:1.25;letter-spacing:-.04em;margin:0}.standalone-brand p{font-size:12px;color:var(--muted);margin:4px 0 0}
.standalone-status{font-size:12px;display:inline-flex;align-items:center;gap:7px;color:#27684c}.standalone-status:before{content:'';width:7px;height:7px;background:currentColor;border-radius:100%}.standalone-status[data-state=error]{color:#9e302e}
.standalone-tools{position:relative;margin:0}.standalone-tools summary{list-style:none;cursor:pointer;border:1px solid var(--line);background:#fff;border-radius:10px;padding:10px 15px;min-height:44px;font-weight:650}.standalone-tools summary::-webkit-details-marker{display:none}
.standalone-tools>div{position:absolute;z-index:20;right:0;top:52px;width:min(320px,85vw);padding:16px;background:#fff;border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 32px #18243518;display:grid;gap:10px}.standalone-tools p{font-size:12px;color:var(--muted);margin:0}
.standalone-content{padding:0 24px 32px;max-width:1160px;margin:auto}.standalone-content #app{margin:0;min-height:70vh;overflow-wrap:anywhere}.standalone-content #app>section{min-width:0}
.standalone-content input,.standalone-content select,.standalone-content textarea{background:#fff;border-color:#cdd3d9;color:#202b36;min-height:48px;border-radius:10px;accent-color:var(--accent)}
.standalone-content input:focus-visible,.standalone-content select:focus-visible,.standalone-content textarea:focus-visible,.standalone-tools summary:focus-visible{outline:3px solid #214ed380;outline-offset:3px}
.standalone-content .bil-collection{border:0!important;background:transparent!important;padding:0!important}.standalone-content .bil-collection nav{padding:10px 0}.standalone-content .bil-collection article{box-shadow:0 3px 12px #18243508}
.standalone-content .bil-application{padding:0;color:var(--ink)}.standalone-content .bil-application>h1{font-size:12px;line-height:1.4;margin:0 0 12px;color:var(--muted)}
.standalone-content .bil-row{margin:0}.standalone-content [data-bil-view]>span:first-child{display:none}.standalone-content .bil-metric output{font:inherit;color:inherit;display:block}
.standalone-content button{background:#e8efe5;color:#24342e;border-color:#cdd7ca;font-weight:650}.standalone-content .bil-collection-card{background:#fff;border-color:#dfe5dc!important;padding:22px!important;box-shadow:0 3px 12px #18243508}.standalone-content .bil-collection-card h3{margin:0 0 14px;font-size:21px;letter-spacing:-.025em}.standalone-content .bil-collection-card dt{font-size:11px;text-transform:uppercase;letter-spacing:.07em;color:#66756c}.standalone-content .bil-collection-card dd{margin:3px 0 14px}.standalone-content .bil-collection-card button{width:100%;min-height:46px;border-radius:10px}
.standalone-content .bil-card>h2{margin:0 0 12px}.standalone-content .bil-field{font-weight:600;font-size:13px}.standalone-content .bil-field input,.standalone-content .bil-field textarea{font-weight:400}
#standalone-notice{max-width:1104px;margin:0 auto 12px;border-left:3px solid #b83f35;padding:10px 14px;background:#fff0ed;color:#852922;white-space:pre-wrap;overflow-wrap:anywhere}#standalone-notice:empty{display:none}
.standalone-tools button{background:#f3f5f8;color:#202b36;border-color:#cdd3d9;text-align:left}.standalone-foot{max-width:1160px;margin:auto;padding:0 28px 24px;font-size:11px;color:var(--muted);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
@media(max-width:650px){.standalone-bar{padding:18px 16px;gap:12px}.standalone-brand h1{font-size:19px}.standalone-status{width:100%;order:3}.standalone-content{padding:0 12px 24px}.standalone-content #app>section{padding:18px!important}.standalone-content .bil-row{gap:12px!important}.standalone-content .bil-row>*{min-width:min(100%,180px)}.standalone-foot{padding:0 16px 20px}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{scroll-behavior:auto!important;animation-duration:0s!important;transition-duration:0s!important}}
`;
const escapeHTML=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const scriptSafe=value=>value.replace(/<\/script/gi,'<\\/script');
function themeCSS(app){
 const ui=app.bil?.ir?.ui,screen=ui?.screens.find(x=>x.id===ui.start),root=screen?.children?.[0];
 const hex=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:null;
 const bg=hex(root?.style?.background)||'#f5f4f0';
 const rgb=[1,3,5].map(i=>parseInt(bg.slice(i,i+2),16)),dark=(rgb[0]*299+rgb[1]*587+rgb[2]*114)/1000<128;
 const ink=hex(root?.style?.color)||(dark?'#f5f3f0':'#202b36');
 return ':root{color-scheme:'+(dark?'dark':'light')+';--bg:'+bg+';--ink:'+ink+';--surface:'+(dark?'#151d28':'#ffffff')+';--line:'+(dark?'#303944':'#dedfdc')+';--muted:'+(dark?'#b9bdc6':'#63707c')+';--accent:'+(dark?'#ff9b5d':'#214ed3')+'}'+
 '.standalone-tools summary,.standalone-tools>div,.standalone-content input,.standalone-content select,.standalone-content textarea,.standalone-content .bil-collection-card{background:var(--surface);color:var(--ink);border-color:var(--line)!important}'+
 '.standalone-content .bil-collection-card dt{color:var(--muted)}.standalone-content .bil-collection-card button,.standalone-tools button{background:var(--surface);color:var(--ink);border-color:var(--line)}'+
 (dark?'.standalone-status{color:#a8dbbd}.standalone-emblem{background:#ff9b5d;color:#1c1009}.standalone-content input:focus-visible,.standalone-content select:focus-visible,.standalone-content textarea:focus-visible{outline-color:#ff9b5d}':'');
}
function checked(project){
 const app=scope.CLEA7Format.validate(project);
 if(app.remote)throw Error('Samostalni HTML ne sadrži udaljeni broker. Koristi .clea7 paket ili APK.');
 const native=steps=>steps.some(x=>x.action==='native'||['then','else','steps'].some(k=>x[k]&&native(x[k])));
 if(Object.values(app.flows).some(native))throw Error('HTML izvoz ne izvršava Android module. Za njih izgradi APK.');
 return app;
}
// The isolated SDK preview inspects the mounted Draw surface, with its actual viewBox and transforms.
async function inspectSurface(root,engine) {
 if(!root.children.length)throw Error('Prazan Runtime prikaz.');
 const surfaces=root.querySelectorAll('svg.bil-draw-space,.clea-depth canvas');
 // A view normally schedules the first frame with requestAnimationFrame.
 // The SDK preview needs the pixels before the WebGL buffer is discarded.
 for(const view of engine.bilDepthViews?.values()||[]){
  if(!root.contains(view.canvas))continue;
  cancelAnimationFrame(view.frame);
  view.draw(performance.now());
 }
 for(const canvas of root.querySelectorAll('.clea-depth canvas')){
  if(canvas.hidden || canvas.dataset.error || !(Number(canvas.dataset.triangles)>0))throw Error('Nema nacrtane 3D geometrije.');
 }
 const singleMesh=surfaces.length===1 && surfaces[0].matches('canvas') &&
  ![...root.querySelectorAll('input,select,button')].some(n=>!n.closest('.clea-depth'));
 if(singleMesh || (surfaces.length===1 && surfaces[0].matches('svg') && !root.querySelector('input,select,button'))){
  const scene=surfaces[0],box=singleMesh?scene:scene.viewBox.baseVal;
  const scale=640/Math.max(box.width,box.height);
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(box.width*scale);
  canvas.height=Math.round(box.height*scale);
  if(!canvas.width||!canvas.height)throw Error('Prazna scena.');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle=singleMesh?'#070c16':(scene.style.backgroundColor||'#101b2c');
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const bg=ctx.getImageData(0,0,1,1).data;
  if(singleMesh){
   ctx.drawImage(scene,0,0,canvas.width,canvas.height);
  }else{
   const copy=scene.cloneNode(true);
   copy.style.width=canvas.width+'px';
   copy.style.height=canvas.height+'px';
   const image=new Image();
   image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
   await image.decode();
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
  }
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let left=canvas.width,top=canvas.height,right=-1,bottom=-1,count=0;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
   const i=4*(y*canvas.width+x);
   if(Math.max(Math.abs(pixels[i]-bg[0]),Math.abs(pixels[i+1]-bg[1]),Math.abs(pixels[i+2]-bg[2]))<12)continue;
   count++;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(count<16 || left===0 || top===0 || right===canvas.width-1 || bottom===canvas.height-1){
   throw Error('Prazna scena ili sadržaj na rubu prikaza.');
  }
  const side=Math.max(right-left+1,bottom-top+1);
  const crop=document.createElement('canvas');
  crop.width=crop.height=384;
  const out=crop.getContext('2d');
  out.fillStyle=ctx.fillStyle;
  out.fillRect(0,0,384,384);
  const zoom=340/side;
  out.drawImage(canvas,192-(left+right+1)*zoom/2,192-(top+bottom+1)*zoom/2,canvas.width*zoom,canvas.height*zoom);
  root.dataset.scenePixels=String(count);
  root.dataset.scenePng=crop.toDataURL('image/png').split(',')[1];
 }
 // Avoid feeding a mostly empty 900x720 viewport to a low-resolution
 // captioner. Keep the actual mounted controls, fonts and visible text.
 if(!surfaces.length && root.querySelector('button,input,select,textarea')){
  const controls=[...root.querySelectorAll('button,input:not([type=hidden]),select,textarea')];
  const boxes=[];
  for(const el of controls){
   if(el.closest('[hidden]'))continue;
   const rect=el.getBoundingClientRect();
   if(rect.width<1||rect.height<1||!((el.value||el.innerText||el.labels?.[0]?.innerText||el.getAttribute('aria-label')||el.placeholder||el.title||'').trim()||el.querySelector('svg,img'))){
    throw Error('Nedostaje vidljiva ili označena kontrola.');
   }
   boxes.push(rect);
  }
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),range=document.createRange();
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   if(!node.textContent.trim())continue;
   range.selectNodeContents(node);
   const r=range.getBoundingClientRect();
   if(r.width&&r.height)boxes.push(r);
  }
  if(!boxes.length)throw Error('Nema vidljivih kontrola.');
  const x=Math.min(...boxes.map(r=>r.left)),y=Math.min(...boxes.map(r=>r.top));
  const right=Math.max(...boxes.map(r=>r.right)),bottom=Math.max(...boxes.map(r=>r.bottom));
  if(x<0||right>innerWidth+1)throw Error('Kontrola izlazi izvan ekrana.');
  const z=Math.min(3,(innerWidth-64)/(right-x),(innerHeight-96)/(bottom-y));
  if(z>1.1 && !root.querySelector('img,video,iframe,svg,canvas')){
   const origin=root.getBoundingClientRect();
   const tx=innerWidth/2-origin.left-z*((x+right)/2-origin.left);
   const ty=innerHeight/2-origin.top-z*((y+bottom)/2-origin.top);
   root.parentElement.style.minHeight='100vh';
   root.parentElement.style.overflow='clip';
   root.style.transformOrigin='0 0';
   root.style.transform='translate('+tx+'px,'+ty+'px) scale('+z+')';
  }
  root.dataset.inspectedControls=String(controls.length);
 }
 root.dataset.visualReady='true';
}
async function build(project,{visualPreview=false,load=async name=>{const r=await fetch(name,{cache:'no-cache'});if(!r.ok)throw Error('Nedostaje Runtime datoteka: '+name);return r.text();}}={}){
 const app=checked(project);if(app.resources)await scope.CLEA7Resources.verify(app.resources,app.bil.ir.resources,{complete:true});const assets=await Promise.all(FILES.map(load));
 if(assets.some(x=>typeof x!=='string')||assets.reduce((n,x)=>n+x.length,0)>4*1024*1024)throw Error('Neispravan ili prevelik skup Runtime datoteka.');
 const css=assets.pop()+'\n'+await load('sense-navigation.css'),nonce=Array.from(scope.crypto.getRandomValues(new Uint8Array(18)),x=>x.toString(16).padStart(2,'0')).join('');
 const data=JSON.stringify(app).replace(/</g,'\\u003c');
 const boot=`
const app=${data};
const root=document.getElementById('app'),notice=document.getElementById('standalone-notice'),storage=document.getElementById('storage-state');
const report=text=>{notice.textContent=text;};
function saveFile(name,bytes,type){const u=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
const engine=new CLEA7Engine.Engine(app,{${visualPreview?"vault:new CLEA7.MemoryVault(),reality:'SHADOW',cacheEnabled:false,":""}modules:null,diagnosticsMode:'production',notify:report,render:e=>{CLEA7Engine.mount(root,e);for(const output of root.querySelectorAll('[data-bil-view] output')){const card=output.closest('.bil-card'),label=card?.querySelector(':scope > h2')?.textContent;output.setAttribute('aria-label',label||'Vrijednost');}}});
engine.open().then(async()=>{
 ${visualPreview?"CLEA7Engine.mount(root,engine); await ("+inspectSurface.toString()+")(root,engine);":""}
 storage.textContent=engine.vault.persistent?'Lokalno čuvanje uključeno':'Trajno čuvanje nije dostupno';storage.dataset.state=engine.vault.persistent?'ready':'error';
 if(!engine.vault.persistent)report(${visualPreview?"''":"'Preglednik je odbio trajno čuvanje. Preuzmi kopiju podataka prije zatvaranja.'"});
 document.getElementById('data-backup').disabled=false;document.getElementById('data-restore').disabled=false;
}).catch(e=>{storage.textContent='Aplikacija nije pokrenuta';storage.dataset.state='error';report(e.message);});
document.getElementById('data-backup').onclick=async()=>{try{saveFile(app.id+'-podaci.json',JSON.stringify(await engine.backupFull(),null,2),'application/json');}catch(e){report(e.message);}};
const restore=document.getElementById('restore-file');document.getElementById('data-restore').onclick=()=>restore.click();
restore.onchange=async()=>{try{const f=restore.files[0];if(!f)return;if(f.size>20*1024*1024)throw Error('Kopija prelazi20 MiB.');if(!confirm('Zamijeniti podatke ove aplikacije odabranom kopijom?'))return;await engine.restoreFull(JSON.parse(await f.text()));report('Podaci su vraćeni iz kopije.');}catch(e){report(e.message);}finally{restore.value='';}};
addEventListener('beforeunload',e=>{if(engine.pending){e.preventDefault();e.returnValue='';}});addEventListener('pagehide',()=>engine.close());addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
`;
 const policy="default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; img-src data: blob:; media-src blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
 return '<!doctype html><html lang="bs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><title>'+escapeHTML(app.name)+'</title><style>'+css.replace(/<\/style/gi,'<\\/style')+'\n'+CSS+'\n'+themeCSS(app)+(visualPreview?'\n.standalone-bar,.standalone-foot,#standalone-notice,#data-backup,#data-restore{display:none!important}.standalone-content{padding:12px}.standalone-content #app{min-height:0}':'')+'</style></head><body><header class="standalone-bar"><span class="standalone-emblem" aria-hidden="true">7</span><div class="standalone-brand"><h1>'+escapeHTML(app.name)+'</h1><p>Tvoj radni prostor · by Brzo i Lokalno</p></div><span id="storage-state" class="standalone-status" role="status">Otvaranje aplikacije…</span><details class="standalone-tools"><summary>Moji podaci</summary><div><p>Zapisi ostaju u ovom pregledniku. Preuzmi kopiju za prenos ili prije brisanja podataka preglednika.</p><button id="data-backup" type="button" disabled>Preuzmi kopiju podataka</button><button id="data-restore" type="button" disabled>Vrati svoju kopiju</button></div></details></header><p id="standalone-notice" role="status" aria-live="polite"></p><main class="standalone-content"><div id="app"></div></main><footer class="standalone-foot"><span>BL CLEA7 · lična aplikacija</span><span>Bez računa i automatskog slanja podataka</span></footer><input id="restore-file" type="file" accept=".json,application/json" hidden><script nonce="'+nonce+'">'+scriptSafe(assets.join('\n')+'\n'+boot)+'</script></body></html>';
}
scope.CLEA7Standalone=Object.freeze({FILES,build,checked});
})(globalThis);
