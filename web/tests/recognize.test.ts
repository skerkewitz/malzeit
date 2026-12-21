import { describe, expect, it } from "vitest";
import { DEFAULT_RECOGNITION, headEnd, recognize } from "../src/engine/recognize";
import { DEFAULT_PEN, StrokeBuilder } from "../src/engine/smoothing";

/** A repeatable random number in [-1, 1). */
function noise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 2 ** 32) * 2 - 1;
  };
}

/** The stroke the pen makes when the mouse follows `path` (corner points), sampled every 4
 * units with up to `jitter` units of wobble, smoothed as the pen smooths. */
function stroke(path: [number, number][], jitter = 1.5, seed = 1): number[] {
  const r = noise(seed);
  const samples: [number, number][] = [];
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const [bx, by] = path[i];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 4));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) samples.push([ax + ((bx - ax) * k) / n + r() * jitter, ay + ((by - ay) * k) / n + r() * jitter]);
  }
  const builder = new StrokeBuilder(samples[0][0], samples[0][1], DEFAULT_PEN, 1);
  for (const [x, y] of samples.slice(1)) builder.add(x, y);
  return builder.finish();
}

function circle(cx: number, cy: number, rx: number, ry: number, turns = 1, from = 0): [number, number][] {
  const path: [number, number][] = [];
  const n = 48;
  for (let k = 0; k <= n * turns; k++) {
    const a = from + (2 * Math.PI * k) / n;
    path.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return path;
}

describe("recognize", () => {
  it("makes a wobbly box a rectangle of the box it spans", () => {
    const shape = recognize(stroke([[100, 100], [300, 100], [300, 220], [100, 220], [100, 104]], 2.5), 1);
    expect(shape?.type).toBe("rect");
    if (shape?.type !== "rect") return;
    expect(shape.x).toBeCloseTo(100, -1);
    expect(shape.y).toBeCloseTo(100, -1);
    expect(shape.w).toBeCloseTo(200, -1);
    expect(shape.h).toBeCloseTo(120, -1);
  });

  it("makes a box started at a corner and overshot a rectangle", () => {
    expect(recognize(stroke([[100, 100], [260, 100], [260, 260], [100, 260], [100, 90], [130, 96]], 2), 1)?.type).toBe("rect");
  });

  it("makes a wobbly circle an ellipse", () => {
    expect(recognize(stroke(circle(200, 200, 80, 80), 3), 1)?.type).toBe("ellipse");
  });

  it("makes a flat loop an ellipse, also when it overlaps its start", () => {
    expect(recognize(stroke(circle(300, 200, 150, 60, 1.1), 2), 1)?.type).toBe("ellipse");
  });

  it("makes a nearly straight stroke a line between its ends", () => {
    const shape = recognize(stroke([[100, 100], [220, 130], [400, 170]], 2), 1);
    expect(shape?.type).toBe("line");
    if (shape?.type !== "line") return;
    expect(shape.x1).toBeCloseTo(100, -1);
    expect(shape.x2).toBeCloseTo(400, -1);
  });

  it("makes a line with a head drawn in the same stroke an arrow to the head", () => {
    // Shaft to the right, then one side back, back to the point, and the other side.
    const shape = recognize(stroke([[100, 200], [400, 200], [370, 180], [400, 200], [370, 222]], 1), 1);
    expect(shape?.type).toBe("arrow");
    if (shape?.type !== "arrow") return;
    expect(shape.x1).toBeCloseTo(100, -1);
    expect(shape.x2).toBeCloseTo(400, -1);
  });

  it("keeps a line with a hook to one side as drawn", () => {
    expect(recognize(stroke([[100, 200], [400, 200], [370, 180]], 1), 1)).toBeNull();
  });

  it("makes a box tilted far from the axes a line with corners, its gap kept (A tilted box)", () => {
    const tilt = (x: number, y: number): [number, number] => {
      const a = Math.PI / 6;
      return [200 + (x - 200) * Math.cos(a) - (y - 200) * Math.sin(a), 200 + (x - 200) * Math.sin(a) + (y - 200) * Math.cos(a)];
    };
    const shape = recognize(stroke([tilt(100, 120), tilt(300, 120), tilt(300, 280), tilt(100, 280), tilt(100, 124)], 1), 1);
    expect(shape?.type).toBe("corners");
    if (shape?.type !== "corners") return;
    expect(shape.points).toHaveLength(5);
    for (const [i, [x, y]] of [tilt(300, 120), tilt(300, 280), tilt(100, 280)].entries()) {
      expect(Math.hypot(shape.points[i + 1][0] - x, shape.points[i + 1][1] - y)).toBeLessThan(6);
    }
  });

  it("keeps a small o and a dot as drawn", () => {
    expect(recognize(stroke(circle(100, 100, 7, 8), 0.5), 1)).toBeNull();
    expect(recognize([50, 50], 1)).toBeNull();
  });

  it("measures the smallest size on screen", () => {
    // 20 units across is too small at 100% but 60 pixels on screen at 300%.
    const o = stroke(circle(100, 100, 10, 10), 0.2);
    expect(recognize(o, 1)).toBeNull();
    expect(recognize(o, 3)?.type).toBe("ellipse");
  });

  it("keeps a written word as drawn", () => {
    // "mm" in one go.
    const word = stroke([[100, 140], [100, 110], [115, 100], [130, 110], [130, 140], [130, 110], [145, 100], [160, 110], [160, 140], [175, 110], [190, 100], [205, 110], [205, 140]], 1);
    expect(recognize(word, 1)).toBeNull();
  });

  it("keeps a scribble back and forth as drawn", () => {
    expect(recognize(stroke([[100, 100], [300, 110], [102, 104], [300, 112], [100, 106]], 1), 1)).toBeNull();
  });

  it("makes a triangle a line with two corners that returns to its start", () => {
    const shape = recognize(stroke([[200, 100], [300, 280], [100, 280], [200, 104]], 1), 1);
    expect(shape?.type).toBe("corners");
    if (shape?.type === "corners") expect(shape.points).toHaveLength(4);
  });
});

/** The corners of `shape` rounded to whole units, or null when it is no line with corners. */
function cornersOf(shape: ReturnType<typeof recognize>): [number, number][] | null {
  return shape?.type === "corners" ? shape.points.map(([x, y]) => [Math.round(x), Math.round(y)]) : null;
}

/** Whether each point of `found` is within `tolerance` of the one at its place in `wanted`. */
function near(found: [number, number][] | null, wanted: [number, number][], tolerance = 6): boolean {
  return !!found && found.length === wanted.length && found.every(([x, y], i) => Math.hypot(x - wanted[i][0], y - wanted[i][1]) <= tolerance);
}

describe("recognize, lines with corners (shape-recognition spec, 'Lines with corners')", () => {
  it("makes an L a line with one sharp corner", () => {
    expect(near(cornersOf(recognize(stroke([[100, 100], [100, 300], [300, 300]], 1.5), 1)), [[100, 100], [100, 300], [300, 300]])).toBe(true);
  });

  it("makes a U a line with two corners", () => {
    expect(near(cornersOf(recognize(stroke([[100, 100], [100, 300], [300, 300], [300, 100]], 1.5), 1)), [[100, 100], [100, 300], [300, 300], [300, 100]])).toBe(true);
  });

  it("makes a zigzag a line with corners", () => {
    expect(cornersOf(recognize(stroke([[100, 100], [140, 160], [180, 100], [220, 160], [260, 100]], 1), 1))).toHaveLength(5);
  });

  it("makes a sloppy box, open at the top left and with leaning sides, one line of four segments that keeps its gap (A sloppy open box)", () => {
    const path: [number, number][] = [[140, 100], [330, 135], [300, 290], [90, 265], [105, 140]];
    const found = cornersOf(recognize(stroke(path, 2), 1));
    expect(near(found, path, 8)).toBe(true);
  });

  it("keeps a rough box a rectangle and a straight stroke a line", () => {
    expect(recognize(stroke([[100, 100], [300, 100], [300, 220], [100, 220], [100, 104]], 2.5), 1)?.type).toBe("rect");
    expect(recognize(stroke([[100, 100], [400, 104]], 1.5), 1)?.type).toBe("line");
  });

  it("keeps a stroke with a curved run, a hook or a turn back as drawn", () => {
    expect(recognize(stroke([[100, 300], ...circle(200, 300, 100, 100, 0.5, Math.PI).slice(1), [300, 100]], 1), 1)).toBeNull();
    expect(recognize(stroke([[100, 200], [400, 200], [370, 180]], 1), 1)).toBeNull();
  });

  it("keeps a stroke with more corners than allowed as drawn", () => {
    const steps = stroke([[100, 100], [160, 100], [160, 160], [220, 160], [220, 220], [280, 220], [280, 280]], 1);
    expect(recognize(steps, 1, { ...DEFAULT_RECOGNITION, maxCorners: 4, minRun: 0.05 })).toBeNull();
    expect(recognize(steps, 1, { ...DEFAULT_RECOGNITION, maxCorners: 6, minRun: 0.05 })?.type).toBe("corners");
  });
});

describe("headEnd", () => {
  const line = { x1: 100, y1: 200, x2: 400, y2: 200 };

  it("finds a head at the end the line ran to", () => {
    expect(headEnd(stroke([[372, 178], [401, 201], [370, 224]], 1), line, 1)).toBe("end");
  });

  it("finds a head at the end the line began at", () => {
    expect(headEnd(stroke([[128, 178], [99, 199], [130, 222]], 1), line, 1)).toBe("start");
  });

  it("finds no head away from the ends, or opening the wrong way", () => {
    expect(headEnd(stroke([[222, 178], [250, 200], [220, 222]], 1), line, 1)).toBeNull();
    expect(headEnd(stroke([[428, 178], [400, 200], [430, 222]], 1), line, 1)).toBeNull();
  });

  it("finds no head in a straight stroke or one as long as the line", () => {
    expect(headEnd(stroke([[380, 170], [400, 230]], 1), line, 1)).toBeNull();
    expect(headEnd(stroke([[250, 60], [400, 200], [250, 340]], 1), line, 1)).toBeNull();
  });
  it("goes by the segment at each end of a line with corners", () => {
    // From (100, 200) up to (100, 100), then right to (400, 100); the corner is a control point.
    const bent = { x1: 100, y1: 200, x2: 400, y2: 100, via: [{ t: 0.25, dx: -75, dy: -75 }] };
    expect(headEnd(stroke([[372, 78], [401, 101], [370, 124]], 1), bent, 1)).toBe("end");
    expect(headEnd(stroke([[78, 172], [100, 201], [122, 170]], 1), bent, 1)).toBe("start");
  });
});

describe("recognize, strokes from the browser", () => {
  it("makes an arrow whose tip the smoothing cut short an arrow", () => {
    // The pen's stroke for a mouse drag 150 -> 550 in steps of 40 units, then a head: the
    // smoothed tip turns at 539 and the farthest point lies on the way back.
    const points = [150, 300, 170, 300, 200, 300, 235, 300, 273, 300, 311, 300, 351, 300, 390, 300, 430, 300, 470, 300, 510, 300, 529, 299, 536, 298, 539, 296, 538, 294, 537, 292, 534, 290, 532, 288, 529, 286, 526, 284, 523, 282, 524, 283, 527, 284, 529, 286, 532, 288, 535, 290, 538, 292, 541, 294, 544, 296, 547, 298, 547, 300, 546, 302, 543, 304, 541, 307, 538, 309, 535, 311, 532, 313, 529, 315, 526, 318, 523, 320, 520, 322];
    expect(recognize(points, 1)).toMatchObject({ type: "arrow", x1: 150 });
  });
});
