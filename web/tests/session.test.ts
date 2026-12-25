import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import type { Patch } from "../src/engine/patch";
import type { BoardObject } from "../src/engine/types";
import type { RoomPictures } from "../src/room/pictures";
import { DEFAULT_LIMITS, drawablePatches, exceedsLimits, limitsOf, MAX_PROGRESS, RoomSession, SEND_INTERVAL } from "../src/room/session";
import { encodePoints } from "../src/engine/strokes";
import { SendError, type Incoming } from "../src/room/transport";
import { FakeEngine } from "./fakeEngine";
import { FakeTransport } from "./fakeTransport";

const note = (id: string, x = 0): BoardObject => ({ id, type: "note", x, y: 0, w: 100, h: 100, text: "", color: "#ffec99" });
const stroke = (id: string): BoardObject => ({ id, type: "stroke", points: [0, 0, 10, 10], color: "#1e1e1e", width: 3 });
/** The stroke as the room's messages carry it, its points as compact text (ADR-6HRH9JCS). */
const sent = (id: string) => ({ ...stroke(id), points: encodePoints([0, 0, 10, 10]) });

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

/** Lets the time between two batches pass, for a session that was made after `stepwise`. */
const step = () => vi.advanceTimersByTimeAsync(SEND_INTERVAL);
const stepwise = () => vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });

const sessions: RoomSession[] = [];
afterEach(() => {
  vi.useRealTimers();
  for (const s of sessions.splice(0)) s.stop();
});

const anna = { client: "anna", name: "Anna", colour: "#e03131" };
const stefan = { client: "stefan", name: "Stefan", colour: "#1971c2" };

/** The room's pictures: uploads wait until `finish` is called, with a status for each. */
class FakePictures implements RoomPictures {
  readonly uploads: string[] = [];
  readonly arrivals: string[] = [];
  private readonly waiting: (() => void)[] = [];
  status = new Map<string, number>();
  upload(name: string) {
    this.uploads.push(name);
    return new Promise<void>((resolve, reject) => {
      this.waiting.push(() => {
        const status = this.status.get(name);
        if (status === undefined) resolve();
        else reject(new SendError(status));
      });
    });
  }
  arrived(name: string) {
    this.arrivals.push(name);
  }
  finish() {
    for (const f of this.waiting.splice(0)) f();
  }
}

async function join(objects: BoardObject[] = [note("n")], pictures = new FakePictures(), limits?: unknown) {
  const engine = new FakeEngine();
  const transport = new FakeTransport();
  const refusedPictures: number[] = [];
  const refused: (string | null)[] = [];
  const session = new RoomSession(
    engine as unknown as Engine,
    transport,
    { people() {}, state() {}, welcomed() {}, following() {}, refused: (reason) => refused.push(reason), refusedPicture: (status) => refusedPictures.push(status) },
    "anna",
    pictures,
  );
  sessions.push(session);
  transport.state("open");
  transport.deliver({ type: "welcome", seq: 0, objects, people: [anna, stefan], you: anna, applied: [], ...(limits === undefined ? {} : { limits }) });
  frame();
  await settle();
  return { engine, transport, session, pictures, refusedPictures, refused };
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

  it("tells the engine of a change when someone else made one, not when the user's own is confirmed", async () => {
    const { engine, transport } = await join();
    const before = engine.boardChanges;
    engine.move("n", { x: 10 });
    await settle();
    transport.deliver(echo(transport, 0));
    frame();
    expect(engine.boardChanges).toBe(before);
    engine.move("n", { x: 20 });
    await settle();
    // Both within one frame.
    transport.deliver(fromStefan([{ add: stroke("theirs") }]));
    transport.deliver(echo(transport, 1));
    frame();
    expect(engine.boardChanges).toBe(before + 1);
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
    expect(resent.map((m) => (m.patches as Patch[])[0])).toEqual([{ add: sent("later") }]);
    expect(engine.ids).toEqual(["n", "lost", "theirs", "later"]);
  });

  describe("when the connection comes back", () => {
    const back = (transport: FakeTransport, objects: unknown[], applied: string[] = []) => {
      transport.state("lost");
      transport.state("open");
      transport.deliver({ type: "welcome", seq: 9, objects, people: [anna, stefan], you: anna, applied });
      frame();
    };

    it("tells the engine of no change when the board is the same", async () => {
      const { engine, transport } = await join([note("n"), stroke("s")]);
      const before = engine.boardChanges;
      back(transport, [note("n"), sent("s")]);
      expect(engine.boardChanges).toBe(before);
      expect(engine.ids).toEqual(["n", "s"]);
    });

    it("tells the engine of a change when an object is another, is gone, is new or lies elsewhere in the order", async () => {
      for (const objects of [[note("n", 5), sent("s")], [note("n")], [note("n"), sent("s"), note("m")], [sent("s"), note("n")], [note("n"), { ...sent("s"), points: encodePoints([0, 0, 10, 11]) }]]) {
        const { engine, transport } = await join([note("n"), stroke("s")]);
        const before = engine.boardChanges;
        back(transport, objects);
        expect(engine.boardChanges).toBe(before + 1);
        expect(engine.ids).toEqual(objects.map((o) => o.id));
      }
    });

    it("takes an object as the same that a change left with a property which says nothing", async () => {
      const { engine, transport } = await join();
      transport.deliver(fromStefan([{ set: "n", props: { locked: false } }]));
      frame();
      const before = engine.boardChanges;
      back(transport, [{ ...note("n"), locked: false }]);
      expect(engine.boardChanges).toBe(before);
    });

    it("tells of no change for the user's own, whether they arrived before the drop or go again, and of one for another's beside them", async () => {
      for (const theirs of [[], [note("theirs")]]) {
        const { engine, transport } = await join();
        transport.hold = true;
        engine.make({ kind: "add", items: [{ object: stroke("arrived"), index: 1 }] });
        engine.make({ kind: "add", items: [{ object: stroke("waits"), index: 2 }] });
        engine.move("n", { x: 10 });
        await settle();
        const before = engine.boardChanges;
        back(transport, [note("n"), sent("arrived"), ...theirs], [transport.changes()[0].id as string]);
        expect(engine.boardChanges).toBe(before + theirs.length);
        expect(engine.ids).toEqual(["n", "arrived", ...theirs.map((o) => o.id), "waits"]);
      }
    });

    it("still tells of a change that came just before the drop, in the same frame", async () => {
      const { engine, transport } = await join();
      const before = engine.boardChanges;
      transport.deliver(fromStefan([{ add: stroke("theirs") }]));
      back(transport, [note("n"), sent("theirs")]);
      expect(engine.boardChanges).toBe(before + 1);
    });
  });

  it("tells the engine of no change when someone else's does nothing, as their move of an object deleted meanwhile", async () => {
    const { engine, transport } = await join();
    const before = engine.boardChanges;
    transport.deliver(fromStefan([{ set: "gone", props: { x: 20 } }]));
    frame();
    expect(engine.boardChanges).toBe(before);
  });

  it("finishes the writing when the user leaves, and the last batch carries it with every change not yet confirmed", async () => {
    const { engine, transport, session } = await join();
    transport.hold = true;
    engine.make({ kind: "add", items: [{ object: stroke("on its way"), index: 1 }] });
    await settle();
    // A note still open: finishing it is a change, made while the first batch is on its way.
    engine.writing = () => engine.move("n", { text: "Last words" });
    session.leave();
    expect(transport.last!.map((m) => m.type)).toEqual(["change", "change", "leave"]);
    expect(transport.last!.map((m) => (m.patches as Patch[] | undefined)?.[0])).toEqual([
      { add: sent("on its way") },
      { set: "n", props: { text: "Last words" } },
      undefined,
    ]);
  });

  it("takes back a change the server refuses, and hands on its reason", async () => {
    const { engine, transport, refused } = await join();
    transport.failWith = 413;
    transport.reason = "request-too-large";
    engine.make({ kind: "add", items: [{ object: stroke("big"), index: 1 }] });
    await settle();
    await settle();
    frame();
    expect(engine.ids).toEqual(["n"]);
    expect(refused).toEqual(["request-too-large"]);
  });

  it("takes back a change with more patches than the room takes, for that reason", async () => {
    const { engine, transport, refused } = await join([note("a"), note("b")], new FakePictures(), { objects: 3, patches: 2 });
    engine.make({ kind: "batch", ops: [{ kind: "remove", items: [{ object: note("a"), index: 0 }, { object: note("b"), index: 1 }] }, { kind: "add", items: [{ object: note("x"), index: 0 }] }] });
    await settle();
    frame();
    expect(engine.ids).toEqual(["a", "b"]);
    expect(refused).toEqual(["too-many-patches"]);
    expect(transport.changes()).toHaveLength(0);
  });

  it("does not send work in progress as large as a board", async () => {
    const { engine, transport } = await join();
    const progress = () => transport.batches.flat().filter((m) => m.type === "progress");
    engine.progress = () => ({ objects: [{ ...note("n"), text: "x".repeat(MAX_PROGRESS) } as BoardObject], hidden: [] });
    engine.make({ kind: "add", items: [{ object: note("a"), index: 1 }] });
    await settle();
    expect(transport.changes()).toHaveLength(1);
    expect(progress().map((m) => m.objects)).not.toContainEqual([expect.objectContaining({ id: "n" })]);
    engine.progress = () => ({ objects: [note("n")], hidden: [] });
    engine.make({ kind: "add", items: [{ object: note("b"), index: 2 }] });
    await settle();
    expect(progress().at(-1)!.objects).toEqual([expect.objectContaining({ id: "n" })]);
  });

  it("takes back a change over the limits the welcome names without sending it, and sends one within them", async () => {
    const { engine, transport, refused } = await join([note("a"), note("b")], new FakePictures(), { objects: 3, patches: 2 });
    engine.make({ kind: "add", items: [{ object: note("x"), index: 2 }, { object: note("y"), index: 3 }] });
    await settle();
    frame();
    expect(engine.ids).toEqual(["a", "b"]);
    expect(refused).toEqual(["too-many-objects"]);
    expect(transport.changes()).toHaveLength(0);
    engine.make({ kind: "add", items: [{ object: note("x"), index: 2 }] });
    await settle();
    frame();
    expect(engine.ids).toEqual(["a", "b", "x"]);
    expect(transport.changes()).toHaveLength(1);
    // The pending change counts: one more would make four.
    engine.make({ kind: "add", items: [{ object: note("y"), index: 3 }] });
    await settle();
    frame();
    expect(engine.ids).toEqual(["a", "b", "x"]);
    expect(refused).toEqual(["too-many-objects", "too-many-objects"]);
    expect(transport.changes()).toHaveLength(1);
  });

  it("sends a change above the default limits when the welcome names larger ones", async () => {
    const board = Array.from({ length: DEFAULT_LIMITS.objects }, (_, i) => note(`o${i}`));
    const { engine, transport, refused } = await join(board, new FakePictures(), { objects: DEFAULT_LIMITS.objects + 10, patches: DEFAULT_LIMITS.patches });
    engine.make({ kind: "add", items: [{ object: note("x"), index: board.length }] });
    await settle();
    expect(transport.changes()).toHaveLength(1);
    expect(refused).toEqual([]);
  });

  it("uses the default limits when the welcome names none", async () => {
    const board = Array.from({ length: DEFAULT_LIMITS.objects }, (_, i) => note(`o${i}`));
    const { engine, transport, refused } = await join(board);
    engine.make({ kind: "add", items: [{ object: note("x"), index: board.length }] });
    await settle();
    expect(transport.changes()).toHaveLength(0);
    expect(refused).toEqual(["too-many-objects"]);
  });

  it("stops when the room says it uses a newer malzeit, and leaves the board as it is", async () => {
    const { engine, transport, session } = await join();
    transport.deliver({ type: "outdated", version: 4 });
    expect(session.people().state).toBe("outdated");
    const before = transport.batches.length;
    engine.make({ kind: "add", items: [{ object: stroke("after"), index: 1 }] });
    await settle();
    expect(transport.batches.length).toBe(before);
    expect(engine.ids).toEqual(["n", "after"]);
  });

  it("stops when a POST is refused because the room uses a newer malzeit, and keeps the change on screen", async () => {
    const { engine, transport, session } = await join();
    transport.failWith = 409;
    engine.make({ kind: "add", items: [{ object: stroke("mine"), index: 1 }] });
    await settle();
    await settle();
    frame();
    expect(session.people().state).toBe("outdated");
    expect(engine.ids).toEqual(["n", "mine"]);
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

  it("keeps the others' work in progress as it was when only a pointer moves, so the board is not drawn again", async () => {
    const { engine, transport } = await join();
    transport.deliver({ type: "progress", from: "stefan", objects: [stroke("s1")], hidden: [] });
    frame();
    const drawing = engine.others.find((o) => o.id === "stefan")!.progress;
    transport.deliver({ type: "presence", from: "stefan", pointer: { x: 40, y: 50 }, view: null });
    frame();
    const after = engine.others.find((o) => o.id === "stefan")!;
    expect(after.pointer).toEqual({ x: 40, y: 50 });
    expect(after.progress).toBe(drawing);
    transport.deliver({ type: "progress", from: "stefan", objects: [stroke("s1")], hidden: [] });
    frame();
    expect(engine.others.find((o) => o.id === "stefan")!.progress).not.toBe(drawing);
  });

  it("sends the object the user writes in with the pointer, and hands the engine what the others write in", async () => {
    const { engine, transport } = await join();
    engine.writingId = "n";
    engine.make({ kind: "add", items: [{ object: stroke("mine"), index: 1 }] });
    await settle();
    expect(transport.batches.flat().filter((m) => m.type === "presence").pop()).toMatchObject({ editing: "n" });
    transport.deliver({ type: "presence", from: "stefan", pointer: null, view: null, editing: "n" });
    frame();
    expect(engine.others.find((o) => o.id === "stefan")?.editing).toBe("n");
    transport.deliver({ type: "presence", from: "stefan", pointer: null, view: null });
    frame();
    expect(engine.others.find((o) => o.id === "stefan")?.editing).toBeNull();
  });

  it("tells the engine who changed which object, with the board, once", async () => {
    const { engine, transport } = await join();
    transport.deliver(fromStefan([{ set: "n", props: { text: "Monday" } }]));
    frame();
    expect([...engine.changedBy]).toEqual([["n", "Stefan"]]);
    engine.make({ kind: "add", items: [{ object: stroke("mine"), index: 1 }] });
    await settle();
    transport.deliver(echo(transport, 0));
    frame();
    expect([...engine.changedBy]).toEqual([]);
  });

  it("sends a laser trail with the pointer, in one message a step, where a pen stroke takes two", async () => {
    stepwise();
    const { engine, transport } = await join();
    transport.batches.length = 0;
    const piece = { id: 1, points: [1, 2, 0] };
    let x = 0;
    engine.pointerPosition = (() => ({ x: x++, y: 0 })) as never;
    for (let i = 0; i < 5; i++) {
      engine.trails = [piece];
      await step();
    }
    expect(transport.batches.map((b) => b.map((m) => m.type))).toEqual(Array(5).fill(["presence"]));
    expect(transport.batches.flat().every((m) => JSON.stringify(m.laser) === JSON.stringify([piece]))).toBe(true);
    transport.batches.length = 0;
    engine.progress = () => ({ objects: [{ ...stroke("mine"), width: ++x } as BoardObject], hidden: [] });
    await step();
    expect(transport.batches.map((b) => b.map((m) => m.type))).toEqual([["progress", "presence"]]);
    expect(transport.batches.flat().some((m) => "laser" in m)).toBe(false);
  });

  it("sends a trail also while the pointer rests, and nothing once there is none", async () => {
    stepwise();
    const { engine, transport } = await join();
    transport.batches.length = 0;
    engine.trails = [{ id: 1, points: [], ended: true }];
    for (let i = 0; i < 3; i++) await step();
    expect(transport.batches).toHaveLength(1);
  });

  it("hands the engine the others' trails, and the user's colour while in the room", async () => {
    const { engine, transport, session } = await join();
    const laser = [{ id: 1, points: [1, 2, 0] }];
    transport.deliver({ type: "presence", from: "stefan", pointer: null, view: null, laser });
    transport.deliver({ type: "presence", from: "stefan", pointer: null, view: null });
    transport.deliver({ type: "presence", from: "nobody", pointer: null, view: null, laser });
    expect(engine.theirTrails).toEqual([{ id: "stefan", pieces: laser }]);
    expect(engine.laserColor).toBe(anna.colour);
    session.leave();
    expect(engine.laserColor).toBeNull();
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

describe("pictures in a room session", () => {
  const image = (id: string, picture: string): BoardObject => ({ id, type: "image", x: 0, y: 0, w: 100, h: 50, picture });
  const A = "sha256-" + "a".repeat(64);
  const B = "sha256-" + "b".repeat(64);

  it("leaves a change whose picture has not gone out of the last batch, with every change after it", async () => {
    const { engine, transport, session } = await join([]);
    engine.make({ kind: "add", items: [{ object: note("n"), index: 0 }] });
    await settle();
    engine.make({ kind: "add", items: [{ object: image("i", A), index: 1 }] });
    await settle();
    engine.move("i", { x: 50 });
    session.leave();
    expect(transport.last!.map((m) => (m.patches as Patch[] | undefined)?.[0])).toEqual([{ add: note("n") }, undefined]);
  });

  it("puts a picture before the change that shows it", async () => {
    const { engine, transport, pictures } = await join([]);
    engine.make({ kind: "add", items: [{ object: image("i", A), index: 0 }] });
    await settle();
    expect(pictures.uploads).toEqual([A]);
    expect(transport.changes()).toEqual([]);
    expect(engine.ids).toEqual(["i"]);
    pictures.finish();
    await settle();
    expect(transport.changes().map((c) => (c.patches as Patch[])[0])).toEqual([{ add: image("i", A) }]);
  });

  it("drops the change and takes the image off the board when the room refuses its picture", async () => {
    const { engine, transport, pictures, refusedPictures } = await join([]);
    pictures.status.set(B, 413);
    engine.make({ kind: "add", items: [{ object: image("a", A), index: 0 }] });
    engine.make({ kind: "add", items: [{ object: image("b", B), index: 1 }] });
    engine.make({ kind: "add", items: [{ object: note("n"), index: 2 }] });
    // The first change goes alone; the other two wait for it and go together.
    for (let i = 0; i < 3; i++) {
      await settle();
      pictures.finish();
    }
    await settle();
    frame();
    expect(refusedPictures).toEqual([413]);
    expect(engine.ids).toEqual(["a", "n"]);
    expect(transport.changes().map((c) => ((c.patches as Patch[])[0] as { add: BoardObject }).add.id)).toEqual(["a", "n"]);
  });

  it("sends again later when the server cannot be reached for a picture", async () => {
    const { engine, transport, pictures, refusedPictures } = await join([]);
    pictures.status.set(A, 0);
    engine.make({ kind: "add", items: [{ object: image("a", A), index: 0 }] });
    await settle();
    pictures.finish();
    await settle();
    expect(transport.changes()).toEqual([]);
    expect(refusedPictures).toEqual([]);
    expect(engine.ids).toEqual(["a"]);
  });

  it("notes the pictures of the room's board and of the others' changes", async () => {
    const { transport, pictures } = await join([image("a", A), note("n")]);
    transport.deliver(fromStefan([{ add: image("b", B) }]));
    expect(pictures.arrivals).toEqual([A, B]);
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

  it("reads strokes as compact text, and as lists a browser of version 3 sent before a newer one joined", () => {
    const objects = [stroke("s")];
    const moved = encodePoints([5, 5, 15.25, 15]);
    expect(
      drawablePatches(objects, [
        { add: sent("a") },
        { add: { ...stroke("b"), points: [1.04, 2, 3, 4] } },
        { set: "s", props: { points: moved } },
        { add: { ...stroke("c"), points: "g" } },
        { set: "s", props: { points: "A" } },
      ]),
    ).toEqual([
      { add: stroke("a") },
      { add: { ...stroke("b"), points: [1, 2, 3, 4] } },
      { set: "s", props: { points: [5, 5, 15.3, 15] } },
    ]);
  });

  it("makes the rounded boxes of a browser of format 12 rectangles with the radius they were drawn with (board-files spec, 'Rounded boxes of older malzeit')", () => {
    const box = { id: "e", type: "shape", shape: "ellipse", x: 0, y: 0, w: 120, h: 60, color: "#1e1e1e", width: 3 } as const;
    expect(
      drawablePatches(
        [box],
        [
          { set: "e", props: { shape: "roundrect" } },
          { add: { ...box, id: "r", shape: "roundrect", w: 300, h: 300 } },
        ],
      ),
    ).toEqual([
      { set: "e", props: { shape: "rect", radius: 10 } },
      { add: { ...box, id: "r", shape: "rect", w: 300, h: 300, radius: 24 } },
    ]);
  });
});

describe("the limits of a room", () => {
  it("are read from the welcome, each falling back to the default when it is not a whole number from 1", () => {
    expect(DEFAULT_LIMITS).toEqual({ objects: 20_000, patches: 40_000 });
    expect(limitsOf({ objects: 5, patches: 7 })).toEqual({ objects: 5, patches: 7 });
    expect(limitsOf(undefined)).toEqual(DEFAULT_LIMITS);
    expect(limitsOf({ objects: 0, patches: 1.5 })).toEqual(DEFAULT_LIMITS);
    expect(limitsOf({ objects: "5", patches: 2 ** 53 })).toEqual(DEFAULT_LIMITS);
    expect(limitsOf({ objects: 9, patches: -1 })).toEqual({ objects: 9, patches: DEFAULT_LIMITS.patches });
  });

  it("count the patches of a change and the objects after it, not on the way", () => {
    const limits = { objects: 2, patches: 3 };
    const board = [note("a"), note("b")];
    expect(exceedsLimits(board, [{ add: note("c") }], limits)).toBe("too-many-objects");
    expect(exceedsLimits(board, [{ remove: "a" }, { add: note("c") }], limits)).toBeNull();
    expect(exceedsLimits(board, [{ add: note("c") }, { remove: "c" }], limits)).toBeNull();
    expect(exceedsLimits(board, [{ add: note("a", 5) }], limits)).toBeNull();
    expect(exceedsLimits(board, Array.from({ length: 4 }, () => ({ remove: "zz" })), limits)).toBe("too-many-patches");
    expect(board).toEqual([note("a"), note("b")]);
  });
});

describe("a picture of the board for an agent", () => {
  const area = { x: 0, y: 0, w: 10, h: 10 };
  const drawnBy = (transport: FakeTransport) => transport.batches.flat().filter((m) => m.type === "drawn");

  it("is drawn from the confirmed board, without the user's change on its way and without a frame", async () => {
    const { engine, transport } = await join();
    transport.hold = true;
    engine.make({ kind: "add", items: [{ object: stroke("mine"), index: 1 }] });
    transport.deliver(fromStefan([{ add: stroke("theirs") }]));
    // No `frame()`: in a hidden page none comes. The batch on its way does not hold the picture up.
    transport.deliver({ type: "draw", id: "q1", area });
    await settle();
    expect(engine.pictured).toEqual([{ ids: ["n", "theirs"], shown: { area } }]);
    expect(drawnBy(transport)).toEqual([{ type: "drawn", id: "q1", picture: "AQID", area, missing: 0 }]);
  });

  it("can be of a frame or of everything, and a question that makes no sense is of everything", async () => {
    const { engine, transport } = await join();
    transport.deliver({ type: "draw", id: "1", frame: "f" });
    transport.deliver({ type: "draw", id: "2" });
    transport.deliver({ type: "draw", id: "3", area: { x: "left" } });
    await settle();
    expect(engine.pictured.map((p) => p.shown)).toEqual([{ frame: "f" }, null, null]);
  });

  it("is answered with none when it cannot be drawn, and a failed answer is no refused change", async () => {
    const { engine, transport, refused } = await join();
    engine.picture = async () => null;
    transport.deliver({ type: "draw", id: "1" });
    await settle();
    engine.picture = async () => {
      throw new Error("no canvas");
    };
    transport.failWith = 413;
    transport.deliver({ type: "draw", id: "2" });
    await settle();
    expect(drawnBy(transport)).toEqual([{ type: "drawn", id: "1", picture: null }, { type: "drawn", id: "2", picture: null }]);
    expect(refused).toEqual([]);
  });

  it("is not sent once the user left", async () => {
    const { transport, session } = await join();
    transport.deliver({ type: "draw", id: "1" });
    session.leave();
    await settle();
    expect(drawnBy(transport)).toEqual([]);
  });

  it("shows at the person who got it", async () => {
    const { transport, session } = await join();
    expect(session.people().people[1]).toEqual(stefan);
    const before = Date.now();
    transport.deliver({ type: "looked", from: "stefan" });
    transport.deliver({ type: "looked", from: "nobody" });
    expect(session.people().people[1]!.looked).toBeGreaterThanOrEqual(before);
  });
});

describe("the user's selection for an agent", () => {
  const toldBy = (transport: FakeTransport) => transport.batches.flat().filter((m) => m.type === "told");

  it("is told only when asked, as it is at that moment", async () => {
    const { engine, transport, refused } = await join();
    engine.selected = ["n"];
    await settle();
    expect(toldBy(transport)).toEqual([]);
    transport.deliver({ type: "tell", id: "q1" });
    engine.selected = [];
    transport.failWith = 413;
    transport.deliver({ type: "tell", id: "q2" });
    await settle();
    expect(toldBy(transport)).toEqual([{ type: "told", id: "q1", selected: ["n"] }, { type: "told", id: "q2", selected: [] }]);
    expect(refused).toEqual([]);
  });

  it("shows at the agent that asked, apart from a picture", async () => {
    const { transport, session } = await join();
    const before = Date.now();
    transport.deliver({ type: "looked", from: "stefan", selection: true });
    const [, agent] = session.people().people;
    expect(agent!.sawSelection).toBeGreaterThanOrEqual(before);
    expect(agent).not.toHaveProperty("looked");
  });
});
