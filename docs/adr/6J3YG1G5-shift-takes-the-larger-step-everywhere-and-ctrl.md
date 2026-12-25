# ADR-6J3YG1G5: Shift takes the larger step everywhere, and Ctrl leaves the stops

**Context.** With Shift held, a step got finer in the width control (0.1 instead of a stop) and larger in the colour picker and for the
arrow keys on the board (ten instead of one). Whoever had learnt Shift in one place got the opposite in the next (issue #450). In the
inspector's number fields Shift did nothing, as the browser steps by one whatever is held.

**Decision.** Stefan decided on 2026-12-25: Shift always means the larger step, and fine widths move to Ctrl (Command on macOS).

- Shift takes ten steps where a step is a unit, and two stops in the width control. The stops grow by a ratio, so two of them are about
  twice the width wherever one starts: 1, 2, 4, 8, 16.
- Where a control has fixed stops, Ctrl leaves them for a fine step, also with Shift held. This is what it does on the board, where it places
  without snapping. A control without stops has no finer step with Ctrl.
- The rule stands in the spec `keyboard-shortcuts`, and the controls point to it.
- It is about steps of a value. In a drag on the board Shift keeps to something regular, and PgUp and Shift+PgUp are two commands.

**Alternatives.** Shift finer where the steps are fixed stops and larger where they are units: nothing would have changed, but nobody
can see from a control which kind it has. No key for a fine width at all, since the field beside the track takes any number: a fine width
by hand and eye would be lost. Alt for fine steps: it is free in the controls, but means nothing like it elsewhere.

**Consequences.** Who is used to Shift for a fine width gets two stops, until the tooltip or the keyboard shortcuts say otherwise. A
control that reads Ctrl with the wheel has to keep the browser from zooming the page, also right beside the place that steps. On macOS the
system takes Control with an arrow key, so only Command works there. A new control with steps follows the rule.
