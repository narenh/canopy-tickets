'use strict';
// The host can change anyone's cart after the order is finalized; the seat's owner can't.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('finalized order: owner write refused, host write allowed', () => {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-host-'));
  const store = require('../lib/sqliteStore').init();
  const movie = store.createMovie('Test');
  const movieId = (movie.movie || movie).id;
  const created = store.createShowtime(movieId, { date: '2026-12-20', time: '19:00' });
  assert.ok(created.ok, JSON.stringify(created));
  const id = created.showtime.id;
  assert.ok(store.setSeat(id, 'F9', { name: 'Juno', paid: false, concessionsPaid: false, guest: false }).ok);
  assert.ok(store.patchShowtime(id, { ordersClosed: true }).ok);
  const line = [{ name: 'Popcorn', price: 9.49, qty: 1 }];
  assert.strictEqual(store.setSeatConcessions(id, 'F9', line).reason, 'orders_closed');
  const r = store.setSeatConcessions(id, 'F9', line, { host: true });
  assert.ok(r.ok);
  assert.strictEqual(r.showtime.seats.F9.concessions.length, 1);
});

test('host paid flags: ticket and food set separately', () => {
  const store = require('../lib/sqliteStore').init();
  const m = store.createMovie('Paid'); const movieId = (m.movie || m).id;
  const id = store.createShowtime(movieId, { date: '2026-12-21', time: '19:00' }).showtime.id;
  store.setSeat(id, 'F6', { name: 'Oren', paid: false, concessionsPaid: false, guest: false });
  let s = store.setSeatPaid(id, 'F6', { concessions: true }).showtime.seats.F6;
  assert.strictEqual(s.paid, false); assert.strictEqual(s.concessionsPaid, true);
  s = store.setSeatPaid(id, 'F6', { ticket: true }).showtime.seats.F6;
  assert.strictEqual(s.paid, true); assert.strictEqual(s.concessionsPaid, true);
  s = store.setSeatPaid(id, 'F6', { concessions: false }).showtime.seats.F6;
  assert.strictEqual(s.paid, true); assert.strictEqual(s.concessionsPaid, false);
});

test('finalizing reprices carts from the current menu', () => {
  const store = require('../lib/sqliteStore').init();
  const m = store.createMovie('Reprice'); const movieId = (m.movie || m).id;
  const id = store.createShowtime(movieId, { date: '2026-12-22', time: '19:00' }).showtime.id;
  store.setSeat(id, 'E23', { name: 'Matt', paid: false, concessionsPaid: false, guest: false });
  store.setSeatConcessions(id, 'E23', [
    { itemId: 'pop', name: 'Large Popcorn', price: 10.49, qty: 2 },
    { itemId: 'gone', name: 'Old Thing', price: 3, qty: 1 }
  ]);
  const r = store.repriceConcessions(id, [{ id: 'pop', price: 11.29 }]);
  assert.deepStrictEqual(r, { ok: true, changed: 1 });
  const lines = store.setSeatPaid(id, 'E23', {}).showtime.seats.E23.concessions;
  assert.strictEqual(lines[0].price, 11.29);
  assert.strictEqual(lines[1].price, 3);
});

test('arrangeSeats swaps occupants with their flags and carts', () => {
  const store = require('../lib/sqliteStore').init();
  const m = store.createMovie('Arrange'); const movieId = (m.movie || m).id;
  const id = store.createShowtime(movieId, { date: '2026-12-23', time: '23:00' }).showtime.id;
  store.setSeat(id, 'G32', { name: 'Host', paid: false, concessionsPaid: false, guest: false });
  store.setSeat(id, 'G33', { name: 'Hudson', paid: true, concessionsPaid: false, guest: false });
  store.setSeatConcessions(id, 'G33', [{ itemId: 'pop', name: 'Popcorn', price: 9.49, qty: 1 }]);
  const r = store.arrangeSeats(id, { G32: 'G33', G33: 'G32' });
  assert.ok(r.ok);
  assert.strictEqual(r.showtime.seats.G32.name, 'Hudson');
  assert.strictEqual(r.showtime.seats.G32.paid, true);
  assert.strictEqual(r.showtime.seats.G32.concessions.length, 1);
  assert.strictEqual(r.showtime.seats.G33.name, 'Host');
  assert.strictEqual(r.showtime.seats.G33.concessions.length, 0);
  assert.strictEqual(store.arrangeSeats(id, { G32: 'G33' }).reason, 'bad_moves');
  assert.strictEqual(store.arrangeSeats(id, { G32: 'G33', X1: 'G32' }).reason, 'bad_moves');
});
