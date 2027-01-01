'use strict';
(()=>{
function features(q){
 const tokens=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z]+/g)||[];
 const ids=new Set();
 for(const t of tokens.slice(0,18)){
  const s='^'+t+'$';
  for(let i=0;i<s.length;i++)for(let n=3;n<=5&&n+i<=s.length;n++){
   let h=0;for(let j=i;j<i+n;j++)h=Math.imul(31,h)+s.charCodeAt(j)|0;
   ids.add(h&2047);
  }
 }
 return [...ids];
}
function score(ids,w){
 let y=w[8196],scale=1/Math.sqrt(ids.length||1);
 for(let j=0;j<4;j++){
  let v=0;for(const id of ids)v+=w[id*4+j];
  y+=Math.tanh(v*scale)*w[8192+j];
 }
 return 1/(1+Math.exp(-y));
}
const weights=[-1,-1,-1,0,-5,-2,-5,-5,-1,0,-1,0,-3,0,-1,-1,0,0,1,0,-3,2,2,2,0,-1,0,0,-1,1,0,1,0,0,0,0,-3,-2,-3,-3,1,0,0,0,0,0,0,0,0,0,0,1,0,-1,0,1,2,0,1,1,0,-1,0,0,0,0,0,0,2,0,1,0,-6,-1,-3,-2,-1,0,0,0,-10,-2,-4,-4,-1,0,-1,0,1,0,0,0,0,0,0,0,0,0,-1,-1,0,0,0,0,0,1,1,1,-1,-1,0,-1,6,1,3,2,-2,-1,-1,0,4,1,2,1,-5,-1,-2,-2,1,0,1,1,1,1,2,1,0,1,1,1,0,0,0,0,1,0,0,0,-2,0,-1,0,-4,-1,-3,-3,-6,0,-3,-2,0,0,0,0,0,0,1,1,0,0,0,0,9,-2,-1,0,0,1,0,0,4,0,1,2,0,1,0,0,0,-1,0,0,0,0,-1,0,-1,1,0,1,0,0,0,0,-1,0,0,0,1,0,1,1,0,0,1,0,-4,-1,-2,-1,-1,-1,0,-1,0,0,0,0,0,0,-1,0,-2,0,-1,-1,0,0,0,-1,0,1,0,0,-1,0,0,-1,0,0,0,0,0,0,1,-1,0,0,-1,0,0,-1,0,0,3,1,3,2,0,1,0,0,3,1,1,2,-1,0,0,0,1,0,0,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0,0,-1,1,0,0,1,-1,0,1,0,0,0,0,-1,-10,-2,-3,-4,-9,-1,-2,-3,-2,0,0,1,9,1,3,3,-1,0,0,0,-1,0,1,1,3,1,2,1,-1,-1,0,-1,2,0,1,0,4,0,2,1,-1,0,-1,0,5,1,3,2,0,0,0,0,2,0,1,1,-1,0,0,0,-1,0,0,0,0,0,0,0,6,1,2,2,2,0,1,2,-2,1,3,2,0,0,0,1,-3,-1,-1,0,0,0,1,1,-1,0,1,0,0,0,0,-1,0,0,0,0,-1,0,0,0,0,-1,0,1,0,-1,0,0,1,0,0,0,-2,0,2,2,-1,0,0,0,-1,-1,-1,0,0,0,0,-1,0,1,0,1,3,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,-2,0,0,1,-2,0,0,-1,0,0,0,0,0,0,0,1,0,0,0,0,2,1,1,1,-5,0,-2,-3,2,1,1,1,-1,0,0,-1,-1,0,-1,0,0,0,0,1,0,0,0,0,1,0,1,1,-4,-1,-2,-2,0,0,0,0,0,1,0,-1,1,0,1,1,0,0,0,0,0,-1,0,0,4,0,1,1,-1,2,2,2,-8,-1,-2,-2,-6,0,-3,-2,0,0,0,1,-3,1,-1,0,-7,-2,-3,-3,-8,-1,-4,-2,-5,-1,-2,-2,0,0,0,0,-5,0,-1,-1,3,0,1,1,0,0,0,0,-1,0,-1,0,0,0,0,0,5,0,1,1,0,0,0,1,2,1,2,2,-2,-1,-1,0,0,1,0,1,-3,0,-1,0,1,0,0,1,-2,0,-1,-1,0,0,0,0,8,0,1,0,-4,-2,-4,-3,1,0,1,1,-3,0,-2,-1,0,0,0,0,-1,-1,0,0,-3,0,-1,0,0,0,0,0,1,1,1,0,-2,0,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,2,-1,-3,-2,1,-1,0,0,3,1,2,1,0,0,0,1,2,2,2,2,3,1,1,2,0,0,0,0,0,1,-1,0,0,0,0,0,-4,-1,-1,-1,0,0,0,0,0,0,0,0,0,-1,0,0,5,1,2,2,-4,-1,-2,-2,11,-1,0,-1,0,0,0,0,2,2,3,4,-3,-1,-1,-1,0,0,0,0,0,1,0,0,-2,0,0,0,-2,1,-1,0,0,0,0,-1,-1,0,-1,0,-7,-2,-5,-4,1,1,1,1,0,0,0,0,0,0,0,1,0,0,0,0,-1,0,0,0,-4,0,0,0,-1,1,0,1,0,1,0,0,0,0,0,0,18,0,3,3,5,1,2,2,0,0,0,0,-4,0,-1,-1,-5,-1,-2,-2,0,0,0,0,-4,-1,-2,-2,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,-4,-1,-1,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,-1,0,1,0,0,0,0,1,0,0,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1,1,0,0,0,0,-1,0,0,-2,0,-1,-1,-3,-1,-1,0,1,0,0,0,1,0,0,1,0,0,0,0,0,0,0,-1,0,0,0,0,0,0,0,0,1,0,1,0,-1,0,1,0,-3,0,0,0,0,0,1,0,0,0,0,0,-5,0,-2,-2,0,0,1,2,0,0,0,0,0,0,0,-1,6,1,3,1,0,0,0,0,1,0,0,1,-1,0,0,0,1,0,0,0,5,1,2,2,0,0,0,1,1,1,1,1,-5,-1,-3,-2,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1,-1,-4,1,3,2,-2,-1,-1,-1,0,0,0,0,-6,0,-2,-2,0,0,0,0,-1,0,0,1,1,0,0,0,-2,-1,-1,-1,1,0,0,1,0,0,0,-1,-3,0,1,1,-1,0,0,1,-1,0,-1,-1,0,0,1,1,-1,0,1,0,0,0,0,0,-4,-1,-1,-1,0,0,1,0,0,0,1,1,-5,-3,-5,-4,3,0,1,0,0,0,0,0,-2,1,-1,0,3,1,1,1,0,0,0,0,0,0,0,0,5,1,2,2,-1,-1,-1,0,0,0,1,1,-3,1,0,0,1,0,-1,1,1,0,2,1,0,0,0,0,0,0,-1,0,-3,0,-1,0,-1,0,0,0,0,0,0,0,5,1,2,2,7,1,3,2,0,-1,1,0,0,1,1,0,0,0,0,0,0,0,1,1,-4,-1,-1,-1,-1,0,0,0,3,1,3,3,-1,0,0,1,-1,0,0,1,7,1,2,2,4,1,2,2,-4,-1,-1,-2,0,0,0,0,-1,0,0,1,-1,0,0,0,0,0,-1,0,-5,-1,-2,-1,0,0,0,0,0,0,0,0,-5,-1,-2,-2,-3,-1,-1,-1,-7,-1,-2,-3,0,0,0,0,0,0,1,0,0,0,0,-1,0,0,0,1,0,0,0,0,0,0,1,0,-1,0,-1,0,-10,-5,-15,-13,-1,0,0,0,6,1,2,2,0,1,0,0,-2,0,0,0,0,0,1,0,0,0,0,0,-4,0,0,-1,-6,0,-1,-2,2,1,1,1,0,0,0,0,0,0,1,1,2,0,1,1,-2,-1,-1,-1,-1,1,2,2,2,1,2,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,0,0,-1,1,1,1,1,0,1,0,-6,-1,-2,-2,-5,0,-2,-2,6,1,2,2,0,0,0,-1,0,0,0,0,-1,0,0,1,-1,0,1,0,1,-1,-1,0,-4,0,-1,-1,0,1,1,1,0,0,0,0,1,0,1,0,-1,0,0,0,0,-1,0,-1,0,0,0,0,1,1,-1,0,-7,-1,-3,-3,0,0,-1,0,-2,0,0,-1,-1,0,1,0,0,0,0,0,-1,0,0,0,-5,0,-2,-2,0,-1,0,0,-7,0,-3,-2,0,0,0,0,1,1,1,0,-4,-1,-2,-2,0,0,1,0,0,0,0,0,-1,0,0,0,2,0,2,2,-4,-2,-3,-3,0,0,1,0,-3,0,-2,-1,-1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,3,1,1,1,7,1,3,2,-1,-1,-1,0,0,-1,-1,0,0,0,1,0,0,0,-1,0,0,0,0,0,0,-1,0,0,7,1,3,2,1,0,0,1,-1,-1,0,0,6,1,3,3,-11,-3,-8,-6,0,0,1,1,-5,0,-1,0,-10,-2,-5,-4,-2,0,0,0,-3,-1,-2,-1,-2,0,-1,0,2,-2,-3,-3,0,0,0,0,-2,0,-1,-1,0,0,1,0,1,0,0,0,-1,0,1,1,10,-2,0,0,-4,0,-1,-1,-4,-1,-1,-1,10,-1,-1,-1,-9,-2,-4,-3,0,0,0,0,-1,0,0,1,-1,0,-1,0,1,0,1,1,0,0,0,0,-7,-1,-2,-2,-2,1,1,1,0,0,0,0,-1,0,0,-1,1,1,1,1,-3,-1,-2,-2,0,1,0,0,-2,0,1,0,1,0,0,0,0,0,0,0,-1,0,0,0,-1,0,0,1,1,0,1,1,-2,0,-1,-1,0,0,1,1,6,0,2,2,0,0,0,0,0,0,0,0,-1,0,0,0,0,-1,0,-1,0,0,0,0,0,0,1,0,16,-1,1,2,0,0,0,0,-1,0,0,-1,0,0,0,0,0,0,0,0,0,0,-1,0,1,0,0,1,2,1,1,1,2,1,2,1,0,0,0,0,3,0,2,2,0,0,0,0,1,1,1,0,-4,0,0,0,4,1,2,2,-3,-1,-1,-1,-1,-1,0,-1,0,0,1,1,0,0,0,0,4,1,2,2,0,0,0,0,-5,0,-2,-2,-4,0,0,0,0,0,1,0,0,-1,0,0,-4,0,0,0,-2,-1,0,-1,-2,0,-1,-1,4,0,2,1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,0,-4,0,-2,-1,-1,0,2,1,1,0,0,0,-5,-1,-2,-2,1,0,2,1,0,0,0,1,-3,0,-1,0,0,0,0,0,1,1,2,2,-2,1,1,1,0,1,0,1,1,1,0,-1,1,1,2,2,-6,-2,-6,-4,-1,0,1,1,3,1,2,1,-3,0,-1,-1,-2,0,-1,0,-1,0,-1,0,1,0,0,0,0,0,0,0,-4,-1,-2,-1,1,1,2,1,0,0,-1,0,0,0,0,0,0,0,-1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,-4,0,-2,-1,-5,0,-2,-1,0,0,0,0,0,0,0,0,0,1,0,0,-6,0,-2,-1,-1,0,-1,-1,0,-1,-1,0,-1,1,1,1,1,0,1,1,-4,-1,-2,-2,0,0,0,0,-1,0,0,0,-14,-4,-12,-10,-5,-1,-2,-2,0,0,-1,0,1,1,2,2,-1,0,1,1,0,0,0,0,-1,0,0,1,-2,0,-1,-1,1,0,1,0,0,-1,0,0,-1,0,0,1,0,0,1,0,8,-1,-1,-2,-13,-4,-8,-7,1,1,1,2,-3,-1,0,0,1,0,0,0,0,0,0,0,0,0,0,1,-3,-1,-1,-1,-2,0,-1,-1,0,-1,0,0,-1,0,0,-1,0,0,0,0,-8,0,-3,-3,4,1,1,2,0,0,1,1,1,0,1,1,0,0,0,0,-2,0,-1,-1,-2,0,0,0,-2,0,0,0,-10,-2,-4,-3,-6,-1,-3,-2,8,0,1,1,-7,-1,-3,-2,0,-1,-1,0,0,1,0,0,-6,-1,-3,-2,0,0,-1,0,-1,0,0,0,0,0,0,0,-5,-1,-3,-2,-2,0,-1,-1,-6,-1,-3,-2,-1,0,0,1,0,-1,0,0,-2,0,-1,-1,0,0,0,0,4,1,3,2,-1,0,0,0,2,0,0,1,0,0,0,0,0,0,0,0,1,0,1,1,0,-1,0,1,-10,0,-3,-2,3,1,1,1,-11,0,-3,-2,-11,-2,-4,-4,-1,0,-1,0,0,0,0,0,-1,0,0,0,-2,-1,-1,-1,-2,-1,-1,-1,-1,0,0,1,-6,-1,-3,-2,6,1,2,2,1,1,1,1,2,0,2,2,7,-2,-2,-1,0,0,0,0,-1,0,0,1,-2,0,-1,-1,0,0,-1,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,1,0,0,-1,0,-4,0,-1,-1,-3,0,1,0,0,-1,0,0,-4,0,-1,-1,-1,0,0,0,5,0,2,2,0,0,0,0,-1,0,-1,0,0,1,0,0,-1,0,1,1,-2,0,0,0,-1,1,2,2,-1,1,1,2,0,0,0,0,0,0,1,0,0,0,0,0,-1,0,-1,0,-2,0,-1,-1,0,1,0,0,0,1,0,1,-2,1,0,0,0,0,0,0,4,0,1,1,0,0,0,-1,-1,0,0,0,5,-2,-2,-2,0,0,1,0,0,0,0,0,0,0,0,0,-3,0,-1,-1,-4,0,-1,-1,0,0,0,1,0,0,-1,0,0,0,0,1,0,0,-1,0,-5,-1,-1,-1,1,0,0,0,1,0,0,1,0,0,0,0,4,1,2,3,1,0,1,1,0,0,0,0,1,0,1,1,0,0,0,0,-1,-1,0,0,-1,0,-1,0,-1,1,0,0,-5,-1,-1,-1,-1,0,-1,0,-3,-1,-2,-2,2,1,0,1,-2,-1,-1,-1,1,0,0,1,0,0,0,0,0,1,0,0,-9,-1,-3,-3,3,1,1,1,0,0,1,1,-3,0,-1,-1,0,1,0,0,-3,-1,-1,-1,-6,-1,-2,-1,-2,0,-1,-1,-6,-1,-2,-3,1,1,2,1,0,0,0,0,0,0,1,1,0,0,0,0,13,0,3,3,0,0,0,1,-1,0,0,0,-2,0,-1,0,-9,-2,-3,-3,0,0,0,0,6,0,2,2,1,0,-1,1,0,0,0,1,3,0,0,1,14,3,6,5,0,0,0,0,0,0,0,0,-7,-1,-3,-2,0,0,0,0,-1,0,0,-1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1,0,0,1,0,0,5,1,2,1,0,0,0,0,-5,-1,-2,-2,0,-1,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,1,-6,-1,-2,-2,-2,0,-1,-1,0,1,0,0,-2,0,0,0,3,1,2,1,0,1,-1,0,0,-1,0,0,0,-1,0,0,0,0,0,0,-3,-1,-1,-1,-2,0,-1,-1,0,0,0,1,-1,-1,-1,-1,-3,-1,0,0,0,0,1,1,-6,-1,-3,-2,0,0,0,0,-1,0,0,0,0,0,0,-1,1,0,1,0,5,0,1,2,-2,0,0,-1,-1,0,0,1,1,0,0,0,0,0,0,0,0,0,-1,0,0,0,0,0,0,0,-1,0,0,0,0,0,0,0,0,0,-7,-1,-2,-2,0,0,0,0,-1,0,-1,-1,0,0,0,1,0,1,1,1,0,0,-1,0,0,-1,0,0,2,1,2,2,-1,0,-1,-1,0,0,0,0,0,-1,0,0,5,1,2,1,0,1,0,0,0,0,0,0,0,0,-1,-1,0,0,0,0,-6,-1,-2,-2,0,0,0,0,4,0,2,1,-1,0,-1,0,-1,0,-1,-1,-6,-1,-2,-2,-8,-2,-6,-5,6,1,3,1,5,1,3,3,-1,1,2,2,0,0,-1,0,0,0,0,-1,-4,-1,-2,-1,0,0,1,-1,-5,-1,-1,-2,1,0,0,0,1,0,0,1,1,0,1,0,0,0,1,1,-2,0,0,0,1,0,0,-1,0,0,0,-1,0,-1,0,0,0,0,0,0,0,-1,1,0,0,0,1,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,0,0,0,1,0,1,0,0,0,0,-4,0,-1,0,1,0,0,0,-7,-1,-3,-2,-2,0,0,-1,-3,0,0,-1,0,0,0,0,-1,1,0,0,-2,1,1,1,0,0,0,-1,0,0,1,0,-6,-1,-3,-2,-2,0,0,-1,0,-1,-2,-2,0,0,0,0,0,0,0,0,5,1,2,3,-1,0,0,0,-1,0,0,0,-1,0,0,1,0,0,0,0,0,0,0,1,-1,0,0,0,0,0,0,0,0,0,1,2,0,0,0,0,-5,-1,-2,-2,0,0,-1,0,1,-1,0,0,0,0,0,0,1,0,0,1,-2,0,0,0,1,1,0,1,0,0,0,0,1,0,0,0,0,0,0,0,-2,0,0,1,0,0,0,1,11,-1,0,0,0,0,-1,1,0,1,0,0,0,0,0,0,5,1,2,2,-2,0,0,0,4,2,3,3,9,-1,-1,-1,1,0,0,0,-1,-1,-1,-1,0,0,0,0,1,0,0,1,0,0,-1,0,-4,0,-2,-1,-5,0,-1,-2,1,0,1,0,1,0,0,-1,-3,0,-2,-1,0,-1,1,0,-2,-1,-1,-1,1,0,0,0,5,0,2,2,1,1,0,-1,0,0,-1,0,0,0,0,0,6,-3,-1,-1,1,1,1,1,-5,-1,-1,-2,4,0,2,1,4,-2,-2,-1,0,0,0,-1,0,0,0,0,0,0,-1,0,1,0,1,1,-1,1,1,2,2,0,1,0,0,0,0,0,-2,-1,-1,-1,0,-1,0,0,0,0,0,0,0,1,2,1,-1,0,0,0,5,0,3,2,-1,0,1,0,6,0,3,2,-4,0,-1,-2,-1,0,-1,0,1,0,1,0,0,0,0,0,-1,0,-1,0,-1,1,0,1,0,0,0,0,0,0,1,0,4,1,2,2,0,0,-1,0,-6,-1,-2,-2,-5,-1,-2,-2,-7,-1,-3,-3,0,0,0,1,-3,0,-1,-1,0,-1,0,0,-4,-1,-1,-2,0,0,0,0,0,0,-1,0,0,-1,0,0,0,0,0,1,1,0,1,1,-3,-1,-1,-1,0,1,0,0,0,0,1,0,1,0,0,0,0,0,1,0,0,0,0,0,-1,0,0,0,0,0,-1,1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,5,0,1,1,-1,1,0,1,0,0,0,0,-4,0,-2,-1,0,1,-1,0,0,0,0,0,-1,0,0,0,2,1,0,1,2,1,1,1,3,0,-1,-1,0,0,0,0,-1,0,1,0,0,0,1,0,0,0,-1,0,0,0,0,1,0,0,0,-1,0,0,0,0,0,0,1,1,-6,0,-3,-2,-2,0,-1,-1,0,0,1,0,-4,-2,-3,-2,0,0,0,0,0,0,0,0,0,0,0,0,-1,0,-1,0,1,0,0,0,0,1,1,0,0,-1,0,0,0,1,0,1,0,0,1,0,0,0,0,0,0,0,1,1,-2,0,-1,-1,-4,0,-1,-1,0,0,0,-1,1,0,0,1,0,0,0,1,0,1,1,0,1,0,0,0,-2,-1,0,-1,0,0,0,0,-3,-1,-2,-1,0,0,0,0,0,0,0,0,18,0,4,3,0,0,0,0,1,0,0,0,-1,0,0,-1,0,0,0,0,0,0,1,0,0,0,0,0,-2,0,0,0,0,0,0,-1,-3,-1,-1,-1,-2,-1,-1,-1,-3,0,0,-1,0,0,0,0,0,-1,0,0,0,0,-1,-1,0,0,0,0,-2,1,1,1,0,0,1,0,-4,-1,-1,-2,-4,-1,-2,-2,-1,0,-1,-1,-1,0,1,1,0,0,0,-1,-1,-1,0,0,-1,0,0,0,0,0,0,0,6,0,3,2,6,1,2,2,0,1,0,0,0,0,0,0,-1,0,0,0,0,0,-1,0,4,1,2,2,0,0,0,0,2,1,1,1,8,-1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,1,0,0,1,0,1,0,0,1,0,-1,0,0,0,0,0,0,0,0,0,0,2,0,1,1,-2,-1,0,-1,1,0,0,-1,0,0,0,0,0,1,0,0,-2,-1,-1,0,-3,-1,-1,-2,0,0,0,0,0,0,0,0,0,0,0,-1,0,0,0,0,-1,1,4,3,0,1,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,6,-1,0,0,-4,0,-2,-1,-1,0,-1,0,1,0,0,0,-1,0,-1,-1,0,0,0,0,0,0,1,0,0,0,0,0,-1,0,-1,0,-5,-1,-3,-1,-4,-1,-2,-1,1,0,0,-1,3,1,3,2,0,0,0,0,-4,0,-1,-2,1,0,0,0,0,0,0,0,1,0,1,1,0,0,0,1,0,0,0,0,-1,-1,0,-1,3,1,2,2,0,0,0,0,0,0,-1,0,0,0,0,0,-2,-1,-1,-1,2,-1,-1,-2,-2,-1,-1,-1,0,0,1,0,0,0,0,1,0,0,1,1,0,-1,0,0,0,0,0,0,10,-2,1,0,0,0,1,0,0,-1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,-1,0,0,0,1,0,1,0,6,1,2,2,0,0,1,0,2,0,1,1,0,0,0,0,-4,-1,-1,-1,-2,-1,-1,-1,0,0,0,1,0,1,0,0,-2,0,-1,-1,0,0,1,0,0,-1,0,0,4,1,2,1,12,-1,-1,0,-2,0,0,-1,0,1,-1,0,0,0,0,1,-5,-1,-3,-2,1,0,0,1,0,0,0,0,0,1,2,1,0,0,0,0,-21,-8,-20,-18,0,-1,0,0,0,0,0,1,0,0,-1,-1,0,0,0,0,-6,-1,-3,-2,0,0,1,0,0,0,-1,0,0,0,0,0,4,1,3,2,1,1,2,2,0,0,0,0,0,0,0,0,-3,-1,-1,-1,-1,0,1,2,-2,0,0,-1,-3,0,0,0,0,1,0,0,2,0,2,2,0,1,0,0,0,0,0,0,6,2,4,3,1,0,0,1,-5,0,-2,-2,3,1,1,1,0,0,0,0,0,-1,-1,0,1,-1,0,0,-1,0,-1,0,-5,0,-1,-2,1,1,1,2,0,0,0,0,6,1,2,2,-3,0,0,-1,0,0,0,1,5,1,1,2,-2,0,-1,-1,-2,-1,0,0,-1,0,0,0,0,-1,-1,0,0,0,1,1,0,-1,-1,0,0,1,-1,0,0,0,0,0,0,0,-1,0,0,1,0,0,-1,0,0,0,-1,0,1,0,0,-1,0,0,0,0,1,0,6,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,1,0,0,0,0,0,0,0,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,-2,1,1,1,6,1,2,2,-1,0,0,1,1,0,0,1,0,0,0,0,1,0,-1,0,-2,0,-1,-1,-3,-1,-2,-1,0,1,0,0,0,0,0,0,0,0,0,0,-6,-3,-5,-5,0,0,0,1,-1,0,0,0,3,0,2,1,-2,0,0,0,0,0,0,0,0,1,1,1,9,-2,-1,-2,0,0,-1,0,0,0,1,0,-6,0,-3,-2,0,0,-1,0,0,0,0,0,-4,0,1,1,1,0,2,2,1,1,2,3,0,0,-1,0,-4,-1,-3,-2,-2,-1,-1,0,0,0,0,0,0,0,0,0,1,0,0,0,-11,-1,-4,-4,2,1,2,2,3,0,1,2,0,0,0,1,1,-1,0,0,0,0,0,0,0,0,0,1,-7,0,0,0,0,1,0,-1,-7,-4,-10,-8,1,0,1,0,0,0,1,1,-1,0,0,0,0,0,1,1,0,-1,0,0,2,0,1,1,0,0,0,0,-5,0,-2,-2,-1,0,0,0,0,0,-1,0,2,1,0,0,5,0,2,2,0,0,1,1,-3,-1,-2,-1,0,1,0,-1,-1,-1,1,0,0,0,1,1,0,1,0,0,-2,0,-1,-1,-7,-1,-3,-2,10,-1,0,0,0,0,1,1,-4,-1,-2,-1,0,0,1,1,-2,0,-1,-1,0,0,0,0,-3,-1,-3,-3,0,0,0,0,-1,0,-1,0,0,0,-1,0,0,0,0,0,0,0,0,-1,2,0,1,1,1,0,-1,0,-1,-1,-1,-1,0,0,0,0,0,0,0,0,-4,0,-2,-1,0,1,0,1,5,0,2,1,-1,0,0,0,0,-1,0,0,0,0,0,0,0,0,0,-1,-2,0,-1,0,0,-1,0,0,1,-1,0,0,2,1,3,3,0,-1,0,-1,2,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1,1,0,0,1,0,0,0,0,0,0,1,-1,0,-1,0,0,0,0,0,0,0,1,0,0,-1,-1,0,-1,0,0,0,-1,0,0,0,0,0,0,-1,0,0,1,0,0,1,0,0,-1,1,-1,0,-1,0,1,0,0,0,-1,0,0,1,0,0,0,0,0,0,0,1,-2,1,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,-5,-1,-2,-2,2,1,1,1,0,0,0,-1,0,0,0,0,0,0,0,0,1,1,0,1,0,0,0,0,0,0,0,-1,0,0,0,-1,0,0,0,0,-1,0,0,0,-3,-1,-2,-1,-1,0,0,0,0,0,0,0,0,1,-1,1,0,0,0,0,0,0,0,0,0,0,1,0,-5,-1,-3,-2,-4,0,-1,-1,0,0,0,0,-9,-1,-4,-3,1,0,-1,0,0,0,0,1,0,0,1,0,1,1,1,0,-1,0,0,0,-2,-1,-1,-1,0,-1,0,0,0,0,0,0,0,-1,-1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,2,2,4,0,2,2,0,0,0,0,1,0,0,0,-5,-1,-3,-2,-3,0,-1,-1,-2,0,-1,-1,0,0,0,0,0,1,0,1,-2,1,1,1,0,-1,-1,0,-5,-1,-2,-2,0,0,-1,0,-1,0,0,0,0,0,0,-1,0,0,0,-1,1,1,0,0,0,0,0,0,-3,0,-1,-1,-2,0,-1,0,-1,0,0,0,0,-1,0,0,0,0,-1,0,0,0,0,0,1,0,0,0,-6,-1,-2,-2,-7,-4,-10,-8,-4,0,-1,-1,3,1,1,1,0,0,0,0,0,0,1,1,0,0,1,0,1,0,2,1,1,0,0,0,-9,-1,-2,-1,2,1,1,1,-6,0,-1,-1,0,1,1,1,0,1,-1,0,0,1,2,1,-1,0,0,-1,-5,-1,-2,-1,0,1,0,0,1,0,1,0,2,1,1,1,-1,0,0,0,0,1,1,1,0,0,1,1,11,-2,0,-1,0,0,0,1,0,1,1,0,-4,0,-2,-2,0,1,0,0,-2,0,-1,0,0,0,0,1,-3,0,0,-1,-1,0,0,0,-6,-2,-4,-3,-1,-1,-1,-1,0,0,1,1,0,0,0,0,0,0,0,1,0,0,0,0,-1,0,0,0,0,0,0,-1,2,0,1,1,-6,-1,-2,-2,0,0,-1,0,0,0,1,0,0,1,0,1,0,-1,0,-1,1,1,0,-1,0,1,0,0,0,0,0,1,2,1,1,1,0,0,-1,-1,0,1,0,0,0,0,0,1,-1,0,0,0,1,0,0,0,-1,0,0,0,-2,0,-1,0,0,0,0,0,0,0,0,0,-5,0,-2,-2,0,-1,0,0,-8,-1,-3,-3,0,0,0,0,-3,0,-1,-2,0,0,0,0,2,0,1,2,0,0,0,1,0,0,-1,0,0,1,0,0,6,1,3,2,3,0,2,1,-3,0,-1,-1,-7,-1,-3,-3,-9,-2,-3,-3,0,0,0,0,0,0,1,-1,0,0,1,0,-4,-1,-2,-2,-3,0,-2,-1,-1,0,0,0,0,0,0,-1,0,0,0,0,0,0,0,0,-1,0,0,0,3,0,2,1,0,0,-1,0,-1,0,0,0,2,1,1,1,0,0,0,0,-4,-1,-3,-3,-7,0,-3,-3,0,1,0,-1,0,0,0,0,-1,1,0,1,0,0,0,0,-1,-1,-1,-1,2,1,2,2,-1,0,0,0,5,1,2,2,0,0,0,0,1,0,1,1,13,0,3,2,0,0,0,0,-1,1,1,1,0,0,0,0,-8,-1,-4,-3,1,1,1,1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,7,1,3,2,0,1,0,-1,0,0,0,0,-8,-1,-4,-2,1,1,0,1,3,1,1,1,-2,-1,0,-1,0,0,1,0,0,0,0,0,0,0,0,0,3,0,2,1,-1,-1,-1,0,-2,0,-1,-1,0,0,0,0,-3,-1,-2,-1,11,-2,0,0,0,0,0,0,1,0,0,0,5,0,2,1,0,0,0,-1,0,1,1,0,0,1,0,0,0,0,0,0,0,0,0,0,3,0,1,1,0,0,0,1,-11,-3,-8,-6,-2,0,-1,-1,1,1,2,2,0,-1,0,0,0,0,0,0,2,1,2,2,0,-1,-1,-1,-4,0,-2,-2,-1,1,0,0,-1,1,1,0,2,0,1,1,-1,-1,-1,0,0,0,1,1,-1,-1,0,0,0,0,0,0,0,0,0,0,11,1,4,4,0,0,0,-1,-4,0,-1,-1,-9,-2,-3,-3,0,0,0,0,1,0,1,1,0,0,0,0,0,0,0,0,-4,-1,-1,-1,0,-1,0,0,0,0,0,-1,-6,-1,-2,-2,-2,0,0,-1,0,1,2,1,1,1,0,1,6,1,2,1,0,0,0,0,0,0,-1,0,0,0,1,0,0,0,0,1,-2,-1,-1,-1,0,0,1,0,0,0,0,1,0,0,1,0,0,0,0,-1,0,0,0,0,4,1,1,1,-4,0,-1,-1,-5,-1,-2,-2,0,0,-1,0,-3,0,0,0,0,0,0,0,2,0,1,1,0,0,1,1,-1,0,1,1,2,1,2,1,1,2,3,2,0,0,-1,1,0,0,1,0,-2,0,-1,-1,1,0,0,1,0,0,0,1,-4,0,-2,-2,-2,0,0,0,-7,-1,-3,-3,0,1,0,1,0,0,0,0,-4,-1,-3,-4,0,0,0,0,-1,0,0,0,1,0,-1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,-1,0,0,0,0,0,0,0,-1,1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,-1,3,0,1,1,0,0,0,0,-1,0,0,-1,-1,0,0,0,0,0,0,0,-4,0,-2,-2,0,1,1,0,4,1,2,1,0,0,0,0,1,0,0,0,5,1,4,3,-4,0,-2,0,0,0,0,0,1,0,0,0,0,0,0,-1,1,0,1,1,-2,0,0,0,0,1,0,2,0,0,0,-1,-4,-1,-2,-2,0,0,-1,0,0,1,0,0,8,1,3,2,0,0,-1,0,-1,-1,-1,-1,0,0,0,1,0,0,0,0,0,0,1,0,0,0,1,2,6,1,3,2,0,0,0,0,0,0,0,0,-13,-2,-5,-4,-1,0,0,0,-2,0,-1,-1,-1,0,1,1,0,0,0,-1,0,0,0,0,3,0,2,2,-8,0,-2,-2,0,0,0,0,0,0,0,0,0,0,0,0,-1,0,1,1,0,0,1,0,6,0,2,1,-4,-1,-1,-2,2,1,1,0,-4,-1,-2,-2,-3,1,0,0,1,0,1,1,-2,1,2,2,0,1,1,1,-1,1,1,1,0,0,-1,0,0,0,0,-1,3,2,4,3,0,0,0,0,0,0,0,-1,-7,-1,-2,-2,1,0,0,1,5,-1,-2,-2,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,6,1,2,2,0,-1,0,0,-1,0,0,0,0,0,-1,0,-1,1,1,1,0,0,0,0,-1,0,0,0,-8,-1,-4,-2,1,0,0,0,0,1,1,1,-2,-1,0,0,11,-2,1,0,0,0,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,0,0,0,-1,0,0,0,0,-1,0,-1,-1,0,0,0,0,0,0,1,-1,0,0,1,0,0,0,0,1,0,1,1,0,6,1,2,2,1,0,0,1,0,0,-1,0,-1,0,0,1,0,1,1,0,1,0,0,0,-1,0,0,0,0,1,1,0,-9,0,-1,-1,1,0,1,2,0,1,-1,1,0,0,1,0,1,0,0,1,-3,-1,-1,-1,5,2,3,3,0,0,1,0,0,0,1,1,0,0,1,0,0,0,0,0,-3,0,-2,-1,0,1,1,0,0,0,-1,0,0,0,0,1,2,0,1,1,0,-1,0,0,0,0,0,0,3,-3,-6,-5,-1,-1,0,1,-1,0,-1,1,4,1,3,2,-1,0,0,0,0,0,0,0,-8,-1,-3,-2,0,0,0,0,0,0,0,0,0,0,0,-1,0,-1,0,0,2,1,1,0,-1,0,-1,0,-4,-1,-2,-1,0,0,0,0,2,1,2,2,0,0,0,0,-1,-1,-1,-1,5,1,2,1,-4,1,3,3,0,0,0,0,-1,0,-1,-1,2,0,1,0,0,0,0,0,0,1,1,0,0,0,0,0,-8,-1,-3,-3,0,0,0,0,0,0,0,0,0,0,0,0,5,1,2,2,0,0,-1,0,1,0,0,-1,0,0,0,-1,2,1,1,1,0,0,0,0,10,0,1,1,-2,0,-1,-1,0,0,1,1,0,0,0,0,-15,-7,-14,-12,-2,-1,-1,-1,-1,0,-1,0,-5,0,-3,-1,0,0,0,0,-7,-1,-4,-2,-1,-1,0,-1,0,0,-1,0,0,0,0,-1,2,0,2,2,4,1,2,2,0,0,0,0,-1,-1,-3,-2,0,1,1,1,0,0,0,0,-1,0,0,0,-3,0,-1,-1,0,1,0,1,0,0,0,0,1,1,2,1,0,0,0,-1,1,0,0,-1,0,0,0,0,0,0,1,0,0,0,0,-1,3,1,2,2,0,0,0,0,6,1,2,2,-4,0,-2,-1,0,0,0,0,2,0,2,2,0,0,1,1,0,0,0,0,0,1,1,1,0,-1,0,0,-2,1,1,2,0,-1,0,0,0,0,1,0,4,0,2,2,1,1,1,1,6,1,3,2,-3,0,-1,0,-1,0,0,0,2,1,1,1,0,0,0,0,-4,0,0,0,-1,-1,-1,0,-1,0,0,0,-10,-1,-4,-3,-1,1,0,1,-5,0,-1,-1,0,1,0,0,0,1,1,0,0,0,0,0,-1,0,0,1,2,0,2,1,-2,0,-1,-1,0,0,0,0,0,1,1,2,0,0,0,0,0,0,0,0,2,1,2,1,0,0,0,-1,19,0,5,4,17,-1,4,2,1,0,0,0,0,0,1,1,-5,-1,-2,-2,0,0,0,0,2,2,3,3,0,0,0,0,1,0,0,1,7,-2,-2,-2,0,0,0,0,0,0,0,-1,7,0,1,1,0,0,0,-1,6,1,3,2,0,0,1,1,0,0,0,0,0,0,0,1,-6,-1,-2,-1,0,0,1,0,1,1,1,0,-1,1,0,0,0,0,0,0,0,0,0,0,0,-1,0,0,4,1,2,2,0,0,0,-1,2,0,2,1,-1,0,0,0,4,1,1,2,2,0,1,2,1,0,0,0,-3,0,0,0,0,-1,0,0,0,0,0,0,-1,0,0,0,0,0,-1,-1,0,1,0,0,0,-1,1,0,0,0,1,1,0,0,1,1,0,0,0,-1,0,0,1,1,0,0,-1,0,0,0,0,0,-2,0,-1,0,0,1,0,0,0,0,0,1,0,-1,0,0,-6,-1,-2,-2,0,0,0,0,0,0,0,0,-10,-3,-6,-6,0,0,0,0,1,2,3,3,0,0,0,0,0,0,-1,0,-6,0,-2,-2,-2,0,2,1,1,1,1,1,-4,0,0,0,-7,0,-2,-2,-1,0,-1,0,0,0,0,0,-1,-1,-1,0,0,0,0,1,0,0,0,0,5,0,2,1,1,1,2,1,0,0,1,0,-7,-1,-2,-3,0,0,0,0,0,1,0,0,0,0,1,1,0,1,0,0,2,0,2,1,0,0,0,1,0,1,-1,0,0,0,0,0,2,0,2,2,0,1,2,2,-1,0,-1,-1,-1,0,-1,0,-2,-2,-5,-4,-4,0,0,0,-4,0,-1,-1,0,0,0,0,0,-1,0,0,-3,1,2,1,4,-1,-3,-2,1,1,1,1,0,0,0,0,5,2,3,3,5,1,2,3,-7,-1,-3,-2,0,0,0,0,-3,0,-1,-1,0,0,0,0,4,1,3,2,-5,0,-1,-2,-2,-1,0,0,0,0,0,0,-2,-1,0,-1,0,0,0,0,-5,-1,-1,-2,0,0,0,0,0,0,0,0,-14,-2,-5,-5,-2,-1,-1,-1,-6,0,-2,-2,-2,0,-1,-1,0,0,0,0,12,-2,0,0,-1,0,0,0,-4,-2,-4,-4,0,0,0,-1,-1,0,0,0,0,0,0,0,0,1,0,0,-5,-1,-3,-2,1,0,0,0,-3,-1,-2,-1,0,0,-1,0,0,0,0,0,-2,-2,-4,-4,0,0,-1,0,1,0,1,1,-2,-1,-1,0,-2,-1,-1,-1,-8,-1,-2,-2,6,0,2,2,2,0,2,2,0,0,0,0,-2,1,2,2,3,0,1,1,0,0,0,-1,-10,-1,-2,-3,0,0,0,0,-1,1,1,1,0,0,0,0,-10,-1,-3,-3,6,1,3,3,-5,-1,-2,-1,0,0,0,1,-5,0,-2,-2,-5,-1,-2,-1,-1,0,0,-1,0,0,0,0,-8,-1,-3,-3,-3,-1,-1,-1,0,0,0,0,1,0,2,1,1,1,0,0,-1,0,-1,-1,-5,-1,-2,-2,0,0,0,0,-2,-1,-1,-1,-2,0,0,0,3,0,2,1,1,-1,0,0,2,0,2,1,1,0,0,0,0,1,0,0,0,0,1,0,6,1,2,2,-2,-4,-7,-7,0,0,0,0,0,0,-1,0,-1,0,1,0,0,0,0,0,0,0,0,0,-2,-1,0,0,-5,0,-1,-1,0,0,-1,0,0,0,0,1,-1,0,0,1,0,0,1,0,-5,-2,-4,-4,-3,-1,0,-1,8,1,4,3,0,0,0,0,1,0,1,1,1,1,1,1,-4,-1,-1,-1,0,1,0,0,2,1,2,1,-2,0,-1,0,0,0,0,0,0,0,0,-1,4,1,2,2,1,0,0,0,-8,-1,-3,-2,-1,-1,-1,0,0,0,1,0,-4,0,-2,-1,0,1,1,0,0,0,0,0,0,1,0,0,1,1,0,0,0,0,0,0,6,2,3,2,-3,0,-1,0,0,0,0,-1,0,0,0,0,0,0,0,0,5,1,2,2,1,0,0,1,-2,0,0,0,0,0,1,0,-1,0,0,0,-3,0,-1,-1,-10,-1,-4,-3,0,-1,0,0,-1,-1,0,0,4,0,2,1,3,1,2,1,4,-2,-2,-1,1,1,2,1,0,0,0,0,-2,0,-1,0,3,1,2,2,0,0,1,1,0,0,0,-1,0,0,0,0,-2,1,1,1,0,1,0,0,-4,0,0,0,0,1,-1,0,0,0,0,-1,0,0,-1,0,-1,0,0,0,-3,-1,-2,-1,4,0,2,1,-3,0,-1,0,-1,0,-1,0,3,1,1,1,0,1,0,0,1,1,3,3,1,0,1,0,0,1,1,0,-1,0,-1,0,0,0,0,0,0,0,1,1,0,0,1,1,-7,-1,-3,-2,-4,0,-1,-2,0,0,0,0,-2,-3,-7,-6,-5,-1,-2,-2,0,0,0,0,-2,0,0,0,0,0,0,0,-1,0,0,0,-2,0,0,1,-2,0,-1,-1,-1,-1,0,1,0,0,0,0,1,0,1,0,-1,0,1,0,-5,0,-2,-2,0,0,0,0,-4,-1,-1,-1,1,1,2,1,-8,-1,-4,-3,0,1,1,1,0,0,0,0,-1,0,0,0,5,0,1,2,5,1,3,2,0,0,0,0,-6,-1,-3,-2,0,0,0,1,0,0,0,0,-3,0,0,0,0,0,0,0,0,0,0,1,-4,0,-1,-1,0,0,0,1,-1,-1,0,0,2,1,2,1,0,0,0,0,-2,0,-1,-1,0,1,0,1,-1,0,1,1,0,1,0,1,0,1,0,0,0,0,0,0,-1,0,0,0,5,1,2,1,-3,0,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,-5,0,-1,-2,-3,-1,-2,-1,0,-1,0,0,5,1,2,2,-2,-1,-1,-1,0,0,1,0,127,30,72,63,-43].map(v=>v*0.0802996634692);
// Identify a specific public database without sending data or inferring
// private terms from conversation history.
function lookup(q){
 const t=q.trim().replace(/[?!.]+$/,'').replace(/^(?:(?:molim te|možeš li|mozes li|mi|pa)\s+)*/iu,'');
 let m=t.match(/^(?:koja je|provjeri|potra[žz]i|prika[žz]i|daj)\s+(?:mi\s+)?(?:(?:trenutn|najnovij|zadnj)[au]\s+)?verzij[au]\s+(?:npm\s+paketa?|paketa?\s+(?:na\s+)?npm)\s+([a-z0-9][a-z0-9._-]{0,90})$/i);
 if(m)return {source:'npm',term:m[1].toLowerCase()};
 m=t.match(/^(?:prona[đd]i|na[đd]i|nadji|pretra[žz]i|potra[žz]i|provjeri|prika[žz]i|find|search)\s+(?:mi\s+)?(?:(?:nau[čc]ne|znanstvene|stru[čc]ne|academic|scientific|research)\s+)?(?:radove|studije|istra[žz]ivanja|papers|studies)\s+(?:o|na temu|about|on|for)\s+(.+)$/iu);
 if(m)return {source:'crossref',term:m[1]};
}
function wants(q){
 if(!q||q.length>600)return false;
 const t=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
 if(/\b(?:ne|nemoj\w*|bez|offline|stop|no|not|don't|prevedi|translate|nacrtaj|napravi|kreiraj|build|create|draw|generiši|generisi|privat\w*|token|password|lozink\w*|jmbg|iban|api)\b|@|https?:|[0-9]{7}/iu.test(t))return false;
 if(lookup(q))return true;
 // Require evidence of research intent in addition to the classifier.
 // Hash collisions must not turn normal follow-ups into a search.
 if(!/\b(?:\w*traz\w*|\w*gugl\w*|\w*netu?\b|online|web\w*|mrezi|wikipedi\w*|search|find|look up|(?:pronadi|nadji|nađi|provjeri|potvrdi)\b.*\bizvor\w*)/.test(t))return false;
 return score(features(q),weights)>=.85;
}
// Offer an editable query, never fetch automatically or send the transcript.
function queryFor(q,history=[]){
 const trimmed=q.trim().replace(/[?!.]+$/,'');
 const extract=t=>t.replace(/^(?:(?:pa|daj|hajde|molim te|onda|možeš li)\s+)*(?:pretra[žz]i|potra[žz]i|pogledaj|provjeri|vidi|proguglaj|izguglaj|istra[žz]i|prona[đd]i|search|look up)\s+(?:(?:mi|to|ga|je|na|the|webu?|netu|internetu?|online|za|for|o|ovo)(?=\s|$)\s*)*/iu,'').trim();
 const safe=t=>t.length<=120&&/^[\p{L}\p{M}\d .,()+'-]{2,120}$/u.test(t)&&!/(?:\d{7}|token|lozink|password|privat|jmbg|iban|zapamti|adresa|moj[aieu]?\b|zovem se|telefon|email|e-mail)/iu.test(t);
 const direct=lookup(q);
 if(direct)return safe(direct.term)?direct.term:'';
 const topic=extract(trimmed);
 if(topic)return safe(topic)&&topic!==trimmed?topic:'';
 for(const row of history.slice(-6).reverse()){
  if(row.role!=='user')continue;
  const t=row.content.trim().replace(/[?!.]+$/,'');
  if(/^(?:t?ko je (?:on|ona|autor)|kako|zašto|a on|na bosanskom)$/i.test(t))continue;
  const name=t.replace(/^(?:(?:reci|objasni) mi |znaš li |pa )*(?:t?ko je |[šs]ta je |kako radi |gdje je |o |what is |who is )/iu,'');
  return name!==t&&safe(name)?name:'';
 }
 return '';
}
function offer(q,message,input,mode,history=[]){
 if(!['auto','chat','web'].includes(mode)||(!wants(q)&&!(mode==='web'&&q.trim())))return false;
 message('Ti',q);input.value='';
 const body=message('CLEA AI','');
 const doc=body.ownerDocument;
 body.textContent='Provjeri pojam i odaberi izvor. Šaljem samo tekst iz polja kad pritisneš „Pretraži“.';
 const field=doc.createElement('input'),select=doc.createElement('select'),button=doc.createElement('button'),out=doc.createElement('div');
 field.type='search';field.maxLength=120;field.placeholder='Pojam za pretragu';field.setAttribute('aria-label',field.placeholder);
 field.value=queryFor(q,history);
 if(!field.value&&mode==='web'&&q.length<=120)field.value=q;
 select.setAttribute('aria-label','Izvor');
 for(const [value,label] of [['bs','Wikipedia BS'],['en','Wikipedia EN'],['git','GitHub'],['crossref','Članci u časopisima · Crossref'],['npm','Verzija paketa · npm']])select.add(new Option(label,value));
 select.value=lookup(q)?.source||'bs';
 button.type='button';button.textContent='Pretraži';out.setAttribute('role','status');
 for(const n of [field,select,button]){n.style.maxWidth='100%';n.style.display='block';n.style.marginTop='.6rem'}
 body.append(field,select,button,out);
 body.parentElement.dataset.mode='research';
 body.scrollIntoView({block:'nearest'});
 button.onclick=async()=>{
 const term=field.value.trim(),lang=select.value,git=lang==='git';
 if(!/^[\p{L}\p{M}\d .,()+'-]{2,120}$/u.test(term)||/\d{7}|(?:token|lozink|password|privat|jmbg|iban)/i.test(term)){out.textContent='Unesi kratak javni pojam bez ličnih podataka.';return}
 if(!['bs','en','git','npm','crossref'].includes(lang)||button.disabled)return;
 if(lang==='npm'&&!/^[a-z0-9][a-z0-9._-]{0,90}$/.test(term)){out.textContent='Unesi samo naziv javnog npm paketa bez prefiksa.';return}
 button.disabled=field.disabled=select.disabled=true;
 if(body.nextElementSibling?.matches('.clea-browser-slot'))body.nextElementSibling.remove();
 out.textContent='Tražim izvore…';
 const live=(phase,fields={})=>globalThis.CLEALive?.observe(body,{phase,...fields});
 const wikiHref=(language,title)=>{
  const slug=String(title||'').trim().replace(/ /g,'_');
  if(!/^[\p{L}\p{M}\p{N} ._()-]{1,180}$/u.test(slug))return '';
  return 'https://'+language+'.wikipedia.org/wiki/'+encodeURI(slug);
 };
 live('search');
 const base=lang==='crossref'?'https://api.crossref.org/works?rows=4&filter=type:journal-article&select=title,DOI,published,publisher&query.title=':
 lang==='npm'?'https://registry.npmjs.org/':git?'https://api.github.com/search/repositories?per_page=4&q=':'https://'+lang+'.wikipedia.org/w/api.php?origin=*&action=query&format=json&formatversion=2&generator=search&gsrlimit=4&gsrnamespace=0&prop=extracts&exintro=1&explaintext=1&exchars=320&exlimit=4&gsrsearch=';
 try{
 const res=await fetch(base+encodeURIComponent(term)+(lang==='npm'?'/latest':''),{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(8500)});
 if(lang==='npm'&&res.status===404){out.textContent='Nema javnog paketa s tom oznakom. Provjeri naziv.';live('unavailable');return}
 if(!res.ok)throw Error();
 const data=await res.json();
 if(data.error)throw Error();
 if(lang==='npm'||lang==='crossref'){
  out.replaceChildren();
  const link=(href,title,note)=>{
   const a=doc.createElement('a'),p=doc.createElement('p');
   a.href=href;a.textContent=title.slice(0,170);a.target='_blank';a.rel='noopener noreferrer';
   p.style.overflowWrap='anywhere';
   p.append(a,doc.createTextNode(' · '+note.slice(0,180)));out.append(p);
   live('read',{url:href,title:title.slice(0,150)});
  };
  if(lang==='npm'){
   if(data.name!==term||typeof data.version!=='string'||!/^\d+\.\d+\.\d+[-+.a-z0-9]*$/i.test(data.version))throw Error();
   // No HP needed. Validate the release record against the public latest tag.
   // Both endpoints belong to the same registry. No independent source or render claimed.
   const url=base+encodeURIComponent(term)+'/latest', release=base+encodeURIComponent(term)+'/'+data.version;
   live('read',{url,title:term+' · npm latest'});
   live('checking',{url:release});
   try{
    const record=await fetch(release,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(5500)});
    if(!record.ok)throw Error();
    const exact=await record.json();
    if(!exact?.name||!exact?.version)throw Error();
    live('read',{url:release,title:'npm · zapis izdanja'});
    if(exact.name!==term||exact.version!==data.version||!data.dist?.integrity||data.dist.integrity!==exact.dist?.integrity){
     live('inconsistent',{url});
     out.textContent='Zapisi se ne mogu uskladiti. Pokušaj ponovo.';
     return;
    }
    live('release',{url,value:data.version,at:new Date().toISOString()});
   }catch{live('partial',{url})}
   link('https://www.npmjs.com/package/'+term,term+' '+data.version,'npm latest'+(typeof data.license==='string'?' · '+data.license:''));
   live('complete');
  }else{
   let shown=0;
   for(const row of data.message.items.slice(0,4)){
    if(typeof row?.DOI!=='string'||!/^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/i.test(row.DOI)||typeof row.title?.[0]!=='string')continue;
    const year=row.published?.['date-parts']?.[0]?.[0];
    link('https://doi.org/'+row.DOI,row.title[0], [Number.isInteger(year)?year:null,row.publisher,'Crossref'].filter(Boolean).join(' · '));
    shown++;
   }
   if(!shown){out.textContent='Nema radova za ovaj pojam. Pokušaj na engleskom.';live('unavailable');}
   else live('complete');
  }
  return;
 }
 const rows=git?data.items:(data.query?.pages||[]).sort((a,b)=>a.index-b.index);
 out.replaceChildren();
 let shown=0;
 for(const item of rows.slice(0,4)){
 if(git?!/^[\w.-]+\/[\w.-]+$/.test(item.full_name):!Number.isSafeInteger(item.pageid))continue;
 const a=doc.createElement('a'),p=doc.createElement('p');
 const href=git?'https://github.com/'+item.full_name:(wikiHref(lang,item.title)||('https://'+lang+'.wikipedia.org/?curid='+item.pageid));
 a.href=href;
 a.textContent=String(git?item.full_name:item.title).slice(0,135);a.target='_blank';a.rel='noopener noreferrer';
 p.append(a,doc.createTextNode(' · '+String((git?item.description:item.extract)||'').slice(0,340)));out.append(p);
 if(!href.includes('?'))live('read',{url:href,title:a.textContent,excerpt:p.textContent});
 shown++;
 }
 if(!shown){out.textContent='Nema rezultata. Promijeni pojam ili izvor.';live('unavailable');}
 else live('complete');
 }catch{out.textContent='Izvor nije odgovorio. Pokušaj drugi izvor.';live('unavailable')}
 finally{button.disabled=field.disabled=select.disabled=false}
 };
 field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();button.click()}};
 return true;
}
globalThis.CLEAResearch=Object.freeze({wants,offer,queryFor});
})();

// Render observed events only. Page content is never mounted as HTML.
(()=>{
 const panels=new WeakMap(), key='clea.live.versions.v1';
 const node=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el};
 const labels={
  search:'Tražim javne izvore…',starting:'Pokrećem izolovani preglednik…',open:'Otvaram stranicu…',
  view:'Pregledam sadržaj',scroll:'Čitam dalje',read:'Pročitano',text:'Dostupni su tekstualni izvori',
  busy:'Preglednik je zauzet. Koristim tekstualne izvore.',skipped:'Stranica nije prikazana.',
  unavailable:'Prikaz nije dostupan. Provjeravam tekstualne izvore.',conflict:'Verzije se razlikuju.',
  checking:'Provjeravam zapis izdanja…',release:'Podudaraju se oznaka i zapis izdanja.',
  inconsistent:'Podaci o izdanju nisu potvrđeni.',partial:'Dostupna je samo oznaka latest.',
  match:'Verzija se podudara',complete:'Pregled završen',interrupted:'Pregled je prekinut.'
 };
 function publicLink(value){
  try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.hostname.includes('.'))return u.href;}catch{}
 }
 function anchor(url,label){
  const a=node('a',label);
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';return a;
 }
 function panel(body){
  const root=node('section'),head=node('header'),fold=node('button','CLEA Browser'),enlarge=node('button','Proširi');
  const status=node('output'),inner=node('section'),address=node('p'),frame=node('img'),list=node('ol'),note=node('p');
  root.className='clea-live';root.setAttribute('aria-label','CLEA Browser');
  address.className='clea-url';
  fold.type=enlarge.type='button';fold.setAttribute('aria-expanded','true');
  frame.hidden=true;frame.width=820;frame.height=490;
  status.setAttribute('role','status');status.setAttribute('aria-atomic','true');
  const listen=node('button','Pročitaj pregled'),caption=node('p');
  listen.type='button';caption.setAttribute('role','status');
  let speaking=false;
  const speaker=globalThis.CLEA7SenseSDK?.speaker?.();
  listen.onclick=async()=>{
   if(speaking){speaker.stop();return}
   const domains=[...new Set([...list.querySelectorAll('a')].map(a=>a.hostname))];
   const text=[status.textContent,...domains,note.textContent].filter(Boolean).join('. ');
   const voices=speaker?.voices()||[];
   const voice=['bs','hr','sr'].map(lang=>voices.find(v=>v.local&&v.language?.split('-')[0]===lang)).find(Boolean);
   caption.textContent=text;
   if(!voice){caption.textContent+=' · Nema odgovarajućeg lokalnog glasa.';return}
   speaking=true;listen.textContent='Zaustavi čitanje';
   try{await speaker.speak(text,{approved:true,voiceName:voice.name})}
   catch(error){if(error.code!=='Cancelled')caption.textContent+=' · Čitanje nije uspjelo.'}
   finally{speaking=false;listen.textContent='Pročitaj pregled'}
  };
  head.append(fold,enlarge,listen);inner.append(address,list,note);root.append(head,status,caption,inner);
  const dialog=node('dialog');
  dialog.className='clea-browser-dialog';dialog.setAttribute('aria-label','Prošireni pregled istraživanja');
  const slot=node('section');slot.className='clea-browser-slot';slot.append(root,dialog);
  body.after(slot);
  let imageURL;
  function showJPEG(data){
   if(!frame.isConnected)address.after(frame);
   if(imageURL)URL.revokeObjectURL(imageURL);
   if(location.pathname.startsWith('/studio/')){
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    imageURL=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
    frame.src=imageURL;
   }else frame.src='data:image/jpeg;base64,'+data;
   frame.hidden=false;
  }
  const cleanup=new MutationObserver(()=>{
   if(slot.isConnected)return;
   cleanup.disconnect();if(imageURL)URL.revokeObjectURL(imageURL);if(speaking)speaker.stop();
  });
  cleanup.observe(document.body,{childList:true,subtree:true});
  function expand(show){
   inner.hidden=!show;fold.setAttribute('aria-expanded',String(show));
   fold.title=show?'Sažmi pregled':'Prikaži pregled';
  }
  expand(true);
  fold.onclick=()=>expand(inner.hidden);
  enlarge.onclick=()=>{
   if(dialog.open){dialog.close();return}
   expand(true);dialog.append(root);enlarge.textContent='Vrati u razgovor';dialog.showModal();enlarge.focus();
  };
  dialog.onclose=()=>{slot.prepend(root);enlarge.textContent='Proširi';enlarge.focus({preventScroll:true})};
  root.scrollIntoView({block:'nearest'});
  return {root,frame,status,address,list,note,showJPEG,expand,seen:new Set(),dialog};
 }
 // Only confirmed public registry observations. Keep at most 12 in the tab.
 function compare(url,event){
  if(!/^https:\/\/(?:registry\.npmjs\.org\/[a-z0-9_-]+\/latest|pypi\.org\/project\/[\w.-]+\/)$/.test(url)||
      !/^\d[\w.+-]{0,50}$/.test(event.value)||!Number.isFinite(Date.parse(event.at)))return '';
  let text=(event.phase==='release'?'npm · provjerena verzija i oznaka integriteta · ':'Potvrđeno u registru i prikazu · ')+event.value;
  try{
   const entries=JSON.parse(sessionStorage.getItem(key)||'[]');
   const last=entries.find(r=>r.url===url);
   if(last&&last.value!==event.value&&/^\d[\w.+-]{0,50}$/.test(last.value))text+=' · ranije '+last.value;
   sessionStorage.setItem(key,JSON.stringify([{url,value:event.value,at:event.at},...entries.filter(r=>r.url!==url)].slice(0,12)));
  }catch{}
  return text;
 }
 // Search a real public guide without sending the question, even if the
 // remote model is down. Never attach source text to conversational memory.
 const words=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z0-9]{3,}/g)||[];
 const guides=new Map();
 async function guide(path){
  if(guides.has(path))return guides.get(path);
  const pending=(async()=>{
   const r=await fetch(path,{credentials:'same-origin',referrerPolicy:'no-referrer',redirect:'error',cache:'no-cache',signal:AbortSignal.timeout(5500)});
   if(!r.ok||!r.headers.get('content-type')?.includes('text/html'))throw Error();
   const raw=await r.text();
   if(raw.length>800000)throw Error();
   // Inert template. Copy only text, never nodes, URLs or handlers.
   const t=node('template');t.innerHTML=raw;
   const lines=[...t.content.querySelectorAll('h1,h2,h3,p,li')].filter(e=>!e.closest('nav,footer,header,script,style'))
     .map(e=>({heading:e.tagName.startsWith('H'),text:e.textContent.trim().replace(/\s+/g,' ').slice(0,400)})).filter(e=>e.text.length>4).slice(0,350);
   if(!lines.length)throw Error();
   return lines;
  })();
  guides.set(path,pending);
  try{return await pending}finally{guides.delete(path)}
 }
 function excerpt(ui,lines,index){
  const viewport=node('section');viewport.className='clea-reader';viewport.tabIndex=0;
  viewport.setAttribute('aria-label','Tekst stranice u načinu za čitanje');
  const start=Math.max(0,index-2);
  for(const {heading,text} of lines.slice(start,index+4))viewport.append(node(heading?'strong':'p',text));
  ui.reader?.remove();ui.reader=viewport;ui.address.after(viewport);
  const target=viewport.children[index-start];
  target.classList.add('clea-match');
  requestAnimationFrame(()=>{if(viewport.isConnected)viewport.scrollTo({top:target.offsetTop-5,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})});
 }
 async function begin(body,q){
  if(!q||panels.has(body)||!body.isConnected||document.getElementById('clea-offline-help')?.checked||
   !/^https?:$/.test(location.protocol)||/\b(?:offline|bez interneta|bez mreže|ne pretražuj)\b/iu.test(q))return;
  // Local product guide only. Ordinary questions use the live internet panel.
  if(!/\b(?:clea|bil|studio|sense|sdk|runtime)\b/i.test(q))return;
  const ui=panel(body);panels.set(body,ui);
  const {root,status,address}=ui;
  const path='/dokumentacija.html',url=new URL(path,location.origin).href;
  root.dataset.phase='guide';status.textContent='Pretražujem javne upute BL CLEA 7 na uređaju…';
  address.replaceChildren(anchor(url,'clea7.brzoilokalno.com'+path));
  const tokens=new Set(words(q).filter(w=>!['sto','sta','kako','sam','ako','ili','koji','gdje','ima','mogu','sve','koja','moze','ovo','ono','mene','zasto','ali','dali'].includes(w)));
  try{
   const lines=await guide(path);
   if(!root.isConnected||root.dataset.phase!=='guide')return;
   let best=-1,score=0;
   lines.forEach(({text},i)=>{
    let n=0;for(const w of new Set(words(text)))if(tokens.has(w))n+=w.length;
    if(n>score){score=n;best=i}
   });
   if(best<0){
    status.textContent='U javnim uputama nema podudaranja.';root.dataset.phase='no-match';
    ui.expand(false);return;
   }
   status.textContent='BL CLEA 7 · prikaz za čitanje';root.dataset.phase='document';
   excerpt(ui,lines,best);
  }catch{
   if(root.dataset.phase==='guide'){root.dataset.phase='offline';status.textContent='Javne upute nisu dostupne.';ui.expand(false)}
  }
 }
 // Observe only new pairs. Reopening a transcript never repeats a lookup.
 if(globalThis.document&&globalThis.MutationObserver){
  const watch=new MutationObserver(records=>{
   for(const r of records)for(const a of r.addedNodes){
    if(!a.matches?.('article.chat-message.assistant, article.home-message:not(.user)')||a.hasAttribute('data-restored'))continue;
    const u=a.previousElementSibling;
    if(!u?.matches('article.user:not([data-restored])')||!a.closest('#home-chat-log,#chat-log'))continue;
    const body=a.querySelector(':scope>div');
    if(body)begin(body,u.querySelector(':scope>div')?.textContent);
   }
  });
  watch.observe(document.documentElement,{childList:true,subtree:true});
 }
 function observe(body,event){
  if(!body?.isConnected||!Object.hasOwn(labels,event.phase))return;
  const url=publicLink(event.url);
  let ui=panels.get(body);
  if(!ui||!ui.root.isConnected){ui=panel(body);panels.set(body,ui)}
  if(['guide','no-match','offline','document'].includes(ui.root.dataset.phase)){
   ui.reader?.remove();ui.address.replaceChildren();ui.expand(true);
  }
  const {frame,status,address,list,note,seen}=ui;
  if(event.phase==='search'){ui.root.querySelector('p[role=status]').textContent='';list.replaceChildren();seen.clear();frame.hidden=true;address.replaceChildren();note.textContent='';ui.root.scrollIntoView({block:'nearest'})}
  status.textContent=labels[event.phase];
  ui.root.dataset.phase=event.phase;
  if(url){
   if(event.excerpt)excerpt(ui,[{text:event.excerpt.slice(0,600)}],0);
   if(address.firstChild?.href!==url){address.replaceChildren(anchor(url,url));frame.hidden=true}
   if(['view','scroll'].includes(event.phase)&&typeof event.image==='string'&&event.image.length<=63000&&/^\/9j\/[A-Za-z0-9+/=]+$/.test(event.image)){
    frame.alt='Snimak stranice '+new URL(url).hostname+' · položaj '+Number(event.y)+' px';
    ui.showJPEG(event.image);
    if(event.phase==='scroll')status.textContent+=' · '+Number(event.y)+' px';
   }
   if(event.phase==='read'&&!seen.has(url)&&seen.size<5){
    const li=node('li');li.append(anchor(url,String(event.title||url).slice(0,150)));list.append(li);seen.add(url);
   }
   if(event.phase==='match'||event.phase==='release')note.textContent=compare(url,event);
   if(event.phase==='conflict')note.textContent='Izvori se ne slažu. Vrijednost nije potvrđena.';
  }
  if(event.phase==='complete')status.textContent+=' · '+seen.size+' '+(seen.size===1?'izvor':'izvora');
  if(event.phase==='read'&&url&&/^[a-z]{2}\.wikipedia\.org$/.test(new URL(url).hostname))wikiPage(ui,url);
 }
 async function wikiPage(ui,url){
  const page=new URL(url);
  const title=decodeURIComponent(page.pathname.replace(/^\/wiki\//,''));
  if(!title||title.includes(':')||ui.wiki===url)return;
  ui.wiki=url;
  try{
   const api='https://'+page.hostname+'/w/api.php?origin=*&action=query&prop=extracts&exintro=1&explaintext=1&exchars=900&format=json&formatversion=2&redirects=1&titles='+encodeURIComponent(title.replace(/_/g,' '));
   const res=await fetch(api,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(7000)});
   if(!res.ok||!ui.root.isConnected)return;
   const row=(await res.json())?.query?.pages?.[0];
   const text=typeof row?.extract==='string'?row.extract.trim():'';
   if(!text||ui.root.dataset.phase==='view')return;
   excerpt(ui,[{heading:true,text:String(row.title||title).slice(0,160)},{heading:false,text:text.slice(0,900)}],0);
   ui.status.textContent='Wikipedia · tekst stranice';
  }catch{}
 }
 globalThis.document?.addEventListener('clea:live-search',()=>{
  const nodes=[...document.querySelectorAll('#home-chat-log .home-message:not(.user):not([data-mode="founder"]) > div, #chat-log .chat-message.assistant:not([data-mode="founder"]) > div')];
  const body=nodes.at(-1);
  if(body)observe(body,{phase:'search'});
 });
 globalThis.document?.addEventListener('click',e=>{
  if(e.target.closest?.('#clear-home-chat,#chat-clear'))try{sessionStorage.removeItem(key)}catch{}
 });
 function evidence(body,rows){
  if(!body?.isConnected||!Array.isArray(rows)||panels.get(body)?.seen.size)return;
  const visible=rows.filter(x=>publicLink(x?.url)&&typeof x.excerpt==='string'&&x.excerpt.trim()).slice(0,5);
  if(!visible.length)return;
  for(const {url,title} of visible)observe(body,{phase:'read',url,title});
  const ui=panels.get(body);
  if(!ui)return;
  ui.address.replaceChildren(anchor(visible[0].url,visible[0].url));
  ui.status.textContent='Tekst iz izvora · '+visible.length;
  excerpt(ui,visible.flatMap(x=>[{text:String(x.title||x.url).slice(0,120),heading:true},{text:x.excerpt.slice(0,650)}]),0);
 }
 // Only the existing live user request, never cloud or background resubmission.
 async function request(url,options,reconnect){
  const res=await fetch(url,options);
  if(res.status!==429||options.signal?.aborted)return res;
  const seconds=Number(res.headers.get('Retry-After'));
  if(!Number.isInteger(seconds)||seconds<1||seconds>60)return res;
  await res.body?.cancel().catch(()=>{});
  options.signal.throwIfAborted();
  reconnect?.('Nastavljam automatski za '+seconds+' s. Možeš zaustaviti zahtjev.');
  await new Promise((resolve,reject)=>{
   const stop=()=>{clearTimeout(timer);reject(options.signal.reason)};
   const timer=setTimeout(()=>{options.signal.removeEventListener('abort',stop);resolve()},seconds*1000+50);
   options.signal.addEventListener('abort',stop,{once:true});
  });
  options.signal.throwIfAborted();
  return fetch(url,options);
 }
 globalThis.CLEALive=Object.freeze({observe,evidence,request});
})();

// Reflect the compiler's own events. A verification receipt describes just
// the checks it ran. It says nothing about semantic or image quality.
(()=>{
 const names=new Map([
  ['request.validate','Ulaz'],['source.snapshot','BIL izvor'],['bil.compile','Kompajler'],
  ['runtime.shadow','Runtime'],['interface.describe','Studio'],['verification.report','Provjera']
 ]);
 function step(body,e){
  if(!body?.isConnected||!names.has(e?.capability))return;
  let list=body.querySelector('.clea-steps');
  if(!list){
   list=document.createElement('ol');list.className='clea-steps';
   list.setAttribute('aria-label','Rad Studija');list.setAttribute('aria-live','polite');body.append(list);
  }
  let pill=Array.from(list.children).find(item=>item.dataset.tool===e.capability);
  if(!pill){pill=document.createElement('li');pill.dataset.tool=e.capability;list.append(pill)}
  pill.textContent=names.get(e.capability)+(e.state==='completed'?' ✓':' …');
  pill.dataset.state=e.state;
  pill.title='Od početka provjere '+Math.round(e.elapsedMs)+' ms';
 }
 function receipt(body,proposal){
  for(const e of proposal.receipt?.events||[])step(body,e);
  const checks=proposal.receipt?.results?.s3?.checks;
  const trail=body.querySelector('.clea-steps');
  if(!trail||!checks)return;
  const details=document.createElement('details'),label=document.createElement('summary');
  label.textContent='Runtime · '+checks.filter(t=>t.passed).length+' od '+checks.length+' provjera';
  details.append(label);
  for(const check of checks){
   const row=document.createElement('p');
   row.textContent=(check.passed?'✓ ':'✗ ')+(check.name==='initialization'?'Pokretanje':check.name);
   details.append(row);
  }
  trail.after(details);
 }
 globalThis.CLEAStudioLive={step,receipt};
})();
