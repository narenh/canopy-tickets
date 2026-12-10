// Seat layouts for every auditorium this app knows about, keyed by a
// stable id that's what a showtime's `screen` field actually stores.
// A bare auditorium number isn't a safe key on its own -- "16" or "13"
// only means something within one specific theater, and more theaters
// are coming (AMC has more than one Metreon-like multiplex; other
// chains number their own auditoriums independently) -- so each entry
// carries its own `theater` and `auditorium` fields, and the key
// combines them (e.g. "amc-metreon-16") so two different theaters can
// each have their own "16" without colliding.
//
// Both the admin editor and the public seat picker load this file so
// they always agree on which seat IDs exist for a given showtime.
//
// Seat *identity* is just "row letter + number" (e.g. "F14"), and that's
// the only thing ever written into a showtime's stored seats. That means
// a layout is safe to correct later (row lengths, gaps, wheelchair/
// companion icon positions, adding more rows) without touching any
// already-saved showtime for that screen -- the one rule is: don't
// rename or renumber a seat ID that's already assigned to someone, or
// that assignment becomes orphaned (it'll still show up by ID, just
// won't line up with a seat on the redrawn map). Renaming a *key*
// (`amc-metreon-16` itself) is the same rule one level up -- don't, or
// every showtime already using that screen orphans the same way.
//
// A row can set `gapAfter: true` to add extra space below it before the
// next row, with no divider line -- used for stadium-style rooms that
// have a few rows of flat seating up front before the raised rows start
// (Dolby here: rows A-C are flat, D onward is stadium).
//
// A row can set `blankAfter: {seatNumber: n}` to render n blank,
// non-interactive slots right after that seat (i.e. to its right on the
// map, before the next-lower number) -- for gaps in the middle of a row,
// the way `padStart` handles one at its left edge. Auditorium 9's row H
// uses it.
//
// A row can also set `skip: [numbers]` for seat numbers that don't
// exist: each renders as one blank slot in its place, and no seat ID is
// created for it. Unlike blankAfter, the numbering around the gap jumps
// (Auditorium 9's row C goes C11, gap, C9).
//
// A row can set `numberDigits: 2` for chains whose seat IDs are all
// digits: the row's label followed by the seat number padded to that many
// digits. Alamo's "113" is row "1", seat 13 (`letter: '1'`); its seat 5
// is "105", not "15". Without it an ID is just letter + number ("F14").
// seatIdFor() below builds IDs either way, and splitSeatId() reads them
// back.
//
// `formats` lists the projection formats a showtime in that auditorium
// can be sold as -- the admin's Format dropdown shows only these once the
// screen is picked, and the first is the default. What's stored on the
// showtime is the string itself (e.g. "IMAX 70mm"), so renaming one
// follows the same rule as seat IDs: saved showtimes keep the old text.
//
// Where the entries come from: the 16 AMC Metreon ones are hand-built
// from screenshots of AMC's seat maps (each one's comment says how sure
// it is). Alamo New Mission (`alamo-new-mission-<n>`) and Regal
// Stonestown (`regal-stonestown-<n>`) are generated from Fandango's seat
// maps by tools/fandango-seatmaps.js, from the geometry snapshots in
// tools/fandango-snapshots/: they sit between the BEGIN/END GENERATED
// lines at the bottom, which `node tools/fandango-seatmaps.js build`
// rewrites -- edit the generator or the snapshots, not the block. The
// generator keeps Fandango's seat IDs exactly, so the rule above holds:
// a re-fetch that renumbers a seat needs the same care as a hand edit.
//
// To add another auditorium later: add another entry below, by hand, or
// for a theater Fandango sells, add it to THEATERS in the generator and
// fetch. The admin editor's screen picker is built from this object at
// load time (grouped by `theater`), so there's nothing else to wire up
// for the map itself (a new theater also needs its SEAT_THEATERS entry).
const SEAT_LAYOUTS = {
  // IMAX (Auditorium 16). Row A's count and row B's count (34, seat B34
  // is visible) are read directly off a close-up screenshot of the real
  // map. Rows C-N are NOT individually confirmed -- a wide shot of the
  // room showed every row behind A is visibly wider than A, so they're
  // set to match B's 34 as the best-supported guess, not a precise
  // count. Tighten any of this against AMC's real seat chart when
  // convenient -- it's all just data here, nothing else depends on
  // these numbers being exact. IMAX is a single stadium-style room --
  // no gapAfter needed.
  //
  // Wheelchair spots (A4, A26, N7/N8, N13/N14, N27/N28) are confirmed
  // against the real chart. Each gets a companion seat on either side
  // (e.g. A4's neighbors A3/A5) -- companion seats aren't wheelchair
  // spots themselves, just the seat you'd sit in next to one.
  'amc-metreon-16': {
    theater: 'AMC Metreon',
    auditorium: '16',
    name: 'IMAX',
    formats: ['IMAX with Laser', 'IMAX 70mm'],
    rows: [
      // Real seats stop at A29, but the physical room continues -- two
      // more seat-widths' worth of space exist where A30/A31 would be
      // before the wheelchair cluster starts. `padStart: 2` renders two
      // blank, non-interactive filler slots there (see buildSeatmap/
      // buildSeatGrid), so A29 sits exactly 2 columns in from the row's
      // left edge, same as every other row -- which is what actually
      // puts it under B32 (B34/B33/B32 being that row's own first 3
      // columns). Rows render flush-left (see .seatmap's align-items),
      // not centered, so this is the only thing establishing row A's
      // horizontal position -- no dependency on how any given browser
      // handles cross-axis centering.
      { letter: 'A', count: 29, special: {3:'comp', 4:'wc', 5:'comp', 25:'comp', 26:'wc', 27:'comp'}, padStart: 2 },
      { letter: 'B', count: 34, special: {} },
      { letter: 'C', count: 34, special: {} },
      { letter: 'D', count: 34, special: {} },
      { letter: 'E', count: 34, special: {} },
      { letter: 'F', count: 34, special: {} },
      { letter: 'G', count: 34, special: {} },
      { letter: 'H', count: 34, special: {} },
      { letter: 'J', count: 34, special: {} },
      { letter: 'K', count: 34, special: {} },
      { letter: 'L', count: 34, special: {} },
      { letter: 'M', count: 34, special: {} },
      {
        letter: 'N',
        count: 34,
        special: {
          6:'comp', 7:'wc', 8:'wc', 9:'comp',
          12:'comp', 13:'wc', 14:'wc', 15:'comp',
          26:'comp', 27:'wc', 28:'wc', 29:'comp'
        }
      },
    ]
  },

  // Dolby Cinema (Auditorium 13). Rows A (20), B (22), and C (18, with a
  // 4-seat wheelchair/companion cluster at positions 6-9) are read
  // directly off a labeled screenshot and should be accurate; C is
  // marked gapAfter since it's the last of the three flat rows before
  // the stadium section starts at D. Rows D-H (22 each, no specials)
  // are also direct reads. Row J (the back row) is a direct read off a
  // clearer screenshot than the one used originally: it's shorter than
  // D-H, not the same 22 -- it tops out at J16, not J22, because most of
  // what would be J15 down to J7 is wheelchair/companion space instead
  // of real seats (two 4-seat clusters plus one more single spot). Real
  // seats are J16 and J7 down to J1 -- 8 seats total, out of 16 slots.
  // AMC labels J7 a companion seat, but no wheelchair space it could go
  // with can be bought, so it's a regular seat here.
  // The very bottom edge of that screenshot is still slightly cropped,
  // so treat this as high-confidence but not 100% certain.
  // Alignment fix (re-measured column by column off the screenshot): the
  // room is 23 columns wide. D-G start at column 0; A starts 2 in, B/C/H/J
  // start 1 in; J has 6 empty columns between J8 and J7.
  'amc-metreon-13': {
    theater: 'AMC Metreon',
    auditorium: '13',
    name: 'Dolby Cinema',
    formats: ['Dolby Cinema'],
    rows: [
      { letter: 'A', count: 20, special: {}, padStart: 2 },
      { letter: 'B', count: 22, special: {}, padStart: 1 },
      { letter: 'C', count: 18, special: {6:'comp', 7:'wc', 8:'wc', 9:'comp'}, padStart: 1, gapAfter: true },
      { letter: 'D', count: 22, special: {} },
      { letter: 'E', count: 22, special: {} },
      { letter: 'F', count: 22, special: {} },
      { letter: 'G', count: 22, special: {} },
      { letter: 'H', count: 22, special: {}, padStart: 1 },
      { letter: 'J', count: 16, special: {8:'comp', 9:'wc', 10:'wc', 11:'comp', 12:'comp', 13:'wc', 14:'wc', 15:'comp'}, padStart: 1, blankAfter: {8: 6} },
    ]
  },

  // Auditorium 9. No `name`, so it's listed as plain "Auditorium 9".
  // Read off three overlapping screenshots of the real map, lined up by
  // the seats they share. The room is 18 columns wide (row B fills all
  // of them); every other row is placed on that same grid with
  // padStart/blankAfter/skip. Occupied seats show no number on AMC's
  // map, so their numbers are inferred from the labeled seats on either side in the same row -- rows D-G run 13 down
  // to 1 with no breaks, so e.g. D13-D5 are unambiguous.
  //
  // Row C is all wheelchair/companion spots with no labels on the map;
  // its numbers come from the host: numbered by column like D-G (13 down
  // to 1), with C10 and C5 not existing -- those are the two empty
  // columns. Wheelchair spots are C11, C9, C6, C4, C1; companion seats
  // C13, C12, C8, C7, C3, C2. Row H's H5 and H4 are split by three empty
  // columns, confirmed by H8/H3 being labeled.
  //
  // The narrow aisles between each pair of recliners aren't modeled,
  // same as the other rooms here.
  'amc-metreon-9': {
    theater: 'AMC Metreon',
    auditorium: '9',
    formats: ['Single Laser'],
    rows: [
      { letter: 'A', count: 14, special: {}, padStart: 2 },
      { letter: 'B', count: 18, special: {} },
      {
        letter: 'C',
        count: 13,
        padStart: 3,
        special: {
          13:'comp', 12:'comp', 11:'wc',
          9:'wc', 8:'comp', 7:'comp', 6:'wc',
          4:'wc', 3:'comp', 2:'comp', 1:'wc'
        },
        skip: [10, 5]
      },
      { letter: 'D', count: 13, special: {}, padStart: 3 },
      { letter: 'E', count: 13, special: {}, padStart: 3 },
      { letter: 'F', count: 13, special: {}, padStart: 3 },
      { letter: 'G', count: 13, special: {}, padStart: 3 },
      { letter: 'H', count: 10, special: {}, padStart: 3, blankAfter: {5: 3} },
    ]
  },

  // Auditorium 14. Read off three overlapping screenshots of the real
  // map, lined up by the seats they share. The room is 20 columns wide
  // (rows A and C-G fill all of them, numbered 20 down to 1); rows B, H
  // and J are placed on that same grid with padStart/blankAfter.
  //
  // Row B: B19-B14 and B4-B1 are labeled. The 10 columns between them
  // hold one empty column and 9 wheelchair/companion spots, which is
  // exactly B13-B5 -- so the empty column (between B12 and B11) takes no
  // number. Wheelchair spots B12, B11, B8, B7; companion seats B13, B10,
  // B9, B6, B5. Those numbers are inferred (AMC doesn't label them).
  //
  // Rows H and J start 5 columns in, under A15. H is a full run H15-H1
  // (H13 is labeled). J has J9 and J1 labeled, with 7 spots between
  // them and gaps of 4 columns (after J6) and 1 column (after J5): again
  // exactly J8-J2, so the gaps take no numbers. J4/J2 are companion
  // seats, J3 a wheelchair spot. Occupied seats show no number on AMC's
  // map, so theirs come from the labeled seats on either side.
  'amc-metreon-14': {
    theater: 'AMC Metreon',
    auditorium: '14',
    formats: ['Single Laser'],
    rows: [
      { letter: 'A', count: 20, special: {} },
      {
        letter: 'B',
        count: 19,
        special: {
          13:'comp', 12:'wc', 11:'wc', 10:'comp', 9:'comp',
          8:'wc', 7:'wc', 6:'comp', 5:'comp'
        },
        blankAfter: {12: 1}
      },
      { letter: 'C', count: 20, special: {} },
      { letter: 'D', count: 20, special: {} },
      { letter: 'E', count: 20, special: {} },
      { letter: 'F', count: 20, special: {} },
      { letter: 'G', count: 20, special: {} },
      { letter: 'H', count: 15, special: {}, padStart: 5 },
      { letter: 'J', count: 10, special: {4:'comp', 3:'wc', 2:'comp'}, padStart: 5, blankAfter: {6: 4, 5: 1} },
    ]
  },

  // Auditorium 4. Read off one screenshot of the real map. The room is
  // 10 columns wide (row A fills them; C-E are 8 wide, starting at A's
  // first column).
  //
  // Row B: B7, B6 and B1 are labeled. Between B6 and B1 there are 4
  // wheelchair/companion spots and one empty column, so B5-B2 fill the
  // spots and the empty column (after B4) takes no number. Companion
  // seats B5, B2; wheelchair spots B4, B3. Those numbers are inferred.
  // Row F is F4, F3, two empty columns, F2, F1, starting one column in.
  // Occupied seats show no number on AMC's map; theirs are inferred
  // from the sequence.
  'amc-metreon-4': {
    theater: 'AMC Metreon',
    auditorium: '4',
    formats: ['Single Laser'],
    rows: [
      { letter: 'A', count: 10, special: {} },
      { letter: 'B', count: 7, special: {5:'comp', 4:'wc', 3:'wc', 2:'comp'}, blankAfter: {4: 1} },
      { letter: 'C', count: 8, special: {} },
      { letter: 'D', count: 8, special: {} },
      { letter: 'E', count: 8, special: {} },
      { letter: 'F', count: 4, special: {}, padStart: 1, blankAfter: {3: 2} },
    ]
  },

  // Auditorium 5. Read off one screenshot of the real map. The room is
  // 11 columns wide: rows A and B are all wheelchair/companion spots
  // with no labels on the map, and rows C-G are 8 wide, starting two
  // columns in. Rows A/B numbers are NOT confirmed: they're numbered
  // 11 (or 7) down to 1 left to right, like the labeled rows, which
  // matches how the other rooms here run (row A of Auditorium 12 has
  // one more seat than the rows behind it, the same way).
  //
  // Row A: A11 is a wheelchair spot, A10-A1 companion seats. Row B sits
  // under A's 3rd-9th columns: B7/B6 and B3/B2 companion seats, B5/B4/B1
  // wheelchair spots. Row G has two empty columns between G5 and G4.
  'amc-metreon-5': {
    theater: 'AMC Metreon',
    auditorium: '5',
    formats: ['Single Laser', 'RealD 3D'],
    rows: [
      {
        letter: 'A',
        count: 11,
        special: {
          11:'wc', 10:'comp', 9:'comp', 8:'comp', 7:'comp', 6:'comp',
          5:'comp', 4:'comp', 3:'comp', 2:'comp', 1:'comp'
        }
      },
      {
        letter: 'B',
        count: 7,
        special: {7:'comp', 6:'comp', 5:'wc', 4:'wc', 3:'comp', 2:'comp', 1:'wc'},
        padStart: 2
      },
      { letter: 'C', count: 8, special: {}, padStart: 2 },
      { letter: 'D', count: 8, special: {}, padStart: 2 },
      { letter: 'E', count: 8, special: {}, padStart: 2 },
      { letter: 'F', count: 8, special: {}, padStart: 2 },
      { letter: 'G', count: 6, special: {}, padStart: 2, blankAfter: {5: 2} },
    ]
  },

  // Auditorium 12. Read off one screenshot of the real map. The room
  // is 21 columns wide (B runs the full width); row A starts one column
  // in, rows C-F are 20 wide from the left edge.
  //
  // Row B: B19-B14 and B5-B1 are labeled, and B1 sits one column past
  // where C1 ends. In between are 8 wheelchair/companion spots and two
  // empty columns (after B12 and after B8), which take no number, so
  // the spots are B13-B6. Those numbers are inferred.
  //
  // Row G: the map labels the two seats after G9 "HG8" and "HG7"; they
  // are treated as G8 and G7 here, which is what the sequence implies.
  // G3/G2/G1 are unlabeled companion, wheelchair, companion spots.
  'amc-metreon-12': {
    theater: 'AMC Metreon',
    auditorium: '12',
    formats: ['Single Laser', 'RealD 3D'],
    rows: [
      { letter: 'A', count: 19, special: {}, padStart: 1 },
      {
        letter: 'B',
        count: 19,
        special: {
          13:'comp', 12:'wc', 11:'wc', 10:'comp', 9:'comp',
          8:'wc', 7:'wc', 6:'comp'
        },
        blankAfter: {12: 1, 8: 1}
      },
      { letter: 'C', count: 20, special: {} },
      { letter: 'D', count: 20, special: {} },
      { letter: 'E', count: 20, special: {} },
      { letter: 'F', count: 20, special: {} },
      { letter: 'G', count: 16, special: {3:'comp', 2:'wc', 1:'comp'}, blankAfter: {7: 5} },
    ]
  },

  // Auditorium 15. Read off one screenshot of the real map. The room is
  // 23 columns wide: rows C-F are 22 wide from the left edge, while A,
  // B, H and J reach the 23rd column on the right (A starts one column
  // in; B1 sits one column past C1).
  //
  // Row B: B22-B16 and B7-B1 are labeled. Between them are 8
  // wheelchair/companion spots and one empty column (after B14), which
  // takes no number, so the spots are B15-B8. Those numbers are
  // inferred. Companion seats B15, B12, B11, B8; wheelchair spots B14,
  // B13, B10, B9.
  // Rows H and J sit under A8-A1. The room became PRIME in late 2026,
  // which cut H to H8-H1 and J to J8-J1 (checked on AMC 2026-12-09;
  // they used to be H12-H1 with H12/H11 apart, and J10-J1).
  'amc-metreon-15': {
    theater: 'AMC Metreon',
    auditorium: '15',
    name: 'PRIME',
    formats: ['PRIME'],
    rows: [
      { letter: 'A', count: 22, special: {}, padStart: 1 },
      {
        letter: 'B',
        count: 22,
        special: {
          15:'comp', 14:'wc', 13:'wc', 12:'comp', 11:'comp',
          10:'wc', 9:'wc', 8:'comp'
        },
        blankAfter: {14: 1}
      },
      { letter: 'C', count: 22, special: {} },
      { letter: 'D', count: 22, special: {} },
      { letter: 'E', count: 22, special: {} },
      { letter: 'F', count: 22, special: {} },
      { letter: 'G', count: 6, special: {}, padStart: 16 },
      { letter: 'H', count: 8, special: {}, padStart: 15 },
      { letter: 'J', count: 8, special: {}, padStart: 15 },
    ]
  },

  // Auditoriums 1, 3, 6, 7, 8, 10, 11. Read off the AMC seat-map
  // screenshots in the uploaded archive (one per auditorium).
  // Auditoriums 2 and 3 share the same shape.
  'amc-metreon-1': {
    theater: 'AMC Metreon',
    auditorium: '1',
    formats: ['Single Laser'],
    rows: [
      { letter: 'A', count: 11, special: {} },
      { letter: 'B', count: 8, special: {5:'comp', 4:'wc', 3:'wc', 2:'comp'}, padStart: 1 },
      { letter: 'C', count: 9, special: {}, padStart: 1 },
      { letter: 'D', count: 9, special: {}, padStart: 1 },
      { letter: 'E', count: 10, special: {} },
    ]
  },

  'amc-metreon-2': {
    theater: 'AMC Metreon',
    auditorium: '2',
    formats: ['Single Laser'],
    rows: [
      { letter: 'A', count: 12, special: {} },
      { letter: 'B', count: 7, special: {5:'comp', 4:'wc', 3:'wc', 2:'comp'}, padStart: 3 },
      { letter: 'C', count: 8, special: {}, padStart: 2 },
      { letter: 'D', count: 8, special: {}, padStart: 2 },
      { letter: 'E', count: 8, special: {}, padStart: 2 },
      { letter: 'F', count: 4, special: {}, padStart: 3, blankAfter: {3: 2} },
    ]
  },

  'amc-metreon-3': {
    theater: 'AMC Metreon',
    auditorium: '3',
    formats: ['Single Laser'],
    rows: [
      { letter: 'A', count: 12, special: {} },
      { letter: 'B', count: 7, special: {5:'comp', 4:'wc', 3:'wc', 2:'comp'}, padStart: 3 },
      { letter: 'C', count: 8, special: {}, padStart: 2 },
      { letter: 'D', count: 8, special: {}, padStart: 2 },
      { letter: 'E', count: 8, special: {}, padStart: 2 },
      { letter: 'F', count: 4, special: {}, padStart: 3, blankAfter: {3: 2} },
    ]
  },

  'amc-metreon-6': {
    theater: 'AMC Metreon',
    auditorium: '6',
    formats: ['Single Laser'],
    rows: [
      { letter: 'A', count: 14, special: {} },
      { letter: 'B', count: 8, special: {7:'wc', 6:'wc', 5:'comp', 4:'comp', 3:'wc', 2:'wc'}, padStart: 2 },
      { letter: 'C', count: 10, special: {}, padStart: 2 },
      { letter: 'D', count: 10, special: {}, padStart: 2 },
      { letter: 'E', count: 10, special: {}, padStart: 2 },
      { letter: 'F', count: 10, special: {}, padStart: 2 },
    ]
  },

  'amc-metreon-7': {
    theater: 'AMC Metreon',
    auditorium: '7',
    formats: ['Single Laser'],
    rows: [
      { letter: 'A', count: 16, special: {}, padStart: 1 },
      { letter: 'B', count: 17, special: {} },
      { letter: 'C', count: 11, padStart: 3, blankAfter: {9: 1, 5: 1},
        special: {11:'comp', 10:'comp', 9:'wc', 8:'wc', 7:'comp', 6:'comp', 5:'wc', 4:'wc', 3:'comp', 2:'comp', 1:'wc'} },
      { letter: 'D', count: 13, special: {}, padStart: 3 },
      { letter: 'E', count: 13, special: {}, padStart: 3 },
      { letter: 'F', count: 13, special: {}, padStart: 3 },
      { letter: 'G', count: 13, special: {}, padStart: 3 },
      { letter: 'H', count: 8, special: {}, padStart: 3, blankAfter: {6: 5} },
    ]
  },

  'amc-metreon-8': {
    theater: 'AMC Metreon',
    auditorium: '8',
    formats: ['Single Laser'],
    rows: [
      { letter: 'A', count: 14, special: {}, padStart: 2 },
      { letter: 'B', count: 18, special: {} },
      { letter: 'C', count: 12, padStart: 2, blankAfter: {10: 1, 6: 1},
        special: {12:'comp', 11:'comp', 10:'wc', 9:'wc', 8:'comp', 7:'comp', 6:'wc', 5:'wc', 4:'comp', 3:'comp', 2:'wc', 1:'comp'} },
      { letter: 'D', count: 13, special: {}, padStart: 3 },
      { letter: 'E', count: 13, special: {}, padStart: 3 },
      { letter: 'F', count: 13, special: {}, padStart: 3 },
      { letter: 'G', count: 13, special: {}, padStart: 3 },
      { letter: 'H', count: 6, special: {}, padStart: 3, blankAfter: {3: 4} },
    ]
  },

  'amc-metreon-10': {
    theater: 'AMC Metreon',
    auditorium: '10',
    formats: ['Single Laser', 'RealD 3D'],
    rows: [
      { letter: 'A', count: 14, special: {}, padStart: 2 },
      { letter: 'B', count: 18, special: {} },
      { letter: 'C', count: 12, padStart: 2, blankAfter: {10: 1, 6: 1},
        special: {12:'comp', 11:'comp', 10:'wc', 9:'wc', 8:'comp', 7:'comp', 6:'wc', 5:'wc', 4:'comp', 3:'comp', 2:'wc', 1:'comp'} },
      { letter: 'D', count: 13, special: {}, padStart: 3 },
      { letter: 'E', count: 13, special: {}, padStart: 3 },
      { letter: 'F', count: 13, special: {}, padStart: 3 },
      { letter: 'G', count: 13, special: {}, padStart: 3 },
      { letter: 'H', count: 10, special: {}, padStart: 4, blankAfter: {7: 3} },
    ]
  },

  'amc-metreon-11': {
    theater: 'AMC Metreon',
    auditorium: '11',
    name: 'ScreenX',
    formats: ['ScreenX', 'ScreenX 3D'],
    rows: [
      { letter: 'A', count: 14, special: {}, padStart: 2 },
      { letter: 'B', count: 18, special: {} },
      { letter: 'C', count: 12, padStart: 2, blankAfter: {9: 1, 5: 1},
        special: {12:'comp', 11:'comp', 10:'comp', 9:'wc', 8:'wc', 7:'comp', 6:'comp', 5:'wc', 4:'wc', 3:'comp', 2:'comp', 1:'wc'} },
      { letter: 'D', count: 14, special: {}, padStart: 2 },
      { letter: 'E', count: 14, special: {}, padStart: 2 },
      { letter: 'F', count: 14, special: {}, padStart: 2 },
      { letter: 'G', count: 14, special: {}, padStart: 2 },
      { letter: 'H', count: 12, special: {}, padStart: 2, blankAfter: {7: 2} },
    ]
  },

  // Alamo New Mission and Regal Stonestown, generated from Fandango's seat
  // maps: see tools/fandango-seatmaps.js, and the snapshots it builds from
  // in tools/fandango-snapshots/.
  // ---- BEGIN GENERATED by tools/fandango-seatmaps.js build: edit the snapshots or the generator, not this block ----
  // Alamo New Mission, auditorium 1: 262 seats. From Fandango (AAXPV).
  'alamo-new-mission-1': {
    theater: 'Alamo New Mission',
    auditorium: '1',
    formats: ['HDR', '35mm Film'],
    rows: [
      { letter: '1', count: 14, special: {}, numberDigits: 2, padStart: 12 },
      { letter: '2', count: 24, special: {}, numberDigits: 2, padStart: 6, blankAfter: {21: 1, 5: 1} },
      { letter: '3', count: 26, special: {}, numberDigits: 2, padStart: 5, blankAfter: {22: 1, 6: 1} },
      { letter: '4', count: 30, special: {}, numberDigits: 2, padStart: 3, blankAfter: {24: 1, 8: 1} },
      { letter: '5', count: 34, special: {}, numberDigits: 2, padStart: 1, blankAfter: {26: 1, 10: 1} },
      { letter: '6', count: 34, special: {}, numberDigits: 2, padStart: 1, blankAfter: {26: 1, 10: 1} },
      { letter: '7', count: 34, special: {}, numberDigits: 2, padStart: 1, blankAfter: {26: 1, 10: 1} },
      { letter: '8', count: 36, special: {}, numberDigits: 2, blankAfter: {27: 1, 11: 1} },
      { letter: '9', count: 30, special: {21:'wc', 18:'wc', 17:'wc', 14:'wc', 13:'wc', 10:'wc'}, numberDigits: 2, padStart: 1, blankAfter: {22: 2, 18: 1, 14: 1, 10: 2} },
    ]
  },
  // Alamo New Mission, auditorium 2: 32 seats. From Fandango (AAXPV).
  'alamo-new-mission-2': {
    theater: 'Alamo New Mission',
    auditorium: '2',
    formats: ['Standard'],
    rows: [
      { letter: '1', count: 12, special: {}, numberDigits: 2 },
      { letter: '2', count: 12, special: {}, numberDigits: 2 },
      { letter: '3', count: 8, special: {6:'wc', 5:'wc'}, numberDigits: 2, padStart: 1, blankAfter: {6: 1} },
    ]
  },
  // Alamo New Mission, auditorium 3: 41 seats. From Fandango (AAXPV).
  'alamo-new-mission-3': {
    theater: 'Alamo New Mission',
    auditorium: '3',
    formats: ['Standard'],
    rows: [
      { letter: '1', count: 13, special: {}, numberDigits: 2, padStart: 1 },
      { letter: '2', count: 14, special: {}, numberDigits: 2 },
      { letter: '3', count: 14, special: {8:'wc', 7:'wc'}, numberDigits: 2, blankAfter: {8: 1} },
    ]
  },
  // Alamo New Mission, auditorium 4: 32 seats. From Fandango (AAXPV).
  'alamo-new-mission-4': {
    theater: 'Alamo New Mission',
    auditorium: '4',
    formats: ['Standard'],
    rows: [
      { letter: '1', count: 12, special: {}, numberDigits: 2 },
      { letter: '2', count: 12, special: {}, numberDigits: 2 },
      { letter: '3', count: 8, special: {4:'wc', 3:'wc'}, numberDigits: 2, padStart: 2, blankAfter: {4: 1} },
    ]
  },
  // Alamo New Mission, auditorium 5: 83 seats. From Fandango (AAXPV).
  'alamo-new-mission-5': {
    theater: 'Alamo New Mission',
    auditorium: '5',
    formats: ['Standard'],
    rows: [
      { letter: '1', count: 18, special: {}, numberDigits: 2, padStart: 4 },
      { letter: '2', count: 23, special: {16:'wc', 15:'wc', 12:'wc', 11:'wc'}, numberDigits: 2, padStart: 1, blankAfter: {16: 1, 12: 1} },
      { letter: '3', count: 21, special: {}, numberDigits: 2, padStart: 1, blankAfter: {11: 4} },
      { letter: '4', count: 21, special: {}, numberDigits: 2, blankAfter: {12: 6} },
    ]
  },
  // Regal Stonestown, auditorium 1: 140 seats. From Fandango (AAYUM).
  'regal-stonestown-1': {
    theater: 'Regal Stonestown',
    auditorium: '1',
    name: '4DX',
    formats: ['4DX', '4DX 3D'],
    rows: [
      { letter: 'A', count: 16, special: {} },
      { letter: 'B', count: 16, special: {} },
      { letter: 'C', count: 12, special: {12:'wc', 11:'comp', 8:'comp', 7:'wc', 6:'wc', 5:'comp', 2:'comp', 1:'wc'}, padStart: 1, blankAfter: {8: 1, 2: 1} },
      { letter: 'D', count: 16, special: {} },
      { letter: 'E', count: 16, special: {} },
      { letter: 'F', count: 16, special: {} },
      { letter: 'G', count: 16, special: {} },
      { letter: 'H', count: 16, special: {} },
      { letter: 'I', count: 16, special: {} },
    ]
  },
  // Regal Stonestown, auditorium 2: 96 seats. From Fandango (AAYUM).
  'regal-stonestown-2': {
    theater: 'Regal Stonestown',
    auditorium: '2',
    formats: ['Standard'],
    rows: [
      { letter: 'A', count: 14, special: {} },
      { letter: 'B', count: 14, special: {} },
      { letter: 'C', count: 14, special: {} },
      { letter: 'D', count: 12, special: {10:'comp', 9:'wc', 8:'wc', 7:'comp', 6:'comp', 5:'wc', 4:'wc', 3:'comp'}, blankAfter: {9: 1, 4: 1} },
      { letter: 'E', count: 14, special: {} },
      { letter: 'F', count: 14, special: {} },
      { letter: 'G', count: 14, special: {} },
    ]
  },
  // Regal Stonestown, auditorium 3: 115 seats. From Fandango (AAYUM).
  'regal-stonestown-3': {
    theater: 'Regal Stonestown',
    auditorium: '3',
    formats: ['Standard'],
    rows: [
      { letter: 'A', count: 16, special: {} },
      { letter: 'B', count: 16, special: {} },
      { letter: 'C', count: 16, special: {} },
      { letter: 'D', count: 11, special: {9:'comp', 8:'wc', 7:'wc', 6:'comp', 5:'comp', 4:'wc', 3:'wc', 2:'comp'}, blankAfter: {7: 1, 4: 1, 3: 1} },
      { letter: 'E', count: 14, special: {} },
      { letter: 'F', count: 14, special: {} },
      { letter: 'G', count: 14, special: {} },
      { letter: 'H', count: 14, special: {} },
    ]
  },
  // Regal Stonestown, auditorium 4: 130 seats. From Fandango (AAYUM).
  'regal-stonestown-4': {
    theater: 'Regal Stonestown',
    auditorium: '4',
    formats: ['Standard'],
    rows: [
      { letter: 'A', count: 16, special: {} },
      { letter: 'B', count: 16, special: {} },
      { letter: 'C', count: 16, special: {} },
      { letter: 'D', count: 12, special: {10:'comp', 9:'wc', 8:'wc', 7:'comp', 6:'comp', 5:'wc', 4:'wc', 3:'comp'}, blankAfter: {9: 1, 5: 1} },
      { letter: 'E', count: 14, special: {} },
      { letter: 'F', count: 14, special: {} },
      { letter: 'G', count: 14, special: {} },
      { letter: 'H', count: 14, special: {} },
      { letter: 'I', count: 14, special: {} },
    ]
  },
  // Regal Stonestown, auditorium 5: 106 seats. From Fandango (AAYUM).
  'regal-stonestown-5': {
    theater: 'Regal Stonestown',
    auditorium: '5',
    formats: ['Standard'],
    rows: [
      { letter: 'A', count: 14, special: {} },
      { letter: 'B', count: 14, special: {} },
      { letter: 'C', count: 14, special: {} },
      { letter: 'D', count: 9, special: {9:'comp', 8:'wc', 7:'wc', 6:'comp', 5:'comp', 4:'wc', 3:'wc', 2:'comp'}, padStart: 3, blankAfter: {8: 1, 4: 1} },
      { letter: 'E', count: 11, special: {}, padStart: 3 },
      { letter: 'F', count: 11, special: {}, padStart: 3 },
      { letter: 'G', count: 11, special: {}, padStart: 3 },
      { letter: 'H', count: 11, special: {}, padStart: 3 },
      { letter: 'I', count: 11, special: {}, padStart: 3 },
    ]
  },
  // Regal Stonestown, auditorium 6: 129 seats. From Fandango (AAYUM).
  'regal-stonestown-6': {
    theater: 'Regal Stonestown',
    auditorium: '6',
    formats: ['Standard'],
    rows: [
      { letter: 'A', count: 16, special: {} },
      { letter: 'B', count: 16, special: {} },
      { letter: 'C', count: 16, special: {} },
      { letter: 'D', count: 11, special: {10:'comp', 9:'wc', 8:'wc', 7:'comp', 6:'comp', 5:'wc', 4:'wc', 3:'comp'}, padStart: 2, blankAfter: {10: 1, 8: 1, 5: 1} },
      { letter: 'E', count: 14, special: {}, padStart: 2 },
      { letter: 'F', count: 14, special: {}, padStart: 2 },
      { letter: 'G', count: 14, special: {}, padStart: 2 },
      { letter: 'H', count: 14, special: {}, padStart: 2 },
      { letter: 'I', count: 14, special: {}, padStart: 2 },
    ]
  },
  // Regal Stonestown, auditorium 7: 47 seats. From Fandango (AAYUM).
  'regal-stonestown-7': {
    theater: 'Regal Stonestown',
    auditorium: '7',
    formats: ['Standard'],
    rows: [
      { letter: 'A', count: 11, special: {} },
      { letter: 'B', count: 11, special: {} },
      { letter: 'C', count: 7, special: {6:'comp', 5:'wc', 4:'wc', 3:'comp'}, padStart: 2, blankAfter: {6: 1, 5: 1} },
      { letter: 'D', count: 9, special: {}, padStart: 2 },
      { letter: 'E', count: 9, special: {}, padStart: 2 },
    ]
  },
  // Regal Stonestown, auditorium 8: 47 seats. From Fandango (AAYUM).
  'regal-stonestown-8': {
    theater: 'Regal Stonestown',
    auditorium: '8',
    formats: ['Standard'],
    rows: [
      { letter: 'A', count: 11, special: {} },
      { letter: 'B', count: 11, special: {} },
      { letter: 'C', count: 7, special: {6:'comp', 5:'wc', 4:'wc', 3:'comp'}, blankAfter: {6: 1, 5: 1} },
      { letter: 'D', count: 9, special: {} },
      { letter: 'E', count: 9, special: {} },
    ]
  },
  // Regal Stonestown, auditorium 9: 204 seats. From Fandango (AAYUM).
  'regal-stonestown-9': {
    theater: 'Regal Stonestown',
    auditorium: '9',
    name: 'ScreenX',
    formats: ['ScreenX', 'ScreenX 3D', 'Standard'],
    rows: [
      { letter: 'A', count: 16, special: {} },
      { letter: 'B', count: 16, special: {} },
      { letter: 'C', count: 16, special: {} },
      { letter: 'D', count: 16, special: {} },
      { letter: 'E', count: 16, special: {} },
      { letter: 'F', count: 12, special: {12:'comp', 11:'wc', 10:'comp', 9:'comp', 8:'wc', 7:'wc', 6:'comp', 5:'comp', 4:'wc', 3:'wc', 2:'comp'}, blankAfter: {11: 1, 8: 1, 7: 1, 3: 1} },
      { letter: 'G', count: 16, special: {} },
      { letter: 'H', count: 16, special: {} },
      { letter: 'I', count: 16, special: {} },
      { letter: 'J', count: 16, special: {} },
      { letter: 'K', count: 16, special: {} },
      { letter: 'L', count: 16, special: {} },
      { letter: 'M', count: 16, special: {} },
    ]
  },
  // Regal Stonestown, auditorium 10: 215 seats. From Fandango (AAYUM).
  'regal-stonestown-10': {
    theater: 'Regal Stonestown',
    auditorium: '10',
    formats: ['Standard', 'RealD 3D'],
    rows: [
      { letter: 'A', count: 19, special: {} },
      { letter: 'B', count: 19, special: {} },
      { letter: 'C', count: 19, special: {} },
      { letter: 'D', count: 18, special: {} },
      { letter: 'E', count: 12, special: {12:'comp', 11:'wc', 10:'comp', 9:'comp', 8:'wc', 7:'wc', 6:'comp', 5:'comp', 4:'wc', 3:'wc', 2:'comp'}, padStart: 1, blankAfter: {12: 1, 9: 1, 8: 1, 3: 1} },
      { letter: 'F', count: 16, special: {}, padStart: 1 },
      { letter: 'G', count: 16, special: {}, padStart: 1 },
      { letter: 'H', count: 16, special: {}, padStart: 1 },
      { letter: 'I', count: 16, special: {}, padStart: 1 },
      { letter: 'J', count: 16, special: {}, padStart: 1 },
      { letter: 'K', count: 16, special: {}, padStart: 1 },
      { letter: 'L', count: 16, special: {}, padStart: 1 },
      { letter: 'M', count: 16, special: {}, padStart: 1 },
    ]
  },
  // Regal Stonestown, auditorium 11: 214 seats. From Fandango (AAYUM).
  'regal-stonestown-11': {
    theater: 'Regal Stonestown',
    auditorium: '11',
    formats: ['Standard'],
    rows: [
      { letter: 'A', count: 18, special: {} },
      { letter: 'B', count: 18, special: {} },
      { letter: 'C', count: 18, special: {} },
      { letter: 'D', count: 18, special: {} },
      { letter: 'E', count: 18, special: {} },
      { letter: 'F', count: 12, special: {12:'comp', 11:'wc', 10:'comp', 9:'comp', 8:'wc', 7:'wc', 6:'comp', 5:'comp', 4:'wc', 3:'wc', 2:'comp'}, padStart: 2, blankAfter: {11: 1, 9: 1, 7: 1, 4: 1} },
      { letter: 'G', count: 16, special: {}, padStart: 2 },
      { letter: 'H', count: 16, special: {}, padStart: 2 },
      { letter: 'I', count: 16, special: {}, padStart: 2 },
      { letter: 'J', count: 16, special: {}, padStart: 2 },
      { letter: 'K', count: 16, special: {}, padStart: 2 },
      { letter: 'L', count: 16, special: {}, padStart: 2 },
      { letter: 'M', count: 16, special: {}, padStart: 2 },
    ]
  },
  // Regal Stonestown, auditorium 12: 296 seats. From Fandango (AAYUM).
  'regal-stonestown-12': {
    theater: 'Regal Stonestown',
    auditorium: '12',
    name: 'RPX',
    formats: ['RPX'],
    rows: [
      { letter: 'A', count: 27, special: {} },
      { letter: 'B', count: 27, special: {} },
      { letter: 'C', count: 27, special: {} },
      { letter: 'D', count: 27, special: {} },
      { letter: 'E', count: 20, special: {15:'comp', 14:'wc', 13:'comp', 12:'comp', 11:'wc', 10:'wc', 9:'comp', 8:'comp', 7:'wc', 6:'wc', 5:'comp'}, padStart: 3, blankAfter: {14: 1, 11: 1, 8: 1, 6: 1} },
      { letter: 'F', count: 24, special: {}, padStart: 3 },
      { letter: 'G', count: 24, special: {}, padStart: 3 },
      { letter: 'H', count: 24, special: {}, padStart: 3 },
      { letter: 'I', count: 24, special: {}, padStart: 3 },
      { letter: 'J', count: 24, special: {}, padStart: 3 },
      { letter: 'K', count: 24, special: {}, padStart: 3 },
      { letter: 'L', count: 24, special: {}, padStart: 3 },
    ]
  },
  // ---- END GENERATED ----
};

// Where each theater is, keyed by the part of a screen key before its
// auditorium number ("amc-metreon" for "amc-metreon-16"): its name as
// friends see it (and the admin's Theater field starts as), its chain
// (AMC-only features -- A-List, AMC's passes -- check it), its address,
// and what a Wallet pass needs for Maps -- an Apple Maps place ID (from
// MapKit, MKMapItem.identifier; looked up by name and checked against the
// address) and coordinates. `timeZone` is the zone its showtimes' wall
// clock is in; server.js insists they all agree (see SHOWTIME_TIMEZONE).
const SEAT_THEATERS = {
  'amc-metreon': {
    name: 'AMC Metreon 16',
    chain: 'AMC',
    address: '135 4th St #3000, San Francisco, CA 94103',
    placeID: 'IEFA03AAF404DD9DA',
    latitude: 37.7843643,
    longitude: -122.4034055,
    timeZone: 'America/Los_Angeles'
  },
  'alamo-new-mission': {
    name: 'Alamo Drafthouse New Mission',
    chain: 'Alamo Drafthouse',
    address: '2550 Mission St, San Francisco, CA 94110',
    placeID: 'I93320E18F0316728',
    latitude: 37.7562307,
    longitude: -122.4190001,
    timeZone: 'America/Los_Angeles'
  },
  'regal-stonestown': {
    name: 'Regal Stonestown Galleria',
    chain: 'Regal',
    address: '3251 20th Ave, San Francisco, CA 94132',
    placeID: 'ID03FEE66D59B9EB9',
    latitude: 37.7290289,
    longitude: -122.4765769,
    timeZone: 'America/Los_Angeles'
  }
};

// The theater a screen key is in, or null for one this file doesn't know.
function theaterForScreen(screenId){
  const m = /^(.+)-\d+$/.exec(screenId || '');
  return (m && SEAT_THEATERS[m[1]]) || null;
}

// Kept in sync by hand with the same-named constant in server.js (a
// separate runtime that can't share this file) -- both should point at
// whichever screen "no screen picked yet" ought to mean.
const DEFAULT_SCREEN = 'amc-metreon-16';

function getSeatLayout(screenId){
  return (SEAT_LAYOUTS[screenId] || SEAT_LAYOUTS[DEFAULT_SCREEN]).rows;
}

// A seat's ID from its row and number: "F" + 14 is "F14"; with
// `numberDigits: 2`, "1" + 5 is "105" (see the comment at the top).
function seatIdFor(row, number){
  return row.letter + (row.numberDigits ? String(number).padStart(row.numberDigits, '0') : String(number));
}

// A seat ID's row and number: "F14" is row "F", 14; an all-digit ID is
// Alamo's row + two-digit seat, so "113" is row "1", 13 and "1205" row
// "12", 5. `digits` says which, so seatIdFor({letter: row, numberDigits:
// digits}, n) rebuilds the same style. null for anything else.
function splitSeatId(id){
  let m = /^([A-Za-z]+)(\d+)$/.exec(id || '');
  if (m) return { row: m[1], number: Number(m[2]), digits: 0 };
  m = /^(\d+)(\d\d)$/.exec(id || '');
  if (m) return { row: m[1], number: Number(m[2]), digits: 2 };
  return null;
}

// A plain .sort() on seat IDs compares them as strings, so e.g. "K10"
// sorts before "K9" (the character '1' is less than '9'). Splits each ID
// into its row letters and seat number and compares those separately
// instead: letters ascending (row A before row B, same as reading top to
// bottom), numbers *descending* within a row. That second part isn't a
// typo -- every seat map here numbers a row ascending left-to-right as
// seen *from the seat facing the screen* (so it's easy to find your seat
// walking in), which means the highest number is actually on the left
// and the lowest on the right when you look at the map printed on a page
// or screen (see buildSeatGrid()/buildSeatmap(), which render seat
// `row.count` down to `1` left-to-right, matching this). Sorting numbers
// descending makes a seat *list* read in that same left-to-right map
// order (K12, K11, ... K9) instead of the walking-in order.
//
// Alamo's all-digit IDs split the same way (see splitSeatId). Falls back
// to a plain string compare for anything else (there shouldn't be any, but better than
// throwing). Used by both admin.html and public.html wherever a list of
// seat IDs needs to display in seat-map order rather than alphabetical.
function compareSeatIds(a, b){
  const sa = splitSeatId(a);
  const sb = splitSeatId(b);
  if (!sa || !sb) return a < b ? -1 : (a > b ? 1 : 0);
  if (sa.row !== sb.row){
    // Numbered rows (Alamo's) in number order, so row 9 comes before 10.
    if (sa.digits && sb.digits) return Number(sa.row) - Number(sb.row);
    return sa.row < sb.row ? -1 : 1;
  }
  return sb.number - sa.number;
}
