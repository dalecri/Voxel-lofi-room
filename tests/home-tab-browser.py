"""npm run build && python3 tests/home-tab-browser.py
The Home dock tab: home totals, one row per room, no French word or task list, room travel,
and the clock/date and weather corners on the room (shown only while exploring)."""
import functools, json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
labelle = json.loads((ROOT / 'tests' / 'fixtures-labelle-home.json').read_text())
second = {'v': 1, 'name': 'Upstairs', 'n': 10, 'wall': {'style': 'paint', 'color': 0}, 'floor': {'style': 'oak'}, 'next': 3, 'seed': 1,
          'items': [{'id': 1, 't': 'cat', 'x': 2, 'z': 2, 'c': 0, 'r': 0}, {'id': 2, 't': 'cat', 'x': 4, 'z': 4, 'c': 1, 'r': 0}]}
seed = f"""if(!localStorage.getItem('lr.rooms')){{localStorage.setItem('lr.intro','true');
localStorage.setItem('lr.rooms',JSON.stringify([{{id:1,name:'Labelle Home',n:{len(labelle['items'])}}},{{id:2,name:'Upstairs',n:2}}]));
localStorage.setItem('lr.room.1',JSON.stringify({json.dumps(labelle)}));localStorage.setItem('lr.room.2',JSON.stringify({json.dumps(second)}));
localStorage.setItem('lr.meta',JSON.stringify({{current:1,realtime:false,phase:'day',weather:'snow',visitors:false}}));}}"""

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'www')))
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    for width in [390, 1280]:
        context = browser.new_context(viewport={'width': width, 'height': 844 if width == 390 else 900})
        context.add_init_script(seed)
        context.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        page = context.new_page(); errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}', wait_until='networkidle'); page.wait_for_function('!!window.__lr')
        page.add_style_tag(content='#lampbotBubble,#toasts{display:none!important}')
        page.wait_for_function("__lr.room.name==='Labelle Home' && !!document.querySelector('.hud-clock b')?.textContent", timeout=20000)

        # Corners: clock and date up top, weather by the dock, both inside the screen
        clock, weather = page.locator('.hud-clock'), page.locator('.hud-weather')
        assert clock.locator('b').inner_text().strip() and clock.locator('span').inner_text().strip()
        assert weather.locator('.hud-icon').inner_text() == '❄' and weather.locator('b').inner_text() == 'Snow'
        page.wait_for_function("+getComputedStyle(document.querySelector('.hud-clock')).opacity>0.9", timeout=10000)
        cb, wb = clock.bounding_box(), weather.bounding_box()
        assert cb['y'] < 200 and wb['y'] < 200 and cb['x'] < width / 2 < wb['x'] and wb['x'] + wb['width'] <= width and cb['x'] >= 0, (cb, wb)
        assert cb['x'] + cb['width'] < wb['x'], 'clock and weather overlap'
        page.screenshot(path=f'/tmp/hometab-room-{width}.png')

        # The dock says Home and opens the home panel
        tab = page.locator('#hub-tab-today')
        assert tab.inner_text().strip() == 'Home'
        tab.click(); page.locator('#sheetBody .home-tab').wait_for()
        page.wait_for_function("+getComputedStyle(document.querySelector('.hud-clock')).opacity<0.1", timeout=10000)   # corners hide under the sheet
        panel = page.locator('#sheetBody .home-tab')
        assert panel.is_visible()
        stats = panel.locator('.home-tab-stat b').all_inner_texts()
        assert stats[0] == '2', stats                       # two rooms
        assert stats[3] == '4', stats                       # Diego, Ramses, Cali, Neo
        rows = panel.locator('.home-tab-room')
        assert rows.count() == 2
        assert 'Here' in rows.nth(0).inner_text() and 'Diego & Ramses' in rows.nth(0).inner_text()
        assert 'Cali & Neo' in rows.nth(1).inner_text()
        assert panel.locator('.home-tab-cats').inner_text().strip() == '🐾 Diego, Ramses, Cali & Neo'
        assert rows.nth(0).locator('img').count() == 1, 'current room shows its picture'
        # Retired: French word of the day and today's tasks
        for gone in ['.french-today', '.today-duo', '.today-tasks', '.today-task-form', '.space-today']:
            assert page.locator('#sheetBody ' + gone).count() == 0, gone
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.screenshot(path=f'/tmp/hometab-sheet-{width}.png')

        # Tapping a room travels there
        rows.nth(1).click(); page.wait_for_function("__lr.room.name==='Upstairs'", timeout=20000)
        page.wait_for_timeout(600)
        assert not page.locator('#sheet').evaluate("e=>e.classList.contains('open')")

        # Decorate hides the corners
        page.evaluate("__lr.setMode('edit',true)")
        page.wait_for_function("+getComputedStyle(document.querySelector('.hud-clock')).opacity<0.1", timeout=10000)   # Decorate hides the corners
        assert not errors, errors
        print(f'PASS {width}: Home tab totals and rooms, retired French/tasks, room travel, clock/date + weather corners', flush=True)
        context.close()
    browser.close()
server.shutdown()
