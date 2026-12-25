// Escape in a room: the states only a room has (giving-up spec, "Escape is always safe") and following (presence
// spec, "Follow a person"). Alone: escape.spec.ts.
import type { Locator, Page } from "@playwright/test";
import { backOnBoard, pressUntilBack } from "./escapes";
import { expect, type People, type Person, test } from "./room";
import { leaveZen, zen } from "./zen";

/** Stefan with a rectangle on the board, and Anna in his room. */
async function pair(people: People): Promise<{ stefan: Person; anna: Person }> {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[300, 300], [400, 380]]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(() => anna.row()).toEqual(["Anna (you)", "Stefan"]);
  return { stefan, anna };
}

const follow = (anna: Person) => anna.page.getByRole("button", { name: "Stefan" }).click();
const followed = async (anna: Person) => (await anna.room())!.following;

/** Each state of a room as in escape.spec.ts: its name, how Anna gets into it, and what shows that she is in it. */
const STATES: [name: string, begin: (anna: Person) => Promise<unknown>, shows: (page: Page) => Locator][] = [
  ["following a person", follow, (p) => p.locator(".person.followed")],
  ["following a person in Zen Mode", (anna) => follow(anna).then(() => zen(anna)), leaveZen],
  ["the links to the room", (anna) => anna.inspector().getByRole("button", { name: "Share", exact: true }).click(), (p) => p.getByRole("dialog", { name: "Invite colleagues" })],
  ["the question before a new room", (anna) => anna.menu("New room"), (p) => p.locator("dialog[open]")],
];

for (const [name, begin, shows] of STATES) {
  test(`Lost in the page: ${name}`, async ({ people }) => {
    const { anna } = await pair(people);
    const objects = await anna.objects();
    const url = anna.page.url();
    await begin(anna);
    await expect(shows(anna.page)).toBeVisible();
    await pressUntilBack(anna);
    await backOnBoard(anna);
    expect(await followed(anna)).toBeNull();
    expect(await anna.objects()).toEqual(objects);
    expect(anna.page.url()).toBe(url);
  });
}

test("Escape stops following: after the selection and the tool, and Stefan's next pan does not move the view", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  await anna.press("s");
  await anna.drag([[150, 160], [850, 160], [850, 700], [150, 700]]);
  expect(await anna.selection()).toHaveLength(1);
  await follow(anna);
  for (const [selected, tool] of [[1, "Lasso"], [0, "Lasso"], [0, "Select"]] as const) {
    expect(await anna.selection()).toHaveLength(selected);
    expect(await anna.tool()).toBe(tool);
    expect(await followed(anna)).not.toBeNull();
    await anna.press("Escape");
  }
  expect(await followed(anna)).toBeNull();
  await expect(anna.page.locator(".person.followed")).toHaveCount(0);
  const view = await anna.view();
  await stefan.drag([[500, 500], [600, 560]], { button: "middle" });
  // What Stefan draws after his pan is here, so the pan has arrived too.
  await stefan.drag([[600, 300], [700, 380]]);
  await expect.poll(async () => (await anna.objects()).length).toBe(2);
  expect(await anna.view()).toEqual(view);
});
