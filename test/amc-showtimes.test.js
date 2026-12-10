'use strict';
const test = require('node:test');
const assert = require('node:assert');
const amc = require('../lib/amcShowtimes');

test('trim keeps auditorium, start minute, formats and flags', () => {
  const t = amc.trim({
    id: 1, movieName: 'Dunesday', showDateTimeLocal: '2026-12-17T19:00:00',
    auditorium: 16, attributes: [{ code: 'IMAX70MM' }], isSoldOut: true, isCanceled: false
  });
  assert.deepStrictEqual(t, {
    id: 1, movie: 'Dunesday', start: '2026-12-17T19:00', auditorium: '16',
    formats: ['IMAX70MM'], soldOut: true, canceled: false
  });
});

test('non-AMC theaters resolve to null without a key', async () => {
  assert.strictEqual(await amc.showtimes('AAXPV', '2026-12-17', ''), null);
});
