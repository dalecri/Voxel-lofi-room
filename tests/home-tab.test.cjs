// node --test tests/home-tab.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const H = require('../home-tab.js');

const CAT = {
  sofa: { group: 'furniture', kind: 'floor' }, cat: { group: 'pets', kind: 'pet' },
  plant: { group: 'plants', kind: 'floor' }, floorlamp: { group: 'lights', kind: 'floor' },
};
const CATS = [{ name: 'Cali' }, { name: 'Neo' }, { name: 'Ramses' }, { name: 'Diego' }];

test('room stats count pieces, cats by name, plants and lamps', () => {
  const s = H.roomStats({ n: 14, items: [{ t: 'sofa' }, { t: 'plant' }, { t: 'floorlamp', on: true }, { t: 'floorlamp' }, { t: 'cat', c: 3 }, { t: 'cat', c: 2 }, { t: 'cat', visitor: true }, { t: 'gone' }] }, CAT, CATS);
  assert.deepStrictEqual(s, { pieces: 4, cats: ['Diego', 'Ramses'], plants: 1, lights: 2, lampsOn: 1, size: 14 });
});

test('home totals count each cat once', () => {
  const h = H.homeStats([{ id: 1, items: [{ t: 'cat', c: 0 }, { t: 'sofa' }] }, { id: 2, items: [{ t: 'cat', c: 0 }, { t: 'plant' }] }], CAT, CATS);
  assert.deepStrictEqual(h.total, { rooms: 2, pieces: 2, plants: 1, cats: ['Cali'] });
});

test('lines read naturally', () => {
  assert.strictEqual(H.catLine(['Diego', 'Ramses']), 'Diego & Ramses');
  assert.strictEqual(H.catLine(['Cali', 'Neo', 'Diego']), 'Cali, Neo & Diego');
  assert.strictEqual(H.catLine(['a', 'b', 'c', 'd']), '4 cats');
  assert.strictEqual(H.roomLine({ pieces: 1, cats: [], plants: 0 }), '1 piece');
});

test('weather shows a temperature only with live weather', () => {
  assert.deepStrictEqual(H.weatherText({ weather: 'snow', liveWeather: true, weatherDetails: { temperature: -4.4 } }), { icon: '❄', temp: '-4°', word: 'Snow', kind: 'snow' });
  assert.strictEqual(H.weatherText({ weather: 'snow', weatherDetails: { temperature: -4 } }).temp, '');
  assert.strictEqual(H.weatherText({ weather: 'clear', phase: 'night' }).icon, '☾');
});

test('the home line sums up rooms, pieces, plants and cats', () => {
  assert.strictEqual(H.homeLine({ rooms: 1, pieces: 22, plants: 0, cats: ['Neo'] }), '1 room · 22 pieces · Neo');
  assert.strictEqual(H.homeLine({ rooms: 2, pieces: 48, plants: 3, cats: [] }), '2 rooms · 48 pieces · 3 plants');
});
