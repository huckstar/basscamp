"""Test fingering, layout, guide audio and practice on a fresh signed-out device.

Run after npm run build:site, or set BASSCAMP_URL to test a published build.
The audio harness uses an isolated synthetic microphone. No hardware required.
"""
import shutil

from playwright.sync_api import expect, sync_playwright
from collection_browser import setup, link
from sync_browser import GUEST, click, errors, shot


def progress(p):
    return p.evaluate("key => localStorage.getItem(key)", GUEST)


def check_guide_layout(p):
    assert p.locator('.finger-guide').evaluate("""el=>{
        if (el.scrollWidth>el.clientWidth+1 || el.getBoundingClientRect().bottom>innerHeight+1) return false
        const rect=n=>n.getBoundingClientRect()
        const keys=el.querySelectorAll('.shape-cells button')
        for (const key of keys){
            const label=rect(key.querySelector('span')), tip=rect(key.querySelector('b'))
            if (label.bottom>=tip.top || tip.right>rect(key).right || tip.left<rect(key).left) return false
        }
        const active=el.querySelector('.finger-steps [aria-current]')
        const {left,right}=rect(active.parentElement)
        return rect(active).left>=left-1 && rect(active).right<=right+1
    }"""), p.viewport_size


def guide(browser):
    p=setup(browser)
    link(p, '?guide=fingers')
    modal=p.locator('dialog.finger-guide')
    expect(modal).to_be_visible()
    start=progress(p)
    hands=p.locator('.finger-hands strong')
    expect(hands).to_have_text(['Open E', 'Pluck · Index'])
    click(p, 'Next step')
    expect(hands).to_have_text(['Open E', 'Pluck · Middle'])
    p.locator('.finger-steps button').nth(6).click()
    expect(hands).to_have_text(['1 · Index', 'Pluck · Index'])
    expect(modal.locator('.finger-now')).to_contain_text('E string, fret 3 · G')
    shot(p,'guide-on-note')
    p.keyboard.press('ArrowRight')
    expect(p.locator('.finger-steps button').nth(7)).to_be_focused()
    p.keyboard.press('ArrowLeft')
    expect(p.locator('.finger-steps button').nth(6)).to_be_focused()
    click(p, 'Hand setup')
    for width,height in [(1360,860),(320,640),(360,780),(390,844),(565,785),(768,360),(820,930)]:
        p.set_viewport_size({'width':width,'height':height})
        check_guide_layout(p)
    p.set_viewport_size({'width':390,'height':844})
    expect(p.locator('.shape-cells b')).to_have_text(['1','2','3','4'])
    p.locator('.shape-cells button').nth(2).click()
    expect(hands).to_have_text(['3 · Ring','Pluck · Index'])
    shot(p,'finger-placement')
    click(p, 'Frets 1–3')
    expect(p.locator('.shape-cells b')).to_have_text(['1','2','4'])
    p.locator('.shape-cells button').last.click()
    expect(hands).to_have_text(['4 · Pinky','Pluck · Index'])
    left=p.get_by_label('Left-handed',exact=True)
    left.check()
    check_guide_layout(p)
    assert hands.first.bounding_box()['x']>hands.last.bounding_box()['x']
    click(p, 'Close')
    click(p, 'Finger guide')
    expect(left).to_be_checked()
    left.uncheck()
    click(p, 'Rhythm')
    for key,marks in [('Quarters','imim'),('Eighths','imimimim'),('16ths','im'*8),('Rests','im–im–im')]:
        click(p,key)
        expect(p.locator('.rhythm-cells b')).to_have_text(list(marks))
        check_guide_layout(p)
    p.locator('.rhythm-cells button').nth(2).click()
    expect(hands).to_have_text(['Mute','Rest'])
    click(p,'Next step')
    expect(hands).to_have_text(['Open E','Pluck · Index'])
    shot(p,'rhythm-rests')
    demo=p.locator('.finger-controls .solid-button')
    demo.click()
    p.wait_for_function('window.meter && meter()>.005')
    expect(modal.locator('[aria-current]')).to_have_attribute('aria-label','Count 2, rest')
    expect(hands).to_have_text(['Mute','Rest'])
    expect(modal.locator('[aria-current]')).to_have_attribute('aria-label','Count 2 &, Open E, Pluck, Index')
    expect(demo).to_contain_text('Play slowly',timeout=6000)
    p.wait_for_function('meter()<.0001')
    click(p,'This riff')
    demo.click()
    p.wait_for_function('meter()>.01')
    expect(hands).to_have_text(['Open E','Pluck · Middle'])
    click(p,'Hand setup')
    p.wait_for_function('meter()<.0001')
    demo.click()
    p.wait_for_function('meter()>.01')
    p.keyboard.press('Escape')
    expect(modal).to_have_count(0)
    p.wait_for_function('meter()<.0001')
    assert 'guide=' not in p.url
    assert not p.evaluate('!!musicTest.micRequest')
    assert progress(p)==start
    p.context.close()
    print('PASS direct link, hands, mirroring, rhythm, audio and guest progress')

def player(browser):
    p=setup(browser,390,844)
    link(p, '')
    row=p.locator('.finger-strip .finger-readout strong')
    expect(row).to_have_text(['Open E','Index'])
    click(p,'Next note')
    expect(row).to_have_text(['Open E','Middle'])
    p.locator('.tab-note').nth(6).click()
    expect(row).to_have_text(['Index','Index'])
    click(p,'Show fretboard')
    expect(row).to_have_text(['Index','Index'])
    click(p,'Finger guide')
    expect(p.locator('.finger-now')).to_contain_text('E string, fret 3')
    click(p,'Close')
    click(p,'Practice')
    expect(row).to_have_text(['Open E','Index'])
    p.locator('.fret-cell.target').click()
    expect(row).to_have_text(['Open E','Middle'])
    click(p,'Mic off')
    click(p,'Enable microphone')
    p.locator('.input-meter').wait_for()
    click(p,'Done')
    click(p,'Finger guide')
    expect(p.locator('.finger-hands strong')).to_have_text(['Open E','Pluck · Middle'])
    p.locator('.finger-controls .solid-button').click()
    p.evaluate('musicTest.pluck(28,musicTest.context.currentTime+.08)')
    p.wait_for_timeout(600)
    click(p,'Close')
    expect(p.locator('.practice-top .counter')).to_have_text('2 / 11')
    p.wait_for_timeout(350)
    p.evaluate('musicTest.pluck(28,musicTest.context.currentTime+.08)')
    expect(p.locator('.practice-top .counter')).to_have_text('3 / 11')
    expect(row).to_have_text(['Open E','Index'])
    p.locator('.mic-button').click()
    click(p,'Turn off')
    click(p,'Challenge')
    expect(row).to_have_count(0)
    click(p,'Listen')
    click(p,'How to play')
    click(p.locator('dialog.howto'),'Finger guide')
    expect(p.locator('dialog.finger-guide')).to_be_visible()
    click(p,'Close')
    click(p,'Start lesson')
    expect(p.locator('.beat-grid .attack i')).to_have_text(['i','m','i','m'])
    shot(p,'lesson-marks')
    click(p,'Try tapping')
    expect(p.locator('.beat-grid .attack i')).to_have_text(['','','',''])
    click(p,'Close')
    p.context.close()
    print('PASS tab and fretboard, lesson marks, Practice, mic isolation, Challenge')


def loop(browser):
    p=setup(browser)
    link(p,'')
    click(p,'Loop')
    click(p,'Play riff')
    # Eleven plucks. A second pass starts on the middle finger.
    p.wait_for_function("""()=>{
        const active=document.querySelector('.tab-note.active')
        const first=document.querySelector('.tab-note')
        return document.querySelector('.notice') && first===active &&
            document.querySelector('#finger-current strong:last-of-type') &&
            document.querySelectorAll('#finger-current strong')[1].innerText==='Middle'
    }""",timeout=9000)
    click(p,'Pause')
    click(p,'Finger guide')
    expect(p.locator('.finger-steps button b').first).to_have_text('m')
    click(p,'Close')
    click(p,'Play riff')
    p.locator('.speed').click()
    click(p,'0.75×')
    p.wait_for_function("document.querySelectorAll('.tab-note')[2].classList.contains('active')")
    click(p,'Pause')
    click(p,'Finger guide')
    expect(p.locator('.finger-steps button b').first).to_have_text('m')
    click(p,'Close')
    p.context.close()
    print('PASS continuing alternation through a loop, pause and tempo change')


def techniques(browser):
    p=setup(browser,320,660)
    link(p,'')
    for song,i,label in [('Come Together',3,'Slide'),('Play That Funky Music',5,'Hammer-on'),
                         ('Come On, Come Over',11,'Pull-off'),('Dark Necessities',0,'Slap'),
                         ('Dark Necessities',1,'Pop'),('Money',2,'Pluck'),('Dean Town',15,'Pluck')]:
        click(p,'Song library')
        p.locator('.library-song',has_text=song).first.click()
        p.locator('.tab-note').nth(i).click()
        expect(p.locator('.finger-strip')).to_contain_text(label)
        assert p.locator('.finger-strip').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        click(p,'Finger guide')
        expect(p.locator('.finger-steps [aria-current]')).to_be_in_viewport(ratio=.95)
        check_guide_layout(p)
        expect(p.locator('.finger-coach strong')).to_contain_text(label)
        if label in ('Slide','Hammer-on','Pull-off'):
            expect(p.locator('.finger-hands strong').last).to_have_text('No pluck')
        if song=='Money':
            expect(p.locator('.finger-now')).to_contain_text('swung')
        click(p,'Close')
        click(p,'Riff guide')
        p.locator('.mini-notes button').nth(i).click()
        expect(p.locator('.find-note .finger-readout strong')).to_have_text(
            p.locator('#finger-current strong').all_text_contents())
        click(p,'Close')
    p.context.close()
    print('PASS slide, hammer, pull, slap, pop, swing and fast sixteenths')


if __name__=='__main__':
    with sync_playwright() as play:
        browser=play.chromium.launch(executable_path=shutil.which('chromium'),
                                     args=['--autoplay-policy=no-user-gesture-required'])
        try:
            guide(browser)
            player(browser)
            loop(browser)
            techniques(browser)
            assert not errors, errors
        finally:
            browser.close()
