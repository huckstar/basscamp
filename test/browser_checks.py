"""Exercise the real UI. Start the built app with npm start before running."""
from pathlib import Path
import json
import os
import shutil
import sys

from playwright.sync_api import sync_playwright, expect

URL = os.environ.get('BASSCAMP_URL', 'http://127.0.0.1:3000/')
TESTS = Path(__file__).parent
errors = []


def visit(browser, path='', width=1366, height=768, instrument=False, touch=False):
    page = browser.new_page(viewport={'width': width, 'height': height}, is_mobile=touch, has_touch=touch)
    page.set_default_timeout(5500)
    page.on('pageerror', lambda e: errors.append(str(e)))
    if instrument:
        page.add_init_script(path=TESTS/'audio_harness.js')
    page.goto(URL if URL.startswith('file:') else URL.rstrip('/')+'/'+path)
    page.locator('.tab').wait_for()
    page.evaluate('document.fonts.ready')
    return page


def click(page, label):
    page.get_by_role('button', name=label, exact=True).first.click()


def saved(page):
    return json.loads(page.evaluate('localStorage.getItem("basscamp-progress-v1")'))


def mic_lesson(browser):
    page = visit(browser, instrument=True)
    assert not page.evaluate('!!musicTest.micRequest')
    click(page, 'Play riff')
    page.wait_for_function('musicTest.events.length>5')
    assert page.evaluate('musicTest.events.filter(e=>e.len>2).length') == 11
    page.locator('.notice').wait_for(timeout=7000)
    assert saved(page)['lessons']['dust']['Listen']
    click(page, 'Practice')
    click(page, 'Mic off')
    click(page, 'Enable microphone')
    page.locator('.input-meter').wait_for()
    assert page.evaluate('musicTest.micRequest.video') is False
    click(page, 'Done')
    page.wait_for_timeout(330)
    def pluck(m):
        page.evaluate('m=>musicTest.pluck(m,musicTest.context.currentTime+.045)',m)
        page.wait_for_timeout(380)
    pluck(36)
    assert 'Try E1' in page.locator('.practice-text').inner_text()
    for m in [28,28,28,28,28,28,31,28,33,33,31]:
        pluck(m)
    expect(page.locator('.practice-win')).to_contain_text('11 / 11 notes')
    assert sum(saved(page)['days'].values()) == 15
    click(page, 'Challenge')
    for mode in ['mic', 'tap']:
        if mode == 'tap':
            page.locator('.mic-button').click()
            click(page, 'Turn off')
            assert page.evaluate('musicTest.destination.stream.getAudioTracks()[0].readyState') == 'ended'
        bpm=110*float(page.locator('.speed').inner_text().rstrip('×'))
        page.evaluate('musicTest.events=[]')
        click(page, 'Start challenge')
        page.wait_for_function('musicTest.events.length>5')
        page.evaluate('args=>musicTest.playQueen(...args)',[bpm,mode])
        page.locator('dialog.result').wait_for(timeout=18000)
        progress = saved(page)
        score = progress['lessons']['dust'][mode]['score']
        print(mode, score, 'out of 100')
        assert score >= 90
        assert sum(progress['days'].values()) == 30
        if mode == 'tap':
            page.locator('dialog.result button.solid-button',has_text='Play along').click()
            page.locator('.jam-controls').wait_for()
            click(page,'Song library')
            page.locator('.library-song').nth(1).click()
        else:
            page.locator('.take-review summary').click()
            assert page.locator('.review-notes button').count()==22
            page.locator('.review-notes button').nth(17).click()
            expect(page.locator('.inspect-note')).to_contain_text('G1')
            expect(page.locator('.inspect-note')).to_contain_text('Round 2')
            click(page, 'Hear target note')
            page.locator('.take-review summary').click()
            if page.get_by_role('button',name='Try 94 BPM').count():
                click(page, 'Try 94 BPM')
                expect(page.locator('.speed')).to_have_text('0.85×')
                click(page, 'Stop')
            else:
                click(page, 'Close')
    expect(page.locator('h1')).to_contain_text('Seven Nation')
    page.reload()
    expect(page.locator('h1')).to_contain_text('Seven Nation')
    expect(page.locator('.path-count')).to_have_text('0 / 7 days')
    expect(page.locator('.daily-heading')).to_have_text('Goal reached!')
    page.close()


def course(browser):
    page = visit(browser)
    click(page, 'Song library')
    page.get_by_label('Difficulty', exact=True).select_option('Advanced')
    assert page.locator('.library-row').count() == 4
    page.get_by_placeholder('Search songs').fill('cant')
    assert page.locator('.library-row').count() == 1
    page.locator('.save').click()
    click(page, 'Saved')
    page.get_by_placeholder('Search songs').fill('')
    page.locator('select').select_option('All levels')
    assert page.locator('.library-row').count() == 1
    page.locator('.library-song').click()
    expect(page.locator('h1')).to_contain_text('Can’t Stop')
    page.locator('.daily').click()
    click(page, '60 XP')
    click(page,'Save goal')
    page.reload()
    expect(page.locator('.daily-count')).to_contain_text('60 XP')
    assert saved(page)['saved'] == ['stop']
    for i in range(12):
        click(page,'Song library')
        page.locator('.library-song').nth(i).click()
        expect(page.locator('.number-tag')).to_contain_text(f'{i+1:02d}')
        n=page.locator('.tab-note').count()
        assert n>=6
        click(page,'Riff guide')
        assert page.locator('.mini-notes button').count() == n
        assert page.locator('.external').get_attribute('href').startswith('https://www.youtube.com/watch?v=')
        click(page,'Close')
        click(page,'Show fretboard')
        click(page,'Next note')
        assert page.locator('.fret-cell.target').count()==1
        click(page,'Show tab')
        first=0
        for part in [1,2,0]:
            page.locator('.part-select').click()
            page.locator('.parts-popup button').nth(part).click()
            if part:
                first+=page.locator('.tab-note').count()
        assert n==first
        click(page,'Practice')
        for j in range(n):
            page.locator('.fret-cell.target').click()
        expect(page.locator('.practice-win')).to_contain_text(f'{n} / {n}')
        click(page,'Listen')
        print('notes and stages OK', i+1, page.locator('h1').inner_text().replace('\n',' '),n)
    assert sum(saved(page)['days'].values()) == 120
    page.close()


def controls(browser):
    page = visit(browser, instrument=True)
    click(page,'Loop')
    click(page,'Metronome')
    click(page,'Play riff')
    page.wait_for_timeout(480)
    page.locator('.speed').click()
    click(page,'0.75×')
    expect(page.locator('.play-button')).to_have_attribute('aria-label','Pause')
    click(page,'Pause')
    page.wait_for_timeout(120)
    paused = page.locator('.needle').get_attribute('style')
    page.wait_for_timeout(300)
    assert page.locator('.needle').get_attribute('style') == paused
    click(page,'Play riff')
    page.locator('.notice').wait_for(timeout=7600)
    assert saved(page)['lessons']['dust']['Listen']
    click(page,'Pause')
    click(page,'Loop')
    click(page,'Sound and tab settings')
    click(page,'Show note names instead of frets')
    click(page,'Done')
    expect(page.locator('.tab-note').first).to_have_text('E')
    click(page,'Ear check')
    for key in ['A','B']:
        click(page,'Play take '+key)
        page.wait_for_selector('.take.hearing',state='hidden',timeout=9000)
    click(page,'Choose A')
    if not page.locator('.ear-hint.correct').count():
        click(page,'Choose B')
    expect(page.locator('.ear-hint')).to_contain_text('Good ear!')
    assert sum(saved(page)['days'].values()) == 10
    click(page,'Practice this riff')
    assert page.locator('.practice-top').count() == 1
    click(page,'Challenge')
    page.locator('.speed').click()
    click(page,'1.25×')
    click(page,'Start challenge')
    page.locator('dialog.result').wait_for(timeout=12000)
    assert saved(page)['lessons']['dust']['tap']['score'] == 0
    assert not saved(page)['lessons']['dust'].get('Challenge')
    page.locator('.take-review summary').click()
    assert page.locator('.review-notes .miss').count()==22
    page.locator('.review-notes button').nth(6).click()
    expect(page.locator('.inspect-note')).to_contain_text('G1')
    click(page, 'Practice this part')
    expect(page.locator('.part-select')).to_have_text('The turnaround')
    assert page.locator('.practice-top').count() == 1
    print('tempo, pause, resume, ear check and missed-note recovery OK')
    page.close()


def alignment(browser):
    page = visit(browser, width=390, height=844, instrument=True)
    click(page, 'Mic off')
    click(page, 'Enable microphone')
    click(page, 'Check input delay')
    click(page, 'Start check')
    page.wait_for_function('musicTest.events.length===10')
    page.evaluate("""()=>{for(const event of musicTest.events.slice(4)){
        musicTest.pluck(28,event.time+.095,.28)
    }}""")
    page.locator('.align .sync-display').get_by_text('Suggested input delay').wait_for(timeout=11000)
    assert saved(page)['latency']==0
    proposed = int(page.locator('.sync-display b').inner_text().split()[0])
    assert 70 <= proposed <= 150,proposed
    click(page,'Use '+str(proposed)+' ms')
    expect(page.locator('.mic-dialog')).to_contain_text(str(proposed)+' ms')
    assert saved(page)['latency']==proposed
    print('guided timing check applied',proposed,'ms for 95 ms source offset + test device latency')
    click(page, 'Check input delay')
    click(page, 'Start check')
    click(page, 'Cancel')
    click(page, 'Turn off')
    expect(page.locator('.mic-button')).to_contain_text('Mic off')
    page.close()


def offline(browser):
    page = visit(browser, 'Basscamp.html', 390, 844, True)
    page.context.set_offline(True)
    assert page.evaluate('performance.getEntriesByType("resource").filter(r=>r.name.startsWith("http")).length') == 0
    click(page,'Play riff')
    page.wait_for_function('musicTest.events.length>5')
    assert page.evaluate('musicTest.events.filter(e=>e.len>2).length') == 11
    click(page,'Pause')
    click(page,'Tuner')
    click(page,'Enable microphone')
    page.locator('.input-meter').wait_for()
    for m in (28,33,38,43):
        page.evaluate('m=>musicTest.pluck(m,musicTest.context.currentTime+.04,.9)',m)
        page.wait_for_timeout(300)
        expect(page.locator('.tuner-display')).to_contain_text('In tune',timeout=600)
        page.wait_for_timeout(740)
    click(page,'Turn off')
    page.evaluate("() => { navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('Access denied','NotAllowedError')) }")
    click(page,'Enable microphone')
    expect(page.locator('.error')).to_contain_text('access is blocked')
    click(page,'Close')
    click(page,'Practice')
    page.locator('.fret-cell.target').click()
    expect(page.locator('.counter')).to_have_text('2 / 11')
    print('independent HTML, offline sound, all four strings and mic fallback OK')
    page.close()


def privacy(browser):
    page = visit(browser, 'Basscamp.html', instrument=True)
    requests = []
    page.on('request', lambda req: requests.append(req.url))
    page.evaluate("""() => {
        window.originalMic = navigator.mediaDevices.getUserMedia
        navigator.mediaDevices.getUserMedia = async opts => {
            const stream = await window.originalMic(opts)
            await new Promise(res => window.allowTest = res)
            return stream
        }
    }""")
    click(page, 'Mic off')
    click(page, 'Enable microphone')
    page.wait_for_function('Boolean(window.allowTest)')
    click(page, 'Close')
    page.evaluate('window.allowTest()')
    ended = "musicTest.destination.stream.getTracks()[0].readyState === 'ended'"
    page.wait_for_function(ended)
    page.evaluate('() => { navigator.mediaDevices.getUserMedia = window.originalMic }')
    click(page, 'Mic off')
    click(page, 'Enable microphone')
    click(page, 'Done')
    page.evaluate("() => window.dispatchEvent(new PageTransitionEvent('pagehide'))")
    page.wait_for_function(ended)
    expect(page.locator('.mic-button')).to_have_text('Mic off')
    click(page, 'Mic off')
    click(page, 'Enable microphone')
    click(page, 'Done')
    click(page, 'Challenge')
    click(page, 'Start challenge')
    page.locator('.mic-pad').wait_for()
    page.evaluate("() => musicTest.destination.stream.getTracks()[0].dispatchEvent(new Event('ended'))")
    expect(page.locator('.error')).to_contain_text('disconnected')
    assert not saved(page)['lessons'].get('dust')
    assert not requests, requests
    print('permission cancellation, page exit, mic disconnect and local-only audio OK')
    page.close()


def mobile_touch(browser):
    page = visit(browser, 'Basscamp.html', width=390, height=844, touch=True)
    page.context.set_offline(True)
    slider = page.locator('.tab-pan')
    slider.wait_for()
    rect = slider.bounding_box()
    for position in (.96, .1):
        page.touchscreen.tap(rect['x'] + rect['width'] * position, rect['y'] + rect['height'] / 2)
        condition = '> 200' if position > .8 else '< 100'
        page.wait_for_function("document.querySelector('.tab-scroll').scrollLeft " + condition)
    page.locator('.play-button').tap()
    page.wait_for_function("document.querySelector('.tab-scroll').scrollLeft > 35")
    page.locator('.board-toggle').tap()
    page.locator('.fret-cell.target').wait_for()
    page.locator('.play-button').tap()
    page.get_by_role('button', name='Practice', exact=True).tap()
    for _ in range(11):
        page.locator('.target.fret-cell').tap()
    expect(page.locator('.practice-win')).to_contain_text('11 / 11')
    page.locator('.practice-win .solid-button').tap()
    page.locator('.jam-controls').wait_for()
    page.get_by_role('button',name='Challenge',exact=True).tap()
    page.locator('.start-run').tap()
    page.locator('.tap-pad').wait_for()
    page.locator('.start-run').tap()
    page.locator('.mic-button').tap()
    page.get_by_role('button', name='Continue without a mic').tap()
    print('scrolling tab, fretboard, practice, challenge and mic panel via touch events OK')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        app = p.chromium.launch(executable_path=shutil.which('chromium'))
        checks = {
            'mic': mic_lesson, 'ui': course, 'controls': controls,
            'offline': offline, 'alignment': alignment, 'privacy': privacy,
            'touch': mobile_touch
        }
        for label in sys.argv[1:] or list(checks):
            checks[label](app)
        app.close()
        assert not errors,errors
