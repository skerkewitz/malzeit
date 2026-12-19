# Proposal

## Why

In a call, the thing people most often want to put on a board next to their drawing is a
screenshot: an error message, a part of a UI, a chart. malzeit cannot take one today. A pasted
screenshot does nothing, and a dropped picture is refused as "not a malzeit board". The
vision lists pasting screenshots as an idea raised but not decided (docs/vision.md).

## What Changes

- A picture pasted from the clipboard (Ctrl+V, a screenshot tool, "Copy image" in a browser)
  or dropped onto the canvas as a file becomes an image object on the board. It can be
  selected, moved, resized (always keeping its proportions), erased, copied, deleted, and
  undone like any other object, and the ends of arrows stick to it.
- On the way in, a picture is made small enough for the board:
  - a picture above about 4 megapixels is scaled down to that budget;
  - a picture whose PNG stays at or below 1 MB is kept as PNG, so text and fine detail stay
    sharp;
  - a larger one becomes a JPEG at quality 0.85 on white, unless that is not smaller;
  - a picture still above 4 MB after this is refused with a message.

  These starting values come from Excalidraw, tldraw and Google's guidance. A prototype with
  real screenshots confirms them before they are specified.
- The inspector shows a selected image's ID, its size in pixels, its format and its size in
  bytes, and lets the user give it an optional name and description.
- Pictures are kept apart from the objects that show them and named by a hash of their bytes,
  so the same picture is stored once however many objects show it. This keeps change messages
  and the browser's copy of the board small.
- **File format version 2:** a `.malzeit` file with images holds an `images` table with each
  picture as base64. A board without images is still saved as version 1, so malzeit 0.1.0
  opens it. Version 1 files open as before.
- In a room, pictures go to the server once, separately from the change messages, and everyone
  loads them from there. The server keeps them in memory with the room. It refuses a picture
  above 4 MB and pictures beyond 100 MB per room.
- The browser keeps the pictures of the kept boards so that a reload brings them back, and
  drops pictures no kept board uses.
- PNG and SVG exports show images; an SVG embeds each picture.

## Capabilities

### New Capabilities

- `images`: picture objects on the board: pasting and dropping pictures, how a picture is
  scaled and encoded, where and how large it appears, the image's name and description, and
  pictures in a room.

### Modified Capabilities

- `board-files`: a file holds the pictures of its images. A picture file dropped onto the
  canvas becomes an image instead of being opened as a board.
- `board-storage`: the pictures of the kept boards come back after a reload.
- `inspector`: shows a selected image's details, name and description.
- `move-and-resize`: a selection with an image always keeps its proportions.
- `selection`: a click inside an image selects it.
- `connectors`: the ends of lines and arrows stick to images as to the other boxes.
- `eraser`: the eraser removes an image when it touches any part of it.
- `board-export`: an SVG embeds the pictures of its images.
- `server`: the server takes and serves a room's pictures, within the limits above.

## Impact

- `web/src/engine/`: a new image object type in `types.ts` and `format.ts` (format version 2),
  drawing, hit testing and resizing for it, a picture store in memory, the scale and encode
  step, paste and drop of pictures, the `images` table on the clipboard, and SVG and PNG
  export.
- `web/src/ui/`: image fields in `Inspector.svelte`, picture drop in `App.svelte`, IndexedDB
  for pictures next to the board kept in localStorage (`storage.ts`), the starting values in
  the tuning panel for the prototype.
- `web/src/room/`: uploading a picture before the change that uses it, loading pictures for a
  room.
- `server/malzeit_server/`: routes to put and get a room's pictures, with the checks and
  limits in `rooms.py` and `handler.py`.
- A SHA-256 implementation in the browser: `crypto.subtle` exists only in a secure context,
  and malzeit must work over plain HTTP at a network address.
- A new decision record amending "The board is made of vector objects and saved as a JSON
  file" (ADR-6HK9Y5RS). `docs/vision.md` is updated, since this decides one of its open ideas.
