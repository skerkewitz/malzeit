# ADR-6J3DSGBV: New objects take over the last pick, with a text size for each kind

**Context.** A setting picked in the inspector or the quick bar is, for most settings, also the one new objects start
with. Which ones was spread over several specs, and the text size did not fit in: there was one for everything, so a size
picked for a shape changed the text tool, while the next shape had 24 again. A pick in a pinned quick bar
counted for its own objects only (issue #392).

**Decision.** New objects take over the last pick of the colour, the width, the fill, the outline, the kind of shape,
the style of connectors, the font, Markdown or Plain, and the text size. Heads hold until Line or Arrow is chosen, which
sets them. The text size is remembered separately for texts, for shapes and for connectors; one picked for several kinds
together is remembered for each. Corners, text colour, alignment, text fit, the width of a text, the wrapping of code,
where an end stops and Keep proportions belong to the object they were set on. It makes no difference whether the
pick was made for a tool, for the selection or in a pinned quick bar. The rule is one function, `styleAfter` in
`web/src/engine/commands.ts`.

**Alternatives.** One text size for all kinds: a heading of 96 would make the next box and the next arrow 96 as well,
and the three start at different sizes for a reason. No text size for new shapes, as before: every box of a diagram in small
letters has to be changed by hand. Taking over everything: a single box aligned left or with fixed proportions
would change all that follow, mostly without being noticed.

**Consequences.** The inspector shows a text size for the shape and the connector tool. A new setting has to be put on one
side of the list, in `styleAfter` and in the `drawing-style` spec. The style is kept for the page visit only, as before.
