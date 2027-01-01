'use strict';
/* CLEA Living Browser: automatic internet research for the public CLEA AI page.
 * Every ordinary public question asks the HP service for real web research
 * (webSearch). Clean-up of the displayed panel (real phases, retrieved pages,
 * excerpts, completion) is done by the existing CLEA Browser code. This file
 * only starts the research; it adds no simulated frames, clicks or sources. */
(()=>{
 const endpoint='voting-crafty-protegee.ngrok-free.dev';
 const originalFetch=globalThis.fetch;
 const modeSelect=()=>globalThis.document?.getElementById('clea-ai-task-mode');
 const privateInfo=/(?:token|lozink\w*|password|jmbg|iban|api[ _-]?key|sk-|gsk_|@|\b(?:telefon|adresa|zovem se|privat\w*)\b)/i;
 function requestedTask(q){
  const mode=modeSelect()?.value||'auto';
  if(mode!=='auto')return mode;
  const route=globalThis.CLEA7PublicBrain?.classify?.(q,false,'');
  if(route)return route;
  const w=String(q).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return /^(?:clea[,!:]?\s*)?(?:napravi|kreiraj|izradi|create|build|make|generate|dodaj|add|promijeni|uredi|prilagodi|poboljsaj|change|edit|redesign)\b/.test(w)?'create':'chat';
 }
 function autoResearch(q){
  const text=typeof q==='string'?q.trim():'';
  if(text.length<3||text.length>600)return false;
  if(globalThis.CLEAFounderGate?.phrase?.(text))return false;
  if(privateInfo.test(text))return false;
  const mode=modeSelect()?.value||'auto';
  if(!['auto','chat','web'].includes(mode))return false;
  if(globalThis.document?.getElementById('clea-offline-help')?.checked===true||globalThis.navigator?.onLine===false)return false;
  if(mode==='web'||/^(?:pretraži|pretrazi|potraži|potrazi|search|look up)\b/i.test(text))return true;
  if(requestedTask(text)!=='chat')return false;
  if(globalThis.CLEA7PublicBrain?.selfInquiry?.(text))return false;
  if(globalThis.CLEAIntent?.social?.(text))return false;
  return true;
 }
 globalThis.CLEAAutoResearch=Object.freeze({autoResearch});
 if(globalThis.location?.origin!=='https://clea7.brzoilokalno.com'||typeof originalFetch!=='function')return;
 globalThis.fetch=function(input,init){
  try{
   const url=typeof input==='string'?input:(input&&input.url)||'';
   const path=url.split('?')[0];
   if(typeof init?.body==='string'&&url.includes(endpoint)&&/\/chat(?:\/stream)?$/.test(path)){
    let packet=null;try{packet=JSON.parse(init.body)}catch{}
    if(packet&&!packet.webSearch&&typeof packet.question==='string'&&!packet.authoring&&!packet.purpose&&!packet.location&&!packet.draft&&!packet.drawContract&&!packet.eventContract){
     if(globalThis.CLEAFounderGate?.phrase?.(packet.question))return originalFetch.call(this,input,init);
     if(autoResearch(packet.question)){
      init={...init,body:JSON.stringify({...packet,webSearch:true})};
      try{globalThis.document?.dispatchEvent(new CustomEvent('clea:live-search'))}catch{}
     }
    }
   }
   return originalFetch.call(this,input,init);
  }catch{return originalFetch.call(this,input,init)}
 };
})();
