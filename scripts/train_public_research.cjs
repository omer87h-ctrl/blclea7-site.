'use strict';
// Deterministic binary web intent classifier. Original generated examples, no chat records.
// node scripts/train_public_research.cjs checks the released quantized model.
function features(q){
 const tokens=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z]+/g)||[];
 const ids=new Set();
 for(const t of tokens.slice(0,18)){
  const s='^'+t+'$';
  for(let i=0;i<s.length;i++)for(let n=3;n<=5&&n+i<=s.length;n++){
   let h=0;for(let j=i;j<i+n;j++)h=Math.imul(31,h)+s.charCodeAt(j)|0;
   ids.add(h&2047);
  }
 }
 return [...ids];
}
function score(ids,w){
 let y=w[8196],scale=1/Math.sqrt(ids.length||1);
 for(let j=0;j<4;j++){
  let v=0;for(const id of ids)v+=w[id*4+j];
  y+=Math.tanh(v*scale)*w[8192+j];
 }
 return 1/(1+Math.exp(-y));
}
function train(){
 let seed=1971;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const w=Array.from({length:8197},()=>rand()*.1-.05);
 const rows=[];
 for(const [label,verbs] of [[1,['potraži na webu','provjeri na internetu','pogledaj na netu','pretraži internet','vidi online','nađi na internetu','istraži web','pretraži','potraži izvore','traži na Wikipediji','provjeri izvore','search the web','look it up online','find online','pretrazi internet','provjeri online','vidi na webu','pogledaj na internetu','pretaži web','pretrazi','provjeri na netu','izguglaj','vidi na internetu','pretrži internet']],[0,['objasni','napravi aplikaciju','nacrtaj','provjeri moj kod','ko je','šta je','kako radi','kakva je','kreiraj','otvori studio','objasni internet','provjeri račun','kako koristiti internet','zašto nemaš internet','napravi web stranicu','web aplikacija','pogledaj sliku','generiši sliku','vidi ovo','jesi li online','radi li internet','znaš li','internet','reci mi','napravi igru','kako si','ko si ti','mogu li online','šta sve možeš','zaboravi','what is','calculate']]]){
  for(const v of verbs)for(const p of ['','molim te ','hajde ','pa '])for(const topic of ['',' planine',' brzinu svjetlosti',' podatke za danas',' zašto se nebo plavi',' historiju Sarajeva'])rows.push([features(p+v+topic),label]);
 }
 for(const neg of ['nemoj','ne treba','ne želim','nemoj mi','ne','bez'])for(const task of [' pretraživati internet',' tražiti online',' pretraži web',' provjeravati na internetu',' potraži na netu',' pretražuj internet'])rows.push([features(neg+task),0]);
 // More varied phrasing and hard negatives. Testing phrases below remain held out.
 for(const [label,verbs] of [[1,['potraži','potraži mi','pronađi na webu','pronađi online','nađi online','pronaći na internetu','možeš li potražiti','izguglaj mi','proguglaj','provjeri preko interneta','istraži na mreži','pogledaj wikipediju','traži na netu','provjeri na webu','nađi mi izvore','pretraži web za','potraži podatke o','potraži na netu','možeš li provjeriti online','search online','find sources for','provjeri to na netu','pretraži wikipediju']],
 [0,['je li to moguće','pričaj o internetu','imaš li pristup internetu','možeš li koristiti internet','možeš li objasniti','izvori energije','objasni web','provjeri tvrdnju','provjeri mi rezultat','gdje se nalazi','potrebna mi je aplikacija','želim da nacrtaš','govorili smo o','da li možeš nacrtati','generiši sliku','reci nešto o','kako to da','možeš li pisati','how do I','do you have internet','je li stranica online','provjeri tačnost','zašto ne možeš na internet']]]){
  for(const verb of verbs)for(const prefix of ['','ajde ','mozes li ','molim ','sad '])
   for(const subject of ['',' klizišta',' letove ptica iznad mora',' porijeklo broja pi',' dugačke viseće mostove',' cijenu struje u januaru',' drvo u Japanu',' plan za planinarenje',' klimu na ostrvima',' Arhimedov zakon',' to',' odakle je ovaj pisac'])
    rows.push([features(prefix+verb+subject),label]);
 }
 for(let e=0;e<23;e++){
  for(let i=rows.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]}
  for(const [ids,label] of rows){
   const d=.075*(label-score(ids,w)),scale=1/Math.sqrt(ids.length);
   for(let j=0;j<4;j++){
    let z=0;for(const id of ids)z+=w[4*id+j];
    const h=Math.tanh(z*scale),grad=d*w[8192+j]*(1-h*h)*scale;
    for(const id of ids)w[4*id+j]+=grad;
    w[8192+j]+=d*h;
   }
   w[8196]+=d;
  }
 }
 // V8/libm tanh results can differ by a few ulps. Keep the scale portable.
 const scale=Number((Math.max(...w.map(Math.abs))/127).toPrecision(12));
 return {scale,weights:w.map(x=>Math.round(x/scale)),rows:rows.length};
}
const model=train(),weights=model.weights.map(v=>v*model.scale);
function wants(q){
 if(!q||q.length>600||/\b(?:ne|nemoj\w*|bez|offline|stop|no|not|don't|prevedi|translate|nacrtaj|napravi|kreiraj|build|create|draw|generiši|generisi|privat\w*|token|password|lozink\w*|jmbg|iban|api)\b|@|https?:|[0-9]{7}/iu.test(q))return false;
 // Require evidence of research intent in addition to the classifier.
 // Hash collisions must not turn normal follow-ups into a search.
 const t=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(!/\b(?:\w*traz\w*|\w*gugl\w*|\w*netu?\b|online|web\w*|mrezi|wikipedi\w*|search|find|look up|(?:pronadi|nadji|nađi|provjeri|potvrdi)\b.*\bizvor\w*)/.test(t))return false;
 return score(features(q),weights)>=.85;
}
const groups=[["provjeri na intrnetu kada cvjeta lavanda","pa vidi na internetu","možeš li to pronaći online","pogledaj na webu šta je karst","pretraži mi najnovije vijesti","potraži na internetu kako lete jedrilice","vidi na netu ima li snijega","daj pretrazi za Mostar","istraži na internetu mostove","search online for astronomy","provjeri ovo na internetu","pogledaj online izvore"],["prevedi riječ internet","da li imaš pristup internetu","kako napraviti web aplikaciju","generiši crtež kita","objasni mi šta je online banka","ne traži na internetu","nemoj pretraživati web","ne provjeravaj na internetu","ko je autor ove knjige","dodaj još jedno dugme","izračunaj 335 puta 62","je li radiš bez interneta"]];
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const output=path.join(__dirname,'../razgovor/research.js');
if(require.main===module&&process.argv.includes('--write')){
 const line='const weights='+JSON.stringify(model.weights)+'.map(v=>v*'+model.scale+');';
 fs.writeFileSync(output,fs.readFileSync(output,'utf8').replace(/^const weights=.*$/m,line));
}
const release=fs.readFileSync(path.join(__dirname,'../razgovor/research.js'),'utf8');
assert.ok(release.includes('const weights='+JSON.stringify(model.weights)+'.map(v=>v*'+model.scale+');'));
require('../razgovor/research.js');
for(const q of groups.flat())assert.equal(globalThis.CLEAResearch.wants(q),wants(q));
const tp=groups[0].filter(wants).length,fp=groups[1].filter(wants).length;
console.log({rows:model.rows,tp,fp,positive:groups[0].length,negative:groups[1].length});
assert.ok(tp>=10&&fp===0);
