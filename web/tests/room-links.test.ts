import { afterEach, describe, expect, it, vi } from "vitest";
import { roomIdFromPath, roomLinks, roomPath, validName } from "../src/ui/room";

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

  it("gives the page's own address elsewhere, and when the server has none to share", async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ links: [] })));
    vi.stubGlobal("fetch", fetch);
    expect(await roomLinks(ID, at("http://192.168.1.20:8080/"))).toEqual([`http://192.168.1.20:8080/r/${ID}`]);
    expect(fetch).not.toHaveBeenCalled();
    expect(await roomLinks(ID, at("http://127.0.0.1:8080/"))).toEqual([`http://127.0.0.1:8080/r/${ID}`]);
  });

  it("takes screen names of 1 to 40 characters, not only spaces", () => {
    expect(validName("Anna")).toBe(true);
    expect(validName("x".repeat(40))).toBe(true);
    expect(validName("")).toBe(false);
    expect(validName("   ")).toBe(false);
    expect(validName("x".repeat(41))).toBe(false);
  });
});
