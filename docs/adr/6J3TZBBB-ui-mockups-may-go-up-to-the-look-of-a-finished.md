# ADR-6J3TZBBB: UI mockups may go up to the look of a finished product, and the advanced settings stay out of the way

**Context.** The vision spoke of sketching screens with low-fidelity pieces from a library and left everything beyond that
to tools such as Figma. Milestone 0.14.0 has several tickets for UI mockups, such as arcs, gradients and shadows, and they
need to know how far malzeit goes and where their settings belong (issue #412). Stefan decided the scope on 2026-12-24.

**Decision.** Most mockups will be wireframes. The upper limit is a screen that looks like a finished product. The measure is
the interface of the Waldorf Lector 2 vocoder plug-in: knobs with value rings, raised panels, sunken lists and displays,
meters and curves. malzeit offers as much of that as possible without making anybody deal with the more complicated
parts. Four rules follow for the controls:

- Defaults stay plain: a new shape has no gradient and no shadow.
- Advanced settings are only in the inspector, not in the quick bar, and add no button to the toolbar.
- Settings that belong to a choice appear once that choice is made, as Wrap and Cut off do for code.
- What has a place on the board, such as the end of an arc or the direction of a gradient, is dragged there, with the exact
  value in the inspector.

Clickable prototypes and hand-off to developers stay not planned. Components, variants and auto layout stay open and need
a brainstorm first (issue #99).

**Consequences.** `docs/vision.md` names the limit, `docs/ui-philosophy.md` has the rules, and `docs/missing-features.md` lists
what is planned for 0.14.0. The other tickets for UI mockups in that milestone follow the rules. Collapsing a section is no
longer the only way a setting is hidden: one that depends on a choice is not shown before the choice is made. malzeit
is still for sketches and quick ideas, but a mockup drawn in it may look finished, which widens what ADR-6HPH4XF4 says.
