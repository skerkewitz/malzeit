// Room links, the screen name the browser remembers, and the room interface's requests that
// are not part of the transport (rooms spec).
import { FORMAT_VERSION, storedObject, type BoardEntry } from "../engine";

const NAME_KEY = "malzeit.name";
/** The longest screen name (rooms spec, "Screen names and colours"). */
export const MAX_NAME = 40;

const ROOM_PATH = /^\/r\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/;

/** The room id in a page path such as /r/<uuid>, or null for any other path. */
export function roomIdFromPath(path: string): string | null {
  return ROOM_PATH.exec(path)?.[1] ?? null;
}

export function roomPath(id: string): string {
  return `/r/${id}`;
}

/** Whether `name` is a screen name: one to 40 characters, not only spaces. */
export function validName(name: string): boolean {
  return name.length > 0 && name.length <= MAX_NAME && name.trim() !== "";
}

export function loadName(): string {
  try {
    const name = localStorage.getItem(NAME_KEY) ?? "";
    return validName(name) ? name : "";
  } catch {
    return "";
  }
}

export function saveName(name: string): void {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    // The name is asked again next time.
  }
}

/** The status with which the server refuses a new room when every room it can hold has
 * someone in it (room-server spec, "A limit on the number of rooms"). */
export const NO_FREE_ROOM = 503;

/** Why the server made no room. */
export class CreateError extends Error {
  /** The HTTP status of the server's answer. */
  constructor(readonly status: number) {
    super(`The server answered ${status}.`);
  }
}

/** Creates a room with `objects` on the server; resolves to its id. Rejects with a
 * CreateError when the server refuses. */
export async function createRoom(objects: BoardEntry[]): Promise<string> {
  const response = await fetch("/api/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // The highest file format this page draws (room-server spec, "A room's malzeit version").
    // Strokes compact, as in every message of the room (ADR-6HRH9JCS).
    body: JSON.stringify({ objects: objects.map(storedObject), version: FORMAT_VERSION }),
  });
  if (!response.ok) throw new CreateError(response.status);
  const { id } = (await response.json()) as { id: string };
  if (!roomIdFromPath(roomPath(id))) throw new Error("The server sent no room id.");
  return id;
}

/** Whether the page was opened at an address that leads each machine to itself. */
function onOwnMachine(location: Location): boolean {
  return /^((.+\.)?localhost|127(\.\d+){3}|\[::1\])$/.test(location.hostname);
}

/** The short link of room `id` from the server, or null when there is none to be had. Only for
 * a server that says it gives short links (rooms spec, "When no short link is asked for");
 * the link it shortens is the page's own address, so not on the server's own machine. */
export async function roomShortLink(id: string, location: Location): Promise<string | null> {
  if (onOwnMachine(location)) return null;
  try {
    const response = await fetch(`/api/rooms/${id}/short-link`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ link: `${location.origin}${roomPath(id)}` }),
    });
    if (!response.ok) return null;
    const { link } = (await response.json()) as { link: unknown };
    return typeof link === "string" ? link : null;
  } catch {
    return null;
  }
}

/** The links to send for room `id`: on the server's own machine, one per network address the
 * server printed for colleagues; elsewhere the page's own address (rooms spec, "The link to
 * send"). */
export async function roomLinks(id: string, location: Location): Promise<string[]> {
  const own = `${location.origin}${roomPath(id)}`;
  if (!onOwnMachine(location)) return [own];
  try {
    const response = await fetch("/api/addresses");
    const { links } = (await response.json()) as { links: unknown };
    const shared = Array.isArray(links) ? links.filter((l): l is string => typeof l === "string") : [];
    return shared.length ? shared.map((base) => base.replace(/\/$/, "") + roomPath(id)) : [own];
  } catch {
    return [own];
  }
}
