"""Transport faults are injected. Student, BIL, UI and memory run unmodified."""
from pathlib import Path
import mimetypes
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SITE='https://clea7.brzoilokalno.com/'
posts=[]
errors=[]


def route(r):
    req=r.request
    url=urlsplit(req.url)
    if req.url.startswith(SITE):
        f=(ROOT/unquote(url.path).lstrip('/')).resolve()
        if f.is_dir(): f=(f/'index.html').resolve()
        if not f.is_relative_to(ROOT) or not f.is_file():return r.abort()
        return r.fulfill(path=str(f),content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
    if url.hostname!='clea-synthesis-hybrid.omerhotovic87h.workers.dev':return r.abort()
    headers={'Access-Control-Allow-Origin':SITE[:-1],'Access-Control-Allow-Headers':'Content-Type',
             'Access-Control-Allow-Methods':'POST,GET','Access-Control-Expose-Headers':'Retry-After'}
    if req.method=='OPTIONS':return r.fulfill(status=204,headers=headers)
    if req.method=='GET':return r.fulfill(status=503,headers=headers,json={'ready':False})
    posts.append(req.post_data_json)
    return r.fulfill(status=429,headers={**headers,'Retry-After':'7200'},json={'fallback':True})


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for width in [390,1280]:
        posts.clear()
        ctx=browser.new_context(viewport={'width':width,'height':760},service_workers='block')
        ctx.route('**/*',route)
        p=ctx.new_page()
        p.on('pageerror',lambda error:errors.append(str(error)))
        p.set_default_timeout(12000)
        p.goto(SITE)
        p.evaluate("localStorage.setItem('clea.cloud.chat.v1','1')")
        p.reload()
        fast=p.locator('#home-cloud-first')
        assert not fast.is_checked() and fast.is_enabled()
        fast.evaluate("el=>el.click()")
        assert fast.is_checked()
        p.locator('#home-cloud-consent').evaluate("el=>el.click()")
        assert not fast.is_checked() and fast.is_disabled()
        p.locator('#home-cloud-consent').evaluate("el=>el.click()")
        fast.evaluate("el=>el.click()")
        assert fast.is_checked()
        assert p.evaluate('''()=>CLEAIntent.freshDraft("Sastavi naslov za tu priču") &&
           !CLEAIntent.freshDraft("Ponovi naslov i objasni kako je nastao") &&
           CLEAIntent.repeatsDraft([{role:"assistant",content:"jedan dva tri četiri pet šest sedam osam devet deset"}],
              "Uvod. Jedan, dva tri četiri PET šest sedam osam devet deset.")''')
        def submit(value):
            if width<850: p.evaluate("document.querySelector('button[data-view=ai]').click()")
            p.fill('#home-question',value)
            p.locator('#home-chat-form').evaluate('f=>f.requestSubmit()')
            p.wait_for_function("()=>!document.querySelector('#home-chat-form button[type=submit]').disabled")
            return p.locator('#home-chat-log article').last.inner_text()
        first=submit('Kako se uči jedrenje?')
        assert 'od ' in first and 'za minutu' not in first,first
        assert not p.input_value('#home-question')
        p.locator('.home-recovery button').first.click()
        p.wait_for_function("()=>!document.querySelector('#home-chat-form button[type=submit]').disabled")
        assert p.locator('#home-chat-log .user').count()==1
        p.locator('.home-recovery button').last.click()
        assert p.input_value('#home-question')=='Kako se uči jedrenje?'
        second=submit('šta')
        assert 'za minutu' not in second and 'Cloud trenutno' not in second,second
        submit('šta')
        assert len(posts)==1,posts
        assert p.locator('#home-chat-log .user').count()==2
        for greeting in ['Alo, šta?', 'Šta ima, ba?', 'Gdje si?', 'Hvala ti']:
            assert '?' in submit(greeting) or greeting.startswith('Hvala')
            assert p.locator('[data-context-span="social-language"]').last.get_attribute('data-fingerprint')
        assert '119' in submit('17 * 7')
        assert 'torbu' in submit('Zapamti za ljetni izlet biram zelenu torbu')
        assert 'ruksak' in submit('Zapamti za ljetni izlet biram crveni ruksak')
        answer=submit('Šta sam izabrao za ljetni izlet?')
        assert 'crveni ruksak' in answer and 'torbu' not in answer,answer
        assert p.locator('#home-chat-log article').last.get_attribute('data-mode')=='neural'
        assert not p.input_value('#home-question')
        p.reload()
        assert not fast.is_checked()
        assert p.evaluate('CLEA7PublicBrain.cloudWindow.quota-Date.now()>7000000')
        assert 'od ' in submit('Zašto se galebovi vraćaju na obalu?')
        assert len(posts)==1 and not errors,errors
        print(width,'HTTP 429 fixture, 1 cloud request, no duplicate, BIL and student verified')
        ctx.close()
    browser.close()
