# Boards of older malzeit versions

Each version here left three files, made by that version's own app, not by today's code:

- `<version>.malzeit`: the board as that version saved it with Ctrl+S, unchanged.
- `<version>.storage.json`: what that version kept in the browser for the same board. `localStorage`
  holds the `malzeit.board` entry as written; `pictures` holds the records of the pictures'
  IndexedDB (database `malzeit`, store `pictures`, from 0.2.0), with the bytes as base64.
- `<version>.objects.json`: the objects that version's app had on the board when it saved, read
  through its `?test` hook.

`tests/old-versions.test.ts` opens each file and each kept board with today's code and compares
the objects with `<version>.objects.json`, carried through every change of the objects since
(`expectedObjects` in `old-versions.ts`). It also saves each board again, in today's format,
and expects the same objects and pictures back. `e2e/old-versions.spec.ts` opens them in the built app and checks that every object is
drawn where it should be.

| Version | Made from | Format | Objects on the board |
|---|---|---|---|
| 0.1.0 | tag `v0.1.0` | 1 | stroke, red line, rectangle, ellipse, arrow stuck to both, text, note, Mermaid diagram |
| 0.2.0 | tag `v0.2.0` | 2 | as 0.1.0, and an image with a name and a description |
| develop-09d7d29 | `develop` at `09d7d29`, 2026-12-20 | 3 | as 0.2.0, and a filled diamond with text |
| develop | the change of issue #33 before its merge into `develop`, 2026-12-20 | 4 | as develop-09d7d29, the stroke's points compact |
| develop-77 | the change of issue #77 before its merge into `develop`, 2026-12-20 | 5 | as develop, lines and arrows as connectors, and a blue elbow with a filled diamond and an outlined triangle and a curve with a filled circle and a bar |
| 0.3.1 | tag `v0.3.1` | 6 | as develop-77, a line with a control point, and a plain elbow |
| develop-119 | the change of issue #119 before its merge into `develop`, 2026-12-21 | 7 | as 0.3.1, the last elbow with its first segment moved up |
| develop-70 | the change of issues #70 and #78 before its merge into `develop`, 2026-12-21 | 8 | as develop-119, the text and the note grouped, the diagram locked, the red line brought to the front |
| develop-79 | the change of issue #79 before its merge into `develop`, 2026-12-21 | 9 | as develop-70, and the grid on with large squares |
| develop-80 | the change of issue #80 before its merge into `develop`, 2026-12-21 | 10 | as develop-79, and a frame with the name "Shapes" and small squares around the rectangle and the ellipse |
| develop-161 | the change of issue #161 before its merge into `develop`, 2026-12-22 | 12 | as develop-80, the frame with a layout grid of squares of 40, and the image in Crop, its picture moved a quarter of its width to the left |
| 0.6.0 | tag `v0.6.0` | 12 | as develop-161, and a rounded box 160 wide and 100 high without fill |
| 0.7.0 | tag `v0.7.0` | 13 | as 0.6.0, the rounded box a rectangle with a radius, the note with Markdown on |
| develop-152 | the change of issue #152 before its merge into `develop`, 2026-12-22 | 14 | as 0.7.0, the text and the diamond with Markdown on, a rectangle with a bold word and its text aligned left, and a text with a heading |
| develop-210 | the change of issue #210 before its merge into `develop`, 2026-12-22 | 15 | as develop-152, and a green arrow with a text at each end and a bold one on its line, slid towards its end |
| develop-218 | the change of issue #218 before its merge into `develop`, 2026-12-22 | 16 | as develop-210, and a decision and a person |
| develop-264 | the change of issue #264 before its merge into `develop`, 2026-12-23 | 17 | as develop-218, a violet rectangle with a see-through fill, and a dark note |
| develop-185 | the change of issue #185 before its merge into `develop`, 2026-12-23 | 18 | as develop-264, and a rectangle with a line of code that is cut off |
| develop-196 | the change of issue #196 before its merge into `develop`, 2026-12-23 | 18 | as develop-185, the diagram in the look Board |
| develop-301 | the change of issue #301 before its merge into `develop`, 2026-12-23 | 18 | as develop-185, all in the Sans font, and a handwritten text |
| develop-327 | the change of issue #327 before its merge into `develop`, 2026-12-24 | 19 | as develop-301, and a text with a width that wraps |
| develop-338 | the change of issue #338 before its merge into `develop`, 2026-12-24 | 19 | as develop-301, the diagram in the look Board, and an arrow to its place inside the rounded box |
| develop-329 | the change of issue #329 before its merge into `develop`, 2026-12-24 | 19 | as develop-301, and a frame in the frame "Shapes", brought to the front there |
| develop-324 | the change of issue #324 before its merge into `develop`, 2026-12-24 | 19 | as develop-338, a text with a width that wraps, a frame in the frame "Shapes", and a polygon with three corners |
| develop-277 | the change of issue #277 before its merge into `develop`, 2026-12-25 | 20 | as develop-324, the arrows after the curve with plain heads, which new ones no longer take over, and a light green rectangle without an outline |
| develop-162 | the change of issue #162 before its merge into `develop`, 2026-12-25 | 20 | as develop-324, the image at an angle of 30° |
| develop-348 | the change of issue #348 before its merge into `develop`, 2026-12-25 | 20 | as develop-277, and a stroke of the highlighter over the right part of the rectangle without an outline |
| develop-413 | the change of issues #413 and #414 before its merge into `develop`, 2026-12-25 | 20 | as develop-277, and an arc with flat ends |
| develop-279 | the change of issue #279 before its merge into `develop`, 2026-12-25 | 20 | as develop-348, the polygon at an angle of 45° and the text that wraps at 270° |
| develop-421 | the change of issue #421 before its merge into `develop`, 2026-12-25 | 20 | as develop-279, an arc with flat ends, and a semibold title with a letter spacing of 50% |
| develop-416 | the change of issue #416 before its merge into `develop`, 2026-12-25 | 20 | as develop-279, and an arc with flat ends, the group of the text and the note at 80%, and the rectangle without an outline at 70% |
| develop-418 | the change of issue #418 before its merge into `develop`, 2026-12-25 | 20 | as develop-279, an arc with flat ends, the title of develop-421, a polygon with a smooth corner, a raised rectangle and one with a custom shadow, both without an outline |
| develop-419 | the change of issue #419 before its merge into `develop`, 2026-12-25 | 20 | as develop-421 and develop-416, and the last corner of the polygon is smooth |
| develop-417 | the change of issue #417 before its merge into `develop`, 2026-12-25 | 20 | as develop-416, the title of develop-421, a rectangle with a linear gradient and an ellipse with a radial one, both without an outline |
| develop-532 | the change of issue #532 before its merge into `develop`, 2026-12-26 | 21 | without the objects that need a pick in a popup of the inspector, and a frame with a linear gradient and a dashed red outline |
| develop-527 | the change of issue #527 before its merge into `develop`, 2026-12-26 | 21 | without the objects that need a pick in a popup of the inspector, and a description with two tags |
| develop-340 | the change of issue #340 before its merge into `develop`, 2026-12-28 | 22 | as develop-532, the frame with the gradient and the dashed outline with its title hidden, and a description with two tags |
| develop-523 | the change of issue #523 before its merge into `develop`, 2026-12-28 | 22 | as develop-532, the description and tags of develop-527, and a rectangle with "12" aligned right |

All but the last thirty, made from 2026-12-21 to 2026-12-28, were made on 2026-12-20 in the Chromium of Playwright 1.66.1, at two screen pixels per page
pixel, with the script `make-fixtures.spec.ts` in this folder. It uses only Playwright and the `?test` hook, so it runs
against old versions as well, and skips what a version does not have (images before 0.2.0, the
shape chooser before develop, the connector chooser before develop-77), and gives what a later version added in the way that version has it. The picture is 48 × 32 pixels, drawn in the page, so the files
stay at a few KB.

## Making them for a version

From the root of a checkout, for a tag `v<version>` (here 0.2.0), in a folder outside the
repository:

```sh
git worktree add --detach /tmp/malzeit-0.2.0 v0.2.0
cd /tmp/malzeit-0.2.0/web
npm ci && npm run build
cp <checkout>/web/tests/fixtures/make-fixtures.spec.ts e2e/
MALZEIT_FIXTURE_OUT=<checkout>/web/tests/fixtures MALZEIT_FIXTURE_VERSION=0.2.0 \
  npx playwright test e2e/make-fixtures.spec.ts
cd <checkout> && git worktree remove --force /tmp/malzeit-0.2.0
```

`playwright.config.ts` of 0.1.0 and 0.2.0 has the port 8765 written in; change it in the temporary
checkout if another checkout runs its browser tests at the same time. Later versions take
`MALZEIT_E2E_PORT`. For the current code, build it, copy the script into `e2e/` for the run and
remove it afterwards.

Then add the version to `VERSIONS` in `old-versions.ts`. Keep the files of every older version:
they are what a change of the format has to read.

## When the objects change

- A new kind of object or property: add a step to `make-fixtures.spec.ts` that draws it, guarded
  so that older versions skip it, add a check of how it is drawn to `drawn()` in
  `e2e/old-versions.spec.ts`, and make the files of the version that has it.
- A change of how objects are held (a new format, a renamed field): add the step that turns the
  old objects into the new ones to `expectedObjects` in `old-versions.ts`. The fixtures stay as
  they are; they are the old format's files.
- At a release, make the files from the release's tag. The `develop` files can then go if the
  release wrote the same format, or stay, under their commit, if develop's format changed after
  they were made.
