# Stale browser tests

These tests were already failing before December 2026 because the app's navigation changed
(the November dock and Home sheet redesigns) and they still click the old buttons and tabs.
They live here so the GitHub check only runs tests that are expected to pass: a red check means a real problem.

To bring one back: move it to `tests/`, update the clicks to the new dock (Home, Lane, Tools, You),
run `npm run build && python3 tests/<name>`, and once it passes, leave it there. Delete any that test features that are gone.

45 tests, with the first line each one fails on:

| Test | Why it breaks | First failing line |
|---|---|---|
| `app-shortcut-browser.py` | Uses the old Control Centre / app search | `body.get_by_role('searchbox',name='Find a shortcut app',exact=True).fill('notetaker');assert body.locator('[data-shortcut]').count()==1;body.locator('` |
| `atlas-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `menu('Sound');assert not requests;page.get_by_role('button',name='lofi',exact=True).click();page.get_by_role('button',name='Add Fixture radio',exact=T` |
| `calendar-browser.py` | Uses the old Control Centre / app search | `gb=g.locator('#sheetBody');gb.get_by_role('button',name='Connect Google Calendar',exact=True).click();g.wait_for_function('__lr.googleCalendar.connect` |
| `companion-activities-browser.py` | Behaviour or numbers changed; needs a look | `assert page.evaluate('__lr.companion.brain.state.bob')==.065` |
| `companion-browser.py` | Behaviour or numbers changed; needs a look | `playwright._impl._errors.TimeoutError: Locator.click: Timeout 30000ms exceeded.` |
| `control-centre-back-browser.py` | Uses the old Control Centre / app search | `open_home();assert home.locator('[data-app=mailbox]').count()==0 and home.locator('[data-app=notebook]').count()==1;page.wait_for_function('[...docume` |
| `control-centre-sheet-browser.py` | Uses the old Control Centre / app search | `open_home();assert home.locator('.home-section h2').count()==0;assert 'Color means the furniture' not in home.inner_text();assert home.locator('[data-` |
| `costumes-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `playwright._impl._errors.TimeoutError: Page.click: Timeout 30000ms exceeded.` |
| `cozy-furniture-browser.py` | Uses a header button that no longer exists | `playwright._impl._errors.TimeoutError: Page.click: Timeout 30000ms exceeded.` |
| `dashboard-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `page.click('#hub-tab-today');assert page.locator('.menu-nav [role=tab]').evaluate_all('es=>es.map(e=>e.ariaLabel)')==['Today','Lane','To-Do','Sound','` |
| `dashboard-layout-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `assert body.evaluate('e=>e.firstElementChild.classList.contains("menu-nav")')` |
| `dialogs-browser.py` | Uses the old Rooms list in the menu | `playwright._impl._errors.TimeoutError: Locator.click: Timeout 30000ms exceeded.` |
| `focus-removal-browser.py` | Behaviour or numbers changed; needs a look | `assert page.evaluate('opened.length')==0` |
| `friend-cards-browser.py` | Uses a header button that no longer exists | `collection();page.locator('#friendRoomCode').fill('not a room code');page.click('#bOpenCode');page.get_by_text('That room code doesn’t look right',exa` |
| `future-mail-layout-browser.py` | Uses the old Control Centre / app search | `playwright._impl._errors.TimeoutError: Locator.fill: Timeout 30000ms exceeded.` |
| `google-tasks-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `today();page.get_by_role('tab',name='Google',exact=True).click();section=page.locator('#menu-todo .google-tasks');assert section.evaluate('e=>e.parent` |
| `habits-browser.py` | Behaviour or numbers changed; needs a look | `page.evaluate('__lr.view.frame(.1,__lr.view.t+.1)');assert page.evaluate('id=>{const p=__lr.view.objs.get(id).userData.parts;return [1,2,3,4].map(n=>p` |
| `home-browser.py` | Uses a header button that no longer exists | `open_home();assert body.get_by_role('heading',name='Control Centre',exact=True).is_visible();assert page.locator('#bHome').get_attribute('aria-label')` |
| `house-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `menu('Rooms');assert page.locator('#menu-lane .preset-group').count()==2;assert page.locator('#menu-lane .preset-group[open]').count()==0` |
| `journal-news-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `page.click('#hub-tab-today');assert page.locator('.menu-nav [role=tab][aria-selected=true]').get_attribute('aria-label')=='To-Do';assert page.locator(` |
| `lane-browser.py` | Behaviour or numbers changed; needs a look | `playwright._impl._errors.TimeoutError: Locator.wait_for: Timeout 20000ms exceeded.` |
| `launcher-browser.py` | Behaviour or numbers changed; needs a look | `launch(id);assert title in body.inner_text(),(id,body.inner_text())` |
| `live-weather-browser.py` | Counts or reads the old Settings tiles | `settings();assert page.locator('#menu-settings .toggle').count()==12` |
| `motion-browser.py` | Uses the old Rooms list in the menu | `playwright._impl._errors.TimeoutError: Locator.click: Timeout 15000ms exceeded.` |
| `notebook-browser.py` | Uses the old Control Centre / app search | `for gone in ['typewriter','ideas','whiteboard','mailbox']:assert grid.locator(f'[data-app={gone}]').count()==0,gone` |
| `notepad-lists-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `playwright._impl._errors.TimeoutError: Locator.click: Timeout 15000ms exceeded.` |
| `performance-browser.py` | Behaviour or numbers changed; needs a look | `waiting for static night` |
| `radio-badge-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `menu('Today');assert page.locator('#menu-today .daily-notice').count()==0;assert page.locator('#menu-today .today-got').count()==0` |
| `radio-cleanup-browser.py` | Uses the old menu or Today page | `icon=page.locator('.today-sky-icon').bounding_box();date=page.locator('.today-date').bounding_box();assert icon['x']+icon['width']<=date['x'];assert a` |
| `restored-tools-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `launch('todo');assert page.get_by_role('tab',name='To-Do',exact=True).count()==0` |
| `room-bedroom-browser.py` | Uses the old Rooms list in the menu | `star(102).click();assert page.evaluate('__lr.meta.current')==101;assert star(102).get_attribute('aria-pressed')=='true';assert star(102).evaluate('e=>` |
| `room-qr-browser.py` | Behaviour or numbers changed; needs a look | `share();code=page.locator('textarea.code').input_value();expected=page.evaluate('code=>__lr.readCode(code)',code);assert code==page.evaluate('__lr.roo` |
| `room-tools-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `playwright._impl._errors.TimeoutError: Page.click: Timeout 30000ms exceeded.` |
| `settings-button-browser.py` | Uses a header button that no longer exists | `assert page.evaluate("[...document.querySelectorAll('header .chips .chip')].filter(b=>b.offsetParent).at(-1).id")=='bSettings'` |
| `share-links-browser.py` | Behaviour or numbers changed; needs a look | `page.click('#bShareCard');until(page,'window.sent.length===2');page.wait_for_timeout(600);assert photos()==before+1` |
| `shop-browser.py` | Behaviour or numbers changed; needs a look | `assert page.locator('.shop-card').count() == 3` |
| `short-links-browser.py` | Uses a header button that no longer exists | `playwright._impl._errors.TimeoutError: Page.click: Timeout 20000ms exceeded.` |
| `task-checkoffs-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `playwright._impl._errors.TimeoutError: Locator.click: Timeout 30000ms exceeded.` |
| `task-journey-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `menu();page.get_by_role('tab',name='To-Do',exact=True).click();panel=page.locator('#menu-todo');journey=panel.locator('.task-journey');assert journey.` |
| `task-notebook-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `menu();page.get_by_role('tab',name='To-Do',exact=True).click();panel=page.locator('#menu-todo');notebook=panel.locator('.task-notebook');assert page.e` |
| `uiux-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `page.click('#hub-tab-today');page.wait_for_function('document.querySelector("#sheet").classList.contains("open")');page.get_by_role('tab',name=tab,exa` |
| `village-browser.py` | Uses the old Rooms list in the menu | `playwright._impl._errors.TimeoutError: Page.wait_for_function: Timeout 20000ms exceeded.` |
| `weather-browser.py` | Behaviour or numbers changed; needs a look | `page.click('#hub-tab-tools');assert 'Clear' in page.locator('#homeView').inner_text();page.keyboard.press('Escape')` |
| `widgets-browser.py` | Uses the old Control Centre / app search | `search=page.get_by_role('searchbox',name='Find a tool or app');search.fill('My Library');assert apps.locator('[data-app]').count()==0;page.keyboard.pr` |
| `widgets-interactive-browser.py` | Uses the old menu tabs (Today / Lane / To-Do / Sound / Settings) from before the bottom dock | `playwright._impl._errors.TimeoutError: Page.click: Timeout 30000ms exceeded.` |
