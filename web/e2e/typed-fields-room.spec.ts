// Typing over what a field of the inspector shows while somebody else in the room changes it (inspector spec, "Typing in
// the inspector's fields" and "Settings follow a drag").
import { expect, test } from "./room";

// Each object is drawn after its key and stays selected.
test.use({ keepTool: false });

test("a number typed over a selected one replaces it while somebody else drags the object", { tag: "@regression" }, async ({ people }) => {
  const anna = await people.open("Anna");
  await anna.press("r");
  await anna.drag([[300, 300], [500, 400]]);
  const stefan = await people.join("Stefan", await anna.share());
  await anna.press("v");
  await anna.click(350, 300);
  const x = anna.placeField("X");
  await expect(x).toHaveValue("300");
  await x.selectText();

  await stefan.press("v");
  const o = (await stefan.objects())[0] as unknown as { x: number; y: number };
  const v = await stefan.view();
  const [px, py] = [(o.x + 50 - v.x) * v.zoom, (o.y - v.y) * v.zoom];
  const { mouse, keyboard } = stefan.page;
  await mouse.move(px, py);
  await keyboard.down("Control");
  await mouse.down();
  await mouse.move(px + 100 * v.zoom, py, { steps: 4 });
  // The field has the focus, and follows as nobody has typed in it.
  await expect(x).toHaveValue("400");
  await expect(x).toBeFocused();
  await anna.page.keyboard.type("7");
  await expect(x).toHaveValue("7");
  await mouse.move(px + 150 * v.zoom, py, { steps: 4 });
  await mouse.up();
  await keyboard.up("Control");
  await stefan.synced();
  await expect.poll(async () => (await anna.objects())[0]).toMatchObject({ x: 450 });
  await anna.page.keyboard.type("5");
  await anna.page.keyboard.press("Enter");
  expect(await anna.objects()).toMatchObject([{ x: 75 }]);
});

test("a frame's name typed over a selected one replaces it when somebody else renames the frame, and stays while it is typed", { tag: "@regression" }, async ({ people }) => {
  const anna = await people.open("Anna");
  await anna.press("f");
  await anna.drag([[300, 300], [500, 400]]);
  const stefan = await people.join("Stefan", await anna.share());
  await expect.poll(async () => (await stefan.objects()).length).toBe(1);
  for (const person of [anna, stefan]) {
    await person.press("v");
    await person.press("Control+a");
  }
  const [hers, his] = [anna, stefan].map((person) => person.inspector().getByRole("textbox", { name: "Name", exact: true }));
  const rename = async (name: string) => {
    await his.fill(name);
    await his.press("Enter");
    await expect.poll(async () => (await anna.objects())[0]).toMatchObject({ name });
    await anna.frame();
  };
  await hers.selectText();
  await rename("Login");
  await expect(hers).toHaveValue("Login");
  await anna.page.keyboard.type("Pl");
  await expect(hers).toHaveValue("Pl");
  await rename("Start");
  await anna.page.keyboard.type("an");
  await anna.page.keyboard.press("Enter");
  expect(await anna.objects()).toMatchObject([{ name: "Plan" }]);
});

test("a width and an opacity typed over a selected one replace it when somebody else changes them", { tag: "@regression" }, async ({ people }) => {
  const anna = await people.open("Anna");
  await anna.press("r");
  await anna.drag([[300, 300], [500, 400]]);
  const stefan = await people.join("Stefan", await anna.share());
  await expect.poll(async () => (await stefan.objects()).length).toBe(1);
  for (const person of [anna, stefan]) {
    await person.press("v");
    await person.press("Control+a");
  }
  for (const [name, theirs, typed, taken] of [["Exact width", "12", "5", { width: 5 }], ["Opacity in percent", "60", "40", { opacity: 0.4 }]] as const) {
    const [hers, his] = [anna, stefan].map((person) => person.inspector().getByRole("spinbutton", { name, exact: true }));
    await hers.selectText();
    await his.fill(theirs);
    await his.press("Enter");
    await expect(hers).toHaveValue(theirs);
    await anna.page.keyboard.type(typed);
    await expect(hers).toHaveValue(typed);
    await anna.page.keyboard.press("Enter");
    expect(await anna.objects()).toMatchObject([taken]);
  }
});
