'use strict';
(function(s){
const K='clea.public.history.v2',q=JSON.stringify,fit=(v,n)=>String(v||'').slice(0,n);
function memory(session,local){
function read(store){try{const raw=store?.getItem(K);if(raw==null)return null;const a=JSON.parse(raw);if(!Array.isArray(a)||a.length%2||a.some((x,i)=>x?.role!==(i%2?'assistant':'user')||typeof x.content!=='string'))return null;return a.slice(-80).map(x=>({role:x.role,content:fit(x.content,x.role==='user'?1200:1600)}));}catch{return null;}}
const persisted=read(local),current=read(session);let rows=current??persisted??[];
function write(store,value){try{if(value===null)store?.removeItem(K);else store?.setItem(K,q(value));}catch{}}
function save(persist){write(session,rows);write(local,persist?rows:null);}
const normalize=x=>String(x).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const words=x=>[...new Set(normalize(x).match(/[\p{L}\p{N}_]{4,}/gu)||[])].filter(w=>!['kako','mozes','moze','koji','koja','koliko','treba','napravi','aplikaciju','this','that','what','with','please'].includes(w));
return {saved:persisted!==null,all:()=>rows.map(x=>({...x})),save,add(user,reply,persist){rows.push({role:'user',content:fit(user,1200)},{role:'assistant',content:fit(reply,1600)});rows=rows.slice(-80);save(persist);},clear(){rows=[];write(session,null);write(local,null);},wire:()=>rows.slice(-6).map(x=>({...x,content:fit(x.content,800)})),recall(question){const terms=words(question);if(!terms.length)return '';const older=rows.slice(0,Math.max(0,rows.length-6));const pairs=[];for(let i=0;i<older.length;i+=2){const pair=older.slice(i,i+2);const tokens=new Set(words(pair.map(x=>x.content).join(' ')));const score=terms.filter(w=>tokens.has(w)).length;if(score)pairs.push({pair,score,i});}return pairs.sort((a,b)=>b.score-a.score||b.i-a.i).slice(0,2).map(({pair})=>pair.map(x=>x.role+': '+fit(x.content,200)).join('\n')).join('\n').slice(0,420);}};
}
const catalog=()=>s.CLEA7StudioTools?.manifest?.().tools||[];
function chatQuestion(question,mem){
const related=/\b(?:clea|bil|draw|runtime|sdk|sense|caci|studio)\b/i.test(question);
const prefix=related?'CLEA facts: BL CLEA 7 joins Studio, Draw, BIL, Runtime, SDK and Sense. BIL is the typed CLEA language. Draw edits screens, controls and geometry. Runtime compiles, executes and tests supported BIL. Sense offers accessible guidance, local speech, OCR and documents. Verified Studio proposals can be reviewed and applied; the conversation model cannot itself claim an action succeeded. Public chat has no owner files, GitHub credentials or terminal. Reply in the user language.\n':'';
const recall=mem?.recall(question)||'';return prefix+(recall?'Previous context: '+fit(recall,420)+'\n':'')+question;

}
const schema='project.create(screen,title[,grammar]); screen.add(screen,title); object.remember(object,field,type,value); object.derive(object,field,expression[,whenTrue,whenFalse]); object.action(object,field,action,expression[,label]); object.label(object,field,label); ui.add(spec); ui.collection(spec); ui.compose(screen,nodes[,parent]); ui.style(target,style); ui.label(target,label); ui.move(target,parent); ui.duplicate(target); ui.remove(target); draw.add(spec); draw.position(object,x,y); draw.proximity(object,actor,radius); scene.add(screen,id); depth.transform(target[,origin,extent,rotation,surface,tint]); depth.from-drawing(drawing,world,id,origin,extent[,rotation,surface,tint]); resource.declare(id,kind); sense.cv(); sense.ocr(screen,id[,language,label]); bil.declaration(source); bil.event(source); bil.replace(kind,target,source); bil.item(screen,source).';
function toolPrompt(intent,c){
const st=c.structure||{},ctx={screens:[...(st.screens||[])],state:[...(st.state||[])],events:[...(st.events||[])],components:(st.components||[]).map(({id,key,kind,label,screen})=>({id,key,kind,label,screen})),grammar:st.grammar,objectModel:st.objectModel};
const registered=new Set(catalog().map(t=>t.id));if(!registered.size)throw Error('Studio registar alata nije učitan.');
const activeSchema=schema.split('; ').filter(t=>registered.has(t.split('(')[0])).join('; ');
const intro='Plan actual CLEA tools. Return only complete JSON {"format":"clea7.studio-tools/1","operations":[{"tool":"...","...":"..."}]}. '+(c.mode==='change'?'Edit existing project; do not create or replace it. Use existing keys.':'First project.create or sense.cv; implement functional controls.')+' ASCII names. Flat JSON operations, no args arrays. project.create={"tool":"project.create","screen":"home","title":"App","grammar":"classic"}. grammar is classic or objects only; bil.* requires classic. Every operation must compile. bil.replace edits one existing named classic BIL construction of the same kind. '+activeSchema+' ui.add spec={screen,id,label,kind}; draw.add spec={screen,id,label,role,x,y,width,height}; ui.compose nodes={kind,id,label,children}. BIL declaration: let n = 0; event: on inc { n = n + 1 }. No external effects.';
const tail=(c.diagnostic?'\nRepair: '+fit(c.diagnostic,180):'')+'\nTask: '+intent;
while(q(ctx).length>Math.max(150,2950-intro.length-tail.length)){if(ctx.components.length)ctx.components.pop();else if(ctx.state.length>2)ctx.state.pop();else if(ctx.events.length>2)ctx.events.pop();else if(ctx.screens.length>1)ctx.screens.pop();else if(ctx.objectModel)delete ctx.objectModel;else break;}
const p=intro+(c.mode==='change'?'\nProject: '+q(ctx):'')+tail;if(p.length>3000)throw Error('Opis je predug za model.');return p;
}
async function generateTools(intent,{authoring,signal,structured=false,onStatus=()=>{},ask=s.CLEA7PublicPlan?.requestText}={}){
if(typeof ask!=='function')throw Error('CLEA transport za Studio alate nije učitan.');
if(structured&&authoring?.mode==='create')return ask(intent,{signal,onStatus,authoring:{...authoring,representation:'tools'}});
const r=await ask(toolPrompt(intent,authoring),{signal,onStatus});
return r;
}
function imageRequest(text){
const visual=s.CLEA7Visual?.route(text);
return visual?.subject||'';
}
function lookupRequest(q){
return /^(?:(?:pa|onda|molim te|hajde|daj) )*(?:(?:vidi|pogledaj|provjeri|proveri|pretrazi|potrazi|istrazi) (?:to |ga |je )?(?:na internetu|na netu|na webu|online|internet|web)|(?:t?ko je (?:on|ona|autor)|(?:t?ko|čiji|ciji|cija|who) .*(?:brzo i lokalno|clea 7|clea ai).*))[?!. ]*$/.test(normalized(q));
}
function classify(question,hasProject,lastIntent){
if(s.CLEAIntent?.capability(question))return null;
if(s.CLEAIntent?.create(question))return 'create';
const w=question.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
if(/^(kako|sta je|objasni|zasto|what|why)\b/.test(w))return null;
if(hasProject&&/\b(dodaj|promijeni|izmijeni|uredi|pomjeri|ukloni|oboj|povecaj|smanji|popravi|change|add|edit|move|remove|fix)\b/.test(w))return 'change';
if(/^(?:molim\s+)?(?:napravi|kreiraj|izradi|nacrtaj|iscrtaj|skiciraj|sketch|dizajniraj|create|build|make|generate|draw|design)\b/.test(w))return 'create';
if(/\b(napravi|kreiraj|izradi|hocu|zelim|create|build|make|generate)\b/.test(w)&&/\b(aplikacij\w*|app|application|igr\w*|game|program\w*|kalkulator\w*|kalucator\w*|calculator\w*|brojac\w*|counter|timer|stoperic\w*|editor\w*|galerij\w*|gallery|rokovnik|planer|kalendar|dnevnik|ekran\w*|scen\w*|cv|ocr|3d)\b/.test(w))return 'create';
if(lastIntent&&/^(?:\d+|jedan|dva|tri|cetiri|pet|sest|sedam|osam|devet|deset)\s+ekran/.test(w))return 'create';
return null;
}

const normalized=t=>t.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const adjustment=t=>t.length<=150&&/^(?:(?:molim te |samo |ipak )?(?:na |in )?(?:bosan(?:sk|ks)|englesk|english|bosnian)|(?:zasto|sto|otkud|nemoj|ne pisi).*engles|(?:ne[, ]+)?(?:nisi (?:me |to )?(?:razum|shvat|skont)|pogresno si|promasi|nisam to pita|nije to|opet ponavljas|ponavljas se|bez ponavljanja|odgovor (?:nema smisla|je pogresan)|glupavo odgovaras)|(?:vrati|nazad|nastavi|back to|return to).*(?:tem|ranij|preth|prv|topic|earlier))/i.test(normalized(t));
function dialogueHistory(question,rows){
const turns=[];
for(let i=0;i+1<rows.length;i+=2){
const u=rows[i],a=rows[i+1];
if(u.role==='user'&&a.role==='assistant'&&u.content.trim()&&a.content.trim())turns.push([u,!sensitive.test(a.content)&&falseIdentity(a.content)?{role:'assistant',content:'[unverified]'}:a]);
}
if(!turns.some(t=>sensitive.test(t[0].content+t[1].content))&&s.CLEAIntent?.independent?.(question,turns))return [];
const chosen=new Set(turns.slice(-1));
const topics=turns.filter(([u])=>!adjustment(u.content)&&!s.CLEAIntent?.social?.(u.content));
if(topics.length)chosen.add(topics.at(-1));
const terms=new Set(normalized(question).match(/[a-z0-9]{5,}/g)||[]);
const related=s.CLEAIntent?null:topics.slice(0,-1).reverse().find(([u])=>(normalized(u.content).match(/[a-z0-9]{5,}/g)||[]).some(w=>terms.has(w)));
const language=turns.slice().reverse().find(([u])=>adjustment(u.content)&&/bosan|engles|english|bosnian/.test(normalized(u.content)));
const resume=/^(vrati|nazad|nastavi|back to|return to).*(tem|ranij|preth|prv|topic|earlier)/.test(normalized(question));
if(resume&&topics.length>1&&topics.at(-1)===turns.at(-1)){
chosen.add(/prv|first/.test(normalized(question))?topics[0]:topics.at(-2));
}
// Include previous answers as well as prompts when resolving a reference.
const referenced=s.CLEAIntent?null:topics.slice(0,-1).reverse().find(([u,a])=>!sensitive.test(u.content+a.content)&&
 (normalized(a.content).match(/[a-z0-9]{5,}/g)||[]).some(w=>terms.has(w)));
const selection={};
const extra=s.CLEAIntent?.relevant(question,topics,sensitive,selection)||related||referenced||language;
let focused=false;
if(extra&&chosen.size<3){
 const change=s.CLEAIntent?.correctionOf?.(extra,turns);
 // Never bring back an outdated uncorrected premise when its revision was sensitive.
 if(!change||!sensitive.test(change.map(m=>m.content).join(' '))){
  if(change&&chosen.size===2&&!chosen.has(change)&&!chosen.has(extra)&&!resume)
   chosen.delete(topics.at(-1));
  if(selection.focused&&!resume&&turns.at(-1)===topics.at(-1)&&!adjustment(question)){
   focused=true;
   chosen.clear();
  }
  chosen.add(extra);
  if(change&&chosen.size<3)chosen.add(change);
 }
}
if(!focused)for(let i=turns.length-1;i>=0&&chosen.size<3;i--)chosen.add(turns[i]);
return turns.filter(t=>chosen.has(t)).flat().map(x=>({role:x.role,content:x.content.length<=800?x.content:x.content.slice(0,470)+' … '+x.content.slice(-327)}));
}
function paintStream(draw){
 let scheduled=false,latest,closed=false;
 const flush=()=>{scheduled=false;if(!closed&&latest!==undefined){const text=latest;latest=undefined;draw(text);}};
 return {write(text){if(closed)return;latest=text;if(!scheduled){scheduled=true;(s.requestAnimationFrame?.bind(s)||queueMicrotask)(flush);}},
 reset(){latest=undefined;},close(){closed=true;latest=undefined;}};
}
const readChat=(...a)=>s.CLEAIntent?s.CLEAIntent.checkedChat(read,...a):read(...a);
async function read(url,options,{streaming,onFrame,onReconnect,limit=12000}){
if(!/\/chat(?:\/stream)?$/.test(url))throw Error('Nepoznat servis za razgovor.');
class Disconnected extends Error{code='CLEA_DISCONNECTED'}
const closed=()=>new Disconnected('Veza je prekinuta prije završetka odgovora.');
for(let attempt=0;attempt<2;attempt++){
options.signal.throwIfAborted();
try{
let res;
try{res=await (s.CLEALive?.request||fetch)(url,options,onReconnect);}catch(e){if(e instanceof TypeError)throw closed();throw e;}
if(!res.ok){
if([502,503,504].includes(res.status)){await res.body?.cancel().catch(()=>{});throw closed();}
const err=await res.json().catch(()=>({}));
throw Error(err.error||(res.status===429?'Previše zahtjeva. Pokušaj ponovo za minutu.':'Odgovor nije stigao.'));
}
if(!streaming){
const data=await res.json();
if(typeof data.reply!=='string'||!data.reply.trim()||data.reply.length>limit)throw Error('Neispravan odgovor.');
return {reply:data.reply,source:data.model||'',sources:data.sources||[]};
}
const reader=res.body.getReader(),decoder=new TextDecoder();
let carry='',reply='',sources=[];
try{
for(;;){
let part;
try{part=await reader.read();}catch(error){if(error instanceof TypeError)throw closed();throw error;}
options.signal.throwIfAborted();
carry+=decoder.decode(part.value,{stream:!part.done});
if(carry.length>131072)throw Error('Odgovor je prevelik.');
const lines=carry.split('\n');
if(!part.done)carry=lines.pop();
for(const line of lines){
if(!line.trim())continue;
let frame;
try{frame=JSON.parse(line);}catch(error){
if(part.done&&!carry.endsWith('\n')&&line===lines.at(-1))throw closed();
throw error;
}
if(frame.type==='error'&&frame.message==='Model je dostigao granicu odgovora. Nepotpun rezultat nije završen plan.'){
throw Object.assign(Error('Odgovor je premašio ograničenje dužine. Pokušaj s kraćim upitom.'),{code:'CLEA_TRUNCATED'});
}
if(frame.type==='error')throw Error(String(frame.message||'Odgovor nije završen.'));
if(frame.type==='delta'){
if(typeof frame.text!=='string'||reply.length+frame.text.length>limit)throw Error('Neispravan odgovor.');
reply+=frame.text;
}
if(frame.type==='sources')sources=Array.isArray(frame.sources)?frame.sources:[];
if(frame.type==='done'){
if(!reply.trim())throw Error('Nema odgovora.');
return {reply,source:frame.source||'',sources};
}
onFrame(frame,reply,sources);
}
if(part.done)throw closed();
}
}finally{await reader.cancel().catch(()=>{});}
}catch(error){
if(attempt||options.signal.aborted||!(error instanceof Disconnected))throw error;
onReconnect();
await new Promise(resolve=>setTimeout(resolve,650));
}
}
}
function prose(body,value){
const lines=value.replace(/\r\n?/g,'\n').split('\n');
function inline(parent,line){
for(const span of line.split(/(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\*[^*\n]+\*)/g)){
const tag=span.startsWith('`')?'code':/^(\*\*|__)/.test(span)?'strong':span.startsWith('*')?'em':'';
const n=tag==='strong'?2:1;
if(!tag||span.length<=2*n||!span.endsWith(span.slice(0,n))){parent.append(document.createTextNode(span));continue;}
const el=document.createElement(tag);el.textContent=span.slice(n,-n);parent.append(el);
}
}
const cells=line=>line.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(v=>v.trim().replace(/\\\|/g,'|'));
for(let i=0;i<lines.length;i++){
const line=lines[i],next=lines[i+1]||'';
if(line.includes('|')&&next.includes('|')){
const fields=cells(line),sep=cells(next);
if(fields.length>1&&fields.length<=32&&fields.length===sep.length&&sep.every(v=>/^:?-{3,}:?$/.test(v))){
const box=document.createElement('div'),table=document.createElement('table');
box.className='clea-table';box.tabIndex=0;box.setAttribute('role','region');box.setAttribute('aria-label','Tabela');
const add=(parent,row,tag)=>{const tr=document.createElement('tr');for(const v of row){const c=document.createElement(tag);if(tag==='th')c.scope='col';inline(c,v);tr.append(c);}parent.append(tr);};
add(table.createTHead(),fields,'th');const rows=table.createTBody();i++;
while(lines[i+1]?.includes('|')&&cells(lines[i+1]).length===fields.length)add(rows,cells(lines[++i]),'td');
box.append(table);body.append(box);continue;
}
}
const list=line.match(/^\s*(?:([-*+])|\d+\.)\s+(.+)/);
if(list){
const tag=list[1]?'ul':'ol';
let block=body.lastChild;
if(block?.localName!==tag){block=document.createElement(tag);body.append(block);}
const li=document.createElement('li');inline(li,list[2]);block.append(li);continue;
}
const title=line.match(/^(#{1,6})\s+(.+)/);
if(title){const h=document.createElement('h'+Math.min(6,title[1].length+2));inline(h,title[2]);body.append(h);continue;}
inline(body,line);if(i<lines.length-1)body.append(document.createTextNode('\n'));
}
}
function formatted(body,text){
const fragment=document.createDocumentFragment();let i=0;
for(const m of text.matchAll(/```[\w+#.-]*[ \t]*\r?\n([\s\S]*?)```/g)){
prose(fragment,text.slice(i,m.index));const block=document.createElement('pre'),code=document.createElement('code');
code.textContent=m[1];block.append(code);fragment.append(block);i=m.index+m[0].length;
}
prose(fragment,text.slice(i));body.replaceChildren(fragment);
}
function revision(question,history){
const t=normalized(question);
if(!/\b(umjesto|namjesto|mesto|umesto|instead of|zamijeni|zamjeni|drugu verziju|drugaciji|drugacije)\b/.test(t)||
/\b(samo|zadrzi|citiraj|doslovno|istu|isti|only|keep|exact|prevedi|translate)\b/.test(t))return;
const i=history.findLastIndex(m=>m.role==='user'&&!adjustment(m.content));
if(i<0)return;
const task=history[i].content;
if(!/\b(smisli|osmisl\w*|predlozi|izmisli|napisi|naziv|naslov|slogan|write|invent|suggest|title)\b/.test(normalized(task))||/\b(kod|program|funkcij\w*|code|sql|bil)\b/.test(normalized(task)))return;
const english=/\b(instead of|in english|another version)\b/.test(t)||/\b(na engleskom|in english)\b/.test(normalized(task));
if(!english&&!/\b(umjesto|namjesto|zamijeni|zamjeni|drugaciji|drugacije|drugu verziju)\b/.test(t))return;
const brief=normalized(task);
const label=brief.match(/\b(naslov|naziv|slogan|title|headline|tagline)\b/);
const single=label&&!/\b(?:\d+|vise|nekoliko|dva|tri|pet|objasni|opisi|zatim|explain|several|list|and|two|three)\b/.test(brief+' '+t)
&&!/(?:naslov|naziv|slogan|title|headline|tagline) (?:i|te|and)\b/.test(brief);
const rule=single?(english?'Only the new '+label[1]+'.':'Samo novi '+label[1]+' na bosanskom.'):
(english?'Only the revised result, same format.':'Samo novi rezultat na bosanskom, u istom formatu.');
const query=task+'\n'+question+'\n'+rule;
if(cloudChatAllowed(query))return {question:query,history:history.slice(0,i)};
}
function bosnianTurn(question){
const t=normalized(question);
return /\b(smisli|napisi|objasni|izmisli|predlozi|osmisli|kako|zasto|sta|koliko|mozes|molim|zelim|hocu|bosanskom|odgovori|kratko|pricu|ispricaj)\b/.test(t)&&
!/\b(prevedi|prijevod|prevod|translate|citiraj|english|englesk\w*|sloven\w*|njemack\w*|na \w+skom|in \w+ish)\b/.test(t.replace(/na bosanskom/g,'bosanskom'));
}
// Only reject strong language drift in prose. Do not rewrite quotes or code.
function languageDrift(question,answer){
if(!bosnianTurn(question)||!answer||/\x60|https?:|\b(?:kod|sql|python|primjer koda)\b/i.test(question+' '+answer))return false;
const tokens=new Set(normalized(answer).match(/[a-z]+/g)||[]);
return [['kje','so','lahko','potovanje','tudi','ki','zakaj','boste','nekaj','vedno','tukaj'],
['the','this','that','is','are','would','should','can','you','your','it','with','here','was','from','have','what','why']].some(list=>list.filter(w=>tokens.has(w)).length>=3);
}
// A reply is never evidence for its own correction. Retry only a failed
// check, using the original role-separated request, without echoing the draft.
function qualityFault(question,rows,text){
 if(!text||falseIdentity(text))return 'identity';
 if(s.CLEAIntent?.social?.(question)&&/\b(?:virtualni asistent|fizicka lokacija|na serverima|kao ai model|mogu biti od pomoci|kako (?:ti |vam )?mogu pomoci)\b/.test(normalized(text)))return 'greeting';
 if(languageDrift(question,text))return 'language';
 if(/[\x60]|\b(?:citiraj|prevedi|pjesm\w*|ponovi|repeat|translate|quote)\b/.test(normalized(question)))return '';
 const prose=normalized(text.replace(/\x60{3}[\s\S]*?\x60{3}|\x60[^\n\x60]*\x60|https?:\/\/\S+|„[^“]*“|"[^"]*"/g,' '));
 // Reject direct comparisons between different physical dimensions.
 const units=[['tezina','tezinu','tezine','masa','masu','mase'],['volumen','volumena','zapremina','zapremine','zapreminu'],['duzina','duzinu','duzine'],['temperatura','temperaturu','temperature']];
 const dimension=w=>units.findIndex(set=>set.includes(w));
 for(const m of prose.matchAll(/\b([a-z]+) (?:je )?(?:premasuje|prelazi|(?:vec[ai]|manj[ai]|vise|manje) (?:od|nego)) (?:(?:njegov|njen|svoj|ukupn|vlastit)[a-z]* )?([a-z]+)\b/g)){
  const a=dimension(m[1]),b=dimension(m[2]);
  if(a>=0&&b>=0&&a!==b)return 'dimensions';
 }
 if(/\b([a-z]{5,}) \1\b/.test(prose))return 'duplicate';
 const prev=rows.at(-1);
 if(prev?.role==='assistant'&&prev.content.length>75&&normalized(prev.content)===normalized(text)&&normalized(question)!==normalized(rows.at(-2)?.content||''))return 'duplicate';
 return '';
}
async function checkedCloud(question,rows,payload,send,bs=true){
 if(!payload)return null;
 const focus=/^(?:a |pa |i |ali |zasto |kako onda |sta ako |ko je (?:on|ona)|moze li |what if |why )/.test(normalized(question))&&payload.history.length;
 const normal=bs&&!/^(?:Respond in English|Explain |Tell me |Write |What |How |Who |Why |Please )|\b(?:in english|na (?!bosansk)[a-z]+skom|translate|prevedi)\b/i.test(normalized(payload.question));
 const creative=normal&&s.CLEAIntent?.freshDraft?.(question);
 const guidance=creative?'Piši na bosanskom. Vrati samo novi traženi tekst. Zadrži temu, bez ponovnog rješavanja prethodnog zadatka.':s.CLEAIntent?.social?.(question)?'':normal?'Piši prirodno na bosanskom, ijekavicom. '+(focus?'Odgovori odmah na novo pitanje u kontekstu, bez prepričavanja prethodnog odgovora. ':'')+'Provjeri logiku, podatke i jedinice. Objasni uzrok svojim riječima.':'';
 const caution=normal&&s.CLEAIntent?.recommendation?.(question)?
  'Samo ako se bira oprema, objasni kriterije i zatraži ključni podatak koji nedostaje u najviše četiri rečenice. Izostavi nepotvrđene tehničke vrijednosti i ne izmišljaj oznake.':'';
 const notes={rating:'Izostavi brojčane specifikacije koje korisnik nije dao. Pitaj za podatke potrebne za izbor.',greeting:'Uzvrati neformalno na pozdrav. Bez lokacije, predstavljanja i nabrajanja usluga.',dimensions:'Uporedi samo veličine iste vrste, provjeri mjerne jedinice i zaključak.',duplicate:'Odgovori drugim riječima samo na zadnje pitanje.',language:'Piši na bosanskom.',identity:'Identitet je CLEA AI.',revision:'Primijeni posljednju ispravku i tražena ograničenja.'};
 let retry='';
 for(let attempt=0;attempt<2;attempt++){
  const prompt=[guidance,caution,retry,payload.question].filter(Boolean).join('\n');
  const response=await send({...payload,question:prompt.length<=3000?prompt:payload.question});
  if(!response)return null;
  const selected=s.CLEAIntent?.select(payload.question,response.reply)??response.reply;
  const text=reviewedText(selected,bs);
  const fault=(creative&&s.CLEAIntent.repeatsDraft(payload.history,text)?'duplicate':'')||qualityFault(question,rows,text)||
   (caution&&s.CLEAIntent.unsupportedRating(question,payload.history||[],text)?'rating':'')||(reviewRevision(question,rows,text)?'revision':'');
  if(!fault)return {...response,reply:text};
  retry=normal?notes[fault]:'Recheck your reasoning, constraints, language and units. Avoid repetition.';
 }
 return null;
}
function reviewRevision(question,rows,answer){
if(languageDrift(question,answer))return true;
const history=dialogueHistory(question,rows);
if(!revision(question,history)||!answer||answer.length>900||answer.includes('```'))return false;
const words=s=>normalized(s).match(/[\p{L}\p{N}]+/gu)||[];
const a=words(answer),b=words(history.at(-1).content);
const dropped=normalized(question).match(/\b(?:umjesto|instead of)\s+([a-z]{5,})\b/);
if(dropped&&a.includes(dropped[1]))return true;
const triples=w=>w.slice(2).map((_,i)=>w.slice(i,i+3).join(' '));
const old=new Set(triples(b)),next=triples(a);
return a.length>=2&&a.join(' ')===b.join(' ')||next.length>=5&&next.filter(k=>old.has(k)).length>=next.length*.72;
}
function correctionQuery(question,substantive){
const update=s.CLEAIntent?.revise(question,substantive,cloudChatAllowed);if(update)return update;
const correction=t=>/^(?:ispravka|ispravak|pogrijesila? sam|pogrijesio sam|zapravo|correction|i meant|actually)\s*[:,.\-–—]\s*\S/.test(normalized(t));
if(correction(question)&&substantive.length){
const premises=substantive.filter(m=>m.role==='user').map(m=>m.content);
let start=premises.findLastIndex(t=>!correction(t));
while(start>0&&premises[start].length<=100&&/^(a |i )?(kol[i]?ko|kako|koji|sta|gdje|a on|a to|how|what|where|and)\b/.test(normalized(premises[start])))start--;
if(start>=0){
const relevant=premises.slice(start);
const query=[...relevant,question].join('\n\n');
if(!relevant.every(cloudChatAllowed)||!cloudChatAllowed(query))return null;
return query;
}
}
}
function conversationContext(question,mem){
const history=dialogueHistory(question,mem.all());
const fixed=correctionQuery(question,history.filter((m,i)=>!adjustment(history[i-i%2].content)));
if(fixed)return {question:fixed,history:[]};
return revision(question,history)||{question,history};
}

const specialized=x=>/\b(3d|ocr|sense|cv|igr[auie]|game|fizik\w*|physics|vektor\w*|vector|objekt\w*|mesh|scen\w*)\b/i.test(x);
// Only new scalar BIL projects, never existing source, Draw or external effects.
function compactIntent(text){
const q=text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const app=/\b(?:app|aplikacij\w*|program|alat|application|calculator|kalkulator\w*|brojac\w*|counter|evidencij\w*)\b/.test(q);
const interactive=/\b(?:dugm\w*|tipk\w*|gumb\w*|button\w*|izracun\w*|racuna\w*|calculate\w*|counter|broj\w*|kalkulator\w*|calculator|unos\w*|polj\w*|input\w*|prikaz\w*)\b/.test(q);
return q.length<=480 && app && interactive
&& !/\b(?:[23]d|draw|nacrt\w*|crtanj\w*|game|igr\w*|anim\w*|map\w*|graf\w*|slik\w*|camera|vision|internet|web|api|http\w*|podaci|baz\w*|database|kolekc\w*|list\w*|tabel\w*|stor\w*|sprem\w*|sacuv\w*|save|sensor\w*|sense|ocr|cv|timer|clock|vrijeme|file|datotek\w*|token|tajna|privat\w*|lozink\w*|password|secret)\b|@/.test(q);
}
// Send whole turns only. Never silently remove a sensitive turn and
// answer a follow-up against a different conversation.
const sensitive=/(?:sk-(?:proj-)?[a-z0-9_-]{16,}|gsk_[a-z0-9]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_ -]?key|password|lozinka|token)\s*[:=]\s*\S+|[\w.+-]+@[\w.-]+\.\w+)/i;
function cloudConversation(question,rows,consent){
if(!consent||!cloudChatAllowed(question))return null;
const history=dialogueHistory(question,rows);
if(history.some(m=>sensitive.test(m.content)))return null;
const choice=text=>{
const t=normalized(text);
if(/^(zasto|sto|otkud|nemoj|ne pisi).*engles/.test(t))return 'bs';
const explicit=t.match(/^(?:(?:molim te|samo|ipak|odgovori|pisi|please|reply) )*(?:na |in )?(bosansk\w*|bosnian|english|englesk\w*)[.!? ]*$/);
if(explicit)return explicit[1].startsWith('bos')?'bs':'en';
return '';
};
// A rejected answer must not become evidence for the next inference.
const rejected=t=>/^(?:ne[, ]+)?(?:nisi (?:me |to )?(?:razum|shvat|skont)|pogresno si|promasi|nisam to pita|nije to|opet ponavljas|ponavljas se|bez ponavljanja|odgovor (?:nema smisla|je pogresan)|glupavo odgovaras)/.test(normalized(t));
const substantive=history.filter((m,i)=>!adjustment(history[i-i%2].content));
const lastUser=history.at(-2)?.content||'';
if(rejected(question)&&substantive.length){
const target=substantive.at(-2);
const lang=history.slice().reverse().find(m=>m.role==='user'&&choice(m.content));
const direction=lang&&choice(lang.content)==='en'
?'Reconsider the original request. Ask one specific clarifying question if unclear. Do not repeat the rejected answer.'
:'Ponovo razmotri prvobitni zahtjev. Ako nije jasno šta treba promijeniti, postavi jedno konkretno pitanje. Nemoj ponavljati odbačeni odgovor.';
const query=direction+'\n'+target.content+'\n'+question;
if(!cloudChatAllowed(query))return null;
return {question:query,history:substantive.slice(0,-2),cloudConsent:true};
}
const fixed=correctionQuery(question,substantive);
if(fixed===null)return null;
if(fixed)return {question:fixed,history:[],cloudConsent:true};
const current=choice(question);
const preferred=current||rows.slice().reverse().find(m=>m.role==='user'&&choice(m.content))?.content;
const lang=current||(/^(?:explain|tell me|what is|why does|how do|write) /i.test(question)?'':preferred?choice(preferred):'');
const topic=history.filter(m=>m.role==='user'&&!adjustment(m.content)).at(-1);
const repair=!!(lang&&topic&&adjustment(question));
const context=repair?substantive:history;

if(rejected(lastUser)&&/^(vrati|nazad|nastavi|back to|return to)/.test(normalized(question))&&topic){
const query=(lang==='en'?'Try a different approach to the original request.':'Razradi prvobitni zahtjev drugačijim pristupom.')+'\n'+topic.content+'\n'+question;
if(!cloudChatAllowed(query))return null;
return {question:query,history:substantive.slice(0,-2),cloudConsent:true};
}
const rewrite=revision(question,history);
if(rewrite)return {...rewrite,cloudConsent:true};
if(!lang&&s.CLEAIntent?.social?.(question))return {question,history:context,cloudConsent:true};
const prompt=chatQuestion(question,null);
if(!lang&&bosnianTurn(question)&&cloudChatAllowed('Odgovori na bosanskom, ijekavicom.\n'+prompt))return {question:'Odgovori na bosanskom, ijekavicom.\n'+prompt,history:context,cloudConsent:true};
const direction=lang==='bs'?'Odgovori na bosanskom jeziku.':'Respond in English.';
const languageOnly=/^(?:zasto|sto|otkud) (?:mi )?(?:odgovaras|pises|pricas|govoris) (?:na )?englesk\w*[?!. ]*$/.test(normalized(question));
if(current&&topic&&(languageOnly||/^(?:na |in )?(bosansk\w*|bosnian|english|englesk\w*)[.!? ]*$/.test(normalized(question)))){
const query=direction+'\n'+topic.content;
if(!cloudChatAllowed(topic.content)||!cloudChatAllowed(query))return null;
return {question:query,history:substantive.slice(0,-2),cloudConsent:true};
}
const instruction=repair?' '+(lang==='bs'?'Nastavi posljednji sadržajni zahtjev korisnika. Ne prevodi ispravku.':'Resume the last substantive request. Do not translate the correction.'):'';
return {question:lang?direction+instruction+'\n'+prompt:prompt,history:context,cloudConsent:true};
}
function cloudChatAllowed(question){
if(typeof question!=='string')return false;
const q=question.trim();
if(!q||q.length>1200)return false;
if(sensitive.test(q))return false;
const n=q.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
if(/\b(?:danas|jucer|sutra|trenutno|latest|today|current|weather|prognoza|kurs|cijena|pretrazi|potrazi|search|internet|najnovij\w*|aktueln\w*|npm|pypi|github)\b/.test(n))return false;
if(/\b(?:bus\w*|autobus\w*|tramvaj\w*|trolejbus\w*|polazak|polasci|vozni red|vrijeme|temperatura)\b/.test(n))return false;
if(/^\s*[\d().+*/%=-]+\s*$/.test(q))return false;
return true;
}
function publicTransport(hp,hybrid,options={}){
const hpReady=!!(hp&&hp.ready===true&&hp.service==='CLEA public beta');
const hybridReady=!!(hybrid&&hybrid.ready===true&&hybrid.inferenceEnabled===true&&hybrid.service==='CLEA Synthesis Hybrid');
if(options.webSearch)return hpReady&&hp.executionResearch==='clea7.public-research/1'?{route:'hp',execution:true,reason:'hp-research'}:{route:'local',execution:false,reason:'no-live-research'};
if(options.creation){
if(hpReady&&hp.executionEngine==='clea7.executed-creation/1')return {route:'hp',execution:true,reason:'hp-execution'};
if(hybridReady&&options.consent)return {route:'hybrid-plan',execution:false,reason:'checked-cloud-plan'};
if(hybridReady)return {route:'consent',execution:false,reason:'cloud-consent-required'};
return {route:'local',execution:false,reason:'no-execution-service'};
}
if(hpReady)return {route:'hp',execution:hp.executionEngine==='clea7.executed-creation/1',reason:'hp-chat'};
if(hybridReady&&options.consent&&options.cloudChatAllowed!==false)return {route:'hybrid',execution:false,reason:'hybrid-text'};
if(hybridReady)return {route:'consent',execution:false,reason:'cloud-consent-required'};
return {route:'local',execution:false,reason:'offline-tools'};
}
// Model coordinates share a canvas. Convert each contour to its own Draw bounds
// so dragging or resizing one part in Studio leaves all other parts intact.
function vectorIntent(text){
const q=normalized(text);
return q.length<=480&&!sensitive.test(text)&&/^(?:nacrtaj|iscrtaj|skiciraj|draw|sketch)\b/.test(q)
&&!/\b(?:3d|anim\w*|igr\w*|game|interaktiv\w*|interactive|klik\w*|click|tipk\w*|dugm\w*|button|app|aplikacij\w*|program|ocr|sense|internet|web|istrazi|research|foto\w*|photo|upload|file|datotek\w*|privat\w*|password|lozink\w*|api|token|https?|pasos\w*|jmbg|iban|sifr\w*|adresa|adresu|cv|licn\w*|kartic\w*)\b|@/.test(q);
}
function requestedColors(text){
const palette={smed:'#8B4513',brown:'#8B4513',siv:'#808080',grey:'#808080',gray:'#808080',tirkizn:'#18B7AA',turquoise:'#18B7AA',crven:'#DC2639',red:'#DC2639',plav:'#174AC5',blue:'#174AC5',zelen:'#169552',green:'#169552',zut:'#FFCA16',yellow:'#FFCA16',bijel:'#FFFFFF',white:'#FFFFFF',crn:'#161B24',black:'#161B24',ljubicast:'#8843BD',purple:'#8843BD',narandzast:'#EF7615',orange:'#EF7615',ruzicast:'#F78DA7',pink:'#F78DA7'};
const names=[];
for(const word of normalized(text).replace(/đ/g,"d").split(/[^a-z]+/)){
const key=Object.keys(palette).find(k=>word===k||word.startsWith(k)&&/^(a|i|e|u|o|im|om|og|oj|ih)$/.test(word.slice(k.length))&&!/^(red|blue|green|yellow|white|black|purple|pink|orange|grey|gray|brown|turquoise)$/.test(k));
if(key&&!names.includes(palette[key]))names.push(palette[key]);
}
return names;
}
function visibleLayers(children){
// Rasterize layer IDs in paint order. Hidden or off-canvas parts cannot count.
const buffer=new Int16Array(160*100).fill(-1),backdrop=buffer.slice();
children.forEach(({points,style:b},i)=>{
const p=points.map(([x,y])=>[(b.x+x*b.width/1000)/5,(b.y+y*b.height/1000)/5]);
for(let row=0;row<100;row++){
const line=row+.5,xs=[];
p.forEach(([x,y],j)=>{
const [u,v]=p[(j+1)%p.length];
if((y>line)!==(v>line))xs.push(x+(line-y)*(u-x)/(v-y));
});
xs.sort((a,b)=>a-b);
for(let n=1;n<xs.length;n+=2){
const start=row*160+Math.ceil(xs[n-1]-.5),end=row*160+Math.ceil(xs[n]-.5);
buffer.fill(i,start,end);
if(b.width>=790&&b.height>=160)backdrop.fill(i,start,end);
}
}
});
const areas=children.map(()=>0);
const colors=children.map(n=>n.fill.toUpperCase());
for(let pixel=0;pixel<buffer.length;pixel++){
const id=buffer[pixel],bg=backdrop[pixel];
if(id<0)continue;
if(bg>=0&&id!==bg&&colors[id]===colors[bg])buffer[pixel]=bg;
areas[buffer[pixel]]++;
}
return {areas,buffer};
}
// Detect a fragmented silhouette from the actual paint order, not layer boxes.
// Ignore isolated pixels, wide scenery, separate subjects of comparable size
// and unrelated detail colors. Request a repair rather than inventing joins.
function fragmented(buffer,children,foreground,palette){
const visited=new Uint8Array(buffer.length),parts=[];
for(let start=0;start<buffer.length;start++){
if(visited[start]||!foreground[buffer[start]])continue;
const queue=[start],colors=new Map();
visited[start]=1;
for(let at=0;at<queue.length;at++){
const pixel=queue[at],x=pixel%160,color=children[buffer[pixel]].fill.toUpperCase();
colors.set(color,(colors.get(color)||0)+1);
for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
const j=pixel+dy*160+dx;
if(x+dx<0||x+dx>=160||j<0||j>=buffer.length||visited[j]||!foreground[buffer[j]])continue;
visited[j]=1;queue.push(j);
}
}
if(queue.length>=8)parts.push({size:queue.length,colors});
}
parts.sort((a,b)=>b.size-a.size);
if(parts.length<3||parts[0].size<200)return false;
return palette.some(c=>(parts[0].colors.get(c)||0)>100&&
parts.slice(1).filter(p=>p.size<parts[0].size*.18&&(p.colors.get(c)||0)>p.size*.7).length>=2);
}
// Reframe a single connected foreground only. Preserve the baseline and
// relative part geometry. Leave edge-to-edge scenery and multi-object scenes alone.
function reframe(children,palette,repair=false){
const parts=children.filter(n=>{
const b=n.style;
return b.x>0&&b.y>0&&b.x+b.width<800&&b.y+b.height<500;
});
if(repair&&parts.length!==children.length)return;
if(parts.length<2||!repair&&!parts.some(n=>palette.includes(n.fill.toUpperCase())))return;
const group=new Set([parts[0]]);
for(const n of group)for(const other of parts){
const a=n.style,b=other.style;
if(a.x<=b.x+b.width+2&&b.x<=a.x+a.width+2&&a.y<=b.y+b.height+2&&b.y<=a.y+a.height+2)group.add(other);
}
if(group.size!==parts.length)return;
const bounds=parts.map(n=>n.style);
const x=Math.min(...bounds.map(b=>b.x)),y=Math.min(...bounds.map(b=>b.y));
const right=Math.max(...bounds.map(b=>b.x+b.width)),bottom=Math.max(...bounds.map(b=>b.y+b.height));
const scale=repair?Math.min(8,640/(right-x),400/(bottom-y)):Math.min(3,440/(right-x),(bottom-14)/(bottom-y));
if(scale<1.2)return;
const base=repair?(500-(bottom-y)*scale)/2:y;
const left=repair?(800-(right-x)*scale)/2:Math.max(12,Math.min(788-(right-x)*scale,(x+right-(right-x)*scale)/2));
const round=v=>Math.round(v*100)/100;
for(const b of bounds){
b.x=round(left+(b.x-x)*scale);b.y=round(repair?base+(b.y-y)*scale:bottom+(b.y-bottom)*scale);
b.width=round(b.width*scale);b.height=round(b.height*scale);
}
}
// Make the edge visible both on the white PNG and the dark Studio canvas.
function contrastInk(fill){
 const rgb=[1,3,5].map(i=>parseInt(fill.slice(i,i+2),16));
 const light=rgb[0]*.213+rgb[1]*.715+rgb[2]*.072;
 return light>=210?'#465A67':light<45?'#778999':fill;
}
function vectorPlan(raw,palette=[],repair=false){
const doc=JSON.parse(raw.trim().replace(/^`{3}(?:json)?\s*|\s*`{3}$/gi,''));
const fail=()=>{throw Error('Invalid vector bounds or composition');};
const label=x=>typeof x==='string'&&/^[\p{L}\p{N} .-]{1,48}$/u.test(x)&&x.trim();
if(typeof doc?.title==='string')doc.title=doc.title.replace(/[_:–—]/g,' ').trim().slice(0,48);
if(!doc||!label(doc.title)||!Array.isArray(doc.layers)||doc.layers.length<3||doc.layers.length>18)fail();
const children=[],colors=new Set();
let detail=0;
for(const layer of doc.layers){
if(!Array.isArray(layer)||layer.length<3||layer.length>98)fail();
const name=typeof layer[0]==='string'?layer[0].replace(/_/g,' '):layer[0];
const material=typeof layer[1]==='string'&&/^@[1-9]$/.test(layer[1])?Number(layer[1][1]):0;
let fill=material?palette[material-1]:layer[1];
if(typeof fill==='string'&&/^#[a-f0-9]{3}$/i.test(fill))fill='#'+[...fill.slice(1)].map(c=>c+c).join('');
let xy=layer.length===3?layer[2]:layer.slice(2);
if(s.CLEAIntent)xy=s.CLEAIntent.polygon(xy);
if(Array.isArray(xy)&&xy.length<=48&&xy.every(p=>Array.isArray(p)&&p.length===2))xy=xy.flat();
if(!label(name)||typeof fill!=='string'||!/^#[a-f0-9]{6}$/i.test(fill)||!Array.isArray(xy)||xy.length<6||xy.length>96||xy.length%2)fail();
const xs=[],ys=[];
for(let j=0;j<xy.length;j+=2){
const x=xy[j],y=xy[j+1];
if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>800||y>500)fail();
xs.push(x);ys.push(y);
}
const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x,height=Math.max(...ys)-y;
if(width<1||height<1)fail();
const points=xs.map((v,i)=>[Math.round(1000*(v-x)/width),Math.round(1000*(ys[i]-y)/height)]);
const area=xs.reduce((a,v,i)=>a+v*ys[(i+1)%xs.length]-ys[i]*xs[(i+1)%xs.length],0);
if(Math.abs(area)<8)fail();
if(width*height>300&&Math.abs(area)<1.97*width*height)detail++;
colors.add(fill.toLowerCase());
children.push({kind:'drawing',id:'layer_'+children.length,label:name,points,closed:true,fill,ink:contrastInk(fill),weight:3,style:{x,y,width,height}});
}
if(!detail||colors.size<2)fail();
reframe(children,palette,repair);
const {areas,buffer}=visibleLayers(children);
const visible=new Set(children.filter((_,i)=>areas[i]>=10).map(n=>n.fill.toUpperCase()));
if(visible.size<2||areas.filter(n=>n>=10).length<3)fail();
const foreground=children.map((node,i)=>areas[i]>=10&&
!(node.style.width>=790&&node.style.height>=160));
if(fragmented(buffer,children,foreground,palette))throw Error('Detached contours');
let left=160,right=-1,top=100,bottom=-1,count=0;
for(let i=0;i<buffer.length;i++){
if(!foreground[buffer[i]])continue;
const x=i%160,y=Math.floor(i/160);
left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);count++;
}
if(count<180||(right-left+1<56&&bottom-top+1<48))throw Error('Subject too small');
for(let i=0;i<palette.length;i++){
const pixels=children.reduce((sum,node,j)=>sum+(foreground[j]&&node.fill.toUpperCase()===palette[i]?areas[j]:0),0);
if(pixels<20)throw Error('Missing visible material @'+(i+1));
}
return {format:'clea7.studio-tools/1',operations:[{tool:'project.create',grammar:'classic',screen:'home',title:doc.title},
{tool:'ui.compose',screen:'home',nodes:[{kind:'space',id:'artwork',label:doc.title,size:[800,500],children}]}],checks:[]};
}
async function localVector(intent,project,signal,palette,progress){
const doc=s.CLEA7Visual?.vectorDocument?.(intent,palette);
if(!doc)return null;
progress('Slažem lokalni vektorski crtež…');
const plan=vectorPlan(JSON.stringify(doc),palette);
const proposal=await s.CLEA7AppAuthoring.operate(plan,{project,mode:'create',signal});
await s.CLEA7AppAuthoring.recheck(proposal,project,{signal});
proposal.previewOnly=true;proposal.modelInvoked=false;proposal.sourceOrigin='device-draw';
proposal.modelProfile='CLEA lokalni Draw';
return proposal;
}
async function proposeVector(intent,project,signal,ask,progress){
if(!vectorIntent(intent))return null;
const palette=requestedColors(intent);
const materials=palette.length?' Required subject material slots: '+palette.map((c,i)=>'@'+(i+1)+' means '+c).join(', ')+'. Use each slot string instead of hex in the relevant subject polygon. Never assign slots to the background.':'';
const prompt='Design an original vector illustration. Preserve the number of requested parts. Separate adjacent forms by contrast. Use natural curves for organic shapes and include characteristic small parts in proportion. Identify the distinctive anatomy or structural parts of the subject and show their relative sizes and placement. Give each part a specific name. Never substitute a generic icon or ball. JSON only {"title":"title","layers":[["part","#RRGGBB",[x,y,x,y,x,y,...]],...]}. 6 to 10 layers back to front. '+(s.CLEAIntent?'For ellipses replace the point list with ["oval",cx,cy,rx,ry], for straight strokes ["bar",x1,y1,x2,y2,width]. Otherwise use ':'Use ')+'4 to 9 points per polygon. Use only letters and spaces for names. Canvas 800x500 from top left. Keep x within 0..800 and y within 0..500. Make a recognizable silhouette filling 65% width or 75% height. Join touching parts with overlap, avoid gaps and floating fragments. Use coherent proportions, highlights and shadows. Apply requested colors to actual parts, not scenery. No code.'+materials+' Task: '+intent;
let correction='';
for(let i=0;i<2;i++){
signal.throwIfAborted();
progress(i?'Ispravljam konture…':'Oblikujem slojeve crteža…');
const response=await ask((prompt+correction).slice(0,2950),[],signal);
signal.throwIfAborted();
if(!response)break;
try{
let plan;
try{plan=vectorPlan(response.reply,palette);}
catch(error){
 if(error.message!=='Subject too small')throw error;
 progress('Prilagođavam veličinu crteža…');
 plan=vectorPlan(response.reply,palette,true);
}
const parts=plan.operations[1].nodes[0].children;
if(new Set(parts.map(p=>normalized(p.label))).size<3)throw Error('Missing distinct parts');
progress('Provjeravam crtež u BIL Runtimeu…');
const proposal=await s.CLEA7AppAuthoring.operate(plan,{project,mode:'create',signal});
await s.CLEA7AppAuthoring.recheck(proposal,project,{signal});
proposal.previewOnly=true;proposal.modelInvoked=true;proposal.sourceOrigin=response.device?'device-draw':'cloud-draw';
proposal.modelProfile=response.model||response.source;
return proposal;
}catch(e){
signal.throwIfAborted();
correction=(e.message==='Missing distinct parts'?' Include at least three distinctly named structural parts.':'')+(e.message==='Detached contours'?' Join disconnected color fragments into the main silhouette with overlapping contours.':'')+(e.message==='Subject too small'?' Enlarge subject.':'')+(/^Missing visible material @[0-9]$/.test(e.message)?' '+e.message+'.':'')+'\nRegenerate compact valid JSON. Use 7 layers. Keep all coordinates in bounds, at least three distinct noncollinear vertices per shape. No nested coordinate arrays.';
if(response.reply.length<1500)correction+=' Previous invalid geometry: '+response.reply;
}
}
return localVector(intent,project,signal,palette,progress);
}
function cloudPlanPrompt(intent,repair=''){
const multiple=/\b(?:ekran|screen|stranic)\w*/i.test(intent);
const text='Design '+(multiple?'a connected interactive app with 1-4 screens, matching the requested screen count':'a single-screen interactive app')+' in the task language. Only a JSON object with four arrays named v,e,s,t. No markdown or code. '
+'v contains [asciiVariableName,initialNumberOrStringOrBoolean]. e contains [asciiEventName,[[variableName,expressionString],...]]. '
+'Expressions use declared variables, quoted string literals, arithmetic + - * / and parentheses. No JS. '
+(multiple?'s is a list of [asciiScreenId,title,items]. Navigation item ["n",buttonLabel,targetScreenId] opens another screen. Provide return navigation on secondary screens. Only one link per target. Each event must have just one button and change an output on its screen. ':'s contains one [asciiScreenId,title,items]. ')+'Items: ["i",variableName,label] input, ["b",label,eventName] button, ["o",expressionString] output or ["h",label] heading. '
+'t contains sequential tests [eventName,{inputVariable:value},{changedVariable:expectedValue}]. Test EVERY button using real expected values after its click, in order from the initial state. Empty input object if no inputs. Show changes in outputs. No other properties. Task: '+intent;
return text+(repair?'\nCorrect this invalid candidate: '+repair.slice(0,Math.max(0,2900-text.length)):'');
}
function checkedPlan(response){
const raw=response.reply.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi,'');
const doc=JSON.parse(raw),bad=()=>{throw Error('Plan treba podatke, jedan ekran, dugmad i provjeru svake radnje.');};
if(!doc||Object.keys(doc).sort().join()!=='e,s,t,v'||!Array.isArray(doc.t)||!doc.t.length||doc.t.length>20)bad();
const {v,e,s:screens,t}=doc;
const plan=s.CLEA7PublicPlan.expand(JSON.stringify({v,e,s:screens}));
if(plan.screens.length>4)bad();
for(const screen of plan.screens){
 const targets=new Set();
 screen.items=screen.items.filter(item=>{
  if(item.kind!=='navigate')return true;
  if(targets.has(item.opens))return false;
  targets.add(item.opens);return true;
 });
}
const pages=new Map(plan.screens.map(p=>[p.id,p]));
if(pages.size!==plan.screens.length)bad();
// Every screen must be reachable and have a path back. Validate before compilation.
for(const page of pages.values()){
 const seen=new Set([page]);
 for(const curr of seen)for(const item of curr.items)if(item.kind==='navigate'){
  const target=pages.get(item.opens);
  if(!target||target===curr)bad();
  seen.add(target);
 }
 if(seen.size!==pages.size||page.items.every(i=>i.kind==='navigate'))bad();
}
const items=plan.screens.flatMap(p=>p.items),flows=new Set(items.filter(i=>i.kind==='button').map(i=>i.runs));
const values=new Map(v),handlers=new Map(e);
if(items.filter(i=>i.kind==='button').length!==flows.size||!flows.size||!items.some(i=>i.kind==='show')||flows.size!==e.length||handlers.size!==e.length||values.size!==v.length)bad();
const valid=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.entries(obj).every(([k,val])=>values.has(k)&&typeof val===typeof values.get(k));
const remaining=new Set(flows);
const checks=t.map(row=>{
if(!Array.isArray(row)||row.length!==3)bad();
const [flow,inputs,expect]=row;
if(!flows.has(flow)||!handlers.has(flow)||!valid(inputs)||!valid(expect)||!Object.keys(expect).length||
!handlers.get(flow).some(([k])=>Object.hasOwn(expect,k)))bad();
remaining.delete(flow);
return {flow,inputs,expect};
});
if(remaining.size)bad();
return {reply:JSON.stringify(plan),checks,title:plan.screens[0].title.slice(0,80),modelProfile:response.model||response.source};
}
async function proposeCompact(intent,project,signal,ask,progress){
let repair='';
for(let attempt=0;attempt<2;attempt++){
if(signal.aborted)throw Error('Zaustavljeno.');
progress(attempt?'Ispravljam plan nakon provjere…':'Pripremam logiku i provjere aplikacije…');
const response=await ask(cloudPlanPrompt(intent,repair),[],signal);
if(!response||signal.aborted)return null;
try{
const candidate=checkedPlan(response);
const count=intent.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/\b(\d{1,2}|dva|dvije|tri|cetiri|two|three|four) (?:ekran|screen|stranic)/);
if(count&&JSON.parse(candidate.reply).screens.length!==Number(({dva:2,dvije:2,tri:3,cetiri:4,two:2,three:3,four:4})[count[1]]||count[1]))throw Error('Screen count');
candidate.trace=[{phase:'plan',model:candidate.modelProfile,attempt:attempt+1,checks:candidate.checks.length}];
const author=s.CLEA7AppAuthoring.create({generate:async()=>candidate,attempts:1});
progress('Pokrećem aplikaciju i provjeravam dugmad…');
return await author.propose(intent,{project,mode:'create',representation:'public-staged',signal,requireVisibleChanges:true});
}catch(error){
if(signal.aborted)throw error;
// Never send local exception details, project source or file paths.
repair=(error.code==='Verification'?'Event output did not match expected state. ':'Invalid plan, expression or test. ')+response.reply;
}
}
return null;
}
function selfInquiry(text){
if(s.CLEAIntent?.hostQuestion?.(text)||s.CLEAIntent?.capability(text))return true;
const t=normalized(text).replace(/[-?!.,]+/g,' ').replace(/\s+/g,' ').trim();
if(t.length>200||/\b(?:napravi|napisi|nacrtaj|prevedi|objekt|create|translate|write|pretend|zamisli)\b/.test(t))return false;
return /\b(?:(?:ko|tko|koji model|ciji|sta|sto|k[o0]j[ia]) si(?: ti)?(?=$| i | zapravo| tacno| po | stvarno| model)|^kosi(?: ti)?$|(?:jesi li|jesil|jesi|da li si|si li) (?:ti )?(?:gpt ?[0-9]*|chatgpt|openai|qwen|clea)|(?:tvoj[aeiu]?|tvom) (?:model\w*|sintez\w*|arhitektur\w*|jezgr\w*|mogucnost\w*|alat\w*|identitet)|(?:sta|sto) (?:sve |mi )?(?:mozes|znas)(?: ti| sve| uraditi| napraviti| raditi)?$|^(?:koje su |kakve su )ti mogucnosti$|kako (?:ti )?radis$|koj[ia] (?:si )?model (?:koristis|odgovara|radi)|who are you|what (?:model are you|can you do)|are you (?:chatgpt|gpt|openai))\b/.test(t);
}
function systemFacts({hp,cloud,student,last,english:e,question=""}){
const q=normalized(question),lines=[],say=(bs,en)=>lines.push(e?en:bs),h=hp?.ready&&hp;
if(s.CLEAIntent?.hostQuestion?.(question)){
 say('CLEA AI je dio BL CLEA 7.','CLEA AI is part of BL CLEA 7.');
 if(h)say('Dostupan je CLEA servis na HP računaru.','The CLEA service on the HP computer is reachable.');
 if(cloud?.ready)say('Razgovor je dostupan preko Cloudflarea.','Cloudflare chat is available.');
 if(!h&&!cloud?.ready)say('Trenutno ne mogu potvrditi udaljeni servis.','I cannot confirm a remote service right now.');
 if(last)lines.push((e?'Previous reply via ':'Prethodni odgovor preko ')+last+'.');
 return lines.join(' ');
}
const skill=s.CLEAIntent?.capability(question);
if(skill)return s.CLEAIntent.facts(skill,h,e);
if(/mozes|mogucnost|alat|can you do|znas/.test(q)){
if(h||cloud?.ready)say('Mogu ti objasniti problem, uporediti rješenja ili doraditi tekst.','I can explain a problem, compare solutions or edit text.');
if(student?.context)say('Mogu se vratiti na detalje iz ovog razgovora.','I can refer back to this conversation.');
if(student?.propose&&s.CLEA7AppAuthoring?.operate){
say('Za aplikaciju s brojačem navedi početnu vrijednost i radnje dugmadi.','For a counter app, give a starting value and button actions.');
say('Možeš je pokrenuti ovdje, urediti u Studiju ili preuzeti BIL izvor.','Run it here, edit it in Studio or download the BIL source.');
}
if(h?.executionEngine==='clea7.executed-creation/1')say('Mogu pokušati izraditi i složeniji projekat prema tvom opisu.','I can also try building a more complex project from your description.');
if(s.CLEA7Visual?.renderLayers)say('Uz dostupan planer mogu izraditi nacrt u Drawu i izvesti PNG.','With a planner I can draft Draw layers and export PNG.');
if(!h?.webSearch&&s.CLEAResearch?.offer)say('Možeš odabrati Wikipediju, GitHub, Crossref ili npm i potvrditi pojam za pretragu.','Select Wikipedia, GitHub, Crossref or npm and confirm a search term.');
if(h?.webSearch)say('Mogu pretražiti internet i navesti izvore.','I can search the web and cite sources.');
if(!lines.length)say('U Studiju možeš crtati, uređivati BIL i pokrenuti projekat.','In Studio you can draw, edit BIL and run a project.');
return lines.join('\n\n');
}
say('Ja sam CLEA AI iz BL CLEA 7.','I’m CLEA AI from BL CLEA 7.');
if(!q||/model|gpt|openai|qwen|sintez|arhitektur|kako .*radis|jezgr/.test(q)){
if(last)lines.push((e?'Last reply via ':'Prethodni odgovor preko ')+last+'.');
if(h){
lines.push('HP · '+(h.model||'CLEA'));
const tools=[h.studioTools==='clea7.studio-tools/1'&&'Studio',h.bilAuthoring&&'BIL',h.executionEngine==='clea7.executed-creation/1'&&'Runtime',h.spatialIntelligence&&'Spatial',h.visualResearch&&'Draw',h.webSearch&&'Web'].filter(Boolean);
if(tools.length)lines.push(tools.join(', '));
}
if(cloud?.ready)lines.push('Cloudflare · chat');
if(!h&&!cloud?.ready)say('Trenutno ne mogu potvrditi aktivni model.','Active model unconfirmed.');
if(/sintez|arhitektur|kako .*radis|jezgr/.test(q))say('Modeli koriste zajedničku historiju razgovora. To ne potvrđuje zajednički trening.','Shared conversation history does not establish joint training.');
}
return lines.join('\n\n');
}
// First-person infrastructure attributions, not discussion of other services.
function inventedHost(t){
 const vendor='(?:open\\s*ai|chat\\s*gpt|anthropic|google|alibaba|microsoft|meta)\\b';
 const host='(?:server\\w*|posluzitelj\\w*|infrastruktur\\w*|cloud\\w*|oblak\\w*)';
 const claim="(?:ja sam|radim|nalazim se|pokrece me|pokrenuta? sam|hostovana? sam|moj[iae]? (?:kod|sistem|model|program|obrada)|clea(?: ai)? (?:radi|je)|i am|i run|i['’]m|i live|i operate|i was|i work)";
 const gap='[^.!?]{0,85}';
 return new RegExp('\\b'+claim+'\\b'+gap+'(?:'+host+gap+vendor+'|'+vendor+gap+host+')').test(t)
  ||new RegExp('\\b(?:moj[iam]?|my) '+host+gap+vendor+'|\\b'+vendor+gap+host+' (?:sam|radim|me pokrecu)\\b').test(t);
}
function falseIdentity(text){
const t=normalized(text).replace(/[*_~]/g,'').replace(/[‑‐–—-]/g,' ');
if(inventedHost(t.replace(/\s+/g,' ')))return true;
return /\b(?:(?:ja sam|zovem se|i am|i['’]m|moje ime je|kao|as an?) (?:an? |the |model |ai |modela )*(?:chat\s*gpt|gpt\s*\d|openai)|(?:moj\w* (?:arhitektur\w*|model|jezgro|osnov\w*)|razvio me|kreirao me|razvijen sam|i was (?:created|developed)|i run on|i am based on|my (?:architecture|model))[^.!?\n]{0,80}\b(?:openai|gpt\s*\d|chatgpt)|openai (?:me je|je moj))\b/.test(t);
}
function reviewedText(text,bs){
if(falseIdentity(text))return '';
if(!bs)return text;
const words={razumem:'razumijem',razume:'razumije',ovde:'ovdje',vreme:'vrijeme',primer:'primjer',sledeci:'sljedeći',sledeći:'sljedeći',sledeće:'sljedeće',rešenje:'rješenje',uvek:'uvijek',сада:'sada'};
return text.split(/(\x60{3}[\s\S]*?\x60{3}|\x60[^\n\x60]*\x60|https?:\/\/\S+|"[^"\n]*"|„[^“]*“)/g).map((part,i)=>i%2?part:part.replace(/\p{L}+/gu,w=>{
const key=w.toLowerCase();
if(!Object.hasOwn(words,key)||w===w.toUpperCase())return w;
const v=words[key];return key===w?v:v[0].toUpperCase()+v.slice(1);
})).join('');
}

function checkedVector(intent){
const palette=requestedColors(intent);
const doc=s.CLEA7Visual?.vectorDocument?.(intent,palette);
return doc?vectorPlan(JSON.stringify(doc),palette):null;
}
// All three chat entry points share only the retry deadline in this tab.
// Do not store prompts or send a delayed request on the user's behalf.
const cloudWindow=(()=>{
 const key='clea.cloud.next.v1';
 let quota=0,backoff=0;
 try{
  const saved=Number(s.sessionStorage?.getItem(key));
  if(saved>Date.now()&&saved<=Date.now()+86400000)quota=saved;
 }catch{}
 return {
  get quota(){return quota;},
  get until(){return Math.max(quota,backoff);},
  note(response){
   if(response?.status===429){
    const seconds=Number(response.headers.get('Retry-After'));
    const wait=Number.isInteger(seconds)&&seconds>0?Math.min(seconds,86400):60;
    quota=Math.max(quota,Date.now()+wait*1000);
    try{s.sessionStorage?.setItem(key,String(quota))}catch{}
   }else if(!response||response.status>=500)backoff=Date.now()+15000;
  },
  message(){
   if(quota<=Date.now())return 'Veza s modelom trenutno nije dostupna.';
   const left=Math.ceil((quota-Date.now())/1000);
   const time=new Date(quota).toLocaleTimeString('bs-BA',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
   return 'Privremeno je popunjena kvota za cloud. '+(left<90?'Pokušaj ponovo za '+left+' s.':'Sljedeći pokušaj je moguć od '+time+' po tvom vremenu.');
  }
 };
})();
async function deviceReady(question,language){
const api=globalThis.LanguageModel;
if(!api?.availability||!api.create||!cloudChatAllowed(question))return null;
if(!['bs','en'].includes(language))return null;
const options={expectedInputs:[{type:'text',languages:[language]}],expectedOutputs:[{type:'text',languages:[language]}]};
try{
const available=await Promise.race([api.availability(options),new Promise(resolve=>setTimeout(()=>resolve(null),350))]);
return available==='available'?options:null;
}catch{return null;}
}
async function deviceAnswer(question,rows,signal,lang){
let session;
try{
const options=await deviceReady(question,lang);
if(!options||signal.aborted)return null;
const context=conversationContext(question,{all:()=>rows});
const language=options.expectedOutputs[0].languages[0];
const guard=AbortSignal.any([signal,AbortSignal.timeout(30000)]);
const initialPrompts=[{role:'system',content:language==='bs'?
'Ti si CLEA AI. Odgovori na bosanskom. Radiš lokalno bez interneta i alata. Ne izmišljaj izvršene radnje.':
'You are CLEA AI. Reply in English. Offline text only. Never claim to have executed actions.'},...context.history.slice(-6)];
session=await globalThis.LanguageModel.create({...options,initialPrompts,signal:guard});
const answer=await session.prompt(context.question,{signal:guard});
if(guard.aborted||typeof answer!=='string'||!answer.trim()||answer.length>12000||
qualityFault(question,rows,answer)||reviewRevision(question,rows,answer))return null;
return reviewedText(answer.trim(),language==='bs');
}catch{return null;}
finally{session?.destroy?.();}
}
s.CLEA7PublicBrain=Object.freeze({cloudWindow,deviceReady,deviceAnswer,checkedCloud,qualityFault,imageRequest,lookupRequest,selfInquiry,systemFacts,reviewedText,falseIdentity,vectorIntent,requestedColors,vectorPlan,proposeVector,checkedVector,dialogueHistory,paintStream,readChat,cloudConversation,prose,formatted,compactIntent,cloudChatAllowed,publicTransport,cloudPlanPrompt,checkedPlan,proposeCompact,memory,chatQuestion,conversationContext,reviewRevision,toolPrompt,generateTools,classify,specialized,catalog});
})(globalThis);
