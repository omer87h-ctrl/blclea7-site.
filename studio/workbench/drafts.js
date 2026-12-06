'use strict';
/* Delete exactly the reviewed draft snapshot. Projects and app data are separate. */
(function(scope){
 async function remove(vault,row){
  if(!row||typeof row.key!=='string'||!row.key.startsWith('draft2:')||!row.value?.project?.id||
     !row.key.startsWith('draft2:'+row.value.project.id+':'))throw Error('Neispravna skica.');
  const expected=JSON.parse(JSON.stringify(row.value));
  await vault.batchConditional(row.key,expected,[],[row.key]);
  return {removed:row.key,projectPreserved:true,applicationDataPreserved:true};
 }
 scope.CLEA7Drafts=Object.freeze({remove});
})(globalThis);
