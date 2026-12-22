"""Drive Chromium's own microphone API with a temporary WAV of bass plucks.

Start the app with npm start. Run this test with the same Python Playwright
setup as browser_checks.py. No real microphone is needed or opened.
"""
from functools import lru_cache
from pathlib import Path
import os
import shutil
import subprocess
import tempfile
import wave

from playwright.sync_api import sync_playwright, expect

SOURCE = Path(__file__).resolve().parents[1]
RATE = 48000
URL = os.environ.get('BASSCAMP_URL', 'http://127.0.0.1:3000/')


@lru_cache
def pluck(midi):
    base = min(range(28, 59, 3), key=lambda n: abs(n - midi))
    rate = round(RATE * 2 ** ((midi - base) / 12))
    return subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', str(SOURCE / 'public' / 'audio' / f'{base}.mp3'),
        '-af', f'aresample={RATE},asetrate={rate},aresample={RATE},afade=t=out:st=0.26:d=0.06',
        '-ac', '1', '-t', '0.35', '-f', 's16le', 'pipe:1'
    ])


def write_track(file):
    with wave.open(str(file), 'wb') as out:
        out.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        out.writeframes(bytes(RATE * 2))
        for midi in [28, 28, 28, 28, 28, 28, 31, 28, 33, 33, 31]:
            out.writeframes(pluck(midi))
            out.writeframes(bytes(int(RATE * 2 * .16)))
        out.writeframes(bytes(RATE * 2))


def test_capture(browser):
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    page.set_default_timeout(7000)
    page.goto(URL)
    def click(text):
        page.get_by_role('button', name=text, exact=True).first.click()

    click('Practice')
    click('Mic off')
    click('Enable microphone')
    page.locator('.input-meter').wait_for()
    name = page.locator('.mic-dialog select option:checked').inner_text()
    print('Audio input selected', name)
    click('Done')
    expect(page.locator('.practice-win')).to_contain_text('11 / 11 notes',timeout=11000)
    page.locator('.mic-button').click()
    click('Turn off')
    expect(page.locator('.mic-button')).to_have_text('Mic off')
    print('Practice accepted the eleven sampled notes through Chromium capture.')
    page.close()


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as directory, sync_playwright() as p:
        file = Path(directory) / 'bass.wav'
        write_track(file)
        app = p.chromium.launch(executable_path=shutil.which('chromium'), args=[
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture=' + str(file)
        ])
        test_capture(app)
        app.close()
