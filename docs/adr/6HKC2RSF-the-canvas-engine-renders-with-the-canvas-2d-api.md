# ADR-6HKC2RSF: The canvas engine renders with the Canvas 2D API

**Context.** The canvas engine is plain TypeScript (ADR-6HK9Y68F) and draws vector objects
(ADR-6HK9Y5RS). The first thing malzeit has to get right is how drawing with a mouse feels,
which depends on how quickly a stroke appears under the pointer. The board has to stay fast to
pan and zoom with thousands of strokes on it. The choice came up in the OpenSpec change
`add-drawing-thin-slice`.

**Decision.** The engine draws on HTML canvas elements with the 2D context. Strokes are
traced as paths and redrawn from their points whenever the view changes, so they stay sharp
at every zoom. A live canvas on top holds the stroke being drawn and is redrawn on its own,
so the finished strokes are not redrawn on every mouse event.

**Alternatives.** SVG elements in the DOM, one per object: hit testing and SVG export would
come almost for free, but panning and zooming a large board means updating thousands of DOM
nodes, and the browser decides when they are painted, which makes input lag harder to
control. WebGL: the fastest for very large boards, but smooth wide lines with round joins
would have to be built by hand, and nothing in the first version needs that speed.

**Consequences.** The engine decides what is drawn and when. Hit testing (selecting, erasing)
has to be written in the engine, because a canvas does not know which object a pixel belongs
to. SVG export has to be produced from the objects. A full redraw of the scene on every view
change is fine at the first version's size; larger boards may need caching or culling later.
