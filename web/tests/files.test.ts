import { describe, expect, it } from "vitest";
import { boardName, defaultName } from "../src/ui/files";

describe("defaultName", () => {
  it("is malzeit- and the local date and time", () => {
    expect(defaultName(new Date(2026, 11, 18, 14, 30))).toBe("malzeit-2026-12-18-1430");
    expect(defaultName(new Date(2027, 0, 5, 9, 7))).toBe("malzeit-2027-01-05-0907");
  });
});

describe("boardName", () => {
  it("is the file name without its extension", () => {
    expect(boardName("architecture.malzeit")).toBe("architecture");
    expect(boardName("v1.2 plan.malzeit")).toBe("v1.2 plan");
    expect(boardName("notes")).toBe("notes");
    expect(boardName(".malzeit")).toBe(".malzeit");
  });
});
