// What the engine asks of a type of object. Each type answers in a file of its own beside this
// one, so a new type is one file, its line in index.ts and its interface in types.ts.
import type { Box, Transform } from "../box";
import type { Writing } from "../connectorText";
import type { KindName } from "../kindNames";
import type { Painter } from "../painter";
import type { PlacedText } from "../richText";
import type { ReadText, SearchPlace, TypedLines } from "../search";
import type { Measure } from "../text";
import type { Arranged, BoardObject } from "../types";
import type { Raw } from "./checks";
import type { Lengths } from "./lengths";

export interface ObjectDefinition<T extends BoardObject> {
  /** A clean copy of `raw` with only the fields the type has besides those of Arranged, or null
   * if it is not one malzeit draws. */
  check(raw: Raw): Omit<T, keyof Arranged> | null;
  /** The box it takes up, along the centre of its lines. */
  bounds(o: T, measure: Measure): Box;
  /** The same before it turns, for a type that keeps an angle (turnable.ts). */
  ownBox?(o: T, measure: Measure): Box;
  /** Points along its drawn shape, as a flat list x0, y0, x1, y1, ... */
  outline(o: T, measure: Measure): number[];
  /** The same for the whole form it is only a part of, which has to lie in a selection box or a lasso; left out
   * where that is its outline. */
  whole?(o: T, measure: Measure): number[];
  /** How far (px, py) is from its drawn centre line; 0 inside what is filled. */
  distance(o: T, px: number, py: number, measure: Measure): number;
  /** Half the width of its line, which counts as touching it too. */
  halfWidth(o: T): number;
  transform(o: T, t: Transform): T;
  /** What of it is a length that `transform` leaves or does not keep within limits: scaling multiplies it. A new
   * property that is a length gets an entry here. */
  lengths: Lengths<T>;
  /** Draws it; `withoutText` leaves out the text while that is being written in a field, for a
   * connector the one of its texts that is. */
  draw(painter: Painter, o: T, measure: Measure, withoutText: boolean | Writing): void;
  /** Its texts as formatted Markdown shows them, without those that show as typed; left out for
   * types whose text is never Markdown. */
  formatted?(o: T, measure: Measure): PlacedText[];
  /** Whether it keeps how far it is turned as its `angle` (turnable.ts). */
  angled?: true;
  /** Turns it clockwise by `by` degrees about `about`: by its angle, or by its points. Left out for what stays
   * upright (move-and-resize spec, "Rotate by the handle"). */
  turn?(o: T, about: { x: number; y: number }, by: number, measure: Measure): T;
  /** What its colours are: those of lines, with a width; those of paper; or its own, which
   * restyling leaves alone (drawing-style spec, "Style applies to the selection"). */
  look: "line" | "paper" | "own";
  /** Whether ends of connectors stick to it (connectors spec). */
  holdsEnds: boolean;
  /** Whether every object of the type is resized only with its proportions kept (move-and-resize
   * spec); shapes, images and notes can keep them each (keepsRatio in index.ts). */
  keepsRatio: boolean;
  /** Whether a double-click opens it for writing, a diagram's source included (selection spec). */
  opens: boolean;
  /** What it is called where the page says what is selected (inspector spec, "What is selected"). */
  name(o: T): KindName;
  /** What a copy of it is as plain text, or empty (clipboard spec). */
  words(o: T): string;
  /** Its texts as one reads them, which the search goes through (board-search spec). */
  reads(o: T): ReadText[];
  /** Its text at `place` as the board shows it, or null while it shows none there; a screen pixel is `pixel` canvas units.
   * Left out for types whose texts the board does not set itself. */
  laid?(o: T, measure: Measure, place: SearchPlace, pixel: number): PlacedText | TypedLines | null;
}
