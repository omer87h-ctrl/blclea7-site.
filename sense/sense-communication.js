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
<input type="checkbox" id="sense-system-speech-consent" hidden><label>Titlovi<textarea id="sense-transcript" maxlength="10000" rows="4"></textarea></label>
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
const mic=w.CLEA7SenseSDK.listener({
onFinal:r=>{const v=text.value+(text.value?'\n':'')+(r.uncertain?'[Provjeri prepoznavanje] ':'')+r.text;
if(v.length<=10000)text.value=v;else{mic.abort();say('Polje je puno. Kopiraj tekst.');}},
onInterim:t=>interim.textContent=t?'Privremeno: '+t:'',
onState:({state,code})=>{
const busy=['requested','listening'].includes(state);
local.disabled=system.disabled=lang.disabled=busy;stop.disabled=!busy;
if(!busy)interim.textContent='';
if(state==='failed')system.hidden=false;
say(({requested:'Tražim mikrofon…',listening:'Titlovi su uključeni.',stopped:'Titlovi su zaustavljeni.',failed:code==='language-not-supported'?'Promijeni jezik ili odaberi sistemske titlove.':'Prepoznavanje nije uspjelo: '+code})[state]);
}});
function start(remote){
install.hidden=true;$('system-speech-consent').checked=remote;
try{mic.start({approved:true,allowSystemService:remote,preferLocal:!remote,language:lang.value})}
catch(e){say(e.message);system.hidden=false}
}
const local=btn('mic','listen-start','Uključi titlove',()=>start(false)),
system=btn('mic','listen-system','Dozvoli sistemske titlove',()=>start(true)),
stop=btn('mic','listen-stop','Zaustavi mikrofon',()=>mic.stop());
system.hidden=stop.disabled=true;
btn('mic','transcript-clear','Obriši transkript',()=>{mic.abort();text.value=''});
const API=w.SpeechRecognition||w.webkitSpeechRecognition;
async function check(){
const id=lang.value;install.hidden=true;
if(!API?.available){if(!API){local.disabled=true;say('Ovaj preglednik nema prepoznavanje govora. Možeš pisati u polje za titlove.')}return;}
try{
const state=await API.available({langs:[id],processLocally:true});
if(lang.value!==id||lang.disabled)return;
install.hidden=state!=='downloadable'||!API.install;
local.disabled=state==='unavailable'||state==='downloadable'||state==='downloading';system.hidden=!local.disabled;
say(local.disabled?'Lokalni titlovi za '+id+' nisu spremni. Promijeni jezik ili odaberi sistemske titlove.':'Lokalni titlovi su dostupni za '+id+'.');
}catch{local.disabled=false}
}
const install=btn('mic','caption-pack','Preuzmi lokalni jezik',async()=>{
const language=lang.value;install.disabled=lang.disabled=system.disabled=true;
try{if(!await API.install({langs:[language]}))throw Error()}catch{say('Jezički paket nije instaliran.')}
finally{install.disabled=lang.disabled=system.disabled=false;check()}
});
install.hidden=true;
lang.onchange=check;box.ontoggle=()=>{if(box.open){voices();if(!lang.disabled)check()}else if(mic.active)mic.abort()};
const speaker=w.CLEA7SenseSDK.speaker({onState:s=>{if(s==='speaking')hint.textContent='Izgovaram poruku…'}});
function refresh(){
speak.disabled=!ok.checked||!msg.value.trim()||!voice.value;
hint.textContent=!voice.value?'U postavkama uređaja instaliraj lokalni glas pa osvježi listu. Možeš pokazati veliku poruku.':!msg.value.trim()?'Upiši ili odaberi poruku.':!ok.checked?'Potvrdi tekst za izgovor.':'';
}
function voices(){
const old=voice.value,rows=speaker.voices();voice.replaceChildren();
for(const v of rows)voice.add(new Option(v.name+' · '+v.language,v.name));
if(!rows.length)voice.add(new Option('Nema lokalnog glasa',''));
else voice.value=rows.find(v=>v.name===old)?.name||['bs','hr','sr'].map(l=>rows.find(v=>v.language?.startsWith(l))).find(Boolean)?.name||rows[0].name;
if(old!==voice.value)ok.checked=false;
refresh();
}
msg.oninput=voice.onchange=()=>{ok.checked=false;refresh()};ok.onchange=refresh;
for(const t of ['Molim vas napišite odgovor.','Treba mi pomoć.','Molim vas sačekajte.'])btn('phrases','',t,()=>{msg.value=t;msg.dispatchEvent(new Event('input',{bubbles:true}));msg.focus()});
btn('talk','','Osvježi glasove',voices);
btn('talk','expression-show','Pokaži veliku poruku',()=>{if(!msg.value.trim())return msg.focus();big.textContent=msg.value.trim();dialog.showModal();close.focus()});
const close=btn('show-message','','Zatvori poruku',()=>dialog.close());
const speak=btn('talk','expression-speak','Izgovori potvrđenu poruku',async()=>{
try{await speaker.speak(msg.value,{approved:ok.checked,voiceName:voice.value});hint.textContent='Poruka je izgovorena.'}catch(e){hint.textContent=e.message}
});
btn('talk','expression-stop','Zaustavi govor',()=>speaker.stop());
voices();w.speechSynthesis?.addEventListener('voiceschanged',voices);
function halt(){mic.abort();speaker.stop()}
w.addEventListener('sense:erase',()=>{halt();$('system-speech-consent').checked=false;msg.value=text.value=big.textContent='';ok.checked=false;refresh();if(dialog.open)dialog.close()});
w.addEventListener('pagehide',halt);
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()});
})(globalThis);
