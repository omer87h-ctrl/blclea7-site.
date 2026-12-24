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
function classify(question,hasProject,lastIntent){
 const w=question.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/^(kako|sta je|objasni|zasto|what|why)\b/.test(w))return null;
 if(hasProject&&/\b(dodaj|promijeni|izmijeni|uredi|pomjeri|ukloni|oboj|povecaj|smanji|popravi|change|add|edit|move|remove|fix)\b/.test(w))return 'change';
 if(/^(?:molim\s+)?(?:napravi|kreiraj|izradi|nacrtaj|iscrtaj|dizajniraj|create|build|make|generate|draw|design)\b/.test(w))return 'create';
 if(/\b(napravi|kreiraj|izradi|hocu|zelim|create|build|make|generate)\b/.test(w)&&/\b(aplikacij\w*|app|application|igr\w*|game|program\w*|kalkulator\w*|kalucator\w*|calculator\w*|brojac\w*|counter|timer|stoperic\w*|editor\w*|galerij\w*|gallery|rokovnik|planer|kalendar|dnevnik|ekran\w*|scen\w*|cv|ocr|3d)\b/.test(w))return 'create';
 if(lastIntent&&/^(?:\d+|jedan|dva|tri|cetiri|pet|sest|sedam|osam|devet|deset)\s+ekran/.test(w))return 'create';
 return null;
}
// Preserve whole exchanges, never concatenate assistant text into a user request.
const normalized=t=>t.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const adjustment=t=>t.length<=150&&/^(?:(?:molim te |samo |ipak )?(?:na |in )?(?:bosan(?:sk|ks)|englesk|english|bosnian)|(?:zasto|sto|otkud|nemoj|ne pisi).*engles|(?:ne[, ]+)?(?:nisi (?:me |to )?(?:razum|shvat|skont)|pogresno si|promasi|nisam to pita|nije to)|(?:vrati|nazad|nastavi|back to|return to).*(?:tem|ranij|preth|prv|topic|earlier))/i.test(normalized(t));
function dialogueHistory(question,rows){
 const turns=[];
 for(let i=0;i+1<rows.length;i+=2){
  const u=rows[i],a=rows[i+1];
  if(u.role==='user'&&a.role==='assistant'&&u.content.trim()&&a.content.trim())turns.push([u,a]);
 }
 const chosen=new Set(turns.slice(-1));
 const topics=turns.filter(([u])=>!adjustment(u.content));
 if(topics.length)chosen.add(topics.at(-1));
 const terms=new Set(normalized(question).match(/[a-z0-9]{5,}/g)||[]);
 const related=topics.slice(0,-1).reverse().find(([u])=>(normalized(u.content).match(/[a-z0-9]{5,}/g)||[]).some(w=>terms.has(w)));
 const language=turns.slice().reverse().find(([u])=>adjustment(u.content)&&/bosan|engles|english|bosnian/.test(normalized(u.content)));
 const resume=/^(vrati|nazad|nastavi|back to|return to).*(tem|ranij|preth|prv|topic|earlier)/.test(normalized(question));
 if(resume&&topics.length>1&&topics.at(-1)===turns.at(-1)){
  chosen.add(/prv|first/.test(normalized(question))?topics[0]:topics.at(-2));
 }
 const extra=language||related;
 if(extra&&chosen.size<3)chosen.add(extra);
 for(let i=turns.length-1;i>=0&&chosen.size<3;i--)chosen.add(turns[i]);
 return turns.filter(t=>chosen.has(t)).flat().map(x=>({role:x.role,content:fit(x.content,800)}));
}
// Only the read-only conversation endpoint may replay. Never append two
// generations to each other or retry a quota, model error, timeout or stop.
async function readChat(url,options,{streaming,onFrame,onReconnect,limit=12000}){
 if(!/\/chat(?:\/stream)?$/.test(url))throw Error('Nepoznat servis za razgovor.');
 class Disconnected extends Error{code='CLEA_DISCONNECTED'}
 const closed=()=>new Disconnected('Veza je prekinuta prije završetka odgovora.');
 for(let attempt=0;attempt<2;attempt++){
  options.signal.throwIfAborted();
  try{
   let res;
   try{res=await fetch(url,options);}catch(e){if(e instanceof TypeError)throw closed();throw e;}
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
function conversationContext(question,mem){return {question,history:dialogueHistory(question,mem.all())};}
const specialized=x=>/\b(3d|ocr|sense|cv|igr[auie]|game|fizik\w*|physics|vektor\w*|vector|objekt\w*|mesh|scen\w*)\b/i.test(x);
// Only new scalar BIL projects, never existing source, Draw or external effects.
function compactIntent(text){
 const q=text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const app=/\b(?:app|aplikacij\w*|program|alat|application|calculator|kalkulator\w*)\b/.test(q);
 const interactive=/\b(?:dugm\w*|tipk\w*|gumb\w*|button\w*|izracun\w*|racuna\w*|calculate\w*|counter|broj\w*|kalkulator\w*|calculator|unos\w*|polj\w*|input\w*|prikaz\w*)\b/.test(q);
 return q.length<=480 && app && interactive
  && !/\b(?:[23]d|draw|nacrt\w*|crtanj\w*|game|igr\w*|anim\w*|map\w*|graf\w*|slik\w*|camera|vision|internet|web|api|http\w*|podaci|baz\w*|database|kolekc\w*|list\w*|tabel\w*|stor\w*|sprem\w*|sacuv\w*|save|sensor\w*|sense|ocr|cv|timer|clock|vrijeme|screen\w*|ekran\w*|file|datotek\w*|token|tajna|privat\w*|lozink\w*|password|secret)\b|@/.test(q);
}
// Send whole turns only. Never silently remove a sensitive turn and
// answer a follow-up against a different conversation.
const sensitive=/(?:sk-(?:proj-)?[a-z0-9_-]{16,}|gsk_[a-z0-9]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_ -]?key|password|lozinka|token)\s*[:=]\s*\S+|[\w.+-]+@[\w.-]+\.\w+)/i;
function cloudConversation(question,rows,consent){
 if(!consent||!cloudChatAllowed(question))return null;
 const history=dialogueHistory(question,rows);
 if(history.some(m=>sensitive.test(m.content)))return null;
 // Language corrections belong to the user. Do not teach the next
 // inference a mistaken language choice from the assistant's acknowledgement.
 const choice=text=>{
  const t=normalized(text);
  if(/^(zasto|sto|otkud|nemoj|ne pisi).*engles/.test(t))return 'bs';
  const explicit=t.match(/^(?:(?:molim te|samo|ipak|odgovori|pisi|please|reply) )*(?:na |in )?(bosansk\w*|bosnian|english|englesk\w*)[.!? ]*$/);
  if(explicit)return explicit[1].startsWith('bos')?'bs':'en';
  return '';
 };
 // A rejected answer must not become evidence for the next inference.
 const rejected=t=>/^(?:ne[, ]+)?(?:nisi (?:me |to )?(?:razum|shvat|skont)|pogresno si|promasi|nisam to pita|nije to)/.test(normalized(t));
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
 const current=choice(question);
 const preferred=current||(adjustment(question)?history.slice().reverse().find(m=>m.role==='user'&&choice(m.content))?.content:'');
 const lang=current||(preferred?choice(preferred):'');
 const topic=history.filter(m=>m.role==='user'&&!adjustment(m.content)).at(-1);
 const repair=!!(lang&&topic&&adjustment(question));
 const context=repair?substantive:history;
 if(rejected(lastUser)&&/^(vrati|nazad|nastavi|back to|return to)/.test(normalized(question))&&topic){
  const query=(lang==='en'?'Try a different approach to the original request.':'Razradi prvobitni zahtjev drugačijim pristupom.')+'\n'+topic.content+'\n'+question;
  if(!cloudChatAllowed(query))return null;
  return {question:query,history:substantive.slice(0,-2),cloudConsent:true};
 }
 const prompt=chatQuestion(question,null);
 const direction=lang==='bs'?'Odgovori na bosanskom jeziku.':'Respond in English.';
 // A short language preference applies to the original task. Avoid
 // endorsing an unsupported claim about the previous response's language.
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
function cloudPlanPrompt(intent,repair=''){
 const text='Design a single-screen interactive app in the task language. Only a JSON object with four arrays named v,e,s,t. No markdown or code. '
 +'v contains [asciiVariableName,initialNumberOrStringOrBoolean]. e contains [asciiEventName,[[variableName,expressionString],...]]. '
 +'Expressions use declared variables, quoted string literals, arithmetic + - * / and parentheses. No JS. '
 +'s contains one [asciiScreenId,title,items]. Items: ["i",variableName,label] input, ["b",label,eventName] button, ["o",expressionString] output or ["h",label] heading. '
 +'t contains sequential tests [eventName,{inputVariable:value},{changedVariable:expectedValue}]. Test EVERY button using real expected values after its click, in order from the initial state. Empty input object if no inputs. Show changes in outputs. No other properties. Task: '+intent;
 return text+(repair?'\nCorrect this invalid candidate: '+repair.slice(0,Math.max(0,2900-text.length)):'');
}
function checkedPlan(response){
 const raw=response.reply.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi,'');
 const doc=JSON.parse(raw),bad=()=>{throw Error('Plan treba podatke, jedan ekran, dugmad i provjeru svake radnje.');};
 if(!doc||Object.keys(doc).sort().join()!=='e,s,t,v'||!Array.isArray(doc.t)||!doc.t.length||doc.t.length>20)bad();
 const {v,e,s:screens,t}=doc;
 const plan=s.CLEA7PublicPlan.expand(JSON.stringify({v,e,s:screens}));
 if(plan.screens.length!==1)bad();
 const items=plan.screens[0].items,flows=new Set(items.filter(i=>i.kind==='button').map(i=>i.runs));
 const values=new Map(v),handlers=new Map(e);
 if(!flows.size||!items.some(i=>i.kind==='show')||flows.size!==e.length||handlers.size!==e.length||values.size!==v.length)bad();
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
s.CLEA7PublicBrain=Object.freeze({dialogueHistory,readChat,cloudConversation,prose,formatted,compactIntent,cloudChatAllowed,publicTransport,cloudPlanPrompt,checkedPlan,proposeCompact,memory,chatQuestion,conversationContext,toolPrompt,generateTools,classify,specialized,catalog});
})(globalThis);
