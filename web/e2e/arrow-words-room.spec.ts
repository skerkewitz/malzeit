// The words offered for a new arrow, with a colleague in the room (connector-text spec).
import { expect, test, type Person } from "./room";

const words = (person: Person) => person.toolRow("Connector choices").getByRole("group", { name: "Words for the new arrow" });

test("A word in a room: Ben sees the word and is offered none", async ({ people }) => {
  const anna = await people.open("Anna");
  const ben = await people.join("Ben", await anna.share());
  await ben.press("a");
  await anna.press("r");
  await anna.drag([[150, 300], [250, 380]]);
  await anna.drag([[400, 300], [500, 380]]);
  await anna.press("a");
  await anna.drag([[250, 340], [400, 340]]);
  await expect.poll(async () => (await ben.objects()).length).toBe(3);
  await expect(words(anna).getByRole("button", { name: "sends" })).toHaveAttribute("aria-disabled", "false");
  await expect(words(ben).getByRole("button", { name: "sends" })).toHaveAttribute("aria-disabled", "true");
  await words(anna).getByRole("button", { name: "sends" }).click();
  await expect.poll(async () => (await ben.objects())[2]?.text).toBe("sends");
  await expect(words(ben).getByRole("button", { name: "sends" })).toHaveAttribute("aria-disabled", "true");
});
