// Being in a room: the board everyone agreed on, the user's changes on their way, and the
// others with their work in progress and pointers (design of add-collaboration, "The room
// module and the transport"). Plain TypeScript between the engine and the transport; the
// engine knows nothing of rooms, the transport nothing of boards.
import { applyPatches, checkedEntry, decodePoints, IndexedObjects, isObject, mended, patchedIds, readStored, storedObject, storedPatch, textIn, toBase64, type Area, type BoardEntry, type Engine, type Other, type Patch, type Progress, type Shown, type TextPlace } from "../engine";
import type { RoomPictures } from "./pictures";
import { sameBoard } from "./sameBoard";
import { OUTDATED, SendError, type Incoming, type Outgoing, type Transport, type TransportState } from "./transport";

/** How often work in progress and the pointer are sent at most, in milliseconds (design,
 * "How often things are sent"). */
export const SEND_INTERVAL = 33;
/** How long to wait before sending again after the server could not be reached, in ms. */
export const RESEND_DELAY = 1000;

/** The most objects of a room's board and patches of one change (room-server spec, "Limits on a
 * room's board"). */
export interface RoomLimits {
  objects: number;
  patches: number;
}

/** The limits of a server started without options, used until a welcome names others. */
export const DEFAULT_LIMITS: RoomLimits = { objects: 20_000, patches: 40_000 };

const isLimit = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 1;

/** The limits a welcome names, or DEFAULT_LIMITS for each that is missing or not a whole number
 * from 1 (room-server spec, "The welcome names the room's limits"). */
export function limitsOf(raw: unknown): RoomLimits {
  const l = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  return { objects: isLimit(l.objects) ? l.objects : DEFAULT_LIMITS.objects, patches: isLimit(l.patches) ? l.patches : DEFAULT_LIMITS.patches };
}

/** The most characters of JSON of the work in progress that is sent, every SEND_INTERVAL: the others
 * see what is larger, such as a whole large board being dragged, once it is done. */
export const MAX_PROGRESS = 4 * 1024 * 1024;

/** The server's reason to refuse `patches` on a board of `objects` for the limits, or null when
 * it takes them: more patches, or more objects after them (shared-board spec, "The browser checks
 * a change against the room's limits"). `objects` is left as it is. */
export function exceedsLimits(objects: readonly BoardEntry[], patches: readonly Patch[], limits: RoomLimits): "too-many-patches" | "too-many-objects" | null {
  if (patches.length > limits.patches) return "too-many-patches";
  // Without an add the board cannot grow.
  if (!patches.some((p) => "add" in p)) return null;
  const after = [...objects];
  applyPatches(after, patches);
  return after.length > limits.objects ? "too-many-objects" : null;
}

export interface Person {
  client: string;
  name: string;
  colour: string;
  /** When this agent last got a picture of the board, as Date.now() (presence spec, "Who looked at a
   * picture"). */
  looked?: number;
  /** When this agent last got to know what the user has selected, as Date.now() (presence spec, "Who asked for
   * your selection"). */
  sawSelection?: number;
}

export interface RoomListener {
  /** The people in the room changed; `you` is the user. */
  people(people: Person[], you: Person): void;
  /** The room can be reached, is being reached again, is gone, or uses a newer malzeit. */
  state(state: TransportState): void;
  /** The board of the room arrived: `first` when the user just joined, else after a drop.
   * `shortLinks` says whether the server gives the room a short link when asked. */
  welcomed(first: boolean, shortLinks: boolean): void;
  /** The person the user follows, or null. */
  following(client: string | null): void;
  /** The server refused a change of the user's, for `reason` if it named one; it is taken back. */
  refused(reason: string | null): void;
  /** The server refused the picture of an image the user added; the image is taken back. */
  refusedPicture(status: number): void;
}

interface Pending {
  id: string;
  patches: Patch[];
  /** Set once the change went to the server, after its pictures. */
  sent?: true;
}

/** The properties that hold a text with boxes to tick: all but a connector have only the first. */
const TEXTS: readonly TextPlace[] = ["text", "startText", "endText"];

/** The ids of the objects with a text in `now` that is another than in `expected`. */
function othersTexts(expected: readonly BoardEntry[], now: readonly BoardEntry[]): string[] {
  const before = new IndexedObjects(expected);
  return now.filter((o) => TEXTS.some((place) => textIn(o, place) !== textIn(before.get(o.id), place))).map((o) => o.id);
}

const NO_PROGRESS: Progress = { objects: [], hidden: [] };

const NO_PICTURES: RoomPictures = { upload: async () => {}, arrived: () => {} };

/** The pictures the patches show: of added images, and set as an image's picture. */
function picturesOf(patches: readonly Patch[]): string[] {
  const names: string[] = [];
  for (const p of patches) {
    if ("add" in p && p.add.type === "image") names.push(p.add.picture);
    else if ("set" in p && typeof p.props.picture === "string") names.push(p.props.picture);
  }
  return names;
}

function randomId(bytes: number): string {
  // getRandomValues, not randomUUID: the page may not be a secure context.
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** A new id for this page in a room. */
export function newClientId(): string {
  return randomId(12);
}

/** Whether `v` is a part of the board with finite numbers. */
function isArea(v: unknown): v is Area {
  if (typeof v !== "object" || v === null) return false;
  const a = v as Record<string, unknown>;
  return [a.x, a.y, a.w, a.h].every((n) => typeof n === "number" && Number.isFinite(n));
}

function isPoint(v: unknown): v is { x: number; y: number } {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Record<string, unknown>;
  return [p.x, p.y].every((n) => typeof n === "number" && Number.isFinite(n));
}

/** An object from the room, or the grid's entry, as the engine holds it, or null when malzeit cannot draw it. The
 * room's messages carry it as files do, its points as compact text (ADR-6HRH9JCS); a stroke
 * a browser of version 3 left on the board before a newer one joined still has a list. */
function fromRoom(raw: unknown): BoardEntry | null {
  return readStored(raw, { either: true });
}

/** The props of a `set` from the room as the engine holds them, or null when its points are
 * not compact text that reads. */
function propsFromRoom(props: Record<string, unknown>): Record<string, unknown> | null {
  if (typeof props.points !== "string") return props;
  const points = decodePoints(props.points);
  return points && { ...props, points };
}

/**
 * The patches of a change from the room that malzeit can draw: an added object, and an object
 * after a `set`, must pass the file format's check (ADR-6HK9Y5RS). Every browser drops the same
 * ones, so all boards stay the same.
 */
export function drawablePatches(objects: readonly BoardEntry[], patches: unknown): Patch[] {
  if (!Array.isArray(patches)) return [];
  const work = new IndexedObjects(objects);
  const out: Patch[] = [];
  for (const raw of patches) {
    if (typeof raw !== "object" || raw === null) continue;
    const p = raw as Record<string, unknown>;
    let patch: Patch | null = null;
    if ("add" in p) {
      const object = fromRoom(p.add);
      const index = p.index;
      if (object) patch = typeof index === "number" && Number.isInteger(index) && index >= 0 ? { add: object, index } : { add: object };
    } else if ("remove" in p && typeof p.remove === "string") {
      patch = { remove: p.remove };
    } else if ("set" in p && typeof p.set === "string" && typeof p.props === "object" && p.props !== null && !Array.isArray(p.props)) {
      let props = propsFromRoom(p.props as Record<string, unknown>);
      const changed = props && work.afterSet(p.set, props);
      const checked = changed && checkedEntry(changed);
      // A browser of format 12 or older turns a shape into a rounded box; every newer one makes it
      // a rectangle with the radius it would have been drawn with (ADR-6HVT8MTV).
      if (props && props.shape === "roundrect" && checked && checked.type === "shape") props = { ...props, shape: checked.shape, radius: checked.radius ?? null };
      if (props && (!changed || checked)) patch = { set: p.set, props };
    }
    if (!patch) continue;
    work.apply(patch);
    out.push(patch);
  }
  return out;
}

export class RoomSession {
  readonly client: string;
  private confirmed: BoardEntry[] = [];
  private pending: Pending[] = [];
  /** Changes to send, in order; the pending changes not yet sent. */
  private outbox: Pending[] = [];
  private inFlight = false;
  private stopped = false;
  private joined = false;
  private state: TransportState = "connecting";
  /** Set while sending fails: no batch goes before this time (Date.now()). */
  private resendAt = 0;
  private you: Person | null = null;
  private limits: RoomLimits = DEFAULT_LIMITS;
  private readonly others = new Map<string, Person & { pointer: Other["pointer"]; view: Area | null; progress: Progress; editing: string | null }>();
  /** Who changed which object in the room's changes the engine has not had yet, by name: the
   * field of a text someone changed says who did (shared-board spec, "A text changed while it is
   * open"). */
  private changedBy = new Map<string, string>();
  private followed: string | null = null;
  private counter = 0;
  private lastProgress = JSON.stringify(NO_PROGRESS);
  private lastPresence = "";
  private boardDirty = false;
  /** The server sent what is on the board already: a change of the user's it confirmed, a change that
   * did nothing, or the same board with a new connection. */
  private echoed = false;
  private othersDirty = false;
  private frame = 0;
  private readonly timer: ReturnType<typeof setInterval>;
  private readonly stops: (() => void)[] = [];

  constructor(
    private readonly engine: Engine,
    private readonly transport: Transport,
    private readonly listener: RoomListener,
    client: string,
    private readonly pictures: RoomPictures = NO_PICTURES,
  ) {
    this.client = client;
    this.stops.push(engine.onChange((patches) => this.ownChange(patches)));
    const lookAway = () => {
      if (this.followed) this.follow(null);
    };
    this.stops.push(engine.onUserView(lookAway), engine.onNothingToEnd(lookAway));
    transport.onMessage((m) => this.receive(m));
    transport.onState((s) => this.setState(s));
    this.timer = setInterval(() => this.tick(), SEND_INTERVAL);
  }

  /** Follows the view of `client`, or stops following for null (presence spec). */
  follow(client: string | null): void {
    this.followed = client && this.others.has(client) ? client : null;
    const view = this.followed ? this.others.get(this.followed)?.view : null;
    if (view) this.engine.showArea(view);
    this.listener.following(this.followed);
  }

  /** Leaves the room: the others see the user go at once. A text or note still being written
   * is finished first, and every change of the user's the server has not confirmed goes with
   * the last batch, as the page may go before a batch on its way arrives. The server applies a
   * change it already has once. A change whose pictures have not gone yet stays behind, and so
   * does every change after it, so that no one gets a change before its picture or out of
   * order. `leave` comes last and always goes; the changes before it go as far as the page
   * can still send (`Transport.sendLast`). */
  leave(): void {
    this.engine.finishWriting();
    const messages: Outgoing[] = [];
    for (const change of this.pending) {
      if (!change.sent && picturesOf(change.patches).length) break;
      messages.push({ type: "change", id: change.id, patches: change.patches.map(storedPatch) });
    }
    messages.push({ type: "leave" });
    this.transport.sendLast(messages);
    this.stop();
  }

  stop(): void {
    this.stopped = true;
    clearInterval(this.timer);
    cancelAnimationFrame(this.frame);
    for (const stop of this.stops) stop();
    this.transport.close();
    this.engine.setOthers([]);
    this.engine.setLaserColor(null);
  }

  /** What the room's people look like right now, for the browser tests. */
  people(): { people: Person[]; you: Person | null; following: string | null; state: TransportState; pending: number } {
    return { people: this.list(), you: this.you, following: this.followed, state: this.shownState(), pending: this.pending.length };
  }

  // --- sending ----------------------------------------------------------------------------

  private ownChange(patches: Patch[]): void {
    const exceeds = exceedsLimits(this.board(), patches, this.limits);
    if (exceeds) {
      // The server would refuse it: take it back without sending it.
      this.boardDirty = true;
      this.schedule();
      this.listener.refused(exceeds);
      return;
    }
    const change = { id: `${this.client}-${++this.counter}`, patches };
    this.pending.push(change);
    this.outbox.push(change);
    this.flush();
  }

  private tick(): void {
    if (this.state !== "open" || !this.joined) return;
    this.flush();
  }

  /** Sends what is waiting, one batch at a time, so the server gets the user's messages in the
   * order they were made. */
  private flush(): void {
    if (this.inFlight || this.state !== "open" || !this.joined || Date.now() < this.resendAt) return;
    const sent = this.outbox.splice(0);
    const names = [...new Set(sent.flatMap((c) => picturesOf(c.patches)))];
    if (names.length) {
      // The pictures go first, so that no one gets a change before its picture (design of
      // add-images, "Rooms").
      this.inFlight = true;
      void this.uploadThenSend(sent, names);
      return;
    }
    this.send(sent);
  }

  private async uploadThenSend(sent: Pending[], names: string[]): Promise<void> {
    const results = await Promise.all(
      names.map((name) =>
        this.pictures.upload(name).then(
          () => null,
          (error: unknown) => (error instanceof SendError ? error.status : 0),
        ),
      ),
    );
    this.inFlight = false;
    if (results.some((status) => status === 0 || status === 403 || status === 404)) {
      // Not reached, or out of the room for now: everything goes again later, in order.
      const waiting = new Set(this.pending.map((c) => c.id));
      this.outbox = [...sent.filter((c) => waiting.has(c.id)), ...this.outbox];
      if (results.includes(0)) {
        const first = this.resendAt === 0;
        this.resendAt = Date.now() + RESEND_DELAY;
        if (first) this.listener.state(this.shownState());
      }
      return;
    }
    const refused = new Set(names.filter((_, i) => results[i] !== null));
    if (refused.size) {
      // The changes that show a refused picture are dropped, and the image leaves the board.
      const dropped = new Set(sent.filter((c) => picturesOf(c.patches).some((n) => refused.has(n))).map((c) => c.id));
      this.pending = this.pending.filter((c) => !dropped.has(c.id));
      sent = sent.filter((c) => !dropped.has(c.id));
      this.boardDirty = true;
      this.schedule();
      this.listener.refusedPicture(results.find((status) => status !== null)!);
    }
    if (this.state !== "open") {
      this.outbox = [...sent, ...this.outbox];
      return;
    }
    this.send(sent);
  }

  /** Sends the changes `sent` with the work in progress and the pointer, if anything moved. */
  private send(sent: Pending[]): void {
    const messages: Outgoing[] = [];
    for (const change of sent) {
      change.sent = true;
      messages.push({ type: "change", id: change.id, patches: change.patches.map(storedPatch) });
    }
    const { objects, hidden } = this.engine.progress();
    let progress = JSON.stringify({ objects: objects.map(storedObject), hidden });
    if (progress.length > MAX_PROGRESS) progress = JSON.stringify(NO_PROGRESS);
    if (progress !== this.lastProgress) {
      messages.push({ type: "progress", ...(JSON.parse(progress) as object) });
      this.lastProgress = progress;
    }
    const presence = JSON.stringify({ pointer: this.engine.pointerPosition(), view: this.engine.visibleArea(), editing: this.engine.writingObject() });
    // What the laser pointer drew goes along once and is not kept: whoever comes later sees nothing of it.
    const laser = this.engine.takeTrails();
    if (presence !== this.lastPresence || laser.length) {
      messages.push({ type: "presence", ...(JSON.parse(presence) as object), ...(laser.length && { laser }) });
      this.lastPresence = presence;
    }
    if (messages.length === 0) return;
    this.inFlight = true;
    this.transport.send(messages).then(
      () => {
        this.inFlight = false;
        if (this.resendAt) {
          this.resendAt = 0;
          this.listener.state(this.shownState());
        }
        // A change made meanwhile goes at once, not at the next tick.
        if (this.outbox.length) this.flush();
      },
      (error: unknown) => {
        this.inFlight = false;
        const status = error instanceof SendError ? error.status : 0;
        this.lastPresence = this.lastProgress = "";
        if (status === 0) {
          // The server was not reached: the changes go again in a moment, in the same order.
          // A change the server did get meanwhile it ignores.
          const waiting = new Set(this.pending.map((c) => c.id));
          this.outbox = [...sent.filter((c) => waiting.has(c.id)), ...this.outbox];
          const first = this.resendAt === 0;
          this.resendAt = Date.now() + RESEND_DELAY;
          if (first) this.listener.state(this.shownState());
          return;
        }
        if (status === 403 || status === 404) {
          // Out of the room for now: the pending changes go again once it is back (welcome).
          return;
        }
        if (status === OUTDATED) {
          // A newer malzeit joined the room and this page is out of it (rooms spec, "A room
          // that uses a newer malzeit").
          this.setState("outdated");
          return;
        }
        // Without a change, only work in progress was refused: the user has lost nothing.
        if (!sent.length) return;
        // Refused as wrong or too large: take the changes back.
        const refused = new Set(sent.map((c) => c.id));
        this.pending = this.pending.filter((c) => !refused.has(c.id));
        this.boardDirty = true;
        this.schedule();
        this.listener.refused(error instanceof SendError ? error.reason : null);
      },
    );
  }

  // --- receiving --------------------------------------------------------------------------

  private setState(state: TransportState): void {
    this.state = state;
    this.listener.state(this.shownState());
    if (state === "gone" || state === "outdated") this.stop();
  }

  /** The state to show: lost also while sending fails with the event stream still open. */
  private shownState(): TransportState {
    return this.state === "open" && this.resendAt ? "lost" : this.state;
  }

  private receive(m: Incoming): void {
    switch (m.type) {
      case "welcome":
        return this.welcome(m);
      case "outdated":
        return this.setState("outdated");
      case "change":
        return this.change(m);
      case "progress": {
        const other = this.others.get(String(m.from));
        if (!other) return;
        const objects = Array.isArray(m.objects) ? m.objects.map(fromRoom).filter((o) => o !== null).filter(isObject) : [];
        const hidden = Array.isArray(m.hidden) ? m.hidden.filter((id): id is string => typeof id === "string") : [];
        other.progress = { objects, hidden };
        this.othersDirty = true;
        return this.schedule();
      }
      case "presence": {
        const other = this.others.get(String(m.from));
        if (!other) return;
        other.pointer = isPoint(m.pointer) ? { x: m.pointer.x, y: m.pointer.y } : null;
        other.view = isArea(m.view) ? m.view : null;
        other.editing = typeof m.editing === "string" ? m.editing : null;
        if (m.laser !== undefined) this.engine.receiveTrails(other.client, m.laser);
        if (this.followed === other.client && other.view) this.engine.showArea(other.view);
        this.othersDirty = true;
        return this.schedule();
      }
      case "joined": {
        const person = asPerson(m);
        if (person && person.client !== this.client) {
          this.others.set(person.client, { ...person, pointer: null, view: null, progress: NO_PROGRESS, editing: null });
          this.peopleChanged();
        }
        return;
      }
      case "left": {
        const client = String(m.client);
        if (!this.others.delete(client)) return;
        if (this.followed === client) this.follow(null);
        this.othersDirty = true;
        this.schedule();
        this.peopleChanged();
        return;
      }
      case "looked": {
        const other = this.others.get(String(m.from));
        if (!other) return;
        if (m.selection === true) other.sawSelection = Date.now();
        else other.looked = Date.now();
        return this.peopleChanged();
      }
      case "draw":
        void this.draw(m);
        return;
      case "tell":
        // What an agent asked for (ADR-6J3ZCCPQ). As with a picture, a failed answer costs the user nothing.
        void this.transport.send([{ type: "told", id: m.id, selected: this.engine.getSelection() }]).catch(() => {});
        return;
    }
  }

  /** Draws the picture of the board an agent in the room asked for and sends it (ADR-6HZYZN9P): the
   * board as the server has confirmed it, since the one on screen stands still in a hidden page. It
   * goes beside the batches, so that a slow upload holds up no change. */
  private async draw(m: Incoming): Promise<void> {
    const shown: Shown = typeof m.frame === "string" ? { frame: m.frame } : isArea(m.area) ? { area: m.area } : null;
    const drawn = await this.engine.pictureOf(this.confirmed, shown).catch(() => null);
    const answer = drawn ? { picture: toBase64(drawn.png), area: drawn.area, missing: drawn.missing } : { picture: null };
    // When it does not arrive, the server asks another page.
    if (!this.stopped) await this.transport.send([{ type: "drawn", id: m.id, ...answer }]).catch(() => {});
  }

  private welcome(m: Incoming): void {
    const objects = (Array.isArray(m.objects) ? m.objects : []).map(fromRoom).filter((o) => o !== null);
    const you = asPerson(m.you);
    if (!you) return;
    this.you = you;
    this.engine.setLaserColor(you.colour);
    this.limits = limitsOf(m.limits);
    const shown = this.board();
    // The board as it would be had nobody else changed it since the drop.
    const expected = [...this.confirmed];
    this.confirmed = objects;
    // Changes that arrived before the drop are on the board already; the rest go again.
    const applied = new Set(Array.isArray(m.applied) ? m.applied : []);
    for (const c of this.pending) if (applied.has(c.id)) applyPatches(expected, c.patches);
    this.pending = this.pending.filter((c) => !applied.has(c.id));
    this.outbox = [...this.pending];
    this.resendAt = 0;
    const before = new Map(this.others);
    this.others.clear();
    for (const raw of Array.isArray(m.people) ? m.people : []) {
      const person = asPerson(raw);
      if (person && person.client !== this.client) {
        const known = before.get(person.client);
        this.others.set(person.client, known ? { ...known, ...person } : { ...person, pointer: null, view: null, progress: NO_PROGRESS, editing: null });
      }
    }
    if (this.followed && !this.others.has(this.followed)) this.follow(null);
    this.mendTicks(othersTexts(expected, objects));
    const first = !this.joined;
    this.joined = true;
    this.lastPresence = this.lastProgress = "";
    for (const o of objects) if (o.type === "image") this.pictures.arrived(o.picture);
    if (first) this.engine.load(this.board());
    else if (sameBoard(shown, this.board())) this.echoed = true;
    else this.boardDirty = true;
    this.othersDirty = true;
    this.schedule();
    this.peopleChanged();
    this.listener.welcomed(first, m.shortLinks === true);
    this.flush();
  }

  private change(m: Incoming): void {
    const patches = drawablePatches(this.confirmed, m.patches);
    const { applied } = applyPatches(this.confirmed, patches);
    for (const name of picturesOf(patches)) this.pictures.arrived(name);
    if (m.from === this.client) {
      const at = this.pending.findIndex((c) => c.id === m.id);
      if (at >= 0) this.pending.splice(at, 1);
      if (at === 0) {
        this.echoed = true;
        this.schedule();
        return;
      }
    } else {
      // Their change replaces what they showed while making it.
      const other = this.others.get(String(m.from));
      if (other) for (const id of patchedIds(patches)) this.changedBy.set(id, other.name);
      this.mendTicks(patches.flatMap((p) => ("set" in p && TEXTS.some((place) => place in p.props) ? [p.set] : [])));
      if (other && (other.progress.objects.length || other.progress.hidden.length)) {
        other.progress = NO_PROGRESS;
        this.othersDirty = true;
      }
    }
    // Nothing applies of a change to an object that was deleted before it came.
    if (applied.length) this.boardDirty = true;
    else this.echoed = true;
    this.schedule();
  }

  /** Puts the user's ticks on their way on the texts someone else gave the objects `ids`, which the
   * server put before them (shared-board spec, "Ticks that meet another change of the text"). */
  private mendTicks(ids: readonly string[]): void {
    // Few changes are on their way and fewer are ticks, while a welcome can bring thousands of texts.
    const ticked = new Set(this.pending.flatMap((c) => c.patches.flatMap((p) => ("set" in p && p.tick ? [p.set] : []))));
    for (const id of new Set(ids.filter((id) => ticked.has(id)))) {
      const patches = mended(this.confirmed, this.pending, id);
      if (patches.length) this.ownChange(patches);
    }
  }

  /** The board on screen: the confirmed board with the user's pending changes on top. */
  private board(): BoardEntry[] {
    const objects = [...this.confirmed];
    for (const change of this.pending) applyPatches(objects, change.patches);
    return objects;
  }

  /** Hands what arrived to the engine once per frame, board and others together, so that a
   * finished stroke never shows a frame without both its preview and itself. */
  private schedule(): void {
    if (!this.frame) this.frame = requestAnimationFrame(() => this.toEngine());
  }

  private toEngine(): void {
    this.frame = 0;
    if (this.boardDirty || this.echoed) {
      const changed = this.boardDirty;
      this.boardDirty = this.echoed = false;
      const changedBy = this.changedBy;
      this.changedBy = new Map();
      this.engine.receive(this.board(), changedBy, changed);
    }
    if (this.othersDirty) {
      this.othersDirty = false;
      this.engine.setOthers(
        [...this.others.values()].map((o) => ({ id: o.client, name: o.name, color: o.colour, pointer: o.pointer, progress: o.progress, editing: o.editing })),
      );
    }
  }

  private list(): Person[] {
    const others = [...this.others.values()].map(({ client, name, colour, looked, sawSelection }) => ({
      client,
      name,
      colour,
      ...(looked !== undefined && { looked }),
      ...(sawSelection !== undefined && { sawSelection }),
    }));
    return this.you ? [this.you, ...others] : others;
  }

  private peopleChanged(): void {
    if (this.you) this.listener.people(this.list(), this.you);
  }
}

function asPerson(v: unknown): Person | null {
  if (typeof v !== "object" || v === null) return null;
  const p = v as Record<string, unknown>;
  if (typeof p.client !== "string" || typeof p.name !== "string" || typeof p.colour !== "string") return null;
  if (!/^#[0-9a-f]{6}$/i.test(p.colour)) return null;
  return { client: p.client, name: p.name, colour: p.colour };
}
