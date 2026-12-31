'use strict';
/* On-device pictures vs editable Draw vectors.
   HP Qwen and the Cloudflare chat worker return text only. visualResearch is
   draw-research, not a pixel model. This module paints a real PNG locally and
   keeps vector drawings on the existing Draw path. */
(function(s){
const norm=t=>String(t||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim();
const pictorial={
 jabuk:'jabuka',apple:'jabuka',slon:'slon',elephant:'slon',brod:'brod',jedr:'brod',sailboat:'brod',boat:'brod',sunc:'sunce',sun:'sunce',kuc:'kuca',kuca:'kuca',house:'kuca',drv:'drvo',tree:'drvo',cvijet:'cvijet',flower:'cvijet',
 mack:'macka',cat:'macka',pas:'pas',dog:'pas',auto:'auto',car:'auto',mjesec:'mjesec',moon:'mjesec',src:'srce',heart:'srce',planin:'planina',rib:'riba',fish:'riba'
};
function subjectKey(text){
 const q=norm(text);
 const hit=Object.keys(pictorial).find(k=>q.includes(k));
 return hit?pictorial[hit]:'';
}
function extractSubject(raw){
 const text=String(raw||'').trim();
 const m=text.match(/(?:slik[aeuio]|ilustracij[aeuio]|fotografij[aeuio]|fotk[aeuio]|image|picture|illustration|photo|nacrtaj|iscrtaj|skiciraj|generi[šs]i|generiraj|napravi|kreiraj|izradi|stvori|draw|sketch|generate|create|make)\s+(?:mi\s+|me\s+)?(?:an?\s+|obi[čc]n[aeuio]\s+|jednostavn[aeuio]\s+|jednu\s+|the\s+)?(?:od\s+|of\s+)?(.+)$/iu);
 let rest=(m?m[1]:text).replace(/^(?:mi|me|molim|please|hajde|ajde|daj)\s+/i,'').replace(/[.!?]+$/g,'').trim();
 rest=rest.replace(/^(?:obi[čc]n[aeuio]|jednostavn[aeuio]|jednu|the|a|an)\s+/i,'').trim();
 rest=rest.replace(/^(?:slik\w*|ilustracij\w*|fotograf\w*|fotk\w*|image|picture|illustration|photo)\s+(?:od\s+|of\s+)?/i,'').trim();
 return rest.slice(0,480);
}
function route(text){
 let raw=String(text||'').trim();
 if(!raw||raw.length>480)return null;
 if(s.CLEAIntent){
  raw=s.CLEAIntent.visual(raw);
  if(!raw)return null;
 }
 const q=norm(raw).replace(/^(?:hajde|ajde|ajd) +/,'');
 if(/\b(?:aplikacij\w*|kalkulator\w*|program\w*|igric\w*|igru|game|bil\b|ekran\w*|dugm\w*|button|counter|brojac)\b/.test(q))return null;
 if(/\b(?:internet|webu|netu|istrazi|pretrazi|wikipedia)\b/.test(q))return null;
 const image=/\b(?:slik\w*|ilustracij\w*|fotograf\w*|fotk\w*|image|picture|illustration|photo)\b/.test(q);
 const draw=/^(?:(?:molim te|molim|hajde|ajde|ajd|daj)\s+)?(?:nacrtaj|iscrtaj|skiciraj|draw|sketch)\b/.test(q);
 const make=/\b(?:generis\w*|generiraj|napravi|kreiraj|izradi|stvori|generate|create|make|hocu|zelim)\b/.test(q);
 const key=subjectKey(extractSubject(raw));
 if(image&&(make||draw||/^(?:slik|image|picture|photo|ilustr)/.test(q)))return pictureRoute(raw,key);
 if(draw&&!image)return pack('vector',raw,key);
 if(make&&key&&!image&&/^(?:napravi|generis\w*|kreiraj|izradi|stvori|generate|create|make)\b/.test(q))return pictureRoute(raw,key);
 return null;
}
function simpleApple(text){
 return /^(?:(?:crven\w*|zelen\w*|zut\w*|plav\w*|red|green|yellow|blue|jednu|jednostavnu|an?) )*(?:jabuk[auie]|apple)$/.test(norm(text));
}
function pictureRoute(raw,key){
 const spec=pack('raster',raw,key);
 if(!simpleApple(spec.subject)||/\b(?:foto\w*|photo\w*)\b/.test(norm(raw))){
  spec.kind='vector';
  spec.drawPrompt='Nacrtaj '+(!/\b(?:foto\w*|photo\w*)\b/.test(norm(raw))?spec.subject:raw.replace(/^(?:nacrtaj|draw)\s+/i,''));
 }
 return spec;
}
function renderLayers(children){
 if(!Array.isArray(children)||children.length<3||children.length>18)return null;
 const rgb=paintBuffer(800,500,ctx=>{
  sky(ctx,'#FFFFFF','#FFFFFF');
  for(const {style:b,points,fill,ink,weight} of children){
   if(!b||!Array.isArray(points)||points.length>48||!/^#[0-9a-f]{6}$/i.test(fill))throw Error('Invalid layer');
   const xy=points.flatMap(([x,y])=>[b.x+b.width*x/1000,b.y+b.height*y/1000]);
   if(xy.some((v,i)=>!Number.isFinite(v)||v< -1||v>(i%2?501:801)))throw Error('Invalid bounds');
   ctx.polygon(xy,hex(fill));
   if(ink&&ink!==fill&&/^#[0-9a-f]{6}$/i.test(ink)){
    const color=hex(ink),r=clamp(Number(weight)||1,1,6)/2;
    for(let j=0;j<xy.length;j+=2){
     const x=xy[j],y=xy[j+1],dx=xy[(j+2)%xy.length]-x,dy=xy[(j+3)%xy.length]-y;
     const steps=Math.ceil(Math.hypot(dx,dy));
     for(let k=0;k<steps;k++)ctx.ellipse(x+dx*k/steps,y+dy*k/steps,r,r,color);
    }
   }
  }
 });
 return png(800,500,rgb);
}
function pack(kind,raw,key){
 const subject=extractSubject(raw)||key||'predmet';
 return {kind,subject,key:key||subjectKey(subject),drawPrompt:kind==='vector'?'Nacrtaj '+subject:''};
}
function crc(bytes){
 let c=0xffffffff;
 for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;}
 return (c^0xffffffff)>>>0;
}
function chunk(type,data){
 const out=new Uint8Array(12+data.length),view=new DataView(out.buffer);
 view.setUint32(0,data.length);
 out.set(new TextEncoder().encode(type),4);
 out.set(data,8);
 const body=out.subarray(4,8+data.length);
 view.setUint32(8+data.length,crc(body));
 return out;
}
function adler(data){
 let a=1,b=0;
 for(let i=0;i<data.length;i++){a=(a+data[i])%65521;b=(b+a)%65521;}
 return (b<<16)|a;
}
function png(width,height,rgb){
 const raw=new Uint8Array((width*3+1)*height);
 for(let y=0;y<height;y++){
  const row=y*(width*3+1);
  raw[row]=0;
  raw.set(rgb.subarray(y*width*3,(y+1)*width*3),row+1);
 }
 const blocks=[];
 let at=0;
 while(at<raw.length){
  const n=Math.min(65535,raw.length-at);
  const block=new Uint8Array(5+n);
  block[0]=at+n===raw.length?1:0;
  block[1]=n&255;block[2]=(n>>8)&255;block[3]=(~n)&255;block[4]=(~n>>8)&255;
  block.set(raw.subarray(at,at+n),5);
  blocks.push(block);at+=n;
 }
 const zlen=2+blocks.reduce((s,b)=>s+b.length,0)+4;
 const z=new Uint8Array(zlen);
 z[0]=0x78;z[1]=0x01;
 let p=2;
 for(const b of blocks){z.set(b,p);p+=b.length;}
 const sum=adler(raw);
 z[p++]=sum>>>24;z[p++]=sum>>>16;z[p++]=sum>>>8;z[p++]=sum;
 const ihdr=new Uint8Array(13),view=new DataView(ihdr.buffer);
 view.setUint32(0,width);view.setUint32(4,height);ihdr[8]=8;ihdr[9]=2;
 const parts=[Uint8Array.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',z),chunk('IEND',new Uint8Array())];
 const total=parts.reduce((s,b)=>s+b.length,0),out=new Uint8Array(total);
 p=0;for(const part of parts){out.set(part,p);p+=part.length;}
 return out;
}
function bytesToUrl(bytes){
 let bin='';const step=0x8000;
 for(let i=0;i<bytes.length;i+=step)bin+=String.fromCharCode(...bytes.subarray(i,i+step));
 return 'data:image/png;base64,'+btoa(bin);
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function hex(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16));}
function blend(a,b,t){return a.map((v,i)=>Math.round(v+(b[i]-v)*t));}
function paintBuffer(width,height,draw){
 const rgb=new Uint8Array(width*height*3);
 const put=(x,y,c)=>{
  x|=0;y|=0;if(x<0||y<0||x>=width||y>=height)return;
  const i=(y*width+x)*3;rgb[i]=c[0];rgb[i+1]=c[1];rgb[i+2]=c[2];
 };
 const dot=(x,y,c)=>put(x,y,c);
 const ellipse=(cx,cy,rx,ry,c)=>{
  for(let y=Math.floor(cy-ry);y<=cy+ry;y++){
   const t=1-((y-cy)/ry)**2;if(t<0)continue;const dx=rx*Math.sqrt(t);
   for(let x=Math.ceil(cx-dx);x<=cx+dx;x++)put(x,y,c);
  }
 };
 const polygon=(pts,c)=>{
  if(pts.length<6)return;
  let minY=Infinity,maxY=-Infinity;
  for(let i=1;i<pts.length;i+=2){minY=Math.min(minY,pts[i]);maxY=Math.max(maxY,pts[i]);}
  for(let y=Math.ceil(minY);y<=maxY;y++){
   const xs=[];
   for(let i=0;i<pts.length;i+=2){
    const x1=pts[i],y1=pts[i+1],x2=pts[(i+2)%pts.length],y2=pts[(i+3)%pts.length];
    if((y1>y)!==(y2>y))xs.push(x1+(y-y1)*(x2-x1)/(y2-y1));
   }
   xs.sort((a,b)=>a-b);
   for(let n=1;n<xs.length;n+=2)for(let x=Math.ceil(xs[n-1]);x<=xs[n];x++)put(x,y,c);
  }
 };
 draw({put,dot,ellipse,polygon,width,height});
 return rgb;
}
function sky(ctx,top,bottom){
 const a=hex(top),b=hex(bottom);
 for(let y=0;y<ctx.height;y++){
  const c=blend(a,b,y/ctx.height);
  for(let x=0;x<ctx.width;x++)ctx.put(x,y,c);
 }
}
function apple(rgbOpts){
 const body=hex(rgbOpts.fill||'#D23A2F');
 const dark=blend(body,[70,12,10],.35);
 const light=blend(body,[255,236,220],.62);
 const w=320,h=360;
 const buf=paintBuffer(w,h,ctx=>{
  sky(ctx,'#E7F6FF','#F8FBFF');
  ctx.ellipse(160,312,78,16,hex('#D5E3EA'));
  ctx.ellipse(164,214,108,124,dark);
  ctx.ellipse(156,206,100,116,body);
  ctx.ellipse(124,168,34,22,light);
  ctx.ellipse(168,118,18,10,blend(body,[255,255,255],.25));
  if(rgbOpts.leaf!==false){
   ctx.polygon([156,108,214,62,248,78,236,108,196,124],hex('#2F9A45'));
   ctx.polygon([168,96,214,74,228,86,200,108],hex('#7DDC74'));
  }
  for(let y=86;y<150;y++)for(let x=150;x<162;x++)if((x-156)**2/16+(y-118)**2/900<1)ctx.put(x,y,hex('#6A3A22'));
 });
 return {bytes:png(w,h,buf),width:w,height:h};
}
const fills={green:'#2F9A45',blue:'#2A6FDB',yellow:'#E2B21A',crven:'#D23A2F',zut:'#E2B21A',zelen:'#2F9A45',plav:'#2A6FDB',narandz:'#EF7615',ljubic:'#7A4BB5',ruzic:'#E56B93',bijel:'#F4F7FB',crn:'#2A241F'};
function colorOf(text,fallback){
 const q=norm(text);
 const key=Object.keys(fills).find(k=>q.includes(k));
 return key?fills[key]:fallback;
}
function paint(spec){
 const key=spec.key||subjectKey(spec.subject)||'';
 const fill=colorOf(spec.subject+' '+(spec.colorHint||''), key==='jabuka'?'#D23A2F':'#1C7C74');
 if(key!=='jabuka'||!simpleApple(spec.subject))return null;
 const made=apple({fill,leaf:spec.leaf!==false});
 const caption='Slika jabuke je napravljena ovdje, kao raster. Nije vektorski Draw. Ako želiš slojeve koje možeš razmicati, reci: nacrtaj jabuku.';
 return {url:bytesToUrl(made.bytes),bytes:made.bytes,width:made.width,height:made.height,alt:spec.subject,caption,memory:'Napravila sam raster sliku jabuke. To nije Draw.',kind:'raster',key,subject:spec.subject};
}
function ellipsePts(cx,cy,rx,ry,n){
 const pts=[];
 for(let i=0;i<n;i++){
  const a=-Math.PI/2+i*2*Math.PI/n;
  pts.push(Math.round(cx+Math.cos(a)*rx),Math.round(cy+Math.sin(a)*ry));
 }
 return pts;
}
function vectorDocument(intent,palette=[]){
 const q=norm(intent);
 if(subjectKey(q)!=='jabuka'&&!/\b(?:jabuk\w*|apple)\b/.test(q))return null;
 if(!simpleApple(extractSubject(intent)))return null;
 const red=(palette[0]||'#D23A2F').toUpperCase();
 const leaf='#2F9A45',stem='#6A3A22',shade='#8E241C',shine='#F6C7BE';
 const body=ellipsePts(400,270,150,170,12);
 const gloss=ellipsePts(330,210,42,28,8);
 const shadePts=ellipsePts(430,340,90,36,8);
 const stemPts=[392,150,408,150,414,210,386,210];
 const leafPts=[408,150,470,110,520,130,470,168,420,176];
 return {title:'Jabuka',layers:[
  ['Tijelo',red,body],
  ['Sjena',shade,shadePts],
  ['Sjaj',shine,gloss],
  ['Peteljka',stem,stemPts],
  ['List',leaf,leafPts]
 ]};
}
s.CLEA7Visual=Object.freeze({route,paint,renderLayers,bytesToUrl,png,vectorDocument,subjectKey,extractSubject});
})(globalThis);
