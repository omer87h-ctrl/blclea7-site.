import {recall,fingerprint} from './dialogue.mjs';
import {drawDocument} from './draw.mjs';
// CLEA Synthesis: no per-model API keys. This Worker has only the AI binding
// and an isolated quota object, never HP credentials, owner files or tools.
const ORIGIN='https://clea7.brzoilokalno.com';
const PREFIX='/api/clea-hybrid/';
const DIRECT_HOST='clea-synthesis-hybrid.omerhotovic87h.workers.dev';
const validToken=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{32,128}$/.test(value);
// Anonymous public access: pseudonymous daily network bucket, not authentication.
// The runtime secret stays server-side. Never trust forwarded client headers.
async function networkBucket(request,env){
 const ip=request.headers.get('CF-Connecting-IP')||'';
 if(!validToken(env.CLEA_HYBRID_OWNER_TOKEN)||!ip||ip.length>64||!/^[0-9a-f:.]+$/i.test(ip))return null;
 const enc=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',enc.encode(env.CLEA_HYBRID_OWNER_TOKEN),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const digest=await crypto.subtle.sign('HMAC',key,enc.encode(Math.floor(Date.now()/86400000)+':'+ip));
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
export function networkAllowance(row,day,minute){
 const current=row?.day===day?row:{day,minute,dailyCalls:0,minuteCalls:0};
 return current.dailyCalls<12&&(current.minute!==minute||current.minuteCalls<2);
}
function cors(response){
 const headers=new Headers(response.headers);
 headers.set('Access-Control-Allow-Origin',ORIGIN);
 headers.set('Vary','Origin');
 if(headers.has('Retry-After'))headers.set('Access-Control-Expose-Headers','Retry-After');
 return new Response(response.body,{status:response.status,headers});
}
const MODELS={
  deep:{id:'@cf/openai/gpt-oss-120b',name:'GPT-OSS 120B',input:0.031818,output:0.068182},
  fast:{id:'@cf/zai-org/glm-4.7-flash',name:'GLM 4.7 Flash',input:0.0055,output:0.0364},
  creative:{id:'@cf/google/gemma-4-26b-a4b-it',name:'Gemma 4 26B',input:0.009091,output:0.027273}
};
// Chat-only alternatives. Never expand the pilot fanout or its fixed reservation.
const EXTRA={
  compact:{id:'@cf/meta/llama-3.1-8b-instruct-fp8-fast',name:'Llama 3.1 8B FP8 Fast',input:.004119,output:.034868},
  multilingual:{id:'@cf/mistralai/mistral-small-3.1-24b-instruct',name:'Mistral Small 3.1',input:.031876,output:.050488}
};
// Shared estimated daily envelope: 4500 pilot + 5000 chat + 500 buffer.
// Keep legacy reservations intact; a fixed short prompt now reserves 500 units.
const MAX_OUTPUT=1024, DAILY=5000, PILOT_DAILY=4500, PILOT_UNITS=500;
function reply(value,status=200){
 return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}
function social(text){
 const q=text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[,.?!…]+/g,' ').replace(/\s+/g,' ').trim();
 return /^(?:(?:hej|ej|e|alo|pozdrav|cao|zdravo|clea|bolan|ba) )*(?:(?:gdje|dje|de|gdi) ?si(?: ti)?|sta (?:ima|se radi|ima novo|ima novog)|kako (?:si|ide)|jesi (?:li )?tu|jesil tu|hej|alo|cao|zdravo|pozdrav)(?: (?:ba|bolan|jarane|clea|kod tebe|danas))*$/.test(q);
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
const hostClaim=t=>inventedHost(t.normalize('NFKD').replace(/[\u0300-\u036f*_~`]/g,'').toLowerCase().replace(/[‑‐–—-]/g,' ').replace(/\s+/g,' '));
export function route(question,history){
 // Both client contracts start with "Design". Match the contract before
 // creative prose to avoid spending a second reservation on the same JSON.
 if(requestKind(question)!=='chat')return 'deep';
 if(/(?:nacrtaj|draw|dizajn|design|kreativ|creative|priču|story|ideje|ideas)/i.test(question))return 'creative';
 // Flash needed a second quota reservation for short Bosnian turns
 // in the live probe. Prefer the working route and budget only a short reply.
 if(social(question))return 'deep';
 if(history.length===0&&question.length<120&&/^(?:zdravo|ćao|cao|pozdrav|hello|hi|hvala|thanks)\b/i.test(question.trim()))return 'fast';
 return 'deep';
}
export function validate(data){
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(k=>!['question','history','cloudConsent'].includes(k))||data.cloudConsent!==true)return null;
 const q=data.question,h=data.history;
 if(typeof q!=='string'||!q.trim()||q.length>3000||!Array.isArray(h)||h.length>6||h.length%2)return null;
 let historyLength=0;
 for(let i=0;i<h.length;i++){
  const m=h[i];
  if(!m||typeof m!=='object'||Object.keys(m).sort().join(',')!=='content,role'||m.role!==(i%2?'assistant':'user')||typeof m.content!=='string'||!m.content.trim()||m.content.length>1600)return null;
  historyLength+=m.content.length;
 }
 if(historyLength>4800)return null;
 const all=q+'\n'+h.map(m=>m.content).join('\n');
 // Defense in depth, not an assurance that all sensitive content is detected.
 if(/(?:sk-(?:proj-)?[a-z0-9_-]{16,}|gsk_[a-z0-9]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_ -]?key|password|lozinka|token)\s*[:=]\s*\S{5,})/i.test(all))return null;
 return {question:q.trim(),history:h};
}
export function completed(value){
 // Responses API: accept only a terminal, complete assistant message.
 // Never expose reasoning, tool calls or incomplete/refused content as chat.
 if(value?.status==='completed'&&Array.isArray(value.output)){
  const messages=value.output.filter(item=>item?.type==='message'&&item.role==='assistant');
  if(!messages.length||messages.some(item=>item.status&&item.status!=='completed'))return null;
  const content=messages.flatMap(item=>Array.isArray(item.content)?item.content:[]);
  if(content.some(part=>part?.type==='refusal'))return null;
  const text=content.filter(part=>part?.type==='output_text'&&typeof part.text==='string').map(part=>part.text).join('\n').trim();
  return text&&text.length<=12000?text:null;
 }
 const choice=value?.choices?.[0];
 if(choice){
  if(choice.finish_reason!=='stop'||typeof choice.message?.content!=='string')return null;
  const s=choice.message.content.trim();return s&&s.length<=12000?s:null;
 }
 // Some Workers AI models return the native text-generation shape.
 // Require an explicit terminal stop signal; otherwise fall back.
 if(value?.finish_reason==='stop'&&typeof value.response==='string'){
  const s=value.response.trim();return s&&s.length<=12000?s:null;
 }
 return null;
}
// Check the contract of CLEA-generated prompts, never execute model output.
// Full geometry, event traces and graph validation remain in the BIL client.
function requestKind(question){
 if(/^Design an original vector illustration\./.test(question)&&question.includes('"layers"'))return 'drawing';
 if(/^Design a (?:single-screen|connected) interactive app\b/.test(question)&&question.includes('arrays named v,e,s,t'))return 'application';
 return 'chat';
}
// Replace the legacy geometry vocabulary only in the client contract.
function drawingRequest(question){
 const start=question.indexOf('For ellipses replace the point list');
 const end=question.indexOf('Use only letters and spaces for names.');
 const task=question.indexOf(' Task: ');
 if(start<0||end<=start||task<=end)return question;
 return question.slice(0,start)+
  'Use contour tools instead of approximating connections by flat bars. '+
  'For open bent attachments or grips use ["loop",parentIndex,side,reach,width]. '+
  'For protruding tapered parts use ["extension",parentIndex,side,reach,baseWidth,rise,tipWidth]. '+
  'parentIndex is the zero-based layer number of an earlier body. side is "left","right","top" or "bottom". '+
  'Reach in pixels from body edge, rise positive upward. The engine connects these automatically. '+
  'Other tools: ["oval",cx,cy,rx,ry], ["smooth",x,y,...], or raw polygon points. '+
  question.slice(end);
}
function instructions(kind){
 const base='You are CLEA AI in BL CLEA 7. Never invent your provider, sources, personal facts, or completed actions.';
 if(kind==='drawing')return base+' Return only compact valid JSON. Reason about the silhouette first. Draw the most recognizable silhouette at large scale. For curved, tapering or hollow parts use ["curve",startX,startY,controlX,controlY,endX,endY,startWidth,endWidth], a thick quadratic stroke. To leave an opening, bend the stroke well away from the body and attach both ends. For a rounded outline use ["smooth",x,y,x,y,...] with 4-10 vertices. Respect relative lengths and direction. Keep the subject inside a 20 px margin. Build the defining outline and visible structural details from overlapping polygons. Avoid generic round substitutes. Use ovals only for genuinely round parts.';
 if(kind==='application')return base+' Return only the requested JSON for local verification. No explanation. Check every reference, number and constraint before answering.';
 return base+' Speak like a thoughtful conversation partner. Match the user’s register. Respond to the point or feeling first. Read informal spelling in context. Avoid service menus and stock offers of help. A short correction supersedes the earlier detail. Never guess the host or company. Answer the last turn in context. Respect corrections and requested language. Use natural Bosnian ijekavica for Bosnian. Check reasoning, units and names. Keep the exact subject of a calculation throughout. If unsure about inflection, give the final count without repeating the noun. Write basic calculations in plain text. The client handles Draw, Studio and confirmed web lookups. Do not claim to have used them or infer they are disabled from this text session.';
}
// Only simplify a complete inline arithmetic expression. Keep fractions
// grouped. Leave prose, code and unsupported mathematical notation intact.
function readable(text){
 if(text.includes('`'))return text;
 return text.replace(/\\\(([^\n]{1,400}?)\\\)/g,(source,expr)=>{
  if(!/\d/.test(expr)||!expr.trim())return source;
  const simple=expr.replace(/\\text\{([\p{L} ]{1,20})\}/gu,'$1')
   .replace(/\\(?:cdot|times)\b/g,'×').replace(/\\div\b/g,'÷')
   .replace(/\\[ ,]/g,' ').replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g,'($1) ÷ ($2)')
   .replace(/ +/g,' ').trim();
  return /^[\p{L}\d .,+×÷=()%*/−-]+$/u.test(simple)&&/[=+×÷*/−-]/.test(simple)?simple:source;
 });
}
const drawingRepairs={
 incomplete:'Keep the drawing concise, using 6 complete layers and compact contour tools.',
 syntax:'Return only a JSON object with title and layers. Use numbers without units and no comments.',
 layers:'The proposed layer count is too low. Give 6 to 10 separately editable structural parts and surface details.',
 geometry:'Use only numeric polygon point lists or the specified contour tools with numeric parameters. Attach only to existing earlier layers.',
 material:'Use only requested @ slots or #RRGGBB hex fills. No color names, gradients or transparency.',
 label:'Use short plain text names consisting of letters and spaces.'
};
// Technical recommendations are not measurements. A generated answer cannot
// serve as its own source for model numbers, classes or load ratings.
const technicalText=s=>s.normalize('NFKC').replace(/[‐‑–—−]/g,'-').replace(/[*_]/g,'').replace(/\s+/g,' ').toLowerCase();
function ratings(text){
 const values=new Set();
 for(const match of technicalText(text).matchAll(/\b\d+(?:[.,]\d+)?\s*(?:kg|kn|kw|kva|ma|mah|ah|bar|psi|mpa|v|w|nm)\b/g)){
  values.add(match[0].replace(/\s/g,'').replace(',','.'));
 }
 return values;
}
function identifiers(text){
 const t=text.normalize('NFKC').replace(/[‐‑–—−]/g,'-').replace(/[*_]/g,'').replace(/\s+/g,' '),codes=new Set();
 for(const match of t.matchAll(/(?:^|[^\p{L}\d])(?:klas[aeiu]|tip[au]?|model[au]?|class|type|standard[au]?)\s*[-: ]\s*["„“']?([\p{L}\d][\p{L}\d.-]{0,23})/giu)){
  const code=match[1].replace(/[.-]+$/,'');
  if(/^\p{Lu}{1,4}$/u.test(code)||/\d|-/.test(code))codes.add(code.toLowerCase());
 }
 for(const match of t.matchAll(/(?:^|[^\p{L}\d])([\p{L}\d]{1,12})\s*-\s*(?:klas[aeiu]|tip[au]?|class|type)\b/giu))codes.add(match[1].toLowerCase());
 for(const match of t.matchAll(/\b(?:iso|din|en|iec|ip)\s*-?\s*\d{2,6}(?:-\d+)*\b/gi))codes.add(match[0].toLowerCase().replace(/\s/g,''));
 return codes;
}
function sizing(data){
 const ask=data.question.split('\n').slice(-1)[0];
 if(!/preporu[čc]|preporuk|odabrati|izabrati|kupiti|recommend/i.test(ask)||
    /prevedi|citiraj|primjer|izračun|izracun|procijen|procjen|translate|quote|calculate|estimate|example/i.test(ask))return;
 const facts=data.history.filter(m=>m.role==='user').map(m=>m.content).concat(ask).join('\n');
 if(!ratings(facts).size&&!/(?:\b\d+(?:[.,]\d+)?\s*(?:m|cm|mm|kg|l)\b|\b(?:metara|metra|kilograma|litara|centimetara|volti|vati)\b)/i.test(facts))return;
 return {codes:identifiers(facts),values:ratings(facts),tokens:new Set(technicalText(facts).split(/[\s:,.]+/))};
}
function unsupported(spec,text){
 for(const v of ratings(text))if(!spec.values.has(v))return true;
 for(const v of identifiers(text))if(!spec.codes.has(v))return true;
 return false;
}
// Keep only a complete, standalone clarifying question from a completed
// generation. Never try to salvage truncated model output or tool JSON.
function clarification(text,spec){
 if(!text||hostClaim(text)||/[<>@{}\x60]|https?:/i.test(text))return null;
 const sentences=text.trim().split(/(?<=[.!?])\s+|\n+/u);
 const question=sentences.find(s=>s.length>=14&&s.length<300&&
  /^(?:kakv|ko[jl]|gdje |na ko|u ko|s koj|može[šmt]|da li |imate li |what |which |where |how |could you )/iu.test(s)&&
  s.endsWith('?')&&!unsupported(spec,s)&&!/\b(?:ili ovo|ovaj|takv|ovog|ova dva|above|these|those)\b/i.test(s));
 if(!question)return null;
 // Keep a requested identifying detail only if the identifier occurs
 // verbatim in the user's evidence. No guessed product labels or numbers.
 const first=sentences[0];
 const identity=/^(?:naziv |ime |zove se |name |the name )/i.test(first)&&first.length<100&&first.endsWith('.')&&
  !unsupported(spec,first)&&technicalText(first).split(/[\s:,.]+/).some(word=>word.length>3&&/\d/.test(word)&&spec.tokens.has(word));
 return identity?first+' '+question:question;
}
export function inspectReply(data,text,reject=()=>{}){
 if(!text)return null;
 const kind=requestKind(data.question);
 if(kind!=='chat'){
  try{
   const plain=text.replace(/^`{3}(?:json)?\s*|\s*`{3}$/gi,'');
   const value=JSON.parse(plain);
   if(kind==='drawing'){
    if(data.question.includes('6 to 10 layers')&&value?.layers?.length<6){
     reject('layers');return null;
    }
    return drawDocument(value);
   }
   const fields=['v','e','s','t'];
   return fields.every(key=>Array.isArray(value?.[key])&&value[key].length)?plain:null;
  }catch(error){
   if(kind==='drawing')reject(error instanceof SyntaxError?'syntax':
    error.message==='fill'?'material':error.message==='label'?'label':'geometry');
   return null;
  }
 }
 const spec=sizing(data);
 if(spec&&unsupported(spec,text)){
  const safe=clarification(text,spec);
  if(!safe){reject('unsupported_spec');return null;}
  text=safe;
 }
 if(hostClaim(text)&&! /\b(?:prevedi|translate|quote|citiraj)\b/i.test(data.question))return null;
 if(social(data.question)&&/(?:serverima|fizi[cč]k[auoe] lokacij|kao (?:virtualni|jezi[cč]ki|ai)|kako (?:vam |ti )?mogu (?:da )?pomo[cć]i)/i.test(text))return null;
 if(/\b(?:prevedi|translate|quote|citiraj|ponovi|repeat|latex|transcribe)\b/i.test(data.question)||text.includes('`'))return text;
 const clean=t=>t.normalize('NFC').toLowerCase().replace(/[*_~]/g,'').replace(/\s+/g,' ').trim();
 const draft=clean(text);
 if(/^(?:ja sam|zovem se|i am|i['’]m|as an?|kao) (?:an? |the |model |ai )*(?:chat\s*gpt|gpt[ -]?\d[\w.-]*|openai)\b/.test(draft))return null;
 const last=data.history.at(-1);
 if(last&&draft.length>75&&clean(last.content)===draft&&clean(data.question)!==clean(data.history.at(-2).content))return null;
 return readable(text);
}
export function estimate(model,messages,maxTokens=MAX_OUTPUT){
 const bytes=new TextEncoder().encode(JSON.stringify(messages)).length;
 // Conservative reservation, not a provider-measured token count.
 return Math.ceil(1.5*((bytes+512)*model.input+maxTokens*model.output)+5);
}
export function pilotStatus(row,previous,now){
 const day=Math.floor(now/86400000),minute=Math.floor(now/60000);
 const current=row?.day===day?row:null,attempts=current?.dailyCalls??0,used=current?.used??0;
 const resetAt=new Date((day+1)*86400000).toISOString();
 const pending=attempts>0&&previous?.attempt!==attempts;
 let reason='available',nextEligibleAt=null;
 if(used+PILOT_UNITS>PILOT_DAILY){reason='estimated_budget_limit';nextEligibleAt=resetAt;}
 else if(current?.minute===minute&&current.minuteCalls>=1){reason='minute_rate_limit';nextEligibleAt=new Date((minute+1)*60000).toISOString();}
 return {revision:'budget-only-v3',attemptsUsed:attempts,maxAttempts:null,estimatedUnitsReserved:used,estimatedDailyBudget:PILOT_DAILY,estimatedUnitsPerTest:PILOT_UNITS,resultSaved:!!previous,latestAttemptResultSaved:attempts>0&&!pending,canRun:reason==='available',reason,nextEligibleAt,resetAt};
}
export async function runPilotModels(env,onResult=()=>{}){
 const messages=[{role:'system',content:'Answer only with the requested number.'},{role:'user',content:'There are 6 blue cups and 5 yellow cups. Two blue cups are removed. How many cups remain in total? Respond only with the number.'}];
 return Promise.all(Object.values(MODELS).map(async model=>{
     const start=Date.now();
     try{
      const value=await env.AI.run(model.id,{messages,max_tokens:256,temperature:0.1,stream:false});
      let text=completed(value);
      // Use the same verified completion parser as regular chat.
      // Native text without terminal metadata may prove a correct fixed
      // smoke answer, but is not accepted as a general completed chat.
      const answer=typeof text==='string'&&text?text:typeof value?.response==='string'?value.response.trim():null;
      const result={model:model.name,answered:!!answer,correct:!!answer&&/^9[.!]?$/.test(answer.trim()),answer:answer?.slice(0,160)||null,completionVerified:!!text,seconds:Math.round((Date.now()-start)/100)/10};onResult(result);return result;
     }catch(error){const result={model:model.name,answered:false,correct:false,error:'provider_failed',seconds:Math.round((Date.now()-start)/100)/10};onResult(result);return result;}
    }));
}
export class Quota {
 constructor(ctx,env){this.ctx=ctx;this.env=env;}
 async alarm(){
  const sql=this.ctx.storage.sql;
  const row=sql.exec('SELECT * FROM pilot_job WHERE id=1').toArray()[0];
  if(!row||row.state==='done')return;
  // Claim before any provider request. Replayed alarms never re-infer.
  let results=JSON.parse(row.results);
  if(row.state==='queued'){
   sql.exec("UPDATE pilot_job SET state='running' WHERE id=1");
   try{
    await runPilotModels(this.env,result=>{
     results=[...results.filter(r=>r.model!==result.model),result];
     sql.exec('UPDATE pilot_job SET results=? WHERE id=1',JSON.stringify(results));
    });
   }catch{}
  }
  results=Object.values(MODELS).map(m=>results.find(r=>r.model===m.name)||{model:m.name,answered:false,correct:false,completionVerified:false,error:'inference_interrupted'});
  const result={service:'CLEA Synthesis Hybrid',test:'live_inference',expected:'9',results,publicChatEnabled:false,attempt:row.attempt};
  this.ctx.storage.transactionSync(()=>{
   const passed=results.every(r=>r.correct===true&&r.completionVerified===true);
   sql.exec('INSERT OR REPLACE INTO pilot_result VALUES (?,?,?,?)',row.day,row.attempt,JSON.stringify(result),passed?1:0);
   sql.exec("UPDATE pilot_job SET state='done',results=? WHERE id=1",JSON.stringify(results));
  });
 }
 async fetch(request){
  const path=new URL(request.url).pathname;
  const now=Date.now(),day=Math.floor(now/86400000),minute=Math.floor(now/60000);
  const sql=this.ctx.storage.sql;
  sql.exec('CREATE TABLE IF NOT EXISTS budget (id INTEGER PRIMARY KEY, day INTEGER, minute INTEGER, used INTEGER, dailyCalls INTEGER, minuteCalls INTEGER)');
  sql.exec('CREATE TABLE IF NOT EXISTS pilot_result (day INTEGER PRIMARY KEY, attempt INTEGER, payload TEXT, passed INTEGER)');
  sql.exec('CREATE TABLE IF NOT EXISTS pilot_job (id INTEGER PRIMARY KEY, day INTEGER, attempt INTEGER, state TEXT, results TEXT)');
  if(path==='/start'&&request.method==='POST'){
   return this.ctx.blockConcurrencyWhile(async()=>{
    const job=sql.exec('SELECT * FROM pilot_job WHERE id=1').toArray()[0];
    if(job&&job.state!=='done'){
     // Do not create a competing reservation. Recover an abandoned alarm
     // without repeating provider requests already marked as started.
     if(await this.ctx.storage.getAlarm()===null&&job.state==='queued')await this.ctx.storage.setAlarm(Date.now()+100);
     return reply({ok:false,reason:'test_pending'},429);
    }
    const reserved=await this.fetch(new Request('https://internal/reserve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({units:PILOT_UNITS,smoke:true})}));
    if(!reserved.ok)return reserved;
    const r=await reserved.json();
    sql.exec('INSERT OR REPLACE INTO pilot_job VALUES (1,?,?,?,?)',r.day,r.attempt,'queued','[]');
    await this.ctx.storage.setAlarm(Date.now()+100);
    return reply(r,202);
   });
  }
  if(path==='/status'&&request.method==='GET'){
   const row=sql.exec('SELECT * FROM budget WHERE id=1').toArray()[0];
   const previous=sql.exec('SELECT attempt,passed FROM pilot_result WHERE day=?',day).toArray()[0];
   const job=sql.exec('SELECT * FROM pilot_job WHERE id=1').toArray()[0];
   const status=pilotStatus(row,previous,now);
   if(job&&job.state!=='done')return reply({...status,canRun:false,reason:'test_'+job.state,jobState:job.state,resultsSoFar:JSON.parse(job.results)});
   return reply(status);
  }
  if(path==='/result'&&request.method==='GET'){
   const row=sql.exec('SELECT payload FROM pilot_result WHERE day=?',day).toArray()[0];
   return row?reply(JSON.parse(row.payload)):reply({error:'no_saved_result'},404);
  }
  if(path==='/save'&&request.method==='POST'){
   const {attempt,day:runDay,result}=await request.json();
   if(!Number.isSafeInteger(attempt)||attempt<1||!Number.isInteger(runDay)||!Array.isArray(result?.results)||result.results.length!==3)return reply({ok:false},400);
   const saved=this.ctx.storage.transactionSync(()=>{
    const budget=sql.exec('SELECT day,dailyCalls FROM budget WHERE id=1').toArray()[0];
    if(!budget||budget.day!==runDay||budget.dailyCalls!==attempt)return false;
    const passed=result.results.every(r=>r.correct===true&&r.completionVerified===true);
    sql.exec('INSERT OR REPLACE INTO pilot_result VALUES (?,?,?,?)',runDay,attempt,JSON.stringify(result),passed?1:0);
    sql.exec('DELETE FROM pilot_result WHERE day<?',day-7);
    return true;
   });
   return reply({ok:saved},saved?200:409);
  }
  if(path!=='/reserve'||request.method!=='POST')return reply({ok:false},405);
  const {units,smoke,network}=await request.json();
  if(network!==undefined&&(smoke===true||typeof network!=='string'||!/^[a-f0-9]{64}$/.test(network)))return reply({ok:false},400);
  if(network)sql.exec('CREATE TABLE IF NOT EXISTS network_budget (network TEXT PRIMARY KEY, day INTEGER, minute INTEGER, dailyCalls INTEGER, minuteCalls INTEGER)');
  if(!Number.isInteger(units)||units<1||units>1500)return reply({ok:false},400);
  let retryAt=(minute+1)*60000;
  const ok=this.ctx.storage.transactionSync(()=>{
   let row=sql.exec('SELECT * FROM budget WHERE id=1').toArray()[0];
   if(!row||row.day!==day)row={day,minute,used:0,dailyCalls:0,minuteCalls:0};
   if(row.minute!==minute){row.minute=minute;row.minuteCalls=0;}
   if(smoke===true){
    if(units!==PILOT_UNITS||row.used+units>PILOT_DAILY||row.minuteCalls>=1)return null;
   }else if(row.used+units>DAILY||row.dailyCalls>=60){
    retryAt=(day+1)*86400000;
    return null;
   }else if(row.minuteCalls>=4)return null;
   if(network){
    const n=sql.exec('SELECT * FROM network_budget WHERE network=?',network).toArray()[0];
    if(!networkAllowance(n,day,minute)){
     if(n?.day===day&&n.dailyCalls>=12)retryAt=(day+1)*86400000;
     return null;
    }
    const previous=n?.day===day?n:{day,minute,dailyCalls:0,minuteCalls:0};
    sql.exec('DELETE FROM network_budget WHERE day<?',day);
    sql.exec('INSERT OR REPLACE INTO network_budget VALUES (?,?,?,?,?)',network,day,minute,previous.dailyCalls+1,(previous.minute===minute?previous.minuteCalls:0)+1);
   }
   const attempt=row.dailyCalls+1;
   sql.exec('INSERT OR REPLACE INTO budget VALUES (1,?,?,?,?,?)',day,minute,row.used+units,attempt,row.minuteCalls+1);
   return {attempt,day};
  });
  const result=reply(ok?(smoke===true?{ok:true,...ok}:{ok:true}):{ok:false},ok?200:429);
  if(!ok)result.headers.set('Retry-After',String(Math.ceil((retryAt-now)/1000)));
  return result;
 }
}
async function handleRequest(request,env){
  const url=new URL(request.url);
  // Fixed pilot remains isolated; only the exact production workers.dev
  // host accepts bounded public requests from the CLEA website.
  const pilot=url.protocol==='https:'&&/^clea-synthesis-hybrid\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname)&&!url.port;
  if((url.origin!==ORIGIN&&!pilot)||!url.pathname.startsWith(PREFIX))return reply({error:'not_found'},404);
  const ready=env.CLEA_HYBRID_ENABLED==='1'&&!!env.AI&&!!env.QUOTA;
  if(url.pathname===PREFIX+'health'&&request.method==='GET')return reply({service:'CLEA Synthesis Hybrid',ready,consentRequired:true,studentFingerprint:fingerprint,...(pilot?{pilot:true,inferenceEnabled:ready&&url.hostname===DIRECT_HOST&&validToken(env.CLEA_HYBRID_OWNER_TOKEN),publicChatConfigured:url.hostname===DIRECT_HOST&&validToken(env.CLEA_HYBRID_OWNER_TOKEN),transport:'direct-public-v2'}:{})},ready?200:503);
  if(pilot&&[PREFIX+'test/result',PREFIX+'test/status'].includes(url.pathname)&&url.hostname==='clea-synthesis-hybrid.omerhotovic87h.workers.dev'&&request.method==='GET'){
   if(!ready)return reply({error:'not_ready'},503);
   try{
    return await env.QUOTA.get(env.QUOTA.idFromName('clea-pilot-smoke-v1')).fetch(url.pathname.endsWith('/status')?'https://internal/status':'https://internal/result',{method:'GET'});
   }catch{return reply({error:'pilot_status_or_result_unavailable'},503);}
  }
  if(pilot&&url.pathname===PREFIX+'test'&&url.hostname==='clea-synthesis-hybrid.omerhotovic87h.workers.dev'){
   if(request.method==='GET')return new Response('<!doctype html><html lang="bs"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CLEA AI test</title><body><h1>CLEA Synthesis Hybrid</h1><p>Nema fiksnog broja testova dnevno. Novi test je moguć kada prethodni završi, uz zaštitu procijenjenog budžeta i jedan start u minuti. Samo unaprijed određeno pitanje, bez privatnih podataka. Troši dio raspoložive Workers AI kvote. Koristi samo uz Free plan. Nakon pokretanja test se izvršava neovisno o ovoj stranici; rezultat provjeri na linku ispod.</p><p><a href="/api/clea-hybrid/test/status">Provjeri stanje i vrijeme sljedećeg pokušaja</a></p><p><a href="/api/clea-hybrid/test/result">Prikaži spremljeni rezultat bez potrošnje kvote</a></p><form method="post"><button type="submit">Pokreni AI test</button></form></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",'X-Content-Type-Options':'nosniff'}});
   if(request.method!=='POST'||request.headers.get('Origin')!==url.origin||request.headers.get('Sec-Fetch-Site')!=='same-origin')return reply({error:'test_requires_local_form'},403);
   if(!ready)return reply({error:'not_ready'},503);
   try{
    // Fixed prompt, budget-only limit and single active test.
    const quota=env.QUOTA.get(env.QUOTA.idFromName('clea-pilot-smoke-v1'));
    const reserved=await quota.fetch('https://internal/start',{method:'POST'});
    if(!reserved.ok){
     const saved=await quota.fetch('https://internal/result',{method:'GET'});
     const status=await quota.fetch('https://internal/status',{method:'GET'});
     if(saved.ok&&status.ok){const info=await status.json();if(!info.jobState)return saved;return reply({test:info.jobState,status:info},202);}
     if(saved.ok)return saved;
     const info=status.ok?await status.json():null;
     if(info?.jobState)return reply({test:info.jobState,status:info},202);
     return reply({error:info?.reason||'test_unavailable',...(info?{status:info}:{}),message:'Provjeri stanje budžeta i pokušaja.'},429);
    }
    const reservation=await reserved.json();
    if(!reservation.ok)return reply({error:'test_unavailable'},429);
    return reply({service:'CLEA Synthesis Hybrid',test:'queued',attempt:reservation.attempt,statusUrl:PREFIX+'test/status',resultUrl:PREFIX+'test/result',publicChatEnabled:false},202);
   }catch{return reply({error:'pilot_test_failed'},503);}
  }
  const direct=pilot&&url.hostname===DIRECT_HOST&&url.pathname===PREFIX+'chat';
  if(pilot&&!direct)return reply({error:'pilot_health_only'},403);
  if(url.pathname!==PREFIX+'chat'||request.method!=='POST')return reply({error:'not_found'},404);
  if(!ready)return reply({fallback:true},503);
  if(request.headers.get('Origin')!==ORIGIN||request.headers.get('Sec-Fetch-Site')!==(direct?'cross-site':'same-origin')||!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return reply({fallback:true},403);
  let network;
  if(direct){try{network=await networkBucket(request,env);}catch{return reply({fallback:true},503);}if(!network)return reply({fallback:true},503);}
  // Origin is not authentication. Network and global caps bound inference
  // even when a non-browser client spoofs browser headers.
  let data;
  try{
   const reader=request.body.getReader(),parts=[];let n=0;
   while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>24000){await reader.cancel();return reply({fallback:true},413);}parts.push(value);}
   const all=new Uint8Array(n);let at=0;for(const p of parts){all.set(p,at);at+=p.byteLength;}
   data=validate(JSON.parse(new TextDecoder().decode(all)));
  }catch{return reply({fallback:true},400);}
  if(!data)return reply({fallback:true},400);
  const mode=route(data.question,data.history);
  const kind=requestKind(data.question);
  const content=kind==='drawing'?drawingRequest(data.question):data.question;
  const greeting=kind==='chat'&&social(content);
  const system=greeting?'Ti si CLEA AI u BL CLEA 7. Ovo je neformalan pozdrav. Uzvrati prisno na bosanskom u jednoj kratkoj rečenici. Ne ponavljaj prethodni pozdrav. Preskoči predstavljanje, lokaciju i ponudu usluga.':instructions(kind);
  const history=data.history.map(row=>row.role==='assistant'&&hostClaim(row.content)?{role:'assistant',content:'[unverified]'}:row);
  const measured=kind==='chat'&&sizing(data);
  const advice=measured?' For equipment selection, use only measurements given by the user. Do not invent specifications, classes, standards, types or ratings. When deciding facts are missing, only restate the requested user-supplied detail and ask one short, direct question. Do not suggest a product yet. Use plain words in at most two sentences.':'';
  const messages=[{role:'system',content:system+advice},...history,{role:'user',content}];
  try{
   const quota=env.QUOTA.get(env.QUOTA.idFromName('clea-hybrid-global-v1'));
   // Only inspect user statements from this validated request. This head
   // has no external teacher, account lookup, persistent memory or tool access.
   // Keep the same network and global limits for local Worker inference.
   if(kind==='chat'&&data.history.length){
    const plain=data.question.replace(/^Odgovori na bosanskom(?: jeziku|, ijekavicom)?\.\n/,'');
    const answer=recall(plain,data.history);
    if(answer?.kind==='recall'&&answer.modelFingerprint===fingerprint){
     const permit=await quota.fetch('https://internal/reserve',{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({units:1,...(network?{network}:{})})});
     if(!permit.ok||!(await permit.json()).ok){
      const denied=reply({fallback:true},permit.status===429?429:503);
      const wait=Number(permit.headers.get('Retry-After'));
      if(Number.isInteger(wait)&&wait>0&&wait<=86400)denied.headers.set('Retry-After',String(wait));
      return denied;
     }
     return reply({reply:answer.text,model:'CLEA Synthesis',modelFingerprint:fingerprint,source:'CLEA Hybrid · Cloudflare'});
    }
   }
   // Same conversation and identity for each alternative. Never publish
   // partial text; every attempted inference gets its own reservation.
   // Avoid using the potentially slow Flash model as the universal fallback.
   // Two attempts maximum; preserve the same conversation across providers.
   let budgetDenied=false,attempted=false,retryAfter=Infinity;
   const backup=env.CLEA_FREE_ALTERNATIVES==='1'
     ?(mode==='fast'||(mode==='deep'&&!data.history.length&&data.question.length<=180)?'compact':'multilingual')
     :(mode==='deep'?'creative':'deep');
   const failures=[];
   for(const selected of [mode,backup]){
    const repair=kind==='drawing'?drawingRepairs[failures[0]]:
      failures[0]==='unsupported_spec'?'Remove unverified classifications and numeric product specifications. Ask only for missing conditions.':null;
    const attempt=repair?[...messages.slice(0,-1),{role:'user',content:content+'\nCorrection: '+repair}]:messages;
    const model=MODELS[selected]||EXTRA[selected];
    const maxTokens=greeting?384:MAX_OUTPUT;
    const reserved=await quota.fetch('https://internal/reserve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({units:estimate(model,attempt,maxTokens),...(network?{network}:{})})});
    if(!reserved.ok||!(await reserved.json()).ok){
     budgetDenied=true;
     const delay=Number(reserved.headers.get('Retry-After'));
     if(Number.isInteger(delay)&&delay>0&&delay<=86400)retryAfter=Math.min(retryAfter,delay);
     continue;
    }
    if(request.signal.aborted)return reply({fallback:true},503);
    attempted=true;
    try{
     const input={messages:attempt,max_tokens:maxTokens,temperature:greeting?0.55:0.3,stream:false};
     if(selected==='deep')input.reasoning_effort='low';
     const result=await env.AI.run(model.id,input);
     let reason='incomplete';
     const text=inspectReply(data,completed(result),code=>{reason=code;});
     if(text)return reply({reply:text,model:model.name,source:'CLEA Hybrid · Cloudflare'});
     failures.push(reason);
    }catch{failures.push('provider');}
   }
   // Only fixed categories, no model text, prompts, service errors or stack traces.
   const failure=kind==='drawing'||measured?{fallback:true,failures,limited:budgetDenied}:{fallback:true};
   const response=reply(failure,budgetDenied&&!attempted?429:503);
   if(response.status===429&&Number.isFinite(retryAfter))response.headers.set('Retry-After',String(retryAfter));
   return response;
  }catch{return reply({fallback:true},503);}
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  const direct=url.origin==='https://'+DIRECT_HOST&&url.pathname===PREFIX+'chat';
  if(url.origin==='https://'+DIRECT_HOST&&url.pathname===PREFIX+'health'&&request.method==='GET'&&request.headers.get('Origin')===ORIGIN){
   return cors(await handleRequest(request,env));
  }
  if(!direct)return handleRequest(request,env);
  if(request.headers.get('Origin')!==ORIGIN)return reply({fallback:true},403);
  if(request.method==='OPTIONS'){
   const asked=(request.headers.get('Access-Control-Request-Headers')||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
   if(request.headers.get('Access-Control-Request-Method')!=='POST'||!asked.includes('content-type')||asked.some(x=>x!=='content-type'))return cors(reply({fallback:true},403));
   return cors(new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'300','Cache-Control':'no-store'}}));
  }
  return cors(await handleRequest(request,env));
 }
};
