// Zen Mode in a room (page-layout spec, "Zen Mode", "What shows in Zen Mode" and "What is open when Zen Mode begins").
import { toolbar } from "./fixtures";
import { expect, test, type People, type Person } from "./room";
import { leaveZen, zen } from "./zen";

async function pair(people: People): Promise<{ stefan: Person; anna: Person }> {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  return { stefan, anna };
}

test("Present in the room: Stefan keeps his controls and sees Anna's pointer, and Anna sees what he draws", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  await zen(anna);
  await expect(toolbar(stefan.page)).toBeVisible();
  const colour = (await anna.room())!.you!.colour;
  await anna.page.mouse.move(480, 330, { steps: 3 });
  await expect.poll(() => stefan.seenAt(480, 330, 2)).toBe(colour);
  expect(await stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  await stefan.press("r");
  await stefan.drag([[300, 300], [400, 380]]);
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  await expect(leaveZen(anna.page)).toBeVisible();
  // Stefan can follow her as before.
  await stefan.page.getByRole("button", { name: "Anna" }).click();
  await anna.drag([[600, 400], [700, 400]], { button: "middle" });
  const middle = async (p: Person) => (await p.area()).x + (await p.area()).w / 2;
  await expect.poll(async () => Math.abs((await middle(stefan)) - (await middle(anna)))).toBeLessThan(0.5);
});

test("Follow in Zen Mode: the view goes with Stefan's until Anna pans herself", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  await anna.page.getByRole("button", { name: "Stefan" }).click();
  await zen(anna);
  expect((await anna.room())?.following).not.toBeNull();
  const before = await anna.view();
  await stefan.drag([[500, 500], [700, 600]], { button: "middle" });
  await expect.poll(async () => (await anna.view()).x).toBeLessThan(before.x);
  // The laser pointer does not move her view.
  await anna.drag([[600, 400], [620, 400]]);
  expect((await anna.room())?.following).not.toBeNull();
  await anna.drag([[600, 400], [620, 400]], { button: "middle" });
  await expect.poll(async () => (await anna.room())?.following).toBeNull();
});

test("The others keep their grids: Stefan and Tom on his phone see the grid, and Anna in Zen Mode does not", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  await stefan.press("g");
  const tom = await people.join("Tom", stefan.page.url(), { width: 390, height: 800 }, undefined, true);
  // Whether a line of the grid shows at the place (200, 210) of the board.
  const line = async (p: Person) => {
    const { x, y, zoom } = await p.view();
    return (await p.ink((200 - x) * zoom, (210 - y) * zoom)) > 0;
  };
  for (const p of [stefan, anna, tom]) await expect.poll(() => line(p)).toBe(true);
  await zen(anna);
  await expect.poll(() => line(anna)).toBe(false);
  await stefan.press("r");
  await stefan.drag([[300, 300], [400, 380]]);
  for (const p of [anna, tom]) await expect.poll(async () => (await p.objects()).length).toBe(1);
  await Promise.all([stefan, anna, tom].map((p) => p.frame()));
  expect(await Promise.all([stefan, anna, tom].map(line))).toEqual([true, false, true]);
  await anna.press("Escape");
  await expect.poll(() => line(anna)).toBe(true);
});

test("The connection is lost in Zen Mode: the message is centred at the top, and Zen Mode stays on", async ({ people }) => {
  const { anna } = await pair(people);
  await zen(anna);
  await anna.context.setOffline(true);
  // The loss shows once something cannot be sent, such as the pointer.
  await anna.page.mouse.move(500, 500, { steps: 5 });
  const message = anna.page.getByRole("status");
  await expect(message).toContainText("Connection lost. The board is up to date again when it is back.");
  await anna.frame();
  const box = (await message.boundingBox())!;
  expect(box.y).toBeLessThan(20);
  expect(Math.abs(box.x + box.width / 2 - anna.page.viewportSize()!.width / 2)).toBeLessThan(1);
  await expect(leaveZen(anna.page)).toBeVisible();
});

test("Notices show: that the browser stops keeping the board", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  await zen(anna);
  await anna.page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await stefan.press("r");
  await stefan.drag([[300, 300], [400, 380]]);
  await expect(anna.page.getByRole("alert")).toContainText("does not keep the board");
  await expect(leaveZen(anna.page)).toBeVisible();
});

test("A question first: Zen Mode begins once Anna says which text to keep", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  await stefan.press("n");
  await stefan.click(400, 400);
  await stefan.press("Escape");
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  await anna.press("v");
  await anna.page.mouse.dblclick(400, 400);
  await anna.page.keyboard.type("Annas");
  await stefan.press("v");
  await stefan.page.mouse.dblclick(400, 400);
  await stefan.page.keyboard.type("Stefans");
  await stefan.press("Escape");
  await expect.poll(async () => (await stefan.objects())[0].text).toBe("Stefans");
  await stefan.synced();
  await expect(anna.page.locator(".field-warning")).toBeVisible();
  await anna.page.getByRole("button", { name: "Zen Mode", exact: true }).click();
  await expect(anna.page.getByRole("dialog", { name: "Stefan changed this text" })).toBeVisible();
  await expect(leaveZen(anna.page)).toHaveCount(0);
  await anna.page.getByRole("button", { name: "Keep mine" }).click();
  await expect(leaveZen(anna.page)).toBeVisible();
  await expect.poll(async () => (await stefan.objects())[0].text).toBe("Annas");
});
