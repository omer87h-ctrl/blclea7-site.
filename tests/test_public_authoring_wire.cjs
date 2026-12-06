'use strict';
// Regression from actual failed authoring: precise wire diagnostics, no neural claim.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.env.CLEA7_SOURCE_WEB||(fs.existsSync('web/workbench')?'web':'studio');
const scope={TextEncoder,TextDecoder,performance,console};scope.globalThis=scope;vm.createContext(scope);
for(const name of ['depth.js','bil-compiler.js','public-studio-agent.js'])vm.runInContext(fs.readFileSync(root+'/workbench/'+name,'utf8'),scope);
const wire=scope.CLEA7PublicStudioAgent;
assert.equal(wire.readableInk('#a1f4d8'),'#000000');assert.equal(wire.readableInk('#10232a'),'#ffffff');
assert.throws(()=>wire.eventRows('OPEN|home|title\nEND'),/OPEN row requires exactly 2 columns/);
assert.throws(()=>wire.eventRows('BIL|result|a + b\nEND'),/Use BIL\|complete BIL statement/);
const parsed=wire.eventRows('SET|result|first + second\nINPUT|first|8\nINPUT|second|4\nEXPECT|result|12\nEND');
assert.equal(parsed.steps[0][0],'set');assert.equal(parsed.test.expect.result,12);
const result=wire.handler(parsed,{name:'addNumbers'},{state:[{name:'first'},{name:'second'},{name:'result'}],screens:[{id:'home'}]});
assert.equal(result.steps[0].expression,'first + second');
assert.throws(()=>wire.handler({...parsed,test:{inputs:{},expect:{}}},{name:'addNumbers'},{state:[{name:'first'},{name:'second'},{name:'result'}],screens:[{id:'home'}]}),/provjerljivo očekivanje/);
console.log('PASS actual authoring codec diagnostics, declared targets and required test expectations; no model inference claimed');
