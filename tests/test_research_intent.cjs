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
