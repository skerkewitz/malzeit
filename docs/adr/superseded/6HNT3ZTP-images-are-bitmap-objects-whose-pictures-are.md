# ADR-6HNT3ZTP: Images are bitmap objects whose pictures are stored once by their hash

**Context.** ADR-6HK9Y5RS makes everything on the board a vector object. During calls people
want to paste screenshots of error messages, UI and charts and draw on them, which needs
pixels on the board. A screenshot is up to a few megabytes, far more than the rest of a
board, and the same picture is often pasted or copied more than once. The board travels to
files, the clipboard, the browser's storage and rooms, and malzeit may not depend on anything
outside the release (ADR-6HK9Y204) or on a secure context.

**Decision.** An image is an object like the others, with a position, a size, an optional
name and description, and the name of its picture: `sha256-` and the hex SHA-256 of the
picture's bytes, made by the bundled `@noble/hashes`. A picture is a PNG or a JPEG that the
browser makes from what is pasted or dropped: scaled to at most 4,000,000 pixels, a JPEG at
quality 0.85 when the PNG is over 1 MB and the JPEG is smaller, at most 4 MB. Each picture is
stored once by its name wherever the board goes: base64 in an `images` table of the `.malzeit`
file (format version 2; a board without images is still written as version 1), the same in
the clipboard's payload, in IndexedDB in the browser, and as plain HTTP resources next to a
room's messages, at most 100 MB per room, which the server checks against the hash.

**Alternatives.** A `.malzeit` file as a zip with the JSON and the pictures: smaller files,
but a second format to read and write, and a text file is easier to look at and to diff. Every
picture as JPEG: text and fine lines in screenshots get blurred. Pictures inside the change
messages: messages of megabytes would hold up everyone's strokes and depend on the transport.

**Consequences.** Files with images are about a third larger than their pictures, and
malzeit 0.1.0 refuses them as written by a newer malzeit, while boards without images stay
readable for it. A picture pasted twice costs nothing the second time. The eraser and the
style controls treat an image as a whole object; nothing draws into its pixels. Rooms hold
pictures in the server's memory with their boards (ADR-6HM066BZ). This amends ADR-6HK9Y5RS.
