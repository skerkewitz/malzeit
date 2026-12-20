# ADR-6HRH9JCS: Pen strokes are stored as rounded steps in a compact string, in files, the browser and rooms

**Context.** ADR-6HPH4XF4 sets the board malzeit is built for: nine 4K screens full of
handwriting, about 4,000 objects and 700,000 pen points. Written as format 3 writes it, that
board is 25 MB. Pen strokes are over 95% of it, because each coordinate is a JSON number with up
to 17 digits. The browser keeps about 5 million characters for the own board and up to five
room copies together. A room is made with one request of at most 4 MB, and its board may grow
to 20 MB (server spec, "Limits on a room's board"). The record left the details to the change
that builds it (issue #33).

Measured on a generated dense screen, 300 strokes and 74,000 points, 2.77 MB in format 3:
rounded to a tenth of a canvas unit, 35%; as a start point and steps in tenths, a JSON list of
whole numbers, 17%; the same steps as text, 7%. In the benchmark of this change, whose
generated strokes have points 1 to 4 units apart, the text came to 10%: nine dense screens went
from 25 MB to 2.5 MB.

**Decision.**

- A stroke's points are rounded to a tenth of a canvas unit. One canvas unit is one CSS pixel at
  100%; a tenth is less than a screen pixel up to the largest zoom, 800%, on a screen of one
  device pixel per CSS pixel, and the smoothed curve hides it beyond.
- The first point is written whole and every other point as the step from the one before, each
  number in tenths. Each number is a signed variable-length number (zigzag) in the 64 characters
  of URL-safe base64, five bits a character, lowest first, the sixth bit set while more follow.
  The stroke's `points` property holds this text.
- The text is an opaque string inside the versioned JSON of ADR-6HK9Y5RS: the file stays JSON
  and every other property stays readable. Format version 4 holds strokes this way.
- In memory a stroke keeps its points as numbers, already on the tenth: the pen rounds them when
  the stroke ends, a move or resize rounds them again. Writing and reading the text gives the
  same numbers on every board.
- The browser's copy of a board and a room's messages carry strokes as the same text, in new
  objects, in a `set` of `points` and in the work in progress. The server keeps the text as it
  is and reads nothing in it; the patch rules of ADR-6HM0645P stay the same on both sides,
  `points` being one value like any other. Messages stay JSON, apart from the transport
  (ADR-6HPH4VR6). Browsers also read a list of numbers from a room, the form a browser of
  version 3 left on the board before a newer one joined and took it out (ADR-6HR66APX).

**Alternatives.** Rounding only, 35%: the target board stays at about 9 MB, beyond the browser.
Steps as a JSON list of whole numbers, 17%: readable, but the target board is 4 MB or more, which
leaves the browser almost no room for the copies of rooms and is as large as a room's request
limit. Compressing the whole file (gzip in `CompressionStream`): asynchronous where saving and
keeping are synchronous now, and a room's patches would need the same. Fewer points per stroke:
changes how strokes look, and ADR-6HPH4XF4 leaves it until a benchmark shows the need. Compact
strokes in files only, with lists on the wire: the target board could not be shared.

**Consequences.** The target board is about 2.5 MB as a file, in the browser and in the request
that makes a room. A stroke's points in a file can no longer be read by eye. Every coordinate of
a stroke is on the tenth, also after a move, so a stroke moves in steps of a tenth: invisible at
any zoom. Older files, clipboard payloads and kept boards are read with their points rounded on
the way in. A room of version 4 takes no browser of version 3, as for any new format version.
This amends ADR-6HK9Y5RS.
