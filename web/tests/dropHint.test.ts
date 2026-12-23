// What the line beside the pointer says while files are dragged over the page (board-files spec, "Say
// what a drop will do").
import { describe, expect, it } from "vitest";
import { dropHint } from "../src/ui/dropHint";

describe("dropHint", () => {
  it("says that pictures are added, also with other files among them, as the drop does", () => {
    expect(dropHint(["image/png"], "own")).toEqual({ text: "Add the picture here", board: false });
    expect(dropHint(["image/png", "", "image/jpeg"], "room")).toEqual({ text: "Add 2 pictures here", board: false });
  });

  it("says what a board file does to the board that is there", () => {
    expect(dropHint([""], "empty")).toEqual({ text: "A board file opens here", board: false });
    expect(dropHint([""], "own")).toEqual({ text: "A board file replaces this board", board: true });
    expect(dropHint([""], "room")).toEqual({ text: "A board file replaces the board for everyone in the room", board: true });
  });

  it("says when neither will come of it", () => {
    for (const type of ["image/svg+xml", "application/pdf", "video/mp4"]) expect(dropHint([type], "own").text).toBe("malzeit cannot open this kind of file");
  });

  it("names both where the browser does not tell the kind before the drop", () => {
    for (const types of [[], ["application/x-moz-file"], ["application/json"]]) {
      expect(dropHint(types, "own")).toEqual({ text: "A board file replaces this board, a picture is added to it", board: false });
    }
  });
});
