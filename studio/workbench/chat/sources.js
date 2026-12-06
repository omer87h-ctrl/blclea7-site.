'use strict';
(function(s){
 function render(target,items){
  target.querySelector(':scope>.clea-sources')?.remove();if(!Array.isArray(items))return;
  const valid=[];for(const row of items.slice(0,6)){try{const u=new URL(row.url);if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||typeof row.title!=='string')continue;valid.push({...row,url:u.href});}catch{}}
  if(!valid.length)return;const d=document.createElement('details'),title=document.createElement('summary'),list=document.createElement('ul');d.className='clea-sources';title.textContent='Izvori · '+valid.length;d.append(title,list);
  for(const row of valid){const li=document.createElement('li'),a=document.createElement('a');a.href=row.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=row.title.slice(0,160);li.append(a);list.append(li);}target.append(d);
 }
 s.CLEA7Sources=Object.freeze({render});
})(globalThis);
