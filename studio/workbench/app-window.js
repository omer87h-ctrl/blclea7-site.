'use strict';
// Same-origin external-script host: works under the site's existing CSP.
// The explicit window action supplies a session-only snapshot, never owner RPC.
(async()=>{
 const state=document.getElementById('application-state'),error=document.getElementById('application-error');
 try{
  const id=new URL(location.href).searchParams.get('view');
  if(!/^view_[A-Za-z0-9_]{1,100}$/.test(id||''))throw Error('Otvori aplikaciju iz svog CLEA razgovora.');
  const key='clea.app-window.'+id,raw=sessionStorage.getItem(key);sessionStorage.removeItem(key);
  history.replaceState(null,'',location.pathname);
  if(!raw||raw.length>2097152)throw Error('Snapshot aplikacije nije dostupan. Otvori ga ponovo iz razgovora.');
  const payload=JSON.parse(raw);
  if(payload.format!=='clea7.app-window/1')throw Error('Nepodržan projekat.');
  const app=CLEA7Standalone.checked(payload.application);
  document.title=app.name+' · CLEA';document.getElementById('application-name').textContent=app.name;
  const root=document.getElementById('app');
  // Use the original production Runtime and its project-scoped local storage.
  const engine=new CLEA7Engine.Engine(app,{modules:null,diagnosticsMode:'production',
   notify:text=>{error.textContent=text;},render:value=>CLEA7Engine.mount(root,value)});
  await engine.open();
  state.textContent=engine.vault.persistent?'Pokrenuta · lokalno čuvanje uključeno':'Pokrenuta · podaci ostaju u ovoj sesiji';
  if(!engine.vault.persistent)error.textContent='Preglednik nije omogućio trajno čuvanje podataka.';
  root.tabIndex=-1;root.focus({preventScroll:true});
  globalThis.CLEA7ApplicationWindow=Object.freeze({get engine(){return engine;},sourceSHA256:await CLEA7.digest(app.bil.source)});
  addEventListener('pagehide',()=>engine.close(),{once:true});
 }catch(problem){state.textContent='Aplikacija nije pokrenuta';error.textContent=problem.message;}
})();
