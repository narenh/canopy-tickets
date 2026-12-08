// public/seat-layout.js, for the server. That file is written for the
// browser (plain globals, no module system), so it's run once in a VM
// context here and its globals read out: the server and both pages then
// agree on every layout and every seat ID by construction.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SEAT_LAYOUT_SRC = fs.readFileSync(path.join(__dirname, '..', 'public', 'seat-layout.js'), 'utf8');
const exported = vm.runInNewContext(`${SEAT_LAYOUT_SRC}
;({ SEAT_LAYOUTS, DEFAULT_SCREEN, seatIdFor, splitSeatId, compareSeatIds })`);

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

module.exports = { SEAT_LAYOUT_SRC, ...exported, seatIdsOnMap };
