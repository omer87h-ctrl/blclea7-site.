"""Delay the actual editor to catch the wrong-screen flash and document reloads."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright

def main():
 p=argparse.ArgumentParser();p.add_argument('--site',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=True)
 class Quiet(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.site)));threading.Thread(target=server.serve_forever,daemon=True).start();errors=[];blocked=[];documents=[]
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=browser.new_page(viewport={'width':390,'height':844});page.on('pageerror',lambda error:errors.append(str(error)));page.on('request',lambda request:documents.append(request.url) if request.is_navigation_request() and request.frame==page.main_frame else None)
   page.route('**/studio.js?*',lambda route:blocked.append(route))
   with page.expect_request('**/studio.js?*'):
    page.goto(f'http://127.0.0.1:{server.server_port}/studio/workbench/?workspace=clea-chat&audience=public&client=android',wait_until='commit')
   page.wait_for_function("()=>document.body&&document.getElementById('design')&&document.documentElement.dataset.cleaBoot==='loading'")
   assert not page.locator('#design').is_visible();assert not page.locator('.studio-topbar').is_visible()
   page.screenshot(path=str(a.output/'loading.png'))
   page.evaluate("""()=>{globalThis.visibleStartupPanels=[];globalThis.watchStartup=true;function observe(){if(!watchStartup)return;for(const p of document.querySelectorAll('main>.panel'))if(!p.hidden&&getComputedStyle(p).visibility==='visible'&&p.getBoundingClientRect().height)visibleStartupPanels.push(p.id);requestAnimationFrame(observe)}observe()}""")
   page.wait_for_function("()=>document.querySelector('script[src*=\"studio.js\"]')!==null")
   assert blocked,'The real editor was not delayed'
   for route in blocked:route.continue_()
   page.wait_for_function("()=>document.documentElement.dataset.cleaBoot==='ready'")
   page.locator('#chat-question').wait_for(state='visible')
   startup=page.evaluate("()=>{watchStartup=false;return visibleStartupPanels}");assert 'design' not in startup,startup
   page.locator('#chat-question').fill('Moje neslano pitanje ostaje ovdje.')
   before=page.evaluate("()=>{globalThis.shellDocumentToken={};globalThis.shellTokenCopy=shellDocumentToken;return {id:CLEA7Workbench.snapshot().id,documents:performance.getEntriesByType('navigation').length}}")
   page.evaluate("CLEA7ProductEntry.request('draw')");page.locator('#draw').wait_for(state='visible')
   assert 'workspace=draw' in page.url
   page.evaluate("CLEA7ProductEntry.request('clea-chat')");page.locator('#chat-question').wait_for(state='visible')
   assert page.locator('#chat-question').input_value()=='Moje neslano pitanje ostaje ovdje.'
   assert page.evaluate('shellDocumentToken===shellTokenCopy')
   assert page.evaluate('CLEA7Workbench.snapshot().id')==before['id']
   assert len(documents)==1,documents
   assert not page.evaluate("'CLEA7500Device' in globalThis")
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert errors==[],errors
   page.screenshot(path=str(a.output/'chat.png'))
   result={'format':'clea7.actual-app-shell-browser/1','passed':True,'actualChromium':True,'actualEditorLoadDelayed':True,'wrongDesignScreenVisible':False,'aiDrawSwitchInOneDocument':True,'unsentQuestionRetained':True,'projectIdentityRetained':True,'mainDocumentRequests':len(documents),'mobile390px':True,'ownerNativeBridgeAttached':False,'physicalAndroid':False,'modelInferenceExecuted':False,'errors':errors};(a.output/'verification.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result));browser.close()
 finally:server.shutdown();server.server_close()

if __name__=='__main__':main()
