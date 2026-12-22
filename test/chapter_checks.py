"""Exercise the daily lesson, full player, offline neural worker, saved files and exact stems.

Run against the built app. The only input is a generated tone pair or the bundled
original demo. No microphone permission or third-party track is needed.
"""
import math
import shutil
import sys
import wave
from array import array
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic

from playwright.sync_api import expect, sync_playwright
from browser_checks import click, saved, visit, errors


def exercise(browser):
    page = visit(browser, instrument=True)
    page.locator('.day-start').click()
    expect(page.locator('.daily-lesson')).to_contain_text('The pulse & the rests')
    click(page, 'Hear example')
    expect(page.locator('.one-beat.now').first).to_be_visible()
    click(page, 'Stop example')
    click(page, 'Try tapping')
    page.evaluate('musicTest.events=[]')
    click(page, 'Start tapping')
    page.wait_for_function('musicTest.events.length>12')
    page.evaluate("""()=>{
      const t=musicTest.events.find(e=>Math.abs(e.len-.35)<.002).time
      const c=musicTest.context
      const dt=Math.min(.35,(c.baseLatency||0)+(c.outputLatency||0))
      for(const k of [0,4,8,14,16,20,24,30]){
        setTimeout(()=>document.dispatchEvent(new KeyboardEvent('keydown',{
          code:'Space',bubbles:true,cancelable:true
        })),1000*(t+k*15/76+dt-c.currentTime))
      }
    }""")
    page.locator('.tap-result').wait_for(timeout=14000)
    print('Rhythm',page.locator('.tap-result').inner_text().splitlines())
    expect(page.locator('.tap-result')).to_contain_text('+5 XP')
    page.locator('.daily-lesson button.link').click()
    page.locator('.lesson-answers button',has_text='Slow down').click()
    expect(page.locator('.quiz-feedback')).to_contain_text('another go')
    page.locator('.lesson-answers button',has_text='Keep the same pulse').click()
    expect(page.locator('.quiz-feedback.right')).to_contain_text('+5 XP')
    click(page, 'Practice the notes')
    for _ in range(11):
        page.locator('.fret-cell.target').click()
    expect(page.locator('.practice-win')).to_contain_text('10 XP')
    page.locator('.practice-win .solid-button').click()
    page.locator('.jam-controls').wait_for()
    click(page,'No bass')
    page.select_option('select[aria-label="Play-along speed"]','1.25')
    click(page,'Four-beat count-in')
    click(page,'Start play-along')
    expect(page.locator('.wave-info')).to_contain_text('Count in')
    page.locator('.jam-win').wait_for(timeout=23000)
    expect(page.locator('.jam-win')).to_contain_text('+10 XP')
    expect(page.locator('.path-count')).to_have_text('1 / 7 days')
    assert sum(saved(page)['days'].values()) == 30
    click(page,'Day progress')
    expect(page.locator('.plan-title')).to_contain_text('Day complete')
    page.locator('.day-plan .solid-button').click()
    expect(page.locator('.day-copy')).to_contain_text('Half steps')
    page.reload()
    expect(page.locator('.day-copy')).to_contain_text('Half steps')
    expect(page.locator('.path-count')).to_have_text('1 / 7 days')
    print('Quiz, guided practice, real-time passage, goal, next day and resume OK')
    page.close()


def sections(browser):
    page=visit(browser)
    page.locator('.mode').last.click()
    page.locator('.map-list button').nth(2).click()
    expect(page.locator('.wave-top .range-choice b')).to_contain_text('Pre-chorus 1')
    click(page,'Bass solo')
    page.select_option('select[aria-label="Play-along speed"]','0.75')
    click(page,'Practice these notes')
    page.locator('.excerpt-info').wait_for()
    expect(page.locator('.excerpt-info')).to_contain_text('Pre-chorus')
    n=page.locator('.tab-note').count()
    for _ in range(n):page.locator('.fret-cell.target').click()
    expect(page.locator('.practice-win')).to_contain_text('Phrase complete')
    click(page,'Next phrase')
    expect(page.locator('.excerpt-info')).to_contain_text('Bars 3–4')
    click(page,'Previous phrase')
    expect(page.locator('.excerpt-info')).to_contain_text('Done')
    page.locator('.mode').last.click()
    expect(page.locator('.mix-presets button').nth(2)).to_have_attribute('aria-pressed','true')
    expect(page.locator('select[aria-label="Play-along speed"]')).to_have_value('0.75')
    expect(page.locator('.wave-top .range-choice b')).to_contain_text('Pre-chorus 1')
    click(page,'Next song section')
    expect(page.locator('.wave-info')).to_contain_text('Chorus 1')
    click(page,'Previous song section')
    click(page,'Full song')
    click(page,'A–B')
    for key,t in [('start','3'),('end','4.25')]:
        el=page.locator('.loop-editor input[aria-label*="'+key+'"]')
        el.fill(t)
        el.press('Enter')
    wave=page.locator('.wave-box input')
    expect(wave).to_have_attribute('min','3')
    expect(wave).to_have_attribute('max','4.25')
    expect(page.get_by_role('button',name='Repeat selection')).to_have_attribute('aria-pressed','true')
    click(page,'Start play-along')
    page.wait_for_timeout(2500)
    assert 3<float(wave.input_value())<4.25
    click(page,'Pause play-along')
    assert not saved(page)['lessons'].get('dust',{}).get('Jam')
    print('Phrase practice, previous/next, mix recall and A–B playback OK')
    page.close()


def demo(browser):
    page=visit(browser,'Basscamp.html',width=390,height=844,touch=True)
    page.context.set_offline(True)
    requests=[]
    page.on('request',lambda r: requests.append(r.url) if not r.url.startswith('blob:') else None)
    page.locator('.mode').last.tap()
    page.locator('.add-track').tap()
    page.locator('.try-demo').tap()
    page.locator('.read-progress').wait_for()
    page.locator('.track-name strong',has_text='Pocket Change').wait_for(timeout=60000)
    assert not requests,requests
    expect(page.locator('.clip-status')).to_contain_text('Demo mix')
    assert page.locator('.tab-note').count()>=5
    print('Standalone demo, neural bass separation and note cues OK',page.locator('.map-list button').count(),'phrases, no network')
    click(page,'Bass up')
    click(page,'Start play-along')
    page.wait_for_timeout(850)
    click(page,'Bass solo')
    page.wait_for_timeout(560)
    click(page,'Pause play-along')
    click(page,'Practice these notes')
    page.locator('.target.fret-cell').first.tap()
    page.locator('.mode').last.tap()
    page.locator('.clip-status button').tap()
    expect(page.locator('.track-name')).to_contain_text('Practice band')
    assert not requests,requests
    page.close()


def make_tone(path,frequency,duration):
    rate=16000
    with wave.open(str(path),'wb') as f:
        f.setparams((1,2,rate,0,'NONE','not compressed'))
        second=array('h',(int(6200*math.sin(i*frequency*2*math.pi/rate)) for i in range(rate)))
        f.writeframes(second.tobytes()*duration)


def exact_stems(browser):
    page=visit(browser,'Basscamp.html')
    page.context.set_offline(True)
    requests=[]
    page.on('request',lambda r: requests.append(r.url) if not r.url.startswith('blob:') else None)
    page.evaluate("""()=>{
      const real=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(node,...rest){
        if(node instanceof AudioDestinationNode&&!window.outputTap) {
          const analyser=this.context.createAnalyser()
          analyser.fftSize=16384
          real.call(this,analyser)
          window.outputTap=analyser
        }
        return real.call(this,node,...rest)
      }
      window.toneLevels=()=>{
        const a=window.outputTap
        const data=new Float32Array(a.fftSize)
        a.getFloatTimeDomainData(data)
        return [55,440].map(hz=>{
           let x=0,y=0
           for(let i=0;i<data.length;i++){
             const angle=i*hz*2*Math.PI/a.context.sampleRate
             x+=Math.cos(angle)*data[i];y+=Math.sin(angle)*data[i]
           }
           return Math.hypot(x,y)*2/data.length
        })
      }
    }""")
    page.locator('.mode').last.click()
    page.locator('.add-track').click()
    with TemporaryDirectory() as temp:
        root=Path(temp)
        (root/'bad.wav').write_text('invalid audio')
        page.locator('input[type=file]').set_input_files(root/'bad.wav')
        click(page,'Separate bass')
        expect(page.locator('.error')).to_contain_text('Could not read')
        click(page,'Two stems')
        make_tone(root/'backing.wav',440,195)
        make_tone(root/'bass.wav',55,195)
        make_tone(root/'short.wav',55,3)
        for i,name in enumerate(['backing.wav','short.wav']):
            page.locator('input[type=file]').nth(i).set_input_files(root/name)
        click(page,'Load stems')
        expect(page.locator('.error')).to_contain_text('two synchronized stems')
        page.locator('input[type=file]').nth(1).set_input_files(root/'bass.wav')
        page.locator('.keep-track input').check()
        click(page,'Load stems')
        page.locator('.recordings-dialog').wait_for(state='hidden',timeout=45000)
        expect(page.locator('.wave-info')).to_contain_text('Imported stems')
        click(page,'Full song')
        click(page,'Start play-along')
        levels=[]
        for name in ['Full mix','Bass up','Bass solo','No bass']:
            click(page,name)
            page.wait_for_timeout(680)
            l,h=page.evaluate('toneLevels()')
            levels.append([round(l,3),round(h,3)])
        print('Measured bass and band levels at browser output',levels)
        assert levels[0][0]>.07 and levels[0][1]>.07
        assert levels[1][0]>levels[1][1]*2
        assert levels[2][0]>.07 and levels[2][1]<.005
        assert levels[3][0]<.005 and levels[3][1]>.07
        page.select_option('select[aria-label="Play-along speed"]','0.6')
        page.wait_for_timeout(680)
        assert page.evaluate('toneLevels()[1]')>.06
        click(page,'Pause play-along')
        click(page,'Edit section times')
        old=page.locator('.cue-adjust input').input_value()
        click(page,'Start 0.1 seconds later')
        edited=page.locator('.cue-adjust input').input_value()
        assert edited!=old
        click(page,'Hear lead-in')
        click(page,'Pause audio preview')
        click(page,'Save times')
        page.locator('.marker-dialog').wait_for(state='hidden')
        assert not requests,requests
        page.context.set_offline(False)
        page.reload()
        page.context.set_offline(True)
        page.locator('.mode').last.click()
        page.locator('.add-track').click()
        page.locator('.saved-source').click()
        page.locator('.recordings-dialog').wait_for(state='hidden',timeout=30000)
        click(page,'Edit section times')
        expect(page.locator('.cue-adjust input')).to_have_value(edited)
        click(page,'Close')
        page.locator('.add-track').click()
        click(page,'Remove recording')
        click(page,'Remove')
        page.locator('.stored-track').wait_for(state='hidden')
        click(page,'Close')
        expect(page.locator('.track-name strong')).to_have_text('Practice band')
    print('Format errors, mute and solo, pitch-preserving slowdown, section edits, saving, reload and removal OK')
    page.close()


def live_take(browser):
    page=visit(browser,instrument=True)
    page.locator('.mode').last.click()
    click(page,'Mic off')
    click(page,'Enable microphone')
    click(page,'Done')
    click(page,'No bass')
    click(page,'A–B')
    # Two guide bars at the song tempo, with one intentional pitch error.
    end=page.get_by_label('Loop end in seconds')
    end.fill('4.36')
    end.press('Enter')
    click(page,'Repeat selection')
    click(page,'Four-beat count-in')
    page.evaluate('musicTest.events=[]')
    click(page,'Start play-along')
    page.wait_for_function('musicTest.events.length>=4')
    page.evaluate("""()=>{
      const c=musicTest.context
      const tick=15/110
      const first=musicTest.events[0].time+16*tick
      for(const [k,m,l] of [[0,28,1.5],[4,28,1.5],[8,28,1.65],[14,28,1.15],
        [16,28,1.5],[19,28,1.85],[22,40,1.25],[24,28,2.25],[26,33,2.6],
        [30,33,.8],[31,31,.9]]) musicTest.pluck(m,first+k*tick+.005,l*tick)
    }""")
    page.locator('.take-feedback').wait_for(timeout=10000)
    report=page.locator('.take-feedback').inner_text()
    print('Live take with one intentional mistake',report.splitlines())
    assert '10 of 11 pitches matched' in report or '9 of 11 pitches matched' in report
    assert 'different pitch' in report
    page.locator('.take-feedback button').click()
    expect(page.locator('.excerpt-info')).to_contain_text('Intro')
    expect(page.locator('.practice-top')).to_contain_text('Open E string')
    assert not saved(page)['lessons'].get('dust',{}).get('Jam')
    page.close()


def full(browser):
    page=visit(browser,instrument=True)
    page.locator('.lesson-row').last.click()
    expect(page.locator('.range-choice select').first).to_have_value('song')
    page.select_option('select[aria-label="Play-along speed"]','1.25')
    click(page,'No bass')
    click(page,'Four-beat count-in')
    click(page,'Start play-along')
    page.wait_for_function('musicTest.events.length>3')
    start=monotonic()
    page.evaluate("""()=>{
      const x=document.querySelector('.wave-info b')
      window.sections=[]
      function record(){if(window.sections.at(-1)!==x.textContent)window.sections.push(x.textContent)}
      new MutationObserver(record).observe(x,{subtree:true,characterData:true,childList:true})
      record()
    }""")
    page.locator('.jam-win').wait_for(timeout=205000)
    elapsed=monotonic()-start
    seen=page.evaluate('window.sections')
    assert seen[-14:]==page.locator('.map-list b').all_inner_texts(),seen
    assert 172<elapsed<184,elapsed
    assert saved(page)['lessons']['dust-day7']['Jam']
    assert sum(saved(page)['days'].values())==10
    print('One full no-bass playthrough, all 14 sections and credit OK',round(elapsed,2),'seconds')
    page.close()


if __name__=='__main__':
    with sync_playwright() as app:
        browser=app.chromium.launch(executable_path=shutil.which('chromium'),args=['--autoplay-policy=no-user-gesture-required'])
        cases={'lesson':exercise,'sections':sections,'demo':demo,'stems':exact_stems,'mic':live_take,'full':full}
        for case in sys.argv[1:] or ['lesson','sections','demo','stems','mic']:
            cases[case](browser)
        browser.close()
        assert not errors,errors
