// What notes, diagrams and images have in common: each fills its box.
import { corners, distanceToBox, placed, type Box, type Transform } from "../box";
import type { BoardObject } from "../types";

export const boxed = {
  bounds: ({ x, y, w, h }: Box): Box => ({ x, y, w, h }),
  outline: (o: Box): number[] => corners(o),
  distance: (o: Box, px: number, py: number): number => distanceToBox(px, py, o),
  halfWidth: (): number => 0,
  transform: <T extends BoardObject & Box>(o: T, t: Transform): T => ({ ...o, ...placed(o, t) }),
  lengths: {},
  holdsEnds: true,
};
