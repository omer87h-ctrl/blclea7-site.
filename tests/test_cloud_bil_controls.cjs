const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const work=path.resolve(__dirname,'../studio/workbench');
if(!globalThis.crypto)globalThis.crypto=require('node:crypto').webcrypto;
for(const file of ['../runtime.js','living.js','resources.js','resource-host.js','depth.js','bil-compiler.js','bil-runtime.js','working-cache.js','clea-core.js','format.js','device.js','plan.js','review.js','consumer.js','image-store.js','firebase-development.js','android-backend.js','remote.js','engine.js','intelligence.js','public-plan.js','public-studio-brain.js','ai-authoring.js']){
 const p=path.join(work,file);vm.runInThisContext(fs.readFileSync(p,'utf8'),{filename:p});
}
// Synthetic model output, real BIL compiler, isolated button interactions and assertions.
(async()=>{
 const b=CLEA7PublicBrain;
 const q='Kreiraj aplikaciju sa dugmadima za praćenje količine.';
 assert.equal(b.compactIntent(q),true);
 for(const suffix of ['3D','igra','nacrtaj','baza podataka','API','privatna','animacija']){
  assert.equal(b.compactIntent(q+' '+suffix),false);
 }
 const valid={v:[['z',19]],e:[['useItem',[['z','z - 2']]],['restore',[['z','19']]]],
  s:[['room','Radionica',[['o','z'],['b','Uzmi','useItem'],['b','Vrati','restore']]]],
  t:[['useItem',{},{z:17}],['restore',{},{z:19}]]};
 const message=obj=>({reply:JSON.stringify(obj),model:'fixture'});
 for(const bad of [{...valid,t:[]},{...valid,t:valid.t.slice(1)},{...valid,backend:'network'},
  {...valid,t:[['useItem',{},{}],valid.t[1]]},{...valid,t:[['useItem',{},{other:17}],valid.t[1]]}]){
  assert.throws(()=>b.checkedPlan(message(bad)));
 }
 let calls=0;
 const signal=new AbortController().signal;
 const result=await b.proposeCompact(q,null,signal,async(prompt,history)=>{
  assert.deepEqual(history,[]);
  if(calls++)return message(valid);
  return message({...valid,t:[['useItem',{},{z:21}],valid.t[1]]});
 },()=>{});
 assert.equal(calls,2);
 assert.equal(result.receipt.results.s3.checks.length,3);
 assert.equal(result.modelProfile,'fixture');
 assert.equal(result.agentTrace[0].attempt,2);
 // Correctly predicting a no-op or changing an undisplayed counter isn't enough.
 const inert={...valid,e:[['useItem',[['z','z']]],valid.e[1]],t:[['useItem',{},{z:19}],valid.t[1]]};
 const hidden={...valid,v:[...valid.v,['other',100]],s:[['room','Radionica',[['o','other'],...valid.s[0][2].slice(1)]]]};
 for(const invalid of [inert,hidden]){
  assert.equal(await b.proposeCompact(q,null,signal,async()=>message(invalid),()=>{}),null);
 }
 assert.equal(await b.proposeCompact(q,null,signal,async()=>null,()=>{}),null);
 assert.equal(await b.proposeCompact(q,null,signal,async()=>message({...valid,e:[]}),()=>{}),null);
 console.log('Real BIL control and retry verification passed with fixture proposals.');
})().catch(error=>{console.error(error);process.exitCode=1;});
