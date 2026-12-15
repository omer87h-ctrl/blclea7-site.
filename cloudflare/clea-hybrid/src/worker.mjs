// CLEA Synthesis: no per-model API keys. This Worker has only the AI binding
// and an isolated quota object, never HP credentials, owner files or tools.
const ORIGIN='https://clea7.brzoilokalno.com';
const PREFIX='/api/clea-hybrid/';
const MODELS={
  deep:{id:'@cf/openai/gpt-oss-120b',name:'GPT-OSS 120B',input:0.031818,output:0.068182},
  fast:{id:'@cf/zai-org/glm-4.7-flash',name:'GLM 4.7 Flash',input:0.0055,output:0.0364},
  creative:{id:'@cf/google/gemma-4-26b-a4b-it',name:'Gemma 4 26B',input:0.009091,output:0.027273}
};
const MAX_OUTPUT=1024, DAILY=7500;
function reply(value,status=200){
 return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}
export function route(question,history){
 if(/(?:nacrtaj|draw|dizajn|design|kreativ|creative|priču|story|ideje|ideas)/i.test(question))return 'creative';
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
export function estimate(model,messages){
 const bytes=new TextEncoder().encode(JSON.stringify(messages)).length;
 // Conservative reservation, not a provider-measured token count.
 return Math.ceil(1.5*((bytes+512)*model.input+MAX_OUTPUT*model.output)+5);
}
export class Quota {
 constructor(ctx,env){this.ctx=ctx;this.env=env;}
 async fetch(request){
  if(request.method!=='POST')return reply({ok:false},405);
  const {units}=await request.json();
  if(!Number.isInteger(units)||units<1||units>1500)return reply({ok:false},400);
  const now=Date.now(),day=Math.floor(now/86400000),minute=Math.floor(now/60000);
  const sql=this.ctx.storage.sql;
  sql.exec('CREATE TABLE IF NOT EXISTS budget (id INTEGER PRIMARY KEY, day INTEGER, minute INTEGER, used INTEGER, dailyCalls INTEGER, minuteCalls INTEGER)');
  const ok=this.ctx.storage.transactionSync(()=>{
   let row=sql.exec('SELECT * FROM budget WHERE id=1').toArray()[0];
   if(!row||row.day!==day)row={day,minute,used:0,dailyCalls:0,minuteCalls:0};
   if(row.minute!==minute){row.minute=minute;row.minuteCalls=0;}
   if(row.used+units>DAILY||row.dailyCalls>=60||row.minuteCalls>=4)return false;
   sql.exec('INSERT OR REPLACE INTO budget VALUES (1,?,?,?,?,?)',day,minute,row.used+units,row.dailyCalls+1,row.minuteCalls+1);
   return true;
  });
  return reply({ok},ok?200:429);
 }
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  // The isolated workers.dev pilot permits readiness checks only.
  // Keep arbitrary inference disabled there until the intended origin and
  // anti-abuse controls have been verified. No existing domain DNS changes.
  const pilot=url.protocol==='https:'&&/^clea-synthesis-hybrid\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname)&&!url.port;
  if((url.origin!==ORIGIN&&!pilot)||!url.pathname.startsWith(PREFIX))return reply({error:'not_found'},404);
  const ready=env.CLEA_HYBRID_ENABLED==='1'&&!!env.AI&&!!env.QUOTA;
  if(url.pathname===PREFIX+'health'&&request.method==='GET')return reply({service:'CLEA Synthesis Hybrid',ready,consentRequired:true,...(pilot?{pilot:true,inferenceEnabled:false}:{})},ready?200:503);
  if(pilot)return reply({error:'pilot_health_only'},403);
  if(url.pathname!==PREFIX+'chat'||request.method!=='POST')return reply({error:'not_found'},404);
  if(!ready)return reply({fallback:true},503);
  if(request.headers.get('Origin')!==ORIGIN||request.headers.get('Sec-Fetch-Site')!=='same-origin'||!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return reply({fallback:true},403);
  // Origin checks are not authentication. The persistent global budget
  // protects the pilot from unrestricted AI use even on forged requests.
  let data;
  try{
   const reader=request.body.getReader(),parts=[];let n=0;
   while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>24000){await reader.cancel();return reply({fallback:true},413);}parts.push(value);}
   const all=new Uint8Array(n);let at=0;for(const p of parts){all.set(p,at);at+=p.byteLength;}
   data=validate(JSON.parse(new TextDecoder().decode(all)));
  }catch{return reply({fallback:true},400);}
  if(!data)return reply({fallback:true},400);
  const mode=route(data.question,data.history);
  const messages=[{role:'system',content:'You are BL CLEA AI. Respond in the user language, accurately and directly. You are a text reasoning component, not an execution engine. Never claim to have run Studio, Draw, tools, web search or tests, accessed private data or created a file. If live data is needed say so. Distinguish uncertainty. Do not invent sources.'},...data.history,{role:'user',content:data.question}];
  try{
   const quota=env.QUOTA.get(env.QUOTA.idFromName('clea-hybrid-global-v1'));
   // Same conversation and identity for each alternative. Never publish
   // partial text; every attempted inference gets its own reservation.
   for(const selected of [mode,mode==='fast'?'creative':'fast']){
    const model=MODELS[selected];
    const reserved=await quota.fetch('https://internal/reserve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({units:estimate(model,messages)})});
    if(!reserved.ok||!(await reserved.json()).ok)return reply({fallback:true},429);
    if(request.signal.aborted)return reply({fallback:true},503);
    try{
     const input={messages,max_tokens:MAX_OUTPUT,temperature:0.3,stream:false};
     if(selected==='deep')input.reasoning_effort='low';
     const result=await env.AI.run(model.id,input);
     const text=completed(result);
     if(text)return reply({reply:text,model:model.name,source:'CLEA Hybrid · Cloudflare'});
    }catch{}
   }
   return reply({fallback:true},503);
  }catch{return reply({fallback:true},503);}
 }
};
