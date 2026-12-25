// The hierarchy panel in a room (hierarchy spec).
import { frame, note, open, panel, row, show, unfold } from "./hierarchies";
import { expect, test } from "./room";

test("A change by somebody else: Anna's hierarchy shows what Stefan draws, and only she has it open", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await open(stefan, [frame("Plan", 0, 0, 600, 400), note("first", 40, 40, { frame: "Plan" })]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(2);
  await show(anna.page);
  await unfold(anna.page, "Plan");
  await expect(panel(stefan.page)).toHaveCount(0);

  const { x, y, zoom } = await stefan.view();
  const at = (cx: number, cy: number): [number, number] => [(cx - x) * zoom, (cy - y) * zoom];
  await stefan.press("r");
  await stefan.drag([at(300, 200), at(400, 300)]);
  await expect(row(anna.page, "Rectangle")).toHaveAttribute("aria-level", "2");
});
