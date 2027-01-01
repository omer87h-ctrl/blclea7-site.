'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
require('../razgovor/founder-gate.js');
const gate=globalThis.CLEAFounderGate;
assert.equal(gate.PHRASE,'Founder Omer H 1N his Clea');
assert.equal(gate.INDICATOR,'CLEA FOUNDER MODE — Learning & Evolution');
assert.equal(gate.phrase('  Founder Omer H 1N his Clea  '),true);
assert.equal(gate.phrase('founder omer h 1n his clea'),false);
assert.equal(gate.phrase('Objasni Founder Omer H 1N his Clea'),false);
assert.equal(gate.normalize('Uvjek neznam rješenje'),'Uvijek ne znam rješenje');
const lesson=gate.lesson('nauči riječ jarane znači drug');
assert.equal(lesson.domain,'Founder Language');
assert.match(lesson.text,/jarane/);
assert.throws(()=>gate.lesson('zapamti token sk-abcdefghijklmnopqrstuvwxyz0123456789'),/privatne/i);
const coreCandidates=[
 process.env.CLEA_CORE_PATH,
 path.join(__dirname,'../../core/clea7/clea7500/founder_learning.py'),
 path.join(__dirname,'../../BL-Clea7-by-brzoilokalno/clea7/clea7500/founder_learning.py')
].filter(Boolean);
const coreFile=coreCandidates.find(p=>fs.existsSync(p));
assert.ok(coreFile,'founder_learning.py not found in core/ or BL-Clea7-by-brzoilokalno/');
const py=fs.readFileSync(coreFile,'utf8');
assert.match(py,/ACTIVATION = 'Founder Omer H 1N his Clea'/);
assert.match(py,/INDICATOR = 'CLEA FOUNDER MODE — Learning & Evolution'/);
for(const word of ['neznam','uvjek','predpostavka','slijedeći put'])assert.match(py,new RegExp("'"+word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+"'"));
const evo=gate.lesson('Popravi mobilni prikaz dugmadi u Studiju');
assert.equal(evo.domain,'CLEA Evolution History');
assert.equal(evo.kind,'evolution');
assert.match(evo.command,/python -m clea7\.evolution enqueue/);
require('../razgovor/auto-research.js');
assert.equal(CLEAAutoResearch.autoResearch('Founder Omer H 1N his Clea'),false);
assert.equal(CLEAAutoResearch.autoResearch('Šta je kvantno računarstvo?'),true);
assert.equal(CLEAAutoResearch.autoResearch('Moj token je tajna123'),false);
assert.equal(CLEAAutoResearch.autoResearch('napravi aplikaciju za bilješke'),false);
