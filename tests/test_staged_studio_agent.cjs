const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const work=path.resolve(__dirname,'../studio/workbench');
if(!globalThis.crypto)globalThis.crypto=require('node:crypto').webcrypto;
for(const file of ['../runtime.js','living.js','resources.js','resource-host.js','depth.js','bil-compiler.js','bil-runtime.js','working-cache.js','clea-core.js','format.js','device.js','plan.js','review.js','consumer.js','image-store.js','firebase-development.js','android-backend.js','remote.js','engine.js','intelligence.js','studio-operator.js','public-plan.js','ai-authoring.js','public-studio-agent.js']){
 const p=path.join(work,file);vm.runInThisContext(fs.readFileSync(p,'utf8'),{filename:p});
}
const structure={title:'Notes',v:[['draft','Text'],['entries','List<Text>']],e:[['add','append note'],['clear','clear all notes']],s:[['home','Notes','write and view notes']]};
const add={steps:[['set','entries','collections.append(entries,draft)']],test:{inputs:{draft:'test entry'},expect:{entries:['test entry']}}};
const clear={steps:[['set','entries','collections.slice(entries,0,0)']],test:{inputs:{},expect:{entries:[]}}};
const screen={bg:'#112233',fg:'#ffffff',accent:'#445566',layout:'column',nodes:[['card','New note',[['m','draft','Note'],['b','Add','add']]],['o','entries'],['b','Clear','clear']]};
(async()=>{
 let bad=true;const calls=[],contracts=[];
 const ask=async (question,options)=>{calls.push(question);let value;
 if(question.startsWith('Plan only the app title'))return {reply:'TITLE|Notes\nPAGE|home|Notes|Write notes\nEND'};
 else if(question.startsWith('Plan data and actions'))return {reply:'V|draft|Text\nV|entries|List<Text>\nE|add|append note\nE|clear|clear all notes\nEND'};
 else if(question.startsWith('Write event add:')){contracts.push(options.eventContract);if(bad){bad=false;return {reply:'{"broken":true}'};}value=add;}
 else if(question.startsWith('Write event clear:')){contracts.push(options.eventContract);value=clear;}
 else if(question.startsWith('Design screen home ')){contracts.push(options.drawContract);value=screen;}
 else throw Error('Unexpected phase');
 return {reply:JSON.stringify(value)};
 };
 const result=await CLEA7PublicStudioAgent.generate('A new independent notes app',{ask});
 assert.equal(result.checks.length,2);assert.ok(result.trace.some(t=>!t.passed));assert.ok(result.source.includes('collections.append'));
 assert.ok(result.source.includes('background "#112233"'));
 assert.equal(calls.length,6);
 assert.equal(contracts.length,4);
 assert.ok(contracts.every(c=>c.states.includes('draft')&&c.states.includes('entries')&&c.screens.includes('home')));
 assert.deepEqual(contracts.at(-1).events,['add','clear']);
 assert.equal(CLEA7PublicStudioAgent.requestedScreens('Pet ekrana i to je rokovnik'),5);
 assert.throws(()=>CLEA7PublicStudioAgent.lineRows('TITLE|Notes\nPAGE|home|Notes|Write',['TITLE','PAGE']));
 assert.deepEqual(CLEA7PublicStudioAgent.json('Plan:\n{"a":1}\n'),{a:1});
 assert.throws(()=>CLEA7PublicStudioAgent.json('{"a":1'));
 assert.throws(()=>CLEA7PublicStudioAgent.eventRows('SET|x|1\nEXPECT|x|1'));
 assert.deepEqual(CLEA7PublicStudioAgent.designRows('THEME|#112233|#ffffff|#335577|column\nH|Hi\nEND').nodes,[['h','Hi']]);
 const compiled=CLEA7BIL.compile(result.source);
 assert.ok(compiled.ir.ui.screens.length===1);
 const checked=await CLEA7Intelligence.verifyBIL(result.source,{metadata:{id:'staged_fixture',name:'Notes'},checks:result.checks});
 assert.ok(checked.receipt.results.s3.checks.every(x=>x.passed));
 const pages=['home','write','list','archive','settings'];
 const planned=await CLEA7PublicStudioAgent.generate('Pet ekrana za bilješke',{ask:async question=>{
  if(question.startsWith('Plan only the app title'))return {reply:'TITLE|Multi\n'+pages.map(id=>'PAGE|'+id+'|'+id+'|Local notes').join('\n')+'\nEND'};
  if(question.startsWith('Plan data and actions'))return {reply:'V|draft|Text\nV|entries|List<Text>\nE|add|append note\nE|clear|clear notes\nEND'};
  if(question.startsWith('Write event add:'))return {reply:JSON.stringify(add)};
  if(question.startsWith('Write event clear:'))return {reply:JSON.stringify(clear)};
  const page=pages.find(id=>question.startsWith('Design screen '+id+' '));
  if(page)return {reply:JSON.stringify({...screen,nodes:page==='write'?[['m','draft','Note'],['b','Add','add']]:page==='list'?[['o','entries'],['b','Clear','clear']]:[['h',page]]})};
  throw Error('Unexpected phase');
 }});
 const multi=CLEA7BIL.compile(planned.source);assert.equal(multi.ir.ui.screens.length,5);
 const tested=await CLEA7Intelligence.verifyBIL(planned.source,{metadata:{id:'multi_fixture',name:'Five screens'},checks:planned.checks});assert.ok(tested.receipt.results.s3.checks.every(x=>x.passed));
 console.log('FIVE_SCREEN_FIXTURE_NAVIGATION_AND_RUNTIME_PASS');
 console.log('STAGED_FIXTURE_REPAIR_DRAW_REAL_RUNTIME_PASS');
 if(!process.env.CLEA_REAL_MODEL_TEST)return;
 const realFetch=globalThis.fetch;
 globalThis.fetch=(url,init)=>realFetch(url,{...init,headers:{...init.headers,Origin:'https://clea7.brzoilokalno.com'}});
 const creator=CLEA7AppAuthoring.create({generate:(intent,{signal})=>CLEA7PublicStudioAgent.generate(intent,{signal,onStatus:message=>console.log('MODEL_STAGE',message.replace(/ · Qwen sastavlja plan · \d+ znakova$/,''))}),attempts:1});
 const proposal=await creator.propose('Napravi jednostavan rokovnik na bosanskom sa pet ekrana, unos bilješki, prikaz bilješki i brisanje svih bilješki.',{mode:'create',representation:'public-staged'});
 assert.ok(proposal.modelInvoked);assert.equal(proposal.application.bil.ir.ui.screens.length,5);
 assert.ok(proposal.agentTrace.some(t=>t.stage==='Runtime'&&t.passed));
 console.log('REAL_STAGED_QWEN_DRAW_BIL_RUNTIME_PASS',JSON.stringify({name:proposal.application.name,screens:proposal.application.bil.ir.ui.screens.length,checks:proposal.receipt.results.s3.checks,trace:proposal.agentTrace}));
 console.log('ACTUAL_MODEL_GENERATED_SOURCE',JSON.stringify(proposal.source));
})().catch(e=>{console.error('STAGED_AGENT_FAIL',e.message,JSON.stringify(e.trace||[]),e.stack);process.exitCode=1;});
