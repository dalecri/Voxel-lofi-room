// Home tab: a quick look at your home and the rooms in it, plus the little clock and
// weather corners that sit on the room.
// The math (counting pieces, cats, plants and lamps) is plain functions so it runs in Node.
(function (root) {
  // ---- knobs ----
  const SHOW_CAT_NAMES = 3;     // past this many cats, a room says "4 cats" instead of their names
  const CLOCK = { hour: 'numeric', minute: '2-digit' };
  const DATE = { weekday: 'short', month: 'short', day: 'numeric' };
  const HOUSE_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>';
  const SKY_ICON = { clear: '☀', cloudy: '☁', rain: '🌧', snow: '❄', storm: '⛈', fog: '🌫' };
  const SKY_WORD = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', snow: 'Snow', storm: 'Storm', fog: 'Fog' };   // shown when there's no temperature

  // What one room holds. `d` is a saved room ({ items, n, view, ... }), CAT the catalog,
  // CATS the cat list (for names).
  function roomStats(d, CAT, CATS) {
    const items = ((d && d.items) || []).filter(i => i && !i.visitor && CAT[i.t]);
    const group = g => items.filter(i => CAT[i.t].group === g);
    const cats = items.filter(i => i.t === 'cat').map(i => (CATS && CATS[i.c | 0] && CATS[i.c | 0].name) || 'Cat');
    const lights = group('lights');
    return {
      pieces: items.filter(i => CAT[i.t].kind !== 'pet').length,
      cats,
      plants: group('plants').length,
      lights: lights.length,
      lampsOn: lights.filter(i => i.on).length,
      size: (d && d.n) || 10,
    };
  }

  // Totals across every room, cats counted once per name (the same cat can visit two rooms).
  function homeStats(list, CAT, CATS) {
    const rooms = list.map(r => ({ ...r, stats: roomStats(r, CAT, CATS) }));
    const cats = [...new Set(rooms.flatMap(r => r.stats.cats))];
    return {
      rooms,
      total: {
        rooms: rooms.length,
        pieces: rooms.reduce((s, r) => s + r.stats.pieces, 0),
        plants: rooms.reduce((s, r) => s + r.stats.plants, 0),
        cats,
      },
    };
  }

  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  // "Diego & Ramses", "Cali, Neo & Diego", or "5 cats"
  function catLine(names, max = SHOW_CAT_NAMES) {
    if (!names.length) return '';
    if (names.length > max) return plural(names.length, 'cat');
    return names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1];
  }
  function roomLine(s) {
    return [plural(s.pieces, 'piece'), catLine(s.cats), s.plants ? plural(s.plants, 'plant') : ''].filter(Boolean).join(' · ');
  }

  // The little readouts on the room: clock and date on one side, weather on the other.
  function clockText(now = new Date()) {
    return { time: now.toLocaleTimeString(undefined, CLOCK), date: now.toLocaleDateString(undefined, DATE) };
  }
  // meta.weather is the room's sky; meta.weatherDetails is only there with Live weather on.
  function weatherText(meta) {
    const kind = (meta && meta.weather) || 'clear';
    const night = meta && meta.phase === 'night' && kind === 'clear';
    const t = meta && meta.liveWeather && meta.weatherDetails && Number.isFinite(meta.weatherDetails.temperature) ? Math.round(meta.weatherDetails.temperature) + '°' : '';
    return { icon: night ? '☾' : SKY_ICON[kind] || '☀', temp: t, word: SKY_WORD[kind] || 'Clear', kind };
  }

  // ---------------------------------------------------------------
  // Browser part
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // The Home panel. opts: { rooms() -> list of saved rooms, current id, thumb(room) -> url,
  // open(room), CAT, CATS, greeting }
  function mount(host, opts) {
    const { rooms, current, thumb, open, CAT, CATS, greeting } = opts;
    const h = homeStats(rooms(), CAT, CATS);
    const wrap = el('div', 'home-tab');

    // Home card: greeting and the totals
    const card = el('section', 'home-tab-card');
    card.setAttribute('aria-label', 'Your home');
    const hello = el('h3', 'home-tab-hello', greeting || 'Your home');
    const stats = el('div', 'home-tab-stats');
    for (const [n, label] of [[h.total.rooms, h.total.rooms === 1 ? 'room' : 'rooms'], [h.total.pieces, 'pieces'], [h.total.plants, h.total.plants === 1 ? 'plant' : 'plants'], [h.total.cats.length, h.total.cats.length === 1 ? 'cat' : 'cats']]) {
      const s = el('div', 'home-tab-stat'); s.append(el('b', '', String(n)), el('small', '', label)); stats.appendChild(s);
    }
    card.append(hello, stats);
    if (h.total.cats.length) card.appendChild(el('p', 'home-tab-cats', '🐾 ' + catLine(h.total.cats, Infinity)));
    wrap.appendChild(card);

    // One row per room, the one you're in marked "Here"
    const list = el('div', 'home-tab-rooms');
    list.setAttribute('role', 'list');
    list.setAttribute('aria-label', 'Rooms');
    for (const r of h.rooms) {
      const here = r.id === current();
      const row = el('button', 'home-tab-room' + (here ? ' is-here' : ''));
      row.type = 'button'; row.setAttribute('role', 'listitem'); row.dataset.roomId = String(r.id);
      const pic = el('span', 'home-tab-thumb'); pic.setAttribute('aria-hidden', 'true');
      let url = null; try { url = thumb(r); } catch (e) { console.warn('home tab thumb', e); url = null; }
      if (url) { const img = el('img'); img.src = url; img.alt = ''; pic.appendChild(img); }
      else pic.innerHTML = HOUSE_SVG;   // rooms you haven't visited yet have no picture
      const copy = el('span', 'home-tab-room-copy');
      const name = el('b', '', r.name || 'A room');
      if (here) name.appendChild(el('span', 'home-tab-here', 'Here'));
      const line = el('small', '', roomLine(r.stats));
      copy.append(name, line);
      const lamps = el('span', 'home-tab-lamps', r.stats.lights ? `💡 ${r.stats.lampsOn}/${r.stats.lights}` : '');
      lamps.title = 'Lamps on';
      row.append(pic, copy, lamps);
      row.setAttribute('aria-label', `${r.name}${here ? ', you are here' : ''}. ${roomLine(r.stats)}`);
      row.onclick = () => open(r);
      list.appendChild(row);
    }
    wrap.appendChild(list);
    host.appendChild(wrap);
    return wrap;
  }

  // The corner readouts. Call tick() often; it only touches the page when the minute changes.
  function createHud(parent) {
    const clock = el('div', 'hud hud-clock'), weather = el('div', 'hud hud-weather');
    clock.setAttribute('aria-live', 'off'); weather.setAttribute('aria-label', 'Weather');
    const time = el('b'), date = el('span'); clock.append(time, date);
    const icon = el('span', 'hud-icon'), temp = el('b'); icon.setAttribute('aria-hidden', 'true'); weather.append(icon, temp);
    parent.append(clock, weather);
    let key = '';
    function tick(meta, now = new Date()) {
      const c = clockText(now), w = weatherText(meta), k = c.time + c.date + w.icon + (w.temp || w.word);
      if (k === key) return; key = k;
      time.textContent = c.time; date.textContent = c.date;
      icon.textContent = w.icon; temp.textContent = w.temp || w.word;
      weather.dataset.sky = w.kind;
      weather.setAttribute('aria-label', 'Weather: ' + w.kind + (w.temp ? ', ' + w.temp : ''));
    }
    return { clock, weather, tick };
  }

  const api = { roomStats, homeStats, catLine, roomLine, clockText, weatherText, mount, createHud };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LRHomeTab = api;
})(typeof window !== 'undefined' ? window : globalThis);
