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
// One shared context for approved cloud and HP requests. The original
// question stays in memory, not the augmented prompt.
function conversationContext(question,mem){return {question:chatQuestion(question,mem),history:mem.wire()};}
const specialized=x=>/\b(3d|ocr|sense|cv|igr[auie]|game|fizik\w*|physics|vektor\w*|vector|objekt\w*|mesh|scen\w*)\b/i.test(x);
// Only new scalar BIL projects, never existing source, Draw or external effects.
function compactIntent(text){
 const q=text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return q.length<=480 && /\b(?:app|aplikacij\w*|program|alat|application|calculator|kalkulator\w*)\b/.test(q)
  && /\b(?:dugm\w*|tipk\w*|gumb\w*|button\w*|izracun\w*|racuna\w*|calculate\w*|counter|broj\w*|kalkulator\w*|calculator)\b/.test(q)
  && !/\b(?:[23]d|draw|nacrt\w*|crtanj\w*|game|igr\w*|anim\w*|map\w*|graf\w*|slik\w*|camera|vision|internet|web|api|http\w*|podaci|baz\w*|database|kolekc\w*|list\w*|tabel\w*|stor\w*|sprem\w*|sacuv\w*|save|sensor\w*|sense|ocr|cv|timer|clock|vrijeme|screen\w*|ekran\w*|file|datotek\w*|token|tajna|privat\w*|lozink\w*|password|secret)\b|@/.test(q);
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
s.CLEA7PublicBrain=Object.freeze({compactIntent,cloudPlanPrompt,checkedPlan,proposeCompact,memory,chatQuestion,conversationContext,toolPrompt,generateTools,classify,specialized,catalog});
})(globalThis);
