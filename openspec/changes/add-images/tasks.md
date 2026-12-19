# Tasks

## 1. Pictures in and the prototype

- [x] 1.1 Add `@noble/hashes` to `web/package.json` and a picture module in `web/src/engine/` that names bytes `sha256-<hex>`; verify with a Vitest test that the names match `hashlib.sha256` for known bytes, and that the built app loads nothing from outside (the existing test of the built files)
- [x] 1.2 Add the scale and encode step (design, "Scaling and encoding in the browser") with the pixel budget, the PNG threshold, the JPEG quality and the per-picture limit as named values; verify with Vitest tests for the budget arithmetic (3840 × 2160 to about 2666 × 1500, 1920 × 1080 unchanged) and the choice between PNG and JPEG, and with a browser test that encodes a generated photo-like picture to JPEG and a generated screenshot-like picture to PNG
- [x] 1.3 Add the image object to `types.ts` and the in-memory picture store, draw images (grey box while the picture is missing), and paste a clipboard picture as an image at the size of "Where and how large an image appears"; put the four values on sliders in the `?tune` panel and show the format and size of the last pasted picture there; verify by pasting a screenshot in the built app with `?tune`
- [ ] 1.4 The owner pastes real screenshots (code, UI, charts, a 4K screen) and photos, compares PNG and JPEG with the sliders, and settles the four values; record them in a section "Settled by the prototype" in `design.md`, set them as the defaults, and change `specs/images/spec.md` and `specs/server/spec.md` where they differ; verify with `OPENSPEC_TELEMETRY=0 openspec validate add-images --strict`

## 2. Images on the board

- [ ] 2.1 Paste with the priority malzeit objects, then picture, then text, ignoring pictures given only as a web address; verify with browser tests for "Paste a screenshot", "Copy image in a browser" (a clipboard event with an image file) and that pasting text still makes text
- [ ] 2.2 Drop picture files onto the canvas as images in a row from the drop point, keep dropping `.malzeit` files as opening them, and refuse unreadable and too large pictures with a message; verify with browser tests for "Drop a screenshot file", "Drop two pictures", "Drop a picture" (board-files), "A broken file", and opening a PNG with the Open button still refused
- [ ] 2.3 Hit testing, selection, the eraser, resizing with fixed proportions, and style leaving images alone; verify with browser tests for "Select an image", "Click inside an image", "Image keeps its proportions" and "Recolour a mixed selection"
- [ ] 2.4 History: a paste or drop is one change, and so is one editing session of the name or the description; verify with browser tests for "Undo a paste" and "Undo a name"
- [ ] 2.5 Show the image's ID, pixel size, format, byte size, name and description in the inspector, with name up to 200 and description up to 5000 characters; verify with browser tests for "An image selected" and "Typing a name"

## 3. Files, clipboard, storage and export

- [ ] 3.1 Format version 2 in `format.ts`: write the `images` table only when the board has images (version 1 otherwise), read versions 1 and 2, check each picture's hash, and refuse an image whose picture is missing; verify with Vitest tests for both versions, a wrong hash and a missing picture, and browser tests for "Images come back", "No images" and "With images" (the 0.1.0 check as a test that a board without images saves with `"malzeit": 1`)
- [ ] 3.2 Carry the pictures of copied images in the clipboard payload, accepting versions 1 and 2; verify with a browser test for "Between tabs" (images)
- [ ] 3.3 Keep pictures in IndexedDB (design, "Browser storage"), remove unused ones on start, and count a refused write as a board that is not kept; verify with browser tests for "Reload with a screenshot", for pictures no kept board shows being removed after a reload, and for the message when IndexedDB refuses
- [ ] 3.4 Draw images in the PNG export and embed them as data URLs in the SVG export; verify with Vitest tests on the SVG text and a browser test for "An image in an SVG" (the SVG opened in a page with no route to the server)

## 4. Rooms

- [ ] 4.1 Server: `PUT` and `GET /api/rooms/<uuid>/pictures/<hex>` with the checks, the 4 MB and 100 MB limits and the statuses of the design, pictures kept in memory with the room; verify with `unittest` tests for "Load a colleague's picture", "A picture that does not match its name", "Too large", "The room is full", a wrong type, a picture put twice counting once, and a room that does not exist, on Python 3.9 and the current Python
- [ ] 4.2 Room session: put a picture before the change that shows it, load missing pictures after the welcome and on changes, drop the change and take the image off the board when the put is refused, and check the room limit before sharing; verify with browser tests with two pages for "A colleague pastes a screenshot", "Share a board with images", "The room is full" (with the server's limit lowered for the test) and "A room that is gone" (board-storage)

## 5. Records, documents and trying it

- [ ] 5.1 Write the decision record with `python3 dev/new_adr.py` (design, "A decision record"), and mark ADR-6HK9Y5RS "Accepted; amended by" it in `docs/ADR.md`; verify with `python3 dev/check_adr.py`
- [ ] 5.2 Update `docs/vision.md` (pictures in "What it is like", the idea moved out of the open questions) and `README.md` (the state line, how to paste and drop pictures, the new routes in the room interface table), and remove the `?tune` sliders for pictures or keep them as the owner decides in 1.4; verify by reading both against the built app
- [ ] 5.3 Run the project's full verification (`python3 dev/check_adr.py`, `OPENSPEC_TELEMETRY=0 openspec validate --all --strict`, the server tests, and in `web/` `npm run check`, `npm run build`, `npm test`, `npm run e2e`) and check that it passes
- [ ] 5.4 The owner pastes screenshots in a room with a colleague over the network, saves the board, and opens it again; record the result in the pull request

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
