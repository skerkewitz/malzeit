// The last batch a closing page sends stays within what browsers let it send (issue #58).
import { afterEach, describe, expect, it, vi } from "vitest";
import { LAST_LIMIT, lastBatch, SseTransport, type Outgoing } from "../src/room/transport";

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

describe("SseTransport.sendLast", () => {
  const sent: { how: string; body: string }[] = [];

  function transport(beacon: ((url: string, body: string) => boolean) | undefined): SseTransport {
    sent.length = 0;
    vi.stubGlobal("navigator", beacon ? { sendBeacon: beacon } : {});
    vi.stubGlobal("fetch", (_url: string, init: { body: string }) => {
      sent.push({ how: "fetch", body: init.body });
      return Promise.resolve(new Response(null));
    });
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
  });

  it("sends leave alone when the browser refuses the beacon", () => {
    const t = transport((_url, body) => {
      const taken = body.length < 200;
      if (taken) sent.push({ how: "beacon", body });
      return taken;
    });
    t.sendLast(big);
    expect(sent.map((s) => [s.how, types(s.body)])).toEqual([["beacon", ["leave"]]]);
  });

  it("falls back to a keepalive request with leave when no beacon is taken", () => {
    const t = transport(() => false);
    t.sendLast(big);
    expect(sent.map((s) => [s.how, types(s.body)])).toEqual([["fetch", ["leave"]]]);
  });

  it("sends the batch that fits with a keepalive request in a browser without beacons", () => {
    const t = transport(undefined);
    t.sendLast(big);
    expect(sent.map((s) => [s.how, types(s.body)])).toEqual([["fetch", ["a", "leave"]]]);
  });
});
