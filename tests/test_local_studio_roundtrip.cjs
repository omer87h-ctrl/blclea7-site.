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
async function regression(x){
 const A=x.CLEA7AppAuthoring;
 async function reopen(p){
 const d=await A.saveDraft(p);
 const restored=await A.restoreDraft(vm.runInContext('JSON.parse('+JSON.stringify(JSON.stringify(d))+')',x));
 if(restored.source!==p.source)throw Error('Source changed');
 const engine=new x.CLEA7Engine.Engine(restored.application,{vault:new x.CLEA7.MemoryVault(),reality:'SHADOW',modules:null,cacheEnabled:false});
 await engine.open();return engine;
 }
 const cases=[
 ['Napravi aplikaciju za skladište. Početno stanje je 59. Dugme Prijem dodaje 13. Dugme Otpis oduzima 8.',[59,72,64]],
 ['Build an app for points. Initial score is 7. Button Triple multiplies by 3. Button Clear sets to 0.',[7,21,0]]
 ];
 for(const [q,expected] of cases){
 const p=await x.CLEA7SynthesisStudent.propose(q,null);
 const engine=await reopen(p);
 const got=[engine.state.bilValues.Stanje];
 for(let i=0;i<expected.length-1;i++){await engine.dispatch('bil_step_'+i);got.push(engine.state.bilValues.Stanje)}
 engine.close();
 if(String(got)!==String(expected))throw Error('Wrong state '+got);
 let refused=false;
 try{await A.saveDraft({...p})}catch{refused=true}
 if(!refused)throw Error('Unverified copy accepted');
 }
 const plan=x.CLEA7PublicBrain.vectorPlan(JSON.stringify({title:'Ornament',layers:[
 ['Vanjski','#357755',[70,210,340,40,730,210,320,460]],
 ['Srednji','#fa9831',[140,210,355,80,655,210,310,399]],
 ['Unutrašnji','#284ca0',[270,210,355,130,510,210,330,305]]
 ]}));
 const p=await A.operate(plan,{project:null,mode:'create'});
 const e=await reopen(p);e.close();
 return '2 event sequences, draft checks and 3-layer Draw roundtrip passed';
}
regression(x).then(console.log).catch(err=>{console.error(err);process.exitCode=1});
