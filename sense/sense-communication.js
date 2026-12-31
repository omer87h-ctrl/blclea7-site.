(function(w){
'use strict';
if(typeof document==='undefined'||!w.CLEA7SenseSDK)return;
const $=id=>document.getElementById('sense-'+id),main=document.getElementById('main');
if(!main)return;
const box=document.createElement('details');
box.id='sense-communication-open';
box.innerHTML=`<summary>Sense · titlovi i potvrđene govorne poruke</summary>
<section class="panel sense-communication" id="sense-communication" aria-labelledby="sense-communication-title">
<h2 id="sense-communication-title">Sense · razgovor na tvoj način</h2>
<p role="status" id="sense-communication-status"></p>
<label>Jezik titlova <select id="sense-communication-language"><option value="bs-BA">Bosanski</option><option value="hr-HR">Hrvatski</option><option value="sr-RS">Srpski</option><option value="en-US">English</option></select></label>
<p id="sense-caption-privacy">Lokalni titlovi obrađuju zvuk na uređaju. Sistemski titlovi mogu slati zvuk izvan uređaja. Uključuju se samo uz posebnu potvrdu.</p>
<input type="checkbox" id="sense-system-speech-consent" hidden><label>Titlovi i ručni unos<textarea id="sense-transcript" maxlength="10000" rows="4"></textarea></label>
<p id="sense-live-caption" role="status"></p><div class="button-row" id="sense-mic"></div>
<label>Poruka koju želiš izgovoriti<textarea id="sense-expression" rows="4" maxlength="3000"></textarea></label>
<div class="button-row" id="sense-phrases"></div>
<label>Lokalni glas za izgovor<select id="sense-expression-voice"></select></label>
<label><input type="checkbox" id="sense-expression-approved"> Potvrđujem tačan tekst poruke prije izgovora.</label>
<p role="status" id="sense-hint"></p><div class="button-row" id="sense-talk"></div>
<dialog class="sense-show-message" id="sense-show-message" aria-label="Poruka na ekranu"><p id="sense-show-message-text"></p></dialog></section>`;
main.append(box);
function btn(group,id,label,fn){
const b=document.createElement('button');b.type='button';b.className='button secondary';b.textContent=label;b.onclick=fn;if(id)b.id='sense-'+id;$(group).append(b);return b;
}
const msg=$('expression'),voice=$('expression-voice'),ok=$('expression-approved'),hint=$('hint'),dialog=$('show-message'),big=$('show-message-text'),status=$('communication-status'),lang=$('communication-language'),interim=$('live-caption'),text=$('transcript');
const say=t=>status.textContent=t;
let checking=0,showingTranscript=false,playing=false,voiceTimer,request=0;
function display(){
 if(dialog.open&&showingTranscript){
  big.textContent=[text.value,interim.textContent].filter(Boolean).join('\n')||'…';
  big.style.whiteSpace='pre-wrap';
  big.scrollTop=big.scrollHeight;
  dialog.scrollTop=dialog.scrollHeight;
 }
}
text.addEventListener('input',display);
const mic=w.CLEA7SenseSDK.listener({
onFinal:r=>{const v=text.value+(text.value?'\n':'')+(r.uncertain?'[Provjeri prepoznavanje] ':'')+r.text;
if(v.length<=10000){text.value=v;text.scrollTop=text.scrollHeight;display();}else{mic.abort();say('Polje je puno. Kopiraj tekst.');}},
onInterim:t=>{interim.textContent=t?'Privremeno: '+t:'';display();},
onState:({state,code})=>{
const busy=['requested','listening'].includes(state);
local.disabled=system.disabled=lang.disabled=busy;stop.disabled=!busy;dialogStop.hidden=!busy;
if(!busy){interim.textContent='';display();}
if(state==='stopped'&&box.open)void check();
if(state==='failed')system.hidden=false;
say(({requested:'Tražim mikrofon…',listening:'Titlovi su uključeni.',stopped:'Titlovi su zaustavljeni.',failed:code==='language-not-supported'?'Promijeni jezik ili odaberi sistemske titlove.':'Prepoznavanje nije uspjelo: '+code})[state]);
}});
function start(remote){
checking++;install.hidden=true;$('system-speech-consent').checked=remote;
try{mic.start({approved:true,allowSystemService:remote,preferLocal:!remote,language:lang.value})}
catch(e){say(e.message);system.hidden=false}
}
const local=btn('mic','listen-start','Uključi titlove',()=>start(false)),
system=btn('mic','listen-system','Dozvoli sistemske titlove',()=>start(true)),
stop=btn('mic','listen-stop','Zaustavi mikrofon',()=>mic.stop());
system.hidden=stop.disabled=true;
btn('mic','transcript-clear','Obriši transkript',()=>{mic.abort();text.value='';display()});
const API=w.SpeechRecognition||w.webkitSpeechRecognition;
const names=Array.from(lang.options,o=>o.textContent);
const states={available:'spremno',downloadable:'dostupno za preuzimanje',downloading:'preuzimanje',unavailable:'nema lokalnog paketa'};
async function check(){
 const tick=++checking,id=lang.value;
 install.hidden=true;
 if(!API){local.disabled=true;system.hidden=true;say('Preglednik nema prepoznavanje govora. Unesi titlove tastaturom i prikaži ih velikim slovima.');return;}
 if(!API.available){
  local.disabled=!('processLocally' in API.prototype);system.hidden=!local.disabled;
  if(local.disabled)say('Preglednik nudi samo sistemske titlove uz tvoju dozvolu.');
  return;
 }
 local.disabled=true;
 const rows=await Promise.all(Array.from(lang.options,async option=>{
  try{return await Promise.race([API.available({langs:[option.value],processLocally:true}),new Promise(r=>setTimeout(()=>r('unknown'),2500))]);}
  catch{return 'unknown';}
 }));
 if(tick!==checking||lang.value!==id||lang.disabled||!box.open)return;
 rows.forEach((state,i)=>{lang.options[i].textContent=names[i]+(states[state]?' · '+states[state]:'')});
 const state=rows[lang.selectedIndex],name=names[lang.selectedIndex];
 install.hidden=state!=='downloadable'||!API.install;
 local.disabled=state!=='available'&&!(state==='unknown'&&'processLocally' in API.prototype);
 system.hidden=!local.disabled;
 const ready=names.filter((_,i)=>rows[i]==='available');
 say(state==='available'?name+' · mikrofon možeš uključiti za lokalne titlove.':
  name+' · '+(states[state]||'dostupnost nije potvrđena')+'. '+(ready.length?'Lokalno su dostupni jezici '+ready.join(', ')+'. ':'')+
  (install.hidden?'Možeš ručno unijeti tekst ili posebno odobriti sistemske titlove.':'Odaberi preuzimanje jezika za rad na uređaju.'));
}
const install=btn('mic','caption-pack','Preuzmi lokalni jezik',async()=>{
const language=lang.value;install.disabled=lang.disabled=system.disabled=local.disabled=true;
try{if(!await API.install({langs:[language],processLocally:true}))throw Error()}catch{say('Jezički paket nije instaliran.')}
finally{install.disabled=lang.disabled=system.disabled=false;check()}
});
install.hidden=true;
lang.onchange=check;box.ontoggle=()=>{if(box.open){voices();if(!lang.disabled)check()}else halt()};
const speaker=w.CLEA7SenseSDK.speaker({onState:s=>{if(s==='speaking')hint.textContent='Izgovaram poruku…'}});
function refresh(){
speak.disabled=playing||!ok.checked||!msg.value.trim()||!voice.value;
if(playing)return;
hint.textContent=!voice.value?'U postavkama uređaja instaliraj lokalni glas pa osvježi listu. Možeš pokazati veliku poruku.':!msg.value.trim()?'Upiši ili odaberi poruku.':!ok.checked?'Potvrdi tekst za izgovor.':'';
}
function voices(){
const old=voice.value,rows=speaker.voices();voice.replaceChildren();
for(const v of rows)voice.add(new Option(v.name+' · '+v.language,v.name));
if(!rows.length)voice.add(new Option('Nema lokalnog glasa',''));
else voice.value=rows.find(v=>v.name===old)?.name||['bs','hr','sr'].map(l=>rows.find(v=>v.language?.startsWith(l))).find(Boolean)?.name||rows[0].name;
if(old!==voice.value){ok.checked=false;if(playing)cancelVoice()}
refresh();
}
function cancelVoice(){
 request++;if(playing)speaker.stop();playing=false;refresh();
}
msg.oninput=voice.onchange=()=>{ok.checked=false;cancelVoice()};ok.onchange=refresh;
for(const t of ['Molim vas napišite odgovor.','Treba mi pomoć.','Molim vas sačekajte.'])btn('phrases','',t,()=>{msg.value=t;msg.dispatchEvent(new Event('input',{bubbles:true}));msg.focus()});
btn('talk','','Osvježi glasove',voices);
btn('mic','transcript-show','Pokaži titlove preko ekrana',()=>{
 showingTranscript=true;dialog.setAttribute('aria-label','Titlovi');dialog.showModal();display();close.focus();
});
dialog.onclose=()=>{showingTranscript=false;big.textContent='';};
btn('talk','expression-show','Pokaži veliku poruku',()=>{if(!msg.value.trim())return msg.focus();showingTranscript=false;dialog.setAttribute('aria-label','Poruka na ekranu');big.textContent=msg.value.trim();dialog.showModal();close.focus()});
const dialogStop=btn('show-message','','Zaustavi mikrofon',()=>mic.stop());
dialogStop.hidden=true;
const close=btn('show-message','','Zatvori poruku',()=>dialog.close());
const speak=btn('talk','expression-speak','Izgovori potvrđenu poruku',async()=>{
if(playing||!ok.checked)return;
const id=++request,content=msg.value,chosen=voice.value;
playing=true;refresh();
try{
 // Short utterances avoid browser cut-offs on long messages.
 const chunks=content.match(/[\s\S]{1,160}(?:\s|$)|[\s\S]{1,160}/gu)||[];
 for(const part of chunks){
  if(request!==id||!ok.checked||msg.value!==content||chosen!==voice.value)return;
  if(part.trim())await speaker.speak(part,{approved:true,voiceName:chosen});
 }
 if(request===id)hint.textContent='Poruka je izgovorena.';
}catch(e){if(request===id)hint.textContent=e.message}
finally{if(request===id){playing=false;speak.disabled=!ok.checked||!voice.value||!msg.value.trim()}}
});
btn('talk','expression-stop','Zaustavi govor',cancelVoice);
ok.onchange=()=>ok.checked?refresh():cancelVoice();
function rescan(){
 clearTimeout(voiceTimer);let attempts=0;
 function poll(){if(!box.open||document.hidden)return;voices();if(!voice.value&&++attempts<5)voiceTimer=setTimeout(poll,500*attempts)}
 poll();
}
box.addEventListener('toggle',rescan);w.addEventListener('focus',rescan);
voices();w.speechSynthesis?.addEventListener('voiceschanged',voices);
function halt(){clearTimeout(voiceTimer);if(mic.active)mic.abort();checking++;cancelVoice();}
w.addEventListener('sense:erase',()=>{halt();$('system-speech-consent').checked=false;msg.value=text.value=big.textContent='';ok.checked=false;refresh();if(dialog.open)dialog.close()});
w.addEventListener('pagehide',halt);
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();else if(box.open){rescan();check()}});
})(globalThis);
