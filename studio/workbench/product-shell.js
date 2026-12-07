'use strict';
/* Public product chrome over the existing Studio. No owner RPC or credentials. */
(function () {
  function ready() {
    const api = globalThis.CLEA7Workbench;
    const navigation = document.querySelector('nav[aria-label="Radni prostor"]');
    if (!api || !navigation || document.body.classList.contains('clea-product-studio')) return;
    document.body.classList.add('clea-product-studio');
    if(new URL(location.href).searchParams.get('audience')==='public')document.body.dataset.cleaAudience='public';
    const old = [...navigation.children], more = document.createElement('details');
    more.className = 'private-studio-tools';
    const summary = document.createElement('summary'), list = document.createElement('div');
    summary.textContent = 'Svi alati'; more.append(summary, list);
    const open = name => document.querySelector('[data-panel="' + name + '"]')?.click();
    const router=Object.freeze({open(name){
      if(!['clea-chat','draw','studio-start','bil','projects'].includes(name))return false;
      if(name==='projects')void api.projects();else open(name);
      const url=new URL(location.href);url.searchParams.set('workspace',name);history.replaceState(null,'',url);return true;
    }});
    globalThis.CLEA7ProductNavigation=router;
    const button = (text, action) => {
      const node = document.createElement('button'); node.type = 'button';
      node.textContent = text; node.onclick = action; return node;
    };
    const draw = old.find(n => n.dataset.panel === 'draw');
    draw.id = 'primary-draw'; draw.textContent = 'Draw';
    const code = old.find(n => n.dataset.panel === 'bil');
    const chat = old.find(n => n.dataset.panel === 'clea-chat');
    const home = old.find(n => n.id === 'studio-home');
    const run = document.getElementById('run-top'); run.textContent = 'Pokreni';
    navigation.replaceChildren(); if (home) navigation.append(home);
    navigation.append(draw); if (code) navigation.append(code);
    navigation.append(run); if (chat) navigation.append(chat); navigation.append(more);
    for (const node of old) if (![draw, code, chat, home].includes(node)) list.append(node);
    // Small screens retain the same controls and handlers behind one menu.
    // Move nodes instead of recreating forms, model state or project editors.
    const smallScreen=matchMedia('(max-width:600px)'), moved=[];
    const form=document.getElementById('chat-form'), options=document.createElement('details');
    options.className='chat-compact-options';
    const optionsTitle=document.createElement('summary');optionsTitle.textContent='Opcije razgovora';options.append(optionsTitle);
    function move(node,target){if(!node||moved.some(row=>row.node===node))return;const marker=document.createComment('CLEA responsive position');node.replaceWith(marker);target.append(node);moved.push({node,marker});}
    function compact(){
      if(smallScreen.matches){
        if(form&&!options.isConnected)form.prepend(options);
        const mode=document.getElementById('clea-ai-task-mode')?.closest('label');
        for(const node of [mode,document.getElementById('clea-ai-source-approved')?.closest('label'),document.querySelector('label[for="chat-language"]'),document.getElementById('clea-chat-speak-replies')?.closest('label'),document.getElementById('clea-chat-read-reply')])move(node,options);
        for(const node of [code,run,...['save','undo','redo'].map(id=>document.getElementById(id)),document.querySelector('.studio-topbar>a.primary')])move(node,list);
      }else{
        for(const {node,marker}of moved.splice(0))marker.replaceWith(node);
        options.remove();
      }
    }
    smallScreen.addEventListener('change',compact);
    const brand = document.querySelector('.studio-topbar>a');
    if (brand) {
      brand.href = '#studio'; brand.onclick = event => {event.preventDefault();home?.click();}; brand.replaceChildren();
      const icon = document.createElement('img'); icon.src = '../../clea-mark.svg';
      icon.alt = ''; icon.width = icon.height = 34;
      brand.append(icon, document.createTextNode('BL CLEA 7 · CLEA Studio'));
    }
    const downloads = document.querySelector('.studio-topbar>a.primary');
    if (downloads) { downloads.href = '#build'; downloads.textContent = 'Izvoz'; downloads.onclick = event => {event.preventDefault();open('build');}; }
    const connect = document.getElementById('clea-connect-model');
    const connectionSettings = document.getElementById('clea-ai-settings');
    if(connect&&connectionSettings)connectionSettings.append(connect);
    const focus = document.getElementById('sense-focus-companion');
    const launch = document.querySelector('body>[data-sense-touch-launch]');
    // One Studio switch controls live guidance. A modal must NOT cover the
    // canvas, Draw, BIL or project actions while Sense is enabled.
    if (focus) { focus.hidden = true; list.append(focus); }
    if (launch) { launch.hidden = true; list.append(launch); }
    const senseApi = globalThis.CLEA7SenseNavigation;
    if (senseApi?.startLive && senseApi?.stopLive) {
      const sense = button('Uključi Sense', () => {
        if (senseApi.isActive()) senseApi.stopLive();
        else senseApi.startLive(sense);
      });
      sense.id = 'private-studio-sense';
      sense.setAttribute('aria-pressed','false');
      sense.setAttribute('aria-label','Uključi Sense i nastavi raditi u Studiju uz govorne i vibracijske upute');
      sense.setAttribute('aria-controls','sense-guidance-caption');
      const updateSense = () => {
        const active = senseApi.isActive();
        sense.textContent = active ? 'Isključi Sense' : 'Uključi Sense';
        sense.setAttribute('aria-pressed',String(active));
        sense.setAttribute('aria-label',active ? 'Isključi Sense i zaustavi vođenje' : 'Uključi Sense i nastavi raditi u Studiju uz govorne i vibracijske upute');
      };
      document.addEventListener('sense:navigation-changed',updateSense);
      document.querySelector('.studio-topbar').append(sense);
      updateSense();
    }
    document.addEventListener('clea:workspace', event => {
      document.body.dataset.activePanel = event.detail.panel; more.open = false;
      draw.setAttribute('aria-pressed', String(['draw', 'design'].includes(event.detail.panel)));
    });
    // The existing start screen owns drafts/new identities. Never load a sample
    // or overwrite a saved app just because someone opened a presentation link.
    const feature = new URL(location.href).searchParams.get('feature');
    if (feature === 'depth') {
      const highlight = () => document.getElementById('studio-depth-start')?.scrollIntoView({block:'center'});
      setTimeout(highlight, 250);
    }
    try{const raw=sessionStorage.getItem('clea.dashboard.intent.v1');if(raw){sessionStorage.removeItem('clea.dashboard.intent.v1');const value=JSON.parse(raw);if(value&&value.mode==='create'&&typeof value.question==='string'&&value.question.length<=1200&&value.question.trim()&&Number.isFinite(value.createdAt)&&Date.now()-value.createdAt>=0&&Date.now()-value.createdAt<120000){sessionStorage.removeItem('clea-public-intent');open('clea-chat');const mode=document.getElementById('clea-ai-task-mode');if(mode){mode.value='create';mode.dispatchEvent(new Event('change'));}const input=document.getElementById('chat-question');if(input)input.value=value.question;const form=document.getElementById('chat-form'),send=document.getElementById('chat-send');if(send?.disabled){const wait=new MutationObserver(()=>{if(input?.value!==value.question){wait.disconnect();return;}if(!send.disabled){wait.disconnect();form?.requestSubmit();}});wait.observe(send,{attributes:true,attributeFilter:['disabled']});setTimeout(()=>wait.disconnect(),30000);}else form?.requestSubmit();}}}catch{}
    const question = sessionStorage.getItem('clea-public-intent');
    if (question) {
      sessionStorage.removeItem('clea-public-intent'); open('clea-chat');
      const input = document.getElementById('chat-question'); if (input) input.value = question;
    }
    if(new URLSearchParams(location.search).get('tool')==='resources'){open('draw');const library=document.getElementById('draw-resource-library');if(library){library.open=true;library.scrollIntoView({block:'nearest'});}}
    globalThis.CLEA7ProductEntry?.ready(router);
    compact();
  }
  // Workbench API exists before its asynchronous project chooser is ready.
  // Waiting for the explicit initialization signal avoids a mid-paint
  // switch between legacy chrome, splash, and the actual Studio start.
  if (globalThis.CLEA7StudioUiReady) ready();
  else globalThis.addEventListener('clea:studio-ready', ready, {once:true});
})();

// Keep the conversation and composer within the usable mobile viewport.
(function(){
 const room=document.querySelector('.clea-chat-room'),log=document.getElementById('chat-log');if(!room||!log)return;
 let scheduled=false,following=true;
 function fit(){scheduled=false;if(document.body.dataset.workspace!=='clea-chat'||innerWidth>600){room.style.removeProperty('--clea-chat-available');return;}const viewport=visualViewport,height=(viewport?.height||innerHeight)+(viewport?.offsetTop||0)-room.getBoundingClientRect().top-8;room.style.setProperty('--clea-chat-available',Math.max(200,Math.floor(height))+'px');if(following)log.scrollTop=log.scrollHeight;}
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(fit);}}
 log.addEventListener('scroll',()=>{following=log.scrollHeight-log.scrollTop-log.clientHeight<64;},{passive:true});
 new MutationObserver(()=>{if(following)requestAnimationFrame(()=>{log.scrollTop=log.scrollHeight;});}).observe(log,{childList:true,subtree:true,characterData:true});
 document.getElementById('chat-form')?.addEventListener('submit',()=>{following=true;queue();});
 new MutationObserver(queue).observe(document.body,{attributes:true,attributeFilter:['data-workspace']});
 addEventListener('resize',queue);visualViewport?.addEventListener('resize',queue);visualViewport?.addEventListener('scroll',queue);queue();
})();
