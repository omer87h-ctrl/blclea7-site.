'use strict';
// Same inference module for the owner SDK and the public browser. No teacher,
// code evaluation, persistent memory or network authority beyond pinned assets.
(function(s){
const pin={bytes:253603,sha256:'c9749c8e569000bd7085977ecc7309a59193739f1371a9b9c1c10e7edd66f876'};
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
// Induce a numeric BIL program. No strings from the user enter the expression.
// Registry entries are inert training pairs, scoped to this tab. Re-infer and
// re-execute the checks before reuse. No JS evaluator or external dependencies.
function toolSpec(text){
const m=normal(text).match(/^(?:(?:napravi|izradi|kreiraj|sacuvaj|zapamti|build|create) (?:mi )?)?(?:aplikaciju za |aplikaciju |app )?(?:alat|tool) ([a-z][a-z0-9_]{1,24})(?:\s*:\s*(.+))?$/);
if(!m)return null;
if(!m[2])return {type:'tool',name:m[1],reuse:true};
const pairs=m[2].split(/\s*[;]\s*|\s*,\s*(?=\()/);
if(pairs.length<4||pairs.length>12)return null;
const rows=[];
for(const pair of pairs){
const v=pair.match(/^\(?\s*(-?\d{1,3})(?:\s*,\s*(-?\d{1,3}))?\s*\)?\s*(?:->|→|=>|=)\s*(-?\d{1,7})$/);
if(!v)return null;
const row=v.slice(1).filter(x=>x!==undefined).map(Number);
if(rows.length&&rows[0].length!==row.length)return null;
rows.push(row);
}
return {type:'tool',name:m[1],rows,save:/^(sacuvaj|zapamti) /.test(normal(text))};
}
function induce(rows,m){
if(!Array.isArray(rows)||!rows.length)return null;
const univariate=rows[0].length===2;
const samples=new Map();
for(const r of rows){
const k=r.slice(0,-1).join(',');
if(samples.has(k))return null;
samples.set(k,r.at(-1));
}
if(rows.length<(univariate?4:5))return null;
// Shift to a unit grid, leaving at least one example outside the anchors.
// Try another origin if the neural prediction fails an execution check.
for(const r of rows){
const u=r[0],v=univariate?0:r[1],lookup=(x,y)=>samples.get(univariate?String(x+u):[x+u,y+v].join(','));
const features=[lookup(0,0),lookup(1,0),univariate?lookup(2,0):lookup(0,1),univariate?0:lookup(1,1),univariate?32:0];
if(!features.every(Number.isFinite))continue;
const raw=forward(features.map(x=>x/64),m.weights).map(x=>x*16);
const coeff=raw.map(round);
if(coeff.some(x=>!Number.isInteger(x)||Math.abs(x)>16))continue;
const verify=([a,b,c,d])=>rows.every(t=>{
const x=t[0]-u,y=univariate?x:t[1]-v;
return a+b*x+c*y+d*x*y===t.at(-1);
});
const candidates=[coeff];
for(let i=0;i<4;i++)for(const correction of [-1,1]){
const copy=coeff.slice();copy[i]+=correction;
if(Math.abs(copy[i])<=16)candidates.push(copy);
}
for(const candidate of candidates){
if((univariate&&candidate[2])||!verify(candidate))continue;
const [a,b,c,d]=candidate;
const x='(x - ('+u+'))',y=univariate?x:'(y - ('+v+'))';
const expression='('+a+') + ('+b+') * '+x+' + ('+c+') * '+y+' + ('+d+') * '+x+' * '+y;
return {expression,univariate,repaired:candidate!==coeff};
}
}
return null;
}
function toolProgram(task,m){
const learned=induce(task.rows,m);
if(!learned)return {plan:null};
const b=builder(task.name),keys=learned.univariate?['x']:['x','y'];
for(const key of keys){
b.declare('let '+key+' = 0');
b.nodes.push({kind:'input',id:key+'_field',bind:key,label:key.toUpperCase()});
}
for(const key of ['Rezultat','Mjerenja','Zbir']){
b.declare('let '+key+' = 0');
b.nodes.push({kind:'show',id:key+'_out',bind:key});
}
b.event('append_sample','Izračunaj i dodaj','Rezultat = '+learned.expression+'; Zbir = Zbir + Rezultat; Mjerenja = Mjerenja + 1');
b.event('clear_all','Očisti','Rezultat = 0; Zbir = 0; Mjerenja = 0; '+keys.map(k=>k+' = 0').join('; '));
let sum=0;
for(const [i,r] of task.rows.entries()){
const inputs=Object.fromEntries(keys.map((k,j)=>[k,r[j]]));
sum+=r.at(-1);
b.checks.push({flow:'append_sample',inputs,expect:{Rezultat:r.at(-1),Mjerenja:i+1,Zbir:sum}});
}
b.checks.push({flow:'clear_all',expect:{Rezultat:0,Mjerenja:0,Zbir:0}});
return {plan:b.finish(),repaired:learned.repaired};
}
const registry='clea7.verified-tools.v1';
function stored(name){
try{
const entries=JSON.parse(s.sessionStorage.getItem(registry)||'{}');
if(!Object.hasOwn(entries,name)||typeof entries[name]!=='string'||entries[name].length>1200)return null;
const spec=toolSpec(entries[name]);
return spec?.name===name&&spec.rows?spec:null;
}catch{return null;}
}
function register(name,q){
let entries={};
try{entries=JSON.parse(s.sessionStorage.getItem(registry)||'{}');}catch{return false;}
if(!entries||Array.isArray(entries)||typeof entries!=='object'||Object.keys(entries).length>=16||Object.hasOwn(entries,name))return false;
try{s.sessionStorage.setItem(registry,JSON.stringify({...entries,[name]:q}));return true;}catch{return false;}
}
// Compile complete, explicit state transitions only. A partial parse must
// leave the entire request to the existing planner, including extra constraints.
function transitionSpec(q){
const lines=q.trim().replace(/[.!]$/,'').split(/[.;\n]+|,\s*(?=dugme |tipka |gumb |button )/iu).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean);
if(lines.length<3||lines.length>11)return null;
const header=lines.shift().match(/^(?:molim (?:te )?)?(?:napravi|kreiraj|izradi|make|build|create) (?:mi )?(?:an? )?(?:aplikaciju|app|application)(?: (?:za|for) ([\p{L}][\p{L} -]{0,42}))?$/iu);
if(!header)return null;
const start=normal(lines.shift()).match(/^(?:pocetn[ioa]|initial|start)(?: (stanje|broj|zaliha|vrijednost|rezultat|bodovi|saldo|count|value|score|balance|stock))?(?: je| is|:| =)? (\d{1,6})(?: ([a-z]{1,20}))?$/);
if(!start)return null;
const actions=[],names=new Set();
const output=/^(?:prikazi|pokazi|show|display) (?:trenutn[oiau] |current )?(?:stanje|vrijednost|broj|rezultat|saldo|zalihe|value|count|score|balance|stock)$/;
for(const line of lines){
if(output.test(normal(line)))continue;
const m=line.match(/^(?:dugme|tipka|gumb|button) ["“]?([\p{L}][\p{L}\d -]{0,28}?)["”]? (dodaje|dodaj|povećava za|povecava za|oduzima|oduzmi|smanjuje za|množi sa|mnozi sa|postavlja na|adds?|subtracts?|multiplies by|sets? to|\+|-|\*) (\d{1,5})$/iu);
if(!m||names.has(normal(m[1]))||actions.length>=7)return null;
names.add(normal(m[1]));
const op=normal(m[2]),symbol=/^(oduz|smanj|subtract|-)/.test(op)?'-':/^(mnoz|multipl|\*)/.test(op)?'*':/^(postav|set)/.test(op)?'=':'+';
actions.push({label:m[1],symbol,n:Number(m[3])});
}
if(!actions.length)return null;
let v=Number(start[2]);
for(const {symbol,n} of actions){
v=symbol==='='?n:symbol==='*'?v*n:symbol==='-'?v-n:v+n;
if(!Number.isSafeInteger(v)||Math.abs(v)>99999999)return null;
}
return {type:'transitions',title:header[1]||start[3]||start[1]||'Stanje',initial:Number(start[2]),actions};
}
function transitionPlan(spec){
const b=builder(spec.title);
b.declare('let Stanje = '+spec.initial);
b.nodes.push({kind:'show',id:'value_out',bind:'Stanje'});
let value=spec.initial;
spec.actions.forEach(({label,symbol,n},i)=>{
const flow='step_'+i;
b.event(flow,label,'Stanje = '+(symbol==='='?'':'Stanje '+symbol+' ')+n);
switch(symbol){case '=':value=n;break;case '*':value*=n;break;case '-':value-=n;break;default:value+=n;}
b.checks.push({flow,expect:{Stanje:value}});
});
return b.finish();
}
function parse(q){
if(typeof q!=='string'||q.length>1200)return null;
const text=normal(q);
const explicit=transitionSpec(q);if(explicit)return explicit;
const tool=toolSpec(text);if(tool)return tool;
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
return s.CLEAEventStudent?.plan(q,builder)||null;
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
if(task.type==='events')return task;
if(task.type==='transitions')return {type:task.type,plan:transitionPlan(task)};
const m=weights[task.type];
const out=task.type==='tool'?toolProgram(task.reuse?stored(task.name)||task:task,m):task.type==='profile'?profile(task,m):{plan:task.type==='series'?series(task.row,m):calculator(task.terms,m)};
return out.plan?{...out,type:task.type,modelSHA256:m.sha256}:null;
}
async function propose(q,project,signal){
const spec=parse(q);if(!spec)return null;
const result=spec.type==='events'?spec:infer(q,spec.type==='transitions'?null:await load());
if(!result||signal?.aborted)return null;
const proposal=await s.CLEA7AppAuthoring.operate(result.plan,{project,mode:'create',signal});
if(spec.type==='transitions'){
await s.CLEA7AppAuthoring.recheck(proposal,project,{signal});
proposal.sourceOrigin='local-studio-tools';proposal.modelInvoked=false;return proposal;
}
if(spec.save){
await s.CLEA7AppAuthoring.recheck(proposal,project);
if(!signal?.aborted)proposal.toolSaved=register(spec.name,q);
}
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
function clearTools(){try{s.sessionStorage.removeItem(registry);}catch{}}
function prose(body,value){
// Format text only. Links in free text never become active elements.
const text=value.replace(/^#{1,6}[ \t]+(.+)$/gm,'**$1**').replace(/^[*-][ \t]+/gm,'• ');
const spans=/(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`)/g;
for(const piece of text.split(spans)){
if(!piece)continue;
const code=piece.startsWith('`')&&piece.endsWith('`')&&piece.length>2;
if(code||/^(?:\*\*[^*\n]+\*\*|__[^_\n]+__)$/.test(piece)){
const el=document.createElement(code?'code':'strong');
el.textContent=code?piece.slice(1,-1):piece.slice(2,-2);body.append(el);
}else body.append(document.createTextNode(piece));
}
}
function formatted(body,text){
const fragment=document.createDocumentFragment();
let at=0;
for(const m of text.matchAll(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g)){
prose(fragment,text.slice(at,m.index));
const block=document.createElement('pre');block.textContent=m[1];fragment.append(block);at=m.index+m[0].length;
}
prose(fragment,text.slice(at));body.replaceChildren(fragment);
}
const placePin={bytes:364715,sha256:'2b7e91dda507c06872c95b15b0697b849e4b482769e4525f539ae754437f16d0'};
const key=q=>normal(q).replace(/đ/g,'dj').replace(/[?!.,]+$/g,'').trim();
let places;
async function unzipPlaces(data){
const bytes=Uint8Array.from(atob(data.compressed),ch=>ch.charCodeAt(0));
const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
return indexPlaces(await new Response(stream).json());
}
function indexPlaces(rows){
let id=0;
const map=new Map(),centres=[],aliases=new Map();
for(const [delta,name,country,lat,lon,rank,...alternateNames] of rows){
id+=delta;
const p=[id,name,country||'BA',lat/100000,lon/100000,rank];
const k=key(p[1]);
if(!map.has(k))map.set(k,[]);
map.get(k).push(p);
for(const alt of alternateNames){
const alias=key(alt);
if(!aliases.has(alias))aliases.set(alias,new Set());
aliases.get(alias).add(p);
}
if(p[2]==='BA'&&rank===2)centres.push(p);
}
for(const [name,rows] of aliases)if(!map.has(name))map.set(name,[...rows]);
return {map,centres};
}
function distance(a,b){
const rad=Math.PI/180;
return 12742*Math.asin(Math.min(1,Math.sqrt(Math.sin((a[3]-b[3])*rad/2)**2+
Math.cos(a[3]*rad)*Math.cos(b[3]*rad)*Math.sin((a[4]-b[4])*rad/2)**2)));
}
function locationTask(text,turns){
const q=key(text);
const pattern=/^(?:a |znas li |reci mi |mozes li mi reci )?(?:gdje|gdije|gdje?e|gde|dje|de|gdhe|where) (?:je |se nalazi |su |je mjesto |is )?(?:mjesto |naselje |grad )?([a-z -]{2,65})$/;
const direct=pattern.exec(q);
if(direct)return {name:direct[1]};
const follow=/^(?:(?:ne|nije tako|pogresno|nisam na to mislio)[, ]+)?(?:mislio sam na |mislim na |to je |onaj |ono |taj |blizu |kod |u )+(?:kod |blizu |u )?([a-z -]{2,50})$/.exec(q);
const other=/^a ([a-z -]{2,50})$/.exec(q);
if(!follow&&!other&&!/^(?:nije |pogresno|netacno|nisi u pravu|ne,)/.test(q))return null;
const prev=turns.slice(-6).reverse().find(t=>t.role==='user');
const prior=prev&&pattern.exec(key(prev.content));
if(!prior)return null;
if(other)return {name:other[1]};
return {name:prior[1],hint:follow?.[1],correction:true};
}
function findPlace(task,{map,centres}){
const parts=task.name.split(/ (?:kod|blizu) /);
const hint=task.hint||parts[1];
let matches=map.get(parts[0])||[];
if(!matches.length){
if(task.correction||task.name.startsWith('naselje '))return {kind:'clarify',text:'Tu lokaciju ne mogu potvrditi. Koja je općina u pitanju?'};
return null;
}
let anchor;
if(hint){
const stem=hint.replace(/(?:om|em|a|e|u|i)$/,'');
const variants=[hint,stem,stem+'o',stem+'a',stem+'e'];
if(/^(bih|bosni|bosni i hercegovini)$/.test(hint))matches=matches.filter(p=>p[2]==='BA');
else{
anchor=variants.flatMap(k=>map.get(k)||[]).find(p=>p[5]>=1);
if(!anchor)return {kind:'clarify',text:'Ne mogu potvrditi tu lokaciju. Koji je veći grad u blizini?'};
matches=matches.filter(p=>distance(p,anchor)<80).sort((a,b)=>distance(a,anchor)-distance(b,anchor));
}
}
if(!matches.length)return {kind:'clarify',text:'Ne nalazim potvrdu za tu kombinaciju mjesta. Možeš li navesti općinu?'};
const country=new Intl.DisplayNames(['bs','hr','sr-Latn'],{type:'region'});
const region={BA:'Bosna i Hercegovina',RS:'Srbija',HR:'Hrvatska',ME:'Crna Gora',SI:'Slovenija',MK:'Sjeverna Makedonija',XK:'Kosovo',AL:'Albanija'};
const sources=[],labels=[];
for(const p of matches.slice(0,4)){
const near=anchor||(p[2]==='BA'?centres.reduce((a,b)=>distance(p,a)<distance(p,b)?a:b):null);
const d=near&&Math.round(distance(p,near));
const label=p[1]+' ('+(region[p[2]]||country.of(p[2]))+')';
labels.push(label+(d?' — oko '+d+' km zračne linije do grada '+near[1]:'')+'. Koordinate su '+p[3]+', '+p[4]+'.');
sources.push({url:'https://www.geonames.org/'+p[0]+'/',title:label+' · GeoNames (CC BY 4.0)'});
}
if(anchor&&sources.length<5)sources.push({url:'https://www.geonames.org/'+anchor[0]+'/',title:anchor[1]+' · GeoNames'});
sources.push({url:'https://creativecommons.org/licenses/by/4.0/',title:'Licenca CC BY 4.0 · izbor podataka i izračun udaljenosti'});
return {kind:'geography',sources,text:(task.correction?'Provjerio sam ponovo. ':'')+
(matches.length>1?'Ima više mjesta s tim imenom. U izvodu iz GeoNames nalazim '+matches.length+'.\n':'')+
labels.join('\n')+(matches.length>1?'\nNa koje od njih misliš?':'')};
}
async function geography(task){
const a=s.CLEA7ChatAssets;
if(!places)places=a.read(a.local('places.json',base),1600000,placePin)
.then(r=>unzipPlaces(r.value)).catch(e=>{places=null;throw e;});
return findPlace(task,await places);
}
// Recover a uniform allocation and sparse overrides from the visible user turns.
// The compiler receives only bounded integers and operators, never prompt text.
const quantityWords='nula jedan dva tri cetiri pet sest sedam osam devet deset jedanaest dvanaest'.split(' ');
const numberWord=w=>/^(0|[1-9]\d{0,5})$/.test(w)?Number(w):['jedna','jedno'].includes(w)?1: w==='dvije'?2:quantityWords.indexOf(w);
const ordinalRoots=['prv','drug','trec','cetvrt','pet','sest','sedm','osm','devet','deset'];
function allocation(value){
const text=normal(value);
if(text.length>400||!/\b(ukupno|koliko|zbir|suma)\b/.test(text))return null;
const parts=text.split(/[.?!]+\s*/).filter(Boolean);
if(parts.length>3||parts.slice(1).some(x=>!/^(koliko |koliki |izracunaj |odgovori (kratko|samo))/.test(x)))return null;
const m=parts[0].match(/^(?:(?:u [a-z]+ )?(?:imam|imamo|ima|nalazi se|su|stoje) )?([a-z0-9]+) ([a-z]+) (?:(?:imaju|ima|sadrze|nose|drze|sa|s) )?po ([a-z0-9]+) ([a-z]+)$/);
if(!m||!/[?]|ukupno|zbir|suma/.test(text)||parts.length<2||!/(?:ukupno|koliko|zbir|suma)/.test(parts[1]))return null;
if(!/\b(ukupno|zbir|suma|koliko (?:ih |je |ima |imam |imamo ))/.test(parts[1]))return null;
if(/\b(vise|manje|ispraz|izgub|proda|dodaj|uklon|pove|smanj|nedost|ostat|potros|izvad|poklon|trecinu|pola|svak|pojedin|razda|odlaz|ostan|ostane|preost|svak|prosjek|razlik|puta|fali|jos|ako|treba|nedost|viska|dodam|oduzmem|ostaje|kosta|pojedin)\w*/.test(parts.slice(1).join(' ')))return null;
const size=numberWord(m[1]),unit=numberWord(m[3]);
if(size<2||size>1000||unit<0||parts.slice(1).join(' ').split(' ').some(w=>numberWord(w)>=0))return null;
return {size,unit};
}
function override(value){
if(value.length>240)return null;
const m=normal(value).match(/^(?:ispravka|ispravak|zapravo|pogrijesila sam|pogrijesio sam)[,:. ]+(?:u |na |za )?([a-z0-9]+)\.? (?:(?:je|su|ima|imaju|sadrzi|samo|ipak) )*([a-z0-9]+)(?:[.?!]+ *(?:koliko (?:[a-z]+ ){0,5}[a-z]+\??)?)?$/);
if(!m)return null;
if(!/^(?:[1-9][0-9]{0,2}|(?:prv|drug|trec|cetvrt|pet|sest|sedm|osm|devet|deset|zadnj|posljednj)(?:ome|oj|om|em|a|i|e|u|o))$/.test(m[1]))return null;
const at=m[1].replace(/(?:ome|oj|om|em|a|i|e|u|o)$/,'');
const index=/^\d+$/.test(m[1])?Number(m[1]):['zadnj','posljednj'].includes(at)?-1:ordinalRoots.indexOf(at)+1;
const amount=numberWord(m[2]);
if(!index||amount<0||/\b(vise|manje|ispraz|izgub|proda|dodaj|uklon|pove|smanj|nedost|ostat|potros|izvad|poklon|trecinu|pola|svak|pojedin|razda|odlaz|ostan|jos|svak|prosjek|razlik|preost|ostaje|kosta|puta|treba)\w*/.test(normal(value)))return null;
return {index,amount};
}
// Solve a minimum-count problem only if the asked unit occurs in the
// capacity clause. A later change must refer to the load, not the containers.
const higherNumbers='trinaest cetrnaest petnaest sesnaest sedamnaest osamnaest devetnaest dvadeset'.split(' ');
function counts(q){
 return q.replaceAll('đ','dj').replace(/[a-z]+/g,word=>{
  const n=numberWord(word),i=higherNumbers.indexOf(word);
  return n>=0?String(n):i>=0?String(i+13):word;
 });
}
function capacity(value){
 if(typeof value!=='string'||value.length>380)return null;
 const q=counts(normal(value));
 if(/[^a-z0-9 .?!,]|\d[.,]\d|\b(ne|bez|ostat\w*|rezerv\w*|razlicit\w*|vise od|manje od|dodat\w*|osim|izmedju|oko|odnosno|ali|ako|samo|slobod\w*|zauzet\w*|ili|kosta\w*)\b/.test(q))return null;
 const question=q.match(/\bkoliko (?:(?:mi|nam|je|najmanje|minimalno|ukupno|treba|trebam|trebamo|potrebno) )*([a-z]+)(?: (?:mi |nam |je )*(?:treba|trebam|trebamo|potrebno|je potrebno))?(?: i zasto)?[.!?]*$/);
 if(!question||!/(?:treba|potrebn|minimalno|najmanje)/.test(question[0]))return null;
 const noun=question[1],stem=noun.replace(/(?:ova|eva|ama|ima|a|i|e|u)$/,'');
 if(stem.length<3)return null;
 const body=q.slice(0,question.index);
 const parts=body.split(/[.,!?]+|\s+(?:a|pa|i)\s+/).map(v=>v.trim()).filter(Boolean);
 if(parts.length!==2)return null;
 const per=parts.find(p=>p.split(' ').some(w=>w.startsWith(stem)&&w.length-stem.length<=4));
 if(!per||!(/\b(?:po|do|najvise|maksimalno|stane|stanu|prima|nose|nosi|kapacitet|moze primiti)\b/.test(per)))return null;
 const demand=parts.find(p=>p!==per);
 if(!demand||demand.includes(stem)||!/\b(?:za|je|imamo|imam|ima|rasporedi|podijeli|prevozim|pakujem|pakujemo|nas|ukupno|trebam|trebamo|treba)\b/.test(demand))return null;
 function single(p){
  const values=p.match(/\b\d+\b/g);
  return values?.length===1?Number(values[0]):0;
 }
 // Reject contradictory load units (e.g. litres versus kilos). Counted
 // people may be expressed by different nouns in the two clauses.
 const unit=p=>p.match(/\b\d+ ([a-z]+)$/)?.[1];
 const a=unit(demand),b=unit(per);
 const people=w=>/^(?:ljud|osob|putni|uceni|ucesni|polazni|gost|clan|dje[ct]|radni|takmic)/.test(w);
 if(a&&b&&a.slice(0,3)!==b.slice(0,3)&&!(people(a)&&people(b)))return null;
 const size=single(per),load=single(demand);
 if(!size||!load||Math.max(size,load)>999999)return null;
 const label=value.slice(value.toLowerCase().lastIndexOf('koliko ')).match(/\p{L}+/gu)?.find(w=>normal(w)===noun);
 return label?{size,load,label}:null;
}
function changeLoad(text){
 if(typeof text!=='string'||text.length>90)return null;
 const m=counts(normal(text)).match(/^(?:a )?(?:sta )?(?:ako )?(?:jos )?(\d{1,6}) (otkazu|odustanu|odustane|otkaze|odu|ode|dodju|dodje|se prijave|se prijavi|vise|manje)[?!.]*$/);
 return m?Number(m[1])*(/^(dod|se |vise)/.test(m[2])?1:-1):null;
}
async function minimumGroups(text,turns){
 let row=text,base=capacity(row);
 const edits=[];
 for(let i=turns.length-1;!base&&i>=0&&edits.length<8;i--){
  const diff=changeLoad(row);
  if(diff===null||turns[i].role!=='user')return null;
  edits.unshift(diff);
  row=turns[i].content;
  base=capacity(row);
 }
 if(!base)return null;
 let {load,size,label}=base;
 for(const delta of edits){
  load+=delta;
  if(load<1||load>999999)return null;
 }
 const n=Math.ceil(load/size);
 // Prove both feasibility and minimality in the actual BIL runtime.
 const program=s.CLEA7Core.compile('let enough = '+n+' * '+size+'\nlet fewer = '+(n-1)+' * '+size+'\nshow enough\nshow fewer\n',{id:'capacity_bounds',name:'Kapacitet'});
 const run=await s.CLEA7Core.execute(program.ir,'main',program.application.state);
 const {enough,fewer}=run.state.bilValues;
 if(!(fewer<load&&load<=enough&&enough-fewer===size))return null;
 const title='Najmanji broj '+label.toLowerCase()+' je ';
 return {kind:'bil-quantity',instructions:run.instructions,text:title+n+'. Potrebno je smjestiti '+load+'. Račun je '+n+' × '+size+' = '+enough+', a '+(n-1)+' × '+size+' = '+fewer+'.'};
}
async function quantityContext(text,turns){
if(!s.CLEA7Core||typeof text!=='string')return null;
let row=normal(text),base=allocation(row),changes=[];
if(!base&&!override(row))return minimumGroups(text,turns);
for(let i=turns.length-1;!base&&i>=0&&changes.length<12;i--){
const op=override(row);
if(!op||turns[i].role!=='user'||typeof turns[i].content!=='string')return null;
changes.unshift(op);
row=turns[i].content;
base=allocation(row);
}
if(!base)return null;
const changed=new Map();
for(const {index,amount} of changes){
if(index>base.size)return null;
changed.set(index<0?base.size:index,amount);
}
const terms=[...changed.values()];
if(changed.size<base.size)terms.unshift((base.size-changed.size)+' * '+base.unit);
const expression=terms.join(' + ');
const program=s.CLEA7Core.compile('let total = '+expression+'\nshow total\n',{id:'allocation_sum',name:'Zbir'});
const run=await s.CLEA7Core.execute(program.ir,'main',program.application.state);
const result=run.state.bilValues.total;
if(!Number.isSafeInteger(result))return null;
return {kind:'bil-quantity',text:expression.replaceAll('*','×')+' = '+result, instructions:run.instructions};
}
// Token-level recurrent encoder, residual self-attention and feed-forward block.
// Only an exact subject match may retrieve literal text from a previous user turn.
const preference=/\b(?:biram|zelim|preferiram|odabirem|sam izabra(?:o|la))\b/;
function attentionSpan(text,m){
 if(!m||typeof text!=='string'||text.length>180)return null;
 text=text.normalize('NFC').trim().replace(/^molim te[, ]+Reci mi /i,'Reci mi ');
 if(!/^[\p{L} ,\-]+[.!?]?$/u.test(text))return null;
 const tokens=text.match(/[\p{L}]+(?:-[\p{L}]+)*/gu)||[];
 if(tokens.length<3||tokens.length>15)return null;
 const words=tokens.map(normal),q=words.join(' ');
 if(sensitive.test(q)||/\b(ne|nije|ako|ili|mozda|i|nemoj|zaboravi|izbrisi|obrisi|tajni|tajna|zasto|opisi|objasni|li)\b/.test(q))return null;
 const d=m.dim,[E,R,Q,K,V,F,O]=m.w,zeros=Array(d).fill(0);
 const project=(x,w)=>dense(x,w,zeros);
 const softmax=x=>{const a=x.map(v=>Math.exp(v-Math.max(...x))),sum=a.reduce((s,v)=>s+v,0);return a.map(v=>v/sum);};
 let h=zeros;
 const H=words.map(word=>{
  const id=Math.max(1,m.words.indexOf(word.replace(/(.)\1+/g,'$1')));
  h=project(h,R).map((v,j)=>Math.tanh(v+E[id*d+j]));
  return h;
 });
 const keys=H.map(x=>project(x,K)),values=H.map(x=>project(x,V));
 const labels=H.map(x=>{
  const query=project(x,Q);
  const a=softmax(keys.map(k=>k.reduce((s,v,j)=>s+v*query[j],0)/Math.sqrt(d)));
  const z=x.map((v,j)=>v+values.reduce((s,row,k)=>s+a[k]*row[j],0));
  const u=project(z,F).map((v,j)=>z[j]+Math.tanh(v));
  const p=softmax(dense(u,O,[0,0,0,0,0]));
  return p.findIndex(v=>v>=.90);
 });
 if(labels.some(v=>v<1))return null;
 const role=labels.includes(4)?4:2;
 const key=words.filter((_,i)=>labels[i]===role).join(' ');
 if(key.length<2||!/^1*[24]{1,3}(1+3{1,5})?$/.test(labels.join('')))return null;
 const verb=q.match(preference)?.[0];
 if(verb){
  if(/\b(?:nikad|nemoj|nisam|nikako|niti|ni)\b/.test(q))return null;
  const at=labels.indexOf(3);
  const relation=verb==='zelim'?'wish':verb==='preferiram'?'prefer':'choice';
  const subject=q.split(' za ').at(-1);
  if(role===4){
   return labels.at(-1)===4&&!labels.includes(2)&&at<0&&/\b(sta|sto)\b/.test(q)&&
    q.includes(' za ')&&subject.endsWith(key)?{key,relation}:null;
  }
  return at>=0&&!text.endsWith('?')&&/^(?:(?:zapamti|upamti|ipak|zapravo|sada|od danas) )?za /.test(q)&&
   words.slice(0,at).join(' ').endsWith(key+' '+verb)?{key,relation,value:tokens.slice(at).join(' ')}:null;
 }
 if(role===4)return !labels.includes(2)&&labels.at(-1)===4&&(/\bkako se\b/.test(q)||/^(?:koji je|koje je|reci mi|podsjeti me koji je|ponovi|molim te reci mi) (?:(?:sadasnji|novo|sada|tacno) )?(?:naziv|ime) za /.test(q))?{key}:null;
 const start=labels.indexOf(3);
 if(start>=0&&!text.endsWith('?')&&(/^(?:(?:zapamti|upamti|sada|ipak|odsad|od danas|zapravo) )?(?:naziv|ime) za .+ je /.test(q)||/\bnosi (?:naziv|ime) /.test(q)))return {key,value:tokens.slice(start).join(' ')};
 if(start<0||text.endsWith('?')||!/\bse (?:sada |sad |ipak )?zove\b|^(?:od danas|odsad|sada|sad|ipak|zapamti od danas) se .+ zove\b/.test(q))return null;
 return {key,value:tokens.slice(start).join(' ')};
}
function attentionRecall(text,turns,m){
 const ask=attentionSpan(text,m);
 if(!ask||ask.value)return null;
 const owner=q=>normal(q).match(/\b(moj[aeu]?|nas[aeu]?)\b/)?.[0];
 const who=owner(text);
 for(const row of turns.slice(-24).reverse()){
  if(row.role!=='user'||typeof row.content!=='string')continue;
  const q=normal(row.content);
  if(/\b(zaboravi|izbrisi|obrisi|nemoj pamtiti)\b/.test(q))return null;
  if(!(' '+q.replace(/[?!.,]/g,' ')+' ').includes(' '+ask.key+' '))continue;
  if(who&&owner(q)!==who)return null;
  const fact=attentionSpan(row.content,m);
  if(!fact)return null;
  if(fact.key===ask.key&&(fact.relation!==ask.relation||!fact.value))continue;
  if(fact.key===ask.key&&fact.value)return {kind:'recall',text:fact.value,modelFingerprint:m.sha256};
 }
 return null;
}
function learnedContext(text,turns,m){
 const pref=preference.test(normal(text));
 const result=(!pref&&recall(text,turns,m.context))||attentionRecall(text,turns,m.attention);
 if(result)return result;
 if(/^(?:zapamti|upamti)\b/.test(normal(text))){
  const fact=attentionSpan(text,m.attention);
  if(fact?.value)return {kind:'noted',text:'Za ovaj razgovor pamtim „'+fact.value+'“.',modelFingerprint:m.attention.sha256};
 }
 return null;
}
async function context(text,turns){
 const sum=await quantityContext(text,turns);
 if(sum)return sum;
 const task=locationTask(text,turns);
 if(task){
  const geo=await geography(task).catch(()=>null);
  if(geo)return geo;
 }
 const q=normal(text);
 const relevant=preference.test(q)||own.test(q)||/\bkako se\b|\b(?:ime|naziv) za |\bnosi (?:ime|naziv) |\bse\b.+\bzove\b|\bse zove\b/.test(q);
 const note=/^(?:zapamti|upamti)\b/.test(q)&&relevant;
 if(!relevant||(!note&&!turns.length))return null;
 const m=await load().catch(()=>null);
 const result=m&&learnedContext(text,turns,m);
 if(!result&&note)return {kind:'unsupported',text:'Bilješka nije spremljena. Koristi kratak naziv bez osjetljivih podataka. Poruka ostaje na uređaju.'};
 return result;
}
// Personal length preference. Only coarse numeric features, never message tokens.
function personalStyle(){
let weights=null,count=0,epoch=0;
function features(text){
const x=Math.min(4,Math.floor(text.length/50));
return [1,...[0,1,2,3,4].map(i=>Math.tanh(x-i+.5))];
}
const score=x=>x.reduce((sum,v,i)=>sum+v*weights[i],0);
function reset(on=false){weights=on?Array(6).fill(0):null;count=0;epoch++;}
function sample(text){
if(!weights)return null;
const x=features(text),generation=epoch;
let used=false;
return direction=>{
if(used||generation!==epoch||!weights||![-1,1].includes(direction))return false;
used=true;
// Online logistic loss on fixed nonlinear features. Limit outlier influence.
const step=.65*direction/(1+Math.exp(direction*score(x)));
weights=weights.map((w,i)=>Math.max(-2,Math.min(2,.96*w+step*x[i])));
count++;return true;
};
}
function apply(text){
if(!weights||!count||text.length>700||/kratk|sažet|sazet|opšir|opsir|detalj|ukratko|riječi|rijeci|rečenic|recenic|samo |dužin|tačno|točno|korak po|format|redova|znakova|https?:|[0-9`=]/iu.test(text))return text;
if(!/^(objasni|pojasni|ispričaj|ispricaj|opiši|opisi|uporedi|usporedi|predloži|predlozi) /iu.test(text))return text;
const y=score(features(text));
return Math.abs(y)<.45?text:text+'\n'+(y<0?'Ako odgovara pitanju, sažmi odgovor.':'Ako odgovara pitanju, dodaj detalje.');
}
return {sample,apply,reset};
}
s.CLEA7SynthesisStudent=Object.freeze({personalStyle,context,learnedContext,attentionRecall,attentionSpan,clearTools,formatted,prose,indexPlaces,locationTask,findPlace,placePin:Object.freeze(placePin),recall,spans,parse,infer,propose,pin:Object.freeze(pin),operation,predictProfile});
})(globalThis);
