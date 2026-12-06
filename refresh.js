// UI refresh (design 3a, Dec 2026): the frosted HUD for wide windows.
// On a wide screen the bottom dock gives way to a left rail (Room, Rooms, Lane, Tools, Snap, You),
// the room name and clock sit straight on the scene, music gets a little now-playing card, and
// Decorate opens as a side inspector. Narrow screens keep the dock; refresh.css still gives them
// the new material and type. This file only rearranges and drives what main.js already has
// (through window.__lr.ui), so every button keeps its old wiring.
(function () {
  // ---- knobs ----
  const WIDE = '(min-width: 1000px) and (min-height: 620px)';   // when the rail layout takes over
  const SHIFT_DECORATE = 180;   // px the room slides right while the inspector is open
  const SHIFT_PANEL = 210;      // px the room slides right while a side panel (Lane, Tools, You) is open
  const LIFT = { room: 16, decorate: 20, rooms: 90 };   // px the room rises (Rooms: clear the tray)
  const DOTS = 5;               // cozy-moment dots under the room name
  const SNAP_MS = 450;          // how long "Getting the camera ready…" shows before the snapshot
  const TICK_MS = 200;          // how often the HUD re-reads the room's state
  const PRESET_PICS = ['study', 'den', 'tearoom', 'alley'];   // starter rooms with a picture in assets/presets/

  const mq = matchMedia(WIDE);
  const $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const svg = (d, w = 1.8, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    room: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    rooms: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    lane: '<path d="M2 12l5-4 5 4M3.5 11v9h7v-9M12 12l5-4 5 4M13.5 11v9h7v-9M2 20h20"/>',
    tools: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    snap: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    you: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>',
    pencil: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
  };
  const PAUSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  const PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  const TOOL_LINE = { move: 'Moving · drag a piece', turn: 'Turning · click a piece', paint: 'Painting · pick a finish', remove: 'Removing · click a piece', pick: 'Picking · click a piece to copy it' };
  const TOOL_NOTE = { move: 'Drag any piece in the room to move it.', turn: 'Click a piece in the room to turn it.', remove: 'Click a piece in the room to put it away.', pick: 'Click a piece to pick up its kind and colour.' };

  let lr = null, ui = null;
  let roomsOpen = false, roomsTab = 'mine', snapping = null;
  const editing = () => !document.body.classList.contains('exploring');
  const sheetOpen = () => $('#sheet')?.classList.contains('open');

  // main.js asks these every frame to slide the room clear of panels.
  window.LRRefresh = {
    wide: () => mq.matches && !!ui,
    shift: () => editing() ? SHIFT_DECORATE : !roomsOpen && sheetOpen() ? SHIFT_PANEL : 0,
    lift: () => editing() ? LIFT.decorate : roomsOpen ? LIFT.rooms : LIFT.room,
  };

  // ---------------------------------------------------------------
  // Moving existing buttons between the old bars and the new pills, and back on narrow screens.
  const homes = new Map();
  function moveTo(node, parent) {
    if (!node) return;
    if (!homes.has(node)) homes.set(node, { parent: node.parentNode, next: node.nextSibling });
    parent.appendChild(node);
  }
  function moveBack(node) {
    const h = homes.get(node); if (!h) return;
    h.parent.insertBefore(node, h.next && h.next.parentNode === h.parent ? h.next : null);
  }

  // ---------------------------------------------------------------
  // Building the pieces (once)
  let rail, clock, now, primary, undoPill, place, sub, insp, rooms;
  function build() {
    // Left rail
    rail = el('nav', 'rf-rail rf-glass'); rail.setAttribute('aria-label', 'Main');
    for (const [id, label] of [['room', 'Room'], ['rooms', 'Rooms'], ['lane', 'Lane'], ['tools', 'Tools'], ['snap', 'Snap'], ['-'], ['you', 'You']]) {
      if (id === '-') { rail.appendChild(el('span', 'rf-rail-div')); continue; }
      const b = el('button', 'rf-rail-item', svg(ICON[id]) + `<span>${label}</span>`); b.type = 'button'; b.dataset.go = id;
      b.onclick = () => go(id);
      rail.appendChild(b);
    }
    // Clock, top right, set straight on the scene
    clock = el('div', 'rf-clock', '<div class="rf-time"><b></b><small></small></div><div class="rf-day"></div>');
    clock.setAttribute('aria-label', 'Time and weather');
    // Now playing, bottom left
    now = el('div', 'rf-now rf-glass', '<button type="button" class="rf-now-open" aria-label="Open the record crate"><span class="rf-disc" aria-hidden="true"></span><span class="rf-now-copy"><b></b><small></small></span></button><button type="button" class="rf-now-play"></button>');
    now.querySelector('.rf-now-open').onclick = () => ui.openCrate();
    now.querySelector('.rf-now-play').onclick = () => ui.toggleRadio();
    // Primary bar, bottom centre: Surprise me and Decorate
    primary = el('div', 'rf-primary rf-glass');
    const surprise = el('button', 'rf-ghost', svg(ICON.dice) + '<span>Surprise me</span>'); surprise.type = 'button'; surprise.onclick = () => $('#bSurprise').click();
    const deco = el('button', 'rf-ink', svg(ICON.pencil) + '<span>Decorate</span>'); deco.type = 'button'; deco.onclick = () => { closeRooms(); $('#bEdit').click(); };
    primary.append(surprise, deco);
    // Undo / redo pill (the real buttons move in while wide)
    undoPill = el('div', 'rf-undo rf-glass');
    // The status pill: what you're placing, top centre over the room
    place = el('div', 'rf-place rf-glass', '<i aria-hidden="true"></i><b></b><span></span>'); place.setAttribute('role', 'status');
    // Cozy-moment dots under the room name; #disc moves in beside them while wide
    sub = el('div', 'rf-sub', '<span class="rf-dots" aria-hidden="true"></span>');
    for (let i = 0; i < DOTS; i++) sub.firstChild.appendChild(el('i'));
    // Decorate inspector: header, a note for tools without a tray, a section line and help at the foot
    const tray = $('#tray');
    insp = {
      head: el('div', 'rf-insp-head', `<div><h2>Decorate</h2><small></small></div><button type="button" class="rf-done">${svg(ICON.check, 2.2, 16)}<span>Done</span></button>`),
      section: el('div', 'rf-insp-section', '<span></span><span></span>'),
      note: el('p', 'rf-insp-note'),
      foot: el('p', 'rf-insp-foot', 'Pick a piece, then click the room to place it. <b>R</b> turns, <b>Del</b> removes.'),
    };
    insp.head.querySelector('.rf-done').onclick = () => document.querySelector('.tools [data-mode="explore"]').click();
    tray.prepend(insp.head);
    $('#tabs').after(insp.section, insp.note);
    tray.appendChild(insp.foot);
    // The wheel scrolls the grid up and down here (the old tray turned it sideways)
    tray.addEventListener('wheel', e => { if (document.body.classList.contains('rf-wide')) e.stopPropagation(); }, { capture: true, passive: true });
    // Room picker tray
    rooms = el('section', 'rf-rooms rf-glass');
    rooms.setAttribute('aria-label', 'Your rooms');
    rooms.innerHTML = `<div class="rf-rooms-head"><h2>Your rooms</h2><div class="rf-tabs" role="tablist"></div>
      <label class="rf-paste">${svg(ICON.link, 1.8, 16)}<input type="text" placeholder="Paste a friend’s link" aria-label="Paste a friend’s link" autocomplete="off" spellcheck="false"></label></div><div class="rf-grid"></div>`;
    for (const [id, label] of [['mine', 'Mine'], ['templates', 'Templates'], ['friends', 'Friends']]) {
      const t = el('button', 'rf-tab', label); t.type = 'button'; t.dataset.tab = id; t.setAttribute('role', 'tab');
      t.onclick = () => { roomsTab = id; renderRooms(); };
      rooms.querySelector('.rf-tabs').appendChild(t);
    }
    const paste = rooms.querySelector('.rf-paste input');
    paste.addEventListener('keydown', async e => {
      if (e.key !== 'Enter' || !paste.value.trim()) return;
      e.preventDefault();
      const code = await ui.resolveShared(paste.value.trim());
      paste.value = ''; closeRooms(); ui.openSharedCode(code);
    });

    for (const n of [rail, clock, now, primary, undoPill, place, rooms]) document.body.appendChild(n);
    for (const n of [rail, now, primary, undoPill, rooms]) n.classList.add('rf-off');
  }

  // ---------------------------------------------------------------
  // Rail actions
  function go(id) {
    if (id === 'snap') { snap(); return; }
    if (id === 'rooms') { if (roomsOpen) closeRooms(); else openRooms(); return; }
    closeRooms();
    if (id === 'room') { if (sheetOpen()) ui.closeSheets(); return; }
    const tab = { lane: '#hub-tab-lane', tools: '#hub-tab-tools', you: '#hub-tab-you' }[id];
    if (railActive() === id) { ui.closeSheets(); return; }   // a second click puts it away
    $(tab).click();
  }
  function railActive() {
    if (roomsOpen) return 'rooms';
    if (!sheetOpen()) return 'room';
    const hub = $('#sheetBody').dataset.hub || '';
    return { lane: 'lane', tools: 'tools', settings: 'you' }[hub] || (lr.home?.active ? 'tools' : '');
  }

  // Snap: the camera gets ready (viewfinder and a status pill), then the polaroid.
  function snap() {
    if (ui.filming || snapping) return;
    closeRooms(); if (sheetOpen()) ui.closeSheets();
    const ov = $('#filming');
    $('#filmPct').textContent = 'Getting the camera ready…';
    ov.classList.add('open', 'snap');
    const cancel = () => finish(false);
    const finish = take => {
      clearTimeout(snapping); snapping = null;
      ov.classList.remove('open', 'snap');
      $('#filmCancel').removeEventListener('click', cancel);
      if (take) ui.openPhoto();
    };
    $('#filmCancel').addEventListener('click', cancel);
    snapping = setTimeout(() => finish(true), SNAP_MS);
    snap.cancel = cancel;
  }

  // ---------------------------------------------------------------
  // Room picker
  function openRooms() {
    if (editing()) return;
    if (sheetOpen()) ui.closeSheets();
    roomsOpen = true; renderRooms();
    rooms.classList.remove('rf-off'); document.body.classList.add('rf-rooms-open');
  }
  function closeRooms() {
    if (!roomsOpen) return;
    roomsOpen = false;
    rooms.classList.add('rf-off'); document.body.classList.remove('rf-rooms-open');
  }
  const thumbBox = (src, extra = '') => {
    const t = el('span', 'rf-thumb ' + extra);
    if (src) { const img = el('img'); img.alt = ''; img.src = src; img.onerror = () => img.remove(); t.appendChild(img); }
    return t;
  };
  function roomCard({ thumb, name, meta, here, onClick, cls = '' }) {
    const b = el('button', 'rf-card ' + cls); b.type = 'button';
    b.appendChild(thumb);
    if (here) b.appendChild(el('span', 'rf-here', 'You’re here'));
    const copy = el('span', 'rf-card-copy'); copy.append(el('b', '', ''), el('small', '', ''));
    copy.firstChild.textContent = name; copy.lastChild.textContent = meta;
    b.appendChild(copy); b.onclick = onClick;
    if (here) b.setAttribute('aria-current', 'true');
    return b;
  }
  function renderRooms() {
    rooms.querySelectorAll('.rf-tab').forEach(t => { const on = t.dataset.tab === roomsTab; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); });
    const grid = rooms.querySelector('.rf-grid'); grid.replaceChildren();
    const { meta, room, view } = lr;
    const stats = d => LRHomeTab.roomStats(d, ui.CAT, ui.CATS);
    const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    if (roomsTab === 'mine') {
      const list = ui.homeRoomList();
      if (!ui.isSaved()) list.unshift({ ...room.serialize(), id: meta.current, name: room.name, draft: true });
      for (const d of list) {
        let src = null; try { src = ui.roomThumb(d); } catch (e) { src = null; }
        const here = d.id === meta.current;
        grid.appendChild(roomCard({ thumb: thumbBox(src), name: d.name || 'A room', meta: d.draft ? 'Draft' : plural(stats(d).pieces, 'piece'), here, cls: here ? 'is-here' : '',
          onClick: () => { closeRooms(); if (!here) ui.fadeTravel(() => ui.switchRoom(d.id)); } }));
      }
      const add = roomCard({ thumb: el('span', 'rf-thumb rf-new', svg(ICON.plus, 1.8, 26)), name: 'New room', meta: 'Empty or template', onClick: () => { roomsTab = 'templates'; renderRooms(); } });
      grid.appendChild(add);
    } else if (roomsTab === 'templates') {
      for (const [k, p] of Object.entries(ui.PRESETS)) {
        const t = thumbBox(PRESET_PICS.includes(k) ? `assets/presets/${k}.jpg` : null, 'card ' + k);
        const art = el('span', 'art'); if (p.art) art.style.background = p.art; t.prepend(art);
        grid.appendChild(roomCard({ thumb: t, name: p.name, meta: p.scene ? 'Scene' : 'Room', onClick: () => { closeRooms(); ui.leaveThen(() => ui.newRoom(k)); } }));
      }
    } else {
      const cards = ui.friendCards.list();
      if (!cards.length) grid.appendChild(el('p', 'rf-empty', 'Rooms your friends send you land here.'));
      for (const c of cards) {
        let src = null; try { src = view.roomThumb({ n: c.n, items: c.items }); } catch (e) { src = null; }
        grid.appendChild(roomCard({ thumb: thumbBox(src), name: c.title, meta: c.by ? 'From ' + c.by : 'Saved card', onClick: () => { closeRooms(); ui.friendCardsUI.show(c); } }));
      }
    }
  }

  // ---------------------------------------------------------------
  // Keeping everything in step with the room
  let wideWas = null;
  function applyWide() {
    const wide = mq.matches;
    if (wide === wideWas) return; wideWas = wide;
    document.body.classList.toggle('rf-wide', wide);
    if (wide) { moveTo($('#bUndo'), undoPill); moveTo($('#bRedo'), undoPill); $('.brand').appendChild(sub); moveTo($('#disc'), sub); }
    else { closeRooms(); moveBack($('#bUndo')); moveBack($('#bRedo')); moveBack($('#disc')); sub.remove(); }
    for (const n of [rail, now, primary, undoPill]) n.classList.toggle('rf-off', !wide);
  }
  const setText = (n, t) => { if (n && n.textContent !== t) n.textContent = t; };
  let clockKey = '';
  function tickClock() {
    const d = new Date(), w = LRHomeTab.weatherText(lr.meta);
    const parts = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).formatToParts(d);
    const time = parts.filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim();
    const ampm = (parts.find(p => p.type === 'dayPeriod')?.value || '').toLowerCase().replace(/\./g, '').trim();
    const day = `${d.toLocaleDateString(undefined, { weekday: 'long' })} ${d.getDate()} ${d.toLocaleDateString(undefined, { month: 'long' })}`;
    const key = time + ampm + day + w.word + w.temp;
    if (key === clockKey) return; clockKey = key;
    setText(clock.querySelector('b'), time); setText(clock.querySelector('small'), ampm);
    setText(clock.querySelector('.rf-day'), (w.temp ? `${w.word} ${w.temp}` : w.word) + ' · ' + day);
  }
  function tick() {
    if (!ui) return;
    applyWide();
    if (!mq.matches) return;
    const { meta, state, room, Sound } = lr, edit = editing();
    if (edit) closeRooms();
    document.body.classList.toggle('rf-editing', edit);
    // rail
    const active = railActive();
    rail.querySelectorAll('.rf-rail-item').forEach(b => { const on = b.dataset.go === active; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    // cozy-moment dots
    const filled = Math.ceil(ui.found.size / ui.MOMENTS.length * DOTS);
    sub.querySelectorAll('.rf-dots i').forEach((dot, i) => dot.classList.toggle('on', i < filled));
    tickClock();
    // now playing
    const st = ui.stationList()[meta.station] || ui.stationList()[0];
    const playing = !!meta.music;
    const mood = Sound.moods?.[Sound.mood];
    setText(now.querySelector('b'), !playing ? 'Music off' : st.gen ? (mood?.name || 'Lofi radio') : st.name);
    setText(now.querySelector('small'), !st.gen && playing ? 'Radio stream' : meta.mood === 'auto' ? 'Record crate · follows the day' : 'Record crate · side ' + 'ABCDEFGHIJ'[meta.mood | 0]);
    now.classList.toggle('playing', playing);
    const pb = now.querySelector('.rf-now-play');
    if (pb.dataset.on !== String(playing)) { pb.dataset.on = String(playing); pb.innerHTML = playing ? PAUSE : PLAY; pb.setAttribute('aria-label', playing ? 'Pause music' : 'Play music'); }
    // undo / redo look empty when there's nothing to take back
    $('#bUndo')?.classList.toggle('rf-empty', !ui.undoCount());
    $('#bRedo')?.classList.toggle('rf-empty', !ui.redoCount());
    // status pill
    const C = ui.CAT[state.add];
    const placing = edit && state.tool === 'add' && C;
    setText(place.querySelector('b'), placing ? 'Placing ' + (C.kind === 'pet' ? 'a cat' : C.name) : edit ? (TOOL_LINE[state.tool] || '').split(' · ')[0] : '');
    setText(place.querySelector('span'), placing ? '· click a floor tile · Esc to finish' : edit ? '· ' + ((TOOL_LINE[state.tool] || '').split(' · ')[1] || '') : '');
    place.classList.toggle('rf-off', !edit || !TOOL_LINE[state.tool] && !placing);
    if (edit) tickInspector();
  }
  function tickInspector() {
    const { state, room } = lr;
    if (state.fold) { state.fold = false; ui.renderTray(); }   // the inspector always shows its grid
    const pieces = room.items.filter(i => !i.visitor && ui.CAT[i.t] && ui.CAT[i.t].kind !== 'pet').length;
    setText(insp.head.querySelector('small'), `${room.name} · ${pieces} ${pieces === 1 ? 'piece' : 'pieces'}`);
    const search = $('#furnitureSearch');
    if (!search.dataset.rfCount) { search.dataset.rfCount = String(Object.values(ui.CAT).filter(C => C.group !== 'lane' && lr.shop.available(C)).length); search.placeholder = `Search ${search.dataset.rfCount} pieces`; }
    const add = state.tool === 'add', paint = state.tool === 'paint';
    const label = add ? (search.value.trim() ? 'Results' : (ui.GROUPS.find(([k]) => k === state.group) || [, 'Pieces'])[1]) : paint ? ($('#tabs .tab.on')?.textContent || 'Paint') : '';
    const count = $('#row').querySelectorAll('.swatch, .dot').length;
    setText(insp.section.firstChild, label); setText(insp.section.lastChild, add || paint ? String(count) : '');
    insp.section.hidden = !(add || paint);
    setText(insp.note, TOOL_NOTE[state.tool] || ''); insp.note.hidden = add || paint;
    insp.foot.hidden = !add;
  }

  // ---------------------------------------------------------------
  // Keys: "/" finds a piece, Esc puts the room picker or the camera away
  document.addEventListener('keydown', e => {
    if (!ui || !mq.matches) return;
    if (e.key === 'Escape' && snapping) { e.preventDefault(); e.stopImmediatePropagation(); snap.cancel(); return; }
    if (e.key === 'Escape' && roomsOpen) { e.preventDefault(); e.stopImmediatePropagation(); closeRooms(); return; }
    const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if (e.key === '/' && !typing && editing()) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (lr.state.tool !== 'add') document.querySelector('.tools [data-tool="add"]').click();
      $('#furnitureSearch').focus();
    }
  }, true);
  // Clicking out on the room puts the picker away.
  document.addEventListener('pointerdown', e => { if (roomsOpen && e.target === $('#c')) closeRooms(); }, true);

  // ---------------------------------------------------------------
  // Start once main.js has the room up
  (function wait() {
    if (!window.__lr?.ui) { setTimeout(wait, 60); return; }
    lr = window.__lr; ui = lr.ui;
    build(); tick();
    mq.addEventListener?.('change', tick);
    setInterval(tick, TICK_MS);
  })();
})();
