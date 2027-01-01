'use strict';
/* CLEA Living Browser auto-research bridge for the public CLEA AI page.
 * Every ordinary public question starts real internet research on the HP
 * service. The bridge passes the real stream through and mirrors only events
 * the service really sends: browser phases, retrieved pages and completion.
 * No simulated frames, clicks or invented sources. */
(()=>{
 if(location.origin!=='https://clea7.brzoilokalno.com')return;
 const endpoint='voting-crafty-protegee.ngrok-free.dev';
 const originalFetch=globalThis.fetch;
 if(typeof originalFetch!=='function')return;
 const node=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el};
 const modeSelect=()=>document.getElementById('clea-ai-task-mode');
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
  if(privateInfo.test(text))return false;
  const mode=modeSelect()?.value||'auto';
  if(!['auto','chat','web'].includes(mode))return false;
  if(document.getElementById('clea-offline-help')?.checked===true||!navigator.onLine)return false;
  if(typeof globalThis.CLEAResearch?.auto==='function')return globalThis.CLEAResearch.auto(text,{host:true,offline:false,ready:true,mode,task:requestedTask(text)});
  if(mode==='web'||/^(?:pretraži|pretrazi|potraži|potrazi|search|look up)\b/i.test(text))return true;
  if(requestedTask(text)!=='chat')return false;
  if(globalThis.CLEA7PublicBrain?.selfInquiry?.(text))return false;
  if(globalThis.CLEAIntent?.social?.(text))return false;
  return true;
 }
 function messageBody(){
  const list=document.querySelectorAll('#chat-log .chat-message.assistant > div, #chat-log .home-message:not(.user) > div');
  for(let i=list.length-1;i>=0;i--)if(list[i].isConnected)return list[i];
  return null;
 }
 const publicLink=value=>{try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.hostname.includes('.'))return u.href}catch{}return ''};
 function panelFor(body){
  if(!body||!body.isConnected)return null;
  let slot=body.parentElement?.querySelector('.clea-browser-slot');
  if(!slot){globalThis.CLEALive?.observe?.(body,{type:'browser',phase:'search'});slot=body.parentElement?.querySelector('.clea-browser-slot')}
  return slot?.querySelector('.clea-live')||null;
 }
 function showPages(body,list){
  const root=panelFor(body);if(!root||!Array.isArray(list))return;
  const items=root.querySelector('ol');if(!items)return;
  const existing=new Set([...items.querySelectorAll('a')].map(a=>a.href));
  for(const source of list.slice(0,5)){
   const url=publicLink(source?.url);if(!url||existing.has(url)||existing.size>=5)continue;
   const li=node('li'),a=node('a',String(source.title||url).slice(0,150));
   a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';
   li.append(a);
   if(source.pageRead===true)li.append(node('small',' · stranica pročitana'));
   items.append(li);existing.add(url);
  }
  if(!existing.size)return;
  root.dataset.phase='read';
  const output=root.querySelector('output');
  if(output)output.textContent='Pročitano · '+existing.size+' '+(existing.size===1?'stranica':'stranice');
 }
 function finish(body){
  const root=body&&panelFor(body);if(!root)return;
  const count=new Set([...root.querySelectorAll('ol a')].map(a=>a.href)).size;
  root.dataset.phase='complete';
  const output=root.querySelector('output');
  if(output)output.textContent='Pregled završen · '+count+' '+(count===1?'izvor':'izvora');
 }
 let carry='';
 const decoder=new TextDecoder();
 function feed(value,flush){
  carry+=decoder.decode(value,{stream:!!flush});
  const lines=carry.split('\n');carry=lines.pop();
  if(carry.length>131072)carry='';
  for(const line of lines){
   if(!line.trim())continue;
   let frame;try{frame=JSON.parse(line)}catch{continue}
   const body=messageBody();if(!body)continue;
   if(frame.type==='browser'&&frame.phase)globalThis.CLEALive?.observe?.(body,frame);
   else if(frame.type==='sources'&&Array.isArray(frame.sources))showPages(body,frame.sources);
   else if(frame.type==='done')finish(body);
  }
 }
 function mirror(res){
  if(!res||!res.body||typeof res.body.getReader!=='function')return res;
  const reader=res.body.getReader();
  const stream=new ReadableStream({
   async pull(controller){
    try{
     const part=await reader.read();
     if(part.done){
      try{feed(new Uint8Array(),true);finish(messageBody())}catch{}
      controller.close();return;
     }
     try{feed(part.value)}catch{}
     controller.enqueue(part.value);
    }catch(error){controller.error(error)}
   },
   cancel(reason){return reader.cancel(reason)}
  });
  return new Response(stream,{status:res.status,statusText:res.statusText,headers:res.headers});
 }
 globalThis.fetch=function(input,init){
  try{
   const url=typeof input==='string'?input:(input&&input.url)||'';
   const path=url.split('?')[0];
   if(typeof init?.body==='string'&&url.includes(endpoint)&&/\/chat(?:\/stream)?$/.test(path)){
    let packet=null;try{packet=JSON.parse(init.body)}catch{}
    if(packet&&!packet.webSearch&&typeof packet.question==='string'&&!packet.authoring&&!packet.purpose&&!packet.location&&!packet.draft&&!packet.drawContract&&!packet.eventContract){
     if(autoResearch(packet.question))init={...init,body:JSON.stringify({...packet,webSearch:true})};
    }
   }
   const result=originalFetch.call(this,input,init);
   if(typeof init?.body==='string'&&/\/chat\/stream$/.test(url.split('?')[0])&&url.includes(endpoint)){
    let inject=false;try{inject=JSON.parse(init.body).webSearch===true}catch{}
    if(inject)return result.then(res=>{carry='';return mirror(res);});
   }
   return result;
  }catch{return originalFetch.call(this,input,init)}
 };
})();
