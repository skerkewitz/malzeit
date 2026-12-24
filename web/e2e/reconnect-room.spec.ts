// A lost connection that comes back brings the room's board again. It counts as a change only when it
// is another board than the one shown (issue #431; board-files spec, "Ask before unsaved changes are
// replaced").
import { expect, test, type People, type Person } from "./room";
import { save } from "./files";
import { kindOf } from "./fixtures";

const SAVED = /^[^\u2022]+ \u00b7 malzeit$/;
const UNSAVED = /^\u2022 /;

/** Runs in the page before the app: `cut()` ends the open event stream as a broken connection does. An
 * offline page keeps the stream it has, so going offline alone brings no new board. */
function cuttable(): void {
  const Real = window.EventSource;
  let last: EventSource | null = null;
  window.EventSource = class extends Real {
    constructor(url: string | URL, init?: EventSourceInit) {
      super(url, init);
      last = this;
    }
  };
  Object.assign(window, {
    cut: () => {
      last!.close();
      last!.dispatchEvent(new Event("error"));
    },
  });
}

/** Stefan and Anna in a room, with a rectangle and a stroke of Anna's and a note of Stefan's. */
async function pair(people: People): Promise<{ stefan: Person; anna: Person; link: string }> {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link, undefined, cuttable);
  await anna.press("r");
  await anna.drag([[300, 300], [500, 420]]);
  await anna.press("p");
  await anna.drag([[600, 300], [650, 340], [700, 300]]);
  await stefan.press("n");
  await stefan.click(400, 600);
  await stefan.page.keyboard.type("API");
  await stefan.press("Escape");
  await expect.poll(async () => (await anna.objects()).map(kindOf).sort()).toEqual(["note", "rect", "stroke"]);
  await anna.synced();
  await stefan.synced();
  return { stefan, anna, link };
}

/** Saves the board of `person`, and puts a word in the place of the copy their browser keeps, which
 * the next write replaces. */
async function saved(person: Person): Promise<() => Promise<string | null>> {
  await save(person);
  await expect(person.page).toHaveTitle(SAVED);
  await person.roomKept({ unsaved: false });
  const key = `malzeit.room.${new URL(person.page.url()).pathname.slice(3)}`;
  await person.writesDone();
  await person.page.evaluate((k) => localStorage.setItem(k, "untouched"), key);
  return () => person.page.evaluate((k) => localStorage.getItem(k), key);
}

/** Takes the connection of `person` away until `meanwhile` is done. Bob joins meanwhile, so that
 * the row of people tells when the room's board has come again. */
async function drop(people: People, person: Person, link: string, meanwhile: () => Promise<void> = async () => {}): Promise<void> {
  await person.context.setOffline(true);
  await person.page.evaluate(() => (window as unknown as { cut(): void }).cut());
  await expect.poll(async () => (await person.room())?.state).toBe("lost");
  await people.join("Bob", link);
  await meanwhile();
  expect(await person.row()).not.toContain("Bob");
  await person.context.setOffline(false);
  await expect.poll(() => person.row(), { timeout: 15000 }).toContain("Bob");
  await person.synced();
  await person.frame();
  await person.writesDone();
}

test("a lost connection that comes back leaves a saved board saved when nobody changed it", { tag: "@regression" }, async ({ people }) => {
  const { anna, link } = await pair(people);
  const kept = await saved(anna);
  await drop(people, anna, link);
  await expect(anna.page).toHaveTitle(SAVED);
  expect(await kept()).toBe("untouched");
});

test("a lost connection that comes back marks a saved board that somebody changed meanwhile", { tag: "@regression" }, async ({ people }) => {
  const { stefan, anna, link } = await pair(people);
  await saved(anna);
  await drop(people, anna, link, async () => {
    await stefan.press("l");
    await stefan.drag([[700, 500], [800, 550]]);
    await stefan.synced();
  });
  await expect.poll(async () => (await anna.objects()).length).toBe(4);
  await expect(anna.page).toHaveTitle(UNSAVED);
  await anna.roomKept({ unsaved: true });
});

test("a board saved while the connection is lost stays saved when the user's own changes go out", { tag: "@regression" }, async ({ people }) => {
  const { stefan, anna, link } = await pair(people);
  let kept: () => Promise<string | null> = async () => null;
  await drop(people, anna, link, async () => {
    await anna.press("l");
    await anna.drag([[700, 500], [800, 550]]);
    await expect(anna.page).toHaveTitle(UNSAVED);
    kept = await saved(anna);
  });
  await expect.poll(async () => (await stefan.objects()).length).toBe(4);
  await expect(anna.page).toHaveTitle(SAVED);
  expect(await kept()).toBe("untouched");
});
