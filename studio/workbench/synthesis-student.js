'use strict';
// Same inference module for the owner SDK and the public browser. No teacher,
// code evaluation, persistent memory or network authority beyond pinned assets.
(function(s){
const pin={bytes:225445,sha256:'702850d0d28dbaa6bcfef2e8b0d5246dba66fac770be591bd289038da29d95e5'};
const base=typeof document==='object'&&document.currentScript?new URL('.',document.currentScript.src).href:null;
let pending;
function load(){
 if(!pending){
  const a=s.CLEA7ChatAssets;
  pending=a.read(a.local('student-weights.json',base),256000,pin).then(r=>r.value).catch(e=>{pending=null;throw e;});
 }
 return pending;
}
function dense(input,weights,bias){
 const result=bias.slice();
 for(let i=0;i<input.length;i++)if(input[i])for(let j=0;j<result.length;j++)result[j]+=input[i]*weights[i*result.length+j];
 return result;
}
function forward(x,[w,b,v,c]){return dense(dense(x,w,b).map(Math.tanh),v,c);}
function round(n){const f=Math.floor(n);return n-f===.5?f+Math.abs(f%2):Math.round(n);}
function predictProfile(row,dimension,m){
 const reverse=row.indexOf(null)>2,values=reverse?row.slice().reverse():row,i=values.indexOf(null);
 if(i<1||i>2||values.some((w,k)=>k!==i&&(!Number.isInteger(w)||w<1||w>99)))throw Error('Navedi šest širina od 1 do 99. Jednu unutrašnju širinu zamijeni znakom ?.');
 const center=(values[i-1]+values[i+1])/2,x=values.filter(w=>w!==null).map(w=>(w-center)/32).concat(i===1?1:-1);
 const delta=forward(x,m.weights)[0]+(dimension===3?forward(x,m.delta)[0]:0);
 return Math.min(99,Math.max(1,round(center+8*delta)));
}
const normal=q=>q.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim().replace(/\.$/,'');
const mathOps=[
 ['x + y',(x,y)=>x+y,'+'],['x - y',(x,y)=>x-y,'−'],['x * y',(x,y)=>x*y,'×'],
 ['x / y',(x,y)=>x/y,'÷'],['x + x * y / 100',(x,y)=>x+x*y/100,'Uvećaj za %'],
 ['x - x * y / 100',(x,y)=>x-x*y/100,'Umanji za %'],['x * y / 100',(x,y)=>x*y/100,'Izračunaj %']
];
// The network predicts measured behaviour at several input points. Decode
// against a bounded algebra and reject uncertain or ambiguous matches.
function operation(term,m){
 if(!m.terms.includes(term))return null;
 const grams=new Set(),word='^'+term+'$';
 for(const n of [2,3,4])for(let j=0;j+n<=word.length;j++)grams.add(word.slice(j,j+n));
 const pred=forward(m.vocab.map(k=>grams.has(k)?1/Math.sqrt(grams.size):0),m.weights);
 const ranked=mathOps.map(op=>({op,error:Math.max(...m.probes.map(([a,b],i)=>Math.abs(pred[i]-op[1](a,b)/m.scale[i])))})).sort((a,b)=>a.error-b.error);
 return ranked[0].error<.015&&ranked[1].error-ranked[0].error>.002?ranked[0].op:null;
}
function parse(q){
 if(typeof q!=='string'||q.length>1200)return null;
 const text=normal(q);
 let r=text.match(/^(?:(?:nacrtaj|dopuni|napravi|izradi|modeliraj|draw|complete|create) )?([23])d (?:profil|profile)(?: (?:sirina|widths))?\s*:?\s*((?:\d{1,2}|\?)(?:(?:\s*[,;]\s*|\s+)(?:\d{1,2}|\?)){5})$/);
 if(r&&r[2].includes('?'))return {type:'profile',dimension:+r[1],row:r[2].split(/\s*[,;]\s*|\s+/).map(x=>x==='?'?null:+x)};
 const task=text.replace(/^(?:molim )?(?:napravi|kreiraj|izradi|build|create|make) (?:mi )?(?:a |an )?/,'');
 r=task.match(/^(?:aplikaciju iz niza|app from sequence)\s*:?\s*(-?\d{1,4}(?:\s*[,;]\s*-?\d{1,4}){4})$/);
 if(r)return {type:'series',row:r[1].split(/[,;]/).map(Number)};
 r=task.match(/^(?:(?:moderan|moderni|modern|jednostavan|simple) )?(?:kalkulator|kalucator|calculator|aplikaciju za racunanje|racunalo)(?: (?:za |sa |for |with )?([a-z ,;]+))?$/);
 if(r){
  const terms=r[1]?r[1].split(/(?:\s*[,;]\s*| (?:i|and|te) )/):['saberi','oduzmi','pomnozi','podijeli'];
  if(terms.length<=7&&terms.every(t=>/^[a-z]{2,20}$/.test(t)))return {type:'action',terms};
 }
 return null;
}
function builder(title){
 const operations=[{tool:'project.create',title,grammar:'classic',screen:'home'}],nodes=[],checks=[];
 return {
  nodes,checks,declare(source){operations.push({tool:'bil.declaration',source});},
  event(key,label,body){
   operations.push({tool:'bil.event',source:'on '+key+' { '+body+' }'});
   nodes.push({kind:'button',id:key+'_btn',label,runs:key});
  },
  finish(){return {format:'clea7.studio-tools/1',operations:[...operations,{tool:'ui.compose',screen:'home',nodes}],checks};}
 };
}
function calculator(terms,m){
 const actions=terms.map(t=>operation(t,m));
 if(actions.includes(null)||new Set(actions).size!==actions.length)return null;
 const b=builder('Kalkulator');
 for(const key of ['x','y']){
  b.declare('let '+key+' = 0');
  b.nodes.push({kind:'input',id:key+'_field',bind:key,label:key==='x'?'Prvi broj':'Drugi broj'});
 }
 b.declare('let Rezultat = 0');b.declare('let Poruka = ""');
 b.nodes.push({kind:'show',id:'out',bind:'Rezultat'},{kind:'show',id:'note',bind:'Poruka'});
 actions.forEach(([expr,fn,label],i)=>{
  const flow='calc_'+i,body='Rezultat = '+expr+'; Poruka = ""';
  b.event(flow,label,expr==='x / y'?'if y == 0 { Poruka = "Dijeljenje nulom nije moguće."; Rezultat = 0 } else { '+body+' }':body);
  const x=36+i*6,y=3;
  b.checks.push({flow,inputs:{x,y},expect:{Rezultat:fn(x,y),Poruka:''}});
  if(expr==='x / y')b.checks.push({flow,inputs:{x,y:0},expect:{Rezultat:0,Poruka:'Dijeljenje nulom nije moguće.'}});
 });
 b.event('clear_all','Očisti','x = 0; y = 0; Rezultat = 0; Poruka = ""');
 b.checks.push({flow:'clear_all',inputs:{x:9,y:7},expect:{x:0,y:0,Rezultat:0,Poruka:''}});
 return b.finish();
}
function series(row,m){
 const coeff=dense(row.map(n=>n/100),m.weights,[0,0,0]).map(v=>round(v*50)),[a,b,c]=coeff;
 const term=i=>a*(i-2)**2+b*(i-2)+c;
 if((!a&&!b)||coeff.some(n=>Math.abs(n)>64)||row.some((n,i)=>term(i)!==n))return null;
 const p=builder('Vrijednosti niza');
 for(const line of ['import math','let Indeks = 0','derive argument = Indeks - 2',
  'derive Vrijednost = ('+a+') * argument * argument + ('+b+') * argument + ('+c+')'])p.declare(line);
 for(const key of ['Indeks','Vrijednost'])p.nodes.push({kind:'show',id:key+'_out',bind:key});
 p.event('advance','Sljedeći','Indeks = math.clamp(Indeks + 1, 0, 1000)');
 p.event('back','Prethodni','Indeks = math.clamp(Indeks - 1, 0, 1000)');
 p.event('reset','Početak','Indeks = 0');
 for(const [j,i] of [1,2,3,4,5,6,5,0].entries())p.checks.push({flow:j<6?'advance':j===6?'back':'reset',expect:{Indeks:i,Vrijednost:row[i]??term(i)}});
 return p.finish();
}
function profile({row,dimension},m){
 const predicted=predictProfile(row,dimension,m),widths=row.map(v=>v??predicted),max=Math.max(...widths);
 const points=Array.from({length:11},(_,i)=>[1000*(widths[i>>1]+widths[Math.ceil(i/2)])/(2*max),100*i]);
 const p=builder('Profil'),base={id:'artwork',label:'Profil'};
 if(dimension===3){
  p.declare('let view_x = 12');p.declare('let view_z = 15');
  p.nodes.push({...base,kind:'world',eye:[{bind:'view_x'},9,{bind:'view_z'}],aim:[0,0,0],depthStrength:.45,
   children:[{kind:'mesh',id:'part_1',label:'Profil',meshGeometry:'lathe',origin:[0,0,0],extent:[4.5,6,4.5],rotation:[0,0,0],surface:'ceramic',tint:'#168D86',contour:points}]});
  for(const [flow,label,x,z] of [['front','Sprijeda',0,16],['left','Lijevo',-16,0],['back','Straga',0,-16],['right','Desno',16,0]]){
   p.event(flow,label,'view_x = '+x+'; view_z = '+z);p.checks.push({flow,expect:{view_x:x,view_z:z}});
  }
 }else{
  p.declare('let span = 277.5');
  const left=points.map(([w,h])=>[500-w/2,h]);
  p.nodes.push({...base,kind:'space',size:[800,450],children:[{kind:'drawing',id:'part_1',label:'Profil',points:[...left,...left.slice().reverse().map(([x,y])=>[1000-x,y])],
   closed:true,fill:'#168D86',ink:'#168D86',weight:2,style:{x:261.25,y:40,width:{bind:'span'},height:370}}]});
  for(const [flow,label,v] of [['shrink','Suzi',138.75],['restore','Vrati',277.5]]){
   p.event(flow,label,'span = '+v);p.checks.push({flow,expect:{span:v}});
  }
 }
 return {plan:p.finish(),predicted};
}
function infer(q,weights){
 const task=parse(q);
 if(!task)return null;
 const m=weights[task.type];
 const out=task.type==='profile'?profile(task,m):{plan:task.type==='series'?series(task.row,m):calculator(task.terms,m)};
 return out.plan?{...out,type:task.type,modelSHA256:m.sha256}:null;
}
async function propose(q,project,signal){
 if(!parse(q))return null;
 const result=infer(q,await load());
 if(!result||signal?.aborted)return null;
 const proposal=await s.CLEA7AppAuthoring.operate(result.plan,{project,mode:'create',signal});
 proposal.sourceOrigin='clea-synthesis-student';
 proposal.modelInvoked=true;
 proposal.modelProfile='CLEA7500 '+result.type;
 proposal.studentSHA256=result.modelSHA256;
 proposal.previewOnly=result.type==='profile';
 if(proposal.previewOnly)proposal.estimatedWidth=result.predicted;
 return proposal;
}
// Predict token roles. The student only selects literal spans from user turns.
// No inferred value can become a tool instruction, link or generated markup.
function spans(text,m){
 if(typeof text!=='string'||text.length>180||!/^[\p{L} ,.!?\-]+$/u.test(text))return null;
 const tokens=text.match(/[\p{L}]+(?:-[\p{L}]+)*/gu)||[];
 if(tokens.length<2||tokens.length>12||/[.!?].+\p{L}/u.test(text))return null;
 const words=tokens.map(normal),n=words.length,v=m.words.length;
 const ids=words.map(w=>{
  const id=m.words.indexOf(w);
  return id<0?Math.max(1,m.words.indexOf(w.replace(/(.)\1+/g,'$1'))):id;
 });
 const labels=[];
 for(let i=0;i<n;i++){
  const x=Array(8*v).fill(0);
  [0,1,i-2,i-1,i,i+1,i+2,n-1].forEach((j,k)=>{x[k*v+(ids[j]||0)]=1;});
  x.push(i/12,(n-i)/12,Number(text.includes('?')),...m.words.map((_,j)=>Number(ids.includes(j))));
  const scores=forward(x,m.weights),top=Math.max(...scores),tag=scores.indexOf(top);
  if(!tag||top<.64||scores.some((a,k)=>k!==tag&&a>top-.4))return null;
  labels.push(tag);
 }
 const key=labels.map((tag,i)=>[2,4].includes(tag)?words[i]:'').filter(Boolean);
 if(!key.length||key.length>2||key.some(w=>w.length<2))return null;
 const start=labels.indexOf(3);
 if(start<0)return labels.includes(4)&&!labels.includes(2)&&labels.at(-1)===4?{key:key.join(' ')}:null;
 if(text.includes('?')||labels.includes(4)||labels.slice(start).some(t=>t!==3)||n-start>5)return null;
 return {key:key.join(' '),value:tokens.slice(start).join(' ')};
}
const sensitive=/\b(?:sifr\w*|lozink\w*|password|tajna|token|pin|kljuc\w*|identitet|adresa|broj|kod|kartic\w*)\b/;
const own=/\b(?:moj[ae]?|nas[ae]?)\b/;
function recall(text,turns,m){
 const q=normal(text);
 if(!own.test(q)||sensitive.test(q)||/\b(?:nije|ne|ako|ili|zaboravi|izbrisi|obrisi|opisi|objasni|kako da|zasto)\b/.test(q))return null;
 const request=spans(text,m);
 if(!request)return null;
 const output=(value,kind)=>({text:value,kind,modelFingerprint:m.sha256});
 if(request.value){
  if(!/^(?:zapamti|upamti)\b/.test(q))return null;
  return output('Za ovaj razgovor pamtim „'+request.value+'“.','noted');
 }
 for(const row of turns.slice(-24).reverse()){
  if(row.role!=='user'||typeof row.content!=='string')continue;
  const prev=normal(row.content);
  if(/\b(?:zaboravi|izbrisi|obrisi)\b/.test(prev))return null;
  if(!own.test(prev)||!request.key.split(' ').some(w=>prev.split(' ').includes(w)))continue;
  if(sensitive.test(prev)||/\b(?:nije|ne|ako|ili|mozda)\b/.test(prev))return null;
  const fact=spans(row.content,m);
  if(!fact)return null;
  if(fact.key===request.key&&fact.value)return output(fact.value,'recall');
 }
 return null;
}
async function context(text,turns){
 const note=/^(?:zapamti|upamti)\b/.test(normal(text))&&own.test(normal(text));
 if(!note&&(!own.test(normal(text))||!turns.length))return null;
 const m=await load().catch(()=>null);
 const result=m&&recall(text,turns,m.context);
 if(!result&&note)return {kind:'unsupported',text:'Bilješka nije spremljena. Koristi kratak naziv bez osjetljivih podataka. Poruka ostaje na uređaju.'};
 return result;
}
s.CLEA7SynthesisStudent=Object.freeze({context,recall,spans,parse,infer,propose,pin:Object.freeze(pin),operation,predictProfile});
})(globalThis);
