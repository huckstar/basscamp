"""Test the song browser, audio previews and all new chapters against a built app.

Uses fresh, signed-out contexts and local build files. No server or account required.
Set BASSCAMP_URL to verify a deployed copy with the same checks.
"""
import os
import re
import shutil

from playwright.sync_api import expect, sync_playwright
from sync_browser import ROOT, PAGES, REPO, GUEST, click, device, errors, shot

BASE=os.environ.get('BASSCAMP_URL','')
TITLES=[
    'I Just Might','Dracula','WHERE IS MY HUSBAND!','APT.','CHIHIRO','Espresso',
    'I WANNA BE YOUR SLAVE','Don’t Start Now','Dark Necessities','Dean Town',
    'The Less I Know the Better','Them Changes',
]


def setup(browser, width=1360, height=860):
    if BASE:
        p=browser.new_page(viewport={'width':width,'height':height})
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
        p.set_default_timeout(25000)
    else:
        p,_=device(browser,None,width,height)
    p.add_init_script(path=ROOT/'test/audio_harness.js')
    # Observe the mix that is actually routed to the speakers, including stops.
    p.add_init_script("""(()=>{
        const connect=AudioNode.prototype.connect
        AudioNode.prototype.connect=function(to,...rest){
            if (to instanceof AudioDestinationNode && !window.meter){
                const meter=this.context.createAnalyser()
                meter.fftSize=4096
                connect.call(this,meter)
                window.meter=()=>{
                    const samples=new Float32Array(meter.fftSize)
                    meter.getFloatTimeDomainData(samples)
                    return samples.reduce((max,v)=>Math.max(max,Math.abs(v)),0)
                }
            }
            return connect.call(this,to,...rest)
        }
    })()""")
    return p


def link(p,suffix):
    base=(BASE or PAGES+REPO).rstrip('/')+'/'
    r=p.goto(base+suffix,wait_until='domcontentloaded')
    assert r.status==200
    p.locator('.hero').wait_for()
    p.evaluate('document.fonts.ready')


def collection(browser):
    p=setup(browser,390,844)
    link(p,'?library=new')
    expect(p.locator('.new-songs')).to_have_attribute('aria-pressed','true')
    assert p.locator('.library-song strong').all_text_contents()==TITLES
    initial=p.evaluate('key=>localStorage.getItem(key)',GUEST)
    assert p.url.endswith('?library=new')
    shot(p,'mobile-new')
    click(p,'Preview I Just Might')
    p.wait_for_function('window.meter && meter()>.03 && musicTest.events.some(e=>e.len>2)')
    expect(p.locator('.previewing .library-skill')).to_contain_text('Playing preview')
    shot(p,'preview')
    click(p,'Preview Dracula')
    expect(p.locator('.previewing')).to_have_count(1)
    expect(p.locator('.previewing strong')).to_have_text('Dracula')
    click(p,'Stop preview of Dracula')
    p.wait_for_function('meter()<.0001')
    for song in TITLES:
        click(p,'Preview '+song)
        p.wait_for_function('meter()>.02')
        click(p,'Stop preview of '+song)
        p.wait_for_function('meter()<.0001')
    click(p,'Preview APT.')
    p.wait_for_function('meter()>.02')
    expect(p.locator('.previewing')).to_have_count(0,timeout=10500)
    p.wait_for_function('meter()<.0001')
    click(p,'Preview Dean Town')
    p.wait_for_function('meter()>.03')
    search=p.get_by_placeholder('Search songs')
    search.fill('2024')
    expect(p.locator('.library-row')).to_have_count(3)
    assert p.url.endswith('?library=new')
    expect(p.locator('.previewing')).to_have_count(0)
    p.wait_for_function('meter()<.0001')
    click(p,'Clear search')
    p.get_by_label('Difficulty',exact=True).select_option('Advanced')
    expect(p.locator('.library-row')).to_have_count(4)
    search.fill('dont start now')
    expect(p.locator('.library-song strong')).to_have_text('Don’t Start Now')
    click(p,'Clear search')
    p.get_by_label('Difficulty',exact=True).select_option('All levels')
    search.fill('maneskin')
    expect(p.locator('.library-song strong')).to_have_text('I WANNA BE YOUR SLAVE')
    click(p,'Clear search')
    click(p.locator('dialog.library'),'All songs')
    expect(p.locator('.library-row')).to_have_count(24)
    assert 'library=' not in p.url
    click(p,'Pop')
    expect(p.locator('.library-row')).to_have_count(7)
    click(p,'New songs')
    click(p,'Preview Espresso')
    p.wait_for_function('meter()>.02')
    click(p,'Close')
    p.wait_for_function('meter()<.0001')
    assert 'library=' not in p.url
    assert p.evaluate('key=>localStorage.getItem(key)',GUEST)==initial
    assert p.evaluate('!musicTest.micRequest && !musicTest.errors.length')
    click(p,'Song library')
    click(p,'Save Espresso')
    click(p,'Saved')
    expect(p.locator('.library-song strong')).to_have_text('Espresso')
    click(p,'Preview Espresso')
    p.wait_for_function('meter()>.02')
    click(p,'Unsave Espresso')
    p.wait_for_function('meter()<.0001')
    expect(p.locator('.empty')).to_contain_text('Build your setlist')
    click(p,'New songs')
    click(p,'Preview APT.')
    p.wait_for_function('meter()>.02')
    p.locator('.library-song',has_text='APT.').click()
    p.wait_for_function('meter()<.0001')
    expect(p.locator('h1')).to_have_text('APT.')
    p.reload()
    expect(p.locator('h1')).to_have_text('APT.')
    expect(p.locator('.library-list')).to_have_count(0)
    print('New collection, filtering, bookmark, all twelve audible previews and audio cleanup passed.')
    p.context.close()


def chapters(browser):
    p=setup(browser)
    link(p,'?library=new')
    for width,height in ((1360,860),(320,650),(360,760),(390,844),(540,770),(720,360),(844,390),(1100,830)):
        p.set_viewport_size({'width':width,'height':height})
        assert p.evaluate("""()=>{
          const dialog=document.querySelector('dialog')
          const list=dialog.querySelector('.library-list')
          return dialog.scrollWidth<=dialog.clientWidth+1 && list.scrollWidth<=list.clientWidth+1
              && list.clientHeight>=95 && dialog.getBoundingClientRect().bottom<=innerHeight
        }"""),(width,height)
    p.set_viewport_size({'width':1360,'height':860})
    for i,title in enumerate(TITLES):
        if i:
            click(p,'Song library')
            click(p,'New songs')
        p.locator('.library-song').nth(i).click()
        expect(p.get_by_role('heading',name=title,exact=True)).to_be_visible()
        expect(p.locator('.lesson-row')).to_have_count(7)
        for width in (320,360,390,480,536,540,720,820,1000,1002,1050,1360):
            p.set_viewport_size({'width':width,'height':960 if width==1002 else 820})
            layout=p.evaluate("""()=>{
              const hero=document.querySelector('.hero')
              const right=hero.getBoundingClientRect().right
              const meta=hero.querySelector('.song-meta')
              const rect=q=>hero.querySelector(q).getBoundingClientRect()
              function overlap(a,b) {
                const s=rect(a),t=rect(b)
                return t.width && Math.min(s.bottom,t.bottom)>Math.max(s.top,t.top)
                    ? s.right-t.left : 0
              }
              return [document.body.scrollWidth-innerWidth,document.documentElement.scrollWidth-innerWidth,
                  rect('h1').right-right, meta.getBoundingClientRect().right-right,
                  overlap('h1','.cat-tail'),overlap('.lesson-tags','.music-notes > :first-child')]
            }""")
            assert max(layout)<=1,(title,width,layout)
            if width in (320,1360) and i in (0,2,3,6,8,10):
                shot(p,f'chapter-{i}-{width}')
        p.locator('.lesson-row').last.click()
        expect(p.locator('.range-choice select').first).to_have_value('song')
        assert p.locator('.map-list b').count()>=9
        click(p,'No bass')
        expect(p.get_by_role('button',name='No bass',exact=True)).to_have_attribute('aria-pressed','true')
        expect(p.get_by_role('button',name=re.compile('^Solo guitar$',re.I))).to_be_visible()
        print(title,p.locator('.map-list b').count(),'sections, phone and desktop screens and full-song controls passed.')
    p.context.close()


if __name__=='__main__':
    with sync_playwright() as pl:
        b=pl.chromium.launch(executable_path=shutil.which('chromium'),args=['--autoplay-policy=no-user-gesture-required'])
        try:
            collection(b)
            chapters(b)
            assert not errors, errors
        finally:
            b.close()
