# Architecture decision records

Decisions taken for this project, oldest first. Each record is a file of its own in `docs/adr/`,
named by its ID and the start of its title, and states the context, the decision, the
alternatives weighed where there were any, and what follows from it. To change a decision, add a
new record that supersedes or amends the old one instead of editing it, and change the status of
the old one in this table. The status of a record is kept here only, so that an old record need
not be edited when a later one changes it.

A record's ID is 8 characters of Crockford's Base32, the digits and the capital letters without
I, L, O and U: 6 for the moment it was made, in seconds since 2020-01-01 00:00 UTC, and 2 for a
hash of its title. Records are cited by ID, as `ADR-<ID>`. The IDs sort by time, and so does this
table; the date of a row is the day of its ID in UTC. Records written on different branches at
the same time do not collide.

`python3 dev/new_adr.py "Title"` makes the ID, the file and the row. `python3 dev/check_adr.py`
checks that the table and the files agree and that every record cited exists.

| ID | Decision | Status | Date |
|---|---|---|---|
| ADR-6HK9XVY0 | [Decisions are recorded as ADRs with IDs made from the time and the title](adr/6HK9XVY0-decisions-are-recorded-as-adrs-with-ids-made-from.md) | Accepted | 2026-12-18 |
| ADR-6HK9XYQS | [Workflow skills come from the sker-project package, pinned in apm.yml](adr/6HK9XYQS-workflow-skills-come-from-the-sker-project-package.md) | Accepted | 2026-12-18 |
| ADR-6HK9Y0TY | [What malzeit does is specified in OpenSpec, and changes go through OpenSpec change proposals](adr/6HK9Y0TY-what-malzeit-does-is-specified-in-openspec-and.md) | Accepted; amended by ADR-6HPH4WQX | 2026-12-18 |
| ADR-6HK9Y1XX | [malzeit ships as a release zip whose server is Python with the standard library only](adr/6HK9Y1XX-malzeit-ships-as-a-release-zip-whose-server-is.md) | Accepted | 2026-12-18 |
| ADR-6HK9Y204 | [malzeit makes no requests to external services at run time](adr/6HK9Y204-malzeit-makes-no-requests-to-external-services-at.md) | Accepted; amended by ADR-6HTEJJTC | 2026-12-18 |
| ADR-6HK9Y3J5 | [Rooms are joined through an unguessable link and a screen name, without accounts](adr/6HK9Y3J5-rooms-are-joined-through-an-unguessable-link-and-a.md) | Accepted | 2026-12-18 |
| ADR-6HK9Y421 | [One person at a time drives the board, and control is handed over](adr/6HK9Y421-one-person-at-a-time-drives-the-board-and-control.md) | Superseded; superseded by ADR-6HM0645P | 2026-12-18 |
| ADR-6HK9Y5RS | [The board is made of vector objects and saved as a JSON file](adr/6HK9Y5RS-the-board-is-made-of-vector-objects-and-saved-as-a.md) | Accepted; amended by ADR-6HNT3ZTP, ADR-6HPC35GD, ADR-6HRH9JCS, ADR-6HRP3AY2, ADR-6HTF8BQ9, ADR-6HVQ4379 | 2026-12-18 |
| ADR-6HK9Y68F | [The browser app is TypeScript built with Vite, with Svelte for the UI and plain TypeScript for the canvas](adr/6HK9Y68F-the-browser-app-is-typescript-built-with-vite-with.md) | Accepted | 2026-12-18 |
| ADR-6HK9Y7A7 | [Live updates start with Server-Sent Events and POST behind a transport interface](adr/6HK9Y7A7-live-updates-start-with-server-sent-events-and.md) | Superseded; superseded by ADR-6HPH4VR6 | 2026-12-18 |
| ADR-6HKAXG55 | [Feature branches are squash-merged into main until the first release, then into develop](adr/6HKAXG55-feature-branches-are-squash-merged-into-main-until.md) | Accepted | 2026-12-18 |
| ADR-6HKC2RSF | [The canvas engine renders with the Canvas 2D API](adr/6HKC2RSF-the-canvas-engine-renders-with-the-canvas-2d-api.md) | Accepted | 2026-12-18 |
| ADR-6HKP79KV | [Boards are saved as files through the browser and kept in its local storage](adr/6HKP79KV-boards-are-saved-as-files-through-the-browser-and.md) | Accepted; amended by ADR-6HM066BZ | 2026-12-18 |
| ADR-6HKVVH0Q | [Selection attributes are edited in an inspector beside the board, long text in a window-modal editor](adr/6HKVVH0Q-selection-attributes-are-edited-in-an-inspector.md) | Accepted; amended by ADR-6HP8KHFY, ADR-6HZZE9HR | 2026-12-19 |
| ADR-6HKVVHXA | [Mermaid diagrams are drawn in the browser by the bundled Mermaid from their source](adr/6HKVVHXA-mermaid-diagrams-are-drawn-in-the-browser-by-the.md) | Accepted; amended by ADR-6J002XBZ | 2026-12-19 |
| ADR-6HM0645P | [Everyone in a room draws at the same time, and the server orders the changes](adr/6HM0645P-everyone-in-a-room-draws-at-the-same-time-and-the.md) | Accepted; supersedes ADR-6HK9Y421; amended by ADR-6HR66APX, ADR-6HVTBDXA, ADR-6HX080GS | 2026-12-19 |
| ADR-6HM066BZ | [A room's board lives in the server's memory while the server runs](adr/6HM066BZ-a-room-s-board-lives-in-the-server-s-memory-while.md) | Accepted; amends ADR-6HKP79KV; amended by ADR-6HPJB6KJ | 2026-12-19 |
| ADR-6HNT3ZTP | [Images are bitmap objects whose pictures are stored once by their hash](adr/6HNT3ZTP-images-are-bitmap-objects-whose-pictures-are.md) | Accepted; amends ADR-6HK9Y5RS | 2026-12-19 |
| ADR-6HP8KHFY | [The controls sit around the board by how often they are used, with a quick bar at the selection](adr/6HP8KHFY-the-controls-sit-around-the-board-by-how-often.md) | Accepted; amends ADR-6HKVVH0Q | 2026-12-19 |
| ADR-6HPC35GD | [Shapes are one object type with a kind, saved in the oldest format that holds the board](adr/6HPC35GD-shapes-are-one-object-type-with-a-kind-saved-in.md) | Accepted; amends ADR-6HK9Y5RS; amended by ADR-6HRH9KN6, ADR-6HVT8MTV, ADR-6HXYHFKM, ADR-6HYD84K8 | 2026-12-19 |
| ADR-6HPH4VR6 | [Live updates stay on Server-Sent Events and POST until they are measured to be a problem](adr/6HPH4VR6-live-updates-stay-on-server-sent-events-and-post.md) | Accepted; supersedes ADR-6HK9Y7A7 | 2026-12-20 |
| ADR-6HPH4WQX | [A general rule is specified once, in its own spec, for every object type](adr/6HPH4WQX-a-general-rule-is-specified-once-in-its-own-spec.md) | Accepted; amends ADR-6HK9Y0TY; amended by ADR-6HXKRWZZ | 2026-12-20 |
| ADR-6HPH4XF4 | [malzeit is for sketches, and a board is built to hold nine full 4K screens](adr/6HPH4XF4-malzeit-is-for-sketches-and-a-board-is-built-to.md) | Accepted; amended by ADR-6J3TZBBB | 2026-12-20 |
| ADR-6HPJB6KJ | [malzeit runs on a laptop or on a shared server, and empty rooms expire](adr/6HPJB6KJ-malzeit-runs-on-a-laptop-or-on-a-shared-server-and.md) | Accepted; amends ADR-6HM066BZ; amended by ADR-6HRNAGTC, ADR-6J34Q7W0 | 2026-12-20 |
| ADR-6HR66APX | [A room takes no browser that draws an older file format than the room has seen](adr/6HR66APX-a-room-takes-no-browser-that-draws-an-older-file.md) | Accepted; amends ADR-6HM0645P | 2026-12-20 |
| ADR-6HR7N7Y5 | [The server answers only to known host names and refuses changes from pages of other origins](adr/6HR7N7Y5-the-server-answers-only-to-known-host-names-and.md) | Accepted | 2026-12-20 |
| ADR-6HR8ZMTT | [The browser enforces a Content Security Policy that allows only the app's own origin](adr/6HR8ZMTT-the-browser-enforces-a-content-security-policy.md) | Accepted | 2026-12-20 |
| ADR-6HRH9JCS | [Pen strokes are stored as rounded steps in a compact string, in files, the browser and rooms](adr/6HRH9JCS-pen-strokes-are-stored-as-rounded-steps-in-a.md) | Accepted; amends ADR-6HK9Y5RS | 2026-12-20 |
| ADR-6HRH9KN6 | [A board is always written in the newest file format](adr/6HRH9KN6-a-board-is-always-written-in-the-newest-file.md) | Accepted; amends ADR-6HPC35GD | 2026-12-20 |
| ADR-6HRMMRE9 | [A relationship between objects is a property of the dependent object, and what follows from it is derived on every board](adr/6HRMMRE9-a-relationship-between-objects-is-a-property-of.md) | Accepted | 2026-12-20 |
| ADR-6HRNAGTC | [A room nobody has joined yet is kept for a minute, and rooms nobody joined give way first](adr/6HRNAGTC-a-room-nobody-has-joined-yet-is-kept-for-a-minute.md) | Accepted; amends ADR-6HPJB6KJ | 2026-12-20 |
| ADR-6HRP3AY2 | [A connector is one object whose look is optional properties, and its curve is one bend distance](adr/6HRP3AY2-a-connector-is-one-object-whose-look-is-optional.md) | Accepted; amends ADR-6HK9Y5RS; amended by ADR-6HRZN130, ADR-6HS6GHSY | 2026-12-20 |
| ADR-6HRZN130 | [A connector holds a list of control points stored relative to its ends](adr/6HRZN130-a-connector-holds-a-list-of-control-points-stored.md) | Accepted; amends ADR-6HRP3AY2; amended by ADR-6HS6GHSY | 2026-12-20 |
| ADR-6HS5H89Y | [The build is stamped into the app at build time, and the open info page shows only the build and the limits](adr/6HS5H89Y-the-build-is-stamped-into-the-app-at-build-time.md) | Accepted | 2026-12-21 |
| ADR-6HS6GHSY | [An elbow keeps the segments a user moved as places relative to its ends](adr/6HS6GHSY-an-elbow-keeps-the-segments-a-user-moved-as-places.md) | Accepted; amends ADR-6HRP3AY2, ADR-6HRZN130 | 2026-12-21 |
| ADR-6HTEJJTC | [Short links from is.gd are the one request to an outside service, and only when the server is started for it](adr/6HTEJJTC-short-links-from-is-gd-are-the-one-request-to-an.md) | Accepted; amends ADR-6HK9Y204 | 2026-12-21 |
| ADR-6HTF8BQ9 | [Groups are lists of ids on their members, the drawing order is an optional key, and a lock is a guard of the browser](adr/6HTF8BQ9-groups-are-lists-of-ids-on-their-members-the.md) | Accepted; amends ADR-6HK9Y5RS | 2026-12-21 |
| ADR-6HTW09ZS | [A board has one grid for everybody](adr/6HTW09ZS-a-board-has-one-grid-for-everybody.md) | Accepted; amended by ADR-6HVTVPFS | 2026-12-21 |
| ADR-6HV0BV6Y | [Each type of object is described once, in a file of its own](adr/6HV0BV6Y-each-type-of-object-is-described-once-in-a-file-of.md) | Accepted | 2026-12-21 |
| ADR-6HV1C5HJ | [A frame lies below everything else and holds what is put down in it](adr/6HV1C5HJ-a-frame-lies-below-everything-else-and-holds-what.md) | Accepted; amended by ADR-6J0YKWCT | 2026-12-21 |
| ADR-6HVQ4379 | [Images store their mode and a crop relative to the box (format 12)](adr/6HVQ4379-images-store-their-mode-and-a-crop-relative-to-the.md) | Accepted; amends ADR-6HK9Y5RS | 2026-12-22 |
| ADR-6HVT2XQS | [Standard icons come from Lucide, malzeit draws only its own](adr/6HVT2XQS-standard-icons-come-from-lucide-malzeit-draws-only.md) | Accepted | 2026-12-22 |
| ADR-6HVT8MTV | [Rounded boxes are rectangles with a corner radius](adr/6HVT8MTV-rounded-boxes-are-rectangles-with-a-corner-radius.md) | Accepted; amends ADR-6HPC35GD | 2026-12-22 |
| ADR-6HVTBDXA | [A text changed by two writers is noticed and the second writer chooses, without CRDT or locks](adr/6HVTBDXA-a-text-changed-by-two-writers-is-noticed-and-the.md) | Accepted; amends ADR-6HM0645P; amended by ADR-6HX080GS | 2026-12-22 |
| ADR-6HVTVPFS | [A new board starts with the grid on](adr/6HVTVPFS-a-new-board-starts-with-the-grid-on.md) | Accepted; amends ADR-6HTW09ZS | 2026-12-22 |
| ADR-6HVWHX3F | [Keep proportions is one optional property of shapes, images and notes](adr/6HVWHX3F-keep-proportions-is-one-optional-property-of.md) | Accepted | 2026-12-22 |
| ADR-6HVXRQRS | [Formatted text is parsed into blocks and spans and laid out in lines of runs, with a Markdown reader written here](adr/6HVXRQRS-formatted-text-is-parsed-into-blocks-and-spans-and.md) | Accepted; amended by ADR-6HZYVT2K | 2026-12-22 |
| ADR-6HVZZK1N | [Writing keys edit a text field through the browser's insertText command, so each is one undo step of the field](adr/6HVZZK1N-writing-keys-edit-a-text-field-through-the-browser.md) | Accepted | 2026-12-22 |
| ADR-6HWPPGJK | [Links open only http, https and mailto addresses, on Ctrl+click or Cmd+click](adr/6HWPPGJK-links-open-only-http-https-and-mailto-addresses-on.md) | Accepted | 2026-12-22 |
| ADR-6HWXVPPZ | [Shapes and texts read Markdown by a switch, and a shape's text is centred or aligned left](adr/6HWXVPPZ-shapes-and-texts-read-markdown-by-a-switch-and-a.md) | Accepted | 2026-12-22 |
| ADR-6HX080GS | [A tick on a checklist box is a Ctrl+click and changes one line, not the whole text](adr/6HX080GS-a-tick-on-a-checklist-box-is-a-ctrl-click-and.md) | Accepted; amends ADR-6HM0645P, ADR-6HVTBDXA; amended by ADR-6HXAY505 | 2026-12-22 |
| ADR-6HX1JT4X | [A UI editor for a Mermaid diagram is a layer over its drawing that edits the source](adr/6HX1JT4X-a-ui-editor-for-a-mermaid-diagram-is-a-layer-over.md) | Accepted; amends ADR-6HKVVHXA | 2026-12-22 |
| ADR-6HX9EB3K | [A Mermaid flowchart is edited as shapes and connectors and converted both ways, without an editor of its own](adr/6HX9EB3K-a-mermaid-flowchart-is-edited-as-shapes-and.md) | Accepted; amends ADR-6HX1JT4X | 2026-12-22 |
| ADR-6HXAY505 | [Boxes in shapes and text objects are ticked as in notes, by one search under the pointer](adr/6HXAY505-boxes-in-shapes-and-text-objects-are-ticked-as-in.md) | Accepted; amends ADR-6HX080GS; amended by ADR-6HXBF8E1 | 2026-12-22 |
| ADR-6HXBF8E1 | [Connectors carry three texts, each a property, placed from the line and in a gap of it](adr/6HXBF8E1-connectors-carry-three-texts-each-a-property.md) | Accepted; amends ADR-6HXAY505; amended by ADR-6J37YK5G | 2026-12-22 |
| ADR-6HXBGJKS | [The source editor keeps the browser's text box and draws colours and line numbers behind it, with Mermaid's language package](adr/6HXBGJKS-the-source-editor-keeps-the-browser-s-text-box-and.md) | Accepted | 2026-12-22 |
| ADR-6HXCGJQ8 | [A mind map name is typed in Markdown, and only bold, italic and code format it](adr/6HXCGJQ8-a-mind-map-name-is-typed-in-markdown-and-only-bold.md) | Accepted | 2026-12-22 |
| ADR-6HXDHHVG | [Arrows get their meaning from seven words offered in the tool's row, not beside the arrow](adr/6HXDHHVG-arrows-get-their-meaning-from-seven-words-offered.md) | Accepted; amended by ADR-6HZZWB72 | 2026-12-22 |
| ADR-6HXKRWZZ | [The list of specs for a new object type is kept in openspec/config.yaml](adr/6HXKRWZZ-the-list-of-specs-for-a-new-object-type-is-kept-in.md) | Accepted; amends ADR-6HPH4WQX | 2026-12-22 |
| ADR-6HXW913W | [Every object has four connection points computed from its outline, and ends of connectors snap to them](adr/6HXW913W-every-object-has-four-connection-points-computed.md) | Accepted; amended by ADR-6HY9VH73, ADR-6J0Y2S6V, ADR-6J34SAMD | 2026-12-22 |
| ADR-6HXYHFKM | [A shape keeps its meaning beside its form, and the meaning counts only while the form is its own](adr/6HXYHFKM-a-shape-keeps-its-meaning-beside-its-form-and-the.md) | Accepted; amends ADR-6HPC35GD | 2026-12-22 |
| ADR-6HXZYKRE | [A legend is made once from the board and is then an ordinary group](adr/6HXZYKRE-a-legend-is-made-once-from-the-board-and-is-then.md) | Accepted | 2026-12-22 |
| ADR-6HY9VH73 | [Ends of connectors also snap to the centre of an object, and heads just touch its outline](adr/6HY9VH73-ends-of-connectors-also-snap-to-the-centre-of-an.md) | Accepted; amends ADR-6HXW913W; amended by ADR-6J0Y2S6V | 2026-12-22 |
| ADR-6HYAVKDV | [A copied style is a set of attributes kept apart from the clipboard, and each object takes those it has](adr/6HYAVKDV-a-copied-style-is-a-set-of-attributes-kept-apart.md) | Accepted; amended by ADR-6J002XBZ | 2026-12-22 |
| ADR-6HYD84K8 | [The eight flowchart shapes with Mermaid brackets of their own are kinds of shape in the core](adr/6HYD84K8-the-eight-flowchart-shapes-with-mermaid-brackets.md) | Accepted; amends ADR-6HPC35GD | 2026-12-23 |
| ADR-6HYDBT6B | [Ends of connectors stick to a frame only at its edge and its name, and always lie on the edge](adr/6HYDBT6B-ends-of-connectors-stick-to-a-frame-only-at-its.md) | Accepted; amended by ADR-6J34SAMD | 2026-12-23 |
| ADR-6HYDD9RB | [Objects hold any colour as a hex value of their own, and the palette is only a choice](adr/6HYDD9RB-objects-hold-any-colour-as-a-hex-value-of-their.md) | Accepted | 2026-12-23 |
| ADR-6HYG7N48 | [A coding agent joins a room from outside through a command-line tool, and malzeit holds no AI](adr/6HYG7N48-a-coding-agent-joins-a-room-from-outside-through-a.md) | Accepted; amended by ADR-6HZYZN9P, ADR-6J3ZCCPQ | 2026-12-23 |
| ADR-6HYG7NQ4 | [An agent in a room is marked by its name, which ends in (AI)](adr/6HYG7NQ4-an-agent-in-a-room-is-marked-by-its-name-which.md) | Accepted | 2026-12-23 |
| ADR-6HYG7NTD | [What an object can hold is also written as data for the agent's tool, and tests keep it the same as the app](adr/6HYG7NTD-what-an-object-can-hold-is-also-written-as-data.md) | Accepted | 2026-12-23 |
| ADR-6HYGAVFX | [Shapes become a Mermaid flowchart beside them, and only what Mermaid can hold goes along](adr/6HYGAVFX-shapes-become-a-mermaid-flowchart-beside-them-and.md) | Accepted | 2026-12-23 |
| ADR-6HYGENM0 | [A converted flowchart keeps Mermaid's places and turns and stands beside its diagram, selected and not grouped](adr/6HYGENM0-a-converted-flowchart-keeps-mermaid-s-places-and.md) | Accepted; amended by ADR-6HZFWS02, ADR-6J0YKWCT | 2026-12-23 |
| ADR-6HYKMZSK | [The board's palette is an entry with one property per colour](adr/6HYKMZSK-the-board-s-palette-is-an-entry-with-one-property.md) | Accepted | 2026-12-23 |
| ADR-6HZFWS02 | [A shape's text follows its outline until it is given a colour of its own](adr/6HZFWS02-a-shape-s-text-follows-its-outline-until-it-is.md) | Accepted; amends ADR-6HYGENM0 | 2026-12-23 |
| ADR-6HZYVT2K | [A Markdown block can span several typed lines, and a layout has panels behind its lines](adr/6HZYVT2K-a-markdown-block-can-span-several-typed-lines-and.md) | Accepted; amends ADR-6HVXRQRS | 2026-12-23 |
| ADR-6HZYZN9P | [An agent sees a picture of the board that an open tab in the room draws, asked and answered through the room's messages](adr/6HZYZN9P-an-agent-sees-a-picture-of-the-board-that-an-open.md) | Accepted; amends ADR-6HYG7N48; amended by ADR-6J3ZCCPQ | 2026-12-23 |
| ADR-6HZZ24D6 | [Long lines of code wrap, unless their object says that they are cut off](adr/6HZZ24D6-long-lines-of-code-wrap-unless-their-object-says.md) | Accepted; amended by ADR-6J0Y5C5V | 2026-12-23 |
| ADR-6HZZE9HR | [The Mermaid source editor is a panel beside a usable page, and the engine asks it for typed text before it ends the edit](adr/6HZZE9HR-the-mermaid-source-editor-is-a-panel-beside-a.md) | Accepted; amends ADR-6HKVVH0Q | 2026-12-23 |
| ADR-6HZZWB72 | [A tool goes back to Select after one use, unless the lock in the toolbar keeps it](adr/6HZZWB72-a-tool-goes-back-to-select-after-one-use-unless.md) | Accepted; amends ADR-6HXDHHVG | 2026-12-23 |
| ADR-6J002XBZ | [A diagram has a look as a property of the object, and Board is the look of new ones](adr/6J002XBZ-a-diagram-has-a-look-as-a-property-of-the-object.md) | Accepted; amends ADR-6HKVVHXA, ADR-6HYAVKDV | 2026-12-23 |
| ADR-6J02G2WY | [Code is coloured by a small tokenizer of our own, on a background of its own](adr/6J02G2WY-code-is-coloured-by-a-small-tokenizer-of-our-own.md) | Accepted | 2026-12-23 |
| ADR-6J02JGMT | [A table's lines run across all its columns, and its text shrinks before a word breaks](adr/6J02JGMT-a-table-s-lines-run-across-all-its-columns-and-its.md) | Accepted | 2026-12-23 |
| ADR-6J02RJ9Y | [New text is set in one of four fonts malzeit brings along](adr/6J02RJ9Y-new-text-is-set-in-one-of-four-fonts-malzeit.md) | Accepted | 2026-12-23 |
| ADR-6J0Y2C07 | [The names an agent gives its objects stay in its tool](adr/6J0Y2C07-the-names-an-agent-gives-its-objects-stay-in-its.md) | Accepted | 2026-12-23 |
| ADR-6J0Y2S6V | [The end of a connector can say that it ends at its place inside an object, and Ctrl sets it](adr/6J0Y2S6V-the-end-of-a-connector-can-say-that-it-ends-at-its.md) | Accepted; amends ADR-6HXW913W, ADR-6HY9VH73 | 2026-12-23 |
| ADR-6J0Y5C5V | [A text has a width only when it is given one, and its height always follows from its lines](adr/6J0Y5C5V-a-text-has-a-width-only-when-it-is-given-one-and.md) | Accepted; amends ADR-6HZZ24D6 | 2026-12-23 |
| ADR-6J0YKWCT | [A frame can be in a frame, and stands in the drawing order as one thing once somebody gives it a place](adr/6J0YKWCT-a-frame-can-be-in-a-frame-and-stands-in-the.md) | Accepted; amends ADR-6HV1C5HJ, ADR-6HYGENM0 | 2026-12-23 |
| ADR-6J0Z795P | [A polygon is a kind of shape whose corners are shares of its box](adr/6J0Z795P-a-polygon-is-a-kind-of-shape-whose-corners-are.md) | Accepted; amends ADR-6HPC35GD; amended by ADR-6J4ZK2WZ | 2026-12-23 |
| ADR-6J0Z7ER7 | [Touch only moves the view, and where the finger is the main input the page is for looking](adr/6J0Z7ER7-touch-only-moves-the-view-and-where-the-finger-is.md) | Accepted | 2026-12-23 |
| ADR-6J13PW9N | [The agent's tool works out places in a frame, and a frame it moves takes along what it holds](adr/6J13PW9N-the-agent-s-tool-works-out-places-in-a-frame-and-a.md) | Accepted | 2026-12-24 |
| ADR-6J145SFH | [The agent's tool estimates how large texts are from a table of character widths and warns only of what is beyond its error](adr/6J145SFH-the-agent-s-tool-estimates-how-large-texts-are.md) | Accepted | 2026-12-24 |
| ADR-6J149YDE | [The tool or drag that reads a key says what it does, and one line shows it](adr/6J149YDE-the-tool-or-drag-that-reads-a-key-says-what-it.md) | Accepted | 2026-12-24 |
| ADR-6J2T828A | [What is ready late is added without touching what the user does by then, through one place in the engine](adr/6J2T828A-what-is-ready-late-is-added-without-touching-what.md) | Accepted; amended by ADR-6J2ZX14D | 2026-12-24 |
| ADR-6J2TJB5P | [An elbow goes round the two objects it connects, by a rule every board works out alike](adr/6J2TJB5P-an-elbow-goes-round-the-two-objects-it-connects-by.md) | Accepted; amends ADR-6HS6GHSY | 2026-12-24 |
| ADR-6J2ZX14D | [What is ready late may also change objects, through the same place in the engine](adr/6J2ZX14D-what-is-ready-late-may-also-change-objects-through.md) | Accepted; amends ADR-6J2T828A | 2026-12-24 |
| ADR-6J34Q7W0 | [A change may be as large as a board, and a stream's bound leaves out its largest event](adr/6J34Q7W0-a-change-may-be-as-large-as-a-board-and-a-stream-s.md) | Accepted; amends ADR-6HPJB6KJ | 2026-12-24 |
| ADR-6J34Q8J8 | [A refusal says why in a header, for programs](adr/6J34Q8J8-a-refusal-says-why-in-a-header-for-programs.md) | Accepted | 2026-12-24 |
| ADR-6J34SAMD | [An end goes onto the nearest connection point of any object, and a recognised line as one drawn with the line tool](adr/6J34SAMD-an-end-goes-onto-the-nearest-connection-point-of.md) | Accepted; amends ADR-6HXW913W, ADR-6HYDBT6B | 2026-12-24 |
| ADR-6J34TPM6 | [Escape in a field keeps a text and drops a number](adr/6J34TPM6-escape-in-a-field-keeps-a-text-and-drops-a-number.md) | Accepted | 2026-12-24 |
| ADR-6J36864M | [A tab's name and saved state are kept only while its board is the one the browser keeps](adr/6J36864M-a-tab-s-name-and-saved-state-are-kept-only-while.md) | Accepted | 2026-12-24 |
| ADR-6J37SAJG | [A Mermaid source that is too long stays in the page until it fits or is discarded](adr/6J37SAJG-a-mermaid-source-that-is-too-long-stays-in-the.md) | Accepted | 2026-12-24 |
| ADR-6J37SARZ | [Signs written by name are looked up in Mermaid's own table, and a renamed node keeps what was not touched](adr/6J37SARZ-signs-written-by-name-are-looked-up-in-mermaid-s.md) | Accepted | 2026-12-24 |
| ADR-6J37YK5G | [Boxes in the three texts of a connector are ticked, and a tick names its text](adr/6J37YK5G-boxes-in-the-three-texts-of-a-connector-are-ticked.md) | Accepted; amends ADR-6HXBF8E1 | 2026-12-24 |
| ADR-6J38DJX5 | [Escape selects what was written in, and a press that ends writing does what it does anywhere](adr/6J38DJX5-escape-selects-what-was-written-in-and-a-press.md) | Accepted | 2026-12-24 |
| ADR-6J3BG09F | [An export holds all that is drawn, measured by drawing it](adr/6J3BG09F-an-export-holds-all-that-is-drawn-measured-by.md) | Accepted | 2026-12-24 |
| ADR-6J3BVZ3D | [The server prints one address per network interface, that of the default route first](adr/6J3BVZ3D-the-server-prints-one-address-per-network.md) | Accepted | 2026-12-24 |
| ADR-6J3C6DPN | [The agent's undo keeps an object it added once somebody else changed or used it](adr/6J3C6DPN-the-agent-s-undo-keeps-an-object-it-added-once.md) | Accepted | 2026-12-24 |
| ADR-6J3DSGBV | [New objects take over the last pick, with a text size for each kind](adr/6J3DSGBV-new-objects-take-over-the-last-pick-with-a-text.md) | Accepted | 2026-12-24 |
| ADR-6J3F3EKB | [Zen Mode is a state of one person's page, and one button switches it on and off](adr/6J3F3EKB-zen-mode-is-a-state-of-one-person-s-page-and-one.md) | Accepted | 2026-12-24 |
| ADR-6J3F77ZY | [Escape gives up every drag, and everything it changed goes back](adr/6J3F77ZY-escape-gives-up-every-drag-and-everything-it.md) | Accepted | 2026-12-24 |
| ADR-6J3H8HCC | [The inspector counts X and Y from the frame, and the board keeps its own coordinates](adr/6J3H8HCC-the-inspector-counts-x-and-y-from-the-frame-and.md) | Accepted | 2026-12-24 |
| ADR-6J3HXCZ2 | [A run of arrow key presses is one move that ends with a pause](adr/6J3HXCZ2-a-run-of-arrow-key-presses-is-one-move-that-ends.md) | Accepted | 2026-12-24 |
| ADR-6J3JVQRP | [The fixed keys stand in one table, and the hints of an action stay with the tools](adr/6J3JVQRP-the-fixed-keys-stand-in-one-table-and-the-hints-of.md) | Accepted | 2026-12-24 |
| ADR-6J3TZBBB | [UI mockups may go up to the look of a finished product, and the advanced settings stay out of the way](adr/6J3TZBBB-ui-mockups-may-go-up-to-the-look-of-a-finished.md) | Accepted; amends ADR-6HPH4XF4 | 2026-12-25 |
| ADR-6J3V3P0S | [None as a shape's outline counts only while the shape has a fill or a text](adr/6J3V3P0S-none-as-a-shape-s-outline-counts-only-while-the.md) | Accepted | 2026-12-25 |
| ADR-6J3VB48W | [Escape is always safe, and pressed often enough leads back to the plain board](adr/6J3VB48W-escape-is-always-safe-and-pressed-often-enough.md) | Accepted | 2026-12-25 |
| ADR-6J3VPXSA | [An object at an angle keeps its box as it was and turns about the middle of it](adr/6J3VPXSA-an-object-at-an-angle-keeps-its-box-as-it-was-and.md) | Accepted | 2026-12-25 |
| ADR-6J3WQSQ7 | [The overview map is drawn late, and only its rectangle moves with the view](adr/6J3WQSQ7-the-overview-map-is-drawn-late-and-only-its.md) | Accepted | 2026-12-25 |
| ADR-6J3XA533 | [The highlighter's strokes are pen strokes with a mark, and multiply with what lies below them](adr/6J3XA533-the-highlighter-s-strokes-are-pen-strokes-with-a.md) | Accepted | 2026-12-25 |
| ADR-6J3Y3344 | [An arc is a kind of shape whose angles count from the top, clockwise](adr/6J3Y3344-an-arc-is-a-kind-of-shape-whose-angles-count-from.md) | Accepted | 2026-12-25 |
| ADR-6J3Y33PA | [Flat ends run on into the outline they stick to](adr/6J3Y33PA-flat-ends-run-on-into-the-outline-they-stick-to.md) | Accepted | 2026-12-25 |
| ADR-6J3YG1G5 | [Shift takes the larger step everywhere, and Ctrl leaves the stops](adr/6J3YG1G5-shift-takes-the-larger-step-everywhere-and-ctrl.md) | Accepted | 2026-12-25 |
| ADR-6J3ZCCPQ | [An agent asks one person's open tab what is selected, by the screen name, and only that person sees it](adr/6J3ZCCPQ-an-agent-asks-one-person-s-open-tab-what-is.md) | Accepted; amends ADR-6HYG7N48, ADR-6HZYZN9P | 2026-12-25 |
| ADR-6J41HDEM | [A text at an angle is written upright, and what grows at an angle keeps its own upper left corner](adr/6J41HDEM-a-text-at-an-angle-is-written-upright-and-what.md) | Accepted; amends ADR-6J3VPXSA | 2026-12-25 |
| ADR-6J41JTXY | [The laser pointer's trail is presence, and never on the board](adr/6J41JTXY-the-laser-pointer-s-trail-is-presence-and-never-on.md) | Accepted | 2026-12-25 |
| ADR-6J43QH7Q | [The search goes through every text on the board with each letter, without an index](adr/6J43QH7Q-the-search-goes-through-every-text-on-the-board.md) | Accepted | 2026-12-25 |
| ADR-6J451XDN | [Weights are words, letter spacing is a share of the text size, and joined scripts have none](adr/6J451XDN-weights-are-words-letter-spacing-is-a-share-of-the.md) | Accepted | 2026-12-25 |
| ADR-6J4VT1RN | [An object's opacity is its own, a group's is carried by every member](adr/6J4VT1RN-an-object-s-opacity-is-its-own-a-group-s-is.md) | Accepted | 2026-12-25 |
| ADR-6J4WBMCP | [A gradient goes on from a shape's fill, between two places in shares of its box](adr/6J4WBMCP-a-gradient-goes-on-from-a-shape-s-fill-between-two.md) | Accepted | 2026-12-25 |
| ADR-6J4X1K7F | [Scaling is a resize that also changes every length, and each type of object lists its lengths](adr/6J4X1K7F-scaling-is-a-resize-that-also-changes-every-length.md) | Accepted | 2026-12-25 |
| ADR-6J4ZC45P | [A shadow is one of two looks or one of your own, and is drawn from a finished picture per object](adr/6J4ZC45P-a-shadow-is-one-of-two-looks-or-one-of-your-own.md) | Accepted | 2026-12-25 |
| ADR-6J4ZK2WZ | [The outline of a polygon curves through the corners marked smooth](adr/6J4ZK2WZ-the-outline-of-a-polygon-curves-through-the.md) | Accepted; amends ADR-6J0Z795P | 2026-12-25 |
