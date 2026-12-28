function verify(s){
const v=s.CLEA7Visual,b=s.CLEA7PublicBrain;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
for(const name of ['miša','mrava','zgrade','bakrenog kompasa','svjetionika na stijeni','jabuke i kruške']){
 const spec=v.route('Generiši mi sliku '+name);
 check(spec.kind==='vector'&&b.vectorIntent(spec.drawPrompt)&&spec.drawPrompt.includes(name),name);
 check(v.paint(spec)===null&&v.vectorDocument(spec.drawPrompt)===null,'substitution '+name);
}
const p=b.checkedVector('Nacrtaj jabuku');
const emitted=s.CLEA7StudioTools.emit(p);
const art=s.CLEA7BIL.compile(emitted.source).ir.ui.screens[0].children.find(n=>n.id==='bilui_artwork'&&n.type==='space');
check(art.children.every(n=>n.type==='drawing'&&n.closed),'compiled artwork');
const buf=v.renderLayers(art.children);
check(buf.length>100000&&buf[0]===137&&buf[1]===80,'PNG');
const rows=['Opiši grad','Luka se zove Modrina.','Napiši naslov','More','Skrati','Val','Druga ideja','Plima'].map((content,i)=>({role:i%2?'assistant':'user',content}));
for(const h of [b.conversationContext('Gdje je Modrina?',{all:()=>rows}).history,b.cloudConversation('Gdje je Modrina?',rows,true).history])check(h.some(m=>m.content.includes('Luka')),'lost referent');
check(b.cloudConversation('Šta sada?',rows,false)===null,'consent');
check(!b.reviewedText('Ja sam GPT-4.',true),'identity');
check(b.reviewedText('Razumem ovaj primer.',true)==='Razumijem ovaj primjer.','language');
const tiny=v.vectorDocument('Nacrtaj jabuku');
for(const part of tiny.layers)part[2]=part[2].map(n=>Math.round(n/3));
let reason;
try{b.vectorPlan(JSON.stringify(tiny));}catch(e){reason=e.message;}
check(reason==='Subject too small','undersize detection');
const repaired=b.vectorPlan(JSON.stringify(tiny),[],true);
const compiled=s.CLEA7BIL.compile(s.CLEA7StudioTools.emit(repaired).source);
check(compiled.ir.ui.screens[0].children[0].children[0].style.height>=350,'fit');
return buf.length;
}
require("../studio/workbench/bil-compiler.js");require("../studio/workbench/studio-operator.js");require("../studio/workbench/clea-visual.js");require("../studio/workbench/public-studio-brain.js");verify(globalThis);
