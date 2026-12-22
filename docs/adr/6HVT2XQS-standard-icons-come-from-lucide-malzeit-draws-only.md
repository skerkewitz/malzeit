# ADR-6HVT2XQS: Standard icons come from Lucide, malzeit draws only its own

**Context.** The icons in `web/src/ui/icons.ts` were drawn by hand, one feature at a time, and
did not quite match each other. Two of them, the arrowheads of `undo` and `redo`, were already
the same paths as Lucide's, without Lucide's licence in the repository. Each new control needs
an icon, and drawing one each time is slow and drifts further from the rest. Nothing may be
loaded from outside at run time (ADR-6HK9Y204), so whatever set is used has to be copied into
the app. Issue #165 compared three free sets on 2026-12-22: Feather (287 icons, last release
May 2024, MIT), Lucide (2,524 icons, December 2026, ISC with MIT for the icons it took from
Feather) and Untitled UI Icons (about 1,180, its own terms, which forbid redistributing the
icons). Of 15 icons a whiteboard needs, such as lasso, eraser, frame, sticky note and magnet,
Lucide has all and Feather one. Stefan looked at the old and the Lucide icons side by side at
40 and 16 pixels.

**Decision.**

- The standard icons come from Lucide. Only the icons malzeit uses are copied into `icons.ts`,
  each as one string of path data with its Lucide name in a comment, and the Lucide version is
  noted at the top of the file. There is no npm dependency on Lucide.
  `dev/lucide_icon.py` turns an SVG of the lucide-static package into such a line, converting
  rect, circle, ellipse, line, polyline and polygon into path data, so `Icon.svelte` keeps
  drawing one path per icon and adding an icon stays one line.
- Lucide's licence text, with the part for the Feather icons, is `LICENSE-lucide` at the root
  of the repository and goes into the release zip.
- malzeit draws its own icon only where Lucide has none for the thing (recognition, Mermaid,
  the line styles, the connector heads and routes, the rounded box), or where Lucide's icon
  does not do the job: `rect` and `ellipse` are wide like the shapes people draw, Lucide's
  `arrow` is noticeably smaller than the others, and its icons for centring and distributing
  get crowded at 16 pixels.
- All icons are drawn with strokes 2 wide, Lucide's width (1.8 before). malzeit's own are drawn
  to match: large on the 24 x 24 grid, with rounded corners. 16 pixels stays the default size.
- `front` and `back` use Lucide's arrows to a line, which match `forward` and `backward`.

**Alternatives.**

- Keep drawing every icon by hand. It costs time with every feature and leaves the set
  uneven.
- Feather. It is Lucide's origin and looks the same, but it has not been released since 2024
  and lacks most of the icons a whiteboard needs.
- Untitled UI Icons. Their terms do not allow a repository and a release zip under the MIT
  licence to carry them.
- Lucide as an npm dependency (`lucide-svelte`). The build would bundle only the icons used,
  but every icon would follow the package's updates, and Dependabot would bring them in
  without anyone looking at them.
- Let `Icon.svelte` draw Lucide's elements as they are. Copying would be one step shorter, but
  every icon would become a list of elements instead of one string, and our own icons and
  those added by other pull requests would have to change form with them.

**Consequences.** A new control takes its icon from Lucide, in the version named in
`icons.ts`, and `docs/ui-philosophy.md` says so. Moving to a newer Lucide means running the
script again for the icons in use and looking at the result. The paths in `icons.ts` are
Lucide's converted, so they can be compared with Lucide's SVG only after the same conversion.
