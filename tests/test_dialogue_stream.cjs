'use strict';
// Protocol regression only. An HTTP fixture exercises disconnects and status codes,
// not a language model. Never use its text as evidence of inference.
const assert=require('node:assert/strict');
const http=require('node:http');
require('../studio/workbench/public-studio-brain.js');
const {readChat}=globalThis.CLEA7PublicBrain;
let hits=0,scenario;
const server=http.createServer((req,res)=>{
 const n=++hits;
 if(scenario==='quota'){res.writeHead(429);res.end('{}');return;}
 res.writeHead(200,{'Content-Type':'application/x-ndjson'});
 const emit=event=>res.write(JSON.stringify(event)+'\n');
 if(scenario==='truncated'){emit({type:'delta',text:'partial'});emit({type:'error',message:'Model je dostigao granicu odgovora. Nepotpun rezultat nije završen plan.'});return res.end();}
 if(scenario==='reject'){emit({type:'error',message:'rejected'});return res.end();}
 emit({type:'delta',text:n===1?'partial':'čćš'});
 if(n===1||scenario==='twice')return res.end();
 res.end(JSON.stringify({type:'done',source:'test'}));
});
server.listen(0,'127.0.0.1',async()=>{
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  async function run(name,path='/chat/stream'){
   scenario=name;hits=0;
   const controller=new AbortController();
   return readChat(origin+path,{method:'POST',signal:controller.signal},{
    streaming:true,onFrame(){if(name==='stop')controller.abort();},onReconnect(){}
   });
  }
  assert.equal((await run('retry')).reply,'čćš');assert.equal(hits,2);
  await assert.rejects(run('twice'),/prekinuta/);assert.equal(hits,2);
  await assert.rejects(run('stop'),{name:'AbortError'});assert.equal(hits,1);
  await assert.rejects(run('quota'),/zahtjeva/);assert.equal(hits,1);
  await assert.rejects(run('truncated'),{code:'CLEA_TRUNCATED'});assert.equal(hits,1);
  await assert.rejects(run('reject'),/rejected/);assert.equal(hits,1);
  await assert.rejects(run('create','/author/stream'),/Nepoznat/);assert.equal(hits,0);
  console.log('HTTP interruption, UTF-8, retry ceiling, explicit stop, quota, errors and authoring isolation passed.');
 }catch(error){console.error(error);process.exitCode=1;}finally{server.close();}
});
const {cloudConversation,dialogueHistory}=globalThis.CLEA7PublicBrain;
const pair=(content)=>[{role:'user',content},{role:'assistant',content:'Odgovor'}];
const rows=['Izračunaj nagib krova','Na bosanskom','Objasni riječne delte','Kako nastaje rosa'].flatMap(pair);
assert.deepEqual(dialogueHistory('Nazad na prvu temu',rows).map(m=>m.content).filter((_,i)=>i%2===0),[rows[0].content,rows[2].content,rows[6].content]);
assert.equal(cloudConversation('Nastavi',rows,false),null);
assert.equal(cloudConversation('Nastavi',pair('kontakt@example.org'),true),null);
assert.equal(cloudConversation('Kada polazi tramvaj?',[],true),null);
assert.equal(cloudConversation('Nastavi',rows,true).history.length,6);
const topic=pair('Predloži izlet za školski razred');
const corrected=[...topic,...pair('Zašto pišeš na engleskom?'),...pair('Na bosanskom.')];
const resumed=cloudConversation('Vrati se na prethodnu temu.',corrected,true);
assert.deepEqual(resumed.history,topic);
assert.match(resumed.question,/^Odgovori na bosanskom/);
assert.match(cloudConversation('In English.',corrected,true).question,/^Respond in English/);
assert.equal(cloudConversation('Explain the greenhouse effect.',corrected,true).question,'Explain the greenhouse effect.');
{
 const rejected='Nisi me razumjela.';
 const reconsider=cloudConversation(rejected,corrected,true);
 assert.match(reconsider.question,/izlet za školski razred/);
 assert.deepEqual(reconsider.history,[]);
 const retry=cloudConversation('Vrati se na prethodnu temu.',[...corrected,...pair(rejected)],true);
 assert.deepEqual(retry.history,[]);
 assert.match(retry.question,/izlet za školski razred/);
 assert.equal(cloudConversation(rejected,pair('kontakt@example.org'),true),null);
}

for(const pref of ['Zašto mi odgovaraš na engleskom?', 'Na bosanskom.']){
 const replay=cloudConversation(pref,corrected,true);
 assert.deepEqual(replay.history,[]);
 assert.equal(replay.question,'Odgovori na bosanskom jeziku.\n'+topic[0].content);
 assert.equal(cloudConversation(pref,pair('Kakvo je vrijeme danas?'),true),null);
}
{
 const {conversationContext,reviewRevision}=globalThis.CLEA7PublicBrain;
 const old='Putuju bez karte i nikad se ne vrate kući';
 const h=pair('Predloži naslov za priču o vozovima.');
 h[1].content=old;
 const next='A da umjesto vozova budu brodovi?';
 const turn=conversationContext(next,{all:()=>h});
 assert.deepEqual(turn.history,[]);
 assert.ok(turn.question.includes(h[0].content)&&turn.question.includes(next)&&!turn.question.includes(old));
 assert.equal(cloudConversation(next,h,true).question,turn.question);
 assert.equal(reviewRevision(next,h,'Plove bez karte i nikad se ne vrate kući'),true);
 assert.equal(reviewRevision(next,h,'Posljednje sidro'),false);
 assert.equal(reviewRevision(next,h,'Priče sa stanice vozova'),true);
 assert.deepEqual(conversationContext('Zamijeni samo zadnju riječ',{all:()=>h}).history,h);
 assert.equal(cloudConversation(next,h,false),null);
 const changes=[...pair('Imam 6 polica.'),...pair('Zapravo, imam 7.')];
 const fresh=cloudConversation('Ispravka: osam. Koliko knjiga ako na svaku stanu tri?',changes,true);
 assert.deepEqual(fresh.history,[]);
 assert.match(fresh.question,/6 polica[\s\S]*7[\s\S]*osam/);
 assert.ok(!fresh.question.includes('Odgovor'));
 assert.equal(cloudConversation('Ispravka: za jučer.',pair('Kakav je danas kurs?'),true),null);
 assert.deepEqual(cloudConversation('Ponavljaš se.',h,true).history,[]);
}
{
 const h=pair('Predloži duhovit naziv za izložbu starih kofera.');
 const q='A da umjesto kofera izlažemo bicikle?';
 assert.equal(cloudConversation("Kada polazi tramvaj?",h,true),null); // transit stays on HP
 const result=globalThis.CLEA7PublicBrain.conversationContext(q,{all:()=>h});
 assert.ok(result.question.length<=180);
 assert.match(result.question,/Samo novi naziv na bosanskom\.$/);
 assert.doesNotMatch(cloudConversation(q,pair('Predloži tri slogana i naziv za izložbu.'),true).question,/Samo novi naziv/);
}
{
 const {reviewRevision}=globalThis.CLEA7PublicBrain;
 const q='Kako nastaje snijeg?';
 assert.match(cloudConversation(q,[],true).question,/^Odgovori na bosanskom/);
 assert.ok(reviewRevision(q,[],'Here is what you should know.'));
 assert.ok(reviewRevision(q,[],'Tukaj lahko vidite, kje so oblaki.'));
 assert.ok(!reviewRevision('Prevedi na engleski.',[],'Here is what you should know.'));
 assert.ok(!reviewRevision(q,[],'Kada je dovoljno hladno, vodena para prelazi u kristale leda.'));
}
