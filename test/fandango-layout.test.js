// tools/fandango-layout.js: Fandango seat-map geometry -> SEAT_LAYOUTS
// rows, and that the generated block in public/seat-layout.js is what the
// committed snapshots build to.
//
// Run with `npm test`.

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { snapshotToLayout, layoutSeatIds, roomFormats } = require('../tools/fandango-layout');
const { generatedBlock } = require('../tools/fandango-seatmaps');

// A seat at grid column `col` of row `y` (pitch 10).
const seat = (id, col, y, type = 'standard') => ({ id, type, x: col * 10, y: y * 20, width: 6, height: 6 });

test('rows, padStart, blankAfter and specials from x/y', () => {
  const snap = {
    auditoriumId: 7,
    seats: [
      // Row A one column in, B full width with an aisle (a 2-pitch step)
      // after B3, C with a wheelchair space and a companion seat.
      seat('A4', 1, 0), seat('A3', 2, 0), seat('A2', 3, 0), seat('A1', 4, 0),
      seat('B5', 0, 1), seat('B4', 1, 1), seat('B3', 2, 1), seat('B2', 4, 1), seat('B1', 5, 1),
      seat('C3', 0, 2, 'companion'), seat('C2', 1, 2, 'wheelchair'), seat('C1', 5, 2)
    ]
  };
  const layout = snapshotToLayout(snap, { theater: 'Test' });
  assert.strictEqual(layout.auditorium, '7');
  assert.deepStrictEqual(layout.formats, ['Standard']);
  assert.deepStrictEqual(layout.rows, [
    { letter: 'A', count: 4, special: {}, padStart: 1 },
    { letter: 'B', count: 5, special: {}, blankAfter: { 3: 1 } },
    { letter: 'C', count: 3, special: { 3: 'comp', 2: 'wc' }, blankAfter: { 2: 3 } }
  ]);
  assert.deepStrictEqual(layoutSeatIds(layout).sort(), snap.seats.map((s) => s.id).sort());
});

test('a missing number is a skip, and the seats either side keep their columns', () => {
  const full = [6, 5, 4, 3, 2, 1].map((n, col) => seat('C' + n, col, 2));
  const layout = snapshotToLayout({ auditoriumId: 1, seats: [seat('A5', 0, 0), seat('A3', 2, 0), seat('A1', 5, 0), seat('B6', 0, 1), seat('B1', 5, 1), ...full] });
  assert.deepStrictEqual(layout.rows[0], { letter: 'A', count: 5, special: {}, blankAfter: { 3: 1 }, skip: [4, 2] });
  assert.deepStrictEqual(layout.rows[1], { letter: 'B', count: 6, special: {}, skip: [5, 4, 3, 2] });
  assert.deepStrictEqual(layout.warnings, []);
});

test('off-grid seats snap to the nearest column, never onto a neighbour', () => {
  const layout = snapshotToLayout({
    auditoriumId: 1,
    seats: [
      seat('A4', 0, 0), seat('A3', 1, 0), seat('A2', 2, 0), seat('A1', 3, 0),
      seat('B4', 0, 1), seat('B3', 1, 1), seat('B2', 2, 1), seat('B1', 3, 1),
      // Wider-spaced wheelchair spaces: 0.4 and 1.4 columns in.
      { id: 'C2', type: 'wheelchair', x: 4, y: 40, width: 6, height: 6 },
      { id: 'C1', type: 'wheelchair', x: 14, y: 40, width: 6, height: 6 }
    ]
  });
  assert.deepStrictEqual(layout.rows[2], { letter: 'C', count: 2, special: { 2: 'wc', 1: 'wc' } });
});

test("Alamo's all-digit seat IDs keep their exact text", () => {
  const layout = snapshotToLayout({ auditoriumId: 3, seats: [seat('112', 0, 0), seat('111', 1, 0), seat('101', 2, 0), seat('202', 1, 1), seat('201', 2, 1)] });
  assert.deepStrictEqual(layout.rows[0], { letter: '1', count: 12, special: {}, numberDigits: 2, skip: [10, 9, 8, 7, 6, 5, 4, 3, 2] });
  assert.deepStrictEqual(layout.rows[1], { letter: '2', count: 2, special: {}, numberDigits: 2, padStart: 1 });
  assert.deepStrictEqual(layoutSeatIds(layout).sort(), ['101', '111', '112', '201', '202']);
});

test('a row numbered low-to-high left to right is refused, not drawn mirrored', () => {
  assert.throws(() => snapshotToLayout({ auditoriumId: 1, seats: [seat('A1', 0, 0), seat('A2', 1, 0)] }), /high-to-low/);
});

test('formats from what a room is sold as', () => {
  assert.deepStrictEqual(roomFormats([
    { header: 'Premium Format', amenities: ['ScreenX', 'Reserved seating'], count: 3 },
    { header: '3D', amenities: ['ScreenX', 'Digital 3D'], count: 1 },
    { header: 'Standard', amenities: ['Reserved seating'], count: 1 }
  ]), { formats: ['ScreenX', 'ScreenX 3D', 'Standard'], name: 'ScreenX' });
  assert.deepStrictEqual(roomFormats([{ header: '3D', amenities: ['RealD 3D', 'Digital 3D'], count: 1 }, { header: 'Standard', amenities: [], count: 2 }]),
    { formats: ['Standard', 'RealD 3D'], name: undefined });
});

test('public/seat-layout.js has the layouts the snapshots build to', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'seat-layout.js'), 'utf8');
  assert.ok(src.includes(generatedBlock()), 'out of date: run node tools/fandango-seatmaps.js build');
});

test('every snapshot seat is on its generated map, and nothing else is', () => {
  const L = require('../lib/seatLayouts');
  const dir = path.join(__dirname, '..', 'tools', 'fandango-snapshots');
  const prefix = { AAXPV: 'alamo-new-mission', AAYUM: 'regal-stonestown' };
  Object.keys(prefix).forEach((tid) => {
    fs.readdirSync(path.join(dir, tid)).filter((f) => /^aud-/.test(f)).forEach((f) => {
      const snap = JSON.parse(fs.readFileSync(path.join(dir, tid, f), 'utf8'));
      const ids = L.seatIdsOnMap(`${prefix[tid]}-${snap.auditoriumId}`);
      assert.deepStrictEqual(Array.from(ids).sort(), snap.seats.map((s) => s.id).sort(), f);
    });
  });
});
