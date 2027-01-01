"""Run the public Draw UI against local site files only. No HP or model calls."""
import os
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://clea7.brzoilokalno.com'


def local_files(route):
    url = urlparse(route.request.url)
    path = ROOT / url.path.lstrip('/')
    if path.is_dir():
        path /= 'index.html'
    if (route.request.method == 'GET' and url.netloc == urlparse(ORIGIN).netloc
            and path.resolve().is_relative_to(ROOT) and path.is_file()):
        return route.fulfill(path=path)
    route.abort()


def exercise(browser, width, reduced):
    page = browser.new_page(viewport={'width': width, 'height': 844},
                            is_mobile=width < 600, has_touch=width < 600,
                            reduced_motion='reduce' if reduced else 'no-preference',
                            service_workers='block')
    page.route('**/*', local_files)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(6500)
    page.goto(ORIGIN + '/razgovor/')
    page.fill('#chat-question', 'Nacrtaj jabuku')
    page.click('#chat-send')
    editors = page.locator('[data-draw-editor]')
    proposals = page.locator('[data-ai-app-proposal]')
    editor = editors.first
    editor.locator('summary').click()
    original = proposals.first.locator('textarea').input_value()
    assert 'motion ' not in original
    assert editor.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    x = editor.get_by_label('X', exact=True)
    x.fill('780')
    editor.get_by_text('Provjeri i dodaj novi nacrt').click()
    expect(editor.get_by_role('status')).to_contain_text('unutar okvira')
    expect(editors).to_have_count(1)
    x.fill('245')
    editor.get_by_label('Ispuna').fill('#3054aa')
    editor.get_by_label('Ulazna animacija').select_option('slide')
    editor.get_by_label('Trajanje (ms)').fill('2000')
    editor.get_by_role('combobox', name='Sloj').select_option('4')
    editor.get_by_label('Visina').fill('70')
    editor.get_by_text('Prikaži izmjene').click()
    shapes = editor.locator('.bil-draw-object')
    expect(shapes).to_have_count(5)
    expect(shapes.first.locator('path')).to_have_attribute('fill', '#3054aa')
    expect(shapes.last).to_have_attribute('height', '70')
    assert shapes.first.evaluate('s => s.style.transform.startsWith("translate(245px")')
    playback = shapes.first.evaluate('s => s.getAnimations().map(a => a.effect.getTiming().duration)')
    assert playback == ([] if reduced else [2000]), playback
    editor.get_by_text('Provjeri i dodaj novi nacrt').click()
    expect(editors).to_have_count(2)
    assert proposals.first.locator('textarea').input_value() == original
    with page.expect_download() as download:
        proposals.last.get_by_text('Preuzmi BIL nacrt').click()
    source = download.value.path().read_text()
    assert source == proposals.last.locator('textarea').input_value()
    assert 'motion slide 2000' in source and 'fill "#3054aa"' in source
    proposals.last.get_by_text('Sačuvaj aplikaciju na uređaju').click()
    page.wait_for_function("() => localStorage.getItem('clea-ai-mobile-draft-v1')")
    page.reload()
    # The restore control lives inside the collapsed advanced menu.
    page.get_by_text('Otvori sačuvanu aplikaciju', exact=True).evaluate('el => el.click()')
    expect(editors).to_have_count(1)
    assert proposals.first.locator('textarea').input_value() == source
    editors.first.locator('summary').click()
    expect(editors.first.get_by_label('Ulazna animacija')).to_have_value('slide')
    # Unrelated BIL cannot enter the live Draw renderer even if valid.
    assert not page.evaluate("""src => {
      const host = document.createElement('div');
      CLEATrial.editor(host, '# preserve me\\n' + src, () => {}, true);
      return !!host.querySelector('[data-draw-editor]');
    }""", source)
    assert not errors, errors
    print('PASS', width, 'reduced motion', reduced, 'Runtime MS', playback, 'BIL bytes', len(source.encode()))
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=os.environ.get('CLEA7_CHROME', '/usr/bin/chromium'))
        exercise(chromium, 390, False)
        exercise(chromium, 1280, True)
        chromium.close()
