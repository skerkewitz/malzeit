import { describe, expect, it } from "vitest";
import { colorIn, isDark, opacityOf, opaque, withOpacity } from "../src/engine/color";
import { checkedObject } from "../src/engine/format";
import { hexOfRgb, hslOfRgb, hsvOfRgb, rgbOfHsl, rgbOfHsv, typedColor, type Triple } from "../src/ui/colorModels";

describe("colours of objects (drawing-style spec, 'Any colour')", () => {
  it("takes #rrggbb and #rrggbbaa in small letters, without an opacity of 100%", () => {
    expect(colorIn("#7048E8")).toBe("#7048e8");
    expect(colorIn("#7048e880")).toBe("#7048e880");
    expect(colorIn("#7048e8FF")).toBe("#7048e8");
  });

  it("takes nothing else, so nothing else reaches an SVG or a style", () => {
    for (const bad of ["red", "#123", "#12345", "#1234567", "#123456789", " #123456", "#123456\n", "url(#x)", '#123456"/><script>', "rgb(1,2,3)", "", 7, null, undefined, ["#123456"]]) expect(colorIn(bad)).toBeNull();
  });

  it("lets every type keep a free colour, and refuses the object for what is no colour", () => {
    const line = { id: "a", type: "connector", x1: 0, y1: 0, x2: 9, y2: 9, width: 3 };
    const note = { id: "b", type: "note", x: 0, y: 0, w: 9, h: 9, text: "" };
    const text = { id: "c", type: "text", x: 0, y: 0, size: 16, text: "API" };
    for (const o of [line, note, text]) {
      expect(checkedObject({ ...o, color: "#12345680" })).toMatchObject({ color: "#12345680" });
      expect(checkedObject({ ...o, color: "teal" })).toBeNull();
    }
  });

  it("reads and sets the opacity apart from the colour", () => {
    expect(opacityOf("#123456")).toBe(1);
    expect(opacityOf("#12345680")).toBeCloseTo(0.5, 2);
    expect(withOpacity("#12345680", 1)).toBe("#123456");
    expect(withOpacity("#123456", 0.25)).toBe("#12345640");
    for (let p = 0; p <= 100; p++) expect(Math.round(opacityOf(withOpacity("#123456", p / 100)) * 100)).toBe(p);
    expect(opaque("#12345680")).toBe("#123456");
  });

  it("calls a colour dark by how it looks on white", () => {
    expect(isDark("#1e1e1e")).toBe(true);
    expect(isDark("#7048e8")).toBe(true);
    expect(isDark("#ffec99")).toBe(false);
    expect(isDark("#1e1e1e33")).toBe(false);
  });
});

describe("the models of the colour picker (drawing-style spec, 'The colour picker')", () => {
  const COLORS: [string, Triple, Triple][] = [
    ["#ff0000", [255, 0, 0], [0, 100, 50]],
    ["#7048e8", [112, 72, 232], [255, 78, 60]],
    ["#2f9e44", [47, 158, 68], [131, 54, 40]],
    ["#808080", [128, 128, 128], [0, 0, 50]],
    ["#000000", [0, 0, 0], [0, 0, 0]],
    ["#ffffff", [255, 255, 255], [0, 0, 100]],
  ];

  it.each(COLORS)("writes %s in RGB and HSL as CSS does", (hex, rgb, hsl) => {
    expect(hexOfRgb(rgb)).toBe(hex);
    expect(hslOfRgb(rgb)).toEqual(hsl);
    expect(rgbOfHsl([hsl[0], hsl[1], hsl[2]]).every((c, i) => Math.abs(c - rgb[i]) <= 3)).toBe(true);
  });

  it("gives back every colour that went through the wheel", () => {
    for (let r = 0; r < 256; r += 15) for (let g = 0; g < 256; g += 15) for (let b = 0; b < 256; b += 15) expect(rgbOfHsv(hsvOfRgb([r, g, b]))).toEqual([r, g, b]);
  });

  it("keeps the hue of a colour that turned grey or black", () => {
    expect(hsvOfRgb([90, 90, 90], [200, 0.5, 1])[0]).toBe(200);
    expect(hsvOfRgb([0, 0, 0], [200, 0.5, 1])).toEqual([200, 0.5, 0]);
  });

  it("reads what is typed or pasted", () => {
    for (const text of ["#70e", "70e", "#7700EE", " 7700ee ", "rgb(119, 0, 238)", "rgb(119 0 238)", "rgba(119,0,238,1)"]) expect(typedColor(text)).toBe("#7700ee");
    expect(typedColor("#7700ee80")).toBe("#7700ee80");
    expect(typedColor("rgb(119 0 238 / 50%)")).toBe("#7700ee80");
    for (const text of ["", "#", "#12", "#12345", "red", "rgb(1,2)", "rgb(300,0,0)", "rgba(1,2,3,7)", "url(x)"]) expect(typedColor(text)).toBeNull();
  });
});
