# Design

## Context

See proposal.md. A connector's heads are two properties, `startHead` and `endHead` (ADR-6J5CE00R). A pick of a style goes
through `restyle` and then `styleAfter`, which makes it the style of new objects.

## Goals / Non-Goals

**Goals:** turn arrows round with one action. **Non-Goals:** swapping the ends themselves or their texts, a key.

## Decisions

**A command of its own, not a change of style.** A `StyleChanges` gives all connectors the same heads and is remembered for
the next one. `swapHeads` gives each its own two, swapped, as `label` puts a word on several, and the engine leaves the
style alone. It uses `reconnected`, so a head that goes is stored as "none", as after a pick in the menus.
**One condition for both places**, `canSwapHeads`: only connectors, and one with two different heads. So the button and the item
are there together.
**The inspector shows the button only where it is given an action**, which it is for a selection and not for the tool.

## Risks / Trade-offs

- [An elbow keeps more room for a wide head, so its computed way can shift by some pixels] → The same happens after a pick of the heads; its route and pulled segments stay.
