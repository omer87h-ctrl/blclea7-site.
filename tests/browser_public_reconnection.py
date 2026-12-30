"""Actual public-origin UI recovery; explicitly simulated service transport.

This tests dispatch and user preference, not neural quality or HP availability.
Actual model acceptance remains a separate finite HP/public check.
"""
import json, mimetypes, os
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

site = Path(__file__).resolve().parents[1]
out = Path(os.environ.get('CLEA40_EVIDENCE', '/tmp/clea40-public-reconnection'))
out.mkdir(parents=True, exist_ok=True)
service = {'ready': False, 'health': 0, 'questions': []}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CLEA7_CHROME', '/usr/bin/chromium'), args=['--no-sandbox'])
    context = browser.new_context(viewport={'width': 1280, 'height': 900})
    def route(request):
        url = urlsplit(request.request.url)
        if url.hostname == 'clea7.brzoilokalno.com':
            file = (site / unquote(url.path).lstrip('/')).resolve()
            if file.is_dir(): file /= 'index.html'
            if not file.is_relative_to(site) or not file.is_file():
                return request.fulfill(status=404, body='Not found')
            return request.fulfill(path=str(file), content_type=mimetypes.guess_type(file)[0] or 'application/octet-stream')
        if url.hostname == 'voting-crafty-protegee.ngrok-free.dev':
            headers = {'Access-Control-Allow-Origin': 'https://clea7.brzoilokalno.com',
                       'Access-Control-Allow-Headers': 'Content-Type,ngrok-skip-browser-warning',
                       'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'}
            if request.request.method == 'OPTIONS':
                return request.fulfill(status=204, headers=headers)
            if url.path == '/health':
                service['health'] += 1
                return request.fulfill(status=200 if service['ready'] else 503, headers=headers,
                    content_type='application/json', body=json.dumps({'service': 'CLEA public beta',
                    'ready': service['ready'], 'streaming': True}))
            if url.path == '/chat/stream':
                service['questions'].append(request.request.post_data_json)
                events = [{'type': 'delta', 'text': 'Transport fixture: 63'}, {'type': 'done', 'source': 'transport-fixture'}]
                return request.fulfill(headers=headers, content_type='application/x-ndjson',
                    body=''.join(json.dumps(e) + '\n' for e in events))
        return request.abort()
    context.route('**/*', route)
    page = context.new_page(); errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('https://clea7.brzoilokalno.com/studio/workbench/?workspace=clea-chat')
    page.wait_for_function("()=>globalThis.CLEA7StudioUiReady&&document.documentElement.dataset.cleaBoot==='ready'")
    page.wait_for_function("()=>document.querySelector('#chat-ready').textContent.includes('lokalna pomoć')")
    assert page.locator('.clea-chat-heading h1').inner_text() == 'CLEA AI'
    assert page.locator('#clea-local-model-opt-in').is_hidden()
    before_reconnect = service['health']
    service['ready'] = True
    page.locator('#chat-question').fill('Koliko je 44 + 19?')
    page.locator('#chat-send').click()
    page.get_by_text('Transport fixture: 63', exact=True).wait_for()
    assert len(service['questions']) == 1
    assert service['health'] == before_reconnect + 1
    assert not page.locator('#clea-cloud-plan').is_checked()
    assert not page.locator('#clea-offline-help').is_checked()
    # Manual offline choice remains under the user's control even if HP works.
    page.locator('#clea-ai-settings > summary').click()
    page.locator('#clea-offline-options > summary').click()
    page.locator('#clea-offline-help').check()
    page.evaluate("""()=>{const original=CLEA7ChatTools;window.cannedCalls=0;
      window.CLEA7ChatTools={...original,run:async()=>{window.cannedCalls++;throw Error('Prepared default result forbidden');}};}""")
    identity = page.evaluate('CLEA7Workbench.project.id')
    page.locator('#chat-question').fill('Napravi mi moderan kalkulator')
    page.locator('#chat-send').click()
    page.wait_for_function("()=>!document.querySelector('#chat-stop').disabled || !document.querySelector('#chat-send').disabled")
    page.wait_for_function("()=>!document.querySelector('#chat-send').disabled")
    assert page.locator('#clea-offline-help').is_checked()
    assert len(service['questions']) == 1
    assert page.evaluate('window.cannedCalls') == 0
    assert page.evaluate('CLEA7Workbench.project.id') == identity
    # Use a fresh public chat and the bundled student weights. A numeric
    # drawing must never become a search form or a cloud authoring request.
    service['ready'] = False
    mobile = context.new_page()
    mobile.set_viewport_size({'width': 390, 'height': 844})
    mobile.on('pageerror', lambda e: errors.append(str(e)))
    mobile.goto('https://clea7.brzoilokalno.com/razgovor/', wait_until='domcontentloaded')
    mobile.locator('#clea-connect-model').wait_for(state='attached')
    for query in ['2D profil 12 18 ? 30 36 42', 'Nacrtaj 3D profil 22, 30, ?, 46, 54, 62']:
        mobile.fill('#chat-question', query)
        mobile.click('#chat-send')
        answer = mobile.locator('#chat-log .assistant').last
        export = answer.get_by_role('button', name='Preuzmi BIL nacrt', exact=True)
        with mobile.expect_download() as event:
            export.click()
        code = event.value.path().read_bytes()
        assert b'screen ' in code and b'on ' in code
        assert answer.get_attribute('data-mode') == 'draw'
        assert answer.locator('input[type=search]').count() == 0
        mobile.click('#chat-clear')
        mobile.locator('.chat-message').first.wait_for(state='detached')
    assert len(service['questions']) == 1
    mobile.close()
    assert errors == [], errors
    report = {'format': 'clea40.public-ui-reconnection/1', 'passed': True,
              'serviceTransportFixture': True, 'actualNeuralInference': False,
              'checks': ['initial unavailable service recovers on the next ordinary question',
                         'no owner pairing or reload', 'manual offline choice is retained',
                         'mobile profile inputs create downloadable 2D and 3D BIL before research',
                         'default creation never invokes a prepared example or mutates the project'],
              'errors': errors}
    (out / 'report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report)); browser.close()
