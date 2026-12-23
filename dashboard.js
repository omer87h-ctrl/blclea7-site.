'use strict';
(function(){
 const $=id=>document.getElementById(id),suite=document.querySelector('.suite'),status=$('home-ai-status'),log=$('home-chat-log'),question=$('home-question'),send=$('home-chat-form').querySelector('button');
 let busy=false,loaded=false,health=null,healthAt=0,checking=null,controller=null,generation=0;
 const local=globalThis.CLEA7Chat?.create({onLoading:()=>{if(!busy)status.textContent='Pripremam lokalnu pomoć…';}});
 const endpoint='https://voting-crafty-protegee.ngrok-free.dev',hybridEndpoint='https://clea-synthesis-hybrid.omerhotovic87h.workers.dev/api/clea-hybrid',history=[];
 let hybrid=null,hybridAt=0;
 const consentLabel=document.createElement('label'),consent=document.createElement('input');
 consent.type='checkbox';consent.id='home-cloud-consent';
 consentLabel.append(consent,document.createTextNode(' Dozvoli cloud razgovor kad HP nije dostupan. Poruka ide na Cloudflare CLEA. Bez povjerljivih podataka. Ovo nije izrada aplikacije.'));
 $('home-chat-form').append(consentLabel);consent.addEventListener('change',()=>readiness(true));
 function text(tag,value){const n=document.createElement(tag);n.textContent=value;return n;}
 function selectView(name){if(!['studio','ai','sense'].includes(name))return;suite.dataset.view=name;for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===name));}
 for(const button of document.querySelectorAll('[data-view]'))button.onclick=()=>selectView(button.dataset.view);
 selectView('studio');
 async function healthCheck(force=false){
  if(checking)return checking;if(!force&&Date.now()-healthAt<15000)return health;
  checking=(async()=>{try{const r=await fetch(endpoint+'/health',{headers:{'ngrok-skip-browser-warning':'1'},credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(3000)});if(!r.ok)throw Error('Servis nije dostupan.');const data=await r.json();if(data.ready!==true||data.service!=='CLEA public beta')throw Error('Servis nije potvrdio CLEA identitet.');health=data;}
   catch{health=null;}finally{healthAt=Date.now();checking=null;}return health;
  })();return checking;
 }
 async function hybridHealth(force=false){
  if(!consent.checked){hybrid=null;hybridAt=0;return null;}
  if(!force&&Date.now()-hybridAt<15000)return hybrid;
  try{const r=await fetch(hybridEndpoint+'/health',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(3000)});const data=await r.json();hybrid=r.ok&&data.ready===true&&data.service==='CLEA Synthesis Hybrid'&&data.inferenceEnabled===true?data:null;}
  catch{hybrid=null;}finally{hybridAt=Date.now();}return hybrid;
 }
 function capabilityLabel(h,cloud){if(h)return h.executionEngine==='clea7.executed-creation/1'&&h.streaming===true?'CLEA · izrada dostupna':'CLEA · samo razgovor';const route=CLEA7PublicBrain.publicTransport(h,cloud,{consent:consent.checked});return route.route==='hybrid'?'CLEA · cloud razgovor':route.route==='consent'?'CLEA cloud čeka dozvolu':'CLEA · lokalna pomoć';}
 async function readiness(force=false){const [h,cloud]=await Promise.all([healthCheck(force),hybridHealth(force)]);if(!busy)status.textContent=capabilityLabel(h,cloud);const route=CLEA7PublicBrain.publicTransport(h,cloud,{consent:consent.checked});$('home-model-details').textContent=h&&h.executionEngine==='clea7.executed-creation/1'&&h.streaming===true?'Javni razgovor i izvršna izrada su dostupni; svaki rezultat prolazi zasebnu provjeru.':h?'Javni razgovor je dostupan. Izvršna izrada trenutno nije aktivna.':route.route==='hybrid'?'HP tunel nije dostupan. Cloudflare CLEA prima običan razgovor uz dozvolu. Izrada aplikacija preko HP-a nije aktivna.':route.route==='consent'?'HP tunel nije dostupan. Označi dozvolu za Cloudflare CLEA razgovor. Studio i lokalna pomoć ostaju dostupni.':'Javni AI servis trenutno nije dostupan. Studio i lokalna pomoć ostaju dostupni.';return h;}
 if(local)local.initialize().then(()=>{loaded=true;if(!busy&&!health)status.textContent='CLEA · lokalna pomoć';}).catch(()=>{if(!busy)status.textContent='Razgovor otvori u Studiju.';});
 readiness();
 function handoff(value,mode='create'){
  if(typeof value!=='string'||!value.trim()||value.length>1200)return;
  try{sessionStorage.setItem('clea-public-intent',value.trim());sessionStorage.setItem('clea.dashboard.intent.v1',JSON.stringify({question:value.trim(),mode,createdAt:Date.now()}));}
  catch{status.textContent='Preglednik nije sačuvao opis. Kopiraj ga i otvori Studio.';return;}
  location.assign('studio/workbench/?workspace=clea-chat&audience=public');
 }
 $('product-intent').onsubmit=e=>{e.preventDefault();handoff($('intent').value);};
 function message(who,value,mode){const n=text('article','');n.className='home-message'+(who==='Ti'?' user':'');if(mode)n.dataset.mode=mode;n.append(text('small',who),text('div',value));log.append(n);while(log.querySelectorAll('.home-message').length>20)log.querySelector('.home-message').remove();log.scrollTop=log.scrollHeight;return n.lastElementChild;}
 async function remoteReply(value,body,signal){
  const h=await healthCheck();if(!h)throw Error('Javni CLEA AI servis trenutno nije dostupan.');
  const webSearch=/^(?:pretraži|pretrazi|potraži|potrazi|search|look up)\b/i.test(value);
  const r=await CLEA7PublicBrain.chatRequest(endpoint+(h.streaming?'/chat/stream':'/chat'),{method:'POST',headers:{'Content-Type':'application/json','ngrok-skip-browser-warning':'1'},credentials:'omit',cache:'no-store',body:JSON.stringify({question:value,...(webSearch?{webSearch:true}:{}),history:CLEA7PublicBrain.dialogueHistory(value,history)}),signal:AbortSignal.any([signal,AbortSignal.timeout(300000)])});
  if(!r.ok)throw Error(r.status===429?'CLEA trenutno odgovara drugom razgovoru. Pokušaj ponovo.':'Odgovor nije stigao.');
  if(!h.streaming){const d=await r.json();if(typeof d.reply!=='string'||!d.reply.trim()||d.reply.length>40000)throw Error('Odgovor nije stigao cijel.');body.textContent=d.reply;return d.reply;}
  const reader=r.body.getReader(),decoder=new TextDecoder();let reply='',pending='',done=false,sources=[];
  try{while(!done){const item=await reader.read();if(item.done)break;pending+=decoder.decode(item.value,{stream:true});if(pending.length>131072)throw Error('Odgovor je prevelik.');const lines=pending.split('\n');pending=lines.pop()||'';for(const line of lines){if(!line.trim())continue;const d=JSON.parse(line);if(d.type==='delta'){if(typeof d.text!=='string'||reply.length+d.text.length>40000)throw Error('Odgovor je prevelik.');const follow=log.scrollHeight-log.scrollTop-log.clientHeight<64;reply+=d.text;body.textContent=reply;if(follow)log.scrollTop=log.scrollHeight;}else if(d.type==='sources'){sources=Array.isArray(d.sources)?d.sources:[];globalThis.CLEA7Sources?.render(body.parentElement,sources);}else if(d.type==='status')status.textContent=webSearch?'Provjeravam izvore…':'CLEA AI';else if(d.type==='error')throw Error(String(d.message||'Odgovor je prekinut.'));else if(d.type==='done'){body.dataset.engine=d.source||'';done=true;break;}}}if(!done||!reply.trim())throw Error('Odgovor je prekinut prije završetka.');globalThis.CLEA7Sources?.render(body.parentElement,sources);return reply;}finally{await reader.cancel().catch(()=>{});}
 }
 $('home-chat-form').onsubmit=async e=>{
  e.preventDefault();const value=question.value.trim();if(!value||busy)return;if(value.length>1200)return;
  const turns=Array.from(log.querySelectorAll('.home-message.user>div'),el=>({role:'user',content:el.textContent}));
  const action=globalThis.CLEA7PublicBrain?.classify(value,false,'');
  if((action==='create'||globalThis.CLEA7SynthesisStudent?.parse(value)?.type==='tool')&&!globalThis.CLEA7Chat?.lesson(value)&&!/^zapamti|^upamti/i.test(value)){handoff(value);return;}
  const ticket=++generation;busy=true;send.disabled=true;$('clear-home-chat').disabled=false;controller=new AbortController();message('Ti',value);question.value='';const body=message('CLEA','Pripremam odgovor…');
  try{
   let reply;
   const answer=await globalThis.CLEA7SynthesisStudent?.context(value,turns).catch(()=>null);
   if(ticket!==generation||controller.signal.aborted)return;
   if(answer){
    body.textContent=answer.text;body.dataset.contextSpan=answer.kind;if(answer.sources)globalThis.CLEA7Sources?.render(body.parentElement,answer.sources);
    if(answer.modelFingerprint)body.dataset.fingerprint=answer.modelFingerprint;body.parentElement.dataset.mode=answer.modelFingerprint?'neural':'interface';
    status.textContent='CLEA AI';log.scrollTop=log.scrollHeight;return;
   }
   if(local&&globalThis.CLEA7Chat?.lesson(value)){
    const result=await local.ask(value,{language:'bs',cacheEnabled:false}).catch(()=>null);
    if(ticket!==generation||controller.signal.aborted)return;
    if(result?.validation?.neuralAnswerAccepted&&result.traceReason.startsWith('verified-transfer-')){
     body.textContent=result.text;body.parentElement.dataset.mode='neural';body.dataset.fingerprint=result.modelFingerprint;
     history.push({role:'user',content:value},{role:'assistant',content:result.text});if(history.length>80)history.splice(0,history.length-80);
     status.textContent='CLEA AI';log.scrollTop=log.scrollHeight;return;
    }
   }
   if(await healthCheck(!health)){reply=await remoteReply(value,body,controller.signal);if(ticket!==generation)return;CLEA7PublicBrain.formatted(body,reply);body.parentElement.dataset.mode='hp';history.push({role:'user',content:value},{role:'assistant',content:reply});if(history.length>80)history.splice(0,history.length-80);status.textContent=capabilityLabel(health,hybrid);}
   else if(consent.checked&&CLEA7PublicBrain.cloudChatAllowed(value)&&await hybridHealth()){
    const r=await fetch(hybridEndpoint+'/chat',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]),body:JSON.stringify({question:CLEA7PublicBrain.chatQuestion(value,{recall:()=>''}),history:CLEA7PublicBrain.dialogueHistory(value,history).slice(-6),cloudConsent:true})});
    const data=await r.json().catch(()=>null);
    if(!r.ok||data?.source!=='CLEA Hybrid · Cloudflare'||typeof data.reply!=='string'||!data.reply.trim())throw Error('Cloudflare CLEA nije vratila odgovor. HP tunel i dalje nije dostupan.');
    if(ticket!==generation)return;reply=data.reply;CLEA7PublicBrain.formatted(body,reply);body.parentElement.dataset.mode='hybrid';body.dataset.engine=data.source;history.push({role:'user',content:value},{role:'assistant',content:reply});if(history.length>80)history.splice(0,history.length-80);status.textContent='CLEA · cloud razgovor';
   }
   else{if(!local)throw Error('Razgovor otvori u Studiju.');if(!loaded){await local.initialize();loaded=true;}const r=await local.ask(value,{language:'bs',cacheEnabled:true});if(ticket!==generation)return;body.textContent=r.text;body.parentElement.dataset.mode=r.mode;const scope=text('small',r.mode==='bil'?'BIL provjera':'Provjereni izvori');body.prepend(scope);status.textContent=r.mode==='abstained'?'Za duži razgovor otvori CLEA u Studiju.':'CLEA · lokalna pomoć';}
  }catch(error){if(ticket!==generation)return;body.append(document.createTextNode('\n'+error.message));if(!question.value)question.value=value;status.textContent='Odgovor nije završen.';}
  finally{if(ticket===generation){busy=false;send.disabled=false;controller=null;question.focus();}}
 };
 $('clear-home-chat').onclick=async()=>{globalThis.CLEA7SynthesisStudent?.clearTools?.();generation++;controller?.abort();local?.cancel();busy=false;send.disabled=false;history.length=0;await local?.clear();log.replaceChildren(text('p','Šta želiš napraviti?'));question.value='';status.textContent=capabilityLabel(health);question.focus();};
 const settings=$('settings-dialog'),gallery=$('gallery-info');
 for(const b of document.querySelectorAll('[data-settings],#suite-settings'))b.onclick=()=>settings.showModal();
 for(const b of document.querySelectorAll('[data-gallery-info]'))b.onclick=()=>gallery.showModal();
 for(const b of document.querySelectorAll('.dialog-close'))b.onclick=()=>b.closest('dialog').close();
 $('check-home-model').onclick=async()=>{const b=$('check-home-model');b.disabled=true;$('home-model-details').textContent='Provjeravam vezu…';try{await readiness(true);}finally{b.disabled=false;}};
 let sense=globalThis.CLEA7SenseNavigation?.isActive?.()===true;const syncSense=()=>{$('home-sense-toggle').textContent=sense?'Isključi':'Uključi';$('home-sense-toggle').setAttribute('aria-pressed',String(sense));};syncSense();
 document.addEventListener('sense:navigation-changed',event=>{sense=event.detail?.active===true;$('home-sense-toggle').textContent=sense?'Isključi':'Uključi';$('home-sense-toggle').setAttribute('aria-pressed',String(sense));});
 $('home-sense-toggle').onclick=()=>{const api=globalThis.CLEA7SenseNavigation;if(!api?.startLive){$('home-sense-caption').textContent='Sense vodič nije učitan.';return;}sense=!sense;if(sense)api.startLive($('home-sense-toggle'));else api.stopLive();$('home-sense-toggle').textContent=sense?'Isključi':'Uključi';$('home-sense-toggle').setAttribute('aria-pressed',String(sense));};
 const savedKey='clea.dashboard.tech-draft.v1';try{const previous=localStorage.getItem(savedKey);if(previous&&previous.length<=12000)$('tech-note').value=previous;}catch{}
 $('save-tech-note').onclick=()=>{try{localStorage.setItem(savedKey,$('tech-note').value);$('tech-note-status').textContent='Nacrt je sačuvan na ovom uređaju.';}catch{$('tech-note-status').textContent='Preglednik nije sačuvao nacrt. Kopiraj tekst prije zatvaranja.';}};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)readiness();});
 addEventListener('pagehide',()=>{generation++;controller?.abort();local?.close();},{once:true});
})();
