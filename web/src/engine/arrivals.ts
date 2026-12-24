// What is asked for and ready only later: pasted text and pictures, new diagrams, conversions
// (clipboard spec, "What is ready late"; ADR-6J2T828A). By then the user may do something else, which a
// late arrival leaves alone. Everything that waits before it adds objects goes through here, and so does
// a style that waits for Mermaid before it changes them (ADR-6J2ZX14D).
import type { BoardObject } from "./types";

/** What an arrival would take from the user if it were selected, as it was at one moment. */
export interface Moment {
  tool: string;
  selection: readonly string[];
  /** How many changes the user had made to the board. */
  changes: number;
  viewOnly: boolean;
}

export interface ArrivalsContext {
  now(): Moment;
  /** Whether the object `id` is on the board. */
  present(id: string): boolean;
  /** Whether a drag is in progress, during which nothing is added. */
  dragging(): boolean;
  /** Whether the user is in the middle of something else, such as writing. */
  occupied(): boolean;
  /** Adds objects as one step, selected and with the Select tool. */
  addSelected(added: BoardObject[]): void;
  /** Adds objects as one step and touches nothing else. */
  addBeside(added: BoardObject[]): void;
  /** Something was not added because another board is open by now. */
  dropped(): void;
}

/** What comes: the objects, or what makes them for the board as it is when they are added; null for
 * nothing. */
export type Coming = BoardObject[] | (() => BoardObject[] | null) | null;

/** How it was added: selected, or beside what the user does by then. Null when nothing was. */
export type Landed = "selected" | "beside" | null;

export interface Arrivals {
  /** Adds what `coming` brings, at once or when the drag in progress ends. */
  add(coming: Promise<Coming>): Promise<Landed>;
  /** Makes a change to objects that are there, as soon as there is nothing more to wait for: `toWaitFor`
   * says what there is for the board as it is, null for nothing, and is asked again after each wait. Made at
   * once if it can be, and not during a drag nor on another board. */
  change(toWaitFor: () => Promise<unknown> | null, make: () => void): Promise<void>;
  /** A drag ended: goes on with what waited for that. */
  dragEnded(): void;
  /** Another board is open: what was asked for on the one before is not added to it. */
  boardReplaced(): void;
  /** How many are ready and wait for the end of a drag. */
  waiting(): number;
}

interface Expected {
  /** The user's side when it was asked for, and after each arrival since that found it like this. */
  since: Moment;
  replaced: boolean;
}

export function createArrivals(context: ArrivalsContext): Arrivals {
  const expected = new Set<Expected>();
  /** What is ready and waits for the end of a drag. */
  let ready: (() => void)[] = [];

  /** Whether the user did nothing between `a` and `b`. An object of the selection that is gone was
   * someone else's doing, or is one of the changes. */
  function same(a: Moment, b: Moment): boolean {
    const left = a.selection.filter(context.present);
    return a.tool === b.tool && a.changes === b.changes && a.viewOnly === b.viewOnly && left.length === b.selection.length && left.every((id) => b.selection.includes(id));
  }

  /** Makes the change `make`, which is not the user's doing for `others`, still to come. */
  function unnoticed(others: Iterable<Expected>, make: () => void): void {
    const before = context.now();
    make();
    const after = context.now();
    for (const other of others) if (same(other.since, before)) other.since = after;
  }

  function land(mine: Expected, coming: Coming, alone: boolean): Landed {
    if (mine.replaced) {
      if (coming) context.dropped();
      return null;
    }
    const added = typeof coming === "function" ? coming() : coming;
    if (!added?.length) return null;
    const select = alone && same(mine.since, context.now());
    unnoticed(expected, () => (select ? context.addSelected(added) : context.addBeside(added)));
    return select ? "selected" : "beside";
  }

  return {
    async add(coming) {
      const mine: Expected = { since: context.now(), replaced: false };
      expected.add(mine);
      try {
        const what = await coming;
        if (!context.dragging()) return land(mine, what, !context.occupied());
        return await new Promise<Landed>((resolve, reject) => {
          ready.push(() => {
            try {
              resolve(land(mine, what, false));
            } catch (error) {
              reject(error);
            }
          });
        });
      } finally {
        expected.delete(mine);
      }
    },
    async change(toWaitFor, make) {
      const mine: Expected = { since: context.now(), replaced: false };
      expected.add(mine);
      try {
        while (!mine.replaced) {
          const wait = toWaitFor() ?? (context.dragging() ? new Promise<void>((resolve) => ready.push(resolve)) : null);
          if (!wait) {
            // For what was asked for before it, the change is something the user did since.
            const all = [...expected];
            unnoticed(all.slice(all.indexOf(mine) + 1), make);
            return;
          }
          await wait;
        }
      } finally {
        expected.delete(mine);
      }
    },
    dragEnded() {
      const landing = ready;
      ready = [];
      for (const go of landing) go();
    },
    boardReplaced() {
      for (const mine of expected) mine.replaced = true;
    },
    waiting: () => ready.length,
  };
}
