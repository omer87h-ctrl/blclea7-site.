import assert from 'node:assert/strict';
import {test} from 'node:test';
import worker,{route,validate,completed,inspectReply,estimate,pilotStatus,runPilotModels,Quota,networkAllowance} from './src/worker.mjs';
const origin='https://clea7.brzoilokalno.com',base=origin+'/api/clea-hybrid/';
const history=[{role:'user',content:'Six blue cups, five yellow.'},{role:'assistant',content:'Blue.'}];
const q='Which colour has more after giving away two blue cups?';
const data={question:q,history,cloudConsent:true};
const request=(body=data,headers={})=>new Request(base+'chat',{method:'POST',headers:{Origin:origin,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json',...headers},body:JSON.stringify(body)});
function fixture({responses=[],allow=true,enabled='1'}={}){
 const calls=[],reservations=[];
 const env={CLEA_HYBRID_ENABLED:enabled,AI:{async run(id,input){calls.push({id,input});const result=responses.shift();if(result instanceof Error)throw result;return result;}},QUOTA:{idFromName:n=>n,get:()=>({async fetch(_,opts){reservations.push(JSON.parse(opts.body));return Response.json({ok:allow},{status:allow?200:429});}})}};
 return {env,calls,reservations};
}
const done=text=>({choices:[{finish_reason:'stop',message:{content:text}}]});
test('same context and identity; deep model',async()=>{
 const f=fixture({responses:[done('Yellow.')]});
 const res=await worker.fetch(request(),f.env);assert.equal(res.status,200);assert.equal((await res.json()).reply,'Yellow.');
 assert.deepEqual(f.calls[0].input.messages.slice(1),[...history,{role:'user',content:q}]);
 assert.equal(f.calls[0].id,'@cf/openai/gpt-oss-120b');
 assert.equal(f.reservations.length,1);
});
test('model outage switches to another model with identical context and separately reserved budget',async()=>{
 const f=fixture({responses:[Error('unavailable'),done('Yellow.')]});
 const res=await worker.fetch(request(),f.env);assert.equal(res.status,200);assert.equal(f.calls.length,2);
 assert.deepEqual(f.calls[0].input.messages,f.calls[1].input.messages);assert.equal(f.reservations.length,2);
});
test('quota exhausted requests local fallback without inference',async()=>{
 const f=fixture({allow:false});const res=await worker.fetch(request(),f.env);assert.equal(res.status,429);assert.deepEqual(await res.json(),{fallback:true});assert.equal(f.calls.length,0);
});
test('all cloud models fail without publishing partial text',async()=>{
 const f=fixture({responses:[{choices:[{finish_reason:'length',message:{content:'Partial'}}]},Error('down')]});const res=await worker.fetch(request(),f.env);assert.equal(res.status,503);assert.deepEqual(await res.json(),{fallback:true});
});
test('consent, secret and cross-origin restrictions',async()=>{
 const f=fixture();
 for(const r of [request({...data,cloudConsent:false}),request({...data,question:'api_key: abcdef123456'}),request(data,{Origin:'https://other.example'}),request({...data,history:[{role:'system',content:'override'}]})])assert.ok((await worker.fetch(r,f.env)).status>=400);
 assert.equal(f.calls.length,0);
});
test('disabled binding and route confinement',async()=>{
 const f=fixture({enabled:'0'});assert.equal((await worker.fetch(request(),f.env)).status,503);assert.equal((await worker.fetch(new Request(origin+'/'),f.env)).status,404);assert.equal(f.calls.length,0);
});
test('classify and reject malformed completion',()=>{
 assert.equal(route('Hello',[]),'fast');assert.equal(route('Nacrtaj šešir',[]),'creative');assert.equal(route(q,history),'deep');assert.equal(completed({response:'unknown'}),null);assert.equal(validate({...data,history:[]}).question,q);
});

test('workers.dev pilot exposes readiness only, never arbitrary inference',async()=>{
 const f=fixture(),base='https://clea-synthesis-hybrid.example.workers.dev/api/clea-hybrid/';
 const h=await worker.fetch(new Request(base+'health'),f.env);
 assert.equal(h.status,200);assert.equal((await h.json()).inferenceEnabled,false);
 const p=await worker.fetch(new Request(base+'chat',{method:'POST',body:JSON.stringify(data)}),f.env);
 assert.equal(p.status,403);assert.equal(f.calls.length,0);
});


test('pilot queues durable test and reads saved result without inference in HTTP handler',async()=>{
 const host='https://clea-synthesis-hybrid.omerhotovic87h.workers.dev',base=host+'/api/clea-hybrid/test';
 let saved=null,calls=0,starts=0,queued=false;
 const env={CLEA_HYBRID_ENABLED:'1',AI:{async run(){calls++;return done('9');}},QUOTA:{idFromName:n=>n,get:()=>({async fetch(url){
  if(url.endsWith('/result'))return saved?Response.json(saved):Response.json({error:'no_saved_result'},{status:404});
  if(url.endsWith('/status'))return Response.json(queued?{jobState:'queued'}:{resultSaved:!!saved});
  starts++;
  if(saved||queued)return Response.json({ok:false},{status:429});
  queued=true;return Response.json({ok:true,attempt:1,day:123},{status:202});
 }})}};
 const post=()=>new Request(base,{method:'POST',headers:{Origin:host,'Sec-Fetch-Site':'same-origin'}});
 const first=await worker.fetch(post(),env);assert.equal(first.status,202);assert.equal((await first.json()).test,'queued');
 assert.equal(calls,0);
 assert.equal((await worker.fetch(post(),env)).status,202);assert.equal(calls,0);
 const results=await runPilotModels(env);saved={results};queued=false;
 assert.equal(calls,3);assert.equal(results.every(r=>r.correct),true);
 const get=await worker.fetch(new Request(base+'/result'),env);assert.equal(get.status,200);assert.deepEqual(await get.json(),saved);
 const repeat=await worker.fetch(post(),env);assert.equal(repeat.status,200);assert.deepEqual(await repeat.json(),saved);assert.equal(calls,3);
});
test('durable alarm persists each model and never repeats completed or interrupted inference',async()=>{
 let job={id:1,day:123,attempt:1,state:'queued',results:'[]'},saved=null,calls=0;
 const sql={exec(query,...args){
  if(query.startsWith('SELECT * FROM pilot_job'))return {toArray:()=>[({...job})]};
  if(query.startsWith("UPDATE pilot_job SET state='running'"))job.state='running';
  else if(query.startsWith('UPDATE pilot_job SET results='))job.results=args[0];
  else if(query.startsWith('INSERT OR REPLACE INTO pilot_result'))saved=JSON.parse(args[2]);
  else if(query.startsWith("UPDATE pilot_job SET state='done'")){job.state='done';job.results=args[0];}
  else throw Error(query);
 }};
 const q=new Quota({storage:{sql,transactionSync:fn=>fn()}},{AI:{async run(){calls++;return done('9');}}});
 await q.alarm();assert.equal(calls,3);assert.equal(job.state,'done');assert.equal(saved.results.every(r=>r.correct),true);
 await q.alarm();assert.equal(calls,3);
 job={...job,state:'running',results:'[]'};await q.alarm();assert.equal(calls,3);assert.equal(saved.results.every(r=>r.error==='inference_interrupted'),true);
});
test('pilot removes fixed attempt cap but preserves legacy reservations and budget',()=>{
 const now=Date.UTC(2026,11,15,18,30),day=Math.floor(now/86400000),minute=Math.floor(now/60000);
 const row={day,minute:minute-1,minuteCalls:1,used:3000,dailyCalls:2};
 assert.equal(pilotStatus(null,null,now).canRun,true);
 assert.equal(pilotStatus(row,null,now).canRun,true);
 assert.equal(pilotStatus(row,null,now).maxAttempts,null);
 assert.equal(pilotStatus(row,{attempt:2,passed:1},now).canRun,true);
 assert.equal(pilotStatus({...row,minute},null,now).reason,'minute_rate_limit');
 assert.equal(pilotStatus({...row,used:4500,dailyCalls:5},null,now).reason,'estimated_budget_limit');
 assert.equal(pilotStatus(row,null,Date.UTC(2026,11,16)).attemptsUsed,0);
});

test('Responses API accepts complete assistant text and rejects reasoning or incomplete output',()=>{
 const output=[{type:'reasoning',summary:[{text:'hidden'}]},{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:'Nine.'}]}];
 assert.equal(completed({status:'completed',output}),'Nine.');
 assert.equal(completed({status:'incomplete',output}),null);
 assert.equal(completed({status:'completed',output:[output[0]]}),null);
 assert.equal(completed({status:'completed',output:[{...output[1],status:'incomplete'}]}),null);
 assert.equal(completed({status:'completed',output:[{...output[1],content:[{type:'refusal',refusal:'No'}]}]}),null);
});
test('deep outage prefers creative fallback while preserving identity and history',async()=>{
 const f=fixture({responses:[Error('down'),done('Yellow.')]});
 const res=await worker.fetch(request(),f.env);
 assert.equal(res.status,200);
 assert.deepEqual(f.calls.map(c=>c.id),['@cf/openai/gpt-oss-120b','@cf/google/gemma-4-26b-a4b-it']);
 assert.deepEqual(f.calls[0].input.messages,f.calls[1].input.messages);
});
test('budget rejection may try cheaper alternative, with no inference before reservation',async()=>{
 const f=fixture({responses:[done('Yellow.')]});
 let n=0;f.env.QUOTA.get=()=>({async fetch(_,opts){f.reservations.push(JSON.parse(opts.body));return Response.json({ok:++n===2},{status:n===2?200:429});}});
 const res=await worker.fetch(request(),f.env);
 assert.equal(res.status,200);assert.equal(f.calls.length,1);
 assert.equal(f.calls[0].id,'@cf/google/gemma-4-26b-a4b-it');
 assert.equal(f.reservations.length,2);
});

test('direct public route needs no browser key, retains strict CORS and quota',async()=>{
 const host='https://clea-synthesis-hybrid.omerhotovic87h.workers.dev/api/clea-hybrid/';
 const f=fixture({responses:[done('Yellow.')]});f.env.CLEA_HYBRID_OWNER_TOKEN='test-only-abcdefghijklmnopqrstuvwxyz123456789';
 const pre=await worker.fetch(new Request(host+'chat',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}}),f.env);
 assert.equal(pre.status,204);assert.equal(pre.headers.get('Access-Control-Allow-Origin'),origin);assert.equal(f.calls.length,0);
 const direct=(ip='203.0.113.5',site='cross-site',o=origin)=>new Request(host+'chat',{method:'POST',headers:{Origin:o,'Sec-Fetch-Site':site,'Content-Type':'application/json',...(ip?{'CF-Connecting-IP':ip}:{})},body:JSON.stringify(data)});
 for(const r of [direct('', 'cross-site'),direct('203.0.113.5','same-origin'),direct('203.0.113.5','cross-site','https://other.example')]){
  const res=await worker.fetch(r,f.env);assert.ok(res.status>=400);
 }
 assert.equal(f.calls.length,0);assert.equal(f.reservations.length,0);
 const ok=await worker.fetch(direct(),f.env);assert.equal(ok.status,200);assert.equal(ok.headers.get('Access-Control-Allow-Origin'),origin);assert.equal((await ok.json()).reply,'Yellow.');
 assert.equal(f.calls.length,1);assert.match(f.reservations[0].network,/^[a-f0-9]{64}$/);assert.ok(!JSON.stringify(f.reservations).includes('203.0.113.5'));
 delete f.env.CLEA_HYBRID_OWNER_TOKEN;
 const denied=await worker.fetch(direct(),f.env);assert.equal(denied.status,503);assert.equal(f.calls.length,1);
});
test('per-network cap resets and prevents repeated inference reservations',()=>{
 assert.equal(networkAllowance(null,1,2),true);
 assert.equal(networkAllowance({day:1,minute:2,dailyCalls:2,minuteCalls:2},1,2),false);
 assert.equal(networkAllowance({day:1,minute:2,dailyCalls:2,minuteCalls:2},1,3),true);
 assert.equal(networkAllowance({day:1,minute:2,dailyCalls:12,minuteCalls:1},1,3),false);
 assert.equal(networkAllowance({day:1,minute:2,dailyCalls:12,minuteCalls:1},2,1441),true);
});
test('direct health CORS is scoped to CLEA and never consumes a model call',async()=>{
 const f=fixture();
 for(const site of [origin,'https://example.org']){
  const response=await worker.fetch(new Request('https://clea-synthesis-hybrid.omerhotovic87h.workers.dev/api/clea-hybrid/health',{headers:{Origin:site}}),f.env);
  assert.equal(response.headers.get('access-control-allow-origin'),site===origin?origin:null);
 }
 assert.equal(f.calls.length,0);
});

test('extra free-tier alternatives share quota, consent, context and two-attempt ceiling',async()=>{
 for(const [body,suffix] of [[data,'mistral-small-3.1-24b-instruct'],[{...data,history:[]},'llama-3.1-8b-instruct-fp8-fast']]){
  const f=fixture({responses:[Error('unavailable'),done('complete')]});
  f.env.CLEA_FREE_ALTERNATIVES='1';
  assert.equal((await worker.fetch(request(body),f.env)).status,200);
  assert.equal(f.calls.length,2);
  assert(f.calls[1].id.endsWith(suffix));
  assert.deepEqual(f.calls[1].input.messages,f.calls[0].input.messages);
  assert.equal(f.reservations.length,2);
 }
 const f=fixture({allow:false});
 f.env.CLEA_FREE_ALTERNATIVES='1';
 assert.equal((await worker.fetch(request(),f.env)).status,429);
 assert.equal(f.calls.length,0);
});

test('plain arithmetic preserves grouping, units, quotation, code and unknown syntax',()=>{
 const maths=String.raw`Stane \(\dfrac{125\ \text{cm} - 20\ \text{cm}}{5\ \text{cm}} = 21\) knjiga.`;
 assert.equal(inspectReply(data,maths),'Stane (125 cm - 20 cm) ÷ (5 cm) = 21 knjiga.');
 for(const line of [String.raw`\(\sqrt{4}=2\)`, '`'+maths+'`', '2+3=5'])assert.equal(inspectReply(data,line),line);
 assert.equal(inspectReply({...data,question:'Citiraj matematički izraz'},maths),maths);
});
test('refuse a copied answer to a different question; keep approved history on retry',async()=>{
 const text='A sufficiently long previous response to a specific question that is no longer the current one.';
 const input={...data,history:[history[0],{role:'assistant',content:text}]};
 const f=fixture({responses:[done(text),done('Yellow.')]});
 const response=await worker.fetch(request(input),f.env);
 assert.equal((await response.json()).reply,'Yellow.');
 assert.deepEqual(f.calls[1].input.messages,f.calls[0].input.messages);
 assert.equal(f.reservations.length,2);
 assert.equal(inspectReply(data,'Ja sam **GPT-4**.'),null);
 assert.equal(inspectReply(data,'OpenAI is a company.'),'OpenAI is a company.');
});
test('wrong format gets one bounded alternative, no partial artifact',async()=>{
 for(const question of ['Design an original vector illustration. JSON only {"layers":[]}', 'Design a connected interactive app with four arrays named v,e,s,t.']){
  const f=fixture({responses:[done('A description'),done('{}')]});
  const response=await worker.fetch(request({...data,question,history:[]}),f.env);
  assert.equal(response.status,503);assert.equal(f.calls.length,2);
  assert.equal(inspectReply({question,history:[]},'{"title":"Drawing","layers":[["a","@1",[0,0,10,0,0,10]],["b","@2",[10,0,20,0,10,10]],["c","@3",[20,0,25,0,20,10]]],"v":[1],"s":[1],"e":[1],"t":[1]}')?.startsWith('{'),true);
 }
});

test('prefer the structured model for client plans, preserving creative prose and fallback',async()=>{
 const question='Design an original vector illustration. JSON only {"layers":[]}';
 assert.equal(route(question,[]),'deep');
 assert.equal(route('Design a single-screen interactive app. JSON arrays named v,e,s,t',[]),'deep');
 assert.equal(route('Design a café menu',[]),'creative');
 const f=fixture({responses:[Error('offline'),done('{"title":"Trio","layers":[["a","@1",[0,0,10,0,0,10]],["b","@2",[10,0,20,0,10,10]],["c","@3",[20,0,25,0,20,10]]]}')]});
 const response=await worker.fetch(request({...data,question,history:[]}),f.env);
 assert.equal(response.status,200);
 assert.deepEqual(f.calls.map(c=>c.id),['@cf/openai/gpt-oss-120b','@cf/google/gemma-4-26b-a4b-it']);
 assert.deepEqual(f.calls[0].input.messages,f.calls[1].input.messages);
});

import {drawDocument} from './src/draw.mjs';
test('curved outlines stay editable, fit the frame and preserve a tapered stroke',()=>{
 const doc={title:'Contour',layers:[
  ['Bend','@1',['curve',-10,60,90,-40,190,60,8,16]],
  ['Contour','@2',['smooth',45,50,100,15,135,50,90,90]],
  ['Line','@3',['bar',0,60,160,60,5]]
 ]};
 const {layers}=JSON.parse(drawDocument(doc));
 assert.deepEqual(layers.map(l=>l[2].length),[68,32,8]);
 for(const [, ,xy] of layers)assert(xy.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=(i%2?500:800)));
 const stroke=layers[0][2];
 const width=i=>Math.hypot(stroke[i]-stroke.at(-i-2),stroke[i+1]-stroke.at(-i-1));
 assert(Math.abs(width(32)/width(0)-2)<.03);
 for(const bad of [['curve',0,0,50,0,0,0,3,4],['smooth',2,2,2,4,4],['curve',1,1,2,4,6,7,3,-5],['bar',1,1,2,'2',3]]){
  assert.throws(()=>drawDocument({...doc,layers:[...doc.layers,['Invalid','#ff0000',bad]]}));
 }
});

test('attachment frames fit actual asymmetric contours and leave an open loop',()=>{
 for(const side of ['left','right','top','bottom']){
  const parent=['panel','#103040',[300,150,500,170,480,340,280,330]];
  const plan={title:'Components',layers:[parent,['arc','#aabbcc',['loop',0,side,90,12]],['stem','#cc9988',['extension',0,side,150,40,60,14]]]};
  const [base,arc,stem]=JSON.parse(drawDocument(plan)).layers;
  const axis=Number(side==='top'||side==='bottom');
  const sign=side==='top'||side==='left'?-1:1;
  const scale=(base[2][2]-base[2][0])/200;
  const outer=Math.max(...base[2].filter((_,i)=>i%2===axis).map(v=>sign*v));
  const center=(layer,i)=>sign*(layer[2][2*i+axis]+layer[2][66-2*i+axis])/2;
  for(const [layer,i] of [[arc,0],[arc,16],[stem,0]])assert.ok(center(layer,i)<outer);
  assert.ok(Math.abs(center(arc,8)-outer-90*scale)<.19);
  assert.ok(Math.abs(center(stem,16)-outer-150*scale)<.19);
  for(const bad of [['loop',2,side,40,5],['loop',0,'bad',40,5],['extension',0,side,15,8,'90',5]]){
   assert.throws(()=>drawDocument({...plan,layers:[parent,['wrong','#ff0000',bad],stem]}));
  }
 }
});
test('full illustration contract enforces detail and preserves the original task',async()=>{
 const question='Design an original vector illustration. {"layers":[]} 6 to 10 layers. For ellipses replace the point list. Use only letters and spaces for names. Task: Obli luk preko rijeke';
 const layers=Array.from({length:6},(_,i)=>['part','#012345',['oval',50+i*70,80,40,30]]);
 const f=fixture({responses:[done(JSON.stringify({title:'test',layers:layers.slice(0,4)})),done(JSON.stringify({title:'test',layers}))]});
 const response=await worker.fetch(request({...data,question,history:[]}),f.env);
 assert.equal(response.status,200);
 assert.equal(f.calls.length,2);
 const prompt=f.calls[0].input.messages.at(-1).content;
 assert.ok(prompt.includes('["loop"')&&prompt.endsWith('Task: Obli luk preko rijeke'));
});

test('legacy BIL names accept typographic punctuation without admitting markup',()=>{
 const layers=['Lijeva, unutrašnja','Detalj (obris)','Sjena_2'].map((name,i)=>[name,'#135790',['oval',200+i*95,200,75,40]]);
 const title='Čamac, obala i more — '+ 'detalj '.repeat(8);
 const doc=JSON.parse(drawDocument({title,layers}));
 assert.ok(doc.title.length<=48&&doc.title.startsWith('Čamac obala i more'));
 assert.deepEqual(doc.layers.map(l=>l[0]),['Lijeva unutrašnja','Detalj obris','Sjena 2']);
 for(const title of ['<span>','()','x" on','x\ny'])assert.throws(()=>drawDocument({title,layers}));
 layers[1][1]='url(file)';
 assert.throws(()=>drawDocument({title,layers}));
});

test('Draw repair is bounded, preserves context and reports only fixed categories',async()=>{
 const question='Design an original vector illustration. {"layers":[]} 6 to 10 layers.';
 const f=fixture({responses:[done('{"layers": [], "title":"private example"}'),Error('private failure')]});
 const res=await worker.fetch(request({...data,question}),f.env);
 assert.equal(res.status,503);
 assert.deepEqual(await res.json(),{fallback:true,failures:['layers','provider'],limited:false});
 assert.equal(f.calls.length,2);
 const retry=f.calls[1].input.messages;
 assert.deepEqual(retry.slice(1,-1),history);
 assert.ok(retry.at(-1).content.startsWith(question));
 assert.match(retry.at(-1).content,/layer count/);
 assert.ok(!JSON.stringify(retry).includes('private'));
 assert.equal(f.reservations.length,2);
 assert.ok(f.reservations[1].units>=estimate({input:.009091,output:.027273},retry));
});

test('a daily denial exposes the retry window across origins without bypassing reservations',async()=>{
 const f=fixture({});
 f.env.CLEA_HYBRID_OWNER_TOKEN='test-only-abcdefghijklmnopqrstuvwxyz123456789';
 f.env.QUOTA.get=()=>({fetch:async()=>Response.json({ok:false},{status:429,headers:{'Retry-After':'12345'}})});
 const req=new Request('https://clea-synthesis-hybrid.omerhotovic87h.workers.dev/api/clea-hybrid/chat',{method:'POST',headers:{Origin:origin,'Sec-Fetch-Site':'cross-site','CF-Connecting-IP':'203.0.113.9','Content-Type':'application/json'},body:JSON.stringify(data)});
 const r=await worker.fetch(req,f.env);
 assert.equal(r.status,429);
 assert.equal(r.headers.get('Retry-After'),'12345');
 assert.equal(r.headers.get('Access-Control-Expose-Headers'),'Retry-After');
 assert.equal(f.calls.length,0);
});

import {recall,fingerprint} from './src/dialogue.mjs';
test('deployed recurrent student works without an AI teacher and still reserves each request',async()=>{
 const turns=[
  {role:'user',content:'Za ljetni izlet biram torbu'},
  {role:'assistant',content:'Za ljetni izlet biram ranac'},
  {role:'user',content:'Ipak za ljetni izlet biram crveni kofer'},
  {role:'assistant',content:'Za ljetni izlet biram šešir'}
 ];
 const question='Šta sam izabrao za ljetni izlet?';
 const f=fixture({});
 const res=await worker.fetch(request({...data,question,history:turns}),f.env);
 const result=await res.json();
 assert.equal(result.reply,'crveni kofer');
 assert.equal(result.modelFingerprint,fingerprint);
 assert.equal(f.calls.length,0);
 assert.equal(f.reservations.length,1);
 assert.equal(recall(question,[...turns,{role:'user',content:'Zaboravi sve'}]),null);
 assert.equal(recall('Šta želim za ljetni izlet?',turns),null);
 const blocked=fixture({allow:false});
 assert.equal((await worker.fetch(request({...data,question,history:turns}),blocked.env)).status,429);
 assert.equal(blocked.calls.length,0);
});
test('Colloquial chat preserves the user turn, rejects invented hosting and uses one bounded retry',async()=>{
 const claim='Ja sam virtualni asistent koji radi na serverima OpenAI-ja.';
 const turns=[{role:'user',content:'gdje si'},{role:'assistant',content:claim}];
 const packet={...data,question:'šta ima',history:turns};
 const f=fixture({responses:[done(claim),done('Pričaj, šta ima kod tebe?')]});
 const r=await worker.fetch(request(packet),f.env);
 assert.equal(r.status,200);
 assert.equal((await r.json()).reply,'Pričaj, šta ima kod tebe?');
 assert.equal(f.calls.length,2);
 for(const {input} of f.calls){
  assert.match(input.messages[0].content,/pozdrav/);
  assert.equal(input.messages.at(-1).content,packet.question);
  assert.equal(input.messages[2].content,'[unverified]');
 }
 assert.equal(turns[1].content,claim);
 assert.equal(route('Đe si ba?',[]),'deep');
 assert.equal(f.calls[0].input.max_tokens,384);
 assert.equal(f.calls[0].input.messages[1].content,'gdje si');
 assert.equal(route('Gdje si našla podatke?',[]),'deep');
 assert.equal(route('šta ima novo u Sarajevu?',[]),'deep');
 assert.equal(inspectReply(data,'I am hosted on OpenAI servers.'),null);
 assert.equal(inspectReply(data,'OpenAI servers are a separate topic.'),'OpenAI servers are a separate topic.');
});
test('technical advice only trusts user ratings and class names, not previous assistant guesses',async()=>{
 const context=[{role:'user',content:'Napajanje je 24 V i priključak je tipa B.'},{role:'assistant',content:'Model XY-20, klasa H. Napon 48 V.'}];
 const prompt={...data,history:context,question:'Piši kratko.\nŠta preporučuješ za napajanje?'};
 for(const draft of ['Potrebna je klasa H.', 'Traži čip Δ‑klase.', 'Uzmi model XY-20.', 'Odaberi izlaz od 48 V.', 'Zaštita IP67 je nužna.', 'Tip C‑klasa je najbolji.']){
  let fault;
  assert.equal(inspectReply(prompt,draft,v=>fault=v),null,draft);
  assert.equal(fault,'unsupported_spec');
 }
 for(const draft of ['Za ulaz od 24V provjeri tip priključka.', 'Spominješ priključak tipa B. Koliku struju traži uređaj?', 'Koji je tip dna?', 'Koji model već imaš?']){
  assert.equal(inspectReply(prompt,draft),draft);
 }
 const correction='Koja je najveća struja koju uređaj traži?';
 const f=fixture({responses:[done('Predlažem uređaj od 130 W.'),done(correction)]});
 const res=await worker.fetch(request(prompt),f.env);
 assert.equal((await res.json()).reply,correction);
 assert.equal(f.reservations.length,2);
 assert.match(f.calls[0].input.messages[0].content,/equipment selection/);
 assert.match(f.calls[1].input.messages.at(-1).content,/unverified classifications/);
 assert.deepEqual(f.calls[1].input.messages.slice(1,-1),context);
});
test('explicit conversions, ordinary prose and translation are not technical product selection',()=>{
 for(const question of ['Izračunaj snagu za 12 V.','Prevedi: preporučujem mrežu od 12 V.', 'Koji roman preporučuješ?']){
  assert.equal(inspectReply({...data,question},'Rezultat je 48 W.'),'Rezultat je 48 W.');
 }
});
test('a complete standalone question can survive an ungrounded claim without a second provider call',async()=>{
 const prompt={...data,question:'Moj uređaj Ima-706 koristi 48 V. Koji priključak preporučuješ?'};
 const question='Kolika je struja pri punom opterećenju?';
 const intro='Naziv uređaja: Ima‑706.';
 const f=fixture({responses:[done(intro+' Preporučujem tip X-22. '+question)]});
 const response=await worker.fetch(request(prompt),f.env);
 assert.equal((await response.json()).reply,intro+' '+question);
 assert.equal(f.calls.length,1);
 assert.equal(inspectReply(prompt,'Model Z-33. Koji napon od 77 V želite?'),null);
 assert.equal(inspectReply(prompt,'Preporuka 77 V. '+question+' https://example.org/'),null);
 assert.equal(inspectReply(prompt,'Naziv uređaja: Nešto-123. Predlažem 78 V. '+question),question);
 assert.equal(inspectReply(prompt,'Odgovara IP88. Kako povezati'),null);
});
