// The transport without a browser, over a fake EventSource and fetch: the states it reports,
// how it opens the event stream again, what it sends, and the last batch of a closing page,
// which stays within what browsers let it send (issue #58).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LAST_LIMIT, lastBatch, OUTDATED, RETRY_DELAY, SendError, SseTransport, type Incoming, type Outgoing, type TransportState } from "../src/room/transport";

const wrap = (messages: Outgoing[]) => JSON.stringify({ client: "c", version: 3, messages });
const size = (messages: Outgoing[]) => new TextEncoder().encode(wrap(messages)).length;
const change = (id: string, text: string): Outgoing => ({ type: "change", id, patches: [{ set: "n", props: { text } }] });
const leave: Outgoing = { type: "leave" };

describe("lastBatch", () => {
  it("keeps a batch that fits", () => {
    const messages = [change("a", "x"), change("b", "y"), leave];
    expect(lastBatch(messages, wrap)).toEqual(messages);
  });

  it("keeps the final message and the changes from the start that fit", () => {
    const messages = [change("a", "x".repeat(30_000)), change("b", "y".repeat(30_000)), change("c", "z".repeat(30_000)), leave];
    expect(lastBatch(messages, wrap)).toEqual([messages[0], messages[1], leave]);
  });

  it("stops at the first change that does not fit, so none goes without the ones before it", () => {
    const messages = [change("a", "x".repeat(70_000)), change("b", "small"), leave];
    expect(lastBatch(messages, wrap)).toEqual([leave]);
  });

  it("uses the limit up to the last byte", () => {
    const messages = [change("a", ""), leave];
    const exact = size(messages);
    expect(lastBatch(messages, wrap, exact)).toEqual(messages);
    expect(lastBatch(messages, wrap, exact - 1)).toEqual([leave]);
  });

  it("counts bytes, not characters", () => {
    // "ä" is two bytes in UTF-8: 33,000 of them are more than 64 KiB.
    const messages = [change("a", "ä".repeat(33_000)), leave];
    expect(size(messages)).toBeGreaterThan(LAST_LIMIT);
    expect(lastBatch(messages, wrap)).toEqual([leave]);
  });
});

/** The requests the transport made with fetch. */
const requests: { url: string; init: RequestInit & { body: string } }[] = [];
/** What fetch answers: a status, or "unreachable" for a network error. */
let answer: number | "unreachable" = 200;
/** The headers of that answer. */
let headers: Record<string, string> = {};

function stubFetch(): void {
  requests.length = 0;
  answer = 200;
  headers = {};
  vi.stubGlobal("fetch", (url: string, init: RequestInit & { body: string }) => {
    requests.push({ url, init });
    return answer === "unreachable" ? Promise.reject(new TypeError("Failed to fetch")) : Promise.resolve(new Response(null, { status: answer, headers }));
  });
}

/** An event stream the test drives, in the place of the browser's EventSource. */
class FakeEventSource {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  static all: FakeEventSource[] = [];
  readyState = FakeEventSource.CONNECTING;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly url: string) {
    FakeEventSource.all.push(this);
  }
  close(): void {
    this.readyState = FakeEventSource.CLOSED;
  }
  open(): void {
    this.readyState = FakeEventSource.OPEN;
    this.onopen?.();
  }
  /** The connection broke; the browser tries again by itself. */
  drop(): void {
    this.readyState = FakeEventSource.CONNECTING;
    this.onerror?.();
  }
  /** The browser gave up, such as after an answer of 404. */
  refuse(): void {
    this.readyState = FakeEventSource.CLOSED;
    this.onerror?.();
  }
  send(data: string): void {
    this.onmessage?.({ data });
  }
}

/** Lets the transport's promises and microtasks run. */
const settle = () => vi.advanceTimersByTimeAsync(0);

describe("SseTransport", () => {
  let states: TransportState[];
  let messages: Incoming[];

  beforeEach(() => {
    vi.useFakeTimers();
    stubFetch();
    FakeEventSource.all = [];
    vi.stubGlobal("EventSource", FakeEventSource);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function connected(): Promise<{ t: SseTransport; source: FakeEventSource }> {
    states = [];
    messages = [];
    const t = new SseTransport("r1", "c1", "Anna Ö", 4);
    t.onState((s) => states.push(s));
    t.onMessage((m) => messages.push(m));
    await settle();
    return { t, source: FakeEventSource.all[0]! };
  }

  it("opens the event stream after the listeners are in place, saying who, which version, that it draws and that it tells its selection", async () => {
    const { source } = await connected();
    expect(FakeEventSource.all).toHaveLength(1);
    const url = new URL(source.url, "http://host");
    expect(url.pathname).toBe("/api/rooms/r1/events");
    expect(Object.fromEntries(url.searchParams)).toEqual({ client: "c1", name: "Anna Ö", version: "4", draws: "1", selects: "1" });
    expect(states).toEqual(["connecting"]);
    source.open();
    expect(states).toEqual(["connecting", "open"]);
  });

  it("passes on messages with a type, and drops what is not JSON or has none", async () => {
    const { source } = await connected();
    source.send('{"type":"hello","n":1}');
    source.send("not json");
    source.send("[1, 2]");
    source.send("null");
    source.send('{"type":3}');
    expect(messages).toEqual([{ type: "hello", n: 1 }]);
  });

  it("is lost while the browser tries again by itself, and open when it is back", async () => {
    const { source } = await connected();
    source.open();
    source.drop();
    expect(states).toEqual(["connecting", "open", "lost"]);
    source.open();
    expect(states.at(-1)).toBe("open");
    expect(FakeEventSource.all).toHaveLength(1);
    expect(requests).toEqual([]);
  });

  it("asks why when the browser gives up, and opens a new stream after a while", async () => {
    const { source } = await connected();
    source.open();
    answer = 503;
    source.refuse();
    await settle();
    expect(source.readyState).toBe(FakeEventSource.CLOSED);
    // An empty batch from no client: the server answers whether the room takes this page.
    expect(requests).toHaveLength(1);
    expect(requests[0]!.url).toBe("/api/rooms/r1/messages");
    expect(JSON.parse(requests[0]!.init.body)).toEqual({ client: "", version: 4, messages: [] });
    expect(states).toEqual(["connecting", "open", "lost"]);
    await vi.advanceTimersByTimeAsync(RETRY_DELAY - 1);
    expect(FakeEventSource.all).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(FakeEventSource.all).toHaveLength(2);
    expect(states.at(-1)).toBe("connecting");
    // An error of the old stream no longer counts.
    source.drop();
    expect(states.at(-1)).toBe("connecting");
    FakeEventSource.all[1]!.open();
    expect(states.at(-1)).toBe("open");
  });

  it("tries again also when the server cannot be reached at all", async () => {
    const { source } = await connected();
    answer = "unreachable";
    source.refuse();
    await settle();
    expect(states.at(-1)).toBe("lost");
    await vi.advanceTimersByTimeAsync(RETRY_DELAY);
    expect(FakeEventSource.all).toHaveLength(2);
  });

  it("is gone for good when the room is gone", async () => {
    const { source } = await connected();
    answer = 404;
    source.refuse();
    await settle();
    expect(states).toEqual(["connecting", "gone"]);
    await vi.advanceTimersByTimeAsync(RETRY_DELAY * 10);
    expect(FakeEventSource.all).toHaveLength(1);
  });

  it("is outdated when the room uses a newer malzeit", async () => {
    const { source } = await connected();
    answer = OUTDATED;
    source.refuse();
    await settle();
    expect(states).toEqual(["connecting", "outdated"]);
    await vi.advanceTimersByTimeAsync(RETRY_DELAY * 10);
    expect(FakeEventSource.all).toHaveLength(1);
  });

  it("stays quiet once closed: no state, no retry", async () => {
    const { t, source } = await connected();
    answer = 503;
    source.refuse();
    t.close();
    await settle();
    await vi.advanceTimersByTimeAsync(RETRY_DELAY * 10);
    expect(states).toEqual(["connecting"]);
    expect(FakeEventSource.all).toHaveLength(1);
  });

  it("closes the stream and cancels a retry that is waiting", async () => {
    const { t, source } = await connected();
    answer = 503;
    source.refuse();
    await settle();
    t.close();
    await vi.advanceTimersByTimeAsync(RETRY_DELAY * 10);
    expect(FakeEventSource.all).toHaveLength(1);
    const again = new SseTransport("r1", "c1", "Anna", 4);
    again.close();
    await settle();
    expect(FakeEventSource.all).toHaveLength(1);
  });

  it("sends a batch as JSON with client and version", async () => {
    const { t } = await connected();
    await t.send([{ type: "change", id: "a" }]);
    expect(requests).toHaveLength(1);
    expect(requests[0]!.init).toMatchObject({ method: "POST", headers: { "Content-Type": "application/json" } });
    expect(JSON.parse(requests[0]!.init.body)).toEqual({ client: "c1", version: 4, messages: [{ type: "change", id: "a" }] });
  });

  it("rejects with the status the server answered, or 0 when it cannot be reached", async () => {
    const { t } = await connected();
    answer = 409;
    const refused = await t.send([{ type: "change" }]).catch((e: unknown) => e);
    expect(refused).toBeInstanceOf(SendError);
    expect((refused as SendError).status).toBe(409);
    expect((refused as SendError).message).toBe("The server answered 409.");
    expect((refused as SendError).reason).toBeNull();
    answer = 413;
    headers = { "Malzeit-Refusal": "too-many-objects" };
    expect(await t.send([{ type: "change" }]).catch((e: unknown) => e)).toMatchObject({ status: 413, reason: "too-many-objects" });
    answer = "unreachable";
    const lost = await t.send([{ type: "change" }]).catch((e: unknown) => e);
    expect((lost as SendError).status).toBe(0);
    expect((lost as SendError).message).toBe("The server could not be reached.");
  });
});

describe("SseTransport.sendLast", () => {
  const sent: { how: string; body: string }[] = [];

  function transport(beacon: ((url: string, body: string) => boolean) | undefined): SseTransport {
    sent.length = 0;
    vi.stubGlobal("navigator", beacon ? { sendBeacon: beacon } : {});
    stubFetch();
    const t = new SseTransport("room", "c", "Anna", 3);
    // Closed at once, so that it opens no event stream.
    t.close();
    return t;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const big = [change("a", "x".repeat(40_000)), change("b", "y".repeat(40_000)), leave];
  const types = (body: string) => (JSON.parse(body) as { messages: Outgoing[] }).messages.map((m) => m.id ?? m.type);

  it("sends one beacon within the limit, with leave last", () => {
    const t = transport((_url, body) => {
      sent.push({ how: "beacon", body });
      return true;
    });
    t.sendLast(big);
    expect(sent.map((s) => [s.how, types(s.body)])).toEqual([["beacon", ["a", "leave"]]]);
    expect(new TextEncoder().encode(sent[0]!.body).length).toBeLessThanOrEqual(LAST_LIMIT);
    expect(requests).toEqual([]);
  });

  it("sends leave alone when the browser refuses the beacon", () => {
    const t = transport((_url, body) => {
      const taken = body.length < 200;
      if (taken) sent.push({ how: "beacon", body });
      return taken;
    });
    t.sendLast(big);
    expect(sent.map((s) => [s.how, types(s.body)])).toEqual([["beacon", ["leave"]]]);
    expect(requests).toEqual([]);
  });

  it("falls back to a keepalive request with leave when no beacon is taken", () => {
    const t = transport(() => false);
    t.sendLast(big);
    expect(requests.map((r) => [r.init.keepalive, types(r.init.body)])).toEqual([[true, ["leave"]]]);
  });

  it("sends the batch that fits with a keepalive request in a browser without beacons", () => {
    const t = transport(undefined);
    t.sendLast(big);
    expect(requests.map((r) => [r.init.keepalive, types(r.init.body)])).toEqual([[true, ["a", "leave"]]]);
  });

  it("sends nothing for no messages, and ignores a keepalive request that fails", async () => {
    const t = transport(undefined);
    t.sendLast([]);
    expect(requests).toEqual([]);
    answer = "unreachable";
    t.sendLast([leave]);
    expect(requests).toHaveLength(1);
    // The rejection is caught: no unhandled rejection fails the run.
    await Promise.resolve();
  });
});
