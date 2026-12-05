"""Actual IndexedDB deletion, competing writes, app navigation and offline readiness."""
import argparse, functools, http.server, json, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

def main():
    p=argparse.ArgumentParser();p.add_argument('--site',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=True)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.site)));threading.Thread(target=server.serve_forever,daemon=True).start()
    errors=[];documents=[]
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=browser.new_page(viewport={'width':390,'height':844})
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('request',lambda r:documents.append(r.url) if r.is_navigation_request() and r.frame==page.main_frame else None)
            url=f'http://127.0.0.1:{server.server_port}/studio/workbench/'
            page.goto(url);page.wait_for_function("()=>document.documentElement.dataset.cleaBoot==='ready'")
            assert page.locator('#studio-start').is_visible()
            page.evaluate("""async()=>{const v=new CLEA7.Vault();await v.ready;const p=CLEA7Format.project('blank');p.name='Draft deletion acceptance';globalThis.testDraft=p;await v.put('draft2:'+p.id+':acceptance',{project:p,base:null,time:Date.now()});await v.put('project2:'+p.id,p);await v.put('app2:'+p.id,{state:{preserved:79}})}""")
            page.locator('#studio-home').click()
            delete=page.get_by_role('button',name='Obriši skicu: Draft deletion acceptance',exact=True)
            delete.wait_for(state='visible');page.once('dialog',lambda d:d.dismiss());delete.click();assert delete.count()==1
            page.once('dialog',lambda d:d.accept());delete.click();delete.wait_for(state='detached')
            preserved=page.evaluate("""async()=>{const v=new CLEA7.Vault();await v.ready;return {draft:await v.get('draft2:'+testDraft.id+':acceptance'),project:!!(await v.get('project2:'+testDraft.id)),data:await v.get('app2:'+testDraft.id)}}""")
            assert preserved=={'draft':None,'project':True,'data':{'state':{'preserved':79}}},preserved
            # A stale deletion must lose the atomic race against a newer draft.
            conflict=page.evaluate("""async()=>{const v=new CLEA7.Vault();await v.ready;const key='draft2:'+testDraft.id+':race';const row={key,value:{project:testDraft,base:null,time:1}};await v.put(key,row.value);await v.put(key,{...row.value,time:2});try{await CLEA7Drafts.remove(v,row);return false}catch{return (await v.get(key)).time===2}}""");assert conflict
            page.locator('.studio-topbar>a').first.click();assert page.locator('#studio-start').is_visible()
            page.locator('.private-studio-tools>summary').click();page.locator('.private-studio-tools a.primary').click();assert page.locator('#build').is_visible();assert len(documents)==1,documents
            page.evaluate("CLEA7ProductEntry.request('clea-chat')");page.locator('#chat-question').wait_for(state='visible')
            page.wait_for_function("()=>CLEA7ChatWorkspace.modelInfo !== undefined || document.getElementById('chat-ready').textContent.includes('provjeren') || document.getElementById('chat-ready').textContent.includes('lokalna')",timeout=20000)
            page.locator('#chat-question').fill('Šta je BIL?');page.locator('#chat-send').click()
            page.wait_for_function("()=>document.querySelectorAll('#chat-log .chat-message.assistant').length>0 && !document.getElementById('chat-stop').disabled===false",timeout=20000)
            replies=page.locator('#chat-log .chat-message.assistant').all_text_contents();assert any('BIL' in r or 'bil' in r for r in replies),replies
            assert page.locator('#chat-log .chat-message.assistant[data-mode=neural]').count()>0
            page.screenshot(path=str(a.output/'mobile-conversation.png'))
            page.reload();page.wait_for_function("()=>document.documentElement.dataset.cleaBoot==='ready'")
            page.locator('#studio-home').click();page.get_by_role('button',name='Obriši skicu: Draft deletion acceptance',exact=True).wait_for(state='visible');assert page.get_by_role('button',name='Obriši skicu: Draft deletion acceptance',exact=True).count()==1 # only the intentionally newer race draft remains
            assert not errors,errors
            report={'format':'clea7.final-browser-integrity/1','passed':True,'actualChromium':True,'actualIndexedDB':True,'draftDeletion':True,'cancelPreservesDraft':True,'concurrentWritePreserved':True,'savedProjectPreserved':True,'applicationDataPreserved':True,'sameDocumentHomeAndExport':True,'localWeightsInference':True,'physicalAndroid':False,'hpInference':False,'errors':errors}
            (a.output/'verification.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report));browser.close()
    finally:server.shutdown();server.server_close()

if __name__=='__main__':main()
