'use strict';
/* Original Studio conversation panel. All conversation data uses text nodes. */
(function(scope){
const root=document.getElementById('clea-chat');if(!root)return;
root.innerHTML='<div class="clea-chat-shell"><section class="clea-chat-room"><header class="clea-chat-heading"><div><p class="eyebrow">BL CLEA AI · BRZO I LOKALNO</p><h1>Razgovaraj s CLEA</h1><p>Jedan razgovor, provjereni CLEA alati i opcionalna veza s HP serverom.</p></div><span id="chat-ready" role="status">Model nije učitan</span></header><div id="chat-log" role="log" aria-label="Razgovor s CLEA" aria-live="polite" aria-relevant="additions"><article class="chat-welcome"><h2>Jedan razgovor. Sedam stvarnih odgovornosti.</h2><p>Pitaj kako rade BIL, Runtime, Studio, SDK ili sedam stubova. Model ima početno znanje o CLEA platformi; za druga područja jasno kaže da nema provjeren odgovor.</p><div class="chat-examples"><button type="button" data-chat-question="Objasni sedam stubova.">Kako radi sedam stubova?</button><button type="button" data-chat-question="Šta je BIL?">Objasni BIL</button><button type="button" data-chat-question="Kako radi CACI?">Šta pamti cache?</button><button type="button" data-chat-question="Koliko je 23 * 4?">Provjereni proračun</button></div></article></div><form id="chat-form"><label for="chat-question">Tvoje pitanje</label><textarea id="chat-question" maxlength="1200" rows="3" placeholder="Napiši poruku…"></textarea><div class="chat-composer-actions"><label for="chat-language">Jezik odgovora<select id="chat-language"><option value="bs">Bosanski</option><option value="en">English</option></select></label><button id="chat-send" type="submit" class="primary">Pošalji</button><button id="chat-stop" type="button" disabled>Zaustavi</button></div><p id="chat-status" role="status" aria-live="polite">Razgovor ostaje u ovoj sesiji. Nema automatskog treniranja na tvojim porukama.</p></form></section><aside class="clea-chat-inspector"><div class="chat-model-card"><p class="eyebrow">CLEA RUNTIME · 7</p><h2>Sedam stubova</h2><div id="chat-pillars"></div></div><div class="chat-model-card"><h2>Lokalni probni model · 20 CLEA tema</h2><p id="chat-model-info">Model je dio aplikacije. Ne biraš niti ručno instaliraš tuđe težine.</p><p class="chat-scope">Početno znanje: 20 CLEA tema. Ovo nije opći model s internetskim znanjem.</p><button id="chat-retry" type="button">Učitaj / provjeri model</button><label class="chat-cache-option"><input id="chat-cache" type="checkbox" checked> Ponovo koristi provjerene odgovore</label><button id="chat-clear-cache" type="button">Očisti razgovorni cache</button><button id="chat-clear" type="button">Obriši ovaj razgovor</button><details><summary>Stvarno izvršavanje i privatnost</summary><p>U lokalnom probnom načinu tekst poruke ne ide serveru za obradu. Ako uključiš HP servis, nove poruke i historija te sesije šalju se njemu. Datoteke lokalnog modela učitavaju se s ove stranice. Odgovor modela provjerava se prema podržanoj temi; rezervni odgovor je posebno označen. Historija je u RAM-u ove sesije. Zadržava se najnovijih 12 razmjena; ništa se ne čuva trajno.</p><p id="chat-memory"></p><ol id="chat-events"></ol></details></div></aside></div>';
const $=id=>document.getElementById(id),node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);return e;};
let busy=false,loaded=false,loading=false,disposed=false,turn=0;
const status=text=>{$('chat-status').textContent=text;};
const names=scope.CLEA7.PILLARS.map(x=>x[0]),cards=new Map();
for(const [index,name]of names.entries()){const card=node('div');card.className='chat-pillar';card.append(node('span',String(index+1)),node('strong',name),node('small','Spremno za stvarni zadatak'));$('chat-pillars').append(card);cards.set(name,card);}
function controls(){if(!$('clea-offline-help')?.checked)return;for(const id of ['chat-send','chat-question','chat-language','chat-clear-cache'])$(id).disabled=busy||loading;$('chat-stop').disabled=!busy&&!loading;$('chat-retry').disabled=busy||loading;}
function event(item){if(item.pillar==='Holo Interaction'&&item.state==='committed'&&$('clea-offline-help')?.checked)$('chat-ready').textContent='CLEA · lokalna pomoć';const card=cards.get(item.pillar);if(card){card.dataset.state=item.state;card.querySelector('small').textContent=item.detail;}const li=node('li');li.append(node('strong',item.pillar),node('span',item.detail));if(Object.keys(item.metrics||{}).length)li.append(node('code',JSON.stringify(item.metrics)));$('chat-events').prepend(li);while($('chat-events').children.length>40)$('chat-events').lastChild.remove();}
const runtime=scope.CLEA7Chat.create({onEvent:event,onLoading:progress=>{$('chat-ready').textContent='CLEA AI se priprema: '+Math.round(progress.bytes/1024)+' / '+Math.round(progress.total/1024)+' KiB';}});scope.CLEA7ChatWorkspace=runtime;
function memory(){const stats=runtime.cacheStats;$('chat-memory').textContent='Obračunati RAM cache: '+stats.memoryRetainedBytes+' / '+stats.memoryBudgetBytes+' bajtova. To nije ukupna RAM potrošnja modela ili preglednika. Trajno čuvanje razgovora je isključeno.';}
async function initialize(){
if(loaded||loading||disposed)return;loading=true;controls();
try{
const info=await runtime.initialize();if(disposed)return;loaded=true;if(!$('clea-offline-help')?.checked)return;$('chat-ready').textContent='CLEA · lokalna pomoć';
$('chat-model-info').textContent='Lokalni CLEA model · '+info.parameterCount+' parametara.';
status('');memory();
}catch(error){$('chat-ready').textContent='Model nije pokrenut';status(error.message);}
finally{loading=false;controls();}
}
function localVoices(){return typeof scope.SpeechSynthesisUtterance==='function'?(scope.speechSynthesis?.getVoices?.()||[]).filter(v=>v.localService===true):[];}
const voiceButtons=new Map();
function pickVoice(language){return localVoices().find(v=>language==='bs'?/^(bs|hr|sr)/i.test(v.lang):/^en/i.test(v.lang));}
function refreshVoices(){for(const [button,language]of voiceButtons){if(!button.isConnected){voiceButtons.delete(button);continue;}const voice=pickVoice(language);button.disabled=!voice;button.title=voice?'Govorni izlaz koristi lokalni glas uređaja.':'Na ovom uređaju nije pronađen lokalni glas za izabrani jezik.';}}
scope.speechSynthesis?.addEventListener?.('voiceschanged',refreshVoices);
function trimLog(){const rows=[...$('chat-log').querySelectorAll('.chat-message')];for(const row of rows.slice(0,Math.max(0,rows.length-24)))row.remove();refreshVoices();}
const labels={neural:'Generisao vlastiti model',bil:'Izvršio BIL Core',cache:'Ponovo korišten provjeren odgovor','grounded-fallback':'Provjerena baza · rezervni postupak',abstained:'Nema podržanog znanja','runtime-contract':'Stvarni ugovor sedam stubova'};
function answer(result,language){
const article=node('article');article.className='chat-message assistant';article.dataset.mode=result.mode;article.append(node('p','CLEA · '+labels[result.mode]),node('div',result.text));
const actions=node('div');actions.className='chat-response-actions';const speak=node('button','Pročitaj lokalnim glasom');speak.type='button';voiceButtons.set(speak,language);speak.onclick=()=>{const available=pickVoice(language);if(!available){status('Lokalni glas trenutno nije dostupan. Odgovor ostaje prikazan tekstom.');refreshVoices();return;}scope.speechSynthesis.cancel();const utterance=new scope.SpeechSynthesisUtterance(result.text);utterance.voice=available;utterance.lang=available.lang;utterance.onerror=()=>status('Govorni izlaz nije završen. Tekst odgovora je dostupan.');scope.speechSynthesis.speak(utterance);};actions.append(speak);
const detail=node('details');detail.append(node('summary','Kako je dobijen ovaj odgovor'),node('p',labels[result.mode]+'. '+(result.modelUsed?'Neuralno generisanje je stvarno izvršeno.':'Ovaj odgovor ne tvrdi da je upravo generisan modelom.')));if(result.sources?.length)detail.append(node('p','Provjereni vlasnički izvori: '+result.sources.join(', ')));detail.append(node('pre',JSON.stringify({topic:result.topic,modelFingerprint:result.modelFingerprint,validation:result.validation,metrics:result.metrics},null,2)));actions.append(detail);article.append(actions);$('chat-log').append(article);trimLog();article.scrollIntoView({block:'nearest',behavior:'instant'});return article;
}
$('chat-form').onsubmit=async e=>{e.preventDefault();if(busy||disposed)return;const question=$('chat-question').value.trim();if(!question)return;const ticket=++turn,language=$('chat-language').value;busy=true;controls();const user=node('article');user.className='chat-message user';user.append(node('p','Ti'),node('div',question));$('chat-log').append(user);trimLog();$('chat-question').value='';status('BIL provjera i lokalna obrada…');
try{const result=await runtime.ask(question,{language,cacheEnabled:$('chat-cache').checked,onToken:step=>{if(ticket===turn)status('Vlastiti model generiše: '+(step.index+1)+' tokena. Sadržaj se provjerava prije prikaza.');}});if(disposed||ticket!==turn)return;answer(result,language);status(labels[result.mode]+'. Odgovor je završen.');memory();}
catch(error){if(ticket===turn){const failed=node('article',error.name==='AbortError'?'Zadatak je zaustavljen. Prethodni razgovor je sačuvan.':error.message);failed.className='chat-message chat-error';$('chat-log').append(failed);trimLog();status(failed.textContent);}}
finally{if(ticket===turn){busy=false;controls();$('chat-question').focus();}}
};
$('chat-question').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('chat-form').requestSubmit();}};
$('chat-stop').onclick=()=>{runtime.cancel();scope.speechSynthesis?.cancel?.();$('chat-ready').textContent='Generisanje je zaustavljeno';};
$('chat-clear').onclick=async()=>{turn++;runtime.cancel();scope.speechSynthesis?.cancel?.();await runtime.clear();$('chat-log').replaceChildren();$('chat-events').replaceChildren();busy=false;controls();memory();status('Razgovor i njegov cache su obrisani. Studio projekti su sačuvani.');};
$('chat-clear-cache').onclick=async()=>{if(busy)return;await runtime.clearCache();memory();status('Razgovorni cache je očišćen. Razgovor i Studio projekti ostaju.');};
$('chat-retry').onclick=()=>initialize();
initialize();
for(const b of root.querySelectorAll('[data-chat-question]'))b.onclick=()=>{$('chat-question').value=b.dataset.chatQuestion;$('chat-question').focus();};
document.querySelector('[data-panel="clea-chat"]')?.addEventListener('click',()=>{if(document.getElementById('clea-offline-help')?.checked)initialize();});
scope.addEventListener('beforeunload',()=>{disposed=true;runtime.close();scope.speechSynthesis?.cancel?.();scope.speechSynthesis?.removeEventListener?.('voiceschanged',refreshVoices);voiceButtons.clear();},{once:true});
})(globalThis);

/* CLEA AI: one conversation entry, shared original CLEA tools.
* Historical Studio AI modules remain intact; no external service is invoked.
* This routes only explicitly supported app requests, never arbitrary source.
*/
(function(){
const $=id=>document.getElementById(id),nav=document.querySelector('[data-panel="clea-chat"]');
if(!nav||!$('chat-form'))return;
nav.textContent='CLEA AI';
for(const name of ['clea-ai','assistant']){
const button=document.querySelector('[data-panel="'+name+'"]');
if(button){button.hidden=true;button.setAttribute('aria-hidden','true');button.tabIndex=-1;}
}
const heading=document.querySelector('#clea-chat .clea-chat-heading h1');
if(heading)heading.textContent='CLEA AI';
const hint=document.querySelector('#clea-chat .chat-welcome p');
if(hint)hint.textContent='Opiši aplikaciju, postavi pitanje ili zatraži izmjenu trenutnog projekta. CLEA prikazuje prijedlog i provjeru prije primjene.';
const label=document.querySelector('label[for="chat-question"]');
if(label)label.textContent='Pitaj CLEA ili opiši aplikaciju';
const input=$('chat-question');
input.placeholder='Opiši aplikaciju ili postavi pitanje…';
const examples=document.querySelector('#clea-chat .chat-examples');
if(examples){
const sample=document.createElement('button');
sample.type='button';sample.textContent='Napravi aplikaciju';
sample.onclick=()=>{input.value='Napravi aplikaciju ';input.focus();};
examples.prepend(sample);
for(const child of examples.children)if(child!==sample&&!/BIL/.test(child.textContent))child.hidden=true;
}
const form=$('chat-form'),log=$('chat-log');
const specs=[
['stock',/^(zalihe|zaliha|zalih\w*|skladist\w*|magacin\w*|stock|inventory|warehouse)$/],
['orders',/^(nalog\w*|naloz\w*|order\w*|radne|radnih)$/],
['clients',/^(klijent\w*|kupac|kupc\w*|client\w*|customer\w*)$/],
['expenses',/^(trosk\w*|rashod\w*|expense\w*|cost\w*)$/],
['offers',/^(ponud\w*|predracun\w*|offer\w*|quote\w*)$/]
];
const filler=new Set(['mi','aplikaciju','aplikacija','aplikacije','app','aplikaciju','za','sa','s','i','te','jednostavnu','jednostavnu','jednostavnu','lokalnu','lokalna','poslovnu','poslovna','evidenciju','evidencije','evidencija','radnih','radne','moju','moj','my','an','a','the','and','for','with','local','simple','business','application','moderan','moderna','modernu','moderno','modern','lijep','lijepu','elegantan','elegantnu','elegant']);
const normalize=x=>String(x).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'dj').toLowerCase();
function parse(value){
const valueNormalized=normalize(value),words=valueNormalized.match(/[a-z0-9]+/g)||[];
const verb=words[0]||'';
if(!/^(napravi|kreiraj|izradi|create|build|make|generate|dodaj|add)$/.test(verb))return null;
const calc=words.some(w=>/^(kalkulator\w*|kalucator\w*|calculator\w*)$/.test(w));
const moduleIds=[...new Set(words.flatMap(w=>specs.filter(([id,re])=>id!=='orders'||!/^radn/.test(w)||words.some(q=>/^nalog|^naloz|^order/.test(q))).filter(([,re])=>re.test(w)).map(([id])=>id)))];
if(!calc&&!moduleIds.length)return null;
const unknown=words.slice(1).filter(w=>!filler.has(w)&&!specs.some(([,re])=>re.test(w))&&!/^(kalkulator\w*|kalucator\w*|calculator\w*)$/.test(w));
if(unknown.length||calc&&moduleIds.length)return {kind:'unsupported',reason:'Zahtjev sadrži dodatne ili nepodržane funkcije: '+(unknown.join(', ')||'kombinacija kalkulatora i evidencija')+'. CLEA neće tiho preskočiti dio zahtjeva.'};
if(verb==='dodaj'||verb==='add')return {kind:'unsupported',reason:'Izmjena postojećeg projekta kroz razgovor još nije podržana. Trenutni projekt neće biti zamijenjen.'};
return calc?{kind:'calculator'}:{kind:'business',modules:moduleIds};
}
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);return n;}
function message(author,content){
const article=node('article');article.className='chat-message '+(author==='Ti'?'user':'assistant');
article.append(node('p',author),node('div',content));log.append(article);
for(const row of [...log.querySelectorAll('.chat-message')].slice(0,-24))row.remove();
article.scrollIntoView({block:'nearest',behavior:'instant'});return article;
}
let toolBusy=false;
const status=x=>{$('chat-status').textContent=x;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function trace(label,detail){
const list=$('chat-events');if(!list)return;
const li=node('li');li.append(node('strong',label),node('span',detail));list.prepend(li);
while(list.children.length>40)list.lastElementChild.remove();
}
function saveJSON(project){
const blob=new Blob([JSON.stringify(project,null,2)],{type:'application/json'});
const url=URL.createObjectURL(blob),a=node('a');
a.href=url;a.download='clea-projekt.clea7';document.body.append(a);a.click();a.remove();
setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function calculator(output){
if(!globalThis.CLEA7LocalAIWorkspace)throw Error('BIL provjereni generator nije učitan.');
const prompt=$('clea-ai-request');
prompt.value='Create a simple calculator application.';
prompt.dispatchEvent(new Event('input',{bubbles:true}));
$('clea-ai-generate').click();
for(let i=0;i<180;i++){
await sleep(100);
const w=globalThis.CLEA7LocalAIWorkspace;
if(!w.busy){
const proposal=w.proposal;
if(!proposal?.validation?.passed)throw Error($('clea-ai-status').textContent||'BIL prijedlog nije potvrđen.');
trace('Expansion Q','BIL izvor je generisan i provjeren kroz izvorni kompajler i Runtime.');
const note=node('p','BIL kalkulator je stvarno provjeren. Pregledaj izvor prije primjene.');
const details=node('details');details.append(node('summary','Izvor aplikacije'),node('pre',proposal.source));
const button=node('button','Pregledao sam — primijeni u Studiju');button.type='button';
button.onclick=async()=>{
if(!confirm('Primijeniti ovaj provjereni BIL prijedlog na trenutni Studio projekt?'))return;
const checked=$('clea-ai-reviewed');checked.checked=true;checked.dispatchEvent(new Event('change',{bubbles:true}));
if($('clea-ai-apply').disabled){status('Prijedlog više nije spreman; ponovi zahtjev.');return;}
$('clea-ai-apply').click();button.disabled=true;
for(let n=0;n<180&&globalThis.CLEA7LocalAIWorkspace.busy;n++)await sleep(100);
status($('clea-ai-status').textContent);
};
output.append(note,details,button);status('BIL prijedlog spreman za pregled.');return;
}
}
throw Error('BIL provjera nije završena u ograničenom vremenu.');
}
async function business(output,ids){
const API=globalThis.CLEA7Business,F=globalThis.CLEA7Format,studio=globalThis.CLEA7Workbench;
if(!API?.modules||!API?.create||!F?.validate||!studio)throw Error('CLEA Studio ili poslovni generator nisu učitani.');
const defs=API.modules(),selected=ids.map(id=>defs.find(m=>m.id===id));
if(selected.some(x=>!x))throw Error('Nedostaje provjereni CLEA modul.');
trace('Link Bridge Elite','Zahtjev je povezan s izvornim CLEA poslovnim modulima.');
const app=F.validate(API.create({name:'Moja CLEA aplikacija',company:'Moja CLEA aplikacija',modules:selected}));
trace('Expansion Q','Generator je napravio '+app.screens.length+' ekrana i '+Object.keys(app.flows).length+' izvršnih tokova.');
trace('Adaptive Recovery','CLEA Format je potvrdio projektnu strukturu.');
const summary=node('p','Prijedlog: '+selected.map(m=>m.title).join(', ')+'. '+app.screens.length+' ekrana; lokalni podaci. Projekt još nije promijenjen.');
const details=node('details');details.append(node('summary','Pregled strukture aplikacije'),node('pre',JSON.stringify({screens:app.screens.map(s=>({id:s.id,name:s.name})),tables:app.tables,flows:Object.keys(app.flows)},null,2)));
const download=node('button','Preuzmi prijedlog');download.type='button';download.onclick=()=>saveJSON(app);
const apply=node('button','Otvori u Studiju i testiraj');apply.type='button';
apply.onclick=async()=>{
if(!confirm('Ovo zamjenjuje trenutni projekt u Studiju. Ako imaš nespremljen rad, prvo ga sačuvaj ili preuzmi kopiju. Nastaviti?'))return;
try{
const checked=F.validate(app);
studio.open(checked);
apply.disabled=true;
const test=document.querySelector('[data-panel="test"]');test?.click();
await studio.run();
trace('Holo Interaction','Stvarni CLEA Runtime pokrenuo je pregled aplikacije.');
status('Aplikacija je pokrenuta. U kartici „Pokreni i testiraj“ probaj evidencije.');
}catch(error){status('Runtime nije završio pokretanje: '+error.message);}
};
output.append(summary,details,download,apply);
status('Aplikacija je pripremljena. Pregledaj prije primjene.');
}
globalThis.CLEA7ChatTools=Object.freeze({canCreateCalculator:question=>parse(question)?.kind==='calculator',canHandle:question=>Boolean(parse(question)),get busy(){return toolBusy;},async run(){
const question=input.value.trim(),intent=parse(question);
if(!intent||toolBusy||!question)return false;
message('Ti',question);input.value='';
const answer=message('CLEA · provjereni alat','Pripremam provjereni prijedlog.');
const content=answer.querySelector('div');
toolBusy=true;$('chat-send').disabled=true;status('CLEA AI provjerava zahtjev lokalno…');
try{
trace('Core AI Manager','Prepoznat je podržan zadatak, izvan slobodnog razgovora.');
content.textContent='';
if(intent.kind==='unsupported'){
content.textContent=intent.reason;trace('Fallback Executor','Nepodržan zahtjev je odbijen bez promjene projekta.');status(intent.reason);
}else if(intent.kind==='calculator'){await calculator(content);}
else await business(content,intent.modules);
}catch(error){content.textContent=error.message;trace('Fallback Executor','Zadatak nije primijenjen: '+error.message);status(error.message);}
finally{toolBusy=false;$('chat-send').disabled=false;}
return true;
}});
})();


/* One BL CLEA AI conversation: shared HP transport and an explicit local option.
* Existing typed CLEA tools above keep their review/validation path.
*/
(function(){
const node=(tag,text)=>{const element=document.createElement(tag);if(text!==undefined)element.textContent=String(text);return element;};
const root=document.getElementById('clea-chat'),form=document.getElementById('chat-form');
if(!root||!form||!globalThis.CLEA7AI)return;
const applicationWindowURL=new URL('../app-window.html',document.currentScript?.src||new URL('chat/ui.js',location.href)).href;
const ownerPublicHost=location.origin==='https://clea7.brzoilokalno.com',publicAudience=ownerPublicHost||new URL(location.href).searchParams.get('audience')==='public';
const offlineSubmit=form.onsubmit;form.onsubmit=null;
const input=document.getElementById('chat-question'),submit=document.getElementById('chat-send');
const status=document.getElementById('chat-status'),log=document.getElementById('chat-log');
const controls=document.createElement('div');controls.className='chat-local-model-controls chat-model-card';
const connectButton=document.createElement('button');connectButton.id='clea-connect-model';connectButton.type='button';connectButton.textContent='Poveži CLEA AI';
const connectionTitle=document.createElement('h2');connectionTitle.textContent='Model i veza';
const publicLabel=document.createElement('label'),publicCheck=document.createElement('input');publicCheck.type='checkbox';publicCheck.id='clea-public-model-opt-in';publicCheck.disabled=true;
publicLabel.append(publicCheck,document.createTextNode(' Razgovaraj s BL CLEA AI na HP serveru'));
const note=document.createElement('p');note.textContent='U ovom načinu šalju se samo tvoje nove poruke i do četiri prethodne razmjene iz iste sesije. Projekt i CV se ne šalju. Nema automatskog pamćenja ili treniranja.';
const advanced=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Postavke veze i privatnost';
const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.id='clea-local-model-opt-in';
label.append(check,document.createTextNode(' Koristi servis na ovom uređaju (127.0.0.1)'));advanced.append(summary,label);
const notice=document.createElement('a');notice.href=new URL('model-licence.html',new URL('../../../',document.currentScript.src)).href;notice.textContent='Porijeklo jezičke komponente i licence';notice.target='_blank';notice.rel='noopener noreferrer';
const feedback=document.createElement('p');feedback.id='clea-local-model-status';feedback.setAttribute('role','status');feedback.textContent='Provjeravam konfiguraciju javnog povezivanja…';
const mount=document.createElement('div');mount.className='clea-access-challenge';mount.hidden=true;
advanced.append(publicLabel,note,notice);controls.append(connectionTitle,connectButton,feedback,advanced,mount);
const inspector=root.querySelector('.clea-chat-inspector'),oldCard=document.getElementById('chat-model-info').closest('.chat-model-card'),pillars=root.querySelector('#chat-pillars').closest('.chat-model-card');
const runtimeDetails=document.createElement('details'),runtimeSummary=document.createElement('summary');runtimeDetails.id='clea-execution-details';runtimeSummary.textContent='Plan i izvršavanje';runtimeDetails.append(runtimeSummary,pillars);inspector.append(runtimeDetails);
const helpDetails=document.createElement('details'),helpSummary=document.createElement('summary');helpDetails.id='clea-offline-options';helpSummary.textContent='Offline pomoć za CLEA';
let prefersOffline=false,publicRouting=false,contextEpoch=0;
const helpLabel=document.createElement('label'),offlineHelp=document.createElement('input');offlineHelp.type='checkbox';offlineHelp.id='clea-offline-help';helpLabel.append(offlineHelp,document.createTextNode(' Uključi ograničenu pomoć bez povezanog AI servisa'));
oldCard.querySelector('h2').textContent='Pomoć o CLEA';helpDetails.append(helpSummary,helpLabel,oldCard);inspector.append(helpDetails);inspector.prepend(controls);
document.querySelector('.clea-chat-heading').append(connectButton);
const settings=document.createElement('details'),settingsSummary=document.createElement('summary');settings.id='clea-ai-settings';settingsSummary.textContent='Veza, privatnost i dodatna pomoć';settings.append(settingsSummary,inspector);root.querySelector('.clea-chat-shell').append(settings);
document.querySelector('.clea-chat-heading>div>p:last-child').textContent='Razgovor, izrada i izmjena aplikacije na jednom mjestu.';
document.getElementById('chat-ready').textContent='Provjeravam dostupnost…';submit.disabled=false;
if(publicAudience){
document.body.dataset.cleaAudience='public';label.hidden=true;publicLabel.hidden=true;
connectButton.textContent='Provjeri dostupnost';
document.querySelector('.clea-chat-heading h1').textContent='CLEA AI';
document.querySelector('.clea-chat-heading>div>p:last-child').textContent='';
note.textContent='Javni CLEA servis obrađuje poruke i odobrene izvore. Za vremensku prognozu, novosti i dokumentaciju može poslati javni pojam vanjskom izvoru.';
}
const clear=document.getElementById('chat-clear');clear.textContent='Novi razgovor';form.querySelector('.chat-composer-actions').append(clear);
if(publicAudience){
const heading=document.querySelector('.clea-chat-heading');
heading.append(clear);
clear.title=clear.textContent;
connectButton.title=connectButton.textContent;
input.placeholder='Pitaj CLEA ili opiši šta želiš napraviti…';
input.rows=1;
input.after(submit);
for(const control of [clear,connectButton,submit,document.getElementById('chat-stop')]){
control.setAttribute('aria-label',control.textContent);control.title=control.textContent;
}
}
const client=CLEA7AI.create({challengeMount:mount,onStatus:text=>{feedback.textContent=text;status.textContent=text;}});
// Never infer prompts from touch or app values.
document.addEventListener('clea:sense-explain',event=>{
if(input.value.trim()||loading){event.detail.refusal='Sačuvaj trenutno pitanje ili sačekaj odgovor prije otvaranja novog pitanja.';return;}
let question;try{question=globalThis.CLEA7SenseNavigation.controlQuestion(event.detail);}catch{return;}
event.preventDefault();queueMicrotask(()=>{
document.querySelector('[data-panel="clea-chat"]')?.click();taskMode.value='chat';input.value=question;input.focus();
feedback.textContent=status.textContent='Opis kontrole je spreman za pregled. Podaci iz polja nisu uključeni. Odaberi Pošalji kada želiš odgovor povezanog modela.';
});
});
let spokenReply='',speechGeneration=0,speakingReply=false,replySpeaker=null;
const readReply=document.createElement('button');readReply.type='button';readReply.id='clea-chat-read-reply';readReply.textContent='Pročitaj odgovor';readReply.disabled=true;form.querySelector('.chat-composer-actions').append(readReply);
const autoSpeechLabel=document.createElement('label'),autoSpeech=document.createElement('input');autoSpeech.type='checkbox';autoSpeech.id='clea-chat-speak-replies';autoSpeechLabel.append(autoSpeech,document.createTextNode(' Izgovori završene AI odgovore lokalnim glasom'));controls.append(autoSpeechLabel);
function stopReplySpeech(){speechGeneration++;replySpeaker?.stop();speakingReply=false;readReply.textContent='Pročitaj odgovor';}
async function speakReply(){
stopReplySpeech();if(!spokenReply)return;const generation=speechGeneration;
replySpeaker=replySpeaker||globalThis.CLEA7SenseSDK?.speaker?.();
const voices=replySpeaker?.voices()||[],voice=voices.find(v=>/^(bs|hr|sr)(-|$)/i.test(v.language))||voices[0];
if(!voice){status.textContent='Uređaj trenutno ne nudi potvrđen lokalni glas. Odgovor ostaje tekstom i dostupan je sistemskom čitaču ekrana.';return;}
speakingReply=true;readReply.textContent='Zaustavi čitanje';
const chunks=spokenReply.match(/[\s\S]{1,2800}(?:\s|$)|[\s\S]{1,2800}/g)||[];
try{for(const chunk of chunks){if(generation!==speechGeneration)return;await replySpeaker.speak(chunk,{approved:true,voiceName:voice.name});}}
catch(error){if(error.code!=='Cancelled')status.textContent=error.message;}
finally{if(generation===speechGeneration){speakingReply=false;readReply.textContent='Pročitaj odgovor';}}
}
readReply.onclick=()=>speakingReply?stopReplySpeech():speakReply();autoSpeech.onchange=()=>{if(!autoSpeech.checked)stopReplySpeech();};
const taskLabel=document.createElement('label'),taskMode=document.createElement('select');taskMode.id='clea-ai-task-mode';
for(const [value,text] of [['auto','Automatski: razgovor ili nova aplikacija'],['chat','Razgovor'],['web','Pretraži web · upit se šalje javnim izvorima'],['forum','TECH pomoć · pripremi nacrt odgovora'],['create','Napravi novu aplikaciju'],['change','Izmijeni trenutnu BIL aplikaciju'],['tools','Studio i Draw · zajednički alati'],['examples','Primjeri · unaprijed pripremljene aplikacije']]){const option=document.createElement('option');option.value=value;option.textContent=text;taskMode.append(option);}taskLabel.append(document.createTextNode('Šta želiš uraditi?'),taskMode);const initialTask=new URL(location.href).searchParams.get('task');if(['forum','web'].includes(initialTask))taskMode.value=initialTask;form.insertBefore(taskLabel,form.firstChild);
addEventListener('clea:studio-ready',()=>{submit.disabled=false;});
const sourceLabel=document.createElement('label'),sourceApproved=document.createElement('input');sourceApproved.type='checkbox';sourceApproved.id='clea-ai-source-approved';sourceLabel.hidden=true;sourceLabel.append(sourceApproved,document.createTextNode(' Odobravam slanje BIL izvora ili strukture ovog projekta svom povezanom modelu radi tražene izmjene. Podaci pokrenute aplikacije se ne šalju.'));taskLabel.after(sourceLabel);
if(publicAudience){
controls.append(taskLabel,sourceLabel,document.querySelector('label[for="chat-language"]'));
const welcome=document.querySelector('.chat-welcome');welcome.querySelector('h2').textContent='Šta želiš napraviti?';welcome.querySelector('p').textContent='Postavi pitanje ili opiši aplikaciju.';
const prompts=[['Nova stranica','Napravi stranicu'],['Igrač i vrata','Napravi igrača i vrata koja se otvaraju kad se približi'],['Sense CV','Napravi CV'],['Razgovor','Zdravo']];
[...welcome.querySelectorAll('.chat-examples button[data-chat-question]')].slice(0,4).forEach((button,index)=>{button.textContent=prompts[index][0];button.dataset.chatQuestion=prompts[index][1];});
const clean=welcome;
clear.addEventListener('click',()=>setTimeout(()=>{
if(!log.querySelector('.chat-welcome'))log.prepend(clean);
}));
autoSpeech.checked=false;
}
let approvedSource=null;sourceApproved.onchange=()=>{try{approvedSource=sourceApproved.checked&&globalThis.CLEA7Workbench?CLEA7.stable(CLEA7Workbench.snapshot()):null;}catch{approvedSource=null;sourceApproved.checked=false;}};
const techMonitor=document.createElement('button');techMonitor.type='button';techMonitor.id='clea-tech-monitor';techMonitor.textContent='Provjeri službene TECH novosti';techMonitor.hidden=true;taskLabel.append(techMonitor);
techMonitor.onclick=async()=>{
if(loading||!globalThis.CLEA7ForumAI)return;loading=true;techMonitor.disabled=true;submit.disabled=true;const controller=new AbortController();authorController=controller;document.getElementById('chat-stop').disabled=false;
const output=message('CLEA · TECH urednička provjera','Provjeravam službene izvore i postojeću TECH arhivu. Ne šaljem razgovor ili projekt.');
try{const report=await CLEA7ForumAI.monitor({signal:controller.signal});output.replaceChildren();output.append(node('p',(report.cached?'Sačuvana provjera (najviše12 sati). ':'')+report.candidates.length+' novih kandidata · '+report.duplicates.length+' ranije obrađenih · '+report.outsideWindow.length+' starijih izdanja. '+report.deduplicationScope));
for(const item of report.candidates){const row=node('section');row.append(node('h3',item.title),node('p',item.whatIsNew+' '+item.importance),node('p','Datum objave: '+item.publishedAt+'. Datum događaja nije nezavisno potvrđen.'),node('p',item.availability));const link=node('a','Službena objava i preuzimanje');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';row.append(link);output.append(row);}
for(const issue of report.errors)output.append(node('p',issue.source+': '+issue.message));
const save=node('button','Preuzmi urednički izvještaj');save.type='button';save.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=node('a');a.href=url;a.download='clea-tech-urednicki-pregled.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
const portal=node('a','Otvori postojeći TECH urednik');portal.href='https://tech.brzoilokalno.com/studio.html';portal.target='_blank';portal.rel='noopener noreferrer';output.append(node('p','Prijedlozi za pregled. Ništa nije objavljeno. Nema automatskog slanja poruka.'),save,portal);feedback.textContent='TECH provjera završena · izvori i duplikati su prikazani.';
}catch(error){output.textContent='TECH provjera nije završena: '+error.message;}finally{authorController=null;loading=false;techMonitor.disabled=false;submit.disabled=false;document.getElementById('chat-stop').disabled=true;}
};
const elC=id=>document.getElementById('chat-'+id);
function requestedTask(question){
if(taskMode.value!=='auto')return taskMode.value;
const route=globalThis.CLEA7PublicBrain?.classify(question,Boolean(globalThis.CLEA7Workbench?.project?.bil||mobileDraft),lastAppIntent);if(route)return route;
const words=question.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),prefix=/^(?:clea[,!:]?\s*)?(?:napravi|kreiraj|izradi|create|build|make|generate|dodaj|add|promijeni|uredi|prilagodi|poboljsaj|change|edit|redesign)\b/;
if(!prefix.test(words))return /^(rokovnik|planer|kalendar|dnevnik|todo|to-do|notes|notepad|biljeznica)$/.test(words.trim())?'create':'chat';
const app=words.search(/\b(?:aplikacija|aplikaciju|app|application|igru|game|program)\b/),component=words.search(/\b(?:prostor|space|ekran|screen|dugme|button|raspored|layout|interfejs|interface|oblik|shape|vektor|vector)[a-z]*\b/);
if(/^(?:clea[,!:]?\s*)?(?:dodaj|add|promijeni|uredi|prilagodi|poboljsaj|change|edit|redesign)\b/.test(words)&&(app>=0||component>=0))return globalThis.CLEA7Workbench?.project?.bil?'change':'create';
if(app>=0&&(component<0||app<component))return 'create';
if(component>=0)return globalThis.CLEA7Workbench?.project?.bil?'change':'create';
return 'chat';
}

taskMode.onchange=()=>{techMonitor.hidden=taskMode.value!=='forum';sourceLabel.hidden=!['change','tools'].includes(taskMode.value);if(sourceLabel.hidden)sourceApproved.checked=false;};
if(globalThis.CLEA7Workbench)submit.disabled=false;
let authorController=null;const proposalTests=new WeakMap();let studioIntent={selected:null,screen:null};
const publicBetaEndpoint='https://voting-crafty-protegee.ngrok-free.dev';let publicProgress=null,publicNativeTools=false;
async function publicBetaAuthor(intent,{authoring,signal}){
const onStatus=message=>{feedback.textContent=message;status.textContent=message;if(publicProgress)publicProgress.textContent=message;};
if(authoring.representation==='plan')return CLEA7PublicPlan.requestText(intent,{authoring,signal,onStatus});
return CLEA7PublicStudioAgent.generate(intent,{signal,onStatus});
}
const publicAuthor=globalThis.CLEA7AppAuthoring?.create({generate:publicBetaAuthor,attempts:2,onEvent:event=>{if(event.phase==='model')feedback.textContent='CLEA sastavlja aplikaciju · pokušaj '+event.attempt;if(event.phase==='repair')feedback.textContent='BIL kompajler traži ispravku · '+event.diagnostic;if(event.phase==='verification')feedback.textContent='Kompajler i Runtime provjeravaju stvarnu aplikaciju…';}});
const publicToolAuthor=globalThis.CLEA7AppAuthoring?.create({generate:(intent,options)=>CLEA7PublicBrain.generateTools(intent,{...options,structured:publicNativeTools,onStatus:message=>{feedback.textContent=message;status.textContent=message;if(publicProgress)publicProgress.textContent=message;}}),attempts:3,onEvent:event=>{feedback.textContent=event.phase==='repair'?'Studio kompajler traži popravku · '+event.diagnostic:'CLEA AI koristi registrovane Studio alate · '+event.phase;if(publicProgress)publicProgress.textContent=feedback.textContent;}});
const draftPrefix='clea.public-build.v1.';
const draftFormat='clea7.device-build-draft/1';
let activeDraft=null;
const draftLabel=node('label'),keepDraft=node('input'),draftRows=node('div');
keepDraft.type='checkbox';
keepDraft.id='clea-save-build-progress';
draftLabel.append(keepDraft,document.createTextNode(' Čuvaj faze izrade u ovom profilu preglednika'));
draftLabel.hidden=true;
draftRows.setAttribute('aria-label','Sačuvane izrade');
if(ownerPublicHost)controls.append(draftLabel,draftRows);
function refreshBuildDrafts(){
draftRows.replaceChildren();
try{
for(let i=0;i<localStorage.length;i++){
const key=localStorage.key(i);
if(!key?.startsWith(draftPrefix))continue;
const raw=localStorage.getItem(key);
if(!raw||raw.length>56000)continue;
let row;
try{row=JSON.parse(raw);}catch{continue;}
if(row.format!==draftFormat||typeof row.intent!=='string'||row.intent.length>1200||
typeof row.capsule!=='string'||row.capsule.length>48065||!/^[a-f0-9]{64}$/.test(row.client)||
key!==draftPrefix+row.client)continue;
const item=node('div'),name=node('span',row.intent.slice(0,100)),resume=node('button','Nastavi izradu'),remove=node('button','Obriši nacrt');
resume.type=remove.type='button';
resume.onclick=()=>{if(!loading)publicCreate(row.intent,'create',row.intent,row);};
remove.onclick=()=>{if(activeDraft?.client===row.client)return;localStorage.removeItem(key);refreshBuildDrafts();};
item.append(name,resume,remove);draftRows.append(item);
}
}catch{draftLabel.hidden=true;}
}
if(ownerPublicHost)refreshBuildDrafts();
function checkpointReceived(capsule){
if(!activeDraft)return;
try{
localStorage.setItem(draftPrefix+activeDraft.client,JSON.stringify({...activeDraft,capsule}));
activeDraft.capsule=capsule;
refreshBuildDrafts();
}catch{feedback.textContent='Preglednik nije uspio sačuvati napredak izrade.';}
}
const publicExecutionAuthor=globalThis.CLEA7AppAuthoring?.create({generate:(intent,options)=>CLEA7PublicPlan.requestText(intent,{...options,authoring:{...options.authoring,...(activeDraft?{draft:{client:activeDraft.client,...(activeDraft.capsule?{capsule:activeDraft.capsule}:{})}}:{})},onCheckpoint:checkpointReceived,onStatus:message=>{feedback.textContent=message;status.textContent=message;if(publicProgress)publicProgress.textContent=message;}}),attempts:1,onEvent:event=>{if(event.phase==='verification'){feedback.textContent='Projekat je izvršen. Provjeravam ga i u ovom Studiju…';if(publicProgress)publicProgress.textContent=feedback.textContent;}}});
async function publicCreate(question,mode='create',intent=question,resumeDraft=null){
if(loading)return;closeAIPreview();
if(!publicExecutionAuthor){feedback.textContent='CLEA izvršni operator nije učitan.';return;}
if(mode==='change'&&!globalThis.CLEA7Workbench&&!mobileDraft){feedback.textContent='Izaberi postojeći projekt za izmjenu.';return;}
loading=true;submit.disabled=false;submit.textContent='Pošalji';elC('stop').disabled=false;authorController=new AbortController();input.value='';
const body=message('CLEA AI','Pripremam projekt…');const progress=document.createElement('p');progress.setAttribute('role','status');body.append(progress);publicProgress=progress;
try{
const project=globalThis.CLEA7Workbench?.snapshot?.()||null,selected=mode==='change'?globalThis.CLEA7StudioTests?.activeChecks():null,continuing=mode==='change'&&!project&&mobileDraft;
let proposal=null;
if(mode==='create'&&!resumeDraft&&intent===question&&!webCheck.checked&&globalThis.CLEA7SynthesisStudent?.parse(intent)){
proposal=await CLEA7SynthesisStudent.propose(intent,project,authorController.signal);
if(!proposal&&CLEA7SynthesisStudent.parse(intent).type==='tool')throw Error('Nisam potvrdila pravilo. Navedi različite ulaze i rezultate, uključujući jedan za provjeru.');
if(authorController.signal.aborted||interrupting)throw Error('Izrada je zaustavljena.');
if(!proposal&&(prefersOffline||!ownerPublicHost))throw Error('Za ovaj zahtjev je potrebna mrežna izrada.');
}
if(!proposal&&mode==='create'&&!resumeDraft&&(CLEA7PublicBrain.vectorIntent(intent)||(intent===question||intent===CLEA7PublicBrain.imageRequest(question))&&canPlanHere(intent))){
const propose=CLEA7PublicBrain.vectorIntent(intent)?CLEA7PublicBrain.proposeVector:CLEA7PublicBrain.proposeCompact;
proposal=await propose(intent,project,authorController.signal,async(q,h,signal)=>!prefersOffline&&await hybridAnswer(q,h,signal,planConsent)||devicePlan(q,signal),
text=>{feedback.textContent=text;status.textContent=text;progress.textContent=text;});
if(authorController.signal.aborted||interrupting)throw Error('Izrada je zaustavljena.');
}
if(!proposal){
if(CLEA7PublicBrain.vectorIntent(intent)&&!betaState.ready&&Date.now()-betaState.checkedAt<15000&&!canPlanHere(intent)&&!planConsent.checked&&!prefersOffline)throw Error('Za ovaj crtež u postavkama veze odobri slanje opisa na Cloudflare AI ili pokušaj kad HP bude dostupan.');
if(prefersOffline)throw Error('Lokalna provjera nije uspjela. Opis ostaje na uređaju.');
const health=await betaHealth(!betaState.ready).catch(()=>{
if(CLEA7PublicBrain.vectorIntent(intent))throw Error(globalThis.CLEAIntent?.failure(planConsent.checked,quotaUntil)||'Draw trenutno nije dostupan.');
throw Error('Nije uspjela mrežna izrada. Za lokalnu aplikaciju navedi početne vrijednosti i radnju svakog dugmeta. Opis je sačuvan u polju.')});
elC('ready').textContent=betaCapabilityLabel(health);
if(health.streaming!==true)throw Error('Prijenos odgovora trenutno nije dostupan.');
publicNativeTools=health.studioTools==='clea7.studio-tools/1';
if(continuing&&!mobileDraftApproval)throw Error('Odobri slanje BIL nacrta za nastavak razvoja.');
if(mode==='change'&&!continuing&&(!project?.bil||!sourceApproved.checked||approvedSource!==CLEA7.stable(project))){sourceApproved.checked=false;approvedSource=null;throw Error('Odobri trenutni BIL izvor za traženu izmjenu. Projekt nije poslan.');}
if(health.executionEngine!=='clea7.executed-creation/1'||mode==='change'&&health.executionEditing!=='clea7.executed-creation/1')throw Error('Javni servis još nema aktivan izvršni postupak za ovu radnju. Projekt nije promijenjen.');
if(mode==='create'&&!resumeDraft&&webCheck.checked){
if(health.executionResearch!=='clea7.public-research/1')throw Error('Istraživanje trenutno nije dostupno.');
if(!/;\s*(?:istraži internet|istrazi internet|research web)\s*:/i.test(intent))intent+='; istraži internet: '+(webQuery.value.trim()||'automatski');
}
if(resumeDraft&&health.executionDrafts!==draftFormat)throw Error('Aktivni Runtime još ne podržava nastavak ove izrade.');
if(mode==='create'&&health.executionDrafts===draftFormat&&(keepDraft.checked||resumeDraft)){
const client=resumeDraft?.client||Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
activeDraft=resumeDraft||{format:draftFormat,client,intent};
}
proposal=continuing?await publicExecutionAuthor.continueDraft(mobileDraft,intent,{sourceApproved:mobileDraftApproval,signal:authorController.signal,representation:'engine'}):await publicExecutionAuthor.propose(intent,{project,mode,sourceApproved:mode==='change'&&sourceApproved.checked,checks:selected?.checks||[],signal:authorController.signal,representation:'engine'});
}
if(interrupting||authorController.signal.aborted)throw Error('Izrada je zaustavljena.');
if(!project){mobileDraft=proposal;mobileDraftApproval=false;}
if(selected)proposalTests.set(proposal,selected.signature);if(mode==='create')lastAppIntent=intent;
betaMemory.add(question,'Studio prijedlog: '+proposal.application.name+' · '+proposal.application.bil.ir.ui.screens.length+' ekrana. Kompajler i Runtime provjerili prijedlog; primjena čeka potvrdu.',persistence.checked);
body.parentElement.dataset.mode=proposal.previewOnly?'draw':'bil';
proposalUI(body,proposal);
if(activeDraft&&!proposal.previewOnly){try{localStorage.removeItem(draftPrefix+activeDraft.client);}catch{}refreshBuildDrafts();}
feedback.textContent=proposal.previewOnly?'Nacrt možeš otvoriti i uređivati. Izgled još nije potvrđen.':'Projekat je prošao lokalnu provjeru. Pregledaj ga prije primjene.';
if(proposal.toolSaved!==undefined)feedback.textContent+=proposal.toolSaved?' Alat je sačuvan u ovoj kartici.':' Alat nije sačuvan. Provjeri naziv i prostor za spremanje.';
status.textContent=feedback.textContent;taskMode.value='auto';taskMode.onchange();
}catch(error){body.textContent=error.name==='TypeError'&&/fetch|network/i.test(error.message)?'Veza s AI servisom je prekinuta.':String(error.message).replace(/Napredak i zahtjev ostaju sačuvani\. (?=Za ovaj zahtjev nema sačuvane faze)/,'');if(error.trace||error.attempts){const detail=document.createElement('details'),title=document.createElement('summary'),pre=document.createElement('pre');title.textContent='Prikaži dijagnostiku izrade';pre.textContent=JSON.stringify(error.trace||error.attempts,null,2);detail.append(title,pre);body.append(detail);}if(!interrupting&&!input.value&&!queuedQuestion)input.value=question;feedback.textContent=activeDraft?.capsule?'Izradu možeš nastaviti iz sačuvane faze na ovom uređaju.':'Izrada nije završena. Opis je vraćen u polje za poruku.';body.parentElement.dataset.mode='interrupted';
if(!interrupting&&mode==='create'&&!resumeDraft)offerPlan(body,question,intent);status.textContent=feedback.textContent;body.parentElement.scrollIntoView({block:'nearest'});}
finally{activeDraft=null;publicProgress=null;authorController=null;loading=false;submit.disabled=false;submit.textContent='Pošalji';elC('stop').disabled=true;drainQueued();}
}
const author=globalThis.CLEA7AppAuthoring?.create({generate:(intent,options)=>client.ask(intent,{authoring:options.authoring,onDelta:options.onDelta,language:elC('language').value}),onEvent:event=>{if(event.phase==='model')feedback.textContent='Model sastavlja BIL aplikaciju · pokušaj '+event.attempt+'.';if(event.phase==='repair')feedback.textContent='Kompajler je odbio prijedlog. Model dobija stvarnu dijagnostiku za ispravku.';if(event.phase==='runtime'&&event.event.pillar){const list=elC('events'),li=document.createElement('li');li.textContent=event.event.pillar+' · '+event.event.state;list.prepend(li);while(list.children.length>40)list.lastElementChild.remove();}}});
function downloadSource(source){const url=URL.createObjectURL(new Blob([source],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='moja-clea-aplikacija.bil';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
let aiPreview=null,trial=null;
function closeAIPreview(){if(aiPreview){const ticket=aiPreview;aiPreview=null;ticket.engine?.close();if(ticket.host.open)ticket.host.close();ticket.host.remove();if(ticket.previousFocus?.isConnected)ticket.previousFocus.focus({preventScroll:true});}}
async function showAIPreview(proposal){
closeAIPreview();
const mobile=matchMedia('(max-width:600px)').matches;
const host=document.createElement(mobile?'dialog':'section'),header=document.createElement('h2'),note=document.createElement('p'),surface=document.createElement('div'),close=document.createElement('button');
host.className='panel ai-app-preview';host.dataset.aiAppPreview='true';host.setAttribute('aria-label','Pregled aplikacije: '+proposal.application.name);surface.className='ai-preview-surface';header.textContent=(proposal.previewOnly?'Vizuelno neprovjereno · ':'')+proposal.application.name;note.textContent='Interaktivni pregled · privremeni podaci · postojeći projekt nije promijenjen.';
close.type='button';close.textContent='Zatvori pregled';close.onclick=closeAIPreview;
const previousFocus=document.activeElement;host.append(header,note,close,surface);if(mobile)document.body.append(host);else form.after(host);
const ticket={host,engine:null,previousFocus};aiPreview=ticket;if(mobile){host.addEventListener('cancel',event=>{event.preventDefault();closeAIPreview();});host.addEventListener('close',()=>{if(aiPreview===ticket)closeAIPreview();});host.showModal();}
try{
const candidate=new CLEA7Engine.Engine(proposal.application,{vault:new CLEA7.MemoryVault(),reality:'SHADOW',modules:null,cacheEnabled:false,notify:message=>{note.textContent=message;},render:engine=>{if(aiPreview===ticket&&!engine.closed)CLEA7Engine.mount(surface,engine);}});
ticket.engine=candidate;await candidate.open();
if(aiPreview!==ticket){candidate.close();return;}
CLEA7Engine.mount(surface,candidate);if(mobile)host.scrollTop=0;else host.scrollIntoView({block:'nearest'});
}catch(error){ticket.engine?.close();if(aiPreview===ticket)note.textContent='Pregled nije pokrenut: '+error.message;}
}
function storeReleaseControls(proposal,result){
const panel=node('details'),heading=node('summary','Pripremi objavu u Brzo i Lokalno STORE'),description=node('textarea'),label=node('label','Javni opis aplikacije (3–300 znakova)'),fileLabel=node('label','Odaberi stvarni izdani APK ili EXE'),file=node('input'),send=node('button','Prenesi izdanje u autorski prostor');
description.maxLength=300;description.rows=3;description.placeholder='Objasni stvarne funkcije aplikacije';label.append(description);
file.type='file';file.accept='.apk,.exe';fileLabel.append(file);send.type='button';
const download=node('button','Preuzmi CLEA7 Runtime paket');download.type='button';
download.onclick=async()=>{download.disabled=true;try{if(!globalThis.CLEA7Package)throw Error('Izvoz paketa nije učitan. Koristi Studio.');const app=await CLEA7AppAuthoring.recheck(proposal,null),bundle=await CLEA7Package.create(app);const url=URL.createObjectURL(new Blob([JSON.stringify(bundle)],{type:'application/json'})),a=node('a');a.href=url;a.download=app.id+'.clea7';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);result.textContent='Runtime paket predan pregledniku. STORE još ne prima ovaj format.';}catch(error){result.textContent=error.message;}finally{download.disabled=false;}};
send.onclick=()=>{
const selected=file.files?.[0],desc=description.value.trim(),title=proposal.application.name,version=String(proposal.application.version);
if(!selected||! /\.(apk|exe)$/i.test(selected.name)||selected.size<16||selected.size>50*1024*1024){result.textContent='Odaberi postojeći izdani APK ili EXE do 50 MiB. Debug APK nije javno izdanje.';return;}
if(desc.length<3||desc.length>300){result.textContent='Unesi javni opis aplikacije.';return;}
if(!['https://clea7.brzoilokalno.com','http://127.0.0.1:17777','http://localhost:17777'].includes(location.origin)){result.textContent='Ovaj probni host nije odobren za direktan prijenos. Otvori STORE i ručno priloži izdani paket.';return;}
if(!confirm('Prenijeti izabrani izdani paket i javni opis u STORE? Potvrdi da je to odgovarajuće izdanje aplikacije i da ne sadrži privatne podatke.'))return;
const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join(''),origin='https://brzoilokalno.store';
const destination=origin+'/account.html#'+new URLSearchParams({clea:nonce,origin:location.origin});
let popup=null,done=false,timer=null;
function cleanup(){done=true;clearTimeout(timer);removeEventListener('message',receive);send.disabled=false;}
function receive(event){if(done||event.origin!==origin||event.source!==popup||event.data?.nonce!==nonce)return;if(event.data.type==='BL_STORE_READY_V1'){popup.postMessage({type:'BL_STORE_DRAFT_V1',nonce,draft:{title,description:desc,version,file:selected}},origin);}else if(event.data.type==='BL_STORE_ACK_V1'){cleanup();result.textContent=event.data.ok?'STORE je primio nacrt. Prijava, prava, skeniranje i moderacija su još obavezni.':'STORE je odbio paket.';}}
addEventListener('message',receive);popup=window.open(destination,'_blank');if(!popup){cleanup();result.textContent='Preglednik je blokirao novi prozor. Otvori STORE ručno.';return;}send.disabled=true;timer=setTimeout(()=>{cleanup();result.textContent='Prijenos je istekao. Ponovi ga ili ručno uvezi paket.';},120000);
};
const manual=node('a','Otvori STORE autorski prostor');manual.href='https://brzoilokalno.store/account.html';manual.target='_blank';manual.rel='noopener noreferrer';
panel.append(heading,node('p','Objava je odvojena od AI kreiranja. Koristi produkcijski APK/EXE iz odgovarajućeg alatnog lanca. CLEA7 paket je dostupan za Runtime, ali još nije prihvaćen format STORE-a.'),download,label,fileLabel,send,manual);
return panel;
}
function lab(host,src='',preview=false,verified=true){globalThis.CLEATrial?.editor(host,src,p=>proposalUI(message('CLEA AI',''),p),preview,verified);}
function proposalUI(body,proposal){
trial?.close();trial=globalThis.CLEATrial?.prepare(proposal)||null;
body.replaceChildren();const heading=document.createElement('h3');heading.textContent=proposal.previewOnly?'Nacrt · vizuelno neprovjereno':proposal.sourceOrigin==='local-studio-tools'?'Studio radnje su izvršene u provjeri':'BIL aplikacija je pripremljena za pregled';
const summary=document.createElement('p'),screens=proposal.application.bil.ir.ui.screens;summary.textContent=(proposal.modelInvoked===false?'Lokalni Studio alati · bez neuronskog modela. ':'')+screens.length+' ekrana · '+Object.keys(proposal.application.bil.ir.handlers||{}).length+' događaja. Kompajler i izolovano pokretanje su prošli. Ponašanje provjeri na stvarnim kontrolama.';
if(proposal.previewOnly){
heading.dataset.unverified='true';
summary.textContent='BIL se pokreće. Vision nije potvrdio da prikaz odgovara zahtjevu. Pregledaj nacrt ili ga doradi u Studiju.';
}
const structure=document.createElement('ul');for(const screen of screens){const li=document.createElement('li');li.textContent=(screen.label||screen.id)+' · Broj komponenti: '+screen.children.length;structure.append(li);}
const details=document.createElement('details'),title=document.createElement('summary'),code=document.createElement('pre');title.textContent='Pregledaj BIL izvor i stvarnu provjeru';code.textContent=proposal.source;const evidence=document.createElement('pre');evidence.textContent=JSON.stringify({scope:proposal.scope,checks:proposal.receipt.results.s3.checks,execution:proposal.execution||null,impact:proposal.impact,conversion:proposal.conversion,attempts:proposal.attempts,agentTrace:proposal.agentTrace||[]},null,2);details.append(title,code,evidence);
const label=document.createElement('label'),review=document.createElement('input');review.type='checkbox';review.dataset.aiAppReviewed='true';label.append(review,document.createTextNode(' Pregledao/la sam prijedlog i želim ga primijeniti.'));
const apply=document.createElement('button');apply.type='button';apply.dataset.aiAppApply='true';apply.disabled=true;apply.textContent=globalThis.CLEA7Workbench?'Primijeni i pokreni u Studiju':'Nastavi s aplikacijom u Studiju';review.onchange=()=>apply.disabled=!review.checked;
const result=document.createElement('p');result.setAttribute('role','status');result.dataset.aiAppStatus='true';
const download=document.createElement('button');download.type='button';download.textContent=proposal.previewOnly?'Preuzmi BIL nacrt':'Preuzmi BIL izvor';download.onclick=()=>downloadSource(proposal.source);
let applied=null;
const undo=document.createElement('button');undo.type='button';undo.textContent='Poništi ovu AI izmjenu';undo.hidden=true;
undo.onclick=async()=>{try{const studio=globalThis.CLEA7Workbench;if(CLEA7.stable(studio.snapshot())!==applied)throw Error('Nakon primjene je napravljen novi rad. Koristi Studio historiju da ga sačuvaš.');if(typeof studio.undo==='function')await studio.undo();else document.getElementById('undo').click();undo.disabled=true;result.textContent='Vraćen je prethodni projekt kroz stvarnu Studio historiju.';}catch(error){result.textContent=error.message;}};
apply.onclick=async()=>{if(!review.checked)return;apply.disabled=true;try{
const studio=globalThis.CLEA7Workbench;
if(!studio){const id=CLEA7Format.newId('handoff'),value={format:'clea7.authoring-handoff/1',source:proposal.source,previewOnly:proposal.previewOnly===true};sessionStorage.setItem(id,JSON.stringify(value));location.assign('/studio/workbench/?workspace=clea-chat&proposal='+encodeURIComponent(id));return;}
const boundTests=proposalTests.get(proposal);if(boundTests&&globalThis.CLEA7StudioTests?.signature()!==boundTests)throw Error('Testovi su promijenjeni nakon prijedloga. Zatraži novu provjeru prije primjene.');
const before=studio.snapshot(),application=await CLEA7AppAuthoring.recheck(proposal,before);closeAIPreview();studio.applyReviewed(application,before);applied=CLEA7.stable(studio.snapshot());undo.hidden=false;
document.querySelector('[data-panel="draw"]')?.click();const drawRun=document.getElementById('draw-run');if(drawRun)await drawRun.onclick();else await studio.run();const active=studio.engine;if(!active||active.closed||active.project?.bil?.source!==application.bil.source)throw Error('Nije potvrđeno pokretanje aplikacije. Projekat ostaje otvoren u Studiju.');const player=document.getElementById('player');if(player){player.tabIndex=-1;player.setAttribute('aria-label',application.name);player.scrollIntoView({block:'nearest'});player.focus({preventScroll:true});}result.textContent=proposal.previewOnly?'Nacrt je otvoren. Provjeri izgled u Drawu.':'Aplikacija je stvarno pokrenuta. Isprobaj unos, dugmad i navigaciju, a zatim izvezi CLEA7 paket.';status.textContent=result.textContent;
}catch(error){result.textContent=error.message;apply.disabled=!review.checked;}};
body.append(heading,summary,structure);if(!proposal.application.remote)lab(body,proposal.source,!!proposal.previewOnly);if(trial)body.append(node('p',trial.hint));
if(proposal.previewOnly&&globalThis.CLEA7Visual?.renderLayers&&!globalThis.CLEAIntent?.preview(body,screens)){
 const art=screens[0]?.children?.find(n=>n.id==='bilui_artwork'&&n.type==='space');
 if(art?.children?.every(n=>n.type==='drawing'&&n.closed)){
 const png=node('button','Preuzmi PNG nacrt');png.type='button';
 png.onclick=()=>{try{
 const bytes=CLEA7Visual.renderLayers(art.children);
 if(!bytes)throw Error();
 const link=document.createElement('a');link.download='CLEA-Draw.png';
 link.href=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }catch{result.textContent='PNG nije izvezen. BIL nacrt je sačuvan u pregledu.';}};
 body.append(png);
 }
}
const imageReview=proposal.execution?.visualReview?.vision;
if(imageReview&&!proposal.previewOnly){
const compared=imageReview.status==='reviewed'&&imageReview.renderedImageInspected&&imageReview.comparison?.verdict==='match';
body.append(node('p',compared?'Vision je uporedio render sa zahtjevom.':'Izgled aplikacije nije potvrđen vizuelnim modelom.'));
}
if(Array.isArray(proposal.execution?.researchSources)&&proposal.execution.researchSources.length){
const evidenceTitle=document.createElement('h4'),sources=document.createElement('ul');evidenceTitle.textContent='Javni izvori korišteni pri izradi';
for(const source of proposal.execution.researchSources.slice(0,5)){try{const u=new URL(source.url);if(u.protocol!=='https:'||u.username||u.password)continue;const a=document.createElement('a'),li=document.createElement('li');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=String(source.title||u.hostname).slice(0,180);li.append(a,document.createTextNode(source.pageRead?' · stranica pročitana':' · rezultat pretrage'));sources.append(li);}catch{}}
if(sources.children.length)body.append(evidenceTitle,sources);
}
body.append(details,label,apply,download,undo,result);
if(!globalThis.CLEA7Workbench){
const use=node('button','Nastavi razvoj ove aplikacije');use.type='button';use.onclick=()=>{if(loading)return;mobileDraft=proposal;mobileDraftApproval=false;taskMode.value='auto';taskMode.onchange();feedback.textContent='Izabrana je aplikacija '+proposal.application.name+'. Opiši šta želiš promijeniti.';input.focus();};
const save=node('button','Sačuvaj aplikaciju na uređaju');save.type='button';save.onclick=async()=>{if(loading)return;save.disabled=true;try{const value=await CLEA7AppAuthoring.saveDraft(proposal),raw=JSON.stringify(value);if(raw.length>350000)throw Error('Nacrt je prevelik za lokalnu memoriju. Preuzmi projekt.');if(localStorage.getItem(mobileDraftKey)&&!confirm('Zamijeniti prethodni lokalni nacrt?'))return;localStorage.setItem(mobileDraftKey,raw);result.textContent='Nacrt i definicije provjera su sačuvani na ovom uređaju. Nije objavljen.';}catch(error){result.textContent=error.message;}finally{save.disabled=false;}};
body.append(use,save);
if(!proposal.previewOnly)body.append(storeReleaseControls(proposal,result));
}
if(proposal.revision)body.insertBefore(node('p','Revizija '+proposal.revision+' · isti identitet aplikacije'),details);
if(globalThis.CLEA7Standalone&&!proposal.application.remote&&!proposal.previewOnly){
// Package only the checked application. No transcript or device storage.
const htmlDownload=node('button','Preuzmi HTML aplikaciju');
htmlDownload.type='button';htmlDownload.dataset.aiHtmlDownload='true';
const share=node('button','Podijeli aplikaciju');
share.type='button';share.hidden=true;
let file;
htmlDownload.onclick=async()=>{
htmlDownload.disabled=true;
try{
const html=await CLEA7Standalone.build(proposal.application,{load:async name=>{
const url=new URL(name,applicationWindowURL);
if(url.origin!==location.origin)throw Error('Neispravan izvor Runtimea.');
const r=await fetch(url,{cache:'no-cache',redirect:'error',signal:AbortSignal.timeout(15000)});
if(!r.ok||/text\/html/i.test(r.headers.get('Content-Type')||''))throw Error('Nedostaje Runtime datoteka.');
return r.text();
}});
file=new File([html],'CLEA-aplikacija.html',{type:'text/html'});
const a=document.createElement('a'),url=URL.createObjectURL(file);
a.download=file.name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
result.textContent='Otvori preuzetu HTML datoteku u pregledniku.';
share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}));
}catch(error){result.textContent='Izvoz nije završen. '+error.message;}
finally{htmlDownload.disabled=false;}
};
share.onclick=async()=>{
if(!file||share.disabled)return;
share.disabled=true;
try{await navigator.share({files:[file],title:proposal.application.name});}
catch(error){if(error.name!=='AbortError')result.textContent='Datoteku možeš poslati iz mape Preuzimanja.';}
finally{share.disabled=false;}
};
body.append(htmlDownload,share);
const openWindow=document.createElement('button');openWindow.type='button';openWindow.textContent='Otvori aplikaciju u zasebnom prozoru';openWindow.dataset.aiAppWindow='true';
openWindow.onclick=()=>{
const id=CLEA7Format.newId('view'),key='clea.app-window.'+id;
try{
const raw=JSON.stringify({format:'clea7.app-window/1',application:proposal.application});
if(raw.length>2097152)throw Error('Projekat prelazi veličinu prozora. Preuzmi Studio projekat.');
sessionStorage.setItem(key,raw);
const windowRef=window.open(applicationWindowURL+'?view='+encodeURIComponent(id),'_blank','popup,width=1100,height=760');
if(!windowRef)throw Error('Preglednik je blokirao novi prozor. Dozvoli ga ili koristi interaktivni pregled.');
windowRef.opener=null;
result.textContent='Prozor aplikacije je otvoren. Projekt nastavljaš uređivati u ovom Studiju i razgovoru.';
}catch(error){result.textContent='Prozor nije otvoren: '+error.message;}finally{sessionStorage.removeItem(key);}
};body.append(openWindow);
}

if(proposal.projectZip&&!proposal.previewOnly){
const projectDownload=document.createElement('button');projectDownload.type='button';projectDownload.textContent='Preuzmi Studio projekat';projectDownload.dataset.aiProjectDownload='true';
projectDownload.onclick=async()=>{projectDownload.disabled=true;try{const z=proposal.projectZip,raw=Uint8Array.from(atob(z.base64),c=>c.charCodeAt(0));if(raw.length!==z.bytes)throw Error('Paket nije potpun.');const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',raw))].map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==z.sha256)throw Error('Paket ne odgovara provjerenom projektu.');const url=URL.createObjectURL(new Blob([raw],{type:'application/zip'})),link=document.createElement('a');link.href=url;link.download='CLEA-Studio-project.zip';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}catch(error){result.textContent=error.message;}finally{projectDownload.disabled=false;}};body.insertBefore(projectDownload,download);
}
body.dataset.aiAppProposal='true';const reopened=['restored-checked-draft','explicit-browser-handoff'].includes(proposal.sourceOrigin);
if((reopened||proposal.execution||proposal.agentTrace?.length||proposal.conversion?.representation==='tools')&&!proposal.application.remote){const preview=document.createElement('button');preview.type='button';preview.textContent='Prikaži interaktivnu aplikaciju';preview.onclick=()=>showAIPreview(proposal);body.insertBefore(preview,details);if(!reopened&&!matchMedia('(max-width:600px)').matches)void showAIPreview(proposal);}
}
async function authorApplication(body,question,mode){
if(!author)throw Error('CLEA koordinacija kreiranja nije učitana. Nije korišten rezervni predložak.');
if(client.capabilities.bilAuthoring!==true)throw Error('Ovaj servis može razgovarati, ali BIL generiranje još nije aktivirano. Ponovno pokretanje runnera ne rješava problem. Projekt nije promijenjen.');
const studio=globalThis.CLEA7Workbench,project=studio?.snapshot?.()||null;
if(mode==='change'&&(!sourceApproved.checked||approvedSource!==CLEA7.stable(project))){sourceApproved.checked=false;approvedSource=null;throw Error('Pregledaj i odobri trenutni projekt za ovu izmjenu. Projekt se ne šalje na osnovu odobrenja starijeg projekta.');}
authorController=new AbortController();
const selectedTests=mode==='change'?globalThis.CLEA7StudioTests?.activeChecks():null;
try{const proposal=await author.propose(question,{project,mode,checks:selectedTests?.checks||[],sourceApproved:sourceApproved.checked,projectContext:client.capabilities.studioProjectContext==='clea7.studio-context/1',representation:client.capabilities.studioTools==='clea7.studio-tools/1'?'tools':client.capabilities.bilAuthoringPlan==='clea7.authoring-plan/1'?'plan':'bil',signal:authorController.signal,onDelta:(_delta,text)=>{body.textContent=text;}});if(selectedTests)proposalTests.set(proposal,selectedTests.signature);
proposalUI(body,proposal);return proposal;
}finally{authorController=null;}
}
async function studioOperation(question,resolved){
if(loading)return;loading=true;submit.disabled=true;message('Ti',question);input.value='';const body=message('CLEA · Studio alati','Provjeravam stvarni projekt i ponašanje…');
try{const studio=globalThis.CLEA7Workbench,project=studio.snapshot(),selected=resolved.createsProject?null:globalThis.CLEA7StudioTests?.activeChecks();
const proposal=await CLEA7AppAuthoring.operate(resolved.plan,{project,mode:resolved.createsProject?'create':'change',checks:selected?.checks||[],onEvent:event=>{feedback.textContent=event.pillar+' · '+event.state;}});
if(selected)proposalTests.set(proposal,selected.signature);proposalUI(body,proposal);
// Approval always needs a user action.
feedback.textContent=body.querySelector('[data-ai-app-status]')?.textContent||'Studio alati su napravili provjereni prozor. Draw, BIL i Sense su isti CLEA.';
}catch(error){body.textContent=error.message;feedback.textContent='Promjena nije primijenjena. Postojeći projekt je sačuvan.';}finally{loading=false;submit.disabled=false;}
}
document.addEventListener('clea:studio-intent',event=>{const request=event.detail;if(!request||typeof request.question!=='string')return;
studioIntent={selected:request.selected||null,screen:request.screen||null};taskMode.value='tools';taskMode.onchange();
if(input.value.trim()&&input.value!==request.question){feedback.textContent='Postojeća poruka je sačuvana. Nije prepisana Draw zahtjevom.';return;}
input.value=request.question;submit.disabled=false;if(request.submit)form.requestSubmit();else input.focus();
});
function receiveHandoff(){const incoming=new URL(location.href).searchParams.get('proposal');
if(incoming&&/^handoff_[a-zA-Z0-9_]+$/.test(incoming)&&globalThis.CLEA7Workbench){
const raw=sessionStorage.getItem(incoming);sessionStorage.removeItem(incoming);
if(raw&&raw.length<=300000){try{const imported=JSON.parse(raw);if(imported.format!=='clea7.authoring-handoff/1'||typeof imported.source!=='string')throw Error('Neispravan prijedlog.');
CLEA7AppAuthoring.adopt(imported.source,{project:CLEA7Workbench.snapshot(),previewOnly:imported.previewOnly===true}).then(proposal=>{const output=message('CLEA · ponovna lokalna provjera','');proposalUI(output,proposal);}).catch(error=>{feedback.textContent=error.message;});
}catch(error){feedback.textContent=error.message;}}
}

}
if(globalThis.CLEA7Workbench)receiveHandoff();else addEventListener('clea:studio-ready',receiveHandoff,{once:true});
const persistenceLabel=document.createElement('label'),persistence=document.createElement('input');persistence.type='checkbox';persistence.id='clea-save-conversation';
persistenceLabel.append(persistence,document.createTextNode(' Sačuvaj historiju na ovom uređaju'));
const persistenceNote=document.createElement('small');persistenceNote.textContent='Historija javnog razgovora: do 40 razmjena u ovoj kartici; označi za čuvanje i nakon zatvaranja. Nije šifrirana. Model dobija posljednje tri razmjene i relevantni stariji kontekst. Novi razgovor briše historiju.';
controls.append(persistenceLabel,persistenceNote);
const style=globalThis.CLEA7SynthesisStudent?.personalStyle?.();
const learn=document.createElement('input'),learnLabel=document.createElement('label');
learn.type='checkbox';learn.id='clea-style-optin';learn.autocomplete='off';learn.checked=false;
learnLabel.append(learn,' Dopuštam lokalno učenje dužine odgovora');
const styleNotice=node('small','Samo u ovoj kartici. Klik na Kraće ili Opširnije trenira ličnu postavku iz dužine pitanja i izbora, bez teksta. Uputa za dužinu može pratiti naredna pitanja servisu. Isključi ili izbriši razgovor za brisanje naučenog.');
if(style)controls.append(learnLabel,styleNotice);
function resetStyle(on=false){
learn.checked=on;style?.reset(on);
log.querySelectorAll('[data-length-feedback]').forEach(n=>n.remove());
}
learn.addEventListener('change',()=>resetStyle(learn.checked));
addEventListener('pagehide',()=>resetStyle());
function offerLength(body,sample){
if(!sample||!learn.checked)return;
const group=document.createElement('div');group.dataset.lengthFeedback='';
group.setAttribute('role','group');group.setAttribute('aria-label','Budući odgovori');
for(const [label,value] of [['Kraće',-1],['Opširnije',1]]){
const button=document.createElement('button');button.type='button';button.textContent=label;
button.onclick=()=>{if(learn.checked&&sample(value))group.textContent='Zapamćeno za ovu karticu.';};
group.append(button);
}
body.parentElement.append(group);
}

const webLabel=document.createElement('label'),webCheck=document.createElement('input');webCheck.type='checkbox';webCheck.id='clea-public-sources';webCheck.disabled=true;
webLabel.append(webCheck,document.createTextNode(' Koristi javne izvore'));
const webQuery=document.createElement('input');webQuery.id='clea-web-query';webQuery.maxLength=250;webQuery.hidden=true;webQuery.setAttribute('aria-label','Pojam koji se šalje javnoj pretrazi');
const webNote=node('small','Možeš navesti opći pojam za istraživanje. Ako ga izostaviš pri izradi, CLEA bira javni pojam na uređaju koji obrađuje zahtjev.');
webCheck.addEventListener('change',()=>{webQuery.hidden=!webCheck.checked;if(webCheck.checked){webQuery.value='';webQuery.placeholder='Opći pojam';webQuery.focus();}});
controls.append(webLabel,webQuery,webNote);
const hybridLabel=node('label'),hybridConsent=node('input');hybridConsent.type='checkbox';hybridConsent.id='clea-hybrid-consent';
hybridLabel.append(hybridConsent,document.createTextNode(' Dozvoli dodatno cloud zaključivanje. Poruka i odabrani kontekst mogu se obraditi na Cloudflare AI. Bez slanja povjerljivih podataka. CLEA nastavlja lokalno kada cloud nije dostupan.'));
const planLabel=node('label'),planConsent=node('input');planConsent.type='checkbox';planConsent.id='clea-cloud-plan';
planLabel.append(planConsent,document.createTextNode(' Dozvoli slanje opisa nove aplikacije ili 2D crteža na Cloudflare AI. Postojeći projekti ostaju na uređaju pri ovoj provjeri.'));
if(ownerPublicHost)settings.append(hybridLabel,planLabel);
let cloudRetryAt=0,quotaUntil=0;
// Only a GET is allowed to recover in the background. No user text is queued.
let reconnectTimer=0,reconnectStep=0;
function recoverAvailability(){
if(!ownerPublicHost||prefersOffline||active||reconnectTimer||reconnectStep>=4)return;
reconnectTimer=setTimeout(async()=>{
reconnectTimer=0;
if(document.hidden||prefersOffline||active||betaState.ready||!navigator.onLine)return;
if(loading){recoverAvailability();return;}
const h=await betaHealth(true).catch(()=>null);
if(!h||active||loading||prefersOffline)return;
offlineHelp.checked=false;
elC('ready').textContent=betaCapabilityLabel(h);
status.textContent=feedback.textContent='Veza je obnovljena. '+(input.value.trim()?'Možeš poslati poruku.':betaCapabilityDetail(h));
},[8000,20000,45000,90000][reconnectStep++]);
}
async function devicePlan(q,signal){
let model;
try{
const api=globalThis.LanguageModel;
if(signal.aborted||!api?.availability||!api.create)return null;
const options={expectedOutputs:[{type:'text',languages:['en']}]};
const guard=AbortSignal.any([signal,AbortSignal.timeout(30000)]);
if(await Promise.race([api.availability(options),new Promise(r=>setTimeout(r,450))])!=='available'||guard.aborted)return null;
model=await api.create({...options,signal:guard});
const reply=await model.prompt(q,{signal:guard});
if(!guard.aborted&&typeof reply==='string'&&reply.trim()&&reply.length<=12000)return {reply,device:true,model:'CLEA · uređaj'};
}catch{}finally{model?.destroy?.()}
return null;
}
function offerPlan(body,question,intent){
 if(!ownerPublicHost||prefersOffline||planConsent.checked||webCheck.checked||keepDraft.checked||
 !(CLEA7PublicBrain.vectorIntent(intent)||CLEA7PublicBrain.compactIntent(intent)))return false;
 const action=node('button','Dozvoli Cloudflare AI za izradu u ovoj kartici');
 action.type='button';
 body.textContent='Za novi nacrt mogu poslati samo opis izrade na Cloudflare AI. Razgovor i postojeći projekat ostaju ovdje. Provjeri opis prije slanja.';
 const description=node('p',intent);body.append(description,action);
 action.onclick=()=>{
  if(!body.isConnected||loading||active||prefersOffline||webCheck.checked||keepDraft.checked)return;
  if(input.value.trim()&&input.value.trim()!==question){description.textContent='Opis je promijenjen. Pošalji ga iz polja za unos.';action.disabled=true;return;}
  planConsent.checked=true;action.disabled=true;
  publicCreate(question,'create',intent);
 };
 return true;
}
function canPlanHere(q){
return ownerPublicHost&&!webCheck.checked&&!keepDraft.checked&&
(globalThis.LanguageModel?.availability||planConsent.checked&&!prefersOffline&&Date.now()>=cloudRetryAt)&&(globalThis.CLEA7PublicBrain?.compactIntent(q)||globalThis.CLEA7PublicBrain?.vectorIntent(q));
}
async function hybridAnswer(question,history,signal,consent=hybridConsent){
if(!consent.checked||signal.aborted||Date.now()<cloudRetryAt)return null;
if(/(?:sk-(?:proj-)?[a-z0-9_-]{16,}|gsk_[a-z0-9]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_ -]?key|password|lozinka|token)\s*[:=]\s*\S+|[\w.+-]+@[\w.-]+\.\w+)/i.test([question,...history.map(m=>m.content)].join('\n')))return null;
try{
const res=await fetch('https://clea-synthesis-hybrid.omerhotovic87h.workers.dev/api/clea-hybrid/chat',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(consent===planConsent?45000:betaState.ready?9500:35000)]),body:JSON.stringify({question,history,cloudConsent:true})});
if(!res.ok){
if(res.status===429){
const wait=Number(res.headers.get('Retry-After'));
quotaUntil=cloudRetryAt=Date.now()+Math.max(60,Number.isFinite(wait)?Math.min(86400,wait):0)*1000;
}else if(res.status>=500)cloudRetryAt=Date.now()+15000;
return null;
}
const data=await res.json();
if(signal.aborted||!consent.checked)return null;
return data.source==='CLEA Hybrid · Cloudflare'&&typeof data.reply==='string'&&data.reply.trim()&&data.reply.length<=12000?data:null;
}catch{if(!signal.aborted)cloudRetryAt=Date.now()+15000;return null;}
}
function hybridEligible(question){
return (!CLEA7PublicBrain.lookupRequest(question)||!betaState.ready&&/^(?:t?ko je (?:on|ona|autor))[?!. ]*$/i.test(question))&&hybridConsent.checked&&!prefersOffline&&!webCheck.checked&&['auto','chat'].includes(taskMode.value)&&requestedTask(question)==='chat'&&globalThis.CLEA7PublicBrain.cloudChatAllowed(question);
}
const projects=document.createElement('nav');projects.setAttribute('aria-label','CLEA projekti na istom servisu');
for(const [href,title] of [['/studio/workbench/?workspace=clea-chat','Studio'],['/sense/','Sense'],['/studio/launcher/','Runtime']]){
const a=document.createElement('a');a.href=href;a.textContent=title;projects.append(a,document.createTextNode(' · '));
}
controls.append(projects);
function decorateReply(body,text){
body.replaceChildren();let at=0;const pattern=/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
function prose(value){CLEA7PublicBrain.prose(body,value);}
for(const match of text.matchAll(pattern)){
prose(text.slice(at,match.index));const pre=document.createElement('pre'),code=document.createElement('code');code.textContent=match[2];pre.append(code);body.append(pre);at=match.index+match[0].length;
if(match[1].toLowerCase()==='bil'&&globalThis.CLEA7Core){
lab(body,match[2],false,false);
const check=document.createElement('button');check.type='button';check.textContent='Provjeri BIL prijedlog';
const result=document.createElement('p');result.setAttribute('role','status');body.append(check,result);
check.onclick=async()=>{
try{
const verified=await CLEA7Intelligence.verifyBIL(match[2],{metadata:{id:'ai_proposal_'+Date.now(),name:'Moj CLEA prijedlog'},modelAvailable:true});
result.textContent='Sedam stubova provjerilo je BIL, tipove i pokretanje u izolovanom Runtimeu. Ostale tokove treba testirati prije izvoza.';check.disabled=true;
const download=document.createElement('button');download.type='button';download.textContent='Preuzmi provjereni .bil';
download.onclick=()=>{const url=URL.createObjectURL(new Blob([match[2]],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='clea-ai-prijedlog.bil';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};body.append(download);
if(globalThis.CLEA7Workbench){const open=document.createElement('button');open.type='button';open.textContent='Otvori prijedlog u Studiju';open.onclick=()=>{if(!confirm('Otvoriti pregledani prijedlog kao novi trenutni projekt? Prethodno sačuvaj nespremljen rad.'))return;CLEA7Workbench.open(verified.application);result.textContent='Prijedlog je otvoren. Pokreni ga kroz Studio kada budeš spreman.';};body.append(open);}
}catch(error){result.textContent='BIL prijedlog nije prošao kompajler: '+error.message;}
};
}
}
prose(text.slice(at));
}
function ownerKnowledgeControls(){
const details=document.createElement('details'),title=document.createElement('summary');title.textContent='Odobreno CLEA znanje na ovom računaru';
const note=document.createElement('textarea');note.maxLength=500;note.rows=3;note.setAttribute('aria-label','Javna projektna činjenica za odobravanje');
const warning=document.createElement('p');warning.textContent='Dodaj samo provjerenu javnu CLEA činjenicu koju smiju koristiti svi povezani CLEA klijenti. Ne unosi CV, privatne podatke ili ključeve. Ovo ne trenira neuronske težine.';
const button=document.createElement('button');button.type='button';button.textContent='Odobri i sačuvaj projektnu činjenicu';
const result=document.createElement('p');result.setAttribute('role','status');
button.onclick=async()=>{button.disabled=true;try{const saved=await client.approveProjectNote(note.value);result.textContent='Sačuvano '+saved.notes.length+' odobrenih projektnih napomena. Težine modela nisu mijenjane.';note.value='';}catch(error){result.textContent=error.message;}finally{button.disabled=false;}};
details.append(title,warning,note,button,result);controls.append(details);
const sourceLabel=document.createElement('label'),source=document.createElement('input');source.type='url';source.maxLength=1000;sourceLabel.append(document.createTextNode('URL odobrenog izvora koji želiš ukloniti'),source);
const remove=document.createElement('button');remove.type='button';remove.textContent='Ukloni ovaj izvor iz CLEA memorije';
remove.onclick=async()=>{if(!source.value.trim()||!confirm('Ukloniti ovaj odobreni izvor iz lokalne CLEA baze?'))return;remove.disabled=true;try{const value=await client.removePublicSource(source.value.trim());result.textContent=value.removed?'Izvor je uklonjen iz pretrage. Težine modela nisu promijenjene.':'Ovaj URL nije bio u odobrenoj bazi.';}catch(error){result.textContent=error.message;}finally{remove.disabled=false;}};
details.append(sourceLabel,remove);
}
const historyKey='clea-ai-owner-history-v1';
function persist(){
try{if(persistence.checked)localStorage.setItem(historyKey,JSON.stringify({schema:'clea7.browser-history/1',messages:client.history()}));else localStorage.removeItem(historyKey);}
catch{persistence.checked=false;feedback.textContent='Preglednik nije sačuvao historiju; razgovor ostaje u ovoj sesiji.';}
}
function restoreSaved(){
try{
const raw=localStorage.getItem(historyKey);if(!raw)return;
if(raw.length>40000)throw Error('Invalid history');const value=JSON.parse(raw);
if(value.schema!=='clea7.browser-history/1')throw Error('Invalid history');
const items=client.restoreHistory(value.messages);persistence.checked=true;
if(!log.querySelector('.chat-message[data-restored]'))for(const item of items){const restored=message(item.role==='user'?'Ti':'BL CLEA AI',item.content);if(item.role==='assistant')decorateReply(restored,item.content);restored.parentElement.dataset.restored='true';}
}catch{try{localStorage.removeItem(historyKey);}catch{}persistence.checked=false;}
}
persistence.addEventListener('change',()=>{if(ownerPublicHost)betaMemory.save(persistence.checked);else persist();});
let active=false,loading=false,publicAvailable=false,previewMode=false,runtimeAuthentication=null,deviceModel=null;
let queuedQuestion=null,interrupting=false;
function interrupt(){interrupting=true;stopReplySpeech();authorController?.abort();client.cancel();globalThis.CLEA7ChatWorkspace?.cancel();}
input.addEventListener('input',()=>{if(queuedQuestion){queuedQuestion=null;status.textContent=feedback.textContent='Nacrt nije poslan.';}});
function drainQueued(){
const next=queuedQuestion;queuedQuestion=null;interrupting=false;
if(next&&input.value.trim()===next)form.requestSubmit();
}
const languageSelect=elC('language');
let locale=null;
languageSelect.addEventListener('change',()=>{locale=languageSelect.value;});
if(globalThis.visualViewport&&document.documentElement.dataset.cleaArea==='chat'){
const vp=visualViewport;
const resize=()=>{
if(vp.scale!==1)return;
const end=log.scrollHeight-log.clientHeight-log.scrollTop<68;
const room=log.closest('.clea-chat-room');
room.style.setProperty('--chat-height',Math.floor(vp.height)+'px');
room.toggleAttribute('data-compact',vp.height<530);
requestAnimationFrame(()=>{
if(end)log.scrollTop=log.scrollHeight;
if(document.activeElement===input&&input.getBoundingClientRect().bottom>vp.height+vp.offsetTop)input.scrollIntoView({block:'nearest'});
});
};
vp.addEventListener('resize',resize);resize();
}
const betaMemory=CLEA7PublicBrain.memory(sessionStorage,localStorage);
let lastAppIntent='',mobileDraft=null,mobileDraftApproval=false;
const mobileDraftKey='clea-ai-mobile-draft-v1';
if(!globalThis.CLEA7Workbench){const restore=node('button','Otvori sačuvanu aplikaciju'),forget=node('button','Obriši sačuvani nacrt');restore.type=forget.type='button';controls.append(restore,forget);restore.onclick=async()=>{if(loading)return;try{const raw=localStorage.getItem(mobileDraftKey);if(!raw||raw.length>350000)throw Error('Nema dostupnog lokalnog nacrta.');const proposal=await CLEA7AppAuthoring.restoreDraft(JSON.parse(raw));if(loading)return;mobileDraft=proposal;proposalUI(message('CLEA · sačuvani projekt',''),proposal);}catch(error){feedback.textContent=error.message;}};forget.onclick=()=>{if(confirm('Obrisati sačuvani BIL nacrt?'))try{localStorage.removeItem(mobileDraftKey);mobileDraft=null;feedback.textContent='Nacrt je uklonjen.';}catch{feedback.textContent='Preglednik nije dozvolio brisanje.';}};}
if(ownerPublicHost){if(betaMemory.saved)persistence.checked=true;for(const item of betaMemory.all().slice(-24)){const restored=message(item.role==='user'?'Ti':'BL CLEA AI',item.content);if(item.role==='assistant')decorateReply(restored,item.content);if(item.role==='user'&&CLEA7PublicBrain.classify(item.content,false,'')==='create')lastAppIntent=item.content;}}
let lastProbe=0,betaState={ready:false,checkedAt:0},betaChecking=null,hybridState={ready:false,checkedAt:0};
const hybridEndpoint='https://clea-synthesis-hybrid.omerhotovic87h.workers.dev/api/clea-hybrid';
async function hybridHealth(force=false){
if(!hybridConsent.checked&&!planConsent.checked){hybridState={ready:false,checkedAt:0};return null;}
if(!force&&Date.now()-hybridState.checkedAt<15000)return hybridState.ready?hybridState:null;
try{const res=await fetch(hybridEndpoint+'/health',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(3000)});const h=await res.json();hybridState={...h,ready:res.ok&&h.ready===true&&h.service==='CLEA Synthesis Hybrid'&&h.inferenceEnabled===true,checkedAt:Date.now()};}
catch{hybridState={ready:false,checkedAt:Date.now()};}
return hybridState.ready?hybridState:null;
}
async function betaHealth(force=false){
if(!force&&Date.now()-betaState.checkedAt<15000){if(betaState.ready)return betaState;throw Error('HP servis trenutno nije dostupan.');}
if(betaChecking)return betaChecking;
betaChecking=(async()=>{
try{const res=await fetch(publicBetaEndpoint+'/health',{headers:{'ngrok-skip-browser-warning':'1'},credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(6000)});const h=await res.json();if(!res.ok||h.ready!==true||h.service!=='CLEA public beta')throw Error('HP servis trenutno nije dostupan.');clearTimeout(reconnectTimer);reconnectTimer=reconnectStep=0;betaState={...h,ready:true,checkedAt:Date.now()};if(ownerPublicHost&&!active){webCheck.disabled=h.executionResearch!=='clea7.public-research/1';draftLabel.hidden=h.executionDrafts!==draftFormat;}return betaState;}
catch(error){betaState={ready:false,checkedAt:Date.now()};recoverAvailability();if(ownerPublicHost&&!active){webCheck.disabled=true;draftLabel.hidden=true;}throw error;}
finally{betaChecking=null;}
})();return betaChecking;
}
function betaCapabilityLabel(h){return h?.executionEngine==='clea7.executed-creation/1'&&h?.streaming===true?'CLEA AI · izrada dostupna':'CLEA AI · samo razgovor';}
function betaCapabilityDetail(h){return h?.executionEngine==='clea7.executed-creation/1'&&h?.streaming===true?(h.executionEditing==='clea7.executed-creation/1'?'Razgovor, nova izrada i izmjene su dostupni. Svaki projekat se posebno provjerava.':'Razgovor i nova izrada su dostupni; izmjene još nisu aktivne.'):'Razgovor je dostupan. Izvršni sistem za novu izradu trenutno nije aktivan.';}
async function betaStatus(){
if(prefersOffline)return;
try{const h=await betaHealth();if(loading||active)return;offlineHelp.checked=false;elC('ready').textContent=betaCapabilityLabel(h);feedback.textContent=betaCapabilityDetail(h);}
catch{
if(loading||active)return;
const cloud=await hybridHealth().catch(()=>null);
const route=CLEA7PublicBrain.publicTransport(null,cloud,{consent:hybridConsent.checked,cloudChatAllowed:true});
if(route.route==='hybrid'||route.route==='consent'){
offlineHelp.checked=false;
elC('ready').textContent=route.route==='hybrid'?'CLEA AI · cloud razgovor':'CLEA cloud čeka dozvolu';
feedback.textContent=route.route==='hybrid'?'HP tunel nije dostupan. Cloudflare CLEA vodi običan razgovor. Izrada preko HP-a nije aktivna.':'HP tunel nije dostupan. Označi cloud dozvolu za razgovor. Lokalni alati ostaju.';
submit.disabled=false;status.textContent=feedback.textContent;return;
}
offlineHelp.checked=true;elC('retry').click();elC('ready').textContent='CLEA · lokalna pomoć';feedback.textContent='Lokalni model i alati su dostupni. HP servis trenutno nije dostupan za opći razgovor.';
}
submit.disabled=false;status.textContent=feedback.textContent;
}
async function browserReady(question){
const api=globalThis.LanguageModel;
if(!api?.availability||!api.create||webCheck.checked||requestedTask(question)!=='chat'||
!['auto','chat'].includes(taskMode.value)||!CLEA7PublicBrain.cloudChatAllowed(question))return null;
const language=locale||elC('language').value;
if(!['bs','en'].includes(language))return null;
const options={expectedInputs:[{type:'text',languages:[language]}],expectedOutputs:[{type:'text',languages:[language]}]};
try{
const available=await Promise.race([api.availability(options),new Promise(resolve=>setTimeout(()=>resolve(null),350))]);
return available==='available'?options:null;
}catch{return null;}
}
async function browserAnswer(question,signal){
let session;
try{
const options=await browserReady(question);
if(!options||signal.aborted)return null;
const context=CLEA7PublicBrain.conversationContext(question,betaMemory);
const language=options.expectedOutputs[0].languages[0];
const guard=AbortSignal.any([signal,AbortSignal.timeout(30000)]);
const initialPrompts=[{role:'system',content:language==='bs'?
'Ti si CLEA AI. Odgovori na bosanskom. Radiš lokalno bez interneta i alata. Ne izmišljaj izvršene radnje.':
'You are CLEA AI. Reply in English. Offline text only. Never claim to have executed actions.'},...context.history.slice(-6)];
session=await globalThis.LanguageModel.create({...options,initialPrompts,signal:guard});
const answer=await session.prompt(context.question,{signal:guard});
if(guard.aborted||typeof answer!=='string'||!answer.trim()||answer.length>12000||
CLEA7PublicBrain.reviewRevision(question,betaMemory.all(),answer))return null;
return answer.trim();
}catch{return null;}
finally{session?.destroy?.();}
}
async function betaChat(question,{webSearch=false,localOnly=false,inspect=false}={}){
if(loading)return;loading=true;submit.disabled=false;submit.textContent='Pošalji';elC('stop').disabled=false;authorController=new AbortController();const controller=authorController;
message('Ti',question);input.value='';const body=message('CLEA AI','Razmišljam…');let reply='',sources=[];const started=Date.now();let phase='Razmišljam…';body.setAttribute('aria-live','polite');body.setAttribute('aria-busy','true');
const update=fn=>{
const follow=log.scrollHeight-log.clientHeight-log.scrollTop<64||!reply;
fn();
if(follow&&log.scrollHeight>log.clientHeight)log.scrollTop=log.scrollHeight;
};
const stream=CLEA7PublicBrain.paintStream(current=>{if(!controller.signal.aborted&&body.isConnected)update(()=>{reply=CLEA7PublicBrain.reviewedText(current,languageSelect.value==='bs');body.textContent=reply||phase;});});
const showPhase=(value)=>{phase=value;feedback.textContent=value;status.textContent=value;if(!reply)body.textContent=value;};
const bs=languageSelect.value==='bs'&&!/\b(english|englesk\w*)\b/i.test(question);
const review=text=>CLEA7PublicBrain.reviewedText(text,bs);
try{
if(inspect){
const [hp,cloud]=prefersOffline?[null,null]:await Promise.all([betaHealth().catch(()=>null),hybridConsent.checked?hybridHealth().catch(()=>null):null]);
if(controller.signal.aborted||!body.isConnected)return;
const last=Array.from(log.querySelectorAll('[data-engine]')).at(-1)?.dataset.engine;
body.parentElement.dataset.mode='capabilities';reply=CLEA7PublicBrain.systemFacts({hp,cloud,last,question,student:globalThis.CLEA7SynthesisStudent,english:languageSelect.value==='en'||/^(who|what|are you)\b/i.test(question)});
update(()=>decorateReply(body,reply));betaMemory.add(question,reply,persistence.checked);
spokenReply=reply;readReply.disabled=false;if(autoSpeech.checked)speakReply();feedback.textContent='';return;
}
const context=CLEA7PublicBrain.conversationContext(question,betaMemory),history=context.history,adapt=!webSearch&&!locale&&!webCheck.checked&&style&&learn.checked&&requestedTask(question)==='chat',
sample=adapt?style.sample(question):null,
modelQuestion=webSearch?question:adapt&&context.question===question?style.apply(question):context.question;
if(!webSearch&&!webCheck.checked&&elC('language').value==='bs'&&globalThis.CLEA7Chat?.lesson(question)){
const local=await globalThis.CLEA7ChatWorkspace.ask(question,{language:'bs',cacheEnabled:false}).catch(()=>null);
if(controller.signal.aborted||interrupting)return;
if(local?.validation?.neuralAnswerAccepted&&local.traceReason.startsWith('verified-transfer-')){
reply=local.text;body.dataset.mode=body.parentElement.dataset.mode='neural';body.dataset.fingerprint=local.modelFingerprint;
update(()=>decorateReply(body,reply));betaMemory.add(question,reply,persistence.checked);
spokenReply=reply;readReply.disabled=false;if(autoSpeech.checked)speakReply();
feedback.textContent='';elC('ready').textContent='Na uređaju';return;
}
}
if(localOnly)throw Error('Lokalni model nije vratio odgovor. Poruka je sačuvana.');
if(!webSearch&&(!locale||locale==='bs')&&hybridEligible(question)){
showPhase('CLEA obrađuje zahtjev…');
const payload=CLEA7PublicBrain.cloudConversation(question,betaMemory.all(),hybridConsent.checked);
let prompt=payload&&(adapt&&payload.question===question?style.apply(question):payload.question);
const candidate=payload&&await CLEA7PublicBrain.checkedCloud(question,betaMemory.all(),{...payload,question:prompt},
 data=>hybridAnswer(data.question,data.history,controller.signal),bs);
if(controller.signal.aborted||interrupting)return;
if(candidate?.reply&&!CLEA7PublicBrain.reviewRevision(question,betaMemory.all(),candidate.reply)){body.dataset.engine=candidate.source;body.dataset.model=candidate.model||'';body.parentElement.dataset.mode='hybrid';reply=candidate.reply;update(()=>decorateReply(body,reply));offerLength(body,sample);betaMemory.add(question,reply,persistence.checked);spokenReply=reply;readReply.disabled=false;if(autoSpeech.checked)speakReply();feedback.textContent='CLEA je završila odgovor. Provjeri važne tvrdnje.';elC('ready').textContent='Odgovor završen';return;}
}
let h;
try{h=await betaHealth(!betaState.ready&&!hybridEligible(question));}
catch(error){
if(hybridConsent.checked&&Date.now()<quotaUntil&&!webSearch&&hybridEligible(question))
throw Error('Dostignuto je ograničenje cloud razgovora, a HP nije dostupan. Pokušaj ponovo kasnije.');
const cloud=await hybridHealth().catch(()=>null);
const route=CLEA7PublicBrain.publicTransport(null,cloud,{consent:hybridConsent.checked,cloudChatAllowed:CLEA7PublicBrain.cloudChatAllowed(question)});
throw Error(route.reason==='cloud-consent-required'?'HP tunel nije dostupan. Označi cloud dozvolu pa pošalji ponovo.':'HP tunel nije dostupan, a Cloudflare CLEA nije vratila odgovor.');
}
if(controller.signal.aborted)return;
let location=null;
const placeQuestion=/\b(?:bus\w*|autobus\w*|tramvaj\w*|trolejbus\w*)\b/i.test(question)&&/\b(?:kad\w*|kada|polazi|kreće|krece|when|next)\b/i.test(question)&&!/\b(?:sarajevo|sarajevu|tuzla|tuzli|mostar|mostaru|banja luka|banjoj luci)\b/i.test(question);
const weatherHere=/^(?:kakvo je (?:(?:trenutno|sada|sad) )?vrijeme|koliko je stepeni|trenutna temperatura|vrijeme|vremenska prognoza|weather|current weather)\s*\??$/i.test(question.trim());
if(h.transitLookup==='clea7.gtfs-timetable/1'&&(placeQuestion||weatherHere)&&navigator.geolocation){
showPhase('Tražim dozvolu za lokaciju…');
location=await new Promise(resolve=>{navigator.geolocation.getCurrentPosition(pos=>resolve({lat:pos.coords.latitude,lon:pos.coords.longitude}),()=>resolve(null),{enableHighAccuracy:false,timeout:8000,maximumAge:120000});});
if(controller.signal.aborted)return;
}
showPhase('Pripremam odgovor…');
const result=await CLEA7PublicBrain.readChat(publicBetaEndpoint+(h.streaming?'/chat/stream':'/chat'),{method:'POST',headers:{'Content-Type':'application/json','ngrok-skip-browser-warning':'1'},body:JSON.stringify({question:modelQuestion,history,...(locale?{locale}:{}),...(webSearch?{webSearch:true}:{}),...(location?{location}:{})}),credentials:'omit',cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(300000)])},{
streaming:h.streaming,
onReconnect(){stream.reset();reply='';sources=[];showPhase('Obnavljam vezu…');},
onFrame(event,current,refs){
if(event.type==='status')showPhase(webSearch?'Provjeravam izvore…':'Pripremam odgovor…');
if(event.type==='heartbeat'&&!reply)body.textContent=phase+' ('+Math.floor((Date.now()-started)/1000)+' s)';
if(event.type==='sources')globalThis.CLEA7Sources?.render(body.parentElement,refs);
if(event.type==='delta')stream.write(current);
}
});
stream.close();reply=review(result.reply);
if(!webSearch&&CLEA7PublicBrain.qualityFault(question,betaMemory.all(),reply)){reply='';throw new TypeError('Unverified answer');}
if(!reply)throw new TypeError('Unverified identity');
sources=result.sources;body.dataset.engine=result.source;
if(result.source==='CLEA opis mogućnosti')body.previousElementSibling.textContent='CLEA · opis mogućnosti';
if(controller.signal.aborted||interrupting)return;body.parentElement.dataset.mode=body.dataset.engine?.startsWith("CLEA")?"tool":"hp";update(()=>{decorateReply(body,reply);globalThis.CLEA7Sources?.render(body.parentElement,sources);});offerLength(body,sample);betaMemory.add(question,reply,persistence.checked);spokenReply=reply;readReply.disabled=false;if(autoSpeech.checked)speakReply();feedback.textContent='';elC('ready').textContent=betaCapabilityLabel(h);
}catch(error){
stream.close();
if(!body.isConnected)return;
body.parentElement.dataset.mode='interrupted';
if(!reply&&!webSearch&&!controller.signal.aborted&&!interrupting&&
(localOnly||error.code==='CLEA_DISCONNECTED'||error.name==='TimeoutError'||error instanceof TypeError||!betaState.ready)){
const answer=review(await browserAnswer(question,controller.signal).catch(()=>null)||'');
if(controller.signal.aborted||!body.isConnected||interrupting)return;
if(answer){
body.dataset.engine='CLEA · preglednik';body.parentElement.dataset.mode='local';
update(()=>decorateReply(body,answer));betaMemory.add(question,answer,persistence.checked);
spokenReply=answer;readReply.disabled=false;feedback.textContent='';
elC('ready').textContent='Na uređaju';return;
}
}
const note=controller.signal.aborted?'Odgovor je zaustavljen.':error.name==='TimeoutError'?'Vrijeme za odgovor je isteklo.':error instanceof TypeError||error instanceof SyntaxError?'Veza je prekinuta. Pokušaj ponovo.':error.message;
if(error.code==='CLEA_TRUNCATED'&&reply)reply=reply.trimEnd()+' …';
body.textContent=(reply?reply+'\n\n':'')+note;feedback.textContent=note;
if(!interrupting&&!input.value&&!queuedQuestion)input.value=question;
if(!controller.signal.aborted&&error.code!=='CLEA_FORMAT'){betaState.ready=false;queuedQuestion=null;
if(!reply&&!webSearch&&!webCheck.checked&&!prefersOffline&&!localOnly)globalThis.CLEAIntent?.offer(body,input,question,hybridConsent,betaMemory.all());
}
}
finally{stream.close();body.setAttribute('aria-busy','false');authorController=null;loading=false;submit.disabled=false;submit.textContent='Pošalji';elC('stop').disabled=true;status.textContent=feedback.textContent;drainQueued();}
}

let nativeOwner=false;
function connectNativeOwner(){if(!globalThis.CLEA7Workbench?.nativeAI)return;nativeOwner=true;check.checked=true;note.textContent='Ovaj Windows Studio koristi tvoj postojeći lokalni CLEA9B servis. Nova aplikacija ne šalje postojeći projekt; izmjena izvora traži tvoje odobrenje.';activate(check);}
if(globalThis.CLEA7Workbench)connectNativeOwner();else addEventListener('clea:studio-ready',connectNativeOwner,{once:true});
CLEA7AI.configuration().then(config=>{
runtimeAuthentication=config.authentication;
const host=CLEA7AI.isRuntimeHost(config);
const preview=config.previewOnly&&(host||new URL(location.href).searchParams.get('clea-verify')===config.deploymentId);
publicAvailable=Boolean(config.enabled||preview);publicCheck.disabled=!publicAvailable;
if(host){
previewMode=true;publicCheck.checked=true;
if(config.executionHost==='disposable-hosted-test')publicLabel.lastChild.textContent=' Razgovaraj s BL CLEA AI';
note.textContent=config.authentication==='desktop-loopback'?'Model radi na ovom HP-u. Ne trebaš vanjski račun, e-mail ili kôd. Zatvaranje pokretača zaustavlja servis.':config.authentication==='owner-invite'?'Privatni probni pristup. Nema vanjske prijave. Pristup koristi privremeni sigurnosni kolačić; razgovor ostaje u RAM-u.':'Zaštićena privremena proba na HP-u.';
const badge=document.createElement('p');badge.setAttribute('role','status');badge.textContent=config.authentication==='desktop-loopback'?'MODEL NA OVOM HP-u':'PRIVATNA VREMENSKI OGRANIČENA PROBA';controls.prepend(badge);
const scope=document.getElementById('conversation-scope');if(scope)scope.textContent=config.executionHost==='disposable-hosted-test'?'BL CLEA AI · privatna proba na testnom Windows serveru. Model se ne preuzima na tvoj telefon.':'BL CLEA AI · razgovor s modelom na povezanom računaru.';
const intro=document.querySelector('.chat-welcome p');if(intro)intro.textContent='Pitaj o temi koja te zanima. CLEA dokumentacija se koristi za pitanja o projektu. Internetski upit uključuješ zasebno i vidiš pojam koji se šalje. Provjeri važne činjenice.';
if(config.authentication==='desktop-loopback'){phoneShareControls();ownerKnowledgeControls();}
activate(publicCheck);
}
feedback.textContent=publicCheck.disabled?'Javni server nije uključen. CLEA odgovara na ovom uređaju, a Studio, Draw i Sense ostaju ovdje.':preview?'Provjera javne veze · još nije potvrđena dostupnost za sve korisnike.':'HP veza je podešena. Uključi je za razgovor; ne instaliraš model.';
if(publicAudience){
feedback.textContent=publicAvailable?'Provjeravam javni CLEA servis…':'CLEA odgovara na ovom uređaju. Nema koda ni uparivanja.';
status.textContent=feedback.textContent;
if(publicAvailable&&!host){publicCheck.checked=true;activate(publicCheck);}
}
if(!host&&!publicAvailable){if(!nativeOwner){offlineHelp.checked=true;elC('retry').click();submit.disabled=false;elC('ready').textContent='CLEA · lokalna pomoć';if(ownerPublicHost)betaStatus();}}
}).catch(()=>{if(nativeOwner)return;offlineHelp.checked=true;elC('retry').click();submit.disabled=false;feedback.textContent='Lokalni CLEA model i alati su dostupni. HP veza trenutno nije dostupna.';});
async function activate(selected){
if(loading)return;
active=false;client.reset();
if(!selected.checked){feedback.textContent='Veza je isključena.';elC('ready').textContent='Model nije povezan';submit.disabled=!offlineHelp.checked&&!globalThis.CLEA7Workbench;return;}
offlineHelp.checked=false;globalThis.CLEA7ChatWorkspace?.cancel();
const other=selected===check?publicCheck:check;other.checked=false;
loading=true;submit.disabled=true;check.disabled=true;if(selected===publicCheck)publicCheck.disabled=true;
feedback.textContent='Provjeravam BL CLEA AI servis…';
try{client.useLocal(selected===check);const connected=await client.check();active=true;restoreSaved();webCheck.disabled=client.capabilities.publicSourceLookup!==true;elC('ready').textContent='CLEA AI je povezan';connectButton.textContent='Provjeri vezu';feedback.textContent='CLEA servis je spreman. Možeš razgovarati i zatražiti aplikaciju.';}
catch(error){selected.checked=false;elC('ready').textContent='Model nije povezan';feedback.textContent=error.message+(publicAudience?' Javni servis trenutno nije dostupan. Nije potrebno privatno uparivanje uređaja.':' Na HP-u otvori prečicu CLEA AI 9B. Za telefon odaberi „Otvori i na telefonu“.');if(publicAudience)status.textContent=feedback.textContent;else settings.open=true;}
finally{loading=false;submit.disabled=!active&&!offlineHelp.checked&&!globalThis.CLEA7Workbench;check.disabled=false;if(selected===publicCheck)publicCheck.disabled=false;}
}
window.addEventListener('online',()=>{if(ownerPublicHost&&!prefersOffline&&!active&&!loading&&!betaState.ready){betaState.checkedAt=0;betaStatus();}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ownerPublicHost&&!active&&!loading)betaStatus();});
try{hybridConsent.checked=localStorage.getItem('clea.cloud.chat.v1')==='1';planConsent.checked=localStorage.getItem('clea.cloud.plan.v2')==='1';}catch{}
hybridConsent.addEventListener('change',()=>{try{if(hybridConsent.checked)localStorage.setItem('clea.cloud.chat.v1','1');else localStorage.removeItem('clea.cloud.chat.v1');}catch{}hybridState.checkedAt=0;betaStatus();});planConsent.addEventListener('change',()=>{try{if(planConsent.checked)localStorage.setItem('clea.cloud.plan.v2','1');else localStorage.removeItem('clea.cloud.plan.v2');}catch{}hybridState.checkedAt=0;betaStatus();});
check.addEventListener('change',()=>activate(check));publicCheck.addEventListener('change',()=>activate(publicCheck));
connectButton.onclick=()=>{prefersOffline=false;if(ownerPublicHost&&!nativeOwner&&!publicAvailable){betaStatus();return;}const selected=nativeOwner?check:publicAvailable?publicCheck:check;selected.checked=true;activate(selected);};
offlineHelp.onchange=()=>{prefersOffline=offlineHelp.checked;if(offlineHelp.checked){client.reset();active=false;check.checked=false;publicCheck.checked=false;elC('retry').disabled=false;elC('retry').click();helpDetails.open=true;submit.disabled=false;feedback.textContent='Offline pomoć ima 20 CLEA tema i postojeće lokalne alate. Opći razgovor i slobodna izrada aplikacija traže povezani model.';}else{globalThis.CLEA7ChatWorkspace?.cancel();submit.disabled=!active&&!globalThis.CLEA7Workbench;elC('ready').textContent=active?'CLEA AI je povezan':'Model nije povezan';}};
function phoneShareControls(){
const button=document.createElement('button');button.type='button';button.textContent='Otvori i na telefonu';
const result=document.createElement('div');controls.append(button,result);
button.addEventListener('click',async()=>{
button.disabled=true;result.textContent='Pripremam privatni probni link. Lokalni razgovor ostaje dostupan…';
try{
const data=await client.startPhoneShare();result.textContent='Privatni link za telefon · privremena proba, do 45 minuta. Ne objavljuj ga javno.';
const field=document.createElement('input');field.type='url';field.readOnly=true;field.value=data.url;field.setAttribute('aria-label','Privatni pozivni link');
const copy=document.createElement('button');copy.type='button';copy.textContent='Kopiraj link za telefon';
copy.onclick=async()=>{try{await navigator.clipboard.writeText(data.url);copy.textContent='Link je kopiran';}catch{field.focus();field.select();copy.textContent='Označen link — odaberi Kopiraj';}};
result.append(field,copy);setTimeout(()=>{copy.disabled=true;field.value='';result.append(document.createTextNode(' Proba je završena; ponovo odaberi Otvori i na telefonu za novu probu.'));},data.secondsRemaining*1000);
}catch(error){result.textContent='Telefonska veza trenutno nije dostupna. Lokalni razgovor nastavlja raditi.';}
finally{button.disabled=false;}
});
}
function message(author,content){
const article=document.createElement('article');article.className='chat-message '+(author==='Ti'?'user':'assistant');article.dataset.mode=check.checked?'local':'pending';
const title=document.createElement('p');title.textContent=author==='BL CLEA AI'?'CLEA AI':author;const body=document.createElement('div');body.textContent=content;article.append(title,body);log.append(article);
for(const row of [...log.querySelectorAll('.chat-message')].slice(0,-24))row.remove();log.scrollTop=log.scrollHeight;return body;
}
taskMode.onchange();
function restoreStudioIntent(){
if(!globalThis.CLEA7Workbench)return;
try{const key='clea.public.pending-intent.v1',raw=sessionStorage.getItem(key);if(!raw)return;const value=JSON.parse(raw);sessionStorage.removeItem(key);if(typeof value?.question!=='string'||!value.question.trim()||value.question.length>1200||!['create','change'].includes(value.mode))return;
input.value=value.question;taskMode.value=value.mode==='change'&&CLEA7Workbench.project?.bil?'change':'create';taskMode.onchange();feedback.textContent='Zahtjev iz razgovora je spreman. Pregledaj ga i pošalji kada želiš.';
}catch{}
}
if(globalThis.CLEA7Workbench)restoreStudioIntent();else globalThis.addEventListener('clea:studio-ready',restoreStudioIntent,{once:true});
form.addEventListener('submit',async event=>{
event.preventDefault();event.stopImmediatePropagation();
const studioQuestion=input.value.trim();if(!studioQuestion)return;stopReplySpeech();
if(loading){
if(!authorController&&!client.busy){feedback.textContent='Poruka je ostala u polju za unos.';return;}
queuedQuestion=studioQuestion;
feedback.textContent=status.textContent='Poruka čeka završetak odgovora. Uređivanjem je vraćaš u nacrt.';
return;
}
if(publicRouting)return;
if(!active&&!webCheck.checked&&globalThis.CLEATrial&&/^(?:otvori |pokreni )?bil radionic[au][.!]?$/i.test(studioQuestion)){
message('Ti',studioQuestion);input.value='';lab(message('CLEA AI',''));return;
}
const cmd=trial&&!active&&!webCheck.checked&&['auto','chat'].includes(taskMode.value)&&trial.command(studioQuestion);
if(cmd){
const current=trial;publicRouting=true;submit.disabled=true;
message('Ti',studioQuestion);input.value='';
try{
const result=await current.run(cmd);
if(current===trial){message('CLEA AI',result);spokenReply=result;readReply.disabled=false;feedback.textContent=status.textContent='Lokalna proba';}
}finally{publicRouting=false;submit.disabled=false;}
return;
}
// Parsed executable input takes precedence over fuzzy visual and web intents.
if((ownerPublicHost||prefersOffline||offlineHelp.checked)&&!active&&!webCheck.checked&&!keepDraft.checked&&['auto','create'].includes(taskMode.value)&&globalThis.CLEA7SynthesisStudent?.parse(studioQuestion)){
message('Ti',studioQuestion);return publicCreate(studioQuestion);
}
if(ownerPublicHost&&!active&&['auto','chat','create'].includes(taskMode.value)){
const visual=globalThis.CLEA7Visual?.route(studioQuestion);
if(visual?.kind==='raster'){
message('Ti',studioQuestion);input.value='';
const picture=CLEA7Visual.paint(visual);
const body=message('CLEA AI',picture.caption);
const img=document.createElement('img');img.src=picture.url;img.alt=picture.alt;img.width=Math.min(280,picture.width);img.style.maxWidth='100%';img.style.height='auto';img.style.borderRadius='16px';img.style.marginTop='8px';
body.append(document.createElement('br'),img);log.scrollTop=log.scrollHeight;
betaMemory.add(studioQuestion,picture.memory,persistence.checked);
spokenReply=picture.caption;readReply.disabled=false;feedback.textContent='Slika je spremna.';status.textContent=feedback.textContent;return;
}
if(visual?.kind==='vector'&&(!prefersOffline||canPlanHere(visual.drawPrompt)||CLEA7PublicBrain.vectorIntent(visual.drawPrompt))){message('Ti',studioQuestion);return publicCreate(studioQuestion,'create',visual.drawPrompt);}
if(visual){feedback.textContent='Za ovaj crtež treba veza sa servisom.';return;}
if(!prefersOffline&&taskMode.value!=='create'&&CLEA7PublicBrain.lookupRequest(studioQuestion)){
 if(!betaState.ready&&globalThis.CLEAResearch?.offer(studioQuestion,message,input,taskMode.value,betaMemory.all()))return;
 if(betaState.ready)return betaChat(studioQuestion);
}
}
if(ownerPublicHost&&!active&&!webCheck.checked&&['auto','chat'].includes(taskMode.value)&&CLEA7PublicBrain.selfInquiry(studioQuestion))return betaChat(studioQuestion,{inspect:true});
if(ownerPublicHost&&!active&&!prefersOffline&&!webCheck.checked&&!betaState.ready&&globalThis.CLEAResearch?.offer(studioQuestion,message,input,taskMode.value,betaMemory.all()))return;
if(publicAudience&&!active&&!webCheck.checked&&['auto','chat'].includes(taskMode.value)&&elC('language').value==='bs'&&globalThis.CLEA7SynthesisStudent?.context){
// Read only this visible thread. Private notes never enter betaMemory.wire.
const turns=Array.from(log.querySelectorAll('.chat-message.user>div'),el=>({role:'user',content:el.textContent}));
const epoch=contextEpoch;
publicRouting=true;
let answer;
try{answer=await CLEA7SynthesisStudent.context(studioQuestion,turns).catch(()=>null);}
finally{publicRouting=false;}
if(epoch!==contextEpoch||studioQuestion!==input.value.trim())return;
if(answer){
message('Ti',studioQuestion);input.value='';
const body=message('CLEA AI',answer.text);
body.parentElement.dataset.mode=answer.modelFingerprint?'neural':'interface';if(answer.modelFingerprint)body.dataset.fingerprint=answer.modelFingerprint;
if(answer.kind==='bil-quantity')betaMemory.add(studioQuestion,answer.text,persistence.checked);
body.dataset.contextSpan=answer.kind;if(answer.sources)globalThis.CLEA7Sources?.render(body.parentElement,answer.sources);spokenReply=answer.text;readReply.disabled=false;
feedback.textContent=status.textContent='';input.focus();return;
}
}
if(ownerPublicHost&&!active&&!prefersOffline&&!webCheck.checked&&['auto','chat'].includes(taskMode.value)&&elC('language').value==='bs'&&globalThis.CLEA7Chat?.lesson(studioQuestion))return betaChat(studioQuestion);
if(ownerPublicHost&&studioQuestion&&!globalThis.CLEA7Workbench&&location.pathname.includes('/razgovor/')){
const task=requestedTask(studioQuestion);
if((task==='change'||task==='tools')&&!mobileDraft){
if(studioQuestion.length>1200){feedback.textContent='Poruka prelazi 1200 znakova.';return;}
message('Ti',studioQuestion);input.value='';const body=message('BL CLEA AI','Za izmjenu postojećeg Studio projekta potreban je Studio. Prenesi zahtjev u isti CLEA AI radni prostor; projekt neće biti izmijenjen bez pregleda.');
const link=document.createElement('button');link.type='button';link.textContent='Nastavi izradu u Studiju';
link.onclick=()=>{try{sessionStorage.setItem('clea.public.pending-intent.v1',JSON.stringify({question:studioQuestion,mode:task==='change'?'change':'create'}));location.assign('/studio/workbench/?workspace=clea-chat');}catch{feedback.textContent='Preglednik ne dozvoljava lokalni prijenos. Kopiraj zahtjev i otvori Studio.';}};
body.append(link);return;
}
}
if(taskMode.value==='examples'&&globalThis.CLEA7ChatTools?.canHandle(studioQuestion)){if(CLEA7ChatTools.busy)return;return CLEA7ChatTools.run();}
if(ownerPublicHost&&studioQuestion&&(taskMode.value==='web'||/^(?:pretraži|pretrazi|potraži|potrazi|search|look up)\b/i.test(studioQuestion)))return betaChat(studioQuestion,{webSearch:true});
if(ownerPublicHost&&studioQuestion&&hybridEligible(studioQuestion))return betaChat(studioQuestion);
if(ownerPublicHost&&!active&&studioQuestion&&requestedTask(studioQuestion)==='create'&&canPlanHere(studioQuestion)&&(!lastAppIntent||!/(?:^|\s)ekran/i.test(studioQuestion))){
message('Ti',studioQuestion);return publicCreate(studioQuestion);
}
if(ownerPublicHost&&(!active||!globalThis.CLEA7Workbench)&&studioQuestion&&!prefersOffline){
const probeEpoch=contextEpoch;publicRouting=true;submit.disabled=true;
try{const h=await betaHealth(!betaState.ready&&(!lastProbe||Date.now()-lastProbe>12000));lastProbe=Date.now();offlineHelp.checked=false;elC('ready').textContent=betaCapabilityLabel(h);}
catch{
lastProbe=Date.now();offlineHelp.checked=true;
if(!active&&await browserReady(studioQuestion)&&probeEpoch===contextEpoch&&input.value.trim()===studioQuestion&&!loading)
return betaChat(studioQuestion,{localOnly:true});
}
finally{publicRouting=false;submit.disabled=false;}
if(loading||probeEpoch!==contextEpoch||input.value.trim()!==studioQuestion)return;
}
if(ownerPublicHost&&!prefersOffline&&betaState.ready&&studioQuestion&&(!active||client.capabilities.bilAuthoring!==true||!globalThis.CLEA7Workbench)){
const task=requestedTask(studioQuestion),project=globalThis.CLEA7Workbench?.snapshot?.()||null,mode=task==='tools'?(project?.bil?'change':'create'):task;
if(mode==='create'||mode==='change'){
if(mode==='change'&&!project&&mobileDraft){if(!confirm('Poslati izvor izabranog BIL nacrta CLEA AI servisu radi izmjene? Podaci pokrenute aplikacije nisu uključeni.'))return;mobileDraftApproval=true;}
else if(mode==='change'&&(!sourceApproved.checked||approvedSource!==CLEA7.stable(project))){sourceApproved.checked=false;approvedSource=null;taskMode.value='change';taskMode.onchange();feedback.textContent='Odobri slanje strukture trenutnog projekta svom Qwen servisu, pa ponovo pošalji poruku. Projekt ostaje sačuvan.';return;}
const followup=mode==='create'&&lastAppIntent&&/^(?:\d+|jedan|dva|tri|četiri|cetiri|pet|šest|sest|sedam|osam|devet|deset)\s+ekran/i.test(studioQuestion);
const intent=followup?(lastAppIntent+'\n'+studioQuestion).slice(0,1200):studioQuestion;
message('Ti',studioQuestion);return publicCreate(studioQuestion,mode,intent);
}
}
if(ownerPublicHost&&!active&&!prefersOffline&&!betaState.ready&&studioQuestion&&['create','change'].includes(requestedTask(studioQuestion))){
if(CLEA7PublicBrain.compactIntent(studioQuestion)&&!planConsent.checked&&!keepDraft.checked&&!webCheck.checked&&requestedTask(studioQuestion)==='create'){
message('Ti',studioQuestion);offerPlan(message('CLEA AI',''),studioQuestion,studioQuestion);return;
}
feedback.textContent='Veza nije dostupna. Za lokalnu izradu navedi naziv aplikacije, početna stanja i radnju svakog dugmeta.';status.textContent=feedback.textContent;return;
}
if(!active&&globalThis.CLEA7Workbench&&globalThis.CLEA7StudioTools&&['auto','tools'].includes(taskMode.value)&&studioQuestion){
try{const project=CLEA7Workbench.snapshot(),resolved=CLEA7StudioTools.resolve(studioQuestion,project.bil?.source||null,studioIntent);if(resolved)return studioOperation(studioQuestion,resolved);}
catch(error){feedback.textContent=error.message;return;}
}
if(!active){
if(taskMode.value==='tools'){feedback.textContent='Za ovu slobodnu izmjenu treba povezani model. Lokalno možeš zatražiti igrača i vrata, dodavanje komponente, pomjeranje ili promjenu udaljenosti. Ništa nije poslano.';return;}
if(taskMode.value==='examples'&&globalThis.CLEA7ChatTools?.canHandle(input.value.trim())){if(globalThis.CLEA7ChatTools.busy)return;return globalThis.CLEA7ChatTools.run();}
if(offlineHelp.checked&&['auto','chat'].includes(taskMode.value)){if(globalThis.CLEA7ChatTools?.busy)return;await offlineSubmit?.call(form,event);
if(ownerPublicHost&&!prefersOffline&&!webCheck.checked&&log.lastElementChild?.dataset.mode==='abstained')globalThis.CLEAIntent?.offer(log.lastElementChild.querySelector('div'),input,studioQuestion,hybridConsent,betaMemory.all());
return;}
if(['auto','chat'].includes(taskMode.value)){const question=input.value.trim();if(!question)return;if(question.length>1200){feedback.textContent='Poruka prelazi 1200 znakova.';return;}if(!ownerPublicHost){feedback.textContent='Model nije povezan. Uključi lokalni ili konfigurirani AI servis.';return;}return betaChat(question);}
feedback.textContent='Prvo poveži CLEA AI. Na HP-u otvori prečicu CLEA AI 9B; za telefon koristi „Otvori i na telefonu“.';elC('ready').textContent='Model nije povezan';return;
}
const question=input.value.trim();if(!question)return;
if(question.length>1200){feedback.textContent='Poruka prelazi 1200 znakova.';return;}
let action=requestedTask(question);if(action==='tools')action=globalThis.CLEA7Workbench?.project?.bil?'change':'create';
if(action==='change'&&!globalThis.CLEA7Workbench){feedback.textContent='Otvori postojeću aplikaciju u Studiju prije izmjene.';return;}
if(action==='change'&&(!sourceApproved.checked||approvedSource!==CLEA7.stable(CLEA7Workbench.snapshot()))){sourceApproved.checked=false;approvedSource=null;taskMode.value='change';taskMode.onchange();feedback.textContent='Odobri slanje izvora svom modelu, pa ponovo pošalji ovu sačuvanu poruku. Projekt nije promijenjen.';return;}
loading=true;submit.disabled=false;submit.textContent='Pošalji';check.disabled=true;publicCheck.disabled=true;
elC('stop').disabled=false;
message('Ti',question);input.value='';const body=message('BL CLEA AI','Obrađujem poruku…');
try{
const options={onDelta:(_delta,reply)=>{if(!interrupting)body.textContent=reply;},language:elC('language').value};
if(webCheck.checked)options.webQuery=webQuery.value.trim();
if(action==='create'||action==='change'){await authorApplication(body,question,action);feedback.textContent='Stvarni BIL prijedlog je provjeren i čeka tvoj pregled.';return;}
if(ownerPublicHost&&action==='chat')client.restoreHistory(betaMemory.wire());
const data=await client.ask(question,{...options,isolateHistory:action==='forum'});if(interrupting)return;decorateReply(body,data.reply);if(ownerPublicHost&&action==='chat')betaMemory.add(question,data.reply,persistence.checked);else persist();spokenReply=data.reply;readReply.disabled=false;if(autoSpeech.checked)speakReply();
if(action==='forum'){
const draft=CLEA7ForumAI.fromAnswer(data),label=document.createElement('p');label.textContent='AI NACRT ZA TECH · Nije objavljeno. Pregledaj prije korištenja.';
const area=document.createElement('textarea');area.rows=8;area.maxLength=12000;area.value=draft.body;area.setAttribute('aria-label','Uredi AI nacrt za TECH');
const copy=document.createElement('button');copy.type='button';copy.textContent='Kopiraj pregledani nacrt';copy.onclick=async()=>{const text='[AI odgovor: BL CLEA AI — pregledaj tačnost]\n\n'+area.value+'\n\n'+draft.sources.map(s=>s.title+': '+s.url).join('\n');try{await navigator.clipboard.writeText(text);copy.textContent='Nacrt je kopiran; objavu biraš na TECH-u.';}catch{area.focus();area.select();copy.textContent='Tekst je označen. Koristi sistemsko Kopiraj.';}};
const save=document.createElement('button');save.type='button';save.textContent='Preuzmi nacrt za pregled';save.onclick=()=>{const value={...draft,body:area.value},a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));a.href=url;a.download='clea-tech-ai-nacrt.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
const portal=document.createElement('a');portal.href='https://tech.brzoilokalno.com/';portal.textContent='Otvori TECH portal';portal.target='_blank';portal.rel='noopener noreferrer';
body.append(label,area,copy,save,portal);
}
if(data.sources.length){const citation=document.createElement('small');citation.textContent='Odobreni izvori: '+data.sources.map(x=>typeof x.path==='string'?x.path:'').filter(Boolean).join(', ');body.append(document.createElement('br'),citation);}
if(data.webSources.length){
const sources=document.createElement('div');sources.className='chat-web-sources';sources.append(document.createTextNode('Internetski izvori: '));
for(const source of data.webSources){try{const url=new URL(source.url);if(url.protocol!=='https:'||!['en.wikipedia.org','bs.wikipedia.org'].includes(url.hostname)||url.username||url.password||url.port)continue;const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=String(source.title||'Izvor');sources.append(link,document.createTextNode(' '));
if(runtimeAuthentication==='desktop-loopback'){const approve=document.createElement('button');approve.type='button';approve.textContent='Odobri izvor za trajno CLEA znanje';approve.onclick=async()=>{approve.disabled=true;try{await client.approvePublicSource(url.href);approve.textContent='Izvor je sačuvan na SSD-u s porijeklom';}catch(error){approve.textContent=error.message;approve.disabled=false;}};sources.append(approve);}
}catch{}}
body.append(sources);
}
if(data.internet.requested&&data.internet.status!=='retrieved'){const missing=document.createElement('small');missing.textContent=data.internet.status==='no_results'?'Javni upit nije našao odgovarajući izvor.':'Internetski izvor trenutno nije dostupan; pretraga nije uspjela.';body.append(document.createElement('br'),missing);}
if(data.learnedSources.length){const saved=document.createElement('small');saved.textContent='Korišteno odobreno znanje na SSD-u: '+data.learnedSources.map(x=>x.title).join(', ');body.append(document.createElement('br'),saved);}
feedback.textContent=data.transport==='hp'?'Odgovor BL CLEA AI servisa. Provjeri važne tvrdnje.':'Odgovor lokalnog servisa. Provjeri važne tvrdnje.';status.textContent=feedback.textContent;
}catch(error){body.textContent=error.message;
if(error.failedProposal){const details=document.createElement('details'),summary=document.createElement('summary'),code=document.createElement('pre');summary.textContent='Pregledaj odbijeni prijedlog i dijagnostiku';code.textContent=String(error.failedProposal).slice(0,12000);details.append(summary,code);const diagnostic=document.createElement('pre');diagnostic.textContent=JSON.stringify(error.attempts||[],null,2);details.append(diagnostic);body.append(details);}
feedback.textContent='Projekt nije promijenjen. Nije korišten drugi model ili rezervni predložak.';}
finally{if(interrupting)body.textContent='Odgovor je zaustavljen.';submit.disabled=false;submit.textContent='Pošalji';loading=false;check.disabled=false;publicCheck.disabled=!publicAvailable;elC('stop').disabled=true;drainQueued();}
},true);
elC('stop').addEventListener('click',()=>{contextEpoch++;queuedQuestion=null;if(loading&&(authorController||client.busy))interrupt();else{stopReplySpeech();authorController?.abort();client.cancel();}});
elC('clear').addEventListener('click',()=>{trial?.close();trial=null;resetStyle();globalThis.CLEA7SynthesisStudent?.clearTools?.();contextEpoch++;queuedQuestion=null;if(loading&&(authorController||client.busy))interrupt();closeAIPreview();stopReplySpeech();spokenReply='';betaMemory.clear();lastAppIntent='';mobileDraft=null;mobileDraftApproval=false;readReply.disabled=true;authorController?.abort();client.reset();persist();});
window.addEventListener('pagehide',()=>{stopReplySpeech();authorController?.abort();client.reset();});
})();
