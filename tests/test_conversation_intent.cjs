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
