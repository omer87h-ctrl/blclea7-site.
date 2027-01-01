'use strict';
(function(){
 const $=id=>document.getElementById(id),suite=document.querySelector('.suite'),status=$('home-ai-status'),log=$('home-chat-log'),question=$('home-question'),send=$('home-chat-form').querySelector('button[type=submit]');
 let busy=false,loaded=false,health=null,healthAt=0,checking=null,controller=null,generation=0;
 const local=globalThis.CLEA7Chat?.create({onLoading:()=>{if(!busy&&!generation&&!health&&!hybrid)status.textContent='Pripremam lokalnu pomoć…';}});
 const endpoint='https://voting-crafty-protegee.ngrok-free.dev',hybridEndpoint='https://clea-synthesis-hybrid.omerhotovic87h.workers.dev/api/clea-hybrid',history=[];
 let hybrid=null,hybridAt=0;
 const cloudWindow=CLEA7PublicBrain.cloudWindow;
 const cloudKey='clea.cloud.chat.v1',consent=$('home-cloud-consent');
 try{consent.checked=localStorage.getItem(cloudKey)==='1';}catch{}
 const fast=$('home-cloud-first');
 let cloudRequest=null;
 fast.checked=false;
 function syncCloud(){
  $('home-cloud-first-label').hidden=!consent.checked;
  fast.disabled=!consent.checked;
  if(!consent.checked){fast.checked=false;cloudRequest?.abort();}
 }
 syncCloud();
 consent.addEventListener('change',syncCloud);
 fast.addEventListener('change',()=>{if(!fast.checked)cloudRequest?.abort();});
 consent.addEventListener('change',()=>{try{if(consent.checked)localStorage.setItem(cloudKey,'1');else localStorage.removeItem(cloudKey);}catch{}readiness(true);});
 function text(tag,value){const n=document.createElement(tag);n.textContent=value;return n;}
 function selectView(name){if(!['studio','ai','sense'].includes(name))return;suite.dataset.view=name;for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===name));}
 for(const button of document.querySelectorAll('[data-view]'))button.onclick=()=>selectView(button.dataset.view);
 selectView('studio');
 async function healthCheck(force=false){
  if(checking)return checking;if(!force&&Date.now()-healthAt<15000)return health;
  checking=(async()=>{try{const r=await fetch(endpoint+'/health',{headers:{'ngrok-skip-browser-warning':'1'},credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('Servis nije dostupan.');const data=await r.json();if(data.ready!==true||data.service!=='CLEA public beta')throw Error('Servis nije potvrdio CLEA identitet.');health=data;}
   catch{health=null;}finally{healthAt=Date.now();checking=null;}return health;
  })();return checking;
 }
 async function hybridHealth(force=false){
  if(!consent.checked){hybrid=null;hybridAt=0;return null;}
  if(!force&&Date.now()-hybridAt<15000)return hybrid;
  try{const r=await fetch(hybridEndpoint+'/health',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(3000)});const data=await r.json();hybrid=r.ok&&data.ready===true&&data.service==='CLEA Synthesis Hybrid'&&data.inferenceEnabled===true?data:null;}
  catch{hybrid=null;}finally{hybridAt=Date.now();}return hybrid;
 }
 function capabilityLabel(h,cloud){if(!h&&Date.now()<cloudWindow.until)return 'CLEA · na uređaju';if(h)return h.executionEngine==='clea7.executed-creation/1'&&h.streaming===true?'CLEA · izrada dostupna':'CLEA · samo razgovor';const route=CLEA7PublicBrain.publicTransport(h,cloud,{consent:consent.checked});return route.route==='hybrid'?'CLEA · cloud razgovor':'CLEA · lokalna pomoć';}
 async function readiness(force=false){const started=generation;const [h,cloud]=await Promise.all([healthCheck(force),hybridHealth(force)]);if(!busy&&started===generation&&(force||!generation))status.textContent=capabilityLabel(h,cloud);const route=CLEA7PublicBrain.publicTransport(h,cloud,{consent:consent.checked});$('home-model-details').textContent=!h&&consent.checked&&cloudWindow.until>Date.now()?cloudWindow.message():h&&h.executionEngine==='clea7.executed-creation/1'&&h.streaming===true?'Javni razgovor i izvršna izrada su dostupni; svaki rezultat prolazi zasebnu provjeru.':h?'Javni razgovor je dostupan. Izvršna izrada trenutno nije aktivna.':route.route==='hybrid'?'HP tunel nije dostupan. Cloudflare CLEA prima običan razgovor jer je uključen u Postavkama. Izrada aplikacija preko HP-a nije aktivna.':route.route==='consent'?'HP tunel nije dostupan. Cloud razgovor uključuješ u Postavkama. Studio i lokalna pomoć ostaju dostupni.':'Javni AI servis trenutno nije dostupan. Studio i lokalna pomoć ostaju dostupni.';return h;}
 if(local)local.initialize().then(()=>{loaded=true;if(!busy&&!generation&&!health&&!hybrid)status.textContent='CLEA · lokalna pomoć';}).catch(()=>{if(!busy&&!generation&&!health&&!hybrid)status.textContent='Razgovor otvori u Studiju.';});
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
  const turn=CLEA7PublicBrain.conversationContext(value,{all:()=>history});
  const stream=CLEA7PublicBrain.paintStream(current=>{
   if(signal.aborted||!body.isConnected)return;
   const follow=log.scrollHeight-log.scrollTop-log.clientHeight<64;
   body.textContent=CLEA7PublicBrain.reviewedText(current,true);if(follow)log.scrollTop=log.scrollHeight;
  });
  try{
  const result=await CLEA7PublicBrain.readChat(endpoint+(h.streaming?'/chat/stream':'/chat'),{method:'POST',headers:{Accept:'application/x-ndjson;profile=clea-live-1','Content-Type':'application/json','ngrok-skip-browser-warning':'1'},credentials:'omit',cache:'no-store',body:JSON.stringify({...turn,...(webSearch?{webSearch:true,question:value}:{})}),signal:AbortSignal.any([signal,AbortSignal.timeout(300000)])},{
   streaming:h.streaming,limit:40000,
   onReconnect(note){stream.reset();if(!signal.aborted)status.textContent=note||'Obnavljam vezu…';},
   onFrame(frame,reply,sources){
    if(signal.aborted)return;
    if(frame.type==='sources')globalThis.CLEALive?.evidence(body,frame.sources);
    if(frame.type==='preliminary')globalThis.CLEALive?.preliminary(body,frame);
    if(frame.type==='browser')globalThis.CLEALive?.observe(body,frame);
    if(frame.type==='delta'){
     stream.write(reply);
    }else if(frame.type==='sources')globalThis.CLEA7Sources?.render(body.parentElement,sources);
    else if(frame.type==='status')status.textContent=webSearch?'Provjeravam izvore…':'Razmišljam…';
   }
  });
  if(!signal.aborted){body.dataset.engine=result.source;globalThis.CLEA7Sources?.render(body.parentElement,result.sources);}
  const checked=CLEA7PublicBrain.reviewedText(result.reply,true);
  if(!checked||!webSearch&&CLEA7PublicBrain.qualityFault(value,history,checked))throw Object.assign(Error('Identitet odgovora nije potvrđen.'),{code:'CLEA_IDENTITY'});
  return checked;
  }finally{stream.close()}
 }
 $('home-chat-form').onsubmit=async e=>{
  e.preventDefault();const value=question.value.trim();if(!value||busy)return;if(value.length>1200)return;
  const prior=log.lastElementChild;
  if(prior?.dataset.mode==='interrupted'&&prior.previousElementSibling?.lastElementChild?.textContent===value){
   prior.previousElementSibling.remove();prior.remove();
  }
  const turns=Array.from(log.querySelectorAll('.home-message.user:not([data-failed])>div'),el=>({role:'user',content:el.textContent}));
  if(globalThis.CLEA7SynthesisStudent?.parse(value)){handoff(value);return;}
  if(!health&&globalThis.CLEAResearch?.offer(value,message,question,'auto',history))return;
  const action=globalThis.CLEA7PublicBrain?.classify(value,false,'');
  const visual=globalThis.CLEA7Visual?.route(value);
  if(visual?.kind==='raster'){
   const ticket=++generation;busy=true;send.disabled=true;$('clear-home-chat').disabled=false;message('Ti',value);question.value='';
   const picture=CLEA7Visual.paint(visual);const body=message('CLEA',picture.caption,'raster');
   const img=text('img','');img.src=picture.url;img.alt=picture.alt;img.width=200;img.height=Math.round(200*picture.height/picture.width);img.style.maxWidth='100%';img.style.height='auto';img.style.borderRadius='16px';img.style.marginTop='8px';body.append(document.createElement('br'),img);
   const show=()=>{log.scrollTop=log.scrollHeight;};show();img.onload=show;requestAnimationFrame(show);
   history.push({role:'user',content:value},{role:'assistant',content:picture.memory});if(history.length>80)history.splice(0,history.length-80);
   body.parentElement.dataset.mode='raster';status.textContent='CLEA · slika na uređaju';busy=false;send.disabled=false;question.focus();return;
  }
  if(visual?.kind==='vector'){handoff(visual.drawPrompt);return;}
  if(action==='create'&&!globalThis.CLEA7Chat?.lesson(value)&&!/^zapamti|^upamti/i.test(value)){handoff(value);return;}
  const ticket=++generation;busy=true;send.disabled=true;$('clear-home-chat').disabled=false;controller=new AbortController();message('Ti',value);question.value='';const body=message('CLEA','Razmišljam…');
  body.setAttribute('aria-busy','true');
  body.addEventListener('clea:cancel',()=>{
   if(ticket!==generation||!busy)return;
   controller?.abort();local?.cancel();cloudRequest?.abort();
   body.textContent=status.textContent='Zaustavljeno.';if(!question.value)question.value=value;
  },{once:true});
  try{
   let reply;
   if(CLEA7PublicBrain.selfInquiry(value)){
    const facts=CLEA7PublicBrain.systemFacts({hp:health,cloud:consent.checked?hybrid:null,last:log.querySelectorAll('[data-engine]').item(log.querySelectorAll('[data-engine]').length-1)?.dataset.engine,student:globalThis.CLEA7SynthesisStudent,question:value,english:/^(who|what|are you)\b/i.test(value)});
    body.textContent=facts;status.textContent='CLEA AI';log.scrollTop=log.scrollHeight;
    history.push({role:'user',content:value},{role:'assistant',content:facts});if(history.length>80)history.splice(0,history.length-80);
    return;
   }
   const answer=globalThis.CLEAIntent?.smallTalk?.(value,history)||await globalThis.CLEA7SynthesisStudent?.context(value,turns).catch(()=>null);
   if(ticket!==generation||controller.signal.aborted)return;
   if(answer){
    if(answer.kind==='social-language'){
     await CLEAIntent.reveal(body,answer.text,log,controller.signal);
     if(ticket!==generation||controller.signal.aborted)return;
    }
    if(answer.kind==="bil-quantity" ||answer.kind==="social-language"){history.push({role:"user",content:value},{role:"assistant",content:answer.text});if(history.length>80)history.splice(0,history.length-80);}
    body.textContent=answer.text;body.dataset.contextSpan=answer.kind;if(answer.sources)globalThis.CLEA7Sources?.render(body.parentElement,answer.sources);
    if(answer.modelFingerprint)body.dataset.fingerprint=answer.modelFingerprint;body.parentElement.dataset.mode=answer.modelFingerprint?'neural':'interface';
    if(answer.kind==='social-language')body.dataset.engine='CLEA · uređaj';
    status.textContent=body.dataset.engine||'CLEA AI';log.scrollTop=log.scrollHeight;return;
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
   const signal=controller.signal;
   // Keep on-device inference first. A fallback-only consent never enables cloud-first.
   const cloud=async first=>{
    const payload=CLEA7PublicBrain.cloudConversation(value,history,consent.checked);
    if(!payload)return null;
    if(Date.now()<cloudWindow.until)throw Error(cloudWindow.message());
    const run=new AbortController();
    cloudRequest=run;
    const allowed=()=>ticket===generation&&!signal.aborted&&!run.signal.aborted&&consent.checked&&(!first||fast.checked);
    const timeout=AbortSignal.timeout(first?16000:35000);
    try{
     const result=await CLEA7PublicBrain.checkedCloud(value,history,payload,async packet=>{
      if(!allowed())return null;
      const r=await fetch(hybridEndpoint+'/chat',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.any([signal,run.signal,timeout]),body:JSON.stringify(packet)});
      if(!r.ok)cloudWindow.note(r);
      const data=await r.json().catch(()=>null);
      if(!allowed())return null;
      if(r.status===429)throw Error(cloudWindow.message());
      if(!r.ok||data?.source!=='CLEA Hybrid · Cloudflare'||typeof data.reply!=='string'||!data.reply.trim()||data.reply.length>12000)throw Error('Nisam dobila odgovor od servisa.');
      return data;
     });
     if(!allowed())throw Error('Cloud razgovor je isključen.');
     if(!result?.reply||CLEA7PublicBrain.reviewRevision(value,history,result.reply))throw Error('Odgovor nije prošao provjeru. Pokušaj ponovo.');
     return result;
    }catch(error){
     if(allowed()&&(error.name==='TimeoutError'||error instanceof TypeError))cloudWindow.note(null);
     throw error;
    }finally{if(cloudRequest===run)cloudRequest=null;}
   };
   let result,firstFailure;
   if(fast.checked&&consent.checked&&Date.now()>=cloudWindow.until&&!CLEA7PublicBrain.lookupRequest(value)&&!/(?:\bpython\w*|\brfc ?\d|\barxiv|https:\/\/|\bpypi\b)/i.test(value)){
    try{result=await cloud(true);}
    catch(error){firstFailure=error;}
   }
   if(ticket!==generation||signal.aborted)return;
   if(!result){
    const hp=await healthCheck(!health&&Date.now()<cloudWindow.until&&Date.now()-healthAt>3000);
    if(signal.aborted||ticket!==generation)return;
    if(hp){
     try{reply=await remoteReply(value,body,signal);}
     catch(error){
      if(signal.aborted||!['CLEA_DISCONNECTED','CLEA_TRUNCATED','CLEA_IDENTITY'].includes(error.code)&&error.name!=='TimeoutError'&&!(error instanceof TypeError))throw error;
      if(error.code==='CLEA_DISCONNECTED'){health=null;healthAt=Date.now();}
      if(firstFailure||!CLEA7PublicBrain.cloudConversation(value,history,consent.checked))throw error;
      body.replaceChildren();
     }
    }
    if(ticket!==generation||signal.aborted)return;
    if(!reply){
     if(firstFailure)throw firstFailure;
     result=await cloud(false);
    }
   }
   if(ticket!==generation||signal.aborted)return;
   if(reply||result){
    if(result)reply=result.reply;
    if(result||body.textContent==='Razmišljam…')await globalThis.CLEAIntent?.reveal?.(body,reply,log,signal);
    if(signal.aborted||ticket!==generation)return;
    CLEA7PublicBrain.formatted(body,reply);
    body.parentElement.dataset.mode=result?'hybrid':'hp';
    if(result)body.dataset.engine=result.source;
    history.push({role:'user',content:value},{role:'assistant',content:reply});
    if(history.length>80)history.splice(0,history.length-80);
    status.textContent=result?'CLEA · cloud':capabilityLabel(health,hybrid);
    log.scrollTop=log.scrollHeight;
   }
   else{if(ticket!==generation||signal.aborted)return;if(!local)throw Error('Razgovor otvori u Studiju.');if(!loaded){await local.initialize();loaded=true;}const r=await local.ask(value,{language:'bs',cacheEnabled:true});if(ticket!==generation)return;body.textContent=r.text;body.parentElement.dataset.mode=r.mode;if(r.mode!=='abstained'&&r.text){history.push({role:'user',content:value},{role:'assistant',content:r.text});if(history.length>80)history.splice(0,history.length-80);}const scope=text('small',r.mode==='bil'?'BIL provjera':'Provjereni izvori');if(r.mode==='abstained')globalThis.CLEAIntent?.offer(body,question,value,consent,history);else body.prepend(scope);status.textContent=r.mode==='abstained'?'Za duži razgovor otvori CLEA u Studiju.':'CLEA · lokalna pomoć';}
  }catch(error){
   if(ticket!==generation||controller.signal.aborted)return;
   const signal=controller.signal;
   const valid=()=>ticket===generation&&!signal.aborted&&body.isConnected;
   const partial=body.textContent&&body.textContent!=='Razmišljam…';
   if(!partial&&action!=='create'&&!CLEA7PublicBrain.lookupRequest(value)){
    status.textContent='Provjeravam na uređaju…';
    const device=await CLEA7PublicBrain.deviceAnswer(value,history,signal,'bs');
    if(!valid())return;
    const result=device?{text:device,mode:'device'}:await local?.ask(value,{language:'bs',cacheEnabled:false}).catch(()=>null);
    if(!valid())return;
    if(result?.text&&result.mode!=='abstained'&&!CLEA7PublicBrain.qualityFault(value,history,result.text)){
     CLEA7PublicBrain.formatted(body,result.text);
     body.parentElement.dataset.mode=result.mode;body.dataset.engine='CLEA · uređaj';
     if(result.modelFingerprint)body.dataset.fingerprint=result.modelFingerprint;
     history.push({role:'user',content:value},{role:'assistant',content:result.text});
     if(history.length>80)history.splice(0,history.length-80);
     status.textContent='CLEA · na uređaju';log.scrollTop=log.scrollHeight;return;
    }
   }
   const note=error.name==='TimeoutError'?'Vrijeme za odgovor je isteklo.':error instanceof TypeError?'Veza je prekinuta.':error.message;
   body.parentElement.dataset.mode='interrupted';
   body.parentElement.previousElementSibling.dataset.failed='true';
   if(!partial)body.replaceChildren();
   const info=text('span',note);
   body.previousElementSibling.textContent='Veza';body.append(info);
   const actions=text('div','');actions.className='home-recovery';
   for(const retry of [true,false]){
    const button=text('button',retry?'Pokušaj ponovo':'Uredi');button.type='button';
    button.onclick=()=>{
     if(busy||!body.isConnected)return;
     if(question.value&&question.value!==value){status.textContent='Prvo završi novu poruku.';question.focus();return;}
     question.value=value;question.focus();
     if(retry){healthAt=0;$('home-chat-form').requestSubmit();}
    };
    actions.append(button);
   }
   body.append(actions);
   status.textContent=partial?'Odgovor je prekinut.':'Poruka je ostala u razgovoru.';log.scrollTop=log.scrollHeight;
  }
  finally{body.setAttribute("aria-busy","false");if(ticket===generation){busy=false;send.disabled=false;controller=null;question.focus();}}
 };
 $('clear-home-chat').onclick=async()=>{globalThis.CLEA7SynthesisStudent?.clearTools?.();generation++;controller?.abort();local?.cancel();busy=false;send.disabled=false;history.length=0;await local?.clear();log.replaceChildren(text('p','Šta želiš napraviti?'));question.value='';status.textContent=capabilityLabel(health,hybrid);question.focus();};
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
