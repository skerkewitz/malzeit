# ADR-6J451XDN: Weights are words, letter spacing is a share of the text size, and joined scripts have none

**Context.** Section titles in user interfaces are often set wide and in a medium or semibold weight (issue #421). The
app lays text out in five places that have to agree: the board, the field while writing, a PNG, an SVG and the coding
agent's estimate (ADR-6J145SFH). Browsers count the room after the last letter of a line to its width and centre with it.
On a canvas Chromium leaves the letters of Arabic joined, and Firefox pulls them apart. Safari before 18.4 and Firefox
before 115 have no `letterSpacing` on a canvas at all.

**Decision.** Texts and shapes have two more properties, part of format 20 and left out at their default. `weight` is
`medium` or `semibold`, drawn at 500 and 600, which the bundled fonts hold already (ADR-6J02RJ9Y). It holds for all of the
text but what is bold: bold words, headings and the header of a table stay at 700. `letterSpacing` is a share of the text
size from -0.05 to 0.5. It lies between two letters and never after the last one of a line, and code has none.

A text that has a letter of a joined script (Arabic, Syriac, Mandaic, N'Ko, Mongolian, Phags-pa, Hanifi Rohingya or Adlam)
is drawn without letter spacing as a whole. Where the browser's canvas has no `letterSpacing`, every text is. Both are
decided in one place, `faceOf` in `text.ts`; the object keeps its value.

**Alternatives.** Weights as numbers: they invite 450 or 900, which the controls could not show and the fonts do not have.
A spacing in board units: it would have to change with every change of the text size. No spacing for the joined words
alone: the field has one letter spacing for all it holds, a line with two directions cannot be cut into words without
changing their order, and browsers differ in what they do by themselves. Letters drawn one by one where the canvas cannot
space them: much more code, without kerning, for browsers that get fewer.

**Consequences.** A text in Latin letters with one Arabic word in it loses its spacing. In an old browser a spaced text
is narrower than its author sees it, and its lines can break elsewhere. An SVG is wrong by half the room of a letter in a
viewer that does not count the room after the last one. The agent's tool takes the widths of the two weights as a share of
the way from regular to bold, one number for each font, which is right to 3 thousandths of the text size.
