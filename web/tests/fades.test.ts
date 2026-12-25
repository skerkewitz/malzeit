// The opacity of objects and groups without a browser (object-opacity spec): what it is, how it is changed, and what is
// drawn as one picture.
import { describe, expect, it } from "vitest";
import { arrange, type ArrangeCommand } from "../src/engine/arrange";
import { applyOp } from "../src/engine/board";
import type { Box } from "../src/engine/box";
import { copiesAt } from "../src/engine/clipboard";
import { restyle, styleAfter } from "../src/engine/commands";
import { toSvg } from "../src/engine/export";
import { drawObjects, opacitiesOf, refaded } from "../src/engine/fades";
import { checkedObject, storedObject } from "../src/engine/format";
import { Groups } from "../src/engine/groups";
import type { Painter } from "../src/engine/painter";
import { DEFAULT_STYLE } from "../src/engine/style";
import type { BoardObject } from "../src/engine/types";
import { box, measure } from "./fakeToolContext";

type Props = Partial<BoardObject>;
/** A filled rectangle, whose fill and outline would show through each other. */
const filled = (id: string, props: Props = {}, x = 0): BoardObject => ({ ...box(id, x, 0), fill: "#ff0000", ...props }) as BoardObject;
const mark = (id: string, props: Props = {}): BoardObject => ({ id, type: "stroke", points: [10, 50, 90, 50], color: "#ffeb3b", width: 10, highlight: true, ...props }) as BoardObject;
const inGroup = (opacity?: number, ...groups: string[]): Props => ({ groups: groups.length ? groups : ["g"], ...(opacity !== undefined && { groupOpacity: { [groups.at(-1) ?? "g"]: opacity } }) });
const set = (...ids: string[]) => new Set(ids);

/** What is drawn of `objects`: ids, those of a picture in brackets behind its opacity. */
function drawn(objects: BoardObject[]): string {
  const out: string[] = [];
  const painter = {
    faded(opacity: number, _: Box, draw: (p: Painter) => void): void {
      out.push(`${opacity}(`);
      draw(painter);
      out.push(")");
    },
  } as unknown as Painter;
  drawObjects(painter, objects, measure, (_, o) => out.push("fill" in o && o.fill ? `${o.id}${o.fill === "#ff0000" ? "" : o.fill}` : `${o.id}${"color" in o ? o.color : ""}`));
  return out.join(" ");
}

function after(objects: BoardObject[], command: ArrangeCommand, ...ids: string[]): BoardObject[] {
  const out = [...objects];
  const op = arrange(command, objects, set(...ids), measure);
  if (op) applyOp(out, op);
  return out;
}

describe("drawObjects", () => {
  it("draws what is not faded as it is, the same objects in their order", () => {
    const objects = [filled("a"), filled("b", inGroup()), mark("c")];
    const seen: BoardObject[] = [];
    drawObjects({} as Painter, objects, measure, (_, o) => seen.push(o));
    seen.forEach((o, i) => expect(o).toBe(objects[i]));
  });

  it("fades an object whose parts lie on each other as one picture, and others in their colour", () => {
    expect(drawn([filled("a", { opacity: 0.5 })])).toBe("0.5( a )");
    expect(drawn([{ ...box("a", 0, 0), color: "#000000", opacity: 0.5 } as BoardObject])).toBe("a#00000080");
    // The colour's own half and the object's multiply.
    expect(drawn([filled("a", { fill: "#00000080", outline: "none", opacity: 0.5 } as Props)])).toBe("a#00000040");
    expect(drawn([filled("a", { fill: "#000000", outline: "none", text: "hi", opacity: 0.5 } as Props)])).toBe("0.5( a#000000 )");
  });

  it("makes the picture of a turned object large enough, with the opacity in its colour where that will do", () => {
    const boxes: Box[] = [];
    const painter = { faded: (_: number, box: Box) => boxes.push(box) } as unknown as Painter;
    drawObjects(painter, [filled("a", { h: 20, angle: 90, opacity: 0.5 } as Props)], measure, () => {});
    // 100 wide and 20 high about (50, 10), with a line of 2 around it.
    expect(boxes).toHaveLength(1);
    expect([boxes[0]!.x, boxes[0]!.y, boxes[0]!.w, boxes[0]!.h].map((v) => Math.round(v))).toEqual([39, -41, 22, 102]);
    expect(drawn([{ ...box("a", 0, 0), color: "#000000", angle: 30, opacity: 0.5 } as BoardObject])).toBe("a#00000080");
  });

  it("draws nothing at 0", () => {
    expect(drawn([filled("a", { opacity: 0 }), filled("b", inGroup(0)), filled("c", inGroup(0)), filled("d")])).toBe("d");
  });

  it("fades a group as one picture, and each unbroken run of it", () => {
    expect(drawn([filled("a", inGroup(0.4)), filled("b", { ...inGroup(0.4), opacity: 0.5 })])).toBe("0.4( a 0.5( b ) )");
    expect(drawn([filled("a", inGroup(0.4)), filled("b", inGroup(0.4)), filled("x"), filled("c", inGroup(0.4))])).toBe("0.4( a b ) x 0.4( c )");
  });

  it("multiplies groups in groups, each as one picture", () => {
    const both = { groups: ["in", "out"], groupOpacity: { in: 0.5, out: 0.5 } };
    expect(drawn([filled("a", both), filled("b", both), filled("c", inGroup(0.5, "out"))])).toBe("0.5( 0.5( a b ) c )");
    expect(drawn([filled("a", both)])).toBe("0.25( a )");
  });

  it("takes the value of the lowest object that has one", () => {
    expect(drawn([filled("a", inGroup()), filled("b", inGroup(0.4)), filled("c", inGroup(0.8))])).toBe("0.4( a b c )");
  });

  it("fades nothing twice where groups cross", () => {
    // b was put into two groups at once by two people.
    const objects = [filled("a", inGroup(0.5, "p")), filled("b", { groups: ["p", "q"], groupOpacity: { p: 0.5, q: 0.5 } }), filled("c", inGroup(0.5, "q"))];
    expect(drawn(objects)).toBe("0.5( a ) 0.5( b c )");
  });

  it("draws a mark that nothing of its group covers after the picture, where it can still multiply", () => {
    expect(drawn([filled("a", inGroup(0.5)), filled("b", inGroup(0.5)), mark("m", inGroup(0.5))])).toBe("0.5( a b ) m#ffeb3b80");
    expect(drawn([mark("m", inGroup(0.5)), filled("a", inGroup(0.5))])).toBe("0.5( m#ffeb3b a )");
    expect(drawn([mark("m", inGroup(0.5)), filled("a", inGroup(0.5), 300), filled("b", inGroup(0.5), 350)])).toBe("0.5( a b ) m#ffeb3b80");
  });

  it("fades what has a shadow as one picture, not through the colour of its fill", () => {
    const opacities: number[] = [];
    const painter = { faded: (opacity: number) => opacities.push(opacity) } as unknown as Painter;
    const drawn: BoardObject[] = [];
    drawObjects(painter, [filled("a", { outline: "none", opacity: 0.5 }), filled("b", { outline: "none", opacity: 0.4, shadow: "raised" }), filled("c", { outline: "none", opacity: 0.3, shadow: "raised", gradient: { kind: "linear", from: [0.5, 0], to: [0.5, 1], stops: [[1, "#0000ff"]] } })], measure, (_, o) => drawn.push(o));
    expect([opacities, drawn.map((o) => o.id)]).toEqual([[0.4, 0.3], ["a"]]);
  });
});

describe("the opacity of a selection", () => {
  const group = [filled("a", inGroup(0.4)), filled("b", { ...inGroup(0.4), opacity: 0.5 }), filled("c")];

  it("is the group's for a whole group, else the object's", () => {
    expect(opacitiesOf(group, set("a", "b"))).toEqual([0.4]);
    expect(opacitiesOf(group, set("b"))).toEqual([0.5]);
    expect(opacitiesOf(group, set("a", "b", "c")).sort()).toEqual([0.4, 1]);
    expect(opacitiesOf([{ id: "f", type: "frame", x: 0, y: 0, w: 10, h: 10, name: "" } as BoardObject], set("f"))).toEqual([]);
  });

  it("is set for the group on every member, and for the object on itself", () => {
    const whole = group.map(refaded(group, set("a", "b", "c"), 0.7));
    expect(whole.map((o) => [o.opacity, o.groupOpacity])).toEqual([[undefined, { g: 0.7 }], [0.5, { g: 0.7 }], [0.7, undefined]]);
    expect(group.map(refaded(group, set("b"), 0.2)).map((o) => [o.opacity, o.groupOpacity])).toEqual([[undefined, { g: 0.4 }], [0.2, { g: 0.4 }], [undefined, undefined]]);
    expect(group.map(refaded(group, set("a", "b"), 1))[0]).not.toHaveProperty("groupOpacity");
  });

  it("counts a group with one object left as the object", () => {
    const left = [filled("a", { ...inGroup(0.5), opacity: 0.5 })];
    expect(opacitiesOf(left, set("a"))).toEqual([0.25]);
    const [next] = left.map(refaded(left, set("a"), 0.6));
    expect(next).toMatchObject({ opacity: 0.6 });
    expect(next).not.toHaveProperty("groupOpacity");
  });

  it("is no change when it is the same, and none for a locked object or the next one's style", () => {
    expect(restyle(group, set("a", "b"), { opacity: 0.4 }, measure)).toBeNull();
    expect(restyle([filled("a", { locked: true })], set("a"), { opacity: 0.4 }, measure)).toBeNull();
    expect(styleAfter(DEFAULT_STYLE, { opacity: 0.4 }, new Set())).toEqual(DEFAULT_STYLE);
  });
});

describe("groups that change", () => {
  it("multiplies the group's opacity into what it was made of when it is taken apart", () => {
    const pair = { groups: ["in", "out"], groupOpacity: { out: 0.5 } };
    const objects = [filled("a", { ...inGroup(0.5, "out"), opacity: 0.5 }), filled("b", pair), filled("c", { ...pair, opacity: 0.8 })];
    const next = after(objects, "ungroup", "a", "b", "c");
    expect(next.map((o) => [o.groups, o.opacity, o.groupOpacity])).toEqual([[undefined, 0.25, undefined], [["in"], undefined, { in: 0.5 }], [["in"], 0.8, { in: 0.5 }]]);
  });

  it("keeps an object's own opacity when it is grouped", () => {
    const next = after([filled("a", { opacity: 0.5 }), filled("b")], "group", "a", "b");
    expect(next.map((o) => [o.opacity, o.groupOpacity])).toEqual([[0.5, undefined], [undefined, undefined]]);
  });

  it("gives copies the opacity under the new ids of their groups, and drops that of a group copied in part", () => {
    const objects = [filled("a", { ...inGroup(0.4), opacity: 0.5 }), filled("b", inGroup(0.4))];
    const groups = new Groups(objects);
    const copies = copiesAt(groups.forCopy(objects), 10, 10, measure);
    const [id] = copies[0]!.groups!;
    expect(id).not.toBe("g");
    expect(copies.map((o) => [o.opacity, o.groupOpacity])).toEqual([[0.5, { [id!]: 0.4 }], [undefined, { [id!]: 0.4 }]]);
    const [part] = groups.forCopy(objects.slice(0, 1));
    expect(part).toMatchObject({ opacity: 0.5 });
    expect(part).not.toHaveProperty("groupOpacity");
  });
});

describe("in a file", () => {
  it("keeps both, leaves out 100% and what is of a group the object is not in", () => {
    const o = filled("a", { color: "#1e1e1e", groups: ["g", "h"], opacity: 0, groupOpacity: { g: 0.4 } } as Props);
    expect(checkedObject(storedObject(o))).toEqual(o);
    const plain = checkedObject(storedObject({ ...o, opacity: 1, groupOpacity: { g: 1, h: 1 } } as BoardObject));
    expect(plain).not.toHaveProperty("opacity");
    expect(plain).not.toHaveProperty("groupOpacity");
    expect(checkedObject(storedObject({ ...o, groupOpacity: { g: 0.4, gone: 0.2 } } as BoardObject))).toEqual(o);
  });
});

describe("in an SVG", () => {
  it("fades a group as one, and a mark in it still multiplies", () => {
    const objects = [filled("a", inGroup(0.4)), filled("b", inGroup(0.4)), mark("m", inGroup(0.4))];
    const svg = toSvg(objects, measure, (size) => size * 0.8, "white")!;
    expect(svg.match(/<g opacity="0.4">/g)).toHaveLength(1);
    // The mark comes after the picture, in no group that would keep it from mixing.
    expect(svg.slice(svg.indexOf("mix-blend-mode"))).not.toContain('fill="#ff0000"');
  });
});
