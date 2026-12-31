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
 const pages={...valid,s:[
 ['room','Prijem',[['o','z'],['b','Uzmi','useItem'],['n','Pregled','report']]],
 ['report','Izvještaj',[['o','z'],['b','Vrati','restore'],['n','Nazad','room']]]]};
 assert.equal(b.compactIntent('Kreiraj aplikaciju sa dva ekrana i dugmadima za količinu.'),true);
 const multi=await b.proposeCompact('Kreiraj aplikaciju sa dva ekrana i dugmadima za količinu.',null,signal,async()=>message(pages),()=>{});
 assert.equal(multi.application.bil.ir.ui.screens.length,2);
 assert.equal(multi.receipt.results.s3.checks.length,3);
 const reopened=await CLEA7AppAuthoring.restoreDraft(await CLEA7AppAuthoring.saveDraft(multi));
 assert.equal(reopened.application.bil.ir.ui.screens.length,2);
 const broken=structuredClone(pages);
 broken.s[1][2].pop();
 assert.throws(()=>b.checkedPlan(message(broken)));
 assert.equal(await b.proposeCompact('Kreiraj aplikaciju sa tri ekrana.',null,signal,async()=>message(pages),()=>{}),null);
 // Correctly predicting a no-op or changing an undisplayed counter isn't enough.
 const inert={...valid,e:[['useItem',[['z','z']]],valid.e[1]],t:[['useItem',{},{z:19}],valid.t[1]]};
 const hidden={...valid,v:[...valid.v,['other',100]],s:[['room','Radionica',[['o','other'],...valid.s[0][2].slice(1)]]]};
 for(const invalid of [inert,hidden]){
  assert.equal(await b.proposeCompact(q,null,signal,async()=>message(invalid),()=>{}),null);
 }
 assert.equal(await b.proposeCompact(q,null,signal,async()=>null,()=>{}),null);
 assert.equal(await b.proposeCompact(q,null,signal,async()=>message({...valid,e:[]}),()=>{}),null);
 assert.equal(b.compactIntent('Napravi aplikaciju sa poljem za ime i prikazom duzine.'),true);
 assert.equal(b.compactIntent('Napravi aplikaciju za 3D scenu.'),false);
 assert.equal(b.cloudChatAllowed('Objasni kako BIL radi u Studiju.'),true);
 assert.equal(b.cloudChatAllowed('Koji je kurs danas?'),false);
 assert.equal(b.cloudChatAllowed('token: abcdefghijklmnop'),false);
 const hp={ready:true,service:'CLEA public beta',executionEngine:'clea7.executed-creation/1',streaming:true};
 const cloud={ready:true,service:'CLEA Synthesis Hybrid',inferenceEnabled:true};
 assert.equal(b.publicTransport(hp,cloud,{consent:true}).route,'hp');
 assert.equal(b.publicTransport(null,cloud,{consent:false}).route,'consent');
 assert.equal(b.publicTransport(null,cloud,{consent:true,cloudChatAllowed:true}).route,'hybrid');
 assert.equal(b.publicTransport(null,cloud,{consent:true,creation:true}).execution,false);
 assert.equal(b.publicTransport({ready:true,service:'other'},cloud,{consent:true}).route,'hybrid');
 assert.equal(b.publicTransport(null,null,{consent:true}).route,'local');
 console.log('Real BIL control and retry verification passed with fixture proposals.');
})().catch(error=>{console.error(error);process.exitCode=1;});
