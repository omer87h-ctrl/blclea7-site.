'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync('razgovor/auto-research.js','utf8');
const html=fs.readFileSync('index.html','utf8');
assert.match(html,/razgovor\/auto-research\.js\?v=[a-f0-9]{16}/);
assert.match(html,/automatski pretražuje web za obična javna pitanja/);

let online=true,mode='auto',classify=()=>null,social=()=>false;
const sent=[];
const context={
 location:{origin:'https://clea7.brzoilokalno.com'},
 navigator:{get onLine(){return online;}},
 document:{getElementById(id){return id==='clea-ai-task-mode'?{value:mode}:id==='clea-offline-help'?{checked:false}:null;}},
 CLEA7PublicBrain:{classify:q=>classify(q),selfInquiry:()=>false},
 CLEAIntent:{social:q=>social(q)},
 fetch:async(input,init)=>{sent.push({input,body:JSON.parse(init.body)});return {ok:true};}
};
context.globalThis=context;
vm.runInNewContext(source,context,{filename:'auto-research.js'});
const submit=(question,url='https://voting-crafty-protegee.ngrok-free.dev/chat/stream')=>
 context.fetch(url,context.CLEAAutoResearch(url,{method:'POST',body:JSON.stringify({question})}));

(async()=>{
 await submit('Koliko je star Sunčev sistem?');
 assert.equal(sent.at(-1).body.webSearch,true,'public factual chat automatically enables actual web research');

 classify=()=> 'create';
 await submit('Napravi novu aplikaciju');
 assert.equal(sent.at(-1).body.webSearch,undefined,'authoring is not rerouted into public search');
 classify=()=>null;

 for(const question of [
  'Moj token je privatni','Kako pretražiti bez interneta?', 'Ko je owner projekta?', 'Kako to misliš?', 'Napiši naslov za pekaru',

   '061 123 456',
   '+387 61 123 456',
   '0101990123456',
  'Moja adresa je Kralja Petra 12',
   'BA391290079401028494'
 ]){
  await submit(question);
  assert.equal(sent.at(-1).body.webSearch,undefined,'private content is not sent to web research: '+question);
 }
 online=false;
 await submit('Koja je najnovija verzija Nodea?');
 assert.equal(sent.at(-1).body.webSearch,undefined,'offline requests do not start remote research');
 online=true;

 mode='draw';
 await submit('Koja je najnovija verzija Nodea?');
 assert.equal(sent.at(-1).body.webSearch,undefined,'explicit non-chat modes are not rewritten');
 mode='auto';

 await submit('Koliko je star Sunčev sistem?','https://voting-crafty-protegee.ngrok-free.dev/health');
 assert.equal(sent.at(-1).body.webSearch,undefined,'health checks are not rewritten');
 await submit('Koliko je star Sunčev sistem?','https://example.test/chat/stream');
 assert.equal(sent.at(-1).body.webSearch,undefined,'only the configured CLEA endpoint is rewritten');

 await submit('Koliko je star Sunčev sistem?','https://example.test/voting-crafty-protegee.ngrok-free.dev/chat');
 assert.equal(sent.at(-1).body.webSearch,undefined);
 const expected=fs.readFileSync('razgovor/auto-research.js');
 const crypto=require('node:crypto');
 const version=crypto.createHash('sha256').update(expected).digest('hex').slice(0,16);
 assert.ok(html.includes('razgovor/auto-research.js?v='+version),'home entry uses the exact research script content version');
 console.log('AUTO_RESEARCH_CHECKS 10 passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
