// The pictures of a room's images on its server (images spec, "Images in a room"; design of
// add-images, "Rooms"). They are plain HTTP resources next to the messages, named by their
// hash, so that the messages stay small and a switch of the transport leaves them alone.
import { pictureFrom, type Picture, type Pictures } from "../engine";
import { SendError } from "./transport";

/** The most bytes of pictures a room holds, as the server counts them. */
export const ROOM_PICTURES = 100 * 1024 * 1024;

/** The bytes the distinct pictures of `pictures` add up to. */
export function pictureBytes(pictures: readonly Picture[]): number {
  const seen = new Map(pictures.map((p) => [p.name, p.bytes.length] as [string, number]));
  let total = 0;
  for (const bytes of seen.values()) total += bytes;
  return total;
}

/** What a room session needs of the pictures. */
export interface RoomPictures {
  /** Puts the picture `name` on the room's server unless it is known to be there; rejects
   * with a SendError, whose status is 0 when the server could not be reached. */
  upload(name: string): Promise<void>;
  /** The room has the picture `name`: noted, and loaded if this page lacks it. */
  arrived(name: string): void;
}

/** A picture's name in an address: its hex digits without the `sha256-` in front. */
function hex(name: string): string {
  return name.slice("sha256-".length);
}

export class HttpRoomPictures implements RoomPictures {
  /** The pictures known to be on the server. */
  private readonly there = new Set<string>();
  private readonly uploads = new Map<string, Promise<void>>();

  constructor(
    private readonly room: string,
    private readonly pictures: Pictures,
  ) {}

  private url(name: string): string {
    return `/api/rooms/${this.room}/pictures/${hex(name)}`;
  }

  upload(name: string): Promise<void> {
    if (this.there.has(name)) return Promise.resolve();
    let upload = this.uploads.get(name);
    if (!upload) {
      upload = this.put(name).finally(() => this.uploads.delete(name));
      this.uploads.set(name, upload);
    }
    return upload;
  }

  private async put(name: string): Promise<void> {
    await this.pictures.whenSettled(name);
    const picture = this.pictures.get(name);
    // A picture this page cannot have cannot go to the room: the change is refused.
    if (!picture) throw new SendError(400);
    let response: Response;
    try {
      response = await fetch(this.url(name), { method: "PUT", headers: { "Content-Type": picture.type }, body: picture.bytes as BlobPart });
    } catch {
      throw new SendError(0);
    }
    if (!response.ok) throw new SendError(response.status);
    this.there.add(name);
  }

  arrived(name: string): void {
    this.there.add(name);
    this.pictures.state(name);
  }

  /** The picture `name` from the server, or null; for the picture store's source. */
  async get(name: string): Promise<Picture | null> {
    let response: Response;
    try {
      response = await fetch(this.url(name));
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const picture = pictureFrom(new Uint8Array(await response.arrayBuffer()));
    if (!picture || picture.name !== name) return null;
    this.there.add(name);
    return picture;
  }
}
