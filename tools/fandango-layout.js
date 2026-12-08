// Fandango seat-map geometry -> a SEAT_LAYOUTS entry (public/seat-layout.js).
// Pure functions, no I/O: tools/fandango-seatmaps.js feeds it snapshots,
// and test/fandango-layout.test.js checks it.
//
// The row model draws each row as a run of equal-width slots, seat
// `count` down to 1 left to right, with blank slots from padStart (left
// edge), blankAfter (after a seat) and skip (a number that doesn't
// exist). So the job is to put every seat on one shared grid of columns:
//
// - Rows are the seat IDs' row part ("A" of "A14", "1" of Alamo's "113"),
//   ordered by y, smallest first. Every map seen so far has its screen at
//   the top (small y), as this app draws it.
// - Columns come from x. The seat pitch is the median gap between
//   neighbours in a row; x positions shared by two or more rows are the
//   room's grid lines, numbered left to right, a gap of about two pitches
//   or more leaving blank columns (an aisle) and anything less (a narrow
//   gap between recliner pairs) leaving none -- the same call the
//   hand-built Metreon maps make. A seat off the grid (wheelchair spaces
//   are often wider-spaced) goes to the nearest column, interpolated
//   between the grid lines either side, and never onto its neighbour's.
// - Numbers must fall left to right, as the renderer draws them. A room
//   numbered the other way throws rather than render mirrored.
//
// Seat IDs are kept exactly as Fandango gives them. Two styles exist:
// letter rows ("A14", AMC/Regal) and Alamo's all-digit row + two-digit
// seat ("113" is row 1, seat 13), which the layout marks with
// `numberDigits: 2` on the row. A seat ID that rebuilds differently from
// either style throws.

function parseSeatId(id) {
  let m = /^([A-Za-z]+)(\d+)$/.exec(id);
  if (m) return { row: m[1], number: Number(m[2]), digits: 0 };
  m = /^(\d+)(\d\d)$/.exec(id);
  if (m) return { row: m[1], number: Number(m[2]), digits: 2 };
  return null;
}

function seatIdOf(row, number, digits) {
  return row + (digits ? String(number).padStart(digits, '0') : String(number));
}

const median = (xs) => {
  const s = xs.slice().sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

const SPECIAL = { wheelchair: 'wc', companion: 'comp' };

function snapshotToLayout(snap, opts = {}) {
  const warnings = [];
  const seats = snap.seats.map((s) => {
    const p = parseSeatId(String(s.id));
    if (!p || seatIdOf(p.row, p.number, p.digits) !== String(s.id)) throw new Error(`seat id ${s.id} doesn't fit the row+number model`);
    if (s.type !== 'standard' && !SPECIAL[s.type]) warnings.push(`${s.id}: seat type "${s.type}" drawn as a plain seat`);
    return { ...p, id: String(s.id), type: s.type, cx: s.x + (s.width || 0) / 2, y: s.y };
  });
  if (!seats.length) throw new Error('no seats');

  // Rows, top (screen) to bottom.
  const byRow = new Map();
  seats.forEach((s) => { if (!byRow.has(s.row)) byRow.set(s.row, []); byRow.get(s.row).push(s); });
  const rows = Array.from(byRow, ([label, list]) => ({ label, seats: list.sort((a, b) => a.cx - b.cx), y: median(list.map((s) => s.y)) }));
  rows.sort((a, b) => a.y - b.y);
  rows.forEach((r) => {
    const digits = new Set(r.seats.map((s) => s.digits));
    if (digits.size > 1) throw new Error(`row ${r.label} mixes seat ID styles`);
    r.digits = r.seats[0].digits;
    for (let i = 1; i < r.seats.length; i++) {
      if (r.seats[i].number >= r.seats[i - 1].number) {
        throw new Error(`row ${r.label} isn't numbered high-to-low left to right (${r.seats[i - 1].id} then ${r.seats[i].id})`);
      }
    }
  });

  // Seat pitch: the usual gap between neighbours in a row.
  const gaps = [];
  rows.forEach((r) => { for (let i = 1; i < r.seats.length; i++) gaps.push(r.seats[i].cx - r.seats[i - 1].cx); });
  const pitch = median(gaps) || 1;

  // Grid lines: x positions (clustered) that two or more rows share.
  const sorted = seats.slice().sort((a, b) => a.cx - b.cx);
  const clusters = [];
  sorted.forEach((s) => {
    const c = clusters[clusters.length - 1];
    if (c && s.cx - c.sum / c.n < 0.3 * pitch) { c.sum += s.cx; c.n++; c.rows.add(s.row); } else clusters.push({ sum: s.cx, n: 1, rows: new Set([s.row]) });
  });
  let lines = clusters.filter((c) => c.rows.size >= 2 || rows.length < 2).map((c) => c.sum / c.n);
  if (lines.length < 2) lines = clusters.map((c) => c.sum / c.n);
  const lineCol = [0];
  for (let k = 1; k < lines.length; k++) lineCol.push(lineCol[k - 1] + Math.max(1, Math.round((lines[k] - lines[k - 1]) / pitch)));

  const colOf = (x) => {
    if (lines.length === 1) return Math.round((x - lines[0]) / pitch);
    if (x <= lines[0]) return Math.round(lineCol[0] - (lines[0] - x) / pitch);
    const last = lines.length - 1;
    if (x >= lines[last]) return Math.round(lineCol[last] + (x - lines[last]) / pitch);
    let k = 0;
    while (lines[k + 1] < x) k++;
    return Math.round(lineCol[k] + (x - lines[k]) / (lines[k + 1] - lines[k]) * (lineCol[k + 1] - lineCol[k]));
  };
  rows.forEach((r) => {
    let prev = -Infinity;
    r.seats.forEach((s) => {
      let c = colOf(s.cx);
      if (c <= prev) c = prev + 1;
      s.col = c;
      prev = c;
    });
  });
  const minCol = Math.min(...rows.map((r) => r.seats[0].col));

  // A noticeably bigger step between two rows than usual (a cross aisle,
  // or flat rows before a stadium section) gets gapAfter.
  const rowSteps = [];
  for (let i = 1; i < rows.length; i++) rowSteps.push(rows[i].y - rows[i - 1].y);
  const rowPitch = median(rowSteps);

  const outRows = rows.map((r, i) => {
    const count = r.seats[0].number;
    const present = new Set(r.seats.map((s) => s.number));
    const skip = [];
    for (let n = count; n >= 1; n--) if (!present.has(n)) skip.push(n);
    const blankAfter = {};
    let shift = 0;
    for (let j = 1; j < r.seats.length; j++) {
      const a = r.seats[j - 1];
      const b = r.seats[j];
      const missing = a.number - b.number - 1;
      const blanks = (b.col + shift) - a.col - 1 - missing;
      if (blanks > 0) blankAfter[a.number] = blanks;
      if (blanks < 0) {
        warnings.push(`row ${r.label}: skipped numbers between ${a.id} and ${b.id} push it ${-blanks} column(s) right`);
        shift -= blanks;
      }
      b.col += shift;
    }
    const special = {};
    r.seats.forEach((s) => { if (SPECIAL[s.type]) special[s.number] = SPECIAL[s.type]; });
    const row = { letter: r.label, count, special };
    if (r.digits) row.numberDigits = r.digits;
    const pad = r.seats[0].col - minCol;
    if (pad > 0) row.padStart = pad;
    if (Object.keys(blankAfter).length) row.blankAfter = blankAfter;
    if (skip.length) row.skip = skip;
    if (i < rows.length - 1 && rowPitch && rows[i + 1].y - r.y > 1.6 * rowPitch) row.gapAfter = true;
    return row;
  });

  const layout = { theater: opts.theater || snap.theaterName, auditorium: String(snap.auditoriumId) };
  if (opts.name) layout.name = opts.name;
  layout.formats = opts.formats && opts.formats.length ? opts.formats : ['Standard'];
  layout.rows = outRows;
  Object.defineProperty(layout, 'warnings', { value: warnings, enumerable: false });
  return layout;
}

// Every seat ID a layout produces, the way the app enumerates them.
function layoutSeatIds(layout) {
  const ids = [];
  layout.rows.forEach((row) => {
    for (let n = row.count; n >= 1; n--) {
      if (!(row.skip || []).includes(n)) ids.push(seatIdOf(row.letter, n, row.numberDigits || 0));
    }
  });
  return ids;
}

// What a room's showtimes are sold as -> its `formats` (most-sold first,
// the default) and a `name` when it's mostly a named premium format. `soldAs` is [{ header, amenities: [names], count }] from the
// showtimes payload.
const PREMIUM = ['IMAX', 'Dolby Cinema', '4DX', 'ScreenX', 'RPX'];
function formatOf({ header, amenities }) {
  const names = amenities || [];
  const has = (re) => names.some((a) => re.test(a));
  const premium = PREMIUM.find((p) => names.some((a) => a.toLowerCase() === p.toLowerCase()));
  const is3D = header === '3D' || has(/\b3D\b/);
  if (premium) return { format: is3D ? `${premium} 3D` : premium, premium };
  if (is3D) return { format: has(/^RealD 3D$/) ? 'RealD 3D' : '3D', premium: null };
  if (has(/^35mm film$/i)) return { format: '35mm Film', premium: null };
  if (has(/^HDR$/)) return { format: 'HDR', premium: null };
  return { format: 'Standard', premium: null };
}
function roomFormats(soldAs) {
  const counts = new Map();
  const premiumOf = new Map();
  soldAs.forEach((s) => {
    const f = formatOf(s);
    counts.set(f.format, (counts.get(f.format) || 0) + (s.count || 1));
    premiumOf.set(f.format, f.premium);
  });
  const formats = Array.from(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([f]) => f);
  // Named after its premium format when that's what it mostly shows (a
  // ScreenX room still plays the odd standard showing).
  const name = formats.length ? premiumOf.get(formats[0]) : null;
  return { formats: formats.length ? formats : ['Standard'], name: name || undefined };
}

const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

// The entry as source, in the same style as the hand-built ones (single-
// quoted keys and strings: server.js reads `formats` back out of the
// file text for passes).
function layoutSource(key, layout, meta = {}) {
  const rowSrc = (r) => {
    const parts = [`letter: ${q(r.letter)}`, `count: ${r.count}`];
    const sp = Object.keys(r.special).map(Number).sort((a, b) => b - a).map((n) => `${n}:${q(r.special[n])}`);
    parts.push(`special: {${sp.join(', ')}}`);
    if (r.numberDigits) parts.push(`numberDigits: ${r.numberDigits}`);
    if (r.padStart) parts.push(`padStart: ${r.padStart}`);
    if (r.blankAfter) {
      const b = Object.keys(r.blankAfter).map(Number).sort((a, c) => c - a).map((n) => `${n}: ${r.blankAfter[n]}`);
      parts.push(`blankAfter: {${b.join(', ')}}`);
    }
    if (r.skip) parts.push(`skip: [${r.skip.join(', ')}]`);
    if (r.gapAfter) parts.push('gapAfter: true');
    return `      { ${parts.join(', ')} },`;
  };
  const seatCount = layoutSeatIds(layout).length;
  const lines = [
    `  // ${layout.theater}, auditorium ${layout.auditorium}: ${seatCount} seats.` +
      (meta.theaterId ? ` From Fandango (${meta.theaterId}).` : ''),
    `  ${q(key)}: {`,
    `    theater: ${q(layout.theater)},`,
    `    auditorium: ${q(layout.auditorium)},`
  ];
  if (layout.name) lines.push(`    name: ${q(layout.name)},`);
  lines.push(`    formats: [${layout.formats.map(q).join(', ')}],`);
  lines.push('    rows: [');
  layout.rows.forEach((r) => lines.push(rowSrc(r)));
  lines.push('    ]');
  lines.push('  },');
  return lines.join('\n');
}

module.exports = { parseSeatId, seatIdOf, snapshotToLayout, layoutSeatIds, layoutSource, roomFormats, formatOf };
