# ADR-6HRH9KN6: A board is always written in the newest file format

**Context.** ADR-6HPC35GD writes a board in the oldest format that holds it, so that a board
with nothing new still opens in malzeit 0.1.0 and 0.2.0: version 1 without images and with only
plain rectangles and ellipses, version 2 with images, version 3 otherwise. Files, clipboard
payloads and the browser's copy all follow that rule. From format version 4 strokes are compact
text (ADR-6HRH9JCS), which no older malzeit reads, and nearly every board has strokes.
ADR-6HPH4XF4 noted that the rule stops working and that the change of the format has to say what
replaces it.

**Decision.** Every board is written in the newest format version, in files, on the clipboard
and in the browser's storage, whatever it holds. Rectangles and ellipses are always written as
`shape` objects. Reading every older version stays, each with its step up to the newest: version
1 and 2 rectangles and ellipses become shapes, and the points of strokes before version 4 are
rounded to the tenth.

**Alternatives.** Keeping the rule with strokes needing version 4: boards without strokes still
open in 0.1.0 and 0.2.0, but that is a rare board, and every way of writing keeps two forms of
shapes and its tests. Keeping the rule and adding "Save for older malzeit", which writes version
3 with plain points: more interface for a rare case, since malzeit ships as one zip and a team
upgrades together.

**Consequences.** malzeit 0.1.0, 0.2.0 and a develop build of format 3 open no new file; they
say a newer malzeit wrote it. A browser that goes back to an older malzeit at the same address
does not get its kept board back. Writing has one form, and the code for the old forms of shapes
on the way out is gone. This amends ADR-6HPC35GD.
