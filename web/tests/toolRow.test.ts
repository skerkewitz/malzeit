import { describe, expect, it } from "vitest";
import { rowOf } from "../src/ui/toolRow";

describe("rowOf", () => {
  it("gives the pen, the shape tool and the connector tool a row", () => {
    expect(rowOf("pen")).toBe("pen");
    expect(rowOf("shape")).toBe("shape");
    expect(rowOf("line")).toBe("connector");
    expect(rowOf("arrow")).toBe("connector");
  });

  it("gives the other tools none", () => {
    for (const tool of ["select", "lasso", "text", "note", "eraser", "laser"] as const) expect(rowOf(tool)).toBeNull();
  });
});
