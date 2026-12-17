"""Real candidate UI, local model and optional live HP HTTPS acceptance.

The live mode serves reviewed candidate static files under the public origin
in this test browser only. Qwen requests go to the actual public HP endpoint;
no response fixtures are installed. It does not claim publication or a physical APK test.
"""
import argparse,base64,datetime,functools,hashlib,http.server,json,mimetypes,subprocess,threading,urllib.request
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
def main():
    p=argparse.ArgumentParser();p.add_argument('--site',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--live-hp',action='store_true');a=p.parse_args();site=a.site.resolve();a.output.mkdir(parents=True,exist_ok=True)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(site)));threading.Thread(target=server.serve_forever,daemon=True).start();base='http://127.0.0.1:'+str(server.server_port);errors=[];checks=[];args=['--no-sandbox']
    if a.live_hp:
        keys=[]
        for url in ['https://clea7.brzoilokalno.com/','https://voting-crafty-protegee.ngrok-free.dev/health']:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'ngrok-skip-browser-warning':'1'}),timeout=15) as r:cert=r.fp.raw._sock.getpeercert(binary_form=True)
            key=subprocess.run(['openssl','x509','-inform','DER','-pubkey','-noout'],input=cert,capture_output=True,check=True).stdout
            der=subprocess.run(['openssl','pkey','-pubin','-outform','DER'],input=key,capture_output=True,check=True).stdout;keys.append(base64.b64encode(hashlib.sha256(der).digest()).decode())
        args.append('--ignore-certificate-errors-spki-list='+','.join(keys))
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=args)
            context=browser.new_context(viewport={'width':1586,'height':992});context.route('https://voting-crafty-protegee.ngrok-free.dev/**',lambda r:r.abort())
            page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+'/',wait_until='networkidle');assert page.locator('.tool-card').count()==5
            assert page.locator('img').evaluate_all('(xs)=>xs.every(x=>x.complete&&x.naturalWidth>0)');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path=str(a.output/'desktop.png'));checks.append('desktop reference composition, five cards, original images and no horizontal overflow')
            page.locator('#home-question').fill('Šta je BIL?');page.locator('#home-chat-form').evaluate('(f)=>f.requestSubmit()');page.locator('.home-message[data-mode=neural]').wait_for(timeout=30000);assert 'BIL' in page.locator('.home-message[data-mode=neural]').inner_text();checks.append('actual bundled local weights answer through the new dashboard')
            page.locator('#tech-note').fill('Moja bilješka');page.locator('#save-tech-note').click();page.reload(wait_until='networkidle');assert page.locator('#tech-note').input_value()=='Moja bilješka';page.evaluate("localStorage.removeItem('clea.dashboard.tech-draft.v1')");checks.append('local TECH draft survives reload without publication')
            page.get_by_role('button',name='Šta je ovo',exact=True).click();assert page.locator('#gallery-info').is_visible();assert 'Istraži skulpturu' in page.locator('#gallery-info').inner_text();page.locator('#gallery-info .dialog-close').click()
            page.goto(base+'/downloads/CLEA-Galerija.html',wait_until='networkidle');page.get_by_role('button',name='Istraži skulpturu',exact=True).click();page.get_by_text('Posjete ovom djelu',exact=True).wait_for();page.get_by_role('button',name='Nazad u galeriju',exact=True).click();page.get_by_role('button',name='Istraži skulpturu',exact=True).wait_for();checks.append('exported BIL gallery executes real navigation and state')
            page.goto(base+'/studio/workbench/?workspace=studio-start',wait_until='networkidle');page.wait_for_function("()=>document.documentElement.dataset.cleaBoot==='ready'");assert page.locator('#studio-start').is_visible();checks.append('project link opens the actual chooser')
            page.set_viewport_size({'width':390,'height':844});page.goto(base+'/',wait_until='networkidle');page.screenshot(path=str(a.output/'home-mobile.png'),full_page=True);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');page.get_by_role('button',name='CLEA AI',exact=True).click();assert page.locator('.ai-phone').is_visible();page.get_by_role('button',name='Sense',exact=True).click();assert page.locator('.sense-phone').is_visible();checks.append('mobile Studio, AI and Sense switch inside the same dashboard')
            page.goto(base+'/studio/workbench/?workspace=clea-chat&audience=public',wait_until='networkidle');page.wait_for_function('()=>CLEA7ChatWorkspace.description!==null');page.locator('#chat-question').fill('Šta je BIL?');page.locator('#chat-send').click();page.locator('#chat-log .assistant[data-mode=neural]').wait_for(timeout=30000)
            for height in [844,560]:
                page.set_viewport_size({'width':390,'height':height});page.wait_for_timeout(150)
                rect=page.locator('#chat-form').bounding_box();assert rect['y']+rect['height']<=height+1,(height,rect)
                left=page.locator('#chat-question').bounding_box();right=page.locator('#chat-send').bounding_box();assert abs(left['y']-right['y'])<2,(left,right)
                assert page.locator('#chat-log').evaluate('(x)=>x.scrollHeight-x.clientHeight-x.scrollTop<4')
            page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(150);page.screenshot(path=str(a.output/'chat-mobile.png'));checks.append('390px conversation follows real answer; composer remains visible at 844px and 560px height')
            assert not errors,errors
            live=False
            if a.live_hp:
                c=browser.new_context(viewport={'width':390,'height':844})
                def candidate(route):
                    file=(site/unquote(urlsplit(route.request.url).path).lstrip('/')).resolve()
                    if file.is_dir():file=file/'index.html'
                    if not file.is_relative_to(site) or not file.is_file():return route.fulfill(status=404,body='Not found')
                    route.fulfill(path=str(file),content_type=mimetypes.guess_type(file)[0] or 'application/octet-stream')
                c.route('https://clea7.brzoilokalno.com/**',candidate);g=c.new_page();g.on('pageerror',lambda e:errors.append(str(e)))
                g.goto('https://clea7.brzoilokalno.com/studio/workbench/?workspace=clea-chat&audience=public',wait_until='networkidle');g.wait_for_function("()=>document.getElementById('chat-ready').textContent.includes('HP spreman')",timeout=20000)
                g.locator('#chat-question').fill('Koliko je 17 plus 26? Odgovori samo brojem.');g.locator('#chat-send').click();g.wait_for_function("()=>[...document.querySelectorAll('#chat-log .assistant')].some(x=>x.textContent.includes('43'))&&!document.getElementById('chat-send').disabled",timeout=120000)
                assert '43' in g.locator('#chat-log .assistant').last.inner_text();g.screenshot(path=str(site/'assets/clea-ai-preview-20261206.png'));g.screenshot(path=str(a.output/'live-hp-candidate.png'));live=True;checks.append('candidate mobile chat receives actual live HP Qwen answer 43 through real HTTPS and CORS')
                assert not errors,errors;c.close()
            report={'format':'clea7.reference-dashboard-acceptance/1','checkedAtUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'passed':True,'candidateStaticFiles':True,'publishedByThisTest':False,'actualLocalWeights':True,'actualPublicHPInference':live,'physicalAndroid':False,'checks':checks,'errors':errors}
            (a.output/'verification.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False));browser.close()
    finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
