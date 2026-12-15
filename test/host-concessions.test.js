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
