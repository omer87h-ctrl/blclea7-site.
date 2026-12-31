'use strict';
const assert=require('node:assert/strict');
require('../razgovor/intent.js');
require('../studio/workbench/public-studio-brain.js');
const {dialogueHistory}=CLEA7PublicBrain;
const pair=(u,a='U redu.')=>[{role:'user',content:u},{role:'assistant',content:a}];
// New dialogue combinations, in-domain vocabulary. Rotate three distractors
// plus the final topic so retrieval cannot pass by always taking the first turn.
const tasks=[
 ['Planiram otvoriti pekaru.','Kakav kvasac mi treba?'],
 ['Počela je sjetva u vrtu.','Kad slijedi zalijevanje?'],
 ['Kupio sam automobil.','Kolika je potrošnja?'],
 ['Sastavljam bicikl.','Je li lanac prekratak?'],
 ['Na tavanu čuvam staru gitaru.','S kojim akordima početi?'],
 ['U subotu igramo fudbal.','Gdje je stadion?'],
 ['Vratili smo se s planine.','Kakva je staza?'],
 ['Tražim apartman.','Je li moguća rezervacija?'],
 ['Kasni autobus.','Koji je peron?'],
 ['Uskoro slijeće avion.','Gdje preuzimam prtljag?'],
 ['Imam važan ispit.','Kako rasporediti gradivo?'],
 ['Tražim posao.','Kako izgleda intervju?'],
 ['Kupac čeka.','Koliki popust dati?'],
 ['Sređujem skladište.','Je li inventar gotov?'],
 ['Razmišljam o kreditu.','Kolika je kamata?'],
 ['Radimo kratki film.','Šta traži reditelj?'],
 ['Završio sam rukopis.','Predloži naslov za roman.'],
 ['Odabrana je nova kamera.','Kako izabrati objektiv?'],
 ['Ovo je početna skica.','Kako se izvlači kontura?'],
 ['Pripremam animaciju.','Koliko je trajanje?'],
 ['Zanima me modeliranje.','Kako se mijenja tekstura?'],
 ['Koristim Python.','Pojasni algoritam.'],
 ['Uređujem aplikaciju.','Gdje se uključuje izvoz?'],
 ['Nemam internet.','Jesu li pouzdani ovi izvori?'],
 ['Treba uključiti Sense.','Zašto kasne titlovi?'],
 ['Sastavljamo ormar.','Je li stabilna polica?'],
 ['Oštećena je fasada.','Kada popravljati krov?'],
 ['Vježbamo razlomak.','Kako se radi množenje?'],
 ['Najavljena je kiša.','Hoće li biti vjetra?'],
 ['Imamo novo štene.','Gdje je veterinar?'],
 ['Sutra slavim rođendan.','Kako odabrati poklon?'],
 ['Spremam se za maraton.','Kako se gradi kondicija?'],
 ['Slaba je baterija.','Koji punjač odgovara?'],
 ['Posmatram planetu.','Koji teleskop preporučuješ?'],
 ['Otvaram pčelinjak.','Kako čuvati vosak?'],
 ['Kupili smo brod.','Koje sidro uzeti?'],
 ['Pripremam ručak.','Koji sastojci nedostaju?'],
 ['Proučavam šahovsko otvaranje.','Kad je dozvoljena rokada?']
];
function evaluate(){
 const missed=[];
 for(const [i,[u,q]] of tasks.entries()){
  const rows=[7,13,23,34].map(n=>tasks[(i+n)%tasks.length][0]);
  rows.splice(i%2,0,u);
  const out=dialogueHistory(q,rows.flatMap(x=>pair(x)));
  assert.ok(out.length<=6);
  if(!out.some(x=>x.content===u))missed.push(i);
 }
 return missed;
}
const before=evaluate();
require('../razgovor/relevance.js');
const after=evaluate();
console.log('Retained older turn, lexical only',tasks.length-before.length,'with encoder',tasks.length-after.length,'of',tasks.length,'missed indices',after);
assert.ok(before.length-after.length>=20);
const unrelated=['Gdje je Novi Travnik?','Da li da odem?','Zbog čega?'].flatMap(x=>pair(x));
const older=(u,q)=>dialogueHistory(q,[...pair(u),...unrelated]).some(x=>x.content===u);
assert.ok(!older('Kupio sam brod.','Koliko traje utakmica?'));
assert.ok(!older('Kontakt za brod je test@example.org','Koje sidro?'));
const turns=[...pair('Kupio sam brod od šest metara.'),...pair('Ispravka, osam metara.'),...unrelated];
const memory=dialogueHistory('Kakvo sidro trebam?',turns);
assert.ok(memory.some(x=>x.content.includes('osam metara')));
assert.ok(memory.some(x=>x.content.includes('šest metara')));
assert.equal(CLEAIntent.relevant('Koje sidro?',[pair('brod'),pair('brod'),pair('drugo')],/never/),undefined);
assert.equal(CLEAIntent.relevant('Koje sidro?',[pair('brod'),pair('brod')],/never/),undefined);
assert.equal(CLEAIntent.relevant('Kakav punjač?', [pair('baterija'),pair('punjač'),pair('more')],/never/)[0].content,'punjač');
assert.equal(memory.length,4);
const testHistory=[...turns,...pair('Zašto je nebo plavo?','Zbog raspršenja svjetlosti.')];
assert.ok(!dialogueHistory('Da li mi je potrebno sidro?',testHistory).some(x=>x.content.includes('nebo')));
assert.ok(dialogueHistory('Uporedi sidro i ovo posljednje.',testHistory).some(x=>x.content.includes('nebo')));
assert.ok(dialogueHistory('Je li sidro plavo?',testHistory).some(x=>x.content.includes('nebo')));
const equipment='Koji pretvarač preporučuješ za putovanje?';
assert.ok(CLEAIntent.unsupportedRating(equipment, pair('Moj ulaz je 24 V.','Preporučujem 1000 W.'),'Uzmi 1000 W.'));
assert.ok(!CLEAIntent.unsupportedRating(equipment, pair('Moj ulaz je 24 V.'),'Provjeri podržava li 24V.'));
assert.ok(!CLEAIntent.unsupportedRating('Izračunaj snagu.', [], 'Dobijemo 120 W.'));
assert.ok(!CLEAIntent.unsupportedRating(equipment, [], 'Koji napon podržava uređaj?'));
