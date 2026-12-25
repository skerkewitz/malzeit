# ADR-6J5CE1DV: A copied style is a set of attributes kept apart from the clipboard, and each object takes those it has

**Supersedes.** ADR-6HYAVKDV

**Context.** Making one object look like another took several clicks per object (issue #263). Objects of different
types share only some of their look: a shape has a fill, a connector has heads, both have a line colour and a line
style. The first record on this counted ten attributes; every new part of the look has added to them, and a record
cannot follow.

**Decision.** Copy style takes the attributes that make up the look of an object. The list is the one in
`web/src/engine/copiedStyle.ts`. Of several objects it takes what they agree on.

Paste style gives each object the attributes it has itself and leaves out the rest; a connector's dash and a shape's
outline style are one attribute. Defaults count, so "no head" removes a head.

What an object is, and how its text is read or placed, is no style and is not copied: the kind and meaning of a shape,
Keep proportions, which corners of a polygon are smooth, the Markdown switch, text alignment, text fit, and whether
long lines of code are cut off. A shape with a meaning keeps its corners, since others would take the meaning away.

The style is kept in the page until it is closed, outside the clipboard. The keys are Ctrl+Shift+C, Ctrl+Shift+V, and
Ctrl+Shift+Alt+V for choosing the parts.

**Alternatives.** The clipboard as the place: a copied object would be lost by copying a style, and the other way
round. Taking the style of the object picked first: nobody sees which one that is. Ctrl+Alt+C and Ctrl+Alt+V, as in
Figma: Ctrl+Alt is AltGr on Windows, which types letters on some keyboards. Choosing the parts when copying, as in
Figma: only when pasting is it known what the target can take.

**Consequences.** Over the board, Ctrl+Shift+C does not open the browser's developer tools (F12 does), and
Ctrl+Shift+V does not paste the clipboard; both work as usual in a text field. A copied style does not reach another
tab. Pasting does not change how new objects look. Whoever adds a property to the look of an object decides whether it
is a style attribute; if it is, it goes into the list and needs no record.
