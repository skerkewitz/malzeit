// The colours of code can be read, and are the same in a block and in the source editor.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CODE_COLORS, CODE_PAPER } from "../src/engine/codeColors";
import { channelsOf } from "../src/engine/color";

/** The relative luminance of WCAG 2. */
function luminance(color: string): number {
  const [r, g, b] = channelsOf(color).map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

describe("the colours of code", () => {
  it.each(Object.entries(CODE_COLORS))("%s can be read on the background of a block and on white", (_, color) => {
    expect(contrast(color, CODE_PAPER)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("lie on a solid background", () => {
    expect(CODE_PAPER).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("are those of the source editor", () => {
    const css = readFileSync(new URL("../src/ui/global.css", import.meta.url), "utf8");
    const held = (name: string) => new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(css)?.[1];
    for (const ink of ["keyword", "name", "text", "number"] as const) expect(held(`code-${ink}`), ink).toBe(CODE_COLORS[ink]);
    expect(held("code-arrow")).toBe(CODE_COLORS.annotation);
    expect(held("ui-text-2")).toBe(CODE_COLORS.comment);
  });
});
