import { describe, expect, it } from "vitest";
import { canSetColors, isMindmap, mindmapColors, mindmapPalette, ownColors, paletteVariables, setColors, setOwnColors, setPaletteColor } from "../src/engine/mindmapSettings";

const MAP = "mindmap\n  root\n    a";
const withFront = (front: string) => `---\n${front}\n---\n${MAP}`;

it("knows a mind map", () => {
  for (const source of [MAP, withFront("title: x"), `%% c\n\n${MAP}`, `---\ntitle: x\n---\n%% c\n${MAP}`, `%%{init: {\n'theme': 'base'}}%%\n${MAP}`]) expect(isMindmap(source)).toBe(true);
  for (const source of ["flowchart LR\n mindmap", "mindmaps", "", "%% mindmap\npie"]) expect(isMindmap(source)).toBe(false);
});

describe("what the colours tell apart", () => {
  it("is written into the settings and taken out again", () => {
    const depth = setColors(MAP, "depth");
    expect(depth).toBe(withFront("config:\n  mindmap:\n    colorBy: depth"));
    expect(mindmapColors(depth)).toBe("depth");
    expect(mindmapColors(setColors(depth, "branch"))).toBe("branch");
    expect(setColors(depth, "none")).toBe(MAP);
    expect(mindmapColors(MAP)).toBe("none");
  });

  it("leaves other settings, comments and indentation alone", () => {
    for (const front of [
      "title: Trip",
      "title: Trip\nconfig:\n  look: classic",
      "config:\n  mindmap:\n    padding: 4",
      "config:\n    # the look\n    theme: base\n    mindmap:\n# far left\n        padding: 4\n\n# last",
      "title: 'config: x'",
    ]) {
      const colored = setColors(withFront(front), "depth");
      expect(mindmapColors(colored)).toBe("depth");
      for (const line of front.split("\n")) expect(colored.split("\n")).toContain(line);
      expect(setColors(colored, "none")).toBe(withFront(front));
    }
    expect(setColors(withFront('config:\n  mindmap:\n    "colorBy": depth # ours'), "branch")).toBe(withFront('config:\n  mindmap:\n    "colorBy": branch # ours'));
  });

  it("is read but not changed in braces and directives", () => {
    for (const source of [
      withFront("config:\n  mindmap: {colorBy: depth}"),
      withFront("config: { mindmap: { colorBy: 'depth' } }"),
      withFront('{"config": {"mindmap": {"colorBy": "depth"}}}'),
      `%%{init: {"mindmap": {"colorBy": "depth"}}}%%\n${MAP}`,
    ]) {
      expect(canSetColors(source)).toBe(false);
      expect(mindmapColors(source)).toBe("depth");
    }
    expect(canSetColors(withFront("config:\n  themeVariables: { git0: red }"))).toBe(false);
    for (const source of [MAP, withFront("title: {x}"), withFront("config: # ours\n  mindmap:\n    colorBy: depth"), `%%{init: {'theme': 'base'}}%%\n${MAP}`]) expect(canSetColors(source)).toBe(true);
  });
});

describe("single colours", () => {
  const depth = setColors(MAP, "depth");

  it("are written with white text on a dark one", () => {
    const violet = setPaletteColor(depth, 2, "#5f3dc4");
    expect(violet).toBe(withFront("config:\n  mindmap:\n    colorBy: depth\n  themeVariables:\n    cScale2: '#5f3dc4'\n    cScaleLabel2: '#ffffff'"));
    expect(mindmapPalette(violet)[2]).toBe("#5f3dc4");
    expect(ownColors(setPaletteColor(violet, 2, "#ffeeee"))).toEqual({ cScale2: "#ffeeee" });
    expect(setOwnColors(violet, {})).toBe(depth);
    expect(ownColors(setPaletteColor(depth, 0, "#000000"))).toEqual({ git0: "#000000", gitBranchLabel0: "#ffffff" });
  });

  it("are read and changed as written by hand", () => {
    const theirs = withFront("config:\n    mindmap:\n        colorBy: depth\n    themeVariables:\n        git0: '#374151' # slate\n        cScale1: \"#abc\"\n        cScale2: teal\n        lineColor: '#123456'");
    expect(mindmapPalette(theirs, (c) => (c === "teal" ? "#008080" : null)).slice(0, 3)).toEqual(["#374151", "#aabbcc", "#008080"]);
    expect(mindmapPalette(theirs)[2]).toBe("#b2f2bb");
    expect(setPaletteColor(theirs, 0, "#ffffff")).toContain("        git0: '#ffffff' # slate\n");
    expect(setPaletteColor(theirs, 3, "#ffffff")).toContain("        cScale3: '#ffffff'\n---");
    expect(setOwnColors(theirs, {})).toContain("themeVariables:\n        lineColor: '#123456'\n---");
  });

  it("go to Mermaid with dark text and a darker line", () => {
    expect(paletteVariables(setPaletteColor(depth, 1, "#ff0000"), "#111111")).toMatchObject({ git0: "#ffc078", cScale1: "#ff0000", cScaleLabel1: "#111111", cScaleInv1: "#990000" });
  });
});
