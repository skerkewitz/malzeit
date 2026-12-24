// A late arrival in a room: a step of its own for the one who asked for it, on everyone's board
// (undo-history spec, "Late arrivals in the history").
import { kindOf } from "./fixtures";
import { holdScripts, pasteText } from "./late";
import { expect, type Person, test } from "./room";

const kinds = async (person: Person) => (await person.objects()).map(kindOf).sort();

test("Undo what was written when pasted text arrived: in a room too, only the note goes", async ({ people }) => {
  const anna = await people.open("Anna");
  const stefan = await people.join("Stefan", await anna.share());
  const come = await holdScripts(anna.page);
  await pasteText(anna, "two words", 300, 300);
  await anna.press("n");
  await anna.click(600, 500);
  await anna.page.keyboard.type("abcd");
  come();
  await expect.poll(() => kinds(stefan)).toContain("text");
  await anna.page.keyboard.type("efgh");
  await anna.press("Escape");
  await expect.poll(async () => (await stefan.find((o) => o.type === "note"))?.text).toBe("abcdefgh");
  await anna.press("Control+z");
  await expect.poll(() => kinds(stefan)).toEqual(["text"]);
  await anna.press("Control+y");
  await expect.poll(() => kinds(stefan)).toEqual(["note", "text"]);
  await anna.press("Control+z");
  await anna.press("Control+z");
  await expect.poll(() => kinds(stefan)).toEqual([]);
});
