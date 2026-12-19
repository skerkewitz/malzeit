import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Board, type Op } from "../src/engine/board";
import type { Engine, Other } from "../src/engine";
import type { Patch } from "../src/engine/patch";
import type { BoardObject } from "../src/engine/types";
import { drawablePatches, RoomSession } from "../src/room/session";
import { SendError, type Incoming, type Outgoing, type Transport, type TransportState } from "../src/room/transport";

const note = (id: string, x = 0): BoardObject => ({ id, type: "note", x, y: 0, w: 100, h: 100, text: "", color: "#ffec99" });
const stroke = (id: string): BoardObject => ({ id, type: "stroke", points: [0, 0, 10, 10], color: "#1e1e1e", width: 3 });

/** The engine as far as a room needs it, around the real board. */
class FakeEngine {
  readonly board = new Board();
  others: Other[] = [];
  shown: unknown = null;
  private readonly changeListeners: ((p: Patch[]) => void)[] = [];
  onChange(l: (p: Patch[]) => void) {
    this.changeListeners.push(l);
    return () => {};
  }
  onUserView() {
    return () => {};
  }
  load(objects: BoardObject[]) {
    this.board.replace(objects);
  }
  receive(objects: BoardObject[]) {
    this.board.receive(objects);
  }
  progress() {
    return { objects: [], hidden: [] };
  }
  pointerPosition() {
    return null;
  }
  visibleArea() {
    return { x: 0, y: 0, w: 100, h: 100 };
  }
  showArea(area: unknown) {
    this.shown = area;
  }
  setOthers(others: Other[]) {
    this.others = others;
  }
  /** The user makes a change, as a tool would. */
  make(op: Op) {
    const patches = this.board.commit(op);
    for (const l of this.changeListeners) l(patches);
  }
  move(id: string, props: Record<string, unknown>) {
    const before = this.board.objects.find((o) => o.id === id)!;
    this.make({ kind: "update", items: [{ before, after: { ...before, ...props } as BoardObject }] });
  }
  get ids() {
    return this.board.objects.map((o) => o.id);
  }
  at(id: string) {
    return this.board.objects.find((o) => o.id === id) as Record<string, unknown> | undefined;
  }
}

class FakeTransport implements Transport {
  readonly batches: Outgoing[][] = [];
  failWith: number | null = null;
  private message: (m: Incoming) => void = () => {};
  private stateListener: (s: TransportState) => void = () => {};
  async send(messages: Outgoing[]) {
    this.batches.push(messages);
    if (this.failWith !== null) throw new SendError(this.failWith);
  }
  sendLast(messages: Outgoing[]) {
    this.batches.push(messages);
  }
  onMessage(l: (m: Incoming) => void) {
    this.message = l;
  }
  onState(l: (s: TransportState) => void) {
    this.stateListener = l;
  }
  close() {}
  deliver(m: Incoming) {
    this.message(m);
  }
  state(s: TransportState) {
    this.stateListener(s);
  }
  changes() {
    return this.batches.flat().filter((m) => m.type === "change");
  }
}

let frames: FrameRequestCallback[] = [];
/** Runs what waits for the next animation frame. */
function frame() {
  const now = frames;
  frames = [];
  for (const f of now) f(0);
}
const settle = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  frames = [];
  globalThis.requestAnimationFrame = (f) => frames.push(f);
  globalThis.cancelAnimationFrame = () => {};
});

const sessions: RoomSession[] = [];
afterEach(() => {
  for (const s of sessions.splice(0)) s.stop();
});

const anna = { client: "anna", name: "Anna", colour: "#e03131" };
const stefan = { client: "stefan", name: "Stefan", colour: "#1971c2" };

async function join(objects: BoardObject[] = [note("n")]) {
  const engine = new FakeEngine();
  const transport = new FakeTransport();
  const session = new RoomSession(
    engine as unknown as Engine,
    transport,
    { people() {}, state() {}, welcomed() {}, following() {}, refused() {} },
    "anna",
  );
  sessions.push(session);
  transport.state("open");
  transport.deliver({ type: "welcome", seq: 0, objects, people: [anna, stefan], you: anna, applied: [] });
  frame();
  await settle();
  return { engine, transport, session };
}

/** The server's echo of the user's change number `n`, or a change from Stefan. */
const echo = (transport: FakeTransport, n: number) => {
  const change = transport.changes()[n];
  return { type: "change", from: "anna", id: change.id, patches: change.patches } as Incoming;
};
const fromStefan = (patches: Patch[]): Incoming => ({ type: "change", from: "stefan", id: "s" + Math.random(), patches });

describe("a room session", () => {
  it("shows the user's change at once, and it never goes away before its echo", async () => {
    const { engine, transport } = await join();
    engine.make({ kind: "add", items: [{ object: stroke("mine"), index: 1 }] });
    await settle();
    expect(engine.ids).toEqual(["n", "mine"]);
    expect(transport.changes()).toHaveLength(1);
    transport.deliver(fromStefan([{ add: stroke("theirs") }]));
    frame();
    expect(engine.ids.sort()).toEqual(["mine", "n", "theirs"]);
    transport.deliver(echo(transport, 0));
    frame();
    // The server put Stefan's stroke first; the board takes the server's order.
    expect(engine.ids).toEqual(["n", "theirs", "mine"]);
  });

  it("ends two changes of one property in the server's order", async () => {
    const first = await join();
    first.engine.move("n", { x: 10 });
    await settle();
    first.transport.deliver(fromStefan([{ set: "n", props: { x: 20 } }]));
    frame();
    // The user's own value stays while it is on its way…
    expect(first.engine.at("n")).toMatchObject({ x: 10 });
    first.transport.deliver(echo(first.transport, 0));
    frame();
    // …and wins, because the server put it last.
    expect(first.engine.at("n")).toMatchObject({ x: 10 });

    const second = await join();
    second.engine.move("n", { x: 10 });
    await settle();
    second.transport.deliver(echo(second.transport, 0));
    second.transport.deliver(fromStefan([{ set: "n", props: { x: 20 } }]));
    frame();
    expect(second.engine.at("n")).toMatchObject({ x: 20 });
  });

  it("keeps both of two changes to different properties", async () => {
    const { engine, transport } = await join();
    engine.move("n", { x: 50 });
    await settle();
    transport.deliver(fromStefan([{ set: "n", props: { color: "#a5d8ff" } }]));
    transport.deliver(echo(transport, 0));
    frame();
    expect(engine.at("n")).toMatchObject({ x: 50, color: "#a5d8ff" });
  });

  it("lets a delete win over a move", async () => {
    const { engine, transport } = await join([note("n"), note("m")]);
    engine.move("n", { x: 50 });
    await settle();
    transport.deliver(fromStefan([{ remove: "n" }]));
    frame();
    expect(engine.ids).toEqual(["m"]);
    transport.deliver(echo(transport, 0));
    frame();
    expect(engine.ids).toEqual(["m"]);
  });

  it("sends the changes made during a drop once the room is back, without those that arrived", async () => {
    const { engine, transport } = await join();
    transport.failWith = 0;
    engine.make({ kind: "add", items: [{ object: stroke("lost"), index: 1 }] });
    await settle();
    await settle();
    transport.state("lost");
    engine.make({ kind: "add", items: [{ object: stroke("later"), index: 2 }] });
    await settle();
    expect(engine.ids).toEqual(["n", "lost", "later"]);
    transport.failWith = null;
    const before = transport.batches.length;
    transport.state("open");
    // The first change did reach the server before the drop; the second did not.
    const ids = transport.changes().map((c) => c.id);
    transport.deliver({ type: "welcome", seq: 3, objects: [note("n"), stroke("lost"), stroke("theirs")], people: [anna, stefan], you: anna, applied: [ids[0]] });
    frame();
    const resent = transport.batches.slice(before).flat().filter((m) => m.type === "change");
    expect(resent.map((m) => (m.patches as Patch[])[0])).toEqual([{ add: stroke("later") }]);
    expect(engine.ids).toEqual(["n", "lost", "theirs", "later"]);
  });

  it("takes back a change the server refuses", async () => {
    const { engine, transport } = await join();
    transport.failWith = 413;
    engine.make({ kind: "add", items: [{ object: stroke("big"), index: 1 }] });
    await settle();
    await settle();
    frame();
    expect(engine.ids).toEqual(["n"]);
  });

  it("shows the others' work in progress until their change arrives", async () => {
    const { engine, transport } = await join();
    transport.deliver({ type: "progress", from: "stefan", objects: [stroke("s1")], hidden: ["n"] });
    frame();
    expect(engine.others.find((o) => o.id === "stefan")?.progress).toEqual({ objects: [stroke("s1")], hidden: ["n"] });
    transport.deliver(fromStefan([{ add: stroke("s1") }]));
    frame();
    expect(engine.others.find((o) => o.id === "stefan")?.progress).toEqual({ objects: [], hidden: [] });
    expect(engine.ids).toEqual(["n", "s1"]);
  });

  it("follows a person's view, and stops when they leave", async () => {
    const { engine, transport, session } = await join();
    session.follow("stefan");
    transport.deliver({ type: "presence", from: "stefan", pointer: { x: 1, y: 2 }, view: { x: 10, y: 20, w: 300, h: 200 } });
    expect(engine.shown).toEqual({ x: 10, y: 20, w: 300, h: 200 });
    transport.deliver({ type: "left", client: "stefan" });
    expect(session.people().following).toBeNull();
  });
});

describe("drawablePatches", () => {
  it("drops objects and properties malzeit cannot draw", async () => {
    const objects = [note("n")];
    expect(
      drawablePatches(objects, [
        { add: { id: "x", type: "unknown" } },
        { set: "n", props: { w: "wide" } },
        { set: "n", props: { x: 5 } },
        { remove: "n" },
        "junk",
      ]),
    ).toEqual([{ set: "n", props: { x: 5 } }, { remove: "n" }]);
  });
});
