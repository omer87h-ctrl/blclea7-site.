'use strict';
// Interpret the request before dispatch. Never add previous turns to a tool payload.
(function(s){
const norm=t=>t.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
function clean(t){
 return t.trim().replace(/[?!.]+$/,'').replace(/\s+/g,' ').trim();
}
function strip(t,re){
 const m=norm(t).match(re);
 return m?t.split(' ').slice(m[0].trim().split(' ').length).join(' '):t;
}
function request(text){
 const t=clean(text);
 return strip(t,/^(?:(?:clea|aman|pa|onda|hajde|ajd[e]?|daj|molim te|molim|please|da li|jel|je l|mozes(?: li)?|mozesl[i]?|znas(?: li)?|bi li|hoces li|ti|mi|da|can you|could you|would you)[,:]? )+/);
}
function near(a,b){
 if(a===b)return true;
 if(Math.abs(a.length-b.length)>1)return false;
 let i=0;
 while(a[i]===b[i])i++;
 return a.length===b.length?a.slice(i+1)===b.slice(i+1):
 a.length>b.length?a.slice(i+1)===b.slice(i):b.slice(i+1)===a.slice(i);
}
function social(text){
 const q=text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[,.?!…]+/g,' ').replace(/\s+/g,' ').trim();
 return /^(?:(?:hej|ej|e|alo|pozdrav|cao|zdravo|clea|bolan|ba) )*(?:(?:gdje|dje|de|gdi) ?si(?: ti)?|sta (?:ima|se radi|ima novo|ima novog)|kako (?:si|ide)|jesi (?:li )?tu|jesil tu|hej|alo|cao|zdravo|pozdrav)(?: (?:ba|bolan|jarane|clea|kod tebe|danas))*$/.test(q);
}
// Constrain this tiny language head to short standalone conversational acts.
// Never handle a substantive request, a command or a quoted greeting here.
function smallAct(text,rows=[]){
 if(typeof text!=='string'||text.length>80)return;
 const q=norm(text).replace(/[,.?!…]+/g,' ').trim().replace(/\s+/g,' ');
 if(!q)return;
 if(/^(?:hvala(?: ti| puno| lijepo| mnogo)*|fala(?: ti)?|zahvaljujem)$/.test(q))return 'thanks';
 if(/^(?:dovidenja|do videnja|vidimo se|cujemo se|pozdrav do sutra|idem sad)$/.test(q))return 'bye';
 if(rows.length&&/\b(?:kako si|kako ti|sta ima|a ti|kod tebe|kako je|kako ide)\b/.test(norm(rows.at(-1).content))){
  if(/^(?:bas |jako |ma )?(?:dobro sam|odlicno|super sam|super|dobro ide|odlicno sam)(?: hvala)?$/.test(q))return 'good';
  if(/^(?:bas |jako |ma )?(?:lose sam|nisam dobro|tesko mi je|nije mi dan|ne ide mi|nikako|onako)$/.test(q))return 'rough';
 }
 if(/^(?:ej|hej|alo+|e|zdravo|cao|pozdrav|djes|de si|dje si|gdje si|clea)(?: (?:ba|bolan|jarane|clea|hej|alo+|ej|sta|sta ba))*$/.test(q))
  return /^(?:dje|de|gdje|djes|alo)/.test(q)?'here':'hello';
 if(!social(text))return;
 if(/\bsta\b/.test(q))return 'news';
 if(/\bkako\b/.test(q))return 'how';
 if(/\b(?:gdje|dje|gdi|de|jesi|jesil|tu|si)\b/.test(q))return 'here';
 return 'hello';
}
let head;
function smallTalk(text,rows=[]){
 const model=s.CLEASocialWeights,act=smallAct(text,rows);
 if(!act||model?.schema!=='clea.social-language/1'||typeof atob!=='function')return;
 const pref=rows.findLast?.(r=>r.role==='user'&&/^(?:na |in )?(?:engleskom|english|bosanskom|bosnian)[.!? ]*$/i.test(r.content));
 if(pref&&/engles|english/i.test(pref.content))return;
 try{
  const {hidden:h,acts,vocab,mask}=model,k=acts.length,n=vocab.length,index=acts.indexOf(act);
  if(index<0)return;
  if(head?.model!==model){
   const weights=model.weights.map(([scale,bytes])=>{
    const raw=atob(bytes),f=new Float32Array(raw.length);
    for(let i=0;i<f.length;i++)f[i]=((raw.charCodeAt(i)<<24)>>24)*scale;
    return f;
   });
   if(weights.some((a,i)=>a.length!==[(k+2*n)*h,h,h*n,n][i]))return;
   head={model,weights};
  }
  const [x,bias,w,out]=head.weights;
  const recent=new Set(rows.slice(-8).filter(m=>m.role==='assistant').flatMap(m=>m.content.split(/(?<=[.!?])\s+/)));
  let best,top=-Infinity;
  for(let sample=0;sample<8;sample++){
   let a=1,b=1,count=0,score=0;
   const pieces=[];
   for(let i=0;i<32;i++){
    const valid=mask[(index*n+a)*n+b];
    if(!valid?.length)break;
    const logits=valid.map(id=>{
     let z=out[id];
     for(let j=0;j<h;j++){
      const hidden=Math.tanh(bias[j]+x[index*h+j]+x[(k+a)*h+j]+x[(k+n+b)*h+j]);
      z+=hidden*w[j*n+id];
     }
     return z;
    });
    const mass=logits.map(z=>Math.exp(z-Math.max(...logits)));
    const total=mass.reduce((p,c)=>p+c,0);
    let pick=Math.random()*total;
    const choice=mass.findIndex(v=>(pick-=v)<=0),id=valid[choice];
    if(id===0){
     if(count!==2)break;
     const reply=pieces.join(' ').replace(/ ([,.!?])/g,'$1');
     const parts=reply.split(/(?<=[.!?])\s+/);
     if(parts.length!==2||parts[0]===parts[1])break;
     score=score/pieces.length-(rows.at(-1)?.content===reply?10:0)-parts.filter(t=>recent.has(t)).length*2;
     if(score>top){best=reply;top=score;}
     break;
    }
    if(id==null||id===1)break;
    score+=Math.log(mass[choice]/total);
    const token=vocab[id];pieces.push(token);
    if(/^[.!?]$/.test(token)){a=0;b=++count===1?1:0;}
    else{a=b;b=id;}
   }
  }
  if(best)return {text:best,kind:'social-language',modelFingerprint:model.sha256};
 }catch{return;}
}
// Only animate already validated, unstreamed text. Never replay live deltas.
async function reveal(body,text,log,signal){
 if(!body.isConnected||signal?.aborted)return;
 const words=text.match(/\S+\s*|\s+/gu)||[];
 const reduced=s.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(reduced||document.hidden||words.length<2){body.textContent=text;return;}
 const busy=body.getAttribute('aria-busy');
 body.setAttribute('aria-busy','true');
 body.textContent='Razmišljam…';
 const start=performance.now(), duration=Math.min(1800,words.length*74);
 let visible=0;
 try{
  while(visible<words.length&&body.isConnected&&!signal?.aborted){
   await new Promise(resolve=>setTimeout(resolve,38));
   if(!body.isConnected||signal?.aborted)return;
   const elapsed=performance.now()-start-125;
   const next=document.hidden?words.length:Math.min(words.length,Math.ceil(words.length*elapsed/duration));
   if(next<=visible)continue;
   const follow=log.scrollHeight-log.scrollTop-log.clientHeight<68;
   if(!visible)body.replaceChildren();
   body.append(words.slice(visible,next).join(''));visible=next;
   if(follow)log.scrollTop=log.scrollHeight;
  }
 }finally{
  if(busy===null)body.removeAttribute('aria-busy');else body.setAttribute('aria-busy',busy);
 }
}
function hostQuestion(text){
 const q=clean(norm(text));
 return /^(?:(?:na |u )?(?:cijim|koji[m]?) (?:serverima|serveru|posluziteljima|oblaku)(?: ti)? (?:radis|se izvrsavas|si|koristis)|gdje (?:se izvrsavas|si hostovan[ao]?|su (?:ti |tvoji )?serveri)|(?:da li |jel )?radis (?:li )?na (?:serverima |infrastrukturi )?openai(?:[ -]?(?:ja|a|jevim))?(?: serverima)?|(?:where are you hosted|whose servers do you run on))$/.test(q);
}
function capability(text){
 if(text.length>200)return '';
 const q=norm(request(text)).replace(/^(?:da li |jel )?(?:imas li |imas )?pristup /,'imas pristup ');
 if(/^(?:(?:koristit[i]?|raditi (?:u|sa)|upotrijebiti|use) (?:clea )?draw[u]?|crtati?|nacrtati?|draw|(?:generisati?|generirati?|napraviti?|praviti|izraditi|kreirati|crtas|generate|create) (?:slik[eu]|crteze|images?|pictures?))$/.test(q))return 'draw';
 if(/^(?:(?:koristiti?|pretrazivati?|pretrazujes|koristis|imas pristup|pristupiti?) (?:internet[u]?|web[u]?)|(?:imas|imas li) internet)$/.test(q))return 'web';
 if(/^(?:napraviti?|kreirati?|praviti|izraditi|programirati|prav[i]s|napravis|create|build) (?:aplikacij[eu]|apps?)$/.test(q))return 'app';
 return '';
}
function visual(text){
 if(capability(text)||create(text))return '';
 let t=request(text);
 const q=norm(t);
 if(/^(?:kako|zasto|objasni|prevedi|opisi|napisi|nemoj|ne|why|how|translate|describe|explain|what|don't)\b/.test(q))return '';
 const verb=q.split(' ')[0];
 const draw=['nacrtaj','nacrtati','skiciraj','skicirati','iscrtaj','iscrtati','nacrtas'].some(w=>near(verb,w))||/^(?:draw|sketch|crtaj)$/.test(verb);
 const generate=['generisi','generisati','generiraj','generirati'].some(w=>near(verb,w));
 const make=generate||/^(?:napravi|napraviti?|napravis|kreiraj|kreirati?|izradi|izraditi|stvori|zelim|hocu|generate|create|make)$/.test(verb);
 if(draw||make)t=t.split(' ').slice(1).join(' ');
 t=strip(t,/^(?:(?:mi|me|jednu|an?|the|u drawu|u draw|pomocu drawa) )+/);
 const image=/^(?:slik[aeuo]|slikicu|ilustracij[aeu]|crtez|fotk[au]|image|picture|illustration) /.test(norm(t));
 if(!draw&&!image){
  if(!make||/^(?:pjesm|pricu|tekst|opis|kod|program|es[e]?j|naslov|recept|plan |spisak|listu|poruku|poem|story|code)/.test(norm(t)))return '';
  return 'napravi '+t;
 }
 if(image)t=strip(t,/^\S+ (?:(?:of|od|a|an|the) )*/);
 t=strip(t,/^(?:u drawu|u draw) /);
 if(!t||/^(?:li|ili|i|ako|kako|sta|sto|koji|koja|pa|ne|da|a da|kad)\b/.test(norm(t)))return '';
 return (image?'napravi sliku ':'nacrtaj ')+t;
}
function preview(body,screens){
 try{
 const art=screens[0]?.children?.find(n=>n.id==='bilui_artwork'&&n.type==='space');
 if(!art?.children?.every(n=>n.type==='drawing'&&n.closed))return false;
 const bytes=s.CLEA7Visual.renderLayers(art.children);
 if(!bytes)return false;
 const img=document.createElement('img');
 img.alt=art.label||'Draw';img.width=800;img.height=500;img.style.maxWidth='100%';img.style.height='auto';
 img.src=s.CLEA7Visual.bytesToUrl(bytes);
 const link=document.createElement('a');link.download='CLEA-Draw.png';link.href=img.src;link.textContent='Preuzmi PNG nacrt';
 body.prepend(img,document.createElement('br'),link);
 return true;
 }catch{return false;}
}
function facts(skill,h,en){
 const choose=(bs,english)=>en?english:bs;
 const studio=s.CLEA7AppAuthoring?.operate;
 if(skill==='web'){
  if(h?.webSearch)return choose('Mogu provjeriti javne izvore. Šta želiš da potražim?','I can check public sources. What should I look up?');
  if(s.CLEAResearch?.offer)return choose('Za pretragu Wikipedije, GitHuba, Crossrefa ili registra npm napiši „Potraži“ i pojam. Prije slanja možeš ga izmijeniti.','Type “Search” and a topic to review a Wikipedia, GitHub, Crossref or npm query.');
  return choose('Trenutno nemam potvrđenu vezu za pretragu.','Search is currently unconfirmed.');
 }
 if(skill==='draw'&&s.CLEA7Visual?.renderLayers){
  const intro=h?.executionEngine&&h?.visualResearch?
   choose('Draw je povezan. Opiši šta da nacrtam, u kojoj boji i iz kojeg ugla.','Draw is connected. Describe the subject, colour and viewpoint.'):
   choose('Draw može napraviti vektorski nacrt. Za nove oblike treba dostupan model za planiranje.','Draw can build a vector draft with an available planning model.');
  return intro+choose(' Slojeve možeš doraditi u Studiju.',' Edit its layers in Studio.');
 }
 if(skill==='app'&&(h?.executionEngine||studio&&s.CLEA7SynthesisStudent?.propose))
  return choose('Mogu pripremiti BIL projekat za Studio. Šta korisnik unosi i šta se treba dogoditi kad pritisne dugme?','I can prepare a BIL project for Studio. What should the controls do?');
 return choose('Ovdje ne mogu potvrditi dostupnost tog alata.','I cannot verify this tool here.');
}
function failure(allowed,until){
 if(!allowed)return 'HP nije dostupan. Ako želiš koristiti Cloudflare AI, u postavkama veze odobri slanje opisa 2D crteža i pokušaj ponovo.';
 if(until>Date.now())return globalThis.CLEA7PublicBrain?.cloudWindow?.message()||'Dostignuta je granica zahtjeva za crtanje.';
 return 'Draw nije dobio nacrt koji prolazi provjeru, a HP nije dostupan. Opis je sačuvan.';
}
// Use compact geometry to fit curved details and straight strokes in one model response.
// Expand to ordinary editable Draw polygons before the existing bounds and visibility tests.
function polygon(xy){
 if(!Array.isArray(xy)||typeof xy[0]!=='string')return xy;
 const [type,...p]=xy;
 if(p.some(v=>!Number.isFinite(v)))return xy;
 if(type==='oval'&&p.length===4){
  const [x,y,a,b]=p;
  if(a<=0||b<=0||a>400||b>250)return xy;
  return Array.from({length:32},(_,i)=>[x+a*Math.cos(i*Math.PI/16),y+b*Math.sin(i*Math.PI/16)].map(Math.round)).flat();
 }
 if(type==='bar'&&p.length===5){
  const [x,y,u,v,width]=p,r=Math.hypot(u-x,v-y);
  if(r<1||width<1||width>500)return xy;
  const dx=(v-y)*width/(2*r),dy=(x-u)*width/(2*r);
  return [x+dx,y+dy,u+dx,v+dy,u-dx,v-dy,x-dx,y-dy].map(Math.round);
 }
 return xy;
}
function create(text){
 const t=norm(request(text));
 return /^(?:napraviti?|kreirati?|izraditi?|izgraditi?|programirati?|napravis|kreiras|izradis|napravi|kreiraj|dizajnirati|sastaviti?|generisati?|build|make|create)\b/.test(t)&&
 /\b(?:aplikacij\w*|app|application|igric\w*|igru|program|kalkulator\w*|brojac|timer|game|calculator|counter|stoperic\w*|planer|kalendar|dnevnik)\b/.test(t);
}
// The encoder supplies a score only. It has no authority to send a message,
// write to storage, run a tool or turn a retrieved claim into a fact.
let encoder;
function loadEncoder(){
 const model=s.CLEARelevanceWeights;
 if(!model||model.schema!=='clea.relevance/1'||typeof atob!=='function')return;
 const {hidden:h,topics:k}=model,idx=new Map(model.features.map((g,i)=>[g,i]));
 const [a,b,c,d]=model.weights.map(([scale,bytes])=>{
  const raw=atob(bytes),floats=new Float32Array(raw.length);
  for(let i=0;i<raw.length;i++)floats[i]=(raw.charCodeAt(i)-128)*scale;
  return floats;
 });
 if(a.length!==idx.size*h||b.length!==h||c.length!==h*k||d.length!==k)return;
 return word=>{
  if(!/^[a-z]{4,26}$/.test(word))return;
  const str='^'+word+'$',ids=new Set();
  let total=0;
  for(let i=0;i<str.length;i++)for(let n=3;n<=4&&i+n<=str.length;n++){
   const id=idx.get(str.slice(i,i+n));
   if(id!==undefined)ids.add(id);
   total++;
  }
  if(ids.size<4||ids.size<.48*total)return;
  const z=d.slice();
  for(let j=0;j<h;j++){
   let sum=0;
   for(const id of ids)sum+=a[id*h+j];
   const hidden=Math.tanh(b[j]+sum/Math.sqrt(ids.size));
   for(let i=0;i<k;i++)z[i]+=hidden*c[j*k+i];
  }
  let best=-1,score=0,second=0;
  for(let i=0;i<k;i++){
   if(z[i]>score){second=score;score=z[i];best=i;}
   else second=Math.max(second,z[i]);
  }
  if(score>.45&&score-second>.22)return [best,Math.min(1,score)];
 };
}
function sameTopic(question,docs){
 if(!s.CLEARelevanceWeights||!docs.length)return;
 try{
  encoder??=loadEncoder();
  if(!encoder)return;
  // Scratch state lasts one query. Discard ambiguous topics instead of
  // silently choosing an unrelated older conversation.
  const cache=new Map();
  function encode(words){
   const v=new Map();
   for(const word of words){
    if(!cache.has(word)){
     if(cache.size>=300)break;
     cache.set(word,encoder(word));
    }
    const out=cache.get(word);
    if(out)v.set(out[0],Math.max(v.get(out[0])||0,out[1]));
   }
   return v;
  }
  const focus=encode(question);
  if(!focus.size)return;
  let high=0,next=0,best;
  for(const doc of docs.slice(-18).reverse()){
   const terms=encode(doc.user);
   let value=0;
   for(const [key,conf] of focus)value+=conf*(terms.get(key)||0);
   if(value>high){next=high;high=value;best=doc.pair;}
   else next=Math.max(next,value);
  }
  if(high>.34&&high-next>.14)return best;
 }catch{return;}
}
// Rank full turns within the existing three-pair privacy limit. Preserve replies
// as assistant content. Never elevate generated text to instructions.
function relevant(question,topics,sensitive,selection={}){
 const terms=t=>new Set((norm(t).match(/[a-z0-9]{3,}/g)||[]).filter(w=>!(/^(?:sta|kako|zasto|koji|koja|koje|koliko|onda|ono|ona|sada|jos|molim|moze|mozes|reci|objasni|sam|smo|nas|vam|nam|ima|kod|njih|prije|bilo|ime|what|which|where|about|the|you|can|and|for|from)$/.test(w))));
 const q=terms(question);
 if(!q.size)return;
 const docs=topics.slice(0,-1).map(pair=>{
  const [u,a]=pair;
  if(sensitive.test(u.content+' '+a.content))return null;
  return {pair,user:terms(u.content),answer:terms(a.content)};
 }).filter(Boolean);
 // One typo or adjacent transposition is enough to lose a long topic word.
 // Only rank an approximate match when it points to one distinct word.
 const vocabulary=new Set(docs.flatMap(d=>[...d.user,...d.answer]));
 function match(w){
  if(vocabulary.has(w)||!/^([a-z]{6,30})$/.test(w))return w;
  let hit;
  for(const t of vocabulary){
   if(!/^[a-z]{5,31}$/.test(t)||Math.abs(t.length-w.length)>1)continue;
   let i=0;
   while(i<w.length&&w[i]===t[i])i++;
   if(!near(w,t)&&!(w.length===t.length&&w[i]===t[i+1]&&w[i+1]===t[i]&&w.slice(i+2)===t.slice(i+2)))continue;
   if(hit)return w;
   hit=t;
  }
  return hit||w;
 }
 const resolved=[...q].slice(0,40).map(w=>[w,match(w)]);
 let best=null,high=0;
 for(const d of docs){
  let score=0;
  for(const [word,w] of resolved){
   const weight=(d.user.has(w)?2:d.answer.has(w)?1:0)*(word===w?1:.65);
   if(weight)score+=weight/(1+docs.filter(r=>r.user.has(w)||r.answer.has(w)).length);
  }
  if(score&&score>=high){best=d.pair;high=score;}
 }
 if(best||!docs.length)return best;
 // The newest topic is already retained. Let it compete for the same
 // concept, without displacing a second turn when it wins or ties.
 const last=topics.at(-1);
 const hit=sameTopic(q,docs.concat({pair:last,user:terms(last[0].content)}));
 if(!hit||hit===last)return;
 // A strong return to a distant topic can make the last question noise.
 // Keep both for comparisons, follow-ups and any shared salient word.
 const tail=terms(last.map(m=>m.content).join(' '));
 const linked=/\b(?:uporedi\w*|usporedi\w*|poredi\w*|oba|obje|oboje|povezi|prethodn\w*|posljednj\w*|zadnj\w*|nastavi|umjesto|njih|compare|both|previous|combine|instead)\b/.test(norm(question));
 selection.focused=topics.indexOf(hit)<topics.length-2&&!linked&&
  ![...q].some(w=>w.length>=4&&tail.has(w));
 return hit;
}
// A short correction is an update to the user's own premises. Recompute
// instead of copying an obsolete answer into the next generation.
// Keep the actual brief across informal revisions. Never combine prior
// assistant suggestions, quotations, private notes or tool requests into it.
const drafting=t=>/\b(?:poruk[auoe]|cestitk[auoe]|objav[auoe]|pozivnic[auoe]|reklam[auoe]|status|mail|mejl|sms|opis|salu|vic|dosjetku|odgovor)\b/.test(norm(t))&&
 /\b(?:napisi|smisli|sastavi|predlozi|formulisi|poslao bih|poslala bih|posaljem|odgovorim|kako da mu|kako da joj|trebam|treba mi|daj|napravi)\b/.test(norm(t));
function correctionOf(pair,turns){
 let latest;
 for(let i=turns.indexOf(pair)+1;i<turns.length;i++){
  const text=norm(turns[i][0].content);
  if(!/^(?:(?:ma|ne|pa|e)[, ]+)*(?:ipak|ispravka|ispravak|treba biti|pogrijesio sam|pogrijesila sam|mislio sam|mislila sam|zapravo|umjesto|actually|i meant|correction)\b/.test(text))break;
  latest=turns[i];
 }
 return latest;
}
function editing(t){
 const q=norm(clean(t));
 return q.length<=170&&/^(?:(?:pa|ma|a|sad|sada|ali|daj|moze|mozes|li|hajde|ajde|ipak|malo|jos|nek|neka|to|budi|bude)[, ]+)*(?:ne (?:tako|toliko|to|valja|svida|zvuci)|nije (?:to|dobro|smijesno)|previse|predugo|prekratko|bez |krace|duze|skrati|promijeni ton|duhovit|prirodn|normaln|opusten|ljudski|sluzben|formaln|prijateljsk|toplij|smjesn|smijesn|druga verzija|u (?:\w+ )?rijeci|ne zvuci|zvuci kao|kakva|ovo je (?:lose|glupo|sranje)|probaj ponovo|ponovi|pogresno si shvat)/.test(q);
}
const instruction='Daj tri različita prijedloga, svaki u svom redu, bez numeracije i objašnjenja.';
function exactLength(text){
 const q=norm(text);
 const match=[...q.matchAll(/\b(?:u|tacno|tocno|samo|od) (\d+|jednoj|jedne|dvije|tri|cetiri|pet|sest|sedam|osam|devet|deset|dvanaest) rijec(?:i|ima)\b/g)].at(-1);
 if(!match)return 0;
 const n=Number(match[1])||({jednoj:1,jedne:1,dvije:2,tri:3,cetiri:4,pet:5,sest:6,sedam:7,osam:8,devet:9,deset:10,dvanaest:12})[match[1]];
 return n>0&&n<=16?n:0;
}
const words=t=>norm(t).match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu)||[];
// Retain the conversation for references, but detect a repeated explanation
// when the latest instruction asks for a short new piece of writing.
function freshDraft(text){
 const q=norm(text);
 return /\b(?:ispricaj|smisli|napisi|sastavi|daj|pretvori|osmisl[i]|predlozi)\b/.test(q)
  &&/\b(?:sal[au]|vic|dosjetku|stih\w*|pjesm\w*|slogan\w*|naziv\w*|naslov\w*|pricu|cestitk\w*)\b/.test(q)
  && !/\b(?:objasni|ponovi|citiraj|prevedi|doslovno|zadrzi|ukljuci|prepravi|prepis\w*|kod|primjer\w*)\b/.test(q);
}
// An independent writing brief need not reprocess unrelated tool results.
// Keep references, constraints, language choices and matching prior topics.
function independent(question,turns){
 if(!freshDraft(question)||!turns.length)return false;
 const q=norm(question);
 if(!/\b(?:za|o|na temu) [a-z]{3,}/.test(q)||
   /\b(?:ga|mu|mi je|joj|ih|im|tebi|nji\w+|tome|to|tom|tog\w*|ono\w*|ov\w*|ist\w*|ranij\w*|gore|opet|ponovo|jos|nov\w*|drugi|drugu|moj\w*|njeg\w*|njen\w*|tvoj\w*|taj|tu|ta|sad\w*|prije|prethod\w*|umjesto|nastav\w*|prema|nama|nas\w*|danas|meni|tamo|njih|od toga)\b/.test(q))return false;
 const subject=q.split(/\b(?:za|o|na temu) /).slice(1).join(' ').match(/[a-z0-9]{4,}/g)||[];
 if(!subject.length)return false;
 return turns.every(([u,a])=>{
  const prior=norm(u.content+' '+a.content);
  if(/\b(?:zapamti|uvijek|ubuduce|odsad|od sada|jezik\w*|engles\w+|bosans\w+|english|pis[iu]|nemoj|koristi|bez|stil\w*)\b/.test(norm(u.content)))return false;
  return !subject.some(w=>prior.includes(w.slice(0,Math.max(4,w.length-2))));
 });
}
function repeatsDraft(rows,answer){
 if(!Array.isArray(rows)||!rows.length)return false;
 const sentences=words(answer).slice(0,128);
 const last=rows.filter(m=>m.role==='assistant').slice(-2).map(m=>' '+words(m.content).join(' ')+' ');
 for(let start=0;start+10<=sentences.length;start++)
  if(last.some(s=>s.includes(' '+sentences.slice(start,start+10).join(' ')+' ')))return true;
 return false;
}
function select(text,answer){
 if(!text?.endsWith(instruction)||!text.includes('\nVrati samo traženi tekst'))return answer;
 const brief=text.split('\nVrati samo traženi tekst')[0];
 const size=exactLength(brief);
 const vocabulary=new Set(words(brief));
 const forbidden=[...norm(brief).matchAll(/\bbez (?:spominjanja|pominjanja|rijeci) ["„]?([a-z]{3,})/g)].map(m=>m[1].replace(/[aeiu]$/,''));
 const informal=/\b(?:drug|raja|jaran|neformalno|opusteno|ne tako sluzbeno)\b/.test(norm(brief));
 const options=answer.split(/\n+/).slice(0,8).map(line=>line.trim().replace(/^(?:[-*•]|\d+[.)])\s+/,'').replace(/^["„“](.*)["”“]$/,'$1').trim());
 let top=-Infinity,best='';
 for(const line of options){
  const t=norm(line),w=words(line);
  if(!w.length||line.length>400||/^evo\b|^(?:prijedlog|verzija|opcija)\b|:$/.test(t)||s.CLEA7PublicBrain.falseIdentity(line))continue;
  if(forbidden.some(stem=>w.some(word=>word.startsWith(stem))))continue;
  if(size&&w.length!==size)continue;
  let score=0;
  if(informal&&/\b(postovani|postovana|vam|vas|vama|gospodine|kolega|srdacan)\b/.test(t))score-=10;
  for(const token of new Set(w)){
   if(!vocabulary.has(token)&&/^(?:\d+|prv[aiou]|drug[aiou]|trec[aiou]|cetvrt[aiou]|pet[aiou])$/.test(token))score-=6;
   if(token.length>=4&&vocabulary.has(token))score++;
  }
  if(w.length>=6&&new Set(w).size/w.length<.7)score-=5;
  if(score>top){best=line;top=score;}
 }
 return best;
}
async function checkedChat(read,url,options,events){
 let text;
 try{text=JSON.parse(options.body).question;}catch{}
 // Greetings need the full short answer reviewed before painting any tokens.
 if(typeof text==='string'&&text.length<=100&&social(text)){
  const packet=JSON.parse(options.body);
  if(!packet.webSearch&&!packet.purpose&&!packet.authoring&&!packet.location){
   const quiet={...events,onFrame(frame,...args){if(frame.type!=='delta')events.onFrame(frame,...args);}};
   const prefix=packet.locale==='en'?'Answer this greeting informally in one short English sentence, without mentioning hosting: ':'Neformalni pozdrav u razgovoru. Uzvrati prisno na bosanskom, najviše jednom kratkom rečenicom. Bez predstavljanja, lokacije ili ponude usluga. Poruka: ';
   const result=await read(url,{...options,body:JSON.stringify({...packet,question:prefix+text})},quiet);
   const fault=s.CLEA7PublicBrain.qualityFault(text,packet.history||[],result.reply);
   if(!fault)return result;
   // One repair for plain chat only. Never echo an untrusted draft.
   if(!result.sources?.length&&!options.signal?.aborted&&!packet.eventContract&&!packet.drawContract){
    const repair='Uzvrati na opušten pozdrav kratko i prijateljski. Ne navodi server, proizvođača ni svoje usluge. '+text;
    const next=await read(url,{...options,body:JSON.stringify({...packet,question:repair})},quiet);
    if(!s.CLEA7PublicBrain.qualityFault(text,packet.history||[],next.reply))return next;
   }
   throw Object.assign(new TypeError('Nepotvrđen identitet servisa.'),{code:'CLEA_IDENTITY'});
  }
 }
 if(typeof text!=='string'||!text.endsWith(instruction)||!text.includes('\nVrati samo traženi tekst'))return read(url,options,events);
 const quiet={...events,onFrame(frame,...args){
  if(frame.type!=='delta')events.onFrame(frame,...args);
 }};
 const result=await read(url,options,quiet);
 const answer=select(text,result.reply);
 if(answer)return {...result,reply:answer};
 // Only retry ordinary text at the same endpoint. Do not replay a tool,
 // forward the answer to another provider, or spend a second cloud call.
 const payload=JSON.parse(options.body);
 const size=exactLength(text);
 if(size&&!payload.webSearch&&!payload.location&&!result.sources?.length){
  options.signal.throwIfAborted();
  const constraint='Svaki red ima '+size+' riječi. Provjeri broj prije slanja. ';
  payload.question=text.replace(instruction,constraint+instruction);
  if(payload.question.length<=1200){
   events.onFrame({type:'status'},'',[]);
   const retry=await read(url,{...options,body:JSON.stringify(payload)},quiet);
   const revised=select(text,retry.reply);
   if(revised)return {...retry,reply:revised};
  }
 }
 throw Object.assign(Error('Nisam dobila tekst tražene dužine. Zahtjev je sačuvan.'),{code:'CLEA_FORMAT'});
}
function brief(question,turns,allowed){
 const messages=turns.filter(m=>m.role==='user').map(m=>m.content);
 const inputs=[question];
 if(!drafting(question)){
  if(!editing(question)&&!(/^(?:u|samo|od|tacno) /.test(norm(question))&&exactLength(question)))return;
  while(messages.length&&editing(messages.at(-1))&&!drafting(messages.at(-1)))inputs.unshift(messages.pop());
  const original=messages.pop();
  if(!original||!drafting(original))return;
  inputs.unshift(original);
 }
 if(inputs.length===1&&turns.length)return;
 const prompt=inputs.join('\n');
 if(!inputs.every(allowed)||/\b(?:zadrzi|istu|isti|citiraj|prevod|prevedi|englesk\w*|na (?!bosanskom)\w+skom|python|kod|app|bil|program|nacrtaj|pjesm\w*|doslovno|zapamti|samo zadnju|zadnja rijec|promijeni rijec|izmijeni rijec|vise verzija|tri verzije)\b|[\x60]/.test(norm(prompt)))return;
 const rules=['Vrati samo traženi tekst, prirodno na bosanskom. Bez uvoda i navodnika.'];
 if(inputs.length>1)rules.push('Poštuj posljednju ispravku, zadrži situaciju i kome je poruka namijenjena.');
 if(/\b(?:sal\w*|duhovit\w*|bocn\w*|smijes\w*|zez\w*|zafrk\w*|humor\w*)\b/.test(norm(prompt)))
  rules.push('Poentu veži za konkretan detalj iz situacije, bez izmišljanja događaja.');
 const size=exactLength(question);
 if(!size&&(inputs.length===1||!editing(question)))return;
 if(size)rules.push('Svaka poruka mora imati tačno '+size+' riječi. '+instruction);
 const query=prompt+'\n'+rules.join(' ');
 if(allowed(query))return query;
}
function revise(question,turns,allowed){
 const writing=brief(question,turns,allowed);
 if(writing)return writing;
 const change=t=>/^(?:(?:ma|pa|eh|ne|cekaj|izvini|ustvari|zapravo)[, ]+)*(?:ipak|mislio sam|mislila sam|greska|pogrijesio sam|pogrijesila sam|ispravka|treba biti|zapravo|actually|i meant)\b[, :]+\S/.test(norm(t));
 const follow=t=>/^(?:(?:ma|pa|a|i|dobro)[, ]+)*(?:kol[i]?ko|onda|sad|kako|zasto|sta|koji|koja|gdje|moze li|how|what|then)\b/.test(norm(t));
 if(!turns.length||question.length>180||!allowed(question))return;
 const chain=turns.filter(m=>m.role==='user').map(m=>m.content);
 if(!change(question)){
  if(!follow(question)||!change(chain.at(-1)))return;
  const referring=/\b(?:sad|sada|onda|tada|toga|tome|ih|im|oni|to|ga|ostane|ostaje|preostane|ispadne|then|that|those|left)\b/.test(norm(question));
  const words=norm(question).match(/[a-z]{5,}/g)||[];
  if(!referring&&!words.some(w=>norm(chain.join(' ')).includes(w)))return;
 }
 let i=chain.length-1;
 while(i>0&&(change(chain[i])||follow(chain[i])&&chain[i].length<=90))i--;
 const inputs=chain.slice(i);
 if(change(inputs[0])||!inputs.every(allowed))return;
 if(inputs.some(t=>/^(?:ko si|sta sve|kako se zoves|sta znas|zdravo|hej|alo|pozdrav)\b/.test(norm(t))||capability(t)))return;
 if(!/[0-9]/.test(inputs[0])&&!/\b(?:treba biti|mislio sam|mislila sam|greska|ispravka|i meant|umjesto|zamijeni|zapravo)\b/.test(norm(inputs.slice(1).concat(question).join(' '))))return;
 const updated=inputs.concat(question).join('\n');
 if(/\b(?:prevedi|citiraj|kod|python|englesk\w*|translate|write)\b/.test(norm(updated)))return;
 const task=(/\b(?:actually|i meant)\b/.test(norm(updated))?'Apply the correction to the request. Answer directly.':'Uvaži ispravku. Odgovori direktno na bosanskom, bez ponavljanja uvoda.')+'\n'+updated;
 if(allowed(task))return task;
}
function offer(body,input,value,consent,history){
 if(!body||consent.checked||!s.CLEA7PublicBrain.cloudConversation(value,history,true))return;
 const action=document.createElement('button');
 action.type='button';action.textContent='Uključi Cloudflare AI za ovu stranicu i pokušaj ponovo';
 const container=body.closest('[data-mode="abstained"]');
 if(container){
  container.dataset.mode='connection';
  container.replaceChildren(body);
 }
 body.textContent='Veza s HP-om nije potvrđena. Ako želiš nastaviti preko Cloudflare AI, poslat ću ovu poruku i do tri relevantne razmjene. Izostavi privatne podatke.';
 action.onclick=()=>{
  if(!body.isConnected||input.disabled||!input.form||input.value.trim()&&input.value.trim()!==value){
   action.textContent='Poruka se promijenila. Pošalji je iz polja za unos.';action.disabled=true;return;
  }
  action.disabled=true;consent.checked=true;
  input.value=value;input.form.requestSubmit();
 };
 body.append(document.createElement('br'),action);
 action.scrollIntoView({block:'nearest'});
}
// If a user asks which equipment to choose, a general model must not
// invent a precise rating based on incomplete or unrelated measurements.
// This is a conservative check for unsupported ratings, not a fact checker.
function recommendation(q){
 const t=norm(q);
 return /\b(?:preporuc\w*|preporuk\w*|odabrati|izabrati|kupiti|recommend\w*)\b/.test(t)&&
  !/\b(?:primjer|izracun\w*|procijen\w*|procjen\w*|pretpostav\w*|recept\w*|example|calculate|estimate|assume)\b/.test(t);
}
function unsupportedRating(q,history,answer){
 if(!recommendation(q))return false;
 const ratings=text=>Array.from(norm(text).matchAll(/\b\d+(?:[.,]\d+)?\s*(?:kg|kn|kw|kva|ma|ah|mah|bar|psi|mpa|v|w|nm)\b/g),
  m=>m[0].replace(/\s+/g,'').replace(',','.'));
 const given=new Set(ratings([q,...history.filter(m=>m.role==='user').map(m=>m.content)].join('\n')));
 return ratings(answer).some(x=>!given.has(x));
}
s.CLEAIntent=Object.freeze({independent,freshDraft,repeatsDraft,reveal,smallTalk,recommendation,unsupportedRating,social,hostQuestion,correctionOf,checkedChat,select,relevant,revise,offer,polygon,create,visual,capability,preview,facts,failure});
})(globalThis);
