'use strict';
const assert=require('node:assert/strict');
require('../razgovor/intent.js');
require('../razgovor/social-weights.js');
const model=globalThis.CLEASocialWeights;
assert.equal(model.teachers.length,2);
const replies=new Set();
for(const line of ['Hej, ba!','Alo, šta?','Đe si','Kako si danas?', 'Hvala lijepo','Ćao','Šta ima, jarane?','Čujemo se!']){
 for(let i=0;i<20;i++){
  const answer=CLEAIntent.smallTalk(line);
  assert.equal(answer?.modelFingerprint,model.sha256,line);
  assert.match(answer.text,/^[^.!?]+[.?!] [^.!?]+[.?!]$/u);
  replies.add(answer.text);
 }
}
assert.ok(replies.size>=12);
for(const line of ['šta','Kako si to izračunala?','Hvala, ali provjeri izvor','Gdje si smještena?', 'Hej, nacrtaj vrt','Alo šta znači magnetizam','Gdje si bila?','onako','Prevedi: zdravo']){
 assert.equal(CLEAIntent.smallTalk(line),undefined,line);
}
assert.equal(CLEAIntent.smallTalk('zdravo',[{role:'user',content:'Na engleskom'}]),undefined);
assert.ok(CLEAIntent.smallTalk('onako',[{role:'assistant',content:'Kako si ti?'}]));
console.log(replies.size,'unique replies without remote inference');
