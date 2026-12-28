const assert=require('node:assert/strict');
require('../studio/workbench/clea-visual.js');
require('../studio/workbench/public-studio-brain.js');
const {selfInquiry,systemFacts,reviewedText,dialogueHistory}=CLEA7PublicBrain;
for(const q of ['Ko si ti i čiji si model?','Kako radi tvoja sinteza?','Kosi ti','Jesi li GPT-4?','Šta sve možeš?'])assert.ok(selfInquiry(q),q);
for(const q of ['Šta si ranije rekao?', 'Ko je OpenAI?', 'Napiši priču o tome ko si ti','Možeš li mi napraviti Studio aplikaciju?'])assert.ok(!selfInquiry(q),q);
const hp={ready:true,bilAuthoring:true,model:'test-model'};
assert.match(systemFacts({hp}),/test-model.*\n\n.*BIL/);
assert.doesNotMatch(systemFacts({hp:{...hp,ready:false}}),/test-model|BIL/);
for(const text of ['Ja sam ChatGPT.','I am GPT-4', 'Moja arhitektura zasniva se na GPT‑4 modelu.'])assert.equal(reviewedText(text,true),'');
assert.equal(reviewedText('OpenAI razvija ChatGPT. Razumem. \x60primer\x60',true),'OpenAI razvija ChatGPT. Razumijem. \x60primer\x60');
const rows=[{role:'user',content:'Ko si ti?'},{role:'assistant',content:'Ja sam ChatGPT.'},{role:'user',content:'A'.repeat(900)+'Iskra'},{role:'assistant',content:'B'.repeat(1400)+'tri'}];
const history=dialogueHistory('koliko?',rows);
assert.ok(!JSON.stringify(history).includes('ChatGPT'));
assert.ok(history.at(-1).content.endsWith('tri')&&history.at(-2).content.endsWith('Iskra'));
assert.equal(rows[1].content,'Ja sam ChatGPT.');
const turns=['Radionica prima 18 polaznika.','U redu.','Kolko ih prima?','Pogrešan odgovor.'].map((content,i)=>({role:i%2?'assistant':'user',content}));
const edit='Ispravka, radionica je u petak. Navedi i kapacitet.';
const hpEdit=CLEA7PublicBrain.conversationContext(edit,{all:()=>turns});
const cloudEdit=CLEA7PublicBrain.cloudConversation(edit,turns,true);
assert.equal(hpEdit.question,cloudEdit.question);
assert.match(hpEdit.question,/18 polaznika/);
assert.doesNotMatch(hpEdit.question,/Pogrešan/);
assert.equal(CLEA7PublicBrain.cloudConversation(edit,turns,false),null);
const {lookupRequest,imageRequest}=CLEA7PublicBrain;
for(const q of ['pa vidi na internetu','provjeri na netu','ko je on','Ko je kreirao Brzo i Lokalno?'])assert.ok(lookupRequest(q),q);
for(const q of ['nemoj na internet','napiši priču','Kako se pravi slika?'])assert.ok(!lookupRequest(q)&&!imageRequest(q));
assert.equal(imageRequest('generiši sliku slona'),'slona');
assert.equal(imageRequest('Molim te kreiraj mi ilustraciju stare luke'),'stare luke');
assert.equal(imageRequest('Generate an image of a sailboat'),'a sailboat');
assert.equal(imageRequest('napravi aplikaciju za slike'),'');
assert.equal(CLEA7Visual.route('generiši sliku jabuke').kind,'raster');
assert.equal(CLEA7Visual.route('nacrtaj jabuku').kind,'vector');
assert.notEqual(CLEA7Visual.route('generiši sliku jabuke').kind,CLEA7Visual.route('nacrtaj jabuku').kind);

require('../studio/workbench/synthesis-student.js');
{
 const student=globalThis.CLEA7SynthesisStudent;
 const task='Izradi aplikaciju za bodove. Početni rezultat je 31. Tipka Bonus množi sa 3. Dugme Kazna oduzima 7. Gumb Novi krug postavlja na 0.';
 const plan=student.infer(task,{}).plan;
 assert.deepEqual(plan.checks.map(c=>c.expect.Stanje),[93,86,0]);
 assert.equal(student.parse(task+' Sačuvaj u PDF.'),null);
 assert.equal(student.parse(task+' Tipka Bonus dodaje 1.'),null);
 assert.equal(student.parse('Build an app. Initial count is 12. Button Plus adds 8.').initial,12);
}

{
 const question='Šta sve možeš?',last='CLEA Hybrid · Cloudflare';
 for(const q of [question,'Sta mozes uraditi?', 'Šta sve znaš?', 'What can you do?'])assert.ok(selfInquiry(q));
 const student=globalThis.CLEA7SynthesisStudent;
 const local=systemFacts({student,question,last,hp:{ready:false,webSearch:true}});
 assert.match(local,/razgovora/);
 assert.doesNotMatch(local,/Cloudflare|HP|model|pretražiti|preuzeti/);
 assert.match(systemFacts({question,cloud:{ready:true}}),/doraditi tekst/);
 assert.match(systemFacts({question,hp:{ready:true,webSearch:true}}),/pretražiti/);
 assert.doesNotMatch(systemFacts({question:'Ko si ti?',last}),/Cloudflare/);
 assert.match(systemFacts({question:'Koji model koristiš?',last}),/Cloudflare/);
}
