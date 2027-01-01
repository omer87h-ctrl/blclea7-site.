'use strict';
/* Exact founder activation. Same sentence and indicator as clea7500 Founder.
 * The phrase never becomes a public model turn or a web search. Durable notes
 * stay on the existing loopback Founder store; this page does not invent one. */
(()=>{
 const PHRASE='Founder Omer H 1N his Clea';
 const INDICATOR='CLEA FOUNDER MODE — Learning & Evolution';
 const SPELLING={
  neznam:'ne znam',neznaš:'ne znaš',nezna:'ne zna',nemože:'ne može',nemogu:'ne mogu',
  netreba:'ne treba',uvjek:'uvijek',riječnik:'rječnik',riješenje:'rješenje',
  'slijedeći put':'sljedeći put',sumljam:'sumnjam',predpostavka:'pretpostavka'
 };
 const SPELL=new RegExp('\\b(?:'+Object.keys(SPELLING).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\\b','giu');
 const PRIVATE=/(?:@|:\/\/|\b(?:lozink\w*|šifr\w*|sifr\w*|password|passphrase|token|tajna|api[ _-]?(?:key|ključ|kljuc)|bearer|authorization|jmbg|iban|telefon|adresa|private[ _-]?key|gh[pousr]_|github_pat_|sk-)\b|(?:\d[ .()/+-]*){7}|[\w-]{32,})/iu;
 function phrase(value){
  return typeof value==='string'&&value.normalize('NFC').trim()===PHRASE;
 }
 function normalize(value){
  return String(value).normalize('NFC').replace(SPELL,word=>{
   const next=SPELLING[word.toLocaleLowerCase('bs')]||SPELLING[word.toLowerCase()]||word;
   if(word===word.toLocaleUpperCase('bs')&&word!==word.toLocaleLowerCase('bs'))return next.toLocaleUpperCase('bs');
   return word[0]===word[0].toLocaleUpperCase('bs')?next[0].toLocaleUpperCase('bs')+next.slice(1):next;
  });
 }
 function lesson(text){
  const raw=String(text||'').normalize('NFC').trim();
  if(!raw||raw.length>1600)throw Error('Upiši poruku do 1600 znakova.');
  if(phrase(raw))throw Error('To je aktivacijska rečenica, ne zapis.');
  if(PRIVATE.test(raw))throw Error('Izostavi privatne podatke, veze i pristupne ključeve.');
   const DEVELOPMENT=/^(?:popravi|pobolj[šs]aj|unaprijedi|ispravi gre[šs]ku|analiziraj za[šs]to|prona[đd]i na[čc]in|promijeni na[čc]in)\b/iu;
   if(DEVELOPMENT.test(raw)){
    return {domain:'CLEA Evolution History',kind:'evolution',text:normalize(raw),original:raw,command:'python -m clea7.evolution enqueue '+JSON.stringify(normalize(raw))};
   }
   const rules=[
    ['Founder Language',/^nau[čc]i (?:ovu )?(?:rije[čc]|re[čc]|izraz)(?=\s|$)[\s:,.–—-]*(.*)/isu],
    ['Founder Creativity',/^(?:zapamti (?:ovu )?)?idej[au](?=\s|$)[\s:,.–—-]*(.*)/isu],
    ['Founder Humor',/^(?:humor|ironija|[šs]ala)(?=\s|$)[\s:,.–—-]*(.*)/isu],
    ['Founder Principles',/^(?:princip|pravilo)(?=\s|$)[\s:,.–—-]*(.*)/isu],
    ['Founder Corrections',/^(?:ispravka|ispravak|ispravi svoje razumijevanje|nemoj ponavljati ovu gre[šs]ku)(?=\s|$)[\s:,.–—-]*(.*)/isu],
    ['CLEA Knowledge',/^(?:zapamti|nau[čc]i)(?=\s|$)[\s:,.–—-]*(.*)/isu]
   ];
   for(const [domain,pattern] of rules){
    const match=raw.match(pattern);
    if(match){
     const body=(match[1]||'').trim();
     if(!body)throw Error('Dodaj sadržaj koji želiš sačuvati za pregled.');
     return {domain,text:normalize(body),original:raw};
    }
   }
   return {domain:'Founder Language',text:normalize(raw),original:raw};
  }
 function logFor(form){
  return form?.closest('main,body')?.querySelector('#home-chat-log, #chat-log')||document.getElementById('home-chat-log')||document.getElementById('chat-log');
 }
 function present(form){
  const doc=form?.ownerDocument||document;
  const log=logFor(form);
  if(!log)return;
  const article=doc.createElement('article');
  article.className=log.id==='home-chat-log'?'home-message':'chat-message assistant';
  article.dataset.mode='founder';
  const title=doc.createElement('p');
  title.textContent='CLEA';
  const body=doc.createElement('div');
  const mark=doc.createElement('strong');
  mark.textContent=INDICATOR;
  const note=doc.createElement('p');
  note.textContent='Rečenica nije otišla u model ni na internet. Trajno učenje, odobrenje i vraćanje zapisa ostaju na postojećem HP Founderu (samo lokalni preglednik i jednokratni kod: python -m clea7.clea7500 --founder-code). Javni servis tu bazu ne otvara i ne pravim zamjensku.';
  const label=doc.createElement('label');
  label.textContent='Ispravka ili lekcija za pregled';
  const field=doc.createElement('textarea');
  field.maxLength=1600;field.rows=3;field.autocomplete='off';field.spellcheck=false;
  field.setAttribute('aria-label','Ispravka ili lekcija za pregled');
  label.append(field);
  const button=doc.createElement('button');
  button.type='button';button.textContent='Pripremi ispravku';
  const out=doc.createElement('p');
  out.setAttribute('role','status');
   button.onclick=()=>{
    try{
     const item=lesson(field.value);
     out.textContent=item.kind==='evolution'
      ? item.domain+' · Evolution prijedlog: '+item.command+' · nije poslano javnom modelu niti izvršeno bez odobrenja na HP-u.'
      : item.domain+' · '+item.text+' · nije poslano javnom modelu niti upisano u HP bazu.';
     field.value='';
    }catch(error){out.textContent=error.message;}
   };
  body.append(mark,note,label,button,out);
  article.append(title,body);
  log.append(article);
  log.scrollTop=log.scrollHeight;
  field.focus();
 }
 globalThis.CLEAFounderGate=Object.freeze({phrase,normalize,lesson,present,PHRASE,INDICATOR});
 if(!globalThis.document)return;
 document.addEventListener('submit',event=>{
  const form=event.target;
  if(!(form instanceof HTMLFormElement))return;
  const field=form.querySelector('#home-question, #chat-question, #question');
  if(!field||!phrase(field.value))return;
  event.preventDefault();
  event.stopImmediatePropagation();
  field.value='';
  present(form);
 },true);
})();
