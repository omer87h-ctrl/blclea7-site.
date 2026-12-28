'use strict';
for(const name of ['workbench/bil-compiler','workbench/bil-runtime','sense-lexicon','sense-engine'])require('../sense/'+name+'.js');
async function run(analyze){
const job='Obavezno je poznavanje Excela, dvije godine iskustva i vozačka dozvola B kategorije.';
for(const [duration,mismatch] of [['godinu dana',true],['18 mjeseci',true],['dvije godine',false],['tri godine',false]]){
const r=await analyze('Koristim Excel. Imam '+duration+' iskustva.',job);
const req=k=>r.requirements.find(v=>v.key===k);
if(req('experience_months')?.minimumMonths!==24||req('experience_months').priority!=='mandatory'||req('experience_months').mismatch!==mismatch||req('excel')?.minimumMonths!==null||req('driver_b')?.status!=='notfound')throw Error(duration);
}
for(const [text,months] of [['Potrebne su tri godine iskustva u Excelu.',36],['Minimum two years of experience in Excel.',24],['Obavezno 2,5 godine iskustva u Excelu.',30]]){
const r=await analyze('Koristim Excel.',text);
if(r.requirements.length!==1||r.requirements[0].minimumMonths!==months)throw Error(text);
}
return '7 Sense Runtime cases passed';
}
run((cvText,jobText)=>new globalThis.CLEA7Sense.SenseEngine().analyze({cvText,jobText})).then(console.log).catch(e=>{console.error(e);process.exitCode=1});
