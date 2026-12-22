"""Exercise two isolated devices, both origins and the real sync API offline.

Build the client with npm run build:site first. This suite links requests to
an in-memory test Worker via stdin, replacing only the hosted sign-in and D1
bindings. No network, browser account, email, or real credentials are used.
"""
import json
import os
import shutil
import subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
SITE = 'https://basscamp.quicksage8192.chatgpt.site'
PAGES = 'https://huckstar.github.io'
REPO = '/basscamp/'
GUEST = 'basscamp-progress-v1'
errors = []
actions = []
images = os.getenv('BASSCAMP_TEST_IMAGES')


def shot(page, name):
    if images:
        page.screenshot(path=str(Path(images) / (name + '.png')), animations='disabled')


def device(browser, api, width=1330, height=840):
    context=browser.new_context(viewport={'width':width,'height':height})
    state={'user':'', 'next':'alice', 'offline':False}
    def intercept(route):
        request=route.request
        url=urlsplit(request.url)
        origin=url.scheme+'://'+url.netloc
        assert origin in (SITE,PAGES),url.netloc
        relative=url.path
        if origin==PAGES:
            assert relative.startswith(REPO),relative
            relative='/'+relative[len(REPO):]
        if relative in ('/signin-with-chatgpt','/signout-with-chatgpt'):
            assert origin==SITE and request.is_navigation_request()
            ret=parse_qs(url.query)['return_to'][0]
            assert ret.startswith('/') and not ret.startswith('//')
            state['user']=state['next'] if relative.startswith('/signin') else ''
            route.fulfill(status=200,content_type='text/html',body='<script>location.replace('+json.dumps(SITE+ret)+')</script>')
        elif relative=='/api/progress':
            if state['offline']:
                route.abort()
                return
            assert origin==SITE and request.method=='POST'
            payload=json.loads(request.post_data)
            assert not any(item in request.post_data for item in ['latency','reduced','private recording','microphoneId'])
            sender=request.headers['origin']
            actions.append((sender,payload['action']))
            api.stdin.write(json.dumps({'origin':sender,'url':request.url,'user':state['user'] if sender==SITE else '', 'body':request.post_data})+'\n')
            api.stdin.flush()
            res=json.loads(api.stdout.readline())
            route.fulfill(**res)
        else:
            path=DIST/(relative.lstrip('/') or 'index.html')
            assert path.resolve().is_relative_to(DIST.resolve())
            if path.is_file():route.fulfill(path=path)
            else:route.fulfill(status=404,body='')
    context.route('**/*',intercept)
    p=context.new_page()
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(6000)
    return p,state


def click(p,name):
    p.get_by_role('button',name=name,exact=True).first.click()


def profile(p):
    click(p,'My progress and settings')


def close(p):
    click(p,'Close')


def saved(p):
    return p.evaluate('''()=>{
      const id=JSON.parse(localStorage.getItem("basscamp-signed-in-v1")||"null")?.account
      return id?JSON.parse(localStorage.getItem('basscamp-account-v1:'+id))?.data:null
    }''')


def sign_in(p,pages=False):
    click(p,'Sign in')
    shot(p,'login-mobile' if pages else 'login-desktop')
    p.get_by_role('link',name='Sign in with ChatGPT').click()
    if pages:
        p.get_by_role('button',name='Connect GitHub Pages').wait_for()
        shot(p,'consent-mobile')
        click(p,'Connect GitHub Pages')


def finish(p):
    expect(p.locator('.cloud-badge')).to_be_visible()
    expect(p.locator('.cloud-badge.saving')).to_have_count(0,timeout=9000)
    expect(p.locator('.cloud-badge.warn')).to_have_count(0)


def ready(p):
    p.locator('.account-button').wait_for()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1")


def verify(browser,api):
    a,ac=device(browser,api)
    b,bc=device(browser,api,390,844)
    a.goto(SITE+'/')
    b.goto(PAGES+REPO)
    ready(a)
    ready(b)
    assert actions==[]
    shot(a,'header')
    for width in (320,360,375,390,412,430,481,535,620,695,705,760,790,810,855,900,980,1002,1100,1230,1366):
        b.set_viewport_size({'width':width,'height':812})
        dims=b.evaluate("""()=>{
          const header=document.querySelector('.header-wrap')
          const all=[...header.querySelectorAll('button')].filter(x=>x.offsetWidth)
          return [header.scrollWidth-header.clientWidth,document.body.scrollWidth-innerWidth,
                  all.some(x=>x.getBoundingClientRect().right>innerWidth+1),
                  all.filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>x.innerText)]
        }""")
        assert dims[0]<=3 and dims[1]<=1 and not dims[2],(width,dims)
    b.set_viewport_size({'width':390,'height':844})
    shot(b,'header-mobile')
    # Two old saves on different domains. The listening credit is shared.
    guest={'lastSong':'army','lessons':{'dust':{'Listen':'2026-01-11'}},'saved':['army'],
           'chapterDays':{'army':2},'latency':90,'reduced':True,'goal':60,'days':{'2026-01-11':5},
           'privateRecording':'private recording'}
    a.evaluate('(input)=>{localStorage.removeItem("basscamp-device-settings-v1");localStorage.setItem(input.key,JSON.stringify(input.data))}',{'key':GUEST,'data':guest})
    a.reload()
    ready(a)
    sign_in(a)
    a.get_by_role('button',name='Merge guest progress').wait_for()
    shot(a,'merge')
    click(a,'Merge guest progress')
    finish(a)
    assert saved(a)['days']=={'2026-01-11':5} and saved(a)['goal']==60
    assert 'bc_' not in a.url
    guest.update({'lastSong':'dust','saved':['dust'],'latency':0,'reduced':False,'goal':30,
        'chapterDays':{},'days':{'2026-01-11':15},'lessons':{'dust':{'Listen':'2026-01-11','Practice':'2026-01-11'}}})
    b.evaluate('(input)=>{localStorage.removeItem("basscamp-device-settings-v1");localStorage.setItem(input.key,JSON.stringify(input.data))}',{'key':GUEST,'data':guest})
    b.reload()
    ready(b)
    sign_in(b,True)
    click(b,'Merge guest progress')
    finish(b)
    assert b.url==PAGES+REPO and saved(b)['days']=={'2026-01-11':15}
    assert set(saved(b)['saved'])=={'army','dust'}
    assert saved(b)['chapterDays']['army']==2 and saved(b)['goal']==60
    assert b.evaluate('document.querySelector(".reduce-motion")===null')
    assert a.evaluate('!!document.querySelector(".reduce-motion")')
    profile(b)
    shot(b,'signed-in-mobile')
    close(b)
    print('Both login paths, returning link cleanup, guest import and duplicate XP checks passed.')
    profile(a)
    click(a,'Sync now')
    finish(a)
    expect(a.locator('.personal')).to_contain_text('15 XP')
    shot(a,'synced-desktop')
    close(a)
    # Devices make independent changes from one revision, one while offline.
    bc['offline']=True
    b.context.set_offline(True)
    click(b,'Song library')
    click(b,'Save Good Times')
    close(b)
    profile(b)
    expect(b.locator('.profile-cloud')).to_contain_text('Offline')
    shot(b,'offline')
    close(b)
    click(a,'Song library')
    click(a,'Unsave Another One Bites the Dust')
    close(a)
    finish(a)
    assert saved(a)['saved']==['army']
    bc['offline']=False
    b.context.set_offline(False)
    finish(b)
    assert set(saved(b)['saved'])=={'army','times'},saved(b)['saved']
    a.reload()
    finish(a)
    assert saved(a)==saved(b)
    print('Offline retry, conflicting changes, bookmark removal and reload passed.')
    # A newer resume position should appear when the other device opens.
    click(a,'Song library')
    a.locator('.library-song',has_text='Good Times').click()
    a.locator('.lesson-row').nth(4).click()
    finish(a)
    b.reload()
    finish(b)
    expect(b.get_by_role('heading',name='Good Times',exact=True)).to_be_visible()
    expect(b.locator('.lesson-row.current')).to_have_attribute('aria-current','step')
    assert saved(b)['chapterDays']['times']==4
    # A new chapter must survive the server allowlist and keep legacy progress.
    click(b,'Song library')
    click(b,'New songs')
    click(b,'Save Dean Town')
    b.locator('.library-song',has_text='Dean Town').click()
    b.locator('.lesson-row').nth(1).click()
    click(b,'Practice')
    for _ in range(b.locator('.tab-note').count()):
        b.locator('.fret-cell.target').click()
    expect(b.locator('.practice-win')).to_be_visible()
    finish(b)
    a.reload()
    finish(a)
    expect(a.get_by_role('heading',name='Dean Town',exact=True)).to_be_visible()
    data=saved(a)
    assert data==saved(b)
    assert data['chapterDays']['dean-town']==1 and data['chapterDays']['times']==4
    assert data['lessons']['dean-town-day2']['Practice'] and 'dean-town' in data['saved']
    assert data['lessons']['dust']['Practice']=='2026-01-11' and sum(data['days'].values())==25
    print('New chapter, bookmark, lesson and legacy progress sync on both origins passed.')
    profile(a)
    click(a,'Disconnect GitHub Pages')
    click(a,'Confirm disconnect')
    expect(a.locator('.profile-cloud')).to_contain_text('browsers disconnected')
    profile(b)
    click(b,'Sync now')
    expect(b.locator('.profile-cloud')).to_contain_text('Sign in again')
    click(b,'Sign out')
    expect(b.locator('.header-login')).to_be_visible()
    assert saved(b) is None
    assert b.evaluate('JSON.parse(localStorage.getItem("basscamp-progress-v1")).days')=={'2026-01-11':15}
    a.get_by_role('link',name='Sign out',exact=True).click()
    expect(a.locator('.header-login')).to_be_visible()
    assert not ac['user'] and saved(a) is None
    ac['next']='bob'
    sign_in(a)
    click(a,'Keep guest progress separate')
    finish(a)
    assert saved(a)['days']=={} and saved(a)['saved']==[]
    print('Resume across browsers, explicit revocation, logout, guest restoration and account isolation passed.')
    a.reload()
    finish(a)
    profile(a)
    click(a,'Merge guest progress')
    expect(a.locator('.profile-cloud')).to_contain_text('5 XP')
    click(a,'Cancel')
    assert saved(a)['days']=={} and saved(a)['saved']==[]
    click(a,'Merge guest progress')
    click(a,'Confirm merge')
    finish(a)
    assert saved(a)['days']=={'2026-01-11':5} and saved(a)['saved']==['army']
    expect(a.locator('.profile-cloud')).to_contain_text('Guest progress merged')
    close(a)
    a.reload()
    finish(a)
    profile(a)
    expect(a.get_by_role('button',name='Merge guest progress')).to_have_count(0)
    print('Deferred guest import, confirmation, cancellation and persistence passed.')
    assert not errors,errors
    a.context.close()
    b.context.close()


if __name__=='__main__':
    with subprocess.Popen(['node','test/sync_host.mjs'],cwd=ROOT,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as api:
        with sync_playwright() as play:
            browser=play.chromium.launch(executable_path=shutil.which('chromium'))
            try:
                verify(browser,api)
            except Exception:
                for c in browser.contexts:
                    for p in c.pages:
                        print('Screen',p.locator('body').inner_text()[:350])
                print('Actions',actions,'Errors',errors)
                raise
            finally:
                browser.close()
