import { describe, expect, it, vi } from "vitest";
import { createArrivals, type Coming, type Moment } from "../src/engine/arrivals";
import type { BoardObject } from "../src/engine/types";

const object = (id: string): BoardObject => ({ id, type: "text", x: 0, y: 0, text: id, size: 24, color: "#1e1e1e" });

/** A board on which the test plays the user. */
function setup() {
  const user = { tool: "pen", selection: [] as string[], changes: 0, viewOnly: false, dragging: false, occupied: false };
  const board: string[] = [];
  const dropped = vi.fn();
  const put = (added: BoardObject[]) => {
    board.push(...added.map((o) => o.id));
    user.changes++;
  };
  const arrivals = createArrivals({
    now: (): Moment => ({ tool: user.tool, selection: [...user.selection], changes: user.changes, viewOnly: user.viewOnly }),
    present: (id) => board.includes(id),
    dragging: () => user.dragging,
    occupied: () => user.occupied,
    addSelected(added) {
      put(added);
      user.tool = "select";
      user.selection = added.map((o) => o.id);
    },
    addBeside: put,
    dropped,
  });
  /** Asks for something that is ready once `come` is called. */
  const ask = (what: Coming = [object("late")]) => {
    let come!: () => void;
    const landed = arrivals.add(new Promise<Coming>((resolve) => (come = () => resolve(what))));
    return { landed, come };
  };
  return { user, board, dropped, arrivals, ask };
}

/** Lets what is resolved by now run. */
const settled = () => new Promise((resolve) => setTimeout(resolve));

describe("what is ready late", () => {
  it("is selected when the user did nothing since", async () => {
    const { user, ask } = setup();
    const { landed, come } = ask();
    come();
    expect(await landed).toBe("selected");
    expect(user).toMatchObject({ tool: "select", selection: ["late"] });
  });

  it.each([
    ["is in the middle of something", { occupied: true }],
    ["picked another tool", { tool: "shape" }],
    ["selected something", { selection: ["a"] }],
    ["changed the board", { changes: 1 }],
    ["looks at the board only", { viewOnly: true }],
  ])("is added without a selection when the user %s", async (_, since) => {
    const { user, board, ask } = setup();
    board.push("a");
    const { landed, come } = ask();
    Object.assign(user, since);
    const { tool, selection } = user;
    come();
    expect(await landed).toBe("beside");
    expect(board).toEqual(["a", "late"]);
    expect(user).toMatchObject({ tool, selection });
  });

  it("is selected when only someone else took away what was selected", async () => {
    const { user, board, ask } = setup();
    board.push("a", "b");
    user.selection = ["a", "b"];
    const { landed, come } = ask();
    board.splice(0, 1);
    user.selection = ["b"];
    come();
    expect(await landed).toBe("selected");
  });

  it("does not take another arrival for something the user did", async () => {
    const { user, board, ask } = setup();
    const [first, second] = [ask([object("1")]), ask([object("2")])];
    first.come();
    expect(await first.landed).toBe("selected");
    second.come();
    expect(await second.landed).toBe("selected");
    expect(board).toEqual(["1", "2"]);
    expect(user.selection).toEqual(["2"]);
  });

  it("waits for the end of a drag, in the order it came, and is made for the board of then", async () => {
    const { user, board, arrivals, ask } = setup();
    user.dragging = true;
    const make = vi.fn(() => [object("made")]);
    const [first, second] = [ask(), ask(make)];
    first.come();
    second.come();
    await settled();
    expect(board).toEqual([]);
    expect(make).not.toHaveBeenCalled();
    expect(arrivals.waiting()).toBe(2);
    user.dragging = false;
    arrivals.dragEnded();
    expect(board).toEqual(["late", "made"]);
    // Also when the drag changed nothing: it was in progress when they came.
    expect(await Promise.all([first.landed, second.landed])).toEqual(["beside", "beside"]);
    expect(arrivals.waiting()).toBe(0);
    expect(user.tool).toBe("pen");
  });

  it("does not come onto another board, and says so once it is ready", async () => {
    const { user, board, dropped, arrivals, ask } = setup();
    const [early, dragged, nothing] = [ask(), ask(), ask(null)];
    user.dragging = true;
    dragged.come();
    await settled();
    arrivals.boardReplaced();
    expect(dropped).not.toHaveBeenCalled();
    user.dragging = false;
    arrivals.dragEnded();
    early.come();
    nothing.come();
    expect(await Promise.all([early.landed, dragged.landed, nothing.landed])).toEqual([null, null, null]);
    expect(dropped).toHaveBeenCalledTimes(2);
    expect(board).toEqual([]);
    const after = ask();
    after.come();
    expect(await after.landed).toBe("selected");
  });

  it("is nothing when nothing comes", async () => {
    const { board, ask } = setup();
    for (const what of [null, [], () => null]) {
      const { landed, come } = ask(what);
      come();
      expect(await landed).toBeNull();
    }
    expect(board).toEqual([]);
  });
});

describe("a change that waits", () => {
  /** Waits for the promises one after the other, as long as there are some. */
  const inTurn = (...waits: Promise<unknown>[]) => () => waits.shift() ?? null;
  /** A promise and what fulfils it. */
  function held() {
    let give!: () => void;
    const wait = new Promise<void>((resolve) => (give = resolve));
    return { wait, give };
  }

  it("is made at once when there is nothing to wait for", () => {
    const { arrivals } = setup();
    const make = vi.fn();
    void arrivals.change(() => null, make);
    expect(make).toHaveBeenCalledOnce();
  });

  it("is made when a drag ends, once nothing is left to wait for by then", async () => {
    const { user, arrivals } = setup();
    user.dragging = true;
    const [first, again] = [held(), held()];
    let waits: Promise<void>[] = [first.wait];
    const make = vi.fn();
    const done = arrivals.change(() => waits.shift() ?? null, make);
    first.give();
    await settled();
    expect(arrivals.waiting()).toBe(1);
    // Something new to wait for came up during the drag.
    waits = [again.wait];
    user.dragging = false;
    arrivals.dragEnded();
    await settled();
    expect(make).not.toHaveBeenCalled();
    // And another drag is going on when that is done.
    user.dragging = true;
    again.give();
    await settled();
    expect(make).not.toHaveBeenCalled();
    user.dragging = false;
    arrivals.dragEnded();
    await done;
    expect(make).toHaveBeenCalledOnce();
    expect(arrivals.waiting()).toBe(0);
  });

  it("is dropped without a message when another board is open", async () => {
    const { user, dropped, arrivals } = setup();
    user.dragging = true;
    const { wait, give } = held();
    const make = vi.fn();
    const all = [arrivals.change(() => null, make), arrivals.change(inTurn(wait), make)];
    arrivals.boardReplaced();
    give();
    user.dragging = false;
    arrivals.dragEnded();
    await Promise.all(all);
    expect(make).not.toHaveBeenCalled();
    expect(dropped).not.toHaveBeenCalled();
  });

  it("is something the user did only for what was asked for before it", async () => {
    const { user, arrivals, ask } = setup();
    const { wait, give } = held();
    const before = ask([object("before")]);
    const done = arrivals.change(inTurn(wait), () => user.changes++);
    const after = ask([object("after")]);
    give();
    await done;
    before.come();
    expect(await before.landed).toBe("beside");
    after.come();
    expect(await after.landed).toBe("selected");
  });
});
