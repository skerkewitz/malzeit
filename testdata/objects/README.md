# Cases for the objects of a board

What an object may hold is written twice: in the app, in `web/src/engine/objects/`, and for the
tool of a coding agent in `agent/malzeit-room/objects.json` with `objects.py` beside it. The files
here hold cases that both are tested with, so that a difference shows as a failing test.

- `agent/tests/test_objects.py` runs them against the tool's check. It also asks that every property
  `objects.json` lists is in one of the drawable objects.
- `web/tests/object-cases.test.ts` runs them against the app's (`readStored`), and compares the
  words, colours, limits and version of `objects.json` with the app's own.

Each file but `about.json` is a list of cases, `{"name": what it shows, "object": the object}`:

| File | Holds |
|---|---|
| `drawable.json` | Objects malzeit draws, and keeps with every property they have. Properties at their default are left out, because the app leaves them out too |
| `undrawable.json` | Objects malzeit does not draw, each with one thing wrong |
| `unknown.json` | Objects with a property malzeit does not know, named in `unknown`. The app draws them without it; the tool refuses them, so that a misspelt property is noticed |

`about.json` has cases for the entry of a board's description and tags, which is no object: `{"name", "entry", "taken": whether malzeit
takes it from outside}`. `web/tests/about.test.ts` and `agent/tests/test_about.py` run them.

A change of what an object can hold changes `objects.json` and adds its cases here.
