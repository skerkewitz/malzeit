# ADR-6HYAVKDV: A copied style is a set of attributes kept apart from the clipboard, and each object takes those it has

**Context.** Making one object look like another took several clicks per object (issue #263). Objects of
different types share only some of their look: a shape has a fill, a connector has heads, both have a line
colour and a line style.

**Decision.** Copy style takes ten attributes: line colour, width, line style, the two heads, route, fill,
corners, text size and note colour. Of several objects it takes what they agree on. Paste style gives each
object the attributes it has itself and leaves out the rest; a connector's dash and a shape's outline style
are one attribute. Defaults count, so "no head" removes a head. The kind and meaning of a shape, Keep
proportions, Markdown, text alignment and text fit are not copied, and a shape with a meaning keeps its
corners, since others would take the meaning away. The style is kept in the page until it is closed, outside
the clipboard. The keys are Ctrl+Shift+C, Ctrl+Shift+V, and Ctrl+Shift+Alt+V for choosing the parts.

**Alternatives.** The clipboard as the place: a copied object would be lost by copying a style, and the
other way round. Taking the style of the object picked first: nobody sees which one that is. Ctrl+Alt+C and
Ctrl+Alt+V, as in Figma: Ctrl+Alt is AltGr on Windows, which types letters on some keyboards. Choosing the
parts when copying, as in Figma: only when pasting is it known what the target can take.

**Consequences.** Over the board, Ctrl+Shift+C does not open the browser's developer tools (F12 does), and
Ctrl+Shift+V does not paste the clipboard; both work as usual in a text field. A copied style does not reach
another tab. Pasting does not change how new objects look. A new style attribute has to be added to the list
in `copiedStyle.ts` to be copied.
