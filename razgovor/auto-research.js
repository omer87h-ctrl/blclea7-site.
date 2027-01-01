'use strict';
/* CLEA Living Browser: automatic internet research for the public CLEA AI page.
 * Unifies main's Founder guard and live-search event with PR #172's stricter
 * privacy filters and explicit opt-out (webSearch === undefined) check. */
(()=>{
 const endpoint='voting-crafty-protegee.ngrok-free.dev';
 const originalFetch=globalThis.fetch;
 const modeSelect=()=>globalThis.document?.getElementById('clea-ai-task-mode');
 const privateInfo=/(?:token|lozink\w*|password|jmbg|iban|api[ _-]?key|sk-|gsk_|@|\b\d{13}\b|\b[A-Z]{2}\d{2}(?:[\s-]*\d){10,30}\b|\+\d{1,3}[\s()./-]*(?:\d[\s()./-]*){7,12}|\b0\d{2}[\s./-]?\d{3}[\s./-]?\d{3,4}\b|\b(?:phone|telefon|address|adresa|ulica|ul\.|zovem se|privat\w*)\b)/i;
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
  if(privateInfo.test(text)||/[@:=<>/\\]|(?:\d[ .-]?){7,}|\b(?:founder|owner|my|moj\w*|tajna|cv|naš\w*|interno|offline|nemoj|bez (?:interneta|mreže)|ne pretra[žz]uj|do not search|no web|passport|secret|github_pat_\w+|[a-z0-9_-]{32,})\b/iu.test(text.normalize('NFKC')))return false;
  const mode=modeSelect()?.value||'auto';
  if(!['auto','chat','web'].includes(mode))return false;
  if(globalThis.document?.getElementById('clea-offline-help')?.checked===true||globalThis.navigator?.onLine===false)return false;
  if(mode==='web'||/^(?:pretraži|pretrazi|potraži|potrazi|search|look up)\b/i.test(text))return true;
  if(requestedTask(text)!=='chat')return false;
  if(globalThis.CLEA7PublicBrain?.selfInquiry?.(text))return false;
  if(globalThis.CLEAIntent?.social?.(text))return false;
  if(globalThis.CLEAIntent?.freshDraft?.(text)||text.length>180)return false;
  return /^(?:(?:molim te|hej|clea)[, ]+)?(?:ko|tko|šta|sta|gdje|kada|koji|koja|koje|koliko|kako|zašto|zasto|objasni|istra[žz]i|provjeri|pronađi|what|where|when|why|who|how)\s+.{5,}/iu.test(text)&&!/(?:^|\s)(?:ti|mi|ja|on|ona|to|sad|you|tvoj\w*|meni|mene|nam|ranije|prethodn\w*)\b/iu.test(text);
 }
 function rewrite(input,init){
  try{
   const url=typeof input==='string'?input:(input&&input.url)||'';
   const path=url.split('?')[0];
   if(typeof init?.body==='string'&&['https://'+endpoint+'/chat','https://'+endpoint+'/chat/stream'].includes(path)){
    let packet=null;try{packet=JSON.parse(init.body)}catch{}
    if(packet&&packet.webSearch===undefined&&typeof packet.question==='string'&&!packet.authoring&&!packet.purpose&&!packet.location&&!packet.draft&&!packet.drawContract&&!packet.eventContract){
     if(!globalThis.CLEAFounderGate?.phrase?.(packet.question)&&autoResearch(packet.question)){
      init={...init,body:JSON.stringify({...packet,webSearch:true})};
      try{globalThis.document?.dispatchEvent(new CustomEvent('clea:live-search'))}catch{}
     }
    }
   }
   return init;
  }catch{return init}
 }
 rewrite.autoResearch=autoResearch;
 globalThis.CLEAAutoResearch=rewrite;
 if(globalThis.location?.origin!=='https://clea7.brzoilokalno.com'||typeof originalFetch!=='function')return;
 globalThis.fetch=function(input,init){
  return originalFetch.call(this,input,rewrite(input,init));
 };
})();
