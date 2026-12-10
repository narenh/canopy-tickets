// public/seat-layout.js as the server sees it (lib/seatLayouts.js): seat
// IDs in both styles, their order, and that the hand-built Metreon maps
// don't move -- their seat IDs are stored on every showtime.
//
// Run with `npm test`.

const { test } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const L = require('../lib/seatLayouts');

test('seat IDs: letter rows and numberDigits rows', () => {
  assert.strictEqual(L.seatIdFor({ letter: 'F' }, 14), 'F14');
  assert.strictEqual(L.seatIdFor({ letter: '1', numberDigits: 2 }, 5), '105');
  assert.strictEqual(L.seatIdFor({ letter: '12', numberDigits: 2 }, 13), '1213');
  assert.deepStrictEqual({ ...L.splitSeatId('F14') }, { row: 'F', number: 14, digits: 0 });
  assert.deepStrictEqual({ ...L.splitSeatId('105') }, { row: '1', number: 5, digits: 2 });
  assert.deepStrictEqual({ ...L.splitSeatId('1213') }, { row: '12', number: 13, digits: 2 });
  assert.strictEqual(L.splitSeatId('F'), null);
  assert.strictEqual(L.splitSeatId('12'), null);
});

test('seat IDs sort in map order: rows top to bottom, numbers high to low', () => {
  assert.deepStrictEqual(['K9', 'K10', 'A1', 'K12'].sort(L.compareSeatIds), ['A1', 'K12', 'K10', 'K9']);
  assert.deepStrictEqual(['101', '1001', '113', '205', '914'].sort(L.compareSeatIds), ['113', '101', '205', '914', '1001']);
});

test('every layout row is well formed', () => {
  Object.entries(L.SEAT_LAYOUTS).forEach(([key, layout]) => {
    assert.ok(layout.theater && layout.auditorium && layout.formats.length, key);
    assert.ok(key.endsWith('-' + layout.auditorium), key);
    const ids = L.seatIdsOnMap(key);
    let n = 0;
    layout.rows.forEach((row) => {
      assert.ok(row.count >= 1, `${key} ${row.letter}`);
      (row.skip || []).forEach((k) => assert.ok(k >= 1 && k <= row.count, `${key} ${row.letter} skip ${k}`));
      Object.keys(row.special).forEach((k) => assert.ok(!(row.skip || []).includes(Number(k)), `${key} ${row.letter} special on a skipped number`));
      n += row.count - (row.skip || []).length;
    });
    assert.strictEqual(ids.size, n, `${key}: duplicate seat IDs`);
    ids.forEach((id) => {
      const s = L.splitSeatId(id);
      assert.ok(s, `${key}: ${id} doesn't split`);
    });
  });
});

// The Metreon entries were built by hand from screenshots, and their seat
// IDs are stored on saved showtimes. If this fails, a Metreon entry
// changed: make sure no saved seat is orphaned, then update the hash.
test('the Metreon layouts are unchanged', () => {
  const keys = Object.keys(L.SEAT_LAYOUTS).filter((k) => k.startsWith('amc-metreon-'));
  assert.strictEqual(keys.length, 16);
  const hash = crypto.createHash('sha256').update(JSON.stringify(keys.map((k) => [k, L.SEAT_LAYOUTS[k]]))).digest('hex');
  assert.strictEqual(hash, '26a786fb0d647f8921a4ef58300d2f071365b6f74b2b0ace9324961af4a8e367');
});
