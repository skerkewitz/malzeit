# ADR-6JE60WXC: The agent's tool uploads a picture file as it is, without its metadata, and refuses one that is too large

**Context.** A browser makes the picture of a pasted image anew, at most 4 million pixels large, and what a photo's metadata tells goes away with that
(ADR-6J5CE0H3). The agent's tool shall add images from files too (issue #540), but has only Python's standard library (ADR-6HK9Y1XX), which decodes neither PNG nor
JPEG. A photo's metadata can hold the place where it was taken, and everybody in a room gets the picture's bytes.

**Decision.** The tool is a second way by which pictures come to a board, beside the browser's. It uploads the PNG or JPEG of the file without decoding it, under
the hash of what it uploads. It leaves out the parts that only tell something about the picture: Exif, XMP and comments of a JPEG, texts, Exif and
the time of a PNG, and whatever follows the end of the picture. It keeps what the picture is drawn with: a colour profile, and how the camera was held, as the only Exif entry. A
picture above the limits of a room, 4 MB and 16 million pixels, is refused; the tool does not make it smaller.

**Alternatives.** Uploading the file unchanged: simpler, but a photo of somebody's home would tell the room its address. Refusing files with metadata: nearly every
photo has some. Making pictures smaller through an open page in the room: needs somebody's browser and new messages. Using a program on the user's machine,
such as ImageMagick: works on some machines only; the agent can do that by itself before it calls the tool.

**Consequences.** Pictures in rooms and files can have up to 16 million pixels, which every malzeit takes already, and can be JPEGs that lie on their side; the app reads
how the camera was held wherever it needs a picture's size. The same file pasted by a person and added by an agent is stored twice, as the bytes differ.
