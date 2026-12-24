import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import type { BoardEntry, BoardObject } from "../src/engine/types";
import { RoomController, type RoomState } from "../src/room/controller";
import { FakeEngine } from "./fakeEngine";
import { FakeTransport } from "./fakeTransport";

const ID = "3f2b8c1e-5a4d-4e6f-9b7a-0c1d2e3f4a5b";
const NEW_ID = "11111111-2222-4333-8444-555555555555";
const HOST = "http://192.168.1.20:8080";
const link = (id: string) => `${HOST}/r/${id}`;
const note = (id: string): BoardObject => ({ id, type: "note", x: 0, y: 0, w: 100, h: 100, text: "", color: "#ffec99" });
const anna = { client: "anna", name: "Anna", colour: "#e03131" };
const stefan = { client: "stefan", name: "Stefan", colour: "#1971c2" };
const settle = () => new Promise((r) => setTimeout(r, 0));

/** The engine with what the controller asks of it besides what a session does. */
class PageEngine extends FakeEngine {
  shownAll = 0;
  view: unknown = null;
  readonly pictures = { setSource() {}, whenSettled: async () => {}, pick: () => [], state() {}, get: () => null };
  busy() {
    return false;
  }
  getEntries(): BoardEntry[] {
    return [...this.board.objects];
  }
  setView(view: unknown) {
    this.view = view;
  }
  showAll() {
    this.shownAll++;
  }
}

const kept = (id: string) => ({ objects: [note(id)], name: `Board ${id}`, unsaved: true, view: { x: 1, y: 2, zoom: 0.5 } });

function open(path: string) {
  const engine = new PageEngine();
  const transports: FakeTransport[] = [];
  const log: string[] = [];
  const keeper = (name: string) => ({ changed: () => void log.push(`changed ${name}`), detailsChanged() {}, viewChanged() {}, flush: () => void log.push(`flush ${name}`), claim: () => void log.push(`claim ${name}`) });
  const page = {
    engine,
    transports,
    log,
    /** What the user answers. */
    screenName: "Anna" as string | null,
    yes: true,
    copies: new Map([["own", kept("own")]]),
    asked: [] as string[],
    said: [] as string[],
    links: null as string[] | null,
    name: "before" as string | null,
    states: [] as RoomState[],
    location: new URL(HOST + path) as unknown as Location,
  };
  const own = keeper("own");
  const rooms = new RoomController({
    engine: () => engine as unknown as Engine,
    boards: {
      own,
      forRoom: keeper,
      restoreOwn: () => page.copies.get("own") ?? null,
      restoreRoom: (id) => page.copies.get(id) ?? null,
      forgetRoom: (id) => void page.copies.delete(id),
      picture: async () => null,
    },
    location: page.location,
    go: (next) => void ((page.location as unknown as URL).href = HOST + next),
    connect: () => {
      const transport = new FakeTransport();
      transports.push(transport);
      return transport;
    },
    askName: async (purpose) => {
      page.asked.push(purpose);
      return page.screenName;
    },
    confirm: async () => page.yes,
    say: (message) => void page.said.push(message),
    showLinks: (links) => (page.links = links),
    named: (name) => (page.name = name),
    changed: (state) => void page.states.push(state),
  });
  opened.push(rooms);
  return { page, rooms, engine, own };
}

/** The server takes the last connection of the page into the room. */
function welcome(page: { transports: FakeTransport[] }, objects: BoardObject[] = [note("theirs")], more = {}): FakeTransport {
  const transport = page.transports.at(-1)!;
  transport.state("open");
  transport.deliver({ type: "welcome", seq: 0, objects, people: [stefan], you: anna, applied: [], ...more });
  return transport;
}

async function joined() {
  const all = open(`/r/${ID}`);
  await all.rooms.join();
  const transport = welcome(all.page);
  await settle();
  return { ...all, transport };
}

const opened: RoomController[] = [];
/** The status with which the server answers the request for a new room. */
let createStatus = 200;
/** The reason it names. */
let createReason: string | null = null;

beforeEach(() => {
  createStatus = 200;
  createReason = null;
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
  vi.stubGlobal("fetch", async (url: string) => {
    if (url === "/api/rooms") return new Response(JSON.stringify({ id: NEW_ID }), { status: createStatus, headers: createReason ? { "Malzeit-Refusal": createReason } : {} });
    if (url.endsWith("/short-link")) return new Response(JSON.stringify({ link: "https://is.gd/x0wJWF" }));
    throw new Error(`unexpected request: ${url}`);
  });
});

afterEach(() => {
  for (const rooms of opened.splice(0)) rooms.stop();
  vi.unstubAllGlobals();
});

it("keeps the room's board when it comes first, and leaves it to the engine to say whether it changed after a drop", async () => {
  const { page } = await joined();
  const written = () => page.log.filter((entry) => entry === `changed ${ID}`).length;
  expect(written()).toBe(1);
  welcome(page);
  expect(written()).toBe(1);
});

describe("at the own board", () => {
  it("shares the board: a room at a new address, with its link shown", async () => {
    const { page, rooms, engine } = open("/?test");
    engine.load([note("mine")]);
    expect(rooms.state).toMatchObject({ phase: "own", id: null });
    await rooms.share();
    expect(page.asked).toEqual(["share"]);
    expect(rooms.state).toMatchObject({ phase: "in", id: NEW_ID, you: null });
    expect(page.location.href).toBe(`${link(NEW_ID)}?test`);
    expect(page.links).toEqual([link(NEW_ID)]);
    welcome(page, [note("mine")]);
    expect(rooms.state).toMatchObject({ people: [anna, stefan], you: anna });
    // The user's own view stays, as the board is the one they were at.
    expect(engine.shownAll).toBe(0);
  });

  it("stays there without a screen name", async () => {
    const { page, rooms } = open("/");
    page.screenName = null;
    await rooms.share();
    expect(rooms.state.phase).toBe("own");
    expect(page.transports).toHaveLength(0);
  });

  it("stays there and says why when the server makes no room", async () => {
    const { page, rooms, engine } = open("/");
    engine.load([note("mine")]);
    // Without a reason of the server's, a 503 is a proxy's: nothing is known about the rooms.
    for (const [status, reason] of [[503, "rooms-in-use"], [503, "rooms-waiting"], [503, null], [413, "board-too-large"], [413, null], [500, null]] as const) {
      createStatus = status;
      createReason = reason;
      await rooms.share();
    }
    expect(page.said).toEqual([
      "The server has no free room: every room it can hold is in use. The board was not shared.",
      "The server has no free room right now: too many new rooms are waiting to be joined. The board was not shared. Try again in a minute.",
      "The server could not start a room.",
      "The board is too large to share.",
      "The board is too large to share.",
      "The server could not start a room.",
    ]);
    expect(rooms.state.phase).toBe("own");
    expect(engine.ids).toEqual(["mine"]);
  });
});

describe("asking for a name at a room's address", () => {
  it("joins with a name and shows the whole board", async () => {
    const { rooms, page, engine } = open(`/r/${ID}`);
    expect(rooms.state).toMatchObject({ phase: "joining", id: ID });
    await rooms.join();
    expect(page.asked).toEqual(["join"]);
    expect(rooms.state).toMatchObject({ phase: "in", id: ID });
    welcome(page);
    await settle();
    expect(engine.shownAll).toBe(1);
    expect(rooms.state.links).toEqual([link(ID)]);
  });

  it("goes to the own board without a name", async () => {
    const { rooms, page, engine } = open(`/r/${ID}`);
    page.screenName = null;
    await rooms.join();
    expect(rooms.state).toMatchObject({ phase: "own", id: null });
    expect(page.location.pathname).toBe("/");
    expect(engine.ids).toEqual(["own"]);
    expect(page.name).toBe("Board own");
  });
});

describe("in a room", () => {
  it("leaves to the own board as it was, and nothing of the room stays", async () => {
    const { rooms, page, engine, transport, own } = await joined();
    rooms.leave();
    expect(transport.last).toEqual([{ type: "leave" }]);
    expect(rooms.state).toEqual({ phase: "own", id: null, people: [], you: null, following: null, links: [], shortLink: null, hasCopy: false });
    expect(engine.ids).toEqual(["own"]);
    expect(engine.view).toEqual({ x: 1, y: 2, zoom: 0.5 });
    expect(rooms.keeper).toBe(own);
    expect(page.log.slice(-2)).toEqual([`flush ${ID}`, "claim own"]);
  });

  it("takes no notice of an answer that comes after leaving", async () => {
    const { rooms, transport } = await joined();
    rooms.leave();
    transport.state("lost");
    transport.state("gone");
    expect(rooms.state.phase).toBe("own");
  });

  it("starts a new room with an empty board, without asking for the name again", async () => {
    const { rooms, page } = await joined();
    await rooms.startNew();
    expect(rooms.state).toMatchObject({ phase: "in", id: NEW_ID, people: [], you: null });
    expect(page.asked).toEqual(["join"]);
    expect(page.name).toBeNull();
    expect(page.links).toEqual([link(NEW_ID)]);
  });

  it("stays when the user does not want the new room after all", async () => {
    const { rooms, page } = await joined();
    page.yes = false;
    await rooms.startNew();
    expect(rooms.state).toMatchObject({ phase: "in", id: ID, you: anna });
  });

  it("goes to the own board when there is no new room to be had", async () => {
    const { rooms, page, engine } = await joined();
    createStatus = 503;
    await rooms.startNew();
    expect(rooms.state.phase).toBe("own");
    expect(engine.ids).toEqual(["own"]);
    expect(page.said).toHaveLength(1);
  });

  it("says why a change was taken back, by the server's reason and not by the status", async () => {
    const { page, engine, transport } = await joined();
    transport.failWith = 413;
    for (const reason of ["request-too-large", "too-many-patches", "board-too-large", "too-many-objects", null, "something new"]) {
      transport.reason = reason;
      engine.make({ kind: "add", items: [{ object: note(`big ${page.said.length}`), index: 1 }] });
      await settle();
      await settle();
    }
    const tooLarge = "Your last change is too large to send to the room, so it was taken back.";
    const full = "The board in this room is full, so your last change was taken back.";
    const other = "The server did not take your last change, so it was taken back.";
    expect(page.said).toEqual([tooLarge, tooLarge, full, full, other, other]);
  });

  it("asks for the short link once the server says it gives them", async () => {
    const { rooms, page } = open(`/r/${ID}`);
    await rooms.join();
    welcome(page, [], { shortLinks: true });
    await vi.waitFor(() => expect(rooms.state.shortLink).toBe("https://is.gd/x0wJWF"));
  });

  it("leaves when the page goes away", async () => {
    const { rooms, page, transport } = await joined();
    rooms.pageHidden();
    expect(transport.last).toEqual([{ type: "leave" }]);
    expect(page.log.at(-1)).toBe(`flush ${ID}`);
  });
});

describe("with the connection lost", () => {
  it("keeps the room and its people, and is in the room again once it is back", async () => {
    const { rooms, transport } = await joined();
    transport.state("lost");
    expect(rooms.state).toMatchObject({ phase: "lost", id: ID, you: anna, people: [anna, stefan] });
    transport.state("open");
    expect(rooms.state.phase).toBe("in");
  });

  it("can be left", async () => {
    const { rooms, transport } = await joined();
    transport.state("lost");
    rooms.leave();
    expect(rooms.state.phase).toBe("own");
  });
});

describe("a room that is gone", () => {
  it("puts what is still being written into the copy", async () => {
    const { transport, engine, page } = await joined();
    let logged = -1;
    engine.writing = () => (logged = page.log.length);
    transport.state("gone");
    expect(logged).toBeGreaterThanOrEqual(0);
    expect(page.log.slice(logged)).toContain(`flush ${ID}`);
  });

  it("shares the kept copy as a new room and drops the copy", async () => {
    const { rooms, page, transport, engine } = await joined();
    page.copies.set(ID, kept("copy"));
    transport.state("gone");
    expect(rooms.state).toMatchObject({ phase: "gone", id: ID, hasCopy: true, people: [], you: null });
    await rooms.answerGone("share");
    expect(rooms.state).toMatchObject({ phase: "in", id: NEW_ID, hasCopy: false });
    expect(page.copies.has(ID)).toBe(false);
    welcome(page, [note("copy")]);
    expect(engine.ids).toEqual(["copy"]);
    expect(engine.shownAll).toBe(2);
  });

  it("keeps the copy when the server makes no new room", async () => {
    const { rooms, page, transport } = await joined();
    page.copies.set(ID, kept("copy"));
    transport.state("gone");
    createStatus = 503;
    await rooms.answerGone("share");
    expect(rooms.state.phase).toBe("own");
    expect(page.copies.has(ID)).toBe(true);
  });

  it("leads to the own board without a copy", async () => {
    const { rooms, transport, engine, page } = await joined();
    transport.state("gone");
    expect(rooms.state).toMatchObject({ phase: "gone", hasCopy: false });
    await rooms.answerGone("own");
    expect(rooms.state).toMatchObject({ phase: "own", id: null });
    expect(engine.ids).toEqual(["own"]);
    expect(page.location.pathname).toBe("/");
  });
});

describe("an outdated page", () => {
  it("finishes the open text, keeps the copy of the board, and stays at the address for a reload", async () => {
    const { rooms, transport, engine, page } = await joined();
    let finished = false;
    engine.writing = () => (finished = true);
    transport.state("outdated");
    expect(rooms.state).toMatchObject({ phase: "outdated", id: ID, people: [], you: null });
    expect(finished).toBe(true);
    expect(page.log.at(-1)).toBe(`flush ${ID}`);
    expect(page.location.pathname).toBe(`/r/${ID}`);
  });
});
