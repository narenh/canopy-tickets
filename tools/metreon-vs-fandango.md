# Metreon seat maps vs Fandango

The Metreon entries in `public/seat-layout.js` were built from AMC's own
seat maps, and **AMC's site is the source of truth for them**. This file
only records where Fandango's seat map for AMC Metreon 16 (`AANEM`)
disagrees, as of 2026-12-08, so nobody has to rediscover it. Nothing here
has been changed in the app; don't "fix" a Metreon entry from Fandango
data. If something here turns out to matter, check AMC's map first.

Fandango's Metreon geometry is not committed, and Metreon (`AANEM`) is
left out of `THEATERS` in `tools/fandango-seatmaps.js` on purpose, so the
generator never writes Metreon entries.

## Seat IDs and seat types

| Auditorium | Here (from AMC) | Fandango |
|---|---|---|
| 9 | Rows D–G end at 13 | Rows D–G end at 14 (D14, E14, F14, G14) |
| 9 | Row C: companions C13, C12, C8, C7, C3, C2; wheelchair spaces C11, C9, C6, C4, C1 | Row C: companions C11, C10, C7, C6, C3, C2 (only those six); five wheelchair spaces as `WC<n>` |

Settled since:

- **9:** AMC's map (checked 2026-12-09) matches the entry here. Fandango's
  D14–G14 are phantom seats it always marks unavailable; its row C uses
  different numbers for the same physical seats.
- **13:** J7 is a regular seat (AMC labels it companion, but no wheelchair
  space next to it can be bought), so Fandango was right.
- **15:** the room became PRIME and lost H12–H9 and J10–J9; Fandango was
  right. Entry updated (rows H and J, format PRIME).

## Wheelchair spaces, every auditorium

Here they're named in their row (e.g. `B4`, `C9`). AMC/Fandango name them
`WC<n>` (e.g. `WC4`, `WC9`), in a row of their own. If AMC ever sells a
wheelchair space on a pass, its seat ID won't match the map, and the pass
import would skip it as "not on map".

## Positions only (no seat ID differences)

Fandango draws aisles and recliner-pair spacing that these maps don't
model, so most rooms show column offsets of a seat or two. The bigger ones:

- **2, 3:** rows B–E one column further right; row F's gap after F3 is
  7 wide instead of 2.
- **7, 9:** rows D–H one column further left.
- **14:** rows H and J two columns further right.
- **15 (before PRIME):** rows G, H and J were much further right (G starts 25 columns in
  instead of 16; H and J 22 instead of 9 and 13).

Auditoriums 1, 4, 5, 6, 8, 10, 11, 12 and 16 (IMAX) match apart from the
wheelchair naming and spacing. IMAX rows B–N are 34 wide on Fandango too.
