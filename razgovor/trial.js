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
// Only round-trip Studio's static Draw output. Never run arbitrary pasted BIL
// in LIVE mode or discard additional logic, comments, bindings or gestures.
function drawingPlan(source){
 const page=s.CLEA7BIL.compile(source).ir.ui.screens[0],art=page?.children[0];
 if(art?.id!=='bilui_artwork'||art.type!=='space'||art.children.length<3||art.children.length>18)return;
 const children=[];
 for(const n of art.children){
  if(n.type!=='drawing'||!n.closed||!n.style||!/^#[0-9a-f]{6}$/i.test(n.fill))return;
  const {x,y,width,height}=n.style;
  if(![x,y,width,height].every(Number.isFinite)||x<0||y<0||width<1||height<1||x+width>800||y+height>500)return;
  if(n.motion&&!['fade','slide','scale'].includes(n.motion.preset))return;
  const layer={kind:'drawing',id:'layer_'+children.length,label:n.label,points:n.points,closed:true,
   fill:n.fill,ink:n.ink,weight:n.weight,style:{x,y,width,height}};
  if(n.motion)layer.motion={...n.motion};
  children.push(layer);
 }
 const plan={format:'clea7.studio-tools/1',operations:[
  {tool:'project.create',grammar:'classic',screen:'home',title:page.label},
  {tool:'ui.compose',screen:'home',nodes:[{kind:'space',id:'artwork',label:art.label,size:[800,500],children}]}
 ],checks:[]};
 return s.CLEA7StudioTools.emit(plan).source===source?plan:null;
}
function drawEditor(host,source,accept,make){
 let plan;
 try{plan=drawingPlan(source);}catch{return;}
 if(!plan)return;
 const layers=plan.operations[1].nodes[0].children;
 const section=make('details',''),fields=make('div',''),surface=make('div',''),status=make('p','');
 section.dataset.drawEditor='true';
 status.setAttribute('role','status');
 section.append(make('summary','DRAW · Uredi slojeve i animaciju'),
  make('p','Vektorski nacrt 800 × 500. X i Y se mjere od gornjeg lijevog ugla. Promjene ostaju u ovoj kartici.'),fields);
 function field(caption,type,min,max){
  const label=make('label',caption),el=make(type==='select'?'select':'input','');
  if(type!=='select')el.type=type;
  if(type==='number'){el.min=min;el.max=max;el.step='any';el.required=true;}
  label.append(el);fields.append(label);return el;
 }
 function option(el,value,caption){const o=make('option',caption);o.value=value;el.append(o);}
 const select=field('Sloj','select'),fill=field('Ispuna','color'),x=field('X','number',0,799),y=field('Y','number',0,499);
 const width=field('Širina','number',1,800),height=field('Visina','number',1,500);
 const motion=field('Ulazna animacija','select'),duration=field('Trajanje (ms)','number',1,2000);
 duration.step='1';
 layers.forEach((n,i)=>option(select,i,(i+1)+' · '+n.label));
 for(const [key,title] of Object.entries({none:'Bez animacije',fade:'Pojavljivanje',slide:'Klizanje',scale:'Uvećanje'}))option(motion,key,title);
 const show=make('button','Prikaži izmjene'),save=make('button','Provjeri i dodaj novi nacrt');
 show.type=save.type='button';
 section.append(show,save,status,surface);host.append(section);
 let index=0;
 function load(){
  const n=layers[index];
  fill.value=n.fill;
  x.value=n.style.x;y.value=n.style.y;width.value=n.style.width;height.value=n.style.height;
  motion.value=n.motion?.preset||'none';duration.value=n.motion?.duration||700;
  duration.disabled=motion.value==='none';
 }
 function update(){
  const n=layers[index],w=width.valueAsNumber,h=height.valueAsNumber;
  const left=x.valueAsNumber,top=y.valueAsNumber;
  if(![x,y,width,height].every(el=>el.validity.valid)||left+w>800||top+h>500){
   status.textContent='Sloj mora ostati unutar okvira 800 × 500.';return false;
  }
  if(motion.value!=='none'&&!duration.validity.valid){
   status.textContent='Trajanje treba biti cijeli broj od 1 do 2000 ms.';return false;
  }
  n.style={x:left,y:top,width:w,height:h};
  if(n.fill.toLowerCase()!==fill.value){
   if(n.ink===n.fill)n.ink=fill.value;
   n.fill=fill.value;
  }
  if(motion.value==='none')delete n.motion;
  else n.motion={preset:motion.value,duration:duration.valueAsNumber};
  return true;
 }
 load();
 select.onchange=()=>{if(!update()){select.value=index;return;}index=Number(select.value);load();};
 motion.onchange=()=>{duration.disabled=motion.value==='none';};
 fields.oninput=()=>{surface.replaceChildren();status.textContent='';};
 async function render(add){
  if(show.disabled||!update())return;
  const controls=section.querySelectorAll('input,select,button');
  controls.forEach(el=>el.disabled=true);
  status.textContent='Provjeravam BIL u Runtimeu…';
  let engine;
  try{
   const candidate=await s.CLEA7AppAuthoring.operate(plan,{mode:'create'});
   if(!section.isConnected)return;
   candidate.previewOnly=true;
   if(add){
    accept(candidate);
    status.textContent='Novi nacrt je u razgovoru. Izvornik je sačuvan.';return;
   }
   engine=new s.CLEA7Engine.Engine(candidate.application,{vault:new s.CLEA7.MemoryVault(),modules:null,cacheEnabled:false});
   await engine.open();
   if(!section.isConnected)return;
   s.CLEA7Engine.mount(surface,engine);
   const states=engine.bilPresentation.map(n=>n.appearance?.motion||n.motion);
   status.textContent=states.includes('reduced-motion')?'Smanjeno kretanje je uključeno.':
    states.includes('playing')?'Runtime je pokrenuo animaciju.':
    layers.some(n=>n.motion)?'Animacija nije pokrenuta. Prikazan je statičan nacrt.':'Pregled u Runtimeu.';
   surface.scrollIntoView({block:'nearest'});
   const active=engine;
   Promise.allSettled(active.motion.map(a=>a.finished)).then(()=>active.close());
   engine=null;
  }catch(e){status.textContent='Nacrt nije promijenjen. '+String(e.message||e).slice(0,240);}
  finally{
   engine?.close();controls.forEach(el=>el.disabled=false);
   duration.disabled=motion.value==='none';
  }
 }
 show.onclick=()=>render(false);save.onclick=()=>render(true);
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
 if(verified&&previewOnly&&source&&!s.CLEA7Workbench)drawEditor(host,source,accept,make);
 section.append(title,area,run,restore,note);host.append(section);
}
s.CLEATrial=Object.freeze({prepare,editor});
})(globalThis);
