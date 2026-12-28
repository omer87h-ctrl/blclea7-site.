'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'..');
const D=1024,H=8,SIZE=D*H+H*5;
const norm=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function features(term){
 const s='^'+term+'$',ids=new Set();
 for(let i=0;i<s.length;i++)for(let n=2;n<=4&&i+n<=s.length;n++){
 let v=0;for(let j=i;j<i+n;j++)v=Math.imul(v,31)+s.charCodeAt(j)|0;
 ids.add(v&(D-1));
 }
 return [...ids];
}
function forward(ids,w){
 const h=Array.from({length:H},(_,j)=>Math.tanh(ids.reduce((v,id)=>v+w[id*H+j],0)/Math.sqrt(ids.length)));
 const z=Array.from({length:5},(_,c)=>Math.exp(h.reduce((v,x,j)=>v+x*w[D*H+j*5+c],0)));
 const sum=z.reduce((a,b)=>a+b);
 return {h,p:z.map(x=>x/sum)};
}
function fit(student,m){
let seed=719;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const w=Array.from({length:SIZE},()=>rand()*.18-.09),rows=[];
const probes=[[2,7],[4,2],[31,9]];
for(const term of m.terms){
 const op=student.operation(term,m);
 if(!op)continue;
 const c=[(a,b)=>a+b,(a,b)=>a-b,(a,b)=>a*b].findIndex(fn=>probes.every(([a,b])=>op[1](a,b)===fn(a,b)));
 if(c>=0)rows.push([term,c]);
}
const taught=rows.length;
for(const [i,words] of ['dodaje dodajem dodajte dodas povecava uvecava sabira zbraja adds increases increments','oduzima oduzmem oduzimaš oduzmite smanjuje umanjuje skida removes subtracts decreases decrements','mnozi pomnozite pomnozim multiplies','postavi postavlja postavite namjesti namjesta podesi podesava postaviti set sets reset resets vrati vraca','otvori provjeri spremi preuzmi zabrani prikazi ako kada ispisi obrisi sacuvaj zamijeni kopiraj zaustavi podijeli dijeli pokreni napravi izvezi divide save delete send show procent popust snizi'].entries())for(const word of words.split(' '))rows.push([norm(word),i]);
const examples=[];
for(const [term,c] of rows){
 examples.push([features(term),c],[features(term),c]);
 if(term.length>=6)for(let i=1;i<term.length-1;i++)examples.push([features(term.slice(0,i)+term.slice(i+1)),c]);
}
for(let epoch=0;epoch<55;epoch++){
 for(let i=examples.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[examples[i],examples[j]]=[examples[j],examples[i]]}
 for(const [ids,y] of examples){
 const {h,p}=forward(ids,w);
 for(let j=0;j<H;j++){
 let grad=0;
 for(let c=0;c<5;c++){const k=D*H+j*5+c,delta=.095*((y===c?1:0)-p[c]);grad+=delta*w[k];w[k]+=delta*h[j]}
 const delta=grad*(1-h[j]**2)/Math.sqrt(ids.length);
 for(const id of ids)w[id*H+j]+=delta;
 }
 }
}
const scale=Math.max(...w.map(Math.abs))/127;
return {taught,examples:examples.length,scale,w:w.map(v=>Math.round(v/scale)+0) /* JSON int8 has one zero */,vocab:rows.map(x=>x[0])};
}
require('../studio/workbench/synthesis-student.js');
const m=fit(globalThis.CLEA7SynthesisStudent,require('../studio/workbench/student-weights.json').action);
const src=fs.readFileSync(path.join(dir,'razgovor/event-student.js'),'utf8');
const actual=JSON.parse(src.split('const model=')[1].split(',fingerprint=')[0]);
assert.deepEqual(actual.w,m.w);
assert.ok(Math.abs(actual.scale-m.scale)<1e-10);
const x={crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,AbortController,performance,console,setTimeout,clearTimeout};
x.window=x;x.self=x;vm.createContext(x);
for(const f of ["studio/runtime.js","studio/workbench/living.js","studio/workbench/resources.js","studio/workbench/resource-host.js","studio/workbench/depth.js","studio/workbench/bil-compiler.js","studio/workbench/bil-runtime.js","studio/workbench/working-cache.js","studio/workbench/clea-core.js","studio/workbench/format.js","studio/workbench/review.js","studio/workbench/plan.js","studio/workbench/consumer.js","studio/workbench/engine.js","studio/workbench/intelligence.js","studio/workbench/caci.js","studio/workbench/bil-elements.js","studio/workbench/clea-draw.js","studio/workbench/studio-operator.js","studio/workbench/publisher.js","studio/workbench/package.js","studio/workbench/bil-designer.js","studio/workbench/ai-authoring.js","studio/workbench/public-studio-brain.js","studio/workbench/public-plan.js","studio/workbench/public-studio-agent.js","studio/workbench/synthesis-student.js","razgovor/event-student.js","razgovor/trial.js"])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),x,{filename:f});
async function verify(){
 const candidate=await x.CLEA7SynthesisStudent.propose('Napravi aplikaciju za knjižnicu. Police: 11. Sanduci: 4. Dugme Prijem dodaje Police za 5. Dugme Utovar smanjuje Sanduci za 2.',null);
 const trial=x.CLEATrial.prepare(candidate);
 assert(trial);
 const run=q=>trial.run(trial.command(q));
 assert.match(await run('Pritisni Prijem 3 puta pa Utovar'),/Police = 26 · Sanduci = 2/);
 assert.match(await run('Poništi zadnju radnju'),/Police = 26 · Sanduci = 4/);
 assert.match(await run('Pritisni Utovar 21 puta'),/20/);
 assert.match(await run('Stanje probe'),/Police = 26 · Sanduci = 4/);
 assert.equal(trial.command('Objasni mi kako radi skladište'),null);
 assert.equal(x.CLEATrial.prepare({...candidate,previewOnly:true}),null);
 trial.close();
 console.log('Runtime trial verified: dispatch, independent state, undo, limits, isolation');
 const requests=["Napravi aplikaciju za turnir. Plavi: 8. Crveni: 5. Dugme Gol dodaje Plavi za 2. Dugme Kazna smanjuje Crveni za 1.","Izradi brojač za goste. Ulaz: 7. Dugme Dolazak dodajmo 4. Tipka Odlazak oduzmi 2.","Build an app for boxes. Left: 16. Right: 12. Button Fill adds Left by 6. Button Ship subtracts Right by 3.","Napravi mi brojač s +1 i reset","Create a counter with +25 and -12"];
 const expected=[[10,4],[9],[22,9],[0],[13]];
 for(const [i,request] of requests.entries()){
 const p=await x.CLEA7SynthesisStudent.propose(request,null);
 assert.equal(p.modelInvoked,true);
 const a=x.CLEA7AppAuthoring,d=await a.restoreDraft(await a.saveDraft(p));
 const e=new x.CLEA7Engine.Engine(d.application,{vault:new x.CLEA7.MemoryVault(),reality:'SHADOW',modules:null,cacheEnabled:false});
 await e.open();await e.dispatch('bil_action_0');await e.dispatch('bil_action_1');
 assert.deepEqual(Object.values(e.state.bilValues),expected[i]);
 e.close();
 assert.equal(x.CLEA7SynthesisStudent.parse(request+'. Sačuvaj i pošalji email.'),null);
 }
 console.log('5 compiled, reopened and executed projects');
}
verify().catch(e=>{console.error(e);process.exitCode=1});
