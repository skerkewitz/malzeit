# ADR-6HXBGJKS: The source editor keeps the browser's text box and draws colours and line numbers behind it, with Mermaid's language package

**Context.** The Mermaid source editor was a plain text box. It should show line numbers and
colours (issue #203), and later suggestions and explanations (issue #193), so one choice has to
carry both. A trial version of each option was built on version 0.8.0 and measured:

| | Text box with a layer | CodeMirror 6 | CodeMirror 6 with Mermaid's adapter |
|---|---|---|---|
| Added to the built app (3008 kB, 1109 kB gzip) | 668 kB, 206 kB gzip | 952 kB, 297 kB gzip | 1524 kB, 448 kB gzip |
| Release zip (1.19 MB) | 1.41 MB | 1.50 MB | 1.66 MB |
| 170 browser tests around diagrams and the inspector | all passed unchanged | 46 failed | not run |

All three use `@mermaid-js/language-service`, which Mermaid releases with each of its versions.
It reads a source with Mermaid's own parsers, colours a diagram inside another one, and delivers
completions and explanations. CodeMirror sets a `style` attribute on its text, which the
Content Security Policy (ADR-6HR8ZMTT) forbids, and that caused most of the failed tests; the
others read the editor as a text box, which it is not.

**Decision.** The editor window keeps the browser's text box. Its letters are transparent, and a
layer behind it draws the same text with colours, line numbers, and marks for the cursor's line and
the line Mermaid's error message names. What each word is comes from
`@mermaid-js/language-service`, in the same version as Mermaid. It loads when the editor opens,
and only the languages the source uses. A source of an unknown type is plain text with line
numbers.

The small source box in the inspector stays the plain text box it was. Suggestions (#193) are to
use the same package and a pop-up list of our own.

**Alternatives.** CodeMirror 6: it has a list for suggestions, folding and search, but it adds
half as much again, needs the policy loosened or worked around, and brings its own undo and its own
handling of screen readers and input methods in place of the browser's. Colour rules of our own:
a few kB, but malzeit would have to keep up with the syntax of more than thirty diagram types.
The same look in the inspector: its error message names a line too, but the box is narrow, and the
editor window is one click away.

**Consequences.** Undo, selecting, screen readers and input methods stay the browser's. The layer
and the text box must break lines at the same places, so everything that decides that is set for
both in one rule of `SourceField.svelte`, and a browser test checks it. The language package has
to move together with `mermaid`. The build also holds the package's table of Mermaid's settings
(265 kB, 46 kB gzip), which no page loads until #193 needs it. The text conflicts of ADR-6HVTBDXA are not
touched: that record leaves diagram sources out, and their last change wins as before. Mermaid's
licence and the notices it carries are in `LICENSE-mermaid`, in the repository and in the zip.
