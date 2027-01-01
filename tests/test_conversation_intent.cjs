'use strict';
const assert=require('node:assert/strict');
require('../razgovor/intent.js');
require('../studio/workbench/clea-visual.js');
require('../studio/workbench/public-studio-brain.js');
const {selfInquiry,classify,conversationContext,cloudConversation,dialogueHistory,vectorPlan}=CLEA7PublicBrain;
const {route}=CLEA7Visual;
for(const q of ['Možeš li mi nacrtati tirkizni čajnik?', 'Daj mi sliku tirkizni čajnik','genetisi sliku tirkizni čajnik','Hajde, skiciraj tirkizni čajnik','Can you draw a tirkizni čajnik?']){
 assert.equal(route(q)?.drawPrompt,'Nacrtaj tirkizni čajnik',q);
}
for(const q of ['Možeš li crtati?', 'Jel znaš koristit Draw?', 'Možeš li generisati slike?', 'Imaš li pristup internetu?', 'Can you draw?', 'Znaš li napraviti aplikaciju?']){
 assert.ok(selfInquiry(q),q);
 assert.equal(route(q),null,q);
 assert.equal(classify(q,false,''),null,q);
}
for(const q of ['Prevedi: nacrtaj kuću','Nemoj generisati sliku miša','Kako da napravim sliku','Možeš li objasniti kako nacrtati oblak?','Napravi aplikaciju za slike','Napiši priču o slonu','Možeš li mi napisati recept za kolač od jabuka?'])assert.equal(route(q),null,q);
assert.equal(classify('Možeš li mi napraviti aplikaciju za unos bodova?',false,''),'create');
const pair=(u,a)=>[{role:'user',content:u},{role:'assistant',content:a}];
const topic=pair('Smisli ime za radnju sa šeširima','Zlatni obod');
const rows=topic.concat(pair('Gdje su Alpe?','U Evropi.'),pair('Kako rade oblaci?','Voda'),pair('Kako radi trajekt?','Prevozi putnike'));
assert.deepEqual(dialogueHistory('Kako bi reklamirala Zlatni obod?',rows).slice(0,2),topic);
const turns=pair('Rasporedi 71 karticu na 7 polica.','Zastarjeli odgovor').concat(pair('ma ipak imam 9 polica','Pogrešan rezultat'));
const question='a kolko onda ostane?';
const local=conversationContext(question,{all:()=>turns}),cloud=cloudConversation(question,turns,true);
assert.equal(local.question,cloud.question);
assert.match(local.question,/71.*7 polica.*9 polica/s);
assert.doesNotMatch(local.question,/Zastarjeli|Pogrešan/);
assert.equal(cloudConversation(question,turns,false),null);
assert.equal(cloudConversation(question,turns.concat(pair('token=private','tajna')),true),null);
assert.equal(conversationContext('Koja je glavna tema Odiseje?',{all:()=>turns}).question,'Koja je glavna tema Odiseje?');
const doc={title:'Oblici',layers:[['osnova','#999999',['oval',370,240,200,170]],['linija','#112299',['bar',310,180,460,260,16]],['vrh','#EE8800',['oval',460,260,18,25]]]};
const plan=vectorPlan(JSON.stringify(doc));
assert.equal(plan.operations[1].nodes[0].children[0].points.length,32);
doc.layers[0][2][1]=-10;
assert.throws(()=>vectorPlan(JSON.stringify(doc)));
console.log('Shared intent, corrections, role retention, consent and geometry passed');
{
 const turns=pair('Napiši kratku poruku za koncert za prijatelje.','Odbačeni odgovor.')
 .concat(pair('Ma ne tako službeno, prijatelji su.','Drugi stari odgovor.'));
 const q='A sad bez spominjanja koncerta i u četiri riječi.';
 const brief=conversationContext(q,{all:()=>turns}).question;
 assert.match(brief,/koncert za prijatelje/);
 assert.match(brief,/ne tako službeno/);
 assert.doesNotMatch(brief,/odgovor/i);
 assert.equal(brief,cloudConversation(q,turns,true).question);
 assert.equal(CLEAIntent.select(brief,'1. Sutra je veliki koncert.\n2. Vidimo se sutra!\n3. Sutra zajedno dižemo krov!'),'Sutra zajedno dižemo krov!');
 assert.equal(CLEAIntent.select(brief,'Vidimo se na koncertu.'),'');
 assert.equal(CLEAIntent.select('Običan zahtjev','Prvi red\nDrugi red'),'Prvi red\nDrugi red');
 assert.equal(cloudConversation(q,turns,false),null);
 assert.equal(conversationContext('Napiši kod za prikaz poruke.',{all:()=>turns}).question,'Napiši kod za prikaz poruke.');
}

{
 const q='Koliko nas je na jedrlici?';
 const start=pair('Na jedrilici je 6 osoba.','U redu.').concat(pair('Ispravka, ipak nas je 9.','Devet.'));
 const rows=start.concat(pair('Kada je proljeće?','U martu.'),pair('Šta je ritam?','Muzika.'),pair('Kako se igra šah?','Na ploči.'));
 for(const ask of [q,'Koliko nas je na jedrilci?', 'Ko je na jedriilci?']){
  const h=conversationContext(ask,{all:()=>rows}).history;
  assert.deepEqual(h.slice(0,4),start);
  assert.equal(h.length,6);
  assert.deepEqual(cloudConversation(ask,rows,true).history,h);
 }
 const sensitive=rows.map((r,i)=>i===2?{...r,content:'Ispravka, lozinka=abc123'}:r);
 assert.doesNotMatch(JSON.stringify(cloudConversation(q,sensitive,true)),/jedrilici|lozinka/);
 const newTopic=rows.concat(pair('Đe si ba?','Tu sam.'),pair('Šta ima?', 'Pričaj!'));
 assert.ok(dialogueHistory('nastavi',newTopic).some(r=>r.content.includes('šah')));
}
{
 const bad='Ja sam virtualni asistent koji radi na serverima OpenAI-ja.';
 const brain=CLEA7PublicBrain;
 for(const sample of [bad,'Ja sam na **OpenAI** serverima.','Radim na poslužiteljima OpenAI-ja.','I am hosted on OpenAI servers.'])
  assert.equal(brain.reviewedText(sample,true),'',sample);
 for(const sample of ['OpenAI je razvio GPT-OSS.','Na serverima OpenAI-ja dostupne su usluge.', 'Možeš koristiti Google Cloud.'])
  assert.equal(brain.reviewedText(sample,true),sample);
 assert.ok(!JSON.stringify(dialogueHistory('šta ima',pair('gdje si',bad))).includes('OpenAI'));
 for(const q of ['Đe si ba?', 'hej, gdje si?', 'šta ima', 'Kako si?'])assert.ok(CLEAIntent.social(q));
 for(const q of ['Gdje si to pročitala?', 'Šta ima novo u Sarajevu?', 'Kako si izračunala?', 'Prevedi: gdje si'])assert.ok(!CLEAIntent.social(q));
 const question='Na čijim serverima radiš?';
 assert.ok(selfInquiry(question));
 assert.doesNotMatch(brain.systemFacts({question,hp:null,cloud:null}),/HP|OpenAI|Cloudflare/);
 assert.match(brain.systemFacts({question,cloud:{ready:true}}),/Cloudflare/);
 assert.ok(!selfInquiry('Kako da postavim svoj program na server?'));
}
async function streamedIdentityGuard(){
 const frames=[],queries=[];
 const bad='Ja sam virtualni asistent koji radi na serverima OpenAI-ja.';
 const read=async(url,options,events)=>{
  const packet=JSON.parse(options.body);
  queries.push(packet);
  const reply=queries.length===1?bad:'Evo me! Kako si ti?';
  events.onFrame({type:'delta'},reply);
  return {reply,sources:[]};
 };
 const options={body:JSON.stringify({question:'gdje si',history:topic})};
 const r=await CLEAIntent.checkedChat(read,'/chat/stream',options,{onFrame:f=>frames.push(f)});
 assert.equal(r.reply,'Evo me! Kako si ti?');
 assert.equal(frames.length,0);
 assert.equal(queries.length,2);
 assert.ok(!JSON.stringify(queries).includes('OpenAI'));
 assert.deepEqual(queries[1].history,topic);
}
streamedIdentityGuard().catch(e=>{console.error(e);process.exitCode=1;});

{
 const history=pair('Kakvo je vrijeme u Tuzli?', 'Vedro.').concat(pair('Kada ide tramvaj?','Prema objavljenom redu vožnje.'));
 const q='Osmisli duhovit slogan za prodavnicu kišobrana.';
 assert.deepEqual(dialogueHistory(q,history),[]);
 assert.deepEqual(cloudConversation(q,history,true).history,[]);
 assert.ok(dialogueHistory('Napiši stih za taj grad.',history).length>0);
 assert.ok(dialogueHistory(q,pair('Zovem radnju Kišobran','U redu.')).length>0);
 assert.ok(dialogueHistory(q,pair('Odgovaraj na engleskom','Sure.')).length>0);
 assert.equal(cloudConversation(q,pair('lozinka=private','OK'),true),null);
}
