"""Real mobile DOM/Studio/Runtime/ZIP; explicitly controlled model transport."""
import hashlib
import json
import mimetypes
import os
from pathlib import Path
import zipfile
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

site = Path(__file__).resolve().parents[1]
out = Path(os.environ.get('CLEA_EXECUTION_EVIDENCE', '/tmp/clea-public-execution-browser'))
out.mkdir(parents=True, exist_ok=True)
fixture = json.loads((site / 'tests/fixtures/public-execution-transport.json').read_text())
edit_fixture = json.loads((site / 'tests/fixtures/public-execution-edit-transport.json').read_text())
requests = []
errors = []
checks = []
origin = 'https://clea7.brzoilokalno.com'
gateway = 'voting-crafty-protegee.ngrok-free.dev'

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CLEA7_CHROME', '/usr/bin/chromium'), args=['--no-sandbox'])
    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, accept_downloads=True)

    def route(r):
        url = urlsplit(r.request.url)
        if url.hostname == 'clea7.brzoilokalno.com':
            file = (site / unquote(url.path).lstrip('/')).resolve()
            if file.is_dir():
                file /= 'index.html'
            if not file.is_relative_to(site) or not file.is_file():
                return r.fulfill(status=404, body='Not found')
            return r.fulfill(path=str(file), content_type=mimetypes.guess_type(file)[0] or 'application/octet-stream')
        if url.hostname == gateway:
            headers = {'Access-Control-Allow-Origin': origin,
                       'Access-Control-Allow-Headers': 'Content-Type,ngrok-skip-browser-warning',
                       'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'}
            if r.request.method == 'OPTIONS':
                return r.fulfill(status=204, headers=headers)
            if url.path == '/health':
                return r.fulfill(json={'service': 'CLEA public beta', 'ready': True, 'streaming': True,
                    'studioTools': 'clea7.studio-tools/1', 'executionEngine': fixture['format'], 'executionEditing': fixture['format']}, headers=headers)
            if url.path == '/author/stream':
                request = r.request.post_data_json
                requests.append(request)
                assert request['authoring']['representation'] == 'engine'
                assert set(request) == {'question', 'authoring'}
                selected = edit_fixture if request['authoring']['mode']=='change' else fixture
                if request['authoring']['mode']=='change':
                    assert request['authoring']['sourceApproved'] is True
                    assert request['authoring']['source']==fixture['source']
                raw = json.dumps(selected, ensure_ascii=False)
                frames = [{'type': 'status', 'message': 'Explicit transport fixture; executing actual project.'}]
                frames += [{'type': 'delta', 'text': raw[i:i+1800]} for i in range(0, len(raw), 1800)]
                frames += [{'type': 'done', 'source': 'explicit-transport-fixture'}]
                return r.fulfill(headers=headers, content_type='application/x-ndjson',
                                 body=''.join(json.dumps(e) + '\n' for e in frames))
        return r.abort()

    context.route('**/*', route)
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(origin + '/studio/workbench/?workspace=clea-chat&audience=public')
    page.wait_for_function('()=>globalThis.CLEA7StudioUiReady&&!!globalThis.CLEA7Workbench')
    original = page.evaluate('()=>CLEA7.stable(CLEA7Workbench.snapshot())')
    page.locator('#chat-question').fill('Create a completely new interactive counter experiment')
    page.locator('#chat-send').click()
    page.locator('[data-ai-app-proposal=true]').wait_for(timeout=30000)
    preview = page.locator('[data-ai-app-preview=true]')
    page.get_by_role('button',name='Prikaži interaktivnu aplikaciju').click()
    preview.wait_for()
    preview.get_by_role('button', name='Advance', exact=True).click()
    preview.get_by_text('11', exact=True).wait_for()
    assert page.evaluate('()=>CLEA7.stable(CLEA7Workbench.snapshot())') == original
    checks.append('Actual engine-result transport, source hash, independent compiler, Runtime and interactive mobile preview')
    preview.get_by_role('button',name='Zatvori pregled').click()
    with page.expect_download() as export:
        page.locator('[data-ai-html-download=true]').click()
    exported=export.value.path().read_bytes()
    standalone=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)  # Isolate saved state from the Studio popup.
    standalone.route(origin+'/export.html',lambda route:route.fulfill(body=exported,content_type='text/html'))
    standalone.goto(origin+'/export.html')
    standalone.get_by_role('button',name='Advance',exact=True).click(timeout=5000)
    standalone.get_by_text('11',exact=True).wait_for(timeout=5000)
    standalone.close()
    checks.append('Downloaded HTML executes the generated event without Studio')
    with page.expect_download() as event:
        page.locator('[data-ai-project-download=true]').click()
    package = out / 'downloaded-studio-project.zip'
    event.value.save_as(str(package))
    assert hashlib.sha256(package.read_bytes()).hexdigest() == fixture['projectZip']['sha256']
    with zipfile.ZipFile(package) as archive:
        assert archive.read('app.bil').decode() == fixture['source']
        assert {'app.bil', 'project.json', 'tests.json', 'application.json', 'PROVENANCE.json'} <= set(archive.namelist())
    checks.append('Actual ZIP download matches executed source and contains editable project plus tests')
    with page.expect_popup() as opened:
        page.locator('[data-ai-app-window=true]').click()
    app_window=opened.value
    app_window.get_by_role('button',name='Advance',exact=True).click()
    app_window.get_by_text('11',exact=True).wait_for()
    assert app_window.evaluate('()=>window.opener===null')
    assert page.evaluate('()=>CLEA7.stable(CLEA7Workbench.snapshot())')==original
    app_window.close()
    checks.append('Actual separate standalone window runs controls and leaves editable Studio source unchanged')
    page.evaluate("()=>{window.qaRunHandler=document.getElementById('draw-run').onclick;document.getElementById('draw-run').onclick=async()=>{};}")
    page.locator('[data-ai-app-reviewed=true]').check()
    page.locator('[data-ai-app-apply=true]').click()
    page.wait_for_function('()=>document.querySelector("[data-ai-app-status]").textContent.includes("Nije potvrđeno pokretanje")')
    assert 'stvarno pokrenuta' not in page.locator('[data-ai-app-status]').inner_text()
    page.evaluate("async()=>{await CLEA7Workbench.undo();document.getElementById('draw-run').onclick=window.qaRunHandler;}")
    assert page.evaluate('()=>CLEA7.stable(CLEA7Workbench.snapshot())')==original
    page.locator('[data-panel=clea-chat]:visible').click()
    checks.append('Controlled failed launch is reported, never a success; actual undo restores previous project')
    assert page.locator('[data-ai-app-reviewed=true]').is_checked()
    page.locator('[data-ai-app-reviewed=true]').check()
    page.locator('[data-ai-app-apply=true]').click()
    page.wait_for_function('()=>document.querySelector("[data-ai-app-status]").textContent.includes("stvarno pokrenuta")')
    assert page.evaluate('()=>CLEA7Workbench.snapshot().bil.source') == fixture['source']
    checks.append('Explicit review applies the generated project through original Studio history and runs it')
    assert page.evaluate("()=>document.activeElement?.id==='player'")
    page.locator('[data-panel=clea-chat]:visible').click()
    page.locator('details.chat-compact-options>summary').click()
    page.locator('#clea-ai-task-mode').select_option('change')
    page.locator('#clea-ai-source-approved').check()
    page.locator('#chat-question').fill('Increase the existing advance action by thirteen; keep the rest.')
    page.locator('#chat-send').click()
    page.wait_for_function('()=>document.querySelectorAll("[data-ai-app-proposal=true]").length===2')
    proposal=page.locator('[data-ai-app-proposal=true]').last
    proposal.locator('[data-ai-app-reviewed=true]').check()
    proposal.locator('[data-ai-app-apply=true]').click()
    page.wait_for_function('()=>CLEA7Workbench.snapshot().bil.source.includes("amount + 13")&&!!CLEA7Workbench.engine')
    assert page.evaluate('()=>CLEA7Workbench.snapshot().bil.source')==edit_fixture['source']
    prior_amount=page.evaluate('()=>CLEA7Workbench.engine.state.bilValues.amount')
    page.locator('#player').get_by_role('button',name='Advance',exact=True).click()
    page.wait_for_function('prior=>CLEA7Workbench.engine.state.bilValues.amount===prior+13',arg=prior_amount)
    checks.append('Same public engine edits approved source, binds its SHA, retains the app and actually runs changed behavior')
    page.screenshot(path=str(out / 'mobile.png'), full_page=True)
    assert not errors, errors
    report = {'format': 'clea7.public-execution-browser/1', 'passed': True, 'checks': checks,
              'actualNeuralInference': False, 'modelTransportFixture': True,
              'physicalDeviceTested': False, 'productionDeploymentTested': False,
              'errors': errors, 'requests': len(requests)}
    (out / 'verification.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report))
    browser.close()
