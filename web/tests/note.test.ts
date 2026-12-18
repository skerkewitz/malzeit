import { describe, expect, it } from "vitest";
import { fitNote, NOTE_MAX_FONT, NOTE_PADDING, wrapText } from "../src/engine/note";
import { LINE_HEIGHT, type Measure } from "../src/engine/text";

// Every character is half as wide as the font size.
const measure: Measure = (line, size) => line.length * size * 0.5;
const inner = 200 - 2 * NOTE_PADDING;

describe("wrapText", () => {
  it("breaks at spaces", () => {
    // 10 characters per line at size 10 with a width of 50.
    expect(wrapText("one two three four", 50, 10, measure)).toEqual(["one two", "three four"]);
  });

  it("keeps typed line breaks and empty lines", () => {
    expect(wrapText("a\n\nb", 50, 10, measure)).toEqual(["a", "", "b"]);
  });

  it("breaks a word longer than a line between characters", () => {
    expect(wrapText("abcdefghijklmnopqrstuvw x", 50, 10, measure)).toEqual(["abcdefghij", "klmnopqrst", "uvw x"]);
  });

  it("gives one empty line for an empty text", () => {
    expect(wrapText("", 50, 10, measure)).toEqual([""]);
  });
});

describe("fitNote", () => {
  it("shows a short word at the maximum size", () => {
    expect(fitNote("API", 200, 200, measure)).toEqual({ size: NOTE_MAX_FONT, lines: ["API"] });
  });

  it("makes a long text smaller and keeps it inside the padding", () => {
    const text = Array.from({ length: 40 }, (_, i) => `word${i}`).join(" ");
    const { size, lines } = fitNote(text, 200, 200, measure);
    expect(size).toBeLessThan(NOTE_MAX_FONT);
    expect(size).toBeGreaterThan(5);
    expect(lines.join(" ")).toBe(text);
    expect(lines.length * LINE_HEIGHT * size).toBeLessThanOrEqual(inner);
    for (const line of lines) expect(measure(line, size)).toBeLessThanOrEqual(inner);
  });

  it("finds nearly the largest size that fits", () => {
    const text = Array.from({ length: 40 }, (_, i) => `word${i}`).join(" ");
    const { size } = fitNote(text, 200, 200, measure);
    const bigger = size * 1.05;
    expect(wrapText(text, inner, bigger, measure).length * LINE_HEIGHT * bigger).toBeGreaterThan(inner);
  });

  it("keeps typed line breaks", () => {
    expect(fitNote("one\ntwo", 200, 200, measure).lines).toEqual(["one", "two"]);
  });

  it("lays out an empty text at the maximum size", () => {
    expect(fitNote("", 200, 200, measure)).toEqual({ size: NOTE_MAX_FONT, lines: [""] });
  });
});
