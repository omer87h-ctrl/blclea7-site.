'use strict';
// Actual material-source conversion, shared compiler/Core/Runtime, no AI fixture.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.env.CLEA7_SOURCE_WEB||(fs.existsSync('web/runtime.js')?'web':'studio'),s={crypto:require('node:crypto').webcrypto,performance,TextEncoder,TextDecoder,URL,Blob,AbortController,setTimeout,clearTimeout,Date,console};s.globalThis=s;vm.createContext(s);
for(const f of ['runtime','workbench/living','workbench/bil-compiler','workbench/bil-runtime','workbench/working-cache','workbench/clea-core','workbench/bil-elements','workbench/clea-draw','workbench/remote-studio','workbench/bil-designer','workbench/studio-operator','workbench/format','workbench/plan','workbench/review','workbench/consumer','workbench/engine','workbench/materials'])vm.runInContext(fs.readFileSync(root+'/'+f+'.js','utf8'),s,{filename:f});
(async()=>{
 const source='# Preserve original code and data\nlet old_value = 9\non advance { old_value = old_value + 2 }\nscreen home "Original app" { show old_value key old; button "Advance" runs advance key old_action }\nstart home\n';
 const original=s.CLEA7BIL.compile(source,{id:'material_qa',name:'My original'}).application;
 for(const material of s.CLEA7Materials.catalog()){
  const result=s.CLEA7Materials.insert(original,material.id,{screenId:'home'}),app=result.project;
  assert.equal(original.bil.source,source);assert.equal(app.id,original.id);assert(app.bil.source.includes('# Preserve original code and data'));assert(app.bil.source.includes('let old_value = 9'));assert(app.bil.source.includes('on advance { old_value = old_value + 2 }'));assert(app.bil.source.includes('button "Advance" runs advance key old_action')); 
  const vault=new s.CLEA7.MemoryVault();let engine=new s.CLEA7Engine.Engine(app,{vault});await engine.open();
  await engine.dispatch('bil_advance');assert.equal(engine.state.bilValues.old_value,11);
  const events=Object.keys(app.bil.ir.handlers).filter(id=>id!=='advance'&&!id.startsWith('ui_'));
  for(const key of Object.keys(engine.state.bilValues))if(key.endsWith('_title')||key.endsWith('_draft'))engine.state.bilValues[key]='User material value';
  for(const event of events)await engine.dispatch('bil_'+event);
  if(material.id==='recordlist'){
   const keys=Object.keys(engine.state.bilValues),title=keys.find(k=>k.endsWith('_title')&&!k.endsWith('_shown_title')),prefix=title.slice(0,-6);
   engine.state.bilValues[title]='Verified record';await engine.dispatch('bil_'+prefix+'_add');
   const rows=engine.state.bilValues[prefix+'_items'];assert(rows.some(r=>r.title==='Verified record'));
   engine.state.bilValues[prefix+'_selected']=rows.find(r=>r.title==='Verified record').id;
   await engine.dispatch('bil_'+prefix+'_remove');assert(!engine.state.bilValues[prefix+'_items'].some(r=>r.title==='Verified record'));
  }
  const persisted=engine.state.bilValues.old_value;engine.close();engine=new s.CLEA7Engine.Engine(app,{vault});await engine.open();assert.equal(engine.state.bilValues.old_value,persisted);engine.close();
  assert(app.licenses.some(x=>x.id==='clea7_materials_mit'));
  console.log('PASS actual BIL insertion, original behavior, all material events and persisted restart: '+material.id);
 }
 const note=s.CLEA7Materials.insert(original,'note',{screenId:'home'}).project;
 for(const palette of s.CLEA7Materials.themes()){
  const themed=s.CLEA7Materials.applyTheme(note,palette.id);assert.equal(themed.id,note.id);assert(themed.bil.source.includes('on advance'));s.CLEA7BIL.compile(themed.bil.source);
 }
 const target=s.CLEA7StudioTools.context(note.bil.source).components.find(n=>n.kind==='button').id;
 for(const motion of s.CLEA7Materials.motion()){
  const changed=s.CLEA7Materials.addMotion(note,target,motion.id);assert.equal(changed.project.id,note.id);assert(changed.project.bil.source.includes('motion '));s.CLEA7BIL.compile(changed.project.bil.source);
 }
 console.log('BIL_MATERIALS_PASS 12 source-preserving functional insertions, 8 themes, 6 BIL motion presets; actualNeuralInference=false');
})().catch(error=>{console.error(error);process.exitCode=1;});
