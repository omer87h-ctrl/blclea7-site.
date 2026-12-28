const assert=require('node:assert/strict');
const zlib=require('node:zlib');
require('../studio/workbench/clea-visual.js');
require('../studio/workbench/public-studio-brain.js');
const {route,paint}=CLEA7Visual;
for(const q of ['generiši sliku jabuke','napravi obicnu jabuku','hajde generisi jabuku','Generate an image of an apple']){
 assert.equal(route(q).kind,'raster',q);
 assert.equal(route(q).key,'jabuka',q);
}
assert.equal(route('nacrtaj jabuku').kind,'vector');
assert.equal(route('nacrtaj mi sliku jabuke').kind,'raster');
assert.equal(route('napravi kalkulator'),null);
assert.equal(route('Kako se pravi slika?'),null);
const picture=paint(route('generiši sliku jabuke'));
assert.equal(picture.kind,'raster');
assert.ok(picture.url.startsWith('data:image/png;base64,'));
assert.ok(picture.bytes[0]===137&&picture.bytes[1]===80);
const ihdr=picture.bytes.indexOf(73); // not reliable
function decode(bytes){
 const sig=[137,80,78,71,13,10,26,10];
 assert.deepEqual([...bytes.subarray(0,8)],sig);
 let at=8,width,height,idat=[];
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 while(at<bytes.length){
  const len=view.getUint32(at);const type=Buffer.from(bytes.subarray(at+4,at+8)).toString();
  const data=bytes.subarray(at+8,at+8+len);
  if(type==='IHDR'){width=view.getUint32(at+8);height=view.getUint32(at+12);assert.equal(data[8],8);assert.equal(data[9],2);}
  if(type==='IDAT')idat.push(data);
  at+=12+len;
 }
 const raw=zlib.inflateSync(Buffer.concat(idat.map(x=>Buffer.from(x))));
 assert.equal(raw.length,(width*3+1)*height);
 let red=0,green=0;
 for(let y=0;y<height;y++){
  const row=y*(width*3+1);
  assert.equal(raw[row],0);
  for(let x=0;x<width;x++){
   const i=row+1+x*3,r=raw[i],g=raw[i+1],b=raw[i+2];
   if(r>150&&g<90&&b<90)red++;
   if(g>100&&r<80&&b<90)green++;
  }
 }
 return {width,height,red,green};
}
const apple=decode(picture.bytes);
assert.ok(apple.red>4000,'apple body pixels '+apple.red);
assert.ok(apple.green>40,'leaf pixels '+apple.green);
const plan=CLEA7PublicBrain.checkedVector('nacrtaj jabuku');
assert.equal(plan.operations[0].tool,'project.create');
assert.equal(plan.operations[1].tool,'ui.compose');
assert.ok(plan.operations[1].nodes[0].children.length>=5);
assert.equal(CLEA7PublicBrain.checkedVector('napravi kalkulator'),null);
console.log('visual ok',apple);
