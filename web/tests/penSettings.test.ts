import { afterEach, describe, expect, it, vi } from "vitest";
import { loadPenSettings } from "../src/ui/penSettings";

function stubStorage(stored: string | null): void {
  vi.stubGlobal("localStorage", { getItem: () => stored, setItem() {}, removeItem() {} });
}

describe("loadPenSettings", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("ignores a stored width from before the width moved to the toolbar", () => {
    stubStorage(JSON.stringify({ smoothing: 0.3, minDistance: 2, width: 9 }));
    expect(loadPenSettings()).toEqual({ smoothing: 0.3, minDistance: 2 });
  });

  it("ignores values out of range", () => {
    stubStorage(JSON.stringify({ smoothing: 2, minDistance: -1 }));
    expect(loadPenSettings()).toEqual({ smoothing: 0.5, minDistance: 1.5 });
  });
});
