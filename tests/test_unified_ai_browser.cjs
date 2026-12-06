'use strict';
const {clickStudioPanel}=require('./studio_navigation.cjs');
const assert=require('node:assert/strict'),{createRequire}=require('node:module');
const {chromium}=createRequire('/tmp/clea7-qa/package.json')('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CLEA7_CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1300,height:900}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',dialog=>dialog.accept());
 try{
  await page.goto('http://127.0.0.1:'+(process.env.CLEA7_TEST_PORT||4173)+'/studio/workbench/');
  await page.waitForFunction(()=>globalThis.CLEA7Workbench&&globalThis.CLEA7LocalAIWorkspace);
  assert.equal((await page.locator('[data-panel="clea-chat"]').innerText()),'CLEA AI');
  assert.equal(await page.locator('[data-panel="clea-ai"]').count(),0);
  assert.equal(await page.locator('[data-panel="assistant"]').count(),0);
  await clickStudioPanel(page,'[data-panel="clea-chat"]');
  await page.waitForFunction(()=>CLEA7ChatWorkspace.description?.parameterCount===135349);assert(await page.locator('#chat-send').isEnabled());
  assert(await page.locator('#clea-offline-help').isChecked());
  console.log('PASS ONE CLEA AI NAV: one AI entry and dispatcher; owned local help prepares automatically');

  await page.locator('#clea-ai-task-mode').selectOption('examples');
  const before=await page.evaluate(()=>CLEA7Workbench.project.id);
  await page.locator('#chat-question').fill('Napravi aplikaciju za zalihe i radne naloge.');
  await page.locator('#chat-send').click();
  await page.getByRole('button',{name:'Otvori u Studiju i testiraj'}).waitFor();
  assert((await page.locator('#chat-log').innerText()).includes('Radni nalozi'));
  assert.equal(before,await page.evaluate(()=>CLEA7Workbench.project.id));
  await page.getByRole('button',{name:'Otvori u Studiju i testiraj'}).click();
  await page.waitForFunction(()=>Boolean(CLEA7Workbench.engine?.state && CLEA7Workbench.project.tables.stock && CLEA7Workbench.project.tables.orders));
  assert.notEqual(await page.evaluate(()=>CLEA7Workbench.project.id),before);
  console.log('PASS ONE CLEA AI TOOL: explicit prepared business example executed only after approval (not general neural authoring)');

  await clickStudioPanel(page,'[data-panel="clea-chat"]');
  await page.locator('#chat-question').fill('Napravi aplikaciju za zalihe i video');
  await page.locator('#chat-send').click();
  await page.waitForFunction(()=>document.getElementById('chat-log').textContent.includes('Nepodržan')||document.getElementById('chat-log').textContent.includes('nepodržane'));
  console.log('PASS ONE CLEA AI SAFETY: unsupported features refused');

  await page.locator('#chat-question').fill('Napravi kalkulator');
  await page.locator('#chat-send').click();
  await page.getByRole('button',{name:'Pregledao sam — primijeni u Studiju'}).waitFor({timeout:25000});
  assert((await page.locator('#chat-log').innerText()).includes('BIL kalkulator'));
  console.log('PASS ONE CLEA AI TOOL: explicit prepared BIL calculator proposal inside chat (not general neural authoring)');
  await page.getByRole('button',{name:'Pregledao sam — primijeni u Studiju'}).click();
  await page.waitForFunction(()=>Boolean(CLEA7Workbench.project.bil?.ir && CLEA7Workbench.engine?.state?.bilValues),null,{timeout:25000});
  console.log('PASS ONE CLEA AI TOOL: reviewed BIL app executed in real Runtime');
  await clickStudioPanel(page,'[data-panel="clea-chat"]');

  await page.locator('#clea-ai-task-mode').selectOption('auto');
  await page.locator('#chat-question').fill('Šta je BIL?');
  await page.locator('#chat-send').click();
  await page.waitForFunction(()=>Boolean(document.querySelector('#chat-log .chat-message.assistant[data-mode]')),null,{timeout:30000});
  assert.deepEqual(errors,[]);
  console.log('PASS ONE CLEA AI MODEL: existing neural conversation preserved');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
