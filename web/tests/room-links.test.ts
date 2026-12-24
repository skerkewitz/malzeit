import { afterEach, describe, expect, it, vi } from "vitest";
import { roomIdFromPath, roomLinks, roomPath, roomShortLink, validName } from "../src/room/requests";

const ID = "3f2b8c1e-5a4d-4e6f-9b7a-0c1d2e3f4a5b";
const at = (href: string) => new URL(href) as unknown as Location;

afterEach(() => vi.unstubAllGlobals());

describe("room links", () => {
  it("reads the room id from a room path only", () => {
    expect(roomIdFromPath(roomPath(ID))).toBe(ID);
    expect(roomIdFromPath(`/r/${ID}/`)).toBe(ID);
    expect(roomIdFromPath("/")).toBeNull();
    expect(roomIdFromPath("/r/not-a-room")).toBeNull();
  });

  it("gives the network addresses on the server's own machine (Link for colleagues)", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ links: ["http://192.168.1.20:8080/"] })));
    expect(await roomLinks(ID, at("http://localhost:8080/r/" + ID))).toEqual([`http://192.168.1.20:8080/r/${ID}`]);
  });

  it("keeps the server's order of several addresses", async () => {
    const links = ["http://192.168.1.20:8080/", "http://172.17.0.1:8080/", "http://10.8.0.5:8080/"];
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ links })));
    expect(await roomLinks(ID, at("http://localhost:8080/"))).toEqual(links.map((l) => `${l}r/${ID}`));
  });

  it("gives the page's own address elsewhere, and when the server has none to share", async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ links: [] })));
    vi.stubGlobal("fetch", fetch);
    expect(await roomLinks(ID, at("http://192.168.1.20:8080/"))).toEqual([`http://192.168.1.20:8080/r/${ID}`]);
    expect(fetch).not.toHaveBeenCalled();
    expect(await roomLinks(ID, at("http://127.0.0.1:8080/"))).toEqual([`http://127.0.0.1:8080/r/${ID}`]);
  });

  it("asks for the short link of the page's own address", async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ link: "https://is.gd/x0wJWF" })));
    vi.stubGlobal("fetch", fetch);
    expect(await roomShortLink(ID, at("https://board.example/r/" + ID + "?test"))).toBe("https://is.gd/x0wJWF");
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(`/api/rooms/${ID}/short-link`);
    expect(JSON.parse(init.body as string)).toEqual({ link: `https://board.example/r/${ID}` });
  });

  it("asks for no short link of an address that leads each machine to itself", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    for (const host of ["localhost:8080", "board.localhost:8080", "127.0.0.1:8080", "[::1]:8080"]) {
      expect(await roomShortLink(ID, at(`http://${host}/r/${ID}`))).toBeNull();
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it("has no short link when the server gives none, refuses or is away", async () => {
    const answers = [async () => new Response('{"link":null}'), async () => new Response("", { status: 404 }), async () => Promise.reject(new TypeError("away"))];
    for (const answer of answers) {
      vi.stubGlobal("fetch", answer);
      expect(await roomShortLink(ID, at("https://board.example/"))).toBeNull();
    }
  });

  it("takes screen names of 1 to 40 characters, not only spaces", () => {
    expect(validName("Anna")).toBe(true);
    expect(validName("x".repeat(40))).toBe(true);
    expect(validName("")).toBe(false);
    expect(validName("   ")).toBe(false);
    expect(validName("x".repeat(41))).toBe(false);
  });
});
