"""Real navigation/local data tests. No model response or HP availability claim."""
import json
import mimetypes
import os
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

site=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('CLEA_ROUTES_EVIDENCE','/tmp/clea-owner-routes'))
out.mkdir(parents=True,exist_ok=True)
origin='https://clea7.brzoilokalno.com'
checks=[]
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
    def route(r):
        url=urlsplit(r.request.url)
        if url.hostname=='clea7.brzoilokalno.com':
            file=(site/unquote(url.path).lstrip('/')).resolve()
            if file.is_dir():file/='index.html'
            if file.is_relative_to(site) and file.is_file():
                return r.fulfill(path=str(file),content_type=mimetypes.guess_type(file)[0] or 'application/octet-stream')
        return r.abort()
    if not os.environ.get('CLEA_DEPLOYED_ROUTES'):context.route('**/*',route)
    page=context.new_page()
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(origin+'/')
    page.wait_for_function('()=>!!globalThis.CLEA7SenseNavigation?.startLive')
    for width in (1440,390):
        page.set_viewport_size({'width':width,'height':1000})
        assert page.locator('#suite-settings:visible,[data-settings]:visible').count()==1,{'width':width,'buttons':page.locator('#suite-settings,[data-settings]').evaluate_all('(nodes)=>nodes.map(n=>({id:n.id,text:n.textContent,display:getComputedStyle(n).display,rect:!!n.getClientRects().length}))')}
    for width in (320,375,768,850):
        page.set_viewport_size({'width':width,'height':780})
        for view in ('ai','sense','studio'):
            page.locator(f'button[data-view="{view}"]').click()
            settings=page.locator('#suite-settings:visible,[data-settings]:visible')
            assert settings.count()==1,(width,view)
            settings.click(timeout=3500)
            assert page.locator('#home-cloud-consent').is_visible()
            page.locator('#settings-dialog .dialog-close').click()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,view)
    page.set_viewport_size({'width':1440,'height':1000})
    checks.append('One visible settings action on desktop and mobile')
    page.locator('#home-sense-toggle').click()
    page.wait_for_function('()=>CLEA7SenseNavigation.isActive()')
    page.screenshot(path=str(out/'desktop-home.png'),full_page=True)
    page.goto(origin+'/studio/workbench/?workspace=studio-start')
    page.wait_for_function('()=>globalThis.CLEA7StudioUiReady&&CLEA7SenseNavigation.isActive()')
    assert page.locator('#private-studio-sense').inner_text()=='Isključi Sense'
    page.locator('#private-studio-sense').click()
    page.goto(origin+'/')
    page.wait_for_function('()=>!!globalThis.CLEA7SenseNavigation?.startLive')
    assert not page.evaluate('()=>CLEA7SenseNavigation.isActive()')
    checks.append('Sense on and off preference survives actual home/Studio navigation')
    page.goto(origin+'/sense/?action=cv')
    page.locator('#sense-cv-authoring[open]').wait_for()
    checks.append('Add CV opens the real guided CV editor')
    page.goto(origin+'/sense/?action=compare')
    page.wait_for_function('()=>document.activeElement?.id==="cv-text"')
    checks.append('Compare starts at the actual missing CV input')
    page.goto(origin+'/sense/?action=docx')
    page.wait_for_function('()=>document.activeElement?.id==="sense-create-cv"')
    assert 'DOCX' in page.locator('#status-text').inner_text()
    checks.append('DOCX route selects its real authoring/export path without exporting private content')
    page.goto(origin+'/sense/?action=ocr')
    page.wait_for_function('()=>document.activeElement?.id==="sense-cv-import"')
    assert page.locator('#sense-cv-ocr-enable').is_checked()
    checks.append('OCR route enables the real local document importer and waits for user file selection')
    page.goto(origin+'/studio/workbench/?workspace=studio-start')
    page.wait_for_function('()=>globalThis.CLEA7StudioUiReady')
    source=json.loads((site/'tests/fixtures/public-execution-transport.json').read_text())['source']
    page.evaluate('async source=>{CLEA7Workbench.open(CLEA7BIL.compile(source,{id:"route_qa",name:"Route QA"}).application);await CLEA7Workbench.save();}',source)
    page.goto(origin+'/studio/workbench/?workspace=projects')
    page.get_by_role('heading',name='Moji projekti',exact=True).wait_for()
    assert not page.locator('#studio-start-create').is_visible()
    page.get_by_role('button',name='Otvori projekt: Route QA',exact=True).click()
    assert page.evaluate('()=>CLEA7Workbench.snapshot().name')=='Route QA'
    checks.append('Projects route opens the saved-project list and reopens actual local saved source')
    for width in (1440,390):
        page.set_viewport_size({'width':width,'height':960})
        page.locator('.private-studio-tools>summary').click()
        tools=page.locator('.private-studio-tools>div')
        assert tools.is_visible()
        page.locator('[data-panel=materials]').click()
        page.locator('#materials .material-card').first.wait_for()
        insert=page.get_by_role('button',name='Umetni ·',exact=False).first
        assert insert.is_visible()
        insert.scroll_into_view_if_needed()
        box=insert.bounding_box()
        assert box and box['width']>=44 and box['height']>=32
        if width==1440:
            before_material=page.evaluate('()=>CLEA7Workbench.snapshot().bil.source')
            insert.click()
            assert page.evaluate('()=>CLEA7Workbench.snapshot().bil.source')!=before_material,page.locator('#status').inner_text()
            assert 'umetnut' in page.locator('#status').inner_text()
            page.locator('[data-panel=draw]:visible').click()
            page.locator('#draw-run').click()
            page.locator('#player').get_by_role('button',name='Pokreni radni prostor',exact=True).click()
            page.locator('#player').get_by_text('Radni prostor je pokrenut na ovom uređaju.',exact=True).wait_for()
            page.locator('.private-studio-tools>summary').click()
            page.locator('[data-panel=materials]').click()
            checks.append('Actual BIL material insertion preserves the app and runs its new button through the original Runtime')
        page.screenshot(path=str(out/f'materials-{width}.png'),full_page=True)
        checks.append(f'Visible labelled materials insertion control and tools menu at {width}px')
    assert not errors,errors
    result={'format':'clea7.owner-routes/1','passed':True,'checks':checks,'errors':errors,
            'productionDeploymentTested':bool(os.environ.get('CLEA_DEPLOYED_ROUTES')),
            'actualNeuralInference':False,'physicalDeviceTested':False}
    (out/'verification.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result))
    browser.close()
