# ADR-6J5CE0H3: Images are objects whose pictures are stored once by their hash, in files, the browser and rooms

**Supersedes.** ADR-6HNT3ZTP

**Context.** During calls people want to paste screenshots of error messages, UI and charts and draw on them. A
screenshot is up to a few megabytes, far more than the rest of a board, and the same picture is often pasted or copied
more than once. The board travels to files, the clipboard, the browser's storage and rooms, and malzeit may not depend
on anything outside the release (ADR-6J5CE00M) or on a secure context. The first record on this also said that a board
without images is written in the oldest file format; since ADR-6HRH9KN6 every board is written in the newest.

**Decision.** An image is an object like the others (ADR-6J5CE0DS), with a position, a size, an optional name and
description, and the name of its picture: `sha256-` and the hex SHA-256 of the picture's bytes, made by the bundled
`@noble/hashes`. How the picture lies in the object's box is the image's own property (ADR-6HVQ4379).

A picture is a PNG or a JPEG that the browser makes from what is pasted or dropped. It is scaled to at most 4,000,000
pixels, becomes a JPEG at quality 0.85 when the PNG is over 1 MB and the JPEG is smaller, and is at most 4 MB.

Each picture is stored once by its name wherever the board goes:

- in a `.malzeit` file as base64 in the table `images` beside the objects, and in the same way in the clipboard's
  payload;
- in the browser in IndexedDB, apart from the boards (ADR-6J5CE0G9);
- in a room as plain HTTP resources next to the room's messages, at most 100 MB per room. The server checks each
  against its hash.

**Alternatives.** A `.malzeit` file as a zip with the JSON and the pictures: smaller files, but a second format to
read and write, and a text file is easier to look at and to diff. Every picture as JPEG: text and fine lines in
screenshots get blurred. Pictures inside the change messages: messages of megabytes would hold up everyone's strokes
and depend on the transport.

**Consequences.** Files with images are about a third larger than their pictures. A picture pasted twice costs nothing
the second time. The eraser and the style controls treat an image as a whole object. Rooms hold pictures in the
server's memory with their boards (ADR-6J5CE07S).
