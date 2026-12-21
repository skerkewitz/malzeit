// Which selected object was picked first (layout spec, "Keep the first in place").
import { expect, it } from "vitest";
import { Selection } from "../src/engine/selection";

it("the first is the one clicked first, and the next once that is gone", () => {
  const s = new Selection();
  for (const id of ["a", "b", "c"]) s.pick(new Set([id]));
  expect(s.first).toBe("a");
  s.delete("b");
  expect(s.first).toBe("a");
  s.delete("a");
  expect(s.first).toBe("c");
  s.clear();
  expect(s.first).toBeNull();
});

it("objects selected at once have no first, also when one more is picked", () => {
  const s = new Selection();
  s.add("a");
  s.add("b");
  s.pick(new Set(["c"]));
  expect(s.first).toBeNull();
});
