# Design

## Context

Every object on the board is small JSON today (ADR-6HK9Y5RS), and that is assumed everywhere:

- the board is kept in localStorage as one JSON text, next to up to five room copies
  (`web/src/ui/storage.ts`);
- the clipboard carries objects as JSON in the `data-malzeit` attribute of an HTML fragment
  (`web/src/engine/clipboard.ts`);
- room changes are JSON messages, and a newcomer gets the whole board in the welcome event
  (ADR-6HK9Y7A7, `server/malzeit_server/rooms.py`, which limits a request to 4 MB and a board
  to 20 MB of JSON).

A screenshot is 100 KB to a few MB. Put into the objects, it would fill localStorage after a
few pastes, pass the request limit, and travel again in every welcome event and every change
that moves the image. The page may also be opened over plain HTTP at a network address, where
`crypto.subtle` does not exist.

## Goals / Non-Goals

**Goals:**

- Image objects that behave like the other objects: geometry, selection, history, rooms.
- Picture bytes that are stored and sent once, however often an image is moved, copied or
  shared.

**Non-Goals:**

- Cropping, rotating, filters, or drawing into a picture.
- Loading pictures from web addresses. A pasted `<img src="https://...">` is ignored: neither
  the server nor the app may request other hosts (ADR-6HK9Y204).
- SVG files as pictures, and animation.
- Removing pictures from a room while it lives. Undo may bring an image back, and the 100 MB
  limit bounds the memory.

## Decisions

### An image object refers to a picture by its hash

```
  object (in the board, in change messages)      picture (stored once)
  { id, type: "image",                           "sha256-<64 hex>" -> { type: "image/png" | "image/jpeg",
    x, y, w, h,                                                         bytes, width, height }
    picture: "sha256-<64 hex>",
    name?, description? }
```

`x, y, w, h` are the object's geometry, one property for conflicts as for the other objects.
`name` and `description` are properties of their own, so the last change wins on each
(ADR-6HM0645P). The picture's pixel size is read from the bytes and is not stored in the
object.

A content hash gives each picture a name before any server sees it. The same picture pasted
twice is stored once, and the server can check that the bytes belong to the name.
Alternative: a random ID per picture. It needs no hashing, but pictures are never shared, and
the server has to trust that nobody overwrites a picture under an existing ID.

### SHA-256 from a bundled library

`crypto.subtle.digest` exists only in a secure context. malzeit bundles the SHA-256 of
`@noble/hashes` (MIT, audited, no dependencies, a few KB for SHA-256 alone) and uses it
everywhere, so that the same code runs on every kind of page. Alternatives: `crypto.subtle`
where it exists with a fallback (two paths to test), or a handwritten SHA-256 (no gain over a
small audited library). The server checks with `hashlib`.

### Scaling and encoding in the browser

```
  Blob from paste or drop --> createImageBitmap --> canvas at most 4,000,000 px
       --> toBlob("image/png") --> <= 1 MB? keep PNG
       --> else fill white, draw, toBlob("image/jpeg", 0.85) --> smaller? keep JPEG, else PNG
       --> > 4 MB? refuse
```

`createImageBitmap` and `canvas.toBlob` work without a secure context. The four values live
in one module and are on sliders in the tuning panel during the prototype, like the
recognition tolerances. Browsers encode JPEG from a canvas with half-resolution colour below
quality 1.0 (Chrome and Safari), which blurs coloured text. That is the reason small pictures
stay PNG, and also why a higher JPEG quality buys little.

### Pictures in memory while the page is open

An in-memory store keeps every picture the page has seen during the visit, with its decoded
bitmap for drawing. It is never trimmed during the visit, because undo can bring back a deleted
image. Drawing an image whose picture is not there yet draws a grey box.

### File format 2: base64 in an `images` table

```json
{ "malzeit": 2,
  "objects": [ { "id": "...", "type": "image", "picture": "sha256-ab12...", "x": 0, "y": 0, "w": 800, "h": 450 } ],
  "images": { "sha256-ab12...": { "type": "image/png", "data": "iVBORw0KG..." } } }
```

The owner chose this over a zip. It keeps one parser and one text format, and version 1 files
read as before. `FORMAT_VERSION` becomes 2. The writer writes version 1 when the board has no
images, so that 0.1.0 opens such files. When a file is read, every picture's hash is checked,
and a file whose image refers to a picture it lacks is refused as invalid, as with any object
malzeit cannot draw. The clipboard payload takes the same shape and accepts versions 1 and 2.

### Browser storage: IndexedDB for pictures, localStorage for boards

The board and the room copies stay JSON in localStorage, with objects only. Pictures go into
an IndexedDB store keyed by hash, as Blobs. IndexedDB needs no secure context, and its quota is
a share of the disk rather than about 5 MB. A picture is written as soon as it is encoded,
before the object that shows it is added. When a tab's board becomes the kept one, the tab
writes every picture it shows (a put of an existing key costs little), so a picture removed
by another tab comes back.

On start, malzeit removes the pictures that neither the own board nor any kept room copy
shows. A refused IndexedDB write counts as the browser refusing to keep the board, with the
same one message per visit.

### Rooms: pictures as plain HTTP resources next to the messages

```
  PUT /api/rooms/<uuid>/pictures/<64 hex>   body: the bytes, Content-Type image/png|image/jpeg
  GET /api/rooms/<uuid>/pictures/<64 hex>   the bytes, Cache-Control: immutable
```

Change messages stay small JSON and carry only the hash (ADR-6HK9Y7A7 stays as it is). The
pictures don't depend on the transport, so a switch to WebSocket leaves these routes alone.
Anyone with the room's link may put and get its pictures, as with its messages (ADR-6HK9Y3J5).

The server checks four things:

- the name is 64 hex digits;
- the body is at most 4 MB (the existing request limit);
- it starts like a PNG or JPEG;
- `hashlib.sha256` of the body is the name.

Then it adds the bytes to the room's pictures, unless they would pass 100 MB. A put of a
picture the room already has succeeds without counting twice. Statuses: 400 for a wrong name
or type or a hash mismatch, 413 for a picture too large and for a full room, each with a
message that says which.

In the browser, the room session puts a picture before it sends the change that adds an object
showing it, in the same outbox, so the change never arrives before its picture. If the put is
refused, the change is dropped, the image is taken off the user's own board without a history
step, and malzeit says so. A newcomer gets objects in the welcome event and loads the pictures
it lacks with GET. Sharing a board first adds up its pictures and refuses above 100 MB, then
creates the room and puts the pictures before it shows the link.

### Where an image goes on the board

Display size: width = pixels × (1 / devicePixelRatio) / zoom, the same for height, then
shrunk to fit 80% of the visible board. The pixel count is the original's, before scaling
down. Several dropped pictures go in a row from the drop point, 24 board units apart, the
whole row centred vertically on the drop point.

### A decision record

Pictures are the first content on the board that is not a vector object. A new record
amending ADR-6HK9Y5RS states that images are bitmap objects whose pictures are stored once by
hash: base64 in files, IndexedDB in the browser, plain HTTP resources in rooms.

## Settled by the prototype

The owner pasted real screenshots and photos with the four values on sliders in the `?tune`
panel and kept the starting values: a budget of 4,000,000 pixels, PNG up to 1 MB, JPEG quality
0.85, and 4 MB for the largest picture. The specs already state them. The sliders stay in the
`?tune` panel next to those of the pen and of shape recognition.

## Risks / Trade-offs

- [A room holds up to 100 MB of pictures in server memory, and rooms are not limited in
  number] → The same as for boards today. The limit stops one room from growing without bound.
  A limit across all rooms can follow if a server at work needs one.
- [The Windows clipboard history drops items above about 4 MB, so copying several large images
  between tabs through Windows+V may fail] → Ctrl+V within the same session still works.
  Copies of small images are not affected.
- [Base64 makes files a third larger] → Accepted for one text format (see the decision above).
- [The browser may evict IndexedDB data under storage pressure] → The board then comes back
  with grey boxes in place of the lost pictures. Saving to a file keeps everything.
- [Chrome's JPEG blurs coloured text below quality 1.0] → Only pictures whose PNG is over 1 MB
  become JPEG; the prototype checks this with real screenshots.

## Migration Plan

malzeit 0.1.0 opens files without images and refuses files with images as written by a newer
malzeit. No data to migrate: version 1 files read as before, and kept boards in localStorage
stay valid.
