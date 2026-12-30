// Lower optional curves to the existing editable Draw polygon wire format.
// All transforms use one scale for the entire illustration, including widths.
function ribbon([x0,y0,x1,y1,x2,y2,w0,w1=w0]){
 if(!(w0>=2&&w1>=2&&Math.max(w0,w1)<=300))throw Error('stroke width');
 const left=[],right=[];
 for(let i=0;i<=16;i++){
  const t=i/16,u=1-t;
  const x=u*u*x0+2*t*u*x1+t*t*x2,y=u*u*y0+2*t*u*y1+t*t*y2;
  const dx=u*(x1-x0)+t*(x2-x1),dy=u*(y1-y0)+t*(y2-y1);
  const length=Math.hypot(dx,dy);
  if(length<.1)throw Error('folded tangent');
  const r=(u*w0+t*w1)/(2*length);
  left.push([x-dy*r,y+dx*r]);
  right.push([x+dy*r,y-dx*r]);
 }
 return left.concat(right.reverse()).flat();
}
function smooth(p){
 // Two corner-cutting passes preserve the input convex hull.
 for(let pass=0;pass<2;pass++){
  const next=[];
  for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length;
   for(const f of [.25,.75])next.push(p[i]*(1-f)+p[j]*f,p[i+1]*(1-f)+p[j+1]*f);
  }
  p=next;
 }
 return p;
}
// Connect appendages to the actual outline by intersecting cross-sections.
// Work in a local frame with the requested exterior facing positive x.
function attach([kind,index,side,reach,width,bend=0,tip=width/2],layers){
 const vertical=side==='top'||side==='bottom';
 const sign=side==='left'||side==='top'?-1:1;
 if(!Number.isInteger(index)||!layers[index]||!['top','right','bottom','left'].includes(side)||
    ![reach,width,bend,tip].every(Number.isFinite)||reach<10||reach>600||
    Math.abs(bend)>500||width<2||width>200||tip<1||tip>200)throw Error('attachment');
 const p=layers[index][2],x=[],y=[];
 for(let i=0;i<p.length;i+=2){
  x.push(sign*p[i+Number(vertical)]);
  y.push(p[i+Number(!vertical)]);
 }
 const back=Math.min(...y),size=Math.max(...y)-back;
 function edge(fraction){
  const v=back+fraction*size;
  let first=Infinity,last=-Infinity;
  for(let i=0,j=y.length-1;i<y.length;j=i++){
   if((y[i]>v)===(y[j]>v))continue;
   const u=x[i]+(v-y[i])*(x[j]-x[i])/(y[j]-y[i]);
   first=Math.min(first,u);last=Math.max(last,u);
  }
  if(!(last>first))throw Error('no contour');
  return [last-Math.min(width*.28,(last-first)*.25),v];
 }
 const out=Math.max(...x);
 let stroke;
 if(kind==='loop'){
  const [a,b]=edge(.22),[c,d]=edge(.78);
  const w=Math.min(width,(d-b)*.30,reach*.38);
  // B(0.5) = .25 A + .5 control + .25 C.
  stroke=ribbon([a,b,2*(out+reach)-(a+c)/2,(b+d)/2,c,d,w]);
 }else{
  const [a,b]=edge(.5);
  stroke=ribbon([a,b,out+reach*.6,b,out+reach,b-bend,width,Math.max(2,tip)]);
 }
 const flat=[];
 for(let i=0;i<stroke.length;i+=2){
  const u=sign*stroke[i],v=stroke[i+1];
  flat.push(...(vertical?[v,u]:[u,v]));
 }
 return flat;
}
function polygon(coords,layers){
 if(!Array.isArray(coords))throw Error('missing coordinates');
 if(Array.isArray(coords[0])&&coords.every(p=>Array.isArray(p)&&p.length===2))coords=coords.flat();
 const type=typeof coords[0]==='string'?coords[0]:'';
 if((type==='loop'&&coords.length===5)||(type==='extension'&&coords.length===7))return attach(coords,layers);
 const points=type?coords.slice(1):coords;
 if(points.length>96||!points.every(v=>Number.isFinite(v)&&Math.abs(v)<=2000))throw Error('invalid coordinates');
 if(type==='curve'&&[7,8].includes(points.length))return ribbon(points);
 if(type==='smooth'&&points.length>=8&&points.length<=24&&!(points.length%2))return smooth(points);
 if(type==='oval'&&points.length===4){
  const [cx,cy,a,b]=points;
  if(a<1||b<1)throw Error('ellipse');
  return Array.from({length:32},(_,i)=>[cx+a*Math.cos(i*Math.PI/16),cy+b*Math.sin(i*Math.PI/16)]).flat();
 }
 if(type==='bar'&&points.length===5){
  const [x,y,u,v,w]=points;
  if(w<1||w>500||Math.hypot(u-x,v-y)<1)throw Error('bar');
  const k=w/(2*Math.hypot(u-x,v-y)),dx=(v-y)*k,dy=(x-u)*k;
  return [x+dx,y+dy,u+dx,v+dy,u-dx,v-dy,x-dx,y-dy];
 }
 if(type||points.length<6||points.length%2)throw Error('polygon');
 return points;
}
// Metadata must meet the legacy Studio identifier rules. Never relax the
// compiler or retry neural inference for harmless punctuation in a title.
function label(value){
 if(typeof value!=='string')throw Error('label');
 const clean=value.normalize('NFC').replace(/[,:;_–—()'’/]+/gu,' ').replace(/ +/g,' ').trim();
 if(!/^[\p{L}\p{N} .-]+$/u.test(clean))throw Error('label');
 return Array.from(clean).slice(0,48).join('').trimEnd();
}
export function drawDocument(doc){
 if(!Array.isArray(doc?.layers)||doc.layers.length<3||doc.layers.length>18||typeof doc.title!=='string')throw Error('drawing');
 let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
 const layers=[];
 for(const layer of doc.layers){
  if(!Array.isArray(layer)||layer.length<3||layer.length>98)throw Error('layer');
  const [name,fill]=layer;
  if(typeof name!=='string'||typeof fill!=='string')throw Error('layer metadata');
  const points=polygon(layer.length===3?layer[2]:layer.slice(2),layers);
  for(let i=0;i<points.length;i+=2){
   l=Math.min(l,points[i]);r=Math.max(r,points[i]);t=Math.min(t,points[i+1]);b=Math.max(b,points[i+1]);
  }
  if(!/^(?:#[0-9a-f]{3}(?:[0-9a-f]{3})?|@[1-9])$/i.test(fill))throw Error('fill');
  layers.push([label(name),fill,points]);
 }
 if(r-l<1||b-t<1)throw Error('empty silhouette');
 const fit=Math.min(720/(r-l),420/(b-t));
 const clipped=l<0||r>800||t<0||b>500;
 const adjust=clipped||fit>1.2;
 const scale=adjust?Math.min(4,fit):1;
 const offset=adjust?[400-scale*(l+r)/2,250-scale*(b+t)/2]:[0,0];
 for(const layer of layers){
  layer[2]=layer[2].map((v,i)=>Math.round((v*scale+offset[i%2])*10)/10);
 }
 const result=JSON.stringify({title:label(doc.title),layers});
 if(result.length>12000)throw Error('drawing budget');
 return result;
}
