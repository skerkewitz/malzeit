// Whether everyone in a room ends with the same board (shared-board spec, "The same board for
// everyone"; ADR-6HM0645P), tried with random runs. session.test.ts and the browser tests
// check examples; the mistakes in this kind of code sit in combinations nobody wrote an example
// for: a late joiner, an undo after a colleague's delete, a reconnect in the middle of a resend.
//
// A run is a list of steps. Each step is one thing that happens: a person draws, the server
// takes a POST, one event reaches one browser, a stream breaks. Real RoomSessions, each around
// a real Board, talk to a server written here after server/malzeit_server/rooms.py, through
// transports that deliver nothing by themselves. A generator picks the steps from a seed. When
// the steps are used up, everything still on its way is delivered. Then every browser must
// show the server's board, wait for none of its changes, and list the people the server
// lists. During the run the server must get each browser's changes in the order they were
// made, one POST at a time.
//
// That the boards agree does not say they agree on the right thing: which change wins is what
// patch.test.ts and session.test.ts check, and a few scenarios below. The server here applies
// patches with the browsers' own `applyPatches`, so a rule that differs between patch.ts and
// rooms.py does not show here either.
//
// A seed that fails is reported with its steps, cut down to the shortest run found that still
// fails. To see one seed again, with its steps printed:
//
//   CONVERGENCE_SEED=17 npx vitest run tests/convergence.test.ts
//
// CONVERGENCE_RUNS sets how many seeds run (the default is RUNS below), and CONVERGENCE_LOG=1
// prints the steps of the scenarios written by hand.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { arrange, type ArrangeCommand } from "../src/engine/arrange";
import { placesOf, type Change } from "../src/engine/board";
import type { Engine } from "../src/engine";
import { checkedObject, FORMAT_VERSION, readStored } from "../src/engine/format";
import { inOrder } from "../src/engine/order";
import { applyPatches, type Patch, type Props } from "../src/engine/patch";
import { DEFAULT_TEXT_SIZE, isShapeKind, MORE_SHAPES, SHAPE_KINDS, TEXT_SIZES } from "../src/engine/shapes";
import { COLORS, FILL_COLORS, NOTE_COLORS, TEXT_FONTS } from "../src/engine/style";
import type { BoardObject, PolygonCorner, ShapeObject, TextPlace } from "../src/engine/types";
import type { RoomPictures } from "../src/room/pictures";
import { RESEND_DELAY, RoomSession, SEND_INTERVAL } from "../src/room/session";
import { OUTDATED, SendError, type Incoming, type Outgoing, type Transport, type TransportState } from "../src/room/transport";
import { FakeEngine } from "./fakeEngine";
import { measure } from "./fakeToolContext";

const RUNS = 300;

// --- the server ------------------------------------------------------------------------------

// rooms.py is the reference for everything in this part: `FakeRoom` is its `Room` and
// `Stream` its `Stream`, method for method, without the threads. Left out is what no step
// reaches: the checks of a message's shape (the sessions send well-formed ones, and an unknown
// type throws here), the limit on a board's size, the pictures' bytes, a room that expires or
// makes way for a new one, which only happens to a room with nobody in it, and the timer that
// ends an `outdated` stream nobody reads (every browser here reads its stream). Patches
// are applied with `applyPatches` of patch.ts, whose rules `apply_patches` repeats in Python;
// server/tests checks the Python.

const COLOURS = ["#e03131", "#1971c2", "#2f9e44", "#e8590c", "#9c36b5", "#0c8599", "#c2255c", "#846358"];
const REMEMBERED_CHANGES = 1000;
const REMEMBERED_DEPARTED = 10_000;
/** MAX_WAITING: the most characters of events that wait for one stream. */
const MAX_WAITING = 2 * 4 * 1024 * 1024;

/** The events that wait for one event stream, in order, as the text that travels. The stream
 * ends when more than `limit` characters would wait: its browser does not keep up. */
class Stream {
  ended = false;
  private finishing = false;
  private waiting = 0;
  private readonly events: [string, number][] = [];

  constructor(private readonly limit: number) {}

  /** `put`: adds an event; false when the stream has ended, which it does here if the event
   * does not fit. The welcome is not `counted`. */
  put(data: string, counted = true): boolean {
    if (this.ended || this.finishing) return false;
    const size = counted ? data.length : 0;
    if (this.waiting + size > this.limit) {
      this.end();
      return false;
    }
    this.events.push([data, size]);
    this.waiting += size;
    return true;
  }

  /** `get`: the next event, null once the stream has ended, undefined when none waits. */
  get(): string | null | undefined {
    const next = this.events.shift();
    if (next) {
      this.waiting -= next[1];
      return next[0];
    }
    return this.ended || this.finishing ? null : undefined;
  }

  /** `finish`: the stream ends after the events that wait. */
  finish(): void {
    this.finishing = true;
  }

  /** `end`: what waited is dropped. */
  end(): void {
    this.ended = true;
    this.events.length = 0;
    this.waiting = 0;
  }

  /** Whether the browser has something to read: an event, or the end. */
  get readable(): boolean {
    return this.events.length > 0 || this.ended || this.finishing;
  }

  /** Whether events wait. */
  get full(): boolean {
    return this.events.length > 0;
  }
}

class ServerPerson {
  streams: Stream[] = [];
  applied: string[] = [];
  constructor(
    readonly client: string,
    readonly name: string,
    readonly colour: string,
    readonly version: number,
  ) {}
  shown() {
    return { client: this.client, name: this.name, colour: this.colour };
  }
}

class FakeRoom {
  objects: BoardObject[];
  seq = 0;
  /** `version`: the highest malzeit version sent to the room. */
  version: number;
  readonly people = new Map<string, ServerPerson>();
  /** The grace periods that run, oldest first. They all last the same time, so they end in
   * this order (`threading.Timer` in `close_stream`). */
  readonly graces: ServerPerson[] = [];
  /** `departed`: the applied change ids of the people who left, the one who left first
   * first, given back when the same client joins again. */
  private readonly departed = new Map<string, string[]>();
  private departedIds = 0;

  constructor(
    objects: BoardObject[],
    private readonly streamLimit: number,
    private readonly mark: (what: string) => void,
    version: number,
  ) {
    this.objects = [...objects];
    this.version = version;
  }

  private colour(): string {
    const used = new Set([...this.people.values()].map((p) => p.colour));
    return COLOURS.find((c) => !used.has(c)) ?? COLOURS[this.people.size % COLOURS.length];
  }

  private broadcast(event: Record<string, unknown>, skip?: string): void {
    const data = JSON.stringify(event);
    for (const person of this.people.values()) {
      if (person.client === skip) continue;
      for (const stream of [...person.streams]) {
        if (stream.put(data)) continue;
        // It did not keep up and has ended; the person may connect again.
        this.mark("the server ends a stream that does not keep up");
        this.detach(person, stream);
      }
    }
  }

  /** `join`: opens an event stream, whose first event is the welcome with the board; or the
   * status that refuses it. A lower version than the room's is refused, a higher one takes
   * the people of lower versions out first (`_outdate`). */
  join(client: string, name: string, version: number | undefined): Stream | number {
    if (version === undefined) return 404;
    if (version < this.version) return OUTDATED;
    if (version > this.version) {
      this.version = version;
      this.outdate();
    }
    let person = this.people.get(client);
    if (!person) {
      person = new ServerPerson(client, name, this.colour(), version);
      const applied = this.departed.get(client);
      if (applied) {
        this.departed.delete(client);
        this.departedIds -= applied.length;
        person.applied = applied;
        this.mark("a person who left gets their change ids back");
      }
      this.people.set(client, person);
      this.broadcast({ type: "joined", ...person.shown() }, client);
    }
    const stream = new Stream(this.streamLimit);
    person.streams.push(stream);
    stream.put(
      JSON.stringify({
        type: "welcome",
        seq: this.seq,
        objects: this.objects,
        people: [...this.people.values()].map((p) => p.shown()),
        you: person.shown(),
        applied: person.applied,
      }),
      false,
    );
    return stream;
  }

  /** `_outdate`: everyone below the room's version gets `outdated` on each stream, which
   * ends after it, and then leaves the room. */
  private outdate(): void {
    const data = JSON.stringify({ type: "outdated", version: this.version });
    const older = [...this.people.values()].filter((p) => p.version < this.version);
    for (const person of older) {
      const streams = person.streams;
      person.streams = [];
      for (const stream of streams) {
        stream.put(data, false);
        stream.finish();
      }
      this.mark("a person of an older version is taken out of the room");
    }
    for (const person of older) this.remove(person);
  }

  /** `close_stream`: an event stream ended. */
  closeStream(client: string, stream: Stream): void {
    const person = this.people.get(client);
    if (person) this.detach(person, stream);
  }

  /** `_detach`: takes the stream from the person; with none left, the grace period starts. */
  private detach(person: ServerPerson, stream: Stream): void {
    if (!person.streams.includes(stream)) return;
    person.streams = person.streams.filter((s) => s !== stream);
    if (person.streams.length === 0) this.graces.push(person);
  }

  /** `_leave_if_gone`, for the grace period that ends next. Returns whose it was. */
  graceEnded(): ServerPerson | undefined {
    const person = this.graces.shift();
    if (person && person.streams.length === 0 && this.people.get(person.client) === person) {
      this.mark("a person is out of the room after the grace period");
      this.remove(person);
    }
    return person;
  }

  private remove(person: ServerPerson): void {
    if (this.people.get(person.client) !== person) return;
    this.people.delete(person.client);
    for (const stream of person.streams) stream.end();
    person.streams = [];
    this.remember(person);
    this.broadcast({ type: "left", client: person.client });
  }

  /** `_remember`: keeps the applied ids of a person who left, within REMEMBERED_DEPARTED. */
  private remember(person: ServerPerson): void {
    if (person.applied.length === 0) return;
    this.departed.set(person.client, person.applied);
    this.departedIds += person.applied.length;
    while (this.departedIds > REMEMBERED_DEPARTED) {
      const [client, applied] = this.departed.entries().next().value!;
      this.departed.delete(client);
      this.departedIds -= applied.length;
    }
  }

  /** `handle`: a batch of messages from `client`, in order. Returns the HTTP status. */
  handle(client: string, messages: Outgoing[], version: number | undefined): number {
    if (version === undefined) return 404;
    if (version < this.version) return OUTDATED;
    const person = this.people.get(client);
    if (!person) return 403;
    for (const msg of messages) {
      switch (msg.type) {
        case "change":
          this.change(person, msg as Outgoing & { id: string; patches: Patch[] });
          break;
        case "progress":
          this.broadcast({ type: "progress", from: client, objects: msg.objects, hidden: msg.hidden }, client);
          break;
        case "presence":
          this.broadcast({ type: "presence", from: client, pointer: msg.pointer ?? null, view: msg.view ?? null }, client);
          break;
        case "leave":
          this.remove(person);
          return 204;
        default:
          throw new Error(`The server of this test does not know the message "${msg.type}"; rooms.py may have a new one.`);
      }
    }
    return 204;
  }

  /** `_change`: a change id seen before is ignored; any other is applied, numbered and sent
   * to everyone, its sender included. */
  private change(person: ServerPerson, msg: { id: string; patches: Patch[] }): void {
    if (person.applied.includes(msg.id)) {
      this.mark("a change sent again is ignored");
      return;
    }
    const objects = [...this.objects];
    applyPatches(objects, msg.patches);
    this.objects = objects;
    this.seq += 1;
    person.applied.push(msg.id);
    if (person.applied.length > REMEMBERED_CHANGES) person.applied.shift();
    this.broadcast({ type: "change", seq: this.seq, from: person.client, id: msg.id, patches: msg.patches });
  }
}

// --- the wires -------------------------------------------------------------------------------

// What can happen between a browser and the server, taken from transport.ts and handler.py:
//
// - A POST is one request with one answer. The session sends one at a time and waits for the
//   answer, so the POSTs of one browser reach the server in the order they were sent. A POST
//   can be lost on the way, or taken by the server with the answer lost; the browser cannot
//   tell the two apart (SendError with status 0) and sends the changes again.
// - The event stream is one connection: its events arrive in order, and when it breaks, the
//   ones not read yet are gone. The browser opens a new stream, which starts with a welcome.
//   The server notices a broken stream some time later, maybe after the new one is open, and
//   then waits the grace period before the person is out of the room.
// - POSTs and the stream are separate connections, as are the connections of different
//   browsers. Nothing orders the answer to a POST against the events, or one browser's POST
//   against another's.

interface Post {
  /** The request body, as the text that travels. */
  readonly body: string;
  /** Whether the browser waits for the answer; not for the last message of a page. */
  readonly awaited: boolean;
  /** The server's answer once it took the POST. */
  status: number | null;
  settle(status: number): void;
}

class Wire implements Transport {
  /** The POSTs on their way, oldest first. */
  readonly posts: Post[] = [];
  /** The event stream this browser reads, if one is open. */
  stream: Stream | null = null;
  private message: (m: Incoming) => void = () => {};
  private stateListener: (s: TransportState) => void = () => {};

  constructor(
    private readonly client: string,
    readonly version: number,
    private readonly problem: (what: string) => void,
  ) {}

  send(messages: Outgoing[]): Promise<void> {
    if (this.posts.some((p) => p.awaited)) this.problem(`${this.client} sends a POST before the last one was answered`);
    return new Promise<void>((resolve, reject) => {
      this.posts.push({
        body: JSON.stringify({ client: this.client, version: this.version, messages }),
        awaited: true,
        status: null,
        settle: (status) => (status === 204 ? resolve() : reject(new SendError(status))),
      });
    });
  }
  sendLast(messages: Outgoing[]): void {
    this.posts.push({ body: JSON.stringify({ client: this.client, version: this.version, messages }), awaited: false, status: null, settle: () => {} });
  }
  onMessage(l: (m: Incoming) => void): void {
    this.message = l;
  }
  onState(l: (s: TransportState) => void): void {
    this.stateListener = l;
  }
  close(): void {}
  deliver(m: Incoming): void {
    this.message(m);
  }
  state(s: TransportState): void {
    this.stateListener(s);
  }
}

/** The pictures of a room: an upload waits until a step says how it ends. */
class Uploads implements RoomPictures {
  readonly waiting: ((status: number) => void)[] = [];
  upload(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.waiting.push((status) => (status === 204 ? resolve() : reject(new SendError(status))));
    });
  }
  arrived(): void {}
}

// --- the steps -------------------------------------------------------------------------------

type Step =
  /** A person opens the room in a browser. With `sharing` it is the person who made the room
   * from their own board, which their browser shows already. */
  | { do: "join"; who: string; sharing?: true }
  /** The browser's event stream opens: for the first time, or again after it broke. */
  | { do: "connect"; who: string }
  /** The next event of the stream reaches the browser. */
  | { do: "event"; who: string }
  /** The stream breaks, as the browser sees it; the events not read yet are lost. */
  | { do: "cut"; who: string }
  /** The server notices a broken stream. */
  | { do: "notice"; who: string }
  /** The grace period that started first ends. */
  | { do: "grace" }
  /** The server takes the browser's oldest POST. */
  | { do: "post"; who: string }
  /** The answer to the oldest POST reaches the browser. */
  | { do: "answer"; who: string }
  /** The oldest POST fails in the browser: lost on the way, or its answer lost. */
  | { do: "lose-post"; who: string }
  /** The oldest upload of a picture ends well, or fails without the server reached. */
  | { do: "upload" | "lose-upload"; who: string }
  /** The browser draws a frame: what arrived since the last one shows on its board. */
  | { do: "frame"; who: string }
  /** Time passes for every browser: the sessions' timers run. */
  | { do: "wait"; ms: number }
  | { do: "add"; who: string; objects: BoardObject[] }
  /** Changes of properties; null takes a property away. */
  | { do: "change"; who: string; changes: { id: string; props: Props }[] }
  | { do: "remove"; who: string; ids: string[] }
  /** One object takes the place of another in one change, as a recognised shape does. */
  | { do: "replace"; who: string; id: string; object: BoardObject }
  /** Groups, orders or locks objects (arrange.ts). */
  | { do: "arrange"; who: string; command: ArrangeCommand; ids: string[] }
  /** New objects in place of the whole board in one change, as opening a file does. */
  | { do: "fill"; who: string; objects: BoardObject[] }
  | { do: "undo" | "redo"; who: string }
  /** Ctrl+click on the box on a line of a note. */
  | { do: "tick"; who: string; id: string; line: number; place?: TextPlace }
  /** A drag starts: the objects show changed on the person's screen only. */
  | { do: "drag"; who: string; changes: { id: string; props: Props }[] }
  /** The eraser passes over objects with the button held: they leave the person's screen. */
  | { do: "erase"; who: string; ids: string[] }
  /** The person lets go: the drag becomes a change. */
  | { do: "drop"; who: string }
  | { do: "leave"; who: string }
  /** A program that is not this malzeit sends a change. The generator never picks this. */
  | { do: "foreign"; who: string; patches: Patch[]; version?: number };

/** A run that can be played again: the board the room starts with, and what happens. */
interface Scenario {
  board: BoardObject[];
  steps: Step[];
  /** The most characters of events the server lets wait for one stream; MAX_WAITING if left
   * out. A run with a small number has streams that the server ends. */
  streamLimit?: number;
}

interface Member {
  readonly who: string;
  readonly engine: FakeEngine;
  readonly wire: Wire;
  readonly uploads: Uploads;
  readonly session: RoomSession;
  /** The frame the session asked for and the browser has not drawn yet. */
  frame: FrameRequestCallback | null;
  welcomed: boolean;
  gone: boolean;
  /** How many changes the person's engine reported. */
  changes: number;
}

/** Whose code runs right now, so that a frame it asks for is known to be theirs. */
let acting: Member | null = null;

/** Lets everything that waits on a settled promise run. */
const drained = () => new Promise<void>((resolve) => setImmediate(resolve));

const copy = <T>(value: T): T => structuredClone(value);

/** `value` with the keys of every object sorted, so that two boards compare as text. */
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (typeof value !== "object" || value === null) return value;
  const record = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.keys(record)
      .sort()
      .map((key) => [key, sorted(record[key])]),
  );
}

const asText = (value: unknown): string => JSON.stringify(sorted(value));

/** `objects` if this malzeit can draw each of them and would make it in this very form: the
 * check of the file format (format.ts, `checkedObject`) returns it unchanged. A step that
 * holds anything else is a mistake in the generator or in a scenario, and says so here. */
function drawn<T extends BoardObject>(objects: T[]): T[] {
  for (const o of objects) {
    if (asText(checkedObject(o)) !== asText(o)) throw new Error(`A step holds an object malzeit would not make: ${asText(o)}`);
  }
  return objects;
}

const counted = (n: number, what: string): string => `${n} ${what}${n === 1 ? "" : "s"}`;

const named = (objects: readonly BoardObject[]): string => objects.map((o) => `${o.type} ${o.id}`).join(", ");

function told(changes: readonly { id: string; props: Props }[]): string {
  return changes.map(({ id, props }) => `${id} (${Object.entries(props).map(([key, value]) => `${key}=${JSON.stringify(value)}`).join(" ")})`).join(", ");
}

function patchTold(patch: Patch): string {
  if ("add" in patch) return `add ${patch.add.id}${patch.index === undefined ? "" : ` at ${patch.index}`}`;
  if ("remove" in patch) return `remove ${patch.remove}`;
  return `set ${patch.set} ${Object.keys(patch.props).join(",")}`;
}

function messageTold(m: Outgoing | Incoming): string {
  if (m.type === "change") return `change ${String(m.id)} [${(m.patches as Patch[]).map(patchTold).join("; ")}]`;
  if (m.type === "welcome") return `the welcome (${counted((m.objects as unknown[]).length, "object")}, applied: ${(m.applied as string[]).join(" ") || "none"})`;
  if (m.type === "joined" || m.type === "left") return `${String(m.client)} ${m.type}`;
  return m.type;
}

/** A room with its server, its people and everything on the way between them. */
class World {
  readonly room: FakeRoom;
  readonly members = new Map<string, Member>();
  /** The streams that broke and the server has not noticed yet. */
  readonly broken: { who: string; stream: Stream }[] = [];
  readonly problems: string[] = [];
  readonly log: string[] = [];
  /** The browsers a room of a newer malzeit took out or refused, in that order. */
  readonly outdated: string[] = [];
  private foreign = 0;
  /** Per browser, the changes the server ever got and the number of the latest of them. */
  private readonly arrived = new Map<string, { ids: Set<string>; latest: number }>();

  constructor(
    private readonly board: BoardObject[],
    streamLimit: number,
    private readonly tally: Map<string, number> = new Map(),
  ) {
    this.room = new FakeRoom(copy(board), streamLimit, (what) => this.mark(what), FORMAT_VERSION);
  }

  private mark(what: string): void {
    this.tally.set(what, (this.tally.get(what) ?? 0) + 1);
  }

  live(): Member[] {
    return [...this.members.values()].filter((m) => !m.gone);
  }

  /** Does `step` if it can happen now, and says whether it did. */
  async apply(step: Step): Promise<boolean> {
    const line = this.take(step);
    if (line !== null) {
      this.log.push(line);
      this.mark(step.do);
      await drained();
      // A session that learnt that the room uses a newer malzeit has stopped: its page shows
      // the dialog and takes no part any more.
      for (const m of this.live()) {
        if (m.session.people().state !== "outdated") continue;
        m.gone = true;
        m.wire.stream = null;
        this.outdated.push(m.who);
        this.log.push(`${m.who}'s page says that the room uses a newer malzeit`);
      }
    }
    acting = null;
    return line !== null;
  }

  /** Does `step` and returns the line for the log, or null if it cannot happen now. */
  private take(step: Step): string | null {
    if (step.do === "wait") {
      vi.advanceTimersByTime(step.ms);
      return `${step.ms} ms pass`;
    }
    if (step.do === "grace") {
      const before = this.room.people.size;
      const person = this.room.graceEnded();
      if (!person) return null;
      return `the grace period of ${person.client} ends: ${this.room.people.size < before ? "out of the room" : "nothing to do"}`;
    }
    if (step.do === "join") return this.join(step.who, step.sharing === true);
    if (step.do === "foreign") {
      if (this.members.has(step.who)) return null;
      const version = step.version ?? FORMAT_VERSION;
      if (!this.room.people.has(step.who) && typeof this.room.join(step.who, step.who.toUpperCase(), version) === "number") return null;
      this.room.handle(step.who, [{ type: "change", id: `${step.who}-${++this.foreign}`, patches: copy(step.patches) }], version);
      const which = version === FORMAT_VERSION ? "not this malzeit" : `a malzeit of version ${version}`;
      return `${step.who}, ${which}, sends [${step.patches.map(patchTold).join("; ")}]`;
    }
    const m = this.members.get(step.who);
    if (!m) return null;
    acting = m;
    const { who } = m;
    const { engine, wire } = m;
    const screen = engine.board.objects;
    const shows = (id: string) => screen.some((o) => o.id === id);
    /** Whether the person can start something: in the room, and no drag running. */
    const free = !m.gone && engine.gestureKind === null;
    switch (step.do) {
      case "connect": {
        if (m.gone || wire.stream) return null;
        const joined = this.room.join(who, who.toUpperCase(), wire.version);
        if (typeof joined === "number") {
          // The transport asks the server why, and learns the same status.
          wire.state(joined === OUTDATED ? "outdated" : "gone");
          return `${who}'s stream is refused: ${joined}`;
        }
        wire.stream = joined;
        wire.state("open");
        return `${who}'s stream opens`;
      }
      case "event": {
        const data = wire.stream?.get();
        if (data === undefined) return null;
        if (data === null) {
          wire.stream = null;
          wire.state("lost");
          return `${who}'s stream ends: the server closed it`;
        }
        const message = JSON.parse(data) as Incoming;
        const pending = m.session.people().pending;
        wire.deliver(message);
        if (message.type === "welcome") {
          if (m.welcomed) this.mark("a welcome after a drop");
          if (m.session.people().pending < pending) this.mark("a welcome takes changes off the pending list");
          m.welcomed = true;
        }
        return `${who} gets ${messageTold(message)}`;
      }
      case "cut": {
        if (!wire.stream) return null;
        if (wire.stream.full) this.mark("events are lost with a broken stream");
        this.broken.push({ who, stream: wire.stream });
        wire.stream = null;
        wire.state("lost");
        return `${who}'s stream breaks`;
      }
      case "notice": {
        const at = this.broken.findIndex((b) => b.who === who);
        if (at < 0) return null;
        this.room.closeStream(who, this.broken.splice(at, 1)[0].stream);
        return `the server notices ${who}'s broken stream`;
      }
      case "post": {
        const post = wire.posts.find((p) => p.status === null);
        if (!post) return null;
        const body = JSON.parse(post.body) as { client: string; version: number; messages: Outgoing[] };
        this.inOrder(who, body.messages);
        post.status = this.room.handle(body.client, body.messages, body.version);
        if (post.status === 403) this.mark("a POST is refused: not in the room");
        if (!post.awaited) wire.posts.splice(wire.posts.indexOf(post), 1);
        return `the server takes ${who}'s POST (${body.messages.map(messageTold).join(", ")}): ${post.status}`;
      }
      case "answer": {
        if (wire.posts.length === 0 || wire.posts[0].status === null) return null;
        const post = wire.posts.shift()!;
        post.settle(post.status!);
        return `${who} gets the answer ${post.status}`;
      }
      case "lose-post": {
        const post = wire.posts.shift();
        if (!post) return null;
        post.settle(0);
        this.mark(post.status === null ? "a POST is lost on the way" : "the answer to a POST is lost");
        return post.status === null ? `${who}'s POST is lost on the way` : `the answer to ${who}'s POST is lost`;
      }
      case "upload":
      case "lose-upload": {
        const upload = m.uploads.waiting.shift();
        if (!upload) return null;
        upload(step.do === "upload" ? 204 : 0);
        return step.do === "upload" ? `${who}'s picture is on the server` : `${who}'s picture does not reach the server`;
      }
      case "frame": {
        const frame = m.frame;
        if (!frame) return null;
        const moving = engine.gestureKind === "move";
        m.frame = null;
        frame(0);
        if (moving && engine.gestureKind === null) this.mark("a drag ends because its object is gone");
        return `${who}'s browser draws a frame`;
      }
      case "add": {
        if (!free || step.objects.some((o) => shows(o.id))) return null;
        const top = screen.length;
        engine.make({ kind: "add", items: drawn(copy(step.objects)).map((object, i) => ({ object, index: top + i })) });
        return `${who} adds ${named(step.objects)}`;
      }
      case "change":
      case "drag": {
        if (!free) return null;
        const items: Change[] = [];
        for (const { id, props } of step.changes) {
          const before = screen.find((o) => o.id === id);
          if (!before) continue;
          // A `set` on a board of this one object gives the object with the props.
          const after = [before];
          applyPatches(after, [{ set: id, props: copy(props) }]);
          if (asText(after[0]) !== asText(before)) items.push({ before, after: after[0] });
        }
        drawn(items.map((item) => item.after));
        if (items.length === 0) return null;
        if (step.do === "drag") {
          engine.drag(items.map((item) => item.after));
          return `${who} starts to drag ${told(step.changes)}`;
        }
        engine.make({ kind: "update", items });
        return `${who} changes ${told(step.changes)}`;
      }
      case "remove": {
        const ids = step.ids.filter(shows);
        if (!free || ids.length === 0) return null;
        engine.make({ kind: "remove", items: placesOf(screen, ids) });
        return `${who} removes ${ids.join(", ")}`;
      }
      case "replace": {
        const at = screen.findIndex((o) => o.id === step.id);
        if (!free || at < 0 || shows(step.object.id)) return null;
        engine.make({
          kind: "batch",
          ops: [
            { kind: "remove", items: [{ object: screen[at], index: at }] },
            { kind: "add", items: [{ object: drawn([copy(step.object)])[0], index: at }] },
          ],
        });
        return `${who} puts ${named([step.object])} in the place of ${step.id}`;
      }
      case "arrange": {
        const op = free ? arrange(step.command, screen, new Set(step.ids), measure) : null;
        if (!op) return null;
        engine.make(op);
        return `${who} does "${step.command}" to ${step.ids.join(", ")}`;
      }
      case "fill": {
        if (!free || step.objects.some((o) => shows(o.id))) return null;
        engine.make({
          kind: "batch",
          ops: [
            { kind: "remove", items: placesOf(screen, screen.map((o) => o.id)) },
            { kind: "add", items: drawn(copy(step.objects)).map((object, index) => ({ object, index })) },
          ],
        });
        return `${who} puts ${named(step.objects)} in the place of the whole board`;
      }
      case "tick": {
        if (!free || !shows(step.id)) return null;
        const before = m.changes;
        engine.tick(step.id, step.line, step.place);
        return m.changes === before ? null : `${who} ticks line ${step.line} of ${step.id}`;
      }
      case "undo":
      case "redo": {
        if (!free || !(step.do === "undo" ? engine.board.canUndo : engine.board.canRedo)) return null;
        const before = m.changes;
        if (step.do === "undo") engine.undo();
        else engine.redo();
        if (m.changes === before) this.mark("an undo or redo changes nothing");
        return `${who} ${step.do}es${m.changes === before ? ", which changes nothing" : ""}`;
      }
      case "erase": {
        const ids = step.ids.filter(shows);
        if (m.gone || engine.gestureKind === "move" || ids.length === 0) return null;
        engine.erase(ids);
        return `${who} holds the eraser over ${ids.join(", ")}`;
      }
      case "drop": {
        if (m.gone || engine.gestureKind === null) return null;
        engine.drop();
        return `${who} lets go`;
      }
      case "leave": {
        if (!free) return null;
        m.session.leave();
        m.gone = true;
        if (wire.stream) this.broken.push({ who, stream: wire.stream });
        wire.stream = null;
        this.mark("a person leaves");
        return `${who} leaves`;
      }
    }
  }

  /** Checks that the server gets a browser's changes in the order they were made, which the
   * session promises (session.ts, `flush`): the boards would still agree otherwise, but on
   * something nobody drew. A session numbers its changes in its ids, `<client>-<n>`. A change
   * that comes again is not counted: the server ignores it. */
  private inOrder(who: string, messages: Outgoing[]): void {
    let seen = this.arrived.get(who);
    if (!seen) this.arrived.set(who, (seen = { ids: new Set(), latest: 0 }));
    for (const m of messages) {
      if (m.type !== "change") continue;
      const id = String(m.id);
      const n = Number(/-(\d+)$/.exec(id)?.[1]);
      if (Number.isNaN(n)) throw new Error(`The change id "${id}" does not end in a number; the check of the order needs another way to tell it.`);
      if (seen.ids.has(id)) continue;
      if (n < seen.latest) this.problems.push(`the server gets ${who}'s change ${id} after a later one`);
      seen.ids.add(id);
      seen.latest = Math.max(seen.latest, n);
    }
  }

  private join(who: string, sharing: boolean): string | null {
    if (this.members.has(who) || this.room.people.has(who)) return null;
    const engine = new FakeEngine();
    if (sharing) engine.load(copy(this.board));
    const wire = new Wire(who, FORMAT_VERSION, (what) => this.problems.push(what));
    const uploads = new Uploads();
    const session = new RoomSession(
      engine as unknown as Engine,
      wire,
      {
        people() {},
        state() {},
        welcomed() {},
        following() {},
        refused: (status) => this.problems.push(`the server refuses a change of ${who} with ${status}`),
        refusedPicture: (status) => this.problems.push(`the server refuses a picture of ${who} with ${status}`),
      },
      who,
      uploads,
    );
    const member: Member = { who, engine, wire, uploads, session, frame: null, welcomed: false, gone: false, changes: 0 };
    engine.onChange(() => {
      member.changes++;
      if (!member.welcomed) this.mark("a change before the welcome");
    });
    this.members.set(who, member);
    wire.state("connecting");
    if (this.room.seq > 0) this.mark("a person joins a room that has changes");
    return sharing ? `${who} shares a board of ${counted(this.board.length, "object")} and opens the room` : `${who} opens the room's link`;
  }

  /** Whether anything is still on its way. */
  private outstanding(): boolean {
    return (
      this.broken.length > 0 ||
      this.room.graces.length > 0 ||
      [...this.members.values()].some((m) => m.wire.posts.length > 0 || m.uploads.waiting.length > 0 || m.frame !== null || m.wire.stream?.readable === true || (!m.gone && !m.wire.stream))
    );
  }

  /** Ends the run: every drag ends, and then the network is well again until nothing moves
   * any more. Everything on its way arrives, and a browser without a stream gets one before
   * the server gives it up, as it does when nothing is wrong: a browser tries again after two
   * or three seconds, and the grace period is ten. */
  async finish(): Promise<void> {
    this.log.push("-- from here on everything arrives --");
    const all = [...this.members.keys()];
    for (const who of all) await this.apply({ do: "drop", who });
    for (let round = 0; round < 50; round++) {
      let moved = false;
      const each = async (step: Step): Promise<void> => {
        while (await this.apply(step)) moved = true;
      };
      for (const who of all) await each({ do: "connect", who });
      for (const who of all) {
        await each({ do: "upload", who });
        while ((await this.apply({ do: "post", who })) || (await this.apply({ do: "answer", who }))) moved = true;
      }
      for (const who of all) await each({ do: "event", who });
      // Again, for the browsers whose stream the server has just ended.
      for (const who of all) await each({ do: "connect", who });
      for (const who of all) await each({ do: "notice", who });
      await each({ do: "grace" });
      for (const who of all) await each({ do: "event", who });
      for (const who of all) await each({ do: "frame", who });
      // Long enough for a session to send again after a POST that failed.
      vi.advanceTimersByTime(RESEND_DELAY + SEND_INTERVAL);
      await drained();
      if (!moved && !this.outstanding()) return;
    }
    this.problems.push("the room does not come to rest");
  }

  /** Compares every board with the server's, and the people each browser lists. */
  check(): void {
    // The server keeps strokes as the browsers sent them, compact (ADR-6HRH9JCS); a browser
    // reads them as it reads every object from the room.
    // The server's list is in its own order; what shows follows the order keys (ADR-6HRMMRE9).
    const read = this.room.objects.map((o) => readStored(o, { either: true }));
    const server = asText(read.includes(null) ? read : inOrder(read as BoardObject[]));
    const people = asText([...this.room.people.values()].map((p) => p.shown()).sort((a, b) => a.client.localeCompare(b.client)));
    for (const m of this.live()) {
      if (asText(m.engine.board.objects) !== server) this.problems.push(`${m.who}'s board differs from the server's`);
      else if (asText(m.engine.board.sharedObjects()) !== server) this.problems.push(`${m.who}'s shared board differs from the server's`);
      const state = m.session.people();
      if (state.pending) this.problems.push(`${m.who} still waits for ${state.pending} of its changes`);
      if (asText([...state.people].sort((a, b) => a.client.localeCompare(b.client))) !== people) this.problems.push(`${m.who} lists other people than the server`);
    }
  }

  /** The boards at the end, one object a line. */
  boards(): string {
    const lines = (title: string, objects: readonly BoardObject[]) => [`  ${title}:`, ...objects.map((o) => `    ${asText(o)}`), ...(objects.length ? [] : ["    (empty)"])];
    return [...lines("the server", this.room.objects), ...this.live().flatMap((m) => lines(m.who, m.engine.board.objects))].join("\n");
  }

  /** Stops the sessions' timers. */
  close(): void {
    for (const m of this.live()) {
      acting = m;
      m.session.stop();
    }
    acting = null;
  }
}

interface Ending {
  problems: string[];
  log: string[];
  /** The steps that could not happen when their turn came, and were left out. */
  skipped: Step[];
  server: BoardObject[];
  boards: Map<string, BoardObject[]>;
  told: string;
  /** The browsers a room of a newer malzeit took out or refused. */
  outdated: string[];
}

function ending(world: World, skipped: Step[]): Ending {
  world.check();
  const end: Ending = {
    problems: world.problems,
    log: world.log,
    skipped,
    server: copy(world.room.objects),
    boards: new Map(world.live().map((m) => [m.who, copy(m.engine.board.objects)] as [string, BoardObject[]])),
    told: world.boards(),
    outdated: world.outdated,
  };
  world.close();
  return end;
}

/** Plays `scenario` to its end and says how it ended. */
async function play(scenario: Scenario): Promise<Ending> {
  const world = new World(scenario.board, scenario.streamLimit ?? MAX_WAITING);
  const skipped: Step[] = [];
  for (const step of scenario.steps) if (!(await world.apply(step))) skipped.push(step);
  await world.finish();
  return ending(world, skipped);
}

// --- the generator ---------------------------------------------------------------------------

/** Numbers from a seed (mulberry32), so that a run can be made again from its seed alone. */
class Random {
  constructor(private state: number) {}
  /** A number from 0 up to, not including, 1. */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** A whole number from 0 up to, not including, `n`. */
  below(n: number): number {
    return Math.floor(this.next() * n);
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
  pick<T>(list: readonly T[]): T {
    return list[this.below(list.length)];
  }
}

const LINE = COLORS.map((c) => c.value);
const PAPER = NOTE_COLORS.map((c) => c.value);
const WIDE = [1.5, 3, 6];
const SIZES = TEXT_SIZES;
const SAID = ["todo", "ask Anna", "two\nlines", "- [ ] a\n- [ ] b\n- [x] c", "- [ ] b\n- [ ] a"];
const WORDS = ["", ...SAID];
const POLYGONS: PolygonCorner[][] = [[[0.5, 0], [1, 1], [0, 1]], [[0, 0], [1, 0.25], [0.75, 1], [0, 0.5]]];
/** Which corners of a polygon are smooth; the last one names a place that the triangle lacks. */
const SMOOTH = [[0], [1, 2], [0, 3]];
const KINDS_OF_SHAPE = [...[...SHAPE_KINDS, ...MORE_SHAPES].map((k) => k.kind).filter(isShapeKind), "person" as const, "document" as const];
const MEANT = ["start", "step", "decision", "system", "store"] as const;
const RADII_KEPT: (number | [number, number, number, number])[] = [8, 9999, [0, 30, 0, 30]];
/** Fills as the page stores them: the ones it offers, and one with transparency. */
const FILLS = [...FILL_COLORS.map((c) => c.value), "#d0ebff80"];
/** The text sizes a shape stores; the default one is left out of the object. */
const TEXT_SIZES_KEPT = TEXT_SIZES.filter((size) => size !== DEFAULT_TEXT_SIZE);
const FONTS = TEXT_FONTS.map((f) => f.value);
const OUTLINES = ["dashed", "dotted", "none"] as const;
const ARCS = [{}, { arcStart: 0, arcEnd: 0 }, { arcEnd: 45, ends: "flat" }, { arcStart: 90, hole: 0.5 }] as const;
const FITS = ["grow", "overflow"] as const;
const SOURCES = ["graph TD; A-->B", "graph LR; A-->B-->C"];
const PICTURES = ["a", "b"].map((digit) => "sha256-" + digit.repeat(64));

const COMMANDS: ArrangeCommand[] = ["group", "group", "ungroup", "front", "forward", "backward", "back", "lock", "unlock", "unlock"];

/** How much of each kind of step a run has: the weights, and the group that a run's mood
 * makes more or less of. */
const KINDS: [Step["do"], number, "draw" | "net" | "fault" | "people"][] = [
  ["add", 10, "draw"],
  ["change", 14, "draw"],
  ["remove", 5, "draw"],
  ["replace", 2, "draw"],
  ["arrange", 8, "draw"],
  ["fill", 0.3, "draw"],
  ["tick", 8, "draw"],
  ["undo", 7, "draw"],
  ["redo", 6, "draw"],
  ["drag", 4, "draw"],
  ["erase", 2, "draw"],
  ["drop", 5, "draw"],
  ["connect", 8, "net"],
  ["event", 30, "net"],
  ["post", 14, "net"],
  ["answer", 12, "net"],
  ["upload", 6, "net"],
  ["frame", 14, "net"],
  ["wait", 5, "net"],
  ["cut", 2.5, "fault"],
  ["notice", 3, "fault"],
  ["grace", 1.5, "fault"],
  ["lose-post", 2.5, "fault"],
  ["lose-upload", 1, "fault"],
  ["join", 1.5, "people"],
  ["leave", 0.6, "people"],
];

const DRAWING = new Set(KINDS.filter((k) => k[2] === "draw").map((k) => k[0]));

const MOST_PEOPLE = 6;

/** The stream limit of the runs that have one in reach: a few changes that a browser has not
 * read. The real limit is far above anything these runs send. A batch of many changes goes
 * over the small one by itself, which no request does to the real one; all it means here is
 * that streams end more often. */
const SMALL_STREAM = 3000;

class Generator {
  private made = 0;
  private joined = 0;
  /** The objects touched last, by anyone. Half of the time a person picks one of these, so
   * that changes meet on one object far more often than chance alone would have it. */
  private recent: string[] = [];
  /** Who undid last. People undo several steps in a row, and only the older steps are likely
   * to meet what colleagues did since. */
  private undoing: string | null = null;
  /** How eagerly things are delivered in this run, and how often something breaks. */
  private readonly mood: Record<"draw" | "net" | "fault" | "people", number>;

  constructor(
    private readonly r: Random,
    private readonly world: World,
  ) {
    this.mood = { draw: 1, net: r.pick([0.3, 1, 1, 3]), fault: r.pick([0, 0.5, 1, 3]), people: 1 };
  }

  /** The board the room starts with: up to three objects. */
  board(): BoardObject[] {
    return Array.from({ length: this.r.below(4) }, () => this.fresh("o", []));
  }

  /** A step that may be possible now, or null when the kind picked has nothing to do. */
  step(): Step | null {
    const { r, world } = this;
    const live = world.live();
    // Someone who has not got the room's board yet mostly gets it soon: what a person draws
    // before that is on a board of their own, where little can meet.
    const outside = live.find((m) => !m.welcomed);
    if (outside && r.chance(0.5)) return { do: outside.wire.stream ? "event" : "connect", who: outside.who };
    if (this.undoing && r.chance(0.3)) return { do: "undo", who: this.undoing };
    // With fewer than two people in the room, the next one comes soon.
    const weight = ([kind, base, group]: (typeof KINDS)[number]) => base * this.mood[group] * (kind === "join" && live.length < 2 ? 20 : 1);
    let at = r.next() * KINDS.reduce((sum, kind) => sum + weight(kind), 0);
    const kind = (KINDS.find((k) => (at -= weight(k)) < 0) ?? KINDS[0])[0];
    if (kind === "wait") return { do: "wait", ms: r.pick([SEND_INTERVAL, SEND_INTERVAL, SEND_INTERVAL, 300, RESEND_DELAY]) };
    if (kind === "grace") return { do: "grace" };
    if (kind === "join") {
      if (this.joined >= MOST_PEOPLE || live.length >= 4) return null;
      const who = "abcdef"[this.joined++];
      return who === "a" ? { do: "join", who, sharing: true } : { do: "join", who };
    }
    const everyone = [...world.members.values()];
    const m = r.pick(KINDS.find((k) => k[0] === kind)![2] === "draw" || kind === "leave" ? live : everyone);
    if (!m) return null;
    const { who } = m;
    const screen = m.engine.board.objects;
    const some = (most: number): BoardObject[] => {
      const count = Math.min(screen.length, 1 + r.below(most));
      const from = [...screen];
      return Array.from({ length: count }, () => {
        const met = from.filter((o) => this.recent.includes(o.id));
        return from.splice(met.length && r.chance(0.5) ? from.indexOf(r.pick(met)) : r.below(from.length), 1)[0];
      });
    };
    switch (kind) {
      case "add":
        return { do: "add", who, objects: Array.from({ length: r.chance(0.2) ? 2 : 1 }, () => this.fresh(who, screen)) };
      case "fill":
        return { do: "fill", who, objects: Array.from({ length: 1 + r.below(2) }, () => this.fresh(who, [])) };
      case "replace":
        return screen.length ? { do: "replace", who, id: r.pick(screen).id, object: this.fresh(who, screen) } : null;
      case "arrange":
        return screen.length ? { do: "arrange", who, command: r.pick(COMMANDS), ids: some(3).map((o) => o.id) } : null;
      case "change":
        return screen.length ? { do: "change", who, changes: some(2).map((o) => ({ id: o.id, props: r.chance(0.5) ? this.moved(o, screen) : this.restyled(o, screen) })) } : null;
      case "tick": {
        const lists = screen.filter((o) => "text" in o && o.text?.includes("["));
        return lists.length ? { do: "tick", who, id: r.pick(lists).id, line: r.below(3) } : null;
      }
      case "drag":
        return screen.length ? { do: "drag", who, changes: some(2).map((o) => ({ id: o.id, props: this.moved(o, screen) })) } : null;
      case "remove":
      case "erase":
        return screen.length ? { do: kind, who, ids: some(2).map((o) => o.id) } : null;
      case "foreign":
        return null;
      default:
        return { do: kind, who };
    }
  }

  /** Notes what a step that happened touched. */
  did(step: Step): void {
    const ids = "objects" in step ? step.objects.map((o) => o.id) : "changes" in step ? step.changes.map((c) => c.id) : "object" in step ? [step.object.id] : [];
    this.recent = [...ids, ...this.recent.filter((id) => !ids.includes(id))].slice(0, 4);
    if (step.do === "undo") this.undoing = step.who;
    else if ("who" in step && step.who === this.undoing && DRAWING.has(step.do)) this.undoing = null;
  }

  private id(who: string): string {
    return `${who}${++this.made}`;
  }

  private binding(others: readonly BoardObject[]): { id: string; fx: number; fy: number } | null {
    const boxes = others.filter((o) => o.type !== "connector" && o.type !== "stroke");
    return boxes.length ? { id: this.r.pick(boxes).id, fx: this.r.pick([0, 0.5, 1]), fy: this.r.pick([0, 0.5, 1]) } : null;
  }

  /** A new object of a random type, as a tool would make it. */
  private fresh(who: string, others: readonly BoardObject[]): BoardObject {
    const { r } = this;
    const id = this.id(who);
    const x = r.below(40) * 10;
    const y = r.below(30) * 10;
    const w = 40 + r.below(12) * 10;
    const h = 40 + r.below(12) * 10;
    const color = r.pick(LINE);
    const width = r.pick(WIDE);
    switch (r.pick(["note", "note", "stroke", "shape", "shape", "line", "line", "text", "mermaid", "image"])) {
      case "stroke":
        return { id, type: "stroke", points: [x, y, x + r.below(50), y + r.below(50), x + r.below(90), y + r.below(90)], color, width };
      case "shape": {
        // Properties at their default are left out, as the tools leave them out.
        const shape: ShapeObject = { id, type: "shape", shape: r.pick(KINDS_OF_SHAPE), x, y, w, h, color, width };
        if (shape.shape === "polygon") shape.corners = r.pick(POLYGONS);
        if (shape.shape === "polygon" && r.chance(0.5)) shape.smooth = r.pick(SMOOTH);
        if (r.chance(0.4)) shape.fill = r.pick(FILLS);
        if (shape.shape === "arc") Object.assign(shape, r.pick(ARCS));
        if (r.chance(0.3)) shape.outline = r.pick(OUTLINES);
        if (r.chance(0.4)) shape.text = r.pick(SAID);
        if (r.chance(0.2)) shape.textSize = r.pick(TEXT_SIZES_KEPT);
        if (r.chance(0.3)) shape.font = r.pick(FONTS);
        if (r.chance(0.2)) shape.fit = r.pick(FITS);
        if (shape.shape === "rect" && r.chance(0.3)) shape.radius = r.pick(RADII_KEPT);
        if (r.chance(0.2)) shape.meaning = r.pick(MEANT);
        return shape;
      }
      case "line": {
        const line: BoardObject = { id, type: "connector", x1: x, y1: y, x2: x + w, y2: y + h, color, width };
        if (r.chance(0.5)) line.endHead = r.pick(["arrow", "triangle", "hollow-diamond"] as const);
        if (r.chance(0.3)) line.route = r.pick(["elbow", "curve"] as const);
        if (r.chance(0.3)) line.bend = r.below(9) * 10 - 40;
        if (line.route === "elbow" && r.chance(0.5)) line.legs = [{ axis: "x", t: 0, d: 24 }, { axis: "y", t: 0.25, d: r.below(9) * 10 - 40 }];
        const end = r.chance(0.5) ? this.binding(others) : null;
        if (end) line.end = end;
        return line;
      }
      case "text":
        return { id, type: "text", x, y, text: r.pick(SAID), size: r.pick(SIZES), color };
      case "mermaid":
        return { id, type: "mermaid", x, y, w, h, source: r.pick(SOURCES) };
      case "image": {
        const image: BoardObject = { id, type: "image", x, y, w, h, picture: r.pick(PICTURES) };
        if (r.chance(0.5)) image.name = "photo.png";
        return image;
      }
      default:
        return { id, type: "note", x, y, w, h, text: r.pick(WORDS), color: r.pick(PAPER) };
    }
  }

  /** New values for where `o` is or how large, as a move, a resize or a dragged line end
   * gives them. */
  private moved(o: BoardObject, others: readonly BoardObject[]): Props {
    const { r } = this;
    const dx = (1 + r.below(9)) * 10;
    const dy = (1 + r.below(9)) * 10;
    switch (o.type) {
      case "stroke":
        return { points: o.points.map((p, i) => p + (i % 2 ? dy : dx)) };
      case "connector": {
        if (r.chance(0.4)) return { x1: o.x1 + dx, y1: o.y1 + dy, x2: o.x2 + dx, y2: o.y2 + dy, start: null, end: null };
        const which = r.pick(["start", "end"] as const);
        const point = which === "start" ? { x1: o.x1 + dx, y1: o.y1 + dy } : { x2: o.x2 + dx, y2: o.y2 + dy };
        return { ...point, [which]: r.chance(0.6) ? this.binding(others.filter((other) => other.id !== o.id)) : null };
      }
      case "text":
        return { x: o.x + dx, y: o.y + dy };
      default:
        return r.chance(0.6) ? { x: o.x + dx, y: o.y + dy } : { x: o.x + dx, y: o.y + dy, w: o.w + dx, h: o.h + dy };
    }
  }

  /** New values for how `o` looks or what it says. */
  private restyled(o: BoardObject, others: readonly BoardObject[]): Props {
    const { r } = this;
    switch (o.type) {
      case "note":
        return r.pick<Props>([{ text: r.pick(WORDS) }, { color: r.pick(PAPER) }, { font: r.pick([...FONTS, null]) }]);
      case "text":
        return r.pick<Props>([{ text: r.pick(SAID) }, { color: r.pick(LINE) }, { size: r.pick(SIZES) }, { font: r.pick([...FONTS, null]) }]);
      case "shape":
        // null takes a property away, which is how a shape holds a default.
        return r.pick<Props>([
          { color: r.pick(LINE) },
          { width: r.pick(WIDE) },
          { shape: r.pick(KINDS_OF_SHAPE.filter((k) => k !== "polygon")) },
          { shape: "polygon", corners: r.pick(POLYGONS) },
          { smooth: r.pick([...SMOOTH, null]) },
          { shape: "rect", corners: null, smooth: null },
          { fill: r.pick([...FILLS, null]) },
          { outline: r.pick([...OUTLINES, null]) },
          { arcStart: r.pick([0, 90, null]) },
          { arcEnd: r.pick([0, 45, null]) },
          { hole: r.pick([0.5, null]) },
          { ends: r.pick(["flat", null]) },
          { text: r.pick([...SAID, null]) },
          { textSize: r.pick([...TEXT_SIZES_KEPT, null]) },
          { font: r.pick([...FONTS, null]) },
          { fit: r.pick([...FITS, null]) },
          { radius: r.pick([...RADII_KEPT, null]) },
          { meaning: r.pick([...MEANT, null]) },
          { shape: "diamond", radius: null, meaning: "decision" },
        ]);
      case "mermaid":
        return r.chance(0.7) ? { source: r.pick(SOURCES) } : this.moved(o, others);
      case "image":
        return r.pick<Props>([{ name: "plan.png" }, { name: null }, { description: r.pick(WORDS) }, { description: null }]);
      default:
        return r.chance(0.5) ? { color: r.pick(LINE) } : { width: r.pick(WIDE) };
    }
  }
}

/** The run of `seed`, played to its end. */
async function run(seed: number, tally: Map<string, number>): Promise<{ scenario: Scenario; end: Ending }> {
  const r = new Random(seed);
  const length = r.pick([30, 60, 120, 200]);
  // In one run of four the server lets little wait for a stream, so that it ends the streams
  // of browsers that read slowly.
  const scenario: Scenario = r.chance(0.25) ? { board: [], steps: [], streamLimit: SMALL_STREAM } : { board: [], steps: [] };
  const world = new World(scenario.board, scenario.streamLimit ?? MAX_WAITING, tally);
  // The world is made first, so that the generator can look at it; the board is filled before
  // anyone joins.
  const generator = new Generator(r, world);
  scenario.board.push(...generator.board());
  world.room.objects = copy(scenario.board);
  for (let tries = 0; scenario.steps.length < length && tries < length * 20; tries++) {
    const step = generator.step();
    if (step && (await world.apply(step))) {
      scenario.steps.push(step);
      generator.did(step);
    }
  }
  await world.finish();
  return { scenario, end: ending(world, []) };
}

/** The shortest part of `scenario` found that still ends with a problem: steps are left out,
 * many at a time and then one by one, as long as the rest still fails. */
async function reduced(scenario: Scenario): Promise<Scenario> {
  let { steps } = scenario;
  let trials = 0;
  const fails = async (shorter: Step[]): Promise<boolean> => ++trials < 3000 && (await play({ ...scenario, steps: shorter })).problems.length > 0;
  for (let size = Math.ceil(steps.length / 2); size >= 1; ) {
    let cut = false;
    for (let at = 0; at < steps.length; ) {
      const shorter = [...steps.slice(0, at), ...steps.slice(at + size)];
      if (await fails(shorter)) {
        steps = shorter;
        cut = true;
      } else at += size;
    }
    if (size === 1 && !cut) break;
    size = size === 1 ? 1 : Math.ceil(size / 2);
  }
  // What is left may hold steps that never happen; the report shows only those that do.
  const end = await play({ ...scenario, steps });
  return { ...scenario, steps: steps.filter((step) => !end.skipped.includes(step)) };
}

function numbered(log: readonly string[]): string {
  return log.map((line, i) => `  ${String(i + 1).padStart(3)}  ${line}`).join("\n");
}

/** What to print for a seed that failed: the problems, the shortest run found that shows
 * them, and the whole run. */
async function report(seed: number, scenario: Scenario, end: Ending): Promise<string> {
  const short = await reduced(scenario);
  const shortEnd = await play(short);
  return [
    `Seed ${seed}: ${end.problems.join("; ")}.`,
    `To see it again: CONVERGENCE_SEED=${seed} npx vitest run tests/convergence.test.ts`,
    "",
    `The shortest run found that still fails (${shortEnd.problems.join("; ")}):`,
    `  the room starts with: ${named(short.board) || "an empty board"}`,
    numbered(shortEnd.log),
    shortEnd.told,
    "",
    "The same as a scenario, to keep as a test with `play`:",
    JSON.stringify(short),
    "",
    `The whole run of seed ${seed}:`,
    `  the room starts with: ${named(scenario.board) || "an empty board"}`,
    numbered(end.log),
    end.told,
  ].join("\n");
}

// --- the tests -------------------------------------------------------------------------------

beforeAll(() => {
  // The sessions' timers and clock stand still until a step moves them. setImmediate stays
  // real: `drained` waits with it.
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "setTimeout", "clearTimeout", "Date"] });
  globalThis.requestAnimationFrame = (frame) => {
    if (!acting) throw new Error("A session asked for a frame outside a step, so the test cannot tell whose it is.");
    acting.frame = frame;
    return 1;
  };
  globalThis.cancelAnimationFrame = () => {
    if (acting) acting.frame = null;
  };
});

afterAll(() => {
  vi.useRealTimers();
});

const note = (id: string, props: Partial<{ x: number; text: string; color: string }> = {}): BoardObject => ({ id, type: "note", x: 0, y: 0, w: 100, h: 100, text: "", color: PAPER[0], ...props });

/** `a` makes the room from its board and is in it, with nothing on the way: after the welcome
 * a session says where its pointer and view are, and the next change would wait for the
 * answer to that. */
const alone: Step[] = [
  { do: "join", who: "a", sharing: true },
  { do: "connect", who: "a" },
  { do: "event", who: "a" },
  { do: "post", who: "a" },
  { do: "answer", who: "a" },
];

/** The room made by `a` from `board` and joined by `b`, both with the board on screen and
 * nothing on the way. */
const together = (board: BoardObject[]): Scenario => ({
  board,
  steps: [
    ...alone,
    { do: "join", who: "b" },
    { do: "connect", who: "b" },
    { do: "event", who: "b" },
    { do: "post", who: "b" },
    { do: "answer", who: "b" },
    // a hears that b joined, and b's work in progress and pointer.
    { do: "event", who: "a" },
    { do: "event", who: "a" },
    { do: "event", who: "a" },
  ],
});

/** Plays `steps` after `start`, and fails if one of them could not happen: a scenario written
 * by hand that skips a step tests something else than it says. */
async function played(start: Scenario, steps: Step[]): Promise<Ending> {
  const end = await play({ ...start, steps: [...start.steps, ...steps] });
  expect(end.skipped).toEqual([]);
  if (process.env.CONVERGENCE_LOG) console.log(numbered(end.log));
  return end;
}

describe("a room, step by step", () => {
  it("gives a late joiner the changes that were on their way when they joined", async () => {
    const end = await played({ board: [note("n")], steps: alone }, [
      { do: "change", who: "a", changes: [{ id: "n", props: { x: 50 } }] },
      // b's welcome is made before the server has a's change, and read after.
      { do: "join", who: "b" },
      { do: "connect", who: "b" },
      { do: "post", who: "a" },
      { do: "event", who: "b" },
      { do: "frame", who: "b" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.boards.get("b")).toEqual([note("n", { x: 50 })]);
  });

  it("drops an undo whose object a colleague deleted, on every board", async () => {
    const end = await played(together([note("n"), note("m")]), [
      { do: "change", who: "a", changes: [{ id: "n", props: { x: 50 } }] },
      { do: "post", who: "a" },
      { do: "event", who: "b" },
      { do: "frame", who: "b" },
      { do: "remove", who: "b", ids: ["n"] },
      // a undoes the move before b's delete arrives: the server puts the delete first.
      { do: "post", who: "b" },
      { do: "undo", who: "a" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.server).toEqual([note("m")]);
  });

  const LIST = "- [ ] a\n- [ ] b";
  const BOTH = "- [x] a\n- [x] b";

  it("keeps two ticks of one note that cross on the network", async () => {
    const end = await played(together([note("n", { text: LIST })]), [
      { do: "tick", who: "a", id: "n", line: 0 },
      { do: "tick", who: "b", id: "n", line: 1 },
      { do: "post", who: "b" },
      { do: "post", who: "a" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.server).toEqual([note("n", { text: BOTH })]);
  });

  it("keeps both ticks when one waits for a new stream", async () => {
    const end = await played(together([note("n", { text: LIST })]), [
      { do: "tick", who: "a", id: "n", line: 0 },
      { do: "cut", who: "a" },
      { do: "lose-post", who: "a" },
      { do: "tick", who: "b", id: "n", line: 1 },
      { do: "post", who: "b" },
      { do: "wait", ms: RESEND_DELAY },
      { do: "connect", who: "a" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.server).toEqual([note("n", { text: BOTH })]);
  });

  it("keeps ticks in the text at an end of a connector that cross, and one that waits for a new stream", async () => {
    const arrow = (endText: string): BoardObject => ({ id: "l", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, color: LINE[0], width: 3, markdown: true, text: LIST, endText });
    const crossing = await played(together([arrow(LIST)]), [
      { do: "tick", who: "a", id: "l", line: 0, place: "endText" },
      { do: "tick", who: "b", id: "l", line: 1, place: "endText" },
      { do: "post", who: "b" },
      { do: "post", who: "a" },
    ]);
    const waiting = await played(together([arrow(LIST)]), [
      { do: "tick", who: "a", id: "l", line: 0, place: "endText" },
      { do: "cut", who: "a" },
      { do: "lose-post", who: "a" },
      { do: "tick", who: "b", id: "l", line: 1, place: "endText" },
      { do: "post", who: "b" },
      { do: "wait", ms: RESEND_DELAY },
      { do: "connect", who: "a" },
    ]);
    for (const end of [crossing, waiting]) {
      expect(end.problems).toEqual([]);
      expect(end.server).toEqual([arrow(BOTH)]);
    }
  });

  it("leaves a shape without text when a tick crosses a colleague's deleting it", async () => {
    const shape: BoardObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 100, color: LINE[0], width: 3 };
    const end = await played(together([{ ...shape, text: LIST }]), [
      { do: "tick", who: "a", id: "s", line: 0 },
      { do: "change", who: "b", changes: [{ id: "s", props: { text: null } }] },
      { do: "post", who: "b" },
      { do: "post", who: "a" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.server).toEqual([shape]);
  });

  it("undoes only the own tick after a colleague ticked", async () => {
    const end = await played(together([note("n", { text: LIST })]), [
      { do: "tick", who: "a", id: "n", line: 0 },
      { do: "post", who: "a" },
      { do: "event", who: "b" },
      { do: "frame", who: "b" },
      { do: "tick", who: "b", id: "n", line: 1 },
      { do: "post", who: "b" },
      { do: "event", who: "a" },
      { do: "event", who: "a" },
      { do: "frame", who: "a" },
      { do: "undo", who: "a" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.server).toEqual([note("n", { text: "- [ ] a\n- [x] b" })]);
  });

  it("does not apply a change twice when its answer and the stream are lost together", async () => {
    const end = await played(together([note("n")]), [
      { do: "change", who: "a", changes: [{ id: "n", props: { x: 50 } }] },
      { do: "post", who: "a" },
      { do: "cut", who: "a" },
      { do: "lose-post", who: "a" },
      // b moves the note on; a's change, sent again after the drop, must not move it back.
      { do: "event", who: "b" },
      { do: "frame", who: "b" },
      { do: "change", who: "b", changes: [{ id: "n", props: { x: 90 } }] },
      { do: "post", who: "b" },
      { do: "wait", ms: RESEND_DELAY },
      { do: "connect", who: "a" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.server).toEqual([note("n", { x: 90 })]);
  });

  it("does not apply a change twice when its sender was out of the room in between", async () => {
    const end = await played(together([note("n")]), [
      // a's move is applied, and a's stream and the answer to a's POST are lost together.
      { do: "change", who: "a", changes: [{ id: "n", props: { x: 50 } }] },
      { do: "post", who: "a" },
      { do: "cut", who: "a" },
      { do: "lose-post", who: "a" },
      // a stays away longer than the grace period.
      { do: "notice", who: "a" },
      { do: "grace" },
      // b moves the note on; a's move, sent again when a is back, must not move it back.
      { do: "event", who: "b" },
      { do: "frame", who: "b" },
      { do: "change", who: "b", changes: [{ id: "n", props: { x: 90 } }] },
      { do: "post", who: "b" },
      { do: "wait", ms: RESEND_DELAY },
      { do: "connect", who: "a" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.server).toEqual([note("n", { x: 90 })]);
  });

  it("ends two resizes of one circle with one person's size on every board (move-and-resize spec, 'Two resize one circle')", async () => {
    const circle: BoardObject = { id: "c", type: "shape", shape: "ellipse", x: 0, y: 0, w: 200, h: 200, color: COLORS[0].value, width: 2, keepRatio: true };
    const end = await played(together([circle]), [
      // Each resizes before hearing of the other's resize.
      { do: "change", who: "a", changes: [{ id: "c", props: { w: 100, h: 100 } }] },
      { do: "change", who: "b", changes: [{ id: "c", props: { x: -50, y: -50, w: 300, h: 300 } }] },
      { do: "post", who: "a" },
      { do: "post", who: "b" },
      { do: "event", who: "a" },
      { do: "frame", who: "a" },
      { do: "event", who: "b" },
      { do: "frame", who: "b" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.server).toEqual([{ ...circle, x: -50, y: -50, w: 300, h: 300 }]);
  });

  it("ends a drag whose object a colleague deleted, and keeps the delete", async () => {
    const end = await played(together([note("n"), note("m")]), [
      { do: "drag", who: "a", changes: [{ id: "n", props: { x: 50 } }] },
      { do: "remove", who: "b", ids: ["n"] },
      { do: "post", who: "b" },
      { do: "event", who: "a" },
      { do: "frame", who: "a" },
    ]);
    expect(end.problems).toEqual([]);
    expect(end.server).toEqual([note("m")]);
  });
});

describe("a room, with random steps", () => {
  const only = process.env.CONVERGENCE_SEED;
  const runs = Number(process.env.CONVERGENCE_RUNS ?? RUNS);

  // A run takes about 10 ms; the time allowed is far more, for a slow machine and for cutting
  // a failing run down.
  it.skipIf(only !== undefined)(`ends ${runs} random runs with the same board on every browser and the server`, { timeout: 120_000 + runs * 100 }, async () => {
    const tally = new Map<string, number>();
    const failed: number[] = [];
    let first: { seed: number; scenario: Scenario; end: Ending } | null = null;
    for (let seed = 1; seed <= runs; seed++) {
      const { scenario, end } = await run(seed, tally);
      if (end.problems.length === 0) continue;
      failed.push(seed);
      first ??= { seed, scenario, end };
    }
    if (first) {
      throw new Error(`${failed.length} of ${runs} seeds fail: ${failed.join(", ")}.\n\n${await report(first.seed, first.scenario, first.end)}`);
    }
    // The runs are worth something only while they reach the cases they are for. If the
    // generator stops producing one of these, this says so.
    if (runs >= RUNS) {
      const missing = REACHED.filter((what) => !tally.has(what));
      expect(missing).toEqual([]);
    }
  });

  it.skipIf(only === undefined)(`ends the run of seed ${only} with the same board on every browser and the server`, { timeout: 120_000 }, async () => {
    const seed = Number(only);
    const { scenario, end } = await run(seed, new Map());
    if (end.problems.length) throw new Error(await report(seed, scenario, end));
    console.log(`Seed ${seed}:\n  the room starts with: ${named(scenario.board) || "an empty board"}\n${numbered(end.log)}\n${end.told}`);
  });
});

/** What the random runs must reach at least once, steps aside. */
const REACHED = [
  "a change before the welcome",
  "a person joins a room that has changes",
  "a person leaves",
  "a change sent again is ignored",
  "a POST is lost on the way",
  "the answer to a POST is lost",
  "a POST is refused: not in the room",
  "events are lost with a broken stream",
  "a welcome after a drop",
  "the server ends a stream that does not keep up",
  "a welcome takes changes off the pending list",
  "a person is out of the room after the grace period",
  "a person who left gets their change ids back",
  "a drag ends because its object is gone",
  "an undo or redo changes nothing",
  ...KINDS.map(([kind]) => kind),
];

describe("a room and a change its browsers cannot draw", () => {
  // Each browser leaves out what it cannot draw (session.ts, `drawablePatches`), and the
  // server keeps what it gets. Two versions of malzeit in one room would end with different
  // boards that way; the room takes no browser of an older version, so it takes the older one
  // out before the newer one's change can reach it (ADR-6HR66APX).
  it("takes a browser of an older version out of the room before a newer one's change reaches it", async () => {
    const end = await played({ board: [note("n")], steps: alone }, [
      // x is a malzeit that draws one version more, which has this colour.
      { do: "foreign", who: "x", version: FORMAT_VERSION + 1, patches: [{ set: "n", props: { color: "teal" } }] },
      { do: "event", who: "a" },
    ]);
    expect(end.outdated).toEqual(["a"]);
    expect(end.log).toContain("a gets outdated");
    expect(end.log.filter((line) => line.startsWith("a gets change"))).toEqual([]);
    expect(end.server).toEqual([note("n", { color: "teal" })]);
    expect(end.problems).toEqual([]);
  });

  it("refuses a browser of an older version that joins after a newer one", async () => {
    const end = await played({ board: [note("n")], steps: [] }, [
      { do: "foreign", who: "x", version: FORMAT_VERSION + 1, patches: [{ set: "n", props: { color: "teal" } }] },
      { do: "join", who: "b" },
      { do: "connect", who: "b" },
    ]);
    expect(end.outdated).toEqual(["b"]);
    expect(end.problems).toEqual([]);
  });

  // Accepted, and not covered by the version check: a program that is not malzeit, or a
  // broken one, sends something this malzeit cannot draw under the room's own version. The
  // server keeps it, the browsers in the room leave the `set` out and keep the note as it was,
  // and a browser that joins later cannot draw the note and drops it. The record names this
  // case (ADR-6HR66APX); handling it would take the server knowing what can be drawn.
  it("accepted: a sender that is not malzeit leaves the server, the browsers in the room and a late joiner with three different boards", async () => {
    const end = await played({ board: [note("n")], steps: alone }, [
      { do: "foreign", who: "x", patches: [{ set: "n", props: { color: "teal" } }] },
      { do: "join", who: "b" },
      { do: "connect", who: "b" },
    ]);
    expect(end.server).toEqual([note("n", { color: "teal" })]);
    expect(end.boards.get("a")).toEqual([note("n")]);
    expect(end.boards.get("b")).toEqual([]);
    expect(end.problems).toEqual(["a's board differs from the server's", "b's board differs from the server's"]);
  });
});
