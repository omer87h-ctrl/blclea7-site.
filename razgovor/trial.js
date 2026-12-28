'use strict';
// Only locally authored numeric events can run here. Do not evaluate model text,
// replay a saved project, mount device modules or share trial state with chat providers.
(function(s){
const norm=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/\s+/g,' ').trim();
function prepare(proposal){
 if(proposal?.modelProfile!=='CLEA7500 events'||proposal.sourceOrigin!=='clea-synthesis-student'||proposal.previewOnly)return null;
 const app=proposal.application;
 if(!app||app.remote||!app.bil?.ir||app.bil.ir.ui?.screens?.length!==1)return null;
 const nodes=app.bil.ir.ui.screens[0].children,fields=[],actions=new Map();
 for(const [i,n] of nodes.entries()){
  if(n.type==='heading')continue;
  if(n.type==='view'&&/^value_[0-3]$/.test(n.target)&&nodes[i-1]?.type==='heading'){
   fields.push([n.target,nodes[i-1].label]);continue;
  }
  if(n.type!=='button'||!/^action_[0-6]$/.test(n.handler)||actions.has(norm(n.label)))return null;
  const ops=app.bil.ir.handlers[n.handler],op=ops?.[0];
  if(ops?.length!==1||op.op!=='STORE'||!fields.some(([k])=>k===op.target.name))return null;
  const expr=op.value,lit=expr.op==='CONST'?expr:expr.right;
  if(lit?.op!=='CONST'||!Number.isSafeInteger(lit.value))return null;
  if(expr!==lit&&(expr.op!=='BINARY'||!['+','-','*'].includes(expr.operator)||expr.left?.op!=='LOAD'||expr.left.name!==op.target.name))return null;
  actions.set(norm(n.label),{label:n.label,flow:'bil_'+n.handler,key:op.target.name,op:expr.operator||'=',amount:lit.value});
 }
 if(!actions.size||!fields.length)return null;
 const names=[...actions.values()].map(a=>a.label).join(', ');
 let history=[],closed=false,running=false,engine;
 const describe=values=>fields.map(([key,label])=>label+' = '+values[key]).join(' · ');
 function command(text){
  const q=norm(text).replace(/[.!?]+$/,'');
  if(/^(?:stanje (?:testa|probe|aplikacije)|pokazi stanje|test status)$/.test(q))return {steps:[]};
  if(/^(?:ponisti (?:zadnju|posljednju) (?:probu|radnju)|undo test)$/.test(q))return {undo:true};
  const m=q.match(/^(testiraj|isprobaj|probaj|pritisni|klikni|test|press)\s+(?:dugme |tipku |button )?(.+)$/);
  if(!m)return null;
  const steps=[];
  for(const term of actions.has(m[2])?[m[2]]:m[2].split(/\s*(?:,|;|→)\s*|\s+(?:pa|zatim|onda|i|then|and)\s+/)){
   const count=term.match(/^(.+?)\s+(\d{1,2})\s*(?:puta|put|x|times)$/);
   const a=actions.get(term)||actions.get(count?.[1]);
   if(!a)return /^(testiraj|isprobaj|probaj|test)$/.test(m[1])&&!steps.length?null:{error:'Dostupna dugmad su '+names+'.'};
   const times=actions.has(term)?1:Number(count[2]);
   if(!times||steps.length+times>20)return {error:'U jednoj poruci možeš probati do 20 pritisaka.'};
   for(let i=0;i<times;i++)steps.push(a);
  }
  return {steps};
 }
 async function run(cmd){
  if(closed||running||cmd.error)return cmd.error||'Proba nije dostupna.';
  if(cmd.undo&&!history.length)return 'Još nema radnje za poništavanje.';
  const next=cmd.undo?history.slice(0,-1):history.concat(cmd.steps);
  if(next.length>60)return 'Dostignuto je 60 radnji. Pokreni novu probu.';
  running=true;
  try{
   engine=new s.CLEA7Engine.Engine(app,{vault:new s.CLEA7.MemoryVault(),reality:'SHADOW',modules:null,cacheEnabled:false});
   await engine.open();
   const expected={...engine.state.bilValues};
   for(const action of next){
    if(closed)throw Error();
    const {key,op,amount,flow}=action,v=expected[key];
    expected[key]=op==='+'?v+amount:op==='-'?v-amount:op==='*'?v*amount:amount;
    if(!Number.isSafeInteger(expected[key]))throw Error();
    await engine.dispatch(flow);
    if(fields.some(([k])=>engine.state.bilValues[k]!==expected[k]))throw Error();
   }
   if(closed)throw Error();
   history=next;
   return 'Proba u Runtimeu · '+describe(engine.state.bilValues)+'\n'+(cmd.undo?'Poništena posljednja radnja.':cmd.steps.map(a=>a.label).join(' → ')||'Dugmad: '+names);
  }catch{return 'Izvršavanje nije potvrđeno. Zadržano je prethodno stanje probe.';}
  finally{engine?.close();engine=null;running=false;}
 }
 return {command,run,close(){closed=true;engine?.close();history=[];},hint:'Odvojena proba u razgovoru. Napiši „Pritisni '+actions.values().next().value.label+'“, „Stanje probe“ ili „Poništi zadnju radnju“. Projekt se ne mijenja.'};
}
function editor(host,source,accept,previewOnly=false,verified=true){
 const doc=host.ownerDocument;
 const make=(tag,caption)=>{const el=doc.createElement(tag);el.textContent=caption;return el;};
 const area=make('textarea',''),run=make('button','Provjeri i pokreni'),restore=make('button','Vrati provjereni kod'),note=make('p','Kod ostaje u ovoj kartici. Primjena na projekt traži poseban pregled.');
 const section=make('details',''),title=make('summary','BIL radionica');
 section.dataset.bilLab='true';section.open=!source;
 area.value=source;area.rows=12;area.spellcheck=false;area.maxLength=131072;
 area.setAttribute('aria-label','BIL izvor');area.style.cssText='box-sizing:border-box;width:100%;min-width:0;max-height:45vh;font-family:monospace;white-space:pre;overflow:auto';
 note.setAttribute('role','status');
 let stable=verified?source:"";
 restore.type=run.type='button';restore.disabled=!stable;
 restore.onclick=()=>{area.value=stable;area.focus();note.textContent='Vraćen je posljednji provjereni izvor.';};
 run.onclick=async()=>{
  if(run.disabled||!area.value.trim())return;
  const input=area.value,project=s.CLEA7Workbench?.snapshot?.()||null;
  run.disabled=restore.disabled=area.readOnly=true;note.textContent='Kompajliram i provjeravam BIL…';
  try{
   const candidate=await s.CLEA7AppAuthoring.adopt(input,{project,previewOnly});
   if(!section.isConnected||area.value!==input)return;
   if(candidate.application.remote)throw Error('U radionici su dozvoljene samo lokalne aplikacije.');
   if(project&&s.CLEA7.stable(project)!==s.CLEA7.stable(s.CLEA7Workbench.snapshot()))throw Error('Projekt je izmijenjen. Ponovi provjeru.');
   stable=input;
   note.textContent='Provjera je prošla. Otvoren je novi prijedlog bez promjene izvornog projekta.';
   accept(candidate);
  }catch(e){
   note.textContent='Provjera nije prošla. '+String(e.message||e).slice(0,320);
   area.focus();
  }finally{run.disabled=area.readOnly=false;restore.disabled=!stable;}
 };
 section.append(title,area,run,restore,note);host.append(section);
}
s.CLEATrial=Object.freeze({prepare,editor});
})(globalThis);
