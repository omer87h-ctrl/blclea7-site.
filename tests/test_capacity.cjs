'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const x={crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,AbortController,performance,console,setTimeout,clearTimeout};
x.window=x;x.self=x;
vm.createContext(x);
for(const file of [
  "studio/runtime.js",
  "studio/workbench/living.js",
  "studio/workbench/resources.js",
  "studio/workbench/resource-host.js",
  "studio/workbench/depth.js",
  "studio/workbench/bil-compiler.js",
  "studio/workbench/bil-runtime.js",
  "studio/workbench/working-cache.js",
  "studio/workbench/clea-core.js",
  "studio/workbench/format.js",
  "studio/workbench/review.js",
  "studio/workbench/plan.js",
  "studio/workbench/consumer.js",
  "studio/workbench/engine.js",
  "studio/workbench/intelligence.js",
  "studio/workbench/caci.js",
  "studio/workbench/bil-elements.js",
  "studio/workbench/clea-draw.js",
  "studio/workbench/studio-operator.js",
  "studio/workbench/publisher.js",
  "studio/workbench/package.js",
  "studio/workbench/bil-designer.js",
  "studio/workbench/ai-authoring.js",
  "studio/workbench/public-studio-brain.js",
  "studio/workbench/public-plan.js",
  "studio/workbench/public-studio-agent.js",
  "studio/workbench/synthesis-student.js"
]){
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),x,{filename:file});
}
const assert=require('node:assert/strict');
async function run(){
 const s=x.CLEA7SynthesisStudent;
 const q='Vodim radionicu za osamnaest ljudi. Za stolom sjedi najviše pet osoba. Koliko mi najmanje stolova treba i zašto?';
 async function check(rows,n){
  const r=await s.context(rows.at(-1),rows.slice(0,-1).map(content=>({role:'user',content})));
  if(n===null)return assert.equal(r,null,rows.join(' '));
  assert.ok(r?.instructions>0&&r.kind==='bil-quantity',rows.join(' '));
  assert.ok(r.text.includes(' je '+n+'.'),r.text);
 }
 await check([q],4);
 await check([q,'a ako tri otkažu?'],3);
 await check([q,'a ako tri otkažu?','Ako još 6 dođe?'],5);
 await check([q,'Nova tema','a ako tri otkažu?'],null);
 await check([q,'a ako 45 otkaže?'],null);
 await check([q,'a ako tri stola otkažu?'],null);
 for(const [a,b] of [[1,8],[17,4],[45,9],[80,7],[130,23],[491,70],[5720,8],[999999,1]]){
  await check(['Imamo '+a+' predmeta. U kutiju stane '+b+' predmeta. Koliko kutija treba?'],Math.ceil(a/b));
  await check(['Autobus prima do '+b+' putnika, putuje nas '+a+'. Koliko nam autobusa treba?'],Math.ceil(a/b));
 }
 for(const invalid of ['Imam 18 litara. U kofer stane 5 knjiga. Koliko kofera treba?', 'Imam 18 stvari. U kofer stane 5. Koliko torbi treba?',
   'Imam 37 stvari. U kofer stane 0. Koliko kofera treba?',
   'Imam 56 knjiga. U kutiju stane oko 20 knjiga. Koliko kutija treba?',
   'Imam 37 stvari. U kofer stane 3 ili 6. Koliko kofera treba?',
   'Imam 30 slika. U mapu stane 5. Koliko mapa treba za 7 dana?'])await check([invalid],null);
 console.log('BIL minimum capacity, changed load, interference and ambiguity passed');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
