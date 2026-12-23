// inspector, "Select connected in the inspector", while someone else draws the connection.
import { expect, test } from "./room";

test("Connected while selected: Ben's arrow brings the button into Anna's inspector", async ({ people }) => {
  const anna = await people.open("Anna");
  const link = await anna.share();
  const ben = await people.join("Ben", link);
  await anna.press("r");
  await anna.drag([[200, 300], [280, 360]]);
  await anna.press("r");
  await anna.drag([[500, 300], [580, 360]]);
  await anna.synced();
  await expect.poll(async () => (await ben.ids()).length).toBe(2);
  const [a] = await anna.ids();
  await anna.press("v");
  await anna.click(200, 345);
  const button = anna.inspector().getByRole("button", { name: "Select connected", exact: true });
  await expect(anna.inspector().getByRole("heading", { name: "Rectangle", exact: true })).toBeVisible();
  await expect(button).toHaveCount(0);
  await ben.press("a");
  await ben.drag([[280, 330], [500, 330]]);
  await expect(button).toBeVisible();
  expect(await anna.selection()).toEqual([a]);
});
