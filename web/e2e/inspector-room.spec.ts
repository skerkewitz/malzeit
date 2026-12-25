// The inspector's popups while others change the same objects (inspector spec).
import { expect, test } from "./room";
import { open, popups, shape } from "./inspectorRows";

test("Somebody else changes the fill; The object goes: the open popup and the row follow, and then the popup is closed", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await open(stefan, shape("a", 100));
  const anna = await people.join("Anna", await stefan.share());
  await anna.press("v");
  await anna.press("Control+a");
  const popup = await anna.open("Fill");
  await stefan.press("Control+a");
  await (await stefan.style("Light red")).click();
  await expect(popup.getByRole("button", { name: "Light red", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(anna.inspectorRow("Fill")).toHaveAttribute("aria-label", "Fill: #ffe3e3");
  await stefan.press("Delete");
  await expect.poll(() => popups(anna)).toEqual([]);
  expect(await anna.objects()).toEqual([]);
});
