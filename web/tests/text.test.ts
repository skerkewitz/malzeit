import { describe, expect, it } from "vitest";
import { splitLines, textBox, type Measure } from "../src/engine/text";

describe("splitLines", () => {
  it("splits on every kind of line break", () => {
    expect(splitLines("one\ntwo\r\nthree\rfour")).toEqual(["one", "two", "three", "four"]);
  });

  it("keeps empty lines", () => {
    expect(splitLines("a\n\nb\n")).toEqual(["a", "", "b", ""]);
  });
});

describe("textBox", () => {
  it("is as wide as the longest line and 1.25 sizes high per line", () => {
    const measure: Measure = (line, size) => line.length * size * 0.5;
    const box = textBox({ id: "t", type: "text", x: 10, y: 20, text: "one\nthree", size: 16, color: "#000" }, measure);
    expect(box).toEqual({ x: 10, y: 20, w: 40, h: 40 });
  });
});
