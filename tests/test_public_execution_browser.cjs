'use strict';
// Explicit transport fixture, with independent real browser-side compiler/Runtime.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
if(!globalThis.crypto)globalThis.crypto=require('node:crypto').webcrypto;
const root=path.resolve(__dirname,'..'),web=process.env.CLEA7_SOURCE_WEB||path.join(root,'studio');
for(const file of ['runtime','workbench/living','workbench/resources','workbench/resource-host','workbench/depth','workbench/bil-compiler','workbench/bil-runtime','workbench/working-cache','workbench/clea-core','workbench/format','workbench/plan','workbench/review','workbench/consumer','workbench/engine','workbench/intelligence','workbench/studio-operator','workbench/ai-authoring','workbench/public-plan','workbench/public-studio-brain'])vm.runInThisContext(fs.readFileSync(path.join(web,file+'.js'),'utf8'),{filename:file});
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/public-execution-transport.json'),'utf8'));
async function propose(value){return CLEA7AppAuthoring.create({generate:async()=>({reply:JSON.stringify(value)}),attempts:1}).propose('New fixture transport request',{mode:'create',representation:'engine'});}
(async()=>{
 const proposal=await propose(fixture);
 assert.equal(proposal.execution.model,'explicit-transport-fixture');
 assert.equal(proposal.application.bil.ir.globals.amount.type,'Number');
 assert.ok(proposal.receipt.results.s3.checks.some(c=>c.name==='event:advance'&&c.passed));
 const changed=structuredClone(fixture);changed.source=changed.source.replace('amount + 8','amount + 9');
 await assert.rejects(()=>propose(changed),/ne odgovara/);
 const falseProof=structuredClone(fixture);falseProof.execution.modelInvoked=false;
 await assert.rejects(()=>propose(falseProof),/potpun izvršeni projekat/);
 const failedBehavior=structuredClone(fixture);failedBehavior.checks[0].expect.amount=999;
 await assert.rejects(()=>propose(failedBehavior),/expectation failed/);
 assert.equal(CLEA7PublicBrain.classify('Nacrtaj nepoznat predmet za izložbu',false,null),'create');
 assert.equal(CLEA7PublicBrain.classify('Izradi potpuno novi eksperiment',false,null),'create');
 assert.equal(CLEA7PublicBrain.classify('Kako se računa geometrija?',false,null),null);
 let wire=null;
 globalThis.fetch=async(url,options)=>{wire={url,body:JSON.parse(options.body)};const raw=JSON.stringify(fixture),frames=[JSON.stringify({type:'status',message:'Actual fixture status'}),...Array.from({length:Math.ceil(raw.length/1800)},(_,i)=>JSON.stringify({type:'delta',text:raw.slice(i*1800,(i+1)*1800)})),JSON.stringify({type:'done'})].join('\n')+'\n';return new Response(frames,{headers:{'Content-Type':'application/x-ndjson'}});};
 const response=await CLEA7PublicPlan.requestText('Novel request',{authoring:{format:'bil.author/1',mode:'create',representation:'engine'}});
 assert.equal(JSON.parse(response.reply).sourceSHA256,fixture.sourceSHA256);
 assert.equal(wire.body.authoring.representation,'engine');assert.ok(wire.url.endsWith('/author/stream'));
 console.log('PUBLIC_EXECUTION_TRANSPORT_FIXTURE_REAL_COMPILER_RUNTIME_PASS; actualNeuralInference=false');
})().catch(error=>{console.error(error);process.exitCode=1;});
