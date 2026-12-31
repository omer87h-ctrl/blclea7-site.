'use strict';
require('../scripts/train_public_research.cjs');
require('../razgovor/research.js');
const assert=require('node:assert/strict');
const subject=[{role:'user',content:'Ko je Nikola Tesla?'},{role:'assistant',content:'Odgovor modela ne smije postati upit.'},{role:'user',content:'ko je on'}];
assert.equal(CLEAResearch.queryFor('pa vidi na internetu',subject),'Nikola Tesla');
assert.equal(CLEAResearch.queryFor('pa vidi na internetu',[{role:'user',content:'Šta je moja lozinka?'}]),'');
assert.equal(CLEAResearch.queryFor('pa vidi na internetu',[]),'');
const [positive,negative]=[['proguglaj ko je arhitekt mosta','mozel pretražit izvore za komete','potrazi mi rijeku Unu','mozes li nac na netu podatke o vjetru','pogledaj na wikipediji kako nastaju zvijezde','provjeri na intrnetu kada cvjeta lavanda','pa provjeri to online','nadji mi izvore o satelitima','pretrazi web za listopadno drveće','možeš li to pronaći online','daj provjeri na mreži brzinu punjenja','vidi na netu šta je atol'],
['imaš li internet vezu','Možeš li tumačiti izvore','zašto internet kasni','prevedi izraz online bankarstvo','hajde da napravimo web servis','sjeti se o čemu smo pričali','provjeri ovu jednačinu','analiziraj ovaj izvor','Je li web dio interneta','Koja je razlika između leda i snijega','šta su online plaćanja','pročitaj tekst']];
assert.ok(positive.filter(CLEAResearch.wants).length>=11);
assert.deepEqual(negative.filter(CLEAResearch.wants),[]);
for(const [q,term] of [
 ['Pronađi naučne radove o retrieval augmented generation','retrieval augmented generation'],
 ['nađi mi studije o solarnoj energiji','solarnoj energiji'],
 ['Koja je najnovija verzija npm paketa marked?','marked'],
 ['Provjeri verziju npm paketa react-dom','react-dom'],
 ['Find research papers on neural compression','neural compression']
]){
 assert.equal(CLEAResearch.wants(q),true,q);
 assert.equal(CLEAResearch.queryFor(q),term,q);
}
for(const q of ['Nemoj tražiti studije o astmi','Pronađi radove o password: abc','Pronađi studije o a@example.org','Prevedi: pronađi radove o matematiki'])assert.equal(CLEAResearch.wants(q),false,q);
