// What the line beside the pointer says while files are dragged over the page (board-files spec, "Say
// what a drop will do", "Kinds of dragged files").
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
    const docx = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    for (const type of ["image/svg+xml", "application/pdf", "video/mp4", "text/plain", "application/zip", docx, "application/x-unheard-of"]) {
      expect(dropHint([type], "own")).toEqual({ text: "malzeit cannot open this kind of file", board: false });
    }
  });

  it("goes by the first of several files without a picture, the one the drop opens", () => {
    expect(dropHint(["", "text/plain"], "own").text).toBe("A board file replaces this board");
    expect(dropHint(["text/plain", ""], "own").text).toBe("malzeit cannot open this kind of file");
  });

  it("names both where the browser does not tell the kind before the drop, or a board file can have it", () => {
    for (const types of [[], ["application/x-moz-file"], ["text/plain", "application/x-moz-file"], ["application/octet-stream"], ["application/json"]]) {
      expect(dropHint(types, "own")).toEqual({ text: "A board file replaces this board, a picture is added to it", board: false });
    }
  });
});
