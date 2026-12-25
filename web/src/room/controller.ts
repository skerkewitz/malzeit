// The page and its rooms (rooms spec): sharing the board, joining, leaving, a new room, a room
// that is gone and a page that is outdated. The controller holds one state and tells the page
// when it changes; each step puts a whole new state in place, so nothing is left over from the
// one before. What it needs from the page is passed in: the questions to the user, the boards the
// browser keeps, the address. Plain TypeScript.
import { newBoard, type BoardEntry, type Engine, type Picture, type View } from "../engine";
import { HttpRoomPictures, pictureBytes, ROOM_PICTURES } from "./pictures";
import { createRoom, CreateError, loadName, roomIdFromPath, roomLinks, roomPath, roomShortLink } from "./requests";
import { newClientId, RoomSession, type Person } from "./session";
import { SendError, type Transport } from "./transport";

/** Where the page is: at the user's own board; at a room's address, before the user is in it;
 * in the room; in it with the connection lost; or at a room that is gone, or that uses a newer
 * malzeit than the page. */
export type RoomPhase = "own" | "joining" | "in" | "lost" | "gone" | "outdated";

export interface RoomState {
  phase: RoomPhase;
  /** The room of the page's address, or null at the user's own board. */
  id: string | null;
  /** The people in the room, and the user among them once the room's welcome came. */
  people: Person[];
  you: Person | null;
  /** The person whose view the user follows. */
  following: string | null;
  /** The room's links to send. */
  links: string[];
  /** The room's short link, once the server gave one (rooms spec, "The short link to send"). */
  shortLink: string | null;
  /** Whether the browser kept a copy of the board of a room that is gone. */
  hasCopy: boolean;
}

/** A board as the browser keeps it. */
interface KeptBoard {
  objects: BoardEntry[];
  name: string | null;
  unsaved: boolean;
  view: View;
}

/** Writes one board to the browser's storage (BoardKeeper in ui/storage.ts). */
export interface Keeper {
  changed(): void;
  /** Only the board's name, or whether it has unsaved changes, changed. */
  detailsChanged(): void;
  viewChanged(): void;
  flush(): void;
  claim(): void;
}

/** The boards the browser keeps: the user's own, and copies of rooms' boards. */
export interface KeptBoards {
  /** Keeps the user's own board; in a room, another keeper keeps the room's board. */
  readonly own: Keeper;
  /** A keeper for the board of room `id`, which becomes the latest room kept. */
  forRoom(id: string): Keeper;
  restoreOwn(): KeptBoard | null;
  restoreRoom(id: string): KeptBoard | null;
  forgetRoom(id: string): void;
  /** A picture of the kept boards. */
  picture(name: string): Promise<Picture | null>;
}

/** The page as the controller uses it. */
export interface RoomPage {
  engine(): Engine;
  readonly boards: KeptBoards;
  readonly location: Location;
  /** Puts `path` into the address, as a new entry of the page's history. */
  go(path: string): void;
  connect(id: string, client: string, screenName: string): Transport;
  /** Asks for a screen name; null when the user gives none. */
  askName(purpose: "share" | "join"): Promise<string | null>;
  confirm(title: string, text: string, confirm: string): Promise<boolean>;
  /** Shows a message to the user. */
  say(message: string): void;
  /** Shows the links to send. */
  showLinks(links: string[]): void;
  /** The board has the name `name` now, and changes not saved to a file or none. */
  named(name: string | null, unsaved?: boolean): void;
  changed(state: RoomState): void;
}

const ROOM_FULL = "This room has no space for more pictures.";
/** Why the server makes no room, by its reason (rooms spec, "A server without a free room"). */
const NO_ROOM: Readonly<Record<string, string>> = {
  "rooms-in-use": "The server has no free room: every room it can hold is in use. The board was not shared.",
  "rooms-waiting": "The server has no free room right now: too many new rooms are waiting to be joined. The board was not shared. Try again in a minute.",
};
const FULL_BOARD = "The board in this room is full, so your last change was taken back.";
const TOO_LARGE = "Your last change is too large to send to the room, so it was taken back.";
/** Why a change was taken back, by the server's reason (shared-board spec, "A change the room
 * refuses"). */
const REFUSED: Readonly<Record<string, string>> = {
  "too-many-objects": FULL_BOARD,
  "board-too-large": FULL_BOARD,
  "too-many-patches": TOO_LARGE,
  "request-too-large": TOO_LARGE,
};

function stateAt(phase: RoomPhase, id: string | null): RoomState {
  return { phase, id, people: [], you: null, following: null, links: [], shortLink: null, hasCopy: false };
}

/** Why the board was not shared, for the user. */
function whyNotShared(error: unknown): string {
  const noRoom = error instanceof CreateError && NO_ROOM[error.reason ?? ""];
  if (noRoom) return noRoom;
  // Rooms spec, "A board too large to share".
  if (error instanceof CreateError && error.status === 413) return "The board is too large to share.";
  if (error instanceof SendError && error.status === 413) return `${ROOM_FULL} The board was not shared.`;
  return "The server could not start a room.";
}

export class RoomController {
  private current: RoomState;
  private session: RoomSession | null = null;
  private boardKeeper: Keeper;
  /** Whether the room's server gives short links. */
  private shortLinks = false;

  constructor(private readonly page: RoomPage) {
    const id = roomIdFromPath(page.location.pathname);
    this.current = stateAt(id ? "joining" : "own", id);
    this.boardKeeper = page.boards.own;
  }

  get state(): RoomState {
    return this.current;
  }

  /** What keeps the board on screen: the own board's keeper, or the room's. */
  get keeper(): Keeper {
    return this.boardKeeper;
  }

  /** What the room's people look like right now, for the browser tests; null outside a room. */
  people(): ReturnType<RoomSession["people"]> | null {
    return this.session?.people() ?? null;
  }

  follow(client: string | null): void {
    this.session?.follow(client);
  }

  /** Joins the room of the page's address once the user has a name (rooms spec, "Join through the
   * link"); without one, back to the own board. */
  async join(): Promise<void> {
    const { id, phase } = this.current;
    if (!id || phase !== "joining") return;
    const screenName = await this.page.askName("join");
    if (this.current.id !== id) return;
    if (screenName) this.enter(id, screenName, true);
    else this.showOwnBoard();
  }

  /** Turns the board into a room and shows the link to send (rooms spec, "Share the board"). */
  async share(): Promise<void> {
    const engine = this.page.engine();
    if (engine.busy() || this.current.id) return;
    engine.finishWriting();
    const screenName = loadName() || (await this.page.askName("share"));
    if (!screenName) return;
    await this.startRoom(engine.getEntries(), screenName, false);
  }

  /** Leaves the room and goes back to the own board (rooms spec, "Leave a room"). */
  leave(): void {
    if (!this.session) return;
    this.session.leave();
    this.showOwnBoard();
  }

  /** Leaves the room for a new one with an empty board (rooms spec, "Start a new room"). */
  async startNew(): Promise<void> {
    const text = "You leave this room. Its board stays for the others, and this browser keeps a copy.";
    if (!(await this.page.confirm("Start a new room?", text, "New room")) || !this.session) return;
    const screenName = this.current.you?.name ?? loadName();
    this.session.leave();
    this.outside();
    this.page.named(null);
    await this.startRoom(newBoard(), screenName, false);
    // Without a new room, the own board, as after leaving.
    if (!this.current.id) this.showOwnBoard();
  }

  /** The user's answer to a room that is gone: a new room with the kept copy of its board, or the
   * own board (rooms spec, "A room that is gone"). */
  async answerGone(answer: "share" | "own"): Promise<void> {
    const { id, phase } = this.current;
    if (!id || phase !== "gone") return;
    this.outside();
    if (answer === "share") {
      const copy = this.page.boards.restoreRoom(id);
      const screenName = loadName() || (await this.page.askName("share"));
      if (copy && screenName) {
        await this.startRoom(copy.objects, screenName, true);
        if (this.current.id) {
          this.page.boards.forgetRoom(id);
          return;
        }
      }
    }
    this.showOwnBoard();
  }

  /** Shows the room's links to send, and asks for its short link again if there is none yet. */
  async showLinks(): Promise<void> {
    void this.askShortLink();
    const { id } = this.current;
    if (id) this.page.showLinks(await roomLinks(id, this.page.location));
  }

  /** The page goes away: the board is written at once, and the others see the user leave at once
   * (board-storage spec, "Kept without delay"). */
  pageHidden(): void {
    this.boardKeeper.flush();
    this.session?.leave();
    this.session = null;
  }

  stop(): void {
    this.session?.stop();
    this.session = null;
  }

  private set(state: RoomState): void {
    this.current = state;
    this.page.changed(state);
  }

  private update(changes: Partial<RoomState>): void {
    this.set({ ...this.current, ...changes });
  }

  /** Where pictures this page lacks come from: the browser's storage, and in a room then the
   * room's server. */
  private pictureSource(room: HttpRoomPictures | null): void {
    const { boards } = this.page;
    this.page.engine().pictures.setSource(room ? async (name) => (await boards.picture(name)) ?? room.get(name) : (name) => boards.picture(name));
  }

  /** Out of any room, with the board on screen as it is. */
  private outside(): void {
    this.pictureSource(null);
    this.session = null;
    this.set(stateAt("own", null));
  }

  /** Shows the user's own board, as it was before sharing or joining. */
  private showOwnBoard(): void {
    this.outside();
    const { boards, location } = this.page;
    this.boardKeeper.flush();
    this.boardKeeper = boards.own;
    this.page.go("/" + location.search);
    const kept = boards.restoreOwn();
    const engine = this.page.engine();
    engine.load(kept?.objects ?? newBoard());
    engine.setView(kept?.view ?? { x: 0, y: 0, zoom: 1 });
    this.page.named(kept?.name ?? null, kept?.unsaved ?? false);
    boards.own.claim();
  }

  private async startRoom(objects: BoardEntry[], screenName: string, fit: boolean): Promise<void> {
    // The pictures go with the board: all of them must fit into the room (images spec, "A
    // room without space for a picture").
    const { pictures } = this.page.engine();
    const names = [...new Set(objects.flatMap((o) => (o.type === "image" ? [o.picture] : [])))];
    await Promise.all(names.map((n) => pictures.whenSettled(n)));
    if (pictureBytes(pictures.pick(names)) > ROOM_PICTURES) {
      this.page.say(`${ROOM_FULL} The board was not shared.`);
      return;
    }
    let id: string;
    let room: HttpRoomPictures;
    try {
      id = await createRoom(objects);
      room = new HttpRoomPictures(id, pictures);
      // Before the link is shown, so that whoever opens it finds the pictures there.
      await Promise.all(pictures.pick(names).map((p) => room.upload(p.name)));
    } catch (error) {
      this.page.say(whyNotShared(error));
      return;
    }
    this.page.boards.own.flush();
    this.page.go(roomPath(id) + this.page.location.search);
    this.enter(id, screenName, fit, room);
    this.page.showLinks(await roomLinks(id, this.page.location));
  }

  /** Joins room `id` as `screenName`; `fit` shows all of its board once it arrives. */
  private enter(id: string, screenName: string, fit: boolean, pictures = new HttpRoomPictures(id, this.page.engine().pictures)): void {
    const { page } = this;
    this.boardKeeper.flush();
    this.pictureSource(pictures);
    this.boardKeeper = page.boards.forRoom(id);
    this.shortLinks = false;
    this.set(stateAt("in", id));
    void roomLinks(id, page.location).then((links) => {
      if (this.current.id === id) this.update({ links });
    });
    const client = newClientId();
    const session: RoomSession = new RoomSession(
      page.engine(),
      page.connect(id, client, screenName),
      {
        people: (people, you) => this.update({ people, you }),
        state: (state) => {
          // The answer to a batch can come after the user left.
          if (this.session !== session) return;
          if (state === "gone") this.ended("gone", id);
          else if (state === "outdated") this.ended("outdated", id);
          else this.update({ phase: state === "lost" ? "lost" : "in" });
        },
        welcomed: (first, shortLinks) => {
          if (first && fit) page.engine().showAll();
          this.shortLinks = shortLinks;
          void this.askShortLink();
          // After a drop the engine says whether the board is another one.
          if (first) this.boardKeeper.changed();
        },
        following: (following) => this.update({ following }),
        // Shared-board spec, "A change the room refuses".
        refused: (reason) => page.say(REFUSED[reason ?? ""] ?? "The server did not take your last change, so it was taken back."),
        refusedPicture: (status) =>
          page.say(status === 413 ? `${ROOM_FULL} The image was taken back.` : "The server did not take the picture, so the image was taken back."),
      },
      client,
      pictures,
    );
    this.session = session;
  }

  /** The room is gone, or took this page out because it is outdated. The room's copy in the browser
   * stays as it is, and a dialog asks how to go on: with the copy or the own board, or by a
   * reload, which brings the newer malzeit from the server. */
  private ended(phase: "gone" | "outdated", id: string): void {
    // What is still being written goes into the copy, or to the room after the reload.
    this.page.engine().finishWriting();
    this.boardKeeper.flush();
    if (phase === "gone") this.pictureSource(null);
    this.session = null;
    this.set({ ...stateAt(phase, id), hasCopy: phase === "gone" && this.page.boards.restoreRoom(id) !== null });
  }

  /** Asks for the room's short link when the server gives them and the page has none yet. */
  private async askShortLink(): Promise<void> {
    const { id, shortLink } = this.current;
    if (!id || !this.shortLinks || shortLink) return;
    const link = await roomShortLink(id, this.page.location);
    if (this.current.id === id && link) this.update({ shortLink: link });
  }
}
