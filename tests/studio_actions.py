"""Use the real public project chooser and tools menu in browser acceptance."""
def ready(page):
    page.wait_for_function("()=>document.documentElement.dataset.cleaBoot==='ready'&&globalThis.CLEA7StudioUiReady")
def create_blank(page,name='Acceptance project'):
    ready(page)
    if not page.locator('#studio-start').is_visible():page.locator('#studio-home').click()
    page.get_by_label('Naziv tvoje nove aplikacije',exact=True).fill(name)
    page.get_by_role('button',name='Otvori praznu stranicu',exact=True).click()
    page.wait_for_function("()=>document.getElementById('draw')?.hidden===false")
def panel(page,name):
    ready(page);control=page.locator('[data-panel="'+name+'"]')
    if not control.is_visible():
        menu=page.locator('.private-studio-tools')
        if menu.count() and menu.get_attribute('open') is None:menu.locator('summary').click()
    control.click()
