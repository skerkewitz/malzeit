// drawing-style: the style applies to the selection.
import { expect, test, type Board } from "./fixtures";

async function note(board: Board, x: number, y: number, text: string): Promise<void> {
  await board.press("n");
  await board.click(x, y);
  await board.page.keyboard.type(text);
  await board.press("Escape");
}

test("Recolour a selection: in one step, and the colour stays for new objects", async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await board.press("p");
  await board.drag([[400, 200], [500, 250]]);
  await board.press("Control+a");
  await (await board.style("Red")).click();
  expect((await board.objects()).map((o) => o.color)).toEqual(["#e03131", "#e03131"]);
  await board.press("Control+z");
  expect((await board.objects()).map((o) => o.color)).toEqual(["#1e1e1e", "#1e1e1e"]);
  await board.press("p");
  await board.drag([[200, 500], [300, 550]]);
  expect((await board.objects())[2]).toMatchObject({ color: "#e03131" });
});

test("the colour already picked still recolours a selection in another colour", { tag: "@regression" }, async ({ board }) => {
  await board.press("r");
  await board.drag([[200, 200], [300, 300]]);
  await (await board.style("Blue")).click();
  await board.drag([[400, 200], [500, 300]]);
  await board.press("Control+a");
  await (await board.style("Blue")).click();
  expect((await board.objects()).map((o) => o.color)).toEqual(["#1971c2", "#1971c2"]);
});

test("Thicker lines: a width picked with a selection changes the line and leaves the text", async ({ board, page }) => {
  await board.width(1.5);
  await board.press("l");
  await board.drag([[200, 200], [400, 200]]);
  await board.press("t");
  await board.click(200, 400);
  await page.keyboard.type("Small");
  await board.press("Escape");
  expect((await board.objects()).map((o) => o.width ?? o.size)).toEqual([1.5, 24]);
  await board.press("Control+a");
  await board.width(6);
  expect((await board.objects())[0]).toMatchObject({ type: "connector", width: 6 });
  expect((await board.objects())[1]).toMatchObject({ type: "text", size: 24 });
  await expect(await board.widthField()).toHaveValue("6");
});

test("The colours of a note and a shape: each has its row, and a pick leaves the other alone", async ({ board }) => {
  await board.press("r");
  await board.drag([[100, 200], [200, 300]]);
  await note(board, 500, 400, "API");
  await board.press("Control+a");
  await (await board.open("Paper")).getByRole("button", { name: "Pink", exact: true }).click();
  await (await board.open("Outline")).getByRole("button", { name: "Blue", exact: true }).click();
  expect((await board.objects()).map((o) => o.color)).toEqual(["#1971c2", "#fcc2d7"]);
  // The quick bar goes on offering neither.
  for (const name of ["Line colour", "Pink", "More colours"]) await expect(board.quickBar().getByRole("button", { name, exact: true })).toHaveCount(0);
});

test("Only notes selected: the inspector shows the note colours, and they recolour the notes", async ({ board }) => {
  await note(board, 300, 400, "one");
  await note(board, 700, 400, "two");
  await board.press("Control+a");
  await expect(await board.style("Pink")).toBeVisible();
  await expect(await board.widthField()).toHaveCount(0);
  await (await board.style("Pink")).click();
  expect((await board.objects()).map((o) => o.color)).toEqual(["#fcc2d7", "#fcc2d7"]);
  // With nothing selected the Select tool has no style to show.
  await board.deselect();
  await expect(await board.style("Pink")).toHaveCount(0);
  await expect(await board.style("Red")).toHaveCount(0);
});
