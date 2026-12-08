// public/seat-layout.js, for the server. That file is written for the
// browser (plain globals, no module system), so it's run once in a VM
// context here and its globals read out: the server and both pages then
// agree on every layout and every seat ID by construction.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SEAT_LAYOUT_SRC = fs.readFileSync(path.join(__dirname, '..', 'public', 'seat-layout.js'), 'utf8');
const exported = vm.runInNewContext(`${SEAT_LAYOUT_SRC}
;({ SEAT_LAYOUTS, SEAT_THEATERS, DEFAULT_SCREEN, seatIdFor, splitSeatId, compareSeatIds, theaterForScreen })`);

// Every seat ID on a screen's map, or null for a screen with no map.
function seatIdsOnMap(screen) {
  const layout = exported.SEAT_LAYOUTS[screen];
  if (!layout) return null;
  const ids = new Set();
  layout.rows.forEach((row) => {
    for (let i = 1; i <= row.count; i++) {
      if (!(row.skip || []).includes(i)) ids.add(exported.seatIdFor(row, i));
    }
  });
  return ids;
}

// The wall-clock zone every showtime's date and time are in. A showtime
// stores only a date and a time, so the zone comes from its theater; and
// while every theater here is in San Francisco, one zone serves all of
// them. A theater elsewhere stops the server here rather than quietly
// putting its showtimes hours off: showtimes would then need their own
// zone (from theaterForScreen(screen).timeZone) wherever a date and time
// become an instant.
const zones = new Set(Object.values(exported.SEAT_THEATERS).map((t) => t.timeZone));
if (zones.size !== 1) throw new Error(`theaters in more than one time zone (${Array.from(zones).join(', ')}): showtimes need per-theater zones first`);
const SHOWTIME_TIMEZONE = Array.from(zones)[0];

// The theater a showtime is at, from its screen; a showtime with no
// screen, or one this file doesn't know, is at DEFAULT_SCREEN's theater,
// the same fallback getSeatLayout() makes for its map.
function theaterOfShowtime(showtime) {
  return exported.theaterForScreen(showtime && showtime.screen) || exported.theaterForScreen(exported.DEFAULT_SCREEN);
}

// Every screen key must belong to a theater, or its passes would have no
// address.
Object.keys(exported.SEAT_LAYOUTS).forEach((key) => {
  if (!exported.theaterForScreen(key)) throw new Error(`screen ${key} has no SEAT_THEATERS entry`);
});

module.exports = { SEAT_LAYOUT_SRC, ...exported, seatIdsOnMap, SHOWTIME_TIMEZONE, theaterOfShowtime };
